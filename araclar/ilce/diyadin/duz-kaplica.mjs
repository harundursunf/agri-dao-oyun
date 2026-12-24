// Diyadin taş köprüleri: iki köprünün arasındaki ve önündeki vadi tabanı (Murat). Yol ve evlerin bastığı düğümlere dokunmaz (araclar/diyadin-kaplica-dene.mjs denetler).
// Yükselti verisi 30 m'lik: nehir gerçek yerinde yamaca tırmanıyordu. Yatak uydudaki yerine, akış yönünde alçalan bir kota oyulur; dik yüzleri ornek/diyadin-kopru.js çizer.
// VADI, ornek/diyadin-kopru.js'teki VADI ile aynıdır (deneme betiği karşılaştırır): p: [x, z, su yarı eni] akış yönünde; W0→W1 su kotu; sol/sag: yar | yamac | duz; agiz: köprü ağzı olan uçlar.
import fs from 'node:fs'; import path from 'node:path';
export const VADI = {
  orta: { p: [[-2034, 5005, 8], [-2044, 4999, 8], [-2056.5, 4984, 7.2], [-2070, 4962, 7.5], [-2091, 4934, 8], [-2120, 4909, 9], [-2138, 4887, 12.5], [-2142, 4863, 14], [-2135, 4843, 11], [-2121, 4826, 8], [-2109, 4812, 7], [-2105, 4801, 5.6], [-2104, 4791, 5.2]], W0: 1922.6, W1: 1920.9, sol: 'yar', sag: 'yamac', agiz: [true, true] },
  guney: { p: [[-2027, 5262, 6], [-2036, 5238, 6], [-2037, 5210, 6], [-2025, 5188, 6], [-2008, 5163, 6], [-1996, 5136, 5.5], [-1991, 5116, 5], [-1990, 5104, 4.8]], W0: 1924, W1: 1923.3, sol: 'yar', sag: 'duz', agiz: [false, true] },
  dogu: { p: [[-2034, 4734, 13], [-2018, 4738, 10.5], [-1992, 4743, 8.5], [-1962, 4746, 8], [-1930, 4745, 8], [-1900, 4741, 8.5], [-1868, 4737, 9]], W0: 1920.5, W1: 1919.4, sol: 'yar', sag: 'duz', agiz: [true, false] },
};
export const DUZ_EN = { guney: (s) => (s < 60 ? 14 + s * 0.2 : s < 120 ? 34 : Math.max(9, 34 - (s - 120) * 0.55)), dogu: () => 15 }; // düz tabanın eni (su kenarından), yol boyunca metre
const KOK = path.join(import.meta.dirname, '../../..'), O = path.join(KOK, 'ciktilar/onbellek/diyadin'), V = path.join(KOK, 'ornek/veri/diyadin');
let K = null, h = null, D = null; const yukle = () => { if (K) return; D = JSON.parse(fs.readFileSync(path.join(V, 'koyler.json'), 'utf8')); K = D.karo; const f = path.join(O, 'duz-oncesi-koyler.bin'); h = new Uint16Array(new Uint8Array(fs.readFileSync(fs.existsSync(f) ? f : path.join(V, 'koyler.bin'))).buffer); };
export const ham = (x, z) => { yukle(); const a = Math.floor((x - K.x0) / K.boy), c = Math.floor((z - K.z0) / K.boy), q = K.liste.findIndex(([i, j]) => i === a && j === c), i = Math.round((x - K.x0 - a * K.boy) / K.adim), j = Math.round((z - K.z0 - c * K.boy) / K.adim); return q < 0 ? NaN : 1000 + h[(q * K.n + j) * K.n + i] / 10; };
// yolun bastığı düğümler ham kalır (vadideki üç ev tabanı uyduda yok, yanlış bulunmuş: korunmaz)
let _korun = null; const an = (x, z) => Math.round(x / 20) + ',' + Math.round(z / 20);
// köprü ağızlarının ardındaki dört ve orta vadinin doğu yamacındaki bir düğüm: yolun kenarına değdiği için tam değil, yarım alçalır (yol kenarında en çok birkaç desimetre)
const AGIZ = { '-105,239': 1922, '-101,250': 1922.5, '-102,248': 1929, '-101,249': 1934, '-103,246': 1927.5 };
// yolun Kudret'in üstünden geçtiği yer: ham veride %26 iniş vardı (köprü sırtı veride yok, vadiye yayılmış). Yolun bastığı düğümler en az oynamayla %11'e indirildi (kot, m)
export const YOL_KOT = {"-108,236":1946.5,"-108,237":1944.3,"-107,236":1944.4,"-107,237":1942.9,"-106,236":1942.3,"-106,237":1940.9,"-105,236":1940.2,"-105,237":1939,"-105,238":1935.9,"-104,236":1938.4,"-104,237":1937.6,"-104,238":1935.9,"-104,239":1933.8,"-104,240":1930,"-103,238":1935,"-103,239":1934,"-103,240":1932.1,"-102,239":1928.8,"-101,248":1938.5,"-100,247":1940.2,"-100,249":1940.2,"-100,250":1939.2,"-99,248":1940.6,"-99,249":1942,"-99,250":1942.8,"-99,251":1943.4,"-99,252":1944.8,"-98,251":1945.3};
function korunan(x, z) {
  if (!_korun) { yukle(); _korun = new Set(); const ekle = (px, pz) => { const i = Math.floor(px / 20), j = Math.floor(pz / 20); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) _korun.add(i + a + ',' + (j + b)); };
    for (const y of D.yollar) for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az) || 1; if (Math.max(ax, bx) < -2300 || Math.min(ax, bx) > 0 || Math.max(az, bz) < 4600 || Math.min(az, bz) > 6200) continue; const pay = (y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : 4)) / 2 + 0.1; for (let s = 0; s <= L; s += 2) for (const o of [-pay, 0, pay]) ekle(ax + ((bx - ax) * s - (bz - az) * o) / L, az + ((bz - az) * s + (bx - ax) * o) / L); } }
  return _korun.has(an(x, z));
}
// noktanın vadiye göre yeri: s eksen boyunca, u yana (+ sağ), w su yarı eni, son: uçtan taşma (m)
export function vadide(v, x, z) {
  let en = null, L = 0; const n = v.p.length;
  for (let i = 1; i < n; i++) { const [ax, az, aw] = v.p[i - 1], [bx, bz, bw] = v.p[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t0 = ((x - ax) * dx + (z - az) * dz) / (l * l), t = Math.max(0, Math.min(1, t0)), px = x - ax - dx * t, pz = z - az - dz * t, m = Math.hypot(px, pz); if (!en || m < en.m) en = { m, s: L + l * t, u: ((z - az) * dx - (x - ax) * dz) / l, w: aw + (bw - aw) * t, tasma: i === 1 && t0 < 0 ? -t0 * l : i === n - 1 && t0 > 1 ? (t0 - 1) * l : 0, uc: t0 < 0.5 ? 0 : 1 }; L += l; }
  if (Math.abs(en.u) < en.m && !en.tasma) en.u = Math.sign(en.u || 1) * en.m; en.L = L; return en;
}
// o noktada araziye izin verilen en yüksek kot: su ve kıyı şeridinin altında kalsın (üstünü modül çizer); dik yakanın ve düzlüğün ardı serbest
const DERIN = { orta: [4.4, 3.8], guney: [0, 5.2], dogu: [5.7, 0] };
export function sinir(ad, x, z) {
  const v = VADI[ad], q = vadide(v, x, z); if (q.m > 60) return 1e9; const W = v.W0 + (v.W1 - v.W0) * (q.s / q.L), a = Math.abs(q.u) - q.w;
  if (q.tasma) { if (!v.agiz[q.uc]) return a < 1 && q.tasma < 8 ? W - 0.5 + q.tasma * 0.1 : 1e9; return a < 1.4 && q.tasma < DERIN[ad][q.uc] ? W - 0.5 : 1e9; }
  const tur = q.u < 0 ? v.sol : v.sag; if (tur === 'yar') return a < 0.6 ? W - 0.8 : a < 8.6 ? W - 0.3 : 1e9; if (tur === 'yamac') return a < 0.6 ? W - 0.8 : a < 4 ? W - 0.2 : W - 0.2 + (a - 4) * 0.45;
  return a < 0.6 ? W - 0.8 : a < DUZ_EN[ad](q.s) ? W + 0.1 : 1e9;
}
// düğümün etkilediği bütün noktalarda (komşu üçgenler) sınırın altında kalan en yüksek kot
export function taban(ad, x, z) { let en = 1e9; const P = VADI[ad].p; if (!P.some((q) => Math.hypot(q[0] - x, q[1] - z) < 95)) return en; for (let i = -19.5; i <= 19.5; i += 3.9) for (let j = -19.5; j <= 19.5; j += 3.9) if (Math.abs(i + j) <= 19.6) en = Math.min(en, sinir(ad, x + i, z + j)); return en; }
const kutu = (ad, y) => { const P = VADI[ad].p, x = P.map((q) => q[0]), z = P.map((q) => q[1]); return [[Math.min(...x) - y, Math.min(...z) - y], [Math.max(...x) + y, Math.min(...z) - y], [Math.max(...x) + y, Math.max(...z) + y], [Math.min(...x) - y, Math.max(...z) + y]]; };
const B = Object.keys(VADI).map((ad) => kutu(ad, 60)), X = B.flat().map((q) => q[0]), Z = B.flat().map((q) => q[1]);
// bütün vadi tek alan: kot = ham arazi ile vadi biçiminin alçağı (dışarıda ham hâl aynen kalır)
export const alanlar = [
  { p: [[Math.min(...X), Math.min(...Z)], [Math.max(...X), Math.min(...Z)], [Math.max(...X), Math.max(...Z)], [Math.min(...X), Math.max(...Z)]], kot: (x, z) => (YOL_KOT[an(x, z)] ?? AGIZ[an(x, z)] ?? (korunan(x, z) ? ham(x, z) : Math.min(ham(x, z), ...Object.keys(VADI).map((ad) => taban(ad, x, z))))), omuz: 0, solma: 0.01 },
  { p: [[-502, 5876], [-326, 5876], [-326, 6010], [-502, 6010]], kot: (x, z) => (korunan(x, z) ? ham(x, z) : 1965.4), omuz: 6, solma: 26 }, // sera tablası (uyduda tek düz yüz)
  { p: [[-320, 5742], [-142, 5742], [-142, 5868], [-320, 5868]], kot: (x, z) => (korunan(x, z) ? ham(x, z) : 1966.5), omuz: 4, solma: 26 }, // seranın doğusundaki hazırlanmış alan
];
