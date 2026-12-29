// Patnos Özel Eğitim Uygulama Okulu (703. Sk.): kırmızı damlı üç bölümlü, avluya (batıya) açık U; altı kiremit, üstü krem iki katlı okul (kodla çizim).
//   OZELEGITIM_YER | ozelegitimVeri(sehir): dunyaKur'dan önce | ozelegitimBos(x, z) | ozelegitimKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş iki fotoğraf (iletisim/kurumlar/foto-patnos/ozelegitim.jpg, -2.jpg); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutularından (±3 m).
// TAHMİN: ölçüler, arka ve dış yan yüzler, bağlantı bölümleri, rampanın eğimi, bahçe çiti, araba kapısının yeri, tabelanın güncel hâli (geniş fotoğraftaki yeşil "OKULU").
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1195.5, 2219], ACI = 84, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-1250, 2191], 174); // kuzey çitindeki araba kapısı, +v kuzeye (toprak sokağa)
const ALT_R = '#7a453d', UST_R = '#dcc4b0', DAM = '#83393a', KOYU = '#5f302d', TAS = '#857b6c', BEYAZ = '#e6e2d8';
const SUB = 1.2, KH = 3.4, SA = SUB + 2 * KH + 0.3;
// yüz sırası: köşeden köşeye; kanatların avluya bakan iç köşesi iki kat boyu açık giriş
const ORTA = [[-13, 9], [13, 9], [13, -11], [-13, -11]];
const KUZEY = [[-33, 29], [-23, 29], [-23, 23], [-17, 23], [-17, -6], [-33, -6]];
const GUNEY = [[18, 21], [24, 21], [24, 27], [33, 27], [33, -7], [18, -7]];
const BAGK = [[-17, 2], [-13, 2], [-13, -6], [-17, -6]], BAGG = [[13, 2], [18, 2], [18, -6], [13, -6]];
const dunyaP = (P) => P.map(([u, v]) => W(u, v));
const TABAN = { ana: dunyaP(ORTA), kuzey: dunyaP(KUZEY), guney: dunyaP(GUNEY), bagk: dunyaP(BAGK), bagg: dunyaP(BAGG) };
const KAMPUS = [[-1255, 2191], [-1241.6, 2189.9], [-1224, 2186.6], [-1191, 2181.8], [-1183.5, 2184], [-1179.5, 2253], [-1255, 2257]];
const AVLU = [[-1253, 2192.5], [-1226, 2189.5], [-1209, 2208], [-1209, 2236], [-1224, 2254], [-1253, 2254]];
const YOL = [G(0, 4.8), G(0, -3)];
const AGAC = [[-1252.5, 2214, 0, 9], [-1252.5, 2227, 2, 6], [-1252.5, 2242, 0, 8], [-1240, 2253, 1, 5]];
export const OZELEGITIM_YER = [{ x: -1212, z: 2220, r: 48 }];
export const ozelegitimBos = (x, z) => icinde(x, z, KAMPUS);
export function ozelegitimVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosOzelegitim) return 0; const n = yerAc(sehir, 'ozelegitim', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, ozelegitimBos); duvarKes(sehir, ozelegitimBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosOzelegitim = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 20)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, cerceve: '#e8eae9', sove: BEYAZ };
  const pencere = (F, s) => { for (let k = 0; k < 2; k++) tekPencere(B, F, s, y(SUB + k * KH + 0.95), 0.8, 1.6, pen); };
  // iki renkli duvar: altta taş kaide, birinci kat kiremit, üstü krem, arada beyaz kuşak
  const blok = (P, h = SA) => {
    const L = duvarlar(B, dunyaP(P), y(-1.5), h + 1.5, UST_R, { borusuz: true });
    for (const F of L) { parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB - 0.05), TAS, 0.05, TIP.TAS); parca(B, F, -0.02, F.L + 0.02, y(SUB - 0.05), y(SUB + KH), ALT_R, 0.025); parca(B, F, -0.04, F.L + 0.04, y(SUB + KH), y(SUB + KH + 0.14), BEYAZ, 0.055); }
    return L;
  };
  const dizi = (F, a, b, adim = 2.6) => { const n = Math.max(1, Math.floor((b - a) / adim)), p = (b - a) / n; for (let i = 0; i < n; i++) pencere(F, a + p * (i + 0.5)); };

  // ---- orta bölüm ----
  const L = blok(ORTA), ON = L[0];
  for (let i = 0; i < 6; i++) { const s = 0.9 + i * 1.33; pencere(ON, s); pencere(ON, 26 - s); }
  dizi(L[1], 1, 11); dizi(L[2], 1, 25); dizi(L[3], 9, 19);
  kirma(B, W, [-13, -11, 13, 9], y(SA + 0.05), 0.6, 2.0, DAM, KOYU, BEYAZ);
  for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-12, -6] : [6, 12]; B.kutu(...W((a + b) / 2, -2), 3, 3.8, y(SA + 0.4), y(SA + 2.75), ALT_R, { U: W.U, ust: false }); kirma(B, W, [a, -5.8, b, 1.8], y(SA + 2.8), 0.5, 1.0, DAM, KOYU, BEYAZ); }
  { const p = W(12, 4); B.kutu(...p, 0.55, 0.55, y(SA), y(SA + 3.1), UST_R, { U: W.U }); B.kutu(...p, 0.75, 0.75, y(SA + 3.35), y(SA + 3.5), '#33302e', { U: W.U, alt: true }); }

  // ---- orta giriş: çıkık bölüm, balkon, üçgen alınlık ----
  { const P = [[-4.7, 10.3], [4.7, 10.3]], F = yuz(W(...P[0]), W(...P[1])), l = F.L;
    for (const [a, b] of [[[-4.7, 9], [-4.7, 10.3]], [[4.7, 10.3], [4.7, 9]]]) { const K = yuz(W(...a), W(...b)); parca(B, K, 0, K.L, y(SUB), y(SUB + KH), ALT_R, 0); parca(B, K, 0, K.L, y(SUB + KH), y(SA), UST_R, 0); B.engel.push([...K.a, ...K.b, 0.12]); }
    parca(B, F, 0, l, y(SUB), y(SUB + KH + 0.2), ALT_R, 0); parca(B, F, 0, l, y(SUB + KH + 0.2), y(SA), BEYAZ, 0); B.engel.push([...F.a, ...F.b, 0.12]);
    camKapi(B, F, 0.45, 2.95, y(SUB + 0.75), y(SUB + 2.75), { kanat: 0.82 }); camKapi(B, F, 3.55, 5.85, y(SUB), y(SUB + 2.75), { cerceve: '#6f6a60', kanat: 1.1 }); camKapi(B, F, 6.45, 8.95, y(SUB + 0.75), y(SUB + 2.75), { kanat: 0.82 });
    for (const [a, b] of [[0.45, 2.95], [6.45, 8.95]]) parca(B, F, a, b, y(SUB + 0.05), y(SUB + 0.72), BEYAZ, 0.05);
    // üst kat: gölgeli balkon içi ve beyaz dikmeler
    parca(B, F, 0.3, l - 0.3, y(SUB + KH + 1.1), y(SA - 0.2), '#8d8176', 0.02); for (const [a, b] of [[0.7, 2.8], [3.6, 5.8], [6.6, 8.7]]) camKapi(B, F, a, b, y(SUB + KH + 1.25), y(SUB + KH + 2.55), { kanat: 0.75, o: 0.05 });
    for (const s of [0.15, 3.15, 6.25, 9.25]) parca(B, F, s - 0.18, s + 0.18, y(SUB + KH + 0.2), y(SA), BEYAZ, 0.09);
    for (const s of [3.25, 6.15]) parca(B, F, s - 0.22, s + 0.22, y(SUB), y(SUB + KH), ALT_R, 0.1);
    // alınlık ve beşik dam
    B.C.cok([q(-5.2, 10.75, SA), q(5.2, 10.75, SA), q(0, 10.75, SA + 3.1)], '#7c3b34', [W.V[0], 0, W.V[1]], { kod: () => [0, 40, TIP.SIVA, 0, 5] });
    for (const s of [-1, 1]) cokgen(B, [q(s * 5.5, 10.9, SA - 0.05), q(0, 10.9, SA + 3.25), q(0, 4, SA + 3.25), q(s * 5.5, 4, SA - 0.05)], DAM, UST, TIP.SAC);
    cokgen(B, [q(-5.2, 9, SA), q(5.2, 9, SA), q(5.2, 10.75, SA), q(-5.2, 10.75, SA)], BEYAZ, [0, -1, 0]);
    LEV = { F: yuz(W(-4.55, 10.3), W(4.55, 10.3)), y: [y(SUB + KH - 0.15), y(SUB + KH + 1.05)] };
  }

  // ---- sahanlık, merdiven, yanaklar, kuzey yanda taş rampa ----
  cokgen(B, [q(-4.7, 9, SUB), q(4.7, 9, SUB), q(4.7, 12.4, SUB), q(-4.7, 12.4, SUB)], '#a3a099', UST, TIP.MERMER); yuruAlan(B, W, [-4.7, 9, 4.7, 12.45], y(SUB));
  { const F = yuz(W(4.7, 12.4), W(4.7, 9)); parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.12]); }
  merdiven(B, W, { u0: -4.4, u1: 4.4, v0: 12.4, ust: y(SUB), alt: B.Y(...W(0, 15)), bas: 0.34, h: 0.165, renk: ['#97948d', '#8f8c85'], alin: '#77746e' });
  for (const u of [-4.55, 4.55]) { const F = yuz(W(u, 12.4), W(u, 14.7)); cokgen(B, [F.P(0, y(-0.5)), F.P(F.L, y(-0.5)), F.P(F.L, y(0.55)), F.P(0, y(SUB + 0.5))], BEYAZ, [-W.U[0], 0, -W.U[1]]); cokgen(B, [F.P(0, y(-0.5)), F.P(F.L, y(-0.5)), F.P(F.L, y(0.55)), F.P(0, y(SUB + 0.5))], BEYAZ, [W.U[0], 0, W.U[1]]); parca(B, yuz(W(u - 0.14, 14.7), W(u + 0.14, 14.7)), 0, 0.28, y(-0.5), y(0.6), BEYAZ, 0); B.engel.push([...F.a, ...F.b, 0.1]); }
  { const u0 = -12.4, u1 = -4.7, v0 = 10.4, v1 = 12.4, dip = B.Y(...W(u0, 11.4)) - y(0), h = (u) => dip + (SUB - dip) * Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
    cokgen(B, [q(u0, v0, h(u0)), q(u1, v0, SUB), q(u1, v1, SUB), q(u0, v1, h(u0))], '#9b988f', UST, TIP.SIVA); yuruAlan(B, W, [u0, v0, u1 + 0.05, v1], (u) => y(h(u)));
    for (const v of [v0, v1]) { const N = [q(u0, v, -0.6), q(u1, v, -0.6), q(u1, v, SUB + 0.3), q(u0, v, h(u0) + 0.3)]; for (const s of [-1, 1]) cokgen(B, N, TAS, [W.V[0] * s, 0, W.V[1] * s], TIP.TAS); B.boru(q(u0, v, h(u0) + 0.34), q(u1, v, SUB + 0.34), 0.07, '#b9b5aa', { m: 4 }); B.engel.push([...W(u0, v), ...W(u1, v), 0.1]); } }

  // ---- kanatlar ----
  for (const [P, son, ic, u0, u1, v0, v1] of [[KUZEY, 29, -1, -33, -17, -6, 29], [GUNEY, 27, 1, 18, 33, -7, 27]]) {
    const K = blok(P); const boy = son - v0;
    for (const F of K) {
      const uzun = F.L > 20; if (uzun) { const icYuz = Math.abs(F.L - (boy - 6)) < 0.1; dizi(F, 1.2, F.L - 1.2, icYuz ? 3 : 3.6); }
      else if (F.L > 12) dizi(F, 2, F.L - 2, 4); else if (F.L > 7) dizi(F, 2.5, F.L - 2.5, 4);
    }
    kirma(B, W, [u0, v0, u1, v1], y(SA + 0.05), 0.7, 2.3, DAM, KOYU, BEYAZ);
    // açık köşe: sahanlık, kapı, pencere, yuvarlak ayak, merdiven
    const a = ic < 0 ? -23 : 18, b = ic < 0 ? -17 : 24, vd = son - 6;
    cokgen(B, [q(a, vd, SUB), q(b, vd, SUB), q(b, son, SUB), q(a, son, SUB)], '#a3a099', UST, TIP.MERMER); yuruAlan(B, W, [a, vd, b, son + 0.05], y(SUB));
    const arka = yuz(W(a, vd), W(b, vd)); camKapi(B, arka, 1, 2.4, y(SUB), y(SUB + 2.4), { cerceve: '#6f6a60', kanat: 0.7 }); tekPencere(B, arka, 4.2, y(SUB + 1), 1.4, 1.3, pen); tekPencere(B, arka, 3, y(SUB + KH + 1), 1.4, 1.3, pen);
    const dis = ic < 0 ? b : a, yan = yuz(W(dis, son), W(dis, vd)); parca(B, yan, 0, yan.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...yan.a, ...yan.b, 0.12]);
    const kol = W(dis - ic * -0.3 * 0 + (ic < 0 ? -0.3 : 0.3), son - 0.3); B.boru([kol[0], y(SUB), kol[1]], [kol[0], y(SA), kol[1]], 0.27, ALT_R, { m: 8 }); B.engel.push([...kol, kol[0] + 0.01, kol[1], 0.3]);
    merdiven(B, W, { u0: a + 0.6, u1: b - 0.6, v0: son, ust: y(SUB), alt: B.Y(...W((a + b) / 2, son + 2.5)), bas: 0.32, h: 0.17, renk: ['#97948d', '#8f8c85'], alin: '#77746e' });
    for (const [p, r] of [[a, a + 0.6], [b - 0.6, b]]) { const F = yuz(W(p, son), W(r, son)); parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.1]); }
    for (const u of [a + 2, b - 2]) B.kutu(...W(u, v0 + 6), 0.45, 0.45, y(SA + 0.6), y(SA + 2.9), UST_R, { U: W.U });
  }
  // ---- bağlantılar ----
  for (const P of [BAGK, BAGG]) { const K = blok(P, SA - 0.7); dizi(K[0], 0.4, K[0].L - 0.4, 2); dizi(K[2], 0.4, K[2].L - 0.4, 2); const [u0, u1] = [P[0][0], P[1][0]]; kirma(B, W, [u0, -6, u1, 2], y(SA - 0.65), 0.25, 1.1, DAM, KOYU, BEYAZ); }
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 0.8, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), [-1255, 2191.2], [-1255, 2257], [-1225, 2256.6]], T);
  tel(B, [G(-3.35, 0), [-1241.6, 2189.9], [-1224, 2186.6], [-1191, 2181.8], [-1183.5, 2184], [-1179.5, 2253], [-1184, 2254]], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(3.7, -3.1)); kanat(B, G(-3.7, -3.1), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
  bayrak(B, W(7, 17), 8, 1.2, -1.6);
}

const levhalar = () => [
  { F: LEV.F, s: [0.1, 9], y: LEV.y, o: 0.16, px: [1024, 140], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#4a90c8', 0, 0, w, h); g.fillStyle = '#eef0ee'; g.beginPath(); g.arc(70, h / 2, 54, 0, 7); g.fill(); g.strokeStyle = '#b0303a'; g.lineWidth = 7; g.beginPath(); g.arc(70, h / 2, 40, 0, 7); g.stroke(); yazi(g, 'AĞRI - PATNOS', 150, 36, 38, '#10251f', { hiza: 'left' }); yazi(g, 'PATNOS ÖZEL EĞİTİM UYGULAMA OKULU', 575, 98, 60, '#10251f', { en: w - 160 }); } },
];
export const ozelegitimKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_ozelegitim', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_ozelegitim', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const OZELEGITIM_OLCU = { TABAN, YURU: [[G(0, -3), W(0, 19), W(0, 15), W(0, 11)], [W(0, 19), W(-15, 14), W(-14, 11.4), W(-3, 11.4)], [W(0, 19), W(-20, 33), W(-20, 26)]] };
