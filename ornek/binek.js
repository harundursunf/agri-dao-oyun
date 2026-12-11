// Kodla üretilen at, katır ve eşek modelleri (üçü ayrı boy/oran/renk; dört eklemli bacak, boyun/baş,
// kulak oranı, yele, kuyruk, eyer/semer; yürüme/tırıs/dörtnala animasyonu; harici model/resim yok).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

function mat(renk) {
  return AYAR.malzeme?.('bina', { color: renk }, THREE) ?? new THREE.MeshLambertMaterial({ color: renk });
}

export function binekOlustur(tur = 'at', renkHex = null) {
  const esek = tur === 'esek';
  const katir = tur === 'katir';
  // Üçü ayrı boy/oran/renk: at (1.0), katır (0.91, eşekten iri ve uzun kulaklı, dağ yük hayvanı), eşek (0.78)
  const olcek = esek ? 0.78 : katir ? 0.91 : 1.0;

  const anaRenk = renkHex ?? (esek ? '#7d7a74' : katir ? '#5e4332' : '#6c3b23');
  const koyuRenk = esek ? '#2a2826' : katir ? '#231914' : '#1e1612';
  const acikRenk = esek ? '#bcb6aa' : katir ? '#9c836c' : '#8a5234';
  const eyerRenk = esek ? '#8f482b' : katir ? '#63351f' : '#3a2315';
  const keceRenk = esek ? '#c4923f' : katir ? '#9e3e28' : '#962b22';

  const anaM = mat(anaRenk);
  const koyuM = mat(koyuRenk);
  const acikM = mat(acikRenk);
  const eyerM = mat(eyerRenk);
  const keceM = mat(keceRenk);
  const toynakM = mat('#1d1b1a');

  const grup = new THREE.Group();
  grup.name = esek ? 'esek' : katir ? 'katir' : 'at';
  grup.rotation.order = 'YXZ';

  const kok = new THREE.Group();
  kok.scale.setScalar(olcek);
  grup.add(kok);

  const ekle = (geo, m, x, y, z, ust = kok, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    ust.add(mesh);
    return mesh;
  };

  // Gövde grubu (yürürken/koşarken hafif yaylanır)
  const govde = new THREE.Group();
  govde.position.set(0, 1.24, 0);
  kok.add(govde);

  // Ana gövde (göğüs + karın + sağrı)
  ekle(new THREE.CylinderGeometry(0.28, 0.27, 1.18, 10).rotateX(Math.PI / 2), anaM, 0, 0, 0, govde);
  ekle(new THREE.SphereGeometry(0.28, 10, 8), anaM, 0, 0.01, 0.56, govde); // göğüs
  ekle(new THREE.SphereGeometry(0.275, 10, 8), anaM, 0, 0.02, -0.56, govde); // sağrı
  if (esek || katir) {
    // Eşek ve katır açık karın altı
    ekle(new THREE.CylinderGeometry(0.21, 0.21, 0.95, 8).rotateX(Math.PI / 2), acikM, 0, -0.10, 0, govde);
  }

  // Eyer (at) / dağ yük semeri (katır) / kilimli semer (eşek)
  ekle(new THREE.BoxGeometry(0.58, 0.08, 0.66), keceM, 0, 0.27, -0.02, govde);
  ekle(new THREE.BoxGeometry(0.46, 0.12, 0.52), eyerM, 0, 0.32, -0.02, govde);
  if (!esek && !katir) {
    // At eyeri ön/arka kaşı
    ekle(new THREE.BoxGeometry(0.38, 0.11, 0.09), eyerM, 0, 0.40, 0.20, govde);
    ekle(new THREE.BoxGeometry(0.42, 0.12, 0.10), eyerM, 0, 0.41, -0.24, govde);
  } else {
    // Eşek/katır dağ heybesi (katırda daha iri ikmal heybesi)
    for (const yan of [-0.31, 0.31]) {
      ekle(new THREE.BoxGeometry(katir ? 0.15 : 0.12, katir ? 0.38 : 0.32, katir ? 0.44 : 0.36), keceM, yan, 0.06, -0.12, govde);
    }
  }

  // Boyun ve baş grubu
  const boyun = new THREE.Group();
  boyun.position.set(0, 0.14, 0.66);
  govde.add(boyun);

  ekle(new THREE.CylinderGeometry(0.12, 0.19, 0.72, 8), anaM, 0, 0.26, 0.18, boyun, 0.56);
  // Yele (boyun sırtında 5 koyu tutam)
  const yeleSay = esek ? 4 : 6;
  for (let i = 0; i < yeleSay; i++) {
    const t = i / (yeleSay - 1);
    ekle(
      new THREE.BoxGeometry(0.06, esek ? 0.11 : 0.16, 0.12),
      koyuM,
      0, 0.08 + t * 0.48, 0.0 + t * 0.28,
      boyun, 0.56,
    );
  }

  // Baş ve burun
  const bas = new THREE.Group();
  bas.position.set(0, 0.56, 0.36);
  boyun.add(bas);

  ekle(new THREE.BoxGeometry(0.20, 0.22, 0.34), anaM, 0, 0, 0.04, bas, 0.35);
  ekle(new THREE.BoxGeometry(0.15, 0.15, 0.28), esek || katir ? acikM : anaM, 0, -0.10, 0.26, bas, 0.35);
  // Gözler
  for (const gx of [-0.105, 0.105]) {
    ekle(new THREE.SphereGeometry(0.024, 6, 6), koyuM, gx, 0.04, 0.11, bas);
  }
  // Kulaklar (eşek ve katırda belirgin uzun kulaklar; at kısa sivri kulak)
  const kulakBoy = esek ? 0.38 : katir ? 0.34 : 0.16;
  for (const yan of [-1, 1]) {
    ekle(
      new THREE.ConeGeometry(esek || katir ? 0.054 : 0.042, kulakBoy, 5),
      anaM,
      yan * 0.085, 0.14 + kulakBoy * 0.38, -0.04,
      bas, -0.15, 0, -yan * (esek ? 0.28 : katir ? 0.22 : 0.14),
    );
  }
  // Yular / dizgin kayışı
  ekle(new THREE.BoxGeometry(0.17, 0.04, 0.05), eyerM, 0, -0.12, 0.32, bas, 0.35);

  // Kuyruk
  const kuyruk = new THREE.Group();
  kuyruk.position.set(0, 0.12, -0.78);
  govde.add(kuyruk);
  if (esek) {
    ekle(new THREE.CylinderGeometry(0.028, 0.022, 0.55, 6), anaM, 0, -0.26, -0.05, kuyruk, -0.2);
    ekle(new THREE.ConeGeometry(0.065, 0.18, 6), koyuM, 0, -0.56, -0.11, kuyruk, Math.PI - 0.2);
  } else {
    ekle(new THREE.CylinderGeometry(0.055, 0.08, 0.78, 7), koyuM, 0, -0.36, -0.08, kuyruk, -0.22);
  }

  // 4 eklemli bacak (üst + alt + toynak)
  const bacakYap = (bx, bz) => {
    const ust = new THREE.Group();
    ust.position.set(bx, 1.08, bz);
    kok.add(ust);
    ekle(new THREE.CylinderGeometry(0.082, 0.064, 0.56, 7), anaM, 0, -0.26, 0, ust);

    const alt = new THREE.Group();
    alt.position.set(0, -0.52, 0);
    ust.add(alt);
    ekle(new THREE.CylinderGeometry(0.056, 0.046, 0.48, 7), anaM, 0, -0.24, 0, alt);
    ekle(new THREE.CylinderGeometry(0.052, 0.062, 0.10, 7), toynakM, 0, -0.50, 0.01, alt);
    return { ust, alt };
  };

  const bacaklar = {
    solOn: bacakYap(0.18, 0.50),
    sagOn: bacakYap(-0.18, 0.50),
    solArka: bacakYap(0.18, -0.52),
    sagArka: bacakYap(-0.18, -0.52),
  };

  let faz = Math.random() * Math.PI * 2;
  let kuyrukFaz = Math.random() * 10;

  function animasyon(dt, { hiz = 0, adimCb = null } = {}) {
    kuyrukFaz += dt;
    const onceki = Math.floor(faz / Math.PI);
    const v = Math.abs(hiz);
    if (v > 0.18) {
      const dortnala = v > (esek ? 5.6 : 7.4);
      const tiris = !dortnala && v > 3.2;
      const frek = dortnala ? 12.5 : tiris ? 9.2 : 4.8 + v * 1.1;
      faz += dt * frek;
      const sal = dortnala ? 0.62 : tiris ? 0.44 : Math.min(0.34, v * 0.12);

      let aSO, aSA, aAO, aAA;
      if (dortnala) {
        // Dörtnala: ön çift birlikte, arka çift ters fazda
        aSO = Math.sin(faz) * sal;
        aSA = Math.sin(faz + 0.35) * sal;
        aAO = Math.sin(faz + Math.PI) * sal;
        aAA = Math.sin(faz + Math.PI + 0.35) * sal;
      } else {
        // Yürüme / tırıs: çapraz eşleşme
        aSO = Math.sin(faz) * sal;
        aAA = Math.sin(faz + (tiris ? 0.05 : 0.65)) * sal;
        aSA = Math.sin(faz + Math.PI) * sal;
        aAO = Math.sin(faz + Math.PI + (tiris ? 0.05 : 0.65)) * sal;
      }

      bacaklar.solOn.ust.rotation.x = aSO;
      bacaklar.sagOn.ust.rotation.x = aSA;
      bacaklar.solArka.ust.rotation.x = aAO;
      bacaklar.sagArka.ust.rotation.x = aAA;
      // Diz kırılması (öne salınırken hafif bükülür)
      bacaklar.solOn.alt.rotation.x = Math.max(0, -aSO) * 0.7;
      bacaklar.sagOn.alt.rotation.x = Math.max(0, -aSA) * 0.7;
      bacaklar.solArka.alt.rotation.x = -Math.max(0, aAO) * 0.5;
      bacaklar.sagArka.alt.rotation.x = -Math.max(0, aAA) * 0.5;

      // Gövde yaylanması ve boyun hareketi
      govde.position.y = 1.24 + Math.abs(Math.sin(faz)) * (dortnala ? 0.10 : 0.045);
      boyun.rotation.x = Math.sin(faz) * (dortnala ? 0.14 : 0.06);
      kuyruk.rotation.x = 0.25 + (dortnala ? 0.45 : 0.15);
      kuyruk.rotation.z = Math.sin(kuyrukFaz * 4) * 0.14;

      if (adimCb && Math.floor(faz / Math.PI) !== onceki) adimCb(dortnala || tiris);
    } else {
      const s = Math.min(1, dt * 8);
      for (const b of Object.values(bacaklar)) {
        b.ust.rotation.x *= 1 - s;
        b.alt.rotation.x *= 1 - s;
      }
      govde.position.y = 1.24 + Math.sin(kuyrukFaz * 1.8) * 0.012;
      boyun.rotation.x = Math.sin(kuyrukFaz * 1.1) * 0.045;
      kuyruk.rotation.x = 0.08;
      kuyruk.rotation.z = Math.sin(kuyrukFaz * 2.4) * 0.18;
    }
  }

  return {
    grup,
    tur,
    ad: esek ? 'Eşek' : katir ? 'Katır' : 'At',
    hizYuru: esek ? 3.2 : katir ? 3.8 : 4.2,
    hizTiris: esek ? 5.2 : katir ? 6.4 : 7.4,
    hizDortnala: esek ? 7.6 : katir ? 9.4 : 11.8,
    biniciY: 1.56 * olcek,
    animasyon,
  };
}
