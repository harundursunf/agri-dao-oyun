// Tutak'ta köprünün karşı yakası: geniş saçaklı küçük cami, yanındaki kırmızı çatılı yapı ve önü açık mavi çatılı sıra; batıda bölünmüş yolun
// yaya üst geçidi, yol kıyısındaki beton bariyer ve yön levhası. Kodla çizim.
//   KARSI_YER | karsiVeri(sehir): dunyaKur'dan önce | karsiBos(x, z) | karsiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Yer ve taban: uydudan (2023-04-19). Görünüş: Harun'un videolarından (v6 0–24 sn, v1 87–100 sn). Yapıların adı ve ne iş gördüğü bilinmiyor, yazı yok.
// Tahmin: yükseklikler, minarenin boyu (~15 m, gölgesinden ve eğikliğinden), levhanın üstündeki işaretler. Üst geçide çıkılmaz: altından araba geçiyor, oyunda iki katlı yürüme yok.
import { bolumKur, sirala, uz, ara, cerceve, dunya, kotlu, yuzler, dort, pano, tohumla, pencere, tekPencere, camKapi, basamak, dukkan, parca, cokgen, duvarlar, kirma, besik, yerAc, tutakMi, duvarAyikla, icinde, bir, SICAK, SOGUK } from './tutak-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0], AK = '#eef0ef', CELIK = '#dfe4e5', YOLP = 0.5;
const CAMI = { W: cerceve([78.6, 337.2], -3.5), r: [-7.1, -6.8, 7.1, 6.8] }, EKODA = { W: cerceve([77.6, 352.6], -3.5), r: [-5, -4.2, 5, 4.2] }, KIRODA = { W: cerceve([85, 361.6], -3.5), r: [-4.6, -4, 4.6, 4] }, MIN = [83.4, 355.9], MINH = 0.88;
const KIRMIZI = { W: cerceve([62.7, 358.2], -4), r: [-8.4, -10.4, 8.4, 10.4] }, SIRA = [[31.6, 366], [53.6, 365.2], [53, 351.2], [30.8, 352.6]]; // SIRA: GB, GD, KD, KB
const TABAN = { cami: dunya(CAMI.W, CAMI.r), ekoda: dunya(EKODA.W, EKODA.r), kiroda: dunya(KIRODA.W, KIRODA.r), kirmizi: dunya(KIRMIZI.W, KIRMIZI.r), sira: SIRA };
const AVLU = [[29.5, 340], [66, 337], [66, 327], [89.5, 325.5], [91.5, 367], [54, 370], [30, 368]]; // cami ve yapıların önündeki açıklık
const GECIT = { a: [-292, 340.6], b: [-280.4, 370.6], orta: 0.43 }, GD = uz(GECIT.a, GECIT.b), GU = [(GECIT.b[0] - GECIT.a[0]) / GD, (GECIT.b[1] - GECIT.a[1]) / GD], MU = [-0.94, 0.342]; // MU: merdivenlerin indiği yön (batı-güneybatı)
const ayak = (p) => [[p[0] + 1, p[1] - 1.5], [p[0] + MU[0] * 10.5, p[1] + MU[1] * 10.5 - 1.5], [p[0] + MU[0] * 10.5 + 1.2, p[1] + MU[1] * 10.5 + 4], [p[0] + 2.4, p[1] + 3.6]], MER = [ayak(GECIT.a), ayak(GECIT.b)];
const BARIYER = [[-276.6, 334.6], [-257.5, 332.6], [-222.7, 326.4], [-160, 321], [-96, 315.3]], LEVHA = [[-160.3, 332.6], [-158.7, 345.4]];
const T = Object.values(TABAN), BOS = [...T, AVLU, ...MER];
export const KARSI_YER = [{ x: 62, z: 348, r: 45 }, { x: -286, z: 356, r: 30 }];
export const karsiBos = (x, z) => ((x > 28 && x < 93 && z > 324 && z < 372) || (x > -306 && x < -274 && z > 335 && z < 382)) && BOS.some((p) => icinde(x, z, p));
const duz = (p) => p.flat().map(bir);
export function karsiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakKarsi) return 0; const n = yerAc(sehir, 'karsi', TABAN); duvarAyikla(sehir, karsiBos); (sehir.sehirZemin ??= []).push({ p: duz(AVLU), t: 'otopark' });
  const yol = sehir.yollar.find((y) => y.s === 'servis' && y.p.length > 12 && Math.hypot(y.p.at(-2) + 296.3, y.p.at(-1) - 363.8) < 3); if (yol) { const i = yol.p.findIndex((v, k) => k % 2 === 0 && v < -230); yol.p = [...yol.p.slice(0, i), -240.4, 360.4, -252, 358.6, -262, 355.6]; } // patika üst geçidin merdiveninden değil, uydudaki gibi doğusundan yola bağlanır
  (sehir.agacOlculu ??= []).push(duz(AVLU), ...MER.map(duz));
  const A = (sehir.mahalleAgac ??= []); for (let x = -150; x < -20; x += 9) A.push([x, bir(((322.5 - (x + 115.6) * 0.0941) + (344.4 - (x + 211.2) * 0.1018)) / 2), 1, 1.8 + ((-x * 37) % 7) / 10]); sehir.tutakKarsi = true; return n; // refüjdeki küçük yuvarlak ağaçlar (video)
}

