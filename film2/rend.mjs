// frame-exact render of a renderFrame(t) page: node rend.mjs <url> <outDir> <fps> <seconds> [w] [h]
import { spawn } from 'node:child_process'; import fs from 'node:fs'
const [url, out, FPS = '60', SEC = '10', W = '1920', H = '1080', START = '0', END = ''] = process.argv.slice(2)
const PORT = 9300 + Math.floor(Math.random() * 300), PROFILE = `${process.env.TEMP}/edge-ach-${PORT}`
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-gpu-rasterization', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tg
for (let i = 0; i < 60; i++) { try { tg = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tg.length) break } catch {} await sleep(200) }
const ws = new WebSocket(tg.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}, ms = 30000) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ timeout: true }) } }, ms) })
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url })
for (let i = 0; i < 160 && !(await ev('!!window.READY')); i++) await sleep(250)
if (+START === 0) fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })
const N = Math.round(+SEC * +FPS), t0 = Date.now()
for (let f = +START; f < (END ? Math.min(+END, N) : N); f++) {
  await ev(`(async()=>{await renderFrame(${f / +FPS});return 1})()`)
  let r; for (let a = 0; a < 5; a++) { r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 }); if (r.result?.data) break; await sleep(300) }
  fs.writeFileSync(`${out}/f${String(f).padStart(5, '0')}.jpg`, Buffer.from(r.result.data, 'base64'))
  if (f % 60 === 0) console.log('frame', f, '/', N, Math.round((Date.now() - t0) / 1000) + 's')
}
ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); console.log('done', N); process.exit(0)
