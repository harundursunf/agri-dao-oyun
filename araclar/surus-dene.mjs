// Sürüş denemesi (bu bilgisayardaki Edge): hızlanma 0-50 / 0-80, fren mesafesi, viraj, el freni dönüşü; gece görüntüleri
// (far, stop, sokak lambası), kabin kamerası (sedan, minibüs, 4x4). Kullanım: node araclar/surus-dene.mjs [olcum|gece|kabin|hepsi]
// Görüntüler ciktilar/surus/. Sayılar oyunun kendi sürüş benzetiminden (window.__surus).
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8091, NE = process.argv[2] ?? 'hepsi';
const CIK = path.join(KOK, 'ciktilar', 'surus'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let tar, hataSay = 0;

async function ac(sorgu = '') {
  const s = await tar.newPage({ viewport: { width: 1280, height: 720 } });
  const hatalar = [];
  s.on('pageerror', (e) => hatalar.push('pageerror: ' + e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push('console: ' + m.text().slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?${sorgu}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await b.count()) await b.click({ force: true }).catch(() => {});
  await bekle(900);
  await s.evaluate(() => window.__oyun.koyYukle());
  return { s, hatalar };
}
const durum = (s) => s.evaluate(() => { const u = window.__surus; return { x: u.x, z: u.z, yon: u.yon, hiz: u.hiz * 3.6, yanal: u.yanalHiz, vites: u.vites, rpm: Math.round(u.rpm) }; });
async function yolaKoy(s) { // Gürbulak'taki D100: düz, asfalt, uzun
  await s.evaluate(() => window.__oyun.koyGit('Gürbulak', 'arac'));
  await bekle(1200);
  return durum(s);
}

async function olcum() {
  const { s, hatalar } = await ac('saat=12');
  const r = {};
  // 1) hızlanma: W basılı, 50 ms'de bir örnek
  await yolaKoy(s);
  await s.keyboard.down('KeyW');
  const t0 = Date.now(); let t50 = null, t80 = null, vmax = 0, vitesler = new Set();
  while (Date.now() - t0 < 16000) {
    const d = await durum(s); vmax = Math.max(vmax, d.hiz); vitesler.add(d.vites);
    if (t50 === null && d.hiz >= 50) t50 = (Date.now() - t0) / 1000;
    if (t80 === null && d.hiz >= 80) t80 = (Date.now() - t0) / 1000;
    if (t80 !== null && Date.now() - t0 > t80 * 1000 + 600) break;
    await bekle(50);
  }
  await s.keyboard.up('KeyW');
  r.hizlanma = { t0_50: t50, t0_80: t80, vmax: Math.round(vmax), vitesler: [...vitesler].join(',') };
  // 2) fren: o hızdan S basılı, duruşa kadar mesafe
  const f0 = await durum(s), tf = Date.now();
  await s.keyboard.down('KeyS');
  let son = f0;
  while (Date.now() - tf < 8000) { son = await durum(s); if (son.hiz < 1) break; await bekle(30); }
  await s.keyboard.up('KeyS');
  r.fren = { baslangic: Math.round(f0.hiz), mesafe_m: Math.round(Math.hypot(son.x - f0.x, son.z - f0.z) * 10) / 10, sure_sn: (Date.now() - tf) / 1000 };
  await s.screenshot({ path: path.join(CIK, 'olcum-fren.png') });
  // 3) viraj: 50 km/sa'ya çık, D basılı 2,5 sn (yön değişimi, hız kaybı, en çok yanal kayma)
  await yolaKoy(s);
  await s.keyboard.down('KeyW');
  for (let i = 0; i < 200; i++) { const d = await durum(s); if (d.hiz >= 50) break; await bekle(40); }
  const v0 = await durum(s); await s.keyboard.down('KeyD');
  let yanalEn = 0; const tv = Date.now();
  while (Date.now() - tv < 2500) { const d = await durum(s); yanalEn = Math.max(yanalEn, Math.abs(d.yanal)); await bekle(40); }
  const v1 = await durum(s);
  await s.keyboard.up('KeyD'); await s.keyboard.up('KeyW');
  const dyon = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * 180 / Math.PI;
  r.viraj = { giris: Math.round(v0.hiz), cikis: Math.round(v1.hiz), donus_derece: Math.round(dyon(v0.yon, v1.yon)), yanal_en_ms: Math.round(yanalEn * 100) / 100 };
  // 4) el freni dönüşü: 45 km/sa, A + Boşluk 1,2 sn
  await yolaKoy(s);
  await s.keyboard.down('KeyW');
  for (let i = 0; i < 200; i++) { const d = await durum(s); if (d.hiz >= 45) break; await bekle(40); }
  await s.keyboard.up('KeyW');
  const e0 = await durum(s); await s.keyboard.down('KeyA'); await s.keyboard.down('Space');
  let yanalE = 0; const te = Date.now();
  while (Date.now() - te < 1200) { const d = await durum(s); yanalE = Math.max(yanalE, Math.abs(d.yanal)); await bekle(40); }
  const e1 = await durum(s);
  await s.keyboard.up('Space'); await s.keyboard.up('KeyA');
  await s.screenshot({ path: path.join(CIK, 'olcum-elfreni.png') });
  r.elFreni = { giris: Math.round(e0.hiz), cikis: Math.round(e1.hiz), donus_derece: Math.round(dyon(e0.yon, e1.yon)), yanal_en_ms: Math.round(yanalE * 100) / 100 };
  for (const [k, v] of Object.entries(r)) console.log(`${k.padEnd(10)} ${JSON.stringify(v)}`);
  if (hatalar.length) { hataSay += hatalar.length; console.log('HATA', hatalar.join(' | ')); }
  await s.close();
  return r;
}

async function gece() {
  const { s, hatalar } = await ac('saat=22');
  // kasabada bir cadde (çarşıya yakın ana yol): farlar, sokak lambaları, stop lambası
  // başlangıç noktası çarşıya yakın: sokak lambaları burada
  await s.keyboard.down('KeyW'); await bekle(2500); await s.keyboard.up('KeyW'); await bekle(1200);
  await s.screenshot({ path: path.join(CIK, 'gece-far.png') });
  await s.keyboard.press('KeyJ'); await bekle(500); // uzun far
  await s.screenshot({ path: path.join(CIK, 'gece-uzunfar.png') });
  await s.keyboard.press('KeyJ'); await bekle(300);
  await s.keyboard.down('KeyS'); await bekle(500);
  await s.screenshot({ path: path.join(CIK, 'gece-stop.png') });
  await s.keyboard.up('KeyS');
  await s.keyboard.press('KeyQ'); await bekle(700);
  await s.screenshot({ path: path.join(CIK, 'gece-sinyal.png') });
  await s.keyboard.press('KeyQ');
  // sokak lambaları: yukarıdan
  await s.evaluate(() => { const o = window.__oyun; window.__oyun.fotoKamera(o.x - 30, o.y + 18, o.z - 30, Math.PI / 4, -0.42); });
  await bekle(900);
  await s.screenshot({ path: path.join(CIK, 'gece-sokak.png') });
  await s.keyboard.press('KeyP'); await bekle(300);
  // köyde gece (4x4)
  await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'arazi')); await bekle(2500);
  await s.screenshot({ path: path.join(CIK, 'gece-koy-4x4.png') });
  await bekle(1500);
  await s.evaluate(() => { const o = window.__oyun; window.__oyun.fotoKamera(o.x - 25, o.y + 14, o.z - 25, Math.PI / 4, -0.4); });
  await bekle(1200);
  await s.screenshot({ path: path.join(CIK, 'gece-koy-lamba.png') });
  await s.keyboard.press('KeyP'); await bekle(300);
  console.log('gece görüntüleri yazıldı', hatalar.length ? 'HATA ' + hatalar.join(' | ') : '');
  hataSay += hatalar.length;
  await s.close();
}

async function kabin() {
  const { s, hatalar } = await ac('saat=12');
  const kabineGec = async (kip) => { for (let i = 0; i < 6; i++) { const ad = await s.evaluate(() => window.__kameraAd?.() ?? ''); if (/Kabin/.test(ad)) return true; await s.keyboard.press('KeyC'); await bekle(250); } return false; };
  // sedan (garaj: sedan), yolda
  await s.evaluate(() => window.__garaj?.aracUygula('sedan'));
  await s.evaluate(() => window.__oyun.koyGit('Gürbulak', 'arac')); await bekle(1200);
  await kabineGec('arac'); await s.keyboard.down('KeyW'); await s.keyboard.down('KeyA'); await bekle(1600); await s.keyboard.up('KeyA'); await s.keyboard.up('KeyW');
  await s.screenshot({ path: path.join(CIK, 'kabin-sedan.png') });
  // garajın diğer araçları: kabin
  for (const tur of ['taksi', 'kamyonet', 'traktor']) {
    await s.evaluate((t) => window.__garaj?.aracUygula(t), tur); await bekle(400);
    await s.screenshot({ path: path.join(CIK, `kabin-${tur}.png`) });
  }
  await s.keyboard.press('KeyC'); await bekle(300);
  // minibüs
  await s.evaluate(() => window.__sofor?.minibuseBin()); await bekle(1500);
  await kabineGec('minibus'); await bekle(600);
  await s.screenshot({ path: path.join(CIK, 'kabin-minibus.png') });
  // 4x4
  await s.evaluate(() => window.__oyun.koyGit('Dolaklı', 'arazi')); await bekle(2000);
  await kabineGec('arazi'); await s.keyboard.down('KeyW'); await bekle(1500); await s.keyboard.up('KeyW');
  await s.screenshot({ path: path.join(CIK, 'kabin-4x4.png') });
  console.log('kabin görüntüleri yazıldı', hatalar.length ? 'HATA ' + hatalar.join(' | ') : '');
  hataSay += hatalar.length;
  await s.close();
}

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  if (NE === 'olcum' || NE === 'hepsi') await olcum();
  if (NE === 'gece' || NE === 'hepsi') await gece();
  if (NE === 'kabin' || NE === 'hepsi') await kabin();
  console.log(hataSay ? `TOPLAM: ${hataSay} hata` : 'TOPLAM: hata yok');
} finally { await tar?.close(); sunucu.kill(); }
