// Şehir yayalarının çizimi: gerçek insan taramalı 8 kişi (modeller/yaya, araclar/yaya-uret.mjs üretir), bütün kalabalık 3 çizim:
// yakındakiler (1900 üçgen), uzaktakiler (430 üçgen; masaüstünde güneş gölgesini de bunlar düşürür) ve ayak altı lekesi.
// Köşeler ve kemik duruşları veri dokusundadır: her örnek kendi kişisini, hareketini ve karesini okur. İşlemcide iskelet hesabı yoktur.
// Üst, alt ve başörtüsü kişiden kişiye başka renge boyanır (kumaşın deseni ve kırışığı kalır).
//   yayaKalabalikKur(kayitlar, { mobil }) → { grup, veri: söz, guncelle() }
//   kayıt: { kisi, x, y, z, yon, k0, k1, ka (iki kare ve karışım; veri.yer[kisi][klip].bas + kare), boya: [üst, alt, örtü] (Color ya da null), telefon, gizli, gor (0–1 belirme), kx, kz (yana kayma) }
import * as THREE from './lib/three.module.js';
import { YAYA_EK } from './yaya-ek.js';

const GEN = 2048, KEM = 22, KOK = new URL('./modeller/yaya/', import.meta.url).href, GECIS = 3, PAY = 2;
const SATIR = 3872; // kemik dokusunun en çok satırı: telefon ekran kartlarının güvenli sınırı 4096, hikaye-kisi.js el sallama için sona 224 satır ekler
let VERI = null;
// ek hareketler (yaya-ek.js listesi): biri yüklenemezse kalabalık onsuz sürer
const ekKlipler = async () => (await Promise.all(YAYA_EK.map(async (ad) => { try { const al = async (u) => { const y = await fetch(`${KOK}yaya-ek-${ad}.${u}`); if (!y.ok) throw new Error(`${u} ${y.status}`); return y; }; const [j, B] = await Promise.all([al('json').then((r) => r.json()), al('bin').then((r) => r.arrayBuffer())]); return { ad, klip: j.klip, B }; } catch (h) { console.warn('yaya ek klipleri yüklenemedi:', ad, h); return null; } }))).filter(Boolean);
// ağlar, hareketler ve resim: ilk istekte bir kez yüklenir
export function yayaVerisi(mobil) {
  return (VERI ??= (async () => {
    const [J, B] = await Promise.all([fetch(`${KOK}yaya.json`).then((r) => r.json()), fetch(`${KOK}yaya.bin`).then((r) => r.arrayBuffer())]), ekler = await ekKlipler(), nefes = () => new Promise((c) => setTimeout(c, 0));
    // köşeler: dizinsiz, köşe başına 2 doku noktası (konum + uv; normal, kemikler, ağırlık, sınıf)
    const top = J.kisi.reduce((a, k) => a + (k.yakin.ucgen + k.uzak.ucgen) * 6, 0), H = Math.ceil(top / GEN), D = new Float32Array(GEN * H * 4); let y = 0; const enCok = { yakin: 0, uzak: 0 };
    for (const k of J.kisi) { for (const ad of ['yakin', 'uzak']) {
      const m = k[ad], P = new Int16Array(B, m.konum, m.kose * 3), U = new Uint16Array(B, m.uv, m.kose * 2), X = new Uint8Array(B, m.ek, m.kose * 8), I = new Uint16Array(B, m.dizin, m.ucgen * 3); m.bas = y; m.say = I.length; enCok[ad] = Math.max(enCok[ad], I.length);
      for (const i of I) { const q = y * 4; y += 2; D[q] = P[i * 3] / 1e4; D[q + 1] = P[i * 3 + 1] / 1e4; D[q + 2] = P[i * 3 + 2] / 1e4; D[q + 3] = Math.round(U[i * 2] / 16.004) * 4096 + Math.round(U[i * 2 + 1] / 16.004);
        D[q + 4] = X[i * 8] * 65536 + X[i * 8 + 1] * 256 + X[i * 8 + 2]; D[q + 5] = X[i * 8 + 3] + X[i * 8 + 4] * 32; D[q + 6] = X[i * 8 + 5] / 255; D[q + 7] = X[i * 8 + 6] + X[i * 8 + 7] * 8; } } await nefes(); }
    const doku = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    // kemik matrisleri: satır = kişi × hareket × kare, kemik başına 3 nokta (3×4 matris)
    const KL = {}; for (const c of ['e', 'k']) { KL[c] = {}; for (const ad in J.klip[c]) KL[c][ad] = { ...J.klip[c][ad], B }; }
    const satir = () => J.kisi.reduce((a, k) => a + Object.values(KL[k.c]).reduce((b, c) => b + c.n, 0), 0);
    for (const e of ekler) { const once = { e: { ...KL.e }, k: { ...KL.k } }; for (const c of ['e', 'k']) for (const ad in e.klip[c]) KL[c][ad] = { ...e.klip[c][ad], B: e.B }; if (satir() > SATIR) { Object.assign(KL, once); console.warn('yaya ek klipleri sığmadı (doku', SATIR, 'satır):', e.ad); } }
    const satirSay = satir(), M = new Float32Array(satirSay * KEM * 12), yer = [];
    const q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), W = new Float32Array(KEM * 3), W4 = new Float32Array(KEM * 4); let s = 0;
    for (const k of J.kisi) {
      const ters = [...Array(KEM).keys()].map((b) => new THREE.Quaternion().fromArray(k.q, b * 4).invert()), kay = J.ust.map((u, b) => (u < 0 ? null : new THREE.Vector3(k.p[b * 3] - k.p[u * 3], k.p[b * 3 + 1] - k.p[u * 3 + 1], k.p[b * 3 + 2] - k.p[u * 3 + 2]).applyQuaternion(ters[u]))), y = {};
      for (const ad in KL[k.c]) { const c = KL[k.c][ad], Q = new Int16Array(c.B, c.q, c.n * KEM * 4), P = new Float32Array(c.B, c.p, c.n * 3); y[ad] = { bas: s, n: c.n, ks: c.ks, hiz: (c.hiz ?? 0) * k.bacak, tek: !!c.tek };
        for (let f = 0; f < c.n; f++, s++) for (let b = 0; b < KEM; b++) {
          const o = (f * KEM + b) * 4; q.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]).normalize(); W4.set([q.x, q.y, q.z, q.w], b * 4); const u = J.ust[b];
          if (u < 0) v.fromArray(P, f * 3).multiplyScalar(k.bacak); else v.copy(kay[b]).applyQuaternion(q0.fromArray(W4, u * 4)).add(_v.fromArray(W, u * 3)); W.set([v.x, v.y, v.z], b * 3);
          m4.makeRotationFromQuaternion(q.multiply(ters[b])); const e = m4.elements; _v.fromArray(k.p, b * 3).applyMatrix4(m4); const d = (s * KEM + b) * 12; M.set([e[0], e[4], e[8], v.x - _v.x, e[1], e[5], e[9], v.y - _v.y, e[2], e[6], e[10], v.z - _v.z], d); } }
      yer.push(y); await nefes();
    }
    const resim = await new THREE.TextureLoader().loadAsync(`${KOK}${mobil ? '512/' : ''}yaya.webp`); resim.colorSpace = THREE.SRGBColorSpace; resim.anisotropy = mobil ? 2 : 4;
    return { kisi: J.kisi, yer, enCok, kose: doku(D, GEN, H), kemik: doku(M, KEM * 3, satirSay), resim };
  })());
}
const _v = new THREE.Vector3();