const kemerli = (B, F, s, y, w, h) => { const r = w / 2, k = (R) => [[s - R, y - (R - r)], [s + R, y - (R - r)], ...sirala(B.mobil ? 5 : 9, (i) => { const a = (i / (B.mobil ? 4 : 8)) * Math.PI; return [s + R * Math.cos(a), y + h - r + R * Math.sin(a)]; })]; if (!B.mobil) cokgen(B, k(r + 0.12).map(([a, b]) => F.P(a, b, 0.03)), '#f4f1ea', F.n); tekPencere(B, F, s, y, w, h, { N: k(r), o: 0.05, stil: 2 }); };

function camiCiz(B) {
  const { W, r } = CAMI, P = dunya(W, r), { y0 } = kotlu(B, P), H = 4.6, L = duvarlar(B, P, y0, H, '#ecd9cf', '#b7aea4');
  L.forEach((F, i) => { const n = 4; for (let e = 0; e < n; e++) { const s = (F.L * (e + 0.5)) / n; if (i === 1 && e === 1) { camKapi(B, F, s - 1.1, s + 1.1, y0, y0 + 2.6, { cerceve: '#6a4630' }); basamak(B, F, s, 1.6, 1.3, y0); B.lamba.push(F.P(s, y0 + 2.8, 1.2)); } else kemerli(B, F, s, y0 + 0.95, 1.25, 2.6); } });
  kirma(B, W, r, y0 + H + 0.2, 1.35, 1.7, '#cfd3d2', '#b2b7b7');
  // ince beyaz minare: kaide, gövde, şerefe, petek, külah, alem
  { const [x, z] = MIN, y = Math.min(y0, B.Y(x, z)) - 0.6, t = y0, m = B.mobil ? 6 : 12, b = (a, c, r1, r2, renk = AK, ek) => B.boru([x, t + a * MINH, z], [x, t + c * MINH, z], r1, renk, { r2, m, ...ek }); B.kutu(x, z, 0.8, 0.8, y, t + 4.4 * MINH, AK, { U: W.U }); b(4.4, 5.3, 0.95, 0.72); b(5.3, 10.6, 0.72, 0.66); b(10.6, 11.2, 0.66, 1.2); b(11.2, 12, 1.2, 1.2, '#e2e5e4', { uc: true }); b(12, 13.9, 0.56, 0.54); b(13.9, 16.9, 0.66, 0, '#8f999c', { G: B.M }); if (!B.mobil) b(16.8, 17.5, 0.035, 0.035, '#c9a94b', { m: 4 }); B.engel.push([x, z, x, z, 0.9]); B.lamba.push([x, t + 12.6 * MINH, z]); }
  // arkadaki iki alçak oda
  for (const [o, h, dam, damK, yuk] of [[EKODA, 3, '#c4c8c8', '#a3a8a8', 0.7], [KIRODA, 2.9, '#b0523f', '#8a3c2e', 1.3]]) { const Q = dunya(o.W, o.r), k = kotlu(B, Q), LQ = duvarlar(B, Q, k.y0, h, '#e9dfd2', '#b7aea4'); kirma(B, o.W, o.r, k.y0 + h + 0.18, 0.45, yuk, dam, damK); for (const i of [1, 3]) for (const f of [0.3, 0.7]) pencere(B, LQ[i], LQ[i].L * f, k.y0 + 1, 1.1, 1.1); }
}

