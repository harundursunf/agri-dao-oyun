// Balık Gölü (Taşlıçay'ın kuzeydoğusu): 35 km²'lik göl. Kıyı çizgisi OSM'den (© OpenStreetMap katkıcıları, ODbL), dört yerde uydudan düzeltildi
// (araclar/balikgolu-veri.mjs → veri/taslicay/balikgolu.json). Arazi kıyıya ayrıca oturtulur (araclar/balikgolu-arazi.mjs): karolar o betikle üretilmediyse su havada kalır.
// 5 çizim: su yüzü (her uzaklıktan), kıyı bandı, taşlar, otlar (oyuncunun çevresinde, yürüdükçe taşınır), çıkıştaki regülatör.
//   Su tek düz ağdır (200 m'lik kareler); kıyı çizgisi köşelerde değil dokudadır: kıyıya uzaklık alanı (r) ve ıslak bitki örtüsü (g).
//   Sürüş: göl içinde zemin su yüzünün 0,55 m altında durur (gerçek taban daha derin çizilir, görünmez), çamur gibi yavaşlatır; kışın buz tutar, yüzünde kaygan sürülür.
// Kaynak: su düzeyi Copernicus GLO-30 (2.249,5 m; resmî rakım 2.241 m). Kışın donması: Vikipedi "Balık Gölü".
// Tahmin: su rengi, taşların ve otların yeri, regülatörün yüksekliği ve kapakları (yalnız yeri bilinir). Derinlik kullanılmaz: renk kıyıya uzaklıktan.
//   balikVeri(sehir) → balikKur(zemin, { mobil }) → { grup, konum(px, pz), geceAyarla(g), hazir }.  balikBos(x, z): suda ot, kaya, ağaç konmaz.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { AYAR } from './sahne.js';
import { dokuEkle, HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { cizilendeYuru, katiEkle } from './taslicay-yuru.js';

export const BALIKGOLU = { x: 16300, z: -16450, r: 14000 }; // kurulma uzaklığı: r + 1800 m (telefonda 900): 10 km öteden göl görünür
// varış: ikisi de yolun göl yanında. Güneyde asfalt (çarşıdan 29 km), batıda toprak yol (son 3 km)
export const BALIK_DURAK = { id: 'balikgolu', ad: 'Balık Gölü', x: 16476.2, z: -11326.2, yon: -2.948, arac: true, not: 'Güney kıyısı, göl boyunca kuzeye bakış' };
export const BALIK_DURAK2 = { id: 'balikgolu-bati', ad: 'Balık Gölü, batı kıyısı', x: 14330, z: -13593.1, yon: 1.417, arac: true, not: 'Göl kenarındaki toprak yol' };
const MX = BALIKGOLU.x, MZ = BALIKGOLU.z, SIG = 0.55, DIS = 32, DON = 0.5; // yerel merkez; sürülen su derinliği (m); uzaklık alanının dış payı; donma eşiği (koyler.js ile aynı)
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const rasgele = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const _h = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const gurultu = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (_h(i, j) * (1 - a) + _h(i + 1, j) * a) * (1 - b) + (_h(i, j + 1) * (1 - a) + _h(i + 1, j + 1) * a) * b; };

let V = null, G = null; // veri; uzaklık alanı
export function balikVeriKoy(v) { V = v; G = null; const x = [], z = []; for (let i = 0; i < v.kiyi.length; i += 2) { x.push(v.kiyi[i]); z.push(v.kiyi[i + 1]); } V.kutu = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; }
export async function balikVeri() { if (!V) { const r = await fetch(new URL('./veri/taslicay/balikgolu.json', import.meta.url)); if (!r.ok) throw new Error('balikgolu.json ' + r.status); balikVeriKoy(await r.json()); } }
const suda = (x, z) => { let c = false; for (const p of [V.kiyi, ...V.adalar]) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
export const balikBos = (x, z) => { if (!V || x < V.kutu[0] || x > V.kutu[2] || z < V.kutu[1] || z > V.kutu[3]) return false; return G ? G.kiyi(x, z) > -1 : suda(x, z); };

// Kıyıya uzaklık alanı: h metrelik ızgara, bayt çifti [(s + 32) × 2, bitki örtüsü]; s: + su içi (en çok 95 m), − kara (en çok 32 m)
export function golAlani(v, h) {
  const [a0, c0, a1, c1] = v.kutu, x0 = Math.floor((a0 - 48) / h) * h, z0 = Math.floor((c0 - 48) / h) * h, nx = Math.ceil((a1 + 48 - x0) / h) + 1, nz = Math.ceil((c1 + 48 - z0) / h) + 1, n = nx * nz, R = 96, r2 = new Float32Array(n).fill(R * R), D = new Uint8Array(n * 2), P = [];
  for (const p of [v.kiyi, ...v.adalar]) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) P.push([p[j], p[j + 1], p[i], p[i + 1]]);
  for (const [ax, az, bx, bz] of P) {
    const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + R - x0) / h));
    for (let j = Math.max(0, Math.floor((Math.min(az, bz) - R - z0) / h)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + R - z0) / h)); j <= j1; j++) { const pz = z0 + j * h - az; for (let i = i0, k = j * nx + i0; i <= i1; i++, k++) { const px = x0 + i * h - ax, t = Math.min(1, Math.max(0, (px * ex + pz * ez) / L2)), qx = px - ex * t, qz = pz - ez * t, d = qx * qx + qz * qz; if (d < r2[k]) r2[k] = d; } }
  }
  for (let j = 0; j < nz; j++) { // satır satır içi dışı
    const z = z0 + j * h, X = []; for (const [ax, az, bx, bz] of P) if ((bz > z) !== (az > z)) X.push(((ax - bx) * (z - bz)) / (az - bz) + bx); X.sort((a, b) => a - b); let q = 0;
    for (let i = 0, k = j * nx; i < nx; i++, k++) { const x = x0 + i * h; while (q < X.length && X[q] <= x) q++; const d = Math.sqrt(r2[k]), s = q % 2 ? d : -d; D[k * 2] = Math.min(255, Math.max(0, Math.round((s + DIS) * 2))); }
  }
  for (const [x, z, r] of v.saz) for (let j = Math.max(0, Math.floor((z - r - z0) / h)); j <= Math.min(nz - 1, Math.ceil((z + r - z0) / h)); j++) for (let i = Math.max(0, Math.floor((x - r - x0) / h)); i <= Math.min(nx - 1, Math.ceil((x + r - x0) / h)); i++) { const k = (j * nx + i) * 2 + 1; D[k] = Math.max(D[k], Math.round(255 * smo(r, r * 0.55, Math.hypot(x0 + i * h - x, z0 + j * h - z)))); }
  const oku = (e) => (x, z) => { const fx = (x - x0) / h, fz = (z - z0) / h; if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return 0; const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, k = (j * nx + i) * 2 + e, m = nx * 2; return (D[k] * (1 - u) + D[k + 2] * u) * (1 - w) + (D[k + m] * (1 - u) + D[k + m + 2] * u) * w; }, sO = oku(0), gO = oku(1);
  return { h, x0, z0, nx, nz, D, parca: P, kiyi: (x, z) => sO(x, z) / 2 - DIS, bitki: (x, z) => gO(x, z) / 255 };
}

