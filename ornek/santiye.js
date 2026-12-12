// Ağrı Dağı eteği gerçekçi şantiye makineleri ve donatısı (Görev W — tamamen kodla, marka/logo yok):
//   - 20 t sınıfı paletli ekskavatör (kepçe): pabuçlu palet zinciri, makaralar, tahrik dişlisi, karşı ağırlık,
//     egzoz, camlı ROPS kabin + içinde oturan baretli operatör, gerçek uzayıp kısalan hidrolik silindirler,
//     5 dişli kavisli kova + dinamik toprak yığını
//   - Paletli dozer: pabuçlu paletler, camlı kabin + operatör, itme kolları, bıçak hidrolik silindirleri,
//     bıçak önünde biriken toprak, arka 3 dişli riper
//   - 3 dingilli damperli kamyon: şasi, kabin + sürücü, çamurluklar, nervürlü damper kasası, teleskopik
//     damper pistonu, açılan arka kapak ve akan toprak parçacıkları + toz bulutu
//   - Yaşayan şantiye donatısı: el işaretli işaretçi işçi, yürüyen işçiler, konteyner ofis, çit, ışık kuleleri,
//     yakıt tankı, jeneratör, seyyar tuvalet, uyarı tabelaları, tekerlek yıkama havuzu, yükleme/döküm alanları
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { tabelaMesh } from './tabela.js';

export const SANTIYE_MERKEZ = { x: 7900, z: -13000 };

function mat(tur, renk, ek = {}) {
  if (AYAR.malzeme) return AYAR.malzeme(tur, { color: renk, ...ek }, THREE);
  return new THREE.MeshLambertMaterial({ color: renk });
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

// Kırmızı-beyaz uyarı şeridi dokusu (karşı ağırlık ve tamponlar için)
function uyariSeritDokusu() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#e8e4dc';
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#c8291d';
  for (let x = -32; x < 160; x += 28) {
    g.beginPath();
    g.moveTo(x, 32); g.lineTo(x + 14, 32); g.lineTo(x + 28, 0); g.lineTo(x + 14, 0);
    g.closePath(); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

// Baretli ve turuncu iş yelekli oturan operatör (kabin içi için)
function oturanOperator(tohum) {
  const k = karakterOlustur(tohum);
  const baretM = mat('araba', '#f2c324');
  const yelekM = mat('araba', '#ff6c17');
  const baret = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), baretM);
  baret.position.set(0, 1.72, 0);
  const siper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.12), baretM);
  siper.position.set(0, 1.73, 0.14);
  const yelek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.25), yelekM);
  yelek.position.set(0, 1.24, 0);
  k.grup.add(baret, siper, yelek);
  // Oturuş ölçeği: gövdeyi koltuğa indir, kolları kumanda kollarına uzat
  k.grup.scale.set(0.92, 0.88, 0.92);
  k.animasyon(0, { hiz: 0 });
  return k;
}

// Gerçek uzayıp kısalan hidrolik silindir (A ve B uç düğümlerini her karede izler!)
function hidrolikSilindirKur(ustGrup, aNokta, bNokta, { cap = 0.085, govdeOran = 0.56, govdeM, kromM }) {
  const sGrup = new THREE.Group();
  const govdeGeo = new THREE.CylinderGeometry(cap, cap, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const pistonGeo = new THREE.CylinderGeometry(cap * 0.54, cap * 0.54, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const govde = new THREE.Mesh(govdeGeo, govdeM);
  const piston = new THREE.Mesh(pistonGeo, kromM);
  govde.castShadow = true;
  sGrup.add(govde, piston);
  ustGrup.add(sGrup);

  const pA = new THREE.Vector3(), pB = new THREE.Vector3();
  const inv = new THREE.Matrix4();

  return {
    guncelle() {
      ustGrup.updateMatrixWorld(true);
      aNokta.getWorldPosition(pA);
      bNokta.getWorldPosition(pB);
      inv.copy(ustGrup.matrixWorld).invert();
      pA.applyMatrix4(inv);
      pB.applyMatrix4(inv);
      const L = pA.distanceTo(pB);
      if (L < 0.05) return;
      sGrup.position.copy(pA);
      sGrup.lookAt(pB.clone().applyMatrix4(ustGrup.matrixWorld));
      const gBoy = Math.max(0.2, Math.min(L * 0.85, L * govdeOran));
      govde.scale.set(1, 1, gBoy);
      piston.position.z = gBoy * 0.45;
      piston.scale.set(1, 1, Math.max(0.1, L - gBoy * 0.45));
    },
  };
}

// Pabuçlu, makaralı, tahrik dişlili gerçekçi palet takımı
function paletTakimiKur(ust, sx, { uzunluk = 4.3, yukseklik = 0.78, en = 0.64, koyu, celik, sari }) {
  const g = new THREE.Group();
  g.position.set(sx, 0, 0);
  ust.add(g);

  const r = yukseklik * 0.46;
  const yMerkez = r + 0.05;
  const yarim = uzunluk * 0.5 - r;

  // Palet ana kirişi (şasi)
  ekleKutu(g, en * 0.64, yukseklik * 0.52, uzunluk * 0.78, koyu, 0, yMerkez, 0);
  ekleKutu(g, en * 0.72, 0.10, uzunluk * 0.65, sari, 0, yMerkez + 0.06, 0);

  // Ön avara teker + arka tahrik dişlisi
  const onAvara = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, en * 0.76, 12).rotateZ(Math.PI / 2), celik);
  onAvara.position.set(0, yMerkez, yarim);
  const arkaDisli = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, en * 0.82, 12).rotateZ(Math.PI / 2), celik);
  arkaDisli.position.set(0, yMerkez, -yarim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, en * 0.92, 10).rotateZ(Math.PI / 2), koyu);
  hub.position.set(0, yMerkez, -yarim);
  g.add(onAvara, arkaDisli, hub);
  const donenler = [[onAvara, r * 0.92], [arkaDisli, r * 0.98], [hub, r * 0.98]];

  // 6 alt yürüyüş makarası + 2 üst taşıyıcı makara
  const altMakGeo = new THREE.CylinderGeometry(0.11, 0.11, en * 0.80, 8).rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const z = -yarim * 0.78 + (i / 5) * yarim * 1.56;
    const m = new THREE.Mesh(altMakGeo, celik);
    m.position.set(0, 0.16, z);
    g.add(m); donenler.push([m, 0.11]);
  }
  const ustMakGeo = new THREE.CylinderGeometry(0.085, 0.085, en * 0.74, 8).rotateZ(Math.PI / 2);
  for (const uz of [-yarim * 0.42, yarim * 0.42]) {
    const m = new THREE.Mesh(ustMakGeo, celik);
    m.position.set(0, yMerkez + r * 0.68, uz);
    g.add(m); donenler.push([m, 0.085]);
  }

  // Palet zinciri pabuçları (grouser pads): üst düz → ön yay → alt düz → arka yay döngüsünde hareketli (ilerlet(d))
  const pabucGeo = new THREE.BoxGeometry(en, 0.065, 0.19);
  const disGeo = new THREE.BoxGeometry(en * 0.98, 0.035, 0.05);
  const R = r + 0.03, duz = yarim * 2, yay = Math.PI * R, CEVRE = 2 * duz + 2 * yay;
  // pabuç + tırnak tek örneklenmiş ağ (palet başına 2 çizim çağrısı)
  const adet = Math.round(CEVRE / 0.215), pabuclar = [];
  const pabucIM = new THREE.InstancedMesh(pabucGeo, koyu, adet), disIM = new THREE.InstancedMesh(disGeo, celik, adet);
  for (const im of [pabucIM, disIM]) { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(im); }
  for (let i = 0; i < adet; i++) pabuclar.push({ i, u: (i / adet) * CEVRE });
  const o3 = new THREE.Object3D(), disOfs = new THREE.Matrix4().makeTranslation(0, 0.04, 0), m4 = new THREE.Matrix4();
  const yerlestir = (q) => {
    let u = ((q.u % CEVRE) + CEVRE) % CEVRE;
    if (u < duz) { o3.position.set(0, yMerkez + R, -yarim + u); o3.rotation.x = 0; }
    else if ((u -= duz) < yay) { const a = u / R; o3.position.set(0, yMerkez + Math.cos(a) * R, yarim + Math.sin(a) * R); o3.rotation.x = a; }
    else if ((u -= yay) < duz) { o3.position.set(0, yMerkez - R, yarim - u); o3.rotation.x = Math.PI; }
    else { u -= duz; const a = u / R; o3.position.set(0, yMerkez - Math.cos(a) * R, -yarim - Math.sin(a) * R); o3.rotation.x = Math.PI + a; }
    o3.updateMatrix();
    pabucIM.setMatrixAt(q.i, o3.matrix);
    disIM.setMatrixAt(q.i, m4.multiplyMatrices(o3.matrix, disOfs));
  };
  pabuclar.forEach(yerlestir);
  // d: paletin makineye göre ilerlemesi (m; ileri sürüşte üst kol öne, alt kol geriye akar)
  g.userData.ilerlet = (d) => {
    if (!d) return;
    for (const q of pabuclar) { q.u += d; yerlestir(q); }
    pabucIM.instanceMatrix.needsUpdate = true; disIM.instanceMatrix.needsUpdate = true;
    for (const [m, rr] of donenler) m.rotation.x += d / rr;
  };
  return g;
}

