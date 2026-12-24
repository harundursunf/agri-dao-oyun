// Patnos'un oyuna bağlama kaydı: araclar/patnos-bagla.mjs bunu ornek/ilce.js, giris.js ve isik-havuzu.js'e aktarır. Denetim: patnos-yer-dene.mjs, patnos-hepsi-dene.mjs
// Kapı: Patnos – Tutak yolunun (D965) gerçek ilçe sınırını kestiği yer; iki haritada ayrı ayrı hesaplandı. Varış: sınırdan 600 m içeride, ilçeye giren kolun üstünde.
export const KAYIT = {
  ad: 'Patnos', veri: 'veri/patnos/', merkez: [-60, -60],
  kapilar: [{ hedef: 'tutak', x: -8393, z: -8435, yon: -1, varis: { x: -8028.0, z: -7960.6, yon: 0.669 } }],
  yer: {
    hedef: { x: -57.3, z: -90.3, ad: 'Patnos çarşısı' }, // iş yokken üstteki hedef
    sinir: { x0: -31500, x1: 39500, z0: -29500, z1: 42500 },
    galeri: { x: -1816.0, z: -664.1, yon: 2.823 }, taksiDuragi: { x: -352.5, z: -228.7, yon: 2.659 }, akaryakit: { x: -2000.9, z: -776.4, yon: -0.368 },
    cay: { x: -4.0, z: -48.8, yon: 2.664 }, simit: { x: -202.8, z: -153.2, yon: 2.656 }, bakkal: { x: 115.7, z: 118.7, yon: -0.599 },
    carsi: { x: -57.3, z: -90.3, ad: 'Patnos çarşısı' }, hal: { x: -2491.7, z: -921.0, yon: 2.752 }, kurtarma: { x: 907.3, z: 61.3, yon: 3.054 },
    kavsaklar: [], // batıdaki ışıklı kavşağı patnos-giris.js çiziyor
    minibus: [{ id: 'patnos-minibus', x: 26.5, z: -34.2 }], // köy minibüsü durağı: yeri oyun için seçildi, gerçeği bilinmiyor
    duraklar: [
      { ad: 'Otogar Durağı', x: -2206.4, z: -844.0, yon: -0.368 }, { ad: 'Batı Durağı', x: -1299.5, z: -561.0, yon: -0.262 }, { ad: 'Göbek Durağı', x: -570.5, z: -331.2, yon: 2.659 },
      { ad: 'Çarşı Durağı', x: -161.3, z: -151.1, yon: -0.497 }, { ad: 'Kule Durağı', x: 84.9, z: 252.6, yon: 1.070 },
    ],
    hat: [-2345.4,-623.5,-2350.3,-623.5,-2362.9,-613.8,-2369.6,-600.1,-2375.6,-586.8,-2389.5,-572.9,-2587.2,-782.9,-2763.7,-994.7,-2759.5,-999.9,-2754.9,-1004.2,-2739.5,-1016.3,-2733.7,-1020.2,-2714.8,-1026.5,-2696,-1029.6,-2679.1,-1028.8,-2661.6,-1024.8,-2643.8,-1018,-2633.9,-1013.2,-2613.9,-1002.6,-2510.3,-945.9,-2483.1,-932.6,-2464.4,-924.9,-2301.8,-860,-2145,-799.1,-2043.7,-760.3,-1989.9,-740.9,-1914.3,-714.5,-1799.5,-675.7,-1761,-663.6,-1713.7,-649.4,-1675.2,-638.2,-1655.8,-633,-1345.8,-554,-1230.2,-521.4,-1172,-506.6,-1094.7,-485.8,-1005.9,-463.3,-851.6,-422.7,-809.4,-410.9,-758.3,-395.8,-730.1,-388.2,-702,-381.6,-688.4,-380.4,-685.3,-377.2,-681.7,-374.7,-677.6,-373.3,-673.3,-373,-669.4,-373.6,-643,-364.8,-625.5,-358.5,-601.1,-348.8,-583.7,-343.9,-567.6,-335.5,-557.5,-331.1,-532.5,-320.7,-517.6,-315.5,-503.5,-310,-472.4,-292.3,-448.9,-281.6,-419,-266.6,-349.9,-233.6,-332.2,-224.3,-307.9,-213.1,-255.3,-186.3,-228.3,-173,-211.8,-163.7,-176.5,-145.1,-110.5,-109.3,-36.7,-71.4,0.3,-52.7,13.7,-46.5,23.4,-41.8,50.5,-29.1,77.7,-16.4,104.9,-3.7,116,1.5,127.8,7,146.7,13.9,160.9,19.1,168.6,21.6,176.1,24.1,180.6,25.6,184.1,26.7,198.9,21.5,196.9,29.7,193.8,44.2,189.8,59.9,186.5,73.1,177.9,97.6,176.7,101.1,170,114.5,158.6,137,156.3,141.6,144.6,163.3,142.3,167.6,127,193.5,111.3,219,103.4,231.7,98.1,241.2,91.1,253.7,88.8,257.9,81.7,271.2,73.4,283.7,71.4,286.5,56,308.2,52.2,313.9,39.4,333.2,32.1,343.9,30.9,345.6,14.8,370.9,9.1,380.6,-8.1,409.6,-22.7,435.7,-31.5,453.9,-38.5,467.2,-40.4,470.4,-59.1,483], // otogar → batı girişi → çarşı caddesi → saat kulesi
    sokakHayvani: { x: -48, z: -91 }, suru: { x: 1231.6, z: 518.9 }, cepler: [{ ad: 'Çarşı Park Cebi', x: -55.3, z: 414.8, yon: -2.159 }],
    taksiHedef: [
      { ad: 'Patnos çarşısı', x: -57.3, z: -90.3 }, { ad: 'Saat kulesi', x: -3.4, z: 398.0 }, { ad: 'Otogar', x: -2342.6, z: -610.6 },
      { ad: 'İlçe stadı', x: -724.3, z: 799.9 }, { ad: 'Dönel kavşak', x: -765.1, z: -397.8 }, { ad: 'Doğu çıkışı', x: 889.5, z: 55.8 },
    ],
    dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: -257.6, z: -182.0 }, { ad: 'Çarşı Dükkânı 2', x: 99.2, z: -1.0 }, { ad: 'Çarşı Dükkânı 3', x: 147.4, z: 221.4 }],
    hizliDuraklar: [
      { id: 'carsi', ad: 'Patnos çarşısı', x: -57.3, z: -90.3, yon: -2.045, arac: true, not: 'Çarşı caddesi, büyük caminin yanı' },
      { id: 'kule', ad: 'Saat kulesi', x: -3.4, z: 398.0, yon: -0.535, arac: true, not: 'Çarşının güney ucundaki park' },
      { id: 'kavsak', ad: 'Dönel kavşak', x: -765.1, z: -397.8, yon: 1.281, arac: true, not: 'Kasabanın batı girişi' },
      { id: 'otogar', ad: 'Otogar', x: -2342.6, z: -610.6, yon: 2.771, arac: true, not: 'Batıda, ana yolun kuzeyi' },
      { id: 'giris', ad: 'İlçe takı', x: -3085.3, z: -1273.4, yon: 0.894, arac: true, not: 'Tutak yolundan ilçe girişi' },
      { id: 'stat', ad: 'İlçe stadı', x: -724.3, z: 799.9, yon: -1.361, arac: true, not: 'Kasabanın güneybatısı' },
    ],
    isAltYazi: { hal: 'Batı girişi · ürün taşıma', kis: 'Batı girişi · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Doğu çıkışı · araç kurtarma (4x4 + vinç)' },
  },
};
// Tutak'ın kapılar listesine eklenecek ikinci kapı
export const TUTAK_KAPISI = { hedef: 'patnos', x: -792, z: 25427, yon: 1, varis: { x: -1154.8, z: 24951.7, yon: -2.491 } };
const kayit = (d, y, i = 'patnos' + d[0].toUpperCase() + d.slice(1)) => `import('./patnos-${d}.js').then((m) => ({ yer: m.${y}, veri: m.${i}Veri, bos: m.${i}Bos, kur: m.${i}Kur }))`;
export const YAPILAR = [
  "import('./ilce-cadde.js').then((m) => ({ yer: [{ x: -1700, z: -700, r: 1700 }, { x: 0, z: 0, r: 700 }], veri: async (sehir) => m.caddeVeri(sehir, await (await fetch('veri/patnos/cadde.json')).json()), kur: m.caddeKur }))", // önce: refüjlü caddelerin yollarını yerine oturtur
  kayit('giris', 'GIRIS_YER', 'giris'), kayit('cami', 'PATNOS_CAMI_YER'), kayit('park', 'PATNOS_PARK_YER'), kayit('kamu', 'PATNOS_KAMU_YER'), kayit('stat', 'PATNOS_STAT_YER'), kayit('otogar', 'PATNOS_OTOGAR_YER'), kayit('yerleske', 'PATNOS_YERLESKE_YER'),
  "import('./patnos-dukkan.js').then((m) => ({ yer: [{ x: -110, z: 90, r: 480 }], veri: m.patnosDukkanVeri, kur: m.patnosDukkanKur }))", // en son: dükkân cepheleri, öbür yapılar bina kaldırdıktan sonra
];
export const GRUP = ['bulvar', 'patnos_giris', 'patnos_cami', 'patnos_park', 'patnos_kamu', 'patnos_stat', 'patnos_otogar', 'patnos_yerleske', 'patnos_dukkan'];
