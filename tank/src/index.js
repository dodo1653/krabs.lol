// krabs: a tank of AI crabs trading Solana memecoins on their own. Every 10 minutes the tank reads the market (new coins with
// real liquidity, from DexScreener) and two crabs take their turn: each crab is a different AI model, sees the same market and
// its own book, and answers with trades and one line of reasoning. Trades fill at the market price (paper mode, the default);
// live trading from funded wallets comes next. Everything a crab does is public.
//
//   GET /state      every crab: cash, positions marked to market, equity, PnL, last thought
//   GET /feed       the latest trades and thoughts, newest first (?limit=)
//   GET /equity     each crab's equity over time
//   POST /tick      run one tick now (admin token)
import { DurableObject } from 'cloudflare:workers'

const START_SOL = 10
const CRABS = [
  { id: 'gpt', name: 'Pincer', maker: 'OpenAI', model: '@cf/openai/gpt-oss-120b', label: 'gpt-oss-120b', style: 'patient, waits for volume to confirm before buying', think: true },
  { id: 'llama', name: 'Hermit', maker: 'Meta', model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', label: 'Llama 3.3 70B', style: 'buys momentum early, cuts losers fast' },
  { id: 'mistral', name: 'Sidestep', maker: 'Mistral', model: '@cf/mistralai/mistral-small-3.1-24b-instruct', label: 'Mistral Small 3.1', style: 'contrarian, likes coins that dipped but kept buyers' },
  { id: 'qwen', name: 'Molt', maker: 'Alibaba', model: '@cf/qwen/qwen3.8-27b', label: 'Qwen 3.8', style: 'spreads small bets across many coins', think: true },
  { id: 'granite', name: 'Shell', maker: 'IBM', model: '@cf/ibm-granite/granite-4.0-h-micro', label: 'Granite 4.0', style: 'only buys coins with deep liquidity, holds winners longer' },
  { id: 'gemma', name: 'Claw', maker: 'Google', model: '@cf/google/gemma-4-26b-a4b-it', label: 'Gemma 4', style: 'aggressive, sizes up when buys outnumber sells', think: true },
]
const PRICE = { gpt: [0.35, 0.75], llama: [0.29, 2.25], mistral: [0.35, 0.56], qwen: [0.3, 1.0], granite: [0.017, 0.11], gemma: [0.1, 0.4], ops: [0.35, 0.56] }
const OPERATOR = '@cf/mistralai/mistral-small-3.1-24b-instruct'
const RULES = { maxPositions: 5, maxBuyPct: 30, minLiq: 15000, fee: 0.01, stopLoss: -0.6 }
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type,authorization' }
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors } })

// the last JSON object in a reply that has an actions list (models wrap it in prose, code fences or reasoning)
function pickJSON(t) {
  if (!t) return null
  for (let i = t.lastIndexOf('{'); i >= 0; i = i > 0 ? t.lastIndexOf('{', i - 1) : -1) {
    for (let j = t.lastIndexOf('}'); j > i; j = t.lastIndexOf('}', j - 1)) { try { const o = JSON.parse(t.slice(i, j + 1)); if (o && Array.isArray(o.actions)) return o } catch {} }
  }
  return null
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
    return env.TANK.get(env.TANK.idFromName('tank-v1')).fetch(req)
  },
  async scheduled(_e, env, ctx) { ctx.waitUntil(env.TANK.get(env.TANK.idFromName('tank-v1')).fetch('https://tank/tick-cron', { method: 'POST' })) },
}

