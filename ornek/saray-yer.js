// İshak Paşa Sarayı bölgesinin yerleşim verisi (saf: THREE yok; Node'da da çalışır). Kullanan dosyalar:
//   araclar/saray-arazi-uret.mjs (2 m'lik ince araziyi üretir), saray-arazi.js, saray.js, saray-cevre.js, saray-kale.js
// Ölçüler: OSM (saray dış halkası, relation 1382693), uydu görüntüsü (yalnız bakılarak; görüntü oyuna girmez) ve
// kullanıcının iki videosu (2026-12-22: havadan çekim; saray gezisi). Yükseklikler GLO-30 + görüntüden kestirim.
// Koordinat: x doğu, z güney (m), köken saray. Yükseklikler KOT'a göredir (KOT: 1. avlu döşemesi = kapı önü meydanı).

export const AZIMUT = (115.2 * Math.PI) / 180;
export const MRK = [-3.054, 4.09];                 // saray yerel çerçevesinin kökeni (dünya x, z)
const ZX = Math.sin(AZIMUT), ZZ = -Math.cos(AZIMUT), XX = ZZ, XZ = -ZX;
export const EKSEN = { xx: XX, xz: XZ, zx: ZX, zz: ZZ }; // +Z yerel: doğu (giriş), +X yerel: kuzey
export const dunyaya = (lx, lz) => [MRK[0] + lx * XX + lz * ZX, MRK[1] + lx * XZ + lz * ZZ];
export const yerele = (wx, wz) => { const dx = wx - MRK[0], dz = wz - MRK[1]; return [dx * XX + dz * XZ, dx * ZX + dz * ZZ]; };

export const KOT = 1935.4;      // 1. avlu ve kapı önü (m)
export const PAYE = 0.5;        // meydan döşemesi araziden bu kadar yukarıda (oyunun yol payı: ana 0,5 · tas 0,44 · sokak 0,42 · servis 0,4)

// ---- saray dış çizgisi (yerel X, Z) ve sur dibindeki arazi kotu (KOT'a göre) ----
// Saat yönünde: kuzeydoğu köşe → batı → batı terası → güney kanadı → güneydoğu köşe
export const SARAY_DIS = [
  { p: [33.4, 59], y: -7.6 }, { p: [33.4, 34], y: -8.6 }, { p: [33.3, 6], y: -9.0 }, { p: [33.3, -18.6], y: -9.4 },
  { p: [31.6, -26], y: -9.8 }, { p: [30, -34], y: -10.4 }, { p: [27, -60], y: -13 },
  // batı terasının dış suru (kuzeybatı köşe dünya ≈ (−76, −56), güneybatı köşe ≈ (−75, 12))
  { p: [23.5, -91.5], y: -15.5 }, { p: [-37.8, -61.8], y: -15.0 }, { p: [-34.4, -20.6], y: -9.6 },
  { p: [-33.6, -7], y: -7.6 }, { p: [-26, 9.5], y: -6.2 }, { p: [-19.2, 24], y: -4.4 }, { p: [-17.2, 45], y: -1.4 }, { p: [-16.6, 57], y: 0 },
  { p: [-16.4, 62.4], y: 0 }, { p: [4.6, 62], y: 0 }, { p: [18, 61.2], y: 0 }, { p: [27, 60.2], y: -3.2 },
];
export const TERAS_KOT = -7;    // batı terasındaki çimin kotu

