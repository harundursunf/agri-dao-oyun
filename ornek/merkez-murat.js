// Murat Kız Yatılı Bölge Ortaokulu (Ağrı Merkez): gül kırmızısı, iki kademeli uzun okul (beyaz alınlıklı büyük merdivenli giriş, küçük tabelalı giriş) ve güneyindeki beyaz çizgili kırmızı kanatlı, şeftali rengi blok (kodla çizim).
//   MURAT_YER | muratVeri(sehir): dunyaKur'dan önce | muratBos(x, z) | muratKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki iki fotoğraf (muratkizyibo.meb.k12.tr; iletisim/kurumlar/foto-merkez/okul2/muratyibo-1.jpg (2026) ve -2.jpg (2023)). Yer ve taban uydudan (±1 m); yükseklikler iki kameranın çözümünden (sapma < 1 piksel).
// TAHMİN: arka ve görünmeyen yan yüzlerin pencereleri, okulun kuzey ön ucu ve güney ucu, blok arkası, doğu çatı yamaları, blok yan giriş basamaklarının boyu, avlu duvarları. Alınlıktaki amblem yerine boş daire; portre ve büst çizilmez.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, camKapi, parca, cokgen, tekPencere, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, korkuluk, rampa, merkezMi, yuvarla, yolEkle, ladin } from './okul-ortak.js';

const O = [-76.87, 2261.41], WS = cerceve(O, 108), OB = [-8.5, 2333], WB = cerceve(OB, -144.4), WM = cerceve(WB(15.1, 0), -54.4); // WS: u güneye, v batıya; WB: u kuzeybatıya, v asfalt avluya; WM: blok merdiveni (+v = WB'nin −u'su)
const UST = [0, 1, 0], ALT = [0, -1, 0], BKOT = 1638.6; // bloğun zemin kotu
const GUL = '#a65d5b', GULK = '#955250', BEYAZ = '#f0ebe4', CER = '#f1efe9', TAS = '#97948a', KIRMIZI = '#a8473f', SEFTALI = '#e8b290', ACIKTAS = '#c6bfae', DEMIR = '#2b2c2e', SAC = '#6f8587';
const PW = 1.163, PH = 1.459;
const OKUL = [[-22.3, 0], [0, 0], [0, -4.85], [2.75, -4.85], [2.75, -3.32], [26, -3.32], [26, -19], [-3.55, -19], [-3.55, -14], [-6.2, -14], [-6.2, -16.2], [-22.3, -16.2]];
const BLOK = [[-27.2, 16.1], [-12.7, 16.1], [-12.7, 8.85], [16.64, 8.85], [16.64, 16.1], [30.05, 16.1], [30.05, -6.9], [-27.2, -6.9]];
const TABAN = { ana: OKUL.map(([u, v]) => WS(u, v)), blok: BLOK.map(([u, v]) => WB(u, v)), terasA: dunya(WS, [-9.69, 0, -5.32, 3.15]), terasB: dunya(WS, [2.87, -3.32, 6.71, -0.45]), terasC: dunya(WB, [15.1, 12.4, 16.64, 15.5]) };
const BAHCE = [[-99, 2224], [-61, 2232.5], [-56.5, 2245], [-62, 2268], [-79, 2293], [-108, 2281]];
const AVLU = [[-97.5, 2226.5], [-73, 2231], WS(-22.3, 0), WS(26, -3.3), [-87.5, 2285], [-106, 2278.5], [-103, 2262], [-97, 2233]];
const YOL = [[-88, 2225.7], [-89.85, 2231.4], [-91.2, 2235.6]], G = cerceve(YOL[2], -161.9);
const BKAL = dunya(WB, [-27.2, 16.1, 30, 19.2]);
export const MURAT_YER = [{ x: -81, z: 2260, r: 34 }, { x: -9, z: 2328, r: 36 }];
export const muratBos = (x, z) => x > -110 && x < 30 && z > 2222 && z < 2356 && (icinde(x, z, BAHCE) || icinde(x, z, dunya(WB, [-29, -10, 32, 19.4])));
export function muratVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezMurat) return 0; const n = yerAc(sehir, 'murat', TABAN); duvarAyikla(sehir, muratBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(BAHCE), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(BKAL), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(BAHCE));
  yolEkle(sehir, YOL, 4, 'servis', { kose: 3 }); sehir.merkezMurat = true; return n;
}

const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const kose = (W) => (u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; };
const yon = (V, s = 1) => [V[0] * s, 0, V[1] * s];

