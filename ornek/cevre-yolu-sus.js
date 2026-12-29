// Çevre yolu kavşaklarının süsleri, kazıkları, harfleri, levhaları (cevre-yolu.js kurar). Yerleri uydudan, biçimleri kullanıcının drone videosundan (v12, kış) gözle okundu.
//   Orgu: köşe renkli örgü. cyB = [tür, değer]: 0 düz renk · 1 ot ve toprak (değer: ot payı) · -1 bordür taşı (değer: metre; dış yüzün altında -2) · 2 gece yanan yüz
//   SUS: [x, z, çiz(o)]. o: { A: Orgu, L: LevhaOrgu, Y(x, z): refüjün üstü, yolY(x, z): asfaltın üstü, uc(x, z): en yakın refüj ucu, kenar(uc, yan, s0, s1, ic): refüj kenarına koşut çizgi, kati: engeller, mobil }
// TAHMİN: süslerin yerden yüksekliği, levhaların boyu, videoda okunmayan levhalar (yazılmadı). Levhada mesafe yok.
import * as THREE from './lib/three.module.js';

const renk = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, DON = Math.PI * 2, UST = [0, 1, 0];
export const R = { tas: renk('#d6d2c8'), tasYan: renk('#c8c4ba'), beyaz: renk('#ece8de'), beyazYan: renk('#bdb8ab'), sari: renk('#c9a13a'), kazik: renk('#2f2c29'), direk: renk('#9aa0a3'), koyu: renk('#3b3e41'), siyah: renk('#1b1c1e'), harf: renk('#f3f1ea'), harfYan: renk('#c4c1b8'), tugla: renk('#8a5b4a'), lamba: renk('#fff2d2'), kirmizi: renk('#5e1512'), amber: renk('#6b4a10'), yesil: renk('#15402a') };

export class Orgu {
  constructor(o) { this.o = o; this.P = []; this.N = []; this.R = []; this.T = []; this.I = []; this.n = 0; }
  k(x, y, z, nx, ny, nz, r, t = 0, v = 0) { const o = this.o; this.P.push(x - o[0], y - o[1], z - o[2]); this.N.push(nx, ny, nz); this.R.push(r[0], r[1], r[2]); this.T.push(t, v); return this.n++; }
  uc(a, b, c) { this.I.push(a, b, c); }
  ust(a, b, c) { const P = this.P, x = P[a * 3], z = P[a * 3 + 2]; if ((P[b * 3 + 2] - z) * (P[c * 3] - x) - (P[b * 3] - x) * (P[c * 3 + 2] - z) >= 0) this.I.push(a, b, c); else this.I.push(a, c, b); } // hep yukarı bakar
  // a→b→c→d çevresi; yüz n yönüne bakar (sıra kendiliğinden düzelir)
  dort(a, b, c, d, n, r, t = 0, v = null) {
    const i = this.n; [a, b, c, d].forEach((q, j) => this.k(q[0], q[1], q[2], n[0], n[1], n[2], r, t.length ? t[j] : t, v ? v[j] : 0));
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2], y = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2];
    if (y >= 0) this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); else this.I.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }
  geometri() {
    const g = new THREE.BufferGeometry(), n = this.n, N = new Int8Array(n * 3), C = new Uint16Array(n * 3); for (let i = 0; i < n * 3; i++) { const q = i - (i % 3), l = Math.max(1, Math.hypot(this.N[q], this.N[q + 1], this.N[q + 2])); N[i] = Math.round((this.N[i] / l) * 127); C[i] = Math.round(Math.max(0, Math.min(1, this.R[i])) * 65535); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('cyB', new THREE.BufferAttribute(new Float32Array(this.T), 2));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); this.P = this.N = this.R = this.T = null; return g;
  }
}
// levha yüzleri: atlasın hücresi (hucre: LEVHA'daki ad)
export class LevhaOrgu {
  constructor(o) { this.o = o; this.P = []; this.N = []; this.U = []; this.I = []; this.n = 0; }
  yuz(K, n, ad) { // K: bakana göre sol alt, sağ alt, sağ üst, sol üst
    const [u0, v0, u1, v1] = LEVHA[ad], o = this.o, i = this.n; K.forEach((q) => { this.P.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); this.N.push(...n); }); this.U.push(u0, v0, u1, v0, u1, v1, u0, v1); this.n += 4; this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  geometri() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}

