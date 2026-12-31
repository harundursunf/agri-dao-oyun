import * as BINA from './bina.js';
import { alan, karistir, tersCevir, tabanOlcu, LEVHALAR, levhaUV } from './bina.js';
import { TIP, kodUV } from './bina-cephe.js';
import { IS_KOLLARI } from './cadde-tabela.js';
import { DOGU, YENI, ILCE } from './ilce.js';
import { VITRIN_RESIM, VITRIN_IS, VITRIN_KARMA, vitrinKod } from './vitrin-tur.js';
import { GORUNUS } from './levha.js';
import { merkezdeMi } from './mahalle.js';
import { AYAR } from './sahne.js';

// Sıva, zemin kat, söve ve kat bandı birlikte seçilir.
const RENKLER = [
  ['#d5c8b3', '#a99e90', '#f0e8da', '#816251'],
  ['#c1bdb3', '#918f88', '#e6e3db', '#5d6669'],
  ['#d2ab93', '#b28b75', '#f2e5d6', '#874e40'],
  ['#e0d6c5', '#bfb4a5', '#afa397', '#69625b'],
  ['#b2bbbe', '#878e90', '#e0e3e1', '#566673'],
  ['#c8c3a9', '#a29d88', '#ede8d8', '#6e705c'],
  ['#d6bb94', '#ae967b', '#f1e6d2', '#795141'],
];
const BRIKET = new Set(['#9b968e', '#a8a39a', '#8f8a83', '#b0a898']);
const aracYolu = q => q.sinif !== 'yaya';

// bina.js ile aynı kenar sırası, kapı merkezi ve basamak ölçüleri.
function girisBos(t, yd, dizin, zemin) {
  const ters = alan(t.taban) > 0, p = ters ? tersCevir(t.taban) : t.taban;
  let kot = -Infinity, uzun = null, on = null, yolVar = false;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], z = p[i + 1], j = (i + 2) % p.length;
    kot = Math.max(kot, zemin.y(x, z));
    const dx = p[j] - x, dz = p[j + 1] - z, L = Math.hypot(dx, dz);
    if (L < 0.2) continue;
    const ex = dx / L, ez = dz / L, e = { x, z, L, ex, ez };
    if (!uzun || L > uzun.L) uzun = e;
    const k = ters ? (p.length - 4 - i + p.length) % p.length : i;
    if (Array.isArray(t.onYuz) ? !t.onYuz.includes(k / 2) :
        L < 2.5 || yd.mesafe(x + dx / 2 - ez * 1.5, z + dz / 2 + ex * 1.5) >= 4) continue;
    yolVar = true;
    if (!on && L >= (t.dukkan ? 9 : t.pEn + 0.6)) on = e;
  }
  if (!yolVar && !Array.isArray(t.onYuz)) on = uzun;
  if (!on || on.L < (t.dukkan ? 9 : 2.5)) return false;
  const { x, z, L, ex, ez } = on;
  const n = Math.max(1, Math.floor(L / t.pAralik)), bolum = Math.round((L - 0.6) / 4);
  const s = t.dukkan ? 1.5 + Math.ceil(bolum / 2) * (L - 3) / bolum :
    L / 2 + (n % 2 ? 0 : t.pAralik / 2);
  for (let j = 0; j < (t.dukkan ? 12 : 16); j++) {
    const d = t.dukkan ? 0.35 + j * 0.3 : 0.94 + j * 0.31;
    const mx = x + ex * s - ez * d, mz = z + ez * s + ex * d;
    const yer = zemin.y(mx, mz), h = kot + (t.dukkan ? 0.04 : 0) - j * 0.17;
    if (j && !t.dukkan && yer >= h) break;
    for (const a of [-1, 0, 1]) {
      const bx = mx + a * ex, bz = mz + a * ez;
      if (dizin.icinde(bx, bz) || yd.mesafe(bx, bz, aracYolu) < 0.2) return false;
    }
    if (yer >= h - (t.dukkan ? 0.17 : 0)) break;
  }
  return true;
}

export function merkezCepheleri(tanimlar, sehir, duzen, kutu, yd, dizin, zemin) {
  const elle = new Map(), bos = {};
  for (const b of sehir.binalar) if (b.ek) elle.set(b.id, b.ek);
  for (const t of tanimlar.values()) {
    if (!['apartman', 'mustakil', 'depo'].includes(t.tur)) continue;
    if (!t.mahalle && !merkezdeMi(t.taban, sehir.mahalleSinirlari, kutu)) continue;
    const ek = elle.get(t.id) ?? bos, ayar = duzen?.binalar?.[t.id] ?? bos;
    const ata = (k, v) => {
      if (!Object.hasOwn(ek, k) && !Object.hasOwn(ayar, k)) t[k] = v;
    };
    const [x, z] = t.taban, sec = k => karistir(x, z, k);
    const [cephe, alt, sove, bant] = RENKLER[Math.floor(sec(101) * RENKLER.length)];
    const briket = BRIKET.has(t.cephe), apartman = t.tur === 'apartman';
    if (!briket && !ek?.cephe && !ayar?.cephe) {
      ata('cephe', cephe);
      ata('zemin', alt);
    }
    if (briket || t.tur === 'depo') {
      // Sıvasız duvarı koru. Sacın yaşına göre mat gri, oksit ve soluk kiremit.
      if (t.cati !== 'duz') ata('catiRenk', ['#727a7f', '#906050', '#977266', '#949895'][Math.floor(sec(107) * 4)]);
      if (t.tur === 'depo') continue;
    }
    if (briket || t.yarim) ata('cerceve', sec(108) < 0.5 ? '#cfcac0' : '#efece6');
    if (!briket && !t.yarim) {
      ata('silme', t.kat > 1 && (apartman || sec(102) < 0.35));
      ata('silmeRenk', sec(103) < 0.45 ? bant : sove);
      if (apartman && t.kat >= 3 && sec(104) < 0.4) {
        ata('pEn', 1.55);
        ata('pBoy', 1.58);
        ata('pAlt', 0.8);
      }
      if (t.dukkan || girisBos(t, yd, dizin, zemin)) ata('sove', sove);
    }
    if (t.dukkan) {
      if (t.kat > 1 && girisBos(t, yd, dizin, zemin)) ata('giris', true);
      ata('kepenk', ['#858b8c', '#9f9f99', '#737b80'][Math.floor(sec(105) * 3)]);
      ata('tenteRenk', ['#833d35', '#305a54', '#35506a', '#955e34'][Math.floor(sec(106) * 4)]);
    }
  }
  if (!DOGU) dukkanCesitle(tanimlar, sehir, duzen, yd, dizin, zemin);
}

