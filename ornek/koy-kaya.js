// Köyün kayaları (önce Esnemez): lavın kırıldığı dik yüz, dibine düşen bloklar, moloz ve yamaçtaki yumrular.
// Ölçüt köyün gerçek fotoğrafları: koyu, yumrulu, aralarında dikine derin yarıklar olan kütleler; örülmüş duvar gibi yan yana dizilmiş eş taşlar değil.
//   yuzAg(yar, zemin, o)      üreteç → { g (BufferGeometry | null), ucgen, engel: [çokgen, …], dip: [kesit, …] }   yar: koy/zemin.json'daki { n, h, r, y, kaya }
//   yumruGeometrisi(no, bol)  yumrulu tek kaya (YUMRU biçim); 8 × bol² üçgen
//   kayaDiz(o)                üreteç: hepsini dizer → { yuz: [yakın yarların ham ağları (yuzGeometrisi'ne), …], iri: [biçim başına [[Matrix4, renk], …]], ufak, obek, engel }
//   kayaMalzemesi(mobil, gece) ağda ve örneklenmişte ortak tek malzeme
import * as THREE from './lib/three.module.js';
import { rastgele, gurultu } from './tendurek-yer.js';
import { molozGeometrisi } from './kaya-bicim.js';
import { dokuEkle } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { yarGuc } from './koy-ince-zemin.js';

const TAU = Math.PI * 2, sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t;

// ---------- dik yüz ----------
// Kesit: yarın her metresinde çizilen zeminin profili okunur. Yüz üstteki düzlükte toprağın altında başlar, kenarda döner, dike yakın iner, dipte yine toprağa girer.
// Güç (e, 0..1) yar boyunca değişir: zayıf yerde yüz yamacın içine çekilir, yalnız en çıkık kütleler dışarıda kalır; yolun ve evin yanında 0'dır.
const O0 = -6, OA = 0.5, OM = 28;
const profil = (k, o) => { const u = sik((o - O0) / OA, 0, OM - 1.001), i = Math.floor(u); return kar(k.Y[i], k.Y[i + 1], u - i); };
function* kesitler(yar, zemin, { mobil, VN, yolMu, binaMi }) {
  const n = yar.n, S = [0]; for (let i = 1; i < n.length; i++) S.push(S[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]));
  const boy = S.at(-1), N = Math.max(4, Math.round(boy / (mobil ? 1.6 : 1))), ds = boy / N, K = [];
  const nokta = (s) => { s = sik(s, 0, boy); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [kar(n[i - 1][0], n[i][0], t), kar(n[i - 1][1], n[i][1], t)]; };
  for (let i = 0; i <= N; i++) {
    if (i % 12 === 11) yield; const s = i * ds, [x, z] = nokta(s), a = nokta(s - 5), b = nokta(s + 5), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * yar.y, nz = ((b[0] - a[0]) / L) * yar.y; // n: alçak yana
    const Y = Array.from({ length: OM }, (_, k) => zemin.y(x + nx * (O0 + k * OA), z + nz * (O0 + k * OA)));
    let w = 0, t = 0, en = 0; for (let k = 0; k < OM - 1; k++) { const d = Math.max(0, Y[k] - Y[k + 1]); en = Math.max(en, d); w += d ** 3; t += d ** 3 * k; } // en dik yer
    const es = Math.max(0.22, en * 0.35); let u = w > 1e-6 ? Math.round(t / w) : 12, v = u + 1; while (u > 1 && Y[u - 1] - Y[u] > es) u--; while (v < OM - 2 && Y[v] - Y[v + 1] > es) v++;
    K.push({ s, x, z, nx, nz, Y, ot: O0 + u * OA, ob: O0 + v * OA, h: Y[u] - Y[v], e: 1 });
  }
  const duz = (ad, r) => { const v = K.map((k) => k[ad]); K.forEach((k, i) => { let t = 0, w = 0; for (let q = -r; q <= r; q++) { const g = r + 1 - Math.abs(q); t += v[sik(i + q, 0, N)] * g; w += g; } k[ad] = t / w; }); };
  const r = mobil ? 1 : 2, uc = (ad, f) => { const v = K.map((k) => k[ad]); K.forEach((k, i) => { k[ad] = f(v[Math.max(0, i - 1)], v[i], v[Math.min(N, i + 1)]); }); }; uc('ot', Math.min); uc('ob', Math.max); duz('ot', r); duz('ob', r); duz('h', r); // zeminin girintisi kayanın arkasında çukur bırakmasın
  for (const k of K) {
    const o = (k.ot + k.ob) / 2, x = k.x + k.nx * o, z = k.z + k.nz * o; // güç zeminle ortak (koy-ince-zemin.js): zayıf yerde zemin de yayvan iner
    k.e = yum(0.7, 1.7, k.h) * yarGuc(yar, k.s) * (yolMu(x, z, 3.2) || binaMi(x, z) ? 0 : yolMu(x, z, 6) ? 0.5 : 1) * yum(0, 7, k.s) * yum(0, 7, boy - k.s);
  }
  duz('e', r);
  for (const k of K) {
    const yT = profil(k, k.ot - 0.25), dal = VN(k.s * 0.13, yar.h * 5.7, 283) * 0.62 + VN(k.s * 0.31, yar.h * 2.3, 288) * 0.38 - 0.5, sirt = VN(k.s * 0.22, yar.h * 7.9, 289), ek = (0.05 + 0.24 * sirt * sirt * Math.min(9, k.h)) * k.e - (1 - k.e) * 0.95; k.ek = ek; k.yw = yT + ek; // kenar
    const yat = 0.25 + k.h * (0.08 + 0.14 * VN(k.s * 0.07, 5.5, 282)), dibi = Math.max(0.6, k.yw - profil(k, k.ob)); let ow = k.ob - yat + Math.max(-0.1, dal + 0.3) * 3.6 * Math.min(1, 0.35 + k.h / 7); // yat: dibin kenardan öne payı
    for (let o = k.ot; o < k.ob + 0.6; o += OA) { const in_ = k.yw - profil(k, o); if (in_ > 0.25) ow = Math.max(ow, o + 0.35 - yat * Math.min(1, in_ / dibi)); } // yamaç yüzün önüne taşmasın
    k.ow = kar(k.ot - 0.7, ow, k.e); k.od = k.ow + yat; k.yd = Math.min(k.yw - 0.6, profil(k, k.od)) - 0.55; k.F = Math.hypot(k.od - k.ow, k.yd - k.yw); k.wo = (k.od - k.ow) / k.F; k.wy = (k.yd - k.yw) / k.F; // dip
  }
  return { K, boy, ds, N };
}
const DON = 0.75; // kenarın yuvarlanma payı (m)
function kesitNokta(k, t) { // t < 0 üstteki düzlük, 0 kenar, > 0 yüz boyunca aşağı → [o, y, no, ny]
  const duz = (q) => { if (q > 0) return [k.ow + k.wo * q, k.yw + k.wy * q]; const o = k.ow + q; return [o, o >= k.ot ? k.yw : profil(k, o) + k.ek - 0.26 * (k.ot - o)]; };
  let p; if (Math.abs(t) < DON) { const a = duz(-DON), b = duz(DON), u = (t + DON) / (2 * DON), v = 1 - u; p = [v * v * a[0] + 2 * u * v * k.ow + u * u * b[0], v * v * a[1] + 2 * u * v * k.yw + u * u * b[1]]; } else p = duz(t);
  const b = yum(-DON, DON, t), no = kar(0.12, -k.wy, b), ny = kar(1, k.wo, b), L = Math.hypot(no, ny); return [p[0], p[1], no / L, ny / L];
}

