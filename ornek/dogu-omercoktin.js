// Ömer Çoktin Fen Lisesi (Doğubayazıt, Çiftepınar Mah. Rıfkı Başkaya Cd.): sokakta dört sütunlu, alınlıklı anıtsal giriş; ardında açık taş kaplamalı,
// koyu gri çatılı, U planlı dört katlı okul (kodla çizim).
//   OMERCOKTIN_YER | omercoktinVeri(sehir): dunyaKur'dan önce | omercoktinBos(x, z) | omercoktinKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Ana bina: avludan gündüz fotoğrafları (omercoktin-dort.jpg, adresleri omercoktin-adres.txt). Sokak kapısı: güneybatıdan, sokaktan çekilmiş gece fotoğrafı (iletisim/kurumlar/foto-dogubayazit/omercoktin.jpg); taban ve avlu Esri uydusundan (±3 m).
// TAHMİN: arka (kuzey) ve dış yan yüzler, iç avlu yüzleri (ön cephenin düzeniyle); ölçüler (fotoğraf oranı + uydu); giriş kapısının açık durduğu;
//   demir çitin yan sokak boyunca sürdüğü, araba kapısının yeri (girişin batısı); kulecik biçimi; alınlıktaki süs yerine boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, camKapi, basamak, parca, pano, cokgen, kirma, bayrak, TIP, SICAK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { tel, kanat, rampa, doguMi, yuvarla, duvarKes, disliKose, yolEkle } from './okul-ortak.js';

const O = [-3936.9, -3045.65], W = cerceve(O, 19); // okul: u doğuya, v güneye (ön)
const GO = [-3955.8, -2990.9], G = cerceve(GO, 37); // giriş ve ön çit: u güneydoğuya, +v sokağa
const TAS = '#c9c1ae', ACIK = '#e2ddd0', SUTUN = '#ddd7c8', DAM = '#474c52', ALIN = '#d9d3c4', KOYU = '#343a41', DEMIR = '#2b2e31', UST = [0, 1, 0], ALT = [0, -1, 0];
const BEYAZ = '#d9dad8', AK = '#eeeeea', GOLGE = '#a9a9a7';
const F0 = 0.45, KH = 3.3, SA = 14.25;
const PL = [[-31, 22], [-17, 22], [-17, 3], [-4.2, 3], [-4.2, 4.4], [4.2, 4.4], [4.2, 3], [17, 3], [17, 22], [31, 22], [31, -11.5], [-31, -11.5]];
const CIT_B = [-43.8, 0], CIT_D = [20.4, 0]; // ön çitin uçları (G ekseninde)
const A_ = [-3981, -3073], B_ = [-3894, -3043.8], C_ = [-3901.6, -3026];
const D_ = G(...CIT_D), E_ = G(...CIT_B), KAMPUS = [A_, B_, C_, D_, E_];
const KAPI = [-23.2, -16.6];
const AGAC = [[-33, 1.4], [-10.5, 1.4], [10.5, 1.4], [16.5, 1.4]].map(([u, v]) => [...G(u, v).map((n) => Math.round(n * 100) / 100), 2, 4.6]);
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), girisBati: dunya(G, [-6.8, -1.3, -2.3, 0]), girisDogu: dunya(G, [2.3, -1.3, 6.8, 0]) };
export const OMERCOKTIN_YER = [{ x: -3940, z: -3025, r: 72 }];
export const omercoktinBos = (x, z) => x > -3996 && x < -3892 && z > -3076 && z < -2974 && icinde(x, z, KAMPUS);
export function omercoktinVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguOmercoktin) return 0; const n = yerAc(sehir, 'omercoktin', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, omercoktinBos); duvarKes(sehir, omercoktinBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, [G(-19.9, 10), G(-19.9, 3), G(-19.9, -5)], 5.5, 'servis', { kose: 2 }); // araba kapısının önü: bordür kesilir, sokak direği kapının önüne dikilmez
  sehir.doguOmercoktin = true; return n;
}

