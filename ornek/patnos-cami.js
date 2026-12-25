// Patnos'un camileri: merkezdeki büyük cami (avlusu, şadırvanı, mermer merdivenleriyle), yanındaki eski taş cami ve meydanı, doğudaki çok kubbeli cami, kasabanın öbür camileri.
//   Ölçüler patnos-cami-veri.js'te. Bütün camiler tek malzemeyle çizilir: köşe başına aKod (x, y, tip, ek) gölgelendiriciye yüzeyin ne olduğunu söyler
//   (taş, sac, kurşun, kemerli pencere, kapı …), gece ışığı da oradan gelir; yeni ışık kaynağı yok. Avlu parmaklığı ikinci malzemedir (kodla çizilen saydam doku).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { BUYUK, AVLU, KAPI, SADIRVAN, KAMELYA, CIM, BANK, DIREK, HIZMET, TAS, MEYDAN, TAS_DUVAR, DOGU, KUCUK } from './patnos-cami-veri.js';

const SIVA = 0, KESME = 1, SAC = 2, KURSUN = 3, KEMER = 4, KAPI_T = 5, ALMASIK = 6, KORKULUK = 7, ISIK = 8, DOSEME = 9, CIMEN = 10, PENCERE = 11, BASAMAK = 13, MERMER = 14;
const T2 = Math.PI * 2, kis = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), bir = (v) => Math.round(v * 10) / 10;
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const cift = (p) => (Array.isArray(p[0]) ? p : Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]));

// ---------- Malzeme ----------
const GLSL_BAS = `varying vec4 vKod; uniform float uCamiGece; float camiPz; float camiMt; vec3 camiIs;
float camiR(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float camiCz(float f, float en, float w) { return smoothstep(0.5 - en - w, 0.5 - en * 0.5, f); }`;
const GLSL_RENK = `camiPz = -1.; camiMt = 0.; camiIs = vec3(0.);
{ float T = floor(vKod.z + 0.5), e = vKod.w; vec2 q = vKod.xy, w = max(fwidth(q), vec2(1e-5)); vec3 D = diffuseColor.rgb; float f = max(w.x, w.y);
  if (T < 0.5) { D *= mix(0.84, 1., smoothstep(-0.2, 0.9, q.y)) * (0.97 + 0.06 * camiR(floor(q / 3.))); camiIs = D * e; }
  else if (T < 1.5) { vec2 b = vec2(q.x / 0.62 + 0.5 * mod(floor(q.y / 0.31), 2.), q.y / 0.31), g = abs(fract(b) - 0.5), wb = w / vec2(0.62, 0.31); float son = 1. - smoothstep(0.18, 0.6, max(wb.x, wb.y)), r = camiR(floor(b));
    D *= mix(1., 0.74 + 0.5 * r, son); D = mix(D, D * 0.55 + 0.1, max(camiCz(g.x, 0.03, wb.x), camiCz(g.y, 0.055, wb.y)) * son * 0.7); camiIs = D * e; }
  else if (T < 2.5) { float x = fract(q.x / 0.33), wx = w.x / 0.33, son = 1. - smoothstep(0.2, 0.7, wx); D *= mix(1., 0.84 + 0.34 * smoothstep(0., 0.14 + wx, x) * (1. - smoothstep(0.24, 0.4 + wx, x)), son); D *= 0.95 + 0.1 * camiR(floor(vec2(q.x / 1.1, 3.))); camiPz = 0.5; camiMt = 0.12; }
  else if (T < 3.5) { float g = abs(fract(q.x) - 0.5), son = 1. - smoothstep(0.15, 0.5, w.x), h = abs(fract(q.y / 1.3) - 0.5); D *= mix(1., 0.95 + 0.1 * camiR(floor(vec2(q.x, q.y / 1.3))), son); D *= 1. + son * (0.32 * camiCz(g, 0.04, w.x) - 0.1 * camiCz(h, 0.02, w.y / 1.3)); camiPz = 0.46; camiMt = 0.2; camiIs = D * e; }
  else if (T < 5.5) { float H = mod(e, 10.), k = floor(e / 10.), d = q.y > H - 1. ? length(vec2(q.x, q.y - H + 1.)) : abs(q.x), sv = 1. - smoothstep(1. - f, 1. + f, d), ic = (1. - smoothstep(0.78 - f, 0.78 + f, d)) * smoothstep(0.13 - f, 0.13 + f, q.y), son = 1. - smoothstep(0.06, 0.25, f);
    vec3 S = mix(D * 1.1, vec3(0.6, 0.56, 0.48), step(D.r, 0.35)); D = mix(D, S, sv);
    if (T < 4.5) { float kl = (1. - smoothstep(0.035, 0.035 + f, min(abs(q.x), abs(fract(q.y / 0.62 + 0.5) - 0.5) * 0.62))) * son; vec3 cam = vec3(0.028, 0.036, 0.045) + 0.05 * smoothstep(0.3, 1., q.y / H); D = mix(D, mix(cam, vec3(0.5, 0.49, 0.46), kl), ic); camiPz = mix(0.86, 0.14, ic * (1. - kl)); camiIs = ic * (1. - 0.75 * kl) * k / 9. * vec3(1., 0.66, 0.3); }
    else { vec3 A = k < 0.5 ? vec3(0.09, 0.04, 0.022) : k < 1.5 ? vec3(0.2, 0.055, 0.035) : k < 2.5 ? vec3(0.07, 0.13, 0.11) : vec3(0.55); vec2 p = vec2(abs(abs(q.x) - 0.39), abs(fract(q.y / 0.95) - 0.5)); float pn = max(camiCz(1. - 2. * p.x - 0.5, 0.0, 0.) * 0., max(1. - smoothstep(0.02, 0.02 + f, abs(q.x)), smoothstep(0.27 - f, 0.3, p.x) * 0.5 + smoothstep(0.38 - f, 0.42, p.y) * 0.5)); D = mix(D, A * (1.25 - 0.6 * pn * son), ic); camiPz = mix(0.86, 0.55, ic); } }
  else if (T < 6.5) { float t = mod(floor(q.x), 2.), g = abs(fract(q.x) - 0.5), son = 1. - smoothstep(0.2, 0.7, w.x); D = mix(D, vec3(0.27, 0.235, 0.2), t * 0.75); D *= 1. - 0.3 * camiCz(g, 0.04, w.x) * son; }
  else if (T < 7.5) { float x = abs(fract(q.x / 0.24) - 0.5), wx = w.x / 0.24, son = 1. - smoothstep(0.25, 0.8, wx); D *= mix(0.78, 1. - 0.62 * (1. - smoothstep(0.2, 0.26 + wx, x)) * smoothstep(0.16, 0.24, q.y) * (1. - smoothstep(0.78, 0.86, q.y)), son); camiIs = D * e; }
  else if (T < 8.5) { camiIs = D * e; }
  else if (T < 9.5) { vec2 b = q / vec2(0.6, 0.4), g = abs(fract(b) - 0.5), wb = w / vec2(0.6, 0.4), B = floor(q / 3.6); float son = 1. - smoothstep(0.15, 0.5, max(wb.x, wb.y)); D *= mix(1., 0.86 + 0.24 * camiR(floor(b)), son); D *= 0.94 + 0.12 * camiR(B); D *= 1. - 0.28 * son * max(camiCz(g.x, 0.03, wb.x), camiCz(g.y, 0.04, wb.y)); camiPz = 0.8; }
  else if (T < 10.5) { D *= 0.72 + 0.3 * camiR(floor(q / 0.9)) + 0.3 * camiR(floor(q / 0.23)) * (1. - smoothstep(0.1, 0.5, f)); camiPz = 0.97; }
  else if (T < 11.5) { float H = mod(e, 10.), k = floor(e / 10.), r = min(1. - abs(q.x), min(q.y, H - q.y)), ic = smoothstep(0.15 - f, 0.15 + f, r), kl = 1. - smoothstep(0.045, 0.045 + f, min(abs(q.x), abs(q.y - H * 0.7))); vec3 cam = vec3(0.03, 0.038, 0.048) + 0.05 * q.y / H; D = mix(vec3(0.62, 0.61, 0.58), cam, ic * (1. - kl)); camiPz = mix(0.7, 0.14, ic); camiIs = ic * (1. - kl) * k / 9. * vec3(1., 0.72, 0.4); }
  else if (T < 13.5) { float y = fract(q.y), son = 1. - smoothstep(0.2, 0.7, w.y); D *= mix(0.88, mix(0.68, 1., smoothstep(0.3 - w.y, 0.3 + w.y, y)), son); camiPz = 0.5; }
  else { vec2 b = q / vec2(1.2, 0.6), g = abs(fract(b) - 0.5), wb = w / vec2(1.2, 0.6); float son = 1. - smoothstep(0.15, 0.5, max(wb.x, wb.y)); D *= 0.94 + 0.1 * camiR(floor(b)); D *= 1. - 0.18 * son * max(camiCz(g.x, 0.015, wb.x), camiCz(g.y, 0.025, wb.y)); camiPz = 0.5; }
  diffuseColor.rgb = D; }`;
let ortak = null;
function malzemeler(mobil) {
  if (ortak?.mobil === mobil) return ortak;
  const uGece = { value: 0 }, yap = (oz) => { const m = AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, ...oz }); m.userData.outlineParameters = { visible: false }; return m; };
  const m = yap({ vertexColors: true }), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m); m.name = 'patnos_cami';
  m.onBeforeCompile = (s, r) => {
    once?.call(m, s, r); s.uniforms.uCamiGece = uGece;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKod; varying vec4 vKod;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKod = aKod;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL_BAS}`).replace('#include <color_fragment>', `#include <color_fragment>\n${GLSL_RENK}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (camiPz >= 0.) roughnessFactor = camiPz;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, camiMt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += camiIs * uCamiGece;');
  };
  m.customProgramCacheKey = () => anahtar() + '|patnos-cami-1';
  // parmaklık: dik ve yatay ince demirler, saydam doku (0,8 m × 1,1 m'lik göz)
  const n = 128, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dik = i % 16 < 2, yat = j % 25 < 2 || j < 4 || j > 123, k = (j * n + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = dik || yat ? 255 : 0; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = mobil ? 1 : 4; t.needsUpdate = true;
  const kafes = yap({ color: '#17191b', map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }); kafes.name = 'patnos_cami_kafes';
  return (ortak = { mobil, m, kafes, uGece });
}

