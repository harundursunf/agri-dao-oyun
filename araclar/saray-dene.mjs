// İshak Paşa Sarayı ve çevresi (ornek/saray.js, saray-cevre.js): kullanıcının fotoğraflarıyla aynı açılardan görüntüler.
// Kullanım: node araclar/saray-dene.mjs [etiket] [saat] [açılar virgüllü]   → ciktilar/saray/<etiket>-<açı>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8261), ETIKET = process.argv[2] ?? 'ilk', SAAT = process.argv[3] ?? '16';
// serbest açı: "ad:kx,ky,kz>bx,by,bz" (dünya x, KOT'a göre yükseklik, z)
const SEC = process.argv[4]?.split(/,(?=[a-z][\w-]*(?::|,|$))/) ?? null, OZEL = (SEC ?? []).map((q) => q.match(/^([\w-]+):(.+)>(.+)$/)).filter(Boolean).map((m) => [m[1], ...m[2].split(',').map(Number), ...m[3].split(',').map(Number)]);
const CIK = path.join(KOK, 'ciktilar', 'saray'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

// [ad, kamera x, kamera yüksekliği (zemin üstü m), kamera z, bakış x, bakış y (avlu kotuna göre), bakış z]
const ACILAR = [
  ['kuzeybati', -120, 55, -95, 5, 4, 8],     // fotoğraf 3: kuzeybatıdan drone, arkada zikzak yol
  ['kuzeydogu', 150, 18, -120, -10, 8, 0],   // fotoğraf 2: kuzeydoğu sırtından, taçkapı solda
  ['dogu-ust', 190, 95, 70, 0, 0, 0],        // fotoğraf 4: doğudan yüksek, meydan ve kaya önde
  ['meydan', 125, 30, 55, 20, 6, 8],         // fotoğraf 5: meydanın üstünden taçkapıya
  ['kafe', 112, 1.6, 140, 0, 10, 0],         // fotoğraf 6–7: kafe terasından saraya
  ['yol', 40, 1.6, 200, 70, 0, 100],         // zikzak yolda, kafeye çıkış
  ['avlu', 45, 1.7, 22, -10, 6, -5],         // 1. avlu içinden ikinci kapıya
  ['guney', -20, 40, 170, 0, 8, 0],          // güneyden genel
  // çevre (saray-cevre.js) yakın açıları: yalnız adıyla istenince çekilir
  ['c-teras', 122.7, 1.65, 146.3, 102.4, 22.4, 142.6, 1],   // kafe terasında, köşkün önünden saraya doğru
  ['c-teras2', 101.5, 1.65, 143.3, 120, 23.2, 147.7, 1],    // terasın batı ucundan köşke
  ['c-asagi', 92, 1.7, 118, 108.2, 18, 141.2, 1],           // kafenin altındaki yamaçtan yukarı
  ['c-ada', 112, 1.7, 63, 74, 1.5, 42, 1],                  // meydanda kaya adasının yanında
  ['c-otopark', 120, 1.7, 66, 55, 0.5, 82, 1],              // güney istinat duvarı ve park yerleri
  ['c-zikzak', 10, 45, 260, 95, 8, 150, 1],                 // zikzak yollar, istinat duvarları
  ['c-tasyol', 20, 1.7, 104, 58, 1, 72, 1],                 // saraya çıkan taş yol, fenerler
  ['c-muze', 186, 1.7, 79, 184, 4, 95, 1],                  // Müze Cafe ve üst otopark
];

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({ viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } });
  await s.goto(`http://localhost:${PORT}/?saat=${SAAT}&hava=acik&mevsim=yaz&hayatsiz&intro=0`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  await s.evaluate(() => window.__oyun.testGit(60, 70, 'yaya', 0));
  await bekle(5000);
  const yAvlu = await s.evaluate(() => window.__sahne.getObjectByName('saray')?.position.y ?? window.__zemin.y(0, 0));
  console.log('avlu kotu', yAvlu.toFixed(1)); await s.waitForFunction(() => window.__sahne.getObjectByName('saray_turbe'), null, { timeout: 30000 }).catch(() => console.log('kale kurulmadı'));
  if (process.env.JS) console.log(JSON.stringify(await s.evaluate(process.env.JS)));
  for (const [ad, x, y, z, bx, by, bz] of OZEL) { await s.evaluate(([x, y, z, bx, by, bz]) => { const dx = bx - x, dy = by - y, dz = bz - z; window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / Math.hypot(dx, dy, dz))); }, [x, y + yAvlu, z, bx, by + yAvlu, bz]); await bekle(1800); await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) }); console.log(ad, await s.evaluate(() => document.getElementById('olcum')?.textContent)); }
  for (const [ad, x, h, z, bx, by, bz, yalnizAdla] of ACILAR) {
    if (SEC ? !SEC.includes(ad) : yalnizAdla) continue;
    const y = await s.evaluate(([x, z]) => (window.__zemin.yuzeyY?.(x, z) ?? window.__zemin.y(x, z)), [x, z]) + h;
    const hy = yAvlu + by;
    await s.evaluate(([x, y, z, hx, hy, hz]) => {
      const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1;
      window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L));
    }, [x, y, z, bx, hy, bz]);
    await bekle(2200);
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
    console.log(ad, 'kamera y', y.toFixed(1));
  }
  console.log('saray çevresi ağları:', await s.evaluate(() => {
    const say = (ad) => { let n = 0, t = 0; window.__sahne.getObjectByName(ad)?.traverseVisible((o) => { if (o.isMesh) { n++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count ?? 1); } }); return `${ad}: ${n} çizim, ${Math.round(t)} üçgen`; };
    return ['saray', 'saray_cevre', 'yerler'].map(say).join(' · ');
  }));
  await baglam.close(); await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