function okul(B) {
  const ince = !B.mobil, za = B.Y(...WS(-7.5, 0)) + 0.33, zb = za + 0.37, a = (h) => za + h, b = (h) => zb + h, q = kose(WS), F = yuzler(TABAN.ana);
  const pen = (f, s, y) => { if (ince) { tekPencere(B, f, s, y, PW, PH * 0.66, { stil: 1, cerceve: CER, sadeCam: true }); tekPencere(B, f, s, y + PH * 0.66, PW, PH * 0.34, { stil: 3, cerceve: CER, sadeCam: true }); parca(B, f, s - PW / 2 - 0.06, s + PW / 2 + 0.06, y - 0.08, y, '#cfc8bd', 0.07, TIP.PVC); } else tekPencere(B, f, s, y, PW, PH, { stil: 1, cerceve: CER, sadeCam: true }); };
  const dar = (f, s, y) => tekPencere(B, f, s, y, PW, PH * 0.34, { stil: 3, cerceve: CER, sadeCam: true });
  // duvarlar: A (kuzey) alçak, B (güney) yüksek; A–B arasındaki alın duvarı
  F.forEach((f, i) => { const A = i === 0 || i === 1 || i >= 9; parca(B, f, 0, f.L, A ? a(-1.5) : b(-1.5), A ? a(10.65) : b(12.3), GUL, 0); parca(B, f, -0.04, f.L + 0.04, a(-1.6), A ? a(0.99) : b(1.11), TAS, 0.045, TIP.TAS); B.engel.push([...f.a, ...f.b, 0.15]); });
  const alin = yuz(WS(0, -16.2), WS(0, -4.85)); parca(B, alin, 0, alin.L, a(10.6), b(12.3), GULK, 0.01);
  // ön yüzler
  { const f = F[0], s = (u) => u + 22.3 + PW / 2; [2.57, 5.63, 8.69].forEach((h, k) => { for (const u of [-20.8, -18.95, -17.05, -15.15, -13.21, -11.29, ...(k ? [-9.44, -7.18] : [])]) pen(f, s(u), a(h)); }); for (const h of [3.59, 6.61, 9.67]) dar(f, 19.6, a(h)); }
  { const f = F[4], s = (u) => u - 2.75 + PW / 2, S = [3.26, 4.95, 6.79, 8.63, 10.48, 12.46, 14.34, 16.36, 18.2, 20.13, 21.96, 23.83];
    [1.1, 4.16, 7.22, 10.28].forEach((h, k) => S.slice(k ? 0 : 2).forEach((u) => { pen(f, s(u), b(h)); if (!k && ince) { for (let j = 0; j < 4; j++) parca(B, f, s(u) - PW / 2 + 0.12 + j * 0.31, s(u) - PW / 2 + 0.15 + j * 0.31, b(h), b(h + PH), '#3a3c3e', 0.085, TIP.PVC); parca(B, f, s(u) - PW / 2, s(u) + PW / 2, b(h + 0.7), b(h + 0.73), '#3a3c3e', 0.09, TIP.PVC); } }));
    if (ince) for (const u of [8, 17.9]) B.kutu(...WS(u, -3.2), 0.18, 0.1, b(6.55), b(6.8), '#4a4a4a', { U: WS.U, alt: true }); }
  for (const h of [1.1, 4.16, 7.22, 10.28]) pen(F[2], 1.29, b(h));
  // arka yüzler
  { const f = F[6], s = (u) => 26 - u; for (const h of [4.16, 7.22, 10.28]) for (const u of [20.36, 18.44, 16.55, 14.57, 12.69, 10.65, 8.76, 6.84, 5.11, 3.05]) pen(f, s(u), b(h));
    for (const h of [5.3, 8.3, 11.5]) { dar(f, s(22.6), b(h)); dar(f, s(-0.75), b(h - 0.2)); } dar(f, s(-0.75), b(2)); dar(f, s(5.3), b(2.1)); dar(f, s(3.2), b(2.1)); pen(f, s(8.7), b(1.05)); camKapi(B, f, s(11), s(10), b(0.3), b(2.62), { cerceve: '#4a3c34', o: 0.04 });
    if (ince) parca(B, f, s(21.62), s(21.55), b(1.11), b(12.3), '#6d3838', 0.02); }
  for (const h of [2.57, 5.63, 8.69]) { for (const u of [-7.44, -9.77, -11.72, -13.6, -15.57, -17.52, -19.46, -21.21]) pen(F[10], -6.2 - u, a(h)); pen(F[8], 1.3, a(h)); }
  for (const h of [4.16, 7.22, 10.28]) for (const s of [3, 7.8, 12.6]) pen(F[5], s, b(h)); // güney uç (TAHMİN)
  for (const h of [2.57, 5.63, 8.69]) for (const s of [2.6, 13.4]) pen(F[11], s, a(h));
  { const p = yuz(WS(-25.1, -12.7), WS(-25.1, -5.9)); B.kutu(...WS(-23.7, -9.3), 1.4, 3.4, a(-1), a(11.8), GULK, { U: WS.U }); for (const [h0, h1] of [[4.3, 5.6], [9, 10.3]]) parca(B, p, 0.5, 6.3, a(h0), a(h1), '#3d2a2c', 0.03, TIP.PVC); parca(B, p, 0, p.L, a(10.5), a(11.8), BEYAZ, 0.05); for (const v of [-12.7, -5.9]) B.engel.push([...WS(-25.1, v), ...WS(-22.3, v), 0.15]); B.engel.push([...p.a, ...p.b, 0.15]); }
  catilar(B, { a, b, q, ince }); buyukGiris(B, { a, q, ince, F: F[0] }); kucukGiris(B, { b, q, ince, F: F[4] });
  // bayrak direği ve beyaz kaide
  { const p = WS(-3.5, 4.7), y = B.Y(...p), h = a(7.7); B.boru([p[0], y - 0.3, p[1]], [p[0], y + 2.6, p[1]], 0.06, '#b23a34', { m: 5 }); B.boru([p[0], y + 2.6, p[1]], [p[0], h, p[1]], 0.05, '#d8dbdd', { m: 5 }); const c = (u, yy) => q(-3.5 + u, 4.7, yy); for (const s of [1, -1]) cokgen(B, [c(0.05, h - 0.05), c(0.55, h - 0.55), c(0.4, h - 1.35), c(0.05, h - 0.95)], '#c2202c', yon(WS.V, s), TIP.PVC); nokta(B, p, 0.1);
    const k = WS(-0.83, 3), yk = B.Y(...k); B.kutu(...k, 0.6, 0.45, yk - 0.3, yk + 0.2, ACIKTAS, { U: WS.U }); B.kutu(...k, 0.45, 0.32, yk + 0.2, yk + 1.55, '#ecebe6', { U: WS.U }); nokta(B, k, 0.6); }
  // kilit taşlı batı avlusunun beyaz kesik çizgileri, güneybatı bahçe duvarı, araba girişi
  if (ince) for (let i = 0; i < 9; i++) B.yama(dunya(WS, [-19 + i * 4.6, 12.4, -18.85 + i * 4.6, 14.4]), 0.05, '#e4e0d6', { adim: 8 });
  for (const [p, r] of [[[-114.5, 2288.5], [-117, 2297]], [[-117, 2297], [-82, 2318.5]], [[-82, 2318.5], [-80.3, 2320.8]]]) B.duvar(p, r, 1.5, 0.24, '#a99e8c', { ust: '#bdb3a2' });
  rampa(B, G, [-2, 2, 0.2, -2, -7]);
}