// 1) 20 t Sınıfı Gerçekçi Paletli Ekskavatör (Kepçe)
export function kepceOlustur() {
  const sari = mat('araba', '#e3a214', { roughness: 0.42, metalness: 0.15 });
  const koyu = mat('araba', '#22252b', { roughness: 0.72, metalness: 0.25 });
  const antrasit = mat('araba', '#353a42', { roughness: 0.55, metalness: 0.35 });
  const celik = mat('araba', '#5a6069', { roughness: 0.45, metalness: 0.5 });
  const krom = mat('araba', '#dce2e8', { roughness: 0.18, metalness: 0.85 });
  const cam = new THREE.MeshStandardMaterial({ color: '#1b2e3a', transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.2 });
  const toprakM = mat('arazi', '#6a4b30', { roughness: 0.92 });
  const tepeM = new THREE.MeshBasicMaterial({ color: '#ff9518' });
  const farM = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
  const seritTex = uyariSeritDokusu();
  const seritM = seritTex ? new THREE.MeshLambertMaterial({ map: seritTex }) : mat('araba', '#c8291d');

  const grup = new THREE.Group();
  grup.name = 'kepce';
  grup.rotation.order = 'YXZ';

  // Alt yürüyüş takımı (pabuçlu çift palet + H-şasi + döner dişli halkası)
  const paletler = [-1.28, 1.28].map((sx) => paletTakimiKur(grup, sx, { uzunluk: 4.45, yukseklik: 0.80, en: 0.64, koyu, celik, sari }));
  ekleKutu(grup, 2.05, 0.34, 2.55, koyu, 0, 0.56, 0);
  ekleKutu(grup, 2.35, 0.22, 0.75, antrasit, 0, 0.54, 0.95);
  ekleKutu(grup, 2.35, 0.22, 0.75, antrasit, 0, 0.54, -0.95);
  const halka = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.02, 0.30, 16), celik);
  halka.position.set(0, 0.86, 0);
  grup.add(halka);

  // Dönen üst yapı (J/L veya sağ tık fare sol/sağ ile 360° döner)
  const kabinGrup = new THREE.Group();
  kabinGrup.position.set(0, 1.02, 0);
  grup.add(kabinGrup);

  // Ana üst platform + yan kapaklar + soğutma ızgaraları
  ekleKutu(kabinGrup, 2.58, 0.24, 3.65, koyu, 0, 0.12, -0.35);
  ekleKutu(kabinGrup, 2.48, 0.92, 2.65, sari, 0, 0.68, -0.45);
  // Motor kaputu (yükseltilmiş üst kapak + hava ızgaraları)
  ekleKutu(kabinGrup, 1.48, 0.36, 1.95, sari, -0.32, 1.28, -0.82);
  ekleKutu(kabinGrup, 1.15, 0.08, 1.45, koyu, -0.32, 1.48, -0.82);
  ekleKutu(kabinGrup, 0.06, 0.52, 1.35, koyu, -1.26, 0.72, -0.78); // sol yan ızgara
  ekleKutu(kabinGrup, 0.06, 0.52, 1.15, koyu, 1.26, 0.72, -0.85);  // sağ yan ızgara

  // Ağır arka karşı ağırlık (kavisli görünüm + uyarı şeridi + korkuluklar)
  ekleKutu(kabinGrup, 2.62, 1.04, 0.78, antrasit, 0, 0.64, -2.02);
  ekleKutu(kabinGrup, 2.44, 0.98, 0.32, antrasit, 0, 0.64, -2.44);
  ekleKutu(kabinGrup, 2.54, 0.22, 0.92, sari, 0, 1.12, -2.05);
  ekleKutu(kabinGrup, 2.38, 0.20, 0.06, seritM, 0, 0.52, -2.62); // arka kırmızı-beyaz şerit

  // Egzoz borusu + ön filtre + üst emniyet korkulukları
  const egzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 1.15, 8), koyu);
  egzoz.position.set(-0.68, 1.78, -1.35);
  const egzozUc = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.26, 8), koyu);
  egzozUc.position.set(-0.68, 2.38, -1.42);
  egzozUc.rotation.x = -0.55;
  const havaFiltre = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 8), koyu);
  havaFiltre.position.set(-0.18, 1.62, -1.48);
  kabinGrup.add(egzoz, egzozUc, havaFiltre);
  for (const rz of [-1.72, -0.95, -0.25]) ekleKutu(kabinGrup, 0.04, 0.58, 0.04, koyu, -1.16, 1.44, rz);
  ekleKutu(kabinGrup, 0.04, 0.04, 1.55, koyu, -1.16, 1.72, -0.98);

  // Camlı ROPS operatör kabini (sol/ön taraf; yarı saydam camdan oturan baretli operatör görünür!)
  const kabX = 0.72, kabZ = 0.58;
  ekleKutu(kabinGrup, 1.16, 0.38, 1.72, sari, kabX, 0.45, kabZ); // alt kabin kaidesi
  ekleKutu(kabinGrup, 1.18, 0.14, 1.78, sari, kabX, 2.32, kabZ); // tavan + üst yağmurluk
  ekleKutu(kabinGrup, 1.12, 1.65, 0.14, sari, kabX, 1.48, kabZ - 0.80); // arka duvar
  // 4 köşe ROPS direği
  for (const [dx, dz] of [[-0.54, 0.82], [0.54, 0.82], [-0.54, -0.78], [0.54, -0.78]]) {
    ekleKutu(kabinGrup, 0.08, 1.68, 0.08, koyu, kabX + dx, 1.46, kabZ + dz);
  }
  // Yarı saydam ön, sol ve sağ camlar
  ekleKutu(kabinGrup, 1.02, 1.56, 0.04, cam, kabX, 1.46, kabZ + 0.83);
  ekleKutu(kabinGrup, 0.04, 1.48, 1.52, cam, kabX + 0.56, 1.48, kabZ + 0.02);
  ekleKutu(kabinGrup, 0.04, 1.48, 1.52, cam, kabX - 0.56, 1.48, kabZ + 0.02);
  // Kabin içi koltuk + ikiz kumanda kolları + OTURAN BARETLİ OPERATÖR
  ekleKutu(kabinGrup, 0.52, 0.42, 0.50, koyu, kabX, 0.82, kabZ - 0.12);
  ekleKutu(kabinGrup, 0.48, 0.68, 0.12, koyu, kabX, 1.24, kabZ - 0.34);
  for (const jx of [-0.26, 0.26]) ekleKutu(kabinGrup, 0.04, 0.34, 0.04, koyu, kabX + jx, 1.18, kabZ + 0.25, 0.18);
  const operator = oturanOperator(710);
  operator.grup.position.set(kabX, 0.44, kabZ - 0.04);
  kabinGrup.add(operator.grup);
  // Tavan LED çalışma lambaları + dönen turuncu tepe lambası + yan ayna
  for (const lx of [-0.34, 0.34]) ekleKutu(kabinGrup, 0.16, 0.10, 0.08, farM, kabX + lx, 2.30, kabZ + 0.90);
  const tepe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.20, 8), tepeM);
  tepe.position.set(kabX, 2.48, kabZ - 0.15);
  ekleKutu(kabinGrup, 0.08, 0.28, 0.16, koyu, kabX + 0.68, 1.92, kabZ + 0.72); // ayna
  kabinGrup.add(tepe);

  // Bom montaj kulakları (üst yapıda)
  const bomX = -0.28;
  ekleKutu(kabinGrup, 0.62, 0.72, 0.78, antrasit, bomX, 0.78, 0.92);

  // ---- Eklem 1: Açılı Bom (I/K veya sağ tık fare yukarı/aşağı) ----
  const bom = new THREE.Group();
  bom.position.set(bomX, 0.98, 1.05);
  kabinGrup.add(bom);
  // Alt + üst kademeli ağır kutu kesitli bom + pim başları
  ekleKutu(bom, 0.46, 0.56, 2.95, sari, 0, 0.86, 1.28, -0.58);
  ekleKutu(bom, 0.40, 0.48, 2.75, sari, 0, 1.88, 3.38, -0.14);
  // Bom üstü çalışma farı ve hidrolik boru hattı
  ekleKutu(bom, 0.14, 0.10, 0.10, farM, 0.26, 0.95, 1.35);
  ekleKutu(bom, 0.06, 0.06, 2.4, koyu, 0.22, 1.15, 1.45, -0.58);

  // Bom hidrolik bağlantı noktaları
  const bomSilTabanL = new THREE.Object3D(); bomSilTabanL.position.set(bomX - 0.34, 0.54, 1.32); kabinGrup.add(bomSilTabanL);
  const bomSilTabanR = new THREE.Object3D(); bomSilTabanR.position.set(bomX + 0.34, 0.54, 1.32); kabinGrup.add(bomSilTabanR);
  const bomSilUcL = new THREE.Object3D(); bomSilUcL.position.set(-0.32, 1.48, 2.22); bom.add(bomSilUcL);
  const bomSilUcR = new THREE.Object3D(); bomSilUcR.position.set(0.32, 1.48, 2.22); bom.add(bomSilUcR);

  // ---- Eklem 2: Arm / Dipper (U/O veya Shift + sağ tık) ----
  const arm = new THREE.Group();
  arm.position.set(0, 2.08, 4.68);
  bom.add(arm);
  ekleKutu(arm, 0.32, 3.15, 0.36, sari, 0, -1.22, 0.18, -0.14);
  ekleKutu(arm, 0.38, 0.65, 0.38, sari, 0, 0.28, -0.12, 0.22); // üst krank kulağı
  // Pim kapakları
  const pimGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.52, 10).rotateZ(Math.PI / 2);
  arm.add(new THREE.Mesh(pimGeo, celik));

  const armSilTaban = new THREE.Object3D(); armSilTaban.position.set(0, 2.04, 2.18); bom.add(armSilTaban);
  const armSilUc = new THREE.Object3D(); armSilUc.position.set(0, 0.55, -0.22); arm.add(armSilUc);

  // ---- Eklem 3: 5 Dişli Kavisli Kova (N/M veya fare tekerleği) ----
  const kova = new THREE.Group();
  kova.position.set(0, -2.76, 0.42);
  arm.add(kova);
  // Kavisli çok parçalı kova sırtı + yan kesiciler + kalın kesme bıçağı
  ekleKutu(kova, 1.32, 0.52, 0.11, antrasit, 0, -0.14, -0.34, 0.28);
  ekleKutu(kova, 1.32, 0.46, 0.11, antrasit, 0, -0.52, -0.36, -0.35);
  ekleKutu(kova, 1.32, 0.12, 0.96, koyu, 0, -0.74, 0.12, 0.04);
  ekleKutu(kova, 1.36, 0.14, 0.22, celik, 0, -0.74, 0.58); // kesme ağzı
  ekleKutu(kova, 0.12, 0.82, 0.98, antrasit, -0.64, -0.34, 0.08);
  ekleKutu(kova, 0.12, 0.82, 0.98, antrasit, 0.64, -0.34, 0.08);
  // 5 dövme çelik kova dişi
  for (const tx of [-0.50, -0.25, 0, 0.25, 0.50]) {
    const dis = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.34, 5).rotateX(Math.PI / 2), celik);
    dis.position.set(tx, -0.74, 0.80);
    dis.castShadow = true;
    kova.add(dis);
  }
  // Kova bağlantı kulağı + hidrolik silindir uçları
  const kovaSilTaban = new THREE.Object3D(); kovaSilTaban.position.set(0, -0.38, -0.24); arm.add(kovaSilTaban);
  const kovaSilUc = new THREE.Object3D(); kovaSilUc.position.set(0, 0.22, -0.34); kova.add(kovaSilUc);
  ekleKutu(kova, 0.28, 0.32, 0.38, sari, 0, 0.12, -0.24);

  // Kova içi çok kümeli dinamik toprak yığını (doldukça kabarır)
  const kovaToprak = new THREE.Group();
  const anaTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), toprakM);
  anaTop.scale.set(1.06, 0.72, 0.95);
  anaTop.position.set(0, -0.28, 0.10);
  const yanTop1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), toprakM);
  yanTop1.position.set(-0.28, -0.18, 0.22);
  const yanTop2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), toprakM);
  yanTop2.position.set(0.28, -0.20, 0.18);
  kovaToprak.add(anaTop, yanTop1, yanTop2);
  kovaToprak.visible = false;
  kova.add(kovaToprak);

  // 4 gerçek hidrolik silindir (2 bom + 1 arm + 1 kova)
  const silindirler = [
    hidrolikSilindirKur(kabinGrup, bomSilTabanL, bomSilUcL, { cap: 0.088, govdeOran: 0.55, govdeM: koyu, kromM: krom }),
    hidrolikSilindirKur(kabinGrup, bomSilTabanR, bomSilUcR, { cap: 0.088, govdeOran: 0.55, govdeM: koyu, kromM: krom }),
    hidrolikSilindirKur(bom, armSilTaban, armSilUc, { cap: 0.082, govdeOran: 0.56, govdeM: koyu, kromM: krom }),
    hidrolikSilindirKur(arm, kovaSilTaban, kovaSilUc, { cap: 0.072, govdeOran: 0.56, govdeM: koyu, kromM: krom }),
  ];

  // Kova ucu izleme düğümü
  const kovaUcu = new THREE.Object3D();
  kovaUcu.position.set(0, -0.78, 0.78);
  kova.add(kovaUcu);

  const acilar = { kabin: 0, bom: 0.22, arm: -0.36, kova: 0.28 };
  function eklemleriUygula() {
    kabinGrup.rotation.y = acilar.kabin;
    bom.rotation.x = acilar.bom;
    arm.rotation.x = acilar.arm;
    kova.rotation.x = acilar.kova;
    for (const s of silindirler) s.guncelle();
  }
  eklemleriUygula();

  return {
    grup,
    paletler,
    kabinGrup,
    acilar,
    eklemleriUygula,
    kovaDunyaKonum(hedef = new THREE.Vector3()) {
      grup.updateMatrixWorld(true);
      return kovaUcu.getWorldPosition(hedef);
    },
    toprakOran(oran) {
      const o = Math.max(0, Math.min(1, oran));
      kovaToprak.visible = o > 0.04;
      if (kovaToprak.visible) kovaToprak.scale.set(0.82 + o * 0.28, 0.30 + o * 0.68, 0.75 + o * 0.30);
    },
  };
}