// ---------- Örgü ve yerel çerçeve ----------
const RENK = new Map(), renkAl = (h) => { let c = RENK.get(h); if (!c) { const q = new THREE.Color(h); RENK.set(h, (c = [q.r, q.g, q.b])); } return c; };
class Orgu {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  // N: dışbükey çokgen; dis: yüzün baktığı yön (sırayı kendisi düzeltir); q: köşe başına (x, y) kodu, verilmezse yüzeyin metresi; ek: sayı ya da köşe başına
  cok(N, renk, dis, { nk = null, tip = SIVA, q = null, ek = 0, O = [0, 0, 0] } = {}) {
    const a = N[0], g = [0, 0, 0]; for (let k = 1; k + 1 < N.length; k++) { const b = N[k], c = N[k + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; g[0] += u[1] * v[2] - u[2] * v[1]; g[1] += u[2] * v[0] - u[0] * v[2]; g[2] += u[0] * v[1] - u[1] * v[0]; }
    const l = Math.hypot(...g); if (l < 1e-7) return; const ters = g[0] * dis[0] + g[1] * dis[1] + g[2] * dis[2] < 0, [nx, ny, nz] = g.map((v) => (ters ? -v : v) / l), k0 = this.p.length / 3, r = renkAl(renk), hl = Math.hypot(nx, nz) || 1, hx = nz / hl, hz = -nx / hl;
    N.forEach((v, i) => {
      this.p.push(v[0], v[1], v[2]); this.n.push(...(nk ? nk[i] : [nx, ny, nz])); this.c.push(...r); const dx = v[0] - O[0], dy = v[1] - O[1], dz = v[2] - O[2];
      const X = q ? q[i][0] : Math.abs(ny) > 0.97 ? dx : dx * hx + dz * hz, Y = q ? q[i][1] : Math.abs(ny) > 0.97 ? dz + 500 : Math.abs(ny) < 0.3 ? dy : dx * ny * hz + dy * (nz * hx - nx * hz) - dz * ny * hx + 500;
      this.k.push(X, Y, tip, Array.isArray(ek) ? ek[i] : ek);
    });
    for (let k = 1; k + 1 < N.length; k++) this.i.push(k0, k0 + (ters ? k + 1 : k), k0 + (ters ? k : k + 1));
  }
  geo([ox, oy, oz], uv = false) {
    const g = new THREE.BufferGeometry(), P = new Float32Array(this.p); for (let i = 0; i < P.length; i += 3) { P[i] -= ox; P[i + 1] -= oy; P[i + 2] -= oz; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.k.filter((_, i) => i % 4 < 2), 2)); else { g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aKod', new THREE.Float32BufferAttribute(this.k, 4)); }
    g.computeBoundingSphere(); return g;
  }
}
// Yerel çerçeve: u doğuya, v güneye, y çerçevenin kotundan yukarı. Noktalar [u, v, y], yönler [du, dv, dy].
function cerceve(S, [ox, oz], aci, Y0, G = S.G) {
  const r = (aci * Math.PI) / 180, a = Math.cos(r), b = Math.sin(r);
  return { S, G, O: [ox, Y0, oz], Y0, mobil: S.mobil, a, b, W: (u, v) => [ox + a * u - b * v, oz + b * u + a * v], P: (u, v, y) => [ox + a * u - b * v, Y0 + y, oz + b * u + a * v], D: (u, v, y = 0) => [a * u - b * v, y, b * u + a * v], ic: (x, z) => [a * (x - ox) + b * (z - oz), -b * (x - ox) + a * (z - oz)] };
}
const cok = (C, N, renk, dis, o = {}) => C.G.cok(N.map((p) => C.P(...p)), renk, C.D(...dis), { ...o, O: C.O, nk: o.nk ? o.nk.map((n) => C.D(...n)) : null });
const engel = (C, u0, v0, u1, v1, r = 0.12) => C.S.engel.push([...C.W(u0, v0), ...C.W(u1, v1), r]);
const engelKutu = (C, u0, v0, u1, v1, yon = 'KGDB') => { const r = 0.12; if (yon.includes('K')) engel(C, u0, v0 + r, u1, v0 + r); if (yon.includes('G')) engel(C, u0, v1 - r, u1, v1 - r); if (yon.includes('B')) engel(C, u0 + r, v0, u0 + r, v1); if (yon.includes('D')) engel(C, u1 - r, v0, u1 - r, v1); };
const YON = { K: [0, -1], G: [0, 1], D: [1, 0], B: [-1, 0] };
function kutu(C, u0, v0, u1, v1, y0, y1, renk, { tip = SIVA, ust = renk, ustTip = SIVA, yuz = 'KGDB', alt = false, ek = 0 } = {}) {
  if (u0 > u1) [u0, u1] = [u1, u0]; if (v0 > v1) [v0, v1] = [v1, v0];
  const K = { K: [u0, v0, u1, v0], G: [u0, v1, u1, v1], D: [u1, v0, u1, v1], B: [u0, v0, u0, v1] };
  for (const h of yuz) { const [a, b, c, d] = K[h]; cok(C, [[a, b, y0], [c, d, y0], [c, d, y1], [a, b, y1]], renk, [...YON[h], 0], { tip, ek }); }
  const q = (y) => [[u0, v0, y], [u1, v0, y], [u1, v1, y], [u0, v1, y]]; if (ust) cok(C, q(y1), ust, [0, 0, 1], { tip: ustTip }); if (alt) cok(C, q(y0), alt === true ? renk : alt, [0, 0, -1]);
}
// yüz: s boyunca, y yukarı, o dışarı; kenar K G D B ya da açı
const yuz = (k, c) => { const n = YON[k]; return { n, t: n[0] ? [0, 1] : [1, 0], p: (s, y, o = 0) => (n[0] ? [c + n[0] * o, s, y] : [s, c + n[1] * o, y]) }; };
const yuzA = (u, v, t, R) => { const c = Math.cos(t), s = Math.sin(t); return { n: [c, s], t: [-s, c], p: (e, y, o = 0) => [u + c * (R + o) - s * e, v + s * (R + o) + c * e, y] }; };
const dort = (C, F, s0, s1, y0, y1, renk, o = 0.04, ek = {}) => cok(C, [F.p(s0, y0, o), F.p(s1, y0, o), F.p(s1, y1, o), F.p(s0, y1, o)], renk, [...F.n, 0], ek);
// kemerli ya da dikdörtgen açıklık (tek dörtgen): s orta, y alt, w × h; k: gece parlaklığı 0–9 (kapıda renk)
const acik = (C, F, s, y, w, h, renk, { tip = KEMER, k, o = 0.04 } = {}) => { const H = Math.min(9.9, h / (w / 2)), g = k ?? (C.S.ras() < 0.6 ? 3 + Math.floor(C.S.ras() * 3) : 1); dort(C, F, s - w / 2, s + w / 2, y, y + h, renk, o, { tip, q: [[-1, 0], [1, 0], [1, H], [-1, H]], ek: H + 10 * g }); };
const sira = (C, F, s0, s1, n, y, w, h, renk, ek) => { for (let i = 0; i < n; i++) acik(C, F, n > 1 ? s0 + ((s1 - s0) * i) / (n - 1) : (s0 + s1) / 2, y, w, h, renk, ek); };
function silindir(C, u, v, y0, y1, r0, r1, n, renk, { a0 = 0, a1 = T2, duz = false, tip = SIVA, dilim = 0, ek = 0 } = {}) {
  const da = (a1 - a0) / n, eg = (r0 - r1) / (y1 - y0 || 1e-3), nl = Math.hypot(1, eg), nr = (t) => [Math.cos(t) / nl, Math.sin(t) / nl, eg / nl], p = (t, r, y) => [u + Math.cos(t) * r, v + Math.sin(t) * r, y], R = Math.max(r0, r1), e0 = Array.isArray(ek) ? ek[0] : ek, e1 = Array.isArray(ek) ? ek[1] : ek;
  for (let i = 0; i < n; i++) {
    const a = a0 + da * i, b = a + da, m = (a + b) / 2, x0 = dilim ? (i * dilim) / n : a * R, x1 = dilim ? ((i + 1) * dilim) / n : b * R, h0 = tip === KORKULUK ? 0 : y0, h1 = tip === KORKULUK ? 1 : y1;
    if (r1 > 1e-3) cok(C, [p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1)], renk, [Math.cos(m), Math.sin(m), eg], { tip, q: [[x0, h0], [x1, h0], [x1, h1], [x0, h1]], ek: [e0, e0, e1, e1], nk: duz ? null : [nr(a), nr(b), nr(b), nr(a)] });
    else cok(C, [p(a, r0, y0), p(b, r0, y0), [u, v, y1]], renk, [Math.cos(m), Math.sin(m), eg], { tip, q: [[x0, h0], [x1, h0], [(x0 + x1) / 2, h1]], ek: [e0, e0, e1], nk: duz ? null : [nr(a), nr(b), nr(m)] });
  }
}
const tabla = (C, u, v, y, r, n, renk, yon = 1, tip = SIVA, { a0 = 0, a1 = T2, ek = 0 } = {}) => cok(C, Array.from({ length: n + (a1 - a0 < T2 - 0.01 ? 1 : 0) }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return [u + Math.cos(t) * r, v + Math.sin(t) * r, y]; }), renk, [0, 0, yon], { tip, ek });
function kubbe(C, u, v, y, r, h, renk, { n = 12, m = 4, a0 = 0, a1 = T2, dilim = 16, ek = 0 } = {}) {
  const da = (a1 - a0) / n, L = (dilim * (a1 - a0)) / T2, p = (t, f) => [u + Math.cos(t) * Math.cos(f) * r, v + Math.sin(t) * Math.cos(f) * r, y + Math.sin(f) * h], nk = (t, f) => { const a = Math.cos(f) / r, b = Math.sin(f) / h, l = Math.hypot(a, b); return [(Math.cos(t) * a) / l, (Math.sin(t) * a) / l, b / l]; }, yay = (Math.PI / 2) * ((r + h) / 2);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const f0 = (j / m) * (Math.PI / 2), f1 = ((j + 1) / m) * (Math.PI / 2), a = a0 + da * i, b = a + da, x0 = (L * i) / n, x1 = (L * (i + 1)) / n, y0 = (yay * j) / m, y1 = (yay * (j + 1)) / m, son = j === m - 1, orta = (a + b) / 2;
    cok(C, son ? [p(a, f0), p(b, f0), [u, v, y + h]] : [p(a, f0), p(b, f0), p(b, f1), p(a, f1)], renk, [Math.cos(orta), Math.sin(orta), 0.6], { tip: KURSUN, ek, q: son ? [[x0, y0], [x1, y0], [(x0 + x1) / 2, y1]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], nk: son ? [nk(a, f0), nk(b, f0), [0, 0, 1]] : [nk(a, f0), nk(b, f0), nk(b, f1), nk(a, f1)] });
  }
}
const ALTIN = '#c8983a';
// küre lamba: y alt nokta
const kure = (C, u, v, y, r, n, renk, ek) => { const o = { tip: ISIK, ek }; silindir(C, u, v, y, y + r * 0.5, r * 0.35, r * 0.87, n, renk, o); silindir(C, u, v, y + r * 0.5, y + r * 1.5, r * 0.98, r * 0.98, n, renk, o); silindir(C, u, v, y + r * 1.5, y + r * 2, r * 0.87, 0, n, renk, o); };
// alem: ince mil, boğum ve (yakın camilerde) hilal
function alem(C, u, v, y, h, { hilal = 0, renk = ALTIN } = {}) {
  const r = h * 0.09; if (C.mobil) { silindir(C, u, v, y, y + h, r, 0, 3, renk); return; }
  silindir(C, u, v, y, y + h, r * 0.5, 0, 4, renk); silindir(C, u, v, y + h * 0.08, y + h * 0.26, r * 0.5, r * 1.6, 5, renk); silindir(C, u, v, y + h * 0.26, y + h * 0.42, r * 1.6, 0.02, 5, renk);
  if (hilal) for (const s of [-1, 1]) for (let i = 0; i < hilal; i++) { const R = h * 0.2, q = (t, k) => { const a = -Math.PI / 2 + (t - 0.5) * 5.1, e = k ? 0.98 : 1; return [u + Math.cos(a) * R * (k ? 0.74 : 1) * e, v, y + h * 0.88 + (k ? R * 0.24 : 0) + Math.sin(a) * R * (k ? 0.74 : 1)]; }; cok(C, [q(i / hilal, 0), q((i + 1) / hilal, 0), q((i + 1) / hilal, 1), q(i / hilal, 1)], renk, [0, s, 0]); }
}
// kırma dam: saçak, alın tahtası, dört eğim
function kirma(C, u0, v0, u1, v1, y, yuk, renk, { sacak = 0.5, alin = '#8d8a84', kal = 0.2, tip = SAC, alt = true } = {}) {
  const a = u0 - sacak, b = v0 - sacak, c = u1 + sacak, d = v1 + sacak, uzun = c - a >= d - b, g = Math.min(c - a, d - b) / 2, um = (a + c) / 2, vm = (b + d) / 2, A = uzun ? [a + g, vm, y + yuk] : [um, b + g, y + yuk], B = uzun ? [c - g, vm, y + yuk] : [um, d - g, y + yuk], K = [[a, b, y], [c, b, y], [c, d, y], [a, d, y]], o = { tip };
  cok(C, uzun ? [K[0], K[1], B, A] : [K[0], K[1], A], renk, [0, -1, 1], o); cok(C, uzun ? [K[2], K[3], A, B] : [K[2], K[3], B], renk, [0, 1, 1], o); cok(C, uzun ? [K[1], K[2], B] : [K[1], K[2], B, A], renk, [1, 0, 1], o); cok(C, uzun ? [K[3], K[0], A] : [K[3], K[0], A, B], renk, [-1, 0, 1], o);
  if (kal) kutu(C, a, b, c, d, y - kal, y, alin, { ust: null, alt });
}
// piramit başlık (kule ve sütun başlarının kurşun örtüsü)
function baslik(C, u0, v0, u1, v1, y, yuk, renk, sacak = 0.2, kal = 0.14) { if (u0 > u1) [u0, u1] = [u1, u0]; if (v0 > v1) [v0, v1] = [v1, v0]; const a = u0 - sacak, b = v0 - sacak, c = u1 + sacak, d = v1 + sacak, t = [(a + c) / 2, (b + d) / 2, y + kal + yuk], K = [[a, b], [c, b], [c, d], [a, d]].map((q) => [...q, y + kal]); kutu(C, a, b, c, d, y, y + kal, renk, { ust: null, alt: !C.mobil }); K.forEach((q, i) => { const s = K[(i + 1) % 4]; cok(C, [q, s, t], renk, [(q[0] + s[0]) / 2 - t[0], (q[1] + s[1]) / 2 - t[1], 1], { tip: SAC }); }); }
// kemer dizisi: L = [{ s, r, y, a, b }] (kemer ortası, yarıçapı, üzengi kotu, gözün iki ucu); üstü yUst'e kadar duvar
function kemerler(C, F, L, { ust, kal, renk, ic = renk, n = C.mobil ? 6 : 12, tas = 0, arka = true }) {
  const D = (ds, dn, dy) => [F.t[0] * ds + F.n[0] * dn, F.t[1] * ds + F.n[1] * dn, dy];
  for (const { s, r, y, a, b } of L) {
    for (const [p, q] of [[a, s - r], [s + r, b]]) if (q - p > 0.02) { dort(C, F, p, q, y, ust, renk, 0); if (arka) cok(C, [F.p(p, y, -kal), F.p(q, y, -kal), F.p(q, ust, -kal), F.p(p, ust, -kal)], ic, D(0, -1, 0)); cok(C, [F.p(p, y, 0), F.p(q, y, 0), F.p(q, y, -kal), F.p(p, y, -kal)], renk, [0, 0, -1]); }
    for (let i = 0; i < n; i++) {
      const k = (j, R = r) => { const t = Math.PI * (1 - j / n); return [s + Math.cos(t) * R, y + Math.sin(t) * R]; }, A = k(i), B = k(i + 1), m = Math.PI * (1 - (i + 0.5) / n);
      cok(C, [F.p(...A, 0), F.p(...B, 0), F.p(B[0], ust, 0), F.p(A[0], ust, 0)], renk, D(0, 1, 0)); if (arka) cok(C, [F.p(...A, -kal), F.p(...B, -kal), F.p(B[0], ust, -kal), F.p(A[0], ust, -kal)], ic, D(0, -1, 0));
      cok(C, [F.p(...A, 0), F.p(...B, 0), F.p(...B, -kal), F.p(...A, -kal)], ic, D(-Math.cos(m), 0, -Math.sin(m)));
      if (tas) { const E = k(i, r + 0.5), G = k(i + 1, r + 0.5), x0 = (i / n) * tas, x1 = ((i + 1) / n) * tas; cok(C, [F.p(...A, 0.05), F.p(...B, 0.05), F.p(...G, 0.05), F.p(...E, 0.05)], renk, D(0, 1, 0), { tip: ALMASIK, q: [[x0, 0], [x1, 0], [x1, 1], [x0, 1]] }); }
    }
  }
}
// kareden çokgene geçen minare pabucu
function pabuc(C, u, v, y0, y1, yari, r, n, renk, ek = 0) { const kare = (t) => { const k = yari / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [u + Math.cos(t) * k, v + Math.sin(t) * k, y0]; }, m = Math.ceil(n / 4) * 4, of = Math.PI / 4; for (let i = 0; i < m; i++) { const a = of + (i / m) * T2, b = of + ((i + 1) / m) * T2, c = (a + b) / 2; cok(C, [kare(a), kare(b), [u + Math.cos(b) * r, v + Math.sin(b) * r, y1], [u + Math.cos(a) * r, v + Math.sin(a) * r, y1]], renk, [Math.cos(c), Math.sin(c), 0.4], { ek }); } }
// minare: ky kaide yarısı, kh kaide tepesi, ph pabuç tepesi, r → r2 gövde, S şerefe kotları (korkuluk üstü), kul külah tabanı, uc külah ucu, boy alem ucu
function minare(C, u, v, o) {
  const { ky, kh, ph, r, r2 = r * 0.86, S, kul, uc, boy, renk, kr, n = C.mobil ? 6 : 8, taban = -1.2, kTip = SIVA, kRenk = renk, cik = 0.62, gTip = SIVA, hilal = 0, buyuk = false } = o, R = (y) => r + ((r2 - r) * (y - ph)) / (kul - ph);
  kutu(C, u - ky, v - ky, u + ky, v + ky, taban, kh, kRenk, { tip: kTip, ust: null }); pabuc(C, u, v, kh, ph, ky, r, n, renk);
  if (!C.mobil) { silindir(C, u, v, ph - 0.12, ph + 0.18, r + 0.13, r + 0.13, n, renk); tabla(C, u, v, ph + 0.18, r + 0.13, n, renk); }
  let y = ph; const duz = !buyuk;
  for (const s of S) {
    const a = s - 1.05, d = Math.min(1.5, cik * 1.9); silindir(C, u, v, y, a, R(y), R(a), n, renk, { duz, tip: gTip, ek: [0, 0.32] }); // gövde; tepesi şerefe ışığıyla aydınlanır
    if (buyuk && !C.mobil) { silindir(C, u, v, a - d, a - d * 0.5, R(a), R(a) + cik * 0.5, n, renk, { duz: true, ek: 0.3 }); silindir(C, u, v, a - d * 0.5, a, R(a) + cik * 0.5, R(a) + cik, n, renk, { duz: true, ek: 0.4 }); } else silindir(C, u, v, a - d, a, R(a), R(a) + cik, n, renk, { duz: true, ek: 0.35 });
    if (!C.mobil) silindir(C, u, v, a, a + 0.14, R(a) + cik + 0.06, R(a) + cik + 0.06, n, '#ffdfa6', { tip: ISIK, ek: 0.9 });
    silindir(C, u, v, a + (C.mobil ? 0 : 0.14), s, R(a) + cik, R(a) + cik, n, renk, { duz: true, tip: KORKULUK, ek: 0.35 }); if (!C.mobil) tabla(C, u, v, a + 0.3, R(a) + cik, n, renk); y = a;
  }
  silindir(C, u, v, y, kul, R(y), r2, n, renk, { duz, tip: gTip, ek: [0.35, 0.12] }); if (!C.mobil) { silindir(C, u, v, kul - 0.25, kul, r2 + 0.16, r2 + 0.16, n, renk); tabla(C, u, v, kul - 0.25, r2 + 0.16, n, renk, -1); }
  silindir(C, u, v, kul, uc, r2 + 0.2, 0, n, kr, { tip: buyuk ? KURSUN : SIVA, dilim: buyuk ? n : 0 }); alem(C, u, v, uc - 0.15, boy - uc + 0.15, { hilal }); engelKutu(C, u - ky, v - ky, u + ky, v + ky);
}
// basamaklar: kenar = basamağın indiği yönler, duvar = düz duvarla biten yönler
function merdiven(C, [u0, v0, u1, v1], y0, n, dy, t, kenar, renk, { duvar = '', dRenk = renk, alt = -1.2 } = {}) {
  const has = (h) => (kenar.includes(h) ? 1 : 0); { // yer alçaksa altına basamak eklenir
    const g = Math.min(...[[u0, v0], [(u0 + u1) / 2, v0], [u1, v0], [u0, (v0 + v1) / 2], [u1, (v0 + v1) / 2], [u0, v1], [u1, v1]].filter(([u, v]) => (v === v0 && has('K')) || (v === v1 && has('G')) || (u === u0 && has('B')) || (u === u1 && has('D'))).map((q) => C.S.Y(...C.W(...q)) - C.Y0)) - y0, e = alt < 0 ? kis(Math.ceil((-g - 0.12) / dy), 0, 7) : 0; u0 -= has('B') * t * e; v0 -= has('K') * t * e; u1 += has('D') * t * e; v1 += has('G') * t * e; y0 -= dy * e; n += e; }
  const R = (i) => [u0 + has('B') * t * i, v0 + has('K') * t * i, u1 - has('D') * t * i, v1 - has('G') * t * i];
  if (!C.mobil) for (let i = 0; i < n; i++) { const [a, b, c, d] = R(i); kutu(C, a, b, c, d, i ? y0 + dy * i : y0 + alt, y0 + dy * (i + 1), RIHT, { ust: renk, ustTip: i === n - 1 ? MERMER : SIVA, yuz: kenar }); if (duvar) kutu(C, a, b, c, d, i ? y0 + dy * i : y0 + alt, y0 + dy * (i + 1), dRenk, { ust: null, yuz: duvar }); }
  else {
    const A = R(0), B = R(n - 1), y1 = y0 + dy * n, K = { K: [[A[0], A[1]], [A[2], A[1]], [B[2], B[1]], [B[0], B[1]]], G: [[A[0], A[3]], [A[2], A[3]], [B[2], B[3]], [B[0], B[3]]], D: [[A[2], A[1]], [A[2], A[3]], [B[2], B[3]], [B[2], B[1]]], B: [[A[0], A[1]], [A[0], A[3]], [B[0], B[3]], [B[0], B[1]]] };
    for (const h of kenar) { const [a, b, c, d] = K[h]; cok(C, [[...a, y0], [...b, y0], [...c, y1], [...d, y1]], renk, [...YON[h], 0.5], { tip: BASAMAK, q: [[0, 0], [9, 0], [9, n], [0, n]] }); }
    for (const h of duvar) { const [a, b, c, d] = K[h]; cok(C, [[...a, y0 + alt], [...b, y0 + alt], [...b, y0], [...c, y1], [...d, y1], [...a, y0]], dRenk, [...YON[h], 0]); } cok(C, [[B[0], B[1], y1], [B[2], B[1], y1], [B[2], B[3], y1], [B[0], B[3], y1]], renk, [0, 0, 1], { tip: MERMER });
  }
  yuru(C, u0, v0, u1, v1, (u, v) => { const d = Math.min(...[...kenar].map((h) => (h === 'K' ? v - v0 : h === 'G' ? v1 - v : h === 'D' ? u1 - u : u - u0))); return y0 + dy * Math.min(n, d / t + 0.5); });
}
// yürünen yüzey: yerel dikdörtgen, f(u, v) → yerel kot
const yuru = (C, u0, v0, u1, v1, f) => C.S.yuru.push({ K: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((q) => C.W(...q)), f: (x, z) => { const [u, v] = C.ic(x, z); return u < u0 || u > u1 || v < v0 || v > v1 ? null : C.Y0 + f(u, v); } });

