// Gerçekçi oranlı, düşük çizim çağrılı at, katır ve eşek modelleri (#51 — kodla, harici model/resim yok):
//   - Çeşitli donlar (doru, kır, yağız, al; eşek gri-kahve) ve desenler (sakar alın akıtması, seki beyaz ayaklar)
//   - Desenli Doğu Anadolu kilim eyer battaniyesi, deri eyer, metal üzengi, dizgin, katırda açılıp kapanabilen ikmal yükü
//   - Rüzgârda dalgalanan yele ve kuyruk; ayrı yürüme (4 vuruş), tırıs (çapraz) ve dörtnala yürüyüşleri;
//     dururken baş sallama, otlanma ve kuyruk savurma; 80 m'den uzakta canlandırma durur.
//   - Performans: durağan parçalar köşe renkli tek ağlarda birleştirilir (~12 çizim / hayvan; sade arka plan katırı 1 çizim!).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

const C = (h) => (h instanceof THREE.Color ? h : new THREE.Color(h));

class HayvanAg {
  constructor() { this.P = []; this.N = []; this.C = []; }
  ekle(geo, renk, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ')),
      new THREE.Vector3(sx, sy, sz),
    );
    g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, col = C(renk);
    for (let i = 0; i < pos.count; i++) {
      this.P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.C.push(col.r, col.g, col.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeBoundingSphere();
    return g;
  }
}

function malzAl() {
  if (AYAR.malzeme) return AYAR.malzeme('bina', { vertexColors: true, roughness: 0.78 }, THREE);
  return new THREE.MeshLambertMaterial({ vertexColors: true });
}

export function binekOlustur(tur = 'at', renkHex = null, { yuklu = false, desen = null, sade = false } = {}) {
  const esek = tur === 'esek';
  const katir = tur === 'katir';
  const olcek = esek ? 0.77 : katir ? 0.91 : 1.0;

  const anaRenk = renkHex ?? (esek ? '#7d7973' : katir ? '#5d4230' : '#6c3920');
  const kirMi = !esek && !katir && C(anaRenk).r > 0.58 && C(anaRenk).g > 0.56;
  const koyuRenk = esek ? '#272523' : kirMi ? '#686a6e' : katir ? '#221813' : '#1b1410';
  const acikRenk = esek ? '#c9c2b5' : kirMi ? '#dedcd6' : katir ? '#9c836a' : '#8d5333';
  const eyerRenk = esek ? '#7a3f24' : katir ? '#522c18' : '#3d2213';
  const kilimAna = esek ? '#c4903c' : katir ? '#9c3722' : '#8f251e';
  const kilimSerit = esek ? '#2b4a6e' : '#e0b34a';
  const kilimKrem = '#ece4d0';
  const toynakRenk = '#1a1817';
  const metalRenk = '#c4c9cf';
  const sakar = desen === 'sakar' || desen === 'sakar-seki';
  const seki = desen === 'seki' || desen === 'sakar-seki';

  const M = malzAl();
  const grup = new THREE.Group();
  grup.name = esek ? 'esek' : katir ? 'katir' : 'at';
  grup.rotation.order = 'YXZ';

  const kok = new THREE.Group();
  kok.scale.setScalar(olcek);
  grup.add(kok);

  // ---- 1) GÖVDE + DESENLİ KİLİM EYER + METAL ÜZENGİLER (tek birleşik Mesh!) ----
  const govde = new THREE.Group();
  govde.position.set(0, 1.28, 0);
  kok.add(govde);

  const gAg = new HayvanAg();
  gAg.ekle(new THREE.CylinderGeometry(0.285, 0.265, 1.24, sade ? 8 : 11).rotateX(Math.PI / 2), anaRenk, 0, -0.02, 0, 0, 0, 0, 0.92, 1.08, 1.0);
  gAg.ekle(new THREE.SphereGeometry(0.30, sade ? 8 : 10, sade ? 6 : 8), anaRenk, 0, 0.01, 0.56, 0, 0, 0, 0.92, 1.06, 1.04);
  gAg.ekle(new THREE.SphereGeometry(0.295, sade ? 8 : 10, sade ? 6 : 8), anaRenk, 0, 0.04, -0.58, 0, 0, 0, 0.94, 1.05, 1.12);
  gAg.ekle(new THREE.SphereGeometry(0.20, 8, 6), anaRenk, 0, 0.20, 0.42, 0, 0, 0, 0.88, 0.9, 1.2);
  if (esek || katir) {
    gAg.ekle(new THREE.CylinderGeometry(0.21, 0.20, 0.96, 8).rotateX(Math.PI / 2), acikRenk, 0, -0.14, 0);
  }

  // Desenli Doğu Anadolu kilim eyer battaniyesi (3 katmanlı dokuma şeritler!)
  gAg.ekle(new THREE.BoxGeometry(0.58, 0.065, 0.76), kilimAna, 0, 0.26, -0.04);
  gAg.ekle(new THREE.BoxGeometry(0.59, 0.025, 0.14), kilimSerit, 0, 0.275, -0.30);
  gAg.ekle(new THREE.BoxGeometry(0.59, 0.025, 0.14), kilimSerit, 0, 0.275, 0.22);
  gAg.ekle(new THREE.BoxGeometry(0.595, 0.02, 0.06), kilimKrem, 0, 0.28, -0.04);
  // Yanlara sarkan kilim etekleri + desen çizgisi
  for (const yan of [-1, 1]) {
    gAg.ekle(new THREE.BoxGeometry(0.04, 0.26, 0.74), kilimAna, yan * 0.285, 0.15, -0.04);
    gAg.ekle(new THREE.BoxGeometry(0.046, 0.045, 0.72), kilimSerit, yan * 0.29, 0.06, -0.04);
    gAg.ekle(new THREE.BoxGeometry(0.048, 0.025, 0.68), kilimKrem, yan * 0.292, 0.11, -0.04);
  }
  // Deri eyer, kolan ve metal üzengiler
  gAg.ekle(new THREE.BoxGeometry(0.54, 0.50, 0.11), eyerRenk, 0, 0.02, 0.18);
  gAg.ekle(new THREE.BoxGeometry(0.44, 0.10, 0.54), eyerRenk, 0, 0.32, -0.04);
  if (!esek && !katir) {
    gAg.ekle(new THREE.BoxGeometry(0.36, 0.12, 0.08), eyerRenk, 0, 0.40, 0.21, 0.18);
    gAg.ekle(new THREE.BoxGeometry(0.40, 0.14, 0.10), eyerRenk, 0, 0.41, -0.28, -0.22);
  }
  for (const yan of [-1, 1]) {
    gAg.ekle(new THREE.BoxGeometry(0.032, 0.48, 0.045), eyerRenk, yan * 0.298, 0.04, 0.04, 0, 0, yan * 0.06);
    gAg.ekle(new THREE.TorusGeometry(0.068, 0.014, 5, 10), metalRenk, yan * 0.312, -0.22, 0.04, 0, Math.PI / 2, 0);
  }
  // Heybe (at için zarif arka heybe; katır/eşek için büyük dağ heybesi)
  for (const yan of [-0.315, 0.315]) {
    const hW = katir ? 0.17 : esek ? 0.14 : 0.10;
    const hH = katir ? 0.40 : esek ? 0.32 : 0.24;
    const hD = katir ? 0.48 : esek ? 0.36 : 0.28;
    gAg.ekle(new THREE.BoxGeometry(hW, hH, hD), kilimAna, yan, 0.04, -0.24);
    gAg.ekle(new THREE.BoxGeometry(hW + 0.014, 0.04, hD * 0.85), eyerRenk, yan, 0.04 + hH * 0.36, -0.24);
  }

  const govdeMesh = new THREE.Mesh(gAg.geometri(), M);
  govdeMesh.castShadow = !sade;
  govdeMesh.receiveShadow = true;
  govde.add(govdeMesh);

  // Opsiyonel açılıp kapanabilen dağ ikmal yükü (katırla 2. Kamp taşıma görevi için)
  let yukMesh = null;
  if (katir || yuklu) {
    const yAg = new HayvanAg();
    yAg.ekle(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 8).rotateZ(Math.PI / 2), '#2e6391', 0, 0.46, -0.04);
    yAg.ekle(new THREE.CylinderGeometry(0.11, 0.11, 0.58, 8).rotateZ(Math.PI / 2), '#d97d22', 0, 0.56, -0.28);
    yAg.ekle(new THREE.BoxGeometry(0.24, 0.32, 0.42), '#c8b68c', 0.36, 0.16, -0.18);
    yAg.ekle(new THREE.BoxGeometry(0.24, 0.32, 0.42), '#bfac80', -0.36, 0.16, -0.18);
    yukMesh = new THREE.Mesh(yAg.geometri(), M);
    yukMesh.castShadow = !sade;
    yukMesh.visible = !!yuklu;
    govde.add(yukMesh);
  }

