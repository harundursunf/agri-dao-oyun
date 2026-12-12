// Lastikli yükleyici (kodla, marka/logo yok): kırma şasi, tırtıllı dev lastikler, yuvarlatılmış motor kaputu ve karşı ağırlık,
// camlı kabin (koltuk, direksiyon, gösterge, kollar), kaldırma kolları + uzayıp kısalan silindirler, dişli kova ve
// kovada dolulukla büyüyen toprak topları. Ölçüler orta sınıf yükleyici: lastik Ø1,64 m, dingil arası 3,3 m, kova 2,9 m.
// Yerel eksen: +Z ileri, +X sağ, kök (grup) kırma mafsalının altında yerde.
import * as THREE from './lib/three.module.js';

const M = {
  sari: () => new THREE.MeshStandardMaterial({ color: '#f0b21a', roughness: 0.48, metalness: 0.05 }),
  sariKirli: () => new THREE.MeshStandardMaterial({ color: '#b98d3a', roughness: 0.8, metalness: 0.02, side: THREE.DoubleSide }),
  koyu: () => new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.62, metalness: 0.25 }),
  celik: () => new THREE.MeshStandardMaterial({ color: '#5d5f63', roughness: 0.45, metalness: 0.55 }),
  krom: () => new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.16, metalness: 1.0 }),
  lastik: () => new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.93, metalness: 0, side: THREE.DoubleSide }),
  kirliLastik: () => new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.97, metalness: 0 }),
  cam: () => new THREE.MeshStandardMaterial({ color: '#203845', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false }),
  kovaIc: () => new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.85, metalness: 0.15 }),
  ic: () => new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.8 }),
  lamba: () => new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff1c4', emissiveIntensity: 1.2 }),
  stop: () => new THREE.MeshStandardMaterial({ color: '#c0261e', emissive: '#7a0d08', emissiveIntensity: 0.6 }),
  turuncu: () => new THREE.MeshStandardMaterial({ color: '#ff8a10', emissive: '#ff6a00', emissiveIntensity: 0.9 }),
};

// Yuvarlatılmış kenarlı kutu (ExtrudeGeometry): w × h kesit, d derinlik (Z boyunca), r köşe yarıçapı; merkezde
function yKutu(w, h, d, r = 0.08) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const b = Math.min(0.04, d * 0.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -d / 2 + b);
  return g;
}
function ekle(ust, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, golge = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = golge; m.receiveShadow = true;
  ust.add(m);
  return m;
}
// Basit birleştirme (konum + normal), aynı malzemeli küçük parçaları tek çizime toplar
function birlestir(parcalar) {
  const P = [], N = [];
  for (const { geo, m4 } of parcalar) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m4);
    if (!g.attributes.normal) g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}
const m4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));

// Lastik: yuvarlak omuzlu gövde (Lathe) + V tırtıllar; jant (sarı) + bijon dairesi. Dönme ekseni X.
function tekerKur(mats, R = 0.82, W = 0.62, sag = 1) {
  const g = new THREE.Group();
  const rIc = 0.5, om = 0.13, prof = [];
  prof.push(new THREE.Vector2(rIc, -W / 2));
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; prof.push(new THREE.Vector2(R - om + Math.sin(a) * om, -W / 2 + om - Math.cos(a) * om)); }
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; prof.push(new THREE.Vector2(R - om + Math.cos(a) * om, W / 2 - om + Math.sin(a) * om)); }
  prof.push(new THREE.Vector2(rIc, W / 2));
  const govde = new THREE.LatheGeometry(prof, 40).rotateZ(Math.PI / 2);
  ekle(g, govde, mats.lastik);
  // V tırtıllar (sırt sırta iki eğik pabuç), 22 adet
  const lug = new THREE.BoxGeometry(W * 0.46, 0.075, 0.13), par = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, y = Math.cos(a) * (R + 0.02), z = Math.sin(a) * (R + 0.02);
    for (const s of [-1, 1]) par.push({ geo: lug, m4: new THREE.Matrix4().makeRotationX(a).premultiply(new THREE.Matrix4().makeTranslation(0, y, z)).multiply(new THREE.Matrix4().makeTranslation(s * W * 0.24, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(s * 0.42)) });
  }
  ekle(g, birlestir(par), mats.lastik);
  // jant: göbek diski + kenar halkası + bijonlar
  ekle(g, new THREE.CylinderGeometry(rIc, rIc, W * 0.86, 28, 1, true).rotateZ(Math.PI / 2), mats.sariKirli, 0, 0, 0, 0, 0, 0, false);
  ekle(g, new THREE.CylinderGeometry(rIc - 0.02, rIc - 0.02, 0.05, 28).rotateZ(Math.PI / 2), mats.sari, sag * W * 0.3);
  ekle(g, new THREE.CylinderGeometry(0.2, 0.22, 0.14, 16).rotateZ(Math.PI / 2), mats.celik, sag * W * 0.34);
  const bij = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; bij.push({ geo: new THREE.CylinderGeometry(0.025, 0.025, 0.06, 6).rotateZ(Math.PI / 2), m4: m4(sag * W * 0.34, Math.cos(a) * 0.29, Math.sin(a) * 0.29) }); }
  ekle(g, birlestir(bij), mats.koyu, 0, 0, 0, 0, 0, 0, false);
  return g;
}