// beşik çatılar (mahya boyuna), alın üçgenleri, baca ve anten
function catilar(B, { a, b, q, ince }) {
  const catı = (u0, u1, v0, v1, ye, ym, on, arka, duvar) => { const vm = (v0 + v1) / 2; for (const [us, ue, r] of on) cokgen(B, [q(us, v0, ye), q(ue, v0, ye), q(ue, vm, ym), q(us, vm, ym)], r, UST, TIP.SAC); for (const [us, ue, r] of arka) cokgen(B, [q(us, v1, ye), q(ue, v1, ye), q(ue, vm, ym), q(us, vm, ym)], r, UST, TIP.SAC);
    for (const [u, s] of duvar) cokgen(B, [q(u, v0 - 0.6, ye - 0.05), q(u, v1 + 0.6, ye - 0.05), q(u, vm, ym - 0.12)], GULK, yon(WS.U, s));
    for (const v of [v0, v1]) { const f = v > vm ? yuz(WS(u0, v), WS(u1, v)) : yuz(WS(u1, v), WS(u0, v)); parca(B, f, 0, f.L, ye - 0.14, ye + 0.02, '#5d5e5c', 0.01, TIP.PVC); cokgen(B, [q(u0, v, ye - 0.14), q(u1, v, ye - 0.14), q(u1, v + (v > vm ? -0.6 : 0.6), ye - 0.14), q(u0, v + (v > vm ? -0.6 : 0.6), ye - 0.14)], '#cfc8bb', ALT); } };
  catı(-22.3, 0, 0.6, -16.8, a(10.65), a(13.2), [[-22.3, 0, SAC]], [[-22.3, -12, '#cfd0cc'], [-12, -10.4, '#76594a'], [-10.4, 0, '#cfd0cc']], [[-22.3, -1], [0, 1]]);
  catı(0, 26, -2.72, -19.6, b(12.3), b(14.6), [[0, 15, SAC], [15, 26, '#7d5f4c']], [[0, 6, '#c2b89c'], [6, 9, '#8a6650'], [9, 15, '#a4a6a3'], [15, 26, '#7d5f4c']], [[0, -1], [26, 1]]);
  cokgen(B, [q(-3.55, -19.6, b(12.3)), q(0, -19.6, b(12.3)), q(0, -11.16, b(14.6)), q(-3.55, -11.16, b(14.6))], '#c2b89c', UST, TIP.SAC); cokgen(B, [q(-3.55, -19, b(12.25)), q(-3.55, -11.16, b(14.48)), q(-3.55, -4.85, b(12.25))], GULK, yon(WS.U, -1));
  B.kutu(...WS(-5.4, -15.1), 1, 0.9, a(10.6), a(14.18), '#a8433c', { U: WS.U }); B.kutu(...WS(1.8, -14), 0.35, 0.35, b(13), b(15.2), '#9c3f38', { U: WS.U });
  if (ince) { B.boru(q(0.2, -11, b(14.4)), q(0.2, -11, b(17)), 0.025, DEMIR, { m: 4, G: B.M }); for (const h of [16.2, 16.6, 16.95]) B.boru(q(-0.3, -11, b(h)), q(0.7, -11, b(h)), 0.015, DEMIR, { m: 4, G: B.M }); }
}

