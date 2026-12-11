// 6. Gerçekçi ikindi: 5 ile aynı malzeme ve doku; güneş alçak ve batı-güneybatıda, ışık sıcak, gölgeler uzun.
import gercek from './gercek.js';
import { gokKur } from './ortak.js';

export default {
  ...gercek,
  ad: 'Gerçekçi ikindi',
  ortam(o) {
    gokKur(o, { yukseklik: 13, azimut: 252, bulaniklik: 4.5, rayleigh: 1.6, mie: 0.006, mieG: 0.85, pozlama: 0.72, gunesGucu: 2.8, gunesRengi: '#ffcf9e', ortamGucu: 0.85, sis: '#d4c2a9', sisYogunluk: 2.3e-5 });
    o.gunes.shadow.radius = 2;
  },
};
