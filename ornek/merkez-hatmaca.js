// Hayrettin Atmaca Anadolu Lisesi (Ağrı Merkez, Erzurum Yolu): dört katlı okul, kahverengi dikmeler ve köşe çıkmaları, sütunlu geniş saçak, taş duvarlı merdiven, engelli rampası, spor salonu, avlu ve kapı (kodla çizim).
//   HATMACA_YER | hatmacaVeri(sehir): dunyaKur'dan önce | hatmacaBos(x, z) | hatmacaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe okulun sitesindeki 2012 fotoğrafından, giriş, tabela ve bugünkü renkler aynı sitedeki yeni fotoğraflardan (hayrettinatmaca.meb.k12.tr); yer, taban, avlu, spor salonu, giriş yolu uydudan (±1 m).
//   Yerin kanıtı: çatı planı (sağda öne çıkan kol, ortada saçak, sağa yakın merdiven kulesi) cepheyle aynı; avludan çekilen fotoğrafın solundaki kırmızı ekli, beyaz çatılı salon uyduda da orada.
// Gövde 24 derslikli tip projenin orta bölümü üç pencere kısa olanı: ölçüler uydudan, bu yüzden okul-ortak.js mebGovde yerine burada kurulur.
// TAHMİN: yan ve arka cepheler, salonun cephesi, tel, kapı ve kulübenin biçimi, kuzeydeki kapının kapalı olması. Hayrettin Atmaca Kız İmam Hatip Lisesi (merkez-atmaca.js) ayrı okuldur.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, pano, kirma, besik, izgara, camKapi, parca, cokgen, tekPencere, serit, daire, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, ladin } from './okul-ortak.js';

const O = [-3180, -300], W = cerceve(O, -65.3), G = cerceve([-3196.7, -231.4], 27.1), S = cerceve([-3167, -238], -65.3), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u kuzeydoğuya, v doğu-güneydoğuya (avluya); G: araba kapısı, +v dışarıya (bulvara); S: spor salonu
const DUVAR = '#ead8c0', DIKME = '#b3805f', CIKMA = '#99654a', TABAN_R = '#a98872', SACAK = '#5b2f2d', DAM = '#9a3a40', TABELA = '#c5744e', TAS = '#a49a88', SUTUN = '#aaa294', BEYAZ = '#f1efe9';
const KOT = 2.15, KH = 3.25, H = 4 * KH + 0.35; // KOT: zemin katın avludan yüksekliği (on üç basamak)
// dış çizgi (u, v), önden başlayıp dolanır; üçüncü değer o noktadan başlayan yüzün düzeni
const CIZGI = [[-22, 7.9, 'duz'], [-15.4, 7.9, 'yan'], [-15.4, 9.1, 'cikma'], [-9.8, 9.1, 'donus'], [-9.8, 5.7, 'dar'], [-4, 5.7], [-4, 7, 'orta'], [12.1, 7], [12.1, 5.2, 'kule'], [19, 5.2, 'ic'], [19, 15.5, 'cikma'], [24.5, 15.5, 'yan'], [24.5, 14, 'duz'],
  [29.8, 14, 'uzun'], [29.8, -13.7, 'duz'], [23, -13.7], [23, -14.7, 'arka'], [16.6, -14.7], [16.6, -10.9, 'arkaorta'], [-8, -10.9], [-8, -14.3, 'arka'], [-14.7, -14.3], [-14.7, -13.2, 'duz'], [-22, -13.2, 'uzun']];
