// Hangi ilçe açık? Oyun açılırken bir kez karar verilir; bütün veri yolları ve ilçeye özgü yerler buradan okunur. Bu dosyanın içe aktarması yoktur.
//   - Seçim sırası: adresteki ?ilce=merkez → son seçilen (localStorage) → Doğubayazıt.
//   - Doğubayazıt'ın verisi ornek/veri/ kökünde, öbür ilçelerinki ornek/veri/<ilçe>/ altında. İki ilçe aynı anda bellekte durmaz:
//     ilçe değişince sayfa yeni ilçeyle baştan yüklenir (telefon belleği). Para, araçlar, başarımlar ortak kayıtta kalır.
//   - Arabayla geçiş: ana yolun harita kenarında bir "kapı" var (kapilar). Araba kapıyı geçince öbür ilçe yüklenir, oyuncu orada aynı yolda,
//     aynı araçla devam eder (varis). Yeni ilçe yapılınca aradaki kapılar ona bağlanır (Diyadin, Taşlıçay ile Doğubayazıt arasına girecek).
//   - Yeni ilçe: ILCELER'e bir kayıt + giris.js'te acik: true. Yer tablosu: node araclar/ilce-yer.mjs <ilçe> …
// ilceYer(ad): Doğubayazıt'ta undefined döner (dosyadaki eski değer geçerli kalır: `ilceYer('galeri') ?? { … }`); başka ilçede tablodaki yer,
// tabloda yoksa haritanın çok dışında bir nokta (Doğubayazıt koordinatı asla başka ilçeye sızmaz).

const DEPO = 'agrida_ilce_v1', GECIS_DEPO = 'agrida_gecis_v1';
export const ILCELER = {
  dogubayazit: {
    ad: 'Doğubayazıt', veri: 'veri/', merkez: [-3950, -2860],
    kapilar: [{ hedef: 'taslicay', x: -39300, z: -9000, yon: -1, varis: { x: -38700, z: -9236.7, yon: 2.279 } }], // yon: haritadan çıkış yönü (x ekseninde)
  },
  merkez: {
    ad: 'Ağrı Merkez', veri: 'veri/merkez/', merkez: [100, 100],
    kapilar: [{ hedef: 'taslicay', x: 22600, z: 5634, yon: 1, varis: { x: 22000, z: 5356, yon: -1.571 } }], // ilçe sınırı (harita daha doğuya sürer)
    // yerler haritadan ve boş alan taramasından (araclar/ilce-yer.mjs); yon: yola bakış
    yer: {
      hedef: { x: 166.9, z: 106.2, ad: 'Yeni Merkez Camii' }, // iş yokken üstteki hedef (Doğubayazıt'ta İshak Paşa Sarayı)
      sinir: { x0: -35500, x1: 35500, z0: -33500, z1: 33500 },
      galeri: { x: -909.2, z: 142.4, yon: 3.132 }, taksiDuragi: { x: 266.7, z: 616.1, yon: 1.726 }, akaryakit: { x: -449.3, z: 1243.2, yon: 2.790 },
      cay: { x: 111.1, z: -31.8, yon: -0.366 }, simit: { x: 164.4, z: 57.3, yon: -1.786 }, bakkal: { x: 202.4, z: 220.9, yon: -2.685 },
      carsi: { x: 200, z: 110, ad: 'Ağrı çarşısı' }, hal: { x: 369.7, z: 425.2, yon: -1.097 }, kurtarma: { x: -1273.0, z: 836.2, yon: -0.406 },
      kavsaklar: [{ x: 180, z: 105.1, yon: 1.66, faz: 0 }, { x: 70.7, z: -214.5, yon: 2.985, faz: 8 }],
      duraklar: [
        { ad: 'Otogar Durağı', x: 235.4, z: 696.6, yon: 0.062 }, { ad: 'Çarşı Durağı', x: 93.5, z: 95.4, yon: 0.042 },
        { ad: 'Adliye Durağı', x: 62.1, z: 20.5, yon: -1.581 }, { ad: 'Hastane Durağı', x: 90.9, z: -258.5, yon: -3.055 },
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
    // Diyadin yapılınca doğu kapısı ona bağlanır; şimdilik Diyadin'in içinden geçip Doğubayazıt'ın kapısında biter
    kapilar: [{ hedef: 'merkez', x: -5900, z: -4271, yon: -1, varis: { x: -5300, z: -3821.5, yon: 0.586 } }, { hedef: 'dogubayazit', x: 25300, z: 3510, yon: 1, varis: { x: 24700, z: 3597.5, yon: -1.415 } }],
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
