// Oyun ekonomisi: para (tek kaynak: isler.para; kaydı oyunUi.kaydet), araç sahipliği ve araç fiyatları.
// Fiyatlar oyun içi değerlerdir (gerçek piyasa fiyatı değildir); kazançlarla dengelenmiştir: bir köy seferi ~500–1.500 ₺,
// kurye işi ~100–300 ₺, taksi seferi ~100–400 ₺ → ilk araç alımı ~15–25 dakikalık oyunla.
// Arayüz (ctx.ekonomi): para(), harca(tl) → bool, kazan(tl, neden), sahipMi(tur), satinAl(tur) → bool, fiyat(tur),
//   aracListesi() → [{ tur, ad, fiyat, sahip }], degisince(fn) → kaldırma işlevi (garaj ve telefon güncel kalsın)
// Kayıt: localStorage 'agrida_araclar_v1' = { surum: 2, sahip: ['sedan', ...], kazanc: { neden: toplam } }
// Yeni oyun: 0 ₺, yalnız eski taksi (sedan). surum yoksa kayıt eski (sınırsız para dönemi): bakiye en çok ESKI_BAKIYE_SINIRI olur,
// elindeki araçlar (4x4 dahil) kalır.
import { ARAC_TURLERI } from './araclar-modeller.js';

export const ARAC_KAYIT = 'agrida_araclar_v1';
const HEPSI_ACIK = typeof location !== 'undefined' && new URLSearchParams(location.search).has('hepsiacik');
const KAYIT_SURUM = 2;
export const ESKI_BAKIYE_SINIRI = 5000; // sınırsız paradan kalan bakiye, eski kayıt ilk açılışta buna indirilir (kullanıcı kararı 2026-12-20)
const ANA_KAYIT = 'agrida_kayit_v1'; // oyun-ui.js kaydı: varsa oyuncu daha önce oynamıştır
export const ARAC_FIYAT = { sedan: 0, hatchback: 6000, kamyonet: 9000, panelvan: 11000, taksi: 12000, traktor: 15000, minibus: 18000, bicerdover: 25000, spor: 40000, luks: 60000, sportif: 30000, motor: 35000, suv: 45000, enduro: 22000, hiper: 55000, kesif: 50000 }; // sedan: baştan oyuncunun (eski taksi); kesif (4x4): artık bedava değil, en üst basamak

// oyun kaydında (agrida_kayit_v1) oynanmış iz var mı: yeni oyuncu ile eski oyuncuyu ayırır
// Araç dışı satın alınanlar (kayıtta aynı 'sahip' listesinde durur). Fiyatlar oyun içi.
export const ESYA = { tufek: { ad: 'Av tüfeği', fiyat: 8000, nereden: "Av Bayii'nden" } };
// İş → ona yarayan araç/eşya (sahip: bunlardan biri yeter; oner: kilit mesajında önerilen). Köy işleri araca bağlı (omurga kararı 2026-12-20).
// 'kis': kış işleri sonraki sohbette gelecek; tablo hazır, iş noktaları bu kimlikle çağırır.
export const IS_ARAC = {
  tasima: { ad: 'Köyden ürün taşıma', sahip: ['kamyonet', 'panelvan'], oner: 'kamyonet' },
  tarla: { ad: 'Tarla işi', sahip: ['traktor'], oner: 'traktor' },
  hasat: { ad: 'Hasat', sahip: ['bicerdover'], oner: 'bicerdover' },
  yolcu: { ad: 'Köy yolcu hattı', sahip: ['minibus'], oner: 'minibus' },
  kis: { ad: 'Kış işleri', sahip: ['kesif'], oner: 'kesif' },
  av: { ad: 'Avlanma', sahip: ['tufek'], oner: 'tufek' },
  taksi: { ad: 'Taksi', sahip: ['sedan', 'taksi'], oner: 'taksi' },
};
// Eski kayıtta (sınırsız para dönemi, her şey bedavaydı) kullanıldığı kanıtlanan eşyalar elden alınmaz.
function eskiKullanim(kazanc) {
  const var_ = (k) => { try { return localStorage.getItem(k) !== null; } catch { return false; } };
  const hak = [];
  if (var_('agrida_av_torba_v1') || var_('agrida_av_fisek_v1') || var_('agrida_av_baslangic_v1') || (kazanc?.av ?? 0) > 0) hak.push('tufek'); // avlanmış
  return hak;
}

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
      const f = api.fiyat(tur);
      if (!api.harca(f)) { bildir(`Yetersiz bakiye: ${TL(f)} gerekli (bakiye ${TL(api.para())})`); return false; }
      kayit.sahip.push(tur); yaz(); haber();
      bildir(`${api.ad(tur)} satın alındı · −${TL(f)}`);
      return true;
    },
    aracListesi: () => ARAC_TURLERI.map((a) => ({ tur: a.tur, ad: a.ad, fiyat: api.fiyat(a.tur), sahip: api.sahipMi(a.tur) })),
    kazancOzeti: () => ({ ...kayit.kazanc }),
    // ---- iş kilidi: iş noktaları (tarla çiftçisi, minibüs durağı, ava çık…) işi başlatmadan önce sorar ----
    isAcikMi: (is) => { const t = IS_ARAC[is]; return !t || t.sahip.some((x) => api.sahipMi(x)); },
    // kilitliyse "Köy yolcu hattı için Köy Minibüsü lazım · 18.000 ₺ · eksik 17.000 ₺ · Garaj'dan (K) al", açıksa null
    kilitMesaji(is) {
      if (api.isAcikMi(is)) return null;
      const t = IS_ARAC[is], f = api.fiyat(t.oner), eksik = Math.max(0, f - api.para());
      const nereden = ESYA[t.oner]?.nereden ?? "Garaj'dan (K)";
      return `${t.ad} için ${api.ad(t.oner)} lazım · ${TL(f)} · ${eksik > 0 ? `eksik ${TL(eksik)}` : 'paran yetiyor'} · ${nereden} al`;
    },
    kilitBildir(is) { const m = api.kilitMesaji(is); if (m) bildir(m); return !m; }, // açıksa true; kilitliyse mesajı gösterir ve false
    isTablosu: () => Object.entries(IS_ARAC).map(([id, t]) => ({ id, ad: t.ad, gerekli: api.ad(t.oner), fiyat: api.fiyat(t.oner), acik: api.isAcikMi(id) })),
    degisince(fn) { dinleyiciler.add(fn); return () => dinleyiciler.delete(fn); },
  };
  return api;
}
