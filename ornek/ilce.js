// Hangi ilçe açık? Oyun açılırken bir kez karar verilir; bütün veri yolları ve ilçeye özgü yerler buradan okunur. Bu dosyanın içe aktarması yoktur.
//   - Seçim sırası: adresteki ?ilce=merkez → son seçilen (localStorage) → Doğubayazıt.
//   - Doğubayazıt'ın verisi ornek/veri/ kökünde, öbür ilçelerinki ornek/veri/<ilçe>/ altında. İki ilçe aynı anda bellekte durmaz:
//     ilçe değişince sayfa yeni ilçeyle baştan yüklenir (telefon belleği). Para, araçlar, başarımlar ortak kayıtta kalır.
//   - Arabayla geçiş: ana yolun harita kenarında bir "kapı" var (kapilar). Araba kapıyı geçince öbür ilçe yüklenir, oyuncu orada aynı yolda,
//     aynı araçla devam eder (varis). Yeni ilçe yapılınca aradaki kapılar ona bağlanır; Diyadin'in iki kapısı gerçek ilçe sınırındadır.
//   - Yeni ilçe: ILCELER'e bir kayıt + giris.js'te acik: true. Yer tablosu: node araclar/ilce-yer.mjs <ilçe> …
// ilceYer(ad): Doğubayazıt'ta undefined döner (dosyadaki eski değer geçerli kalır: `ilceYer('galeri') ?? { … }`); başka ilçede tablodaki yer,
// tabloda yoksa haritanın çok dışında bir nokta (Doğubayazıt koordinatı asla başka ilçeye sızmaz).

