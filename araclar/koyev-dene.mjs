// Köy evleri (koy-yapilari.js) önce/sonra: görüntüler ve telefon benzetimi A/B ölçümü (bu bilgisayardaki Edge).
// Kullanım: node araclar/koyev-dene.mjs [goruntu|mobil|hepsi] [etiket]
//   ESKI=1  → koy-yapilari.js yerine eski kopya (ESKI_DOSYA ya da scratchpad koy-yapilari-eski.js) tarayıcıda bellekten
//   KOYLER=Karabulak,Dostali,...   (varsayılan: Karabulak, Dostali, Gürbulak, Dolaklı)
// Görüntüler: ciktilar/koyev/<etiket>-<köy>-<ad>.png · mobil: ESKI/yeni dönüşümlü 2'şer tur, FPS, çizim, üçgen, köy kurulum süresi
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8231);
const KIP = process.argv[2] ?? 'goruntu', ETIKET = process.argv[3] ?? (process.env.ESKI ? 'once' : 'sonra');
const KOYLER = (process.env.KOYLER ?? 'Karabulak,Dostali,Gürbulak,Dolaklı').split(',');
const ESKI_DOSYA = process.env.ESKI_DOSYA ?? 'C:/Users/harun/AppData/Local/Temp/claude/s/063460194879/scratchpad/koy-yapilari-eski.js';
const CIK = path.join(KOK, 'ciktilar', 'koyev'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

async function sayfaAc(tarayici, { eski = false, mobil = false } = {}) {
  const baglam = await tarayici.newContext(mobil ? {
    viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  } : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  const loglar = [];
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); }
    if (/köy yapıları:/.test(t)) loglar.push(t);
  });
  if (eski) await s.route('**/koy-yapilari.js*', (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(ESKI_DOSYA, 'utf8') }));
  if (mobil) { const cdp = await baglam.newCDPSession(s); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await s.addInitScript(() => {
    const k = (window.__kare = { n: 0, enUzun: 0, son: 0, t: 0 });
    const dongu = (t) => { if (k.son) k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; k.n++; requestAnimationFrame(dongu); };
    requestAnimationFrame(dongu);
  });
  await s.goto(`http://localhost:${PORT}/?saat=12&hava=acik&mevsim=yaz&hayatsiz${mobil ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(800);
  await s.evaluate(() => window.__oyun.koyYukle());
  return { s, baglam, loglar };
}

// sahnedeki köy yapıları ağlarından pencere camları (desen 9 ya da 16–31): merkez, dış normal
const pencereBul = (s, x, z, r) => s.evaluate(([x, z, r]) => {
  const sonuc = [], bakilan = new Set(); // bölgelere ayrılmış köyde parçalar aynı köşeleri paylaşır: bir kez bak
  window.__sahne.traverse((o) => {
    if (o.name !== 'koy_yapilari_ag' || !o.geometry?.attributes?.desen) return;
    if (bakilan.has(o.geometry.attributes.position)) return; bakilan.add(o.geometry.attributes.position);
    const g = o.geometry, P = g.attributes.position.array, D = g.attributes.desen.array, N = g.attributes.normal.array, n = g.attributes.position.count;
    for (let i = 0; i + 3 < n; i++) {
      const d = D[i];
      if (!(d === 9 || (d >= 16 && d < 32))) continue;
      if (D[i + 1] !== d || D[i + 2] !== d || D[i + 3] !== d) continue;
      const cx = (P[i * 3] + P[i * 3 + 3] + P[i * 3 + 6] + P[i * 3 + 9]) / 4, cy = (P[i * 3 + 1] + P[i * 3 + 4] + P[i * 3 + 7] + P[i * 3 + 10]) / 4, cz = (P[i * 3 + 2] + P[i * 3 + 5] + P[i * 3 + 8] + P[i * 3 + 11]) / 4;
      const dd = Math.hypot(cx - x, cz - z);
      if (dd < r && Math.abs(N[i * 3 + 1]) < 30) sonuc.push({ x: cx, y: cy, z: cz, nx: N[i * 3] / 127, nz: N[i * 3 + 2] / 127, d: dd });
      i += 3;
    }
  });
  return sonuc;
}, [x, z, r]);

async function foto(s, ad, x, y, z, bx, by, bz) {
  await s.evaluate(([x, y, z, bx, by, bz]) => {
    const dx = bx - x, dy = by - y, dz = bz - z, L = Math.hypot(dx, dy, dz) || 1;
    window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L));
  }, [x, y, z, bx, by, bz]);
  await bekle(900);
  await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
}
const saatAyarla = (s, saat) => s.evaluate((saat) => { const e = document.getElementById('fotoSaat'); if (e) { e.value = String(saat); e.dispatchEvent(new Event('input')); } }, saat);
const hava = (s, tur) => s.evaluate((tur) => window.__hava?.ayarla(tur, { aninda: true, otomatik: false }), tur);

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const _kj = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.json'), 'utf8'));
  const merkez = Object.fromEntries((Array.isArray(_kj) ? _kj : _kj.koyler).filter((k) => k.ad).map((k) => [k.ad, [k.x, k.z]]));

  if (KIP === 'goruntu' || KIP === 'hepsi') {
    const { s, baglam } = await sayfaAc(tarayici, { eski: !!process.env.ESKI });
    for (const ad of KOYLER) {
      const p = await s.evaluate((ad) => window.__oyun.koyGit(ad, 'yaya'), ad);
      if (!p) { console.log('köy yok', ad); continue; }
      await bekle(4000);
      const [mx, mz] = merkez[ad] ?? [p.x, p.z];
      const zy = (x, z) => s.evaluate(([x, z]) => window.__zemin.yuzeyY(x, z), [x, z]);
      // pencere seçimi: durağa en yakın (12–90 m), sıra köye göre sabit
      const pen = (await pencereBul(s, p.x, p.z, 140)).filter((q) => q.d > 8).sort((a, b) => a.d - b.d);
      // sokak: duraktan köy merkezine
      const y0 = await zy(p.x, p.z);
      await foto(s, `${ad}-sokak`, p.x, y0 + 1.7, p.z, mx, y0 + 1.2, mz);
      // yüksekten
      const L = Math.hypot(p.x - mx, p.z - mz) || 1, ux = (p.x - mx) / L, uz = (p.z - mz) / L, ym = await zy(mx, mz);
      await foto(s, `${ad}-yuksek`, mx + ux * 130, ym + 55, mz + uz * 130, mx, ym, mz);
      await foto(s, `${ad}-orta`, mx + ux * 38 + uz * 12, ym + 16, mz + uz * 38 - ux * 12, mx, ym + 2, mz);
      if (pen.length) {
        const w = pen[0], yz = await zy(w.x + w.nx * 7, w.z + w.nz * 7);
        await foto(s, `${ad}-ev`, w.x + w.nx * 7 - w.nz * 2.5, yz + 1.6, w.z + w.nz * 7 + w.nx * 2.5, w.x, w.y - 0.4, w.z);
        await foto(s, `${ad}-pencere`, w.x + w.nx * 2.6, w.y + 0.1, w.z + w.nz * 2.6, w.x, w.y, w.z);
        if (ad === KOYLER[0]) {
          const w2 = pen[Math.min(pen.length - 1, 3)], yz2 = await zy(w2.x + w2.nx * 11, w2.z + w2.nz * 11);
          await foto(s, `${ad}-ev2`, w2.x + w2.nx * 11 + w2.nz * 4, yz2 + 1.7, w2.z + w2.nz * 11 - w2.nx * 4, w2.x, w2.y - 0.6, w2.z);
          // gece
          await saatAyarla(s, 21.5); await bekle(600);
          await foto(s, `${ad}-gece-sokak`, p.x, y0 + 1.7, p.z, mx, y0 + 1.2, mz);
          await foto(s, `${ad}-gece-ev`, w.x + w.nx * 7 - w.nz * 2.5, yz + 1.6, w.z + w.nz * 7 + w.nx * 2.5, w.x, w.y - 0.4, w.z);
          await saatAyarla(s, 12); await bekle(300);
          // kar ve yağmur
          await hava(s, 'kar'); await bekle(2500);
          await foto(s, `${ad}-kar-yuksek`, mx + ux * 130, ym + 55, mz + uz * 130, mx, ym, mz);
          await foto(s, `${ad}-kar-ev`, w.x + w.nx * 7 - w.nz * 2.5, yz + 1.6, w.z + w.nz * 7 + w.nx * 2.5, w.x, w.y - 0.4, w.z);
          await hava(s, 'yagmur'); await bekle(2500);
          await foto(s, `${ad}-yagmur-ev`, w.x + w.nx * 7 - w.nz * 2.5, yz + 1.6, w.z + w.nz * 7 + w.nx * 2.5, w.x, w.y - 0.4, w.z);
          await hava(s, 'acik'); await bekle(800);
        }
      } else console.log('pencere bulunamadı', ad);
      await s.evaluate(() => document.getElementById('fotoCik')?.click());
    }
    await baglam.close();
  }

  if (KIP === 'mobil' || KIP === 'hepsi') {
    const sonuc = { eski: [], yeni: [] };
    for (const eski of process.env.YALNIZ_YENI ? [false] : [true, false, true, false]) {
      const { s, baglam, loglar } = await sayfaAc(tarayici, { eski, mobil: true });
      await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'yaya'));
      await bekle(6000);
      await s.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; window.__kare.t = performance.now(); });
      await bekle(6000);
      const r = await s.evaluate(() => ({ fps: (window.__kare.n * 1000) / (performance.now() - window.__kare.t), enUzun: window.__kare.enUzun, olcum: document.getElementById('olcum')?.textContent ?? '', bellek: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0 }));
      const ciz = +(r.olcum.match(/(\d+)\s*çizim/)?.[1] ?? 0), ucg = parseFloat((r.olcum.match(/([\d.,]+)\s*M\s*üçgen/)?.[1] ?? '0').replace(',', '.'));
      const kur = loglar.find((t) => /Karabulak/.test(t)) ?? '';
      const o = { fps: +r.fps.toFixed(1), enUzun: Math.round(r.enUzun), cizim: ciz, ucgenM: ucg, bellekMB: Math.round(r.bellek), kurulum: kur.match(/· (\d+)k üçgen · (\d+) ms/)?.slice(1).join('k üçgen / ') + ' ms' };
      sonuc[eski ? 'eski' : 'yeni'].push(o);
      if (!eski) { // telefon görüntüsü: yakın ev
        const pen = (await pencereBul(s, ...(await s.evaluate(() => { const r = window.__oyun; return [r.x, r.z]; })), 140)).filter((q) => q.d > 8).sort((a, b) => a.d - b.d);
        if (pen.length) { const w = pen[0], yz = await s.evaluate(([x, z]) => window.__zemin.yuzeyY(x, z), [w.x + w.nx * 7, w.z + w.nz * 7]); await foto(s, 'mobil-Karabulak-ev', w.x + w.nx * 7 - w.nz * 2.5, yz + 1.6, w.z + w.nz * 7 + w.nx * 2.5, w.x, w.y - 0.4, w.z); }
      }
      console.log(eski ? 'ESKİ' : 'YENİ', JSON.stringify(o));
      await baglam.close();
    }
    const ort = (L, k) => (L.reduce((a, b) => a + b[k], 0) / L.length).toFixed(1);
    if (sonuc.eski.length) console.log(`ORTALAMA  eski ${ort(sonuc.eski, 'fps')} FPS, ${ort(sonuc.eski, 'cizim')} çizim, ${ort(sonuc.eski, 'ucgenM')} M üçgen  ·  yeni ${ort(sonuc.yeni, 'fps')} FPS, ${ort(sonuc.yeni, 'cizim')} çizim, ${ort(sonuc.yeni, 'ucgenM')} M üçgen`);
  }
  await tarayici.close();
} finally {
  sunucu.kill();
  console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
}
