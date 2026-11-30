// Records krabs.lol as a 1920x1080 product film: headless Edge screencast while a script in the page drives a fake
// cursor, typing and eased scrolls. Frames land in frames/ with their timestamps; build.sh turns them into 30 fps.
// node record.mjs <url> [seconds]
import { spawn } from 'node:child_process'; import fs from 'node:fs'
const [url, SECS = '15'] = process.argv.slice(2)
const PORT = 9500 + Math.floor(Math.random() * 200), PROFILE = `${process.env.TEMP}/edge-krabs-film-${PORT}`
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-gpu-rasterization', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tg
for (let i = 0; i < 60; i++) { try { tg = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tg.length) break } catch {} await sleep(200) }
const ws = new WebSocket(tg.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(), frames = []
fs.rmSync('frames', { recursive: true, force: true }); fs.mkdirSync('frames')
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Page.screencastFrame') {
    const n = frames.length; fs.writeFileSync(`frames/${String(n).padStart(5, '0')}.jpg`, Buffer.from(m.params.data, 'base64'))
    frames.push(m.params.metadata.timestamp); ws.send(JSON.stringify({ id: ++id, method: 'Page.screencastFrameAck', params: { sessionId: m.params.sessionId } }))
  }
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.enable')
// the director runs inside the page; it waits for the screencast to start (window.__go)
await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync('director.js', 'utf8') })
await send('Page.navigate', { url }); await sleep(400)
await send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
await send('Runtime.evaluate', { expression: 'window.__go && window.__go()' })
await sleep(+SECS * 1000)
await send('Page.stopScreencast'); await sleep(300)
fs.writeFileSync('frames/times.json', JSON.stringify(frames))
console.log('frames', frames.length, 'span', (frames.at(-1) - frames[0]).toFixed(2), 's')
ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); await sleep(800); try { fs.rmSync(PROFILE, { recursive: true, force: true }) } catch {}; process.exit(0)
