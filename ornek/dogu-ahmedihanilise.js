// Ahmedi Hani Anadolu Lisesi (Doğubayazıt, Hasankeyf): kahverengi merdiven kuleli, açık pembe cepheli ana bina ve kuzeyindeki öğrenci pansiyonu (kodla çizim).
//   AHMEDIHANILISE_YER | ahmedihaniliseVeri(sehir): dunyaKur'dan önce | ahmedihaniliseBos(x, z) | ahmedihaniliseKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iletisim/kurumlar/foto-dogubayazit/ahmedihanilise.jpg (doğu avludan batıya) ve ahmedihanilise-pansiyon.jpg (avludan kuzeye);
// yer, taban, saha ve duvar uydudan (Bing ve Esri, ±2 m).
// TAHMİN: arka ve uç yüzler (ön cephenin düzeniyle), bahçe duvarının yeri, doğu kapısı ve ona giden toprak yol (uydudaki yol oyunda yoktu),
// kamelyalar, ağaçlar, rampalar (yalnız korkuluğu), sağ pansiyon tabelasının okunamayan ilk sözcüğü (yazılmadı).
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const UST = [0, 1, 0];
const O = [-2022, -4998], W = cerceve(O, 276); // ana bina: u kuzeye (fotoğrafta sağa), v doğuya (avluya)
const O2 = [-1971.7, -5023.1], P = cerceve(O2, 13); // pansiyon: u doğuya, v güneye (avluya)
const G = cerceve([-1942.5, -5000], 278); // doğu duvarındaki araba kapısı, +v dışarıya
const PEMBE = '#bca595', KULE = '#5f4941', KUSAK = '#7f645a', DAM = '#873c38', ALIN = '#533330', TAS = '#77726a', KOYU = '#1f2226', AK = '#d6d2c8';
const SUB = 2.2, SUB2 = 1.5, KH = 3.3, SA = SUB + 4 * KH, SA2 = SUB2 + 4 * KH;

const PL = [[-28, 17], [-16, 17], [-16, 8], [-9.5, 8], [-9.5, 11], [9.5, 11], [9.5, 8], [16, 8], [16, 17], [28, 17], [28, -17], [16, -17], [16, -13], [-16, -13], [-16, -17], [-28, -17]];
const PL2 = [[-22.7, 0], [-13, 0], [-13, -1.5], [13, -1.5], [13, 0], [22.7, 0], [22.7, -29], [13, -29], [13, -16.5], [-13, -16.5], [-13, -29], [-22.7, -29]];
const TERAS = { teras: [-7.9, 11, 7.9, 13.6], teras2: [7.9, 8, 16, 13.6] }, TERAS2 = { teras3: [13.2, 0, 17, 3], teras4: [-17, 0, -13.2, 3] };
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), yurt: PL2.map(([u, v]) => P(u, v)), ek: dunya(P, [-13, -1.5, 13, 2.8]) };
for (const [ad, r] of Object.entries(TERAS)) TABAN[ad] = dunya(W, r);
for (const [ad, r] of Object.entries(TERAS2)) TABAN[ad] = dunya(P, r);
const KAMPUS = [[-2040, -4966.5], [-2040.5, -5030], [-2035.5, -5070.5], [-2000, -5066], [-1935.5, -5057], [-1942.5, -5000], [-1949, -4959], [-1983, -4960.5], [-2013, -4963]];
const TEMIZ = [[-2002, -5031], [-1996, -5062], [-1938, -5055], [-1945, -5000], [-1950, -4961], [-2002, -4962]];
const AVLU = [[-2006, -5023], [-1993, -5028], [-1950, -5018], [-1943.5, -5008], [-1946, -4984], [-2000, -4983], [-2008, -4990]];
const SAHA = [-1996, -4982.5, -1966, -4964.5]; // x0, z0, x1, z1
const YOL = [[-1930, -4950.7], [-1932, -4975], [-1933, -4992], G(0, 8), G(0, -3)];
const KAMELYA = [P(-5.5, 6.8), P(5.5, 6.8), [-1954, -4975], [-1958.5, -4967]];
const AGAC = [[-1961, -4964, 2, 4.2], [-1949, -4968, 1, 4.6], [-1950, -4983, 2, 3.8], [-1996, -5058, 1, 5], [-1966, -5061, 0, 7]];
export const AHMEDIHANILISE_YER = [{ x: -1990, z: -5012, r: 75 }];
export const ahmedihaniliseBos = (x, z) => x > -2050 && x < -1930 && z > -5080 && z < -4955 && icinde(x, z, KAMPUS);
export function ahmedihaniliseVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguAhmedihanilise) return 0;
  const n = yerAc(sehir, 'ahmedihanilise', TABAN, { sil: [O, [-1970, -5038], [-1971.5, -4973.5], [-1960.7, -4986]], temiz: [TEMIZ] });
  duvarAyikla(sehir, ahmedihaniliseBos); duvarKes(sehir, ahmedihaniliseBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  sehir.mahalleAgac = [...(sehir.mahalleAgac ?? []).filter((a) => !ahmedihaniliseBos(a[0], a[1])), ...AGAC];
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.doguAhmedihanilise = true; return n;
}

