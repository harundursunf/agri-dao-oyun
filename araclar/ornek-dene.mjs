// Onay örnekleri (ornek/ornek-sahne.html): yol (yağmur/kuru) ve ev (gündüz/gece) görüntüleri → ciktilar/ornek/
// Kullanım: node araclar/ornek-dene.mjs [yol|ev|hepsi] [etiket]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.resolve(import.meta.dirname, '..'), PORT = 8190;
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'ornek'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tar;
const ISLER = {
  yol: [['yagmur', ['ana', 'alcak', 'yan']], ['kuru', ['ana', 'alcak']]],
  ev: [['gunduz', ['ana', 'yakin', 'cati']], ['gece', ['ana', 'yakin']]],
};
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const sahne of KIP === 'hepsi' ? ['yol', 'ev'] : [KIP]) for (const [hal, gorunusler] of ISLER[sahne]) for (const [en, boy] of [[1280, 720], ...(process.env.BUYUK ? [[1920, 1080]] : [])]) {
    const s = await tar.newPage({ viewport: { width: en, height: boy } });
    s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
    s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 300)); });
    const t0 = Date.now();
    await s.goto(`http://localhost:${PORT}/ornek-sahne.html?sahne=${sahne}&hal=${hal}&en=${en}&boy=${boy}${process.env.EK ? '&' + process.env.EK : ''}`); // EK: ek sayfa parametresi (ör. foto)
    await s.waitForFunction(() => window.__hazir, null, { timeout: 180000 });
    console.log(`${sahne}/${hal} kurulum ${((Date.now() - t0) / 1000).toFixed(1)} sn`);
    for (const g of gorunusler) {
      const info = await s.evaluate((g) => window.__ciz(g), g); await bekle(300);
      const ad = `${ETIKET ? ETIKET + '-' : ''}${sahne}-${hal}-${g}${en > 1280 ? '-buyuk' : ''}.png`;
      await s.screenshot({ path: path.join(CIK, ad) });
      console.log(`  ${ad}  çizim ${info.calls}  üçgen ${info.triangles}`);
    }
    await s.close();
  }
} finally { await tar?.close(); sunucu.kill(); }
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
