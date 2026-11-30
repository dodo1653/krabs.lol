// krabs.lol demo: the page performs itself on the frame clock. A smooth pointer with a click ripple, a camera push-in
// on the email bar while it's typed, then eased scrolls through the app window, the feature cards and the closing.
;(function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const eio = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
  const eo = (x) => 1 - Math.pow(1 - x, 3)
  function tween(ms, fn, ease = eio) { return new Promise((res) => { const t0 = performance.now(); (function f() { const k = Math.min(1, (performance.now() - t0) / ms); fn(ease(k)); k < 1 ? requestAnimationFrame(f) : res() })() }) }
  let cur, rip, cx = 1560, cy = 820
  function cursor() {
    cur = document.createElement('div')
    cur.innerHTML = '<svg width="30" height="36" viewBox="0 0 30 36"><path d="M3 2.5v26.2l6.6-6.1 4.4 10.2 4.6-2-4.3-10h9.3z" fill="#0b0b0f" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>'
    cur.style.cssText = 'position:fixed;left:0;top:0;z-index:100000;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(10,5,40,.35));will-change:transform'
    rip = document.createElement('div')
    rip.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:2px solid rgba(255,255,255,.9);opacity:0;z-index:99999;pointer-events:none'
    document.documentElement.append(rip, cur); place()
  }
  const place = (s = 1) => { cur.style.transform = `translate(${cx - 3}px,${cy - 2}px) scale(${s})` }
  async function moveTo(el, ms = 900, dx = .5, dy = .5) {
    const b = el.getBoundingClientRect(), x0 = cx, y0 = cy, x1 = b.left + b.width * dx, y1 = b.top + b.height * dy
    const bend = Math.min(60, Math.hypot(x1 - x0, y1 - y0) * .12)
    await tween(ms, (k) => { cx = x0 + (x1 - x0) * k; cy = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * bend; place() })
  }
  async function click() {
    rip.style.left = cx + 'px'; rip.style.top = cy + 'px'
    await tween(140, (k) => place(1 - .14 * k))
    tween(520, (k) => { rip.style.opacity = String(.9 * (1 - k)); rip.style.transform = `scale(${.4 + .9 * k})` }, eo)
    await tween(160, (k) => place(.86 + .14 * k))
  }
  // camera: a gentle push-in on part of the page (body transform; the pointer lives outside body so it isn't scaled twice)
  let cam = { s: 1, ox: 960, oy: 540 }
  const setCam = () => { document.body.style.transformOrigin = `${cam.ox}px ${cam.oy}px`; document.body.style.transform = cam.s === 1 ? '' : `scale(${cam.s})` }
  async function zoom(to, ox, oy, ms) { const s0 = cam.s; cam.ox = ox; cam.oy = oy; await tween(ms, (k) => { cam.s = s0 + (to - s0) * k; setCam() }) }
  async function scrollY_(y, ms) { const y0 = scrollY; await tween(ms, (k) => window.scrollTo(0, y0 + (y - y0) * k)) }
  const topOf = (sel, off = 0) => document.querySelector(sel).getBoundingClientRect().top + scrollY + off

  window.__go = async function () {
    document.documentElement.style.scrollBehavior = 'auto'
    cursor()
    await sleep(2400)                                                     // the hero builds in
    const form = document.querySelector('.hero .notify'), inp = form.querySelector('input'), btn = form.querySelector('button')
    const fb = form.getBoundingClientRect(), fx = fb.left + fb.width / 2, fy = fb.top + fb.height / 2
    // push in on the email bar while the pointer travels to it
    const z = zoom(1.42, fx, fy - 40, 1100)
    await moveTo(inp, 1100, .25, .5); await z
    // re-aim at the field now that the page is scaled
    await moveTo(inp, 250, .22, .5); await click(); inp.focus()
    for (const ch of 'you@krabs.lol') { inp.value += ch; await sleep(62) }
    await sleep(300); await moveTo(btn, 520, .45, .55); await click()
    document.querySelector('.hero [data-note]').textContent = 'You’re on the list. #1. We’ll email you when it opens.'   // acted out only; nothing is sent
    await sleep(900)
    const out = zoom(1, fx, fy - 40, 900)
    await Promise.all([out, (async () => { const x0 = cx, y0 = cy; await tween(900, (k) => { cx = x0 + (1640 - x0) * k; cy = y0 + (860 - y0) * k; place() }) })()])
    await scrollY_(topOf('#how', -40), 1800); await sleep(1500)          // the app window rises and settles
    await scrollY_(topOf('#features', 10), 1700); await sleep(2400)      // the feature cards play
    await scrollY_(topOf('.closing', 40), 1800); await sleep(2200)       // the closing scene
    window.__done = true
  }
})()