let LEV = null, LEV2 = null, LEV3 = null;
// yatay dikdörtgen (yerel u0,v0,u1,v1) → kutu
const blok = (B, E, u0, v0, u1, v1, y0, y1, renk, ek = {}) => B.kutu(...E((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y0, y1, renk, { U: E.U, alt: true, ...ek });
// üçgen alınlık: v1 ön yüz, v0 arka; arkasında beşik dam
function alinlik(B, E, uc, yari, v0, v1, y, yk, ic = TAS) {
  const q = (u, v, h) => { const w = E(u, v); return [w[0], h, w[1]]; }, on = [E.V[0], 0, E.V[1]];
  cokgen(B, [q(uc - yari, v1 - 0.12, y), q(uc + yari, v1 - 0.12, y), q(uc, v1 - 0.12, y + yk)], ic, on);
  for (const t of [-1, 1]) { const a = uc + t * (yari + 0.35);
    cokgen(B, [q(a, v1 + 0.15, y), q(uc, v1 + 0.15, y + yk + 0.15), q(uc, v0, y + yk + 0.15), q(a, v0, y)], DAM, UST, TIP.SAC);
    cokgen(B, [q(a, v1 + 0.15, y), q(uc, v1 + 0.15, y + yk + 0.15), q(uc, v1 + 0.15, y + yk - 0.2), q(a, v1 + 0.15, y - 0.28)], ACIK, on);
    B.A.cok([q(a - t * 0.35, v1 + 0.17, y + 0.02), q(uc, v1 + 0.17, y + yk - 0.22), q(uc, v1 + 0.17, y + yk - 0.34), q(a - t * 0.7, v1 + 0.17, y + 0.02)], '#e8e1cd', on, { gece: [SICAK, 0.55] }); }
  const m = q(uc, v1 - 0.08, y + yk * 0.36), n = B.mobil ? 6 : 12; cokgen(B, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [m[0] + E.U[0] * Math.cos(a) * yk * 0.24, m[1] + Math.sin(a) * yk * 0.24, m[2] + E.U[1] * Math.cos(a) * yk * 0.24]; }), ACIK, on);
}

