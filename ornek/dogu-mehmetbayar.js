// Mehmet Bayar Ortaokulu (Doğubayazıt, Hürriyet Mah. kuzeyi): dört katlı, altı mavi-gri üstü beyaz okul; batı avlusunda ayaklı giriş ve mor tabela (kodla çizim).
//   MEHMETBAYAR_YER | mehmetbayarVeri(sehir): dunyaKur'dan önce | mehmetbayarBos(x, z) | mehmetbayarKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: batı avlusundan fotoğraf (iletisim/kurumlar/foto-dogubayazit/ucuncu/mehmetbayar.jpg); yer, taban, güneydeki girinti, doğu çıkıntısı ve araba kapısı uydudan (Bing ve Esri, ±2 m).
// Bakanlık noktası (-4775, -7146) boş araziye düşüyor; yer uydu görüntüsünden seçildi.
// TAHMİN: doğu, kuzey ve güney dış yüzler (ön cephenin düzeniyle çizildi), güneybatı köşedeki ikinci giriş, doğu çıkıntısının biçimi, sundurmanın ölçüsü, bahçe duvarı.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-5016.7, -6689], W = cerceve(O, 89.4), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-5032, -6652], 0); // güney duvarındaki araba kapısı, +v dışarıya (asfalt yola)
const MAVI = '#949ca8', KREM = '#dad8d2', MOR = '#3d3468', DAM = '#7f3a37', ALIN = '#6d6560', TAS = '#7d786f', AYAK = '#cfc8ba', CAM = '#e8eae9';
const SUB = 1.3, KH = 3.3, SA = SUB + 4 * KH + 0.1;
const PL = [[-20.2, 11.6], [16.7, 11.6], [16.7, 6.5], [20.7, 6.5], [20.7, -11.7], [-20.2, -11.7]];
const T1 = [-16, 11.6, -7, 14], T2 = [16.9, 6.5, 20.7, 8.8], EK = [2.4, -15.8, 10.2, -11.7];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), ek: dunya(W, EK), teras: dunya(W, T1), teras2: dunya(W, T2) };
const KAMPUS = [[-5048, -6730], [-4996, -6730], [-4996, -6653], [-5048, -6652]];
const AVLU = [[-5047.5, -6729], [-5027, -6729], [-5027, -6653], [-5047.5, -6653]];
const YOL = [[-5032, -6646.25], G(0, -3)];
export const MEHMETBAYAR_YER = [{ x: -5022, z: -6690, r: 52 }];
export const mehmetbayarBos = (x, z) => x > -5055 && x < -4990 && z > -6735 && z < -6645 && icinde(x, z, KAMPUS);
export function mehmetbayarVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguMehmetbayar) return 0; const n = yerAc(sehir, 'mehmetbayar', TABAN, { sil: [W(0, 0), [-5046, -6663]], temiz: [KAMPUS] }); duvarAyikla(sehir, mehmetbayarBos); duvarKes(sehir, mehmetbayarBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter((a) => !mehmetbayarBos(a[0], a[1]));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 2 }); sehir.doguMehmetbayar = true; return n;
}

