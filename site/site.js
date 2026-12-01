// krabs site: Soldify's motion kit (Lenis, intro, reveals, sticky nav), then the live tank from the krabs-tank Worker
(() => {
  // ---------------------------------------------------------------- motion (Soldify's kit, same timings)
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, H = document.documentElement
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const EASE = 'cubic-bezier(.16,1,.3,1)', out3 = (t) => 1 - Math.pow(1 - t, 3)
  const tween = (ms, fn, e = out3) => new Promise((res) => { const t0 = performance.now(); const f = (now) => { const t = Math.min(1, (now - t0) / ms); fn(e(t)); t < 1 ? requestAnimationFrame(f) : res() }; requestAnimationFrame(f) })
  const seen = (el, cb, o = { threshold: 0.15 }) => new IntersectionObserver(([e]) => cb(e.isIntersecting), o).observe(el)
  const once = (el, cb, o) => { let d = false; seen(el, (v) => { if (v && !d) { d = true; cb() } }, o) }
  const loop = (el, step) => { if (RM || !el) return; let on = false, busy = false; seen(el, async (v) => { on = v; if (!v || busy) return; busy = true; while (on) await step(); busy = false }) }
  const roll = (el, txt) => { el.textContent = txt; if (!RM) el.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: EASE }) }
  
  // split the hero headline into words and the giant wordmark into letters
  const splitWords = (root) => { let wi = 0; const walk = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((part) => { if (!part) return; if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return } const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', wi++); s.textContent = part; frag.appendChild(s) }); n.replaceWith(frag) }
    else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n) }); walk(root) }
  const h1 = document.querySelector('.hero h1'); if (h1) splitWords(h1)
  const gw = document.querySelector('.giant span'); if (gw) gw.innerHTML = [...gw.textContent].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')
  
  // intro once the fonts are in
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => H.classList.add('go')))
  RM ? H.classList.add('go') : Promise.race([document.fonts ? document.fonts.ready : 0, sleep(900)]).then(go)
  
  // scroll reveals, staggered 80ms in reading order
  const items = [...document.querySelectorAll('.rv, .giant')]
  if (RM || !('IntersectionObserver' in window)) items.forEach((e) => e.classList.add('in'))
  else {
    const rio = new IntersectionObserver((ents) => {
      ents.filter((e) => e.isIntersecting).sort((a, b) => (a.target.compareDocumentPosition(b.target) & 4 ? -1 : 1)).forEach((e, k) => {
        const el = e.target, d = k * 80; el.style.transitionDelay = d + 'ms'; el.classList.add('in'); rio.unobserve(el); setTimeout(() => (el.style.transitionDelay = ''), d + 1300)
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    items.forEach((e) => rio.observe(e))
  }
  
  // smooth scroll (Lenis, lerp .1), the photo lags, the copy lifts and fades, parallax photos, sticky nav after the hero
  const heroEl = document.querySelector('.hero'), sky = document.querySelector('.sky'), copy = document.querySelector('.hero-copy'), snav = document.querySelector('.snav')
  const pars = [...document.querySelectorAll('.cta .bg')]
  let lenis = null
  if (!RM && window.Lenis && !matchMedia('(pointer: coarse)').matches) lenis = new Lenis({ lerp: 0.1 })
  let lastY = -1
  const frame = () => {
    const y = scrollY; if (y === lastY) return; lastY = y
    const hh = heroEl ? heroEl.offsetHeight : 600
    if (!RM && heroEl && y < hh + 60) {
      const p = Math.min(1, y / hh)
      if (sky) sky.style.transform = `translate3d(0,${(y * 0.14).toFixed(1)}px,0)`
      if (copy) { copy.style.transform = `translate3d(0,${(-y * 0.1).toFixed(1)}px,0)`; copy.style.opacity = Math.max(0, 1 - p * 1.3).toFixed(3) }
    }
    if (!RM) for (const el of pars) { const r = el.parentElement.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) continue; el.style.transform = `translate3d(0,${((r.top + r.height / 2 - innerHeight / 2) / innerHeight * -70).toFixed(1)}px,0)` }
    if (snav) snav.classList.toggle('on', y > hh - 140)
  }
  const tick = (t) => { if (lenis) lenis.raf(t); frame(); requestAnimationFrame(tick) }
  requestAnimationFrame(tick)
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); e.preventDefault()
    const t = id === '#' ? 0 : document.querySelector(id); if (t === null) return
    const y = t === 0 ? 0 : Math.max(0, t.getBoundingClientRect().top + scrollY - 84)
    lenis ? lenis.scrollTo(y, { duration: 1.4, force: true }) : scrollTo({ top: y, behavior: 'smooth' })
  }))
  
  // numbers count up when they come into view
  document.querySelectorAll('.stats b, [data-count]').forEach((el) => {
    const m = el.textContent.trim().match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m || RM) return
    const [, pre, num, suf] = m, to = parseFloat(num.replace(/,/g, '')), fmt = (v) => pre + Math.round(v).toLocaleString('en-US') + suf
    el.textContent = fmt(0); once(el, () => tween(1600, (t) => (el.textContent = fmt(to * t))), { threshold: 0.6 })
  })

  // ---------------------------------------------------------------- the tank, live
  const API = (window.KRABS || {}).API || 'https://krabs-tank.trenchcounty.workers.dev'
  const $ = (s, r = document) => r.querySelector(s)
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const sol = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' SOL'
  const pct = (v) => `<span class="${v >= 0 ? 'up' : 'dn'}">${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}%</span>`
  const ago = (t) => { const s = Math.max(1, (Date.now() - t) / 1000); return s < 60 ? Math.floor(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd' }
  const C = window.KRABS || {}
  if (C.CA) { $('#ca').textContent = C.CA; const b = $('#caCopy'); b.hidden = false; b.onclick = async () => { try { await navigator.clipboard.writeText(C.CA); b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1400) } catch {} }; const buy = $('#buy'); buy.textContent = 'Buy $KRABS'; buy.href = `https://jup.ag/swap/SOL-${C.CA}`; buy.target = '_blank' }
  let S = null, F = [], E = {}, seenT = 0
  const NAMES = {}
  const get = async (p) => (await fetch(API + p, { cache: 'no-store' })).json()

  function spark(series) {
    if (!series || series.length < 2) return '<svg viewBox="0 0 300 46"><line x1="0" y1="23" x2="300" y2="23" stroke="rgba(255,255,255,.15)" stroke-dasharray="3 4"/></svg>'
    const xs = series.map((p) => p[0]), ys = series.map((p) => p[1]), x0 = xs[0], x1 = xs[xs.length - 1] || x0 + 1, lo = Math.min(...ys, 10), hi = Math.max(...ys, 10), span = hi - lo || 1
    const pts = series.map(([x, y]) => `${((x - x0) / (x1 - x0 || 1) * 300).toFixed(1)},${(42 - (y - lo) / span * 38).toFixed(1)}`).join(' ')
    const base = (42 - (10 - lo) / span * 38).toFixed(1), up = ys[ys.length - 1] >= 10
    return `<svg viewBox="0 0 300 46" preserveAspectRatio="none"><line x1="0" y1="${base}" x2="300" y2="${base}" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 4"/><polyline points="${pts}" fill="none" stroke="${up ? '#4cc38a' : '#ff6b5a'}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`
  }
  function render() {
    if (!S) return
    S.crabs.forEach((c) => (NAMES[c.id] = c))
    $('#kLast').textContent = S.lastTick ? ago(S.lastTick) + ' ago' : '—'; $('#kCoins').textContent = S.coins
    const next = S.lastTick ? Math.max(0, 600 - (Date.now() - S.lastTick) / 1000) : 0; $('#kNext').textContent = next ? Math.ceil(next / 60) + ' min' : 'now'
    $('#rows').innerHTML = S.crabs.map((c, i) => `<div class="lrow" data-id="${c.id}"><span class="rk">${String(i + 1).padStart(2, '0')}</span><span class="who"><b>${esc(c.name)}</b><span>${esc(c.maker)} · ${esc(c.model)}</span></span><span class="eq">${sol(c.equity)}</span><span class="pn">${pct(c.pnl)}</span><span class="op">${c.positions.length}</span><span class="mv">${esc(c.thought || 'Waiting for its first turn.')}</span></div>`).join('')
    $('#crabGrid').innerHTML = S.crabs.map((c, i) => `<article class="crab"><div class="ch"><div><h3>${esc(c.name)}</h3><div class="mk">${esc(c.maker)} · ${esc(c.model)}</div></div><span class="rank">#${i + 1}</span></div>
      <div class="eqb">${c.equity.toFixed(2)}<small>${pct(c.pnl)}</small></div><div class="style">${esc(c.style[0].toUpperCase() + c.style.slice(1))}.</div>
      <div class="spark">${spark(E[c.id])}</div>
      <div class="pos">${c.positions.length ? c.positions.map((p) => `<span>${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : '<img alt="">'}$${esc(p.sym)} <em class="${p.pnl >= 0 ? 'up' : 'dn'}">${p.pnl >= 0 ? '+' : ''}${(p.pnl * 100).toFixed(0)}%</em></span>`).join('') : '<span style="padding-left:10px">All cash</span>'}</div>
      ${c.thought ? `<div class="say">“${esc(c.thought)}”</div>` : ''}</article>`).join('')
    const th = F.filter((x) => x.kind === 'thought').slice(0, 8)
    $('#thoughts').innerHTML = th.map((x) => `<div class="th${x.t > seenT && seenT ? ' new' : ''}"><div class="tw"><b>${esc(NAMES[x.crab]?.name || x.crab)}</b><span>${ago(x.t)}</span></div><p>${esc(x.text)}</p></div>`).join('') || '<div class="th"><p>The first turn is on its way.</p></div>'
    $('#feedList').innerHTML = F.slice(0, 30).map((x) => { const n = NAMES[x.crab]
      const act = x.kind === 'trade' ? `<span class="fa ${x.side}">${x.side === 'buy' ? 'BUY' : 'SELL'} $${esc(x.sym)}<br>${x.sol.toFixed(2)} SOL${x.pnl != null ? ` · ${x.pnl >= 0 ? '+' : ''}${x.pnl.toFixed(2)}` : ''}</span>` : '<span class="fa think">THOUGHT</span>'
      return `<div class="fi"><span class="fc"><b>${esc(n?.name || x.crab)}</b><span>${esc(n?.model || '')}</span></span>${act}<span class="ft">${esc(x.kind === 'trade' ? x.why : x.text)}</span><span class="fw">${ago(x.t)} ago</span></div>` }).join('') || '<div class="fi"><span class="ft">Nothing yet.</span></div>'
    const newest = F[0]?.t || 0
    if (seenT && newest > seenT) { const id = F[0].crab, r = document.querySelector(`.lrow[data-id="${id}"]`); if (r) { r.classList.add('hit'); setTimeout(() => r.classList.remove('hit'), 2400) } }
    seenT = Math.max(seenT, newest)
  }
  async function load() {
    try { const [s, f, e] = await Promise.all([get('/state'), get('/feed?limit=80'), get('/equity')]); S = s; E = e
      // a thought that only repeats the reason on a trade from the same turn is dropped from the feed
      F = f.filter((x) => x.kind !== 'thought' || !f.some((y) => y.kind === 'trade' && y.crab === x.crab && Math.abs(y.t - x.t) < 5000 && y.why === x.text)); render() } catch (e) { console.warn(e) }
  }
  load(); setInterval(load, 20000); setInterval(() => S && ($('#kLast').textContent = S.lastTick ? ago(S.lastTick) + ' ago' : '—'), 1000)
})()
