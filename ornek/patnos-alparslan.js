// Patnos Alparslan Anadolu Lisesi (Ziyaret Cad.): güneye açık U biçimli, kırmızı damlı dört katlı krem okul; avluda sac saçaklı uzun giriş (kodla çizim).
//   ALPARSLAN_YER | alparslanVeri(sehir): dunyaKur'dan önce | alparslanBos(x, z) | alparslanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: yalnız girişi gösteren avlu fotoğrafı (iletisim/kurumlar/foto-patnos/alparslan.jpg; kişiler çizilmedi); yer ve taban uydudan (Esri, Bing) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: kat sayısı (4), girişin avluya bakan orta yüzde olduğu, giriş dışındaki bütün yüzler, ölçüler, tabelanın yeri, çit, araba kapısı.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [964, 366], ACI = 10, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve([931.4, 330.1], 192); // kuzeybatıdaki araba kapısı, +v kuzeye (389. Sk.)
const KREM = '#e3c795', PAYE = '#b4603f', DAM = '#8e3a36', SACAK = '#9a3b33', TAS = '#c2b18c', BEYAZ = '#e8e4da';
const SUB = 1.2, KH = 3.2, SA = SUB + 4 * KH + 0.2;
const BATI = [[-27, 17], [-11.5, 17], [-11.5, -13], [-27, -13]], ORTA = [[-11.5, 5], [11, 5], [11, -13], [-11.5, -13]], DOGU = [[11, 18], [27, 18], [27, -13], [11, -13]];
const dunyaP = (P) => P.map(([u, v]) => W(u, v));
const TABAN = { ana: dunyaP(ORTA), bati: dunyaP(BATI), dogu: dunyaP(DOGU) };
const KAMPUS = [[927.8, 328.8], [1000, 344], [997, 393], [974, 396], [953, 394.5], [933, 395], [933, 386], [927.8, 384]];
const AVLU = [W(-11.4, 5), W(10.9, 5), W(10.9, 26), W(-11.4, 26)], GECIT = [[928.2, 330], [934.5, 331.5], [938, 346], [933, 377], [942, 381], [942, 392], [933.5, 392], [928.2, 383]];
const YOL = [G(0, 6.4), G(0, -3)];
const AGAC = [[996, 362, 1, 6], [995, 376, 0, 8], [981, 392, 1, 5]];
export const ALPARSLAN_YER = [{ x: 963, z: 367, r: 44 }];
export const alparslanBos = (x, z) => icinde(x, z, KAMPUS);
export function alparslanVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosAlparslan) return 0; const n = yerAc(sehir, 'alparslan', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, alparslanBos); duvarKes(sehir, alparslanBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(GECIT), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosAlparslan = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 16)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, cerceve: '#57585c', sove: BEYAZ };
  // parmaklıklı geniş pencere: camın önünde iki yatay demir
  const p = (F, s, h, w = 1.55, b = 1.75) => { tekPencere(B, F, s, y(h), w, b, pen); if (!B.mobil) for (const t of [0.35, 0.7]) parca(B, F, s - w / 2, s + w / 2, y(h + b * t), y(h + b * t + 0.04), '#45464a', 0.085, TIP.METAL); };
  const dizi = (F, a, b, adim = 3.1, katlar = [0, 1, 2, 3]) => { const n = Math.max(1, Math.floor((b - a) / adim)), d = (b - a) / n; for (let i = 0; i < n; i++) for (const k of katlar) p(F, a + d * (i + 0.5), SUB + k * KH + 0.95); };
  const blok = (P) => { const L = duvarlar(B, dunyaP(P), y(-1.5), SA + 1.5, KREM, { borusuz: true }); for (const F of L) { parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB - 0.05), TAS, 0.05, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.25), y(SA), BEYAZ, 0.05); } return L; };

  const B0 = blok(BATI), O0 = blok(ORTA), D0 = blok(DOGU);
  // yüz sırası: 0 güney, 1 doğu, 2 kuzey, 3 batı
  dizi(B0[0], 1, 14.5); dizi(B0[1], 0.6, 11.4); dizi(B0[2], 0.8, 14.7); dizi(B0[3], 1.5, 28.5, 3.6);
  dizi(D0[0], 1, 15); dizi(D0[3], 0.6, 12.4); dizi(D0[1], 1.5, 29.5, 3.6); dizi(D0[2], 0.8, 15.2);
  dizi(O0[2], 0.8, 21.7);
  kirma(B, W, [-27, -13, -11.5, 17], y(SA + 0.05), 0.7, 2.6, DAM, '#6e302d', BEYAZ);
  kirma(B, W, [-11.5, -13, 11, 5], y(SA + 0.02), 0.6, 2.4, DAM, '#6e302d', BEYAZ);
  kirma(B, W, [11, -13, 27, 18], y(SA + 0.07), 0.7, 2.6, DAM, '#6e302d', BEYAZ);

  // ---- orta yüz: giriş ----
  const ON = O0[0], S = (u) => u + 11.5;
  for (const u of [-9.4, -6.4, -3.75, -1.1, 1.55, 4.3, 7, 9.5]) for (const k of [1, 2, 3]) p(ON, S(u), SUB + k * KH + 0.95);
  for (const u of [-5, 3]) parca(B, ON, S(u) - 0.18, S(u) + 0.18, y(SUB + 3.9), y(SA - 0.25), PAYE, 0.07);
  for (const u of [-9.3, -6.4, 4.35, 7.05]) p(ON, S(u), SUB + 0.9, 1.9, 1.75);
  for (const [a, b] of [[-4.9, -3.6], [-2.25, -0.3], [0.45, 2.45]]) { camKapi(B, ON, S(a), S(b), y(SUB), y(SUB + 2.85), { cerceve: '#2e2f31', kanat: (b - a) / 2 }); parca(B, ON, S(a), S(b), y(SUB), y(SUB + 0.95), '#26272a', 0.09, TIP.METAL); }

  // ---- sahanlık, merdiven, sağda alçak duvar ----
  cokgen(B, [q(-10, 5, SUB), q(9.5, 5, SUB), q(9.5, 8.6, SUB), q(-10, 8.6, SUB)], '#a5a29a', UST, TIP.MERMER); yuruAlan(B, W, [-10, 5, 9.5, 8.65], y(SUB));
  for (const [a, b] of [[[-10, 8.6], [-7.2, 8.6]], [[2.8, 8.6], [9.5, 8.6]], [[9.5, 8.6], [9.5, 5]], [[-10, 5], [-10, 8.6]]]) { const F = yuz(W(...a), W(...b)); parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.12]); }
  merdiven(B, W, { u0: -7.2, u1: 2.8, v0: 8.6, ust: y(SUB), alt: B.Y(...W(-2, 11)), bas: 0.34, h: 0.165, renk: ['#98958d', '#908d85'], alin: '#78756f' });
  for (const u of [-7.35, 2.95]) { const F = yuz(W(u, 8.6), W(u, 10.9)), N = [F.P(0, y(-0.5)), F.P(F.L, y(-0.5)), F.P(F.L, y(0.3)), F.P(0, y(SUB + 0.3))]; for (const s of [-1, 1]) cokgen(B, N, BEYAZ, [W.U[0] * s, 0, W.U[1] * s]); B.boru(F.P(0, y(SUB + 0.33)), F.P(F.L, y(0.33)), 0.09, BEYAZ, { m: 4 }); B.engel.push([...F.a, ...F.b, 0.1]); }

  // ---- uzun sac saçak ve kalın ayaklar ----
  for (const u of [-9.4, -6.3, -3.1, 0, 3.1, 6.3, 9]) { const c = W(u, 7.9); B.boru([c[0], y(SUB), c[1]], [c[0], y(SUB + 3.15), c[1]], 0.28, PAYE, { m: 8 }); B.engel.push([...c, c[0] + 0.01, c[1], 0.3]); }
  cokgen(B, [q(-10.3, 5, SUB + 4.45), q(9.8, 5, SUB + 4.45), q(9.8, 8.7, SUB + 3.5), q(-10.3, 8.7, SUB + 3.5)], SACAK, UST, TIP.SAC);
  cokgen(B, [q(-10.3, 5, SUB + 3.15), q(9.8, 5, SUB + 3.15), q(9.8, 8.7, SUB + 3.15), q(-10.3, 8.7, SUB + 3.15)], BEYAZ, [0, -1, 0]);
  { const F = yuz(W(-10.3, 8.7), W(9.8, 8.7)); parca(B, F, 0, F.L, y(SUB + 3.15), y(SUB + 3.38), BEYAZ, 0); parca(B, F, 0, F.L, y(SUB + 3.38), y(SUB + 3.52), SACAK, 0.02);
    for (const [u, s] of [[-10.3, -1], [9.8, 1]]) cokgen(B, [q(u, 5, SUB + 3.15), q(u, 8.7, SUB + 3.15), q(u, 8.7, SUB + 3.5), q(u, 5, SUB + 4.45)], BEYAZ, [W.U[0] * s, 0, W.U[1] * s]); }
  // tabela: giriş katının üstünde, birinci kat ile ikinci kat pencereleri arasında
  LEV = { F: yuz(W(-7, 5), W(5, 5)), y: [y(SUB + 2 * KH + 0.05), y(SUB + 2 * KH + 0.85)] };
}