function okul(B) {
  const yb = Math.max(...PL.map((p) => B.Y(...W(...p)))), y = (h) => yb + h, ince = !B.mobil;
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(0), SA, BEYAZ, { borusuz: true }), BOL = { 0: 3, 1: 4, 2: 3, 4: 1, 6: 3, 7: 4, 8: 3, 9: 7, 10: 14, 11: 7 }; // yüz → pencere gözü
  const serit = (F, h0, h1, o, renk = ACIK) => { parca(B, F, -o, F.L + o, y(h0), y(h1), renk, o); if (ince) cokgen(B, [F.P(-o, y(h1), 0), F.P(F.L + o, y(h1), 0), F.P(F.L + o, y(h1), o), F.P(-o, y(h1), o)], renk, UST); };
  L.forEach((F, i) => {
    const n = BOL[i] ?? 0, pay = i === 0 || i === 8 ? 0.2 : 0, P = n ? (F.L - 2 * pay) / n : 0, kapili = i === 0 || i === 8, giz = (s, k) => (i === 4 && k === 0) || (kapili && k === 0 && Math.abs(s - F.L / 2) < 1);
    if (n) { izgara(B, F, { kat: 4, kh: KH, n, P, pay, w: 2.3, h: 1.9, alt: F0 + 0.8, stil: 1, cerceve: KOYU, sove: KOYU, atla: giz });
      // üçlü pencere: iki beyaz dikme
      if (ince && i !== 10 && i !== 11 && i !== 9) for (let k = 0; k < 4; k++) for (let e = 0; e < n; e++) { const s = pay + (e + 0.5) * P; if (!giz(s, k)) for (const d of [-0.38, 0.38]) parca(B, F, s + d - 0.07, s + d + 0.07, y(F0 + 0.8 + k * KH), y(F0 + 2.7 + k * KH), BEYAZ, 0.075); } }
    serit(F, F0 + KH + 0.05, F0 + KH + 0.45, 0.2); serit(F, SA - 0.55, SA + 0.02, 0.34);
    parca(B, F, -0.04, F.L + 0.04, y(-0.6), y(0.6), '#c4c4c1', 0.04); // alt taş
    if (ince) { for (const h of [F0 + KH + 0.05, SA - 0.55]) pano(B, F, 0, F.L, y(h - 0.14), y(h), GOLGE, 0.015); }
    if (ince) for (const h of [1.25, 2.25]) if (i !== 10) pano(B, F, 0, F.L, y(h - 0.4), y(h - 0.35), '#b4b4b0', 0.012); // zemin kat derzleri
    B.A.cok([F.P(0, y(SA - 0.68), 0.05), F.P(F.L, y(SA - 0.68), 0.05), F.P(F.L, y(SA - 0.56), 0.05), F.P(0, y(SA - 0.56), 0.05)], '#e8e1cd', F.n, { gece: [SICAK, 0.55] });
    // boydan ayaklar (yarım sütun), başlıklı
    if (n && i !== 4) for (let e = 0; e <= n; e++) { const s = Math.min(F.L - 0.24, Math.max(0.24, pay + e * P)); if (!ince && (e % n || i === 10)) continue; parca(B, F, s - 0.24, s + 0.24, y(F0 + KH + 0.45), y(SA - 0.55), AK, 0.22); if (ince) for (const d of [-0.31, 0.31]) pano(B, F, s + d - 0.07, s + d + 0.07, y(F0 + KH + 0.45), y(SA - 0.7), GOLGE, 0.02); if (ince) parca(B, F, s - 0.32, s + 0.32, y(SA - 0.95), y(SA - 0.7), ACIK, 0.27); }
    if ([1, 2, 6, 7].includes(i) && ince) for (const [s0, yon] of i === 2 ? [[0, 1]] : i === 6 ? [[F.L, -1]] : [[i === 1 ? 0 : F.L, i === 1 ? 1 : -1]]) disliKose(B, F, s0, yon, y(0.1), y(F0 + KH), ACIK);
    // üçüncü kat penceresine küçük alınlık
    if (ince && [0, 2, 6, 8].includes(i)) { const s = pay + 1.5 * P, h = y(F0 + 2.8 + 2 * KH); cokgen(B, [F.P(s - 1.45, h, 0.14), F.P(s + 1.45, h, 0.14), F.P(s, h + 0.55, 0.14)], ACIK, F.n); parca(B, F, s - 1.5, s + 1.5, h - 0.1, h, AK, 0.24); pano(B, F, s - 1.5, s + 1.5, h - 0.2, h - 0.1, GOLGE, 0.05); }
  });
  // ana giriş: koyu cam kapı, küçük beyaz tabela, merdiven
  { const F = L[4], s = F.L / 2; camKapi(B, F, s - 1.9, s + 1.9, y(F0), y(F0 + 2.8), { cerceve: KOYU, kanat: 0.95 }); basamak(B, F, s, 4.4, 1.9, y(F0), ['#77777a', '#6c6c70']); }
  // kanat kapıları
  for (const i of [0, 8]) { const F = L[i], s = F.L / 2; camKapi(B, F, s - 1.1, s + 1.1, y(F0), y(F0 + 2.8), { cerceve: KOYU, kanat: 1.1 }); basamak(B, F, s, 1.6, 1.3, y(F0), ['#77777a', '#6c6c70']); }
  // boydan yüksek sütunlu giriş bloğu: çatıyı aşar
  { const m = ince ? 10 : 5;
    for (const u of [-3.85, -2.55, 2.55, 3.85]) { const [x, z] = W(u, 5.45), boru = (a, b, r, r2) => B.boru([x, y(a), z], [x, y(b), z], r, ACIK, { m, r2, G: B.M });
      blok(B, W, u - 0.45, 5, u + 0.45, 5.9, y(-0.5), y(1.5), ACIK); boru(1.5, SA - 0.95, 0.3, 0.26); boru(SA - 0.95, SA - 0.5, 0.28, 0.48); B.engel.push([x, z, x + 0.01, z, 0.45]); }
    blok(B, W, -4.6, 2.8, 4.6, 5.9, y(SA - 0.5), y(SA + 1.05), BEYAZ); blok(B, W, -4.9, 2.8, 4.9, 6.2, y(SA + 1.05), y(SA + 1.4), ACIK); blok(B, W, -4.7, 4.4, 4.7, 6.05, y(SA - 0.55), y(SA - 0.35), ACIK);
    alinlik(B, W, 0, 4.55, -1, 6.05, y(SA + 1.4), 2.4, BEYAZ); }
  // çatılar ve alınlıklar
  for (const [a, b] of [[-31, -17], [17, 31]]) kirma(B, W, [a, -11.5, b, 22], y(SA + 0.24), 0.6, 2.6, DAM, ALIN);
  kirma(B, W, [-20, -11.5, 20, 3], y(SA + 0.2), 0.45, 2.8, DAM, ALIN);
  for (const c of [-24, 24]) alinlik(B, W, c, 6.8, 17, 22.4, y(SA + 0.02), 2.9, BEYAZ);
  for (const c of [-10.6, 10.6]) alinlik(B, W, c, 3.1, -1, 3.45, y(SA + 0.02), 1.85, BEYAZ);
  // damdaki fener
  { const [x, z] = W(-1.5, -7), m = ince ? 10 : 6, boru = (a, b, r, r2, renk) => B.boru([x, y(a), z], [x, y(b), z], r, renk, { m, r2, uc: true, G: B.M });
    boru(SA + 2, SA + 4.2, 1.2, 1.2, ACIK);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = [x + Math.cos(a) * 0.85, z + Math.sin(a) * 0.85]; B.kutu(...p, 0.12, 0.12, y(SA + 4.2), y(SA + 5.8), ACIK); }
    boru(SA + 4.2, SA + 5.8, 0.5, 0.5, KOYU); boru(SA + 5.8, SA + 6.1, 1.15, 1.15, ACIK); boru(SA + 6.1, SA + 7, 1, 0.1, DAM); }
  // avlu: girişin iki yanında koyu taş çiçeklikler, bayrak direği
  for (const t of [-1, 1]) for (const v of [13, 18]) { const u = t * 4.6, g = B.Y(...W(u, v)); blok(B, W, u - 0.8, v - 1.6, u + 0.8, v + 1.6, g - 0.3, g + 0.4, '#55565a'); blok(B, W, u - 0.45, v - 0.5, u + 0.45, v + 0.5, g + 0.4, g + 0.85, '#47484d'); B.engel.push([...W(u, v - 1.2), ...W(u, v + 1.2), 0.85]); }
  bayrak(B, W(9, 7.5), 9, 0.95, 2.2); B.engel.push([...W(9, 7.5), ...W(9.01, 7.5), 0.7]);
  const [g0, g1] = [W(-2.2, 6.05), W(2.2, 6.05)]; LEV2 = { F: yuz(g0, g1), s: [-0.4, 4.8], y: [y(SA - 0.5), y(SA + 1.05)] };
  LEV3 = { F: L[4], s: [L[4].L / 2 - 1.8, L[4].L / 2 + 1.8], y: [y(F0 + 2.95), y(F0 + 3.85)] };
}

