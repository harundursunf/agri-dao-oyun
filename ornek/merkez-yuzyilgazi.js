// 100.Yıl Gazi İlkokulu (Ağrı Merkez, Yüzüncü Yıl Mahallesi, Murat kıyısı): beş katlı kahve ve bej okul; çatıdan taşan merdiven kulesi, öne çıkan köşe kulesi, önde sac çatılı revak, desenli beton duvar (kodla çizim).
//   YUZYILGAZI_YER | yuzyilgaziVeri(sehir): dunyaKur'dan önce | yuzyilgaziBos(x, z) | yuzyilgaziKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki cephe fotoğrafı (100ylgazi.meb.k12.tr, 16.10.2018); yer, çatı, avlu, duvar ve ağaçlar uydudan (Bing, Esri).
//   Ölçüler fotoğrafın çözülmesinden (113 nokta, sapma 0,9 piksel); aynı çözüm uydudaki çatı köşelerini 0,5 m, bahçe duvarının üç ayağını 0,3 m içinde tutturuyor.
// TAHMİN: arka (kuzey), batı ve doğudaki geri çekik yüz, doğu sundurmasının içi ve altındaki kapı, revağın içi, bahçe kapısının kanatları (yeri uydudaki duvar kesiğinden), duvarın kuzey ve doğu yanı.
//   Tabelanın en üstteki küçük satırı fotoğrafta okunmuyor, çizilmedi; amblemin yeri boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, izgara, camKapi, parca, cokgen, tekPencere, bayrak, uz, ara, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { yuruAlan, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-581.3, 1408], ACI = 24.5, W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: başlangıç ön yüzün sol (batı) ucu, u ön yüz boyunca doğuya, v öne (güneye)
const BEJ = '#bfa288', KAHVE = '#785044', BEYAZ = '#f1efe9', TAS = '#74766c', DAM = '#a5474a', SOLUK = '#a9665c', ALIN = '#702b29', SACAK = '#592b28', TAVAN = '#7a4a40', KREM = '#cdb093', YESIL = '#1f5a41', BETON = '#dcd8cc';
const EN = 30.8, DER = -18.7, KU = [28.12, -11.5, 31.83, 1.63], ME = [12.6, -12.1, 20.7, 0], RE = [6.7, 0, 23.2, 2.85], SU = [31.83, -14.8, 36, 2.6]; // KU köşe kulesi, ME merdiven kulesi, RE ön revak, SU doğu sundurması
const KOT = 0.85, KH = 3.146, H = 15.6, HS = 9.6, P0 = 2.55; // KOT: kotların sıfırı (taş subasmanın yarı boyu) avludan bu kadar yüksek
const PL = [[0, 0], [KU[0], 0], [KU[0], KU[3]], [KU[2], KU[3]], [KU[2], KU[1]], [EN, KU[1]], [EN, DER], [0, DER]];
const TABAN = { ana: PL.map((q) => W(...q)), terasrevak: dunya(W, [RE[0], 0, RE[2] + 0.4, RE[3]]), terasdogu: dunya(W, [SU[0], SU[1], SU[2] - 0.4, SU[3] - 0.3]) };
const G = cerceve([-586.1, 1427.9], -7); // bahçe kapısı: uydudaki duvar kesiği, +v sokağa
const GUNEY = [G(2.6, 0), [-576, 1433.4], [-566.7, 1435.7], [-560.7, 1436.7], [-549.4, 1430.2], [-538.7, 1424.5], [-528, 1418.6]], DOGU = [[-528, 1418.6], [-521.8, 1414.2], [-526, 1406.5]], KUZEY = [[-526, 1406.5], [-550, 1396.4], [-575, 1385.9]], BATI = [[-575, 1385.9], [-584.5, 1400.5], [-591, 1415], [-596, 1422.8]], KAPIYAN = [[-596, 1422.8], G(-2.6, 0)];
const KAMPUS = [...GUNEY, ...DOGU.slice(1), ...KUZEY.slice(1), ...BATI.slice(1), G(-2.6, 0)];
const AVLU = [[-583.6, 1427.2], [-576, 1432.9], [-566.7, 1435.2], [-560.8, 1436.1], [-549.7, 1429.7], [-545.2, 1427.3], [-543.2, 1422.6], [-538.4, 1412.6], [-535.2, 1403.3], [-550, 1397], [-574.8, 1386.5], [-584, 1400.7], [-590.4, 1415.1], [-595.4, 1422.7], [-588.6, 1427.7]];
const YOL = [G(0, 10.6), G(0, 3), G(0, -3.4)];
const AGAC = Array.from({ length: 11 }, (_, i) => [-545.4 + i * 2.85, 1433.2 - i * 1.78 + (i % 2) * 0.4, 0, 7.2 + ((i * 37) % 5) * 0.45]); // uydudaki sık kavak sırası, duvarın dışında
export const YUZYILGAZI_YER = [{ x: -558, z: 1411, r: 52 }];
export const yuzyilgaziBos = (x, z) => x > -597 && x < -521 && z > 1385 && z < 1437 && icinde(x, z, KAMPUS);
export function yuzyilgaziVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezYuzyilgazi) return 0; const n = yerAc(sehir, 'yuzyilgazi', TABAN); duvarAyikla(sehir, yuzyilgaziBos); duvarKes(sehir, yuzyilgaziBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 4.2, 'servis', { kose: 1.2 }); sehir.merkezYuzyilgazi = true; return n;
}

