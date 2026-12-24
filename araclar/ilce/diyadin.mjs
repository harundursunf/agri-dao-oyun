// Diyadin'in harita ayarı (araclar/ilce-*.mjs okur; alanların anlamı araclar/ilce/merkez.mjs içinde)
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'diyadin', ad: 'Diyadin',
  lat0: 39.54, lon0: 43.672, mlat: 111026, mlon: 85964, // 39,54° enlemde 1° = metre (WGS84)
  yakin: { x0: -2700, x1: 2740, z0: -3100, z1: 3140, adim: 16 }, // kasaba, Murat Nehri'nin yarı, kuzeybatıda hastane ve 14 Nisan
  uzak: { x0: -36000, x1: 36000, z0: -30000, z1: 38600, adim: 200 }, // ilçe güneyde Tendürek ve Aladağlar'a kadar uzanır
  dem: ['C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', 'C:/agrioyun/araclar/onbellek/dem/glo30-opentopo/Copernicus_DSM_10_N39_00_E044_00_DEM.tif'],
  ortu: 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif',
  msBina: ['C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111130.csv.gz', 'ciktilar/onbellek/taslicay/ms/tr-122111123.csv.gz', 'ciktilar/onbellek/diyadin/ms/tr-122111132.csv.gz'],
  osm: 'ciktilar/onbellek/diyadin/sehir.json',
  // eğiklik üç minareden ölçüldü (taban, tepe ve gölge ayrı görünüyor): dam doğu-kuzeydoğuya, yüksekliğin 0,27 katı kaymış; gölge kuzeybatıya, 0,365 katı.
  // Koyu şerit burada kuzeyde değil batı-kuzeybatıda (kat başına 1,55 m): katı araclar/diyadin-kat.py okur, golge değeri yalnız ilk kurulumun kaba tahminidir
  egiklik: { aci: 255.6, k: 0.27 }, golge: 0.5, tabanKay: { ms: [-0.9, 0.2], osm: [0, 0] },
  carsiCadde: [],
  carsi: { ad: 'Diyadin çarşısı', kutu: [-300, -300, 400, 300] },
  carsiKat: 1,
  koy: { sinir: 'Diyadin', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/diyadin/' + f) },
  yolKay: [ // haritadaki köy yolları uyduya göre kayık (ölçüm: araclar/diyadin-yolkay.mjs, yolun içine düşen ev sayısı)
    { x: 3014, z: -9891, r: 600, d: [-4, -2] }, { x: -10641, z: 20365, r: 600, d: [4, -8] }, { x: 705, z: 7911, r: 600, d: [0, -2] }, { x: -15320, z: 8462, r: 600, d: [0, 6] },
    { x: -4426, z: 6086, r: 600, d: [-2, -4] }, { x: -10481, z: -1384, r: 600, d: [-4, -6] }, { x: 2480, z: 5252, r: 600, d: [0, -4] }, { x: -7546, z: 13573, r: 600, d: [4, 0] },
    { x: -7772, z: -2784, r: 600, d: [-2, -2] }, { x: -21121, z: 6585, r: 600, d: [-4, -4] }, { x: -14657, z: 9819, r: 600, d: [4, 4] }, { x: -5058, z: -6105, r: 600, d: [4, 8] },
    { x: 4550, z: -5135, r: 600, d: [-2, -2] }, { x: -8957, z: 18671, r: 600, d: [4, 4] }, { x: -4412, z: -959, r: 600, d: [0, 2] }, { x: -179, z: 10405, r: 600, d: [2, 2] }, { x: 7810, z: 26641, r: 600, d: [-4, 0] },
  ],
  cadde: [],
  nehir: [{ ad: 'Murat Nehri', su: 14, yatak: 40 }], // genişlik uydudan ölçülecek
  yerDuzelt: {},
  baslangic: { x: -74.9, z: 24, yon: -3.066 }, // ana caddenin sağ şeridi, çarşının başı; önü 90 m açık (çarşı ajanının ölçümü)
};
