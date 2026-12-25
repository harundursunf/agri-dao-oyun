// Tutak'ta Murat üstündeki çarşı köprüsü (kapı biçimli beyaz kule, süs halatı, beyaz parmaklık) ve kuzey ayağındaki oyun yeri. Kodla çizim.
//   KOPRU_YER | kopruVeri(sehir): dunyaKur'dan önce | kopruBos(x, z) | kopruKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Asfaltı oyun çizer (sahne.js: köprü şeridi iki ucu arasında düzdür); burada kiriş, ayak, kaldırım taşı, parmaklık, kule var.
// Yer: köprünün ekseni, kulenin ve parmaklıkların yeri uydudan (2023-04-19). Görünüş ve ayak aralığı (~21 m) Harun'un videolarından (v1 0–12 sn, v6 0–14 sn).
// Tahmin: kulenin boyu (~13,5 m; uydudaki gölge ve videodaki araç boyuyla), kıyıya yakın iki ayak (videoda görünmüyor), oyun yerinin tam ölçüsü.
import { bolumKur, sirala, uz, cift, cerceve, dik, dunya, icinde, bir, tutakMi, duvarAyikla, SOGUK } from './tutak-ortak.js';

const PAY = 0.5, UST = [0, 1, 0], ALT = [0, -1, 0], BEYAZ = '#f3f2ed', KREM = '#cfc4ae', KIRIS = '#bcb09a', KOYU = '#938977';
let P = [[26, 121.4], [28.5, 131.5], [56, 239.3], [56.8, 243.2]], G = 9; // kopruVeri haritadaki köprü yoluyla değiştirir
const KULE_Z = 175.7, AYAK_Z = [143.5, 164, 185, 206, 227], BAS = -11.5; // BAS: parmaklığın köprü başından önceki parçası (m)
const OYUN = { W: cerceve([70.5, 125.5], -24), yari: 6.4 }, KONT = { W: cerceve([39.5, 113], 4), r: [-3.4, -1.5, 3.4, 1.5] };
const BOS = [dunya(OYUN.W, [-7, -7, 7, 7]), dunya(KONT.W, [-4, -2.2, 4, 2.2])], TABAN = [dunya(KONT.W, KONT.r)];
export const KOPRU_YER = [{ x: 42, z: 182, r: 75 }];
const serit = (x, z, pay) => P.some((b, i) => { if (!i) return false; const a = P[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < G / 2 + pay; });
export const kopruBos = (x, z) => x > 5 && x < 90 && z > 100 && z < 262 && (serit(x, z, 1.6) || BOS.some((p) => icinde(x, z, p)));
export function kopruVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakKopru) return 0; const y = sehir.yollar.find((r) => r.k && r.s === 'ana' && cift(r.p).some((q, i, L) => i && Math.hypot((q[0] + L[i - 1][0]) / 2 - 42, (q[1] + L[i - 1][1]) / 2 - 185) < 12));
  if (y) { P = cift(y.p); if (P[0][1] > P.at(-1)[1]) P = P.reverse(); G = y.g; }
  const n = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return true; const p = cift(b.p), m = p.reduce((t, q) => [t[0] + q[0] / p.length, t[1] + q[1] / p.length], [0, 0]); return !BOS.some((t) => icinde(...m, t)); });
  duvarAyikla(sehir, kopruBos); (sehir.agacOlculu ??= []).push(...BOS.map((p) => p.flat().map(bir))); sehir.tutakKopru = true; return n - sehir.binalar.length;
}

