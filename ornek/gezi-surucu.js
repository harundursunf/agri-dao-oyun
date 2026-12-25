// Gezi araçlarında oyuncu: at, katır ve eşek binicisi ile kayakçı. Seçili GLB karakterin (glb-karakter.js) bir kopyasını verilen kökün
// altına koyar; kalça, ayaklar ve eller her kare verilen yerlere IK ile gider (iskelet-ik.js; elin kavraması motor-surucu.js'teki yöntemle).
//   geziSurucuKur(kok, { kask }) → { poz(dt, d), hazir(), gizle() }
//   d: { kalca: [x, y, z], egim: { kemik: [rx, ry, rz] }, ayak: [sol, sağ] { yer, uc, diz }, el: [sol, sağ] { yer, F, S, dirsek } }  (kökün eksenlerinde: +Z ileri, +X sol, +Y yukarı)
//     yer: bileğin/tutulan şeyin noktası · uc: ayak ucu · F: bilekten parmaklara · S: serçeden işarete · diz, dirsek: büküldüğü yön
//   biniciKur() → { poz(dt, binek, { hiz, don, gecis }), gizle() } · kayakciKur(takim) → { poz(dt, { yatis, comel, fren, havada, hiz }), gizle() }
//   Karakter 'cizim' seçiliyse ya da GLB yüklenemezse poz() false döner; çağıran eski çizim karakterini gösterir. Model inerken null döner: kimse görünmez.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { glbKopya, gevsekEl, secimDurumu } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _h = new THREE.Vector3(), _k = new THREE.Vector3(), _F = new THREE.Vector3(), _S = new THREE.Vector3(), _P = new THREE.Vector3(), _ax = new THREE.Vector3();
const _q = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();

