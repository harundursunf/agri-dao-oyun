// Atatürk İlkokulu (Ağrı Merkez, Bahçelievler Mahallesi, 368. Sokak): üç katlı bantlı blok, arkasında yarım kat kaymış dört katlı ikinci blok (kodla çizim).
//   ATATURK_YER | ataturkVeri(sehir): dunyaKur'dan önce | ataturkBos(x, z) | ataturkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun kendi sitesindeki iki fotoğraf (iletisim/kurumlar/foto-merkez/okul2: ataturk-ilk-1.jpg 2024-06, ataturk-ilk-2.jpg 2022-03); yer, taban, çatı, avlu, duvar ve kapı uydudan (±2 m).
//   1. fotoğraf güney avlusundan çekilmiş: solda önde pembe apartman, arkasında kalkanlı bordo apartman uyduyla tutuyor; tabela, bantlar, pencere ritmi, taş korkuluk, arkadaki bloğun kat kotları ve mahyası ondan.
//   2. fotoğraf arkadaki bloğun üst katından avluya bakıyor: merdiven, avlu kapısı, mavi duvar, doğudaki komşu yapı ondan.
// TAHMİN: arkadaki bloğun güney yüzünün doğu yarısı, iki bloğun batı, doğu ve kuzey yüzleri (fotoğrafı yok), iki blok arasındaki girintinin eni, bej duvarın arkasındaki dolgu, avlu kapısının ayakları.
//   Tabelada iki sözcük seçiliyor ama harfler okunmuyor: yazı Bakanlıktaki okul adı.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, kemerDolu, tel, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
const S = cerceve([72, -565], 22.5); // u doğu-güneydoğuya, v avluya (güney-güneybatıya)
const BATI = [[-3, 2.7], [20.8, 2.7], [20.8, -3.6], [16.5, -3.6], [16.5, -12.2], [-3, -12.2]], DOGU = [[16.5, -3.6], [23.5, -3.6], [23.5, -1], [48, -1], [48, -15], [16.5, -15]]; // iki bloğun arasında saçağın altında kalan girinti
const SAH = [9.9, 2.7, 16, 7.3]; // kapı sahanlığı; merdiven doğuya iner
const TABAN = { bati: BATI.map((q) => S(...q)), dogu: DOGU.map((q) => S(...q)), terasgiris: dunya(S, SAH) };
const G = cerceve([68.5, -527.2], 37); // avlu kapısı; +v dışarıya, sokağa
const SOKAK = [[44.4, -548.6], [47.5, -543.8], [56.2, -538.4], [62, -533.4], G(-2.7, 0)], SOKAK2 = [G(2.7, 0), [77.5, -520.5], [84.6, -515.3]], DUVAR = [[84.6, -515.3], [87, -518], [98.3, -540], [101, -546], [102.6, -552.6]], BATIDUVAR = [[59.1, -585.5], [44.4, -548.6]];
const KAMPUS = [...SOKAK, ...SOKAK2, ...DUVAR.slice(1, 4), [103.6, -550.4], [118.4, -545], [125.2, -560.8], S(48.6, -17.6), S(15, -17.6), S(-4, -17), [73.2, -584], [59.1, -585.5]];
const AVLU = [[59.5, -583.5], [66, -583], [69.6, -574], [69, -567], [101.6, -553.5], [99.4, -544.5], [97.4, -540.2], [86.6, -519.4], [84.2, -517], [77.5, -521.6], [68, -527.6], [63, -532], [56.6, -537.2], [51.5, -541.2], [46.4, -546.8]];
const YOL = [G(0, 5), G(0, 0), G(0, -2.6)];
const AGAC = [[54.2, -541.4, 0, 9.5], [51, -546.6, 0, 6], [62.6, -535, 0, 6.5], [78.6, -522, 0, 4.4], [98.2, -536.6, 0, 6.5], [96, -531.6, 2, 5], [93.4, -526.4, 0, 7.5], [90.4, -520.6, 0, 6.5]];
export const ATATURK_YER = [{ x: 84, z: -551, r: 52 }];
export const ataturkBos = (x, z) => x > 43 && x < 127 && z > -587 && z < -514 && icinde(x, z, KAMPUS);
export function ataturkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezAtaturk) return 0; const n = yerAc(sehir, 'ataturk', TABAN); duvarAyikla(sehir, ataturkBos); duvarKes(sehir, ataturkBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.2, 'servis', { kose: 1.2 }); sehir.merkezAtaturk = true; return n;
}