const DEPO = 'agrida_ilce_v1', GECIS_DEPO = 'agrida_gecis_v1';
export const ILCELER = {
  eleskirt: {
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
  },
  hamur: {"ad":"Hamur","veri":"veri/hamur/","merkez":[60,-40],"kapilar":[{"hedef":"merkez","x":2410,"z":-5187,"yon":1,"varis":{"x":2127,"z":-4596.4,"yon":-0.465}},{"hedef":"tutak","x":-6033,"z":238,"yon":-1,"varis":{"x":-5473,"z":-106.6,"yon":2.424}}],"yer":{"hedef":{"x":440,"z":-164,"ad":"Hamur Kümbeti"},"sinir":{"x0":-25500,"x1":39500,"z0":-25500,"z1":43500},"galeri":{"x":-343.4,"z":415.4,"yon":1.308},"taksiDuragi":{"x":-24.5,"z":-32.6,"yon":0.614},"akaryakit":{"x":-412.7,"z":738.7,"yon":-1.461},"cay":{"x":70.2,"z":-52.1,"yon":0.71},"simit":{"x":31.6,"z":-69.1,"yon":0.614},"bakkal":{"x":36.8,"z":37.4,"yon":-1.314},"carsi":{"x":60,"z":-80,"ad":"Hamur çarşısı"},"hal":{"x":-288,"z":333,"yon":-1.834},"kurtarma":{"x":621.4,"z":-441.9,"yon":-2.03},"kavsaklar":[],"minibus":[{"id":"hamur-minibus","x":-92.9,"z":56.4}],"duraklar":[{"ad":"Kale Durağı","x":328.8,"z":-285.1,"yon":0.653},{"ad":"Çarşı Durağı","x":41.7,"z":-75.6,"yon":0.614},{"ad":"Meydan Durağı","x":-52.3,"z":7.8,"yon":-2.528},{"ad":"Yeni Mahalle Durağı","x":-269.3,"z":260.5,"yon":-2.025},{"ad":"Okullar Durağı","x":-430.2,"z":828.3,"yon":-1.748}],"hat":[350.7,-302.8,355.3,-296.5,286.5,-243.9,269,-230.5,201.3,-178.8,121.8,-123.5,109.5,-114.8,23.8,-54.4,-57.1,2.6,-106.3,37.4,-136.8,59,-181,88.5,-195.5,109.5,-205,129,-215,150,-231,177.5,-245,200,-257.5,221.5,-281.3,270.2,-288.3,283.9,-290.6,289.8,-301.7,328,-331.7,439.3,-340.7,464.6,-375.5,544.3,-383.9,560.4,-416.8,623.6,-420.9,631.4,-428.6,649.2,-437.4,673.6,-438.5,693.6,-437.7,698.5,-431.5,754.9,-435.1,807.2,-436.4,826,-447.9,890.1,-453,912.3],"sokakHayvani":{"x":40,"z":-20},"suru":{"x":820,"z":420},"cepler":[{"ad":"Çarşı Park Cebi","x":-120.2,"z":58.3,"yon":-2.525}],"taksiHedef":[{"ad":"Hamur çarşısı","x":66.7,"z":-84.6},{"ad":"Hamur Kümbeti","x":390,"z":-80},{"ad":"Kale Mahallesi","x":286.5,"z":-243.9},{"ad":"Yeni Mahalle","x":-257.5,"z":221.5},{"ad":"Okullar","x":-447.9,"z":890.1},{"ad":"Kuzey girişi","x":601.4,"z":-469}],"dukkanlar":[{"ad":"Çarşı Dükkânı 1","x":77.6,"z":-83.7},{"ad":"Çarşı Dükkânı 2","x":-11.3,"z":-38.2},{"ad":"Çarşı Dükkânı 3","x":151.3,"z":-152.6}],"hizliDuraklar":[{"id":"carsi","ad":"Hamur çarşısı","x":66.7,"z":-84.6,"yon":-0.957,"arac":true,"not":"Ana cadde"},{"id":"kumbet","ad":"Hamur Kümbeti","x":390.2,"z":-81.5,"yon":1.419,"arac":true,"not":"Taş kümbet ve mezarlık; meydana yürüyerek girilir"},{"id":"kanyon","ad":"Mandalık Çayı kanyonu","x":-59.5,"z":-362.4,"yon":-1.783,"arac":true,"not":"Bazalt sütunlu yarlar; aşağıya yürüyerek inilir"},{"id":"giris","ad":"Kasaba girişi","x":601.4,"z":-469,"yon":-0.98,"arac":true,"not":"Ağrı yönünden gelen yol"},{"id":"okullar","ad":"Okullar","x":-447.9,"z":890.1,"yon":-0.178,"arac":true,"not":"Kasabanın güneyi, Patnos yolu"}],"isAltYazi":{"hal":"Güney girişi · ürün taşıma","kis":"Güney girişi · kış erzağı (4x4, yalnız kışın)","kurtarma":"Kuzey girişi · araç kurtarma (4x4 + vinç)"}}},
  tutak: {"ad":"Tutak","veri":"veri/tutak/","merkez":[-150,-80],"kapilar":[{"hedef":"hamur","x":12443,"z":-7534,"yon":1,"varis":{"x":11804.4,"z":-7595.8,"yon":-1.969}}],"yer":{"hedef":{"x":-109.5,"z":-70.5,"ad":"Tutak çarşı meydanı"},"sinir":{"x0":-37500,"x1":25500,"z0":-25500,"z1":35500},"galeri":{"x":-1399.3,"z":-58.1,"yon":0.624},"taksiDuragi":{"x":-67.2,"z":-51.2,"yon":-0.139},"akaryakit":{"x":250.7,"z":325.3,"yon":-3.096},"cay":{"x":-68.3,"z":-84,"yon":2.631},"simit":{"x":-153.7,"z":-125.8,"yon":1.252},"bakkal":{"x":25.8,"z":-43.8,"yon":3.135},"carsi":{"x":-60,"z":-88,"ad":"Tutak çarşısı"},"hal":{"x":-1496,"z":42.6,"yon":1.911},"kurtarma":{"x":599.3,"z":306.6,"yon":-3.096},"kavsaklar":[],"minibus":[{"id":"tutak-minibus","x":-98.4,"z":-53.1}],"duraklar":[{"ad":"Kuzey Durağı","x":-640.7,"z":-558.3,"yon":-3.005},{"ad":"Okullar Durağı","x":-1001.6,"z":-144.3,"yon":-2.99},{"ad":"Yukarı Çarşı Durağı","x":-308.8,"z":-217.1,"yon":-1.705},{"ad":"Çarşı Durağı","x":-14.9,"z":-68,"yon":-0.746},{"ad":"Köprü Başı Durağı","x":118.8,"z":295.1,"yon":0.066}],"hat":[-646.7,-592.8,-639.9,-586.7,-633,-580.5,-627.6,-575.4,-622.3,-569.9,-617.3,-564.3,-611.4,-556.8,-603,-551.2,-601.3,-544.9,-597.4,-540.5,-590,-531.7,-585,-524.5,-580.1,-517.3,-574.9,-510.3,-571.2,-502.9,-566.6,-495.7,-563.2,-487.8,-559.8,-479.9,-556.4,-472,-553.8,-465.3,-551.2,-458.5,-548.7,-450.5,-546.3,-442.5,-543.9,-434.5,-541.4,-426.5,-537.5,-419.2,-533.5,-412,-529.6,-404.7,-525.6,-397.5,-521.7,-390.2,-514.1,-381.9,-506.6,-373.6,-500.1,-367.3,-493.7,-361,-488.3,-355.6,-481,-349.7,-474.8,-344.8,-468.9,-340.9,-463.1,-336.9,-457.8,-331.5,-452.8,-325.7,-448,-319.4,-442.7,-313.3,-437.9,-307.2,-432.4,-301.7,-426.8,-302,-417.3,-300.5,-407.6,-297.6,-398.2,-293.8,-388.6,-290.5,-380.3,-287.7,-372.1,-284.9,-363.9,-282.1,-353.7,-283.4,-343,-280,-337.3,-275.2,-332.1,-269.9,-327.1,-266.7,-323.8,-264.6,-318,-257.2,-312.1,-249.4,-310.2,-247.9,-307.5,-246.4,-301.9,-238.8,-299.7,-236.7,-293,-231.6,-286.4,-226.5,-279.8,-221.5,-273.2,-216.4,-267.1,-211.7,-263.1,-208.5,-259.4,-205.5,-252.2,-199.7,-245,-193.8,-238.3,-188.1,-231.6,-182.4,-224.9,-176.7,-219,-172.2,-212.9,-168.1,-146.1,-135.3,-71.6,-95,-55.7,-86.1,-36.5,-74.3,-20.9,-63.7,-16.9,-60,-13.3,-54.5,-10.5,-34.8,9.1,60.1,22.6,107.9,26,121.4,28.5,131.5,56,239.3,56.8,243.2,70.3,305,72.6,315.5,98,313.2],"sokakHayvani":{"x":-90,"z":-70},"suru":{"x":900,"z":-500},"cepler":[{"ad":"Çarşı Park Cebi","x":-2.8,"z":55.4,"yon":0.082}],"taksiHedef":[{"ad":"Tutak çarşısı","x":-58.6,"z":-90.3},{"ad":"Murat köprüsü","x":71.4,"z":299.7},{"ad":"Tepe parkı","x":132.7,"z":-411.9},{"ad":"Okullar","x":-807.4,"z":-182.9},{"ad":"Göbekli kavşak","x":-1654.4,"z":789.9},{"ad":"Kuzey mahalleler","x":-545.1,"z":-444.5}],"dukkanlar":[{"ad":"Çarşı Dükkânı 1","x":-104.5,"z":-120.2},{"ad":"Çarşı Dükkânı 2","x":-20,"z":-39.9},{"ad":"Çarşı Dükkânı 3","x":-173.2,"z":-141.4}],"hizliDuraklar":[{"id":"carsi","ad":"Tutak çarşısı","x":-58.6,"z":-90.3,"yon":-2.081,"arac":true,"not":"Çarşı caddesi ve meydan"},{"id":"kopru","ad":"Murat köprüsü","x":71.4,"z":299.7,"yon":-2.927,"arac":true,"not":"Beyaz kuleli köprü, nehrin güney kıyısı"},{"id":"park","ad":"Tepe parkı","x":104.9,"z":-403.5,"yon":1.798,"arac":true,"not":"Bayraklı tepe, kasabaya bakar"},{"id":"okullar","ad":"Okullar ve stat","x":-888,"z":-171.3,"yon":-1.417,"arac":true,"not":"Kasabanın batısı"},{"id":"mezarlik","ad":"Mezarlık kapısı","x":-548.4,"z":-443.5,"yon":0.296,"arac":true,"not":"Kemerli kapı"},{"id":"giris","ad":"Göbekli kavşak","x":-1654.4,"z":789.9,"yon":-0.611,"arac":true,"not":"Çevre yolundan ilçe girişi"},{"id":"viyaduk","ad":"Çevre yolu viyadüğü","x":-1006.6,"z":-954.9,"yon":-0.933,"arac":true,"not":"Dere vadisinin üstünden geçen yol"}],"isAltYazi":{"hal":"Batı girişi · ürün taşıma","kis":"Batı girişi · kış erzağı (4x4, yalnız kışın)","kurtarma":"Doğu girişi · araç kurtarma (4x4 + vinç)"}}},
  dogubayazit: {
    ad: 'Doğubayazıt', veri: 'veri/', merkez: [-3950, -2860],
    kapilar: [{ hedef: 'diyadin', x: -30960, z: -8463, yon: -1, varis: { x: -30360, z: -7866.2, yon: 0.794 } }], // yon: haritadan çıkış yönü (x ekseninde)
  },
  merkez: {
    ad: 'Ağrı Merkez', veri: 'veri/merkez/', merkez: [100, 100],
    kapilar: [{"hedef":"hamur","x":-2922,"z":7154,"yon":-1,"varis":{"x":-2831.7,"z":6527,"yon":3.06}}, { hedef: 'eleskirt', x: -11735, z: -2236, yon: -1, varis: { x: -11135, z: -2191.6, yon: 1.584 } }, { hedef: 'taslicay', x: 22600, z: 5634, yon: 1, varis: { x: 22000, z: 5356, yon: -1.571 } }], // ilçe sınırı (harita daha doğuya sürer)
    // yerler haritadan ve boş alan taramasından (araclar/ilce-yer.mjs); yon: yola bakış
    yer: {
      hedef: { x: 166.9, z: 106.2, ad: 'Yeni Merkez Camii' }, // iş yokken üstteki hedef (Doğubayazıt'ta İshak Paşa Sarayı)
      sinir: { x0: -35500, x1: 35500, z0: -33500, z1: 33500 },
      galeri: { x: -909.2, z: 142.4, yon: 3.132 }, taksiDuragi: { x: 266.7, z: 616.1, yon: 1.726 }, akaryakit: { x: -449.3, z: 1243.2, yon: 2.790 },
      cay: { x: 111.1, z: -31.8, yon: -0.366 }, simit: { x: 164.4, z: 57.3, yon: -1.786 }, bakkal: { x: 202.4, z: 220.9, yon: -2.685 },
      carsi: { x: 200, z: 110, ad: 'Ağrı çarşısı' }, hal: { x: 369.7, z: 425.2, yon: -1.097 }, kurtarma: { x: -1273.0, z: 836.2, yon: -0.406 },
      kavsaklar: [{ x: 180, z: 105.1, yon: 1.66, faz: 0 }, { x: 70.7, z: -214.5, yon: 2.985, faz: 8 }],
      duraklar: [
        { ad: 'Otogar Durağı', x: 234.87, z: 697.74, yon: 0.062 }, { ad: 'Çarşı Durağı', x: 84, z: 95.4, yon: 0.042 },
        { ad: 'Adliye Durağı', x: 62.1, z: 20.5, yon: -1.581 }, { ad: 'Hastane Durağı', x: 90.8, z: -259.6, yon: -3.055 },
      ],
      hat: [235, 701.6, 255, 699.9, 280.9, 696.2, 293.4, 692.6, 316.9, 681.6, 311.5, 676.4, 308.7, 672.5, 305.9, 657.3, 296.6, 645.4, 290.6, 635.1, 287.6, 620.1, 275.2, 609,
        269.4, 598.4, 254.7, 562, 246.1, 543.3, 239.8, 526.7, 227.6, 503.1, 224.8, 494.9, 222.6, 480.3, 202.6, 436.3, 200, 421.4, 190.8, 398.6, 183.7, 374.9, 173.3, 353.3, 150.8, 314.4,
        141, 295.9, 125, 260.2, 116.7, 236.9, 118.7, 229.5, 116.5, 222.8, 114, 214.9, 114.1, 206.7, 116.5, 195.3, 118.6, 175, 119.8, 158.5, 121.7, 148.8, 124.4, 140.6, 125.8, 132.1, 125.7, 124.1, 128.4, 116.6, 128, 106.4, 124, 100.5, 117.2, 98.7, 93.5, 100.6, 61.5, 100.6, 57, 96, 55.6, 86, 55.2, 72.5, 57.6, 40, 59.8, 8.9, 60.7, -3.5, 58.6, -21, 56.4, -36.2, 62, -120, 69.1, -204.2, 77.3, -256.4, 110.7, -420.8, 126.9, -483.2, 130.4, -511, 179.7, -704.9, 196.7, -788.3, 221.9, -883.3, 197.6, -946.8, 150.6, -1084, 121.8, -1140.1],
      sokakHayvani: { x: 150, z: 180 }, suru: { x: -1561.6, z: 2083.2 }, cepler: [{ ad: 'Çarşı Park Cebi', x: 366.1, z: 423.7, yon: -1.096 }],
      taksiHedef: [
        { ad: 'Ağrı Otogarı', x: -4001.4, z: 667.6 }, { ad: 'Kapalı Sebze Pazarı', x: 304.6, z: 425.2 }, { ad: 'Ağrı Adalet Sarayı', x: -20.5, z: 103.8 },
        { ad: 'Kadın ve Çocuk Hastanesi', x: -10.5, z: -272.1 }, { ad: 'Merkez Ulu Cami', x: -1289.2, z: 177.0 }, { ad: 'Eğitim ve Araştırma Hastanesi', x: -4162.0, z: 363.8 },
      ],
      dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: 165.1, z: 56.3 }, { ad: 'Çarşı Dükkânı 2', x: 150, z: 200 }, { ad: 'Çarşı Dükkânı 3', x: 225, z: 209.6 }], // OSM'de yakın dükkân yetmezse
      hizliDuraklar: [
        { id: 'carsi', ad: 'Cumhuriyet Caddesi', x: 140, z: 105.7, yon: 1.63, arac: true, not: 'Ağrı çarşısı (~1.640 m)' },
        { id: 'ulucami', ad: 'Millet Bahçesi ve Ulu Cami', x: -1289.2, z: 177.0, yon: 0, arac: true, not: 'Nehir kıyısındaki park ve büyük cami' },
        { id: 'adliye', ad: 'Ağrı Adalet Sarayı', x: -20.5, z: 103.8, yon: -1.55, arac: true, not: 'Ana bulvar' },
        { id: 'otogar', ad: 'Ağrı Otogarı', x: -4001.4, z: 667.6, yon: 1.57, arac: true, not: 'Batı girişi' },
        { id: 'havalimani', ad: 'Ağrı Ahmed-i Hani Havalimanı', x: -2500.1, z: 7245.2, yon: -2.86, arac: true, not: 'Kentin güneybatısı' },
      ],
      isAltYazi: { hal: 'Kapalı pazar yanı · ürün taşıma', kis: 'Kapalı pazar yanı · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Güneybatı çıkışı · araç kurtarma (4x4 + vinç)' },
    },
  },
  taslicay: {
    ad: 'Taşlıçay', veri: 'veri/taslicay/', merkez: [60, -45],
    kapilar: [{ hedef: 'merkez', x: -5900, z: -4271, yon: -1, varis: { x: -5300, z: -3821.5, yon: 0.586 } }, { hedef: 'diyadin', x: 14057, z: 2241, yon: 1, varis: { x: 13457, z: 1963.7, yon: -1.994 } }],
    yer: {
      hedef: { x: 58, z: -46, ad: 'Taşlıçay çarşısı' },
      sinir: { x0: -35500, x1: 35500, z0: -33500, z1: 33500 },
      galeri: { x: -703.5, z: -935.1, yon: -0.856 }, taksiDuragi: { x: 103.5, z: 34.4, yon: 0.979 }, akaryakit: { x: 851.0, z: 116.5, yon: 0.250 },
      cay: { x: 150.7, z: -9.5, yon: 2.342 }, simit: { x: 23.3, z: -111.2, yon: -0.856 }, bakkal: { x: -42.1, z: -186.3, yon: -0.846 },
      carsi: { x: 58, z: -46, ad: 'Taşlıçay çarşısı' }, hal: { x: -6.6, z: 121.9, yon: 1.23 }, kurtarma: { x: -615.7, z: 677.4, yon: 2.45 },
      kavsaklar: [], // ışıklı kavşak videolarda ve uyduda görünmüyor
      minibus: [{ id: 'taslicay-minibus', x: 185.2, z: 52.5 }], // köy minibüsü durağı: yeri oyun için seçildi, gerçek garajın yeri bilinmiyor
      duraklar: [
        { ad: 'Kuzey Giriş Durağı', x: -763.8, z: -959.0, yon: 2.305 }, { ad: 'Stat Durağı', x: -299.0, z: -471.2, yon: -0.843 },
        { ad: 'Çarşı Durağı', x: 85.8, z: -10.4, yon: 2.31 }, { ad: 'Doğu Giriş Durağı', x: 806.5, z: 107.2, yon: -2.451 },
      ],
      hat: [-783.3, -990.9, -767.2, -970.8, -664, -853.9, -584.7, -766.8, -531.9, -705.5, -376.5, -534.7, -275.2, -420.5, -197.8, -335.6, -124.2, -250.8, -79.8, -205.2, 42, -68.2, 83.5, -20.5, 101.2, -2.6, 108.2, 1.3, 113.7, 8.3, 120, 13.8, 143.6, 28.5, 206.9, 65, 233.2, 74.6, 264.1, 79.8, 304.6, 83.1, 313.8, 87.5, 352, 94.5, 413.5, 99.2, 488.1, 108, 571.3, 114.1, 623.9, 119.6, 632.9, 116.6, 684.6, 123.9, 693.2, 124.5, 719.1, 123.8, 727.6, 122.5, 736.4, 125.4, 745.5, 124.3, 754.5, 119, 774, 117, 791.2, 110.3],
      sokakHayvani: { x: 8, z: 254 }, suru: { x: -150, z: 720 }, cepler: [{ ad: 'Çarşı Park Cebi', x: -119.9, z: -279.9, yon: -2.777 }],
      taksiHedef: [
        { ad: 'Taşlıçay çarşısı', x: 60, z: -45 }, { ad: 'İlçe Stadı', x: -330, z: -480 }, { ad: 'Murat kıyısı mesire alanı', x: -300, z: 1160 },
        { ad: 'Yassıkaya köyü', x: 1035.6, z: -1377.4 }, { ad: 'Yukarı Taşlıçay köyü', x: 2455, z: -1683 }, { ad: 'Doğu okulları', x: 865.4, z: 75.9 },
      ],
      dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: 20, z: -90 }, { ad: 'Çarşı Dükkânı 2', x: -60, z: -183 }, { ad: 'Çarşı Dükkânı 3', x: 150, z: 31 }],
      hizliDuraklar: [
        { id: 'carsi', ad: 'Taşlıçay çarşısı', x: 42, z: -68, yon: 0.69, arac: true, not: 'Mareşal Fevzi Çakmak Caddesi' },
        { id: 'stat', ad: 'İlçe Stadı', x: -330, z: -481, yon: 0.73, arac: true, not: 'Ana cadde' },
        { id: 'kiyi', ad: 'Murat kıyısı', x: -300, z: 1160, yon: 2.6, arac: true, not: 'Kavaklık, kara çadır ve yürüyüş yolu' },
        { id: 'balikgolu', ad: 'Balık Gölü', x: 16476.2, z: -11326.2, yon: -2.948, arac: true, not: 'Güney kıyısı' },
        { id: 'balikgolu-bati', ad: 'Balık Gölü, batı kıyısı', x: 14330, z: -13593.1, yon: 1.417, arac: true, not: 'Göl kenarındaki toprak yol' },
      ],
      isAltYazi: { hal: 'Çarşı altı · ürün taşıma', kis: 'Çarşı altı · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Güneybatı köprüsü · araç kurtarma (4x4 + vinç)' },
    },
  },
  diyadin: {
    ad: 'Diyadin', veri: 'veri/diyadin/', merkez: [120, 12],
    kapilar: [{ hedef: 'taslicay', x: -11283, z: -8084, yon: -1, varis: { x: -10683, z: -7829.7, yon: 1.253 } }, { hedef: 'dogubayazit', x: 8351, z: -6285, yon: 1, varis: { x: 7751, z: -6791.9, yon: -2.115 } }], // Ağrı - Doğubayazıt yolunun ilçe sınırını kestiği yerler
    yer: {
      hedef: { x: 120, z: 12, ad: 'Diyadin çarşısı' },
      sinir: { x0: -35500, x1: 35500, z0: -29500, z1: 38100 },
      galeri: { x: -371.0, z: -592.6, yon: 2.086 }, taksiDuragi: { x: -111.2, z: -38.3, yon: -2.875 }, akaryakit: { x: -642.1, z: -1055.5, yon: 2.124 },
      cay: { x: 113.3, z: -40.4, yon: 2.023 }, simit: { x: -43.7, z: 57.2, yon: -1.415 }, bakkal: { x: -113.1, z: -257.9, yon: -0.656 },
      carsi: { x: 120, z: 12, ad: 'Diyadin çarşısı' }, hal: { x: 361.8, z: 862.9, yon: -1.282 }, kurtarma: { x: 1037.3, z: 2152.7, yon: -2.921 },
      kavsaklar: [], // ışıklı kavşak uyduda ve videoda görünmüyor
      minibus: [{ id: 'diyadin-minibus', x: 86.5, z: 73.9 }], // köy minibüsü durağı: yeri oyun için seçildi, gerçek garajın yeri bilinmiyor
      duraklar: [
        { ad: 'Hastane Durağı', x: -890.2, z: -1415.0, yon: -0.903 }, { ad: 'Göl Mahallesi Durağı', x: -417.2, z: -696.5, yon: 2.087 },
        { ad: 'Çarşı Durağı', x: -77.7, z: -110.0, yon: -1.534 }, { ad: 'Ketenpınar Durağı', x: 241.1, z: 540.7, yon: 1.851 }, { ad: 'Güney Durağı', x: 547.0, z: 1392.0, yon: -1.467 },
      ],
      // hat çarşının yaya sokağına girmez: batısından güneye döner
      hat: [-870.5, -1379.6, -800.8, -1293.5, -697, -1164.5, -615, -1039.1, -562.4, -952.7, -528.9, -892.7, -417.3, -709.8, -237.8, -392.7, -207.2, -340.3, -184.3, -307.5, -161.3, -281, -99.9, -235.7, -89.7, -224.3, -85, -214.6, -83.5, -205.7, -85, -130.5, -82.1, -48.6, -76.1, 31.1, -62, 27.5, -48.3, 27.3, -50.6, 48.6, -48.8, 60, -49.3, 70.5, -52.6, 74.4, -58.2, 74, -47.8, 79.7, -29.5, 81.2, -13.5, 81, 1.7, 79.3, 2.9, 125.5, -6.3, 167.2, -12.7, 180.4, 11.9, 195.8, 21.7, 198.7, 67.8, 205, 82.3, 203.8, 90.5, 204.6, 140.6, 290.8, 143.8, 309, 153.5, 327.1, 162.1, 356.7, 175.4, 361.2, 182.8, 360.8, 185.8, 358.6, 216.4, 439.9, 226.2, 470.1, 310, 766.9, 362, 941.4, 396.2, 1032.6, 429.2, 1111.6, 505.8, 1288.5, 526.9, 1351.6, 540.1, 1381.2, 542.8, 1407.2, 540.1, 1438.1],
      sokakHayvani: { x: 60, z: 110 }, suru: { x: 1250, z: 2350 }, cepler: [{ ad: 'Çarşı Park Cebi', x: 272.5, z: 80.9, yon: -1.665 }],
      taksiHedef: [
        { ad: 'Diyadin çarşısı', x: 131, z: 40 }, { ad: 'Diyadin Devlet Hastanesi', x: -763.3, z: -1468.2 }, { ad: 'İlçe Stadı', x: -758.6, z: -1245.3 },
        { ad: 'TOKİ konutları', x: -104.8, z: -1947.3 }, { ad: 'Ketenpınar camisi', x: 520.4, z: 361.4 }, { ad: 'Kaplıca tesisleri', x: -1569.3, z: 5577.5 },
      ],
      dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: -70.2, z: 22.6 }, { ad: 'Çarşı Dükkânı 2', x: 131, z: 30 }, { ad: 'Çarşı Dükkânı 3', x: 290, z: -5 }],
      hizliDuraklar: [
        { id: 'carsi', ad: 'Diyadin çarşısı', x: -74.9, z: 24, yon: -3.066, arac: true, not: 'Taş döşeli yaya sokağının başı' },
        { id: 'hastane', ad: 'Diyadin Devlet Hastanesi', x: -763.3, z: -1468.2, yon: 2.27, arac: true, not: 'Kasabanın kuzeybatı girişi' },
        { id: 'kanyon', ad: 'Murat Kanyonu', x: -429, z: 262, yon: -2.71, arac: true, not: 'Kasabanın altında, köprünün üstünden nehir ve kaya duvarları' },
        { id: 'kopru', ad: 'Köprüçermik ve Kudret köprüleri', x: -2073.4, z: 4769.7, yon: 0.51, arac: true, not: 'Murat Nehri\'nin oyduğu doğal taş köprüler' },
        { id: 'kaplica', ad: 'Diyadin kaplıcaları', x: -1569.3, z: 5577.5, yon: 2.66, arac: true, not: 'Kaynar gözler, havuzlar ve seralar' },
        { id: 'meya', ad: 'Meya Mağaraları', x: -10605.9, z: 5819.6, yon: 0, arac: true, not: 'Kayaya oyulmuş odalar · yoldan 500 m doğuda' },
        { id: 'selale', ad: 'Meya Şelalesi', x: -10913.9, z: 8069.4, yon: -1.25, arac: true, not: 'Yoldan 250 m kuzeyde' },
        { id: 'toklucak', ad: 'Toklucak kaya sırtı', x: -12171.6, z: 2542.8, yon: 2.41, arac: true, not: 'Kayanın içine inen basamaklı geçit' },
      ],
      isAltYazi: { hal: 'Güney girişi · ürün taşıma', kis: 'Güney girişi · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Güneydoğu çıkışı · araç kurtarma (4x4 + vinç)' },
    },
  },
};