let LEV = [];
// büyük merdivenli giriş: sahanlık, basamaklar, korkuluk, beyaz ayaklı alınlık, somon kapı
function buyukGiris(B, { a, q, ince, F }) {
  const s = (u) => u + 22.3, zt = B.Y(...WS(-7.5, 7)) + 0.12, ye = a(1.69);
  B.kutu(...WS(-7.5, 1.56), 2.19, 1.56, zt - 0.8, ye, '#a7a59d', { U: WS.U }); yuruAlan(B, WS, [-9.69, -0.05, -5.32, 3.14], ye);
  merdiven(B, WS, { u0: -9.69, u1: -5.32, v0: 3.12, ust: ye, alt: zt, bas: 0.31, h: 0.156, renk: ['#b4b5b0', '#a9aaa4'], alin: '#8d8f89' });
  const n = Math.max(1, Math.round((ye - zt) / 0.156)), uc = 3.12 + (n - 1) * 0.31;
  B.kutu(...WS(-7.9, 7.3), 3.6, 1.0, zt - 0.9, zt, ACIKTAS, { U: WS.U }); yuruAlan(B, WS, [-11.5, 6.3, -4.3, 8.3], zt);
  for (const u of [-9.62, -5.39]) korkuluk(B, [q(u, 0.2, ye), q(u, 3.1, ye), q(u, uc, zt + 0.15)], { renk: DEMIR, adim: 0.9 });
  camKapi(B, F, s(-9.58), s(-5.79), a(1.69), a(4), { cerceve: '#a9765c', kanat: 0.94, o: 0.04 });
  parca(B, F, s(-8.15), s(-7.2), a(1.7), a(3.3), '#2a2320', 0.08, TIP.PVC); // açık kanat
  if (ince) { for (const [u0, u1] of [[-9.55, -8.2], [-7.15, -5.82]]) parca(B, F, s(u0), s(u1), a(1.72), a(2.55), '#c99c80', 0.075, TIP.PVC); parca(B, F, s(-9.62), s(-5.75), a(3.3), a(3.38), '#a9765c', 0.09, TIP.PVC); for (const u of [-9.1, -7.7, -6.3]) parca(B, F, s(u - 0.2), s(u + 0.2), a(1.85), a(2.35), '#2e2622', 0.085, TIP.PVC); }
  // ayaklar, küçük dişli yuvarlak köşeler, yan kirişler
  const on = yuz(WS(-9.97, 3.4), WS(-5.04, 3.4)), t = (u) => u + 9.97;
  for (const [u0, u1] of [[-9.69, -9.32], [-5.82, -5.32]]) { B.kutu(...WS((u0 + u1) / 2, 3.2), (u1 - u0) / 2, 0.2, zt, a(4.12), BEYAZ, { U: WS.U }); nokta(B, WS((u0 + u1) / 2, 3.2), 0.2); }
  for (const [u, k] of [[-9.32, 1], [-5.82, -1]]) for (const d of [1, -1]) cokgen(B, [q(u, 3.38, a(4.12)), q(u + k * 0.55, 3.38, a(4.12)), q(u + k * 0.3, 3.38, a(3.95)), q(u + k * 0.14, 3.38, a(3.75)), q(u, 3.38, a(3.45))], BEYAZ, yon(WS.V, d));
  parca(B, on, 0, on.L, a(4.1), a(4.62), BEYAZ, 0);
  for (const d of [0, -0.12]) cokgen(B, [on.P(0, a(4.62), d), on.P(on.L, a(4.62), d), on.P(on.L / 2, a(5.57), d)], BEYAZ, yon(WS.V, d ? -1 : 1));
  for (const u of [-9.5, -5.55]) B.kutu(...WS(u, 1.7), 0.16, 1.7, a(4.1), a(4.5), BEYAZ, { U: WS.U, alt: true });
  cokgen(B, [q(-9.9, 0, a(4.45)), q(-5.1, 0, a(4.45)), q(-5.1, 3.35, a(4.45)), q(-9.9, 3.35, a(4.45))], '#ded9cf', ALT);
  for (const u of [-10.05, -4.96]) cokgen(B, [q(u, 0, a(4.62)), q(u, 3.55, a(4.62)), q(-7.5, 3.55, a(5.65)), q(-7.5, 0, a(5.65))], '#e4e3de', UST, TIP.SAC);
  LEV.push({ F: on, s: [t(-9.75), t(-5.25)], y: [a(4.14), a(4.58)], tur: 'soz' }, { F: on, s: [t(-7.9), t(-7.1)], y: [a(4.65), a(5.25)], tur: 'ay' });
  B.lamba.push(q(-7.5, 1.8, a(4.3)));
}

