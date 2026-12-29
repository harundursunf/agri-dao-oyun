// Ağrı Caddesi göbeğinin çevresindeki döşeme: kaldırımlar (sokak.js'in kaldırımıyla aynı malzeme, uv ve renk), arkalarının toprağa inen eteği, istasyonun beton önü.
// Yer gobek-veri.js'te (YAN, SAHA). Yol arazinin 0,5 m üstünde çizilir, kaldırım 0,67; avlular ve park yerleri arazi kotundadır.
//   dosemeAgi(zemin, { mobil }) → { ag, yuru: [(x, z) → kot ya da null] }   etekCiz(B)   sahaCiz(B)
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { uz, ara, icinde, duzlem, TIP } from './tutak-ortak.js';
import { YAN, SAHA, ISTASYON, ISTASYON_YUK, ofset } from './gobek-veri.js';

export const UST_KOT = 0.67, YOL = 0.5; // kaldırımın ve yolun arazi üstündeki payı
const UST = [0, 1, 0], rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };
export const sikla = (P, adim) => { const O = [P[0]]; for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.round(uz(P[i - 1], P[i]) / adim)); for (let k = 1; k <= n; k++) O.push(ara(P[i - 1], P[i], k / n)); } return O; };
const boylar = (P) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + uz(P[i - 1], P[i])); return S; };
// çizgiye en yakın nokta: uzaklık ve çizgi boyu
const izdus = (P, S, [x, z]) => { let en = { d: Infinity, s: 0 }; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], dx = b[0] - a[0], dz = b[1] - a[1], m = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / m)), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < en.d) en = { d, s: S[i - 1] + t * Math.sqrt(m), i, t }; } return en; };

// ================= kaldırım =================
const RENK = Object.fromEntries(Object.entries({ ust: '#c6c0b4', bordur: '#dedad0', dis: '#9f998e' }).map(([k, h]) => { const c = new THREE.Color(h); return [k, [c.r, c.g, c.b]]; }));
export function dosemeAgi(zemin, { mobil = false } = {}) {
  const P = [], N = [], C = [], U = [], I = [], kot = ([x, z], h) => [x, zemin.y(x, z) + h, z], yuru = [];
  const kose = (q, n, r, u) => { P.push(...q); N.push(...n); C.push(...r); U.push(...u); return P.length / 3 - 1; };
  const uc = (a, b, c) => { const v = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [A, B, D] = [v(a), v(b), v(c)], e = [0, 1, 2].map((k) => B[k] - A[k]), f = [0, 1, 2].map((k) => D[k] - A[k]), n = [N[a * 3], N[a * 3 + 1], N[a * 3 + 2]], s = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2]; if (Math.abs(s) > 1e-7) I.push(...(s > 0 ? [a, b, c] : [a, c, b])); };
  const dort = (Q, n, r, W) => { const k = Q.map((q, i) => kose(q, n, r, W[i])); uc(k[0], k[1], k[2]); uc(k[0], k[2], k[3]); };
  for (const [ad, { on, arka }] of Object.entries(YAN)) {
    const yan = ad === 'guney' ? 1 : -1, A = sikla(on, mobil ? 5 : 2.4), S = boylar(A), ic = ofset(A, 0.3 * yan), G = sikla(arka, mobil ? 8 : 4), T = ofset(A, 1).map((q, i) => [(q[0] - A[i][0]) * -yan, 0, (q[1] - A[i][1]) * -yan]); // T: yola bakan yön
    for (let i = 1; i < A.length; i++) { // bordürün önü ve ilk 30 cm (taş sırası uv.x = 1…1,155)
      dort([kot(A[i - 1], YOL - 0.06), kot(A[i], YOL - 0.06), kot(A[i], UST_KOT), kot(A[i - 1], UST_KOT)], T[i], RENK.bordur, [[0.5, S[i - 1]], [0.5, S[i]], [0.5, S[i]], [0.5, S[i - 1]]]);
      dort([kot(A[i - 1], UST_KOT), kot(A[i], UST_KOT), kot(ic[i], UST_KOT), kot(ic[i - 1], UST_KOT)], UST, RENK.ust, [[1, S[i - 1]], [1, S[i]], [1.3, S[i]], [1.3, S[i - 1]]]);
    }
    const K = [...ic, ...[...G].reverse()], k0 = P.length / 3; K.forEach((q, i) => { const e = i < ic.length ? { d: 0.3, s: S[i] } : izdus(A, S, q); kose(kot(q, UST_KOT), UST, RENK.ust, [1 + Math.max(0.3, e.d), e.s]); });
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(K.map(([x, z]) => new THREE.Vector2(x, z)), [])) uc(k0 + a, k0 + b, k0 + c);
    for (const [a, b, w] of [[A[0], G[0], -1], [A.at(-1), G.at(-1), 1]]) { const l = uz(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = A[w > 0 ? A.length - 2 : 1], o = [a[0] - m[0], a[1] - m[1]], n = [d[1], 0, -d[0]]; if (n[0] * o[0] + n[2] * o[1] < 0) { n[0] *= -1; n[2] *= -1; } dort([kot(a, 0), kot(b, 0), kot(b, UST_KOT), kot(a, UST_KOT)], n, RENK.dis, [[0.5, 0], [0.5, l], [0.5, l], [0.5, 0]]); } // iki uç kapalı
    const D = [...on, ...[...arka].reverse()], f = (x, z) => (icinde(x, z, D) ? zemin.y(x, z) + UST_KOT : null); f.yer = [...sikla(on, 6), ...sikla(arka, 6)]; for (const q of sikla(on, 6)) { const e = izdus(arka, boylar(arka), q); if (e.d > 9) for (let t = 6; t < e.d; t += 6) { const c = arka[e.i - 1], g = arka[e.i]; f.yer.push(ara(q, ara(c, g, e.t), t / e.d)); } } yuru.push(f);
  }
  const g = new THREE.BufferGeometry(), O = [-4120, zemin.y(-4120, -3112), -3112]; for (let i = 0; i < P.length; i += 3) { P[i] -= O[0]; P[i + 1] -= O[1]; P[i + 2] -= O[2]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
  const oz = { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }, ag = new THREE.Mesh(g, AYAR.malzeme?.('yol', oz, THREE) ?? new THREE.MeshStandardMaterial({ ...oz, roughness: 0.9 })); ag.name = 'gobek_kaldirim'; ag.position.set(...O); ag.receiveShadow = true; ag.updateMatrix(); ag.matrixAutoUpdate = false;
  if (typeof document !== 'undefined') import('./foto-zemin.js').then((m) => m.kaldirimFoto({ getObjectByName: () => ag })).catch((h) => console.warn('göbek kaldırımı fotoğraf dokusuz kaldı', h)); // sokak.js kaldırımının taş dokusu: aynı gölgelendirici
  return { ag, yuru, ucgen: I.length / 3 };
}

