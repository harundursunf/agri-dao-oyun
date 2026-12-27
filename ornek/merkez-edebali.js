// Şeyh Edebali İlkokulu (Ağrı Merkez, Abide Mahallesi, Hanibaba Bulvarı): krem ve bordo yatay kaplamalı üç katlı uzun yapı, turkuaz direkli üçgen sundurma, üç yana inen alçak basamaklar, taş duvarlı avlu (kodla çizim).
//   EDEBALI_YER | edebaliVeri(sehir): dunyaKur'dan önce | edebaliBos(x, z) | edebaliKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki 2020-03 fotoğrafı (agriseyhedebaliilkokulu.meb.k12.tr; foto-merkez/okul2/seyh-edebali-ilk-1): cephe ölçüleri kamera açısı çözülerek (hata 1,2 piksel, göz yüksekliği kendiliğinden 1,62 m).
//   2026-11 fotoğrafları (aynı site, dört tane; biri ayrıca çözüldü, hata 1,3 piksel, sundurma ve kuşaklar aynı ölçüde çıktı): sundurmanın turkuaz direkleri, açık mavi alınlığı, tabelanın 2. ve 3. kat arasındaki yeni yeri. Yer, çatı, çit, bitişik ek ve ağaçlar uydudan (±1 m).
//   Yerin kanıtı: 35 × 19 m'lik kahverengi çatı, güneye bakan uzun cephe, bulvar boyundaki çit, batıda sokağın karşısındaki dükkânlı apartman, doğudaki beyaz gölgelik ve park etmiş arabalar fotoğraflarla uyduda aynı yerde.
// TAHMİN: arka ve doğu cephe, batı cephesinin arka üçte biri, kuzeybatıdaki turkuaz damlı ekin duvarları, araba kapısının yeri (fotoğrafların hiçbirinde görünmüyor; batıdaki sokağa konuldu). Tabeladaki yuvarlak amblem boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, ara, duvarlar, kirma, izgara, camKapi, parca, cokgen, tekPencere, serit, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { yuruAlan, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-391.2, 86.6], ACI = -2.4, W = cerceve(O, ACI), G = cerceve(W(-17.35, -8.5), 79), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: O ön cephenin batı köşesi, u doğuya, v güneye (avluya); G: araba kapısı, +v sokağa
const KREM = '#dacab4', KREM_K = '#a89a86', BORDO = '#825a51', BORDO_K = '#5b3b36', SUB = '#bda692', BEYAZ = '#e9e6dc', TURKUAZ = '#3b93ab', MAVI = '#7db9df', BETON = ['#9d9792', '#948e89'];
const EN = 34.2, BOY = 17.6, D = 0.18, YAPI = [0, -BOY, EN, 0], EK = [-8.5, -19.3, -0.05, -12.9]; // D: kaplamanın pencere duvarından öne çıkması
const KH = 3.108, PA = 1.26, PH = 1.447, PW = 1.45, PP = 1.887, H0 = 1.22, H1 = 9.17, LAM = 0.1136, T = 0.45; // kat, pencere altı, pencere boyu, eni, aralığı; kaplamanın altı, üstü, bir sırası; sahanlık kotu
const SAH = [5.6, 12.1, 4], BAS = 0.3; // sahanlığın u aralığı ve önü; basamak eni
const TABAN = { yapi: dunya(W, YAPI), ek: dunya(W, EK), teras: dunya(W, [SAH[0] - 0.9, 0, SAH[1] + 0.9, SAH[2] + 0.9]) };
const KAMPUS = [[-14.2, 13.5], [37.9, 14.3], [37.8, -20.8], [0.2, -21], [0.2, -29], [-20.2, -29], [-18, -13], [-16.2, -0.5], [-15, 8]].map((q) => W(...q));
const AVLU = [[-14.2, 13.4], [37.8, 14.2], [37.7, -20.7], [-0.4, -20.9], [-0.4, -12.9], [-17.9, -12.6], [-16.2, -0.5], [-15, 8]].map((q) => W(...q));
const YOL = [G(0, 3.9), G(0, 0), G(0, -3.4)], RAMPA = [-2.3, 2.3, -3.2, -5.7, -10.4];
const AGAC = [[-11.6, -16.4, 2, 9], [-16.2, -17, 2, 8.5], [-16.4, -21.5, 2, 9.5], [-11.5, -21.6, 2, 9], [-7, -23.2, 2, 8.5], [-2.6, -24.8, 2, 8], [-17.6, -26, 2, 8.5], [-12.4, -26.6, 2, 9.5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const EDEBALI_YER = [{ x: -381, z: 82, r: 40 }];
export const edebaliBos = (x, z) => x > -416 && x < -350 && z > 52 && z < 104 && icinde(x, z, KAMPUS);
export function edebaliVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezEdebali) return 0; const n = yerAc(sehir, 'edebali', TABAN); duvarAyikla(sehir, edebaliBos);
  duvarKes(sehir, (x, z) => edebaliBos(x, z) || (() => { const [gx, gz] = G(0, 0), dx = x - gx, dz = z - gz, v = dx * G.V[0] + dz * G.V[1]; return v > -1 && v < 7 && Math.abs(dx * G.U[0] + dz * G.U[1]) < 3.4; })()); // eski duvar kapı yolunun önünden de kalkar
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.6, 'servis', { kose: 1.5 }); sehir.merkezEdebali = true; return n;
}

