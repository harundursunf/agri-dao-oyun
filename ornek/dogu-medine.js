// Medine Müdafii Fahrettin Paşa Anadolu İmam Hatip Lisesi (Doğubayazıt, Hasankeyf Mah.): kırmızı kanatlı krem dört katlı okul ve kuzeyinde erkek pansiyonu (kodla çizim).
//   MEDINE_YER | medineVeri(sehir): dunyaKur'dan önce | medineBos(x, z) | medineKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan güneybatıdan çekilmiş cephe fotoğrafı ve pansiyon fotoğrafı (iletisim/kurumlar/foto-dogubayazit/medine*.jpg); yer ve taban uydudan (Bing ve Esri, ±2 m).
// TAHMİN: doğu, kuzey ve güney dış yüzler, pansiyonun yan ve arka yüzleri, kat boyları, bahçe duvarı, güneydeki araba kapısı ve kulübesi, rampanın biçimi, ağaçlar.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, kulube, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-3716.5, -4487], ACI = 96, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const P = cerceve(W(-39.7, 12.4), ACI - 90); // pansiyon girişi: +v güneye, u doğuya
const G = cerceve([-3751.8, -4456], 0); // güney duvarındaki araba kapısı, +v dışarıya
const KREM = '#d0b290', KIRMIZI = '#8a3a30', DAM = '#873b34', ALIN = '#572f2b', TAS = '#77726a', SARIKENAR = '#c2ae80';
const SUB = 1.5, KH = 3.4, SA = SUB + 4 * KH + 0.2; // ana yapı: zemin döşemesi, kat, saçak altı
const PS = 0.9, PK = 3.3, PA = PS + 3 * PK + 0.2; // pansiyon
const PL = [[-30, 13], [-17, 13], [-17, 10.8], [19.5, 10.8], [19.5, 19.8], [33.6, 19.8], [33.6, -12], [19.5, -12], [19.5, -10.8], [-17, -10.8], [-17, -13], [-30, -13]];
const PN = [[-66, 26.2], [-38.7, 26.2], [-38.7, 15.1], [-39.7, 15.1], [-39.7, -2.4], [-38.7, -2.4], [-38.7, -11.4], [-66, -11.4]];
const TERAS = [0, 10.8, 13, 14.6];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), pansiyon: PN.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[-3755.6, -4456], [-3740, -4454.6], [-3720, -4452.8], [-3708, -4450], [-3703, -4450.2], [-3698, -4498], [-3690.7, -4554], [-3692, -4563.5], [-3707, -4565.5], [-3732, -4561.5], [-3741.5, -4559], [-3746, -4548], [-3748.3, -4526], [-3751, -4497], [-3754.6, -4479]];
const AVLU = [[-3754.6, -4456.5], [-3742, -4456.5], [-3732, -4466], [-3724, -4516], [-3700, -4515], [-3699, -4529], [-3737, -4533], [-3743, -4547], [-3749, -4520], [-3753.5, -4479]];
const YOL = [[-3751.8, -4450.95], G(0, -3)];
const AGAC = [[-3701, -4478, 2, 4.2], [-3699, -4503, 1, 4.6], [-3694.5, -4532, 2, 4], [-3720, -4561, 0, 8], [-3710, -4561, 0, 8.5]];
export const MEDINE_YER = [{ x: -3720, z: -4505, r: 75 }];
export const medineBos = (x, z) => x > -3760 && x < -3685 && z > -4570 && z < -4445 && icinde(x, z, KAMPUS);
export function medineVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguMedine) return 0; const n = yerAc(sehir, 'medine', TABAN, { sil: [W(0, 0), W(-52, 8)], temiz: [KAMPUS] }); duvarAyikla(sehir, medineBos); duvarKes(sehir, medineBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 2 }); sehir.doguMedine = true; return n;
}

