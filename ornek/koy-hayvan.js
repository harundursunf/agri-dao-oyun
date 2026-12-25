// Köy hayvanları: koyun, inek, tavuk, horoz, kaz ve çoban köpeği (modeller/hayvan/ciftlik.bin; araclar/ciftlik-uret.mjs üretir).
//   - Bir köyün bütün hayvanları tek çizim (BatchedMesh); her biri uzaklığına göre üç ayrıntıdan biriyle çizilir.
//   - Bacak adımı, diz, boyun, baş, gövde ve kuyruk hareketi gölgelendiricide: hayvan başına 3 dokucuk (evre, adım, boyun, baş | gövde, kuyruk, tohum, desen | renk).
//   - Yün topağı, kıl çizgisi, inek alacası ve tavuk çili piksel başına; uzakta söner.
//   ciftlikYukle() → Promise · ciftlikKur(THREE, { mobil, adet }) → { ag, ekle, yaz, kademe, goster, bitir, dispose } (dosya yüklenmiş olmalı)
import { AYAR } from './sahne.js';

const EVRE = [0.75, 0.25, 0.5, 0.0]; // adım sırası: sol ön, sağ ön, sol arka, sağ arka
export const KAT = { masa: [13, 42], mobil: [0, 9] }; // ayrıntı değişim uzaklıkları (m); telefonda en ince katman hiç kullanılmaz
let istek = null, V = null;
export const ciftlikVerisi = () => V;
export function ciftlikYukle() {
  return istek ??= fetch(new URL('./modeller/hayvan/ciftlik.bin', import.meta.url)).then((c) => { if (!c.ok) throw new Error('köy hayvanı modeli yok'); return c.arrayBuffer(); }).then((b) => (V = coz(b)));
}
function coz(b) {
  const g = new DataView(b), L = g.getUint32(4, true), bas = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, L))), n = bas.n; let o = 8 + L;
  const P = new Int16Array(b, o, n * 4); o += n * 8; const N = new Int8Array(b, o, n * 4); o += n * 4; const C = new Uint8Array(b, o, n * 4); o += n * 4; const E = new Uint8Array(b, o, n * 4); o += n * 4;
  return { bas, P, N, C, E, I: new Uint16Array(b, o, bas.dizin) };
}
export const otlaAcisi = (tur) => { const T = V?.bas.tur[tur]; return { a: T?.otla ?? 0, bas: T?.bas ?? 0, egik: T?.egik ?? 0 }; }; // ağız yere değdiğinde boyun, baş (boynun katı) ve gövde açısı

// ---- geometri: her tür ve katman ayrı parça ----
let geolar = null;
function geoKur(THREE) {
  if (geolar) return geolar; geolar = {};
  for (const [ad, T] of Object.entries(V.bas.tur)) geolar[ad] = T.kat.map(([v0, vn, i0, iN]) => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(vn * 3), piv = new Int16Array(vn * 4), gov = new Int16Array(vn * 2), k = (v) => Math.round((v / 4) * 32767);
    for (let i = 0; i < vn; i++) {
      for (let a = 0; a < 3; a++) p[i * 3 + a] = V.P[(v0 + i) * 4 + a] / 8192;
      const r = V.E[(v0 + i) * 4], q = r >= 1 && r <= 4 ? T.bacak[T.kus ? 0 : r < 3 ? 0 : 1] : r === 5 ? T.boyun : r === 6 ? [...T.kuyruk, 0, 0] : [0, 0, 0, 0];
      for (let a = 0; a < 4; a++) piv[i * 4 + a] = k(q[a]); gov[i * 2] = k(T.govde[0]); gov[i * 2 + 1] = k(T.govde[1]);
    }
    const al = (D) => D.slice(v0 * 4, (v0 + vn) * 4);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(al(V.N), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(al(V.C), 4, true));
    g.setAttribute('aRol', new THREE.BufferAttribute(al(V.E), 4)); g.setAttribute('aPiv', new THREE.BufferAttribute(piv, 4, true)); g.setAttribute('aGov', new THREE.BufferAttribute(gov, 2, true));
    g.setIndex(new THREE.BufferAttribute(V.I.slice(i0, i0 + iN), 1)); return g;
  });
  return geolar;
}