const YUZ = {}; // tabelanın yeri: çizimden sonra levhaKur okur
const PEMBE = '#b49a8e', KREM = '#dcd4ca', DAM = '#8c4b4d', SACAK = '#5e3638', TAVAN = '#a08c82', MAVI = '#6b95a6';
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const H1 = 9.65, H2 = 12.2, KOT = 0.85, KOT2 = -0.25; // yerden saçak altları; KOT, KOT2: iki bloğun pencere düzeninin başladığı kot (arkadaki yarım kat kayık)
const pen = { kh: 3.1, P: 2.1575, w: 1.2, h: 1.4, alt: 0.9, stil: 1, sove: '#cdbab0' };

// beşik çatı: r saçaklı dikdörtgen, mahya v = vr boyunca; taşan: güney yamacın doğuya uzayan parçası [u, v]
function besik(B, { q, y }, [u0, v0, u1, v1], vr, Y, R, tasan = null) {
  const e = tasan?.[0] ?? u1, kot = (v) => Y + (v > vr ? ((v1 - v) / (v1 - vr)) * R : ((v - v0) / (vr - v0)) * R), n = (u, v, d = 0) => q(u, v, kot(v) + d), yon = (s) => [S.U[0] * s, 0, S.U[1] * s];
  cokgen(B, [n(u0, v1), n(u1, v1), n(u1, vr), n(u0, vr)], DAM, UST, TIP.SAC); cokgen(B, [n(u1, v0), n(u0, v0), n(u0, vr), n(u1, vr)], DAM, UST, TIP.SAC);
  cokgen(B, [q(u0, v1, Y - 0.24), q(e, v1, Y - 0.24), q(e, v1 - 0.55, Y - 0.24), q(u0, v1 - 0.55, Y - 0.24)], TAVAN, ALT, TIP.PVC); cokgen(B, [q(u0, v0, Y - 0.24), q(u1, v0, Y - 0.24), q(u1, v0 + 0.55, Y - 0.24), q(u0, v0 + 0.55, Y - 0.24)], TAVAN, ALT, TIP.PVC);
  parca(B, yuz(S(u0, v1), S(e, v1)), 0, e - u0, y(Y - 0.24), y(Y), SACAK, 0, TIP.METAL); parca(B, yuz(S(u1, v0), S(u0, v0)), 0, u1 - u0, y(Y - 0.24), y(Y), SACAK, 0, TIP.METAL);
  const kenar = (u, s, a, b) => { cokgen(B, [n(u, a, -0.24), n(u, b, -0.24), n(u, b), n(u, a)], SACAK, yon(s), TIP.METAL); cokgen(B, [n(u, a, -0.24), n(u, b, -0.24), n(u - s * 0.52, b, -0.24), n(u - s * 0.52, a, -0.24)], TAVAN, ALT, TIP.PVC); };
  kenar(u0, -1, v1, vr); kenar(u0, -1, vr, v0);
  if (tasan) { const v = tasan[1]; cokgen(B, [n(u1, v1), n(e, v1), n(e, v), n(u1, v)], DAM, UST, TIP.SAC); kenar(e, 1, v1, v); } else { kenar(u1, 1, v1, vr); kenar(u1, 1, vr, v0); }
  // kalkan duvarı: saçak altından çatıya kadar
  return (u, s, a, b, alt) => { const N = [q(u, a, alt), q(u, b, alt), n(u, b, -0.02)]; if (a > vr && b < vr) N.push(n(u, vr, -0.02)); N.push(n(u, a, -0.02)); cokgen(B, N, PEMBE, yon(s)); };
}