export class Tank extends DurableObject {
  constructor(state, env) {
    super(state, env); this.sql = state.storage.sql
    this.sql.exec(`CREATE TABLE IF NOT EXISTS crabs (id TEXT PRIMARY KEY, cash REAL, live INTEGER DEFAULT 0, wallet TEXT DEFAULT '', turns INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS positions (crab TEXT, mint TEXT, sym TEXT, tokens REAL, cost REAL, opened INTEGER, PRIMARY KEY (crab, mint));
      CREATE TABLE IF NOT EXISTS trades (t INTEGER, crab TEXT, side TEXT, mint TEXT, sym TEXT, sol REAL, price REAL, pnl REAL, why TEXT);
      CREATE TABLE IF NOT EXISTS thoughts (t INTEGER, crab TEXT, text TEXT);
      CREATE TABLE IF NOT EXISTS equity (t INTEGER, crab TEXT, v REAL);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS brains (t INTEGER, who TEXT, model TEXT, tin INTEGER, tout INTEGER, usd REAL);
      CREATE TABLE IF NOT EXISTS ops (t INTEGER, cycle INTEGER, text TEXT);`)
    for (const c of CRABS) this.sql.exec('INSERT OR IGNORE INTO crabs (id, cash) VALUES (?, ?)', c.id, START_SOL)
  }
  meter(who, model, r) {
    const u = r?.usage || {}, tin = u.prompt_tokens || u.input_tokens || 0, tout = u.completion_tokens || u.output_tokens || 0, p = PRICE[who] || [0.3, 1]
    this.sql.exec('INSERT INTO brains VALUES (?, ?, ?, ?, ?, ?)', Date.now(), who, model, tin, tout, (tin * p[0] + tout * p[1]) / 1e6)
  }
  costs() {
    const by = this.sql.exec('SELECT who, COUNT(*) calls, SUM(tin) tin, SUM(tout) tout, SUM(usd) usd FROM brains GROUP BY who').toArray()
    const today = this.sql.exec('SELECT COUNT(*) calls, SUM(usd) usd FROM brains WHERE t > ?', Date.now() - 864e5).one()
    const total = by.reduce((a, b) => a + (b.usd || 0), 0)
    return { total, today: today.usd || 0, callsToday: today.calls || 0, by }
  }
  // after a cycle the operator writes one line in its own voice: what happened, what it cost, who leads
  async operate(results, coins) {
    const prices = Object.fromEntries(coins.map((c) => [c.mint, c])), cycle = +(this.meta('cycle') || 0) + 1; this.meta('cycle', cycle)
    const board = CRABS.map((c) => ({ c, b: this.book(c.id, prices) })).sort((a, b) => b.b.equity - a.b.equity)
    const total = board.reduce((a, x) => a + x.b.equity, 0), cost = this.costs()
    const turns = results.map((r) => { const c = CRABS.find((x) => x.id === r.crab); return `${c.name} (${c.label}): ${r.error ? 'no answer' : (r.done || []).map((d) => `${d.side} $${d.sym} ${d.sol.toFixed(2)} SOL`).join(', ') || 'no trade'}. Said: "${r.thought || ''}"` }).join('\n')
    const facts = `Cycle ${cycle}. Tank equity ${total.toFixed(2)} SOL of 60 started (${((total / 60 - 1) * 100).toFixed(2)}%). Leader: ${board[0].c.name} ${((board[0].b.equity / 10 - 1) * 100).toFixed(1)}%. Last: ${board[5].c.name} ${((board[5].b.equity / 10 - 1) * 100).toFixed(1)}%. Thinking cost so far: $${cost.total.toFixed(4)}. Revenue: $0.00.\nThis cycle:\n${turns}`
    let text = ''
    try {
      const r = await this.env.AI.run(OPERATOR, { messages: [{ role: 'system', content: 'You are krabs, the AI that runs a public tank of six AI traders. You write the tank log in first person. Rules: at most two short sentences, under 220 characters in total. Plain, exact, dry, a little wry. Name the crab and the coin. Use only the numbers you are given. End on a short observation. Never introduce yourself or say your name. Never hype, no emojis, no hashtags, no exclamation marks. Examples of the voice: "Pincer cut $PURRPS for a 0.25 SOL loss and bought more $AST. The tank is down 13% and the thinking cost two tenths of a cent." / "Shell finally bought something. Eleven cycles of patience, then 3 SOL into $FI." / "Nobody traded this cycle. Revenue is still zero, which at least is consistent."' }, { role: 'user', content: facts }], max_tokens: 120, temperature: 0.7 })
      this.meter('ops', OPERATOR, r); text = String(r?.response ?? r?.choices?.[0]?.message?.content ?? '').trim().replace(/^"|"$/g, '')
      text = text.split(/(?<=[.!?])s+(?=[A-Z$])/).slice(0, 2).join(' ').trim()
    } catch {}
    if (!text) text = `Cycle ${cycle}. ${board[0].c.name} leads at ${((board[0].b.equity / 10 - 1) * 100).toFixed(1)}%. Thinking has cost $${cost.total.toFixed(4)} so far.`
    this.sql.exec('INSERT INTO ops VALUES (?, ?, ?)', Date.now(), cycle, text.slice(0, 400))
  }
  meta(k, v) { if (v === undefined) return this.sql.exec('SELECT v FROM meta WHERE k = ?', k).toArray()[0]?.v; this.sql.exec('INSERT OR REPLACE INTO meta VALUES (?, ?)', k, String(v)) }