// ---------- Araziye serilen döşeme ----------
const kirp = (P, a, b, c) => { const N = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c; if (d >= 0) N.push(p); if (d >= 0 !== e >= 0) { const t = d / (d - e); N.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return N; };
// P: dünya çokgeni; aci: döşemenin yönü; bos(x, z): atlanacak yerler
function doseme(S, P, aci, e, renk, tip, adim, bos = null) {
  const m = P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]), C = cerceve(S, m, aci, 0), L = P.map((q) => C.ic(...q)), u0 = Math.min(...L.map((q) => q[0])), u1 = Math.max(...L.map((q) => q[0])), v0 = Math.min(...L.map((q) => q[1])), v1 = Math.max(...L.map((q) => q[1])), nu = Math.max(1, Math.round((u1 - u0) / adim)), nv = Math.max(1, Math.round((v1 - v0) / adim)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = u0 + du * i, b = v0 + dv * j; let Q = kirp(kirp(kirp(kirp(L, 1, 0, a), -1, 0, -a - du), 0, 1, b), 0, -1, -b - dv); if (Q.length < 3) continue; Q = Q.filter((q, k) => { const o = Q[(k + 1) % Q.length]; return Math.hypot(o[0] - q[0], o[1] - q[1]) > 1e-3; }); if (Q.length < 3 || (bos && Q.every((q) => bos(...C.W(...q))))) continue; const N = Q.map((q) => C.W(...q)).map(([x, z]) => [x, S.Y(x, z) + e, z]); S.G.cok(N, renk, [0, 1, 0], { tip, q: Q }); }
}
// iki dünya noktası arasında alçak duvar ya da bordür
function serit(S, A, B, en, h, renk, { tip = SIVA, alt = -0.6, adim = 8, ust = renk, eng = true } = {}) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / adim)), aci = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI; for (let i = 0; i < n; i++) { const p = [0, 1].map((k) => [A[0] + ((B[0] - A[0]) * (i + k)) / n, A[1] + ((B[1] - A[1]) * (i + k)) / n]), y = p.map((q) => S.Y(...q)), C = cerceve(S, p[0], aci, y[0]), d = y[1] - y[0], L = l / n; for (const s of [-1, 1]) cok(C, [[0, (s * en) / 2, alt], [L, (s * en) / 2, alt + d], [L, (s * en) / 2, h + d], [0, (s * en) / 2, h]], renk, [0, s, 0], { tip }); cok(C, [[0, -en / 2, h], [L, -en / 2, h + d], [L, en / 2, h + d], [0, en / 2, h]], ust, [0, 0, 1]); } if (eng) S.engel.push([...A, ...B, en / 2]); }

