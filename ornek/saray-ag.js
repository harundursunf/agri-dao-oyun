// Saray, kale, türbe ve kafe yapılarının ortak ağ kurucusu ve taş malzemeleri (saray.js, saray-ic.js, saray-kale.js, saray-cevre.js,
// zindan.js). Ağ: köşe renkli, UV'li, malzeme başına tek geometri. Renk = doku × köşe rengi; taşın kızıl/krem yaşlanması
// gölgelendiricide dünya konumuna bağlı gürültüyle (tasMalzeme) çizilir; aPat köşe değeri bunu yönlendirir.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { EKSEN, MRK, KAFE_O } from './saray-yer.js';

export const rastgele = (tohum) => () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
export const tuval = (W, H = W) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
// Doku ölçekleri: bir doku tekrarının metre boyu (tas: 5 sıra × 0,46 m)
export const OLCEK = { tas: 2.3, moloz: 2.1, sur: 2.6, oyma: 1, doseme: 2.3, parke: 2.5, cam: 1.25 };

// ayrılabilir kutu bulanıklığı (sarmalı, yarıçap 1), yerinde
function bulaniklastir(h, W, H) {
  const t = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const o = y * W;
    t[o] = (h[o + W - 1] + h[o] + h[o + 1]) / 3;
    for (let x = 1; x < W - 1; x++) t[o + x] = (h[o + x - 1] + h[o + x] + h[o + x + 1]) / 3;
    t[o + W - 1] = (h[o + W - 2] + h[o + W - 1] + h[o]) / 3;
  }
  for (let y = 0; y < H; y++) {
    const a = ((y + H - 1) % H) * W, b = y * W, c = ((y + 1) % H) * W;
    for (let x = 0; x < W; x++) h[b + x] = (t[a + x] + t[b + x] + t[c + x]) / 3;
  }
}
// yükseklik tuvalinden (kırmızı kanal) normal haritası; hedef tuvale (aynı boy) yazar
function normalCiz(hc, hedef, guc, bulanik = 1) {
  const W = hc.width, H = hc.height, src = hc.getContext('2d').getImageData(0, 0, W, H).data, h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h[i] = src[i * 4] / 255;
  for (let b = 0; b < bulanik; b++) bulaniklastir(h, W, H);
  const g = hedef.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) {
    const ust = ((y + H - 1) % H) * W, alt = ((y + 1) % H) * W, o = y * W;
    for (let x = 0; x < W; x++) {
      const dx = h[o + (x + 1 === W ? 0 : x + 1)] - h[o + (x === 0 ? W - 1 : x - 1)], dy = h[alt + x] - h[ust + x];
      const nx = -dx * guc, ny = dy * guc, L = 1 / Math.sqrt(nx * nx + ny * ny + 1), k = (o + x) * 4;
      d[k] = (nx * L * 0.5 + 0.5) * 255; d[k + 1] = (ny * L * 0.5 + 0.5) * 255; d[k + 2] = (L * 0.5 + 0.5) * 255; d[k + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
}
export const C = (r, g = r, b = g) => ({ r, g, b });
export class Ag {
  constructor(S, { ao = false } = {}) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.a = []; this.k = 0; this.S = S; this.ao = ao; this.pat = 0; }
  _uv(q, n) { // eksene göre düzlemsel izdüşüm (yan yana kutularda taş sıraları hizalı)
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]), S = this.S;
    if (ay >= ax && ay >= az) return [q[0] / S, q[2] / S];
    if (ax >= az) return [(n[0] > 0 ? -q[2] : q[2]) / S, q[1] / S];
    return [(n[2] > 0 ? q[0] : -q[0]) / S, q[1] / S];
  }
  _nor(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
    return [nx / L, ny / L, nz / L];
  }
  _ekle(q, n, col, uv) {
    const [u, v] = this.sabitUV ?? uv ?? this._uv(q, n);
    let f = 1;
    if (this.ao && Math.abs(n[1]) < 0.5) f = 0.8 + 0.2 * Math.min(1, Math.max(0, (q[1] + 0.5) / 7)); // duvar diplerinde hafif koyuluk
    this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col.r * f, col.g * f, col.b * f); this.u.push(u, v); this.a.push(typeof this.pat === 'function' ? this.pat(q) : this.pat);
    return this.k++;
  }
  ucgen(a, b, c, col, uvs = null) {
    const n = this._nor(a, b, c);
    this.i.push(this._ekle(a, n, col, uvs?.[0]), this._ekle(b, n, col, uvs?.[1]), this._ekle(c, n, col, uvs?.[2]));
  }
  dortgen(a, b, c, d, col, uvs = null) {
    const n = this._nor(a, b, c);
    const i0 = this._ekle(a, n, col, uvs?.[0]), i1 = this._ekle(b, n, col, uvs?.[1]), i2 = this._ekle(c, n, col, uvs?.[2]), i3 = this._ekle(d, n, col, uvs?.[3]);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  dortgenYon(a, b, c, d, col, yon) { // istenen yöne bakmıyorsa ters çevir
    const n = this._nor(a, b, c);
    if (n[0] * yon[0] + n[1] * yon[1] + n[2] * yon[2] < 0) this.dortgen(d, c, b, a, col); else this.dortgen(a, b, c, d, col);
  }
  dortgenRenkli(a, b, c, d, ca, cb, cc, cd) { // köşe başına renk (is, sıva geçişi)
    const n = this._nor(a, b, c);
    const i0 = this._ekle(a, n, ca), i1 = this._ekle(b, n, cb), i2 = this._ekle(c, n, cc), i3 = this._ekle(d, n, cd);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  kutu(mn, mx, yan, ust = yan, alt = false) {
    const [x0, y0, z0] = mn, [x1, y1, z1] = mx;
    if (x1 - x0 <= 1e-5 || y1 - y0 <= 1e-5 || z1 - z0 <= 1e-5) return;
    const A = [x0, y0, z1], B = [x1, y0, z1], Cc = [x1, y1, z1], D = [x0, y1, z1];
    const E = [x1, y0, z0], F = [x0, y0, z0], G = [x0, y1, z0], H = [x1, y1, z0];
    this.dortgen(A, B, Cc, D, yan); this.dortgen(E, F, G, H, yan); this.dortgen(B, E, H, Cc, yan); this.dortgen(F, A, D, G, yan);
    if (ust) this.dortgen(D, Cc, H, G, ust);
    if (alt) this.dortgen(F, E, B, A, yan);
  }
  // silindir/kesik koni (yan yüz UV'si: çevre boyu × yükseklik)
  silindir(cx, cz, rA, rU, y0, y1, n, col, { ust = false, altK = false, kayma = 0, ustRenk = col } = {}) {
    const S = this.S;
    for (let i = 0; i < n; i++) {
      const a0 = kayma + (Math.PI * 2 * i) / n, a1 = kayma + (Math.PI * 2 * (i + 1)) / n;
      const b0 = [cx + rA * Math.sin(a0), y0, cz + rA * Math.cos(a0)], b1 = [cx + rA * Math.sin(a1), y0, cz + rA * Math.cos(a1)];
      const u0 = [cx + rU * Math.sin(a0), y1, cz + rU * Math.cos(a0)], u1 = [cx + rU * Math.sin(a1), y1, cz + rU * Math.cos(a1)];
      const s0 = (a0 * Math.max(rA, rU)) / S, s1 = (a1 * Math.max(rA, rU)) / S;
      this.dortgen(b0, b1, u1, u0, col, [[s0, y0 / S], [s1, y0 / S], [s1, y1 / S], [s0, y1 / S]]);
      if (ust && rU > 1e-4) this.ucgen(u0, u1, [cx, y1, cz], ustRenk);
      if (altK && rA > 1e-4) this.ucgen(b1, b0, [cx, y0, cz], col);
    }
  }
  piramit(cx, cz, r, y0, y1, n, col, kayma = 0) {
    const tepe = [cx, y1, cz], S = this.S, egik = Math.hypot(r, y1 - y0);
    for (let i = 0; i < n; i++) {
      const a0 = kayma + (Math.PI * 2 * i) / n, a1 = kayma + (Math.PI * 2 * (i + 1)) / n;
      const p0 = [cx + r * Math.sin(a0), y0, cz + r * Math.cos(a0)], p1 = [cx + r * Math.sin(a1), y0, cz + r * Math.cos(a1)];
      const yar = r * Math.sin(Math.PI / n);
      this.ucgen(p0, p1, tepe, col, [[-yar / S, 0], [yar / S, 0], [0, egik / S]]);
    }
  }
  kubbe(cx, cz, r, hYuk, y0, n, halka, col, sivrilik = 0.9) {
    const S = this.S;
    const pt = (i, j) => { const t = (Math.PI / 2) * (j / halka), a = (Math.PI * 2 * i) / n, rr = r * Math.pow(Math.cos(t), sivrilik);
      return [cx + rr * Math.sin(a), y0 + hYuk * Math.sin(t), cz + rr * Math.cos(a)]; };
    const uv = (i, j) => [((Math.PI * 2 * i) / n) * r / S, (y0 + hYuk * Math.sin((Math.PI / 2) * (j / halka)) * 1.25) / S];
    const tepe = [cx, y0 + hYuk, cz];
    for (let j = 0; j < halka; j++) for (let i = 0; i < n; i++) {
      if (j === halka - 1) this.ucgen(pt(i, j), pt(i + 1, j), tepe, col, [uv(i, j), uv(i + 1, j), uv(i + 0.5, halka)]);
      else this.dortgen(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), col, [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)]);
    }
  }
  // dışarıdan yüklenen üçgen listesi (kaya): konumlar düz dizi, düz gölgeli
  ucgenler(P, col) { for (let i = 0; i < P.length; i += 9) this.ucgen([P[i], P[i + 1], P[i + 2]], [P[i + 3], P[i + 4], P[i + 5]], [P[i + 6], P[i + 7], P[i + 8]], col); }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aPat', new THREE.Float32BufferAttribute(this.a, 1));
    g.setIndex(this.k > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ================= Cephe yardımcıları =================
// Eksene hizalı cephe yüzü: u dışarıdan bakana sağa, v yukarı, d dışarı (yüz düzleminden)
const yuzNokta = (yuz, duz, m, u, v, d) => (yuz === '+X' ? [duz + d, v, m - u] : yuz === '-X' ? [duz - d, v, m + u] : yuz === '+Z' ? [m + u, v, duz + d] : [m - u, v, duz - d]);
const yuzYon = (yuz, du, dv, dd) => (yuz === '+X' ? [dd, dv, -du] : yuz === '-X' ? [-dd, dv, du] : yuz === '+Z' ? [du, dv, dd] : [-du, dv, -dd]);
// yüz üstünde kutu (u0..u1, v0..v1, d0..d1)
function yuzKutu(ag, yuz, duz, m, u0, u1, v0, v1, d0, d1, yan, ust = yan) {
  const a = yuzNokta(yuz, duz, m, u0, v0, d0), b = yuzNokta(yuz, duz, m, u1, v1, d1);
  ag.kutu([Math.min(a[0], b[0]), v0, Math.min(a[2], b[2])], [Math.max(a[0], b[0]), v1, Math.max(a[2], b[2])], yan, ust);
}
// sivri kemerli (ya da düz) açıklık dış çizgisi, saat yönünün tersine: sol alt, sağ alt, sağ omuz, kemer, sol omuz
function kemerCizgi(w, h, kemer = true, k = 1.3, n = 4) {
  const a = w / 2, P = [[-a, 0], [a, 0], [a, h]];
  if (kemer) {
    const Rr = k * a, tm = Math.acos((Rr - a) / Rr);
    for (let i = 1; i < n; i++) { const t = (tm * i) / n; P.push([a - Rr + Rr * Math.cos(t), h + Rr * Math.sin(t)]); }
    P.push([0, h + Rr * Math.sin(tm)]);
    for (let i = n - 1; i >= 1; i--) { const t = (tm * i) / n; P.push([Rr - a - Rr * Math.cos(t), h + Rr * Math.sin(t)]); }
  }
  P.push([-a, h]);
  return P;
}
const kemerYuk = (w, k = 1.3) => { const a = w / 2, Rr = k * a; return Rr * Math.sin(Math.acos((Rr - a) / Rr)); };
function disaKaydir(P, b) { // kapalı çokgeni dışarı b kadar (köşe birleşimli) kaydır
  const n = P.length, Q = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i + n - 1) % n], p1 = P[i], p2 = P[(i + 1) % n];
    let e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e2x = p2[0] - p1[0], e2y = p2[1] - p1[1];
    const L1 = Math.hypot(e1x, e1y) || 1, L2 = Math.hypot(e2x, e2y) || 1; e1x /= L1; e1y /= L1; e2x /= L2; e2y /= L2;
    const n1 = [e1y, -e1x], n2 = [e2y, -e2x]; let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ML = Math.hypot(mx, my) || 1; mx /= ML; my /= ML;
    const c = Math.max(0.35, mx * n1[0] + my * n1[1]);
    Q.push([p1[0] + (mx * b) / c, p1[1] + (my * b) / c]);
  }
  return Q;
}
// Taş çerçeveli açıklık (pencere, kör kemer, kapı boşluğu). İç: koyu boşluk; çerçeve öne çıkar, iç yüzü gölgede kalır.
function acikKemer(ag, yuz, duz, m, v0, w, h, { kemer = true, k = 1.3, b = 0.22, d = 0.16, ic, cer, ust = true, esik = true, yanlar = true, dolgu = true } = {}) {
  const P = kemerCizgi(w, h, kemer, k), Q = disaKaydir(P, b), n = P.length;
  const T = (p, dd) => yuzNokta(yuz, duz, m, p[0], v0 + p[1], dd);
  let cu = 0, cv = 0; for (const p of P) { cu += p[0]; cv += p[1]; } cu /= n; cv /= n;
  const M = T([cu, cv], 0.04);
  if (dolgu) for (let i = 0; i < n; i++) ag.ucgen(M, T(P[i], 0.04), T(P[(i + 1) % n], 0.04), ic);
  if (!ust && !esik) return;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!esik && i === 0) continue; // alt kenar (kapıda eşik yok)
    ag.dortgen(T(P[i], d), T(Q[i], d), T(Q[j], d), T(P[j], d), cer);
    const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1];
    ag.dortgenYon(T(P[i], 0.04), T(P[j], 0.04), T(P[j], d), T(P[i], d), cer, yuzYon(yuz, -ey, ex, 0));
    if (yanlar) { const fx = Q[j][0] - Q[i][0], fy = Q[j][1] - Q[i][1]; ag.dortgenYon(T(Q[i], 0), T(Q[j], 0), T(Q[j], d), T(Q[i], d), cer, yuzYon(yuz, fy, -fx, 0)); }
  }
  if (esik) yuzKutu(ag, yuz, duz, m, -w / 2 - b - 0.12, w / 2 + b + 0.12, v0 - 0.2, v0 + 0.02, 0, d + 0.1, cer);
}
// cephe boyunca eşit aralıklı açıklık dizisi
function dizi(ag, yuz, duz, a0, a1, adim, v0, w, h, sec) {
  const n = Math.floor((a1 - a0) / adim); if (n <= 0) return;
  const bas = (a0 + a1) / 2 - ((n - 1) * adim) / 2;
  for (let i = 0; i < n; i++) {
    const merkez = bas + i * adim;
    // yuzNokta'da m, yüzün yatay ekseni: ±X yüzünde z, ±Z yüzünde x (u = 0'da); v0 işlevse merkeze göre (eğimli avlu)
    acikKemer(ag, yuz, duz, merkez, typeof v0 === 'function' ? v0(merkez) : v0, w, h, sec);
  }
}
// cephe kuşağı (silme): yüz boyunca a0..a1, v0..v1, d çıkıntı
function kusak(ag, yuz, duz, a0, a1, v0, v1, d, col) {
  const m = (a0 + a1) / 2, L = Math.abs(a1 - a0) / 2;
  yuzKutu(ag, yuz, duz, m, -L, L, v0, v1, 0, d, col);
}
// Cam tonoz koruma çatısı: kesit parabolik, sırt eksen boyunca; çelik saçak kirişleri
function camTonoz(ag, x0, x1, z0, z1, y0, yuk, eksen, renk) {
  const N = 8, S = OLCEK.cam, zx = eksen === 'z';
  const acik = zx ? x1 - x0 : z1 - z0, boy = zx ? z1 - z0 : x1 - x0;
  const pr = []; let s = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * acik, y = y0 + yuk * (1 - (2 * t - 1) ** 2);
    if (i) s += Math.hypot(a - pr[i - 1][0], y - pr[i - 1][1]);
    pr.push([a, y, s]);
  }
  const P = (a, y, l) => (zx ? [x0 + a, y, z0 + l] : [x0 + l, y, z0 + a]);
  for (let i = 0; i < N; i++) {
    const [a0, ya, s0] = pr[i], [a1, yb, s1] = pr[i + 1];
    const A = P(a0, ya, 0), B = P(a0, ya, boy), Cc = P(a1, yb, boy), D = P(a1, yb, 0);
    const uv = [[0, s0 / S], [boy / S, s0 / S], [boy / S, s1 / S], [0, s1 / S]];
    const n = ag._nor(A, B, Cc);
    if (n[1] < 0) ag.dortgen(D, Cc, B, A, renk, [uv[3], uv[2], uv[1], uv[0]]); else ag.dortgen(A, B, Cc, D, renk, uv);
  }
  // uç alınlıkları (dikey cam)
  for (const l of [0, boy]) {
    const orta = P(acik / 2, y0, l);
    for (let i = 0; i < N; i++) {
      const a = P(pr[i][0], pr[i][1], l), b = P(pr[i + 1][0], pr[i + 1][1], l);
      const yon = zx ? [0, 0, l ? 1 : -1] : [l ? 1 : -1, 0, 0];
      const n = ag._nor(orta, a, b);
      if (n[0] * yon[0] + n[2] * yon[2] < 0) ag.ucgen(orta, b, a, renk); else ag.ucgen(orta, a, b, renk);
    }
  }
  // çelik saçak kirişleri (dokunun kaburga şeridinden: düz renk)
  const kiris = (mn, mx) => { ag.sabitUV = [0.01, 0.5]; ag.kutu(mn, mx, renk, renk, true); ag.sabitUV = null; };
  if (zx) { kiris([x0 - 0.15, y0 - 0.35, z0 - 0.1], [x0 + 0.2, y0 + 0.05, z1 + 0.1]); kiris([x1 - 0.2, y0 - 0.35, z0 - 0.1], [x1 + 0.15, y0 + 0.05, z1 + 0.1]); }
  else { kiris([x0 - 0.1, y0 - 0.35, z0 - 0.15], [x1 + 0.1, y0 + 0.05, z0 + 0.2]); kiris([x0 - 0.1, y0 - 0.35, z1 - 0.2], [x1 + 0.1, y0 + 0.05, z1 + 0.15]); }
}
// Kaya: bozulmuş ikosahedron üçgenleri (yerleştirilmiş, döndürülmüş)
let _kayaTaban = null; // { P: konumlar, kimlik: köşe → eşsiz köşe no, n: eşsiz köşe sayısı }
function kayaUcgenleri(R, sx, sy, sz, rot, tx, ty, tz) {
  if (!_kayaTaban) {
    const P = new THREE.IcosahedronGeometry(1, 1).attributes.position.array, harita = new Map(), kimlik = new Int32Array(P.length / 3);
    for (let i = 0; i < P.length; i += 3) { const k = `${P[i].toFixed(3)},${P[i + 1].toFixed(3)},${P[i + 2].toFixed(3)}`; if (!harita.has(k)) harita.set(k, harita.size); kimlik[i / 3] = harita.get(k); }
    _kayaTaban = { P, kimlik, n: harita.size };
  }
  const { P, kimlik, n } = _kayaTaban, out = new Float32Array(P.length), c = Math.cos(rot), s = Math.sin(rot), f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = 0.62 + R() * 0.68;
  const ust = 0.55 * sy;
  for (let i = 0; i < P.length; i += 3) {
    const k = f[kimlik[i / 3]], x = P[i] * k * sx, z = P[i + 2] * k * sz;
    let y = P[i + 1] * k * sy; if (y > ust) y = ust + (y - ust) * 0.35; // üstü yassı (tabakalı kaya)
    out[i] = tx + x * c - z * s; out[i + 1] = ty + y; out[i + 2] = tz + x * s + z * c;
  }
  return out;
}