const gecerli = (k) => (typeof k === 'string' && Object.hasOwn(ILCELER, k) ? k : null);
const adres = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
const depoOku = (d, k) => { try { return globalThis[d]?.getItem(k) ?? null; } catch { return null; } };

export const ILCE = gecerli(adres?.get('ilce')) ?? gecerli(depoOku('localStorage', DEPO)) ?? 'dogubayazit';
export const DOGU = ILCE === 'dogubayazit';
const I = ILCELER[ILCE];
export const ILCE_AD = I.ad, VERI = I.veri, ILCE_MERKEZ = I.merkez;
export const ilceAdi = (id) => ILCELER[id]?.ad ?? id;
export const ilceHazir = (id) => !!gecerli(id);

const UZAK = { x: 9e5, z: 9e5, yon: 0 };
export const ilceYer = (ad) => (DOGU ? undefined : I.yer?.[ad] ?? UZAK);
export const ilceListe = (ad) => (DOGU ? undefined : I.yer?.[ad] ?? []);

// Bir önceki sayfadan gelen geçiş (bir kez okunur): { tur: 'menu' | 'yol' | 'av', kapi, kip, saat, mevsim }
export const ILCE_GECIS = (() => {
  const h = depoOku('sessionStorage', GECIS_DEPO); if (!h) return null;
  try { sessionStorage.removeItem(GECIS_DEPO); const g = JSON.parse(h); return g?.ilce === ILCE ? g : null; } catch { return null; }
})();
// Yoldan gelindiyse oyunun başlangıç yeri: geldiği ilçeye bakan kapının içi
export const ilceVaris = () => (ILCE_GECIS?.tur === 'yol' ? I.kapilar.find((k) => k.hedef === ILCE_GECIS.kapi)?.varis ?? null : null);

