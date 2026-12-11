// Ağrı Dağı eteği şantiye makineleri ve donatısı (kodla, sarı-siyah iş makinesi paleti):
//   - Paletli kepçe (ekskavatör): dönen kabin + bom/arm/kova 3 eklem + kovada toprak
//   - Paletli dozer: inip kalkan geniş çelik bıçak
//   - Damperli kamyon: 6 tekerlek + kalkan damper kasası + büyüyen toprak yığını
//   - Şantiye donatısı: çit, konteyner ofis, baretli-yelekli işçiler, ışık kuleleri, koniler, "ŞANTİYE" tabelası, çamur sıçraması
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { tabelaMesh } from './tabela.js';

export const SANTIYE_MERKEZ = { x: 7900, z: -13000 };

function mat(tur, renk, ek = {}) {
  const oz = { color: renk, ...ek };
  return AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

const ekleKutu = (ust, w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  ust.add(mesh);
  return mesh;
};

// 1) Paletli Ekskavatör (Kepçe)
export function kepceOlustur() {
  const sari = mat('araba', '#e6a619');
  const koyu = mat('araba', '#25282e');
  const celik = mat('araba', '#525760');
  const krom = mat('araba', '#cfd4da');
  const cam = mat('araba', '#243542');
  const toprakM = mat('arazi', '#755638');
  const tepeM = new THREE.MeshBasicMaterial({ color: '#ff9518' });

  const grup = new THREE.Group();
  grup.name = 'kepce';
  grup.rotation.order = 'YXZ';

  // Alt şasi ve iki geniş palet
  for (const sx of [-1.22, 1.22]) {
    ekleKutu(grup, 0.62, 0.72, 4.2, koyu, sx, 0.36, 0);
    for (const sz of [-1.85, 1.85]) {
      const teker = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.66, 10).rotateZ(Math.PI / 2), celik);
      teker.position.set(sx, 0.36, sz);
      grup.add(teker);
    }
  }
  ekleKutu(grup, 2.0, 0.36, 2.6, koyu, 0, 0.54, 0);
  const halka = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.28, 12), celik);
  halka.position.set(0, 0.84, 0);
  grup.add(halka);

  // Dönen üst kabin gövdesi (J/L ile Y ekseninde 360° döner)
  const kabinGrup = new THREE.Group();
  kabinGrup.position.set(0, 0.98, 0);
  grup.add(kabinGrup);

  // Ana motor bloğu + arka karşı ağırlık + egzoz
  ekleKutu(kabinGrup, 2.45, 0.92, 3.25, sari, 0, 0.50, -0.35);
  ekleKutu(kabinGrup, 2.52, 0.86, 0.85, koyu, 0, 0.50, -2.05);
  ekleKutu(kabinGrup, 2.56, 0.22, 0.90, sari, 0, 0.86, -2.05);
  const egzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 7), koyu);
  egzoz.position.set(0.75, 1.42, -1.25);
  kabinGrup.add(egzoz);

  // Sol tarafta camlı operatör kabini + tepe lambası
  ekleKutu(kabinGrup, 1.12, 1.55, 1.65, sari, 0.68, 1.55, 0.48);
  ekleKutu(kabinGrup, 1.16, 0.95, 1.32, cam, 0.68, 1.68, 0.66);
  const tepe = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.22, 8), tepeM);
  tepe.position.set(0.68, 2.44, 0.35);
  kabinGrup.add(tepe);

  // Eklem 1: Bom (I/K)
  const bom = new THREE.Group();
  bom.position.set(-0.32, 0.95, 0.78);
  kabinGrup.add(bom);
  // İki kademeli açılı bom kolu
  ekleKutu(bom, 0.42, 0.52, 2.75, sari, 0, 0.82, 1.22, -0.58);
  ekleKutu(bom, 0.36, 0.44, 2.55, sari, 0, 1.82, 3.25, -0.14);
  ekleKutu(bom, 0.14, 0.14, 1.9, krom, 0, 0.60, 1.35, -0.52);

  // Eklem 2: Arm / Dipper (U/O)
  const arm = new THREE.Group();
  arm.position.set(0, 2.02, 4.45);
  bom.add(arm);
  ekleKutu(arm, 0.30, 2.95, 0.34, sari, 0, -1.28, 0.18, -0.15);
  ekleKutu(arm, 0.11, 1.45, 0.11, krom, 0, -0.35, -0.25, -0.22);

  // Eklem 3: Kova (N/M) + 4 çelik diş + içindeki toprak yığını
  const kova = new THREE.Group();
  kova.position.set(0, -2.72, 0.42);
  arm.add(kova);
  ekleKutu(kova, 1.25, 0.78, 0.12, koyu, 0, -0.32, -0.36);
  ekleKutu(kova, 1.25, 0.12, 0.95, koyu, 0, -0.70, 0.08);
  ekleKutu(kova, 0.12, 0.78, 0.95, koyu, -0.60, -0.32, 0.08);
  ekleKutu(kova, 0.12, 0.78, 0.95, koyu, 0.60, -0.32, 0.08);
  for (const tx of [-0.42, -0.14, 0.14, 0.42]) {
    ekleKutu(kova, 0.09, 0.10, 0.32, celik, tx, -0.72, 0.68);
  }
  const kovaToprak = new THREE.Mesh(new THREE.SphereGeometry(0.56, 8, 6), toprakM);
  kovaToprak.scale.set(1.0, 0.72, 0.92);
  kovaToprak.position.set(0, -0.32, 0.12);
  kovaToprak.visible = false;
  kova.add(kovaToprak);

  // Kova ucunu izlemek için referans düğümü
  const kovaUcu = new THREE.Object3D();
  kovaUcu.position.set(0, -0.75, 0.70);
  kova.add(kovaUcu);

  const acilar = { kabin: 0, bom: 0.25, arm: -0.35, kova: 0.25 };
  function eklemleriUygula() {
    kabinGrup.rotation.y = acilar.kabin;
    bom.rotation.x = acilar.bom;
    arm.rotation.x = acilar.arm;
    kova.rotation.x = acilar.kova;
  }
  eklemleriUygula();

  return {
    grup,
    kabinGrup,
    acilar,
    eklemleriUygula,
    kovaDunyaKonum(hedef = new THREE.Vector3()) {
      grup.updateMatrixWorld(true);
      return kovaUcu.getWorldPosition(hedef);
    },
    toprakOran(oran) {
      const o = Math.max(0, Math.min(1, oran));
      kovaToprak.visible = o > 0.05;
      if (kovaToprak.visible) kovaToprak.scale.set(0.85 + o * 0.25, 0.35 + o * 0.55, 0.75 + o * 0.25);
    },
  };
}

