// Oyun ekonomisi: para (tek kaynak: isler.para; kaydı oyunUi.kaydet), araç sahipliği ve araç fiyatları.
// Fiyatlar oyun içi değerlerdir (gerçek piyasa fiyatı değildir); kazançlarla dengelenmiştir: bir köy seferi ~500–1.500 ₺,
// kurye işi ~100–300 ₺, taksi seferi ~100–400 ₺ → ilk araç alımı ~15–25 dakikalık oyunla.
// Arayüz (ctx.ekonomi): para(), harca(tl) → bool, kazan(tl, neden), sahipMi(tur), satinAl(tur) → bool, fiyat(tur),
//   aracListesi() → [{ tur, ad, fiyat, sahip }], degisince(fn) → kaldırma işlevi (garaj ve telefon güncel kalsın)
// Kayıt: localStorage 'agrida_araclar_v1' = { sahip: ['sedan', ...], kazanc: { neden: toplam } }
import { ARAC_TURLERI } from './araclar-modeller.js';

export const ARAC_KAYIT = 'agrida_araclar_v1';
const HEPSI_ACIK = typeof location !== 'undefined' && new URLSearchParams(location.search).has('hepsiacik');
// GEÇİCİ (2026-12-15, kullanıcı isteği: araçları satın alıp denemek için): sınırsız para. Bakiye 1 milyonun altına inince
// 10 milyona tamamlanır; satın alma yine bakiyeden düşer (akış denenebilir). Yayından önce kaldırılacak.
const SINIRSIZ_PARA = typeof location === 'undefined' || !new URLSearchParams(location.search).has('gercekpara'); // ?gercekpara: kapalı (para denemeleri)
export const ARAC_FIYAT = { sedan: 0, hatchback: 6000, kamyonet: 9000, panelvan: 11000, taksi: 12000, traktor: 15000, minibus: 18000, bicerdover: 25000, spor: 40000, luks: 60000, sportif: 30000, motor: 35000, suv: 45000, enduro: 22000, hiper: 55000, kesif: 0 }; // kesif: 4x4 baştan oyuncunun (köylere onunla gidilir)

function oku() {
  try { const v = JSON.parse(localStorage.getItem(ARAC_KAYIT) ?? 'null'); if (v && Array.isArray(v.sahip)) return v; } catch {}
  return null;
}

// isler: IsYoneticisi (para burada), kaydet: oyunUi.kaydet, bildir: oyunUi.bildir, mevcutTur: garajda kayıtlı araç
// (ilk açılışta oyuncunun o anki aracı elinden alınmasın: sedanla birlikte sahip sayılır)
export function ekonomiKur({ isler, kaydet = () => {}, bildir = () => {}, mevcutTur = null } = {}) {
  let kayit = oku();
  if (!kayit) {
    kayit = { sahip: ['sedan'], kazanc: {} };
    if (mevcutTur && mevcutTur !== 'sedan' && ARAC_FIYAT[mevcutTur] !== undefined) kayit.sahip.push(mevcutTur);
  }
  kayit.kazanc ??= {};
  if (!kayit.sahip.includes('sedan')) kayit.sahip.unshift('sedan');
  if (!kayit.sahip.includes('kesif')) kayit.sahip.push('kesif');
  const yaz = () => { try { localStorage.setItem(ARAC_KAYIT, JSON.stringify(kayit)); } catch {} };
  yaz();
  const dinleyiciler = new Set();
  const haber = () => { for (const f of dinleyiciler) { try { f(api); } catch {} } };
  const TL = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`;

  const doldur = () => { if (SINIRSIZ_PARA && (isler.para || 0) < 1e6) { isler.para = 1e7; return true; } return false; };
  if (doldur()) kaydet();
  const api = {
    para: () => { doldur(); return Math.round(isler.para || 0); },
    harca(tl) {
      tl = Math.max(0, Math.round(tl || 0));
      doldur();
      if ((isler.para || 0) < tl) return false;
      isler.para -= tl; doldur(); kaydet(); haber();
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
    fiyat: (tur) => ARAC_FIYAT[tur] ?? 10000,
    satinAl(tur) {
      if (api.sahipMi(tur)) return true;
      const f = api.fiyat(tur);
      if (!api.harca(f)) { bildir(`Yetersiz bakiye: ${TL(f)} gerekli (bakiye ${TL(api.para())})`); return false; }
      kayit.sahip.push(tur); yaz(); haber();
      const ad = ARAC_TURLERI.find((a) => a.tur === tur)?.ad ?? tur;
      bildir(`${ad} satın alındı · −${TL(f)}`);
      return true;
    },
    aracListesi: () => ARAC_TURLERI.map((a) => ({ tur: a.tur, ad: a.ad, fiyat: api.fiyat(a.tur), sahip: api.sahipMi(a.tur) })),
    kazancOzeti: () => ({ ...kayit.kazanc }),
    degisince(fn) { dinleyiciler.add(fn); return () => dinleyiciler.delete(fn); },
  };
  return api;
}
