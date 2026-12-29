// Ağrı Merkez, Doğubayazıt ve Patnos: okul yollarının iki yanı ve açık ucu avluya eğimle iner. Yol araziden 0,4 m yüksek çizilir (sahne.js YOL_PAY); kenarı açıkta kalınca araba yana
//   kayıp oraya çarpıyor, yol da yandan kesik bir kütük gibi görünüyordu. Eğim yalnız yolEkle'nin (okul-ortak.js) eklediği kampüs yollarında ve köşe yuvarlaklarında yapılır.
//   OKUL_YOLU: ilce.js listesine giren parçalar, okul başına bir (okulların hepsinden sonra: çitin öbür yanına geçmemek için onların engelini sorar) | okulYoluKur: hepsi birden (deneme)
import * as THREE from './lib/three.module.js';
import { Orgu, malzemeler } from './eleskirt-ortak.js';
import { doguMi, merkezMi, patnosMi } from './okul-ortak.js';
import { DOGU, ILCE } from './ilce.js';

const EN = 1.35, PAY = 0.015, RENK = '#77756f', TOPRAK = '#84796a', UST = [0, 1, 0]; // EN: eğimin yatay boyu (0,4 m'yi 16 derecede iner)
// okulların yeri (kendi modüllerindeki YER ile aynı merkez, yarıçap ondan büyük değil: okul önce kurulur)
const DOGU_YER = [[-858, -6016, 115], [-3030, -3488, 9], [-6042, -2640, 14], [-9385, -1934, 14], [-4255, -5660, 58], [-6322, -4704, 75], [-3086, -3593, 8], [-3955.8, -2991, 25], [-1933, -4975, 30], [-2356, -2376, 12], [-6062, -2418, 10], [-4380, -3871, 26], [-3751.8, -4453, 8], [-5320, -4340, 30], [-3276.75, -4601, 6], [-5003, -2240, 8], [-3787, -2779, 16], [-4840, -3172, 6], [-4414, -2221, 8], [-4585, -4515, 40], [-6056, -2984, 8], [-6159, -2497, 32], [-6340, -2580, 55], [-7045, -4292, 52], [-3839.7, -3085.7, 6], [-4095, -2779.8, 5], [-4398.7, -3156.3, 8], [-7478.5, -2519.1, 7], [-3712, -4759, 6], [-5032, -6649, 6], [-6095, -4119, 6]];
const PATNOS_YER = [[1803, -393, 16], [-3725, -1992, 18], [-1235, 1442, 40], [-337, -715, 12], [-268, -64, 10], [-578, -336, 10], [-254, -679, 14], [-1106.5, -393, 14], [-1185, -495, 16], [-1260, 2371, 14], [-188, -20, 8], [-2065, 1308, 7], [-2062, 1204, 7], [-2151.5, 2833, 10], [-1796, 2700, 9], [-2670, -276, 9], [-1206, 1108, 14], [2408, -746, 18], [-1582.5, 144, 8], [485, -931, 8], [1547, -927, 12], [1123, -1967, 8], [494, -1700, 8], [-455, -1600, 12], [2565, -720, 14], [438, -1697, 8], [-1780, 2759, 8], [-1250, 2188, 8], [-1217, 1141, 8], [932, 327, 8], [360, -187.5, 8], [-1257, 2561, 16], [2120, -17, 7], [-219.5, 740.7, 8], [-1749.5, 270.3, 8], [1097.3, -1949, 8]];
const YER = DOGU ? DOGU_YER : ILCE === 'patnos' ? PATNOS_YER : [[-552, 72, 75], [-4035, -470, 75], [-1376, 480, 80], [-4090, -625, 85], [-3258, -152, 68], [-3172, -282, 72], [-3282, 137, 52], [-3187, 146, 70], [-3199, 390, 60], [2950, 705, 95], [2962, 795, 90], [1000, -3055, 85], [-5315, 710, 105], [572, 128, 62], [568, -1002, 62], [560, -664, 70], [-822, 163, 80], [-756, 176, 60], [230, -1193, 90], [-2205, 1440, 85], [60, 2325, 110], [-3945, -425, 80], [-1446, 268, 95], [-27, 460, 58], [488, 322, 42], [-777, 62, 66], [598, -816, 54], [439, -262, 62], [84, -551, 52], [-558, 1411, 52], [511, -1596, 75], [-355, -218, 45], [-381, 82, 40], [-4767, -664, 75], [-5144, -619, 75], [-4990, -235, 95], [-287, 1033, 40], [247, 1181, 62], [815, -2962, 74], [-143, -1254, 58], [-153, -1325, 52], [832, 917, 50], [828, 957, 36], [-2052, 3470, 72], [-2003, 3532, 75], [-1386, 1864, 7], [2492, 1922, 70], [1751, 1516, 66], [318, 2018, 52], [-355, -2553, 44], [-1460, -1384, 78], [-81, 2260, 34], [-2531, 1342, 70], [-2890, 984, 68], [-3681, -50, 66], [-2397, 185, 70]];
let YOLLAR = null; // [{ P, g, uc: [baş açık mı, son açık mı], no: hangi okul }]