export function ilceyeGit(id, gecis = {}) {
  if (!gecerli(id) || typeof location === 'undefined') return false;
  try { localStorage.setItem(DEPO, id); } catch { /* depolama kapalı: adresle gidilir */ }
  try { sessionStorage.setItem(GECIS_DEPO, JSON.stringify({ ...gecis, ilce: id })); } catch { /* geçiş bilgisi olmadan menüden başlar */ }
  const u = new URL(location.href);
  if (u.searchParams.has('ilce') || depoOku('localStorage', DEPO) !== id) u.searchParams.set('ilce', id);
  if (u.href === location.href) location.reload(); else location.replace(u.href);
  return true;
}

// ---- İlçenin kendi büyük yapıları (cami, park …): modülleri yalnız o ilçe açılınca indirilir, yapı yaklaşınca kurulur ----
// Bir yapı: { yer: [{ x, z, r }], veri(sehir), bos?(x, z), kur(zemin, { mobil }) → { grup, geceAyarla?(0..1) } }. grup: sahnedeki grubun adı (uzakta gizlenir).
const YAPILAR = {
  taslicay: { zemin: true, grup: ['bulvar', 'taslicay_kiyi', 'taslicay_nehir', 'taslicay_stat', 'taslicay_carsi', 'taslicay_hastane', 'taslicay_karsi', 'taslicay_dogu', 'taslicay_istasyon'], indir: () => [
    import('./ilce-cadde.js').then((m) => ({ yer: [{ x: -350, z: -530, r: 900 }], veri: async (sehir) => m.caddeVeri(sehir, await (await fetch('veri/taslicay/cadde.json')).json()), kur: m.caddeKur })), // önce: yolları yerine oturtur
    import('./taslicay-kiyi.js').then((m) => ({ yer: [m.KIYI], veri: m.kiyiVeri, bos: m.kiyiBos, kur: m.kiyiKur })),
    import('./taslicay-nehir.js').then((m) => ({ yer: m.NEHIR_YER, veri: async (sehir) => m.nehirVeri(sehir, await (await fetch('veri/taslicay/nehir.json')).json()), bos: m.nehirBos, kur: m.nehirKur })), // kıyıdan sonra: yatak onun alanına girmez
    import('./taslicay-stat.js').then((m) => ({ yer: [m.TASLICAY_STAT], veri: m.statVeri, bos: m.statBos, kur: m.statKur })),
    import('./taslicay-carsi.js').then((m) => ({ yer: m.CARSI_YER, veri: m.carsiVeri, bos: m.carsiBos, kur: m.carsiKur })), // caddeden sonra: kaldırım bina köşelerini iter
    import('./taslicay-kamu.js').then((m) => m.TASLICAY_KAMU.hastane),
    import('./taslicay-kamu.js').then((m) => m.TASLICAY_KAMU.karsi),
    import('./taslicay-dogu.js').then((m) => m.DOGU),
    import('./taslicay-dogu.js').then((m) => m.ISTASYON),
    import('./balikgolu.js').then((m) => ({ yer: [m.BALIKGOLU], veri: m.balikVeri, bos: m.balikBos, kur: m.balikKur })), // görünürlüğünü kendi yönetir: 'grup' listesine girmez
  ] },
  hamur: { zemin: true, grup: ['hamur_giris','hamur_kanyon','hamur_kumbet','hamur_cami','hamur_kamu','hamur_sosik'], indir: () => [
    import('./hamur-giris.js').then((m) => ({ yer: m.GIRIS_YER, veri: m.girisVeri, bos: m.girisBos, kur: m.girisKur })),
    import('./hamur-kanyon.js').then((m) => ({ yer: m.KANYON_YER, veri: m.kanyonVeri, bos: m.kanyonBos, kur: m.kanyonKur })),
    import('./hamur-kumbet.js').then((m) => ({ yer: m.KUMBET_YER, veri: m.kumbetVeri, bos: m.kumbetBos, kur: m.kumbetKur })),
    import('./hamur-cami.js').then((m) => ({ yer: m.CAMI_YER, veri: m.camiVeri, bos: m.camiBos, kur: m.camiKur })),
    import('./hamur-kamu.js').then((m) => ({ yer: m.KAMU_YER, veri: m.kamuVeri, bos: m.kamuBos, kur: m.kamuKur })),
    import('./hamur-sosik.js').then((m) => ({ yer: m.SOSIK_YER, veri: m.sosikVeri, bos: m.sosikBos, kur: m.sosikKur })),
  ] },
  tutak: { zemin: true, grup: ['tutak_giris','tutak_kopru','tutak_karsi','tutak_mezarlik','tutak_cami','tutak_meydan','tutak_carsi','tutak_kamu','tutak_park','tutak_viyaduk'], indir: () => [
    import('./tutak-giris.js').then((m) => ({ yer: m.GIRIS_YER, veri: m.girisVeri, bos: m.girisBos, kur: m.girisKur })),
    import('./tutak-kopru.js').then((m) => ({ yer: m.KOPRU_YER, veri: m.kopruVeri, bos: m.kopruBos, kur: m.kopruKur })),
    import('./tutak-karsi.js').then((m) => ({ yer: m.KARSI_YER, veri: m.karsiVeri, bos: m.karsiBos, kur: m.karsiKur })),
    import('./tutak-mezarlik.js').then((m) => ({ yer: m.MEZAR_YER, veri: m.mezarlikVeri, bos: m.mezarlikBos, kur: m.mezarlikKur })),
    import('./tutak-cami.js').then((m) => ({ yer: m.CAMI_YER, veri: m.camiVeri, bos: m.camiBos, kur: m.camiKur })),
    import('./tutak-meydan.js').then((m) => ({ yer: m.MEYDAN_YER, veri: m.meydanVeri, bos: m.meydanBos, kur: m.meydanKur })),
    import('./tutak-carsi.js').then((m) => ({ yer: m.CARSI_YER, veri: m.carsiVeri, bos: m.carsiBos, kur: m.carsiKur })),
    import('./tutak-kamu.js').then((m) => ({ yer: m.KAMU_YER, veri: m.kamuVeri, bos: m.kamuBos, kur: m.kamuKur })),
    import('./tutak-park.js').then((m) => ({ yer: m.PARK_YER, veri: m.parkVeri, bos: m.parkBos, kur: m.parkKur })),
    import('./tutak-viyaduk.js').then((m) => ({ yer: m.VIYADUK_YER, veri: m.viyadukVeri, bos: m.viyadukBos, kur: m.viyadukKur })),
  ] },
  eleskirt: { zemin: true, grup: ['eleskirt_giris', 'eleskirt_kanal', 'eleskirt_cami', 'eleskirt_stat', 'eleskirt_kamu', 'eleskirt_carsi'], indir: () => [
    import('./ilce-cadde.js').then((m) => ({ yer: [{ x: 225, z: 380, r: 190 }], veri: async (sehir) => m.caddeVeri(sehir, await (await fetch('veri/eleskirt/cadde.json')).json()), kur: m.caddeKur })), // önce: bulvarın yollarını yerine oturtur
    import('./eleskirt-giris.js').then((m) => ({ yer: m.GIRIS_YER, veri: m.girisVeri, bos: m.girisBos, kur: m.girisKur })),
    import('./eleskirt-kanal.js').then((m) => ({ yer: m.KANAL_YER, veri: m.kanalVeri, bos: m.kanalBos, kur: m.kanalKur })),
    import('./eleskirt-cami.js').then((m) => ({ yer: m.CAMI_YER, veri: m.camiVeri, bos: m.camiBos, kur: m.camiKur })),
    import('./eleskirt-stat.js').then((m) => ({ yer: m.STAT_YER, veri: m.statVeri, bos: m.statBos, kur: m.statKur })),
    import('./eleskirt-kamu.js').then((m) => ({ yer: m.KAMU_YER, veri: m.kamuVeri, bos: m.kamuBos, kur: m.kamuKur })),
    import('./eleskirt-carsi.js').then((m) => ({ yer: m.CARSI_YER, veri: m.carsiVeri, bos: m.carsiBos, kur: m.carsiKur })), // en son: dükkân adları öteki yapılardan sonra
  ] },
  diyadin: { zemin: true, grup: ['diyadin_carsi', 'diyadin_kamu', 'diyadin_stat', 'diyadin_giris', 'diyadin_kanyon', 'diyadin_taskopru', 'diyadin_kaplica', 'diyadin_meya', 'diyadin_toklucak'], indir: () => [
    import('./diyadin-kanyon.js').then((m) => ({ yer: m.KANYON_YER, veri: m.kanyonVeri, bos: m.kanyonBos, kur: m.kanyonKur })), // önce: nehri ve köprüleri yerine koyar
    import('./diyadin-kamu.js').then((m) => ({ yer: m.KAMU_YER, veri: m.kamuVeri, bos: m.kamuBos, kur: m.kamuKur })),
    import('./diyadin-stat.js').then((m) => ({ yer: m.STAT_YER, veri: m.statVeri, bos: m.statBos, kur: m.statKur })),
    import('./diyadin-giris.js').then((m) => ({ yer: m.GIRIS_YER, veri: m.girisVeri, bos: m.girisBos, kur: m.girisKur })),
    import('./diyadin-carsi.js').then((m) => ({ yer: [m.CARSI_YER], veri: m.carsiVeri, bos: m.carsiBos, kur: m.carsiKur })),
    import('./diyadin-kopru.js').then((m) => ({ yer: m.TASKOPRU_YER, veri: m.tasKopruVeri, bos: m.tasKopruBos, kur: m.tasKopruKur })),
    import('./diyadin-kaplica.js').then((m) => ({ yer: m.KAPLICA_YER, veri: m.kaplicaVeri, bos: m.kaplicaBos, kur: m.kaplicaKur })),
    import('./diyadin-meya.js').then((m) => ({ yer: m.MEYA_YER, veri: m.meyaVeri, bos: m.meyaBos, kur: m.meyaKur })),
    import('./diyadin-toklucak.js').then((m) => ({ yer: [m.TOKLUCAK_YER], veri: m.toklucakVeri, bos: m.toklucakBos, kur: m.toklucakKur })),
  ] },
  merkez: { zemin: true, grup: ['bulvar', 'merkez_camiler', 'millet_bahcesi', 'havalimani', 'merkez_stadyum', 'merkez_giris', 'merkez_kultur', 'merkez_carsi', 'altgecit', 'merkez_nehir', 'kamu_adalet', 'kamu_egitim', 'kamu_belediye', 'merkez_bati'], indir: () => [
    import('./ilce-cadde.js').then((m) => ({ yer: [{ x: 0, z: 350, r: 1750 }], veri: async (sehir) => m.caddeVeri(sehir, await (await fetch('veri/merkez/cadde.json')).json()), kur: m.caddeKur })), // önce: yolları yerine oturtur
    import('./merkez-altgecit.js').then((m) => ({ yer: [m.ALTGECIT], veri: m.altGecitVeri, bos: m.altGecitBos, kur: m.altGecitKur })),
    import('./merkez-camiler.js').then((m) => ({ yer: m.MERKEZ_CAMILER, veri: m.merkezCamiVeri, bos: m.merkezCamiBos, kur: m.merkezCamiKur })),
    import('./millet-bahcesi.js').then((m) => ({ yer: [m.MILLET], veri: m.milletVeri, bos: (x, z) => m.milletBos(x, z, true), kur: m.milletBahcesiKur })),
    import('./havalimani.js').then((m) => ({ yer: [m.HAVALIMANI], veri: m.havaVeri, bos: m.havaBos, kur: m.havaKur })),
    import('./merkez-stadyum.js').then((m) => ({ yer: [m.STADYUM], veri: m.stadyumVeri, bos: m.stadyumBos, kur: m.stadyumKur })),
    import('./merkez-giris.js').then((m) => ({ yer: m.GIRIS_YER, veri: m.girisVeri, bos: m.girisBos, kur: m.girisKur })),
    import('./merkez-giris.js').then((m) => ({ yer: m.KULTUR_YER, veri: m.kulturVeri, bos: m.kulturBos, kur: m.kulturKur })),
    import('./merkez-carsi.js').then((m) => ({ yer: [m.CARSI], veri: m.carsiVeri, bos: m.carsiBos, kur: m.carsiKur })),
    import('./merkez-kamu.js').then((m) => m.KAMU.adalet),
    import('./merkez-kamu.js').then((m) => m.KAMU.egitim),
    import('./merkez-kamu.js').then((m) => m.KAMU.belediye),
    import('./merkez-bati.js').then((m) => ({ yer: m.BATI_YER, veri: m.batiVeri, bos: m.batiBos, kur: m.batiKur })),
    import('./merkez-nehir.js').then((m) => ({ yer: m.NEHIR, veri: m.nehirVeri, bos: m.nehirBos, kur: m.nehirKur })), // sonda: yolları taşıyanlardan sonra
  ] },
};
export const ILCE_YAPI_GRUP = YAPILAR[ILCE]?.grup ?? [];
let yapilar = [], suda = null;
export async function ilceYapiVeri(sehir, izgara, ortu) { // mahalle verisinden sonra, dunyaKur'dan önce: taban, ağaç ve silinecek binalar
  // uydu örtüsünde su olan yer (sınıf 80): nehir, çizilen su şeridinden geniş; kıyı ağaçları suyun içine dizilmesin
  if (!DOGU && izgara && ortu) suda = (x, z) => { const i = Math.round((x - izgara.x0) / izgara.dx), j = Math.round((z - izgara.z0) / izgara.dz); return i >= 0 && j >= 0 && i < izgara.nx && j < izgara.nz && ortu[j * izgara.nx + i] === 80; };
  if (!YAPILAR[ILCE]) return;
  if (YAPILAR[ILCE].zemin) try { // kent içi zeminin türü (araclar/ilce-zemin-sinif.py): beton/taş ve yeşil payı
    const [k, b] = await Promise.all([fetch(VERI + 'zemin.json').then((r) => r.json()), fetch(VERI + 'zemin.bin').then((r) => (r.ok ? r.arrayBuffer() : null))]); if (b?.byteLength === k.nx * k.nz) sehir.zeminSinif = { ...k, d: new Uint8Array(b) };
  } catch (h) { console.warn('zemin türü okunamadı', h); }
  yapilar = (await Promise.all(YAPILAR[ILCE].indir().map((s) => s.catch((h) => { console.warn('ilçe yapısı indirilemedi', h); return null; })))).filter(Boolean);
  for (const y of yapilar) { try { await y.veri?.(sehir); } catch (h) { console.warn('ilçe yapısının verisi hazırlanamadı', h); y.yer = []; } }
  try { // en son: adı bulvar olmayan bölünmüş yolun iki kolu arasındaki çukur şerit dar refüjle dolar
    const m = await import('./dar-refuj.js'), bos = yapilar.map((y) => y.bos).filter(Boolean); if (m.darRefujVeri(sehir, (x, z) => bos.some((b) => b(x, z))).serit) yapilar.push({ yer: [{ x: I.merkez[0], z: I.merkez[1], r: 12000 }], bos: m.darRefujBos, kur: m.darRefujKur });
  } catch (h) { console.warn('dar refüj hazırlanamadı', h); }
}
// sehir-zemin.js'in haritasına (r yamaç, g beton, b yeşil, a kent içi) uydudan ölçülen türü işler; elle verilmiş otopark, bahçe ve yamaç olduğu gibi kalır
export function ilceZeminBoya(d, nx, nz, x0, z0, H, S) {
  if (!S) return;
  for (let k = 0, o = 0; k < nz; k++) { const j = Math.floor((z0 + (k + 0.5) * H - S.z0) / S.h); for (let i = 0; i < nx; i++, o += 4) {
    if (!d[o + 3] || d[o] || d[o + 1] || d[o + 2] || j < 0 || j >= S.nz) continue; const q = Math.floor((x0 + (i + 0.5) * H - S.x0) / S.h); if (q < 0 || q >= S.nx) continue;
    const v = S.d[j * S.nx + q]; d[o + 1] = (v >> 4) * 17; d[o + 2] = (v & 15) * 17;
  } }
}
export const ilceBos = (x, z) => !!suda?.(x, z) || yapilar.some((y) => y.bos?.(x, z)); // yabani ot, kaya, ağaç konmayacak yer
export function ilceYapiKur(px, pz, zemin, sahne, mobil, dizin) { // bolgeHazirla: çağrı başına en çok bir yapı kurulur
  for (const y of yapilar) y.kurulu?.konum?.(px, pz); // alt geçit: oyuncu hangi katta
  for (const y of yapilar) {
    if (y.kurulu || !y.yer.some((q) => Math.hypot(px - q.x, pz - q.z) < q.r + (mobil ? 900 : 1800))) continue;
    y.kurulu = y.kur(zemin, { mobil, dizin }); sahne.add(y.kurulu.grup); return;
  }
}
export const ilceYapiGece = (g) => { for (const y of yapilar) if (y.kurulu && y.gece !== g) { y.gece = g; y.kurulu.geceAyarla?.(g); } };

