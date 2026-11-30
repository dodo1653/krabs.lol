// render chosen times to stills: node peek.mjs <url> <outDir> t1 t2 ...
import fs from 'node:fs'; import { spawn } from 'node:child_process'
const [url, out, ...ts] = process.argv.slice(2), PORT = 9700 + Math.floor(Math.random() * 200), PROFILE = `${process.env.TEMP}/edge-achp-${PORT}`
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tg
for (let i = 0; i < 60; i++) { try { tg = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tg.length) break } catch {} await sleep(200) }
const ws = new WebSocket(tg.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => { const m = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); return m.result?.exceptionDetails ? 'ERR ' + JSON.stringify(m.result.exceptionDetails.exception?.description || m.result.exceptionDetails.text) : m.result?.result?.value }
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url }); for (let i = 0; i < 120 && !(await ev('!!window.READY')); i++) await sleep(250)
fs.mkdirSync(out, { recursive: true })
for (const t of ts) { console.log(t, await ev(`(async()=>{await renderFrame(${t});return 'ok'})()`)); const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(`${out}/t${t}.jpg`, Buffer.from(r.result.data, 'base64')) }
ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); process.exit(0)
