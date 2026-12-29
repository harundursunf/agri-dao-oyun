// Akşemsettin İlkokulu (Ağrı Merkez, Mehmet Akif Ersoy Mahallesi, Cimikan Yolu Caddesi): yamaçta üç katlı yapı; altı kiremit kırmızısı, üstü krem, geniş koyu saçak, önünde üç basamaklı kemerli kırmızı giriş ve üstünde sac sundurma (kodla çizim).
//   AKSEMILK_YER | aksemilkVeri(sehir): dunyaKur'dan önce | aksemilkBos(x, z) | aksemilkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki cephe fotoğrafı (2026-12, iletisim/kurumlar/foto-merkez/okul2/aksemsettin-ilk-1.jpg) ve haber fotoğrafları (2026-10: avludan köşe görünüşü, üst kat penceresinden avlu; agriaksemsettinilkokulu.meb.k12.tr). Taban, çatı, avlu, duvar ve kapı uydudan (Bing 19 ve Esri 18, ±1 m).
//   YER: Bakanlık noktası (990, 1730) ve oradaki m988_1711 YANLIŞ: o yapının ne avlusu ne duvarı var. Bu yer şunlarla tutuyor: duvarlı kilit taşı avlu, önündeki duvarlı boş tarla ile içindeki trafo kulübesi, tarlanın yanından kıvrılan yol, sundurmanın ve batıdaki girintinin çatıdaki izi.
//   Ölçüler iki fotoğrafın birlikte çözümünden (ortalama sapma 1 piksel), ölçek çatının uydudaki boyundan (25,5 m).
// TAHMİN: batı ve güney yüzlerin pencereleri, batıdaki girintinin duvarları, rampanın dönüşü, bahçe kapısının kanatları, avlu kotu. Avlu gerçekte yamaca oyulmuş düzlük; oyunun arazisi 16 m aralıklı olduğundan önü dolgu ve istinat duvarı, arkası yamaç.
//   Tabeladaki amblem yerine boş halka var.
import * as THREE from './lib/three.module.js';
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, bayrak, serit, uz, ara, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, kemerDolu, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [2497.4, 1918.65], ACI = 200, W = cerceve(O, ACI), M = cerceve(W(-4.03, 0), ACI + 90), G = cerceve([2511.7, 1936.2], -67.8), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: ön yüzün ortası, u batıya, v avluya (kuzeye); M: merdiven, +v = −u; G: araba kapısı, u kuzeye, +v yola
const KIRMIZI = '#8d4d45', KREM = '#d3c2ae', BANT = '#eee7da', DAM = '#7c302c', ALIN = '#43201c', SACAK = '#6d2d27', SOVE = '#66342d', DENIZ = '#cdb9a6', DERZ = '#72685f', DEMIR = '#35302e', BORDO = '#642c29', PARKE = '#a69c8e', TASLAR = ['#d2c7ba', '#93a7b0', '#a79c91', '#c4b7a8', '#8399a5', '#978d83', '#bdb1a4'];
// kotlar ön yüzün dibinden (KOT); avlu kaldırımın 16 cm altında
const KOT = 1642.75, AVLU = -0.16, EGIM = 0.095, H = 11.5, KIR = 6.1, TASH = 0.58, ZE = 1.32, KAT = [[2.36, 1.95], [5.96, 1.59], [9.22, 1.56]], GEN = 0.91, P = 1.28;
const PL = [[-11.8, 0], [-3.64, 0], [-3.64, -0.85], [3.64, -0.85], [3.64, 0], [11.8, 0], [11.8, -5.5], [5.7, -5.5], [5.7, -8.2], [12.45, -8.2], [12.45, -19], [9.5, -19], [9.5, -15.8], [-11.8, -15.8]];
const POR = { u0: -4.03, u1: 4.12, v: 3.67, ust: 5.81, bas: 4.6 }, RAM = { u: 11.6, d: 10.3, y: 0.42 }; // portal; rampa: dönüş sahanlığı d..u
const TABAN = { ana: PL.map((q) => W(...q)), teras: dunya(W, [-7.4, 0, 11.8, 5.2]) };
const DUVAR = [[G(3.65, 0), [2523.8, 1910.3], [2513, 1904.8]], [[2511.4, 1903.98], [2497.3, 1896.8], [2452.9, 1919.6], [2453.6, 1921.4], [2459.6, 1935], [2468.3, 1950], [2493, 1963.6]]], DOLU = [[2493, 1963.6], [2501.3, 1944.4], [2505.4, 1939.6], G(-3.65, 0)]; // alçak duvar üstünde korkuluk (yaya kapısının iki yanı); DOLU: kapının güneyindeki sıvalı duvar
const KAMPUS = [...DUVAR[0], ...DUVAR[1], ...DOLU.slice(1)], TARLA = [[2454.3, 1917.6], [2454.4, 1907], [2493.5, 1889.4], [2532.4, 1862.6], [2547.2, 1878.4], [2544.1, 1885.5], [2533.1, 1900.8], [2524.6, 1909.4]];
const DOSEME = [...DUVAR[0], ...DUVAR[1].slice(0, 3), [2455.5, 1921.6], [2471.2, 1931.8], [2476.7, 1934.9], [2500.8, 1943.9], ...DOLU.slice(1)]; // kilit taşı: binanın önü, doğusu ve arkasında 6 m'lik şerit; güneybatısı otluk
const YOL = [G(0, 7.1), G(0, 0), G(0, -1)];
export const AKSEMILK_YER = [{ x: 2492, z: 1922, r: 70 }];
export const aksemilkBos = (x, z) => x > 2450 && x < 2526 && z > 1894 && z < 1966 && icinde(x, z, KAMPUS);
const kapiOnu = [G(-4, -1), G(4, -1), G(4, 4), G(-4, 4)];
export function aksemilkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezAksemilk) return 0; const n = yerAc(sehir, 'aksemilk', TABAN); duvarAyikla(sehir, aksemilkBos); duvarKes(sehir, (x, z) => aksemilkBos(x, z) || icinde(x, z, kapiOnu), 1);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(DOSEME), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 6, 'servis', { kose: 1.8 }); sehir.merkezAksemilk = true; return n;
}

