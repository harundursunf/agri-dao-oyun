// Doğal miras noktaları (kodla, sürekli araziye oturan jeolojik ağlar):
//   - Meteor Çukuru (Sarıçavuş / Gürbulak yakını, 23473, 11066): eğime tam oturan organik
//     kireçtaşı krater kenarı + derin koyu huni gölgesi + güvenlik korkuluğu + seyir iskelesi + tabela.
//   - Durupınar Oluşumu / Nuh'un Gemisi İzi (Telçeker–Üzengili, 9057, 8858): araziye kesintisiz
//     oturan ~160 m uzunluğunda doğal gemi biçimli toprak/kaya sırtı + yukarıda ziyaretçi merkezi.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { tabelaMesh } from './tabela.js';

export const DOGAL_NOKTALAR = {
  meteor: { id: 'meteor', ad: 'Meteor Çukuru', x: 23473, z: 11066 },
  nuh:    { id: 'nuh',    ad: "Durupınar (Nuh'un Gemisi İzi)", x: 9057, z: 8858 },
};

function mat(tur, renk, ek = {}) {
  const oz = { color: renk, ...ek };
  return AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

const gur = (x, z) => Math.sin(x * 0.23 + z * 0.17) * 0.5 + Math.cos(x * 0.11 - z * 0.31) * 0.5;

// 1) Meteor Çukuru: arazi eğimine tam oturan sürekli organik krater ağı (çimen sızmaz, kutu gibi durmaz)
function meteorKur(zemin, maxAniso) {
  const g = new THREE.Group();
  g.name = 'meteor_cukuru';
  const { x: cx, z: cz } = DOGAL_NOKTALAR.meteor;

  // Radyal halkalar: [yarıçap, yüzeyden yükseklik farkı, renk hex]
  const halkalar = [
    [0.0,  0.42, '#0b0a09'],
    [7.5,  0.44, '#141210'],
    [13.5, 0.52, '#2d2721'],
    [16.8, 1.35, '#685b4c'],
    [19.2, 2.15, '#8c7c66'],
    [22.5, 1.25, '#9d8c70'],
    [26.5, -0.35, '#998f62'],
  ];
  const seg = 40;
  const P = [], C = [], I = [];
  const col = new THREE.Color();
  const hRenk = halkalar.map((h) => new THREE.Color(h[2]));

  for (let j = 0; j < halkalar.length; j++) {
    const [rBaz, dyBaz] = halkalar[j];
    for (let i = 0; i < seg; i++) {
      const a = (Math.PI * 2 * i) / seg;
      const dalga = rBaz > 0 ? 1 + 0.06 * Math.sin(a * 5 + 0.7) + 0.04 * Math.cos(a * 9) : 1;
      const r = rBaz * dalga;
      const px = cx + Math.sin(a) * r;
      const pz = cz + Math.cos(a) * r;
      const n = j >= 3 && j <= 5 ? gur(px, pz) * 0.45 : 0;
      const py = zemin.y(px, pz) + dyBaz + n;
      P.push(px, py, pz);
      col.copy(hRenk[j]).multiplyScalar(0.92 + 0.14 * (0.5 + 0.5 * gur(px * 1.4, pz * 1.4)));
      C.push(col.r, col.g, col.b);
    }
  }
  for (let j = 0; j < halkalar.length - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const ni = (i + 1) % seg;
      const a = j * seg + i, b = j * seg + ni, c = (j + 1) * seg + i, d = (j + 1) * seg + ni;
      I.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  const kraterMesh = new THREE.Mesh(geo, mat('arazi', '#ffffff', { vertexColors: true, flatShading: true }));
  kraterMesh.receiveShadow = true;
  kraterMesh.castShadow = true;
  // Gerçek çukur artık arazinin parçası (sahne.js meteorCukuru: ızgarada delik + çukur ağı); bu düz disk yalnız ağ yoksa kullanılır
  if (!zemin.meteorCukurVar) g.add(kraterMesh);

  // Çukur çevresi güvenlik korkuluğu
  const demirM = mat('bina', '#363a42');
  const ahsapM = mat('bina', '#875d39');
  const ahsapAcikM = mat('bina', '#a87c52');
  const korkR = 24.5;
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24;
    const px = cx + Math.sin(a) * korkR, pz = cz + Math.cos(a) * korkR;
    const py = zemin.y(px, pz);
    const dik = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.15, 0.10), demirM);
    dik.position.set(px, py + 0.55, pz);
    g.add(dik);
    const a2 = (Math.PI * 2 * (i + 1)) / 24;
    const qx = cx + Math.sin(a2) * korkR, qz = cz + Math.cos(a2) * korkR;
    const qy = zemin.y(qx, qz);
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, Math.hypot(qx - px, qz - pz)), demirM);
    ray.position.set((px + qx) / 2, (py + qy) / 2 + 1.0, (pz + qz) / 2);
    ray.rotation.y = Math.atan2(qx - px, qz - pz);
    g.add(ray);
  }

  // Batı kenarında ahşap seyir iskelesi + çift yüzlü "METEOR ÇUKURU" tabelası
  const sx = cx - 28.5, sz = cz + 4, sy = zemin.y(sx, sz);
  const iskele = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 5.2), ahsapM);
  iskele.position.set(sx, sy - 0.75, sz);
  const ust = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 5.3), ahsapAcikM);
  ust.position.set(sx, sy + 0.36, sz);
  g.add(iskele, ust);

  for (const dz of [-1.7, 1.7]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.14), demirM);
    d.position.set(sx - 2.6, sy + 1.45, sz + dz);
    g.add(d);
  }
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: sx - 2.6, y: sy + 2.35, z: sz, nx: -0.85, nz: 0.52,
      en: 3.6, boy: 0.75,
      yazi: 'METEOR ÇUKURU',
      renk: '#3d3025', yaziRenk: '#f4dc95',
    }, maxAniso);
    if (tab) { tab.material.side = THREE.DoubleSide; g.add(tab); }
  }

  return g;
}