let YUZ = null; const PANEL = []; // levhaların yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const yer = Math.max(B.Y(...W(3, 4)), B.Y(...W(27, 5)), B.Y(...W(34, -6))) + 0.02, y = (h) => yer + KOT + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, L = duvarlar(B, TABAN.ana, y(0), HS, KAHVE, { borusuz: true }), [on, kuB, kuO, kuD, kuK, dogu, arka, bati] = L; // alt üç kat kahve, üstü bej
  L.forEach((F) => { F.ust = yuz(F.a, F.b); F.ust.duvar = { y0: y(3 * KH), ust: y(H), alt: y(HS - 0.02), renk: BEJ, tip: TIP.SIVA, iz: null, ek: [], kes: [] }; B.duvarL.push(F.ust); });
  const kutu = (u0, v0, u1, v1, a, b, r, o) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(a), y(b), r, { U: W.U, ...o }), pen = { kh: KH, P: P0, w: 1.3, h: 1.4, alt: 1.1, stil: 1, sove: BEYAZ, cerceve: BEYAZ };
  // renklerin arasında ve köşelerde beyaz şerit, dipte taş
  L.forEach((F) => { parca(B, F, 0, F.L, yer - 1.2, y(0.6), TAS, 0.05, TIP.TAS); parca(B, F, 0, F.L, y(9.66), y(10.02), BEJ, 0.02); parca(B, F, 0, F.L, y(9.52), y(9.68), BEYAZ, 0.04); });
  const kose = (F, s, a = 0.6, b = H) => parca(B, F, s ? F.L - 0.21 : 0, s ? F.L : 0.21, y(a), y(b), BEYAZ, 0.045); for (const [F, s] of [[on, 0], [kuB, 1], [kuO, 0], [kuO, 1], [kuD, 0], [kuD, 1], [kuK, 0], [arka, 0], [arka, 1], [dogu, 1], [bati, 0], [bati, 1]]) kose(F, s);
  // pencerenin geniş beyaz sövesi ve üstteki taç (izgara ile tekPencere'nin ince sövesinin dışına)
  const cerc = (F, s, h, w, b) => { if (B.mobil) return; const e = w / 2; for (const t of [-1, 1]) parca(B, F, t < 0 ? s - e - 0.2 : s + e + 0.09, t < 0 ? s - e - 0.09 : s + e + 0.2, y(h - 0.14), y(h + b + 0.1), BEYAZ, 0.05); parca(B, F, s - e - 0.27, s + e + 0.27, y(h + b + 0.08), y(h + b + 0.23), BEYAZ, 0.085); parca(B, F, s - e - 0.2, s + e + 0.2, y(h - 0.2), y(h - 0.07), BEYAZ, 0.05); };
  const sutun = (F, pay, L2) => { const n = Math.floor((F.L - pay + 0.02) / P0), var_ = (s) => L2.includes(Math.round((s - pay) / P0 - 0.5)); izgara(B, F, { ...pen, kat: 3, n, pay, atla: (s, k) => !k || !var_(s) }); izgara(B, F.ust, { ...pen, kat: 2, n, pay, atla: (s) => !var_(s) }); for (let k = 1; k < 5; k++) for (const e of L2) cerc(F, pay + (e + 0.5) * P0, k * KH + 1.1, pen.w, pen.h); };
  sutun(on, 0.06, [3, 4, 8, 9, 10]); sutun(kuD, 1.675, [3]); sutun(dogu, 1.05, [0, 1]); sutun(arka, 0.1, [0, 1, 2, 4, 5, 6, 8, 9, 10]); sutun(bati, 0.42, [1, 5]);
  const kucuk = (F, s, h) => tekPencere(B, F, s, y(h), 0.45, 0.46, { stil: 1, cerceve: BEYAZ, sove: BEYAZ }), yarim = (F, s, h, w, b) => { tekPencere(B, F, s, y(h), w, b, { stil: 1, cerceve: BEYAZ, sove: BEYAZ, o: 0.03 }); cerc(F, s, h, w, b); };
  for (const s of [1.15, 2.07, 3.24, 4.4, 5.77, 6.97]) for (let k = 1; k < 5; k++) kucuk(on, s, k * KH + 2); for (const s of [1.02, 1.92, 3.16]) kucuk(on, s, 2); for (const s of [24.33, 26.85]) yarim(on, s, 2.02, 1.3, 0.45); for (const s of [3.2, 11, 13.6, 21.2, 23.8]) yarim(arka, s, 2.02, 1.3, 0.45);
  // merdiven pencereleri katların arasında: solda çatıdan taşan kule, sağda köşe kulesi
  const M = yuzler(dunya(W, ME)); for (const h of [3.28, 6.44, 9.54, 12.68]) yarim(on, 19.6, h, 1.1, 1.1); for (const h of [15.86, 17.89]) yarim(M[0], 19.6 - ME[0], h, 1.1, 1.1); for (let k = 0; k < 4; k++) yarim(kuO, 1.86, 3.2 + k * KH, 1, 1.12);
  M.forEach((F, i) => { parca(B, F, 0, F.L, y(i ? H - 0.3 : H), y(19.55), BEJ, 0); kose(F, 0, H - 0.2, 19.55); kose(F, 1, H - 0.2, 19.55); });
  // çatılar: geniş koyu saçaklı kırma damlar, oluksuz. Ana damın ön saçağı merdiven kulesinde kesilir: kulenin önü duvarla aynı düzlemdedir
  { const D = { ...B, mobil: true }; kirma(D, W, KU, y(15.812), 1, 0.95, DAM, SACAK, TAVAN); kirma(D, W, ME, y(19.75), 1, 1.55, DAM, SACAK, TAVAN); }
  { const [x0, x1, z0, z1, e, t] = [-1, EN + 1, DER - 1, 1, 15.8, 18.9], g = (z1 - z0) / 2, m = (z0 + z1) / 2, [n0, n1] = [ME[0], ME[2]], dam = (...N) => cokgen(B, N, DAM, UST, TIP.SAC), alin = (a, b) => { const F = yuz(W(...a), W(...b)); parca(B, F, 0, F.L, y(e - 0.24), y(e), SACAK, 0, TIP.METAL); }, alt = (a, b, c, d) => cokgen(B, [q(a, b, e - 0.24), q(c, b, e - 0.24), q(c, d, e - 0.24), q(a, d, e - 0.24)], TAVAN, ALT, TIP.PVC);
    dam(q(x0, z1, e), q(n0, z1, e), q(n0, m, t), q(x0 + g, m, t)); dam(q(n1, z1, e), q(x1, z1, e), q(x1 - g, m, t), q(n1, m, t)); dam(q(x1, z1, e), q(x1, z0, e), q(x1 - g, m, t)); dam(q(x1, z0, e), q(x0, z0, e), q(x0 + g, m, t), q(x1 - g, m, t)); dam(q(x0, z0, e), q(x0, z1, e), q(x0 + g, m, t));
    alin([x0, z1], [n0, z1]); alin([n1, z1], [x1, z1]); alin([x1, z1], [x1, z0]); alin([x1, z0], [x0, z0]); alin([x0, z0], [x0, z1]); alt(x0, z0, x1, 0); alt(x0, 0, n0, z1); alt(n1, 0, x1, z1);
    for (const [u, k] of [[n0, 1], [n1, -1]]) cokgen(B, [q(u, z1, e - 0.24), q(u, z1, e), q(u, 0, e + (t - e) / g), q(u, 0, e - 0.24)], SACAK, [W.U[0] * k, 0, W.U[1] * k], TIP.METAL); }
  kutu(7.1, -7.1, 7.9, -6.3, 16.5, 19.4, '#b98f80', { ustRenk: '#5d5855' }); B.boru(q(26, -9.3, 18.4), q(26, -9.3, 21.2), 0.035, '#d8dbdd', { m: 4 });

  // ön revak: taş oturak üstünde altı açıklık, önünde sac çatı; içeriden zemin kata çift kanatlı cam kapı, giriş sağ yandan
  { const [a, , c, d] = RE, z = -KOT + 0.1, F = yuz(W(a, d), W(c, d)), S = yuz(W(c, d), W(c, 0)), T = 0.3, ust = 1.86, C = [8.2, 10.84, 13.48, 16.12, 18.76, 21.4], g = 1, ay = [[a, C[0] - g], ...C.slice(1).map((s, i) => [C[i] + g, s - g]), [C[5] + g, c]];
    parca(B, on, a, 17.4, y(z), y(3), '#4a332b', 0.055); parca(B, on, 17.4, c, y(z), y(3), '#8f745c', 0.055); camKapi(B, on, 7.25, 9.75, y(z), y(1.75), { cerceve: BEYAZ, kanat: 0.83, o: 0.07 });
    kutu(a, 0, c + 0.36, d, z - 0.8, z, '#a9a59b'); yuruAlan(B, W, [a, 0, c + 0.4, d], y(z)); // taban
    kutu(a, d - T, c, d, z, 0.42, KREM, { ustRenk: '#e2ddd2' }); parca(B, F, 0, F.L, yer - 1.2, y(0.34), TAS, 0.02, TIP.TAS); for (const [s0, s1] of ay) kutu(s0, d - T, s1, d, 0.42, ust, KREM, { ust: false }); kutu(a, d - T, c, d, ust, 2.3, KREM, { alt: true });
    kutu(a, 0.02, a + T, d - T, z, 2.3, KREM); kutu(c - T, 0.02, c, 0.75, z, 2.3, KREM); kutu(c - T, 0.75, c, d - T, ust, 2.3, KREM, { alt: true }); parca(B, yuz(W(a, 0), W(a, d)), 0, d, yer - 1.2, y(0.34), TAS, 0.02, TIP.TAS); parca(B, S, 0, T, yer - 1.2, y(0.34), TAS, 0.02, TIP.TAS); parca(B, S, d - 0.75, d, yer - 1.2, y(0.34), TAS, 0.02, TIP.TAS);
    B.engel.push([...W(a, d - T / 2), ...W(c, d - T / 2), 0.16], [...W(a + T / 2, 0), ...W(a + T / 2, d), 0.16], [...W(c - T / 2, 0), ...W(c - T / 2, 0.6), 0.16]);
    const [x0, x1, v1, hd, ho] = [a - 0.6, c + 0.4, d + 0.43, 3.05, 2.42]; cokgen(B, [q(x0 + 0.75, 0, hd), q(x1, 0, hd), q(x1, v1, ho), q(x0, v1, ho)], SOLUK, UST, TIP.SAC); cokgen(B, [q(x0 + 0.75, 0, hd), q(x0, v1, ho), q(x0, 0, ho)], SOLUK, UST, TIP.SAC); cokgen(B, [q(x0, 0, ho - 0.27), q(x1, 0, ho - 0.27), q(x1, v1, ho - 0.27), q(x0, v1, ho - 0.27)], TAVAN, ALT, TIP.PVC);
    parca(B, yuz(W(x0, v1), W(x1, v1)), 0, x1 - x0, y(ho - 0.28), y(ho + 0.02), ALIN, 0, TIP.METAL); parca(B, yuz(W(x0, 0), W(x0, v1)), 0, v1, y(ho - 0.28), y(ho + 0.02), ALIN, 0, TIP.METAL); const e = [W.U[0], 0, W.U[1]]; cokgen(B, [q(x1, v1, ho - 0.28), q(x1, v1, ho + 0.02), q(x1, 0, hd + 0.02), q(x1, 0, hd - 0.28)], ALIN, e, TIP.METAL); cokgen(B, [q(x1 - 0.02, v1 - 0.4, 2.1), q(x1 - 0.02, 0, 2.1), q(x1 - 0.02, 0, hd - 0.26), q(x1 - 0.02, v1 - 0.4, ho - 0.2)], KREM, e);
    B.boru(q(c + 0.12, d + 0.05, -KOT), q(c + 0.12, d + 0.05, 2.1), 0.05, '#e9e6de', { m: 5 }); B.lamba.push(q(15, 1.5, 1.9)); }

  // doğu sundurması: yapının doğu yanı boyunca dışa eğimli sac dam, bej ayaklar ve önde eğik kiriş; altında kapı
  { const [a, b, c, d] = SU, h = (u) => 3.06 - ((u - a) * 0.54) / (c - a), r = ALIN, yol = [35.05, 35.42]; cokgen(B, [q(a, b, h(a)), q(c, b, h(c)), q(c, d, h(c)), q(a, d, h(a))], DAM, UST, TIP.SAC); cokgen(B, [q(a, b, h(a) - 0.2), q(c, b, h(c) - 0.2), q(c, d, h(c) - 0.2), q(a, d, h(a) - 0.2)], KREM, ALT);
    for (const [v, s] of [[d, 1], [b, -1]]) cokgen(B, [q(a, v, h(a) - 0.24), q(c, v, h(c) - 0.24), q(c, v, h(c) + 0.02), q(a, v, h(a) + 0.02)], r, [W.V[0] * s, 0, W.V[1] * s], TIP.METAL); parca(B, yuz(W(c, d), W(c, b)), 0, d - b, y(h(c) - 0.42), y(h(c) + 0.02), r, 0, TIP.METAL); parca(B, yuz(W(c - 0.02, b), W(c - 0.02, d)), 0, d - b, y(h(c) - 0.42), y(h(c) - 0.18), r, 0, TIP.METAL);
    const vb = [d - 0.8, d - 0.42]; for (const [v, s] of [[vb[1], 1], [vb[0], -1]]) cokgen(B, [q(a, v, 2.45), q(yol[0], v, 1.72), q(yol[1], v, 1.72), q(yol[1], v, h(yol[1]) - 0.2), q(a, v, h(a) - 0.2)], KREM, [W.V[0] * s, 0, W.V[1] * s]); cokgen(B, [q(a, vb[0], 2.45), q(yol[0], vb[0], 1.72), q(yol[0], vb[1], 1.72), q(a, vb[1], 2.45)], KREM, ALT);
    for (const v of [d - 0.8, d - 6.2, d - 11.6, b + 0.35]) { kutu(yol[0], v, yol[1], v + 0.38, -KOT - 0.8, 2.36, KREM, { ust: false }); B.engel.push([...W(35.23, v + 0.19), ...W(35.24, v + 0.19), 0.2]); } kutu(yol[0] + 0.04, b + 0.35, yol[1] - 0.04, d - 0.45, 1.98, 2.36, KREM, { alt: true, ust: false });
    B.boru(q(a + 0.42, d - 0.3, -KOT), q(a + 0.42, d - 0.3, 2.8), 0.06, '#e9e6de', { m: 5 }); camKapi(B, dogu, 0.75, 2.85, y(-KOT + 0.12), y(1.75), { cerceve: BEYAZ, kanat: 0.83, o: 0.07 }); { const v0 = KU[1] - 3.4, us = y(-KOT + 0.12), ar = (us + B.Y(...W(34, -12))) / 2; kutu(EN, v0, EN + 2.2, KU[1], -KOT - 0.8, -KOT + 0.12, '#b1ada3'); yuruAlan(B, W, [EN, v0, EN + 2.2, KU[1]], us); B.kutu(...W(EN + 1.4, v0 + 1.95), 1.4, 2.05, us - 0.9, ar, '#a5a197', { U: W.U }); yuruAlan(B, W, [EN, v0 - 0.1, EN + 2.8, KU[1] + 0.6], ar); } B.lamba.push(q(33.5, -12, 2.3)); }
  YUZ = { on, y };
}

