// Ziraat Bankası Ortaokulu (Patnos, Yeni Mah.): beyaz duvarlı, koyu gri düşey bölümlü üç katlı okul; doğu avluya dört taş kaideli ayak üstünde geniş giriş saçağı (kodla çizim).
//   ZIRAAT_YER | ziraatVeri(sehir): dunyaKur'dan önce | ziraatBos(x, z) | ziraatKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş giriş fotoğrafı (iletisim/kurumlar/foto-patnos/ziraat.jpg); yer ve taban uydudan (Esri 2025; Bing'de bina yok) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: kat sayısı (3), batı, kuzey ve güney yüzler, bölüm aralıkları, arkada kalan merdiven ölçüleri, bahçe duvarı, araba kapısının yeri ve bulvardan gelen toprak yol.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-273.5, -631.5], ACI = 272, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeye (fotoğrafta sağa), v doğuya (avluya)
const G = cerceve(W(36, 19), 182); // kuzey duvarındaki araba kapısı, +v kuzeye (bulvara)
const BEYAZ = '#d8d4c9', KOYU = '#4b4d54', DAM = '#8a3f38', ALIN = '#cfc9bb', TAS = '#857968', KREM = '#d5ccba', CERCEVE = '#8b9097';
const SUB = 1.5, KH = 3.3, SA = SUB + 3 * KH + 0.2; // zemin döşemesi, kat, saçak altı
const PL = [[-29, 9.5], [29, 9.5], [29, -9.5], [-29, -9.5]]; // yüz sırası: 0 doğu (avlu), 1 kuzey ucu, 2 batı, 3 güney ucu
const TERAS = [-9.9, 9.5, 9.9, 12.7];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-36, -12), W(36, -12), W(36, 25.6), W(-36, 25.6)];
const AVLU = [W(-35.6, 9.3), W(35.6, 9.3), W(35.6, 25.2), W(-35.6, 25.2)];
const YOL = [G(0, 22.6), G(0, -3)];
const AGAC = [[-31, -2, 0, 9], [-32, 10, 1, 5], [-31, 22, 0, 8], [33, -4, 1, 5.5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const ZIRAAT_YER = [{ x: -266, z: -634, r: 42 }];
export const ziraatBos = (x, z) => icinde(x, z, KAMPUS);
export function ziraatVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosZiraat) return 0; const n = yerAc(sehir, 'ziraat', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, ziraatBos); duvarKes(sehir, ziraatBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosZiraat = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 18)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, BEYAZ, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  // koyu gri düşey bölüm: iki kat boyu panel, içinde kat başına bir geniş pencere; üst katta küçük pencere
  const bolum = (F, s) => { parca(B, F, s - 1.25, s + 1.25, y(SUB - 0.05), y(SUB + 2 * KH - 0.1), KOYU, 0.022); for (let k = 0; k < 2; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.65), 1.9, 2.1, pen); };
  const ust = (F, s) => tekPencere(B, F, s, y(SUB + 2 * KH + 1.5), 1.6, 0.95, { stil: 1, cerceve: CERCEVE, sove: '#e8eae9' });
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB - 0.05), TAS, 0.05, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.18), y(SA), ALIN, 0.06);
    // yüz boyunca yerler (s): uzun yüzlerde u = s - 29 (doğu) ya da 29 - s (batı)
    const S = i % 2 === 0 ? [3, 8, 13, 17.2, 40.8, 45, 50, 55] : [4.5, 14.5];
    for (const s of S) { bolum(F, s); ust(F, s); }
    if (i === 2) for (const s of [22.5, 29, 35.5]) { bolum(F, s); ust(F, s); }
    if (i % 2) ust(F, 9.5);
  });
  kirma(B, W, [-29, -9.5, 29, 9.5], y(SA + 0.05), 0.8, 2.9, DAM, '#6b332e', '#c9c3b6');

  // ---- saçağın arkası: kapı ve pencereler ----
  const ON = L[0];
  camKapi(B, ON, 29 - 3.4, 29 + 1.6, y(SUB), y(SUB + 2.85), { cerceve: '#33383d', kanat: 1.25 });
  for (const s of [22.5, 34.5]) tekPencere(B, ON, s, y(SUB + 1.1), 2.2, 1.35, { stil: 1, cerceve: '#33383d', sove: '#e8eae9' });
  for (const s of [20.5, 24.5, 29, 33.5, 37.5]) ust(ON, s);

  // ---- sahanlık ve geniş merdiven ----
  const [a, c, b, d] = TERAS;
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(0, 16)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.36, h: 0.165, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
  // merdiven korkulukları
  for (const u of [-6.3, -0.4, 4]) { const p0 = q(u, d, SUB + 0.95), p1 = W(u, d + 3), p1y = [p1[0], dip + 0.95, p1[1]]; B.boru(p0, p1y, 0.035, '#d5d8da', { m: 4 }); B.boru(q(u, d, SUB), p0, 0.03, '#d5d8da', { m: 4 }); B.boru([p1[0], dip, p1[1]], p1y, 0.03, '#d5d8da', { m: 4 }); B.engel.push([...W(u, d), ...p1, 0.06]); }
  // dört ayak: taş kaide, üstünde koyu gri gövde
  for (const u of [-9.4, -3.3, 3.2, 9.4]) { const p = W(u, 15.6), g = B.Y(...p); B.kutu(...p, 0.45, 0.45, g - 0.5, y(1.55), TAS, { U: W.U, tip: TIP.TAS }); B.kutu(...p, 0.33, 0.33, y(1.55), y(4.75), KOYU, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.48]); }
  // saçak: koyu kirişler, üstünde krem korkuluk duvarlı döşeme
  const [x0, x1, v1] = [-10.6, 10.6, 16.5];
  for (const u of [-9.4, -3.3, 3.2, 9.4]) B.kutu(...W(u, 12.8), 0.22, 3.3, y(4.55), y(4.85), KOYU, { U: W.U, alt: true });
  for (const [p, r] of [[[x0, v1], [x1, v1]], [[x1, v1], [x1, 9.5]], [[x0, 9.5], [x0, v1]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(4.75), y(5.05), KOYU, 0); parca(B, F, -0.06, F.L + 0.06, y(5.05), y(6.6), KREM, 0.08); }
  cokgen(B, [q(x0, 9.5, 4.85), q(x1, 9.5, 4.85), q(x1, v1, 4.85), q(x0, v1, 4.85)], '#cfc8ba', [0, -1, 0]); cokgen(B, [q(x0, 9.5, 5.9), q(x1, 9.5, 5.9), q(x1, v1, 5.9), q(x0, v1, 5.9)], '#8d8a83', UST);
  LEV = { F: yuz(W(x0, v1), W(x1, v1)), y: [y(5.0), y(6.55)] };

  // ---- sağda (kuzeyde) taş istinat duvarı ve rampanın korkuluğu ----
  { const F = yuz(W(9.9, 11.6), W(21, 11.6)); parca(B, F, 0, F.L, y(-1), y(1.2), TAS, 0, TIP.TAS); cokgen(B, [q(9.9, 9.5, 1.2), q(21, 9.5, 1.2), q(21, 11.6, 1.2), q(9.9, 11.6, 1.2)], '#b4b0a6', UST);
    const K = yuz(W(21, 11.6), W(21, 9.5)); parca(B, K, 0, K.L, y(-1), y(1.2), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15], [...K.a, ...K.b, 0.15]);
    korkuluk(B, [q(10, 11.5, 1.2), q(20.9, 11.5, 1.2)], { h: 0.9, renk: '#c4c8ca', adim: ince ? 1.4 : 5, engel: false }); }
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 1.0, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), W(36, -12), W(-36, -12), W(-36, 25.6), W(36, 25.6), G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
}

const levhalar = () => [
  { F: LEV.F, s: [3.8, 13.2], y: [LEV.y[0] + 0.05, LEV.y[1] - 0.05], o: 0.13, px: [896, 160], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#2d4f94'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); g.lineWidth = 6; g.beginPath(); g.arc(84, h / 2, 54, 0, 7); g.stroke(); g.beginPath(); g.arc(84, h / 2, 38, 0, 7); g.stroke(); const r = '#1b2f63'; yazi(g, 'T.C. PATNOS', 170, 30, 26, r, { hiza: 'left' }); yazi(g, 'ZİRAAT BANKASI', 500, 70, 68, r, { en: w - 210 }); yazi(g, 'ORTAOKULU', 500, 126, 62, r, { en: w - 210 }); } },
];
export const ziraatKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_ziraat', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_ziraat', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const ZIRAAT_OLCU = { TABAN, YURU: [[W(2, 21), W(1.8, 15), W(1.8, 11), W(-0.8, 10.2)], [W(2, 21), W(-25, 18)], [W(2, 21), W(25, 18)]] };
