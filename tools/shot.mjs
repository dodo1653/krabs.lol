// node shot.mjs <url> <out.png> <width> [mobile]: full-page screenshot in headless Edge with device emulation
import { spawn } from 'node:child_process'
import fs from 'node:fs'
const [url, out, W = '1440', mob] = process.argv.slice(2)
const PORT = 9800 + Math.floor(Math.random() * 150), PROFILE = `${process.env.TEMP}/edge-fwshot-${PORT}`
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let tg
for (let i = 0; i < 60; i++) { try { tg = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tg.length) break } catch {} await sleep(200) }
const ws = new WebSocket(tg.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map()
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('console.error', m.params.args.map((a) => a.value || a.description).join(' ')) }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value
const w = +W, h = +(process.env.VH || (mob ? 844 : 900))
await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mob })
await send('Page.enable'); await send('Runtime.enable'); await send('Page.navigate', { url }); await sleep(2500)
// reveal scroll-in cards, then measure the page
await ev(`document.querySelectorAll('.card').forEach(c => c.classList.add('in')); var h=document.querySelector('.hero'); if (innerWidth >= 900) { h.style.height = innerHeight + 'px'; h.style.minHeight = '0' } else { document.querySelector('#cv').style.height = Math.round(innerHeight*.66) + 'px' } true`)
if (process.env.VIEW) { if (process.env.SCROLL) await ev(`scrollTo(0, ${process.env.SCROLL}); true`); if (process.env.EVAL) await ev(process.env.EVAL); await sleep(1200); const v = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(out, Buffer.from(v.result.data, 'base64')); console.log('wrote', out); ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); await sleep(800); try { fs.rmSync(PROFILE, { recursive: true, force: true }) } catch {} process.exit(0) }
const H = await ev('document.documentElement.scrollHeight')
await send('Emulation.setDeviceMetricsOverride', { width: w, height: H, deviceScaleFactor: 1, mobile: !!mob })
await sleep(1500)
const s = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(out, Buffer.from(s.result.data, 'base64'))
console.log('wrote', out, w + 'x' + H)
ws.close(); spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); await sleep(800)
for (let i = 0; i < 20; i++) { try { fs.rmSync(PROFILE, { recursive: true, force: true }); break } catch { await sleep(300) } }
process.exit(0)
