// Gezi araçlarında oyuncu: at, katır ve eşek binicisi ile kayakçı. Seçili GLB karakterin (glb-karakter.js) bir kopyasını verilen kökün
// altına koyar; kalça, ayaklar ve eller her kare verilen yerlere IK ile gider (iskelet-ik.js; elin kavraması motor-surucu.js'teki yöntemle).
//   geziSurucuKur(kok, { kask }) → { poz(dt, d), hazir(), gizle() }
//   d: { kalca: [x, y, z], egim: { kemik: [rx, ry, rz] }, ayak: [sol, sağ] { yer, uc, diz }, el: [sol, sağ] { yer, F, S, dirsek } }  (kökün eksenlerinde: +Z ileri, +X sol, +Y yukarı)
//     yer: bileğin/tutulan şeyin noktası · uc: ayak ucu · F: bilekten parmaklara · S: serçeden işarete · diz, dirsek: büküldüğü yön
//   biniciKur() → { poz(dt, binek, { hiz, don, gecis }), gizle() } · kayakciKur(takim) → { poz(dt, { yatis, comel, fren, havada, hiz }), gizle() }
//   Karakter 'cizim' seçiliyse ya da GLB yüklenemezse poz() false döner; çağıran eski çizim karakterini gösterir.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { glbKopya, gevsekEl, secimDurumu } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _h = new THREE.Vector3(), _k = new THREE.Vector3(), _F = new THREE.Vector3(), _S = new THREE.Vector3(), _P = new THREE.Vector3(), _ax = new THREE.Vector3();
const _q = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();

function kayakKaski() { // açık yüzlü kayak kaskı ve gözlüğü
  const G = [], C = [], N = [], c = new THREE.Color(), ekle = (g0, renk, f = null) => { const g = g0.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { G.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); c.set(f ? f(p.getX(i), p.getY(i), p.getZ(i)) : renk); C.push(c.r, c.g, c.b); } };
  const k = new THREE.SphereGeometry(1, 26, 18, 0, Math.PI * 2, 0, 1.72), p = k.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0.35 && y < 0.36) y = 0.36 + (y - 0.36) * 0.12; else if (y < -0.1) y = -0.1 + (y + 0.1) * 2.6; p.setXYZ(i, x * 0.128, y * 0.142 + 0.012, z * 0.15); } k.computeVertexNormals(); ekle(k, '', (x, y, z) => (Math.abs(x) < 0.022 ? '#f3f3f1' : y < -0.02 ? '#1b1d21' : '#c22d22'));
  const v = new THREE.CylinderGeometry(0.124, 0.12, 0.074, 20, 1, true, -1.02, 2.04); v.scale(1, 1, 1.12); v.translate(0, 0.014, 0.006); v.computeVertexNormals(); ekle(v, '#e08a2a', (x, y) => (Math.abs(y - 0.014) > 0.03 ? '#15171a' : '#d9822b')); const b = new THREE.TorusGeometry(0.129, 0.012, 5, 28); b.rotateX(Math.PI / 2); b.scale(1, 1.4, 1.14); b.translate(0, 0.016, 0); ekle(b, '#15171a');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.1, side: THREE.DoubleSide })); m.name = 'kayak_kask'; m.castShadow = true; return m;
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
      if (kask && B('head')) { const kk = kayakKaski(), bas = B('head'), mer = dunyaKonum(bas).add(new THREE.Vector3(0, 0.085, 0.028).applyQuaternion(_gq)), dm = new THREE.Matrix4().compose(mer, _gq.clone(), new THREE.Vector3(1, 1, 1)); bas.matrixWorld.clone().invert().multiply(dm).decompose(kk.position, kk.quaternion, kk.scale); bas.add(kk); }
      durum = 'hazir';
    } catch (e) { console.warn('[gezi sürücüsü] GLB yüklenemedi:', e?.message ?? e); durum = 'hata'; }
  }
  const yon = (a, v) => v.set(a[0], a[1], a[2]).applyQuaternion(_gq).normalize();
  function poz(dt, d) {
    const istenen = secimDurumu.kod; if (istenen === 'cizim') { if (model) model.visible = false; return false; }
    if (kod !== istenen && durum !== 'yukleniyor') { if (model) { kok.remove(model); model = null; } kollar.length = 0; bacaklar.length = 0; durum = 'bos'; } if (durum === 'bos') yukle(istenen); if (durum !== 'hazir' || !model) return false;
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
  const kok = new THREE.Group(); kok.name = 'binici_kok'; const S = geziSurucuKur(kok), d = { kalca: [0, 0, 0], egim: {}, ayak: [{}, {}], el: [{}, {}] }; let g01 = 0, t01 = 0, fz = 0, bak = 0;
  // binek: binekOlustur() sonucu; gecis 0..1: yandan binip seleye oturma
  return { kok, gizle() { S.gizle(); kok.removeFromParent(); }, poz(dt, binek, { hiz = 0, don = 0, gecis = 1 } = {}) {
    const K = binek.kemikler(); if (!K) return false; const o = binek.olcek, at = binek.tur === 'at', u = gecis * gecis * (3 - 2 * gecis); if (kok.parent !== K.govde) K.govde.add(kok); kok.scale.setScalar(1 / o); kok.position.set(((1 - u) * 0.85) / o, -1.15 + ((1 - u) * -0.45 + Math.sin(u * Math.PI) * 0.22) / o, 0);
    const v = Math.abs(hiz) / o, y = 1 - Math.exp(-6 * dt); g01 += ((v > 7.6 ? 1 : 0) - g01) * y; t01 += ((v > 3.2 && v <= 7.6 ? 1 : 0) - t01) * y; bak += (don - bak) * y; fz += dt; const f = binek.faz() * Math.PI * 2, kalk = 0.045 * t01 * (0.5 + 0.5 * Math.sin(f)) + g01 * (0.055 + 0.02 * Math.sin(f + 1)), e = 0.05 + 0.1 * t01 + 0.42 * g01, nef = 0.012 * Math.sin(fz * 1.6);
    d.kalca = [0, 1.595 * o + 0.088 + kalk + (at ? 0 : 0.03), (-0.06 + 0.05 * g01) * o]; d.egim = { pelvis: [e * 0.5 - 0.02, 0, 0], spine_01: [e * 0.35, 0, 0], spine_02: [e * 0.25 + nef, bak * 0.12, 0], neck_01: [-e * 0.55, bak * 0.2, 0], head: [-e * 0.4, bak * 0.28, 0] };
    for (const s of [1, -1]) { const i = s > 0 ? 0 : 1; d.el[i] = { yer: [s * (0.075 + 0.02 * g01) - bak * 0.05, (1.66 + 0.02 * g01) * o + (at ? 0.02 : 0.1), (0.27 + 0.1 * g01 + 0.02 * Math.sin(f + 0.6) * (g01 + t01 * 0.5)) * o + (at ? 0.02 : 0.08)], F: [-s * 0.28, -0.12, 1], S: [-s * 0.34, 1, 0.12], dirsek: [s * 0.55, -0.9, -0.55] };
      d.ayak[i] = at ? { yer: [s * 0.318, 0.905, 0.0], uc: [s * 0.345, 0.858, 0.145], diz: [s * 0.62, 0.35, 1] } : { yer: [s * (0.33 * o + 0.035), 1.595 * o - 0.66, 0.05], uc: [s * (0.33 * o + 0.06), 1.595 * o - 0.735, 0.17], diz: [s * 0.55, 0.35, 1] }; }
    return S.poz(dt, d);
  } };
}