// ---- gölgelendirici ----
const f4 = (v) => v.toFixed(4);
const POZ_BAS = `
  attribute vec4 aRol; attribute vec4 aPiv; attribute vec2 aGov; uniform highp sampler2D uPoz;
  vec3 kPos, kNor; vec4 kP1, kP2;
  void kDon(inout vec2 p, inout vec2 n, vec2 c, float a) { float s = sin(a), k = cos(a); mat2 m = mat2(k, s, -s, k); p = c + m * (p - c); n = m * n; }
  void kPoz(vec3 p, vec3 n) {
    int id = int(getIndirectIndex(gl_DrawID)) * 3, en = textureSize(uPoz, 0).x; ivec2 y0 = ivec2(id % en, id / en);
    vec4 P0 = texelFetch(uPoz, y0, 0); kP1 = texelFetch(uPoz, y0 + ivec2(1, 0), 0); kP2 = texelFetch(uPoz, y0 + ivec2(2, 0), 0);
    vec4 pv = aPiv * 4.0; float r = aRol.x, w = aRol.y / 255.0, h = aRol.z / 255.0, sabit = 1.0;
    if (r > 0.5 && r < 4.5) { // bacak: yerde düz geri, havada bükülüp öne
      float ev = r < 1.5 ? ${f4(EVRE[0])} : r < 2.5 ? ${f4(EVRE[1])} : r < 3.5 ? ${f4(EVRE[2])} : ${f4(EVRE[3])}, f = fract(P0.x + ev), hv = clamp((f - 0.62) / 0.38, 0.0, 1.0);
      float ileri = f < 0.62 ? 1.0 - 2.0 * f / 0.62 : -1.0 + 2.0 * hv * hv * (3.0 - 2.0 * hv), bk = sin(3.14159 * hv) * min(1.0, P0.y * 2.6);
      float kd = smoothstep(pv.z + 0.12 * pv.x, pv.z - 0.12 * pv.x, p.y);
      kDon(p.yz, n.yz, pv.zw, kd * bk * (r < 2.5 ? 0.95 : -0.55)); kDon(p.yz, n.yz, pv.xy, w * (-P0.y * ileri - (r < 2.5 ? 0.25 : 0.12) * bk)); sabit = 1.0 - w;
    } else if (r > 4.5 && r < 5.5) { kDon(p.yz, n.yz, pv.zw, h * P0.w); kDon(p.yz, n.yz, pv.xy, w * P0.z); }
    else if (r > 5.5 && r < 6.5) { vec2 q = vec2(p.y, p.x), m = vec2(n.y, n.x); kDon(q, m, vec2(pv.x, 0.0), w * kP1.y); p.yx = q; n.yx = m; }
    kDon(p.yz, n.yz, aGov * 4.0, sabit * kP1.x); kPos = p; kNor = n;
  }`;
const GURULTU = `
  float kH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float kN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(kH(i), kH(i + vec3(1, 0, 0)), f.x), mix(kH(i + vec3(0, 1, 0)), kH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(kH(i + vec3(0, 0, 1)), kH(i + vec3(1, 0, 1)), f.x), mix(kH(i + vec3(0, 1, 1)), kH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float kYun(vec3 p, float px) { p += 0.006 * vec3(kN(p * 60.0), kN(p * 60.0 + 5.0), kN(p * 60.0 + 9.0)); // bukle: gürültü sırtları; pikselden küçük kalan bukle söner (kareli görünmesin)
    float a = mix(0.36, abs(kN(p * 62.0) * 2.0 - 1.0), 1.0 - smoothstep(0.003, 0.0075, px)), b = mix(0.36, abs(kN(p * 118.0 + 7.0) * 2.0 - 1.0), 1.0 - smoothstep(0.0014, 0.004, px)), c = abs(kN(p * 30.0 + 3.0) * 2.0 - 1.0); return 1.0 - 0.46 * a - 0.26 * b - 0.28 * c; }`;
