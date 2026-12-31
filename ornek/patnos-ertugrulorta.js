// Ertuğrul Gazi Ortaokulu (Patnos, 14 Nisan Mah.): ortada kiremit kırmızısı çıkık blok, iki yanda alt katı kırmızı krem kanatlar, önde dört ayaklı kırmızı sundurma (kodla çizim).
//   ERTUGRULORTA_YER | ertugrulortaVeri(sehir): dunyaKur'dan önce | ertugrulortaBos(x, z) | ertugrulortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş mezuniyet fotoğrafı (iletisim/kurumlar/foto-patnos/ertugrulorta.jpg); yer ve taban uydudan (Esri 2025) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: ölçüler, kuzey, güney ve arka yüzler, merdiven, bahçe duvarı, araba kapısının yeri (güneydeki ara yol).
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, prizma } from './okul-ortak.js';

const O = [-2056, 1262], ACI = 68, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-2066, 1304.8], 341.4); // güneydeki araba kapısı, +v yola
const KIRMIZI = '#85504a', KREM = '#c8bc9d', SERIT = '#dcd8cd', DAM = '#7c3a36', TAS = '#8f8c85', CERCEVE = '#e8eae9';
const SUB = 1.5, KH = 3.25, SA = SUB + 4 * KH + 0.2, SU = 5.0; // SU: sundurma kirişinin altı
const PL = [[-27, 11], [-9.5, 11], [-9.5, 13.5], [9.5, 13.5], [9.5, 11], [27, 11], [27, -11], [-27, -11]]; // 0 sol kanat, 2 orta blok, 4 sağ kanat, 5 güney ucu, 6 arka, 7 kuzey ucu
const TERAS = [-9.5, 13.5, 9.5, 16.6];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[-2023.6, 1290.5], [-2058, 1216], [-2064, 1216], [-2073, 1221], [-2082, 1237], [-2088, 1250], [-2106, 1259], [-2083, 1310.5]];
const YOL = [G(0, 6), G(0, -3)];
export const ERTUGRULORTA_YER = [{ x: -2062, z: 1265, r: 52 }];
export const ertugrulortaBos = (x, z) => icinde(x, z, KAMPUS);
export function ertugrulortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosErtugrulorta) return 0; const n = yerAc(sehir, 'ertugrulorta', TABAN, { sil: [[-2055.5, 1261.4]], temiz: [KAMPUS] }); duvarAyikla(sehir, ertugrulortaBos); duvarKes(sehir, ertugrulortaBos);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => Math.hypot(x + 2066, z - 1303) > 8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosErtugrulorta = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 22)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, KREM, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  // ikili pencere: ince açık söve içinde yan yana iki pencere
  const ikili = (F, s, k, ara = 0.72) => { const h0 = SUB + k * KH + 0.9; parca(B, F, s - ara - 0.75, s + ara + 0.75, y(h0 - 0.12), y(h0 + 1.77), SERIT, 0.015); for (const d of [-ara, ara]) tekPencere(B, F, s + d, y(h0), 1.3, 1.65, pen); };
  const orta = [1, 2, 3];
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(orta.includes(i) ? SA : SUB + KH - 0.05), KIRMIZI, 0.01);
    parca(B, F, -0.04, F.L + 0.04, y(SA - 0.2), y(SA), orta.includes(i) ? SERIT : DAM, 0.07);
    for (let k = 1; k < 4; k++) parca(B, F, -0.02, F.L + 0.02, y(SUB + k * KH - 0.08), y(SUB + k * KH + 0.08), SERIT, 0.025);
  });
  for (let k = 0; k < 4; k++) {
    for (const s of [2.4, 6.6, 10.8, 15]) { ikili(L[0], s, k); ikili(L[4], s + 0.1, k); }
    if (k) for (const s of [3.4, 9.5, 15.6]) ikili(L[2], s, k, 0.82);
    for (const s of [3.5, 8.5, 13.5, 18.5]) { ikili(L[5], s, k); ikili(L[7], s, k); }
    for (let s = 4; s < 52; s += 6.6) ikili(L[6], s, k);
  }
  for (const s of [6.45, 12.55]) for (const d of [-0.14, 0.14]) parca(B, L[2], s + d - 0.07, s + d + 0.07, y(SUB + KH), y(SA - 0.2), SERIT, 0.04);
  // sundurmanın arkası: krem zemin kat, kapı ve pencereler
  const ON = L[2];
  parca(B, ON, 0, ON.L, y(SUB), y(SU + 0.1), KREM, 0.035);
  camKapi(B, ON, 9.5 - 2.3, 9.5 + 2.3, y(SUB), y(SUB + 2.8), { cerceve: '#33383d', kanat: 1.15 });
  for (const s of [3, 16]) ikili(ON, s, 0, 0.72);
  // orta blok kanatlardan yüksek
  B.kutu(...W(0, 1.25), 9.52, 12.27, y(SA), y(SA + 1.25), KIRMIZI, { U: W.U, ust: false });
  kirma(B, W, [-27, -11, 27, 11], y(SA + 0.05), 0.6, 2.2, DAM, '#66302d', '#c9c3b6');
  kirma(B, W, [-9.5, -11, 9.5, 13.5], y(SA + 1.3), 0.7, 2.2, DAM, '#66302d', '#c9c3b6');

  // ---- sahanlık, merdiven, yanlarında taş yanaklar ----
  const [a, c, b, d] = TERAS;
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c)), yuz(W(a, d), W(-6, d)), yuz(W(6, d), W(b, d))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.12]); }
  const dip = B.Y(...W(0, 19.5)), dh = dip - zt; merdiven(B, W, { u0: -5.6, u1: 5.6, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#9a9791', '#908e88'], alin: '#77756f' });
  for (const [u0, u1] of [[-6, -5.6], [5.6, 6]]) { prizma(B, W, [[d, y(-0.8)], [19.5, y(-0.8)], [19.5, y(dh + 0.4)], [d, y(SUB + 0.8)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#b4b0a6' }); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, 19.5), 0.2]); }
  // sundurma: dört kalın ayak, kırmızı kiriş, koyu kenarlı düz dam
  for (const u of [-10, -3.4, 3.4, 10]) { const p = W(u, 19.7), g = B.Y(...p); B.kutu(...p, 0.42, 0.42, g - 0.5, y(SU), KIRMIZI, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.45]); }
  const P = [[-11, 13.5], [-11, 20.2], [11, 20.2], [11, 13.5]];
  cokgen(B, P.map(([u, v]) => q(u, v, SU)), '#d2ccbc', [0, -1, 0]); cokgen(B, P.map(([u, v]) => q(u, v, SU + 1)), '#6b3936', UST);
  for (let i = 1; i < P.length; i++) { const F = yuz(W(...P[i - 1]), W(...P[i])); parca(B, F, 0, F.L, y(SU), y(SU + 0.9), KIRMIZI, 0); parca(B, F, -0.1, F.L + 0.1, y(SU + 0.9), y(SU + 1.12), '#5e2c2a', 0.1); }
  LEV = { F: yuz(W(-4.6, 20.2), W(4.6, 20.2)), y: [y(SU + 0.05), y(SU + 1.45)] };
  // bayrak direği
  { const p = W(-14.5, 21); bayrak(B, p, 8, 1, Math.atan2(W.U[1], W.U[0])); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 1.2, kal: 0.3, h: 1.8, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), ...KAMPUS, G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
}

const levhalar = () => [
  { F: LEV.F, s: [0, 9.2], y: LEV.y, o: 0.14, px: [896, 140], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#8a2a2e'; g.lineWidth = 5; g.beginPath(); g.arc(66, h / 2, 44, 0, 7); g.stroke(); yazi(g, 'AĞRI / PATNOS', 130, 30, 30, '#1c2540', { hiza: 'left' }); yazi(g, 'ERTUĞRUL GAZİ ORTAOKULU', w / 2 + 55, 92, 66, '#14171c', { en: w - 150 }); } },
];
export const ertugrulortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_ertugrulorta', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_ertugrulorta', O, zemin, levhalar(), { mobil, boy: 192 }); };
export const ERTUGRULORTA_OLCU = { TABAN, YURU: [[W(6, 30), W(0, 24), W(0, 19), W(0, 14.5)]] };
