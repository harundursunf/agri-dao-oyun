// Kasaba araçlarının yaylı sürüşü (ornek/arac-surus.js), tarayıcısız sabit adımlı ölçüm: duruş, kaldırıma çıkış ve iniş,
// yüksek kenar, viraj yatışı, fren dalışı, kar ve çamur. Kullanım: node araclar/arac-surus-dene.mjs [tur ...]
import { Surus, surusAyarindan } from '../ornek/surus.js';
import { aracSurusKur } from '../ornek/arac-surus.js';

const AYAR = { // surusAyar (araclar-modeller.js ile aynı) ve teker yerleri
  sedan: [{ maxHiz: 29.5, ivme: 8.6, fren: 16, donus: 1, agirlik: 1080, tekerYaricap: 0.305, aks: 2.58 }, 0.72, 1.36], suv: [{ maxHiz: 63, ivme: 11, fren: 18, donus: 0.95, agirlik: 1850, tekerYaricap: 0.37, aks: 2.68 }, 0.81, 1.40],
  station: [{ maxHiz: 29, ivme: 7.8, fren: 14.5, donus: 0.94, agirlik: 1020, tekerYaricap: 0.30, aks: 2.52 }, 0.69, 1.30],
  pikap: [{ maxHiz: 50, ivme: 9.6, fren: 16.5, donus: 0.88, agirlik: 2080, tekerYaricap: 0.388, aks: 3.085, burun: 2.5, yariEn: 0.88 }, 0.785, 1.56],
  makam: [{ maxHiz: 58, ivme: 10.2, fren: 18, donus: 0.97, agirlik: 1520, tekerYaricap: 0.335, aks: 2.805 }, 0.79, 1.42],
  spor: [{ maxHiz: 69, ivme: 14, fren: 22, donus: 1.1, agirlik: 1450, tekerYaricap: 0.345, aks: 2.64 }, 0.82, 1.36], minibus: [{ maxHiz: 26, ivme: 6.2, fren: 13, donus: 0.82, agirlik: 2850, tekerYaricap: 0.36, aks: 3.4 }, 0.86, 1.95],
  buyuksuv: [{ maxHiz: 80.5, ivme: 17, fren: 20.5, donus: 0.93, agirlik: 2450, tekerYaricap: 0.402, aks: 2.998 }, 0.842, 1.56],
  kamyonet: [{ maxHiz: 27, ivme: 6.8, fren: 14, donus: 0.88, agirlik: 1950, tekerYaricap: 0.39, aks: 3.2 }, 0.84, 1.62],
};
const secili = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(AYAR);
let hata = 0; const kontrol = (ad, ok, ek = '') => { if (!ok) hata++; console.log(`  ${ok ? 'tamam' : 'HATA '} ${ad.padEnd(44)} ${ek}`); }, dr = (r) => (r * 57.3).toFixed(1) + '°';
const dizin = { icinde: () => false };
const zeminKur = ({ y = () => 0, tur = 'asfalt', camur = 0, kar = 0, islak = 0 } = {}) => ({ yuzeyY: y, yolY: y, y, zeminTuru: () => tur, camur: () => camur, icinde: () => true, hava: { kar, islaklik: islak } });
function kur(tur, z, hiz = 0) {
  const [a, x, on] = AYAR[tur], s = new Surus(zeminKur(z), dizin, { x: 0, z: 0, yon: 0 }, surusAyarindan(a, tur)), e = aracSurusKur();
  const model = { surusAyar: a, tekerYaricap: a.tekerYaricap, tekerNoktalari: [[x, on], [-x, on], [x, on - a.aks], [-x, on - a.aks]] };
  e.guncelle(1 / 60, s, model, tur, {}); s.hiz = hiz; return { s, e, model, tur };
}
function sur(A, sn, girdi = () => ({}), dt = 1 / 60) {
  const o = { cik: 0, in: 0, vur: 0, sid: 0, egim: 0, yatis: 0, hava: 0, ivme: 0, altta: 0, v0: A.s.hiz }; let vy0 = A.s.vy, y0 = A.s.y;
  for (let t = 0; t < sn; t += dt) {
    for (const k of A.e.guncelle(dt, A.s, A.model, A.tur, girdi(t, A.s))) { o[k.tur]++; o.sid = Math.max(o.sid, k.siddet); }
    const s = A.s; o.egim = Math.max(o.egim, Math.abs(s.egim)); o.yatis = Math.max(o.yatis, Math.abs(s.yatis)); if (!s.temas) o.hava += dt;
    o.ivme = Math.max(o.ivme, Math.abs((s.vy - vy0) / dt)); vy0 = s.vy; y0 = Math.max(y0, s.y);
    if (![s.x, s.y, s.z, s.egim, s.yatis, s.hiz].every(Number.isFinite)) { o.nan = true; break; }
  }
  o.yEn = y0; return o;
}
for (const tur of secili) {
  console.log(`== ${tur}`);
  { const A = kur(tur, {}), o = sur(A, 3); kontrol('düz yolda kıpırdamadan durur', Math.abs(A.s.y) < 0.004 && Math.abs(A.s.egim) < 0.003, `y ${(A.s.y * 1000).toFixed(1)} mm`); void o; }
  for (const [kmh, dt] of [[12, 1 / 60], [30, 1 / 60], [55, 1 / 60], [30, 1 / 20], [30, 1 / 144]]) {
    const y = (x, z) => (z > 8 && z < 16 ? 0.15 : 0), A = kur(tur, { y }, kmh / 3.6), o = sur(A, 22 / (kmh / 3.6) + 1, (t, s) => ({ gaz: s.hiz < kmh / 3.6 }), dt);
    kontrol(`kaldırım 15 cm, ${kmh} km/sa, ${Math.round(1 / dt)} kare`, !o.nan && o.cik >= 2 && o.in >= 2 && o.yEn < 0.27 && o.egim < 0.115 && Math.abs(A.s.y) < 0.02, `çıkış ${o.cik} iniş ${o.in} vuruş ${o.vur} şiddet ${o.sid.toFixed(2)} en yüksek ${(o.yEn * 100).toFixed(0)} cm eğim ${dr(o.egim)} havada ${o.hava.toFixed(2)} sn hız ${(A.s.hiz * 3.6).toFixed(0)}`);
  }
  { const y = (x, z) => (x > 0 && z > 6 && z < 14 ? 0.15 : 0), A = kur(tur, { y }, 6), o = sur(A, 1.6, () => ({ gaz: true })); kontrol('tek yan kaldırıma çıkar (gövde yatar)', o.yatis > 0.03 && o.yatis < 0.2, `yatış ${dr(o.yatis)}`); }
  { const y = (x, z) => (z > 8 ? 0.45 : 0), A = kur(tur, { y }, 40 / 3.6), o = sur(A, 2.5, () => ({ gaz: true })); kontrol('45 cm dik kenar: fırlamaz, hız keser', o.yEn < 0.95 && !o.nan, `en yüksek ${(o.yEn * 100).toFixed(0)} cm eğim ${dr(o.egim)} havada ${o.hava.toFixed(2)} sn hız ${(A.s.hiz * 3.6).toFixed(0)}`); }
  { const A = kur(tur, {}, 50 / 3.6), o = sur(A, 2, () => ({ gaz: true, sol: true })); kontrol('50 km/sa viraj: dışa yatar', o.yatis > 0.012 && o.yatis < 0.13, `yatış ${dr(o.yatis)}`); }
  { const A = kur(tur, {}, 60 / 3.6), o = sur(A, 1.2, () => ({ fren: true })); kontrol('60 km/sa sert fren: burun dalar', o.egim > 0.012 && o.egim < 0.1, `dalış ${dr(o.egim)}`); }
  { const y = (x, z) => 0.05 * Math.sin(z * 2.1), A = kur(tur, { y, tur: 'toprak' }, 50 / 3.6), o = sur(A, 5, (t, s) => ({ gaz: s.hiz < 14 })); kontrol('tırtıklı toprak yol, 50 km/sa', o.hava < 1.2 && o.yEn < 0.4 && !o.nan, `en yüksek ${(o.yEn * 100).toFixed(0)} cm havada ${o.hava.toFixed(2)} sn vuruş ${o.vur}`); }
  { // engebeli ya da dik yere konunca fırlamaz (kanal #175: ilk karede 8 m/sn, 45 m): burulmuş zemin, kaya gibi engebe, dik yamaç, kenar üstü
    const kaya = (x, z) => 0.45 * Math.sin(x * 1.9 + 0.7) * Math.cos(z * 1.3) + 0.2 * Math.sin(z * 3.1 + x), Y = { 'burulmuş zemin': (x, z, a, b) => 0.35 * (x - a) * (z - b), 'sert burulma': (x, z, a, b) => 0.8 * (x - a) * (z - b) + 0.3 * z, 'kaya engebe': kaya, 'dik yamaç 40°': (x, z) => 0.84 * z, 'yan yamaç 35°': (x) => 0.7 * x, 'yamaç + engebe': (x, z) => 0.6 * z + 0.5 * x + kaya(x, z), 'yarısı kenarda': (x, z) => (x + z > 0.4 ? 0.6 : 0) };
    let kotu = 0, ad0 = ''; for (const [ad, yy] of Object.entries(Y)) for (let k = 0; k < 12; k++) for (const dt of [1 / 60, 1 / 20]) {
      const [a, x, on] = AYAR[tur], px = k * 1.37 - 7, pz = k * 2.11 - 11, y = (x, z) => yy(x, z, px, pz), s = new Surus(zeminKur({ y, tur: 'cayir' }), dizin, { x: px, z: pz, yon: k * 0.7 }, surusAyarindan(a, tur)), e = aracSurusKur(), model = { surusAyar: a, tekerYaricap: a.tekerYaricap, tekerNoktalari: [[x, on], [-x, on], [x, on - a.aks], [-x, on - a.aks]] };
      let en = 0; for (let t = 0; t < 2.5; t += dt) { e.guncelle(dt, s, model, tur, {}); let z0 = -1e9; for (const w of s.tk) z0 = Math.max(z0, y(s.x + Math.sin(s.yon) * w.wz + Math.cos(s.yon) * w.wx, s.z + Math.cos(s.yon) * w.wz - Math.sin(s.yon) * w.wx)); en = Math.max(en, s.y - z0); }
      if (en > kotu) { kotu = en; ad0 = `${ad} ${k} ${Math.round(1 / dt)} kare`; }
    }
    kontrol('engebeli ve dik yere konunca fırlamaz', kotu < 0.45, `zeminin en çok ${(kotu * 100).toFixed(0)} cm üstünde (${ad0})`);
    // 25°'nin tepesinden 60 km/sa ile uçmak gerçek bir rampa atlayışıdır (~0,7 m), burada sayılmaz
    let sic = 0, ad1 = ''; for (const der of [25, 35, 45]) for (const kmh of der === 25 ? [25, 43] : [25, 43, 60, 90]) { const m = Math.tan(der / 57.3), y = (x, z) => Math.min(3, Math.max(0, (z - 10) * m)), A = kur(tur, { y, tur: 'cayir' }, kmh / 3.6); let en = 0; sur(A, 4, (t, s) => { en = Math.max(en, s.y - Math.max(y(0, s.z), y(0, s.z + 1.4), y(0, s.z - 1.4))); return {}; }); if (en > sic) { sic = en; ad1 = `${der}° ${kmh} km/sa`; } }
    kontrol('dik şeve hızla vurunca sıçramaz', sic < 0.35, `zeminin en çok ${(sic * 100).toFixed(0)} cm üstünde (${ad1})`);
  }
  const hiz = (z, sn = 8) => { const A = kur(tur, z); sur(A, sn, () => ({ gaz: true })); return A.s.hiz * 3.6; }, dur = (z) => { const A = kur(tur, z, 50 / 3.6), z0 = A.s.z; sur(A, 9, (t, s) => ({ fren: s.hiz > 0.3 })); return A.s.z - z0; };
  const hA = hiz({}), hK = hiz({ kar: 1 }), hD = hiz({ kar: 1, tur: 'cayir' }), hC = hiz({ tur: 'camur', camur: 0.8 }), dA = dur({}), dK = dur({ kar: 1 });
  kontrol('8 sn hız: kuru > karlı yol > derin kar', hA > hK && hK > hD && hD > 8, `kuru ${hA.toFixed(0)}, karlı yol ${hK.toFixed(0)}, derin kar ${hD.toFixed(0)}, çamur ${hC.toFixed(0)} km/sa`);
  kontrol('50 km/sa durma: karda daha uzun', dK > dA * 1.3, `kuru ${dA.toFixed(0)} m, karda ${dK.toFixed(0)} m`);
  { const A = kur(tur, { kar: 1 }, 7), y0 = A.s.yon; sur(A, 2.5, () => ({ gaz: true, sol: true })); const B = kur(tur, { kar: 1 }, 7); sur(B, 2.5, (t, s) => ({ gaz: s.hiz < 7, sol: true })); console.log(`       karda gazla viraj ${dr(A.s.yon - y0)} (sabit hız ${dr(B.s.yon)}), yanal ${A.s.yanalHiz.toFixed(2)} m/sn`); }
}
console.log(hata ? `${hata} HATA` : 'hepsi tamam'); process.exit(hata ? 1 : 0);
