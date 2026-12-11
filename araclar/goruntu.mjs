// Üslup görüntüleri: her üslubu her açıdan başsız Chromium'da (yazılım WebGL) çeker, galeri sayfası yazar.
// GitHub'da çalışır: node araclar/uzak.mjs "npm run goruntu:kur && npm run goruntu"
// Ortam: STILLER=lowpoly,gercek  GORUSLER=saray,yol,sokak  GENISLIK=1600 YUKSEKLIK=900
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { STILLER, TUM_STILLER } from '../ornek/stiller/index.js';

const KOK = path.join(import.meta.dirname, '..'), CIKTI = path.join(KOK, 'ciktilar', 'stiller'), PORT = 8090;
const stiller = (process.env.STILLER ?? STILLER.map((s) => s.kod).join(',')).split(',');
const goruslar = (process.env.GORUSLER ?? 'saray,yol,sokak,carsi').split(',');
const W = Number(process.env.GENISLIK ?? 1280), H = Number(process.env.YUKSEKLIK ?? 720);
fs.mkdirSync(CIKTI, { recursive: true });

const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'inherit' });
for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 200)); }

// Sunucuda: playwright + yazılım WebGL. Bu bilgisayarda (YEREL=1): eski projenin playwright-core'u + kurulu Edge,
// gerçek ekran kartıyla; sayfalar tek tek açılır.
const YEREL = process.env.YEREL === '1';
const { chromium } = YEREL
  ? await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href)
  : await import('playwright');
const tarayici = await chromium.launch(YEREL
  ? { channel: 'msedge', args: ['--ignore-gpu-blocklist'] }
  : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const rapor = [];
let hataVar = false;
// Sunucu süreci ne olursa olsun kapanır (yoksa açık kalan çocuk süreç işi saatlerce asılı tutar)
const bitir = () => { try { sunucu.kill(); } catch {} };
process.on('exit', bitir);
try {
  for (const s of stiller) for (const g of goruslar) {
    const dosya = `${s}-${g}.png`, gunluk = [], t0 = Date.now();
    let tamam = true, bilgi = null, sayfa = null;
    try {
      sayfa = await tarayici.newPage({ viewport: { width: W, height: H } });
      sayfa.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') gunluk.push(`${m.type()}: ${m.text()}`); });
      sayfa.on('pageerror', (e) => gunluk.push(`pageerror: ${e.message}`));
      await sayfa.goto(`http://localhost:${PORT}/?foto&stil=${s}&gorus=${g}${process.env.EK ? "&" + process.env.EK : ""}`, { timeout: 60000 });
      try { await sayfa.waitForSelector('html[data-hazir]', { timeout: 300000 }); } catch { tamam = false; gunluk.push('zaman aşımı: sahne hazır olmadı'); }
      await sayfa.screenshot({ path: path.join(CIKTI, dosya), timeout: 180000 });
      bilgi = await sayfa.evaluate(() => window.__bilgi ?? null);
    } catch (h) { tamam = false; gunluk.push(`hata: ${h.message.split('\n')[0]}`); }
    const sure = ((Date.now() - t0) / 1000).toFixed(1);
    if (!tamam || gunluk.some((x) => x.startsWith('pageerror') || x.startsWith('error'))) hataVar = true;
    rapor.push({ stil: s, gorus: g, dosya, sure, bilgi, gunluk });
    console.log(`${tamam ? 'tamam' : 'HATA '} ${dosya} ${sure} sn ${bilgi ? `${bilgi.cizim} çizim, ${(bilgi.ucgen / 1e6).toFixed(2)} M üçgen` : ''}${gunluk.length ? '\n   ' + gunluk.slice(0, 8).join('\n   ') : ''}`);
    await sayfa?.close().catch(() => {});
  }
} finally {
  await tarayici.close().catch(() => {});
  bitir();
}

fs.writeFileSync(path.join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 1));
const GAD = { saray: 'Saray manzarası', yol: 'Saray yolu', sokak: 'Ana yol', carsi: 'Yaya çarşısı', mahalle: 'Mahalle sokağı', araba: 'Araba' };
const satirlar = stiller.map((s, i) => {
  const st = TUM_STILLER.find((x) => x.kod === s) ?? { ad: s, aciklama: '' };
  return `<section><h2><span>${i + 1}</span> ${st.ad}</h2><p>${st.aciklama}</p><div class="sira">${goruslar
    .map((g) => `<figure><a href="${s}-${g}.png"><img src="${s}-${g}.png" loading="lazy"></a><figcaption>${GAD[g] ?? g}</figcaption></figure>`).join('')}</div></section>`;
}).join('\n');
fs.writeFileSync(path.join(CIKTI, 'index.html'), `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Üslup seçimi · Doğubayazıt</title>
<style>body{margin:0;padding:24px;background:#efe6d2;color:#2b211a;font:15px/1.4 system-ui,sans-serif}h1{margin:0 0 4px}
section{margin:28px 0}h2{margin:0 0 2px;font-size:20px}h2 span{display:inline-block;background:#9b2d20;color:#fff;border-radius:4px;padding:0 9px;margin-right:6px}
p{margin:0 0 10px;opacity:.8}.sira{display:grid;grid-template-columns:repeat(${goruslar.length},1fr);gap:10px}figure{margin:0}
img{width:100%;display:block;border-radius:4px;border:2px solid #2b211a}figcaption{font-size:13px;opacity:.75;margin-top:3px}</style>
<h1>Üslup seçimi</h1><p>Aynı yer, aynı veri; yalnız çizim üslubu farklı. Hepsi kodla çiziliyor. Resme tıklayınca tam boy açılır.</p>
${satirlar}</html>`);
console.log(`galeri: ${path.join(CIKTI, 'index.html')}`);
process.exit(hataVar ? 1 : 0);
