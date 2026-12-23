// Eski ev videosunun sayfası (tarayıcıda çalışır; eski-ev-cek.mjs açar): sahne, ana karakterin duruşları, kameralar, görüntü işleme.
//   window.__kare(cekim, t, en, boy) → o andaki kare (jpeg). Aynı t hep aynı kareyi verir.
import * as THREE from 'three';
import { EffectComposer } from '/lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/lib/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from '/lib/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from '/lib/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from '/lib/jsm/postprocessing/BokehPass.js';
import { OutputPass } from '/lib/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '/lib/jsm/postprocessing/ShaderPass.js';
import { eskiEvKur, ODA, gur, fbm, piksel, std, ara as gec, karis, carp } from '/eski-ev.js';
import { eskiEvDisKur } from '/eski-ev-dis.js';
import { glbKopya } from '/glb-karakter.js';
import { dunyaKonum, dunyadaDondur, ikiKemikIK } from '/iskelet-ik.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), kar = (a, b, t) => a + (b - a) * t, sat = (x) => Math.max(0, Math.min(1, x)), yum = (t) => { t = sat(t); return t * t * (3 - 2 * t); };
const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; document.body.appendChild(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#05060a'); const kam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 30);
const ev = await eskiEvKur(); s.add(ev.grup);

// ---- adam ----
const K = await glbKopya('ana', { mobil: false, golge: true }), B = K.kemik, adam = new THREE.Group(); adam.add(K.model); s.add(adam);
const eksenQ = (e, o) => { const E = e.clone().normalize(), O = o.clone().addScaledVector(E, -o.dot(E)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(E, O, E.clone().cross(O))); };
const dq = (b) => b.getWorldQuaternion(Q()), yer = (b) => dunyaKonum(b, V());
adam.updateMatrixWorld(true);
const R = {}; { // dinlenme duruşunda kemik eksenleri: uzun eksen + ön yüz (diz kapağı, ayak sırtı, başparmak yanı)
  const tut = (b, e, o) => { R[b] = eksenQ(e, o).invert().multiply(dq(B[b])); };
  for (const y of ['l', 'r']) { const f = (a, b) => yer(B[b + '_' + y]).sub(yer(B[a + '_' + y])); tut('thigh_' + y, f('thigh', 'calf'), V(0, 0, 1)); tut('calf_' + y, f('calf', 'foot'), V(0, 0, 1)); tut('foot_' + y, f('foot', 'ball'), V(0, 1, 0)); tut('hand_' + y, f('hand', 'middle_01'), yer(B['index_01_' + y]).sub(yer(B['pinky_01_' + y]))); }
}
const yonVer = (ad, e, o) => { const b = B[ad], w = eksenQ(e, o).multiply(R[ad]); b.quaternion.copy(dq(b.parent).invert().multiply(w)); b.updateMatrixWorld(true); };
// evde mindere ayakkabıyla oturulmaz: otururken bot paçadan kesilir (hem üçgen listesinden hem piksel piksel), yerine örgü çorap gelir (corapGiy)
const PACA = 0.17, KESIK = []; { let taban = 9; const v = V(), L = []; K.model.traverse((o) => { if (!o.isSkinnedMesh) return; const n = o.geometry.attributes.position.count, d = new Float32Array(n); for (let i = 0; i < n; i++) { d[i] = o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y; taban = Math.min(taban, d[i]); } L.push([o, d]); });
  for (const [o, d] of L) { for (let i = 0; i < d.length; i++) d[i] -= taban; o.geometry.setAttribute('corap', new THREE.BufferAttribute(d, 1)); const I = o.geometry.index.array, K2 = []; for (let i = 0; i < I.length; i += 3) if (Math.max(d[I[i]], d[I[i + 1]], d[I[i + 2]]) > PACA) K2.push(I[i], I[i + 1], I[i + 2]); KESIK.push([o, o.geometry.index, new THREE.BufferAttribute(new Uint32Array(K2), 1)]); } KESIK.taban = taban; }
const botSec = (kes) => { for (const [o, tam, kesik] of KESIK) o.geometry.setIndex(kes ? kesik : tam); };
const KARLI = { value: 0 }; // omuzda, saçta biriken kar
const CORAP = { value: 1 }; // 0: ayakkabılı (kapıdan girerken)
for (const m of K.malzemeler) { const eski = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { eski?.call(m, sh, rr); sh.uniforms.uCorap = CORAP; sh.uniforms.uKarli = KARLI; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float corap;varying float vCorap;varying vec3 vCP;varying float vKY;').replace('#include <project_vertex>', '#include <project_vertex>\nvKY=(modelMatrix*vec4(transformed,1.)).y;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCorap=corap;vCP=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCorap;varying vec3 vCP;varying float vKY;uniform float uCorap,uKarli;float kh(vec3 p){p=fract(p*vec3(443.9,397.3,491.2));p+=dot(p,p.yzx+19.2);return fract((p.x+p.y)*p.z);}float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float ny=inverseTransformDirection(normal,viewMatrix).y;float kk=kn(vCP*38.)*.55+kn(vCP*110.)*.45;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.93),smoothstep(.42,.72,ny*.95+(kk-.5)*.75)*uKarli*smoothstep(.95,1.2,vKY));}').replace('#include <color_fragment>', `#include <color_fragment>\nif(uCorap>.5&&vCorap<${PACA.toFixed(3)})discard;`); }; m.customProgramCacheKey = () => 'eski-ev-corap-5'; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; m.needsUpdate = true; }
const ilk = new Map(Object.values(B).map((b) => [b, [b.quaternion.clone(), b.position.clone()]])), mk0 = K.model.position.clone(), kayit = () => new Map(Object.values(B).map((b) => [b, [b.quaternion.clone(), b.position.clone()]])), geri = (M) => { for (const [b, [q, p]] of M) { b.quaternion.copy(q); b.position.copy(p); } };
const bekle = K.klipler.find((c) => c.name === 'bekle'), yuruK = K.klipler.find((c) => c.name === 'yuru');
const klipUygula = (c, t, sadece) => { t = ((t % c.duration) + c.duration) % c.duration; for (const iz of c.tracks) { const [ad, oz] = iz.name.split('.'), b = B[ad]; if (!b || (sadece && !sadece.test(ad))) continue; iz._ara ??= iz.createInterpolant(); const v = iz._ara.evaluate(t); if (oz === 'quaternion') b.quaternion.fromArray(v).normalize(); else if (oz === 'position') b.position.fromArray(v); } };

// bağdaş: kalça minderde, dizler yana açık, baldırlar önde çapraz; sağ elde bardak, sol el dizde
const AY = window.__ayar = { kalcaY: 0.095, one: 0.12, diz: 0.12, elR: [0.1, 0.17, 0.02], elL: [0.0, 0.1, -0.05] };
let oturus = null, elF = V(0, 0, 1), elP = V(1, 0, 0);
function oturt() {
  geri(ilk); K.model.position.copy(mk0); adam.rotation.set(0, 0, 0); adam.position.set(0, 0, 0); klipUygula(bekle, 0, /^(spine|clavicle|upperarm|lowerarm|hand|neck|head|index|middle|ring|pinky|thumb)/); adam.updateMatrixWorld(true);
  const p = yer(B.pelvis), h = yer(B.thigh_l).add(yer(B.thigh_r)).multiplyScalar(0.5); K.model.position.x -= p.x; K.model.position.z -= p.z; K.model.position.y += ODA.minderUst - 0.02 + AY.kalcaY - h.y; adam.position.set(ODA.adam[0], 0, ODA.adam[1]); adam.rotation.y = 0.12; adam.updateMatrixWorld(true);
  const D = (x, y, z) => V(x, y, z).applyQuaternion(adam.quaternion), dn = (b, x, y, z, a) => { dunyadaDondur(B[b], Q().setFromAxisAngle(D(x, y, z), a)); adam.updateMatrixWorld(true); };
  dn('pelvis', 1, 0, 0, -0.1); dn('spine_01', 1, 0, 0, AY.one); dn('spine_02', 1, 0, 0, AY.one); dn('spine_03', 1, 0, 0, AY.one * 0.7); dn('spine_02', 0, 1, 0, 0.1);
  const kb = adam.position.clone().setY(ODA.minderUst);
  for (const y of ['l', 'r']) {
    const H = yer(B['thigh_' + y]), sx = Math.sign(H.clone().sub(adam.position).applyQuaternion(adam.quaternion.clone().invert()).x), l1 = H.distanceTo(yer(B['calf_' + y])), l2 = yer(B['calf_' + y]).distanceTo(yer(B['foot_' + y]));
    const A = kb.clone().add(D(-sx * 0.13, y === 'l' ? 0.05 : 0.055, y === 'l' ? 0.38 : 0.25)), d = A.clone().sub(H), u = Math.min(d.length(), l1 + l2 - 0.001); d.normalize();
    const c = (l1 * l1 + u * u - l2 * l2) / (2 * l1 * u), k = D(sx, AY.diz, 0.28); k.addScaledVector(d, -k.dot(d)).normalize(); const diz = H.clone().addScaledVector(d, l1 * c).addScaledVector(k, l1 * Math.sqrt(1 - c * c));
    const e1 = diz.clone().sub(H).normalize(), e2 = A.clone().sub(diz).normalize(), on1 = e2.clone().addScaledVector(e1, -e2.dot(e1)).negate(), on2 = e1.clone().addScaledVector(e2, -e1.dot(e2));
    yonVer('thigh_' + y, e1, on1); yonVer('calf_' + y, e2, on2); yonVer('foot_' + y, e2.clone().multiplyScalar(0.75).add(D(0, -0.12, 0.35)), on2.clone().add(D(0, 0.3, 0.2)));
    // kol
    const o = y === 'r' ? AY.elR : AY.elL, el = yer(B['calf_' + y]).add(D(-sx * o[0], o[1], o[2])); ikiKemikIK(B['upperarm_' + y], B['lowerarm_' + y], B['hand_' + y], el, D(sx * 0.7, -0.6, -0.45)); adam.updateMatrixWorld(true);
    if (y === 'r') { elF = D(-sx * 0.62, 0.02, 0.78).normalize(); yonVer('hand_r', elF, D(-sx * 0.12, 1, 0.12)); elP = D(-sx, 0, -0.75).normalize(); elP.addScaledVector(elF, -elP.dot(elF)).normalize(); } else yonVer('hand_l', D(-sx * 0.1, -0.42, 0.9), D(-sx, 0.1, 0));
  }
  corapGiy(); kavra(); oturus = kayit(); oturus.mp = K.model.position.clone(); oturus.ap = adam.position.clone();
}
// ---- örgü yün çorap: ayak biçimi yumuşak birleşen boğumlardan, yüzeyi eksenden dışa atılan ışınlarla bulunur; ayakta kurulur, oturuşta ayak ve baldır kemiğiyle taşınır ----
const corapM = (() => { const N = 66, S2 = 120, G = 1056, Y2 = 1440, renk = (i, j) => { const v = j / S2, u = i / N; let c = [148, 137, 119]; const z = Math.abs(((i % 11) + 11) % 11 - 5); if (j >= 17 && j < 30) { const k = j - 17; c = k === 0 || k === 12 ? [92, 40, 38] : k > 2 && k < 10 && Math.abs(k - 3 - z) < 2 ? [92, 40, 38] : k > 1 && k < 11 && (z === 0 && k > 7 || z === 5 && k < 5) ? [70, 74, 84] : [160, 149, 130]; } if (v > 0.87 || (v > 0.34 && v < 0.55 && Math.abs(u - 0.5) < 0.17 * Math.sin((Math.PI * (v - 0.34)) / 0.21))) c = [131, 119, 101]; return c; };
  const orgu = (u, v) => { const X = u * N, Y = (1 - v) * S2, a = X - Math.floor(X), d = Math.abs(a - 0.5) * 2, yy = Y + d * 0.55, b = yy - Math.floor(yy), ip = Math.sin(Math.PI * Math.min(1, Math.max(0, d * 1.05))) * 0.55 + 0.45 * Math.sin(Math.PI * b), rib = Y < 15 ? (Math.floor(X / 2) % 2 ? 1 : 0.45) : 1; return [Math.floor(X), Math.floor(yy), ip * rib]; };
  const map = piksel(G, Y2, (u, v) => { const [i, j, h] = orgu(u, v), n = fbm(u * 40, v * 60, 3), t = gur(u * 700, v * 260); return carp(renk(i, j), (0.52 + 0.55 * h) * (0.8 + n * 0.3 + (t - 0.5) * 0.2)); }), bump = piksel(G, Y2, (u, v) => { const h = orgu(u, v)[2] * 215 + gur(u * 600, v * 300) * 40; return [h, h, h]; }); bump.colorSpace = THREE.NoColorSpace; return std({ map, bumpMap: bump, bumpScale: 1.6, roughness: 1, side: THREE.DoubleSide }); })();
const CRP = {}; let ayakOlcu = '';
geri(ilk); K.model.position.copy(mk0); adam.position.set(0, 0, 0); adam.rotation.set(0, 0, 0); adam.updateMatrixWorld(true);
for (const y of ['l', 'r']) {
  const fa = yer(B['foot_' + y]), F = yer(B['ball_' + y]).sub(fa).setY(0).normalize(), S2 = V(0, 1, 0).cross(F), ic = y === 'l' ? -1 : 1, A = fa.clone().setY(KESIK.taban), P = V(); let u0 = 9, u1 = -9, en = 0; const kes = []; // kes: paça yüksekliğindeki kesit
  for (const [o] of KESIK) { const d = o.geometry.attributes.corap; for (let i = 0; i < d.count; i++) { if (d.getX(i) > PACA + 0.02) continue; o.getVertexPosition(i, P).applyMatrix4(o.matrixWorld).sub(A); if (Math.sign(P.x + A.x) !== Math.sign(A.x)) continue; const u = P.dot(F), v = P.dot(S2) * ic; if (d.getX(i) < 0.1) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); en = Math.max(en, Math.abs(v)); } if (Math.abs(d.getX(i) - PACA) < 0.012) kes.push([u, v]); } }
  const pu = kes.reduce((t, k) => t + k[0], 0) / kes.length, pv = kes.reduce((t, k) => t + k[1], 0) / kes.length, pr = Math.min(...kes.map((k) => Math.hypot(k[0] - pu, k[1] - pv))), pR = Math.max(...kes.map((k) => Math.hypot(k[0] - pu, k[1] - pv))); ayakOlcu += `${y}: topuk ${(u0 * 1000).toFixed(0)} uç ${(u1 * 1000).toFixed(0)} yarı en ${(en * 1000).toFixed(0)} paça (${(pu * 1000).toFixed(0)}, ${(pv * 1000).toFixed(0)}) yarıçap ${(pr * 1000).toFixed(0)}–${(pR * 1000).toFixed(0)} mm, bilek ${((fa.y - KESIK.taban) * 1000).toFixed(0)}; `;
  u0 += 0.014; u1 -= 0.022; const L = u1 - u0, rs = Math.min(0.04, pr * 0.78), ku = (q) => u0 + q * L; // [u, iç yan, y, yarıçap] uçlu boğumlar
  const BG = [[[u0 + 0.041, 0, 0.044, 0.037], [u0 + 0.046, 0, 0.066, 0.037]], [[u0 + 0.05, 0, 0.043, 0.037], [ku(0.62), 0.002, 0.039, 0.034]], [[ku(0.71), 0.017, 0.034, 0.028], [ku(0.65), -0.019, 0.031, 0.026]], [[ku(0.71), 0.017, 0.034, 0.028], [u1 - 0.023, 0.013, 0.031, 0.022]], [[ku(0.65), -0.019, 0.031, 0.026], [u1 - 0.044, -0.018, 0.027, 0.02]], [[u1 - 0.023, 0.013, 0.031, 0.022], [u1 - 0.044, -0.018, 0.027, 0.02]], [[0.002, 0, 0.092, 0.042], [ku(0.66), 0.005, 0.048, 0.031]], [[-0.004, 0, 0.084, 0.043], [pu, pv, PACA + 0.05, rs]]];
  const sdf = (a, b, c) => { let d = 9; for (const [p, q] of BG) { const x = q[0] - p[0], y2 = q[1] - p[1], z = q[2] - p[2], t = sat(((a - p[0]) * x + (b - p[1]) * y2 + (c - p[2]) * z) / (x * x + y2 * y2 + z * z)), e = Math.hypot(a - p[0] - x * t, b - p[1] - y2 * t, c - p[2] - z * t) - kar(p[3], q[3], t), h = Math.max(0.02 - Math.abs(d - e), 0) / 0.02; d = Math.min(d, e) - h * h * 0.005; } return d; };
  const N = 56, H = [], sk = [0, 0.06, 0.07]; // halkalar: [merkez, eksen1 (θ=0: ön/üst), öne açı, uzunluk konumu]
  for (let i = 0; i <= 26; i++) { const q = i / 26; H.push([[kar(pu, 0, q), kar(pv, 0, q), kar(PACA + 0.045, 0.072, q)], 0, Math.PI / 2, 0.36 * q]); } for (let i = 1; i <= 24; i++) H.push([[0, 0, 0.072], (i / 24) * Math.PI / 2, Math.PI / 2, 0.36 + 0.19 * (i / 24)]); for (let i = 1; i <= 36; i++) { const q = i / 36; H.push([[(u1 - 0.036) * q, -0.003 * q, kar(0.072, 0.03, Math.pow(q, 0.75))], Math.PI / 2, Math.PI / 2, 0.55 + 0.35 * q]); } for (let i = 1; i <= 14; i++) H.push([[u1 - 0.036, -0.003, 0.03], Math.PI / 2, (Math.PI / 2) * (1 - i / 14), 0.9 + 0.1 * (i / 14)]);
  const PZ = [], UV2 = [], I = []; H.forEach(([c, f, al, v], j) => { for (let i = 0; i <= N; i++) { const th = (i / N) * Math.PI * 2, C1 = Math.cos(th) * Math.sin(al), s1 = Math.sin(th) * Math.sin(al), dx = Math.cos(f) * C1 + (al < 1.57 ? Math.cos(al) : 0), dy = Math.sin(f) * C1, dv = s1; let t = 0.004; for (let k = 0; k < 60; k++) { const d = sdf(c[0] + dx * t, c[1] + dv * t, c[2] + dy * t); if (d > -0.00015) break; t += Math.max(0.0003, -d * 0.85); }
      const yk = c[2] + dy * t, kiv = Math.exp(-(((v - 0.33) / 0.16) ** 2)); t += 0.0022 + (gur(i * 0.21, v * 26) - 0.5) * 0.002 + kiv * 0.0032 * Math.sin(v * 118 + Math.sin(th * 2) * 1.3) * (0.6 + 0.4 * Math.cos(th)); PZ.push(c[0] + dx * t, c[1] + dv * t, c[2] + dy * t); UV2.push(i / N, 1 - v); if (i < N && j < H.length - 1) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PZ, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV2, 2)); g.setIndex(I); const mesh = new THREE.Mesh(g, corapM); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; s.add(mesh);
  CRP[y] = { mesh, N, dik: PZ.slice(), A, F, S: S2.clone().multiplyScalar(ic), fi: B['foot_' + y].matrixWorld.clone().invert(), ci: B['calf_' + y].matrixWorld.clone().invert() };
}
window.__ayakOlcu = ayakOlcu;
function corapGiy() { // oturuş kurulunca bir kez
  let bilgi = ''; for (const y of ['l', 'r']) { const c = CRP[y], Mf = B['foot_' + y].matrixWorld.clone().multiply(c.fi), Mc = B['calf_' + y].matrixWorld.clone().multiply(c.ci), P = c.mesh.geometry.attributes.position, a = V(), b = V(), w = [], n = c.dik.length / 3; let alt = 9;
    for (let i = 0; i < n; i++) { const [u, v, h] = [c.dik[i * 3], c.dik[i * 3 + 1], c.dik[i * 3 + 2]]; a.copy(c.A).addScaledVector(c.F, u).addScaledVector(c.S, v); a.y += h; b.copy(a).applyMatrix4(Mc); a.applyMatrix4(Mf); w[i] = yum((h - 0.07) / 0.075); a.lerp(b, w[i]); P.setXYZ(i, a.x, a.y, a.z); alt = Math.min(alt, a.y); }
    const in2 = Math.max(0, alt - (ODA.minderUst - 0.012)); for (let i = 0; i < n; i++) { const y2 = P.getY(i) - in2 * (1 - w[i]); P.setY(i, y2 < ODA.minderUst - 0.004 ? ODA.minderUst - 0.004 + (y2 - ODA.minderUst + 0.004) * 0.35 : y2); } P.needsUpdate = true; const g = c.mesh.geometry; g.computeVertexNormals(); const N = g.attributes.normal, k = c.N + 1; for (let j = 0; j < n / k; j++) { const p = j * k, q = p + c.N; a.fromBufferAttribute(N, p).add(b.fromBufferAttribute(N, q)).normalize(); N.setXYZ(p, a.x, a.y, a.z); N.setXYZ(q, a.x, a.y, a.z); } bilgi += `${y} en alt ${(alt * 1000).toFixed(0)}, indirildi ${(in2 * 1000).toFixed(0)} mm; `; } window.__ayakOlcu = ayakOlcu + bilgi;
}
// ---- bardağı kavrama: parmaklar boğum boğum kapanır, bardağın yüzeyine değince durur; taşma gerçek deri köşelerinden ölçülüp giderilir ----
const BP = [[0, 0.0205], [0.006, 0.0225], [0.02, 0.0215], [0.04, 0.0172], [0.055, 0.0182], [0.078, 0.0238], [0.0905, 0.0258]]; // ince belli bardağın dış yarıçapı (eski-ev.js)
const bR = (y) => { if (y < 0 || y > 0.0905) return -1; let i = 0; while (i < BP.length - 2 && BP[i + 1][0] < y) i++; return kar(BP[i][1], BP[i + 1][1], (y - BP[i][0]) / (BP[i + 1][0] - BP[i][0])); };
const PARMAK = ['index', 'middle', 'ring', 'pinky'], GRUP = [...PARMAK, 'thumb', 'avuc'], UCYON = {}; let elKose = null, bardakYerel = null;
geri(ilk); adam.rotation.set(0, 0, 0); adam.updateMatrixWorld(true); for (const p of [...PARMAK, 'thumb']) UCYON[p] = yer(B[p + '_03_r']).sub(yer(B[p + '_02_r'])).normalize().applyQuaternion(dq(B[p + '_03_r']).invert()); // uç boğumun doğrultusu (yerel)
function elKoseleri() { // sağ elin köşeleri, en ağır bağlı olduğu parmağa göre
  const L = []; K.model.traverse((o) => { if (!o.isSkinnedMesh) return; const { skinIndex: si, skinWeight: sw } = o.geometry.attributes, ad = o.skeleton.bones.map((b) => (b.name === 'hand_r' || /^(index|middle|ring|pinky)_01_r$/.test(b.name) ? 5 : /_0[123]_r$/.test(b.name) ? GRUP.indexOf(b.name.split('_')[0]) : -1)); for (let i = 0; i < si.count; i++) { let en = 0, n = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > en) { en = sw.getComponent(i, k); n = ad[si.getComponent(i, k)]; } if (n >= 0) L.push([o, i, n]); } }); return L;
}
function tasma(c) { const enc = GRUP.map(() => -1), v = V(); for (const [o, i, n] of elKose) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const q = bR(v.y - c.y); if (q < 0) continue; enc[n] = Math.max(enc[n], q - Math.hypot(v.x - c.x, v.z - c.z)); } return enc; } // artı: bardağın içinde (m)
function kavra() {
  elKose ??= elKoseleri(); const F = elF, P = elP, a = F.clone().cross(P).normalize(), orta = PARMAK.reduce((s2, p) => s2.add(yer(B[p + '_01_r'])), V()).multiplyScalar(0.25), c = orta.clone().addScaledVector(F, AY.bf ?? 0.012).addScaledVector(P, 0.034); c.y = yer(B.index_01_r).y - 0.047;
  const rf = { index: 0.0095, middle: 0.0095, ring: 0.009, pinky: 0.0085, thumb: 0.011 }, dn = (b, x, q) => dunyadaDondur(b, Q().setFromAxisAngle(x, q)), SIN = [82, 98, 62], RAHAT = [58, 72, 38], D = Math.PI / 180, uc = (p) => yer(B[p + '_03_r']).add(UCYON[p].clone().applyQuaternion(dq(B[p + '_03_r'])).multiplyScalar(0.021));
  const degiyor = (p0, p1, r0) => { for (const k of [0.3, 0.5, 0.7, 0.85, 1]) { const x = kar(p0.x, p1.x, k), y = kar(p0.y, p1.y, k), z = kar(p0.z, p1.z, k), q = bR(y - c.y); if (q >= 0 && Math.hypot(x - c.x, z - c.z) < q + r0) return true; } return false; };
  let son = null; for (let tur = 0; tur < 9; tur++) {
    for (const [b, [q]] of ilk) if (/^(index|middle|ring|pinky|thumb)_0[123]_r$/.test(b.name)) b.quaternion.copy(q); B.hand_r.updateMatrixWorld(true);
    for (const p of PARMAK) for (let k = 0; k < 3; k++) { const b = B[`${p}_0${k + 1}_r`], uca = () => (k < 2 ? yer(B[`${p}_0${k + 2}_r`]) : uc(p)); let q = 0, dokun = degiyor(yer(b), uca(), rf[p]); for (; dokun && q > -26; q -= 2) { dn(b, a, -2 * D); dokun = degiyor(yer(b), uca(), rf[p]); } if (q < 0) continue; for (; q < SIN[k]; q += 2) { dn(b, a, 2 * D); if (degiyor(yer(b), uca(), rf[p])) { dn(b, a, -2 * D); break; } if (q >= RAHAT[k] && (yer(b).y - c.y < 0 || k === 2)) break; } }
    // başparmak: bardağın öbür yanından dolanır, işaret parmağının üstünde durur
    const yan = F.clone().multiplyScalar(-0.86).addScaledVector(P, 0.5).normalize(), on = F.clone().multiplyScalar(-0.3).addScaledVector(P, 0.95).normalize(), hy = AY.basY ?? 0.066, h0 = V(c.x, c.y + hy - 0.006, c.z).addScaledVector(yan, bR(hy - 0.006) + rf.thumb), h1 = V(c.x, c.y + hy + 0.003, c.z).addScaledVector(on, bR(hy) + rf.thumb);
    ikiKemikIK(B.thumb_01_r, B.thumb_02_r, B.thumb_03_r, h0, F.clone().multiplyScalar(-1).addScaledVector(V(0, 1, 0), 0.35)); { const b = B.thumb_03_r, s0 = UCYON.thumb.clone().applyQuaternion(dq(b)), s1 = h1.sub(yer(b)).normalize(); dunyadaDondur(b, Q().setFromUnitVectors(s0, s1)); } adam.updateMatrixWorld(true);
    son = tasma(c); GRUP.forEach((g2, i) => { if (i < 5 && son[i] > -0.5) rf[g2] = Math.min(0.0165, Math.max(0.004, rf[g2] + (son[i] + 0.0004) * (son[i] > 0 ? 0.9 : 0.4))); }); if (son[5] > 0.0002) c.addScaledVector(P, son[5]); else if (GRUP.every((g2, i) => son[i] < 0.0006) && tur > 3) break;
  }
  bardakYerel = new THREE.Matrix4().copy(B.hand_r.matrixWorld).invert().multiply(new THREE.Matrix4().makeTranslation(c)); window.__kavrama = GRUP.map((g2, i) => g2 + ' ' + (son[i] * 1000).toFixed(1)).join(', ') + ' mm (artı: içeride)';
}
function oturKare(t, { bak = [ODA.soba[0] - 0.22, 0.36, ODA.soba[1] + 0.5], egik = 0 } = {}) {
  if (!oturus) oturt(); geri(oturus); K.model.position.copy(oturus.mp); adam.position.copy(oturus.ap); adam.rotation.set(0, 0.12, 0); adam.updateMatrixWorld(true);
  const nefes = Math.sin((t * Math.PI * 2) / 4.1), X = V(1, 0, 0).applyQuaternion(adam.quaternion), Y = V(0, 1, 0), dn = (b, e, a) => { dunyadaDondur(B[b], Q().setFromAxisAngle(e, a)); adam.updateMatrixWorld(true); };
  dn('spine_02', X, nefes * 0.009 + egik * 0.09); dn('spine_03', X, -nefes * 0.005 + egik * 0.07); dn('clavicle_l', X, nefes * 0.01); dn('clavicle_r', X, nefes * 0.01);
  const h = yer(B.head), b = V(...bak), dx = b.x - h.x, dz = b.z - h.z, yaw = kar(Math.max(-0.8, Math.min(0.8, Math.atan2(dx, dz) - 0.22)), 0.1, egik) + (gur(t * 0.35, 2) - 0.5) * 0.07, egim = kar(Math.min(0.2, Math.atan2(h.y - b.y, Math.hypot(dx, dz)) * 0.3), 0.55, egik) + (gur(t * 0.3, 8) - 0.5) * 0.05;
  dn('neck_01', Y, yaw * 0.4); dn('head', Y, yaw * 0.6); const yan = V(Math.cos(yaw), 0, -Math.sin(yaw)); dn('neck_01', yan, egim * 0.4); dn('head', yan, egim * 0.6);
  new THREE.Matrix4().multiplyMatrices(B.hand_r.matrixWorld, bardakYerel).decompose(ev.elBardak.position, ev.elBardak.quaternion, ev.elBardak.scale); ev.elBardak.scale.setScalar(1); ev.elBardak.visible = true;
}
function yuruKare(z, t) { geri(ilk); K.model.position.copy(mk0); klipUygula(yuruK, t); for (const [b, [q]] of ilk) if (/^(index|middle|ring|pinky|thumb)_0/.test(b.name)) b.quaternion.slerp(q, 0.6); adam.position.set(ODA.kapi.x + 0.03, 0.012, z); adam.rotation.set(0, Math.PI, 0); adam.updateMatrixWorld(true); const X = V(1, 0, 0); dunyadaDondur(B.neck_01, Q().setFromAxisAngle(X, -0.12)); dunyadaDondur(B.head, Q().setFromAxisAngle(X, -0.1)); adam.updateMatrixWorld(true); ev.elBardak.visible = false; }

