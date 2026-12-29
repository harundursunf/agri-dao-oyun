// Doğubayazıt Yatılı Bölge Ortaokulu (Barış Mah. Kızıldize Cd. 5): kırmızı ve sarı bölümlü, üç katlı, gri metal çatılı uzun okul (kodla çizim).
//   YBO_YER | yboVeri(sehir): dunyaKur'dan önce | yboBos(x, z) | yboKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun güney avlusundan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/ybo.jpg); yer, taban, avlu uydudan (Bing ve Esri, ±2 m).
// TAHMİN: doğu, batı ve kuzey yüzler (ön cephenin düzeniyle), çatı eğimi, bahçe duvarı, araba kapısının yeri, batıdaki yoldan avluya giriş yolu; kat boyu fotoğraftan.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-6257.5, -2592], ACI = 3.9, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve(W(-39.5, 16), ACI + 90); // avlunun batı duvarındaki araba kapısı, +v dışarıya
const SARI = '#e6c98e', KIRMIZI = '#b5675a', DAM = '#858b90', ALIN = '#5c6064', DEMIR = '#2f3336';
const SUB = 0.15, KH = 3.4, K1 = SUB + KH, SA = 10.25; // zemin döşemesi, kat, birinci kat döşemesi, saçak altı
const PU = [[-29.5, -2], [-6, -2], [-6, 0], [29.5, 0], [29.5, -31], [-6, -31], [-6, -28], [-18, -28], [-18, -17], [-29.5, -17]];
const PG = [PU[0], [5.4, -2], [5.4, 0], ...PU.slice(3)]; // zemin kat: giriş önü iki metre içeride
const TABAN = { ana: PG.map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-39.5, -36), W(62, -36), W(62, 39), W(-39.5, 39)];
const AVLU = [W(-39.3, -1), W(17, -1), W(17, 38.8), W(-39.3, 38.8)];
const YOL = [[-6385, -2566], [-6340, -2581], G(0, -3)];
export const YBO_YER = [{ x: -6260, z: -2592, r: 75 }];
export const yboBos = (x, z) => x > -6305 && x < -6185 && z > -2640 && z < -2545 && icinde(x, z, KAMPUS);
export function yboVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguYbo) return 0; const n = yerAc(sehir, 'ybo', TABAN, { sil: [W(0, -15)], temiz: [KAMPUS] }); duvarAyikla(sehir, yboBos); duvarKes(sehir, yboBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.doguYbo = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 3)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#f1efe9' }, iz = { ...pen, kh: KH, w: 1.3, h: 1.7, alt: 0.9 };
  // ---- zemin kat: bütünü kırmızı ----
  const Z = duvarlar(B, PG.map(([u, v]) => W(u, v)), y(SUB), KH, KIRMIZI, { borusuz: true });
  Z.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-1), y(SUB + 0.56), KIRMIZI, 0.012);
    if (i === 0) izgara(B, F, { ...iz, kat: 1, n: 12, P: 1.88, pay: 0.8 }); // giriş önünün gerisi sağda ayrıca
    else if (i === 2) izgara(B, F, { ...iz, kat: 1, n: 10, P: 1.75, pay: 0.17 });
    else if (F.L > 4) { const n = Math.floor(F.L / 2.3); izgara(B, F, { ...iz, kat: 1, n, P: 2.3, pay: (F.L - n * 2.3) / 2 }); }
  });
  tekPencere(B, Z[0], 32.4, y(SUB + 0.9), 1.3, 1.7, pen);
  for (const s of [19.1, 22.1]) tekPencere(B, Z[2], s, y(SUB + 1.6), 1.3, 1, pen);
  // ---- üst katlar: sırayla kırmızı ve sarı ----
  const en = B.engel.length, L = duvarlar(B, PU.map(([u, v]) => W(u, v)), y(K1), SA - K1, SARI, {}); B.engel.length = en; // üst katın engeli yok: giriş önü yürünür, zemin duvarları yeter
  const boya = (F, a, b) => { parca(B, F, a, b, y(K1), y(K1 + 0.56), KIRMIZI, 0.012); pano(B, F, a, b, y(K1 + 0.56), y(SA), KIRMIZI, 0.014); };
  L.forEach((F, i) => {
    F.duvar.alt = y(K1); parca(B, F, 0, F.L, y(K1), y(K1 + 0.56), SARI, 0.008); // üst duvar toprağa inmesin, altında gri taş olmasın
    if (i === 0) { boya(F, 0, 12.5); izgara(B, F, { ...iz, kat: 2, n: 12, P: 1.88, pay: 0.8 }); }
    else if (i === 2) { boya(F, 11.2, 18.5); boya(F, 28.4, F.L); izgara(B, F, { ...iz, kat: 2, n: 16, P: 1.75, pay: 0.59 }); for (const s of [30.2, 33.5]) for (const k of [0, 1]) tekPencere(B, F, s, y(K1 + k * KH + 1.5), 2.7, 0.9, pen); }
    else { if (i === 3 || i === 9) boya(F, 0, F.L); if (F.L > 4) { const n = Math.floor(F.L / 2.3); izgara(B, F, { ...iz, kat: 2, n, P: 2.3, pay: (F.L - n * 2.3) / 2 }); } }
  });
  // ---- giriş önü: döşeme, tavan, kiriş, kırmızı ayaklar, kapı ----
  cokgen(B, [q(-6, -2, SUB), q(5.4, -2, SUB), q(5.4, 0.3, SUB), q(-6, 0.3, SUB)], '#aaa498', UST); yuruAlan(B, W, [-6, -2, 5.4, 0.3], y(SUB));
  { const yer = (u, v) => B.Y(...W(u, v)) + 0.01; cokgen(B, [q(-6, 0.3, SUB), q(5.4, 0.3, SUB), [W(5.4, 1.4)[0], yer(5.4, 1.4), W(5.4, 1.4)[1]], [W(-6, 1.4)[0], yer(-6, 1.4), W(-6, 1.4)[1]]], '#9d978b', UST); yuruAlan(B, W, [-6, 0.3, 5.4, 1.4], (u, v) => y(SUB) + (yer(u, v) - y(SUB)) * Math.min(1, (v - 0.3) / 1.1)); } // eşik rampası
  cokgen(B, [q(-6, -2, K1), q(5.4, -2, K1), q(5.4, 0, K1), q(-6, 0, K1)], '#c9c2b2', [0, -1, 0]);
  { const F = yuz(W(-6, 0.02), W(5.4, 0.02)); parca(B, F, 0, F.L, y(K1 - 0.3), y(K1 + 0.02), KIRMIZI, 0.02); LEV = { F, y: [y(2.95), y(4.25)] }; }
  for (const u of [-5.8, -1.6, 2]) { B.kutu(...W(u, -0.22), 0.2, 0.2, y(-0.5), y(K1 - 0.25), KIRMIZI, { U: W.U, ust: false }); B.engel.push([...W(u, -0.22), ...W(u + 0.01, -0.22), 0.2]); }
  { const F = Z[0], s = -3.7 + 29.5; camKapi(B, F, s - 1.5, s + 1.5, y(SUB), y(SUB + 2.75), { cerceve: '#d9d6cc', kanat: 0.75, o: 0.06 }); if (ince) { parca(B, F, s - 1.55, s + 1.55, y(SUB + 2.02), y(SUB + 2.1), '#d9d6cc', 0.09, TIP.PVC); parca(B, F, s - 0.04, s + 0.04, y(SUB), y(SUB + 2.75), '#d9d6cc', 0.09, TIP.PVC); } }
  if (ince) for (const u of [0.2, 3.7]) { const p = W(u, -1.55); B.kutu(...p, 0.8, 0.22, y(SUB + 0.4), y(SUB + 0.48), '#6d6f72', { U: W.U, alt: true }); B.kutu(...W(u, -1.8), 0.8, 0.04, y(SUB + 0.5), y(SUB + 0.95), '#6d6f72', { U: W.U, alt: true }); for (const t of [-0.7, 0.7]) B.kutu(...W(u + t, -1.55), 0.04, 0.2, y(SUB), y(SUB + 0.4), DEMIR, { U: W.U }); B.engel.push([...W(u - 0.8, -1.6), ...W(u + 0.8, -1.6), 0.2]); }
  // ---- gri metal çatılar (doğu blok biraz yüksek), çanak ve anten ----
  [[[-29.5, -17, -6, -2], 0.1, 1.5], [[-18, -28, -6, -15], 0.08, 1.3], [[-6, -31, 29.5, 0], 0.34, 2.1]].forEach(([r, h, yuk]) => kirma(B, W, r, y(SA + h), 0.55, yuk, DAM, ALIN));
  { const p = W(-5.6, -0.6); B.boru([p[0], y(SA), p[1]], [p[0], y(SA + 1.2), p[1]], 0.04, DEMIR, { m: 4 }); const a = q(-5.6, -0.55, SA + 1.2), b = q(-5.6, -0.4, SA + 1.24); B.boru(a, b, 0.42, '#e4e6e4', { m: ince ? 10 : 6, uc: true }); }
  if (ince) { const p = W(2, -15); B.boru([p[0], y(SA + 1.8), p[1]], [p[0], y(SA + 4.6), p[1]], 0.035, DEMIR, { m: 4 }); }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#b9b1a2', ust: '#cbc4b6', dh: 0.8, kal: 0.26, h: 1.7, demir: DEMIR, adim: 3.4, ince: false };
  tel(B, [G(3.5, 0), W(-39.5, 39)], T); tel(B, [W(17, 39), W(62, 39), W(62, -36), W(-39.5, -36), G(-3.5, 0)], T);
  for (const s of [-3.5, 3.5]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, KIRMIZI, { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2, g + 2.12, '#cbc4b6', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.6, -0.35), G(6.7, -0.45), { h: 1.7, demir: DEMIR }); kanat(B, G(-6.7, -0.45), G(-3.6, -0.35), { h: 1.7, demir: DEMIR });
  rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
  // sol öndeki beyaz bahçe parmaklığı, beyaz kaide ve bayrak direği
  tel(B, [W(-29.5, 1.5), W(-29.5, 6.5), W(-15, 6.5), W(-15, 1.5)], { duvar: '#d6d4cc', ust: '#e2e0d8', dh: 0.2, kal: 0.16, h: 1.1, demir: '#dcdcd6', adim: 2.4, ince });
  { const p = W(-23.2, 4.6), g = B.Y(...p); [[0.85, 0, 0.5], [0.6, 0.5, 1], [0.35, 1, 1.9]].forEach(([r, a, b]) => B.kutu(...p, r, r, g + a - (a ? 0 : 0.3), g + b, '#d9d7cf', { U: W.U })); B.engel.push([...p, p[0] + 0.01, p[1], 0.9]); }
  { const p = W(-22.4, 2.8); bayrak(B, p, 9.6, 0.9, 1.7); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
  // ön bahçedeki çamlar
  for (const [u, v, h] of [[-20.6, 3.4, 5.4], [-18.6, 4.4, 4.2], [13.6, 5.5, 7], [20.6, 6, 6.2]]) { const p = W(u, v); ladin(B, p, h); if (h > 6) ladin(B, W(u + 0.7, v - 0.3), h * 0.75); B.engel.push([...p, p[0] + 0.01, p[1], 0.5]); }
  // basketbol direği (doğuya bakan pota)
  { const p = W(-13, 21), g = B.Y(...p), a = W(-11.8, 21), P = (w, h) => [w[0], g + h, w[1]]; B.boru(P(p, -0.1), P(p, 3.5), 0.09, DEMIR, { m: ince ? 6 : 4 }); B.boru(P(p, 3.5), P(a, 3.8), 0.07, DEMIR, { m: 4 }); B.kutu(...a, 0.05, 0.6, g + 3.2, g + 4.1, '#e4e6e4', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
  // sağ uçtaki gri çöp konteyneri
  { const p = W(28, 3), g = B.Y(...p); B.kutu(...p, 0.75, 0.5, g - 0.1, g + 1.25, '#8b9196', { U: W.U }); B.engel.push([...W(27.4, 3), ...W(28.6, 3), 0.55]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.4, 6.4], y: LEV.y, o: 0.1, px: [960, 208], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#2c5f9e', 0, 0, w, h); dolgu(g, '#eef0ee', 12, 12, w - 24, h - 24); g.strokeStyle = '#2c5f9e'; g.lineWidth = 7; g.beginPath(); g.arc(100, h / 2, 64, 0, 7); g.stroke(); const r = '#1b3f6e'; yazi(g, 'AĞRI - DOĞUBAYAZIT', 562, 60, 46, r, { en: w - 230 }); yazi(g, 'YATILI BÖLGE ORTAOKULU', 562, 138, 70, r, { en: w - 220 }); } },
];
export const yboKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_ybo', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_ybo', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const YBO_OLCU = { TABAN, YURU: [[G(0, -8), W(-12, 10), W(-3.7, 4), W(-3.7, -1.4)], [W(-3.7, -1), W(0.2, -0.95), W(0.2, 2)], [W(-3.7, 4), W(8, 12), W(30, 20)]] };
