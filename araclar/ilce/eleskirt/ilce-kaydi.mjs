// Eleşkirt'in oyuna bağlama kaydı (HAZIRLIK, oyun bunu okumaz). Harun onaylayınca ILCELER, YAPILAR ve Merkez kapısı ornek/ilce.js'e, GIRIS satırı ornek/giris.js'e, ISIK adları ornek/isik-havuzu.js'e aktarılır.
// Yerler: node araclar/ilce-yer.mjs eleskirt … (2026-12-24 taraması). Kapı: Ağrı - Erzurum yolunun ilçe sınırını kestiği yer, iki haritada ayrı ayrı hesaplandı.
export const KAYIT = {
  ad: 'Eleşkirt', veri: 'veri/eleskirt/', merkez: [100, 170],
  kapilar: [{ hedef: 'merkez', x: 20394, z: 6646, yon: 1, varis: { x: 19794, z: 6567.6, yon: -1.713 } }],
  yer: {
    hedef: { x: 100, z: 167, ad: 'Eleşkirt çarşısı' },
    sinir: { x0: -41500, x1: 33500, z0: -29500, z1: 25500 },
    galeri: { x: 621.8, z: 509.7, yon: 0.063 }, taksiDuragi: { x: 32.9, z: 230.4, yon: -0.690 }, akaryakit: { x: 1368.0, z: 465.5, yon: 0.051 }, // akaryakıt: haritadaki gerçek benzinliğin yeri
    cay: { x: 65.4, z: 83.8, yon: -3.117 }, simit: { x: 15.0, z: 117.1, yon: 1.756 }, bakkal: { x: -144.3, z: 194.1, yon: 1.811 },
    carsi: { x: 100, z: 167, ad: 'Eleşkirt çarşısı' }, hal: { x: 315.1, z: 440.3, yon: 2.660 }, kurtarma: { x: -887.1, z: 386.9, yon: 2.745 },
    kavsaklar: [], // ışıklı kavşak uyduda ve videoda görünmüyor
    minibus: [{ id: 'eleskirt-minibus', x: 77.5, z: 258.5 }], // köy minibüsü durağı: yeri oyun için seçildi, gerçeği bilinmiyor
    duraklar: [
      { ad: 'Okullar Durağı', x: 794.0, z: 202.6, yon: -1.576 }, { ad: 'Hastane Durağı', x: 438.8, z: 61.5, yon: 1.659 }, { ad: 'Çarşı Durağı', x: 147.7, z: 137.5, yon: -2.007 },
      { ad: 'Batı Durağı', x: -214.1, z: 158.7, yon: -3.115 }, { ad: 'Okul Durağı', x: -427.2, z: 121.4, yon: -0.310 },
    ],
    hat: [788.5, 200.6, 788.5, 206.6, 787.8, 217.2, 787, 227.8, 787.3, 235.3, 787.7, 242.9, 790.1, 250.2, 792.5, 257.5, 703.4, 243.6, 674.7, 240.1, 602.8, 231.6, 537, 221.1, 481.9, 213, 452.2, 208.9, 455, 201.6, 455.5, 190, 455.5, 174, 455.5, 158, 455, 141, 454.5, 125, 453, 107, 449.5, 95, 447, 85, 445, 75, 443.5, 58, 442, 42, 440, 30, 437.5, 17, 435.5, 4, 433.5, -10, 431.5, -25, 430.5, -40, 433.6, -52.1, 424.8, -48.9, 416.7, -44.7, 410.9, -40.9, 405.1, -37, 398.4, -31.6, 391.8, -26.1, 384.9, -21.3, 378, -16.6, 371.1, -11.8, 364.2, -7, 357.3, -2.2, 349.1, 3.3, 342.3, 7.9, 334.3, 13.2, 326.3, 18.5, 318.3, 23.8, 310.2, 29.1, 304.4, 32.8, 298.5, 36.5, 289.2, 42, 280, 47.5, 276.3, 54.2, 268, 59.6, 259.8, 64, 251.2, 68, 243.3, 71.6, 235.5, 75, 228, 77.9, 220, 80.6, 211.6, 83, 203, 84.3, 190.3, 84.7, 181.2, 84.6, 172.2, 83.6, 160.8, 82.2, 154.9, 80.8, 153.4, 90.2, 150.7, 103.8, 150.2, 106.8, 150.3, 115.1, 147.5, 123, 145, 131.5, 141.5, 139, 138.8, 150, 137.5, 158.8, 133.6, 172.1, 129.5, 171.2, 116.6, 169.1, 108, 168.2, 104.7, 168.3, 89.2, 165.4, 81.4, 164.6, 72.1, 163.8, 63.1, 162, 53.1, 159.7, 43.2, 158.4, 35.4, 157.4, 25.9, 154.8, 20, 155, 12, 154.7, 4, 154.2, -4, 153.6, -12, 152.9, -20, 152.2, -28, 151.6, -36, 151.4, -44, 151.3, -52, 151.2, -60, 151.1, -68.3, 151, -75.8, 151, -83.4, 151, -92.3, 151.2, -101.2, 151.3, -110.2, 151.5, -119.1, 151.6, -128, 151.7, -135.2, 151.9, -142.5, 152, -149.9, 150.7, -157.4, 149.4, -166.3, 150.1, -175.2, 150.8, -178.1, 152.3, -188.5, 152.4, -198.9, 152.5, -208.3, 152.8, -217.7, 153, -227.2, 153.4, -236.7, 153.7, -246.2, 154.1, -255.6, 154.5, -265.1, 154.9, -274.6, 155.2, -284.1, 155.6, -292.8, 155.4, -301.4, 155.3, -310.1, 155.1, -319.3, 154.5, -328.5, 153.8, -337.7, 153.2, -346.9, 152.6, -386.9, 139.8, -521.8, 96.6],
    sokakHayvani: { x: 60, z: 190 }, suru: { x: 328.3, z: 1329.8 }, cepler: [{ ad: 'Çarşı Park Cebi', x: 168.3, z: 171.0, yon: -0.195 }],
    taksiHedef: [
      { ad: 'Eleşkirt çarşısı', x: 165, z: 178.2 }, { ad: 'Büyük cami', x: 22.4, z: 124.9 }, { ad: 'Eleşkirt Devlet Hastanesi', x: 448.9, z: 92.8 },
      { ad: 'İlçe stadı', x: 696, z: 326 }, { ad: 'TOKİ konutları', x: 965.8, z: 1020.6 }, { ad: 'Batı girişi', x: -887, z: 372 },
    ],
    dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: 113.2, z: 163.0 }, { ad: 'Çarşı Dükkânı 2', x: 197.5, z: 191.3 }, { ad: 'Çarşı Dükkânı 3', x: 225.7, z: 302.1 }],
    hizliDuraklar: [
      { id: 'carsi', ad: 'Eleşkirt çarşısı', x: 165, z: 178.2, yon: -1.766, arac: true, not: 'Bulvarın üst ucu' },
      { id: 'cami', ad: 'Büyük cami', x: 22.4, z: 124.9, yon: -2.981, arac: true, not: 'Kabuk biçimli kubbe, iki minare' },
      { id: 'kanal', ad: 'Dere kanalı', x: -60, z: 151.1, yon: 1.559, arac: true, not: 'Çarşının içinden geçen dere' },
      { id: 'hastane', ad: 'Eleşkirt Devlet Hastanesi', x: 448.9, z: 92.8, yon: -2.897, arac: true, not: 'Kasabanın doğusu' },
      { id: 'stat', ad: 'İlçe stadı', x: 696, z: 326, yon: 2.805, arac: true, not: 'Çevre yolunun kuzeyi' },
      { id: 'giris', ad: 'Göbekli kavşak', x: 319.9, z: 562.3, yon: -1.451, arac: true, not: 'Çevre yolundan bulvara giriş' },
    ],
    isAltYazi: { hal: 'Bulvarın doğusu · ürün taşıma', kis: 'Bulvarın doğusu · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Batı girişi · araç kurtarma (4x4 + vinç)' },
  },
};
// Ağrı Merkez'in kapilar listesine eklenecek ikinci kapı (Erzurum yönü):
export const MERKEZ_KAPISI = { hedef: 'eleskirt', x: -11735, z: -2236, yon: -1, varis: { x: -11135, z: -2191.6, yon: 1.584 } };
/* YAPILAR:
  eleskirt: { zemin: true, grup: ['eleskirt_giris', 'eleskirt_kanal', 'eleskirt_cami', 'eleskirt_stat', 'eleskirt_kamu', 'eleskirt_carsi'], indir: () => [
    import('./ilce-cadde.js').then((m) => ({ yer: [{ x: 225, z: 380, r: 190 }], veri: async (sehir) => m.caddeVeri(sehir, await (await fetch('veri/eleskirt/cadde.json')).json()), kur: m.caddeKur })), // önce: bulvarın yollarını yerine oturtur
    import('./eleskirt-giris.js').then((m) => ({ yer: m.GIRIS_YER, veri: m.girisVeri, bos: m.girisBos, kur: m.girisKur })),
    import('./eleskirt-kanal.js').then((m) => ({ yer: m.KANAL_YER, veri: m.kanalVeri, bos: m.kanalBos, kur: m.kanalKur })),
    import('./eleskirt-cami.js').then((m) => ({ yer: m.CAMI_YER, veri: m.camiVeri, bos: m.camiBos, kur: m.camiKur })),
    import('./eleskirt-stat.js').then((m) => ({ yer: m.STAT_YER, veri: m.statVeri, bos: m.statBos, kur: m.statKur })),
    import('./eleskirt-kamu.js').then((m) => ({ yer: m.KAMU_YER, veri: m.kamuVeri, bos: m.kamuBos, kur: m.kamuKur })),
    import('./eleskirt-carsi.js').then((m) => ({ yer: m.CARSI_YER, veri: m.carsiVeri, bos: m.carsiBos, kur: m.carsiKur })), // en son: dükkân adları öteki yapılardan sonra
  ] },
giris.js: eleskirt satırına  acik: true  (not alanı: Harun yazacak)
isik-havuzu.js ilceY listesine: 'bulvar' zaten var; eklenecek 'eleskirt_giris', 'eleskirt_kanal', 'eleskirt_cami', 'eleskirt_stat', 'eleskirt_kamu', 'eleskirt_carsi' */
