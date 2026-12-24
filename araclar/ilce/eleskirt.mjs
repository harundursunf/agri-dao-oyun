// Eleşkirt'in harita ayarı (araclar/ilce-*.mjs okur; alanların anlamı araclar/ilce/merkez.mjs içinde)
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'eleskirt', ad: 'Eleşkirt',
  lat0: 39.8, lon0: 42.675, mlat: 111031, mlon: 85642, // 39,80° enlemde 1° = metre (WGS84)
  yakin: { x0: -2800, x1: 3300, z0: -2500, z1: 2100, adim: 16 }, // kasaba ve kuzeydoğusunda ona bitişen Yığıntaş köyü
  uzak: { x0: -42000, x1: 34000, z0: -30000, z1: 26000, adim: 200 }, // ilçe batıda Horasan sınırına, doğuda Ağrı ovasına uzanır
  dem: ['ciktilar/onbellek/merkez/dem/N39E042_30.tif', 'C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', 'ciktilar/onbellek/merkez/dem/N40_E042_90.tif', 'ciktilar/onbellek/merkez/dem/N40_E043_90.tif'],
  ortu: 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif',
  msBina: ['ciktilar/onbellek/eleskirt/ms/tr-122111120-dam.csv.gz' /* kasabada doğu duvarı kesilmiş: araclar/eleskirt-dam.py */, 'C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'ciktilar/onbellek/eleskirt/ms/tr-122111102.csv.gz', 'ciktilar/onbellek/merkez/ms/tr-122111103.csv.gz'],
  osm: 'ciktilar/onbellek/eleskirt/sehir.json',
  // büyük caminin iki minaresinden (görünen boy 20,3 m batı, 1 m kuzey; gölge 17,2 m batı, 32,2 m kuzey) ve apartman pencere sıralarından (kat başına 1,4 m): dam batıya, yüksekliğin 0,46 katı kaymış.
  // Koyu şerit kuzeyde, yüksekliğin 0,71 katı (kat başına 2,1 m)
  egiklik: { aci: 92.8, k: 0.46 }, golge: 0.71, tabanKay: { ms: [0, 0], osm: [0, 0] },
  carsiCadde: ['Yunus Emre Caddesi'],
  carsi: { ad: 'Eleşkirt çarşısı', kutu: [-150, -50, 400, 500] },
  carsiKat: 1,
  koy: { sinir: 'Eleşkirt', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/eleskirt/' + f) },
  yolKay: [ // haritadaki yollar uyduya göre kayık (ölçüm: araclar/eleskirt-yolkay.mjs, yolun içine düşen bina sayısı)
    { x: 5455, z: 5224, r: 600, d: [4, -8] }, { x: 350, z: 100, r: 420, d: [2, -6] }, { x: 4921, z: -1517, r: 600, d: [4, -8] }, { x: 7587, z: 1585, r: 600, d: [4, -8] }, { x: 1350, z: 100, r: 420, d: [4, -6] },
    { x: 850, z: 600, r: 420, d: [4, -8] }, { x: 850, z: 100, r: 420, d: [4, -6] }, { x: 350, z: 600, r: 420, d: [0, -6] }, { x: 1350, z: 600, r: 420, d: [4, -6] }, { x: 6843, z: -4773, r: 600, d: [4, -6] },
    { x: -650, z: 100, r: 420, d: [2, -6] }, { x: 1850, z: 100, r: 420, d: [4, -4] }, { x: 6117, z: 1315, r: 600, d: [4, -8] }, { x: -8053, z: 5229, r: 600, d: [4, -6] }, { x: -9946, z: 8080, r: 600, d: [4, -6] },
    { x: -4078, z: 6853, r: 600, d: [6, -4] }, { x: -20314, z: -7100, r: 600, d: [2, 2] }, { x: -12939, z: 7264, r: 600, d: [4, -2] }, { x: -24, z: 5894, r: 600, d: [0, -6] }, { x: -2899, z: 3437, r: 600, d: [2, -4] },
    { x: -7382, z: -9397, r: 600, d: [2, 2] }, { x: -5715, z: 6752, r: 600, d: [-2, -8] }, { x: -9811, z: -3876, r: 600, d: [8, 2] }, { x: -6825, z: -5253, r: 600, d: [2, 4] }, { x: 1850, z: 600, r: 420, d: [0, -4] },
    { x: -7011, z: 7655, r: 600, d: [2, -4] }, { x: 1972, z: 6839, r: 600, d: [4, -4] }, { x: -650, z: -1400, r: 420, d: [4, -2] }, { x: -650, z: -900, r: 420, d: [2, -4] }, { x: -8584, z: 9211, r: 600, d: [4, -2] },
    { x: 19438, z: 6671, r: 600, d: [2, 0] }, { x: -8968, z: 413, r: 600, d: [0, -4] }, { x: 4251, z: -8581, r: 600, d: [0, 2] }, { x: 17296, z: -10740, r: 600, d: [-6, -8] },
  ],
  cadde: [],
  nehir: [{ ad: 'Şeryen Çayı', su: 6, yatak: 34 }, { ad: 'Eleşkirt Deresi', su: 7, yatak: 46 }], // uydudan: çakıllı geniş yatakta ince su
  yerDuzelt: { w722489367: [1295, 306] }, // OSM alanının ortası caminin dışına düşüyor (oyun oraya ikinci cami koyuyordu)
  binaDuzelt: { 'm-1085_158': null, 'm-975_-257': null }, // batıda, parça açılmayan çitli alanda: haritadaki toprak yolun üstüne düşüyorlar
  baslangic: { x: 94.9, z: 166.5, yon: -1.759 }, // çarşı caddesi, batıya bakar
};