// 2) Paletli Dozer
export function dozerOlustur() {
  const sari = mat('araba', '#e6a619');
  const koyu = mat('araba', '#24272d');
  const celik = mat('araba', '#5a606a');
  const cam = mat('araba', '#253642');
  const tepeM = new THREE.MeshBasicMaterial({ color: '#ff9518' });

  const grup = new THREE.Group();
  grup.name = 'dozer';
  grup.rotation.order = 'YXZ';

  // İki kalın palet
  for (const sx of [-1.25, 1.25]) {
    ekleKutu(grup, 0.64, 0.85, 3.9, koyu, sx, 0.425, 0);
    for (const sz of [-1.72, 1.72]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.68, 10).rotateZ(Math.PI / 2), celik);
      t.position.set(sx, 0.425, sz);
      grup.add(t);
    }
  }
  // Motor kaputu + ızgara + egzoz
  ekleKutu(grup, 1.78, 1.28, 3.1, sari, 0, 1.24, 0.25);
  ekleKutu(grup, 1.55, 0.98, 0.14, koyu, 0, 1.24, 1.82);
  const egzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 7), koyu);
  egzoz.position.set(0.42, 2.38, 1.05);
  grup.add(egzoz);

  // ROPS operatör kabini + tepe lambası
  ekleKutu(grup, 1.72, 1.38, 1.62, sari, 0, 2.35, -0.78);
  ekleKutu(grup, 1.76, 0.86, 1.35, cam, 0, 2.45, -0.74);
  const tepe = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.20, 8), tepeM);
  tepe.position.set(0, 3.14, -0.78);
  grup.add(tepe);

  // Ön çelik dozer bıçağı (R kaldır, G indir)
  const bicakGrup = new THREE.Group();
  bicakGrup.position.set(0, 0.55, 0.4);
  grup.add(bicakGrup);
  for (const sx of [-1.42, 1.42]) {
    ekleKutu(bicakGrup, 0.16, 0.20, 2.35, koyu, sx, 0, 1.2);
  }
  ekleKutu(bicakGrup, 3.85, 1.18, 0.22, sari, 0, 0.22, 2.45, 0.16);
  ekleKutu(bicakGrup, 3.90, 0.24, 0.28, celik, 0, -0.34, 2.54);

  const bicakUcu = new THREE.Object3D();
  bicakUcu.position.set(0, -0.35, 2.58);
  bicakGrup.add(bicakUcu);

  let bicakYuk = 0.28; // 0 = yere gömülü sıyırır, 0.65 = yüksekte
  function bicakAyarla(v) {
    bicakYuk = Math.max(-0.18, Math.min(0.68, v));
    bicakGrup.position.y = 0.45 + bicakYuk;
  }
  bicakAyarla(bicakYuk);

  return {
    grup,
    get bicakYuk() { return bicakYuk; },
    bicakAyarla,
    bicakDunyaKonum(hedef = new THREE.Vector3()) {
      grup.updateMatrixWorld(true);
      return bicakUcu.getWorldPosition(hedef);
    },
  };
}

