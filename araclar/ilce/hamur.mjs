// Hamur'un harita ayarı (araclar/ilce-*.mjs okur; alanların anlamı araclar/ilce/merkez.mjs içinde)
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'hamur', ad: 'Hamur',
  lat0: 39.609, lon0: 42.988, mlat: 111027, mlon: 85879, // 39,609° enlemde 1° = metre (WGS84)
  yakin: { x0: -2600, x1: 2600, z0: -2200, z1: 2200, adim: 16 }, // kasaba, Ağrı ve Tutak yolu kavşakları
  uzak: { x0: -26000, x1: 40000, z0: -26000, z1: 44000, adim: 200 }, // ilçe kuzeyde Ağrı ovasına, güneyde 35 km öteye uzanır
  dem: ['ciktilar/onbellek/merkez/dem/N39E042_30.tif', 'C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif'],
  ortu: 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif',
  msBina: ['C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'ciktilar/onbellek/taslicay/ms/tr-122111123.csv.gz'], // 122111120 ve 122111122'de ilçeye düşen bina yok (sayıldı)
  osm: 'ciktilar/onbellek/hamur/sehir.json',
  // okulun görünen kuzey ve doğu duvarından ölçüldü (üç katta dam 4,0 m batı, 5,5 m güney): Ağrı Merkez'in uydusuyla aynı çekim, onun değerleri geçerli
  egiklik: { aci: 37, k: 0.62 }, golge: 1.08, tabanKay: { ms: [3, -2], osm: [0, 0] }, // tabanKay: yola taşan örnek 694 → 424
  carsiCadde: [],
  carsi: { ad: 'Hamur çarşısı', kutu: [-300, -350, 450, 350] },
  carsiKat: 1,
  koy: { sinir: 'Hamur', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/hamur/' + f) },
  // araclar/hamur-yolkay.mjs ölçtü (2026-12-24): yalnız kayması 4 m ve üstü, kazancı 11 örnekten çok olan köyler
  yolKay: [
    { x: 4433, z: -3038, r: 600, d: [-6, 4] }, { x: 6522, z: -706, r: 600, d: [-10, 4] }, { x: 738, z: -3530, r: 600, d: [-4, 2] }, // Adımova, Aşağı Karabal, Yoğunhisar
    { x: -5618, z: 15771, r: 600, d: [4, -2] }, { x: 5387, z: 7381, r: 600, d: [-6, -12] }, { x: 13238, z: 6017, r: 600, d: [-4, 2] }, // Baldere, Yapılı, Alakoyun
    { x: -1467, z: 14353, r: 600, d: [4, -4] }, { x: 14422, z: 12088, r: 600, d: [-4, -2] }, { x: 5943, z: -2077, r: 600, d: [-4, 0] }, // Aşağıderedibi, Kandildağı, Kaynaklı
  ],
  cadde: [],
  nehir: [{ ad: 'Murat Nehri', su: 42, yatak: 84 }, { ad: 'Mandalık Çayı', su: 7, yatak: 34 }], // genişlikler uydudan (genel.jpg)
  yerDuzelt: {},
  baslangic: { x: 65.3, z: -86.5, yon: -0.957 }, // çarşı, ana caddenin sağ şeridi, güneybatıya bakar
};
