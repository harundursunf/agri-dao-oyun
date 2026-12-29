// ROTA AĞRI: hikâyenin yere koyduğu eşya (açıklaması hikaye-motor.js'te): Apo'nun ocağındaki sandalyeler, toplanacak şeyler (domates, top, kovan…), yük bekleyen kutu.
// Bütün parçalar tek ağda birleşir: kaç eşya olursa olsun tek çizim. Sandalyenin biçimi cay-ocagi.js'teki kahvehane sandalyesidir.
// Çarpması yoktur (oyuncu aralarında sıkışmaz); bu yüzden oyuncunun durduğu yere denk gelen parça o çekilince belirir.
// Kullanım: hikaye.js → esyaKur({ sahne, yuzey, hazirla, golge }) → { ayarla(liste), guncelle(oyuncu, dt), ag }
import * as THREE from './lib/three.module.js';
import { SANDALYE } from './cay-ocagi.js';

const ISKELET = '#26221e', ORGU = ['#a8834e', '#c2566a', '#4f7f80'], BEZ = '#6f7a4a', GORUS = 160, YAKIN = 0.7; // YAKIN: oyuncu bu kadar yakındayken belirmez (m)
const KURE = 1, BORU = 2, TOPRAK = '#5b4633', AHSAP = '#a5824f';