// 3) Damperli Kamyon
export function kamyonOlustur() {
  const sari = mat('araba', '#e6a619');
  const turuncu = mat('araba', '#cf6e19');
  const koyu = mat('araba', '#25282e');
  const jantM = mat('araba', '#aeb4bc');
  const cam = mat('araba', '#243542');
  const toprakM = mat('arazi', '#7a593a');

  const grup = new THREE.Group();
  grup.name = 'damperli_kamyon';
  grup.rotation.order = 'YXZ';

  // Şasi
  ekleKutu(grup, 2.1, 0.38, 6.8, koyu, 0, 0.92, -0.2);

  // Ön kamyon kabini
  ekleKutu(grup, 2.42, 1.85, 2.15, turuncu, 0, 2.02, 2.25);
  ekleKutu(grup, 2.18, 0.82, 0.14, cam, 0, 2.38, 3.33);
  ekleKutu(grup, 2.46, 0.72, 1.15, cam, 0, 2.38, 2.45);
  ekleKutu(grup, 2.0, 0.55, 0.12, koyu, 0, 1.48, 3.35);
  ekleKutu(grup, 2.52, 0.34, 0.32, koyu, 0, 0.92, 3.45);
  // Farlar
  const farM = new THREE.MeshBasicMaterial({ color: '#fff1c2' });
  for (const fx of [-0.88, 0.88]) ekleKutu(grup, 0.36, 0.22, 0.08, farM, fx, 1.28, 3.38);

  // 6 ağır kamyon lastiği (ön 2 + arka çift dingil 4)
  const tekerler = [];
  const lastikGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.38, 12).rotateZ(Math.PI / 2);
  const jantGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.40, 10).rotateZ(Math.PI / 2);
  for (const [tx, tz] of [[-1.18, 2.35], [1.18, 2.35], [-1.18, -1.15], [1.18, -1.15], [-1.18, -2.55], [1.18, -2.55]]) {
    const t = new THREE.Group();
    t.position.set(tx, 0.56, tz);
    const lm = new THREE.Mesh(lastikGeo, koyu);
    lm.castShadow = true;
    t.add(lm, new THREE.Mesh(jantGeo, jantM));
    grup.add(t);
    tekerler.push(t);
  }

  // Kalkan damper kasası (arka menteşe z = -3.25 etrafında X döner; B ile kalkar!)
  const damper = new THREE.Group();
  damper.position.set(0, 1.15, -3.25);
  grup.add(damper);

  // Kasa tabanı, yan/ön duvarlar ve kabin koruyucu siperlik
  ekleKutu(damper, 2.52, 0.18, 4.45, sari, 0, 0.10, 2.15);
  ekleKutu(damper, 0.16, 1.32, 4.45, sari, -1.20, 0.78, 2.15);
  ekleKutu(damper, 0.16, 1.32, 4.45, sari, 1.20, 0.78, 2.15);
  ekleKutu(damper, 2.52, 1.48, 0.18, sari, 0, 0.86, 4.30);
  ekleKutu(damper, 2.52, 0.14, 1.25, sari, 0, 1.62, 4.82); // kabin üstü siper

  // Kasa içi toprak yığını (hacme göre büyür)
  const kasaToprak = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.25, 8), toprakM);
  kasaToprak.scale.set(1.0, 0.85, 1.82);
  kasaToprak.position.set(0, 0.65, 2.15);
  kasaToprak.visible = false;
  damper.add(kasaToprak);

  const kasaMerkez = new THREE.Object3D();
  kasaMerkez.position.set(0, 1.1, 2.15);
  damper.add(kasaMerkez);
  const arkaUcu = new THREE.Object3D();
  arkaUcu.position.set(0, 0.2, -0.75);
  damper.add(arkaUcu);

  let damperAci = 0;
  return {
    grup,
    tekerler,
    damper,
    get damperAci() { return damperAci; },
    damperAyarla(a) {
      damperAci = Math.max(0, Math.min(0.82, a));
      damper.rotation.x = -damperAci; // +Z önü yukarı kalkar, -Z arkası aşağı iner!
    },
    yukOran(oran) {
      const o = Math.max(0, Math.min(1, oran));
      kasaToprak.visible = o > 0.03;
      if (kasaToprak.visible) {
        kasaToprak.scale.set(0.85 + o * 0.22, 0.25 + o * 0.85, 1.5 + o * 0.45);
        kasaToprak.position.y = 0.28 + o * 0.48;
      }
    },
    kasaDunyaKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return kasaMerkez.getWorldPosition(v); },
    arkaDokumKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return arkaUcu.getWorldPosition(v); },
  };
}