// küçük giriş: kırmızı yan duvar, beyaz ayaklar, mavi demir kapı, okul tabelası, solda kiremit sundurma
function kucukGiris(B, { b, q, ince, F }) {
  const s = (u) => u - 2.75, yd = b(0.1), zt = Math.min(B.Y(...WS(4.8, 0.3)), yd);
  B.kutu(...WS(4.79, -1.9), 1.92, 1.45, zt - 0.8, yd, '#aaa79e', { U: WS.U }); yuruAlan(B, WS, [2.87, -3.37, 6.71, -0.45], yd); merdiven(B, WS, { u0: 2.87, u1: 6.71, v0: -0.46, ust: yd, alt: zt, renk: ['#a7a49b', '#9c998f'], alin: '#85827a' });
  camKapi(B, F, s(3.9), s(5.7), yd, b(2.6), { cerceve: '#2f5f9e', kanat: 0.9, o: 0.04 }); parca(B, F, s(3.82), s(5.78), b(2.6), b(2.72), '#2f5f9e', 0.06, TIP.PVC);
  for (const [u0, u1] of [[2.87, 3.15], [6.39, 6.71]]) { B.kutu(...WS((u0 + u1) / 2, -0.62), (u1 - u0) / 2, 0.17, yd, b(3.05), BEYAZ, { U: WS.U }); nokta(B, WS((u0 + u1) / 2, -0.62), 0.16); }
  { const f = yuz(WS(3.0, -3.32), WS(3.0, -0.6)); for (const d of [1, -1]) { const g = d > 0 ? f : yuz(f.b, f.a), o = 0.05; parca(B, g, 0, 0.5, yd, b(3.05), GULK, o); parca(B, g, g.L - 0.5, g.L, yd, b(3.05), GULK, o); parca(B, g, 0.5, g.L - 0.5, yd, b(1), GULK, o); parca(B, g, 0.5, g.L - 0.5, b(2.5), b(3.05), GULK, o); parca(B, g, 0.45, g.L - 0.45, b(2.46), b(2.54), BEYAZ, o + 0.02); parca(B, g, 0.45, g.L - 0.45, b(0.96), b(1.04), BEYAZ, o + 0.02); } B.engel.push([...f.a, ...f.b, 0.12]); }
  const on = yuz(WS(2.87, -0.45), WS(6.71, -0.45)); parca(B, on, 0, on.L, b(3.0), b(3.65), BEYAZ, 0);
  cokgen(B, [on.P(0.75, b(3.65), 0), on.P(on.L - 0.75, b(3.65), 0), on.P(on.L / 2, b(4.14), 0)], BEYAZ, yon(WS.V));
  if (ince) cokgen(B, Array.from({ length: 10 }, (_, i) => on.P(on.L / 2 + 0.17 * Math.cos(i * 0.628), b(3.82) + 0.15 * Math.sin(i * 0.628), 0.02)), '#4a4a48', yon(WS.V), TIP.PVC);
  for (const [u, r] of [[2.75, '#c2b595'], [6.85, '#c2b595']]) cokgen(B, [q(u, -3.32, b(4.05)), q(u, -0.3, b(3.6)), q(4.8, -0.3, b(4.2)), q(4.8, -3.32, b(4.5))], r, UST, TIP.SAC);
  cokgen(B, [q(1.6, -3.32, b(3.95)), q(2.9, -3.32, b(4.05)), q(2.9, -0.4, b(3.6)), q(1.6, -0.4, b(3.45))], '#c7a97c', UST, TIP.SAC);
  cokgen(B, [q(2.87, -3.32, b(3.0)), q(6.71, -3.32, b(3.0)), q(6.71, -0.45, b(3.0)), q(2.87, -0.45, b(3.0))], '#d8d3c8', ALT);
  LEV.push({ F: on, s: [0.05, on.L - 0.05], y: [b(3.05), b(3.6)], tur: 'ad' });
}

