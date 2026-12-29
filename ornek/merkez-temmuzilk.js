// 15 Temmuz Şehitleri İlkokulu (Ağrı Merkez, Fırat Mahallesi, 963. Sokak): L planlı, yarım bodrum üstüne üç katlı yapı; iki kanadın iç köşesinde kalkan duvarlı koyu giriş kulesi, gri-mavi ve turuncu-krem yüzler (kodla çizim).
//   TEMMUZILK_YER | temmuzilkVeri(sehir): dunyaKur'dan önce | temmuzilkBos(x, z) | temmuzilkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun kendi sitesindeki stratejik planda (2024) avludan çekilmiş fotoğraf (iletisim/kurumlar/foto-merkez/okul2/15-temmuz-ilk-1.jpg; onbestemmuzsehitleriilkokulu.meb.k12.tr). Yer, taban, çatı, avlu, bahçe uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraf çözülünce (ortalama sapma 1,8 piksel) köşedeki 45° giriş, turuncu bölümün 1 m çıkması ve ikinci kapının sundurması uydudaki yerleriyle tutuyor. Kat boyu 3,25 m, saçak 10,7 ve 11,6 m aynı çözümden; çatı yükseklikleri uydudaki kaymadan.
// TAHMİN: kuzeybatı, güneybatı ve güneydoğu yüzler; turuncu kanadın ikinci kapıdan sonraki pencereleri; güney kanadın kuzeydoğu yüzündeki pencereler ve kapı (renk kuşakları, kapının yeri uydudan okundu); bahçe teli, kayar kapı. Panodaki çocuk yüzü ve amblemler çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, camKapi, tekPencere, parca, cokgen, serit, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, korkuluk, yuruAlan, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-2909.4, 1001.4], ACI = -31.5, W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğu-kuzeydoğuya (avluya), v güney-güneydoğuya
const CIT = (u) => -45.35 - 0.16 * (u - 1.95), CA = -9.09, G = cerceve(W(22.3, CIT(22.3)), ACI + 180 + CA), H = cerceve(W(29.3, CIT(29.3)), ACI + CA); // 375. sokağın bahçe duvarı (yola koşut); G: araba kapısı, +v yola; H: kulübe, +v avluya
const GRI = '#a9b1c1', KOYU = '#3c424d', TUR = '#cf9f66', KREM = '#dbd7c3', YES = '#cfc99e', DOG = '#e8eae9', SACAK = '#dedad2', ALIN = '#a9b7c8', MERMER = '#cfcac0', DAM_A = '#93a5a2', DAM_B = '#857d6f', CELIK = '#b7bcc0', BETON = '#aaa59b', DEMIR = '#2b2e33';
// yükseklikler fotoğraftaki zeminden: F0 zemin kat, KH kat, PA pencere altı, SA ve SB iki kanadın duvar tepesi
const F0 = 1.19, KH = 3.25, PA = 0.94, SA = 10.73, SB = 11.6, YA = 3.78; // YA: merdiven sahanlığındaki ilk pencerenin altı
const UA = 6.59, UG = 5.6, UB = 19.55, UBG = 19.1, VB = 3.3, VS = 34.5, VN = -29.8, VJ = -7.08, UW = -10, VW = 20.1, UWB = -3.3; // turuncu yüz, girinti; güney kanadın kuzeydoğu yüzleri, kuzeybatı ve güneydoğu ucu; kuzey kanadın ucu, çıkmanın başı, batı yüzü
const PL = [[UWB, VS, 'gun'], [UBG, VS, 'krem'], [UBG, 21, 'dis'], [UB, 21, 'dogu'], [UB, VB, 'kuzeyB'], [7.74, VB, 'yan'], [8.9, 1.83, 'kule'], [UG, -1.48, 'girinti'], [UG, VJ, 'dis'], [UA, VJ, 'turuncu'], [UA, VN, 'kuzeyA'], [UW, VN, 'bati'], [UW, VW, 'guneyA'], [UWB, VW, 'batiB']];
const K = cerceve(W(7.25, 0.175), ACI - 135), KG = 2.33; // giriş kulesinin yüzü: u soldan sağa, +v merdivene; yarı eni
const SUN = [[UA, -15.15], [UB, 10.95]], SG = 1.88, SD = 1.7, T = SUN.map(([u, v]) => cerceve(W(u, v), ACI - 90)); // kapı sundurmaları: yüzdeki ortası, yarı eni, çıkması; +v dışarıya
const KUL = [-2.2, 0.15, 2.2, 3.9];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), kapiA: dunya(T[0], [-SG, 0, SG, SD]), kapiB: dunya(T[1], [-SG, 0, SG, SD]), kulube: dunya(H, KUL), teras: dunya(K, [-KG, 0, KG, 4.3]), terasA: dunya(T[0], [-SG, SD, SG, SD + 2.4]), terasB: dunya(T[1], [-SG, SD, SG, SD + 2.1]) };
const KAMPUS = [W(-18.1, CIT(-18.1)), W(66, CIT(66)), W(70.5, -52.4), W(70.5, 34.4), W(35.2, 34.4), W(34.8, 44.6), W(-15, 44.6), W(-18.3, 22)];
const AVLU = [W(5.2, CIT(5.2) + 0.4), W(26.4, CIT(26.4) + 0.4), W(26.8, -45.2), W(32.4, -44.8), W(33.6, -5), W(35, 35), W(34.6, 44.4), W(-14.6, 44.4), W(-14.6, 22), W(5.2, 22)];
const YOL = [G(0, 5.4), G(0, -3)];
const agac = (L, tur, boy) => L.map(([u, v], i) => [...W(u, v), tur, boy + ((i * 7) % 5) * 0.16]);
const AGAC = [...agac(Array.from({ length: 8 }, (_, i) => [34.6 + i * 4.1, CIT(34.6 + i * 4.1) + 1.5]), 2, 3.9), ...agac(Array.from({ length: 8 }, (_, i) => [34.4 + i * 4.1, CIT(34.4 + i * 4.1) + 5.8]), 2, 3.3), ...agac(Array.from({ length: 13 }, (_, i) => [69.2, -44 + i * 6.1]), 2, 3.6), // yol boyunca sık ağaçlar
  ...agac([[55, -25.4], [45, -8], [54.8, 0.4], [59.6, 0.6]], 2, 4.7), ...agac([[38, -39.6], [42, -39.6], [54.4, -39.6], [58.4, -39.8], [62.6, -39.2], [38.2, -31.6], [46.2, -27.4], [38.4, -19.6], [37.4, 7.4], [45.6, 7.6], [62.2, 8.4], [41.8, 15.4], [37.4, 27], [45.4, 27], [57.4, 28.4]], 3, 2.3)];