const TERAS = [-5, 5.2, 17.2, 12.2], MER = [3, 10], SALON = [-11.7, -13.3, 11.7, 13.3], EK1 = [11.7, -13.2, 17.3, 13.2], EK2 = [-8.1, 13.3, 2.5, 20];
const TABAN = { ana: CIZGI.map(([u, v]) => W(u, v)), salon: dunya(S, SALON), salonek1: dunya(S, EK1), salonek2: dunya(S, EK2), teras: [[-5, 5.7], [-4, 5.7], [-4, 7], [12.1, 7], [12.1, 5.2], [17.2, 5.2], [17.2, 12.2], [-5, 12.2]].map((q) => W(...q)) };
const KAMPUS = [[-3230.9, -248.9], [-3151, -208], [-3138.8, -224.2], [-3136.2, -233.8], [-3130.7, -253.7], [-3118.6, -298.8], [-3114.8, -314.9], [-3186.2, -346.4], [-3217.7, -277.3]]; // tel çizgisi
const AVLU = [G(-3.1, 0.6), G(3.1, 0.6), G(3, -10), G(2.6, -37), [-3171, -260.6], [-3146, -248.8], [-3141.5, -250], [-3137, -262], [-3129, -290], [-3126.5, -307], [-3134, -316.5], [-3142, -322], [-3146.5, -328.4], [-3151.5, -330.6], [-3153, -322], W(24, 12), W(16, 4), W(-20, 4), [-3181.6, -275], G(-3.4, -36), G(-3, -10)];
const YOL = [[-3197.4, -221], [-3196.7, -231.4], G(-0.4, -36)], RAMPA = [-2.9, 2.1, -35.8, -38.5, -43];
const AGAC = [[-3225, -247.5, 2, 5.2], [-3217.5, -245, 2, 5.8], [-3210, -241.5, 2, 5], [-3203.4, -238.4, 2, 4.4], [-3222.5, -254.5, 2, 6], [-3214.5, -252, 2, 5.4], [-3207, -248.5, 3, 4.6], [-3200.4, -246.8, 2, 5.6], [-3219, -262.5, 2, 5.6], [-3210.5, -259.8, 2, 6.2], [-3202.5, -256, 2, 5.4], [-3195.4, -256.6, 2, 5.8], [-3215.5, -270.5, 2, 5.8], [-3206.5, -268, 2, 5.2], [-3198.4, -265, 2, 6], [-3190.6, -266.4, 2, 5], [-3203, -276.5, 3, 4.4], [-3195, -274.4, 2, 5.4],
  [-3210.5, -285, 2, 5], [-3207, -296, 2, 5.6], [-3201, -308, 2, 5.2], [-3196, -319, 2, 5.6], [-3190.5, -333, 2, 5], [-3181, -339.5, 2, 5.4], [-3170, -335, 2, 4.6], [-3161, -331.4, 2, 4.8],
  [-3121.6, -310, 2, 4.6], [-3121.8, -299, 2, 5], [-3125, -287.5, 2, 5.4], [-3128, -275.5, 2, 4.8], [-3132, -263, 2, 5.2], [-3134.6, -251.5, 2, 5], [-3139.5, -240.5, 2, 4.6], [-3131, -318, 2, 5], [-3139, -322.8, 2, 4.4], [-3176, -223.8, 2, 3], [-3167, -219.6, 2, 3.4], [-3156, -214.6, 2, 3.8]];
const LADIN = [[4.8, -10, 3.4], [4.8, -14.5, 2.9], [4.8, -19, 3.6], [4.8, -23.5, 3.1], [4.8, -28, 3.8], [4.6, -32.5, 3.3], [4.4, -37, 4.2], [-5, -38.4, 4.4]]; // giriş yolunun iki yanındaki çam sırası (G çerçevesinde)
const ARAC = [[-3172.6, -283.4], [-3171.2, -286.4]].map(([x, z]) => [x, z, Math.PI / 2 - (24.7 * Math.PI) / 180]);
export const HATMACA_YER = [{ x: -3172, z: -282, r: 72 }];
export const hatmacaBos = (x, z) => x > -3231 && x < -3114 && z > -347 && z < -207 && icinde(x, z, KAMPUS);
export function hatmacaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezHatmaca) return 0; const n = yerAc(sehir, 'hatmaca', TABAN); duvarAyikla(sehir, hatmacaBos);
  // haritadaki 'sokak' okulun kendi giriş yoludur: avludan geçip kuzeydeki sokağa bağlanmaz, yerine kapıdan avluya giren yol konur
  sehir.yollar = sehir.yollar.filter((y) => !(y.p?.length === 6 && Math.abs(y.p[0] + 3140.4) < 1 && Math.abs(y.p[1] + 330.8) < 1 && Math.abs(y.p[4] + 3197.4) < 1 && Math.abs(y.p[5] + 221) < 1));
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 5); sehir.merkezHatmaca = true; return n;
}

