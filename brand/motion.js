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
