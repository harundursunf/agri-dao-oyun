// Mehmet Akif Ersoy İlkokulu ve Ortaokulu (Patnos, Sarısu Mah., Bitlis yolu): krem duvarlı, kahverengi düşey bantlı, kırmızı damlı yüksek okul; iç köşede saçaklı giriş ve geniş merdiven, solda taş teras (kodla çizim).
//   MEHMETAKIF_YER | mehmetakifVeri(sehir): dunyaKur'dan önce | mehmetakifBos(x, z) | mehmetakifKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: girişe yakından fotoğraf (iletisim/kurumlar/foto-patnos/mehmetakif.jpg; tabelalar buradan okundu); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan.
// TAHMİN: binanın hangisi olduğu (Bakanlık noktası bozuk), kat sayısı (yüksek zemin + 4), girişin iç köşedeki yerleşimi, arka, batı ve doğu yüzler, bahçe duvarı, araba kapısı ve anayoldan gelen yol.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1171.6, 2557.7], ACI = 354, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya, v güneye (giriş avlusuna)
const G = cerceve([-1240, 2561], 90); // batıdaki araba kapısı, +v batıya (anayola)
const KREM = '#d8c3a6', BANT = '#96705d', TAS = '#8d877c', DAM = '#a04a45', CERCEVE = '#e8eae9', DEMIR = '#c4c8ca';
const SUB = 2, KH = 3.2, SA = SUB + 4 * KH + 0.3;
const PL = [[-30, 8.6], [-14, 8.6], [-14, 16], [8, 16], [8, 6.1], [17, 6.1], [17, 8.6], [30, 8.6], [30, -8.6], [-30, -8.6]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[-1240, 2545], [-1205, 2544], [-1160, 2540], [-1134, 2538], [-1130, 2562], [-1139, 2578], [-1183, 2589], [-1190, 2578], [-1205, 2573], [-1240, 2573]];
const TEMIZ = [...KAMPUS.slice(0, 6), [-1161, 2575], [-1171, 2576], ...KAMPUS.slice(7)]; // güneydeki küçük kulübe kalır
const AVLU = [[-1240, 2547], [-1203, 2546], [-1135, 2541], [-1132, 2562], [-1140, 2576], [-1182, 2587], [-1189, 2577], [-1205, 2571.5], [-1240, 2571.5]];
const YOL = [G(0, 27.5), G(0, -4)]; // bölünmüş anayolun yakın (doğu) kolundan
export const MEHMETAKIF_YER = [{ x: -1180, z: 2562, r: 68 }];
export const mehmetakifBos = (x, z) => icinde(x, z, KAMPUS);
export function mehmetakifVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosMehmetakif) return 0; const n = yerAc(sehir, 'mehmetakif', TABAN, { temiz: [TEMIZ] }); duvarAyikla(sehir, mehmetakifBos); duvarKes(sehir, mehmetakifBos, 3);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosMehmetakif = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(13, 15)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-2), SA + 2, KREM, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const kol = (F, s) => { parca(B, F, s - 0.75, s + 0.75, y(0.7), y(SA - 0.55), BANT, 0.022); for (let k = 0; k < 4; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.8), 1.2, 1.75, pen); if (!B.mobil) tekPencere(B, F, s, y(0.95), 1.2, 0.5, pen); };
  const KOL = [[2.5, 6, 9.5, 13], [3.7], [14.5, 19], [2, 4.8, 7.6], [], [], [2.5, 5.8, 9.1], [4, 8.6, 13.2], [3, 8, 13, 18, 23, 28, 33, 38, 43, 48, 53, 57], [4, 8.6, 13.2]];
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-2), y(0.7), TAS, 0.05, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.2), y(SA), '#cbb89c', 0.06);
    for (const s of KOL[i]) kol(F, s);
  });
  for (const i of [2, 3]) { const F = L[i]; for (const s of [0.18, F.L - 0.18]) parca(B, F, s - 0.18, s + 0.18, y(0.7), y(SA - 0.2), BANT, 0.035); } // köşe taşları
  kirma(B, W, [-30, -8.6, 30, 8.6], y(SA), 0.7, 3.2, DAM, '#7a3835', '#cdbfa8');
  kirma(B, W, [-14, 1, 8, 16], y(SA + 0.04), 0.7, 3, DAM, '#7a3835', '#cdbfa8');

  // ---- iç köşedeki giriş: sahanlık, geniş merdiven, saçak ----
  const R = L[4];
  camKapi(B, R, 2, 7, y(SUB), y(SUB + 2.9), { cerceve: '#24282b', kanat: 0.85 });
  for (let k = 1; k < 4; k++) if (k === 1) for (const s of [3, 6]) tekPencere(B, R, s, y(SUB + k * KH + 1.4), 0.9, 1.1, pen);
  const [a, c, b, d] = [8.05, 6.1, 16.95, 8.8];
  for (const F of [yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(13, 13)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.32, h: 0.165, renk: ['#8e8b84', '#86837c'], alin: '#706e68' });
  { const p = q(b - 0.05, d, SUB), r = [W(b - 0.05, 12.6)[0], dip, W(b - 0.05, 12.6)[1]]; korkuluk(B, [p, r], { h: 0.95, renk: DEMIR, adim: 0.8, engel: false }); B.engel.push([...W(b, d), ...W(b, 12.6), 0.07]); }
  { const [x0, x1, v0, v1] = [8, 17, 6.1, 9.6];
    cokgen(B, [q(x0, v0, 6), q(x1, v0, 6), q(x1, v1, 6), q(x0, v1, 6)], '#b7a58c', [0, -1, 0]); cokgen(B, [q(x0, v0, 6.95), q(x1, v0, 6.95), q(x1, v1, 6.95), q(x0, v1, 6.95)], '#9a8f80', UST);
    for (const [p, r] of [[[x0, v1], [x1, v1]], [[x1, v1], [x1, v0]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(6), y(6.85), '#dcc9a6', 0); parca(B, F, -0.05, F.L + 0.05, y(6.85), y(7.02), '#7c3a3a', 0.06); }
    LEV = { F: yuz(W(x0, v1), W(x1, v1)), y: [y(6.1), y(6.75)] }; }

  // ---- soldaki taş teras, merdiveni, kapısı ve korkuluğu ----
  const T = [0, 16, 7.9, 18.4];
  for (const F of [yuz(W(T[0], T[3]), W(T[2], T[3])), yuz(W(T[2], T[3]), W(T[2], T[1]))]) { parca(B, F, 0, F.L, y(-1.5), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(T[0], T[1], SUB), q(T[2], T[1], SUB), q(T[2], T[3], SUB), q(T[0], T[3], SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [T[0] - 0.05, T[1], T[2], T[3]], y(SUB));
  const S = cerceve(W(0, 16), ACI + 90), dip2 = B.Y(...W(-4, 17)); // S'nin v'si batıya iner
  merdiven(B, S, { u0: 0, u1: 2.4, v0: 0, ust: y(SUB), alt: dip2, bas: 0.34, h: 0.17, renk: ['#8e8b84', '#86837c'], alin: TAS });
  korkuluk(B, [[W(-3.9, 18.35)[0], dip2, W(-3.9, 18.35)[1]], q(0, 18.35, SUB), q(7.85, 18.35, SUB), q(7.85, 16.1, SUB)], { h: 0.95, renk: DEMIR, adim: 0.9, engel: false });
  B.engel.push([...W(-3.9, 18.45), ...W(0, 18.45), 0.07]);
  { const F = L[2]; parca(B, F, 17.2, 18.4, y(SUB), y(SUB + 2.2), '#d9dbd8', 0.04); }
  bayrak(B, W(-1, 20.3), 8, 1.1, Math.atan2(W.U[1], W.U[0]));
  { const p = W(1.6, 20.3), g = B.Y(...p); B.boru([p[0], g - 0.5, p[1]], [p[0], g + 7.3, p[1]], 0.08, DEMIR, { r2: 0.05, uc: true, G: B.M }); B.engel.push([...p, p[0] + 0.01, p[1], 0.1]); }
}

function avlu(B) {
  const T = { duvar: '#a49c8c', ust: '#c2bbaa', dh: 1.2, kal: 0.3, h: 1.9, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.6, 0), ...KAMPUS.slice(1).reverse(), KAMPUS[0], G(-3.6, 0)], T);
  for (const s of [-3.6, 3.6]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.2, '#a49c8c', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.7, -0.32), G(6.3, -0.8)); kanat(B, G(-6.3, -0.8), G(-3.7, -0.32)); rampa(B, G, [-2.7, 2.7, -3.8, -6.75, -11]);
}

