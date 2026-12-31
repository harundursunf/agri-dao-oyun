// Doğubayazıt'ın ara sokaklarının ve İshakpaşa yolunun kenarı (ilçe yapıları gibi yüklenir: ilce.js). İlk kayıt yalnız veri: sokakların kaldırım, etek ve
// yüzey bayrakları (sokak-veri.js). Öbürleri yaklaşınca kurulur.
import { sokakVeri } from './sokak-veri.js';
import { ISHAKPASA_BOLUM } from './sokak-ishakpasa.js';
import { SARAY_YOLU_BOLUM } from './saray-yolu.js';
import { esyaYukle } from './sokak-yasam.js';

export const SOKAK_KENAR = [
  { yer: [], veri: async (sehir) => { sokakVeri(sehir);  await esyaYukle(); } }, // eşya biçimleri sokaktan önce hazır olsun
  ...ISHAKPASA_BOLUM,
  ...SARAY_YOLU_BOLUM, // düz bölümün bittiği yerden saraya çıkan yokuş
];
