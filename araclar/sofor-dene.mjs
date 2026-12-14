// Köy şoförlüğü denemesi (bu bilgisayardaki Edge): duraktan minibüse bin → sefer seç → yolcular biner → minibüsle sür →
// her hedefe ışınlan, dur → yolcu iner, para artar → dönüşte el sallayanları al → durağa dön → özet.
// Ekran görüntüleri ciktilar/sofor/. Kullanım: node araclar/sofor-dene.mjs [ek sorgu, ör. "mobil"]
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8094, EK = process.argv[2] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'sofor'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let tarayici, hataSay = 0;
const kontrol = (ad, kosul, ek = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(34)} ${ek}`); if (!kosul) hataSay++; };
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const hatalar = [];
  s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
  await s.goto(`http://localhost:${PORT}/?saat=12&${EK}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await bt.count()) await bt.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter'));
  await bekle(800);
  kontrol('köy verisi', await s.evaluate(() => window.__oyun.koyYukle()));
  kontrol('şoförlük kuruldu', await s.evaluate(() => !!window.__sofor), await s.evaluate(() => JSON.stringify(window.__sofor?.anaDurak.park ?? null)));
  const durum = () => s.evaluate(() => window.__sofor.durum());
  const o = () => s.evaluate(() => ({ kip: window.__oyun.kip, hiz: Math.round(window.__oyun.hiz), para: window.__oyun.para, x: window.__oyun.x, z: window.__oyun.z, olcum: document.getElementById('olcum')?.textContent }));

  // 1) durakta minibüse bin
  await s.evaluate(() => window.__sofor.minibuseBin()); await bekle(2000);
  kontrol('minibüs kipi', (await o()).kip === 'minibus', JSON.stringify(await o()));
  // 2) teklifler (yol ağı + köy evleri)
  let t0 = Date.now(), d = null;
  for (let i = 0; i < 60; i++) { d = await durum(); if (d.teklifler) break; await bekle(500); }
  kontrol('sefer teklifleri', !!d.teklifler, `${((Date.now() - t0) / 1000).toFixed(1)} sn · ${JSON.stringify(d.teklifler)}`);
  await s.screenshot({ path: path.join(CIK, '1-durak-teklif.png') });
  const para0 = (await o()).para;
  await s.evaluate(() => window.__sofor.teklifSec(0)); await bekle(2500);
  await s.screenshot({ path: path.join(CIK, '2-binis.png') });
  for (let i = 0; i < 40; i++) { d = await durum(); if (d.asama === 'yolda') break; await bekle(500); }
  kontrol('yolcular bindi (yürüyerek)', d.asama === 'yolda', `araçta ${d.aracta}/${d.yolcu}`);
  if (d.asama !== 'yolda') { await s.evaluate(() => window.__sofor.binisAtla()); await bekle(300); d = await durum(); }
  // 3) minibüsle sür
  await s.keyboard.down('KeyW'); await bekle(3500); const sur = await o(); await s.keyboard.up('KeyW');
  kontrol('minibüs sürülüyor', sur.hiz > 15, `${sur.hiz} km/sa · ${sur.olcum}`);
  await s.screenshot({ path: path.join(CIK, '3-surus.png') });
  await s.keyboard.down('KeyS'); await bekle(2500); await s.keyboard.up('KeyS');
  // 4) hedeflere ışınlan, dur: yolcular iner, köylüler biner, durağa dön
  let adim = 0, gorsel = 0;
  for (; adim < 16; adim++) {
    d = await durum(); if (!d.asama) break;
    const once = d.kalan;
    await s.evaluate(() => window.__sofor.hedefeIsinla());
    let gecti = false;
    for (let i = 0; i < 24; i++) { await bekle(500); const d2 = await durum(); if (!d2.asama || d2.kalan < once || d2.hedef !== d.hedef) { gecti = true; break; } }
    for (let i = 0; i < 30; i++) { const d4 = await durum(); if (!d4.asama || !d4.yuruyen) break; await bekle(500); } // binen/inen yürüyüşü bitsin
    const d3 = await durum();
    console.log(`   hedef ${adim + 1}: ${d.hedef} → ${gecti ? 'tamam' : 'bekliyor'} · araçta ${d3.aracta} · kazanç ${d3.kazanc} · memnuniyet ${Math.round(d3.memnuniyet ?? 100)}`);
    if (gorsel < 2) { await bekle(1200); await s.screenshot({ path: path.join(CIK, `4-hedef-${++gorsel}.png`) }); }
    if (!gecti) { hataSay++; break; }
  }
  await bekle(1500);
  d = await durum(); const para1 = (await o()).para;
  kontrol('sefer bitti, özet', !d.asama && !!d.ozet, JSON.stringify(d.ozet));
  kontrol('para arttı', para1 > para0, `${para0} → ${para1}`);
  await s.screenshot({ path: path.join(CIK, '5-ozet.png') });
  // 5) kabin kamerası ve minibüsten in
  for (let i = 0; i < 3; i++) { await s.keyboard.press('KeyC'); await bekle(250); } await bekle(600); // Yakın → Geniş → Yüksek → Kabin
  await s.screenshot({ path: path.join(CIK, '6-kabin.png') });
  await s.keyboard.press('KeyC'); await bekle(300);
  await s.keyboard.press('KeyF'); await bekle(800);
  kontrol('minibüsten in', (await o()).kip === 'yaya');
  console.log('çizim:', await s.evaluate(() => window.__cizimRaporu?.()));
  for (const h of hatalar) console.log('   ', h);
  kontrol('sayfa hatası yok', !hatalar.length, `${hatalar.length}`);
  console.log(hataSay ? `TOPLAM: ${hataSay} hata` : 'TOPLAM: hata yok');
} finally { await tarayici?.close(); sunucu.kill(); }