// sokaktaki anıtsal giriş
function giris(B) {
  const yb = Math.max(B.Y(...G(-6, 0)), B.Y(...G(6, 0)), B.Y(...GO)), y = (h) => yb + h, alt = -0.8, ince = !B.mobil, m = ince ? 12 : 6;
  for (const t of [-1, 1]) {
    const s = (a, b) => (t > 0 ? [a, b] : [-b, -a]);
    { const [a, b] = s(2.3, 4.9); blok(B, G, a, -1.2, b, 0, y(alt), y(7.45), SUTUN); }
    { const [a, b] = s(5.5, 6.5); blok(B, G, a, -0.9, b, -0.15, y(alt), y(7.45), SUTUN); }
    B.engel.push([...G(t * 2.3, -0.6), ...G(t * 4.9, -0.6), 0.65]);
    // yan dar pencere
    { const [a, b] = s(3.45, 4.3), F = yuz(G(a, 0), G(b, 0)); pano(B, F, 0, F.L, y(0.5), y(4.8), KOYU, 0.02); for (const h of [1.9, 3.3]) pano(B, F, 0, F.L, y(h), y(h + 0.07), '#8d96a0', 0.035); }
    // sütunlar
    for (const u of [2.9, 6]) { const c = t * u, [x, z] = G(c, 0.65), boru = (a, b, r, r2, gece) => B.boru([x, y(a), z], [x, y(b), z], r, SUTUN, { m, r2, gece, G: gece ? B.A : B.M });
      blok(B, G, c - 0.65, 0, c + 0.65, 1.3, y(alt), y(1.4), ACIK); blok(B, G, c - 0.55, 0.1, c + 0.55, 1.2, y(1.4), y(1.65), SUTUN);
      boru(1.65, 2.6, 0.43, 0.42, [SICAK, 0.6]); boru(2.6, 6.35, 0.42, 0.36, [SICAK, 0.32]); boru(6.35, 7.25, 0.4, 0.62); blok(B, G, c - 0.68, -0.03, c + 0.68, 1.33, y(7.25), y(7.45), ACIK);
      if (ince) { for (const h of [1.65, 6.3]) boru(h, h + 0.14, 0.5, 0.5); for (const d of [-0.42, 0, 0.42]) blok(B, G, c + d - 0.1, 1.15, c + d + 0.1, 1.3, y(6.65), y(7.05), ACIK); }
      B.engel.push([...G(c, 0.65), ...G(c + 0.01, 0.65), 0.66]); }
    // cam kanadın açık yanları
    for (const u of [1.25, 2.22]) blok(B, G, t * u - 0.05, -0.65, t * u + 0.05, -0.55, y(0), y(5.1), KOYU);
    for (const h of [0.05, 2.9]) { const [a, b] = s(1.25, 2.25); blok(B, G, a, -0.65, b, -0.55, y(h), y(h + 0.1), KOYU); }
    B.engel.push([...G(t * 1.25, -0.6), ...G(t * 2.3, -0.6), 0.08]);
  }
  blok(B, G, -2.3, -1.2, 2.3, 0, y(5.1), y(7.45), SUTUN);
  for (const h of [3.45, 5]) blok(B, G, -2.3, -0.65, 2.3, -0.55, y(h), y(h + 0.1), KOYU);
  for (const u of [-0.62, 0.62]) blok(B, G, u - 0.03, -0.65, u + 0.03, -0.55, y(3.45), y(5.1), KOYU);
  // saçaklık
  blok(B, G, -7.1, -1.3, 7.1, 1.35, y(7.45), y(8.15), SUTUN); blok(B, G, -7.25, -1.4, 7.25, 1.45, y(8.15), y(8.4), TAS); blok(B, G, -7.6, -1.6, 7.6, 1.75, y(8.45), y(8.75), ACIK);
  if (ince) for (let u = -7; u <= 7; u += 0.7) blok(B, G, u - 0.13, 1.45, u + 0.13, 1.66, y(8.16), y(8.45), ACIK);
  { const F = yuz(G(-7.6, 1.75), G(7.6, 1.75)); B.A.cok([F.P(0.1, y(8.47), 0.02), F.P(F.L - 0.1, y(8.47), 0.02), F.P(F.L - 0.1, y(8.57), 0.02), F.P(0.1, y(8.57), 0.02)], '#e8e1cd', F.n, { gece: [SICAK, 0.6] }); }
  alinlik(B, G, 0, 4.4, -1.3, 1.6, y(8.75), 1.75);
  LEV = { F: yuz(G(-2.15, 0), G(2.15, 0)), s: [0.05, 4.25], y: [y(5.3), y(7.05)] };
}