export const TEMMUZILK_YER = [{ x: -2890, z: 984, r: 68 }];
export const temmuzilkBos = (x, z) => x > -2960 && x < -2806 && z > 906 && z < 1054 && icinde(x, z, KAMPUS);
export function temmuzilkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezTemmuzilk) return 0; const n = yerAc(sehir, 'temmuzilk', TABAN); duvarAyikla(sehir, temmuzilkBos); duvarKes(sehir, temmuzilkBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 2.5 }); sehir.merkezTemmuzilk = true; return n;
}

let LEV = null; // tabelaların yüzü: çizimden sonra levhaKur okur
const yatay = (F, s, o) => { const p = F.P(s, 0, o); return [p[0], p[2]]; }, nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const arac = (B) => { const zt = B.Y(...K(0, 4.2)) + 0.29, y = (h) => zt + h, q = (u, v, h, C = W) => { const w = C(u, v); return [w[0], y(h), w[1]]; }; return { zt, y, q, ince: !B.mobil }; };

// fotoğraftaki doğrama: altta uzun, üstte kısa üçlü göz (telefonda tek düz pencere); dem: önünde siyah demir
function pencere(B, F, s, h, { g = 1.43, n = 3, dem = false } = {}) {
  const { y, ince } = arac(B), a = s - g / 2, b = s + g / 2, p = (c, d, e, f, r, o, t) => parca(B, F, c, d, y(e), y(f), r, o, t); if (!ince) { tekPencere(B, F, s, y(h), g, 1.62, { stil: 1, cerceve: DOG, sadeCam: true }); return; }
  for (const [e, f] of [[h, h + 1.12], [h + 1.12, h + 1.62]]) camKapi(B, F, a, b, y(e), y(f), { cerceve: DOG, kanat: g / n, o: 0.03 });
  p(a - 0.07, b + 0.07, h - 0.07, h, MERMER, 0.09, TIP.MERMER); cokgen(B, [F.P(a - 0.07, y(h), 0.09), F.P(b + 0.07, y(h), 0.09), F.P(b + 0.07, y(h), 0.03), F.P(a - 0.07, y(h), 0.03)], MERMER, UST, TIP.MERMER);
  if (dem) { const m = Math.round(g / 0.155); for (let i = 0; i <= m; i++) { const c = a - 0.03 + ((g + 0.06) * i) / m; p(c - 0.011, c + 0.011, h - 0.06, h + 1.7, DEMIR, 0.14, TIP.METAL); } for (const e of [0.02, 0.42, 0.62, 1.12, 1.6]) p(a - 0.05, b + 0.05, h + e, h + e + 0.025, DEMIR, 0.15, TIP.METAL); }
}
// yarım bodrumun yer hizasındaki pencere şeridi
function bodrum(B, F, a, b, h0, h1) { const { y, ince } = arac(B); parca(B, F, a - 0.07, b + 0.07, y(h0 - 0.05), y(h1 + 0.05), DEMIR, 0.02, TIP.PVC); camKapi(B, F, a, b, y(h0), y(h1), { cerceve: DOG, kanat: 0.81, o: 0.035, stil: 3 }); if (ince) { const m = Math.round((b - a) / 0.27); for (let i = 1; i < m; i++) { const c = a + ((b - a) * i) / m; parca(B, F, c - 0.01, c + 0.01, y(h0), y(h1), DEMIR, 0.09, TIP.METAL); } parca(B, F, a, b, y((h0 + h1) / 2 - 0.012), y((h0 + h1) / 2 + 0.012), DEMIR, 0.095, TIP.METAL); } }

