// local static server for orchard/site with Vercel-style clean URLs (/plant -> plant.html). node tools/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const R = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../brand')
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }
http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; if (p === '/app' || p.startsWith('/app/')) p = '/app.html'; else if (!path.extname(p)) p += '.html'
  const f = path.join(R, p); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end() } s.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(b) })
}).listen(+process.argv[2] || 47992, '127.0.0.1')