let ON = null; // levhaların yeri: çizimden sonra levhaKur okur
const kot = (B) => B.Y(...O), sade = (B) => ({ ...B, mobil: true }); // bütün yapı kotları batı köşesinin zemininden
// yatay kaplama: [s0, s1] × [h0, h1] alanı; acik pencere boşlukları, bordo koyu alanlar ([s0, s1, h0, h1]); bilgisayarda her sıranın altında ince gölge çizgisi
function kapla(B, F, y, [s0, s1, h0, h1], acik, bordo) {
  const ic = (L, s, h) => L.some(([a, b, c, d]) => s > a && s < b && h > c && h < d), hepsi = [...acik, ...bordo];
  const sira = (h) => { const S = [s0, s1, ...hepsi.filter((r) => h > r[2] && h < r[3]).flatMap((r) => [r[0], r[1]])].filter((s) => s >= s0 && s <= s1).sort((a, b) => a - b), R = []; for (let i = 1; i < S.length; i++) { const m = (S[i - 1] + S[i]) / 2; if (S[i] - S[i - 1] < 0.004 || ic(acik, m, h)) continue; const r = ic(bordo, m, h), e = R.at(-1); if (e && e[2] === r && e[1] === S[i - 1]) e[1] = S[i]; else R.push([S[i - 1], S[i], r]); } return R; };
  const Y = [...new Set([h0, h1, ...hepsi.flatMap((r) => [r[2], r[3]])])].filter((h) => h >= h0 && h <= h1).sort((a, b) => a - b);
  for (let i = 1; i < Y.length; i++) if (Y[i] - Y[i - 1] > 0.003) for (const [a, b, r] of sira((Y[i] + Y[i - 1]) / 2)) parca(B, F, a, b, y(Y[i - 1]), y(Y[i]), r ? BORDO : KREM, 0);
  if (!B.mobil) for (let h = H0 - Math.floor((H0 - h0) / LAM) * LAM + LAM; h < h1 - 0.03; h += LAM) for (const [a, b, r] of sira(h)) parca(B, F, a, b, y(h - 0.013), y(h + 0.013), r ? BORDO_K : KREM_K, 0.01);
}
// pencere boşluğunun içe dönüşü, bilgisayarda çevresinde ince beyaz çıta
function bosluk(B, F, y, [a, b, c, d], alt = true) {
  const q = (s, h, o) => F.P(s, y(h), o), U = [F.d[0], 0, F.d[1]], E = [-F.d[0], 0, -F.d[1]], R = KREM;
  cokgen(B, [q(a, c, 0), q(a, c, -D), q(a, d, -D), q(a, d, 0)], R, U); cokgen(B, [q(b, c, 0), q(b, c, -D), q(b, d, -D), q(b, d, 0)], R, E); cokgen(B, [q(a, d, 0), q(b, d, 0), q(b, d, -D), q(a, d, -D)], '#a89f89', ALT); if (alt) cokgen(B, [q(a, c + 0.012, 0), q(b, c + 0.012, 0), q(b, c + 0.012, -D), q(a, c + 0.012, -D)], BEYAZ, UST, TIP.PVC);
  if (!B.mobil) { for (const [s, e] of [[a - 0.035, a], [b, b + 0.035]]) parca(B, F, s, e, y(c - 0.04), y(d + 0.035), BEYAZ, 0.018, TIP.PVC); parca(B, F, a, b, y(d), y(d + 0.035), BEYAZ, 0.018, TIP.PVC); parca(B, F, a - 0.05, b + 0.05, y(c - 0.045), y(c), BEYAZ, 0.03, TIP.PVC); }
}
// doğrama: üstte vasistas, solda dar kanat; bazı pencerelerde perde
function dograma(B, F, y, [a, b, c, d], k = 0) {
  const w = b - a, o = -D + 0.03, m = a + w * 0.36, t = c + (d - c) * 0.69; parca(B, F, a + 0.03, b - 0.03, y(t - 0.03), y(t + 0.03), '#f1efe9', o, TIP.PVC); parca(B, F, m - 0.03, m + 0.03, y(c + 0.03), y(d - 0.03), '#f1efe9', o, TIP.PVC);
  if (!B.mobil && k % 5 < 3 && w > 1.2) { const r = ['#bdb7b0', '#aaa4b4', '#c4b3ac', '#b8b4a2'][k % 4], sag = k % 3; parca(B, F, sag ? m + 0.03 + (b - m) * 0.45 : m + 0.03, sag ? b - 0.07 : m + (b - m) * 0.5, y(c + 0.06), y(d - 0.06), r, -D + 0.014); if (k % 2) parca(B, F, a + 0.07, m - 0.03, y(c + 0.06), y(d - 0.06), r, -D + 0.014); }
}
// zemin kat penceresinin makaslı beyaz parmaklığı
function makas(B, F, y, [a, b, c, d]) {
  const o = -0.03, r = '#dcd8cc', n = B.mobil ? 4 : 6, p = (b - a) / n, g = 0.012, bh = (d - c) / 3; for (let i = 0; i <= n; i++) { const s = a + 0.015 + ((b - a - 0.03) * i) / n; parca(B, F, s - g, s + g, y(c), y(d), r, o, TIP.PVC); } if (B.mobil) return;
  for (const h of [c + 0.03, d - 0.03]) parca(B, F, a, b, y(h - g), y(h + g), r, o, TIP.PVC); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const s = a + i * p, h = c + k * bh, [ha, hb] = (i + k) % 2 ? [h, h + bh] : [h + bh, h]; cokgen(B, [F.P(s, y(ha - 0.015), o), F.P(s + p, y(hb - 0.015), o), F.P(s + p, y(hb + 0.015), o), F.P(s, y(ha + 0.015), o)], r, F.n, TIP.PVC); }
}
function yapi(B) {
  const z0 = kot(B), y = (h) => z0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const DIS = yuzler(TABAN.yapi), IC = duvarlar(B, dunya(W, [D, D - BOY, EN - D, -D]), y(0), H1 + 0.05, KREM, { borusuz: true }), ALTI = yuzler(dunya(W, [0.03, 0.03 - BOY, EN - 0.03, -0.03])); DIS.forEach((F) => B.engel.push([...F.a, ...F.b, 0.12]));
  const kat = (a, b, K = [0, 1, 2]) => K.map((k) => [a, b, PA + k * KH, PA + k * KH + PH]), dz = { kat: 3, kh: KH, P: PP, w: PW, h: PH, alt: PA, stil: 3, sove: KREM };
  const tek = (F, [a, b, c, d]) => tekPencere(B, F, (a + b) / 2 - D, y(c), b - a, d - c, { stil: 3, o: 0.008, sadeCam: true, sove: KREM });
  const [K1, K2] = [[3.15, 3.78], [6.27, 6.88]], kusak = (L) => [[0, L, ...K1], [0, L, ...K2]];
  // güney (ön) yüz: iki bordo blok, aralarında tek pencere kolonu; ana bölümde on dört kolon
  const sol = (i) => 7.9 + PP * i, KOL = kat(3.325, 4.775), ONA = Array.from({ length: 14 }, (_, i) => kat(sol(i), sol(i) + PW, i < 2 ? [1, 2] : [0, 1, 2])).flat(), KAPI = [8.05, 9.98, T, 2.42];
  const blok = (a, b) => [[a, b, H0, 3.16], [a, b, 3.75, 6.25], [a, b, 6.85, 9]], GIRIS = [7.92, 11.6];
  kapla(B, DIS[0], y, [0, EN, H0, H1], [...KOL, ...ONA, [KAPI[0], KAPI[1], H0 - 0.1, KAPI[3]]], [...blok(0, 3.27), ...blok(4.85, 7.92), [7.92, EN, ...K1], [7.92, EN, ...K2], [...GIRIS, H0, 3.2]]); kapla(B, DIS[0], y, [...GIRIS, T - 0.1, H0], [[KAPI[0], KAPI[1], 0, H0 + 0.1]], [[...GIRIS, 0, 2]]);
  izgara(B, IC[0], { ...dz, n: 14, pay: sol(0) + PW / 2 - PP / 2 - D, atla: (s, k) => !k && s < 11 }); KOL.forEach((r) => tek(IC[0], r)); [...KOL, ...ONA].forEach((r, i) => { bosluk(B, DIS[0], y, r); if (r[2] > 2) dograma(B, DIS[0], y, r, (i * 7 + 3) % 11); else { dograma(B, DIS[0], y, r, 4); makas(B, DIS[0], y, r); } });
  bosluk(B, DIS[0], y, KAPI, false); camKapi(B, IC[0], KAPI[0] - D, KAPI[1] - D, y(T), y(KAPI[3]), { cerceve: '#8f5656', kanat: 0.65, o: 0.01 });
  // batı yüz: köşeye yakın üçlü grup, iki küçük pencere, boydan boya bordo şerit; gerisi TAHMİN
  const t = (a, b, ...h) => [BOY - b, BOY - a, ...h], UC = [2.06, 3.69, 5.31].flatMap((a) => kat(BOY - a - 1.3, BOY - a)), KUCUK = [t(7.5, 8.9, 3.47, 4.33), t(7.5, 8.9, 6.98, 7.79)], SERIT = [t(9.9, 11.1, 7.28, 8.77), t(9.9, 11.1, 2.12, 2.76)], ARD = kat(BOY - 14.65, BOY - 13.2);
  kapla(B, DIS[3], y, [0, BOY, H0, H1], [...UC, ...KUCUK, ...SERIT, ...ARD], [...kusak(BOY), t(9.85, 11.15, H0, H1)]); [...UC, ...KUCUK, ...SERIT, ...ARD].forEach((r, i) => { tek(IC[3], r); bosluk(B, DIS[3], y, r); const g = r[2] < 2; if (r[3] - r[2] > 1) dograma(B, DIS[3], y, r, g ? 4 : i * 3 + 1); if (g) makas(B, DIS[3], y, r); });
  parca(B, DIS[3], ...t(9.85, 11.15), y(5.72), y(5.78), BEYAZ, 0.02, TIP.PVC);
  // doğu ve arka yüz (TAHMİN): aynı pencere ve kuşak düzeni
  for (const [i, n, var_] of [[1, 8, [0, 1, 2, 6]], [2, 17, [0, 1, 2, 4, 5, 6, 8, 10, 11, 12, 14, 15, 16]]]) { const L = DIS[i].L, pay = (L - n * PP) / 2, R = var_.flatMap((e) => kat(pay + e * PP + (PP - PW) / 2, pay + e * PP + (PP + PW) / 2)); kapla(B, DIS[i], y, [0, L, H0, H1], R, kusak(L)); izgara(B, IC[i], { ...dz, n, pay: pay - D, atla: (s) => !var_.includes(Math.floor((s - pay + D) / PP)) }); R.forEach((r, k) => { bosluk(B, DIS[i], y, r); if (!B.mobil) dograma(B, DIS[i], y, r, k * 3); }); }
  // sıvalı alt duvar, köşe ve ek yeri çıtaları
  ALTI.forEach((F, i) => { for (const [a, b] of i ? [[0, F.L]] : [[0, GIRIS[0]], [GIRIS[1], F.L]]) parca(B, F, a, b, y(-1), y(H0 + 0.03), SUB, 0); }); parca(B, ALTI[0], ...GIRIS, y(-1), y(T - 0.05), SUB, 0);
  const cita = (F, L) => L.forEach((s) => parca(B, F, s - 0.028, s + 0.028, y(H0), y(H1), BEYAZ, 0.024, TIP.PVC)); DIS.forEach((F) => cita(F, [0.028, F.L - 0.028])); cita(DIS[0], [3.27, 4.85, 15.4, 19.14, 22.9, 26.6, 30.4]); cita(DIS[3], [3.43, 6.68, 9.84, 11.16].map((a) => BOY - a)); if (!B.mobil) cita(DIS[2], [7.6, 13.3, 19, 24.7, 30.3]); for (const s of GIRIS) parca(B, DIS[0], s - 0.028, s + 0.028, y(T), y(H1), BEYAZ, 0.024, TIP.PVC);
  // çatı: krem saçak, koyu ince kenar, kahverengi kırma dam, baca
  kirma(sade(B), W, YAPI, y(H1 + 0.24), 0.55, 2.4, '#6d4a3d', '#2f2a2a', '#c8bfab'); yuzler(dunya(W, [-0.55, -BOY - 0.55, EN + 0.55, 0.55])).forEach((F) => parca(B, F, 0, F.L, y(H1), y(H1 + 0.13), '#c8bfab', 0.012)); B.kutu(...W(18, -10), 0.45, 0.45, y(10.8), y(12.5), '#87695c', { U: W.U, ustRenk: '#4a403c' });
  // sahanlık: üç yana inen basamaklar; sağda zemin yükseldiği için basamaklar toprağa karışır
  const kutuS = (e, h) => { const a = SAH[0] - e, b = SAH[1] + e, c = SAH[2] + e; cokgen(B, [q(a, -0.05, h), q(b, -0.05, h), q(b, c, h), q(a, c, h)], BETON[Math.round(e / BAS) % 2], UST, TIP.SIVA); for (const [p, r, n] of [[[a, c], [b, c], W.V], [[a, 0], [a, c], W.U.map((v) => -v)], [[b, 0], [b, c], W.U]]) cokgen(B, [q(...p, h - 0.19), q(...r, h - 0.19), q(...r, h), q(...p, h)], '#9a948e', [n[0], 0, n[1]]); };
  for (let i = 0; i < 3; i++) kutuS(i * BAS, T - i * 0.15); yuruAlan(B, W, [SAH[0] - 0.6, -0.02, SAH[1] + 0.6, SAH[2] + 0.6], (u, v) => { const e = Math.max(0, SAH[0] - u, u - SAH[1], v - SAH[2]), h = y(T - 0.15 * Math.ceil(e / BAS - 1e-6)), g = B.Y(...W(u, v)); return h > g ? h : null; });
  // sundurma: turkuaz direkler, mahyası cepheye dik koyu dam, açık mavi alınlık
  { const a = 7.62, b = 11.4, m = 9.51, V = 3.16, E = 2.98, Z = 3.65, e = 0.12; for (const u of [7.72, 11.28]) { for (const v of [0.12, 1.55, 3.02]) { const p = W(u, v); B.kutu(...p, 0.045, 0.045, y(T - 0.02), y(E - e), TURKUAZ, { U: W.U, ust: false }); if (v > 1) B.engel.push([...p, p[0] + 0.01, p[1], 0.1]); } B.kutu(...W(u, 1.57), 0.04, 1.5, y(E - e - 0.09), y(E - e), '#a98a85', { U: W.U, alt: true }); } B.kutu(...W(m, 3.02), 1.8, 0.04, y(E - e - 0.09), y(E - e), TURKUAZ, { U: W.U, alt: true });
    for (const [u, s] of [[a, -1], [b, 1]]) { cokgen(B, [q(u, 0, E), q(u, V, E), q(m, V, Z), q(m, 0, Z)], '#694541', UST, TIP.SAC); cokgen(B, [q(u, 0, E - e), q(u, V, E - e), q(u, V, E), q(u, 0, E)], '#593a37', [W.U[0] * s, 0, W.U[1] * s], TIP.PVC); if (!B.mobil) { cokgen(B, [q(u, V + 0.012, E - 0.045), q(m, V + 0.012, Z - 0.045), q(m, V + 0.012, Z), q(u, V + 0.012, E)], '#4a3331', [W.V[0], 0, W.V[1]], TIP.PVC); } }
    cokgen(B, [q(a, 0, E - e), q(b, 0, E - e), q(b, V, E - e), q(a, V, E - e)], '#2f2a2b', ALT); const on = yuz(W(a, V), W(b, V)); cokgen(B, [q(a, V, E - e), q(b, V, E - e), q(b, V, E), q(m, V, Z), q(a, V, E)], MAVI, on.n, TIP.PVC); ON = { F: DIS[0], on, y0: z0 }; B.lamba.push(q(m, 1.6, E - e - 0.05)); }
  parca(B, DIS[0], 7.5, 7.8, y(2.1), y(2.42), '#8d7440', 0.03, TIP.METAL); B.kutu(...W(17.4, 0.28), 0.2, 0.17, y(0.62), y(1.12), '#2f5f9a', { U: W.U, alt: true }); // sarı küçük levha, mavi çöp kutusu
  for (const [u, v] of [[-0.18, -0.35], [0.4, 0.16]]) { B.kutu(...W(u, v), 0.06, 0.06, y(3.3), y(3.42), '#dfe0dc', { U: W.U, alt: true }); } // köşedeki iki kamera
  { const p = W(6.57, 2.93); bayrak({ ...B, boru: (a, b, r, c, e) => B.boru(a, b, 0.05, '#e6e6e2', { ...e, r2: 0.035 }), kutu: () => {} }, p, 9.1, 0.8, ((ACI + 12) * Math.PI) / 180); B.kutu(...p, 0.13, 0.13, y(T - 0.05), y(T + 0.28), '#deddd6', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.16]); }
  // kuzeybatıdaki tek katlı ek (TAHMİN: duvarları)
  { const y1 = B.Y(...W(-4, -12.9)) + 0.1, L = duvarlar(B, TABAN.ek, y1, 2.85, '#b8b0a2', { borusuz: true }); kirma(sade(B), W, EK, y1 + 3.05, 0.2, 0.55, '#74a9b0', '#5d7f84', '#b5ada0'); L.forEach((F) => parca(B, F, 0, F.L, y1 - 0.8, y1 + 0.56, '#a89f92', 0.012)); tekPencere(B, L[0], 2.2, y1 + 1, 1.4, 1.4, { stil: 3, sove: '#b8b0a2' }); parca(B, L[0], 5.4, 6.4, y1, y1 + 2.1, '#6b6f70', 0.04, TIP.METAL); }
}

