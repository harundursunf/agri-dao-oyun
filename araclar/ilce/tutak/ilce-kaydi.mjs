// Tutak'ın oyuna bağlama kaydı (HAZIRLIK; oyun bunu okumaz). Harun onaylayınca ornek/ilce.js, giris.js ve isik-havuzu.js'e aktarılır; o zamana kadar yalnız araclar/tutak-bagla.mjs deneme makinesinde işler.
// Kapı: Tutak – Hamur yolunun ilçe sınırını kestiği yer; sınır tek (Tutak), iki haritada ayrı ayrı hesaplandı. Varış: sınırdan 600 m içeride, ilçeye giren kolun üstünde.
export const KAYIT = {
  ad: 'Tutak', veri: 'veri/tutak/', merkez: [-150, -80],
  kapilar: [{ hedef: 'hamur', x: 12443, z: -7534, yon: 1, varis: { x: 11804.4, z: -7595.8, yon: -1.969 } }],
  yer: {
    hedef: { x: -109.5, z: -70.5, ad: 'Tutak çarşı meydanı' }, // iş yokken üstteki hedef
    sinir: { x0: -37500, x1: 25500, z0: -25500, z1: 35500 },
    galeri: { x: -1399.3, z: -58.1, yon: 0.624 }, taksiDuragi: { x: -67.2, z: -51.2, yon: -0.139 }, akaryakit: { x: 250.7, z: 325.3, yon: -3.096 },
    cay: { x: -68.3, z: -84.0, yon: 2.631 }, simit: { x: -153.7, z: -125.8, yon: 1.252 }, bakkal: { x: 25.8, z: -43.8, yon: 3.135 },
    carsi: { x: -60, z: -88, ad: 'Tutak çarşısı' }, hal: { x: -1496.0, z: 42.6, yon: 1.911 }, kurtarma: { x: 599.3, z: 306.6, yon: -3.096 },
    kavsaklar: [], // ışıklı kavşak uyduda ve videoda görünmüyor
    minibus: [{ id: 'tutak-minibus', x: -98.4, z: -53.1 }], // köy minibüsü durağı: yeri oyun için seçildi, gerçeği bilinmiyor
    duraklar: [
      { ad: 'Kuzey Durağı', x: -640.7, z: -558.3, yon: -3.005 }, { ad: 'Okullar Durağı', x: -1001.6, z: -144.3, yon: -2.990 }, { ad: 'Yukarı Çarşı Durağı', x: -308.8, z: -217.1, yon: -1.705 },
      { ad: 'Çarşı Durağı', x: -14.9, z: -68.0, yon: -0.746 }, { ad: 'Köprü Başı Durağı', x: 118.8, z: 295.1, yon: 0.066 },
    ],
    hat: [-646.7, -592.8, -639.9, -586.7, -633, -580.5, -627.6, -575.4, -622.3, -569.9, -617.3, -564.3, -611.4, -556.8, -603, -551.2, -601.3, -544.9, -597.4, -540.5, -590, -531.7, -585, -524.5, -580.1, -517.3, -574.9, -510.3, -571.2, -502.9, -566.6, -495.7, -563.2, -487.8, -559.8, -479.9, -556.4, -472, -553.8, -465.3, -551.2, -458.5, -548.7, -450.5, -546.3, -442.5, -543.9, -434.5, -541.4, -426.5, -537.5, -419.2, -533.5, -412, -529.6, -404.7, -525.6, -397.5, -521.7, -390.2, -514.1, -381.9, -506.6, -373.6, -500.1, -367.3, -493.7, -361, -488.3, -355.6, -481, -349.7, -474.8, -344.8, -468.9, -340.9, -463.1, -336.9, -457.8, -331.5, -452.8, -325.7, -448, -319.4, -442.7, -313.3, -437.9, -307.2, -432.4, -301.7, -426.8, -302, -417.3, -300.5, -407.6, -297.6, -398.2, -293.8, -388.6, -290.5, -380.3, -287.7, -372.1, -284.9, -363.9, -282.1, -353.7, -283.4, -343, -280, -337.3, -275.2, -332.1, -269.9, -327.1, -266.7, -323.8, -264.6, -318, -257.2, -312.1, -249.4, -310.2, -247.9, -307.5, -246.4, -301.9, -238.8, -299.7, -236.7, -293, -231.6, -286.4, -226.5, -279.8, -221.5, -273.2, -216.4, -267.1, -211.7, -263.1, -208.5, -259.4, -205.5, -252.2, -199.7, -245, -193.8, -238.3, -188.1, -231.6, -182.4, -224.9, -176.7, -219, -172.2, -212.9, -168.1, -146.1, -135.3, -71.6, -95, -55.7, -86.1, -36.5, -74.3, -20.9, -63.7, -16.9, -60, -13.3, -54.5, -10.5, -34.8, 9.1, 60.1, 22.6, 107.9, 26, 121.4, 28.5, 131.5, 56, 239.3, 56.8, 243.2, 70.3, 305, 72.6, 315.5, 98, 313.2],
    sokakHayvani: { x: -90, z: -70 }, suru: { x: 900, z: -500 }, cepler: [{ ad: 'Çarşı Park Cebi', x: -2.8, z: 55.4, yon: 0.082 }],
    taksiHedef: [
      { ad: 'Tutak çarşısı', x: -58.6, z: -90.3 }, { ad: 'Murat köprüsü', x: 71.4, z: 299.7 }, { ad: 'Tepe parkı', x: 132.7, z: -411.9 },
      { ad: 'Okullar', x: -807.4, z: -182.9 }, { ad: 'Göbekli kavşak', x: -1654.4, z: 789.9 }, { ad: 'Kuzey mahalleler', x: -545.1, z: -444.5 },
    ],
    dukkanlar: [{ ad: 'Çarşı Dükkânı 1', x: -104.5, z: -120.2 }, { ad: 'Çarşı Dükkânı 2', x: -20.0, z: -39.9 }, { ad: 'Çarşı Dükkânı 3', x: -173.2, z: -141.4 }],
    hizliDuraklar: [
      { id: 'carsi', ad: 'Tutak çarşısı', x: -58.6, z: -90.3, yon: -2.081, arac: true, not: 'Çarşı caddesi ve meydan' },
      { id: 'kopru', ad: 'Murat köprüsü', x: 71.4, z: 299.7, yon: -2.927, arac: true, not: 'Beyaz kuleli köprü, nehrin güney kıyısı' },
      { id: 'park', ad: 'Tepe parkı', x: 104.9, z: -403.5, yon: 1.798, arac: true, not: 'Bayraklı tepe, kasabaya bakar' },
      { id: 'okullar', ad: 'Okullar ve stat', x: -888.0, z: -171.3, yon: -1.417, arac: true, not: 'Kasabanın batısı' },
      { id: 'mezarlik', ad: 'Mezarlık kapısı', x: -548.4, z: -443.5, yon: 0.296, arac: true, not: 'Kemerli kapı' },
      { id: 'giris', ad: 'Göbekli kavşak', x: -1654.4, z: 789.9, yon: -0.611, arac: true, not: 'Çevre yolundan ilçe girişi' },
      { id: 'viyaduk', ad: 'Çevre yolu viyadüğü', x: -1006.6, z: -954.9, yon: -0.933, arac: true, not: 'Dere vadisinin üstünden geçen yol' },
    ],
    isAltYazi: { hal: 'Batı girişi · ürün taşıma', kis: 'Batı girişi · kış erzağı (4x4, yalnız kışın)', kurtarma: 'Doğu girişi · araç kurtarma (4x4 + vinç)' },
  },
};
// Hamur'un kapilar listesine eklenecek ikinci kapı
export const HAMUR_KAPISI = { hedef: 'tutak', x: -6033, z: 238, yon: -1, varis: { x: -5473, z: -106.6, yon: 2.424 } };
// önce yolu ve asfaltı değiştirenler; viyadük en sonda: kat düzeni ötekilerin yüzeyini de sarar
export const YAPILAR = [['giris', 'GIRIS'], ['kopru', 'KOPRU'], ['karsi', 'KARSI'], ['mezarlik', 'MEZAR'], ['cami', 'CAMI'], ['meydan', 'MEYDAN'], ['carsi', 'CARSI'], ['kamu', 'KAMU'], ['park', 'PARK'], ['viyaduk', 'VIYADUK']].map(([a, y]) => `import('./tutak-${a}.js').then((m) => ({ yer: m.${y}_YER, veri: m.${a}Veri, bos: m.${a}Bos, kur: m.${a}Kur }))`);
export const GRUP = ['tutak_giris', 'tutak_kopru', 'tutak_karsi', 'tutak_mezarlik', 'tutak_cami', 'tutak_meydan', 'tutak_carsi', 'tutak_kamu', 'tutak_park', 'tutak_viyaduk'];