let LEV = [];
function anaYapi(B) {
  const zt = B.Y(...W(6, 19)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, TABAN.ana, y(-0.4), SA + 0.4, KREM, { borusuz: true });
  const iz = { stil: 1, kat: 4, kh: KH, P: 3.6, w: 1.55, h: 1.85, alt: 0.9, sove: KIRMIZI, cerceve: '#f1efe9' };
  const serit = { stil: 1, kat: 4, kh: KH, P: 1.3, w: 1.25, h: 1.85, alt: 0.9, sove: '#e8eae9', cerceve: '#f1efe9' };
  const boya = (F, s0, s1) => { parca(B, F, s0, s1, y(-1.6), y(SUB + 0.5), KIRMIZI, 0.03); pano(B, F, s0, s1, y(SUB + 0.5), y(SA), KIRMIZI, 0.014); };
  const dizi = (F, ek, s0, s1, atla) => { const n = Math.floor((s1 - s0) / ek.P); izgara(B, F, { ...ek, n, pay: s0 + (s1 - s0 - n * ek.P) / 2, atla }); };
  const zemin = (F) => { const D = F.duvar; if (D) D.y0 = y(SUB); };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-2), y(-0.4), KREM, 0); parca(B, F, -0.04, F.L + 0.04, y(-2), y(0.35), TAS, 0.05, TIP.TAS); zemin(F); parca(B, F, 0, F.L, y(0.35), y(SUB + 0.56), KREM, 0.008);
    if (i === 0) { boya(F, 0, F.L); dizi(F, serit, 4.4, 8.6); for (let k = 0; k < 4; k++) for (const s of [2.2, 10.8]) tekPencere(B, F, s, y(SUB + k * KH + 1.5), 1.1, 0.6, { stil: 1, sove: '#e8eae9' }); }
    else if (i === 1) boya(F, 0, F.L);
    else if (i === 2) dizi(F, iz, 0.25, F.L - 0.25, (s, k) => !k && s - 17 > -0.6 && s - 17 < 13.4);
    else if (i === 3) { boya(F, 0, F.L); dizi(F, serit, 1.2, F.L - 0.8); }
    else if (i === 4) { boya(F, 0, F.L); dizi(F, serit, 1, F.L - 1); }
    else if (i === 5) { boya(F, 0, 9); dizi(F, iz, 0.4, F.L - 0.4); }
    else if (F.L > 4) dizi(F, iz, 0.3, F.L - 0.3);
  });
  // kat araları: kırmızı kanatlarda ince açık silmeler
  if (ince) for (const i of [0, 3, 4]) for (let k = 1; k < 4; k++) parca(B, L[i], 0, L[i].L, y(SUB + k * KH - 0.05), y(SUB + k * KH + 0.05), SARIKENAR, 0.05);

  // ---- sundurma: sahanlık, altı yuvarlak ayak (altı kırmızı), krem alınlık ----
  const [a, c, b, d] = TERAS;
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a9a294', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  { const ON = yuz(W(a, d), W(b, d)); for (const [s0, s1] of [[0, 1], [11, 13]]) { parca(B, ON, s0, s1, y(-1), y(SUB), KIRMIZI, 0); B.engel.push([...W(a + s0, d), ...W(a + s1, d), 0.1]); } const K = yuz(W(a, c), W(a, d)); parca(B, K, 0, K.L, y(-1), y(SUB), KIRMIZI, 0); B.engel.push([...K.a, ...K.b, 0.12]); korkuluk(B, [q(a + 0.05, c + 0.1, SUB), q(a + 0.05, d - 0.05, SUB), q(1, d - 0.05, SUB)], { renk: '#b9bec2' }); }
  for (const u of [0.45, 2.85, 5.25, 7.75, 10.15, 12.55]) { const p = W(u, d - 0.45), m = ince ? 10 : 5; B.boru([p[0], y(SUB), p[1]], [p[0], y(SUB + 1.15), p[1]], 0.27, KIRMIZI, { m }); B.boru([p[0], y(SUB + 1.15), p[1]], [p[0], y(SUB + 3), p[1]], 0.25, KREM, { m }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  { const v = d - 0.15, ON = yuz(W(a, v), W(b, v)), y0 = SUB + 3, y1 = SUB + 4.15, t = 0.55; parca(B, ON, 0, ON.L, y(y0), y(y1), KREM, 0);
    for (const F of [yuz(W(a, c), W(a, v)), yuz(W(b, v), W(b, c))]) parca(B, F, 0, F.L, y(y0), y(y1), KREM, 0);
    cokgen(B, [q(a, v, y1), q(b, v, y1), q((a + b) / 2, v, y1 + t)], KREM, [W.V[0], 0, W.V[1]]); cokgen(B, [q(a, c, y0), q(b, c, y0), q(b, v, y0), q(a, v, y0)], '#c9c5bb', [0, -1, 0]);
    for (const [u0, u1] of [[a - 0.25, (a + b) / 2], [(a + b) / 2, b + 0.25]]) { const h = (u) => y1 + 0.04 + t * (1 - Math.abs(u - (a + b) / 2) / ((b - a) / 2)); cokgen(B, [q(u0, c, h(u0)), q(u1, c, h(u1)), q(u1, v + 0.25, h(u1)), q(u0, v + 0.25, h(u0))], DAM, UST); cokgen(B, [q(u0, v + 0.25, h(u0) - 0.14), q(u1, v + 0.25, h(u1) - 0.14), q(u1, v + 0.25, h(u1)), q(u0, v + 0.25, h(u0))], ALIN, [W.V[0], 0, W.V[1]]); }
    LEV.push({ F: ON, s: [3.6, 9.4], y: [y(y0 + 0.05), y(y1 + 0.15)] }); }
  // kapılar ve zemin pencereleri
  { const F = L[2]; for (const u of [4.05, 8.95]) { const s = u + 17; camKapi(B, F, s - 0.95, s + 0.95, y(SUB), y(SUB + 2.75), { cerceve: '#26292d', kanat: 0.9 }); } for (const u of [1.6, 6.5, 11.5]) tekPencere(B, F, u + 17, y(SUB + 0.9), 1.55, 1.85, { stil: 1, sove: '#e8eae9' }); }
  // geniş merdiven, eğik demir korkuluklar
  const dip = B.Y(...W(6, 18)), m = merdiven(B, W, { u0: 1, u1: 11, v0: d, ust: y(SUB), alt: dip, bas: 0.33, h: 0.15, renk: ['#a29d94', '#98938a'], alin: '#7e7a72' });
  for (const u of [1.05, 6, 10.95]) korkuluk(B, [q(u, d, SUB), [W(u, m.uc + 0.3)].map((w) => [w[0], dip + 0.12, w[1]])[0]], { renk: '#b9bec2', adim: 0.7 });
  // sağda engelli rampası: kırmızı istinat duvarı ve korkuluk
  { const u0 = 13, u1 = 19.4, h = (u) => SUB - (SUB - (dip - zt)) * Math.min(1, Math.max(0, (u - u0) / (u1 - u0))), v0 = 11, v1 = 13;
    cokgen(B, [q(u0, v0, h(u0)), q(u1, v0, h(u1) + 0.03), q(u1, v1, h(u1) + 0.03), q(u0, v1, h(u0))], '#98938a', UST); yuruAlan(B, W, [u0 - 0.02, v0 - 0.2, u1, v1], (u) => y(h(u)));
    cokgen(B, [q(u0, v1, -1), q(u1, v1, -1), q(u1, v1, h(u1) + 0.2), q(u0, v1, h(u0) + 0.2)], KIRMIZI, [W.V[0], 0, W.V[1]]); B.engel.push([...W(u0, v1 + 0.08), ...W(u1 - 0.3, v1 + 0.08), 0.08]);
    korkuluk(B, [q(u0, v1, h(u0) + 0.2), q(u1 - 0.3, v1, h(u1 - 0.3) + 0.2)], { h: 0.75, renk: '#b9bec2', adim: 0.8, engel: false }); }

  // ---- çatılar ----
  [[-30, -10.8, 33.6, 10.8], [19.5, -12, 33.6, 19.8], [-30, -13, -17, 13]].forEach((r, i) => kirma(B, W, r, y(SA + 0.2 + i * 0.03), 0.75, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.75) * 0.26, DAM, ALIN));
  if (ince) for (const u of [-10, 8]) B.kutu(...W(u, -4), 0.45, 0.45, y(SA + 1), y(SA + 3.8), '#a69c88', { U: W.U, ustRenk: '#3d3a38' });
}

