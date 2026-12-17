// Konuşma altyazı temaları (ornek/konusma.js ALTYAZI_TEMALARI 1–6) aynı sahnede: Apo konuşurken, seçenekler, oyuncu konuşurken.
// Kullanım: node araclar/altyazi-ornekleri.mjs [mobil]  → ciktilar/altyazi/<an>-<n>-<tema>.png + <an>-hepsi.png (3×2 pafta)
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8257, MOBIL = process.argv[2] === 'mobil';
const CIK = path.join(KOK, 'ciktilar', 'altyazi'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///C:/agrioyun/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const TEMALAR = [[1, 'sinema', 'Sinema'], [2, 'badana', 'Badana'], [3, 'kilim', 'Kilim'], [4, 'balon', 'Balon'], [5, 'klasik', 'Klasik oyun'], [6, 'karaoke', 'Karaoke']];
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tr = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const s = await (await tr.newContext(MOBIL ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  await s.addInitScript(() => { try { localStorage.removeItem('agri.cayOcagi'); } catch {} });
  await s.goto(`http://localhost:${PORT}/?saat=16&hava=acik&mevsim=yaz&hayatsiz${MOBIL ? '&mobil' : ''}`);
  await s.waitForSelector('#menuBasla', { timeout: 240000 }); await s.click('#menuBasla', { force: true }); await bekle(2000);
  const C = await s.evaluate(async () => (await import('/cay-ocagi.js')).CAY_OCAGI);
  const [mx, mz] = [C.x + 2.7 * Math.cos(C.yon) + 2.6 * Math.sin(C.yon), C.z - 2.7 * Math.sin(C.yon) + 2.6 * Math.cos(C.yon)];
  await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [mx, mz, C.yon + Math.PI]); await bekle(2500);
  await s.keyboard.press('KeyF');
  await s.waitForFunction(() => window.__konusma?.aktif, null, { timeout: 20000 });
  const bekleSatir = (id) => s.waitForFunction((id) => window.__konusma?.ekran?.satir === id, id, { timeout: 60000, polling: 50 });
  async function cek(an, karaokeOrani = null) {
    for (const [n, ad, baslik] of TEMALAR) {
      await s.evaluate(([ad, n, baslik, ko]) => {
        window.__konusma.temaAyarla(ad);
        if (ko !== null) window.__konusma.satirOrani(ad === 'karaoke' ? ko : 1);
        let e = document.getElementById('temaEtiket');
        if (!e) { e = document.createElement('div'); e.id = 'temaEtiket'; e.style.cssText = 'position:fixed;left:14px;top:12px;z-index:99;font:800 26px Segoe UI,sans-serif;color:#fff;background:rgba(0,0,0,.6);padding:4px 14px;border-radius:10px'; document.body.appendChild(e); }
        e.textContent = `${n} · ${baslik}`;
      }, [ad, n, baslik, karaokeOrani]);
      await bekle(450);
      await s.screenshot({ path: path.join(CIK, `${an}-${n}-${ad}.png`) });
    }
  }
  // 1) Apo konuşurken (omuz üstü çekim)
  await bekleSatir('a2'); await bekle(400);
  await s.evaluate(() => { window.__konusma.dondur = true; });
  await cek('apo', 0.55);
  await s.evaluate(() => { window.__konusma.dondur = false; window.__konusma.satirOrani(1); });
  // 2) seçenekler
  await s.waitForFunction(() => window.__konusma?.ekran?.secenek?.length > 0, null, { timeout: 30000 });
  await bekle(300); await cek('secim');
  await s.keyboard.press('Digit1');
  // 3) oyuncu konuşurken
  await bekleSatir('o2'); await bekle(250);
  await s.evaluate(() => { window.__konusma.dondur = true; });
  await cek('oyuncu', 0.6);
  await tr.close();
  // paftalar: 3×2
  for (const an of ['apo', 'secim', 'oyuncu']) {
    const girdi = TEMALAR.flatMap(([n, ad]) => ['-i', path.join(CIK, `${an}-${n}-${ad}.png`)]);
    const olc = TEMALAR.map((_, i) => `[${i}:v]scale=640:360[v${i}]`).join(';');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...girdi, '-filter_complex', `${olc};[v0][v1][v2][v3][v4][v5]xstack=inputs=6:layout=0_0|640_0|1280_0|0_360|640_360|1280_360`, path.join(CIK, `${an}-hepsi.png`)]);
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