const tabela = (ad) => (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#2f7f9e'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); g.strokeStyle = '#b8343a'; g.lineWidth = 4; g.beginPath(); g.arc(52, h / 2, 34, 0, 7); g.stroke(); const r = '#15262e'; yazi(g, 'AĞRI / PATNOS', 105, 22, 18, r, { hiza: 'left' }); yazi(g, 'MEHMET AKİF ERSOY', 290, 57, 34, r, { en: w - 110 }); yazi(g, ad, 290, 95, 34, r, { en: w - 110 }); };
const levhalar = () => [
  { F: LEV.F, s: [0.6, 4.3], y: LEV.y, o: 0.05, px: [480, 125], isiksiz: true, ciz: tabela('İLKOKULU') },
  { F: LEV.F, s: [4.7, 8.4], y: LEV.y, o: 0.05, px: [480, 125], isiksiz: true, ciz: tabela('ORTAOKULU') },
];
export const mehmetakifKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_mehmetakif', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_mehmetakif', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const MEHMETAKIF_OLCU = { TABAN, YURU: [[G(0, -8), [-1205, 2570.5], [-1191, 2573], [-1184, 2579], W(-5, 22), W(13, 19), W(13, 12), W(13, 7.5)], [G(0, -8), [-1210, 2555]]] };