// ---- meydan ve kaya adası (dünya) ----
export const MEYDAN = [
  [62.5, 7.5], [66, 8.8], [79, 14.5], [95, 23], [108, 32], [118.5, 43], [124.5, 49.5], [120.5, 57], [117.5, 66.4], [100, 73.4], [88, 78.6],
  [78, 82], [76.5, 86.5], [66, 86.5], [58, 88], [46, 95.5], [35, 102], [24, 108], [18, 102], [24, 92], [28.5, 80], [29.5, 66], [33.5, 56], [41, 48.2], [46.8, 46.4], [55.2, 26.5],
];
export const KAYA_ADA = [
  [65.5, 23.4], [70, 21.8], [79.5, 26], [92, 32.8], [102.5, 40], [109.6, 47.6], [106.5, 53], [98.5, 60], [88, 64.4],
  [77.5, 61.6], [69.5, 56.6], [62, 50.4], [58.8, 43.6], [61, 35], [63.5, 28],
];
// kaya adasındaki iri kaya tepeleri: [x, z, yükseklik, yarıçap]
export const KAYA_TEPE = [[70, 41, 4.6, 8.5], [78.5, 46, 3.8, 8], [67, 48.5, 2.6, 5.5], [88, 51, 2.6, 7], [97, 51.5, 1.8, 6], [74, 33.5, 2.4, 5.5], [84, 41, 2.2, 6.5]];

// ---- beyaz çakıl yollar (uydudaki eksen; OSM 'servis' çizgilerinin yerine) ----
export const BEYAZ_YOL = {
  // çatal (76, 88): güney kolu (batı firketesi) ve doğu kolu (doğu firketesi) Seyir Teras Kafe'nin önünde birleşir
  bati: [[144, 147], [133, 151.2], [120, 156], [105, 162.6], [90, 168], [75, 177.4], [60, 190.4], [46, 204], [38, 212], [32.5, 214.6], [28.6, 211.5], [28.8, 205], [36, 190], [46.5, 160], [54.5, 140], [62.5, 120], [69, 105], [74, 94], [72.5, 85], [66, 78], [61, 70]],
  dogu: [[66, 78], [75, 88.4], [84, 89.4], [92, 88.8], [105, 87], [118, 86], [130, 87], [141, 93], [150, 99.9], [160, 105.6], [175, 110.2], [190, 113.8], [205, 117.4], [220, 121.4], [229, 124], [232.6, 127.4], [228, 130.6], [215, 133], [200, 137], [185, 140.4], [170, 143], [155, 145.6], [144, 147]],
  muze: [[130, 87], [153, 83], [173, 77.4], [195, 78], [240, 85]],
};
export const TOPRAK_UC = [[163, 156.4], [154.6, 153.2]]; // tepeden inen toprak yolun son noktaları (iki duvarın arasından kafe önüne)
export const BEYAZ_GEN = 7;
// Müze Cafe'nin beyaz çakıl terası
export const BEYAZ_TERAS = [
  [131, 83], [135, 78.6], [142, 76.6], [155, 73.5], [168, 68.5], [180, 65.6], [195, 64.6], [210, 67], [222, 71], [235, 76], [246, 82],
  [252.5, 91], [250, 99.2], [225, 98.8], [200, 98.4], [184, 99], [170, 97.6], [160, 95.4], [150, 92], [142, 88],
];
export const BEYAZ_TERAS_KOT = 5.2;

// ---- istinat duvarları (dünya): yamacı tutan yüz yola bakar; yamaç tarafı (yukarısı) çizgi yönünün SAĞINDA (x doğu, z güney) ----
// alt: duvar dibi kotu kaynağı 'yol' (öndeki yolun kotu); enAz/enCok: duvar boyu
export const DUVARLAR = [
  { ad: 'meydan', p: [[118, 67.6], [110, 71.2], [100, 75.6], [91, 79.2]], sag: false, enAz: 1.4, enCok: 3.4 },
  { ad: 'bati', p: [[38, 200], [45.5, 180], [54, 156], [61, 137], [68.5, 118], [73, 108.6], [79, 101], [87, 95.6], [97, 92.8], [108, 91.6], [118, 91.4], [127, 93], [136, 97.8], [145, 104], [155, 109.8], [170, 114.4], [185, 118.4], [200, 122.4], [213, 125.8], [223, 127.6]], sag: true, enAz: 1.6, enCok: 4.2 },
  { ad: 'alt', p: [[41, 217.4], [49, 209.6], [63, 195.4], [78, 182], [92.5, 172], [107.8, 167.2], [121.8, 160.4], [133.6, 155.8], [143, 154.2], [152, 155.4]], sag: true, enAz: 1.6, enCok: 4.4 },
  { ad: 'ust', p: [[157, 151], [171, 148.4], [186, 145.8], [201, 142.4], [216, 138.4], [228, 135.8], [236, 134.4], [243, 137.6]], sag: true, enAz: 1.4, enCok: 3.8 },
  { ad: 'muze', p: [[155, 94.4], [161, 96], [170, 98.7], [184, 100.6], [200, 100], [225, 100.4], [249, 101]], sag: true, enAz: 2.2, enCok: 4.6 },
];
// firkete arasındaki yamaçta iki basamaklı kavisli taş set (uyduda uzun gölgeli iki yay)
export const SETLER = [
  { p: [[65, 147], [70.5, 137.6], [78, 128.4], [87, 119.6], [97, 112.6], [105.5, 108.6]], sag: true, boy: 3.2 },
  { p: [[72.6, 163], [75.6, 153.4], [82, 144], [91, 134.6], [101, 127.2], [112, 122.6]], sag: true, boy: 3.4 },
];