// ---------- 1. Büyük cami ----------
const KREM = '#d3c8b4', KREM2 = '#ddd3c0', KOYU = '#303338', KUBBE = '#393d44', MERMER_R = '#c6cbc3', RIHT = '#8d958f';
function buyukCami(S) {
  const on = [BUYUK.O[0] + Math.sin((BUYUK.aci * Math.PI) / 180) * 13, BUYUK.O[1] - Math.cos((BUYUK.aci * Math.PI) / 180) * 13], C = cerceve(S, BUYUK.O, BUYUK.aci, S.Y(...on) + 0.05), M = C.mobil, T = -2.2, d = { ust: KOYU, ustTip: SAC };
  const kapak = (u0, v0, u1, v1, y, k = 0.35) => kutu(C, u0 - 0.35, v0 - 0.35, u1 + 0.35, v1 + 0.35, y, y + k, KOYU, { ustTip: SAC, alt: M ? false : KREM });
  // son cemaat yeri: döşeme, kemerler, sütunlar, tavan, dam ve kubbeler
  kutu(C, -15.4, 0, 15.4, 8, T, 2.7, KREM, { ust: '#cfcabd', ustTip: MERMER, yuz: 'KDB' }); yuru(C, -15.4, -0.6, 15.4, 8, () => 2.7);
  const FK = yuz('K', 0), FO = yuz('K', -0.5);
  for (const s of [-1, 1]) { kemerler(C, FK, [{ s: s * 7.8, r: 2.05, y: 7, a: s > 0 ? 5.2 : -10, b: s > 0 ? 10 : -5.2 }, { s: s * 12.6, r: 2.05, y: 7, a: s > 0 ? 10 : -15.4, b: s > 0 ? 15.4 : -10 }], { ust: 10.8, kal: 0.75, renk: KREM, tas: 15 }); kemerler(C, yuz(s > 0 ? 'D' : 'B', s * 15.4), [{ s: 2.75, r: 1.85, y: 7, a: 0, b: 4.9 }], { ust: 10.8, kal: 0.75, renk: KREM, tas: 13 }); sira(C, FK, s * 6.9, s * 13.6, 3, 0.45, 1.35, 1.25, KREM, { tip: PENCERE, k: 2 }); }
  kemerler(C, FO, [{ s: 0, r: 4.25, y: 7.5, a: -5.2, b: 5.2 }], { ust: 12.9, kal: 0.9, renk: KREM, n: M ? 10 : 20, tas: 29 }); for (const s of [-1, 1]) kutu(C, s * 5.2, -0.5, s * 4.6, 8, 10.8, 12.9, KREM, { ust: null, yuz: 'DB' }); if (!M) for (const s of [-1, 1]) kutu(C, s * 5.2, -0.5, s * 5.18, 0, 7.5, 10.8, KREM, { ust: null, yuz: s > 0 ? 'D' : 'B' });
  cok(C, [[-15.4, 0.7, 10.6], [-4.6, 0.7, 10.6], [-4.6, 8, 10.6], [-15.4, 8, 10.6]], '#cfc5b2', [0, 0, -1], { ek: 0.35 }); cok(C, [[4.6, 0.7, 10.6], [15.4, 0.7, 10.6], [15.4, 8, 10.6], [4.6, 8, 10.6]], '#cfc5b2', [0, 0, -1], { ek: 0.35 }); cok(C, [[-4.6, 0.3, 12.7], [4.6, 0.3, 12.7], [4.6, 8, 12.7], [-4.6, 8, 12.7]], '#cfc5b2', [0, 0, -1], { ek: 0.35 });
  const nS = M ? 6 : 10, sutun = (u, v, y, r) => { silindir(C, u, v, 2.7, y - 0.75, r, r * 0.88, nS, '#d9d5ca'); silindir(C, u, v, y - 0.75, y, r * 0.88, r * 1.55, M ? 4 : 8, '#d9d5ca', { duz: true }); if (!M) kutu(C, u - r * 1.35, v - r * 1.35, u + r * 1.35, v + r * 1.35, 2.7, 3, '#d9d5ca'); engel(C, u, v, u, v, r + 0.1); };
  for (const s of [-1, 1]) { sutun(s * 15, 0.38, 7, 0.32); sutun(s * 10, 0.38, 7, 0.36); sutun(s * 5.5, 0.38, 7, 0.32); sutun(s * 4.72, -0.05, 7.5, 0.36); }
  // sütun araları korkuluk
  for (const s of [-1, 1]) { for (const [a, b] of [[5.8, 9.6], [10.4, 14.6]]) kutu(C, s * a, 0.28, s * b, 0.46, 2.7, 3.55, '#d5cfc1', { tip: SIVA, yuz: 'KG' }); kutu(C, s * 15.1, 0.7, s * 14.9, 4.9, 2.7, 3.55, '#d5cfc1', { yuz: 'DB' }); engel(C, s * 5.4, 0.35, s * 15.3, 0.35, 0.15); engel(C, s * 15.1, 0.3, s * 15.1, 5, 0.15); }
  const FD = yuz('K', 8); kutu(C, -2.9, 7.75, 2.9, 8, 2.7, 9.8, KREM2, { yuz: 'KDB' }); acik(C, yuz('K', 7.75), 0, 2.7, 3.1, 5.4, KREM2, { tip: KAPI_T, k: 0 }); for (const s of [-1, 1]) { for (const u of [3.9, 7.8, 12.6]) { acik(C, FD, s * u, 3.8, 1.35, 1.75, KREM, { tip: PENCERE, k: 5 }); if (!M) acik(C, FD, s * u, 8.1, 1.05, 1.5, KREM, { k: 4 }); } }
  engel(C, -15.4, 7.85, 15.4, 7.85);
  for (const s of [-1, 1]) { kutu(C, s * 5.2, -0.5, s * 15.9, 8, 10.8, 11.1, KOYU, { ustTip: SAC, alt: M ? false : KREM }); if (!M) kutu(C, s * 5.2, -0.1, s * 15.5, 0, 10.5, 10.8, KREM2, { yuz: s > 0 ? 'KD' : 'KB' }); }
  kirma(C, -5.2, -0.5, 5.2, 8, 13.05, 0.95, KOYU, { sacak: 0.45, alin: KOYU, kal: 0.22 });
  const kb = (u, v, y, r, h, n, m, ek = {}) => { silindir(C, u, v, y - 0.5, y, r + 0.12, r + 0.12, n, KOYU, { duz: true }); kubbe(C, u, v, y, r, h, KUBBE, { n, m, dilim: n, ...ek }); alem(C, u, v, y + h - 0.05, r * 0.38 + 0.35); }, kN = M ? 8 : 16, kM = M ? 2 : 4;
  kb(0, 4, 13.6, 2.75, 2.1, kN, kM); for (const s of [-1, 1]) { kb(s * 7.8, 3.8, 11.5, 2, 1.8, M ? 6 : 14, kM); kb(s * 12.6, 3.8, 11.5, 2, 1.8, M ? 6 : 14, kM); }
  // gövde ve üstteki kademeler
  kutu(C, -13.6, 8, 13.6, 41, T, 13.3, KREM, { ...d, yuz: M ? 'KGDB' : 'KGDB' }); kapak(-13.6, 8, 13.6, 41, 13.3, 0.3);
  const ayna = (f) => { for (const s of [-1, 1]) f(s); }, GV = 28.2;
  ayna((s) => {
    const D = s > 0 ? 'D' : 'B', X = (u) => s * u, ke = (u0, v0, u1, v1, y0, y1, o = {}) => kutu(C, X(u0), v0, X(u1), v1, y0, y1, KREM, { ust: null, yuz: 'KG' + D, ...o }), F = (u) => yuz(D, X(u));
    // kuzey ucu, 1. kule, revaklı kanat, 2. kule, güney ucu
    ke(13.6, 9.3, 17.2, 13, T, 10.6); baslik(C, X(13.4), 9.3, X(17.2), 13, 10.6, 0.9, KOYU, 0.35); ke(13.6, 13, 19, 15.6, T, 14.2); baslik(C, X(13.6), 13, X(19), 15.6, 14.2, 0.8, KOYU, 0.3);
    ke(13.6, 15.6, 18.2, 28.4, T, 10.2, { yuz: D }); cok(C, [[X(18.8), 15.6, 10.1], [X(18.8), 28.4, 10.1], [X(13.6), 28.4, 12.1], [X(13.6), 15.6, 12.1]], KOYU, [s, 0, 3], { tip: SAC }); kutu(C, X(18.2), 15.6, X(18.8), 28.4, 9.9, 10.1, KOYU, { ust: null, yuz: D, alt: M ? false : KREM });
    ke(13.6, 28.4, 19.6, 31.2, T, 14.6); baslik(C, X(13.6), 28.4, X(19.6), 31.2, 14.6, 0.8, KOYU, 0.3); ke(13.6, 31.2, 17.8, 40.5, T, 10.4); kirma(C, Math.min(X(13), X(17.8)), 31.2, Math.max(X(13), X(17.8)), 40.5, 10.6, 1.2, KOYU, { sacak: 0.45, alin: KOYU });
    // pencereler
    const R = F(18.2), P = { tip: PENCERE }, cs = (i, n, a, b) => a + ((b - a) * (i + 0.5)) / n;
    for (let i = 0; i < 6; i++) { const v = cs(i, 6, 16.2, 27.8); acik(C, R, v, 7.9, 0.85, 1.35, KREM, P); acik(C, R, v, 3.9, 1.35, 3.1, KREM2, { k: 3 }); if (!M && i !== 2 && i !== 3) acik(C, R, v, 1.2, 0.95, 1.4, KREM, P); }
    if (!M) kutu(C, X(18.2), 16.1, X(18.45), 27.9, 3.5, 3.85, KREM2, { yuz: 'KG' + D }); acik(C, R, 22, -0.75, 1.9, 2.9, KREM, { tip: KAPI_T, k: 0 }); kutu(C, X(18.2), 20.6, X(20), 23.4, 2.45, 2.65, KOYU, { ustTip: SAC, alt: M ? false : KREM, yuz: 'KG' + D }); if (!M) baslik(C, X(18.2), 20.6, X(20), 23.4, 2.65, 0.5, KOYU, 0.02, 0.02);
    for (const [u, v, n] of [[19, 14.3, 0], [19.6, 29.8, 0]]) { acik(C, F(u), v, 4.2, 0.75, 2.3, KREM, { k: 1 }); if (!M) { acik(C, F(u), v, 11.9, 0.7, 1.1, KREM, { ...P, k: 1 }); acik(C, F(u), v, 1, 0.75, 1.9, KREM, { k: 1 }); } }
    for (const y of [0.2, 3.5, 7.1]) { for (const v of [33.4, 38.2]) acik(C, F(17.8), v, y, 1.05, 1.6, KREM, P); if (!M) acik(C, yuz('G', 40.5), X(15.7), y, 1.05, 1.6, KREM, P); }
    acik(C, F(17.2), 11.2, 6.9, 0.8, 1.3, KREM, P); if (!M) acik(C, yuz('K', 9.3), X(15.9), 6.9, 0.8, 1.3, KREM, P);
    // yan kapılar: saçaklı, mermer sahanlığa açılır
    acik(C, F(17.2), 11.2, 2.7, 1.7, 2.6, KREM, { tip: KAPI_T, k: 0 }); acik(C, F(19), 14.3, 2.7, 0.001, 0.001, KREM); kutu(C, X(17.2), 9.7, X(19.1), 12.7, 5.7, 5.88, KOYU, { ustTip: SAC, alt: M ? false : KREM, yuz: 'KG' + D }); if (!M) baslik(C, X(17.2), 9.7, X(19.1), 12.7, 5.88, 0.5, KOYU, 0.02, 0.02);
    // gövdenin yan üst penceresi: üç kümede ortası yüksek kemerli pencereler
    if (!M) for (const v of [24.3, 28.2, 32.1]) for (const e of [-1, 0, 1]) acik(C, F(13.6), v + e * 0.95, e ? 12.05 : 12.05, e ? 0.5 : 0.62, e ? 0.85 : 1.15, KREM);
    // köşe kutuları ve kubbeleri
    for (const v of [16.7, 2 * GV - 16.7]) { const w = 2.75; kutu(C, X(8.2), v - w, X(13.7), v + w, 13.3, 14.6, KREM, { ust: null }); kapak(Math.min(X(8.2), X(13.7)), v - w, Math.max(X(8.2), X(13.7)), v + w, 14.6, 0.2); kb(X(10.95), v, 15, 2.3, 1.9, M ? 6 : 14, kM); if (!M) for (const [G, u] of [[yuz(D, X(13.7)), v], [yuz(v < GV ? 'K' : 'G', v + (v < GV ? -w : w)), X(10.95)]]) for (const e of [-1, 0, 1]) acik(C, G, u + e * 1, 13.35, 0.6, e ? 0.85 : 1.15, KREM); }
    // yan küçük kubbeler
    for (const [v, r, h] of [[24.2, 1.3, 1.1], [28.2, 2, 1.7], [32.2, 1.3, 1.1]]) kb(X(10.7), v, 14, r, h, M ? 6 : 12, M ? 2 : 3);
    // yarım kubbelerin iki yanındaki payanda blokları ve merkez küpün külahlı köşe kuleleri
    for (const g of [-1, 1]) { const vv = (v) => GV + g * (GV - v); kutu(C, X(6.1), vv(13.5), X(8.3), vv(16.4), 13.3, 15.5, KREM, { ust: null }); baslik(C, X(6.1), vv(13.5), X(8.3), vv(16.4), 15.5, 0.6, KOYU, 0.22); kutu(C, X(6.2), vv(17), X(8.7), vv(20.4), 13.3, 17.3, KREM, { ust: null }); baslik(C, X(6.2), vv(17), X(8.7), vv(20.4), 17.3, 0.6, KOYU, 0.22);
      const n = M ? 6 : 10; silindir(C, X(7.75), vv(20.6), 13.3, 19.2, 0.95, 0.95, n, KREM); silindir(C, X(7.75), vv(20.6), 19.2, 20.4, 1.2, 0, n, KOYU, { tip: SAC }); if (!M) tabla(C, X(7.75), vv(20.6), 19.2, 1.2, n, KREM, -1); }
  });
  // merkez küp: basamaklı kemer omuzları (dört yüz), yan yüzlerde pencereli kemer aynası
  const BM = [[7.7, 13.3, 17.2], [6.5, 17.2, 18.4], [5.3, 18.4, 19.4], [4.1, 19.4, 20.3], [2.7, 20.3, 20.9]]; for (const [w, y0, y1] of BM) { kutu(C, -w, 20.6, w, 35.8, y0, y1, KREM, { ust: null, yuz: 'KG' }); kutu(C, -7.7, GV - w, 7.7, GV + w, y0, y1, KREM, { ust: null, yuz: 'DB' }); }
  for (let i = 0; i < BM.length - 1; i++) { const [w, , y] = BM[i], x = BM[i + 1][0], t = i ? 0.15 : 0; /* en alt omuz yüzle sıfır: pencereli aynanın önünden çizgi geçmesin */ for (const s of [-1, 1]) { cok(C, [[s * x, 20.45, y + 0.02], [s * (w + t), 20.45, y + 0.02], [s * (w + t), 35.95, y + 0.02], [s * x, 35.95, y + 0.02]], KOYU, [0, 0, 1], { tip: SAC }); cok(C, [[-7.85, GV + s * x, y + 0.02], [7.85, GV + s * x, y + 0.02], [7.85, GV + s * (w + t), y + 0.02], [-7.85, GV + s * (w + t), y + 0.02]], KOYU, [0, 0, 1], { tip: SAC }); } }
  // basamakların dik yüzleri (kurşun kaplı): omuzlar dolu gövde olur, kasnağın altı köşelerde kapanır
  for (let i = 1; i < BM.length; i++) { const [w, y0, y1] = BM[i], o = { ust: null, tip: SAC }; kutu(C, -w, 20.6, w, 35.8, y0, y1 + 0.02, KOYU, { ...o, yuz: 'DB' }); kutu(C, -7.7, GV - w, 7.7, GV + w, y0, y1 + 0.02, KOYU, { ...o, yuz: 'KG' }); }
  cok(C, [[-7.8, GV - 2.7, 20.92], [7.8, GV - 2.7, 20.92], [7.8, GV + 2.7, 20.92], [-7.8, GV + 2.7, 20.92]], KOYU, [0, 0, 1], { tip: SAC }); cok(C, [[-2.7, 20.5, 20.92], [2.7, 20.5, 20.92], [2.7, 35.9, 20.92], [-2.7, 35.9, 20.92]], KOYU, [0, 0, 1], { tip: SAC });
  for (const h of ['D', 'B']) { const F = yuz(h, h === 'D' ? 7.7 : -7.7), n = M ? 8 : 18; for (let i = 0; i < n; i++) { const k = (j, r) => { const t = Math.PI * (1 - j / n); return [GV + Math.cos(t) * r, 13.9 + Math.sin(t) * r]; }; cok(C, [F.p(...k(i, 5.7), 0.1), F.p(...k(i + 1, 5.7), 0.1), F.p(...k(i + 1, 6.2), 0.1), F.p(...k(i, 6.2), 0.1)], KREM2, [...F.n, 0], { ek: 0.25 }); } sira(C, F, GV - 4.2, GV + 4.2, M ? 5 : 8, 14.6, 0.72, 1.35, KREM, { k: 5 }); sira(C, F, GV - 2.2, GV + 2.2, M ? 3 : 5, 16.9, 0.72, 1.35, KREM, { k: 5 }); }
  // yarım kubbeler
  for (const g of [-1, 1]) { const v = GV + g * 7.6, a0 = g < 0 ? Math.PI : 0, a1 = a0 + Math.PI, n = M ? 8 : 18; silindir(C, 0, v, 13.3, 15.75, 6, 6, n, KREM, { a0, a1 }); silindir(C, 0, v, 15.6, 15.85, 6.35, 6.35, n, KOYU, { a0, a1 }); if (!M) tabla(C, 0, v, 15.6, 6.35, n, KREM2, -1, SIVA, { a0, a1 }); kubbe(C, 0, v, 15.85, 6.25, 4.85, KUBBE, { n, m: M ? 3 : 6, a0, a1, dilim: 40 }); const p = M ? 7 : 13; for (let i = 0; i < p; i++) acik(C, yuzA(0, v, a0 + (Math.PI * (i + 0.5)) / p, 6 * Math.cos(Math.PI / n / 2)), 0, 14.05, 0.62, 1.3, KREM, { k: 5, o: 0.09 }); }
  // ana kubbe: pencereli kasnak, sekiz çift payanda, beyaz silme, kurşun kubbe, alem
  { const n = M ? 14 : 32, p = M ? 12 : 24; silindir(C, 0, GV, 19.3, 24, 7.05, 7.05, n, KREM2, { ek: 0.18 }); /* alt kenar omuzların (19,4) içine iner */ for (let i = 0; i < p; i++) acik(C, yuzA(0, GV, ((i + 0.5) / p) * T2, 7.05 * Math.cos(Math.PI / n)), 0, 21.35, 0.78, 1.9, KREM2, { k: 6, o: 0.1 });
    if (!M) for (let i = 0; i < 8; i++) { const F = ((i + 0.5) / 8) * T2; for (const e of [-0.09, 0.09]) { const t = F + e, [c, s] = [Math.cos(t), Math.sin(t)]; silindir(C, c * 7.45, GV + s * 7.45, 20.1, 23.5, 0.42, 0.42, 6, KREM2, { a0: t - 1.9, a1: t + 1.9 }); tabla(C, c * 7.45, GV + s * 7.45, 23.5, 0.55, 6, KOYU, 1); } }
    silindir(C, 0, GV, 23.8, 24.25, 7.5, 7.5, n, '#e9e4d8', { ek: 0.2 }); if (!M) { tabla(C, 0, GV, 23.8, 7.5, n, KREM2, -1); } silindir(C, 0, GV, 24.25, 24.5, 7.5, 6.95, n, KOYU, { tip: KURSUN, dilim: 40 }); kubbe(C, 0, GV, 24.4, 6.95, 4.8, KUBBE, { n, m: M ? 4 : 9, dilim: 48, ek: 0.05 }); alem(C, 0, GV, 29.1, 3.9, { hilal: M ? 0 : 10 }); }
  // minareler
  for (const s of [-1, 1]) minare(C, s * 15.4, 7, { ky: 2.15, kh: 9.6, ph: 15.1, r: 1.5, r2: 1.27, S: [30.9, 39.9], kul: 44, uc: 50.5, boy: 52.9, renk: KREM2, kr: '#1f252e', n: M ? 8 : 16, taban: T, cik: 0.72, hilal: M ? 0 : 8, buyuk: true });
  for (const s of [-1, 1]) { acik(C, yuz('K', 4.85), s * 15.4, 6.4, 0.6, 1, KREM2, { tip: PENCERE, k: 1 }); }
  // mermer merdivenler
  merdiven(C, [-10.8, -12.8, 10.8, 0], 0, 10, 0.15, 0.32, 'KDB', MERMER_R); merdiven(C, [-6.2, -3.4, 6.2, 0], 1.5, 8, 0.15, 0.3, 'KDB', MERMER_R, { alt: 0 });
  for (const s of [-1, 1]) { merdiven(C, s > 0 ? [17.2, 1.4, 28, 15.6] : [-28, 1.4, -17.2, 15.6], 0, 18, 0.15, 0.3, s > 0 ? 'KD' : 'KB', MERMER_R, { duvar: 'G', dRenk: KREM, alt: T }); engel(C, s * 19, 15.5, s * 27, 15.5, 0.15); engel(C, s * 17.2, 1.4, s * 17.2, 4.9, 0.1); }
  // çarpışma: gövde ve kanatların dış çizgisi
  for (const s of [-1, 1]) { const L = [[15.4, 9], [17.1, 9.3], [17.1, 13], [18.9, 13], [18.9, 15.5], [18.1, 15.6], [18.1, 28.4], [19.5, 28.4], [19.5, 31.2], [17.7, 31.2], [17.7, 40.4], [0, 40.9]]; for (let i = 1; i < L.length; i++) engel(C, s * L[i - 1][0], L[i - 1][1], s * L[i][0], L[i][1]); }
  // güney yüz: mihrap çıkıntısı ve pencereler
  silindir(C, 0, 41, T, 6.5, 1.9, 1.9, M ? 4 : 8, KREM, { a0: 0, a1: Math.PI }); silindir(C, 0, 41, 6.5, 7.6, 2.05, 0, M ? 4 : 8, KOYU, { a0: 0, a1: Math.PI, tip: SAC }); for (const s of [-1, 1]) for (const u of [4.6, 8.2, 11.6]) { acik(C, yuz('G', 41), s * u, 7.4, 1.3, 2.9, KREM); acik(C, yuz('G', 41), s * u, 2.6, 1.2, 2.1, KREM, { tip: PENCERE }); }
  S.lamba.push(C.P(0, 5, 9.5), C.P(-10, 4, 9), C.P(10, 4, 9), C.P(-24, 12, 6), C.P(24, 12, 6)); return C;
}

