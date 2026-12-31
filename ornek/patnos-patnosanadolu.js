// Patnos Anadolu Lisesi (Yeşilçimen Mah.): kiremit kırmızısı beş katlı L bina, doğu kanadın batı yüzünde merdivenli, yuvarlak ayaklı, sarı tabelalı giriş (kodla çizim).
//   PATNOSANADOLU_YER | patnosanadoluVeri(sehir): dunyaKur'dan önce | patnosanadoluBos(x, z) | patnosanadoluKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: giriş fotoğrafları (iletisim/kurumlar/foto-patnos/patnosanadolu.jpg, -2, -3); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m).
// Doğu ve kuzey yüzün rengi sokak kaydından. TAHMİN: batı yüz, kuzey ve doğu yüzün ayrıntısı, pencere aralıkları, bodrum pencereleri, sundurma, merdiven ve teras ölçüleri, çit, araba kapısının tam yeri, ağaçlar; ayaklardaki resimler iki düz renk.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [2585.5, -751.8], W = cerceve(O, 105), UST = [0, 1, 0], ALT = [0, -1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([2565, -720.6], 0); // güney çitindeki araba kapısı, +v güneye (sokağa)
const KIRMIZI = '#a96865', SOMON = '#b67a74', KREM = '#d5cfba', DAM = '#94454a', MERMER = '#bcb9b1', CERCEVE = '#e8eae9', MAVI = '#6c9fb8', BEJ = '#b3a585', SARI = '#e8dc52';
const SUB = 1.6, KH = 3.3, SA = SUB + 4 * KH + 0.2; // zemin döşemesi, kat, saçak altı
const PL = [[-23, 36], [1, 36], [1, 26], [0, 26], [0, 0], [2.8, 0], [2.8, 0.8], [16.5, 0.8], [16.5, -12], [-3, -12], [-3, -19], [-24, -19], [-24, -4], [-20, -4], [-20, 26], [-23, 26]];
const TERAS = [1.2, 0.8, 16.5, 4.6]; // u0, v0, u1, v1
const [MU0, MU1] = [4.0, 14.2], ORTA = (MU0 + MU1) / 2; // merdiven
const dort = ([a, b, c, d]) => [W(a, b), W(c, b), W(c, d), W(a, d)];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dort(TERAS) };
const KAMPUS = [[2528, -721], [2595, -720.5], [2611.5, -746], [2612.5, -757], [2615.5, -763], [2615.5, -781], [2608, -793], [2560, -811], [2528, -800]];
const BETON = [[2540, -762], [2568, -757], [2580, -751], [2579, -736], [2569, -732], [2568.6, -721], [2561.4, -721], [2561, -736], [2540, -740]];
const SAHA = [[2529, -750], [2541, -750], [2541, -724], [2529, -724]];
const YOL = [G(0, 4.8), G(0, -3)];
const AGAC = [[2534, -793, 0, 10], [2549, -794, 1, 6.5], [2573, -794, 1, 5], [2596, -792, 1, 4.5], [2608, -785, 0, 9], [2545, -729, 1, 5], [2575, -726, 1, 5], [2587, -725, 1, 5], [2599, -730, 0, 9]];
export const PATNOSANADOLU_YER = [{ x: 2570, z: -756, r: 52 }];
export const patnosanadoluBos = (x, z) => icinde(x, z, KAMPUS);
export function patnosanadoluVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosPatnosanadolu) return 0; const n = yerAc(sehir, 'patnosanadolu', TABAN, { sil: [[2555, -770]] }); duvarAyikla(sehir, patnosanadoluBos); duvarKes(sehir, patnosanadoluBos, 3);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(BETON), t: 'otopark' }, { p: yuvarla(SAHA), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 2 }); sehir.patnosPatnosanadolu = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(9, 14)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.8), SA + 1.8, KIRMIZI, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const sutun = (F, s, k0 = 0) => { for (let k = k0; k < 4; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.9), 1.7, 1.7, pen); };
  const bodrum = (F, s) => tekPencere(B, F, s, y(0.45), 1.7, 0.7, pen);
  // yüz boyunca pencere yerleri (s); 4 krem köşe, 6 giriş yüzü ayrı
  const S = { 0: [2.5, 7, 11.5, 16, 20.5], 1: [3, 7.2], 3: [2.6, 6.4, 10.2, 14, 17.8, 21.6, 24.4], 7: [2.2, 6.4, 10.6], 8: [2.5, 7, 11.5, 16], 9: [3.5], 10: [2.5, 7, 11.5, 16, 19], 11: [3, 7.5, 12], 13: [3, 8, 13, 18, 23, 27], 15: [3, 7] };
  for (const [i, D] of Object.entries(S)) for (const s of D) { sutun(L[i], s); bodrum(L[i], s); }
  // doğu ve kuzey yüz: krem, pencere dizileri kiremit rengi dikey şerit (Aralık 2023 sokak kaydı, no 467 ve 468); şeritlerin eni TAHMİN
  for (const i of [8, 9, 10, 11, 13]) { const F = L[i], D = S[i]; [-1.2, ...D].forEach((s, k) => { const s0 = Math.max(-0.02, s + 1.2), s1 = k < D.length ? D[k] - 1.2 : F.L + 0.02; if (s1 - s0 > 0.3) parca(B, F, s0, s1, y(-1.8), y(SA - 0.2), KREM, 0.03); }); }
  const KR = L[4]; parca(B, KR, -0.02, KR.L + 0.02, y(-1.8), y(SA - 0.2), KREM, 0.03);
  for (let k = 1; k < 4; k++) for (const s of [0.8, 1.95]) tekPencere(B, KR, s, y(SUB + k * KH + 1.0), 0.6, 1.3, pen);
  const ON = L[6]; for (let i = 0; i < 6; i++) sutun(ON, 1.35 + i * 2.2, 1);
  for (const s of [1.3, 7.0, 12.4]) tekPencere(B, ON, s, y(SUB + 0.7), 1.7, 1.9, pen);
  for (const [a, b] of [[3.5, 5.7], [8.6, 10.8]]) camKapi(B, ON, a, b, y(SUB), y(SUB + 2.75), { cerceve: '#d9dde0', kanat: 1.1 });
  for (const F of L) parca(B, F, -0.04, F.L + 0.04, y(SA - 0.2), y(SA), SOMON, 0.06);
  for (const [r, h, yuk] of [[[-23, 26, 1, 36], 0.03, 2.4], [[-20, -1, 0, 26], 0.08, 3], [[-24, -12, 16.5, 0.8], 0.13, 3.1], [[-23, -19, -3, -9], 0.01, 2.2]]) kirma(B, W, r, y(SA + h), 0.7, yuk, DAM, '#7c4442', '#c9c3b6');

  // ---- teras, geniş merdiven, mermer kapaklı kırmızı yan duvarlar ----
  const [a, b, c, d] = TERAS;
  for (const F of [yuz(W(a, b), W(a, d)), yuz(W(c, d), W(c, b)), yuz(W(a, d), W(MU0, d)), yuz(W(MU1, d), W(c, d))]) { parca(B, F, 0, F.L, y(-1.5), y(SUB), SOMON, 0); parca(B, F, -0.04, F.L + 0.04, y(SUB - 0.14), y(SUB + 0.01), MERMER, 0.05); B.engel.push([...F.a, ...F.b, 0.12]); }
  cokgen(B, [q(a, b, SUB), q(c, b, SUB), q(c, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, b - 0.05, c, d + 0.01], y(SUB));
  const dip = B.Y(...W(ORTA, 8.2)); merdiven(B, W, { u0: MU0, u1: MU1, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.175, renk: ['#a09d96', '#96938c'], alin: '#7e7b74' });
  for (const [u0, u1] of [[MU0 - 0.35, MU0], [MU1, MU1 + 0.35]]) { prizma(B, W, [[d, y(-1)], [7.8, y(-1)], [7.8, y(0.55)], [d, y(SUB + 0.45)]], u0, u1, SOMON, { ust: MERMER }); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, 7.8), 0.18]); }
  for (const P of [[[a, b], [a, d - 0.1], [MU0 - 0.4, d - 0.1]], [[MU1 + 0.4, d - 0.1], [c - 0.05, d - 0.1], [c - 0.05, b]]]) korkuluk(B, P.map(([u, v]) => q(u, v, SUB)), { h: 1.0, renk: '#b9bfc2', adim: ince ? 0.6 : 2 });

  // ---- beş yuvarlak ayak: alt yarısı bej, üstü mavi ----
  for (const du of [-5.6, -2.8, 0, 2.8, 5.6]) { const p = W(ORTA + du, 4.05), m = ince ? 12 : 6; B.boru([p[0], y(SUB - 0.02), p[1]], [p[0], y(SUB + 1.5), p[1]], 0.38, BEJ, { m }); B.boru([p[0], y(SUB + 1.5), p[1]], [p[0], y(SUB + 3.02), p[1]], 0.38, MAVI, { m }); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }

  // ---- öne eğimli geniş saçak ve ortası yükselen sarı tabela ----
  const [x0, x1, v1] = [1.5, 16.8, 4.75];
  prizma(B, W, [[0.8, y(4.6)], [v1, y(4.6)], [v1, y(5.55)], [0.8, y(5.8)]], x0, x1, SOMON, { ust: DAM });
  cokgen(B, [q(x0, 0.8, 4.59), q(x1, 0.8, 4.59), q(x1, v1, 4.59), q(x0, v1, 4.59)], '#d6d1c6', ALT, TIP.PVC);
  const F = yuz(W(x0, v1), W(x1, v1)), s0 = ORTA - x0 - 5.3, s1 = ORTA - x0 + 5.3;
  cokgen(B, [F.P(s0, y(4.72), 0.05), F.P(s1, y(4.72), 0.05), F.P(s1, y(5.78), 0.05), F.P((s0 + s1) / 2, y(6.2), 0.05), F.P(s0, y(5.78), 0.05)], SARI, F.n, TIP.PVC);
  parca(B, F, s0 - 0.1, s1 + 0.1, y(4.62), y(4.72), '#d5d2c8', 0.08);
  LEV = { F, s: [s0 + 0.08, s1 - 0.08], y: [y(4.76), y(5.8)] };

  // ---- solda küçük kahverengi sundurma ----
  prizma(B, W, [[0, y(4.15)], [3.6, y(3.65)], [3.6, y(3.78)], [0, y(4.3)]], -0.6, 1.45, '#6e4434', { alt: true });
  for (const u of [-0.45, 1.05]) { const p = W(u, 3.45); B.boru([p[0], B.Y(...p) - 0.1, p[1]], [p[0], y(3.68), p[1]], 0.05, '#7a4a3c', { m: 5 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 0.9, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), [2590, -720], [2599.6, -718.4]], T);
  tel(B, [[2615.5, -781], [2608, -793], [2560, -811], [2528, -800], [2528, -721], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
}

const levhalar = () => [
  { F: LEV.F, s: LEV.s, y: LEV.y, o: 0.09, px: [1024, 104], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d9cf45', 0, 0, w, h); const r = '#2b2a26'; g.strokeStyle = '#8c3a36'; g.lineWidth = 5; g.beginPath(); g.arc(56, h / 2, 42, 0, 7); g.stroke(); g.beginPath(); g.arc(56, h / 2, 30, 0, 7); g.stroke(); yazi(g, 'AĞRI - PATNOS', 122, 20, 27, r, { hiza: 'left' }); yazi(g, 'PATNOS ANADOLU LİSESİ', (w + 112) / 2, 66, 68, r, { en: w - 140 }); } },
];
export const patnosanadoluKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_patnosanadolu', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_patnosanadolu', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const PATNOSANADOLU_OLCU = { TABAN, YURU: [[G(0, 4), G(0, -12), W(7.4, 14), W(7.4, 9.5), W(7.4, 3), W(7.4, 1.6)], [G(0, -12), W(6, 26)]] };