const kirp = (P, a, b, c, no) => { const r = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 0) r.push(p); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); r.push([kar(p[0], q[0], t), kar(p[1], q[1], t), u < 0 ? no : p[2]]); } } return r; }; // a·s + b·t ≤ c yanında kalan parça; köşe [s, t, buradan başlayan kenarın komşusu]
const RENK = [[[0.066, 0.056, 0.049], [0.112, 0.098, 0.084], [0.125, 0.086, 0.060]], [[0.125, 0.116, 0.104], [0.205, 0.190, 0.168], [0.175, 0.138, 0.102]], [[0.250, 0.220, 0.178], [0.350, 0.312, 0.254], [0.305, 0.236, 0.168]], [[0.165, 0.086, 0.058], [0.215, 0.138, 0.100], [0.205, 0.104, 0.066]]]; // doğrusal renk [taze, yıpranmış, paslı]: 0 koyu bazalt, 1 gri, 2 açık, 3 kızıl
export function* yuzAg(yar, zemin, o) {
  const { mobil } = o, [KOYU, BOZ, KAHVE] = RENK[o.tasRenk ?? 0], { K, boy, ds, N } = yield* kesitler(yar, zemin, o), engel = [], R = rastgele(Math.round(Math.abs(yar.n[0][0]) * 7 + Math.abs(yar.n[0][1]) * 13)); yield;
  if (!K.some((k) => k.e > 0.05)) return { ham: null, ucgen: 0, engel, dip: K };
  // Gövde: 2–4 m enli, boydan boya sütun gibi kütleler, aralarında geniş karanlık yarık, içlerinde sığ kırık. Kenarın üstünde ve dipte her biri ayrı duran küçük yumrular: üst çizgi
  // girintili çıkıntılı, dip kırık dökük. Hepsi yüzün açılımında (yar boyunca s, kenardan aşağı t) Voronoi gözüdür; uzaklıkta t'nin payı DIK, göz dikine uzar.
  const DIK = 0.4, T0 = -1.9 - Math.max(...K.map((k) => k.ow - k.ot)), T1 = Math.max(...K.map((k) => k.F)) + 2, yer = [], at = (s) => K[sik(Math.round(s / ds), 0, N)], seyrek = mobil ? 1.4 : 1, govde = []; let no = 0; // yer: [s, t, çıkıntı, eğim s, eğim t, r1, r2, kütle, yarı boy]
  for (let s = -1; s < boy + 2; ) { const F = at(s + 1.5).F, en = (1.6 + (1.5 + 0.38 * F) * R() ** 1.5) * (mobil ? 1.2 : 1), w = R(), cik = (0.2 + 1.25 * w * w) * (0.5 + 0.5 * Math.min(1, F / 5)), eg = (R() - 0.5) * 0.3, r1 = R(), r2 = R(), kat = F < 2.8 ? 1 : F < 5.2 ? (R() < 0.5 ? 2 : 1) : R() < 0.45 ? 3 : 2, bol = !mobil && en > 3 && R() < 0.55 ? 2 : 1; no++; govde.push([s + en / 2, cik]);
    for (let b = 0; b < bol; b++) for (let q = 0; q < kat; q++) { const u = s + (en * (b + 0.5)) / bol + (R() - 0.5) * 0.6; yer.push([u, 0.8 + ((F - 0.6) * (q + 0.3 + 0.4 * R())) / kat, cik + eg * (u - s - en / 2) + (R() - 0.5) * 0.4, (R() - 0.5) * 0.5, (R() - 0.5) * 0.24, r1 * 0.7 + R() * 0.3, r2 * 0.75 + R() * 0.25, no, 1.2]); } s += en; }
  const yumru = (s, t, cik, r) => yer.push([s, t, cik, (R() - 0.5) * 0.5, (R() - 0.5) * 0.4, R(), R(), ++no, r]);
  for (let s = 0, g = 0; s < boy; s += (0.55 + 1.5 * R() ** 1.5) * seyrek * seyrek) { while (g < govde.length - 1 && govde[g + 1][0] < s) g++; const sik_ = yum(-0.25, 0.35, gurultu(s * 0.16, yar.h * 9.1)), k = 0.35 + 0.65 * Math.min(1, at(s).F / 5); // öbek öbek: seyrek yerde gövde kenara kadar çıkar
    if (R() < 0.12 + 0.75 * sik_) yumru(s, -0.95 + 1.2 * R(), (0.05 + (0.35 + 0.75 * sik_) * R() ** 1.6) * k + 0.4 * govde[g][1], 0.6); if (R() < 0.42 * sik_) yumru(s + 0.4, 0.5 + 1.3 * R(), (0.3 + 0.8 * R()) * k + 0.4 * govde[g][1], 0.6); }
  for (let t = -1.9; t > T0 + 0.2; t -= 1.7) for (let s = R(); s < boy; s += (1.4 + 1.5 * R()) * seyrek) yumru(s, t + (R() - 0.5) * 0.8, 0.3 * R(), 0.8);
  for (let s = R(); s < boy; s += (1.4 + 1.7 * R()) * seyrek) if (at(s).F > 1.6) yumru(s, at(s).F - 0.25 + 0.5 * R(), 0.2 + 0.95 * R() ** 1.6, 0.75);
  yer.sort((p, q) => p[0] - q[0]);
  const gucu = (u) => { const q = sik(u / ds, 0, N - 1e-4), i = Math.floor(q); return 0.12 + 0.88 * yum(0, 0.7, kar(K[i].e, K[i + 1].e, q - i)); }, yuzey = (q, u, v) => q[2] + q[3] * sik(u - q[0], -2, 2) + q[4] * sik(v - q[1], -2.5, 2.5) + gurultu(u * 0.75 + 3, v * 0.55) * 0.3;
  const P = [], Nr = [], C = [], EN = mobil ? 2.2 : 1.3, n3 = [0, 0, 0];
  const nokta = (s, t, d) => { // açılımdan dünyaya: d yüzeyin dışına doğru (m)
    const u = sik(s / ds, 0, N - 1e-4), i = Math.floor(u), f = u - i, A = K[i], B = K[i + 1], p = kesitNokta(A, t), q = kesitNokta(B, t), no = kar(p[2], q[2], f), ny = kar(p[3], q[3], f), nx = kar(A.nx, B.nx, f), nz = kar(A.nz, B.nz, f), ob = kar(p[0], q[0], f) + no * d;
    return [kar(A.x, B.x, f) + nx * ob, kar(p[1], q[1], f) + ny * d, kar(A.z, B.z, f) + nz * ob]; };
  const bk = (s, t) => [s + gurultu(s * 0.8 + 11, t * 0.8 + 3) * 0.32, t + gurultu(s * 0.8 - 7, t * 0.8 + 31) * 0.32]; // kıyılar cetvelle çizilmiş gibi durmasın (iki komşuda aynı)
  // çatlağın dibi: komşuların alçağından aşağı; ayrı kütleler arasında ve dikine olanda derin, kütlenin içinde sığ. Komşuların hangisi sorarsa sorsun aynı çıkar → [derinlik, ayrı mı]
  const dip = (L, s, t) => { let en = 9, ayri = 0, dik = 0, r = 9; for (const q of L) { en = Math.min(en, yuzey(q, s, t)); r = Math.min(r, q[8]); for (const w of L) if (w[7] !== q[7]) { ayri = 1; const a = Math.abs(w[0] - q[0]); dik = Math.max(dik, a / (a + Math.abs(w[1] - q[1]) * 0.8)); } } const g = 0.5 + 0.5 * gurultu(s * 0.5, t * 0.5 + 9); return [ayri ? Math.max(-0.3, en - Math.min(r * 0.8, 0.2 + (0.3 + 0.65 * g) * dik)) : en - 0.03 - 0.1 * g * g, ayri]; };
  let say = 0, i0 = 0;
  for (let c = 0; c < yer.length; c++) {
    if (!(++say % (mobil ? 24 : 40))) yield; const ben = yer[c], [s, t, , , , r1, r2] = ben, kes = at(s), s0 = Math.max(0, s - 7), s1 = Math.min(boy, s + 7), t0 = Math.max(T0, t - 11), t1 = Math.min(T1, t + 11); if (s0 >= s1 || t0 >= t1) continue;
    let G = [[s0, t0, -1], [s1, t0, -1], [s1, t1, -1], [s0, t1, -1]];
    while (yer[i0][0] < s - 14) i0++; for (let q = i0; q < yer.length && yer[q][0] < s + 14 && G.length > 2; q++) if (q !== c) { const [u, v] = yer[q]; G = kirp(G, u - s, DIK * (v - t), (u * u - s * s + DIK * (v * v - t * t)) / 2, q); } if (G.length < 3) continue;
    const H = [], DP = []; for (let i = 0; i < G.length; i++) { const o1 = G[(i + G.length - 1) % G.length], p = G[i], q = G[(i + 1) % G.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.ceil(L / EN)), kom = p[2] >= 0 ? yer[p[2]] : ben, kom0 = o1[2] >= 0 ? yer[o1[2]] : ben; for (let e = 0; e < m; e++) { const u = kar(p[0], q[0], e / m), v = kar(p[1], q[1], e / m); H.push(bk(u, v)); DP.push(dip(e ? [ben, kom] : [ben, kom0, kom], u, v)); } } if (H.length < 3) continue; let alan = 0; for (let i = 0; i < G.length; i++) { const q = G[(i + 1) % G.length]; alan += G[i][0] * q[1] - q[0] * G[i][1]; } const ucuz = Math.abs(alan) < 3.2; // 1,6 m²'den küçük
    const ms = H.reduce((v, p) => v + p[0], 0) / H.length, mt = H.reduce((v, p) => v + p[1], 0) / H.length, m = H.length, V = [], T = [], SP = [];
    const ton = (0.76 + 0.5 * r1) * (0.7 + 0.3 * yum(0, 1.8, kes.F - t)), pas = yum(0.5, 0.85, 0.5 + 0.5 * gurultu(s * 0.09 + 5, t * 0.16)) * 0.7 + (r2 > 0.8 ? 0.35 : 0), boz = yum(0.8, -0.6, t) * 0.5 + 0.35 * r2, renk = [0, 1, 2].map((e) => kar(kar(KOYU[e], BOZ[e], sik(boz, 0, 1)), KAHVE[e], sik(pas, 0, 0.9)) * ton);
    const ekle = (u, v, d, g) => { SP.push(u); const p = nokta(u, v, d), k = V.length * 1.7 + c; p[0] += gurultu(k, 3.3) * 0.06; p[1] += gurultu(k, 8.1) * 0.06; V.push(p); T.push(g); };
    const kub = (u, v) => (yuzey(ben, u, v) + gurultu(u * 1.9 + c, v * 1.9) * 0.12) * gucu(u), DG = DP.map(([d], i) => d * gucu(H[i][0]));
    const HAL = mobil || ucuz ? [[1.25, 0.9, 0.94]] : [[0.8 + 0.5 * r1, 0.8, 0], [0, 1, 1]]; // halkalar: kenardan pay (0: hep 0,55), kabarma payı, aydınlık; yarığın kıyısı geniş pahlı, kütle içi kırığınki dar
    H.forEach(([u, v], i) => { SP.push(u); V.push(nokta(u, v, DG[i])); T.push(DP[i][1] ? 0.24 : 0.7); });
    for (const [gn, kb, ay] of HAL) H.forEach(([u, v], i) => { const pay = gn ? gn * (DP[i][1] ? 0.28 : 0.11) : 0.55, q = kar(u, ms, pay), w = kar(v, mt, pay); ekle(q, w, kar(DG[i], kub(q, w), kb), ay || (DP[i][1] ? 0.8 : 0.94)); }); ekle(ms, mt, kub(ms, mt) + 0.05, 1.05);
    const YZ = V.map((p) => p[1] - zemin.y(p[0], p[2])), alt = YZ.map((y) => y < -0.04); if (alt.every(Boolean)) continue; // toprağın altında kalan üçgen atılır
    V.forEach((p, i) => { if (YZ[i] < 0.3 || YZ[i] > 1.9) return; const k = at(SP[i]), u = (p[0] - k.x) * k.nx + (p[2] - k.z) * k.nz; k.dis = Math.max(k.dis ?? -9, u); k.ic = Math.min(k.ic ?? 99, u); });
    const U = [], hal = HAL.length; for (let e = 0; e < hal; e++) for (let i = 0; i < m; i++) { const j = (i + 1) % m, p = e * m; U.push([p + i, p + j, p + m + i], [p + j, p + m + j, p + m + i]); } for (let i = 0; i < m; i++) U.push([hal * m + i, hal * m + ((i + 1) % m), (hal + 1) * m]);
    const top = V.map(() => [0, 0, 0]), yn = []; for (const u of U) { if (yar.y > 0) [u[1], u[2]] = [u[2], u[1]]; const [A, B, D] = u.map((q) => V[q]), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], y = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; yn.push(y); for (const q of u) for (let b = 0; b < 3; b++) top[q][b] += y[b]; }
    U.forEach((u, i) => { if (alt[u[0]] && alt[u[1]] && alt[u[2]]) return; const y = yn[i], ly = Math.hypot(...y) || 1; for (const q of u) { const o1 = top[q], lo = Math.hypot(...o1) || 1; for (let b = 0; b < 3; b++) n3[b] = (y[b] / ly) * 0.6 + (o1[b] / lo) * 0.4; const L = Math.hypot(...n3) || 1; P.push(...V[q]); Nr.push(n3[0] / L, n3[1] / L, n3[2] / L); for (let b = 0; b < 3; b++) C.push(renk[b] * T[q]); } });
  }
  // engel: güçlü yerde kayanın gerçek kıyısı (yerden 0,3–1,9 m yükseklikteki en iç ve en dış nokta); araba ve yaya yüzün içine giremez, zayıf yerden (geçit) geçer. En çok 14 m'lik şeritler: araba sürtünürken ek yerine takılmasın
  const dolu = (k) => k.e > 0.32 && k.h > 0.75, EB = Math.round(14 / ds), kose = (k, u) => [k.x + k.nx * u, k.z + k.nz * u], kiyi = (ad, yon) => { const v = K.map((k) => { const b = yon > 0 ? k.od : Math.min(k.ot, k.ow); return yon > 0 ? sik(k[ad] ?? b + 0.3, b - 0.3, b + 1.5) : sik(k[ad] ?? b, b - 1.6, b); }), en = v.map((_, i) => (yon > 0 ? Math.max : Math.min)(v[Math.max(0, i - 1)], v[i], v[Math.min(N, i + 1)])); return en.map((_, i) => (en[Math.max(0, i - 1)] + en[i] * 2 + en[Math.min(N, i + 1)]) / 4); }, cek = (yon) => (u, i) => { for (let q = 0; q < 14 && (o.yolMu(...kose(K[i], u), 0.6) || o.binaMi(...kose(K[i], u + 0.3 * yon))); q++) u -= 0.4 * yon; return u; }, DIS = kiyi('dis', 1).map(cek(1)), IC = kiyi('ic', -1).map(cek(-1));
  for (let i = 0; i < N; ) { if (!dolu(K[i])) { i++; continue; } let j = i + 1; while (j < N && j - i < EB && dolu(K[j])) j++; const a = [], b = []; for (let q = i; q <= j; q++) { a.push(kose(K[q], IC[q])); b.unshift(kose(K[q], DIS[q])); } engel.push([...a, ...b].flat()); i = j; }
  return { ham: { P, N: Nr, C }, ucgen: P.length / 9, engel, dip: K };
}
// ağı kökün (x, z) çevresine alır: desen koordinatı küçük sayılarla hesaplansın
export function yuzGeometrisi(L, x, z) {
  let n = 0; for (const h of L) n += h.P.length / 3; const p = new Float32Array(n * 3), nr = new Int8Array(n * 4), c = new Uint8Array(n * 4); let k = 0;
  for (const h of L) for (let i = 0; i < h.P.length; i += 3, k++) { p[k * 3] = h.P[i] - x; p[k * 3 + 1] = h.P[i + 1]; p[k * 3 + 2] = h.P[i + 2] - z; for (let e = 0; e < 3; e++) { nr[k * 4 + e] = Math.round(h.N[i + e] * 127); c[k * 4 + e] = Math.round(sik(Math.sqrt(h.C[i + e]), 0, 1) * 255); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('ton', new THREE.BufferAttribute(c, 4, true)); g.computeBoundingSphere(); return g;
}

// ---------- yumrulu kaya ----------
// Birbirine kaynamış yuvarlak kütleler (ortadan dışarı en uzaktaki yüzey), iki üç yanından düz kırılmış; kütlelerin birleştiği girinti koyu.
export const YUMRU = 3;
export function yumruGeometrisi(no, bol) {
  const R = rastgele([4177, 9203, 6619][no]), K = [[0, 0, 0, 0.62]], D = [], basik = [0.86, 0.7, 0.98][no];
  for (let i = 0; i < 8; i++) { const a = (i + R() * 0.7) * TAU * 0.381966, u = -0.25 + 1.15 * R(), q = Math.sqrt(Math.max(0, 1 - u * u)), d = 0.4 + 0.28 * R(); K.push([Math.cos(a) * q * d, u * d * basik, Math.sin(a) * q * d, 0.27 + 0.2 * R()]); }
  for (let i = 0; i < 3; i++) { const a = R() * TAU, u = -0.1 + 0.7 * R(), q = Math.sqrt(1 - u * u); D.push([Math.cos(a) * q, u, Math.sin(a) * q, 0.56 + 0.16 * R()]); }
  const yuzey = (x, y, z) => { let a = 0, b = 0; for (const [p, q, r, m] of K) { const t = p * x + q * y + r * z, f = t * t - p * p - q * q - r * r + m * m; if (f <= 0) continue; const u = t + Math.sqrt(f); if (u > a) { b = a; a = u; } else if (u > b) b = u; } let k = 1; for (const [p, q, r, m] of D) { const t = p * x + q * y + r * z; if (t > 0.05 && m / t < a) { a = m / t; k = 1.12; } } a *= 1 + 0.07 * gurultu(x * 2.7 + y * 1.9 + no * 9, z * 2.7 - y * 1.7); return [a, k === 1 ? 0.5 + 0.5 * yum(0, 0.16, a - b) : k]; };
  const V = [], T = [], U = [], dz = new Map(), kose = (x, y, z) => { const L = Math.hypot(x, y, z), k = [x / L, y / L, z / L], ad = k.map((v) => Math.round(v * 1e4)).join(); let i = dz.get(ad); if (i === undefined) { const [r, t] = yuzey(...k); i = V.push(k.map((v, e) => v * r * (e === 1 ? basik : 1))) - 1; T.push(t); dz.set(ad, i); } return i; };
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { // sekizyüzlü: her yüz bol² üçgen
    const g = (i, j) => kose(x * (bol - i - j), y * i, z * j), koy = (a, b, c) => U.push(x * y * z > 0 ? [a, b, c] : [a, c, b]);
    for (let i = 0; i < bol; i++) for (let j = 0; j < bol - i; j++) { koy(g(i, j), g(i + 1, j), g(i, j + 1)); if (i + j < bol - 1) koy(g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)); } }
  const top = V.map(() => [0, 0, 0]), yn = U.map((u) => { const [A, B, C] = u.map((q) => V[q]), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], y = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const q of u) for (let b = 0; b < 3; b++) top[q][b] += y[b]; return y; });
  const P = [], N = [], C = []; U.forEach((u, i) => { const y = yn[i], ly = Math.hypot(...y) || 1; for (const q of u) { const o = top[q], lo = Math.hypot(...o) || 1, n = [0, 1, 2].map((b) => (y[b] / ly) * 0.4 + (o[b] / lo) * 0.6), L = Math.hypot(...n) || 1; P.push(...V[q]); N.push(...n.map((v) => v / L)); C.push(T[q], T[q], T[q]); } });
  return tonlu(P, N, C);
}
function tonlu(P, N, C) { const g = new THREE.BufferGeometry(), c = new Uint8Array(P.length / 3 * 4); for (let i = 0; i < P.length / 3; i++) for (let e = 0; e < 3; e++) c[i * 4 + e] = Math.round(sik(Math.sqrt(C[i * 3 + e] * 0.7), 0, 1) * 255); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('ton', new THREE.BufferAttribute(c, 4, true)); return g; } // ton: karekökü saklanır; örnekte renk × ton / 0,7
export function obekGeometrisi(mobil) { const g = mobil ? molozGeometrisi(true, [3, 4, 8], 0) : molozGeometrisi(false, [5, 6, 14], 2), al = (ad) => Array.from(g.attributes[ad].array); return tonlu(al('position'), al('normal'), al('aTon').flatMap((t) => [t, t, t])); }