function pansiyon(B) {
  const zt = B.Y(...W(-36, 6)), y = (h) => zt + h, ince = !B.mobil, pen = { stil: 1, sove: '#e8eae9' };
  const L = duvarlar(B, TABAN.pansiyon, y(-0.4), PA + 0.4, KREM, { borusuz: true });
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-2.5), y(-0.4), KREM, 0); parca(B, F, -0.04, F.L + 0.04, y(-2.5), y(0.35), TAS, 0.05, TIP.TAS);
    if (i <= 2 || i >= 4 && i <= 6) { parca(B, F, 0, F.L, y(0.35), y(PS + 0.5), KIRMIZI, 0.03); pano(B, F, 0, F.L, y(PS + 0.5), y(PA), KIRMIZI, 0.014); }
    if (i === 3) { // fotoğraftaki yüz: üstte beş çift pencere, zeminde altı geniş pencere
      for (let k = 1; k < 3; k++) for (const s of [2.2, 6, 9.8, 13.6, 16.4 + 0.0]) for (const t of [-0.6, 0.6]) tekPencere(B, F, s + t, y(PS + k * PK + 0.85), 0.9, 1.75, pen);
      for (let j = 0; j < 6; j++) tekPencere(B, F, 6.9 + j * 1.95, y(PS + 0.75), 1.6, 1.75, pen);
    } else if (F.L > 3) for (let j = 0, n = Math.floor((F.L - 0.6) / 3.6); j < n; j++) for (let k = 0; k < 3; k++) tekPencere(B, F, (F.L - n * 3.6) / 2 + 3.6 * (j + 0.5), y(PS + k * PK + 0.85), 0.9, 1.75, pen);
  });
  // zemin kat üstündeki sac sundurma
  { const F = L[3], s0 = 5.4, s1 = F.L, a = F.P(s0, y(PS + 3.45), 0), b = F.P(s1, y(PS + 3.45), 0), c = F.P(s1, y(PS + 2.85), 0.9), d = F.P(s0, y(PS + 2.85), 0.9); cokgen(B, [d, c, b, a], '#8b9094', [F.n[0], 1, F.n[2]]); parca(B, F, s0, s1, y(PS + 3.45), y(PS + 3.6), KIRMIZI, 0.05); cokgen(B, [F.P(s0, y(PS + 2.72), 0.9), F.P(s1, y(PS + 2.72), 0.9), c, d], KIRMIZI, F.n); }
  // giriş: iki ayak, kalkan alınlık, sahanlık ve basamaklar
  const q = (u, v, h) => { const w = P(u, v); return [w[0], y(h), w[1]]; };
  cokgen(B, [q(-2.3, 0, PS), q(2.3, 0, PS), q(2.3, 1.9, PS), q(-2.3, 1.9, PS)], '#a9a294', UST, TIP.MERMER); yuruAlan(B, P, [-2.3, -0.05, 2.3, 1.91], y(PS));
  for (const s of [-1, 1]) { const p = P(2 * s, 1.6); B.kutu(...p, 0.3, 0.3, y(-1), y(PS + 1), KIRMIZI, { U: P.U }); B.kutu(...p, 0.27, 0.27, y(PS + 1), y(PS + 2.8), KREM, { U: P.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.32]); }
  { const F = yuz(P(-2.3, 1.9), P(2.3, 1.9)), y0 = PS + 2.75, y1 = PS + 4.15, t = 0.9, V = [P.V[0], 0, P.V[1]]; parca(B, F, 0, F.L, y(y0), y(y1), KREM, 0); cokgen(B, [q(-2.3, 1.9, y1), q(2.3, 1.9, y1), q(0, 1.9, y1 + t)], KREM, V); cokgen(B, [q(-2.3, 0, y0), q(2.3, 0, y0), q(2.3, 1.9, y0), q(-2.3, 1.9, y0)], '#c9c5bb', [0, -1, 0]);
    for (const s of [-1, 1]) { const yk = y1 - 0.08, u = 2.6 * s; cokgen(B, [q(u, 0, yk), q(0, 0, y1 + t + 0.06), q(0, 2.15, y1 + t + 0.06), q(u, 2.15, yk)], DAM, UST); cokgen(B, [q(u, 2.15, yk - 0.2), q(0, 2.15, y1 + t - 0.14), q(0, 2.15, y1 + t + 0.06), q(u, 2.15, yk)], KIRMIZI, V); }
    for (const s of [-2.3, 2.3]) { const K = s < 0 ? yuz(P(s, 0), P(s, 1.9)) : yuz(P(s, 1.9), P(s, 0)); parca(B, K, 0, K.L, y(y0), y(y1), KREM, 0); }
    LEV.push({ F, s: [0.25, 4.35], y: [y(y0 + 0.05), y(y1 + 0.05)], pan: true }); }
  camKapi(B, L[3], 1.4, 4, y(PS), y(PS + 2.6), { cerceve: '#e8eae9', kanat: 0.85 });
  const m = merdiven(B, P, { u0: -1.5, u1: 1.5, v0: 1.9, ust: y(PS), alt: B.Y(...P(0, 3.3)), bas: 0.3, renk: ['#a29d94', '#98938a'], alin: '#7e7a72' });
  for (const u of [-1.55, 1.55]) korkuluk(B, [q(u, 1.9, PS), [P(u, m.uc + 0.3)].map((w) => [w[0], B.Y(...w) + 0.1, w[1]])[0]], { renk: '#2f3234', adim: 0.6 });
  // çatılar ve güneş enerjisi kazanları
  [[-66, -11.4, -39.7, 15.1], [-66, 15.1, -38.7, 26.2], [-66, -11.4, -38.7, -2.4]].forEach((r, i) => kirma(B, W, r, y(PA + 0.2 + i * 0.03), 0.65, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.65) * 0.22, DAM, ALIN));
  if (ince) for (let i = 0; i < 4; i++) { const v = -0.5 + i * 3, a = W(-43.5, v), b = W(-43.5, v + 2.4), h = y(PA + 2.1); B.boru([a[0], h, a[1]], [b[0], h, b[1]], 0.32, '#d5d8da', { m: 8, uc: true }); const c = [q2(-42.9, v, PA + 1.7), q2(-42.9, v + 2.4, PA + 1.7), q2(-41.3, v + 2.4, PA + 0.75), q2(-41.3, v, PA + 0.75)]; cokgen(B, c, '#2a2f36', UST); }
  function q2(u, v, h) { const w = W(u, v); return [w[0], y(h), w[1]]; }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: KIRMIZI, ust: SARIKENAR, dh: 0.9, kal: 0.24, h: 1.7, demir: '#2f3336', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), ...KAMPUS.slice(1), KAMPUS[0]], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, KIRMIZI, { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2, g + 2.12, SARIKENAR, { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.3, -0.35), G(3.6, -3.1), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-3.5, -3.2), G(-3.3, -0.35), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  kulube(B, G, [6, -6.6, 8.8, -3.8], { duvar: KREM, dam: DAM, pencere: [0, 2], kapi: 3 });
  // bayrak direği
  { const p = W(14.5, 18), g = B.Y(...p); B.kutu(...p, 0.45, 0.45, g - 0.2, g + 0.45, '#b9b4a8', { U: W.U }); bayrak(B, p, 9, 1.2, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.6]); }
}

