// Gezi yerlerinin (balon alanı, Eli at çiftliği, dağ kampları, kayak pisti) ortak parça kurucusu ve dokusu.
// Parca: kutu, boru, yüzey, taş, küre biriktirir; hepsi tek ağ, tek doku (4×4 göz: ahşap, tahta, hasır, branda, saman, taş, deri, çadır…), köşe rengiyle boyanır.
// Böylece bir yerin bütün eşyası 1 çizim. Doku kodla çizilir; kar ve ıslaklık AYAR.malzeme('bina') ile gelir.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

export const GOZ = { ahsap: 0, tahta: 1, hasir: 2, branda: 3, saman: 4, tas: 5, deri: 6, duz: 7, cadir: 8, kabuk: 9, kiremit: 10, kilim: 11, ip: 12, maden: 13, toprak: 14, kar: 15 };
const PAY = 0.014;
export const rastgele = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _nm = new THREE.Matrix3();
const ck = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], bir = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Parca {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.dn = null; }
  // geçici yerleştirme: sonraki parçalar bu dönüşümle eklenir (null: kapat)
  yer(x = null, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.dn = x === null ? null : new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); return this; }
  _k(p, n, c, u, v, g) {
    _v.set(p[0], p[1], p[2]); _n.set(n[0], n[1], n[2]); if (this.dn) { _v.applyMatrix4(this.dn); _n.applyNormalMatrix(_nm.getNormalMatrix(this.dn)); }
    this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z); this.C.push(c.r, c.g, c.b); const w = 0.25 - 2 * PAY; this.U.push((g % 4) * 0.25 + PAY + Math.min(1, Math.max(0, u)) * w, ((g >> 2) & 3) * 0.25 + PAY + Math.min(1, Math.max(0, v)) * w);
  }
  renk(r) { return r.isColor ? r : _c.set(r).clone(); }
  dortgen(a, b, c, d, renk, g = GOZ.duz, uv = [0, 0, 1, 1]) { const n = bir(vek(ck(b, a), ck(c, a))), r = this.renk(renk), [u0, v0, u1, v1] = uv; for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) this._k(p, n, r, u, v, g); return this; }
  // kutu: ortası (x, y, z); pah: kenar pahı (m) ışık tutar. Damar uzun kenar boyunca.
  kutu(x, y, z, w, h, d, renk, g = GOZ.ahsap, { rx = 0, ry = 0, rz = 0, pah = 0, ton = 0 } = {}) {
    const r = this.renk(renk).clone(), eski = this.dn, m = _m.compose(_s.set(x, y, z).clone(), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')).clone(), new THREE.Vector3(1, 1, 1)).clone(); if (ton) r.multiplyScalar(1 + (((x * 12.9 + z * 78.2 + y * 37.7) % 1 + 1) % 1 - 0.5) * 2 * ton); this.dn = eski ? eski.clone().multiply(m) : m;
    const B = [w / 2, h / 2, d / 2], b = Math.min(pah, w / 3, h / 3, d / 3), I = B.map((v) => v - b), ofs = ((x * 3.7 + z * 5.3) % 1 + 1) % 1;
    const yuz = (e, s) => { const a = (e + 1) % 3, c = (e + 2) % 3, La = B[a] * 2, Lc = B[c] * 2, uz = Lc >= La, u1 = Math.min(1, (uz ? La : Lc) / 0.5), u0 = (1 - u1) * ofs, k = (i, j) => { const p = [0, 0, 0]; p[e] = s * B[e]; p[a] = i * I[a]; p[c] = j * I[c]; return p; }, q = s > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -1], [-1, 1], [1, 1], [1, -1]], n = [0, 0, 0]; n[e] = s; for (const i of [0, 1, 2, 0, 2, 3]) { const [A, D] = q[i], ta = (A + 1) / 2, tc = (D + 1) / 2; this._k(k(A, D), n, r, u0 + (uz ? ta : tc) * u1, uz ? tc : ta, g); } };
    for (let e = 0; e < 3; e++) for (const s of [1, -1]) yuz(e, s);
    if (b > 0) for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, c = (e + 2) % 3; for (const sa of [1, -1]) for (const sc of [1, -1]) { const p = (t, ka) => { const o = [0, 0, 0]; o[e] = t * I[e]; o[a] = sa * (ka ? B[a] : I[a]); o[c] = sc * (ka ? I[c] : B[c]); return o; }, n = [0, 0, 0]; n[a] = sa * 0.707; n[c] = sc * 0.707; const L = sa * sc < 0 ? [p(-1, 1), p(1, 1), p(1, 0), p(-1, 0)] : [p(-1, 1), p(-1, 0), p(1, 0), p(1, 1)], r2 = r; for (const i of [0, 1, 2, 0, 2, 3]) { let nn = n; const q = L[i], y = q[a] * sa > I[a] + 1e-6 ? a : c, k = [0, 0, 0]; k[y] = y === a ? sa : sc; nn = bir([n[0] + k[0] * 0.8, n[1] + k[1] * 0.8, n[2] + k[2] * 0.8]); this._k(q, nn, r2, 0.5, i / 5, g); } } }
    this.dn = eski; return this;
  }
  // yol boyunca boru; r: sayı ya da (t) => yarıçap; kapak: uçları kapat; bas: [en, boy] kesit basıklığı
  boru(yol, r, renk, { seg = 7, g = GOZ.duz, kapak = true, bas = null, ust = [0, 1, 0], renkF = null } = {}) {
    const n = yol.length, R = this.renk(renk), H = [], RR = (t) => (typeof r === 'function' ? r(t) : r);
    for (let i = 0; i < n; i++) { const T = bir(ck(yol[Math.min(n - 1, i + 1)], yol[Math.max(0, i - 1)])), U0 = Math.abs(T[0] * ust[0] + T[1] * ust[1] + T[2] * ust[2]) > 0.93 ? [0, 0, 1] : ust, Y = bir(vek(U0, T)), U = vek(T, Y), t = i / (n - 1), rr = RR(t), c = renkF ? this.renk(renkF(t)).clone() : R, h = []; for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = [Y[0] * ca + U[0] * sa, Y[1] * ca + U[1] * sa, Y[2] * ca + U[2] * sa], bx = bas ? bas[0] : 1, by = bas ? bas[1] : 1; h.push({ p: [0, 1, 2].map((q) => yol[i][q] + rr * (Y[q] * ca * bx + U[q] * sa * by)), n: k, c, u: j / seg, v: t }); } H.push({ h, T, o: yol[i], c }); }
    const uc = (a, b, c) => { for (const q of [a, b, c]) this._k(q.p, q.n, q.c, q.u, q.v, g); };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = H[i].h[j], b = H[i].h[j + 1], c = H[i + 1].h[j + 1], d = H[i + 1].h[j]; uc(a, b, c); uc(a, c, d); }
    if (kapak) for (const [q, s] of [[H[0], -1], [H[n - 1], 1]]) { const nn = q.T.map((v) => v * s), o = { p: q.o, n: nn, c: q.c, u: 0.5, v: 0.5 }; for (let j = 0; j < seg; j++) { const a = { ...q.h[j], n: nn, u: 0.5 + 0.5 * Math.cos((j / seg) * 6.283), v: 0.5 + 0.5 * Math.sin((j / seg) * 6.283) }, b = { ...q.h[j + 1], n: nn, u: 0.5 + 0.5 * Math.cos(((j + 1) / seg) * 6.283), v: 0.5 + 0.5 * Math.sin(((j + 1) / seg) * 6.283) }; if (s > 0) uc(a, b, o); else uc(b, a, o); } }
    return this;
  }
  // ızgara yüzey: f(i, j, u, v) → [x, y, z] ya da {p, c, u, v}; normaller komşulardan; cift: arkası da çizilir
  yuzey(sat, sut, f, { renk = '#ffffff', g = GOZ.duz, kapali = false, cift = false, ters = false, kat = [1, 1] } = {}) {
    const R = this.renk(renk), K = []; for (let i = 0; i < sat; i++) { const h = []; for (let j = 0; j < sut; j++) { const u = j / (sut - 1), v = i / (sat - 1), q = f(i, j, u, v), o = Array.isArray(q) ? { p: q } : q; h.push({ p: o.p, c: o.c ? this.renk(o.c).clone() : R, u: o.u ?? u, v: o.v ?? v }); } K.push(h); }
    for (let i = 0; i < sat; i++) for (let j = 0; j < sut; j++) { const jm = kapali && j === 0 ? sut - 2 : Math.max(0, j - 1), jp = kapali && j === sut - 1 ? 1 : Math.min(sut - 1, j + 1), a = ck(K[i][jp].p, K[i][jm].p), b = ck(K[Math.min(sat - 1, i + 1)][j].p, K[Math.max(0, i - 1)][j].p); K[i][j].n = bir(ters ? vek(b, a) : vek(a, b)); }
    for (const [i, k] of [[0, 1], [sat - 1, sat - 2]]) if (K[i].every((q) => Math.hypot(...q.n) < 0.5)) { const t = [0, 1, 2].map((a) => K[k].reduce((o, q) => o + q.n[a], 0)), n = bir(t); for (const q of K[i]) q.n = n; } // kürenin kutbu: komşu sıranın ortalaması
    const katla = (t, k) => { if (k === 1) return t; const q = t * k, i = Math.floor(q), m = q - i; return i % 2 ? 1 - m : m; }, uc = (l, s) => { for (const q of l) this._k(q.p, s < 0 ? q.n.map((v) => -v) : q.n, q.c, katla(q.u, kat[0]), katla(q.v, kat[1]), g); };
    for (let i = 0; i < sat - 1; i++) for (let j = 0; j < sut - 1; j++) { const a = K[i][j], b = K[i][j + 1], c = K[i + 1][j + 1], d = K[i + 1][j]; if (ters) { uc([a, c, b], 1); uc([a, d, c], 1); if (cift) { uc([a, b, c], -1); uc([a, c, d], -1); } } else { uc([a, b, c], 1); uc([a, c, d], 1); if (cift) { uc([a, c, b], -1); uc([a, d, c], -1); } } }
    return this;
  }
  kure(x, y, z, r, renk, { seg = 10, g = GOZ.duz, olcek = [1, 1, 1], kes = 1 } = {}) { const s = Math.max(4, Math.round(seg * 0.6)); return this.yuzey(s + 1, seg + 1, (i, j, u, v) => { const f = v * Math.PI * kes, a = -u * Math.PI * 2; return [x + Math.cos(a) * Math.sin(f) * r * olcek[0], y + Math.cos(f) * r * olcek[1], z + Math.sin(a) * Math.sin(f) * r * olcek[2]]; }, { renk, g, kapali: true, ters: true }); }
  // düzensiz taş: basık, köşeli; kuru duvar, ocak, işaret taşı
  tas(x, y, z, w, h, d, renk, r, ry = 0, detay = 1) {
    const geo = new THREE.IcosahedronGeometry(0.5, detay), p = geo.attributes.position, a = r() * 9, b = r() * 9, c = r() * 9, k = this.renk(renk).clone().multiplyScalar(0.78 + r() * 0.42);
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const s = 1 + 0.16 * Math.sin(_v.x * 9 + a) * Math.cos(_v.y * 8 + b) + 0.12 * Math.sin(_v.z * 11 + c); const q = [_v.x, _v.y, _v.z].map((t) => Math.sign(t) * Math.pow(Math.abs(t) * 2, 0.62) * 0.5 * s); p.setXYZ(i, q[0] * w, q[1] * h, q[2] * d); }
    geo.computeVertexNormals(); return this.ekle(geo, k, _m.makeRotationY(ry).setPosition(x, y, z).clone(), GOZ.tas);
  }
  ekle(geo, renk, m = null, g = GOZ.duz) { const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position, n = q.attributes.normal, t = q.attributes.uv, eski = this.dn, r = this.renk(renk); if (m) this.dn = eski ? eski.clone().multiply(m) : m; for (let i = 0; i < p.count; i++) { let u = t?.getX(i), v = t?.getY(i); if (t === undefined) { u = (p.getX(i) * 0.9 + p.getY(i) * 0.4 + 50) % 1; v = (p.getZ(i) * 0.9 + p.getY(i) * 0.5 + 50) % 1; } this._k([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], r, u, v, g); } this.dn = eski; geo.dispose(); return this; }
  get ucgen() { return this.P.length / 9; }
  geometri() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
  ag(ad, { golge = true, cift = false } = {}) { const m = new THREE.Mesh(this.geometri(), geziMalzeme(cift)); m.name = ad; m.castShadow = golge; m.receiveShadow = true; return m; }
}