// Kafanın ölçüsü: baş kemiğine bağlı köşelerden (saç dahil), kökün eksenlerinde ve baş kemiğine göre
function basOlc(model, bas, gq) {
  const alt = new Set(); bas.traverse((o) => alt.add(o)); const o0 = dunyaKonum(bas), ters = gq.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), N = [];
  model.traverse((o) => { if (!o.isSkinnedMesh) return; const g = o.geometry.attributes, sk = o.skeleton, M = sk.bones.map((b, i) => (alt.has(b) ? m.clone().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).multiply(o.bindMatrix) : null)), ad = g.position.count > 9000 ? 3 : 1;
    for (let i = 0; i < g.position.count; i += ad) for (let k = 0; k < 4; k++) if (g.skinWeight.getComponent(i, k) > 0.5) { const q = M[g.skinIndex.getComponent(i, k)]; if (q) { v.fromBufferAttribute(g.position, i).applyMatrix4(q).sub(o0).applyQuaternion(ters); N.push([v.x, v.y, v.z]); } break; } });
  if (N.length < 40) return null; let tepe = -9; for (const q of N) tepe = Math.max(tepe, q[1]); const kas = tepe - 0.102, B = [9, -9, 9, -9]; for (const q of N) if (q[1] > kas + 0.01) { B[0] = Math.min(B[0], q[0]); B[1] = Math.max(B[1], q[0]); B[2] = Math.min(B[2], q[2]); B[3] = Math.max(B[3], q[2]); }
  const sin = (a, b, q) => Math.min(b, Math.max(a, q)); return { x: (B[0] + B[1]) / 2, y: kas, z: (B[2] + B[3]) / 2, en: sin(0.086, 0.12, (B[1] - B[0]) / 2 + 0.013), boy: sin(0.1, 0.145, (B[3] - B[2]) / 2 + 0.013), yuk: 0.102 + 0.014 };
}
// Kayak kaskı ve gözlüğü: kaşta biter, yanda ve arkada kulağı örter; gözlüğün kayışı kaskın üstünden dolanır. Renkler yüz yüz (kenarları keskin).
function kayakKaski(O) {
  const G = [], C = [], N = [], c = new THREE.Color(), smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const yuzey = (n, m, f, renk) => { const K = [], S = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) K.push(f(i / n, j / m)); const h = (i, j) => { const w = m + 1, a = K[Math.min(n, i + 1) * w + j], b = K[Math.max(0, i - 1) * w + j], d = K[i * w + Math.min(m, j + 1)], e = K[i * w + Math.max(0, j - 1)], u = a.map((q, k) => q - b[k]), v = d.map((q, k) => q - e[k]); let q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q); if (l < 1e-9) { q = [0, 1, 0]; l = 1; } q = q.map((k) => k / l); const p = K[i * w + j]; return q[0] * p[0] + q[1] * (p[1] + 0.02) + q[2] * p[2] < 0 ? q.map((k) => -k) : q; };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) S.push(h(i, j)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const r = renk(i, j, (i + 0.5) / n, (j + 0.5) / m); if (!r) continue; c.set(r); const w = m + 1, A = i * w + j, B = A + w, x = [0, 1, 2].map((k) => K[B + 1][k] - K[A][k]), y = [0, 1, 2].map((k) => K[B][k] - K[A + 1][k]), z = S[A], ters = (y[1] * x[2] - y[2] * x[1]) * z[0] + (y[2] * x[0] - y[0] * x[2]) * z[1] + (y[0] * x[1] - y[1] * x[0]) * z[2] < 0; for (const k of ters ? [A, B + 1, B, A, A + 1, B + 1] : [A, B, B + 1, A, B + 1, A + 1]) { G.push(...K[k]); N.push(...S[k]); C.push(c.r, c.g, c.b); } } };
  const az = AYAR.mobil, on = (f) => smo(0.95, 1.5, Math.abs(f)), kenar = (f) => 0.014 + (-0.078 - 0.014) * on(f), nokta = (f, y, ek = 0) => { const k = y >= 0 ? Math.sqrt(Math.max(0, 1 - (y / O.yuk) ** 2)) : 1 - 1.6 * y * y / 0.0064 * 0.05; return [Math.sin(f) * (O.en * k + ek), y, Math.cos(f) * (O.boy * k + ek)]; };
  const PI = Math.PI, n = az ? 24 : 40, m = az ? 9 : 16;
  yuzey(n, m, (u, v) => { const f = (u - 0.5) * 2 * PI, e = kenar(f), R = 0.115, L = v * (R * Math.acos(Math.max(0, e) / O.yuk) + Math.max(0, -e)), y = L <= R * PI / 2 ? O.yuk * Math.cos(L / R) : R * PI / 2 - L; return nokta(f, y); }, (i, j, u, v) => { const f = Math.abs((u - 0.5) * 2 * PI); if (v > 0.93) return '#1b1d21'; if (f > 1.2 && f < 2.1 && v > 0.66) return '#23262c'; if (!az && v > 0.3 && v < 0.44 && ((f > 0.3 && f < 0.62) || (f > 2.5 && f < 2.85))) return '#3b1210'; return f > 0.95 && f < 1.12 && v < 0.7 ? '#f1f1ee' : '#bf2a20'; });
  yuzey(az ? 12 : 22, 6, (u, v) => { const f = (u - 0.5) * 2 * 1.13, y = 0.02 - 0.078 * v + (v > 0.5 ? 0.02 * Math.exp(-((f / 0.2) ** 2)) * (v - 0.5) * 2 : 0), b = Math.sin(PI * Math.min(1, Math.max(0, v))) * 0.007 + 0.017 * Math.cos(f * 1.25); return [Math.sin(f) * (O.en + 0.004), y, Math.cos(f) * (O.boy + b)]; }, (i, j, u, v) => (v < 0.17 || v > 0.83 || u < 0.05 || u > 0.95 ? '#17191c' : '#d97e24'));
  yuzey(az ? 14 : 26, 1, (u, v) => { const f = 1.06 + u * (2 * PI - 2.12), y = 0.012 - 0.034 * v; return nokta(f, y, 0.0035); }, () => '#17191c');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const k = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.08, side: THREE.DoubleSide })); k.name = 'kayak_kask'; k.castShadow = true; return k;
}

