// Mahalle çizimi denemesi (ornek/mahalle.js, ornek/veri/mahalle/*.json): parçanın çevresinden görüntüler (bu bilgisayardaki Edge).
// Kullanım: node araclar/mahalle-dene.mjs <mahalle> <parça-id> [etiket=sonra] [saat=11]
//   etiket "once" ise ?mahalle=0 ile (çizim kapalı, eski binalar) çeker. Çıktı: ciktilar/mahalle/<mahalle>/<etiket>-<parça>-*.png
// Kameralar parçanın yerel çerçevesinde (u, v metre; u sağ, v aşağı), yükseklik zemine göre.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8252);
const [MAH, PID, ETIKET = 'sonra', SAAT = '11'] = process.argv.slice(2);
if (!MAH || !PID) { console.error('kullanım: node araclar/mahalle-dene.mjs <mahalle> <parça-id> [etiket] [saat]'); process.exit(1); }
const parca = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle', MAH + '.json'), 'utf8')).parcalar.find((p) => p.id === PID);
if (!parca) { console.error('parça yok'); process.exit(1); }
const CIK = path.join(KOK, 'ciktilar/mahalle', MAH); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const a = (parca.aci * Math.PI) / 180, [cx, cz] = parca.merkez;
const dunya = (u, v) => [cx + u * Math.cos(a) - v * Math.sin(a), cz + u * Math.sin(a) + v * Math.cos(a)];
const [u0, v0, u1, v1] = parca.alan, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } if (/mahalle çizimi/.test(t)) console.log(t); });
  await s.goto(`http://localhost:${PORT}/?saat=${SAAT}&hava=acik&mevsim=yaz&hayatsiz${ETIKET === 'once' ? '&mahalle=0' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  const [gx, gz] = dunya(um, v0 - 6);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [gx, gz]);
  await bekle(4000);
  const zh = (x, z) => s.evaluate(([x, z]) => window.__zemin.y(x, z), [x, z]);
  const y0 = await zh(...dunya(um, vm));
  async function foto(ad, [ku, ky, kv], [bu, by, bv]) {
    const [x, z] = dunya(ku, kv), [hx, hz] = dunya(bu, bv), y = y0 + ky, hy = y0 + by;
    await s.evaluate(([x, y, z, hx, hy, hz]) => {
      const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1;
      window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L));
    }, [x, y, z, hx, hy, hz]);
    await bekle(1500);
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${PID}-${ad}.png`) });
  }
  const gen = u1 - u0, der = v1 - v0;
  await foto('ust', [um, Math.max(gen, der) * 0.9, vm + der * 0.55], [um, 0, vm]);              // yukarıdan, güneybatıdan
  await foto('kus', [u0 - gen * 0.25, 45, v1 + der * 0.45], [um, 0, vm]);                       // kuş bakışı köşeden
  await foto('on', [u0 - 4, 1.7, v0 - 5], [u1, 6, v0 + 4]);                                       // üst kenar boyunca (−v yanı)
  await foto('arka', [u1 + 4, 1.7, v1 + 4], [u0, 6, v1 - 4]);                                     // alt kenar boyunca (+v yanı)
  await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