// 2) Gerçekçi Paletli Dozer (itme kolları, bıçak hidrolikleri, ön toprak yığını, arka 3 dişli riper, operatör)
export function dozerOlustur() {
  const sari = mat('araba', '#e3a214', { roughness: 0.42, metalness: 0.15 });
  const koyu = mat('araba', '#23262c', { roughness: 0.72, metalness: 0.25 });
  const celik = mat('araba', '#5a606a', { roughness: 0.42, metalness: 0.5 });
  const krom = mat('araba', '#dce2e8', { roughness: 0.18, metalness: 0.85 });
  const cam = new THREE.MeshStandardMaterial({ color: '#1b2e3a', transparent: true, opacity: 0.42, roughness: 0.15 });
  const toprakM = mat('arazi', '#725234', { roughness: 0.94 });
  const tepeM = new THREE.MeshBasicMaterial({ color: '#ff9518' });
  const farM = new THREE.MeshBasicMaterial({ color: '#fff4cf' });

  const grup = new THREE.Group();
  grup.name = 'dozer';
  grup.rotation.order = 'YXZ';

  // Pabuçlu ağır paletler
  const paletler = [-1.28, 1.28].map((sx) => paletTakimiKur(grup, sx, { uzunluk: 4.05, yukseklik: 0.88, en: 0.66, koyu, celik, sari }));

  // Eğimli ağır motor kaputu + ön radyatör ızgarası + egzoz + tutamaklar
  ekleKutu(grup, 1.72, 1.25, 2.85, sari, 0, 1.30, 0.38);
  ekleKutu(grup, 1.62, 0.32, 2.65, sari, 0, 1.98, 0.32, 0.08);
  ekleKutu(grup, 1.48, 1.02, 0.14, koyu, 0, 1.32, 1.84);
  for (let i = -3; i <= 3; i++) ekleKutu(grup, 1.36, 0.04, 0.16, celik, 0, 1.32 + i * 0.13, 1.86);
  const egzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.35, 8), koyu);
  egzoz.position.set(0.42, 2.52, 0.98);
  const onFiltre = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 8), koyu);
  onFiltre.position.set(-0.36, 2.28, 1.15);
  grup.add(egzoz, onFiltre);

  // Camlı ROPS operatör kabini + içinde oturan baretli operatör
  const kz = -0.82;
  ekleKutu(grup, 1.72, 0.35, 1.62, sari, 0, 1.72, kz);
  ekleKutu(grup, 1.76, 0.14, 1.68, sari, 0, 3.16, kz);
  for (const [dx, dz] of [[-0.80, 0.74], [0.80, 0.74], [-0.80, -0.74], [0.80, -0.74]]) {
    ekleKutu(grup, 0.09, 1.35, 0.09, koyu, dx, 2.48, kz + dz);
  }
  ekleKutu(grup, 1.56, 1.18, 0.04, cam, 0, 2.48, kz + 0.76);
  ekleKutu(grup, 1.56, 1.18, 0.04, cam, 0, 2.48, kz - 0.76);
  ekleKutu(grup, 0.04, 1.18, 1.44, cam, -0.82, 2.48, kz);
  ekleKutu(grup, 0.04, 1.18, 1.44, cam, 0.82, 2.48, kz);
  const op = oturanOperator(711);
  op.grup.position.set(0, 1.55, kz);
  grup.add(op.grup);
  for (const fx of [-0.56, 0.56]) ekleKutu(grup, 0.18, 0.11, 0.08, farM, fx, 3.16, kz + 0.86);
  const tepe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.20, 8), tepeM);
  tepe.position.set(0, 3.32, kz);
  grup.add(tepe);

  // Ön kavisli çelik dozer bıçağı + itme kolları + diyagonal destekler + bıçak önü toprak yığını
  const bicakGrup = new THREE.Group();
  bicakGrup.position.set(0, 0.58, 0.15);
  grup.add(bicakGrup);
  for (const sx of [-1.52, 1.52]) {
    ekleKutu(bicakGrup, 0.18, 0.22, 2.75, koyu, sx, -0.04, 1.42); // ağır itme kolu
    ekleKutu(bicakGrup, 0.10, 0.10, 1.65, celik, sx * 0.82, 0.42, 1.98, -0.35, sx > 0 ? 0.16 : -0.16);
  }
  // Kavisli semi-U bıçak gövdesi (3 açılı panel + çelik sıyırma ağzı + yan kanatlar)
  ekleKutu(bicakGrup, 3.92, 0.62, 0.18, sari, 0, 0.02, 2.72, 0.24);
  ekleKutu(bicakGrup, 3.92, 0.62, 0.18, sari, 0, 0.58, 2.74, -0.18);
  ekleKutu(bicakGrup, 3.96, 0.22, 0.26, celik, 0, -0.34, 2.80); // sertleştirilmiş kesme bıçağı
  for (const sx of [-1.96, 1.96]) ekleKutu(bicakGrup, 0.14, 1.15, 0.52, celik, sx, 0.22, 2.86, 0, sx > 0 ? -0.25 : 0.25);

  // Bıçak önünde biriken toprak yığını (itme sırasında dinamik büyür)
  const bicakToprak = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), toprakM);
  bicakToprak.scale.set(2.3, 0.65, 0.85);
  bicakToprak.position.set(0, -0.08, 3.22);
  bicakToprak.visible = false;
  bicakGrup.add(bicakToprak);

  // İkiz bıçak kaldırma hidrolik silindirleri (gövde üstü → bıçak sırtı)
  const bSilTabanL = new THREE.Object3D(); bSilTabanL.position.set(-0.92, 1.88, 1.72); grup.add(bSilTabanL);
  const bSilTabanR = new THREE.Object3D(); bSilTabanR.position.set(0.92, 1.88, 1.72); grup.add(bSilTabanR);
  const bSilUcL = new THREE.Object3D(); bSilUcL.position.set(-0.92, 0.42, 2.58); bicakGrup.add(bSilUcL);
  const bSilUcR = new THREE.Object3D(); bSilUcR.position.set(0.92, 0.42, 2.58); bicakGrup.add(bSilUcR);
  const silL = hidrolikSilindirKur(grup, bSilTabanL, bSilUcL, { cap: 0.078, govdeOran: 0.55, govdeM: koyu, kromM: krom });
  const silR = hidrolikSilindirKur(grup, bSilTabanR, bSilUcR, { cap: 0.078, govdeOran: 0.55, govdeM: koyu, kromM: krom });

  // Arka 3 dişli ağır riper (kaya/sert zemin sökücü)
  const riper = new THREE.Group();
  riper.position.set(0, 0.88, -2.18);
  grup.add(riper);
  ekleKutu(riper, 2.25, 0.34, 0.44, koyu, 0, 0.12, -0.35);
  for (const rx of [-0.82, 0, 0.82]) {
    ekleKutu(riper, 0.14, 0.96, 0.28, celik, rx, -0.32, -0.45, 0.24);
    ekleKutu(riper, 0.16, 0.18, 0.34, sari, rx, -0.78, -0.25, 0.1);
  }
  for (const rx of [-0.65, 0.65]) ekleKutu(riper, 0.12, 0.12, 0.78, krom, rx, 0.38, -0.02, -0.42);

  const bicakUcu = new THREE.Object3D();
  bicakUcu.position.set(0, -0.38, 2.86);
  bicakGrup.add(bicakUcu);

  let bicakYuk = 0.26;
  function bicakAyarla(v) {
    bicakYuk = Math.max(-0.18, Math.min(0.72, v));
    bicakGrup.position.y = 0.46 + bicakYuk;
    silL.guncelle();
    silR.guncelle();
  }
  bicakAyarla(bicakYuk);

  return {
    grup,
    paletler,
    get bicakYuk() { return bicakYuk; },
    bicakAyarla,
    toprakYiginOran(oran) {
      const o = Math.max(0, Math.min(1, oran));
      bicakToprak.visible = o > 0.06;
      if (bicakToprak.visible) bicakToprak.scale.set(1.8 + o * 0.85, 0.35 + o * 0.58, 0.6 + o * 0.48);
    },
    bicakDunyaKonum(hedef = new THREE.Vector3()) {
      grup.updateMatrixWorld(true);
      return bicakUcu.getWorldPosition(hedef);
    },
  };
}

