// İlçede arabayla gaza basıp gerçek akıcılığı ölçer. Ekran kartı olan makinede koşulur (Colab: araclar/colab.py); GitHub'da kart yok, sayı anlamsız çıkar.
//   node araclar/ilce-akici.mjs <ilçe> <etiket> x,z,yön[,ad] …      her yerde 7 sn gaz: FPS, en uzun kare, en çok hız, gidilen metre, bir görüntü
//   Ortam: EK="mobil&fps=0" (telefon görünümü; gerçek telefon ölçümü değildir), SAAT=11, MEVSIM=yaz, ISIN_SN=25 (ölçümden önceki ısınma, sn), PORT
//   Gidilen metre çok azsa araba o yerde bir şeye dönük konuyordur. Çıktı: ciktilar/ilce-oyun/<ilçe>/<etiket>-<sıra>.jpg
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const [ilce, etiket, ...K] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8271); if (!K.length) { console.error('kullanım: node araclar/ilce-akici.mjs <ilçe> <etiket> x,z,yön[,ad] …'); process.exit(1); }
const CIK = path.join(KOK, 'ciktilar/ilce-oyun', ilce); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); let hata = 0, t;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--mute-audio'] });
  const s = await (await t.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), gor = new Set();
  const yaz = (m) => { if (!gor.has(m)) { gor.add(m); hata++; console.log(m); } };
  s.on('pageerror', (e) => yaz('SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ').slice(0, 400)));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|AudioContext/.test(m.text())) yaz('KONSOL ' + m.text().slice(0, 300)); });
  await s.addInitScript(() => { const k = (window.__kare = { d: [], son: 0 }); const f = (z) => { if (k.son) k.d.push(z - k.son); k.son = z; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const t0 = Date.now(); await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&saat=${process.env.SAAT ?? 11}&hava=acik&mevsim=${process.env.MEVSIM ?? 'yaz'}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.body.innerText), null, { timeout: 150000 });
  console.log('açılış', ((Date.now() - t0) / 1000).toFixed(1), 'sn');
  await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return b && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 60000, polling: 300 }).catch(() => yaz('menü kapanmadı'));
  await bekle(+(process.env.ISIN_SN ?? 25) * 1000);
  for (const [i, k] of K.entries()) {
    const [x, z, yon, ad = 'yer' + (i + 1)] = k.split(','); await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'arac', y), [+x, +z, +yon]); await bekle(4500);
    const a = await s.evaluate(() => { window.__kare.d = []; return [__oyun.x, __oyun.z]; }); await s.keyboard.down('KeyW'); let v = 0;
    for (let g = 0; g < 14; g++) { await bekle(500); v = Math.max(v, await s.evaluate(() => __oyun.hiz)); if (g === 7) await s.screenshot({ path: path.join(CIK, `${etiket}-${i + 1}.jpg`), type: 'jpeg', quality: 86 }); }
    const r = await s.evaluate(() => { const d = [...window.__kare.d].sort((a, b) => a - b), T = d.reduce((a, b) => a + b, 0); return { f: d.length * 1000 / T, p: d[Math.floor(d.length * .95)], u: d.at(-1), x: __oyun.x, z: __oyun.z, o: document.getElementById('olcum')?.textContent ?? '' }; }); await s.keyboard.up('KeyW');
    console.log(`${i + 1} ${ad.padEnd(12)} ${r.f.toFixed(1)} FPS · %95 kare ${r.p.toFixed(0)} ms · en uzun ${r.u.toFixed(0)} ms · en çok ${v.toFixed(0)} km/sa · ${Math.hypot(r.x - a[0], r.z - a[1]).toFixed(0)} m · ${r.o.replace(/^\s*\d+ FPS · /, '').slice(0, 60)}`);
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 300)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
