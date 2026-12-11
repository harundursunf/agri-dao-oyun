// Üslup listesi. Sayfa: ?stil=<kod>  (canlıda 1–6 tuşları da üslup değiştirir)
export const STILLER = [
  { kod: 'lowpoly', ad: 'Low-poly düz renk', aciklama: 'Köşeli yüzler, düz renkler; şu anki hâl.', yukle: () => import('./lowpoly.js') },
  { kod: 'pastel', ad: 'Canlı oyun', aciklama: 'Yumuşak gölgeli, parlak ve temiz renkler; mobil oyun havası.', yukle: () => import('./pastel.js') },
  { kod: 'cizgi', ad: 'Çizgi film', aciklama: 'Kademeli gölge ve siyah kontur çizgileri.', yukle: () => import('./cizgi.js') },
  { kod: 'minyatur', ad: 'Minyatür', aciklama: 'Matrakçı minyatürü gibi: kâğıt zemin, kök boya renkleri, mürekkep çizgi.', yukle: () => import('./minyatur.js') },
  { kod: 'gercek', ad: 'Gerçekçi gündüz', aciklama: 'Fiziksel ışık, gerçek gök, pus, kodla üretilen yüzey dokusu.', yukle: () => import('./gercek.js') },
  { kod: 'aksam', ad: 'Gerçekçi ikindi', aciklama: 'Aynı gerçekçi çizim, alçak ve sıcak güneş, uzun gölgeler.', yukle: () => import('./aksam.js') },
  { kod: 'canli', ad: 'Canlı gerçekçi', aciklama: 'Parlak gün ışığı, canlı renkler, kodla kilit taşı/asfalt/sıva desenleri, ortam gölgesi.', yukle: () => import('./canli.js') },
];

// Seçilen üslubun denemeleri (1–6 tuşlarında yok; ?stil=<kod> ile açılır)
const V = (kod, ad, aciklama, ad2) => ({ kod, ad, aciklama, yukle: () => import('./aksam-varyantlar.js').then((m) => ({ default: m[ad2] })) });
export const VARYANTLAR = [
  V('aksam-a', '6a · Şimdiki', 'Karşılaştırma için şimdiki hâli.', 'simdiki'),
  V('aksam-b', '6b · Daha canlı', 'Doygun renkler, sıcak sıvalar, pas-kırmızı çatılar; renkleri koruyan ton eşleme.', 'canli'),
  V('aksam-c', '6c · Altın saat', 'Güneş daha alçakta, turuncu ışık, uzun gölgeler, sıcak pus.', 'altin'),
  V('aksam-d', '6d · Berrak hava', 'Az pus, keskin uzak dağlar, net gölgeler.', 'berrak'),
  V('aksam-e', '6e · Sinematik', 'Derin gök, güçlü gölge, film tonu.', 'sinema'),
];
export const TUM_STILLER = [...STILLER, ...VARYANTLAR];