// 3) Gerçekçi 3 Dingilli Damperli Kamyon (kabin + sürücü, şasi, çamurluklar, teleskopik piston, açılır arka kapak)
export function kamyonOlustur() {
  const sari = mat('araba', '#e3a214', { roughness: 0.45, metalness: 0.18 });
  const turuncu = mat('araba', '#cf5e16', { roughness: 0.4, metalness: 0.15 });
  const koyu = mat('araba', '#22252b', { roughness: 0.72, metalness: 0.25 });
  const celik = mat('araba', '#585f68', { roughness: 0.45, metalness: 0.5 });
  const jantM = mat('araba', '#b8bec6', { roughness: 0.32, metalness: 0.65 });
  const krom = mat('araba', '#dce2e8', { roughness: 0.18, metalness: 0.85 });
  const cam = new THREE.MeshStandardMaterial({ color: '#1b2e3a', transparent: true, opacity: 0.42, roughness: 0.15 });
  const toprakM = mat('arazi', '#725134', { roughness: 0.94 });
  const farM = new THREE.MeshBasicMaterial({ color: '#fff3c4' });
  const stopM = new THREE.MeshBasicMaterial({ color: '#d9281e' });
  const tepeM = new THREE.MeshBasicMaterial({ color: '#ff9518' });
  const seritTex = uyariSeritDokusu();
  const seritM = seritTex ? new THREE.MeshLambertMaterial({ map: seritTex }) : mat('araba', '#c8291d');

  const grup = new THREE.Group();
  grup.name = 'damperli_kamyon';
  grup.rotation.order = 'YXZ';

  // Çift C-profil çelik şasi kirişi + yan yakıt/hava tankları + arka çamurluklar
  for (const sx of [-0.52, 0.52]) ekleKutu(grup, 0.22, 0.34, 7.1, koyu, sx, 0.94, -0.15);
  ekleKutu(grup, 1.4, 0.22, 0.4, koyu, 0, 0.94, -3.55); // arka tampon
  ekleKutu(grup, 2.35, 0.16, 0.08, seritM, 0, 0.72, -3.65); // arka reflektör
  ekleKutu(grup, 0.52, 0.54, 1.35, celik, -1.04, 0.86, 0.55); // dizel yakıt tankı
  ekleKutu(grup, 0.46, 0.46, 0.92, koyu, 1.02, 0.84, 0.68);   // akü & hava tüpleri
  // Arka çift dingil üstü çamurluk kemerleri
  for (const sx of [-1.20, 1.20]) {
    ekleKutu(grup, 0.56, 0.10, 2.95, koyu, sx, 1.24, -1.85);
    ekleKutu(grup, 0.56, 0.52, 0.06, koyu, sx, 0.72, -3.32); // arka paçalık
  }

  // Ön kamyon kabini (yarı saydam camlar + içinde oturan şoför + aynalar + basamak + dikey egzoz)
  ekleKutu(grup, 2.44, 0.82, 2.18, turuncu, 0, 1.54, 2.28); // alt gövde
  ekleKutu(grup, 2.40, 0.18, 2.12, turuncu, 0, 2.96, 2.25); // tavan
  ekleKutu(grup, 2.40, 1.04, 0.18, turuncu, 0, 2.40, 1.28); // arka duvar
  for (const [dx, dz] of [[-1.16, 3.30], [1.16, 3.30], [-1.16, 1.32], [1.16, 1.32]]) {
    ekleKutu(grup, 0.10, 1.02, 0.10, turuncu, dx, 2.40, dz);
  }
  ekleKutu(grup, 2.18, 0.92, 0.05, cam, 0, 2.42, 3.34); // ön cam
  ekleKutu(grup, 0.05, 0.86, 1.65, cam, -1.20, 2.42, 2.34);
  ekleKutu(grup, 0.05, 0.86, 1.65, cam, 1.20, 2.42, 2.34);
  // Şoför (sol direksiyon başında)
  const sofor = oturanOperator(712);
  sofor.grup.position.set(0.58, 1.18, 2.22);
  grup.add(sofor.grup);
  // Panjur + çelik tampon + farlar + yan aynalar + dikey egzoz + tepe lambası
  ekleKutu(grup, 1.98, 0.58, 0.14, koyu, 0, 1.48, 3.40);
  for (let i = -2; i <= 2; i++) ekleKutu(grup, 1.82, 0.04, 0.16, celik, 0, 1.48 + i * 0.11, 3.42);
  ekleKutu(grup, 2.54, 0.34, 0.36, koyu, 0, 0.92, 3.48);
  for (const fx of [-0.90, 0.90]) {
    ekleKutu(grup, 0.38, 0.22, 0.08, farM, fx, 1.28, 3.41);
    ekleKutu(grup, 0.10, 0.44, 0.18, koyu, fx * 1.48, 2.44, 3.05); // yan ayna
    ekleKutu(grup, 0.32, 0.14, 0.08, stopM, fx * 1.05, 0.94, -3.60); // arka stop
  }
  const kamEgzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 2.35, 8), celik);
  kamEgzoz.position.set(-1.18, 2.32, 1.08);
  const tepe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 8), tepeM);
  tepe.position.set(0, 3.14, 2.35);
  grup.add(kamEgzoz, tepe);

  // 3 dingil ağır kamyon lastikleri (ön tekli + arka 2 çiftli dingil)
  const tekerler = [];
  const onLastikG = new THREE.CylinderGeometry(0.56, 0.56, 0.36, 14).rotateZ(Math.PI / 2);
  const arkaLastikG = new THREE.CylinderGeometry(0.56, 0.56, 0.54, 14).rotateZ(Math.PI / 2);
  const jantGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.58, 10).rotateZ(Math.PI / 2);
  const bijonGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.62, 8).rotateZ(Math.PI / 2);
  for (const [tx, tz, cift] of [
    [-1.18, 2.38, false], [1.18, 2.38, false],
    [-1.16, -1.12, true], [1.16, -1.12, true],
    [-1.16, -2.52, true], [1.16, -2.52, true],
  ]) {
    const t = new THREE.Group();
    t.position.set(tx, 0.56, tz);
    const lm = new THREE.Mesh(cift ? arkaLastikG : onLastikG, koyu);
    lm.castShadow = true;
    const jm = new THREE.Mesh(jantGeo, jantM);
    jm.scale.x = cift ? 1.0 : 0.66;
    const bm = new THREE.Mesh(bijonGeo, koyu);
    bm.scale.x = cift ? 1.0 : 0.66;
    t.add(lm, jm, bm);
    grup.add(t);
    tekerler.push(t);
  }

  // Nervürlü çelik damper kasası (arka menteşe z = -3.35 etrafında X döner; B ile kalkar!)
  const damper = new THREE.Group();
  damper.position.set(0, 1.18, -3.35);
  grup.add(damper);

  ekleKutu(damper, 2.54, 0.18, 4.55, sari, 0, 0.10, 2.22);
  ekleKutu(damper, 0.16, 1.38, 4.55, sari, -1.21, 0.80, 2.22);
  ekleKutu(damper, 0.16, 1.38, 4.55, sari, 1.21, 0.80, 2.22);
  ekleKutu(damper, 2.54, 1.54, 0.18, sari, 0, 0.88, 4.42);
  ekleKutu(damper, 2.54, 0.14, 1.32, sari, 0, 1.66, 4.96); // kabin koruyucu siper
  // Yan duvar güçlendirici dış nervür kaburgaları
  for (const rz of [0.45, 1.45, 2.45, 3.45, 4.25]) {
    ekleKutu(damper, 0.08, 1.34, 0.12, sari, -1.30, 0.80, rz);
    ekleKutu(damper, 0.08, 1.34, 0.12, sari, 1.30, 0.80, rz);
  }
  // Üstten menteşeli arka kapak (damper kalktıkça kendiliğinden açılır!)
  const arkaKapak = new THREE.Group();
  arkaKapak.position.set(0, 1.44, 0.02);
  ekleKutu(arkaKapak, 2.32, 1.24, 0.12, sari, 0, -0.62, 0);
  damper.add(arkaKapak);

  // Teleskopik damper hidrolik pistonu (şasi → kasa ön tabanı)
  const dSilTaban = new THREE.Object3D(); dSilTaban.position.set(0, 0.92, 0.72); grup.add(dSilTaban);
  const dSilUc = new THREE.Object3D(); dSilUc.position.set(0, 0.25, 4.18); damper.add(dSilUc);
  const damperSil = hidrolikSilindirKur(grup, dSilTaban, dSilUc, { cap: 0.11, govdeOran: 0.42, govdeM: koyu, kromM: krom });

  // Kasa içi çok kümeli toprak yığını (hacme göre büyür)
  // Kasadaki yük: alttan üste dolan toprak topları yığını (kova ile aynı görünüm; doluluk kadarı görünür)
  const kasaToprak = new THREE.Group();
  const KTN = 720;
  const kasaToplar = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), KTN);
  kasaToplar.castShadow = true; kasaToplar.receiveShadow = true; kasaToplar.frustumCulled = false;
  {
    const o = new THREE.Object3D(), c = new THREE.Color(), dizi = [];
    let t = 11;
    const rnd = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
    for (let i = 0; i < KTN; i++) {
      const x = (rnd() - 0.5) * 2.0, z = 0.45 + rnd() * 3.6;
      const tepe = 1.3 * Math.pow(Math.max(0, 1 - (x / 1.12) ** 2), 0.7) * Math.pow(Math.max(0, 1 - ((z - 2.25) / 2.05) ** 2), 0.5);
      dizi.push({ x, z, y: 0.2 + rnd() * Math.max(0.15, tepe), r: 0.09 + rnd() * 0.1 });
    }
    dizi.sort((a, b) => a.y - b.y);
    dizi.forEach((q, i) => {
      o.position.set(q.x, q.y, q.z); o.rotation.set(rnd() * 6, rnd() * 6, 0); o.scale.set(q.r, q.r * 0.8, q.r); o.updateMatrix();
      kasaToplar.setMatrixAt(i, o.matrix);
      kasaToplar.setColorAt(i, c.set('#ad8e66').multiplyScalar(0.75 + rnd() * 0.5));
    });
  }
  kasaToplar.count = 0;
  kasaToprak.add(kasaToplar);
  kasaToprak.visible = false;
  damper.add(kasaToprak);

  // Yükleme hedef halkası (kepçe doluyken kamyon kasasının üstünde belirir!)
  const hedefM = new THREE.MeshBasicMaterial({ color: '#4fe07d', side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
  hedefM.userData.outlineParameters = { visible: false };
  const hedefHalka = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.32, 24).rotateX(-Math.PI / 2), hedefM);
  hedefHalka.position.set(0, 1.62, 2.22);
  hedefHalka.visible = false;
  damper.add(hedefHalka);

  const kasaMerkez = new THREE.Object3D(); kasaMerkez.position.set(0, 1.15, 2.22); damper.add(kasaMerkez);
  const arkaUcu = new THREE.Object3D(); arkaUcu.position.set(0, 0.25, -0.78); damper.add(arkaUcu);

  let damperAci = 0;
  function damperAyarla(a) {
    damperAci = Math.max(0, Math.min(0.84, a));
    damper.rotation.x = -damperAci;
    arkaKapak.rotation.x = damperAci * 1.12; // yerçekimiyle açılır
    damperSil.guncelle();
  }
  damperAyarla(0);

  return {
    grup,
    tekerler,
    damper,
    hedefHalka,
    get damperAci() { return damperAci; },
    damperAyarla,
    yukOran(oran) {
      const o = Math.max(0, Math.min(1, oran));
      kasaToprak.visible = o > 0.01;
      kasaToplar.count = Math.round(o * KTN);
    },
    kasaDunyaKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return kasaMerkez.getWorldPosition(v); },
    arkaDokumKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return arkaUcu.getWorldPosition(v); },
  };
}

