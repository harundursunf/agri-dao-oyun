// Oyun arayüzü katmanı: Telefon (T), kurye yol gösterme (3B yön okları + parlayan hedef halkası +
// dönüş bilgisi + teslimat fişi), pasaport damgaları, başarımlar, localStorage kayıt, açılış menüsü ve duraklatma (Esc; aynı ekran).
// Menünün görünüşü: ekran-menu.css. Akış: Başla → ilçe → saat, mevsim, zaman akışı → oyun; kayıt varsa Devam et tek dokunuşta kaldığı yerden.
import { DOGU, ILCE, ILCE_AD, ILCE_GECIS, ilceAdi, ilceyeGit } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { ilceSecimCiz, girisGorulduMu, girisGoster } from './giris.js'; // ilçe seçimi (şematik harita) ve ilçenin hikâyeli girişi
import { ILCE_UCRET, ilceAcikMi, yeniSecildi } from './ilce-kilit.js'; // başlangıç ilçesi bedava, öbürleri kilitli
import { ILCELER as SEMA } from './ilce-sema.js';
import { DAG_NOKTALAR } from './dag.js';
import { GOREV_LISTE, eldekiSorulsun } from './gorevler.js';
import { KARAKTER_SECENEKLERI, karakterSecimi, karakterSecimiKaydet } from './glb-karakter.js';
import { varsayilanMevsim } from './hava.js';
import { ipucuUnut } from './ipucu.js';
import { temaRenk } from './tema-renk.js';
import { EKRANLAR, ekranAl, ekranSec } from './telefon-ekran.js'; // telefonda sürüş ekranı seçimi

const KAYIT_ANAHTAR = 'agrida_kayit_v1';

export const DAMGA_YERLERI = [
  { id: 'r1382693',     ad: 'İshak Paşa Sarayı',  x: 0,      z: 0,      r: 55 },
  { id: 'w304043708',   ad: 'Eski Bayezıd Camii', x: 277,    z: -91.9,  r: 32 },
  { id: 'w361317175',   ad: 'Ahmed-i Hani',       x: 479.4,  z: 20.1,   r: 35 },
  { id: 'n1502162942',  ad: 'Doğubayazıt Kalesi', x: 323.8,  z: -103.5, r: 48 },
  { id: 'n12862758801', ad: 'Urartu Kaya Mezarı', x: 313.7,  z: -126.1, r: 28 },
  { id: 'w95822701',    ad: 'Eski Doğubayazıt',   x: -287.9, z: 77.8,   r: 65 },
  { id: 'kucukAgri',    ad: 'Küçük Ağrı Zirvesi', x: 24501,  z: -14195, r: 45 }, // agridagi
  { id: 'ahura',        ad: 'Ahura Vadisi',       x: 17420,  z: -23188, r: 60 }, // agridagi: seyir yeri (agridagi-gorev.js)
  { id: 'meteor',       ad: 'Meteor Çukuru',      x: 23473,  z: 11066,  r: 55 },
  { id: 'nuh',          ad: 'Durupınar (Nuh)',    x: 9057,   z: 8858,   r: 120 },
  { id: 'tendurek',     ad: 'Tendürek Zirvesi',   x: -21960, z: 18280,  r: 45 },
];

export const BASARIMLAR = [
  { id: 'ilk-teslimat', ad: 'İlk Teslimat',       aciklama: 'İlk kurye işini tamamla.' },
  { id: 'saray',        ad: 'Saray Ziyaretçisi',  aciklama: 'İshak Paşa Sarayı\'na ulaş.' },
  { id: 'kale',         ad: 'Kale Gözcüsü',       aciklama: 'Doğubayazıt Kalesi\'ne çık.' },
  { id: 'pasaj',        ad: 'Çarşı Esnafı',       aciklama: 'Doğubayazıt pasajlarından birine gir.' },
  { id: 'balon',        ad: 'Gökyüzü Yolcusu',    aciklama: 'Sıcak hava balonuyla havalan.' },
  { id: 'kayak',        ad: 'Ağrı Kayakçısı',     aciklama: '3.900 m üstünde kayak yap.' },
  { id: 'zirve',        ad: '5.137 m Zirve',      aciklama: 'Büyük Ağrı zirvesine ulaş.' },
  { id: 'agridagi-defter', ad: 'Zirve Defteri',   aciklama: 'Büyük Ağrı zirvesinde (5.137 m) zirve defterini imzala.' },
  { id: 'agridagi-kucuk', ad: 'Küçük Ağrı Tırmanışı', aciklama: 'Küçük Ağrı\'nın (3.896 m) eteğinden zirvesine çık ve geri dön.' },
  { id: 'agridagi-seyir', ad: 'Vadinin Kenarında', aciklama: 'Büyük Ağrı\'da Ahura Vadisi\'ne yukarıdan bak.' },
  { id: 'meteor-nuh',   ad: 'Meteor & Durupınar', aciklama: 'Meteor Çukuru veya Durupınar\'ı ziyaret et.' },
  { id: 'taksi-soforu', ad: 'Taksi Şoförü',       aciklama: 'İlk yolcunu güvenle bırak.' },
  { id: 'cay-ustasi',   ad: 'Çay Ustası',         aciklama: 'Tepsiyi dökmeden çarşıda çay servisi yap.' },
  { id: 'rehber',       ad: 'Turist Rehberi',     aciklama: 'Otogardan turist alıp Saray\'ı gezdir.' },
  { id: 'sabah-ekmegi', ad: 'Sabah Ekmeği',       aciklama: '06:00–09:00 arası bakkallara ekmek dağıt.' },
  { id: 'slalom-sampiyonu', ad: 'Slalom Şampiyonu', aciklama: 'Ağrı Dağı kayak slalomunu tamamla.' },
  { id: 'balon-kaptani', ad: 'Balon Kaptanı',     aciklama: 'Turistlerle sıcak hava balonu turu yap.' },
  { id: 'zirve-ustasi', ad: 'Zirve Ustası',       aciklama: 'Eli\'den 5.137 m zirve görevini tamamla.' },
  { id: 'avci',         ad: 'Avcı',               aciklama: 'Yiğityatağı dağında ilk avını torbaya koy.' },
  { id: 'tendurek-defter', ad: 'Tendürek Defteri', aciklama: 'Tendürek zirvesinde (3.533 m) zirve defterini imzala.' },
  { id: 'tendurek-tirmanis', ad: 'Tendürek Tırmanışı', aciklama: 'Tendürek\'te seyir yeri, zirve, krater dibi ve göl kıyısını gez.' },
];

// Oyuncunun kaldığı yer: { ilce, kip, x, z, yon, araba: { x, z, yon } | null, yakit | null }. Yalnız güvenli kiplerde yazılır (balonda, atta, avda değil)
const GUVENLI_KIP = new Set(['arac', 'arazi', 'yaya']);
export function yerSuz(y, ilce = y?.ilce) {
  const say = (v) => typeof v === 'number' && Number.isFinite(v), k2 = (v) => Math.round(v * 100) / 100;
  if (!y || !ilce || !GUVENLI_KIP.has(y.kip) || !say(y.x) || !say(y.z)) return null;
  const a = y.araba, yon = (v) => (say(v) ? Math.round(v * 1000) / 1000 : 0);
  return { ilce, kip: y.kip, x: k2(y.x), z: k2(y.z), yon: yon(y.yon), araba: a && say(a.x) && say(a.z) ? { x: k2(a.x), z: k2(a.z), yon: yon(a.yon) } : null, yakit: say(y.yakit) ? Math.max(0, Math.min(100, k2(y.yakit))) : null };
}

// Eski ya da elle bozulmuş kayıttaki teslimat fişi: yıldız 0–3, sayılar sayı (Cüzdan sekmesi açılırken hata vermesin)
const fisSuz = (f) => { const s = (v) => (Number.isFinite(v) ? v : 0); return { ...f, yildiz: Math.max(0, Math.min(3, Math.round(s(f.yildiz)))), toplam: s(f.toplam), prim: s(f.prim), gecen: s(f.gecen) }; };
let sonHam = null; // bu sayfanın son okuduğu ya da yazdığı kayıt: kapanırken, başka sekmenin yazdığı daha yeni kaydın üstüne yazılmaz
export function kayitOku() {
  try {
    const ham = localStorage.getItem(KAYIT_ANAHTAR); sonHam = ham;
    if (!ham) return { para: 0, gecmis: [], damgalar: [], basarimlar: [], gorevler: [], saat: 16, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } };
    const v = JSON.parse(ham);
    return {
      para: Number.isFinite(Number(v.para)) ? Number(v.para) : 0,
      gecmis: Array.isArray(v.gecmis) ? v.gecmis.filter((f) => f && typeof f === 'object').slice(-15).map(fisSuz) : [],
      damgalar: Array.isArray(v.damgalar) ? v.damgalar : [],
      basarimlar: Array.isArray(v.basarimlar) ? v.basarimlar : [],
      gorevler: Array.isArray(v.gorevler) ? v.gorevler : [],
      saat: Number.isFinite(v.saat) && v.saat >= 0 && v.saat < 24 ? v.saat : 16,
      yer: yerSuz(v.yer),
      ayarlar: v.ayarlar && typeof v.ayarlar === 'object' ? v.ayarlar : {},
      garaj: { renk: typeof v.garaj?.renk === 'string' ? v.garaj.renk : '#d9842b', plaka: typeof v.garaj?.plaka === 'string' ? v.garaj.plaka : '04 AGR 04' },
    };
  } catch {
    return { para: 0, gecmis: [], damgalar: [], basarimlar: [], gorevler: [], saat: 16, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } };
  }
}

// ---- Başlangıç seçimi: gün saati, mevsim, zaman akışı (menüde "Saat ve mevsim"; son seçim hatırlanır) ----
const BASLANGIC_ANAHTAR = 'agrida_baslangic_v1';
export const SAAT_SECENEK = [['7', 'Sabah', '07:00'], ['13', 'Öğle', '13:00'], ['16', 'İkindi', '16:00'], ['19', 'Gün batımı', '19:00'], ['22', 'Gece', '22:00'], ['simdi', 'Şimdiki saat', ''], ['kayit', 'Kaldığım saat', '']];
export const MEVSIM_SECENEK = [['takvim', 'Takvime göre'], ['ilkbahar', 'İlkbahar'], ['yaz', 'Yaz'], ['sonbahar', 'Sonbahar'], ['kis', 'Kış']];
// hız: 1 gerçek saniyede kaç oyun dakikası (zaman.js z.hiz)
export const HIZ_SECENEK = [['0', 'Durgun', 'Saat ve hava değişmez', 'değişmez'], ['0.0166667', 'Gerçek', '1 oyun günü = 24 saat', '24 saat'], ['0.2', 'Yavaş', '1 oyun günü = 2 saat', '2 saat'], ['0.5', 'Normal', '1 oyun günü = 48 dakika', '48 dakika'], ['1', 'Hızlı', '1 oyun günü = 24 dakika', '24 dakika'], ['4', 'Çok hızlı', '1 oyun günü = 6 dakika', '6 dakika']];
const HIZ_VARSAYILAN = '0.0166667'; // Gerçek: saat ve hava ağır ağır değişir (hava.js de bu hıza uyar)
export function baslangicOku() {
  let v = null; try { v = JSON.parse(localStorage.getItem(BASLANGIC_ANAHTAR) ?? 'null'); } catch {}
  const var_ = (L, k) => L.some((x) => x[0] === k);
  return { saat: var_(SAAT_SECENEK, v?.saat) ? v.saat : '16', mevsim: var_(MEVSIM_SECENEK, v?.mevsim) ? v.mevsim : 'takvim', hiz: var_(HIZ_SECENEK, v?.hiz) ? v.hiz : HIZ_VARSAYILAN, ilce: ILCE }; // ilce: şu an yüklü olan (ilce.js)
}
const baslangicHam = () => { try { return JSON.parse(localStorage.getItem(BASLANGIC_ANAHTAR) ?? 'null'); } catch { return null; } };
// Daha önce oynandı mı: menüde "Başla"nın altında "Devam et" de çıkar, saat kaldığı yerden sürer. basladi: false → menüde seçim yaptı ama hiç başlamadı
export function oynandiMi(kayit) {
  const v = baslangicHam(); if (v) return v.basladi !== false;
  return ['gecmis', 'damgalar', 'basarimlar', 'gorevler'].some((a) => kayit?.[a]?.length > 0);
}
// Başla / Devam et ile başlanacak seçim: ilk oyunda 16:00, sonra kaldığı saat ("Şimdiki saat" seçildiyse o kalır); mevsim ve akış son seçimden
export function baslamaSecimi(kayit) { const s = baslangicOku(); return oynandiMi(kayit) && s.saat !== 'simdi' ? { ...s, saat: 'kayit' } : s; }
export function baslangicYaz(sec) { try { localStorage.setItem(BASLANGIC_ANAHTAR, JSON.stringify(sec)); } catch {} }