  // ---- 2) BOYUN + BAŞ + KULAKLAR + SAKAR AKITMA + YULAR/DİZGİN (tek birleşik Mesh!) ----
  const boyun = new THREE.Group();
  boyun.position.set(0, 0.14, 0.64);
  govde.add(boyun);

  const bAg = new HayvanAg();
  bAg.ekle(new THREE.CylinderGeometry(0.145, 0.225, 0.50, 9), anaRenk, 0, 0.22, 0.12, 0.52, 0, 0, 0.84, 1, 1.15);
  bAg.ekle(new THREE.CylinderGeometry(0.11, 0.155, 0.44, 9), anaRenk, 0, 0.52, 0.30, 0.38, 0, 0, 0.82, 1, 1.1);
  // Baş (boyun ucunda 0, 0.68, 0.39 ofsetli)
  const bx = 0, by = 0.68, bz = 0.39;
  bAg.ekle(new THREE.BoxGeometry(0.20, 0.23, 0.32), anaRenk, bx, by + 0.02, bz + 0.04, 0.42);
  bAg.ekle(new THREE.CylinderGeometry(0.072, 0.098, 0.32, 8).rotateX(Math.PI / 2 + 0.42), esek || katir ? acikRenk : anaRenk, bx, by - 0.10, bz + 0.24);
  // Sakar (alından buruna inen beyaz akıtma!)
  if (sakar) {
    bAg.ekle(new THREE.BoxGeometry(0.068, 0.032, 0.30), '#f2efe8', bx, by + 0.08, bz + 0.16, 0.56);
    bAg.ekle(new THREE.BoxGeometry(0.056, 0.028, 0.12), '#f2efe8', bx, by - 0.04, bz + 0.31, 0.56);
  }
  if (!esek) bAg.ekle(new THREE.ConeGeometry(0.045, 0.18, 5), koyuRenk, bx, by + 0.13, bz + 0.14, 0.72);
  for (const gx of [-0.102, 0.102]) bAg.ekle(new THREE.SphereGeometry(0.024, 6, 5), '#141211', bx + gx, by + 0.06, bz + 0.10);
  for (const nx of [-0.042, 0.042]) bAg.ekle(new THREE.SphereGeometry(0.015, 5, 4), '#1a1514', bx + nx, by - 0.14, bz + 0.37);
  const kulakBoy = esek ? 0.40 : katir ? 0.35 : 0.18;
  for (const yan of [-1, 1]) {
    bAg.ekle(new THREE.ConeGeometry(esek || katir ? 0.052 : 0.040, kulakBoy, 6), anaRenk, bx + yan * 0.082, by + 0.15 + kulakBoy * 0.38, bz - 0.04, -0.14, 0, -yan * (esek ? 0.30 : katir ? 0.22 : 0.13));
  }
  // Deri yular ve dizginler
  bAg.ekle(new THREE.BoxGeometry(0.165, 0.035, 0.045), eyerRenk, bx, by - 0.12, bz + 0.30, 0.42);
  for (const yan of [-1, 1]) {
    bAg.ekle(new THREE.BoxGeometry(0.022, 0.028, 0.34), eyerRenk, bx + yan * 0.095, by - 0.02, bz + 0.16, 0.42);
    bAg.ekle(new THREE.CylinderGeometry(0.010, 0.010, 0.92, 5).rotateX(Math.PI / 2), eyerRenk, bx + yan * 0.15, by - 0.22, bz - 0.14, 0.25, yan * -0.12);
  }
  const boyunMesh = new THREE.Mesh(bAg.geometri(), M);
  boyunMesh.castShadow = !sade;
  boyun.add(boyunMesh);

