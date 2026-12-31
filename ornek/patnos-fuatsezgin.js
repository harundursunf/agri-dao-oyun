// Prof. Dr. Fuat Sezgin Anadolu Lisesi (Patnos): alt iki katı kahverengi, üstü krem, sarı uzun tabelalı ayaklı saçaklı, doğu ucu öne çıkan dört katlı okul (kodla çizim).
//   FUATSEZGIN_YER | fuatsezginVeri(sehir): dunyaKur'dan önce | fuatsezginBos(x, z) | fuatsezginKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun güney avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-patnos/fuatsezgin.jpg); yer, taban, bahçe çiti uydudan (Esri 2025 ve Bing, ±2 m).
// TAHMİN: batı, kuzey ve doğu yüzler (ön cephenin düzeniyle), rampanın ve merdivenin yeri, araba kapısı ve okul yolu, bahçe duvarı, bayrak direkleri.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, kirma, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-3652, -2012], W = cerceve(O, -20.6), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve(W(-61, -6), 69.4); // batıdaki araba kapısı, +v ana yola
const KREM = '#cdb995', KAHVE = '#94776a', AYAK = '#a5826b', VISNE = '#77302f', DAM = '#8c3a36', TAS = '#7f7b73', BETON = '#a5a299';
const SUB = 1.35, KH = 3.4, SA = SUB + 4 * KH, AYRIM = SUB + 2 * KH;
const PL = [[-32, 9], [20, 9], [20, 14.6], [34, 14.6], [34, -17.6], [26, -17.6], [26, -19.7], [14, -19.7], [14, -13.3], [-14, -13.3], [-14, -17], [-25.7, -17], [-25.7, -14.8], [-32, -14.8]];
const TERAS = [-14, 9, 13, 12.4], M0 = 2, M1 = 12, RU = -12.5; // merdiven u0..u1, rampanın alt ucu
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, [TERAS[0], TERAS[1], TERAS[2], 14]) };
const KAMPUS = [W(-61, -6), W(-61, -22), W(-14, -24), W(14, -27), W(34, -34), W(55, -34), W(56, 8), W(48, 20), W(-47, 21.5)];
const YOL = [W(-83.3, -6), G(0, -3)];
export const FUATSEZGIN_YER = [{ x: -3652, z: -2015, r: 75 }];
export const fuatsezginBos = (x, z) => x > -3725 && x < -3575 && z > -2085 && z < -1955 && icinde(x, z, KAMPUS);
export function fuatsezginVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosFuatsezgin) return 0; const n = yerAc(sehir, 'fuatsezgin', TABAN, { sil: [W(0, -2)], temiz: [KAMPUS] }); duvarAyikla(sehir, fuatsezginBos); duvarKes(sehir, fuatsezginBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 6, 'servis', { kose: 4 }); sehir.patnosFuatsezgin = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 16)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' };
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1), y(SUB), TAS, 0.04, TIP.TAS);
    pano(B, F, 0, F.L, y(SUB), y(AYRIM), KAHVE, 0.015); // duvarın boyası: pencereler kesilir
    parca(B, F, -0.04, F.L + 0.04, y(AYRIM - 0.05), y(AYRIM + 0.14), '#a58a72', 0.05);
    const n = Math.floor((F.L - 0.4) / 3.2), pay = (F.L - n * 3.2) / 2, iz = { ...pen, kat: 4, kh: KH, n, P: 3.2, pay, w: 1.7, h: 1.85, alt: 0.85 };
    // ön yüzde iki giriş kapısının yerinde zemin kat penceresi yok
    if (n > 0) { izgara(B, F, { ...iz, atla: (s, k) => i === 0 && !k && [27, 39].some((c) => Math.abs(s - c) < 2.2) }); }
  });
  // iki giriş kapısı
  const F = L[0];
  for (const c of [27, 39]) { camKapi(B, F, c - 1.25, c + 1.25, y(SUB), y(SUB + 2.75), { cerceve: '#2a2a2c', kanat: 0.62, o: 0.06 }); parca(B, F, c - 1.35, c + 1.35, y(SUB + 2.75), y(SUB + 2.9), '#c9c5bb', 0.08); }

  // ---- teras: taş kaide, sahanlık, ayaklar, vişne sac saçak ----
  const [a, c, b, d] = TERAS;
  for (const K of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c)), yuz(W(a, d), W(M0, d)), yuz(W(M1, d), W(b, d))]) parca(B, K, 0, K.L, y(-1), y(SUB), TAS, 0, TIP.TAS);
  for (const [p, r] of [[[a, c], [a, d]], [[b, c], [b, d]], [[M1, d], [b, d]]]) B.engel.push([...W(...p), ...W(...r), 0.12]);
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], BETON, UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const u of [-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.2]) { B.kutu(...W(u, d - 0.7), 0.27, 0.27, y(SUB), y(4.45), AYAK, { U: W.U, ust: false }); B.engel.push([...W(u, d - 0.7), ...W(u + 0.01, d - 0.7), 0.3]); }
  // saçak: alın, eğik sac ve alt yüz
  { const e = d + 0.15, K = yuz(W(a - 0.2, e), W(b + 0.2, e)); parca(B, K, 0, K.L, y(4.35), y(5.35), VISNE, 0, TIP.SAC); LEV = { F: K, y: [y(4.3), y(5.5)] };
    for (const [u0, u1] of [[a - 0.2, a - 0.2], [b + 0.2, b + 0.2]]) prizma(B, W, [[c, 4.35 + zt], [e, 4.35 + zt], [e, 5.35 + zt], [c, 5.85 + zt]], u0 - 0.02, u1 + 0.02, VISNE, { tip: TIP.SAC });
    cokgen(B, [q(a - 0.2, c, 5.85), q(b + 0.2, c, 5.85), q(b + 0.2, e, 5.35), q(a - 0.2, e, 5.35)], DAM, UST, TIP.SAC); cokgen(B, [q(a - 0.2, c, 4.35), q(b + 0.2, c, 4.35), q(b + 0.2, e, 4.35), q(a - 0.2, e, 4.35)], '#d9d4c9', [0, -1, 0]); }
  // geniş merdiven (sağda) ve rampa (solda)
  const dip = B.Y(...W((M0 + M1) / 2, 16)), m = merdiven(B, W, { u0: M0, u1: M1, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: [BETON, '#9b988f'], alin: '#85827a' });
  for (const u of [M0, (M0 + M1) / 2, M1]) korkuluk(B, [q(u, d, SUB), [W(u, m.uc)[0], dip + 0.17, W(u, m.uc)[1]]], { h: 0.9, renk: '#b9bdc0', adim: ince ? 1.1 : 3, bar: ince ? [0.55, 1] : [1], engel: u !== (M0 + M1) / 2 });
  { const v0 = d, v1 = d + 1.5, r0 = B.Y(...W(RU, v1 - 0.7)), kot = (u) => r0 + (y(SUB) - r0) * Math.max(0, Math.min(1, (u - RU) / (M0 - RU))), p = (u, v, e) => { const w = W(u, v); return [w[0], e, w[1]]; };
    B.A.cok([p(RU, v0, kot(RU) + 0.01), p(M0, v0, kot(M0)), p(M0, v1, kot(M0)), p(RU, v1, kot(RU) + 0.01)], BETON, UST); yuruAlan(B, W, [RU - 0.1, v0 - 0.05, M0 + 0.01, v1], (u) => kot(u));
    B.A.cok([p(RU, v1, r0 - 0.3), p(M0, v1, r0 - 0.3), p(M0, v1, kot(M0)), p(RU, v1, kot(RU) + 0.01)], TAS, [W.V[0], 0, W.V[1]]);
    korkuluk(B, [p(RU + 0.6, v1 - 0.05, kot(RU + 0.6)), p(M0 - 0.1, v1 - 0.05, kot(M0))], { h: 0.95, renk: '#b9bdc0', adim: ince ? 1.3 : 3, bar: ince ? [0.55, 1] : [1] }); }
  korkuluk(B, [q(M1 + 0.1, d - 0.08, SUB), q(b - 0.08, d - 0.08, SUB), q(b - 0.08, c + 0.1, SUB)], { h: 0.95, renk: '#b9bdc0', adim: ince ? 1.1 : 3, bar: ince ? [0.55, 1] : [1] });

  // ---- çatı ----
  [[-32, -14.8, 20, 9], [-25.7, -17, -14, 9], [14, -19.7, 26, -6], [20, -17.6, 34, 14.6]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.6, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.6) * 0.3, DAM, VISNE));
  B.kutu(...W(23, -6), 1, 1, y(SA), y(SA + 5.6), KREM, { U: W.U, ustRenk: VISNE });
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#8d867a', ust: '#b3ada0', dh: 0.8, kal: 0.26, h: 1.7, demir: '#4a4f52', adim: 3.2, ince: false };
  tel(B, [G(-3.7, 0), ...KAMPUS.slice(1), G(3.7, 0)], T);
  for (const s of [-3.7, 3.7]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.2, KAHVE, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.8, -0.32), G(4.05, -3.1), { h: 1.7, demir: '#4a4f52' }); kanat(B, G(-4.05, -3.1), G(-3.8, -0.32), { h: 1.7, demir: '#4a4f52' }); rampa(B, G, [-3, 3, -2.8, -6, -10]);
  // sağ bloğun önündeki iki direk
  for (const u of [17.2, 18.4]) { const p = W(u, 16), g = B.Y(...p); B.boru([p[0], g - 0.2, p[1]], [p[0], g + 8, p[1]], 0.06, '#c3c7c9', { m: ince ? 6 : 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); }
}

const levhalar = () => [
  { F: LEV.F, s: [2.6, 25.8], y: LEV.y, o: 0.06, px: [1024, 56], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d9a514', 0, 0, w, h); g.strokeStyle = '#8c2f28'; g.lineWidth = 3; for (const x of [34, w - 34]) { g.beginPath(); g.arc(x, h / 2, 21, 0, 7); g.stroke(); } yazi(g, 'PROF.DR.FUAT SEZGİN ANADOLU LİSESİ', w / 2, h / 2 + 2, 42, '#3a3426', { en: w - 150 }); } },
];
export const fuatsezginKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_fuatsezgin', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_fuatsezgin', O, zemin, levhalar(), { mobil, boy: 128 }); };
export const FUATSEZGIN_OLCU = { TABAN, YURU: [[G(0, -8), W(-40, 8), W(-20, 18), W(7, 18), W(7, 10.6)], [W(7, 10.6), W(-7, 10.6)], [W(-16, 13.2), W(1, 13.2), W(2, 10.6)]] };