const VERT = `uniform highp sampler2D uYyKose, uYyKemik; attribute vec4 aYyKisi; attribute vec3 aYyKare;
  ivec2 yyYer(int i) { return ivec2(i % ${GEN}, i / ${GEN}); }
  mat4 yyKemik(int b, int s) { vec4 a = texelFetch(uYyKemik, ivec2(b * 3, s), 0), c = texelFetch(uYyKemik, ivec2(b * 3 + 1, s), 0), d = texelFetch(uYyKemik, ivec2(b * 3 + 2, s), 0); return transpose(mat4(a, c, d, vec4(0.0, 0.0, 0.0, 1.0))); }`;
const HESAP = `int yyI = min(gl_VertexID, int(aYyKisi.y) - 1); vec4 yyA = texelFetch(uYyKose, yyYer(int(aYyKisi.x) + yyI * 2), 0), yyB = texelFetch(uYyKose, yyYer(int(aYyKisi.x) + yyI * 2 + 1), 0);
  int yyJ0 = int(mod(yyB.y, 32.0)), yyJ1 = int(floor(yyB.y / 32.0)); mat4 yyM = yyKemik(yyJ0, int(aYyKare.x)) * (yyB.z * (1.0 - aYyKare.z));
  if (yyB.z < 0.995) yyM += yyKemik(yyJ1, int(aYyKare.x)) * ((1.0 - yyB.z) * (1.0 - aYyKare.z));
  if (aYyKare.z > 0.003) { yyM += yyKemik(yyJ0, int(aYyKare.y)) * (yyB.z * aYyKare.z); if (yyB.z < 0.995) yyM += yyKemik(yyJ1, int(aYyKare.y)) * ((1.0 - yyB.z) * aYyKare.z); }`;
