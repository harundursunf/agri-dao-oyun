// Tes-İş Ortaokulu (Patnos, Abdulvehap Küfrevi Mah.): somon pembesi dört katlı okul; ortada girintili kızıl düşey bant, kırmızı sac saçaklı küçük giriş ve turkuaz tabela (kodla çizim).
//   TESIS_YER | tesisVeri(sehir): dunyaKur'dan önce | tesisBos(x, z) | tesisKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş fotoğraflar (iletisim/kurumlar/foto-patnos/tesis.jpg, -2); yer ve taban uydudan (Esri 2025; dam lekeli, ±3 m).
// TAHMİN: taban ölçüsü, kat sayısı (4), uçlardaki pencereler, arka ve yan yüzler, bahçe duvarı, araba kapısının yeri.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [2101, 10], W = cerceve(O, 180), UST = [0, 1, 0]; // u batıya (avludan bakınca sağa), v kuzeye (avluya)
const G = cerceve([2120, -17], 180); // kuzeydeki araba kapısı, +v kuzeye (toprak yola)
const SOMON = '#d3a193', KIZIL = '#a9595a', ALT = '#985c55', DAM = '#7a4546', SAC = '#87383f', CERCEVE = '#e8eae9', KOYU = '#2b2d30';
const SUB = 0.9, KH = 3.3, SA = SUB + 4 * KH + 0.3;
const PL = [[-26, 9], [-3, 9], [-3, 8.3], [3, 8.3], [3, 9], [26, 9], [26, -9], [-26, -9]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[2061, -17], [2120, -17.5], [2157, -19], [2159, 14], [2140, 20], [2074, 21], [2069, 17], [2059, 0]];
const AVLU = [[2064, -16], [2120, -16.5], [2156, -18], [2157.5, 7], [2130, 7], [2130, 1], [2064, 1]];
const YOL = [G(0, 4), G(0, -4)];
export const TESIS_YER = [{ x: 2108, z: 2, r: 56 }];
export const tesisBos = (x, z) => icinde(x, z, KAMPUS);
export function tesisVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosTesis) return 0; const n = yerAc(sehir, 'tesis', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, tesisBos); duvarKes(sehir, tesisBos, 3);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !(a[0] > 2078 && a[0] < 2134 && a[1] > -20 && a[1] < 2));
  (sehir.mahalleAgac ??= []).push([2066, -12, 0, 9], [2066, -3, 1, 5.5], [2071, 6, 0, 10]);
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosTesis = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(-2, 15)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-2), SA + 2, SOMON, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  L.forEach((F, i) => {
    const orta = i >= 1 && i <= 3; if (orta) parca(B, F, 0, F.L, y(SUB), y(SA - 0.2), KIZIL, 0.015);
    parca(B, F, -0.03, F.L + 0.03, y(-2), y(SUB + 0.35), ALT, 0.05); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.3), y(SA), KIZIL, 0.06);
    const S = i === 0 ? [3, 7, 11] : i === 4 ? [12, 16, 20] : i === 5 || i === 7 ? [4.5, 9, 13.5] : i === 6 ? [4, 9, 14, 19, 24, 28, 33, 38, 43, 48] : [];
    for (const s of S) for (let k = 0; k < 4; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.4, 1.6, pen);
  });
  // ortadaki girintinin iki yanı ve kat pencereleri, balkon korkulukları
  for (const u of [-3.45, 3.45]) { const F = yuz(W(u - 0.45, 9), W(u + 0.45, 9)); parca(B, F, 0, F.L, y(u < 0 ? 4 : 0.9), y(SA - 0.2), KIZIL, 0.05); }
  const R = L[2];
  for (let k = 1; k < 4; k++) {
    tekPencere(B, R, 3, y(SUB + k * KH + (k === 1 ? 1.95 : 0.75)), 2, k === 1 ? 1.1 : 1.9, pen);
    parca(B, R, 0, R.L, y(SUB + k * KH - 0.05), y(SUB + k * KH + 0.25), KIZIL, 0.45);
    if (k > 1) korkuluk(B, [q(-2.9, 9, SUB + k * KH + 0.25), q(2.9, 9, SUB + k * KH + 0.25)], { h: 0.9, renk: CERCEVE, adim: 2.8, engel: false });
  }
  if (!B.mobil) for (const s of [2.4, 3, 3.6]) parca(B, R, s - 0.03, s + 0.03, y(SUB + KH + 1.95), y(SUB + KH + 3.05), KOYU, 0.09); // zemin üstü pencerenin demiri
  kirma(B, W, [-26, -9, 26, 9], y(SA), 0.6, 2.4, DAM, '#663a3b', '#cdb3a8');

  // ---- giriş: mavi boyalı duvar, kapı, sahanlık, merdiven, sac saçak ----
  parca(B, R, 0, R.L, y(SUB), y(SUB + 2.7), '#8fb4c2', 0.03);
  camKapi(B, R, 3.6, 5.4, y(SUB), y(SUB + 2.4), { cerceve: KOYU, kanat: 0.9 });
  { const F = L[0]; parca(B, F, 19, 23, y(SUB), y(SUB + 2.7), '#8fb4c2', 0.03); }
  const [a, c, b, d] = [-6.5, 9, 3, 12];
  cokgen(B, [q(-3, 8.3, SUB), q(3, 8.3, SUB), q(3, c, SUB), q(-3, c, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [-3, 8.3, 3, c], y(SUB));
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), ALT, 0); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(-2, 14)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.17, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
  for (const u of [a + 0.08, b - 0.08]) { korkuluk(B, [q(u, c + 0.1, SUB), q(u, d, SUB)], { h: 0.95, renk: KOYU, adim: 0.35, engel: false }); korkuluk(B, [q(u, d, SUB), [W(u, d + 1.6)[0], dip, W(u, d + 1.6)[1]]], { h: 0.95, renk: KOYU, adim: 0.35, engel: false }); B.engel.push([...W(u, c), ...W(u, d + 1.6), 0.07]); }
  for (const [u, v] of [[a + 0.15, d - 0.15], [-3.6, d - 0.15], [b - 0.15, d - 0.15]]) { const p = W(u, v); B.kutu(...p, 0.07, 0.07, y(SUB), y(SUB + 2.55), KOYU, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.09]); }
  { const [x0, x1, v0, v1, h0, h1] = [a - 0.4, b + 0.4, 8.9, 12.5, SUB + 3.5, SUB + 2.6];
    cokgen(B, [q(x0 + 0.9, v0, h0 + 0.1), q(x1 - 0.9, v0, h0 + 0.1), q(x1, v1, h1 + 0.1), q(x0, v1, h1 + 0.1)], SAC, UST); cokgen(B, [q(x0 + 0.9, v0, h0), q(x1 - 0.9, v0, h0), q(x1, v1, h1), q(x0, v1, h1)], '#5c3638', [0, -1, 0]);
    for (const [u, s, n] of [[x0, 0.9, -1], [x1, -0.9, 1]]) cokgen(B, [q(u, v1, h1 + 0.1), q(u + s, v0, h0 + 0.1), q(u, v0, h1 + 0.1)], SAC, [n * W.U[0], 0, n * W.U[1]]);
    const F = yuz(W(x0, v1), W(x1, v1)); parca(B, F, 0, F.L, y(h1 - 0.16), y(h1 + 0.1), SAC, 0.02); }
  { const F = yuz(W(-2.9, 9.12), W(2.3, 9.12)); parca(B, F, 0, F.L, y(SUB + 3.85), y(SUB + 5.05), '#4f9ca8', 0); LEV = { F, y: [y(SUB + 3.9), y(SUB + 5)] }; }
  bayrak(B, W(5, 10.4), 9, 1, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#a59c8b', ust: '#c2bbaa', dh: 1.6, kal: 0.35, h: 1.6, adim: 3.2, ince: false };
  tel(B, [G(-3.6, 0), KAMPUS[2], ...KAMPUS.slice(3), KAMPUS[0], G(3.6, 0)], T);
  for (const s of [-3.6, 3.6]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.1, '#a59c8b', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.7, -0.32), G(6.3, -0.8)); kanat(B, G(-6.3, -0.8), G(-3.7, -0.32)); rampa(B, G, [-2.7, 2.7, -3.8, -6.75, -11], 0.36, '#84796a');
}

const levhalar = () => [
  { F: LEV.F, s: [0.05, 5.15], y: LEV.y, o: 0.04, px: [640, 150], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#a9dbe0', 0, 0, w, h); g.strokeStyle = '#2f7f8e'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); g.beginPath(); g.arc(80, h / 2, 52, 0, 7); g.stroke(); const r = '#15262e'; yazi(g, 'AĞRI / PATNOS', 170, 24, 20, r, { hiza: 'left' }); yazi(g, 'TES-İŞ', 170, 64, 46, r, { hiza: 'left' }); yazi(g, 'ORTAOKULU', 170, 113, 46, r, { hiza: 'left', en: w - 185 }); } },
];
export const tesisKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_tesis', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_tesis', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const TESIS_OLCU = { TABAN, YURU: [[G(0, -8), W(-2, 18), W(-2, 14), W(-2, 9.6)], [G(0, -8), [2140, -3]], [G(0, -8), [2075, -8]]] };