// ================= etek: kaldırımın arkasından toprağa inen çakıl =================
// [çizgi (batıdan doğuya), yan (1 güney, −1 kuzey), en]
const ETEK = [[[...YAN.guney.arka.slice(0, 5)], 1, 1.9], [[[-4121.4, -3131.45], [-4118.7, -3131.5]], -1, 1.5], [[[-4041.8, -3055.3], [-4038.6, -3052.8]], -1, 1.5]];
const TON = ['#a39b8b', '#978f7f', '#8d8576', '#867e70'];
export function etekCiz(B) {
  ETEK.forEach(([P, yan, en], no) => {
    const A = sikla(P, B.mobil ? 6 : 2.2), n = (i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = uz(a, b); return [(-(b[1] - a[1]) / l) * yan, ((b[0] - a[0]) / l) * yan]; };
    const K = A.map((q, i) => { const [nx, nz] = n(i), r = rast(i, no), e = en * (0.82 + 0.36 * r), D = B.mobil ? [[0, UST_KOT], [e, -0.03]] : [[0, UST_KOT], [0.28 + 0.2 * r, UST_KOT * 0.93], [e * 0.6, UST_KOT * (0.36 + 0.1 * rast(i, no + 5))], [e, -0.03]]; return D.map(([d, h]) => { const x = q[0] + nx * d, z = q[1] + nz * d; return [x, B.Y(x, z) + h, z]; }); });
    for (let i = 1; i < K.length; i++) for (let k = 1; k < K[i].length; k++) B.A.cok([K[i - 1][k - 1], K[i][k - 1], K[i][k], K[i - 1][k]], TON[Math.min(3, Math.floor(rast(i * 3 + k, no) * 1.6 + k))], UST);
    const S = boylar(P), f = (x, z) => { const e = izdus(P, S, [x, z]); if (e.d > en) return null; const [a, b] = [P[e.i - 1], P[e.i]], ic = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) * yan > 0; return ic ? B.Y(x, z) + UST_KOT * (1 - e.d / en) : null; }; f.yer = sikla(P, 5); B.yuru.push(f);
  });
}