function yapiCiz(B) {
  { const { W, r } = KIRMIZI, P = dunya(W, r), { y0 } = kotlu(B, P), H = 5.6, L = duvarlar(B, P, y0, H, '#eee6dc', '#a9a59c'); kirma(B, W, r, y0 + H + 0.22, 0.7, 2.6, '#b8473a', '#8b3128');
    L.forEach((F, i) => { const n = i % 2 ? 6 : 5; for (let e = 0; e < n; e++) { const s = (F.L * (e + 0.5)) / n; pencere(B, F, s, y0 + 3.55, 1.5, 1.15); if (i === 2) dukkan(B, F, s - 1.45, s + 1.45, y0, y0 + 2.7, { kapali: e % 3 === 1 }); else if (i !== 0 || e % 2) pencere(B, F, s, y0 + 0.95, 1.4, 1.3); } });
    const F = L[2]; B.lamba.push(F.P(F.L / 2, y0 + 2.8, 1.5)); if (!B.mobil) for (let e = 0; e <= 5; e++) { const c = F.P(0.25 + ((F.L - 0.5) * e) / 5, 0, 1.7); B.kutu(c[0], c[2], 0.14, 0.14, B.Y(c[0], c[2]) - 0.3, y0 + 2.85, '#f3f0ea', { U: F.d, ust: false }); B.engel.push([c[0], c[2], c[0], c[2], 0.18]); } const a = F.P(F.L / 2, 0, 0.95); B.kutu(a[0], a[2], F.L / 2 + 0.1, 0.98, y0 + 2.85, y0 + 3.15, '#f3f0ea', { U: F.d, alt: true }); }
  { const { y0 } = kotlu(B, SIRA), H = 3.7, F = yuzler(SIRA)[2], n = 7, d = [-F.n[0], -F.n[2]], ic = 5.2, R = SIRA.map((q) => [...q]), GERI = [R[0], R[1], [R[2][0] + d[0] * ic, R[2][1] + d[1] * ic], [R[3][0] + d[0] * ic, R[3][1] + d[1] * ic]], L = duvarlar(B, GERI, y0, H, '#e4dccf', '#a9a59c'); // önü açık: arka duvar 5 m içeride
    besik(B, [R[3], R[0], R[1], R[2]], y0 + H + 0.2, 1.5, '#4c7fa6', '#3a6484', { duvar: '#e4dccf', sacak: 0.4 }); B.yama([R[3], R[2], GERI[2], GERI[3]], 0.12, '#a7a29a', { adim: B.mobil ? 12 : 5 }); for (let e = 0; e <= n; e++) { const c = F.P(0.2 + ((F.L - 0.4) * e) / n, 0, -0.2); B.kutu(c[0], c[2], 0.16, 0.16, B.Y(c[0], c[2]) - 0.4, y0 + H - 0.02, '#f3f0ea', { U: F.d, ust: false }); B.engel.push([c[0], c[2], c[0], c[2], 0.2]); }
    pano(B, F, 0, F.L, y0 + H - 0.55, y0 + H + 0.02, '#f3f0ea', 0); for (let e = 0; e < n; e++) { const G = L[2], s = (G.L * (e + 0.5)) / n; dukkan(B, G, s - 1.35, s + 1.35, y0, y0 + 2.6, { kapali: e % 3 === 0 }); } for (const f of [0.25, 0.75]) B.lamba.push(F.P(F.L * f, y0 + 3, -1.6));
    for (const [a, b] of [[R[3], GERI[3]], [GERI[2], R[2]]]) { const K = yuzler([a, b])[0]; for (const s of [1, -1]) B.A.cok(dort(K, 0, K.L, y0 - 0.8, y0 + H), '#e4dccf', K.n.map((v) => v * s)); B.engel.push([...a, ...b, 0.15]); } }
}

