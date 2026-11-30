// film server: /_film/* = film2/web, everything else = the real krabs site (clean URLs, /app/* -> app.html), same origin for the stage
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const PORT = +process.argv[2] || 47989, SITE = path.resolve('D:/cooks/krabs/site'), WEB = path.resolve('D:/cooks/krabs/film2/web')
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' }
http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]), root = SITE
  if (u.startsWith('/_film/')) { root = WEB; u = u.slice(6) }
  else if (u === '/app' || u.startsWith('/app/')) u = '/app.html'
  if (u.endsWith('/')) u += 'index.html'
  let f = path.join(root, u); if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html'
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r)
}).listen(PORT, () => console.log('film server', PORT))
