// İshak Paşa zindanı (ornek/zindan.js): avludaki kapı, içeri iniş, merdiven, koridor, hücreler, kiler; yürüme ve çıkış denemesi.
// Kullanım: node araclar/zindan-dene.mjs [etiket]   → ciktilar/zindan/<etiket>-*.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8269), ETIKET = process.argv[2] ?? 'ilk';
const CIK = path.join(KOK, 'ciktilar', 'zindan'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sv = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { hata++; console.log('console', m.text().slice(0, 240)); } });
  await s.goto(`http://localhost:${PORT}/?saat=11&hava=acik&mevsim=yaz&hayatsiz&intro=0`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  // avludaki zindan kapısı (saray yerel → dünya)
  const g = await s.evaluate(() => { const u = window.__sahne.getObjectByName('saray').userData, z = u.zindanGirisi; return { kapi: u.dunyaya(z.lx - 1.6, z.lz), bak: u.dunyaya(z.lx, z.lz), ya: u.yAvlu, v0: z.v0 }; });
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), g.kapi);
  await bekle(3000);
  const foto = async (ad, kam, bak) => {
    await s.evaluate(([x, y, z, hx, hy, hz]) => { const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1; window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L)); }, [...kam, ...bak]);
    await bekle(1800); await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
  };
  const dKapi = await s.evaluate(([x, z]) => window.__sahne.getObjectByName('saray').userData.dunyaya(x, z), [10, 38.25]);
  await foto('avlu-kapi', [dKapi[0], g.ya + g.v0 + 1.4, dKapi[1]], [g.bak[0], g.ya + g.v0 + 1.6, g.bak[1]]);
  await s.evaluate(() => window.__oyun.fotoModAyarla?.(false));
  await s.keyboard.press('KeyP').catch(() => {}); await bekle(400);
  await s.evaluate(() => window.__oyun.zindanGir());
  await bekle(2500);
  console.log('zindanda', await s.evaluate(() => window.__oyun.zindan), 'zemin', await s.evaluate(() => window.__oyun.zeminY));
  await s.screenshot({ path: path.join(CIK, `${ETIKET}-giris.png`) });
  const OX = -60000, OZ = 60000, ZY = -2400, W = (x, y, z) => [OX + x, ZY + y, OZ + z];
  await foto('merdiven', W(0, 5.9, -0.8), W(0, 1.5, 9));
  await foto('koridor', W(0.6, 1.6, 6.5), W(-0.3, 1.4, 28));
  await foto('hucre-ic', W(-2.4, 1.6, 9.0), W(-5.3, 1.2, 9.6));
  await foto('hucre-kapi', W(0.9, 1.6, 17.5), W(-2.2, 1.2, 19.25));
  await foto('kiler', W(0, 1.7, 30.4), W(0, 1.2, 37));
  // yürünebilirlik (zemin ve çarpışma)
  const olc = await s.evaluate(({ OX, OZ }) => {
    const zd = window.__oyun, c = (x, z) => [OX + x, OZ + z];
    const nok = { sahanlik: [0, -0.5], merdivenOrta: [0, 3.6], koridor: [0, 15], hucre1: [-3.5, 9.25], hucre3Kilitli: [-3.5, 19.25], kapi1: [-1.7, 9.25], duvar: [-1.7, 11.75], kiler: [2, 33], kilerDuvar: [4.3, 33] };
    const o = {}; for (const [ad, [x, z]] of Object.entries(nok)) { const [wx, wz] = c(x, z); o[ad] = window.__zindanTest?.(wx, wz) ?? null; } return o;
  }, { OX, OZ });
  console.log('alanlar', JSON.stringify(olc));
  await s.evaluate(() => window.__oyun.zindanCik());
  await bekle(1500);
  console.log('çıkış: zindanda', await s.evaluate(() => window.__oyun.zindan), 'kip', await s.evaluate(() => window.__oyun.kip));
  await b.close();
} catch (e) { hata++; console.log('HATA', e.message); } finally { sv.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