// ---- dışarısı (açılış): adam patikada, sırtı kameraya dönük, kapıya yürür; ayak izleri yürüyüş klibinden çıkarılır ----
const DIS = { z0: 11.9, hiz: 0.78, bas: 7.4 }; let dis = null; // z0: çekim başında adamın yeri; bas: ondan önce yürünmüş yol (izler kameranın altından gelir)
function disYuru(yol) { // yol: çekim başından beri yürünen uzaklık (izler için eksi de olur)
  geri(ilk); K.model.position.copy(mk0); klipUygula(yuruK, yol / 1.055); for (const [b, [q]] of ilk) if (/^(index|middle|ring|pinky|thumb)_0/.test(b.name)) b.quaternion.slerp(q, 0.35);
  adam.position.set(0, -0.165, DIS.z0 - yol); adam.rotation.set(0, Math.PI, 0); adam.updateMatrixWorld(true); const X = V(-1, 0, 0), dn = (b, a) => { dunyadaDondur(B[b], Q().setFromAxisAngle(X, a)); adam.updateMatrixWorld(true); }; dn('spine_02', 0.05); dn('spine_03', 0.06); dn('neck_01', 0.12); dn('head', 0.1); // soğukta hafif öne eğik
}
async function disHazir() {
  if (dis) return dis; dis = await eskiEvDisKur(); s.add(dis.grup); const L = [];
  for (const y of ['l', 'r']) { let G = [], once = null, enAz = 9; const O = []; for (let d = -DIS.bas; d < 5; d += 0.02) { disYuru(d); const f = yer(B['foot_' + y]), b = yer(B['ball_' + y]); O.push([d, f, b]); enAz = Math.min(enAz, b.y); }
    const kapat = () => { if (G.length > 4) { const o = G[Math.floor(G.length / 2)], f = o[1], b = o[2]; L.push({ x: kar(f.x, b.x, 0.62), z: kar(f.z, b.z, 0.62), yon: Math.atan2(b.x - f.x, -(b.z - f.z)), yol: G[0][0] - 0.01 }); } G = []; };
    for (const o of O) { if (once && Math.abs(o[2].z - once[2].z) < 0.007 && o[2].y < enAz + 0.035) G.push(o); else kapat(); once = o; } }
  dis.izKur(L); window.__iz = L.map((q) => `${q.x.toFixed(2)}/${q.z.toFixed(2)}`).join(' '); const P = new THREE.PMREMGenerator(r); dis.ortam = P.fromScene(dis.ortamSahne, 0.02).texture; return dis;
}