const tabela = (pan) => (g, w, h) => { dolgu(g, pan ? '#e0c81c' : '#c99f2c', 0, 0, w, h); const r = '#17191c'; g.strokeStyle = '#f2eedc'; g.lineWidth = 6; g.beginPath(); g.arc(h * 0.33, h / 2, h * 0.27, 0, 7); g.stroke(); g.beginPath(); g.arc(h * 0.33, h / 2, h * 0.19, 0, 7); g.stroke();
  const x0 = h * 0.66, en = w - x0 - 12, xm = x0 + en / 2, S = ['AĞRI - DOĞUBAYAZIT', 'MEDİNE MÜDAFİİ FAHRETTİN PAŞA', 'ANADOLU İMAM HATİP LİSESİ', ...(pan ? ['ERKEK PANSİYONU'] : [])];
  S.forEach((s, i) => yazi(g, s, xm, (h * (i + 0.6)) / (S.length + 0.2), i ? h * (pan ? 0.17 : 0.2) : h * 0.14, r, { en })); };
export const medineKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('dogu_medine', [['okul', O, (B) => { anaYapi(B); pansiyon(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_medine', O, zemin, LEV.map((l) => ({ F: l.F, s: l.s, y: l.y, o: 0.06, px: [640, l.pan ? 224 : 160], isiksiz: true, ciz: tabela(l.pan) })), { mobil, boy: 512 }); };
export const MEDINE_OLCU = { TABAN, YURU: [[G(0, -8), W(3.5, 22), W(3.5, 12.5)], [W(3.5, 13), W(12, 12), W(18.8, 12)], [W(3.5, 22), W(-30, 22), P(0, 5), P(0, 1)]] };
