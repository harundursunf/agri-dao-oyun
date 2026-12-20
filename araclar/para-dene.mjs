// Para denemesi (ekonomi.js, taksi.js): sınırsız para kapalı mı, yeni oyun, eski kayıt geçişi, satın alma, eski ve yeni taksi.
// Betik görüntü almaz; yalnız sayı ve metin yazar. Kullanım: node araclar/para-dene.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8087;
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tar, hataSay = 0;
const adim = (ok, ad, bilgi = '') => { if (!ok) hataSay++; console.log(`${ok ? 'tamam' : 'HATA '} ${ad.padEnd(52)} ${bilgi}`); };

// tohum: sayfa ilk açılırken localStorage'a yazılacak eski kayıtlar (yalnız bir kez: yeniden yüklemede ezmesin)
async function sayfaAc(tarayici, tohum = null) {
  const ctx = await tarayici.newContext({ viewport: { width: 1280, height: 720 } });
  if (tohum) await ctx.addInitScript((t) => { if (localStorage.getItem('__tohum') === null) { localStorage.setItem('__tohum', '1'); for (const [k, v] of Object.entries(t)) localStorage.setItem(k, JSON.stringify(v)); } }, tohum);
  // bildirim şeridine yazılan her metni topla (bildirimler birbirini örtebilir)
  await ctx.addInitScript(() => { window.__bildirimler = []; new MutationObserver(() => { const t = document.getElementById('bildirim')?.textContent?.trim(); if (t && window.__bildirimler.at(-1) !== t) window.__bildirimler.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); });
  const s = await ctx.newPage(), hatalar = [];
  s.on('pageerror', (e) => hatalar.push('pageerror: ' + e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push('console: ' + m.text().slice(0, 200)); });
  s.__hatalar = hatalar; s.__ctx = ctx;
  await yukle(s);
  return s;
}
async function yukle(s) {
  await s.goto(`http://localhost:${PORT}/?saat=12`); // sınırsız para yok: ek parametre gerekmez
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1000);
  await s.evaluate(() => window.__oyun.koyYukle());
}
const durum = (s) => s.evaluate(() => {
  const E = window.__meslek.ekonomi;
  return { para: E.para(), sedan: E.sahipMi('sedan'), taksi: E.sahipMi('taksi'), kesif: E.sahipMi('kesif'), kamyonet: E.sahipMi('kamyonet'), fKesif: E.fiyat('kesif'), kayit: JSON.parse(localStorage.getItem('agrida_araclar_v1') ?? 'null'), ana: JSON.parse(localStorage.getItem('agrida_kayit_v1') ?? 'null') };
});

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });

  // ---------- 1. yeni oyun ----------
  console.log('--- 1. yeni oyun ---');
  let s = await sayfaAc(tar);
  const bas = await s.evaluate(() => ({ x: window.__surus.bas.x, z: window.__surus.bas.z, yon: window.__surus.bas.yon }));
  let d = await durum(s);
  adim(d.para === 0, 'bakiye 0 ₺ (sınırsız para yok)', `para ${d.para}`);
  await bekle(1500);
  d = await durum(s);
  adim(d.para === 0, 'bir süre sonra da dolmadı', `para ${d.para}`);
  adim(d.sedan && !d.taksi && !d.kesif && !d.kamyonet, 'yalnız eski taksi (sedan) var; 4x4, taksi, kamyonet yok', JSON.stringify(d.kayit?.sahip));
  adim(d.fKesif === 50000, '4x4 fiyatı 50.000 ₺', `${d.fKesif}`);
  adim(d.kayit?.surum === 2, 'kayıt sürümü 2');
  const r1 = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { ok: E.satinAl('kesif'), para: E.para(), sahip: E.sahipMi('kesif') }; });
  adim(!r1.ok && !r1.sahip && r1.para === 0, '4x4 parasız alınamaz', JSON.stringify(r1));
  const yazi = (await s.evaluate(() => window.__bildirimler)).find((b) => /Yetersiz/.test(b)) ?? '';
  adim(/Yetersiz bakiye/.test(yazi) && /50\.000/.test(yazi), 'bildirim fiyatı ve bakiyeyi söyler', yazi.trim().slice(0, 90));

  // ---------- 2. eski taksiyle (sedan) taksi işi ----------
  console.log('--- 2. eski taksi (sedan) ile taksi işi ---');
  const tur = await s.evaluate(() => window.__araba.tur);
  adim(tur === 'sedan', 'başlangıç aracı sedan', tur);
  await s.evaluate(() => window.__meslek.taksi.vardiyaAc()); // taksi durağındaki iş tahtasından Başla (is-noktasi.js)
  await s.evaluate((b) => window.__oyun.testGit(b.x, b.z, 'arac', b.yon), bas); await bekle(1500);
  let t = await s.evaluate(() => window.__meslek.taksi.durum());
  adim(t.aktif, 'sedanla taksi işi açık (SERBEST)', `müşteri ${t.musteri.length}`);
  await s.evaluate(() => window.__meslek.taksi.musteriYanina()); await bekle(7000);
  t = await s.evaluate(() => window.__meslek.taksi.durum());
  adim(!!t.sefer, 'müşteri bindi', t.sefer ? `hedef ${t.sefer.hedef.ad}` : '');
  let eskiUcret = 0, eskiTaksimetre = 0;
  if (t.sefer) {
    eskiTaksimetre = t.sefer.taksimetre;
    adim(eskiTaksimetre >= 30 && eskiTaksimetre < 33, 'eski taksi tarifesi: açılış 30 ₺', `${eskiTaksimetre} ₺`);
    const p0 = await s.evaluate(() => window.__meslek.ekonomi.para()), h = t.sefer.hedef;
    await s.evaluate((h) => window.__oyun.testGit(h.x, h.z, 'arac', 0), h); await bekle(2500);
    const t3 = await s.evaluate(() => window.__meslek.taksi.durum()), p1 = await s.evaluate(() => window.__meslek.ekonomi.para());
    eskiUcret = p1 - p0;
    adim(!t3.sefer && eskiUcret > 0, 'eski taksiyle sefer bitti, ücret ödendi', `+${eskiUcret} ₺ · bakiye ${p1}`);
  }

  // ---------- 3. yeni taksi alınır, daha çok kazandırır ----------
  console.log('--- 3. yeni taksi ---');
  const r2 = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { yetmez: !E.satinAl('taksi'), para: E.para() }; });
  adim(r2.yetmez, '12.000 ₺ yokken yeni taksi alınamaz', `bakiye ${r2.para}`);
  const r3 = await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(20000, 'deneme'); const once = E.para(), ok = E.satinAl('taksi'); return { ok, fark: once - E.para(), sahip: E.sahipMi('taksi') }; });
  adim(r3.ok && r3.sahip && r3.fark === 12000, 'yeni taksi 12.000 ₺ karşılığı alındı', JSON.stringify(r3));
  await s.evaluate(() => window.__garaj.aracUygula('taksi'));
  await s.evaluate((b) => window.__oyun.testGit(b.x, b.z, 'arac', b.yon), bas); await bekle(1500);
  await s.evaluate(() => window.__meslek.taksi.musteriYanina()); await bekle(7000);
  t = await s.evaluate(() => window.__meslek.taksi.durum());
  adim(!!t.sefer && t.sefer.taksimetre >= 45 && t.sefer.taksimetre < 48, 'yeni taksi tarifesi: açılış 45 ₺ (eskiden yüksek)', `${t.sefer?.taksimetre} ₺ (eski ${eskiTaksimetre} ₺)`);
  const eski3 = await durum(s); // kayıt sürekli
  adim(eski3.kayit.sahip.includes('taksi'), 'sahiplik kaydı yazıldı', JSON.stringify(eski3.kayit.sahip));
  await s.__ctx.close();

  // ---------- 3b. işler araca bağlı (yeni oyun, 0 ₺) ----------
  console.log('--- 3b. iş kilitleri (yeni oyun) ---');
  s = await sayfaAc(tar);
  const tablo = await s.evaluate(() => Object.fromEntries(window.__meslek.ekonomi.isTablosu().map((t) => [t.id, t])));
  adim(tablo.taksi.acik && !tablo.tasima.acik && !tablo.tarla.acik && !tablo.hasat.acik && !tablo.yolcu.acik && !tablo.kis.acik && !tablo.av.acik, 'yalnız taksi açık; taşıma, tarla, hasat, yolcu, kış, av kilitli',
    Object.values(tablo).map((t) => `${t.id}:${t.acik ? 'açık' : 'kilit'}`).join(' '));
  const msg = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { yolcu: E.kilitMesaji('yolcu'), av: E.kilitMesaji('av'), kis: E.kilitMesaji('kis'), tasima: E.kilitMesaji('tasima'), taksi: E.kilitMesaji('taksi') }; });
  adim(/Minibüs/.test(msg.yolcu) && /18\.000/.test(msg.yolcu) && /eksik 18\.000/.test(msg.yolcu), 'kilit mesajı: araç adı, fiyat, eksik para', msg.yolcu);
  adim(/tüfe/i.test(msg.av) && /8\.000/.test(msg.av) && /Av Bayii/.test(msg.av), 'av mesajı: tüfek 8.000 ₺, Av Bayii', msg.av);
  adim(/50\.000/.test(msg.kis) && /kamyonet/i.test(msg.tasima) && msg.taksi === null, '4x4 50.000 ₺; taşıma kamyonet ister; taksi kilitsiz', msg.kis + ' | ' + msg.tasima);
  const kz = await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(1500, 'deneme'); return E.kilitMesaji('yolcu'); });
  adim(/eksik 16\.500/.test(kz), 'eksik para bakiyeye göre değişir (1.500 ₺ varken 16.500 ₺ eksik)', kz);
  const sonBildirim = async (re) => (await s.evaluate(() => window.__bildirimler)).filter((b) => re.test(b)).at(-1) ?? '';
  const etk = () => s.evaluate(() => window.__oyun.etkilesim);

  // minibüs durağı: yaya, sahipsiz
  const dur = await s.evaluate(() => window.__sofor.durak());
  await s.evaluate((p) => window.__oyun.testGit(p.x + 3, p.z + 3, 'yaya', p.yon), dur); await bekle(1500);
  adim(/Köy minibüsü/.test(await etk()) && /18\.000/.test(await etk()), 'durakta ipucu: minibüs fiyatı yazar', await etk());
  await s.keyboard.press('KeyF'); await bekle(600);
  adim((await s.evaluate(() => window.__oyun.kip)) === 'yaya' && /Köy yolcu hattı/.test(await sonBildirim(/yolcu hattı/)), 'minibüse binilmez (sahipsiz): bildirim geldi', await sonBildirim(/yolcu hattı/));
  await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(20000, 'deneme'); E.satinAl('minibus'); });
  await bekle(300); await s.keyboard.press('KeyF'); await bekle(800);
  adim((await s.evaluate(() => window.__oyun.kip)) === 'minibus', 'minibüs alınınca binilir', await s.evaluate(() => window.__oyun.kip));

  // 4x4: park yerindeki araç
  await s.evaluate(() => window.__oyun.testGit(0, 0, 'yaya', 0)); // ortadan çık
  const ar = await s.evaluate(() => ({ x: window.__arazi.surus.x, z: window.__arazi.surus.z }));
  await s.evaluate((p) => window.__oyun.testGit(p.x + 2.5, p.z, 'yaya', 0), ar); await bekle(1500);
  adim(/4x4/.test(await etk()) && /50\.000/.test(await etk()), '4x4 yanında ipucu: fiyat yazar', await etk());
  await s.keyboard.press('KeyF'); await bekle(600);
  adim((await s.evaluate(() => window.__oyun.kip)) === 'yaya' && /Kış işleri/.test(await sonBildirim(/Kış işleri/)), '4x4 alınmadan binilmez', await sonBildirim(/Kış işleri/));
  await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(60000, 'deneme'); E.satinAl('kesif'); });
  await bekle(300); await s.keyboard.press('KeyF'); await bekle(800);
  adim((await s.evaluate(() => window.__oyun.kip)) === 'arazi', '4x4 alınınca binilir');

  // av: tüfeksiz açılmaz (kullanıcı yolu), tüfekle açılır
  const av0 = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { once: E.sahipMi('tufek'), ok: window.__avaCikKontrollu() }; });
  adim(!av0.once && av0.ok === false && /Avlanma için/.test(await sonBildirim(/tüfe/i)), '"Ava çık" tüfeksiz açılmaz, bildirim fiyatı söyler', await sonBildirim(/tüfe/i));
  const tuf = await s.evaluate(() => { const E = window.__meslek.ekonomi, once = E.para(); const ok = E.satinAl('tufek'); return { ok, fark: once - E.para(), sahip: E.sahipMi('tufek'), acik: E.isAcikMi('av') }; });
  adim(tuf.ok && tuf.fark === 8000 && tuf.sahip && tuf.acik, 'tüfek 8.000 ₺ karşılığı alındı, av açıldı', JSON.stringify(tuf));
  await s.__ctx.close();

  // tarla: çiftçi işi traktörsüz verilmez
  console.log('--- 3c. tarla çiftçisi (yeni oyun) ---');
  s = await sayfaAc(tar);
  const kb = await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'yaya')); await bekle(4000);
  let td = await s.evaluate(() => window.__tarla?.durum?.());
  for (let i = 0; i < 20 && !td?.ciftciYer; i++) { await bekle(1000); td = await s.evaluate(() => window.__tarla?.durum?.()); }
  adim(!!td?.ciftciYer, 'Karabulak tarlası yüklendi (çiftçi noktası var)', JSON.stringify(td?.ciftciYer));
  if (td?.ciftciYer) {
    await s.evaluate((p) => window.__oyun.testGit(p.x + 1.5, p.z + 1.5, 'yaya', 0), td.ciftciYer); await bekle(1500);
    adim(/F/.test(await s.evaluate(() => window.__oyun.etkilesim)), 'çiftçi yanında etkileşim ipucu var', await s.evaluate(() => window.__oyun.etkilesim));
    await s.keyboard.press('KeyF'); await bekle(500);
    const t1 = await s.evaluate(() => window.__tarla.durum()), b1 = (await s.evaluate(() => window.__bildirimler)).filter((b) => /Bu iş için (traktör|biçerdöver)/.test(b)).at(-1) ?? '';
    adim(!t1.aktifIs && /Bu iş için (traktör|biçerdöver) lazım\. Fiyatı/.test(b1) && /daha biriktirmen gerek/.test(b1), 'traktör yokken iş alınmaz, fiyat ve eksik para yazar', b1);
    await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(40000, 'deneme'); E.satinAl('traktor'); E.satinAl('bicerdover'); });
    await bekle(300); await s.keyboard.press('KeyF'); await bekle(500);
    const t2 = await s.evaluate(() => window.__tarla.durum());
    adim(!!t2.aktifIs, 'araç alınınca çiftçiden iş alınır', JSON.stringify(t2.aktifIs));
  }
  // harita: 4x4 ile git seçeneği yalnız 4x4 alınmışsa (bu sayfada traktör ve biçerdöver alındı, 4x4 alınmadı)
  await s.evaluate(() => window.__oyun.testGit(0, 0, 'yaya', 0));
  await s.keyboard.press('KeyH'); await bekle(1500);
  let sec = await s.evaluate(() => [...(document.getElementById('haritaKip')?.options ?? [])].map((o) => o.value).join(','));
  adim(!/arazi/.test(sec) && sec.length > 0, 'haritada 4x4 seçeneği 4x4 alınmadan yok', sec);
  await s.keyboard.press('Escape'); await bekle(500);
  await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(60000, 'deneme'); E.satinAl('kesif'); });
  await s.keyboard.press('KeyH'); await bekle(1500);
  sec = await s.evaluate(() => [...(document.getElementById('haritaKip')?.options ?? [])].map((o) => o.value).join(','));
  adim(/arazi/.test(sec), 'haritada 4x4 seçeneği alınca çıkar', sec);
  await s.keyboard.press('Escape'); await bekle(300);
  for (const h of s.__hatalar) { console.log('   ', h); hataSay++; }
  await s.__ctx.close();

  // ---------- 3d. keyif özellikleri paralı (yeni oyun) ----------
  console.log('--- 3d. keyif özellikleri (yeni oyun, 0 ₺) ---');
  s = await sayfaAc(tar);
  const KEYIF = ['kayak', 'balon', 'esek', 'at', 'boya', 'plaka', 'ev', 'santiye', 'ledbar'];
  const k0 = await s.evaluate((l) => { const E = window.__meslek.ekonomi, T = Object.fromEntries(E.isTablosu().map((t) => [t.id, t])); return l.map((i) => `${i}:${T[i]?.acik ? 'açık' : 'kilit'}:${T[i]?.fiyat}`); }, KEYIF);
  adim(k0.every((x) => /:kilit:/.test(x)), 'yeni oyunda hepsi kilitli', k0.join(' '));
  adim(k0.join(' ') === 'kayak:kilit:3500 balon:kilit:10000 esek:kilit:2000 at:kilit:7500 boya:kilit:2500 plaka:kilit:3000 ev:kilit:12000 santiye:kilit:20000 ledbar:kilit:2500', 'fiyatlar onaylanan tabloyla aynı');
  const sonB = async (re) => (await s.evaluate(() => window.__bildirimler)).filter((b) => re.test(b)).at(-1) ?? '';
  const etk2 = () => s.evaluate(() => window.__oyun.etkilesim);
  const kipi = () => s.evaluate(() => window.__oyun.kip);
  const para2 = (tl) => s.evaluate((t) => window.__meslek.ekonomi.kazan(t, 'deneme'), tl);
  const al = (id) => s.evaluate((i) => window.__meslek.ekonomi.satinAl(i), id);

  // kayak: Ağrı Dağı kayak yamacı
  const dag = await s.evaluate(async () => (await import('/dag.js')).DAG_NOKTALAR);
  await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'yaya', 0), dag.kayak); await bekle(2500);
  adim(/Kayak takımı/.test(await etk2()) && /3\.500/.test(await etk2()), 'kayak yamacında ipucu fiyat yazar', await etk2());
  await s.keyboard.press('KeyF'); await bekle(500);
  adim((await kipi()) === 'yaya' && /Kayak için/.test(await sonB(/Kayak için/)), 'kayak takılmaz (satın alınmadan)', await sonB(/Kayak için/));
  await para2(4000); await al('kayak'); await bekle(300); await s.keyboard.press('KeyF'); await bekle(800);
  adim((await kipi()) === 'kayak', 'kayak alınınca takılır', await kipi());
  await s.__ctx.close();

  // at ve eşek: Eli Köyü yakınındaki hayvanlar; araç yok, yaya
  s = await sayfaAc(tar);
  await s.evaluate((p) => window.__oyun.testGit(p.x + 6.2 + 1.5, p.z + 6.5, 'yaya', 0), dag.eli); await bekle(3000);
  adim(/7\.500/.test(await etk2()), 'ata yakın: ipucu at fiyatını yazar', await etk2());
  await s.keyboard.press('KeyF'); await bekle(500);
  adim((await kipi()) === 'yaya' && /At binme için At/.test(await sonB(/At binme/)), 'ata binilmez (satın alınmadan)', await sonB(/At binme/));
  await s.evaluate((p) => window.__oyun.testGit(p.x + 15.2 + 1.5, p.z + 9.4, 'yaya', 0), dag.eli); await bekle(2500);
  adim(/2\.000/.test(await etk2()), 'eşeğe yakın: ipucu eşek fiyatını yazar', await etk2());
  await para2(10000); await al('esek'); await bekle(300); await s.keyboard.press('KeyF'); await bekle(800);
  adim((await kipi()) === 'binek', 'eşek alınınca binilir', await kipi());
  await s.__ctx.close();

  // şantiye: kepçe
  s = await sayfaAc(tar);
  const sm = await s.evaluate(async () => (await import('/santiye.js')).SANTIYE_MERKEZ);
  await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'yaya', 0), sm); await bekle(5000); // kip yüklenir
  const kepce = await s.evaluate(() => window.__oyun.santiye.makineler.kepce);
  await s.evaluate((p) => window.__oyun.testGit(p.x + 1.5, p.z, 'yaya', 0), kepce); await bekle(2000);
  adim(/ehliyet/.test(await etk2()) && /20\.000/.test(await etk2()), 'şantiyede ipucu ehliyet fiyatını yazar', await etk2());
  await s.keyboard.press('KeyF'); await bekle(500);
  adim((await kipi()) === 'yaya' && /Şantiye makineleri için/.test(await sonB(/Şantiye makineleri/)), 'makine ehliyetsiz kullanılmaz', await sonB(/Şantiye makineleri/));
  await para2(25000); await al('santiye'); await bekle(300); await s.keyboard.press('KeyF'); await bekle(800);
  adim((await kipi()) === 'santiye', 'ehliyet alınınca makine kullanılır', await kipi());
  await s.__ctx.close();

  // garaj: boya ve plaka
  s = await sayfaAc(tar);
  await s.evaluate(() => window.__garaj.garaj.ac({ kip: 'garaj', tur: 'sedan' })); await bekle(2500);
  const cta = () => s.evaluate(() => document.querySelector('.ag-g-cta')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  adim(/BU ARACI SÜR/.test(await cta()), 'garajda fabrika rengi ve plakası: bedava', await cta());
  await s.evaluate(() => { const b = [...document.querySelectorAll('.ag-g-rk[data-hex]:not(.fabrika)')].find((x) => x.dataset.hex.toLowerCase() !== '#c44d2d'); b.click(); }); await bekle(400);
  adim(/EKSİK · BOYA PAKETİ/.test(await cta()) && /2\.500/.test(await cta()), 'başka renk: boya paketi ister (0 ₺: eksik)', await cta());
  await para2(2500); await bekle(400);
  adim(/^BOYA PAKETİ/.test(await cta()), 'parası yeterse "Boya paketi" düğmesi çıkar', await cta());
  await s.evaluate(() => document.querySelector('.ag-g-cta').click()); await bekle(500);
  adim(await s.evaluate(() => window.__meslek.ekonomi.sahipMi('boya')) && /BU ARACI SÜR/.test(await cta()), 'boya paketi alındı, renk serbest', await cta());
  await s.evaluate(() => { const i = document.querySelector('.ag-g-plaka input'); i.focus(); i.value = '04 ABC 123'; i.dispatchEvent(new Event('input')); }); await bekle(300);
  adim(/EKSİK · ÖZEL PLAKA/.test(await cta()), 'özel plaka yazınca plaka hakkı ister', await cta());
  await s.__ctx.close();

  // telefon: mağaza, kayak görevi, ayarlardaki boya
  s = await sayfaAc(tar);
  await s.evaluate(() => document.getElementById('telBtn').click()); await bekle(500);
  await s.evaluate(() => document.querySelector('#telSekmeler [data-sekme="cuzdan"]').click()); await bekle(300);
  const mg = await s.evaluate(() => [...document.querySelectorAll('[data-magaza]')].map((b) => b.dataset.magaza + (b.disabled ? ':kapalı' : ':açık')));
  adim(mg.length === 9 && mg.every((x) => /:kapalı$/.test(x)), 'mağazada 9 ürün, parasız hepsi kapalı', mg.join(' '));
  await para2(5000); await s.evaluate(() => document.querySelector('#telSekmeler [data-sekme="isler"]').click()); await s.evaluate(() => document.querySelector('#telSekmeler [data-sekme="cuzdan"]').click()); await bekle(300);
  await s.evaluate(() => document.querySelector('[data-magaza="kayak"]').click()); await bekle(400);
  const mg2 = await s.evaluate(() => ({ sahip: window.__meslek.ekonomi.sahipMi('kayak'), para: window.__meslek.ekonomi.para(), yazi: document.getElementById('telIcerik').textContent.includes('Alındı') }));
  adim(mg2.sahip && mg2.para === 1500 && mg2.yazi, 'mağazadan kayak takımı alındı (5.000 → 1.500 ₺)', JSON.stringify(mg2));
  await s.evaluate(() => document.querySelector('#telSekmeler [data-sekme="gorev"]').click()); await bekle(300);
  await s.evaluate(() => document.querySelector('[data-gor="balonTur"]')?.click()); await bekle(500);
  adim(/Balon uçuşu için/.test(await sonB(/Balon uçuşu/)) && /10\.000/.test(await sonB(/Balon uçuşu/)), 'balon turu görevi bilet alınmadan başlamaz', await sonB(/Balon uçuşu/));
  await s.evaluate(() => document.querySelector('#telSekmeler [data-sekme="ayarlar"]').click()); await bekle(300);
  await s.evaluate(() => document.querySelector('.garajRenk')?.click()); await bekle(300);
  adim(/Özel araç rengi için/.test(await sonB(/Özel araç rengi/)), 'telefon ayarlarından boya da kilitli', await sonB(/Özel araç rengi/));
  await s.__ctx.close();

  // 4x4 LED bar
  s = await sayfaAc(tar);
  await para2(60000); await al('kesif');
  const ar2 = await s.evaluate(() => ({ x: window.__arazi.surus.x, z: window.__arazi.surus.z }));
  await s.evaluate((p) => window.__oyun.testGit(p.x + 2.5, p.z, 'yaya', 0), ar2); await bekle(1500);
  await s.keyboard.press('KeyF'); await bekle(1500);
  await s.keyboard.press('KeyN'); await bekle(500);
  adim((await kipi()) === 'arazi' && !(await s.evaluate(() => window.__arazi.ledBar)) && /Ek aydınlatma için/.test(await sonB(/Ek aydınlatma/)), 'LED bar satın alınmadan yanmaz', await sonB(/Ek aydınlatma/));
  await al('ledbar'); await s.keyboard.press('KeyN'); await bekle(500);
  adim(await s.evaluate(() => window.__arazi.ledBar), 'LED bar alınınca yanar');
  await s.__ctx.close();

  // evini düzenle (localhost serbest; ?evucretli ile ücretli denenir)
  s = await sayfaAc(tar);
  await s.goto(`http://localhost:${PORT}/?saat=12&evucretli`); await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  { const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {}); }
  await bekle(1000); await s.evaluate(() => window.__oyun.koyYukle());
  const kd = await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'yaya')); await bekle(4000);
  const ev = await s.evaluate((p) => window.__evBul?.(p.x, p.z), kd);
  adim(!!ev, 'köyde ev bulundu', JSON.stringify(ev));
  if (ev) {
    await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'yaya', p.yon), ev); await bekle(2500);
    await s.keyboard.press('KeyG'); await bekle(600);
    const acik1 = await s.evaluate(() => document.getElementById('evDuzenPanel')?.style.display === 'block');
    adim(!acik1 && /Evini düzenle için Ev düzenleme izni/.test(await sonB(/Evini düzenle/)), 'ev düzenleme izinsiz açılmaz', await sonB(/Evini düzenle/));
    await para2(15000); await al('ev'); await bekle(300); await s.keyboard.press('KeyG'); await bekle(600);
    adim(await s.evaluate(() => document.getElementById('evDuzenPanel')?.style.display === 'block'), 'izin alınınca panel açılır');
  }
  await s.__ctx.close();

  // eski kayıtta kullanılmış özellikler elden alınmaz
  console.log('--- 3e. eski kayıt: kullandığı özellikler kalır ---');
  s = await sayfaAc(tar, {
    agrida_araclar_v1: { sahip: ['sedan', 'kesif'], kazanc: {} },
    agrida_kayit_v1: { para: 4000, gecmis: [], damgalar: ['dogubayazit'], basarimlar: ['slalom-sampiyonu'], gorevler: ['slalom'], saat: 12, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } },
    agrida_binek_v1: { 'eli-esek': { ad: 'Boz Eşek', sevgi: 60 } },
    agrida_koy_duzen_v1: { k1: { duvar: 'tas' } },
    agrida_garaj_v2: { tur: 'sedan', renk: '#2b6396', plaka: '04 AGR 04' },
  });
  d = await s.evaluate(() => { const E = window.__meslek.ekonomi; return Object.fromEntries(['kayak', 'balon', 'esek', 'at', 'boya', 'plaka', 'ev', 'santiye', 'ledbar', 'tufek'].map((i) => [i, E.sahipMi(i)])); });
  adim(d.kayak && d.esek && d.ev && d.boya && !d.at && !d.balon && !d.plaka && !d.santiye && !d.ledbar && !d.tufek, 'kullanılanlar kalır (kayak, eşek, ev, boya); kullanılmayanlar yok', JSON.stringify(d));
  await s.__ctx.close();

  // ---------- 4. eski kayıt (sınırsız para dönemi) ----------
  console.log('--- 4. eski kayıt: 10 milyon ₺, 4x4 ve taksi elinde ---');
  const eskiKayitlar = {
    agrida_araclar_v1: { sahip: ['sedan', 'taksi', 'kamyonet', 'kesif'], kazanc: { taksi: 1234 } }, // surum alanı yok
    agrida_kayit_v1: { para: 10000000, gecmis: [], damgalar: ['dogubayazit'], basarimlar: [], gorevler: [], saat: 12, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } },
  };
  s = await sayfaAc(tar, eskiKayitlar);
  d = await durum(s);
  adim(d.para === 5000, 'bakiye 10.000.000 → 5.000 ₺', `para ${d.para}`);
  adim(d.sedan && d.taksi && d.kamyonet && d.kesif, 'eski kayıttaki araçlar (4x4 dahil) yerinde', JSON.stringify(d.kayit?.sahip));
  adim(d.kayit?.surum === 2 && d.ana?.para === 5000, 'kayıt güncellendi (sürüm 2, ana kayıtta 5.000 ₺)', `ana para ${d.ana?.para}`);
  adim(d.ana?.damgalar?.[0] === 'dogubayazit', 'öteki kayıt alanları bozulmadı (damga)');
  const yazi2 = (await s.evaluate(() => window.__bildirimler)).find((b) => /Sınırsız para kalktı/.test(b)) ?? '';
  adim(/10\.000\.000 ₺ → 5\.000 ₺/.test(yazi2), 'oyuncuya haber verildi', yazi2.slice(0, 100));
  await s.evaluate(() => window.__meslek.ekonomi.kazan(777, 'deneme'));
  await yukle(s); // yeniden yükle: geçiş tek sefer
  d = await durum(s);
  adim(d.para === 5777, 'yeniden yüklemede bakiye tekrar kırpılmadı', `para ${d.para}`);
  await s.__ctx.close();

  console.log('--- 5. eski kayıt, bakiye az ve oyun kaydı yalnız ---');
  s = await sayfaAc(tar, { agrida_araclar_v1: { sahip: ['sedan', 'kesif'], kazanc: {} }, agrida_kayit_v1: { para: 3000, gecmis: [], damgalar: [], basarimlar: [], gorevler: [], saat: 12, ayarlar: {}, garaj: {} } });
  d = await durum(s);
  adim(d.para === 3000 && d.kesif, 'bakiye 3.000 ₺ aynen kalır, 4x4 elde', `para ${d.para}`);
  await s.__ctx.close();

  console.log('--- 5b. eski kayıt: avlanmış oyuncunun tüfeği elinden alınmaz ---');
  s = await sayfaAc(tar, { agrida_araclar_v1: { sahip: ['sedan'], kazanc: { av: 640 } }, agrida_av_torba_v1: [], agrida_kayit_v1: { para: 4000, gecmis: [], damgalar: ['dogubayazit'], basarimlar: ['avci'], gorevler: [], saat: 12, ayarlar: {}, garaj: {} } });
  d = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { tufek: E.sahipMi('tufek'), minibus: E.sahipMi('minibus'), av: E.isAcikMi('av') }; });
  adim(d.tufek && d.av && !d.minibus, 'avlanmış eski oyuncuda tüfek kalır; minibüs (kanıtsız) kalmaz', JSON.stringify(d));
  await s.__ctx.close();
  s = await sayfaAc(tar, { agrida_araclar_v1: { sahip: ['sedan'], kazanc: { taksi: 100 } }, agrida_kayit_v1: { para: 4000, gecmis: [], damgalar: ['dogubayazit'], basarimlar: [], gorevler: [], saat: 12, ayarlar: {}, garaj: {} } });
  d = await s.evaluate(() => window.__meslek.ekonomi.sahipMi('tufek'));
  adim(d === false, 'hiç avlanmamış eski oyuncuda tüfek yok', String(d));
  await s.__ctx.close();

  console.log('--- 6. araclar kaydı yok, ama oyun kaydında iz var (en eski sürüm) ---');
  s = await sayfaAc(tar, { agrida_kayit_v1: { para: 1000000, gecmis: [], damgalar: ['dogubayazit'], basarimlar: [], gorevler: [], saat: 12, ayarlar: {}, garaj: {} } });
  d = await durum(s);
  adim(d.para === 5000 && d.kesif, 'bakiye kırpılır, 4x4 elden alınmaz', `para ${d.para} · ${JSON.stringify(d.kayit?.sahip)}`);
  const hepsi = [];
  for (const sy of [s]) hepsi.push(...sy.__hatalar);
  await s.__ctx.close();
  for (const h of hepsi) { console.log('   ', h); hataSay++; }
  console.log(hataSay ? `TOPLAM: ${hataSay} hata` : 'TOPLAM: hata yok');
} finally { await tar?.close(); sunucu.kill(); }