export function geziSurucuKur(kok, { kask = false } = {}) {
  let durum = 'bos', kod = null, model = null, kemik = null, temel = null; const kollar = [], bacaklar = [];
  async function yukle(ad) {
    durum = 'yukleniyor'; kod = ad;
    try {
      const k = await glbKopya(ad, { mobil: AYAR.mobil, golge: true }); if (kod !== ad) return; model = k.model; kemik = k.kemik; model.visible = false;
      if (kask) model.traverse((o) => { if (o.isMesh && /^sac$/i.test(o.name)) o.visible = false; }); kok.add(model); kok.updateWorldMatrix(true, false); kok.updateMatrixWorld(true); kok.matrixWorld.decompose(_p, _gq, _s);
      const B = (a) => kemik[a], yumruk = gevsekEl(kemik, k.klipler, 1); for (const [b, q] of yumruk) b.quaternion.slerp(q, /^thumb/.test(b.name) ? 0.74 : 0.86); model.updateMatrixWorld(true);
      temel = new Map(Object.values(kemik).map((b) => [b, [b.quaternion.clone(), b.position.clone()]]));
      for (const y of ['l', 'r']) { const sx = y === 'l' ? 1 : -1, z = { sx, ust: B(`upperarm_${y}`), alt: B(`lowerarm_${y}`), uc: B(`hand_${y}`), p: new THREE.Vector3(), q: new THREE.Quaternion() }, orta = B(`middle_01_${y}`);
        if (z.ust && z.alt && z.uc && orta) { const w = dunyaKonum(z.uc), F = dunyaKonum(orta).sub(w), S = dunyaKonum(B(`index_01_${y}`) ?? z.uc).sub(dunyaKonum(B(`pinky_01_${y}`) ?? z.uc)); z.L = F.length(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize(); const q = new THREE.Quaternion(); z.uc.matrixWorld.decompose(_v, q, _w); z.elTers = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, S, F.clone().cross(S))).invert().multiply(q); z.boy = dunyaKonum(z.ust).distanceTo(dunyaKonum(z.alt)) + dunyaKonum(z.alt).distanceTo(w); kollar.push(z); }
        bacaklar.push({ sx, ust: B(`thigh_${y}`), alt: B(`calf_${y}`), uc: B(`foot_${y}`), parmak: B(`ball_${y}`) }); }
      if (kask && B('head')) { const bas = B('head'), O = basOlc(model, bas, _gq) ?? { x: 0, y: 0.05, z: 0.02, en: 0.1, boy: 0.12, yuk: 0.116 }, kk = kayakKaski(O), mer = dunyaKonum(bas).add(new THREE.Vector3(O.x, O.y, O.z).applyQuaternion(_gq)), dm = new THREE.Matrix4().compose(mer, _gq.clone(), new THREE.Vector3(1, 1, 1)); bas.matrixWorld.clone().invert().multiply(dm).decompose(kk.position, kk.quaternion, kk.scale); bas.add(kk); }
      durum = 'hazir';
    } catch (e) { console.warn('[gezi sürücüsü] GLB yüklenemedi:', e?.message ?? e); durum = 'hata'; }
  }
  const yon = (a, v) => v.set(a[0], a[1], a[2]).applyQuaternion(_gq).normalize();
  function poz(dt, d) {
    const istenen = secimDurumu.kod; if (istenen === 'cizim') { if (model) model.visible = false; return false; }
    if (kod !== istenen && durum !== 'yukleniyor') { if (model) { kok.remove(model); model = null; } kollar.length = 0; bacaklar.length = 0; durum = 'bos'; } if (durum === 'bos') yukle(istenen); if (durum !== 'hazir' || !model) return durum === 'hata' ? false : null; // null: model iniyor
    model.visible = true; for (const [b, [q, p]] of temel) { b.quaternion.copy(q); b.position.copy(p); }
    kok.updateWorldMatrix(true, false); model.updateMatrixWorld(true); _v.copy(dunyaKonum(kemik.pelvis, _w)); kok.worldToLocal(_v); model.position.x += d.kalca[0] - _v.x; model.position.y += d.kalca[1] - _v.y; model.position.z += d.kalca[2] - _v.z; model.updateMatrixWorld(true); kok.matrixWorld.decompose(_p, _gq, _s);
    for (const ad in d.egim) { const b = kemik[ad], a = d.egim[ad]; if (b) for (let i = 0; i < 3; i++) if (a[i]) { _ax.set(+(i === 0), +(i === 1), +(i === 2)).applyQuaternion(_gq); dunyadaDondur(b, _q.setFromAxisAngle(_ax, a[i])); } }
    for (const z of kollar) { const e = d.el[z.sx > 0 ? 0 : 1]; if (!e) continue; yon(e.F, _F); yon(e.S, _S); _S.addScaledVector(_F, -_S.dot(_F)).normalize(); _P.crossVectors(_F, _S); z.q.setFromRotationMatrix(_m.makeBasis(_F, _S, _P)).multiply(z.elTers); _P.multiplyScalar(z.sx); kok.localToWorld(_h.set(...e.yer)); z.p.copy(_h).addScaledVector(_F, -z.L * 0.88).addScaledVector(_P, -0.026);
      const acik = z.p.distanceTo(dunyaKonum(z.ust, _w)) - z.boy * 0.985; if (acik > 0) dunyadaOtele(z.ust, _v.subVectors(z.p, _w).normalize().multiplyScalar(Math.min(0.08, acik)));
      ikiKemikIK(z.ust, z.alt, z.uc, _v.copy(z.p), yon(e.dirsek ?? [z.sx * 0.6, -0.7, -0.6], _k)); z.uc.matrixWorld.decompose(_w, _q2, _s); _q3.copy(z.q).multiply(_q2.invert()); dunyaKonum(z.uc, _w).sub(dunyaKonum(z.alt, _v)).normalize(); let bur = 2 * Math.atan2(_q3.x * _w.x + _q3.y * _w.y + _q3.z * _w.z, _q3.w); bur -= Math.round(bur / (2 * Math.PI)) * 2 * Math.PI; dunyadaDondur(z.alt, _q.setFromAxisAngle(_w, bur * 0.55)); z.uc.matrixWorld.decompose(_w, _q2, _s); dunyadaDondur(z.uc, _q3.copy(z.q).multiply(_q2.invert())); }
    for (const z of bacaklar) { const a = d.ayak[z.sx > 0 ? 0 : 1]; if (!a || !z.ust || !z.alt || !z.uc) continue; kok.localToWorld(_h.set(...a.yer)); ikiKemikIK(z.ust, z.alt, z.uc, _h, yon(a.diz ?? [z.sx * 0.3, 0.2, 1], _k)); if (z.parmak && a.uc) yonelt(z.uc, z.parmak, kok.localToWorld(_w.set(...a.uc))); }
    return true;
  }
  return { poz, hazir: () => durum === 'hazir', gizle() { if (model) model.visible = false; } };
}

