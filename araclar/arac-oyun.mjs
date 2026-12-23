// Araçlara oyunun içinde bakar: kabin ve dış görüntü, gösterge = gerçek hız, orta ekran = gerçek konum denetimi, yük (çizim, FPS).
//   node araclar/arac-oyun.mjs <etiket> [tur,tur,...] [--sahne=kabin,sol,dis,surus,el] [--yer=x,z,yön] [--mobil] [--hava=kar|yagmur|acik]
//   Ortam: PORT (8261), SAAT (11), MEVSIM (yaz). Çıktı: ciktilar/arac/oyun-<etiket>-<tur>-<sahne>.jpg
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8261), CIK = path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(CIK, { recursive: true });
const arg = process.argv.slice(2), B = Object.fromEntries(arg.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const [etiket = 'bak', turler = 'suv'] = arg.filter((a) => !a.startsWith('--')), SAHNE = String(B.sahne ?? 'kabin,dis,surus').split(',');
const YER = B.yer ? String(B.yer).split(',').map(Number) : null, M = process.env.MEVSIM ?? 'yaz', hava = B.hava ?? (M === 'kis' ? 'kar' : 'acik');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici; const T0 = Date.now();
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: B.mobil ? { width: 844, height: 390 } : { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('sayfa hatası', e.message, (e.stack ?? '').split('\n')[1] ?? ''); });
  s.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/favicon|404|AudioContext/.test(t)) || (m.type() === 'warning' && /shader|program|sampler|texture unit/i.test(t))) { hata++; console.log(m.type(), t.slice(0, 500)); } });
  await s.goto(`http://localhost:${PORT}/?saat=${process.env.SAAT ?? 11}&hava=${hava}&mevsim=${M}${B.mobil ? '&mobil' : ''}${process.env.EK ? '&' + process.env.EK : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 200000 }); console.log(`açılış ${((Date.now() - T0) / 1000).toFixed(0)} sn`);
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1200);
  const kamera = async (ad) => { for (let i = 0; i < 6; i++) { if ((await s.evaluate(() => window.__kameraAd())) === ad) return true; await s.keyboard.press('KeyC'); await bekle(220); } return false; };
  const cek = async (tur, ad) => { await s.screenshot({ timeout: 90000, path: path.join(CIK, `oyun-${etiket}-${tur}-${ad}${B.mobil ? '-mobil' : ''}.jpg`), type: 'jpeg', quality: 90 }); };
  for (const tur of turler.split(',')) {
    await s.evaluate(([t, yer]) => { window.__garaj.aracUygula(t); if (yer) window.__oyun.testGit(yer[0], yer[1], 'arac', yer[2] ?? 0); }, [tur, YER]);
    await bekle(1500); console.log(`== ${tur}`);
    if (SAHNE.includes('kabin') || SAHNE.includes('sol')) {
      if (!(await kamera('Kabin'))) { hata++; console.log('  kabin kamerasına geçilemedi'); }
      await bekle(2600); if (SAHNE.includes('kabin')) await cek(tur, 'kabin');
      if (SAHNE.includes('sol')) { await s.mouse.move(700, 300); await s.mouse.down(); await s.mouse.move(520, 300, { steps: 6 }); await cek(tur, 'sol'); await s.mouse.move(880, 300, { steps: 10 }); await cek(tur, 'sag'); await s.mouse.up(); }
      console.log('  kabin:', (await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '')).slice(0, 140));
    }
    if (B.sor) { await kamera('Kabin'); await bekle(800); console.log('  sor:', JSON.stringify(await s.evaluate(fs.readFileSync(String(B.sor), 'utf8')))); }
    if (SAHNE.includes('surus')) {
      await kamera('Kabin'); await s.keyboard.down('KeyW'); await bekle(3500); await s.keyboard.down('KeyA'); await bekle(450); await cek(tur, 'viraj');
      const v = await s.evaluate(() => { const e = window.__aracEkran?.(), u = window.__surus; return e && { ...e, gercek: Math.abs(u.hiz * 3.6), hud: Math.round(Math.abs(window.__oyun.hiz)), ax: u.x, az: u.z, simit: window.__araba.model?.direksiyon?.rotation.z ?? 0 }; }); await s.keyboard.up('KeyA'); await s.keyboard.up('KeyW');
      if (v) { const f = Math.abs(v.ekran - v.hud); console.log(`  gösterge ${v.ekran} km/sa, HUD ${v.hud} km/sa, sürüş ${v.gercek.toFixed(1)}; ekran konumu ${v.x.toFixed(0)},${v.z.toFixed(0)} araç ${v.ax.toFixed(0)},${v.az.toFixed(0)}; simit ${(v.simit * 57.3).toFixed(0)}°`); if (f > 2 || Math.hypot(v.x - v.ax, v.z - v.az) > 6) { hata++; console.log('  GÖSTERGE YANLIŞ'); } }
      await s.keyboard.down('Space'); await bekle(1500); await s.keyboard.up('Space');
    }
    if (SAHNE.includes('el')) { // kabinde direksiyonu sonuna dek çevirip bırakır: kare kare görüntü, elin kareler arası sıçraması, simit açısı
      await kamera('Kabin'); await bekle(800);
      await s.evaluate(() => { const tuval = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], P = document.createElement('canvas'), c = P.getContext('2d'), W = 480, H = 270; P.width = W * 4; P.height = H * 4; window.__elOlc = {}; const K = window.__elKayit = { P, n: 0, kare: 0, enSimit: 0, sicra: 0, hiz: 0, bitti: false, araya: 230 }; let son = -1e9, on = null, t1 = 0, f1 = 0; const v = {};
        const adim = (t) => { const g = window.__araba.model, f = g.direksiyon.rotation.z, e = window.__elOlc, dt = (t - t1) / 1000; K.kare++; K.enSimit = Math.max(K.enSimit, Math.abs(f)); if (t1 && dt > 0.004) K.hiz = Math.max(K.hiz, Math.abs(f - f1) / dt); t1 = t; f1 = f;
          for (const y of ['l', 'r']) if (e[y]) { const p = g.grup.worldToLocal(e[y].yer.clone()); if (v[y] && dt > 0) K.sicra = Math.max(K.sicra, p.distanceTo(v[y]) / Math.max(dt, 1 / 60)); v[y] = p; }
          if (t - son > K.araya && K.n < 16) { son = t; const x = (K.n % 4) * W, yy = Math.floor(K.n / 4) * H; c.drawImage(tuval, x, yy, W, H); c.fillStyle = '#000a'; c.fillRect(x, yy, 96, 22); c.fillStyle = '#fff'; c.font = '15px sans-serif'; c.fillText((f * 57.3).toFixed(0) + '°', x + 6, yy + 16); K.n++; } if (!K.bitti) requestAnimationFrame(adim); }; requestAnimationFrame(adim); });
      await s.keyboard.down('KeyW'); await bekle(500); await s.keyboard.down('KeyA'); await bekle(1500); await s.keyboard.up('KeyA'); await s.keyboard.up('KeyW'); await bekle(1100); await s.keyboard.down('KeyD'); await bekle(900); await s.keyboard.up('KeyD'); await bekle(900);
      const r = await s.evaluate(() => { const K = window.__elKayit; K.bitti = true; return { g: K.P.toDataURL('image/jpeg', 0.9), o: `${K.kare} kare, en büyük simit ${(K.enSimit * 57.3).toFixed(0)}°, en hızlı ${K.hiz.toFixed(1)} rad/sn, elin en hızlısı ${K.sicra.toFixed(1)} m/sn` }; });
      fs.writeFileSync(path.join(CIK, `oyun-${etiket}-${tur}-el${B.mobil ? '-mobil' : ''}.jpg`), Buffer.from(r.g.split(',')[1], 'base64')); console.log('  el:', r.o); await s.keyboard.down('Space'); await bekle(1200); await s.keyboard.up('Space');
    }
    if (SAHNE.includes('dis')) { await kamera('Yakın'); await bekle(1600); await cek(tur, 'dis'); console.log('  dış:', (await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '')).slice(0, 140)); }
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
