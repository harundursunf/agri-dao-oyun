// Oyun ekonomisi: para (tek kaynak: isler.para; kaydı oyunUi.kaydet), araç sahipliği ve araç fiyatları.
// Fiyatlar oyun içi değerlerdir (gerçek piyasa fiyatı değildir); kazançlarla dengelenmiştir: bir köy seferi ~500–1.500 ₺,
// kurye işi ~100–300 ₺, taksi seferi ~100–400 ₺ → ilk araç alımı ~15–25 dakikalık oyunla.
// Arayüz (ctx.ekonomi): para(), harca(tl) → bool, kazan(tl, neden), sahipMi(tur), satinAl(tur) → bool, fiyat(tur),
//   ilceAl(id, ad) → bool (kilitli ilçeyi açar), aracListesi() → [{ tur, ad, fiyat, sahip }], degisince(fn) → kaldırma işlevi (garaj ve telefon güncel kalsın)
// Kayıt: localStorage 'agrida_araclar_v1' = { surum: 2, sahip: ['sedan', ...], kazanc: { neden: toplam } }
// Yeni oyun: 0 ₺, yalnız eski taksi (sedan). surum yoksa kayıt eski (sınırsız para dönemi): bakiye en çok ESKI_BAKIYE_SINIRI olur,
// elindeki araçlar (4x4 dahil) kalır.
import { ARAC_TURLERI } from './araclar-modeller.js';
import { ILCE_UCRET, ilceAcYaz, ilceAcikMi } from './ilce-kilit.js';

export const ARAC_KAYIT = 'agrida_araclar_v1';
const HEPSI_ACIK = typeof location !== 'undefined' && new URLSearchParams(location.search).has('hepsiacik');
const KAYIT_SURUM = 2;
export const ESKI_BAKIYE_SINIRI = 5000; // sınırsız paradan kalan bakiye, eski kayıt ilk açılışta buna indirilir (kullanıcı kararı 2026-12-20)
const ANA_KAYIT = 'agrida_kayit_v1'; // oyun-ui.js kaydı: varsa oyuncu daha önce oynamıştır
export const ARAC_FIYAT = { sedan: 0, station: 4500, hatchback: 6000, kamyonet: 9000, panelvan: 11000, taksi: 12000, traktor: 15000, minibus: 18000, bicerdover: 25000, spor: 40000, luks: 60000, buyuksuv: 75000, sportif: 30000, makam: 32000, pikap: 28000, kamyon: 22000, otobus: 48000, motor: 35000, suv: 45000, enduro: 22000, naked: 28000, hiper: 55000, kesif: 50000 }; // sedan: baştan oyuncunun (eski taksi); kesif (4x4): artık bedava değil, en üst basamak