// Hidrolik silindir: gövde (koyu sarı) + krom mil; a → b arasında uzar
function silindirKur(ust, mats, cap = 0.09, govdeBoy = 1.0) {
  const g = new THREE.Group();
  const gov = ekle(g, new THREE.CylinderGeometry(cap, cap, govdeBoy, 12).rotateX(Math.PI / 2).translate(0, 0, govdeBoy / 2), mats.sari);
  const mil = ekle(g, new THREE.CylinderGeometry(cap * 0.55, cap * 0.55, 1, 10).rotateX(Math.PI / 2).translate(0, 0, 0.5), mats.krom);
  ekle(g, new THREE.SphereGeometry(cap * 1.15, 10, 8), mats.koyu);
  ust.add(g);
  const z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3();
  return {
    g,
    ayarla(a, b) { // a, b: ustün yerel koordinatlarında
      d.subVectors(b, a); const L = d.length();
      g.position.copy(a); g.quaternion.setFromUnitVectors(z, d.normalize());
      const gb = Math.min(govdeBoy, L * 0.92);
      gov.scale.set(1, 1, gb / govdeBoy);
      mil.position.z = gb * 0.9; mil.scale.set(1, 1, Math.max(0.01, L - gb * 0.9));
    },
  };
}

export function yukleyiciOlustur() {
  const mats = Object.fromEntries(Object.entries(M).map(([k, f]) => [k, f()]));
  const grup = new THREE.Group(); grup.name = 'yukleyici';
  const arka = new THREE.Group(), on = new THREE.Group();
  grup.add(arka, on);
  const R = 0.82, IZ = 1.06; // lastik yarıçapı, teker merkezinin yan uzaklığı

  // ---------- Arka şasi: motor, kaput, karşı ağırlık, kabin ----------
  ekle(arka, yKutu(1.1, 0.7, 3.4, 0.08), mats.koyu, 0, 0.95, -2.2);                         // şasi kirişi
  ekle(arka, yKutu(1.55, 1.05, 2.15, 0.16), mats.sari, 0, 1.78, -2.6);                       // motor kaputu
  ekle(arka, yKutu(1.6, 0.18, 2.2, 0.08), mats.sari, 0, 2.33, -2.6);                         // kaput üst kapağı
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) ekle(arka, new THREE.BoxGeometry(0.02, 0.5, 0.12), mats.koyu, s * 0.785, 1.78, -1.9 - i * 0.2, 0, 0, 0, false); // yan havalandırma yarıkları
  ekle(arka, yKutu(1.95, 1.0, 0.55, 0.22), mats.sari, 0, 1.25, -3.92);                       // karşı ağırlık (yuvarlak)
  for (let i = 0; i < 7; i++) ekle(arka, new THREE.BoxGeometry(1.3, 0.04, 0.03), mats.koyu, 0, 1.55 + i * 0.07, -4.21, 0, 0, 0, false); // radyatör ızgarası
  for (const s of [-1, 1]) {
    ekle(arka, new THREE.BoxGeometry(0.16, 0.1, 0.04), mats.stop, s * 0.78, 1.08, -4.21, 0, 0, 0, false);  // stop lambaları
    ekle(arka, new THREE.BoxGeometry(0.12, 0.08, 0.04), mats.lamba, s * 0.78, 0.94, -4.21, 0, 0, 0, false);
  }
  ekle(arka, new THREE.CylinderGeometry(0.08, 0.09, 0.95, 12), mats.koyu, 0.42, 2.75, -3.05);   // egzoz bacası
  ekle(arka, new THREE.CylinderGeometry(0.13, 0.13, 0.32, 12), mats.koyu, -0.45, 2.58, -3.25);  // hava ön temizleyici
  const egzozUc = new THREE.Vector3(0.42, 3.24, -3.05);
  // arka çamurluklar (yay sac) + basamak
  for (const s of [-1, 1]) {
    ekle(arka, new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.72, 20, 1, true, -0.25, Math.PI * 0.62).rotateZ(Math.PI / 2), mats.sariKirli, s * IZ, R, -1.65, 0, 0, 0);
  }
  // kabin (arka şasinin önünde, mafsalın hemen arkası)
  const kab = new THREE.Group(); kab.position.set(0, 1.35, -0.75); arka.add(kab);
  ekle(kab, yKutu(1.5, 0.22, 1.7, 0.05), mats.koyu, 0, 0, 0);                                 // kabin tabanı
  for (const [x, z] of [[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.8], [0.7, -0.8]]) ekle(kab, yKutu(0.08, 1.75, 0.08, 0.03), mats.sari, x, 0.98, z); // dikmeler (ROPS)
  ekle(kab, yKutu(1.68, 0.14, 1.9, 0.06), mats.sari, 0, 1.92, 0);                             // tavan
  ekle(kab, new THREE.BoxGeometry(1.4, 1.62, 0.02), mats.cam, 0, 0.98, 0.79, -0.06, 0, 0, false);  // ön cam (hafif yatık)
  ekle(kab, new THREE.BoxGeometry(1.4, 1.5, 0.02), mats.cam, 0, 0.98, -0.79, 0, 0, 0, false);       // arka cam
  for (const s of [-1, 1]) ekle(kab, new THREE.BoxGeometry(0.02, 1.62, 1.52), mats.cam, s * 0.7, 0.98, 0, 0, 0, 0, false); // yan camlar
  for (const s of [-1, 1]) ekle(kab, new THREE.BoxGeometry(0.1, 0.05, 0.04), mats.lamba, s * 0.55, 1.88, 0.95, 0, 0, 0, false); // çalışma lambaları
  const tepeLamba = ekle(kab, new THREE.CylinderGeometry(0.07, 0.09, 0.14, 10), mats.turuncu, 0.55, 2.06, -0.6, 0, 0, 0, false);
  for (const s of [-1, 1]) { // aynalar
    ekle(kab, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), mats.koyu, s * 0.86, 1.62, 0.84, 0, 0, s * 0.9, false);
    ekle(kab, new THREE.BoxGeometry(0.03, 0.17, 0.12), mats.koyu, s * 0.98, 1.55, 0.86, 0, 0, 0, false);
  }
  // kabin içi: koltuk, gösterge, direksiyon, kumanda kolu
  ekle(kab, yKutu(0.5, 0.14, 0.5, 0.05), mats.ic, 0, 0.42, -0.25);
  ekle(kab, yKutu(0.5, 0.62, 0.12, 0.05), mats.ic, 0, 0.78, -0.5, -0.12);
  ekle(kab, yKutu(1.2, 0.34, 0.3, 0.06), mats.ic, 0, 0.62, 0.55, -0.35);
  ekle(kab, new THREE.BoxGeometry(0.4, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: '#0f2a33', emissive: '#1b6b7a', emissiveIntensity: 0.6 }), 0.18, 0.82, 0.48, -0.5, 0, 0, false); // ekran
  ekle(kab, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), mats.koyu, 0, 0.72, 0.36, -0.7, 0, 0, false);  // direksiyon kolonu
  const direksiyon = ekle(kab, new THREE.TorusGeometry(0.19, 0.022, 6, 22), mats.koyu, 0, 0.94, 0.24, -0.85, 0, 0, false);
  ekle(kab, new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6), mats.koyu, 0.42, 0.62, 0.05, 0.2, 0, 0, false); // kumanda kolu
  ekle(kab, new THREE.SphereGeometry(0.035, 8, 6), mats.koyu, 0.42, 0.73, 0.07, 0, 0, 0, false);
  // operatör (kabin kamerasında gizlenir)
  const operator = new THREE.Group(); operator.position.set(0, 0.5, -0.25); kab.add(operator);
  ekle(operator, yKutu(0.38, 0.5, 0.22, 0.06), new THREE.MeshStandardMaterial({ color: '#e8641e', roughness: 0.8 }), 0, 0.42, 0);
  ekle(operator, new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ color: '#c99a76', roughness: 0.7 }), 0, 0.82, 0.02);
  ekle(operator, new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f5f5f0', roughness: 0.5 }), 0, 0.86, 0.02);
  for (const s of [-1, 1]) ekle(operator, yKutu(0.12, 0.12, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: '#2b3d55', roughness: 0.85 }), s * 0.1, 0.12, 0.2);
  // merdiven ve tutamaklar (sol)
  for (let i = 0; i < 4; i++) ekle(arka, new THREE.BoxGeometry(0.38, 0.03, 0.14), mats.koyu, -0.92, 0.45 + i * 0.27, -0.55, 0, 0, 0, false);
  for (const z of [-0.36, -0.74]) ekle(arka, new THREE.CylinderGeometry(0.018, 0.018, 1.2, 6), mats.koyu, -1.13, 1.0, z, 0, 0, 0, false);
  ekle(arka, new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), mats.sari, -0.82, 2.45, -2.6, Math.PI / 2, 0, 0, false); // kaput tırabzanı
  // arka dingil + tekerler
  ekle(arka, new THREE.CylinderGeometry(0.16, 0.16, IZ * 2 - 0.4, 12).rotateZ(Math.PI / 2), mats.koyu, 0, R, -1.65);
  const tekerArkaSol = tekerKur(mats, R, 0.62, -1), tekerArkaSag = tekerKur(mats, R, 0.62, 1);
  tekerArkaSol.position.set(-IZ, R, -1.65); tekerArkaSag.position.set(IZ, R, -1.65);
  arka.add(tekerArkaSol, tekerArkaSag);
  // kırma mafsalı
  ekle(arka, new THREE.CylinderGeometry(0.18, 0.18, 0.7, 14), mats.celik, 0, 1.0, -0.05);

  // ---------- Ön şasi: dingil, kule, kaldırma kolları, kova ----------
  ekle(on, yKutu(1.0, 0.72, 2.4, 0.08), mats.sari, 0, 1.0, 1.3);
  ekle(on, yKutu(0.7, 1.15, 0.45, 0.1), mats.sari, 0, 1.6, 0.5);                               // kol kulesi (kabinden görüşü kapatmasın)
  ekle(on, new THREE.CylinderGeometry(0.16, 0.16, IZ * 2 - 0.4, 12).rotateZ(Math.PI / 2), mats.koyu, 0, R, 1.65);
  for (const s of [-1, 1]) {
    ekle(on, new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.72, 20, 1, true, -0.55, Math.PI * 0.75).rotateZ(Math.PI / 2), mats.sariKirli, s * IZ, R, 1.65);
    ekle(on, new THREE.BoxGeometry(0.16, 0.1, 0.06), mats.lamba, s * 0.62, 1.55, 2.62, 0, 0, 0, false); // farlar
  }
  const tekerOnSol = tekerKur(mats, R, 0.62, -1), tekerOnSag = tekerKur(mats, R, 0.62, 1);
  tekerOnSol.position.set(-IZ, R, 1.65); tekerOnSag.position.set(IZ, R, 1.65);
  on.add(tekerOnSol, tekerOnSag);

  const KOL_PIM = new THREE.Vector3(0, 2.2, 0.6), KOL_L = 3.34;
  const kol = new THREE.Group(); kol.position.copy(KOL_PIM); on.add(kol);
  for (const s of [-1, 1]) { // iki kaldırma kolu (kalın kutu profil) + uç pimleri
    ekle(kol, yKutu(0.16, 0.42, KOL_L, 0.06), mats.sari, s * 0.62, 0, KOL_L / 2);
    ekle(kol, new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12).rotateZ(Math.PI / 2), mats.celik, s * 0.62, 0, 0);
  }
  ekle(kol, yKutu(1.1, 0.28, 0.3, 0.06), mats.sari, 0, 0.02, 1.35);                            // çapraz boru
  // hortum demetleri (kol boyunca)
  for (const s of [-1, 1]) {
    const yol = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.45, 0.18, 0.1), new THREE.Vector3(s * 0.5, 0.26, 1.2), new THREE.Vector3(s * 0.5, 0.22, 2.6), new THREE.Vector3(s * 0.48, 0.1, 3.2)]);
    ekle(kol, new THREE.TubeGeometry(yol, 16, 0.025, 6), mats.koyu, 0, 0, 0, 0, 0, 0, false);
  }
  // kova: pim kolun ucunda; taban yatayken ağız ileride, kesici kenar pimden 0,9 m aşağı 1,05 m ileri
  const kova = new THREE.Group(); kova.position.set(0, 0, KOL_L); kol.add(kova);
  const KW = 2.9;
  const prof = new THREE.Shape(); // kova yan kesiti (Z ileri, Y yukarı), pim (0,0)
  prof.moveTo(-0.25, 0.2); prof.quadraticCurveTo(-0.45, -0.75, 0.05, -0.92); prof.lineTo(1.05, -0.92); prof.lineTo(1.08, -0.86);
  prof.lineTo(0.2, -0.8); prof.quadraticCurveTo(-0.28, -0.7, -0.12, 0.25); prof.lineTo(-0.25, 0.2);
  const kabuk = new THREE.ExtrudeGeometry(prof, { depth: KW - 0.08, bevelEnabled: false, curveSegments: 10 });
  kabuk.rotateY(-Math.PI / 2).translate((KW - 0.08) / 2, 0, 0); // ekstrüzyon X boyunca
  ekle(kova, kabuk, mats.kovaIc);
  const sirt = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.3, 0.26); s.quadraticCurveTo(-0.52, -0.8, 0.05, -0.97); s.lineTo(0.3, -0.97); s.lineTo(0.3, -0.93); s.lineTo(0.06, -0.93); s.quadraticCurveTo(-0.46, -0.78, -0.25, 0.26); s.lineTo(-0.3, 0.26); return s; })(), { depth: KW, bevelEnabled: false, curveSegments: 10 });
  sirt.rotateY(-Math.PI / 2).translate(KW / 2, 0, 0);
  ekle(kova, sirt, mats.sari);
  for (const s of [-1, 1]) { // yan plakalar
    const yan = new THREE.Shape(); yan.moveTo(-0.3, 0.26); yan.quadraticCurveTo(-0.52, -0.8, 0.05, -0.97); yan.lineTo(1.08, -0.92); yan.lineTo(0.62, -0.25); yan.quadraticCurveTo(0.2, 0.25, -0.3, 0.26);
    ekle(kova, new THREE.ExtrudeGeometry(yan, { depth: 0.05, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s * (KW / 2) + (s > 0 ? 0.025 : 0.025), 0, 0), mats.sari);
  }
  ekle(kova, new THREE.BoxGeometry(KW, 0.05, 0.16), mats.celik, 0, -0.92, 1.02);                // kesici bıçak
  const dis = [];
  for (let i = 0; i < 8; i++) dis.push({ geo: new THREE.ConeGeometry(0.06, 0.24, 4).rotateX(Math.PI / 2), m4: m4(-KW / 2 + 0.18 + i * ((KW - 0.36) / 7), -0.92, 1.18) });
  ekle(kova, birlestir(dis), mats.celik);
  for (const s of [-1, 1]) ekle(kova, new THREE.BoxGeometry(0.12, 0.42, 0.26), mats.koyu, s * 0.62, 0.0, -0.12); // pim kulakları
  // kovadaki toprak: topak yığını (alttan üste sıralı; doluluk kadarı görünür)
  const TOPN = 260, topGeo = new THREE.IcosahedronGeometry(1, 1);
  const toplar = new THREE.InstancedMesh(topGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), TOPN);
  toplar.castShadow = true; toplar.receiveShadow = true; toplar.frustumCulled = false;
  {
    const o = new THREE.Object3D(), c = new THREE.Color(), dizi = [];
    let s = 7;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < TOPN; i++) {
      const x = (rnd() - 0.5) * (KW - 0.25), z = 0.05 + rnd() * 0.95, tepe = 0.55 * (1 - Math.abs(x) / (KW / 2)) ** 0.6 * (1 - Math.abs(z - 0.45) / 0.6);
      dizi.push({ x, z, y: -0.84 + rnd() * Math.max(0.12, tepe + 0.35), r: 0.07 + rnd() * 0.09 });
    }
    dizi.sort((a, b) => a.y - b.y);
    dizi.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z); o.rotation.set(rnd() * 6, rnd() * 6, 0); o.scale.set(t.r, t.r * 0.8, t.r); o.updateMatrix();
      toplar.setMatrixAt(i, o.matrix);
      toplar.setColorAt(i, c.set('#ad8e66').multiplyScalar(0.75 + rnd() * 0.5));
    });
  }
  toplar.count = 0;
  kova.add(toplar);

  // silindirler (ön şasiye bağlı): iki kaldırma, bir devirme
  const kaldirma = [-1, 1].map(() => silindirKur(on, mats, 0.1, 1.0));
  const devirme = silindirKur(on, mats, 0.11, 1.15);
  const KALDIRMA_A = [-1, 1].map((s) => new THREE.Vector3(s * 0.5, 0.7, 2.1)), KALDIRMA_B = [-1, 1].map((s) => new THREE.Vector3(s * 0.5, -0.15, 1.1));
  const DEVIRME_A = new THREE.Vector3(0, 1.95, 0.85), DEVIRME_B = new THREE.Vector3(0, 0.32, -0.18);
  const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();

  // hareketsiz parçaları malzemeye göre birleştir (çizim çağrısı ~126 → ~40); hareketli/başvurulan parçalar korunur
  const korunan = new Set([tepeLamba, direksiyon, toplar]);
  for (const ust of [arka, kab, on, kol, kova]) {
    const gruplar = new Map();
    for (const c of [...ust.children]) if (c.isMesh && !c.isInstancedMesh && !korunan.has(c)) { if (!gruplar.has(c.material)) gruplar.set(c.material, []); gruplar.get(c.material).push(c); }
    for (const [mat, liste] of gruplar) {
      if (liste.length < 2) continue;
      const geo = birlestir(liste.map((c) => { c.updateMatrix(); return { geo: c.geometry, m4: c.matrix.clone() }; }));
      liste.forEach((c) => ust.remove(c));
      const golge = liste.some((c) => c.castShadow);
      ekle(ust, geo, mat, 0, 0, 0, 0, 0, 0, golge);
    }
  }

  const acilar = { kirma: 0, kol: -0.42, kova: 0 }; // kol: yükseliş (rad), kova: dünyaya göre taban eğimi (+ topla, − boşalt)
  let tekerAciOn = 0, tekerAciArka = 0;
  function uygula() {
    on.rotation.y = acilar.kirma;
    kol.rotation.x = -acilar.kol;
    kova.rotation.x = -(acilar.kova - acilar.kol);
    kol.updateMatrix(); kova.updateMatrix();
    for (let i = 0; i < 2; i++) kaldirma[i].ayarla(KALDIRMA_A[i], tv.copy(KALDIRMA_B[i]).applyMatrix4(kol.matrix));
    devirme.ayarla(DEVIRME_A, tv2.copy(DEVIRME_B).applyMatrix4(kova.matrix).applyMatrix4(kol.matrix));
    tekerOnSol.rotation.x = tekerOnSag.rotation.x = tekerAciOn;
    tekerArkaSol.rotation.x = tekerArkaSag.rotation.x = tekerAciArka;
    direksiyon.rotation.z = -acilar.kirma * 4;
  }
  uygula();

  return {
    grup, on, arka, kol, kova, operator, acilar, uygula, tepeLamba, mats,
    ogeler: { KOL_PIM, KOL_L },
    tekerDondur(dOn, dArka) { tekerAciOn += dOn; tekerAciArka += dArka; },
    // kova kesici kenarının ortası (dünya)
    kovaAgizDunya(v) { return v.set(0, -0.92, 1.1).applyMatrix4(kova.matrixWorld); },
    // kova içinin ortası (dünya), dökülme ağzı (dünya)
    kovaIcDunya(v) { return v.set(0, -0.5, 0.45).applyMatrix4(kova.matrixWorld); },
    onYon(v) { return v.set(0, 0, 1).transformDirection(on.matrixWorld); },
    kabinGoz(v) { return v.set(0, 1.3, -0.18).applyMatrix4(kab.matrixWorld); },
    egzozDunya(v) { return v.copy(egzozUc).applyMatrix4(arka.matrixWorld); },
    toprakOran(o) { toplar.count = Math.round(Math.max(0, Math.min(1, o)) * TOPN); toplar.instanceMatrix.needsUpdate = true; },
  };
}