// ---------- dizme ----------
// yamac: yamaçtaki serbest kayalar [[x, z, yarıçap], …] (koy-zemin.js seçer) · engelMi: ekili tarla, bahçe duvarı
export function* kayaDiz({ yarlar, yamac = [], tasRenk = 0, zemin, H, VN, mobil, yolMu, binaMi, engelMi }) {
  const [KOYU, BOZ, KAHVE] = RENK[tasRenk], iri = Array.from({ length: YUMRU }, () => []), ufak = [], kucuk = [], obek = [], engel = [], yuz = [], bosMu = (x, z, r) => !yolMu(x, z, 0.9 + r) && !engelMi?.(x, z) && !binaMi(x, z) && !binaMi(x + r, z) && !binaMi(x - r, z) && !binaMi(x, z + r) && !binaMi(x, z - r) && ![[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => binaMi(x + a * r * 0.85, z + b * r * 0.85));
  const q = new THREE.Quaternion(), qe = new THREE.Quaternion(), e = new THREE.Euler(), YUK = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const yatir = (x, z, pay) => { n.set(zemin.y(x - 1.2, z) - zemin.y(x + 1.2, z), 2.4, zemin.y(x, z - 1.2) - zemin.y(x, z + 1.2)).normalize(); if (pay < 1) n.lerp(YUK, 1 - pay).normalize(); return q.setFromUnitVectors(YUK, n); };
  const renk = (a, b, kahve = 0) => { const t = 0.8 + 0.5 * b + 0.25 * kahve, c = new THREE.Color(); return c.setRGB(...[0, 1, 2].map((i) => kar(kar(KOYU[i], BOZ[i], a), KAHVE[i], Math.max(b > 0.72 ? 0.7 : 0.12, kahve)) * t)); };
  const koy = (x, z, r, gom = 0.3, kahve = 0) => { // tek kaya: toprağa gömülü, yamaca göre eğik; irisi arabayı ve yayayı durdurur
    if (!bosMu(x, z, r)) return; const a = H(x, z, 270), b = H(z, x, 271), d = H(x, z, 272), yon = d * TAU, L = r > (mobil ? 0.9 : 0.8) ? iri[Math.floor(H(z, x, 273) * (YUMRU - 1e-3))] : !mobil && r < 0.42 ? kucuk : ufak;
    yatir(x, z, 0.5).multiply(qe.setFromEuler(e.set((a - 0.5) * 0.6, yon, (b - 0.5) * 0.6, 'YXZ'))); s.set(r * (0.95 + 0.4 * a), r * (0.8 + 0.4 * b), r * (0.9 + 0.3 * d)); L.push([new THREE.Matrix4().compose(p.set(x, zemin.y(x, z) + r * (0.42 - gom), z), q, s), renk(a, b, kahve)]);
    if (r > 0.55) { const u = s.x * 0.74, v = s.z * 0.74, C = Math.cos(yon), S = Math.sin(yon); engel.push([[-u, -v * 0.5], [-u * 0.5, -v], [u * 0.5, -v], [u, -v * 0.5], [u, v * 0.5], [u * 0.5, v], [-u * 0.5, v], [-u, v * 0.5]].flatMap(([i, j]) => [x + i * C + j * S, z - i * S + j * C])); } };
  const doldur = (x, z, boy) => { if (!bosMu(x, z, boy * 2)) return; const a = H(x, z, 274), b = H(z, x, 275), yo = zemin.y(x, z), u = boy * 1.5, ex = (zemin.y(x + u, z) - zemin.y(x - u, z)) / 2, ez = (zemin.y(x, z + u) - zemin.y(x, z - u)) / 2; if (Math.hypot(ex, ez) > u * 1.05 || [[u, 0], [-u, 0], [0, u], [0, -u]].some(([p1, q1]) => Math.abs(zemin.y(x + p1, z + q1) - yo - (ex * p1 + ez * q1) / u) > 0.2 * boy)) return; yatir(x, z, 1).multiply(qe.setFromAxisAngle(YUK, a * TAU)); obek.push([new THREE.Matrix4().compose(p.set(x, zemin.y(x, z) - 0.02, z), q, s.set(boy, boy * (0.9 + 0.4 * b), boy)), renk(a, b)]); };
  let say = 0; const ara = () => !(++say % 60);
  for (const yar of yarlar) {
    let D; if (yar.kaya) { const r = yield* yuzAg(yar, zemin, { tasRenk, mobil, VN, yolMu, binaMi }); if (r.ham?.P.length) { const m = yar.n[yar.n.length >> 1], g = yuz.find((q) => Math.hypot(q.x - m[0], q.z - m[1]) < 170); if (g) g.L.push(r.ham); else yuz.push({ x: m[0], z: m[1], L: [r.ham] }); } engel.push(...r.engel); D = r.dip; } else D = (yield* kesitler(yar, zemin, { mobil, VN, yolMu, binaMi })).K;
    const ad = mobil ? 1.6 : 1; // yüzün dibi: düşmüş bloklar, aralarında moloz; aşağıya doğru seyrelir
    const YK = Math.round(7 / (D[1]?.s - D[0].s || 1));
    for (const [i, k] of D.entries()) {
      if (ara()) yield; const g = yar.kaya ? k.e : 0.2, gec = yar.kaya && g < 0.35, ot = gec ? Math.min(k.ot, -4) : k.ot, ob = gec ? Math.max(k.ob, 5) : k.ob; if (!gec && k.h < 0.7) continue; let yk = 0; if (gec) for (let j = Math.max(0, i - YK); j <= Math.min(D.length - 1, i + YK); j++) yk = Math.max(yk, D[j].e * (1 - Math.abs(j - i) / (YK + 1))); // yk: kayanın bittiği yere yakınlık
      const a = H(k.x, k.z, 284), b = H(k.z, k.x, 285), c = H(k.x, k.z, 286), d = H(k.z, k.x, 287), yuk = Math.min(1, (gec ? yar.h : k.h) / 6), kn = (o, kay) => [k.x + k.nx * o - k.nz * kay, k.z + k.nz * o + k.nx * kay];
      if (a < (0.2 + 0.3 * g * (0.5 + VN(k.x * 0.09, k.z * 0.09, 290))) * ad * (yar.kaya ? 1 : 0.4)) { const r = 0.36 + (0.55 + 1.05 * yuk) * b ** 1.7, w = kn((g > 0.3 ? k.dis ?? k.od : ob) + r * 0.6 + 2.4 * c * c, d - 0.5); koy(...w, r); if (c > 0.5) koy(...kn(k.od + r * 1.9 + 1.5 * d, c * 2 - 1.6), r * (0.35 + 0.3 * d)); }
      if (gec && b < (0.34 + 0.5 * yk) * ad) { const r = 0.34 + (0.3 + 1.1 * yk * (0.4 + 0.6 * yuk)) * c ** 1.4, w = ot - 0.4 + (ob - ot + 1.2) * a; koy(...kn(w, d - 0.5), r, 0.32, w > 3 && b < 0.3 ? 0.8 : 0); if (d > 0.42) koy(...kn(w + r * (a - 0.3) * 2, (d - 0.42) * 2 + r * 1.15), r * (0.4 + 0.4 * b), 0.3); if (yk > 0.3 && c > 0.55) koy(...kn(w + r * 1.3, d - 0.5 - r * 0.8), r * 0.55, 0.3); } // kayanın bittiği yerde yığın: iri bloklar birbirine yaslanır, uzaklaştıkça küçülür
      if (c < (g < 0.35 ? 0.4 : 0.26) * (mobil ? 0.5 : 1) * ad * (yar.kaya ? 1 : 0.5)) doldur(...kn((g > 0.3 ? k.od : ot + (ob - ot) * b) + 0.7 + 1.3 * b, d - 0.5), 0.6 + 0.55 * a);
      if (d < 0.09 * ad) koy(...kn(ob + 3 + 9 * a * a, c - 0.5), 0.3 + 0.75 * b ** 2.2 * (0.6 + yuk), 0.3, c < 0.55 ? 0.85 : 0); if (yar.kaya && b > 1 - 0.1 * ad) koy(...kn(ot - 1.2 - 3 * a, d - 0.5), 0.3 + 0.6 * c * c, 0.42);
    }
  }
  for (const [x, z, r] of yamac) { if (ara()) yield; koy(x, z, r, 0.36); }
  return { yuz: yuz.map((q) => q.L), iri, ufak, kucuk, obek, engel };
}

// ---------- malzeme ----------
let _m = null;
export function kayaMalzemesi(mobil, gece = { value: 0 }) {
  if (_m) return _m; const tek = (r, renk) => { const t = new THREE.DataTexture(new Uint8Array(r), 1, 1); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const U = { tKaya: { value: tek([58, 52, 44, 255], true) }, tKayaN: { value: tek([128, 128, 255, 255]) }, uKayaGece: gece };
  if (typeof document !== 'undefined') { doku('kaya_renk').then((t) => { if (t) U.tKaya.value = t; }).catch(() => 0); if (!mobil) doku('kaya_normal', { renk: false }).then((t) => { if (t) U.tKayaN.value = t; }).catch(() => 0); }
  const m = dokuEkle(new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0 }), [[7, 0.06]], { havaTur: 'genel', karFoto: true }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    eski.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ton; varying vec3 vKy, vKt;')
      .replace('vDkN = normalize(mat3(modelMatrix) * objectNormal);', `vKy = transformed; vKt = ton.rgb * ton.rgb; vec3 kNo = objectNormal;
        #ifdef USE_INSTANCING
          mat3 kIm = mat3(instanceMatrix); vKy = (instanceMatrix * vec4(transformed, 1.0)).xyz; vKt /= 0.7; kNo = kIm * (kNo / vec3(dot(kIm[0], kIm[0]), dot(kIm[1], kIm[1]), dot(kIm[2], kIm[2])));
        #endif
        vDkN = normalize(mat3(modelMatrix) * kNo);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vKy, vKt; uniform sampler2D tKaya; uniform float uKayaGece;${mobil ? '' : ' uniform sampler2D tKayaN;'}
        ivec3 kMa, kMe; vec2 kAg; vec3 kDx, kDy; // en baskın iki eksenden izdüşüm
        void kSec(vec3 n, vec3 p) { n = abs(n); kDx = dFdx(p); kDy = dFdy(p);
          kMa = (n.x > n.y && n.x > n.z) ? ivec3(0, 2, 1) : (n.y > n.z) ? ivec3(1, 0, 2) : ivec3(2, 0, 1);
          ivec3 mi = (n.x < n.y && n.x < n.z) ? ivec3(0, 2, 1) : (n.y < n.z) ? ivec3(1, 0, 2) : ivec3(2, 0, 1); int me = 3 - mi.x - kMa.x; kMe = me == 0 ? ivec3(0, 2, 1) : me == 1 ? ivec3(1, 0, 2) : ivec3(2, 0, 1);
          kAg = clamp((vec2(n[kMa.x], n[kMe.x]) - 0.5773) / 0.4227, 0.0, 1.0) + vec2(2e-3, 1e-3); kAg /= kAg.x + kAg.y; }
        vec4 kOku(sampler2D t, vec3 p, float o) { return textureGrad(t, vec2(p[kMa.y], p[kMa.z]) * o, vec2(kDx[kMa.y], kDx[kMa.z]) * o, vec2(kDy[kMa.y], kDy[kMa.z]) * o) * kAg.x + textureGrad(t, vec2(p[kMe.y], p[kMe.z]) * o, vec2(kDx[kMe.y], kDx[kMe.z]) * o, vec2(kDy[kMe.y], kDy[kMe.z]) * o) * kAg.y; }${mobil ? '' : `
        vec3 kEgik(sampler2D t, vec3 p, float o) { vec3 e = vec3(0.0); vec2 a = textureGrad(t, vec2(p[kMa.y], p[kMa.z]) * o, vec2(kDx[kMa.y], kDx[kMa.z]) * o, vec2(kDy[kMa.y], kDy[kMa.z]) * o).xy * 2.0 - 1.0, b = textureGrad(t, vec2(p[kMe.y], p[kMe.z]) * o, vec2(kDx[kMe.y], kDx[kMe.z]) * o, vec2(kDy[kMe.y], kDy[kMe.z]) * o).xy * 2.0 - 1.0;
          e[kMa.y] += a.x * kAg.x; e[kMa.z] += a.y * kAg.x; e[kMe.y] += b.x * kAg.y; e[kMe.z] += b.y * kAg.y; return e; }`}`)
      .replace('// Dinamik hava:', `vec3 kN = normalize(vDkN); kSec(kN, vKy); float kG1 = dkN(vKy.xz * 1.9 + vKy.y * 1.4), kG2 = dkN(vKy.xz * 6.3 - vKy.y * 5.1);
        vec3 kF = kOku(tKaya, vKy, 0.37).rgb / vec3(0.0435, 0.0345, 0.0257); kF = mix(vec3(dot(kF, vec3(0.3, 0.59, 0.11))), kF, 0.35);
        diffuseColor.rgb *= vKt * clamp(kF * kF * 0.5 + kF * 0.5, 0.3, 2.0) * (0.72 + 0.56 * kG1) * (0.84 + 0.32 * kG2);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.118, 0.082), 0.34 * smoothstep(0.62, 0.95, kN.y) * smoothstep(0.35, 0.75, kG1 * 0.6 + kG2 * 0.4)); // üst yüzde toz toprak
        diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * vec3(0.78, 0.71, 0.66), 0.65 * uHavaKar); // karda ıslak kaya: koyu, soluk
        float kKar = kN.y + (kG2 - 0.5) * 0.26 + (kG1 - 0.5) * 0.18 + (kF.r - 1.0) * 0.1;
        // Dinamik hava:`)
      .replace('vDkN.y + (kN2 - 0.5) * 0.22', 'kKar + (kN2 - 0.5) * 0.12')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${mobil ? '' : '{ vec3 kE = kEgik(tKayaN, vKy, 0.37) * 1.25; kE -= kN * dot(kE, kN); normal = normalize((viewMatrix * vec4(kN + kE * (1.0 - 0.8 * dkKarM), 0.0)).xyz); }'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.17, 0.145, 0.115), vec3(0.16, 0.18, 0.215), uHavaKar) * (0.62 - 0.45 * vDkN.y) * (1.0 - uKayaGece); // yerden vuran ışık: gölgedeki yüz kapkara kalmasın`);
  };
  m.customProgramCacheKey = () => anahtar() + 'koy-kaya-2' + (mobil ? 'm' : ''); return (_m = m);
}
