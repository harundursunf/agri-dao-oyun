// Köy toprak yolu ayrıntısının (ornek/toprak-yol.js) yükü ve görüntüsü, köy köy (bu bilgisayardaki Edge).
// Her köyde merkeze en yakın toprak yolun üstüne durur, yol boyunca bakar ve şunları yazar: yol ağının ve serpilmiş
// taş/otun üçgen sayısı, FPS, yol örtüsünün yeniden kurulma süresi ve o sıradaki en uzun kare (kıyas için hiçbir şey
// kurulmazken 3 sn içindeki en uzun kare de yazılır: telefon benzetiminde yoldan bağımsız uzun kareler olur).
// Kullanım: node araclar/toprak-yol-olc.mjs [--mobil] [--foto <etiket>] [--kis] [Köy adı ...]
//   --mobil: telefon benzetimi (844×390 @3×, dokunmatik, 4× yavaş işlemci)
//   --foto:  her köyde görüntü de alır: ciktilar/toprak-yol/<etiket>-<köy>-<yol türü>[-mobil].png
//   --kis:   kış (karda yol ayrıntısı kapanır; kar görünümü bozulmuş mu diye)
// Eski sürümle kıyas: git archive ile çıkarılmış bir kopyada aynı betik çalışır (eski adları da tanır).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8273);
const arg = process.argv.slice(2), MOBIL = arg.includes('--mobil'), KIS = arg.includes('--kis');
const ETIKET = arg.includes('--foto') ? arg[arg.indexOf('--foto') + 1] : null;
const adlar = arg.filter((a, i) => !a.startsWith('--') && arg[i - 1] !== '--foto');
const CIK = path.join(KOK, 'ciktilar/toprak-yol'); if (ETIKET) fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