let YUZ = null; // levhaların yeri: çizimden sonra levhaKur okur
// duvardan çıkan dikme: ön yüz ve iki yan
function dikme(B, F, s, w, y0, y1, renk, o = 0.13) { const a = Math.max(0, s - w / 2), b = Math.min(F.L, s + w / 2); parca(B, F, a, b, y0, y1, renk, o); if (B.mobil) return; for (const [k, t] of [[a, -1], [b, 1]]) cokgen(B, [F.P(k, y0, 0), F.P(k, y0, o), F.P(k, y1, o), F.P(k, y1, 0)], renk, [F.d[0] * t, 0, F.d[1] * t]); }
function yapi(B) {
  const gz = B.Y(...W(6.5, 16.5)) + 0.04, y0 = gz + KOT, y = (k, h = 0) => y0 + k * KH + h, tepe = y0 + H, pen = { stil: 1, sove: BEYAZ, w: 1.45, h: 1.5, alt: 0.8 }, L = duvarlar(B, TABAN.ana, y0, H, DUVAR, { borusuz: true });
  const tur = (ad) => L.filter((F, i) => CIZGI[i][2] === ad), bant = (F, a, b) => { for (let k = 0; k < 4; k++) camKapi(B, F, a, b, y(k, 0.62), y(k, 2.3), { kanat: 1.45, cerceve: '#eeede8', o: 0.05 }); };
  L.forEach((F) => { const g = Math.min(...[0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); })); parca(B, F, 0, F.L, g - 0.9, y0 + 0.6, TABAN_R, 0.05); });
  // ön orta bölüm: yedi pencere sütunu, aralarında çatıya kadar kahverengi dikmeler; zemin kat saçağın altında camlı
  { const F = tur('orta')[0], P = F.L / 7, sF = (u) => u + 4; izgara(B, F, { ...pen, kat: 4, kh: KH, n: 7, P, pay: 0, atla: (s, k) => !k }); for (let i = 0; i <= 7; i++) dikme(B, F, Math.min(F.L - 0.2, Math.max(0.2, i * P)), 0.42, y(1, 0.9), tepe - 0.05, DIKME);
    parca(B, F, 0, F.L, y0 - 0.1, y(0, 3.3), '#b3a592', 0.06); for (const [a, b] of [[-3.6, -1.7], [-1.1, 0.7], [1.2, 3], [6, 7.8], [10.2, 11.8]]) camKapi(B, F, sF(a), sF(b), y(0, 0.55), y(0, 2.75), { kanat: 0.95, cerceve: '#e4e2dc', o: 0.09 }); for (const [a, b] of [[3.5, 5.4], [8.3, 9.8]]) camKapi(B, F, sF(a), sF(b), y0, y(0, 2.75), { kanat: 0.95, cerceve: '#5a534c', o: 0.09 }); }
  // öne çıkan kolun avluya bakan yüzü: üç sütun, dikmeler, ucunda köşeyi dönen cam
  for (const F of tur('ic')) { const P = 2.95; izgara(B, F, { ...pen, kat: 4, kh: KH, n: 3, P, pay: 0.3 }); for (const s of [0.3, 0.3 + P, 0.3 + 2 * P]) dikme(B, F, s, 0.44, y0 + 0.55, tepe - 0.05, DIKME); parca(B, F, F.L - 1.35, F.L, y0 + 0.55, tepe - 0.05, CIKMA, 0.02); bant(F, F.L - 1.02, F.L - 0.02); }
  for (const F of tur('cikma')) { parca(B, F, 0, F.L, y0 + 0.55, tepe - 0.05, CIKMA, 0.02); bant(F, 0.04, F.L - 0.04); }
  for (const F of tur('yan')) { parca(B, F, 0, F.L, y0 + 0.55, tepe - 0.05, CIKMA, 0.02); bant(F, F.L > 1.3 ? 0.3 : 0.05, F.L - 0.05); }
  for (const F of tur('donus')) { parca(B, F, 0, 1.35, y0 + 0.55, tepe - 0.05, CIKMA, 0.02); bant(F, 0.02, 1.02); }
  // merdiven bölümleri: katların yarı kotunda dar pencereler, en altta küçük bodrum pencereleri
  for (const F of [...tur('dar'), ...tur('kule')]) { const S3 = [0.2, 0.5, 0.8].map((t) => t * F.L); for (const s of S3) { for (const h of [2.15, 5.4, 8.65]) tekPencere(B, F, s, y0 + h, 0.6, 1.3, { stil: 1, sove: DUVAR }); tekPencere(B, F, s, y0 - 0.75, 0.6, 0.5, { stil: 1, sove: TABAN_R, o: 0.07 }); } }
  for (const F of tur('uzun')) { const n = F.L > 25 ? 9 : 7, P = F.L / n; izgara(B, F, { ...pen, kat: 4, kh: KH, n, P, pay: 0 }); if (!B.mobil) for (let i = 1; i < n; i++) dikme(B, F, i * P, 0.42, y0 + 0.55, tepe - 0.05, DIKME); }
  for (const F of tur('arka')) bant(F, 0.9, F.L - 0.9); for (const F of tur('arkaorta')) { izgara(B, F, { ...pen, kat: 4, kh: KH, n: 10, P: F.L / 10, pay: 0, atla: (s, k) => !k && Math.abs(s - F.L / 2) < 1.4 }); camKapi(B, F, F.L / 2 - 0.9, F.L / 2 + 0.9, y0 - 0.9, y0 + 1.6, { cerceve: '#d9d8d2', o: 0.08 }); }
  // çatılar ve çatıdan taşan merdiven kulesi
  { const r = [12.1, -4.4, 19, 5.2]; dunya(W, r).forEach((p, i, Q) => { const F = yuz(p, Q[(i + 1) % 4]); parca(B, F, 0, F.L, tepe - 0.3, tepe + 2, DUVAR, 0); }); kirma(B, W, r, tepe + 2, 0.7, 1.35, DAM, SACAK); }
  [[-15, -10.9, 20, 5.7], [-4, -10.9, 12.1, 7], [-22, -13.2, -9.8, 7.9], [-15.4, -4, -9.8, 9.1], [-14.7, -14.3, -8, 0], [19, -13.7, 29.8, 14], [19, 3, 24.5, 15.5], [16.6, -14.7, 23, -2]].forEach((r, i) => kirma(B, W, r, tepe + i * 0.012, 0.85, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.85) * 0.34, DAM, SACAK, '#c9b7a0'));
  for (const q of [[21.5, 4], [21.5, -8]]) B.kutu(...W(...q), 0.45, 0.45, tepe + 1, tepe + 3, '#8b5a48', { U: W.U, ustRenk: '#4b3a36' });
  teras(B, gz, y0);
}
// teras: moloz taş duvarlı, taş döşemeli; ortanın sağında geniş merdiven, solda iki kollu engelli rampası, üstünde sütunlu saçak
function teras(B, gz, ust) {
  const kot = gz, [t0, , t1, tv] = TERAS, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, on = yuz(W(t0, tv), W(t1, tv)), sol = MER[0], sag = MER[1], uA = sol - 0.45, KAP = '#c7c0b0';
  cokgen(B, [q(t0, 5.2, ust), q(t1, 5.2, ust), q(t1, tv, ust), q(t0, tv, ust)], '#b3aca0', UST, TIP.MERMER); yuruAlan(B, W, [t0, 5.2, t1, tv + 0.02], ust);
  const tas = (F, a, b, y1) => parca(B, F, a, b, kot - 1, y1, TAS, 0, TIP.TAS), par = (a, b, v0, v1) => { const D = Math.abs(b - a) > Math.abs(v1 - v0), F = [yuz(W(a, v1), W(b, v1)), yuz(W(b, v0), W(a, v0)), yuz(W(a, v0), W(a, v1)), yuz(W(b, v1), W(b, v0))]; for (const K of F) parca(B, K, 0, K.L, ust - 0.02, ust + 0.32, TAS, 0, TIP.TAS); cokgen(B, [q(a, v0, ust + 0.32), q(b, v0, ust + 0.32), q(b, v1, ust + 0.32), q(a, v1, ust + 0.32)], KAP, UST); B.engel.push(D ? [...W(a, (v0 + v1) / 2), ...W(b, (v0 + v1) / 2), 0.18] : [...W((a + b) / 2, v0), ...W((a + b) / 2, v1), 0.18]); };
  tas(on, 0, sol - t0, ust); tas(on, sag - t0, on.L, ust); tas(yuz(W(t0, 5.7), W(t0, tv)), 0, tv - 5.7, ust); tas(yuz(W(t1, tv), W(t1, 5.2)), 0, tv - 5.2, ust); par(sag + 0.4, t1, tv - 0.35, tv); par(t1 - 0.35, t1, 5.3, tv - 0.35); par(t0, uA - 2, tv - 0.35, tv); par(t0, t0 + 0.35, 5.8, tv - 0.35);
  const { uc } = merdiven(B, W, { u0: sol, u1: sag, v0: tv, ust, alt: kot - 0.04, bas: 0.32, renk: ['#d3cabb', '#cbc2b3'], alin: '#a59d90' });
  for (const [a, b] of [[sol - 0.4, sol], [sag, sag + 0.4]]) { prizma(B, W, [[tv - 0.35, kot - 0.6], [tv + 2, kot - 0.6], [tv + 2, ust + 0.32], [tv - 0.35, ust + 0.32]], a, b, TAS, { tip: TIP.TAS, ust: KAP }); B.engel.push([...W((a + b) / 2, tv - 0.3), ...W((a + b) / 2, tv + 1.9), 0.2]); }
  // rampa: üst kol merdivenin yanından sola iner, sahanlıkta döner, alt kol merdivene doğru avluya iner
  { const X = cerceve(W(0, tv), -65.3 + 90), ara = (ust + kot) / 2, uB = -6, uC = -7.5, uE = uA - 1.9, v1 = 1.35, v2 = 2.75, z = B.Y(...W(uE, tv + 2)) + 0.03, o = { tip: TIP.TAS, ust: '#aaa398' }; // X: +v, −u yönü; u' = v − tv
    prizma(B, X, [[-uA, kot - 0.7], [-uB, kot - 0.7], [-uB, ara], [-uA, ust]], 0.01, v1, TAS, o); prizma(B, X, [[-uB, kot - 0.9], [-uC, kot - 0.9], [-uC, ara], [-uB, ara]], 0.01, v2, TAS, o); prizma(B, X, [[-uE, kot - 0.9], [-uB, kot - 0.9], [-uB, ara], [-uE, z]], v1, v2, TAS, o);
    yuruAlan(B, W, [uC, tv, uA, tv + v2], (u, v) => (u < uB ? ara : v > tv + v1 && u > uE ? null : v < tv + v1 ? ara + ((ust - ara) * (u - uB)) / (uA - uB) : ara + ((z - ara) * (u - uB)) / (uE - uB)));
    const Q = (u, v, h) => q(u, tv + v, h), R = { renk: '#8d9396', adim: 1.6 }; korkuluk(B, [Q(uA, v1, ust), Q(uB, v1, ara)], R); korkuluk(B, [Q(uB, 0.06, ara), Q(uC, 0.06, ara), Q(uC, v2 - 0.06, ara), Q(uB, v2 - 0.06, ara), Q(uE, v2 - 0.06, z)], R); }
  // saçak: sekiz ayak (uçtakiler düz), açık renk tavan, kiremit rengi alın; ortasında yükselen tabela
  { const s0 = -5.2, s1 = 13.3, a = ust + 3.3, m = W((s0 + s1) / 2, 9), F = yuz(W(s0, 12.3), W(s1, 12.3)); B.kutu(...m, (s1 - s0) / 2, 3.3, a, a + 1.12, TABELA, { U: W.U, ustRenk: '#a9a498' }); cokgen(B, [q(s0, 5.7, a - 0.01), q(s1, 5.7, a - 0.01), q(s1, 12.3, a - 0.01), q(s0, 12.3, a - 0.01)], '#ddd4c4', ALT);
    for (const K of [F, yuz(W(s1, 12.3), W(s1, 7)), yuz(W(s0, 7), W(s0, 12.3))]) parca(B, K, 0, K.L, a - 0.02, a + 0.09, '#8a4436', 0.03); B.kutu(...W(3.7, 12.1), 1.65, 0.2, a + 1.1, a + 1.62, TABELA, { U: W.U });
    for (let i = 0; i < 8; i++) { const u = -4.75 + i * 2.51, p = W(u, 11.35); if (i % 7) B.boru([p[0], ust, p[1]], [p[0], a, p[1]], 0.36, SUTUN, { m: B.mobil ? 6 : 14 }); else B.kutu(...p, 0.16, 0.62, ust, a, SUTUN, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.36]); }
    B.lamba.push([m[0], a - 0.1, m[1]]); for (const u of [0.5, 7]) B.kutu(...W(u, 10), 0.6, 0.16, a - 0.07, a - 0.02, '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); YUZ = { F, a }; }
  { const p = W(-6.6, 17.6); bayrak(B, p, 9, 1.05, 0.5); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); const m = W(-2.6, 16.6), z = B.Y(...m); B.kutu(...m, 0.5, 0.4, z - 0.3, z + 0.25, '#dcdad4', { U: W.U }); B.kutu(...m, 0.34, 0.27, z + 0.25, z + 1.75, '#e6e4de', { U: W.U }); B.engel.push([...m, m[0] + 0.01, m[1], 0.5]); } // direk ve beyaz mermer kaide
}

