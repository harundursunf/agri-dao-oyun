// Soma 13 Mayıs Madencileri İlkokulu (Ağrı Merkez, 100. Yıl Mahallesi, 1292. sokak): sarı duvarlı üç katlı uzun yapı; turuncu kuşaklar, solda iki turuncu pano, 2,5 m yukarıdaki kapıya çıkan geniş merdiven ve taş duvarlı rampa (kodla çizim).
//   SOMA_YER | somaVeri(sehir): dunyaKur'dan önce | somaBos(x, z) | somaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe okulun sitesindeki fotoğraftan (2015-11, iletisim/kurumlar/foto-merkez/okul2/soma-ilk-1.jpg; soma13mayismadencileriilkokulu.meb.k12.tr). Yer, taban, çatı, avlu, duvar ve sokak kapısı uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: uydudan ölçülen 33,8 m'lik ön yüzle fotoğraf ortalama 0,9 piksel sapmayla çözüldü (kat boyu 3,18 m, duvar 11,5 m); kapı saçağı, cephenin dibindeki çalılar ve çatının sol ucundaki yükselti uyduda da aynı yerde.
// TAHMİN: arka ve yan yüzlerin pencereleri (ön yüzün ikişerli düzeniyle), çatının eğimi, bahçe duvarının biçimi ve boyu, kapı kanatları. Tabeladaki amblem çizilmedi, yeri boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, kirma, parca, pano, cokgen, tekPencere, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, kemerDolu, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-2037.3, 3448], W = cerceve(O, -56.3), G = cerceve([-2073.7, 3523.4], 30), UST = [0, 1, 0]; // W: ön yüzün ortası, u sağa (kuzeydoğuya), v avluya; G: sokak kapısı, +v sokağa
const SARI = '#d2bb5c', TURUNCU = '#b87f35', CIZGI = '#e9e0c4', BEYAZ = '#eeece5', DAM = '#853c36', ALIN = '#6b3a2b', TAVAN = '#5d3a2c', TAS = '#77715f', DERZ = '#3b372f', BETON = '#a59d90', DEMIR = '#85898a', KOYU = '#2b2928', KILIT = '#8f8b80';
// yükseklikler avludan; S: pencerelerin dıştan dışa alt kotu, KE×BO çerçevesiyle pencere, ZE kapı eşiği
const H = 11.5, SA = 11.77, S = [3.57, 6.75, 9.93], KE = 1.28, BO = 1.5, ZE = 2.5, TASH = 0.78, BAS = -16.9, u = (s) => BAS + s; // s: ön yüzün sol ucundan metre
const PL = [[-16.9, 0], [16.9, 0], [16.9, -6.9], [20.9, -6.9], [20.9, -14.8], [16.9, -14.8], [16.9, -17], [-16.9, -17]];
const CIFT = 1.604, ADIM = 3.72; // ikişerli pencereler: çiftin içi, çiftten çifte
const RA = { v: 1.3, d: 2.85, s0: -1.5, s1: 0.4, uc: 7.3, h: 1.42 }, KAPI = [7.7, 11.13], SAH = 1.5; // rampa: üst kol 0–v, alt kol v–d; s0–s1 dönüş sahanlığı
const TABAN = { ana: PL.map((q) => W(...q)), terasmerdiven: dunya(W, [u(RA.s0) - 0.3, 0, u(11.7), 5]) };
const GUNEY = [[-2106.8, 3504.3], G(-3.3, 0)], GUNEY2 = [G(3.3, 0), [-2059.4, 3531.7]], BATI = [[-2043.5, 3407.2], [-2067.4, 3444.2], [-2068.2, 3449.6], [-2075.2, 3458.7], [-2082, 3465.4], [-2093.6, 3483.4], [-2106.8, 3504.3]], KUZEY = [[-1997, 3438.9], [-2018, 3423.4], [-2043.5, 3407.2]];
// Turgut Özal İmam Hatip Ortaokulu ile ortak duvar (güneyden kuzeye); öbür dosya çizmez
export const SOMA_DOGU = [[-2059.4, 3531.7], [-2045.4, 3510.6], [-2031, 3490.4], [-2015.8, 3470]];
const KOMSU = [[-2015.8, 3470], [-2001.6, 3450], [-1997, 3438.9]], KAMPUS = [...GUNEY, ...GUNEY2, ...SOMA_DOGU.slice(1), ...KOMSU.slice(1), ...KUZEY.slice(1), ...BATI.slice(1, -1)];
const YOL = [G(0, 4.5), G(0, 0), G(0, -4)], ARA = [G(-3, 0.2), G(3, 0.2), [-2049, 3485], [-2040, 3479], [-2047, 3470], [-2055.5, 3479]]; // ARA: kapıdan avluya giden araba yolu
const AVLU = [[-2071, 3449], W(-10, -10), W(10, -10), [-2028, 3429.5], [-2013, 3436.5], [-2005.6, 3447], [-2022, 3471], [-2033, 3485.5], [-2041, 3480], [-2048, 3482.5], [-2054.5, 3474], [-2062, 3468], [-2075, 3460.4]];
export const SOMA_YER = [{ x: -2052, z: 3470, r: 72 }];
export const somaBos = (x, z) => x > -2108 && x < -1996 && z > 3406 && z < 3533 && icinde(x, z, KAMPUS);
export function somaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezSoma) return 0; const n = yerAc(sehir, 'soma', TABAN); duvarAyikla(sehir, somaBos); duvarKes(sehir, somaBos);
  // haritadaki servis yolu avludaki gerçek yolun 4 m doğusundan geçiyor: kaldırılır, kapıdan giren yol konur (kapıdan 4 m içeride biter, gerisi avlu zemini)
  sehir.yollar = sehir.yollar.filter((y) => !(y.s === 'servis' && y.p.length === 6 && Math.abs(y.p[4] + 2040.5) < 1 && Math.abs(y.p[5] - 3477.2) < 1)); yolEkle(sehir, YOL, 5, 'servis', { kose: 1.6 });
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(ARA), t: 'otopark' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.merkezSoma = true; return n;
}

