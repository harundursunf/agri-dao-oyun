// Patnos Mesleki ve Teknik Anadolu Lisesi (Yeşilçimen Mah.): dört katlı yeşil uzun bina; yatay şerit pencereler, dar yüksek pencere sütunları, üst üste üç balkon, sarı tabela; güney avluda pota ve voleybol direği (kodla çizim).
//   MESLEK_YER | meslekVeri(sehir): dunyaKur'dan önce | meslekBos(x, z) | meslekKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş eski cephe fotoğrafı (iletisim/kurumlar/foto-patnos/meslek.jpg); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: cephenin fotoğrafta görünmeyen yarısı, kuzey ve uç yüzler, balkonların boyuna yeri, dam eğimi, saha direklerinin yeri, bahçe teli, araba kapısı ve oraya giden yol, ağaçlar.
import { bolumKur, cerceve, duvarlar, camKapi, parca, tekPencere, kirma, icinde, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [2433, -794], W = cerceve(O, 0); // u doğuya, v güneye (avluya)
const G = cerceve([2409.5, -756], 0); // güney telindeki araba kapısı, +v güneye
const YB = 31, EN = 6.2, SUB = 0.4, KH = 3.2, SA = SUB + 4 * KH + 0.3, BU = 4; // BU: balkon sütununun ortası
const YESIL = '#869c8e', KOYU = '#7b9083', ACIK = '#b3c2a9', DAM = '#98a2a1', CERCEVE = '#e8eae9';
const PL = [[-YB, EN], [YB, EN], [YB, -EN], [-YB, -EN]]; // yüz sırası: 0 güney (avlu), 1 doğu ucu, 2 kuzey, 3 batı ucu
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[2397, -806], [2466, -806], [2466, -756], [2397, -756]];
const AVLU = [[2398, -788.5], [2463, -788.5], [2463, -757], [2398, -757]];
const YOL = [[2403.8, -732.4], [2405.9, -738], [2408.6, -746], G(0, -3)];
const AGAC = [[2397, -790, 0, 11], [2427, -784.6, 2, 6.5], [2465, -770, 0, 9], [2465, -797, 0, 10]];
export const MESLEK_YER = [{ x: 2430, z: -776, r: 46 }];
export const meslekBos = (x, z) => icinde(x, z, KAMPUS);
export function meslekVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosMeslek) return 0; const n = yerAc(sehir, 'meslek', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, meslekBos); duvarKes(sehir, meslekBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosMeslek = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(BU, 12)), y = (h) => zt + h;
  const L = duvarlar(B, TABAN.ana, y(-1.5), SA + 1.5, YESIL, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const serit = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 1.9), 3.4, 0.85, pen);
  const sarkan = (F, s, k) => { serit(F, s, k); if (k) tekPencere(B, F, s - 1.25, y(SUB + k * KH + 0.8), 0.9, 1.05, pen); };
  const dar = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 0.95), 0.9, 1.8, pen);
  L.forEach((F, i) => {
    parca(B, F, -0.02, F.L + 0.02, y(-1.5), y(SUB + KH - 0.15), KOYU, 0.02); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.16), y(SA), '#cfd3cc', 0.06);
    if (i % 2) { for (let k = 0; k < 4; k++) for (const s of [3.6, F.L - 3.6]) dar(F, s, k); return; }
    const s = (u) => (i ? YB - u : u + YB);
    for (let k = 0; k < 4; k++) {
      for (const u of [-27.6, -23, -16.4, -11.8, 12, 16.8, 23, 27.8]) sarkan(F, s(u), k);
      if (k) for (const u of [-19.7, -7.4, -0.4, 8.4]) dar(F, s(u), k);
      sarkan(F, s(-4.2), k);
      if (i === 2) sarkan(F, s(BU), k);
    }
  });
  kirma(B, W, [-YB, -EN, YB, EN], y(SA + 0.05), 0.55, 1.5, DAM, '#c9cbc6', '#d9d4c9');
  // ---- kapılar ----
  const ON = L[0];
  camKapi(B, ON, YB + BU - 1.2, YB + BU + 1.2, y(SUB - 0.3), y(SUB + 2.4), { cerceve: '#1f6a66', kanat: 1.2 });
  camKapi(B, ON, YB - 8.6, YB - 7.3, y(SUB - 0.3), y(SUB + 2.2), { cerceve: '#1f6a66', kanat: 1.3 });
  // ---- balkon sütunu: iki yanda açık yeşil dikme, üç balkon ----
  for (const u of [BU - 2.9, BU + 2.9]) parca(B, ON, YB + u - 0.2, YB + u + 0.2, y(SUB + KH - 0.15), y(SA - 0.16), ACIK, 0.12);
  for (let k = 1; k < 4; k++) {
    const h = SUB + k * KH; camKapi(B, ON, YB + BU - 1.9, YB + BU + 1.9, y(h + 0.05), y(h + 2.35), { cerceve: CERCEVE, kanat: 0.95 });
    B.kutu(...W(BU, EN + 0.75), 2.75, 0.75, y(h - 0.2), y(h), ACIK, { U: W.U, alt: true });
    B.kutu(...W(BU, EN + 1.43), 2.75, 0.07, y(h), y(h + 1.05), ACIK, { U: W.U });
    for (const d of [-2.68, 2.68]) B.kutu(...W(BU + d, EN + 0.68), 0.07, 0.68, y(h), y(h + 1.05), ACIK, { U: W.U });
  }
  LEV = { F: { u: W(BU - 1.9, EN + 1.5), v: W(BU + 1.9, EN + 1.5) }, y: [y(SUB + KH + 0.02), y(SUB + KH + 1)] };
  // kapı önü beton sahanlık
  B.kutu(...W(BU, EN + 0.7), 1.8, 0.7, y(-0.5), y(0.08), '#b4b0a6', { U: W.U });
}