// spor salonu: koyu gövde, beyaz sac beşik çatı; avlu ve doğu yanında kiremit çatılı alçak ekler
function salon(B) {
  const z = Math.max(...TABAN.salon.map((p) => B.Y(...p))) + 0.1, h = 7.6, L = duvarlar(B, TABAN.salon, z, h, '#6f5145', { borusuz: true }); besik(B, TABAN.salon, z + h, 1.7, '#e9ecec', '#dfe3e3', { sacak: 0.35, duvar: '#6f5145' }); L.forEach((F, i) => { parca(B, F, 0, F.L, z - 0.9, z + 0.6, '#5f463c', 0.02); parca(B, F, 0, F.L, z + h - 0.75, z + h, '#e4e6e4', 0.03, TIP.SAC); if (i !== 1) izgara(B, F, { kat: 1, kh: h, n: 6, P: F.L / 6, pay: 0, w: 2.4, h: 1.2, alt: 5.1, stil: 1, cerceve: '#cfd3d3', sove: '#6f5145' }); });
  for (const [ad, r, yuk, n] of [['salonek1', EK1, 3.5, 8], ['salonek2', EK2, 3.3, 3]]) { const K = duvarlar(B, TABAN[ad], z, yuk, '#dfd0b6', { borusuz: true }), on = ad === 'salonek1' ? 1 : 0; K.forEach((F, i) => { parca(B, F, 0, F.L, z - 0.9, z + 0.58, '#b59a84', 0.03); if (i === on) { izgara(B, F, { kat: 1, kh: yuk, n, P: F.L / n, pay: 0, w: 1.3, h: 1.3, alt: 1.2, stil: 1, sove: BEYAZ, atla: (s) => ad === 'salonek1' && Math.abs(s - F.L / 2) < 2 }); if (on) camKapi(B, F, F.L / 2 - 0.95, F.L / 2 + 0.95, z, z + 2.4, { cerceve: '#8f9698' }); } });
    // tek eğimli çatı: gövdeye dayanır, dışa iner
    const [a, b, c, d] = r, q = (u, v, y) => { const w = S(u, v); return [w[0], y, w[1]]; }, e = 0.5, t0 = z + yuk, t1 = t0 + 1.35, N = on ? [q(a, b - e, t1), q(a, d + e, t1), q(c + e, d + e, t0), q(c + e, b - e, t0)] : [q(a - e, b, t1), q(c + e, b, t1), q(c + e, d + e, t0), q(a - e, d + e, t0)]; cokgen(B, N, DAM, UST, TIP.SAC); cokgen(B, N.map((p) => [p[0], p[1] - 0.16, p[2]]), SACAK, ALT, TIP.PVC); const E = [N[2], N[3]].map((p) => [p[0], p[2]]), Fk = yuz(...(on ? [E[0], E[1]] : [E[1], E[0]])); parca(B, Fk, 0, Fk.L, t0 - 0.2, t0 + 0.02, SACAK, 0, TIP.METAL);
    for (const [p0, p1, dis] of on ? [[[a, b], [c, b], [-S.V[0], 0, -S.V[1]]], [[a, d], [c, d], [S.V[0], 0, S.V[1]]]] : [[[a, b], [a, d], [-S.U[0], 0, -S.U[1]]], [[c, b], [c, d], [S.U[0], 0, S.U[1]]]]) cokgen(B, [q(...p0, t0 - 0.05), q(...p1, t0 - 0.05), q(...p0, t1 - 0.05)], '#dfd0b6', dis); }
}

