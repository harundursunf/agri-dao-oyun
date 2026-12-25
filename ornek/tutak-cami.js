// Tutak kasabasının beş camisi: çarşı, kuzey, doğu, batı, kuzeybatı. Kodla çizim. (Köprünün karşı yakasındaki küçük cami: ornek/tutak-karsi.js)
//   CAMI_YER | camiVeri(sehir): dunyaKur'dan önce | camiBos(x, z) | camiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Yer, taban, çatı biçimi ve rengi, kubbe, minarenin yeri uydudan (2023-04-19). Çarşı camisinin taş minaresi, taş duvarı ve son cemaat yerinin gümüş kubbeleri Harun'un videosundan (v4 24. sn).
// Kuzeybatı camisi (dere vadisinin batısı) haritada yok, uydudan bulundu: kırmızı kırma çatı, döşeli ve duvarlı avlu, güneydoğusunda beyaz minare.
// Minare boyu iki ölçüden: uydudaki eğikliği (boy × 0,214) ve gölgesi. Tahmin: cephelerin pencere düzeni, kuzey, doğu ve batı camilerinin duvar rengi. Adları bilinmiyor, yönüyle anılıyor.
import { bolumKur, sirala, uz, ara, cerceve, dunya, icinde, duvarlar, kirma, yuzler, dort, pano, parca, cokgen, duzlem, tekPencere, TIP, kotlu, serit, yerAc, tutakMi, duvarAyikla, SICAK } from './tutak-ortak.js';
import { kodUV } from './bina-cephe.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
const C = { W: cerceve([-173.6, -95.2], 2.8), r: [-8.3, -10, 8.3, 10], ek: [-5.8, -17.8, 7.9, -10], sundurma: [-5.8, -21.4, 7.9, -17.8], m: [-183, -106.9], h: 27 };
const K = { W: cerceve([-359, -469.9], 2.5), r: [-8.4, -5.4, 8.4, 5.4], W2: cerceve([-360.7, -457.2], 5), r2: [-6, -7, 6, 7], m: [-369.3, -463.4], h: 24 };
const D = { W: cerceve([391.8, -2], 15), r: [-5.6, -7.6, 5.6, 7.6], W2: cerceve([401.6, -3.4], 15), r2: [-4, -9.8, 4, 9.8], sundurma: [-4.6, -12.6, 5, -7.6], m: [385.9, -8.3], h: 22 };
const BT = { W: cerceve([-1203.4, -82.2], 4.5), r: [-5.6, -9.6, 5.6, 9.6], giris: [5.6, -8.2, 8.6, -3.2], kubbe: [-0.4, 2, 3.4], m: [-1210.6, -85.4], h: 22 };
const KB = { W: cerceve([-869.2, -816.1], -8.9), r: [-8.9, -6.3, 8.9, 6.3], m: [-862.3, -807.4], h: 21, avlu: [[-881.8, -821.6], [-877.6, -802.6], [-851.6, -810.4], [-853.4, -828.6], [-861.2, -826.2]] };
const TABAN = { kb: dunya(KB.W, KB.r), carsi: dunya(C.W, C.r), carsi_ek: dunya(C.W, C.ek), kuzey: dunya(K.W, K.r), kuzey_ek: dunya(K.W2, K.r2), dogu: dunya(D.W, D.r), dogu_ek: dunya(D.W2, D.r2), bati: dunya(BT.W, BT.r), bati_ek: dunya(BT.W, BT.giris) };
const SUN = [dunya(C.W, C.sundurma), dunya(D.W, D.sundurma)], MIN = [C.m, K.m, D.m, BT.m, KB.m];
export const CAMI_YER = [{ ad: 'Çarşı camisi', x: -174, z: -99, r: 40 }, { ad: 'Kuzey camisi', x: -360, z: -464, r: 35 }, { ad: 'Doğu camisi', x: 395, z: -4, r: 35 }, { ad: 'Batı camisi', x: -1204, z: -83, r: 35 }, { ad: 'Kuzeybatı camisi', x: -868, z: -816, r: 35 }];
const KUT = Object.values(TABAN).concat(SUN), yakinMi = (x, z) => CAMI_YER.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
const genis = KUT.map((P) => { const o = P.reduce((t, q) => [t[0] + q[0] / 4, t[1] + q[1] / 4], [0, 0]); return P.map((q) => { const l = uz(o, q); return [q[0] + ((q[0] - o[0]) * 1.4) / l, q[1] + ((q[1] - o[1]) * 1.4) / l]; }); });
export const camiBos = (x, z) => yakinMi(x, z) && (icinde(x, z, KB.avlu) || genis.some((P) => icinde(x, z, P)) || MIN.some((m) => uz(m, [x, z]) < 2.3));
export function camiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakCami) return 0; const n = yerAc(sehir, 'cami', TABAN, { temiz: SUN }); duvarAyikla(sehir, camiBos); (sehir.agacOlculu ??= []).push(KB.avlu.flat()); sehir.tutakCami = true; return n;
}

