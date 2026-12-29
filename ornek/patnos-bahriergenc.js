// Bahri Ergenç İlkokulu (Patnos): krem duvarlı, kahverengi düşey bölümlü, en üstte kemerli pencereli, ayaklı geniş sundurmalı dört katlı okul (kodla çizim).
//   BAHRIERGENC_YER | bahriergencVeri(sehir): dunyaKur'dan önce | bahriergencBos(x, z) | bahriergencKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun kuzeydoğu avlusundan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-patnos/bahriergenc.jpg); yer, taban, yuvarlak beton avlu uydudan (Esri 2025 ve Bing, ±3 m).
// TAHMİN: güneybatı ve iki yan yüz, yan sundurmalar, rampa biçimi, araba kapısının yeri ve batıdan gelen toprak okul yolu, avlu çiti, kulübe, bayrak direkleri.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-1175.2, 1449], W = cerceve(O, 210), UST = [0, 1, 0]; // u kuzeybatıya (fotoğrafta sağa), v kuzeydoğuya (avluya)
const G = cerceve([-1211.5, 1427.5], 117.3); // kuzeybatıdaki araba kapısı, +v dışarıya
const KREM = '#cdb999', KAHVE = '#8a6656', SACAK = '#d3c5a6', VISNE = '#6f2f2d', DAM = '#8c3a36', TAS = '#77746c', BETON = '#96948d';
const SUB = 1.6, KH = 3.45, SA = SUB + 4 * KH, EN = 21.75, BOY = 10.75, S = [-16, -12, -8, -4, 0, 4, 8, 12, 16];
const PL = [[-EN, BOY], [EN, BOY], [EN, -BOY], [-EN, -BOY]];
const TERAS = [-8, BOY, 8, 16], RU = 18;
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[-1219, 1442], [-1201, 1449.5], [-1160, 1473], [-1150, 1481], [-1139, 1484], [-1139, 1470], [-1141, 1436], [-1146, 1421], [-1155, 1409], [-1170, 1402], [-1188, 1403], [-1204, 1413]];
const YOL = [[-1252, 1475.6], [-1249, 1458], [-1243, 1439], [-1233, 1428], G(0, 10), G(0, -3)];
export const BAHRIERGENC_YER = [{ x: -1185, z: 1443, r: 70 }];
export const bahriergencBos = (x, z) => x > -1260 && x < -1130 && z > 1395 && z < 1490 && (icinde(x, z, KAMPUS) || YOL.some(([c, d], i) => { if (!i) return false; const [a, b] = YOL[i - 1], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) < 4.5; })); // okul yolunun üstündeki eski ağaç kalkar
export function bahriergencVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosBahriergenc) return 0; const n = yerAc(sehir, 'bahriergenc', TABAN, { sil: [W(0, -2)], temiz: [KAMPUS] }); duvarAyikla(sehir, bahriergencBos); duvarKes(sehir, bahriergencBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5, 'toprak', { kose: 3 }); sehir.patnosBahriergenc = true; return n;
}

