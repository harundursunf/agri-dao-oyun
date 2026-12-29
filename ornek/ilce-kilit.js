// İlçe kilidi (Harun, 2026-12-28): oyuncunun başladığı ilçe bedava, öbür yedisi kilitli; her biri bir kez ILCE_UCRET ödenince hep açık kalır.
// Başka dosyayı içe aktarmaz: ilce.js'ten bile önce okunur (acilis.js "Oyun nereden başlasın?" sorusunu oyun yüklenmeden sorar).
//   basSorulsunMu()  → başlangıç ilçesi daha seçilmedi mi        basSec(id) → başlangıcı yazar, o ilçe açık gelir
//   basIlce()        → başlangıç ilçesi ya da null               yeniSecildi() → soru bu açılışta mı cevaplandı (menü soruyu yinelemesin)
//   ilceAcikMi(id)   → girilebilir mi                            ilceAcYaz(id) → kilidi kalıcı açar; parayı ekonomi.js ilceAl düşer, onu çağır
// Kayıt: localStorage 'agrida_ilceler_v1' = { surum: 1, bas: 'hamur', acik: ['hamur', 'tutak'] }
// Her yer açık sayılır, soru da sorulmaz: deneme tarayıcısı (navigator.webdriver), ?hepsiacik, depolaması kapalı tarayıcı (para da saklanamaz).
// Kaydı olmayan ortamda (tarayıcısız denemeler) ilceAcikMi yine true döner; oyuncuda kayıt, soru yüzünden hep vardır.
export const ILCE_UCRET = 5000;
export const KILIT_KAYIT = 'agrida_ilceler_v1';

const depoCalisir = () => { try { localStorage.setItem(KILIT_KAYIT + '_dene', '1'); localStorage.removeItem(KILIT_KAYIT + '_dene'); return true; } catch { return false; } };
const HEPSI = !!globalThis.navigator?.webdriver || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('hepsiacik')) || !depoCalisir();
function oku() {
  try { const v = JSON.parse(localStorage.getItem(KILIT_KAYIT) ?? 'null'); if (typeof v?.bas === 'string' && Array.isArray(v.acik)) return v; } catch { /* bozuk kayıt: soru yeniden sorulur */ }
  return null;
}
let kayit = oku(), yeni = false;
const yaz = () => { try { localStorage.setItem(KILIT_KAYIT, JSON.stringify(kayit)); } catch { /* dolu depo: bu açılışta geçerli */ } };

export const basSorulsunMu = () => !HEPSI && !kayit;
export const basIlce = () => (HEPSI ? null : kayit?.bas ?? null);
export const yeniSecildi = () => yeni;
export const ilceAcikMi = (id) => HEPSI || !kayit || id === kayit.bas || kayit.acik.includes(id);
export function basSec(id) { kayit = { surum: 1, bas: id, acik: [id] }; yeni = true; yaz(); }
export function ilceAcYaz(id) { if (ilceAcikMi(id)) return; kayit.acik.push(id); yaz(); }
