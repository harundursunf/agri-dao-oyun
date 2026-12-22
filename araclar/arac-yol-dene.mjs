// Araçların yolla ilişkisi oyunun içinde: kaldırıma çıkış ve iniş, toprak yolda toz, karda ve yağmurda sürüş, kir, ses, yük.
//   node araclar/arac-yol-dene.mjs <etiket> <sahne:tur,...>   sahneler: kaldirim, toprak, kar, yagmur (ıslak asfalt), camur (yağmurda toprak), fren
//   örnek: node araclar/arac-yol-dene.mjs y1 kaldirim:sedan toprak:suv     (kar ve yağmur ayrı çağrıda: hava açılışta seçilir)
// Çıktı: ciktilar/arac/yol-<etiket>-<sahne>-<tur>[-kabin].jpg ve sayılar.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8265), CIK = path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(CIK, { recursive: true });
const arg = process.argv.slice(2).filter((a) => !a.startsWith('--')), MOBIL = process.argv.includes('--mobil'), [etiket = 'y', ...isler] = arg, bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hava = isler.some((i) => i.startsWith('kar')) ? 'kar' : isler.some((i) => /^(yagmur|camur)/.test(i)) ? 'yagmur' : 'acik';
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici; const T0 = Date.now();
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const s = await (await tarayici.newContext({ viewport: MOBIL ? { width: 844, height: 390 } : { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('sayfa hatası', e.message, (e.stack ?? '').split('\n')[1] ?? ''); });
  s.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/favicon|404/.test(t)) || (m.type() === 'warning' && /shader|program|kir eklenemedi/i.test(t))) { hata++; console.log(m.type(), t.slice(0, 500)); } });
  await s.goto(`http://localhost:${PORT}/?saat=11&hayatsiz&hava=${hava}${hava !== 'kar' ? '&mevsim=yaz' : ''}${MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 200000 }); console.log(`açılış ${((Date.now() - T0) / 1000).toFixed(0)} sn, hava ${hava}`);
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await s.mouse.click(640, 300); await bekle(800);
  const kamera = async (ad) => { for (let i = 0; i < 6; i++) { if ((await s.evaluate(() => window.__kameraAd())) === ad) return; await s.keyboard.press('KeyC'); await bekle(200); } };
  const cek = (ad) => s.screenshot({ timeout: 90000, path: path.join(CIK, `yol-${etiket}-${ad}${MOBIL ? '-mobil' : ''}.jpg`), type: 'jpeg', quality: 90 });
  // sayfada: yer arama ve kare başına kayıt
  await s.evaluate(() => {
    const Z = window.__zemin, y = (x, z) => (Z.yuzeyY ? Z.yuzeyY(x, z) : Z.y(x, z)); let t0 = 987; const rs = () => { t0 = (t0 * 16807) % 2147483647; return t0 / 2147483647; };
    window.__bul = (tur, mx, mz, yaricap) => { const say = window.__say = {}; // tur: 'kenar' (kaldırım) ya da zemin türü (25 m düz gider)
      for (let i = 0; i < 60000; i++) {
        const a = rs() * 6.283, r = Math.sqrt(rs()) * yaricap, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, yon = rs() * 6.283, fx = Math.sin(yon), fz = Math.cos(yon);
        const zt = (u) => Z.zeminTuru?.(x + fx * u, z + fz * u) ?? 'asfalt', h = (u, w = 0) => y(x + fx * u + fz * w, z + fz * u - fx * w), bos = (u) => !window.__surus.dizin.icinde(x + fx * u, z + fz * u) && !Z.engelMi?.(x + fx * u, z + fz * u) && !Z.yayaMi?.(x + fx * u, z + fz * u);
        if (tur === 'kenar') {
          // asfalttan başla, düz ileride ilk basamağı ara
          if (zt(0) !== 'asfalt' || !bos(0)) continue; let u1 = 0, d = 0; for (let u = 0; u < 24; u += 0.25) { d = h(u + 0.25) - h(u); if (Math.abs(d) > 0.05) { u1 = u; break; } } say.kenar = (say.kenar ?? 0) + (u1 > 0 ? 1 : 0);
          if (u1 < 9 || d < 0.08 || d > 0.2) continue; say.basamak = (say.basamak ?? 0) + 1; let ok = true; for (let u = 0; u <= u1 + 7 && ok; u += 0.7) ok = bos(u); if (!ok) continue; say.bos = (say.bos ?? 0) + 1;
          for (const w of [-0.8, 0.8]) { const e = h(u1 + 0.9, w) - h(u1 - 0.7, w); ok = ok && e > 0.07 && e < 0.24; } if (!ok) continue;
          return [x + fx * (u1 - 9), z + fz * (u1 - 9), yon, d];
        }
        let ok = true; for (let u = 0; u <= 46 && ok; u += 2) ok = zt(u) === tur && bos(u) && Math.abs(h(u) - h(u + 2)) < 0.35; if (ok) return [x, z, yon];
      }
      return null;
    };
    window.__kayit = null; const K = window.__aracKip, es = K.yayli.guncelle;
    K.yayli.guncelle = (...a) => { const t = performance.now(), o = es(...a); if (window.__kayit) { const k = window.__kayit, u = a[1]; k.ms += performance.now() - t; k.n++; for (const e of o) { k[e.tur] = (k[e.tur] ?? 0) + 1; k.sid = Math.max(k.sid, e.siddet); } k.egim = Math.max(k.egim, Math.abs(u.egim)); k.yatis = Math.max(k.yatis, Math.abs(u.yatis)); k.pat = Math.max(k.pat, u.patinaj); k.hiz = Math.max(k.hiz, Math.abs(u.hiz * 3.6)); k.toz = Math.max(k.toz, window.__sahne.getObjectByName('kar_tozu')?.visible ? 1 : 0); } return o; };
    window.__basla = () => { window.__kayit = { ms: 0, n: 0, sid: 0, egim: 0, yatis: 0, pat: 0, hiz: 0, toz: 0 }; }; window.__bitir = () => { const k = window.__kayit; window.__kayit = null; const m = window.__araba.model; return { ...k, ms: +(k.ms / Math.max(1, k.n)).toFixed(3), kir: m.grup.userData.kir?.durum, ses: window.__aracKip.ses?.sayac, sesHazir: window.__aracKip.ses?.hazir, zemin: window.__surus.zeminTur, fps: document.getElementById('olcum')?.textContent?.slice(0, 60) }; };
  });
  for (const is of isler) {
    const [ad, tur = 'sedan'] = is.split(':');
    await s.evaluate((t) => window.__garaj.aracUygula(t), tur);
    const yer = await s.evaluate(async (ad) => {
      const u = window.__surus;
      if (ad !== 'kaldirim') { await window.__oyun.koyYukle?.(); const d = await (await fetch('/veri/koyler.json')).json(), k = d.koyler.find((q) => q.ad === 'Esnemez') ?? d.koyler[0]; window.__oyun.testGit(k.x, k.z, 'arac', 0); await new Promise((r) => setTimeout(r, 2500)); if (ad === 'fren' || ad === 'yagmur') return window.__bul('asfalt', window.__surus.x, window.__surus.z, 700); return window.__bul('toprak', k.x, k.z, 900) ?? window.__bul('stabilize', k.x, k.z, 1500); }
      return window.__bul('kenar', u.x, u.z, 700);
    }, ad);
    if (!yer) { hata++; console.log(`== ${ad} ${tur}: yer bulunamadı`, JSON.stringify(await s.evaluate(() => [window.__say, window.__surus.x, window.__surus.z]))); continue; }
    console.log(`== ${ad} ${tur} @${yer.slice(0, 2).map((v) => v.toFixed(0))}`); await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'arac', y), yer); await kamera('Yakın'); await bekle(1800);
    await s.evaluate(() => window.__basla()); await s.keyboard.down('KeyW');
    if (ad === 'kaldirim') { // yavaş çık, kenarda ve üstünde çek
      for (let i = 0; i < 90; i++) { await bekle(40); const [v, d] = await s.evaluate(([x, z, y]) => { const u = window.__surus; return [u.hiz, (u.x - x) * Math.sin(y) + (u.z - z) * Math.cos(y)]; }, yer); if (v > 5) { await s.keyboard.up('KeyW'); } if (d > 9.6) break; }
      await cek(`${ad}-${tur}`); await bekle(500); await s.keyboard.up('KeyW'); await s.keyboard.down('KeyS'); await bekle(2600); await s.keyboard.up('KeyS'); // geri in
    } else {
      await bekle(ad === 'fren' ? 3600 : 3000); if (ad !== 'fren') { await s.keyboard.down('KeyA'); await bekle(260); await s.keyboard.up('KeyA'); await cek(`${ad}-${tur}`); await bekle(300); await kamera('Kabin'); await bekle(350); await cek(`${ad}-${tur}-kabin`); await kamera('Yakın'); } await s.keyboard.up('KeyW');
      if (ad === 'fren') { await s.keyboard.down('Space'); await s.keyboard.down('KeyS'); await s.keyboard.down('KeyD'); await bekle(1100); await cek(`${ad}-${tur}`); for (const k of ['Space', 'KeyS', 'KeyD']) await s.keyboard.up(k); await bekle(500); await s.keyboard.down('KeyW'); await bekle(1500); await s.keyboard.up('KeyW'); }
    }
    console.log('  ', JSON.stringify(await s.evaluate(() => window.__bitir())));
    if (ad !== 'kaldirim') { await s.keyboard.down('KeyS'); await bekle(900); await s.keyboard.up('KeyS'); await cek(`${ad}-${tur}-iz`); }
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
