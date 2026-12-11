# Üslup (stil) arayüzü

Her üslup `ornek/stiller/<kod>.js` dosyasıdır ve `export default` ile bir nesne verir. Hepsi isteğe bağlıdır;
boş nesne = varsayılan (low-poly) çizim. Liste: `index.js`. Sayfa: `?stil=<kod>`.

```js
export default {
  ad: 'Çizgi film',

  // 1) Renkler. Verilmeyen anahtar varsayılan kalır (varsayılanlar: sahne.js VARSAYILAN_PALET).
  palet: {
    arazi: { yesil, bozkir, kahve, kaya, gri, kar },          // araziRengi'nin kullandığı renkler
    yol: { ana, ara, sokak, servis, toprak, tas }, su, cizgi, // cizgi: ana yoldaki kesik orta çizgi
    cephe: ['#..', ...], cati: ['#..', ...],                  // bina duvar ve çatı renkleri (rastgele seçilir)
    tas, tasCati,                                             // tarihî yapılar ve saray
    kavakGovde, kavakTac,
    araba: { govde, cam, krom, far, farIsik, stop, stopIsik, lastik, jant },
  },

  // 2) Arazi boyaması (köşe başına). h: rakım (m), tan: eğim (dikey/yatay), r: 0..1 konuma bağlı sayı,
  //    c: THREE.Color (doldur ve döndür). Yoksa sahne.js'teki araziRengi kullanılır.
  araziRengi(h, tan, r, c) { return c; },

  // 3) Malzemeler. tur: 'arazi' | 'yol' | 'bina' | 'agac' | 'araba'. oz: varsayılan özellikler
  //    (ör. { vertexColors: true, flatShading: true }; bina'da map = pencere dokusu). Malzeme döndür ya da null.
  malzeme(tur, oz, THREE) { return new THREE.MeshToonMaterial({ ...oz }); },

  // 4) Ortam: dünya kurulduktan sonra bir kez çağrılır (async olabilir).
  //    o = { THREE, renderer, sahne, kamera, gunes, hemi, gok, GUNES, ufuk, dunya }
  //    gunes: DirectionalLight (gölgeli), hemi: HemisphereLight, gok: varsayılan gök kubbesi (Mesh),
  //    GUNES: güneş yönü (Vector3, değiştirilebilir), dunya.gruplar: { arazi:[], yol:[], bina:[], saray, agac, araba, isik }
  //    Son işlem için o.ciz = (sahne, kamera) => {...} ver (ör. OutlineEffect.render).
  async ortam(o) {},
};
```

Eklentiler `three/addons/...` ile alınır (ör. `import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js'`).
Ortak yardımcılar: `stiller/ortak.js` (`dokuEkle`: malzemeye kodla yüzey dokusu, `gokKur`: fiziksel gök + ortam ışığı).

Denetim: `?foto&stil=<kod>&gorus=saray|yol|sokak` arayüzsüz sabit kare verir; hazır olunca `<html data-hazir>`.