// ---- çekimler: kam(t) → [göz, bakış, görüş açısı], bahar(t) 0–1, odak: [uzaklık, açıklık] ----
const SB = ODA.soba, ara = (a, b, u) => a.map((x, i) => kar(x, b[i], u));
const ANA = [[-0.06, 0.98, 1.66], [-0.05, 0.9, -1.5], 56];
const YAKIN = [[-0.07, 0.95, 1.5], [-0.065, 0.87, -1.5], 55];
export const CEKIM = {
  // yakın denetim (videoda yok)
  el: { sure: 1, adam: 'otur', kam: (t) => { oturKare(7 + t); const p = ev.elBardak.position; return [[p.x + 0.16, p.y + 0.14, p.z + 0.42], [p.x, p.y + 0.03, p.z], 32]; } },
  el2: { sure: 1, adam: 'otur', kam: (t) => { oturKare(7 + t); const p = ev.elBardak.position; return [[p.x + 0.42, p.y + 0.16, p.z + 0.12], [p.x, p.y + 0.035, p.z], 30]; } },
  el3: { sure: 1, adam: 'otur', bahar: () => 1, kam: (t) => { oturKare(7 + t); const p = ev.elBardak.position; return [[p.x - 0.12, p.y + 0.3, p.z + 0.34], [p.x, p.y + 0.035, p.z], 30]; } },
  ayak: { sure: 1, adam: 'otur', bahar: (t) => (t > 0.5 ? 1 : 0), kam: () => [[-0.3, 0.72, -0.28], [-0.5, 0.18, -1.12], 40] },
  ayak2: { sure: 1, adam: 'otur', bahar: () => 1, kam: () => [[-1.25, 0.5, -0.55], [-0.56, 0.18, -1.13], 36] },
  sini: { sure: 1, adam: 'otur', bahar: () => 1, kam: () => [[-0.2, 0.5, -0.05], [-0.36, 0.04, -0.7], 34] },
  pencere: { sure: 1, adam: 'otur', bahar: (t) => t, kam: () => [[-0.2, 1.3, 0.2], [-0.48, 1.55, -1.9], 34] },
  dis: { sure: 5.4, dis: true, adam: 'dis', kam: (t) => { const u = t / 5.4; return [ara([-1.36, 1.5, 20.2], [-1.16, 1.62, 19.0], u), ara([-0.32, 2.5, 0], [-0.34, 2.42, 0], u), 40]; } },
  kapi: { sure: 4.4, adam: 'yuru', kapi: (t) => yum((t - 0.25) / 1.3) * 1.72, z: (t) => 3.5 - Math.max(0, t - 0.3) * 0.62, kam: (t) => [ara([0.12, 0.98, -1.32], [0.06, 1.0, -1.2], t / 4), [-0.17, 1.0, 1.9], 50] },
  soba: { sure: 3.0, adam: 'otur', kam: (t) => [ara([0.02, 0.8, 0.05], [0.1, 0.86, -0.05], t / 3), ara([0.42, 0.55, -1.42], [0.42, 0.7, -1.42], yum(t / 3)), 36], odak: [1.5, 0.0009] },
  otur: { sure: 5.4, adam: 'otur', kam: (t) => { const u = yum(t / 5.4); return [ara(ANA[0], YAKIN[0], u), ara(ANA[1], YAKIN[1], u), kar(56, 55, u)]; } },
  yuz: { sure: 2.6, adam: 'otur', kam: (t) => [ara([0.27, 0.8, -0.38], [0.22, 0.82, -0.44], t / 2.6), [-0.44, 0.83, -1.38], 38], odak: [1.18, 0.0008] },
  oyuncak: { sure: 3.0, adam: 'otur', kam: (t) => [ara([-1.1, 0.42, -0.2], [-1.2, 0.34, -0.28], yum(t / 3)), [-1.7, 0.08, -1.1], 36], odak: [1.0, 0.0014] },
  bahar: { sure: 6.8, adam: 'otur', bahar: (t) => yum((t - 0.1) / 1.3), kam: () => YAKIN },
  esik: { sure: 2.6, adam: null, kapi: () => 1.72, bahar: (t) => 1 - yum((t - 1.0) / 1.1), kam: (t) => [ara([0.3, 0.72, 0.35], [0.26, 0.68, 0.42], t / 2.6), [-0.2, 0.05, 1.62], 44] },
  son: { sure: 7.4, adam: 'otur', egik: (t) => yum((t - 0.8) / 2.6), guc: (t) => kar(1, 0.5, yum((t - 1) / 4)), kam: (t) => { const u = yum(t / 7.4); return [ara(YAKIN[0], [-0.05, 1.12, 1.78], u), ara(YAKIN[1], [-0.05, 0.88, -1.5], u), kar(55, 58, u)]; } },
};

