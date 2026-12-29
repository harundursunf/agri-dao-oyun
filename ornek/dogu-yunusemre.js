// Yunus Emre Anadolu Lisesi (Doğubayazıt, Sarıgül): dört katlı, kahve-krem duvarlı, kızıl damlı, iki ucu avluya çıkan kanatlı okul (kodla çizim).
//   YUNUSEMRE_YER | yunusemreVeri(sehir): dunyaKur'dan önce | yunusemreBos(x, z) | yunusemreKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güneydeki avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/yunusemre.jpg); yer, taban, kanatlar, avlu, saha uydudan (Bing ve Esri, ±3 m).
// TAHMİN: doğu, batı ve kuzey dış yüzler (ön cephenin düzeniyle çizildi), derinlikler, bahçe duvarı, araba kapısının yeri, sahanlık ve rampa ayrıntısı, ağaçlar; kat ve subasman boyu fotoğraftan.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-2357.7, -2438.3], ACI = 352, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve([-2356, -2377.4], 0); // güney duvarındaki araba kapısı, +v sokağa
const KREM = '#cbc2b0', KAHVE = '#9c8074', TAS = '#6f6b66', DAM = '#7f362f', ALIN = '#4f302c', AK = '#d6d4cc', SARI = '#d6ba2c';
const SUB = 1.8, KH = 3.25, SA = 14.8; // subasman, kat, saçak altı
const PL = [[-30.5, 5], [-18.6, 5], [-18.6, 0], [-12.2, 0], [-12.2, 0.8], [14.2, 0.8], [14.2, 0.2], [20, 0.2], [20, 10], [31, 10], [31, -23], [20, -23], [20, -20], [-18.6, -20], [-18.6, -23], [-30.5, -23]];
const TERAS = [-4.2, 0.8, 13.2, 4.8];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[-2427, -2376], [-2320.5, -2377], [-2320.5, -2420], [-2322.5, -2460], [-2323.5, -2485], [-2340, -2489], [-2377, -2473], [-2400, -2464], [-2427, -2454]];
const AVLU = [[-2392, -2437], [-2322.5, -2441], [-2321.5, -2378], [-2392, -2378]];
const YOL = [[-2356, -2371.1], G(0, -3)];
const AGAC = [[-2423, -2444, 0, 8], [-2419, -2449, 0, 7.4], [-2413, -2452, 0, 8.4], [-2401, -2459, 2, 4.6], [-2386, -2465, 2, 4.2], [-2424, -2434, 2, 4]];
export const YUNUSEMRE_YER = [{ x: -2373, z: -2430, r: 75 }];
export const yunusemreBos = (x, z) => x > -2430 && x < -2318 && z > -2492 && z < -2374 && icinde(x, z, KAMPUS);
export function yunusemreVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguYunusemre) return 0; const n = yerAc(sehir, 'yunusemre', TABAN, { sil: [W(0, -10)] }); duvarAyikla(sehir, yunusemreBos); duvarKes(sehir, yunusemreBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.doguYunusemre = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 9)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: '#e8e6e0' }, ORTAK = { ...pen, kat: 4, kh: KH, h: 1.7, alt: 0.9 };
  const A = { ...ORTAK, P: 2.62, w: 1.45 }, GEN = { ...ORTAK, P: 3.4, w: 2.9 }, DAR = { ...ORTAK, P: 1.5, w: 0.7 };
  const sira = (F, P, n = Math.floor((F.L - 0.2) / P.P), atla) => izgara(B, F, { ...P, n, pay: (F.L - n * P.P) / 2, atla });
  L.forEach((F, i) => {
    // subasman, kahve kuşak (1. ve 2. üst kat), taş dip
    parca(B, F, 0, F.L, y(-1), y(SUB), KREM, 0.004);
    pano(B, F, 0, F.L, y(SUB + KH), y(SUB + 3 * KH), KAHVE, 0.014);
    parca(B, F, -0.04, F.L + 0.04, y(-1), y(1.1), TAS, 0.05, TIP.TAS);
    if (i === 0 || i === 8) { // kanat ön yüzü: iç yandaki çıkıntılı pencere sütunu
      const s = i === 0 ? 9.75 : 2.4;
      izgara(B, F, { ...GEN, n: 1, pay: s - GEN.P / 2 });
      for (const k of [-1, 1]) parca(B, F, s + k * 1.95 - 0.13, s + k * 1.95 + 0.13, y(1.1), y(SA), AK, 0.07);
    } else if (i === 1) sira(F, DAR, 2);
    else if (i === 2) sira(F, DAR, 4);
    else if (i === 6) sira(F, DAR, 3);
    else if (i === 7) sira(F, { ...DAR, P: 2.4 }, 3);
    else if (i === 4) sira(F, A, 10, (s, k) => { const u = s - 12.2; return !k && ((u > 1.2 && u < 4.4) || (u > 6.2 && u < 9.4)); });
    else if (F.L > 3) sira(F, A);
    parca(B, F, 0, F.L, y(SUB - 0.06), y(SUB + 0.06), AK, 0.02);
  });
  // subasmandaki küçük bodrum pencereleri
  for (const s of [1.2, 2.9, 4.6]) tekPencere(B, L[2], s, y(1.2), 0.9, 0.5, pen);
  // yağmur boruları
  if (ince) for (const [u, v] of [[-30.4, 5.1], [-12.3, 0.1], [14.3, 0.9], [30.9, 10.1]]) { const p = W(u, v); B.boru([p[0], y(0.3), p[1]], [p[0], y(SA - 0.1), p[1]], 0.07, '#cfd2d0', { m: 5 }); }
  // merdiven kulesinin yükselen başı
  { const T = duvarlar(B, [[14.2, -6], [20, -6], [20, 0.2], [14.2, 0.2]].map(([u, v]) => W(u, v)), y(SA), 2.8, KREM, { borusuz: true }); if (ince) for (const u of [15.6, 17.1, 18.6]) tekPencere(B, T[2], u - 14.2, y(SA + 0.9), 0.7, 1.1, pen); }

  // ---- çatı ----
  [[-30.5, -23, -18.6, 5], [-18.6, -20, 20, 0.8], [20, -23, 31, 10]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.7, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.7) * 0.34, DAM, ALIN));
  kirma(B, W, [14.2, -6, 20, 0.2], y(SA + 3.04), 0.6, 1.5, DAM, ALIN);
  B.kutu(...W(24, -4), 0.45, 0.45, y(SA), y(SA + 3.6), '#8d8880', { U: W.U, ustRenk: '#3d3a38' });

  // ---- giriş sundurması: sahanlık, beyaz ayaklar, sarı alınlık, kısa kızıl saçak ----
  const [a, c, b, d] = TERAS, ON = yuz(W(a, d), W(b, d));
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  for (const [u0, u1] of [[a, 2.2], [8.9, b]]) { parca(B, ON, u0 - a, u1 - a, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...W(u0, d - 0.1), ...W(u1, d - 0.1), 0.12]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#bdb6a8', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const u of [-3.9, 0.6, 10.2, 12.9]) { B.kutu(...W(u, d - 0.35), 0.22, 0.22, y(SUB), y(4.6), AK, { U: W.U, ust: false }); B.engel.push([...W(u, d - 0.35), ...W(u + 0.01, d - 0.35), 0.24]); }
  const bv = d + 0.08;
  for (const F of [yuz(W(a, bv), W(b, bv)), yuz(W(a, c), W(a, bv)), yuz(W(b, bv), W(b, c))]) parca(B, F, 0, F.L, y(4.6), y(5.6), AK, 0);
  LEV = { F: yuz(W(-1.4, bv), W(12.4, bv)), y: [y(4.55), y(5.62)] };
  cokgen(B, [q(a, c, 4.6), q(b, c, 4.6), q(b, bv, 4.6), q(a, bv, 4.6)], '#c4c1b8', [0, -1, 0]);
  cokgen(B, [q(a - 0.35, bv + 0.4, 5.6), q(b + 0.35, bv + 0.4, 5.6), q(b, c + 2, 6.25), q(a, c + 2, 6.25)], DAM, UST, TIP.SAC);
  cokgen(B, [q(a, c + 2, 6.25), q(b, c + 2, 6.25), q(b, c, 6.25), q(a, c, 6.25)], DAM, UST, TIP.SAC);
  for (const t of [-1, 1]) { const u = t < 0 ? a : b; cokgen(B, [q(u + t * 0.35, bv + 0.4, 5.6), q(u, c + 2, 6.25), q(u, c, 6.25), q(u, c, 5.6)], ALIN, [W.U[0] * t, 0, W.U[1] * t]); }
  // koyu camlı iki kapı
  for (const u of [2.8, 7.8]) { const F = L[4], s = u + 12.2; camKapi(B, F, s - 0.9, s + 0.9, y(SUB), y(SUB + 2.6), { cerceve: '#2a2e32', kanat: 0.9, o: 0.06 }); parca(B, F, s - 0.9, s + 0.9, y(SUB), y(SUB + 1), '#23262a', 0.08, TIP.PVC); if (ince) parca(B, F, s - 0.04, s + 0.04, y(SUB), y(SUB + 2.6), '#23262a', 0.09, TIP.PVC); }
  // merdiven ve iki yanındaki ak yanaklar
  const dip = B.Y(...W(5.5, 8.5)), m = merdiven(B, W, { u0: 2.2, u1: 8.9, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#8e8b85', '#84817b'], alin: '#6d6a65' }), son = m.uc + 0.3;
  for (const [u0, u1] of [[1.75, 2.2], [8.9, 9.35]]) { prizma(B, W, [[d - 0.02, dip - 0.6], [son + 0.15, dip - 0.6], [son + 0.15, dip + 0.4], [d - 0.02, y(SUB + 0.6)]], u0, u1, AK); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, son + 0.15), 0.22]); }
  // solda ak engelli rampası kütlesi (eğik iki duvar)
  prizma(B, W, [[d, dip - 0.6], [6.4, dip - 0.6], [6.4, dip + 1.35], [d, dip + 1.35]], -5.6, 0.4, AK);
  prizma(B, W, [[d, dip + 1.35], [5.7, dip + 1.35], [5.7, dip + 2.1], [d, dip + 2.1]], -3, 1.7, AK);
  for (const [p, r] of [[[-5.6, 6.3], [1.6, 6.3]], [[-5.5, 4.9], [-5.5, 6.3]], [[1.6, 4.9], [1.6, 6.3]]]) B.engel.push([...W(...p), ...W(...r), 0.15]);
}