function blok(B) {
  const ince = !B.mobil, y = (h) => BKOT + h, q = kose(WB), F = yuzler(TABAN.blok), H = 15.48;
  const pen = (f, s, h0, w, h, o) => tekPencere(B, f, s, y(h0), w, h, { stil: 1, cerceve: CER, sadeCam: true, o });
  const buyuk = (f, s, h0) => pen(f, s, h0, 1.65, 2.2), orta = (f, s, h0) => pen(f, s, h0, 1.65, 1.6), ince_ = (f, s, h0) => pen(f, s, h0, 0.75, 1.65);
  F.forEach((f) => B.engel.push([...f.a, ...f.b, 0.15]));
  const cizgi = (f, s0, s1, alt, ust) => { for (let i = 0; i < 22; i += ince ? 1 : 2) { const h = 0.43 + i * 0.926; if (h < alt || h > ust(s0, s1)) continue; parca(B, f, s0, s1, y(h), y(h + 0.07), '#e9d9d2', 0.015); } };
  // kanat ön ve arka yüzleri: dış köşeden iç kenara yükselen eğik tepe, sonra basamak
  const kanat = (f, disSol) => { const L = f.L, S = (d) => (disSol ? d : L - d), ic = L - 4.25; parca(B, f, 0, L, y(-1.5), y(H), KIRMIZI, 0);
    cokgen(B, [f.P(S(0), y(H), 0), f.P(S(ic), y(H), 0), f.P(S(ic), y(18.84), 0)], KIRMIZI, f.n); parca(B, f, Math.min(S(ic), S(L)), Math.max(S(ic), S(L)), y(H), y(19.9), KIRMIZI, 0);
    const n = ince ? 1 : 2; for (let i = 0; i < 22; i += n) { const h = 0.43 + i * 0.926; if (h > 19.7) break; const d = h < H ? 0 : h < 18.8 ? ((h - H) / (18.84 - H)) * ic : ic; parca(B, f, Math.min(S(d), S(L)), Math.max(S(d), S(L)), y(h), y(h + 0.07), '#e9d9d2', 0.015); } };
  kanat(F[0], true); kanat(F[4], false);
  { const arka = (u0, u1) => yuz(WB(u0, -6.9), WB(u1, -6.9)); kanat(arka(-12.7, -27.2), false); kanat(arka(30.05, 16.64), true); const f = arka(16.64, -12.7); parca(B, f, 0, f.L, y(-1.5), y(14.95), SEFTALI, 0); B.engel.push([...f.a, ...f.b, 0.15]);
    for (let i = 0; i < 9; i++) { const s = 2.2 + i * 3.1; for (const h of [12.35, 9.1, 5.9]) buyuk(f, s, h); } for (const [u0, u1] of [[-12.7, -27.2], [30.05, 16.64]]) { const g = arka(u0, u1); for (const s of [4, 7.4, 10.8]) for (const h of [11.65, 8.1, 4.5]) buyuk(g, s, h); } }
  // dış yan duvarlar (şeftali)
  for (const [f, S] of [[F[7], (v) => v + 6.9], [F[5], (v) => 16.1 - v]]) { parca(B, f, 0, f.L, y(-1.5), y(H), SEFTALI, 0); for (const v of [-2.4, 1.2, 4.8, 8.5, 12.1]) { for (const h of [12.6, 9.1, 5.55]) orta(f, S(v), h); pen(f, S(v), 2.1, 0.75, 1.65); } }
  // iç yan duvarlar: kırmızı, orta çatının üstünde arkaya kadar sürer
  for (const [u, s, f, S] of [[-12.7, 1, F[1], (v) => 16.1 - v], [16.64, -1, F[3], (v) => v - 8.85]]) {
    parca(B, f, 0, f.L, y(-1.5), y(19.9), KIRMIZI, 0); const g = s > 0 ? yuz(WB(u, 8.85), WB(u, -6.9)) : yuz(WB(u, -6.9), WB(u, 8.85)); parca(B, g, 0, g.L, y(14.6), y(19.9), KIRMIZI, 0); cizgi(g, 0, g.L, 15, () => 19.7); cizgi(f, 0, f.L, s > 0 ? 0 : 5.5, () => 19.7);
    for (const h of [12.72, 9.42, 6.21, 3.05]) if (s < 0 || h > 4) ince_(f, S(11.92), h); for (const v of [7.6, 11.85]) tekPencere(B, v > 8.85 ? f : g, v > 8.85 ? S(v) : (s > 0 ? 8.85 - v : v + 6.9), y(17.2), PW, PH * 0.34, { stil: 3, cerceve: CER, sadeCam: true }); }
  // kanat önlerinin iki sütunu: düşey beyaz şeritle bağlı üçer pencere
  for (const [f, C] of [[F[0], [-17.65, -14.3]], [F[4], [18.95, 22.05]]]) for (const u of C) { const s = u - (f === F[0] ? -27.2 : 16.64); parca(B, f, s - 0.14, s + 0.14, y(4.4), y(13.95), BEYAZ, 0.03); for (const h of [11.65, 8.1, 4.5]) { parca(B, f, s - 0.95, s + 0.95, y(h - 0.14), y(h + 2.34), BEYAZ, 0.025); buyuk(f, s, h); } }
  camKapi(B, F[0], 8.4, 10.7, y(0.9), y(4), { cerceve: '#e8eae9', o: 0.05 });
  // orta bölüm
  { const f = F[2]; parca(B, f, 0, f.L, y(-1.5), y(14.95), SEFTALI, 0); for (const u of [-10.7, -7.4, -4.1, -0.84, 2.37, 5.83, 9.14, 12.57, 15.11]) { const s = u + 12.7; for (const h of [12.35, 9.1, 5.9]) buyuk(f, s, h); orta(f, s, 2.9); parca(B, f, s - 0.6, s + 0.6, y(0.55), y(1.35), '#3b302d', 0.03, TIP.PVC); } parca(B, f, 0, 27.2, y(8.12), y(8.25), BEYAZ, 0.08); }
  // çatılar: kanatlarda tek eğim + düz üst, ortada beşik
  for (const [d, i] of [[-27.2, -12.7], [30.05, 16.64]]) { const k = Math.sign(d - i), m = i + k * 4.25, yr = [[d, H - 0.12], [m, 18.7]]; cokgen(B, [q(d, -6.9, y(yr[0][1])), q(d, 16.1, y(yr[0][1])), q(m, 16.1, y(18.7)), q(m, -6.9, y(18.7))], '#8c4540', UST, TIP.SAC); cokgen(B, [q(m, -6.9, y(19.75)), q(m, 16.1, y(19.75)), q(i, 16.1, y(19.75)), q(i, -6.9, y(19.75))], '#8c4540', UST, TIP.SAC); cokgen(B, [q(m, -6.9, y(18.7)), q(m, 16.1, y(18.7)), q(m, 16.1, y(19.75)), q(m, -6.9, y(19.75))], KIRMIZI, yon(WB.U, k)); }
  for (const [ve, s] of [[9.6, 1], [-7.65, -1]]) { cokgen(B, [q(-12.7, ve, y(14.95)), q(16.64, ve, y(14.95)), q(16.64, 0.97, y(17.75)), q(-12.7, 0.97, y(17.75))], '#8c4540', UST, TIP.SAC); const f = s > 0 ? yuz(WB(-12.7, ve), WB(16.64, ve)) : yuz(WB(16.64, ve), WB(-12.7, ve)); parca(B, f, 0, f.L, y(14.78), y(14.97), '#3b2229', 0.01, TIP.PVC); cokgen(B, [q(-12.7, ve, y(14.78)), q(16.64, ve, y(14.78)), q(16.64, ve - s * 0.75, y(14.78)), q(-12.7, ve - s * 0.75, y(14.78))], '#d9d4c9', ALT); }
  yanGiris(B, { y, q, ince, F: F[3] });
  // kaldırım bordürü (kırmızı-beyaz), direk, çamlar, alçak duvarlar
  for (let u = -27; u < 30; u += ince ? 1.5 : 6) { const p = WB(u + (ince ? 0.75 : 3), 19.2), g = B.Y(...p); B.kutu(...p, ince ? 0.75 : 3, 0.08, g - 0.2, g + 0.16, Math.round(u / (ince ? 1.5 : 6)) & 1 ? '#b8443c' : '#dedad0', { U: WB.U }); }
  { const p = WB(-11, 16.9), g = B.Y(...p); B.boru([p[0], g - 0.3, p[1]], [p[0], g + 6.2, p[1]], 0.07, DEMIR, { m: 5 }); B.kutu(...p, 0.3, 0.12, g + 6.1, g + 6.3, DEMIR, { U: WB.U, alt: true }); nokta(B, p, 0.1); }
  for (const [u, h] of [[20.5, 6.2], [23.8, 7], [27.2, 5.8]]) { ladin(B, WB(u, 18), h); nokta(B, WB(u, 18), 0.3); }
  B.duvar(WB(30.5, -9.6), WB(-8.2, -9.6), 1.2, 0.24, '#a99e8c', { ust: '#bdb3a2' });
  for (const [u0, u1] of [[-11.5, -2], [2, 7.5]]) B.duvar(WB(u0, 10.5), WB(u1, 10.5), 0.8, 0.22, '#a99e8c', { ust: '#bdb3a2' });
}

