// Örneği yerelde sunan küçük statik sunucu + düzenleme kayıt ucu (bağımlılık yok). Çalıştır: npm run ornek
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const KOK = import.meta.dirname, PORT = Number(process.env.PORT ?? 8080);
const DUZEN = path.join(KOK, 'veri', 'duzen');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.bin': 'application/octet-stream', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const MAX_GOVDE = 16 * 1024 * 1024;
const DUZEN_YOL = /^\/api\/duzen\/([a-z0-9-]+)$/;

const jsonYanit = (yanit, kod, nesne) => {
  yanit.writeHead(kod, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
  yanit.end(JSON.stringify(nesne));
};

http.createServer((istek, yanit) => {
  let yol;
  try { yol = decodeURIComponent(istek.url.split('?')[0]); } catch { yanit.writeHead(400).end(); return; }

  // Düzenleme kayıt/okuma ucu: yalnız ornek/veri/duzen/<bolge>.json ([a-z0-9-]+)
  if (yol.startsWith('/api/duzen/')) {
    const m = DUZEN_YOL.exec(yol);
    if (!m) { jsonYanit(yanit, 400, { hata: 'Geçersiz bölge adı' }); return; }
    const bolge = m[1];
    const hedef = path.join(DUZEN, `${bolge}.json`);
    if (!hedef.startsWith(DUZEN + path.sep)) { jsonYanit(yanit, 403, { hata: 'Yasak yol' }); return; }

    if (istek.method === 'GET') {
      fs.readFile(hedef, (hata, veri) => {
        if (hata) { jsonYanit(yanit, 404, { hata: 'Kayıt yok' }); return; }
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
        yanit.end(veri);
      });
      return;
    }

    if (istek.method === 'POST') {
      const parcalar = [];
      let boyut = 0, asildi = false;
      istek.on('data', (parca) => {
        if (asildi) return;
        boyut += parca.length;
        if (boyut > MAX_GOVDE) { asildi = true; jsonYanit(yanit, 413, { hata: 'İstek çok büyük' }); istek.destroy(); return; }
        parcalar.push(parca);
      });
      istek.on('end', () => {
        if (asildi) return;
        let veri;
        try {
          veri = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
          if (!veri || typeof veri !== 'object' || Array.isArray(veri)) throw new Error('nesne değil');
        } catch {
          jsonYanit(yanit, 400, { hata: 'Geçersiz JSON' });
          return;
        }
        try {
          fs.mkdirSync(DUZEN, { recursive: true });
          const gecici = `${hedef}.${process.pid}.${Date.now()}.tmp`;
          fs.writeFileSync(gecici, JSON.stringify(veri, null, 2) + '\n', 'utf8');
          fs.renameSync(gecici, hedef);
          jsonYanit(yanit, 200, { ok: true, bolge, dosya: `veri/duzen/${bolge}.json` });
        } catch (h) {
          jsonYanit(yanit, 500, { hata: h?.message ?? 'Yazma hatası' });
        }
      });
      return;
    }

    jsonYanit(yanit, 405, { hata: 'Yalnız GET veya POST' });
    return;
  }

  if (istek.method !== 'GET' && istek.method !== 'HEAD') { yanit.writeHead(405).end(); return; }
  if (yol.endsWith('/')) yol += 'index.html';
  const dosya = path.join(KOK, path.normalize(yol));
  if (!dosya.startsWith(KOK + path.sep)) { yanit.writeHead(403).end(); return; }
  fs.readFile(dosya, (hata, veri) => {
    if (hata) { yanit.writeHead(404).end('yok'); return; }
    yanit.writeHead(200, { 'content-type': TUR[path.extname(dosya)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    yanit.end(istek.method === 'HEAD' ? undefined : veri);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Örnek hazır: http://localhost:${PORT}/`));
