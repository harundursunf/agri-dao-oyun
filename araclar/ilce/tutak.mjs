// Tutak'ın harita ayarı (araclar/ilce-*.mjs okur; alanların anlamı araclar/ilce/merkez.mjs içinde)
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'tutak', ad: 'Tutak',
  lat0: 39.539, lon0: 42.773, mlat: 111026, mlon: 85965, // 39,539° enlemde 1° = metre (WGS84)
  yakin: { x0: -2400, x1: 2400, z0: -2096, z1: 2000, adim: 16 }, // kasaba, iki dere vadisi, D965'in Hamur ve Patnos yönleri
  uzak: { x0: -38000, x1: 26000, z0: -26000, z1: 36000, adim: 200 }, // ilçe sınırı −30,4…15,6 × −16,8…26,2 km; çevresinde 8–10 km pay
  dem: ['ciktilar/onbellek/merkez/dem/N39E042_30.tif', 'C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif'],
  ortu: 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif',
  msBina: ['C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'ciktilar/onbellek/taslicay/ms/tr-122111123.csv.gz', 'ciktilar/onbellek/merkez/ms/tr-122111120.csv.gz', 'ciktilar/onbellek/hamur/ms/tr-122111122.csv.gz'],
  osm: 'ciktilar/onbellek/tutak/sehir.json',
  // dam yalnız güneye kaymış: üç katlı yapının (−970,−90) kuzey duvarı 4,6 m, direk gövdesi 4,4 m görünüyor, batı-doğu kayması 0. Gölge tepesi (−0,39; −0,51) × yükseklik; dam kenarından kuzeye koyu boy 0,97 × yükseklik (kat başına 3,0 m)
  egiklik: { aci: 0, k: 0.46 }, golge: 0.97, tabanKay: { ms: [0, -1.6], osm: [0, 0] },
  carsiCadde: ['Tutak çarşısı'],
  carsi: { ad: 'Tutak çarşısı', kutu: [-500, -400, 150, 180] },
  carsiKat: 1,
  koy: { sinir: 'Tutak', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/tutak/' + f) },
  // araclar/tutak-yolkay.mjs ölçtü (2026-12-24): yalnız kayması 2,8 m ve üstü, kazancı belirgin köyler. Kasabanın kayması tutak-osm.mjs'te
  yolKay: [
    { x: 3809, z: -9333, r: 600, d: [4, 0] }, { x: 9263, z: -5886, r: 600, d: [2, -4] }, { x: -144, z: 9304, r: 600, d: [-2, 4] }, { x: -5369, z: -8182, r: 600, d: [2, -2] }, // Ekincek, Otluca, Oğlaksuyu, Güneşgören
    { x: -11388, z: 2276, r: 600, d: [4, 0] }, { x: -799, z: 4703, r: 600, d: [4, 0] }, { x: 6533, z: 8114, r: 600, d: [4, 0] }, { x: -20232, z: -9492, r: 600, d: [4, -2] }, // Çelebaşı, Daldalık, Aşağı Karahalit, Dikme
    { x: -13009, z: 174, r: 600, d: [4, -2] }, { x: -17054, z: 5350, r: 600, d: [2, -4] }, { x: -3969, z: -6108, r: 600, d: [6, -2] }, { x: -21301, z: 18556, r: 600, d: [2, 2] }, // Dönertaş, Soğukpınar, Akyele, Kesik
    { x: 9703, z: 2069, r: 600, d: [0, -6] }, { x: 6551, z: -2786, r: 600, d: [4, -2] }, // Sorguçlu, Yukarı Köşk
  ],
  // zemini dükkân olan ana cadde: haritada adı yok, gerçek adı bilinmiyor; 'Tutak çarşısı' ad değil, tarif. Yeri uydudan: köprü başı → meydan → kuzeybatı → batı çıkışı
  cadde: [{ ad: 'Tutak çarşısı', tol: 7, p: [27.5, 128, 22.6, 107.9, 9.1, 60.1, -10.5, -34.8, -13.3, -54.5, -20.9, -63.7, -55.7, -86.1, -146.1, -135.3, -212.9, -168.1, -260.6, -207.2, -312.1, -249.4, -336.2, -269.3, -400.5, -291.7, -432.4, -301.7, -444.2, -288.8, -459.9, -248.5, -476.4, -212.5, -492.1, -201.9, -530.5, -203.4, -640, -201] }],
  nehir: [{ ad: 'Murat Nehri', su: 62, yatak: 98 }], // uydudan 200 m'de bir ölçüldü: su 51–101 m, adacıklı yerler dahil,
  yerDuzelt: {},
  baslangic: { x: -58.6, z: -90.3, yon: -2.081 }, // çarşı caddesinin sağ şeridi, kuzeybatıya bakar
};
