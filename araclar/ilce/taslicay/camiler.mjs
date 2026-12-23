// Taşlıçay'ın camileri: yer ve biçim uydudan, renk videolardan (biçim: araclar/ilce/merkez/camiler.mjs, işleyen: araclar/ilce-cami.mjs). Adlar yazılı kaynakta bulunamadı, yeriyle anılıyor.
export const CAMILER = [
  { ad: 'Kubbeli cami (-335,-354)', parca: 'guneybati', sil: [341], dam: [[-339.4, -363.8], [-325.3, -361], [-328.1, -344.4], [-341.9, -347.5]], tip: 'cami', yuk: 6.5, kubbe: 7.5, minareYuk: 20, renk: '#aeb4b4', kubbeRenk: '#aab2b4', cephe: '#b9c6cf' }, // minare ≈ (-339,-365)
  { ad: 'Çarşı camisi (-54,-122)', parca: 'guneybati', dam: [[-62.5, -131], [-45, -131], [-46, -112], [-63, -114]], tip: 'cati', yuk: 8.5, minareYuk: 30, minareYer: [-63, -131], renk: '#5b4438', cephe: '#cdbfae' }, // kahverengi kırma çatı, tuğla görünümlü uzun minare
  { ad: 'Güney camisi (-90,350)', parca: 'guney', sil: [205], dam: [[-93.1, 325], [-81.7, 326], [-82.6, 341], [-94.2, 339.5]], tip: 'cati', yuk: 6, minareYuk: 18, renk: '#b9443a', cephe: '#bcd0d8', // a videosu 125. sn; minare boyu tahmin
    ekle: ['2 k -93.5,340.5 -84.4,341.7 -85,361 -96.8,359 | #b9443a | {"cephe":"#dccdb4"}', '1 k -84.9,356.6 -77.2,357.5 -77.2,361 -85,361 | #b9443a | {"cephe":"#dccdb4"}'] },
  { ad: 'D100 camisi (203,-434)', parca: 'carsi-dogu', sil: [161, 1086, 204], dam: [[196.4, -441.5], [212, -441], [209.5, -424.5], [193.5, -428]], tip: 'cami', yuk: 8, kubbe: 11.5, minareYuk: 28, minareYer: [194.3, -445.5], renk: '#b9bdb8', kubbeRenk: '#c3c7c4', cephe: '#8fae9a' }, // yeşil duvar, açık gri kubbe; iki minare de kuzey köşelerinde
  { ad: 'D100 camisi ikinci minare', parca: 'carsi-dogu', dam: [[196.4, -441.5], [212, -441], [209.5, -424.5], [193.5, -428]], tip: 'kaide', yuk: 8, minareYuk: 28, minareYer: [212, -441.5], cephe: '#8fae9a' },
  { ad: 'Güneydoğu camisi (115,234)', parca: 'guneydogu', dam: [[111.4, 220.9], [123.8, 224.1], [121.6, 244.6], [105.3, 242.8]], tip: 'kaide', yuk: 6, minareYuk: 31, minareYer: [110.7, 225], cephe: '#cfc4ad' }, // gövdesi parçada çizili; yalnız minare
];