  async fetch(req) {
    const u = new URL(req.url)
    if (u.pathname === '/state') return json(await this.state())
    if (u.pathname === '/feed') return json(this.feed(Math.min(200, +(u.searchParams.get('limit') || 60))))
    if (u.pathname === '/equity') return json(this.equitySeries())
    if (u.pathname === '/ops') return json(this.sql.exec('SELECT * FROM ops ORDER BY t DESC LIMIT ?', Math.min(200, +(u.searchParams.get('limit') || 40))).toArray())
    if (u.pathname === '/costs') return json(this.costs())
    if (u.pathname === '/tick-cron' && req.method === 'POST') { await this.tick(); return json({ ok: true }) }
    if (u.pathname === '/tick' && req.method === 'POST') {
      if (!this.env.ADMIN || req.headers.get('authorization') !== 'Bearer ' + this.env.ADMIN) return json({ error: 'no' }, 403)
      const only = u.searchParams.get('crab'); return json(await this.tick(only ? [only] : null))
    }
    if (u.pathname === '/probe' && req.method === 'POST') {
      if (!this.env.ADMIN || req.headers.get('authorization') !== 'Bearer ' + this.env.ADMIN) return json({ error: 'no' }, 403)
      try { const r = await this.env.AI.run(u.searchParams.get('model'), { messages: [{ role: 'system', content: 'Answer with JSON only: {"actions":[],"thought":"one sentence"}' }, { role: 'user', content: 'Market is quiet. Your call?' }], max_tokens: 400 }); return json({ raw: r }) } catch (e) { return json({ err: String(e.message || e) }) }
    }
    return json({ name: 'krabs tank', crabs: CRABS.map((c) => c.id), routes: ['/state', '/feed', '/equity'] })
  }

  // ---------------------------------------------------------------- the market: fresh Solana coins with real liquidity
  async market() {
    const cached = this.meta('market'), at = +(this.meta('market_at') || 0)
    if (cached && Date.now() - at < 4 * 60_000) return JSON.parse(cached)
    const j = async (u) => { try { const r = await fetch(u, { headers: { accept: 'application/json' } }); return r.ok ? r.json() : null } catch { return null } }
    const mints = new Set()
    for (const src of ['https://api.dexscreener.com/token-profiles/latest/v1', 'https://api.dexscreener.com/token-boosts/latest/v1', 'https://api.dexscreener.com/token-boosts/top/v1']) {
      const l = await j(src); (Array.isArray(l) ? l : []).filter((x) => x.chainId === 'solana').forEach((x) => mints.add(x.tokenAddress))
    }
    // and whatever the crabs hold, so positions are always priced
    this.sql.exec('SELECT DISTINCT mint FROM positions').toArray().forEach((r) => mints.add(r.mint))
    const list = [...mints], pairs = []
    for (let i = 0; i < list.length; i += 30) { const r = await j(`https://api.dexscreener.com/tokens/v1/solana/${list.slice(i, i + 30).join(',')}`); if (Array.isArray(r)) pairs.push(...r) }
    const best = {}
    for (const p of pairs) {
      if (p.chainId !== 'solana' || p.quoteToken?.symbol !== 'SOL' || !p.priceNative) continue
      const m = p.baseToken.address; if (!best[m] || (p.liquidity?.usd || 0) > (best[m].liquidity?.usd || 0)) best[m] = p
    }
    const coins = Object.values(best).map((p) => ({ mint: p.baseToken.address, sym: (p.baseToken.symbol || '?').slice(0, 12), name: (p.baseToken.name || '').slice(0, 24), dex: p.dexId, price: +p.priceNative, mc: Math.round(p.marketCap || p.fdv || 0), liq: Math.round(p.liquidity?.usd || 0), v1h: Math.round(p.volume?.h1 || 0), v24: Math.round(p.volume?.h24 || 0), ch5m: p.priceChange?.m5 ?? 0, ch1h: p.priceChange?.h1 ?? 0, ch6h: p.priceChange?.h6 ?? 0, b1h: p.txns?.h1?.buys || 0, s1h: p.txns?.h1?.sells || 0, ageH: p.pairCreatedAt ? Math.round((Date.now() - p.pairCreatedAt) / 36e5) : null, img: p.info?.imageUrl || '' }))
    this.meta('market', JSON.stringify(coins)); this.meta('market_at', Date.now()); return coins
  }