function yapi(B) {
  const { y, q, ince } = arac(B), L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(F0 - KH), SA - F0 + KH, TUR, { borusuz: true }), yz = (ad) => L[PL.findIndex((p) => p[2] === ad)], kat = (k) => F0 + PA + k * KH, bant = (F, a, b, h0, h1, r, o = 0.012) => parca(B, F, a, b, y(h0), y(h1), r, o), pen = (F, S, ek) => { for (const s of S) for (const k of [0, 1, 2]) pencere(B, F, s, kat(k), { ...ek, dem: ek?.dem && k === 0 }); };
  for (const [ad, r] of [['gun', GRI], ['kuzeyB', GRI], ['yan', KOYU], ['kule', KOYU], ['girinti', GRI], ['batiB', GRI], ['guneyA', KREM], ['bati', KREM], ['kuzeyA', KREM]]) yz(ad).duvar.renk = r;
  for (const ad of ['gun', 'krem', 'dogu', 'kuzeyB', 'yan', 'kule', 'batiB']) { const F = yz(ad), r = ad === 'kuzeyB' || F.duvar.renk === KOYU ? KOYU : F.duvar.renk; parca(B, F, 0, F.L, y(SA - 0.02), y(SB + 0.03), r, 0); } parca(B, L[2], 0, L[2].L, y(SA - 0.02), y(SB + 0.03), TUR, 0); // yüksek kanat
  // girinti: koyu kuşaklar, ikişer pencere
  { const F = yz('girinti'); bant(F, 0, F.L, -1.4, 1.4, KOYU); bant(F, 0, F.L, 10.33, SA, KOYU); bant(F, 4.97, F.L, 1.4, 10.33, KOYU); pen(F, [1.52, 4], { dem: true }); bodrum(B, F, 2.32, 5.38, 0, 0.55); cokgen(B, [q(UG, -3.6, SA - 0.01), q(UG, -1.48, SA - 0.01), q(UG, -1.48, 11.42)], KOYU, F.n); }
  // güney kanadın avluya bakan yüzü: sağır, köşede merdivenin beşli pencereleri
  { const F = yz('kuzeyB'); bant(F, 0, F.L, -1.4, 1.22, KOYU); bant(F, 0, F.L, 10.95, SB, KOYU); [0.9, 4.15, 7.4].forEach((h, i) => pencere(B, F, 10, h, { g: 2.61, n: 5, dem: !i })); bodrum(B, F, 1.2, 7.65, -0.17, 0.34); const Y = yz('yan'); for (const k of [0, 1, 2]) pencere(B, Y, 0.98, kat(k), { g: 0.95, n: 2 }); }
  // turuncu kanat: krem ve yeşilimsi panolar, turuncu çerçeve
  { const F = yz('turuncu'), P = [[0.54, 6.17, KREM], [6.56, 10.2, YES], [10.6, 16.2, KREM], [16.6, 22.18, KREM]]; for (const [a, b, r] of P) bant(F, a, b, 1.34, 10.28, r); pen(F, [1.98, 4.46, 12.04, 14.52, 18.04, 20.52], { dem: true }); for (const h of [YA, YA + KH]) pencere(B, F, 8.38, h, { g: 2.61, n: 5 }); bodrum(B, F, 0.4, 6.08, 0, 0.58); bodrum(B, F, 10.8, 22.1, 0, 0.58);
    if (ince) { const p = F.P(6.15, 0, 0.12); B.boru([p[0], y(0.45), p[2]], [p[0], y(2.75), p[2]], 0.055, '#26282c', { m: 6 }); } }
  // güney kanadın kuzeydoğu yüzleri
  { const F = yz('dogu'), E = yz('krem'); bant(F, 0.5, 7.5, 1.34, 11.1, YES); bant(F, 12.5, 17.2, 1.34, 11.1, YES); pen(F, [2.75, 5.3, 13.75, 15.95]); for (const h of [YA, YA + KH]) pencere(B, F, 10.05, h, { g: 2.61, n: 5 }); bant(E, 0.5, E.L - 0.4, 1.34, 11.1, KREM); pen(E, [1.55, 4.15, 6.75, 9.35, 11.95]); }
  // arka ve yan yüzler (TAHMİN): sade pencere düzeni
  for (const [ad, n, a, P] of [['gun', 6, 2.45, 3.5], ['batiB', 4, 1.95, 3.5]]) { const F = yz(ad); bant(F, 0, F.L, -1.6, 1.22, KOYU); pen(F, Array.from({ length: n }, (_, i) => a + i * P)); }
  for (const [ad, S] of [['bati', Array.from({ length: 16 }, (_, i) => 2.1 + i * 3.047)], ['guneyA', [2.1, 4.6]], ['kuzeyA', [2.2, 4.7, 8.3, 11.9, 14.4]]]) { const F = yz(ad); bant(F, 0, F.L, -1.8, 1.34, TUR); bant(F, 0, F.L, 10.28, SA, TUR); for (const [a, b] of [[0, 0.54], [F.L - 0.54, F.L]]) bant(F, a, b, 1.34, 10.28, TUR); pen(F, S); }
  cokgen(B, [q(UWB, VS, SB), q(UBG, VS, SB), q(UBG, VS, 12.1), q(8.12, VS, 17.25), q(UWB, VS, 11.95)], GRI, yz('gun').n); // güneydoğu kalkan duvarı
  cati(B); giris(B, yz('kule')); SUN.forEach((_, i) => sundurma(B, T[i], i));
}

