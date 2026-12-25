// Eleşkirt yapılarının ortak çizim araçları: örgü (köşe rengi + gece ışığı), paylaşılan malzemeler, kurulum (çarpışma ve yürünen yüzey sarması).
//   Gece ışığı dokuyla: her köşenin uv'si küçük bir paletten renk (sütun) ve parlaklık (satır) seçer; tek malzemede turuncu, yeşil ve beyaz ışık olur, yeni ışık kaynağı yok.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

export const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const sirala = (n, f) => Array.from({ length: n }, (_, i) => f(i)), uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), ara = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), bir = (v) => Math.round(v * 10) / 10;
export const orta = (P) => P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]), cift = (p) => (Array.isArray(p[0]) ? p : sirala(p.length / 2, (i) => [p[i * 2], p[i * 2 + 1]]));
const kis = (t) => Math.min(1, Math.max(0, t)), UST = [0, 1, 0];

// ---- gece paleti: sütunlar (karanlık, turuncu, yeşil, sıcak beyaz, soğuk beyaz), satırlar parlaklık ----
const ISIK = [[0, 0, 0], [255, 104, 18], [22, 255, 92], [255, 214, 150], [214, 230, 255]], SATIR = 16;
export const KARANLIK = [0, 0], TURUNCU = 1, YESIL = 2, SICAK = 3, SOGUK = 4;
const isikUv = ([k, b]) => [(k + 0.5) / ISIK.length, (0.5 + kis(b) * (SATIR - 1)) / SATIR];
function palet() { const n = ISIK.length, d = new Uint8Array(n * SATIR * 4); for (let j = 0; j < SATIR; j++) ISIK.forEach((r, i) => { for (let e = 0; e < 3; e++) d[(j * n + i) * 4 + e] = Math.round(r[e] * (j / (SATIR - 1)) ** 0.8); d[(j * n + i) * 4 + 3] = 255; }); const t = new THREE.DataTexture(d, n, SATIR); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

const RENK = new Map(), renkAl = (h) => { let c = RENK.get(h); if (!c) { const q = new THREE.Color(h); RENK.set(h, (c = [q.r, q.g, q.b])); } return c; };
export class Orgu {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  // N: dışbükey çokgenin köşeleri; dis: yüzün baktığı yön (sırayı kendisi düzeltir); nk: köşe normalleri; gece: [renk, parlaklık] ya da köşe başına
  cok(N, renk, dis, { nk = null, gece = KARANLIK } = {}) {
    const [a, b, c] = [N[0], N[1], N[2]], g = [0, 0, 0]; for (let k = 1; k + 1 < N.length; k++) { const u = [0, 1, 2].map((e) => N[k][e] - a[e]), v = [0, 1, 2].map((e) => N[k + 1][e] - a[e]); g[0] += u[1] * v[2] - u[2] * v[1]; g[1] += u[2] * v[0] - u[0] * v[2]; g[2] += u[0] * v[1] - u[1] * v[0]; }
    const l = Math.hypot(...g); if (l < 1e-7) return; const ters = g[0] * dis[0] + g[1] * dis[1] + g[2] * dis[2] < 0, y = g.map((v) => (ters ? -v : v) / l), k0 = this.p.length / 3, r = renkAl(renk), tek = !Array.isArray(gece[0]);
    N.forEach((q, i) => { this.p.push(...q); this.n.push(...(nk ? nk[i] : y)); this.c.push(...r); this.u.push(...isikUv(tek ? gece : gece[i])); }); for (let k = 1; k + 1 < N.length; k++) this.i.push(k0, k0 + (ters ? k + 1 : k), k0 + (ters ? k : k + 1));
  }
  geo([ox, oy, oz]) { const g = new THREE.BufferGeometry(), P = new Float32Array(this.p); for (let i = 0; i < P.length; i += 3) { P[i] -= ox; P[i + 1] -= oy; P[i + 2] -= oz; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

let ortak = null;
export function malzemeler(mobil) {
  if (ortak?.mobil === mobil) return ortak; const isik = palet(), o = { vertexColors: true, emissive: '#ffffff', emissiveMap: isik, emissiveIntensity: 0 };
  const yap = (ek) => { const m = AYAR.malzeme?.('bina', { ...o }, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o }); Object.assign(m, ek); m.userData.outlineParameters = { visible: false }; return m; };
  return (ortak = { mobil, yapi: yap({ roughness: 0.82 }), metal: yap({ roughness: 0.4, metalness: 0.35 }) });
}

// B: bir bölümün kurucusu. A yapı, M metal örgüsü; engel [x0, z0, x1, z1, yarıçap]; yuru: (x, z) → kot ya da null (f.yer: kaba yerleri)
export function kurucu(mobil, Y) {
  const A = new Orgu(), M = new Orgu(), B = { A, M, mobil, Y, engel: [], yuru: [], lamba: [] };
  // iki nokta arası prizma (düz yüzlü: duz)
  B.boru = (p, q, r, renk, { m = mobil ? 4 : 8, r2 = r, gece, duz = false, G = A, uc = false } = {}) => {
    const d = [0, 1, 2].map((e) => q[e] - p[e]), l = Math.hypot(...d) || 1, t = d.map((v) => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : UST; let u = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const n = (k) => { const s = ((k + 0.5) / m) * 2 * Math.PI; return [0, 1, 2].map((e) => u[e] * Math.cos(s) + w[e] * Math.sin(s)); }, s = (o, n1, rr) => o.map((v, e) => v + n1[e] * rr); for (let k = 0; k < m; k++) { const a1 = n(k), b1 = n(k + 1); G.cok(r2 < 1e-3 ? [s(p, a1, r), s(p, b1, r), q] : [s(p, a1, r), s(p, b1, r), s(q, b1, r2), s(q, a1, r2)], renk, n(k + 0.5), { nk: duz ? null : r2 < 1e-3 ? [a1, b1, n(k + 0.5)] : [a1, b1, b1, a1], gece: Array.isArray(gece?.[0]) ? (r2 < 1e-3 ? [gece[0], gece[0], gece[1]] : [gece[0], gece[0], gece[1], gece[1]]) : gece }); }
    if (uc) G.cok(sirala(m, (k) => s(q, n(k), r2)), renk, t, { gece: Array.isArray(gece?.[0]) ? gece[1] : gece });
  };
  // dik kutu: merkez (x, z), yarı boylar, u yönü [ux, uz]
  B.kutu = (x, z, hu, hv, y0, y1, renk, { U = [1, 0], gece, alt = false, ust = true, ustRenk = renk, G = A } = {}) => { const q = (s, t, y) => [x + U[0] * s * hu - U[1] * t * hv, y, z + U[1] * s * hu + U[0] * t * hv], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; K.forEach((a, i) => { const b = K[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; G.cok([q(...a, y0), q(...b, y0), q(...b, y1), q(...a, y1)], renk, [U[0] * m[0] - U[1] * m[1], 0, U[1] * m[0] + U[0] * m[1]], { gece }); }); if (ust) G.cok(K.map((k) => q(...k, y1)), ustRenk, UST, { gece }); if (alt) G.cok(K.map((k) => q(...k, y0)), renk, [0, -1, 0], { gece }); };
  // araziye uyan döşeme: dışbükey dörtgen
  B.yama = (P, e, renk, { adim = mobil ? 8 : 5, gece } = {}) => { const n = Math.max(1, Math.round(Math.max(uz(P[0], P[1]), uz(P[3], P[2])) / adim)), m = Math.max(1, Math.round(Math.max(uz(P[1], P[2]), uz(P[0], P[3])) / adim)), q = (i, j) => { const w = ara(ara(P[0], P[1], i / n), ara(P[3], P[2], i / n), j / m); return [w[0], Y(...w) + e, w[1]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) A.cok([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], renk, UST, { gece }); };
  // araziye uyan duvar: P → Q; ust: kapak rengi
  B.duvar = (P, Q, h, kal, renk, { ust = renk, engel = true, adim = mobil ? 12 : 6, gece } = {}) => { const l = uz(P, Q), n = Math.max(1, Math.round(l / adim)), d = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l], nx = -d[1], nz = d[0], g = (t, s, y) => { const w = ara(P, Q, t); return [w[0] + (nx * kal * s) / 2, Y(...w) + y, w[1] + (nz * kal * s) / 2]; }; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; for (const s of [-1, 1]) A.cok([g(a, s, -0.5), g(b, s, -0.5), g(b, s, h), g(a, s, h)], renk, [nx * s, 0, nz * s], { gece }); A.cok([g(a, -1, h), g(b, -1, h), g(b, 1, h), g(a, 1, h)], ust, UST, { gece }); } for (const [t, s] of [[0, -1], [1, 1]]) A.cok([g(t, -1, -0.5), g(t, 1, -0.5), g(t, 1, h), g(t, -1, h)], renk, [d[0] * s, 0, d[1] * s], { gece }); if (engel) B.engel.push([...P, ...Q, kal / 2]); };
  B.kot = (P) => Math.max(...P.map((q, i) => Math.max(Y(...q), Y(...ara(q, P[(i + 1) % P.length], 0.5)))));
  return B;
}

// BOLUM: [ad, başlangıç noktası, çiz(B)] — bölüm başına en çok iki ağ (yapı, metal); zemin.yuzeyY ve zemin.engelMi sarılır
export function bolumKur(ad, BOLUM, zemin, mobil) {
  const grup = new THREE.Group(), M = malzemeler(mobil), engel = [], yuru = [], lambalar = []; grup.name = ad; let ucgen = 0;
  for (const [ek, [ox, oz], ciz] of BOLUM) {
    const B = kurucu(mobil, (x, z) => zemin.y(x, z)), K = [ox, zemin.y(ox, oz), oz]; ciz(B); engel.push(...B.engel); yuru.push(...B.yuru); lambalar.push(...B.lamba);
    for (const [A, m, k] of [[B.A, M.yapi, ''], [B.M, M.metal, '_metal']]) { if (!A.i.length) continue; const o = new THREE.Mesh(A.geo(K), m); o.name = `${ad}_${ek}${k}`; o.position.set(...K); o.castShadow = !mobil; o.receiveShadow = true; grup.add(o); ucgen += A.i.length / 3; }
  }
  grup.userData.lambalar = lambalar.map((p) => p.map(bir)); grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  const H = 8, kova = new Map(), goz = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H); engel.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } });
  const yurK = new Map(); yuru.forEach((f, i) => { for (const e of f.yer ?? []) for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const k = (Math.floor(e[0] / H) + p) * 65536 + Math.floor(e[1] / H) + q; if (!yurK.has(k)) yurK.set(k, new Set()); yurK.get(k).add(i); } });
  const yuruY = (x, z) => { let en = null; for (const i of yurK.get(goz(x, z)) ?? []) { const y = yuru[i](x, z); if (y !== null && (en === null || y > en)) en = y; } return en; }, eskiY = zemin.yuzeyY, eskiE = zemin.engelMi;
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k), y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { for (const i of kova.get(goz(x, z)) ?? []) { const [a, b, c, d, r] = engel[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  const geceAyarla = (g = 0) => { M.yapi.emissiveIntensity = M.metal.emissiveIntensity = Math.round(g * 20) / 20; }; geceAyarla(0); return { grup, geceAyarla, engel, yuruY, sayi: { cizim: grup.children.length, ucgen, lamba: lambalar.length } };
}
