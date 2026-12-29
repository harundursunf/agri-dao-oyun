// Hasan Çoktin Cumhuriyet Ortaokulu (Doğubayazıt, Çiftepınar): gri taş kaplı üç katlı okul, girişin üstünde mavi cam yüz (kodla çizim).
//   HASANCOKTIN_YER | hasancoktinVeri(sehir): dunyaKur'dan önce | hasancoktinBos(x, z) | hasancoktinKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş giriş fotoğrafı (iletisim/kurumlar/foto-dogubayazit/hasancoktin.jpg); yer ve taban uydudan (Bing ve Esri, ±2 m).
// TAHMİN: arka ve güney yüzler, güney kanadın pencereleri (ön yüzün düzeniyle çizildi), bahçe duvarı, araba kapısının yeri, çatı eğimi; kat ve subasman boyu fotoğraftan.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-3770.6, -2766.2], ACI = 37, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneydoğuya (binanın içine), v güneybatıya (fotoğrafta sağa)
const E = cerceve(W(4.5, 12), ACI + 90); // giriş yüzü: a = v - 12, b = avluya doğru
const G = cerceve(W(-19, -0.8), ACI + 90); // avlu duvarındaki araba kapısı (kaldırıma park etmiş arabaların arasında), +v dışarıya
const GRI = '#97979b', DERZ = '#7c7d82', TAS = '#8f8470', DAM = '#8c3f37', ALIN = '#b4b2ad', KOYU = '#272b30', SOVE = '#3a3e43', MERMER = '#8d8f90';
const SUB = 1.35, KH = 3.3, SA = 11.65; // subasman, kat, saçak altı
const PL = [[0, 0], [0, 9.5], [9.5, 9.5], [9.5, 12], [4.5, 12], [4.5, 19], [9, 19], [9, 21.5], [0, 21.5], [0, 30], [14, 30], [16, 34], [26.5, 34], [26.5, 0]];
const SAH = [0, 0, 7, 2]; // E çerçevesinde sahanlık
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(E, SAH) };
const KAMPUS = [W(-19, -5), W(16, -5), W(16, -0.3), W(27, -0.3), W(27, 34.5), W(0, 34.5), W(0, 31), W(-19, 31)];
const AVLU = [W(-18.6, -4.6), W(0.3, -4.6), W(0.3, 9.3), W(9.6, 9.3), W(9.6, 21.7), W(0.3, 21.7), W(0.3, 30.6), W(-18.6, 30.6)];
const YOL = [W(-22.9, -0.8), G(0, -5)]; // caddenin yakın kolundan başlar: karşı koldan başlayınca ağaçlı refüjü kesiyordu
export const HASANCOKTIN_YER = [{ x: -3773, z: -2749, r: 38 }];
export const hasancoktinBos = (x, z) => x > -3815 && x < -3730 && z > -2790 && z < -2710 && icinde(x, z, KAMPUS);
export function hasancoktinVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguHasancoktin) return 0; const n = yerAc(sehir, 'hasancoktin', TABAN, { sil: [W(12, 15)], temiz: [KAMPUS] }); duvarAyikla(sehir, hasancoktinBos); duvarKes(sehir, hasancoktinBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguHasancoktin = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(-2, 14)), y = (h) => zt + h, ince = !B.mobil, q = (F, a, b, h) => { const w = F(a, b); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, GRI, { borusuz: true });
  const pen = { stil: 1, sove: KOYU, cerceve: KOYU }, iz = { stil: 1, sove: SOVE, cerceve: KOYU, kat: 3, kh: KH, P: 1.5, w: 1.05, h: 1.9, alt: 0.9 };
  // yüz başına pencere sayısı (0: sağır kaplama, fotoğraftaki gibi)
  const SAYI = [6, 0, 0, 0, 0, 2, 0, 5, 5, 9, 0, 6, 21, 15];
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0.04, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(SUB - 0.08), y(SUB + 0.08), MERMER, 0.09);
    parca(B, F, 0, F.L, y(SUB + 0.08), y(SUB + 0.55), GRI, 0.008);
    const n = SAYI[i];
    if (n) izgara(B, F, { ...iz, n, pay: (F.L - n * 1.5) / 2, atla: (s) => i >= 11 && Math.floor(s / 1.5) % 3 === 2 });
    if (n && [0, 8, 13].includes(i)) for (let j = 0; j < Math.floor(F.L / 2); j++) tekPencere(B, F, 1 + j * 2, y(0.4), 0.9, 0.55, pen);
    if (!ince || i > 8) return; // kaplama derzleri: pencereli yüzde yalnız pencere aralarında
    const H = n ? [0.5, 2.95] : [0.5, 1.33, 2.15, 2.98];
    for (let k = 0; k < 3; k++) for (const h of H) parca(B, F, 0, F.L, y(SUB + k * KH + h), y(SUB + k * KH + h + 0.025), DERZ, 0.006);
    if (!n) for (let s = 1.2; s < F.L - 0.4; s += 1.2) parca(B, F, s, s + 0.025, y(SUB), y(SA), DERZ, 0.007);
  });

  // ---- giriş yüzü: boydan mavi cam, kapı, ilan panoları, saçak ----
  const F = L[4], c0 = 0.35, c1 = 5.75, g0 = SUB + 3.85, g1 = SA - 0.35;
  parca(B, F, c0 - 0.15, c1 + 0.15, y(g0 - 0.15), y(g1 + 0.15), '#d5d7d6', 0.04, TIP.PVC);
  const TON = ['#2b668f', '#32759e', '#3a80a8', '#2f6c95', '#24587e'];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const p = (c1 - c0) / 5, r = (g1 - g0) / 7; parca(B, F, c0 + i * p + 0.025, c0 + (i + 1) * p - 0.025, y(g0 + j * r + 0.025), y(g0 + (j + 1) * r - 0.025), TON[(i * 2 + j * 3 + (i > 1 && j > 3 ? 1 : 0)) % 5], 0.06, TIP.PVC); }
  camKapi(B, F, 2.0, 4.5, y(SUB), y(SUB + 2.75), { cerceve: '#e8eae9', kanat: 0.82 });
  if (ince) for (const h of [2.15, 2.75]) parca(B, F, 2.0, 4.5, y(SUB + h - 0.04), y(SUB + h + 0.04), '#d5d7d6', 0.09, TIP.PVC);
  for (const [s0, s1] of [[0.45, 1.6], [4.85, 6.55]]) { parca(B, F, s0, s1, y(SUB + 1), y(SUB + 2.2), '#9c4a45', 0.04, TIP.PVC); for (let k = 0; k < 2; k++) { const w = (s1 - s0) / 2; parca(B, F, s0 + k * w + 0.07, s0 + (k + 1) * w - 0.07, y(SUB + 1.2), y(SUB + 2.12), '#e4e2dc', 0.05, TIP.PVC); } }
  // saçak kutusu (tabela ön yüzünde)
  { const a0 = -0.05, a1 = 7.45, d = 1.45, h0 = SUB + 2.95, h1 = SUB + 4.05, on = yuz(E(a0, d), E(a1, d));
    parca(B, on, 0, on.L, y(h0), y(h1), GRI, 0); for (const K of [yuz(E(a0, 0), E(a0, d)), yuz(E(a1, d), E(a1, 0))]) parca(B, K, 0, K.L, y(h0), y(h1), GRI, 0);
    cokgen(B, [q(E, a0, 0, h1), q(E, a1, 0, h1), q(E, a1, d, h1), q(E, a0, d, h1)], '#8d8c88', UST); cokgen(B, [q(E, a0, 0, h0), q(E, a1, 0, h0), q(E, a1, d, h0), q(E, a0, d, h0)], '#c9c9c4', [0, -1, 0]);
    LEV = { F: on, y: [y(h0 + 0.04), y(h1 - 0.02)] };
    if (ince) for (const a of [5.0, 5.9]) B.kutu(...E(a, 1.1), 0.22, 0.14, y(h1 + 0.08), y(h1 + 0.38), KOYU, { U: E.U }); }
  // giriş yanındaki yağmur borusu
  if (ince) { const p = F.P(6.85, 0, 0.1); B.boru([p[0], y(0.2), p[2]], [p[0], y(SUB + 2.95), p[2]], 0.055, KOYU, { m: 5 }); }

  // ---- sahanlık, merdiven, sağda rampa ----
  const [a0, b0, a1, b1] = SAH, dip = B.Y(...E(2.7, 4.3));
  for (const K of [yuz(E(a0, b0), E(a0, b1)), yuz(E(a1, b1), E(a1, b0))]) { parca(B, K, 0, K.L, y(-1), y(SUB), TAS, 0, TIP.TAS); }
  cokgen(B, [q(E, a0, b0, SUB), q(E, a1, b0, SUB), q(E, a1, b1, SUB), q(E, a0, b1, SUB)], MERMER, UST); yuruAlan(B, E, [a0, b0 - 0.05, a1, b1 + 0.01], y(SUB));
  parca(B, yuz(E(5.2, b1), E(5.4, b1)), 0, 0.2, y(-1), y(SUB), TAS, 0);
  merdiven(B, E, { u0: 0.2, u1: 5.25, v0: b1, ust: y(SUB), alt: dip, bas: 0.3, h: 0.17, renk: ['#8d8f90', '#85878a'], alin: '#686a6e' });
  const UZ = 10, ry = (b) => y(SUB) + (dip - y(SUB)) * Math.min(1, Math.max(0, (b - b1) / (UZ - b1)));
  prizma(B, E, [[b1, dip - 0.6], [UZ, dip - 0.6], [UZ, dip + 0.02], [b1, y(SUB)]], 5.3, 7, '#66676a', { ust: MERMER });
  yuruAlan(B, E, [5.3, b1 - 0.02, 7, UZ], (a, b) => ry(b));
  B.engel.push([...E(0.1, b1), ...E(0.1, 4.2), 0.1], [...E(7.05, b1), ...E(7.05, UZ - 0.5), 0.1]);
  const k = (P) => korkuluk(B, P.map(([a, b]) => { const w = E(a, b); return [w[0], b <= b1 ? y(SUB) : ry(b), w[1]]; }), { h: 0.95, renk: '#1e2023', adim: ince ? 0.55 : 3, bar: ince ? [0.55, 0.95] : [0.95] });
  k([[0.08, 0.2], [0.08, b1]]); k([[5.38, b1], [5.38, UZ - 0.4]]); k([[6.95, 0.2], [6.95, b1]]); k([[6.95, b1], [6.95, UZ - 0.4]]);
  { const P = [[0.25, b1, y(SUB)], [0.25, 4.2, dip]].map(([a, b, h]) => { const w = E(a, b); return [w[0], h, w[1]]; }); korkuluk(B, P, { h: 0.95, renk: '#1e2023', adim: ince ? 0.55 : 3, bar: ince ? [0.55, 0.95] : [0.95], engel: false }); }

  // ---- çatı: saçaklı alçak kırma dam ----
  [[9.5, 0, 26.5, 34], [0, 0, 11, 9.5], [4.5, 12, 11, 19], [0, 21.5, 14, 30]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.55, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.55) * 0.28, DAM, ALIN));
}

