// 75. Yıl İlkokulu, 75. Yıl Ortaokulu ve 75. Yıl İmam Hatip Ortaokulu (Doğubayazıt, Hürriyet Mah.): aynı binada üç okul; altı koyu, üstü açık kiremit pembesi, iki avlulu okul (kodla çizim).
//   YIL75_YER | yil75Veri(sehir): dunyaKur'dan önce | yil75Bos(x, z) | yil75Kur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iletisim/kurumlar/foto-dogubayazit/yil75-ilk.jpg (kuzey avlu), yil75-orta.jpg (güney avlu), yil75-tabela.jpg; yer ve taban uydudan (Bing, Esri, ±3 m).
// TAHMİN: batı, kuzey uç ve güney uç yüzleri, kat ölçüleri (fotoğraftan), bahçe duvarı, araba kapılarının yeri, ağaç yeri. Kaidenin üstündeki büst ve bakanlık amblemi çizilmedi.
import { bolumKur, cerceve, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-5380, -4345], W = cerceve(O, 270), UST = [0, 1, 0]; // u kuzeye (fotoğrafta sağa), v doğuya (avlulara)
const UP = '#b98274', ALT_R = '#98534c', TABANR = '#83423c', DAM = '#66696c', ALIN = '#413b3b', KAPI = '#23262a', MAVI = '#1d5f9e', SAC = '#97383a', BLOK = '#cbc8c0';
const GUNEY = [[-25.5, 7], [-20, 7], [-20, 8.2], [8, 8.2], [8, -0.5], [10.5, -0.5], [10.5, -15], [-1, -15], [-1, -10], [-25.5, -10]];
const KUZEY = [[10.5, 2], [26.5, 2], [26.5, -15], [10.5, -15]];
const SA = 13.55, SAK = 15.8, KH = 3.33, ALT0 = 1.33, DU = -4.5, DV = 56.7; // saçaklar, kat, avlular arası duvar (u), sokak duvarı (v)
const TABAN = { ana: GUNEY.map(([u, v]) => W(u, v)), kuzey: KUZEY.map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-28, -12), W(-3, -12), W(-3, -16.6), W(28.5, -16.6), W(28.5, DV), W(-28, DV)];
const AVLU = [W(-27.4, 6.8), W(26, 6.8), W(26, 30), W(17, 30), W(17, DV - 0.3), W(-27.4, DV - 0.3)];
const KAPILAR = [6, -17], G = KAPILAR.map((u) => cerceve(W(u, DV), 270));
const AGAC = [[...W(18.5, 17), 1, 8.5]];
export const YIL75_YER = [{ x: -5360, z: -4345, r: 48 }];
export const yil75Bos = (x, z) => x > -5400 && x < -5320 && z > -4376 && z < -4314 && icinde(x, z, KAMPUS);
export function yil75Veri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguYil75) return 0; const n = yerAc(sehir, 'yil75', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, yil75Bos); duvarKes(sehir, yil75Bos);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => { const u = O[1] - a[1], v = a[0] - O[0]; return !(u > -28 && u < 13 && v > -12 && v < DV + 1); });
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  for (const g of G) yolEkle(sehir, [[-5318.9, g(0, 0)[1]], g(0, -3)], 5, 'servis', { kose: 3 }); sehir.doguYil75 = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(-6, 20)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, TABAN.ana, y(0), SA, UP, { borusuz: true }), K = duvarlar(B, TABAN.kuzey, y(0), SAK, UP, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9' }, ol = { w: 1.15, h: 1.45 };
  const boya = (F, h) => { parca(B, F, 0, F.L, y(0.55), y(h), ALT_R, 0.012); parca(B, F, -0.03, F.L + 0.03, y(-1), y(0.55), TABANR, 0.03); };
  L.forEach((F) => boya(F, 6.15)); K.forEach((F) => boya(F, 6.95));
  // pencereler: u listesi fotoğraftan (yüz güneyden kuzeye, s = u - u0)
  const sira = (F, u0, U, alt, kat = 1) => { for (const u of U) for (let k = 0; k < kat; k++) tekPencere(B, F, u - u0, y(alt + k * KH), ol.w, ol.h, pen); };
  sira(L[0], -25.5, [-21], ALT0 + KH, 3);
  sira(L[2], -20, [-18.6, -16.2, -14.5, -12.2, -10.6, -8.3, -6.6, -3.4, -1.7, 0.7, 5.4], ALT0 + KH, 3);
  const zem = [-18.7, -16.1, -14.4, -11.9, -10.2, -8.3, -1.4, 0.9, 6]; sira(L[2], -20, zem, ALT0);
  if (ince) for (const u of zem) { const s = u + 20; for (const d of [-0.28, 0, 0.28]) parca(B, L[2], s + d - 0.015, s + d + 0.015, y(ALT0), y(ALT0 + 1.45), '#4b4f54', 0.09, TIP.METAL); parca(B, L[2], s - 0.58, s + 0.58, y(ALT0 + 0.7), y(ALT0 + 0.74), '#4b4f54', 0.095, TIP.METAL); }
  sira(L[4], 8, [9.25], ALT0 + KH, 3);
  sira(K[0], 10.5, [11.7, 14, 15.7, 18, 19.6, 21.9, 23.4, 25.2], 3.8, 4);
  // görünmeyen yüzler (TAHMİN): ön cephenin düzeni
  for (const [F, alt, kat] of [[L[3], ALT0, 4], [L[6], ALT0, 4], [L[8], ALT0, 4], [L[9], ALT0, 4], [K[1], 3.8, 4], [K[2], 3.8, 4]]) { const n = Math.floor((F.L - 0.8) / 3.1); if (n > 0) izgara(B, F, { ...pen, ...ol, kat, kh: KH, P: 3.1, alt, n, pay: (F.L - n * 3.1) / 2 }); }
  // kuzey bloğun bodrum pencereleri, siyah geniş kapı, gri kutu
  { const F = K[0], s = (u) => u - 10.5; for (const [a, b, h0, h1] of [[11.4, 13.9, 1.2, 2], [15.4, 17, 1.3, 1.85], [18, 20.4, 1.3, 1.85]]) { parca(B, F, s(a), s(b), y(h0), y(h1), '#3a4148', 0.04, TIP.PVC); if (ince) for (let x = a + 0.4; x < b - 0.1; x += 0.4) parca(B, F, s(x) - 0.02, s(x) + 0.02, y(h0), y(h1), '#c9ccc9', 0.05, TIP.METAL); }
    parca(B, F, s(22.6), s(26), y(-0.3), y(2.15), KAPI, 0.05, TIP.PVC); if (ince) parca(B, F, s(24.27), s(24.33), y(0), y(2.15), '#4a4f55', 0.06, TIP.METAL); parca(B, F, s(14.6), s(16.7), y(2.25), y(2.85), '#a9adae', 0.25, TIP.METAL); }
  // kapılar: kuzey avluda iki siyah kapı, güney avluda mavi kapı ve dar parçadaki beyaz kapı
  for (const [a, b] of [[2.6, 4.5], [-3.9, -2.4]]) { camKapi(B, L[2], a + 20, b + 20, y(0), y(2.75), { cerceve: KAPI, kanat: 0.85, o: 0.06 }); parca(B, L[2], a + 20, b + 20, y(0), y(1.1), KAPI, 0.09, TIP.PVC); }
  camKapi(B, L[2], 13.2, 15.2, y(0), y(2.6), { cerceve: MAVI, kanat: 0.9, o: 0.06 }); parca(B, L[2], 13.2, 15.2, y(0), y(1.1), MAVI, 0.09, TIP.PVC); parca(B, L[2], 13, 15.4, y(2.65), y(3.35), MAVI, 0.07, TIP.PVC); parca(B, L[2], 13.2, 15.2, y(2.8), y(3.2), '#e6e9ea', 0.09, TIP.PVC);
  if (ince) for (const s of [13, 15.4]) { const p = L[2].P(s, 0, 0.5); B.boru([p[0], y(-0.1), p[2]], [p[0], y(3.3), p[2]], 0.05, MAVI, { m: 4 }); }
  parca(B, L[0], 4.2, 5.25, y(0), y(2.4), '#d9d6cc', 0.05, TIP.PVC);
  // kuzey avlunun kırmızı sac sundurması ve ince ayakları
  { const a = DU + 0.15, b = 8, v0 = 8.2, v1 = 10.8, h0 = 3.55, h1 = 3.15; cokgen(B, [q(a, v0, h0), q(b, v0, h0), q(b, v1, h1), q(a, v1, h1)], SAC, UST, TIP.SAC); cokgen(B, [q(a, v0, h0 - 0.06), q(b, v0, h0 - 0.06), q(b, v1, h1 - 0.06), q(a, v1, h1 - 0.06)], '#6f3a38', [0, -1, 0]);
    const F = yuz(W(a, v1), W(b, v1)); parca(B, F, 0, F.L, y(h1 - 0.2), y(h1), SAC, 0, TIP.METAL);
    for (const u of [a + 0.2, -1.4, 1.9, 5, b - 0.15]) { const p = W(u, v1 - 0.15); B.boru([p[0], y(-0.2), p[1]], [p[0], y(h1 - 0.1), p[1]], 0.05, '#7c3b3a', { m: ince ? 5 : 3 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); } }
  // çatılar (koyu kenarlı alçak sac)
  [[-25.5, -10, -20, 7, SA - 0.35], [-20, -10, 8, 8.2, SA], [-1, -15, 10.5, -10, SA + 0.02], [8, -10, 10.5, -0.5, SA + 0.04], [10.5, -15, 26.5, 2, SAK]].forEach(([u0, v0, u1, v1, h]) => kirma(B, W, [u0, v0, u1, v1], y(h + 0.24), 0.4, Math.min(u1 - u0, v1 - v0) * 0.07 + 0.2, DAM, ALIN));
  B.kutu(...W(17, -6), 0.45, 0.45, y(SAK), y(SAK + 2.3), '#8d8880', { U: W.U, ustRenk: '#3d3a38' });
  LEV = { F: L[2], y };
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: BLOK, ust: '#b4b0a7', dh: 1.7, kal: 0.24, h: 1.7, demir: '#2f3336', adim: 3.2, ince: false };
  // bahçe duvarı (sokak yüzünde iki araba kapısı) ve avluları ayıran beyaz briket duvar
  tel(B, [G[0](3.2, 0), W(28, DV), W(28, 2.2)], T); tel(B, [G[1](3.2, 0), G[0](-3.2, 0)], T); tel(B, [W(-25.5, -10.2), W(-27.6, -11.6), W(-27.6, DV), G[1](-3.2, 0)], T);
  { const a = W(DU, 8.3), b = W(DU, DV - 0.1); B.duvar(a, b, 2.4, 0.26, BLOK, { ust: '#b4b0a7' }); B.engel.push([...a, ...b, 0.16]); }
  G.forEach((g) => { for (const s of [-3.2, 3.2]) { const p = g(s, 0), h = B.Y(...p); B.kutu(...p, 0.25, 0.25, h - 0.5, h + 2, BLOK, { U: g.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
    kanat(B, g(3.3, -0.3), g(6.1, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, g(-6.1, -0.45), g(-3.3, -0.3), { h: 1.7, demir: '#2f3336' }); rampa(B, g, [-2.5, 2.5, -2.8, -5.5, -9.5]); });
  // ara duvarın güney yüzündeki resimler (sade şekiller)
  { const F = yuz(W(DU - 0.14, 8.3), W(DU - 0.14, DV - 0.1)), g = B.Y(...W(DU, 12)), s = (v) => v - 8.3, c = (P, renk) => cokgen(B, P.map(([v, h]) => F.P(s(v), g + h, 0.02)), renk, F.n);
    c([[9.4, 1.9], [10.5, 1.8], [9.8, 1]], '#26313f'); c([[11, 1.7], [12, 1.4], [11, 1.1]], '#8d96a0'); c([[12.6, 1.55], [12.85, 1.8], [13.1, 1.55], [12.85, 1.3]], '#b9812e'); c([[9, 0.2], [9.2, 0.8], [11.6, 0.6], [12.4, 0.2]], '#3f7694'); }
  // güney avlu: kaide (üstü boş) ve iki bayrak direği
  { const p = W(-11.2, 11), g = B.Y(...p); B.kutu(...p, 0.75, 0.75, g - 0.2, g + 0.3, '#c6c2b8', { U: W.U }); B.kutu(...p, 0.32, 0.32, g + 0.3, g + 1.5, '#dedbd2', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.8]); }
  for (const [u, v] of [[-8, 11.6], [10, 12]]) { const p = W(u, v); bayrak(B, p, 7.6, 0.9, -Math.PI / 2); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
  if (ince) { const p = W(-22.5, 9), g = B.Y(...p); B.boru([p[0], g + 0.1, p[1]], [p[0], g + 0.32, p[1]], 0.12, '#a8532f', { m: 6 }); } // yerdeki top
}

const levhalar = () => {
  const { F, y } = LEV, cer = (g, w, h) => { dolgu(g, '#2d86cf', 0, 0, w, h); dolgu(g, '#eef0ee', 12, 12, w - 24, h - 24); }, daire = (g, x, h) => { g.strokeStyle = '#a5363a'; g.lineWidth = 4; for (const r of [h * 0.3, h * 0.2]) { g.beginPath(); g.arc(x, h / 2, r, 0, 7); g.stroke(); } }, r = '#17191c';
  return [
    { F, s: [6.7, 10.9], y: [y(3.4), y(4.35)], o: 0.07, px: [850, 192], isiksiz: true, ciz: (g, w, h) => { cer(g, w, h); daire(g, 78, h); daire(g, 478, h); for (const [x, en] of [[265, 250], [675, 285]]) yazi(g, 'AĞRI-DOĞUBAYAZIT', x, 38, 26, r, { en }); yazi(g, '75. YIL', 265, 96, 50, r, { en: 230 }); yazi(g, 'ORTAOKULU', 265, 148, 50, r, { en: 250 }); yazi(g, '75. YIL', 675, 76, 42, r, { en: 260 }); yazi(g, 'İMAM HATİP', 675, 118, 44, r, { en: 280 }); yazi(g, 'ORTAOKULU', 675, 160, 44, r, { en: 280 }); } },
    { F, s: [21.6, 23.9], y: [y(4.9), y(5.75)], o: 0.07, px: [384, 144], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#2d86cf', 0, 0, w, h); g.fillStyle = '#eef0ee'; g.beginPath(); g.arc(56, h / 2, 42, 0, 7); g.fill(); daire(g, 56, h); yazi(g, '75. YIL', 242, 48, 48, '#f4f6f6', { en: 250 }); yazi(g, 'İLKOKULU', 242, 102, 52, '#f4f6f6', { en: 260 }); } },
  ];
};
export const yil75Kur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_yil75', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_yil75', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const YIL75_OLCU = { TABAN, YURU: [[W(6, DV + 3), W(6, 18), W(3.5, 9)], [W(-17, DV + 3), W(-17, 18), W(-5.8, 9)]] };