// Haritadaki geçiş noktaları (yol tarifi ve hızlı yolculuk)
export const ILCE_KAPI_DURAK = I.kapilar.map((k) => ({ id: 'ilce-' + k.hedef, ilce: k.hedef, ad: `${ilceAdi(k.hedef)} yolu`, x: k.x - k.yon * 40, z: k.z, yon: 0, arac: true, not: `Buradan ${ilceAdi(k.hedef)} ilçesine geçilir` }));

// Kapı denetimi (her karede; ucuz). ui: { bildir, kaydet, isVar }, kapanis(ad): "yükleniyor" perdesi
let gidiyor = false, uyarilan = ILCE_GECIS?.tur === 'yol' ? { q: I.kapilar.find((k) => k.hedef === ILCE_GECIS.kapi) } : null; // yeni gelinen kapı uyarmaz (3 km uzaklaşınca yeniden uyarır)
export function ilceKapisi(k, kip, ui) {
  if (gidiyor) return;
  for (const q of I.kapilar) {
    const ic = (q.x - k.x) * q.yon; // kapıya kalan yol (m); eksi: geçti
    if (ic < -1500) continue; // sınırın çok ötesindeki köye hızlı yolculukla gelinmiş olabilir
    if (ic > 3000) { if (uyarilan?.q === q) uyarilan = null; continue; }
    if (Math.abs(k.z - q.z) > 260 + Math.max(0, ic) * 0.6) continue;
    const arabada = kip === 'arac' || kip === 'arazi', ad = ilceAdi(q.hedef);
    if (ic > 0) {
      if (ic < 1200 && uyarilan?.q !== q) { uyarilan = { q }; ui.bildir(`${ad} yolu: sınırı geçince ${ad} açılır${ui.isVar?.() ? '. Elindeki iş yarım kalır' : ''}`); }
    } else if (arabada) {
      gidiyor = true; ui.kaydet?.(); ui.kapanis?.(ad);
      setTimeout(() => ilceyeGit(q.hedef, { tur: 'yol', kapi: ILCE, kip }), 60); // perde bir kez çizilsin
      return;
    } else if (!uyarilan?.yaya) { uyarilan = { q, yaya: true }; ui.bildir(`${ad} ilçesine geçmek için arabana bin`); }
  }
}
