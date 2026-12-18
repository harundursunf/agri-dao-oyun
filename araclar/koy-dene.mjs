// Ayrıntılı köy denemesi: köyde belirli kameralardan oyun görüntüleri (bu bilgisayardaki Edge).
// Kullanım: node araclar/koy-dene.mjs <etiket> <x> <z> <çekim> [<çekim> ...] [--saat 11] [--once]
//   çekim: ad:x,y,z>hx,hy,hz   (y ve hy zemine göre metre)   ya da   ad:kus:x,z,yükseklik  (tam tepeden, kuzey yukarı)
//   --once: ?ayrinti=0 ile (ayrıntı dosyası kapalı, eski Microsoft tabanları)
// Çıktı: ciktilar/koy-dene/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8263);
const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const duz = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--') && arg[i - 1] !== '--once'));
const [ETIKET, XS, ZS, ...CEKIM] = duz;
const SAAT = deger('--saat') ?? '11', ONCE = arg.includes('--once');
const CIK = path.join(KOK, 'ciktilar/koy-dene'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } if (m.type() === 'warning' && /köy/.test(t)) console.log('uyarı', t.slice(0, 240)); });
  await s.goto(`http://localhost:${PORT}/?saat=${SAAT}&hava=acik&mevsim=yaz&hayatsiz${ONCE ? '&ayrinti=0' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [+XS, +ZS]);
  await s.evaluate(() => window.__oyun.koyYukle?.()); await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [+XS, +ZS]);
  await s.waitForFunction(() => window.__oyun?.koySayac?.()?.koy > 0, null, { timeout: 120000 }).catch(() => console.log('köy kurulmadı mı?'));
  await bekle(5000);
  const zh = (x, z) => s.evaluate(([x, z]) => window.__zemin.y(x, z), [x, z]);
  for (const c of CEKIM) {
    const [ad, ...geri] = c.split(':');
    let K, H;
    if (geri[0] === 'kus') { const [x, z, h] = geri[1].split(',').map(Number); const y = (await zh(x, z)) + h; K = [x, y, z + 0.01]; H = [x, y - 100, z]; }
    else {
      const [k, h] = geri.join(':').split('>'), [x, y, z] = k.split(',').map(Number), [hx, hy, hz] = h.split(',').map(Number);
      K = [x, (await zh(x, z)) + y, z]; H = [hx, (await zh(hx, hz)) + hy, hz];
    }
    await s.evaluate(([x, y, z, hx, hy, hz]) => {
      const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1;
      window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(Math.max(-0.9999, Math.min(0.9999, dy / L))));
    }, [...K, ...H]);
    await bekle(2500);
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
    console.log('→', `${ETIKET}-${ad}.png`);
  }
  await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