// yarım sayfa fotoğraf (hikâye: üstte ev, altta kapı): aynı anlar, 1080x960'a göre açı
CEKIM.disYari = { ...CEKIM.dis, kam: (t) => { const [g, b] = CEKIM.dis.kam(t); return [g, [b[0], 1.62, 0], 25.5]; } };
CEKIM.kapiYari = { ...CEKIM.kapi, kam: (t) => { const [g] = CEKIM.kapi.kam(t); return [g, [-0.17, 0.98, 1.9], 39]; } };

// ---- görüntü işleme ----
let W = 0, H = 0, C = null, G = null, BK = null, F = null, BL = null;
function boyutla(w, h) {
  if (W === w && H === h) return; W = w; H = h; r.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix();
  C = new EffectComposer(r, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })); C.addPass(new RenderPass(s, kam));
  G = new GTAOPass(s, kam, w, h); G.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: 16, screenSpaceRadius: false }); G.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 }); G.blendIntensity = 0.9; { const gor = G._overrideVisibility, geriAl = G._restoreVisibility, L = []; G._overrideVisibility = function () { gor.call(this); s.traverse((o) => { if (o.userData.aoYok && o.visible) { o.visible = false; L.push(o); } }); }; G._restoreVisibility = function () { geriAl.call(this); for (const o of L.splice(0)) o.visible = true; }; } // buhar, cam ve hüzme köşe gölgesi vermesin
  C.addPass(G);
  BK = new BokehPass(s, kam, { focus: 1, aperture: 0.001, maxblur: 0.008 }); C.addPass(BK); BL = new UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.6, 1.0); C.addPass(BL); C.addPass(new OutputPass());
  F = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, b: { value: 0 }, o: { value: w / h } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float t,b,o;varying vec2 vUv;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));
