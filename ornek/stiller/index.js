// Üslup listesi. Sayfa: ?stil=<kod>  (canlıda 1–6 tuşları da üslup değiştirir)
export const STILLER = [
  { kod: 'lowpoly', ad: 'Low-poly düz renk', aciklama: 'Köşeli yüzler, düz renkler; şu anki hâl.', yukle: () => import('./lowpoly.js') },
  { kod: 'pastel', ad: 'Canlı oyun', aciklama: 'Yumuşak gölgeli, parlak ve temiz renkler; mobil oyun havası.', yukle: () => import('./pastel.js') },
  { kod: 'cizgi', ad: 'Çizgi film', aciklama: 'Kademeli gölge ve siyah kontur çizgileri.', yukle: () => import('./cizgi.js') },
  { kod: 'minyatur', ad: 'Minyatür', aciklama: 'Matrakçı minyatürü gibi: kâğıt zemin, kök boya renkleri, mürekkep çizgi.', yukle: () => import('./minyatur.js') },
  { kod: 'gercek', ad: 'Gerçekçi gündüz', aciklama: 'Fiziksel ışık, gerçek gök, pus, kodla üretilen yüzey dokusu.', yukle: () => import('./gercek.js') },
  { kod: 'aksam', ad: 'Gerçekçi ikindi', aciklama: 'Aynı gerçekçi çizim, alçak ve sıcak güneş, uzun gölgeler.', yukle: () => import('./aksam.js') },
];
