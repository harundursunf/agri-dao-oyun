// Selahaddin Eyyubi Fen Lisesi (Patnos): açık taş rengi, taş kaideli, sütunlu gri girişli ve geniş merdivenli dört katlı okul (kodla çizim).
//   FENLISESI_YER | fenlisesiVeri(sehir): dunyaKur'dan önce | fenlisesiBos(x, z) | fenlisesiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun doğu avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-patnos/fenlisesi.jpg); yer, taban ve kanatlar uydudan (Esri 2025 ve Bing, ±3 m).
// TAHMİN: kat sayısı (fotoğrafta üstü kesik; uydu gölgesiyle 4 kat + yüksek kaide), batı, kuzey ve güney yüzler, kanat uçları, bahçe duvarı ve araba kapısının yeri, bayrak direğinin boyu.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, patnosMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [1786, -440], W = cerceve(O, 285.8), UST = [0, 1, 0]; // u kuzeye (fotoğrafta sağa), v doğuya (avluya)
const G = cerceve([1806.5, -405], 18.7); // güneydeki araba kapısı, +v caddeye
const BEJ = '#bcab99', GRI = '#8b8e90', SUTUN = '#8f9294', TAS = '#857d6f', DAM = '#8c3f37', ALIN = '#6d5f55', BETON = '#8d8e8b';
const SUB = 2.1, KH = 3.4, SA = SUB + 4 * KH;
const PL = [[-29, 8], [-24, 8], [-24, 13], [-16, 13], [-16, 9], [-11, 9], [-11, 12.5], [11, 12.5], [11, 9], [16, 9], [16, 17], [28, 17], [28, -5], [24, -5], [24, -17], [8.5, -17], [8.5, -14], [-14, -14], [-14, -16], [-27.6, -16]];
const TERAS = [-9.8, 12.5, 9.8, 15.8], MU = 5.2;
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[1763.6, -413.2], [1800, -402.4], [1806.5, -405], [1814, -407.6], [1845, -429], [1846, -451], [1826, -457], [1800, -470], [1772, -473], [1761.4, -420], [1757.5, -442]];
const YOL = [[1798.1, -380.2], G(0, -3)];
const AGAC = [];
export const FENLISESI_YER = [{ x: 1795, z: -436, r: 62 }];
export const fenlisesiBos = (x, z) => x > 1740 && x < 1865 && z > -490 && z < -390 && icinde(x, z, KAMPUS);
export function fenlisesiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosFenlisesi) return 0; const n = yerAc(sehir, 'fenlisesi', TABAN, { sil: [[1802, -440]], temiz: [KAMPUS] }); duvarAyikla(sehir, fenlisesiBos); duvarKes(sehir, fenlisesiBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 6, 'servis', { kose: 3 }); sehir.patnosFenlisesi = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 22)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, BEJ, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' };
  L.forEach((F, i) => {
    // taş kaide
    parca(B, F, -0.04, F.L + 0.04, y(-1), y(SUB), TAS, 0.04, TIP.TAS); parca(B, F, -0.06, F.L + 0.06, y(SUB - 0.06), y(SUB + 0.56), BEJ, 0.06);
    const genis = i === 6 || F.L >= 15, P = genis ? 3.1 : 1.8, n = Math.floor((F.L - 0.3) / P), pay = (F.L - n * P) / 2;
    // ön orta yüz: zemin katta sundurmanın altında yalnız uçlardaki pencereler
    if (n > 0) izgara(B, F, { ...pen, kat: 4, kh: KH, n, P, pay, w: genis ? 1.8 : 0.8, h: 1.7, alt: 0.9, atla: (s, k) => i === 6 && !k && Math.abs(s - 11) < 7.4 });
    // kaidedeki küçük pencereler
    for (let j = 0; j < n; j += genis ? 1 : 2) { if (i === 6) break; tekPencere(B, F, pay + P * (j + 0.5), y(0.75), 0.8, 0.6, pen); }
    // katlar arasındaki ince açık çizgiler
    if (ince) for (let k = 1; k < 4; k++) parca(B, F, 0, F.L, y(SUB + k * KH - 0.03), y(SUB + k * KH + 0.05), '#cfc6b8', 0.025);
  });

  // ---- zemin kat girişi: gri duvar, üç kapı ----
  const F = L[6];
  parca(B, F, 3.3, 18.7, y(SUB), y(SUB + 3.25), GRI, 0.02);
  for (const u of [-4.3, 0, 4.3]) { const s = u + 11; camKapi(B, F, s - 1.3, s + 1.3, y(SUB), y(SUB + 2.85), { cerceve: '#44484d', kanat: 0.65, o: 0.06 }); parca(B, F, s - 1.3, s + 1.3, y(SUB), y(SUB + 0.75), '#c4c6c4', 0.08, TIP.PVC); if (ince) parca(B, F, s - 1.3, s + 1.3, y(SUB + 2.1), y(SUB + 2.18), '#44484d', 0.09, TIP.PVC); }

  // ---- sundurma: taş kaide, sahanlık, altı gri sütun, üstü ----
  const [a, c, b, d] = TERAS;
  for (const K of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c)), yuz(W(a, d), W(-MU, d)), yuz(W(MU, d), W(b, d))]) { parca(B, K, 0, K.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...K.a, ...K.b, 0.12]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a7a8a4', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const u of [-9.3, -5.6, -1.9, 1.9, 5.6, 9.3]) { const p = W(u, d - 0.4); B.boru([p[0], y(SUB), p[1]], [p[0], y(5.45), p[1]], 0.27, SUTUN, { m: ince ? 10 : 6 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); }
  { const K = yuz(W(a - 0.15, d), W(b + 0.15, d)); parca(B, K, 0, K.L, y(5.35), y(6.85), '#77797b', 0); LEV = { F: K, y: [y(5.38), y(6.82)] }; }
  for (const K of [yuz(W(a - 0.15, c), W(a - 0.15, d)), yuz(W(b + 0.15, d), W(b + 0.15, c))]) parca(B, K, 0, K.L, y(5.35), y(6.85), '#77797b', 0);
  cokgen(B, [q(a - 0.15, c, 5.35), q(b + 0.15, c, 5.35), q(b + 0.15, d, 5.35), q(a - 0.15, d, 5.35)], '#b9bab5', [0, -1, 0]); cokgen(B, [q(a - 0.15, c, 6.85), q(b + 0.15, c, 6.85), q(b + 0.15, d, 6.85), q(a - 0.15, d, 6.85)], '#6f716f', UST);
  for (const t of [-1, 1]) korkuluk(B, [q(t * 9.7, c + 0.1, SUB), q(t * 9.7, d - 0.08, SUB), q(t * (MU + 0.5), d - 0.08, SUB)], { h: 1, renk: '#6d7275', adim: ince ? 1.1 : 3, bar: ince ? [0.55, 1] : [1], engel: true });
  // geniş gri merdiven, iki yanında eğik beton duvarlar ve demir tırabzan
  const dip = B.Y(...W(0, 21)), m = merdiven(B, W, { u0: -MU, u1: MU, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: [BETON, '#848583'], alin: '#6f706e' }), son = m.uc + 0.35;
  for (const t of [-1, 1]) { const u0 = t < 0 ? -MU - 0.5 : MU, u1 = u0 + 0.5; prizma(B, W, [[d - 0.02, dip - 0.6], [son + 0.2, dip - 0.6], [son + 0.2, dip + 0.55], [d - 0.02, y(SUB + 0.45)]], u0, u1, '#9b9d9c', { ust: '#b3b4b0' }); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, son + 0.2), 0.25]);
    if (ince) korkuluk(B, [q((u0 + u1) / 2, d, SUB + 0.45), [W((u0 + u1) / 2, son)[0], dip + 0.55, W((u0 + u1) / 2, son)[1]]], { h: 0.55, renk: '#3a3f42', adim: 1, bar: [1], engel: false }); }

  // ---- çatı ----
  [[-28.3, -16, -16, 8], [-24, -16, -16, 13], [-16, -14, 16, 9], [-11, -8, 11, 12.5], [16, -17, 24, 17], [23, -5, 28, 17]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.5, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.5) * 0.32, DAM, ALIN));
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#8d867a', ust: '#b3ada0', dh: 0.8, kal: 0.26, h: 1.7, demir: '#4a4f52', adim: 3.2, ince: false };
  const ES = [...KAMPUS.slice(3), ...KAMPUS.slice(0, 2)];
  tel(B, [G(3.35, 0), ...ES, G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.2, TAS, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.45, -0.32), G(3.7, -3.1), { h: 1.7, demir: '#4a4f52' }); kanat(B, G(-3.7, -3.1), G(-3.45, -0.32), { h: 1.7, demir: '#4a4f52' }); rampa(B, G, [-3, 3, -2.8, -6, -10]);
  // bayrak direği (merdivenin sağında) ve küçük ladinler
  { const p = W(9.4, 19), g = B.Y(...p); B.kutu(...p, 0.4, 0.4, g - 0.2, g + 0.4, '#9a9b97', { U: W.U }); bayrak(B, p, 9, 0.9, 1.5); B.engel.push([...p, p[0] + 0.01, p[1], 0.55]); }
  ladin(B, W(10.4, 17.4), 2.6); if (ince) ladin(B, W(12.2, 16), 1.9);
}

const levhalar = () => [
  { F: LEV.F, s: [0.15, LEV.F.L - 0.15], y: LEV.y, o: 0.05, px: [1024, 76], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#c24a24', 0, 0, w, h); dolgu(g, '#eceeec', 10, 8, w - 20, h - 16); g.strokeStyle = '#8c2f28'; g.lineWidth = 3; for (const x of [44, w - 44]) { g.beginPath(); g.arc(x, h / 2, 25, 0, 7); g.stroke(); } const r = '#17191c'; yazi(g, 'AĞRI / PATNOS', 210, 17, 18, r, { en: 220 }); yazi(g, 'SELAHADDİN EYYUBİ FEN LİSESİ', w / 2, 47, 44, r, { en: w - 200 }); } },
];
export const fenlisesiKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_fenlisesi', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_fenlisesi', O, zemin, levhalar(), { mobil, boy: 128 }); };
export const FENLISESI_OLCU = { TABAN, YURU: [[G(0, -8), W(0, 26), W(0, 14)], [W(0, 14), W(-7, 14)], [W(0, 14), W(7, 14)]] };