// Çamur / toprak sıçraması parçacıkları (Points)
export function camurTozuOlustur(adet = 110) {
  const pos = new Float32Array(adet * 3);
  const vel = new Float32Array(adet * 3);
  const omur = new Float32Array(adet);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#5c4026', size: 0.42, transparent: true, opacity: 0.88, depthWrite: false });
  const points = new THREE.Points(geo, m);
  points.frustumCulled = false;
  points.visible = false;
  let sira = 0;

  return {
    points,
    yay(x, y, z, vx, vy, vz, say = 3) {
      points.visible = true;
      for (let k = 0; k < say; k++) {
        const i = sira;
        sira = (sira + 1) % adet;
        pos[i * 3] = x + (Math.random() - 0.5) * 0.7;
        pos[i * 3 + 1] = y + 0.15 + Math.random() * 0.25;
        pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.7;
        vel[i * 3] = vx + (Math.random() - 0.5) * 2.6;
        vel[i * 3 + 1] = vy + 1.4 + Math.random() * 1.8;
        vel[i * 3 + 2] = vz + (Math.random() - 0.5) * 2.6;
        omur[i] = 0.45 + Math.random() * 0.4;
      }
    },
    guncelle(dt) {
      let canli = 0;
      for (let i = 0; i < adet; i++) {
        if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
        omur[i] -= dt;
        vel[i * 3 + 1] -= 9.5 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        canli++;
      }
      geo.attributes.position.needsUpdate = true;
      if (canli === 0) points.visible = false;
    },
  };
}

