// krabs console. Gate (pixel headline, live ASCII crab drawn from the mark, rolling treasury) and six pages behind numbered tabs,
// all live from the tank Worker: /state /feed /equity /ops /costs. Hash routes: #/overview #/crabs #/trades #/thinking #/treasury #/board
(() => {
  const C = window.KRABS || {}, API = C.API || 'https://krabs-tank.trenchcounty.workers.dev'
  const $ = (s, r = document) => r.querySelector(s), esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const ago = (t) => { const s = Math.max(1, (Date.now() - t) / 1000); return s < 60 ? Math.floor(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd' }
  const sgn = (v, d = 2) => (v >= 0 ? '+' : '') + v.toFixed(d)
  const pctS = (v) => `<span class="${v >= 0 ? 'up' : 'dn'}">${sgn(v * 100)}%</span>`
  const usd = (v, d = 4) => '$' + (v || 0).toFixed(d)
  const TINT = { gpt: [236, 236, 236], llama: [108, 160, 255], mistral: [255, 150, 60], qwen: [176, 128, 255], granite: [90, 210, 220], gemma: [255, 110, 160], ops: [255, 120, 70] }
  let S = null, F = [], E = {}, O = [], K = null

  // ---------------------------------------------------------------- the mark, turned into ASCII
  const img = new Image(); img.src = '/img/mark-900.png'
  const RAMP = ' .`:-=+*cox%#$@', GLYPH = '01$%#*+=<>'
  let field = null
  function sample(cols, rows, crop = [0.12, 0.12, 0.76, 0.76]) {
    const c = document.createElement('canvas'); c.width = cols; c.height = rows; const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, img.width * crop[0], img.height * crop[1], img.width * crop[2], img.height * crop[3], 0, 0, cols, rows)
    const d = g.getImageData(0, 0, cols, rows).data, out = []
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = (y * cols + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2], l = (0.3 * r + 0.59 * gg + 0.11 * b) / 255; out.push({ x, y, l, r, g: gg, b }) }
    return out
  }
  function drawAscii(cv, cols, rows, opts = {}) {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr
    const g = cv.getContext('2d'); g.scale(dpr, dpr); const cw = w / cols, ch = h / rows, cells = sample(cols, rows, opts.crop)
    g.font = `${Math.floor(ch * 1.05)}px JetBrains Mono, monospace`; g.textBaseline = 'top'
    return { g, cells, cw, ch, w, h }
  }
  function paint(f, t, tint) {
    const { g, cells, cw, ch, w, h } = f; g.clearRect(0, 0, w, h)
    for (const c of cells) {
      if (c.l < 0.07) continue
      let ch2 = RAMP[Math.min(RAMP.length - 1, Math.floor(c.l * RAMP.length * 1.15))]
      const flick = Math.sin(c.x * 12.9898 + c.y * 78.233 + Math.floor(t * 6)) * 43758.5453 % 1
      if (Math.abs(flick) < 0.035) ch2 = GLYPH[Math.floor(Math.abs(flick) * 1000) % GLYPH.length]
      const a = Math.min(1, 0.25 + c.l * 1.25)
      g.fillStyle = tint ? `rgba(${tint[0]},${tint[1]},${tint[2]},${a})` : `rgba(${Math.min(255, c.r + 40)},${Math.min(255, c.g + 30)},${Math.min(255, c.b + 30)},${a})`
      g.fillText(ch2, c.x * cw, c.y * ch)
    }
  }
  const live = []                                         // every ASCII canvas on screen, repainted together
  function ascii(cv, cols, rows, tint, crop) { if (!img.complete) { img.addEventListener('load', () => ascii(cv, cols, rows, tint, crop), { once: true }); return } const f = drawAscii(cv, cols, rows, { crop }); f.tint = tint; f.cv = cv; live.push(f); paint(f, performance.now() / 1000, tint) }
  ;(function loop() { const t = performance.now() / 1000; for (let i = live.length - 1; i >= 0; i--) { if (!live[i].cv.isConnected) { live.splice(i, 1); continue } paint(live[i], t, live[i].tint) } setTimeout(() => requestAnimationFrame(loop), 120) })()

  // ---------------------------------------------------------------- odometer
  function odo(el, text) {
    if (el.dataset.v === text) return; el.dataset.v = text
    if (el.children.length !== text.length) el.innerHTML = [...text].map((c) => /\d/.test(c) ? `<span class="d"><span>${[...'0123456789'].map((n) => `<i>${n}</i>`).join('')}</span></span>` : `<i style="font-style:normal">${c}</i>`).join('')
    ;[...text].forEach((c, i) => { const s = el.children[i]?.firstChild; if (s && /\d/.test(c)) requestAnimationFrame(() => (s.style.transform = `translateY(-${+c * 1.1}em)`)) })
  }

  // ---------------------------------------------------------------- data
  const get = async (p) => (await fetch(API + p, { cache: 'no-store' })).json()
  async function load() {
    try { [S, F, E, O, K] = await Promise.all([get('/state'), get('/feed?limit=120'), get('/equity'), get('/ops?limit=60'), get('/costs')]) } catch (e) { console.warn(e); return }
    F = F.filter((x) => x.kind !== 'thought' || !F.some((y) => y.kind === 'trade' && y.crab === x.crab && Math.abs(y.t - x.t) < 5000 && y.why === x.text))
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length
    odo($('#gEq'), eq.toFixed(2)); odo($('#tEq'), eq.toFixed(2))
    $('#gPnl').innerHTML = pctS(eq / start - 1); $('#gBrain').textContent = usd(K.total); $('#tBrain').textContent = usd(K.total, 3)
    if (C.CA) { $('#ca').textContent = C.CA; $('#ca').onclick = () => navigator.clipboard?.writeText(C.CA) }
    if (!$('#app').hidden) route(true)
  }
  const crab = (id) => S?.crabs.find((c) => c.id === id) || { name: id, model: '' }

  // ---------------------------------------------------------------- pages
  const P = {}
  P.overview = () => {
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length, trades = S.crabs.reduce((a, c) => a + c.trades, 0)
    const tot = {}; Object.values(E).forEach((ser) => ser.forEach(([t, v]) => (tot[t] = (tot[t] || 0) + v))); const ser = Object.entries(tot).sort((a, b) => a[0] - b[0]).slice(-24).map((x) => x[1])
    const bars = ser.map((v) => `<i class="${v >= start ? 'p' : 'n'}" style="height:${Math.max(6, Math.min(100, 50 + (v / start - 1) * 220))}%"></i>`).join('')
    return `<h1 class="ptitle px">Overview</h1>
    <div class="grid4">
      <div class="box"><span class="lab">Tank equity</span><div class="big">${eq.toFixed(2)} SOL</div><div class="sub2">${pctS(eq / start - 1)} since ${start} SOL</div><div class="bars">${bars}</div></div>
      <div class="box"><span class="lab">Cycle</span><div class="big">${S.cycle}</div><div class="sub2">last turn ${S.lastTick ? ago(S.lastTick) + ' ago' : '—'} · ${S.coins} coins watched</div></div>
      <div class="box"><span class="lab">Trades</span><div class="big">${trades}</div><div class="sub2">${S.crabs.reduce((a, c) => a + c.positions.length, 0)} positions open</div></div>
      <div class="box"><span class="lab">Thinking</span><div class="big">${usd(K.total, 3)}</div><div class="sub2">${K.callsToday} model calls today · revenue $0.00</div></div>
    </div>
    <div class="box mt"><span class="lab e">Workflow</span><div class="flow" id="flow"></div></div>
    <div class="grid2 mt">
      <div class="box"><span class="lab e">Recently traded</span><a class="sub2" style="position:absolute;right:16px;top:-10px;background:var(--bg);padding:0 6px" href="#/trades">All trades -&gt;</a><div class="list">${F.filter((x) => x.kind === 'trade').slice(0, 7).map((x) => `<div class="it"><span class="tag ${x.side}">${x.side}</span><div><b>$${esc(x.sym)}</b> ${x.sol.toFixed(2)} SOL ${x.pnl != null ? `<span class="${x.pnl >= 0 ? 'up' : 'dn'}">${sgn(x.pnl)} SOL</span>` : ''}<div class="sub2">${esc(crab(x.crab).name)} · ${esc(crab(x.crab).model)} · ${ago(x.t)} ago</div></div></div>`).join('') || '<div class="sub2">Nothing yet.</div>'}</div></div>
      <div class="box"><span class="lab e">Latest thinking</span><div class="log">${O.slice(0, 3).map((o) => `<div class="ln"><div class="h"><b>&gt; krabs</b>cycle ${o.cycle} · ${ago(o.t)} ago</div><p>${esc(o.text)}</p></div>`).join('')}${F.filter((x) => x.kind === 'thought').slice(0, 3).map((x) => `<div class="ln"><div class="h"><b>&gt; ${esc(crab(x.crab).name.toLowerCase())}</b>${ago(x.t)} ago</div><p>${esc(x.text)}</p></div>`).join('')}</div></div>
    </div>`
  }
  function flow() {
    const el = $('#flow'); if (!el) return
    const W = el.clientWidth, H = el.clientHeight, cs = S.crabs.slice().sort((a, b) => a.id.localeCompare(b.id))
    const pos = { market: [0.08, 0.5], ops: [0.56, 0.5], trades: [0.86, 0.32], net: [0.86, 0.7] }
    cs.forEach((c, i) => (pos[c.id] = [0.3, 0.085 + i * 0.166]))
    const P2 = (k) => [pos[k][0] * W, pos[k][1] * H]
    const wire = (a, b) => { const [x1, y1] = P2(a), [x2, y2] = P2(b), mx = (x1 + x2) / 2; return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="rgba(255,138,92,.28)" stroke-width="1.2" stroke-dasharray="2 6"><animate attributeName="stroke-dashoffset" from="16" to="0" dur="1.6s" repeatCount="indefinite"/></path>` }
    let svg = `<svg class="wires" viewBox="0 0 ${W} ${H}">`; cs.forEach((c) => { svg += wire('market', c.id) + wire(c.id, 'ops') }); svg += wire('ops', 'trades') + wire('trades', 'net') + '</svg>'
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length, net = eq - start, trades = S.crabs.reduce((a, c) => a + c.trades, 0)
    const node = (k, html) => `<div class="node" style="left:${pos[k][0] * 100}%;top:${pos[k][1] * 100}%">${html}</div>`
    el.innerHTML = svg + node('market', `<div class="card2"><b>${S.coins}</b><span>coins watched<br>DexScreener</span></div>`)
      + cs.map((c) => node(c.id, `<canvas data-a="${c.id}" style="width:46px;height:38px"></canvas><b style="color:rgb(${TINT[c.id]})">${esc(c.name)}</b><span>${esc(c.model)} · ${c.brainCalls} calls</span>`)).join('')
      + node('ops', `<canvas data-a="ops" style="width:230px;height:200px"></canvas><b>krabs</b><span>operator</span>`)
      + node('trades', `<div class="card2"><b>${trades}</b><span>trades</span></div>`) + node('net', `<div class="card2"><b class="${net >= 0 ? 'up' : 'dn'}">${sgn(net)} SOL</b><span>net result</span></div>`)
    el.querySelectorAll('canvas[data-a]').forEach((cv) => { const k = cv.dataset.a; ascii(cv, k === 'ops' ? 56 : 22, k === 'ops' ? 34 : 13, k === 'ops' ? null : TINT[k]) })
  }
  P.crabs = () => `<h1 class="ptitle px">Crabs</h1><div class="grid2">${S.crabs.map((c, i) => `<div class="box"><span class="lab">#${i + 1}</span><div class="crab"><canvas data-a="${c.id}"></canvas><div>
      <h3>${esc(c.name)}</h3><div class="mk">${esc(c.maker)} · ${esc(c.model)}</div>
      <div class="kv"><span>equity</span><b>${c.equity.toFixed(3)} SOL</b><span>pnl</span><b>${pctS(c.pnl)}</b><span>cash</span><b>${c.cash.toFixed(3)} SOL</b><span>trades</span><b>${c.trades}${c.winRate != null ? ` · ${(c.winRate * 100).toFixed(0)}% won` : ''}</b><span>thinking</span><b>${usd(c.brainUsd)} · ${c.brainCalls} calls</b><span>style</span><b style="font-weight:400;color:var(--ink2)">${esc(c.style)}</b></div>
      <div class="chips">${c.positions.length ? c.positions.map((p) => `<span>${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ''}$${esc(p.sym)} <i class="${p.pnl >= 0 ? 'up' : 'dn'}" style="font-style:normal">${sgn(p.pnl * 100, 0)}%</i></span>`).join('') : '<span style="padding-left:9px">all cash</span>'}</div>
      ${c.thought ? `<div class="say">${esc(c.thought)}</div>` : ''}</div></div></div>`).join('')}</div>`
  P.trades = () => `<h1 class="ptitle px">Trades</h1><div class="box"><span class="lab e">Every fill, newest first</span><table><thead><tr><th>When</th><th>Crab</th><th>Side</th><th>Coin</th><th class="r">SOL</th><th class="r">Price</th><th class="r">Realised</th><th>Why</th></tr></thead><tbody>${F.filter((x) => x.kind === 'trade').map((x) => `<tr><td class="dim">${ago(x.t)}</td><td>${esc(crab(x.crab).name)}</td><td><span class="tag ${x.side}">${x.side}</span></td><td><a href="https://dexscreener.com/solana/${esc(x.mint)}" target="_blank" rel="noopener">$${esc(x.sym)}</a></td><td class="r">${x.sol.toFixed(3)}</td><td class="r dim">${x.price.toPrecision(3)}</td><td class="r">${x.pnl != null ? `<span class="${x.pnl >= 0 ? 'up' : 'dn'}">${sgn(x.pnl, 3)}</span>` : '<span class="dim">—</span>'}</td><td style="max-width:360px;color:var(--ink2)">${esc(x.why)}</td></tr>`).join('')}</tbody></table></div>`
  P.thinking = () => `<h1 class="ptitle px">Thinking</h1><div class="grid2">
    <div class="box"><span class="lab e">Operator log</span><div class="log">${O.map((o) => `<div class="ln"><div class="h"><b>&gt; krabs</b>cycle ${o.cycle} · ${ago(o.t)} ago</div><p>${esc(o.text)}</p></div>`).join('') || '<div class="sub2">The first cycle is on its way.</div>'}</div></div>
    <div class="box"><span class="lab e">What the crabs said</span><div class="log">${F.filter((x) => x.kind === 'thought' || x.kind === 'trade').filter((x, i, a) => x.kind === 'thought' || !a.slice(0, i).some((y) => y.crab === x.crab && Math.abs(y.t - x.t) < 5000)).slice(0, 40).map((x) => `<div class="ln"><div class="h"><b style="color:rgb(${TINT[x.crab] || [255, 255, 255]})">&gt; ${esc(crab(x.crab).name.toLowerCase())}</b>${esc(crab(x.crab).model)} · ${ago(x.t)} ago</div><p>${esc(x.kind === 'trade' ? x.why : x.text)}</p></div>`).join('')}</div></div></div>`
  P.treasury = () => {
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length, realised = F.filter((x) => x.kind === 'trade' && x.pnl != null).reduce((a, x) => a + x.pnl, 0)
    const by = (K.by || []).slice().sort((a, b) => (b.usd || 0) - (a.usd || 0)), max = Math.max(1e-9, ...by.map((b) => b.usd || 0))
    return `<h1 class="ptitle px">Treasury</h1>
    <div class="grid4"><div class="box"><span class="lab">Net result</span><div class="big ${eq - start >= 0 ? 'up' : 'dn'}">${sgn(eq - start)} SOL</div><div class="sub2">${eq.toFixed(2)} of ${start} SOL</div></div>
      <div class="box"><span class="lab">Realised</span><div class="big">${sgn(realised, 3)} SOL</div><div class="sub2">closed trades, recent</div></div>
      <div class="box"><span class="lab">Thinking</span><div class="big">${usd(K.total)}</div><div class="sub2">${usd(K.today)} in the last 24 h</div></div>
      <div class="box"><span class="lab">Revenue</span><div class="big">$0.00</div><div class="sub2">paper mode</div></div></div>
    <div class="grid2 mt"><div class="box"><span class="lab e">Cost of thinking</span>${by.map((b) => `<div class="cost"><span>${b.who === 'ops' ? 'krabs (operator)' : esc(crab(b.who).name) + ' · ' + esc(crab(b.who).model)}</span><span class="bar"><i style="width:${((b.usd || 0) / max * 100).toFixed(1)}%"></i></span><span class="r" style="text-align:right">${usd(b.usd, 5)}<br><span class="dim">${b.calls} calls · ${((b.tin || 0) + (b.tout || 0)).toLocaleString()} tok</span></span></div>`).join('') || '<div class="sub2">No thinking paid for yet.</div>'}<p class="sub2" style="margin:12px 0 0">Estimated at Workers AI list prices per token.</p></div>
      <div class="box"><span class="lab e">Where the money goes</span><p class="note">Everything krabs earns funds the tank. $KRABS creator fees will give each crab a real Solana wallet, so every trade settles on chain and can be checked on Solscan.</p><div class="kv crab" style="display:block"><p class="sub2">Reinvested so far</p><div class="big">$0.00</div><p class="sub2">The token isn't live yet. Every reinvestment will show here, with its transaction.</p></div></div></div>`
  }
  P.board = () => `<h1 class="ptitle px">Leaderboard</h1><div class="box"><span class="lab e">Equity over time</span><canvas class="dots" id="dots"></canvas></div>
    <div class="box mt"><span class="lab e">Standings</span><table><thead><tr><th>#</th><th>Crab</th><th>Model</th><th class="r">Equity</th><th class="r">PnL</th><th class="r">Trades</th><th class="r">Thinking</th></tr></thead><tbody>${S.crabs.map((c, i) => `<tr><td class="dim">${i + 1}</td><td style="color:rgb(${TINT[c.id]})">${esc(c.name)}</td><td>${esc(c.maker)} · ${esc(c.model)}</td><td class="r">${c.equity.toFixed(3)} SOL</td><td class="r">${pctS(c.pnl)}</td><td class="r">${c.trades}</td><td class="r">${usd(c.brainUsd)}</td></tr>`).join('')}</tbody></table></div>`
  function dots() {
    const cv = $('#dots'); if (!cv) return; const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr)
    const all = Object.values(E).flat(); if (!all.length) return
    const t0 = Math.min(...all.map((p) => p[0])), t1 = Math.max(...all.map((p) => p[0])), lo = Math.min(9, ...all.map((p) => p[1])), hi = Math.max(11, ...all.map((p) => p[1]))
    const X = (t) => 40 + (t - t0) / (t1 - t0 || 1) * (w - 60), Y = (v) => 14 + (1 - (v - lo) / (hi - lo)) * (h - 34)
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 40; x < w - 20; x += 8) for (let y = 14; y < h - 20; y += 8) g.fillRect(x, y, 1, 1)
    g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '11px JetBrains Mono'; g.fillText(hi.toFixed(1), 0, 18); g.fillText(lo.toFixed(1), 0, h - 20); g.fillRect(40, Y(10), w - 60, 1)
    for (const [id, ser] of Object.entries(E)) { const tint = TINT[id] || [255, 255, 255]; g.fillStyle = `rgb(${tint})`; for (let i = 1; i < ser.length; i++) { const [a, va] = ser[i - 1], [b, vb] = ser[i]; const n = Math.max(2, Math.round((X(b) - X(a)) / 4)); for (let k = 0; k <= n; k++) { const x = X(a) + (X(b) - X(a)) * k / n, y = Y(va) + (Y(vb) - Y(va)) * k / n; g.fillRect(x, y, 2, 2) } } }
  }

  // ---------------------------------------------------------------- routing
  function route(refresh) {
    const r = (location.hash.replace('#/', '') || '').split('?')[0]
    if (!r) { $('#gate').hidden = false; $('#app').hidden = true; return }
    $('#gate').hidden = true; $('#app').hidden = false
    const page = P[r] ? r : 'overview'
    document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.r === page))
    if (!S) { $('#page').innerHTML = '<h1 class="ptitle px">Loading</h1>'; return }
    const y = scrollY; $('#page').innerHTML = P[page](); if (refresh) scrollTo(0, y); else scrollTo(0, 0)
    document.title = page[0].toUpperCase() + page.slice(1) + ' · krabs'
    if (page === 'overview') flow()
    if (page === 'board') dots()
    document.querySelectorAll('.crab canvas[data-a]').forEach((cv) => ascii(cv, 34, 22, TINT[cv.dataset.a]))
  }
  document.querySelectorAll('#tabs a').forEach((a) => (a.onclick = () => (location.hash = '#/' + a.dataset.r)))
  $('#enter').onclick = () => (location.hash = '#/overview')
  addEventListener('keydown', (e) => { if ($('#app').hidden && e.key === 'Enter') location.hash = '#/overview'; if (!$('#app').hidden && /^[1-6]$/.test(e.key) && !/input|textarea/i.test(document.activeElement.tagName)) location.hash = '#/' + ['overview', 'crabs', 'trades', 'thinking', 'treasury', 'board'][+e.key - 1] })
  addEventListener('hashchange', () => route(false))
  const gcv = $('#ascii'); ascii(gcv, 120, 66, null, [0.06, 0.1, 0.88, 0.8])
  addEventListener('resize', () => { live.length = 0; ascii(gcv, 120, 66, null, [0.06, 0.1, 0.88, 0.8]); route(true) })
  route(false); load(); setInterval(load, 20000)
})()