// kuzeybatı kanadın iç yanındaki yüksek giriş: sahanlık, basamaklar, engelli rampası, kırmızı yanak duvarı, beyaz tabela saçağı
function yanGiris(B, { y, q, ince, F }) {
  const ye = y(2.1), zm = B.Y(...WB(12.2, 14.7)) + 0.03, z0 = B.Y(...WB(8.3, 13.15)) + 0.03;
  B.kutu(...WB(15.88, 13.95), 0.78, 1.55, Math.min(zm, z0) - 0.8, ye, ACIKTAS, { U: WB.U }); yuruAlan(B, WB, [15.08, 12.4, 16.66, 15.5], ye);
  const m = merdiven(B, WM, { u0: 13.9, u1: 15.5, v0: 0, ust: ye, alt: zm, renk: ['#b9b2a2', '#aea796'], alin: '#928b7c' });
  const h = (u) => z0 + ((ye - z0) * (u - 8.3)) / 6.8;
  cokgen(B, [q(8.3, 12.4, z0), q(15.1, 12.4, ye), q(15.1, 13.9, ye), q(8.3, 13.9, z0)], '#b3ac9c', UST, TIP.PVC);
  for (const [v, s] of [[12.4, -1], [13.9, 1]]) cokgen(B, [q(8.3, v, z0 - 0.6), q(15.1, v, z0 - 0.6), q(15.1, v, ye), q(8.3, v, z0)], ACIKTAS, yon(WB.V, s));
  yuruAlan(B, WB, [8.3, 12.4, 15.12, 13.9], h);
  korkuluk(B, [q(8.4, 12.46, h(8.4)), q(15.1, 12.46, ye), q(16.55, 12.46, ye)], { renk: '#7d8084', adim: 1 }); korkuluk(B, [q(8.4, 13.84, h(8.4)), q(14.9, 13.84, h(14.9))], { renk: '#7d8084', adim: 1 });
  B.kutu(...WB(14.3, 15.8), 2.3, 0.3, zm - 0.6, y(2.95), KIRMIZI, { U: WB.U }); B.engel.push([...WB(12.1, 15.8), ...WB(16.5, 15.8), 0.3]);
  camKapi(B, F, 4.45, 6.85, ye, y(4.4), { cerceve: '#5a4636', kanat: 0.8, o: 0.05 }); parca(B, F, 4.15, 7.25, y(4.4), y(4.55), '#3b302d', 0.06, TIP.PVC);
  B.kutu(...WB(16.12, 14.45), 0.52, 1.95, y(4.6), y(5.3), '#eceae4', { U: WB.U, alt: true }); for (const v of [12.5, 16.4]) B.boru(q(15.6, v, y(4.6)), q(15.6, v, y(5.3)), 0.11, '#eceae4', { m: 6 });
  B.lamba.push(q(15.8, 14.4, y(4.4)));
}