export function kayitYaz(veri) {
  try {
    const ham = JSON.stringify(veri); localStorage.setItem(KAYIT_ANAHTAR, ham); sonHam = ham;
  } catch {
    // depolama kapalıysa sessiz geç
  }
}

// 3B yön oku geometrisi (yol üstünde parlayan düz V oku)
function okGeometrisi() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.05);
  s.lineTo(0.85, -0.55);
  s.lineTo(0.35, -0.55);
  s.lineTo(0, 0.15);
  s.lineTo(-0.35, -0.55);
  s.lineTo(-0.85, -0.55);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(Math.PI / 2); // +Y ucu +Z ileri yönüne baksın (atan2(dx, dz) ile uyumlu)
  return g;
}

// Rota boyunca 150 m içindeki yön oklarını ve sıradaki dönüşü hesapla
function rotaOrnekle(noktalar, adim = 7.5, maxBoy = 155) {
  if (!noktalar || noktalar.length < 2) return [];
  const sonuc = [];
  let kalan = 3.5;
  let toplam = 0;
  for (let i = 1; i < noktalar.length && toplam < maxBoy; i++) {
    const [ax, az] = noktalar[i - 1], [bx, bz] = noktalar[i];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.2) continue;
    const yon = Math.atan2(dx, dz);
    let pos = kalan;
    while (pos <= L && toplam + pos < maxBoy) {
      sonuc.push([ax + (dx / L) * pos, az + (dz / L) * pos, yon]);
      pos += adim;
    }
    kalan = pos - L;
    toplam += L;
  }
  return sonuc;
}

const GARAJ_RENKLER = [
  ['Turuncu', '#d9842b'], ['Kırmızı', '#b83226'], ['Beyaz', '#eae6dc'], ['Gümüş', '#aeb4bc'],
  ['Lacivert', '#224066'], ['Yeşil', '#2c5942'], ['Bordo', '#6e1f28'], ['Siyah', '#22252b'],
];

function yolAdiBul(x, z, yollar) {
  if (!yollar?.length) return '';
  let enAd = '', enD = 18;
  for (const r of yollar) {
    if (!r.ad || !r.p || r.p.length < 4) continue;
    for (let i = 0; i < r.p.length - 2; i += 2) {
      const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
      if (d < enD) { enD = d; enAd = r.ad; }
    }
  }
  return enAd;
}

function siradakiDonus(noktalar, yollar = null) {
  if (!noktalar || noktalar.length < 3) return { yazi: '↑ Hedefe düz devam', mesafe: 0 };
  let birikim = 0;
  for (let i = 1; i < noktalar.length - 1; i++) {
    const [ax, az] = noktalar[i - 1], [bx, bz] = noktalar[i], [cx, cz] = noktalar[i + 1];
    const u1x = bx - ax, u1z = bz - az, L1 = Math.hypot(u1x, u1z);
    const u2x = cx - bx, u2z = cz - bz, L2 = Math.hypot(u2x, u2z);
    birikim += L1;
    if (L1 < 2 || L2 < 2) continue;
    const capraz = (u1x * u2z - u1z * u2x) / (L1 * L2);
    const nokta = (u1x * u2x + u1z * u2z) / (L1 * L2);
    const aci = Math.atan2(capraz, nokta);
    if (Math.abs(aci) > 0.45) {
      const m = Math.round(birikim / 5) * 5;
      const yolAd = yolAdiBul((bx + cx) / 2, (bz + cz) / 2, yollar);
      const ek = yolAd ? ` · ${yolAd}` : ''; // ek almaz: "Caddesi'a" gibi yanlışlar çıkıyordu
      return {
        yazi: `${aci > 0 ? '↱' : '↰'} ${m} m sonra ${aci > 0 ? 'sağa' : 'sola'} dön${ek}`,
        mesafe: birikim,
      };
    }
    if (birikim > 180) break;
  }
  return { yazi: '↑ Düz devam et', mesafe: 0 };
}

// Telefonda tuş adı söylenmez: "(F)", "(1/2/3)" silinir, "F ile" → "düğmeyle", "1/2/3 ile" → "karttan". Bildirimler ve telefon paneli buradan geçer.
// Saf; araclar/ipucu-dene.mjs oyunun gerçek cümleleriyle dener.
const TUS = '(?:Space|Boşluk|Shift|Enter|Esc|1\\/2\\/3|[A-Z])', TUS_ON = "(?<![\\p{L}\\d'’/])";
const TUS_KURAL = [
  [new RegExp(`\\s*\\(${TUS}(?:\\s*[/,·+–-]\\s*${TUS})*\\)`, 'gu'), ''],
  [new RegExp(`\\s*·\\s*${TUS}(?=\\))|^${TUS}\\s*·\\s*`, 'gu'), ''], // "(1/2 · F)", "F · Bin"
  [new RegExp(`${TUS_ON}1\\/2\\/3 ile(?!\\p{L})`, 'gu'), 'karttan'],
  [new RegExp(`${TUS_ON}${TUS}(?:\\s*[/+]\\s*${TUS})* ile(?!\\p{L})`, 'gu'), 'düğmeyle'],
  [new RegExp(`${TUS_ON}${TUS}(?:['’]\\p{Ll}+| tuşuna) bas`, 'gu'), 'düğmeye bas'],
  [new RegExp(`, ${TUS}$`, 'gu'), ', düğmeye bas'],
];
export function dokunmaYazi(yazi) {
  let y = String(yazi ?? '');
  for (const [r, v] of TUS_KURAL) y = y.replace(r, (...a) => { const s = a[a.length - 1], i = a[a.length - 2]; return v && (i === 0 || /[.!?]\s*$/.test(s.slice(0, i))) ? v[0].toLocaleUpperCase('tr-TR') + v.slice(1) : v; });
  return y;
}