export { yuzKutu, kemerCizgi, kemerYuk, disaKaydir, acikKemer, dizi, kusak, camTonoz, kayaUcgenleri };

// ================= Serbest yönlü duvar yüzü =================
// A → B: dışarıdan bakana soldan sağa. P(u, v, d): u duvar boyunca, v yukarı (y0'dan), d dışarı.
export class Yuz {
  constructor(ax, az, bx, bz, y0 = 0) { this.L = Math.hypot(bx - ax, bz - az); this.ux = (bx - ax) / this.L; this.uz = (bz - az) / this.L; this.nx = -this.uz; this.nz = this.ux; this.ax = ax; this.az = az; this.y0 = y0; }
  P(u, v, d = 0) { return [this.ax + this.ux * u + this.nx * d, this.y0 + v, this.az + this.uz * u + this.nz * d]; }
  Y(du, dv, dd) { return [this.ux * du + this.nx * dd, dv, this.uz * du + this.nz * dd]; }
  kay(d) { const a = this.P(0, 0, d), b = this.P(this.L, 0, d); return new Yuz(a[0], a[2], b[0], b[2], this.y0); }
  ters() { return new Yuz(this.ax + this.ux * this.L, this.az + this.uz * this.L, this.ax, this.az, this.y0); }
}
// yerel eksene hizalı yüzler için kısa yol: yüz '+X' | '-X' | '+Z' | '-Z', düzlem kotu, dışarıdan bakana sol ve sağ uç
export const yuzE = (yon, duz, sol, sag, y0 = 0) => (yon === '+X' || yon === '-X' ? new Yuz(duz, sol, duz, sag, y0) : new Yuz(sol, duz, sag, duz, y0));
const TERS = (q) => [q[3], q[2], q[1], q[0]];
// yüz üstünde kutu; yanlar ve üst; arka ve (istenmezse) alt çizilmez
export function kutuY(ag, F, u0, u1, v0, v1, d0, d1, renk, { ust = true, alt = true, yan = true, on = true } = {}) {
  const p = (u, v, d) => F.P(u, v, d);
  if (on) ag.dortgen(p(u0, v0, d1), p(u1, v0, d1), p(u1, v1, d1), p(u0, v1, d1), renk);
  if (yan) { ag.dortgen(p(u0, v0, d0), p(u0, v0, d1), p(u0, v1, d1), p(u0, v1, d0), renk); ag.dortgen(p(u1, v0, d1), p(u1, v0, d0), p(u1, v1, d0), p(u1, v1, d1), renk); }
  if (ust) ag.dortgen(p(u0, v1, d1), p(u1, v1, d1), p(u1, v1, d0), p(u0, v1, d0), renk);
  if (alt) ag.dortgen(p(u0, v0, d0), p(u1, v0, d0), p(u1, v0, d1), p(u0, v0, d1), renk);
}
// Açıklık çizgisi (alt orta köken): sol alt → sağ alt → sağ omuz → tepe → sol omuz. h: omuz (kemer başlangıcı) yüksekliği
// tip: 'duz' | 'sivri' | 'yuvarlak' | 'basik' | 'kas' (ucu hafif kalkık Osmanlı kaş kemeri)
export function acikCizgi(w, h, tip = 'duz', { k = 1.25, n = 6 } = {}) {
  const a = w / 2, P = [[-a, 0], [a, 0]];
  if (tip === 'duz') { P.push([a, h], [-a, h]); return P; }
  const sag = [];
  if (tip === 'yuvarlak') for (let i = 0; i <= n; i++) { const t = (Math.PI / 2) * (i / n); sag.push([a * Math.cos(t), h + a * Math.sin(t)]); }
  else if (tip === 'basik') { const R = a * 1.35, dy = Math.sqrt(R * R - a * a), t0 = Math.atan2(dy, a); for (let i = 0; i <= n; i++) { const t = t0 + (Math.PI / 2 - t0) * (i / n); sag.push([R * Math.cos(t), h - dy + R * Math.sin(t)]); } }
  else if (tip === 'kas') { const H = a * 1.12 * k; for (let i = 0; i <= n; i++) { const t = i / n, x = a * Math.pow(1 - t, 0.62), y = H * (0.86 * Math.sin((t * Math.PI) / 2) + 0.14 * t * t * t); sag.push([x, h + y]); } }
  else { const R = k * a, tm = Math.acos((R - a) / R); for (let i = 0; i <= n; i++) { const t = (tm * i) / n; sag.push([a - R + R * Math.cos(t), h + R * Math.sin(t)]); } }
  sag[sag.length - 1][0] = 0;
  for (const q of sag) P.push(q);
  for (let i = sag.length - 2; i >= 0; i--) P.push([-sag[i][0], sag[i][1]]);
  return P;
}
export const tepeY = (C1) => Math.max(...C1.map((q) => q[1]));
export const oteleC = (C1, u, v) => C1.map((q) => [q[0] + u, q[1] + v]);
// Serbest çokgen yüz: kon = dış çizgi [[u, v], …], delikler = açıklık çizgileri
export function yuzeyP(ag, F, kon0, delikler, renk, d = 0) {
  const kon = kon0.map((q) => new THREE.Vector2(q[0], q[1])), del = delikler.map((D) => D.map((q) => new THREE.Vector2(q[0], q[1])));
  if (THREE.ShapeUtils.area(kon) < 0) kon.reverse(); for (const D of del) if (THREE.ShapeUtils.area(D) > 0) D.reverse();
  const hep = [...kon, ...del.flat()], n = [F.nx, 0, F.nz];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(kon, del)) {
    const V = [a, b, c].map((i) => F.P(hep[i].x, hep[i].y, d)), m = ag._nor(V[0], V[1], V[2]);
    if (m[0] * n[0] + m[2] * n[2] < 0) V.reverse(); ag.ucgen(V[0], V[1], V[2], renk);
  }
}
// Delikli duvar yüzü: ust = üst kenar noktaları (soldan sağa [u, v]; yıkık duvarda dişli)
export function duvar(ag, F, u0, u1, v0, ust, delikler, renk, { d = 0 } = {}) {
  const ustP = typeof ust === 'number' ? [[u0, ust], [u1, ust]] : ust;
  if (!delikler.length && ustP.length === 2) { ag.dortgen(F.P(u0, v0, d), F.P(u1, v0, d), F.P(u1, ustP[1][1], d), F.P(u0, ustP[0][1], d), renk); return; }
  yuzeyP(ag, F, [[u0, v0], [u1, v0], ...ustP.slice().reverse()], delikler, renk, d);
}
// Açıklığın iç yanakları (d0'dan d1'e; d1 < d0 içeri) ve isteğe bağlı arka levha
export function yanak(ag, F, C1, d0, d1, renk, { esik = true } = {}) {
  const n = C1.length; let cu = 0, cv = 0; for (const q of C1) { cu += q[0] / n; cv += q[1] / n; }
  for (let i = 0; i < n; i++) {
    const a = C1[i], b = C1[(i + 1) % n]; if (!esik && i === 0) continue;
    const q = [F.P(a[0], a[1], d0), F.P(b[0], b[1], d0), F.P(b[0], b[1], d1), F.P(a[0], a[1], d1)], m = ag._nor(q[0], q[1], q[2]);
    const o = F.Y(cu - (a[0] + b[0]) / 2, cv - (a[1] + b[1]) / 2, 0); // açıklığın ortasına bakar
    ag.dortgen(...(m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0 ? TERS(q) : q), renk);
  }
}
export function levha(ag, F, C1, d, renk, ters = false) { // açıklığı kapatan düz levha (yelpaze)
  let cu = 0, cv = 0; const n = C1.length; for (const q of C1) { cu += q[0] / n; cv += q[1] / n; }
  for (let i = 0; i < n; i++) { const a = C1[i], b = C1[(i + 1) % n], A = F.P(cu, cv, d), B = F.P(a[0], a[1], d), D = F.P(b[0], b[1], d), m = ag._nor(A, B, D), on = m[0] * F.nx + m[2] * F.nz > 0; ag.ucgen(A, ...(on !== ters ? [B, D] : [D, B]), renk); }
}
// Silme: çizgi (u, v) boyunca kesit süpürür. kesit: [[b, d], …] b çizgiden dışa (sola dönen çizgide dış), d yüzden öne
export function silmeYol(ag, F, yol, kesit, renk, { kapali = false } = {}) {
  const n = yol.length, yan = [];
  for (let i = 0; i < n; i++) {
    const p = yol[i], a = i || kapali ? yol[(i + n - 1) % n] : null, b = i < n - 1 || kapali ? yol[(i + 1) % n] : null;
    const dn = (q, r) => { const L = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / L, -(r[0] - q[0]) / L]; };
    const n1 = a ? dn(a, p) : dn(p, b), n2 = b ? dn(p, b) : n1; let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const L = Math.hypot(mx, my) || 1; mx /= L; my /= L; const c = Math.max(0.45, mx * n1[0] + my * n1[1]);
    yan.push([mx / c, my / c]);
  }
  const Q = (i, k) => { const p = yol[i], m = yan[i], [b, d] = kesit[k]; return F.P(p[0] + m[0] * b, p[1] + m[1] * b, d); };
  for (let i = 0; i < (kapali ? n : n - 1); i++) { const j = (i + 1) % n; for (let k = 0; k < kesit.length - 1; k++) ag.dortgen(Q(i, k), Q(i, k + 1), Q(j, k + 1), Q(j, k), renk); }
}
// Yatay silme (saçak, kuşak): u0..u1, kesit [[v, d], …] aşağıdan yukarı; uç kapakları kutu gibi
export function silmeDuz(ag, F, u0, u1, v, kesit, renk, { uc = true } = {}) {
  for (let k = 0; k < kesit.length - 1; k++) { const [a, b] = [kesit[k], kesit[k + 1]]; ag.dortgen(F.P(u0, v + a[0], a[1]), F.P(u1, v + a[0], a[1]), F.P(u1, v + b[0], b[1]), F.P(u0, v + b[0], b[1]), renk); }
  if (uc) for (let k = 0; k < kesit.length - 1; k++) { const [a, b] = [kesit[k], kesit[k + 1]]; ag.dortgen(F.P(u0, v + a[0], 0), F.P(u0, v + a[0], a[1]), F.P(u0, v + b[0], b[1]), F.P(u0, v + b[0], 0), renk); ag.dortgen(F.P(u1, v + a[0], a[1]), F.P(u1, v + a[0], 0), F.P(u1, v + b[0], 0), F.P(u1, v + b[0], b[1]), renk); }
}
// Torna: profil [[r, y], …] aşağıdan yukarı, yumuşak normal; a0..a1 (0 = +Z yönü), kose: düz yüzlü (sekizgen…)
export function donel(ag, cx, cz, prof, n, renk, { a0 = 0, a1 = Math.PI * 2, kose = false, burgu = 0 } = {}) {
  const S = ag.S; let s = 0; const sv = prof.map((p, i) => (s += i ? Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]) : 0)), rEn = Math.max(...prof.map((p) => p[0])), rk = typeof renk === 'function' ? renk : () => renk;
  const P = (i, k) => { const a = a0 + ((a1 - a0) * i) / n + burgu * sv[k]; return [cx + prof[k][0] * Math.sin(a), prof[k][1], cz + prof[k][0] * Math.cos(a)]; };
  if (kose) { for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) { const w = (Math.abs(a1 - a0) / n) * rEn, uv = [[(i * w) / S, prof[k][1] / S], [((i + 1) * w) / S, prof[k][1] / S], [((i + 1) * w) / S, prof[k + 1][1] / S], [(i * w) / S, prof[k + 1][1] / S]]; if (prof[k + 1][0] < 1e-4) ag.ucgen(P(i, k), P(i + 1, k), P(i, k + 1), rk(k), [uv[0], uv[1], uv[2]]); else if (prof[k][0] < 1e-4) ag.ucgen(P(i, k), P(i + 1, k + 1), P(i, k + 1), rk(k), [uv[0], uv[2], uv[3]]); else ag.dortgen(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), rk(k), uv); } return; }
  const nr = prof.map((p, k) => { const a = prof[Math.max(0, k - 1)], b = prof[Math.min(prof.length - 1, k + 1)], dr = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dr, dy) || 1; return [dy / L, -dr / L]; });
  const sa = prof.map((_, k) => { const l = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, t = a + burgu * sv[k]; l.push(ag._ekle(P(i, k), [nr[k][0] * Math.sin(t), nr[k][1], nr[k][0] * Math.cos(t)], rk(k), [(a * rEn) / S, (Math.abs(nr[k][1]) > 0.9 ? sv[k] : prof[k][1] + (sv[k] - Math.abs(prof[k][1] - prof[0][1])) * 0.6) / S])); } return l; });
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) { const a = sa[k][i], b = sa[k][i + 1], c = sa[k + 1][i + 1], d = sa[k + 1][i]; if (prof[k][0] > 1e-4) ag.i.push(a, b, c); if (prof[k + 1][0] > 1e-4) ag.i.push(a, c, d); }
}
// Yüze yarı gömülü sütunce: kaide, gövde, başlık. d: eksenin yüzden uzaklığı
export function sutunce(ag, F, u, d, v0, v1, r, renk, { n = 8, kaide = 0.35, baslik = 0.32, cok = false } = {}) {
  const [x, , z] = F.P(u, 0, d), y = F.y0, prof = [];
  if (kaide) prof.push([r * 1.55, y + v0], [r * 1.55, y + v0 + kaide * 0.3], [r * 1.25, y + v0 + kaide * 0.5], [r * 1.42, y + v0 + kaide * 0.72], [r, y + v0 + kaide]); else prof.push([r, y + v0]);
  if (baslik) prof.push([r * 0.96, y + v1 - baslik], [r * 1.22, y + v1 - baslik * 0.86], [r * 1.02, y + v1 - baslik * 0.72], [r * 1.3, y + v1 - baslik * 0.3], [r * 1.6, y + v1 - baslik * 0.12], [r * 1.6, y + v1]); else prof.push([r, y + v1]);
  donel(ag, x, z, prof, n, renk, { kose: cok });
  ag.ucgen([x - r, y + v1, z - r], [x, y + v1, z + r * 1.4], [x + r, y + v1, z - r], renk);
}
// Mukarnas kavsara: sivri kemerli nişin üstünü dolduran, uçları sarkan petek hücreler (sıra sıra içeri kapanır).
// uc merkez, v0 başlangıç, w genişlik, h yükseklik, der niş derinliği. Hücre dibi koyu, kenarı açık: uzaktan da oyuk görünür
export function kavsara(ag, F, uc, v0, w, h, der, sira, renk, { d0 = 0, sarkit = 0.42, hucre = 7 } = {}) {
  const a0 = w / 2, yari = (t) => a0 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, t), 1.55)), 0.72), tn = (k) => C(renk.r * k, renk.g * k * 0.97, renk.b * k * 0.95), acik = tn(1.12), orta = tn(0.86), dip = tn(0.3), alt = tn(0.55);
  const pt = (r, v, th, ek = 0) => F.P(uc + Math.cos(th) * (r + ek), v, d0 - Math.sin(th) * (der * (r / a0) + ek)), uc3 = (p, q, r, cp, cq, cr, bak) => { let n = ag._nor(p, q, r); if (n[0] * (bak[0] - p[0]) + n[1] * (bak[1] - p[1]) + n[2] * (bak[2] - p[2]) < 0) { [q, r, cq, cr] = [r, q, cr, cq]; n = [-n[0], -n[1], -n[2]]; } ag.i.push(ag._ekle(p, n, cp), ag._ekle(q, n, cq), ag._ekle(r, n, cr)); };
  const dt = h / sira, bak = F.P(uc, v0 - h * 0.35, d0 + der * 0.9 + 0.6);
  for (let s = 0; s < sira; s++) {
    const r0 = yari(s / sira), r1 = yari((s + 1) / sira), y = v0 + s * dt, m = Math.max(3, Math.round(hucre * (0.32 + 0.68 * (r0 / a0)))), kay = s % 2 ? 0.5 : 0;
    for (let j = -1; j < m; j++) {
      const g = (q) => Math.max(0, Math.min(Math.PI, (Math.PI * (j + kay + q)) / m)); if (g(1) - g(0) < 1e-3) continue; const gm = g(0.5), der2 = ((r0 * 1.9) / m) * 0.62, ic = r0 * 0.9 + r1 * 0.1;
      const P0 = pt(ic, y - dt * sarkit, g(0), -0.012), P1 = pt(ic, y - dt * sarkit, g(1), -0.012), S0 = pt(r0 * 0.6 + r1 * 0.4, y + dt * 0.5, g(0)), S1 = pt(r0 * 0.6 + r1 * 0.4, y + dt * 0.5, g(1)), T = pt(r1, y + dt * (1 - sarkit * 0.5), gm), B0 = pt(r0, y + dt * 0.02, g(0.24), der2 * 0.55), B1 = pt(r0, y + dt * 0.02, g(0.76), der2 * 0.55), O = pt(r0 * 0.75 + r1 * 0.25, y + dt * 0.34, gm, der2);
      const cev = [[P0, acik], [B0, alt], [B1, alt], [P1, acik], [S1, acik], [T, acik], [S0, acik]]; for (let q = 0; q < cev.length; q++) { const [p, cp] = cev[q], [r, cr] = cev[(q + 1) % cev.length]; uc3(O, p, r, dip, cp, cr, bak); }
      if (s < sira - 1) { uc3(T, S1, pt(yari((s + 1) / sira), y + dt * (1 - sarkit), g(1), -0.01), acik, acik, orta, bak); uc3(T, S0, pt(yari((s + 1) / sira), y + dt * (1 - sarkit), g(0), -0.01), acik, acik, orta, bak); }
    }
  }
  const T = pt(0, v0 + h, Math.PI / 2), rs = yari((sira - 0.6) / sira); for (let j = 0; j < 4; j++) uc3(T, pt(rs, v0 + h - dt * 0.6, (Math.PI * j) / 4), pt(rs, v0 + h - dt * 0.6, (Math.PI * (j + 1)) / 4), orta, alt, alt, bak);
}
// Yıkık duvar üstü: u0..u1 arasında dişli çizgi (taş sırası boyu 0,46 m'lik basamaklar)
export function dislikUst(u0, u1, v, oyna, tohum, adim = 0.9) {
  const R = rastgele(tohum), P = [[u0, v]]; let u = u0, y = v;
  while (u < u1 - adim * 0.6) { const L = adim * (0.5 + R() * 1.1), yn = v + Math.round(((R() - 0.62) * oyna) / 0.23) * 0.23; u = Math.min(u1, u + L); P.push([u - 0.02, y]); if (u < u1 - 0.05) P.push([u, yn]); y = yn; }
  P[P.length - 1][0] = u1; return P.filter((q, i) => !i || q[0] - P[i - 1][0] > 1e-3 || Math.abs(q[1] - P[i - 1][1]) > 1e-3);
}
// Duvarın üst yüzü (kalınlık): üst çizgi boyunca d0 → d1
export function ustKapak(ag, F, ust, d0, d1, renk) { for (let i = 1; i < ust.length; i++) { const a = ust[i - 1], b = ust[i]; const q = [F.P(a[0], a[1], d0), F.P(b[0], b[1], d0), F.P(b[0], b[1], d1), F.P(a[0], a[1], d1)]; ag.dortgen(...(d1 > d0 ? TERS(q) : q), renk); } }

