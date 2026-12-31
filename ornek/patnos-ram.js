// Patnos Rehberlik ve Araştırma Merkezi (502. Sk. No 7): kırmızı zemin katlı krem bina; uzun üç katlı kanat, yüksek çıkık bölüm ve tepede küçük kule (kodla çizim).
//   RAM_YER | ramVeri(sehir): dunyaKur'dan önce | ramBos(x, z) | ramKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: kuzeyden (14 Nisan Ortaokulu avlusu yönünden) çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-patnos/ram.jpg); yer ve taban uydudan (Bing, Esri) ve oyundaki bina kutusundan (±4 m).
// TAHMİN: binanın hangi bina olduğu, fotoğrafın kuzeyden çekildiği (kule batıda), ölçüler, güney, doğu ve batı yüzler, giriş kapısı, araba kapısı ve bahçe duvarı.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, ladin } from './okul-ortak.js';

const O = [-1184, 1144], ACI = 182, W = cerceve(O, ACI); // u batıya (fotoğrafta sağa), v kuzeye (kameraya)
const G = cerceve([-1213, 1141], 92); // batı telindeki araba kapısı, +v batıya (502. Sk.)
const KIRMIZI = '#96272a', KREM = '#e8ceac', BEYAZ = '#e9e6de', DAM = '#76333a', KOYU = '#5c262b', TAS = '#8d8578';
const SUB = 0.2, KH = 3.2, SK = SUB + 3 * KH + 0.3, SB = SK + 2; // kanat ve yüksek bölüm saçak altı
const KANAT = [[-17, 6], [0, 6], [0, -11], [-17, -11]];
const BOLUM = [[0, 9], [4.2, 9], [4.2, 8.2], [10, 8.2], [10, 9], [14.3, 9], [14.3, -11], [0, -11]];
const UC = [[14.3, 7.4], [17, 7.4], [17, -9], [14.3, -9]];
const dunyaP = (P) => P.map(([u, v]) => W(u, v));
const TABAN = { ana: dunyaP(KANAT), bolum: dunyaP(BOLUM), uc: dunyaP(UC) };
const KAMPUS = [[-1213, 1132], [-1162, 1132], [-1162, 1158], [-1196, 1158], [-1196, 1152.4], [-1215, 1150.6]];
const AVLU = [[-1212, 1133], [-1201.5, 1133], [-1201.5, 1150], [-1212, 1149.5]];
const YOL = [G(0, 7.6), G(0, -3)];
export const RAM_YER = [{ x: -1186, z: 1144, r: 34 }];
export const ramBos = (x, z) => icinde(x, z, KAMPUS);
export function ramVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosRam) return 0; const n = yerAc(sehir, 'ram', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, ramBos); duvarKes(sehir, ramBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosRam = true; return n;
}