const demet = (P, adim) => P.slice(1).flatMap((b, i) => { const a = P[i], n = Math.ceil(uz(a, b) / adim); return Array.from({ length: n }, (_, k) => [ara(a, b, k / n), ara(a, b, (k + 1) / n)]); }); // duvarı ayak arası gözlere böler
function avlu(B) {
  // bahçe duvarı: 6 m'de bir başlıklı ayak, arasında kabartma kemerli beton panolar, arkasında yeşil tel
  PANEL.length = 0; for (const [P, desen] of [[GUNEY, 1], [DOGU, 0], [KUZEY, 1], [BATI, 0], [KAPIYAN, 1]]) { const D = demet(P, 6.7); tel(B, [D[0][0], ...D.map((d) => d[1])], { duvar: BETON, ust: '#e6e3da', dh: 1.15, kal: 0.16, h: 1.9, demir: YESIL, adim: 2.07, ince: !!desen });
    for (const [a, b] of D) { const y = B.Y(...b), U = [(b[0] - a[0]) / uz(a, b), (b[1] - a[1]) / uz(a, b)]; B.kutu(...b, 0.17, 0.17, y - 0.5, y + 1.5, '#d2cec3', { U, ust: false }); B.kutu(...b, 0.23, 0.23, y + 1.5, y + 1.64, '#e6e3da', { U, alt: true }); if (desen) { const F = yuz(a, b), k = B.Y(...F.P(F.L / 2, 0).filter((_, i) => i !== 1)); PANEL.push({ F, y: k }); } } }
  // kapı: iki yana açık yeşil kanatlar
  { const y = B.Y(...G(2.6, 0)); B.kutu(...G(2.6, 0), 0.17, 0.17, y - 0.5, y + 1.64, '#d2cec3', { U: G.U }); } kanat(B, G(-2.55, -0.25), G(-2.7, -2.7), { h: 1.75, demir: YESIL }); kanat(B, G(2.55, -0.25), G(2.7, -2.7), { h: 1.75, demir: YESIL }); rampa(B, G, [-2.1, 2.1, -3.2, -5.5, -10.4]);
  { const p = W(-1.7, -1.4); bayrak(B, p, 6.6, 0.9, 1.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
  { const p = [-560.3, 1435.4], y = B.Y(...p); B.boru([p[0], y - 0.3, p[1]], [p[0], y + 6.1, p[1]], 0.075, '#dfe2e3', { r2: 0.05, uc: true }); B.boru([p[0], y + 6.05, p[1]], [p[0] - 0.75, y + 6.2, p[1] - 0.2], 0.035, '#dfe2e3', { m: 4 }); B.kutu(p[0] - 0.85, p[1] - 0.22, 0.28, 0.1, y + 6.14, y + 6.24, '#8d9297', { alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.14]); }
}
// beton pano: tuğla derzli kuşak, üç parçada ikişer kabartma kemer, içlerinde dal deseni
const beton = (g, w, h) => {
  dolgu(g, '#dedbd0', 0, 0, w, h); g.strokeStyle = '#c3bfb3'; g.lineWidth = 1; for (let j = 0; j < 9; j++) { const y = 4 + j * 11; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (j % 2) * 8; x < w; x += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 11); g.stroke(); } } g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const x = (i + 0.5) * (w / 6), r = 31; g.fillStyle = '#d6d2c6'; g.beginPath(); g.arc(x, 44, r, Math.PI, 0); g.lineTo(x + r, h - 14); g.lineTo(x - r, h - 14); g.fill(); g.strokeStyle = '#b4afa2'; g.lineWidth = 3; g.beginPath(); g.arc(x, 45, r, Math.PI, 0); g.stroke(); g.strokeStyle = '#f3f1ea'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, 42, r, Math.PI, 0); g.stroke(); for (const s of [-1, 1]) { dolgu(g, '#e9e6dc', x + s * r - 3, 44, 6, h - 58); }
    for (const [renk, d] of [['#a9a497', 1.5], ['#efece3', 0]]) { g.strokeStyle = renk; g.lineWidth = 2.6; for (const a of [-1.05, -0.62, -0.2, 0.2, 0.62, 1.05]) { const L = 38 - Math.abs(a) * 9; g.beginPath(); g.moveTo(x + d, h - 24 + d); g.lineTo(x + L * Math.sin(a) + d, h - 24 - L * Math.cos(a) + d); g.stroke(); } } dolgu(g, '#c9c5b9', x - 14, h - 24, 28, 5); }
  g.fillStyle = '#a8a498'; for (const t of [1, 2]) g.fillRect((w * t) / 3 - 1, 0, 2, h);
};
const levhalar = () => [
  { F: YUZ.on, s: [14.85, 17.27], y: [YUZ.y(5.22), YUZ.y(5.92)], o: 0.1, px: [512, 148], ciz: (g, w, h) => { dolgu(g, '#e8ecee', 0, 0, w, h); dolgu(g, '#1463b4', 6, 6, w - 12, h - 12); g.fillStyle = '#eef1f0'; g.beginPath(); g.arc(68, h / 2, 48, 0, 7); g.fill(); yazi(g, '100.YIL GAZİ', 134, 54, 58, '#0c1f4a', { hiza: 'left', en: w - 160 }); yazi(g, 'İLKOKULU', 134, 107, 54, '#0c1f4a', { hiza: 'left' }); } },
  ...PANEL.map(({ F, y }) => ({ F, s: [0.17, F.L - 0.17], y: [y - 0.04, y + 1.1], o: 0.095, px: [512, 78], ciz: beton, isiksiz: true })),
];
export const yuzyilgaziKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_yuzyilgazi', [['yapi', W(15, -8), yapi], ['avlu', W(20, 5), avlu]], zemin, mobil); return levhaKur(R, 'merkez_yuzyilgazi', O, zemin, levhalar(), { mobil, boy: 1024 }); };
export const YUZYILGAZI_OLCU = { TABAN, YURU: [[G(0, -10.6), W(8, 8), W(26, 6), W(33.4, 4), W(33.4, -9), W(32.2, -13), W(31.3, -13.3)], [W(26, 6), W(25, 1.6), W(22, 1.4), W(8.6, 1.2)]] };
