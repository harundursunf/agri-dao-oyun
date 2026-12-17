// Örneği yerelde sunan küçük statik sunucu + düzenleme kayıt ucu (bağımlılık yok). Çalıştır: npm run ornek
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const KOK = import.meta.dirname, PORT = Number(process.env.PORT ?? 8080);
// HOST=0.0.0.0 verilirse ev ağından (telefon) da açılır; varsayılan yalnız bu bilgisayar
const HOST = process.env.HOST ?? '127.0.0.1';
const yerelMi = (istek) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(istek.socket.remoteAddress);
const DUZEN = path.join(KOK, 'veri', 'duzen');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.bin': 'application/octet-stream', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const MAX_GOVDE = 16 * 1024 * 1024;
const DUZEN_YOL = /^\/api\/duzen\/([a-z0-9-]+)$/;
// telefon günlüğü: oyunun gönderdiği ölçüm/hata satırları (yalnız sona ekleme, satır ≤ 64 KB, dosya ≤ 5 MB)
const GUNLUK = path.join(KOK, '..', 'ciktilar', 'telefon', 'gunluk.jsonl');
// canlı yenileme: yalnız bilerek verilen sinyalle (bu bilgisayardan POST /api/yenile: node araclar/yenile.mjs).
// Her dosya kaydında yenilemek, yarım yazılmış dosyalarla telefondaki oyunu bozuyor ve sürekli baştan açıyordu.
const canliIstemciler = new Set();

const jsonYanit = (yanit, kod, nesne) => {
  yanit.writeHead(kod, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
  yanit.end(JSON.stringify(nesne));
};

http.createServer((istek, yanit) => {
  let yol;
  try { yol = decodeURIComponent(istek.url.split('?')[0]); } catch { yanit.writeHead(400).end(); return; }

  if (yol === '/api/canli') {
    yanit.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    yanit.write('retry: 2000\n\n');
    canliIstemciler.add(yanit);
    istek.on('close', () => canliIstemciler.delete(yanit));
    return;
  }
  if (yol === '/api/yenile' && istek.method === 'POST') {
    if (!yerelMi(istek)) { jsonYanit(yanit, 403, { hata: 'yalnız bu bilgisayardan' }); return; }
    for (const y of canliIstemciler) y.write('data: yenile\n\n');
    jsonYanit(yanit, 200, { ok: true, istemci: canliIstemciler.size });
    return;
  }
  if (yol === '/api/gunluk' && istek.method === 'POST') {
    const parcalar = []; let boyut = 0;
    istek.on('data', (p) => { boyut += p.length; if (boyut <= 65536) parcalar.push(p); });
    istek.on('end', () => {
      if (boyut > 65536) { jsonYanit(yanit, 413, { hata: 'çok büyük' }); return; }
      try {
        const veri = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
        fs.mkdirSync(path.dirname(GUNLUK), { recursive: true });
        try { if (fs.statSync(GUNLUK).size > 5 * 1024 * 1024) fs.renameSync(GUNLUK, GUNLUK + '.eski'); } catch {}
        fs.appendFileSync(GUNLUK, JSON.stringify({ zaman: new Date().toISOString(), ip: istek.socket.remoteAddress, ...veri }) + '\n');
        jsonYanit(yanit, 200, { ok: true });
      } catch { jsonYanit(yanit, 400, { hata: 'Geçersiz JSON' }); }
    });
    return;
  }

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
      if (!yerelMi(istek)) { jsonYanit(yanit, 403, { hata: 'Düzen yalnız bu bilgisayardan kaydedilir' }); return; }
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
}).listen(PORT, HOST, async () => {
  console.log(`Örnek hazır: http://localhost:${PORT}/`);
  if (HOST !== '127.0.0.1') {
    const os = await import('node:os');
    for (const arayuz of Object.values(os.networkInterfaces()).flat()) if (arayuz?.family === 'IPv4' && !arayuz.internal) console.log(`Ev ağından (telefon): http://${arayuz.address}:${PORT}/`);
  }
});