// ================= Kabartma (oyma) atlası =================
// 1024² tuval, 4 × 4 hücre: yükseklik çizilir → normal haritası + gölgeli renk. Hücre adı → [sütun, satır, en, boy]
export const OYMA = {
  sarmasik: [0, 0, 1, 1], orgu: [1, 0, 1, 1], zencerek: [2, 0, 1, 1], palmet: [3, 0, 1, 1], agac: [0, 1, 1, 2], vazo: [1, 1, 1, 2],
  kartus: [2, 1, 1, 1], madalyon: [3, 1, 1, 1], alinlik: [2, 2, 1, 1], yildiz: [3, 2, 1, 1], lale: [0, 3, 1, 1], aslan: [1, 3, 1, 1], duz: [2, 3, 1, 1], petek: [3, 3, 1, 1],
};
export const oymaUV = (ad) => { const [s, r, w, h] = OYMA[ad], e = 0.003; return [s / 4 + e, 1 - (r + h) / 4 + e, (s + w) / 4 - e, 1 - r / 4 - e]; };
let _atlas = null;
function atlasCiz(N) {
  const hc = tuval(N), g = hc.getContext('2d', { willReadFrequently: true }), H = N / 4, R = rastgele(77);
  g.fillStyle = 'rgb(60,0,0)'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round';
  const kab = (yol, w, ust = 235, alt = 95, dolgu = false) => { const n = 5; for (let i = 0; i < n; i++) { const t = i / (n - 1), c = Math.round(alt + (ust - alt) * Math.sin((t * Math.PI) / 2)); g.lineWidth = Math.max(0.6, w * (1 - t * 0.82)); g.strokeStyle = g.fillStyle = `rgb(${c},0,0)`; g.beginPath(); yol(1 - t * 0.6); if (dolgu) g.fill(); g.stroke(); } };
  const yaprak = (x, y, a, L, w, ust = 240) => { g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 5; i++) { const t = i / 4, k = 1 - t * 0.62, c = Math.round(110 + (ust - 110) * t); g.fillStyle = `rgb(${c},0,0)`; g.beginPath(); g.moveTo(L * (1 - k) * 0.4, 0); g.quadraticCurveTo(L * 0.45, -w * k, L * (0.5 + 0.5 * k), 0); g.quadraticCurveTo(L * 0.45, w * k, L * (1 - k) * 0.4, 0); g.fill(); } g.strokeStyle = 'rgb(120,0,0)'; g.lineWidth = L * 0.035; g.beginPath(); g.moveTo(L * 0.1, 0); g.lineTo(L * 0.85, 0); g.stroke(); g.restore(); };
  const cicek = (x, y, r, n = 6) => { for (let i = 0; i < n; i++) yaprak(x, y, (i / n) * Math.PI * 2 + 0.3, r, r * 0.42); kab(() => g.arc(x, y, r * 0.16, 0, 7), r * 0.18, 255, 170, true); };
  const hucre = (ad, f) => { const [s, r, w, h] = OYMA[ad]; g.save(); g.beginPath(); g.rect(s * H, r * H, w * H, h * H); g.clip(); g.translate(s * H, r * H); g.scale(H / 256, H / 256); f(256 * w, 256 * h); g.restore(); };
  hucre('sarmasik', () => { // düşey tekrarlı kıvrım dal: iki S dal, yapraklar, rozet
    for (const y0 of [-256, 0, 256]) { g.save(); g.translate(0, y0);
      for (const s of [1, -1]) kab(() => { g.moveTo(128 - s * 0, -4); g.bezierCurveTo(128 + s * 150, 30, 128 + s * 120, 104, 128, 128); g.bezierCurveTo(128 - s * 120, 152, 128 - s * 150, 226, 128, 260); }, 19);
      for (const [x, y, a] of [[46, 40, 2.4], [46, 88, 3.7], [210, 40, 0.7], [210, 88, -0.6], [46, 168, 2.5], [46, 216, 3.8], [210, 168, 0.6], [210, 216, -0.7]]) yaprak(128 + (x - 128) * 0.75, y, a, 48, 17);
      for (const [x, y] of [[128, 64], [128, 192]]) { cicek(x, y, 34, 6); yaprak(x - 30, y + 24, 2.3, 26, 10); yaprak(x + 30, y - 24, -0.8, 26, 10); } for (const [x, y] of [[128, 0], [128, 128]]) kab(() => g.arc(x, y, 13, 0, 7), 9, 250, 150, true);
      g.restore(); }
    for (const x of [8, 248]) kab(() => { g.moveTo(x, -9); g.lineTo(x, 265); }, 12, 225, 120);
  });
  hucre('orgu', () => { // sekizgen geçme şerit
    const cz = (w, u) => kab(() => { for (let k = -1; k < 5; k++) { const y = k * 64; g.moveTo(24, y); g.lineTo(128, y + 64); g.lineTo(232, y); g.moveTo(24, y + 64); g.lineTo(128, y); g.lineTo(232, y + 64); g.moveTo(76, y + 32); g.lineTo(76, y + 96); g.moveTo(180, y + 32); g.lineTo(180, y + 96); } }, w, u, 90); cz(17, 235);
    for (let k = 0; k < 5; k++) for (const x of [128, 24, 232]) kab(() => g.arc(x, k * 64 + (x === 128 ? 32 : 32), 6, 0, 7), 6, 250, 160, true); for (const x of [8, 248]) kab(() => { g.moveTo(x, -9); g.lineTo(x, 265); }, 10, 225, 120);
  });
  hucre('zencerek', () => { for (let r = 0; r < 4; r++) { const y = 32 + r * 64; for (const s of [1, -1]) kab(() => { for (let x = -16; x <= 272; x += 4) { const yy = y + s * 17 * Math.sin((x / 64) * Math.PI * 2); x === -16 ? g.moveTo(x, yy) : g.lineTo(x, yy); } }, 13); for (let x = 16; x < 256; x += 32) kab(() => g.arc(x, y, 4, 0, 7), 4, 250, 160, true); kab(() => { g.moveTo(-9, y + 32); g.lineTo(265, y + 32); }, 6, 215, 110); } });
  hucre('palmet', () => { for (let r = 0; r < 2; r++) for (let i = -1; i < 5; i++) { const x = 32 + i * 64, y = 118 + r * 128; for (const a of [-1.57, -2.25, -0.9, -2.9, -0.24]) yaprak(x, y, a, a === -1.57 ? 88 : 52, a === -1.57 ? 17 : 13); kab(() => { g.moveTo(x - 32, y + 4); g.quadraticCurveTo(x, y - 26, x + 32, y + 4); }, 7); } });
  const dalli = (W, T, saks) => { // vazodan çıkan ağaç / çiçek
    kab(() => { g.moveTo(W / 2, T - 100); g.bezierCurveTo(W / 2 - 34, T * 0.62, W / 2 + 34, T * 0.42, W / 2, 56); }, 15);
    const dal = (y, s, L) => { const x = W / 2 + 12 * Math.sin(y / 60); kab(() => { g.moveTo(x, y); g.bezierCurveTo(x + s * L * 0.5, y - 4, x + s * L, y - 34, x + s * L * 0.72, y - 76); }, 9, 225); for (const [k, a] of [[0.35, -0.5], [0.7, 0.3], [0.95, -1.2], [0.72, -2.0]]) yaprak(x + s * L * k, y - 12 - k * 40, s > 0 ? a : Math.PI - a, 34, 14); cicek(x + s * L * 0.7, y - 84, 23, 6); };
    if (saks === 'agac') { for (let k = 0; k < 6; k++) { dal(T - 130 - k * 58, 1, 84 - k * 7); dal(T - 158 - k * 58, -1, 84 - k * 7); } cicek(W / 2, 46, 28, 7); }
    else { for (let k = 0; k < 9; k++) for (const s of [1, -1]) { const y = T - 150 - k * 34, w = 92 * Math.sin(((k + 1.4) / 11) * Math.PI); kab(() => { g.moveTo(W / 2, y + 30); g.quadraticCurveTo(W / 2 + s * w * 0.5, y + 26, W / 2 + s * w, y - 10); }, 8, 215); yaprak(W / 2 + s * w * 0.35, y + 14, s > 0 ? -0.75 : Math.PI + 0.75, 52, 19); cicek(W / 2 + s * w, y - 12, 15 + 5 * Math.sin(k), 5); } for (const a of [-1.57, -2.1, -1.04, -2.6, -0.54]) yaprak(W / 2, 96, a, 66, 15); }
    kab(() => { g.moveTo(W / 2 - 16, T - 104); g.bezierCurveTo(W / 2 - 58, T - 84, W / 2 - 46, T - 42, W / 2 - 14, T - 36); g.lineTo(W / 2 - 30, T - 16); g.lineTo(W / 2 + 30, T - 16); g.lineTo(W / 2 + 14, T - 36); g.bezierCurveTo(W / 2 + 46, T - 42, W / 2 + 58, T - 84, W / 2 + 16, T - 104); g.closePath(); }, 12, 235, 130, true);
  };
  hucre('agac', (W, T) => dalli(W, T, 'agac')); hucre('vazo', (W, T) => dalli(W, T, 'vazo'));
  hucre('kartus', () => { for (const y of [70, 186]) { kab(() => { g.moveTo(20, y); g.lineTo(52, y - 34); g.lineTo(204, y - 34); g.lineTo(236, y); g.lineTo(204, y + 34); g.lineTo(52, y + 34); g.closePath(); }, 9); for (let k = 0; k < 3; k++) for (const s of [1, -1]) kab(() => { g.moveTo(56 + k * 48, y - s * 22); g.lineTo(80 + k * 48, y + s * 22); g.lineTo(104 + k * 48, y - s * 22); }, 7, 220); } for (const y of [12, 128, 244]) kab(() => { g.moveTo(-9, y); g.lineTo(265, y); }, 9, 215, 110); });
  hucre('madalyon', () => { for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; yaprak(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 96, a + 1.2, 34, 12); } kab(() => g.ellipse(128, 128, 78, 100, 0, 0, 7), 10); kab(() => g.ellipse(128, 128, 54, 74, 0, 0, 7), 6, 205); cicek(128, 128, 44, 8); for (const y of [84, 172]) cicek(128, y, 18, 5); });
  hucre('alinlik', () => { cicek(128, 150, 36, 8); for (const s of [1, -1]) { kab(() => { g.moveTo(128, 190); g.bezierCurveTo(128 + s * 60, 196, 128 + s * 96, 170, 128 + s * 84, 130); g.bezierCurveTo(128 + s * 78, 104, 128 + s * 46, 108, 128 + s * 52, 134); }, 10); kab(() => { g.moveTo(128 + s * 84, 140); g.bezierCurveTo(128 + s * 70, 80, 128 + s * 20, 84, 128, 46); }, 9); for (const [x, y, a] of [[56, 196, 0.3], [96, 176, -0.4], [94, 120, -1.2], [50, 88, -1.9], [26, 70, -1.2]]) yaprak(128 + s * x, y, s > 0 ? a : Math.PI - a, 36, 14); } yaprak(128, 60, -1.57, 46, 15); });
  hucre('yildiz', () => { for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) { const x = 64 + i * 128, y = 64 + j * 128; const yl = (r, k) => () => { for (let q = 0; q <= 16; q++) { const a = (q * Math.PI) / 8, rr = q % 2 ? r * k : r; q ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + rr, y); } }; kab(yl(62, 0.66), 9); kab(yl(30, 0.62), 6, 220); kab(() => { g.moveTo(x + 62, y); g.lineTo(x + 64, y + 64); g.moveTo(x, y + 62); g.lineTo(x + 64, y + 64); }, 6, 200); } });
  hucre('lale', () => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 64 + i * 128, y = 64 + j * 128; for (const a of [-1.57, -2.2, -0.94]) yaprak(x, y + 34, a, 78, 20); yaprak(x, y + 52, 0.4, 40, 11); yaprak(x, y + 52, 2.74, 40, 11); kab(() => { g.moveTo(x, y + 30); g.lineTo(x, y + 64); }, 8); } });
  hucre('aslan', () => { // portal şeritlerinin dibindeki aslan (sade siluet)
    kab(() => { g.moveTo(52, 150); g.bezierCurveTo(60, 110, 110, 116, 168, 116); g.bezierCurveTo(206, 118, 210, 150, 196, 170); g.lineTo(80, 172); g.closePath(); }, 16, 240, 130, true); kab(() => g.arc(196, 104, 27, 0, 7), 14, 250, 140, true); for (const [x, y] of [[74, 226], [104, 224], [170, 226], [198, 222]]) kab(() => { g.moveTo(x, 164); g.lineTo(x - 4, y); g.lineTo(x + 12, y); }, 13); kab(() => { g.moveTo(54, 148); g.bezierCurveTo(10, 120, 26, 70, 58, 62); }, 10); for (let k = 0; k < 9; k++) yaprak(186 + 10 * Math.cos(k), 104, 1.6 + k * 0.35, 34, 8, 225);
  });
  hucre('duz', () => { g.fillStyle = 'rgb(150,0,0)'; g.fillRect(0, 0, 256, 256); });
  hucre('petek', () => { for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = 32 + i * 64 + (j % 2 ? 32 : 0), y = 32 + j * 56; kab(() => { g.moveTo(x - 30, y - 16); g.lineTo(x, y - 34); g.lineTo(x + 30, y - 16); g.lineTo(x + 30, y + 14); g.lineTo(x, y + 34); g.lineTo(x - 30, y + 14); g.closePath(); }, 9); } });
  void R; return hc;
}
export function oymaAtlas(N = 1024) {
  if (_atlas) return _atlas; if (typeof document === 'undefined') return (_atlas = { map: null, normalMap: null, y: () => 0 });
  const hc = atlasCiz(N), W = N, d = hc.getContext('2d').getImageData(0, 0, W, W).data, H = new Float32Array(W * W); for (let i = 0; i < W * W; i++) H[i] = d[i * 4] / 255;
  const cv = tuval(W), cg = cv.getContext('2d'), im = cg.createImageData(W, W), R = rastgele(5), nc = tuval(W), b = Float32Array.from(H); for (let k = 0; k < 3; k++) bulaniklastir(b, W, W);
  for (let i = 0; i < W * W; i++) { const cuk = Math.max(0, b[i] - H[i]) * 1.6, f = Math.max(0.2, 0.5 + 0.5 * Math.min(1, H[i] * 1.25) - cuk + (R() - 0.5) * 0.07); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = f * 235; im.data[i * 4 + 3] = 255; }
  cg.putImageData(im, 0, 0); normalCiz(hc, nc, W / 190, 1);
  const t = (c, renk) => { const x = new THREE.CanvasTexture(c); x.anisotropy = 4; if (renk) x.colorSpace = THREE.SRGBColorSpace; return x; };
  const y = (u, v) => { const i = Math.min(W - 1, Math.max(0, Math.floor(u * W))), j = Math.min(W - 1, Math.max(0, Math.floor((1 - v) * W))); return b[j * W + i]; };
  return (_atlas = { map: t(cv, true), normalMap: t(nc, false), y });
}
// Kabartma levha: yüzde (u0..u1, v0..v1), atlas hücresi; tekrar [x, y]; der > 0 ise yüzey gerçekten kabarır (nu × nv ızgara)
export function kabartma(ag, F, u0, u1, v0, v1, ad, renk, { d = 0.03, der = 0, nu = 1, nv = 1, tekrar = [1, 1], ters = false, dondur = false } = {}) {
  const [a0, b0, a1, b1] = oymaUV(ad), A = der ? oymaAtlas() : null;
  for (let ty = 0; ty < tekrar[1]; ty++) for (let tx = 0; tx < tekrar[0]; tx++) {
    const uu = (p) => u0 + ((u1 - u0) * (tx + p)) / tekrar[0], vv = (q) => v0 + ((v1 - v0) * (ty + q)) / tekrar[1];
    const uv = (p, q) => { if (ters) p = 1 - p; const [s, t] = dondur ? [q, 1 - p] : [p, q]; return [a0 + (a1 - a0) * s, b0 + (b1 - b0) * t]; };
    const nk = (p, q) => { const t = uv(p, q); return F.P(uu(p), vv(q), d + (A ? Math.max(0, A.y(t[0], t[1]) - 0.22) * der * (p > 0.001 && p < 0.999 && q > 0.001 && q < 0.999 ? 1 : 0) : 0)); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = i / nu, P1 = (i + 1) / nu, q = j / nv, Q1 = (j + 1) / nv; ag.dortgen(nk(p, q), nk(P1, q), nk(P1, Q1), nk(p, Q1), renk, [uv(p, q), uv(P1, q), uv(P1, Q1), uv(p, Q1)]); }
  }
}
// Çizgi boyunca kabartma şerit (kemer kuşağı): iç kenar "ic", dış kenar "dis" (eşit sayıda nokta)
export function kabartmaSerit(ag, F, ic, dis, ad, renk, { d = 0.04, boy = 0.5 } = {}) {
  const [a0, b0, a1, b1] = oymaUV(ad); let s = 0;
  for (let i = 1; i < ic.length; i++) {
    const L = Math.hypot((ic[i][0] + dis[i][0] - ic[i - 1][0] - dis[i - 1][0]) / 2, (ic[i][1] + dis[i][1] - ic[i - 1][1] - dis[i - 1][1]) / 2); let t0 = (s / boy) % 1, t1 = t0 + L / boy; s += L; if (t1 > 1.001) { t0 = 0; t1 = Math.min(1, L / boy); }
    const V = (t) => b0 + (b1 - b0) * t; ag.dortgen(F.P(ic[i - 1][0], ic[i - 1][1], d), F.P(dis[i - 1][0], dis[i - 1][1], d), F.P(dis[i][0], dis[i][1], d), F.P(ic[i][0], ic[i][1], d), renk, [[a0, V(t0)], [a1, V(t0)], [a1, V(t1)], [a0, V(t1)]]);
  }
}