let LEV = null; // tabelaların yeri: çizimden sonra levhaKur okur
const arac = (B) => { const z = B.Y(...W(0, 5)), y = (h) => z + h; return { y, q: (a, v, h) => { const w = W(a, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };
const ras = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t) - 0.5; };
// düzensiz taş kaplama: koyu derz üstünde köşeleri kaymış altıgenler; ust(s): o yerdeki üst kot (telefonda düz taş dokusu)
function tasOrgu(B, F, s0, s1, y0, ust, o, a = 0.56, b = 0.4) {
  const V = (i, j) => [s0 + i * a * 0.5 + ras(i, j, 1) * 0.2, y0 + j * b + (((i + j) & 1) ? 0 : 0.13) + ras(i, j, 2) * 0.13], kis = ([s, h]) => { const t = Math.max(s0, Math.min(s1, s)); return [t, Math.max(y0, Math.min(ust(t), h))]; }, tepe = Math.max(ust(s0), ust(s1));
  for (let j = 0; y0 + j * b < tepe; j++) for (let i = (j & 1) - 2; s0 + i * a * 0.5 < s1; i += 2) {
    const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]), en = Math.max(...N.map((p) => p[0])) - Math.min(...N.map((p) => p[0])), boy = Math.max(...N.map((p) => p[1])) - Math.min(...N.map((p) => p[1])); if (en < 0.09 || boy < 0.09) continue;
    cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.92, m[1] + (h - m[1]) * 0.91, o)), ['#7d7766', '#8d8471', '#6f6b5e', '#8a7960'][Math.floor((ras(i, j, 3) + 0.5) * 3.99)], F.n);
  }
}
// taş kaplı duvar yüzü: köşeleri N [s, y], üst kenarı ust(s)
const tasYuz = (B, F, N, ust, o = 0.02) => { const s = N.map((p) => p[0]); kemerDolu(B, F, N, B.mobil ? TAS : DERZ, o, B.mobil ? TIP.TAS : TIP.SIVA); if (!B.mobil) tasOrgu(B, F, Math.min(...s), Math.max(...s), Math.min(...N.map((p) => p[1])) + 0.45, (t) => ust(t) - 0.03, o + 0.012); };

