// the operator and the cost of thinking: every model call is metered (tokens, estimated USD at Workers AI list prices) and after
// each cycle "krabs", the operator, writes one first-person line about the tank. New routes: /ops, /costs. /state gains cycle + brains.
const fs = require('fs'), f = 'D:/cooks/krabs/tank/src/index.js'
let s = fs.readFileSync(f, 'utf8')
if (s.includes('CREATE TABLE IF NOT EXISTS brains')) { console.log('already'); process.exit(0) }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, () => b) }
// list prices, USD per million tokens (input, output); estimates where Cloudflare's price list is per neuron
rep("const RULES = {", `const PRICE = { gpt: [0.35, 0.75], llama: [0.29, 2.25], mistral: [0.35, 0.56], qwen: [0.3, 1.0], granite: [0.017, 0.11], gemma: [0.1, 0.4], ops: [0.29, 2.25] }
const OPERATOR = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const RULES = {`)
rep("      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);`)", `      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS brains (t INTEGER, who TEXT, model TEXT, tin INTEGER, tout INTEGER, usd REAL);
      CREATE TABLE IF NOT EXISTS ops (t INTEGER, cycle INTEGER, text TEXT);\`)`)
// meter every crab call
rep("      const msg = r?.choices?.[0]?.message", "      this.meter(cfg.id, cfg.model, r)\n      const msg = r?.choices?.[0]?.message")
rep("  meta(k, v) {", `  meter(who, model, r) {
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
    const turns = results.map((r) => { const c = CRABS.find((x) => x.id === r.crab); return \`\${c.name} (\${c.label}): \${r.error ? 'no answer' : (r.done || []).map((d) => \`\${d.side} $\${d.sym} \${d.sol.toFixed(2)} SOL\`).join(', ') || 'no trade'}. Said: "\${r.thought || ''}"\` }).join('\\n')
    const facts = \`Cycle \${cycle}. Tank equity \${total.toFixed(2)} SOL of 60 started (\${((total / 60 - 1) * 100).toFixed(2)}%). Leader: \${board[0].c.name} \${((board[0].b.equity / 10 - 1) * 100).toFixed(1)}%. Last: \${board[5].c.name} \${((board[5].b.equity / 10 - 1) * 100).toFixed(1)}%. Thinking cost so far: $\${cost.total.toFixed(4)}. Revenue: $0.00.\\nThis cycle:\\n\${turns}\`
    let text = ''
    try {
      const r = await this.env.AI.run(OPERATOR, { messages: [{ role: 'system', content: 'You are krabs, the AI that runs a public tank of six AI traders. You write the tank log in first person: plain, dry, exact, a little wry, never hype, no emojis, no hashtags. One to three short sentences. Use the real numbers you are given and nothing else.' }, { role: 'user', content: facts }], max_tokens: 160, temperature: 0.6 })
      this.meter('ops', OPERATOR, r); text = String(r?.response ?? r?.choices?.[0]?.message?.content ?? '').trim().replace(/^"|"$/g, '')
    } catch {}
    if (!text) text = \`Cycle \${cycle}. \${board[0].c.name} leads at \${((board[0].b.equity / 10 - 1) * 100).toFixed(1)}%. Thinking has cost $\${cost.total.toFixed(4)} so far.\`
    this.sql.exec('INSERT INTO ops VALUES (?, ?, ?)', Date.now(), cycle, text.slice(0, 400))
  }
  meta(k, v) {`)
rep("    this.sql.exec('DELETE FROM equity WHERE t < ?', now - 14 * 864e5); this.meta('last_tick', now)", "    this.sql.exec('DELETE FROM equity WHERE t < ?', now - 14 * 864e5); this.meta('last_tick', now)\n    await this.operate(results, coins)")
rep("    if (u.pathname === '/equity') return json(this.equitySeries())", "    if (u.pathname === '/equity') return json(this.equitySeries())\n    if (u.pathname === '/ops') return json(this.sql.exec('SELECT * FROM ops ORDER BY t DESC LIMIT ?', Math.min(200, +(u.searchParams.get('limit') || 40))).toArray())\n    if (u.pathname === '/costs') return json(this.costs())")
rep("    return { start: START_SOL, mode: 'paper', lastTick:", "    const cost = this.costs(), cycle = +(this.meta('cycle') || 0), op = this.sql.exec('SELECT * FROM ops ORDER BY t DESC LIMIT 1').toArray()[0] || null\n    return { cycle, brains: cost, operator: op, start: START_SOL, mode: 'paper', lastTick:")
// each crab's own brain spend on its card
rep("      return { id: c.id, name: c.name, maker: c.maker, model: c.label,", "      const br = this.sql.exec('SELECT COUNT(*) calls, SUM(usd) usd, SUM(tin) + SUM(tout) tok FROM brains WHERE who = ?', c.id).one()\n      return { brainUsd: br.usd || 0, brainCalls: br.calls || 0, brainTokens: br.tok || 0, id: c.id, name: c.name, maker: c.maker, model: c.label,")
fs.writeFileSync(f, s); console.log('ok')