function gecitCiz(B) { // çelik yaya üst geçidi: korkuluklu tabliye, ortada tek ayak, iki uçta katlanan merdiven
  const { a, b, orta } = GECIT, yol = Math.max(...[0.15, 0.25, 0.35, 0.55, 0.7, 0.8].map((t) => B.Y(...ara(a, b, t)))) + YOLP, D = yol + 5.7, U = GU, V = [-U[1], U[0]], m = ara(a, b, 0.5), w = 1.15, p = (s, v, y) => [a[0] + U[0] * s + V[0] * v, y, a[1] + U[1] * s + V[1] * v];
  B.kutu(...m, GD / 2 + 0.9, w, D - 0.42, D, CELIK, { U, alt: true, ustRenk: '#b9bfc1' });
  const kork = (P, Q, h = 1.15) => { const l = Math.hypot(Q[0] - P[0], Q[2] - P[2]), d = [(Q[0] - P[0]) / l, (Q[2] - P[2]) / l], n = B.mobil ? 2 : Math.round(l / 0.32); for (const f of [1, -1]) { const N = [-d[1] * f, 0, d[0] * f], o = (q, y) => [q[0] + N[0] * 0.025, q[1] + y, q[2] + N[2] * 0.025]; for (const [y0, y1] of [[h - 0.07, h], [0.1, 0.16], ...(B.mobil ? [[0.55, 0.63]] : [])]) B.A.cok([o(P, y0), o(Q, y0), o(Q, y1), o(P, y1)], AK, N); for (let i = 0; i <= n; i++) { const q = P.map((v, e) => v + ((Q[e] - v) * i) / n), t = i % 6 === 0 ? 0.04 : 0.014, k = (s, y) => [q[0] + d[0] * s * t + N[0] * 0.02, q[1] + y, q[2] + d[1] * s * t + N[2] * 0.02]; B.A.cok([k(-1, 0), k(1, 0), k(1, h), k(-1, h)], AK, N); } } };
  for (const v of [-1, 1]) kork(p(v < 0 ? -0.9 : 1.4, v * (w - 0.05), D), p(v < 0 ? GD + 0.9 : GD - 0.0, v * (w - 0.05), D)); // batı yüzü merdiven başlarında açık
  const dir = (q, yari, ust) => { const y = B.Y(...q); B.kutu(...q, yari, yari, y - 0.5, ust, CELIK, { U, ust: false }); B.engel.push([...q, ...q, yari + 0.15]); }; { const c = ara(a, b, orta); B.kutu(...c, 0.3, 0.75, B.Y(...c) - 0.6, D - 0.42, CELIK, { U, ust: false }); B.kutu(...c, 0.6, 1.1, B.Y(...c) - 0.6, B.Y(...c) + YOLP + 0.3, '#c9c5bb', { U }); B.engel.push([...c, ...c, 1]); }
  for (const [uc, yon] of [[a, 1], [b, 1]]) { // ilk kol batıya iner, sahanlıkta döner, ikinci kol yola paralel geri gelir
    const N = [-MU[1] * yon, MU[0] * yon], g = 0.85, bas = [uc[0] + MU[0] * 1.2, uc[1] + MU[1] * 1.2], L = 7.2, yer = B.Y(uc[0] + MU[0] * 5, uc[1] + MU[1] * 5) + 0.1, orY = (D + yer) / 2, K = (s, v) => [bas[0] + MU[0] * s + N[0] * v, bas[1] + MU[1] * s + N[1] * v], vS = -2 * g - 0.15, n = B.mobil ? 6 : 17;
    for (const [v0, s0, s1, y0, y1] of [[0, 0, L, D, orY], [vS, L, 0.3, orY, yer]]) { for (let i = 0; i < n; i++) { const s = s0 + ((s1 - s0) * (i + 0.5)) / n, y = y0 + ((y1 - y0) * (i + 0.5)) / n; B.kutu(...K(s, v0), Math.abs(s1 - s0) / n / 2 + 0.01, g, y - 0.16, y, i % 2 ? '#c4cacc' : '#d3d8d9', { U: MU, alt: !B.mobil }); } for (const o of [-1, 1]) { const A = K(s0, v0 + o * g), C = K(s1, v0 + o * g); kork([A[0], y0, A[1]], [C[0], y1, C[1]], 1.05); for (const f of [1, -1]) B.A.cok([[A[0], y0 - 0.38, A[1]], [C[0], y1 - 0.38, C[1]], [C[0], y1 + 0.05, C[1]], [A[0], y0 + 0.05, A[1]]], CELIK, [N[0] * f, 0, N[1] * f]); } }
    const c = K(L + 0.75, vS / 2); B.kutu(...c, 0.8, g * 2 + 0.1, orY - 0.2, orY, '#c4cacc', { U: MU, alt: true }); { const q = [K(L + 1.5, -vS * 0 + g), K(L + 1.5, vS - g)]; kork([q[0][0], orY, q[0][1]], [q[1][0], orY, q[1][1]], 1.05); } for (const v of [0, vS]) dir(K(L + 1.2, v), 0.13, orY - 0.2); dir([uc[0] + V[0] * 0.8, uc[1] + V[1] * 0.8], 0.17, D - 0.42); dir([uc[0] - V[0] * 0.8, uc[1] - V[1] * 0.8], 0.17, D - 0.42); { const h = K(0.6, 0); B.kutu(...h, 0.75, g, D - 0.2, D, '#c4cacc', { U: MU, alt: true }); }
    B.engel.push([...K(-0.5, 0), ...K(L + 1.2, 0), g], [...K(0.4, vS), ...K(L + 1.2, vS), g]); }
}