function malzemeKur(THREE, uPoz, mobil) {
  const m = AYAR.malzeme?.('bina', { vertexColors: true }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m), std = !!m.isMeshStandardMaterial;
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r); s.uniforms.uPoz = { value: uPoz };
    s.vertexShader = s.vertexShader.replace('#include <batching_pars_vertex>', `#include <batching_pars_vertex>\n${POZ_BAS}\nvarying vec3 vKp; varying vec3 vKt;`)
      .replace('#include <beginnormal_vertex>', `kPoz(position, normal); vec3 objectNormal = kNor;
        vKp = position; vKt = vec3(aRol.w, kP1.zw); vColor = vec4(color.rgb * color.rgb * mix(vec3(1.0), kP2.rgb, color.a), 1.0);`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = kPos;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vKp; varying vec3 vKt;\n${GURULTU}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float tip = floor(vKt.x + 0.5), px = length(fwidth(vKp)), yak = 1.0 - smoothstep(0.004, 0.016, px), ince = 1.0 - smoothstep(0.0014, 0.0045, px);
        if (vKt.z > 0.5 && vKt.z < 1.5 && tip < 0.5) { // alaca inek: beyaz üstüne renkli lekeler, yüzü ve bacak ucu ak
          float l = kN(vKp * vec3(2.6, 2.3, 2.1) + vKt.y * 31.0) * 0.68 + kN(vKp * vec3(6.5, 5.5, 5.0) + vKt.y * 17.0) * 0.32, a = smoothstep(0.5, 0.522, l) * smoothstep(0.42, 0.5, vKp.y + l * 0.12) * (1.0 - smoothstep(1.17, 1.2, vKp.z));
          diffuseColor.rgb = mix(vec3(0.74, 0.68, 0.59) * (0.35 + 0.65 * min(1.0, dot(diffuseColor.rgb, vec3(1.0)) * 3.0)), diffuseColor.rgb, a); }
        if (vKt.z > 1.5 && tip > 1.5 && tip < 2.5) { float c = sin(vKp.y * 330.0 + vKp.z * 210.0) * 0.5 + 0.5; diffuseColor.rgb *= mix(0.62, mix(0.26, 1.0, smoothstep(0.42, 0.58, c)), yak); } // çilli tavuk
        ${mobil ? '' : `if (tip < 0.5) diffuseColor.rgb *= 1.0 + ince * (kN(vKp * vec3(230.0, 90.0, 60.0)) - 0.5) * 0.24 + yak * (kN(vKp * vec3(38.0, 30.0, 18.0)) - 0.5) * 0.14;
        else if (tip < 1.5) { float y1 = kYun(vKp, px), y2 = kN(vKp * 210.0 + 3.0); diffuseColor.rgb *= 1.0 + yak * (y1 - 0.62) * 0.75 + ince * (y2 - 0.5) * 0.22; }
        else if (tip < 2.5) { // üst üste binen tüyler
          vec2 t = vec2((vKp.y + abs(vKp.x) * 0.6) * 58.0, vKp.z * 40.0); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 q = vec2(fract(t.x) - 0.5, fract(t.y)); float d = length(vec2(q.x, q.y * 0.62)), uc = smoothstep(0.1, 0.02, abs(d - 0.5));
          diffuseColor.rgb *= 1.0 + yak * ((kH(vec3(floor(t), 1.0)) - 0.5) * 0.22 - 0.26 * uc + (kN(vKp * vec3(160.0, 260.0, 60.0)) - 0.5) * 0.24); }`} }`)
      .replace('#include <normal_fragment_maps>', mobil ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
      if (vKt.x > 0.5 && vKt.x < 1.5) { // yün bukleleri: ışıkta kabarık dursun
        float py = length(fwidth(vKp)), hy = kYun(vKp, py) * 0.012, kb = 1.0 - smoothstep(0.006, 0.018, py); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
        normal = normalize(abs(dt) * normal - kb * sign(dt) * (dFdx(hy) * r1 + dFdy(hy) * r2)); }`);
    if (std) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vKt.x < 0.5 ? 0.78 : vKt.x < 1.5 ? 0.97 : vKt.x < 2.5 ? 0.6 : vKt.x < 3.5 ? 0.5 : vKt.x < 4.5 ? 0.07 : vKt.x < 5.5 ? 0.6 : 0.36;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vKt.x > 5.5) metalnessFactor = 0.8;');
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'koyhayvan4' + (mobil ? 'm' : '');
  const g = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); // gölge aynı duruşla
  g.onBeforeCompile = (s) => { s.uniforms.uPoz = { value: uPoz }; s.vertexShader = s.vertexShader.replace('#include <batching_pars_vertex>', `#include <batching_pars_vertex>\n${POZ_BAS}`).replace('#include <begin_vertex>', 'kPoz(position, vec3(0.0, 1.0, 0.0)); vec3 transformed = kPos;'); };
  g.customProgramCacheKey = () => 'koyhayvan4g';
  return { m, g };
}