// pencere: beyaz çerçeve, üstte tek parça vasistas, altta iki kanat; s orta, h dıştan dışa alt kot
function pen(B, F, s, y, h) {
  const a = s - KE / 2, b = s + KE / 2, o = 0.05, k = 0.12;
  if (B.mobil) { parca(B, F, a, b, y(h), y(h + BO), BEYAZ, 0.03); tekPencere(B, F, s, y(h + 0.1), KE - 2 * k, BO - 0.22, { stil: 1, o, sadeCam: true }); return; }
  tekPencere(B, F, s, y(h + 0.06), KE - 2 * k, 0.94, { stil: 1, o, sadeCam: true }); tekPencere(B, F, s, y(h + 0.96), KE - 2 * k, 0.5, { stil: 3, o: o + 0.004, sadeCam: true });
  for (const [c, d] of [[a, a + k], [b - k, b]]) parca(B, F, c, d, y(h + 0.06), y(h + BO), BEYAZ, 0.075); parca(B, F, a + k, b - k, y(h + BO - k), y(h + BO), BEYAZ, 0.075);
  parca(B, F, a - 0.03, b + 0.03, y(h), y(h + 0.08), BEYAZ, 0.12); cokgen(B, [F.P(a - 0.03, y(h + 0.08), 0.12), F.P(b + 0.03, y(h + 0.08), 0.12), F.P(b + 0.03, y(h + 0.08), 0), F.P(a - 0.03, y(h + 0.08), 0)], BEYAZ, UST);
}
const bodrum = (B, F, s, y) => { parca(B, F, s - 0.595, s + 0.595, y(1.24), y(1.88), BEYAZ, 0.03); tekPencere(B, F, s, y(1.32), 1.02, 0.5, { stil: 1, o: 0.05, sadeCam: true }); };

