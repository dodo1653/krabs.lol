// feat. landing: stars, the cubes, scroll reveals, the app window settling as you scroll, the live mini-UIs in the
// feature cards, and both waitlist forms.
;(function () {
  'use strict'
  const $ = (s, r = document) => r.querySelector(s), rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) }
  const ART = ['wif', 'bonk', 'pump', 'popcat', 'fartcoin', 'trump', 'mew', 'goat', 'pnut']
  const wide = innerWidth > 900

  // stars: a fixed field of tiny points that twinkle slowly
  const cv = $('#stars'), g = cv.getContext('2d'), stars = []
  const size = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio }
  size(); addEventListener('resize', size)
  for (let i = 0; i < 260 && stars.length < 140; i++) { const x = rnd(i, 1), y = rnd(i, 2); if (x > .27 && x < .73 && y > .2 && y < .8) continue; stars.push({ x, y, r: .5 + rnd(i, 3) * 1.3, p: rnd(i, 4) * 6.28, s: .4 + rnd(i, 5) * .8, b: rnd(i, 6) < .08 }) }
  ;(function tw(t) {
    g.clearRect(0, 0, cv.width, cv.height)
    for (const s of stars) {
      const a = .25 + .55 * (.5 + .5 * Math.sin(t / 1000 * s.s + s.p)), x = s.x * cv.width, y = s.y * cv.height, r = s.r * devicePixelRatio
      g.globalAlpha = a; g.fillStyle = '#fff'
      if (s.b) { g.beginPath(); g.moveTo(x, y - r * 4); g.lineTo(x + r * .8, y - r * .8); g.lineTo(x + r * 4, y); g.lineTo(x + r * .8, y + r * .8); g.lineTo(x, y + r * 4); g.lineTo(x - r * .8, y + r * .8); g.lineTo(x - r * 4, y); g.lineTo(x - r * .8, y - r * .8); g.fill() }
      else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    }
    requestAnimationFrame(tw)
  })(0)

  // cubes: two loose columns, near ones larger and sharp, far ones small and soft
  // cubes: placed like rooms.run's — evenly down each edge, alternating in and out, each tilted its own way;
  // near ones larger and sharp, far ones smaller and softer, the outer ones cut by the screen edge
  const SPOTS = [ // [x %, y %, depth 0..1]
    [4, 4, .55], [13, 27, .9], [2, 52, .7], [12, 76, .95], [3, 98, .6],
    [86, 2, .7], [80, 25, .95], [89, 49, .65], [81, 72, .9], [88, 96, .6]]
  const SIDE = [[-2, 30, .85], [3, 70, .6], [88, 22, .65], [92, 64, .9]]
  function cubes(el, spots, offset) {
    el.innerHTML = spots.map(([x, y, depth], i) => {
      const left = x < 50, s = Math.round((wide ? 120 : 70) + depth * (wide ? 74 : 40))
      return `<div class="cb" style="left:${wide ? x : (left ? x - 8 : x + 4)}%;top:${y}%;margin:-${s / 2}px 0 0 -${s / 2}px;--s:${s}px;--b:${((1 - depth) * (wide ? 9 : 4)).toFixed(1)}px;--d:${(.2 + i * .08).toFixed(2)}s;z-index:${Math.round(depth * 10)}">
        <div class="fl" style="--ft:${(5 + rnd(i + offset, 4) * 4).toFixed(1)}s;--fd:${(-rnd(i + offset, 5) * 5).toFixed(1)}s"><div class="cube" style="--rx:${(-14 + rnd(i + offset, 6) * 12).toFixed(1)}deg;--ry:${left ? 16 + rnd(i + offset, 7) * 14 : -(16 + rnd(i + offset, 7) * 14)}deg;--rz:${(rnd(i + offset, 8) * 18 - 9).toFixed(1)}deg;--img:url('/img/art/${ART[(i + offset) % ART.length]}.png')">
          <i class="bk"></i><i class="bt"></i><i class="l"></i><i class="r"></i><i class="t"></i><i class="f"></i></div></div></div>`
    }).join('')
  }
  cubes($('#cubes'), wide ? SPOTS : SPOTS.filter((p, i) => i % 2 === 1), 0)
  cubes($('#cubes2'), wide ? SIDE : SIDE.slice(1, 3), 3)
  requestAnimationFrame(() => document.querySelectorAll('#cubes .cb').forEach((c) => c.classList.add('in')))

  // reveals
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .2 })
  document.querySelectorAll('.rv').forEach((el) => io.observe(el))
  // cubes drift with the scroll, the app window tilts up and settles as it reaches the middle
  const win = $('#win'), heroCubes = $('#cubes')
  function onScroll() {
    const y = scrollY, h = innerHeight
    heroCubes.style.transform = `translateY(${(-y * .25).toFixed(1)}px)`
    const r = win.getBoundingClientRect(), k = Math.max(0, Math.min(1, (h - r.top) / (h * .8)))
    win.style.setProperty('--tilt', ((1 - k) * 16).toFixed(2) + 'deg'); win.style.setProperty('--ty', ((1 - k) * 80).toFixed(1) + 'px'); win.style.setProperty('--sc', (.92 + .08 * k).toFixed(4))
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll()

  // the app window: a chart that keeps playing
  const TR = [['GM', 'WIF', '$48.2K', '+212%'], ['Late Night Bids', 'BONK', '$31.9K', '+96%'], ['Diamond Hands', 'PUMP', '$27.4K', '+71%'], ['Send It', 'POPCAT', '$19.8K', '+44%'], ['Paper Plans', 'FARTCOIN', '$14.1K', '+38%'], ['Gravity', 'TRUMP', '$11.6K', '+22%']]
  const COV = ['linear-gradient(135deg,#ffb36b,#ff5f8a)', 'linear-gradient(135deg,#1b1f3a,#ffb347)', 'linear-gradient(135deg,#d9f2e4,#0f7a45)', 'linear-gradient(135deg,#fff1b8,#ff3d5e)', 'linear-gradient(135deg,#e8e1ff,#6b4ce6)', 'linear-gradient(135deg,#0f1115,#ff7444)']
  $('#wrows').innerHTML = TR.map(([t, a, m, c], i) => `<div class="wr"><span class="k">${i + 1}</span><i class="cv" style="background:${COV[i]}"></i><div><b>${t} <em>(feat. ${a})</em></b><small>SOL → ${a} → ${t.split(' ')[0].toUpperCase()}</small></div><span class="m">${m}</span><span class="c">${c}</span></div>`).join('')
  $('#wavs').innerHTML = ART.slice(0, 6).map((a) => `<i style="background-image:url('/img/art/${a}.png')"></i>`).join('')
  setInterval(() => { const rows = document.querySelectorAll('.wr'), r = rows[Math.floor(Math.random() * rows.length)]; r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 900) }, 1400)

  // feature cards
  const rot = $('#rot'), PAIRS = [['wif', '$WIF'], ['bonk', '$BONK'], ['pump', '$PUMP'], ['popcat', '$POPCAT'], ['', 'Any CA']]
  let pi = 0
  const setPair = () => { const [img, t] = PAIRS[pi % PAIRS.length]; rot.querySelector('i').style.backgroundImage = img ? `url('/img/art/${img}.png')` : 'linear-gradient(135deg,#e5482b,#ffb08f)'; rot.querySelector('b').textContent = t }
  setPair(); setInterval(() => { rot.classList.add('sw'); setTimeout(() => { pi++; setPair(); rot.classList.remove('sw') }, 300) }, 2200)
  const once = (el, fn) => { const o = new IntersectionObserver((es) => { if (es[0].isIntersecting) { fn(); o.disconnect() } }, { threshold: .4 }); o.observe(el) }
  once($('.split'), () => $('.split').classList.add('go'))
  once($('.podium'), () => $('.podium').classList.add('go'))
  // burn counter + its little line
  let bn = 12480; const pts = []; for (let i = 0; i < 30; i++) pts.push(20 + Math.sin(i / 3) * 6 + i * .3)
  const drawBurn = () => { $('#burnP').setAttribute('d', pts.map((v, i) => `${i ? 'L' : 'M'}${(i / 29 * 200).toFixed(1)} ${(40 - v).toFixed(1)}`).join(' ')) }
  drawBurn(); setInterval(() => { bn += Math.round(40 + Math.random() * 220); $('#burnN').textContent = bn.toLocaleString(); pts.shift(); pts.push(Math.min(38, pts[pts.length - 1] + (Math.random() - .35) * 3)); drawBurn() }, 1600)
  // gold progress loops: climb to Gold, then Platinum, then a new track starts
  let gp = 32
  setInterval(() => {
    gp = gp >= 100 ? 8 : Math.min(100, gp + 4 + Math.random() * 7)
    $('#gBar').style.width = gp + '%'; $('#gPct').textContent = Math.round(gp) + '%'
    const t = $('#gTag'); t.className = 't' + (gp >= 100 ? ' p' : gp >= 50 ? ' g' : ''); t.textContent = gp >= 100 ? 'Platinum' : gp >= 50 ? 'Gold' : Math.round(50 - gp) + '% to Gold'
  }, 900)

  // waitlist (both forms) + how many are on it
  const showCount = (n) => { if (!n) return; document.querySelectorAll('[data-note]').forEach((el) => { if (!el.dataset.used) el.textContent = `${Number(n).toLocaleString()} on the list` }) }
  fetch('/api/notify').then((r) => r.json()).then((j) => showCount(j.count)).catch(() => {})
  document.querySelectorAll('[data-notify]').forEach((f) => {
    const note = f.nextElementSibling
    f.onsubmit = async (e) => {
      e.preventDefault(); note.dataset.used = 1
      const email = f.querySelector('input').value.trim()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { note.textContent = 'That email doesn’t look right.'; return }
      f.querySelector('button').disabled = true; note.textContent = 'Saving…'
      try {
        const r = await fetch('/api/notify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) })
        const j = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(j.error || 'try again')
        f.classList.add('done'); note.textContent = j.already ? 'You’re already on the list.' : `You’re on the list. #${Number(j.seat).toLocaleString()}. We’ll email you when it opens.`; showCount(j.count)
      } catch (err) { note.textContent = 'Couldn’t save that: ' + err.message; f.querySelector('button').disabled = false }
    }
  })
})()