// avlu kotu: avluya doğru hafif inen dolgu; arazi yüksekse arazi. GENIS: duvarın kendisi de avlu kotunda dursun
const buyut = (L, d) => { const alan = L.reduce((t, a, i) => { const b = L[(i + 1) % L.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0), s = alan > 0 ? 1 : -1; return L.map((b, i) => { const a = L[(i + L.length - 1) % L.length], c = L[(i + 1) % L.length], n = (p, q) => { const l = uz(p, q) || 1; return [((q[1] - p[1]) / l) * s, (-(q[0] - p[0]) / l) * s]; }, m = n(a, b), k = n(b, c), t = Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]); return [b[0] + ((m[0] + k[0]) * d) / t, b[1] + ((m[1] + k[1]) * d) / t]; }); };
const GENIS = buyut(KAMPUS, 0.3), ileri = (x, z) => (x - O[0]) * W.V[0] + (z - O[1]) * W.V[1] - 1.5, duzlem = (x, z) => KOT + AVLU - EGIM * Math.max(0, ileri(x, z)), avluda = (x, z) => x > 2450 && x < 2527 && z > 1893 && z < 1967 && icinde(x, z, GENIS);
// ortak parçalar (tel, kanat, rampa) avlunun kotunu okusun diye zeminin y'si sarılır; yüzey ve engel asıl zemine yazılır
const sarili = (zemin) => { const y = (x, z) => { const h = zemin.y(x, z); return avluda(x, z) ? Math.max(h, duzlem(x, z)) : h; }; return new Proxy(zemin, { get: (t, k) => (k === 'y' ? y : typeof t[k] === 'function' ? t[k].bind(t) : t[k]), set: (t, k, v) => { t[k] = v; return true; } }); };
let ham = null, LEV = null; // ham: asıl arazi (istinat duvarının dibi); LEV: tabelanın yeri
const yd = (v) => AVLU - EGIM * Math.max(0, v - 1.5), y = (h) => KOT + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]), duvarEngel = (B, a, b, r) => B.engel.push([...W(...a), ...W(...b), r]);

// düzensiz taş kaplama: koyu derz üstünde köşeleri kaymış altıgenler; ust(s) o yerdeki üst kot
function tasOrgu(B, F, s0, s1, y0, ust, o) {
  const a = 0.62, b = 0.42, ras = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t) - 0.5; }, V = (i, j) => [s0 + i * a * 0.5 + ras(i, j, 1) * 0.3, y0 + j * b + (((i + j) & 1) ? 0 : 0.15) + ras(i, j, 2) * 0.24], kis = ([s, h]) => { const t = Math.max(s0, Math.min(s1, s)); return [t, Math.min(ust(t), h)]; };
  for (let j = 0; y0 + j * b < Math.max(ust(s0), ust(s1)) + 0.2; j++) for (let i = (j & 1) - 2; s0 + i * a * 0.5 < s1; i += 2) { const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]), S = N.map((p) => p[0]), Y = N.map((p) => p[1]); if (Math.max(...S) - Math.min(...S) < 0.09 || Math.max(...Y) - Math.min(...Y) < 0.09) continue;
    cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.93, m[1] + (h - m[1]) * 0.92, o)), TASLAR[Math.floor((ras(i, j, 3) + 0.5) * 6.99)], F.n); }
}
function tasYuz(B, F, s0, s1, alt, ust, o = 0.05, sade = B.mobil) { // ust: sayı ya da s → kot; telefonda ve yamaca gömülü yüzde düz taş dokusu
  const f = typeof ust === 'number' ? () => ust : ust; kemerDolu(B, F, [[s0, alt], [s1, alt], [s1, f(s1)], [s0, f(s0)]], sade ? '#9a9187' : DERZ, o, sade ? TIP.TAS : TIP.SIVA); if (!sade) tasOrgu(B, F, s0, s1, Math.max(alt, KOT - 0.4), f, o + 0.012);
}

// dar pencere: üstte vasistas, altta iki kanat; kırmızı-kahve pervaz ve krem denizlik
function pencere(B, F, s, h, b, k) {
  const w = GEN - 0.12, a = s - w / 2, c = s + w / 2, r = k ? SOVE : '#8d7565', ic = 0.03; tekPencere(B, F, s, y(h), w, b - 0.08, { stil: 1, o: ic, sadeCam: true }); if (B.mobil) return;
  parca(B, F, a - 0.09, a, y(h), y(h + b), r, 0.02, TIP.PVC); parca(B, F, c, c + 0.09, y(h), y(h + b), r, 0.02, TIP.PVC); parca(B, F, a, c, y(h + b - 0.08), y(h + b), r, 0.022, TIP.PVC);
  const t = h + b * 0.64; parca(B, F, a, c, y(t), y(t + 0.06), '#eeece6', ic + 0.018, TIP.PVC); parca(B, F, s - 0.035, s + 0.035, y(h), y(t), '#eeece6', ic + 0.018, TIP.PVC);
  parca(B, F, a - 0.14, c + 0.14, y(h - 0.05), y(h), DENIZ, 0.075, TIP.PVC); cokgen(B, [F.P(a - 0.14, y(h), 0.075), F.P(c + 0.14, y(h), 0.075), F.P(c + 0.14, y(h), 0), F.P(a - 0.14, y(h), 0)], DENIZ, UST);
}
const kucuk = (B, F, s, h) => { parca(B, F, s - 0.2, s + 0.2, y(h), y(h + 0.52), '#2b2f35', 0.02, TIP.PVC); if (B.mobil) return; for (const [a, b, c, e] of [[-0.26, -0.2, 0, 0.57], [0.2, 0.26, 0, 0.57], [-0.2, 0.2, 0.52, 0.57], [-0.02, 0.02, 0, 0.52]]) parca(B, F, s + a, s + b, y(h + c), y(h + e), a > -0.1 && a < 0 ? '#7a4a3c' : '#d9c8b2', 0.035, TIP.PVC); parca(B, F, s - 0.3, s + 0.3, y(h - 0.07), y(h), '#e4d6c2', 0.06, TIP.PVC); };