function yapi(B) {
  const { y, q, ince } = arac(B), L = duvarlar(B, TABAN.ana, y(0), H, SARI, { borusuz: true }), on = L[0], kusak = (F, a, b, h0, h1) => { pano(B, F, a, b, y(h0), y(h1), TURUNCU, 0.012); for (const h of [h0, h1]) parca(B, F, a, b, y(h - 0.035), y(h + 0.035), CIZGI, 0.03); };
  L.forEach((F, i) => { // iki turuncu kuşak ve taş subasman bütün yüzlerde dolanır
    for (const [h0, h1] of [[8.86, 9.3], [5.73, 6.08]]) if (i) kusak(F, 0, F.L, h0, h1); else { kusak(F, 0, 2, h0, h1); kusak(F, 6.04, F.L, h0, h1); }
    const s0 = i ? 0 : KAPI[1] + 0.15; tasYuz(B, F, [[s0, y(-0.7)], [F.L, y(-0.7)], [F.L, y(TASH)], [s0, y(TASH)]], () => y(TASH), 0.03); if (ince) cokgen(B, [F.P(s0, y(TASH), 0.03), F.P(F.L, y(TASH), 0.03), F.P(F.L, y(TASH), 0), F.P(s0, y(TASH), 0)], '#8d8674', UST);
  });
  // ön yüz: yedi çift; kapının üstünde de sürer, zemin katta ilk çiftin yerinde kapı var
  for (let i = 0; i < 7; i++) for (const d of [0, CIFT]) for (const [k, h] of S.entries()) if (k || i) pen(B, on, 8.69 + i * ADIM + d, y, h); for (let i = 0; i < 7; i++) bodrum(B, on, 21.62 + i * 1.856, y);
  // öbür yüzler (TAHMİN): [yüz, çift sayısı, bodrum penceresi]
  for (const [i, n, bod] of [[1, 1, 1], [2, 1, 1], [3, 2, 1], [4, 1, 0], [6, 8, 1], [7, 4, 1]]) { const F = L[i], s0 = (F.L - (n - 1) * ADIM - CIFT) / 2; for (let k = 0; k < n; k++) { for (const d of [0, CIFT]) for (const h of S) pen(B, F, s0 + k * ADIM + d, y, h); if (bod) bodrum(B, F, s0 + k * ADIM + CIFT / 2, y); } }
  // panolar ve köşelerdeki beyaz iniş boruları
  for (const [h0, h1] of [[7.87, 10.25], [4.73, 7.06]]) { parca(B, on, 1.96, 6.08, y(h0 - 0.05), y(h1 + 0.05), CIZGI, 0.034); parca(B, on, 2.01, 6.03, y(h0), y(h1), TURUNCU, 0.044); }
  for (const [a, v] of [[-16.98, 0.1], [16.98, 0.1], [-16.98, -17.1], [16.98, -17.1], [20.98, -6.8]]) B.boru(q(a, v, 0.1), q(a, v, H), 0.075, BEYAZ, { m: ince ? 6 : 3 });
  // çatı: geniş kahverengi saçaklı kırma; sağda alçak kanat, solda kapının arkasındaki yükselti
  kirma(B, W, [-16.9, -17, 16.9, 0], y(SA), 0.7, 2.76, DAM, ALIN, TAVAN); kirma(B, W, [9, -14.8, 20.9, -6.9], y(SA + 0.012), 0.7, 1.39, DAM, ALIN, TAVAN);
  for (const [r, yk] of [[[-16.75, -10.7, -8, -4.9], 0.85], [[-11.5, -12.7, -5.6, -4.9], 0.86]]) { const P = dunya(W, r); P.forEach((a, i) => { const F = yuz(a, P[(i + 1) % 4]); parca(B, F, 0, F.L, y(H), y(14), SARI, 0); }); kirma(B, W, r, y(14.18), 0.5, yk, DAM, ALIN, TAVAN); }
  B.kutu(...W(10.7, -10.1), 0.36, 0.36, y(13), y(15.3), '#4c4340', { U: W.U, ustRenk: '#1f1b1a' }); // baca, çevresi uyduda isten kara
  if (ince) { const eg = 2.76 / 9.2, C = [10.7, -10.1], N = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, r = 1.1 + (ras(i, 3, 5) + 0.5) * 1.1, v = Math.min(-8.7, C[1] + r * Math.sin(a)); return [C[0] + r * Math.cos(a), v]; }); cokgen(B, N.map(([a, v]) => q(a, v, SA + (v + 17.7) * eg + 0.03)), '#41302d', UST, TIP.SAC); }
  giris(B, on);
}