// Araç dışı satın alınanlar (kayıtta aynı 'sahip' listesinde durur). Fiyatlar oyun içi.
const MAGAZA = "Telefon › Cüzdan'dan"; // mağaza: telefonun Cüzdan sekmesi (mag: true olanlar orada satılır)
export const ESYA = {
  tufek: { ad: 'Av tüfeği', fiyat: 8000, nereden: "Av Bayii'nden" },
  kayak: { ad: 'Kayak takımı', fiyat: 3500, nereden: MAGAZA, mag: true },
  balon: { ad: 'Sıcak hava balonu (bilet)', fiyat: 10000, nereden: MAGAZA, mag: true },
  esek: { ad: 'Eşek ve katır', fiyat: 2000, nereden: MAGAZA, mag: true },
  at: { ad: 'At', fiyat: 7500, nereden: MAGAZA, mag: true },
  boya: { ad: 'Boya paketi (10 renk + özel renk)', fiyat: 2500, nereden: MAGAZA, mag: true },
  plaka: { ad: 'Özel plaka hakkı', fiyat: 3000, nereden: MAGAZA, mag: true },
  ev: { ad: 'Ev düzenleme izni', fiyat: 12000, nereden: MAGAZA, mag: true },
  santiye: { ad: 'Şantiye makinesi ehliyeti', fiyat: 20000, nereden: MAGAZA, mag: true },
  ledbar: { ad: '4x4 LED bar', fiyat: 2500, nereden: MAGAZA, mag: true },
  vinc: { ad: '4x4 vinci', fiyat: 6000, nereden: MAGAZA, mag: true, gerek: 'kesif' }, // araç kurtarma işini açar (kurtarma.js); önce 4x4 alınır
};
// İş → ona yarayan araç/eşya (sahip: bunlardan biri yeter; oner: kilit mesajında önerilen). Köy işleri araca bağlı (omurga kararı 2026-12-20).
// once: bu da gerekir (vinç 4x4'e takılır: kilit cümlesi ikisini birlikte söyler).
export const IS_ARAC = {
  tasima: { ad: 'Köyden ürün taşıma', sahip: ['kamyonet', 'panelvan', 'pikap', 'kamyon'], oner: 'kamyonet' },
  tarla: { ad: 'Tarla işi', sahip: ['traktor'], oner: 'traktor' },
  hasat: { ad: 'Hasat', sahip: ['bicerdover'], oner: 'bicerdover' },
  yolcu: { ad: 'Köy yolcu hattı', sahip: ['minibus'], oner: 'minibus' },
  kis: { ad: 'Kış işleri', sahip: ['kesif'], oner: 'kesif' },
  cekme: { ad: 'Araç kurtarma', sahip: ['vinc'], oner: 'vinc', once: 'kesif' },
  av: { ad: 'Avlanma', sahip: ['tufek'], oner: 'tufek' },
  taksi: { ad: 'Taksi', sahip: ['sedan', 'taksi'], oner: 'taksi' },
  // keyif ve iş açan özellikler (eşya olarak satın alınır)
  kayak: { ad: 'Kayak', sahip: ['kayak'], oner: 'kayak' },
  balon: { ad: 'Balon uçuşu', sahip: ['balon'], oner: 'balon' },
  esek: { ad: 'Eşek / katır binme', sahip: ['esek'], oner: 'esek' },
  at: { ad: 'At binme', sahip: ['at'], oner: 'at' },
  boya: { ad: 'Özel araç rengi', sahip: ['boya'], oner: 'boya' },
  plaka: { ad: 'Özel plaka yazısı', sahip: ['plaka'], oner: 'plaka' },
  ev: { ad: 'Evini düzenle', sahip: ['ev'], oner: 'ev' },
  santiye: { ad: 'Şantiye makineleri', sahip: ['santiye'], oner: 'santiye' },
  ledbar: { ad: 'Ek aydınlatma', sahip: ['ledbar'], oner: 'ledbar' },
};
// Eski kayıtta (sınırsız para dönemi, her şey bedavaydı) kullanıldığı kanıtlanan eşyalar elden alınmaz.
function eskiKullanim(kazanc) {
  const oku_ = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
  const ana = oku_(ANA_KAYIT) ?? {}, hak = [];
  const tamam = (g, b) => (ana.gorevler ?? []).includes(g) || (ana.basarimlar ?? []).includes(b);
  if (oku_('agrida_av_torba_v1') !== null || oku_('agrida_av_fisek_v1') !== null || oku_('agrida_av_baslangic_v1') !== null || (kazanc?.av ?? 0) > 0) hak.push('tufek'); // avlanmış
  if (tamam('slalom', 'slalom-sampiyonu')) hak.push('kayak');
  if (tamam('balonTur', 'balon-kaptani')) hak.push('balon');
  const binek = oku_('agrida_binek_v1') ?? {}; // beslenen / binilen hayvanlar kaydı
  if (Object.keys(binek).some((id) => /esek|katir/.test(id))) hak.push('esek');
  if (Object.keys(binek).some((id) => !/esek|katir/.test(id))) hak.push('at');
  if (Object.keys(oku_('agrida_koy_duzen_v1') ?? {}).length) hak.push('ev'); // bu cihazda evini düzenlemiş
  { // araç boyası ve plakası fabrikadan farklıysa kullanılmıştır
    const g = oku_('agrida_garaj_v2'), bilgi = g && ARAC_TURLERI.find((a) => a.tur === g.tur);
    const kg = ana.garaj ?? {};
    if ((bilgi && g.renk && String(g.renk).toLowerCase() !== String(bilgi.varsayilanRenk).toLowerCase()) || (kg.renk && String(kg.renk).toLowerCase() !== '#d9842b')) hak.push('boya');
    if ((bilgi && g.plaka && g.plaka !== bilgi.varsayilanPlaka && !(g.tur === 'taksi' && String(g.plaka).startsWith('04 T '))) || (kg.plaka && kg.plaka !== '04 AGR 04')) hak.push('plaka');
  }
  // kanıtı olmayanlar (şantiye ehliyeti, LED bar) verilmez: kullanıldığı hiçbir yere yazılmıyordu
  return hak;
}

// oyun kaydında (agrida_kayit_v1) oynanmış iz var mı: yeni oyuncu ile eski oyuncuyu ayırır
function oynanmisKayit() {
  try {
    const v = JSON.parse(localStorage.getItem(ANA_KAYIT) ?? 'null');
    return !!v && ((v.para || 0) > 0 || v.gecmis?.length > 0 || v.damgalar?.length > 0 || v.basarimlar?.length > 0 || v.gorevler?.length > 0);
  } catch { return false; }
}

