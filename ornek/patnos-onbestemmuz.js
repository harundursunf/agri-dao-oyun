// 15 Temmuz Şehitleri Anadolu İmam Hatip Lisesi (Patnos): Taha Yasin Biçer okuluyla aynı tip proje, 180° dönük; krem pembe duvar, hardal sarısı giriş (kodla çizim).
//   ONBESTEMMUZ_YER | onbestemmuzVeri(sehir): dunyaKur'dan önce | onbestemmuzBos(x, z) | onbestemmuzKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: giriş ve köşenin fotoğrafı (iletisim/kurumlar/foto-patnos/onbestemmuz.jpg), kanat düzeni için onbestemmuz.jpg; yer ve taban uydudan (±3 m).
// TAHMİN: iki imam hatip binasından hangisinin hangisi olduğu (Bakanlık noktasına göre), kanatlar, revak, arka yüzler, merdiven, araba kapısı (kuzeyde bulvardan), çit, ağaçlar.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, cokgen, duzlem, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, korkuluk, kemer, kemerDelik, kemerIc, kemerSerit } from './okul-ortak.js';

const O = [-1256.5, -475], ACI = 192, W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // u batıya, v kuzeye
const H = cerceve(W(-13, -13), ACI + 135); // pahlı giriş yüzü (güneydoğuya): u fotoğrafta sağa, +v avluya
const G = cerceve([-1185, -492.3], 194.5); // kuzeydeki araba kapısı, +v bulvara
const DUVAR = '#c9ad99', KANAT = '#cdb39f', REVAK = '#c6ab97', PORT = '#9c8440', SOVE = '#7a5c3a', BEYAZ = '#e2e1dc', DAM = '#733a37', TAS = '#8a8377', KOYU = '#2a2624';
const SUB = 1.6, KH = 3.2, KS = SUB + 4 * KH, HL = 15.6, HC = 18.4, HA = 20.8, D = 2.2; // subasman, kat, kanat saçağı, köşenin alçak/pah/tepe kotu, revak derinliği
const PL = [[-55, 3 - D], [-17, 3 - D], [-17, -9], [-9, -17], [5 - D, -17], [5 - D, -55], [18, -55], [18, 17], [-17, 17], [-17, 16], [-55, 16]];
const TERAS = [-7.6, 0, 7.6, 4];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(H, TERAS) };
const KAMPUS = [[-1283, -508.5], [-1177, -491], [-1180, -476], [-1190, -455], [-1212, -425], [-1222, -400.5], [-1262, -409], [-1293, -417], [-1296, -445], [-1293, -470], [-1290, -490]];
const AVLU = [[-1268, -452], [-1243, -461], [-1236, -468], [-1196, -464], [-1190, -490], [-1181, -490], [-1183, -475], [-1214, -426], [-1226, -410], [-1266, -418]];
const YOL = [[-1180.6, -508.7], G(0, -3)];
const AGAC = [[-1287, -452, 1, 5], [-1286, -476, 2, 4.4], [-1286, -430, 1, 5.5], [-1223, -420, 1, 4.6], [-1229, -412, 2, 4], [-1191, -468, 3, 3.4]];
export const ONBESTEMMUZ_YER = [{ x: -1240, z: -462, r: 75 }];
export const onbestemmuzBos = (x, z) => x > -1300 && x < -1170 && z > -512 && z < -398 && icinde(x, z, KAMPUS);
export function onbestemmuzVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosOnbestemmuz) return 0; const n = yerAc(sehir, 'onbestemmuz', TABAN, { sil: [[-1256, -474], [-1217, -478], [-1277, -436]], temiz: [KAMPUS] }); duvarAyikla(sehir, onbestemmuzBos); duvarKes(sehir, onbestemmuzBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosOnbestemmuz = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...H(0, 9)), y = (h) => zt + h, ince = !B.mobil, nk = ince ? 3 : 1;
  const q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const yz = (a, b) => yuz(W(...a), W(...b));
  const duv = (P, h, renk) => duvarlar(B, P.map((p) => W(...p)), y(0), h, renk, { borusuz: true });
  const pen = { stil: 1, sove: SOVE }, PW = 1.2, PH = 1.8;
  // kemerli pencere (beyaz söveli); s yüz boyunca, h döşemeden alt kot
  const kp = (F, s, h, o = 0.05) => { const N = kemer(s - PW / 2, s + PW / 2, y(h), y(h + PH - 0.5), 0.5, { n: ince ? 2 : 1 }); tekPencere(B, F, s, y(h), PW, PH, { stil: 1, N, o }); if (ince) kemerSerit(B, F, N, 0.16, SOVE, o + 0.03, { alt: false }); };
  const taban = (F, o = 0.04) => parca(B, F, -o, F.L + o, y(-1.6), y(SUB), TAS, o, TIP.TAS);
  const iz = (F, kat, n = Math.floor(F.L / 2.6)) => izgara(B, F, { ...pen, n, pay: (F.L - n * 2.6) / 2, P: 2.6, kat, kh: KH, w: PW, h: PH, alt: SUB + 0.9 });

  // ---- köşe bloğu ----
  const L = duv([[-17, 17], [18, 17], [18, -17], [-9, -17], [-17, -9]], HL, DUVAR);
  iz(L[0], 5); iz(L[1], 5);
  for (const F of [L[0], L[1]]) taban(F);
  const KUZ = L[2], PAH = L[3], BAT = yz([-17, -9], [-17, 17]);
  taban(yz([5, -17], [-9, -17])); taban(PAH); taban(yz([-17, -9], [-17, 3]));
  // alçak kotun üstündeki eğik duvarlar ve üçgen alınlık
  cokgen(B, [q(5, -17, HL), q(-9, -17, HL), q(-9, -17, HC)], DUVAR, KUZ.n);
  cokgen(B, [PAH.P(0, y(HL)), PAH.P(PAH.L, y(HL)), PAH.P(PAH.L, y(HC)), PAH.P(PAH.L / 2, y(HA)), PAH.P(0, y(HC))], DUVAR, PAH.n);
  cokgen(B, [q(-17, -9, HL), q(-17, 3, HL), q(-17, -9, HC)], DUVAR, BAT.n);
  const tepe = (t) => HL + (HC - HL) * t; // eğik duvarın t oranındaki kotu (1: paha yakın uç)
  for (let k = 0; k < 5; k++) { const h = SUB + 0.9 + k * KH;
    for (const u of [-7.2, -4.2, -1.2, 1.8]) if (h + PH + 0.15 < tepe((5 - u) / 14)) kp(KUZ, 18 - u, h);
    for (const v of [-7, -4.2, -1.4, 1.4]) if (h + PH + 0.15 < tepe((3 - v) / 12)) kp(BAT, v + 9, h);
    if (k >= 3) for (const s of [-1.1, 1.1]) kp(PAH, PAH.L / 2 + s, h);
  }
  // çatı: alınlıktan arkaya inen iki yüzey, avlu yanlarında geniş beyaz saçak
  { const o = [0, 0, HA], P = [[5, -17.8, HL], [-9.35, -17.8, HC], [-13.7, -13.7, HA], [-17.8, -9.35, HC], [-17.8, 3, HL]], C = [...P, [-17.8, 17.7, HL], [18.7, 17.7, HL], [18.7, -17.8, HL]], n = (p) => q(p[0], p[1], p[2] + 0.25);
    C.forEach((a, i) => duzlem(B, [n(o), n(a), n(C[(i + 1) % C.length])], DAM, UST));
    const IC = [[5, -17, HL], [-9, -17, HC], [-13, -13, HA], [-17, -9, HC], [-17, 3, HL]];
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1], F = yz([a[0], a[1]], [b[0], b[1]]), dis = [-F.n[0], 0, -F.n[2]];
      const on = [KUZ, PAH, PAH, BAT][i].n;
      cokgen(B, [q(a[0], a[1], a[2] - 0.35), q(b[0], b[1], b[2] - 0.35), q(b[0], b[1], b[2] + 0.12), q(a[0], a[1], a[2] + 0.12)], BEYAZ, on);
      cokgen(B, [q(a[0], a[1], a[2] + 0.12), q(b[0], b[1], b[2] + 0.12), q(b[0], b[1], b[2] + 0.3), q(a[0], a[1], a[2] + 0.3)], DAM, on);
      cokgen(B, [q(a[0], a[1], a[2] - 0.35), q(b[0], b[1], b[2] - 0.35), q(IC[i + 1][0], IC[i + 1][1], IC[i + 1][2] - 0.35), q(IC[i][0], IC[i][1], IC[i][2] - 0.35)], '#cfcec9', ALT); }
    B.kutu(...W(6, -12), 0.5, 0.5, y(HL), y(HA + 1.2), '#8d8880', { U: W.U, ustRenk: '#3d3a38' }); }

  // ---- kanatlar ----
  const BK = duv([[-55, 16], [-17, 16], [-17, 3], [-55, 3]], KS, KANAT), KK = duv([[5, -17], [18, -17], [18, -55], [5, -55]], KS, KANAT);
  for (const F of [BK[0], BK[3], KK[1], KK[2]]) { iz(F, 4); taban(F); }
  iz(BK[2], 1); iz(KK[3], 1);
  [[-55, 3, -17, 16], [5, -55, 18, -17]].forEach((r, i) => kirma(B, W, r, y(KS + 0.2 + i * 0.01), 0.75, 2.4, DAM, '#5a2e2b'));
  // avluya bakan yüzler: üç kat kemerli pencere, ortadaki katta kırmızı şapkalı çıkma
  [[BK[2], 17.5], [KK[3], 20.5]].forEach(([F, sc]) => {
    const n = 15, p = F.L / n;
    for (let k = 1; k < 4; k++) for (let j = 0; j < n; j++) { const s = p * (j + 0.5); if (k === 2 && Math.abs(s - sc) < 3.6) continue; kp(F, s, SUB + 0.9 + k * KH); }
    const a = sc - 3, b = sc + 3, o = 0.9, h0 = SUB + 2 * KH + 0.15, h1 = h0 + 3;
    const ON = yuz([F.P(a, 0, o)[0], F.P(a, 0, o)[2]], [F.P(b, 0, o)[0], F.P(b, 0, o)[2]]);
    parca(B, ON, 0, ON.L, y(h0), y(h1), KANAT, 0); parca(B, ON, -0.03, ON.L + 0.03, y(h0), y(h0 + 0.6), BEYAZ, 0.02);
    for (const s of [a, b]) cokgen(B, [F.P(s, y(h0), 0), F.P(s, y(h0), o), F.P(s, y(h1), o), F.P(s, y(h1), 0)], REVAK, [F.d[0] * (s === a ? -1 : 1), 0, F.d[1] * (s === a ? -1 : 1)]);
    cokgen(B, [F.P(a, y(h0), 0), F.P(b, y(h0), 0), F.P(b, y(h0), o), F.P(a, y(h0), o)], '#8d8a83', ALT);
    duzlem(B, [F.P(a - 0.3, y(h1), o + 0.35), F.P(b + 0.3, y(h1), o + 0.35), F.P(b + 0.3, y(h1 + 0.55), 0), F.P(a - 0.3, y(h1 + 0.55), 0)], DAM, UST);
    parca(B, ON, -0.3, ON.L + 0.3, y(h1 - 0.12), y(h1 + 0.02), DAM, 0.34);
    for (const s of [1.7, 4.3]) kp(ON, s, h0 + 0.8);
  });
  // revak: taş subasman, kemerler, demir parmaklık, kırmızı sundurma
  for (const [F, A] of [[BK[2], yz([-17, 3 - D], [-55, 3 - D])], [KK[3], yz([5 - D, -55], [5 - D, -17])]]) {
    const n = 10, p = A.L / n;
    parca(B, A, 0, A.L, y(-1.6), y(SUB), TAS, 0, TIP.TAS);
    for (let j = 0; j < n; j++) { const s = p * j, N = kemer(s + 0.4, s + p - 0.4, y(SUB), y(SUB + 1.45), 1.25, { n: ince ? 4 : 2 }); kemerDelik(B, A, [s, s + p], [y(SUB), y(SUB + 3.1)], N, REVAK); if (ince) kemerIc(B, A, N, -0.45, 0, BEYAZ); }
    cokgen(B, [A.P(0, y(SUB), 0), A.P(A.L, y(SUB), 0), A.P(A.L, y(SUB), -D), A.P(0, y(SUB), -D)], '#a9a39a', UST);
    cokgen(B, [A.P(0, y(SUB + 3.1), 0), A.P(A.L, y(SUB + 3.1), 0), A.P(A.L, y(SUB + 3.1), -D), A.P(0, y(SUB + 3.1), -D)], '#8f8a83', ALT);
    duzlem(B, [A.P(0, y(SUB + 3.15), 0.6), A.P(A.L, y(SUB + 3.15), 0.6), A.P(A.L, y(SUB + 4), -D), A.P(0, y(SUB + 4), -D)], DAM, UST);
    parca(B, A, 0, A.L, y(SUB + 2.95), y(SUB + 3.17), DAM, 0.6);
    for (const s of [0, A.L]) cokgen(B, [A.P(s, y(-1.6), 0), A.P(s, y(-1.6), -D), A.P(s, y(SUB + 4), -D), A.P(s, y(SUB + 3.1), 0)], REVAK, [A.d[0] * (s ? 1 : -1), 0, A.d[1] * (s ? 1 : -1)]);
    korkuluk(B, [A.P(0.1, y(SUB), -0.2), A.P(A.L - 0.1, y(SUB), -0.2)], { h: 1, renk: '#24272a', adim: ince ? 0.6 : 8, bar: ince ? [0.2, 1] : [1], engel: false });
    B.engel.push([A.a[0], A.a[1], A.b[0], A.b[1], 0.2]);
  }

  // ---- giriş saçağı (H çerçevesi) ----
  const h3 = (u, v, h) => { const w = H(u, v); return [w[0], y(h), w[1]]; };
  const ON = yuz(H(-7.6, 4), H(7.6, 4)), S = (u) => u + 7.6;
  { const N = kemer(S(-3.5), S(3.5), y(SUB), y(SUB + 5), 3.2, { sivri: true, n: ince ? 6 : 3 }); kemerDelik(B, ON, [S(-4.4), S(4.4)], [y(SUB), y(SUB + 9.8)], N, PORT); kemerIc(B, ON, N, -0.5, 0, BEYAZ); }
  for (const t of [-1, 1]) {
    const a = t < 0 ? -7.6 : 4.4, b = a + 3.2, dis = t * 7.6, ic = t * 4.4;
    const N = kemer(S(a + 0.35), S(b - 0.35), y(SUB + 4.4), y(SUB + 6.3), 1.4, { n: ince ? 4 : 2 }); kemerDelik(B, ON, [S(a), S(b)], [y(SUB + 4.4), y(SUB + 7.9)], N, PORT); if (ince) kemerIc(B, ON, N, -0.4, 0, BEYAZ);
    parca(B, ON, S(a), S(b), y(SUB + 3.5), y(SUB + 4.4), PORT, 0);
    // eğik kırmızı kenarlı üst
    cokgen(B, [h3(dis, 4, SUB + 7.9), h3(ic, 4, SUB + 7.9), h3(ic, 4, SUB + 9.3), h3(dis, 4, SUB + 8.3)], PORT, ON.n);
    duzlem(B, [h3(dis + t * 0.3, 4.4, SUB + 8.3), h3(ic, 4.4, SUB + 9.35), h3(ic, -2, SUB + 9.35), h3(dis + t * 0.3, -2, SUB + 8.3)], DAM, UST);
    cokgen(B, [h3(dis + t * 0.3, 4.4, SUB + 8.1), h3(ic, 4.4, SUB + 9.15), h3(ic, 4.4, SUB + 9.35), h3(dis + t * 0.3, 4.4, SUB + 8.3)], DAM, ON.n);
    const Y = t < 0 ? yuz(H(-7.6, -2), H(-7.6, 4)) : yuz(H(7.6, 4), H(7.6, -2));
    parca(B, Y, 0, Y.L, y(SUB + 3.5), y(SUB + 4.4), PORT, 0); parca(B, Y, 0, Y.L, y(SUB + 7.2), y(SUB + 8.3), PORT, 0); parca(B, Y, 0, Y.L, y(-1.6), y(SUB), TAS, 0.01, TIP.TAS);
    cokgen(B, [h3(dis, -2, SUB + 3.5), h3(ic, -2, SUB + 3.5), h3(ic, 4, SUB + 3.5), h3(dis, 4, SUB + 3.5)], '#b4aea5', ALT);
    B.kutu(...H(t * 7.4, 3.8), 0.22, 0.22, y(SUB), y(SUB + 7.9), PORT, { U: H.U, ust: false });
    B.kutu(...H(t * 3.95, 3.8), 0.45, 0.3, y(SUB), y(SUB + 5), TAS, { U: H.U, ust: false });
    parca(B, ON, S(t < 0 ? -4.4 : 3.5), S(t < 0 ? -3.5 : 4.4), y(SUB), y(SUB + 5), TAS, 0.05, TIP.TAS);
    B.engel.push([...H(t * 3.95, 3.5), ...H(t * 3.95, 4.1), 0.45]);
    korkuluk(B, [h3(t * 4.45, 3.85, SUB), h3(t * 7.45, 3.85, SUB), h3(t * 7.45, -1.9, SUB)], { h: 1, renk: '#24272a', adim: ince ? 0.6 : 6, bar: ince ? [0.2, 1] : [1] });
    parca(B, ON, S(t < 0 ? -7.6 : 4.2), S(t < 0 ? -4.2 : 7.6), y(-1.6), y(SUB), TAS, 0.02, TIP.TAS);
  }
  cokgen(B, [h3(-4.4, 0, SUB + 9.8), h3(4.4, 0, SUB + 9.8), h3(4.4, 4, SUB + 9.8), h3(-4.4, 4, SUB + 9.8)], '#77736d', UST);
  cokgen(B, [h3(-4.4, 0, SUB + 8.3), h3(4.4, 0, SUB + 8.3), h3(4.4, 3.95, SUB + 8.3), h3(-4.4, 3.95, SUB + 8.3)], '#8d8982', ALT);
  for (const t of [-1, 1]) cokgen(B, [h3(t * 4.4, 0, SUB + 7.9), h3(t * 4.4, 4, SUB + 7.9), h3(t * 4.4, 4, SUB + 9.8), h3(t * 4.4, 0, SUB + 9.8)], PORT, [H.U[0] * t, 0, H.U[1] * t]);
  LEV = { F: ON, y: [y(SUB + 8.4), y(SUB + 9.65)] };
  cokgen(B, [h3(-7.6, 0, SUB), h3(7.6, 0, SUB), h3(7.6, 4, SUB), h3(-7.6, 4, SUB)], '#b9b3a8', UST, TIP.MERMER); yuruAlan(B, H, [-7.6, 0, 7.6, 4.05], y(SUB));
  // kahverengi giriş kapısı, üstünde pencere
  { const c = PAH.L / 2; camKapi(B, PAH, c - 1.8, c + 1.8, y(SUB), y(SUB + 2.9), { cerceve: '#3b2b20', kanat: 0.9, o: 0.06 }); parca(B, PAH, c - 1.8, c + 1.8, y(SUB), y(SUB + 1), '#4a3426', 0.08, TIP.PVC);
    parca(B, PAH, c - 1.2, c + 1.2, y(SUB + 4.5), y(SUB + 6), KOYU, 0.07, TIP.PVC); parca(B, PAH, c - 1.05, c + 1.05, y(SUB + 4.65), y(SUB + 5.85), '#5f707a', 0.09, TIP.PVC); parca(B, PAH, c - 0.04, c + 0.04, y(SUB + 4.6), y(SUB + 5.9), KOYU, 0.1, TIP.PVC); }
  // geniş merdiven, iki yanında taş duvar
  const dip = B.Y(...H(0, 7.8)), m = merdiven(B, H, { u0: -4.2, u1: 4.2, v0: 4, ust: y(SUB), alt: dip, bas: 0.36, h: 0.165, renk: ['#b5b0a6', '#aaa59b'], alin: '#8d887f' }), son = m.uc + 0.35;
  for (const t of [-1, 1]) { const u0 = t < 0 ? -4.6 : 4.2; prizma(B, H, [[3.98, dip - 0.6], [son + 0.1, dip - 0.6], [son + 0.1, dip + 0.35], [3.98, y(SUB + 0.15)]], u0, u0 + 0.4, TAS, { ust: '#b9b3a8' }); B.engel.push([...H(u0 + 0.2, 4), ...H(u0 + 0.2, son + 0.1), 0.2]);
    if (ince) { const a = h3(u0 + 0.2, 4, SUB + 1), b = [H(u0 + 0.2, son)[0], dip + 1.1, H(u0 + 0.2, son)[1]]; B.boru(a, b, 0.04, '#24272a', { m: 4 }); B.boru([b[0], dip + 0.2, b[2]], b, 0.035, '#24272a', { m: 4 }); } }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: TAS, ust: '#b9b3a8', dh: 0.6, kal: 0.26, h: 1.7, demir: '#2f3336', adim: 3.4, ince: false };
  const K = KAMPUS;
  tel(B, [G(-3.4, 0), ...K.slice(1), K[0], G(3.4, 0)], T);
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, TAS, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.55, -0.32), G(6.2, -0.5), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.2, -0.5), G(-3.55, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.75, 2.75, -2.8, -5.75, -10]);
  // bayrak direği: merdivenin sağında
  { const p = H(6.2, 6.5), g = B.Y(...p); B.kutu(...p, 0.4, 0.4, g - 0.2, g + 0.3, '#cfcac0', { U: H.U }); bayrak(B, p, 8.5, 0.9, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.45]); }
}

const levhalar = () => [
  { F: LEV.F, s: [2.9, 12.3], y: [LEV.y[0], LEV.y[1] + 0.12], o: 0.09, px: [1024, 160], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d0682f', 0, 0, w, h); dolgu(g, '#eef0ee', 16, 12, w - 32, h - 24); g.strokeStyle = '#a8453a'; g.lineWidth = 5; g.beginPath(); g.arc(96, h / 2, 56, 0, 7); g.stroke(); const r = '#17191c', en = w - 210, o = { en, hiza: 'left' }; yazi(g, 'AĞRI / PATNOS', 172, 44, 34, r, o); yazi(g, '15 TEMMUZ ŞEHİTLERİ ANADOLU İMAM HATİP LİSESİ', 172, 91, 42, r, o); yazi(g, 'FEN VE SOSYAL BİLİMLER PROJE OKULU', 172, 136, 38, r, o); } },
];
export const onbestemmuzKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_onbestemmuz', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_onbestemmuz', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const ONBESTEMMUZ_OLCU = { TABAN, YURU: [[[-1185.5, -488], [-1192, -470], [-1202, -459], [-1222, -455], H(0, 11), H(0, 2)], [H(0, 2), H(6, 2)], [H(0, 2), H(-6, 2)]] };