function giris(B, on) {
  const { y, q, ince } = arac(B), a = u(KAPI[0]), b = u(KAPI[1]), zf = y(ZE), ALT = [0, -1, 0]; LEV = { on, y };
  // kapının üstündeki küçük kiremit rengi saçak
  { const [s0, s1, V, h] = [u(7.4), u(11.5), 1.95, 5.36], t = 0.75, on2 = yuz(W(s0, V), W(s1, V)); parca(B, on2, 0, on2.L, y(h - 0.25), y(h), '#5e3125', 0, TIP.METAL); for (const [e, f] of [[W(s0, 0), W(s0, V)], [W(s1, V), W(s1, 0)]]) { const F = yuz(e, f); parca(B, F, 0, F.L, y(h - 0.25), y(h), '#5e3125', 0, TIP.METAL); }
    cokgen(B, [q(s0, V, h), q(s1, V, h), q(s1 - t, 0, h + 0.6), q(s0 + t, 0, h + 0.6)], DAM, UST, TIP.SAC); cokgen(B, [q(s0, 0, h), q(s0, V, h), q(s0 + t, 0, h + 0.6)], DAM, UST, TIP.SAC); cokgen(B, [q(s1, V, h), q(s1, 0, h), q(s1 - t, 0, h + 0.6)], DAM, UST, TIP.SAC); cokgen(B, [q(s0, 0, h - 0.25), q(s1, 0, h - 0.25), q(s1, V, h - 0.25), q(s0, V, h - 0.25)], TAVAN, ALT); B.lamba.push(q((s0 + s1) / 2, 1, h - 0.3)); }
  // sahanlık ve krem taş basamaklar
  cokgen(B, [q(a, 0, ZE), q(b + 0.1, 0, ZE), q(b + 0.1, SAH, ZE), q(a, SAH, ZE)], '#b8aa94', UST, TIP.PVC); yuruAlan(B, W, [a - 0.05, -0.05, b + 0.1, SAH + 0.01], zf);
  const m = merdiven(B, W, { u0: a, u1: b + 0.1, v0: SAH, ust: zf, alt: B.Y(...W(u(9.4), 5.3)), h: 0.19, renk: ['#c9b79d', '#c0ae94'], alin: '#a3937b' }), son = m.uc + 0.3;
  for (const [c, d, r] of [[a - 0.14, a, TAS], [b + 0.1, b + 0.24, '#c3ad6a']]) { prizma(B, W, [[0, y(-0.5)], [son - 0.05, y(-0.5)], [son - 0.05, y(0.06)], [SAH, zf], [0, zf]], c, d, r, { ust: '#b3a28a' }); const g = (c + d) / 2; B.engel.push([...W(g, c < a ? SAH + 0.05 : 0), ...W(g, son - 0.2), 0.08]); }
  for (const [c, renk] of [[a + 0.06, KOYU], [b + 0.17, DEMIR]]) korkuluk(B, [q(c, c > a + 1 ? 0.05 : SAH, ZE), q(c, SAH + 0.02, ZE), q(c, son - 0.1, 0.1)].slice(c > a + 1 ? 0 : 1), { renk, h: 0.92, adim: ince ? 0.5 : 2, bar: [0.5, 0.97], engel: false });
  // rampa: kapının solundan başlar, taş duvarın arkasında sola çıkar, köşede dönüp cephe boyunca kapıya varır
  const kA = (s) => (s <= RA.s1 ? RA.h : RA.h * Math.max(0, (RA.uc - s) / (RA.uc - RA.s1))), kU = (s) => (s <= RA.s1 ? RA.h : RA.h + ((ZE - RA.h) * Math.min(1, (s - RA.s1) / (7.4 - RA.s1)))), bet = (s0, s1, v0, v1, k) => cokgen(B, [q(u(s0), v0, k(s0)), q(u(s1), v0, k(s1)), q(u(s1), v1, k(s1)), q(u(s0), v1, k(s0))], BETON, UST, TIP.PVC), { s0, s1, v: V, d: D, uc } = RA;
  bet(s0, s1, 0, D, () => RA.h); bet(s1, uc, V, D, kA); bet(s1, 7.4, 0, V, kU); bet(7.4, 7.72, 0, V, () => ZE);
  yuruAlan(B, W, [u(s0), -0.05, u(s1) + 0.02, D], y(RA.h)); yuruAlan(B, W, [u(s1), V, u(uc), D], (c) => y(kA(c - BAS))); yuruAlan(B, W, [u(s1), -0.05, u(7.72), V], (c) => y(kU(c - BAS)));
  // öndeki taş duvar (sola yükselir), sol başı ve üst kolun taş yüzü
  const ust = (s) => (s <= 0.4 ? 1.56 : 1.56 - (s - 0.4) * 0.173), k = 0.25, F1 = yuz(W(u(s0) - k, D + k), W(u(5.9), D + k)), g = (t) => s0 - k + t, U1 = (t) => y(ust(g(t))); const N1 = [[0, y(-0.5)], [F1.L, y(-0.5)], [F1.L, U1(F1.L)], [0.4 - s0 + k, y(1.56)], [0, y(1.56)]];
  tasYuz(B, F1, N1, U1); { const F = yuz(W(u(5.9), D), W(u(s0), D)), f = (t) => 5.9 - t; kemerDolu(B, F, [[0, y(-0.5)], [F.L, y(-0.5)], [F.L, y(1.56)], [f(0.4), y(1.56)], [0, y(ust(5.9))]], TAS, 0, TIP.TAS); } { const F = yuz(W(u(5.9), D + k), W(u(5.9), D)); parca(B, F, 0, k, y(-0.5), y(ust(5.9)), TAS, 0, TIP.TAS); }
  cokgen(B, [q(u(s0) - k, D, 1.56), q(u(0.4), D, 1.56), q(u(0.4), D + k, 1.56), q(u(s0) - k, D + k, 1.56)], BETON, UST, TIP.PVC); cokgen(B, [q(u(0.4), D, 1.56), q(u(5.9), D, ust(5.9)), q(u(5.9), D + k, ust(5.9)), q(u(0.4), D + k, 1.56)], BETON, UST, TIP.PVC);
  { const F = yuz(W(u(s0) - k, -0.02), W(u(s0) - k, D + k)); tasYuz(B, F, [[0, y(-0.5)], [F.L, y(-0.5)], [F.L, y(1.56)], [0, y(1.56)]], () => y(1.56)); const R = yuz(W(u(s0), D), W(u(s0), 0)); parca(B, R, 0, R.L, y(RA.h - 0.1), y(1.56), TAS, 0); cokgen(B, [q(u(s0) - k, 0, 1.56), q(u(s0), 0, 1.56), q(u(s0), D, 1.56), q(u(s0) - k, D, 1.56)], BETON, UST, TIP.PVC); const A = yuz(W(-16.9, 0), W(u(s0) - k, 0)); parca(B, A, 0, A.L, y(-0.5), y(1.56), TAS, 0, TIP.TAS); }
  { const F = yuz(W(u(s1), V), W(u(7.7), V)), f = (t) => y(kU(s1 + t)); tasYuz(B, F, [[0, y(-0.5)], [F.L, y(-0.5)], [F.L, f(F.L)], [0, f(0)]], f); }
  B.engel.push([...W(u(s0) - k / 2, 0), ...W(u(s0) - k / 2, D + k / 2), k / 2], [...W(u(s0) - k / 2, D + k / 2), ...W(u(5.9), D + k / 2), k / 2], [...W(u(1.6), V + 0.03), ...W(u(7.7), V + 0.03), 0.06]);
  korkuluk(B, [q(u(1.6), V - 0.04, kU(1.6)), q(u(7.62), V - 0.04, ZE)], { renk: DEMIR, h: 0.92, adim: 0.9, bar: [0.5, 0.97], engel: false });
  // kapının iki yanındaki projektör, zil ve hoparlör
  if (ince) for (const [s, o, x, h0, h1, r] of [[7.02, 0.16, 0.13, 4.86, 5.1, '#33302c'], [7.32, 0.12, 0.09, 4.78, 4.98, '#e4e0d4'], [11.75, 0.16, 0.13, 4.78, 5.02, '#3a3631'], [0.35, 0.25, 0.14, 5.5, 5.66, '#5a5a56']]) { const p = on.P(s, 0, o); B.kutu(p[0], p[2], x, 0.1, y(h0), y(h1), r, { U: on.d, alt: true }); }
}