function avlu(B) {
  const T = { duvar: '#85827c', ust: '#a5a29a', dh: 0.7, kal: 0.24, h: 1.7, demir: '#2f3336', adim: 3.2, ince: false };
  tel(B, [G(-3.35, 0), W(-19, -5), W(16, -5), W(16, -0.3)], T); tel(B, [W(0, 30.3), W(0, 31), W(-19, 31), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, TAS, { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2, g + 2.12, '#a5a29a', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -4.8, -7.75, -12]);
  // bayrak direği ve önünde boş kaide (büst çizilmez)
  { const p = W(0.1, 11), g = B.Y(...p); B.kutu(...p, 0.3, 0.3, g - 0.2, g + 1.35, '#c9c5b8', { U: W.U }); B.kutu(...p, 0.36, 0.36, g + 1.35, g + 1.45, '#d9d5c8', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); bayrak(B, W(0.9, 10.6), 7.2, 0.9, 2.6); }
  // avludaki sarı yol çizgisi
  for (let u = -15; u < -4; u += 2) { const P = [[u, 8.5], [u + 2, 8.5], [u + 2, 8.65], [u, 8.65]].map(([a, b]) => { const w = W(a, b); return [w[0], B.Y(...w) + 0.03, w[1]]; }); B.A.cok(P, '#c2a043', UST); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.1, 6.3], y: LEV.y, o: 0.05, px: [1024, 176], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#1f8cc4', 0, 0, w, h); const r = '#f4f6f6'; dolgu(g, r, 0, 0, 0, 0); g.fillStyle = r; g.beginPath(); g.arc(84, h / 2, 60, 0, 7); g.fill(); g.strokeStyle = '#a8434a'; g.lineWidth = 7; g.beginPath(); g.arc(84, h / 2, 46, 0, 7); g.stroke(); yazi(g, 'AĞRI - DOĞUBAYAZIT', 370, 50, 36, r, { en: 400 }); yazi(g, 'HASAN ÇOKTİN CUMHURİYET ORTAOKULU', (w + 160) / 2, 122, 60, r, { en: w - 190 }); } },
];
export const hasancoktinKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_hasancoktin', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_hasancoktin', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const HASANCOKTIN_OLCU = { TABAN, YURU: [[G(0, -8), W(-2, 14.7), E(2.7, 2.5), E(3.2, 0.8)], [G(0, -8), E(6.2, 11.5), E(6.2, 1), E(3.2, 0.8)]] };
