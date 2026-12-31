// Süphan İlkokulu (Patnos): bitişik iki uzun üç katlı blok; kuzeydeki mavi cepheli, alınlıklı yüksek kapısı ve uzun merdiveniyle, güneydeki gri-mavi, küçük mavi sundurmalı (kodla çizim).
//   SUPHANILK_YER | suphanilkVeri(sehir): dunyaKur'dan önce | suphanilkBos(x, z) | suphanilkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş kış fotoğrafı (iletisim/kurumlar/foto-patnos/suphanilk.jpg); taban uydudan (Esri, Bing) ve oyundaki yol, duvar verisinden (±3 m).
// TAHMİN: okulun yeri (Bakanlık noktasında okul yok; aynı mahallede benzeyen tek yapı), arka ve güney yüzler, kat ölçüleri, merdiven ölçüleri, bahçe çiti ve araba kapısının yeri.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1765, 2679], W = cerceve(O, 77.9), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-1793.7, 2699.4], 68); // batıdaki araba kapısı, +v batıya (toprak yola)
const MAVI = '#79b0d8', BEYAZ = '#c9cac6', GRIMAVI = '#c6cacd', ETEK = '#2c4a82', DAM = '#877a70', ALIN = '#666a70', CERCEVE = '#eceeec', DEMIR = '#23262a';
const SUB = 1.6, KH = 3.5, SA = SUB + 3 * KH + 0.3;
const dort = (u0, v0, u1, v1) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; // yüz sırası: 0 batı (avlu), 1 güney, 2 doğu, 3 kuzey
const KUZEY = [-15, -9, 15, 9], GUNEY = [15, -12.5, 48, 7.5];
const TABAN = { ana: [[-15, -9], [-15, 9], [15, 9], [15, 7.5], [48, 7.5], [48, -12.5], [15, -12.5], [15, -9]].map(([u, v]) => W(u, v)), teras: [[3.6, 9], [9.4, 9], [9.4, 12], [3.6, 12]].map(([u, v]) => W(u, v)) };
const KAMPUS = [[-31, -15], [-31.5, 14], [-26, 31], [2.5, 34.5], [25.5, 30.2], [51, 25.5], [52, -16]].map(([u, v]) => W(u, v));
const AVLU = [[-24, 9], [-24, 30.5], [2.5, 33.5], [25, 29.3], [50, 24.8], [50, 6]].map(([u, v]) => W(u, v));
const YOL = [G(0, 4.8), G(0, -3)];
const AGAC = [[-24, 8, 0, 9], [-27, 20, 1, 5.5], [51, -6, 1, 5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const SUPHANILK_YER = [{ x: -1768, z: 2694, r: 42 }];
export const suphanilkBos = (x, z) => icinde(x, z, KAMPUS);
const kapiOnu = (x, z) => { const dx = x - G(0, 0)[0], dz = z - G(0, 0)[1], u = dx * G.U[0] + dz * G.U[1], v = dx * G.V[0] + dz * G.V[1]; return Math.abs(u) < 7 && v > -15 && v < 7; };
export function suphanilkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosSuphanilk) return 0; const n = yerAc(sehir, 'suphanilk', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, suphanilkBos); duvarKes(sehir, suphanilkBos);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !kapiOnu(a[0], a[1]) && !icinde(a[0], a[1], TABAN.ana));
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosSuphanilk = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 18)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const blok = (r, renk, on) => {
    const L = duvarlar(B, dort(...r).map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, renk, { borusuz: true });
    for (const F of L) parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(0.7), ETEK, 0.05);
    if (on) parca(B, L[0], -0.02, L[0].L + 0.02, y(0.7), y(SA), on, 0.02);
    return L;
  };
  // pencere sütunları; zemin katta demir parmaklık, atla(s): zeminde boş
  const sutun = (F, S, w, atla) => { for (const s of S) for (let k = 0; k < 3; k++) { if (k === 0 && atla?.(s)) continue; const a = y(SUB + k * KH + 0.9); tekPencere(B, F, s, a, w, 1.9, pen); if (k === 0 && ince) { for (const t of [0.45, 0.95, 1.45]) parca(B, F, s - w / 2, s + w / 2, a + t, a + t + 0.035, DEMIR, 0.08); for (let i = 1; i < 6; i++) parca(B, F, s - w / 2 + (i * w) / 6, s - w / 2 + (i * w) / 6 + 0.03, a, a + 1.9, DEMIR, 0.085); } } };

  const K = blok(KUZEY, BEYAZ, MAVI), S = blok(GUNEY, BEYAZ, GRIMAVI);
  sutun(K[0], Array.from({ length: 8 }, (_, i) => 2 + 3 * i), 1.9, (s) => s + KUZEY[0] > 3);
  for (const k of [1, 2]) tekPencere(B, K[0], 27.3, y(SUB + k * KH + 1.9), 1.5, 0.65, pen); // merdiven boşluğunun küçük pencereleri
  sutun(S[0], Array.from({ length: 12 }, (_, i) => 2.3 + 2.6 * i), 1.45, (s) => s < 6.8);
  sutun(K[2], [3, 7.5, 12, 16.5, 21, 25.5], 1.7); sutun(S[2], [3, 7.5, 12, 16.5, 21, 25.5, 30], 1.7);
  sutun(S[1], [4, 10, 16], 1.7); sutun(K[3], [3.5, 7], 1.45);
  for (const [r, yuk] of [[KUZEY, 1.7], [GUNEY, 1.9]]) kirma(B, W, r, y(SA + 0.02), 0.6, yuk, DAM, ALIN, '#d6d4cd');

  // ---- yüksek giriş: sahanlık, merdiven, beyaz ayaklar, mavi alınlık ----
  const [t0, t1, v0, v1] = [3.6, 9.4, 9, 12];
  camKapi(B, K[0], t0 + 0.7 - KUZEY[0], t1 - 0.7 - KUZEY[0], y(SUB), y(SUB + 2.7), { cerceve: '#2a2d31', kanat: 0.85 });
  for (const F of [yuz(W(t0, v0), W(t0, v1)), yuz(W(t0, v1), W(t1, v1)), yuz(W(t1, v1), W(t1, v0))]) { parca(B, F, 0, F.L, y(-1), y(SUB), BEYAZ, 0); parca(B, F, 0, F.L, y(-1), y(0.45), ETEK, 0.04); }
  cokgen(B, [q(t0, v0, SUB), q(t1, v0, SUB), q(t1, v1, SUB), q(t0, v1, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [t0, v0 - 0.1, t1, v1 + 0.01], y(SUB));
  const dip = B.Y(...W(6.5, 15.5)); merdiven(B, W, { u0: t0, u1: t1, v0: v1, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#a7a8a6', '#9c9d9b'], alin: '#7d7e7d' });
  const demir = { h: 0.95, renk: DEMIR, adim: ince ? 0.6 : 3 };
  for (const u of [t0 + 0.05, t1 - 0.05]) { korkuluk(B, [q(u, v0 + 0.1, SUB), q(u, v1, SUB)], demir); const w = W(u, v1 + 3), a = q(u, v1, SUB + 0.95), b = [w[0], dip + 0.95, w[1]]; B.boru(a, b, 0.04, DEMIR, { m: 4 }); B.boru([w[0], dip, w[1]], b, 0.035, DEMIR, { m: 4 }); if (ince) for (let i = 1; i < 6; i++) { const t = i / 6, h = y(SUB) + (dip - y(SUB)) * t, p = W(u, v1 + 3 * t); B.boru([p[0], h - 0.15, p[1]], [p[0], h + 0.95, p[1]], 0.018, DEMIR, { m: 3 }); } B.engel.push([...W(u, v1), ...w, 0.07]); }
  for (const u of [t0 + 0.25, t1 - 0.25]) { const p = W(u, v1 - 0.25); B.kutu(...p, 0.19, 0.19, y(SUB), y(SUB + 3), '#dddedb', { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.21]); }
  { const um = (t0 + t1) / 2, h0 = SUB + 3, tepe = SUB + 4.55, a = t0 - 0.3, b = t1 + 0.3, dis = v1 + 0.2;
    B.kutu(...W(um, (v0 + dis) / 2), (b - a) / 2, (dis - v0) / 2, y(h0 - 0.05), y(h0 + 0.2), '#dddedb', { U: W.U, alt: true });
    cokgen(B, [q(a, v0, h0 + 0.2), q(um, v0, tepe), q(um, dis, tepe), q(a, dis, h0 + 0.2)], '#6d7278', UST, TIP.SAC); cokgen(B, [q(um, v0, tepe), q(b, v0, h0 + 0.2), q(b, dis, h0 + 0.2), q(um, dis, tepe)], '#6d7278', UST, TIP.SAC);
    cokgen(B, [q(a, dis - 0.04, h0 + 0.2), q(b, dis - 0.04, h0 + 0.2), q(um, dis - 0.04, tepe)], ETEK, [W.V[0], 0, W.V[1]]);
    cokgen(B, [q(a + 0.4, dis - 0.01, h0 + 0.32), q(b - 0.4, dis - 0.01, h0 + 0.32), q(um, dis - 0.01, tepe - 0.17)], '#e4e5e2', [W.V[0], 0, W.V[1]]);
    LEV = { F: yuz(W(um - 1.9, dis), W(um + 1.9, dis)), y: [y(h0 + 0.3), y(h0 + 0.72)] }; }

  // ---- güney blokta küçük mavi sundurmalı ikinci kapı ----
  { const a = 16.4, b = 20.8, on = 7.5, d = 9.9; camKapi(B, S[0], a + 0.9 - GUNEY[0], b - 0.9 - GUNEY[0], y(0.35), y(2.75), { cerceve: '#2a2d31', kanat: 0.85 });
    B.kutu(...W((a + b) / 2, (on + d) / 2), (b - a) / 2, (d - on) / 2, y(-0.6), y(0.33), '#9c9d9b', { U: W.U }); yuruAlan(B, W, [a, on - 0.1, b, d], y(0.33));
    B.kutu(...W((a + b) / 2, d + 0.25), (b - a) / 2, 0.25, y(-0.6), y(0.17), '#93948f', { U: W.U }); yuruAlan(B, W, [a, d, b, d + 0.5], y(0.17));
    for (const u of [a + 0.25, b - 0.25]) { const p = W(u, d - 0.25); B.kutu(...p, 0.18, 0.18, y(0.33), y(3.1), MAVI, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
    const um = (a + b) / 2; B.kutu(...W(um, (on + d) / 2), (b - a) / 2 + 0.15, (d - on) / 2 + 0.15, y(3.05), y(3.3), MAVI, { U: W.U, alt: true });
    for (const [p0, p1] of [[a - 0.3, um], [um, b + 0.3]]) cokgen(B, [q(p0, on, p0 === um ? 4.3 : 3.3), q(p1, on, p1 === um ? 4.3 : 3.3), q(p1, d + 0.25, p1 === um ? 4.3 : 3.3), q(p0, d + 0.25, p0 === um ? 4.3 : 3.3)], '#6d7278', UST, TIP.SAC);
    cokgen(B, [q(a - 0.3, d + 0.2, 3.3), q(b + 0.3, d + 0.2, 3.3), q(um, d + 0.2, 4.3)], MAVI, [W.V[0], 0, W.V[1]]); }

  bayrak(B, W(11.6, 13.5), 7, 1.1, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 0.9, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), W(25.5, 30.2), W(51, 25.5), W(52, -16), W(-31, -15), W(-31.5, 14), W(-26, 31), W(2.5, 34.5), G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
}

const levhalar = () => [
  { F: LEV.F, s: [0.2, 3.6], y: LEV.y, o: 0.04, px: [640, 80], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#f3f4f1', 0, 0, w, h); dolgu(g, '#2c4a82', 0, h - 6, w, 6); yazi(g, 'SÜPHAN İLKOKULU', w / 2, h / 2 - 2, 62, '#152a5c', { en: w - 24 }); } },
];
export const suphanilkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_suphanilk', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_suphanilk', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const SUPHANILK_OLCU = { TABAN, YURU: [[W(6.5, 24), W(6.5, 17), W(6.5, 10.4)], [W(18.6, 20), W(18.6, 13), W(18.6, 8.4)], [W(6.5, 24), W(30, 16)]] };
