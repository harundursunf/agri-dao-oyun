// Kasaba binaları (bina.js + bina-cephe.js): önce/sonra görüntüleri, telefon ölçümü, A/B.
// Kullanım:
//   node araclar/ev-dene.mjs goruntu <etiket> [hal...]   hal: gunduz gece kar yagmur (varsayılan gunduz)
//   node araclar/ev-dene.mjs mobil <etiket>               telefon benzetimi: çizim/üçgen/FPS (çarşı ve başlangıç)
//   node araclar/ev-dene.mjs acilis                      telefon profili: bina kurulum süresi ve atlas, eski/yeni
//   node araclar/ev-dene.mjs ab [tur]                     telefon FPS A/B: eski (ciktilar/ev/eski/bina.js + boş cephe) ↔ yeni, dönüşümlü
//   node araclar/ev-dene.mjs kesif                        aday konum görüntüleri (ciktilar/ev/kesif-*.png)
//   ESKI=1 → bina.js'in eski kopyası ve boş bina-cephe.js ile (önce görüntüsü) · SINIRSIZ=1 → kare sınırı yok (A/B için) · TUR=n
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8221);
const KIP = process.argv[2] ?? 'goruntu', ETIKET = process.argv[3] ?? 'son';
const HALLER = process.argv.slice(4).length ? process.argv.slice(4) : ['gunduz'];
const CIK = path.join(KOK, 'ciktilar', 'ev'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///C:/agrioyun/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const ESKI_BINA = path.join(KOK, 'ciktilar', 'ev', 'eski', 'bina.js');
const BOS_CEPHE = `export const CEPHE = { mobil: false, eski: true };
export function cepheMalzemesi(m) { return m; }
export function cepheKayit() { return 0; }
export const TIP = {};`;

// sabit konumlar: [ad, kamera x, y (yerden), z, bakılan x, y (yerden), z, fov]
const KARELER = [
  ['carsi', -4221, 1.6, -2918, -4221, 5, -2878, 62],
  ['sokak', -4221, 1.6, -2918, -4250, 5, -2890, 60],
  ['mahalle', -3807, 1.6, -2468, -3770, 5, -2420, 60],
  ['yuksek', -3760, 95, -2560, -3990, 0, -2860, 55],
  ['cephe', -3820, 2.2, -2752, -3832, 5, -2735, 55],
];

async function sayfaAc(tar, { mobil = false, url = '', eski = false } = {}) {
  const ctx = mobil
    ? await tar.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 12; Redmi Note 9S) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' })
    : await tar.newContext({ viewport: { width: 1280, height: 720 } });
  const s = await ctx.newPage();
  s.hatalar = [];
  s.on('pageerror', (e) => s.hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) s.hatalar.push(m.text().slice(0, 300)); });
  if (eski) {
    await s.route(/\/bina\.js(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(ESKI_BINA, 'utf8') }));
    await s.route(/\/bina-cephe\.js(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: BOS_CEPHE }));
  }
  await s.goto(`http://localhost:${PORT}/${url}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(600);
  return s;
}
const kare = async (s, [ad, x, y, z, bx, by, bz, fov], dosya) => {
  await s.evaluate(([x, y, z, bx, by, bz]) => {
    const Z = window.__zemin, yy = Z.yuzeyY(x, z) + y, byy = Z.yuzeyY(bx, bz) + by;
    window.__oyun.testGit(x, z, 'yaya', 0);
    const dx = bx - x, dz = bz - z, dy = byy - yy;
    window.__oyun.fotoKamera(x, yy, z, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)));
  }, [x, y, z, bx, by, bz]);
  await bekle(2500); // ayrıntı parçaları ve gölgelendirici
  await s.screenshot({ path: dosya });
  await s.evaluate(() => document.getElementById('fotoCik')?.click());
};
const HAL_URL = { gunduz: '?saat=12&hava=acik&mevsim=yaz', gece: '?saat=22.5&hava=acik&mevsim=yaz', kar: '?saat=12&hava=kar&mevsim=kis', yagmur: '?saat=12&hava=yagmur&mevsim=yaz' };

let tar;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', ...(process.env.SINIRSIZ ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
  const eski = !!process.env.ESKI;
  if (KIP === 'goruntu') {
    for (const hal of HALLER) {
      const s = await sayfaAc(tar, { url: HAL_URL[hal] + '&hayatsiz', eski });
      const secili = process.env.KARELER ? KARELER.filter((k) => process.env.KARELER.split(',').includes(k[0])) : KARELER;
      for (const k of secili) await kare(s, k, path.join(CIK, `${ETIKET}-${hal}-${k[0]}.png`));
      // takip kamerası: başlangıç sokağında araçla
      if (!process.env.KARELER || process.env.KARELER.includes('takip')) {
        await s.evaluate(() => { const b = window.__surus.bas; window.__oyun.testGit(b.x, b.z, 'arac', b.yon); });
        await s.keyboard.down('KeyW'); await bekle(2600); await s.keyboard.up('KeyW'); await bekle(500);
        await s.screenshot({ path: path.join(CIK, `${ETIKET}-${hal}-takip.png`) });
      }
      console.log(hal, s.hatalar.length ? 'HATALAR: ' + s.hatalar.join(' | ') : 'hata yok', await s.evaluate(() => document.getElementById('olcum')?.textContent));
      await s.context().close();
    }
  } else if (KIP === 'kesif') {
    const s = await sayfaAc(tar, { url: HAL_URL.gunduz + '&hayatsiz', eski });
    const adaylar = await s.evaluate(() => {
      const Z = window.__zemin, r = [];
      for (let k = 0; k < 4000 && r.length < 10; k++) {
        const a = k * 2.399, d = 150 + (k % 40) * 25, x = -3975 + Math.cos(a) * d, z = -2875 + Math.sin(a) * d;
        if (Z.yolUstunde(x, z) !== 'sokak') continue;
        let en = 0, enA = 0;
        for (let q = 0; q < 36; q++) { const aa = (q / 36) * Math.PI; let n = 0; for (let t = -12; t <= 12; t += 1) if (Z.yolUstunde(x + Math.sin(aa) * t, z + Math.cos(aa) * t)) n++; if (n > en) { en = n; enA = aa; } }
        r.push([Math.round(x), Math.round(z), enA]);
      }
      return r;
    });
    let i = 0;
    for (const [x, z, a] of adaylar) await kare(s, ['k', x, 1.6, z, x + Math.sin(a) * 40, 5, z + Math.cos(a) * 40, 60], path.join(CIK, `kesif-${i++}-${x}_${z}.png`));
    console.log(adaylar);
  } else if (KIP === 'mobil') {
    for (const [ad, url, git] of [['baslangic', '?mkalite=orta', null], ['carsi', '?mkalite=orta', [-3980, -2920]]]) {
      const s = await sayfaAc(tar, { mobil: true, url, eski });
      if (git) await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0.8), git);
      await bekle(5000);
      const r = await s.evaluate(() => ({ olcum: document.getElementById('olcum')?.textContent, rapor: window.__cizimRaporu?.(), bellek: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }));
      console.log(`== ${ad}${eski ? ' (eski)' : ''}: ${r.olcum} · JS ${r.bellek} MB`);
      console.log('   ' + (r.rapor || '').split(' · ').filter((x) => /LOD|Group|bina|Mesh/i.test(x)).slice(0, 8).join(' · '));
      console.log(s.hatalar.length ? '   HATALAR: ' + s.hatalar.join(' | ') : '   hata yok');
      await s.context().close();
    }
  } else if (KIP === 'acilis') {
    // telefon profili: dünya kurulumundaki bina aşaması ve cephe atlası süresi (eski/yeni dönüşümlü, 3 tur)
    for (let tur = 0; tur < 3; tur++) for (const e of [true, false]) {
      const satir = [];
      const ctx = await tar.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      const s = await ctx.newPage();
      s.on('console', (m) => { const t = m.text(); if (/kurulum süreleri|bina-cephe atlas/.test(t)) satir.push(t.replace(/^.*?(\{|bina-cephe)/, '$1')); });
      if (e) {
        await s.route(/\/bina\.js(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(ESKI_BINA, 'utf8') }));
        await s.route(/\/bina-cephe\.js(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: BOS_CEPHE }));
      }
      await s.goto(`http://localhost:${PORT}/?mkalite=orta&hayatsiz`);
      await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
      const j = satir.map((x) => { try { const o = JSON.parse(x); return `binalar ${o['binalar(tanım+sade)']} ms`; } catch { return x; } });
      console.log(`tur ${tur} ${e ? 'eski' : 'yeni'}: ${j.join(' · ')}`);
      await ctx.close();
    }
  } else if (KIP === 'ab') {
    // telefon FPS: başlangıçtan araçla 8 sn sürüş, çarşıda 5 sn yaya; dönüşümlü 3 tur
    const sonuc = { eski: [], yeni: [] };
    for (let tur = 0; tur < +(process.env.TUR ?? 3); tur++) for (const e of [true, false]) {
      const s = await sayfaAc(tar, { mobil: true, url: '?mkalite=orta&hayatsiz', eski: e });
      await bekle(4000);
      const fps = async (ms) => { await s.evaluate(() => { window.__abK = 0; window.__abT = performance.now(); const f = () => { window.__abK++; if (!window.__abDur) requestAnimationFrame(f); }; window.__abDur = false; requestAnimationFrame(f); }); await bekle(ms); return s.evaluate(() => { window.__abDur = true; return (window.__abK * 1000) / (performance.now() - window.__abT); }); };
      await s.keyboard.down('KeyW'); const f1 = await fps(8000); await s.keyboard.up('KeyW');
      await s.evaluate(() => window.__oyun.testGit(-3980, -2920, 'yaya', 0.8)); await bekle(2500);
      const f2 = await fps(5000);
      const olcum = await s.evaluate(() => document.getElementById('olcum')?.textContent);
      sonuc[e ? 'eski' : 'yeni'].push([f1, f2]);
      console.log(`tur ${tur} ${e ? 'eski' : 'yeni'}: sürüş ${f1.toFixed(1)} FPS, çarşı ${f2.toFixed(1)} FPS · ${olcum}`);
      await s.context().close();
    }
    const ort = (L, i) => (L.reduce((a, b) => a + b[i], 0) / L.length).toFixed(1);
    console.log(`ORTALAMA eski: sürüş ${ort(sonuc.eski, 0)} çarşı ${ort(sonuc.eski, 1)} · yeni: sürüş ${ort(sonuc.yeni, 0)} çarşı ${ort(sonuc.yeni, 1)}`);
  }
} finally { await tar?.close(); sunucu.kill(); }