// ---------- dükkân çeşidi (Doğubayazıt dışındaki yedi ilçe) ----------
// Dükkânlı binanın ön yüzü cadde-tabela.js'teki bölmeyle AYNI dükkânlara ayrılır; her dükkâna konumundan tohumlu bir "kart" çıkar: kepenk, vitrin, tente,
// alın (tabela üstünde yükselen duvar), klima, tabela lambası, kapı önündeki mal. Parçaları binanın ayrıntılı ağına dukkanCiz yazar (bina.js'in dükkân
// kancası): yeni çizim çağrısı yok, uzakta kurulmaz. Tek katlı dükkânın boyu dYuk alanından gelir. TAHMİN: hangi dükkânın ne sattığı ve nasıl göründüğü.
//   T.cesit: 1 → dükkânları kanca çizer | T.bolme: { kenar: [{ s, en, ad, … }] } | T.dukkanMal: { kenar: [{ s, en, der, tur }] }
//   E.tabelaVar: 1 tabelayı çarşının modülü çizer, 2 yalnız masaüstünde çizer; yoksa levhayı kanca çizer (T.levhaKendi). Bu ilçelerde sokak.js cadde tabelası çizmez
//   E.ustYapi: üst katları başka modül çizer (taslicay-carsi.js), boyu değişmez | E.tenteKendi: tenteyi de o çizer, değeri üst noktanın kottan yüksekliği | E.malBaska, E.malHaric: ['İŞ', …]: malı o çarşının modülü koyar
const rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }; // cadde-tabela.js ile aynı
const IS_AD = IS_KOLLARI.map((k) => k[0]);
const SIK = ['MARKET', 'BERBER', 'LOKANTA', 'ÇAY EVİ', 'TELEFON', 'GİYİM', 'MANAV', 'KASAP', 'FIRIN', 'NALBUR', 'TERZİ', 'TOPTAN GIDA', 'ELEKTRİK', 'KURUYEMİŞ', 'OTO PARÇA', 'EMLAK', 'AYAKKABI', 'ZÜCCACİYE'], SECIM = [...IS_AD, ...SIK, ...SIK]; // sık görülen işler ağırlıklı
const TEK_BOY = [3.4, 3.6, 3.9, 4.2]; // tek katlı dükkânın boyu (m); az sayıda: her yeni değer bir pencere ön ayarı harcar (bina-cephe.js)
const ONCEDEN_MAL = new Set(['MANAV', 'MARKET', 'TOPTAN GIDA', 'SU BAYİİ', 'FIRIN', 'ÇAY EVİ', 'KAHVALTI SALONU', 'CAFE', 'ÇİÇEKÇİ', 'NALBUR', 'BOYA', 'OTO PARÇA', 'HALI · PERDE', 'GİYİM', 'ÇOCUK GİYİM', 'SPOR GİYİM', 'TEKSTİL']); // malını sokak-esya.js (IS_ONU) koyar
const MAL_TUR = { // iş kolu → [eşya, …]; yer bulan ilki konur
  'ZÜCCACİYE': ['leken'], 'KURUYEMİŞ': ['cuval'], 'AYAKKABI': ['raf', 'valiz'], 'KIRTASİYE': ['raf'], 'LOKANTA': ['pano', 'iskemle'], 'PASTANE': ['pano'], 'TAVUK DÖNER': ['pano'], 'BERBER': ['iskemle'], 'KUAFÖR': ['saksi'], 'TERZİ': ['iskemle'], 'ELEKTRİK': ['iskemle'],
  'EMLAK': ['saksi', 'iskemle'], 'SİGORTA': ['saksi'], 'ECZANE': ['saksi'], 'OPTİK': ['saksi'], 'KUYUMCU': ['saksi'], 'DİŞ KLİNİĞİ': ['saksi'], 'BİLGİSAYAR': ['pano'], 'MOBİLYA': ['iskemle'], 'KASAP': ['iskemle'], 'TELEFON': ['pano'], 'İNŞAAT': ['leken'],
  // ortak dükkân önü düzeninin (sokak-esya.js) çalışmadığı yerde
  MANAV: ['kasa', 'karpuz'], MARKET: ['damacana', 'cuval', 'ekmek'], 'TOPTAN GIDA': ['cuval', 'damacana'], 'SU BAYİİ': ['damacana'], FIRIN: ['ekmek'], 'ÇAY EVİ': ['cay', 'iskemle'], CAFE: ['cay', 'pano'], 'KAHVALTI SALONU': ['cay', 'pano'], NALBUR: ['hortum', 'leken'], BOYA: ['leken'], 'GİYİM': ['aski', 'valiz'], 'ÇOCUK GİYİM': ['aski'], 'SPOR GİYİM': ['aski'], 'TEKSTİL': ['hali', 'aski'], 'HALI · PERDE': ['hali'], 'ÇİÇEKÇİ': ['saksi'], 'OTO PARÇA': ['pano'],
};
// Tabelayı çizen çarşı modülü olmayan dükkânda (Merkez, Taşlıçay, Eleşkirt, Hamur) levha kancadan: yazı atlasındaki 18 genel ad (levha.js). İş kolu → o adlardan ona yakın olanlar
const YAZI = { MARKET: ['BAKKAL'], 'TOPTAN GIDA': ['BAKKAL', 'ZÜCCACİYE'], 'KURUYEMİŞ': ['BAKKAL', 'PASTANE'], 'SU BAYİİ': ['BAKKAL'], 'GİYİM': ['TUHAFİYE', 'TERZİ'], 'ÇOCUK GİYİM': ['TUHAFİYE', 'TERZİ'], 'SPOR GİYİM': ['TUHAFİYE', 'TERZİ'], 'TEKSTİL': ['TUHAFİYE', 'TERZİ'], 'HALI · PERDE': ['TUHAFİYE', 'ZÜCCACİYE'], 'AYAKKABI': ['TUHAFİYE', 'TERZİ'], 'TAVUK DÖNER': ['LOKANTA'], CAFE: ['ÇAY EVİ', 'PASTANE'], 'KAHVALTI SALONU': ['ÇAY EVİ', 'LOKANTA'], BOYA: ['NALBUR'], 'ELEKTRİK': ['NALBUR'], 'İNŞAAT': ['NALBUR', 'EMLAK'], 'OTO PARÇA': ['NALBUR'], 'MOBİLYA': ['ZÜCCACİYE'], 'SİGORTA': ['EMLAK'], 'BİLGİSAYAR': ['KIRTASİYE'], TELEFON: ['KIRTASİYE', 'OPTİK'], 'ÇİÇEKÇİ': ['TUHAFİYE'] };
const YAZI_IS = { BAKKAL: 'MARKET', 'TUHAFİYE': 'GİYİM' }, YAZI_SIK = [...LEVHALAR, 'BAKKAL', 'BERBER', 'LOKANTA', 'ÇAY EVİ', 'TUHAFİYE', 'NALBUR', 'BAKKAL', 'BERBER', 'ÇAY EVİ', 'KASAP'];
const LEVHA_ZEMIN = ['#b3261e', '#2f5d3a', '#a01d24', '#f1ede4', '#7a4422', '#f0c53a', '#1f3f78', '#22252b', '#6d2a63', '#efe3ea', '#f6f7f5', '#f6f7f5', '#17171a', '#5a1420', '#cfc6b2', '#2b4a66', '#2a62b5', '#f4f1e8', '#1c1b1a', '#b5371f', '#54361f', '#1e5a4a', '#3a8a34', '#f3c831', '#f1f0ec', '#1f7a72', '#efe6d6', '#7b2a4f', '#ef8a1d', '#2b3a48', '#f3c51d', '#16365c', '#0f6f86', '#f2f5f6', '#d25a22', '#f7e3e1']; // levha.js GORUNUS zeminleri (ad × 2 düzen): levhanın iki yanı yazının zemininde sürsün
// ilçenin sokak kayıtlarında olmayan levha adının yerine kayıtta geçen ad (taslicay-guncel.js; dunyaKur'dan önce). L: [[eski, yeni, alt satır, görünüş, görünüş, içi]]; sik: kaydı olmayan dükkânın adları
export function levhaDegis(L, sik) {
  for (const [eski, yeni, alt, g1, g2, ic] of L) { const i = LEVHALAR.indexOf(eski); if (i < 0) continue; LEVHALAR[i] = yeni; GORUNUS[yeni] = [alt, g1, g2]; LEVHA_ZEMIN[i * 2] = g1[0]; LEVHA_ZEMIN[i * 2 + 1] = g2[0]; if (ic) { YAZI_IS[yeni] = ic; YAZI[ic] = [yeni]; } }
  for (const ad in YAZI) YAZI[ad] = YAZI[ad].filter((y) => LEVHALAR.includes(y)); if (sik) YAZI_SIK.splice(0, YAZI_SIK.length, ...sik);
}
const KAPI_SAG = true; // kapı malın karşı yanında çizilir (bina-cephe.js vitrin dalı: köşe rengi r = 2 kapı sağda)
export const malYan = (x, z) => (KAPI_SAG && rast(x, z) < 0.5 ? -1 : 1); // (x, z) ortalı dükkânda kapının karşı yanı: −1 sol, 1 sağ
export const KANCA = typeof BINA.dukkanCizerKur === 'function'; // bina.js'te dükkân kancası var mı; yoksa bina.js ve çarşı modülleri eskisi gibi çizer
export const MAL_OLCU = { leken: [1.25, 0.42], cuval: [1.35, 0.46], raf: [1.2, 0.4], pano: [0.6, 0.5], iskemle: [0.95, 0.5], saksi: [0.5, 0.42], kasa: [1.6, 0.82], damacana: [0.95, 0.62], ekmek: [0.95, 0.5], cay: [1.5, 0.9], aski: [1.4, 0.5], karpuz: [1.3, 0.85], hortum: [0.95, 0.5], valiz: [1.15, 0.42], hali: [0.95, 0.4] }; // [en, der]; en çok 0,9 m taşar
const VITRIN_TIP = { // camın arkası (bina-cephe.js): 0 raf, 1 tezgâh, 2 manken. Kâğıt kaplı boş (3), iri kutu (4) ve camlı tezgâh (5) türleri kullanılmaz: beyaz levha ve dama tahtası gibi okunuyordu
  'GİYİM': 2, 'ÇOCUK GİYİM': 2, 'SPOR GİYİM': 2, 'TEKSTİL': 2, KASAP: 1, PASTANE: 1, KUYUMCU: 1, ALTIN: 1, 'TAVUK DÖNER': 1, 'ÇİĞ KÖFTE': 1, 'BİJUTERİ': 1,
  BERBER: 1, 'KUAFÖR': 1, EMLAK: 1, 'SİGORTA': 1, 'DİŞ KLİNİĞİ': 1, LOKANTA: 1, 'ÇAY EVİ': 1, CAFE: 1, 'KAHVALTI SALONU': 1, 'TERZİ': 1, 'BİLGİSAYAR': 1, 'İNŞAAT': 1, 'OTO KİRALAMA': 1,
};
// camın hemen önünde, doğramaların arasında duran vitrin (vitrinSus): kuyum kadife üstünde altın, ilan cama asılı kâğıt, mal alçak raf, camli tezgâh. Renkler: [malın renkleri]
const NOTR = ['#8d8678', '#a39a86', '#6f6a62', '#5b646c', '#7f7566'], SUS = {
  KUYUMCU: ['kuyum'], ALTIN: ['kuyum'], 'BİJUTERİ': ['kuyum'], EMLAK: ['ilan'], 'SİGORTA': ['ilan'], 'OTO KİRALAMA': ['ilan'],
  NALBUR: ['mal', ['#8a4a3e', '#47627a', '#9a7b3c']], BOYA: ['mal', ['#8a4a3e', '#47627a', '#5d7a55', '#b09a4e']], 'OTO PARÇA': ['mal', ['#3a3f45', '#8a4a3e']], 'ELEKTRİK': ['mal', ['#b0913f', '#47627a']], 'YEM · TOHUM': ['mal', ['#9a7b3c', '#5d7a55']], 'LASTİK': ['mal', ['#2a2c2e', '#33363a']], 'SOBA · BORU': ['mal', ['#3a3f45', '#6b4a3a']],
  'TOPTAN GIDA': ['mal', ['#9a5a3a', '#5d7a55', '#b09a4e']], BAKKAL: ['mal', ['#9a5a3a', '#5d7a55', '#47627a']], MANAV: ['mal', ['#8a5a2e', '#5f7a3a', '#94503a', '#a58a3f']], 'ZÜCCACİYE': ['mal', ['#c9c3b4', '#7f9aa5', '#a5624e']],
  KASAP: ['camli', ['#7d2f2b', '#8f4038', '#6b2a28', '#a06a5c']], FIRIN: ['camli', ['#a8743c', '#8f5f30', '#b98a50']], PASTANE: ['camli', ['#d0bfa4', '#8a5a3c', '#b98a7a']], 'KURUYEMİŞ': ['camli', ['#8a6238', '#a08048', '#6f4e2c', '#b09a66']], 'TAVUK DÖNER': ['camli', ['#8a5a32', '#a0703c', '#6f3f28']], 'ÇİĞ KÖFTE': ['camli', ['#7d3a28', '#5f7a3a']], TELEFON: ['camli', ['#1d1f22', '#2b2f36', '#4a4f57', '#a9adb2']], 'OPTİK': ['camli', ['#26282c', '#5a3c28', '#8f8f8a']],
};
const TENTE_SANS = { MANAV: 0.8, 'ÇAY EVİ': 0.55, LOKANTA: 0.5, CAFE: 0.55, 'TAVUK DÖNER': 0.5, MARKET: 0.5, BAKKAL: 0.55, 'KURUYEMİŞ': 0.45, KASAP: 0.4, FIRIN: 0.4, 'KAHVALTI SALONU': 0.45, 'ZÜCCACİYE': 0.35, PASTANE: 0.35 };
const TENTE_RENK = ['#8a3a33', '#2f5d4e', '#35506a', '#a0692f', '#7a2f3a', '#c2b594', '#59683c', '#444a50'], KEPENK_RENK = ['#a3a8aa', '#8b9092', '#b4b1a8', '#6d7478', '#7f8a94', '#8c7f6c'], CERCEVE = ['#d9d8d2', '#a4a8aa', '#3b3d3f', '#6b452b', '#d9d8d2', '#5c6468'];
const SACAKLI = ILCE === 'taslicay' || ILCE === 'diyadin' || (ILCE === 'eleskirt' && YENI); // tek katlı dükkânda eğik damın saçağı, levhası ve alnı (Taşlıçay'da denendi, Diyadin'de de aynı düzen)
const ILCE_TENTE = { eleskirt: ['#9c2a2c', '#8c2a2b', '#7f2b2c', '#2f4157', '#a03230', '#2d5a3c'] }; // Eleşkirt: videoda kırmızı ve koyu tenteler
const ALIN_RENK = ['#c9c5ba', '#8f979b', '#5f7285', '#7d4a40', '#d8d0bd', '#4f6b5d'], BANT = [['#7b2c2a', 0], ['#1f3f6e', 0], ['#2f5d4e', 0], ['#e4e0d5', 1], ['#d9b13c', 1], ['#33363a', 0]];

