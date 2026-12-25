// Aracı oyunun içinde sürer: garajdan uygula, gaz, viraj, kabin, fren. Süre değil kare sayar, ekran kartsız sunucuda da doğru çalışır.
//   node araclar/arac-oyun-dene.mjs <etiket> <tür,...> [--mobil]     Çıktı: ciktilar/arac/oyun-<etiket>-<tür>-<dis|kabin>[-mobil].jpg
// Bilgisayarı yormadan: node araclar/uzak.mjs "npm i --no-save playwright-core >/dev/null && PLAYWRIGHT=playwright-core TARAYICI=chrome node araclar/arac-oyun-dene.mjs o1 station" --dal <dal>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8271), CIK = path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(CIK, { recursive: true });
const mobil = process.argv.includes('--mobil'), [ET = 'o', turler = 'sedan'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici; const adim = (iyi, ad) => { if (!iyi) hata++; console.log(iyi ? '  tamam' : '  HATA ', ad); };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const s = await (await tarayici.newContext({ viewport: mobil ? { width: 844, height: 390 } : { width: 960, height: 540 } })).newPage(); s.setDefaultTimeout(600000);
  s.on('pageerror', (e) => { hata++; console.log('sayfa hatası', e.message, (e.stack ?? '').split('\n')[1] ?? ''); });
  s.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/favicon|404/.test(t)) || (m.type() === 'warning' && /shader|program/i.test(t) && !/KHR_parallel/.test(t))) { hata++; console.log(m.type(), t.slice(0, 500)); } });
  const t0 = Date.now(); await s.goto(`http://localhost:${PORT}/?saat=11&hava=acik&mevsim=yaz&hayatsiz&ao=0${mobil ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '')); await s.evaluate(() => document.getElementById('menuBasla')?.click()); await bekle(1500);
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true, timeout: 20000 }).catch(() => {});
  console.log('açıldı', ((Date.now() - t0) / 1000).toFixed(0), 'sn');
  const kare = (n) => s.evaluate((n) => new Promise((c) => { let k = 0; const f = () => (++k >= n ? c() : requestAnimationFrame(f)); f(); }), n);
  const D = () => s.evaluate(() => { const u = window.__surus; return { x: u.x, z: u.z, yon: u.yon, hiz: u.hiz, kip: window.__oyun.kip, tur: window.__araba?.tur ?? window.__araba?.model?.tur }; });
  const tut = async (tus, kosul, n) => { for (const t of [].concat(tus)) await s.keyboard.down(t); const k = await s.evaluate(([q, n]) => new Promise((c) => { const f = new Function('u', 'return ' + q); let k = 0; const d = () => { if (f(window.__surus)) return c(k); if (++k >= n) return c(-1); requestAnimationFrame(d); }; d(); }), [kosul, n]); for (const t of [].concat(tus)) await s.keyboard.up(t); return k; };
  const cek = async (ad) => { await kare(2); fs.writeFileSync(path.join(CIK, `oyun-${ET}-${ad}${mobil ? '-mobil' : ''}.jpg`), await s.screenshot({ type: 'jpeg', quality: 88 })); };
  for (const tur of turler.split(',')) {
    await s.evaluate((t) => window.__garaj.aracUygula(t), tur); await kare(20); const a = await D(); console.log(`== ${tur}`, JSON.stringify(a));
    const k = await tut('KeyW', 'u.hiz > 6', 160), b = await D(); adim(k >= 0, `hızlandı: ${(b.hiz * 3.6).toFixed(0)} km/sa, ${k} karede, ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)} m`);
    await tut(['KeyW', 'KeyA'], 'false', 10); const c = await D(); adim(Math.abs(c.yon - b.yon) > 0.005, `döndü: ${((c.yon - b.yon) * 57.3).toFixed(1)}°`); await cek(`${tur}-dis`);
    for (let i = 0; i < 6 && (await s.evaluate(() => window.__kameraAd())) !== 'Kabin'; i++) { await s.keyboard.press('KeyC'); await kare(3); } adim((await s.evaluate(() => window.__kameraAd())) === 'Kabin', 'kabin kamerası'); await kare(30); await cek(`${tur}-kabin`);
    const f = await tut('Space', 'Math.abs(u.hiz) < 0.5', 160); adim(f >= 0, `durdu: ${f} karede`);
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
