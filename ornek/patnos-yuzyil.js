// 100. Yıl İlkokulu (Patnos, Atatürk Mah., büyük caminin yanı): L biçimli, vişne damlı, taş subasmanlı üç katlı okul; iç köşede kesik yüz ve beyaz ayaklı giriş saçağı (kodla çizim).
//   YUZYIL_YER | yuzyilVeri(sehir): dunyaKur'dan önce | yuzyilBos(x, z) | yuzyilKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güneybatı avludan fotoğraf (iletisim/kurumlar/foto-patnos/yuzyil.jpg); yer ve taban uydudan (Esri 2025) (±3 m).
// TAHMİN: batı ve güney uç, kuzey ve doğu yüzler, köşe bloğu, merdiven ve rampa ölçüleri, bahçe duvarı, araba kapısının yeri (258. sokak).
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, prizma } from './okul-ortak.js';

const O = [-153.1, -44.2], ACI = 25.5, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzey kol boyunca doğu-güneydoğuya, v avluya (güneybatıya)
const E = cerceve(W(27.4, 2), ACI + 45); // kesik köşe yüzü: u yüz boyunca, +v avluya
const G = cerceve([-191.3, -19], 109.2); // batıdaki araba kapısı, +v sokağa
const DUVARR = '#b4b7ba', PANO = '#757a83', BEYAZ = '#dcdcd6', DAM = '#743a39', TAS = '#a48d70', CERCEVE = '#e8eae9';
const SUB = 1.9, KH = 3.3, SA = SUB + 3 * KH + 0.2;
const PL = [[0, 0], [25.4, 0], [29.4, 4], [29.4, 27.5], [48.9, 27.5], [48.9, -25.4], [33, -25.4], [33, -18.5], [0, -18.5]]; // 0 kuzey kol avlu yüzü, 1 kesik köşe, 2 doğu kol avlu yüzü
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[-163, -70], [-97, -48], [-118, 2], [-129, 24], [-152, 17], [-170, 12], [-197, 3], [-192, -17], [-184, -40], [-172, -62]];
const YOL = [G(0, 7.8), G(0, -3)];
const AGAC = [[-175, 4, 0, 9], [-160, 12, 1, 5]];
export const YUZYIL_YER = [{ x: -147, z: -23, r: 52 }];
export const yuzyilBos = (x, z) => icinde(x, z, KAMPUS);
export function yuzyilVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosYuzyil) return 0; const n = yerAc(sehir, 'yuzyil', TABAN, { sil: [[-134.2, -45.4], [-121.2, -20], [-108.2, -43.2]], temiz: [KAMPUS] }); duvarAyikla(sehir, yuzyilBos); duvarKes(sehir, yuzyilBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosYuzyil = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(10, 20)), y = (h) => zt + h, q = (F, s, h, o = 0) => F.P(s, y(h), o);
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, DUVARR, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  // pencere sütunu: ince beyaz çerçeve içinde koyu gri pano, her katta bir pencere
  const sutun = (F, s, k0 = 0, pano = true) => { const alt = SUB + k0 * KH + 0.35; if (pano) { parca(B, F, s - 0.86, s + 0.86, y(alt), y(SA - 0.3), BEYAZ, 0.015); parca(B, F, s - 0.72, s + 0.72, y(alt + 0.12), y(SA - 0.42), PANO, 0.03); } for (let k = k0; k < 3; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.85), 1.3, 1.85, pen); };
  const bodrum = (F, s) => tekPencere(B, F, s, y(0.55), 0.85, 0.65, { ...pen, o: 0.09 });
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB), TAS, 0.05, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.2), y(SA), DAM, 0.07);
  });
  for (let i = 0; i < 10; i++) { sutun(L[0], 1.4 + 2.46 * i); sutun(L[2], 1.2 + 2.34 * i); }
  for (const i of [3, 4, 5, 6, 8]) bodrum(L[3], i < 9 ? 1.2 + 2.34 * i : 0);
  for (const i of [4, 5, 6]) bodrum(L[0], 1.4 + 2.46 * i);
  bodrum(L[3], 14); // güney uç: fotoğrafta sağır, yalnız bodrum penceresi
  for (const s of [4, 9.2, 14.5]) sutun(L[8], s, 0, false); // batı uç
  for (let s = 3; s < L[4].L - 2; s += 4.6) sutun(L[4], s, 0, false);
  for (let s = 3; s < L[7].L - 2; s += 4.6) sutun(L[7], s, 0, false);
  for (const s of [4, 9, 12.5]) sutun(L[5], s, 0, false);
  sutun(L[6], 3.5, 0, false);
  // kesik köşe: üst iki katta ikişer pencere, arada beyaz kuşaklar
  const K = L[1]; for (const s of [1.6, 4.05]) sutun(K, s, 1, false);
  parca(B, K, 0, K.L, y(SUB + 2 * KH - 0.05), y(SUB + 2 * KH + 0.4), BEYAZ, 0.04); parca(B, K, 0, K.L, y(SUB + KH - 0.05), y(SUB + KH + 0.4), BEYAZ, 0.04);
  camKapi(B, K, 0.75, 4.9, y(SUB), y(SUB + 2.75), { cerceve: '#33383d', kanat: 1.05 });

  kirma(B, W, [0, -18.5, 39, 0], y(SA + 0.05), 0.55, 2.5, DAM, '#62302f', '#c9c3b6');
  kirma(B, W, [29.4, -11.5, 48.9, 27.5], y(SA + 0.08), 0.55, 2.7, DAM, '#62302f', '#c9c3b6');
  kirma(B, W, [33, -25.4, 48.9, -9], y(SA + 0.02), 0.55, 2.2, DAM, '#62302f', '#c9c3b6');
  { const p = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }; cokgen(B, [p(25.2, 0, SA + 0.06), p(29.4, 4.3, SA + 0.06), p(29.4, 0, SA + 1.1)], DAM, UST, TIP.SAC); }

  // ---- sahanlık, merdiven, saçak ----
  const e = (u, v, h) => { const w = E(u, v); return [w[0], y(h), w[1]]; };
  const T = [[-2.83, 0], [2.83, 0], [6.23, 3.4], [-6.23, 3.4]];
  cokgen(B, T.map(([u, v]) => e(u, v, SUB)), '#a5a29b', UST, TIP.MERMER); yuruAlan(B, E, [-4.4, 0, 4.4, 3.41], y(SUB));
  { const F = yuz(E(-6.23, 3.4), E(-3.6, 3.4)), F2 = yuz(E(3.6, 3.4), E(6.23, 3.4)); for (const f of [F, F2]) { parca(B, f, 0, f.L, y(-0.8), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...f.a, ...f.b, 0.12]); } }
  const dip = B.Y(...E(0, 7.6)); merdiven(B, E, { u0: -3.6, u1: 3.6, v0: 3.4, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#9a9791', '#908e88'], alin: '#77756f' });
  for (const u of [-3.6, 3.6]) { const a = e(u, 3.4, SUB + 0.95), c = E(u, 7.2), b = [c[0], dip + 0.95, c[1]]; B.boru(a, b, 0.035, '#c9ccce', { m: 4 }); B.boru(e(u, 3.4, SUB), a, 0.03, '#c9ccce', { m: 4 }); B.boru([c[0], dip, c[1]], b, 0.03, '#c9ccce', { m: 4 }); B.engel.push([...E(u, 3.4), ...c, 0.06]); }
  for (const u of [-3.9, 3.9]) { const p = E(u, 3.05); B.kutu(...p, 0.13, 0.13, y(SUB), y(SUB + 3.0), BEYAZ, { U: E.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.16]); }
  // eğri önlü saçak: beyaz bant, ince vişne kenar
  const S = [[-4.7, 2.3], [-3.1, 3.75], [3.1, 3.75], [4.7, 2.3]], P = [[-2.83, 0], ...S, [2.83, 0]];
  cokgen(B, P.map(([u, v]) => e(u, v, SUB + 2.95)), '#d2d0c8', [0, -1, 0]); cokgen(B, P.map(([u, v]) => e(u, v, SUB + 3.72)), DAM, UST);
  for (let i = 1; i < P.length; i++) { const F = yuz(E(...P[i - 1]), E(...P[i])); parca(B, F, 0, F.L, y(SUB + 2.95), y(SUB + 3.62), BEYAZ, 0); parca(B, F, -0.04, F.L + 0.04, y(SUB + 3.6), y(SUB + 3.76), DAM, 0.04); }
  LEV = { F: yuz(E(-3.1, 3.75), E(3.1, 3.75)), y: [y(SUB + 3.02), y(SUB + 3.56)] };

  // ---- doğu kol boyunca taş yanaklı rampa (görünüm; üstünde yürünmez) ----
  { const dipR = B.Y(...W(28, 21)) - y(0); prizma(B, W, [[7.4, y(-0.8)], [20.5, y(-0.8)], [20.5, y(dipR + 0.25)], [7.4, y(SUB)]], 27.8, 29.4, TAS, { tip: TIP.TAS, ust: '#8d8a83' });
    const a = [W(27.85, 7.4), W(27.85, 20.5)], p = [a[0][0], y(SUB + 0.95), a[0][1]], r = [a[1][0], y(dipR + 1.15), a[1][1]]; B.boru(p, r, 0.035, '#c9ccce', { m: 4 });
    for (let k = 0; k <= 3; k++) { const t = k / 3, m = p.map((v, j) => v + (r[j] - v) * t); B.boru([m[0], m[1] - 0.95, m[2]], m, 0.025, '#c9ccce', { m: 4 }); }
    B.engel.push([...W(27.8, 7.4), ...W(27.8, 20.5), 0.1], [...W(27.8, 20.5), ...W(29.4, 20.5), 0.1]); }
  // bayrak direği
  { const p = W(23.4, 9.5), g = B.Y(...p); B.boru([p[0], g, p[1]], [p[0], g + 6.5, p[1]], 0.05, '#c9ccce', { m: 5 }); const a = [p[0], g + 6.4, p[1]], c = [p[0] + W.U[0] * 0.25, g + 5.0, p[1] + W.U[1] * 0.25]; cokgen(B, [a, [a[0] + 0.02, g + 5.3, a[2]], c], '#b3262b', [W.V[0], 0, W.V[1]]); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }
}

function avlu(B) {
  const T = { duvar: '#a89a86', ust: '#c2bbac', dh: 0.9, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), KAMPUS[6], KAMPUS[5], KAMPUS[4], KAMPUS[3], KAMPUS[2], KAMPUS[1], KAMPUS[0], KAMPUS[9], KAMPUS[8], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89a86', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
}

const levhalar = () => [
  { F: LEV.F, s: [0.2, 6.0], y: LEV.y, o: 0.07, px: [860, 96], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#a02c30'; g.lineWidth = 5; g.beginPath(); g.arc(60, h / 2, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(w - 60, h / 2, 34, 0, 7); g.stroke(); yazi(g, '100. YIL İLKOKULU', w / 2, h / 2 + 3, 66, '#1c2540', { en: w - 220 }); } },
];
export const yuzyilKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_yuzyil', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_yuzyil', O, zemin, levhalar(), { mobil, boy: 128 }); };
export const YUZYIL_OLCU = { TABAN, YURU: [[W(12, 24), E(0, 12), E(0, 7), E(0, 1)]] };
