// Telefondaki sürüş ekranı: oyuncunun Ayarlar'dan seçtiği görünüm. Yalnız dokunmatikte; araba, 4x4 ve minibüs sürerken geçerlidir
// (yürüyüş, hayvan, iş makinesi üçünde de aynı). Seçim telefonda saklanır, değişince sayfa yenilenmez.
//   Görünüşler: ekran-telefon.css (html[data-ekran]) · düğmeler ve direksiyon: dokunmatik.js · küçük haritanın biçimi: harita-tema.js
//   Deneme: ?ekran=sade
const ANAHTAR = 'agri_telefon_ekran';
export const EKRANLAR = [ // ilki, ilk açana gelen
  { kod: 'araba', ad: 'Arabanın direksiyonu', alt: 'Bindiğin arabanınki' },
  { kod: 'sade', ad: 'Boş ekran', alt: 'Yol görünsün' },
  { kod: 'buyuk', ad: 'Büyük direksiyon', alt: 'Hız direksiyonun içinde' },
];
const gecerli = (k) => EKRANLAR.some((e) => e.kod === k), dinleyen = new Set();
let secili = null;
export function ekranAl() {
  if (secili === null) {
    try { secili = new URLSearchParams(location.search).get('ekran') ?? localStorage.getItem(ANAHTAR); } catch { /* depolama kapalı */ }
    if (!gecerli(secili)) secili = EKRANLAR[0].kod;
  }
  return secili;
}
export function ekranSec(kod) {
  if (!gecerli(kod) || kod === ekranAl()) return;
  secili = kod; try { localStorage.setItem(ANAHTAR, kod); } catch { /* bu oturumda geçerli */ }
  for (const f of dinleyen) f(kod);
}
export const ekranDinle = (f) => { dinleyen.add(f); };
// Telefonda klavye yok: yazıdaki tuş adları, "Bırak (X)" gibi, çıkarılır (iş kartları; meslek-ortak.js, sofor.js)
export const tussuz = (html) => (globalThis.document?.documentElement?.classList?.contains?.('dok-acik') ? html.replace(/ \((?:[A-Z]|1\/2\/3)\)/g, '') : html);

// ---- direksiyon ----
// Simit iki yana birer buçuk tur döner (±540°). Dururken tekeri sonuna kadar kırmak bütün turu ister; hızlandıkça az çevirmek yeter
// (20 km/sa 325°, 30 km/sa 250°, 50 km/sa 170°, 80 km/sa 137°): park ederken bol tur, yolda küçük hareket.
export const TUR_SON = 540, BOSLUK = 4; // derece; BOSLUK: ortada parmak titremesi teker çevirmesin
export const kilitAci = (hiz) => 132 + 408 * Math.exp(-((Math.abs(hiz || 0) / 7) ** 1.3)); // hiz: m/sn
// Çevirme oranı (0…1). tepe: teker sonuna dayandıktan sonra varılan en büyük açı; geri çevirince teker beklemeden toplanır (fazla çevrilen pay boşa gitmez)
export const dirOran = (aci, hiz, tepe = 0) => (aci < BOSLUK ? 0 : Math.min(1, aci / Math.max(kilitAci(hiz), tepe)));
// Bırakınca ortalanma hızı (derece/sn): uzaktayken hızlı ama göze görünür, ortaya yakın yumuşak; 540°'den ~0,5 sn, 140°'den ~0,25 sn
export const toplanma = (aci) => Math.min(1400, Math.max(420, Math.abs(aci) * 9));
// Simidin resmi: bindiği arabanın kendi modelindeki direksiyon (araclar/direksiyon-resim.mjs çizer). Gidonlu motorlar ve iş makineleri için yedek
const YEDEK = { motor: 'sportif', enduro: 'sportif', hiper: 'sportif', naked: 'sportif', traktor: 'kamyon' };
export const direksiyonResmi = (kip, tur) => { const t = kip === 'arazi' ? 'kesif' : kip === 'minibus' ? 'minibus' : kip === 'santiye' ? 'kamyon' : tur; return `varlik/direksiyon/${YEDEK[t] ?? t ?? 'sedan'}.webp`; };