function kopruCiz(B) {
  const w = G / 2, D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + uz(P[i - 1], P[i])); const L = D.at(-1), y0 = B.Y(...P[0]) + PAY, y1 = B.Y(...P.at(-1)) + PAY;
  const al = (s) => { let i = 1; while (i < P.length - 1 && s > D[i]) i++; const a = P[i - 1], b = P[i], l = uz(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = s - D[i - 1], o = [a[0] + t[0] * e, a[1] + t[1] * e]; return { s, o, t, y: s < 0 || s > L ? B.Y(...o) + PAY : y0 + ((y1 - y0) * s) / L }; };
  const k = (q, v, y) => [q.o[0] - q.t[1] * v, y, q.o[1] + q.t[0] * v], yan = (q, o) => [-q.t[1] * o, 0, q.t[0] * o]; // v: + batı, − doğu
  const zden = (z) => { let i = 1; while (i < P.length - 1 && z > P[i][1]) i++; return D[i - 1] + ((z - P[i - 1][1]) / (P[i][1] - P[i - 1][1])) * (D[i] - D[i - 1]); }, AY = AYAK_Z.map(zden), sk = zden(KULE_Z);
  const derin = (s) => 0.95 + 0.85 * Math.max(0, ...AY.map((a) => 1 - Math.abs(s - a) / 4.6)) ** 1.5; // kiriş ayağa yaklaşınca kalınlaşır
  // kiriş, konsol döşeme, kaldırım taşı
  const S = [...new Set([0, L, ...D.slice(1, -1), ...AY.flatMap((a) => (B.mobil ? [-4.6, 0, 4.6] : [-4.6, -3, -1.4, 0, 1.4, 3, 4.6]).map((e) => a + e))])].filter((s) => s >= 0 && s <= L).sort((a, b) => a - b), e = w + 0.55, g = w - 0.45;
  for (let i = 1; i < S.length; i++) {
    const a = al(S[i - 1]), b = al(S[i]), da = a.y - 0.38 - derin(a.s), db = b.y - 0.38 - derin(b.s);
    B.A.cok([k(a, -g, da), k(b, -g, db), k(b, g, db), k(a, g, da)], KOYU, ALT);
    B.A.cok([k(a, -w, a.y - 0.06), k(b, -w, b.y - 0.06), k(b, w, b.y - 0.06), k(a, w, a.y - 0.06)], '#3a3b3d', UST);
    for (const o of [1, -1]) { const n = yan(a, o); B.A.cok([k(a, o * g, da), k(b, o * g, db), k(b, o * g, b.y - 0.38), k(a, o * g, a.y - 0.38)], KIRIS, n); B.A.cok([k(a, o * g, a.y - 0.38), k(b, o * g, b.y - 0.38), k(b, o * e, b.y - 0.34), k(a, o * e, a.y - 0.34)], KOYU, ALT); }
  }
  const S2 = [BAS, BAS / 2, 0, ...sirala(B.mobil ? 6 : 12, (i) => (L * (i + 1)) / (B.mobil ? 6 : 12)), ...D.slice(1, -1)].sort((a, b) => a - b);
  for (let i = 1; i < S2.length; i++) { const a = al(S2[i - 1]), b = al(S2[i]); for (const o of [1, -1]) { const n = yan(a, o), alt = a.s < 0 ? 0.9 : 0.34;
    B.A.cok([k(a, o * e, a.y - alt), k(b, o * e, b.y - alt), k(b, o * e, b.y + 0.2), k(a, o * e, a.y + 0.2)], KREM, n); B.A.cok([k(a, o * (w - 0.02), a.y + 0.2), k(b, o * (w - 0.02), b.y + 0.2), k(b, o * e, b.y + 0.2), k(a, o * e, a.y + 0.2)], '#d8d1c2', UST); B.A.cok([k(a, o * (w - 0.02), a.y - 0.1), k(b, o * (w - 0.02), b.y - 0.1), k(b, o * (w - 0.02), b.y + 0.2), k(a, o * (w - 0.02), a.y + 0.2)], KREM, n.map((v) => -v));
    B.engel.push([...[0, 2].map((c) => k(a, o * (w + 0.32), 0)[c]), ...[0, 2].map((c) => k(b, o * (w + 0.32), 0)[c]), 0.16]); } }
  // ayaklar: yuvarlak uçlu perde; köprü başlarında kenar ayak
  for (const s of AY) { const q = al(s), alt = B.Y(...q.o) - 1.2, ust = q.y - 0.3 - derin(s), v = g - 0.75, U = q.t; B.kutu(...q.o, 0.5, v, alt, ust, KIRIS, { U, ust: false }); for (const o of [1, -1]) { const c = k(q, o * v, 0); B.boru([c[0], alt, c[2]], [c[0], ust, c[2]], 0.5, KREM, { m: B.mobil ? 6 : 12 }); } }
  for (const [s, o] of [[0.6, 1], [L - 0.6, -1]]) { const q = al(s); B.kutu(...q.o, 0.6, e - 0.05, B.Y(...q.o) - 2.2, q.y - 0.36, KIRIS, { U: q.t, ust: false }); void o; }
  // parmaklık: iki yatay, sık dikey çubuk
  const H = 1.22, dikey = B.mobil ? 1.1 : 0.21, r0 = w + 0.28, SR = [BAS]; while (SR.at(-1) < L - 0.05) SR.push(Math.min(L, SR.at(-1) + (B.mobil ? 9 : 2.6)));
  const kiris = (a, b, o, h0, h1, d) => { for (const f of [1, -1]) B.A.cok([k(a, o * (r0 + d * f), a.y + h0), k(b, o * (r0 + d * f), b.y + h0), k(b, o * (r0 + d * f), b.y + h1), k(a, o * (r0 + d * f), a.y + h1)], BEYAZ, yan(a, o * f)); if (!B.mobil || d > 0.04) B.A.cok([k(a, o * (r0 - d), a.y + h1), k(b, o * (r0 - d), b.y + h1), k(b, o * (r0 + d), b.y + h1), k(a, o * (r0 + d), a.y + h1)], BEYAZ, UST); };
  for (let i = 1; i < SR.length; i++) { const a = al(SR[i - 1]), b = al(SR[i]), l = SR[i] - SR[i - 1], m = Math.round(l / dikey); for (const o of [1, -1]) {
    kiris(a, b, o, H - 0.08, H, 0.045); kiris(a, b, o, 0.3, 0.35, 0.025); const p = k(a, o * r0, 0); B.kutu(p[0], p[2], 0.05, 0.05, a.y + 0.18, a.y + H + 0.03, BEYAZ, { U: a.t });
    for (let j = 1; j < m; j++) { const q = al(a.s + (l * j) / m), u = 0.02; for (const f of [1, -1]) B.A.cok([[q.o[0] - q.t[0] * u, q.o[1] - q.t[1] * u], [q.o[0] + q.t[0] * u, q.o[1] + q.t[1] * u]].flatMap(([x, z], c) => { const t = [x - q.t[1] * o * r0, z + q.t[0] * o * r0]; return c ? [[t[0], q.y + H - 0.08, t[1]], [t[0], q.y + 0.35, t[1]]] : [[t[0], q.y + 0.35, t[1]], [t[0], q.y + H - 0.08, t[1]]]; }), BEYAZ, yan(q, o * f)); } } }
  // kapı biçimli kule: konsol, iki ayak, üst kiriş, tepe kutusu
  const q = al(sk), U = q.t, HK = 13.5, v = w + 1.05; for (const o of [1, -1]) { const c = k(q, o * v, 0), t = k(q, o * (v - 0.75), 0); B.kutu(t[0], t[2], 0.95, 1.35, q.y - 1.35, q.y - 0.36, KIRIS, { U, alt: true }); B.kutu(c[0], c[2], 0.55, 0.42, q.y - 0.5, q.y + HK, BEYAZ, { U, gece: [SOGUK, 0.05] }); B.kutu(c[0], c[2], 0.62, 0.5, q.y - 0.36, q.y + 0.5, KREM, { U }); B.kutu(c[0], c[2], 0.42, 0.34, q.y + HK, q.y + HK + 0.55, '#fbfaf6', { U, gece: [SOGUK, 0.5] }); }
  B.kutu(...q.o, 0.36, v - 0.4, q.y + HK - 1.15, q.y + HK - 0.2, BEYAZ, { U, alt: true, gece: [SOGUK, 0.05] });
  // süs halatı: kulenin doğu ayağından kuzey başına sarkar, ince askılar zikzak iner (videoda yalnız bu yanda görünüyor)
  const UZ = 38, o = -1, hal = (u) => 1.25 + (HK - 1.6) * (1 - u) ** 2, nok = (u, h) => { const c = al(sk - 0.5 - UZ * u); return k(c, o * (w + 0.4), c.y + h); }, N = B.mobil ? 8 : 20; for (let i = 0; i < N; i++) B.boru(nok(i / N, hal(i / N)), nok((i + 1) / N, hal((i + 1) / N)), B.mobil ? 0.05 : 0.035, '#e4e2da', { m: 3 });
  const as = B.mobil ? 10 : 26; for (let i = 1; i < as; i++) { const u = i / as, a = nok(u, hal(u)); for (const s of B.mobil ? [0] : [-0.45, 0.45]) { const c = nok(Math.min(1, Math.max(0, u + s / as)), H); for (const f of [1, -1]) B.A.cok([[a[0] - U[0] * 0.012, a[1], a[2] - U[1] * 0.012], [a[0] + U[0] * 0.012, a[1], a[2] + U[1] * 0.012], [c[0] + U[0] * 0.012, c[1], c[2] + U[1] * 0.012], [c[0] - U[0] * 0.012, c[1], c[2] - U[1] * 0.012]], '#d5d3ca', yan(q, o * f)); } }
  // güneş panelli yeşil lamba, kulenin hemen kuzeyinde
  { const c = al(sk - 2.2), a = k(c, o * (w + 0.12), 0), y = c.y + 0.2; B.boru([a[0], y, a[2]], [a[0], y + 3.3, a[2]], 0.055, '#2f9e86', { m: B.mobil ? 4 : 6 }); const t = k(c, o * (w - 0.5), 0); B.boru([a[0], y + 2.9, a[2]], [t[0], y + 3, t[2]], 0.035, '#2f9e86', { m: 3 }); B.kutu(t[0], t[2], 0.24, 0.1, y + 2.94, y + 3.03, '#e9ecec', { U, alt: true, gece: [SOGUK, 0.95] }); B.lamba.push([t[0], y + 2.9, t[2]]);
    const pn = (u2, v2, h) => [a[0] + U[0] * u2 - U[1] * o * v2, y + h, a[2] + U[1] * u2 + U[0] * o * v2], K = [pn(-0.42, -0.3, 3.62), pn(0.42, -0.3, 3.62), pn(0.42, 0.3, 3.32), pn(-0.42, 0.3, 3.32)]; B.M.cok(K, '#22304a', UST); B.A.cok(K.map((p) => [p[0], p[1] - 0.04, p[2]]), '#c9cdcf', ALT); }
}

