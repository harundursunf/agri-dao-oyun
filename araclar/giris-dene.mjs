// İlçe seçimi ve hikâyeli giriş denemesi (ornek/giris.js). Çıktı: ciktilar/giris/*.png + denetim satırları.
// Kullanım: node araclar/giris-dene.mjs   (MOBIL=1: telefon ölçüsü ve ?mobil)
// Deneme tarayıcısında menü kendiliğinden geçilir (navigator.webdriver); burada gerçek akış sınandığı için o bayrak kapatılır.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8171, MOBIL = !!process.env.MOBIL;
const CIK = path.join(KOK, 'ciktilar', 'giris'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${MOBIL ? 'mobil-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const kontrol = (ad, kosul, ayrinti = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(46)} ${ayrinti}`); if (!kosul) hata++; };

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  const t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const bag = await t.newContext({ viewport: MOBIL ? { width: 915, height: 412 } : { width: 1280, height: 720 } });
  await bag.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  const s = await bag.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror:', e.message); });
  const ac = async () => { await s.goto(`http://localhost:${PORT}/?saat=13${MOBIL ? '&mobil' : ''}`); await s.waitForSelector('#menuBasla', { state: 'visible', timeout: 180000 }); await bekle(600); };

  // 1) ilçe seçimi ("Oyna" doğrudan başlatır; ilçe ile saat ayrı düğmede)
  await ac();
  await s.click('#menuIlce'); await bekle(400);
  const ilce = await s.evaluate(() => ({ n: document.querySelectorAll('#ilceHarita .ilce').length, acik: document.querySelectorAll('#ilceHarita .ilce.acik').length, secili: document.querySelector('#ilceHarita .ilce.secili')?.dataset.ilce, devam: !document.querySelector('#ilceDevam')?.disabled }));
  kontrol('ilçe haritası: 8 ilçe açık, Doğubayazıt seçili', ilce.n === 8 && ilce.acik === 8 && ilce.secili === 'dogubayazit' && ilce.devam, JSON.stringify(ilce));
  await s.screenshot({ path: dosya('ilce') });
  if (await s.locator('#menuGeri').isVisible()) { await s.click('#menuGeri'); await bekle(200); } await s.click('#menuSaat'); await bekle(300);
  kontrol('saat ve mevsim seçenekleri', await s.evaluate(() => !!document.querySelector('#basBasla') && /Saat ve mevsim/i.test(document.querySelector('#menuAltPanel h3')?.textContent ?? '')));
  await s.screenshot({ path: dosya('saat') });

  // 2) giriş (ilk kez)
  await s.click('#basBasla'); await bekle(900);
  kontrol('Başla → giriş perdesi açılır, oyun beklemede', await s.evaluate(() => !!document.querySelector('#girisPerde') && document.documentElement.classList.contains('menu-acik')));
  await s.screenshot({ path: dosya('giris-baslik') });
  const sayfa = await s.evaluate(() => document.querySelectorAll('#girisSira u').length);
  for (let i = 0; i < sayfa - 1; i++) { await s.keyboard.press('Enter'); await bekle(350); }
  kontrol('son sayfa: ilk işler (3 satır)', await s.evaluate(() => document.querySelectorAll('.girisListe div').length === 3), `${sayfa} sayfa`);
  await bekle(500); await s.screenshot({ path: dosya('giris-isler') });
  await s.keyboard.press('Enter'); await bekle(1500);
  const son = await s.evaluate(() => ({ perde: !!document.querySelector('#girisPerde'), menu: document.documentElement.classList.contains('menu-acik'), nav: !!window.__nav?.aktif?.(), goruldu: JSON.parse(localStorage.getItem('agrida_giris_v1') ?? '{}').dogubayazit === true }));
  kontrol('giriş bitti: oyun başladı, yol tarifi açık, kayıt', !son.perde && !son.menu && son.nav && son.goruldu, JSON.stringify(son));
  await bekle(1200); await s.screenshot({ path: dosya('oyun') });

  // 3) ikinci açılış: giriş yeniden oynamaz
  await ac();
  await s.click('#menuBasla'); await bekle(1200);
  const iki = await s.evaluate(() => ({ perde: !!document.querySelector('#girisPerde'), menu: document.documentElement.classList.contains('menu-acik') }));
  kontrol('ikinci açılış: giriş yok, oyun doğrudan başlar', !iki.perde && !iki.menu, JSON.stringify(iki));
  await t.close();
} catch (e) { console.log('HATA', e.message); hata++; } finally { sunucu.kill(); }
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
