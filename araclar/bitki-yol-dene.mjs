// Yolun üstünde ot, geven, çiçek var mı: köy yollarına ve kasaba başlangıcına ışınlanır, çizilen bitki örneklerini tek tek sayar.
//   node araclar/bitki-yol-dene.mjs <ilçe> [köy sayısı=6]        Ortam: PORT, EK=mobil, FOTO=1 (ciktilar/bitki-yol/)
// "hemen": varınca, "biraz": 4 sn sonra yerinden kıpırdamadan, "yurudu": 30 m öteye gidince. Yalnız kaplamanın içindekiler sayılır (kenardan 0,15 m içeri).
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [ilce = 'dogubayazit', adet = '6'] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8299), CIK = path.join(KOK, 'ciktilar/bitki-yol'), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); let t, kod = 1;
const say = () => { // sayfada
  const Z = window.__zemin, K = window.__koyler, g = window.__sahne.getObjectByName('bitki'), S = {}, yer = []; let top = 0;
  const m = (M, i) => [M.array[i * 16 + 12], M.array[i * 16 + 14]];
  for (const c of g.children) { let n = 0; for (let i = 0; i < c.count; i++) { const [x, z] = m(c.instanceMatrix, i), r = K?.yolBul(x, z, 0.1), kasaba = !!Z.yolUstunde?.(x, z); if ((r && r.d < -0.15) || kasaba) { n++; if (yer.length < 6) yer.push(`${c.name.slice(7)} ${x.toFixed(1)},${z.toFixed(1)} ${kasaba ? 'kasaba yolu' : r.yol.yuzey + ' ' + r.d.toFixed(2)} yok=${!!Z.bitkiYok?.(x, z)}`); } } top += c.count; if (n) S[c.name.slice(7)] = n; }
  return { S, top, yer, koyVar: !!K };
};
try {
  await bekle(1200); t = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--mute-audio'] }); const s = await t.newPage({ viewport: { width: 1280, height: 720 } });
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&hikaye=0&fps=0&denemeparasiz${process.env.EK ? '&' + process.env.EK : ''}`, { timeout: 180000 }); await s.waitForFunction(() => window.__oyun?.testGit && window.__sahne?.getObjectByName('bitki'), null, { timeout: 240000 });
  const yaz = (ad, r) => { const n = Object.values(r.S).reduce((a, b) => a + b, 0); console.log(`${n ? 'YOLDA' : 'temiz'} ${ad.padEnd(34)} yolda ${n} / ${r.top} ${n ? JSON.stringify(r.S) + ' ' + r.yer.join(' | ') : ''}`); return n; };
  let kusur = 0; await bekle(1500); kusur += yaz('başlangıç hemen', await s.evaluate(say)); await s.waitForFunction(() => window.__koyler, null, { timeout: 120000 }); await bekle(4000); kusur += yaz('başlangıç, köyler yüklü', await s.evaluate(say));
  const L = await s.evaluate((n) => { const Y = window.__koyler.liste, a = Math.max(1, Math.floor(Y.length / n)); return Y.filter((_, i) => i % a === 0).slice(0, n).map((k) => { const p = k.durak(); return { ad: k.ad, x: p.x, z: p.z }; }); }, +adet);
  for (const k of L) {
    const r = await s.evaluate(async (k) => { const y = window.__yolAgi.enYakinYol(k.x, k.z, 80) ?? k; window.__oyun.testGit(y.x, y.z, 'arac', 0); return { x: y.x, z: y.z }; }, k); await bekle(1500); kusur += yaz(k.ad + ' hemen', await s.evaluate(say)); await bekle(4000); kusur += yaz(k.ad + ' biraz', await s.evaluate(say)); if (process.env.FOTO) await s.screenshot({ path: path.join(CIK, `${ilce}-${k.ad}.jpg`.replace(/\s/g, '_')), type: 'jpeg', quality: 80 });
    await s.evaluate((p) => { const N = window.__yolAgi.enYakinYol(p.x + 420, p.z + 260, 600) ?? { x: p.x + 420, z: p.z + 260 }; window.__oyun.testGit(N.x, N.z, 'arac', 0); }, r); await bekle(5000); kusur += yaz(k.ad + ' köy dışı', await s.evaluate(say)); if (process.env.FOTO) await s.screenshot({ path: path.join(CIK, `${ilce}-${k.ad}-dis.jpg`.replace(/\s/g, '_')), type: 'jpeg', quality: 80 });
  }
  console.log(`${ilce}: yolda toplam ${kusur}`); kod = 0;
} catch (h) { console.log('HATA', h.message.slice(0, 600)); } finally { await t?.close(); sunucu.kill(); process.exit(kod); }
