// İlçeyi oyunda açıp görüntü alır. node araclar/ilce-goruntu.mjs <ilçe> <etiket> <x,z,y,hx,hz[,hy]> …    x,z: durulan yer, y: yerden yükseklik, hx,hz: bakılan yer
//   Ortam: SAAT=11, MEVSIM=yaz, EK="mobil&…", BEKLE=1600, RAPOR=1 (grup başına çizim/üçgen). Çıktı: ciktilar/ilce-oyun/<ilçe>/<etiket>-<sıra>.jpg; açılış süresi, çizim/üçgen, bellek (çöp toplandıktan sonra), hatalar.
//   HAM=1: ornek/sunucu.mjs ile açar.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs';
const [ilce, etiket, ...K] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8261), CIK = path.join(KOK, 'ciktilar/ilce-oyun', ilce ?? ''); if (!etiket) { console.error('kullanım: node araclar/ilce-goruntu.mjs <ilçe> <etiket> x,z,y,hx,hz …'); process.exit(1); }
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
await siraAl(2); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, process.env.HAM ? [path.join(KOK, 'ornek/sunucu.mjs')] : [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] }); let hata = 0, t;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist', '--enable-precise-memory-info'] }); const mobil = /mobil/.test(process.env.EK ?? '');
  const s = await (await t.newContext({ viewport: mobil ? { width: 860, height: 400 } : process.env.UZAK ? { width: 1024, height: 576 } : { width: 1280, height: 720 } })).newPage(), gor = new Set();
  const yaz = (m) => { if (gor.has(m)) return; gor.add(m); hata++; console.log(m); };
  s.on('pageerror', (e) => yaz('SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ').slice(0, 420)));
  s.on('console', (m) => { const q = m.text(); if (m.type() === 'error' && !/favicon|404/.test(q)) yaz('KONSOL ' + q.slice(0, 300)); else if (/ilçe yapısı|zemin türü|pencere ön ayarı/.test(q)) yaz('YAPI ' + q.slice(0, 300)); else if (/kurulum süreleri|mahalle çizimi/.test(q)) console.log(q.slice(0, 420)); });
  const M = process.env.MEVSIM ?? 'yaz', b0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&saat=${process.env.SAAT ?? 11}&hava=${M === 'kis' ? 'kar' : 'acik'}&mevsim=${M}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.body.innerText), null, { timeout: process.env.UZAK ? 600000 : 150000 });
  if (await s.evaluate(() => /Hata:/.test(document.body.innerText))) throw new Error('oyun açılmadı: ' + (await s.evaluate(() => document.body.innerText.match(/Hata:.*/)?.[0])));
  console.log('açılış', ((Date.now() - b0) / 1000).toFixed(1), 'sn'); await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return b && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }).catch(() => yaz('menü kapanmadı')); await bekle(1500);
  const cdp = await s.context().newCDPSession(s), bellek = async () => { await cdp.send('HeapProfiler.collectGarbage'); return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576); }; console.log('açılıştan sonra JS (çöp toplanmış)', await bellek(), 'MB');
  for (const [i, k] of K.entries()) {
    const [x, z, y, hx, hz, hy] = k.split(',').map(Number);
    // KOY=1: köyler yalnız gerekince yüklenir; önce yükle, sonra bulunulan yerin köyünü kur
    if (process.env.KOY) console.log('köy listesi', await s.evaluate(async () => { await window.__oyun.koyYukle?.(); return window.__koyler?.liste?.length ?? 0; }));
    await s.evaluate(([a, b]) => window.__oyun.testGit?.(a, b), [x, z]).catch((e) => yaz('testGit ' + e.message.slice(0, 200)));
    if (process.env.KOY) await s.evaluate(([a, b]) => window.__koyler?.hazirla?.(a, b), [x, z]).catch((e) => yaz('köy kurulamadı ' + e.message.slice(0, 200)));
    await s.evaluate(([x, y, z, hx, hy, hz]) => { const Z = window.__zemin, y0 = (Z.yuzeyY ?? Z.y)(x, z) + y, hY = Z.y(hx, hz) + (hy ?? 2.5), dx = hx - x, dy = hY - y0, dz = hz - z; window.__oyun.fotoKamera(x, y0, z, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))); }, [x, y, z, hx, hy ?? null, hz]).catch((e) => yaz('kamera ' + e.message.slice(0, 200)));
    await bekle(+(process.env.BEKLE ?? (process.env.UZAK ? 9000 : 1600))); await s.screenshot({ path: path.join(CIK, `${etiket}-${i + 1}.jpg`), type: 'jpeg', quality: 84, timeout: 180000 });
    console.log(`${etiket}-${i + 1}.jpg`, (await s.evaluate(() => (document.getElementById('olcum')?.textContent ?? '') + ``)).slice(0, 160), '· JS', await bellek(), 'MB');
    if (process.env.RAPOR) console.log('   ', (await s.evaluate(() => window.__cizimRaporu?.() ?? '')).slice(0, 1800));
    if (process.env.RAPOR) console.log('    pencere tablosu (bina-cephe.js, dolarsa yeni yapı penceresiz kalır):', await s.evaluate(async () => { const { onDoku } = await import('./bina-cephe.js'), d = onDoku.image.data; let n = 0; for (let i = 8; i < d.length; i += 8) if (d[i]) n++; return `${n}/${d.length / 8 - 1}`; }).catch((e) => e.message.slice(0, 120)));
  }
  if (!process.env.HAM) console.log('bulunamayan dosyalar:', (await (await fetch(`http://localhost:${PORT}/api/eksik`)).text()).split('\n').join(' ').slice(0, 500));
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