// ---- at binicisi: hayvanın gövde kemiğine bağlı; tırısta kalkıp oturur, dörtnalada öne eğilip seleden kalkar ----
export function biniciKur() {
  const kok = new THREE.Group(); kok.name = 'binici_kok'; const S = geziSurucuKur(kok), kayis = dizginKayisi(); kok.add(kayis.mesh); const d = { kalca: [0, 0, 0], egim: {}, ayak: [{}, {}], el: [{}, {}] }; let g01 = 0, t01 = 0, fz = 0, bak = 0;
  // binek: binekOlustur() sonucu; gecis 0..1: yandan binip seleye oturma
  return { kok, gizle() { S.gizle(); kok.removeFromParent(); }, poz(dt, binek, { hiz = 0, don = 0, gecis = 1 } = {}) {
    const K = binek.kemikler(); if (!K) return false; const o = binek.olcek, at = binek.tur === 'at', u = gecis * gecis * (3 - 2 * gecis); if (kok.parent !== K.govde) K.govde.add(kok); kok.scale.setScalar(1 / o); kok.position.set(((1 - u) * 0.85) / o, -1.15 + ((1 - u) * -0.45 + Math.sin(u * Math.PI) * 0.22) / o, 0);
    const v = Math.abs(hiz) / o, y = 1 - Math.exp(-6 * dt); g01 += ((v > 7.6 ? 1 : 0) - g01) * y; t01 += ((v > 3.2 && v <= 7.6 ? 1 : 0) - t01) * y; bak += (don - bak) * y; fz += dt; const f = binek.faz() * Math.PI * 2, kalk = 0.045 * t01 * (0.5 + 0.5 * Math.sin(f)) + g01 * (0.055 + 0.02 * Math.sin(f + 1)), e = 0.05 + 0.1 * t01 + 0.42 * g01, nef = 0.012 * Math.sin(fz * 1.6);
    d.kalca = [0, 1.595 * o + 0.088 + kalk + (at ? 0 : 0.03), (-0.06 + 0.05 * g01) * o]; d.egim = { pelvis: [e * 0.5 - 0.02, 0, 0], spine_01: [e * 0.35, 0, 0], spine_02: [e * 0.25 + nef, bak * 0.12, 0], neck_01: [-e * 0.55, bak * 0.2, 0], head: [-e * 0.4, bak * 0.28, 0] };
    for (const s of [1, -1]) { const i = s > 0 ? 0 : 1; d.el[i] = { yer: [s * (0.075 + 0.02 * g01) - bak * 0.05, (1.66 + 0.02 * g01) * o + (at ? 0.02 : 0.1), (0.27 + 0.1 * g01 + 0.02 * Math.sin(f + 0.6) * (g01 + t01 * 0.5)) * o + (at ? 0.02 : 0.08)], F: [-s * 0.28, -0.12, 1], S: [-s * 0.34, 1, 0.12], dirsek: [s * 0.55, -0.9, -0.55] };
      d.ayak[i] = at ? { yer: [s * 0.318, 0.905, 0.0], uc: [s * 0.345, 0.858, 0.145], diz: [s * 0.62, 0.35, 1] } : { yer: [s * (0.33 * o + 0.035), 1.595 * o - 0.66, 0.05], uc: [s * (0.33 * o + 0.06), 1.595 * o - 0.735, 0.17], diz: [s * 0.55, 0.35, 1] }; }
    const tamam = S.poz(dt, d); kayis.mesh.visible = !!tamam; if (tamam) kayis.kur(d.el[0].yer, d.el[1].yer, o); return tamam;
  } };
}
// elden boynun yanındaki dizgine inen kayış (dizginin öbür ucu hayvanın takımında, araclar/hayvan-uret.mjs); iki el arasında gevşek sarkar
function dizginKayisi() {
  const n = 15, P = new Float32Array(n * 4 * 3), I = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); I.push(a, a + 4, b, b, a + 4, b + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4a2713', roughness: 0.7, side: THREE.DoubleSide, flatShading: true })); mesh.name = 'dizgin'; mesh.frustumCulled = false; mesh.visible = false;
  const bez = (a, m, b, t) => [0, 1, 2].map((k) => a[k] * (1 - t) ** 2 + 2 * m[k] * t * (1 - t) + b[k] * t * t);
  return { mesh, kur(sol, sag, o) { const boyun = (s) => [s * 0.112 * o, 1.485 * o, 0.42 * o], orta = (a, b, y) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - y, (a[2] + b[2]) / 2], Y = []; for (let i = 0; i < 5; i++) Y.push(bez(boyun(1), orta(boyun(1), sol, 0.03), sol, i / 5)); for (let i = 0; i < 5; i++) Y.push(bez(sol, orta(sol, sag, 0.13), sag, i / 5)); for (let i = 0; i < 5; i++) Y.push(bez(sag, orta(sag, boyun(-1), 0.03), boyun(-1), i / 4));
    for (let i = 0; i < n; i++) { const a = Y[Math.max(0, i - 1)], b = Y[Math.min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, yan = [d[2] / l, 0, -d[0] / l], q = Math.hypot(...yan) || 1; for (let j = 0; j < 4; j++) { const e = [[1, 1], [-1, 1], [-1, -1], [1, -1]][j]; P[(i * 4 + j) * 3] = Y[i][0] + (yan[0] / q) * 0.002 * e[0]; P[(i * 4 + j) * 3 + 1] = Y[i][1] + 0.0085 * e[1]; P[(i * 4 + j) * 3 + 2] = Y[i][2] + (yan[2] / q) * 0.002 * e[0]; } } g.attributes.position.needsUpdate = true; } };
}