let LEV = [];
function yapi(B) {
  const zt = B.Y(...W(-2, 18)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: CAM, cerceve: CAM }, iz = { ...pen, kat: 4, kh: KH, w: 1.2, h: 1.75, alt: 0.9 };
  L.forEach((F, i) => {
    pano(B, F, 0, F.L, y(SUB), y(SUB + 2 * KH), MAVI, 0.012);
    parca(B, F, -0.03, F.L + 0.03, y(-1), y(SUB + 0.06), TAS, 0.05, TIP.TAS);
    if (F.L < 2) return;
    let n, pay, P;
    if (i === 0) { n = 14; P = 2.04; pay = 8; } // ön yüz: kuzey ucu sağır
    else if (i === 1) return; // güney girintisinin dar yüzü sağır
    else if (i === 2) { n = 2; P = 1.6; pay = (F.L - n * P) / 2; }
    else { P = 2.5; n = Math.floor((F.L - 0.8) / P); pay = (F.L - n * P) / 2; }
    // ortaokul sundurmasının altı ve ilkokul kapısı: zemin penceresi yok
    izgara(B, F, { ...iz, n, P, pay, atla: (s, k) => (i === 0 && !k && s > 4 && s < 13.6) || (i === 2 && !k) });
    for (let j = 0; j < n; j += 1) { const s = pay + P * (j + 0.5); if ((i === 0 && s > 3.8 && s < 13.8) || i === 2 || (!ince && j % 2)) continue; tekPencere(B, F, s, y(0.45), 0.8, 0.45, pen); }
  });

  // ---- giriş sundurması: sahanlık, merdiven, dört köşe ayak, kırmızı alınlı düz eğimli dam ----
  const [a, c, b, d] = T1, V = 17, M = (a + b) / 2;
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#b5aea0', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.12]); }
  for (const [s0, s1] of [[a, M - 2.6], [M + 2.6, b]]) { parca(B, yuz(W(a, d), W(b, d)), s0 - a, s1 - a, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...W(s0, d - 0.1), ...W(s1, d - 0.1), 0.1]); }
  const m = merdiven(B, W, { u0: M - 2.6, u1: M + 2.6, v0: d, ust: y(SUB), alt: B.Y(...W(M, 17)), bas: 0.34, h: 0.165, renk: ['#b9b3a7', '#aea89c'], alin: '#938d82' });
  for (const u of [M - 2.75, M + 2.75]) { B.duvar(W(u, d), W(u, m.uc + 0.3), 0.7, 0.22, TAS, { ust: AYAK }); B.engel.push([...W(u, d), ...W(u, m.uc + 0.3), 0.14]); if (ince) B.boru(q(u, d, SUB + 0.95), [W(u, m.uc + 0.2)[0], y(1), W(u, m.uc + 0.2)[1]], 0.035, '#2a2e33', { m: 4 }); }
  for (const u of [a + 0.3, b - 0.3]) for (const v of [d - 0.2, V - 0.3]) { B.kutu(...W(u, v), 0.26, 0.26, y(-0.4), y(SUB + 3), '#a3aab3', { U: W.U, ust: false }); B.engel.push([...W(u, v), ...W(u + 0.01, v), 0.3]); }
  const k0 = SUB + 2.9, k1 = SUB + 3.6;
  for (const F of [yuz(W(a, V), W(b, V)), yuz(W(a, c), W(a, V)), yuz(W(b, V), W(b, c))]) parca(B, F, 0, F.L, y(k0), y(k1), '#c3c6ca', 0);
  cokgen(B, [q(a, c, k0), q(b, c, k0), q(b, V, k0), q(a, V, k0)], '#bdb7aa', [0, -1, 0]);
  cokgen(B, [q(a - 0.35, c, k1 + 0.5), q(b + 0.35, c, k1 + 0.5), q(b + 0.35, V + 0.35, k1 + 0.04), q(a - 0.35, V + 0.35, k1 + 0.04)], DAM, [W.V[0] * 0.13, 0.99, W.V[1] * 0.13], TIP.SAC);
  B.boru(q(a - 0.35, V + 0.36, k1 + 0.04), q(b + 0.35, V + 0.36, k1 + 0.04), 0.12, DAM, { m: 4 });
  for (const u of [a - 0.35, b + 0.35]) { B.boru(q(u, V + 0.36, k1 + 0.04), q(u, c, k1 + 0.5), 0.1, DAM, { m: 4 }); }
  // ayaktaki çanak anten
  { const p = q(b - 0.3, V + 0.1, SUB + 2.2), r = q(b - 0.3, V + 0.2, SUB + 2.2); B.boru(p, r, 0.42, '#c9cbcd', { m: ince ? 9 : 5 }); }
  { const F = L[0], s = M + 20.2; camKapi(B, F, s - 1.3, s + 1.3, y(SUB), y(SUB + 2.5), { cerceve: '#2a2e33', kanat: 0.65, o: 0.06 }); }
  // ön yüzdeki tabelanın yuvası
  LEV[0] = { F: L[0], y: [y(SUB + 6.1), y(SUB + 7.35)] };

  // ---- doğu çıkıntısı: tek katlı arka giriş ----
  { const [u0, v0, u1, v1] = EK, E = duvarlar(B, [W(u0, v1), W(u0, v0), W(u1, v0), W(u1, v1)].reverse(), y(-0.2), SUB + 3, MAVI, { borusuz: true }); camKapi(B, E[1], 2.8, 5, y(0), y(2.4), { cerceve: '#2a2e33', kanat: 0.9, o: 0.06 }); kirma(B, W, [u0, v0, u1, v1], y(SUB + 3), 0.35, 0.7, DAM, ALIN); }

  // ---- ilkokul girişi (güneybatı köşe): sahanlık, merdiven, taş yanaklar, kırmızı saçak ----
  const [e, f, g, h] = T2;
  cokgen(B, [q(e, f, SUB), q(g, f, SUB), q(g, h, SUB), q(e, h, SUB)], '#b5aea0', UST, TIP.MERMER); yuruAlan(B, W, [e, f - 0.05, g, h + 0.01], y(SUB));
  { const F = yuz(W(g, h), W(g, f)); parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.1]); }
  const m2 = merdiven(B, W, { u0: e + 0.35, u1: g - 0.35, v0: h, ust: y(SUB), alt: B.Y(...W(18.8, 12)), bas: 0.34, h: 0.165, renk: ['#b9b3a7', '#aea89c'], alin: '#938d82' });
  for (const u of [e + 0.18, g - 0.18]) { B.duvar(W(u, h), W(u, m2.uc + 0.3), 1.1, 0.32, TAS, { ust: AYAK }); B.engel.push([...W(u, h), ...W(u, m2.uc + 0.3), 0.18]); }
  camKapi(B, L[2], 0.8, 2.7, y(SUB), y(SUB + 2.5), { cerceve: '#2a2e33', kanat: 0.9, o: 0.06 });
  { const S = 10; cokgen(B, [q(e - 0.3, f, SUB + 3.4), q(g + 0.3, f, SUB + 3.4), q(g + 0.3, S, SUB + 2.95), q(e - 0.3, S, SUB + 2.95)], DAM, [W.V[0] * 0.13, 0.99, W.V[1] * 0.13], TIP.SAC);
    cokgen(B, [q(e - 0.3, f, SUB + 3.35), q(g + 0.3, f, SUB + 3.35), q(g + 0.3, S, SUB + 2.9), q(e - 0.3, S, SUB + 2.9)], '#bdb7aa', [0, -1, 0]);
    B.boru(q(e - 0.3, S, SUB + 2.93), q(g + 0.3, S, SUB + 2.93), 0.1, DAM, { m: 4 }); }

  // ---- çatı ----
  [[-20.2, -11.7, 0, 11.6], [-4, -11.7, 20.7, 6.5], [-4, -2, 16.7, 11.6]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.7, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.7) * 0.28, DAM, ALIN));
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#968f83', ust: '#bdb6a8', dh: 0.95, kal: 0.26, h: 1.8, demir: '#3a4046', adim: 3.2, ince: false };
  tel(B, [G(3.6, 0), ...[2, 1, 0, 3].map((i) => KAMPUS[i]), G(-3.6, 0)], T);
  for (const s of [-3.6, 3.6]) { const p = G(s, 0), h = B.Y(...p); B.kutu(...p, 0.25, 0.25, h - 0.5, h + 2.1, '#bdb6a8', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.7, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#3a4046' }); kanat(B, G(-6.3, -0.45), G(-3.7, -0.32), { h: 1.7, demir: '#3a4046' }); rampa(B, G, [-3, 3, -2.8, -5.75, -10]);
  // giriş önündeki bayrak direği
  { const p = W(-6, 16.5), h = B.Y(...p); B.kutu(...p, 0.3, 0.3, h - 0.2, h + 0.25, '#bdb6a8', { U: W.U }); bayrak(B, p, 8.6, 0.8, 2); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
}

const levhalar = () => [
  { F: LEV[0].F, s: [20.4, 24.6], y: LEV[0].y, o: 0.07, px: [640, 192], isiksiz: true, ciz: (g, w, h) => { dolgu(g, MOR, 0, 0, w, h); dolgu(g, '#eceded', 8, 8, 150, h - 16); g.strokeStyle = '#8c3b45'; g.lineWidth = 6; g.beginPath(); g.arc(83, h / 2, 56, 0, 7); g.stroke(); const r = '#eef0ee'; yazi(g, 'AĞRI - DOĞUBAYAZIT', 398, 36, 28, r, { en: w - 185 }); yazi(g, 'MEHMET BAYAR', 398, 96, 56, r, { en: w - 185 }); yazi(g, 'ORTAOKULU', 398, 154, 56, r, { en: w - 185 }); } },
];
export const mehmetbayarKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_mehmetbayar', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_mehmetbayar', O, zemin, levhalar(), { mobil, boy: 1024 }); };
export const MEHMETBAYAR_OLCU = { TABAN, YURU: [[G(0, -8), W(-4, 24), W(-11.5, 22), W(-11.5, 13)], [W(-4, 22), W(8, 22), W(18.8, 15), W(18.8, 8)]] };
