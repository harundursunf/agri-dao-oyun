// Harita ve yol tarifi denemesi (Edge): H → yakınlaştır, kaydır, ara, seç → "Yol tarifi" (Karabulak) → rota üstünde sür →
// rotadan sap (yeniden hesap) → telefon görünümü. Görüntüler ciktilar/harita/. Kullanım: node araclar/harita-dene.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8079, CIK = path.join(KOK, 'ciktilar', 'harita');
fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'pipe'] });
let sunucuHata = ''; sunucu.stderr.on('data', (d) => { sunucuHata += d; }); sunucu.on('exit', (c) => { if (c) console.log('sunucu kapandı', c, sunucuHata.slice(-600)); });
let tar, hata = 0;
const tamam = (ad, kosul, ek = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(38)} ${ek}`); if (!kosul) hata++; };
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tar.newPage({ viewport: { width: 1366, height: 800 } }); const hatalar = [];
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(m.text().slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?saat=12`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(800);
  await s.evaluate(() => window.__oyun.koyYukle());
  await s.evaluate(() => window.__yolAgi.ilceYukle());
  // 1) aç
  await s.keyboard.press('KeyH'); await bekle(1500);
  const g0 = await s.evaluate(() => window.__harita.gorunum());
  tamam('harita açıldı', await s.evaluate(() => document.getElementById('haritaModal').style.display === 'flex'), `mpp ${g0.mpp.toFixed(1)} · ${Math.round(g0.Wc)}×${Math.round(g0.Hc)}`);
  await s.screenshot({ path: path.join(CIK, '1-acilis.png') });
  // 2) fare tekerleğiyle yakınlaş (kasaba), kaydır
  const cv = await s.locator('#buyukHarita').boundingBox();
  await s.mouse.move(cv.x + cv.width / 2, cv.y + cv.height / 2);
  for (let i = 0; i < 6; i++) { await s.mouse.wheel(0, -400); await bekle(120); }
  await s.waitForFunction(() => window.__harita.ayrintiHazir(), null, { timeout: 15000 }).catch(() => {});
  const g1 = await s.evaluate(() => window.__harita.gorunum());
  tamam('tekerlekle yakınlaştı', g1.mpp < g0.mpp / 4, `mpp ${g1.mpp.toFixed(2)}`);
  await s.screenshot({ path: path.join(CIK, '2-kasaba-yakin.png') });
  await s.mouse.move(cv.x + cv.width / 2, cv.y + cv.height / 2); await s.mouse.down(); await s.mouse.move(cv.x + cv.width / 2 - 200, cv.y + cv.height / 2 - 80, { steps: 8 }); await s.mouse.up();
  const g2 = await s.evaluate(() => window.__harita.gorunum());
  tamam('sürükleyerek kaydı', Math.hypot(g2.cx - g1.cx, g2.cz - g1.cz) > 50, `${Math.round(g2.cx - g1.cx)}, ${Math.round(g2.cz - g1.cz)} m`);
  // 3) arama
  const sonuc = await s.evaluate(() => window.__harita.ara('eczane'));
  tamam('arama "eczane"', sonuc.length > 3, `${sonuc.length} sonuç: ${sonuc.slice(0, 3).join(' | ')}`);
  await s.locator('#haritaListe .durakBtn').first().click(); await bekle(700);
  await s.waitForFunction(() => window.__harita.ayrintiHazir(), null, { timeout: 15000 }).catch(() => {});
  tamam('aramadan seçim kartı', await s.evaluate(() => document.getElementById('haritaSecim').style.display === 'flex'), await s.evaluate(() => document.getElementById('haritaSecim').textContent.slice(0, 60)));
  await s.screenshot({ path: path.join(CIK, '3-arama-secim.png') });
  const gal = await s.evaluate(() => window.__harita.ara('galeri'));
  tamam('arama "galeri" (oto galeri)', gal.some((t) => /Oto Galeri/.test(t)), gal.join(' | '));
  await s.locator('#haritaListe .durakBtn', { hasText: 'Oto Galeri' }).first().click(); await bekle(400);
  tamam('galeri: yol tarifi + ışınlan', await s.evaluate(() => [...document.querySelectorAll('#haritaSecim button')].map((b) => b.textContent).join(',')) === 'Yola çık,Işınlan,Vazgeç');
  const tak = await s.evaluate(() => window.__harita.ara('taksi'));
  tamam('arama "taksi" (taksi durağı)', tak.some((t) => /Taksi Durağı/.test(t)), tak.join(' | '));
  const benz = await s.evaluate(() => window.__harita.ara('benzin'));
  tamam('arama "benzin"', benz.length >= 1, benz.slice(0, 3).join(' | '));
  // 4) Karabulak: seç → Yol tarifi
  await s.evaluate(() => window.__harita.ara(''));
  await s.locator('#haritaListe .durakBtn', { hasText: 'Karabulak' }).first().click(); await bekle(500);
  await s.screenshot({ path: path.join(CIK, '4-karabulak-secim.png') });
  const t0 = Date.now();
  await s.locator('#haritaSecim button', { hasText: 'Yola çık' }).click(); await bekle(800);
  const nd = await s.evaluate(() => window.__nav.durum());
  tamam('yol tarifi başladı', !!nd && nd.nokta > 10, nd ? `${nd.hedef.ad} · ${Math.round(nd.kalan)} m · ${nd.nokta} nokta (${Date.now() - t0} ms)` : 'yok');
  tamam('harita kapandı, yön kartı görünür', await s.evaluate(() => document.getElementById('haritaModal').style.display === 'none' && document.getElementById('seKart').style.display !== 'none'), await s.evaluate(() => document.getElementById('seKart').textContent));
  await bekle(600);
  await s.screenshot({ path: path.join(CIK, '5-yol-tarifi-baslangic.png') });
  // 5) rota üstünde sür: aracı rotanın 6. noktasına, yönüyle koy; W 5 sn
  const p = await s.evaluate(() => { const n = window.__nav.rotaNoktalari(); const i = Math.min(n.length - 2, 6); return { x: n[i][0], z: n[i][1], yon: Math.atan2(n[i + 1][0] - n[i][0], n[i + 1][1] - n[i][1]) }; });
  await s.evaluate((q) => window.__oyun.testGit(q.x, q.z, 'arac', q.yon), p); await bekle(1200);
  const k0 = (await s.evaluate(() => window.__nav.durum())).kalan;
  await s.keyboard.down('KeyW'); await bekle(5000); await s.keyboard.up('KeyW'); await bekle(600);
  const k1 = (await s.evaluate(() => window.__nav.durum()))?.kalan;
  tamam('sürdükçe kalan azalıyor', k1 != null && k1 < k0 - 20, `${Math.round(k0)} → ${Math.round(k1)} m · ${await s.evaluate(() => document.getElementById('seKart').textContent)}`);
  await s.screenshot({ path: path.join(CIK, '6-rota-surus.png') });
  // 6) rotadan sap: 400 m yana ışınlan → yeniden hesap
  const once = await s.evaluate(() => JSON.stringify(window.__nav.rotaNoktalari()[0]));
  await s.evaluate((q) => window.__oyun.testGit(q.x + 380, q.z - 260, 'arac', 0), p); // yavaş makinede oyun saati geri kalır (kare en çok 0,05 sn): sabit süre değil, olana kadar bekle
  await s.waitForFunction((o) => JSON.stringify(window.__nav.rotaNoktalari()?.[0]) !== o, once, { timeout: 20000 }).catch(() => {});
  const sonra = await s.evaluate(() => JSON.stringify(window.__nav.rotaNoktalari()?.[0]));
  tamam('rotadan sapınca yeniden hesap', once !== sonra, `${once} → ${sonra}`);
  // 7) haritada rota ve iptal
  await s.keyboard.press('KeyH'); await bekle(1000);
  tamam('haritada yol tarifi durumu', await s.evaluate(() => document.getElementById('haritaNav').style.display === 'flex'), await s.evaluate(() => document.getElementById('haritaNav').textContent));
  await s.locator('#haritaListe').evaluate(() => {});
  await s.evaluate(() => { const h = window.__harita; h.yakinlas(1 / 8); });
  await bekle(400); await s.screenshot({ path: path.join(CIK, '7-haritada-rota.png') });
  await s.locator('#haritaNav button').click(); await bekle(300);
  tamam('yol tarifi bitirildi', !(await s.evaluate(() => window.__nav.aktif())));
  await s.keyboard.press('KeyH'); await bekle(500);
  // 7b) tarla işleri katmanı (tarla modülü bağlıysa): köye git, haritada ara
  const tarlaVar = await s.evaluate(() => !!window.__oyun);
  await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'yaya')); await bekle(3000);
  await s.keyboard.press('KeyH'); await bekle(900);
  const tsonuc = await s.evaluate(() => window.__harita.ara('tarla'));
  const tsay = tsonuc.filter((t) => /^Tarla/.test(t)).length;
  console.log(`${tsay ? 'tamam' : 'bilgi'} tarla işleri katmanı                      ${tsay} iş: ${tsonuc.filter((t) => /^Tarla/.test(t)).slice(0, 2).join(' | ') || '(tarla modülü bağlı değil ya da köyde iş yok)'}`);
  if (tsay) { await s.locator('#haritaListe .durakBtn', { hasText: 'Tarla' }).first().click(); await bekle(900); await s.waitForFunction(() => window.__harita.ayrintiHazir(), null, { timeout: 15000 }).catch(() => {}); await s.screenshot({ path: path.join(CIK, '7b-tarla.png') }); tamam('tarla seçimi: yol tarifi', await s.evaluate(() => /Yola çık/.test(document.getElementById('haritaSecim').textContent)), await s.evaluate(() => document.getElementById('haritaSecim').textContent.slice(0, 80))); }
  await s.keyboard.press('KeyH'); await bekle(400); void tarlaVar;
  // 8) mini harita kuzey yukarı
  await s.locator('#harita').click(); await bekle(400);
  await s.screenshot({ path: path.join(CIK, '8-mini-kuzey.png'), clip: await s.locator('#harita').boundingBox() });
  await s.locator('#harita').click(); await bekle(200);
  console.log(hatalar.length ? 'sayfa hataları: ' + hatalar.join(' | ') : 'sayfa hatası yok');
  hata += hatalar.length;
  // 9) telefon görünümü
  const b = await tar.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const t = await b.newPage(); const th = []; t.on('pageerror', (e) => th.push(e.message));
  await t.goto(`http://localhost:${PORT}/?saat=12`);
  await t.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  const tb = t.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await tb.count()) await tb.click({ force: true }).catch(() => {});
  await bekle(800); await t.evaluate(() => window.__oyun.koyYukle());
  const t1 = Date.now();
  await t.locator('#harita').click().catch(() => t.keyboard.press('KeyH')); await bekle(1500); // telefonda küçük haritaya dokununca açılır
  tamam('telefonda harita açıldı', await t.evaluate(() => document.getElementById('haritaModal').style.display === 'flex'), `${Date.now() - t1} ms`);
  await t.screenshot({ path: path.join(CIK, '9-telefon.png') });
  hata += th.length; if (th.length) console.log('telefon sayfa hataları: ' + th.join(' | '));
  console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
} finally { await tar?.close(); sunucu.kill(); }
