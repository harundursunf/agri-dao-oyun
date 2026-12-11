// Oyun kipinde kare hızı ölçümü (bu bilgisayardaki Edge, gerçek ekran kartı): sayfayı açar, W'ye basılı tutarak
// sürer, ekrandaki ölçüm satırını (#olcum) birkaç kez okur. Kullanım: node araclar/olcum.mjs [ek=parametreler] [saniye]
import { spawn } from 'node:child_process';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8091, EK = process.argv[2] ?? '', SURE = Number(process.argv[3] ?? 8);
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 200)); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const hatalar = [];
  sayfa.on('pageerror', (e) => hatalar.push(e.message));
  let t0 = Date.now();
  sayfa.on('console', (m) => { if (/süre|kapatıldı/.test(m.text())) console.log(`[sayfa +${((Date.now() - t0) / 1000).toFixed(1)} sn]`, m.text()); });
  t0 = Date.now();
  await sayfa.goto(`http://localhost:${PORT}/?${EK}`);
  await sayfa.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  console.log(`açılış ${((Date.now() - t0) / 1000).toFixed(1)} sn`);
  await sayfa.keyboard.down('KeyW');
  for (let i = 0; i < SURE; i++) {
    await new Promise((c) => setTimeout(c, 1000));
    console.log(await sayfa.evaluate(() => document.getElementById('olcum').textContent));
  }
  await sayfa.keyboard.up('KeyW');
  if (hatalar.length) console.log('sayfa hataları:', hatalar.slice(0, 5));
  await tarayici.close();
} finally { sunucu.kill(); }