vec3 kis=mix(vec3(l),c,.92)+vec3(-.006,.0,.016)*(1.-l);vec3 yaz=mix(vec3(l),c,1.04)*vec3(1.035,1.,.94)+vec3(.018,.01,.0);c=mix(kis,yaz,b);
vec2 p=(vUv-.5)*vec2(o,1.)*1.25;c*=1.-smoothstep(.32,.98,length(p))*mix(.5,.34,b);
c+=(h(vUv*vec2(913.,1571.)+fract(t*7.13))-.5)*.032*(1.-l*.6);gl_FragColor=vec4(c,1.);}` }); C.addPass(F);
}
// ortam ışığı odanın kendisinden: iki tur (ikincisi ilk yansımayı da taşır)
const ortam = []; { const P = new THREE.PMREMGenerator(r); adam.visible = false; for (const b of [0, 1]) { ev.durum(b); ev.guncelle(1.3, kam); let e = null; for (let i = 0; i < 2; i++) { s.environment = e; s.environmentIntensity = 0.7; e = P.fromScene(s, 0.03, 0.05, 20, { position: V(-0.15, 1.15, -0.35) }).texture; } ortam.push(e); } adam.visible = true; }

const [tv, tq] = (() => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; })();
async function kare(ad, t, w = 540, h = 960, kalite = 0.93) {
  const c = CEKIM[ad]; if (c.dis) await disHazir(); ev.grup.visible = !c.dis; if (dis) dis.grup.visible = !!c.dis; s.fog = c.dis ? dis.sis : null; kam.near = c.dis ? 0.3 : 0.05; kam.far = c.dis ? 900 : 30; boyutla(w, h); const b = c.bahar?.(t) ?? 0, [p, l, f] = c.kam(t); KARLI.value = c.dis || c.adam === 'yuru' ? 1 : 0; if (tv.width !== w || tv.height !== h) { tv.width = w; tv.height = h; }
  const n = (k) => (gur(t * 0.55, k) - 0.5) * 0.007; kam.position.set(p[0] + n(1), p[1] + n(2), p[2]); kam.fov = f; kam.updateProjectionMatrix(); kam.lookAt(l[0] + n(3), l[1] + n(4), l[2]); kam.updateMatrixWorld(true); // elde tutulan kamera payı
  const T = t + ({ kapi: 0, soba: 4.4, otur: 7.4, yuz: 12.8, oyuncak: 15.4, bahar: 18.4, esik: 22, son: 25.2 }[ad] ?? 7);
  adam.visible = !!c.adam; ev.elBardak.visible = false; if (c.adam === 'yuru') { const z = c.z(t); yuruKare(z, (3.5 - z) / 1.055); } else if (c.adam === 'dis') disYuru(t * DIS.hiz); else if (c.adam === 'otur') oturKare(T, { egik: c.egik?.(t) ?? 0 }); ev.kapi(c.kapi?.(t) ?? 0); CORAP.value = c.adam === 'otur' ? 1 : 0; botSec(c.adam === 'otur'); for (const y of ['l', 'r']) CRP[y].mesh.visible = c.adam === 'otur'; ev.kendi.visible = c.adam !== 'yuru';
  if (c.dis) { dis.guncelle(t, kam, t * DIS.hiz, w, h); s.environment = dis.ortam; s.environmentIntensity = 0.95; r.toneMappingExposure = 1.02; F.uniforms.t.value = t; F.uniforms.b.value = 0; BL.strength = 0.34; BK.enabled = false; C.render(); tq.globalAlpha = 1; tq.drawImage(r.domElement, 0, 0); return tv.toDataURL('image/jpeg', kalite); }
  tq.globalAlpha = 1; for (const [B2, a] of b <= 0.002 ? [[0, 1]] : b >= 0.998 ? [[1, 1]] : [[0, 1], [1, b]]) {
    ev.durum(B2); ev.guncelle(T, kam, c.guc?.(t) ?? 1); s.environment = ortam[B2]; s.environmentIntensity = B2 ? 0.9 : 1.15; r.toneMappingExposure = B2 ? 1.32 : 2.05; F.uniforms.t.value = T; F.uniforms.b.value = B2; BL.strength = B2 ? 0.24 : 0.28;
    BK.enabled = !!c.odak; if (c.odak) { BK.uniforms.focus.value = c.odak[0]; BK.uniforms.aperture.value = c.odak[1]; } C.render(); tq.globalAlpha = a; tq.drawImage(r.domElement, 0, 0);
  }
  return tv.toDataURL('image/jpeg', kalite);
}
window.__kare = kare; window.__cekim = Object.fromEntries(Object.entries(CEKIM).map(([k, v]) => [k, v.sure])); window.__THREE = THREE; window.__s = { s, ev, B, kam, adam, r, yer }; window.__yeniOtur = () => { oturus = null; }; window.__hazir = true;
