// node araclar/cadde-goruntu.mjs <etiket> <kare> [kare …] — refüjlü caddeden (veri/mahalle/*.json "caddeler") sürüş gözüyle görüntü.
//   kare = <yön: d|b><metre>[:<yükseklik>[:<bakış açısı, + sağa °>]] → d120: refüj başından 120 m'de, doğuya giden kolda, 1,6 m yükseklikte
//   ya da u<x>,<z>,<y>,<hx>,<hz>: dünya noktasından bakış; c<u>,<v>,<y>,<hu>,<hv>: aynısı Çiftepınar ölçü ağında (araclar/ciftepinar-yaz.mjs).
//   Ortam: MEVSIM=yaz|kis…, SAAT=11, EK="mahalle=0&mobil", PORT; GIT=1: u karesinde oyuncu da oraya gider; CIKAR=<mahalle>: o mahalle yokmuş gibi (önce/sonra kıyası).
// Çıktı: ciktilar/mahalle/cadde/<etiket>-<kare>.jpg ve çizim sayısı/üçgen. Gerçek video kareleriyle yan yana bakmak için.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8253), [ETIKET, ...KARE] = process.argv.slice(2);
if (!KARE.length) { console.error('kullanım: node araclar/cadde-goruntu.mjs <etiket> d120 b300 …'); process.exit(1); }
const c = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle/agri-caddesi.json'), 'utf8')).caddeler[0], E = c.eksen;
const nokta = (m) => { let t = 0; for (let i = 2; i < E.length; i += 2) { const dx = E[i] - E[i - 2], dz = E[i + 1] - E[i - 1], L = Math.hypot(dx, dz); if (t + L >= m || i === E.length - 2) return { x: E[i - 2] + (dx * (m - t)) / L, z: E[i - 1] + (dz * (m - t)) / L, tx: dx / L, tz: dz / L }; t += L; } };
const CIK = path.join(KOK, 'ciktilar/mahalle/cadde'); fs.mkdirSync(CIK, { recursive: true });
const CIFTE = (u, v) => { const a = (37 * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a); return [-4000 + u * C - v * S, -2750 + u * S + v * C]; };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/favicon|404/.test(t)) || /cadde kurulamadı/.test(t)) { hata++; console.log('console', t.slice(0, 300)); } });
  if (process.env.CIKAR) await s.route(`**/mahalle/${process.env.CIKAR}.json`, (r) => r.fulfill({ status: 404 })); // önceki hâl: bu mahallenin dosyası yok sayılır
  const M = process.env.MEVSIM ?? 'yaz';
  await s.goto(`http://localhost:${PORT}/?saat=${process.env.SAAT ?? 11}&hava=${M === 'kis' ? 'kar' : 'acik'}&mevsim=${M}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1200); let ilk = true;
  for (const k of KARE) {
    let x, z, y, hx, hz, hy = null;
    if (k[0] === 'u') [x, z, y, hx, hz] = k.slice(1).split(',').map(Number);
    else if (k[0] === 'c') { const [u, v, h, hu, hv] = k.slice(1).split(',').map(Number); [x, z] = CIFTE(u, v); [hx, hz] = CIFTE(hu, hv); y = h; }
    else {
      const [m, yuk = '1.6', aci = '0'] = k.slice(1).split(':'), P = nokta(+m), yon = k[0] === 'd' ? 1 : -1, tx = P.tx * yon, tz = P.tz * yon, d = c.refuj / 2 + 2.1, t = (aci * Math.PI) / 180;
      x = P.x - tz * d; z = P.z + tx * d; y = +yuk; const bx = tx * Math.cos(t) - tz * Math.sin(t), bz = tz * Math.cos(t) + tx * Math.sin(t); hx = x + bx * 40; hz = z + bz * 40; hy = y > 4 ? 0 : y + 1.6;
    }
    if (ilk || k[0] === 'u' || k[0] === 'c') { const N = k[0] === 'c' ? { x: hx * 0.5 + x * 0.5, z: hz * 0.5 + z * 0.5 } : process.env.GIT && k[0] === 'u' ? { x, z } : nokta(k[0] === 'u' ? 420 : +k.slice(1).split(':')[0]); await s.evaluate(([a, b]) => window.__oyun.testGit(a, b, 'yaya', 0), [N.x, N.z]); await bekle(ilk ? 4500 : 1500); ilk = false; }
    await s.evaluate(([x, y, z, hx, hy, hz]) => { const Z = window.__zemin, y0 = (Z.yuzeyY ?? Z.y)(x, z) + y, hY = Z.y(hx, hz) + 0.5 + (hy ?? 2), dx = hx - x, dy = hY - y0, dz = hz - z, L = Math.hypot(dx, dy, dz); window.__oyun.fotoKamera(x, y0, z, Math.atan2(dx, dz), Math.asin(dy / L)); }, [x, y, z, hx, hy, hz]);
    if (process.env.YAYA) { await s.waitForFunction(() => window.__yayalar?.grup.children[0]?.children.length, null, { timeout: 60000 }).catch(() => {}); await s.evaluate(() => window.__yayalar?.sinirla(1)); } // YAYA=1: yayalar yüklensin, sayısı kısılmasın
    await bekle(process.env.YAYA ? 3500 : 1600);
    const ad = `${ETIKET}-${k.replace(/[^\w.-]+/g, '_')}.jpg`; await s.screenshot({ path: path.join(CIK, ad), type: 'jpeg', quality: 84 });
    console.log(ad, (await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '')).slice(0, 120), await s.evaluate(() => `yaya ${window.__yayalar?.yayalar.filter((w) => !w.gizli).length ?? 0}`));
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