let atlas = null; const malz = [];
export function geziMalzeme(cift = false) { return (malz[+cift] ??= AYAR.malzeme?.('bina', { vertexColors: true, map: geziDoku(), ...(cift ? { side: THREE.DoubleSide } : {}) }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true, map: geziDoku(), roughness: 0.86, ...(cift ? { side: THREE.DoubleSide } : {}) })); }
export function geziDoku() {
  if (atlas) return atlas; const B = AYAR.mobil ? 512 : 1024, cv = document.createElement('canvas'); cv.width = cv.height = B; const q = cv.getContext('2d'), k = B / 1024; q.scale(k, k); const r = rastgele(77), kut = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
  const goz = (i, zemin, ciz) => { const X = (i % 4) * 256, Y = (i >> 2) * 256; q.save(); q.beginPath(); q.rect(X, Y, 256, 256); q.clip(); q.translate(X, Y); kut(zemin, 0, 0, 256, 256); ciz?.(); q.restore(); }, benek = (n, koyu, acik, b = 3) => { for (let i = 0; i < n; i++) kut(`rgba(${r() < 0.55 ? '20,14,8' : '255,250,240'},${r() * (r() < 0.55 ? koyu : acik)})`, r() * 256, r() * 256, 1 + r() * b, 1 + r() * b); };
  const damar = (x0, x1, n) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), s = r() * 6.28, a = 0.5 + r() * 2.2; q.strokeStyle = `rgba(${r() < 0.7 ? '40,22,8' : '255,238,210'},${0.05 + r() * 0.2})`; q.lineWidth = 0.6 + r() * 1.8; q.beginPath(); for (let y = 0; y <= 256; y += 16) q.lineTo(x + Math.sin(y * 0.02 + s) * a * 1.6, y); q.stroke(); } };
  goz(GOZ.ahsap, '#d9d0c4', () => { damar(0, 256, 130); for (let i = 0; i < 3; i++) { const x = 30 + r() * 196, y = r() * 256; for (let j = 5; j > 0; j--) { q.fillStyle = `rgba(50,28,12,${0.1 + 0.05 * (5 - j)})`; q.beginPath(); q.ellipse(x, y, j * 2.2, j * 4.4, 0, 0, 7); q.fill(); } } for (let i = 0; i < 9; i++) kut('rgba(20,10,4,0.45)', r() * 256, r() * 220, 1.2, 14 + r() * 40); });
  goz(GOZ.tahta, '#d6cdc0', () => { for (let i = 0; i < 6; i++) { const x = i * 42.7, t = r(); kut(`rgba(${t < 0.5 ? '40,24,10' : '255,244,224'},${0.05 + r() * 0.17})`, x, 0, 42.7, 256); damar(x + 3, x + 40, 16); kut('rgba(14,8,4,0.75)', x, 0, 2.6, 256); for (const y of [16, 128, 240]) kut('rgba(30,26,24,0.7)', x + 20, y + r() * 4, 3.4, 3.4); } });
  goz(GOZ.hasir, '#8f7f6b', () => { for (let y = 0; y < 256; y += 10.67) for (let x = 0; x < 256; x += 21.33) { const t = Math.round(y / 10.67 + x / 21.33) % 2, g = q.createLinearGradient(0, y, 0, y + 10); g.addColorStop(0, '#b7a78f'); g.addColorStop(0.35, '#fff6e6'); g.addColorStop(1, '#6d5d49'); q.fillStyle = g; if (!t) { q.beginPath(); q.ellipse(x + 10.6, y + 5.2, 15, 5, 0, 0, 7); q.fill(); } else { kut('rgba(36,24,12,0.55)', x + 5, y, 11, 10); kut('rgba(232,214,184,0.8)', x + 8, y, 5, 10.6); } } benek(700, 0.18, 0.12); });
  goz(GOZ.branda, '#e4dfd6', () => { for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) kut(`rgba(30,24,16,${((x + y) / 4) % 2 ? 0.1 : 0.02})`, x, y, 3, 3); benek(500, 0.12, 0.1, 6); });
  goz(GOZ.saman, '#cdbf9f', () => { for (let i = 0; i < 2600; i++) { const x = r() * 256, y = r() * 256, a = (r() - 0.5) * 1.3, L = 8 + r() * 26; q.strokeStyle = `rgba(${r() < 0.45 ? '70,48,16' : '255,248,220'},${0.16 + r() * 0.4})`; q.lineWidth = 0.8 + r() * 1.3; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.6); q.stroke(); } });
  goz(GOZ.tas, '#c9c4bd', () => { benek(2600, 0.3, 0.28, 5); for (let i = 0; i < 26; i++) { q.strokeStyle = `rgba(20,16,14,${0.1 + r() * 0.22})`; q.lineWidth = 0.6 + r(); q.beginPath(); let x = r() * 256, y = r() * 256; q.moveTo(x, y); for (let j = 0; j < 5; j++) q.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.5) * 50)); q.stroke(); } for (let i = 0; i < 18; i++) { q.fillStyle = `rgba(${r() < 0.5 ? '196,180,96' : '214,214,196'},${0.1 + r() * 0.2})`; q.beginPath(); q.ellipse(r() * 256, r() * 256, 4 + r() * 12, 3 + r() * 9, r() * 3, 0, 7); q.fill(); } });
  goz(GOZ.deri, '#dcd3ca', () => benek(3000, 0.16, 0.12, 4)); goz(GOZ.duz, '#ffffff');
  goz(GOZ.cadir, '#efeeea', () => { for (let y = 0; y < 256; y += 16) kut('rgba(20,20,30,0.1)', 0, y, 256, 1); for (let x = 0; x < 256; x += 16) kut('rgba(20,20,30,0.1)', x, 0, 1, 256); for (let i = 0; i < 14; i++) { const g = q.createLinearGradient(0, 0, 256, 0), x = r(); g.addColorStop(Math.max(0, x - 0.05), 'rgba(0,0,0,0)'); g.addColorStop(x, `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.09)`); g.addColorStop(Math.min(1, x + 0.05), 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 256, 256); } });
  goz(GOZ.kabuk, '#bdb0a2', () => { for (let i = 0; i < 900; i++) kut(`rgba(${r() < 0.7 ? '24,14,8' : '255,236,210'},${0.08 + r() * 0.3})`, r() * 256, r() * 256, 1.5 + r() * 4, 8 + r() * 30); });
  goz(GOZ.kiremit, '#d8cfc6', () => { for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 21.3) { const g = q.createLinearGradient(x, 0, x + 21.3, 0), t = 0.8 + r() * 0.2; g.addColorStop(0, `rgba(0,0,0,${0.45 * t})`); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, `rgba(0,0,0,${0.45 * t})`); q.fillStyle = g; q.fillRect(x, y, 21.3, 32); kut('rgba(0,0,0,0.5)', x, y + 29, 21.3, 3); } });
  goz(GOZ.kilim, '#8c2019', () => { const R = ['#17294a', '#e3b04a', '#efe6d2', '#2f5a3c', '#a83a20']; for (let y = 0; y < 256; y += 32) { kut(R[(y / 32) % 5], 0, y, 256, 20); for (let x = 0; x < 256; x += 32) for (let j = 0; j < 5; j++) { kut(R[(y / 32 + 2) % 5], x + 16 - (j < 3 ? j : 4 - j) * 5 - 3, y + j * 4, (j < 3 ? j : 4 - j) * 10 + 6, 4); } kut('#efe6d2', 0, y + 22, 256, 3); } benek(1500, 0.12, 0.08); });
  goz(GOZ.ip, '#d8cfbd', () => { for (let y = -256; y < 256; y += 11) { q.strokeStyle = 'rgba(40,28,14,0.5)'; q.lineWidth = 3; q.beginPath(); q.moveTo(0, y); q.lineTo(256, y + 150); q.stroke(); } benek(600, 0.12, 0.12); });
  goz(GOZ.maden, '#e6e8ea', () => { for (let i = 0; i < 300; i++) kut(`rgba(${r() < 0.5 ? '20,24,30' : '255,255,255'},${r() * 0.1})`, 0, r() * 256, 256, 0.8); benek(300, 0.2, 0.1); });
  goz(GOZ.toprak, '#cfc4b2', () => benek(3600, 0.24, 0.2, 5)); goz(GOZ.kar, '#fafcff', () => benek(900, 0.03, 0.2, 5));
  atlas = new THREE.CanvasTexture(cv); atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; atlas.name = 'gezi_atlas'; return atlas;
}