function avlu(B) {
  const ince = !B.mobil, yesil = '#3f6b50';
  tel(B, [G(-3.35, 0), ...[[-2427, -2376], [-2427, -2454], [-2400, -2464], [-2377, -2473], [-2340, -2489], [-2323.5, -2485], [-2322.5, -2460], [-2320.5, -2420], [-2320.5, -2377]], G(3.35, 0)], { duvar: '#aaa397', ust: '#bdb7aa', dh: 0.8, h: 1.8, demir: '#2f3336', adim: 3.2, ince: false });
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#aaa397', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
  // doğudaki açık renk zeminli, yeşil telli saha
  const [x0, z0, x1, z1] = [-2339.5, -2416, -2323, -2383.5], g = (x, z, e) => [x, B.Y(x, z) + e, z];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const a = x0 + (x1 - x0) * i / 3, b = x0 + (x1 - x0) * (i + 1) / 3, c = z0 + (z1 - z0) * j / 6, d = z0 + (z1 - z0) * (j + 1) / 6; cokgen(B, [g(a, c, 0.05), g(b, c, 0.05), g(b, d, 0.05), g(a, d, 0.05)], '#c9c4b6', UST); }
  const KOSE = [[x0, -2401], [x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, -2397]];
  for (let i = 1; i < KOSE.length; i++) { const a = KOSE[i - 1], b = KOSE[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (ince ? 3 : 8))), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; B.engel.push([...a, ...b, 0.1]);
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, h = B.Y(x, z); B.kutu(x, z, 0.05, 0.05, h - 0.1, h + 3, yesil, { ust: false }); if (k < n) { const x2 = a[0] + (b[0] - a[0]) * (k + 1) / n, z2 = a[1] + (b[1] - a[1]) * (k + 1) / n; for (const t of ince ? [0.3, 1.1, 2, 2.95] : [1.1, 2.95]) for (const s of [-1, 1]) B.A.cok([g(x, z, t), g(x2, z2, t), g(x2, z2, t + 0.06), g(x, z, t + 0.06)], yesil, [nx * s, 0, nz * s]); } } }
  // soldaki ak kale direkleri ve gri çöp kovaları
  { const p = [W(-24.5, 15), W(-20, 15)], h = B.Y(...p[0]); for (const r of p) { B.boru([r[0], h - 0.1, r[1]], [r[0], h + 2.2, r[1]], 0.06, AK, { m: 5 }); B.engel.push([...r, r[0] + 0.01, r[1], 0.1]); } B.boru([p[0][0], h + 2.2, p[0][1]], [p[1][0], h + 2.2, p[1][1]], 0.06, AK, { m: 5 }); }
  for (const u of [-27, -25.3, -23.6, -21.9]) { const p = W(u, 7), h = B.Y(...p); B.kutu(...p, 0.6, 0.4, h - 0.05, h + 1, '#6e7579', { U: W.U, ustRenk: '#565c60' }); B.engel.push([...W(u - 0.5, 7), ...W(u + 0.5, 7), 0.4]); }
  // bayrak direği (fotoğrafta cephede asılı bayrak)
  { const p = W(15.5, 7); bayrak(B, p, 9, 1.1, 2.99); B.engel.push([...p, p[0] + 0.01, p[1], 0.5]); }
  for (const u of [11, 12.6]) ladin(B, W(u, 6.6), 1.6);
}

const levhalar = () => [
  { F: LEV.F, s: [0, LEV.F.L], y: LEV.y, o: 0.06, px: [1024, 80], isiksiz: true, ciz: (g, w, h) => { dolgu(g, SARI, 0, 0, w, h); const r = '#17191c'; yazi(g, 'AĞRI - DOĞUBAYAZIT', w / 2, h * 0.21, h * 0.3, r, { en: w * 0.6 }); yazi(g, 'YUNUS EMRE ANADOLU LİSESİ', w / 2, h * 0.68, h * 0.66, r, { en: w - 40 }); } },
];
export const yunusemreKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_yunusemre', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_yunusemre', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const YUNUSEMRE_OLCU = { TABAN, YURU: [[G(0, -8), W(5.5, 16), W(5.5, 2)], [W(2.8, 2), W(7.8, 2)], [W(5.5, 16), W(-18, 18)], [W(5.5, 16), W(18, 16)]] };