// ===== parçalar =====
const birim = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
// P çizgisi boyunca zeminden h kadar yüksek taş yol ya da alçak duvar: üstü ve iki yanı
export function serit(A, Y, P, en, h, r, ry, { kapali = false, tur = 0, dip = 0.14 } = {}) {
  const n = P.length; if (n < 2) return; const K = P.map((p, i) => {
    const o = kapali ? P[(i - 1 + n) % n] : P[i - 1], s = kapali ? P[(i + 1) % n] : P[i + 1], u = o ? birim(o, p) : birim(p, s), v = s ? birim(p, s) : u; let mx = -(u[1] + v[1]), mz = u[0] + v[0]; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    const k = en / 2 / Math.max(0.55, mx * -u[1] + mz * u[0]), y = Y(p[0], p[1]); return { a: [p[0] - mx * k, y + h, p[1] - mz * k], b: [p[0] + mx * k, y + h, p[1] + mz * k], m: [mx, 0, mz] };
  });
  for (let i = kapali ? 0 : 1; i < n; i++) { const p = K[(i - 1 + n) % n], q = K[i], alt = (v) => [v[0], v[1] - h - dip, v[2]], ters = [-q.m[0], 0, -q.m[2]]; A.dort(p.a, p.b, q.b, q.a, UST, r, tur); A.dort(alt(p.a), alt(q.a), q.a, p.a, ters, ry, tur); A.dort(alt(p.b), alt(q.b), q.b, p.b, q.m, ry, tur); }
}
const cember = (x, z, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + (i * DON) / n) * r, z + Math.sin(a0 + (i * DON) / n) * r]);
function disk(A, Y, x, z, r, h, rk, ry, n = 20) {
  const y = Y(x, z) + h, m = A.k(x, y, z, 0, 1, 0, rk), P = cember(x, z, r, n), i0 = A.n; for (const p of P) A.k(p[0], Y(p[0], p[1]) + h, p[1], 0, 1, 0, rk);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = P[i], q = P[j], yp = Y(...p) + h, yq = Y(...q) + h; A.uc(m, i0 + j, i0 + i); A.dort([p[0], yp - h - 0.14, p[1]], [q[0], yq - h - 0.14, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]], [Math.cos(((i + 0.5) * DON) / n), 0, Math.sin(((i + 0.5) * DON) / n)], ry); }
}
// yıldız süsü: ortası yıldız biçiminde boş beyaz halka (içinde toprak görünür), iç kenarı sarı
function yildiz(A, Y, x, z, r, { uc = 5, a0 = -Math.PI / 2, h = 0.1, ic = 0.8, dip = 0.42 } = {}) {
  const n = uc * 2, S = [], C = [], adim = DON / n; for (let i = 0; i < n; i++) { const a = a0 + i * adim, q = r * ic * (i % 2 ? (uc === 6 ? 0.58 : dip) : 1); S.push([x + Math.cos(a) * q, z + Math.sin(a) * q]); C.push([x + Math.cos(a) * r, z + Math.sin(a) * r], [x + Math.cos(a + adim / 2) * r, z + Math.sin(a + adim / 2) * r]); }
  const v = (p, e = h) => [p[0], Y(p[0], p[1]) + e, p[1]], uc3 = (a, b, c) => { const i = A.n; for (const q of [a, b, c]) A.k(...v(q), 0, 1, 0, R.beyaz); A.uc(i, i + 2, i + 1); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, c0 = C[i * 2], c1 = C[i * 2 + 1], c2 = C[(i * 2 + 2) % (n * 2)]; uc3(S[i], c0, c1); uc3(S[i], c1, S[j]); uc3(S[j], c1, c2);
    for (const [p, q] of [[c0, c1], [c1, c2]]) { const d = birim([x, z], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); A.dort(v(p, -0.14), v(q, -0.14), v(q), v(p), [d[0], 0, d[1]], R.beyazYan); }
    const t = birim(S[i], S[j]), m = [(S[i][0] + S[j][0]) / 2, (S[i][1] + S[j][1]) / 2], d = [-t[1], t[0]], y = (x - m[0]) * d[0] + (z - m[1]) * d[1] > 0 ? 1 : -1; A.dort(v(S[i], -0.14), v(S[j], -0.14), v(S[j]), v(S[i]), [d[0] * y, 0, d[1] * y], R.sari);
  }
}
const halka = (A, Y, x, z, r, en, h = 0.1, n = 18) => serit(A, Y, cember(x, z, r - en / 2, n), en, h, R.beyaz, R.beyazYan, { kapali: true });
// çizginin iki yanına gidip gelen zikzak (yumusak: dalga). donem: bir tam gidiş geliş (m), gen: tepeden tepeye
export function zikzak(P, donem, gen, yumusak = false, bas = 0) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = S.at(-1), adim = yumusak ? donem / 8 : donem / 2, n = Math.max(2, Math.round(L / adim)), O = []; let j = 1;
  for (let i = 0; i <= n; i++) { const s = (L * i) / n; while (j < P.length - 1 && S[j] < s) j++; const t = (s - S[j - 1]) / (S[j] - S[j - 1] || 1), u = birim(P[j - 1], P[j]), x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * t, z = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t, e = (yumusak ? Math.sin(bas + (s / donem) * DON) : i % 2 ? 1 : -1) * (gen / 2); O.push([x - u[1] * e, z + u[0] * e]); }
  return O;
}
const yol = (A, Y, P, en = 0.5, h = 0.07) => serit(A, Y, P, en, h, R.tas, R.tasYan);
export function boru(A, p, q, r0, r1, r, n = 7, tur = 0) { // p → q yuvarlak boru
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), u = Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], a = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], la = Math.hypot(...a) || 1; for (let i = 0; i < 3; i++) a[i] /= la; const b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]], i0 = A.n;
  for (let i = 0; i <= n; i++) { const c = Math.cos((i * DON) / n), s = Math.sin((i * DON) / n), m = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]; A.k(p[0] + m[0] * r0, p[1] + m[1] * r0, p[2] + m[2] * r0, ...m, r, tur); A.k(q[0] + m[0] * r1, q[1] + m[1] * r1, q[2] + m[2] * r1, ...m, r, tur); }
  for (let i = 0; i < n; i++) { const k = i0 + i * 2; A.uc(k, k + 2, k + 1); A.uc(k + 1, k + 2, k + 3); }
}
// kutu: orta m, u eni boyunca yatay birim yön [x, z], en (u), boy (yukarı), der (u'ya dik)
export function kutu(A, m, u, en, boy, der, r, tur = 0, on = null) {
  const w = [-u[1], u[0]], q = (a, b, c) => [m[0] + u[0] * a * en / 2 + w[0] * c * der / 2, m[1] + (b * boy) / 2, m[2] + u[1] * a * en / 2 + w[1] * c * der / 2];
  for (const c of [1, -1]) if (c !== on) A.dort(q(-1, -1, c), q(1, -1, c), q(1, 1, c), q(-1, 1, c), [w[0] * c, 0, w[1] * c], r, tur);
  for (const a of [1, -1]) A.dort(q(a, -1, -1), q(a, -1, 1), q(a, 1, 1), q(a, 1, -1), [u[0] * a, 0, u[1] * a], r, tur);
  A.dort(q(-1, 1, -1), q(1, 1, -1), q(1, 1, 1), q(-1, 1, 1), UST, r, tur); A.dort(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), [0, -1, 0], r, tur);
}
const kazik = (A, Y, x, z, boy = 1.15, e = 0.028) => { const y = Y(x, z), q = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([a, b]) => [x + a, z + b]); q.forEach((p, i) => { const s = q[(i + 1) % 4]; A.dort([p[0], y - 0.2, p[1]], [s[0], y - 0.2, s[1]], [s[0], y + boy, s[1]], [p[0], y + boy, p[1]], [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i], R.kazik); }); A.dort(...q.map((p) => [p[0], y + boy, p[1]]), UST, R.kazik); };
function kaziklar(o, P, ara) { let k = ara / 2; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), u = birim(P[i - 1], P[i]); for (; k < l; k += ara) { const x = P[i - 1][0] + u[0] * k, z = P[i - 1][1] + u[1] * k; kazik(o.A, o.Y, x, z, 1.08 + 0.16 * Math.abs(Math.sin(x * 7.3 + z * 3.1))); } k -= l; } }