function kiyiCiz(B) { // kuzey ayağın doğusundaki küçük oyun yeri (beyaz-siyah bordürlü toprak alan) ve yeşilli konteyner
  const { W, yari: r } = OYUN, E = dik([-r, -r, r, r]).map((q) => W(...q)); B.yama([E[3], E[2], E[1], E[0]], 0.16, '#a58f72', { adim: B.mobil ? 7 : 3 });
  const K = [...E.keys()]; for (const i of K) { const a = E[i], b = E[(i + 1) % 4], n = B.mobil ? 6 : 14, d = [(b[0] - a[0]) / uz(a, b), (b[1] - a[1]) / uz(a, b)]; for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], y = B.Y(...c); B.kutu(...c, uz(a, b) / n / 2, 0.09, y - 0.3, y + 0.24, j % 2 ? '#2d2f31' : '#f1f1ec', { U: d }); } }
  // oyun kulesi: dört direk, iki kat döşeme, sivri dam, sarı kaydırak, mavi boru kaydırak, merdiven
  const y = Math.max(B.Y(...W(0, 0)), ...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map((q) => B.Y(...W(...q)))) + 0.1, U = W.U, kt = (u, v, a, b, h0, h1, c, s) => B.kutu(...W(u, v), a, b, y + h0, y + h1, c, { U, ...s }), n3 = (u, v, h) => { const w = W(u, v); return [w[0], y + h, w[1]]; };
  for (const s of [-1, 1]) for (const t of [-1, 1]) kt(s * 0.8, t * 0.8, 0.06, 0.06, -0.4, 2.75, '#2f6fc0', { ust: false }); kt(0, 0, 0.85, 0.85, 1.25, 1.36, '#3d9a4b', { alt: true });
  { const T = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, t]) => n3(s, t, 2.7)); T.forEach((a, i) => { const c = [(a[0] + T[(i + 1) % 4][0]) / 2 - W(0, 0)[0], 0.6, (a[2] + T[(i + 1) % 4][2]) / 2 - W(0, 0)[1]]; B.A.cok([a, T[(i + 1) % 4], n3(0, 0, 3.7)], i % 2 ? '#f0c326' : '#e8b71d', c); }); B.A.cok(T, '#b98f16', ALT); }
  for (const s of [-1, 1]) { kt(s * 0.82, 0, 0.03, 0.75, 1.36, 2.05, '#3d9a4b'); } B.A.cok([n3(-0.3, 0.85, 1.36), n3(0.3, 0.85, 1.36), n3(0.3, 3.6, 0.2), n3(-0.3, 3.6, 0.2)], '#f0c326', UST); B.A.cok([n3(-0.3, 0.85, 1.3), n3(0.3, 0.85, 1.3), n3(0.3, 3.6, 0.14), n3(-0.3, 3.6, 0.14)], '#c79d14', ALT);
  for (const s of [-1, 1]) for (const f of [1, -1]) B.A.cok([n3(s * 0.3, 0.85, 1.3), n3(s * 0.3, 3.6, 0.14), n3(s * 0.3, 3.6, 0.42), n3(s * 0.3, 0.85, 1.62)], '#e8b71d', [U[0] * s * f, 0, U[1] * s * f]);
  B.boru(n3(-0.85, 0, 1.75), n3(-2.2, 0.3, 1.2), 0.38, '#2f7fd0', { m: B.mobil ? 5 : 10 }); B.boru(n3(-2.2, 0.3, 1.2), n3(-3.3, 0.6, 0.35), 0.38, '#2f7fd0', { m: B.mobil ? 5 : 10 });
  if (!B.mobil) for (let i = 0; i < 5; i++) kt(0, -0.95 - 0.2 * (4 - i), 0.35, 0.1, 0.22 + i * 0.25, 0.27 + i * 0.25, '#2f6fc0', { alt: true }); for (const s of [-0.38, 0.38]) B.boru(n3(s, -1.95, 0), n3(s, -0.8, 1.4), 0.04, '#2f6fc0', { m: 3 });
  B.engel.push([...W(0, -1.2), ...W(0, 1.6), 0.95]); B.engel.push([...W(-0.8, 0), ...W(-3, 0.5), 0.45]);
  // iki kişilik salıncak
  if (!B.mobil) { const z = -3.9; for (const s of [-1.7, 1.7]) for (const t of [-0.8, 0.8]) B.boru(n3(s + 1.6, z + t, -0.2), n3(s + 1.6, z, 2.2), 0.045, '#d23b3b', { m: 5 }); B.boru(n3(-0.1, z, 2.2), n3(3.3, z, 2.2), 0.045, '#d23b3b', { m: 5 }); for (const s of [0.8, 2.4]) { for (const e of [-0.22, 0.22]) B.boru(n3(s + e, z, 2.2), n3(s + e, z, 0.55), 0.012, '#8b9294', { m: 3 }); kt(s, z, 0.26, 0.12, 0.5, 0.55, '#1f2224', { alt: true }); } }
  { const { W: k, r: [a, b, c, d] } = KONT, E2 = dunya(k, KONT.r), yk = Math.max(...E2.map((q) => B.Y(...q))) + 0.15, m = k(0, 0); B.kutu(...m, c, d, Math.min(...E2.map((q) => B.Y(...q))) - 0.4, yk, '#a7a29a', { U: k.U }); B.kutu(...m, c, d, yk, yk + 2.5, '#e9eef2', { U: k.U }); B.kutu(...m, c + 0.12, d + 0.12, yk + 2.5, yk + 2.68, '#4a5660', { U: k.U, alt: true });
    for (const [u, w2, h0, h1, renk] of [[-1.2, 0.45, 0.05, 2.05, '#5b7f9d'], [1.3, 0.6, 1, 1.9, '#2b3742']]) { const p = k(u, d + 0.03), q = [k(u - w2, d + 0.03), k(u + w2, d + 0.03)]; void p; B.A.cok([[q[0][0], yk + h0, q[0][1]], [q[1][0], yk + h0, q[1][1]], [q[1][0], yk + h1, q[1][1]], [q[0][0], yk + h1, q[0][1]]], renk, [k.V[0], 0, k.V[1]]); }
    E2.forEach((q, i) => B.engel.push([...q, ...E2[(i + 1) % 4], 0.12])); void a; void b; }
}

export const KOPRU_OLCU = { TABAN, YURU: [[[62, 132], [66, 128.6]], [[24.5, 116], [40.6, 180], [56.4, 241]], [[36, 109.5], [44, 109.2]]] }; // deneme betiği için
export function kopruKur(zemin, { mobil = false } = {}) { return bolumKur('tutak_kopru', [['kopru', [42, 182], kopruCiz], ['kiyi', [58, 122], kiyiCiz]], zemin, mobil); }
