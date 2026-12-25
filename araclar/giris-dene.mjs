// İlçe seçimi ve giriş denemesi (ornek/giris.js, hikaye-giris.js). Çıktı: ciktilar/giris/*.png + denetim satırları.
// Kullanım: node araclar/giris-dene.mjs [hikaye] [eski]   (boşsa ikisi; MOBIL=1: telefon ölçüsü ve ?mobil)
//   hikaye: oyuncunun gördüğü akış (Dayının Defteri kartları, ilk hedef) · eski: ?hikaye=0 (ilk işler kartı, taksi durağına yol tarifi)
// Deneme tarayıcısında giriş ve hikâye atlanır (navigator.webdriver); burada gerçek akış sınandığı için o bayrak kapatılır.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8171), MOBIL = !!process.env.MOBIL;
const ISTENEN = process.argv.slice(2), ister = (a) => !ISTENEN.length || ISTENEN.includes(a);
const CIK = path.join(KOK, 'ciktilar', 'giris'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${MOBIL ? 'mobil-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const kontrol = (ad, kosul, ayrinti = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(46)} ${ayrinti}`); if (!kosul) hata++; };

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  const t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist'] });

  for (const AKIS of ['hikaye', 'eski'].filter(ister)) {
    const eski = AKIS === 'eski', ek = eski ? 'eski-' : ''; console.log(`--- ${eski ? 'hikâyesiz giriş (?hikaye=0)' : 'hikâyeli giriş'} ---`);
    const bag = await t.newContext({ viewport: MOBIL ? { width: 915, height: 412 } : { width: 1280, height: 720 } }); // her akış boş kayıtla başlar
    await bag.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const s = await bag.newPage();
    s.on('pageerror', (e) => { hata++; console.log('pageerror:', e.message); });
    const oldu = (f, arg = null, sn = 60) => s.waitForFunction(f, arg, { timeout: sn * 1000, polling: 200 }).then(() => true, () => false);
    const ac = async () => { await s.goto(`http://localhost:${PORT}/?saat=13${MOBIL ? '&mobil' : ''}${eski ? '&hikaye=0' : ''}`, { timeout: 180000 }); await s.waitForSelector('#menuBasla', { state: 'visible', timeout: 180000 }); await bekle(600); };
    // Gerçek fare tıklaması: düğmenin ortası başka bir şeyle örtülüyse hata. s.click'in "kıpırdamıyor mu" beklemesi yavaş makinede bitmiyor
    const bas = async (sec) => { await s.waitForSelector(sec, { state: 'visible', timeout: 60000 }); const y = await s.evaluate((q) => { const e = document.querySelector(q); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, u = document.elementFromPoint(x, y); return { x, y, ustte: !!u && (u === e || e.contains(u)), ne: u ? u.id || u.className || u.tagName : 'hiçbir şey' }; }, sec); if (!y.ustte) throw new Error(`${sec} üstünü ${y.ne} örtüyor`); await s.mouse.click(y.x, y.y); };
    const perde = () => s.evaluate(() => ({ perde: !!document.querySelector('#girisPerde'), menu: document.documentElement.classList.contains('menu-acik') }));

    // 1) ilçe seçimi ("Oyna" doğrudan başlatır; ilçe ile saat ayrı düğmede)
    await ac();
    if (!eski) {
      await bas('#menuIlce'); await bekle(400);
      const ilce = await s.evaluate(() => ({ n: document.querySelectorAll('#ilceHarita .ilce').length, acik: document.querySelectorAll('#ilceHarita .ilce.acik').length, secili: document.querySelector('#ilceHarita .ilce.secili')?.dataset.ilce, devam: !document.querySelector('#ilceDevam')?.disabled }));
      kontrol('ilçe haritası: 8 ilçe açık, Doğubayazıt seçili', ilce.n === 8 && ilce.acik === 8 && ilce.secili === 'dogubayazit' && ilce.devam, JSON.stringify(ilce));
      await s.screenshot({ timeout: 120000, path: dosya('ilce') });
      if (await s.locator('#menuGeri').isVisible()) { await bas('#menuGeri'); await bekle(200); } // geniş ekranda Geri yok: menü paneli yanında duruyor
    }
    await bas('#menuSaat'); await bekle(300);
    kontrol('saat ve mevsim seçenekleri', await s.evaluate(() => !!document.querySelector('#basBasla') && /Saat ve mevsim/i.test(document.querySelector('#menuAltPanel h3')?.textContent ?? '')));
    if (!eski) await s.screenshot({ timeout: 120000, path: dosya('saat') });

    // 2) giriş (ilk kez): kartlar Enter ile geçilir, son kart oyuncuyu bekler
    await bas('#basBasla'); await oldu(() => !!document.querySelector('#girisPerde'), null, 20);
    const g0 = await perde(); kontrol('Başla → giriş perdesi açılır, oyun beklemede', g0.perde && g0.menu, JSON.stringify(g0));
    await s.screenshot({ timeout: 120000, path: dosya(ek + 'giris-baslik') });
    const oku = () => s.evaluate(() => ({ n: document.querySelectorAll('#girisSira u').length, i: document.querySelectorAll('#girisSira u.dolu').length, yazi: document.querySelector('#girisIc')?.textContent ?? '' }));
    const yazilar = []; let k = await oku(); const sayfa = k.n;
    for (let say = 0; say < 20 && k.n; say++) { yazilar[k.i - 1] = k.yazi; if (k.i >= k.n) break; await s.keyboard.press('Enter'); await bekle(350); k = await oku(); }
    const sonKart = await s.evaluate(() => ({ satir: document.querySelectorAll('.girisListe div').length, dugme: document.querySelector('#girisIc .girisDugme')?.textContent ?? null }));
    kontrol('son kartta "Yola çık" düğmesi', k.i === sayfa && sonKart.dugme === 'Yola çık', `${sayfa} kart · ${sonKart.dugme}`);
    if (eski) kontrol('son kart: ilk işler (3 satır)', sonKart.satir === 3, `${sonKart.satir} satır`);
    else {
      const B = [/Doğubayazıt/, /gurbetten Ağrı'ya döndün/, /Rıza Dayı'n.*Şerif Usta/, /ROTA AĞRI/], eksik = B.filter((re, i) => !re.test(yazilar[i] ?? ''));
      kontrol('hikâye kartları sırayla: ilçe, dönüş, dayı, defter', sayfa === 4 && !eksik.length && sonKart.satir === 0, eksik.length ? `eksik ${eksik.join(' ')} · ${yazilar.join(' | ')}` : `${sayfa} kart, ilk işler listesi yok`);
    }
    await bekle(500); await s.screenshot({ timeout: 120000, path: dosya(ek + 'giris-isler') });
    await s.keyboard.press('Enter');
    await oldu(() => !document.querySelector('#girisPerde') && !document.documentElement.classList.contains('menu-acik'), null, 30);
    const son = { ...(await perde()), goruldu: await s.evaluate(() => JSON.parse(localStorage.getItem('agrida_giris_v1') ?? '{}').dogubayazit === true) };
    kontrol('giriş bitti: oyun başladı, görüldü kaydı', !son.perde && !son.menu && son.goruldu, JSON.stringify(son));
    const navOku = () => s.evaluate(() => { const h = window.__nav?.aktif?.() ? window.__nav.durum?.()?.hedef : null; return h ? { ad: h.ad, x: h.x, z: h.z } : null; });
    if (eski) { // hikâyesiz oyuncu taksi durağına yönlendirilir
      await oldu(() => !!window.__nav?.durum?.()?.hedef, null, 30); const n = await navOku();
      const d = await s.evaluate(() => { const q = window.__isNoktalari.noktalar().find((p) => p.tur === 'kasaba' && p.isler.includes('taksi')); return q ? { ad: q.ad, x: q.x, z: q.z } : null; });
      kontrol('yol tarifi taksi durağına açık', !!n && !!d && Math.hypot(n.x - d.x, n.z - d.z) < 1, JSON.stringify(n));
    } else {
      // hikâye başlar: oyuncu yaya, hedef yanı başında; hedef kartı ne yapacağını söyler, 30 m'den yakına yol çizilmez (surus-ekran.js navKur)
      const basladi = await oldu(() => !!window.__hikaye?.durum()?.hedef && window.__oyun.kip === 'yaya' && !!document.getElementById('seKart')?.offsetWidth, null, 60); await bekle(1500);
      const h = await s.evaluate(() => { const d = window.__hikaye.durum(), O = window.__oyun, e = document.getElementById('seKart'); return d ? { ad: d.ad, adim: d.adim, yazi: d.yazi, hedef: d.hedef && { x: d.hedef.x, z: d.hedef.z }, uzak: d.hedef ? +Math.hypot(d.hedef.x - O.x, d.hedef.z - O.z).toFixed(1) : null, kip: O.kip, kart: e?.offsetWidth ? e.textContent.replace(/\s+/g, ' ') : '' } : null; });
      kontrol('hikâye başladı: ilk adım, yaya, hedef yakında', basladi && h?.adim === 1 && h.kip === 'yaya' && h.uzak < 30, JSON.stringify(h && { ad: h.ad, adim: h.adim, uzak: h.uzak, kip: h.kip }));
      kontrol('hedef kartı görevin adını ve adımını yazıyor', !!h && h.kart.includes(h.ad) && h.kart.includes(h.yazi), h?.kart ?? 'kart yok');
      const n0 = await navOku(); kontrol('hedef yanı başındayken yol çizilmiyor', h?.uzak < 30 && !n0, JSON.stringify(n0));
      await s.screenshot({ timeout: 120000, path: dosya('oyun') });
      if (h?.hedef) { // oyuncu uzaklaşırsa yol görevin hedefine çizilir
        await s.evaluate((q) => window.__oyun.testGit(q.x, q.z + 160, 'yaya', 0), h.hedef);
        await oldu((q) => { const n = window.__nav?.aktif?.() && window.__nav.durum?.()?.hedef; return !!n && Math.hypot(n.x - q.x, n.z - q.z) < 2; }, h.hedef, 30);
        const n1 = await navOku(); kontrol('uzaklaşınca yol görevin hedefine çiziliyor', !!n1 && Math.hypot(n1.x - h.hedef.x, n1.z - h.hedef.z) < 2, JSON.stringify(n1));
      }
    }
    if (eski) await s.screenshot({ timeout: 120000, path: dosya('eski-oyun') });

    // 3) ikinci açılış: giriş yeniden oynamaz, hikâye kaldığı yerden sürer
    await ac();
    const dugme = await s.evaluate(() => document.querySelector('#menuBasla span')?.textContent ?? '');
    kontrol('ikinci açılışta düğme "Devam et"', dugme === 'Devam et', dugme);
    await bas('#menuBasla'); await oldu(() => !document.documentElement.classList.contains('menu-acik'), null, 30); await bekle(1200);
    const iki = await perde(); kontrol('ikinci açılış: giriş yok, oyun doğrudan başlar', !iki.perde && !iki.menu, JSON.stringify(iki));
    if (!eski) kontrol('ikinci açılış: görev sürüyor', await oldu(() => !!window.__hikaye?.durum()?.ad, null, 60), await s.evaluate(() => window.__hikaye?.durum()?.ad ?? 'görev yok'));
    await bag.close();
  }
  await t.close();
} catch (e) { console.log('HATA', e.message); hata++; } finally { sunucu.kill(); }
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