// ================= istasyonun önü =================
// yoldan basık bordürle çıkılır, 1,8 m'lik düz pay, sonra pompaların betonuna iner (hayat.js: 13,5 × 9,5 m, üstü merkezdeki arazinin 0,295 + 0,33 m üstünde)
export const ADA_UST = 0.295 + ISTASYON_YUK, ADA_YARI = [6.72, 4.72];
const YARI = 1.95;
export function sahaCiz(B) {
  const M = ISTASYON(0, 0), y0 = B.Y(...M) + ADA_UST, U = ISTASYON.U, V = ISTASYON.V, L = sikla([...SAHA, SAHA[0]], B.mobil ? 4 : 2).slice(0, -1);
  const adada = (dx, dz) => { const u = Math.abs(dx * U[0] + dz * U[1]) / ADA_YARI[0], v = Math.abs(dx * V[0] + dz * V[1]) / ADA_YARI[1]; return 1 / Math.max(u, v, 1e-6); }; // merkezden bu yönde döşemenin kenarı (yön boyunun katı)
  // kesit: dış çizgiden içe [oran, kot]; D merkeze uzaklık, a döşemenin kenarı
  const kot = (d, D, a, x, z) => { const e = D - d, Y = B.Y(x, z), pay = Math.min(YARI, (D - a) * 0.55); return e < 0.28 ? Y + YOL + 0.02 + (0.63 - YOL) * (e / 0.28) : e < pay ? Y + 0.65 : d > a ? Y + 0.65 + (y0 - 0.004 - Y - 0.65) * Math.min(1, (e - pay) / (D - pay - a)) : y0; };
  const K = L.map((q, i) => { const dx = q[0] - M[0], dz = q[1] - M[1], D = Math.hypot(dx, dz), a = D * Math.min(0.96, adada(dx, dz)), pay = Math.min(YARI, (D - a) * 0.55); return [D, D - 0.28, D - pay, (D - pay) * 0.45 + a * 0.55, a].map((d) => { const x = M[0] + (dx * d) / D, z = M[1] + (dz * d) / D; return [x, kot(d, D, a, x, z), z]; }); });
  K.forEach((A, i) => { const C = K[(i + 1) % K.length]; for (let k = 1; k < 5; k++) duzlem(B, [A[k - 1], C[k - 1], C[k], A[k]], k === 1 ? '#9f988a' : k === 4 ? '#a8a091' : '#aba394', UST, TIP.BETON); });
  const f = (x, z) => { const dx = x - M[0], dz = z - M[1], d = Math.hypot(dx, dz); if (!icinde(x, z, SAHA)) return null; let D = Infinity; for (let i = 0; i < SAHA.length; i++) { const a = SAHA[i], b = SAHA[(i + 1) % SAHA.length], ex = b[0] - a[0], ez = b[1] - a[1], p = dx * ez - dz * ex; if (Math.abs(p) < 1e-9) continue; const t = ((a[0] - M[0]) * ez - (a[1] - M[1]) * ex) / p, s = ((a[0] - M[0]) * dz - (a[1] - M[1]) * dx) / p; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) D = Math.min(D, t); } if (!Number.isFinite(D)) return null; D *= d || 1; return kot(d, D, d ? d * Math.min(1e6, adada(dx, dz)) : 0, x, z); };
  // beton döşemenin derzleri: istasyonun çerçevesinde 4,5 × 4 m ızgara; pompaların altında yok
  { const cz = (a, b, w = 0.028) => { const n = Math.max(1, Math.round(uz(a, b) / (B.mobil ? 3 : 1.2))), t = [(b[0] - a[0]) / uz(a, b), (b[1] - a[1]) / uz(a, b)]; for (let i = 0; i < n; i++) { const p = ara(a, b, i / n), q = ara(a, b, (i + 1) / n), m = ara(p, q, 0.5), dx = m[0] - M[0], dz = m[1] - M[1]; if (adada(dx, dz) > 1.02) continue; const k = (c, s) => { const x = c[0] - t[1] * w * s, z = c[1] + t[0] * w * s, y = f(x, z); return y === null ? null : [x, y + 0.022, z]; }, N = [k(p, 1), k(q, 1), k(q, -1), k(p, -1)]; if (N.every(Boolean)) B.A.cok(N, rast(i, a[0]) < 0.3 ? '#7d766a' : '#857e72', UST); } };
    for (let u = -15.75; u <= 20; u += 4.5) cz(ISTASYON(u, -20), ISTASYON(u, 26)); for (let v = -18; v <= 24; v += 4) cz(ISTASYON(-22, v), ISTASYON(18, v)); }
  f.yer = []; for (let x = -4106; x < -4078; x += 7) for (let z = -3118; z < -3076; z += 7) f.yer.push([x, z]); B.yuru.push(f); return f;
}