function yapi(B) {
  const ince = !B.mobil, sade = { ...B, mobil: true }, L = yuzler(TABAN.ana), diz = (F, s0, n, p, katlar) => { for (const k of katlar) for (let i = 0; i < n; i++) pencere(B, F, s0 + i * p, ...KAT[k], k); }; // sade: saçağa parlak oluk eklenmesin
  L.forEach((F, i) => {
    B.engel.push([...F.a, ...F.b, 0.15]); if (i > 0 && i < 4) { parca(B, F, 0, F.L, y(-0.5), y(H), KREM, 0); return; } // girintinin üç duvarı baştan aşağı krem
    parca(B, F, 0, F.L, y(-1), y(KIR), KIRMIZI, 0); parca(B, F, 0, F.L, y(KIR), y(H), KREM, 0); parca(B, F, 0, F.L, y(KIR), y(KIR + 0.17), BANT, 0.014);
    tasYuz(B, F, -0.05, F.L + 0.05, y(-1), y(TASH), 0.05, B.mobil || (i > 5 && i < 13)); if (ince) cokgen(B, [F.P(-0.05, y(TASH), 0.05), F.P(F.L + 0.05, y(TASH), 0.05), F.P(F.L, y(TASH), 0), F.P(0, y(TASH), 0)], '#a89d90', UST);
  });
  // ön yüz: kanatlarda beşer pencere, girintide altı
  diz(L[0], 11.8 - 10.09 + GEN / 2, 5, P, [0, 1, 2]); diz(L[4], 4 - 3.64 + GEN / 2, 5, P, [0, 1, 2]); diz(L[2], 3.64 - 3.2, 6, 1.261, [1, 2]);
  for (const u of [-1.25, 1.51]) B.kutu(...W(u, -0.4), 0.17, 0.5, y(10.85), y(H - 0.2), KREM, { U: W.U, alt: true }); // saçağın altındaki kiriş uçları
  // doğu yüz: yalnız on iki küçük pencere. Yüz arkadan öne sıralı: s = v + 15,8
  for (const h of [10.18, 9.2, 6.92, 5.92, 3.45, 2.43]) for (const v of [-8.15, -7.3]) kucuk(B, L[13], v + 15.8, h);
  // TAHMİN: batı ve güney yüzler ön yüzün düzeninde; zemin kat arkada yamacın içinde
  diz(L[5], 1.55, 3, 1.25, [0, 1, 2]); diz(L[9], 1.45, 6, 1.58, [1, 2]); diz(L[9], 1.45, 2, 1.58, [0]); diz(L[10], 1.475, 1, 1, [1, 2]); diz(L[12], 1.6, 14, 1.4, [1, 2]);
  // çatı: önde doğudan batıya uzanan ana dam, batıda girintinin iki yanında iki kol
  const eg = 0.29, sc = 1; [[-11.8, -15.8, 5.7, 0], [-4, -5.5, 11.8, 0], [3, -15.8, 12.45, -8.2], [9.5, -19, 12.45, -9]].forEach((r, i) => kirma(sade, W, r, y(H + i * 0.012), sc, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + sc) * eg, DAM, ALIN, SACAK));
  B.kutu(...W(-9, -10.6), 0.45, 0.45, y(H + 0.6), y(H + 2.7), '#8d7f74', { U: W.U, ustRenk: '#3d3a38' }); // baca (uyduda koyu leke)
  portal(B, L[2]); sundurma(B); merdivenler(B); yanRampa(B);
  if (ince) { // projektörler, çanak anten
    for (const [F, s] of [[L[0], 0.9], [L[0], 7.6], [L[4], 0.55], [L[4], 7.3]]) { const p = F.P(s, 0, 0.14); B.kutu(p[0], p[2], 0.15, 0.07, y(7.85), y(8.16), '#2c2c2d', { U: F.d, alt: true }); }
    const p = W(-12.3, -1.6), c = [p[0], y(4.85), p[1]], d = [-W.U[0] * 0.9, 0.35, -W.U[1] * 0.9]; B.boru(c, c.map((v, i) => v + d[i] * 0.16), 0.08, '#4a4b4d', { r2: 0.48, m: 10, uc: true }); B.boru(q(-11.8, -1.2, 4.3), c, 0.03, '#4a4b4d', { m: 4 });
  }
}