// ---- biçimler: [renk, en, boy, derinlik, x, y, z, x çevresinde eğim, y çevresinde dönüş, KURE | BORU] parçaları (yazılmazsa kutu); yerel +z önü, y = 0 yer ----
function sandalyeKutulari(i) {
  const s = SANDALYE.en, b = SANDALYE.dikme, oy = 0.45, u = s / 2 - b / 2, o = ORGU[i % ORGU.length], L = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.push([ISKELET, b, oy, b, x * u, oy / 2, z * u]);
  for (const x of [-1, 1]) L.push([ISKELET, b, 0.48, b, x * u, oy + 0.24, -u]);
  L.push([o, s, SANDALYE.kalin, s, 0, oy, 0], [o, s - b, 0.2, 0.02, 0, oy + 0.3, -u]);
  for (const z of [-1, 1]) L.push([ISKELET, s, 0.02, 0.02, 0, 0.16, z * u]);
  return L;
}
function tabureKutulari(kapali) { // katlanır: iki yanda çapraz ayak, üstte bez. Kapalıyken yerde yassı durur
  const L = [], boy = 0.52, e = 0.18, aci = 0.72;
  if (kapali) { for (const x of [-1, 1]) for (const k of [0, 1]) L.push([ISKELET, 0.026, 0.026, boy, x * (e - k * 0.03), 0.02 + k * 0.03, k * 0.02]); L.push([BEZ, e * 2, 0.035, 0.1, 0, 0.04, boy / 2 - 0.03], [ISKELET, e * 2, 0.022, 0.022, 0, 0.02, -boy / 2 + 0.02]); return L; }
  const h = boy * Math.cos(aci), d = boy * Math.sin(aci) / 2;
  for (const x of [-1, 1]) for (const k of [-1, 1]) L.push([ISKELET, 0.026, boy, 0.026, x * (e - (k > 0 ? 0.03 : 0)), h / 2 + 0.01, 0, k * aci]);
  for (const k of [-1, 1]) L.push([ISKELET, e * 2, 0.026, 0.026, 0, h + 0.01, k * d], [ISKELET, e * 2, 0.02, 0.02, 0, 0.03, k * d * 0.92]);
  L.push([BEZ, e * 2 - 0.03, 0.014, d * 2, 0, h - 0.004, 0]);
  return L;
}
// küçük şeyler gerçeğinin biraz irisidir: oyuncunun kamerası beş metre geriden bakar
const YUMAK = ['#b03a35', '#2f6b8f', '#d8a93a', '#4e7f4a'], KOVAN = ['#e6e0cf', '#7fa9bd', '#d9b45a'];
const BICIM = {
  sandalye: (i) => sandalyeKutulari(i),
  tabure: (i, q) => tabureKutulari(!!q.kapali),
  top: () => { const c = 0.27, y = c / 2, u = c + 0.003, k = 0.09; return [['#ece7da', c, c, c, 0, y, 0, 0, 0, KURE], ['#24262b', u, k, k, 0, y, 0, 0.5], ['#24262b', k, u, k, 0, y, 0, 0.5], ['#24262b', k, k, u, 0, y, 0, 0.5]]; },
  domates: () => [[0, 0, 0.12], [0.15, 0.03, 0.11], [-0.11, 0.12, 0.1], [0.04, -0.15, 0.115], [-0.15, -0.06, 0.1]].flatMap(([x, z, c], n) => [
    [n % 2 ? '#d8452b' : '#c02c1b', c * 1.1, c * 0.92, c * 1.1, x, c * 0.44, z, 0, 0, KURE], ['#4c7a33', c * 0.5, 0.008, c * 0.14, x, c * 0.9, z, 0, n], ['#4c7a33', c * 0.5, 0.008, c * 0.14, x, c * 0.9, z, 0, n + 1.57]]),
  solucan: () => [[TOPRAK, 0.44, 0.09, 0.36, 0, 0.005, 0, 0, 0.3, KURE], ['#6b533d', 0.2, 0.08, 0.17, 0.16, 0.005, 0.12, 0, 0, KURE], ...[[-0.08, 0.05, 0.4], [0.07, -0.05, 1.9], [0.02, 0.12, -0.7], [0.2, 0.02, 2.6]].flatMap(([x, z, d]) => [-1, 0, 1].map((k) => ['#dd8f89', 0.085, 0.024, 0.024, x + k * 0.066 * Math.cos(d), 0.058, z - k * 0.066 * Math.sin(d), 0, d + (k ? 0.65 : -0.65)]))],
  tahta: () => [[AHSAP, 1.2, 0.045, 0.2, 0, 0.026, 0, 0, 0.1], ['#8f6d40', 1.0, 0.045, 0.16, 0.08, 0.07, 0.07, 0, -0.28]],
  tokmak: () => [['#b78a55', 0.44, 0.032, 0.032, 0, 0.045, 0], ['#8a5b31', 0.13, 0.1, 0.1, 0.26, 0.05, 0, 0, 0, KURE], ['#7c3b2e', 0.1, 0.042, 0.042, -0.16, 0.045, 0]],
  cubuk: () => [['#d0aa72', 0.62, 0.018, 0.018, 0, 0.014, 0, 0, 0.3]],
  kayis: () => [['#6b4226', 0.5, 0.014, 0.055, 0, 0.012, 0, 0, 0.2], ['#6b4226', 0.36, 0.014, 0.055, 0.33, 0.014, 0.1, 0, -1.0], ['#c2a657', 0.06, 0.02, 0.075, -0.24, 0.014, 0.05, 0, 0.2]],
  simit: () => [0, 1, 2, 3, 4, 5].map((k) => ['#b5752f', 0.085, 0.06, 0.085, Math.cos(k * 0.6) * 0.1, 0.03, Math.sin(k * 0.6) * 0.1, 0, 0, KURE]),
  yumak: (i) => [[YUMAK[i % 4], 0.2, 0.19, 0.2, 0, 0.095, 0, 0, 0, KURE], [YUMAK[i % 4], 0.3, 0.008, 0.01, 0.2, 0.008, 0.06, 0, -0.35], [YUMAK[i % 4], 0.22, 0.008, 0.01, 0.43, 0.008, 0.08, 0, 0.5]],
  dal: () => [['#7b5f42', 0.95, 0.04, 0.04, 0, 0.03, 0, 0, 0.2], ['#6c5238', 0.8, 0.034, 0.034, 0.05, 0.06, 0.04, 0, -0.35], ['#866a4b', 0.55, 0.028, 0.028, -0.1, 0.088, -0.05, 0, 1.0], ['#7b5f42', 0.3, 0.02, 0.02, 0.38, 0.05, -0.12, 0, 0.9]],
  cop: () => [['#dcd6c8', 0.17, 0.13, 0.15, -0.1, 0.06, 0.05, 0.4, 0.5], ['#4f8fb0', 0.085, 0.26, 0.085, 0.13, 0.044, -0.03, 1.57, 0.7, BORU], ['#b8322c', 0.075, 0.13, 0.075, 0.02, 0.038, 0.18, 1.57, -0.5, BORU], ['#3a7d4b', 0.08, 0.25, 0.08, -0.12, 0.04, -0.15, 1.57, 2.0, BORU]],
  cukur: () => [['#3f3024', 0.42, 0.03, 0.42, 0, 0.004, 0, 0, 0, KURE], [TOPRAK, 0.38, 0.2, 0.3, 0.32, 0.005, 0.1, 0, 0.4, KURE], ['#6b533d', 0.22, 0.13, 0.2, 0.2, 0.005, 0.27, 0, 0, KURE]],
  fidan: () => [[TOPRAK, 0.56, 0.14, 0.56, 0, 0.005, 0, 0, 0, KURE], ['#6f5438', 0.035, 1.25, 0.035, 0, 0.64, 0, 0.04, 0, BORU], ['#c9b48a', 0.03, 1.0, 0.03, 0.09, 0.5, 0.02, 0, 0, BORU], ['#7d9a4c', 0.4, 0.6, 0.4, 0, 1.15, 0.03, 0, 0, KURE], ['#8aa856', 0.28, 0.42, 0.28, 0.1, 0.86, 0.08, 0, 0, KURE]],
  kovan: (i) => { const r = KOVAN[i % 3]; return [['#7d6040', 0.46, 0.06, 0.62, 0, 0.07, 0.03], ['#7d6040', 0.44, 0.05, 0.06, 0, 0.025, -0.2], ['#7d6040', 0.44, 0.05, 0.06, 0, 0.025, 0.24], [r, 0.42, 0.26, 0.5, 0, 0.23, 0], [r, 0.42, 0.2, 0.5, 0, 0.462, 0], ['#2a2520', 0.2, 0.025, 0.012, 0, 0.115, 0.252], ['#5f5a4e', 0.424, 0.012, 0.504, 0, 0.361, 0], ['#a9b1b3', 0.47, 0.05, 0.55, 0, 0.585, 0], ['#8b6f4b', 0.1, 0.03, 0.02, 0.0, 0.49, 0.256]]; },
  kutu: () => [['#b58a57', 0.56, 0.4, 0.44, 0, 0.2, 0], ['#d9c295', 0.563, 0.403, 0.07, 0, 0.2, 0], ['#8c683e', 0.56, 0.008, 0.008, 0, 0.402, 0], ['#efe9da', 0.16, 0.1, 0.004, 0.13, 0.27, 0.222]],
  tekne: () => [['#8d6a43', 1.04, 0.05, 0.52, 0, 0.09, 0], ['#7d5c38', 1.08, 0.24, 0.05, 0, 0.2, 0.27, 0.18], ['#7d5c38', 1.08, 0.24, 0.05, 0, 0.2, -0.27, -0.18], ['#8d6a43', 0.05, 0.24, 0.52, 0.53, 0.2, 0], ['#8d6a43', 0.05, 0.24, 0.52, -0.53, 0.2, 0], ['#efe3c8', 0.98, 0.5, 0.5, 0, 0.27, 0, 0, 0, KURE], ['#f3e9d2', 0.42, 0.3, 0.36, 0.2, 0.42, 0.03, 0, 0, KURE], ['#dfe6ea', 0.5, 0.02, 0.44, -0.2, 0.505, 0.02, 0.12, 0.1]],
  kova: () => [['#3a79aa', 0.3, 0.28, 0.3, 0, 0.14, 0, 0, 0, BORU], ['#dcecf0', 0.27, 0.02, 0.27, 0, 0.275, 0, 0, 0, BORU], ['#f6fafa', 0.2, 0.09, 0.17, 0.03, 0.29, 0.02, 0, 0, KURE], ['#e3b23a', 0.16, 0.07, 0.1, 0.3, 0.036, 0.08, 0, 0.4], ['#c4cfcf', 0.34, 0.02, 0.26, -0.24, 0.005, 0.24, 0, 0.3, KURE], ['#ccd6d6', 0.2, 0.024, 0.17, -0.06, 0.005, 0.33, 0, 0, KURE]],
  bidon: () => [['#b5342a', 0.28, 0.36, 0.17, 0, 0.18, 0], ['#8e251d', 0.17, 0.05, 0.05, -0.02, 0.4, 0], ['#8e251d', 0.04, 0.06, 0.05, -0.1, 0.375, 0], ['#8e251d', 0.04, 0.06, 0.05, 0.06, 0.375, 0], ['#2b2b2e', 0.06, 0.07, 0.06, 0.11, 0.385, 0, 0, 0, BORU]],
};
export const ESYA_TURLERI = Object.keys(BICIM);

