// Eleşkirt kasabasının büyük cami dışındaki camileri: yer, çatı ve minare uydudan, renkler 2026 havadan videosundan (biçim: araclar/ilce/taslicay/camiler.mjs, işleyen: araclar/ilce-cami.mjs).
// Adları bilinmiyor, yeriyle anılıyor. Minare boyu iki ölçüden: görünen boy / 0,46 ve kuzey gölgesi / 0,73. Büyük camiyi ornek/eleskirt-cami.js çizer.
export const CAMILER = [
  // beyaz-gri metal kubbe (yarıçap 5,5 m); minare batı duvarının ortasında, uydudaki tabanı (75,2, 208): köşeye değil oraya, duvarın içine saklanan küçük kaideyle konur
  { ad: 'Çarşı camisi (80,211)', parca: 'carsi', esil: [[80, 211]], dam: [[74, 202.8], [90, 204.3], [87.2, 220.7], [72.8, 220.6]], tip: 'cami', yuk: 6, kubbe: 11, minare: 0, renk: '#8fa0a6', kubbeRenk: '#c9ced0', cephe: '#ddd6c6',
    ekle: ['1 d 80.1,213.3 76.6,213.3 76.6,209.4 80.1,209.4 | #8fa0a6 | {"tur":"cami","katYuk":2,"kubbe":2,"kubbeRenk":"#c9ced0","minare":1,"minareYuk":28,"cephe":"#cdb892","dukkan":false,"pencere":false,"zeminde":1}'] },
  // büyük caminin 85 m kuzeyinde: tek katlı, kırma sac çatılı (uyduda gri, 2026 videosunda pas kırmızısı), kuzeybatı köşesinde sarı taş/tuğla minare
  { ad: 'Kuzey camisi (-32,-9)', parca: 'fatih', sil: [228], dam: [[-38.4, -18.9], [-23.7, -18.2], [-25, 0.3], [-39.8, -0.4]], tip: 'cati', yuk: 6, minareYuk: 32, minareYer: [-34, -19.5], renk: '#7d4238', cephe: '#d8c39a' },
  // gri metal kubbe (yarıçap 5,3 m), pembe-bej duvar; minare kuzeybatı köşesinde
  { ad: 'Doğu camisi (1293,306)', parca: 'dogu-uc', sil: [132], dam: [[1285.5, 297], [1300, 297.5], [1299.5, 314.3], [1284.9, 313.8]], tip: 'cami', yuk: 6, kubbe: 10.6, minareYuk: 26, minareYer: [1287, 299], renk: '#9fb0b2', kubbeRenk: '#aeb6b8', cephe: '#e0cbb6' },
  // beyaz minareli, kırma çatılı (uyduda gri-bej, 2026 videosunda kiremit rengi); minare kuzeybatı köşesinde
  { ad: 'Stat camisi (558,364)', parca: 'stat', sil: [63], dam: [[553.5, 356], [562.5, 356], [562.5, 371.5], [553, 371.5]], tip: 'cati', yuk: 6, minareYuk: 26, minareYer: [556.7, 357.2], renk: '#b5533a', cephe: '#e6dfd0' },
  // Yığıntaş: gri kubbe (yarıçap 3,5 m); kuzey kenarındaki 2-3 küçük kubbe çizilmedi
  { ad: 'Yığıntaş camisi (2303,-1738)', parca: 'yigintas', esil: [[2302, -1738]], dam: [[2297, -1747], [2309.3, -1744.1], [2306.2, -1729.9], [2295.2, -1732.1]], tip: 'cami', yuk: 6, kubbe: 7, minareYuk: 25, minareYer: [2300, -1747], renk: '#d9d9d4', kubbeRenk: '#c3c8ca', cephe: '#ebe5d6' },
];
