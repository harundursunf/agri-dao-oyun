// Patnos'u oyunda açıp adı verilen yerlerden görüntü alır (GitHub sunucusunda, ekran kartsız): node araclar/patnos-uzak-bak.mjs <etiket> <pc|tel> <yer …>
//   Ortam: SAAT=11 MEVSIM=yaz HAVA=acik EK="yeni=1" BEKLE=9000. Çıktı: ciktilar/ilce-oyun/patnos/<etiket>-<yer>.jpg
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const [etiket, kip, ...Y] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = 8300 + (process.pid % 600), CIK = path.join(KOK, 'ciktilar/ilce-oyun/patnos'), mobil = kip === 'tel', bekle = (ms) => new Promise((r) => setTimeout(r, ms)), sure = (b) => ((Date.now() - b) / 1000).toFixed(0);
const YER = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar/patnos-yerler.json'), 'utf8')), { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core'); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'ignore', 'inherit'] }); let hata = 0, t;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const s = await (await t.newContext(mobil ? { viewport: { width: 873, height: 393 }, hasTouch: true, isMobile: true } : { viewport: { width: 1120, height: 630 } })).newPage(), gor = new Set(), yaz = (m) => { if (!gor.has(m)) { gor.add(m); hata++; console.log(m); } };
  s.on('pageerror', (e) => yaz('SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ').slice(0, 420)));
  s.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) yaz(`EKSİK DOSYA ${r.url().slice(0, 160)}`); });
  s.on('console', (m) => { const q = m.text(); if ((m.type() === 'error' && !/favicon|404/.test(q)) || /INVALID_|SHADER_ERROR|kurulamadı|hazırlanamadı|indirilemedi/.test(q)) yaz('KONSOL ' + q.slice(0, 300)); else if (/patnos|sokak |yol rengi/i.test(q)) console.log('·', q.slice(0, 200)); });
  const M = process.env.MEVSIM ?? 'yaz', b0 = Date.now(); await s.goto(`http://127.0.0.1:${PORT}/?${mobil ? 'mobil&' : ''}ilce=patnos&saat=${process.env.SAAT ?? 11}&hava=${process.env.HAVA ?? (M === 'kis' ? 'kar' : 'acik')}&mevsim=${M}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.body.innerText), null, { timeout: 600000 });
  const h = await s.evaluate(() => document.body.innerText.match(/Hata:.*/)?.[0]); if (h) throw new Error('oyun açılmadı: ' + h);
  await s.waitForFunction(() => { if (document.documentElement.classList.contains('menu-acik')) document.getElementById('menuBasla')?.click(); return !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }).catch(() => yaz('menü kapanmadı'));
  console.log('açıldı', sure(b0), 'sn'); await s.addStyleTag({ content: 'body > :not(canvas):not(#durum) {opacity:0 !important}' });
  for (const ad of Y) {
    if (!YER[ad]) { yaz('bilinmeyen yer ' + ad); continue; } const [x, z, yon, y, egim] = YER[ad], a = (yon * Math.PI) / 180, b1 = Date.now();
    await s.evaluate(([x, z]) => window.__oyun.testGit(x, z), [x, z]); await s.waitForFunction(() => document.getElementById('durum')?.style.display === 'none', null, { timeout: 90000 }).catch(() => {});
    const cek = () => s.evaluate(([x, z, y, a, e]) => { const Z = window.__zemin; window.__oyun.fotoKamera(x, (Z.yuzeyY ?? Z.y)(x, z) + y, z, Math.atan2(Math.sin(a), -Math.cos(a)), (e * Math.PI) / 180); }, [x, z, y, a, egim]);
    await cek(); await bekle(+(process.env.BEKLE ?? 9000)); await cek(); await bekle(1500);
    await s.screenshot({ path: path.join(CIK, `${etiket}-${ad}.jpg`), type: 'jpeg', quality: 86, timeout: 180000 }); if (process.env.RAPOR) console.log(ad, 'rapor', (await s.evaluate(() => window.__cizimRaporu?.() ?? '')).slice(0, 700)); console.log(ad, sure(b1), 'sn', (await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '')).slice(0, 120));
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