// çatılar: kuzey kanat alçak kırma, güney kanat ona giren yüksek kırma (güneydoğu ucu kalkan), giriş kulesinin beşik damı ikisine girer
function cati(B) {
  const { y, q, ince } = arac(B), dam = (N, r) => cokgen(B, N, r, UST, TIP.SAC), tavan = (...N) => cokgen(B, N.map((p) => q(...p)), SACAK, ALT), alin = (a, b, h0, h1 = h0, en = 0.22) => { const F = yuz(W(...a), W(...b)); cokgen(B, [F.P(0, y(h0 - en)), F.P(F.L, y(h1 - en)), F.P(F.L, y(h1)), F.P(0, y(h0))], ALIN, F.n, TIP.METAL); if (ince) cokgen(B, [F.P(0, y(h0 - 0.045), 0.03), F.P(F.L, y(h1 - 0.045), 0.03), F.P(F.L, y(h1 + 0.02), 0.03), F.P(0, y(h0 + 0.02), 0.03)], '#4a4f55', F.n, TIP.PVC); };
  // kuzey kanat: e saçak ucu, m mahya; saçak dışarı alçalır
  const e0 = -10.75, e1 = 7.35, n0 = -30.55, s1 = 20.85, m = (e0 + e1) / 2, eg = 0.33, h = (u) => 10.55 + eg * (e1 - u), hm = h(m), g = m - e0, r = 6.35, A = DAM_A;
  dam([q(e0, s1, 10.55), q(e0, n0, 10.55), q(m, n0 + g, hm), q(m, s1 - g, hm)], A); dam([q(e0, n0, 10.55), q(e1, n0, 10.55), q(m, n0 + g, hm)], A); dam([q(e1, s1, 10.55), q(e0, s1, 10.55), q(m, s1 - g, hm)], A);
  dam([q(e1, n0, 10.55), q(e1, r - 12.7, 10.55), q(m, r - 12.7, hm), q(m, n0 + g, hm)], A); dam([q(r, -6.35, h(r)), q(r, -3.6, h(r)), q(m, -3.6, hm), q(m, -6.35, hm)], A); dam([q(3.61, -3.6, h(3.61)), q(3.61, 3.2, h(3.61)), q(m, s1 - g, hm), q(m, -3.6, hm)], A);
  alin([e1, -6.35], [e1, n0], 10.55); alin([e1, n0], [e0, n0], 10.55); alin([e0, n0], [e0, s1], 10.55); alin([e0, s1], [UWB, s1], 10.55); alin([r, -6.35], [e1, -6.35], h(r), 10.55); alin([r, -3.6], [r, -6.35], h(r));
  const a0 = 10.33, a1 = h(r) - 0.22; tavan([UA, VJ, SA], [e1, -6.35, a0], [e1, n0, a0], [UA, VN, SA]); tavan([UG, VJ, SA], [r, -6.35, a1], [e1, -6.35, a0], [UA, VJ, SA]); tavan([UG, VJ, SA], [r, -6.35, a1], [r, -3.6, a1], [UG, -3.6, SA]);
  tavan([UA, VN, SA], [e1, n0, a0], [e0, n0, a0], [UW, VN, SA]); tavan([UW, VN, SA], [e0, n0, a0], [e0, s1, a0], [UW, VW, SA]); tavan([UW, VW, SA], [e0, s1, a0], [UWB, s1, a0], [UWB, VW, SA]);
  // güney kanat
  const b0 = -4.1, b1 = 20.35, k = 2.5, d = 35, bm = (b0 + b1) / 2, bg = bm - b0, hb = 11.62, ht = hb + bg * 0.47, D = DAM_B;
  dam([q(b1, k, hb), q(b0, k, hb), q(bm, k + bg, ht)], D); dam([q(b0, k, hb), q(b0, d, hb), q(bm, d, ht), q(bm, k + bg, ht)], D); dam([q(b1, d, hb), q(b1, k, hb), q(bm, k + bg, ht), q(bm, d, ht)], D);
  dam([q(b1, d, hb + 0.03), q(b1, d - 1.3, hb + 0.03), q(bm, d - 1.3, ht + 0.03), q(bm, d, ht + 0.03)], '#dfe3e2'); // uçtaki parlak yeni sac şeridi (uyduda)
  alin([b1, k], [10.4, k], hb); alin([b1, d], [b1, k], hb); alin([b0, s1 - 0.4], [b0, d], hb); { const F = yuz(W(b0, d), W(b1, d)), c = F.L / 2; for (const [s0, t0, s2, t2] of [[0, hb, c, ht], [c, ht, F.L, hb]]) { cokgen(B, [F.P(s0, y(t0 - 0.24)), F.P(s2, y(t2 - 0.24)), F.P(s2, y(t2)), F.P(s0, y(t0))], ALIN, F.n, TIP.METAL); const w = (s, o) => { const p = F.P(s, 0, o); return [p[0], p[2]]; }, i = [w(s0, -0.5), w(s2, -0.5)]; cokgen(B, [F.P(s0, y(t0 - 0.24)), F.P(s2, y(t2 - 0.24)), [i[1][0], y(t2 - 0.24), i[1][1]], [i[0][0], y(t0 - 0.24), i[0][1]]], SACAK, ALT); } }
  const c0 = 11.4; tavan([10.4, VB, SB], [10.4, k, c0], [b1, k, c0], [UB, VB, SB]); tavan([UB, VB, SB], [b1, k, c0], [b1, d, c0], [UBG, VS, SB]); tavan([UWB, VW, SB], [b0, s1 - 0.4, c0], [b0, d, c0], [UWB, VS, SB]);
  // kulenin damı: önde kalkan, köşelerde iki kanadın saçağına bağlanan kısa parçalar
  const o = 0.55, t = 2.74, hk = 11.56, hz = 12.82, S = q(-t, o, hk, K), R = q(t, o, hk, K), i = (p, n) => [p[0], p[1] - n, p[2]], V = [K.V[0], 0, K.V[1]];
  dam([S, q(0, o, hz, K), q(0, -7, hz, K), q(-t, -3, hk, K)], A); dam([R, q(t, -3, hk, K), q(0, -7, hz, K), q(0, o, hz, K)], A); dam([q(r, -3.6, h(r)), R, q(3.61, -0.07, h(3.61))], A); dam([q(r, -3.6, h(r)), q(3.61, -0.07, h(3.61)), q(3.61, -3.6, h(3.61))], A); dam([q(10.4, k, hb), S, q(8.7, 2.6, hb)], D);
  cokgen(B, [i(S, 0.2), i(R, 0.2), q(0, o, hz - 0.2, K)], KOYU, V); for (const [p, x] of [[S, -t], [R, t]]) cokgen(B, [q(x, o + 0.05, hk - 0.2, K), q(0, o + 0.05, hz - 0.2, K), q(0, o + 0.05, hz + 0.02, K), q(x, o + 0.05, hk + 0.02, K)], ALIN, V, TIP.METAL);
  for (const [a, b, ha, n] of [[[10.4, k], S, hb, [0.6, 0, -0.8]], [[r, -3.6], R, h(r), [0.8, 0, -0.6]]]) { const p = q(...a, ha), w = [W.U[0] * n[0] + W.V[0] * n[2], 0, W.U[1] * n[0] + W.V[1] * n[2]]; cokgen(B, [i(p, 0.22), i(b, 0.22), b, p], ALIN, w, TIP.METAL); }
  cokgen(B, [q(-KG, 0, 11.42, K), i(S, 0.2), i(R, 0.2), q(KG, 0, 11.42, K)], SACAK, ALT); cokgen(B, [q(UG, -3.6, SA), q(r, -3.6, a1), i(R, 0.21), q(UG, -1.48, 11.42)], SACAK, ALT); { const c = q(7.74, VB, 11.55); for (const [a, b] of [[q(10.4, VB, SB), q(10.4, k, c0)], [q(10.4, k, c0), i(S, 0.21)], [i(S, 0.21), q(8.9, 1.83, 11.42)]]) cokgen(B, [c, a, b], SACAK, ALT); }
  B.kutu(...W(11.4, 17.2), 0.45, 0.45, y(14.5), y(18.1), '#9a948a', { U: W.U, ustRenk: '#3d3a38' }); // baca (uyduda mahyanın yanında)
}

