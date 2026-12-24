// Taşlıçay'ın harita ayarı (araclar/ilce-*.mjs okur; alanların anlamı araclar/ilce/merkez.mjs içinde)
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'taslicay', ad: 'Taşlıçay',
  lat0: 39.633, lon0: 43.377, mlat: 111028, mlon: 85850, // 39,633° enlemde 1° = metre (WGS84)
  yakin: { x0: -2600, x1: 3400, z0: -3000, z1: 2600, adim: 16 }, // kasaba, Murat Nehri'nin kıyısı, Yassıkaya ve Yukarı Taşlıçay köyleri
  uzak: { x0: -36000, x1: 36000, z0: -34000, z1: 34000, adim: 200 }, // batıda Ağrı, doğuda Diyadin, kuzeyde Balık Gölü
  dem: ['C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', 'ciktilar/onbellek/merkez/dem/N39E042_30.tif'],
  ortu: 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif',
  msBina: ['C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111130.csv.gz', 'ciktilar/onbellek/taslicay/ms/tr-122111123.csv.gz'],
  osm: 'ciktilar/onbellek/taslicay/sehir.json',
  // eğiklik ve gölge videoda katı sayılan altı binadan (5–6 kat: dam, tabandan 3–4 m kuzeybatıda); hazır Microsoft tabanları bu uydunun dam çizgisiyle aynı
  egiklik: { aci: 132, k: 0.27 }, golge: 0.95, tabanKay: { ms: [0.6, 0.5], osm: [0, 0] },
  carsiCadde: ['Mareşal Fevzi Çakmak Caddesi'],
  carsi: { ad: 'Taşlıçay çarşısı', kutu: [-500, -700, 200, 150] },
  carsiKat: 1,
  koy: { sinir: 'Taşlıçay', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/taslicay/' + f) },
  // OSM yolları burada uyduya göre kayık (ölçüm: yola taşan bina sayısını en aza indiren kayma; alanı ve anlamı ilce-ortak.mjs yolKaydir)
  yolKay: [
    { x: -100, z: -250, r: 1000, d: [-4, -6] }, { x: 2599, z: -1680, r: 500, d: [-4, -2] },
    { x: -6087, z: 9502, r: 600, d: [-2, -6] }, { x: -3864, z: 9796, r: 700, d: [-2, -6] }, { x: -7677, z: 4551, r: 600, d: [-4, -6] }, { x: -5887, z: 5121, r: 600, d: [0, -4] },
    { x: -5861, z: -1048, r: 700, d: [-6, -4] }, { x: 5613, z: 1662, r: 600, d: [-4, -6] }, { x: 3063, z: -4138, r: 500, d: [-6, 0] }, { x: 3950, z: -6661, r: 500, d: [-6, -4] },
    { x: 12934, z: -4263, r: 600, d: [0, -4] }, { x: -2576, z: -6438, r: 500, d: [-4, 0] }, { x: 1187, z: 8065, r: 500, d: [-4, -4] },
  ],
  yolKaro: { tur: ['ana', 'ara', 'toprak/stabilize'], kutu: [-10500, -22400, 17600, 21000] }, // araclar/ilce-yolduz.mjs: yamaçtaki asfalt ve stabilize yolun tablası düzlensin diye karosuz yol boyuna da 20 m karo açar; kutu: ilçenin köyleri (dışarısı komşu ilçenin)
  cadde: [], // ana cadde OSM'de ara yol sınıfında; refüjlü kısmını oyun açılırken ornek/ilce-cadde.js ayırır (cadde/*.json, bol: 1). Buraya yazılırsa yollar bölünür, mahallelerde ölçülen yol numaraları kayar
  nehir: [{ ad: 'Murat Nehri', su: 26, yatak: 64 }],
  yerDuzelt: {},
  baslangic: { x: 7.8, z: -108.1, yon: 0.706 }, // çarşıda, ana caddenin güneydoğuya giden şeridi
};