export function okulYoluVeri(sehir) { // okulların verisinden sonra
  YOLLAR = []; if (!merkezMi(sehir) && !doguMi(sehir) && !patnosMi(sehir)) return 0; const cift = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), D = new Map(), ad = (q) => q.map((v) => Math.round(v * 2)).join();
  for (const y of sehir.yollar) if (!y.k) for (const q of cift(y.p)) D.set(ad(q), (D.get(ad(q)) ?? 0) + 1);
  for (const y of [...sehir.yollar.filter((q) => q.kampus), ...(sehir.yolDolgu ?? []).filter((q) => q.okul)]) { const P = cift(y.p), m = P[P.length >> 1]; let no = 0, en = Infinity; YER.forEach(([x, z], i) => { const d = Math.hypot(x - m[0], z - m[1]); if (d < en) { en = d; no = i; } }); YOLLAR.push({ P, g: y.g, no, renk: y.s === 'toprak' ? TOPRAK : RENK, uc: y.okul ? [false, false] : [P[0], P.at(-1)].map((q) => D.get(ad(q)) < 2) }); }
  const dugum = (p, q) => { const a = Math.round(q[0] * 2), b = Math.round(q[1] * 2); for (let i = 0; i < p.length; i += 2) if (Math.round(p[i] * 2) === a && Math.round(p[i + 1] * 2) === b) return i / 2; return -1; }; // 'ad' ile aynı eşleşme, yazıya çevirmeden
  // okul yolunun ayrıldığı sokağın kenarı da kavşağın iki yanında 14 m boyunca iner: köşeyi içten dönen araba oraya çarpıyordu
  for (const { P: [q], no, uc } of YOLLAR.slice()) if (!uc[0]) for (const y of sehir.yollar) if (!y.kampus && !y.k && y.s !== 'yaya') { const i = dugum(y.p, q); if (i < 0) continue; const P = cift(y.p), kol = (s) => { const L = []; let a = P[i], kalan = 14; for (let k = i + s; P[k] && kalan > 0; k += s) { const l = Math.hypot(P[k][0] - a[0], P[k][1] - a[1]), t = Math.min(1, kalan / (l || 1)); L.push([a[0] + (P[k][0] - a[0]) * t, a[1] + (P[k][1] - a[1]) * t]); a = P[k]; kalan -= l; } return L; }, K = [...kol(-1).reverse(), P[i], ...kol(1)]; if (K.length > 1) YOLLAR.push({ P: K, g: y.g, no, renk: y.s === 'toprak' ? TOPRAK : RENK, uc: [false, false] }); }
  return YOLLAR.length;
}

// yolun dış çizgisi: [x, z, dışarı yönü]; açık uçta köşeyi dönüp karşı kenara geçer
function dis({ P, g, uc }, adim) {
  const S = []; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / adim)); for (let k = i > 1 ? 1 : 0; k <= n; k++) S.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  const T = S.map((_, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), h = g / 2, yan = (s) => S.map(([x, z], i) => { const n = [-T[i][1] * s, T[i][0] * s]; return [x + n[0] * h, z + n[1] * h, n]; });
  const kose = ([x, z, n], t) => [1, 2, 3].map((k) => { const a = (k * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a); return [x, z, [n[0] * c + t[0] * s, n[1] * c + t[1] * s]]; }), ucu = (a, b, t) => [...kose(a, t), ...Array.from({ length: 5 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / 4, a[1] + ((b[1] - a[1]) * k) / 4, t]), ...kose(b, t).reverse()];
  const A = yan(1), B = yan(-1).reverse(), t0 = T[0].map((v) => -v), t1 = T.at(-1), L = [A]; if (uc[1]) L[0] = [...A, ...ucu(A.at(-1), B[0], t1), ...B]; else L.push(B);
  if (uc[0]) { const son = L.at(-1); son.push(...ucu(B.at(-1), A[0], t0)); if (L.length > 1) L.splice(0, 2, [...son, ...L[0]]); else son.push(A[0]); }
  return L;
}