// giriş kulesi: üstte pano, dörtlü camlı bölüm, tabela, camlı kapı; önünde geniş koyu merdiven
function giris(B, F) {
  const { y, q, ince } = arac(B); LEV = { F, y }; const p = (a, b, c, d, r, o, t) => parca(B, F, a, b, y(c), y(d), r, o, t);
  p(0.02, 4.66, 8.26, 11.36, '#33508f', 0.045, TIP.PVC); // panonun mavi kasnağı
  for (let i = 0; i < 3; i++) camKapi(B, F, 0.39, 4.28, y(4.85 + i * 0.95), y(5.8 + i * 0.95), { cerceve: DOG, kanat: 0.97, stil: 3, o: 0.03 }); if (ince) for (const [a, b, c, d] of [[0.3, 4.37, 7.7, 7.79], [0.3, 0.39, 4.8, 7.7], [4.28, 4.37, 4.8, 7.7]]) p(a, b, c, d, '#c9ccd0', 0.05, TIP.PVC);
  p(0, 4.72, 4.22, 4.78, '#3f9fd8', 0.12, TIP.PVC); for (const h of [4.22, 4.78]) cokgen(B, [F.P(0, y(h), 0), F.P(4.72, y(h), 0), F.P(4.72, y(h), 0.12), F.P(0, y(h), 0.12)], '#3f9fd8', h > 4.5 ? UST : ALT, TIP.PVC); // tabela kutusu
  p(0.4, 4.19, 3.2, 4.2, DOG, 0.03, TIP.PVC); camKapi(B, F, 0.4, 4.19, y(F0), y(3.22), { cerceve: DOG, kanat: 0.95, stil: 3, o: 0.03 }); for (let i = 0; i < 4; i++) { const a = 0.4 + i * 0.9475; p(a + 0.08, a + 0.87, F0 + 0.08, F0 + (i % 3 ? 0.92 : 1.06), '#b4bfcb', 0.04, TIP.PVC); if (ince && i % 3) { const s = i === 1 ? a + 0.89 : a + 0.05; p(s - 0.02, s + 0.02, F0 + 0.85, F0 + 1.2, '#8b9096', 0.08, TIP.METAL); } } // alt yarısı buzlu cam
  B.lamba.push(q(0, 0.5, 4.1, K));
  // sahanlık, basamaklar, yan yüzleri, çelik korkuluk
  const zf = y(F0 - 0.03), dip = B.Y(...K(0, 4.2)), v0 = 1.5, TAS = ['#666970', '#5d6067']; cokgen(B, [q(-KG, v0, F0 - 0.03, K), q(KG, v0, F0 - 0.03, K), q(KG, 0, F0 - 0.03, K), q(-KG, 0, F0 - 0.03, K)], TAS[0], UST); yuruAlan(B, K, [-KG, -0.05, KG, v0 + 0.01], zf);
  const M = merdiven(B, K, { u0: -KG, u1: KG, v0, ust: zf, alt: dip, bas: 0.3, h: 0.152, renk: TAS, alin: '#4b4e55' }), dd = (zf - dip) / M.n; for (const s of [-1, 1]) { prizma(B, K, [[-0.05, dip - 0.6], [M.uc, dip - 0.6], [M.uc, dip + dd], [v0, zf], [-0.05, zf]], Math.min(s * KG, s * (KG + 0.1)), Math.max(s * KG, s * (KG + 0.1)), '#55585f'); const w = (v, h) => { const c = K(s * (KG - 0.1), v); return [c[0], h, c[1]]; }; korkuluk(B, [w(0.15, zf), w(v0, zf), w(M.uc + 0.05, dip + dd * 0.6)], { h: 0.95, renk: CELIK, bar: [0.3, 0.52, 0.74, 0.97] }); }
}