let LEV = [];
const nokta = (B, W, y) => (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
const duz = (B, q, [a, c, b, d], h, renk, dis = UST, tip = TIP.SIVA) => cokgen(B, [q(a, c, h), q(b, c, h), q(b, d, h), q(a, d, h)], renk, dis, tip);
const PEN = { stil: 1, sove: '#e8e6e0' }, IZ = { ...PEN, kh: KH, P: 2.65, w: 1.4, h: 1.7, alt: 0.9 };

function anaBina(B) {
  const zt = B.Y(...W(0, 21)), y = (h) => zt + h, ince = !B.mobil, q = nokta(B, W, y), pen = { ...PEN, sadeCam: !ince }, dar = { ...PEN, sadeCam: true };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, PEMBE, { borusuz: true });
  L.forEach((F, i) => {
    const kule = i === 2 || i === 6;
    parca(B, F, 0, F.L, y(-1), y(SUB), kule ? KULE : PEMBE, 0.015); if (i !== 4) parca(B, F, -0.04, F.L + 0.04, y(-1), y(kule ? 0.9 : 1.3), TAS, 0.035, TIP.TAS);
    if (kule) { // merdiven kulesi: dar pencereler yarım kat kayık
      pano(B, F, 0, F.L, y(SUB), y(SA), KULE, 0.014);
      for (let k = 0; k < 5; k++) for (const s of ince ? [1.4, 3.25, 5.1] : [1.9, 4.6]) tekPencere(B, F, s, y(SUB + k * KH - 0.75), 0.7, 1.7, dar);
    } else if (i === 1 || i === 7) { // kanatların iç yan yüzü
      for (let k = 0; k < 4; k++) for (const s of i === 1 ? [2, 4.6] : [4.4, 7]) tekPencere(B, F, s, y(SUB + k * KH + 0.9), 0.7, 1.7, dar);
    } else if (i !== 0 && i !== 8 && F.L > 3.5) {
      const n = Math.floor((F.L - 0.4) / 2.65), pay = (F.L - n * 2.65) / 2;
      izgara(B, F, { ...IZ, kat: 4, n, pay, atla: (s, k) => i === 4 && !k && Math.abs(s - 9.5) < 7 });
    }
  });
  // kanat cephelerindeki kahverengi kuşaklı çıkma pencereler
  for (const [a, b, t] of [[-21.2, -16.4, 1], [16.4, 21.2, -1]]) {
    const V = 17.85, F = yuz(W(a, V), W(b, V)), Y = [yuz(W(a, 17), W(a, V)), yuz(W(b, V), W(b, 17))], tum = [F, ...Y];
    for (const f of tum) { parca(B, f, 0, f.L, y(1.3), y(SA - 0.1), PEMBE, 0); for (let k = 0; k < 5; k++) parca(B, f, 0, f.L, y(k ? SUB + k * KH - 0.7 : 1.3), y(Math.min(SA - 0.1, SUB + k * KH + 0.9)), KUSAK, 0.02); }
    for (let k = 0; k < 4; k++) { const h = y(SUB + k * KH + 0.9); for (let j = 0; j < 3; j++) if (ince || j !== 1) tekPencere(B, F, 0.85 + j * 1.55, h, 1.4, 1.7, dar); tekPencere(B, Y[t > 0 ? 1 : 0], 0.42, h, 0.7, 1.7, pen); }
    B.engel.push([...W(a, V), ...W(b, V), 0.15]);
  }
  for (const u of [-24.5, 24.5]) B.kutu(...W(u, 17.15), 0.14, 0.12, y(5.2), y(5.45), KOYU, { U: W.U });

  // ---- giriş: sahanlık, altı ayak, tabela kirişi, balkon ve ince sundurma ----
  for (const [ad, r] of Object.entries(TERAS)) { duz(B, q, r, SUB, '#bdb6a8', UST, TIP.MERMER); yuruAlan(B, W, [r[0] - 0.01, r[1] - 0.05, r[2] + 0.01, r[3] + 0.01], y(SUB)); }
  for (const u of [-7.3, -4.4, -1.5, 1.5, 4.4, 7.3]) { B.kutu(...W(u, 13.15), 0.24, 0.24, y(SUB), y(SUB + 3.2), PEMBE, { U: W.U, ust: false }); B.engel.push([...W(u, 13.15), ...W(u + 0.01, 13.15), 0.25]); }
  const F = L[4];
  for (const u of [-2.95, 2.95]) { const s = u + 9.5; camKapi(B, F, s - 1.05, s + 1.05, y(SUB), y(SUB + 2.75), { cerceve: '#22262a', kanat: 1, o: 0.06 }); parca(B, F, s - 1.05, s + 1.05, y(SUB), y(SUB + 1), KOYU, 0.08, TIP.PVC); }
  for (const u of [-5.85, 0, 5.85]) tekPencere(B, F, u + 9.5, y(SUB + 0.9), 1.4, 1.7, { ...pen, cerceve: '#3a3f44' });
  { const K = yuz(W(-7.6, 13.5), W(7.6, 13.5)); parca(B, K, 0, K.L, y(SUB + 3.1), y(SUB + 4.3), PEMBE, 0); LEV.push({ F: K, s: [0.3, 14.9], y: [y(SUB + 3.08), y(SUB + 4.42)], tur: 'ana' });
    for (const Y of [yuz(W(-7.6, 11), W(-7.6, 13.5)), yuz(W(7.6, 13.5), W(7.6, 11))]) parca(B, Y, 0, Y.L, y(SUB + 3.1), y(SUB + 4.3), PEMBE, 0); }
  duz(B, q, [-7.6, 11, 7.6, 13.5], SUB + 3.1, AK, [0, -1, 0]); duz(B, q, [-7.6, 11, 7.6, 13.5], SUB + 4.3, '#8a837a');
  korkuluk(B, [q(-7.5, 11.1, SUB + 4.3), q(-7.5, 13.35, SUB + 4.3), q(7.5, 13.35, SUB + 4.3), q(7.5, 11.1, SUB + 4.3)], { h: 0.75, renk: '#2b2426', adim: ince ? 0.8 : 3, bar: ince ? [0.3, 0.75] : [0.75], engel: false });
  { duz(B, q, [-7.9, 11, 7.9, 13.8], SUB + 6.7, DAM, UST, TIP.SAC); duz(B, q, [-7.9, 11, 7.9, 13.8], SUB + 6.55, ALIN, [0, -1, 0]); const K = yuz(W(-7.9, 13.8), W(7.9, 13.8)); parca(B, K, 0, K.L, y(SUB + 6.55), y(SUB + 6.7), DAM, 0); }
  for (const u of ince ? [-7.45, -2.5, 2.5, 7.45] : [-7.45, 7.45]) { const a = q(u, 13.4, SUB + 4.3), b = q(u, 13.4, SUB + 6.55); B.boru(a, b, 0.05, '#4a2f2d', { m: 4 }); }

  // ---- merdiven, yan duvarlar, sağdaki taş kaplı teras ----
  const dip = B.Y(...W(0, 18)), m = merdiven(B, W, { u0: -7.6, u1: 7.6, v0: 13.6, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#8d8880', '#847f77'], alin: '#6f6b65' }), son = m.uc + 0.3;
  for (const t of [-1, 1]) { const u0 = t < 0 ? -8.05 : 7.6; prizma(B, W, [[13.55, dip - 0.6], [son + 0.2, dip - 0.6], [son + 0.2, dip + 0.5], [13.55, y(SUB + 0.55)]], u0, u0 + 0.45, AK, { ust: '#e2ded5' }); B.engel.push([...W(u0 + 0.22, 13.6), ...W(u0 + 0.22, son + 0.2), 0.22]); }
  { const Y = yuz(W(-7.9, 11), W(-7.9, 13.6)); parca(B, Y, 0, Y.L, y(-1), y(SUB), PEMBE, 0); B.engel.push([...W(-7.9, 11), ...W(-7.9, 13.6), 0.15]); }
  { const T = yuz(W(8.05, 13.6), W(16, 13.6)); parca(B, T, 0, T.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...W(8.1, 13.55), ...W(16, 13.55), 0.12]);
    korkuluk(B, [q(8, 13.5, SUB), q(15.9, 13.5, SUB)], { h: 0.95, renk: '#b9bec0', adim: ince ? 1.3 : 3, bar: ince ? [0.5, 0.95] : [0.95], engel: false });
    korkuluk(B, [q(8.1, 14.6, 0), q(15.8, 14.6, 1)], { h: 0.9, renk: '#b9bec0', adim: 2.4, bar: [0.9] }); }
  { const p = W(9.6, 15.6), g = B.Y(...p); bayrak(B, p, 6.2, 0.8, 1.8); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); B.kutu(...p, 0.3, 0.3, g - 0.2, g + 0.4, AK, { U: W.U }); }

  // ---- çatı ----
  [[-28, -17, -16, 17], [16, -17, 28, 17], [-16, -13, 16, 8], [-9.5, -13, 9.5, 11]].forEach((r, i) => kirma(B, W, r, y(SA + 0.2 + i * 0.02), 0.65, [2.2, 2.2, 3, 2.6][i], DAM, ALIN));
  // köşelerdeki ak dişli şeritler
  if (ince) for (const [f, s] of [[L[4], 0], [L[4], L[4].L - 0.22], [L[0], 0], [L[8], L[8].L - 0.22]]) parca(B, f, s, s + 0.22, y(1.3), y(SA), AK, 0.05);
}