// ---------- Büyük caminin avlusu ----------
function avlu(S) {
  const M = S.mobil, C0 = cerceve(S, BUYUK.O, BUYUK.aci, 0), govde = (x, z) => { const [u, v] = C0.ic(x, z); return Math.abs(u) < 17 && v > 1 && v < 40; };
  doseme(S, AVLU, BUYUK.aci, 0.07, '#b6aa9b', DOSEME, M ? 12 : 6, govde);
  for (const P of CIM) { doseme(S, P, BUYUK.aci, 0.13, '#5a6a35', CIMEN, M ? 12 : 6); if (!M) P.forEach((q, i) => serit(S, q, P[(i + 1) % P.length], 0.16, 0.2, '#bdb7aa', { alt: -0.1, eng: false, adim: 9 })); }
  // çit boyunca yeşil şerit (kuzeydoğu ve doğu kenarı)
  const ic = (A, B, a, b, w) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-d[1], d[0]], q = (s, o) => [A[0] + d[0] * s + n[0] * o, A[1] + d[1] * s + n[1] * o]; doseme(S, [q(a, 0.6), q(l - b, 0.6), q(l - b, w), q(a, w)], (Math.atan2(d[1], d[0]) * 180) / Math.PI, 0.12, '#5a6a35', CIMEN, M ? 14 : 7); };
  ic(AVLU[0], AVLU[1], 27.5, 1, 3.4); ic(AVLU[2], AVLU[3], 1, 0, 3.6); ic(AVLU[3], AVLU[4], 0, 0, 3.6); ic(AVLU[4], AVLU[5], 0, 1, 3);
  // çit: alt duvar, ayaklar, üst kiriş, demir ızgara; kapı kuzey yüzünde
  const R = '#d8d4c2', kap = KAPI.yer, U = [AVLU[1][0] - AVLU[0][0], AVLU[1][1] - AVLU[0][1]], ul = Math.hypot(...U), t0 = ((kap[0] - AVLU[0][0]) * U[0] + (kap[1] - AVLU[0][1]) * U[1]) / ul, kq = (s) => [AVLU[0][0] + (U[0] * s) / ul, AVLU[0][1] + (U[1] * s) / ul], hat = []; AVLU.forEach((q, i) => { const o = AVLU[(i + 1) % AVLU.length]; if (i) hat.push([q, o]); else hat.push([q, kq(t0 - KAPI.yari - 0.6)], [kq(t0 + KAPI.yari + 0.6), o]); });
  let say = 0; for (const [A, B] of hat) {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / (M ? 4.6 : 2.3))), aci = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI, L = l / n; S.engel.push([...A, ...B, 0.22]);
    for (let i = 0; i < n; i++) {
      const p = [A[0] + ((B[0] - A[0]) * i) / n, A[1] + ((B[1] - A[1]) * i) / n], q = [A[0] + ((B[0] - A[0]) * (i + 1)) / n, A[1] + ((B[1] - A[1]) * (i + 1)) / n], y = S.Y(...p), C = cerceve(S, p, aci, y), e = S.Y(...q) - y;
      const egik = (a, b, z, y0, y1, renk, ust = true, alt = false) => { const h = (u) => (e * u) / L; for (const s of [-1, 1]) cok(C, [[a, s * z, y0 + h(a)], [b, s * z, y0 + h(b)], [b, s * z, y1 + h(b)], [a, s * z, y1 + h(a)]], renk, [0, s, 0]); if (ust) cok(C, [[a, -z, y1 + h(a)], [b, -z, y1 + h(b)], [b, z, y1 + h(b)], [a, z, y1 + h(a)]], renk, [0, 0, 1]); if (alt) cok(C, [[a, -z, y0 + h(a)], [b, -z, y0 + h(b)], [b, z, y0 + h(b)], [a, z, y0 + h(a)]], renk, [0, 0, -1]); };
      egik(0, L, 0.15, -0.6, 0.55, R); egik(0, L, 0.19, 1.98, 2.3, R, true, !M); kutu(C, -0.2, -0.17, 0.2, 0.17, 0.5, 2, R, { ust: null }); { const g = cerceve(S, p, aci, y, S.KF), h = (u) => (e * u) / L; cok(g, [[0.2, 0, 0.5], [L - 0.2, 0, 0.5 + h(L)], [L - 0.2, 0, 2 + h(L)], [0.2, 0, 2]], '#ffffff', [0, 1, 0], { q: [[0, 0], [(L - 0.4) / 1.05, 0], [(L - 0.4) / 1.05, 1], [0, 1]] }); }
      if (!M && say++ % 2 === 0) { silindir(C, 0, 0, 2.3, 2.48, 0.05, 0.05, 3, '#2a2c2e'); kure(C, 0, 0, 2.46, 0.14, 6, '#efe9dc', 0.85); }
    }
  }
  { // kapı: iki yüksek krem ayak, kemerli demir kanat açık durur
    const aci = (Math.atan2(U[1], U[0]) * 180) / Math.PI, m = kq(t0), y = S.Y(...m), C = cerceve(S, m, aci, y), w = KAPI.yari; for (const s of [-1, 1]) { kutu(C, s * w, -0.32, s * (w + 0.75), 0.32, -0.6, 3.15, R); kutu(C, s * (w - 0.08), -0.4, s * (w + 0.83), 0.4, 3.15, 3.35, R); engelKutu(C, Math.min(s * w, s * (w + 0.75)), -0.32, Math.max(s * w, s * (w + 0.75)), 0.32); if (!M) { kure(C, s * (w + 0.37), 0, 3.35, 0.22, 10, '#efe9dc', 0.9); }
      // kanat içeri açık: demir ızgara, üstü yay
      const K = cerceve(S, C.W(s * (w - 0.05), 0.35), aci + 90 + s * 8, y, S.KF); cok(K, [[0, 0, 0.12], [2.2, 0, 0.12], [2.2, 0, 3.3], [1.4, 0, 3.05], [0.7, 0, 2.6], [0, 0, 2.05]], '#ffffff', [0, 1, 0], { q: [[0, 0.06], [2.1, 0.06], [2.1, 2.05], [1.33, 1.9], [0.66, 1.6], [0, 1.3]].map(([a, b]) => [a, b * 0.47]) }); const g = [K.W(0, 0), K.W(2.2, 0)]; S.engel.push([...g[0], ...g[1], 0.06]); }
    S.lamba.push([m[0], y + 3.6, m[1]]);
  }
  { // şadırvan: sekizgen saçak, sütunlar, koyu kubbe, mermer hazne
    const [x, z] = SADIRVAN, C = cerceve(S, SADIRVAN, BUYUK.aci + 22.5, Math.max(S.Y(x, z), S.Y(x + 3, z), S.Y(x - 3, z), S.Y(x, z + 3), S.Y(x, z - 3))), n = 8; silindir(C, 0, 0, -0.8, 0.18, 4.3, 4.3, n, '#c9c4b8', { duz: true }); tabla(C, 0, 0, 0.18, 4.3, n, '#c9c4b8', 1, MERMER); silindir(C, 0, 0, 0.18, 1.35, 1.9, 1.9, n, '#d6d3ca', { duz: true, tip: MERMER }); tabla(C, 0, 0, 1.35, 1.9, n, '#d6d3ca', 1, MERMER);
    silindir(C, 0, 0, 1.35, 2.7, 0.9, 0.9, M ? 6 : 8, '#8f99a0', { duz: true }); for (let i = 0; i < n; i++) { const t = (i / n) * T2, u = Math.cos(t) * 3.3, v = Math.sin(t) * 3.3; silindir(C, u, v, 0.18, 2.75, 0.17, 0.17, M ? 3 : 7, '#dcd8ce'); engel(C, u, v, u, v, 0.2); }
    silindir(C, 0, 0, 2.7, 3.3, 3.55, 3.55, n, '#dcd7ca', { duz: true }); if (!M) { tabla(C, 0, 0, 2.7, 3.55, n, '#cfc8b8', -1); tabla(C, 0, 0, 3.28, 4.15, n, '#8b9196', -1); } silindir(C, 0, 0, 3.3, 3.5, 4.15, 4.15, n, '#9aa0a3', { duz: true }); silindir(C, 0, 0, 3.5, 4.05, 4.15, 2.95, n, '#7d868c', { duz: true, tip: SAC }); silindir(C, 0, 0, 3.95, 4.25, 2.95, 2.95, M ? 8 : 16, KOYU); kubbe(C, 0, 0, 4.25, 2.9, 2.05, KUBBE, { n: M ? 8 : 18, m: M ? 2 : 5, dilim: 18 }); alem(C, 0, 0, 6.25, 1.1); engel(C, -1.2, 0, 1.2, 0, 1.1); engel(C, 0, -1.2, 0, 1.2, 1.1); S.lamba.push([x, C.Y0 + 2.5, z]);
    if (!M) for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * T2, F = yuzA(0, 0, t, 2.62); kutu(cerceve(S, C.W(...F.p(0, 0).slice(0, 2)), BUYUK.aci + 22.5 + (t * 180) / Math.PI, C.Y0), -0.17, -0.17, 0.17, 0.17, 0.18, 0.62, '#c9c5ba'); }
  }
  for (const p of KAMELYA) { // kamelya: beton taban, dört direk, kırma açık renk dam, masa ve oturaklar
    const C = cerceve(S, p, BUYUK.aci, S.Y(...p) + 0.12), k = 1.45; kutu(C, -k, -k, k, k, -0.7, 0.06, '#b9b3a6'); for (const s of [-1, 1]) for (const t of [-1, 1]) { kutu(C, s * k - s * 0.2, t * k - t * 0.2, s * k - s * 0.06, t * k - t * 0.06, 0.06, 2.3, '#6b4a33', { ust: null, yuz: M ? (s > 0 ? 'D' : 'B') + (t > 0 ? 'G' : 'K') : 'KGDB' }); engel(C, s * (k - 0.13), t * (k - 0.13), s * (k - 0.13), t * (k - 0.13), 0.1); }
    kirma(C, -k, -k, k, k, 2.42, 0.85, '#a7a69e', { sacak: 0.3, alin: '#7b5b41', kal: 0.13 }); if (!M) { kutu(C, -0.7, -0.35, 0.7, 0.35, 0.72, 0.79, '#7a573c', { alt: true }); kutu(C, -0.08, -0.08, 0.08, 0.08, 0.06, 0.72, '#5b4130', { ust: null }); for (const s of [-1, 1]) { kutu(C, -1.1, s * 0.75, 1.1, s * 1.05, 0.43, 0.5, '#7a573c', { alt: true }); kutu(C, -0.9, s * 0.85, -0.8, s * 0.95, 0.06, 0.43, '#5b4130', { ust: null }); kutu(C, 0.8, s * 0.85, 0.9, s * 0.95, 0.06, 0.43, '#5b4130', { ust: null }); } } engelKutu(C, -0.7, -1, 0.7, 1);
  }
  for (const p of BANK) { const C = cerceve(S, p, BUYUK.aci, S.Y(...p) + 0.07); kutu(C, -0.9, -0.25, 0.9, 0.25, 0.4, 0.5, '#8a8478', { alt: true }); for (const s of [-1, 1]) kutu(C, s * 0.75, -0.2, s * 0.6, 0.2, -0.2, 0.4, '#a7a195', { ust: null }); engelKutu(C, -0.9, -0.25, 0.9, 0.25); }
  DIREK.forEach((p, i) => { // çift kollu siyah avlu direği
    const C = cerceve(S, p, BUYUK.aci + (i % 2 ? 90 : 0), S.Y(...p)), r = '#1d1f21', n = M ? 3 : 5; silindir(C, 0, 0, -0.3, 0.7, 0.16, 0.09, n, r); silindir(C, 0, 0, 0.7, 4.3, 0.06, 0.045, n, r); for (const s of [-1, 1]) { const Y = [[0.02, 3.95], [0.3, 4.32], [0.68, 4.36], [0.8, 4.12]]; if (!M) for (let k = 1; k < 4; k++) { const [a, b] = Y[k - 1], [c, d] = Y[k]; for (const e of [-1, 1]) cok(C, [[s * a, 0, b - 0.03], [s * c, 0, d - 0.03], [s * c, 0, d + 0.03], [s * a, 0, b + 0.03]], r, [0, e, 0]); } silindir(C, s * 0.8, 0, 3.98, 4.12, 0.2, 0.06, n, r); silindir(C, s * 0.8, 0, 3.8, 3.98, 0.08, 0.16, n, '#f3e6c8', { tip: ISIK, ek: 1 }); if (!M) tabla(C, s * 0.8, 0, 3.8, 0.08, n, '#f3e6c8', -1, ISIK, { ek: 1 }); }
    S.engel.push([...p, ...p, 0.15]); if (i % 2 === 0) S.lamba.push([p[0], C.Y0 + 3.8, p[1]]);
  });
  if (!M) for (const P of CIM.slice(0, 7)) for (let k = 0; k < 5; k++) { // yatakların çam fidanları (videoda sık, küçük; tek tek yeri yaklaşık)
    const s = 0.16 + 0.17 * k, t = k % 2 ? 0.72 : 0.28, a = [0, 1].map((e) => P[0][e] + (P[1][e] - P[0][e]) * s), b = [0, 1].map((e) => P[3][e] + (P[2][e] - P[3][e]) * s), p = [0, 1].map((e) => a[e] + (b[e] - a[e]) * t); if (KAMELYA.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.6)) continue; const h = 0.9 + S.ras() * 0.6, C = cerceve(S, p, k * 40, S.Y(...p)); silindir(C, 0, 0, 0.15, h * 0.75, h * 0.3, h * 0.08, 5, '#38442a', { duz: true }); silindir(C, 0, 0, h * 0.5, h * 1.15, h * 0.2, 0, 5, '#434f30', { duz: true });
  }
  { // hizmet yapısı: krem duvar, koyu kırma dam, bacalar; güneyinde alçak ek
    const { O, aci, en, boy } = HIZMET, u = en / 2, v = boy / 2, C = cerceve(S, O, aci, kot(S, O, aci, u, v)); kutu(C, -u, -v, u, v, -1.2, 3.8, KREM, { ust: null }); kirma(C, -u, -v, u, v, 3.95, 1.9, KOYU, { sacak: 0.6, alin: KOYU }); kutu(C, -u + 1, v, u - 1, v + 3, -1.2, 2.7, KREM, { ust: null, yuz: 'GDB' }); cok(C, [[-u + 0.6, v, 3.4], [u - 0.6, v, 3.4], [u - 0.6, v + 3.4, 2.7], [-u + 0.6, v + 3.4, 2.7]], KOYU, [0, 1, 4], { tip: SAC });
    if (!M) for (const [a, b] of [[1.6, -2], [-2, 2.5]]) { kutu(C, a - 0.35, b - 0.35, a + 0.35, b + 0.35, 4.6, 6.4, KREM); baslik(C, a - 0.35, b - 0.35, a + 0.35, b + 0.35, 6.4, 0.3, KOYU, 0.12, 0.06); } sira(C, yuz('D', u), -5, 5, 4, 1.2, 1, 1.2, KREM, { tip: PENCERE }); acik(C, yuz('K', -v), 0, 0, 1.2, 2.2, KREM, { tip: KAPI_T, k: 3 }); if (!M) { sira(C, yuz('B', -u), -5, 5, 4, 1.2, 1, 1.2, KREM, { tip: PENCERE }); sira(C, yuz('K', -v), -3.5, 3.5, 2, 1.2, 1, 1.2, KREM, { tip: PENCERE }); } engelKutu(C, -u, -v, u, v); engelKutu(C, -u + 1, v, u - 1, v + 3, 'GDB');
  }
}
// yapının sıfır kotu: tabanın köşe ve kenar ortalarında en yüksek arazi
const kot = (S, O, aci, u, v) => { const C = cerceve(S, O, aci, 0), L = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) L.push(S.Y(...C.W(a * u, b * v))); return Math.max(...L) + 0.06; };

