// feat. data. Live: /api/feed (releases read from the chain). Until the first releases: a preview set — real artist
// coins with their real market caps, sample tracks with designed covers, clearly labelled as preview in the UI.
const C = window.FEAT || {}

export async function data() {
  const artists = await (await fetch('/artists.json')).json().catch(() => ({}))
  const A = Object.entries(artists).map(([sym, a]) => ({ sym, name: a.name, mint: a.mint, mc: a.mc, img: `/img/art/${sym.toLowerCase()}.png` })).sort((a, b) => b.mc - a.mc)
  let live = null
  try { const r = await fetch('/api/feed', { cache: 'no-store' }); if (r.ok) live = await r.json() } catch {}
  const out = live && live.tracks?.length ? { ...live, preview: false } : preview(A)
  out.artists = out.artists?.length ? out.artists : A
  out.artist = (s) => out.artists.find((a) => a.sym === s) || { sym: s, name: s, img: '', mc: 0, mint: '' }
  out.track = (id) => out.tracks.find((t) => t.id === id)
  return out
}

const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) }
const SONGS = [['GM', 'GM', 'WIF'], ['Late Night Bids', 'BIDS', 'BONK'], ['Diamond Hands', 'DIAMOND', 'PUMP'], ['Send It', 'SENDIT', 'POPCAT'],
  ['Paper Plans', 'PAPER', 'FARTCOIN'], ['Higher', 'HIGHER', 'WIF'], ['Pump It Up', 'PUMPIT', 'PUMP'], ['Gravity', 'GRAVITY', 'TRUMP'],
  ['Last Candle', 'CANDLE', 'MEW'], ['Moonwalk', 'MOONWALK', 'BONK'], ['Slow Burn', 'BURN', 'GOAT'], ['Up Only', 'UPONLY', 'PNUT']]
const PAL = [['#ffe3d3', '#ff5a3c', '#2a0a17'], ['#1b1f3a', '#ffb347', '#fff4e6'], ['#d9f2e4', '#0f7a45', '#0e2a1c'], ['#fff1b8', '#ff3d5e', '#2a0a17'],
  ['#e8e1ff', '#6b4ce6', '#1b1240'], ['#ffd6e7', '#e21f78', '#3a0a22'], ['#0f1115', '#ff7444', '#fff'], ['#f4efe6', '#1d1d1d', '#1d1d1d'],
  ['#cfe8ff', '#1f5fd1', '#0b1d3a'], ['#2b0f1a', '#ffd1a1', '#ffe9d6'], ['#ffe9c7', '#d97706', '#3a2208'], ['#e6f7ff', '#ff3d5e', '#0b2433']]

// a designed cover: three layouts (type-led, sun over horizon, bold stripes), soft grain, the title set like a record
function cover(i, title) {
  const [bg, ac, ink] = PAL[i % PAL.length], c = document.createElement('canvas'); c.width = c.height = 600
  const g = c.getContext('2d'), kind = i % 3
  g.fillStyle = bg; g.fillRect(0, 0, 600, 600)
  if (kind === 0) {                               // type-led: huge title, small rule
    g.fillStyle = ac; g.fillRect(48, 64, 70, 10)
    g.fillStyle = ink; g.textBaseline = 'alphabetic'
    const words = title.toLowerCase().split(' '); let fs = 132; g.font = `800 ${fs}px J, sans-serif`
    while (fs > 60 && (Math.max(...words.map((w) => g.measureText(w).width)) > 520 || words.length * fs * .92 > 420)) { fs -= 4; g.font = `800 ${fs}px J, sans-serif` }
    words.forEach((w, k) => g.fillText(w, 40, 150 + fs * .8 + k * fs * .92))
    g.font = '600 26px J, sans-serif'; g.globalAlpha = .7; g.fillText('feat.', 46, 552); g.globalAlpha = 1
  } else if (kind === 1) {                        // sun over a horizon
    const gr = g.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, bg); gr.addColorStop(1, ac); g.fillStyle = gr; g.fillRect(0, 0, 600, 600)
    g.fillStyle = '#fff4e0'; g.globalAlpha = .9; g.beginPath(); g.arc(300, 330, 150, Math.PI, 0); g.fill(); g.globalAlpha = 1
    g.fillStyle = ink; g.globalAlpha = .18; for (let k = 0; k < 7; k++) g.fillRect(0, 340 + k * 26 + k * k * 2, 600, 6 + k * 1.6); g.globalAlpha = 1
    g.fillStyle = ink; g.font = '800 54px J, sans-serif'; g.textAlign = 'center'; g.fillText(title.toUpperCase(), 300, 120)
  } else {                                        // bold stripes with a record circle
    for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? ac : bg; g.fillRect(0, k * 100, 600, 100) }
    g.fillStyle = ink; g.beginPath(); g.arc(420, 300, 170, 0, 7); g.fill()
    g.fillStyle = ac; g.beginPath(); g.arc(420, 300, 60, 0, 7); g.fill()
    g.fillStyle = bg; g.beginPath(); g.arc(420, 300, 8, 0, 7); g.fill()
    g.fillStyle = ink === '#fff' ? '#111' : '#fff'; g.font = '800 60px J, sans-serif'; g.fillText(title, 36, 560)
  }
  const im = g.getImageData(0, 0, 600, 600), d = im.data
  for (let p = 0; p < d.length; p += 4) { const n = (Math.random() - .5) * 18; d[p] += n; d[p + 1] += n; d[p + 2] += n }
  g.putImageData(im, 0, 0)
  return c.toDataURL('image/jpeg', .86)
}

function preview(A) {
  const now = Date.now()
  const tracks = SONGS.map(([title, sym, artist], i) => {
    const a = A.find((x) => x.sym === artist) || A[0]
    const curve = Math.round(rnd(i, 2) * 118), plays24 = Math.round(120 + rnd(i, 3) * 2400), mc = Math.round(6000 + curve * 520 + rnd(i, 4) * 9000)
    const series = []; let v = 1; for (let k = 0; k < 90; k++) { v *= 1 + (rnd(i * 100 + k, 5) - .44) * .09; series.push(v) }
    return { id: 'p' + (i + 1), title, sym, artist: a.sym, curve: Math.min(curve, 100), plays24, mc, ch24: (rnd(i, 6) - .3) * 180, created: now - rnd(i, 7) * 86400000 * 2, cover: cover(i, title), series }
  })
  const plays = []
  for (let k = 0; k < 60; k++) {
    const t = tracks[Math.floor(rnd(k, 8) * tracks.length)], r = rnd(k, 9)
    plays.push({ kind: r < .66 ? 'buy' : r < .84 ? 'sell' : r < .94 ? 'burn' : 'new', track: t.id, sol: (0.02 + rnd(k, 10) * 1.4).toFixed(3), tok: Math.round(rnd(k, 11) * 90000 + 4000), t: now - k * 37000 - rnd(k, 12) * 20000 })
  }
  const artistSol = plays.filter((p) => p.kind === 'buy').reduce((s, p) => s + +p.sol, 0).toFixed(1)
  return { preview: true, tracks, plays, totals: { artistSol, burnUsd: 4200 + Math.round(rnd(1, 13) * 9000) } }
}
