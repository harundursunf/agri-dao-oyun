// "Starbucks Doğubayazıt" çay ocağı (ornek/cay-ocagi.js): görüntüler ve etkileşim denemesi (bu bilgisayardaki Edge).
// Kullanım: node araclar/cay-ocagi-dene.mjs [etiket]   → ciktilar/cay-ocagi/<etiket>-*.png
//   TOHUM=1  → kasketli, bıyıklı yaşlı erkek için karakter tohumlarını listeler
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8247), ETIKET = process.argv[2] ?? 'ilk';
const CIK = path.join(KOK, 'ciktilar', 'cay-ocagi'); fs.mkdirSync(CIK, { recursive: true });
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
  await s.goto(`http://localhost:${PORT}/?saat=16&hava=acik&mevsim=yaz&hayatsiz`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(800);
  await s.evaluate(() => window.__oyun.koyYukle()); // ilçe yolları (Iğdır yolu) köylerle gelir

  if (process.env.TOHUM) {
    const l = await s.evaluate(async () => {
      const { karakterOlustur } = await import('/karakter.js');
      const r = [];
      for (let t = 40400; t < 40700 && r.length < 12; t++) {
        const k = karakterOlustur(t, { cinsiyet: 'erkek', yas: 'yasli', giyim: 'kasaba' });
        const o = k.ozellikler; if (o.kasketVar && o.biyikVar && !o.yelekMi && !o.salvarMi) r.push(t);
        k.grup.traverse((m) => m.geometry?.dispose?.());
      }
      return r;
    });
    console.log('tohumlar', l.join(','));
  }

  const C = await s.evaluate(async () => (await import('/cay-ocagi.js')).CAY_OCAGI);
  const yerel = (lx, lz) => [C.x + lx * Math.cos(C.yon) + lz * Math.sin(C.yon), C.z - lx * Math.sin(C.yon) + lz * Math.cos(C.yon)];
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [C.durak.x, C.durak.z]);
  await bekle(4000);
  const zy = (x, z) => s.evaluate(([x, z]) => window.__zemin.yuzeyY(x, z), [x, z]);
  const y0 = await zy(C.x, C.z);
  console.log('büfe', C.x.toFixed(1), C.z.toFixed(1), 'yön', C.yon.toFixed(3), 'zemin', y0.toFixed(1), 'etkileşim', await s.evaluate(() => window.__oyun.etkilesim));

  async function foto(ad, [lx, ly, lz], [bx, by, bz]) { // yerel (yapıya göre) kamera ve bakış noktası, y zemine göre
    const [x, z] = yerel(lx, lz), [hx, hz] = yerel(bx, bz);
    const y = y0 + ly, hy = y0 + by;
    await s.evaluate(([x, y, z, hx, hy, hz]) => {
      const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1;
      window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L));
    }, [x, y, z, hx, hy, hz]);
    await bekle(1200);
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
  }
  await foto('cephe', [0.4, 1.7, 11], [0.4, 1.7, 0]);
  await foto('fotograf', [0.3, 1.3, 26], [0.3, 6.5, 0]);
  await foto('uzak-yol', [-30, 3, 48], [0, 2, 0]);
  await foto('amca', [1.4, 1.5, 4.2], [2.4, 0.9, 1.0]);
  await foto('kapi', [-0.9, 1.6, 3.2], [-0.9, 1.2, -3]);
  await foto('arka', [6, 3, -16], [0, 1.5, -2]);

  // çarpışma: duvarın içi itilmeli, kapı boşluğu serbest; büfenin çizim ve üçgen sayısı
  const engel = async (lx, lz) => { const [x, z] = yerel(lx, lz); return s.evaluate(async ([x, y, z]) => { const r = (await import('/arac-engel.js')).aracEngelCoz(x, y, z, 0.32); return r.carpti; }, [x, y0, z]); };
  console.log('çarpışma: arka duvar', await engel(1, -4.3), '· sol ön duvar', await engel(-2.5, -0.1), '· kapı', await engel(-0.9, -0.1), '· içeride', await engel(0, -2));
  console.log('büfe ağları:', await s.evaluate(() => { let n = 0, t = 0; window.__sahne.getObjectByName('cay_ocagi')?.traverseVisible((o) => { if (o.isMesh) { n++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return `${n} çizim, ${Math.round(t)} üçgen`; }));

  // etkileşim: masanın yanında F
  const [ex, ez] = yerel(2.5, 2.6);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [ex, ez]);
  await bekle(1500);
  console.log('masada etkileşim:', JSON.stringify(await s.evaluate(() => window.__oyun.etkilesim)));
  await baglam.close(); await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
process.exit(hata ? 1 : 0);