// ================= Taş malzemesi =================
// Ortak uniform'lar: gece projektörü, gündüz dolgu ışığı (gölgedeki taş yerden yansıyan ışıkla sıcak kalsın), projektör tabanı
export const TAS_U = { isik: { value: 0 }, dolgu: { value: 0.16 }, taban: { value: 1932 } };
// kaplama tekrarını kıran örnekleme: aynı doku iki kayıklıkla okunur, geçiş yavaş gürültüyle seçilir (sıralar yatayda bozulmaz)
export const TEKRAR_KIR = `#ifdef USE_MAP
  { float tn = smoothstep(0.44, 0.56, dkN(vMapUv * vec2(0.83, 1.31) + 4.7));
    vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(map, vMapUv + vec2(0.383, 0.5)), tn); diffuseColor *= sampledDiffuseColor; }
#endif`;
const N1 = (v) => (Number.isInteger(v) ? v + '.0' : v.toFixed(4));
// m: malzeme('bina', { vertexColors, map, normalMap }); ort: dokunun ortalama parlaklığı (doğrusal)
// aPat ≥ −5: yaşlanmış kesme taş (köşe rengi çarpan; aPat kızıla (+) ya da onarılmış kreme (−) iter); aPat < −5: köşe rengi = yüzeyin rengi
export function tasMalzeme(m, { ort = 0.3, moloz = false, ad = 'tas' } = {}) {
  if (!m?.onBeforeCompile) return m; const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    eski.call(m, s, r); if (!s.fragmentShader.includes('varying vec3 vDk;')) return;
    Object.assign(s.uniforms, { uTasIsik: TAS_U.isik, uTasDolgu: TAS_U.dolgu, uTasTaban: TAS_U.taban });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPat; varying float vPat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = aPat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPat; uniform float uTasIsik, uTasDolgu, uTasTaban;').replace('#include <map_fragment>', TEKRAR_KIR)
      .replace('float dkT = 1.0;', `{
        vec3 tk = max(vColor.rgb, vec3(1e-3)), tx = diffuseColor.rgb / tk; float lum = dot(tx, vec3(0.3, 0.55, 0.15)) / ${N1(ort)};
        vec2 wp = vec2(dot(vDk.xz, vec2(${N1((EKSEN.zx + EKSEN.xx) / 1)}, ${N1((EKSEN.zz + EKSEN.xz) / 1)})), vDk.y);
        if (vPat > -5.0) {
          lum = mix(lum, 1.0, 0.6 * smoothstep(50.0, 240.0, distance(cameraPosition, vDk)));
          float n = dkF(wp / vec2(14.0, 7.0) + 11.3), ince = dkN(wp * 1.7) * 0.05 + dkN(wp * 0.55 + 3.0) * 0.11;
          float kz = smoothstep(0.47, 0.66, n + ince - 0.045 + vPat * 0.3); kz = mix(kz, kz * dkN(wp * 0.9 + 6.0) * 1.4, 0.35) * 0.9;
          vec3 krem = mix(vec3(0.62, 0.415, 0.235), vec3(0.55, 0.355, 0.200), dkN(wp * 0.31 + 8.0)), kizil = mix(vec3(0.48, 0.235, 0.135), vec3(0.40, 0.165, 0.092), dkN(wp * 0.42 + 1.0));
          ${moloz ? 'krem = mix(vec3(0.34, 0.235, 0.165), vec3(0.26, 0.17, 0.125), dkN(wp * 0.6)); kizil = mix(vec3(0.27, 0.145, 0.10), vec3(0.17, 0.115, 0.09), dkN(wp * 0.23 + 5.0));' : ''}
          vec3 c = mix(krem, kizil, kz);
          c *= mix(0.86, 1.13, dkN(wp * vec2(1.25, 2.174) + 0.4)); // taş taş ton
          c *= 1.0 - 0.26 * smoothstep(0.6, 0.88, dkN(vec2(wp.x * 1.7, wp.y * 0.2))) * (0.4 + 0.6 * dkN(wp * 0.13)); // akıntı izi
          c = mix(c, vec3(0.60, 0.49, 0.38), 0.45 * smoothstep(0.6, 0.72, dkF(wp * 0.8 + 4.0)) * (1.0 - 0.6 * kz)); // tuz lekesi
          diffuseColor.rgb = c * pow(max(lum, 0.0), 1.2) * tk;
        } else {
          diffuseColor.rgb = tk * mix(1.0, lum, 0.85) * mix(0.9, 1.1, dkN(wp * 0.9));
          if (vPat < -6.5) { // kubbe ve külah taşı: sıra sıra blok, taş taş ton, gri-pembe liken
            vec2 b = vMapUv * vec2(3.2, 5.0); b.x += 0.5 * mod(floor(b.y), 2.0); float h = dkH(floor(b)); vec2 e = abs(fract(b) - 0.5);
            diffuseColor.rgb = tk * mix(0.66, 1.42, h * h) * mix(1.0, lum, 0.5) * (1.0 - 0.45 * smoothstep(0.445, 0.49, max(e.x * 0.98, e.y)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.27, 0.235) * (0.7 + 0.5 * h), 0.42 * smoothstep(0.5, 0.74, dkF(vDk.xz * 1.5 + vDk.y * 1.1)));
          }
        }
      }
      float dkT = 1.0;`)
      // projektör yalnız sarayı aydınlatır; kalede ve Seyir Kafe'nin altında kısık, istinat duvarlarında çok az
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 pjD = vDk.xz - vec2(${N1(MRK[0])}, ${N1(MRK[1])}), pjY = abs(vec2(dot(pjD, vec2(${N1(EKSEN.xx)}, ${N1(EKSEN.xz)})), dot(pjD, vec2(${N1(EKSEN.zx)}, ${N1(EKSEN.zz)})) + 12.0)) - vec2(42.0, 84.0);
        float pjM = max(1.0 - smoothstep(0.0, 26.0, length(max(pjY, 0.0))), max(0.4 * smoothstep(262.0, 276.0, vDk.x) * (1.0 - smoothstep(-40.0, -20.0, vDk.z)), 0.42 * (1.0 - smoothstep(15.0, 24.0, distance(vDk.xz, vec2(${N1(KAFE_O[0])}, ${N1(KAFE_O[1])}))))));
        totalEmissiveRadiance += diffuseColor.rgb * (uTasDolgu * vec3(1.0, 0.95, 0.88) + uTasIsik * max(pjM, 0.06) * vec3(1.0, 0.72, 0.44) * (0.10 + 1.5 * pow(1.0 - clamp((vDk.y - uTasTaban) / 30.0, 0.0, 1.0), 2.0)));`);
  };
  m.customProgramCacheKey = () => (eskiK ? eskiK.call(m) : '') + '|tas7' + ad + ort + (moloz ? 'm' : '');
  return m;
}
// Fotoğraf dokulu malzeme takımı. Dokular sonradan gelir; o zamana dek 1 px'lik ortalama renk (gölgelendirici bir kez derlenir)
let _takim = null;
export function tasTakimi(malzeme, { mobil = false } = {}) {
  if (_takim) return _takim; const tar = typeof document !== 'undefined';
  const px = (r, g, b, renk) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
  const yap = (ad, rgb, ort, ns, ek = {}) => {
    const m = tasMalzeme(malzeme('bina', { vertexColors: true, map: px(...rgb, true), ...(mobil ? {} : { normalMap: px(128, 128, 255, false), normalScale: new THREE.Vector2(ns, ns) }) }), { ort, ad, ...ek }); m.roughness = ek.puruz ?? 0.9;
    if (tar) { doku(ad + '_renk').then((t) => { if (t) m.map = t; }); if (!mobil) doku(ad + '_normal', { renk: false }).then((t) => { if (t) m.normalMap = t; }); }
    return m;
  };
  const A = oymaAtlas(mobil ? 512 : 1024);
  const oyma = tasMalzeme(malzeme('bina', { vertexColors: true, map: A.map, ...(mobil ? {} : { normalMap: A.normalMap, normalScale: new THREE.Vector2(1.25, 1.25) }) }), { ort: 0.5, ad: 'oyma' }); oyma.roughness = 0.9;
  return (_takim = {
    tas: yap('saray_kesme', [163, 144, 115], 0.285, 0.9), moloz: yap('saray_moloz', [143, 116, 87], 0.185, 1.0, { moloz: true }), sur: yap('saray_sur', [131, 115, 96], 0.175, 1.1, { moloz: true }),
    parke: yap('saray_parke', [105, 95, 85], 0.118, 1.0), oyma, kaya: yap('saray_kaya', [127, 101, 78], 0.14, 1.2),
  });
}

// Kodla kesme taş duvar dokusu (saray ve kale/cami duvarları için; Node'da null)
let _kesmeTasTex = null;
export function kesmeTasDokusu() {
  if (typeof document === 'undefined') return null;
  if (_kesmeTasTex) return _kesmeTasTex;
  const W = 256, H = 256;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#e6d8c2'; // sıcak bal/aşı rengi kesme taş (gölgede de sıcak kalsın)
  g.fillRect(0, 0, W, H);
  const satir = 8, sutun = 4, sH = H / satir, sW = W / sutun;
  let tohum = 1337;
  const rnd = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
  for (let r = 0; r < satir; r++) {
    const kay = (r % 2) * (sW * 0.5);
    for (let c = -1; c <= sutun; c++) {
      const bx = c * sW + kay, by = r * sH;
      const ton = Math.round(222 + (rnd() - 0.5) * 22);
      const sic = Math.round((rnd() - 0.5) * 12), tur = rnd();
      let rr = ton + 10 + sic, gg = ton - 2, bb = ton - 20 - sic;            // bal rengi
      if (tur < 0.05) { rr += 4; gg -= 5; bb -= 4; }                        // hafif pembemsi taş (seyrek)
      else if (tur > 0.95) { rr -= 14; gg -= 14; bb -= 12; }                // yıpranmış koyu taş (seyrek)
      g.fillStyle = `rgb(${Math.min(255, rr)},${Math.min(255, gg)},${Math.max(0, bb)})`;
      g.fillRect(bx + 1.5, by + 1.5, sW - 3, sH - 3);
      for (let t = 0; t < 26; t++) { // taş tanesi benekleri
        g.fillStyle = rnd() < 0.5 ? 'rgba(90,70,50,0.10)' : 'rgba(255,248,235,0.10)';
        g.fillRect(bx + 2 + rnd() * (sW - 5), by + 2 + rnd() * (sH - 5), 1 + rnd() * 2, 1 + rnd() * 1.5);
      }
      // Hafif üst ışık ve alt gölge kenarı (kabartma hissi)
      g.fillStyle = 'rgba(255,252,244,0.22)';
      g.fillRect(bx + 2, by + 2, sW - 4, 2);
      g.fillStyle = 'rgba(70,56,42,0.18)';
      g.fillRect(bx + 2, by + sH - 4, sW - 4, 2);
    }
  }
  // Harç derz çizgileri
  g.strokeStyle = 'rgba(82,68,54,0.34)';
  g.lineWidth = 2;
  for (let r = 0; r <= satir; r++) {
    g.beginPath(); g.moveTo(0, r * sH); g.lineTo(W, r * sH); g.stroke();
  }
  for (let r = 0; r < satir; r++) {
    const kay = (r % 2) * (sW * 0.5);
    for (let c = 0; c <= sutun; c++) {
      const x = (c * sW + kay) % W;
      g.beginPath(); g.moveTo(x, r * sH); g.lineTo(x, (r + 1) * sH); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _kesmeTasTex = tex;
  return tex;
}

