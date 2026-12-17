// Sıcak hava balonu (kodla, gerçek ölçek: ~18 m çaplı dilimli zarf, hasır sepet, halatlar,
// brülör, parlayan titrek alev) + kalkış alanı donatısı (rüzgâr tulumu, çit).
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AYAR } from './sahne.js';

export const BALON_ALANI = { x: -2400, z: -2200, ad: 'Balon Kalkış Alanı' };

const PALETLER = [
  ['#c93428', '#f2e8d2', '#e0a52d', '#244d73'],
  ['#1f6a6b', '#f4ede0', '#d96b27', '#2b3a55'],
  ['#b5374a', '#f2cf57', '#ede7da', '#3c6e47'],
  ['#2c5985', '#f5eee0', '#c84b31', '#e2b74a'],
  ['#8c385a', '#e8a838', '#f2ece1', '#2e5d6b'],
];

function mat(tur, oz) {
  return AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

// Sabit parçaları mergeGeometries için normalize et (non-indexed, position + normal + vertex color)
function parcaHazirla(geo, renkHex, m4 = null) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (m4) g.applyMatrix4(m4);
  if (!g.attributes.normal) g.computeVertexNormals();
  // mergeGeometries tüm parçalarda aynı öznitelik kümesini bekler (uv kaldır, color ekle)
  for (const ad of Object.keys(g.attributes)) {
    if (ad !== 'position' && ad !== 'normal') g.deleteAttribute(ad);
  }
  const col = new THREE.Color(renkHex);
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

function birlestirParcalar(liste, malzemeObj, { golge = false, golgeAl = false, ad = '' } = {}) {
  const birlesik = mergeGeometries(liste, false);
  for (const g of liste) g.dispose();
  birlesik.computeBoundingSphere();
  const mesh = new THREE.Mesh(birlesik, malzemeObj);
  if (ad) mesh.name = ad;
  mesh.castShadow = golge;
  mesh.receiveShadow = golgeAl;
  return mesh;
}

// Gerçek ölçekli (~18 m çap, ~21 m yüksek) dilimli sıcak hava balonu zarfı
function zarfGeometrisi(renkler, olcek = 1) {
  // Profil noktaları [yarıçap, yükseklik]: alt ağız y=4.2 → en geniş r=9.0 @ y=16.0 → tepe y=25.2
  const profil = [
    [1.65, 4.2],
    [2.35, 5.4],
    [3.85, 7.2],
    [5.80, 9.4],
    [7.55, 11.8],
    [8.65, 14.2],
    [9.00, 16.4],
    [8.70, 18.6],
    [7.75, 20.6],
    [6.15, 22.4],
    [4.10, 23.8],
    [2.00, 24.8],
    [0.05, 25.2],
  ];
  const dilim = 16;
  const renkObj = renkler.map((h) => new THREE.Color(h));
  const P = [], C = [], I = [];
  let idx = 0;

  for (let d = 0; d < dilim; d++) {
    const a0 = (Math.PI * 2 * d) / dilim;
    const a1 = (Math.PI * 2 * (d + 1)) / dilim;
    const col = renkObj[d % renkObj.length];
    const altCol = renkObj[(d + 1) % renkObj.length];
    for (let k = 0; k < profil.length - 1; k++) {
      const [r0, y0] = [profil[k][0] * olcek, profil[k][1] * olcek];
      const [r1, y1] = [profil[k + 1][0] * olcek, profil[k + 1][1] * olcek];
      // Orta kuşakta yatay kontrast şeridi
      const c = (k === 5 || k === 6) ? altCol : col;
      const v0 = [r0 * Math.sin(a0), y0, r0 * Math.cos(a0)];
      const v1 = [r0 * Math.sin(a1), y0, r0 * Math.cos(a1)];
      const v2 = [r1 * Math.sin(a1), y1, r1 * Math.cos(a1)];
      const v3 = [r1 * Math.sin(a0), y1, r1 * Math.cos(a0)];
      const base = idx;
      for (const v of [v0, v1, v2, v3]) {
        P.push(v[0], v[1], v[2]);
        C.push(c.r, c.g, c.b);
        idx++;
      }
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function balonOlustur({ paletIdx = 0, sade = false, olcek = 1 } = {}) {
  const renkler = PALETLER[paletIdx % PALETLER.length];
  const grup = new THREE.Group();
  grup.name = 'sicak_hava_balonu';

  // 1) Dilimli zarf (iki yüzlü ki sepetten yukarı bakınca içi de görünsün!)
  const zarfM = mat('araba', { vertexColors: true, side: THREE.DoubleSide });
  const zarf = new THREE.Mesh(zarfGeometrisi(renkler, olcek), zarfM);
  zarf.castShadow = !sade;
  zarf.receiveShadow = !sade;
  grup.add(zarf);

  // Alt boğaz eteği (koyu yanmaz kumaş — brülör alevi altından net görünsün)
  const etekM = mat('bina', { color: '#2b2826', side: THREE.DoubleSide });
  const etek = new THREE.Mesh(
    new THREE.CylinderGeometry(1.66 * olcek, 1.44 * olcek, 0.72 * olcek, 16, 1, true),
    etekM,
  );
  etek.position.y = 4.25 * olcek;
  grup.add(etek);

  // 2) Sabit sepet, deri kenarlık, tüpler, direkler, brülör ve halatlar → tek birleşik ağ (1 çizim!)
  const sabitParcalar = [];
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _sc = new THREE.Vector3(1, 1, 1);
  const _yukari = new THREE.Vector3(0, 1, 0);
  const ekleKutu = (gw, gh, gd, renkHex, x, y, z) => {
    const g = new THREE.BoxGeometry(gw, gh, gd).translate(x, y, z);
    sabitParcalar.push(parcaHazirla(g, renkHex));
  };

  const w = 1.95 * olcek, d = 1.65 * olcek, h = 1.18 * olcek, kal = 0.09 * olcek;
  // Taban + 4 hasır duvar
  ekleKutu(w, 0.12 * olcek, d, '#78542c', 0, 0.06 * olcek, 0);
  ekleKutu(w, h, kal, '#a57c4b', 0, h / 2, d / 2 - kal / 2);
  ekleKutu(w, h, kal, '#a57c4b', 0, h / 2, -d / 2 + kal / 2);
  ekleKutu(kal, h, d - kal * 2, '#a57c4b', w / 2 - kal / 2, h / 2, 0);
  ekleKutu(kal, h, d - kal * 2, '#a57c4b', -w / 2 + kal / 2, h / 2, 0);
  // Üst deri kenarlık
  ekleKutu(w + 0.08 * olcek, 0.10 * olcek, 0.14 * olcek, '#4c2c18', 0, h + 0.03 * olcek, d / 2 - kal / 2);
  ekleKutu(w + 0.08 * olcek, 0.10 * olcek, 0.14 * olcek, '#4c2c18', 0, h + 0.03 * olcek, -d / 2 + kal / 2);
  ekleKutu(0.14 * olcek, 0.10 * olcek, d, '#4c2c18', w / 2 - kal / 2, h + 0.03 * olcek, 0);
  ekleKutu(0.14 * olcek, 0.10 * olcek, d, '#4c2c18', -w / 2 + kal / 2, h + 0.03 * olcek, 0);

  if (!sade) {
    // Sepet köşelerinde gaz tüpleri
    for (const [tx, tz] of [[-0.68, -0.54], [0.68, -0.54], [-0.68, 0.54], [0.68, 0.54]]) {
      const g = new THREE.CylinderGeometry(0.14 * olcek, 0.14 * olcek, 0.92 * olcek, 8).translate(tx * olcek, 0.55 * olcek, tz * olcek);
      sabitParcalar.push(parcaHazirla(g, '#b8bec4'));
    }
  }

  // 3) Köşe çerçeve direkleri + brülör + zarfa çıkan 8 halat
  const bY = 2.65 * olcek;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const alt = new THREE.Vector3(sx * (w / 2 - 0.12 * olcek), h, sz * (d / 2 - 0.12 * olcek));
    const ust = new THREE.Vector3(sx * 0.42 * olcek, bY, sz * 0.36 * olcek);
    const fark = ust.clone().sub(alt);
    _p.copy(alt).addScaledVector(fark, 0.5);
    _q.setFromUnitVectors(_yukari, fark.clone().normalize());
    _m.compose(_p, _q, _sc);
    sabitParcalar.push(parcaHazirla(new THREE.CylinderGeometry(0.03 * olcek, 0.035 * olcek, fark.length(), 5), '#42474e', _m));
  }
  // Brülör kafesi ve ikiz brülör
  ekleKutu(0.92 * olcek, 0.08 * olcek, 0.78 * olcek, '#42474e', 0, bY, 0);
  for (const bx of [-0.18, 0.18]) {
    const g = new THREE.CylinderGeometry(0.14 * olcek, 0.12 * olcek, 0.32 * olcek, 8).translate(bx * olcek, bY + 0.18 * olcek, 0);
    sabitParcalar.push(parcaHazirla(g, '#42474e'));
  }
  // 8 halat (brülör çerçevesinden zarf eteğine)
  const halatSay = sade ? 4 : 8;
  for (let i = 0; i < halatSay; i++) {
    const a = (Math.PI * 2 * i) / halatSay + Math.PI / 8;
    const alt = new THREE.Vector3(Math.sin(a) * 0.45 * olcek, bY + 0.04 * olcek, Math.cos(a) * 0.40 * olcek);
    const ust = new THREE.Vector3(Math.sin(a) * 1.45 * olcek, 3.85 * olcek, Math.cos(a) * 1.45 * olcek);
    const fark = ust.clone().sub(alt);
    _p.copy(alt).addScaledVector(fark, 0.5);
    _q.setFromUnitVectors(_yukari, fark.clone().normalize());
    _m.compose(_p, _q, _sc);
    sabitParcalar.push(parcaHazirla(new THREE.CylinderGeometry(0.016 * olcek, 0.016 * olcek, fark.length(), 4), '#c8b48c', _m));
  }

  const sabitM = mat('bina', { vertexColors: true });
  grup.add(birlestirParcalar(sabitParcalar, sabitM, { golge: !sade, golgeAl: !sade, ad: 'balon_sepet_donati' }));

  // 4) Parlayan ve titreyen brülör alevi (ayrı kalır: görünürlüğü ve ölçeği değişiyor; PointLight yok!)
  const alevGrup = new THREE.Group();
  alevGrup.position.set(0, bY + 0.34 * olcek, 0);
  const disAlevM = new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.92 });
  const icAlevM = new THREE.MeshBasicMaterial({ color: '#fff3a8' });
  const hareM = new THREE.MeshBasicMaterial({ color: '#ff9d3b', transparent: true, opacity: 0.30, depthWrite: false });
  const disAlev = new THREE.Mesh(new THREE.ConeGeometry(0.36 * olcek, 1.85 * olcek, 8), disAlevM);
  disAlev.position.y = 0.92 * olcek;
  const icAlev = new THREE.Mesh(new THREE.ConeGeometry(0.18 * olcek, 1.25 * olcek, 7), icAlevM);
  icAlev.position.y = 0.62 * olcek;
  const hare = new THREE.Mesh(new THREE.SphereGeometry(1.15 * olcek, 10, 8), hareM);
  hare.position.y = 1.25 * olcek;
  alevGrup.add(disAlev, icAlev, hare);
  alevGrup.visible = false;
  grup.add(alevGrup);

  let titresim = 0;
  function alevGuncelle(yanma, dt = 0.016) {
    titresim += dt * 36;
    const guc = Math.max(0, Math.min(1, yanma));
    if (guc < 0.02) {
      alevGrup.visible = false;
      return;
    }
    alevGrup.visible = true;
    const t = 0.85 + Math.sin(titresim) * 0.14 + Math.cos(titresim * 1.7) * 0.08;
    alevGrup.scale.set(0.75 + guc * 0.35, (0.55 + guc * 0.85) * t, 0.75 + guc * 0.35);
    hareM.opacity = 0.24 * guc * t;
  }

  return { grup, alevGuncelle };
}

// Kalkış alanı donatısı: rüzgâr tulumu direği + ahşap çit (tek birleşik ağ) ve hareketli rüzgâr tulumu (tek ağ)
export function balonAlaniKur(zemin, malzeme) {
  const grup = new THREE.Group();
  grup.name = 'balon_alani';
  const { x: cx, z: cz } = BALON_ALANI;

  // Sabit parçalar: rüzgâr tulumu direği + 6 çit direği + 5 çit rayı → tek birleşik ağ (1 çizim!)
  const sabitParcalar = [];
  const rx = cx + 16, rz = cz - 10, ry = zemin.y(rx, rz);
  sabitParcalar.push(parcaHazirla(new THREE.CylinderGeometry(0.06, 0.09, 6.2, 6).translate(rx, ry + 3.0, rz), '#d8dce0'));

  for (let i = 0; i < 6; i++) {
    const fx = cx - 18, fz = cz - 10 + i * 4;
    const fy = zemin.y(fx, fz);
    sabitParcalar.push(parcaHazirla(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(fx, fy + 0.5, fz), '#7d5636'));
    if (i < 5) {
      sabitParcalar.push(parcaHazirla(new THREE.BoxGeometry(0.08, 0.10, 4.0).translate(fx, fy + 0.85, fz + 2.0), '#7d5636'));
    }
  }
  const sabitMesh = birlestirParcalar(sabitParcalar, malzeme('bina', { vertexColors: true }), { golge: true, ad: 'balon_alani_sabit' });
  sabitMesh.updateMatrix();
  sabitMesh.matrixAutoUpdate = false;
  grup.add(sabitMesh);

  // Rüzgâr tulumu (hareketli grup; 4 kırmızı-beyaz segment tek ağda birleştirildi → 1 çizim!)
  const tulum = new THREE.Group();
  tulum.position.set(rx, ry + 5.9, rz);
  const tulumParcalar = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.CylinderGeometry(0.28 - i * 0.045, 0.32 - i * 0.045, 0.48, 8, 1, true)
      .rotateZ(-Math.PI / 2)
      .translate(0.35 + i * 0.46, -i * 0.05, 0);
    tulumParcalar.push(parcaHazirla(g, i % 2 === 0 ? '#d93829' : '#f5f2eb'));
  }
  const tulumMesh = birlestirParcalar(tulumParcalar, malzeme('araba', { vertexColors: true, side: THREE.DoubleSide }), { ad: 'ruzgar_tulumu' });
  tulum.add(tulumMesh);
  grup.add(tulum);

  return { grup, tulum };
}
