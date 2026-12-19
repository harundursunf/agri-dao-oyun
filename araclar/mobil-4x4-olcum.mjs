// Telefon benzetimiyle 4x4 kış ölçümü: iPhone benzeri yatay ekran (844×390, 3× piksel, dokunmatik), 4× yavaş işlemci (CDP).
// Köye 4x4 ile gider, yükleme otursun diye bekler; duran, köy yolunda sürüş ve kar tarlasında sürüş (kar tozu, ezilen kar)
// için oyunun kendi FPS sayacından (yarım saniyede bir) ortalama ve en düşük FPS, en uzun kare ve çizim sayısını yazar.
// Telefonda oyun kareyi 30 FPS'te sınırlar: hedef sürerken ≥ 30 (sınırda ~30). Payı görmek için sınırsız: "mevsim=kis&fps=0".
// Kullanım: node araclar/mobil-4x4-olcum.mjs [ek sorgu]   (varsayılan mevsim=kis)
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8098, EK = process.argv[2] ?? 'mevsim=kis';
const CIK = path.join(KOK, 'ciktilar', 'mobil'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici, hata = 0;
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
  await sayfa.addInitScript(() => {
    const k = (window.__kare = { n: 0, enUzun: 0, son: 0, uzun: 0 });
    const dongu = (t) => { if (k.son) { const d = t - k.son; k.enUzun = Math.max(k.enUzun, d); if (d > 50) k.uzun++; } k.son = t; k.n++; requestAnimationFrame(dongu); };
    requestAnimationFrame(dongu);
  });
  await sayfa.goto(`http://localhost:${PORT}/?${EK}`);
  await sayfa.waitForSelector('#menuBasla', { timeout: 180000 });
  await sayfa.click('#menuBasla');
  await bekle(3000);
  const sonuc = {};
  const aralik = async (ad, eylem) => {
    await sayfa.evaluate(() => { const k = window.__kare; k.n = 0; k.enUzun = 0; k.uzun = 0; k.t = performance.now(); });
    const ornek = []; let bitti = false;
    const izle = (async () => { await bekle(1200); while (!bitti) { ornek.push(await sayfa.evaluate(() => window.__oyun.fps)); await bekle(500); } })();
    await eylem();
    bitti = true; await izle;
    const r = await sayfa.evaluate(() => ({ enUzun: window.__kare.enUzun, uzun: window.__kare.uzun, olcum: document.getElementById('olcum')?.textContent ?? '', hiz: window.__oyun.hiz }));
    r.fps = ornek.reduce((a, b) => a + b, 0) / Math.max(1, ornek.length); r.enDusuk = Math.min(...ornek);
    console.log(`${ad.padEnd(24)} ort ${r.fps.toFixed(1).padStart(5)} FPS (en düşük ${r.enDusuk}) · en uzun kare ${Math.round(r.enUzun)} ms · 50 ms üstü ${r.uzun} kare · ${r.hiz.toFixed(0)} km/sa · ${r.olcum.replace(/^\d+ FPS · /, '')}`);
    sonuc[ad] = r;
    return r;
  };
  const gazla = async (ms) => { const gaz = sayfa.locator('[data-dok="gaz"]'); if (await gaz.count()) { await gaz.dispatchEvent('pointerdown'); await bekle(ms); await gaz.dispatchEvent('pointerup'); } else { await sayfa.keyboard.down('KeyW'); await bekle(ms); await sayfa.keyboard.up('KeyW'); } };
  if (!(await sayfa.evaluate(() => window.__oyun.koyYukle?.() ?? false))) throw new Error('köy verisi yok');
  await sayfa.evaluate(() => window.__oyun.koyGit('Karabulak', 'arazi'));
  await bekle(10000); // köy yüklensin, gölgelendiriciler derlensin
  console.log(`telefon benzetimi: 844×390 @3×, işlemci 4× yavaş · ${EK}`);
  await aralik('4x4 köyde duran', () => bekle(5000));
  await aralik('4x4 köy yolunda sürüş', () => gazla(8000));
  await sayfa.screenshot({ path: path.join(CIK, 'arazi-4x4-koy.png') });
  await sayfa.evaluate(() => window.__arazi.konumla(-5876, -16974, 0));
  await bekle(4000);
  await aralik('4x4 kar tarlasında sürüş', () => gazla(10000));
  await sayfa.screenshot({ path: path.join(CIK, 'arazi-4x4-tarla.png') });
  console.log('çizim raporu:', (await sayfa.evaluate(() => window.__cizimRaporu?.() ?? '')).slice(0, 330));
  const enAz = Math.min(sonuc['4x4 köy yolunda sürüş'].fps, sonuc['4x4 kar tarlasında sürüş'].fps);
  console.log(`${enAz >= 29 ? 'tamam' : 'DÜŞÜK'} sürerken en düşük ortalama ${enAz.toFixed(1)} FPS (hedef ≥ 30; 30'da kare sınırı)`);
  if (hatalar.length) { hata++; console.log(`HATA: ${hatalar.slice(0, 3).join(' | ')}`); } else console.log('sayfa hatası yok');
} catch (e) { hata++; console.log('HATA', e.message); } finally {
  await tarayici?.close().catch(() => {});
  sunucu.kill();
}
process.exit(hata ? 1 : 0);