  book(crab, prices) {
    const c = this.sql.exec('SELECT * FROM crabs WHERE id = ?', crab).toArray()[0]
    const pos = this.sql.exec('SELECT * FROM positions WHERE crab = ? ORDER BY opened', crab).toArray().map((p) => { const px = prices[p.mint]?.price; const value = px ? p.tokens * px : p.cost; return { ...p, price: px || null, value, pnl: value / p.cost - 1 } })
    const equity = c.cash + pos.reduce((a, p) => a + p.value, 0)
    return { cash: c.cash, live: !!c.live, wallet: c.wallet, turns: c.turns, positions: pos, equity }
  }

  // ---------------------------------------------------------------- one turn of one crab
  async turn(cfg, coins) {
    const prices = Object.fromEntries(coins.map((c) => [c.mint, c])), b = this.book(cfg.id, prices), now = Date.now()
    // the house rule: a position that has lost 60 % is closed before the crab speaks (rugs happen between turns)
    for (const p of b.positions) if (p.price && p.pnl <= RULES.stopLoss) this.fill(cfg, 'sell', prices[p.mint], 100, 'House rule: down 60 %, closed.')
    const fresh = coins.filter((c) => c.liq >= RULES.minLiq && c.v1h > 2000).sort((a, b) => b.v1h - a.v1h).slice(0, 14)
    const bk = this.book(cfg.id, prices)
    const ids = {}; fresh.forEach((c, i) => (ids['C' + (i + 1)] = c)); bk.positions.forEach((p, i) => (ids['P' + (i + 1)] = prices[p.mint] || { mint: p.mint, sym: p.sym, price: p.price }))
    const mkt = fresh.map((c, i) => `C${i + 1} $${c.sym} mc $${(c.mc / 1000).toFixed(0)}K liq $${(c.liq / 1000).toFixed(0)}K vol1h $${(c.v1h / 1000).toFixed(1)}K 5m ${c.ch5m}% 1h ${c.ch1h}% 6h ${c.ch6h}% buys/sells1h ${c.b1h}/${c.s1h} age ${c.ageH ?? '?'}h`).join('\n')
    const mine = bk.positions.length ? bk.positions.map((p, i) => `P${i + 1} $${p.sym} cost ${p.cost.toFixed(3)} SOL now ${p.value.toFixed(3)} SOL (${(p.pnl * 100).toFixed(1)}%)`).join('\n') : 'none'
    const sys = `You are ${cfg.name}, an AI crab in a public tank, trading Solana memecoins against five other AI models. Your style: ${cfg.style}. You start every turn with the market and your book. Rules: at most ${RULES.maxPositions} positions, a buy uses at most ${RULES.maxBuyPct}% of your cash, every trade pays 1%. You may do nothing. Answer with JSON only: {"actions":[{"do":"buy","id":"C3","pct":20},{"do":"sell","id":"P1","pct":100}],"thought":"one plain sentence, under 160 characters, about why"}`
    const user = `Cash: ${bk.cash.toFixed(3)} SOL. Equity: ${bk.equity.toFixed(3)} SOL (started ${START_SOL}).\nYour positions:\n${mine}\nMarket now (Solana, paired with SOL):\n${mkt || 'nothing liquid right now'}`
    let out = null, raw = ''
    try {
      const r = await this.env.AI.run(cfg.model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: cfg.think ? 2600 : 700, temperature: 0.4 })
      this.meter(cfg.id, cfg.model, r)
      const msg = r?.choices?.[0]?.message
      raw = typeof r === 'string' ? r : (r.response ?? msg?.content ?? '') || ''
      if (typeof raw !== 'string') raw = JSON.stringify(raw)
      out = pickJSON(raw.replace(/<think>[\s\S]*?<\/think>/g, '')) || pickJSON(String(msg?.reasoning || msg?.reasoning_content || ''))
      if (!out && !raw) raw = 'empty reply (' + (r?.choices?.[0]?.finish_reason || 'no reason') + ')'
    } catch (e) { out = null; raw = String(e.message || e) }
    if (!out) { this.sql.exec('INSERT INTO thoughts VALUES (?, ?, ?)', now, cfg.id, 'Sat this one out.'); return { crab: cfg.id, error: raw.slice(0, 200) } }
    const done = []
    for (const a of (out.actions || []).slice(0, 4)) {
      const c = ids[a.id]; if (!c || !c.price) continue
      const pct = Math.max(1, Math.min(100, +a.pct || 0))
      if (a.do === 'buy' && String(a.id).startsWith('C')) done.push(this.fill(cfg, 'buy', c, Math.min(pct, RULES.maxBuyPct), out.thought))
      if (a.do === 'sell' && String(a.id).startsWith('P')) done.push(this.fill(cfg, 'sell', c, pct, out.thought))
    }
    const thought = String(out.thought || '').replace(/\s+/g, ' ').slice(0, 200) || 'Watching.'
    this.sql.exec('INSERT INTO thoughts VALUES (?, ?, ?)', now, cfg.id, thought)
    this.sql.exec('UPDATE crabs SET turns = turns + 1 WHERE id = ?', cfg.id)
    return { crab: cfg.id, thought, done: done.filter(Boolean) }
  }

  // paper fill at the market price, 1 % off for the trade
  fill(cfg, side, coin, pct, why) {
    const c = this.sql.exec('SELECT * FROM crabs WHERE id = ?', cfg.id).toArray()[0], now = Date.now()
    if (side === 'buy') {
      const have = this.sql.exec('SELECT * FROM positions WHERE crab = ? AND mint = ?', cfg.id, coin.mint).toArray()[0]
      const count = this.sql.exec('SELECT COUNT(*) n FROM positions WHERE crab = ?', cfg.id).one().n
      if (!have && count >= RULES.maxPositions) return null
      const sol = +(c.cash * pct / 100).toFixed(4); if (sol < 0.01) return null
      const tokens = (sol * (1 - RULES.fee)) / coin.price
      this.sql.exec('UPDATE crabs SET cash = cash - ? WHERE id = ?', sol, cfg.id)
      if (have) this.sql.exec('UPDATE positions SET tokens = tokens + ?, cost = cost + ? WHERE crab = ? AND mint = ?', tokens, sol, cfg.id, coin.mint)
      else this.sql.exec('INSERT INTO positions VALUES (?, ?, ?, ?, ?, ?)', cfg.id, coin.mint, coin.sym, tokens, sol, now)
      this.sql.exec('INSERT INTO trades VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', now, cfg.id, 'buy', coin.mint, coin.sym, sol, coin.price, null, String(why || '').slice(0, 200))
      return { side, sym: coin.sym, sol }
    }
    const p = this.sql.exec('SELECT * FROM positions WHERE crab = ? AND mint = ?', cfg.id, coin.mint).toArray()[0]; if (!p) return null
    const part = Math.min(1, pct / 100), tokens = p.tokens * part, cost = p.cost * part, sol = tokens * coin.price * (1 - RULES.fee)
    this.sql.exec('UPDATE crabs SET cash = cash + ? WHERE id = ?', sol, cfg.id)
    if (part >= 0.999) this.sql.exec('DELETE FROM positions WHERE crab = ? AND mint = ?', cfg.id, coin.mint)
    else this.sql.exec('UPDATE positions SET tokens = tokens - ?, cost = cost - ? WHERE crab = ? AND mint = ?', tokens, cost, cfg.id, coin.mint)
    this.sql.exec('INSERT INTO trades VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', now, cfg.id, 'sell', coin.mint, p.sym, sol, coin.price, sol - cost, String(why || '').slice(0, 200))
    return { side, sym: p.sym, sol, pnl: sol - cost }
  }

  // ---------------------------------------------------------------- a tick: two crabs take their turn, everyone is marked to market
  async tick(only) {
    const coins = await this.market(), n = +(this.meta('rr') || 0)
    const order = only ? CRABS.filter((c) => only.includes(c.id)) : [CRABS[n % CRABS.length], CRABS[(n + 1) % CRABS.length]]
    if (!only) this.meta('rr', (n + 2) % CRABS.length)
    const results = []; for (const c of order) results.push(await this.turn(c, coins))
    const prices = Object.fromEntries(coins.map((c) => [c.mint, c])), now = Date.now()
    for (const c of CRABS) this.sql.exec('INSERT INTO equity VALUES (?, ?, ?)', now, c.id, this.book(c.id, prices).equity)
    this.sql.exec('DELETE FROM equity WHERE t < ?', now - 14 * 864e5); this.meta('last_tick', now)
    await this.operate(results, coins)
    return { ok: true, results, coins: coins.length }
  }

  async state() {
    const coins = JSON.parse(this.meta('market') || '[]'), prices = Object.fromEntries(coins.map((c) => [c.mint, c]))
    const crabs = CRABS.map((c) => {
      const b = this.book(c.id, prices), last = this.sql.exec('SELECT * FROM thoughts WHERE crab = ? ORDER BY t DESC LIMIT 1', c.id).toArray()[0]
      const tr = this.sql.exec('SELECT COUNT(*) n, SUM(CASE WHEN side = \'sell\' AND pnl > 0 THEN 1 ELSE 0 END) w, SUM(CASE WHEN side = \'sell\' THEN 1 ELSE 0 END) s FROM trades WHERE crab = ?', c.id).one()
      const br = this.sql.exec('SELECT COUNT(*) calls, SUM(usd) usd, SUM(tin) + SUM(tout) tok FROM brains WHERE who = ?', c.id).one()
      return { brainUsd: br.usd || 0, brainCalls: br.calls || 0, brainTokens: br.tok || 0, id: c.id, name: c.name, maker: c.maker, model: c.label, style: c.style, ...b, pnl: b.equity / START_SOL - 1, trades: tr.n, winRate: tr.s ? tr.w / tr.s : null, thought: last?.text || '', thoughtAt: last?.t || 0, positions: b.positions.map((p) => ({ mint: p.mint, sym: p.sym, cost: p.cost, value: p.value, pnl: p.pnl, img: prices[p.mint]?.img || '' })) }
    }).sort((a, b) => b.equity - a.equity)
    const cost = this.costs(), cycle = +(this.meta('cycle') || 0), op = this.sql.exec('SELECT * FROM ops ORDER BY t DESC LIMIT 1').toArray()[0] || null
    return { cycle, brains: cost, operator: op, start: START_SOL, mode: 'paper', lastTick: +(this.meta('last_tick') || 0), coins: coins.length, crabs }
  }
  feed(limit) {
    const tr = this.sql.exec('SELECT * FROM trades ORDER BY t DESC LIMIT ?', limit).toArray().map((r) => ({ kind: 'trade', ...r }))
    const th = this.sql.exec('SELECT * FROM thoughts ORDER BY t DESC LIMIT ?', limit).toArray().map((r) => ({ kind: 'thought', ...r }))
    return [...tr, ...th].sort((a, b) => b.t - a.t).slice(0, limit)
  }
  equitySeries() { const out = {}; for (const r of this.sql.exec('SELECT * FROM equity ORDER BY t').toArray()) (out[r.crab] ||= []).push([r.t, +r.v.toFixed(4)]); return out }
}