function oku() {
  try { const v = JSON.parse(localStorage.getItem(ARAC_KAYIT) ?? 'null'); if (v && Array.isArray(v.sahip)) return v; } catch {}
  return null;
}

// isler: IsYoneticisi (para burada), kaydet: oyunUi.kaydet, bildir: oyunUi.bildir, mevcutTur: garajda kayıtlı araç
// (ilk açılışta oyuncunun o anki aracı elinden alınmasın: sedanla birlikte sahip sayılır)
export function ekonomiKur({ isler, kaydet = () => {}, bildir = () => {}, mevcutTur = null } = {}) {
  let kayit = oku();
  const kayitVardi = !!kayit;
  if (!kayit) {
    kayit = { sahip: ['sedan'], kazanc: {} };
    // ekonomi kaydı yok ama oyun kaydında oynanmış iz var (ekonomiden önceki sürüm): o anki aracı elinden alınmasın
    if (oynanmisKayit() && mevcutTur && mevcutTur !== 'sedan' && ARAC_FIYAT[mevcutTur] !== undefined) kayit.sahip.push(mevcutTur);
  }
  kayit.kazanc ??= {};
  if (!kayit.sahip.includes('sedan')) kayit.sahip.unshift('sedan');
  // eski kayıt: sınırsız para dönemi (surum yok). Yeni oyun (kayıt yok, oyun kaydında iz yok) bunların hiçbirini almaz
  const eskiKayit = kayitVardi ? (kayit.surum ?? 1) < KAYIT_SURUM : oynanmisKayit();
  if (eskiKayit && !kayit.sahip.includes('kesif')) kayit.sahip.push('kesif'); // 4x4 eskiden bedavaydı: eski oyuncudan alınmaz
  if (eskiKayit) for (const h of eskiKullanim(kayit.kazanc)) if (!kayit.sahip.includes(h)) kayit.sahip.push(h); // kullandığı eşyalar kalır
  let bakiyeIndirildi = null;
  if (eskiKayit) { // bakiye en çok ESKI_BAKIYE_SINIRI (daha azsa dokunulmaz)
    const para = Math.round(isler.para || 0);
    if (para > ESKI_BAKIYE_SINIRI) { bakiyeIndirildi = para; isler.para = ESKI_BAKIYE_SINIRI; }
  }
  kayit.surum = KAYIT_SURUM;
  const yaz = () => { try { localStorage.setItem(ARAC_KAYIT, JSON.stringify(kayit)); } catch {} };
  yaz();
  const dinleyiciler = new Set();
  const haber = () => { for (const f of dinleyiciler) { try { f(api); } catch {} } };
  const TL = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`;

  if (bakiyeIndirildi !== null) { // geçiş tek sefer: kayıt hemen yazılır, oyuncuya haber verilir
    kaydet();
    setTimeout(() => bildir(`Sınırsız para kalktı: bakiye ${TL(bakiyeIndirildi)} → ${TL(ESKI_BAKIYE_SINIRI)} · araçların yerinde`), 2500);
  }
  const api = {
    para: () => Math.round(isler.para || 0),
    harca(tl) {
      tl = Math.max(0, Math.round(tl || 0));
      if ((isler.para || 0) < tl) return false;
      isler.para -= tl; kaydet(); haber();
      return true;
    },
    kazan(tl, neden = 'diger') {
      tl = Math.round(tl || 0); if (!tl) return 0;
      isler.para = (isler.para || 0) + tl;
      kayit.kazanc[neden] = (kayit.kazanc[neden] ?? 0) + tl; yaz();
      kaydet(); haber();
      return tl;
    },
    sahipMi: (tur) => kayit.sahip.includes(tur) || HEPSI_ACIK, // ?hepsiacik: deneme için bütün araçlar açık (kayda yazılmaz)
    fiyat: (tur) => ARAC_FIYAT[tur] ?? ESYA[tur]?.fiyat ?? 10000,
    ad: (tur) => ARAC_TURLERI.find((a) => a.tur === tur)?.ad ?? ESYA[tur]?.ad ?? tur,
    satinAl(tur) {
      if (api.sahipMi(tur)) return true;
      const gerek = ESYA[tur]?.gerek;
      if (gerek && !api.sahipMi(gerek)) { bildir(`${api.ad(tur)} için önce ${api.ad(gerek)} lazım (${TL(api.fiyat(gerek))})`); return false; }
      const f = api.fiyat(tur);
      if (!api.harca(f)) { bildir(`Yetersiz bakiye: ${TL(f)} gerekli (bakiye ${TL(api.para())})`); return false; }
      kayit.sahip.push(tur); yaz(); haber();
      bildir(`${api.ad(tur)} satın alındı · −${TL(f)}`);
      return true;
    },
    ilceAl(id, ad) { // kilitli ilçeyi açar (ilce-kilit.js): bir kez ödenir
      if (ilceAcikMi(id)) return true;
      if (!api.harca(ILCE_UCRET)) { bildir(`Yetersiz bakiye: ${TL(ILCE_UCRET)} gerekli (bakiye ${TL(api.para())})`); return false; }
      ilceAcYaz(id); haber(); bildir(`${ad} açıldı · −${TL(ILCE_UCRET)}`);
      return true;
    },
    aracListesi: () => ARAC_TURLERI.map((a) => ({ tur: a.tur, ad: a.ad, fiyat: api.fiyat(a.tur), sahip: api.sahipMi(a.tur) })),
    kazancOzeti: () => ({ ...kayit.kazanc }),
    // ---- iş kilidi: iş noktaları (tarla çiftçisi, minibüs durağı, ava çık…) işi başlatmadan önce sorar ----
    isAcikMi: (is) => { const t = IS_ARAC[is]; return !t || (t.sahip.some((x) => api.sahipMi(x)) && (!t.once || api.sahipMi(t.once))); },
    // kilitli işin eksikleri: önce gereken (4x4) + önerilen (vinç); fiyat toplamı
    _eksik(is) { const t = IS_ARAC[is], L = [t.once && !api.sahipMi(t.once) ? t.once : null, t.sahip.some((x) => api.sahipMi(x)) ? null : t.oner].filter(Boolean); return { L, f: L.reduce((a, x) => a + api.fiyat(x), 0) }; },
    // kilitliyse "Köy yolcu hattı için Köy Minibüsü lazım · 18.000 ₺ · eksik 17.000 ₺ · Garaj'dan (K) al", açıksa null
    kilitMesaji(is) {
      if (api.isAcikMi(is)) return null;
      const t = IS_ARAC[is], { L, f } = api._eksik(is), eksik = Math.max(0, f - api.para());
      const nereden = ESYA[L[0]]?.nereden ?? "Garaj'dan (K)";
      return `${t.ad} için ${L.map((x) => api.ad(x)).join(' ve ')} lazım · ${TL(f)} · ${eksik > 0 ? `eksik ${TL(eksik)}` : 'paran yetiyor'} · ${nereden} al`;
    },
    kilitBildir(is) { const m = api.kilitMesaji(is); if (m) bildir(m); return !m; }, // açıksa true; kilitliyse mesajı gösterir ve false
    isBildir(is) { const m = api.isMesaji(is); if (m) bildir(m); return !m; }, // iş noktası cümlesiyle: açıksa true; kilitliyse cümleyi gösterir ve false
    // iş noktalarının (is-noktasi.js) kilit cümlesi: "Bu iş için kamyonet lazım. Fiyatı 9.000 ₺, 3.400 ₺ daha biriktirmen gerek." Açıksa null
    isMesaji(is) {
      if (api.isAcikMi(is)) return null;
      const { L, f } = api._eksik(is), eksik = Math.max(0, f - api.para());
      const kisa = (x) => api.ad(x).split(' / ')[0].replace(/\s*\(.*\)/, '').toLocaleLowerCase('tr-TR');
      const arac = L.length > 1 ? `${kisa(L[0])} ve ${kisa(L[1])}` : kisa(L[0]);
      return `Bu iş için ${arac} lazım. ${L.length > 1 ? 'Toplam fiyatı' : 'Fiyatı'} ${TL(f)}, ${eksik > 0 ? `${TL(eksik)} daha biriktirmen gerek.` : `paran yetiyor: ${ESYA[L[0]]?.nereden ?? "Garaj'dan (K)"} al.`}`;
    },
    // telefon mağazası: araç dışı, mağazadan alınan eşyalar
    magaza: () => Object.entries(ESYA).filter(([, e]) => e.mag).map(([id, e]) => ({ id, ad: e.ad, fiyat: e.fiyat, sahip: api.sahipMi(id), gerek: e.gerek && !api.sahipMi(e.gerek) ? api.ad(e.gerek) : null })),
    isTablosu: () => Object.entries(IS_ARAC).map(([id, t]) => ({ id, ad: t.ad, gerekli: api.ad(t.oner), fiyat: api.fiyat(t.oner), acik: api.isAcikMi(id) })),
    degisince(fn) { dinleyiciler.add(fn); return () => dinleyiciler.delete(fn); },
  };
  return api;
}