function avlu(B) {
  // çit: taş kaplı alçak duvar üstünde ince siyah parmaklık
  const DH = 1, K = KAMPUS, C = { h: 1.9, dh: DH, kal: 0.34, duvar: '#8f8579', ust: '#aaa195', demir: '#232528', adim: 2.8 };
  const parcalar = [[K[8], K[0], K[1], K[2], K[3], K[4], K[5], K[6], G(-2.95, 0)], [G(2.95, 0), K[7], K[8]]]; for (const P of parcalar) { tel(B, P, C);
    if (!B.mobil) for (let i = 1; i < P.length; i++) for (const F of [yuz(P[i - 1], P[i]), yuz(P[i], P[i - 1])]) { const n = Math.max(1, Math.round(F.L / 6)); for (let k = 0; k < n; k++) { const s = [(F.L * k) / n, (F.L * (k + 1)) / n], N = [[0, -0.3], [1, -0.3], [1, DH], [0, DH]].map(([e, h]) => { const p = F.P(s[e], 0); return { p: F.P(s[e], B.Y(p[0], p[2]) + h, 0.182), s: s[e], h: h + 0.8 }; }); B.C.cok(N.map((v) => v.p), ['#b09c88', '#a8998c', '#b3a28c'][(i + k) % 3], F.n, { kod: (j) => [0, N[j].s, TIP.TAS, 0, N[j].h] }); } } }
  for (const s of [-1, 1]) { const p = G(s * 2.95, 0), t = B.Y(...p); B.kutu(...p, 0.22, 0.22, t - 0.4, t + 2.1, '#8f8579', { U: G.U, ustRenk: '#aaa195' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.26]); kanat(B, G(s * 2.75, -0.32), G(s * 5.35, -0.42), { demir: '#232528', h: 1.85 }); } rampa(B, G, RAMPA, 0.4, '#8b8880');
  // yapının dibindeki dar kaldırım; avludaki beyaz çizgiler
  serit(B, [W(SAH[1] + 0.95, 0.8), W(EN + 0.9, 0.8)], 1.6, '#9b8b83', 0.05); serit(B, [W(-0.8, 1.2), W(-0.8, -12.8)], 1.5, '#9b8b83', 0.05); serit(B, [W(-0.1, 0.75), W(SAH[0] - 0.95, 0.75)], 1.5, '#9b8b83', 0.05);
  if (!B.mobil) { serit(B, [W(1.6, 5.75), W(24, 5.35)], 0.1, '#dcdcd6', 0.05); for (let i = 0; i < 24; i++) { const u = 3.35 + i * 0.87, v = 5.98 - (u - 3.35) * 0.018; serit(B, [W(u, v), W(u - 0.05, v + 0.66)], 0.08, '#dcdcd6', 0.05); } }
}

