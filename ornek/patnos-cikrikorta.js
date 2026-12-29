// Cengiz Çıkrık Ortaokulu (Patnos): beyaz duvarlı, gri düşey bölümlü dört katlı okul; batı avluya dört ayaklı geniş giriş saçağı, sağda moloz taş kaplı rampa (kodla çizim).
//   CIKRIKORTA_YER | cikrikortaVeri(sehir): dunyaKur'dan önce | cikrikortaBos(x, z) | cikrikortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş ön yüz fotoğrafı (iletisim/kurumlar/foto-patnos/cikrikorta.jpg); taban uydudan (Esri 2025) ve oyundaki bina kutusundan.
// TAHMİN: yapının bu olduğu (Bakanlık noktası ilkokulu gösteriyor), arka ve yan yüzler, derinlik ölçüleri, bahçe duvarı, araba kapısının yeri.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1694.1, 271.1], ACI = 82, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve(W(-8.5, 52), ACI); // batı duvarındaki araba kapısı, +v toprak sokağa
const BEYAZ = '#dad8d0', GRI = '#70767c', PANO = '#959ca4', DAM = '#8e3a34', SACAK = '#4f2b2a', TAS = '#7d705e', CERCEVE = '#d5d8d6';
const SUB = 1.5, KH = 3.3, SA = SUB + 4 * KH + 0.15;
const PL = [[-19, 9.8], [-6.2, 9.8], [-6.2, 10.5], [6.2, 10.5], [6.2, 9.8], [19, 9.8], [19, -9.8], [-19, -9.8]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-30, -11.5), W(24.5, -11.5), W(24.5, 22), W(16.5, 26), W(16.5, 52), W(-30, 52)];
const AVLU = [W(-24, 9.6), W(22, 9.6), W(16, 26), W(16, 51.6), W(-24, 51.6)];
const YOL = [G(0, 5), G(0, -3)];
const AGAC = [[-27, -5, 0, 11], [-26, 14, 0, 9], [-27.5, 33, 1, 5], [21, -8, 0, 10]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const CIKRIKORTA_YER = [{ x: -1712, z: 270, r: 52 }];
export const cikrikortaBos = (x, z) => icinde(x, z, KAMPUS);
export function cikrikortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosCikrikorta) return 0; const n = yerAc(sehir, 'cikrikorta', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, cikrikortaBos); duvarKes(sehir, cikrikortaBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosCikrikorta = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 20)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, BEYAZ, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: GRI };
  const sutun = (F, s) => { parca(B, F, s - 1.05, s + 1.05, y(SUB + 0.3), y(SUB + 3 * KH + 3), GRI, 0.02); for (let k = 0; k < 4; k++) { tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.75, 1.9, pen); if (k < 3) parca(B, F, s - 0.92, s + 0.92, y(SUB + k * KH + 2.93), y(SUB + (k + 1) * KH + 0.85), PANO, 0.035); } };
  L.forEach((F) => { parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB), TAS, 0.05, TIP.TAS); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.15), y(SA + 0.05), SACAK, 0.09); if (F.L > 2) for (const s of [0.12, F.L - 0.12]) parca(B, F, s - 0.14, s + 0.14, y(SUB), y(SA - 0.1), GRI, 0.045); });
  // ön yüz: dokuz sütun; orta bölüm öne çıkık
  for (const u of [-15.7, -11.8, -8.4]) sutun(L[0], u + 19);
  for (const u of [-4.1, 0, 4.1]) { const F = L[2], s = u + 6.2; if (u) sutun(F, s); else { parca(B, F, s - 1.05, s + 1.05, y(SUB + KH + 0.3), y(SUB + 3 * KH + 3), GRI, 0.02); for (let k = 1; k < 4; k++) { tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.75, 1.9, pen); if (k < 3) parca(B, F, s - 0.92, s + 0.92, y(SUB + k * KH + 2.93), y(SUB + (k + 1) * KH + 0.85), PANO, 0.035); } } }
  for (const u of [8.4, 11.8, 15.7]) sutun(L[4], u - 6.2);
  for (const u of [-4.2, 4.2]) tekPencere(B, L[2], u + 6.2, y(SUB + 0.95), 1.75, 1.9, pen);
  camKapi(B, L[2], 6.2 - 2, 6.2 + 2, y(SUB), y(SUB + 2.85), { cerceve: '#26292d', kanat: 1 });
  // yan ve arka yüzler (tahmin)
  for (const i of [5, 7]) for (const s of [4, 9.8, 15.6]) sutun(L[i], s);
  for (const s of [3.4, 7.5, 11.6, 15.7, 22.3, 26.4, 30.5, 34.6]) sutun(L[6], s);
  for (const [F, S] of [[L[0], [3.3, 7.2, 10.6]], [L[4], [2.2, 5.6, 9.5]]]) for (const s of S) if (ince) parca(B, F, s - 0.6, s + 0.6, y(0.45), y(0.95), '#2b2f33', 0.07, TIP.PVC);
  kirma(B, W, [-19, -9.8, 19, 10.3], y(SA + 0.1), 0.75, 3, DAM, SACAK, '#c9c3b6');

  // ---- sahanlık, geniş merdiven, dört ayak, saçak ----
  const [a, c, b, d] = [-9.4, 10.5, 9.6, 14.4];
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c + 1.8))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.75, b + 0.05, d + 0.01], y(SUB));
  const dip = B.Y(...W(0, 17)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.33, h: 0.168, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
  for (const u of [a + 0.1, b - 0.1]) { const p0 = q(u, d, SUB + 0.95), p1 = W(u, d + 2.7), p1y = [p1[0], dip + 0.95, p1[1]]; B.boru(p0, p1y, 0.035, '#c9cdd0', { m: 4 }); B.boru(q(u, d, SUB), p0, 0.03, '#c9cdd0', { m: 4 }); B.boru([p1[0], dip, p1[1]], p1y, 0.03, '#c9cdd0', { m: 4 }); B.engel.push([...W(u, d), ...p1, 0.06]); }
  for (const u of [-8.2, -3.2, 3.6, 8.5]) { const p = W(u, 15), g = B.Y(...p); B.kutu(...p, 0.3, 0.3, g - 0.5, y(5.05), '#83888c', { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.32]); B.kutu(...W(u, 12.9), 0.2, 2.6, y(4.8), y(5.15), '#6c7176', { U: W.U, alt: true }); }
  const [x0, x1, v1] = [-10.2, 10.4, 15.5];
  for (const [p, r] of [[[x0, v1], [x1, v1]], [[x1, v1], [x1, 10.5]], [[x0, 10.5], [x0, v1]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(5.1), y(5.45), '#6c7176', 0); parca(B, F, -0.08, F.L + 0.08, y(5.45), y(7.05), '#e3e1da', 0.1); }
  cokgen(B, [q(x0, 9.8, 5.1), q(x1, 9.8, 5.1), q(x1, v1, 5.1), q(x0, v1, 5.1)], '#d4d0c6', [0, -1, 0]); cokgen(B, [q(x0, 9.8, 6.5), q(x1, 9.8, 6.5), q(x1, v1, 6.5), q(x0, v1, 6.5)], '#8d8a83', UST);
  LEV = { F: yuz(W(x0, v1), W(x1, v1)), y: [y(5.55), y(6.98)] };

  // ---- sağda (güneyde) moloz taş kaplı rampa ve önünde alçak taş set ----
  const r0 = b, r1 = 22, alt = B.Y(...W(r1, 11)), h = (u) => alt + (y(SUB) - alt) * Math.max(0, Math.min(1, (r1 - u) / (r1 - r0))), k = (u, v, Y) => { const w = W(u, v); return [w[0], Y, w[1]]; };
  cokgen(B, [k(r0, 9.9, y(SUB)), k(r1, 9.9, alt + 0.02), k(r1, 12.3, alt + 0.02), k(r0, 12.3, y(SUB))], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [r0 - 0.05, 9.85, r1, 12.3], h);
  for (const s of [1, -1]) cokgen(B, [k(r0, 12.3, alt - 0.6), k(r1, 12.3, alt - 0.6), k(r1, 12.3, alt + 0.14), k(r0, 12.3, y(SUB + 0.12))], TAS, [W.V[0] * s, 0, W.V[1] * s], TIP.TAS);
  B.engel.push([...W(r0, 12.45), ...W(r1, 12.45), 0.12]);
  korkuluk(B, [k(r0, 12.3, y(SUB + 0.1)), k(r1 - 0.3, 12.3, h(r1 - 0.3) + 0.1)], { h: 0.85, renk: '#c4c8ca', adim: ince ? 1.5 : 6, engel: false });
  { const F = yuz(W(10.6, 14), W(19, 14)); parca(B, F, 0, F.L, alt - 0.5, y(0.6), TAS, 0, TIP.TAS); parca(B, F, 0, F.L, y(0.6), y(0.7), '#b4b0a6', 0.04); parca(B, yuz(F.b, F.a), 0, F.L, alt - 0.5, y(0.7), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.2]); }
  bayrak(B, W(11.5, 17), 7.5, 1.1, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 0.9, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.65, 0), W(16.5, 52), W(16.5, 26), W(24.5, 22), W(24.5, -11.5), W(-30, -11.5), W(-30, 52), G(-3.65, 0)], T);
  for (const s of [-3.65, 3.65]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.75, -0.32), G(5.4, -2.6)); kanat(B, G(-5.4, -2.6), G(-3.75, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
}

const tabela = () => ({ F: LEV.F, s: [5.6, 15], y: LEV.y, o: 0.14, px: [1008, 154], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#3d7fae'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.strokeStyle = '#c0453c'; g.lineWidth = 7; g.beginPath(); g.arc(84, h / 2, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(84, h / 2, 33, 0, 7); g.stroke(); const r = '#1b2430'; yazi(g, 'AĞRI - PATNOS', 165, 42, 30, r, { hiza: 'left' }); yazi(g, 'CENGİZ ÇIKRIK ORTAOKULU', 560, 104, 66, r, { en: w - 190 }); } });
export const cikrikortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_cikrikorta', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_cikrikorta', O, zemin, [tabela()], { mobil, boy: 512 }); };
export const CIKRIKORTA_OLCU = { TABAN, YURU: [[W(-2, 30), W(0, 19), W(0, 13), W(0, 11)], [W(23.6, 14), W(23.2, 11.1), W(9, 11.1), W(3, 12)], [W(-8, 40), W(12, 30)]] };
