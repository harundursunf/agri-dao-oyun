// Köy kamyonu: orta boy, burunsuz (motor kabinin altında), tek kabinli, arkada çift tekerli yük kamyonu. Gerçek bir marka ya da model değildir.
// Kabin kabuğu tek kapalı yüzeydir (plan eğrisi × yükseklik); camlar, far yuvası, ızgara, çamurluk kemeri ve basamak bu yüzeyden tam sınırında kesilir.
// Kasanın iç ölçüsü arac-kamyon-yuk.js'teki KAMYON_KASA'dan gelir: hiçbir kasa parçası yükün içine girmez.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; teker altı y=0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur, MALZ } from './arac-ic.js';
import { egri, M, K, Yigin, izgaraNormal, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla, plakaYedekMalzeme } from './arac-ortak.js';
import { yuzeyOr } from './arac-kokpit.js';
import { icMekanKur, icYiginHazirla, yanAynaKur, arkaSiraKur, aynaZ } from './arac-ic-kur.js';
import { KAMYON_KASA, KAMYON_HALAT, kamyonYukKur } from './arac-kamyon-yuk.js';

export const KAMYON_SURUS = { maxHiz: 25, ivme: 5.4, fren: 11.5, donus: 1.05, agirlik: 7500, yerdenYukseklik: 0.26, tekerYaricap: 0.42, aks: 3.9, burun: 3.35, yariEn: 1.15, oz: { tutunmaG: 0.66, vitesGecis: 0.42 }, renk: '#4f93b4' };

const R_TEKER = 0.42, ON_AKS = 1.95, ARKA_AKS = -1.95, IZ_ON = 0.865, IZ_DIS = 0.955, IZ_IC = 0.715, TEKER_EN = 0.21;
const GOZ = [0.50, 2.00, 1.98], Y_TABAN = 1.00;
// Kabin profili: yarı en ve ön yüz (yüksekliğe göre), arka duvar; tavan kenarının yuvarlağı
const PW = egri([[0.50, 0.988], [0.80, 1.012], [1.10, 1.024], [1.205, 1.027], [1.222, 1.019], [1.250, 1.019], [1.267, 1.026], [1.34, 1.026], [1.46, 1.014], [1.90, 0.986], [2.30, 0.954], [2.36, 0.947]]);
const PZ = egri([[0.50, 2.920], [0.80, 2.948], [1.10, 2.965], [1.34, 2.962], [1.46, 2.940], [1.80, 2.868], [2.10, 2.798], [2.36, 2.732]]);
const ZR = 1.20, YK = 2.36, RY = 0.135, KASA = KAMYON_KASA;
const KREM = '#e4decd', SASI = '#25272a', DEMIR = '#1b1c1e', AHSAP = ['#a87f4e', '#9c7444', '#b28a59', '#936b3f', '#a57a48'];
const rast = (n) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t, birim = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };

// ================= yüzey ve kesme =================
// Plan eğrisinin sol yarısı: ön orta → ön köşe → yan → arka köşe → arka orta. Dönen: [x, z, nx, nz]
function planEgri(W, Zf, Zr, rF, rR, [a, b, c, d, e], bow = 0.042) {
  const L = [], xk = W - rF, zk = Zf - bow, eg = 2.2 * bow / xk, q = 0.5523, P = [[xk, zk], [lerp(xk, W, q), lerp(zk, zk - eg * rF, q)], [W, lerp(zk - rF, zk - eg * rF, q)], [W, zk - rF]];
  for (let i = 0; i < a; i++) { const t = i / a, s = 2.2 * bow * Math.pow(t, 1.2) / xk, l = Math.hypot(s, 1); L.push([xk * t, Zf - bow * Math.pow(t, 2.2), s / l, 1 / l]); }
  for (let i = 0; i < b; i++) { const t = i / b, u = 1 - t, B = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], D = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t], k = (w, j) => w.reduce((s, v, i2) => s + v * P[i2][j], 0), tx = k(D, 0), tz = k(D, 1), l = Math.hypot(tx, tz); L.push([k(B, 0), k(B, 1), -tz / l, tx / l]); }
  for (let i = 0; i < c; i++) L.push([W, lerp(zk - rF, Zr + rR, i / c), 1, 0]);
  for (let i = 0; i < d; i++) { const f = i / d * Math.PI / 2; L.push([W - rR + rR * Math.cos(f), Zr + rR - rR * Math.sin(f), Math.cos(f), -Math.sin(f)]); }
  for (let i = 0; i <= e; i++) L.push([(W - rR) * (1 - i / e), Zr, 0, -1]);
  return L;
}
function kabinPlan(y, sayi) {
  const Y = Math.min(y, YK), s = Math.min(1, Math.max(0, (y - YK) / RY)), k = 1 - Math.sqrt(1 - s * s); // tavan kenarı: çeyrek elips
  return planEgri(PW(Y) - 0.17 * k, PZ(Y) - 0.21 * k, ZR + 0.08 * k, 0.25 - 0.11 * k, 0.07 - 0.015 * k, sayi);
}
// Dışbükey delik: eks 'z' → (x, y), 'x' → (z, y); yon: yüzeyin baktığı taraf
function delik(eks, yon, nok) {
  let al = 0; for (let i = 0; i < nok.length; i++) { const p = nok[i], q = nok[(i + 1) % nok.length]; al += p[0] * q[1] - q[0] * p[1]; }
  if (al < 0) nok = nok.slice().reverse();
  const duz = nok.map((p, i) => { const q = nok[(i + 1) % nok.length], dx = q[0] - p[0], dyy = q[1] - p[1], l = Math.hypot(dx, dyy) || 1; return [dyy / l, -dx / l, (dyy * p[0] - dx * p[1]) / l]; });
  return { eks: eks === 'z' ? 0 : 2, nk: eks === 'z' ? 5 : 3, yon, duz, nok };
}
function koseYuvarla(nok, r, n) { // çokgenin köşelerini yuvarla; r sayı ya da köşe başına dizi
  const L = [];
  nok.forEach((p, i) => { const a = nok[(i + nok.length - 1) % nok.length], b = nok[(i + 1) % nok.length], q = Array.isArray(r) ? r[i] : r; if (!q || !n) { L.push(p); return; }
    const u = (c) => { const l = Math.hypot(c[0] - p[0], c[1] - p[1]); return [p[0] + (c[0] - p[0]) * q / l, p[1] + (c[1] - p[1]) * q / l]; }, A = u(a), B = u(b);
    for (let k = 0; k <= n; k++) { const t = k / n, w = [(1 - t) ** 2, 2 * t * (1 - t), t * t]; L.push([0, 1].map((e) => w[0] * A[e] + w[1] * p[e] + w[2] * B[e])); } });
  return L;
}
const kareNok = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
const bolBir = (P, f) => { // çokgeni düzlemle ikiye ayır
  const ic = [], dis = [], v = P.map(f);
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = v[i], b = v[j]; if (a <= 1e-9) ic.push(P[i]); if (a >= -1e-9) dis.push(P[i]); if (a < -1e-9 && b > 1e-9 || a > 1e-9 && b < -1e-9) { const t = a / (a - b), X = P[i].map((q, k) => q + (P[j][k] - q) * t); ic.push(X); dis.push(X); } }
  return [ic, dis];
};
const alan = (P) => { let s = 0; for (let i = 1; i < P.length - 1; i++) { const a = P[0], b = P[i], c = P[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); } return s; };
function kes(parca, d) { // delik dışı parçalar + delik içi parçalar
  const dis = [], ic = [];
  for (const P of parca) {
    if (P[0][d.nk] * d.yon < 0.22 && P[1][d.nk] * d.yon < 0.22 && P[2][d.nk] * d.yon < 0.22 || d.duz.some((e) => P.every((q) => e[0] * q[d.eks] + e[1] * q[1] - e[2] > -1e-7))) { dis.push(P); continue; }
    let kalan = P; const ek = [];
    for (const e of d.duz) { const [a, b] = bolBir(kalan, (q) => e[0] * q[d.eks] + e[1] * q[1] - e[2]); if (b.length > 2 && alan(b) > 1e-9) ek.push(b); kalan = a; if (kalan.length < 3) break; }
    if (kalan.length > 2 && alan(kalan) > 1e-9) { ic.push(kalan); dis.push(...ek); } else dis.push(P);
  }
  return { dis, ic };
}
const kenarlar = (ic, d) => { // deliğin sınırındaki kenarlar: [A, B, düzlem]
  const L = []; for (const P of ic) for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < 1e-5) continue; const e = d.duz.find((q) => Math.abs(q[0] * A[d.eks] + q[1] * A[1] - q[2]) < 2e-6 && Math.abs(q[0] * B[d.eks] + q[1] * B[1] - q[2]) < 2e-6); if (e) L.push([A, B, e]); }
  return L;
};

