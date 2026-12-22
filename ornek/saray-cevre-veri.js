// İshak Paşa Sarayı çevresinin yerleşim verisi (saf: THREE yok): yerler.js bunlara göre eski parçaları atlar, park eden
// arabaları meydanın park yerlerine koyar, yamaç taşlarını bu alanların dışına saçar. Ölçüler saray-yer.js'te.
import { MEYDAN, KAYA_ADA, KAFE_PAD, KAFE_O, KAFE_V, BEYAZ_TERAS, BEYAZ_YOL, BEYAZ_GEN, CAMI2, CAMI2_YOL, CAMI2_TERAS, TURBE_BAHCE, KALE, PAYE, kafeDunya, kafeYerel, icindePoli, cizgiYakin } from './saray-yer.js';
export { MEYDAN, KAYA_ADA, kafeDunya, kafeYerel, icindePoli };
export const MEYDAN_UST = PAYE; // döşeme araziden bu kadar yukarıda

// park yerleri (uydudaki arabalar): araç merkezi ve yönü (atan2(fx, fz)); sıranın dibine dik
function sira(cizgi, ic, ara = 2.7, bas = 1.6, son = 1.6) {
  const l = [];
  for (let i = 1; i < cizgi.length; i++) {
    const [ax, az] = cizgi[i - 1], [bx, bz] = cizgi[i], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = tz * ic, nz = -tx * ic;
    for (let s = i === 1 ? bas : ara / 2; s <= L - (i === cizgi.length - 1 ? son : ara / 2); s += ara) l.push({ x: ax + tx * s + nx * 2.6, z: az + tz * s + nz * 2.6, yon: Math.atan2(-nx, -nz), dip: [ax + tx * s, az + tz * s], tx, tz });
  }
  return l;
}
export const PARK_YERLERI = [
  ...sira([[41.6, 49.6], [34.4, 57], [30.6, 67], [29.6, 79]], 1),  // sarayın güneydoğu köşesinden aşağı sıra
  ...sira([[53.4, 46.6], [60.5, 52.4], [68.6, 58.6], [77, 63.6]], -1), // kaya adasının güneybatı kenarı
  ...sira([[134, 138.6], [152, 138.6]], -1),                           // Seyir Teras Kafe'nin otoparkı
];
// yerler.js'te atlanan eski parçalar: seyir noktası, meydan ve Müze Cafe otoparkı, bilet gişesi, Müze Cafe'nin eski küçük kafesi;
// saray-kale.js'in çizdikleri: kale, Urartu mezarı, Eski Bayezıd Camii, Ahmed-i Hani Türbesi, çay bahçesi, piknik yerleri, hediyelik
export const YERLER_ATLA = new Set(['n4990212821', 'n8331010789', 'w1552243786', 'n14122206749', 'n14109780701', 'n1502162942', 'n12862758801', 'w304043708', 'w361317175', 'n14109840701', 'n14109840801', 'n1502165052', 'n14109840901']);
export const KAFE_TERAS = KAFE_PAD.map(([u, v]) => kafeDunya(u, v));
export const CEVRE_HARIC = [MEYDAN, KAFE_TERAS, BEYAZ_TERAS]; // yamaç taşları ve kayalar bu alanlara saçılmaz
// yol ağacı, kaya ve ot öbeği dikilmeyecek yer mi (döşeme, çakıl yol, taş yol, kale duvarı, türbe bahçesi): sahne.js sorar
const BOS_P = [...CEVRE_HARIC, CAMI2_TERAS, TURBE_BAHCE, [[CAMI2.x0 - 1, CAMI2.z0 - 1], [CAMI2.x1 + 1, CAMI2.z0 - 1], [CAMI2.x1 + 1, CAMI2.z1 + 1], [CAMI2.x0 - 1, CAMI2.z1 + 1]]], BOS_C = [...Object.values(BEYAZ_YOL).map((p) => [p, BEYAZ_GEN / 2 + 1.6]), [CAMI2_YOL, 4], [KALE.duvar, 3], [KALE.ustDuvar, 3]];
export const cevreBos = (x, z) => x > 15 && x < 570 && z > -230 && z < 225 && (Math.hypot(x - KAFE_O[0], z - KAFE_O[1]) < 32 || BOS_P.some((p) => icindePoli(x, z, p)) || BOS_C.some(([p, r]) => cizgiYakin(x, z, p).d < r));
export const SARAY_CEVRE = { x: 92, z: 92, yaricap: 120, kafe: (() => { const [x, z] = kafeDunya(-9, 6.6); return { x, z, yon: Math.atan2(KAFE_V[0], KAFE_V[1]) }; })() };