// adet: { koyun: 40, inek: 6, … } en çok kaç hayvan ekleneceği
export function ciftlikKur(THREE, { mobil = false, adet = {} } = {}) {
  const G = geoKur(THREE), turler = Object.keys(adet).filter((t) => adet[t] > 0 && G[t]), top = turler.reduce((a, t) => a + adet[t], 0); if (!top) return null;
  const katlar = mobil ? [1, 2] : [0, 1, 2]; let vn = 0, iN = 0; for (const t of turler) for (const k of katlar) { vn += G[t][k].attributes.position.count; iN += G[t][k].index.count; }
  const en = 3 * Math.ceil(Math.sqrt(top / 3) + 1), veri = new Float32Array(en * Math.ceil((top * 3) / en) * 4), doku = new THREE.DataTexture(veri, en, veri.length / 4 / en, THREE.RGBAFormat, THREE.FloatType); doku.needsUpdate = true;
  const { m, g } = malzemeKur(THREE, doku, mobil), ag = new THREE.BatchedMesh(top, vn, iN, m); ag.name = 'koy_hayvanlari'; ag.castShadow = !mobil; ag.receiveShadow = true; ag.frustumCulled = false; ag.customDepthMaterial = g;
  const no = {}; for (const t of turler) { no[t] = []; for (const k of katlar) no[t][k] = ag.addGeometry(G[t][k]); if (mobil) no[t][0] = no[t][1]; }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), o = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color(), kat = [], sinir = mobil ? KAT.mobil : KAT.masa; let kirli = false;
  return {
    ag, adet: () => kat.length,
    ekle(tur, { renk = 0xffffff, desen = 0, tohum = 0 } = {}) { const id = ag.addInstance(no[tur][2]); kat[id] = { tur, k: 2 }; c.setHex(renk); veri.set([0, 0, 0, 0, 0, 0, tohum, desen, c.r, c.g, c.b, 1], id * 12); kirli = true; return id; },
    // duruş: evre 0..1, adım (bacak açısı), boyun ve baş açısı, gövde eğimi, kuyruk
    yaz(id, x, y, z, yon, egim, yatis, olcek, evre = 0, adim = 0, boyun = 0, bas = 0, govde = 0, kuyruk = 0) {
      ag.setMatrixAt(id, M.compose(o.set(x, y, z), q.setFromEuler(e.set(egim, yon, yatis)), b.setScalar(olcek))); const i = id * 12; veri[i] = evre - Math.floor(evre); veri[i + 1] = adim; veri[i + 2] = boyun; veri[i + 3] = bas; veri[i + 4] = govde; veri[i + 5] = kuyruk; kirli = true;
    },
    kademe(id, d) { const a = kat[id], k = d < sinir[0] ? 0 : d < sinir[1] ? 1 : 2; if (k !== a.k) { a.k = k; ag.setGeometryIdAt(id, no[a.tur][k]); } },
    goster(id, v) { ag.setVisibleAt(id, v); },
    bitir() { if (kirli) { kirli = false; doku.needsUpdate = true; } },
    dispose() { ag.dispose(); doku.dispose(); m.dispose(); g.dispose(); },
  };
}