// ---------- 2. Eski taş cami ve meydanı ----------
function tasCami(S) {
  const M = S.mobil, u = TAS.en / 2, v = TAS.boy / 2, C = cerceve(S, TAS.O, TAS.aci, kot(S, TAS.O, TAS.aci, u, v)), T = '#7e5449', B = '#cbbfae', TA = { tip: KESME };
  kutu(C, -u, -v, u, v, -1.5, 6.8, T, { ...TA, ust: null }); kutu(C, -u - 0.05, -v - 0.05, u + 0.05, v + 0.05, 3.9, 4.12, B, { ust: B }); if (!M) kutu(C, -u - 0.08, -v - 0.08, u + 0.08, v + 0.08, -1.5, 0.35, '#6e4a40', TA);
  kirma(C, -u, -v, u, v, 6.95, 3.6, '#aab2b6', { sacak: 0.45, alin: '#c4c9cb', kal: 0.18 });
  const K = yuz('K', -v), G = yuz('G', v), cev = (F, s, y, w, h) => acik(C, F, s, y, w, h, T, { o: 0.05 }); acik(C, K, 0, 0, 2.5, 3.3, T, { tip: KAPI_T, k: 1, o: 0.09 }); for (const s of [-4.4, 4.4]) cev(K, s, 0.75, 1.5, 2.35); acik(C, K, 0, 4.75, 0.7, 1.1, T, { k: 0, o: 0.05 });
  for (const h of ['D', 'B']) { const F = yuz(h, h === 'D' ? u : -u); sira(C, F, -10.6, 10.6, 6, 4.45, 1.05, 1.7, T, { o: 0.05 }); sira(C, F, -8.5, 8.5, 5, 1.35, 0.95, 1.35, T, { o: 0.05 }); } for (const s of [-4.4, 4.4]) { cev(G, s, 4.45, 1.05, 1.7); if (!M) cev(G, s, 1.3, 1.05, 1.5); }
  engelKutu(C, -u, -v, u, v); if (!M) { kutu(C, -1.7, -v - 0.9, 1.7, -v, -0.6, 0.02, '#a89f92', { tip: MERMER, ustTip: MERMER }); }
  // tek kalın beyaz minare (kuzeybatı köşesi)
  const D = cerceve(S, TAS.min, TAS.aci, C.Y0), W = '#e3e4e2'; kutu(D, -1.35, -1.35, 1.35, 1.35, -1.5, 5.2, W); engelKutu(D, -1.35, -1.35, 1.35, 1.35); minare(D, 0, 0, { ky: 1.12, kh: 7.6, ph: 8.7, r: 1, r2: 0.82, S: [18, 28], kul: 33.8, uc: 38.6, boy: 40, renk: W, kr: '#8f979c', n: M ? 6 : 10, taban: 5.2, cik: 0.6, hilal: M ? 0 : 5 }); if (!M) for (const y of [11, 14.5, 21, 24.5, 30.5]) dort(D, yuz('K', -0.93), -0.11, 0.11, y, y + 0.55, '#3a3d40', 0.04);
  // taş döşeli meydan (çevresindeki eski dükkânlar kalkmış hâliyle), batı duvarı
  const ic = (x, z) => { const [a, b] = C.ic(x, z); return Math.abs(a) < u - 0.4 && Math.abs(b) < v - 0.4; }; doseme(S, MEYDAN, TAS.aci, 0.07, '#a8a29a', DOSEME, M ? 9 : 5, ic); serit(S, ...TAS_DUVAR, 0.3, 2.1, '#a9a69e', { adim: M ? 13 : 6 });
  S.lamba.push(C.P(0, -v - 1.5, 3.8), C.P(u + 1.5, 0, 4.5)); return C;
}