function okul(B) {
  const yer = B.Y(...S(10, 5)), y = (h) => yer + h, q = (u, v, h) => { const w = S(u, v); return [w[0], y(h), w[1]]; }, K = { q, y };
  // ---- öndeki blok: üç kat, iki geniş krem bant, çift çift on pencere ----
  { const L = duvarlar(B, TABAN.bati, y(KOT), H1 - KOT, PEMBE, { borusuz: true }), [on, yan, , , arka, bati] = L, kat = [1, 2].map((k) => KOT + k * pen.kh + pen.alt);
    izgara(B, on, { ...pen, kat: 3, n: 5, P: 4.315, pay: 1.49 - 4.315 / 2, atla: (s, k) => !k }); const cift = [3.405, 7.72, 12.035, 16.35, 20.665];
    for (const s of cift) for (const h of kat) tekPencere(B, on, s, y(h), pen.w, pen.h, { stil: 1, sove: pen.sove });
    izgara(B, arka, { ...pen, kat: 3, n: 8, pay: (arka.L - 8 * pen.P) / 2 }); izgara(B, bati, { ...pen, kat: 3, n: 1, pay: bati.L / 2 - pen.P / 2, atla: (s, k) => !k });
    for (const F of [on, yan, arka, bati]) { parca(B, F, 0, F.L, y(-1), y(KOT + 0.58), PEMBE, 0.012); parca(B, F, 0, F.L, y(3.4), y(4.76), KREM, 0.05); parca(B, F, 0, F.L, y(6.32), y(7.86), KREM, 0.035); if (!B.mobil) parca(B, F, 0, F.L, y(3.33), y(3.41), '#8e7a70', 0.02); }
    if (!B.mobil) for (const s of [1.49, 3.405, 5.805, 7.72, 10.12, 12.035, 14.435, 16.35, 18.75, 20.665]) for (const h of kat) { parca(B, on, s - pen.w / 2, s + pen.w / 2, y(h + 0.4), y(h + 0.45), '#e6e4de', 0.05); parca(B, on, s - pen.w / 2 - 0.12, s + pen.w / 2 + 0.12, y(h - 0.09), y(h), '#6d625d', 0.118); } // doğramanın alt kaydı, koyu denizlik
    for (const s of [2.55, 7, 11.2]) { parca(B, on, s - 1.13, s + 1.13, y(1.94), y(3.26), '#4b4543', 0.02); camKapi(B, on, s - 1.07, s + 1.07, y(2), y(3.2), { cerceve: '#8f8b86', kanat: 0.72, o: 0.04 }); } // zemin katın üç gözlü pencereleri
    // giriş: karanlık, geniş açıklık
    parca(B, on, 13.72, 17.32, y(1.28), y(3.4), '#262120', 0.03); camKapi(B, on, 13.95, 17.1, y(1.32), y(3.3), { cerceve: '#3a3432', kanat: 0.79, o: 0.045 }); B.lamba.push(q(12.6, 3.2, 3.3)); YUZ.on = { F: on, y };
    const kalkan = besik(B, K, [-3.5, -12.7, 16.5, 3.2], -3, H1 + 0.1, 3.4, [21.3, -0.9]); kalkan(-3, -1, 2.7, -12.2, H1 - 0.02); kalkan(20.8, 1, 2.7, -0.9, H1 - 0.02); cokgen(B, [q(20.8, -0.9, H1), q(20.8, -3.6, H1), q(20.8, -3.6, H2), q(20.8, -0.9, H2 - 0.6)], PEMBE, [S.U[0], 0, S.U[1]]); }
  // ---- arkadaki blok: dört kat, öndekinden yarım kat kayık; girintide küçük pencereler, altında avlu kotunda kapı ----
  { const L = duvarlar(B, TABAN.dogu, y(KOT2), H2 - KOT2, PEMBE, { borusuz: true }), [ic, , on, dogu, arka, bati] = L; L.forEach((F) => parca(B, F, 0, F.L, y(-1), y(KOT2 + 0.58), PEMBE, 0.012));
    izgara(B, on, { ...pen, kat: 4, n: 11, pay: (on.L - 11 * pen.P) / 2 }); izgara(B, arka, { ...pen, kat: 4, n: 13, pay: (arka.L - 13 * pen.P) / 2 }); izgara(B, dogu, { ...pen, kat: 4, n: 1, pay: dogu.L / 2 - pen.P / 2, atla: (s, k) => !k });
    if (!B.mobil) for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) { const s = (on.L - 11 * pen.P) / 2 + (i + 0.5) * pen.P, h = KOT2 + k * pen.kh + pen.alt; parca(B, on, s - pen.w / 2, s + pen.w / 2, y(h + 0.4), y(h + 0.45), '#e6e4de', 0.05); parca(B, on, s - pen.w / 2 - 0.12, s + pen.w / 2 + 0.12, y(h - 0.09), y(h), '#6d625d', 0.118); }
    for (const s of [4.95, 6.25]) for (const h of [3.85, 6.95, 10.05]) { tekPencere(B, ic, s, y(h), 1.05, 1.1, { stil: 1, sove: pen.sove }); if (!B.mobil) parca(B, ic, s - 0.65, s + 0.65, y(h - 0.09), y(h), '#6d625d', 0.118); }
    camKapi(B, ic, 4.75, 6.65, y(0.04), y(2.24), { cerceve: '#4a4543', kanat: 0.95 });
    const kalkan = besik(B, K, [16, -15.5, 48.5, -0.5], -6.2, H2 + 0.1, 2.55); kalkan(48, 1, -1, -15, H2 - 0.02); kalkan(16.5, -1, -3.6, -15, H2 - 0.02); cokgen(B, [q(16, -0.9, H2 - 0.14), q(23.5, -0.9, H2 - 0.14), q(23.5, -3.6, H2 - 0.14), q(16, -3.6, H2 - 0.14)], TAVAN, ALT, TIP.PVC); B.kutu(...S(22, -10.6), 0.45, 0.45, y(H2 + 0.8), y(H2 + 2.9), '#8a7a72', { U: S.U, ustRenk: '#4e4744' }); }
  // ---- giriş merdiveni: sahanlıktan doğuya iner; sokağa bakan yanı moloz taş, üstü mermer ----
  { const T = 1.3, [a, b, c, d] = SAH, X = cerceve(S(c, d + 0.35), 22.5 - 90), z = B.Y(...S(19, 6)), TAS = '#a9a294', KAPAK = '#b9b8b2', kutu = (u0, v0, u1, v1, h0, h1, r, o) => B.kutu(...S((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), r, { U: S.U, ...o }), cizgi = (p, r, k) => B.engel.push([...S(...p), ...S(...r), k]);
    cokgen(B, [q(a, b, T), q(c, b, T), q(c, d, T), q(a, d, T)], '#ac9a88', UST, TIP.MERMER); yuruAlan(B, S, [a, b - 0.02, c + 0.02, d], y(T)); merdiven(B, X, { u0: 0.35, u1: 3.05, v0: 0, ust: y(T), alt: z, bas: 0.33, renk: ['#b7a28e', '#a99580'], alin: '#826e5e' });
    prizma(B, X, [[a - c, z - 0.5], [4.6, z - 0.5], [4.6, z + 0.55], [0.4, y(1.93)], [a - c, y(1.93)]], 0, 0.35, TAS, { tip: TIP.TAS, ust: KAPAK }); prizma(B, X, [[-0.3, z - 0.5], [3, z - 0.5], [3, z + 0.5], [0.4, y(1.88)], [-0.3, y(1.88)]], 3.05, 3.4, '#a3907c', { ust: KAPAK });
    kutu(c - 0.3, b, c, d + 0.35 - 3.4, -0.6, 1.88, '#a3907c', { ustRenk: KAPAK }); prizma(B, S, [[b, z - 0.5], [d, z - 0.5], [d, y(1.93)], [b, y(1.93)]], a, a + 0.3, TAS, { tip: TIP.TAS, ust: KAPAK });
    cizgi([a, d + 0.17], [20.5, d + 0.17], 0.18); cizgi([c - 0.15, 4.42], [18.9, 4.42], 0.18); cizgi([c - 0.15, b], [c - 0.15, 4.42], 0.16); cizgi([a + 0.15, b], [a + 0.15, d], 0.16);
    { const F = yuz(S(a, d + 0.35), S(20.6, d + 0.35)); kemerDolu(B, F, [[0, z - 0.4], [10.7, z - 0.4], [10.7, z + 0.55], [6.5, y(1.93)], [0, y(1.93)]], TAS, 0.012, TIP.TAS); parca(B, yuz(S(a, b), S(a, d + 0.35)), 0, d + 0.35 - b, y(-0.6), y(1.93), TAS, 0.012, TIP.TAS); } // moloz taşın dokusu
    // soldaki bej duvar ve arkasındaki dolgu
    kutu(-1.4, 5.38, a, 5.62, -0.6, 1.45, '#cfc3b1', { ustRenk: '#a89c8b' }); kutu(-1.4, b, -1.16, 5.4, -0.6, 1.45, '#cfc3b1', { ustRenk: '#a89c8b' }); cokgen(B, [q(-1.2, b, 1.2), q(a, b, 1.2), q(a, 5.4, 1.2), q(-1.2, 5.4, 1.2)], '#847c6b', UST); cizgi([-1.3, 5.5], [a, 5.5], 0.14); cizgi([-1.28, b], [-1.28, 5.5], 0.14);
    // merdivenin önündeki asfalt cep, mavi beyaz boyalı bordürü
    { const n = B.mobil ? 1 : 3, g = 3.85 / n; for (let i = 0; i < n; i++) { const u0 = 18.35 + g * i, N = [[u0, 4], [u0 + g, 4], [u0 + g, 7.25], [u0, 7.25]].map(([u, v]) => { const w = S(u, v); return [w[0], B.Y(...w) + 0.02, w[1]]; }); cokgen(B, N, '#4d4d4e', UST); } const m = B.mobil ? 2 : 4; for (let i = 0; i < m; i++) { const l = 4 / m, w = S(22.3, 3.6 + l * (i + 0.5)), h = B.Y(...w); B.kutu(...w, 0.09, l / 2, h - 0.3, h + 0.13, i % 2 ? '#d9d9d4' : MAVI, { U: S.U }); } } }
  { const p = S(7.2, 6.5); bayrak(B, p, 6.4, 0.95, 0.5); nokta(B, p, 0.6); }
}

