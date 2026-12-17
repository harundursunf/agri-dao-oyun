// İshak Paşa Sarayı çevresinin yerleşim verisi (saf: THREE yok). saray-cevre.js çizer; yerler.js bunlara göre eski parçaları
// atlar, park eden arabaları meydanın park yerlerine koyar, yamaç taşlarını bu alanların dışına saçar.
// Ölçüler Esri World Imagery (z18, 2026-12-17) uydu görüntüsünden 5 m'lik ızgarayla ve kullanıcının fotoğraflarından:
//   - doğu meydanı: taçkapının önünden güneybatıdaki kavşağa kadar döşeli alan; ortasında 55 × 40 m doğal kaya adası,
//     çevresinde servis döngüsü (kuzey ve batı) ve kaleye çıkan yol (güney); güneyde yamacı tutan istinat duvarı
//   - Seyir Teras Kafe: (110, 149) çevresinde, saraya bakan 31 × 17 m koyu kayrak döşemeli teras (uyduda koyu alan,
//     batı köşesinde kırmızı çatılı küçük yapı); güneyinden kafeye ve Müze Cafe'ye çıkan servis yolu geçer
// Koordinat: x doğu, z güney (m), köken saray (OSM düğümü). Çokgenler [[x, z], ...].

export const MEYDAN_UST = 0.4; // döşeme araziden bu kadar yukarıda (servis/sokak yollarıyla aynı kot)

// doğu meydanı (saray dış halkasının 0,8 m dışından başlar; yollar üstünden geçer, döşeme yolun üstünde kalır)
export const MEYDAN = [
  [66.4, -0.2], [68, 6], [79, 15.5], [98, 27.5], [115, 40], [124, 47], [126.5, 54], [119.5, 66.5], [100, 73.5], [78, 82.5],
  [70, 86], [62, 86], [55, 88], [40, 97], [30, 94], [24, 86], [26, 76], [33, 66], [40, 56], [46.7, 47.2], [55.9, 27.4], [57.9, 22.4],
];
// kaya adası: döngü yolundan 3,5 m, kale yolundan 4,5 m içeride
export const KAYA_ADA = [
  [62.4, 26.5], [66.6, 24.3], [70, 24.5], [93.5, 36.2], [104.5, 42.8], [112.5, 51], [101.8, 56.2], [94, 61], [87, 62.6],
  [75.5, 63.5], [63, 65], [58.5, 56], [57.2, 53.5], [55.4, 43], [61.3, 29.3],
];

// Seyir Teras Kafe yerel çerçevesi: u uzun eksen (doğu-kuzeydoğu), v saraya doğru (kuzey-kuzeybatı)
const KO = [110, 149], KU = [0.974, -0.225], KV = [-0.225, -0.974];
export const kafeDunya = (u, v) => [KO[0] + u * KU[0] + v * KV[0], KO[1] + u * KU[1] + v * KV[1]];
export const kafeYerel = (x, z) => { const dx = x - KO[0], dz = z - KO[1]; return [dx * KU[0] + dz * KU[1], dx * KV[0] + dz * KV[1]]; };
const TERAS_Y = [[-16.5, 3.6], [-8.5, 9.4], [14, 9.4], [15.8, -5.6], [-13.8, -8.1]]; // uydudaki koyu alanın köşeleri
const BINA_Y = [[2.2, -6.75], [15.75, -5.62], [15.6, -1.2], [2.2, -1.2]];          // terasın arka doğu köşesindeki köşk
const BUFE_Y = [[-15.6, -1.6], [-10.2, -1.6], [-10.2, 3.8], [-15.2, 3.8]];        // batı köşedeki kırmızı çatılı büfe
export const KAFE = {
  O: KO, u: KU, v: KV, yon: Math.atan2(KV[0], KV[1]), // yon: saraya bakış (atan2(dx, dz))
  teras: TERAS_Y, bina: BINA_Y, bufe: BUFE_Y,
  terasDunya: TERAS_Y.map(([u, v]) => kafeDunya(u, v)),
  binaDunya: BINA_Y.map(([u, v]) => kafeDunya(u, v)),
  bufeDunya: BUFE_Y.map(([u, v]) => kafeDunya(u, v)),
};

export function icindePoli(x, z, p) {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
}

// park yerleri: araç merkezi ve yönü (atan2(fx, fz)); sıranın dibine (duvara/yola) dik
function sira(cizgi, ic, ara = 2.6, bas = 2.2, son = 2.2) {
  const l = [];
  for (let i = 1; i < cizgi.length; i++) {
    const [ax, az] = cizgi[i - 1], [bx, bz] = cizgi[i], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    const nx = tz * ic, nz = -tx * ic; // sıradan araç merkezine
    for (let s = i === 1 ? bas : ara / 2; s <= L - (i === cizgi.length - 1 ? son : ara / 2); s += ara)
      l.push({ x: ax + tx * s + nx * 2.6, z: az + tz * s + nz * 2.6, yon: Math.atan2(-nx, -nz), dip: [ax + tx * s, az + tz * s], tx, tz });
  }
  return l;
}
// güneydeki istinat duvarı boyunca (dip duvarda), taş yolun iki yanında (dip yol ekseninden 9,5 m: önü yol kenarından 0,5 m)
export const PARK_YERLERI = [
  ...sira([[78.6, 82.2], [100, 73.4], [118.4, 66.8]], 1),
  ...sira([[47.5, 65.3], [26.5, 80.3]], 1, 2.6, 1.6, 1.6),
  ...sira([[58.5, 80.7], [37.5, 95.7]], -1, 2.6, 3.0, 2.0),
];

// yerler.js'te atlanan eski parçalar: seyir noktası (kafe terası onun yerini alır), meydan otoparkı (park yerleri yukarıda),
// bilet gişesi (döngü yolunun üstüne düşüyordu), Müze Cafe'nin şemsiyeli küçük kafesi (yapı saray-cevre.js'te)
export const YERLER_ATLA = new Set(['n4990212821', 'n8331010789', 'n14122206749', 'n14109780701']);
// Müze Cafe'nin üst otoparkı (OSM w1552243786): içinden geçen yola duvar örülmez
export const UST_OTOPARK = [[149, 79], [149, 95], [164, 98], [165, 85], [184, 87], [200, 85], [204, 99], [250, 104], [249, 87], [239, 76], [221, 68], [203, 65], [179, 68], [167, 73]];
// yamaç taşları ve kayalar bu alanlara saçılmaz
export const CEVRE_HARIC = [MEYDAN, KAFE.terasDunya];

export const SARAY_CEVRE = { x: 92, z: 92, yaricap: 120, kafe: (() => { const [x, z] = kafeDunya(-2, 4); return { x, z, yon: KAFE.yon }; })() };