// yan kapı: turuncu sundurma, ona dik beşik dam, gri camlı kapı, birkaç basamak. A fotoğrafın sağ kenarında yarım görünüyor; B aynı tipten (TAHMİN)
function sundurma(B, C, no) {
  const { y, q, ince } = arac(B), Q = (u, v, h) => q(u, v, h, C), z = 0.1, F = yuz(C(-SG, SD), C(SG, SD)), Y = [yuz(C(-SG, 0), C(-SG, SD)), yuz(C(SG, SD), C(SG, 0))], V = [C.V[0], 0, C.V[1]], KEN = '#7f8ca3';
  for (const X of [F, ...Y]) { parca(B, X, 0, X.L, y(-1.4), y(2.74), TUR, 0); B.engel.push([...X.a, ...X.b, 0.12]); } cokgen(B, [Q(-SG, SD, 2.73), Q(SG, SD, 2.73), Q(0, SD, 3.3)], TUR, V);
  camKapi(B, F, 0.34, 2 * SG - 0.34, y(z), y(2.56), { cerceve: '#80868e', kanat: 0.77, stil: 3, o: 0.03 });
  const e = SG + 0.45, v = SD + 0.5, h0 = 2.86, h1 = 3.44; for (const s of [-1, 1]) { cokgen(B, [Q(s * e, v, h0), Q(s * e, 0, h0), Q(0, 0, h1), Q(0, v, h1)], '#8d9aa6', UST, TIP.SAC); cokgen(B, [Q(s * e, v, h0 - 0.17), Q(s * e, 0, h0 - 0.17), Q(0, 0, h1 - 0.17), Q(0, v, h1 - 0.17)], '#cfb48a', ALT); cokgen(B, [Q(s * e, v, h0 - 0.17), Q(0, v, h1 - 0.17), Q(0, v, h1), Q(s * e, v, h0)], KEN, V, TIP.METAL); cokgen(B, [Q(s * e, 0, h0 - 0.17), Q(s * e, v, h0 - 0.17), Q(s * e, v, h0), Q(s * e, 0, h0)], KEN, [C.U[0] * s, 0, C.U[1] * s], TIP.METAL); }
  B.lamba.push(Q(0, SD + 0.35, 2.7)); if (ince) for (const s of [-1, 1]) { const w = C(s * (SG - 0.17), SD + 0.1); B.kutu(...w, 0.06, 0.07, y(1.82), y(2.04), '#30343a', { U: C.U, alt: true }); B.kutu(...w, 0.085, 0.1, y(2.04), y(2.08), '#30343a', { U: C.U, alt: true }); }
  const zf = y(z - 0.02), v0 = SD + 1.5, dip = Math.min(zf - 0.1, B.Y(...C(0, v0 + (no ? 0.2 : 0.7)))); cokgen(B, [Q(-SG, v0, z - 0.02), Q(SG, v0, z - 0.02), Q(SG, SD, z - 0.02), Q(-SG, SD, z - 0.02)], BETON, UST); yuruAlan(B, C, [-SG, SD - 0.05, SG, v0 + 0.01], zf);
  const M = merdiven(B, C, { u0: -SG, u1: SG, v0, ust: zf, alt: dip, bas: 0.32, h: 0.165, renk: [BETON, '#a19c92'], alin: '#8c877d' }), dd = (zf - dip) / M.n; for (const s of [-1, 1]) { prizma(B, C, [[SD - 0.05, dip - 0.6], [M.uc, dip - 0.6], [M.uc, dip + dd], [v0, zf], [SD - 0.05, zf]], Math.min(s * SG, s * (SG + 0.1)), Math.max(s * SG, s * (SG + 0.1)), '#b5b0a5'); const w = (k, h) => { const c = C(s * (SG - 0.08), k); return [c[0], h, c[1]]; }; korkuluk(B, [w(SD + 0.12, zf), w(v0, zf), ...(M.n > 1 ? [w(M.uc + 0.05, dip + dd * 0.6)] : [])], { h: 0.88, renk: CELIK, bar: [0.32, 0.6, 0.97] }); }
}