  // ---- 3) RÜZGÂRDA DALGALANAN YELE (ayrı 1 Mesh) ve KUYRUK (ayrı 1 Mesh) ----
  const yeleAg = new HayvanAg();
  const yeleSay = esek ? 5 : 8;
  for (let i = 0; i < yeleSay; i++) {
    const t = i / (yeleSay - 1);
    yeleAg.ekle(new THREE.BoxGeometry(0.052, esek ? 0.10 : 0.20, 0.13), koyuRenk, esek ? 0 : 0.036, 0.10 + t * 0.58, -0.02 + t * 0.30, 0.46, 0, esek ? 0 : 0.24);
  }
  const yeleMesh = new THREE.Mesh(yeleAg.geometri(), M);
  boyun.add(yeleMesh);

  const kuyruk = new THREE.Group();
  kuyruk.position.set(0, 0.14, -0.82);
  govde.add(kuyruk);
  const kAg = new HayvanAg();
  if (esek) {
    kAg.ekle(new THREE.CylinderGeometry(0.028, 0.020, 0.56, 6), anaRenk, 0, -0.27, -0.05, -0.2);
    kAg.ekle(new THREE.ConeGeometry(0.068, 0.20, 6), koyuRenk, 0, -0.58, -0.11, Math.PI - 0.2);
  } else {
    kAg.ekle(new THREE.CylinderGeometry(0.058, 0.094, 0.44, 7), koyuRenk, 0, -0.20, -0.06, -0.24);
    kAg.ekle(new THREE.CylinderGeometry(0.092, 0.044, 0.56, 7), koyuRenk, 0, -0.62, -0.15, -0.10);
  }
  kuyruk.add(new THREE.Mesh(kAg.geometri(), M));

