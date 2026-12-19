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
