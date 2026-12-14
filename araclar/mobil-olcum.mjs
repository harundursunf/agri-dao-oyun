// Telefon benzetimi ölçümü: iPhone benzeri yatay ekran (844×390, 3× piksel, dokunmatik, iPhone tarayıcı kimliği) ve
// 4× yavaşlatılmış işlemci (CDP). Açılış süresi, boşta / sürerken / şantiyede FPS, en uzun kare ve JS belleği.
// Kullanım: node araclar/mobil-olcum.mjs [ek sorgu, ör. "masaustu"]   → ciktilar/mobil/<ad>.png
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8097, EK = process.argv[2] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'mobil'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({
    viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  const sayfa = await baglam.newPage();
  const hatalar = [];
  sayfa.on('pageerror', (e) => hatalar.push(e.message));
  const cdp = await baglam.newCDPSession(sayfa);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // kare sayacı: her aralıkta ortalama FPS ve en uzun kare
  await sayfa.addInitScript(() => {
    const k = (window.__kare = { n: 0, enUzun: 0, son: 0 });
    const dongu = (t) => { if (k.son) { k.enUzun = Math.max(k.enUzun, t - k.son); } k.son = t; k.n++; requestAnimationFrame(dongu); };
    requestAnimationFrame(dongu);
  });
  const t0 = Date.now();
  await sayfa.goto(`http://localhost:${PORT}/?${EK}`);
  await sayfa.waitForSelector('#menuBasla', { timeout: 180000 });
  const acilis = ((Date.now() - t0) / 1000).toFixed(1);
  await sayfa.click('#menuBasla');
  const aralik = async (ad, ms, eylem) => {
    await sayfa.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; window.__kare.t = performance.now(); });
    if (eylem) await eylem(); else await bekle(ms);
    const r = await sayfa.evaluate(() => ({ fps: (window.__kare.n * 1000) / (performance.now() - window.__kare.t), enUzun: window.__kare.enUzun, bellek: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0, olcum: document.getElementById('olcum')?.textContent ?? '' }));
    console.log(`${ad.padEnd(12)} ${r.fps.toFixed(1).padStart(5)} FPS · en uzun kare ${Math.round(r.enUzun)} ms · JS ${Math.round(r.bellek)} MB · ${r.olcum}`);
    return r;
  };
  console.log(`açılış ${acilis} sn (4× yavaş işlemci, 844×390 @3×) ${EK ? '· ' + EK : ''}`);
  await aralik('ısınma', 4000);
  await aralik('boşta', 4000);
  await aralik('sürüş', 0, async () => {
    const gaz = sayfa.locator('[data-dok="gaz"]');
    if (await gaz.count()) { await gaz.dispatchEvent('pointerdown'); await bekle(5000); await gaz.dispatchEvent('pointerup'); } else { await sayfa.keyboard.down('KeyW'); await bekle(5000); await sayfa.keyboard.up('KeyW'); }
  });
  await sayfa.screenshot({ path: path.join(CIK, `surus${EK ? '-' + EK : ''}.png`) });
  // 4x4 ile köye (Karabulak) ve köy yolunda gaz (dokunmatik pedal)
  if (await sayfa.evaluate(() => window.__oyun.koyYukle?.() ?? false)) {
    await sayfa.evaluate(() => window.__oyun.koyGit('Karabulak', 'arazi'));
    await aralik('4x4 köyde', 3000);
    await aralik('4x4 sürüş', 0, async () => {
      const gaz = sayfa.locator('[data-dok="gaz"]');
      await gaz.dispatchEvent('pointerdown'); await bekle(5000); await gaz.dispatchEvent('pointerup');
    });
    console.log('çizim raporu:', await sayfa.evaluate(() => window.__cizimRaporu?.() ?? ''));
    await sayfa.screenshot({ path: path.join(CIK, `arazi${EK ? '-' + EK : ''}.png`) });
  }
  await sayfa.evaluate(() => { const s = window.__oyun; s.testGit(7884, -12988, 'yaya'); });
  await aralik('şantiye', 5000);
  console.log('çizim raporu:', await sayfa.evaluate(() => window.__cizimRaporu?.() ?? ''));
  await sayfa.screenshot({ path: path.join(CIK, `santiye${EK ? '-' + EK : ''}.png`) });
  console.log(hatalar.length ? `HATA: ${hatalar.slice(0, 3).join(' | ')}` : 'hata yok');
} finally {
  await tarayici?.close().catch(() => {});
  sunucu.kill();
}
