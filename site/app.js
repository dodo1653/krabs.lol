// krabs console. Gate (pixel headline with code running inside the letters, live ASCII crab drawn from the mark, rolling
// treasury) and six pages behind numbered tabs, all live from the tank Worker: /state /feed /equity /ops /costs.
// Motion follows SIE's system: a spring-driven tab pill (k 520, c 40), page out .16s / in .45s expo, cards staggered 70 ms,
// digits rolling on springs (k 120, c 20, m .9), block titles typing in at 70 ms a letter, pulses running along the pipes.
(() => {
  const C = window.KRABS || {}, API = C.API || 'https://krabs-tank.trenchcounty.workers.dev'
  const $$ = (s) => [...document.querySelectorAll(s)]
  const $ = (s, r = document) => r.querySelector(s), esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const ago = (t) => { const s = Math.max(1, (Date.now() - t) / 1000); return s < 60 ? Math.floor(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd' }
  const sgn = (v, d = 2) => (v >= 0 ? '+' : '') + v.toFixed(d)
  const pctS = (v) => `<span class="${v >= 0 ? 'up' : 'dn'}">${sgn(v * 100)}%</span>`
  const usd = (v, d = 4) => '$' + (v || 0).toFixed(d)
  const TINT = { gpt: [236, 236, 236], llama: [108, 160, 255], mistral: [255, 150, 60], qwen: [176, 128, 255], granite: [90, 210, 220], gemma: [255, 110, 160], ops: [255, 120, 70] }
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
  let S = null, F = [], E = {}, O = [], K = null, PI = { open: [], recent: [], board: [] }, BA = { open: [], closed: [] }, AS = [], BK = null, booksAt = 0
  const store = { get: (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } }
  let pickCrab = 'granite'

  // ---------------------------------------------------------------- springs
  function spring(from, to, o, set, done) {
    const tok = { stop: false }
    if (RM || from === to) { set(to); done && done(); return tok }
    let x = from, v = 0, last = performance.now(); const eps = o.eps || 0.001
    const step = (now) => {
      if (tok.stop) return
      const dt = Math.min(0.04, (now - last) / 1000) || 0.016; last = now
      for (let i = 0; i < 6; i++) { const h = dt / 6, a = (-o.k * (x - to) - o.c * v) / (o.m || 1); v += a * h; x += v * h }
      if (Math.abs(x - to) < eps && Math.abs(v) < eps * 10) { set(to); done && done(); return }
      set(x); requestAnimationFrame(step)
    }
    requestAnimationFrame(step); return tok
  }

  // ---------------------------------------------------------------- rolling digits (each digit a 0-9 column on a spring)
  const ROLL = {}
  function roll(el, text, key, zero) {
    key = key || el.dataset.roll || el.id
    if (el.dataset.v === text) return; el.dataset.v = text
    const prev = ROLL[key], chars = [...text], st = {}, row = document.createElement('span'); row.className = 'rolling-row'; row.setAttribute('aria-hidden', 'true')
    chars.forEach((ch, t) => {
      const kr = chars.length - t
      if (!/\d/.test(ch)) { const s = document.createElement('span'); s.className = 'rolling-sym'; s.textContent = ch; row.appendChild(s); return }
      const d = document.createElement('span'), col = document.createElement('span'); d.className = 'rolling-digit'; col.className = 'rolling-col'
      col.innerHTML = '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>'
      d.appendChild(col); row.appendChild(d)
      const target = -(+ch) * 10, p = prev && prev[kr], from = p ? p.y : zero ? 0 : target, rec = { y: from }
      if (p && p.tok) p.tok.stop = true
      st[kr] = rec; col.style.transform = `translateY(${from}%)`
      rec.tok = spring(from, target, { k: 120, c: 20, m: 0.9, eps: 0.05 }, (y) => { rec.y = y; col.style.transform = `translateY(${y}%)` })
    })
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text
    el.textContent = ''; el.append(sr, row); ROLL[key] = st
  }
  const R = (key, text) => `<span class="roll" data-roll="${key}">${esc(text)}</span>`

  // ---------------------------------------------------------------- block titles (pixel face + double-line shadow, typed in)
  const FONT = {
    A: ['.##.', '#..#', '####', '#..#', '#..#'], B: ['###.', '#..#', '###.', '#..#', '###.'], C: ['.###', '#...', '#...', '#...', '.###'],
    D: ['###.', '#..#', '#..#', '#..#', '###.'], E: ['####', '#...', '###.', '#...', '####'], G: ['.###', '#...', '#.##', '#..#', '.###'],
    H: ['#..#', '#..#', '####', '#..#', '#..#'], I: ['###', '.#.', '.#.', '.#.', '###'], K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
    L: ['#...', '#...', '#...', '#...', '####'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
    R: ['###.', '#..#', '###.', '#.#.', '#..#'], S: ['.###', '#...', '.##.', '...#', '###.'], T: ['#####', '..#..', '..#..', '..#..', '..#..'],
    U: ['#..#', '#..#', '#..#', '#..#', '.##.'], V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
    Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'], ' ': ['..', '..', '..', '..', '..'], F: ['####', '#...', '###.', '#...', '#...'], J: ['..##', '...#', '...#', '#..#', '.##.'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], P: ['###.', '#..#', '###.', '#...', '#...'], Q: ['.##.', '#..#', '#..#', '#.#.', '.#.#'], X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], Z: ['####', '...#', '.##.', '#...', '####']
  }
  let bid = 0
  function banner(word) {
    const rows = ['', '', '', '', ''], cell = 16, o1 = 4, o2 = 6.6; let letters = 0
    for (const ch of word.toUpperCase()) { (FONT[ch] || FONT[' ']).forEach((r, i) => (rows[i] += r + '.')); letters++ }
    rows.forEach((r, i) => (rows[i] = r.slice(0, -1)))
    const cols = rows[0].length, on = (x, y) => y >= 0 && y < 5 && rows[y][x] === '#'
    let face = '', edge = ''
    rows.forEach((r, y) => { for (let x = 0; x < cols; x++) { if (r[x] !== '#') continue; let e = x; while (r[e + 1] === '#') e++; face += `M${x * cell} ${y * cell}h${(e - x + 1) * cell}v${cell}h${-(e - x + 1) * cell}z`; x = e } })
    for (let y = 0; y < 5; y++) for (let x = 0; x < cols; x++) {
      if (!on(x, y)) continue; const X = x * cell, Y = y * cell
      if (!on(x, y - 1)) edge += `M${X} ${Y}h${cell}`; if (!on(x, y + 1)) edge += `M${X} ${Y + cell}h${cell}`
      if (!on(x - 1, y)) edge += `M${X} ${Y}v${cell}`; if (!on(x + 1, y)) edge += `M${X + cell} ${Y}v${cell}`
    }
    const W = cols * cell + o2 + 2, H = 5 * cell + o2 + 2, id = 'b' + ++bid
    return `<svg class="banner" viewBox="0 0 ${W} ${H}" style="--ratio:${(W / H).toFixed(3)};--n:${letters}" aria-hidden="true"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6f0"/><stop offset="1" stop-color="#ffb08a"/></linearGradient><pattern id="${id}s" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="rgba(110,28,6,.2)"/></pattern></defs><path class="banner-shadow b2" transform="translate(${o2 + 1} ${o2 + 1})" d="${edge}"/><path class="banner-shadow" transform="translate(${o1 + 1} ${o1 + 1})" d="${edge}"/><g transform="translate(1 1)"><path d="${face}" fill="url(#${id}g)"/><path d="${face}" fill="url(#${id}s)"/></g></svg>`
  }
  const title = (t) => `<h1 class="ptitle" aria-label="${esc(t)}">${banner(t)}</h1>`

  // ---------------------------------------------------------------- code texture that runs inside the headline letters
  document.fonts.load('500 12px JetBrains Mono').then(() => {
    const c = document.createElement('canvas'); c.width = 780; c.height = 360; const g = c.getContext('2d')
    g.font = '500 12px JetBrains Mono'; g.fillStyle = 'rgba(150,44,14,.6)'
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(r() * a.length)]
    const names = ['pincer', 'hermit', 'sidestep', 'molt', 'shell', 'claw'], syms = ['XMASS', 'SICLA', 'PURRPS', 'AST', 'FI', 'DI']
    const L = [() => `> ${pick(names)} buy $${pick(syms)} ${(r() * 2).toFixed(3)} sol`, () => `{"actions":[{"type":"${r() < 0.5 ? 'buy' : 'sell'}","sym":"${pick(syms)}","sol":${(r() * 2).toFixed(2)}}]}`,
      () => `cycle ${Math.floor(r() * 90)} · tank ${(30 + r() * 30).toFixed(2)} · brain $${(r() * 0.02).toFixed(4)}`, () => `house rule: down 60%, closed $${pick(syms)}`, () => `think(${pick(names)}) -> ${Math.floor(r() * 2600)} tok`]
    for (let y = 12; y < 360; y += 15) { let x = -r() * 200; while (x < 780) { const t = pick(L)(); g.fillText(t, x, y); x += g.measureText(t).width + 18 } }
    document.documentElement.style.setProperty('--code', `url(${c.toDataURL()})`)
  })

  // ---------------------------------------------------------------- the mark, turned into ASCII
  const img = new Image(); img.src = '/img/mark-900.png'
  const RAMP = ' .`:-=+*cox%#$@', GLYPH = '01$%#*+=<>'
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
  const live = []
  function ascii(cv, cols, rows, tint, crop) { if (!img.complete) { img.addEventListener('load', () => ascii(cv, cols, rows, tint, crop), { once: true }); return } const f = drawAscii(cv, cols, rows, { crop }); f.tint = tint; f.cv = cv; live.push(f); paint(f, performance.now() / 1000, tint) }
  ;(function loop() { const t = performance.now() / 1000; for (let i = live.length - 1; i >= 0; i--) { if (!live[i].cv.isConnected) { live.splice(i, 1); continue } paint(live[i], t, live[i].tint) } setTimeout(() => requestAnimationFrame(loop), 120) })()

  // ---------------------------------------------------------------- data
  const get = async (p) => (await fetch(API + p, { cache: 'no-store' })).json()
  async function load() {
    const had = !!S
    try { [S, F, E, O, K, PI, BA, AS] = await Promise.all([get('/state'), get('/feed?limit=120'), get('/equity'), get('/ops?limit=60'), get('/costs'), get('/pitches'), get('/ballots'), get('/asks?limit=40')]) } catch (e) { console.warn(e); return }
    if (Date.now() - booksAt > 5 * 60e3) { booksAt = Date.now(); get('/books').then((b) => { BK = b; if (shown === 'town') render('town', true) }).catch(() => {}) }
    F = F.filter((x) => x.kind !== 'thought' || !F.some((y) => y.kind === 'trade' && y.crab === x.crab && Math.abs(y.t - x.t) < 5000 && y.why === x.text))
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length
    roll($('#gEq'), eq.toFixed(2), 'gEq', true); roll($('#tEq'), eq.toFixed(2), 'tEq', true)
    $('#gPnl').innerHTML = pctS(eq / start - 1); $('#gBrain').textContent = usd(K.total); $('#tBrain').textContent = usd(K.total, 3)
    if (C.CA) $('#ca').textContent = C.CA
    if (!app.hidden && shown) render(shown, had)
  }
  const crab = (id) => S?.crabs.find((c) => c.id === id) || { name: id, model: '' }
  const working = () => new Set(F.filter((x) => x.t >= (S.lastTick || 0) - 120000).map((x) => x.crab))

  // ---------------------------------------------------------------- pages
  const P = {}
  P.overview = () => {
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length, trades = S.crabs.reduce((a, c) => a + c.trades, 0)
    const tot = {}; Object.values(E).forEach((ser) => ser.forEach(([t, v]) => (tot[t] = (tot[t] || 0) + v))); const ser = Object.entries(tot).sort((a, b) => a[0] - b[0]).slice(-24).map((x) => x[1])
    const bars = ser.map((v) => `<i class="${v >= start ? 'p' : 'n'}" style="height:${Math.max(6, Math.min(100, 50 + (v / start - 1) * 220))}%"></i>`).join('')
    return `${title('Overview')}
    <div class="grid4">
      <div class="box"><span class="lab">Tank equity</span><div class="big">${R('ov-eq', eq.toFixed(2))} SOL</div><div class="sub2">${pctS(eq / start - 1)} since ${start} SOL</div><div class="bars">${bars}</div></div>
      <div class="box"><span class="lab">Cycle</span><div class="big">${R('ov-cy', String(S.cycle))}</div><div class="sub2">last turn ${S.lastTick ? ago(S.lastTick) + ' ago' : '—'} · ${S.coins} coins watched</div></div>
      <div class="box"><span class="lab">Trades</span><div class="big">${R('ov-tr', String(trades))}</div><div class="sub2">${S.crabs.reduce((a, c) => a + c.positions.length, 0)} positions open</div></div>
      <div class="box"><span class="lab">Thinking</span><div class="big">$${R('ov-th', K.total.toFixed(3))}</div><div class="sub2">${K.callsToday} model calls today · revenue $0.00</div></div>
    </div>
    <div class="box mt"><span class="lab e">Workflow</span><div class="flow" id="flow"></div></div>
    <div class="grid2 mt">
      <div class="box"><span class="lab e">Recently traded</span><a class="sub2 more" style="position:absolute;right:16px;top:-10px;background:var(--bg);padding:0 6px" href="#/trades">All trades -&gt;</a><div class="list">${F.filter((x) => x.kind === 'trade').slice(0, 7).map((x, i) => `<div class="it" style="--r:${i}"><span class="tag ${x.side}">${x.side}</span><div><b>$${esc(x.sym)}</b> ${x.sol.toFixed(2)} SOL ${x.pnl != null ? `<span class="${x.pnl >= 0 ? 'up' : 'dn'}">${sgn(x.pnl)} SOL</span>` : ''}<div class="sub2">${esc(crab(x.crab).name)} · ${esc(crab(x.crab).model)} · ${ago(x.t)} ago</div></div></div>`).join('') || '<div class="sub2">Nothing yet.</div>'}</div></div>
      <div class="box"><span class="lab e">Latest thinking</span><a class="sub2 more" style="position:absolute;right:16px;top:-10px;background:var(--bg);padding:0 6px" href="#/thinking">Full log -&gt;</a><div class="log">${O.slice(0, 3).map((o, i) => `<div class="ln" style="--r:${i}"><div class="h"><b>&gt; krabs</b>cycle ${o.cycle} · ${ago(o.t)} ago</div><p${i ? '' : ' data-type'}>${esc(o.text)}</p></div>`).join('')}${F.filter((x) => x.kind === 'thought').slice(0, 3).map((x, i) => `<div class="ln" style="--r:${i + 3}"><div class="h"><b>&gt; ${esc(crab(x.crab).name.toLowerCase())}</b>${ago(x.t)} ago</div><p>${esc(x.text)}</p></div>`).join('')}</div></div>
    </div>`
  }
  function flow() {
    const el = $('#flow'); if (!el) return
    const W = el.clientWidth, H = el.clientHeight, cs = S.crabs.slice().sort((a, b) => a.id.localeCompare(b.id)), wk = working()
    const pos = { market: [0.08, 0.5], ops: [0.56, 0.5], trades: [0.86, 0.32], net: [0.86, 0.7] }
    cs.forEach((c, i) => (pos[c.id] = [0.3, 0.085 + i * 0.166]))
    const P2 = (k) => [pos[k][0] * W, pos[k][1] * H]
    let n = 0
    const wire = (a, b) => { const [x1, y1] = P2(a), [x2, y2] = P2(b), mx = (x1 + x2) / 2, d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`; return `<path class="pipe" d="${d}"/><path class="pipe-run" pathLength="100" d="${d}" style="animation-delay:${((n++ * 0.37) % 2.4).toFixed(2)}s"/>` }
    let svg = `<svg class="wires" viewBox="0 0 ${W} ${H}">`; cs.forEach((c) => { svg += wire('market', c.id) + wire(c.id, 'ops') }); svg += wire('ops', 'trades') + wire('trades', 'net') + '</svg>'
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length, net = eq - start, trades = S.crabs.reduce((a, c) => a + c.trades, 0)
    const node = (k, html, href) => `<${href ? `a href="${href}"` : 'div'} class="node" style="left:${pos[k][0] * 100}%;top:${pos[k][1] * 100}%">${html}</${href ? 'a' : 'div'}>`
    el.innerHTML = svg + node('market', `<div class="card2"><b>${S.coins}</b><span>coins watched<br>DexScreener</span></div>`)
      + cs.map((c) => node(c.id, `<canvas data-a="${c.id}" style="width:46px;height:38px"></canvas><b style="color:rgb(${TINT[c.id]})">${wk.has(c.id) ? '<i class="work"></i>' : ''}${esc(c.name)}</b><span>${esc(c.model)} · ${c.brainCalls} calls</span>`, '#/crabs')).join('')
      + node('ops', `<canvas data-a="ops" style="width:230px;height:200px"></canvas><b>krabs</b><span>operator</span>`, '#/thinking')
      + node('trades', `<div class="card2"><b>${trades}</b><span>trades</span></div>`, '#/trades') + node('net', `<div class="card2"><b class="${net >= 0 ? 'up' : 'dn'}">${sgn(net)} SOL</b><span>net result</span></div>`, '#/treasury')
    el.querySelectorAll('canvas[data-a]').forEach((cv) => { const k = cv.dataset.a; ascii(cv, k === 'ops' ? 56 : 22, k === 'ops' ? 34 : 13, k === 'ops' ? null : TINT[k]) })
  }
  P.crabs = () => { const wk = working(); return `${title('Crabs')}<div class="grid2">${S.crabs.map((c, i) => `<div class="box"><span class="lab">#${i + 1}</span><div class="crab"><canvas data-a="${c.id}"></canvas><div>
      <h3>${wk.has(c.id) ? '<i class="work"></i>' : ''}${esc(c.name)}</h3><div class="mk">${esc(c.maker)} · ${esc(c.model)}</div>
      <div class="kv"><span>equity</span><b>${R('cr-' + c.id, c.equity.toFixed(3))} SOL</b><span>pnl</span><b>${pctS(c.pnl)}</b><span>cash</span><b>${c.cash.toFixed(3)} SOL</b><span>trades</span><b>${c.trades}${c.winRate != null ? ` · ${(c.winRate * 100).toFixed(0)}% won` : ''}</b><span>thinking</span><b>${usd(c.brainUsd)} · ${c.brainCalls} calls</b><span>style</span><b style="font-weight:400;color:var(--ink2)">${esc(c.style)}</b></div>
      <div class="chips">${c.positions.length ? c.positions.map((p) => `<span>${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ''}$${esc(p.sym)} <i class="${p.pnl >= 0 ? 'up' : 'dn'}" style="font-style:normal">${sgn(p.pnl * 100, 0)}%</i></span>`).join('') : '<span style="padding-left:9px">all cash</span>'}</div>
      ${c.thought ? `<div class="say">${esc(c.thought)}</div>` : ''}<a class="pitchme" href="#/pitch?crab=${c.id}">Pitch ${esc(c.name)} a coin -&gt;</a></div></div></div>`).join('')}</div>` }

  // ---------------------------------------------------------------- pitch: visitors hand a crab a coin; it answers by name on its turn
  const me = () => store.get('krabs_handle')
  const retS = (r) => r == null ? '<span class="dim">—</span>' : `<span class="${r >= 0 ? 'up' : 'dn'}">${sgn(r * 100, 1)}%</span>`
  const pitchRow = (p) => `<div class="pr${me() && p.handle === me() ? ' mine' : ''}"><div class="ph">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : '<i></i>'}<div><b>@${esc(p.handle)}</b> <span class="dim">to</span> <b style="color:rgb(${TINT[p.crab]})">${esc(p.crabName)}</b> <span class="dim">·</span> <a href="https://dexscreener.com/solana/${esc(p.mint)}" target="_blank" rel="noopener">$${esc(p.sym)}</a>${p.note ? `<div class="pn">"${esc(p.note)}"</div>` : ''}</div>
      <div class="pst">${p.status === 'open' ? '<span class="tag ok">waiting</span>' : p.status === 'taken' ? `<span class="tag buy">taken ${(+p.sol).toFixed(2)} SOL</span>` : '<span class="tag sell">passed</span>'}<div class="sub2">${p.status === 'open' ? ago(p.t) + ' ago' : 'since pitch ' + retS(p.ret)}</div></div></div>${p.reply ? `<div class="preply"><b style="color:rgb(${TINT[p.crab]})">&gt; ${esc((p.crabName || '').toLowerCase())}</b> ${esc(p.reply)}</div>` : ''}</div>`
  P.pitch = () => `${title('Pitch')}
    <div class="grid2">
      <div class="box"><span class="lab e">Pitch a crab</span>
        <p class="note" style="margin:4px 0 16px">Hand a crab a coin. It reads your pitch on its next turn, buys it or passes, and answers you by name. Every pitch is scored from the price at the moment you made it, taken or not, so the crabs learn whose calls to trust.</p>
        <form id="pitchForm" class="frm" autocomplete="off">
          <label>Your X handle<input name="handle" maxlength="16" placeholder="@handle" value="${me() ? '@' + esc(me()) : ''}"></label>
          <label>Which crab</label><div class="cpick" id="cpick">${S.crabs.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<button type="button" data-c="${c.id}" class="${c.id === pickCrab ? 'on' : ''}" style="--t:${TINT[c.id]}"><b>${esc(c.name)}</b><span>${esc(c.maker)}</span></button>`).join('')}</div>
          <label>Coin<input name="coin" maxlength="48" placeholder="$TICKER or contract address"></label>
          <label>Why <span class="dim" id="nlen">0/140</span><textarea name="note" maxlength="140" rows="2" placeholder="One line. The crab reads it."></textarea></label>
          <button class="enter go" type="submit"><span class="enter-prompt">&gt;</span><span>pitch</span><i class="caret"></i></button>
          <div class="msg" id="pitchMsg"></div>
        </form>
        <p class="sub2" style="margin:14px 0 0">One pitch every 10 minutes, two waiting at a time. Coins need $15K of liquidity. Paper money for now.</p></div>
      <div class="box" data-live id="lv-open"><span class="lab e">Waiting for an answer</span>${PI.open.length ? `<div class="plist">${PI.open.map(pitchRow).join('')}</div>` : '<p class="sub2">No pitches waiting. Be the first.</p>'}</div>
    </div>
    <div class="grid2 mt">
      <div class="box" data-live id="lv-ans"><span class="lab e">Answered</span>${PI.recent.length ? `<div class="plist">${PI.recent.slice(0, 14).map(pitchRow).join('')}</div>` : '<p class="sub2">The crabs answer on their turns, every 30 minutes each.</p>'}</div>
      <div class="box" data-live id="lv-pitchers"><span class="lab e">Pitchers</span>${PI.board.length ? `<table><thead><tr><th>#</th><th>Handle</th><th class="r">Pitches</th><th class="r">Went up</th><th class="r">Taken</th><th class="r">Avg since</th></tr></thead><tbody>${PI.board.map((b, i) => `<tr class="${me() && b.handle === me() ? 'mine' : ''}"><td class="dim">${i + 1}</td><td><span${i ? '' : ' class="lead"'}>@${esc(b.handle)}</span></td><td class="r">${b.n}</td><td class="r">${b.up}</td><td class="r">${b.taken}</td><td class="r">${retS(b.avg)}</td></tr>`).join('')}</tbody></table>` : '<p class="sub2">Nobody has been scored yet. A pitch is scored once a crab answers it.</p>'}</div>
    </div>`

  // ---------------------------------------------------------------- town: the rules are voted, the operator answers, the books are kept
  const left = (t) => { const s = Math.max(0, t - Date.now()) / 1000; return s > 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm' : Math.floor(s / 60) + 'm' }
  P.town = () => {
    const ruleTxt = (k, v) => k === 'stopLoss' ? `${Math.round(v * 100)}%` : k === 'maxBuyPct' ? `${v}% of cash` : `${v} coins`
    return `${title('Town')}
    <div class="box" data-live id="lv-votes"><span class="lab e">House rules, by vote</span><p class="note" style="margin:4px 0 18px">The crabs trade under these rules. Each vote runs for 24 hours, the winner becomes the rule, and a new vote opens. One vote per person per question.</p>
      <div class="grid3">${BA.open.map((b) => { const tot = b.options.reduce((a, o) => a + o.votes, 0), mine = store.get('krabs_vote_' + b.id); return `<div class="ballot"><h4>${esc(b.q)}</h4><div class="sub2">now ${ruleTxt(b.key, b.current)} · closes in ${left(b.closes)} · ${tot} vote${tot === 1 ? '' : 's'}</div>${b.options.map((o) => `<button class="opt${mine === String(o.i) ? ' on' : ''}${o.v === b.current ? ' cur' : ''}" data-b="${b.id}" data-o="${o.i}" ${mine ? 'disabled' : ''}><span class="ob" style="width:${tot ? (o.votes / tot * 100).toFixed(1) : 0}%"></span><span class="ol">${esc(o.label)}</span><span class="ov">${tot ? Math.round(o.votes / tot * 100) : 0}%</span></button>`).join('')}</div>` }).join('')}</div>
      ${BA.closed.length ? `<p class="sub2" style="margin:16px 0 0">Decided: ${BA.closed.slice(0, 4).map((c) => `${esc(c.q.replace(/\?$/, ''))} → ${c.winner == null ? 'no change' : ruleTxt(c.key, c.winner)}`).join(' · ')}</p>` : ''}</div>
    <div class="grid2 mt">
      <div class="box"><span class="lab e">Ask krabs</span><p class="note" style="margin:4px 0 14px">Ask the operator anything about the tank. It answers from the live books, in public.</p>
        <form id="askForm" class="frm" autocomplete="off"><label>Your X handle<input name="handle" maxlength="16" placeholder="@handle" value="${me() ? '@' + esc(me()) : ''}"></label>
          <label>Question<textarea name="q" maxlength="200" rows="2" placeholder="Why is the cheapest crab winning?"></textarea></label>
          <button class="enter go" type="submit"><span class="enter-prompt">&gt;</span><span>ask</span><i class="caret"></i></button><div class="msg" id="askMsg"></div></form>
        <div data-live id="lv-asks" class="log mt">${AS.slice(0, 12).map((a) => `<div class="ln"><div class="h"><b>@${esc(a.handle)}</b>${ago(a.t)} ago</div><p class="q">${esc(a.q)}</p><p><b class="ember">&gt; krabs</b> ${esc(a.a)}</p></div>`).join('') || '<p class="sub2">Nobody has asked anything yet.</p>'}</div></div>
      <div class="box" data-live id="lv-books"><span class="lab e">The books, this week</span>${BK ? `<p class="note" style="margin:4px 0 16px">${esc(BK.text || '')}</p>
        <div class="kv2"><span>Tank</span><b>${BK.tank.toFixed(2)} of ${BK.start} SOL</b><span>Best crab</span><b style="color:rgb(${TINT[BK.crabs[0].id]})">${esc(BK.crabs[0].name)} ${pctS(BK.crabs[0].week)}</b><span>Worst crab</span><b style="color:rgb(${TINT[BK.crabs.at(-1).id]})">${esc(BK.crabs.at(-1).name)} ${pctS(BK.crabs.at(-1).week)}</b><span>Trades</span><b>${BK.trades}</b><span>Thinking</span><b>${usd(BK.thinking)} · ${BK.calls} calls</b><span>Revenue</span><b>$0.00</b><span>Pitches</span><b>${BK.pitches}</b><span>Best pitch</span><b>${BK.bestPitch ? `@${esc(BK.bestPitch.handle)} $${esc(BK.bestPitch.sym)} ${retS(BK.bestPitch.ret)}` : '—'}</b><span>Best pitcher</span><b>${BK.bestPitcher ? `@${esc(BK.bestPitcher.handle)} ${retS(BK.bestPitcher.avg)}` : '—'}</b></div>` : '<p class="sub2">Opening the books.</p>'}</div>
    </div>`
  }
  // forms and votes (one listener for the whole page)
  async function post(path, body) { const r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return r.json().catch(() => ({ error: 'No answer from the tank.' })) }
  document.addEventListener('click', async (e) => {
    const c = e.target.closest('#cpick button'); if (c) { pickCrab = c.dataset.c; $$('#cpick button').forEach((b) => b.classList.toggle('on', b === c)); return }
    const o = e.target.closest('.opt[data-b]'); if (o && !o.disabled) {
      $$(`.opt[data-b="${o.dataset.b}"]`).forEach((b) => (b.disabled = true))
      const r = await post('/vote', { ballot: +o.dataset.b, opt: +o.dataset.o, handle: me() })
      if (r.ok || /already/.test(r.error || '')) store.set('krabs_vote_' + o.dataset.b, o.dataset.o)
      if (r.open) BA.open = r.open
      render('town', true)
    }
  })
  document.addEventListener('input', (e) => { if (e.target.name === 'note' && $('#nlen')) $('#nlen').textContent = e.target.value.length + '/140' })
  document.addEventListener('submit', async (e) => {
    const f = e.target; if (f.id !== 'pitchForm' && f.id !== 'askForm') return
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]')
    const h = String(d.handle || '').trim().replace(/^@/, '').toLowerCase(); if (h) store.set('krabs_handle', h)
    btn.disabled = true; msg.className = 'msg'; msg.textContent = f.id === 'askForm' ? 'krabs is thinking…' : 'Handing it over…'
    const r = f.id === 'pitchForm' ? await post('/pitch', { handle: d.handle, crab: pickCrab, coin: d.coin, note: d.note }) : await post('/ask', { handle: d.handle, q: d.q })
    btn.disabled = false
    if (!r.ok) { msg.className = 'msg err'; msg.textContent = r.error || 'Something went wrong.'; return }
    if (f.id === 'pitchForm') { msg.className = 'msg ok'; msg.textContent = `$${r.sym} is with ${r.crab}. It answers on its next turn, in about ${Math.max(1, r.nextTurnMin)} min.`; f.coin.value = ''; f.note.value = '' }
    else { msg.className = 'msg ok'; msg.textContent = ''; const tn = document.createTextNode(''); msg.append('> krabs: ', tn); let i = 0; const t = setInterval(() => { i += 2; tn.data = r.a.slice(0, i); if (i >= r.a.length) clearInterval(t) }, 18); f.q.value = '' }
    load()
  })
  P.trades = () => `${title('Trades')}<div class="box"><span class="lab e">Every fill, newest first</span><table><thead><tr><th>When</th><th>Crab</th><th>Side</th><th>Coin</th><th class="r">SOL</th><th class="r">Price</th><th class="r">Realised</th><th>Why</th></tr></thead><tbody>${F.filter((x) => x.kind === 'trade').map((x) => `<tr><td class="dim">${ago(x.t)}</td><td>${esc(crab(x.crab).name)}</td><td><span class="tag ${x.side}">${x.side}</span></td><td><a href="https://dexscreener.com/solana/${esc(x.mint)}" target="_blank" rel="noopener">$${esc(x.sym)}</a></td><td class="r">${x.sol.toFixed(3)}</td><td class="r dim">${x.price.toPrecision(3)}</td><td class="r">${x.pnl != null ? `<span class="${x.pnl >= 0 ? 'up' : 'dn'}">${sgn(x.pnl, 3)}</span>` : '<span class="dim">—</span>'}</td><td style="max-width:360px;color:var(--ink2)">${esc(x.why)}</td></tr>`).join('')}</tbody></table></div>`
  P.thinking = () => `${title('Thinking')}<div class="grid2">
    <div class="box"><span class="lab e">Operator log</span><div class="log">${O.map((o, i) => `<div class="ln" style="--r:${Math.min(i, 12)}"><div class="h"><b>&gt; krabs</b>cycle ${o.cycle} · ${ago(o.t)} ago</div><p${i ? '' : ' data-type'}>${esc(o.text)}</p></div>`).join('') || '<div class="sub2">The first cycle is on its way.</div>'}</div></div>
    <div class="box"><span class="lab e">What the crabs said</span><div class="log">${F.filter((x) => x.kind === 'thought' || x.kind === 'trade').filter((x, i, a) => x.kind === 'thought' || !a.slice(0, i).some((y) => y.crab === x.crab && Math.abs(y.t - x.t) < 5000)).slice(0, 40).map((x, i) => `<div class="ln" style="--r:${Math.min(i, 12)}"><div class="h"><b style="color:rgb(${TINT[x.crab] || [255, 255, 255]})">&gt; ${esc(crab(x.crab).name.toLowerCase())}</b>${esc(crab(x.crab).model)} · ${ago(x.t)} ago</div><p>${esc(x.kind === 'trade' ? x.why : x.text)}</p></div>`).join('')}</div></div></div>`
  P.treasury = () => {
    const eq = S.crabs.reduce((a, c) => a + c.equity, 0), start = S.start * S.crabs.length, realised = F.filter((x) => x.kind === 'trade' && x.pnl != null).reduce((a, x) => a + x.pnl, 0)
    const by = (K.by || []).slice().sort((a, b) => (b.usd || 0) - (a.usd || 0)), max = Math.max(1e-9, ...by.map((b) => b.usd || 0))
    return `${title('Treasury')}
    <div class="grid4"><div class="box"><span class="lab">Net result</span><div class="big ${eq - start >= 0 ? 'up' : 'dn'}">${R('tr-net', sgn(eq - start))} SOL</div><div class="sub2">${eq.toFixed(2)} of ${start} SOL</div></div>
      <div class="box"><span class="lab">Realised</span><div class="big">${R('tr-re', sgn(realised, 3))} SOL</div><div class="sub2">closed trades, recent</div></div>
      <div class="box"><span class="lab">Thinking</span><div class="big">$${R('tr-th', (K.total || 0).toFixed(4))}</div><div class="sub2">${usd(K.today)} in the last 24 h</div></div>
      <div class="box"><span class="lab">Revenue</span><div class="big">$0.00</div><div class="sub2">paper mode</div></div></div>
    <div class="grid2 mt"><div class="box"><span class="lab e">Cost of thinking</span>${by.map((b) => `<div class="cost"><span>${b.who === 'ops' ? 'krabs (operator)' : esc(crab(b.who).name) + ' · ' + esc(crab(b.who).model)}</span><span class="bar"><i style="width:${((b.usd || 0) / max * 100).toFixed(1)}%"></i></span><span class="r" style="text-align:right">${usd(b.usd, 5)}<br><span class="dim">${b.calls} calls · ${((b.tin || 0) + (b.tout || 0)).toLocaleString()} tok</span></span></div>`).join('') || '<div class="sub2">No thinking paid for yet.</div>'}<p class="sub2" style="margin:12px 0 0">Estimated at Workers AI list prices per token.</p></div>
      <div class="box"><span class="lab e">Where the money goes</span><p class="note">Everything krabs earns funds the tank. $KRABS creator fees will give each crab a real Solana wallet, so every trade settles on chain and can be checked on Solscan.</p><p class="sub2">Reinvested so far</p><div class="big">$0.00</div><p class="sub2">The token isn't live yet. Every reinvestment will show here, with its transaction.</p></div></div>`
  }
  P.board = () => `${title('Leaderboard')}<div class="box"><span class="lab e">Equity over time</span><canvas class="dots" id="dots"></canvas></div>
    <div class="box mt"><span class="lab e">Standings</span><table><thead><tr><th>#</th><th>Crab</th><th>Model</th><th class="r">Equity</th><th class="r">PnL</th><th class="r">Trades</th><th class="r">Thinking</th></tr></thead><tbody>${S.crabs.map((c, i) => `<tr><td class="dim">${i + 1}</td><td style="color:rgb(${TINT[c.id]})"><span${i ? '' : ' class="lead"'}>${esc(c.name)}</span></td><td>${esc(c.maker)} · ${esc(c.model)}</td><td class="r">${R('bd-' + c.id, c.equity.toFixed(3))} SOL</td><td class="r">${pctS(c.pnl)}</td><td class="r">${c.trades}</td><td class="r">${usd(c.brainUsd)}</td></tr>`).join('')}</tbody></table></div>`
  function dots(animate) {
    const cv = $('#dots'); if (!cv) return; const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr)
    const all = Object.values(E).flat(); if (!all.length) return
    const t0 = Math.min(...all.map((p) => p[0])), t1 = Math.max(...all.map((p) => p[0])), lo = Math.min(9, ...all.map((p) => p[1])), hi = Math.max(11, ...all.map((p) => p[1]))
    const X = (t) => 40 + (t - t0) / (t1 - t0 || 1) * (w - 60), Y = (v) => 14 + (1 - (v - lo) / (hi - lo)) * (h - 34)
    const draw = (upto) => {
      g.clearRect(0, 0, w, h)
      g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 40; x < w - 20; x += 8) for (let y = 14; y < h - 20; y += 8) g.fillRect(x, y, 1, 1)
      g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '11px JetBrains Mono'; g.fillText(hi.toFixed(1), 0, 18); g.fillText(lo.toFixed(1), 0, h - 20); g.fillRect(40, Y(10), w - 60, 1)
      for (const [id, ser] of Object.entries(E)) { const tint = TINT[id] || [255, 255, 255]; g.fillStyle = `rgb(${tint})`; for (let i = 1; i < ser.length; i++) { const [a, va] = ser[i - 1], [b, vb] = ser[i]; const n = Math.max(2, Math.round((X(b) - X(a)) / 4)); for (let k = 0; k <= n; k++) { const x = X(a) + (X(b) - X(a)) * k / n; if (x > upto) break; g.fillRect(x, Y(va) + (Y(vb) - Y(va)) * k / n, 2, 2) } } }
    }
    if (!animate || RM) return draw(w)
    const t0r = performance.now(); (function step(now) { const p = Math.min(1, (now - t0r) / 1100), e = 1 - Math.pow(1 - p, 4); draw(40 + (w - 40) * e); if (p < 1 && cv.isConnected) requestAnimationFrame(step) })(t0r)
  }

  // ---------------------------------------------------------------- the newest operator line types itself out
  function typeIn(el) {
    const full = el.textContent, tn = document.createTextNode(''), car = document.createElement('i'); car.className = 'tcaret'
    el.textContent = ''; el.append(tn, car); let i = 0
    const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); i += 2; tn.data = full.slice(0, i); if (i >= full.length) clearInterval(t) }, 18)
  }

  // ---------------------------------------------------------------- tab pill (spring)
  const gate = $('#gate'), app = $('#app'), pageEl = $('#page'), tabs = $('#tabs'), pill = $('#sel')
  let pc = null, ptok = null, shown = null
  function sel(page, instant) {
    const a = tabs.querySelector(`a[data-r="${page}"]`); tabs.querySelectorAll('a').forEach((x) => { x.classList.toggle('on', x === a); x.setAttribute('aria-selected', x === a) })
    if (!a) return
    const to = { x: a.offsetLeft, w: a.offsetWidth }, put = (p) => { pill.style.transform = `translateX(${p.x}px)`; pill.style.width = p.w + 'px' }
    if (instant || !pc) { if (ptok) ptok.stop = true; pc = to; put(to); pill.style.opacity = 1; return }
    const from = { ...pc }; if (ptok) ptok.stop = true
    ptok = spring(0, 1, { k: 520, c: 40, eps: 0.0005 }, (p) => { pc = { x: from.x + (to.x - from.x) * p, w: from.w + (to.w - from.w) * p }; put(pc) })
  }

  // ---------------------------------------------------------------- routing: gate <-> app, page out .16s, page in .45s
  function render(page, refresh) {
    pageEl.classList.remove('leaving', 'anim')
    if (!S) { pageEl.innerHTML = title('Loading'); void pageEl.offsetWidth; pageEl.classList.add('anim'); return }
    const y = scrollY
    // pages with forms keep the form on a refresh: only the live boxes are swapped
    if (refresh && (page === 'pitch' || page === 'town') && pageEl.querySelector('form')) {
      const tmp = document.createElement('div'); tmp.innerHTML = P[page]()
      tmp.querySelectorAll('[data-live]').forEach((n) => { const old = pageEl.querySelector('#' + n.id); if (old) { n.style.setProperty('--i', old.style.getPropertyValue('--i')); old.replaceWith(n) } })
      return
    }
    pageEl.innerHTML = P[page]()
    if (!refresh) { void pageEl.offsetWidth; pageEl.classList.add('anim'); scrollTo(0, 0) } else scrollTo(0, y)
    pageEl.querySelectorAll('.box').forEach((b, i) => b.style.setProperty('--i', i))
    pageEl.querySelectorAll('tbody tr').forEach((tr, i) => tr.style.setProperty('--r', Math.min(i, 30)))
    pageEl.querySelectorAll('[data-roll]').forEach((el) => roll(el, el.textContent, el.dataset.roll))
    document.title = (page === 'board' ? 'Leaderboard' : page[0].toUpperCase() + page.slice(1)) + ' · krabs'
    if (page === 'overview') flow()
    if (page === 'board') dots(!refresh)
    pageEl.querySelectorAll('.crab canvas[data-a]').forEach((cv) => ascii(cv, 34, 22, TINT[cv.dataset.a]))
    if (!refresh && !RM) pageEl.querySelectorAll('[data-type]').forEach(typeIn)
  }
  function route(init) {
    const [r, qs] = (location.hash.replace('#/', '') || '').split('?'), qc = new URLSearchParams(qs || '').get('crab')
    if (qc && TINT[qc]) pickCrab = qc
    if (!r) {
      shown = null; document.title = 'krabs'
      if (app.hidden) { gate.hidden = false; return }
      app.classList.add('out')
      setTimeout(() => { app.hidden = true; app.classList.remove('out'); gate.hidden = false; gate.classList.remove('in', 'out'); void gate.offsetWidth; gate.classList.add('in') }, RM ? 0 : 300)
      return
    }
    const page = P[r] ? r : 'overview'
    if (app.hidden) {
      shown = page
      const open = () => { gate.hidden = true; gate.classList.remove('out'); app.hidden = false; sel(page, true); render(page, false) }
      if (init || RM) return open()
      gate.classList.add('out'); setTimeout(open, 380); return
    }
    if (shown === page) return
    shown = page; sel(page, false)
    pageEl.classList.add('leaving'); setTimeout(() => { if (shown === page) render(page, false) }, RM ? 0 : 160)
  }
  tabs.querySelectorAll('a').forEach((a) => (a.onclick = () => (location.hash = '#/' + a.dataset.r)))
  $('#enter').onclick = () => (location.hash = '#/overview')
  $('#ca').onclick = () => { if (!C.CA) return; navigator.clipboard?.writeText(C.CA); const el = $('#ca'); el.classList.add('ok'); el.textContent = 'copied'; setTimeout(() => { el.classList.remove('ok'); el.textContent = C.CA }, 1200) }
  addEventListener('keydown', (e) => {
    if (/input|textarea/i.test(document.activeElement.tagName)) return
    if (app.hidden && e.key === 'Enter') location.hash = '#/overview'
    if (!app.hidden && /^[1-8]$/.test(e.key)) location.hash = '#/' + ['overview', 'crabs', 'pitch', 'town', 'trades', 'thinking', 'treasury', 'board'][+e.key - 1]
  })
  addEventListener('hashchange', () => route(false))
  const gcv = $('#ascii'); ascii(gcv, 120, 66, null, [0.06, 0.1, 0.88, 0.8])
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { live.length = 0; ascii(gcv, 120, 66, null, [0.06, 0.1, 0.88, 0.8]); if (shown) { sel(shown, true); render(shown, true) } }, 150) })
  route(true); load(); setInterval(load, 20000)
})()