// Yuvarlak nokta dokusu (kare piksel yerine): yumuşak = toz bulutu / duman, sert = toprak kırıntısı
const _noktaDoku = {};
export function noktaDokusu(yumusak) {
  if (typeof document === 'undefined') return null;
  const ad = yumusak ? 'y' : 's';
  if (_noktaDoku[ad]) return _noktaDoku[ad];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 31);
  if (yumusak) { gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (_noktaDoku[ad] = t);
}

// Çift katmanlı çamur / toprak parçacıkları + kuru toz bulutu (Points)
export function camurTozuOlustur(adet = 160) {
  const g = new THREE.Group();
  const katman = (say, renk, boyut, yercekimi) => {
    const pos = new Float32Array(say * 3), vel = new Float32Array(say * 3), omur = new Float32Array(say);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const tozMu = renk === '#bfa47e';
    const m = new THREE.PointsMaterial({ color: renk, size: boyut, map: noktaDokusu(tozMu), alphaTest: tozMu ? 0 : 0.5, transparent: true, opacity: tozMu ? 0.42 : 0.95, depthWrite: false });
    const pts = new THREE.Points(geo, m);
    pts.frustumCulled = false;
    pts.visible = false;
    g.add(pts);
    let sira = 0;
    return {
      yay(x, y, z, vx, vy, vz, n = 3) {
        pts.visible = true;
        for (let k = 0; k < n; k++) {
          const i = sira; sira = (sira + 1) % say;
          pos[i * 3] = x + (Math.random() - 0.5) * 0.85;
          pos[i * 3 + 1] = y + 0.15 + Math.random() * 0.3;
          pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.85;
          vel[i * 3] = vx + (Math.random() - 0.5) * 2.4;
          vel[i * 3 + 1] = vy + (yercekimi > 2 ? 1.5 + Math.random() * 1.9 : 0.8 + Math.random() * 0.9);
          vel[i * 3 + 2] = vz + (Math.random() - 0.5) * 2.4;
          omur[i] = yercekimi > 2 ? 0.48 + Math.random() * 0.42 : 0.95 + Math.random() * 0.75;
        }
      },
      guncelle(dt) {
        let canli = 0;
        for (let i = 0; i < say; i++) {
          if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
          omur[i] -= dt;
          vel[i * 3 + 1] -= yercekimi * dt;
          pos[i * 3] += vel[i * 3] * dt;
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
          pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          canli++;
        }
        geo.attributes.position.needsUpdate = true;
        if (canli === 0) pts.visible = false;
      },
    };
  };
  const toprak = katman(adet, '#563a20', 0.13, 9.6); // minik kırıntılar (asıl toprak akışı kazi.js tanelerinde)
  const toz = katman(Math.round(adet * 0.65), '#bfa47e', 1.6, 0.35);
  return {
    points: g,
    yay(x, y, z, vx, vy, vz, say = 3) {
      toprak.yay(x, y, z, vx, vy, vz, say);
      toz.yay(x, y + 0.35, z, vx * 0.35, Math.max(0.3, vy * 0.35), vz * 0.35, Math.max(1, Math.ceil(say * 0.6)));
    },
    guncelle(dt) { toprak.guncelle(dt); toz.guncelle(dt); },
  };
}

