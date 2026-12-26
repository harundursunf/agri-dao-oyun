// İMKB Gazi İlkokulu ve Ortaokulu (Ağrı Merkez, Valilik'in arkası): iki kanatlı pembe-krem okul, köşe köşkleri, kemerli giriş, taş bodrum, kulübe ve demir kapı, brandalı spor salonu (kodla çizim).
//   IMKB_YER | imkbVeri(sehir): dunyaKur'dan önce | imkbBos(x, z) | imkbKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: doğu cephe, güney uçlar, giriş, köşkler, kulübe, çit okulun sitesindeki sokak fotoğrafından (imkbgazi.meb.k12.tr, 2021-12; ölçüler fotoğrafın kamera açısı çözülerek); yer, taban, çatı, avlu, salon uydudan (±1 m).
//   İki okul aynı yapıdadır (Bakanlığın iki noktası da bunun üstüne düşer). Girişteki mavi tabelanın yazısı fotoğrafta OKUNMUYOR: Bakanlıktaki okul adları yazıldı.
// TAHMİN: kuzey ve batı cepheler, kuzey köşkleri (uyduda gölgeleri var), teras ve merdivenin boyu, salonun iki ucu.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, izgara, camKapi, parca, cokgen, tekPencere, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, kemer, kemerDelik, kemerIc, boyda, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1376.35, 470], W = cerceve(O, 0), G = cerceve([-1333, 494.5], -90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (avluya); G: kapı, +v yola
const PEMBE = '#b7867f', KREM = '#e3d5b3', TAS = '#a49a86', SACAK = '#8a3c36', DAM = '#b65f4c', BEYAZ = '#f1efe9', DEMIR = '#2c2b2b', AYAK = '#a8615a';
const TASH = 1.7, KOT = 2.95, KH = 3.45, H = 4 * KH; // TASH: moloz taş bodrumun yerden boyu; KOT: zemin katın yerden yüksekliği
const KOL = { bati: [-31.15, -22, -20, 12], dogu: [20, -22, 31.15, 12] }, ORTA = [-20.2, -17.5, 20.2, 0.9], KULE = [-10.3, -7.7], TERAS = [-5, 0.9, 6.6, 5.4], MER = [-2.3, 3.9], REVAK = [-2.4, 0.9, 4, 4.2];
const SALON = [-5.65, 41, 38.85, 66.5], KULUBE = [37.9, 29.2, 41.9, 33.4], SAHA = [[-1402.5, 511], [-1382.5, 511], [-1382.5, 545], [-1402.5, 545]];
const TABAN = { bati: dunya(W, KOL.bati), dogu: dunya(W, KOL.dogu), orta: dunya(W, ORTA), teras: dunya(W, TERAS), salon: dunya(W, SALON), kulube: dunya(W, KULUBE) };
const KAMPUS = [[-1426, 433.6], [-1333.3, 432.8], [-1332.7, 545.5], [-1426, 545.5]];
const AVLU = [[-1426, 440], [-1343, 440], [-1343, 490], [-1333, 491], [-1333, 498], [-1343, 499.5], [-1343, 503], [-1426, 503]], ALTY = [[-1403, 508], [-1336, 508], [-1336, 545], [-1403, 545]];
const YOL = [[-1326.2, 494.5], [-1333, 494.5], [-1341, 494.5]], RAMPA = [-2.5, 2.5, -7.8, -10.5, -15];
const AGAC = [[-1415, 502.5, 2, 6.4], [-1409.5, 505, 2, 6.8], [-1403.5, 503, 2, 6], [-1383.5, 503.5, 2, 6.6], [-1379, 505.5, 2, 6], [-1370, 504.5, 2, 6.2], [-1365, 503, 2, 6.8], [-1360, 505, 2, 6.4], [-1355, 503.2, 2, 6.9], [-1350.5, 505.4, 2, 6], [-1338.2, 446, 2, 4.6], [-1338, 458, 2, 5.2], [-1338.4, 470, 2, 4.8], [-1338, 482, 2, 5.4], [-1419, 516, 2, 5.6], [-1414, 524, 2, 6], [-1420, 531, 3, 4.6]];
export const IMKB_YER = [{ x: -1376, z: 480, r: 80 }];
export const imkbBos = (x, z) => x > -1426 && x < -1332 && z > 432 && z < 546 && icinde(x, z, KAMPUS);
export function imkbVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezImkb) return 0; const n = yerAc(sehir, 'imkb', TABAN); duvarAyikla(sehir, imkbBos); duvarKes(sehir, imkbBos, 2.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(ALTY), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5); sehir.merkezImkb = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const z0 = B.Y(...W(0, 13)) + 0.04, y0 = z0 + KOT, y = (k, h = 0) => y0 + k * KH + h, tepe = y0 + H, n = B.mobil ? 3 : 6, pen = { stil: 1, sove: BEYAZ };
  const ust = (F, s, w = 1.35) => tekPencere(B, F, s, y(3, 0.95), w, 1.95, { ...pen, N: kemer(s - w / 2, s + w / 2, y(3, 0.95), y(3, 2.25), 0.65, { n }), o: 0.05 }), tas = (F) => { parca(B, F, 0, F.L, z0 - 1, z0 + TASH, TAS, 0.07, TIP.TAS); parca(B, F, 0, F.L, z0 + TASH - 0.02, z0 + TASH + 0.1, '#bdb3a0', 0.1); parca(B, F, 0, F.L, z0 + TASH + 0.08, y0 + 0.55, F.duvar.renk, 0.02); };
  const cephe = (F, adet) => { const P = F.L / adet; izgara(B, F, { kat: 3, kh: KH, n: adet, P, pay: 0, w: 1.35, h: 1.8, alt: 0.95, ...pen }); for (let e = 0; e < adet; e++) ust(F, (e + 0.5) * P); };
  // kanatlar: dış yüz krem, uçlar ve avluya bakan yüz pembe; dış yüzde çatıyı aşan merdiven kulesi
  for (const ad of ['bati', 'dogu']) {
    const [a, b, c, d] = KOL[ad], dogu = ad === 'dogu', x = dogu ? c : a, ic = dogu ? a : c, P = dogu ? [[a, d], [c, d], [c, KULE[1]], [c, KULE[0]], [c, b], [a, b]] : [[a, d], [c, d], [c, b], [a, b], [a, KULE[0]], [a, KULE[1]]], L = duvarlar(B, P.map((q) => W(...q)), y0, H, PEMBE, { borusuz: true }), D = dogu ? [L[1], L[3]] : [L[5], L[3]], I = dogu ? L[5] : L[1], kuzey = dogu ? L[4] : L[2];
    D.forEach((F) => { F.duvar.renk = KREM; }); L.forEach(tas); cephe(D[0], 7); cephe(D[1], 3); for (const s of [3, 5.6]) for (let k = 0; k < 3; k++) tekPencere(B, kuzey, s, y(k, 0.95), 1.35, 1.8, pen); for (const s of [3, 5.6]) ust(kuzey, s);
    for (const v of [2.9, 5.5, 8.1]) { for (let k = 0; k < 3; k++) tekPencere(B, I, boyda(I, W(ic, v)), y(k, 0.95), 1.35, 1.8, pen); ust(I, boyda(I, W(ic, v))); } tekPencere(B, L[0], 6, z0 + 1.05, 0.55, 0.5, { stil: 1, sove: TAS, o: 0.09 });
    kirma(B, W, [a, b, c, d], tepe, 0.75, 2.35, DAM, SACAK);
    { const r = dogu ? [x, KULE[0], x + 0.85, KULE[1]] : [x - 0.85, KULE[0], x, KULE[1]], K = yuzler(dunya(W, r)), F = K[dogu ? 1 : 3], t = tepe + 1.7; for (const Q of K) parca(B, Q, 0, Q.L, z0 - 1, t, PEMBE, 0); for (const Q of yuzler(dunya(W, [dogu ? x - 2.4 : x, KULE[0], dogu ? x : x + 2.4, KULE[1]]))) parca(B, Q, 0, Q.L, tepe - 0.4, t, PEMBE, 0); const m = W(dogu ? x - 0.78 : x + 0.78, -9); B.kutu(...m, 1.8, 1.5, t, t + 0.22, SACAK, { U: W.U, alt: true }); for (const q of [0.4, 1.4, 2.4, 3.35]) camKapi(B, F, 0.75, 1.85, y(q, 0.4), y(q, 2.6), { cerceve: BEYAZ, kanat: 0.55, o: 0.04 }); B.engel.push([...F.a, ...F.b, 0.2]); }
    // köşe köşkleri: avluya bakan köşelerde, çatının üstünde dört ayaklı açık kat ve sivri külah
    for (const guney of [true, false]) { const u0 = dogu ? a - 0.35 : c - 3, r = guney ? [u0, d - 2.95, u0 + 3.35, d + 0.35] : [u0, b - 0.35, u0 + 3.35, b + 2.95], K = yuzler(dunya(W, r)), t = tepe + 0.75; K.forEach((Q) => parca(B, Q, 0, Q.L, z0 + TASH, t, PEMBE, 0)); K.forEach((Q) => parca(B, Q, 0, Q.L, z0 - 1, z0 + TASH + 0.02, TAS, 0.05, TIP.TAS));
      const q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }; cokgen(B, [q(r[0], r[1], t), q(r[2], r[1], t), q(r[2], r[3], t), q(r[0], r[3], t)], '#9c8f86', UST); for (const u of [r[0] + 0.22, r[2] - 0.22]) for (const v of [r[1] + 0.22, r[3] - 0.22]) B.kutu(...W(u, v), 0.22, 0.22, t, t + 2.2, PEMBE, { U: W.U, ust: false }); if (!B.mobil) korkuluk(B, [[r[0] + 0.2, r[1] + 0.2], [r[2] - 0.2, r[1] + 0.2], [r[2] - 0.2, r[3] - 0.2], [r[0] + 0.2, r[3] - 0.2], [r[0] + 0.2, r[1] + 0.2]].map(([u, v]) => q(u, v, t)), { h: 0.8, renk: '#5c4a46', engel: false }); kirma(B, W, r, t + 2.2, 0.8, 1.25, DAM, SACAK);
      if (guney) { const F = K[0], s = F.L / 2; for (const k of [1, 2]) tekPencere(B, F, s, y(k, 0.95), 1.5, 1.8, pen); ust(F, s, 1.5); for (const e of [-0.45, 0.45]) tekPencere(B, F, s + e, y(0, 0.9), 0.42, 1.7, pen); } }
  }
  // orta bölüm: krem; girişin solunda cam şeritli merdiven kulesi
  const L = duvarlar(B, dunya(W, ORTA), y0, H, KREM, { borusuz: true }), F = L[0], sF = (u) => u - ORTA[0]; [L[0], L[2]].forEach(tas); cephe(L[2], 14); kirma(B, W, [-22.5, ORTA[1], 22.5, ORTA[3]], tepe + 0.012, 0.75, 3.1, DAM, SACAK);
  for (const u of [-18.4, -15.8, -13.2, ...Array.from({ length: 10 }, (_, i) => -6.3 + i * 2.55)]) { ust(F, sF(u), 1.25); for (let k = 0; k < 3; k++) if (k > 1 || u < -5 || u > 5) tekPencere(B, F, sF(u), y(k, 0.95), 1.25, 1.8, pen); }
  { const r = [-11.2, 0.9, -8.2, 1.7], K = yuzler(dunya(W, r)), t = tepe + 0.7; for (const Q of K) parca(B, Q, 0, Q.L, z0 - 1, t, KREM, 0); for (const Q of yuzler(dunya(W, [-11.2, -2.4, -8.2, 0.9]))) parca(B, Q, 0, Q.L, tepe - 0.4, t, KREM, 0); kirma(B, W, [-11.2, -2.4, -8.2, 1.7], t, 0.3, 0.9, DAM, SACAK); parca(B, K[0], 0.75, 2.25, y(0, 0.5), y(3, 2.6), '#6d3f3a', 0.03); for (let k = 0; k < 4; k++) camKapi(B, K[0], 0.9, 2.1, y(k, k ? 0.05 : 0.6), y(k, k === 3 ? 2.45 : 3.35), { cerceve: '#c9b9a4', kanat: 0.4, o: 0.05 }); B.engel.push([...K[0].a, ...K[0].b, 0.2]); }
  // teras: moloz taş yüzlü; önünde taş merdiven
  const q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, kot = y0 - 0.05, [t0, , t1, tv] = TERAS, yer = B.Y(...W(1, 11)), on = yuz(W(t0, tv), W(t1, tv)); cokgen(B, [q(t0, 0.9, kot), q(t1, 0.9, kot), q(t1, tv, kot), q(t0, tv, kot)], '#a39d92', UST, TIP.MERMER); yuruAlan(B, W, [t0, 0.88, t1, tv + 0.02], kot);
  for (const [a, b] of [[t0, MER[0]], [MER[1], t1]]) parca(B, on, a - t0, b - t0, yer - 0.9, kot, TAS, 0, TIP.TAS); for (const u of [t0, t1]) { const K = u === t0 ? yuz(W(u, 0.9), W(u, tv)) : yuz(W(u, tv), W(u, 0.9)); parca(B, K, 0, K.L, yer - 0.9, kot, TAS, 0, TIP.TAS); }
  const { uc } = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: tv, ust: kot, alt: yer, bas: 0.3, renk: ['#a59f94', '#9d978c'], alin: '#7b766d' });
  for (const [a, b] of [[MER[0] - 0.3, MER[0]], [MER[1], MER[1] + 0.3]]) { prizma(B, W, [[tv - 0.01, yer - 0.5], [uc + 0.5, yer - 0.5], [uc + 0.5, yer + 0.35], [tv - 0.01, kot + 0.3]], a, b, '#8d8a84', { ust: '#a6a29a', tip: TIP.BETON }); B.engel.push([...W((a + b) / 2, tv), ...W((a + b) / 2, uc + 0.5), 0.16]); }
  korkuluk(B, [q(t0 + 0.08, 1.2, kot), q(t0 + 0.08, tv - 0.08, kot), q(MER[0] - 0.3, tv - 0.08, kot)]); korkuluk(B, [q(MER[1] + 0.3, tv - 0.08, kot), q(t1 - 0.08, tv - 0.08, kot), q(t1 - 0.08, 1.2, kot)]);
  // kemerli revak: önde üç, yanlarda birer kemer; üstü korkuluklu balkon ve ince sundurma
  { const [a, , c, d] = REVAK, P = kot, K = [yuz(W(a, d), W(c, d)), yuz(W(c, d), W(c, 0.9)), yuz(W(a, 0.9), W(a, d))], t = P + 7.35, kal = 0.45; K.forEach((R, i) => { const m = i ? 1 : 3, g = R.L / m; for (let e = 0; e < m; e++) { const N = kemer(e * g + 0.27, (e + 1) * g - 0.27, P, P + 4.4, i ? 1 : 0.8, { n: B.mobil ? 3 : 8 }); kemerDelik(B, R, [e * g, (e + 1) * g], [P, t], N, PEMBE); kemerIc(B, R, N, -kal, 0, '#8f625d'); if (!B.mobil) kemerDelik(B, { ...R, n: R.n.map((v) => -v) }, [e * g, (e + 1) * g], [P, P + 5.7], N, '#99706a', { o: -kal }); } for (let e = 0; e <= m; e++) { const p = R.P(Math.min(R.L - 0.1, Math.max(0.1, e * g)), 0); B.engel.push([p[0], p[2], p[0] + 0.01, p[2], 0.3]); } });
    cokgen(B, [q(a, 0.9, P + 5.7), q(c, 0.9, P + 5.7), q(c, d, P + 5.7), q(a, d, P + 5.7)], '#cdb9ad', ALT); cokgen(B, [q(a, 0.9, P + 6.4), q(c, 0.9, P + 6.4), q(c, d, P + 6.4), q(a, d, P + 6.4)], '#8d8178', UST); for (const R of K) parca(B, R, -0.06, R.L + 0.06, t, t + 0.14, SACAK, 0.06, TIP.METAL);
    camKapi(B, F, sF(-0.9), sF(2.5), P + 0.02, P + 2.7, { cerceve: '#6b4a3e', kanat: 0.85 }); camKapi(B, F, sF(-0.9), sF(2.5), P + 2.8, P + 4.4, { cerceve: '#6b4a3e', kanat: 0.85 }); for (const u of [-1.7, 3.3]) tekPencere(B, F, sF(u), P + 1, 0.8, 1.7, pen); camKapi(B, F, sF(0.2), sF(1.4), P + 6.45, P + 8.7, { cerceve: BEYAZ, kanat: 0.6 }); B.lamba.push(q(0.8, 2.6, P + 5.5));
    const S = [P + 9.75, P + 9.25]; for (const D of [UST, ALT]) cokgen(B, [q(a - 0.2, 1, S[0]), q(c + 0.2, 1, S[0]), q(c + 0.2, d + 0.5, S[1]), q(a - 0.2, d + 0.5, S[1])].map((v) => [v[0], v[1] - (D === ALT ? 0.05 : 0), v[2]]), '#8b8277', D, TIP.SAC); for (const u of [a + 0.1, (a + c) / 2, c - 0.1]) B.boru(q(u, d - 0.1, t), q(u, d - 0.1, S[1] + 0.05), 0.045, '#6d655c', { m: 5 }); if (!B.mobil) for (const v of [2, 3.2, d + 0.4]) { const h = S[0] + ((S[1] - S[0]) * (v - 1)) / (d - 0.5) - 0.09; B.boru(q(a - 0.2, v, h), q(c + 0.2, v, h), 0.04, '#6d655c', { m: 4 }); }
    ON = { F: K[0], y: P + 6.05 }; }
}
// brandalı salon: doğu-batı uzanan beşik tonoz; açık renk branda, üç yerde ikişer yeşil şerit, eteği yeşil
function salon(B) {
  const [a, b, c, d] = SALON, z = Math.min(...dunya(W, SALON).map((p) => B.Y(...p))) + 0.02, m = (b + d) / 2, R = (d - b) / 2, n = B.mobil ? 6 : 14, Hs = 8.2, BEJ = '#e8e2cd', YES = '#6f9f74', q = (u, i) => { const t = (Math.PI * i) / n, w = W(u, m + R * Math.cos(t)); return [w[0], z + Hs * Math.sin(t) ** 0.85, w[1]]; }, nn = (i) => { const t = (Math.PI * i) / n, v = [0, R * Math.sin(t), Hs * Math.cos(t)], l = Math.hypot(...v) || 1; return [0, v[1] / l, v[2] / l]; };
  const S = B.mobil ? [[0, 1.6, 0], [1.6, 3.6, 1], [3.6, 19, 0], [19, 21.6, 1], [21.6, 36.4, 0], [36.4, 38.8, 1], [38.8, c - a, 0]] : [0, 1.6, 2.2, 3.3, 3.9, 19, 19.8, 21.4, 22.2, 36.4, 37.2, 38.8, 39.6, c - a].slice(0, -1).map((v, i, L) => [v, L[i + 1] ?? c - a, i % 2]);
  for (const [s0, s1, yes] of S) for (let i = 0; i < n; i++) { const etek = i === 0 || i === n - 1; B.A.cok([q(a + s0, i), q(a + s1, i), q(a + s1, i + 1), q(a + s0, i + 1)], yes || etek ? YES : BEJ, nn(i + 0.5), { nk: [nn(i), nn(i), nn(i + 1), nn(i + 1)] }); }
  for (const [u, s] of [[a, -1], [c, 1]]) { for (let i = 0; i < n; i++) { const p = q(u, i), r = q(u, i + 1); B.A.cok([[p[0], z - 0.6, p[2]], [r[0], z - 0.6, r[2]], r, p], '#dcd6c4', [s, 0, 0]); } const F = s > 0 ? yuz(W(u, d), W(u, b)) : yuz(W(u, b), W(u, d)); camKapi(B, F, F.L / 2 - 1.3, F.L / 2 + 1.3, z, z + 2.6, { cerceve: '#7d8588' }); }
  for (const F of yuzler(dunya(W, SALON))) B.engel.push([...F.a, ...F.b, 0.15]);
}
function avlu(B) {
  const D = { h: 1.75, dh: 0.55, duvar: '#b07f78', ust: '#bf9189', demir: DEMIR, adim: 3.1, ayak: { adim: 3.1, yari: 0.2, h: 1.95, renk: AYAK } }; tel(B, [[-1333.3, 432.8], [-1333, 490.6]], D); tel(B, [[-1332.9, 504], [-1332.7, 545.5]], { ...D, duvar: '#a5a097', ust: '#b1aca2' }); tel(B, [[-1426, 433.6], [-1333.3, 432.8]], { ...D, h: 1.6, ayak: null, ince: false });
  for (const v of [-3.9, 3.9]) { const p = G(v, 0), y = B.Y(...p); B.kutu(...p, 0.24, 0.24, y - 0.4, y + 2.15, AYAK, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); } kanat(B, G(-3.6, -0.2), G(-3.3, -3.6), { demir: DEMIR }); kanat(B, G(3.6, -0.2), G(3.3, -3.6), { demir: DEMIR }); rampa(B, G, RAMPA);
  kulube(B, W, KULUBE, { duvar: '#96645e', dam: '#c0453d', sacak: '#b03a34', h: 2.55, tasma: 0.65, yuk: 0.75, kapi: 3, pencere: [0, 1, 2] });
  const T = { h: 2.6, dh: 0.12, duvar: '#a5a097', ust: '#b1aca2', demir: '#5d6662', adim: 3.4, ince: false }; tel(B, [SAHA[1], SAHA[0], SAHA[3], SAHA[2]], T);
}
const levhalar = ({ F, y }) => [{ F, s: [0.35, 5.6], y: [y, y + 1.05], o: 0.06, px: [512, 102], ciz: (g, w, h) => { dolgu(g, '#2f6fb0', 0, 0, w, h); dolgu(g, '#dfe9f2', 0, 0, w, 4); dolgu(g, '#dfe9f2', 0, h - 4, w, 4); yazi(g, 'İMKB GAZİ İLKOKULU', w / 2, 31, 40, '#f5f8fa', { en: w - 40 }); yazi(g, 'İMKB GAZİ ORTAOKULU', w / 2, 73, 40, '#f5f8fa', { en: w - 40 }); } }];
export const imkbKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_imkb', [['yapi', O, yapi], ['avlu', W(16, 40), (B) => { salon(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_imkb', O, zemin, levhalar(ON), { mobil, en: 512, boy: 128 }); };
export const IMKB_OLCU = { TABAN, YURU: [[G(0, 6), G(0, -20), W(1.4, 13), W(1.4, 1.6)]] };