function pansiyon(B) {
  const zt = B.Y(...P(0, 8)), y = (h) => zt + h, ince = !B.mobil, q = nokta(B, P, y), pen = { ...PEN, sadeCam: !ince };
  const L = duvarlar(B, PL2.map(([u, v]) => P(u, v)), y(0), SA2, PEMBE, { borusuz: true });
  L.forEach((F, i) => {
    const koyu = i !== 2 && i !== 8;
    parca(B, F, 0, F.L, y(-1), y(0.02), koyu ? KULE : PEMBE, 0.015); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.7), TAS, 0.035, TIP.TAS);
    if (koyu) pano(B, F, 0, F.L, y(0.7), y(SA2), KULE, 0.014);
    if (i >= 5) { const n = Math.floor((F.L - 0.6) / 2.65); if (n > 0) izgara(B, F, { ...IZ, kat: 4, n, pay: (F.L - n * 2.65) / 2 }); }
  });
  // orta cephede üç kat çift pencere
  { const F = L[2]; for (let k = 1; k < 4; k++) for (let j = 0; j < 8; j++) for (const d of [-0.5, 0.5]) tekPencere(B, F, 1.5 + j * 3.29 + d, y(SUB2 + k * KH + 0.9), 0.7, 1.7, { ...pen, sadeCam: true }); }
  // uç bloklardaki küçük kare pencereler ve ak köşe şeritleri
  for (const [F, S] of [[L[0], [6.6, 8.1]], [L[4], [1.6, 3.1]]]) { for (let k = 1; k < 4; k++) for (const s of S) tekPencere(B, F, s, y(SUB2 + k * KH + 1.6), 0.6, 0.6, pen); for (const s of [0, F.L - 0.24]) parca(B, F, s, s + 0.24, y(0.7), y(SA2), AK, 0.05); }

  // ---- zemin kattaki tek katlı çıkma ----
  const E = duvarlar(B, [[-13.2, -1.5], [-13.2, 2.8], [13.2, 2.8], [13.2, -1.5]].map(([u, v]) => P(u, v)), y(SUB2), KH, PEMBE, { borusuz: true });
  for (const F of E) { parca(B, F, 0, F.L, y(-1), y(SUB2), KULE, 0.015); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.4), TAS, 0.035, TIP.TAS); }
  for (let j = 0; j < 10; j++) tekPencere(B, E[1], 3.3 + j * 2.2, y(SUB2 + 0.35), 1.4, 2.4, { ...pen, cerceve: '#33383d' });
  if (ince) for (const u of [-8, -5.8]) tekPencere(B, E[1], u + 13.2, y(0.5), 1.4, 0.6, pen);
  kirma(B, P, [-13.2, -1.5, 13.2, 2.8], y(SUB2 + KH + 0.02), 0.45, 0.75, DAM, ALIN);

  // ---- iki köşe girişi: sahanlık, sundurma, merdiven, tabela ----
  for (const t of [1, -1]) {
    const r = TERAS2[t > 0 ? 'teras3' : 'teras4'], [a, c, b, d] = r;
    duz(B, q, r, SUB2, '#bdb6a8', UST, TIP.MERMER); yuruAlan(B, P, [a, c - 0.05, b, d + 0.01], y(SUB2));
    for (const F of [yuz(P(a, c), P(a, d)), yuz(P(b, d), P(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB2), KULE, 0); B.engel.push([...F.a, ...F.b, 0.12]); }
    { const u = t > 0 ? 14.9 : 7.8, F = t > 0 ? L[4] : L[0], s = t > 0 ? u - 13 : u; camKapi(B, F, s - 1.1, s + 1.1, y(SUB2), y(SUB2 + 2.6), { cerceve: '#22262a', kanat: 1, o: 0.06 }); }
    for (const u of [a + 0.22, b - 0.22]) { B.kutu(...P(u, d - 0.22), 0.2, 0.2, y(SUB2), y(SUB2 + 2.7), PEMBE, { U: P.U, ust: false }); B.engel.push([...P(u, d - 0.22), ...P(u + 0.01, d - 0.22), 0.2]); }
    const K = yuz(P(a, d), P(b, d)); parca(B, K, 0, K.L, y(SUB2 + 2.65), y(SUB2 + 3.45), PEMBE, 0); LEV.push({ F: K, s: [0.2, 3.6], y: [y(SUB2 + 2.65), y(SUB2 + 3.45)], tur: t > 0 ? 'sag' : 'kiz' });
    for (const F of [yuz(P(a, c), P(a, d)), yuz(P(b, d), P(b, c))]) parca(B, F, 0, F.L, y(SUB2 + 2.65), y(SUB2 + 3.45), PEMBE, 0);
    duz(B, q, r, SUB2 + 2.65, AK, [0, -1, 0]); kirma(B, P, r, y(SUB2 + 3.5), 0.45, 0.9, DAM, ALIN);
    const dip = B.Y(...P((a + b) / 2, 6)), m = merdiven(B, P, { u0: a + 0.2, u1: b - 0.2, v0: d, ust: y(SUB2), alt: dip, bas: 0.34, h: 0.165, renk: ['#8d8880', '#847f77'], alin: '#6f6b65' });
    for (const u of [a + 0.2, b - 0.2]) korkuluk(B, [q(u, d, SUB2), [P(u, m.uc)[0], dip, P(u, m.uc)[1]]], { h: 0.9, renk: '#b9bec0', adim: 1.4, bar: [0.9] });
    // dışa doğru inen rampanın korkuluğu
    if (ince) korkuluk(B, [q(t > 0 ? b + 0.2 : a - 0.2, 1.4, SUB2), q(t > 0 ? 22.4 : -22.4, 1.4, 0.2)], { h: 0.9, renk: '#b9bec0', adim: 2, bar: ince ? [0.45, 0.9] : [0.9] });
  }

  // ---- çatı ve iki merdiven kulesi ----
  [[-22.7, -29, -13, 0], [13, -29, 22.7, 0], [-13, -16.5, 13, -1.5]].forEach((r, i) => kirma(B, P, r, y(SA2 + 0.2 + i * 0.02), 0.65, [2, 2, 2.5][i], DAM, ALIN));
  for (const u of [-10, 10]) { B.kutu(...P(u, -6), 2.6, 2.4, y(SA2), y(SA2 + 3.1), KULE, { U: P.U, ust: false }); kirma(B, P, [u - 2.6, -8.4, u + 2.6, -3.6], y(SA2 + 3.2), 0.45, 0.8, DAM, ALIN); }
}

