// Ağrı Merkez'in harita ayarı (araclar/ilce-*.mjs okur). Yeni ilçe için bu dosyanın benzeri yazılır: araclar/ilce/<kod>.mjs
// Dünya: x = (boylam − lon0) × mlon, z = −(enlem − lat0) × mlat; kuzey −z, doğu +x, birim metre.
export default {
  kod: 'merkez', ad: 'Ağrı Merkez',
  lat0: 39.72, lon0: 43.05, mlat: 111030, mlon: 85741, // 39,72° enlemde 1° = metre (WGS84)
  // ince arazi: şehir, batıda üniversite ve otogar, güneyde havalimanı (Doğubayazıt'ınkiyle aynı hücre sayısı)
  yakin: { x0: -5900, x1: 4500, z0: -3300, z1: 8500, adim: 16 },
  // kaba arazi: 36 km çevre; doğuda Taşlıçay'a, batıda Eleşkirt ovasına kadar
  uzak: { x0: -36000, x1: 36000, z0: -34000, z1: 34000, adim: 200 },
  dem: [ // öncelik sırasıyla; N40'ın doğusunda GLO-30 yayımlanmıyor, orası GLO-90 (yalnız uzak dağlar)
    'C:/agrioyun/araclar/onbellek/dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif',
    'ciktilar/onbellek/merkez/dem/N39E042_30.tif',
    'ciktilar/onbellek/merkez/dem/N40_E042_90.tif', 'ciktilar/onbellek/merkez/dem/N40_E043_90.tif',
  ],
  ortu: 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif',
  msBina: ['C:/agrioyun/araclar/onbellek/ms-binalar/tr-122111121.csv.gz', 'ciktilar/onbellek/merkez/ms/tr-122111103.csv.gz', 'ciktilar/onbellek/merkez/ms/tr-122111120.csv.gz'], // kuzey (enlem > 39,91) ve batı (boylam < 42,89) köyleri ayrı parçada
  osm: 'ciktilar/onbellek/merkez/sehir.json',
  // uydu görüntüsü dik değil: dam, yüksekliğin k katı kadar (aci + 90°) yönüne kaymış; pencere sıralarından ölçüldü (kat başına 1,87 m güneybatıya).
  // golge: dam kenarından kuzeye koyu görünen boy (kuzey duvarı + gölge) / yükseklik. tabanKay: hazır tabanların ortalama düzeltmesi (m), yola taşan bina sayısını en aza indiren değer
  egiklik: { aci: 38, k: 0.62 }, golge: 1.08, tabanKay: { ms: [3.5, -1], osm: [1.5, 0] },
  // zemin katı dükkân olan caddeler (videolardan); Cumhuriyet yaya caddesidir ama cephesi sokak sayılır
  carsiCadde: ['Cumhuriyet Caddesi', 'Eski Van Caddesi', 'Yeni Van Caddesi', 'Ağrı - Kağızman Yolu', 'Hanibaba Bulvarı'],
  carsi: { ad: 'Ağrı çarşısı', kutu: [-350, -450, 500, 550] }, // kaldırım, dükkân ve sokak donatısı sık olan bölge (veri/<ilçe>/bolgeler.json)
  carsiKat: 1, // çarşının eski dükkânları tek katlı; dükkân cephesi onlara da verilir
  // köyler (araclar/ilce-koy.mjs): yalnız ilçe sınırının içindekiler; ana yollar kaba arazinin sonuna kadar
  koy: { sinir: 'Ağrı Merkez', osm: ['koy.json', 'koy-yol.json', 'koy-ek.json'].map((f) => 'ciktilar/onbellek/merkez/' + f) },
  // OSM'de adı olmayan caddeler: ad videolardaki yazılardan (ciktilar/agri-merkez/VIDEO-NOTLARI.md), yeri uydudan. tol: çizgiye en çok uzaklık (m)
  cadde: [
    { ad: 'Yeni Van Caddesi', tol: 16, p: [-108, 1300, -60, 900, 48, 112] },
    { ad: 'Eski Van Caddesi', tol: 14, p: [130, 106, 117, 232, 131, 262, 181, 362, 275, 612, 350, 750, 500, 1037, 612, 1312] },
    { ad: 'Hanibaba Bulvarı', tol: 13, p: [-890, 123, -673, 121.5, -498, 119, -347, 117.5, -274, 117, -250, 117] }, // doğu yarısı OSM'de adlı; batı yarısının adı stadyumun adresinden
    { ad: 'Cumhuriyet Caddesi', tol: 9, s: 'yaya', g: 11, p: [140, 97, 186, -10, 235, -147] }, // araba girmez; kuzey ucu videodaki yürüme süresinden (±40 m)
  ],
  // nehirler (OSM adıyla; genişlikler uydudan ölçüldü, m): su = su yüzü, yatak = çakıllı yatakla birlikte en çok, derin = su yükselti verisindekinden ne kadar alçak (30 m'lik veri dar kanalın dibini göremez). Sıra: önce ana kol, sonra ona dökülenler
  nehir: [
    { ad: 'Murat Nehri', su: 26, yatak: 64 },
    { ad: 'Şeriyan Çayı', su: 16, yatak: 44 },
    { ad: 'Taşlı Çay', su: 24, yatak: 34, derin: 1.6 }, // şehir içinde iki yanı duvarlı kanal
    { ad: 'Küpkıran Çayı', su: 12, yatak: 26, derin: 0.8 },
    { ad: 'Tükenmez Çayı', su: 7, yatak: 14 },
  ],
  // yolu kesen hazır tabanlar (uyduya bakıldı, 24 Aralık): null = çizilmez, dizi = kısaltılmış taban
  binaDuzelt: {
    'm-974_3120': null, 'm-838_3225': null, // bina değil, toprak yolun kendisi
    'm-4821_6199': null, 'm18_-2841': null, // yolun içinde kalan küçük kulübe / araç
    o468341167: null, o376702846: null, // akaryakıt istasyonunun sundurması: altından geçilir, kapalı bina olamaz
    'm-4494_6378': [-4508.5, 6390.1, -4505.3, 6391, -4498.3, 6387.6, -4497.8, 6385.9, -4496, 6386.4, -4490.5, 6383.7, -4489.2, 6379.2, -4487.1, 6379.8, -4484.9, 6372.4, -4487.9, 6371.6, -4486.6, 6367.1, -4494.7, 6364.8, -4496.6, 6371.2, -4502.5, 6369.5], // köşesi avludan geçen yola taşıyordu
    o568478470: null, // havalimanı girişindeki kontrol noktasının sundurması: iki yön de altından geçer, kapalı bina yolu kapatıyordu
    // haritadaki taban komşu yolun üstüne taşıyordu, o kenarı geri çekildi
    o689211632: [-1436.7, 80.9, -1427.8, 80.5, -1427.8, 107.7, -1435.8, 108.1, -1435.9, 105.5],
    o689211613: [-1439.5, 20.1, -1427.6, 20.3, -1427.6, 43.9, -1439.8, 43.7],
    o689211615: [-1436.8, -15.5, -1427.6, -15.5, -1427.6, 12.8, -1436.9, 12.8],
    o689211633: [-1600.8, -12.3, -1600.2, 15.5, -1575.6, 14.9, -1575.6, -12.9],
    o689211637: [-1575.2, 20.4, -1575.2, 46.6, -1599, 46.7, -1599.1, 20.5],
  },
  kopruYok: [902268398, 902268399], // havalimanı terminalinin önündeki rampalar haritada köprü yazılı; uyduda dolgu üstünde (duz.mjs), altında su yok
  yerDuzelt: { n7010470507: [-1651, 238], n4894230621: [-1668, 206] }, // OSM noktası yanlış yerde: Öğretmenevi ve Milli Eğitim (video + uydu)
  baslangic: { x: -1120, z: 123.4, yon: Math.PI / 2 }, // Millet Bahçesi'nin önü, doğuya (şehre) bakar
};