// ---------- 3. Çok kubbeli iki minareli cami (cephesi tahmin) ----------
function doguCami(S) {
  const M = S.mobil, C = cerceve(S, DOGU.O, DOGU.aci, kot(S, DOGU.O, DOGU.aci, 15, 17)), T = -1.6, R = '#dcd6c9', DAM = '#bdb9ae', KB = '#a9b0b6', kb = (u, v, y, r, h = r * 0.85) => { if (!M) silindir(C, u, v, y - 0.35, y, r + 0.08, r + 0.08, 8, R, { duz: true }); kubbe(C, u, v, y - (M ? 0.2 : 0), r, h, KB, { n: M ? 5 : 8, m: M ? 1 : 3, dilim: 8 }); if (!M) silindir(C, u, v, y + h - 0.05, y + h + 0.8, 0.06, 0, 3, ALTIN); };
  kutu(C, -13, -14.5, 13, 14.5, T, 11.5, R, { ust: DAM }); if (!M) kutu(C, -13.3, -14.8, 13.3, 14.8, 11.2, 11.65, '#e6e1d6', { ust: DAM, alt: true }); kutu(C, -18, -11, -13, 14, T, 9, R, { ust: DAM, yuz: 'KGB' }); if (!M) kutu(C, -18.25, -11.25, -13, 14.25, 8.75, 9.15, '#e6e1d6', { ust: DAM, alt: true, yuz: 'KGB' });
  // revak
  const F = yuz('K', -21), n = 5, w = 25 / n; kemerler(C, F, Array.from({ length: n }, (_, i) => ({ s: -12.5 + w * (i + 0.5), r: 1.95, y: 4.4, a: -12.5 + w * i, b: -12.5 + w * (i + 1) })), { ust: 7.5, kal: 0.6, renk: R, n: M ? 4 : 10 }); for (const s of [-1, 1]) kemerler(C, yuz(s > 0 ? 'D' : 'B', s * 12.5), [{ s: -17.75, r: 2.3, y: 4.4, a: -21, b: -14.5 }], { ust: 7.5, kal: 0.6, renk: R, n: M ? 4 : 10 });
  for (let i = 0; i <= n; i++) { const u = kis(-12.5 + w * i, -12.2, 12.2); silindir(C, u, -20.7, 0.3, 4.4, 0.3, 0.27, M ? 4 : 8, '#d8d4c9'); engel(C, u, -20.7, u, -20.7, 0.35); } kutu(C, -12.6, -21.1, 12.6, -14.5, T, 0.3, '#c2bdb1', { ustTip: MERMER, yuz: 'KDB' }); yuru(C, -12.6, -21.4, 12.6, -14.5, () => 0.3); kutu(C, -12.9, -21.4, 12.9, -14.5, 7.5, 7.8, '#e6e1d6', { ust: DAM, yuz: 'KDB', alt: true }); for (let i = 0; i < n; i++) kb(-10 + i * 5, -17.8, 8.1, 1.75);
  acik(C, yuz('K', -14.5), 0, 0.3, 2.6, 4, R, { tip: KAPI_T, k: 0 }); for (const s of [-1, 1]) for (const u of [4.8, 9.6]) acik(C, yuz('K', -14.5), s * u, 1.6, 1.3, 2.2, R);
  // cepheler: iki sıra pencere
  const cep = (F, a, b, k, y2 = true) => { sira(C, F, a, b, k, 1.5, 1.3, 2, R, { tip: PENCERE }); if (y2) sira(C, F, a, b, k, 6.3, 1.35, 3, R); }; cep(yuz('D', 13), -11.5, 11.5, M ? 5 : 7); cep(yuz('G', 14.5), -10, 10, M ? 4 : 6); cep(yuz('B', -18), -8.5, 11.5, M ? 4 : 6, false); sira(C, yuz('B', -18), -8.5, 11.5, M ? 4 : 6, 5, 1.2, 2.5, R); if (!M) { sira(C, yuz('K', -14.5), -10, 10, 5, 8.3, 1.1, 2.1, R); }
  // kubbeler
  const KY = 12; for (const u of [-10.2, -5.1, 0, 5.1, 10.2]) kb(u, -11.8, KY, 1.7); for (const u of [-10.4, -5.4, 5.4, 10.4]) kb(u, -6.6, KY, 1.7); for (const v of [-1.4, 3.8, 9, 13]) for (const s of [-1, 1]) kb(s * 10.8, v, KY, v === 13 ? 1.35 : 1.7); for (const v of [-8.4, -3.4, 1.6, 6.6, 11.4]) kb(-15.5, v, 9.5, 1.7);
  const N = M ? 12 : 28, p = M ? 8 : 20; silindir(C, -0.8, 5, 11.5, 14.1, 8.1, 8.1, N, '#e2ddd2', { ek: 0.15 }); for (let i = 0; i < p; i++) acik(C, yuzA(-0.8, 5, ((i + 0.5) / p) * T2, 8.1 * Math.cos(Math.PI / N)), 0, 12.1, 0.85, 1.6, '#e2ddd2', { k: 5, o: 0.12 }); if (!M) { silindir(C, -0.8, 5, 13.95, 14.3, 8.4, 8.4, N, '#e8e4da'); tabla(C, -0.8, 5, 13.95, 8.4, N, R, -1); } silindir(C, -0.8, 5, 14.1, 14.45, 8.4, 7.9, N, KB, { tip: KURSUN, dilim: 32 }); kubbe(C, -0.8, 5, 14.4, 7.9, 6.1, KB, { n: N, m: M ? 3 : 8, dilim: 40, ek: 0.04 }); alem(C, -0.8, 5, 20.4, 3, { hilal: M ? 0 : 6 });
  for (const q of DOGU.min) { const [a, b] = C.ic(...q); minare(C, a, b, { ky: 1.75, kh: 10.5, ph: 14, r: 1.25, r2: 1.05, S: [30, 40], kul: 46, uc: 54, boy: 56.5, renk: '#e3ded3', kr: '#7f888f', n: M ? 6 : 12, taban: T, cik: 0.66, hilal: M ? 0 : 6, buyuk: true }); }
  engelKutu(C, -18, -14.5, 13, 14.5, 'GD'); engel(C, -13, -14.4, 13, -14.4); engel(C, -13, -14.4, -13, -11); engel(C, -18, -10.9, -13, -10.9); engel(C, -17.9, -11, -17.9, 14.4); S.lamba.push(C.P(0, -18, 6), C.P(-8, -18, 6), C.P(8, -18, 6)); return C;
}

// ---------- 4. Küçük camiler (uydudan yer, boy, dam, minare; cepheler tahmin) ----------
function kucukCami(S, c) {
  const M = S.mobil, u = c.en / 2, v = c.boy / 2, C = cerceve(S, c.m, c.a, kot(S, c.m, c.a, u, v)), T = -1.5, h = c.h, dam = c.dam ?? 'kirma', R = c.d, SB = '#8f887c', iki = h >= 6, sek = dam === 'piramit';
  if (sek) { const r = u / Math.cos(Math.PI / 8), D = cerceve(S, c.m, 22.5, C.Y0); silindir(D, 0, 0, T, h, r, r, 8, R, { duz: true }); if (!M) silindir(D, 0, 0, T, 0.55, r + 0.06, r + 0.06, 8, SB, { duz: true }); silindir(D, 0, 0, h - 0.2, h, r + 0.55, r + 0.55, 8, '#c8c5bc', { duz: true }); if (!M) tabla(D, 0, 0, h - 0.2, r + 0.55, 8, '#cfcabd', -1); silindir(D, 0, 0, h, h + 3.6, r + 0.55, 0, 8, c.r, { duz: true, tip: SAC }); alem(D, 0, 0, h + 3.5, 1.3); for (let i = 0; i < 8; i++) { const F = yuzA(0, 0, (i / 8) * T2, u), n = i === 6 ? 0 : 2; for (let k = 0; k < n; k++) acik(C, F, (k - 0.5) * 3, 1.5, 1.25, 2.7, R); } for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * T2, b = ((i + 1.5) / 8) * T2; engel(C, Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r); } }
  else {
    kutu(C, -u, -v, u, v, T, h, R, { ust: null }); if (!M) kutu(C, -u - 0.05, -v - 0.05, u + 0.05, v + 0.05, T, 0.6, SB); engelKutu(C, -u, -v, u, v);
    if (dam === 'kirma') kirma(C, -u, -v, u, v, h + 0.15, Math.min(u, v) * 0.42, c.r, { alt: !M });
    else { kutu(C, -u - 0.25, -v - 0.25, u + 0.25, v + 0.25, h - 0.15, h + 0.35, '#d8d4c8', { ust: c.r, alt: !M }); const k = c.kubbe, n = M ? 9 : 22, mr = '#b2b9be'; silindir(C, 0, k.v, h + 0.3, h + 1.5, k.r + 0.1, k.r + 0.1, n, R); kubbe(C, 0, k.v, h + 1.5, k.r + 0.12, k.h, mr, { n, m: M ? 3 : 6, dilim: 24 }); alem(C, 0, k.v, h + 1.45 + k.h, 1.5); if (!M) for (let i = 0; i < 12; i++) acik(C, yuzA(0, k.v, ((i + 0.5) / 12) * T2, (k.r + 0.1) * Math.cos(Math.PI / n)), 0, h + 0.5, 0.55, 0.85, R, { o: 0.1 }); for (let i = 0; i < (k.on ?? 0); i++) { const a = (i - (k.on - 1) / 2) * (k.onR * 2 + 0.6); kubbe(C, a, k.onV, h + 0.35, k.onR, k.onR * 0.85, mr, { n: M ? 5 : 10, m: M ? 1 : 3, dilim: 8 }); } }
    // pencereler: iki yan ve güney; yüksek olanda iki sıra
    const n = Math.max(2, Math.round((c.boy - 2) / 3.4)), a = v - (c.boy / n) * 0.5, g = Math.max(2, Math.round((c.en - 3) / 3.6)), b = u - (c.en / g) * 0.5, sat = (F, s, k) => { if (iki) { sira(C, F, -s, s, k, 1.1, 1.05, 1.35, R, { tip: PENCERE }); sira(C, F, -s, s, k, h - 2.9, 1.1, 2.1, R); } else sira(C, F, -s, s, k, 1.15, 1.2, Math.min(2.3, h - 2), R); };
    sat(yuz('D', u), a, n); sat(yuz('B', -u), a, n); { const F = yuz('G', v); for (const s of [-1, 1]) acik(C, F, s * u * 0.58, h * 0.35, 1.1, Math.min(2.2, h * 0.45), R); if (!M && !c.gomulu) { silindir(C, 0, v, T, h * 0.62, 1.15, 1.15, 5, R, { a0: 0, a1: Math.PI }); silindir(C, 0, v, h * 0.62, h * 0.62 + 0.7, 1.25, 0, 5, c.r, { a0: 0, a1: Math.PI }); } }
    // kuzey yüz: kapı, saçak, iki pencere
    const F = yuz('K', -v); if (c.revak) { const [d, y, r] = c.revak; kutu(C, -u + 0.4, -v - d, u - 0.4, -v, T, 0.12, '#b7b1a4', { ustTip: MERMER, yuz: 'KDB' }); cok(C, [[-u + 0.1, -v - d - 0.3, y], [u - 0.1, -v - d - 0.3, y], [u - 0.1, -v, y + 1.1], [-u + 0.1, -v, y + 1.1]], r, [0, -1, 4], { tip: SAC }); kutu(C, -u + 0.1, -v - d - 0.3, u - 0.1, -v, y - 0.25, y, '#cfcabd', { ust: null, yuz: 'KDB', alt: true }); for (let i = 0; i < 5; i++) { const s = -u + 0.7 + ((c.en - 1.4) * i) / 4; silindir(C, s, -v - d + 0.2, 0.12, y - 0.2, 0.16, 0.16, M ? 3 : 6, '#ddd8cc'); engel(C, s, -v - d + 0.2, s, -v - d + 0.2, 0.2); } yuru(C, -u + 0.4, -v - d, u - 0.4, -v, () => 0.12); }
    else if (c.teras) { const [d, y] = c.teras; kutu(C, -u, -v - d, u, -v, T, y, R, { yuz: 'KDB', ust: '#b9b4a8' }); if (!M) kutu(C, -u - 0.1, -v - d - 0.1, u + 0.1, -v, y, y + 0.25, '#d8d2c3', { yuz: 'KDB', ust: '#b9b4a8' }); engelKutu(C, -u, -v - d, u, -v, 'KDB'); }
    const o = c.teras ? c.teras[0] : 0, FF = o ? yuz('K', -v - o) : F, us = Math.min(u * 0.62, 4.2); acik(C, FF, 0, 0, 1.9, 2.75, R, { tip: KAPI_T, k: (Math.abs(Math.round(c.m[0])) % 2) * 2 }); for (const s of [-1, 1]) if (!(c.ek && Math.abs(c.ek[1] - c.m[1]) > v - 2)) acik(C, FF, s * us, 1.15, 1.15, 1.9, R); if (iki && !M) for (const s of [-1, 1]) acik(C, F, s * us, h - 2.6, 1.05, 1.8, R);
    if (!c.revak && !M) { const s = cerceve(S, C.W(0, -v - o), c.a, C.Y0); kutu(s, -1.6, -1.35, 1.6, 0, 2.95, 3.08, c.r, { yuz: 'KDB', alt: '#d5cfc2' }); for (const e of [-1, 1]) { kutu(s, e * 1.5, -1.3, e * 1.4, -1.2, -0.3, 2.95, '#7d7a74', { ust: null }); } kutu(s, -1.4, -1.2, 1.4, 0, T, 0.02, '#a9a295'); }
  }
  if (c.ek) { const [x0, z0, x1, z1, y, r] = c.ek, D = cerceve(S, [(x0 + x1) / 2, (z0 + z1) / 2], c.a, C.Y0), a = (x1 - x0) / 2, b = (z1 - z0) / 2; kutu(D, -a, -b, a, b, T, y, R, { ust: null }); if (M) kutu(D, -a - 0.2, -b - 0.2, a + 0.2, b + 0.2, y, y + 0.2, r, { ustTip: SAC }); else kirma(D, -a, -b, a, b, y + 0.12, Math.min(a, b) * 0.4, r, { sacak: 0.25, kal: 0.14 }); acik(D, yuz('K', -b), 0, 0, 1.5, 2.3, R, { tip: KAPI_T, k: 3 }); if (!M) for (const [k, e] of [['D', a], ['B', -a]]) acik(D, yuz(k, e), 0, 1.1, 0.95, 1.1, R, { tip: PENCERE }); engelKutu(D, -a, -b, a, b); }
  if (c.min) { const [x, z, H] = c.min, D = cerceve(S, [x, z], c.a, C.Y0), s = c.s ?? 1, kh = Math.min(h * 0.95, H * 0.23), r = kis(H * 0.03 + 0.08, 0.6, 0.88), W = c.mr ?? '#e0dccf'; minare(D, 0, 0, { ky: r * 1.45, kh, ph: kh + H * 0.055, r, S: s > 1 ? [H * 0.49, H * 0.67] : [H * 0.65], kul: H * 0.79, uc: H * 0.945, boy: H, renk: W, kr: c.tasMin ? '#5d5a55' : '#77828a', n: M ? 5 : 8, taban: T, cik: r * 0.62, kTip: c.tasMin ? KESME : SIVA, gTip: c.tasMin ? KESME : SIVA, hilal: M ? 0 : 4 }); }
  S.lamba.push(C.P(0, -v - 1.6 - (c.revak?.[0] ?? c.teras?.[0] ?? 0), 3.2)); return C;
}