const levhalar = ({ F, on, y0 }) => [
  { F, s: [7.82, 11.52], y: [y0 + 6.7, y0 + 7.44], o: 0.1, px: [1024, 205], ciz: (g, w, h) => { dolgu(g, '#6fb3dd', 0, 0, w, h); g.fillStyle = '#dbe5ec'; g.beginPath(); g.roundRect(24, 22, w - 74, h - 48, 78); g.fill(); g.fillStyle = '#e6c8c6'; g.beginPath(); g.arc(98, h / 2 - 2, 46, 0, 7); g.fill(); yazi(g, 'AĞRI MERKEZ', 168, 62, 36, '#8a5a62', { hiza: 'left', kalin: 700 }); yazi(g, 'ŞEYH EDEBALİ İLKOKULU', 168, 116, 74, '#3d4654', { en: 740, hiza: 'left' }); } },
  { F: on, s: [0.49, 3.29], y: [y0 + 2.9, y0 + 3.13], o: 0.014, px: [1024, 84], ciz: (g, w, h) => { dolgu(g, MAVI, 0, 0, w, h); yazi(g, 'ŞEYH EDEBALİ İLKOKULU', w / 2, h / 2 + 4, 76, '#34495e', { en: 960 }); } },
  { F: on, s: [1.73, 2.05], y: [y0 + 3.17, y0 + 3.45], o: 0.014, px: [112, 98], ciz: (g, w, h) => { dolgu(g, MAVI, 0, 0, w, h); g.fillStyle = '#d5e2ea'; g.beginPath(); g.arc(w / 2, h / 2, 42, 0, 7); g.fill(); } },
];
export const edebaliKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_edebali', [['yapi', W(17, -8), yapi], ['avlu', W(10, 6), avlu]], zemin, mobil); return levhaKur(R, 'merkez_edebali', O, zemin, levhalar(ON), { mobil, boy: 512 }); };
export const EDEBALI_OLCU = { TABAN, YURU: [[G(0, -6), W(-5, -3), W(-3, 7), W(9.2, 7.4), W(9.2, 5), W(9.2, 3.6), W(9.2, 0.5)], [W(-3, 7), W(3.6, 3), W(6.2, 2), W(7, 1)], [W(9.2, 7.4), W(16, 4), W(12.4, 2.2), W(10.5, 2.2)]] };
