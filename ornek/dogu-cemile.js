// Cemile Yassuboğa İlkokulu (Doğubayazıt, Büyük Ağrı güney): krem-somon üç kat, kırmızı kuşaklar, öne çıkan iki kanat, ortada kavisli mavi camlı giriş, küçük taş döşeli avlu (kodla çizim).
//   CEMILE_YER | cemileVeri(sehir): dunyaKur'dan önce | cemileBos(x, z) | cemileKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun avlusundan çekilmiş iki fotoğraf (iletisim/kurumlar/foto-dogubayazit/ucuncu/cemile-1.jpg, cemile-2.jpg); yer, taban, avlu uydudan (Bing ve Esri, ±2 m).
// TAHMİN: yan ve arka yüzler (ön cephenin düzeniyle çizildi), kat boyu, giriş basamakları, avlu duvarı ve araba kapısının yeri. Avlunun güneyindeki yapı uydunun yeni karesinde yok, kaldırıldı.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-4127.9, -2796.9], ACI = 307, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeydoğuya (fotoğrafta sağa), v güneydoğuya (avluya)
const G = cerceve(W(6, 34), ACI); // sokak boyundaki araba kapısı, +v dışarıya
const KREM = '#c4a98e', KIRMIZI = '#9c5342', KOSE = '#d9d3c6', CAM = '#41647c', DAM = '#8a463b', ALIN = '#5f342d', TAS = '#7f7a71', DEMIR = '#7e4038';
const SUB = 1.2, KH = 3.3, SA = 11.5; // giriş döşemesi, kat, saçak altı
const PL = [[-16.3, 14.5], [-7, 14.5], [-7, 8.5], [7, 8.5], [7, 14.5], [16.3, 14.5], [16.3, -14.5], [-16.3, -14.5]];
const TERAS = [-5.2, 9.8, 5.2, 12.6];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [W(-18, -14.8), W(20.8, -14.8), W(20.8, 34), W(-18, 34)];
const YOL = [W(6, 39.15), G(0, -3)];
export const CEMILE_YER = [{ x: -4113, z: -2786, r: 34 }];
export const cemileBos = (x, z) => x > -4165 && x < -4070 && z > -2840 && z < -2745 && icinde(x, z, KAMPUS);
export function cemileVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguCemile) return 0; const n = yerAc(sehir, 'cemile', TABAN, { sil: [W(-7.6, 24)], temiz: [KAMPUS] }); duvarAyikla(sehir, cemileBos); duvarKes(sehir, cemileBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5, 'servis', { kose: 2 }); sehir.doguCemile = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 20)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, TABAN.ana, y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' }, iz = { ...pen, kat: 3, kh: KH, P: 3, w: 1.2, h: 1.7, alt: 0.9 };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-1), y(SUB), KREM, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.4), TAS, 0.05, TIP.TAS);
    if (i === 5 || i === 7) { izgara(B, F, { ...iz, n: 9, pay: 1 }); }
    if (i === 6) izgara(B, F, { ...iz, n: 10, pay: 1.3 });
    if (i !== 2) for (const h of [KH, 2 * KH]) parca(B, F, 0, F.L, y(SUB + h - 0.15), y(SUB + h + 0.2), KIRMIZI, 0.035);
    if (ince && (i === 1 || i === 3)) for (let h = 0.5; h < SA - SUB - 0.3; h += 0.55) parca(B, F, 0, F.L, y(SUB + h), y(SUB + h + 0.04), '#a98f77', 0.02); // yatay kaplama derzleri
  });
  // kanat cepheleri: geniş zemin ve üst kat penceresi, ortada sıra pencereler, kırmızı çerçeveler, beyaz köşe taşları
  for (const [i, n] of [[0, 3], [4, 4]]) {
    const F = L[i], m = F.L / 2;
    for (const k of [0, 2]) { const h = SUB + k * KH + 0.9; tekPencere(B, F, m, y(h), 4.6, 1.7, pen); if (ince) for (const d of [-1.5, 0, 1.5]) parca(B, F, m + d - 0.03, m + d + 0.03, y(h), y(h + 1.7), '#dfe2e2', 0.07, TIP.PVC);
      if (ince && !k) for (let s = -2.2; s <= 2.2; s += 0.4) parca(B, F, m + s - 0.015, m + s + 0.015, y(h), y(h + 1.7), '#33363a', 0.11, TIP.METAL); }
    for (let j = 0; j < n; j++) tekPencere(B, F, m + (j - (n - 1) / 2) * (n === 3 ? 2 : 1.6), y(SUB + KH + 0.9), 1.1, 1.7, pen);
    for (const s of [0.95, F.L - 1.35]) for (const [h0, h1] of [[0.1, KH], [2 * KH, SA - SUB - 0.15]]) parca(B, F, s, s + 0.4, y(SUB + h0), y(SUB + h1), KIRMIZI, 0.036);
    parca(B, F, 0.95, F.L - 0.95, y(SA - 0.55), y(SA - 0.15), KIRMIZI, 0.037); parca(B, F, 0.95, F.L - 0.95, y(SUB + 0.1), y(SUB + 0.45), KIRMIZI, 0.037);
    for (const t of [0, 1]) { if (ince) for (let h = 0.45, k = 0; h < SA - 0.35; h += 0.36, k++) { const g = k % 2 ? 0.42 : 0.62; parca(B, F, t ? F.L - g : 0, t ? F.L : g, y(h), y(h + 0.32), KOSE, 0.06); } else parca(B, F, t ? F.L - 0.5 : 0, t ? F.L : 0.5, y(0.45), y(SA), KOSE, 0.06); }
    tekPencere(B, F, m - 2.4, y(0.45), 1.1, 0.5, pen); tekPencere(B, F, m + 2.4, y(0.45), 1.1, 0.5, pen);
  }
  // orta duvar: iki dar mavi cam şeridi
  { const F = L[2]; for (const u of [-4.9, 4.9]) { const s = u + 7; parca(B, F, s - 0.7, s + 0.7, y(SUB + KH), y(SA - 0.4), CAM, 0.05, TIP.PVC); for (let h = SUB + KH; h < SA - 0.3; h += 1.1) parca(B, F, s - 0.75, s + 0.75, y(h), y(h + 0.06), '#aeb8bd', 0.07, TIP.METAL); }
    for (const u of [-5.8, 5.8]) tekPencere(B, F, u + 7, y(SUB + 0.9), 1.1, 1.7, pen); }

  // ---- orta çıkıntı: köşe taşlı gövde, kavisli mavi cam, kırmızı kuşaklar, küçük dam ----
  const FO = yuz(W(-3.8, 9.8), W(3.8, 9.8)), ust = SA + 0.7;
  for (const F of [FO, yuz(W(-3.8, 8.5), W(-3.8, 9.8)), yuz(W(3.8, 9.8), W(3.8, 8.5))]) { parca(B, F, 0, F.L, y(-1), y(ust), KREM, 0); B.engel.push([...F.a, ...F.b, 0.15]); }
  for (const s of [0, 7.1]) { if (ince) for (let h = SUB + 3.2, k = 0; h < ust - 0.35; h += 0.36, k++) parca(B, FO, k % 2 ? s + 0.05 : s, k % 2 ? s + 0.45 : s + 0.5, y(h), y(h + 0.32), KOSE, 0.04); else parca(B, FO, s, s + 0.5, y(SUB + 3.2), y(ust), KOSE, 0.04); }
  { const N = ince ? 6 : 3, P = Array.from({ length: N + 1 }, (_, i) => { const u = -2.8 + (5.6 * i) / N; return [u, 9.85 + 0.75 * (1 - (u / 2.8) ** 2)]; });
    const bant = [[SUB + 3.6, SUB + 6.6, CAM], [SUB + 6.6, SUB + 7.15, KIRMIZI], [SUB + 7.15, SA - 0.25, CAM], [SA - 0.25, SA + 0.25, KIRMIZI]];
    for (let i = 0; i < N; i++) { const F = yuz(W(...P[i]), W(...P[i + 1])); for (const [h0, h1, r] of bant) parca(B, F, 0, F.L, y(h0), y(h1), r, 0, TIP.PVC);
      if (ince) { for (const h of [SUB + 4.6, SUB + 5.6, SUB + 8.5]) parca(B, F, 0, F.L, y(h), y(h + 0.06), '#aeb8bd', 0.02, TIP.METAL); parca(B, F, -0.03, 0.03, y(SUB + 3.6), y(SA - 0.25), '#aeb8bd', 0.025, TIP.METAL); }
      cokgen(B, [q(...P[i], SA + 0.25), q(...P[i + 1], SA + 0.25), q(P[i + 1][0], 9.8, SA + 0.25), q(P[i][0], 9.8, SA + 0.25)], '#8a837a', UST); } }
  kirma(B, W, [-3.9, 7.6, 3.9, 10.4], y(ust + 0.2), 0.45, 0.9, DAM, ALIN);
  // camlı giriş kapısı
  camKapi(B, FO, 2.3, 5.3, y(SUB), y(SUB + 2.5), { cerceve: '#3b4044', kanat: 0.75, o: 0.05 });

  // ---- sahanlık, basamaklar, kırmızı korkuluklar, ince direkli sundurma ----
  const [a, c, b, d] = TERAS;
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(a, d), W(b, d)), yuz(W(b, d), W(b, c))]) parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS);
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#aea89d', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  korkuluk(B, [q(-2.5, d - 0.05, SUB), q(a + 0.05, d - 0.05, SUB), q(a + 0.05, c, SUB)], { renk: DEMIR, adim: ince ? 0.3 : 1.4, bar: [0.95] });
  korkuluk(B, [q(b - 0.05, c, SUB), q(b - 0.05, d - 0.05, SUB), q(2.5, d - 0.05, SUB)], { renk: DEMIR, adim: ince ? 0.3 : 1.4, bar: [0.95] });
  const dip = B.Y(...W(0, 15)), m = merdiven(B, W, { u0: -2.5, u1: 2.5, v0: d, ust: y(SUB), alt: dip, bas: 0.32, h: 0.17 }), son = m.uc + 0.32;
  for (const u of [-2.6, 2.6]) { const p = W(u, son); korkuluk(B, [q(u, d - 0.05, SUB), [p[0], B.Y(...p), p[1]]], { renk: DEMIR, adim: ince ? 0.3 : 1, bar: [0.95] }); }
  // sağa inen kırmızı korkuluk (rampa parmaklığı)
  { const p = W(9.5, 14.9); korkuluk(B, [q(5.4, 12.6, SUB - 0.2), [p[0], B.Y(...p), p[1]]], { renk: DEMIR, adim: ince ? 0.3 : 1.2, bar: [0.95] }); }
  { const h = SUB + 2.95; for (const u of [-4.9, -2.7, 2.7, 4.9]) { B.boru(q(u, 12.45, SUB), q(u, 12.45, h), 0.07, DEMIR, { m: 5 }); B.engel.push([...W(u, 12.45), ...W(u + 0.01, 12.45), 0.09]); }
    cokgen(B, [q(-5.4, 9.8, h + 0.35), q(5.4, 9.8, h + 0.35), q(5.4, 13, h), q(-5.4, 13, h)], '#8d4a40', UST, TIP.SAC); cokgen(B, [q(-5.4, 9.8, h + 0.3), q(5.4, 9.8, h + 0.3), q(5.4, 13, h - 0.05), q(-5.4, 13, h - 0.05)], '#b9b2a6', [0, -1, 0]);
    const F = yuz(W(-5.4, 13), W(5.4, 13)); parca(B, F, 0, F.L, y(h - 0.12), y(h + 0.02), DEMIR, 0.01, TIP.METAL); LEV = { F: yuz(W(-4.3, 13.06), W(4.3, 13.06)), y: [y(h + 0.05), y(h + 1.65)] };
    parca(B, yuz(W(4.3, 13.02), W(-4.3, 13.02)), 0, 8.6, y(h + 0.05), y(h + 1.65), '#6d7276', 0, TIP.METAL); }

  // ---- damlar ----
  [[-16.3, -14.5, -7, 14.5], [7, -14.5, 16.3, 14.5], [-7, -14.5, 7, 8.5]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.02), 0.65, 2, DAM, ALIN));
}