// ===== üç boyutlu harfler: çizgi harf (en, çizgiler; boy 1) =====
const HARF = { D: [0.86, [[0, 0], [0, 1], [0.52, 1], [0.86, 0.72], [0.86, 0.28], [0.52, 0], [0, 0]]], O: [0.88, [[0.22, 0], [0, 0.22], [0, 0.78], [0.22, 1], [0.66, 1], [0.88, 0.78], [0.88, 0.22], [0.66, 0], [0.22, 0]]], 'Ğ': [0.88, [[0.88, 0.78], [0.66, 1], [0.22, 1], [0, 0.78], [0, 0.22], [0.22, 0], [0.66, 0], [0.88, 0.22], [0.88, 0.48], [0.5, 0.48]], [[0.22, 1.34], [0.34, 1.23], [0.54, 1.23], [0.66, 1.34]]], U: [0.82, [[0, 1], [0, 0.22], [0.22, 0], [0.6, 0], [0.82, 0.22], [0.82, 1]]], B: [0.82, [[0, 0], [0, 1], [0.56, 1], [0.76, 0.86], [0.76, 0.66], [0.56, 0.53], [0, 0.53]], [[0.56, 0.53], [0.82, 0.38], [0.82, 0.15], [0.62, 0], [0, 0]]],
  A: [0.92, [[0, 0], [0.46, 1], [0.92, 0]], [[0.17, 0.32], [0.75, 0.32]]], Y: [0.9, [[0, 1], [0.45, 0.48], [0.9, 1]], [[0.45, 0.48], [0.45, 0]]], Z: [0.8, [[0, 1], [0.8, 1], [0, 0], [0.8, 0]]], I: [0, [[0, 0], [0, 1]]], 'İ': [0, [[0, 0], [0, 1]], [[0, 1.26], [0, 1.27]]], T: [0.86, [[0, 1], [0.86, 1]], [[0.43, 1], [0.43, 0]]], E: [0.7, [[0.7, 1], [0, 1], [0, 0], [0.7, 0]], [[0, 0.52], [0.6, 0.52]]], L: [0.66, [[0, 1], [0, 0], [0.66, 0]]], S: [0.82, [[0.82, 0.84], [0.62, 1], [0.2, 1], [0, 0.83], [0, 0.67], [0.2, 0.54], [0.62, 0.46], [0.82, 0.33], [0.82, 0.17], [0.62, 0], [0.2, 0], [0, 0.16]]] };
// metin P çizgisi (okuyanın solundan sağına) boyunca ayakta durur; harfin yüzü çizginin sağına değil okuyana bakar (n: yaklaşık bakış yönü)
function harfler(o, metin, P, boy, n, kal = 0.21, der = 0.2) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = S.at(-1), t = boy * kal, en = (c) => (c === ' ' ? 0.42 * boy : HARF[c][0] * boy + t), top = [...metin].reduce((a, c) => a + en(c), 0), kk = Math.min(1, (L * 0.86) / top), ara = (L - top * kk) / (metin.length - 1); let s = 0;
  const yer = (q) => { let j = 1; while (j < S.length - 1 && S[j] < q) j++; const w = (q - S[j - 1]) / (S[j] - S[j - 1] || 1), u = birim(P[j - 1], P[j]); return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * w, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * w, u]; };
  for (const c of metin) {
    const w = en(c) * kk; if (c !== ' ') {
      const [mx, mz, u] = yer(s + w / 2); let m = [-u[1], u[0]]; if (m[0] * n[0] + m[1] * n[1] < 0) m = [-m[0], -m[1]]; const y0 = o.Y(mx, mz) + 0.05, tk = t * Math.min(1, kk * 1.1), at = ([a, b], d) => { const e = -w / 2 + tk / 2 + a * boy * kk; return [mx + u[0] * e + m[0] * d, y0 + tk / 2 + b * (boy - tk), mz + u[1] * e + m[1] * d]; };
      for (const C of HARF[c].slice(1)) for (let i = 1; i < C.length; i++) { // çizgi parçası: önü, arkası, iki yanı, iki ucu
        const p = C[i - 1], q = C[i], lx = (q[0] - p[0]) * kk, ly = q[1] - p[1], l = Math.hypot(lx, ly) || 1, ex = lx / l, ey = ly / l, h = tk / 2 / boy, kos = (z, a, b, d) => at([z[0] + (ex * a * h - ey * b * h) / kk, z[1] + ey * a * h + ex * b * h], d), f = der / 2;
        o.A.dort(kos(p, -1, -1, f), kos(q, 1, -1, f), kos(q, 1, 1, f), kos(p, -1, 1, f), [m[0], 0, m[1]], R.harf); o.A.dort(kos(p, -1, -1, -f), kos(q, 1, -1, -f), kos(q, 1, 1, -f), kos(p, -1, 1, -f), [-m[0], 0, -m[1]], R.harfYan);
        for (const b of [1, -1]) o.A.dort(kos(p, -1, b, -f), kos(q, 1, b, -f), kos(q, 1, b, f), kos(p, -1, b, f), [-ey * b * u[0], ex * b, -ey * b * u[1]], R.harfYan); for (const [z, a] of [[p, -1], [q, 1]]) o.A.dort(kos(z, a, -1, -f), kos(z, a, 1, -f), kos(z, a, 1, f), kos(z, a, -1, f), [ex * a * u[0], ey * a, ex * a * u[1]], R.harfYan);
      }
    }
    s += w + ara;
  }
  for (let i = 1; i < P.length; i++) o.kati.push([...P[i - 1], ...P[i], 0.3]); serit(o.A, o.Y, P, 0.42, 0.06, R.tas, R.tasYan);
}