function avlu(B) {
  salon(B); const D = { h: 1.7, dh: 0.75, duvar: '#a89f90', ust: '#bab2a4', demir: '#4c5451', adim: 3.2, ince: false }; tel(B, [G(3.6, 0), KAMPUS[1], ...KAMPUS.slice(2, 7), [-3150.8, -330.8]], D); tel(B, [[-3155.6, -332.9], KAMPUS[7], KAMPUS[8], KAMPUS[0], G(-3.6, 0)], D);
  for (const p of [G(-3.4, 0), G(3.4, 0), [-3150.9, -330.8], [-3155.4, -332.8]]) { const y = B.Y(...p); B.kutu(...p, 0.3, 0.3, y - 0.4, y + 2.1, '#b3805f', { U: G.U, ustRenk: '#c9c0b0' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.33]); } kanat(B, G(-3.1, -0.3), G(-3.25, -3.2)); kanat(B, G(3.1, -0.3), G(3.05, -3.2)); for (const [a, b] of [[[-3151.2, -330.9], [-3153.1, -331.8]], [[-3155.1, -332.7], [-3153.2, -331.8]]]) kanat(B, a, b);
  kulube(B, cerceve([-3188.7, -235.6], 27.1), [-1.8, -1.6, 1.8, 1.6], { duvar: '#dfd0b6', dam: DAM, sacak: SACAK, kapi: 3, pencere: [0, 2] }); rampa(B, G, RAMPA); for (const [u, v, h] of LADIN) ladin(B, G(u, v), h);
  if (B.mobil) return; const c = '#dcdad2'; for (const p of [[-3158.4, -264.6], [-3150.9, -261.4]]) daire(B, p, 4.2, c, { ic: 4.05, e: 0.05 }); const k = (a, b) => serit(B, [a, b].map((p) => W(...p)), 0.1, c, 0.05); k([-14, 24], [16, 24]); k([-14, 40], [16, 40]); k([-14, 24], [-14, 40]); k([16, 24], [16, 40]); k([1, 24], [1, 40]); // avludaki oyun çizgileri
}
const levhalar = ({ F, a }) => [
  { F, s: [0.05, F.L - 0.05], y: [a + 0.1, a + 1.1], o: 0.03, px: [2048, 112], ciz: (g, w, h) => { dolgu(g, TABELA, 0, 0, w, h); for (const [d, r] of [[3, '#4f3a35'], [0, '#7fa0bd']]) yazi(g, 'HAYRETTİN ATMACA ANADOLU LİSESİ', w / 2 + d, h / 2 + 5 + d, 98, r, { en: w - 110, ara: 13 }); } },
  { F, s: [7.4, 10.4], y: [a + 1.1, a + 1.62], o: 0.03, px: [360, 62], ciz: (g, w, h) => { dolgu(g, TABELA, 0, 0, w, h); yazi(g, 'T.C.', w / 2, 17, 26, '#4a332c', { ara: 6 }); yazi(g, 'MEB', w / 2, 46, 26, '#4a332c', { ara: 14 }); } },
];
export const hatmacaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_hatmaca', [['yapi', O, yapi], ['avlu', [-3172, -250], avlu]], zemin, mobil); return levhaKur(R, 'merkez_hatmaca', O, zemin, levhalar(YUZ), { mobil, en: 2048, boy: 256 }); };
export const HATMACA_OLCU = { TABAN, YURU: [[G(-0.4, -44), W(6.5, 24), W(6.5, 8.5)], [W(1.5, 18), W(1.5, 14.25), W(-6.7, 14.25), W(-6.7, 12.9), W(1.5, 12.9), W(1.5, 10)]] };