function avlu(B) {
  const { y, q, ince } = arac(B), D = '#a49a8a', T = '#bdb4a4';
  for (const P of [BATI, KUZEY, SOMA_DOGU, KOMSU]) for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.45, 0.2, D, { ust: T });
  for (const P of [GUNEY, GUNEY2]) tel(B, P, { duvar: D, ust: T, dh: 0.8, h: 1.75, demir: '#4d5356', adim: 3, kal: 0.24 });
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b9ad99', { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2.1, g + 2.22, '#8f867b', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); }
  for (const s of [-1, 1]) kanat(B, G(s * 3.75, -0.32), G(s * 6.7, -0.45), { h: 1.7, demir: '#3d4346' }); rampa(B, G, [-2.5, 2.5, -3.8, -6.5, -11.5]);
  // kilit taşlı avlu; parçalar birbirine biner
  const yama = (...P) => B.yama(P, 0.03, KILIT, { adim: ince ? 8 : 14 }); yama(W(-17.4, 0.5), W(17.4, 0.5), [-2006, 3447.2], [-2033, 3485.2]); yama(W(17, 0.8), [-2028, 3429.8], [-2013, 3436.8], [-2005.8, 3447.4]); yama(W(-17, 0.5), [-2033, 3485.4], [-2041, 3480], [-2054, 3474]); yama(W(-17, 1), [-2054, 3474], [-2062, 3468], W(-17, -8)); yama(G(-2.7, -11), G(2.7, -11), [-2045, 3478], [-2052.6, 3474.4]);
  // ince bayrak direği ve sarkan bayrak; cephenin dibindeki kuru çalılar
  { const w = W(u(13.2), 2.6), g = y(0); B.boru([w[0], g - 0.3, w[1]], [w[0], g + 6.2, w[1]], 0.04, '#d4d6d6', { G: B.M, r2: 0.03 }); B.kutu(...w, 0.2, 0.2, g - 0.3, g + 0.06, '#b0aa9f', { U: W.U }); B.engel.push([...w, w[0] + 0.01, w[1], 0.12]);
    for (const [s0, s1, v0, v1] of [[0.03, 0.14, 0, 0.09], [0.14, 0.24, 0.09, -0.02], [0.24, 0.33, -0.02, 0.07]]) { const p = [[s0, v0], [s1, v1]].map(([s, v]) => W(u(13.2) + s, 2.6 + v)), al = 0.25 + s1 * 0.6; for (const n of [1, -1]) B.A.cok([[p[0][0], g + 6 - 1.05 + al * 0.3, p[0][1]], [p[1][0], g + 6 - 1.05 + al * 0.3, p[1][1]], [p[1][0], g + 6 - s1 * 0.4, p[1][1]], [p[0][0], g + 6 - s0 * 0.4, p[0][1]]], '#b81c2a', [W.V[0] * n, 0, W.V[1] * n]); } }
  if (ince) for (const [s, n] of [[14.6, 16], [16.4, 12], [22.6, 26], [30.4, 20]]) for (let i = 0; i < n; i++) { const a = ras(i, s, 1) * 6.28, r = 0.25 + (ras(i, s, 2) + 0.5) * 0.55, c = [u(s) + Math.cos(a) * r * 0.35, 0.6 + Math.sin(a) * r * 0.2], t = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.55], h = 0.3 + (ras(i, s, 6) + 0.5) * 0.45; B.boru(q(...c, 0), q(...t, h), 0.018, ['#6a5a3f', '#7d6b49', '#58492f'][i % 3], { m: 3, r2: 0.05 }); }
}