function yapi(B) {
  const zt = B.Y(...W(0, 10)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, cerceve: BEYAZ, sove: BEYAZ };
  const p = (F, s, h, w = 1.15, b = 1.7) => { parca(B, F, s - w / 2 - 0.14, s + w / 2 + 0.14, y(h - 0.14), y(h + b + 0.14), BEYAZ, 0.03); tekPencere(B, F, s, y(h), w, b, pen); };
  const dizi = (F, a, b, n, katlar = [0, 1, 2], w, hh) => { const d = (b - a) / n; for (let i = 0; i < n; i++) for (const k of katlar) p(F, a + d * (i + 0.5), SUB + k * KH + 0.85, w, hh); };
  const blok = (P, h) => { const L = duvarlar(B, dunyaP(P), y(-1.5), h + 1.5, KREM, { borusuz: true }); for (const F of L) parca(B, F, -0.02, F.L + 0.02, y(-1.5), y(SUB + KH), KIRMIZI, 0.02); return L; };
  // köşelerde beyaz taş dişler
  const dis = (u, v, ust) => { for (let h = 0.2, i = 0; h < ust - 0.4; h += 0.45, i++) B.kutu(...W(u, v), i % 2 ? 0.14 : 0.24, i % 2 ? 0.14 : 0.24, y(h), y(h + 0.32), BEYAZ, { U: W.U, alt: true }); };

  // ---- uzun kanat (fotoğrafta solda) ----
  const K = blok(KANAT, SK);
  dizi(K[0], 0.4, 16.6, 10, [0, 1, 2], 1.05, 1.75); dizi(K[2], 1, 16, 7); dizi(K[3], 1, 16, 5);
  kirma(B, W, [-17, -11, 1, 6], y(SK + 0.05), 0.8, 2.0, DAM, KOYU, KREM);
  { const c = W(-10, -2); B.kutu(...c, 0.5, 0.35, y(SK + 1), y(SK + 2.6), '#c9b69a', { U: W.U }); }

  // ---- yüksek çıkık bölüm ----
  const L = blok(BOLUM, SB);
  // yüzler: 0 sol ayak, 2 orta girinti, 4 sağ ayak
  for (const h of [1.7, 5.2, 9.3]) p(L[0], 2.1, h, 1.1, 1.75);
  for (const h of [1.7, 5.2, 9.3]) p(L[4], 2.2, h, 1.2, 1.75);
  { const F = L[2]; parca(B, F, 0, F.L, y(-1), y(SUB + KH), KREM, 0.04); dizi(F, 0.5, 5.3, 3, [1, 2], 1.1, 2); camKapi(B, F, 0.6, 1.9, y(SUB), y(SUB + 2.6), { kanat: 0.65 }); camKapi(B, F, 2.2, 3.6, y(SUB), y(SUB + 2.6), { kanat: 0.7 }); camKapi(B, F, 3.9, 5.2, y(SUB), y(SUB + 2.6), { kanat: 0.65 }); }
  dizi(L[5], 2, 18, 6); dizi(L[6], 1, 13, 5);
  for (const [u, v] of [[0, 9], [4.2, 9], [10, 9], [14.3, 9]]) dis(u, v, SB);
  kirma(B, W, [0, -11, 14.3, 9], y(SB + 0.05), 0.9, 1.7, DAM, KOYU, KREM);
  blok(UC, SB - 1.3); dis(17, 7.4, SB - 1.3); kirma(B, W, [14.6, -9, 17, 7.4], y(SB - 1.25), 0.55, 0.9, DAM, KOYU, KREM);

  // ---- tepedeki küçük kule ve yanındaki yükseltilmiş dam ----
  { const P = [[4, 6.6], [10.2, 6.6], [10.2, 0.4], [4, 0.4]], T = duvarlar(B, dunyaP(P), y(SB), 4.3, KREM, { borusuz: true }); B.engel.length -= 4;
    for (const s of [1.55, 3.1, 4.65]) { p(T[0], s, SB + 2.15, 0.95, 1.5); } for (const i of [1, 3]) p(T[i], 3.1, SB + 2.15, 0.95, 1.5);
    kirma(B, W, [4, 0.4, 10.2, 6.6], y(SB + 4.35), 1.1, 1.3, DAM, KOYU, KREM);
    B.kutu(...W(2, 2), 2, 3.6, y(SB), y(SB + 2.3), KREM, { U: W.U, ust: false }); kirma(B, W, [0, -1.6, 4, 5.6], y(SB + 2.35), 0.7, 0.8, DAM, KOYU, KREM); }

  // ---- kanadın önündeki alçak sac sundurma ----
  cokgen(B, [q(-17, 6, 2.5), q(-9.5, 6, 2.5), q(-9.5, 8.6, 2.05), q(-17, 8.6, 2.05)], '#7d3f3c', [0, 1, 0], TIP.SAC);
  cokgen(B, [q(-17, 6, 2.45), q(-9.5, 6, 2.45), q(-9.5, 8.6, 2.0), q(-17, 8.6, 2.0)], '#55312f', [0, -1, 0]);
  for (const u of [-16.8, -13.2, -9.7]) { const a = W(u, 8.45); B.boru([a[0], y(-0.4), a[1]], [a[0], y(2.05), a[1]], 0.05, '#4a4d50', { m: 4 }); B.engel.push([...a, a[0] + 0.01, a[1], 0.08]); }
}

function avlu(B) {
  const T = { duvar: '#a49c8d', ust: '#c4bcac', dh: 1.0, kal: 0.3, h: 1.1, demir: '#3a3f44', adim: 3, ayak: { yari: 0.2, h: 1.35, renk: '#b3ab9c' }, ince: false };
  tel(B, [G(-3.35, 0), [-1213, 1132.2], [-1201.6, 1132.2]], T);
  tel(B, [G(3.35, 0), [-1215, 1150.6], [-1196, 1152.4], [-1196, 1158], [-1162, 1158], [-1162, 1132.5]], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, TAS, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(3.8, -3.1)); kanat(B, G(-3.8, -3.1), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  for (const x of [-1168, -1176]) ladin(B, [x, 1155.8], 4.2);
}

export const ramKur = (zemin, { mobil = false } = {}) => bolumKur('patnos_ram', [['ram', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil);
export const RAM_OLCU = { TABAN, YURU: [[G(0, -3), [-1204, 1136], [-1200, 1133.1], [-1196, 1133.1], W(7.1, 10.7)], [G(0, -3), [-1204, 1146], [-1203, 1150]]] };
