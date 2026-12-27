// Fatih Sultan Mehmet İlkokulu ve Ortaokulu (Ağrı Merkez, Fatih Mahallesi, Kağızman yolu): üç katlı, E biçimli turuncu ve krem okul; iki girintide yuvarlak pencereler, altı açık giriş, avluyu ikiye bölen taş duvar, çatıdan çıkan merdiven kulesi (kodla çizim).
//   FSM_YER | fsmVeri(sehir): dunyaKur'dan önce | fsmBos(x, z) | fsmKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki iki cephe fotoğrafı (agrifsmortaokulu.meb.k12.tr, siteye 07.01.2016 ve 10.11.2017'de konmuş; web.archive.org kopyası); yer, plan, çatı, avlu, duvar ve ağaçlar uydudan (Bing).
//   Avluya bakan doğu yüzünün ölçüleri fotoğrafın çözülmesinden (sapma 1,4 piksel); aynı çözüm uydudaki taş duvarı ve GD kanadını tutturuyor.
// TAHMİN: batı (yol), kuzey ve güney yüzlerin pencereleri ile renkleri, sağ bölümün kuzey ucu, taş duvarın kuzeyindeki basamaklar, kuzey ve batı bahçe sınırının biçimi, bahçe girişi (yeri uydudaki araba izinden).
//   Kaidenin üstü boş bırakıldı; tabeladaki amblemlerin yeri boş daire, küçük mavi levhanın yazısı okunmuyor.
import { bolumKur, cerceve, dunya, icinde, yuz, dort, kirma, camKapi, parca, cokgen, tekPencere, bayrak, uz, ara, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { yuruAlan, tel, rampa, merdiven, prizma, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [511, -1600], W = cerceve(O, -87.5), UST = [0, 1, 0], ALT = [0, -1, 0]; // u kuzeye, v doğuya (avluya); ön yüz v = VO
const TUR = '#9d6636', KOYU = '#98522a', KREM = '#c9b39b', SUTUN = '#ad773f', IC = '#a56c38', TAS = '#554c46', MOLOZ = '#8d8479', BEYAZ = '#e8eae9', PERVAZ = '#cbbba8', SACAK = '#eccfbb', ALIN = '#742a31', DAM = '#cbc4c0', KULE = '#9a6d5e', DOSEME = '#a59d91';
const VO = 3.2, VA = -1.1, VG = 1.1, GN = -14.75, KH = 3.524, H = 10.9, ALTI = 3.44, T = 0.58; // VA revağın arka duvarı, VG girintilerin arkası, ALTI orta bölümün altı, T teras kotu
const [G0, G1, G2, G3] = [-7.32, -4.44, 9.87, 12.79]; // girintiler: G0–G1 ve G2–G3
const PL = [[-26.4, 17.5], [-17.9, 17.5], [-17.9, 19.7], [-10.9, 19.7], [-10.9, 12.4], [GN, 12.4], [GN, VO], [G0, VO], [G0, VG], [G1, VG], [G1, VA], [G2, VA], [G2, VG], [G3, VG], [G3, VO], [34.5, VO], [34.5, -9.2],
  [30.2, -9.2], [30.2, -24.7], [33.2, -24.7], [33.2, -32.3], [26.1, -32.3], [26.1, -30], [19.3, -30], [19.3, -9.2], [8.7, -9.2], [8.7, -24.7], [11.6, -24.7], [11.6, -32.3], [4.4, -32.3], [4.4, -30], [-2.5, -30], [-2.5, -9.2],
  [GN, -9.2], [GN, -24.7], [-12.1, -24.7], [-12.1, -32.3], [-19.9, -32.3], [-19.9, -30], [-26.4, -30]];
const DUVAR = (v) => 2.7 + 0.098 * (v - 2); // avluyu bölen taş duvarın u'su
const TABAN = { ana: PL.map((q) => W(...q)), terasrevak: dunya(W, [-7.9, VA, 13.2, 6.4]) };
const KAMPUS = [[474.6, -1648.4], [484, -1648.5], [512, -1647.2], [551.5, -1643.9], [551.3, -1620.4], [552.3, -1604], [552.9, -1594.2], [552.6, -1590], [551, -1578], [522, -1561.8], [505, -1549.9], [489.8, -1543.8], [476.5, -1539.8], [470.2, -1538.4], [471.2, -1567]];
const AVLU = [[[488, -1645], [512, -1643.6], [551.2, -1640.6], [551.1, -1620.4], [552, -1605.4], [512, -1603.4], [512, -1635.4], [488, -1637.6]], [[512, -1603.4], [552, -1605.4], [552.7, -1594], [552.4, -1592.4], [541, -1588], [533, -1583.5], [532.4, -1573], [528, -1573], [528, -1582], [512, -1582]]];
const YOL = [[465.6, -1655.2], [472.6, -1654.8], [477.4, -1652.6], [480.5, -1648.6], [485, -1644.2], [492, -1642], [511.5, -1640.6]], SON = cerceve(YOL.at(-1), 86); // SON: +v geldiği yöne
const AGAC = [[516, -1645, 2, 6.6], [521, -1645.2, 1, 7.4], [526, -1644.8, 2, 7], [531, -1644.6, 1, 7.6], [535.4, -1644.2, 2, 6.4], [541.6, -1643.4, 2, 6.8], [546, -1643, 1, 7.4], [549.6, -1642.4, 2, 6.2],
  [473.6, -1557, 2, 5.8], [476, -1550.6, 1, 6.6], [482, -1548.4, 2, 6.4], [488, -1549, 1, 6.8], [494, -1550.6, 2, 6.2], [499, -1553, 1, 7], [505, -1555.6, 2, 6.6], [510.5, -1557.6, 1, 6.8], [515.6, -1561.6, 2, 6.2], [505, -1565.4, 2, 5.4], [526, -1566.4, 2, 5], [534.6, -1572, 1, 5.8], [541, -1576, 2, 6.4], [545.4, -1579, 1, 6.6], [549.4, -1581, 2, 6]]; // uydudaki taçların yeri
export const FSM_YER = [{ x: 511, z: -1596, r: 75 }];
export const fsmBos = (x, z) => x > 470 && x < 553 && z > -1649 && z < -1538 && icinde(x, z, KAMPUS);
export function fsmVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezFsm) return 0; const n = yerAc(sehir, 'fsm', TABAN); duvarAyikla(sehir, fsmBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...AVLU.map((p) => ({ p: yuvarla(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => [...a]));
  yolEkle(sehir, YOL, 4.2, 'servis', { kose: 3 }); sehir.merkezFsm = true; return n;
}

let YUZ = null; // tabelaların yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const sifir = B.Y(...W(0.5, 7)) + 0.256, y = (h) => sifir + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, U3 = [W.U[0], 0, W.U[1]], V3 = [W.V[0], 0, W.V[1]], ters = (n) => n.map((k) => -k), yz = (u0, v0, u1, v1) => yuz(W(u0, v0), W(u1, v1));
  const kutu = (u0, v0, u1, v1, a, b, r, o) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, y(a), y(b), r, { U: W.U, ...o }), DER = 0.17;
  // duvar yüzü: P pencereleri [s orta, h alt, en, boy]. Bilgisayarda pencereler gerçekten içeride: duvar parçalara bölünür, yanaklar turuncu; telefonda düz duvar ve cam
  const yuzey = (F, a, b, renk, P = []) => {
    const d = (s0, s1, h0, h1) => h1 - h0 > 0.01 && s1 - s0 > 0.01 && cokgen(B, dort(F, s0, s1, y(h0), y(h1)), renk, F.n, TIP.SIVA, { kod: (i) => [0, [s0, s1, s1, s0][i], TIP.SIVA, 0, [h0, h0, h1, h1][i] + 3] }), cam = (s, h, w, t, o) => tekPencere(B, F, s, y(h), w, t, { stil: 1, cerceve: BEYAZ, sadeCam: true, o });
    if (B.mobil || !P.length) { d(0, F.L, a, b); for (const p of P) cam(...p, 0.02); return; }
    const E = [F.d[0], 0, F.d[1]], K = new Map(); for (const p of P) { const k = p[0].toFixed(2); K.set(k, [...(K.get(k) ?? []), p]); } let x = 0;
    for (const L of [...K.values()].sort((i, j) => i[0][0] - j[0][0])) { const s0 = L[0][0] - L[0][2] / 2, s1 = s0 + L[0][2]; d(x, s0, a, b); let t = a; x = s1;
      for (const [s, h, w, c] of L.sort((i, j) => i[1] - j[1])) { d(s0 - 0.005, s1 + 0.005, t, h); t = h + c; cam(s, h, w, c, -DER); const k = (A, n, r) => cokgen(B, A, r, n), g = (S, Y, D) => F.P(S, y(Y), D);
        k([g(s0, h, -DER), g(s0, h, 0), g(s0, t, 0), g(s0, t, -DER)], E, IC); k([g(s1, h, 0), g(s1, h, -DER), g(s1, t, -DER), g(s1, t, 0)], ters(E), IC); k([g(s0, t, -DER), g(s1, t, -DER), g(s1, t, 0), g(s0, t, 0)], ALT, IC); k([g(s0, h, -DER), g(s1, h, -DER), g(s1, h, 0.02), g(s0, h, 0.02)], UST, '#b9ab97');
        if (c > 1.5) for (const e of [0.27, 0.73]) parca(B, F, s0 + 0.02, s1 - 0.02, y(h + c * e - 0.028), y(h + c * e + 0.028), BEYAZ, 0.03 - DER); } d(s0 - 0.005, s1 + 0.005, t, b); }
    d(x, F.L, a, b);
  };
  const PEN = [1.386, 0.76, 2.02], sutun = (L, kat = [0, 1, 2]) => L.flatMap((s) => kat.map((k) => [s, PEN[0] + k * KH, PEN[1], PEN[2]])), kucuk = (s, kat = [0, 1, 2]) => kat.map((k) => [s, 2.38 + k * KH, 0.6, 0.8]), dizi = (F, n, P = 2.32) => Array.from({ length: n }, (_, i) => F.L / 2 + (i - (n - 1) / 2) * P);
  // dış yüzler PL sırasıyla: [renk, pencere sayısı ya da yerleri]
  const yer = (u0, L) => L.map((u) => u - u0), ON = { 2: [TUR, sutun(yer(-17.9, [-15.07, -12.74]))], 6: [TUR, [...sutun(yer(GN, [-11.665, -9.285])), ...kucuk(-13.05 - GN)]], 14: [KREM, [...sutun(yer(G3, [16.05, 17.15, 18.37, 19.47, 20.68, 28.9, 31.6])), ...kucuk(25.8 - G3)]] };
  const YAN = { 0: [KREM, 3], 5: [TUR, 3], 15: [KREM, 4], 17: [KREM, 6], 19: [KREM, 2], 20: [TUR, 3], 22: [KREM, 2], 23: [KREM, 8], 24: [TUR, 4], 25: [KREM, 6], 27: [KREM, 2], 28: [TUR, 3], 30: [KREM, 2], 31: [KREM, 8], 32: [TUR, 4], 33: [KREM, 6], 35: [KREM, 2], 36: [TUR, 3], 38: [KREM, 2], 39: [KREM, 19] }, koyu = new Set([7, 8, 9, 10, 11, 12, 13]);
  PL.forEach((a, i) => { const F = yz(...a, ...PL[(i + 1) % PL.length]), [renk, P] = ON[i] ?? (YAN[i] ? [YAN[i][0], sutun(dizi(F, YAN[i][1]))] : [koyu.has(i) ? KOYU : KREM, []]); yuzey(F, 0.4, i === 10 ? ALTI : H, renk, P); B.engel.push([...F.a, ...F.b, 0.15]);
    const p = [0, 0.5, 1].map((t) => { const w = F.P(F.L * t, 0); return B.Y(w[0], w[2]); }); parca(B, F, -0.06, F.L + 0.06, Math.min(...p) - 0.6, Math.max(y(0.6), Math.max(...p) + 0.35), TAS, 0.06, TIP.TAS); if (i !== 10) parca(B, F, 0, F.L, y(10.64), y(H), PERVAZ, 0.1); });
  // orta bölüm: iki kat, altı açık; yedi kare sütun
  const orta = yz(G1, VO, G2, VO); yuzey(orta, ALTI, H, KREM, sutun(yer(G1, [-3.59, -1.265, 1.03, 3.35, 5.655, 7.94]), [1, 2])); parca(B, orta, 0, orta.L, y(10.64), y(H), PERVAZ, 0.1); yuzey(yz(G1, VG, G1, VO), ALTI, H, KOYU); yuzey(yz(G2, VO, G2, VG), ALTI, H, KOYU);
  cokgen(B, [q(G1, VA, ALTI), q(G2, VA, ALTI), q(G2, VO, ALTI), q(G1, VO, ALTI)], '#c4ab88', ALT); for (const [a, b] of [[-4.42, -4.05], [-2.12, -1.73], [0.21, 0.6], [2.47, 2.89], [4.71, 5.13], [7.05, 7.43], [9.42, 9.8]]) { kutu(a, VO - 0.4, b, VO - 0.01, T, ALTI, SUTUN, { ust: false }); const m = (a + b) / 2; B.engel.push([...W(m - 0.05, VO - 0.2), ...W(m + 0.05, VO - 0.2), 0.2]); }
  // girintiler: üstte beyaz tavan, ortada iki yuvarlak pencere
  const yuvarlak = (F, s, h, r, renk = '#8e8a85') => { const n = B.mobil ? 10 : 22, K = (R) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * Math.PI; return [s + R * Math.cos(a), h + R * Math.sin(a)]; }), P = K(r), D = K(r + 0.06); tekPencere(B, F, s, y(h - r), r * 2, r * 2, { stil: 1, cerceve: BEYAZ, o: 0.03, N: P.map(([a, b]) => [a, y(b)]) });
    if (B.mobil) return; P.forEach((p, i) => { const j = (i + 1) % n; cokgen(B, [p, D[i], D[j], P[j]].map(([a, b]) => F.P(a, y(b), 0.05)), renk, F.n, TIP.METAL); }); const w = r * 0.3, c = Math.sqrt(r * r - w * w) - 0.01; for (const t of [-1, 1]) parca(B, F, s + t * w - 0.035, s + t * w + 0.035, y(h - c), y(h + c), BEYAZ, 0.045); for (const t of [-0.62, 0.62]) parca(B, F, s - w, s + w, y(h + t * r - 0.03), y(h + t * r + 0.03), BEYAZ, 0.045); };
  for (const [a, b, m] of [[G0, G1, -5.97], [G2, G3, 11.06]]) { const F = yz(a, VG, b, VG); for (const h of [4.4, 7.89]) yuvarlak(F, m - a, h, 0.94); kutu(a, VG, b, VO, 10.46, H, SACAK, { alt: true }); }
  { const F = yz(G1, VA, G2, VA), k = { cerceve: BEYAZ, kanat: 0.72, o: 0.06 }; for (const [a, b] of [[-1.55, -0.12], [5.35, 6.8]]) { camKapi(B, F, a - G1, b - G1, y(T), y(2.62), k); camKapi(B, F, a - G1, b - G1, y(2.66), y(3.33), k); } for (const u of [-3.07, 1.36]) yuvarlak(F, u - G1, 1.92, 0.4); B.lamba.push(q(-1, 1, 3.2), q(6, 1, 3.2)); }
  for (const s of [-4.2, 8.68]) kutu(s - 0.17, VO, s + 0.17, VO + 0.16, 3.7, 3.96, '#2b2c2e', { alt: true }); parca(B, orta, 7.26 - G1, 7.7 - G1, y(4.12), y(4.62), '#3f8f96', 0.05, TIP.PVC);
  YUZ = { orta, y };

  // ---- çatı: düşük eğimli, birbirine giren kırma damlar; ince koyu kırmızı alın, geniş açık renk saçak altı ----
  const D = { ...B, mobil: true }, EG = 0.18, Z = H + 0.24; [[-26.4, -9.2, 34.5, VO], [19.3, -30, 30.2, 1.9], [-2.5, -30, 8.7, 2.1], [-26.4, -30, GN, 17.5], [26.1, -32.3, 33.2, -24.7], [4.4, -32.3, 11.6, -24.7], [-19.9, -32.3, -12.1, -24.7], [-17.9, 12.4, -10.9, 19.7]].forEach((r, i) => kirma(D, W, r, y(Z + i * 0.004), 1.1, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 1.1) * EG, DAM, ALIN, SACAK));
  { // merdiven kulesi: güneyi çatıdan eğimle yükselir, kuzeyi düz
    const [v0, v1] = [-8.8, -1.1], N = [[17.9, 11.3], [24.55, 11.3], [24.55, 13.95], [21.6, 13.95], [17.9, 12.16]]; for (const [v, n] of [[v1, V3], [v0, ters(V3)]]) cokgen(B, N.map(([u, h]) => q(u, v, h)), KULE, n); cokgen(B, [q(24.55, v1, 11.3), q(24.55, v0, 11.3), q(24.55, v0, 13.95), q(24.55, v1, 13.95)], KULE, U3); cokgen(B, [q(17.9, v1, 11.3), q(17.9, v0, 11.3), q(17.9, v0, 12.16), q(17.9, v1, 12.16)], KULE, ters(U3));
    const C = [[17.3, 11.88], [21.57, 13.95], [24.85, 13.95]], a = v0 - 0.3, b = v1 + 0.3; for (let i = 0; i < 2; i++) { const [p, r] = [C[i], C[i + 1]]; cokgen(B, [q(p[0], a, p[1] + 0.3), q(r[0], a, r[1] + 0.3), q(r[0], b, r[1] + 0.3), q(p[0], b, p[1] + 0.3)], DAM, UST, TIP.SAC); cokgen(B, [q(p[0], a, p[1]), q(r[0], a, r[1]), q(r[0], b, r[1]), q(p[0], b, p[1])], PERVAZ, ALT, TIP.PVC); for (const [v, n] of [[b, V3], [a, ters(V3)]]) cokgen(B, [q(p[0], v, p[1]), q(r[0], v, r[1]), q(r[0], v, r[1] + 0.3), q(p[0], v, p[1] + 0.3)], ALIN, n, TIP.METAL); }
    for (const [[u, h], n] of [[C[0], ters(U3)], [C[2], U3]]) cokgen(B, [q(u, a, h), q(u, b, h), q(u, b, h + 0.3), q(u, a, h + 0.3)], ALIN, n, TIP.METAL); }
  kutu(-20, -16.5, -19, -15.5, 11.4, 13.6, '#a58a7e', { ustRenk: '#57524e' }); B.boru(q(2.9, -2.95, 12), q(2.9, -2.95, 15.5), 0.035, '#8b8f92', { m: 4 });

  // ---- giriş terası: taş duvarın iki yanında ayrı basamak; güneyde rampa ve kaideli taş set ----
  const alt = (u, v) => B.Y(...W(u, v)), taban = (u0, v0, u1, v1) => { kutu(u0, v0, u1, v1, -1.2, T, DOSEME); yuruAlan(B, W, [u0, v0, u1, v1], y(T)); }, tasYuz = (F, a = 0) => parca(B, F, a, F.L, y(-1.2), y(T - 0.07), TAS, 0.03, TIP.TAS), VT = 4.9;
  taban(G1, VA, -2.05, VO + 0.05); taban(-2.05, VA, G2, VT); taban(-7.9, VG, -4.3, 5.4); taban(G2, VG, 13.2, 5.3); tasYuz(yz(-7.9, 5.4, -4.3, 5.4)); tasYuz(yz(-7.9, VO, -7.9, 5.4)); tasYuz(yz(G2, 5.3, 13.2, 5.3)); tasYuz(yz(13.2, 5.3, 13.2, VO)); tasYuz(yz(G2, VT, G2, 5.3));
  B.engel.push([...W(-7.9, 5.3), ...W(-4.3, 5.3), 0.1], [...W(-7.8, VO), ...W(-7.8, 5.3), 0.1], [...W(G2, 5.2), ...W(13.2, 5.2), 0.1], [...W(13.1, VO), ...W(13.1, 5.2), 0.1]);
  const bas = { v0: VT, ust: y(T), bas: 0.3, h: 0.165, renk: ['#a08a76', '#988270'], alin: '#7d6857' }; merdiven(B, W, { ...bas, u0: -1.9, u1: DUVAR(5) - 0.14, alt: alt(0.5, 6.7) }); merdiven(B, W, { ...bas, u0: DUVAR(5) + 0.14, u1: G2, alt: alt(6.4, 6.7) });
  kutu(-6.5, 3.35, -5.42, 4.05, T, 1.14, '#6f6c6a', { ust: false }); kutu(-6.5, 3.35, -5.42, 4.05, 1.14, 1.42, '#8f8b87', { ust: false }); kutu(-6.5, 3.35, -5.42, 4.05, 1.42, 1.66, '#6f6c6a'); B.engel.push([...W(-6.3, 3.7), ...W(-5.6, 3.7), 0.36]);
  { const v0 = VO + 0.05, v1 = 7.1, yb = alt(-3.1, v1) + 0.02, yu = y(T), kot = (v) => yu + ((yb - yu) * (v - v0)) / (v1 - v0), A = (u, v) => { const w = W(u, v); return [w[0], kot(v), w[1]]; }; B.A.cok([A(-4.12, v0), A(-2.08, v0), A(-2.08, v1), A(-4.12, v1)], '#8c6b64', UST); yuruAlan(B, W, [-4.12, v0, -2.08, v1], (u, v) => kot(v)); // pembe rampa
    for (const [a, b] of [[-4.34, -4.12], [-2.08, -1.86]]) { prizma(B, W, [[v0 - 0.05, yb - 0.6], [6.5, yb - 0.6], [6.5, y(0.5)], [v0 - 0.05, y(1.3)]], a, b, TAS, { tip: TIP.TAS, ust: '#8d857b' }); const m = (a + b) / 2; B.engel.push([...W(m, v0), ...W(m, 6.4), 0.11]); } }
  { const a = [13.3, VO, 27, 4.6]; kutu(...a, -1, -0.05 + (alt(20, 5) - alt(0.5, 7)), DOSEME); yuruAlan(B, W, a, y(-0.05) + (alt(20, 5) - alt(0.5, 7))); } // uydudaki açık renk kaldırım
}