export function oyunUiKur(ctx, {
  isler,
  stiller,
  aktifStil,
  zaman,
  mevsim,
  hava = 'acik',
  kalite,
  meta,
  ses,
  kayit,
  yollar = null,
  onBasla,
  yerAl = null, // () => { kip, x, z, yon, araba: { x, z, yon }, yakit } | null: oyuncunun yeri (ornek.js; güvenli değilse null, içerideyse kapının yeri)
  gecisPerdesi = null, // (ilçe adı) => …: ilçe değişirken yükleme perdesi (ornek.js ilceGecisPerdesi)
  uygula = null, // duraklatma ekranında seçilen saat, mevsim ve akış (ornek.js baslangicUygula); yoksa yalnız saat değişir
}) {
  const { sahne, zemin } = ctx;
  const $ = (id) => document.getElementById(id);
  const dokunmadaMi = () => document.documentElement.classList.contains('dok-acik');
  const yaziCevir = (y) => (dokunmadaMi() ? dokunmaYazi(y) : y);

  // Kayıttan para ve geçmişi IsYoneticisi'ne aktar
  isler.para = kayit.para;
  isler.gecmis = [...kayit.gecmis];

  const damgaSet = new Set(kayit.damgalar);
  const basarimSet = new Set(kayit.basarimlar);
  const garaj = { renk: kayit.garaj?.renk ?? '#d9842b', plaka: kayit.garaj?.plaka ?? '04 AGR 04' };
  let gorevler = null;
  ctx.kurye = { durum: () => ({ is: isler.etkin }), birak() { isler.etkin = null; rotaYenile(0, 0); } }; // hikâye (hikaye.js) süren kurye işini buradan görür ve kapatır
  if (ctx.yolAgi) isler.tarif = ctx.yolAgi; // kurye ve görev yolları da ortak ağdan (isler.ag trafiğin, değişmez)
  let basladiMi = false; // oyun başlayana kadar yer yazılmaz: menüdeyken kaldığı yerin üstüne başlangıç yeri yazılırdı

  function kaydet() {
    if (basladiMi && yerAl) { let y = null; try { y = yerSuz(yerAl(), ILCE); } catch (h) { console.warn('yer alınamadı', h); } if (y) kayit.yer = y; } // güvenli değilse son güvenli yer kalır
    kayitYaz({
      para: isler.para,
      gecmis: isler.gecmis.slice(-15),
      damgalar: [...damgaSet],
      basarimlar: [...basarimSet],
      gorevler: gorevler?.tamamlananlar?.() ?? kayit.gorevler ?? [],
      saat: zaman ? Number(zaman.saat.toFixed(2)) : kayit.saat,
      yer: kayit.yer ?? null,
      ayarlar: { ...(kayit.ayarlar ?? {}), kalite, mevsim, hava, sessiz: ses.sessiz },
      garaj,
    });
  }
  // sekme kapanırken ya da arka plana geçerken: son 15 saniye kaybolmasın
  const kapanirken = () => { try { if (localStorage.getItem(KAYIT_ANAHTAR) === sonHam) kaydet(); } catch { /* depolama kapalı */ } };
  addEventListener('pagehide', kapanirken);
  document.addEventListener('visibilitychange', () => { if (document.hidden) kapanirken(); });

  function havaDegistir(yeniHava) {
    kayit.ayarlar = { ...(kayit.ayarlar ?? {}), hava: yeniHava };
    if (yeniHava === 'yagmur') urlDegistir({ hava: 'yagmur', mevsim: null });
    else if (yeniHava === 'kar') urlDegistir({ mevsim: 'kis', hava: null });
    else urlDegistir({ hava: null, mevsim: null });
  }

  // ---- Bildirim şeridi (damga / başarım / kurye olayı): kısa sıra, üst üste gelenler birbirini silmez, aynı yazı tekrarlanmaz ----
  // Oyuncunun bastığı şeyin cevabı (cevap: kilit, para yetmiyor, satın alındı) sıra beklemez: hemen görünür, yarıda kestiği yazı ondan sonra yeniden çıkar.
  const bildirimEl = $('bildirim'), bildirimSira = [];
  const BIL_SURE = 3.8, BIL_KISA = 1.8, BIL_ENCOK = 3; // tek başına · arkasında bekleyen varken · bekleyen sayısı (fazlasında en eskisi düşer)
  let bildirimGecen = 0, bildirimYazi = '', bildirimCevap = false;
  function bildirimGoster(yazi, cevap = false) {
    bildirimYazi = yazi; bildirimGecen = 0; bildirimCevap = cevap;
    bildirimEl.textContent = yazi; bildirimEl.style.display = yazi ? 'block' : 'none';
  }
  function bildir(yazi, cevap = false) {
    if (!bildirimEl) return;
    const y = yaziCevir(String(yazi ?? '').trim()); if (!y) return;
    if (cevap) {
      const i = bildirimSira.indexOf(y); if (i >= 0) bildirimSira.splice(i, 1);
      if (bildirimYazi && y !== bildirimYazi && bildirimGecen < (bildirimCevap ? 0.3 : BIL_KISA)) { bildirimSira.unshift(bildirimYazi); if (bildirimSira.length > BIL_ENCOK) bildirimSira.pop(); } // eski cevap geri gelmez (aynı anda gelen iki cevap dışında)
      bildirimGoster(y, true); return;
    }
    if (y === bildirimYazi) { if (!bildirimSira.length) bildirimGecen = Math.min(bildirimGecen, BIL_SURE - BIL_KISA); return; } // ekranda duruyor: biraz uzar, yeniden yazılmaz
    if (bildirimSira.includes(y)) return;
    if (!bildirimYazi) { bildirimGoster(y); return; }
    bildirimSira.push(y); if (bildirimSira.length > BIL_ENCOK) bildirimSira.shift();
  }
  function bildirimGuncelle(dt) {
    if (!bildirimYazi) return;
    bildirimGecen += dt;
    if (bildirimGecen >= (bildirimSira.length ? BIL_KISA : BIL_SURE)) bildirimGoster(bildirimSira.shift() ?? '');
  }

  function damgaAc(id, ad) {
    if (damgaSet.has(id)) return;
    damgaSet.add(id);
    bildir(`Pasaport damgası: ${ad}`);
    kaydet();
    if (telAcik && aktifSekme === 'damga') sekmeCiz();
  }

  function basarimAc(id) {
    if (basarimSet.has(id)) return;
    const b = BASARIMLAR.find((x) => x.id === id);
    if (!b) return;
    basarimSet.add(id);
    bildir(`Başarım açıldı: ${b.ad}`);
    kaydet();
    if (telAcik && aktifSekme === 'damga') sekmeCiz();
  }

  // ---- 3B Kurye yol gösterme (hedef halkası + 22 yön oku) ----
  const rotaGrup = new THREE.Group();
  rotaGrup.name = 'kurye_rota_3b';
  sahne.add(rotaGrup);

  const halkaMat = new THREE.MeshBasicMaterial({ color: '#f2b938', side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  halkaMat.userData.outlineParameters = { visible: false };
  const hedefHalka = new THREE.Mesh(new THREE.RingGeometry(2.1, 3.0, 28).rotateX(-Math.PI / 2), halkaMat);
  hedefHalka.visible = false;
  const sutunMat = new THREE.MeshBasicMaterial({ color: '#f2b938', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const hedefSutun = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 28, 16, 1, true), sutunMat);
  hedefSutun.position.y = 14;
  hedefHalka.add(hedefSutun);
  rotaGrup.add(hedefHalka);

  const MAX_OK = 22;
  const okMat = new THREE.MeshBasicMaterial({ color: temaRenk('--isRota', '#ff8a1f'), side: THREE.DoubleSide, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  okMat.userData.outlineParameters = { visible: false };
  const okInst = new THREE.InstancedMesh(okGeometrisi(), okMat, MAX_OK);
  okInst.count = 0;
  okInst.frustumCulled = false;
  rotaGrup.add(okInst);

  let sonRota = null;
  let rotaSayac = 0;
  const rotaEl = $('rotaBilgi');
  const tmpObj = new THREE.Object3D();
  let rotaYazi = '';
  function rotaYaz(html) { // yalnız değişince; sürüş ekranı (surus-ekran.js) varsa hiç
    if (!rotaEl || html === rotaYazi) return;
    rotaYazi = html; if (html) rotaEl.innerHTML = html; rotaEl.style.display = html ? 'block' : 'none';
  }

  function rotaYenile(px, pz) {
    const isH = isler.hedef();
    const gorH = !isH ? gorevler?.hedef?.() : null;
    const h = isH ?? gorH;
    if (!h) {
      sonRota = null;
      hedefHalka.visible = false;
      okInst.count = 0;
      rotaYaz('');
      return;
    }
    const teslim = isH ? isler.etkin?.asama === 'teslim' : gorH?.tur === 'teslim';
    const renk = teslim ? temaRenk('--iyi', '#3bd176') : temaRenk('--alt', '#f2b938');
    halkaMat.color.set(renk);
    sutunMat.color.set(renk);
    const hy = zemin.yuzeyY ? zemin.yuzeyY(h.x, h.z) : zemin.y(h.x, h.z);
    hedefHalka.position.set(h.x, hy + 0.16, h.z);
    hedefHalka.visible = true;

    if (isH) {
      sonRota = isler.rota(px, pz);
    } else if (gorevler?.rotaYol?.() && isler.yol) {
      sonRota = isler.yol(px, pz, h);
    } else {
      sonRota = { nokta: [[px, pz], [h.x, h.z]], uzunluk: Math.hypot(h.x - px, h.z - pz) };
    }
    const oklar = isH || gorevler?.rotaYol?.() ? rotaOrnekle(sonRota?.nokta, 7.5, 155) : [];
    okInst.count = Math.min(MAX_OK, oklar.length);
    for (let i = 0; i < okInst.count; i++) {
      const [ox, oz, oyon] = oklar[i];
      const oy = (zemin.yuzeyY ? zemin.yuzeyY(ox, oz) : zemin.y(ox, oz)) + 0.22;
      tmpObj.position.set(ox, oy, oz);
      tmpObj.rotation.set(0, oyon, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      okInst.setMatrixAt(i, tmpObj.matrix);
    }
    okInst.instanceMatrix.needsUpdate = true;
  }

  // ---- Teslimat fişi paneli ----
  const fisEl = $('fisPanel');
  const fisKapat = () => { if (fisEl) fisEl.style.display = 'none'; };
  $('fisTamam')?.addEventListener('click', fisKapat);

  function fisGoster(fis) {
    if (!fisEl) return;
    const yildiz = '★'.repeat(fis.yildiz) + '☆'.repeat(3 - fis.yildiz);
    $('fisYildiz').textContent = yildiz;
    $('fisBaslik').textContent = `${fis.is.alis.ad} · ${fis.is.yuk.ad}`;
    $('fisSatirlar').innerHTML =
      `<div><span>Süre</span><b>${fis.gecen} sn ${fis.zamaninda ? '(Zamanında)' : '(Geç)'}</b></div>` +
      `<div><span>Temel ücret</span><b>${fis.is.ucret} ₺</b></div>` +
      `<div><span>Zamanında primi</span><b style="color:var(--iyi)">+${fis.prim} ₺</b></div>` +
      `<div><span>Hasar kesintisi</span><b${fis.kesinti ? ' style="color:var(--kotu)"' : ''}>${fis.kesinti ? '-' : ''}${fis.kesinti} ₺</b></div>` +
      `<div class="toplam"><span>Toplam kazanç</span><b>${fis.toplam} ₺</b></div>`;
    fisEl.style.display = 'block';
  }

  // ---- Telefon arayüzü (T tuşu veya köşe simgesi) ----
  const telEl = $('telefon');
  const telIcerik = $('telIcerik');
  const telBtn = $('telBtn');
  let telAcik = false;
  let aktifSekme = 'isler';
  let mevcutTeklifler = [], teklifYer = null; // teklifYer: tekliflerin üretildiği yer; 1 km'den çok uzaklaşınca yenilenir
  const teklifUret = (k) => { mevcutTeklifler = isler.teklifler(k.x, k.z, 5); teklifYer = { x: k.x, z: k.z }; };
  // ---- İş yerleri (is-noktasi.js): en yakın üç açık iş, tek dokunuşla yol tarifi. İş burada alınmaz; iş yerinde (F) alınır ----
  let isTumu = false;
  const mesafeMetin = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`);
  const yapilir = (n) => n.satirlar.some((s) => s.acik && !s.yakinda);
  function isYerleriHtml(k) {
    const IN = ctx.isNoktalari; if (!IN) return '';
    const liste = IN.liste(k.x, k.z).sort((a, b) => a.uzaklik - b.uzaklik), acik = liste.filter(yapilir);
    const kilitliler = isTumu || !acik.length, goster = isTumu ? [...acik, ...liste.filter((n) => !yapilir(n))] : (acik.length ? acik : liste).slice(0, 3);
    const satir = (s) => (s.yakinda || s.acik ? `<small><b>${s.ad}</b> · ${s.ucret}${s.yakinda ? ' · yakında' : ''}</small>${isTumu && s.gerekli ? `<small>Gereken: ${s.gerekli}</small>` : ''}`
      : kilitliler ? `<small class="kilitli"><b>${s.ad}</b> · ${s.ucret}${s.gerekli ? ` · ${s.gerekli}` : ''}<br>Kilitli: ${yaziCevir(s.mesaj ?? '')}</small>` : '');
    const kart = (n) => `
      <div class="telKart isKart">
        <div class="telSatir"><b>${n.ad}</b><span>${mesafeMetin(n.uzaklik)}</span></div>
        ${n.satirlar.map(satir).join('')}
        <div class="telIkili"><button type="button" class="telBtnAltin" data-yol="${n.id}">Yol tarifi</button><button type="button" class="telBtnSade" data-harita="${n.id}">Haritada göster</button></div>
      </div>`;
    return `<div class="telUstBar"><span>${isTumu ? 'Bütün iş yerleri' : 'Yakındaki işler'}</span><button type="button" id="isTumBtn">${isTumu ? 'Yakındakiler' : `Hepsi (${liste.length})`}</button></div>`
      + '<small class="telNot">Yerine git, iş tahtasından işi al.</small>' + goster.map(kart).join('');
  }
  const yolTarifi = (h) => { if (!h) return; ctx.nav?.hedefAyarla?.({ x: h.x, z: h.z, ad: h.ad || 'Hedef' }); bildir(`Yol tarifi: ${h.ad || 'Hedef'}`); telefonKapat(); };
  ctx.isNoktalari?.degisince(() => { if (telAcik && aktifSekme === 'isler' && !isler.etkin) sekmeCiz(); });

  // hikâye görevi (hikaye.js): henüz yoksa ya da hata verirse boş
  const hikayeDurum = () => { try { return ctx.hikaye?.durum?.() ?? null; } catch { return null; } };
  function hikayeHtml() {
    const h = hikayeDurum(); if (!h) return '';
    const sure = Number.isFinite(h.kalanSure) ? ` · ${Math.floor(Math.max(0, h.kalanSure) / 60)}:${String(Math.floor(Math.max(0, h.kalanSure) % 60)).padStart(2, '0')}` : '';
    return `<div class="telKart etkinIs hikayeKart">
        <div class="telSatir"><b>${h.ad ?? 'Görev'}</b><span>${h.adimSayisi > 1 ? `${h.adim}/${h.adimSayisi}` : ''}${sure}</span></div>
        <div>${h.yazi ?? ''}</div>
        ${h.hedef ? '<button type="button" class="telBtnAltin" id="hikayeYol">Yol tarifi</button>' : ''}
      </div>`;
  }

  function telefonKapat() {
    telAcik = false;
    if (telEl) telEl.style.display = 'none';
  }

  function telefonAc(sekme = aktifSekme) {
    telAcik = true;
    aktifSekme = sekme;
    if (telEl) telEl.style.display = 'flex';
    const k = ctx.kip.konum();
    if (!isler.etkin && (!mevcutTeklifler.length || !teklifYer || Math.hypot(k.x - teklifYer.x, k.z - teklifYer.z) > 1000)) teklifUret(k);
    sekmeCiz();
  }

  function telefonAcKapa() {
    if (telAcik) telefonKapat();
    else telefonAc();
  }

  telBtn?.addEventListener('click', () => telefonAcKapa());
  if ($('telKapat') && !$('telMenu')) { // telefonda Esc yok: duraklatma buradan
    const b = document.createElement('button'); b.type = 'button'; b.id = 'telMenu'; b.textContent = 'Duraklat';
    b.addEventListener('click', () => duraklatAc()); $('telKapat').before(b);
  }
  $('telKapat')?.addEventListener('click', telefonKapat);
  for (const btn of document.querySelectorAll('#telSekmeler button')) {
    btn.addEventListener('click', () => {
      aktifSekme = btn.dataset.sekme;
      sekmeCiz();
    });
  }

  function urlDegistir(degisiklik) {
    const p = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(degisiklik)) {
      if (v === null || v === undefined || v === '') p.delete(k);
      else p.set(k, v);
    }
    kaydet();
    location.search = '?' + p.toString();
  }

  // Mağaza: araç dışı eşya ve haklar (ekonomi.js ESYA, mag: true); alınan "Alındı" olur
  const TLY = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
  function ilcelerHtml() { // kilitli ilçeler (ilce-kilit.js)
    const L = SEMA.filter((q) => !ilceAcikMi(q.id)), eksik = Math.max(0, ILCE_UCRET - isler.para); if (!L.length) return '';
    return `<div class="telAltBaslik">Kilitli ilçeler (${L.length})</div>` + L.map((q) => `
        <div class="telKart">
          <div class="telSatir"><b>${q.ad}</b><span class="ucret">${TLY(ILCE_UCRET)}</span></div>
          <button type="button" class="telBtnAltin" data-ilceal="${q.id}" ${eksik ? 'disabled' : ''}>${eksik ? `Eksik ${TLY(eksik)}` : 'Aç'}</button>
        </div>`).join('');
  }
  function magazaHtml() {
    const e = ctx.ekonomi; if (!e?.magaza) return '';
    const para = e.para();
    return '<div class="telAltBaslik">Mağaza</div>' + e.magaza().map((m) => `
        <div class="telKart ${m.sahip ? 'basarimAcik' : ''}">
          <div class="telSatir"><b>${m.sahip ? '✓ ' : ''}${m.ad}</b><span class="ucret">${m.fiyat.toLocaleString('tr-TR')} ₺</span></div>
          ${m.sahip ? '<small>Alındı</small>' : m.gerek ? `<button type="button" class="telBtnAltin" disabled>Önce ${m.gerek}</button>` : `<button type="button" class="telBtnAltin" data-magaza="${m.id}" ${para >= m.fiyat ? '' : 'disabled'}>${para >= m.fiyat ? 'Satın al' : `Eksik ${(m.fiyat - para).toLocaleString('tr-TR')} ₺`}</button>`}
        </div>`).join('');
  }

  function sekmeCiz() {
    for (const btn of document.querySelectorAll('#telSekmeler button')) {
      btn.classList.toggle('etkin', btn.dataset.sekme === aktifSekme);
      if (btn.dataset.sekme === 'gorev') btn.classList.toggle('haber', !!hikayeDurum()); // nokta: süren hikâye görevi var
    }
    const saatMetin = zaman
      ? `${String(Math.floor(zaman.saat)).padStart(2, '0')}:${String(Math.floor((zaman.saat % 1) * 60)).padStart(2, '0')}`
      : '16:00';
    if ($('telSaat')) $('telSaat').textContent = saatMetin;
    if ($('telBakiye')) $('telBakiye').textContent = `${isler.para.toLocaleString('tr-TR')} ₺`;

    if (!telIcerik) return;
    if (aktifSekme === 'isler') {
      if (isler.etkin) {
        const e = isler.etkin;
        telIcerik.innerHTML = `
          <div class="telKart etkinIs">
            <b>Etkin İş · ${e.asama === 'alis' ? 'Dükkândan Al' : 'Adrese Teslim Et'}</b>
            <div>${e.alis.ad} · ${e.yuk.ad}</div>
            <small>Mesafe ${e.mesafe} m · Ücret ${e.ucret} ₺ · Hasar ${e.hasar.toFixed(1)}</small>
            <button type="button" id="isIptalBtn" class="telBtnKirmizi">İşi iptal et</button>
          </div>`;
        $('isIptalBtn')?.addEventListener('click', () => {
          isler.etkin = null;
          rotaYenile(0, 0);
          const k = ctx.kip.konum();
          teklifUret(k);
          sekmeCiz();
        });
      } else {
        const kartlar = mevcutTeklifler.slice(0, 3).map((t, idx) => `
          <div class="telKart">
            <div class="telSatir"><b>${t.alis.ad}</b><span class="ucret">${t.ucret} ₺</span></div>
            <small>${t.yuk.ad} · yol ${mesafeMetin(t.mesafe)} · sana ${mesafeMetin(t.sanaUzaklik)}</small>
            <button type="button" class="telBtnAltin" data-al="${idx}">İşi al</button>
          </div>`).join('');
        telIcerik.innerHTML = isYerleriHtml(ctx.kip.konum()) +
          `<div class="telUstBar"><span>Kasaba kuryesi</span><button type="button" id="teklifYenile">Yenile</button></div>` +
          (kartlar || '<div class="telBos">Yakında kurye işi yok. Çarşıya yaklaş.</div>');
        $('isTumBtn')?.addEventListener('click', () => { isTumu = !isTumu; sekmeCiz(); });
        for (const b of telIcerik.querySelectorAll('[data-yol]')) b.addEventListener('click', () => yolTarifi(ctx.isNoktalari?.bul(b.dataset.yol)));
        for (const b of telIcerik.querySelectorAll('[data-harita]')) b.addEventListener('click', () => { telefonKapat(); ctx.harita?.noktaGoster?.(b.dataset.harita); });
        $('teklifYenile')?.addEventListener('click', () => {
          const k = ctx.kip.konum();
          teklifUret(k);
          sekmeCiz();
        });
        for (const btn of telIcerik.querySelectorAll('[data-al]')) {
          btn.addEventListener('click', () => {
            const t = mevcutTeklifler[Number(btn.dataset.al)];
            if (!t || eldekiSorulsun(gorevler, btn)) return;
            if (gorevler?.aktif) gorevler.iptal();
            isler.kabul(t);
            const k = ctx.kip.konum();
            rotaYenile(k.x, k.z);
            bildir(`İş alındı: ${t.alis.ad} → ${t.yuk.ad}`);
            telefonKapat();
          });
        }
      }
    } else if (aktifSekme === 'gorev') {
      const ilceGorev = ctx.hikaye?.gorevler?.() ?? []; // gorev-<ilçe>.js: her ilçede başka (Doğubayazıt'ta boş, onunkiler GOREV_LISTE'de)
      const tamamSay = GOREV_LISTE.filter((g) => gorevler?.tamamlandiMi?.(g.id)).length + ilceGorev.filter((g) => g.say).length, tumSay = GOREV_LISTE.length + ilceGorev.length;
      const akt = gorevler?.aktif ?? null;
      const sSaat = zaman?.saat ?? 16;
      const sabahMi = sSaat >= 6.0 && sSaat < 9.0;
      const aktifHtml = akt ? `
        <div class="telKart etkinIs">
          <b>Etkin Görev · ${akt.ad}</b>
          <small>${gorevler.bilgi()}</small>
          <button type="button" id="gorIptalBtn" class="telBtnKirmizi">Görevi iptal et</button>
        </div>` : '';
      const gorevKart = (g, bitti, dugme) => `
          <div class="telKart ${bitti ? 'basarimAcik' : ''}">
            <div class="telSatir"><b>${bitti ? '✓ ' : ''}${g.ad}</b><span class="ucret">${g.odul} ₺</span></div>
            <small>${g.ozet}</small>
            ${dugme}
          </div>`;
      const ilceHtml = ilceGorev.map((g) => gorevKart(g, g.say, g.etkin ? '<button type="button" class="telBtnKirmizi" data-yanbirak="1">Görevi bırak</button>' : `<button type="button" class="telBtnAltin" data-yan="${g.id}">Başlat</button>`)).join('');
      const listeHtml = GOREV_LISTE.map((g) => {
        const bitti = gorevler?.tamamlandiMi?.(g.id);
        const ekmekSaatDisi = g.id === 'ekmek' && !sabahMi && zaman;
        return gorevKart(g, bitti, ekmekSaatDisi
          ? `<button type="button" class="telBtnAltin" data-gor-sabah="1">06:30'a al & Başlat</button>`
          : `<button type="button" class="telBtnAltin" data-gor="${g.id}">${akt?.id === g.id ? 'Yeniden başlat' : 'Başlat'}</button>`);
      }).join('');
      telIcerik.innerHTML =
        hikayeHtml() + aktifHtml + `<div class="telAltBaslik">${ILCE_AD} görevleri (${tamamSay}/${tumSay})</div>` + ilceHtml + listeHtml + `<div class="telBos">${tumSay ? 'Öbür ilçelerin görevleri başka.' : 'Görevler hazırlanıyor.'}</div>`;
      $('hikayeYol')?.addEventListener('click', () => yolTarifi(hikayeDurum()?.hedef));
      $('gorIptalBtn')?.addEventListener('click', () => {
        gorevler?.iptal();
        rotaYenile(0, 0);
        sekmeCiz();
      });
      for (const b of telIcerik.querySelectorAll('[data-yan]')) {
        b.addEventListener('click', () => {
          const engel = ctx.hikaye.gorevEngel(); if (engel) { bildir(engel); return; }
          if (!eldekiSorulsun(gorevler, b) && ctx.hikaye.gorevBasla(b.dataset.yan)) { rotaYenile(0, 0); telefonKapat(); }
        });
      }
      telIcerik.querySelector('[data-yanbirak]')?.addEventListener('click', () => { ctx.hikaye.gorevBirak(); sekmeCiz(); });
      for (const b of telIcerik.querySelectorAll('[data-gor]')) {
        b.addEventListener('click', () => {
          if (gorevler?.aktif?.id !== b.dataset.gor && eldekiSorulsun(gorevler, b)) return;
          if (gorevler?.baslat(b.dataset.gor)) {
            const k = ctx.kip.konum();
            rotaYenile(k.x, k.z);
            telefonKapat();
          }
        });
      }
      telIcerik.querySelector('[data-gor-sabah]')?.addEventListener('click', (e) => {
        if (gorevler?.aktif?.id !== 'ekmek' && eldekiSorulsun(gorevler, e.currentTarget)) return;
        if (zaman) zaman.ayarla(6.5);
        if (gorevler?.baslat('ekmek')) {
          const k = ctx.kip.konum();
          rotaYenile(k.x, k.z);
          telefonKapat();
        }
      });
    } else if (aktifSekme === 'cuzdan') {
      const gecmisHtml = isler.gecmis.slice().reverse().map((f) => `
        <div class="telKart">
          <div class="telSatir"><b>${f.is?.alis?.ad ?? 'Teslimat'}</b><span class="ucret">+${f.toplam} ₺</span></div>
          <small>${'★'.repeat(f.yildiz)}${'☆'.repeat(3 - f.yildiz)} · ${f.gecen} sn · prim +${f.prim} ₺</small>
        </div>`).join('');
      telIcerik.innerHTML =
        `<div class="telBakiyeKutu"><small>Toplam Bakiye</small><b>${isler.para.toLocaleString('tr-TR')} ₺</b><small>${isler.gecmis.length} tamamlanan teslimat</small></div>` +
        (gecmisHtml || '<div class="telBos">Henüz teslimat yok. İlk işini İşler sekmesinden al.</div>') +
        ilcelerHtml() + magazaHtml();
      for (const b of telIcerik.querySelectorAll('[data-magaza]')) {
        b.addEventListener('click', () => { ctx.ekonomi?.satinAl(b.dataset.magaza); sekmeCiz(); });
      }
      for (const b of telIcerik.querySelectorAll('[data-ilceal]')) b.addEventListener('click', () => { ilceAl(b.dataset.ilceal); sekmeCiz(); });
    } else if (aktifSekme === 'damga') {
      const damgaHtml = DAMGA_YERLERI.map((d) => {
        const varMi = damgaSet.has(d.id);
        return `<div class="damgaKutu ${varMi ? 'acik' : ''}"><span>${varMi ? '✓' : '○'}</span><b>${d.ad}</b></div>`;
      }).join('');
      const basarimHtml = BASARIMLAR.map((b) => {
        const varMi = basarimSet.has(b.id);
        return `<div class="telKart ${varMi ? 'basarimAcik' : ''}"><b>${varMi ? '★ ' : '☆ '}${b.ad}</b><small>${b.aciklama}</small></div>`;
      }).join('');
      telIcerik.innerHTML =
        `<div class="telAltBaslik">Pasaport Damgaları (${damgaSet.size}/${DAMGA_YERLERI.length})</div><div class="damgaIzgara">${damgaHtml}</div>` +
        `<div class="telAltBaslik">Başarımlar (${basarimSet.size}/${BASARIMLAR.length})</div>${basarimHtml}`;
    } else if (aktifSekme === 'ayarlar') {
      const stilSecenek = stiller.map((s, i) => `<option value="${s.kod}" ${s.kod === aktifStil.kod ? 'selected' : ''}>${i + 1}. ${s.ad}</option>`).join('');
      const sVal = zaman ? zaman.saat.toFixed(1) : '16.0';
      const renklerHtml = GARAJ_RENKLER.map(([ad, hex]) =>
        `<button type="button" class="garajRenk ${garaj.renk.toLowerCase() === hex ? 'etkin' : ''}" data-grenk="${hex}" title="${ad}" style="background:${hex}"></button>`,
      ).join('');
      telIcerik.innerHTML = `
        <button type="button" id="ayIpucu" class="telBtnSade">İpuçlarını yeniden göster</button>
        <div class="telAltBaslik">Garaj (Boya & Plaka)</div>
        <div class="telKart">
          <div class="garajRenkler">${renklerHtml}</div>
          <div class="garajPlaka">
            <input id="garajPlakaGirdi" type="text" maxlength="12" value="${garaj.plaka}" placeholder="04 AGR 04">
            <button type="button" id="garajPlakaBtn" class="telBtnAltin" style="margin:0">Uygula</button>
          </div>
        </div>
        <div class="telAltBaslik">Görünüm & Hava</div>
        <div class="telAyar">
          ${dokunmadaMi() ? `<label>Sürüş ekranı<select id="ayEkran">${EKRANLAR.map((e) => `<option value="${e.kod}" ${e.kod === ekranAl() ? 'selected' : ''}>${e.ad}</option>`).join('')}</select></label>` : ''}
          <label>Hava<select id="ayHava"><option value="acik" ${hava === 'acik' ? 'selected' : ''}>Açık</option><option value="yagmur" ${hava === 'yagmur' ? 'selected' : ''}>Yağmur</option><option value="kar" ${hava === 'kar' ? 'selected' : ''}>Kar (Kış)</option></select></label>
          <label>Görsel üslup<select id="ayStil">${stilSecenek}</select></label>
          <label><span id="aySaatYazi">Gün saati (${saatMetin})</span><input id="aySaat" type="range" min="0" max="23.9" step="0.25" value="${sVal}" ${zaman ? '' : 'disabled'}></label>
          <div class="saatPreset">
            <button type="button" data-saat="7">07:00</button>
            <button type="button" data-saat="13">13:00</button>
            <button type="button" data-saat="16">16:00</button>
            <button type="button" data-saat="19.5">19:30</button>
            <button type="button" data-saat="22">22:00</button>
          </div>
          <label>Zaman akışı<select id="ayHiz">${HIZ_SECENEK.map(([k, ad, alt]) => `<option value="${k}" ${zaman && Math.abs(zaman.hiz - Number(k)) < 1e-4 ? 'selected' : ''}>${ad} · ${alt}</option>`).join('')}</select></label>
          <label>Kalite<select id="ayKalite"><option value="oto" ${kalite === 'oto' ? 'selected' : ''}>Otomatik</option><option value="normal" ${kalite === 'normal' ? 'selected' : ''}>Normal</option><option value="dusuk" ${kalite === 'dusuk' ? 'selected' : ''}>Düşük</option></select></label>
          <button type="button" id="aySes" class="telBtnAltin">${ses.sessiz ? 'Sesi Aç' : 'Sesi Kapat'}${dokunmadaMi() ? '' : ' (M)'}</button>
        </div>`;
      for (const b of telIcerik.querySelectorAll('[data-grenk]')) {
        b.addEventListener('click', () => {
          if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('boya')) return; // boya paketi satın alınmadan renk değişmez
          garaj.renk = b.dataset.grenk;
          ctx.d?.araba?.renkAyarla?.(garaj.renk);
          kaydet();
          sekmeCiz();
        });
      }
      $('garajPlakaBtn')?.addEventListener('click', () => {
        if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('plaka')) return; // özel plaka satın alınmadan yazılamaz
        let p = ($('garajPlakaGirdi')?.value ?? '').toUpperCase().replace(/[^0-9A-Z ]/g, '').trim();
        if (!p.startsWith('04')) p = '04 ' + p.replace(/^04\s*/, '');
        garaj.plaka = p.slice(0, 12);
        ctx.d?.araba?.plakaAyarla?.(garaj.plaka);
        kaydet();
        bildir(`Plaka güncellendi: ${garaj.plaka}`);
        sekmeCiz();
      });
      $('ayEkran')?.addEventListener('change', (e) => ekranSec(e.target.value));
      $('ayHava')?.addEventListener('change', (e) => havaDegistir(e.target.value));
      $('ayHiz')?.addEventListener('change', (e) => { if (!zaman) return; zaman.hiz = Number(e.target.value); baslangicYaz({ ...baslangicOku(), hiz: e.target.value }); bildir(`Zaman akışı: ${HIZ_SECENEK.find((x) => x[0] === e.target.value)?.[2] ?? ''}`); });
      $('ayStil')?.addEventListener('change', (e) => urlDegistir({ stil: e.target.value }));
      $('ayKalite')?.addEventListener('change', (e) => urlDegistir({ kalite: e.target.value === 'oto' ? null : e.target.value, ao: e.target.value === 'dusuk' ? '0' : null }));
      $('aySaat')?.addEventListener('input', (e) => {
        if (!zaman) return;
        zaman.ayarla(Number(e.target.value));
        if ($('aySaatYazi')) $('aySaatYazi').textContent = `Gün saati (${menuSaat()})`; // sekme baştan çizilmez: sürgü parmağın altından kaçardı
      });
      $('ayIpucu')?.addEventListener('click', ipuclariBastan);
      for (const b of telIcerik.querySelectorAll('[data-saat]')) {
        b.addEventListener('click', () => {
          if (!zaman) return;
          zaman.ayarla(Number(b.dataset.saat));
          kaydet();
          sekmeCiz();
        });
      }
      $('aySes')?.addEventListener('click', () => {
        const kapali = ses.sessizDegistir();
        if ($('sesDurum')) $('sesDurum').textContent = kapali ? 'Sessiz' : 'Ses açık';
        kaydet();
        sekmeCiz();
      });
    }
  }

  // ---- Açılış menüsü ve duraklatma: aynı ekran (menü ilk kare çizilince DOM'a eklenir: donmuş siyah ekran ve erken tıklama olmaz) ----
  // Başla: önce ilçe, sonra gün saati, mevsim ve zaman akışı, sonra oyun (ilçenin başlangıç yerinde). Devam et: kaldığı yerden, tek dokunuş.
  // Duraklatma (Esc; telefonda üç çizgi → Duraklat) oyunu durdurur, "Devam et" sürdürür. "Ava çık" oyunun içinde, Garaj'ın yanındadır (avAc).
  const kok = document.documentElement;
  let menuEl = null, altEl = null, durak = false;
  let menuAcik = !kok.classList.contains('foto');
  let sec = { ...baslamaSecimi(kayit) }, secimDegisti = false; // sec: Başla'nın kullanacağı saat, mevsim, akış
  let yeniIlce = null, geriYol = null; // yeniIlce: Başla akışında seçilen ilçe (null: akışta değil); geriYol: açık bölümün "Geri"si
  const kayitSaat = Number.isFinite(kayit.saat) ? kayit.saat : 16;
  if (['menu', 'basla'].includes(ILCE_GECIS?.tur) && ILCE_GECIS.saat) sec.saat = ILCE_GECIS.saat; // ilçe değişmeden önce seçilen saat
  kok.classList.toggle('menu-acik', menuAcik);

  function menuKapat(secim = null) {
    if (!menuAcik) return;
    menuAcik = false;
    kok.classList.remove('menu-acik');
    if (menuEl) menuEl.style.display = 'none';
    if (durak) { durak = false; if (secim) secimUygula(secim); if (secim?.av) ctx.avaCik?.(); return; }
    onBasla?.(secim ?? baslangicOku()); // deneme tarayıcısı: kayıtlı seçimle
    basladiMi = true;
  }
  const secimUygula = (q) => (uygula ?? ((s) => { if (zaman) { zaman.hiz = Number(s.hiz); if (Number.isFinite(+s.saat)) zaman.ayarla(+s.saat); } }))(q);
  // Açılış menüsünde seçilen saat ve mevsim arkadaki sahneye hemen uygulanır: oyun başlarken ışık ve hava bir anda değişmez
  let onizlendi = false;
  const kayitCoz = (q) => (onizlendi && q.saat === 'kayit' ? { ...q, saat: String(kayitSaat) } : q);
  const onizle = () => { if (durak) return; onizlendi = true; secimUygula(kayitCoz(sec)); };
  // Büyük düğme. Duraklatmada oyunu sürdürür; açılışta ilçe seçimini açar
  function basla() {
    if (durak) { menuKapat(secimDegisti ? sec : null); return; }
    if (navigator.webdriver) { menuKapat(); return; } // deneme tarayıcısı: seçimsiz, girişsiz, doğrudan
    ilceCiz();
  }
  // Devam et: kaldığı yer, kaldığı saat
  function devamEt() { oyunaGec(baslamaSecimi(kayit), kayit.yer?.ilce === ILCE ? kayit.yer : null); }
  // Seçim bitti ("Başla"): başka ilçeyse sayfa o ilçeyle yenilenir ve oyun kendiliğinden başlar (menuGoster), değilse hemen
  function yeniBasla() {
    if (durak) { basla(); return; }
    if (yeniIlce && yeniIlce !== ILCE) { baslangicYaz({ ...sec, basladi: true }); ilceyeGec(yeniIlce, { tur: 'basla', saat: sec.saat }); return; }
    oyunaGec(sec);
  }
  // İlçe ilk kez oynanıyorsa önce girişi oynar (giris.js), bitince oyun başlar. yer: kaldığı yer (dünyaya ornek.js koyar)
  function oyunaGec(secim, yer = null) {
    baslangicYaz({ ...secim, basladi: true });
    const s = kayitCoz(secim);
    if (navigator.webdriver) { menuKapat(s); return; }
    if (girisGorulduMu(ILCE)) { menuKapat(yer ? { ...s, yer } : s); return; }
    if (menuEl) menuEl.style.display = 'none'; // giriş canlı sahnenin üstünde oynar
    girisGoster(ILCE, () => menuKapat({ ...s, ilkGiris: true }));
  }

  function duraklatAc() {
    if (menuAcik) return false;
    telefonKapat();
    durak = true; menuAcik = true; secimDegisti = false;
    const hiz = HIZ_SECENEK.find(([k]) => zaman && Math.abs(zaman.hiz - Number(k)) < 1e-4)?.[0];
    sec = { ...baslangicOku(), saat: 'kayit', mevsim: ctx.hava?.durum?.().mevsim ?? baslangicOku().mevsim, ...(hiz ? { hiz } : {}) }; // şu anki hâl: değiştirilmeyen seçim yeniden uygulanınca fark yaratmaz
    const b = ctx.girdi?.basili; if (b) for (const a of ['gaz', 'fren', 'sol', 'sag', 'elFreni', 'kos', 'KeyB']) b[a] = false; // basılı kalan pedal dönüşte sürmesin
    if (document.pointerLockElement) document.exitPointerLock?.();
    kaydet();
    kok.classList.add('menu-acik');
    menuKur(); menuEl.style.display = 'flex';
    return true;
  }

  // Oyun içindeki "Ava çık" (ornek.js, Garaj'ın yanında): duraklatır, av bölümünü açar; "Geri" doğrudan oyuna döner
  function avAc() {
    const kip = ctx.kip.aktifAd;
    if (kip === 'av') { bildir('Zaten av sahasındasın'); return false; }
    if (!GUVENLI_KIP.has(kip)) { bildir('Önce in, sonra ava çık'); return false; }
    if (!duraklatAc()) return false;
    avCiz(basla); return true;
  }

  // Esc: önce açık olan şey kapanır (harita, telefon, garaj, bilgi kartı, konuşma, av fare kilidi kendi Esc'ini kullanır); hiçbiri yoksa duraklatır
  let kilitBitti = -1e9;
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) kilitBitti = performance.now(); });
  const escDuraklatir = !navigator.webdriver || new URLSearchParams(location.search).has('duraklat'); // eski deneme betikleri boşta Esc'e basar
  function baskaAcik() {
    if (telAcik || ctx.harita?.acikMi?.() || document.pointerLockElement || performance.now() - kilitBitti < 400) return true;
    for (const s of ['foto', 'foto-mod', 'konusma-acik', 'ekran-ortulu']) if (kok.classList.contains(s)) return true;
    for (const id of ['agridaGaraj', 'avBayi', 'evDuzenPanel', 'bilgiKart', 'durum']) { const d = $(id)?.style.display; if (d && d !== 'none') return true; }
    const e = document.elementFromPoint?.(innerWidth / 2, innerHeight / 2); // tanımadığımız bir pencere ortada duruyor olabilir
    return !!e && e !== document.body && e !== kok && e !== ctx.renderer?.domElement;
  }
  // Seçim kutusu, sürgü ya da onay kutusu odakta kalınca kip.js bütün tuşları yazı sanıp yutuyordu (Esc, H, T, W…): fareyle ya da
  // parmakla değişince odak bırakılır; klavyeyle gezende kalır
  const YAZI_DEGIL = (e) => e?.tagName === 'SELECT' || (e?.tagName === 'INPUT' && ['checkbox', 'range'].includes(e.type));
  document.addEventListener('change', (e) => { if (!menuAcik && YAZI_DEGIL(e.target) && !e.target.matches?.(':focus-visible')) e.target.blur?.(); });
  addEventListener('keydown', (e) => {
    if ($('girisPerde')) return; // girişin kendi tuşları var
    if (e.code === 'Escape' && !menuAcik) { const o = document.activeElement; if (YAZI_DEGIL(o) || o?.id === 'garajPlakaGirdi') o.blur(); } // Esc her zaman kapatır
    if (menuAcik) {
      if (!menuEl || menuEl.style.display === 'none') return;
      if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); if (menuEl.classList.contains('panelli')) (geriYol ?? panelKapat)(); else if (durak) basla(); } // "Devam et" ile aynı: menüde seçilen saat ve mevsim uygulanır
      else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !['BUTTON', 'SELECT', 'INPUT'].includes(document.activeElement?.tagName)) { e.preventDefault(); const b = (yeniIlce || durak) && altEl.querySelector('.basBasla'); if (b && !b.disabled) b.click(); else if (!durak && $('menuDevam')) devamEt(); else basla(); }
      return;
    }
    if (e.code !== 'Escape' || e.repeat) return;
    if (ctx.isNoktalari?.panoAcikMi?.()) { ctx.isNoktalari.kapat(); return; }
    if (fisEl && fisEl.style.display === 'block') { fisKapat(); return; }
    if (escDuraklatir && !baskaAcik()) duraklatAc();
  }, true);

  const saatYazi = (s) => `${String(Math.floor(s)).padStart(2, '0')}:${String(Math.floor((s % 1) * 60)).padStart(2, '0')}`;
  const menuSaat = () => saatYazi(zaman?.saat ?? 16);
  const simdiSaat = () => { const t = new Date(); return saatYazi(t.getHours() + t.getMinutes() / 60); };
  const mevsimAdi = (m) => MEVSIM_SECENEK.find((q) => q[0] === (m === 'takvim' ? varsayilanMevsim() : m))?.[1] ?? '';
  const kaldigiSaat = () => (durak ? menuSaat() : saatYazi(kayitSaat)); // açılış menüsünde arkadaki saat önizlemeyle değişmiş olabilir
  const ozetYazi = (s = durak || !oynandiMi(kayit) ? sec : baslamaSecimi(kayit)) => {
    const saat = s.saat === 'kayit' ? kaldigiSaat() : s.saat === 'simdi' ? simdiSaat() : SAAT_SECENEK.find((q) => q[0] === s.saat)?.[2] ?? '';
    return [ILCE_AD, saat, durak && !secimDegisti ? '' : mevsimAdi(s.mevsim)].filter(Boolean).join(' · ');
  };
  const ozetYaz = () => { const e = $('menuOzet'); if (e) e.textContent = ozetYazi(); };
  function ipuclariBastan() { if (ctx.ipucu?.sifirla) ctx.ipucu.sifirla(); else { ipucuUnut(); bildir('İpuçları yeniden gösterilecek'); } }

  function panelAc(id) {
    for (const b of document.querySelectorAll('#menuDugmeler button')) b.classList.toggle('etkin', b.id === id);
    menuEl.classList.remove('hazir'); menuEl.classList.add('panelli'); geriYol = panelKapat;
    altEl.style.display = 'block'; altEl.scrollTop = 0;
  }
  function panelKapat() {
    for (const b of document.querySelectorAll('#menuDugmeler button')) b.classList.remove('etkin');
    menuEl.classList.remove('panelli', 'hazir'); altEl.style.display = 'none'; altEl.innerHTML = ''; yeniIlce = null;
  }
  // panel içeriği: üstte Geri (telefonda panel tam ekrandır) ve başlık
  function panelYaz(id, baslik, govde, geri = panelKapat) {
    panelAc(id); geriYol = geri;
    altEl.innerHTML = `<div class="menuBaslik"><button type="button" class="menuGeri" id="menuGeri">Geri</button><h3>${baslik}</h3></div>${govde}`;
    $('menuGeri')?.addEventListener('click', geri);
  }
  const secimDugme = (S, grup, k, ad, alt = '') => `<button type="button" data-k="${k}" class="${S[grup] === k ? 'etkin' : ''}">${ad}${alt ? `<small>${alt}</small>` : ''}</button>`;
  const secimBagla = (S, sonra) => { for (const b of altEl.querySelectorAll('.basSecim button')) b.addEventListener('click', () => {
    const grup = b.parentElement.dataset.grup; S[grup] = b.dataset.k;
    for (const x of b.parentElement.children) x.classList.toggle('etkin', x === b);
    sonra?.(grup);
  }); };

  // başka ilçe: kaydet, perdeyi göster, bir kare çizilince sayfayı yenile
  function ilceyeGec(id, gecis) {
    kaydet();
    for (const b of altEl.querySelectorAll('.basBasla')) { b.disabled = true; b.textContent = 'Yükleniyor…'; }
    if (gecisPerdesi) { gecisPerdesi(ilceAdi(id)); menuEl.style.display = 'none'; } // perde (#durum) menünün altında kalırdı
    setTimeout(() => ilceyeGit(id, gecis), 60);
  }

  const altYaz = () => { const e = $('menuAlt'); if (e) e.textContent = `${durak ? 'Duraklatıldı · ' : ''}${TLY(isler.para ?? 0)}`; };
  const ilceAl = (id) => { const oldu = !!ctx.ekonomi?.ilceAl(id, ilceAdi(id)); altYaz(); return oldu; };

  // Kilitli ilçe: oyun durur, tek kart. gecis: ilçe açılınca ilceyeGit'e verilen geçiş; don(): vazgeçince (sınırda araba geri döner).
  // Sınırda ilce.js ilceKapisi, haritada kapı durağı açar (ikisi de ornek.js'ten)
  function ilceKilitAc(id, gecis, don = null) {
    if (menuAcik || !duraklatAc()) return false;
    const ad = ilceAdi(id), eksik = Math.max(0, ILCE_UCRET - (isler.para ?? 0)), isVar = isler.etkin || gorevler?.aktif;
    const vazgec = () => { don?.(); menuKapat(); };
    panelAc(''); menuEl.classList.add('hazir'); geriYol = vazgec;
    altEl.innerHTML = `<h3>Kilitli ilçe</h3><div class="hazirAd">${ad}</div>`
      + `<div class="basNot">${eksik ? `Açmak için ${TLY(eksik)} daha biriktir.` : `Bir kez ödersin, hep açık kalır.${isVar ? ' Elindeki iş yarım kalır.' : ''}`}</div>`
      + `<button type="button" id="kilitAc" class="basBasla"${eksik ? ' disabled' : ''}>${eksik ? `Kilitli · ${TLY(ILCE_UCRET)}` : `Aç ve geç · ${TLY(ILCE_UCRET)}`}</button>`
      + `<div class="hazirAlt"><button type="button" id="kilitDon">${don ? 'Geri dön' : 'Vazgeç'}</button></div>`;
    $('kilitAc')?.addEventListener('click', () => { if (ilceAl(id)) ilceyeGec(id, gecis); });
    $('kilitDon')?.addEventListener('click', vazgec);
    return true;
  }

  // açılışta Başla'nın ilk adımı (seçince saat ve mevsim gelir), duraklatmada "İlçe değiştir"
  function ilceCiz() {
    const yeni = !durak, S = { ...sec, ilce: yeniIlce ?? ILCE }, isVar = durak && (isler.etkin || gorevler?.aktif);
    panelAc(yeni ? 'menuBasla' : 'menuIlce'); if (yeni) yeniIlce = S.ilce;
    ilceSecimCiz(altEl, S, {
      geri: panelKapat, uyari: isVar ? 'Elindeki iş yarım kalır' : '', yeni, para: () => ctx.ekonomi?.para() ?? 0, al: ilceAl,
      devam: () => {
        if (yeni) { yeniIlce = S.ilce; saatCiz(); return; }
        if (S.ilce === ILCE) { panelKapat(); basla(); return; }
        ilceyeGec(S.ilce, { tur: 'menu', ...(secimDegisti ? { saat: sec.saat } : {}) }); // sayfa yeni ilçeyle açılır, tek "Başla" bekler (hazirCiz)
      },
    });
  }

  function saatCiz() {
    const not = () => `${HIZ_SECENEK.find((x) => x[0] === sec.hiz)[2]}. Oyunda da değişir: Telefon, Ayar.`;
    panelYaz(yeniIlce ? 'menuBasla' : 'menuSaat', yeniIlce ? `${ilceAdi(yeniIlce)} · Saat ve mevsim` : 'Saat ve mevsim',
      `<div class="basBaslik">Gün saati</div><div class="basSecim" data-grup="saat">${SAAT_SECENEK.map(([k, ad, alt]) => secimDugme(sec, 'saat', k, ad, k === 'kayit' ? kaldigiSaat() : k === 'simdi' ? simdiSaat() : alt)).join('')}</div>`
      + `<div class="basBaslik">Mevsim</div><div class="basSecim" data-grup="mevsim">${MEVSIM_SECENEK.map(([k, ad]) => secimDugme(sec, 'mevsim', k, ad, k === 'takvim' ? mevsimAdi(k) : '')).join('')}</div>`
      + `<div class="basBaslik">Zaman akışı (oyunda 1 gün ne kadar sürsün)</div><div class="basSecim" data-grup="hiz">${HIZ_SECENEK.map(([k, ad, , kisa]) => secimDugme(sec, 'hiz', k, ad, kisa)).join('')}</div>`
      + `<div class="basNot" id="basNot">${not()}</div>`
      + `<button type="button" id="basBasla" class="basBasla">${durak ? 'Devam et' : 'Başla'}</button>`, yeniIlce ? ilceCiz : panelKapat);
    secimBagla(sec, (grup) => { secimDegisti = true; baslangicYaz({ ...baslangicOku(), [grup]: sec[grup], basladi: durak || oynandiMi(kayit) }); $('basNot').textContent = not(); ozetYaz(); onizle(); });
    $('basBasla')?.addEventListener('click', yeniBasla);
  }

  // İlçe duraklatmadan değiştirildi, sayfa yeni ilçeyle geldi: seçim yeniden sorulmaz, tek "Başla"
  function hazirCiz() {
    panelAc(''); menuEl.classList.add('hazir');
    altEl.innerHTML = `<h3>İlçe hazır</h3><div class="hazirAd">${ILCE_AD}</div><div class="basNot">${ozetYazi(sec)}</div>`
      + '<button type="button" id="basBasla" class="basBasla">Başla</button>'
      + '<div class="hazirAlt"><button type="button" id="hazirSaat">Saat ve mevsim</button><button type="button" id="hazirMenu">Ana menü</button></div>';
    $('basBasla')?.addEventListener('click', yeniBasla);
    $('hazirSaat')?.addEventListener('click', saatCiz);
    $('hazirMenu')?.addEventListener('click', panelKapat);
  }

  // Ava çık → mevsim ve gün saati (baştan şu anki hâl seçili: dokunulmazsa hava ve ışık değişmez) → doğrudan av sahasına (Yiğityatağı dağı, kipler/av.js)
  // av tüfeği yoksa kilitli (fiyat ve ad ekonomi.js'ten): { yazi, not } | null
  function avKilit() {
    if (!ilceAcikMi('dogubayazit')) return { yazi: `Doğubayazıt kilitli · ${TLY(ILCE_UCRET)}`, not: 'Av sahası Doğubayazıt\'ta. Önce ilçeyi aç: Duraklat, İlçe değiştir.' };
    const E = ctx.ekonomi; if (!E?.isAcikMi || E.isAcikMi('av')) return null;
    const TL = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`, f = E.fiyat('tufek'), eksik = f - E.para();
    return { yazi: `${E.ad('tufek')} gerekir · ${TL(f)}`, not: `Doğubayazıt'taki Av Bayii'nden alınır. ${eksik > 0 ? `${TL(eksik)} daha biriktir.` : 'Paran yetiyor.'}` };
  }
  function avCiz(geri = panelKapat) {
    const kilit = avKilit(), isVar = isler.etkin || gorevler?.aktif;
    const avSec = { saat: 'kayit', mevsim: sec.mevsim === 'takvim' ? varsayilanMevsim() : sec.mevsim };
    panelYaz('menuAv', 'Ava çık',
      `<div class="basNot">Yiğityatağı dağı, Doğubayazıt. ${isVar ? 'Elindeki iş yarım kalır.' : 'Araban ve bir traktör sırttaki açıklıkta durur.'}</div>`
      + `<div class="basBaslik">Mevsim</div><div class="basSecim" data-grup="mevsim">${MEVSIM_SECENEK.filter(([k]) => k !== 'takvim').map(([k, ad]) => secimDugme(avSec, 'mevsim', k, ad, k === 'kis' ? 'Karlı' : '')).join('')}</div>`
      + `<div class="basBaslik">Gün saati</div><div class="basSecim" data-grup="saat">${SAAT_SECENEK.filter(([k]) => k !== 'simdi').map(([k, ad, alt]) => secimDugme(avSec, 'saat', k, k === 'kayit' ? 'Şu an' : ad, k === 'kayit' ? menuSaat() : alt)).join('')}</div>`
      + '<div class="basNot">Koşma, çömel ya da pusu kulesinde bekle. Ayı, kurt ve dağ keçisi korunur, vurana ceza. Avını kasabadaki Av Bayii\'nde sat.</div>'
      + (kilit ? `<div class="basNot">${kilit.not}</div><button type="button" id="avBasla" class="basBasla" disabled>${kilit.yazi}</button>` : '<button type="button" id="avBasla" class="basBasla">Ava çık</button>'), geri);
    secimBagla(avSec);
    $('avBasla')?.addEventListener('click', () => {
      if (avKilit()) return;
      if (!DOGU) { ilceyeGec('dogubayazit', { tur: 'av', saat: avSec.saat, mevsim: avSec.mevsim }); return; } // av sahası Doğubayazıt'ta
      menuKapat({ ...sec, saat: avSec.saat, mevsim: avSec.mevsim, av: true });
    });
  }

  let ayarSekme = null; // telefonda ilk açılan: sürüş ekranı (resimli üç kart; seçilen hemen geçerli olur)
  function ayarCiz() {
    const dokun = dokunmadaMi(); ayarSekme ??= dokun ? 'ekran' : 'goruntu';
    const secenek = (L, secili) => L.map(([k, ad]) => `<option value="${k}" ${k === secili ? 'selected' : ''}>${ad}</option>`).join('');
    const satir = (ad, ic) => `<div class="ayarSatir"><span>${ad}</span>${ic}</div>`;
    const govde = ayarSekme === 'ekran'
      ? `<div class="ekranSecim">${EKRANLAR.map((e) => `<button type="button" data-ek="${e.kod}" class="${e.kod === ekranAl() ? 'etkin' : ''}"><img src="varlik/ekran/${e.kod}.webp" width="492" height="222" alt=""><b>${e.ad}</b><small>${e.alt}</small></button>`).join('')}</div>`
      : ayarSekme === 'goruntu'
      ? satir('Kalite', `<select id="mKal">${secenek([['oto', 'Otomatik (FPS)'], ['normal', 'Normal'], ['dusuk', 'Düşük']], kalite)}</select>`)
        + satir('Hava', `<select id="mHava">${secenek([['acik', 'Açık'], ['yagmur', 'Yağmur'], ['kar', 'Kar (Kış)']], hava)}</select>`)
        + satir('Görsel üslup', `<select id="mStil">${secenek(stiller.map((s, i) => [s.kod, `${i + 1}. ${s.ad}`]), aktifStil.kod)}</select>`)
        + satir('Karakter', `<select id="mKarakter">${secenek(KARAKTER_SECENEKLERI.map((k) => [k.kod, k.ad]), karakterSecimi())}</select>`)
      : ayarSekme === 'dunya'
        ? satir('İpuçları', '<button type="button" id="mIpucu">Yeniden göster</button>')
          + satir('Bakiye', `<b>${isler.para.toLocaleString('tr-TR')} ₺</b>`)
          + satir('Damga · Başarım', `<b>${damgaSet.size}/${DAMGA_YERLERI.length} · ${basarimSet.size}/${BASARIMLAR.length}</b>`)
        : satir('Ses', `<button type="button" id="mSes">${ses.sessiz ? 'Kapalı, aç' : 'Açık, kapat'}</button>`);
    panelYaz('menuAyarlar', 'Ayarlar',
      `<div class="menuSekmeBar">${[...(dokun ? [['ekran', 'Sürüş ekranı']] : []), ['goruntu', 'Görüntü'], ['dunya', 'Oyun'], ['ses', 'Ses']].map(([k, ad]) => `<button type="button" data-as="${k}" class="${ayarSekme === k ? 'etkin' : ''}">${ad}</button>`).join('')}</div>${govde}`);
    for (const b of altEl.querySelectorAll('[data-as]')) b.addEventListener('click', () => { ayarSekme = b.dataset.as; ayarCiz(); });
    for (const b of altEl.querySelectorAll('[data-ek]')) b.addEventListener('click', () => { ekranSec(b.dataset.ek); for (const q of altEl.querySelectorAll('[data-ek]')) q.classList.toggle('etkin', q === b); });
    $('mStil')?.addEventListener('change', (e) => urlDegistir({ stil: e.target.value }));
    $('mHava')?.addEventListener('change', (e) => havaDegistir(e.target.value));
    $('mKarakter')?.addEventListener('change', (e) => karakterSecimiKaydet(e.target.value));
    $('mKal')?.addEventListener('change', (e) => urlDegistir({ kalite: e.target.value === 'oto' ? null : e.target.value, ao: e.target.value === 'dusuk' ? '0' : null }));
    $('mIpucu')?.addEventListener('click', (e) => { ipuclariBastan(); e.target.textContent = 'Tamam'; e.target.disabled = true; });
    $('mSes')?.addEventListener('click', () => { const kap = ses.sessizDegistir(); if ($('sesDurum')) $('sesDurum').textContent = kap ? 'Sessiz' : 'Ses'; kaydet(); ayarCiz(); });
  }

  // Kontroller: bilgisayarda en gerekli 8 tuş, gerisi "Hepsi" ile; telefonda dokunma anlatılır
  const TUS_TEMEL = [[['W', 'A', 'S', 'D'], 'Sür, yürü'], [['Boşluk'], 'El freni, zıpla'], [['F'], 'Bin, in, konuş, iş al'], [['C'], 'Kamera'], [['H'], 'Harita'], [['T'], 'Telefon'], [['Shift'], 'Koş'], [['Esc'], 'Duraklat']];
  const TUS_EK = () => [[['Fare'], 'Sürükle, çevrene bak'], [['J'], 'Far'], [['Q', 'E'], 'Sinyal'], [['B'], 'Korna'], [['K'], 'Garaj'], [['R'], ctx.yolaDon?.don ? 'Yola dön; yayayken arabana dön' : 'Başa dön'], [['M'], 'Ses'], [['P'], 'Fotoğraf'],
    [['J', 'L', 'I', 'K', 'U', 'O', 'N', 'M'], 'Kepçe: kabin, bom, kol, kova'], [['R', 'G'], 'Dozer bıçağı'], [['B'], 'Kamyon damperi'], [['Tık'], 'Av: ateş (ilk tık fareyi kilitler)'], [['Sağ tık', 'V'], 'Av: dürbün'], [['R', 'C', 'Shift'], 'Av: doldur, çömel, koş']];
  const DOKUN = [['Direksiyon', 'Tut, çevir. Yavaşken bol, hızlıyken az'], ['Pedallar', 'Sağdaki gaz, solundaki fren'], ['Korna', 'Direksiyonun ortasına bas'], ['Kapı simgesi', 'Araçtan in. Durunca çıkar'],
    ['Sarı düğme', 'Bin, konuş, iş al'], ['Yürürken', 'Ekranın solunda parmağını sürükle'], ['Ekranın sağı', 'Sürükle, çevrene bak'], ['Küçük harita', 'Dokun, büyür'], ['Üç çizgi', 'Garaj, far, hava, ses, duraklat'], ['Ayarlar', 'Üç sürüş ekranından birini seç']];
  function kontrolCiz(hepsi = false) {
    const tus = ([L, ne]) => `<div>${L.map((t) => `<kbd>${t}</kbd>`).join('')}</div><div>${ne}</div>`;
    panelYaz('menuKontroller', 'Kontroller', dokunmadaMi()
      ? `<div class="kontrolGrid dokun">${DOKUN.map(([ad, ne]) => `<b>${ad}</b><div>${ne}</div>`).join('')}</div>`
      : `<div class="kontrolGrid">${(hepsi ? [...TUS_TEMEL, ...TUS_EK()] : TUS_TEMEL).map(tus).join('')}</div><button type="button" class="menuSade" id="tusHepsi">${hepsi ? 'Kısa liste' : 'Hepsi'}</button>`);
    $('tusHepsi')?.addEventListener('click', () => kontrolCiz(!hepsi));
  }

  function kunyeCiz() {
    panelYaz('menuKunye', 'Künye', `<p class="menuYazi">${meta.atif}</p>`
      + '<p class="menuYazi">Kaynaklar: TDV İslâm Ansiklopedisi, T.C. Kültür ve Turizm Bakanlığı, T.C. Ağrı Valiliği, HGM / TDF (Ağrı Dağı 5.137 m). Tüm 3B yapılar, dokular ve sesler kodla üretilmiştir.</p>');
  }

  // düğmeler her açılışta yazılır: açılışta "Başla" ve (kayıt varsa) "Devam et"; duraklatmada "Devam et", ilçe, saat ve (varsa) "Yola dön"
  function menuKur() {
    if (!menuEl) {
      menuEl = document.createElement('div'); menuEl.id = 'acilisMenu';
      menuEl.innerHTML = '<div id="menuSol"><img class="menuLogo" src="marka/logo.png" alt="ROTA AĞRI" width="960" height="213" draggable="false"><div id="menuDugmeler"></div></div>'
        + '<div id="menuAltPanel"></div><div id="menuAlt"></div><div id="menuSurum">Erken erişim</div>';
      document.body.appendChild(menuEl);
      altEl = $('menuAltPanel');
    }
    menuEl.classList.toggle('durak', durak);
    const D = [...(durak ? [['menuIlce', 'İlçe değiştir', ilceCiz], ['menuSaat', 'Saat ve mevsim', saatCiz], ctx.yolaDon?.don ? ['menuYolaDon', 'Yola dön', () => { menuKapat(); ctx.yolaDon.don(); }] : null] : []),
      ['menuAyarlar', 'Ayarlar', ayarCiz], ['menuKontroller', 'Kontroller', () => kontrolCiz()], ['menuKunye', 'Künye', kunyeCiz]].filter(Boolean);
    const devam = !durak && oynandiMi(kayit);
    $('menuDugmeler').innerHTML = `<button id="menuBasla" type="button"><span>${durak ? 'Devam et' : 'Başla'}</span><small${durak ? ' id="menuOzet"' : ''}>${durak ? ozetYazi() : 'İlçe, saat ve mevsim seç'}</small></button>`
      + (devam ? `<button id="menuDevam" type="button"><span>Devam et</span><small id="menuOzet">${ozetYazi()}</small></button>` : '')
      + D.map(([id, ad]) => `<button id="${id}" type="button">${ad}</button>`).join('');
    $('menuBasla')?.addEventListener('click', basla);
    $('menuDevam')?.addEventListener('click', devamEt);
    for (const [id, , f] of D) $(id)?.addEventListener('click', f);
    altYaz();
    panelKapat();
  }

  function menuGoster() {
    if (!menuAcik || menuEl) return;
    if (ILCE_GECIS?.tur === 'yol') { menuKapat({ ...baslangicOku(), saat: 'kayit' }); return; } // başka ilçeden arabayla gelindi: menüsüz devam
    if (ILCE_GECIS?.tur === 'av') { menuKapat({ ...baslangicOku(), saat: ILCE_GECIS.saat ?? 'kayit', mevsim: ILCE_GECIS.mevsim ?? baslangicOku().mevsim, av: true }); return; }
    menuKur();
    if (ILCE_GECIS?.tur === 'basla') { menuEl.style.display = 'none'; oyunaGec(sec); return; } // Başla'da başka ilçe seçildi: saat ve mevsim orada seçilmişti, oyun kendiliğinden başlar
    menuEl.style.display = 'flex';
    if (ILCE_GECIS?.tur === 'menu') hazirCiz();
    else if (yeniSecildi() && !oynandiMi(kayit)) { yeniIlce = ILCE; saatCiz(); } // "Oyun nereden başlasın?" az önce cevaplandı: ilçe yeniden sorulmaz
  }

  // ---- Etkin iş ya da görev: hedef kartı (surus-ekran.js) ve harita için tek kaynak ----
  // { tur: 'kurye' | 'gorev', ad, yazi, hedef: { x, z, ad } | null, kalan: m | null, sure: sn | null } ya da null. Kendi kartı olan meslekler (taksi, taşıma…) burada yok.
  function etkinBilgi() {
    const e = isler.etkin, h = e ? isler.hedef() : gorevler?.hedef?.() ?? null;
    if (!e && !gorevler?.aktif) return null;
    const k = ctx.kip.konum(), al = e?.asama === 'alis';
    const kalan = h ? Math.round(sonRota?.uzunluk ?? Math.hypot(h.x - k.x, h.z - k.z)) : null;
    const hedef = h ? { x: h.x, z: h.z, ad: h.ad || (e ? 'Teslim adresi' : gorevler.aktif.ad) } : null;
    if (!e) return { tur: 'gorev', ad: gorevler.aktif.ad, yazi: yaziCevir(gorevler.bilgi()), hedef, kalan, sure: null };
    return { tur: 'kurye', ad: `Kurye · ${e.yuk.ad}`, yazi: al ? `Yükü al: ${e.alis.ad}` : 'Adrese teslim et', hedef, kalan, sure: al || !Number.isFinite(e.sure) ? null : Math.max(0, Math.round(e.sure - (isSn - e.baslangic))) };
  }

  // ---- Her kare güncelleme ----
  let gecenOyunSn = 0, isSn = 0; // isSn: kurye süresi; büyük harita açıkken durur (yola bakan ceza yemesin)
  let kayitSayac = 0, rotaYaziSayac = 0, damgaSayac = 0;

  function guncelle(dt, k) {
    if (durak) return; // duraklatıldı: iş süresi ve bildirim bekler
    gecenOyunSn += dt;
    if (!ctx.harita?.acikMi?.()) isSn += dt;
    kayitSayac += dt;
    if (kayitSayac > 15) { kayitSayac = 0; kaydet(); }

    bildirimGuncelle(dt);

    // Hedef halka nabız animasyonu
    if (hedefHalka.visible) {
      const s = 1 + Math.sin(gecenOyunSn * 4.5) * 0.12;
      hedefHalka.scale.set(s, 1, s);
    }

    // Kurye işi durum güncelleme (6 m'ye girince otomatik alış/teslim)
    const olay = isler.guncelle(k.x, k.z, isSn);
    if (olay?.olay === 'alindi') {
      bildir(`Yük alındı: ${olay.is.yuk.ad} → teslim adresine götür!`);
      rotaYenile(k.x, k.z);
    } else if (olay?.olay === 'teslim') {
      fisGoster(olay.fis);
      basarimAc('ilk-teslimat');
      mevcutTeklifler = [];
      rotaYenile(k.x, k.z);
      kaydet();
    }

    // Etkin işte veya meslek görevinde 2 sn'de bir rotayı güncelle; yazı (sürüş ekranı yoksa) saniyede 4 kez
    if (isler.etkin || gorevler?.aktif) {
      rotaSayac += dt;
      if (rotaSayac >= 2.0) {
        rotaSayac = 0;
        rotaYenile(k.x, k.z);
      }
      rotaYaziSayac += dt;
      if (ctx.surusEkran) rotaYaz('');
      else if (rotaYaziSayac >= 0.25) {
        rotaYaziSayac = 0;
        const b = etkinBilgi();
        if (b) {
          const don = b.tur === 'kurye' || gorevler.rotaYol() ? siradakiDonus(sonRota?.nokta, yollar).yazi : '';
          rotaYaz(`<b>${b.ad}</b><br><small>${[b.yazi, don, b.kalan === null ? '' : mesafeMetin(b.kalan), b.sure === null ? '' : `Süre ${b.sure} sn`].filter(Boolean).join(' · ')}</small>`);
        }
      }
    } else {
      if (hedefHalka.visible) rotaYenile(k.x, k.z);
      rotaYaz('');
    }

    // Pasaport damgaları & başarımlar denetimi (pasaj dışındayken; saniyede 4 kez yeter)
    damgaSayac += dt; if (damgaSayac < 0.25) return;
    damgaSayac = 0;
    if (!ctx.pasaj?.icerde) {
      for (const d of DOGU ? DAMGA_YERLERI : []) {
        if (!damgaSet.has(d.id) && Math.hypot(k.x - d.x, k.z - d.z) < d.r) {
          damgaAc(d.id, d.ad);
          if (d.id === 'r1382693') basarimAc('saray');
          if (d.id === 'n1502162942') basarimAc('kale');
          if (d.id === 'meteor' || d.id === 'nuh') basarimAc('meteor-nuh');
        }
      }
      if (DOGU && !basarimSet.has('zirve') && (k.y >= 5060 || Math.hypot(k.x - DAG_NOKTALAR.zirve.x, k.z - DAG_NOKTALAR.zirve.z) < 95)) {
        basarimAc('zirve');
      }
      if (!basarimSet.has('kayak') && ctx.kip.aktifAd === 'kayak') basarimAc('kayak');
      if (!basarimSet.has('balon') && ctx.kip.aktifAd === 'balon' && k.y > zemin.y(k.x, k.z) + 12) basarimAc('balon');
    } else {
      if (!basarimSet.has('pasaj')) basarimAc('pasaj');
    }

    // Telefon açıkken saat göstergesini taze tut
    if (telAcik && zaman) { const y = menuSaat(), e = $('telSaat'); if (e && e.textContent !== y) e.textContent = y; }
  }

  return {
    get menuAcik() { return menuAcik; },
    menuGoster,
    get telAcik() { return telAcik; },
    telefonAcKapa,
    telefonKapat,
    fisKapat,
    etkinRota: () => sonRota?.nokta ?? null,
    etkinBilgi,
    isIptal() { if (isler.etkin) { isler.etkin = null; bildir('İş bırakıldı'); } else gorevler?.iptal(); rotaYenile(0, 0); }, // hedef kartındaki ✕ (surus-ekran.js)
    duraklat: () => duraklatAc(),
    avAc, ilceKilitAc,
    get duraklatAcik() { return durak; },
    baglaGorevler(g) { gorevler = g; },
    basarimAc,
    kaydet,
    guncelle,
    bildir,
  };
}