// Baretli ve turuncu yelekli ayakta işçi yardımcısı
function santiyeIscisi(tohum, x, z, yon, zemin) {
  const baretM = mat('araba', '#f2c324');
  const yelekM = mat('araba', '#ff6c17');
  const k = karakterOlustur(tohum);
  k.grup.position.set(x, zemin.y(x, z), z);
  k.grup.rotation.y = yon;
  const baret = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), baretM);
  baret.position.set(0, 1.72, 0);
  const yelek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.25), yelekM);
  yelek.position.set(0, 1.24, 0);
  k.grup.add(baret, yelek);
  return k;
}

// Yaşayan şantiye donatısı: ofis, çit, ışık kuleleri, yakıt tankı, jeneratör, seyyar tuvalet,
// uyarı tabelaları, tekerlek yıkama havuzu, işaretçi işçi + yürüyen işçiler, yükleme & döküm alanları
export function santiyeDonatiKur(merkez, zemin, maxAniso = 4) {
  const grup = new THREE.Group();
  grup.name = 'santiye_donati';
  const { x: cx, z: cz } = merkez;

  const kontM = mat('bina', '#28567d');
  const beyazM = mat('bina', '#ece8df');
  const turuncuM = mat('araba', '#e8611a');
  const sariM = mat('araba', '#e3a214');
  const kirmiziM = mat('araba', '#b8291e');
  const maviM = mat('bina', '#2772b5');
  const direkM = mat('bina', '#464b54');
  const betonM = mat('yol', '#8d8b84');
  const suM = new THREE.MeshStandardMaterial({ color: '#5b6659', roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.86 });
  const lambaM = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
  const toprakM = mat('arazi', '#856544');

  // 1) Konteyner ofis + "AĞRI DAĞI ŞANTİYESİ" tabelası
  const ox = cx - 26, oz = cz - 24, oy = zemin.y(ox, oz);
  ekleKutu(grup, 6.4, 2.75, 2.65, kontM, ox, oy + 1.28, oz, 0, 0.2);
  ekleKutu(grup, 6.6, 0.14, 2.85, beyazM, ox, oy + 2.70, oz, 0, 0.2);
  ekleKutu(grup, 1.0, 1.98, 0.12, beyazM, ox - 1.2, oy + 1.00, oz + 1.34, 0, 0.2);
  ekleKutu(grup, 1.45, 0.96, 0.12, mat('bina', '#263947'), ox + 1.3, oy + 1.58, oz + 1.34, 0, 0.2);
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: ox, y: oy + 3.52, z: oz + 1.38, nx: 0.2, nz: 1,
      en: 4.6, boy: 0.88, yazi: 'AĞRI DAĞI ŞANTİYESİ', renk: '#e3a214', yaziRenk: '#1c1f24',
    }, maxAniso);
    if (tab) grup.add(tab);
  }

  // 2) Dizel yakıt tankı + jeneratör + seyyar tuvalet (ofisin yanında)
  const yx = ox - 7.5, yz = oz + 1.2, yy = zemin.y(yx, yz);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 3.2, 12).rotateZ(Math.PI / 2), kirmiziM);
  tank.position.set(yx, yy + 1.32, yz);
  tank.castShadow = true;
  grup.add(tank);
  for (const ax of [-1.05, 1.05]) ekleKutu(grup, 0.28, 0.65, 1.55, direkM, yx + ax, yy + 0.34, yz);
  ekleKutu(grup, 0.55, 1.35, 0.42, beyazM, yx + 2.05, yy + 0.68, yz); // yakıt pompası

  const jx = ox + 7.2, jz = oz - 1.5, jy = zemin.y(jx, jz);
  ekleKutu(grup, 2.8, 1.65, 1.35, sariM, jx, jy + 0.85, jz); // jeneratör kabini
  ekleKutu(grup, 1.2, 0.72, 0.08, direkM, jx, jy + 0.95, jz + 0.70);
  const jEgzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 7), direkM);
  jEgzoz.position.set(jx - 0.85, jy + 2.05, jz);
  grup.add(jEgzoz);

  const tx = ox + 11.4, tz = oz - 0.8, ty = zemin.y(tx, tz);
  ekleKutu(grup, 1.25, 2.30, 1.25, maviM, tx, ty + 1.15, tz); // seyyar tuvalet
  ekleKutu(grup, 1.32, 0.14, 1.32, beyazM, tx, ty + 2.34, tz);
  ekleKutu(grup, 0.78, 1.88, 0.06, beyazM, tx, ty + 1.02, tz + 0.64);

  // 3) Tekerlek yıkama havuzu (şantiye giriş/çıkış rampasında beton çamur havuzu + su fıskiye direkleri)
  const hx = cx - 22, hz = cz + 14, hy = zemin.y(hx, hz);
  ekleKutu(grup, 5.2, 0.32, 9.6, betonM, hx, hy + 0.10, hz);
  ekleKutu(grup, 0.42, 0.62, 9.6, betonM, hx - 2.45, hy + 0.34, hz);
  ekleKutu(grup, 0.42, 0.62, 9.6, betonM, hx + 2.45, hy + 0.34, hz);
  const havuzSu = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.6).rotateX(-Math.PI / 2), suM);
  havuzSu.position.set(hx, hy + 0.29, hz);
  grup.add(havuzSu);
  for (const sx of [-2.35, 2.35]) {
    ekleKutu(grup, 0.08, 1.45, 0.08, turuncuM, hx + sx, hy + 1.02, hz - 2.4);
    ekleKutu(grup, 0.08, 1.45, 0.08, turuncuM, hx + sx, hy + 1.02, hz + 2.4);
    ekleKutu(grup, 0.07, 0.07, 4.9, direkM, hx + sx, hy + 1.55, hz);
  }

  // 4) Şantiye çiti + 2 uyarı tabelası + 2 ışık kulesi
  for (let i = 0; i < 11; i++) {
    const fx = cx - 44 + i * 4.2, fz = cz - 34;
    const fy = zemin.y(fx, fz);
    ekleKutu(grup, 0.12, 1.35, 0.12, direkM, fx, fy + 0.65, fz);
    if (i < 10) {
      ekleKutu(grup, 4.2, 0.12, 0.06, i % 2 ? beyazM : turuncuM, fx + 2.1, fy + 1.05, fz);
      ekleKutu(grup, 4.2, 0.10, 0.06, i % 2 ? turuncuM : beyazM, fx + 2.1, fy + 0.55, fz);
    }
  }
  for (const [ux, uz, yazi, renk] of [
    [cx - 17, cz + 8, 'DİKKAT · İŞ MAKİNESİ', '#e3a214'],
    [ox + 3.8, oz + 5.2, 'BARET ZORUNLUDUR', '#2463b8'],
  ]) {
    const uy = zemin.y(ux, uz);
    ekleKutu(grup, 0.08, 2.2, 0.08, direkM, ux, uy + 1.1, uz);
    if (typeof document !== 'undefined') {
      const tb = tabelaMesh({
        x: ux, y: uy + 2.15, z: uz + 0.08, nx: 0, nz: 1,
        en: 2.2, boy: 0.62, yazi, renk, yaziRenk: renk === '#e3a214' ? '#1a1c20' : '#ffffff',
      }, maxAniso);
      if (tb) grup.add(tb);
    }
  }
  for (const [lx, lz] of [[cx - 18, cz - 14], [cx + 28, cz - 18]]) {
    const ly = zemin.y(lx, lz);
    ekleKutu(grup, 1.5, 0.95, 1.2, sariM, lx, ly + 0.45, lz);
    ekleKutu(grup, 0.22, 8.6, 0.22, direkM, lx, ly + 4.7, lz);
    ekleKutu(grup, 1.65, 0.45, 0.35, lambaM, lx, ly + 9.0, lz);
  }

  // 5) İşaretçi işçi (kepçe yükleme cebinde el işaretleriyle kamyon yönlendirir!) + 3 yürüyen işçi
  const isaretci = santiyeIscisi(705, cx - 2.2, cz + 1.2, 0.4, zemin);
  // Elinde turuncu işaret çubuğu
  const cubuk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6), turuncuM);
  cubuk.position.set(0.32, 1.36, 0.26);
  cubuk.rotation.x = 0.6;
  isaretci.grup.add(cubuk);
  grup.add(isaretci.grup);

  const yuruyenIsciler = [
    { k: santiyeIscisi(701, ox + 4.5, oz + 3.0, 0.8, zemin), ax: ox + 4.5, az: oz + 3.0, bx: cx - 10, bz: cz - 14, faz: 0.1 },
    { k: santiyeIscisi(702, cx + 10, cz - 14, -1.2, zemin), ax: cx + 10, az: cz - 14, bx: cx + 22, bz: cz - 10, faz: 1.7 },
    { k: santiyeIscisi(704, cx + 38, cz + 14, -2.3, zemin), ax: cx + 38, az: cz + 14, bx: cx + 44, bz: cz + 8, faz: 3.1 },
  ];
  for (const y of yuruyenIsciler) grup.add(y.k.grup);

  // 6) Hazır toprak yığınları
  // Kazı alanı varsa gerçek toprak tepesi (kazi.yiginKur: kazılır, itilir, üstüne çıkılır, göçer); yoksa basit koni
  for (const [tx2, tz2, r, h, tohum] of [[cx - 12, cz + 22, 6.2, 3.2, 3], [cx + 22, cz - 26, 7.5, 3.8, 7], [cx - 40, cz + 4, 4.5, 2.2, 11]]) {
    if (zemin.yiginKur) { zemin.yiginKur(tx2, tz2, r, h, tohum); continue; }
    const ty2 = zemin.y(tx2, tz2);
    const yigin = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), toprakM);
    yigin.position.set(tx2, ty2 + h * 0.42, tz2);
    yigin.receiveShadow = true;
    yigin.castShadow = true;
    grup.add(yigin);
  }

  // Arazi eğimine tam oturan zemin halkası (eğimli toprakta yarı gömülmez)
  const zeminHalka = (hx0, hz0, rIc, rDis, renk, op) => {
    const seg = 32, pos = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const x1 = hx0 + c * rIc, z1 = hz0 + s * rIc;
      const x2 = hx0 + c * rDis, z2 = hz0 + s * rDis;
      pos.push(x1, zemin.y(x1, z1) + 0.14, z1, x2, zemin.y(x2, z2) + 0.14, z2);
      if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const hm = new THREE.MeshBasicMaterial({ color: renk, side: THREE.DoubleSide, transparent: true, opacity: op });
    hm.userData.outlineParameters = { visible: false };
    return new THREE.Mesh(g, hm);
  };

  // 7) Kamyon yükleme yanaşma cebi (kepçenin 5,8 m kol menzili içinde!)
  const yuklemeAlani = { x: cx - 0.8, z: cz - 1.2, r: 5.5 };
  grup.add(zeminHalka(yuklemeAlani.x, yuklemeAlani.z, 3.2, 3.65, '#42d474', 0.62));

  // 8) Döküm alanı (kamyonun toprağı döküp para kazandığı işaretli bölge)
  const dokumAlani = { x: cx + 44, z: cz + 18, r: 14 };
  grup.add(zeminHalka(dokumAlani.x, dokumAlani.z, 8.2, 9.2, '#f2b938', 0.72));

  const koniGeo = new THREE.ConeGeometry(0.24, 0.72, 7);
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    const kx = dokumAlani.x + Math.sin(a) * 10.5, kz = dokumAlani.z + Math.cos(a) * 10.5;
    const koni = new THREE.Mesh(koniGeo, turuncuM);
    koni.position.set(kx, zemin.y(kx, kz) + 0.35, kz);
    grup.add(koni);
  }

  let animZaman = 0;
  function guncelle(dt) {
    animZaman += dt;
    // İşaretçi işçi canlı el işaretleriyle yönlendirir
    isaretci.animasyon(dt, { hiz: 0, elSalla: true });
    cubuk.rotation.z = Math.sin(animZaman * 5.2) * 0.55;
    // Yürüyen şantiye işçileri iki nokta arasında gidip gelir
    for (const w of yuruyenIsciler) {
      const s = 0.5 + 0.5 * Math.sin(animZaman * 0.22 + w.faz);
      const ileri = Math.cos(animZaman * 0.22 + w.faz) >= 0;
      const wx = w.ax + (w.bx - w.ax) * s;
      const wz = w.az + (w.bz - w.az) * s;
      w.k.grup.position.set(wx, zemin.y(wx, wz), wz);
      w.k.grup.rotation.y = Math.atan2((w.bx - w.ax) * (ileri ? 1 : -1), (w.bz - w.az) * (ileri ? 1 : -1));
      w.k.animasyon(dt, { hiz: 1.35, kosuyor: false });
    }
  }

  return { grup, isciler: [isaretci, ...yuruyenIsciler.map((w) => w.k)], dokumAlani, yuklemeAlani, guncelle };
}
