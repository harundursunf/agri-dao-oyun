// Patnos'un harita ayarı (araclar/ilce-*.mjs okur; alanların anlamı araclar/ilce/merkez.mjs içinde)
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'patnos', ad: 'Patnos',
  lat0: 39.234, lon0: 42.861, mlat: 111020, mlon: 86340, // 39,234° enlemde 1° = metre (WGS84)
  yakin: { x0: -3800, x1: 3800, z0: -2900, z1: 4300, adim: 16 }, // kasaba dağınık: 16 bin taban; batıda sanayi ve otogar, güneyde Van yolu boyunca evler
  uzak: { x0: -32000, x1: 40000, z0: -30000, z1: 43000, adim: 200 }, // ilçe sınırı −22,8…30,7 × −20,7…33,8 km; çevresinde ~9 km pay
  // ilçe 39. enlemin güneyine taşar (38,930): N39 ile N38 paftaları birlikte
  dem: ['ciktilar/onbellek/merkez/dem/N39E042_30.tif', 'C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', 'ciktilar/onbellek/patnos/dem/Copernicus_DSM_COG_10_N38_00_E042_00_DEM.tif', 'ciktilar/onbellek/patnos/dem/Copernicus_DSM_COG_10_N38_00_E043_00_DEM.tif'],
  ortu: 'ciktilar/onbellek/patnos/ortu/patnos-ortu.tif', // araclar/patnos-ortu.mjs: N39E042 ile N36E042 WorldCover paftalarının birleşimi
  // dördü birlikte ilçenin tamamını örter (ilçeye düşen taban: 7, 15.330, 206, 28.503)
  msBina: ['C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'ciktilar/onbellek/taslicay/ms/tr-122111123.csv.gz', 'ciktilar/onbellek/merkez/ms/tr-122111120.csv.gz', 'ciktilar/onbellek/hamur/ms/tr-122111122.csv.gz'],
  osm: 'ciktilar/onbellek/patnos/sehir.json',
  // Esri 2025-04-26: dam, tabandan metre yükseklik başına 0,14 m batıya, 0,36 m güneye kaymış; damın kuzeyindeki koyu boy yüksekliğin 0,83 katı (cephe 0,36 + gölge 0,47).
  // Dayanak: 15 m'lik binanın gölgesi (güneş 62°) ve 7107 binada gölge boyu ile Bing/Esri dam kayması birlikte (patnos-damson.py). Kasabanın batı ucu (x < -2050) 2023 karesi, aynı değer kullanılıyor.
  egiklik: { aci: 21.3, k: 0.386 }, golge: 0.83, tabanKay: { ms: [3.9, 2.5], osm: [3.9, 2.5] }, // hazır taban Bing karesindeki dam: yatması (1,1; −0,6) geri alınır, Bing zemini Esri zeminine taşınır (2,75; 3,2)
  carsiCadde: [],
  carsi: { ad: 'Patnos çarşısı', kutu: [-500, -330, 250, 530] }, // uydudan ve videolardan: çarşı caddesi ile saat kulesine inen yol
  carsiKat: 1,
  koy: { sinir: 'Patnos', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/patnos/' + f) },
  yolKay: [],
  cadde: [],
  nehir: [{ ad: 'Badişan Çayı', su: 15, yatak: 36 }, { ad: 'Gevi Çayı', su: 7, yatak: 18 }], // genişlikler Esri 2025-04-26 karesinden (Badişan taşkın düzlüğünde kollara ayrılıyor, ana kol 13–18 m)
  yerDuzelt: {},
  baslangic: { x: -57.3, z: -90.3, yon: -2.045 }, // çarşı caddesinin batıya giden kolu, büyük caminin yanı
};