function kamelya(B, [x, z]) {
  const y = B.Y(x, z), K = cerceve([x, z], 13), D = '#2b2e31';
  for (const [u, v] of [[-1.7, -1.4], [1.7, -1.4], [1.7, 1.4], [-1.7, 1.4]]) B.kutu(...K(u, v), 0.05, 0.05, y - 0.2, y + 2.6, D, { U: K.U, ust: false });
  if (!B.mobil) for (const P4 of [[[-1.7, 1.4], [-1.7, -1.4]], [[-1.7, -1.4], [1.7, -1.4]], [[1.7, -1.4], [1.7, 1.4]]]) { const [a, b] = P4.map((p) => K(...p)); korkuluk(B, [[a[0], y, a[1]], [b[0], y, b[1]]], { h: 0.85, renk: D, adim: B.mobil ? 3 : 0.9, bar: [0.85] }); }
  kirma(B, K, [-1.7, -1.4, 1.7, 1.4], y + 2.65, 0.4, 0.9, DAM, ALIN);
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#8b857c', ust: AK, dh: 0.8, kal: 0.26, h: 1.7, demir: '#2f3336', adim: 3.4, ince: false };
  tel(B, [G(-3.35, 0), KAMPUS[6], KAMPUS[7], KAMPUS[8], KAMPUS[0]], T); // batıda ana binanın arka yüzü sınır
  tel(B, [W(28.1, -16.9), [-2040, -5042], KAMPUS[2], KAMPUS[3], KAMPUS[4], G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, KUSAK, { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2.1, g + 2.22, AK, { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -1.8, -5.75, -10], 0.36, '#84796a');

  // tel örgülü saha, pembe zemin
  const [x0, z0, x1, z1] = SAHA, n = ince ? 6 : 3, at = (i, j) => { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * j) / n; return [x, B.Y(x, z) + 0.05, z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B.A.cok([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], '#b5766a', UST);
  tel(B, [[x0 + 3, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0 + 6, z0]], { duvar: '#8b857c', ust: '#9b958b', dh: 0.45, kal: 0.22, h: 3.4, demir: '#25292b', adim: 2.5, ince });

  for (const p of ince ? KAMELYA : KAMELYA.slice(0, 2)) kamelya(B, p);
  if (ince) { const p = [-2003, -4987.5], g = B.Y(...p); B.kutu(...p, 0.65, 0.45, g - 0.1, g + 1.1, '#7d868a'); B.engel.push([...p, p[0] + 0.01, p[1], 0.7]); }
  if (ince) for (const p of [W(-20, 20), W(24, 20)]) ladin(B, p, 2.4);
}

const levhalar = () => LEV.map(({ F, s, y, tur }) => ({ F, s, y, o: 0.06, px: tur === 'ana' ? [1000, 92] : [512, 128], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#55606a'; g.lineWidth = 4; const r = h * 0.34, c = tur === 'ana' ? 52 : 40; g.beginPath(); g.arc(c, h / 2, Math.min(r, c - 8), 0, 7); g.stroke();
  const R = '#14233f';
  if (tur === 'ana') { yazi(g, 'AĞRI-DOĞUBAYAZIT', 220, 17, 18, R, { en: 240 }); yazi(g, 'AHMEDİ HANİ ANADOLU LİSESİ', w / 2 + 40, 58, 56, R, { en: w - 140 }); }
  else { yazi(g, 'AHMEDİ HANİ ANADOLU LİSESİ', w / 2 + 34, 42, 40, R, { en: w - 100 }); yazi(g, tur === 'kiz' ? 'KIZ ÖĞRENCİ PANSİYONU' : 'ÖĞRENCİ PANSİYONU', w / 2 + 34, 90, 40, R, { en: w - 100 }); }
} }));
export const ahmedihaniliseKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('dogu_ahmedihanilise', [['okul', O, (B) => { anaBina(B); pansiyon(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_ahmedihanilise', O, zemin, levhalar(), { mobil, boy: 1024 }); };
export const AHMEDIHANILISE_OLCU = { TABAN, YURU: [[G(0, -8), [-1975, -5000], W(0, 21), W(0, 12)], [[-1975, -5000], P(15.1, 8), P(15.1, 1.5)], [P(15.1, 8), P(15.1, 10), P(-15.1, 10), P(-15.1, 1.5)]] };
