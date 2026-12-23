// İlçe denemelerinin sunucusu: ornek/ klasörünü olduğu gibi sunar, /api/eksik ile oyunun isteyip bulamadığı dosyaları söyler.
//   PORT=8261 node araclar/ilce-sunucu.mjs     → http://localhost:8261/ (Doğubayazıt) ve http://localhost:8261/?ilce=merkez (Ağrı Merkez)
// Oynamak için node ornek/sunucu.mjs yeter.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..', 'ornek'), PORT = +(process.env.PORT ?? 8261);
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }, eksik = new Set();
http.createServer((istek, y) => {
  let u; try { u = decodeURIComponent(istek.url.split('?')[0]); } catch { return y.writeHead(400).end(); }
  if (u === '/api/eksik') return y.end([...eksik].join('\n')); // oyunun isteyip bulamadığı dosyalar
  if (u.endsWith('/')) u += 'index.html'; const f = path.join(KOK, u);
  if (!f.startsWith(KOK + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { eksik.add(u); return y.writeHead(404).end(); }
  const g = fs.readFileSync(f);
  y.writeHead(200, { 'content-type': TUR[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); y.end(g);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/?ilce=merkez`));