// çit: ön yüzde taş ayaklı, yanlarda sade
function cit(B) {
  const ince = !B.mobil, T = (P, on) => tel(B, P, { duvar: '#d6d0c1', ust: '#e4e0d4', dh: 1.05, kal: 0.3, h: 2.25, demir: DEMIR, adim: on ? 3.2 : 4.5, ince: on });
  const on = [[CIT_B[0], KAPI[0]], [KAPI[1], -6.7], [6.7, CIT_D[0]]];
  for (const [a, b] of on) { T([G(a, 0), G(b, 0)], true); const n = Math.max(1, Math.round((b - a) / 6.2));
    for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; if (Math.abs(u) < 7) continue; const p = G(u, 0), g = B.Y(...p);
      B.kutu(...p, 0.34, 0.34, g - 0.5, g + 2.45, '#dcd6c7', { U: G.U }); B.kutu(...p, 0.44, 0.44, g + 2.45, g + 2.62, ACIK, { U: G.U, alt: true }); if (ince) B.kutu(...p, 0.14, 0.14, g + 2.62, g + 2.95, '#f0e6c8', { U: G.U, gece: [SICAK, 0.8], G: B.A }); B.engel.push([...p, p[0] + 0.01, p[1], 0.35]); } }
  T([D_, C_, B_], false); T([E_, A_], false);
  kanat(B, G(KAPI[0] - 0.1, -0.3), G(KAPI[0] - 3.2, -0.45), { h: 2.1, demir: DEMIR }); kanat(B, G(KAPI[1] + 0.1, -0.3), G(KAPI[1] + 3.2, -0.45), { h: 2.1, demir: DEMIR });
  rampa(B, G, [-22.65, -17.15, -4.8, -7.75, -12]); rampa(B, G, [-2.1, 2.1, 2.7, 2.45, -1.6], 0.62, '#b9b5ab'); // kaldırımdan avluya iniş
}