  // ---- 4) 4 EKLEMLİ BACAK (her üst/alt parça tek birleşik Mesh; seki beyaz ayaklar destekli!) ----
  const bacakYap = (bx, bz, arka = false, beyazAyak = false) => {
    const ust = new THREE.Group();
    ust.position.set(bx, 1.12, bz);
    kok.add(ust);
    const uAg = new HayvanAg();
    uAg.ekle(new THREE.CylinderGeometry(arka ? 0.105 : 0.088, 0.064, 0.54, 7), anaRenk, 0, -0.26, arka ? -0.02 : 0, arka ? 0.10 : 0);
    const uMesh = new THREE.Mesh(uAg.geometri(), M);
    uMesh.castShadow = !sade;
    ust.add(uMesh);

    const alt = new THREE.Group();
    alt.position.set(0, -0.52, arka ? -0.04 : 0);
    ust.add(alt);
    const aAg = new HayvanAg();
    aAg.ekle(new THREE.SphereGeometry(0.056, 6, 5), anaRenk, 0, 0, 0);
    aAg.ekle(new THREE.CylinderGeometry(0.048, 0.040, 0.30, 7), anaRenk, 0, -0.15, 0);
    aAg.ekle(new THREE.CylinderGeometry(0.042, 0.040, 0.18, 7), beyazAyak ? '#f0ede6' : anaRenk, 0, -0.37, 0);
    aAg.ekle(new THREE.SphereGeometry(0.044, 6, 5), beyazAyak ? '#eae6dc' : koyuRenk, 0, -0.46, 0.01);
    aAg.ekle(new THREE.CylinderGeometry(0.046, 0.064, 0.11, 7), toynakRenk, 0, -0.54, 0.028, 0.12);
    const aMesh = new THREE.Mesh(aAg.geometri(), M);
    aMesh.castShadow = !sade;
    alt.add(aMesh);
    return { ust, alt };
  };

  const bacaklar = {
    solOn:   bacakYap(0.185,  0.52, false, seki),
    sagOn:   bacakYap(-0.185, 0.52, false, seki),
    solArka: bacakYap(0.185, -0.54, true, seki),
    sagArka: bacakYap(-0.185, -0.54, true, seki),
  };

  let faz = Math.random() * Math.PI * 2;
  let kuyrukFaz = Math.random() * 10;
  let otlanFaz = Math.random() * 12;

  function animasyon(dt, { hiz = 0, adimCb = null, mesafe = 0, otlan = true } = {}) {
    // 80 m'den uzakta canlandırma durur (telefonda CPU tasarrufu)
    if (mesafe > 80) return;

    kuyrukFaz += dt;
    otlanFaz += dt;
    const onceki = Math.floor(faz / Math.PI);
    const v = Math.abs(hiz);

    // Rüzgârda hafif yele dalgalanması
    yeleMesh.rotation.z = Math.sin(kuyrukFaz * 3.1) * 0.08 + (v > 5 ? 0.12 : 0);

    if (v > 0.16) {
      const dortnala = v > (esek ? 5.6 : 7.4);
      const tiris = !dortnala && v > 3.2;
      const yuruyus = dortnala ? 'dortnala' : tiris ? 'tiris' : 'yuru';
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
      boyun.rotation.y *= Math.max(0, 1 - dt * 6);
      kuyruk.rotation.x = 0.28 + (dortnala ? 0.52 : 0.18);
      kuyruk.rotation.z = Math.sin(kuyrukFaz * 4.4) * 0.16;

      if (adimCb && Math.floor(faz / Math.PI) !== onceki) adimCb(yuruyus);
    } else {
      const s = Math.min(1, dt * 8);
      for (const b of Object.values(bacaklar)) {
        b.ust.rotation.x *= 1 - s;
        b.alt.rotation.x *= 1 - s;
      }
      govde.position.y = 1.28 + Math.sin(kuyrukFaz * 1.8) * 0.012;
      govde.rotation.x *= 1 - s;
      // Dururken aralıklı otlanma (başını çayıra eğme) ve baş sallama
      const otlanDongu = otlan ? Math.sin(otlanFaz * 0.38) : -1;
      const hedefEgim = otlanDongu > 0.55
        ? 0.92 + Math.sin(otlanFaz * 5.2) * 0.07
        : Math.sin(kuyrukFaz * 1.15) * 0.07;
      boyun.rotation.x += (hedefEgim - boyun.rotation.x) * Math.min(1, dt * 2.5);
      boyun.rotation.y = otlanDongu > 0.55 ? 0 : Math.sin(kuyrukFaz * 0.55) * 0.18;
      kuyruk.rotation.x = 0.08;
      kuyruk.rotation.z = Math.sin(kuyrukFaz * 2.6) * 0.24;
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
    yukAyarla(acik) { if (yukMesh) yukMesh.visible = !!acik; },
    animasyon,
  };
}