// Şantiye donatısı: konteyner ofis, "ŞANTİYE" tabelası, çit, ışık kuleleri, koniler, baretli işçiler, döküm alanı
export function santiyeDonatiKur(merkez, zemin, maxAniso = 4) {
  const grup = new THREE.Group();
  grup.name = 'santiye_donati';
  const { x: cx, z: cz } = merkez;

  const kontM = mat('bina', '#2c5b82');
  const beyazM = mat('bina', '#ece8df');
  const turuncuM = mat('araba', '#e8611a');
  const direkM = mat('bina', '#4a4f57');
  const lambaM = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
  const toprakM = mat('arazi', '#856544');
  const yelekM = mat('araba', '#ff6c17');
  const baretM = mat('araba', '#f2c324');

  // 1) Konteyner ofis + "ŞANTİYE" tabelası (kuzeybatı köşe)
  const ox = cx - 26, oz = cz - 24, oy = zemin.y(ox, oz);
  ekleKutu(grup, 6.2, 2.7, 2.6, kontM, ox, oy + 1.25, oz, 0, 0.2);
  ekleKutu(grup, 6.4, 0.14, 2.8, beyazM, ox, oy + 2.65, oz, 0, 0.2);
  ekleKutu(grup, 1.0, 1.95, 0.12, beyazM, ox - 1.2, oy + 0.98, oz + 1.32, 0, 0.2);
  ekleKutu(grup, 1.4, 0.95, 0.12, mat('bina', '#263947'), ox + 1.3, oy + 1.55, oz + 1.32, 0, 0.2);
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: ox, y: oy + 3.45, z: oz + 1.35, nx: 0.2, nz: 1,
      en: 4.4, boy: 0.85,
      yazi: 'AĞRI DAĞI ŞANTİYESİ',
      renk: '#e6a619', yaziRenk: '#1c1f24',
    }, maxAniso);
    if (tab) grup.add(tab);
  }

  // 2) Şantiye çiti (ofis boyunca 36 m turuncu-beyaz korkuluk)
  for (let i = 0; i < 10; i++) {
    const fx = cx - 44 + i * 4.2, fz = cz - 34;
    const fy = zemin.y(fx, fz);
    ekleKutu(grup, 0.12, 1.35, 0.12, direkM, fx, fy + 0.65, fz);
    if (i < 9) {
      ekleKutu(grup, 4.2, 0.12, 0.06, i % 2 ? beyazM : turuncuM, fx + 2.1, fy + 1.05, fz);
      ekleKutu(grup, 4.2, 0.10, 0.06, i % 2 ? turuncuM : beyazM, fx + 2.1, fy + 0.55, fz);
    }
  }

  // 3) 2 adet ışık kulesi
  for (const [lx, lz] of [[cx - 18, cz - 14], [cx + 28, cz - 18]]) {
    const ly = zemin.y(lx, lz);
    ekleKutu(grup, 1.5, 0.95, 1.2, mat('araba', '#e6a619'), lx, ly + 0.45, lz);
    ekleKutu(grup, 0.22, 8.6, 0.22, direkM, lx, ly + 4.7, lz);
    ekleKutu(grup, 1.65, 0.45, 0.35, lambaM, lx, ly + 9.0, lz);
  }

  // 4) Baretli ve turuncu yelekli 4 şantiye işçisi (karakter.js)
  const isciler = [
    [ox + 4.5, oz + 2.5, 0.8, 701],
    [ox + 6.5, oz + 3.2, -0.6, 702],
    [cx + 12, cz - 12, -1.8, 703],
    [cx + 42, cz + 14, -2.3, 704], // döküm alanı görevlisi
  ].map(([ix, iz, iyon, tohum]) => {
    const k = karakterOlustur(tohum);
    const iy = zemin.y(ix, iz);
    k.grup.position.set(ix, iy, iz);
    k.grup.rotation.y = iyon;
    // Sarı baret + reflektörlü turuncu iş yeleği
    const baret = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), baretM);
    baret.position.set(0, 1.72, 0);
    const yelek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.25), yelekM);
    yelek.position.set(0, 1.24, 0);
    k.grup.add(baret, yelek);
    grup.add(k.grup);
    return k;
  });

  // 5) Hazır toprak yığınları ve güvenlik konileri
  for (const [tx, tz, r, h] of [[cx - 12, cz + 20, 6.2, 3.2], [cx + 22, cz - 26, 7.5, 3.8]]) {
    const ty = zemin.y(tx, tz);
    const yigin = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), toprakM);
    yigin.position.set(tx, ty + h * 0.42, tz);
    yigin.receiveShadow = true;
    yigin.castShadow = true;
    grup.add(yigin);
  }

  // 6) Döküm alanı (kamyonun toprağı döküp para kazandığı işaretli bölge)
  const dokumAlani = { x: cx + 44, z: cz + 18, r: 14 };
  const dy = zemin.y(dokumAlani.x, dokumAlani.z);
  const halkaM = new THREE.MeshBasicMaterial({ color: '#f2b938', side: THREE.DoubleSide, transparent: true, opacity: 0.72 });
  halkaM.userData.outlineParameters = { visible: false };
  const halka = new THREE.Mesh(new THREE.RingGeometry(8.2, 9.2, 28).rotateX(-Math.PI / 2), halkaM);
  halka.position.set(dokumAlani.x, dy + 0.22, dokumAlani.z);
  grup.add(halka);

  const koniGeo = new THREE.ConeGeometry(0.24, 0.72, 7);
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    const kx = dokumAlani.x + Math.sin(a) * 10.5, kz = dokumAlani.z + Math.cos(a) * 10.5;
    const koni = new THREE.Mesh(koniGeo, turuncuM);
    koni.position.set(kx, zemin.y(kx, kz) + 0.35, kz);
    grup.add(koni);
  }

  return { grup, isciler, dokumAlani };
}