// Su ağı: göle değen 200 m'lik kareler (köşeler ortak, çatlak yok); kıyıyı gölgelendirici keser
export function suAgi(g, B = 200) {
  const X0 = Math.floor(g.x0 / B) * B, Z0 = Math.floor(g.z0 / B) * B, nx = Math.ceil((g.x0 + g.nx * g.h - X0) / B) + 1, nz = Math.ceil((g.z0 + g.nz * g.h - Z0) / B) + 1, dolu = new Uint8Array(nx * nz), no = new Int32Array((nx + 1) * (nz + 1)).fill(-1), P = [], I = [];
  for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) if (g.D[(j * g.nx + i) * 2] > (DIS - 12) * 2) { const x = g.x0 + i * g.h - X0, z = g.z0 + j * g.h - Z0; for (const a of [x - g.h, x + g.h]) for (const c of [z - g.h, z + g.h]) dolu[Math.floor(Math.max(0, c) / B) * nx + Math.floor(Math.max(0, a) / B)] = 1; }
  const kose = (i, j) => { const k = j * (nx + 1) + i; if (no[k] < 0) { no[k] = P.length / 3; P.push(X0 + i * B - MX, 0, Z0 + j * B - MZ); } return no[k]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (dolu[j * nx + i]) { const a = kose(i, j), b = kose(i + 1, j), c = kose(i, j + 1), d = kose(i + 1, j + 1); I.push(a, c, b, b, c, d); }
  const o = new THREE.BufferGeometry(), N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setIndex(I); o.computeBoundingSphere(); return o;
}

