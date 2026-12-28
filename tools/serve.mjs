// Static server for docs/ with gzip and Range, like a normal host. node tools/serve.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'
const root = path.resolve(import.meta.dirname, '../docs')
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', avif: 'image/avif', webp: 'image/webp', txt: 'text/plain' }
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html'
  let code = 200; if (!f.startsWith(root) || !fs.existsSync(f)) { f = root + '/404.html'; code = 404 }
  const b = fs.readFileSync(f), h = { 'content-type': T[f.split('.').pop()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': /html$/.test(f) ? 'no-cache' : 'max-age=31536000' }
  const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '')
  if (m) { const e = m[2] ? +m[2] : b.length - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${m[1]}-${e}/${b.length}` }); return r.end(b.subarray(+m[1], e + 1)) }
  if (/html|js|svg/.test(f.split('.').pop())) { r.writeHead(code, { ...h, 'content-encoding': 'gzip' }); return r.end(zlib.gzipSync(b)) }
  r.writeHead(code, h); r.end(b)
}).listen(8821)
