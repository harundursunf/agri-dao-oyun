// Dükkân camının arkası: hangi iş kolunda hangi arka duvar ve hangi cam önü malı görünür. Resimler tek dokuda (varlik/doku/vitrin.webp; telefonda yarı boy):
// 4 × 8 hücre, hücre 4,8 × 2,7 m; üst 16 arka duvar, alt 16 cam önü (saydam zeminli). Üretici: araclar/vitrin-uret.mjs. Okuyan: bina-cephe.js vitrin dalı.
// Tür köşe rengine yazılır: r = 3 kapı solda, 4 kapı sağda · g = (arka + 16 × ön) / 256 · b = dükkân tohumu (0..1). r < 0,9 eski renkli vitrin (tür konumdan seçilir).
import * as THREE from './lib/three.module.js';
import { DOGU, ILCE, YENI } from './ilce.js';

export const VITRIN_RESIM = DOGU || (YENI && (ILCE === 'tutak' || ILCE === 'taslicay' || ILCE === 'diyadin' || ILCE === 'patnos' || ILCE === 'eleskirt')); // Tutak'ta, Taşlıçay'da ve Diyadin'de 2026-12-30'da açıldı (rengi merkez-cephe.js dukkanCiz yazar); öbür ilçelerde merkez-cephe.js kendi türlerini (0..5) yazar, orası eski çizimle kalır
const A = { pasta: 0, ekmek: 1, market: 2, zuccaciye: 3, giyim: 4, eczane: 5, ayakkabi: 6, elektronik: 7, kuyum: 8, lokanta: 9, berber: 10, nalbur: 11, kasap: 12, kavanoz: 13, ofis: 14, kumas: 15 };
const O = { pasta: 0, manken: 1, market: 2, zuccaciye: 3, eczane: 4, ayakkabi: 5, beyaz: 6, telefon: 7, kuyum: 8, masa: 9, koltuk: 10, nalbur: 11, et: 12, kasa: 13, ofis: 14, oturma: 15 };
export const VITRIN_IS = {
  PASTANE: [A.pasta, O.pasta], CAFE: [A.lokanta, O.masa], FIRIN: [A.ekmek, O.pasta], MARKET: [A.market, O.market], BAKKAL: [A.market, O.market], 'TOPTAN GIDA': [A.market, O.market], 'SU BAYİİ': [A.market, O.market],
  'ZÜCCACİYE': [A.zuccaciye, O.zuccaciye], 'GİYİM': [A.giyim, O.manken], 'SPOR GİYİM': [A.giyim, O.manken], 'ÇOCUK GİYİM': [A.giyim, O.manken], 'TUHAFİYE': [A.giyim, O.manken], 'TERZİ': [A.kumas, O.manken], 'TEKSTİL': [A.kumas, O.manken], 'HALI · PERDE': [A.kumas, O.oturma], 'MOBİLYA': [A.kumas, O.oturma],
  ECZANE: [A.eczane, O.eczane], 'OPTİK': [A.eczane, O.telefon], 'DİŞ KLİNİĞİ': [A.ofis, O.ofis], 'KUAFÖR': [A.berber, O.koltuk], BERBER: [A.berber, O.koltuk], 'AYAKKABI': [A.ayakkabi, O.ayakkabi], TELEFON: [A.elektronik, O.telefon], 'BİLGİSAYAR': [A.elektronik, O.ofis], 'BEYAZ EŞYA': [A.elektronik, O.beyaz],
  KUYUMCU: [A.kuyum, O.kuyum], ALTIN: [A.kuyum, O.kuyum], LOKANTA: [A.lokanta, O.masa], 'TAVUK DÖNER': [A.lokanta, O.masa], 'ÇAY EVİ': [A.lokanta, O.masa], 'KAHVALTI SALONU': [A.lokanta, O.masa], KASAP: [A.kasap, O.et], MANAV: [A.kavanoz, O.kasa], 'KURUYEMİŞ': [A.kavanoz, O.pasta],
  NALBUR: [A.nalbur, O.nalbur], BOYA: [A.nalbur, O.nalbur], 'ELEKTRİK': [A.nalbur, O.nalbur], 'OTO PARÇA': [A.nalbur, O.nalbur], EMLAK: [A.ofis, O.ofis], 'SİGORTA': [A.ofis, O.ofis], 'İNŞAAT': [A.ofis, O.ofis], 'KIRTASİYE': [A.market, O.ofis], 'ÇİÇEKÇİ': [A.zuccaciye, O.kasa],
  // Tutak'ın tabelalarındaki öbür iş kolları (tutak-guncel.js)
  'VETERİNER': [A.eczane, O.eczane], 'YEM DEPOSU': [A.kavanoz, O.kasa], 'TÜP BAYİİ': [A.nalbur, O.kasa], 'UCUZLUK MAĞAZASI': [A.zuccaciye, O.zuccaciye], 'HALI VE OTO YIKAMA': [A.kumas, O.ofis], 'OTO LASTİK': [A.nalbur, O.nalbur], 'SERAMİK': [A.nalbur, O.zuccaciye], 'DEMİR DOĞRAMA': [A.nalbur, O.ofis],
};
export const VITRIN_KARMA = [[A.market, O.market], [A.lokanta, O.masa], [A.giyim, O.manken], [A.zuccaciye, O.zuccaciye], [A.berber, O.koltuk], [A.elektronik, O.telefon], [A.nalbur, O.nalbur], [A.kavanoz, O.kasa]]; // adı bilinmeyen dükkân (gölgelendirici konumdan seçer)
export const vitrinKod = ([a, o]) => (a + 16 * o) / 256;
// ad: iş kolu; x, z: dükkânın yeri. Bilinmeyen adda null (çağıran eski rengi yazar)
export function vitrinRenk(ad, x, z) {
  const t = VITRIN_IS[ad]; if (!t) return null;
  const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = v - Math.floor(v);
  return { r: r < 0.5 ? 3 : 4, g: vitrinKod(t), b: (r * 7.31) % 1 };
}

// Tabelalar kurulurken (cadde-tabela.js) bina tanımına bağlanır: tanım → [{ x, z, nx, nz, en, ad }]. Bina ayrıntısı sonra kurulur ve camı üstündeki tabelaya uydurur.
export const TABELA_YER = new WeakMap();
export function tabelaAdi(tanim, x, z, nx, nz) {
  const L = TABELA_YER.get(tanim); if (!L) return null; let en = Infinity, ad = null;
  for (const q of L) { if (q.nx * nx + q.nz * nz < 0.9) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < en) { en = d; ad = q.ad; } }
  return en < 6 ? ad : null;
}

export const uVitrin = { value: null };
let istendi = false;
export function vitrinYukle(mobil) { // gölgelendirici derlenirken çağrılır; resim gelene dek koyu cam
  if (!uVitrin.value) { const t = new THREE.DataTexture(new Uint8Array([46, 42, 38, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; uVitrin.value = t; }
  if (istendi || typeof document === 'undefined') return uVitrin; istendi = true;
  new THREE.TextureLoader().load(new URL(`./varlik/doku/${mobil ? '512/' : ''}vitrin.webp`, import.meta.url).href, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 1; t.name = 'vitrin'; uVitrin.value = t; // premultiplyAlpha: saydam yerin rengi kenara sızmasın
  });
  return uVitrin;
}