// ===== levhalar =====
const EN = 2048, BOY = 1024, h4 = (s, t) => [(s * 512 + 4) / EN, 1 - (t * 256 + 252) / BOY, (s * 512 + 508) / EN, 1 - (t * 256 + 4) / BOY], kucuk = (x, y, w, h) => [(x + 2) / EN, 1 - (y + h - 2) / BOY, (x + w - 2) / EN, 1 - (y + 2) / BOY];
export const LEVHA = { merkezSol: h4(0, 0), merkezDuz: h4(1, 0), merkezSag: h4(2, 0), igdirDuz: h4(3, 0), igdirSol: h4(0, 1), gurbulakDuz: h4(1, 1), gurbulakSol: h4(2, 1), gurbulakSag: h4(3, 1), agriDuz: h4(0, 2), agriSag: h4(1, 2), agriSol: h4(2, 2), dogu: h4(3, 2), doguSag: h4(0, 3), sehirDuz: h4(1, 3), sagdan: kucuk(1024, 768, 256, 256), dur: kucuk(1280, 768, 128, 128), yolver: kucuk(1280, 896, 128, 128), refuj: kucuk(1408, 768, 128, 256), bayrak: kucuk(1536, 768, 176, 256) };
const KARE = new Set(['sagdan', 'dur', 'yolver']);
function ok(g, x, y, s, tur) { // beyaz ok; x, y: ortası, s: boyu
  g.save(); g.translate(x, y); if (tur === 'sag') g.scale(-1, 1); g.fillStyle = '#f6f7f9'; g.strokeStyle = '#f6f7f9'; g.lineWidth = s * 0.2; g.beginPath();
  if (tur === 'duz') { g.fillRect(-s * 0.1, -s * 0.12, s * 0.2, s * 0.62); g.moveTo(0, -s * 0.52); g.lineTo(s * 0.32, -s * 0.06); g.lineTo(0, -s * 0.16); g.lineTo(-s * 0.32, -s * 0.06); g.fill(); }
  else { g.moveTo(s * 0.3, s * 0.5); g.lineTo(s * 0.3, s * 0.06); g.quadraticCurveTo(s * 0.3, -s * 0.16, s * 0.06, -s * 0.16); g.lineTo(-s * 0.12, -s * 0.16); g.stroke(); g.beginPath(); g.moveTo(-s * 0.52, -s * 0.16); g.lineTo(-s * 0.04, -s * 0.5); g.lineTo(-s * 0.14, -s * 0.16); g.lineTo(-s * 0.04, s * 0.18); g.fill(); }
  g.restore();
}
export function levhaDoku(mobil) {
  if (typeof document === 'undefined') return null; const k = mobil ? 0.5 : 1, c = document.createElement('canvas'); c.width = EN * k; c.height = BOY * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#8b9094'; g.fillRect(0, 0, EN, BOY);
  const MAVI = '#1546a0', yaz = (m, x, y, en, px, rk = '#f6f7f9', hiza = 'left') => { g.font = `600 ${px}px Arial, Helvetica, sans-serif`; const w = g.measureText(m).width; if (w > en) g.font = `600 ${(px * en) / w}px Arial, Helvetica, sans-serif`; g.fillStyle = rk; g.textAlign = hiza; g.textBaseline = 'middle'; g.fillText(m, x, y); };
  const yuvarlak = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const pano = (s, t, tur, yazilar) => { // mavi levha, beyaz iç çerçeve; yazı türü: '' düz, 'b' beyaz pano (şehir içi), 'k' kahverengi (gezi yeri)
    const x = s * 512, y = t * 256; g.fillStyle = MAVI; g.fillRect(x, y, 512, 256); g.strokeStyle = '#f2f4f7'; g.lineWidth = 7; yuvarlak(x + 11, y + 11, 490, 234, 26); g.stroke(); ok(g, tur === 'sag' ? x + 436 : x + 76, y + 128, 118, tur); const x0 = tur === 'sag' ? x + 34 : x + 150, en = 336, n = yazilar.length, h = 204 / Math.max(2, n);
    yazilar.forEach(([m, b], i) => { const cy = y + 128 + (i - (n - 1) / 2) * h; if (b) { g.fillStyle = b === 'b' ? '#f4f4f1' : '#4a2016'; g.fillRect(x0 - 6, cy - h * 0.43, en, h * 0.86); g.strokeStyle = b === 'b' ? '#22252a' : '#f2f4f7'; g.lineWidth = 3; g.strokeRect(x0 - 2, cy - h * 0.43 + 4, en - 8, h * 0.86 - 8); } yaz(m, x0 + (b ? 8 : 4), cy + 3, en - 24, b ? Math.min(60, h * 0.6) : 78, b === 'b' ? '#17191d' : '#f6f7f9'); });
  };
  const M = [['Şehir Merkezi', 'b'], ['İshakpaşa Sarayı', 'k']], A = [['Diyadin', ''], ['Ağrı', '']];
  pano(0, 0, 'sol', M); pano(1, 0, 'duz', M); pano(2, 0, 'sag', M); pano(3, 0, 'duz', [['Iğdır', '']]); pano(0, 1, 'sol', [['Iğdır', '']]); pano(1, 1, 'duz', [['Gürbulak', '']]); pano(2, 1, 'sol', [['Gürbulak', '']]); pano(3, 1, 'sag', [['Gürbulak', '']]);
  pano(0, 2, 'duz', A); pano(1, 2, 'sag', A); pano(2, 2, 'sol', A); pano(3, 2, 'duz', [['Iğdır', ''], ['Gürbulak', '']]); pano(0, 3, 'sag', [['Iğdır', ''], ['Gürbulak', '']]); pano(1, 3, 'duz', [['Iğdır', ''], ['Ağrı', '']]);
  { const x = 1152, y = 896; g.fillStyle = '#8b9094'; g.fillRect(1024, 768, 256, 256); const daire = (r, f) => { g.beginPath(); g.arc(x, y, r, 0, DON); g.fillStyle = f; g.fill(); }; daire(124, '#f4f6f8'); daire(114, '#1a55b0'); g.save(); g.translate(x, y); g.rotate((Math.PI * 3) / 4); g.fillStyle = '#f6f7f9'; g.fillRect(-15, -34, 30, 104); g.beginPath(); g.moveTo(0, -88); g.lineTo(50, -24); g.lineTo(-50, -24); g.fill(); g.restore(); } // sağdan gidiniz: sağ alta ok
  { g.fillStyle = '#8b9094'; g.fillRect(1280, 768, 128, 256); g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(1344 + Math.cos(a) * 62, 832 + Math.sin(a) * 62); } g.closePath(); g.fillStyle = '#c3202a'; g.fill(); g.strokeStyle = '#f6f7f9'; g.lineWidth = 5; g.stroke(); yaz('DUR', 1344, 834, 96, 44, '#f6f7f9', 'center'); g.beginPath(); g.moveTo(1284, 904); g.lineTo(1404, 904); g.lineTo(1344, 1016); g.closePath(); g.fillStyle = '#f6f4ec'; g.fill(); g.strokeStyle = '#c3202a'; g.lineWidth = 13; g.stroke(); }
  { g.fillStyle = '#f2f1ec'; g.fillRect(1408, 768, 128, 256); g.strokeStyle = '#17181a'; g.lineWidth = 26; for (let i = -1; i < 5; i++) { g.save(); g.beginPath(); g.rect(1408, 768, 128, 256); g.clip(); g.beginPath(); g.moveTo(1400, 846 + i * 58); g.lineTo(1472, 786 + i * 58); g.lineTo(1544, 846 + i * 58); g.stroke(); g.restore(); } } // refüj başı: siyah beyaz oklar
  { g.fillStyle = MAVI; g.fillRect(1536, 768, 176, 256); g.strokeStyle = '#f2f4f7'; g.lineWidth = 5; yuvarlak(1544, 776, 160, 240, 16); g.stroke(); yaz('Diyadin', 1560, 830, 128, 40); yaz('Ağrı', 1560, 884, 128, 40); g.save(); g.translate(1650, 962); g.rotate(Math.PI / 2); ok(g, 0, 0, 74, 'duz'); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mobil ? 2 : 8; return t;
}
// tek yüz levha: m orta, n baktığı yön [x, z]; arkası ve kenarı gri sac
export function levhaKoy(o, ad, m, n, en, boy) {
  const s = [n[1], -n[0]], q = (a, b, d) => [m[0] + s[0] * a * en / 2 + n[0] * d, m[1] + (b * boy) / 2, m[2] + s[1] * a * en / 2 + n[1] * d]; // s: bakanın sağı
  o.L.yuz([q(-1, -1, 0.025), q(1, -1, 0.025), q(1, 1, 0.025), q(-1, 1, 0.025)], [n[0], 0, n[1]], ad); if (!KARE.has(ad)) kutu(o.A, m, s, en, boy, 0.04, R.direk);
  else { const P = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * DON / 8; return q(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0.012); }); const i0 = o.A.n; for (const p of P) o.A.k(...p, -n[0], 0, -n[1], R.direk); for (let i = 1; i < 7; i++) o.A.uc(i0, i0 + i + 1, i0 + i); }
}
const direk = (o, x, z, boy, r = 0.045, y = o.Y(x, z)) => { boru(o.A, [x, y - 0.3, z], [x, y + boy, z], r, r * 0.92, R.direk, o.mobil ? 5 : 7); if (r > 0.05) o.kati.push([x, z, x + 0.01, z, r + 0.08]); return y; };
// refüjün burnu: "sağdan gidiniz", altında refüj başı levhası; n: gelen sürücüye bakan yön
export function burunLevha(o, x, z, n) { const y = direk(o, x, z, 2.35); levhaKoy(o, 'sagdan', [x + n[0] * 0.06, y + 2.02, z + n[1] * 0.06], n, 0.62, 0.62); levhaKoy(o, 'refuj', [x + n[0] * 0.06, y + 1.05, z + n[1] * 0.06], n, 0.42, 0.84); }
// yol kenarında iki ayaklı yön levhası; adlar üstten alta
export function yonLevha(o, x, z, n, adlar, en = 3) { const s = [n[1], -n[0]], b = en / 2, h = b * adlar.length + 0.08 * (adlar.length - 1), y = o.zeminY(x, z), alt = 1.9; for (const a of [-0.32, 0.32]) direk(o, x + s[0] * en * a - n[0] * 0.1, z + s[1] * en * a - n[1] * 0.1, alt + h, 0.065, o.zeminY(x + s[0] * en * a, z + s[1] * en * a)); adlar.forEach((ad, i) => levhaKoy(o, ad, [x, y + alt + h - b / 2 - i * (b + 0.08), z], n, en, b)); }
// yolun üstünde portal: ayaklar a ve b, n: yüzün baktığı yön; panolar soldan sağa (bakana göre)
function portal(o, a, b, n, adlar, en) {
  const u = birim(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ya = o.zeminY(...a), yb = o.zeminY(...b), y = Math.max(o.yolY((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Math.min(ya, yb) + 0.3) + 5.6, k = R.direk, h = en / 2;
  for (const [p, yy] of [[a, ya], [b, yb]]) { boru(o.A, [p[0], yy - 0.4, p[1]], [p[0], y + 1.5, p[1]], 0.17, 0.15, k, 8); kutu(o.A, [p[0], yy + 0.1, p[1]], u, 0.7, 0.4, 0.7, R.tasYan); o.kati.push([...p, p[0] + 0.01, p[1], 0.4]); }
  for (const e of [0.1, 1.3]) for (const d of [-0.22, 0.22]) boru(o.A, [a[0] + n[0] * d, y + e, a[1] + n[1] * d], [b[0] + n[0] * d, y + e, b[1] + n[1] * d], 0.05, 0.05, k, 5);
  const m = Math.max(3, Math.round(l / 1.6)); for (let i = 0; i < m; i++) for (const d of [-0.22, 0.22]) { const s = (l * i) / m, t = (l * (i + 1)) / m, c = i % 2; boru(o.A, [a[0] + u[0] * s + n[0] * d, y + (c ? 0.1 : 1.3), a[1] + u[1] * s + n[1] * d], [a[0] + u[0] * t + n[0] * d, y + (c ? 1.3 : 0.1), a[1] + u[1] * t + n[1] * d], 0.026, 0.026, k, 4); }
  const s = [n[1], -n[0]], yn = s[0] * u[0] + s[1] * u[1] > 0 ? 1 : -1, w = adlar.length * en + (adlar.length - 1) * 0.12; adlar.forEach((ad, i) => { const e = (-w / 2 + en / 2 + i * (en + 0.12)) * yn; levhaKoy(o, ad, [(a[0] + b[0]) / 2 + u[0] * e + n[0] * 0.34, y + 0.7 + h * 0.18, (a[1] + b[1]) / 2 + u[1] * e + n[1] * 0.34], n, en, h); });
}
// trafik ışığı konsolu: direk (x, z), kol u yönünde boy metre, fenerler n yönüne bakar (videoda dört kafa; oyunda sönük)
export function isikKol(o, x, z, u, boy, n, say) {
  const y = direk(o, x, z, 6.1, 0.1, o.zeminY(x, z)); boru(o.A, [x, y + 5.9, z], [x + u[0] * boy, y + 6.1, z + u[1] * boy], 0.07, 0.05, R.direk, 6); const kafa = (px, py, pz) => { kutu(o.A, [px, py, pz], [n[1], -n[0]], 0.3, 0.92, 0.2, R.siyah); [R.kirmizi, R.amber, R.yesil].forEach((r, i) => { const m = [px + n[0] * 0.105, py + 0.29 - i * 0.29, pz + n[1] * 0.105], s = [n[1], -n[0]], P = Array.from({ length: 6 }, (_, j) => { const a = (j * DON) / 6; return [m[0] + s[0] * Math.cos(a) * 0.1, m[1] + Math.sin(a) * 0.1, m[2] + s[1] * Math.cos(a) * 0.1]; }), i0 = o.A.n; for (const p of P) o.A.k(...p, n[0], 0, n[1], r); for (let j = 1; j < 5; j++) o.A.uc(i0, i0 + j, i0 + j + 1); }); };
  for (let i = 0; i < say; i++) { const s = boy * (0.98 - (i * 0.72) / Math.max(1, say - 1)); kafa(x + u[0] * s, y + 5.95, z + u[1] * s); } kafa(x + n[0] * 0.18, y + 2.6, z + n[1] * 0.18);
}
// iki yana levha taşıyan kalın direk (refüj burnunda)
function bayrakDirek(o, x, z, n, sol, sag) { const y = direk(o, x, z, 7.4, 0.13), s = [n[1], -n[0]]; for (const [ad, en, boy, yn, yk] of [[sol[0], sol[1], sol[2], -1, 6.2], [sag[0], sag[1], sag[2], 1, 6.1]]) { const e = yn * (en / 2 + 0.28); levhaKoy(o, ad, [x + s[0] * e + n[0] * 0.1, y + yk, z + s[1] * e + n[1] * 0.1], n, en, boy); for (const h of [-0.3, 0.3]) boru(o.A, [x, y + yk + h * boy, z], [x + s[0] * yn * (en + 0.2), y + yk + h * boy, z + s[1] * yn * (en + 0.2)], 0.035, 0.03, R.direk, 5); } }
// kavşağın yüksek çok kollu direği
function yuksekDirek(o, x, z, boy, kol, a0) { const y = direk(o, x, z, boy, 0.15); kutu(o.A, [x, y + 0.12, z], [1, 0], 0.6, 0.3, 0.6, R.tasYan); for (let i = 0; i < kol; i++) { const a = a0 + (i * DON) / kol, u = [Math.cos(a), Math.sin(a)]; boru(o.A, [x, y + boy - 0.5, z], [x + u[0] * 2.3, y + boy + 0.25, z + u[1] * 2.3], 0.05, 0.035, R.direk, 5); const m = [x + u[0] * 2.6, y + boy + 0.26, z + u[1] * 2.6]; kutu(o.A, m, u, 0.75, 0.1, 0.28, R.koyu); o.A.dort(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([b, c]) => [m[0] + u[0] * b * 0.3 - u[1] * c * 0.11, m[1] - 0.056, m[2] + u[1] * b * 0.3 + u[0] * c * 0.11]), [0, -1, 0], R.lamba, 2); } }

// ===== yerler =====
const cizgi = (...v) => { const P = []; for (let i = 0; i < v.length; i += 2) P.push([v[i], v[i + 1]]); return P; };
// iki kenarı boyunca zikzak: burundan s0–s1 m, kenardan 2,2 m içeride (ölçü: dönem 4,9 m, tepeden tepeye 2,4 m, en 0,5 m); ilk metreleri düz
const kenarZik = (o, u, yan, s0, s1, ic = 2.2) => { const d = o.kenar(u, yan, Math.max(1.6, s0 - 8), s0, ic), z = zikzak(o.kenar(u, yan, s0, s1, ic), 4.9, 2.4); yol(o.A, o.Y, [...d.slice(0, -1), ...z]); };
const egri = (P, n = 6) => { const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z))); return c.getPoints((P.length - 1) * n).map((v) => [v.x, v.z]); };
export const SUS = [
  [-5427.5, -3842.8, (o) => { // ===== Iğdır kavşağının adası =====
    yildiz(o.A, o.Y, -5434.9, -3844.4, 2.5, { a0: 0.3 }); yildiz(o.A, o.Y, -5420.8, -3840.6, 2.5, { a0: 1.2 });
    harfler(o, 'DOĞUBAYAZIT BELEDİYESİ', egri(cizgi(-5420.6, -3844.3, -5422.7, -3846, -5424.25, -3847.1, -5426.1, -3847.8, -5428.3, -3848.4, -5430.5, -3847.9, -5432.1, -3846.8), 3), 0.92, [0, -1]);
    const D = egri(cizgi(-5434.1, -3840, -5432.4, -3838, -5429.6, -3836.4, -5427.4, -3836.1, -5424.9, -3836.4, -5422.7, -3837.7), 3); serit(o.A, o.Y, D, 0.4, 0.45, R.beyaz, R.beyazYan); for (let i = 3; i < D.length; i += 3) o.kati.push([...D[i - 3], ...D[i], 0.28]); disk(o.A, o.Y, -5429.7, -3840.8, 0.45, 0.35, R.beyaz, R.beyazYan, 10);
    const n = 30, r = 11.75; for (let i = 0; i < n; i++) { const a = ((i + 0.5) * DON) / n; kazik(o.A, o.Y, -5427.5 + Math.cos(a) * r, -3842.8 + Math.sin(a) * r); }
    for (const [x, z] of [[-5436.4, -3847.3], [-5432, -3833.2], [-5417.7, -3838.1]]) yuksekDirek(o, x, z, 10.5, 1, Math.atan2(z + 3842.8, x + 5427.5)); // adanın kıyısında yola uzanan tek kollu lambalar (v12 k-006…008; yerleri göz kararı)
  }],
  [-5453.5, -3832.8, (o) => { // batı refüjü
    const u = o.uc(-5453.5, -3832.8); for (const y of ['a', 'b']) { kenarZik(o, u, y, 15, 63); kaziklar(o, o.kenar(u, y, 1.6, 72, 0.45), 2.6); } yol(o.A, o.Y, cizgi(-5469, -3822.4, -5484.5, -3816, -5499.5, -3810), 0.45); halka(o.A, o.Y, -5468.1, -3822.8, 1.1, 0.4); kaziklar(o, cizgi(-5456.8, -3841.2, -5450.2, -3824.6), 2.6);
    bayrakDirek(o, -5456.6, -3832.4, [0.93, -0.36], ['merkezSol', 2.7, 1.35], ['bayrak', 1.5, 2.18]); burunLevha(o, -5455.1, -3834.6, [0.93, -0.36]); const y = direk(o, -5452.6, -3824.1, 2.5); levhaKoy(o, 'dur', [-5452.7, y + 2.15, -3824.05], [-0.93, 0.36], 0.75, 0.75);
  }],
  [-5402, -3851.6, (o) => { // doğu refüjü: burnunda kızıl parke, iki küçük yıldız
    const u = o.uc(-5402, -3851.6); for (const y of ['a', 'b']) { kenarZik(o, u, y, 14, 60); kaziklar(o, o.kenar(u, y, 1.6, 66, 0.45), 2.6); }
    const a = o.kenar(u, 'a', 1.2, 10, 0.9), b = o.kenar(u, 'b', 1.2, 10, 0.9), n = Math.min(a.length, b.length), y = (p) => [p[0], o.Y(p[0], p[1]) + 0.035, p[1]]; for (let i = 1; i < n; i++) for (let k = 0; k < 4; k++) { const q = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]; o.A.dort(y(q(a[i - 1], b[i - 1], k / 4)), y(q(a[i], b[i], k / 4)), y(q(a[i], b[i], (k + 1) / 4)), y(q(a[i - 1], b[i - 1], (k + 1) / 4)), UST, R.tugla); }
    yildiz(o.A, o.Y, -5398.4, -3858, 1.6); yildiz(o.A, o.Y, -5396.5, -3851.5, 1.7, { a0: 0.4 }); burunLevha(o, -5402.6, -3849.2, [-0.92, 0.39]);
  }],
  [-5434, -3869.6, (o) => { yildiz(o.A, o.Y, -5434.9, -3874.2, 2.6, { a0: 0.2 }); burunLevha(o, -5433.6, -3871.2, [0, 1]); const u = o.uc(-5434, -3869.6); for (const y of ['a', 'b']) kaziklar(o, o.kenar(u, y, 1.6, 46, 0.45), 2.6); }], // kuzey refüjü
  [-5421.5, -3816, (o) => { yuksekDirek(o, -5424.5, -3812.5, 14.5, 4, 0.6); burunLevha(o, -5421, -3814.6, [-0.25, -0.97]); const u = o.uc(-5421.5, -3816); for (const y of ['a', 'b']) kaziklar(o, o.kenar(u, y, 1.6, 60, 0.45), 2.6); }], // güney refüjü
  [-5472, -4003, (o) => portal(o, [-5480.2, -4000.6], [-5463.2, -4005.6], [-0.28, -0.96], ['gurbulakSol', 'merkezDuz', 'agriSag'], 3.5)], // Iğdır yolunun üstünde
  [-5395, -3703, (o) => portal(o, [-5400.7, -3704.9], [-5389, -3701.8], [0.24, 0.97], ['agriSol', 'igdirDuz', 'gurbulakSag'], 2.9)], // iç caddenin üstünde
  [-7381.1, -2502.9, (o) => disk(o.A, o.Y, -7381.1, -2502.9, 2.5, 0.12, R.beyaz, R.beyazYan, 24)], // ===== batı kavşağı =====
  [-7408.7, -2490.7, (o) => { yildiz(o.A, o.Y, -7415.7, -2491.7, 2.5); yildiz(o.A, o.Y, -7407.2, -2480.4, 2, { a0: 0.5 }); yol(o.A, o.Y, zikzak(cizgi(-7437, -2467.6, -7411, -2475.9), 4.9, 2.2)); burunLevha(o, -7409.7, -2490.2, [0.87, -0.49]); }],
  [-7353.2, -2515, (o) => { yol(o.A, o.Y, zikzak(cizgi(-7347.4, -2511.6, -7320, -2525.6), 4.9, 2.2)); for (let i = 0; i < 4; i++) disk(o.A, o.Y, -7317.2 + i * 1.7, -2526.9 - i * 0.85, 0.5, 0.12, R.beyaz, R.beyazYan, 9); burunLevha(o, -7352, -2515.6, [-0.88, 0.47]); }],
  // ===== doğu kavşağı: adasında uydudan süs seçilmiyor =====
  [-923.6, -4187.8, (o) => { yildiz(o.A, o.Y, -929.6, -4187.9, 2.6); yol(o.A, o.Y, zikzak(cizgi(-961.4, -4193.6, -925.9, -4196.4), 11, 1.2, true)); yol(o.A, o.Y, zikzak(cizgi(-960, -4179.4, -925.4, -4180.2), 11, 1.2, true, 1)); burunLevha(o, -925, -4187.9, [1, 0]); }],
  [-869.1, -4190.6, (o) => { yildiz(o.A, o.Y, -862.6, -4190.7, 2.6); yol(o.A, o.Y, zikzak(cizgi(-866, -4198.6, -835, -4199.4), 11, 1.2, true)); yol(o.A, o.Y, zikzak(cizgi(-866, -4181.9, -833, -4183.6), 11, 1.2, true, 1)); burunLevha(o, -867.6, -4190.6, [-1, 0]); }],
  [-899, -4161.5, (o) => burunLevha(o, -899.5, -4159.8, [0, -1])],
  [-2560.25, -4133.4, (o) => { yol(o.A, o.Y, egri(cizgi(-2561.9, -4142.4, -2563.2, -4138.4, -2560.25, -4133.4, -2557.4, -4128.4, -2558.6, -4124.4), 4), 0.6); yol(o.A, o.Y, egri(cizgi(-2569.2, -4135.1, -2565.2, -4136.3, -2560.25, -4133.4, -2555.3, -4130.5, -2551.3, -4131.7), 4), 0.6); }], // ===== orta kavşak: fırıldak yollar =====
  [-2586.5, -4131.7, (o) => { yildiz(o.A, o.Y, -2591, -4131.9, 3, { uc: 6 }); yol(o.A, o.Y, zikzak(cizgi(-2616, -4123.4, -2588.6, -4123.2), 4.9, 2.2)); burunLevha(o, -2588, -4135.6, [1, 0]); }],
  [-2534.4, -4134.9, (o) => { yildiz(o.A, o.Y, -2529.4, -4134.8, 2.6); yol(o.A, o.Y, zikzak(cizgi(-2532, -4143.2, -2490, -4142.4), 11, 1.2, true)); yol(o.A, o.Y, zikzak(cizgi(-2512, -4128, -2490, -4128.2), 11, 1.2, true, 1)); yol(o.A, o.Y, cizgi(-2531, -4127.8, -2525.6, -4127.9)); disk(o.A, o.Y, -2520, -4128, 0.5, 0.12, R.beyaz, R.beyazYan, 9); burunLevha(o, -2533, -4131, [-1, 0]); }],
  [-6390.3, -3228.3, (o) => { yildiz(o.A, o.Y, -6390.3, -3227.6, 1.9); for (const [x, z] of [[-6389.7, -3232.6], [-6385.3, -3227], [-6391.2, -3222.9], [-6394.9, -3228.8]]) halka(o.A, o.Y, x, z, 1, 0.38, 0.1, 12); }], // ===== orta2 =====
  [-6368.7, -3244.2, (o) => { const u = o.uc(-6368.7, -3244.2); for (const y of ['a', 'b']) kenarZik(o, u, y, 6, 56, 2); burunLevha(o, -6367.4, -3245.2, [-0.74, 0.67]); }],
  [-6410.5, -3212.3, (o) => { const u = o.uc(-6410.5, -3212.3); for (const y of ['a', 'b']) kenarZik(o, u, y, 6, 56, 2); burunLevha(o, -6412, -3211.3, [0.76, -0.65]); }],
];