const _m = new THREE.Matrix4(), _e = new THREE.Matrix4(), _r = new THREE.Color(), _a = new THREE.Euler();
const parca = (b, en, boy, der) => (b === KURE ? new THREE.SphereGeometry(0.5, 9, 6).scale(en, boy, der) : b === BORU ? new THREE.CylinderGeometry(0.5, 0.44, 1, 10).scale(en, boy, der) : new THREE.BoxGeometry(en, boy, der));
export function esyaGeo(liste) { // liste: [{ tur, x, y, z, yon, kapali }] → tek BufferGeometry, ilk parçanın yerine göre (uzak koordinatta köşe titremesin)
  const P = [], N = [], C = [], I = [], o = liste[0];
  liste.forEach((q, i) => {
    _m.makeRotationY(q.yon ?? 0).setPosition(q.x - o.x, q.y - o.y, q.z - o.z);
    for (const [renk, a, b, c, x, y, z, egim = 0, donus = 0, bicim = 0] of (BICIM[q.tur] ?? BICIM.sandalye)(i, q)) {
      const k = parca(bicim, a, b, c); k.applyMatrix4(_e.makeRotationFromEuler(_a.set(egim, donus, 0, 'YXZ')).setPosition(x, y, z)).applyMatrix4(_m); _r.set(renk);
      const n = P.length / 3; P.push(...k.attributes.position.array); N.push(...k.attributes.normal.array); for (let t = 0; t < k.attributes.position.count; t++) C.push(_r.r, _r.g, _r.b); for (const t of k.index.array) I.push(n + t);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

export function esyaKur({ sahne, yuzey, hazirla = null, golge = true }) {
  let ag = null, L = [], imza = '', t = 0, hazir = false;
  function yaz(o) { // yer yüksekliği arazi yüklendikçe değişir: yalnız liste ya da yükseklik değişince yeniden kurulur
    for (const q of L) { q.y = yuzey(q.x, q.z); q.acik ||= Math.hypot(q.x - o.x, q.z - o.z) > YAKIN; }
    const A = L.filter((q) => q.acik), i = A.map((q) => `${q.tur}${q.kapali ? 'k' : ''}${q.x},${q.z},${q.yon},${q.y.toFixed(2)}`).join(';'); if (i === imza) return; imza = i;
    if (!A.length) { if (ag) ag.visible = false; return; }
    const g = esyaGeo(A);
    if (!ag) {
      ag = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ag.name = 'hikaye_esya'; ag.castShadow = golge; ag.receiveShadow = true; ag.visible = false; sahne.add(ag);
      Promise.resolve(hazirla?.(ag)).catch(() => {}).then(() => { hazir = true; }); // gölgelendirici derlenmeden görünmez, kare takılmaz
    } else { ag.geometry.dispose(); ag.geometry = g; }
    ag.position.set(A[0].x, A[0].y, A[0].z);
  }
  return {
    ayarla(liste) { L = (liste ?? []).map((q) => ({ ...q, y: 0, acik: L.some((e) => e.acik && e.tur === q.tur && e.x === q.x && e.z === q.z) })); t = 0; if (!L.length) { imza = ''; if (ag) ag.visible = false; } },
    guncelle(o, dt) {
      if (!L.length) return; const yakin = L.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < GORUS);
      if (yakin && (t -= dt) < 0) { t = 0.8; yaz(o); }
      if (ag) ag.visible = yakin && hazir && imza !== '';
    },
    get ag() { return ag; },
  };
}