function avlu(B) {
  const ince = !B.mobil, D = { duvar: '#c9c3b6', ust: '#dcd7cc', dh: 0.65, kal: 0.22, h: 1.7, demir: '#49524f', adim: 2.8, ince: false }; tel(B, [G(3.35, 0), W(-18.1, CIT(-18.1)), W(-18.3, 22), W(-16.6, 34)], D); tel(B, [G(-3.35, 0), H(-2.2, 0.15)], D); tel(B, [H(2.2, 0.15), W(66, CIT(66)), W(70.5, -52.4), W(70.5, 34.4)], D);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.5, g + 1.95, '#c9c3b6', { U: G.U }); B.kutu(...p, 0.28, 0.28, g + 1.95, g + 2.06, '#dcd7cc', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(3.6, -0.36), G(10.2, -0.36), { h: 1.7, demir: DEMIR }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10.5]); // kayar kapı duvarın arkasında açık durur
  kulube(B, H, KUL, { duvar: '#d9d3c4', dam: '#7f9aa8', sacak: '#667b88', h: 2.65, tasma: 0.5, yuk: 0.8, pencere: [0, 2], kapi: 3 });
  const ya = (r, renk, e = 0.03) => B.yama([[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]].map((p) => W(...p)), e, renk, { adim: ince ? 7 : 14 }), TASI = '#b3aa99', ACIK = '#cbc0ac', YOLU = '#8f8466';
  ya([6.4, -44.6, 26.6, -31], TASI); ya([6.4, -31.2, 33, 3.4], TASI); ya([19, 3.2, 34, 35], TASI); ya([-14, 34.4, 34.4, 44.2], TASI); // kilit taşlı avlu
  ya([UA, -31.4, 7.9, -18.6], ACIK, 0.055); ya([UG, -12.4, 9.2, -4.2], ACIK, 0.055); ya([10.6, 0.1, 25, 3.4], ACIK, 0.055); ya([19.3, 3.2, 25, 8.4], ACIK, 0.055); ya([19, 13.6, 25, 35], ACIK, 0.055); // yapının dibindeki beton
  for (const r of [[34, -37, 67.2, -34], [48.4, -34.2, 51, -18], [35, -17, 51, -14.5], [48.4, -1, 51, 33.6], [35, 10, 67.2, 13], [65, -34.2, 67.4, 33.6]]) ya(r, YOLU, 0.03); // bahçenin toprak yolları
  if (ince) for (const P of [[W(7.95, -31.3), W(7.95, -18.6)], [W(9.25, -12.3), W(9.25, -4.6)], [W(11.2, 0.05), W(25.05, 0.05), W(25.05, 8.4)], [W(25.05, 13.6), W(25.05, 35)]]) serit(B, P, 0.16, '#d6cebf', 0.1); // bordür
}

