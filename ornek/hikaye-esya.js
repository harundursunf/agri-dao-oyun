// ROTA AĞRI: hikâyenin yere koyduğu eşya (adımda esya: [...], açıklaması hikaye-motor.js'te). Bugün yalnız Apo'nun ocağında: sandalyeler ve tabure.
// Bütün parçalar tek ağda birleşir: kaç sandalye olursa olsun tek çizim. Sandalyenin biçimi cay-ocagi.js'teki kahvehane sandalyesidir.
// Çarpması yoktur (oyuncu aralarında sıkışmaz); bu yüzden oyuncunun durduğu yere denk gelen parça o çekilince belirir.
// Kullanım: hikaye.js → esyaKur({ sahne, yuzey, hazirla, golge }) → { ayarla(liste), guncelle(oyuncu, dt), ag }
import * as THREE from './lib/three.module.js';
import { SANDALYE } from './cay-ocagi.js';

export const ESYA_TURLERI = ['sandalye', 'tabure'];
const ISKELET = '#26221e', ORGU = ['#a8834e', '#c2566a', '#4f7f80'], BEZ = '#6f7a4a', GORUS = 160, YAKIN = 0.7; // YAKIN: oyuncu bu kadar yakındayken belirmez (m)

// ---- biçimler: [renk, en, boy, derinlik, x, y, z, x çevresinde eğim] kutuları; yerel +z önü, y = 0 yer ----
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

const _m = new THREE.Matrix4(), _e = new THREE.Matrix4(), _r = new THREE.Color();
export function esyaGeo(liste) { // liste: [{ tur, x, y, z, yon, kapali }] → tek BufferGeometry, ilk parçanın yerine göre (uzak koordinatta köşe titremesin)
  const P = [], N = [], C = [], I = [], o = liste[0];
  liste.forEach((q, i) => {
    _m.makeRotationY(q.yon ?? 0).setPosition(q.x - o.x, q.y - o.y, q.z - o.z);
    for (const [renk, a, b, c, x, y, z, egim = 0] of q.tur === 'tabure' ? tabureKutulari(!!q.kapali) : sandalyeKutulari(i)) {
      const k = new THREE.BoxGeometry(a, b, c); k.applyMatrix4(_e.makeRotationX(egim).setPosition(x, y, z)).applyMatrix4(_m); _r.set(renk);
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
    ayarla(liste) { L = (liste ?? []).map((q) => ({ ...q, y: 0, acik: L.some((e) => e.acik && e.x === q.x && e.z === q.z) })); t = 0; if (!L.length) { imza = ''; if (ag) ag.visible = false; } },
    guncelle(o, dt) {
      if (!L.length) return; const yakin = L.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < GORUS);
      if (yakin && (t -= dt) < 0) { t = 0.8; yaz(o); }
      if (ag) ag.visible = yakin && hazir && imza !== '';
    },
    get ag() { return ag; },
  };
}
