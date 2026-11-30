// Frame-exact clock: the page's time stands still until window.__step(ms) moves it. Timers, rAF, performance.now,
// Date.now and every CSS animation/transition follow this clock, so each captured frame is exactly 1/fps apart.
;(() => {
  const rRAF = window.requestAnimationFrame.bind(window), rST = window.setTimeout.bind(window), D0 = Date.now()
  let VT = 0, tid = 1, timers = [], rafQ = []
  performance.now = () => VT
  Date.now = () => D0 + VT
  window.requestAnimationFrame = (cb) => { rafQ.push(cb); return rafQ.length }
  window.cancelAnimationFrame = () => {}
  window.setTimeout = (fn, ms = 0, ...a) => { const id = tid++; timers.push({ id, at: VT + Math.max(0, +ms || 0), fn, a }); return id }
  window.setInterval = (fn, ms = 0, ...a) => { const id = tid++; timers.push({ id, at: VT + Math.max(1, +ms || 1), fn, a, every: Math.max(1, +ms || 1) }); return id }
  window.clearTimeout = window.clearInterval = (id) => { timers = timers.filter((t) => t.id !== id) }
  const seen = new WeakMap()
  window.__now = () => VT
  window.__step = async (dt) => {
    window.__stage = 'timers'; VT += dt
    for (let g = 0; g < 2000; g++) {
      timers.sort((x, y) => x.at - y.at); const t = timers[0]
      if (!t || t.at > VT) break
      if (t.every) t.at += t.every; else timers.shift()
      try { t.fn(...t.a) } catch (e) {}
      await 0
    }
    window.__stage = 'raf'; const q = rafQ; rafQ = []
    for (const cb of q) { try { cb(VT) } catch (e) {} }
    window.__stage = 'paint1'; await new Promise((r) => rST(r, 0))                       // let new classes/transitions register
    window.__stage = 'anims'; for (const an of document.getAnimations()) {
      if (!seen.has(an)) seen.set(an, VT - dt)
      if (an.playState !== 'paused') an.pause()
      an.currentTime = Math.max(0, VT - seen.get(an))
    }
    window.__stage = 'paint2'; document.body.offsetHeight; await new Promise((r) => rST(r, 0)); window.__stage = 'done'
  }
})()