// 2) Durupınar / Nuh'un Gemisi İzi: araziye kesintisiz oturan sürekli gemi biçimli doğal sırt ağı
function nuhKur(zemin, maxAniso) {
  const g = new THREE.Group();
  g.name = 'durupinar_nuh';
  const { x: cx, z: cz } = DOGAL_NOKTALAR.nuh;

  const gx = (zemin.y(cx + 20, cz) - zemin.y(cx - 20, cz)) / 40;
  const gz = (zemin.y(cx, cz + 20) - zemin.y(cx, cz - 20)) / 40;
  const yon = Math.atan2(gx, gz) + 0.15;
  const s = Math.sin(yon), c = Math.cos(yon);
  const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];

  // Sürekli organik gemi gövdesi ızgarası: 44 boyuna × 13 enine düğüm
  const NV = 44, NU = 13;
  // Enine kesit: [uOran, yükseklik katkısı m, renk] — dış etek → yumuşak toprak sırtı → iç çanak → orta kabartı
  const enKesit = [
    [-1.36, -0.45, '#b89f6b'],
    [-1.14,  0.65, '#a88e63'],
    [-0.94,  2.85, '#967c58'],
    [-0.80,  2.35, '#a08660'],
    [-0.60,  1.05, '#ad956e'],
    [-0.30,  0.80, '#b59e77'],
    [ 0.00,  1.25, '#aa916b'],
    [ 0.30,  0.80, '#b59e77'],
    [ 0.60,  1.05, '#ad956e'],
    [ 0.80,  2.35, '#a08660'],
    [ 0.94,  2.85, '#967c58'],
    [ 1.14,  0.65, '#a88e63'],
    [ 1.36, -0.45, '#b89f6b'],
  ];

  const P = [], C = [], I = [];
  const col = new THREE.Color();
  const disToprak = new THREE.Color('#b89f6b');
  const kesitRenk = enKesit.map((e) => new THREE.Color(e[2]));

  for (let j = 0; j < NV; j++) {
    const v = (j / (NV - 1)) * 2 - 1; // -1 (kıç) .. +1 (sivri baş)
    // Gemi gövdesi genişlik zarfı: uçlarda 0'a yumuşakça sivrilir, ortada ~24 m yarı genişlik (~160 m boy)
    const temel = Math.max(0, 1 - v * v);
    const zarf = Math.pow(temel, 0.62);
    const yariEn = 24 * zarf;
    const lz = v * 80;
    // Uçlarda kabartı ve renk sıfıra yumuşakça sönerek toprağa karışır (dik duvar / kara zikzak oluşmaz!)
    const ucYumusak = Math.pow(temel, 0.85);
    const renkKarisim = Math.min(1, ucYumusak * 2.4);

    for (let i = 0; i < NU; i++) {
      const [uOran, dyBaz] = enKesit[i];
      const lx = uOran * (yariEn + 3.0);
      const [wx, wz] = pt(lx, lz);
      const n = gur(wx * 0.35, wz * 0.35) * 0.42 * ucYumusak;
      const dy = dyBaz < 0
        ? dyBaz * (0.22 + 0.78 * ucYumusak)
        : dyBaz * ucYumusak + n;
      P.push(wx, zemin.y(wx, wz) + dy, wz);
      col.copy(disToprak).lerp(kesitRenk[i], renkKarisim)
        .multiplyScalar(0.95 + 0.10 * (0.5 + 0.5 * gur(wx * 0.6, wz * 0.6)));
      C.push(col.r, col.g, col.b);
    }
  }
  for (let j = 0; j < NV - 1; j++) {
    for (let i = 0; i < NU - 1; i++) {
      const a = j * NU + i, b = a + 1, c2 = (j + 1) * NU + i, d = c2 + 1;
      I.push(a, c2, b, b, c2, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  const olusumMesh = new THREE.Mesh(geo, mat('arazi', '#ffffff', { vertexColors: true, flatShading: false }));
  olusumMesh.receiveShadow = true;
  olusumMesh.castShadow = false;
  g.add(olusumMesh);

  // Ziyaretçi merkezi ve seyir terası (yamaca tam oturan derin kaide)
  const [zx, zz] = pt(62, -16);
  const zy = zemin.y(zx, zz);
  const bakYon = Math.atan2(cx - zx, cz - zz);
  const merGrup = new THREE.Group();
  merGrup.position.set(zx, zy, zz);
  merGrup.rotation.y = bakYon;

  const tasM = mat('bina', '#c9a980');
  const catiM = mat('bina', '#8f4632');
  const camM = mat('bina', '#283946');
  const ahsapM = mat('bina', '#855c38');
  const demirM = mat('bina', '#32363e');

  const teras = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.0, 8.5), tasM);
  teras.position.set(0, -2.5, 0);
  teras.receiveShadow = true;
  const bina = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.4, 4.8), tasM);
  bina.position.set(0, 2.2, -1.6);
  bina.castShadow = true;
  const cati = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.45, 5.6), catiM);
  cati.position.set(0, 4.1, -1.6);
  const penc = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 0.14), camM);
  penc.position.set(0, 2.3, 0.82);
  const ray = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.10, 0.10), ahsapM);
  ray.position.set(0, 1.5, 4.1);
  const durbunDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.35, 7), demirM);
  durbunDirek.position.set(0, 1.15, 3.5);
  const durbun = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.52), demirM);
  durbun.position.set(0, 1.82, 3.55);
  merGrup.add(teras, bina, cati, penc, ray, durbunDirek, durbun);

  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: 0, y: 3.6, z: 0.92, nx: 0, nz: 1,
      en: 5.2, boy: 0.72,
      yazi: "DURUPINAR · NUH'UN GEMİSİ İZİ",
      renk: '#362a20', yaziRenk: '#f2d98d',
    }, maxAniso);
    if (tab) { tab.material.side = THREE.DoubleSide; merGrup.add(tab); }
  }
  g.add(merGrup);

  return g;
}

export function dogalYerlerKur(zemin, maxAniso = 4) {
  const grup = new THREE.Group();
  grup.name = 'dogal_yerler';
  const meteor = meteorKur(zemin, maxAniso);
  const nuh = nuhKur(zemin, maxAniso);
  grup.add(meteor, nuh);

  function guncelle(px, pz) {
    meteor.visible = Math.hypot(px - DOGAL_NOKTALAR.meteor.x, pz - DOGAL_NOKTALAR.meteor.z) < 2800;
    nuh.visible = Math.hypot(px - DOGAL_NOKTALAR.nuh.x, pz - DOGAL_NOKTALAR.nuh.z) < 2800;
  }

  return { grup, meteor, nuh, guncelle };
}
