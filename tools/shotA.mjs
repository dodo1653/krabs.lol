// render an SVG from site/img to a transparent 1024px PNG via headless Edge
import { spawn } from 'node:child_process'; import fs from 'node:fs'
const [target, out, SZ = '800'] = process.argv.slice(2), PORT = 9700 + Math.floor(Math.random() * 90), PROFILE = `${process.env.TEMP}/edge-png-${PORT}`
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tg
for (let i = 0; i < 60; i++) { try { tg = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tg.length) break } catch {} await sleep(200) }
const ws = new WebSocket(tg.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Emulation.setDeviceMetricsOverride', { width: +String(SZ).split('x')[0], height: +(String(SZ).split('x')[1] || SZ), deviceScaleFactor: 1, mobile: false })
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
await send('Page.enable'); await send('Page.navigate', { url: target }); await sleep(1500)
for (let i = 0; i < 120; i++) { const r = await send('Runtime.evaluate', { expression: '!!window.READY', returnByValue: true }); if (r.result?.result?.value) break; await sleep(250) }
await sleep(600)
const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(out, Buffer.from(s.result.data, 'base64')); console.log('wrote', out)
ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); await sleep(800); try { fs.rmSync(PROFILE, { recursive: true, force: true }) } catch {}; process.exit(0)