const TEL = 'if (mod(yyB.w, 8.0) > 3.5 && aYyKisi.z < 0.5) transformed = vec3(0.0);'; // eldeki telefon yalnız telefona bakanda
let ORTAK = null;
function ortakKur(V) {
  if (ORTAK) return ORTAK; const uKose = { value: V.kose }, uKemik = { value: V.kemik }, uResim = { value: V.resim };
  const yap = (uR, uzak) => {
    const m = new THREE.MeshLambertMaterial(); m.userData.outlineParameters = { visible: false };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uYyKose: uKose, uYyKemik: uKemik, uYyResim: uResim, uYyR: uR });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT} attribute vec4 aYyUst; attribute vec4 aYyAlt; attribute vec4 aYyOrtu; varying vec2 vYyUv; flat varying vec4 vYyBoya; flat varying float vYySac; varying float vYyUz; flat varying float vYyGor;`)
        .replace('#include <beginnormal_vertex>', `${HESAP} vec3 objectNormal = mat3(yyM) * (vec3(floor(yyB.x / 65536.0), mod(floor(yyB.x / 256.0), 256.0), mod(yyB.x, 256.0)) / 127.0 - 1.008);`)
        .replace('#include <begin_vertex>', `vec3 transformed = (yyM * vec4(yyA.xyz, 1.0)).xyz; ${TEL} vYyGor = aYyKisi.w; vYyUv = vec2(floor(yyA.w / 4096.0), mod(yyA.w, 4096.0)) / 4095.0;
          float yyS = mod(yyB.w, 8.0); vYySac = floor(yyB.w / 8.0); vYyBoya = yyS < 0.5 ? vec4(0.0) : yyS < 1.5 ? aYyUst : yyS < 2.5 ? aYyAlt : yyS < 3.5 ? aYyOrtu : vec4(0.012, 0.013, 0.016, 2.0); vYyUz = distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uYyResim; uniform float uYyR; varying vec2 vYyUv; flat varying vec4 vYyBoya; flat varying float vYySac; varying float vYyUz; flat varying float vYyGor; float yyNokta(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }')
        .replace('#include <map_fragment>', `if (vYyGor < 0.99 && yyNokta(gl_FragCoord.xy + 7.0) >= vYyGor) discard; if (yyNokta(gl_FragCoord.xy) ${uzak ? '>' : '<='} smoothstep(uYyR - ${GECIS.toFixed(1)}, uYyR, vYyUz)) discard;
          vec4 yyT = texture2D(uYyResim, vYyUv); if (vYySac > 0.5 && yyT.a < 0.4) discard;
          diffuseColor.rgb = mix(yyT.rgb, vYyBoya.rgb * (vYyBoya.a > 1.5 ? 1.0 : dot(yyT.rgb, vec3(0.3, 0.59, 0.11))), min(1.0, vYyBoya.a));`);
    };
    m.customProgramCacheKey = () => `agrida-yaya-${uzak ? 'uzak' : 'yakin'}-v1`; return m;
  };
  const derinlik = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  derinlik.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uYyKose: uKose, uYyKemik: uKemik }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', `${HESAP} vec3 transformed = (yyM * vec4(yyA.xyz, 1.0)).xyz; ${TEL}`); };
  derinlik.customProgramCacheKey = () => 'agrida-yaya-golge-v1';
  const leke = new THREE.MeshBasicMaterial({ color: '#0d0d0e', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  leke.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLk; varying float vLu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLk = position.xz * 2.0; vLu = 1.0 - smoothstep(35.0, 55.0, distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLk; varying float vLu;').replace('#include <map_fragment>', 'float lk = max(0.0, 1.0 - dot(vLk, vLk)); diffuseColor.a = vLu * 0.5 * lk * lk;'); };
  leke.customProgramCacheKey = () => 'agrida-yaya-leke-v1';
  return (ORTAK = { yap, derinlik, leke, lekeGeo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) });
}
const aoAtla = (ag, once) => { ag.onBeforeRender = (r, s, kam, g, mal) => { if (mal?.isMeshNormalMaterial) { ag.userData.sakli = ag.count; ag.count = 0; return; } once?.(kam); }; ag.onAfterRender = () => { if (ag.userData.sakli !== undefined) { ag.count = ag.userData.sakli; delete ag.userData.sakli; } }; };

export function yayaKalabalikKur(kayitlar, { mobil = false, derle = null } = {}) {
  const grup = new THREE.Group(), n = kayitlar.length, R0 = mobil ? 13 : 30, SINIR = mobil ? 7 : 22, uR = { value: R0 }; grup.name = 'yaya_kalabalik'; let A = null, kX = 1e9, kZ = 1e9, bX = 0, bZ = 0, egik = true;
  const ornek = (N, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const veri = yayaVerisi(mobil).then(async (V) => {
    const o = ortakKur(V), ag = (N, uzak) => {
      const g = new THREE.BufferGeometry(), kose = V.enCok[uzak ? 'uzak' : 'yakin'], I = { aYyKisi: ornek(N, 4), aYyKare: ornek(N, 3), aYyUst: ornek(N, 4), aYyAlt: ornek(N, 4), aYyOrtu: ornek(N, 4) }; g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(kose * 4), 4)); g.setAttribute('normal', g.attributes.position); for (const q in I) g.setAttribute(q, I[q]);
      const m = new THREE.InstancedMesh(g, o.yap(uR, uzak), N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; g.boundingSphere = m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); m.receiveShadow = true; m.name = uzak ? 'yaya_uzak' : 'yaya_yakin'; return { m, I };
    };
    const yakin = ag(Math.min(n, SINIR), false), uzak = ag(n, true), leke = new THREE.InstancedMesh(o.lekeGeo, o.leke, n); leke.instanceMatrix.setUsage(THREE.DynamicDrawUsage); leke.count = 0; leke.frustumCulled = false; leke.name = 'yaya_leke'; leke.renderOrder = 1;
    uzak.m.castShadow = !mobil; uzak.m.customDepthMaterial = o.derinlik; uzak.say = [0, 0];
    aoAtla(leke, (kam) => { const e = kam.matrixWorld.elements; kX = e[12]; kZ = e[14]; const l = Math.hypot(e[8], e[10]) || 1; bX = -e[8] / l; bZ = -e[10] / l; egik = Math.abs(e[9]) > 0.6; }); aoAtla(yakin.m); aoAtla(uzak.m, () => { uzak.m.count = uzak.say[0]; }); uzak.m.onBeforeShadow = () => { uzak.m.count = uzak.say[1]; };
    const g2 = new THREE.Group(); g2.add(yakin.m, uzak.m, leke); if (derle) await Promise.race([derle(g2), new Promise((c) => setTimeout(c, 4000))]); grup.add(yakin.m, uzak.m, leke); A = { V, yakin, uzak, leke }; return V;
  });
  const _m = new THREE.Matrix4(), _l = new THREE.Matrix4();
  const yaz = (h, k, a, ad) => { const K = A.V.kisi[a.kisi], m = K[ad]; _m.makeRotationY(a.yon).setPosition(a.x + (a.kx ?? 0), a.y, a.z + (a.kz ?? 0)).toArray(h.m.instanceMatrix.array, k * 16); h.I.aYyKisi.array.set([m.bas, m.say, a.telefon ? 1 : 0, a.gor ?? 1], k * 4); h.I.aYyKare.array.set([a.k0, a.k1, a.ka], k * 3);
    ['aYyUst', 'aYyAlt', 'aYyOrtu'].forEach((q, i) => { const c = a.boya[i], L = K.lum[i + 1]; if (c && L) { const s = 1 / Math.max(0.02, L); h.I[q].array.set([c.r * s, c.g * s, c.b * s, 0.86], k * 4); } else h.I[q].array.set([0, 0, 0, 0], k * 4); }); };
  return {
    grup, veri, kamera: () => (kX < 1e8 ? { x: kX, z: kZ } : null), // son çizimin göz yeri
    // yer ve hareket yazıldıktan sonra, çizimden önce: her karede
    guncelle(x, z) {
      if (!A) return; if (kX < 1e8) { x = kX; z = kZ; } const Y = [], U = [], { yakin, uzak, leke } = A; let L = 0;
      for (const a of kayitlar) { if (a.gizli) continue; const d = Math.hypot(a.x - x, a.z - z); if (mobil && !egik && d > 4 && (a.x - x) * bX + (a.z - z) * bZ < d * 0.25) continue; if (d < R0 + PAY) Y.push([d, a]); else U.push(a); if (d < 60) { _l.makeScale(0.95, 1, 0.95).setPosition(a.x + (a.kx ?? 0), a.y + 0.02, a.z + (a.kz ?? 0)); leke.setMatrixAt(L++, _l); } }
      Y.sort((a, b) => a[0] - b[0]); let R = R0; const N = yakin.m.instanceMatrix.count; if (Y.length > N) { R = Math.max(GECIS + 0.5, Y[N][0] - 0.3); for (const q of Y.splice(N)) U.push(q[1]); } uR.value = R;
      const ic = []; Y.forEach(([d, a], k) => { yaz(yakin, k, a, 'yakin'); if (d > R - GECIS - PAY) U.push(a); else ic.push(a); });
      let k = 0; for (const a of U) yaz(uzak, k++, a, 'uzak'); uzak.say[0] = k; if (!mobil) for (const a of ic) yaz(uzak, k++, a, 'uzak'); uzak.say[1] = k; // tam yakındakiler sona: yalnız gölge için
      yakin.m.count = Y.length; uzak.m.count = k; uzak.m.visible = k > 0; yakin.m.visible = Y.length > 0; leke.count = L; leke.visible = true; for (const h of [yakin, uzak]) { h.m.instanceMatrix.needsUpdate = true; for (const q in h.I) h.I[q].needsUpdate = true; } leke.instanceMatrix.needsUpdate = true;
    },
  };
}