// dört bölmeli demir kapı: üstte parmaklıklı camlar, altta süslü demir; sağdan ikinci kanat açık
function kapiCiz(g, w, h) {
  dolgu(g, '#1c1c1d', 0, 0, w, h); const E = [0.02, 0.26, 0.51, 0.745, 0.98].map((v) => v * w), ust = h * 0.19;
  for (let i = 0; i < 4; i++) { const a = E[i] + 6, b = E[i + 1] - 6; dolgu(g, '#575c61', a, 10, b - a, ust - 16); dolgu(g, i === 2 ? '#0b0b0d' : '#474d52', a, ust + 6, b - a, h - ust - 14); g.strokeStyle = '#202021'; g.lineWidth = 3; for (let x = a + 9; x < b; x += 14) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, ust - 6); g.stroke(); }
    if (i === 2) { dolgu(g, '#c9c6bd', a + (b - a) * 0.48, h * 0.38, (b - a) * 0.5, h * 0.6); dolgu(g, '#3d4348', a + (b - a) * 0.54, h * 0.44, (b - a) * 0.38, h * 0.26); continue; }
    g.save(); g.beginPath(); g.rect(a, h * 0.6, b - a, h * 0.38); g.clip(); dolgu(g, '#33373a', a, h * 0.6, b - a, h * 0.4); g.strokeStyle = '#141415'; g.lineWidth = 3; for (let k = -h; k < w; k += 20) { g.beginPath(); g.moveTo(a + k, h * 0.6); g.lineTo(a + k + h * 0.4, h); g.moveTo(a + k + h * 0.4, h * 0.6); g.lineTo(a + k, h); g.stroke(); } g.fillStyle = '#7d7f7e'; g.beginPath(); g.arc((a + b) / 2, h * 0.79, (b - a) * 0.17, 0, 7); g.fill(); g.strokeRect(a, h * 0.6, b - a, h * 0.38); g.restore(); }
}
const levhalar = () => { const { on: F, y } = LEV; return [
  { F, s: [2.23, 5.79], y: [y(5.42), y(6.37)], o: 0.1, px: [840, 224], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d9e6ec', 0, 0, w, h); dolgu(g, '#4a9fcf', 5, 5, w - 10, h - 10); g.fillStyle = '#e9e7df'; g.beginPath(); g.arc(104, h / 2, 72, 0, 7); g.fill(); g.strokeStyle = '#8fa9b5'; g.lineWidth = 4; g.beginPath(); g.arc(104, h / 2, 52, 0, 7); g.stroke(); yazi(g, 'AĞRI - MERKEZ', 500, 48, 42, '#22303a', { kalin: 700, ara: 2 }); yazi(g, 'SOMA 13 MAYIS MADENCİLERİ', 504, 112, 54, '#18242d', { en: 620 }); yazi(g, 'İLKOKULU', 500, 176, 48, '#18242d', { ara: 3 }); } },
  { F, s: [2.72, 5.29], y: [y(8.59), y(9.55)], o: 0.1, px: [600, 224], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d6d2c8', 0, 0, w, h); dolgu(g, '#17191d', 6, 6, w - 12, h - 12); yazi(g, 'BİR AVUÇ KÖMÜR İÇİN,', 34, 74, 60, '#eceae4', { hiza: 'left', en: 420 }); yazi(g, 'BİR ÖMÜR VERENLERE...', 34, 158, 60, '#eceae4', { hiza: 'left', en: 450 }); g.fillStyle = '#9fc7b4'; g.beginPath(); g.ellipse(520, 92, 44, 30, -0.2, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(516, 94, 60, 9, -0.2, 0, 7); g.fill(); } }, // madenci bareti
  { F, s: KAPI, y: [y(ZE), y(4.9)], o: 0.04, px: [560, 392], isiksiz: true, ciz: kapiCiz },
]; };
export const somaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_soma', [['okul', O, yapi], ['avlu', [-2050, 3470], avlu]], zemin, mobil); return levhaKur(R, 'merkez_soma', O, zemin, levhalar(), { mobil, boy: 1024 }); };
export const SOMA_OLCU = { TABAN, YURU: [[G(0, -8), G(0, -40), W(u(9.4), 12), W(u(9.4), 6), W(u(9.4), 0.4)], [W(u(9.4), 12), W(u(6.8), 5), W(u(6.8), 2.1), W(u(-0.5), 2.1), W(u(-0.5), 0.6), W(u(8.5), 0.6)], [W(u(9.4), 12), W(20, 6), W(24, -4), W(24, -18)]] };