// ---------- Veri: haritadaki tabanlar ----------
const dikdortgen = (O, aci, [u0, v0, u1, v1]) => { const r = (aci * Math.PI) / 180, a = Math.cos(r), b = Math.sin(r); return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [O[0] + a * u - b * v, O[1] + b * u + a * v]); };
const TABAN = {
  buyuk: dikdortgen(BUYUK.O, BUYUK.aci, [-19.6, 0, 19.6, 41]), hizmet: dikdortgen(HIZMET.O, HIZMET.aci, [-HIZMET.en / 2, -HIZMET.boy / 2, HIZMET.en / 2, HIZMET.boy / 2 + 3]), tas: dikdortgen(TAS.O, TAS.aci, [-TAS.en / 2, -TAS.boy / 2, TAS.en / 2, TAS.boy / 2]), dogu: dikdortgen(DOGU.O, DOGU.aci, [-18, -21, 13, 14.5]),
  ...Object.fromEntries(KUCUK.map((c) => [c.ad, dikdortgen(c.m, c.a, [-c.en / 2, -c.boy / 2 - (c.revak?.[0] ?? c.teras?.[0] ?? 0), c.en / 2, c.boy / 2])])),
};
const EK_TABAN = Object.fromEntries([...KUCUK.filter((c) => c.ek).map((c) => [c.ad + '-ek', [[c.ek[0], c.ek[1]], [c.ek[2], c.ek[1]], [c.ek[2], c.ek[3]], [c.ek[0], c.ek[3]]]]), ...KUCUK.filter((c) => c.min).map((c) => [c.ad + '-min', dikdortgen(c.min, c.a, [-1.1, -1.1, 1.1, 1.1])]), ['tas-min', dikdortgen(TAS.min, TAS.aci, [-1.35, -1.35, 1.35, 1.35])]]);
export const PATNOS_CAMI_YER = [{ x: -62, z: -30, r: 75 }, { x: DOGU.O[0], z: DOGU.O[1], r: 32 }, ...KUCUK.map((c) => ({ x: c.m[0], z: c.m[1], r: Math.ceil(Math.hypot(c.en, c.boy) / 2 + 5) }))];
const kutula = (P) => [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))], bosluk = (P, p) => { const m = P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]); return P.map((q) => { const l = Math.hypot(q[0] - m[0], q[1] - m[1]); return [m[0] + ((q[0] - m[0]) * (l + p)) / l, m[1] + ((q[1] - m[1]) * (l + p)) / l]; }); };
const BOS = [...[AVLU, MEYDAN], ...Object.values(TABAN).map((P) => bosluk(P, 1.2)), ...Object.values(EK_TABAN).map((P) => bosluk(P, 0.6))].map((P) => ({ P, K: kutula(P) }));
const icBos = (x, z, L = BOS) => L.some(({ P, K }) => x >= K[0] && x <= K[2] && z >= K[1] && z <= K[3] && icinde(x, z, P));
// avlular, meydan ve cami tabanları: buraya kaba ev, bahçe duvarı, rastgele ağaç konmaz
export const patnosCamiBos = (x, z) => icBos(x, z);
// ortak alan payı: b çokgeninin t içinde ve t'nin b içinde kalan oranı
function ortme(b, t) { const k = kutula(b), a = 0.8; let n = 0, i = 0, m = 0, j = 0; for (let x = k[0] + a / 2; x < k[2]; x += a) for (let z = k[1] + a / 2; z < k[3]; z += a) if (icinde(x, z, b)) { n++; if (icinde(x, z, t)) i++; } const q = kutula(t); for (let x = q[0] + a / 2; x < q[2]; x += a) for (let z = q[1] + a / 2; z < q[3]; z += a) if (icinde(x, z, t)) { m++; if (icinde(x, z, b)) j++; } return [n ? i / n : 0, m ? j / m : 0]; }
const SERVI = [0.06, 0.22, 0.38, 0.54, 0.7, 0.86].map((t) => [TAS_DUVAR[0][0] + (TAS_DUVAR[1][0] - TAS_DUVAR[0][0]) * t + 1.1, TAS_DUVAR[0][1] + (TAS_DUVAR[1][1] - TAS_DUVAR[0][1]) * t, 0, 3.6]);
const CADDE_AGAC = [[-78.5, -80.5], [-80.9, -74.6], [-83.2, -68.8], [-101.2, -98.2], [-94.2, -94.6], [-87.4, -91]].map(([x, z]) => [x, z, 1, 3.4]);
export function patnosCamiVeri(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.patnosCami || !sehir.yollar?.some((y) => y.ad === 'Patnos-Malazgirt yolu')) return 0; sehir.patnosCami = true;
  const T = [...Object.values(TABAN), ...Object.values(EK_TABAN)], KT = T.map(kutula), alan = [AVLU, MEYDAN].map((P) => ({ P, K: kutula(P) })), once = sehir.binalar.length;
  sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return true; const p = cift(b.p), k = kutula(p), m = p.reduce((t, q) => [t[0] + q[0] / p.length, t[1] + q[1] / p.length], [0, 0]); if (icBos(...m, alan)) return false; return !T.some((t, i) => KT[i][0] < k[2] && KT[i][2] > k[0] && KT[i][1] < k[3] && KT[i][3] > k[1] && (([a, c]) => a > 0.25 || c > 0.25)(ortme(p, t))); });
  // köşesi camiye giren komşu ev (dam kayması düşülmeden çizilmiş) en az ötelemeyle dışarı alınır, en çok 5 m
  const YERL = Object.values(TABAN); for (const b of sehir.binalar) { if (b.ozel || !b.p) continue; const p = cift(b.p), k = kutula(p); for (let i = 0; i < YERL.length; i++) { const t = YERL[i], K = kutula(t); if (K[0] > k[2] || K[2] < k[0] || K[1] > k[3] || K[3] < k[1]) continue; const giren = (o) => ortme(p.map((q) => [q[0] + o[0], q[1] + o[1]]), t)[0]; if (giren([0, 0]) < 0.015) continue; const e = [t[1][0] - t[0][0], t[1][1] - t[0][1]], l = Math.hypot(...e), U = [e[0] / l, e[1] / l]; let o = null; for (let m = 0.5; m <= 5 && !o; m += 0.5) o = [[U[0], U[1]], [-U[0], -U[1]], [-U[1], U[0]], [U[1], -U[0]]].map((d) => [d[0] * m, d[1] * m]).find((d) => giren(d) < 0.004) ?? null; if (o) { b.p = Array.isArray(b.p[0]) ? p.map((q) => [bir(q[0] + o[0]), bir(q[1] + o[1])]) : p.flatMap((q) => [bir(q[0] + o[0]), bir(q[1] + o[1])]); break; } } }
  const silinen = once - sehir.binalar.length; for (const [ad, P] of Object.entries(TABAN)) sehir.binalar.push({ id: `ozel-patnos-cami-${ad}`, p: P.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  (sehir.agacOlculu ??= []).push(...BOS.map(({ P }) => P.flat().map(bir)));
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => !cift(w.p ?? w).some((q, i, L) => icBos(...q) || (i && Array.from({ length: 9 }, (_, k) => (k + 1) / 10).some((t) => icBos(L[i - 1][0] + (q[0] - L[i - 1][0]) * t, L[i - 1][1] + (q[1] - L[i - 1][1]) * t)))));
  sehir.mahalleAgac = [...(sehir.mahalleAgac ?? []).filter((a) => !icBos(a[0], a[1])), ...SERVI, ...CADDE_AGAC]; return silinen;
}

// ---------- Kurulum ----------
export function patnosCamiKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(), M = malzemeler(mobil), engeller = [], yuruL = [], lambalar = []; grup.name = 'patnos_cami'; let ucgen = 0, tohum = 7;
  const kume = (ad, [ox, oz], ciz) => {
    const S = { G: new Orgu(), KF: new Orgu(), Y: (x, z) => zemin.y(x, z), mobil, engel: engeller, yuru: yuruL, lamba: lambalar, ras: () => { tohum = (Math.imul(tohum, 48271) >>> 0) % 2147483647; return tohum / 2147483647; } }, K = [ox, zemin.y(ox, oz), oz]; ciz(S);
    for (const [A, m, ek] of [[S.G, M.m, ''], [S.KF, M.kafes, '_kafes']]) { if (!A.i.length) continue; const o = new THREE.Mesh(A.geo(K, !!ek), m); o.name = `patnos_cami_${ad}${ek}`; o.position.set(...K); o.castShadow = !mobil && !ek; o.receiveShadow = true; grup.add(o); ucgen += A.i.length / 3; }
  };
  kume('merkez', BUYUK.O, (S) => { buyukCami(S); avlu(S); tasCami(S); }); kume('dogu', DOGU.O, doguCami);
  const say = mobil ? 3 : 5, grupla = mobil ? [0, 0, 1, 2, 2] : [0, 1, 2, 3, 4]; for (let i = 0; i < say; i++) { const L = KUCUK.filter((c) => grupla[c.kum] === i); kume('kucuk_' + i, [L.reduce((t, c) => t + c.m[0], 0) / L.length, L.reduce((t, c) => t + c.m[1], 0) / L.length], (S) => { for (const c of L) kucukCami(S, c); }); }
  grup.userData.lambalar = lambalar.map((p) => p.map(bir)); grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  // çarpışma ve yürünen yüzey: 8 m'lik göz ızgarası
  const H = 8, goz = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H), kova = new Map(), yk = new Map(), ekle = (m, x0, z0, x1, z1, i) => { for (let p = Math.floor(x0 / H); p <= Math.floor(x1 / H); p++) for (let q = Math.floor(z0 / H); q <= Math.floor(z1 / H); q++) { const k = p * 65536 + q; if (!m.has(k)) m.set(k, []); m.get(k).push(i); } };
  engeller.forEach(([a, b, c, d, r], i) => ekle(kova, Math.min(a, c) - r - 0.2, Math.min(b, d) - r - 0.2, Math.max(a, c) + r + 0.2, Math.max(b, d) + r + 0.2, i)); yuruL.forEach((y, i) => ekle(yk, ...kutula(y.K), i));
  const yuruY = (x, z) => { let en = null; for (const i of yk.get(goz(x, z)) ?? []) { const y = yuruL[i].f(x, z); if (y !== null && (en === null || y > en)) en = y; } return en; }, eskiY = zemin.yuzeyY, eskiE = zemin.engelMi;
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k), y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { for (const i of kova.get(goz(x, z)) ?? []) { const [a, b, c, d, r] = engeller[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  const geceAyarla = (g = 0) => { M.uGece.value = kis(g); }; geceAyarla(0);
  return { grup, geceAyarla, engel: engeller, yuruY, sayi: { cizim: grup.children.length, ucgen, lamba: lambalar.length } };
}
const _c = (u, v) => { const r = (BUYUK.aci * Math.PI) / 180; return [BUYUK.O[0] + Math.cos(r) * u - Math.sin(r) * v, BUYUK.O[1] + Math.sin(r) * u + Math.cos(r) * v]; };
export const PATNOS_CAMI_OLCU = {
  TABAN, BUYUK, TAS, DOGU,
  YURU: [[[-49.4, -76.5], [-51.7, -70], [-46.9, -62.5], [-47.2, -53], _c(0, -15), _c(0, -6), _c(0, -1), _c(0, 4), _c(0, 7)], [_c(-22, -4), _c(-22, 4), _c(-20.5, 10), _c(-18.6, 11.2)], [_c(33, 11), _c(26, 11), _c(20, 11.2)]],
};