function avlu(B) {
  const T = { duvar: '#c2b18c', ust: '#d5c7a6', dh: 0.9, kal: 0.3, h: 1.8, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(-3.25, 0), ...KAMPUS.slice(1), KAMPUS[0]], T);
  for (const s of [-3.25, 3.25]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.5, g + 2.1, '#c2b18c', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.23]); }
  kanat(B, G(3.3, -0.35), G(3.45, -3.2)); kanat(B, G(-3.45, -3.2), G(-3.3, -0.35)); rampa(B, G, [-2.5, 2.5, -2.8, -5.75, -10]);
  bayrak(B, W(7, 14), 9, 1.3, 0.17);
}

const levhalar = () => [
  { F: LEV.F, s: [0, 12], y: LEV.y, o: 0.1, px: [1024, 72], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#8e2f2b'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.lineWidth = 4; g.beginPath(); g.arc(44, h / 2, 26, 0, 7); g.stroke(); yazi(g, 'PATNOS ALPARSLAN ANADOLU LİSESİ', 540, h / 2 + 2, 48, '#1b2f63', { en: w - 120 }); } },
];
export const alparslanKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_alparslan', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_alparslan', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const ALPARSLAN_OLCU = { TABAN, YURU: [[G(0, -3), [930.9, 345], [930.2, 368], [931, 381], [940, 386], W(-2.2, 19), W(-2.2, 11), W(-2.2, 7), W(-3, 6)]] };