// ---- kafeler ----
// Seyir Teras Kafe: u uzun kenar (doğu-kuzeydoğu), v saraya doğru (kuzey-kuzeybatı). Çatı uyduda (100–131, 135–148), arka teras (102–122, 147–157)
export const KAFE_O = [116.5, 146.4], KAFE_U = [0.952, -0.306], KAFE_V = [-0.306, -0.952];
export const kafeDunya = (u, v) => [KAFE_O[0] + u * KAFE_U[0] + v * KAFE_V[0], KAFE_O[1] + u * KAFE_U[1] + v * KAFE_V[1]];
export const kafeYerel = (x, z) => { const dx = x - KAFE_O[0], dz = z - KAFE_O[1]; return [dx * KAFE_U[0] + dz * KAFE_U[1], dx * KAFE_V[0] + dz * KAFE_V[1]]; };
export const KAFE_PAD = [[-17, 11.6], [16.4, 11.6], [16.4, -5.2], [6, -5.6], [-15.5, -6.6], [-17, -4]]; // (u, v): yapı + teras
export const KAFE_KOT = 23.6; // teras döşemesi (KOT'a göre)
// Müze Cafe: ortadan hafif kırık uzun yapı (uyduda (165–198, 88–97)); ön yüzü kuzeye (saraya) bakar
export const MUZE = { orta: [181.4, 93.4], bati: [165.4, 90.6], dogu: [197.8, 92.6], der: 7.2 };

// ---- kale sırtı (dünya): doruk çizgisi güneyden kuzeye, y: KOT'a göre doruk kotu ----
export const SIRT = [
  [350, -45, 9], [352.5, -54, 22], [356, -68, 38], [362, -90, 55], [369, -118, 74], [378, -150, 93], [386, -178, 106], [394, -205, 114], [403, -235, 121],
  [411, -262, 125], [404, -285, 121], [385, -305, 114], [356, -324, 95], [326, -345, 72], [302, -366, 48], [286, -396, 30],
];
// kale: taş duvar çizgisi, camiden sırta doğru basamaklı tırmanır. [x, z, duvar üstü kotu]
export const KALE = {
  duvar: [[317, -121, 42], [325, -135, 50], [334, -148, 60], [345, -158, 71], [357, -166, 84], [371, -168, 92]],
  ustDuvar: [[334, -148, 60], [341, -170, 70], [350, -188, 82], [366, -200, 96], [382, -205, 106]],
  kuleler: [ // [x, z, yarıçap, üst kot, yuvarlak mı]
    [299.5, -92.5, 4.1, 23.5, true], [317, -121, 4.4, 45, false], [334, -148, 5.2, 64, true], [357, -166, 3.8, 87, false], [350, -188, 3.6, 85, true],
  ],
};
// Eski Bayezıd Camii: kare yapı, yüksek kaide, taş teras ve yoldan çıkan taş yol
export const CAMI2 = { x: 277, z: -92, kot: 13.4, x0: 270.4, x1: 283.7, z0: -101, z1: -82.8 };
export const CAMI2_TERAS = [[283.7, -101], [283.7, -80.2], [295.5, -80.4], [295.8, -88.5], [290.5, -98]]; // caminin doğusundaki taş teras
export const CAMI2_YOL_GEN = 5;
export const CAMI2_YOL = [[347, -40.5], [340, -48], [330, -60], [321, -70.5], [313.5, -76.8], [304, -80.6], [295, -82.6], [288, -83.6]];
// Ahmed-i Hani Türbesi: üç kubbe, bahçe, mezarlık
export const TURBE = { x: 475.2, z: 23.3, kot: 23.1, yon: -0.411 }; // batıdaki yüksek kubbeli bölümün ortası
export const TURBE_BAHCE = [[424, 6], [430, -1.6], [452, -0.6], [483, -4.6], [499, -8.4], [505, -9], [543, -3.5], [563, -12.5], [551, 10], [535, 27], [517, 33.5], [500, 29.5], [488, 36], [470, 47], [456, 51], [446, 46], [437, 34], [431, 20]];
export const MEZARLIK = [[506, -6], [541, -1], [550, 8], [534, 25.5], [517, 31.5], [505, 27], [500, 8]];