// ---- kayakçı: takımın (kayak, bot, baton) kökünde durur; dönüşte kalça içe, gövde dışa; W'de çömelme (yumurta), S'de açık bacak ----
export function kayakciKur(takim) { // takim: { grup, kayaklar: [sol, sağ], batonlar: [sol, sağ] } (kipler/kayak.js)
  const S = geziSurucuKur(takim.grup, { kask: true }), d = { kalca: [0, 0, 0], egim: {}, ayak: [{}, {}], el: [{}, {}] }, asagi = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), lr = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t); let c01 = 0, f01 = 0, h01 = 0, y01 = 0, it01 = 0, t = 0, ezil = 0;
  return { gizle: S.gizle, poz(dt, { yatis = 0, comel = false, fren = false, havada = false, hiz = 0 } = {}) {
    const k = (a, b, h) => a + (b - a) * (1 - Math.exp(-h * dt)); t += dt; const it = comel && hiz < 5; c01 = k(c01, comel && !it ? 1 : 0, 5); f01 = k(f01, fren ? 1 : 0, 7); if (h01 > 0.6 && !havada) ezil = 0.16; h01 = k(h01, havada ? 1 : 0, 9); ezil = k(ezil, 0, 5); y01 = k(y01, yatis, 9); it01 = k(it01, it ? 1 : 0, 6);
    const tit = 0.008 * Math.sin(t * 17) * Math.min(1, hiz / 12) * (1 - h01), pus = it01 * (0.5 + 0.5 * Math.sin(t * 5.2)), bukul = Math.abs(y01) * 0.16, h = 0.83 - 0.19 * c01 - 0.1 * f01 - bukul + 0.02 * h01 - ezil + tit - 0.07 * pus, e = 0.42 + 0.62 * c01 - 0.1 * f01 + 0.35 * pus;
    d.kalca = [y01 * 0.34, h, -0.1 - 0.13 * c01 - 0.05 * f01]; d.egim = { pelvis: [e * 0.55, 0, y01 * 0.18], spine_01: [e * 0.3, 0, y01 * 0.4], spine_02: [e * 0.22, -y01 * 0.18, y01 * 0.3], neck_01: [-e * 0.45, 0, 0], head: [-e * 0.42, y01 * 0.5, y01 * 0.1] };
    for (const s of [1, -1]) { const i = s > 0 ? 0 : 1, K = takim.kayaklar[i], a = K.rotation.y, ca = Math.cos(a), sa = Math.sin(a), yer = (x, y, z) => [K.position.x + x * ca + z * sa, K.position.y + y, K.position.z - x * sa + z * ca]; d.ayak[i] = { yer: yer(0, 0.145, -0.035), uc: yer(0, 0.08, 0.12), diz: [s * (0.1 - 0.25 * f01) + y01 * 0.5, 0.15, 1] };
      const el = lr(lr([s * 0.37, 0.93, 0.36], [s * 0.1, 0.94 - 0.06 * c01, 0.5], c01), [s * 0.4, 0.98 - 0.32 * pus, 0.5 - 0.62 * pus], it01); el[1] += h - 0.83 + 0.19 * c01 + s * y01 * -0.22 + 0.14 * h01; el[0] += y01 * 0.3 + s * 0.12 * h01; const SS = lr(lr([-s * 0.1, 0.84, 0.52], [0, 0.24, 0.97], c01), [0, 0.86, 0.5 + 0.4 * pus], it01), FF = lr(lr([-s * 0.16, -0.35, 0.92], [-s * 0.3, -0.9, 0.25], c01), [-s * 0.1, -0.5, 0.85], it01);
      d.el[i] = { yer: el, F: FF, S: SS, dirsek: [s * 0.62, -0.75, -0.45] }; const B = takim.batonlar[i]; B.position.set(...el); B.quaternion.setFromUnitVectors(asagi, v.set(-SS[0], -SS[1], -SS[2]).normalize()); }
    return S.poz(dt, d);
  } };
}
