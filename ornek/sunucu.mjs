// Örneği yerelde sunan küçük statik sunucu (bağımlılık yok). Çalıştır: npm run ornek
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const KOK = import.meta.dirname, PORT = Number(process.env.PORT ?? 8080);
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.bin': 'application/octet-stream', '.css': 'text/css; charset=utf-8' };

http.createServer((istek, yanit) => {
  let yol;
  try { yol = decodeURIComponent(istek.url.split('?')[0]); } catch { yanit.writeHead(400).end(); return; }
  if (yol.endsWith('/')) yol += 'index.html';
  const dosya = path.join(KOK, path.normalize(yol));
  if (!dosya.startsWith(KOK + path.sep)) { yanit.writeHead(403).end(); return; }
  fs.readFile(dosya, (hata, veri) => {
    if (hata) { yanit.writeHead(404).end('yok'); return; }
    yanit.writeHead(200, { 'content-type': TUR[path.extname(dosya)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    yanit.end(veri);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Örnek hazır: http://localhost:${PORT}/`));