const SARILI = new WeakMap(); // zemin → kurulu parçaların yükseklik dizinleri
function parcaKur(no, zemin, mobil) {
  const O = new Orgu(), Y = (x, z) => zemin.y(x, z), yol = (x, z) => zemin.yolYuzey?.y(x, z) ?? null, D = zemin.yolYuzey ? new zemin.yolYuzey.constructor(4) : null, grup = new THREE.Group(), [ox, oz] = YER[no]; grup.name = 'merkez_okul_yolu';
  const uc = (q) => { // kenardaki kesit: üst nokta, orta, alt nokta. Dışarısı da yolsa (kavşak, bitişik yuvarlak) eğim yok
    if (!q) return null; const [x0, z0, n] = q; let e = 0.5; while (e > -1 && yol(x0 + n[0] * (e - 0.05), z0 + n[1] * (e - 0.05)) === null) e -= 0.06; if (e <= -1) return null; // çizilen kenar: dönemeçte hesaplanandan içeride ya da dışarıda
    const x = x0 + n[0] * e, z = z0 + n[1] * e, P = (t) => [x + n[0] * t, z + n[1] * t], h = yol(...P(-0.07)); if (h === null) return null; const acik = e < 0.5 && !zemin.kopruY?.(x, z);
    let w = EN; for (let t = 0.1; t < EN; t += 0.12) if (zemin.engelMi?.(...P(t))) { w = Math.max(0.12, t - 0.06); break; } // çit, duvar: eğim onun dibinde biter
    const a = P(-0.02), o = P(w / 2), b = P(w), f = h - 0.012 - Y(x, z); return { acik, N: [[a[0], h - 0.012, a[1]], [o[0], Y(...o) + f / 2 + PAY / 2, o[1]], [b[0], Y(...b) + PAY, b[1]]] };
  };
  for (const y of YOLLAR ?? []) if (y.no === no) for (const L of dis(y, mobil ? 2.4 : 1.2)) { let a = uc(L[0]); for (let i = 1; i < L.length; i++) { const b = uc(L[i]); if (a && b && (a.acik || b.acik)) for (const k of [0, 1]) { const Q = [a.N[k], b.N[k], b.N[k + 1], a.N[k + 1]]; O.cok(Q, y.renk, UST); D?.ucgen(...Q[0], ...Q[1], ...Q[2]); D?.ucgen(...Q[0], ...Q[2], ...Q[3]); } a = b; } }
  if (O.i.length) { const K = [ox, Y(ox, oz), oz], m = new THREE.Mesh(O.geo(K), malzemeler(mobil).yapi); m.name = 'merkez_okul_yolu_' + no; m.position.set(...K); m.receiveShadow = true; grup.add(m); }
  if (D?.n) { D.bitir(); let L = SARILI.get(zemin); if (!L) { SARILI.set(zemin, (L = [])); const eski = zemin.yuzeyY; if (eski) zemin.yuzeyY = (x, z, ...k) => { let e = eski.call(zemin, x, z, ...k); for (const q of L) if (x > q.x0 && z > q.z0 && x < q.x1 && z < q.z1) { const y = q.D.y(x, z); if (y !== null && y > e) e = y; } return e; }; } L.push({ D, x0: D.x0, z0: D.z0, x1: D.x0 + D.nx * D.H, z1: D.z0 + D.nz * D.H }); }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; }); return { grup, sayi: { cizim: grup.children.length, ucgen: O.i.length / 3 } };
}
export const OKUL_YOLU = YER.map(([x, z, r], no) => ({ yer: [{ x, z, r }], veri: no ? undefined : okulYoluVeri, kur: (zemin, { mobil = false } = {}) => parcaKur(no, zemin, mobil) }));
export const okulYoluKur = (zemin, { mobil = false } = {}) => { const grup = new THREE.Group(), R = YER.map((_, no) => parcaKur(no, zemin, mobil)); for (const r of R) if (r.grup.children.length) grup.add(r.grup); return { grup, sayi: { cizim: R.reduce((t, r) => t + r.sayi.cizim, 0), ucgen: R.reduce((t, r) => t + r.sayi.ucgen, 0) } }; };
