// Ertuğrul Gazi İlkokulu (Patnos, 14 Nisan Mah., ortaokulun kuzeyi): üç katlı turuncu okul, alt bölümü kiremit; gri alçak dam, solda mavi doğramalı giriş, önde iki ağaç (kodla çizim).
//   ERTUGRULILK_YER | ertugrulilkVeri(sehir): dunyaKur'dan önce | ertugrulilkBos(x, z) | ertugrulilkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güney avludan fotoğraf (iletisim/kurumlar/foto-patnos/ertugrulilk.jpg); yer ve taban uydudan (Esri 2025) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: ölçüler, kuzey, doğu ve batı yüzler, kuzeydoğudaki ek, bahçe duvarı, araba kapısının yeri (doğudaki toprak sokak).
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, prizma } from './okul-ortak.js';

const O = [-2104, 1199.5], ACI = 341.4, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve([-2064.8, 1205.4], 244); // doğudaki araba kapısı, +v sokağa
const TURUNCU = '#d0905e', KIREMIT = '#b06c50', SOVE = '#ddd2b8', DAM = '#989a9a', SACAK = '#865a42', MAVI = '#3d78b0', CERCEVE = '#e8eae9';
const SUB = 0.9, KH = 3.45, SA = SUB + 3 * KH + 0.35;
const PL = [[-18.5, 8.5], [18.5, 8.5], [18.5, -2], [21.6, -2], [21.6, -11.5], [13, -11.5], [13, -8.5], [-18.5, -8.5]]; // 0 ön yüz
const TERAS = [-10.6, 8.5, -3.6, 9.9];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[-2081, 1169], [-2074.5, 1183], [-2064.8, 1205.4], [-2058.5, 1215.5], [-2073, 1221], [-2082, 1235.5], [-2092, 1233], [-2113, 1240], [-2137, 1197]];
const YOL = [G(0, 6.4), G(0, -3)];
const AGAC = [[3.4, 12.2, 2, 7.6], [10, 12.6, 2, 9], [-19.5, 10.5, 2, 4]].map(([u, v, t, h]) => [...W(u, v).map((a) => Math.round(a * 100) / 100), t, h]);
export const ERTUGRULILK_YER = [{ x: -2098, z: 1204, r: 46 }];
export const ertugrulilkBos = (x, z) => icinde(x, z, KAMPUS);
export function ertugrulilkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosErtugrulilk) return 0; const n = yerAc(sehir, 'ertugrulilk', TABAN, { sil: [[-2103, 1199]], temiz: [KAMPUS] }); duvarAyikla(sehir, ertugrulilkBos); duvarKes(sehir, ertugrulilkBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosErtugrulilk = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(-7, 13)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, TURUNCU, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const tek = (F, s, k) => { const h0 = SUB + k * KH + 1; parca(B, F, s - 0.82, s + 0.82, y(h0 - 0.16), y(h0 + 1.96), SOVE, 0.02); tekPencere(B, F, s, y(h0), 1.3, 1.8, pen); };
  const cift = (F, s, k) => { tek(F, s - 0.9, k); tek(F, s + 0.9, k); };
  L.forEach((F) => { parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB + 0.9), KIREMIT, 0.012); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.15), y(SA), SACAK, 0.05); });
  const ON = L[0]; // s = u + 18.5
  for (let k = 0; k < 3; k++) {
    tek(ON, 2.1, k); if (k) cift(ON, 12.9, k); else tek(ON, 16.3, k);
    for (const s of k ? [17.4, 21.4, 25.2, 29, 34.8] : [20.6, 25.2, 29, 34.8]) cift(ON, s, k);
    for (const s of [4, 9, 14]) tek(L[L.length - 1], s, k); // batı
    for (let s = 3.5; s < 30; s += 4.4) tek(L[6], s, k); // kuzey
    tek(L[1], 3.5, k); tek(L[1], 7.5, k);
  }
  for (const k of [0, 1]) { tek(L[3], 2.8, k); tek(L[3], 6.6, k); tek(L[4], 4.3, k); }
  kirma(B, W, [-18.5, -8.5, 18.5, 8.5], y(SA + 0.05), 0.75, 1.9, DAM, SACAK, '#c9bda8');
  kirma(B, W, [14, -11.5, 21.6, -2], y(SA - 0.05), 0.35, 0.9, '#8e6a58', SACAK, '#c9bda8');

  // ---- mavi doğramalı giriş, sahanlık, basamak ----
  camKapi(B, ON, 8.2, 14.8, y(SUB), y(SUB + 2.65), { cerceve: MAVI, kanat: 1.1 });
  parca(B, ON, 8, 15, y(SUB + 2.65), y(SUB + 2.85), MAVI, 0.09);
  const [a, c, b, d] = TERAS;
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(-7, 11.8)), dh = dip - zt; merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#9a9791', '#908e88'], alin: '#77756f' });
  for (const [u0, u1] of [[a - 0.4, a], [b, b + 0.4]]) { prizma(B, W, [[c, y(-0.8)], [11.6, y(-0.8)], [11.6, y(dh + 0.35)], [d, y(SUB + 0.65)], [c, y(SUB + 0.65)]], u0, u1, MAVI, {}); B.engel.push([...W((u0 + u1) / 2, c), ...W((u0 + u1) / 2, 11.6), 0.2]); }
  LEV = { F: yuz(W(-9.4, 8.5), W(-3.9, 8.5)), y: [y(SUB + 2.98), y(SUB + 4.45)] };
  // bayrak direği ve avludaki mavi kale direği
  { const p = W(-11.8, 11), g = B.Y(...p); B.boru([p[0], g, p[1]], [p[0], g + 7, p[1]], 0.05, '#c9ccce', { m: 5 }); const f = (s, h) => [p[0] + W.U[0] * s, g + h, p[1] + W.U[1] * s]; cokgen(B, [f(0.05, 6.9), f(0.35, 6.5), f(0.2, 5.6), f(0.05, 5.7)], '#b3262b', [W.V[0], 0, W.V[1]]); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }
  { const P = [W(13.5, 21), W(19, 21)], g = P.map((p) => B.Y(...p)); P.forEach((p, i) => { B.boru([p[0], g[i], p[1]], [p[0], g[i] + 2.1, p[1]], 0.06, MAVI, { m: 5 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }); B.boru([P[0][0], g[0] + 2.1, P[0][1]], [P[1][0], g[1] + 2.1, P[1][1]], 0.06, MAVI, { m: 5 }); }
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 1.0, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  // güneydoğu sınırı ortaokulun duvarı: burada çizilmez
  tel(B, [G(-3.35, 0), KAMPUS[3]], T);
  tel(B, [KAMPUS[5], KAMPUS[6], KAMPUS[7], KAMPUS[8], KAMPUS[0], KAMPUS[1], G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
}

const levhalar = () => [
  { F: LEV.F, s: [0, 5.5], y: LEV.y, o: 0.08, px: [600, 160], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#8a2a2e'; g.lineWidth = 5; g.beginPath(); g.arc(70, h / 2, 46, 0, 7); g.stroke(); yazi(g, 'AĞRI / PATNOS', 140, 28, 26, '#1c2540', { hiza: 'left' }); yazi(g, 'ERTUĞRUL GAZİ', w / 2 + 60, 78, 56, '#14171c', { en: w - 160 }); yazi(g, 'İLKOKULU', w / 2 + 60, 130, 56, '#14171c', { en: w - 160 }); } },
];
export const ertugrulilkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_ertugrulilk', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_ertugrulilk', O, zemin, levhalar(), { mobil, boy: 192 }); };
export const ERTUGRULILK_OLCU = { TABAN, YURU: [[W(-3, 24), W(-7.1, 16), W(-7.1, 11), W(-7.1, 9)]] };