// ---- kayakçı: takımın (kayak, bot, baton) kökünde durur; dönüşte kalça içe, gövde dışa; W'de çömelme (yumurta), S'de açık bacak ----
export function kayakciKur(takim) { // takim: { grup, kayaklar: [sol, sağ], batonlar: [sol, sağ] } (kipler/kayak.js)
  const S = geziSurucuKur(takim.grup, { kask: true }), d = { kalca: [0, 0, 0], egim: {}, ayak: [{}, {}], el: [{}, {}] }, asagi = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), lr = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t); let c01 = 0, f01 = 0, h01 = 0, y01 = 0, it01 = 0, t = 0, ezil = 0;
  return { gizle: S.gizle, poz(dt, { yatis = 0, comel = false, fren = false, havada = false, hiz = 0 } = {}) {
    const k = (a, b, h) => a + (b - a) * (1 - Math.exp(-h * dt)); t += dt; const it = comel && hiz < 5; c01 = k(c01, comel && !it ? 1 : 0, 5); f01 = k(f01, fren ? 1 : 0, 7); if (h01 > 0.6 && !havada) ezil = 0.16; h01 = k(h01, havada ? 1 : 0, 9); ezil = k(ezil, 0, 5); y01 = k(y01, yatis, 9); it01 = k(it01, it ? 1 : 0, 6);
    // kaval kemiği botun eğiminde kalır (dizin yeri ~0,545 m): kalça alçaldıkça geriye gider
    const tit = 0.008 * Math.sin(t * 17) * Math.min(1, hiz / 12) * (1 - h01), pus = it01 * (0.5 + 0.5 * Math.sin(t * 5.2)), bukul = Math.abs(y01) * 0.16, h = 0.83 - 0.19 * c01 - 0.1 * f01 - bukul + 0.02 * h01 - ezil + tit - 0.07 * pus, e = 0.6 + 0.62 * c01 - 0.14 * f01 + 0.3 * pus;
    const dy = h - 0.545, geri = 0.15 - Math.sqrt(Math.max(0.01, 0.44 * 0.44 - dy * dy)) * 0.92; d.kalca = [y01 * 0.34, h, geri]; d.egim = { pelvis: [e * 0.55, 0, y01 * 0.18], spine_01: [e * 0.3, 0, y01 * 0.4], spine_02: [e * 0.22, -y01 * 0.18, y01 * 0.3], neck_01: [-e * 0.45, 0, 0], head: [-e * 0.42, y01 * 0.5, y01 * 0.1] };
    for (const s of [1, -1]) { const i = s > 0 ? 0 : 1, K = takim.kayaklar[i], a = K.rotation.y, ca = Math.cos(a), sa = Math.sin(a), yer = (x, y, z) => [K.position.x + x * ca + z * sa, K.position.y + y, K.position.z - x * sa + z * ca]; d.ayak[i] = { yer: yer(0, 0.145, -0.035), uc: yer(0, 0.08, 0.12), diz: [s * (0.1 - 0.25 * f01) + y01 * 0.5, 0.15, 1] };
      const el = lr(lr([s * 0.37, 0.93, 0.36], [s * 0.1, 0.94 - 0.06 * c01, 0.5], c01), [s * 0.4, 0.98 - 0.32 * pus, 0.5 - 0.62 * pus], it01); el[1] += h - 0.83 + 0.19 * c01 + s * y01 * -0.22 + 0.14 * h01; el[0] += y01 * 0.3 + s * 0.12 * h01; const SS = lr(lr([-s * 0.1, 0.84, 0.52], [0, 0.24, 0.97], c01), [0, 0.86, 0.5 + 0.4 * pus], it01), FF = lr(lr([-s * 0.16, -0.35, 0.92], [-s * 0.3, -0.9, 0.25], c01), [-s * 0.1, -0.5, 0.85], it01);
      d.el[i] = { yer: el, F: FF, S: SS, dirsek: [s * 0.62, -0.75, -0.45] }; const B = takim.batonlar[i]; B.position.set(...el); B.quaternion.setFromUnitVectors(asagi, v.set(-SS[0], -SS[1], -SS[2]).normalize()); }
    return S.poz(dt, d);
  } };
}
