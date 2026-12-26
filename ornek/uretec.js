// Uzun kurulum işleri üreteç (function*) olarak yazılır: ara yerlerde { nefes } verir. Oyun açılışı (sahne.js dunyaKurIsciyle) orada
// ekranı tazeler (yükleniyor çubuğu donmaz), öbür kullanıcılar (deneme betikleri, düzenleyici) sonunaDek ile durmadan koşar. Sonuç aynı.
export const sonunaDek = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
export const NEFES = { nefes: true };
