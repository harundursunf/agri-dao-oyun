// 75. Yıl Ortaokulu / İlkokulu (Patnos, Malazgirt Cad. 101): kırmızı damlı, beyaz duvarlı üç katlı uzun okul; avluda ayaklı geniş giriş saçağı, moloz taş kaplı rampa (kodla çizim).
//   YETMISBES_YER | yetmisbesVeri(sehir): dunyaKur'dan önce | yetmisbesBos(x, z) | yetmisbesKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş fotoğraf (iletisim/kurumlar/foto-patnos/yetmisbes.jpg); yer ve taban uydudan (Esri 2025); cadde yüzü videodan (eski patnos-kamu.js "beyazBina").
// TAHMİN: kuzeydoğu ve güneybatı uçları, rampa ve merdiven ölçüleri, saçak ayaklarının aralığı, bahçe çitinin avlu kısmı, araba kapısının yeri (288. sokakta).
import { bolumKur, cerceve, yuz, yuzler, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, dunya, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-216.3, 706.7], ACI = -46.6, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeydoğuya, v güneydoğuya (avluya)
const G = cerceve(W(-26.9, 21), 27.2); // güneybatıdaki araba kapısı, +v sokağa (288)
const BEYAZ = '#dad8d0', GRI = '#70767c', PANO = '#a6b9c4', DAM = '#8e3a34', SACAK = '#5d2c28', TAS = '#8a7860', CERCEVE = '#d5d8d6', BANT = '#54717d', KIRMIZI = '#9e3038';
const SUB = 1.5, KH = 3.3, SA = SUB + 3 * KH + 0.15;
const SR = [-28.4, -9.9, 28.4, 9.9];
const TABAN = { ana: dunya(W, SR) };
const S_DUVAR = [[-256.4, 717.5], [-206.9, 670.1]];
const KAMPUS = [G(3.4, 0), W(-25, 28), W(31.5, 28), W(33, -18.3), W(-35.4, -21.7), W(-30, 10), G(-3.4, 0)];
const AVLU = [W(-29.4, 9.7), W(31, 9.7), W(31, 27.6), W(-25, 27.6)];
const YOL = [G(0, 4.2), G(0, -3)];
export const YETMISBES_YER = [{ x: -216, z: 707, r: 46 }];
export const yetmisbesBos = (x, z) => icinde(x, z, KAMPUS);
export function yetmisbesVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosYetmisbes) return 0; const n = yerAc(sehir, 'yetmisbes', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, yetmisbesBos); duvarKes(sehir, yetmisbesBos, 3);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 6.2, 'servis', { kose: 3 }); sehir.patnosYetmisbes = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 20)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil;
  const L = duvarlar(B, dunya(W, SR), y(-1.5), SA + 1.5, BEYAZ, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: GRI };
  // pencere sütunu: gri çerçeve, katlar arası açık mavi-gri pano
  const sutun = (F, s) => { parca(B, F, s - 1.05, s + 1.05, y(SUB + 0.8), y(SUB + 2 * KH + 3), GRI, 0.02); for (let k = 0; k < 3; k++) { tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.75, 1.9, pen); if (k < 2) parca(B, F, s - 0.92, s + 0.92, y(SUB + k * KH + 2.93), y(SUB + (k + 1) * KH + 0.85), PANO, 0.035); } };
  L.forEach((F) => { parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB - 0.3), '#a7a59e', 0.04); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.15), y(SA + 0.05), SACAK, 0.09); });
  const S = (u) => u + 28.4; // avlu yüzü
  const ON = L[0];
  for (const u of [-25.8, -22.2, -18.6, -15, -11.9, -8.2, -5, 14.6, 18.2, 21.8, 25.4]) sutun(ON, S(u));
  for (const u of [-1.2, 2.4, 6, 9.6]) tekPencere(B, ON, S(u), y(SUB + 2 * KH + 1.15), 1.3, 1.45, pen);
  for (const u of [-0.5, 8.8]) tekPencere(B, ON, S(u), y(SUB + 0.95), 1.75, 1.9, pen);
  camKapi(B, ON, S(2), S(6), y(SUB), y(SUB + 2.8), { cerceve: '#33383d', kanat: 1 });
  for (const u of [-10.1, 12.8]) parca(B, ON, S(u) - 0.18, S(u) + 0.18, y(0), y(SA - 0.1), '#8f8e89', 0.07, TIP.TAS);
  for (const i of [1, 3]) for (const s of [3.6, 9.9, 16.2]) sutun(L[i], s);

  // ---- cadde yüzü: 15 aks, dikey koyu turkuaz-gri bantlar, kırmızı küçük saçak ----
  { const F = L[2], n = 15, P = F.L / n;
    for (let e = 0; e < n; e++) { const s = (e + 0.5) * P, bant = (e > 0 && e < 6) || (e > 7 && e < 14);
      if (e === 6) { for (const d of [-0.9, 0.9]) parca(B, F, s + d - 0.2, s + d + 0.2, y(0.5), y(SA), '#e2e4e2', ince ? 0.16 : 0.03); continue; }
      parca(B, F, s - (bant ? 0.98 : 0.8), s + (bant ? 0.98 : 0.8), y(SUB + 0.75), y(SA - 0.5), bant ? BANT : '#90a2a8', 0.02);
      for (let k = 0; k < 3; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.5, 1.9, { stil: 1, cerceve: CERCEVE, sove: '#d3d9da' }); }
    // kapı P(6,5) aksında: camlı kapı, kırmızı saçak, merdiven
    const s = 6.5 * P, u = 28.4 - s, R = cerceve(W(u, -9.9), ACI + 180); camKapi(B, F, s - 1.2, s + 1.2, y(SUB), y(SUB + 2.5), { cerceve: '#33383d' });
    const dip = B.Y(...R(0, 4)); parca(B, F, s - 1.6, s + 1.6, y(-1), y(SUB), TAS, 1.3, TIP.TAS); cokgen(B, [F.P(s - 1.6, y(SUB), 0), F.P(s + 1.6, y(SUB), 0), F.P(s + 1.6, y(SUB), 1.3), F.P(s - 1.6, y(SUB), 1.3)], '#a5a29b', UST, TIP.MERMER);
    yuruAlan(B, R, [-1.6, 0, 1.6, 1.32], y(SUB)); merdiven(B, R, { u0: -1.6, u1: 1.6, v0: 1.3, ust: y(SUB), alt: dip, bas: 0.32, h: 0.17 });
    const c = (a, h, o) => F.P(s + a, y(h), o); cokgen(B, [c(-3.2, SUB + 3.45, 0), c(3.2, SUB + 3.45, 0), c(3.2, SUB + 3, 2.6), c(-3.2, SUB + 3, 2.6)], KIRMIZI, UST, TIP.SAC); cokgen(B, [c(-3.2, SUB + 3.35, 0), c(3.2, SUB + 3.35, 0), c(3.2, SUB + 2.9, 2.6), c(-3.2, SUB + 2.9, 2.6)], '#d9d4c9', [0, -1, 0], TIP.PVC);
    for (const a of [-3, 3]) { const p = c(a, 0, 2.5); B.boru([p[0], B.Y(p[0], p[2]) - 0.4, p[2]], [p[0], y(SUB + 3), p[2]], 0.08, '#8d9398', { m: ince ? 6 : 4 }); B.engel.push([p[0], p[2], p[0], p[2], 0.15]); } }
  kirma(B, W, SR, y(SA + 0.1), 0.75, 2.9, DAM, SACAK, '#c9c3b6');

  // ---- sahanlık, merdiven, ayaklar ----
  const [a, c, b, d] = [-10.8, 9.9, 12.2, 15.3];
  for (const F of [yuz(W(a, c + 2.4), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a - 0.05, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(0, 18)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.33, h: 0.168, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
  for (const u of [a + 0.1, b - 0.1]) { const p0 = q(u, d, SUB + 0.95), p1 = W(u, d + 2.7), p1y = [p1[0], dip + 0.95, p1[1]]; B.boru(p0, p1y, 0.035, '#c9cdd0', { m: 4 }); B.boru(q(u, d, SUB), p0, 0.03, '#c9cdd0', { m: 4 }); B.boru([p1[0], dip, p1[1]], p1y, 0.03, '#c9cdd0', { m: 4 }); B.engel.push([...W(u, d), ...p1, 0.06]); }
  const AY = [-10.2, -3, 4.4, 11.6];
  for (const u of AY) { const p = W(u, 15), g = B.Y(...p); B.kutu(...p, 0.52, 0.52, g - 0.5, y(2.55), TAS, { U: W.U, tip: TIP.TAS }); B.kutu(...p, 0.36, 0.36, y(2.55), y(5.2), GRI, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.54]); }
  // saçak: altında koyu geometrik kuşak, üstünde geniş beyaz alın
  const [x0, x1, v1] = [-10.8, 12.4, 15.5];
  for (const [p, r] of [[[x0, v1], [x1, v1]], [[x1, v1], [x1, 9.9]], [[x0, 9.9], [x0, v1]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(5.15), y(5.6), '#55595e', 0); parca(B, F, -0.08, F.L + 0.08, y(5.6), y(7.3), '#e3e1da', 0.1); if (ince) for (let s = 0.25; s < F.L - 0.3; s += 0.55) parca(B, F, s, s + 0.28, y(5.24), y(5.5), '#cfccc4', 0.015); }
  cokgen(B, [q(x0, 9.9, 5.15), q(x1, 9.9, 5.15), q(x1, v1, 5.15), q(x0, v1, 5.15)], '#d4d0c6', [0, -1, 0]); cokgen(B, [q(x0, 9.9, 6.6), q(x1, 9.9, 6.6), q(x1, v1, 6.6), q(x0, v1, 6.6)], '#8d8a83', UST);
  // saçağın solundaki alçak kırmızı alınlı sundurma
  B.kutu(...W(-12.4, 12.4), 1.6, 2.5, y(5.0), y(5.16), '#d4d0c6', { U: W.U, alt: true }); B.kutu(...W(-12.4, 12.4), 1.66, 2.56, y(5.16), y(5.36), KIRMIZI, { U: W.U });
  LEV = { F: yuz(W(x0, v1), W(x1, v1)), y: [y(5.68), y(7.24)] };

  // ---- solda moloz taş kaplı uzun rampa (sahanlığa çıkar) ve önünde alçak taş set ----
  const r0 = -26.5, r1 = a, alt = B.Y(...W(r0, 11)), h = (u) => alt + (y(SUB) - alt) * Math.max(0, Math.min(1, (u - r0) / (r1 - r0))), k = (u, v, Y) => { const w = W(u, v); return [w[0], Y, w[1]]; };
  cokgen(B, [k(r0, 9.9, alt + 0.02), k(r1, 9.9, y(SUB)), k(r1, 12.3, y(SUB)), k(r0, 12.3, alt + 0.02)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [r0, 9.85, r1 + 0.05, 12.3], h);
  for (const s of [1, -1]) cokgen(B, [k(r0, 12.3, alt - 0.6), k(r1, 12.3, alt - 0.6), k(r1, 12.3, y(SUB + 0.12)), k(r0, 12.3, alt + 0.14)], TAS, [W.V[0] * s, 0, W.V[1] * s], TIP.TAS);
  B.engel.push([...W(r0, 12.45), ...W(r1, 12.45), 0.12]);
  korkuluk(B, [k(r0 + 0.3, 12.3, h(r0 + 0.3) + 0.1), k(r1, 12.3, y(SUB + 0.1))], { h: 0.85, renk: '#c4c8ca', adim: ince ? 1.5 : 6, engel: false });
  { const F = yuz(W(-24, 14.2), W(-13, 14.2)); parca(B, F, 0, F.L, alt - 0.5, y(0.65), TAS, 0, TIP.TAS); parca(B, F, 0, F.L, y(0.65), y(0.75), '#b4b0a6', 0.04); parca(B, yuz(F.b, F.a), 0, F.L, alt - 0.5, y(0.75), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.2]); }
  bayrak(B, W(-12, 17), 7.5, 1.1, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#c9c6bd', ust: '#dbd8cf', dh: 0.9, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.4, 0), W(-25, 28), W(31.5, 28), W(33, -18.3)], T); tel(B, [W(-35.4, -21.7), W(-30, 10), G(-3.4, 0)], T);
  B.duvar(S_DUVAR[0], S_DUVAR[1], 1.25, 0.25, '#a5a199', { ust: '#bab6ad' });
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b4b0a6', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.5, -0.32), G(5.2, -2.6)); kanat(B, G(-5.2, -2.6), G(-3.5, -0.32)); rampa(B, G, [-3.05, 3.05, -2.8, -5.75, -10]);
}

const tabela = (s, ad) => ({ F: LEV.F, s, y: LEV.y, o: 0.14, px: [720, 144], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#3d86a8'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.strokeStyle = '#c0453c'; g.lineWidth = 6; g.beginPath(); g.arc(78, h / 2, 46, 0, 7); g.stroke(); g.beginPath(); g.arc(78, h / 2, 28, 0, 7); g.stroke(); const r = '#1b2430'; yazi(g, '75. YIL', 420, 44, 56, r, { en: w - 180 }); yazi(g, ad, 420, 104, 56, r, { en: w - 180 }); } });
export const yetmisbesKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_yetmisbes', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_yetmisbes', O, zemin, [tabela([6.2, 13.8], 'İLKOKULU'), tabela([14.8, 22.4], 'ORTAOKULU')], { mobil, boy: 512 }); };
export const YETMISBES_OLCU = { TABAN, YURU: [[W(8, 24), W(2, 19), W(3, 14), W(4, 10.6)], [W(-28, 14), W(-27, 11.1), W(-12, 11.1), W(-4, 12)], [W(8, 24), W(-20, 20)]] };
