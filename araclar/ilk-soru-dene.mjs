// "Oyun nereden başlasın?" sorusu ve ilçe kilidi, tarayıcıda (ornek/acilis.js, bas-soru.js, ilce-kilit.js). Tarayıcısız kısmı: ilce-kilit-dene.mjs
//   node araclar/ilk-soru-dene.mjs                 soru: oyun yüklenmeden (ornek.js boş) dört ekran boyunda seçim, kayıt, ikinci açılış (~10 sn)
//   node araclar/ilk-soru-dene.mjs oyun [ilçe]     gerçek oyun: soru → ilçe → saat → oyun; sınırda kilit kartı (geri dön / parası yetmez / aç ve geç), haritada kilit
//   MOBIL=1 telefon ölçüsü · FOTO=1 görüntü (ciktilar/ilk-soru/)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8391), KIP = process.argv[2] ?? 'soru', MOBIL = !!process.env.MOBIL, FOTO = !!process.env.FOTO, CIK = path.join(KOK, 'ciktilar/ilk-soru'); if (FOTO) fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'), bekle = (ms) => new Promise((c) => setTimeout(c, ms));
if (KIP === 'oyun') await (await import('./ilce-sira.mjs')).siraAl(2);
let kotu = 0; const ol = (ad, ok, ek = '') => { console.log(ok ? 'TAMAM' : 'HATA ', ad, ek); if (!ok) kotu++; };
const sun = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); let t = null;
const gercek = () => Object.defineProperty(navigator, 'webdriver', { get: () => false });
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(100); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist'] });
  if (KIP === 'soru') await Promise.all([['geniş', 1280, 720, false], ['yatay', 915, 412, true], ['küçük', 740, 340, true], ['dik', 390, 844, true]].map(async ([ad, width, height, hasTouch]) => {
    const bag = await t.newContext({ viewport: { width, height }, hasTouch }); await bag.addInitScript(gercek); const s = await bag.newPage(), hata = [];
    s.on('pageerror', (e) => hata.push(e.message)); s.on('console', (m) => { if (m.type() === 'error') hata.push(m.text()); });
    await s.route('**/ornek.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.__oyunYuklendi = (window.__oyunYuklendi ?? 0) + 1;' }));
    await s.goto(`http://localhost:${PORT}/`); await bekle(700); await s.mouse.click(width / 2, height / 2); // açılış filmi geçilir
    await s.waitForSelector('#basSor', { timeout: 10000 }); const ilk = await s.evaluate(() => { const e = document.querySelector('#basSor'); return { kapali: document.querySelector('#basSorBasla').disabled, oyun: !!window.__oyunYuklendi, dikey: e.scrollHeight - e.clientHeight, yatay: e.scrollWidth - e.clientWidth }; });
    ol(`${ad}: soru oyundan önce, seçmeden başlanmıyor, taşma yok`, ilk.kapali && !ilk.oyun && ilk.dikey < 20 && ilk.yatay < 2, JSON.stringify(ilk)); if (FOTO) await s.screenshot({ path: path.join(CIK, `soru-${ad}-0.png`) });
    await s.click('#basSor .ilceListe [data-ilce="hamur"]'); if (FOTO) await s.screenshot({ path: path.join(CIK, `soru-${ad}-1.png`) });
    const p = await s.evaluate(() => { const c = document.querySelector('#ilceHarita [data-ilce="patnos"] .nokta').getBoundingClientRect(); return { x: c.x + c.width / 2 + 9, y: c.y + c.height / 2 }; }); await s.mouse.click(p.x, p.y); const har = await s.evaluate(() => document.querySelector('#basSor .ilceKart b').textContent); ol(`${ad}: haritadan seçim`, har === 'Patnos', har);
    await s.click('#basSor .ilceListe [data-ilce="hamur"]'); await s.click('#basSorBasla'); await s.waitForFunction(() => window.__oyunYuklendi === 1, null, { timeout: 5000 });
    const k = await s.evaluate(() => ({ soru: !!document.querySelector('#basSor'), kayit: localStorage.getItem('agrida_ilceler_v1') })); ol(`${ad}: kayıt yazıldı, oyun yükleniyor`, !k.soru && k.kayit === '{"surum":1,"bas":"hamur","acik":["hamur"]}', k.kayit);
    await s.reload(); await s.waitForFunction(() => window.__oyunYuklendi === 1, null, { timeout: 8000 }); ol(`${ad}: ikinci açılışta sorulmuyor`, !(await s.evaluate(() => !!document.querySelector('#basSor')))); ol(`${ad}: sayfa hatası yok`, !hata.length, hata.join(' | ').slice(0, 300)); await bag.close();
  }));
  else {
    const { ILCELER } = await import('../ornek/ilce.js'), A = process.argv[3] ?? 'hamur', KAPI = ILCELER[A].kapilar[0], B = KAPI.hedef, ek = MOBIL ? '&mobil' : '&kalite=dusuk';
    const bag = await t.newContext({ viewport: MOBIL ? { width: 860, height: 400 } : { width: 900, height: 500 }, hasTouch: MOBIL }); await bag.addInitScript(gercek); const s = await bag.newPage();
    s.on('pageerror', (e) => ol('sayfa hatası', false, (e.stack ?? e.message).slice(0, 300))); s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load resource/.test(m.text())) ol('konsol', false, m.text().slice(0, 240)); }); s.on('crash', () => { console.log('HATA  sekme çöktü (bellek?)'); sun.kill(); process.exit(2); });
    const cek = (ad) => (FOTO ? s.screenshot({ path: path.join(CIK, `oyun-${ad}${MOBIL ? '-mobil' : ''}.jpg`), type: 'jpeg', quality: 82 }) : null), b0 = Date.now(), sn = () => `${((Date.now() - b0) / 1000).toFixed(0)} sn`;
    const acildi = (ilce) => s.waitForFunction((b) => document.title.includes(b) && window.__oyun && window.__surus && /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), ILCELER[ilce].ad, { timeout: 120000, polling: 250 });
    const para = (tl) => s.evaluate((n) => { const E = window.__meslek.ekonomi; if (n !== undefined) { const f = n - E.para(); if (f > 0) E.kazan(f, 'deneme'); else if (f < 0) E.harca(-f); } return E.para(); }, tl);
    // 1) soru → ilçe → saat ve mevsim → oyun
    await s.goto(`http://localhost:${PORT}/?fps&intro=0&denemeparasiz${ek}`); await s.waitForSelector('#basSor', { timeout: 15000 }); await cek('1-soru'); await s.click(`#basSor .ilceListe [data-ilce="${A}"]`); await s.click('#basSorBasla');
    await acildi(A); ol(`${ILCELER[A].ad} seçildi, o ilçe yüklendi`, true, sn()); await s.waitForSelector('#basBasla', { state: 'visible', timeout: 30000 });
    ol('ilçe ikinci kez sorulmuyor (doğrudan saat ve mevsim)', !(await s.locator('#ilceDevam').count())); await cek('2-saat'); await s.click('#basBasla');
    await s.waitForFunction(() => document.getElementById('girisPerde') || !document.documentElement.classList.contains('menu-acik'), null, { timeout: 45000 }); if (await s.locator('#girisGec').count()) await s.locator('#girisGec').click(); await s.waitForFunction(() => !document.documentElement.classList.contains('menu-acik'), null, { timeout: 30000 });
    await s.waitForFunction(() => window.__hikaye?.durum()?.yazi, null, { timeout: 30000 }).catch(() => {}); const h = await s.evaluate(() => window.__hikaye?.durum()?.yazi ?? null); ol('oyun başladı, ilk görev ekranda', !!h, h ?? ''); await bekle(1200); await cek('3-oyun');
    // 2) sınır: kilit kartı
    let ON = null; for (const y of JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', ILCELER[A].veri, 'koyler.json'), 'utf8')).yollar) if (y.tur === 'ana') for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), yn = Math.sign((bx - ax) * KAPI.yon) || 1; for (let q = 0; q < L; q += 2) { const x = ax + ((bx - ax) * q) / L, z = az + ((bz - az) * q) / L; if (Math.abs((KAPI.x - x) * KAPI.yon - 160) < 1.5 && Math.abs(z - KAPI.z) < 500) ON ??= [x, z, Math.atan2((bx - ax) * yn, (bz - az) * yn)]; } }
    const sinira = async () => { await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x, z, 'arac', yon), ON); await bekle(1200); await s.evaluate(() => { window.__surus.hiz = 24; }); await s.keyboard.down('KeyW'); await s.waitForSelector('#kilitAc', { state: 'visible', timeout: 60000 }).catch(() => {}); await s.keyboard.up('KeyW'); return s.locator('#kilitAc').count(); };
    await para(3000); ol(`${ILCELER[B].ad} sınırında kilit kartı`, !!(await sinira()), sn()); await cek('4-kilit-az'); ol('parası yetmeyene düğme kapalı', await s.locator('#kilitAc').isDisabled(), await s.locator('#kilitAc').innerText()); await s.click('#kilitDon'); await bekle(800);
    const don = await s.evaluate(([x, z]) => ({ menu: document.documentElement.classList.contains('menu-acik'), uzak: Math.hypot(window.__surus.x - x, window.__surus.z - z), baslik: document.title }), [KAPI.x, KAPI.z]); ol('"Geri dön": oyun sürüyor, araba kapının içinde', !don.menu && don.uzak > 50 && don.baslik.includes(ILCELER[A].ad), JSON.stringify(don));
    // 3) haritada kilit
    await s.keyboard.press('KeyH'); await bekle(1500); await cek('5-harita'); const har = await s.evaluate(() => document.getElementById('haritaModal')?.innerText ?? ''); ol('haritada kilitli ilçe yazısı', /kilitli/i.test(har), har.match(/[^\n]*kilitli[^\n]*/i)?.[0] ?? ''); await s.keyboard.press('Escape'); await bekle(500); if (await s.evaluate(() => document.documentElement.classList.contains('menu-acik'))) { await s.keyboard.press('Escape'); await bekle(400); }
    // 4) aç ve geç
    await para(7000); await sinira(); await cek('6-kilit'); const gez = s.waitForEvent('framenavigated', { timeout: 30000 }); await s.click('#kilitAc'); await gez; await acildi(B); await s.waitForFunction(() => window.__ilceVardi, null, { timeout: 60000 }).catch(() => {}); await bekle(1200); await cek('7-yeni-ilce');
    const son = await s.evaluate(() => ({ para: window.__meslek.ekonomi.para(), kayit: JSON.parse(localStorage.getItem('agrida_ilceler_v1')), menu: document.documentElement.classList.contains('menu-acik') })); ol(`5.000 ₺ ödendi, ${ILCELER[B].ad} açıldı`, son.para >= 2000 && son.para < 2600 && son.kayit.acik.includes(B) && !son.menu, `${JSON.stringify(son)} ${sn()}`);
  }
} catch (e) { ol('deneme yarıda kaldı', false, e.message.slice(0, 400)); try { const p = t?.contexts()[0]?.pages()[0]; fs.mkdirSync(CIK, { recursive: true }); await p?.screenshot({ path: path.join(CIK, 'hata.png') }); } catch {} } finally { await t?.close().catch(() => {}); sun.kill(); }
console.log(kotu ? `${kotu} sorun` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
