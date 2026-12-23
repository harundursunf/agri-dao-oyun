// İlçe seçmeyi ortak dosyalara yazmadan önce denemek için: ornek/ klasörünü, giderken ilce-yama.mjs listesiyle yamalanmış sunar. Diskteki hiçbir dosya değişmez.
//   PORT=8261 node araclar/ilce-sunucu.mjs     → http://localhost:8261/ (Doğubayazıt) ve http://localhost:8261/?ilce=merkez (Ağrı Merkez)
// Yamalar dosyalara işlendikten sonra (ilce-yama.mjs --uygula) buna gerek kalmaz: node ornek/sunucu.mjs aynı işi görür.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { yamala, YAMA } from './ilce-yama.mjs';
const KOK = path.join(import.meta.dirname, '..', 'ornek'), PORT = +(process.env.PORT ?? 8261);
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }, eksik = new Set(), yazildi = new Set();
http.createServer((istek, y) => {
  let u; try { u = decodeURIComponent(istek.url.split('?')[0]); } catch { return y.writeHead(400).end(); }
  if (u === '/api/eksik') return y.end([...eksik].join('\n')); // oyunun isteyip bulamadığı dosyalar
  if (u.endsWith('/')) u += 'index.html'; const f = path.join(KOK, u);
  if (!f.startsWith(KOK + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { eksik.add(u); return y.writeHead(404).end(); }
  let g = fs.readFileSync(f); const ad = u.slice(1);
  if (YAMA[ad]) { const r = yamala(ad, g.toString('utf8')); g = Buffer.from(r.metin); if (r.hata.length && !r.hata.includes('zaten yamalı') && !yazildi.has(ad)) { yazildi.add(ad); console.error('YAMA TUTMADI', ad, r.hata.join(' · ')); } }
  y.writeHead(200, { 'content-type': TUR[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); y.end(g);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/?ilce=merkez`));
