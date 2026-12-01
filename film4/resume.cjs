// re-render missing frames one range at a time (a single Edge), retrying until every frame exists
const fs = require('fs'), { spawnSync } = require('child_process'), FPS = 60, N = Math.round(27.6 * FPS)
for (let pass = 0; pass < 12; pass++) {
  const have = new Set(fs.readdirSync('frames').map((f) => +f.slice(1, 6)))
  const miss = []; for (let i = 0; i < N; i++) if (!have.has(i)) miss.push(i)
  if (!miss.length) { console.log('complete', N); process.exit(0) }
  const a = miss[0]; let b = a; while (miss.includes(b + 1)) b++
  console.log('pass', pass, 'missing', miss.length, 'range', a, b)
  spawnSync('node', ['render.mjs', 'http://127.0.0.1:47921/film.html', 'frames', '60', String(a / FPS), String((b + 1) / FPS)], { stdio: 'ignore', timeout: 900000 })
}