// ================= küçük biçim yardımcıları =================
function yuz(Y, a, b, c, d, n) { // yüzü n yönüne bakan dörtgen
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
  if ((uy * vz - uz * vy + vy * wz - vz * wy) * n[0] + (uz * vx - ux * vz + vz * wx - vx * wz) * n[1] + (ux * vy - uy * vx + vx * wy - vy * wx) * n[2] >= 0) Y.dortgen(a, b, c, d, n); else Y.dortgen(a, d, c, b, n);
}
// Kenarı kırık kutu (44 üçgen); Y.ince değilse düz kutu. mat: isteğe bağlı dönüşüm
function pk(Y, x0, x1, y0, y1, z0, z1, k = 0.006, mat = null) {
  const lo = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], v = new THREE.Vector3(), nm = mat ? new THREE.Matrix3().getNormalMatrix(mat) : null;
  k = Math.min(k, ...[0, 1, 2].map((e) => (hi[e] - lo[e]) * 0.42)); if (k <= 0) return;
  const D = (p) => (mat ? v.fromArray(p).applyMatrix4(mat).toArray() : p), Nn = (n) => { n = birim(n); return mat ? v.fromArray(n).applyMatrix3(nm).normalize().toArray() : n; }, uc = (e, s, g) => (s > 0 ? hi[e] - g : lo[e] + g);
  const inc = Y.ince ? k : 0;
  for (let e = 0; e < 3; e++) for (const s of [1, -1]) { const f = (e + 1) % 3, g = (e + 2) % 3, q = (a, b) => { const p = [0, 0, 0]; p[e] = uc(e, s, 0); p[f] = uc(f, a, inc); p[g] = uc(g, b, inc); return D(p); }, n = [0, 0, 0]; n[e] = s; yuz(Y, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), Nn(n)); }
  if (!inc) return;
  for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, g = (e + 2) % 3; for (const a of [1, -1]) for (const b of [1, -1]) { const q = (t, kim) => { const p = [0, 0, 0]; p[e] = uc(e, t, k); p[f] = uc(f, a, kim ? k : 0); p[g] = uc(g, b, kim ? 0 : k); return D(p); }, n = [0, 0, 0]; n[f] = a; n[g] = b; yuz(Y, q(-1, 0), q(1, 0), q(1, 1), q(-1, 1), Nn(n)); } }
  for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) { const A = D([uc(0, a, 0), uc(1, b, k), uc(2, c, k)]), B = D([uc(0, a, k), uc(1, b, 0), uc(2, c, k)]), E = D([uc(0, a, k), uc(1, b, k), uc(2, c, 0)]), n = Nn([a, b, c]); if (a * b * c > 0) Y.ucgen(A, B, E, n); else Y.ucgen(A, E, B, n); }
}
// Yol boyunca süpürülen kesit. R: [{p, n}], kesit: [[yana, normale], …] (yana + : merkez tarafı); kapali: yol kapalı
function supur(Y, R, kesit, kapali = false, merkez = null) {
  const n = R.length, S = R.map((r, i) => { const a = R[kapali ? (i + n - 1) % n : Math.max(0, i - 1)].p, b = R[kapali ? (i + 1) % n : Math.min(n - 1, i + 1)].p, t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return birim([r.n[1] * t[2] - r.n[2] * t[1], r.n[2] * t[0] - r.n[0] * t[2], r.n[0] * t[1] - r.n[1] * t[0]]); });
  if (merkez) { let s = 0; R.forEach((r, i) => { s += (merkez[0] - r.p[0]) * S[i][0] + (merkez[1] - r.p[1]) * S[i][1] + (merkez[2] - r.p[2]) * S[i][2]; }); if (s < 0) S.forEach((v) => { v[0] = -v[0]; v[1] = -v[1]; v[2] = -v[2]; }); }
  const kn = kesit.map((_, j) => { const a = kesit[Math.max(0, j - 1)], b = kesit[Math.min(kesit.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let e = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (kesit[kesit.length - 1][0] < kesit[0][0]) e = [-e[0], -e[1]]; return e; });
  const P = (i, j) => { const r = R[i], s = S[i], [a, b] = kesit[j]; return [0, 1, 2].map((k) => r.p[k] + s[k] * a + r.n[k] * b); }, N = (i, j) => { const r = R[i], s = S[i], [a, b] = kn[j]; return birim([0, 1, 2].map((k) => s[k] * a + r.n[k] * b)); };
  for (let i = 0; i < (kapali ? n : n - 1); i++) { const i2 = (i + 1) % n; for (let j = 0; j < kesit.length - 1; j++) {
    const a = P(i, j), b = P(i2, j), c = P(i2, j + 1), d = P(i, j + 1), na = N(i, j), nb = N(i2, j), nc = N(i2, j + 1), nd = N(i, j + 1), m = birim([0, 1, 2].map((k) => (b[k] - a[k]))), q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], g = [m[1] * q[2] - m[2] * q[1], m[2] * q[0] - m[0] * q[2], m[0] * q[1] - m[1] * q[0]], on = g[0] * (na[0] + nc[0]) + g[1] * (na[1] + nc[1]) + g[2] * (na[2] + nc[2]);
    if (on > 0) { Y.ucgen(a, b, c, na, nb, nc); Y.ucgen(a, c, d, na, nc, nd); } else { Y.ucgen(a, c, b, na, nc, nb); Y.ucgen(a, d, c, na, nd, nc); }
  } }
}
// Bükülen boru (Catmull–Rom); uçları kapalı
function kivrik(Y, nok, r, n, seg, gergin = 0.4) {
  const e = new THREE.CatmullRomCurve3(nok.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', gergin);
  Y.geo(new THREE.TubeGeometry(e, n, r, seg, false));
  for (const [u, s] of [[0, -1], [1, 1]]) { const p = e.getPointAt(u), t = e.getTangentAt(u).multiplyScalar(s); Y.geo(new THREE.CircleGeometry(r, seg), new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t), new THREE.Vector3(1, 1, 1))); }
}
// x ekseninde torna: gruplar [[x, r], …]; her grubun kendi yumuşak normali vardır (gruplar arası keskin kenar)
function torna(Y, gruplar, seg, mat = null) {
  const v = new THREE.Vector3(), nm = mat ? new THREE.Matrix3().getNormalMatrix(mat) : null, D = (p) => (mat ? v.fromArray(p).applyMatrix4(mat).toArray() : p), Q = (n) => (mat ? v.fromArray(n).applyMatrix3(nm).normalize().toArray() : n);
  for (const g of gruplar) {
    const n = g.map((_, i) => { const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // ilerleme yönünün solu: x artarken r dışa bakar
    for (let i = 0; i < g.length - 1; i++) for (let k = 0; k < seg; k++) {
      const f0 = k / seg * Math.PI * 2, f1 = (k + 1) / seg * Math.PI * 2, P = (q, f) => D([q[0], Math.cos(f) * q[1], Math.sin(f) * q[1]]), N = (q, f) => Q([q[0], Math.cos(f) * q[1], Math.sin(f) * q[1]]);
      const a = P(g[i], f0), b = P(g[i + 1], f0), c = P(g[i + 1], f1), d = P(g[i], f1), na = N(n[i], f0), nb = N(n[i + 1], f0), nc = N(n[i + 1], f1), nd = N(n[i], f1);
      if (g[i + 1][1] > 1e-5) Y.ucgen(a, c, b, na, nc, nb); if (g[i][1] > 1e-5) Y.ucgen(a, d, c, na, nd, nc);
    }
  }
}

// ================= tekerlek =================
// Tek biçim, iki yüz: +X bombeli yüz (önde dışarı bakar), −X çanak (arkada dışarı bakan ikinci teker); bijonlar iki yanda
function tekerYigini(L) {
  const y = new Yigin(), seg = [12, 20, 30][L], h = TEKER_EN / 2, R = R_TEKER, J = 0.222;
  y.ayar('#17181a', M.LASTIK);
  if (L === 2) {
    const o = 0.011, sirt = [[-0.088, R - 0.006]]; for (const x of [-0.056, -0.019, 0.019, 0.056]) sirt.push([x - 0.0065, R - 0.001], [x, R - o], [x + 0.0065, R - 0.001]); sirt.push([0.088, R - 0.006]);
    torna(y, [[[-h * 0.80, J], [-h * 0.97, J + 0.030], [-h, J + 0.085], [-0.097, R - 0.026], [-0.088, R - 0.006]], ...sirt.slice(1).map((p, i) => [sirt[i], p]), [[0.088, R - 0.006], [0.097, R - 0.026], [h, J + 0.085], [h * 0.97, J + 0.030], [h * 0.80, J]]], seg);
    y.ayar('#0b0c0d', M.LASTIK); for (let i = 0; i < 32; i++) for (const s of [1, -1]) { const f = (i + (s > 0 ? 0 : 0.5)) / 32 * Math.PI * 2, c = Math.cos(f), q = Math.sin(f), g = 0.0045, P = (x, r, e) => [s * x, c * r - q * e, q * r + c * e], n = birim([s * 0.5, c, q]); yuz(y, P(0.064, R - 0.0002, -g), P(0.0885, R - 0.0050, -g), P(0.0885, R - 0.0050, g), P(0.064, R - 0.0002, g), n); yuz(y, P(0.0885, R - 0.0050, -g), P(0.0985, R - 0.030, -g), P(0.0985, R - 0.030, g), P(0.0885, R - 0.0050, g), n); } // omuz yivleri
    y.ayar('#303236', M.LASTIK); torna(y, [[[h + 0.0012, J + 0.078], [h + 0.0012, J + 0.072]], [[-h - 0.0012, J + 0.072], [-h - 0.0012, J + 0.078]]], seg);
  } else torna(y, [[[-h * 0.80, J], [-h, J + 0.08], [-h * 0.95, R - 0.030]], [[-h * 0.95, R - 0.030], [-h * 0.8, R]], [[-h * 0.8, R], [h * 0.8, R]], [[h * 0.8, R], [h * 0.95, R - 0.030]], [[h * 0.95, R - 0.030], [h, J + 0.08], [h * 0.80, J]]], seg);
  // jant: bant, dudaklar ve disk
  const JR = KREM, jm = [0.42, 0.05]; y.ayar(JR, jm);
  const on = [[0.082, J - 0.012], [0.040, J - 0.020], [0.052, 0.190], [0.082, 0.168], [0.108, 0.150], [0.118, 0.136], [0.118, 0.060]];
  if (L === 2) torna(y, [[[0.080, J + 0.002], [0.091, J + 0.005], [0.092, J - 0.004], [0.082, J - 0.012]], on, [[-0.082, J - 0.012], [-0.092, J - 0.004], [-0.091, J + 0.005], [-0.080, J + 0.002]], [[0.108, 0.060], [0.108, 0.136], [0.072, 0.168], [0.020, J - 0.020]], [[0.020, J - 0.020], [-0.082, J - 0.012]]], seg);
  else torna(y, [[[0.084, J + 0.002], [0.040, 0.198]], [[0.040, 0.198], [0.112, 0.148]], [[0.112, 0.148], [0.112, 0.0]], [[0.104, 0.0], [0.104, 0.148]], [[0.104, 0.148], [0.020, J - 0.02]], [[0.020, J - 0.02], [-0.084, J + 0.002]]], seg);
  // havalandırma delikleri: iki yüzde koyu oval
  y.ayar('#0a0a0b', M.SIYAH); const dn = L === 2 ? 8 : L ? 6 : 0, dk = L === 2 ? 10 : 5;
  for (let i = 0; i < dn; i++) { const f = (i + 0.5) / dn * Math.PI * 2; for (const s of [1, -1]) { const e = s > 0 ? [0.0525, 0.1905, 0.108, 0.150] : [0.0395, 0.1905, 0.0975, 0.150], P = (a) => { const t = 0.5 + Math.sin(a) * 0.34, w = Math.cos(a) * 0.027, r = lerp(e[1], e[3], t), x = lerp(e[0], e[2], t) + s * (s > 0 ? 0.0035 : 0.0045); return [x, Math.cos(f) * r - Math.sin(f) * w, Math.sin(f) * r + Math.cos(f) * w]; }, n = birim([s * 0.6, s * Math.cos(f) * 0.6, s * Math.sin(f) * 0.6]); const m = P(0).map((q, k) => (q + P(Math.PI)[k]) / 2); for (let k = 0; k < dk; k++) { const a = P(k / dk * Math.PI * 2), b = P((k + 1) / dk * Math.PI * 2); if (s > 0) y.ucgen(m, a, b, n); else y.ucgen(m, b, a, n); } } }
  // göbek: +X'te kapak, −X'te aks flanşı; bijonlar
  y.ayar('#3a3c40', M.JANT_KOYU); const g = [6, 10, 16][L];
  torna(y, [[[0.116, 0.076], [0.128, 0.076]], [[0.128, 0.076], [0.128, 0.056]], [[0.128, 0.056], [0.150, 0.054], [0.160, 0.044], [0.163, 0.0]]], g);
  torna(y, [[[0.030, 0.082], [0.110, 0.084]], [[0.024, 0.0], [0.024, 0.060], [0.030, 0.082]]], g);
  if (L === 2) { y.ayar('#6c7076', M.JANT_KOYU); for (let i = 0; i < 8; i++) { const f = i / 8 * Math.PI * 2; y.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 6).rotateZ(Math.PI / 2).translate(0.027, Math.cos(f) * 0.066, Math.sin(f) * 0.066)); } }
  if (L > 0) { y.ayar('#8b8f94', M.JANT_KOYU); for (let i = 0; i < 6; i++) { const f = i / 6 * Math.PI * 2, c = Math.cos(f) * 0.111, s = Math.sin(f) * 0.111; if (L === 2) { y.geo(new THREE.CylinderGeometry(0.0125, 0.0145, 0.020, 6).rotateZ(-Math.PI / 2).translate(0.127, c, s)); y.geo(new THREE.CylinderGeometry(0.0125, 0.0145, 0.020, 6).rotateZ(Math.PI / 2).translate(0.099, c, s)); } else { y.kutu(0.112, 0.132, c - 0.012, c + 0.012, s - 0.012, s + 0.012); y.kutu(0.086, 0.106, c - 0.012, c + 0.012, s - 0.012, s + 0.012); } } }
  return y;
}