// kenarın dükkânları: [{ s (soldan başlangıç), en }] — cadde-tabela.js'teki bölme
export function caddeBolme(ax, az, bx, bz) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 2.6) return [];
  const kac = Math.max(1, Math.round((L - 0.4) / 5.1)), pay = Array.from({ length: kac }, (_, i) => 0.8 + 0.4 * rast(ax + i * 3.1, az)), top = pay.reduce((a, b) => a + b, 0), S = []; let s = 0.2;
  for (let i = 0; i < kac; i++) { const en = ((L - 0.4) * pay[i]) / top; S.push({ s, en }); s += en; }
  return S;
}
// tabanın e. kenarı, dışarıdan bakana soldan sağa (bina.js ile aynı yön: n = (−ez, ex))
export function dukkanKenar(p, e) {
  const n = p.length / 2, j = (e + 1) % n; let ax = p[e * 2], az = p[e * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1]; if (alan(p) > 0) [ax, az, bx, bz] = [bx, bz, ax, az];
  const L = Math.hypot(bx - ax, bz - az) || 1e-6, ex = (bx - ax) / L, ez = (bz - az) / L; return { ax, az, bx, bz, L, ex, ez, nx: -ez, nz: ex };
}
// dükkânın görünüşü; (x, z): cephedeki orta noktası. Aynı yer her açılışta aynı kartı verir.
export function dukkanKart(x, z, ad, { tente = false, tenteRenk = null, kapali = null } = {}) {
  const r = (k) => karistir(x, z, 300 + k), sec = (L, k) => L[Math.floor(r(k) * L.length)], k0 = r(1), kepenk = kapali === true ? 'kapali' : kapali === null && k0 < 0.17 ? 'kapali' : k0 < 0.26 ? 'yari' : 'acik';
  const sans = Math.max(TENTE_SANS[ad] ?? 0.2, tente ? 0.78 : 0, ILCE_TENTE[ILCE] ? 0.35 : 0), t0 = r(3), tr = r(4);
  return {
    kepenk, yari: DOGU ? 0.12 + 0.2 * r(5) : 0.3 + 0.35 * r(5), kepenkRenk: sec(KEPENK_RENK, 6), vitrin: VITRIN_TIP[ad] ?? 0, tohum: r(7),
    tente: t0 < sans ? (kepenk === 'kapali' ? 'toplu' : tr < 0.36 ? 'cizgili' : tr < 0.76 ? 'duz' : 'kisa') : t0 < sans + 0.1 ? 'toplu' : 'yok', tenteRenk: tenteRenk && r(8) < 0.7 ? tenteRenk : sec(ILCE_TENTE[ILCE] ?? TENTE_RENK, 9),
    cerceve: sec(CERCEVE, 10), kaplama: r(11) < 0.35, alin: r(12), alinTur: r(13), alinRenk: sec(ALIN_RENK, 14), parapet: r(15) < 0.28, lamba: r(16) < 0.2, klima: r(17), bant: sec(BANT, 18), levhaDuzen: r(18) < 0.55 ? 0 : 1, bantBoy: 0.6 + 0.45 * r(19), bantEn: 0.62 + 0.38 * r(20),
    kapiSag: rast(x, z) < 0.5, // kaldırım malı bu dükkânda sola konur (sokak-esya.js dukkanOnuKur ile aynı seçim): kapı sağda
  };
}