const tabela = (zem, cer, renk, golge) => (g, w, h) => { dolgu(g, zem, 0, 0, w, h); if (cer) { g.strokeStyle = cer; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); }
  for (const [m, yy] of [['ÖMER ÇOKTİN', 0.3], ['FEN LİSESİ', 0.72]]) { if (golge) yazi(g, m, w / 2 + 3, h * yy + 3, h * 0.34, golge, { en: w - 40 }); yazi(g, m, w / 2, h * yy, h * 0.34, renk, { en: w - 40 }); } };
const levhalar = () => [{ ...LEV, o: 0.06, px: [672, 272], isiksiz: true, ciz: tabela('#d9d3c3', '#a89f8a', '#a9801f', '#4a3a12') }, // sokak kapısı
  { ...LEV2, o: 0.04, px: [640, 192], isiksiz: true, ciz: tabela('#d9dad8', null, '#b08a22', '#4a3a12') }, // okulun alnı
  { ...LEV3, o: 0.5, px: [320, 80], isiksiz: true, ciz: tabela('#ecebe6', '#b0762a', '#23272d') }];
export const omercoktinKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_omercoktin', [['okul', O, (B) => { okul(B); giris(B); cit(B); }]], zemin, mobil); return levhaKur(R, 'dogu_omercoktin', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const OMERCOKTIN_OLCU = { TABAN, YURU: [[G(0, -2), G(0, -5), W(0, 12), W(0, 9)], [G(-19.9, -4), G(-19.9, -8), W(-4, 30), W(10, 26)]] };