// Döşenebilir dalga dokusu: rg = eğim, b = yükseklik (tam sayı frekanslı sinüsler; yönler rüzgâr çevresinde dağınık)
function dalgaDokusu() {
  const n = 128, r = rasgele(97), H = new Float32Array(n * n), X = new Float32Array(n * n), Z = new Float32Array(n * n), T = (Math.PI * 2) / n; let e2 = 0, h2 = 0;
  for (let q = 0; q < 26; q++) {
    const a = 0.7 + (r() + r() + r() - 1.5) * 1.4, k = 2 + 13 * r() ** 1.4, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k); if (!kx && !kz) continue; const g = 1 / Math.hypot(kx, kz) ** 1.35, f = r() * 6.28, sx = [], cx = [], sz = [], cz = [];
    for (let i = 0; i < n; i++) { sx.push(Math.sin(kx * i * T + f)); cx.push(Math.cos(kx * i * T + f)); sz.push(Math.sin(kz * i * T)); cz.push(Math.cos(kz * i * T)); }
    for (let j = 0, m = 0; j < n; j++) for (let i = 0; i < n; i++, m++) { const s = sx[i] * cz[j] + cx[i] * sz[j], c = cx[i] * cz[j] - sx[i] * sz[j]; H[m] += g * s; X[m] += g * kx * c; Z[m] += g * kz * c; }
  }
  for (let m = 0; m < n * n; m++) { e2 += X[m] ** 2 + Z[m] ** 2; h2 += H[m] ** 2; }
  const e = 42 / Math.sqrt(e2 / (2 * n * n)), h = 46 / Math.sqrt(h2 / (n * n)), D = new Uint8Array(n * n * 4), k = (v) => Math.min(255, Math.max(0, Math.round(127.5 + v)));
  for (let m = 0; m < n * n; m++) { D[m * 4] = k(X[m] * e); D[m * 4 + 1] = k(Z[m] * e); D[m * 4 + 2] = k(H[m] * h); D[m * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Suya yansıyan dağlar: gölün ortasından bakınca her yönde ufkun eğimi (r: 0…0,5)
export function ufukTablosu(uzak, n = 128) {
  const D = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let en = 0; for (let r = 1500; r <= 12000; r += 150) en = Math.max(en, (uzak.yukseklik(MX + c * r, MZ + s * r) - V.su) / r); D[i * 4] = Math.min(255, (en / 0.5) * 255); D[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, n, 1); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const GURULTU = `float gH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float gN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), u.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), u.x), u.y); }`;
// kıyı çizgisi ve ince girintisi (su ve kıyı bandında aynı): sK > 0 su, gBitki 0…1
const kiyiCoz = (g) => `vec2 sinT = texture2D(tSinir, ((vYer - vec2(${(g.x0 - MX).toFixed(1)}, ${(g.z0 - MZ).toFixed(1)})) / ${g.h.toFixed(1)} + 0.5) / vec2(${g.nx.toFixed(1)}, ${g.nz.toFixed(1)})).rg; float gBitki = sinT.g;
      float sK = sinT.r * 127.5 - ${DIS.toFixed(1)} + (gN(vYer / 2.6) - 0.5) * 1.5 + (gN(vYer / 0.55 + 9.0) - 0.5) * 0.45;`;
const KOSE = (s, ek = '', ekB = '') => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vYer; ${ek}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvYer = position.xz; ${ekB}`); };

function suMalzemesi(U, g, karFoto, mobil) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => { KOSE(s); Object.assign(s.uniforms, { tSinir: U.tSinir, tDalga: U.tDalga, tUfuk: U.tUfuk, uYans: U.uYans, uT: U.uT, uK1: U.uK1, uK2: U.uK2, uK3: U.uK3, uK4: U.uK4, uK5: U.uK5, uKar: HAVA_U.kar, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vYer; uniform float uKar, uYans, uT; uniform vec2 uK1, uK2, uK3, uK4, uK5; uniform sampler2D tSinir, tDalga, tUfuk, tKarFoto; uniform float uKarFotoVar;
      ${GURULTU}
      ${karFoto ? KAR_RENK_GLSL : ''}
      float gYuz, gBuz, gKarM, gSu;`)
    .replace('#include <color_fragment>', `${kiyiCoz(g)}
      float uz = length(vViewPosition), dW = max(sK, 0.0);
      gYuz = smoothstep(0.0, 0.3, sK + clamp((uz - 900.0) * 0.02, 0.0, 28.0)); // uzakta arazi ağı seyrekleşir: su kıyının altına biraz girer, arada boşluk kalmaz
      if (gYuz < 0.004) discard;
      // buz kıyıdan içeri doğru tutar (kar 0,36 → 0,5)
      float nB = gN(vYer / 31.0 + 3.0); gBuz = smoothstep(0.0, 0.12, uKar - 0.36 - 0.0012 * min(dW, 36.0) + 0.10 * (nB - 0.5));
      // su: kıyıda sığ ve yeşilimsi, içeride koyu mavi; lacivert payı gök yansımasından gelir
      float derin = 1.0 - exp(-dW * 0.045); vec3 suR = mix(mix(vec3(0.074, 0.118, 0.082), vec3(0.0150, 0.0560, 0.0540), smoothstep(0.04, 0.50, derin)), vec3(0.0055, 0.0215, 0.0290), smoothstep(0.40, 0.98, derin)) * (0.9 + 0.2 * nB);
      suR = mix(suR, vec3(0.020, 0.030, 0.012), gBitki * 0.85 * smoothstep(0.40, 0.62, gN(vYer / 9.0) * 0.6 + gN(vYer / 2.7 + 4.0) * 0.4)); // su bitkisi öbekleri
      gSu = max(mix((1.0 - exp(-dW * 0.30)) * 0.985, 1.0, smoothstep(14.0, 24.0, sK)), smoothstep(250.0, 900.0, uz));
      gKarM = 0.0;
      ${mobil ? '' : `if (uz < 90.0 && gBuz < 0.5) { // kıyıya vuran küçük dalganın köpüğü
        float kp = sK - 0.45 - 0.35 * sin(uT * 1.1 + gN(vYer / 8.0) * 9.0); float kop = smoothstep(0.30, 0.0, abs(kp)) * smoothstep(0.42, 0.75, gN(vYer / 0.30 + uK1 * 40.0) * 0.6 + gN(vYer / 0.95) * 0.4) * (1.0 - smoothstep(40.0, 90.0, uz)) * (1.0 - gBitki);
        suR = mix(suR, vec3(0.62, 0.66, 0.66), kop * 0.7); gSu = max(gSu, kop * 0.75); }`}
      if (gBuz > 0.001) {
        vec2 rz = vec2(vYer.x * 0.85 + vYer.y * 0.53, vYer.y * 0.85 - vYer.x * 0.53); // rüzgâr yönünde uzamış kar lekeleri
        float kL = gN(rz / vec2(210.0, 64.0) + 7.0) * 0.30 + gN(rz / vec2(34.0, 13.0)) * 0.38 + gN(rz / vec2(11.0, 4.2) + 5.0) * 0.20 + gN(rz / vec2(2.6, 1.1) + 11.0) * 0.12;
        gKarM = smoothstep(0.42, 0.56, kL + 0.25 * smoothstep(14.0, 0.0, sK) + 0.22 * (uKar - 0.75));
        float cat = 0.0; ${mobil ? '' : `{ // çatlaklar: iki ölçekte sırt gürültüsü, uzakta söner
          vec2 cB = vYer + (vec2(gN(vYer / 6.0), gN(vYer / 6.0 + 8.0)) - 0.5) * 5.0; float ca = abs(gN(cB / 19.0) - 0.5), cb = abs(gN(cB / 5.2 + 21.0) - 0.5);
          cat = (smoothstep(0.014, 0.0, ca) + 0.45 * smoothstep(0.018, 0.0, cb)) * (1.0 - smoothstep(25.0, 130.0, uz)); }`}
        vec3 buzR = mix(vec3(0.20, 0.265, 0.285), vec3(0.085, 0.130, 0.150), derin) * (0.8 + 0.4 * gN(vYer / 4.3 + 2.0)); buzR = mix(buzR, vec3(0.5, 0.56, 0.6), cat * 0.6);
        vec3 karR = ${karFoto ? 'kisKarRengi(vYer)' : 'vec3(0.94, 0.945, 0.96)'};
        suR = mix(suR, mix(buzR, karR, gKarM), gBuz); gSu = mix(gSu, 1.0, gBuz);
      }
      diffuseColor.rgb = suR;`)
    // esinti lekeleri: dalgalı ve durgun yerler (yakında onlarca, uzaktan bakınca yüzlerce metrelik)
    .replace('#include <roughnessmap_fragment>', `float esinti = smoothstep(0.34, 0.68, texture2D(tDalga, vYer / 190.0 + uK4).b * 0.30 + texture2D(tDalga, vYer / 83.0 - uK5).b * 0.20 + texture2D(tDalga, vec2(vYer.y, -vYer.x) / 1900.0 + uK4).b * 0.50);
      float roughnessFactor = mix(mix(0.07, 0.22, smoothstep(8.0, 260.0, uz)) * (0.75 + 0.5 * esinti), mix(0.24, 0.92, gKarM), gBuz);`)
    .replace('#include <normal_fragment_maps>', `vec2 eg = (texture2D(tDalga, vYer / 17.0 + uK1).rg - 0.5) * 0.44 + (texture2D(tDalga, vec2(vYer.y, -vYer.x) / 5.3 + uK2).rg - 0.5).yx * vec2(-1.0, 1.0) * 0.40 ${mobil ? '' : '+ (texture2D(tDalga, vYer / 1.55 + uK3).rg - 0.5) * 0.30'};
      eg *= (0.20 + 0.48 * esinti) * (0.35 + 0.65 * smoothstep(0.0, 8.0, sK)) * (1.0 - gBuz) * (1.0 - 0.7 * gBitki) * mix(1.0, 0.5, smoothstep(30.0, 260.0, uz));
      if (gBuz > 0.001) eg += (vec2(gN(vYer / 1.7), gN(vYer / 1.7 + 6.0)) - 0.5) * mix(0.02, 0.16, gKarM) * gBuz;
      vec3 kD = normalize((vec4(-vViewPosition, 0.0) * viewMatrix).xyz); // kameradan yüzeye (dünya)
      eg += kD.xz * (0.012 + 0.040 * esinti) * smoothstep(10.0, 160.0, uz) * (1.0 - gBuz); // yatık bakışta görünen dalga yüzleri bize dönüktür: yansıma ufuktan yukarı kayar
      vec3 nD = normalize(vec3(-eg.x, 1.0, -eg.y)); normal = normalize((viewMatrix * vec4(nD, 0.0)).xyz);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * gKarM * gBuz * ${karFoto ? '0.3' : '1.0'};`)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = material.specularColorBlended = vec3(0.021); material.specularF90 = 0.56; // dalgalı suda yatık bakış yansıması aynadaki kadar güçlü değil')
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { // yansıma: gök (ortam haritası) ve altında karşı kıyının dağları
        vec3 yR = reflect(kD, nD); vec2 yY = normalize(yR.xz + 1e-5); float yT = max(yR.y, 0.0) / max(length(yR.xz), 0.02), uE = texture2D(tUfuk, vec2(atan(yY.y, yY.x) * 0.15915494 + 1.0, 0.5)).r * 0.5;
        float dv = 1.0 - smoothstep(uE * 0.45 - 0.01, uE * 1.35 + 0.025, yT + (gN(yY * 34.0) - 0.5) * 0.02); // geniş geçiş: dalga yüzleri göğü ve yamacı karıştırır
        vec3 dR = mix(vec3(0.094, 0.098, 0.052), vec3(0.118, 0.092, 0.060), gN(yY * 9.0 + 3.0)); dR = mix(dR, vec3(0.80, 0.81, 0.83), uKar * 0.85);
        vec3 dA = irradiance + iblIrradiance;
        #if NUM_DIR_LIGHTS > 0
          vec3 dN = normalize((viewMatrix * vec4(-yY.x * 0.4, 1.0, -yY.y * 0.4, 0.0)).xyz); dA += directionalLights[0].color * max(0.0, dot(dN, directionalLights[0].direction));
        #endif
        vec3 gR = radiance * uYans; gR = mix(gR, vec3(dot(gR, vec3(0.3, 0.59, 0.11))) * vec3(0.84, 1.0, 1.12), 0.45 + 0.35 * gBuz) * (1.0 - 0.45 * gBuz);
        radiance = mix(gR, mix(dR * dA * RECIPROCAL_PI, gR, 0.30), dv * (1.0 - 0.6 * gBuz)); // %30: dağla aradaki pus
      }`)
    // sığ suda parıltı saydamlıkla sönmesin: saydamlık yalnız suyun rengine uygulanır, yansıma üstüne biner
    .replace('#include <opaque_fragment>', `float fr = clamp(dot(reflectedLight.indirectSpecular + reflectedLight.directSpecular, vec3(0.333)) * 1.4 + 0.02, 0.0, 1.0), aS = gSu + (1.0 - gSu) * fr;
      outgoingLight = ((totalDiffuse + totalEmissiveRadiance) * gSu + totalSpecular) / max(aS, 0.02); diffuseColor.a = aS * gYuz;
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'balikSu1' + (karFoto ? 'k' : '') + (mobil ? 'm' : ''); return m;
}

function kiyiMalzemesi(U, g, karFoto, mobil, R) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), [[1.9, 0.07], [17, 0.09]], { karFoto }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { eski(s, r); KOSE(s, 'attribute float aYol; varying float vYol;', 'vYol = aYol;'); Object.assign(s.uniforms, { tSinir: U.tSinir, tCakil: U.tCakil, tCakilN: U.tCakilN, tOt: U.tOt, uFoto: U.uFoto });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vYer; varying float vYol; uniform sampler2D tSinir, tCakil, tCakilN, tOt; uniform float uFoto; ${GURULTU} float kIslak = 0.0, kCakil = 1.0, kKaba = 1.0;`)
    .replace('diffuseColor.rgb *= dkT;', `diffuseColor.rgb *= dkT;
      ${kiyiCoz(g)}
      { float dd = -sK, nA = gN(vYer / 9.0 + 4.0), nC = gN(vYer / 3.3 + 7.0), px = length(fwidth(vYer)), nK = gN(vYer / 140.0 + 2.0); // nK: kıyının yer yer geniş, yer yer dar çakıl payı
        vec3 c1 = texture2D(tCakil, vYer / 2.3).rgb, c2 = texture2D(tCakil, vec2(vYer.y, -vYer.x) / 7.1 + 0.37).rgb; float cl = mix(0.62, dot(c1 * 0.6 + c2 * 0.4, vec3(0.3, 0.59, 0.11)), uFoto);
        vec3 cak = mix(vec3(0.150, 0.134, 0.106), vec3(0.252, 0.228, 0.182), clamp(nA * 0.7 + nC * 0.5 - 0.1, 0.0, 1.0)) * mix(0.95, 0.30 + 1.12 * cl, 0.9) * mix(vec3(1.0), c1 / max(dot(c1, vec3(0.333)), 0.05), 0.35 * uFoto);
        float yk = 1.0 - smoothstep(0.012, 0.05, px); if (yk > 0.01) { // tek tek iri taşlar (yalnız yakında), açık ve koyu
          vec2 tp = vYer / 0.165 + (vec2(nC, nA) - 0.5) * 3.0, ti = floor(tp), tk = vec2(gH(ti), gH(ti + 7.3)), tf = fract(tp) - 0.5 - (tk - 0.5) * 0.5; float th = gH(ti + 3.1), tr = 0.10 + 0.20 * tk.x * th, ta = tk.y * 3.1, td = length(vec2(tf.x * cos(ta) + tf.y * sin(ta), (tf.y * cos(ta) - tf.x * sin(ta)) * (1.1 + 0.8 * tk.x)));
          float tv = step(0.50, gH(ti + 1.7)) * yk; cak *= mix(1.0, (th < 0.45 ? 0.50 + 0.3 * th : 1.05 + 0.65 * th) * (1.10 - 0.30 * td / tr), tv * smoothstep(tr, tr - 0.06, td)); }
        kKaba = smoothstep(0.30, 0.62, gN(vYer / 5.3 + 13.0) * 0.6 + nC * 0.4); cak = mix(dot(cak, vec3(0.333)) * vec3(1.10, 1.02, 0.80) * 0.94, cak, 0.35 + 0.65 * kKaba); kKaba = 0.35 + 0.65 * kKaba; // yer yer ince kum
        // çayır: çakıl payından sonra başlar; ıslak bitkili yerde suyun dibine kadar iner
        float otB = mix(1.8 + 4.2 * nK, -1.5, gBitki), otM = smoothstep(otB, otB + 3.2, dd + (nA - 0.5) * 3.2 + (nC - 0.5) * 2.4); vec3 ot = mix(vec3(0.062, 0.082, 0.030), vec3(0.116, 0.112, 0.052), clamp(nC * 1.2 - 0.1 + smoothstep(5.0, 15.0, dd) * 0.35 - gBitki * 0.5, 0.0, 1.0));
        ot *= mix(1.0, dot(texture2D(tOt, vYer / 5.9).rgb, vec3(0.3, 0.59, 0.11)) * 4.2, 0.85 * uFoto); kCakil = 1.0 - otM;
        diffuseColor.rgb = mix(cak, ot, otM) * dkT;
        // ıslak bant ve su altı: koyu, suya doğru yosunlu
        kIslak = smoothstep(1.9 + nC, 0.5, dd); diffuseColor.rgb *= 1.0 - 0.50 * kIslak; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.034, 0.046, 0.026) * (0.6 + 0.9 * cl), 0.75 * smoothstep(0.2, 7.0, sK + (nC - 0.5) * 2.0));
        diffuseColor.a = (1.0 - smoothstep(5.0, 15.0, dd + (nA - 0.5) * 7.0 + (nC - 0.5) * 3.0)) * smoothstep(18.5, 14.5, dd) * smoothstep(15.0, 11.0, sK) * smoothstep(3.7, 5.2, abs(vYol)) * (1.0 - smoothstep(${(R * 0.68).toFixed(1)}, ${(R * 0.92).toFixed(1)}, length(vViewPosition))); if (diffuseColor.a < 0.01) discard; }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.70, kIslak);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${mobil ? '' : 'if (uFoto > 0.5) { vec3 cn = texture2D(tCakilN, vYer / 2.3).xyz * 2.0 - 1.0; cn.xy *= 0.48 * kCakil * kKaba * (1.0 - dkKarM); vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT)); vec3 kB = -cross(normal, kT); normal = normalize(kT * cn.x + kB * cn.y + normal * max(0.3, cn.z)); }'}`); };
  m.customProgramCacheKey = () => anahtar + 'balikKiyi1' + (mobil ? 'm' : ''); return m;
}
function tasMalzemesi(U, karFoto) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.93, metalness: 0 }), [[0.35, 0.16], [1.7, 0.12]], { karFoto }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { eski(s, r); s.uniforms.tKaya = U.tKaya; s.uniforms.uFoto = U.uFoto; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tKaya; uniform float uFoto;')
    .replace('diffuseColor.rgb *= dkT;', `diffuseColor.rgb *= dkT; if (uFoto > 0.5) { vec3 an = abs(vDkN); vec2 ku = (an.y > max(an.x, an.z) ? vDk.xz : an.x > an.z ? vDk.zy : vDk.xy) / 1.7; diffuseColor.rgb *= mix(vec3(1.0), texture2D(tKaya, ku).rgb / vec3(0.045, 0.036, 0.026), 0.75); }
      diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.22, -0.02, vDk.y - ${V.su.toFixed(2)});`); }; // su çizgisinde ıslak ve koyu
  m.customProgramCacheKey = () => anahtar + 'balikTas1'; return m;
}
function otMalzemesi(karFoto) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), [[1.7, 0.12]], { karFoto }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { eski(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);') // yaprağın arkası kararmasın
    .replace('diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);', 'dkKarM *= 0.30;\n diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);'); }; // ot karın içinden görünür
  m.customProgramCacheKey = () => anahtar + 'balikOt1'; return m;
}
function tasBicimi(ay) { // köşeli volkanik taş: yirmi yüzlünün köşeleri düzlemlerle kesilir
  const g = new THREE.IcosahedronGeometry(1, ay), p = g.attributes.position, r = rasgele(53), D = Array.from({ length: 7 }, () => { const a = r() * 6.28, y = r() * 1.5 - 0.5, k = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * k, y, Math.sin(a) * k, 0.62 + 0.25 * r()]; });
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; for (const [a, b, c, h] of D) { const v = q[0] * a + q[1] * b + q[2] * c - h; if (v > 0) { q[0] -= a * v; q[1] -= b * v; q[2] -= c * v; } } p.setXYZ(i, q[0], q[1] * 0.72, q[2]); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
function otBicimi(n) { // bir öbek: n yaprak, her biri 3 üçgen
  const P = [], N = [], C = [], I = [], r = rasgele(29);
  for (let e = 0; e < n; e++) { const b = (e / n) * 6.28 + r(), yat = 0.15 + 0.45 * r(), h = 0.65 + 0.45 * r(), x = Math.cos(b) * 0.16 * r(), z = Math.sin(b) * 0.16 * r(), w = 0.020 + 0.012 * r(), sx = -Math.sin(b) * w, sz = Math.cos(b) * w, k = P.length / 3;
    for (const [v, g, t] of [[0, 1, 0.45], [0, -1, 0.45], [0.55, 0.8, 0.85], [0.55, -0.8, 0.85], [1, 0, 1.2]]) { const o = yat * v * v; P.push(x + Math.cos(b) * o + sx * g, h * v * (1 - 0.25 * yat * v), z + Math.sin(b) * o + sz * g); N.push(Math.cos(b) * 0.35, 0.93, Math.sin(b) * 0.35); C.push(t, t, t * (0.95 - 0.1 * v)); }
    I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
function regulatorAgi() { // eşik duvarı, üç ayak, üstünde dar geçit, iki yanda kanat duvarı (yalnız iki ucunun yeri bilinir)
  const [[ax, az], [bx, bz]] = V.regulator, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, P = [], N = [], I = [];
  const kutu = (u0, u1, v0, v1, y0, y1) => { const c = (u, y, v) => [ax + ux * u - uz * v - MX, y, az + uz * u + ux * v - MZ], yon = (u, y, v) => [ux * u - uz * v, y, uz * u + ux * v];
    for (const [n, q] of [[[0, 1, 0], [[u0, y1, v0], [u0, y1, v1], [u1, y1, v1], [u1, y1, v0]]], [[0, 0, 1], [[u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1]]], [[0, 0, -1], [[u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0]]], [[1, 0, 0], [[u1, y0, v1], [u1, y0, v0], [u1, y1, v0], [u1, y1, v1]]], [[-1, 0, 0], [[u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0]]]]) { const k = P.length / 3; for (const w of q) { P.push(...c(...w)); N.push(...yon(...n)); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
  kutu(0, L, -0.3, 0.3, -4, 0.15); for (const u of [L * 0.33, L * 0.5, L * 0.67]) kutu(u - 0.25, u + 0.25, -1.4, 1.4, -4, 1.6); kutu(L * 0.33 - 0.25, L * 0.67 + 0.25, -0.6, 0.6, 1.6, 1.8);
  for (const u of [0, L]) kutu(u - 0.25, u + 0.25, -11, 14, -4, 1.3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

export function balikKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'balikgolu'; if (!V) return { grup, sayi: { cizim: 0, ucgen: 0 } };
  const SU = V.su, R = mobil ? 380 : 640, RE = mobil ? 130 : 240, SAY = mobil ? { hucre: 420, tas: 70, ot: 110 } : { hucre: 1500, tas: 260, ot: 420 }, sayi = { cizim: 0, ucgen: 0 }, nefes = () => new Promise((r) => setTimeout(r, 0));
  let gece = 0, dunya = null; const iri = []; // iri: kıyıdaki diz boyu ve daha büyük taşlar [x, z, r], içinden geçilmez

  // ---- sürüş: su yüzünün altında sabit zemin, çamur gibi direnç; kışın buz ----
  const donmus = () => (zemin.hava?.kar ?? 0) > DON, icte = (x, z) => (G && x > V.kutu[0] && x < V.kutu[2] && z > V.kutu[1] && z < V.kutu[3] ? G.kiyi(x, z) : -DIS), taban = () => (donmus() ? SU : SU - SIG);
  const SAR = { y: (e) => (x, z) => { const v = e(x, z); return v < SU && icte(x, z) > 0 ? Math.max(v, taban()) : v; }, gorunurY: (e) => (x, z) => { const v = e(x, z); return v < SU && icte(x, z) > 0 ? Math.max(v, taban()) : v; },
    camur: (e) => (x, z) => { const s = icte(x, z); return s <= 0 || donmus() ? e(x, z) : Math.max(e(x, z), smo(0, 1.5, s)); }, zeminTuru: (e) => (x, z) => (icte(x, z) > 0.4 ? (donmus() ? 'buz' : 'camur') : e(x, z)), bitkiYok: (e) => (x, z) => icte(x, z) > -1 || e(x, z) }, benim = {};
  const sar = () => { for (const ad in SAR) { const e = zemin[ad]; if (typeof e !== 'function' || e === benim[ad]) continue; zemin[ad] = benim[ad] = SAR[ad](e.bind(zemin)); } }; // köyler sonradan yüklenip bu işlevleri yeniden yazar: her çağrıda bakılır

  async function kurulum() {
    if (!G) G = golAlani(V, mobil ? 10 : 8); sar(); await nefes();
    let karFoto = false; try { const d = AYAR.malzeme?.('arazi', {}, THREE); karFoto = !!d?.customProgramCacheKey?.().includes('kf2'); d?.dispose(); } catch { /* üslup yoksa düz kar rengi */ } // kar rengi arazininkiyle aynı yoldan
    const bos = new THREE.DataTexture(new Uint8Array([160, 155, 148, 255]), 1, 1); bos.needsUpdate = true;
    const tS = new THREE.DataTexture(G.D, G.nx, G.nz, THREE.RGFormat); tS.magFilter = tS.minFilter = THREE.LinearFilter; tS.unpackAlignment = 1; tS.needsUpdate = true;
    const v2 = () => ({ value: new THREE.Vector2() }), U = { tSinir: { value: tS }, uYans: { value: 7 }, uT: { value: 0 }, uK1: v2(), uK2: v2(), uK3: v2(), uK4: v2(), uK5: v2(), tDalga: { value: dalgaDokusu() }, tUfuk: { value: ufukTablosu(zemin.uzak) }, tCakil: { value: bos }, tCakilN: { value: bos }, tOt: { value: bos }, tKaya: { value: bos }, uFoto: { value: 0 } }; await nefes();
    const ekle = (o, ad, sira) => { o.name = 'balikgolu_' + ad; o.position.set(MX, SU, MZ); o.receiveShadow = true; o.renderOrder = sira; o.updateMatrixWorld(); grup.add(o); return o; };
    const su = ekle(new THREE.Mesh(suAgi(G), suMalzemesi(U, G, karFoto, mobil)), 'su', 2); await nefes();
    // kıyı bandı: arazi karosunun 20 m'lik üçgenlerinin aynısı (köşegen de aynı), üstüne boyanır
    const MK = SAY.hucre * 2, kP = new Float32Array(MK * 3), kN = new Float32Array(MK * 3), kY = new Float32Array(MK), kI = new Uint16Array(SAY.hucre * 6), kg = new THREE.BufferGeometry(); for (const [ad, d, n] of [['position', kP, 3], ['normal', kN, 3], ['aYol', kY, 1]]) kg.setAttribute(ad, new THREE.BufferAttribute(d, n).setUsage(THREE.DynamicDrawUsage)); kg.setIndex(new THREE.BufferAttribute(kI, 1).setUsage(THREE.DynamicDrawUsage)); kg.setDrawRange(0, 0); kg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.5);
    const kiyi = ekle(new THREE.Mesh(kg, kiyiMalzemesi(U, G, karFoto, mobil, R)), 'kiyi', 1);
    const ornekli = (g, m, n, ad) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, new THREE.Color(1, 1, 1)); o.count = 0; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), RE * 1.5); return ekle(o, ad, 0); };
    const tas = ornekli(tasBicimi(mobil ? 0 : 1), tasMalzemesi(U, karFoto), SAY.tas, 'tas'), ot = ornekli(otBicimi(mobil ? 6 : 9), otMalzemesi(karFoto), SAY.ot, 'ot'); tas.castShadow = !mobil;
    const reg = ekle(new THREE.Mesh(regulatorAgi(), dokuEkle(new THREE.MeshStandardMaterial({ color: '#8f8c84', roughness: 0.9, metalness: 0 }), [[0.9, 0.14], [6, 0.12]], { karFoto })), 'regulator', 0), [rx, rz] = V.regulator[0];
    Promise.all([doku('cakil_renk'), mobil ? null : doku('cakil_normal', { renk: false }), doku('cayir_renk'), doku('kaya_renk')]).then(([a, b, c, k]) => { if (!a || !c || !k || (!mobil && !b)) return; U.tKaya.value = k; U.tCakil.value = a; U.tCakilN.value = b ?? bos; U.tOt.value = c; U.uFoto.value = 1; }).catch(() => {});
    dunya = { U, su, kiyi, kg, tas, ot, reg, rx, rz, kP, kN, kY, kI, x: 1e9, z: 1e9, sonra: 0, eksik: 0 }; say();
    { const [[ax, az], [bx, bz]] = V.regulator, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, duvar = (u, v0, v1) => [ax + ux * u - uz * v0, az + uz * u + ux * v0, ax + ux * u - uz * v1, az + uz * u + ux * v1, 0.35]; // regülatör: kanat duvarları ve ayaklar katı, eşiğin üstünde yürünür
      katiEkle(zemin, [duvar(0, -11, 14), duvar(L, -11, 14), ...[0.33, 0.5, 0.67].map((q) => duvar(L * q, -1.4, 1.4))]); cizilendeYuru(zemin, reg, [[Math.min(ax, bx) - 14, Math.min(az, bz) - 14, Math.max(ax, bx) + 14, Math.max(az, bz) + 14]]); }
    const eskiE = zemin.engelMi; zemin.engelMi = (x, z, ...k) => { if (iri.length && Math.abs(x - dunya.x) < RE + 80 && Math.abs(z - dunya.z) < RE + 80) for (const [a, b, r] of iri) if ((x - a) * (x - a) + (z - b) * (z - b) < r * r) return true; return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  }

  const yolUz = (x, z) => { let e = 40, yan = 1; for (const p of V.yol) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], ex = p[i] - ax, ez = p[i + 1] - az; if (Math.min(ax, p[i]) > x + e || Math.max(ax, p[i]) < x - e || Math.min(az, p[i + 1]) > z + e || Math.max(az, p[i + 1]) < z - e) continue; const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < e) { e = d; yan = (x - ax) * ez - (z - az) * ex >= 0 ? 1 : -1; } } return e * yan; }; // işaretli: köşeler arasında doğrusal
  const araziY = (x, z) => { const iz = zemin.izgara(x, z); return iz.dx === 20 ? iz.yukseklik(x, z) : NaN; };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
  function tazele(px, pz) { // oyuncunun çevresindeki kıyı: bant, taşlar, otlar
    const D = dunya, B = 20, { kP, kN, kY, kI } = D, no = new Map(); let n = 0, m = 0, eksik = 0; D.x = px; D.z = pz;
    const kose = (i, j) => { const k = i * 65536 + j; let q = no.get(k); if (q !== undefined) return q; const x = i * B, z = j * B, y = araziY(x, z); if (y !== y || n >= SAY.hucre * 2) { no.set(k, -1); return -1; } const e = araziY(x + B, z) - araziY(x - B, z), f = araziY(x, z + B) - araziY(x, z - B), L = Math.hypot(e, 2 * B, f) || 1;
      kP[n * 3] = x - MX; kP[n * 3 + 1] = y - SU; kP[n * 3 + 2] = z - MZ; kN[n * 3] = e === e ? -e / L : 0; kN[n * 3 + 1] = e === e && f === f ? (2 * B) / L : 1; kN[n * 3 + 2] = f === f ? -f / L : 0; kY[n] = yolUz(x, z); no.set(k, n); return n++; };
    const hucre = new Map(); for (const [ax, az, bx, bz] of G.parca) { const L = Math.hypot(bx - ax, bz - az); if (Math.hypot((ax + bx) / 2 - px, (az + bz) / 2 - pz) > R + L / 2 + 20) continue; for (let u = 0, k = Math.max(1, Math.ceil(L / 10)); u <= k; u++) { const x = ax + ((bx - ax) * u) / k, z = az + ((bz - az) * u) / k, r = Math.hypot(x - px, z - pz); if (r > R) continue; const i = Math.floor(x / B), j = Math.floor(z / B); for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) { const h = a * 65536 + c, v = hucre.get(h); if (v === undefined || v[2] > r) hucre.set(h, [a, c, r]); } } } // kıyı çizgisinin geçtiği hücreler ve komşuları (en az 20 m)
    for (const [i, j] of [...hucre.values()].sort((a, b) => a[2] - b[2])) { if (m >= SAY.hucre) break; const x = i * B, z = j * B; let a0 = 99, a1 = -99; for (const [u, w] of [[0, 0], [B, 0], [0, B], [B, B], [B / 2, B / 2]]) { const s = G.kiyi(x + u, z + w); a0 = Math.min(a0, s); a1 = Math.max(a1, s); } if (a1 < -18 || a0 > 14) continue;
      const a = kose(i, j), b = kose(i + 1, j), c = kose(i, j + 1), d = kose(i + 1, j + 1); if (a < 0 || b < 0 || c < 0 || d < 0) { eksik++; continue; } kI.set([a, c, b, b, c, d], m * 6); m++; }
    D.kg.setDrawRange(0, m * 6); for (const ad of ['position', 'normal', 'aYol']) D.kg.attributes[ad].needsUpdate = true; D.kg.index.needsUpdate = true; D.kg.boundingSphere.center.set(px - MX, 0, pz - MZ);
    // taş ve ot: kıyı parçası boyunca sabit tohum (oyuncu geri gelince aynı yerde)
    let nt = 0, no_ = 0; iri.length = 0; const adim = mobil ? 3.2 : 1.6, L0 = G.parca.map((p, q) => [Math.hypot((p[0] + p[2]) / 2 - px, (p[1] + p[3]) / 2 - pz), q]).filter((q) => q[0] < RE + 60).sort((a, b) => a[0] - b[0]);
    for (const [, q] of L0) { const [ax, az, bx, bz] = G.parca[q], L = Math.hypot(bx - ax, bz - az) || 1, r = rasgele(q * 7919 + 11); let nx = (bz - az) / L, nz = -(bx - ax) / L; if (G.kiyi((ax + bx) / 2 + nx * 6, (az + bz) / 2 + nz * 6) > 0) { nx = -nx; nz = -nz; }
      for (let u = r() * adim; u < L; u += adim) { const sec = r(), o = r(), b1 = r(), b2 = r(), b3 = r(), tx = ax + ((bx - ax) * u) / L, tz = az + ((bz - az) * u) / L, bitki = G.bitki(tx, tz), taslik = smo(0.42, 0.70, gurultu(tx / 41, tz / 41)); if (Math.hypot(tx - px, tz - pz) > RE) continue;
        if (sec < 0.12 + 0.55 * taslik * (1 - bitki)) { if (nt >= SAY.tas) continue; const d = -4 + 8.5 * o, x = tx + nx * d, z = tz + nz * d, y = araziY(x, z), c = 0.13 + 0.62 * b1 ** 4 + 0.16 * taslik * b2; if (y !== y || y < SU - 0.9 || Math.abs(yolUz(x, z)) < 5.4) continue;
          _q.setFromAxisAngle(_Y, b2 * 6.28); _p.set(x - MX, y - SU + c * 0.18, z - MZ); _s.set(c * (0.8 + 0.5 * b3), c * (0.65 + 0.5 * b2), c * (0.8 + 0.4 * b1)); if (c > 0.45) iri.push([x, z, c * 0.95]); dunya.tas.setMatrixAt(nt, _m.compose(_p, _q, _s)); const k = 0.16 + 0.17 * b3; dunya.tas.setColorAt(nt++, _c.setRGB(k * 1.05, k, k * 0.92)); }
        else if (sec > 0.62 - 0.5 * bitki) { if (no_ >= SAY.ot) continue; const d = bitki > 0.35 ? -3.5 + 6 * o : 2.5 + 9 * o ** 1.4, x = tx + nx * d, z = tz + nz * d, y = araziY(x, z), c = bitki > 0.35 ? 0.65 + 0.5 * b1 : 0.20 + 0.22 * b1; if (y !== y || y < SU - 0.5 || Math.abs(yolUz(x, z)) < 5) continue;
          _q.setFromAxisAngle(_Y, b2 * 6.28); _p.set(x - MX, y - SU - 0.03, z - MZ); _s.set(c * (0.9 + 0.5 * b3), c, c * (0.9 + 0.5 * b3)); dunya.ot.setMatrixAt(no_, _m.compose(_p, _q, _s)); const k = b3 * 0.7; dunya.ot.setColorAt(no_++, _c.setRGB(0.135 + 0.13 * k, 0.165 + 0.055 * k, 0.060 + 0.030 * k)); } } }
    for (const [o, k] of [[D.tas, nt], [D.ot, no_]]) { o.count = k; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; o.boundingSphere.center.set(px - MX, 0, pz - MZ); }
    D.eksik = eksik; D.sonra = performance.now() + 1500; say(); // karo daha gelmediyse biraz sonra yeniden
  }
  function say() { let c = 0, u = 0; for (const o of grup.children) { const g = o.geometry, a = Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count) / 3, k = o.isInstancedMesh ? o.count : 1; if (!a || !k || !o.visible) continue; c++; u += a * k; } sayi.cizim = c; sayi.ucgen = Math.round(u); }

  const hazir = kurulum().catch((h) => { console.error('Balık Gölü kurulamadı', h); });
  return { grup, sayi, hazir, kiyi: (x, z) => icte(x, z), geceAyarla(g) { gece = g; },
    konum(px, pz) { // her karede
      const D = dunya; if (!D) return; sar(); const U = D.U, t = performance.now() / 1000, e = grup.parent?.environmentIntensity ?? 1, kay = (u, a, b) => u.value.set((t * a) % 1, (t * b) % 1), kutu = V.kutu, uz = Math.hypot(Math.max(kutu[0] - px, 0, px - kutu[2]), Math.max(kutu[1] - pz, 0, pz - kutu[3]));
      U.uT.value = t % 5711.99; // sin(1,1 t) sarılırken atlamaz (1000 × 2π / 1,1)
      kay(U.uK1, -0.030, -0.018); kay(U.uK2, 0.046, -0.063); kay(U.uK3, -0.20, -0.15); kay(U.uK4, -0.0055, -0.0032); kay(U.uK5, -0.0093, -0.0055);
      U.uYans.value = (Math.min(0.7, Math.max(0.03, e * 4.6)) / Math.max(e, 0.004)) * (1 - 0.45 * gece); // yansıma gök kadar parlak (ortam ışığı kısık tutulur)
      const yakin = uz < R; if (D.kiyi.visible !== yakin) { D.kiyi.visible = yakin; D.tas.visible = D.ot.visible = yakin; say(); } D.reg.visible = Math.hypot(px - D.rx, pz - D.rz) < (mobil ? 700 : 1500);
      if (yakin && (Math.hypot(px - D.x, pz - D.z) > RE * 0.25 || (D.eksik && performance.now() > D.sonra))) tazele(px, pz);
    } };
}