const sacakOnde = (p, on) => { const O = tabanOlcu(p), r = (O.aci * Math.PI) / 180, ux = Math.cos(r), uz = Math.sin(r); return on.some((e) => { const k = dukkanKenar(p, e), d = ((k.ax + k.bx) / 2 - O.cx) * k.nx + ((k.az + k.bz) / 2 - O.cz) * k.nz; return Math.abs(k.nx * ux + k.nz * uz) * O.boy / 2 + Math.abs(-k.nx * uz + k.nz * ux) * O.en / 2 - d > 0.1; }); };
function dukkanCesitle(tanimlar, sehir, duzen, yd, dizin, zemin) {
  const ekler = new Map(); sehir.binalar.forEach((b, i) => { if (b.ek?.dukkan) ekler.set(b.id ?? 'i' + i, b.ek); });
  const yakin = new Map(), H = 14, mallar = [], kapilar = [], sonAd = [], sonYazi = [], mobil = !!AYAR.mobil;
  for (const t of tanimlar.values()) {
    if (!t.dukkan || !Array.isArray(t.onYuz) || !t.onYuz.length || t.kalip || ['cami', 'tarihi'].includes(t.tur) || t.tabela || duzen?.binalar?.[t.id]) continue;
    const E = ekler.get(t.id) ?? {}, p = t.taban, yaz = (k, v) => { t[k] = v; E[k] = v; }; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += (p[i] * 2) / p.length; z += (p[i + 1] * 2) / p.length; }
    // boy: yanındaki tek katlı dükkânla aynı olmaz
    if (t.kat === 1 && !t.ustYapi) {
      const a = Math.floor(x / H), c = Math.floor(z / H), var_ = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of yakin.get((a + i) * 65536 + c + j) ?? []) var_.push([Math.hypot(q[0] - x, q[1] - z), q[2]]);
      const bas = Math.floor(karistir(x, z, 111) * TEK_BOY.length), aday = TEK_BOY.map((_, i) => (bas + i) % TEK_BOY.length).sort((m, n) => maliyet(var_, m) - maliyet(var_, n)); yaz('dYuk', TEK_BOY[aday[0]]); if (SACAKLI && t.sove) yaz('sove', null); // söve kuşağı tek katta levhanın ortasından geçiyordu
      const k = a * 65536 + c; if (!yakin.has(k)) yakin.set(k, []); yakin.get(k).push([x, z, aday[0]]);
      if (t.cati !== 'duz' && SACAKLI && sacakOnde(p, t.onYuz)) yaz('sacakli', 1); // köşesi kesik tabanda çatı dikdörtgene oturur, saçak yüzün önüne taşar: alın çizilmez, levha saçağın altında kalır (dukkanCiz)
      else if (t.cati !== 'duz' && karistir(z, x, 112) < 0.5) yaz('tasma', 0.06), yaz('alinli', 1); else if (t.cati === 'duz') yaz('alinli', 1); // eğik damlıda alın saçağın önünde durur: o binanın saçağı kısa
    }
    const kendi = KANCA && !E.patnosDukkan && !(E.tabelaVar === 1 || (E.tabelaVar === 2 && !mobil)); // tabelaVar: 1 çarşı modülü çizer, 2 yalnız masaüstünde çizer
    if (!t.bolme) { // patnos-dukkan.js kendi bölmesini verir
      const B = {}, adlar = [], verilen = (t.dukkanlar ?? []).filter((ad) => IS_AD.includes(ad));
      for (const e of t.onYuz) { const k = dukkanKenar(p, e), S = k.L >= 2.6 ? caddeBolme(k.ax, k.az, k.bx, k.bz) : []; if (!S.length) continue;
        for (const q of S) { const L = kendi ? YAZI_SIK : SECIM, son = kendi ? sonYazi : sonAd, V = E.isListe?.[adlar.length]; let ad = V?.ad ?? verilen[adlar.length]; if (V?.kapali != null) q.kapali = V.kapali; if (E.dograma) q.cerceve = E.dograma; // isListe: sokak kaydından (taslicay-guncel.js)
          if (!ad) { let i = Math.floor(rast(k.az + q.s * 1.7, k.ax) * L.length); for (let a = 0; a < 9 && son.includes(L[i]); a++) i = (i + 7) % L.length; ad = L[i]; if (kendi) q.yazi = ad, ad = YAZI_IS[ad] ?? ad; }
          else if (kendi) { const Y = V?.yazi != null ? [V.yazi] : LEVHALAR.includes(ad) ? [ad] : YAZI[ad] ?? []; q.yazi = Y.find((y) => !sonYazi.slice(-2).includes(y)) ?? Y[0] ?? LEVHALAR[Math.floor(rast(q.s, k.az) * LEVHALAR.length)]; }
          adlar.push((q.ad = ad)); sonAd.push(ad); if (sonAd.length > 4) sonAd.shift(); if (q.yazi) { sonYazi.push(q.yazi); if (sonYazi.length > 4) sonYazi.shift(); } }
        B[e] = S; }
      yaz('bolme', B); yaz('dukkanlar', adlar);
    }
    yaz('cesit', 1);
    if (kendi) { t.levhaKendi = 1; // yamaçta zemin kat en yüksek köşeden değil ön yüzün önünden başlasın (dükkân kaldırımdan 1 m yukarıda kalmasın); tabelayı modül çiziyorsa kot değişmez
      let ust = -Infinity; for (let i = 0; i < p.length; i += 2) ust = Math.max(ust, zemin.y(p[i], p[i + 1])); const on = t.onYuz.flatMap((e) => { const k = dukkanKenar(p, e); return [zemin.y(k.ax, k.az), zemin.y(k.bx, k.bz)]; });
      if (!t.ustYapi && !t.onKot && ust - Math.max(...on) > 0.2 && Math.max(...on) - Math.min(...on) < 1) yaz('onKot', true); }
    if (KANCA) for (const e of t.onYuz) { const k = dukkanKenar(p, e); for (const q of t.bolme[e] ?? []) { const m = q.s + q.en / 2, sag = KAPI_SAG && rast(k.ax + k.ex * m, k.az + k.ez * m) < 0.5, s = sag ? q.s + q.en - 0.71 : q.s + 0.71; kapilar.push([k.ax + k.ex * s + k.nx * 0.6, k.az + k.ez * s + k.nz * 0.6, k.ex, k.ez, 0.62, 0.6]); } }
    if (KANCA && !mobil && !t.malBaska) malYerlestir(t, yd, dizin, zemin, kendi, mallar);
  }
  const malda = kutuDizini(mallar); KAPIDA = kutuDizini(kapilar); let kurulum = true; Promise.resolve().then(() => { kurulum = false; });
  // yürüyen, malın içinden geçmesin. Kapı önleri yalnız kasaba kurulurken dolu görünür (sahne.js aynı akışta sokak.js'i çağırır): oraya mal, direk, konteyner konmasın; oyunda açıktır
  if (mallar.length || kapilar.length) { const eski = zemin.engelMi; zemin.engelMi = (x, z, ...k) => malda(x, z) || (kurulum && KAPIDA(x, z)) || (eski ? eski.call(zemin, x, z, ...k) : false); }
}
// [[merkez x, z, eksen x, z, yarı boy, yarı en], …] → (x, z) bu kutulardan birinin içinde mi
function kutuDizini(L) {
  const K = 8, kova = new Map(); for (const q of L) { const R = Math.hypot(q[4], q[5]); for (let a = Math.floor((q[0] - R) / K); a <= Math.floor((q[0] + R) / K); a++) for (let c = Math.floor((q[1] - R) / K); c <= Math.floor((q[1] + R) / K); c++) { const k = a * 65536 + c; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(q); } }
  return (x, z) => { const l = kova.get(Math.floor(x / K) * 65536 + Math.floor(z / K)); if (l) for (const [cx, cz, sx, sz, a, b] of l) { const dx = x - cx, dz = z - cz; if (Math.abs(dx * sx + dz * sz) < a && Math.abs(dx * sz - dz * sx) < b) return true; } return false; };
}
let KAPIDA = null; export const kapiOnunde = (x, z) => !!KAPIDA?.(x, z); // dükkân kapısının önü (1,2 m): çarşı modülleri buraya mal koymaz
const maliyet = (L, i) => L.reduce((t, [d, k]) => t + (k === i ? 20 / (d + 1) : 0), 0);

// kaldırımdaki mal: kapının karşı yanında, duvarın dibinde; önünde yayaya en az 1,2 m kalır, yola ve binaya girmez
function malYerlestir(t, yd, dizin, zemin, hepsi, mallar) {
  const M = {}; let var_ = false;
  for (const e of t.onYuz) { const S = t.bolme[e]; if (!S) continue; const k = dukkanKenar(t.taban, e), N = (s, o) => [k.ax + k.ex * s + k.nx * o, k.az + k.ez * s + k.nz * o];
    for (const q of S) {
      const tur = MAL_TUR[q.ad]; if (!tur || (!hepsi && ONCEDEN_MAL.has(q.ad)) || t.malHaric?.includes(q.ad)) continue; const [x, z] = N(q.s + q.en / 2, 0), K = dukkanKart(x, z, q.ad, { kapali: q.kapali ?? null }); if (K.kepenk === 'kapali' || K.tohum > (tur[0] === 'saksi' || tur[0] === 'iskemle' ? 0.34 : 0.72)) continue; const don = Math.floor(K.tohum * 97) % tur.length;
      for (let i0 = 0; i0 < tur.length; i0++) { const ad = tur[(i0 + don) % tur.length], [en, der] = MAL_OLCU[ad]; if (q.en < en + 1.95) continue; const s = malYan(x, z) < 0 ? q.s + 0.25 : q.s + q.en - 0.25 - en, B = 0.1; // kapı 1,08 m + iki yanında pay
        const y = [0, en / 2, en].map((u) => zemin.y(...N(s + u, B + der / 2))); if (Math.max(...y) - Math.min(...y) > 0.16) continue;
        if (![0, en / 2, en].every((u) => { const a = N(s + u, B + der), b = N(s + u, B + der + 1.2), c = N(s + u, B + 0.15); return !dizin.icinde(...a) && !dizin.icinde(...b) && !dizin.icinde(...c) && yd.mesafe(...b, aracYolu) >= 0 && yd.mesafe(...a, (y2) => !aracYolu(y2)) > 3; })) continue; // yaya çarşısında eşyayı o çarşının modülü koyar
        (M[e] ??= []).push({ s, en, der, tur: ad, tohum: K.tohum }); var_ = true; const [cx, cz] = N(s + en / 2, B + der / 2); mallar.push([cx, cz, k.ex, k.ez, en / 2, der / 2 + 0.05]); break; }
    } }
  if (var_) t.dukkanMal = M;
}

