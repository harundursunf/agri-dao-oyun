// Gerçekçi oranlı at, katır ve eşek modelleri (Görev X — kodla, harici model/resim yok):
//   - Gerçekçi anatomi: güçlü göğüs, kemerli kaslı boyun, cidago, eğimli baş + burun/delikler,
//     türüne özgü kulak oranları, çok katmanlı yele ve kuyruk, diz/eklem + incik + koyu toynaklar
//   - Deri eyer/semer + kilim örtü + üzengi kayışları ve metal üzengiler + yular/dizgin + dağ heybesi (katırda ikmal yükü)
//   - Doğal yürüme (4 vuruş), tırıs (çapraz) ve dörtnala (havada süzülme + boyun yaylanması) animasyonu
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

function mat(renk, ek = {}) {
  if (AYAR.malzeme) return AYAR.malzeme('bina', { color: renk, roughness: 0.78, ...ek }, THREE);
  return new THREE.MeshLambertMaterial({ color: renk });
}

export function binekOlustur(tur = 'at', renkHex = null, { yuklu = false } = {}) {
  const esek = tur === 'esek';
  const katir = tur === 'katir';
  // Gerçekçi cidago oranları: at (~1.52 m), katır (~1.38 m), eşek (~1.16 m)
  const olcek = esek ? 0.77 : katir ? 0.91 : 1.0;

  const anaRenk = renkHex ?? (esek ? '#7d7973' : katir ? '#5d4230' : '#6c3920');
  const koyuRenk = esek ? '#272523' : katir ? '#221813' : '#1b1410';
  const acikRenk = esek ? '#c4bdb0' : katir ? '#9c836a' : '#8d5333';
  const eyerRenk = esek ? '#7a3f24' : katir ? '#522c18' : '#3b2113';
  const keceRenk = esek ? '#c4903c' : katir ? '#a03b25' : '#8f251e';

  const anaM = mat(anaRenk);
  const koyuM = mat(koyuRenk, { roughness: 0.85 });
  const acikM = mat(acikRenk);
  const eyerM = mat(eyerRenk, { roughness: 0.55 });
  const keceM = mat(keceRenk, { roughness: 0.92 });
  const toynakM = mat('#191716', { roughness: 0.42 });
  const metalM = mat('#b8bec4', { roughness: 0.28, metalness: 0.72 });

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

  // ---- Gövde (göğüs, kaburga fıçısı, cidago, yuvarlak sağrı) ----
  const govde = new THREE.Group();
  govde.position.set(0, 1.28, 0);
  kok.add(govde);

  const fici = ekle(new THREE.CylinderGeometry(0.285, 0.265, 1.24, 12).rotateX(Math.PI / 2), anaM, 0, -0.02, 0, govde);
  fici.scale.set(0.92, 1.08, 1.0);
  const gogus = ekle(new THREE.SphereGeometry(0.30, 12, 10), anaM, 0, 0.01, 0.56, govde);
  gogus.scale.set(0.92, 1.06, 1.04);
  const sagri = ekle(new THREE.SphereGeometry(0.295, 12, 10), anaM, 0, 0.04, -0.58, govde);
  sagri.scale.set(0.94, 1.05, 1.12);
  // Cidago (omuz üstü çıkıntı)
  ekle(new THREE.SphereGeometry(0.20, 10, 8), anaM, 0, 0.20, 0.42, govde).scale.set(0.88, 0.9, 1.2);
  if (esek || katir) {
    ekle(new THREE.CylinderGeometry(0.21, 0.20, 0.96, 8).rotateX(Math.PI / 2), acikM, 0, -0.14, 0, govde);
  }

  // ---- Deri eyer / dağ semeri + kilim + kolan + metal üzengiler + heybe ----
  ekle(new THREE.BoxGeometry(0.56, 0.07, 0.72), keceM, 0, 0.27, -0.04, govde); // dokuma kilim örtü
  ekle(new THREE.BoxGeometry(0.54, 0.52, 0.12), eyerM, 0, 0.02, 0.18, govde); // karın kolanı
  ekle(new THREE.BoxGeometry(0.44, 0.10, 0.54), eyerM, 0, 0.32, -0.04, govde); // eyer oturağı
  if (!esek && !katir) {
    ekle(new THREE.BoxGeometry(0.36, 0.12, 0.08), eyerM, 0, 0.40, 0.21, govde, 0.18); // ön kaş
    ekle(new THREE.BoxGeometry(0.40, 0.14, 0.10), eyerM, 0, 0.41, -0.28, govde, -0.22); // arka kaş
  }
  // Üzengi kayışları + metal üzengi halkaları (her iki yanda)
  for (const yan of [-1, 1]) {
    ekle(new THREE.BoxGeometry(0.032, 0.48, 0.045), eyerM, yan * 0.295, 0.04, 0.04, govde, 0, 0, yan * 0.06);
    const uzengi = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 12), metalM);
    uzengi.position.set(yan * 0.31, -0.22, 0.04);
    uzengi.rotation.y = Math.PI / 2;
    govde.add(uzengi);
  }
  // Heybe (at için zarif arka heybe; katır/eşek için büyük dağ ikmal heybesi + kamp yükü)
  for (const yan of [-0.31, 0.31]) {
    const hW = katir || yuklu ? 0.18 : esek ? 0.14 : 0.10;
    const hH = katir || yuklu ? 0.42 : esek ? 0.34 : 0.24;
    const hD = katir || yuklu ? 0.50 : esek ? 0.38 : 0.28;
    ekle(new THREE.BoxGeometry(hW, hH, hD), keceM, yan, 0.04, -0.24, govde);
    ekle(new THREE.BoxGeometry(hW + 0.015, 0.04, hD * 0.85), eyerM, yan, 0.04 + hH * 0.36, -0.24, govde);
  }
  if (yuklu) {
    // Dağ ikmal katırı üst çantası ve sarılı çadır matı
    ekle(new THREE.CylinderGeometry(0.16, 0.16, 0.68, 8).rotateZ(Math.PI / 2), mat('#2e6391'), 0, 0.46, -0.05, govde);
    ekle(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 8).rotateZ(Math.PI / 2), mat('#d97d22'), 0, 0.54, -0.28, govde);
  }

  // ---- Kemerli kaslı boyun + çok katmanlı yele + yontulmuş baş ----
  const boyun = new THREE.Group();
  boyun.position.set(0, 0.14, 0.64);
  govde.add(boyun);

  const boyunAlt = ekle(new THREE.CylinderGeometry(0.145, 0.225, 0.50, 10), anaM, 0, 0.22, 0.12, boyun, 0.52);
  boyunAlt.scale.set(0.84, 1, 1.15);
  const boyunUst = ekle(new THREE.CylinderGeometry(0.11, 0.155, 0.44, 10), anaM, 0, 0.52, 0.30, boyun, 0.38);
  boyunUst.scale.set(0.82, 1, 1.1);

  // Gür akan yele tutamları (boyun sırtı boyunca 8 katman)
  const yeleSay = esek ? 5 : 8;
  for (let i = 0; i < yeleSay; i++) {
    const t = i / (yeleSay - 1);
    ekle(
      new THREE.BoxGeometry(0.055, esek ? 0.10 : 0.18, 0.13),
      koyuM,
      (esek ? 0 : 0.03), 0.10 + t * 0.58, -0.02 + t * 0.30,
      boyun, 0.46, 0, esek ? 0 : 0.22,
    );
  }

  // Baş + çene + daralan burun + gözler + burun delikleri + kulaklar + yular ve dizginler
  const bas = new THREE.Group();
  bas.position.set(0, 0.68, 0.39);
  boyun.add(bas);

  ekle(new THREE.BoxGeometry(0.20, 0.23, 0.32), anaM, 0, 0.02, 0.04, bas, 0.42);
  ekle(new THREE.CylinderGeometry(0.072, 0.098, 0.32, 8).rotateX(Math.PI / 2 + 0.42), esek || katir ? acikM : anaM, 0, -0.10, 0.24, bas);
  // Alın perçemi
  if (!esek) ekle(new THREE.ConeGeometry(0.045, 0.18, 5), koyuM, 0, 0.13, 0.14, bas, 0.72);
  // Gözler + burun delikleri
  for (const gx of [-0.102, 0.102]) ekle(new THREE.SphereGeometry(0.024, 7, 6), koyuM, gx, 0.06, 0.10, bas);
  for (const nx of [-0.042, 0.042]) ekle(new THREE.SphereGeometry(0.015, 5, 5), koyuM, nx, -0.14, 0.37, bas);
  // Kulaklar (at kısa/sivri, katır uzun/açılı, eşek çok uzun)
  const kulakBoy = esek ? 0.40 : katir ? 0.35 : 0.17;
  for (const yan of [-1, 1]) {
    ekle(
      new THREE.ConeGeometry(esek || katir ? 0.052 : 0.040, kulakBoy, 6),
      anaM,
      yan * 0.082, 0.15 + kulakBoy * 0.38, -0.04,
      bas, -0.14, 0, -yan * (esek ? 0.30 : katir ? 0.22 : 0.13),
    );
  }
  // Deri yular (burun halkası + yan kayışlar + dizginler)
  ekle(new THREE.BoxGeometry(0.165, 0.035, 0.045), eyerM, 0, -0.12, 0.30, bas, 0.42);
  for (const yan of [-1, 1]) {
    ekle(new THREE.BoxGeometry(0.022, 0.028, 0.34), eyerM, yan * 0.095, -0.02, 0.16, bas, 0.42);
    // Dizgin ipi (burundan eyer önüne)
    ekle(new THREE.CylinderGeometry(0.010, 0.010, 0.92, 5).rotateX(Math.PI / 2), eyerM, yan * 0.15, -0.22, -0.14, bas, 0.25, yan * -0.12);
  }

  // ---- Kuyruk (atta gür dalgalı, eşekte püsküllü) ----
  const kuyruk = new THREE.Group();
  kuyruk.position.set(0, 0.14, -0.82);
  govde.add(kuyruk);
  if (esek) {
    ekle(new THREE.CylinderGeometry(0.028, 0.020, 0.56, 6), anaM, 0, -0.27, -0.05, kuyruk, -0.2);
    ekle(new THREE.ConeGeometry(0.068, 0.20, 6), koyuM, 0, -0.58, -0.11, kuyruk, Math.PI - 0.2);
  } else {
    ekle(new THREE.CylinderGeometry(0.058, 0.092, 0.44, 8), koyuM, 0, -0.20, -0.06, kuyruk, -0.24);
    ekle(new THREE.CylinderGeometry(0.090, 0.048, 0.52, 8), koyuM, 0, -0.60, -0.14, kuyruk, -0.10);
  }

  // ---- 4 gerçekçi eklemli bacak (üst kas → diz/eklem → ince incik → bukağılık → koyu eğimli toynak) ----
  const bacakYap = (bx, bz, arka = false) => {
    const ust = new THREE.Group();
    ust.position.set(bx, 1.12, bz);
    kok.add(ust);
    ekle(new THREE.CylinderGeometry(arka ? 0.105 : 0.088, 0.064, 0.54, 8), anaM, 0, -0.26, arka ? -0.02 : 0, ust, arka ? 0.10 : 0);
    // Diz / arka topuk eklemi
    const alt = new THREE.Group();
    alt.position.set(0, -0.52, arka ? -0.04 : 0);
    ust.add(alt);
    ekle(new THREE.SphereGeometry(0.056, 7, 6), anaM, 0, 0, 0, alt);
    // İnce incik kemiği + bukağılık + koyu eğimli toynak
    ekle(new THREE.CylinderGeometry(0.048, 0.040, 0.46, 8), anaM, 0, -0.23, 0, alt);
    ekle(new THREE.SphereGeometry(0.044, 6, 5), koyuM, 0, -0.46, 0.01, alt);
    ekle(new THREE.CylinderGeometry(0.046, 0.064, 0.11, 8), toynakM, 0, -0.54, 0.028, alt, 0.12);
    return { ust, alt };
  };

  const bacaklar = {
    solOn:   bacakYap(0.185,  0.52, false),
    sagOn:   bacakYap(-0.185, 0.52, false),
    solArka: bacakYap(0.185, -0.54, true),
    sagArka: bacakYap(-0.185, -0.54, true),
  };

  let faz = Math.random() * Math.PI * 2;
  let kuyrukFaz = Math.random() * 10;

  function animasyon(dt, { hiz = 0, adimCb = null } = {}) {
    kuyrukFaz += dt;
    const onceki = Math.floor(faz / Math.PI);
    const v = Math.abs(hiz);
    if (v > 0.16) {
      const dortnala = v > (esek ? 5.6 : 7.4);
      const tiris = !dortnala && v > 3.2;
      const frek = dortnala ? 13.0 : tiris ? 9.4 : 4.8 + v * 1.15;
      faz += dt * frek;
      const sal = dortnala ? 0.68 : tiris ? 0.46 : Math.min(0.36, v * 0.125);

      let aSO, aSA, aAO, aAA;
      if (dortnala) {
        aSO = Math.sin(faz) * sal;
        aSA = Math.sin(faz + 0.36) * sal;
        aAO = Math.sin(faz + Math.PI) * sal;
        aAA = Math.sin(faz + Math.PI + 0.36) * sal;
      } else {
        aSO = Math.sin(faz) * sal;
        aAA = Math.sin(faz + (tiris ? 0.05 : 0.72)) * sal;
        aSA = Math.sin(faz + Math.PI) * sal;
        aAO = Math.sin(faz + Math.PI + (tiris ? 0.05 : 0.72)) * sal;
      }

      bacaklar.solOn.ust.rotation.x = aSO;
      bacaklar.sagOn.ust.rotation.x = aSA;
      bacaklar.solArka.ust.rotation.x = aAO;
      bacaklar.sagArka.ust.rotation.x = aAA;
      bacaklar.solOn.alt.rotation.x = Math.max(0, -aSO) * 0.78;
      bacaklar.sagOn.alt.rotation.x = Math.max(0, -aSA) * 0.78;
      bacaklar.solArka.alt.rotation.x = -Math.max(0, aAO) * 0.56;
      bacaklar.sagArka.alt.rotation.x = -Math.max(0, aAA) * 0.56;

      govde.position.y = 1.28 + Math.abs(Math.sin(faz)) * (dortnala ? 0.12 : 0.048);
      govde.rotation.x = dortnala ? Math.sin(faz) * 0.08 : 0;
      boyun.rotation.x = Math.sin(faz - 0.4) * (dortnala ? 0.18 : 0.07);
      kuyruk.rotation.x = 0.28 + (dortnala ? 0.52 : 0.18);
      kuyruk.rotation.z = Math.sin(kuyrukFaz * 4.2) * 0.15;

      if (adimCb && Math.floor(faz / Math.PI) !== onceki) adimCb(dortnala || tiris);
    } else {
      const s = Math.min(1, dt * 8);
      for (const b of Object.values(bacaklar)) {
        b.ust.rotation.x *= 1 - s;
        b.alt.rotation.x *= 1 - s;
      }
      govde.position.y = 1.28 + Math.sin(kuyrukFaz * 1.8) * 0.012;
      govde.rotation.x *= 1 - s;
      boyun.rotation.x = Math.sin(kuyrukFaz * 1.05) * 0.05;
      kuyruk.rotation.x = 0.08;
      kuyruk.rotation.z = Math.sin(kuyrukFaz * 2.3) * 0.20;
    }
  }

  return {
    grup,
    tur,
    ad: esek ? 'Eşek' : katir ? 'Katır' : 'At',
    hizYuru: esek ? 3.2 : katir ? 3.8 : 4.2,
    hizTiris: esek ? 5.2 : katir ? 6.4 : 7.4,
    hizDortnala: esek ? 7.6 : katir ? 9.4 : 11.8,
    biniciY: 1.62 * olcek,
    animasyon,
  };
}