// ================= avlu duvarı, kapı =================
function avlu(B) {
  const T = { duvar: MAVI, ust: '#8fb3bf', dh: 1.05, h: 0, kal: 0.22 }; tel(B, SOKAK, T); tel(B, SOKAK2, T); tel(B, DUVAR, T); tel(B, BATIDUVAR, { ...T, dh: 1.2 });
  for (const s of [-2.85, 2.85]) { const p = G(s, 0), z = B.Y(...p); B.kutu(...p, 0.2, 0.2, z - 0.4, z + 1.7, MAVI, { U: G.U }); B.kutu(...p, 0.25, 0.25, z + 1.7, z + 1.78, '#dcdcd6', { U: G.U, alt: true }); nokta(B, p, 0.2); }
  rampa(B, G, [-2.1, 2.1, -2.4, -4.7, -9.6]);
}
const levhalar = () => { const { F, y } = YUZ.on; return [
  { F, s: [13.83, 16.93], y: [y(3.48), y(4.17)], o: 0.1, px: [512, 114], ciz: (g, w, h) => { dolgu(g, '#5f9dbb', 0, 0, w, h); dolgu(g, '#e9ecec', 12, 12, w - 24, h - 24); yazi(g, 'ATATÜRK İLKOKULU', w / 2, h / 2 + 3, 56, '#33505f', { en: w - 60, kalin: 700 }); } },
]; };
export const ataturkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_ataturk', [['okul', S(20, -4), (B) => { okul(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_ataturk', S(20, -4), zemin, levhalar(), { mobil, boy: 512 }); };
export const ATATURK_OLCU = { TABAN, YURU: [[G(0, -5), G(0, -11), S(22.6, 10), S(21.4, 6), S(18, 6), S(13, 5.2), S(12.7, 3)], [S(24, 8), S(22.6, 1), S(22.2, -3.2)]] };