// basamaklı kemer: açıklığın yarı enleri aşağıdan yukarı
const BAS = [[0.815, 3.52], [0.565, 3.81], [0.34, 4.09], [0.115, 4.4]];
function kemerliPano(B, F, s0, s1, m, alt, sill, ust, o, renk, d) { // s0..s1 × alt..ust panosu, m ortalı basamaklı açıklık; d: kalınlık
  parca(B, F, s0, s1, y(alt), y(sill), renk, o); let h = sill; for (const [w, t] of BAS) { parca(B, F, s0, m - w, y(h), y(t), renk, o); parca(B, F, m + w, s1, y(h), y(t), renk, o); h = t; } parca(B, F, s0, s1, y(h), y(ust), renk, o);
  if (!d) return; h = sill; const k = (s, a, b, n) => cokgen(B, [F.P(s, y(a), o), F.P(s, y(b), o), F.P(s, y(b), o - d), F.P(s, y(a), o - d)], renk, [F.d[0] * n, 0, F.d[1] * n]), yatay = (a, b, h2, yon) => cokgen(B, [F.P(a, y(h2), o), F.P(b, y(h2), o), F.P(b, y(h2), o - d), F.P(a, y(h2), o - d)], renk, yon);
  if (sill > alt + 0.1) yatay(m - BAS[0][0], m + BAS[0][0], sill, UST); BAS.forEach(([w, t], i) => { k(m - w, h, t, 1); k(m + w, h, t, -1); const n = BAS[i + 1]?.[0] ?? 0; yatay(m - w, m - n, t, ALT); yatay(m + n, m + w, t, ALT); h = t; });
}
function portal(B, D) {
  const ince = !B.mobil, { u0, u1, v, ust, bas } = POR, on = yuz(W(u0, v), W(u1, v)), S = (u) => u - u0, ic = v - 0.42, d = ince ? 0.22 : 0, AY = [[u0, -3.65], [-1.41, -1.09], [1.15, 1.49], [3.73, u1]], ORT = [-2.53, 0, 2.55], KI = '#d5c4ab';
  for (const [a, b] of AY) { parca(B, on, S(a), S(b), y(TASH), y(bas), KIRMIZI, 0); if (ince) for (const [u, n] of [[a, -1], [b, 1]]) cokgen(B, [q(u, v, TASH), q(u, v, bas), q(u, v - 0.2, bas), q(u, v - 0.2, TASH)], KIRMIZI, [W.U[0] * n, 0, W.U[1] * n]); }
  parca(B, on, 0, on.L, y(bas), y(ust), KIRMIZI, 0); if (ince) cokgen(B, [q(u0, v, bas), q(u1, v, bas), q(u1, v - 0.2, bas), q(u0, v - 0.2, bas)], KIRMIZI, ALT);
  AY.slice(1).forEach(([b], i) => kemerliPano(B, on, S(AY[i][1]) - 0.02, S(b) + 0.02, S(ORT[i]), TASH, 2.22, bas, -0.2, KIRMIZI, d)); tasYuz(B, on, -0.03, on.L + 0.03, y(-0.8), y(TASH), 0.04); if (ince) for (const m of ORT) parca(B, on, S(m) - 0.95, S(m) + 0.95, y(2.16), y(2.22), DENIZ, -0.1);
  { const F = yuz(W(u1 - 0.1, ic), W(u0 + 0.1, ic)), T = (u) => u1 - 0.1 - u; [[u0 + 0.1, -1.25], [-1.25, 1.32], [1.32, u1 - 0.1]].forEach(([a, b], i) => kemerliPano(B, F, T(b), T(a), T(ORT[i]), ZE, 2.22, 4.95, 0, KI, 0)); } // içeriden kemerlerin arkası
  // doğu yanı açık (merdiven), batı yanı basamaklı kemerli kapı (rampa); ikisinin üstü alın
  const dg = yuz(W(u0, 0), W(u0, v)), bt = yuz(W(u1, v), W(u1, 0)); parca(B, dg, 0, v, y(4.45), y(ust), KIRMIZI, 0); parca(B, dg, v - 0.42, v, y(TASH), y(4.45), KIRMIZI, 0); tasYuz(B, dg, v - 0.42, v + 0.03, y(-0.8), y(TASH), 0.04);
  kemerliPano(B, bt, 0, v, v - 1.65, ZE - 0.02, ZE, bas, 0, KIRMIZI, d); parca(B, bt, 0, v, y(bas), y(ust), KIRMIZI, 0); parca(B, bt, 0, v, y(-0.5), y(ZE), KIRMIZI, 0); kemerliPano(B, yuz(W(u1 - 0.22, 0), W(u1 - 0.22, v)), 0, v, 1.65, ZE - 0.02, ZE, 4.95, 0, KI, 0); parca(B, yuz(W(u0 + 0.2, v), W(u0 + 0.2, 0)), 0, v, y(4.45), y(4.95), KI, 0); cokgen(B, [q(u0, 0, 4.45), q(u0 + 0.2, 0, 4.45), q(u0 + 0.2, v, 4.45), q(u0, v, 4.45)], KIRMIZI, ALT);
  // döşeme, tavan, teras, harpuşta
  cokgen(B, [q(u0, 0, ZE), q(u1, 0, ZE), q(u1, v, ZE), q(u0, v, ZE)], '#b3aa9c', UST, TIP.PVC); cokgen(B, [q(-3.64, -0.85, ZE), q(3.64, -0.85, ZE), q(3.64, 0, ZE), q(-3.64, 0, ZE)], '#b3aa9c', UST, TIP.PVC); cokgen(B, [q(u0, -0.85, 4.95), q(u1, -0.85, 4.95), q(u1, v, 4.95), q(u0, v, 4.95)], '#ddd2bf', ALT); cokgen(B, [q(u0, -0.85, 5.1), q(u1, -0.85, 5.1), q(u1, v, 5.1), q(u0, v, 5.1)], '#a87f73', UST);
  { const k = (a, b, c, e) => B.kutu(...W((a + c) / 2, (b + e) / 2), (c - a) / 2, (e - b) / 2, y(ust - 0.03), y(ust + 0.05), '#d8cfc2', { U: W.U, alt: true }); k(u0 - 0.06, v - 0.24, u1 + 0.06, v + 0.06); k(u0 - 0.06, 0, u0 + 0.2, v - 0.24); k(u1 - 0.2, 0, u1 + 0.06, v - 0.24); for (const [a, b] of [[W(u1, v - 0.2), W(u0, v - 0.2)], [W(u0 + 0.18, v), W(u0 + 0.18, 0)], [W(u1 - 0.18, 0), W(u1 - 0.18, v)]]) parca(B, yuz(a, b), 0, uz(a, b), y(5.1), y(ust), KIRMIZI, 0); }
  yuruAlan(B, W, [-3.6, -0.8, 3.6, 0.05], y(ZE)); yuruAlan(B, W, [u0 - 0.02, 0, u1 + 0.02, v - 0.2], y(ZE)); duvarEngel(B, [u0, v - 0.2], [u1, v - 0.2], 0.2); duvarEngel(B, [u1 - 0.1, v], [u1 - 0.1, 2.62], 0.12); duvarEngel(B, [u1 - 0.1, 0], [u1 - 0.1, 0.72], 0.12);
  // kapı ve demirli pencereler (girintinin duvarında)
  const s = (u) => u + 3.64, demir = (a, b, h0, h1, n) => { if (ince) { for (let i = 0; i <= n; i++) { const t = s(a) + ((b - a) * i) / n; parca(B, D, t - 0.012, t + 0.012, y(h0), y(h1), '#26211f', 0.085, TIP.PVC); } for (const h of [h0 + 0.15, (h0 + h1) / 2, h1 - 0.15]) parca(B, D, s(a), s(b), y(h), y(h + 0.035), '#26211f', 0.088, TIP.PVC); } };
  camKapi(B, D, s(-3.3), s(-1.6), y(ZE), y(4.38), { cerceve: '#e8eae9', kanat: 0.85, o: 0.04 }); demir(-2.62, -1.62, ZE + 0.1, 4.3, 7); tekPencere(B, D, s(-0.1), y(2.5), 2.2, 1.78, { stil: 1, o: 0.04, sadeCam: true }); demir(-1.2, 1, 2.5, 4.28, 14); tekPencere(B, D, s(2.6), y(2.5), 1.4, 1.78, { stil: 1, o: 0.04, sadeCam: true }); demir(1.9, 3.3, 2.5, 4.28, 9);
  B.lamba.push(q(0, 1.2, 4.7)); LEV = { F: on, s: [S(-3.27), S(-0.37)], y: [y(4.76), y(5.77)] };
}
// terasın üstündeki sac sundurma: öne inen oluklu sac, duvardan çıkan demir makaslar, önde dört direk
function sundurma(B) {
  const ince = !B.mobil, a = -4.08, b = 4.1, v1 = 3.85, Y0 = 8.47, Y1 = 7.88, k = (v) => Y0 + ((Y1 - Y0) * v) / v1; cokgen(B, [q(a, 0, Y0), q(b, 0, Y0), q(b, v1, Y1), q(a, v1, Y1)], '#a9aba6', UST, TIP.SAC); cokgen(B, [q(a, 0, Y0 - 0.05), q(b, 0, Y0 - 0.05), q(b, v1, Y1 - 0.05), q(a, v1, Y1 - 0.05)], '#75695f', ALT, TIP.SAC);
  parca(B, yuz(W(a, v1), W(b, v1)), 0, b - a, y(Y1 - 0.07), y(Y1 + 0.02), '#8d8d88', 0, TIP.METAL); const cub = (p, r, e = 0.045) => B.boru(q(...p), q(...r), e, DEMIR, { m: 4, G: B.A });
  for (const u of [-3.95, -1.1, 1.17, 3.95]) cub([u, 3.55, 5.8], [u, 3.55, k(3.55) - 0.05]); for (const u of ince ? [-3.95, -2.4, -0.8, 0.8, 2.4, 3.95] : [-3.95, 0, 3.95]) { cub([u, 0.05, 7.4], [u, 3.6, k(3.6) - 0.1]); cub([u, 0.05, k(0) - 0.1], [u, 3.8, k(3.8) - 0.08]); cub([u, 0.05, 6.4], [u, 0.05, k(0)]); if (ince) for (const v of [0.75, 1.5, 2.25]) cub([u, v, 7.4 + ((k(3.6) - 7.5) * v) / 3.6], [u, v, k(v) - 0.08], 0.025); }
  if (ince) for (const v of [0.35, 1, 1.65, 2.3, 2.95, 3.6]) cub([a, v, k(v) - 0.09], [b, v, k(v) - 0.09], 0.03); cub([a, 0.05, 7.4], [b, 0.05, 7.4]);
}
// doğudan çıkan merdiven: taş yan duvar, üstünde bordo sac örtü (2026 fotoğrafı)
function merdivenler(B) {
  const ince = !B.mobil; merdiven(B, M, { u0: 0.02, u1: 2.97, v0: 0, ust: y(ZE), alt: y(0), renk: ['#b8afa2', '#aca396'], alin: '#8b8378' }); const e = 3.07, T = (v) => 2.2 - (0.96 * v) / e; // T: yan duvarın üst kotu
  prizma(B, M, [[0, y(-0.6)], [e, y(-0.6)], [e, y(T(e))], [0, y(T(0))]], 2.97, 3.3, '#a89c8e', { ust: '#b9ae9f' }); tasYuz(B, yuz(W(-4.03 - e, 3.3), W(-4.03, 3.3)), 0, e, y(-0.6), (s) => y(T(e - s)), 0.012); tasYuz(B, yuz(W(-4.03 - e, 2.97), W(-4.03 - e, 3.3)), 0, 0.33, y(-0.6), y(T(e)), 0.012); B.engel.push([...M(3.13, 0), ...M(3.13, e - 0.1), 0.17]);
  const a = -7.7, b = -4.03, Y0 = 4.42, Y1 = 3.88, N = (o) => [q(a, 0, Y0 + o), q(b, 0, Y0 + o), q(b, 3.3, Y1 + o), q(a, 3.3, Y1 + o)]; cokgen(B, N(0), BORDO, UST, TIP.SAC); cokgen(B, N(-0.05), '#4d2320', ALT, TIP.SAC); parca(B, yuz(W(a, 3.3), W(b, 3.3)), 0, b - a, y(Y1 - 0.12), y(Y1 + 0.01), BORDO, 0, TIP.METAL); cokgen(B, [q(a, 0, Y0), q(a, 3.3, Y1), q(a, 3.3, Y1 - 0.12), q(a, 0, Y0 - 0.12)], BORDO, yuz(W(a, 0), W(a, 3.3)).n, TIP.METAL);
  for (const [u, v] of [[-7.6, 3.12], [-7.6, 0.12]]) { B.boru(q(u, v, -0.4), q(u, v, v > 1 ? Y1 : Y0), 0.045, '#8d4032', { m: ince ? 6 : 4 }); nokta(B, W(u, v), 0.08); } if (ince) for (const u of [-6.4, -5.2]) B.boru(q(u, 0, Y0 - 0.08), q(u, 3.25, Y1 - 0.08), 0.03, '#8d4032', { m: 4 });
}
// batıdaki dönüşlü rampa: önden batıya çıkar, sahanlıkta döner, duvar boyunca portala çıkar
function yanRampa(B) {
  const { u: uc, d, y: ys } = RAM, u1 = POR.u1, b0 = 4.7, f0 = 5.4, A = (u, v) => yd(v) + 0.035 + ((ys - yd(v) - 0.035) * (u - b0)) / (d - b0), C = (u) => ys + ((ZE - ys) * (d - u)) / (d - u1), n = B.mobil ? 2 : 4, renk = '#8f867c', yuzey = (f, a, b, v0, v1) => { for (let i = 0; i < n; i++) { const s = a + ((b - a) * i) / n, t = a + ((b - a) * (i + 1)) / n; cokgen(B, [q(s, v0, f(s, v0)), q(t, v0, f(t, v0)), q(t, v1, f(t, v1)), q(s, v1, f(s, v1))], renk, UST, TIP.PVC); } };
  yuzey(A, b0, d, 3.4, 4.8); yuzey(C, u1, d, 0, 3.2); cokgen(B, [q(d, 0, ys), q(uc, 0, ys), q(uc, 4.8, ys), q(d, 4.8, ys)], renk, UST, TIP.PVC); yuruAlan(B, W, [b0, 3.35, d, 4.85], (u, v) => y(A(u, v))); yuruAlan(B, W, [u1 - 0.02, 0, d, 3.25], (u) => y(C(u))); yuruAlan(B, W, [d - 0.01, 0, uc, 4.85], y(ys));
  const Yb = cerceve(W(u1, 0), ACI + 270), on = yuz(W(f0, 5), W(uc + 0.2, 5)), bt = yuz(W(uc + 0.2, 5), W(uc + 0.2, 0)), h = ys + 0.05; // Yb: +v = +u
  prizma(B, Yb, [[0, y(-0.6)], [d - u1, y(-0.6)], [d - u1, y(C(d) + 0.02)], [0, y(C(u1) + 0.02)]], -3.4, -3.2, '#a89c8e', { ust: '#b9ae9f' }); tasYuz(B, yuz(W(u1, 3.4), W(d, 3.4)), 0, d - u1, y(-0.6), (s) => y(C(u1 + s) + 0.02), 0.012); duvarEngel(B, [u1 + 0.1, 3.3], [d - 0.05, 3.3], 0.1);
  B.kutu(...W((f0 + uc + 0.2) / 2, 4.9), (uc + 0.2 - f0) / 2, 0.1, y(-1.6), y(h), '#a89c8e', { U: W.U, ustRenk: '#b9ae9f' }); B.kutu(...W(uc + 0.1, 2.4), 0.1, 2.4, y(-1.6), y(h), '#a89c8e', { U: W.U, ustRenk: '#b9ae9f' }); tasYuz(B, on, 0, on.L, y(-1.2), y(h), 0.012); tasYuz(B, bt, 0, bt.L, y(-1.2), y(h), 0.012);
  korkuluk(B, [q(f0 + 0.05, 4.9, h), q(uc + 0.1, 4.9, h), q(uc + 0.1, 0.1, h)], { renk: '#5f2f2a', h: 0.88, adim: B.mobil ? 1.4 : 0.16, bar: [0.06, 1], engel: false }); duvarEngel(B, [f0 + 0.05, 4.9], [uc + 0.1, 4.9], 0.1); duvarEngel(B, [uc + 0.1, 4.9], [uc + 0.1, 0], 0.1);
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#cdb79f', ust: '#d9c7b1', dh: 0.6, h: 1.75, demir: '#e4e0d8', adim: 2.8, kal: 0.24 }; for (const D of DUVAR) tel(B, D, T); for (let i = 1; i < DOLU.length; i++) { const n = i > 1 ? 1 : ince ? 6 : 2; for (let k = 0; k < n; k++) B.duvar(ara(DOLU[i - 1], DOLU[i], k / n), ara(DOLU[i - 1], DOLU[i], (k + 1) / n), 1.9, 0.18, i === 2 || (i < 2 && k & 1) ? '#cfc6b6' : '#c9a08d', { ust: '#d3bba6' }); } // beton panel
  // istinat duvarı: avlunun araziden yüksek kaldığı kenarlar
  for (let i = 0; i < KAMPUS.length - 1; i++) { const F = yuz(KAMPUS[i], KAMPUS[i + 1]), n = Math.max(1, Math.round(F.L / (ince ? 5 : 11))), k = (s) => { const p = F.P(s, 0, 0.125), r = F.P(s, 0, 0.5); return [p, B.Y(p[0], p[2]) + 0.05, Math.min(ham(p[0], p[2]), ham(r[0], r[2])) - 0.4]; }; for (let j = 0; j < n; j++) { const [, u0, d0] = k((F.L * j) / n), [, u1, d1] = k((F.L * (j + 1)) / n); if (Math.max(u0 - d0, u1 - d1) < 0.55) continue; kemerDolu(B, F, [[(F.L * j) / n, d0], [(F.L * (j + 1)) / n, d1], [(F.L * (j + 1)) / n, u1], [(F.L * j) / n, u0]], '#b3a798', 0.125, TIP.TAS); } }
  { const a = [2513, 1904.8], b = [2511.4, 1903.98]; kanat(B, a, b, { h: 1.7, demir: '#d8d4cb' }); for (const p of [a, b]) B.kutu(...p, 0.05, 0.05, B.Y(...p) - 0.2, B.Y(...p) + 2.3, '#d8d4cb'); const g = B.Y(...a) + 2.25; B.boru([a[0], g, a[1]], [b[0], g, b[1]], 0.04, '#d8d4cb', { m: 4 }); } // kuzeydeki yaya kapısı kapalı: altı tarla
  // dolgu avlu: iki düz parça (v = 1,5'te kırılır); arazinin yükseldiği yerde toprağın altında kalır, orada zemin boyası sürer
  { const IC = buyut(KAMPUS, 0.1), bol = (N, s) => { const R = []; N.forEach((a, i) => { const b = N[(i + 1) % N.length], fa = ileri(...a) * s, fb = ileri(...b) * s; if (fa >= 0) R.push(a); if (fa * fb < 0) R.push(ara(a, b, fa / (fa - fb))); }); return R; }; for (const U of THREE.ShapeUtils.triangulateShape(IC.map((p) => new THREE.Vector2(...p)), [])) for (const s of [1, -1]) { const N = bol(U.map((i) => IC[i]), s); if (N.length > 2) B.A.cok(N.map((p) => [p[0], duzlem(...p) + 0.03, p[1]]), PARKE, UST); } }
  for (const P of [[[-11.7, -8.4], [-19.55, -8.4], [-20.4, 0.2], [-11.7, 0.2]], [[-20.4, 0.2], [-21.85, 16.6], [-6, 16.6], [-6, 0.2]], [[-11.9, -17.2], [-14.6, -16.9], [-14.6, -8.4], [-11.9, -8.4]], [[-14.6, -16.9], [-19.3, -14.6], [-19.55, -8.4], [-14.6, -8.4]]]) B.yama(P.map((p) => W(...p)), 0.05, PARKE, { adim: ince ? 1.6 : 3 }); // sık: arazinin sırtı yamanın üstüne çıkmasın
  { const f = (x, z) => (avluda(x, z) ? duzlem(x, z) + 0.03 : null); f.yer = []; for (let x = 2452; x < 2530; x += 8) for (let z = 1896; z < 1970; z += 8) f.yer.push([x, z]); B.yuru.push(f); }
  for (let i = 1; i < TARLA.length; i++) B.duvar(TARLA[i - 1], TARLA[i], 1.45, 0.2, '#c2b09a', { ust: '#cdbda8' }); // tarlanın dış duvarı
  // araba kapısı
  for (const s of [-3.7, 3.7]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.6, g + 1.95, '#cdb79f', { U: G.U }); B.kutu(...p, 0.28, 0.28, g + 1.95, g + 2.05, '#b7a48e', { U: G.U, alt: true }); nokta(B, p, 0.24); }
  kanat(B, G(3.85, -0.42), G(6.7, -0.42), { h: 1.6, demir: '#d8d4cb' }); kanat(B, [2509.6, 1939.1], [2506.9, 1939.2], { h: 1.6, demir: '#d8d4cb' }); rampa(B, G, [-3, 3, -0.8, -4, -7.3]);
  // ön kaldırım: kırmızı bordürlü taş, avluyla birlikte öne iner
  const kk = (v) => yd(v) + 0.18; for (const [a, b, c, d] of [[-8, 0, -4.03, 4.95], [-4.03, 3.6, 4.65, 4.95], [-12.9, 0, -8, 1.15]]) { prizma(B, W, [[b, y(-0.9)], [d, y(-0.9)], [d, y(kk(d))], ...(b < 1.5 && d > 1.5 ? [[1.5, y(kk(1.5))]] : []), [b, y(kk(b))]], a, c, '#955248', { tip: TIP.PVC, ust: '#b08377' }); yuruAlan(B, W, [a, b, c, d], (u, v) => y(kk(v))); }
  // yaya kapısı ile kuzey köşesi arasında, duvarın dibinde bir sıra sarı plastik koltuk
  for (const [P0, P1, n] of [[[2510.4, 1904.1], [2498, 1897.8], ince ? 18 : 1]]) { const F = yuz(P1, P0), o = F.L / n, w = ince ? 0.23 : o / 2; B.engel.push([...P0, ...P1, 0.25]); for (let i = 0; i < n; i++) { const s = (i + 0.5) * o, g = (e, h, v) => { const p = F.P(e, 0, v); return [p[0], B.Y(p[0], p[2]) + h, p[2]]; }; B.A.cok([g(s - w, 0.42, 0), g(s + w, 0.42, 0), g(s + w, 0.44, 0.4), g(s - w, 0.44, 0.4)], '#ddd0a0', UST); B.A.cok([g(s - w, 0.42, 0), g(s + w, 0.42, 0), g(s + w, 0.76, -0.06), g(s - w, 0.76, -0.06)], '#e2d6a8', F.n); if (ince) B.A.cok([g(s - w, 0.3, 0.38), g(s + w, 0.3, 0.38), g(s + w, 0.44, 0.4), g(s - w, 0.44, 0.4)], '#3d5672', F.n); } }
  // bayrak direği, aydınlatma direkleri, avlu çizgileri
  { const p = W(-7.45, 6.05); bayrak({ ...B, kutu() {}, boru: (a, b, r, renk, o) => B.boru(a, b, 0.045, '#40332e', { ...o, r2: 0.04 }) }, p, 5.7, 0.9, 0.35); nokta(B, p, 0.12); }
  for (const [x, z, dx, dz] of [[2515, 1906.3, 0, -1], [2506.1, 1901.7, 0, -1], [2497.3, 1897.4, 0, -1], [2488.3, 1902, 0, -1], [2479.4, 1906.6, 0, -1], [2470.3, 1911.2, 0, -1], [2461.2, 1915.9, 0, -1], [2512.2, 1931.7, -0.93, -0.37], [2500.6, 1943.6, -0.93, -0.37]]) { const g = B.Y(x, z); B.boru([x, g - 0.3, z], [x, g + 5.1, z], 0.055, '#8f979a', { r2: 0.045, m: ince ? 6 : 4 }); B.boru([x, g + 5.1, z], [x + dx * 0.7, g + 5.2, z + dz * 0.7], 0.03, '#8f979a', { m: 4 }); B.kutu(x + dx * 0.95, z + dz * 0.95, 0.3, 0.1, g + 5.16, g + 5.27, '#c5c3b8', { U: [dx, dz], alt: true }); nokta(B, [x, z], 0.08); }
  if (ince) { const [x, z] = W(-13.4, 1.5), g = B.Y(x, z); for (let i = 0; i < 4; i++) B.boru([x, g + i * 0.24, z], [x, g + i * 0.24 + 0.24, z], 0.05, i & 1 ? '#e8e6e0' : '#26272a', { r2: 0.05, m: 6, uc: i === 3 }); nokta(B, [x, z], 0.06); } // siyah beyaz duba
  if (ince) { const c = (...N) => serit(B, N.map((p) => W(...p)), 0.12, '#e2c9bb', 0.045); c([-16, 8.5], [2, 8.5], [2, 16.4], [-16, 16.4], [-16, 8.5]); c([-7, 8.5], [-7, 16.4]); for (const u of [-14.5, -13, -11.5, -10]) c([u, 8.5], [u, 11]); for (const [u, v] of [[5.4, 8.4], [9.2, 7.6]]) for (let k = 0; k < 6; k++) { const g = k & 1 ? 0.62 : 0.32; c([u - g, v + k * 0.6], [u + g, v + k * 0.6], [u + g, v + k * 0.6 + 0.6], [u - g, v + k * 0.6 + 0.6], [u - g, v + k * 0.6]); } } // oyun çizgileri, seksek
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.05, px: [1024, 372], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#e9edee', 0, 0, w, h); dolgu(g, '#a9cfe0', 10, 10, w - 20, h - 20); g.fillStyle = '#f1f0ec'; g.beginPath(); g.moveTo(90, 62); g.arcTo(w - 46, 62, w - 46, h / 2, 120); g.arcTo(w - 46, h - 62, 90, h - 62, 120); g.arcTo(46, h - 62, 46, h / 2, 90); g.arcTo(46, 62, 90, 62, 90); g.closePath(); g.fill();
  g.strokeStyle = '#a4524c'; g.lineWidth = 5; for (const r of [88, 60]) { g.beginPath(); g.arc(178, h / 2, r, 0, 7); g.stroke(); } yazi(g, 'AĞRI - MERKEZ', 306, 118, 54, '#4a4a4c', { hiza: 'left', kalin: 500 }); yazi(g, 'AKŞEMSETTİN', 306, 190, 84, '#2a2a2c', { hiza: 'left', en: w - 370 }); yazi(g, 'İLKOKULU', 306, 268, 84, '#2a2a2c', { hiza: 'left', en: w - 370 }); } }];
export const aksemilkKur = (zemin, { mobil = false } = {}) => { ham = (x, z) => zemin.y(x, z); const z = sarili(zemin), R = bolumKur('merkez_aksemilk', [['yapi', O, (B) => { yapi(B); avlu(B); }]], z, mobil); return levhaKur(R, 'merkez_aksemilk', O, z, levhalar(), { mobil, boy: 512 }); };
export const AKSEMILK_OLCU = { TABAN, YURU: [[G(0, -3), [2512, 1925], W(-9, 9.5), W(-12, 7)], [W(-12, 7), W(-9.6, 1.5), W(-2.45, 1.5), W(-2.45, -0.3)], [W(4.95, 7), W(4.95, 4.1), W(10.9, 4.1), W(10.9, 1.6), W(3, 1.6)]] };