// ================= ana kurucu =================
export function kamyonOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil, sade = sec.ic === false, L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2), az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? KAMYON_SURUS.renk, plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 KM 004', plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;
  const grup = new THREE.Group(); grup.rotation.order = 'YXZ'; grup.name = 'kamyon';
  const lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(1.5, 1.0) };
  const boyaM = sade && mobil ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0, roughness: 0.45 }) : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0, roughness: 0.44, clearcoat: 0.55, clearcoatRoughness: 0.12 });
  boyaM.onBeforeCompile = yerYansimasi; boyaM.customProgramCacheKey = () => 'agrida-hatch-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit), camM = sade ? null : new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.02, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  if (camM) { camM.userData.outlineParameters = { visible: false }; camM.onBeforeCompile = yerYansimasi; camM.customProgramCacheKey = () => 'agrida-hatch-cam-v1'; }

  const boya = new Yigin(), ayr = new Yigin(), ic = new Yigin(), cam = [], hepsi = [boya, ayr, ic], farNoktalari = [], stopNoktalari = [], plakaYerleri = [], yanAynalar = [];
  boya.ince = ayr.ince = ic.ince = !az; if (!sade) icYiginHazirla(ic);
  // fn sol yanı çizer; eklenen her köşe sağ yana aynalanır (sinyal kanalları yer değiştirir)
  const ikiz = (fn) => {
    const bas = hepsi.map((Y) => Y.P.length / 3), bc = cam.length; fn();
    hepsi.forEach((Y, q) => { const son = Y.P.length / 3; for (let i = bas[q]; i < son; i += 3) for (const j of [i, i + 2, i + 1]) { Y.P.push(-Y.P[j * 3], Y.P[j * 3 + 1], Y.P[j * 3 + 2]); Y.N.push(-Y.N[j * 3], Y.N[j * 3 + 1], Y.N[j * 3 + 2]); Y.C.push(Y.C[j * 3], Y.C[j * 3 + 1], Y.C[j * 3 + 2]); const k = Y.K[j]; Y.K.push(k === K.SOL + 1 ? K.SAG + 1 : k === K.SAG + 1 ? K.SOL + 1 : k); Y.R.push(Y.R[j * 2], Y.R[j * 2 + 1]); Y.S.push(Y.S[j]); Y.MZ?.push(Y.MZ[j]); } });
    for (let i = bc, s = cam.length; i < s; i += 3) for (const j of [i, i + 2, i + 1]) { const v = cam[j]; cam.push({ p: [-v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]], c: v.c }); }
  };

  // ============================ KABİN KABUĞU ============================
  const SUT = [[2, 3, 3, 1, 1], [4, 4, 6, 2, 2], [9, 9, 7, 4, 3]][L], YSAT = [[0.50, 0.80, 1.10, 1.46, 1.90, 2.36], [0.50, 0.66, 0.80, 0.98, 1.10, 1.205, 1.235, 1.267, 1.36, 1.46, 1.70, 1.95, 2.20, 2.36], [0.50, 0.60, 0.70, 0.80, 0.92, 1.02, 1.11, 1.200, 1.212, 1.222, 1.250, 1.259, 1.269, 1.30, 1.35, 1.41, 1.48, 1.58, 1.72, 1.86, 2.00, 2.14, 2.26, 2.36]][L];
  const bellek = new Map(), kontur = (y) => { const k = Math.round(y * 1e4); let r = bellek.get(k); if (!r) bellek.set(k, r = kabinPlan(y, SUT)); return r; };
  const nU = SUT[0] + SUT[1] + SUT[2] + SUT[3], sutunN = (u, y, s = 1) => { // sütun değeri u, yükseklik y → yüzey noktası ve normali
    const A = kontur(y), B = kontur(y + 0.004), D = kontur(y - 0.004), i = Math.max(0, Math.min(A.length - 2, Math.floor(u))), t = u - i, k = (Q, e) => lerp(Q[i][e], Q[i + 1][e], t), nx = k(A, 2), nz = k(A, 3), ny = -((k(B, 0) - k(D, 0)) * nx + (k(B, 1) - k(D, 1)) * nz) / 0.008;
    return { p: [s * k(A, 0), y, k(A, 1)], n: birim([s * nx, ny, nz]) };
  };
  const uX = (x, y) => { const A = kontur(y), n = SUT[0] + SUT[1]; for (let i = 0; i < n; i++) if (x <= A[i + 1][0]) return i + Math.max(0, x - A[i][0]) / (A[i + 1][0] - A[i][0] || 1); return n; };
  const uZ = (z, y) => { const A = kontur(y); for (let i = SUT[0]; i < nU; i++) if (z >= A[i + 1][1]) return i + Math.max(0, A[i][1] - z) / (A[i][1] - A[i + 1][1] || 1); return nU; };
  const onN = (x, y) => sutunN(uX(Math.abs(x), y), y, x < 0 ? -1 : 1), yanN = (z, y) => sutunN(uZ(z, y), y), otele = (r, o) => [r.p[0] + r.n[0] * o, r.p[1] + r.n[1] * o, r.p[2] + r.n[2] * o];

  const izgara = [], nK = kontur(1).length; // kabuk ızgarası: gövde satırları + tavan kenarı + tavan
  for (const y of YSAT) izgara.push(kontur(y).map((q) => [q[0], y, q[1]]));
  { const nE = [2, 3, 6][L], nT = [1, 3, 5][L]; for (let i = 1; i <= nE; i++) { const y = YK + RY * Math.sin(i / nE * Math.PI / 2) * 0.9999; izgara.push(kabinPlan(y, SUT).map((q) => [q[0], y, q[1]])); }
    const T = izgara[izgara.length - 1], zO = T[0][2]; for (let i = 1; i <= nT; i++) { const t = i / nT; izgara.push(T.map((q) => [q[0] * (1 - t), q[1] + 0.018 * (1 - (1 - t) ** 2), lerp(q[2], Math.min(zO - 0.45, Math.max(ZR + 0.36, q[2])), t)])); } }
  let kabuk = [];
  { const pos = new Float32Array(izgara.length * nK * 3), hc = []; izgara.forEach((s, i) => s.forEach((q, j) => pos.set(q, (i * nK + j) * 3))); for (let i = 0; i < izgara.length - 1; i++) for (let j = 0; j < nK - 1; j++) hc.push([i, j]);
    const nor = izgaraNormal(pos, izgara.length, nK, hc, true); for (let i = 0; i < nor.length; i += 3) if (Math.abs(pos[i]) < 1e-5) { const l = Math.hypot(nor[i + 1], nor[i + 2]) || 1; nor[i] = 0; nor[i + 1] /= l; nor[i + 2] /= l; }
    const k = (i, j) => { const o = (i * nK + j) * 3; return [pos[o], pos[o + 1], pos[o + 2], nor[o], nor[o + 1], nor[o + 2]]; };
    for (const [i, j] of hc) for (const P of [[k(i, j), k(i, j + 1), k(i + 1, j + 1)], [k(i, j), k(i + 1, j + 1), k(i + 1, j)]]) if (alan(P) > 1e-7) kabuk.push(P); }
  const yazP = (Y, D, ofs = 0, ters = false, boyaF = null) => { for (const P of D) { boyaF?.(P); const v = P.map((q) => [q[0] + q[3] * ofs, q[1] + q[4] * ofs, q[2] + q[5] * ofs]), n = P.map((q) => birim(ters ? [-q[3], -q[4], -q[5]] : [q[3], q[4], q[5]])); for (let i = 1; i < P.length - 1; i++) if (ters) Y.ucgen(v[0], v[i + 1], v[i], n[0], n[i + 1], n[i]); else Y.ucgen(v[0], v[i], v[i + 1], n[0], n[i], n[i + 1]); } };
  const pervaz = (Y, E, d, o0, o1) => { for (const [A, B, e] of E) { const q = (P, o) => [P[0] + P[3] * o, P[1] + P[4] * o, P[2] + P[5] * o], n = d.eks === 0 ? [-e[0], -e[1], 0] : [0, -e[1], -e[0]]; yuz(Y, q(A, o0), q(B, o0), q(B, o1), q(A, o1), n); } };
  const camYaz = (D, ofs, c) => { for (const P of D) for (let i = 1; i < P.length - 1; i++) for (const q of [P[0], P[i], P[i + 1]]) cam.push({ p: [q[0] + q[3] * ofs, q[1] + q[4] * ofs, q[2] + q[5] * ofs], n: [q[3], q[4], q[5]], c }); };

  const yk = [2, 3, 6][L], ON_CAM = delik('z', 1, koseYuvarla([[-0.935, 1.505], [0.935, 1.505], [0.874, 2.330], [-0.874, 2.330]], 0.080, yk)), KAPI_CAM = delik('x', 1, koseYuvarla([[2.700, 1.405], [2.538, 2.268], [1.605, 2.268], [1.605, 1.500]], [0.07, 0.06, 0.07, 0.07], yk)), ARKA_CAM = delik('z', -1, koseYuvarla(kareNok(-0.46, 0.46, 1.66, 2.14), 0.07, yk));
  const KEMER_R = 0.492, KEMER = delik('x', 1, Array.from({ length: [12, 18, 36][L] }, (_, i, n = [12, 18, 36][L]) => [ON_AKS + Math.cos((i + 0.5) / n * Math.PI * 2) * KEMER_R, R_TEKER + Math.sin((i + 0.5) / n * Math.PI * 2) * KEMER_R])), BASAMAK = delik('x', 1, koseYuvarla(kareNok(2.475, 2.695, 0.560, 0.900), 0.030, az ? 1 : 4));
  const IZGARA = delik('z', 1, koseYuvarla(kareNok(-0.600, 0.600, 0.965, 1.235), 0.045, az ? 1 : 5)), FAR = delik('z', 1, koseYuvarla(kareNok(0.652, 0.932, 0.965, 1.235), 0.050, az ? 1 : 5));
  ikiz(() => {
    const CAMRENK = [0.44, 0.55, 0.53, 0.20], camlar = [[ON_CAM, [0.50, 0.60, 0.58, 0.15]], [KAPI_CAM, CAMRENK], [ARKA_CAM, CAMRENK]];
    for (const [d, c] of camlar) { const r = kes(kabuk, d); kabuk = r.dis; const E = kenarlar(r.ic, d);
      if (sade) { ayr.ayar('#1a232b', M.LENS); yazP(ayr, r.ic, -0.006); ayr.ayar('#101112', M.DOKULU); pervaz(ayr, E, d, 0, -0.008); }
      else { camYaz(r.ic, -0.009, c); ayr.ayar('#0f1011', M.DOKULU); pervaz(ayr, E, d, 0.001, -0.013); ic.ayar('#161718', M.DOKULU, K.YOK, MALZ.DUZ); pervaz(ic, E, d, -0.012, -0.0375); } }
    if (!sade) yazP(ic, [2.31, 1.60, 1.42].reduce((D, y) => D.flatMap((P) => (P.every((q) => q[1] >= y) || P.every((q) => q[1] <= y) ? [P] : bolBir(P, (q) => q[1] - y).filter((q) => q.length > 2 && alan(q) > 1e-9))), kabuk.filter((P) => P.every((q) => q[1] > 0.915))), -0.035, true, (P) => { const y = P.reduce((s, q) => s + q[1], 0) / P.length, arka = P[0][5] < -0.7; if (y > 2.31) ic.ayar('#c9c6bc', M.KUMAS); else if (arka) ic.ayar(y > 1.60 ? '#a9a69d' : '#4a4d52', y > 1.60 ? M.PLASTIK : M.KUMAS); else ic.ayar(y > 1.42 ? '#aba89f' : '#3a3c40', M.PLASTIK); });
    // dış sacdan çıkanlar: ızgara, far, kemer, basamak, yan eteğin ve arka duvarın altı
    const cik = (d) => { const r = kes(kabuk, d); kabuk = r.dis; return [r.ic, kenarlar(r.ic, d)]; };
    { const [D, E] = cik(IZGARA); ayr.ayar('#0a0b0c', M.DOKULU); yazP(ayr, D, az ? -0.030 : -0.070); pervaz(ayr, E, IZGARA, 0, az ? -0.030 : -0.070); }
    { const [D, E] = cik(FAR); ayr.ayar(az ? '#b9bfc4' : '#1b1d20', az ? M.LENS : M.SATEN); yazP(ayr, D, az ? -0.012 : -0.066); ayr.ayar('#111214', M.DOKULU); pervaz(ayr, E, FAR, 0, az ? -0.012 : -0.066); if (!sade) camYaz(D, -0.004, [0.80, 0.86, 0.90, 0.13]); }
    const kutuya = (d, xi, r1, r2, Y = ayr) => { const [D, E] = cik(d); Y.ayar(r1, M.DOKULU); for (const [A, B, e] of E) yuz(Y, [A[0], A[1], A[2]], [B[0], B[1], B[2]], [xi, B[1], B[2]], [xi, A[1], A[2]], [0, -e[1], -e[0]]); Y.ayar(r2, M.DOKULU); for (const P of D) for (let i = 1; i < P.length - 1; i++) Y.ucgen([xi, P[0][1], P[0][2]], [xi, P[i][1], P[i][2]], [xi, P[i + 1][1], P[i + 1][2]], [1, 0, 0]); };
    kutuya(KEMER, 0.545, '#141517', '#101113'); kutuya(BASAMAK, 0.79, '#fff', '#fff', boya);
    cik(delik('x', 1, kareNok(1.0, 1.70, 0.30, 0.66))); cik(delik('z', -1, kareNok(-2, 2, 0.30, 0.93)));
    yazP(boya, kabuk); ayr.ayar('#1a1b1d', M.DOKULU); yazP(ayr, kabuk.filter((P) => P.every((q) => q[1] < 1.0)), -0.010, true);
  });
  // kabin tabanı: içeride zemin, altta koyu sac
  { const A = kontur(0.95), n = A.length; for (const [Y, y, o, s] of [[ayr, 0.930, 0.006, -1], ...(sade ? [] : [[ic, Y_TABAN - 0.004, 0.030, 1]])]) { if (Y === ic) ic.ayar('#1d1e20', M.HALI); else ayr.ayar('#1a1b1d', M.DOKULU); for (let i = 0; i < n - 1; i++) { const p = [A[i][0] - A[i][2] * o, y, A[i][1] - A[i][3] * o], q = [A[i + 1][0] - A[i + 1][2] * o, y, A[i + 1][1] - A[i + 1][3] * o]; if (Math.abs(p[2] - q[2]) < 1e-5) continue; for (const k of [1, -1]) yuz(Y, [0, y, p[2]], [k * p[0], y, p[2]], [k * q[0], y, q[2]], [0, y, q[2]], [0, s, 0]); } } }

  // ============================ KABİN AYRINTILARI ============================
  const ornekle = (nok, f, adim = 0.05, kapali = true) => { const R = []; for (let i = 0; i < nok.length - (kapali ? 0 : 1); i++) { const a = nok[i], b = nok[(i + 1) % nok.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / adim)); for (let k = 0; k < n; k++) R.push(f(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n))); } if (!kapali) { const s = nok[nok.length - 1]; R.push(f(s[0], s[1])); } return R; };
  const arkaN = (x, y) => ({ p: [x, y, ZR], n: [0, 0, -1] }), FITIL = L === 2 ? [[-0.017, 0.0002], [-0.0145, 0.0058], [-0.004, 0.0080], [0.010, 0.0045], [0.0145, -0.0100]] : [[-0.018, 0.003], [-0.004, 0.009], [0.014, -0.004]], adim = [0.5, 0.25, 0.10][L];
  if (L > 0) { ayr.ayar('#121314', M.DOKULU);
    supur(ayr, ornekle(ON_CAM.nok, onN, adim), FITIL, true, [0, 1.92, 2.85]); supur(ayr, ornekle(ARKA_CAM.nok, arkaN, adim), FITIL, true, [0, 1.9, ZR]);
    ikiz(() => supur(ayr, ornekle(KAPI_CAM.nok, yanN, adim), FITIL, true, [1.0, 1.85, 2.1])); }
  // kapı derzi, kol, menteşe
  ikiz(() => {
    const DERZ = koseYuvarla([[2.756, 0.965], [2.752, 1.40], [2.584, 2.318], [1.545, 2.318], [1.545, 0.965]], [0.05, 0.4, 0.07, 0.08, 0.05], yk);
    if (L > 0) { ayr.ayar('#0b0c0d', M.SIYAH); supur(ayr, ornekle(DERZ, yanN, adim), [[-0.0042, az ? 0.004 : 0.0016], [0.0042, az ? 0.004 : 0.0016]], true); }
    if (L === 2) { supur(boya, ornekle(DERZ, yanN, adim), [[-0.0165, 0.0002], [-0.0135, 0.0022], [-0.0075, 0.0022], [-0.0046, 0.0004]], true, [1, 1.6, 2.1]); } // kapı sacının dönen kenarı
    ayr.ayar('#0a0b0c', M.SIYAH); supur(ayr, [1.785, 1.74, 1.70, 1.66, 1.615].map((z) => yanN(z, 1.352)), [[-0.024, az ? 0.004 : 0.0012], [0.024, az ? 0.004 : 0.0012]]);
    ayr.ayar('#1b1c1f', M.PLASTIK); supur(ayr, [1.782, 1.76, 1.70, 1.645, 1.632].map((z, i) => { const r = yanN(z, 1.358); r.p = otele(r, [0.002, 0.019, 0.022, 0.019, 0.002][i]); return r; }), [[-0.013, -0.010], [-0.013, 0.000], [-0.009, 0.005], [0.009, 0.005], [0.013, 0.000], [0.013, -0.010]]);
    if (L === 2) { const r = yanN(1.590, 1.350); ayr.ayar('#8d9196', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.0115, 0.0115, 0.008, 18).rotateZ(-Math.PI / 2).translate(...otele(r, 0.003))); ayr.ayar('#101113', M.SIYAH); ayr.kutu(r.p[0] + 0.0065, r.p[0] + 0.0078, r.p[1] - 0.006, r.p[1] + 0.006, r.p[2] - 0.0012, r.p[2] + 0.0012);
      for (const y of [1.06, 1.33]) { const q = yanN(2.771, y); ayr.ayar('#17181a', M.SATEN); ayr.boru([q.p[0] + q.n[0] * 0.006, y - 0.030, q.p[2] + q.n[2] * 0.006], [q.p[0] + q.n[0] * 0.006, y + 0.030, q.p[2] + q.n[2] * 0.006], 0.0085, 10); } }
    // krem kuşak: oluğun içinde farın kenarından arka köşeye
    ayr.ayar(KREM, [0.42, 0.02]); { const u0 = uX(0.952, 1.236), n = [6, 14, 34][L], R = []; for (let i = 0; i <= n; i++) R.push(sutunN(lerp(u0, nU - 0.2, i / n), 1.236)); supur(ayr, R, [[-0.0125, az ? 0.004 : 0.0014], [0.0125, az ? 0.004 : 0.0014]]); }
    // kemer dudağı
    if (L > 0) { const R = [], n = az ? 10 : 30; for (let i = 0; i <= n; i++) { const f = lerp(-0.06, 1.045, i / n) * Math.PI, z = ON_AKS + Math.cos(f) * (KEMER_R + 0.004), y = R_TEKER + Math.sin(f) * (KEMER_R + 0.004); if (y > 0.505 && !(z < 1.6 && y < 0.67)) R.push(yanN(z, y)); } ayr.ayar('#17181a', M.DOKULU); supur(ayr, R, [[-0.030, 0.0002], [-0.028, 0.014], [-0.012, 0.028], [0.003, 0.030], [0.006, 0.022], [0.006, -0.02]], false, [1, R_TEKER, ON_AKS]); }
    // basamak: lastik çerçeve, tırtıklı alüminyum taban, ön kenarı
    if (L > 0) { ayr.ayar('#141517', M.DOKULU); supur(ayr, ornekle(BASAMAK.nok, yanN, adim), L === 2 ? [[-0.014, 0.0004], [-0.012, 0.007], [0.002, 0.0075], [0.008, -0.004], [0.009, -0.045]] : [[-0.014, 0.003], [-0.004, 0.008], [0.008, -0.02]], true, [1, 0.73, 2.585]); }
    { const x = yanN(2.585, 0.57).p[0]; ayr.ayar('#9aa0a5', [0.5, 0.35]); pk(ayr, 0.803, x + 0.004, 0.562, 0.582, 2.480, 2.690, 0.004); if (L > 0) { ayr.ayar('#1b1c1f', M.LASTIK); pk(ayr, x - 0.020, x + 0.007, 0.578, 0.587, 2.486, 2.684, 0.003); } if (L === 2) { ayr.ayar('#c0c5c9', [0.45, 0.4]); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) ayr.kutu(0.828 + i * 0.037, 0.848 + i * 0.037, 0.582, 0.5855, 2.507 + k * 0.045, 2.514 + k * 0.045); } }
    // tutamak: kapının arkasında kabin yanında dikey boru
    if (L > 0) { const T = [1.555, 1.60, 1.90, 1.945].map((y, i) => { const r = yanN(1.385, y); return otele(r, i === 0 || i === 3 ? -0.004 : 0.045); }); ayr.ayar('#191a1c', M.SATEN); kivrik(ayr, [T[0], [T[1][0], T[1][1] - 0.02, T[1][2]], [T[1][0], T[1][1] + 0.05, T[1][2]], [T[2][0], T[2][1] - 0.05, T[2][2]], [T[2][0], T[2][1] + 0.02, T[2][2]], T[3]], 0.0115, az ? 10 : 18, az ? 5 : 8); }
  });
  // ön yüz: ızgara çerçevesi ve çıtaları, bakım kapağı derzi, silecekler
  { const cer = [[-0.015, 0.0002], [-0.014, 0.011], [-0.006, 0.0165], [0.010, 0.0165], [0.016, 0.010], [0.0165, -0.012]];
    if (L > 0) { ayr.ayar(KREM, [0.40, 0.03]); supur(ayr, ornekle(IZGARA.nok, onN, adim), L === 2 ? cer : [cer[0], cer[2], cer[5]], true, [0, 1.1, 2.9]); }
    const n = [2, 4, 10][L]; ayr.ayar('#b3b7ba', M.SATEN);
    for (let k = 0; k < (L ? 5 : 3); k++) { const y = L ? 1.004 + k * 0.048 : 1.02 + k * 0.08, R = []; for (let i = 0; i <= n; i++) R.push(onN(lerp(-0.590, 0.590, i / n), y)); supur(ayr, R, L === 2 ? [[-0.0135, -0.060], [-0.0125, -0.020], [-0.0085, -0.0085], [0.0085, -0.0085], [0.0125, -0.020], [0.0135, -0.060]] : [[-0.012, -0.012], [0.012, -0.012]]); }
    if (L === 2) { ayr.ayar('#0c0d0e', M.SIYAH); supur(ayr, ornekle(koseYuvarla(kareNok(-0.865, 0.865, 1.292, 1.452), 0.035, 5), onN, 0.06), [[-0.003, 0.0018], [0.003, 0.0018]], true); // bakım kapağı
      ayr.ayar('#17181a', M.PLASTIK); for (const x of [-0.62, 0.62]) { const r = onN(x, 1.315); ayr.yKutu(r.p[0], r.p[1], r.p[2] + 0.004, 0.052, 0.020, 0.012, 0.004, 2); }
      ayr.ayar('#c9cdd1', M.SATEN); supur(ayr, Array.from({ length: 13 }, (_, i) => onN(-0.27 + i * 0.045, 1.375)), [[-0.008, 0.0004], [-0.007, 0.006], [0.007, 0.006], [0.008, 0.0004]]); } // düz süs çıtası (yazısız)
    if (L > 0) for (const [xp, x0, x1] of [[0.640, 0.800, 0.110], [-0.100, 0.055, -0.640]]) { // silecek: mil, kol, lastik
      const mil = onN(xp, 1.468), n2 = az ? 3 : 10, yer = (t, o) => { const x = lerp(x0, x1, t), y = 1.548 + 0.020 * Math.sin(t * Math.PI), r = onN(x, y); return { p: otele(r, o), n: r.n }; }; ayr.ayar('#101113', M.SATEN);
      ayr.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.030, az ? 7 : 16).rotateX(Math.PI / 2).translate(mil.p[0], mil.p[1], mil.p[2] + 0.010)); const orta = yer(0.45, 0.030).p, bas = [mil.p[0], mil.p[1], mil.p[2] + 0.024]; ayr.boru(bas, orta, 0.0085, az ? 4 : 8, 0.0055);
      ayr.ayar('#0b0b0c', M.LASTIK); supur(ayr, Array.from({ length: n2 + 1 }, (_, i) => yer(i / n2, 0)), [[-0.006, 0.026], [-0.007, 0.012], [-0.0015, -0.0075], [0.0015, -0.0075], [0.007, 0.012], [0.006, 0.026], [-0.006, 0.026]]); }
  }
  // dış güneşlik: camın üstünde koyu siperlik, ayakları
  { const n = [4, 8, 18][L], KS = L === 2 ? [[2.408, 0.004], [2.407, 0.028], [2.400, 0.058], [2.386, 0.086], [2.368, 0.106]] : [[2.408, 0.004], [2.400, 0.058], [2.368, 0.106]]; ayr.ayar('#17191c', [0.26, 0.1]);
    yuzeyOr(ayr, KS.length, n + 1, (r, c) => { const t = -1 + 2 * c / n, x = t * 0.86, [y, o] = KS[r], q = onN(x, 2.35); return [x * (1 + 0.018 * r / KS.length), y - 0.010 * Math.pow(Math.abs(t), 4), q.p[2] + o * (1 - 0.22 * Math.pow(Math.abs(t), 6)) - (r ? 0 : 0.012)]; }, { bak: [0, 6, 6], iki: true });
    if (L === 2) for (const x of [-0.70, 0, 0.70]) { const q = onN(x, 2.35); ayr.ayar('#0e0f10', M.SATEN); ayr.boru([x, 2.350, q.p[2] - 0.002], [x, 2.378, q.p[2] + 0.080], 0.006, 8); }
    if (L > 0) for (const s of [1, -1]) { const q = kabinPlan(2.445, SUT), z = q[Math.min(2, SUT[0])][1] - 0.02; ayr.ayar('#14161a', M.PLASTIK); ayr.yKutu(s * 0.62, 2.482, z - 0.075, 0.115, 0.040, 0.075, 0.014, az ? 1 : 2); ayr.ayar('#e8a03a', M.LENS, K.PLAKA); ayr.yKutu(s * 0.62, 2.486, z - 0.045, 0.095, 0.026, 0.050, 0.011, az ? 1 : 2); } }
  // farlar: yuvarlak ana lamba (çanak, ampul), yanında küçük lamba ve gündüz çizgisi; köşede sinyal camı
  ikiz(() => {
    const lam = (x, y, r, renk2, kanal, kn) => { const q = onN(x, y), o = az ? -0.004 : -0.010, m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...birim([q.n[0] * 0.5, 0, 1])), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...birim([-1, 0, q.n[0] * 0.5]))).setPosition(...otele(q, o)), g = az ? 10 : 24;
      ayr.ayar('#cfd4d8', M.KROM); torna(ayr, [[[-0.020, r + 0.010], [0.002, r + 0.009], [0.005, r + 0.005], [0.002, r]]], g, m); ayr.ayar(renk2, M.REFLEKTOR, kanal); torna(ayr, L === 2 ? [[[0.002, r], [-0.018, r * 0.90], [-0.036, r * 0.68], [-0.048, r * 0.40], [-0.052, 0.018]]] : [[[0.002, r], [-0.010, 0]]], g, m);
      if (L === 2) { ayr.ayar('#fffaf0', M.LENS, kanal); const p = new THREE.Vector3(-0.034, 0, 0).applyMatrix4(m); ayr.geo(new THREE.SphereGeometry(kn, 14, 10).translate(p.x, p.y, p.z)); } return q; };
    const a = lam(0.752, 1.118, 0.080, '#dfe5ea', K.FAR, 0.017); lam(0.876, 1.160, 0.034, '#e6eaee', K.FAR, 0.010);
    if (L > 0) { ayr.ayar('#fdfdf8', M.LED, K.GUNDUZ); supur(ayr, [0.845, 0.865, 0.885, 0.905].map((x) => onN(x, 1.036)), [[-0.008, -0.030], [-0.007, -0.014], [0.007, -0.014], [0.008, -0.030]]);
      ayr.ayar('#c3c8cc', M.SATEN); supur(ayr, ornekle(FAR.nok, onN, adim), L === 2 ? [[-0.009, 0.0002], [-0.008, 0.0065], [0.003, 0.0085], [0.007, 0.004], [0.0075, -0.012]] : [[-0.010, 0.002], [0.0, 0.008], [0.008, -0.004]], true, [0.79, 1.1, 2.9]); }
    farNoktalari.push({ x: a.p[0], y: a.p[1], z: a.p[2] + 0.02 }, { x: -a.p[0], y: a.p[1], z: a.p[2] + 0.02 });
    // sinyal camı: köşeyi saran yuvarlak köşeli bombeli mercek, altında koyu çerçeve, yatay dişli
    const u0 = uX(0.964, 1.10), u1 = uZ(2.698, 1.10), mercek = (g, ofs, kal, boyaF) => { const n = [2, 4, kal ? 7 : 5][L]; yuzeyOr(ayr, n + 1, n + 1, (r, c) => { const s = 2 * r / n - 1, t = 2 * c / n - 1, k = 1 - Math.pow(Math.max(Math.abs(s), Math.abs(t)), 5), tt = t * Math.sqrt(1 - 0.17 * s * s) * (1 + g), ss = s * Math.sqrt(1 - 0.17 * t * t) * (1 + g * 0.6); return otele(sutunN(lerp(u0, u1, (tt + 1) / 2), lerp(0.974, 1.200, (ss + 1) / 2)), ofs + kal * Math.sqrt(Math.max(0, k))); }, { bak: [3, 1.1, 6], boya: boyaF }); };
    ayr.ayar('#141517', M.DOKULU); mercek(0.11, az ? 0.003 : 0.0016, 0); mercek(0, az ? 0.007 : 0.0036, 0.017, (r) => ayr.ayar(L === 2 && r % 2 ? '#d9791a' : '#ef9328', M.LENS, K.SOL));
  });
  // tampon: köşeleri saran krem sac; altta yarıklar, sis lambaları
  const TP = (() => { const P = planEgri(1.040, 3.000, 1.0, 0.235, 0.07, [[4, 4, 1, 1, 1], [6, 5, 1, 1, 1], [12, 12, 2, 1, 1]][L], 0.050), i0 = [8, 11, 24][L], S = P.slice(0, i0 + 1); S.push([1.040, 2.712, 1, 0]); return S; })();
  { const S = [...TP.slice(1).map((q) => [-q[0], q[1], -q[2], q[3]]).reverse(), ...TP], n = S.length, KS = L === 2 ? [[0.806, 0.110], [0.806, 0.024], [0.8015, 0.010], [0.790, 0.001], [0.720, 0], [0.712, 0.005], [0.704, 0.005], [0.696, 0], [0.505, 0.004], [0.482, 0.013], [0.470, 0.030], [0.470, 0.110]] : [[0.806, 0.11], [0.800, 0.008], [0.505, 0.004], [0.470, 0.030], [0.470, 0.11]];
    ayr.ayar(KREM, [0.44, 0.03]); yuzeyOr(ayr, KS.length, n + 2, (r, c) => { const uc = c === 0 || c === n + 1, q = S[uc ? (c ? n - 1 : 0) : c - 1], [y, o] = KS[r], d = uc ? Math.max(o, 0.10) : o; return [q[0] - q[2] * d, y, q[1] - q[3] * d - (uc ? -0.002 : 0)]; }, { bak: [0, 0.64, 9] });
    const tpN = (x, y) => { for (let i = 0; i < TP.length - 1; i++) if (Math.abs(x) <= TP[i + 1][0]) { const t = (Math.abs(x) - TP[i][0]) / (TP[i + 1][0] - TP[i][0]), k = (e) => lerp(TP[i][e], TP[i + 1][e], t), s = x < 0 ? -1 : 1; return { p: [x, y, k(1) - 0.003], n: birim([s * k(2), 0, k(3)]) }; } return { p: [x, y, 2.9], n: [0, 0, 1] }; };
    if (L > 0) for (const s of [1, -1]) {
      ayr.ayar('#0a0b0c', M.DOKULU); for (let k = 0; k < 3; k++) supur(ayr, Array.from({ length: az ? 2 : 6 }, (_, i, d = az ? 1 : 5) => tpN(s * lerp(0.335, 0.560, i / d), 0.548 + k * 0.042)), [[-0.011, 0.0045], [0.011, 0.0045]]);
      const q = tpN(s * 0.735, 0.592), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.n), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...birim([-q.n[2], 0, q.n[0]]))).setPosition(...q.p), g = az ? 8 : 26;
      ayr.ayar('#101113', M.DOKULU); torna(ayr, [[[0.000, 0.066], [0.012, 0.062], [0.014, 0.054], [0.008, 0.050]]], g, m); ayr.ayar('#e9eceb', M.LENS); torna(ayr, [[[0.008, 0.050], [0.013, 0.030], [0.015, 0]]], g, m); }
    const pz = tpN(0, 0.60).p[2]; plakaYerleri.push({ x: 0, y: 0.612, z: pz + 0.016, arka: false }); ayr.ayar('#0b0c0d', M.SIYAH); ayr.yKutu(0, 0.612, pz + 0.004, 0.535, 0.128, 0.022, 0.006, az ? 1 : 2);
    ayr.ayar(DEMIR, M.SIYAH); for (const s of [1, -1]) pk(ayr, s * 0.33, s * 0.41, 0.52, 0.76, 2.55, 2.90); } // tampon ayakları
  // hava emiş borusu: kabinin arkasında sağda, üstü panjurlu
  if (L > 0) { ayr.ayar('#1c1d20', M.DOKULU); ayr.yKutu(-0.800, 1.62, 1.138, 0.150, 1.10, 0.080, 0.022, az ? 1 : 2); ayr.yKutu(-0.800, 2.235, 1.130, 0.215, 0.235, 0.096, 0.024, az ? 1 : 2); if (L === 2) { ayr.ayar('#08090a', M.SIYAH); for (let k = 0; k < 6; k++) { ayr.kutu(-0.888, -0.712, 2.150 + k * 0.030, 2.160 + k * 0.030, 1.0805, 1.083); for (const s of [1, -1]) ayr.kutu(-0.800 + s * 0.1065, -0.800 + s * 0.1085, 2.150 + k * 0.030, 2.160 + k * 0.030, 1.100, 1.160); } } }

  // ============================ ŞASİ VE YÜRÜYEN AKSAM ============================
  ikiz(() => {
    ayr.ayar(SASI, M.SATEN); pk(ayr, 0.365, 0.435, 0.735, 0.905, -3.860, 2.560, 0.008); // şasi kolu
    if (L > 0) { ayr.ayar('#2b2d31', M.SATEN); pk(ayr, 0.360, 0.440, 0.906, 1.014, -3.900, 0.990, 0.006); }
    if (L === 2) { ayr.ayar('#55595e', M.ALU_MAT); for (let i = 0; i < 9; i++) for (const y of [0.775, 0.865]) ayr.kutu(0.434, 0.444, y - 0.010, y + 0.010, 0.84 - i * 0.52, 0.86 - i * 0.52); }
    // makaslar: ön ve arka yaprak yaylar, küpeleri, amortisör
    const makas = (z, boy, y, kat) => { const n = az ? 4 : 10; ayr.ayar('#2f3236', M.SATEN); for (let k = 0; k < (L === 2 ? kat : 1); k++) { const b = boy * (1 - k * 0.15), kal = L === 2 ? 0.0105 : 0.05; yuzeyOr(ayr, n + 1, 4, (r, c) => { const t = -1 + 2 * r / n; return [0.400 + [0.036, 0.036, -0.036, -0.036][c], y - k * 0.0125 + 0.095 * t * t * (b / boy) ** 2 + [0, -kal, -kal, 0][c], z + t * b]; }, { kapali: true, uc: true }); }
      if (L > 0) { ayr.ayar('#1d1f22', M.SATEN); for (const s of [1, -1]) { pk(ayr, 0.362, 0.438, y + 0.060, 0.745, z + s * boy - 0.035, z + s * boy + 0.035, 0.008); } for (const s of [1, -1]) ayr.boru([0.352, y - 0.075, z + s * 0.045], [0.352, y + 0.03, z + s * 0.045], 0.009, 6), ayr.boru([0.448, y - 0.075, z + s * 0.045], [0.448, y + 0.03, z + s * 0.045], 0.009, 6); } };
    makas(ON_AKS, 0.60, 0.560, 3); makas(ARKA_AKS, 0.70, 0.585, 5);
    if (L > 0) { ayr.ayar('#3c4046', M.SATEN); ayr.boru([0.500, 0.40, ON_AKS - 0.13], [0.470, 0.73, ON_AKS - 0.20], 0.030, az ? 6 : 14); ayr.ayar('#8e949a', M.ALU); ayr.boru([0.470, 0.70, ON_AKS - 0.19], [0.462, 0.82, ON_AKS - 0.215], 0.014, az ? 5 : 10); }
    // akslar: ön kiriş, arka kovan, fren tamburu
    ayr.ayar('#2f3236', M.SATEN); if (L > 0) { pk(ayr, 0.358, 0.442, 0.415, 0.552, ON_AKS - 0.060, ON_AKS + 0.060, 0.006); pk(ayr, 0.358, 0.442, 0.470, 0.560, ARKA_AKS - 0.060, ARKA_AKS + 0.060, 0.006); } // yay oturakları
    ayr.ayar('#232528', M.SATEN); pk(ayr, -0.001, 0.62, 0.335, 0.425, ON_AKS - 0.045, ON_AKS + 0.045, 0.010); pk(ayr, 0.60, 0.70, 0.340, 0.500, ON_AKS - 0.05, ON_AKS + 0.05, 0.012); ayr.boru([0, R_TEKER, ARKA_AKS], [0.615, R_TEKER, ARKA_AKS], 0.072, [6, 8, 18][L], 0.060);
    const tm = az ? 10 : 24; ayr.ayar('#1f2023', M.DOKULU); torna(ayr, [[[0.690, 0.0], [0.690, 0.165]], [[0.690, 0.165], [0.800, 0.165]]], tm, new THREE.Matrix4().makeTranslation(0, R_TEKER, ON_AKS)); torna(ayr, [[[0.590, 0], [0.590, 0.185]], [[0.590, 0.185], [0.680, 0.185]]], tm, new THREE.Matrix4().makeTranslation(0, R_TEKER, ARKA_AKS));
    if (L === 2) { ayr.ayar('#2a2c30', M.SATEN); for (const z of [ARKA_AKS + 0.20]) { ayr.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.11, 18).rotateX(Math.PI / 2).translate(0.270, 0.52, z)); ayr.geo(new THREE.CylinderGeometry(0.084, 0.084, 0.014, 18).rotateX(Math.PI / 2).translate(0.270, 0.52, z)); ayr.boru([0.270, 0.52, z - 0.05], [0.270, 0.44, ARKA_AKS + 0.03], 0.014, 8); } }
    // arka çamurluk: iki tekeri örten yay, askısı, lastik paçalık
    { const n = [5, 8, 22][L], r0 = 0.498; ayr.ayar('#17181a', M.DOKULU); yuzeyOr(ayr, n + 1, 4, (r, c) => { const f = lerp(-1.25, 1.42, r / n), q = r0 + [0, 0.012, 0.012, 0][c]; return [[0.585, 0.585, 1.085, 1.085][c], R_TEKER + Math.cos(f) * q, ARKA_AKS - Math.sin(f) * q]; }, { kapali: true, uc: true });
      if (L > 0) { ayr.ayar('#232528', M.SATEN); for (const f of [-0.75, 0.75]) ayr.boru([0.43, 0.80, ARKA_AKS - Math.sin(f) * 0.52], [0.90, R_TEKER + Math.cos(f) * 0.520, ARKA_AKS - Math.sin(f) * 0.520], 0.014, 6); }
      const zp = ARKA_AKS - 0.520; ayr.ayar('#101112', M.LASTIK); pk(ayr, 0.600, 1.075, 0.215, 0.545, zp - 0.012, zp, 0.003); if (L > 0) { ayr.ayar('#2b2d30', M.SATEN); pk(ayr, 0.590, 1.085, 0.520, 0.560, zp - 0.018, zp + 0.004, 0.004); ayr.ayar('#c9c5b8', M.LASTIK); pk(ayr, 0.660, 1.015, 0.300, 0.330, zp - 0.0145, zp - 0.011, 0.001); } }
    // arka stop grubu: kutu, üç renkli cam, koruma teli; tampon ve yansıtıcı
    { const z = -3.945, y0 = 0.800, y1 = 0.930; ayr.ayar('#141517', M.DOKULU); ayr.yKutu(0.830, (y0 + y1) / 2, z + 0.036, 0.420, y1 - y0 + 0.018, 0.074, 0.014, az ? 1 : 3); if (L > 0) pk(ayr, 0.62, 0.68, y1, 1.02, z + 0.02, z + 0.05);
      for (const [x0, x1, r, k] of [[0.745, 0.905, '#c40d12', K.STOP], [0.912, 1.028, '#ef8a1a', K.SOL], [0.632, 0.738, '#ecebe4', K.GERI]]) { ayr.ayar(r, M.LENS, k); ayr.yKutu((x0 + x1) / 2, (y0 + y1) / 2, z - 0.004, x1 - x0, y1 - y0 - 0.012, 0.030, 0.012, az ? 1 : 4); if (L === 2) { ayr.ayar(new THREE.Color(r).multiplyScalar(0.62).getStyle(), M.LENS, k); for (let q = 1; q < 5; q++) ayr.kutu(x0 + 0.012, x1 - 0.012, y0 + 0.006 + q * 0.0235, y0 + 0.0085 + q * 0.0235, z - 0.0205, z - 0.018); } }
      if (L === 2) { ayr.ayar('#2a2c2f', M.SATEN); for (const y of [y0 + 0.030, y0 + 0.100]) kivrik(ayr, [[0.626, y, z + 0.03], [0.628, y, z - 0.030], [0.66, y, z - 0.042], [1.00, y, z - 0.042], [1.032, y, z - 0.030], [1.034, y, z + 0.03]], 0.0042, 15, 5); for (const x of [0.70, 0.83, 0.96]) ayr.boru([x, y0 - 0.002, z - 0.042], [x, y1 + 0.002, z - 0.042], 0.0040, 6); }
      stopNoktalari.push({ x: 0.825, y: 0.865, z: z - 0.03 }, { x: -0.825, y: 0.865, z: z - 0.03 });
      ayr.ayar('#2a2c30', M.SATEN); pk(ayr, 0.360, 0.430, 0.500, 0.760, -3.850, -3.780, 0.008); // darbe barının kolu
      for (let q = 0; q < 6; q++) { ayr.ayar(q % 2 ? '#e8e5da' : '#c3161b', M.LENS); ayr.kutu(0.06 + q * 0.165, 0.06 + (q + 1) * 0.165, 0.495, 0.550, -3.9225, -3.919); } }
    // yan koruma demirleri (deponun arkasında kalan boşluk)
    if (L > 0) { ayr.ayar('#a9adb0', M.ALU_MAT); for (const y of [0.560, 0.745]) pk(ayr, 1.025, 1.055, y, y + 0.085, -1.385, -0.300, 0.006); ayr.ayar('#2a2c30', M.SATEN); for (const z of [-1.24, -0.45]) { pk(ayr, 0.995, 1.025, 0.550, 0.985, z - 0.025, z + 0.025, 0.004); pk(ayr, 0.43, 1.02, 0.940, 0.990, z - 0.025, z + 0.025, 0.004); } }
  });
  ayr.ayar('#2a2c30', M.SATEN); pk(ayr, -1.060, 1.060, 0.470, 0.575, -3.920, -3.835, 0.010); // arka darbe barı
  // orta hat: diferansiyel, kardan, şanzıman ve motor bloğu, travers borular
  { const g = [6, 10, 22][L], T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z); ayr.ayar('#26282b', M.SATEN); ayr.geo(new THREE.SphereGeometry(0.165, g, Math.max(4, g >> 1)), T(0, R_TEKER, ARKA_AKS - 0.02)); ayr.boru([0, R_TEKER + 0.02, ARKA_AKS + 0.10], [0, 0.470, ARKA_AKS + 0.30], 0.095, g, 0.055);
    if (L > 0) { ayr.ayar('#3a3d42', M.SATEN); ayr.boru([0, 0.472, ARKA_AKS + 0.30], [0, 0.600, 0.35], 0.040, az ? 7 : 16); ayr.ayar('#6b7076', M.ALU_MAT); for (const [y, z] of [[0.474, ARKA_AKS + 0.32], [0.598, 0.33]]) ayr.geo(new THREE.SphereGeometry(0.058, az ? 7 : 14, az ? 5 : 9), T(0, y, z)); ayr.ayar('#2b2d31', M.SATEN); for (const z of [-3.70, -2.75, -1.15, -0.20, 0.72]) pk(ayr, -0.37, 0.37, 0.765, 0.875, z - 0.035, z + 0.035, 0.006); }
    ayr.ayar('#2c2e31', M.DOKULU); ayr.yKutu(0, 0.640, 0.62, 0.34, 0.34, 0.58, 0.07, az ? 1 : 4); ayr.yKutu(0, 0.690, 1.50, 0.56, 0.46, 1.25, 0.07, az ? 1 : 3); ayr.ayar('#1a1b1d', M.DOKULU); pk(ayr, -0.56, 0.56, 0.50, 0.93, 2.62, 2.70); }
  // sol: yakıt deposu; sağ: akü sandığı, hava tüpleri, susturucu
  { const zD = 0.225, w = 0.90; ayr.ayar('#b4b9bd', M.ALU_MAT); ayr.yKutu(0.755, 0.690, zD, 0.460, 0.400, w, 0.085, [2, 3, 4][L]);
    if (L > 0) { ayr.ayar('#2b2d30', M.SATEN); for (const z of [zD - 0.29, zD + 0.29]) { ayr.yKutu(0.755, 0.690, z, 0.468, 0.408, 0.045, 0.088, az ? 2 : 4); pk(ayr, 0.43, 0.76, 0.86, 0.905, z - 0.022, z + 0.022); } ayr.ayar('#16171a', M.PLASTIK); ayr.geo(new THREE.CylinderGeometry(0.044, 0.048, 0.055, az ? 9 : 24).rotateZ(-0.9), new THREE.Matrix4().makeTranslation(0.955, 0.858, zD + 0.12)); }
    ayr.ayar('#191a1d', M.DOKULU); ayr.yKutu(-0.760, 0.700, 0.500, 0.440, 0.330, 0.420, 0.030, az ? 1 : 3); if (L > 0) for (const z of [0.38, 0.62]) pk(ayr, -0.70, -0.42, 0.850, 0.895, z - 0.02, z + 0.02); if (L === 2) { ayr.ayar('#26282b', M.PLASTIK); ayr.yKutu(-0.760, 0.868, 0.500, 0.456, 0.030, 0.436, 0.010, 2); ayr.ayar('#7d8287', M.ALU_MAT); for (const z of [0.38, 0.62]) pk(ayr, -0.990, -0.980, 0.790, 0.880, z - 0.012, z + 0.012, 0.002); }
    if (L > 0) { for (const x of [-0.60, -0.88]) { const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0.720, -0.05); ayr.ayar('#2c3f4c', [0.5, 0.2]); torna(ayr, [[[-0.27, 0], [-0.262, 0.06], [-0.235, 0.105], [-0.215, 0.115], [0.215, 0.115], [0.235, 0.105], [0.262, 0.06], [0.27, 0]]], az ? 9 : 20, m); if (L === 2) { ayr.ayar('#1c1d1f', M.SATEN); for (const z of [-0.17, 0.07]) torna(ayr, [[[z - 0.016, 0.1175], [z + 0.016, 0.1175]]], 20, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0.720, -0.0)); } }
      ayr.ayar('#1c1d1f', M.SATEN); pk(ayr, -0.95, -0.43, 0.835, 0.880, -0.21, -0.16); pk(ayr, -0.95, -0.43, 0.835, 0.880, 0.06, 0.11);
      const m = new THREE.Matrix4().makeTranslation(-0.735, 0.700, 0.955); ayr.ayar('#7c7f82', [0.5, 0.75]); torna(ayr, [[[-0.225, 0], [-0.225, 0.100]], [[-0.225, 0.100], [-0.215, 0.115], [0.215, 0.115], [0.225, 0.100]], [[0.225, 0.100], [0.225, 0]]], az ? 9 : 24, m); ayr.ayar('#5d5f62', [0.5, 0.7]); kivrik(ayr, [[-0.52, 0.70, 0.955], [-0.46, 0.70, 0.96], [-0.33, 0.69, 1.05], [-0.28, 0.66, 1.25]], 0.032, az ? 6 : 16, az ? 6 : 12); kivrik(ayr, [[-0.940, 0.69, 0.955], [-0.985, 0.68, 0.950], [-1.000, 0.63, 0.930], [-1.005, 0.520, 0.915]], 0.030, az ? 6 : 14, az ? 6 : 12); ayr.ayar('#060606', M.SIYAH); ayr.geo(new THREE.CircleGeometry(0.025, 12).rotateX(Math.PI / 2).translate(-1.005, 0.5195, 0.915)); } }
  // yedek teker: arkada şasinin altında yatık
  if (L > 0) { ayr.ekle(tekerYigini(Math.min(L, 1)), new THREE.Matrix4().makeRotationZ(-Math.PI / 2).setPosition(0, 0.600, -3.130)); ayr.ayar('#26282b', M.SATEN); ayr.boru([0, 0.46, -3.13], [0, 0.78, -3.13], 0.014, 6); pk(ayr, -0.10, 0.10, 0.462, 0.480, -3.16, -3.10); }

  // ============================ KASA ============================
  const tahta = (i) => AHSAP[Math.floor(rast(i * 3.7) * AHSAP.length)], AH = [0.62, 0];
  { const X = KASA.x, y0 = KASA.y, yk1 = KASA.y + KASA.kapak, yT = KASA.kafes, XI = X + 0.0035, zA = KASA.z0, zO = KASA.z1;
    // taban tahtaları, enine kirişler, ön ve arka alın
    if (L > 0) for (let i = 0; i < 10; i++) { ayr.ayar(tahta(i), AH); const w = 2 * X / 10, x = -X + i * w; pk(ayr, x + 0.0015, x + w - 0.0015, y0 - 0.035, y0, zA - 0.002, zO + 0.002, 0.002); } else { ayr.ayar(AHSAP[0], AH); ayr.kutu(-X, X, y0 - 0.035, y0, zA, zO); }
    ayr.ayar('#1a1b1d', M.DOKULU); yuz(ayr, [-X, y0 - 0.036, zA], [X, y0 - 0.036, zA], [X, y0 - 0.036, zO], [-X, y0 - 0.036, zO], [0, -1, 0]);
    if (L > 0) { ayr.ayar('#2b2d31', M.SATEN); for (let i = 0; i < 11; i++) { const z = 0.86 - i * 0.466; pk(ayr, -X - 0.002, X + 0.002, 1.015, y0 - 0.036, z - 0.030, z + 0.030, 0.004); } }
    ikiz(() => { // kenar kirişi: ipin bağlandığı U profil
      ayr.ayar('#2b2d31', M.SATEN); pk(ayr, X + 0.003, 1.160, 1.092, 1.120, -3.955, 1.055, 0.004); pk(ayr, X + 0.003, 1.160, 1.012, 1.034, -3.955, 1.055, 0.004); pk(ayr, X + 0.003, X + 0.045, 1.030, 1.095, -3.955, 1.055, 0.004);
      for (const z of [0.52, -0.90, -2.10, -3.40]) { ayr.ayar('#e8932a', M.LENS, K.PLAKA); if (L > 0) ayr.yKutu(1.148, 1.063, z, 0.020, 0.030, 0.085, 0.006, az ? 1 : 2); }
      const kap = [[-1.406, 0.976], [-3.886, -1.494]];
      kap.forEach(([za, zb], q) => {
        // kapak: oluklu sac (boyalı), kenar çerçevesi, içi tahta
        const PR = L === 2 ? [[1.112, y0 + 0.030]] : [[1.122, y0 + 0.030], [1.122, yk1 - 0.024]]; if (L > 0) { const nk = az ? 3 : 5, a = 0.490 / nk; PR.length = 1; PR[0][0] = 1.112; for (let k = 0; k < nk; k++) { const y = y0 + 0.045 + k * a; PR.push([1.112, y], [1.129, y + 0.014], [1.129, y + a - 0.036], [1.112, y + a - 0.022]); } PR.push([1.112, yk1 - 0.024]); }
        for (let k = 0; k < PR.length - 1; k++) { const [xa, ya] = PR[k], [xb, yb] = PR[k + 1], l = Math.hypot(xb - xa, yb - ya); yuz(boya, [xa, ya, za + 0.03], [xa, ya, zb - 0.03], [xb, yb, zb - 0.03], [xb, yb, za + 0.03], [(yb - ya) / l, -(xb - xa) / l, 0]); }
        pk(boya, 1.100, 1.134, y0 + 0.006, y0 + 0.032, za, zb, 0.004); pk(boya, 1.100, 1.134, yk1 - 0.026, yk1 - 0.002, za, zb, 0.004); for (const z of [za, zb - 0.032]) pk(boya, 1.100, 1.1345, y0 + 0.006, yk1 - 0.002, z, z + 0.032, 0.004); if (L > 0) pk(boya, 1.110, 1.1345, y0 + 0.02, yk1 - 0.02, (za + zb) / 2 - 0.018, (za + zb) / 2 + 0.018, 0.004);
        for (let k = 0; k < (L ? 3 : 1); k++) { ayr.ayar(tahta(20 + q * 5 + k), AH); const h = (KASA.kapak - 0.008) / (L ? 3 : 1); pk(ayr, XI, 1.101, y0 + 0.004 + k * h, y0 + 0.002 + (k + 1) * h, za + 0.004, zb - 0.004, 0.002); }
        // kafes: çelik ayaklar (boyalı), yatay tahtalar, üst kuşak
        const n = 4; for (let i = 0; i < n; i++) { const z = lerp(za + 0.03, zb - 0.03, i / (n - 1)); pk(boya, 1.107, 1.136, yk1 - 0.045, yT - 0.002, z - 0.021, z + 0.021, 0.004); if (L === 2) { ayr.ayar('#c9ccce', M.ALU_MAT); for (const y of [1.79, 1.97, 2.15]) ayr.kutu(1.135, 1.1405, y - 0.0065, y + 0.0065, z - 0.0065, z + 0.0065); } }
        for (let k = 0; k < 3; k++) { ayr.ayar(tahta(40 + q * 7 + k), AH); const y = 1.745 + k * 0.180, e = rast(q * 9 + k) * 0.008; pk(ayr, XI, 1.1065, y, y + 0.092, za + 0.004 + e, zb - 0.010 + e, 0.003); }
        ayr.ayar(tahta(60 + q), AH); pk(ayr, XI, 1.1065, yT - 0.040, yT - 0.003, za, zb, 0.003);
        // menteşe ve kilit
        if (L > 0) { ayr.ayar('#1c1d20', M.SATEN); for (let i = 0; i < 4; i++) { const z = lerp(za + 0.22, zb - 0.22, i / 3); pk(ayr, 1.128, 1.1405, y0 + 0.004, y0 + 0.115, z - 0.020, z + 0.020, 0.003); if (L === 2) ayr.boru([1.142, y0 + 0.006, z - 0.045], [1.142, y0 + 0.006, z + 0.045], 0.010, 9); }
          for (const [z, s] of [[za + 0.075, -1], [zb - 0.075, 1]]) { ayr.ayar('#8b8f93', M.ALU_MAT); pk(ayr, 1.130, 1.1415, yk1 - 0.105, yk1 - 0.062, z - 0.045, z + 0.045, 0.003); if (L === 2) { ayr.ayar('#1a1b1d', M.SATEN); ayr.boru([1.146, yk1 - 0.084, z - s * 0.030], [1.146, yk1 - 0.084, z + s * 0.085], 0.0075, 8); ayr.boru([1.146, yk1 - 0.084, z - s * 0.030], [1.149, yk1 - 0.165, z - s * 0.040], 0.0070, 8); } } }
      });
      // direkler: ön köşe, orta, arka köşe
      pk(boya, 1.052, 1.137, 1.122, yk1 + 0.012, zO + 0.004, zO + 0.056, 0.005); pk(boya, XI, 1.137, 1.121, yk1 + 0.012, -1.487, -1.413, 0.005); pk(boya, 1.052, 1.137, 1.122, yk1 + 0.012, zA - 0.057, zA - 0.004, 0.005);
      pk(boya, 1.092, 1.136, yk1, yT, zO + 0.006, zO + 0.050, 0.004); pk(boya, 1.092, 1.136, yk1, yT, zA - 0.050, zA - 0.006, 0.004);
    });
    if (L > 0) for (const s of [1, -1]) for (const zz of KAMYON_HALAT.z) { const z = zz[s < 0 ? 0 : 1]; ayr.ayar('#8b8f93', M.ALU_MAT); ayr.boru([s * 1.158, 1.062, z], [s * 1.186, 1.062, z], 0.0065, az ? 5 : 8); ayr.boru([s * 1.186, 1.056, z], [s * 1.190, 1.100, z], 0.0060, az ? 5 : 8); } // ip kancaları
    // ön duvar ve arka kapak: sac alt, tahta kafes üst
    for (const [z, s] of [[zO + 0.004, 1], [zA - 0.004, -1]]) { const B = (x0, x1, ya, yb, a, b, Y = ayr, k = 0.003) => pk(Y, x0, x1, ya, yb, z + s * a, z + s * b, k), xk = 1.050;
      for (let k = 0; k < (L ? 3 : 1); k++) { ayr.ayar(tahta(70 + s * 4 + k), AH); const h = (KASA.kapak - 0.008) / (L ? 3 : 1); B(-xk, xk, y0 + 0.004 + k * h, y0 + 0.002 + (k + 1) * h, 0, 0.018); }
      B(-xk, xk, y0 + 0.004, yk1 - 0.002, 0.0185, 0.030, boya); B(-xk, xk, y0 + 0.004, y0 + 0.034, 0.028, 0.046, boya); B(-xk, xk, yk1 - 0.030, yk1 - 0.002, 0.028, 0.046, boya); if (L > 0) for (const x of [-xk + 0.018, -0.35, 0.35, xk - 0.018]) B(x - 0.018, x + 0.018, y0 + 0.004, yk1 - 0.002, 0.028, 0.0455, boya);
      for (let i = 0; i < (L ? 4 : 2); i++) { const x = L ? lerp(-0.84, 0.84, i / 3) : i ? 0.7 : -0.7; B(x - 0.021, x + 0.021, yk1 - 0.05, yT - 0.002, 0.020, 0.0465, boya, 0.004); }
      for (let k = 0; k < 3; k++) { ayr.ayar(tahta(90 + s * 5 + k), AH); const y = 1.745 + k * 0.180; B(-1.088, 1.088, y, y + 0.092, 0.001, 0.0195); } ayr.ayar(tahta(99 + s), AH); B(-1.088, 1.088, yT - 0.040, yT - 0.003, 0.001, 0.0195); }
    // arka kapağın süsü (el boyaması baklavalar), menteşeleri, zincirleri; plaka
    { const z = zA - 0.0355; if (L > 0) for (const [xc, w] of [[0, 0.62], [-0.70, 0.62], [0.70, 0.62]]) { ayr.ayar(KREM, [0.5, 0]); const yo = y0 + KASA.kapak / 2, D = (x, a, b, r, dz) => { ayr.ayar(r, [0.5, 0]); yuz(ayr, [x - a, yo, z - dz], [x, yo - b, z - dz], [x + a, yo, z - dz], [x, yo + b, z - dz], [0, 0, -1]); };
        ayr.kutu(xc - w / 2 + 0.012, xc + w / 2 - 0.012, yo - 0.135, yo + 0.135, z, z + 0.004); for (const q of [-1, 0, 1]) { D(xc + q * 0.185, 0.088, 0.118, '#a8262a', 0.0006); D(xc + q * 0.185, 0.062, 0.083, '#e9bf49', 0.0012); D(xc + q * 0.185, 0.036, 0.048, '#2c5f86', 0.0018); } }
      if (L > 0) for (const x of [-0.86, -0.30, 0.30, 0.86]) { ayr.ayar('#1c1d20', M.SATEN); pk(ayr, x - 0.022, x + 0.022, y0 - 0.02, y0 + 0.115, zA - 0.062, zA - 0.048, 0.003); if (L === 2) ayr.boru([x - 0.05, y0 - 0.004, zA - 0.062], [x + 0.05, y0 - 0.004, zA - 0.062], 0.011, 10); }
      if (L > 0) for (const s of [1, -1]) { ayr.ayar('#8b8f93', M.ALU_MAT); pk(ayr, s * 0.955, s * 1.080, yk1 - 0.105, yk1 - 0.068, zA - 0.064, zA - 0.050, 0.003); }
      if (L === 2) for (const s of [1, -1]) { ayr.ayar('#85898d', M.ALU_MAT); const p0 = [s * 1.095, yk1 - 0.02, zA - 0.066], p1 = [s * 0.905, y0 + 0.075, zA - 0.066], nz = 11; for (let i = 0; i < nz; i++) { const P = (t) => [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t) - 0.085 * Math.sin(t * Math.PI), p0[2]], a = P(i / nz), b = P((i + 1) / nz), m = new THREE.Matrix4().makeRotationZ(Math.atan2(b[1] - a[1], b[0] - a[0])).multiply(new THREE.Matrix4().makeRotationX(i % 2 ? Math.PI / 2 : 0.15)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]); ayr.geo(new THREE.TorusGeometry(0.0175, 0.0040, 4, 7).scale(1.5, 0.8, 1), m); } }
      ayr.ayar('#2b2d31', M.SATEN); pk(ayr, -1.160, 1.160, 1.012, 1.118, zA - 0.056, zA - 0.004, 0.005); plakaYerleri.push({ x: 0, y: 0.930, z: zA - 0.066, arka: true }); ayr.ayar('#0b0c0d', M.SIYAH); ayr.yKutu(0, 0.930, zA - 0.054, 0.535, 0.128, 0.022, 0.006, az ? 1 : 2); pk(ayr, -0.10, 0.10, 0.985, 1.02, zA - 0.05, zA - 0.03); ayr.ayar('#fff6e0', M.LED, K.PLAKA); ayr.kutu(-0.09, 0.09, 0.996, 1.002, zA - 0.078, zA - 0.056); }
  }

  // ============================ AYNALAR ============================
  // Boru ayaklarla kabine bağlı; üstte büyük düz ayna (gerçek yansıma), altında geniş açılı küçük ayna. Sağdaki biraz geride: sürücünün gözünden direğin arkasında kalmasın
  const AYNA_Z = (s) => (s > 0 ? aynaZ(GOZ, 1.235, 44) : 2.600);
  if (!sade) for (const s of [1, -1]) {
    const c = [s * 1.235, 1.815, AYNA_Z(s)]; yanAynalar.push(yanAynaKur({ boya, ayr, s, c, kok: null, goz: GOZ, w: 0.190, h: 0.350, az, kabuk: ['#16171a', M.PLASTIK], sinyal: false, kose: 0.42, derin: 0.075 }));
    const c2 = [s * 1.235, 1.520, c[2] + 0.005]; yanAynaKur({ boya, ayr, s, c: c2, kok: null, goz: GOZ, w: 0.185, h: 0.150, az: true, kabuk: ['#16171a', M.PLASTIK], sinyal: false, kose: 0.42, derin: 0.065 });
  } else for (const s of [1, -1]) { ayr.ayar('#16171a', M.PLASTIK); const z = AYNA_Z(s); ayr.kutu(s * 1.140, s * 1.330, 1.64, 1.99, z, z + 0.065); ayr.kutu(s * 1.145, s * 1.325, 1.45, 1.59, z, z + 0.060); ayr.ayar('#a9b4c0', M.KROM); ayr.dortgen([s * 1.235 - 0.085, 1.65, z - 0.001], [s * 1.235 - 0.085, 1.98, z - 0.001], [s * 1.235 + 0.085, 1.98, z - 0.001], [s * 1.235 + 0.085, 1.65, z - 0.001], [0, 0, -1]); }
  if (L > 0) for (const s of [1, -1]) { const z = AYNA_Z(s) + 0.062, n = az ? 8 : 22, g = az ? 5 : 8, y2 = (r) => ({ p: [s * r.p[0], r.p[1], r.p[2]], n: [s * r.n[0], r.n[1], r.n[2]] }), a = y2(yanN(2.655, 2.150)), b = y2(yanN(2.690, 1.340)); ayr.ayar('#17181a', M.SATEN);
    kivrik(ayr, [otele(a, -0.004), otele(a, 0.050), [s * 1.170, 2.110, z - 0.02], [s * 1.232, 2.060, z], [s * 1.240, 1.95, z], [s * 1.240, 1.60, z], [s * 1.232, 1.440, z], [s * 1.165, 1.375, z - 0.02], otele(b, 0.040), otele(b, -0.004)], 0.0115, n, g, 0.3);
    if (L === 2) { ayr.ayar('#101113', M.PLASTIK); for (const r of [a, b]) ayr.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.012, 16), new THREE.Matrix4().compose(new THREE.Vector3(...otele(r, 0.005)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r.n)), new THREE.Vector3(1, 1, 1))); for (const y of [1.90, 1.73, 1.52]) ayr.yKutu(s * 1.238, y, z - 0.006, 0.040, 0.050, 0.036, 0.008, 2); } }

  // ============================ PLAKALAR ============================
  if (sade) { ayr.ayar('#eeece4', M.PLASTIK); for (const { x, y, z, arka } of plakaYerleri) { const d = arka ? -1 : 1; ayr.kutu(x - 0.25, x + 0.25, y - 0.055, y + 0.055, Math.min(z, z + d * 0.003), Math.max(z, z + d * 0.003)); } }
  const plakaGeo = sade ? null : (() => { const P = [], N = [], U = []; for (const { x, y, z, arka } of plakaYerleri) { const e = arka ? -1 : 1, a = [x - e * 0.25, y - 0.055, z], b = [x + e * 0.25, y - 0.055, z], c = [x + e * 0.25, y + 0.055, z], d = [x - e * 0.25, y + 0.055, z]; P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) N.push(0, 0, e); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeBoundingSphere(); return g; })();

  // ============================ İÇ MEKÂN ============================
  const korunan = new Set(), icKontur = new Map(), icPlan = (y) => { const k = Math.round(y * 200); let r = icKontur.get(k); if (!r) icKontur.set(k, r = kontur(k / 200).map((q) => [q[0] - q[2] * 0.035, q[1] - q[3] * 0.035])); return r; };
  const duvarX = (z, y) => { const A = icPlan(Math.max(0.95, Math.min(2.34, y))); let x = 0.3; for (let i = 0; i < SUT[0] + SUT[1] + SUT[2]; i++) { const a = A[i], b = A[i + 1]; if (z <= a[1] && z >= b[1]) { x = lerp(a[0], b[0], (a[1] - z) / (a[1] - b[1] || 1)); break; } if (z < b[1]) x = b[0]; } return x; };
  const belY = (z) => lerp(1.500, 1.405, Math.min(1, Math.max(0, (z - 1.605) / 1.095))) - 0.004, onIcZ = (x, y) => { const r = onN(x, y); return r.p[2] - 0.035 * r.n[2]; };
  const DOSEME = '#2b3138', DOSEME_ORTA = '#4b6076', DIKIS = '#7e8b97';
  const tokaSil = (B) => { const kal = []; for (let i = 0; i < B.P.length / 3; i += 3) { let d = true; for (let k = i; k < i + 3; k++) if (Math.abs(B.P[k * 3]) > 0.064 || Math.abs(B.P[k * 3 + 2] - 1.62) > 0.018 || B.P[k * 3 + 1] < Y_TABAN + 0.34 || B.P[k * 3 + 1] > Y_TABAN + 0.40) d = false; if (!d) kal.push(i, i + 1, i + 2); } for (const [k, n] of [['P', 3], ['N', 3], ['C', 3], ['K', 1], ['R', 2], ['S', 1], ['MZ', 1]]) if (B[k]) B[k] = kal.flatMap((v) => B[k].slice(v * n, v * n + n)); }; // dar bankta dört toka üst üste biniyordu
  const icm = icMekanKur({
    sec, sade, mobil, az, grup, korunan, ic, ayr, ayrM, lamba, uSabit, ad: 'kamyon', yanAynalar,
    cfg: {
      goz: GOZ, yTaban: Y_TABAN, zCamAlt: 2.845, camTabanY: () => 1.478, duvarX, yBel: belY, zKapiArka: 1.52, zZeminArka: 1.235, yTavan: 2.415, zOnCamUst: 2.68, onCamY: (z) => 1.505 + (2.885 - z) / 0.19 * 0.825,
      direksiyonR: 0.225, direksiyonIleri: 0.47, direksiyonAsagi: 0.425, kolonEgim: 0.64, torpidoAsagi: 0.455, torpidoDerin: 0.17, havuz: { z: 2.62, x: 0.78 }, maxKmh: 140, maxRpm: 3500, tekSira: true, tutamakYok: true, aynaYok: true, konsolYok: true, koltukX: [GOZ[0]], koltukEgim: -0.13, koltukYuksek: 0.13, sirtBoy: 0.62,
      tema: { stil: 'ticari', gosterge: 'analog', orta: 'tablet', kadran: 'klasik', vites: 'manuel', duzTaban: false, kulakcik: false, vurgu: '#c9ced3', ortam: null, dikis: DIKIS, koltukYan: DOSEME, koltukOrta: DOSEME_ORTA, koltukOrtaMalz: [[0.9, 0], MALZ.KUMAS], desen: null, tavan: '#c3c0b6', torpido: '#2e3033', torpidoOrta: '#3a3c40', torpidoAlt: '#424449', sert: '#27292c', hali: '#232427', kumas: '#4c5b69', sus: ['#6b4b34', [0.42, 0], MALZ.AHSAP], kolcak: '#26282b', paspas: '#111213' },
    },
    arka: (_, kok) => {
      { const { c, w, h } = kok.ekranYer.g, hw = w / 2 + 0.022, yU = Math.max(c.y + h / 2 + 0.030, kok.olcu.yD + 0.014), P = ic.P; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - c.z - 0.012) < 1e-5 && Math.abs(P[i + 1] - yU) < 1e-5 && Math.abs(Math.abs(P[i] - GOZ[0]) - hw - 0.010) < 1e-5) { P[i] -= Math.sign(P[i] - GOZ[0]) * 0.018; P[i + 1] -= 0.016; } } // gösterge siperliğinin arkasındaki koyu yüz yuvarlak köşelerden taşmasın
      const cz = 1, tepe = (z) => lerp(1.205, 1.270, Math.min(1, Math.max(0, (z - 1.25) / 1.3))), yari = (z) => lerp(0.215, 0.262, Math.min(1, Math.max(0, (z - 1.25) / 1.3)));
      // ön camın dibi: torpidonun ön kenarından cam fitiline
      { const n = az ? 8 : 26, S = []; for (let i = 0; i <= n; i++) { const x = lerp(-0.90, 0.90, i / n); S.push([x, onIcZ(x, 1.50) + 0.012]); } ic.ayar('#1d1f22', M.DOKULU); for (let i = 0; i < n; i++) yuz(ic, [S[i][0], 1.480, Math.min(2.79, S[i][1] - 0.01)], [S[i + 1][0], 1.480, Math.min(2.79, S[i + 1][1] - 0.01)], [S[i + 1][0], 1.499, S[i + 1][1]], [S[i][0], 1.499, S[i][1]], [0, 1, 0]); }
      // motor tüneli: lastik kaplı kapak, iki yanda mandal, arkada çerçeve
      { const n = az ? 5 : 14, KS = [[-1, 0], [-1, 0.72], [-0.955, 0.90], [-0.86, 0.985], [-0.5, 1.0], [0.5, 1.0], [0.86, 0.985], [0.955, 0.90], [1, 0.72], [1, 0]], zz = (r) => lerp(1.238, 2.72, r / n); ic.ayar('#2a2c2f', M.DOKULU);
        yuzeyOr(ic, n + 1, KS.length, (r, c) => { const z = zz(r), [a, b] = KS[c]; return [a * yari(z), lerp(Y_TABAN - 0.002, tepe(z), b), z]; }, { bak: [0, 3, 1.9] }); if (!az) { ic.ayar('#1b1c1f', M.LASTIK); for (let q = 0; q < 7; q++) { const z0 = 1.42 + q * 0.105; ic.yKutu(0, tepe(z0) + 0.001, z0, yari(z0) * 1.40, 0.006, 0.030, 0.0025, 1); } for (const s of [1, -1]) for (const z of [1.62, 2.28]) { ic.ayar('#8e9398', M.SATEN); ic.yKutu(s * (yari(z) + 0.003), tepe(z) - 0.105, z, 0.012, 0.050, 0.026, 0.004, 2); } } }
      // vites kolu (uzun, kıvrık) ve el freni valfi
      { const z = 2.330, y = tepe(z), T = [[0.070, y, z], [0.074, y + 0.12, z - 0.004], [0.105, y + 0.26, z - 0.030], [0.135, y + 0.395, z - 0.058]]; ic.ayar('#141517', M.LASTIK); yuzeyOr(ic, az ? 3 : 6, az ? 8 : 16, (r, c, q = az ? 2 : 5) => { const t = r / q, f = c / (az ? 8 : 16) * Math.PI * 2, R0 = lerp(0.066, 0.017, Math.pow(t, 0.75)) + (az ? 0 : (r % 2 ? 0.004 : 0)); return [0.070 + Math.cos(f) * R0, y - 0.004 + 0.078 * t, z + Math.sin(f) * R0]; }, { kapali: true, uc: 'son' });
        ic.ayar('#9da2a7', M.SATEN); ic.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T.map((p) => new THREE.Vector3(...p))), az ? 6 : 12, 0.0085, az ? 6 : 9, false)); ic.ayar('#17181a', M.DERI); ic.geo(new THREE.SphereGeometry(0.031, az ? 10 : 18, az ? 7 : 11).scale(1, 1.12, 1).translate(0.1375, y + 0.418, z - 0.062));
        if (!az) { const m = new THREE.Matrix4().makeRotationX(-Math.PI / 2 - 0.25).setPosition(0.1383, y + 0.4532, z - 0.0665), cz2 = (a, b, c, d) => ic.geo(new THREE.PlaneGeometry(b - a, d - c).translate((a + b) / 2, (c + d) / 2, 0.0006), m); ic.ayar('#d9dde1', M.PLASTIK); ic.geo(new THREE.CircleGeometry(0.0155, 16), m); ic.ayar('#1a1b1d', M.PLASTIK, K.YOK, MALZ.DUZ); for (const q of [-0.008, 0, 0.008]) cz2(q - 0.0008, q + 0.0008, -0.0085, 0.0085); cz2(-0.008, 0.008, -0.0008, 0.0008); }
        ic.ayar('#1b1c1f', M.PLASTIK); ic.yKutu(0.165, tepe(2.02) + 0.020, 2.020, 0.075, 0.050, 0.130, 0.014, cz); ic.ayar('#b3161b', M.PLASTIK, K.YOK, MALZ.DUZ); ic.boru([0.165, tepe(2.02) + 0.040, 2.035], [0.165, tepe(2.02) + 0.108, 1.995], 0.0095, az ? 6 : 12, 0.0125); }
      // yolcu tarafı: iki kişilik bank; ayaklar (sürücününki de)
      { const B = new Yigin(); B.ince = !az; icYiginHazirla(B); const { kok: bk } = arkaSiraKur(B, { y: Y_TABAN + 0.185, z: 1.545, hw: 0.335, hwSirt: 0.335, sirtBoy: 0.60, oturakBoy: 0.46, egim: -0.13, az, renk: DOSEME, orta: DOSEME_ORTA, ortaMalz: [[0.9, 0], MALZ.KUMAS], dikis: DIKIS, basliklar: [0.165, -0.165], x0: 0.165, ustDaralma: 0.03 }); tokaSil(B); B.ayar('#8f949a', M.SATEN); for (const x of [0.165, -0.165]) for (const q of [0.045, -0.045]) B.boru(...[0.560, 0.645].map((y) => new THREE.Vector3(x + q, y, -0.042).applyMatrix4(bk).toArray()), 0.0065, az ? 4 : 7); ic.ekle(B, new THREE.Matrix4().makeTranslation(-0.590, 0, 0)); ic.ayar('#1e2023', M.PLASTIK); ic.yKutu(-0.590, Y_TABAN + 0.095, 1.735, 0.600, 0.200, 0.400, 0.016, cz); ic.yKutu(GOZ[0], Y_TABAN + 0.060, 1.900, 0.400, 0.125, 0.380, 0.016, cz); }
      // arka duvar: kumaş kaplama, üstünde dar raf, camın iki yanında askı
      { ic.ayar('#565a60', M.KUMAS); ic.yKutu(0, 1.330, 1.247, 1.800, 0.560, 0.018, 0.008, cz); if (!az) { ic.ayar('#3b3e43', M.DERI); for (const x of [-0.6, -0.2, 0.2, 0.6]) ic.kutu(x - 0.002, x + 0.002, 1.06, 1.60, 1.2555, 1.2570); ic.ayar('#1b1c1f', M.PLASTIK); for (const s of [1, -1]) { ic.yKutu(s * 0.66, 2.02, 1.246, 0.034, 0.060, 0.014, 0.005, 2); ic.boru([s * 0.66, 2.005, 1.25], [s * 0.66, 1.995, 1.285], 0.006, 8); } } }
      // tavan rafı: ön camın üstünde boydan boya, önü açık gözler
      { ic.ayar('#a5a299', M.PLASTIK); const zA = 2.245, zB = 2.470; ic.yKutu(0, 2.335, (zA + zB) / 2, 1.560, 0.016, zB - zA, 0.006, cz); ic.yKutu(0, 2.362, zA + 0.008, 1.560, 0.050, 0.014, 0.005, cz); ic.yKutu(0, 2.395, zB - 0.006, 1.560, 0.130, 0.012, 0.004, cz); for (const x of [-0.775, -0.26, 0.26, 0.775]) ic.yKutu(x, 2.395, (zA + zB) / 2, 0.014, 0.130, zB - zA, 0.005, cz); if (!az) { ic.ayar('#111214', M.PLASTIK); ic.yKutu(0.02, 2.385, zA + 0.055, 0.190, 0.052, 0.110, 0.006, 2); ic.ayar('#ffb347', M.LED, K.IC); ic.kutu(-0.03, 0.05, 2.380, 2.392, zA - 0.0012, zA + 0.001); } }
      // nazar boncuğu: güneşliğin ortasından sarkar
      if (!az) { const x = -0.055, z = 2.665; ic.ayar('#d8d4c8', M.KUMAS); ic.boru([x, 2.440, z], [x, 2.224, z], 0.0012, 5); const D = (r, renk2, dz) => { ic.ayar(renk2, [0.15, 0], K.YOK, MALZ.DUZ); for (const k of [1, -1]) ic.geo(new THREE.CircleGeometry(r, 14).rotateY(k > 0 ? 0 : Math.PI).translate(x, 2.203, z + k * dz)); }; ic.ayar('#1b3f9c', [0.12, 0], K.YOK, MALZ.DUZ); ic.geo(new THREE.SphereGeometry(0.023, 14, 8).scale(1, 1, 0.32).translate(x, 2.203, z)); D(0.0145, '#f2f4f5', 0.0078); D(0.0092, '#5fb4dc', 0.0084); D(0.0042, '#0b0c10', 0.0090); }
    },
  });

  // ============================ TEKERLEKLER ============================
  const yerler = [[IZ_ON, ON_AKS, 1], [-IZ_ON, ON_AKS, -1], [IZ_IC, ARKA_AKS, 1], [IZ_DIS, ARKA_AKS, -1], [-IZ_DIS, ARKA_AKS, 1], [-IZ_IC, ARKA_AKS, -1]], onlar = [], tekerler = [], ty = tekerYigini(L); let tekerM = null, tekerOfsetAyarla;
  if (sade) yerler.forEach(([x, z, w], i) => { if (L === 0 && (i === 2 || i === 5)) return; const m = new THREE.Matrix4().makeTranslation(x, R_TEKER, z); if (w < 0) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); ayr.ekle(ty, m); });
  else {
    const uTek = { value: yerler.map(([, , w]) => new THREE.Vector4(0, 0, 1, w)) }; tekerM = tekerMalzemesi(uTek); // altı teker: gölgelendiricideki dizi boyu değişir, anahtar da
    { const eski = tekerM.onBeforeCompile; tekerM.onBeforeCompile = (sh, r) => { eski(sh, r); sh.vertexShader = sh.vertexShader.replace('uTek[4]', `uTek[${yerler.length}]`); }; tekerM.customProgramCacheKey = () => `agrida-ortak-teker-v1-${yerler.length}`; }
    const im = new THREE.InstancedMesh(ty.geometri({ sabit: true }), tekerM, yerler.length), _m = new THREE.Matrix4(); im.name = 'kamyon_tekerler'; yerler.forEach(([x, z], i) => im.setMatrixAt(i, _m.makeTranslation(x, R_TEKER, z)));
    im.computeBoundingBox(); im.computeBoundingSphere(); im.frustumCulled = false; im.castShadow = !mobil; im.receiveShadow = true; grup.add(im);
    const vG = new THREE.BufferGeometry(), vekil = () => { const m = new THREE.Mesh(vG, tekerM); m.visible = false; m.userData.yaricap = R_TEKER; return m; }; // dönme vekilleri: oyun döngüsü döndürür
    for (const [x, z] of yerler.slice(0, 2)) { const mil = new THREE.Group(); mil.position.set(x, R_TEKER, z); grup.add(mil); const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v); }
    { const v = vekil(); v.position.set(0, R_TEKER, ARKA_AKS); grup.add(v); tekerler.push(v); }
    im.onBeforeRender = () => { const u = uTek.value; for (let i = 0; i < u.length; i++) { u[i].x = i < 2 ? onlar[i].rotation.y : 0; u[i].y = yerler[i][2] * tekerler[Math.min(i, 2)].rotation.x; } };
    tekerOfsetAyarla = (d) => { yerler.forEach(([x, z], i) => im.setMatrixAt(i, _m.makeTranslation(x, R_TEKER + (d[[0, 1, 2, 2, 3, 3][i]] || 0), z))); im.instanceMatrix.needsUpdate = true; };
  }

  // ============================ ÇİZİMLER ============================
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM), ayrMesh = new THREE.Mesh(ayr.geometri(), ayrM); boyaMesh.name = 'kamyon_boya'; ayrMesh.name = 'kamyon_ayrinti'; boyaMesh.castShadow = boyaMesh.receiveShadow = ayrMesh.receiveShadow = true; ayrMesh.castShadow = !mobil; grup.add(boyaMesh, ayrMesh);
  icm.bitir([boya.P, ayr.P]); const ortamListe = [[boyaM, 1], [ayrM, 1]]; let plakaMesh = null; if (icm.malzeme) ortamListe.push([icm.malzeme, 1]);
  if (!sade) {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4), g = new THREE.BufferGeometry(); cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 4)); g.computeBoundingSphere();
    const camMesh = new THREE.Mesh(g, camM); camMesh.name = 'kamyon_cam'; camMesh.renderOrder = 2; plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi)); plakaMesh.name = 'kamyon_plaka'; grup.add(camMesh, plakaMesh); ortamListe.push([camM, 2.0], [tekerM, 1]);
  }
  ortamBagla(boyaMesh, ortamListe); lamba.guncelle({});
  const yuk = kamyonYukKur({ grup, mobil });
  return {
    grup, tekerler, onlar, tekerNoktalari: sade ? undefined : [[IZ_ON, ON_AKS], [-IZ_ON, ON_AKS], [(IZ_IC + IZ_DIS) / 2, ARKA_AKS], [-(IZ_IC + IZ_DIS) / 2, ARKA_AKS]], tekerYaricap: R_TEKER, tekerOfsetAyarla,
    direksiyon: icm.direksiyon, ibreler: icm.ibreler, kabinGoz: icm.kabinGoz, icGorunum: icm.icGorunum, kollariGuncelle: icm.kollariGuncelle, aynalar: icm.aynalar, farNoktalari, spot: { sonum: 1.5, kisa: 70, uzun: 130 }, stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? KAMYON_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) { if (plakaMesh) plakaMesh.material = plakaMalz(String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi); },
    lambalar(durum) { lamba.guncelle(durum); }, farlar(gece) { lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece }); },
    yukKoy: yuk.yukKoy, yukBosalt: yuk.yukBosalt, yukDurum: yuk.yukDurum,
  };
}
