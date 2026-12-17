// Doğubayazıt AVM (ornek/avm.js): görüntüler, zemin ölçümü ve çarpışma denemesi (bu bilgisayardaki Edge).
// Kullanım: node araclar/avm-dene.mjs [etiket] [saat]   → ciktilar/avm/<etiket>-*.png
//   avm.js yoksa (ilk "önce" çekimi) aynı yerleşim sabitleri kullanılır.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8251), ETIKET = process.argv[2] ?? 'ilk', SAAT = process.argv[3] ?? '16';
const CIK = path.join(KOK, 'ciktilar', 'avm'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({ viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } });
  await s.goto(`http://localhost:${PORT}/?saat=${SAAT}&hava=acik&mevsim=yaz&hayatsiz`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(2500);
  await s.screenshot({ path: path.join(CIK, `${ETIKET}-baslangic.png`) }); // oyunun ilk görüntüsü (araba ve takip kamerası)
  console.log('başlangıç', JSON.stringify(await s.evaluate(() => ({ x: window.__oyun.x, z: window.__oyun.z, kip: window.__oyun.kip }))));

  // yerleşim: avm.js varsa ondan (T köşesi, u yol yönü, n içeri), yoksa aynı sabitler
  const A = await s.evaluate(async () => { try { const m = await import('/avm.js'); return { T: m.AVM.T, u: m.AVM.u, n: m.AVM.n, var: true }; } catch { return null; } })
    ?? { T: [-4020.6, -3013.6], u: [0.799, 0.601], n: [-0.601, 0.799], var: false };
  const yerel = (sx, tz) => [A.T[0] + A.u[0] * sx + A.n[0] * tz, A.T[1] + A.u[1] * sx + A.n[1] * tz];
  console.log('avm.js', A.var ? 'var' : 'yok', 'T', A.T.join(', '));

  const [gx, gz] = yerel(35, -14);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [gx, gz]);
  await bekle(4000);
  const zy = (x, z) => s.evaluate(([x, z]) => window.__zemin.yuzeyY(x, z), [x, z]);
  const zh = (x, z) => s.evaluate(([x, z]) => window.__zemin.y(x, z), [x, z]);
  // zemin: köşeler ve ön çizgi boyunca (yol yüzeyi dahil yuzeyY, çıplak arazi y)
  const olc = [];
  for (const [sx, tz] of [[0, 0], [70, 0], [70, 14], [52, 14], [52, 34], [0, 34], [35, 0], [35, 17], [-6, -3], [76, -3]]) {
    const [x, z] = yerel(sx, tz);
    olc.push(`(${sx},${tz}) y=${(await zh(x, z)).toFixed(2)} yuzey=${(await zy(x, z)).toFixed(2)}`);
  }
  console.log('zemin:\n  ' + olc.join('\n  '));
  const y0 = await zh(...yerel(35, 0));

  async function foto(ad, [sx, ly, tz], [bs, by, bt]) { // yerel kamera ve bakış noktası, y ön orta zemine göre
    const [x, z] = yerel(sx, tz), [hx, hz] = yerel(bs, bt);
    const y = y0 + ly, hy = y0 + by;
    await s.evaluate(([x, y, z, hx, hy, hz]) => {
      const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1;
      window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L));
    }, [x, y, z, hx, hy, hz]);
    await bekle(1500);
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
  }
  // kameralar yol üstünde (yol ekseni t = -10, yarı genişlik 3,5 m)
  await foto('kose', [-22, 1.7, -9], [6, 9, 6]);           // fotoğraf 1: tabelalı köşe, sağda otopark yüzü, solda cadde yüzü
  await foto('cadde', [92, 1.7, -10], [30, 7, 0]);         // güneydoğudan yol boyunca ön yüz (kule solda)
  await foto('cadde-kb', [-40, 1.7, -10], [36, 7, 0]);     // kuzeybatıdan yol boyunca ön yüz
  await foto('kule', [92, 1.7, -16], [55, 18, 6]);         // güneydoğudan kule
  await foto('yan', [-34, 1.7, 18], [4, 8, 16]);           // otopark yüzü (LC Waikiki, Migros, Tekzen)
  await foto('ust', [35, 70, -70], [35, 0, 15]);           // yukarıdan genel
  await foto('uzak', [-60, 6, -10], [35, 14, 10]);         // caddeden uzak

  if (A.var) {
    // çarpışma: binanın içi dizinde, ön kaldırım serbest
    const ic = async (sx, tz) => { const [x, z] = yerel(sx, tz); return s.evaluate(([x, z]) => window.__surus?.dizin?.icinde(x, z) ?? null, [x, z]); };
    console.log('dizin: ön orta içi', await ic(35, 5), '· kule içi', await ic(60, 7), '· arka', await ic(20, 30), '· kaldırım', await ic(35, -2), '· otopark', await ic(-5, 10));
    console.log('avm ağları:', await s.evaluate(() => { let n = 0, t = 0; window.__sahne.getObjectByName('avm')?.traverseVisible((o) => { if (o.isMesh) { n++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return `${n} çizim, ${Math.round(t)} üçgen`; }));
  }
  await baglam.close(); await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