function yapi(B) {
  const zt = B.Y(...W(0, 18)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' };
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1), y(SUB), KREM, 0.02); parca(B, F, -0.06, F.L + 0.06, y(-1), y(0.55), TAS, 0.06, TIP.TAS);
    const yan = i === 1 || i === 3, n = yan ? 4 : 9, pay = (F.L - n * 4) / 2, sn = Array.from({ length: n }, (_, j) => pay + 4 * j + 2);
    // düşey kahverengi bölümler ve üstlerindeki sivri kemer
    for (const s of sn) { pano(B, F, s - 1.15, s + 1.15, y(SUB), y(SUB + 3 * KH + 2.15), KAHVE, 0.015);
      cokgen(B, [[s - 1.15, SUB + 3 * KH + 2.15], [s + 1.15, SUB + 3 * KH + 2.15], [s + 0.95, SUB + 3 * KH + 2.75], [s + 0.55, SUB + 3 * KH + 3.1], [s, SUB + 3 * KH + 3.28], [s - 0.55, SUB + 3 * KH + 3.1], [s - 0.95, SUB + 3 * KH + 2.75]].map(([a, h]) => F.P(a, y(h), 0.018)), KAHVE, F.n); }
    izgara(B, F, { ...pen, kat: 3, kh: KH, n, P: 4, pay, w: 1.9, h: 1.8, alt: 0.85, atla: (s, k) => i === 0 && !k && Math.abs(s - EN) < 1 });
    const h0 = SUB + 3 * KH + 0.85; // en üst kat: kemerli pencereler
    for (const s of sn) tekPencere(B, F, s, y(h0), 1.9, 2, { ...pen, o: 0.05, N: [[s - 0.95, y(h0)], [s + 0.95, y(h0)], [s + 0.95, y(h0 + 1.2)], [s + 0.68, y(h0 + 1.75)], [s, y(h0 + 2.05)], [s - 0.68, y(h0 + 1.75)], [s - 0.95, y(h0 + 1.2)]] });
    // uçlardaki düşey çizgiler ve küçük kare pencereler
    for (const s of yan ? [0.35, F.L - 0.35] : [0.35, F.L - 0.35, EN - 6, EN + 6, pay - 0.2, F.L - pay + 0.2]) parca(B, F, s - 0.09, s + 0.09, y(SUB), y(SA), KAHVE, 0.03);
    if (i === 0) for (const s of [1.9, F.L - 1.9]) for (let k = 0; k < 4; k++) tekPencere(B, F, s, y(SUB + k * KH + 1.5), 0.8, 0.8, pen);
  });
  // bodrumun yatık pencereleri (solda)
  for (const u of [-16, -11]) tekPencere(B, L[0], u + EN, y(0.8), 2, 0.5, pen);

  // ---- sundurma: sahanlık, dört krem ayak, kalın düz saçak, siyah doğramalı kapı ----
  const [a, c, b, d] = TERAS;
  for (const K of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, K, 0, K.L, y(-1), y(SUB), TAS, 0, TIP.TAS); }
  B.engel.push([...W(a, c), ...W(a, d), 0.12], [...W(b, c + 2.4), ...W(b, d), 0.12]);
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], BETON, UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const u of [-6.8, -2.8, 2.8, 6.8]) { B.kutu(...W(u, d - 0.45), 0.25, 0.25, y(SUB), y(SUB + 3.2), SACAK, { U: W.U, ust: false }); B.engel.push([...W(u, d - 0.45), ...W(u + 0.01, d - 0.45), 0.28]); }
  { const u0 = -7.9, u1 = 7.9, v1 = d + 0.4, h0 = SUB + 3.2, h1 = SUB + 4.1;
    for (const K of [yuz(W(u0, c), W(u0, v1)), yuz(W(u0, v1), W(u1, v1)), yuz(W(u1, v1), W(u1, c))]) parca(B, K, 0, K.L, y(h0), y(h1), SACAK, 0);
    cokgen(B, [q(u0, c, h1), q(u1, c, h1), q(u1, v1, h1), q(u0, v1, h1)], '#b4a98e', UST); cokgen(B, [q(u0, c, h0), q(u1, c, h0), q(u1, v1, h0), q(u0, v1, h0)], '#c9c3b2', [0, -1, 0]); }
  camKapi(B, L[0], EN - 2.6, EN + 2.6, y(SUB), y(SUB + 2.85), { cerceve: '#1f2124', kanat: 0.85, o: 0.06 });
  // üç tırabzanlı geniş merdiven
  const dip = Math.min(...[-7, 0, 5.6, 7].map((u) => B.Y(...W(u, 19.3)))), m = merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: [BETON, '#8b8982'], alin: '#76746e' });
  for (const u of [a + 0.15, -2.6, 2.6, b - 0.15]) korkuluk(B, [q(u, d, SUB), [W(u, m.uc)[0], dip + 0.17, W(u, m.uc)[1]]], { h: 0.95, renk: '#b9bdc0', adim: ince ? 1.1 : 3, bar: ince ? [0.55, 1] : [1], engel: Math.abs(u) > 5 });
  // sağdaki taş kaideli rampa
  { const v0 = c, v1 = c + 2.2, r0 = B.Y(...W(RU, v0 + 1)), kot = (u) => y(SUB) + (r0 - y(SUB)) * Math.max(0, Math.min(1, (u - b) / (RU - b))), p = (u, v, e) => { const w = W(u, v); return [w[0], e, w[1]]; };
    B.A.cok([p(b, v0, kot(b)), p(RU, v0, kot(RU) + 0.01), p(RU, v1, kot(RU) + 0.01), p(b, v1, kot(b))], BETON, UST); yuruAlan(B, W, [b - 0.01, v0 - 0.05, RU + 0.1, v1], (u) => kot(u));
    B.A.cok([p(b, v1, r0 - 0.3), p(RU, v1, r0 - 0.3), p(RU, v1, kot(RU) + 0.01), p(b, v1, kot(b))], TAS, [W.V[0], 0, W.V[1]]);
    korkuluk(B, [p(b + 0.1, v1 - 0.05, kot(b + 0.1)), p(RU - 0.5, v1 - 0.05, kot(RU - 0.5))], { h: 0.95, renk: '#b9bdc0', adim: ince ? 1.3 : 3, bar: ince ? [0.55, 1] : [1] }); }
  // iki yandaki küçük kırmızı saçaklar
  for (const t of [-1, 1]) { const u0 = t < 0 ? -EN - 2.2 : EN, u1 = u0 + 2.2, h = SUB + 3; B.kutu(...W((u0 + u1) / 2, 4), 1.1, 2.2, y(h), y(h + 0.45), VISNE, { U: W.U, alt: true }); for (const v of [2, 6]) { const p = W(t * (EN + 1.9), v); B.kutu(...p, 0.14, 0.14, B.Y(...p) - 0.3, y(h), SACAK, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.18]); } }

  // ---- çatı ----
  kirma(B, W, [-EN, -BOY, EN, BOY], y(SA + 0.3), 0.9, 3.6, DAM, VISNE, '#d8ceb4');
  if (ince) kirma(B, W, [-6, -BOY, 6, BOY + 0.3], y(SA + 0.36), 0.9, 3.4, DAM, VISNE, '#d8ceb4');
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#8d867a', ust: '#b3ada0', dh: 0.6, kal: 0.26, h: 1.5, demir: '#4a4f52', adim: 3.2, ince: false };
  tel(B, [G(3.7, 0), ...KAMPUS, G(-3.7, 0)], T);
  for (const s of [-3.7, 3.7]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.1, KAHVE, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.8, -0.32), G(4.05, -3.1), { h: 1.6, demir: '#4a4f52' }); kanat(B, G(-4.05, -3.1), G(-3.8, -0.32), { h: 1.6, demir: '#4a4f52' }); rampa(B, G, [-2.6, 2.6, -2.8, -5.5, -10], 0.36, '#84796a');
  // rampanın önündeki iki direk, taş kaide ve doğudaki kulübe
  for (const u of [10.5, 13]) { const p = W(u, 16), g = B.Y(...p); if (u < 11) bayrak(B, p, 7, 0.7, 1.1); else B.boru([p[0], g - 0.2, p[1]], [p[0], g + 7, p[1]], 0.05, '#c3c7c9', { m: ince ? 6 : 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.14]); }
  { const p = W(15, 17), g = B.Y(...p); B.kutu(...p, 0.6, 0.6, g - 0.2, g + 1.1, '#8e9194', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.8]); }
  { const p = [-1144.2, 1442.8], g = B.Y(...p); B.kutu(...p, 1.4, 1.4, g - 0.3, g + 2.5, KREM, { U: W.U }); B.kutu(...p, 1.7, 1.7, g + 2.5, g + 2.8, DAM, { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 1.6]); }
}

export const bahriergencKur = (zemin, { mobil = false } = {}) => bolumKur('patnos_bahriergenc', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil);
export const BAHRIERGENC_OLCU = { TABAN, YURU: [[G(0, -8), W(24, 17), W(6, 20.5), W(5, 15)], [W(5, 14.4), W(0, 12)], [W(19.5, 11.8), W(9, 11.8), W(6, 12.6)]] };