function yolCiz(B) { // kuzey kıyıdaki beton bariyer ve güney yolun üstündeki levha
  for (let i = 1; i < BARIYER.length; i++) B.duvar(BARIYER[i - 1], BARIYER[i], YOLP + 0.85, 0.34, '#dcd6c8', { ust: '#c8c2b4', adim: B.mobil ? 16 : 8 });
  const [p, q] = LEVHA, l = uz(p, q), U = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], y = Math.max(B.Y(...p), B.Y(...q)) + YOLP, m = ara(p, q, 0.5), h = 6; for (const c of LEVHA) { B.boru([c[0], B.Y(...c) - 0.5, c[1]], [c[0], y + h + 1.1, c[1]], 0.16, '#a9b0b3', { r2: 0.13, m: B.mobil ? 5 : 8, G: B.M }); B.engel.push([...c, ...c, 0.35]); } for (const e of [0.1, 1]) B.boru([p[0], y + h + e, p[1]], [q[0], y + h + e, q[1]], 0.09, '#a9b0b3', { m: 4, G: B.M });
  const s = (u, v, o) => { const k = [m[0] + U[0] * u, m[1] + U[1] * u]; return [k[0] + U[1] * o, y + h - 0.35 + v, k[1] - U[0] * o]; }, n = [U[1], 0, -U[0]], yon = n[0] < 0 ? 1 : -1, K = (u0, u1, v0, v1, renk, o, ek) => B.A.cok([s(u0, v0, o * yon), s(u1, v0, o * yon), s(u1, v1, o * yon), s(u0, v1, o * yon)], renk, n.map((v) => v * yon * Math.sign(o)), ek);
  for (const c of [-2.9, 2.9]) { K(c - 2.4, c + 2.4, 0, 1.9, '#f2f4f4', 0.14, { gece: [SOGUK, 0.12] }); K(c - 2.3, c + 2.3, 0.1, 1.8, '#1f5fa8', 0.155, { gece: [SOGUK, 0.2] }); K(c - 2.4, c + 2.4, 0, 1.9, '#9aa1a4', -0.12); for (const [u, w] of [[-0.12, 0.24]]) K(c + u, c + u + w, 0.35, 1.15, '#f2f4f4', 0.17, { gece: [SOGUK, 0.25] }); B.A.cok([s(c - 0.42, 1.1, 0.17 * yon), s(c + 0.42, 1.1, 0.17 * yon), s(c, 1.6, 0.17 * yon)], '#f2f4f4', n.map((v) => v * yon), { gece: [SOGUK, 0.25] }); }
}

export const KARSI_OLCU = { TABAN, YURU: [[[92, 326], [88.6, 331], [90, 350]], [[60, 342], [42, 344], [42, 354]], [[-296, 336], [-302, 336]]] }; // deneme betiği için
export function karsiKur(zemin, { mobil = false } = {}) { tohumla(37); return bolumKur('tutak_karsi', [['cami', [78, 340], (B) => { camiCiz(B); yapiCiz(B); }], ['gecit', [-286, 356], (B) => { gecitCiz(B); yolCiz(B); }]], zemin, mobil); }
