// keep filling gaps until all 1656 frames exist (one worker at a time per gap), then exit
const fs = require('fs'), { spawnSync } = require('child_process'), N = 1656
for (let pass = 0; pass < 40; pass++) {
  const have = new Set(fs.readdirSync('frames').map((f) => +f.slice(1, 6))), miss = []; for (let i = 0; i < N; i++) if (!have.has(i)) miss.push(i)
  if (!miss.length) { console.log('complete'); process.exit(0) }
  // take the LAST gap so this worker meets the others from the other end
  let b = miss.at(-1), a = b; while (have.has(a - 1) === false && a > 0 && miss.includes(a - 1)) a--
  a = Math.max(a, b - 150)
  console.log('pass', pass, 'missing', miss.length, 'range', a, b)
  spawnSync('node', ['render.mjs', 'http://127.0.0.1:47921/film.html', 'frames', '60', String(a / 60), String((b + 1) / 60)], { stdio: 'ignore', timeout: 300000 })
}