// kemerli pencere: s orta, y alt kenar, w en, h kemerin tepesine kadar
function kemerP(B, F, s, y, w, h, { cam, sove = '#efeadf' } = {}) {
  const n = B.mobil ? 4 : 8, yay = (e) => { const a = w / 2 + e; return [[s - a, y - e], [s + a, y - e], ...sirala(n + 1, (i) => [s + a * Math.cos((i / n) * Math.PI), y + h - w / 2 + a * Math.sin((i / n) * Math.PI)])]; }, P = (N, o) => N.map(([a, b]) => F.P(a, b, o));
  if (!B.mobil) cokgen(B, P(yay(0.13), 0.035), sove, F.n); if (cam) cokgen(B, P(yay(0), 0.055), cam, F.n); else { tekPencere(B, F, s, y, w, h, { N: yay(0), o: 0.055, stil: 2, cerceve: '#e9e5da' }); if (!B.mobil) parca(B, F, s - 0.03, s + 0.03, y + 0.05, y + h - 0.1, '#e9e5da', 0.065, TIP.PVC); if (!B.mobil) parca(B, F, s - w / 2, s + w / 2, y + h - w / 2 - 0.03, y + h - w / 2 + 0.03, '#e9e5da', 0.065, TIP.PVC); }
}
const pencereler = (B, F, y, n, w, h, ek = {}) => { for (let i = 0; i < n; i++) { const s = (F.L * (i + 0.5)) / n; if (ek.atla?.(s)) continue; kemerP(B, F, s, y, w, h, ek); } };
function kapi(B, F, s, y0, w = 2, h = 2.9) { kemerP(B, F, s, y0, w + 0.7, h + 0.5, { cam: '#d8cdb8' }); const n = B.mobil ? 4 : 8, o = 0.09; B.A.cok([F.P(s - w / 2, y0, o), F.P(s + w / 2, y0, o), ...sirala(n + 1, (i) => F.P(s + (w / 2) * Math.cos((i / n) * Math.PI), y0 + h - w / 2 + (w / 2) * Math.sin((i / n) * Math.PI), o))], '#5a3a26', F.n, { gece: [SICAK, 0.12] }); }
function kubbe(B, [x, z], y, r, renk, { kasnak = 0.5, kr = '#d9d3c6', basik = 0.86 } = {}) {
  const n = B.mobil ? 10 : r > 2.5 ? 28 : 18, m = B.mobil ? 3 : r > 2.5 ? 8 : 5; if (kasnak) B.boru([x, y, z], [x, y + kasnak, z], r * 1.04, kr, { m: n });
  const q = (i, j) => { const a = (j / m) * (Math.PI / 2), t = (i / n) * 2 * Math.PI, c = Math.cos(a), N = [c * Math.cos(t), Math.sin(a), c * Math.sin(t)]; return { p: [x + r * N[0], y + kasnak + r * basik * N[1], z + r * N[2]], n: N }; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const L = j === m - 1 ? [q(i, j), q(i + 1, j), q(0, m)] : [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; B.M.cok(L.map((v) => v.p), renk, L[0].n, { nk: L.map((v) => v.n) }); }
  B.boru([x, y + kasnak + r * basik - 0.05, z], [x, y + kasnak + r * basik + 0.35 + r * 0.22, z], 0.06, '#c9a94e', { m: 4, r2: 0.02 });
}
// minare: kaide, pabuç, gövde (taşta açık-koyu kuşaklı), şerefe, petek, külah, alem
function minare(B, m, h, renk, { kusak, kaide = renk, kulah = '#8d979c', r = 0.95, tas } = {}) {
  const [x, z] = m, y = B.Y(x, z), n = B.mobil ? 8 : 16, s = y + h * 0.66, k = 4.6, G = tas ? B.TAS : B.A, P = (a, b, r1, r2, c, ek) => B.boru([x, a, z], [x, b, z], r1, c, { m: n, r2, G, ...ek });
  B.kutu(x, z, 1.3, 1.3, y - 1, y + k, kaide, { ustRenk: '#cfc8ba', G }); B.kutu(x, z, 1.42, 1.42, y + k - 0.25, y + k, '#d8d1c2', { alt: true }); P(y + k, y + k + 1.5, 1.28, r, kaide);
  const a0 = y + k + 1.5, N = kusak && !B.mobil ? Math.round((s - 1 - a0) / 1.1) : 1; for (let i = 0; i < N; i++) { const t = (e) => r - 0.1 * (e / N); P(a0 + ((s - 1 - a0) * i) / N, a0 + ((s - 1 - a0) * (i + 1)) / N, t(i), t(i + 1), kusak && i % 2 ? kusak : renk); }
  P(s - 1, s, r - 0.1, r + 0.55, '#d8d1c2'); P(s, s + 0.12, r + 0.62, r + 0.62, '#e4ded0', { uc: true, gece: [SICAK, 0.25] }); if (B.mobil) P(s + 0.12, s + 1.05, r + 0.55, r + 0.55, '#d8d1c2', { gece: [SICAK, 0.2] }); else { P(s + 0.95, s + 1.05, r + 0.58, r + 0.58, '#e4ded0'); for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI, u = r + 0.55; B.boru([x + u * Math.cos(a), s + 0.1, z + u * Math.sin(a)], [x + u * Math.cos(a), s + 1, z + u * Math.sin(a)], 0.035, '#e4ded0', { m: 3 }); } }
  const pt = y + h * 0.84; P(s + 0.1, pt, r - 0.28, r - 0.3, renk); P(pt, pt + 0.2, r - 0.12, r - 0.12, '#d8d1c2'); P(pt + 0.2, y + h - 0.9, r - 0.12, 0.02, kulah, { G: B.M }); P(y + h - 1.1, y + h, 0.05, 0.02, '#c9a94e', { m: 4 }); B.engel.push([x, z, x + 0.01, z, 1.35]);
  for (const o of [2.2, 2.6]) { B.kutu(x + 0.9 * (o > 2.4 ? 1 : -1), z, 0.22, 0.22, s + o - 0.4, s + o, '#8b8f90'); } // hoparlör
}
function sundurma(B, W, r, h, dam, ayak, n) { // önü açık, ince direkli düz saçak
  const [a, b, c, d] = r, y = Math.max(...dunya(W, r).map((q) => B.Y(...q))) + h, o = W((a + c) / 2, (b + d) / 2); B.kutu(...o, (c - a) / 2 + 0.25, (d - b) / 2 + 0.1, y - 0.28, y, dam, { U: W.U, alt: true, ustRenk: '#c2bbad' });
  for (let i = 0; i < n; i++) { const p = W(a + 0.3 + ((c - a - 0.6) * i) / (n - 1), b + 0.3); B.kutu(...p, 0.16, 0.16, B.Y(...p) - 0.5, y - 0.28, ayak, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
}

function carsi(B) {
  const P = TABAN.carsi, { y0 } = kotlu(B, [...P, ...TABAN.carsi_ek]), H = 6.8, TAS = '#c0a48f', Y = duvarlar(B, P, y0, H, TAS, { tip: TIP.TAS }); kirma(B, C.W, C.r, y0 + H, 0.6, 2.9, '#a23f41', '#7d3034');
  Y.forEach((F, i) => { if (i === 2) { pencereler(B, F, y0 + 4.4, 5, 1.1, 1.7); return; } pencereler(B, F, y0 + 1.1, i % 2 ? 6 : 5, 1.35, 2.5); if (!B.mobil) { pencereler(B, F, y0 + 4.5, i % 2 ? 6 : 5, 1.05, 1.5); pano(B, F, 0, F.L, y0 + 4.02, y0 + 4.18, '#dccdb9', 0.05); } pano(B, F, 0, F.L, y0 + H - 0.4, y0 + H - 0.05, '#dccdb9', 0.05); });
  // son cemaat yeri: dört gümüş kubbeli camekân, önünde saçak
  const e = TABAN.carsi_ek, h = 3.9, [a, b, c, d] = C.ek; duvarlar(B, e, y0, h, TAS, { tip: TIP.TAS }).forEach((F, i) => { if (i === 0) return; if (i === 2) { const n = 7; for (let k = 0; k < n; k++) { const s = (F.L * (k + 0.5)) / n; if (k === 3) kapi(B, F, s, y0, 1.7, 2.8); else kemerP(B, F, s, y0 + 0.5, 1.5, 2.6); } } else pencereler(B, F, y0 + 0.9, 3, 1.4, 2.2); });
  duzlem(B, e.map((q) => [q[0], y0 + h, q[1]]), '#b7b1a5', UST); yuzler(e).forEach((F) => { B.A.cok(dort(F, -0.12, F.L + 0.12, y0 + h - 0.12, y0 + h + 0.22, 0.12), '#dccdb9', F.n); B.A.cok([F.P(-0.12, y0 + h + 0.22, 0.12), F.P(F.L + 0.12, y0 + h + 0.22, 0.12), F.P(F.L, y0 + h + 0.22, -0.12), F.P(0, y0 + h + 0.22, -0.12)], '#dccdb9', UST); });
  for (let i = 0; i < 4; i++) kubbe(B, C.W(a + ((c - a) * (i + 0.5)) / 4, (b + d) / 2 + 0.6), y0 + h, 1.55, '#c3ccd0', { kasnak: 0.35, kr: '#cfc2b0' }); sundurma(B, C.W, C.sundurma, 3.2, '#d6d0c3', '#cfc6b6', 5); serit(B, [C.W(1, -10.5 - 7), C.W(1, -21)], 13, '#aaa498', 0.06);
  minare(B, C.m, C.h, '#ab8a76', { kusak: '#b89884', kaide: '#b0917d', tas: true });
}
function kuzey(B) {
  const { y0 } = kotlu(B, [...TABAN.kuzey, ...TABAN.kuzey_ek]), a = duvarlar(B, TABAN.kuzey, y0, 5.2, '#dcd5c5'), b = duvarlar(B, TABAN.kuzey_ek, y0, 5, '#d3c6ae'); kirma(B, K.W, K.r, y0 + 5.2, 0.55, 2, '#a9bcc4', '#8a9ba2'); kirma(B, K.W2, K.r2, y0 + 5, 0.55, 2.1, '#8a6148', '#6a4a37');
  a.forEach((F, i) => { if (i === 0) return; pencereler(B, F, y0 + 1.3, i % 2 ? 3 : 5, 1.25, 2.3, { atla: (s) => i === 2 && Math.abs(s - F.L / 2) < 1.4 }); if (i === 2) kapi(B, F, F.L / 2, y0, 1.7, 2.7); }); b.forEach((F, i) => { if (i !== 2) pencereler(B, F, y0 + 1.3, i % 2 ? 4 : 3, 1.25, 2.3); });
  minare(B, K.m, K.h, '#e4e0d6', { r: 0.85 });
}
function dogu(B) {
  const { y0 } = kotlu(B, [...TABAN.dogu, ...TABAN.dogu_ek]), a = duvarlar(B, TABAN.dogu, y0, 5.8, '#ddd3bf'), b = duvarlar(B, TABAN.dogu_ek, y0, 5.4, '#e2dacb'); kirma(B, D.W, D.r, y0 + 5.8, 0.55, 2, '#b8474a', '#8e363a'); kirma(B, D.W2, D.r2, y0 + 5.4, 0.55, 1.8, '#b8474a', '#8e363a');
  a.forEach((F, i) => { if (i === 1) return; pencereler(B, F, y0 + 1.3, i % 2 ? 4 : 3, 1.3, 2.7, { atla: (s) => i === 2 && Math.abs(s - F.L / 2) < 1.4 }); if (i === 2) kapi(B, F, F.L / 2, y0, 1.8, 2.8); }); b.forEach((F, i) => { if (i !== 3) pencereler(B, F, y0 + 1.2, i % 2 ? 5 : 2, 1.2, 2); });
  sundurma(B, D.W, D.sundurma, 3.3, '#e8e2d4', '#d6cfbf', 4); minare(B, D.m, D.h, '#ece8de', { r: 0.85 });
}
function bati(B) {
  const P = TABAN.bati, { y0 } = kotlu(B, P), H = 6, Y = duvarlar(B, P, y0, H, '#e6e0d2'), [ku, kv, kr] = BT.kubbe; duzlem(B, P.map((q) => [q[0], y0 + H - 0.05, q[1]]), '#c4c8bf', UST);
  Y.forEach((F, i) => { B.A.cok(dort(F, -0.2, F.L + 0.2, y0 + H - 0.3, y0 + H + 0.35, 0.2), '#f0ece1', F.n); B.A.cok([F.P(-0.2, y0 + H + 0.35, 0.2), F.P(F.L + 0.2, y0 + H + 0.35, 0.2), F.P(F.L - 0.1, y0 + H + 0.35, -0.1), F.P(0.1, y0 + H + 0.35, -0.1)], '#f0ece1', UST); B.A.cok(dort(F, 0.1, F.L - 0.1, y0 + H - 0.1, y0 + H + 0.35, -0.1), '#d9d4c7', F.n.map((v) => -v)); B.A.cok([F.P(-0.2, y0 + H - 0.3, 0.2), F.P(F.L + 0.2, y0 + H - 0.3, 0.2), F.P(F.L, y0 + H - 0.3, 0), F.P(0, y0 + H - 0.3, 0)], '#b9b3a5', ALT); pencereler(B, F, y0 + 1.2, i % 2 ? 5 : 3, 1.3, 2.9, { atla: (s) => i === 1 && s > F.L * 0.62 }); });
  const G = TABAN.bati_ek; duvarlar(B, G, y0, 3.2, '#c99b88').forEach((F, i) => { if (i === 1) kapi(B, F, F.L / 2, y0, 1.6, 2.5); }); B.kutu(...BT.W((BT.giris[0] + BT.giris[2]) / 2 + 0.1, (BT.giris[1] + BT.giris[3]) / 2), 1.7, 2.75, y0 + 3.2, y0 + 3.42, '#b5685a', { U: BT.W.U, alt: true });
  kubbe(B, BT.W(ku, kv), y0 + H - 0.05, kr, '#a9b4b8', { kasnak: 0.9, kr: '#ddd7c9' }); minare(B, BT.m, BT.h, '#efece3', { r: 0.9 });
}
function kuzeybati(B) {
  const P = TABAN.kb, { y0 } = kotlu(B, P), H = 5.6, Y = duvarlar(B, P, y0, H, '#e9e4d8'); kirma(B, KB.W, KB.r, y0 + H, 0.6, 2.6, '#c23a3f', '#93292f');
  Y.forEach((F, i) => { const n = i % 2 ? 3 : 5; pencereler(B, F, y0 + 1.2, n, 1.25, 2.6, { atla: (s) => i === 1 && Math.abs(s - F.L / 2) < 1.5 }); if (i === 1) kapi(B, F, F.L / 2, y0, 1.7, 2.7); if (!B.mobil) pano(B, F, 0, F.L, y0 + H - 0.55, y0 + H - 0.3, '#f4f0e6', 0.045); });
  // döşeli avlu ve beyaz duvarı; doğuda kapı aralığı (yeri tahmin)
  const A = KB.avlu, o = [-867, -816]; A.forEach((a, i) => { const b = A[(i + 1) % A.length]; B.yama([o, a, b, o], 0.07, '#cbc3b4', { adim: 6 }); if (i === 4) return; if (i === 2) { B.duvar(a, ara(a, b, 0.36), 1.25, 0.24, '#eeeae0', { ust: '#d3cdbf' }); B.duvar(ara(a, b, 0.54), b, 1.25, 0.24, '#eeeae0', { ust: '#d3cdbf' }); for (const t of [0.36, 0.54]) { const p = ara(a, b, t), y = B.Y(...p); B.kutu(...p, 0.24, 0.24, y - 0.4, y + 1.7, '#eeeae0', { ustRenk: '#d3cdbf' }); } } else B.duvar(a, b, 1.25, 0.24, '#eeeae0', { ust: '#d3cdbf' }); });
  minare(B, KB.m, KB.h, '#efece3', { r: 0.8 });
}
// Bütün parçalar cephe örgüsüne gider (cami başına tek ağ); yalnız gece yanan şerefeler son bölümde ayrı küçük ağdır.
const ISIK = [], ayri = (f) => (B) => {
  const { boru, kutu, A } = B, K = B.C, y0 = [], ag = (tip) => ({ i: [], cok(N, renk, dis, { nk, gece } = {}) { if (gece && (Array.isArray(gece[0]) || gece[1] > 0.04)) { ISIK.push([N, renk, dis, { nk, gece }]); return; } const l = Math.hypot(dis[0], dis[2]), t = l > 0.3 ? [-dis[2] / l, dis[0] / l] : [1, 0]; y0[0] ??= N[0][1] - 1; K.cok(N, renk, dis, { nk, kod: (i) => [0, 60 + ((N[i][0] * t[0] + N[i][2] * t[1]) % 40), tip, 0, l > 0.3 ? Math.max(0.5, N[i][1] - y0[0]) : 5] }); } });
  B.A = ag(TIP.SIVA); B.M = ag(TIP.METAL); B.TAS = ag(TIP.TAS); B.boru = (p, q, r, renk, ek = {}) => boru(p, q, r, renk, { G: B.A, ...ek }); B.kutu = (x, z, u, v, a, b, renk, ek = {}) => kutu(x, z, u, v, a, b, renk, { G: B.A, ...ek }); f(B);
  const k0 = K.p.length / 3, u = kodUV(0, 60, TIP.SIVA, 0, 5); K.p.push(...A.p); K.n.push(...A.n); K.c.push(...A.c); for (let i = 0; i < A.p.length / 3; i++) { K.u.push(u[0], u[1]); K.a.push(0, 0, 0, 0); } K.i.push(...A.i.map((i) => i + k0)); // B.yama ve B.duvar yapı örgüsüne çizer: oradan taşınır
};
const isiklar = (B) => { for (const [N, r, d, ek] of ISIK) B.A.cok(N, r, d, ek); };
export const camiKur = (zemin, { mobil = false } = {}) => (ISIK.length = 0, bolumKur('tutak_cami', [['carsi', [-174, -96], carsi], ['kuzey', [-360, -464], kuzey], ['dogu', [395, -3], dogu], ['bati', [-1204, -83], bati], ['kuzeybati', [-868, -816], kuzeybati]].map(([ad, o, f]) => [ad, o, ayri(f)]).concat([['isik', [-430, -330], isiklar]]), zemin, mobil));
export const CAMI_OLCU = { TABAN, MIN, YURU: [] };