// ---- ince arazi kutusu: kasaba ızgarasının (16 m) hücre çizgilerine hizalı ----
export const ARAZI = { i0: 529, i1: 599, j0: 418, j1: 468, bol: 8 }; // her hücre 8'e bölünür (≈2 m)

// ---- geometri yardımcıları ----
export function icindePoli(x, z, p) {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
}
// çizgiye en yakın nokta: { d, i, t, x, z, sag } (sag > 0: nokta çizgi yönünün sağında; x doğu, z güney iken yukarıdan bakışta)
export function cizgiYakin(x, z, p, kapali = false) {
  let en = { d: Infinity };
  const n = kapali ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)), qx = a[0] + ex * t, qz = a[1] + ez * t, d = Math.hypot(x - qx, z - qz);
    if (d < en.d) en = { d, i, t, x: qx, z: qz, sag: ex * (z - a[1]) - ez * (x - a[0]) };
  }
  return en;
}
// çokgene işaretli uzaklık (içeride eksi)
export const poliUzak = (x, z, p) => (icindePoli(x, z, p) ? -1 : 1) * cizgiYakin(x, z, p, true).d;
export const cizgiBoy = (p) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return s; };
// çizgiyi en çok "adim" aralıkla örnekler; p öğelerinin ek değerleri (kot…) aradeğerlenir
export function ornekle(p, adim) {
  const r = [p[0].slice()];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / adim));
    for (let k = 1; k <= n; k++) r.push(a.map((v, q) => v + ((b[q] - v) * k) / n));
  }
  return r;
}
// köşeleri yuvarlatır (Chaikin), uçlar sabit
export function yumusat(p, kez = 2) {
  let q = p;
  for (let k = 0; k < kez; k++) {
    const r = [q[0]];
    for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; if (i > 0) r.push(a.map((v, e) => v * 0.75 + b[e] * 0.25)); if (i < q.length - 2) r.push(a.map((v, e) => v * 0.25 + b[e] * 0.75)); }
    r.push(q[q.length - 1]); q = r;
  }
  return q;
}
export const yum = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// değer gürültüsü (0..1), fbm ve sırtlı gürültü: üretim betiği ile çalışma anı aynı sonucu verir
export function gur(x, z, t = 0) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const h = (p, q) => { let k = Math.imul(p | 0, 374761393) + Math.imul(q | 0, 668265263) + Math.imul(t | 0, 1274126177); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
export function fbm(x, z, t = 0, n = 4) { let s = 0, a = 0.5, T = 0; for (let k = 0; k < n; k++) { s += a * gur(x, z, t + k * 17); T += a; x = x * 2.03 + 7.1; z = z * 2.03 - 3.7; a *= 0.5; } return s / T; }
export const sirtli = (x, z, t = 0) => 1 - Math.abs(2 * gur(x, z, t) - 1);