const levhalar = () => LEV.map(({ F, s, y, tur }) => ({ F, s, y, o: 0.04, isiksiz: true, px: tur === 'soz' ? [1024, 100] : tur === 'ay' ? [128, 96] : [1024, 148], ciz: (g, w, h) => {
  if (tur === 'ay') { dolgu(g, '#f0ebe4', 0, 0, w, h); const d = (x, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, h / 2, r, 0, 7); g.fill(); }; d(w / 2, 44, '#c4232e'); d(w / 2 - 9, 25, '#fff'); d(w / 2 - 2, 20, '#c4232e'); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 5 : 12, t = (i * Math.PI) / 5 - Math.PI; g.lineTo(w / 2 + 19 + r * Math.cos(t), h / 2 + r * Math.sin(t)); } g.fill(); return; }
  if (tur === 'soz') { dolgu(g, '#f0ebe4', 0, 0, w, h); dolgu(g, '#3fa9b5', 70, 8, w - 140, h - 16); for (const x of [40, w - 40]) { g.strokeStyle = '#35677a'; g.lineWidth = 7; g.beginPath(); g.arc(x, h / 2, 30, 0, 7); g.stroke(); } yazi(g, 'Eğitimde feda edilecek tek bir fert yoktur', w / 2, h / 2 + 2, 46, '#ffffff', { en: w - 180 }); return; }
  dolgu(g, '#f0ebe4', 0, 0, w, h); for (const x of [0, w - 56]) dolgu(g, '#2c63a8', x, 0, 56, h); yazi(g, 'MURAT KIZ YATILI BÖLGE ORTAOKULU', w / 2, h * 0.64, 62, '#1d2a3a', { en: w - 150 }); } }));
export const muratKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('merkez_murat', [['okul', O, okul], ['blok', OB, blok]], zemin, mobil); return levhaKur(R, 'merkez_murat', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const MURAT_OLCU = { TABAN, YURU: [[YOL[2], WS(-7.5, 14), WS(-7.5, 7.4), WS(-7.5, 2), WS(-7.5, 0.6)], [WS(-7.5, 14), WS(4.8, 9), WS(4.8, 1), WS(4.8, -2.5)], [WB(3, 13.15), WB(8.3, 13.15), WB(15.8, 13.15), WB(16.1, 14.4)], [WB(5, 17.5), WB(10, 14.7), WB(12, 14.7), WB(16.1, 14.7)]] };