function avlu(B) {
  const T = { duvar: TAS, ust: '#9b958a', dh: 0.8, kal: 0.26, h: 1.8, demir: DEMIR, adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), W(20.8, 34), W(20.8, -14.8), W(16.5, -14.8)], T); tel(B, [W(-16.5, -14.8), W(-18, -14.8), W(-18, 34), G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, KIRMIZI, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: DEMIR }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: DEMIR }); rampa(B, G, [-2.7, 2.7, -2.8, -5.5, -9]);
  // bayrak direği (sol kanadın önünde)
  { const p = W(-8.4, 17); bayrak(B, p, 6.8, 0.8, Math.atan2(W.U[1], W.U[0])); B.engel.push([...p, p[0] + 0.01, p[1], 0.45]); }
  // taş döşemede beyaz sıra çizgileri
  for (const u of [-1.6, 1.6, 4.8]) { const h = (v) => { const w = W(u, v); return [w[0], B.Y(...w) + 0.025, w[1]]; }, k = (v, o) => { const w = W(u + o, v); return [w[0], h(v)[1], w[1]]; }; for (let v = 17; v < 25; v += 2) B.A.cok([k(v, 0), k(v, 0.1), k(v + 2, 0.1), k(v + 2, 0)], '#c9c8c2', UST); }
}

const arma = (g, x, r, h) => { g.fillStyle = '#e8dcae'; g.beginPath(); g.arc(x, h / 2, r, 0, 7); g.fill(); g.strokeStyle = '#8a6f2c'; g.lineWidth = 4; g.beginPath(); g.arc(x, h / 2, r * 0.7, 0, 7); g.stroke(); };
const levhalar = () => [
  { F: LEV.F, s: [0, 8.6], y: LEV.y, o: 0.03, px: [704, 128], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#4a98a8', 0, 0, w, h); arma(g, 56, 44, h); arma(g, w - 56, 44, h); const r = '#14252e'; yazi(g, 'AĞRI / DOĞUBAYAZIT', w / 2, 22, 24, r, { en: w - 240 }); yazi(g, 'CEMİLE YASSUBOĞA', w / 2, 65, 60, '#f4f6f4', { en: w - 225 }); yazi(g, 'İLKOKULU', w / 2, 108, 34, r, { en: w - 240 }); } },
];
export const cemileKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_cemile', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_cemile', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const CEMILE_OLCU = { TABAN, YURU: [[G(0, -8), W(0, 20), W(0, 14), W(0, 11)], [W(0, 20), W(-12, 22), W(-12, 16)], [W(0, 20), W(12, 18)]] };