// Camın önünde duran vitrin: doğramaların arasına, kapının karşı yanına; yarım kepengin altından taşmaz. Yazı yok
function vitrinSus([tur, renkler = NOTR], { a0, a1, sag, alt, ust, kot, tohum, mobil, rk, dort, N, e }) {
  const W = a1 - a0, kapi = Math.min(1.08, W * 0.48), n = Math.max(1, Math.floor((W - kapi) / 1.55 + 0.5)), b = (W - kapi) / n; let sira = 0; // bölme bina-cephe.js vitrin dalındakiyle aynı
  const r = () => rast(tohum * 91.7 + ++sira * 0.37, sira * 1.913), sec = (L) => L[Math.floor(r() * L.length)], kare = (s0, s1, y0, y1, d, h) => dort(N(s0, y0, d), N(s1, y0, d), N(s1, y1, d), N(s0, y1, d), rk(h), e.nx, 0, e.nz);
  for (let i = 0; i < n; i++) {
    const p0 = kapi + i * b + 0.06, p1 = kapi + (i + 1) * b - (i === n - 1 ? 0.09 : 0.06), s0 = sag ? a1 - p1 : a0 + p0, s1 = sag ? a1 - p0 : a0 + p1; if (s1 - s0 < 0.45) continue;
    if (tur === 'ilan') { // cama asılı ilan kâğıtları: üstte resim lekesi, altta iki gri satır
      const sut = Math.floor((s1 - s0) / (mobil ? 0.42 : 0.3)), adim = (s1 - s0) / sut; for (let k = 0; k < (mobil ? 2 : 3); k++) for (let c = 0; c < sut; c++) { const x = s0 + (c + 0.5) * adim, y = Math.min(kot + 0.98, ust - 0.3) + k * 0.36, o = r(); if (o < 0.34 || y < alt || y + 0.29 > ust) continue;
        kare(x - 0.1, x + 0.1, y, y + 0.28, 0.06, sec(['#cfcabd', '#d8d3c6', '#c9c6be', '#cdb96a'])); kare(x - 0.08, x + 0.08, y + 0.13, y + 0.255, 0.078, sec(['#6f8593', '#96806a', '#7a8a6c', '#8a5f50'])); if (!mobil) kare(x - 0.08, x + 0.02 + 0.06 * o, y + 0.075, y + 0.092, 0.078, '#8a8780'); }
      continue; }
    const boy = tur === 'kuyum' ? 1.02 : tur === 'mal' ? 0.95 : 0.84, tepe = Math.min(alt + boy, ust); if (tepe - alt < 0.36) continue;
    const taban = tur === 'camli' ? Math.min(alt + 0.26, tepe - 0.3) : alt, sr = Math.max(1, Math.min(tur === 'camli' ? (mobil ? 1 : 2) : mobil ? 2 : tur === 'kuyum' ? 4 : 3, Math.floor((tepe - taban) / 0.24))), h = (tepe - taban) / sr;
    if (taban > alt) kare(s0, s1, alt, taban, 0.06, '#8f8a80'); // tezgâhın önü
    kare(s0, s1, taban, tepe, 0.06, tur === 'kuyum' ? '#17121a' : '#241f1b'); if (tur === 'camli' && !mobil) kare(s0, s1, tepe - 0.025, tepe, 0.078, '#8b8881');
    for (let k = 0; k < sr; k++) { const y = taban + k * h; if (!mobil || (tur === 'mal' && k)) kare(s0, s1, y, y + 0.02, 0.078, tur === 'kuyum' ? '#43262f' : tur === 'camli' ? '#6f6c66' : '#5d4a36');
      if (tur === 'kuyum') { const ad = mobil ? 0.3 : 0.155; for (let x = s0 + 0.09; x < s1 - 0.06; x += ad) { const g = 0.018 + 0.012 * r(), v = 0.03 + 0.05 * r(), yy = y + 0.05 + (h - 0.16) * 0.4 * r(); kare(x - g, x + g, yy, yy + v, 0.078, sec(['#c99b3c', '#d9b552', '#b3862f', '#b9bcc0'])); } }
      else { const buyuk = tur === 'mal' ? 1 : 0.8; for (let x = s0 + 0.05; x < s1 - 0.1;) { const g = Math.min(s1 - 0.03 - x, (0.08 + 0.1 * r()) * buyuk * (mobil ? 1.6 : 1)), o = r(); if (o > (tur === 'mal' ? 0.36 : 0.22)) kare(x, x + g, y + 0.02, y + 0.02 + (h - 0.06) * (tur === 'mal' ? 0.35 + 0.45 * r() : 0.25 + 0.3 * r()), 0.078, tur === 'mal' && r() > 0.24 ? sec(NOTR) : sec(renkler)); x += g + 0.015 + (o < 0.2 ? 0.12 : 0.03 * r()); } } }
  }
}