// iki yüzü taş, üstü beton duvar; ust(p): tepenin kotu
const PANEL = []; // resimli duvar yüzleri: çizimden sonra levhaKur okur
function tasDuvar(B, P, ust, { kal = 0.42, adim = 9, resim = false } = {}) {
  for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.round(uz(P[i - 1], P[i]) / adim)); for (let k = 0; k < n; k++) { const a = ara(P[i - 1], P[i], k / n), b = ara(P[i - 1], P[i], (k + 1) / n), t = ust(ara(a, b, 0.5)), d = Math.min(B.Y(...a), B.Y(...b)) - 0.4, F = yuz(a, b), G = yuz(b, a); for (const Q of [F, G]) if (resim) PANEL.push({ F: Q, s: [0, Q.L], y: [d, t - 0.09], o: kal / 2 }); else parca(B, Q, 0, Q.L, d, t - 0.09, MOLOZ, kal / 2, TIP.TAS);
    const m = ara(a, b, 0.5); B.kutu(...m, F.L / 2 + 0.03, kal / 2 + 0.05, t - 0.09, t, '#a19a90', { U: F.d, alt: !B.mobil }); for (const [p, s] of [[a, -1], [b, 1]]) B.kutu(...p, 0.015, kal / 2, d, t - 0.09, '#6d655c', { U: F.d, ust: false }); B.engel.push([...a, ...b, kal / 2]); } }
}
function avlu(B) {
  PANEL.length = 0; const y0 = B.Y(...W(0.5, 7)) + 0.256; // yapıyla aynı sıfır
  // avluyu ikiye bölen taş duvar: terasta yüksek, basamağın dibinden doğuya alçak
  tasDuvar(B, [W(DUVAR(VA + 0.1), VA + 0.1), W(DUVAR(7), 7)], () => y0 + 1.95, { kal: 0.28, resim: true }); tasDuvar(B, [W(DUVAR(6.7), 6.7), W(DUVAR(35.2), 35.2)], (p) => B.Y(...p) + 1.6, { adim: 5.1, resim: true });
  tasDuvar(B, [[484, -1648.6], [512, -1647.3], [551.6, -1644]], (p) => B.Y(...p) + 1.35, { kal: 0.36, adim: 14 }); // kuzey sınırı
  tel(B, [[476.6, -1648.5], [474.6, -1648.4], [471.2, -1567], [470, -1532.4]], { duvar: '#a39b90', ust: '#b9b2a8', dh: 0.45, h: 1.6, demir: '#4b4f50', ince: false }); tel(B, [[551.6, -1644], [551.5, -1621]], { duvar: '#a39b90', ust: '#b9b2a8', dh: 0.45, h: 1.6, demir: '#4b4f50', ince: false });
  for (const p of [[476.6, -1648.5], [484, -1648.6]]) { const y = B.Y(...p); B.kutu(...p, 0.24, 0.24, y - 0.5, y + 1.9, '#8a8279', { ustRenk: '#a19a90' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.24]); } // girişin iki ayağı
  rampa(B, SON, [-2.1, 2.1, 0.2, -2.1, -7]); { const p = W(11.4, 5.95); bayrak(B, p, 7, 0.95, 1.2); B.engel.push([...p, p[0] + 0.01, p[1], 0.72]); }
}
// moloz taş duvar: harç üstünde düzensiz köşeli taşlar
const moloz = (no) => (g, w, h) => {
  let t = 7919 * (no + 3); const r = () => ((t = (t * 16807) % 2147483647) / 2147483647), RENK = ['#a0968a', '#8c8377', '#ada08d', '#80776d', '#b3a48c', '#969087', '#756d65']; dolgu(g, '#837a6f', 0, 0, w, h);
  for (let y = -6; y < h; ) { const b = 12 + r() * 9; for (let x = -r() * 20; x < w; ) { const e = 17 + r() * 26, n = 7, K = Array.from({ length: n }, (_, i) => { const a = ((i + r() * 0.5) / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = 1.1 / Math.max(Math.abs(c), Math.abs(s), 0.82); return [x + e / 2 + c * k * (e / 2 - 0.6), y + b / 2 + s * k * (b / 2 - 0.6) + (r() - 0.5) * 3]; });
    g.fillStyle = RENK[Math.floor(r() * RENK.length)]; g.beginPath(); K.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); g.strokeStyle = 'rgba(50,44,38,0.38)'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = 'rgba(255,245,225,0.10)'; g.fillRect(x + e * 0.25, y + b * 0.2, e * 0.4, b * 0.22); x += e; } y += b; }
  const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, 'rgba(30,26,22,0.35)'); G.addColorStop(0.25, 'rgba(30,26,22,0)'); G.addColorStop(1, 'rgba(30,26,22,0.18)'); g.fillStyle = G; g.fillRect(0, 0, w, h); // üstte yağmur isi
};
const tabela = (son) => (g, w, h) => { dolgu(g, '#6b6862', 0, 0, w, h); dolgu(g, '#aca79c', 7, 7, w - 14, h - 14); g.strokeStyle = '#8f8d86'; g.lineWidth = 3; g.beginPath(); g.arc(62, h / 2, 40, 0, 7); g.stroke(); g.fillStyle = '#b9b4a9'; g.fill(); yazi(g, 'AĞRI-MERKEZ', 118, 32, 22, '#4b4a47', { hiza: 'left' }); yazi(g, `FATİH SULTAN MEHMET ${son}`, 116, 78, 54, '#3c3b39', { hiza: 'left', en: w - 136 }); };
const levhalar = () => [...[[-1.78, 1.27, 3.9, 'ORTAOKULU'], [4.03, 7.07, 3.96, 'İLKOKULU']].map(([a, b, h, ad]) => ({ F: YUZ.orta, s: [a - G1, b - G1], y: [YUZ.y(h), YUZ.y(h + 0.73)], o: 0.08, px: [512, 122], ciz: tabela(ad) })), ...PANEL.map((p, i) => ({ ...p, px: [512, 124], ciz: moloz(i), isiksiz: true }))];
export const fsmKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_fsm', [['yapi', W(2, -6), yapi], ['avlu', W(8, 14), avlu]], zemin, mobil); return levhaKur(R, 'merkez_fsm', O, zemin, levhalar(), { mobil, boy: 1024 }); };
export const FSM_OLCU = { TABAN, YURU: [[W(-1, 14), W(0.4, 9), W(0.4, 4.5), W(-0.8, 1), W(-0.8, -0.6)], [W(-3.1, 12), W(-3.1, 8), W(-3.1, 2.4), W(-1, 1.4)], [W(6, 14), W(6, 9), W(6, 4.5), W(6.1, 1), W(6.1, -0.6)]] };