const levhalar = () => { const { F, y } = LEV, daire = (g, x, yy, r, renk) => { g.fillStyle = '#eef0f0'; g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); g.strokeStyle = renk; g.lineWidth = r * 0.16; g.beginPath(); g.arc(x, yy, r * 0.84, 0, 7); g.stroke(); }; return [
  { F, s: [0.03, 4.69], y: [y(4.25), y(4.75)], o: 0.135, px: [1024, 112], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#4aa7dc', 0, 0, w, h); g.fillStyle = '#e9edf0'; g.beginPath(); g.roundRect(10, 8, w - 20, h - 16, 26); g.fill(); daire(g, 74, h / 2, 38, '#9fb1c4'); yazi(g, 'AĞRI - MERKEZ', 134, 28, 24, '#23262d', { hiza: 'left', kalin: 700 }); yazi(g, '15 TEMMUZ ŞEHİTLERİ İLKOKULU', 132, 70, 60, '#23262d', { hiza: 'left', en: w - 168 }); } },
  { F, s: [0.07, 4.61], y: [y(8.31), y(11.31)], o: 0.06, px: [640, 400], isiksiz: true, ciz: resim },
  { F, s: [0.47, 4.12], y: [y(3.27), y(4.14)], o: 0.045, px: [384, 97], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#a3b1c2', 0, 0, w, h); daire(g, 52, h / 2, 40, '#b8474a'); daire(g, w - 50, h / 2, 40, '#d98a45'); yazi(g, '15 TEMMUZ ŞEHİTLERİ', w / 2, 34, 27, '#2b76b8', { en: 188 }); yazi(g, 'İLKOKULU', w / 2, 64, 27, '#2b76b8'); } }]; };
// kulenin tepesindeki laboratuvar resimli pano: soluk zemin, kırmızı yarım daire, mikroskoplar, tüpler, balonlar; ortadaki çocuk çizilmedi
function resim(g, w, h) {
  const z = g.createLinearGradient(0, 0, 0, h); z.addColorStop(0, '#b9bdb6'); z.addColorStop(1, '#a9a59c'); g.fillStyle = z; g.fillRect(0, 0, w, h); g.strokeStyle = '#8f908c'; g.lineWidth = 2; for (const x of [150, 214, 300, 372, 452, 520]) { g.beginPath(); g.moveTo(x, h * 0.42); g.lineTo(x, h); g.stroke(); } for (const yy of [0.52, 0.8]) { g.beginPath(); g.moveTo(0, h * yy); g.lineTo(w, h * yy); g.stroke(); }
  g.fillStyle = '#c4493a'; g.beginPath(); g.arc(162, 88, 34, 0, Math.PI); g.fill();
  const mik = (x, yy, k, t) => { g.save(); g.translate(x, yy); g.scale(k * t, k); g.fillStyle = '#3a3d42'; g.fillRect(-34, 40, 74, 10); g.fillRect(16, -14, 12, 56); g.fillRect(-26, 16, 46, 7); g.save(); g.rotate(-0.5); g.fillRect(-14, -52, 18, 58); g.fillRect(-10, -66, 10, 16); g.restore(); g.restore(); }; mik(104, 232, 1, 1); mik(588, 196, 1.15, -1);
  g.fillStyle = '#b13a34'; for (let i = 0; i < 6; i++) { g.fillRect(106 + i * 23, 282, 14, 8); g.fillRect(110 + i * 23, 290, 6, 22); }
  const tup = (x0, n, L) => { for (let i = 0; i < n; i++) { const x = x0 + i * 20; g.fillStyle = '#d9dad4'; g.fillRect(x, 322, 13, 62); g.fillStyle = L[i % L.length]; g.fillRect(x, 340, 13, 44); } }; tup(8, 12, ['#7e2730', '#343a52', '#5b2230']); tup(420, 7, ['#c9c08a', '#8fa27e']);
  const balon = (x, yy, r, renk) => { g.fillStyle = '#d5d8d4'; g.fillRect(x - 6, yy - r - 26, 12, 32); g.fillStyle = renk; g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); }; balon(276, 356, 25, '#bb4a3c'); balon(612, 340, 24, '#7fa3a8'); balon(568, 352, 20, '#8bb0c2');
}
export const temmuzilkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_temmuzilk', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_temmuzilk', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const TEMMUZILK_OLCU = { TABAN, YURU: [[G(0, -8), W(18, -20), K(0, 7), K(0, 0.6)], [W(18, -20), T[0](0, 6), T[0](0, SD + 0.6)], [W(18, -20), W(27, 2), T[1](0, 6), T[1](0, SD + 0.6)], [W(27, 2), W(29, 38), W(0, 40)]] };