// ---- çizim: bina.js binanın ayrıntılı ağını kurarken dükkânlı her ön yüz için bir kez çağırır; true: bu yüzün vitrini, kepengi, tabelası, tentesi çizildi ----
function dukkanCiz(t, e, T, o) {
  const S = T.bolme?.[o.k]; if (!S) return false;
  const { kot, zYuk, ust, duz, mobil, rk, zemin, yerelYuz, gir, gEn, w, baglam } = o, Y = kot + zYuk, tek = T.kat === 1 && !T.ustYapi;
  const N = (s, y, d) => [e.ax + e.ex * s + e.nx * d, y, e.az + e.ez * s + e.nz * d], yer = (s, d) => { const [x, , z] = N(s, 0, d); return zemin.yuzeyY?.(x, z) ?? zemin.y(x, z); };
  const dort = (a, b, c, d, renk, dx, dy, dz, tip = 0, s = 0, y = 0) => { const [u, v] = tip ? kodUV(0, s, tip, 0, y - kot) : [0.04, 0.5], i = t.nokta(...a, renk, u, v), j = t.nokta(...b, renk, u, v), m = t.nokta(...c, renk, u, v), n = t.nokta(...d, renk, u, v); t.yonlu(i, j, m, dx, dy, dz); t.yonlu(i, m, n, dx, dy, dz); };
  // kutu: istenen yüzler (o ön, u üst, a alt, l sol, r sağ)
  const kt = (s0, s1, d0, d1, y0, y1, h, yuz = 'oualr', tip = 0) => { const c = typeof h === 'string' ? rk(h) : h; for (const f of yuz) {
    if (f === 'o') dort(N(s0, y0, d1), N(s1, y0, d1), N(s1, y1, d1), N(s0, y1, d1), c, e.nx, 0, e.nz, tip, s0, y0); else if (f === 'u') dort(N(s0, y1, d0), N(s1, y1, d0), N(s1, y1, d1), N(s0, y1, d1), c, 0, 1, 0, tip, s0, y1); else if (f === 'a') dort(N(s0, y0, d0), N(s1, y0, d0), N(s1, y0, d1), N(s0, y0, d1), c, 0, -1, 0, tip, s0, y0);
    else { const g = f === 'l' ? -1 : 1, s = g < 0 ? s0 : s1; dort(N(s, y0, d0), N(s, y0, d1), N(s, y1, d1), N(s, y1, d0), c, e.ex * g, 0, e.ez * g, tip, s, y0); } } };
  const silindir = (s, d, y0, y1, r0, r1, h, { n = 7, ust: kapak = h } = {}) => { const c = rk(h), k = rk(kapak), A = [], B = []; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, u = Math.cos(a), v = Math.sin(a); A.push(t.nokta(...N(s + u * r0, y0, d + v * r0), c)); B.push(t.nokta(...N(s + u * r1, y1, d + v * r1), c)); } const m = t.nokta(...N(s, y1, d), k), U = B.map((_, i) => { const a = (i / n) * 2 * Math.PI; return t.nokta(...N(s + Math.cos(a) * r1, y1, d + Math.sin(a) * r1), k); });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ((i + 0.5) / n) * 2 * Math.PI, u = Math.cos(a), v = Math.sin(a), dx = e.ex * u + e.nx * v, dz = e.ez * u + e.nz * v; t.yonlu(A[i], A[j], B[j], dx, 0, dz); t.yonlu(A[i], B[j], B[i], dx, 0, dz); t.yonlu(m, U[i], U[j], 0, 1, 0); } };
  const yerel = (d) => (a, b) => [...N(a, b, d), a];
  { // dükkânla kaldırım arasında çıplak toprak kalmasın: arazinin 3 cm üstünde beton önlük (kaldırım döşemesi varsa onun altında kalır), yola girmez
    const s0 = S[0].s, s1 = S[S.length - 1].s + S[S.length - 1].en, n = Math.max(1, Math.round((s1 - s0) / (mobil ? 5 : 2.4))), yol = (s, d) => { const v = N(s, 0, d); return baglam?.yolMesafe?.(v[0], v[2]) ?? 9; }, D = [0.9, 1.8, 2.7, 3.4], A = Array.from({ length: n + 1 }, (_, i) => { const s = s0 + ((s1 - s0) * i) / n; let d = 0; for (const q of D) { if (yol(s, q) < 0.15) break; d = q; } return [s, d]; }), h = (s, d) => { const v = N(s, 0, d); return [v[0], zemin.y(v[0], v[2]) + 0.03, v[2]]; }, c = rk((['taslicay', 'tutak', 'diyadin', 'patnos', 'eleskirt'].includes(ILCE) && YENI ? ['#8b877e', '#827e76', '#918b7f'] : ['#b3aea3', '#a7a39a', '#bcb4a4'])[Math.floor(karistir(e.ax, e.az, 339) * 3)]); // Taşlıçay, Tutak, Diyadin: parkenin yanında beyaz şerit gibi parlıyordu
    for (let i = 0; i < n; i++) { const [a, da] = A[i], [b, db] = A[i + 1]; if (!da || !db) continue; const kac = mobil ? 1 : 2; for (let k = 0; k < kac; k++) { const p = k / kac, r = (k + 1) / kac; dort(h(a, da * p), h(b, db * p), h(b, db * r), h(a, da * r), c, 0, 1, 0, TIP.BETON, a, kot + 0.4); } }
  }

  for (const q of S) {
    const [cx, , cz] = N(q.s + q.en / 2, 0, 0), K = dukkanKart(cx, cz, q.ad, { tente: !!T.tente, tenteRenk: T.tenteRenk, kapali: q.kapali ?? null }), b0 = q.s + 0.05, b1 = q.s + q.en - 0.05, R = (k) => karistir(cz, cx, 340 + k), is = q.yazi && !YAZI_IS[q.yazi] ? q.yazi : q.ad; // vitrin tabeladaki işe uyar
    if (q.cerceve) { K.cerceve = q.cerceve; K.kaplama = false; }
    let a0 = q.s + 0.17, a1 = q.s + q.en - 0.17; // apartman kapısına denk gelen dükkânın büyük parçası kalır
    if (gir >= 0) { const g0 = 0.3 + gir * w - 0.05, g1 = g0 + gEn + 0.1; if (g1 > a0 && g0 < a1) { if (g0 - a0 > a1 - g1) a1 = Math.min(a1, g0); else a0 = Math.max(a0, g1); } }
    const W = a1 - a0, y0 = kot + 0.15, y1 = Y - 0.95; if (W < 0.9) { q.dar = 1; continue; }
    // vitrin ya da inik kepenk
    if (K.kepenk !== 'kapali') yerelYuz(t, yerel(0.05), a0, a1, y0, y1, VITRIN_RESIM ? { r: KAPI_SAG && K.kapiSag ? 4 : 3, g: vitrinKod(VITRIN_IS[is] ?? VITRIN_KARMA[Math.floor(K.tohum * 7.99)]), b: K.tohum } : { r: KAPI_SAG && K.kapiSag ? 2 : 1, g: (q.vitrin = VITRIN_TIP[is] ?? 0) / 8, b: K.tohum }, TIP.VITRIN, kot);
    if (K.kepenk !== 'acik') { const k = K.kepenk === 'kapali' ? 1 : K.yari; yerelYuz(t, yerel(0.08), a0 - 0.05, a1 + 0.05, k === 1 ? kot + 0.03 : y1 - (y1 - y0) * k, y1, rk(K.kepenkRenk), TIP.KEPENK, kot); if (!mobil) kt(a0, a1, 0.08, 0.12, (k === 1 ? kot + 0.03 : y1 - (y1 - y0) * k), (k === 1 ? kot + 0.03 : y1 - (y1 - y0) * k) + 0.07, '#5d6163', 'oua'); }
    kt(a0 - 0.06, a1 + 0.06, 0, 0.13, y1, y1 + 0.2, K.kepenkRenk, mobil ? 'oa' : 'oualr', TIP.METAL); // kepenk kutusu
    // çerçeve ya da dükkâna özgü kaplama (iki yan ve lento)
    { const g = K.kaplama ? Math.min(0.16, a0 - b0 + 0.02) : 0.07, h = K.kaplama ? K.bant[0] : K.cerceve, d = K.kaplama ? 0.045 : 0.09; kt(a0 - g, a0, 0, d, kot, y1, h, mobil ? 'o' : 'olr', TIP.PVC); kt(a1, a1 + g, 0, d, kot, y1, h, mobil ? 'o' : 'olr', TIP.PVC); }
    if (K.parapet && K.kepenk !== 'kapali' && W > 2.6 && !mobil) { const h = 0.32 + 0.2 * R(1), sag = KAPI_SAG && K.kapiSag; kt(sag ? a0 : a0 + 1.14, sag ? a1 - 1.14 : a1, 0.05, 0.12, kot + 0.02, kot + 0.15 + h, K.kaplama ? K.bant[0] : ['#8d857a', '#b9b2a4', '#6f5648', '#a7adb0'][Math.floor(R(2) * 4)], 'oulr', TIP.MERMER); } // camın altında alçak duvar
    if (K.kepenk !== 'kapali' && SUS[is] && (!VITRIN_RESIM || SUS[is][0] === 'ilan')) { // cam önündeki mal resimde varsa ayrıca çizilmez
      q.sus = SUS[is][0]; vitrinSus(SUS[is], { a0, a1, sag: KAPI_SAG && K.kapiSag, alt: y0 + (K.parapet && W > 2.6 && !mobil ? 0.34 + 0.2 * R(1) : 0.07), ust: (K.kepenk === 'yari' ? y1 - (y1 - y0) * K.yari : y1) - 0.06, kot, tohum: K.tohum, mobil, rk, dort, N, e }); }
    // eşik: dükkân zemini kaldırımdan yüksekse kapının önünde basamak
    if (K.kepenk !== 'kapali') { const c = (KAPI_SAG && K.kapiSag ? a1 : a0) + (KAPI_SAG && K.kapiSag ? -0.54 : 0.54), g = kot + 0.12 - yer(c, 0.35); if (g > 0.14 && g < 1.5) { const n = Math.min(7, Math.max(1, Math.ceil(g / 0.19) - 1)), son = N(c, 0, n * 0.3 + (g < 1 ? 0.9 : 1.2)); if ((baglam?.yolMesafe?.(son[0], son[2]) ?? 9) > 0) for (let i = 0; i < n; i++) { const yy = kot + 0.12 - (i * g) / (n + 1); kt(c - 0.62, c + 0.62, 0, 0.32 + i * 0.3, yy - g / (n + 1) - (i === n - 1 ? 0.3 : 0), yy, '#b9b4a9', mobil ? 'ou' : 'oulr', TIP.BETON); } } }

    // tabela: caddeyi çizen modül yoksa levha burada (yazı atlası bina.js'inki)
    if (T.levhaKendi) {
      const i = LEVHALAR.indexOf(q.yazi), h = T.balkon ? Math.min(0.74, K.bantBoy) : SACAKLI && tek && !duz && !T.alinli ? Math.min(0.56, K.bantBoy) : K.bantBoy, g = Math.min(q.en - 0.1, Math.max(2.2, q.en * K.bantEn)), c = (b0 + b1) / 2, yT = Y - (T.balkon ? 0.93 : 0.76), duzen = K.levhaDuzen; q.tabAlt = yT; kt(c - g / 2, c + g / 2, 0, 0.18, yT, yT + h, LEVHA_ZEMIN[i * 2 + duzen] ?? K.bant[0], mobil ? 'oalr' : 'oualr', YENI ? TIP.PVC : 0);
      const yaziKoy = (duzen, g, h, yT) => { const [u0, v0, u1, v1] = levhaUV(i, duzen), en = Math.min(g - 0.12, 4.4, (h - 0.06) * 8), H = en / 8, ym = yT + h / 2, B = rk('#ffffff'), P = (s, y, u, v) => t.nokta(...N(s, y, 0.187), B, u, v), a = P(c - en / 2, ym - H / 2, u0, v0), b = P(c + en / 2, ym - H / 2, u1, v0), d = P(c + en / 2, ym + H / 2, u1, v1), f = P(c - en / 2, ym + H / 2, u0, v1); t.ucgen(a, b, d); t.ucgen(a, d, f); }; if (i >= 0) yaziKoy(duzen, g, h, yT);
      if (i >= 0 && T.kat > 1 && !T.balkon && !T.ustYapi && h < 0.86 && q.en > 3 && R(5) < (ILCE === 'merkez' ? 0.28 : 0.08)) { const g2 = Math.min(3.4, q.en * 0.7), y2 = yT + h + 0.1; kt(c - g2 / 2, c + g2 / 2, 0, 0.18, y2, y2 + 0.42, LEVHA_ZEMIN[i * 2 + 1 - duzen], mobil ? 'o' : 'oualr', YENI ? TIP.PVC : 0); yaziKoy(1 - duzen, g2, 0.42, y2); q.cift = 1; } // üst üste iki levha (birinci kat penceresinin altında kalır)
    }
    // alın: tabelanın arkasında yükselen duvar ya da sac (yalnız tek katlı): sıranın üst çizgisi dükkândan dükkâna oynar
    if (tek && T.alinli) {
      const sac = K.alinTur > 0.68, h = K.alin < 0.3 ? 0 : 0.18 + 0.62 * ((K.alin - 0.3) / 0.7), taban = duz ? ust - 0.02 : Y - 0.7, u = (duz ? ust : Y + 0.18) + h;
      if (h || !duz) kt(b0 - 0.05, b1 + 0.05, -0.16, SACAKLI ? 0.15 : 0.18 /* levha kutusunun önü de 0,18: aynı düzlemde levhanın rengi duvara karışıyordu */, taban, u, K.alinTur < 0.45 ? T.zemin ?? T.cephe : K.alinRenk, 'oulr', sac ? TIP.METAL : TIP.SIVA), dort(N(b0 - 0.05, taban, -0.16), N(b1 + 0.05, taban, -0.16), N(b1 + 0.05, u, -0.16), N(b0 - 0.05, u, -0.16), rk('#8f8a80'), -e.nx, 0, -e.nz, TIP.BETON, b0, taban);
      if (h && !mobil) kt(b0 - 0.08, b1 + 0.08, -0.19, 0.21, u, u + 0.06, '#a9a69d', 'oulr', TIP.BETON); // harpuşta
    }
    // tente
    if (T.tenteKendi) { q.tente = 'duz'; q.tenteUst = kot + T.tenteKendi; } // çarşının modülü çizer (taslicay-carsi.js)
    else if (K.tente !== 'yok') {
      // Kural: tentenin en üst noktası tabelanın alt kenarından en az 5 cm (burada 7) aşağıda; açık tentenin ön kenarı da 5 m öteden, yoldan bakanın önünde yazıyı örtmez. Sığmayan yere tente kurulmaz
      const alt = Y - (T.levhaKendi ? (T.balkon ? 0.93 : 0.76) : T.patnosDukkan ? 0.98 : T.balkon ? 0.95 : 0.86), c = rk(K.tenteRenk), yT = alt - 0.07, s0 = b0 + 0.06, s1 = b1 - 0.06, sm = (s0 + s1) / 2, etek = 0.15, goz = yer(sm, 5) + 1.5; // alt: tabelanın alt kenarı (kanca, patnos-dukkan.js, cadde-tabela.js)
      const yol = (d) => Math.min(...[s0, sm, s1].map((s) => { const v = N(s, 0, d); return baglam?.yolMesafe?.(v[0], v[2]) ?? 9; })), zemUst = (d) => Math.max(kot, ...[s0, sm, s1].map((s) => yer(s, d)));
      let der = 0, dus = 0; if (K.tente !== 'toplu') for (const d of K.tente === 'kisa' ? [0.75, 0.6] : [1.05 + 0.35 * R(3), 0.95, 0.75]) { const en = Math.min(K.tente === 'kisa' ? 0.4 : 0.55, yT - etek - zemUst(d * 0.8) - 2.08), ger = yT - alt + ((alt - goz) * (d - 0.19)) / 4.81 + 0.03; if (yol(d) >= 0.2 && en >= Math.max(0.12, ger)) { der = d; dus = en; break; } }
      if (!der) { if (yT - 0.15 - zemUst(0.2) > 2) { kt(s0, s1, 0.13, 0.27, yT - 0.15, yT, K.tenteRenk, 'oualr'); q.tente = 'toplu'; q.tenteUst = yT; } else q.tente = 'yok'; }
      else {
        const cz2 = K.tente === 'cizgili', koyu = cz2 ? c : c.clone().multiplyScalar(0.62), tip = cz2 ? TIP.TENTE : 0, ek = (a, b, d, f, h, dx, dy, dz) => { const P = [a, b, d, f].map(([s, y, m]) => { const [uu, vv] = tip ? kodUV(0, s, tip, 0, y - kot) : [0.04, 0.5]; return tip ? t.noktaA(...N(s, y, m), h, uu, vv, s - s0, 0, s1 - s0, 1) : t.nokta(...N(s, y, m), h, uu, vv); }); t.yonlu(P[0], P[1], P[2], dx, dy, dz); t.yonlu(P[0], P[2], P[3], dx, dy, dz); };
        const ya = yT - dus, A = [s0, yT, 0.12], B = [s1, yT, 0.12], C = [s1, ya, der], D = [s0, ya, der], C2 = [s1, ya - etek, der], D2 = [s0, ya - etek, der];
        ek(A, B, C, D, c, e.nx * 0.3, 1, e.nz * 0.3); ek(A, B, C, D, koyu, -e.nx * 0.3, -1, -e.nz * 0.3); ek(D2, C2, C, D, c, e.nx, 0, e.nz); if (!mobil) ek(D2, C2, C, D, koyu, -e.nx, 0, -e.nz); // üst, alt, etek
        if (!mobil) { for (const [s, g] of [[s0, -1], [s1, 1]]) { for (const y of [1, -1]) { const h = y > 0 ? rk(K.tenteRenk) : koyu, i = t.nokta(...N(s, yT, 0.12), h), j = t.nokta(...N(s, ya, der), h), m = t.nokta(...N(s, ya, 0.12), h); t.yonlu(i, j, m, e.ex * g * y, 0, e.ez * g * y); } const v = s - g * 0.1; dort(N(v, ya - 0.02, 0.12), N(v, ya - 0.05, der - 0.03), N(v, ya - 0.01, der - 0.03), N(v, ya + 0.02, 0.12), rk('#8d9294'), e.ex, 0, e.ez); dort(N(v - 0.012, ya - 0.02, 0.12), N(v - 0.012, ya - 0.05, der - 0.03), N(v - 0.012, ya - 0.01, der - 0.03), N(v - 0.012, ya + 0.02, 0.12), rk('#8d9294'), -e.ex, 0, -e.ez); } } // yan üçgenler ve kollar
        q.tente = K.tente; q.tenteUst = yT; q.tenteOn = [der, ya];
      }
    } else q.tente = 'yok';
    // tabela lambası (ışık değil): duvardan uzanan ince kollar
    if (K.lamba && !mobil && !T.balkon && (!tek || duz)) { const n = q.en > 3.6 ? 3 : 2, y = Y + 0.42; for (let i = 0; i < n; i++) { const s = q.s + (q.en * (i + 0.5)) / n; kt(s - 0.012, s + 0.012, 0, 0.62, y, y + 0.024, '#2d2f31', 'olr'); kt(s - 0.07, s + 0.07, 0.52, 0.72, y - 0.07, y + 0.03, '#2d2f31', 'oulr'); dort(N(s - 0.06, y - 0.071, 0.53), N(s + 0.06, y - 0.071, 0.53), N(s + 0.06, y - 0.071, 0.71), N(s - 0.06, y - 0.071, 0.71), rk('#efe9d6'), 0, -1, 0); } q.lamba = 1; }
  }
  for (const m of T.dukkanMal?.[o.k] ?? []) malCiz(m, { kt, silindir, N, yer, dort, rk, e });
  if (!mobil && T.kat > 1 && !T.ustYapi && !T.cikma) ustKat(T, e, o, { kt, N, dort, rk, Y });
  return true;
}
// dükkânın üst katı: klima dış ünitesi (denizliğin altında, iki pencerenin arasında) ve seyrek çamaşır ipi
function ustKat(T, e, { nB, pay, kat }, { kt, N, dort, rk, Y }) {
  if (nB < 1 || !T.pencere) return; const [x, , z] = N(e.L / 2, 0, 0), r = (k) => karistir(x, z, 370 + k), P = T.pAralik, bal = (f, i) => T.balkon && f >= 1 && i % T.bAralik === 0;
  for (let f = 1; f < kat; f++) for (let i = 0; i < nB; i++) {
    const q = karistir(x + i * 1.7, z + f * 2.3, 371), c = pay + (i + 0.5) * P, y = Y + (f - 1) * T.katYuk; if (bal(f, i) || (T.yarim && f === kat - 1)) continue;
    if (q < 0.13 && P - T.pEn > 0.2 && !bal(f, i + 1)) { const s = Math.min(e.L - 0.9, c + P / 2 - 0.4), a = y + 0.26; if (s < 0.2) continue; kt(s, s + 0.78, 0.1, 0.38, a, a + 0.52, '#d9d8d2'); const m = [s + 0.3, a + 0.26], K = rk('#4a4d4f'); for (let k = 0; k < 4; k++) { const w = (j) => { const g = (j / 8) * 2 * Math.PI + 0.39; return N(m[0] + Math.cos(g) * 0.2, m[1] + Math.sin(g) * 0.2, 0.385); }; if (k < 3) dort(N(m[0], m[1], 0.385), w(k * 3), w(k * 3 + 1.5), w(k * 3 + 3), K, e.nx, 0, e.nz); } for (const g of [0.1, 0.66]) kt(s + g, s + g + 0.04, 0, 0.36, a - 0.05, a, '#6d7173', 'oalr'); }
    else if (q > 0.955 && f >= (kat > 2 ? 2 : 1)) { const w = T.pEn / 2 + 0.2, a = y + T.pAlt - 0.14, boy = f === 1 ? 0.4 : 0.62; for (const s of [c - w, c + w - 0.03]) kt(s, s + 0.03, 0, 0.5, a, a + 0.03, '#8d9294', 'oualr'); for (const d of [0.28, 0.46]) kt(c - w, c + w, d, d + 0.012, a + 0.01, a + 0.022, '#e6e3da', 'ou');
      const n = Math.max(2, Math.floor((2 * w - 0.1) / 0.42)); for (let k = 0; k < n; k++) { const s = c - w + 0.08 + k * ((2 * w - 0.12) / n), g = 0.3 + 0.08 * karistir(z + k, x, 372), h = boy * (0.6 + 0.4 * karistir(x + k, z, 373)), R = rk(['#e9e6df', '#7d2f3a', '#3a5a7d', '#c9b27a', '#4c6b52', '#dfe3e6', '#54545c'][Math.floor(karistir(z, x + k * 3, 374) * 7)]); for (const y2 of [1, -1]) dort(N(s, a + 0.015 - h, 0.468), N(s + g, a + 0.015 - h, 0.468), N(s + g, a + 0.015, 0.468), N(s, a + 0.015, 0.468), R, e.nx * y2, 0, e.nz * y2); } }
  }
}
// kaldırımdaki mal: s soldan, d duvardan dışarı (0,1'den başlar)
function malCiz(m, { kt, silindir, yer }) {
  const y = Math.max(yer(m.s + 0.05, 0.1 + m.der / 2), yer(m.s + m.en - 0.05, 0.1 + m.der / 2)) + 0.004, s = m.s, r = (k) => rast(m.s * 3.1 + k, m.tohum * 97), sec = (L, k) => L[Math.floor(r(k) * L.length)], b = (a, c, d0, d1, y0, y1, h, f) => kt(s + a, s + c, 0.1 + d0, 0.1 + d1, y + y0, y + y1, h, f);
  const iskemle = (a, d, h) => { b(a, a + 0.36, d, d + 0.34, 0.4, 0.45, h, 'oualr'); b(a, a + 0.36, d, d + 0.03, 0.45, 0.84, h, 'oulr'); for (const [u, v] of [[0, 0], [0.32, 0], [0, 0.3], [0.32, 0.3]]) b(a + u, a + u + 0.035, d + v, d + v + 0.035, 0, 0.4, h, 'olr'); };
  if (m.tur === 'leken') { const R = ['#3a78b4', '#b23c34', '#e4dcc8', '#4d8a5e', '#c9862f']; for (let i = 0; i < 3; i++) { const n = 2 + Math.floor(r(i) * 2.6), g = 0.2 - (i % 2) * 0.03; for (let k = 0; k < n; k++) silindir(s + 0.21 + i * 0.41, 0.31, y + k * 0.1, y + 0.2 + k * 0.1, g * 0.78, g, R[(i * 2 + k + Math.floor(m.tohum * 9)) % 5], { n: 8 }); } }
  else if (m.tur === 'cuval') { const D = ['#b98f4e', '#7a4f2c', '#d8c9a0', '#8f3f2c', '#a9a05c']; for (let i = 0; i < 3; i++) { const h = 0.46 + r(i) * 0.1, c = s + 0.23 + i * 0.44; silindir(c, 0.33, y, y + h * 0.5, 0.17, 0.215, '#d2c6a8'); silindir(c, 0.33, y + h * 0.5, y + h, 0.215, 0.18, '#d8cdb2', { ust: D[(i + Math.floor(m.tohum * 5)) % 5] }); } }
  else if (m.tur === 'raf') { for (let k = 0; k < 3; k++) { const d0 = 0.24 - k * 0.12, h = 0.22 + k * 0.32; b(0, 1.2, d0, d0 + 0.16, h - 0.03, h, '#8c7a62', 'oulr'); for (let i = 0; i < 5; i++) if (r(k * 7 + i) > 0.12) { const a = 0.04 + i * 0.235; b(a, a + 0.19, d0 + 0.02, d0 + 0.14, h, h + 0.09 + 0.08 * r(k + i * 3), sec(['#2b2d33', '#8d2f35', '#e4dfd3', '#6b4a30', '#35506a', '#b98a3e'], k * 5 + i), 'oulr'); } } for (const a of [0, 1.17]) b(a, a + 0.03, 0, 0.4, 0, 0.9, '#6d5a44', 'oulr'); }
  else if (m.tur === 'pano') { for (const [d, g] of [[0.36, 1], [0.12, -1]]) { b(0, 0.56, d - 0.03, d, 0.06, 0.92, '#6d4424', 'oulr'); if (g > 0) { b(0.05, 0.51, d, d + 0.008, 0.12, 0.86, '#24312b', 'o'); for (let i = 0; i < 5; i++) b(0.11, 0.24 + r(i) * 0.2, d + 0.008, d + 0.012, 0.7 - i * 0.12, 0.725 - i * 0.12, '#d9d3c0', 'o'); } } b(0, 0.56, 0.1, 0.38, 0.9, 0.93, '#6d4424', 'u'); }
  else if (m.tur === 'iskemle') { const h = sec(['#6b4a30', '#35506a', '#8f8f8a', '#7d3a30'], 1); iskemle(0.02, 0.06, h); if (r(2) > 0.4) iskemle(0.52, 0.08, h); else { b(0.55, 0.87, 0.06, 0.38, 0.4, 0.44, '#8a5f3c'); for (const u of [0.57, 0.82]) for (const v of [0.08, 0.33]) b(u, u + 0.03, v, v + 0.03, 0, 0.4, '#5d4028', 'olr'); } }
  else if (m.tur === 'saksi') { const h = sec(['#a4532f', '#8f8c84', '#4d5356'], 1); silindir(s + 0.25, 0.31, y, y + 0.34, 0.14, 0.19, h, { ust: '#3a2b20', n: 8 }); const g = sec(['#3f6f33', '#4d7a3a', '#37602f'], 2), H = 0.35 + 0.35 * r(3); silindir(s + 0.25, 0.31, y + 0.34, y + 0.34 + H * 0.6, 0.12, 0.22, g, { n: 6 }); silindir(s + 0.25, 0.31, y + 0.34 + H * 0.6, y + 0.4 + H, 0.22, 0.05, g, { n: 6 }); }
  else if (m.tur === 'kasa') { const R = ['#c4382a', '#d98a24', '#5f9a2f', '#c9b23a', '#7a2f4a', '#d8551c']; for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const a = i * 0.54, d = k ? 0 : 0.42, h = k ? 0.52 : 0.24; b(a, a + 0.5, d, d + 0.38, 0, h, k ? '#8a6a42' : '#a5794a', 'olr'); b(a, a + 0.5, d, d + 0.38, h, h + 0.05, '#7a5a36', 'olr'); b(a + 0.03, a + 0.47, d + 0.03, d + 0.35, h, h + 0.045, R[(i + k * 3 + Math.floor(m.tohum * 6)) % 6], 'u'); } }
  else if (m.tur === 'damacana') { for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { if (k && i === 2 && r(4) < 0.5) continue; const c = s + 0.17 + i * 0.3, d = 0.28 + (i % 2) * 0.05; silindir(c, d, y + k * 0.42, y + k * 0.42 + 0.32, 0.135, 0.135, '#4f8fbd', { n: 8 }); silindir(c, d, y + k * 0.42 + 0.32, y + k * 0.42 + 0.41, 0.12, 0.04, '#6aa5cc', { n: 8, ust: '#2f5f8f' }); } }
  else if (m.tur === 'ekmek') { b(0, 0.95, 0, 0.48, 0.12, 1.12, '#8a5a32', 'oulr'); b(0.05, 0.9, 0.48, 0.486, 0.2, 1.05, '#33241a', 'o'); for (let k = 0; k < 3; k++) { b(0.05, 0.9, 0.486, 0.5, 0.22 + k * 0.28, 0.245 + k * 0.28, '#b98a55', 'ou'); for (let i = 0; i < 4; i++) b(0.09 + i * 0.205, 0.26 + i * 0.205, 0.486, 0.5, 0.245 + k * 0.28, 0.35 + k * 0.28, i % 2 ? '#c98a3e' : '#b8762f', 'ou'); } for (const a of [0.03, 0.86]) b(a, a + 0.06, 0.04, 0.42, 0, 0.12, '#5d3d22', 'olr'); }
  else if (m.tur === 'aski') { for (const a of [0, 1.36]) { b(a, a + 0.03, 0.2, 0.23, 0, 1.62, '#8d9294', 'olr'); b(a, a + 0.03, 0.02, 0.42, 0, 0.04, '#8d9294', 'oulr'); } b(0, 1.39, 0.2, 0.23, 1.59, 1.62, '#8d9294', 'ou'); let a = 0.08; for (let i = 0; i < 12 && a < 1.24; i++) { const g = 0.05 + 0.07 * r(i), h = 0.6 + 0.45 * r(i + 20); b(a, a + g, 0.05, 0.4, 1.55 - h, 1.55, sec(['#1d1e22', '#e4dfd3', '#8d2f35', '#3c4a63', '#a9a194', '#27382f', '#b98a3e', '#6d3f63', '#35506a'], i + 40), 'oulr'); a += g + 0.025; } } // askıda elbise
  else if (m.tur === 'karpuz') { const top = (c, d, h, g, i) => { const k = i % 3 ? '#2f5a2a' : '#48733a'; silindir(s + c, 0.1 + d, y + h, y + h + g, g * 0.5, g, k, { n: 6 }); silindir(s + c, 0.1 + d, y + h + g, y + h + g * 2, g, g * 0.45, k, { n: 6 }); }; for (let i = 0; i < 8; i++) top(0.18 + (i % 4) * 0.31, 0.2 + Math.floor(i / 4) * 0.31, 0, 0.14 + 0.02 * r(i), i); for (let i = 0; i < 3; i++) top(0.34 + i * 0.31, 0.35, 0.21, 0.145, i + 1); }
  else if (m.tur === 'hortum') { for (let i = 0; i < 2; i++) { const R = ['#c9862f', '#2f5f8f', '#4d8a5e', '#b23c34'], n = 2 + Math.floor(r(i) * 2); for (let k = 0; k < n; k++) silindir(s + 0.24 + i * 0.47, 0.34, y + k * 0.11, y + k * 0.11 + 0.1, 0.22, 0.22, R[(i + k + Math.floor(m.tohum * 9)) % 4], { n: 9, ust: '#3a3a38' }); } } // kangal hortum
  else if (m.tur === 'valiz') { let a = 0; for (let i = 0; i < 3; i++) { const g = 0.26 + 0.08 * r(i), h = 0.46 + 0.1 * i, k = ['#1f2126', '#7d2f3a', '#2f4a66', '#6b6f73', '#8a5a32'][Math.floor(r(i + 5) * 5)]; b(a, a + g, 0.08, 0.32, 0.04, h, k, 'oulr'); b(a + 0.03, a + g - 0.03, 0.32, 0.335, 0.1, h - 0.06, k, 'olr'); b(a + g * 0.3, a + g * 0.7, 0.12, 0.15, h + 0.16, h + 0.18, '#2d2f31', 'oulr'); for (const u of [0.3, 0.66]) b(a + g * u, a + g * u + 0.015, 0.12, 0.135, h, h + 0.17, '#2d2f31', 'olr'); a += g + 0.06; } }
  else if (m.tur === 'hali') { const R = ['#7b2c2a', '#35506a', '#a0692f', '#59683c', '#7a2f4a']; for (let i = 0; i < 4; i++) silindir(s + 0.12 + i * 0.23, 0.22 + 0.04 * (i % 2), y, y + 1.25 + 0.5 * r(i), 0.095, 0.095, R[(i + Math.floor(m.tohum * 9)) % 5], { n: 7, ust: '#c9bda2' }); } // ayakta rulo halı
  else if (m.tur === 'cay') { b(0.45, 1.05, 0.2, 0.8, 0.48, 0.52, '#a8683a'); for (const u of [0.47, 1.0]) for (const v of [0.22, 0.75]) b(u, u + 0.03, v, v + 0.03, 0, 0.48, '#3a3f42', 'olr'); for (const [a, d] of [[0.02, 0.34], [1.14, 0.36]]) { b(a, a + 0.32, d, d + 0.32, 0.32, 0.37, '#c79a55'); for (const u of [0.01, 0.28]) for (const v of [0.01, 0.28]) b(a + u, a + u + 0.03, d + v, d + v + 0.03, 0, 0.32, '#6b4426', 'olr'); } for (const [a, d] of [[0.62, 0.4], [0.84, 0.6]]) { silindir(s + a, 0.1 + d, y + 0.52, y + 0.53, 0.05, 0.055, '#eeeae0', { n: 6 }); silindir(s + a, 0.1 + d, y + 0.53, y + 0.61, 0.02, 0.028, '#9c3d14', { n: 6 }); } }
}
BINA.dukkanCizerKur?.(dukkanCiz); // bina.js kancası yoksa dükkânları bina.js eskisi gibi çizer
export const DUKKAN_CIZ = dukkanCiz; // araclar/ilce-ev-carsi.mjs için