// köy ve yol verisi (oyunun yüklediğiyle aynı: ayrıntı dosyaları yolları değiştirir)
const oku = (ad) => JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri', ad + '.json'), 'utf8'));
const veri = oku('koyler');
for (const ad of oku('koy/dizin')) {
  const a = oku('koy/' + ad); if (a.ekBinalar) continue;
  if (a.osmYolSil) veri.yollar = veri.yollar.filter((y) => !a.osmYolSil.some(([x, z]) => Math.abs(y.n[0][0] - x) < 0.05 && Math.abs(y.n[0][1] - z) < 0.05));
  veri.yollar.push(...(a.yollar ?? []));
}
// köy merkezine en yakın toprak yol noktası (tür başına bir tane): kamera oraya, yol boyunca bakar
function cekimler(k) {
  const en = {};
  for (const y of veri.yollar) {
    if (y.yuzey !== 'toprak') continue;
    let s = 0; const uz = [0]; for (let i = 1; i < y.n.length; i++) uz.push(s += Math.hypot(y.n[i][0] - y.n[i - 1][0], y.n[i][1] - y.n[i - 1][1]));
    if (s < 40) continue;
    const nokta = (t) => { let i = 1; while (i < uz.length - 1 && uz[i] < t) i++; const f = (t - uz[i - 1]) / (uz[i] - uz[i - 1] || 1); return [y.n[i - 1][0] + (y.n[i][0] - y.n[i - 1][0]) * f, y.n[i - 1][1] + (y.n[i][1] - y.n[i - 1][1]) * f]; };
    for (let t = 4; t < s - 30; t += 6) {
      const [x, z] = nokta(t), d = Math.hypot(x - k.x, z - k.z);
      if (d < 300 && d < (en[y.tur]?.d ?? 1e9)) en[y.tur] = { d, x, z, h: nokta(t + 22), tur: y.tur };
    }
  }
  return Object.values(en).sort((a, b) => a.d - b.d);
}
const secilen = (adlar.length ? adlar : ['Esnemez', 'Dalbahçe', 'Telçeker', 'Tutak', 'Karabulak', 'Dostali']).map((ad) => {
  const k = veri.koyler.find((q) => q.ad === ad); if (!k) throw new Error('köy yok: ' + ad);
  return { k, cekim: cekimler(k) };
});

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici, hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const baglam = await tarayici.newContext(MOBIL
    ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }
    : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } });
  if (MOBIL) await (await baglam.newCDPSession(s)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await s.addInitScript(() => {
    const k = (window.__kare = { enUzun: 0, son: 0 });
    const dongu = (t) => { if (k.son) k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; requestAnimationFrame(dongu); };
    requestAnimationFrame(dongu);
  });
  await s.goto(`http://localhost:${PORT}/?saat=11&hayatsiz&fps=0&${KIS ? 'mevsim=kis' : 'hava=acik&mevsim=yaz'}${MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 240000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  await s.evaluate(() => window.__oyun.koyYukle?.());
  console.log(`${MOBIL ? 'telefon benzetimi (844×390 @3×, işlemci 4× yavaş)' : 'masaüstü 1280×720'} · ${KIS ? 'kış' : 'yaz'}`);
  for (const { k, cekim } of secilen) {
    if (!cekim.length) { console.log(`${k.ad.padEnd(11)} merkezin 300 m çevresinde toprak yol yok`); continue; }
    for (const c of cekim) {
      await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [c.x, c.z]);
      await s.evaluate(([x, z, hx, hz]) => {
        const y = window.__zemin.y(x, z) + 1.6, dx = hx - x, dz = hz - z, dy = window.__zemin.y(hx, hz) + 0.2 - y, L = Math.hypot(dx, dy, dz) || 1;
        window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(Math.max(-0.99, Math.min(0.99, dy / L))));
      }, [c.x, c.z, ...c.h]);
      await s.waitForFunction(() => window.__oyun?.koySayac?.()?.koy > 0, null, { timeout: 120000 }).catch(() => {});
      await bekle(MOBIL ? 12000 : 8000); // köy, yol örtüsü ve gölgelendiriciler otursun
      const fps = []; for (let i = 0; i < 6; i++) { fps.push(await s.evaluate(() => window.__oyun.fps)); await bekle(500); }
      // yol örtüsünü yeniden kurdur: önce sahte kamerayla 130 m ötede, sonra gerçek karede kameranın olduğu yerde (ölçülen bu)
      const r = await s.evaluate(async ([x, z]) => {
        const y = window.__sahne.getObjectByName('yol_dokusu'); if (!y) return null;
        const ara = (ms) => new Promise((c) => setTimeout(c, ms));
        const degis = async (eski) => { const t = performance.now(); while (y.geometry.uuid === eski && performance.now() - t < 9000) await ara(4); return performance.now() - t; };
        window.__kare.enUzun = 0; await ara(3000); const bosta = window.__kare.enUzun; // kıyas: hiçbir şey kurulmazken en uzun kare
        let sure = -1;
        for (let deneme = 0; deneme < 3 && sure < 0; deneme++) { // o an başka bir kurulum sürüyorsa sahte kamera işlemez: yeniden dene
          const u0 = y.geometry.uuid; y.onBeforeRender(null, null, { position: { x: x + 130, z } });
          await degis(u0); await ara(60);
          window.__kare.enUzun = 0;
          const u1 = y.geometry.uuid, t = await degis(u1);
          if (y.geometry.uuid !== u1) sure = t;
        }
        await ara(120);
        const g = y.geometry, serp = y.children.find((o) => /cakil_ot/.test(o.name)), a = g.attributes.aToprakYol ?? g.attributes.esPay;
        let ayr = 0; if (a) for (let i = 0; i < a.count; i++) if (a.array[i] > 0) ayr++;
        return { yigin: (performance.memory?.usedJSHeapSize ?? 0) / 1e6, sure, bosta, enUzun: window.__kare.enUzun, yol: (g.index?.count ?? 0) / 3, serp: (serp?.geometry.attributes.position?.count ?? 0) / 3, ayrintili: ayr / Math.max(1, a?.count ?? 1), olcum: document.getElementById('olcum')?.textContent ?? '' };
      }, [c.x, c.z]);
      if (!r) { hata++; console.log(`${k.ad}: yol_dokusu ağı yok`); continue; }
      const f = fps.reduce((p, q) => p + q, 0) / fps.length, bin = (n) => (n / 1000).toFixed(1).padStart(5) + ' bin';
      console.log(`${(k.ad + ' (' + c.tur + ')').padEnd(20)} yol ${bin(r.yol)} · taş/ot ${bin(r.serp)} üçgen · ayrıntılı köşe %${Math.round(r.ayrintili * 100).toString().padStart(3)} · ${f.toFixed(0).padStart(3)} FPS · kurulum ${Math.round(r.sure).toString().padStart(4)} ms, en uzun kare ${Math.round(r.enUzun).toString().padStart(3)} ms (boşta ${Math.round(r.bosta)}) · ${r.olcum.replace(/^\d+ FPS · /, '').slice(0, 60)} · JS ${Math.round(r.yigin)} MB`);
      if (ETIKET) { await bekle(1500); await s.screenshot({ path: path.join(CIK, `${ETIKET}-${k.ad}-${c.tur}${MOBIL ? '-mobil' : ''}.png`) }); }
    }
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally {
  await tarayici?.close().catch(() => {});
  sunucu.kill();
}
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
process.exit(hata ? 1 : 0);
