// Hamur'un oyuna bağlama kaydı (HAZIRLIK, oyun bunu okumaz; araclar/hamur-bagla.mjs yalnız deneme makinesinde işler). Harun onaylayınca ornek/ilce.js, giris.js ve isik-havuzu.js'e aktarılır.
// Yerler: node araclar/ilce-yer.mjs hamur … (2026-12-24 taraması), denetim: araclar/hamur-yer-dene.mjs. Kapı: Ağrı yolunun ilçe sınırını kestiği yer, iki haritada ayrı ayrı hesaplandı.
export const KAYIT = {
  ad: 'Hamur', veri: 'veri/hamur/', merkez: [60, -40],
  kapilar: [{ hedef: 'merkez', x: 2410, z: -5187, yon: 1, varis: { x: 2127, z: -4596.4, yon: -0.465 } }],
  yer: {
    hedef: { x: 440, z: -164, ad: 'Hamur Kümbeti' }, // iş yokken üstteki hedef
    sinir: { x0: -25500, x1: 39500, z0: -25500, z1: 43500 },
    galeri: { x: -343.4, z: 415.4, yon: 1.308 }, taksiDuragi: { x: -24.5, z: -32.6, yon: 0.614 }, akaryakit: { x: -412.7, z: 738.7, yon: -1.461 },
    cay: { x: 70.2, z: -52.1, yon: 0.710 }, simit: { x: 31.6, z: -69.1, yon: 0.614 }, bakkal: { x: 36.8, z: 37.4, yon: -1.314 },
    carsi: { x: 60, z: -80, ad: 'Hamur çarşısı' }, hal: { x: -288.0, z: 333.0, yon: -1.834 }, kurtarma: { x: 621.4, z: -441.9, yon: -2.030 },
    kavsaklar: [], // ışıklı kavşak uyduda ve videoda görünmüyor
    minibus: [{ id: 'hamur-minibus', x: -92.9, z: 56.4 }], // köy minibüsü durağı: yeri oyun için seçildi, gerçeği bilinmiyor
    duraklar: [
      { ad: 'Kale Durağı', x: 328.8, z: -285.1, yon: 0.653 }, { ad: 'Çarşı Durağı', x: 41.7, z: -75.6, yon: 0.614 }, { ad: 'Meydan Durağı', x: -52.3, z: 7.8, yon: -2.528 },
      { ad: 'Yeni Mahalle Durağı', x: -269.3, z: 260.5, yon: -2.025 }, { ad: 'Okullar Durağı', x: -430.2, z: 828.3, yon: -1.748 },
    ],
    hat: [350.7, -302.8, 355.3, -296.5, 286.5, -243.9, 269, -230.5, 201.3, -178.8, 121.8, -123.5, 109.5, -114.8, 23.8, -54.4, -57.1, 2.6, -106.3, 37.4, -136.8, 59, -181, 88.5, -195.5, 109.5, -205, 129, -215, 150, -231, 177.5, -245, 200, -257.5, 221.5, -281.3, 270.2, -288.3, 283.9, -290.6, 289.8, -301.7, 328, -331.7, 439.3, -340.7, 464.6, -375.5, 544.3, -383.9, 560.4, -416.8, 623.6, -420.9, 631.4, -428.6, 649.2, -437.4, 673.6, -438.5, 693.6, -437.7, 698.5, -431.5, 754.9, -435.1, 807.2, -436.4, 826, -447.9, 890.1, -453, 912.3],
    sokakHayvani: { x: 40, z: -20 }, suru: { x: 820, z: 420 }, cepler: [{ ad: 'Çarşı Park Cebi', x: -120.2, z: 58.3, yon: -2.525 }],
    taksiHedef: [
      { ad: 'Hamur çarşısı', x: 66.7, z: -84.6 }, { ad: 'Hamur Kümbeti', x: 390, z: -80 }, { ad: 'Kale Mahallesi', x: 286.5, z: -243.9 },
      { ad: 'Yeni Mahalle', x: -257.5, z: 221.5 }, { ad: 'Okullar', x: -447.9, z: 890.1 }, { ad: 'Kuzey girişi', x: 601.4, z: -469 },
    ],
    dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: 77.6, z: -83.7 }, { ad: 'Çarşı Dükkânı 2', x: -11.3, z: -38.2 }, { ad: 'Çarşı Dükkânı 3', x: 151.3, z: -152.6 }],
    hizliDuraklar: [
      { id: 'carsi', ad: 'Hamur çarşısı', x: 66.7, z: -84.6, yon: -0.957, arac: true, not: 'Ana cadde' },
      { id: 'kumbet', ad: 'Hamur Kümbeti', x: 390.2, z: -81.5, yon: 1.419, arac: true, not: 'Taş kümbet ve mezarlık; meydana yürüyerek girilir' },
      { id: 'kanyon', ad: 'Mandalık Çayı kanyonu', x: -59.5, z: -362.4, yon: -1.783, arac: true, not: 'Bazalt sütunlu yarlar; aşağıya yürüyerek inilir' },
      { id: 'giris', ad: 'Kasaba girişi', x: 601.4, z: -469, yon: -0.98, arac: true, not: 'Ağrı yönünden gelen yol' },
      { id: 'okullar', ad: 'Okullar', x: -447.9, z: 890.1, yon: -0.178, arac: true, not: 'Kasabanın güneyi, Patnos yolu' },
    ],
    isAltYazi: { hal: 'Güney girişi · ürün taşıma', kis: 'Güney girişi · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Kuzey girişi · araç kurtarma (4x4 + vinç)' },
  },
};
export const MERKEZ_KAPISI = { hedef: 'hamur', x: -2922, z: 7154, yon: -1, varis: { x: -2831.7, z: 6527, yon: 3.06 } };
// önce arazisi ve yolu olanlar; sıra: giriş, kanyon, kümbet, camiler, kamu
export const YAPILAR = ['giris', 'kanyon', 'kumbet', 'cami', 'kamu', 'sosik'].map((a) => `import('./hamur-${a}.js').then((m) => ({ yer: m.${a.toUpperCase()}_YER, veri: m.${a}Veri, bos: m.${a}Bos, kur: m.${a}Kur }))`);
export const GRUP = ['hamur_giris', 'hamur_kanyon', 'hamur_kumbet', 'hamur_cami', 'hamur_kamu', 'hamur_sosik'];
