// Frame-exact recorder: loads the page with clock.js + director.js, then steps the clock 1/FPS at a time and screenshots
// each frame into fr/. node render.mjs <url> [fps=60] [maxSeconds=22]
import { spawn } from 'node:child_process'; import fs from 'node:fs'
const [url, FPS = '60', MAX = '22'] = process.argv.slice(2)
const PORT = 9500 + Math.floor(Math.random() * 200), PROFILE = `${process.env.TEMP}/edge-krabs-r-${PORT}`
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-gpu-rasterization', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tg
for (let i = 0; i < 60; i++) { try { tg = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tg.length) break } catch {} await sleep(200) }
const ws = new WebSocket(tg.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map()
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}, ms = 20000) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ timeout: true }) } }, ms) })
const ev = async (x, ms) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, ms); if (r.timeout) throw new Error('evaluate timed out: ' + x.slice(0, 40)); return r.result?.result?.value }
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.enable')
await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync('clock.js', 'utf8') + '\n' + fs.readFileSync('director.js', 'utf8') })
await send('Page.navigate', { url }); await sleep(2500)
await ev('document.fonts.ready.then(() => true)')
fs.rmSync('fr', { recursive: true, force: true }); fs.mkdirSync('fr')
await ev('window.__go(); true')
const dt = 1000 / +FPS, N = Math.round(+MAX * +FPS); let n = 0
for (; n < N; n++) {
  const t0 = Date.now(); try { await ev(`window.__step(${dt})`, 30000) } catch (e) { const st = await send('Runtime.evaluate', { expression: 'window.__stage + " vt=" + window.__now()', returnByValue: true }, 5000); console.log('STALL at frame', n, JSON.stringify(st.result?.result?.value ?? st)); throw e } const t1 = Date.now()
  let s; for (let k = 0; k < 4; k++) { s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true }, 15000); if (!s.timeout) break; console.log('capture retry', n, k) }
  if (s.timeout) throw new Error('capture kept timing out at frame ' + n)
  if (Date.now() - t0 > 4000) console.log('slow frame', n, 'step', t1 - t0, 'ms, capture', Date.now() - t1, 'ms')
  fs.writeFileSync(`fr/f${String(n).padStart(5, '0')}.jpg`, Buffer.from(s.result.data, 'base64'))
  if (n % 120 === 0) console.log('frame', n)
  if (await ev('!!window.__done')) { n++; break }
}
console.log('frames', n, (n / +FPS).toFixed(2) + 's')
ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); await sleep(800); try { fs.rmSync(PROFILE, { recursive: true, force: true }) } catch {}; process.exit(0)