function saha(B) {
  const pota = (u, v, yon) => { const p = W(u, v), g = B.Y(...p), q = W(u + yon * 0.9, v); B.boru([p[0], g - 0.1, p[1]], [p[0], g + 3.3, p[1]], 0.09, '#7fa9c4', { m: 4 }); B.boru([p[0], g + 3.2, p[1]], [q[0], g + 3.3, q[1]], 0.06, '#7fa9c4', { m: 4 }); B.kutu(...q, 0.05, 0.9, g + 2.9, g + 4.05, '#e6e7e3', { U: W.U, alt: true }); const r = W(u + yon * 1.2, v); B.kutu(...r, 0.23, 0.23, g + 3.02, g + 3.07, '#c8642c', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.14]); };
  pota(-19, 17, 1); pota(1, 17, -1);
  const P = [W(13, 13), W(13, 22)];
  for (const p of P) { const g = B.Y(...p); B.boru([p[0], g - 0.1, p[1]], [p[0], g + 2.7, p[1]], 0.06, '#c9ccce', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.1]); }
  for (const h of [1.6, 2.05, 2.5]) B.boru([P[0][0], B.Y(...P[0]) + h, P[0][1]], [P[1][0], B.Y(...P[1]) + h, P[1][1]], 0.015, h > 2.4 ? '#e8e8e2' : '#b5764a', { m: 3 });
  B.engel.push([...P[0], ...P[1], 0.05]);
}

function avlu(B) {
  const T = { duvar: '#8f897d', ust: '#afa999', dh: 0.8, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), KAMPUS[2], KAMPUS[1], KAMPUS[0], KAMPUS[3], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#8f897d', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
}

const levhalar = () => {
  const { u: a, v: b } = LEV.F, L = Math.hypot(b[0] - a[0], b[1] - a[1]), F = { a, b, L, n: [0, 0, 1], d: [1, 0], P: (s, y, o = 0) => [a[0] + s, y, a[1] + o] };
  return [{ F, s: [0.3, L - 0.3], y: LEV.y, o: 0.03, px: [768, 224], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e8c93a', 0, 0, w, h); const r = '#1d2a1c'; ['PATNOS MESLEKİ VE', 'TEKNİK ANADOLU', 'LİSESİ'].forEach((m, i) => yazi(g, m, w / 2, 62 + i * 66, 58, r, { en: w - 40 })); } }];
};
export const meslekKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_meslek', [['okul', O, (B) => { yapi(B); saha(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_meslek', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const MESLEK_OLCU = { TABAN, YURU: [[G(0, -3), W(-19, 27), W(BU, 14), W(BU, 7.8)], [W(BU, 14), W(-8, 7.8)]] };
