// Merkez 100.Yıl Ortaokulu (Ağrı Merkez, Fatih Mahallesi): kırık planlı, yarım kat kaydırılmış iki öbek; kiremit ve leylak dikey renk blokları, taş subasman, iki ayrı giriş, geniş parke avlu (kodla çizim).
//   YUZYILORTA_YER | yuzyilortaVeri(sehir): dunyaKur'dan önce | yuzyilortaBos(x, z) | yuzyilortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
//   100.Yıl Gazi İlkokulu (merkez-yuzyilgazi.js) başka okuldur.
// Kaynak: doğu cephe okulun sitesindeki fotoğraftan (2017-07, iletisim/kurumlar/foto-merkez/okul2/100yil-1.jpg; merkez100yiloo.meb.k12.tr). Yer, taban, çatı, avlu ve kapı uydudan (Bing 19 ve yapraksız mevsimde Esri 18, ±1 m).
//   Fotoğraf çözüldü (127 pencere köşesi, sapma 0,6 piksel, kat aralığı 3,35 m): iki öbeğin boyu 22,9 ve 27,6 m, uyduda 23 ve 28; geri çekilme 3,9 m; bayrak direğinin kaidesi uydudaki açık renk lekenin üstüne düşüyor.
//   Kuzey öbeğin döşemeleri güney öbeğinkinden 1,68 m aşağıda (yarım kat): güney giriş taş duvarlı yüksek merdivenle, kuzey giriş avludan yedi basamakla çıkılır.
// TAHMİN: batı, kuzey ve güney yüzler (yalnız uydudaki biçim: kuzey ucun batı yarısı 1,7 m taşar), çevre duvarlarının ve bahçe kapısının biçimi, potalar. Kaidedeki anıt taşları ve tabeladaki amblem çizilmedi.
//   Oyundaki g-fatih-guney-10 gerçekte avlunun boyalı zemini (iki uyduda da gölgesi yok): kaldırılır.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, parca, pano, cokgen, tekPencere, serit, bayrak, TIP, yerAc, duvarAyikla, cift } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, duvarKes } from './okul-ortak.js';
import { besikDam, YUNUS_KUZEY } from './merkez-yunus.js';

const O = [-163.4, -1317.3], ACI = -99.3, W = cerceve(O, ACI), X = cerceve(O, ACI - 90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u kuzeye, v doğuya (avluya), başlangıç güney öbeğin kuzeydoğu köşesi; X: aynı başlangıç, +v kuzeye (yan merdiven), u = −v
const KIREMIT = '#a5695e', LEYLAK = '#aaa1c0', TAS = '#5f5b56', DAM = '#7d4541', SACAK = '#55302f', TAVAN = '#b0a49c', BORU = '#d3d5d3', BETON = '#a59f95', PARKE = '#c5beb5';
// yükseklikler avludan: ZG, ZK güney ve kuzey öbeğin giriş katı; TG, TK saçak altları
const KH = 3.35, ZG = 2.78, ZK = 1.1, TG = 12.83, TK = 14.5, PW = 1.18, PH = 1.65, G0 = -22.9, K0 = -2.4, K1 = 27.6, K2 = 29.3, GV = -3.85, ORT = -10.72, AG = -13.8, AK = -17.6;
const GUNEY = [G0, AG, 0, 0], KUZEY = [[K0, GV], [K1, GV], [K1, ORT], [K2, ORT], [K2, AK], [K0, AK]];
const S1 = -10.18, S2 = -7.1, S3 = -2.6, B0 = 0.95, B1 = 7.6, ON = 2.44; // yüksek sahanlık S1–S2, yanındaki merdiven S2–S3, alt sahanlık S3–B1; geniş basamaklar B0–B1; ON taş duvarın ön yüzü
const TABAN = { guney: dunya(W, GUNEY), kuzey: KUZEY.map((q) => W(...q)), teras: dunya(W, [S1 - 0.2, 0, B1 + 0.2, ON + 2.1]), terasic: dunya(W, [0, GV, B1 + 0.2, 0.2]) };
// sokak okulun kapısından içeri, avlunun doğu kenarındaki şeride girer
const KAPI = [[-118.4, -1298.3], [-110.3, -1301.6]], DOGU = [[-110.3, -1301.6], [-113.6, -1312.5], [-116.3, -1322], [-117.9, -1331], [-118.3, -1345], [-119.3, -1363.2]], KUZEYD = [[-119.3, -1363.2], [-137, -1360], [-167.6, -1354.2], [-196, -1349.4]], BATI = [[-196, -1349.4], [-191.5, -1322], [-186.5, -1293], YUNUS_KUZEY[0]];
const KAMPUS = [...YUNUS_KUZEY, ...DOGU, ...KUZEYD.slice(1), ...BATI.slice(1, -1)];
const AVLU = [W(-23.6, -14.6), W(-23.6, 6), [-150, -1292.6], [-127, -1297.6], [-113, -1303.5], [-117.4, -1322], [-119.3, -1345], [-120.6, -1361.4], [-138, -1358.4], [-157.5, -1354.6], [-158.6, -1348.6], [-168, -1347], W(31, -3), W(31, -19), W(-3.6, -19), W(-3.6, -14.6)];
const DUGUM = [-115.2, -1301.8], RAMPA = cerceve([-123.26, -1316.5], -103.7); // DUGUM: sokağın kapıdaki düğümü; RAMPA: şeritten avluya iniş, +v yola bakar
const AGAC = [[-134.6, -1357, 0, 12], [-130.8, -1355.4, 0, 13.4], [-128.8, -1348.8, 0, 12.6], [-131.4, -1343, 0, 14], [-128, -1341, 0, 11.6], [-166, -1351.8, 3, 2.4], [-162.4, -1351.2, 3, 2.2], [-187.4, -1300, 2, 5], [-181, -1291.4, 2, 5.4]];
export const YUZYILORTA_YER = [{ x: -153, z: -1325, r: 52 }];
export const yuzyilortaBos = (x, z) => x > -197 && x < -109 && z > -1364 && z < -1283 && icinde(x, z, KAMPUS);
export function yuzyilortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezYuzyilorta) return 0; const n = yerAc(sehir, 'yuzyilorta', TABAN, { sil: [[-138.3, -1349.8]] }); duvarAyikla(sehir, yuzyilortaBos); duvarKes(sehir, yuzyilortaBos);
  // sokağın kapıdan içerisi okulun kendi yolu: aynı düğümden bölünür, kaldırımsız çizilir
  for (const y of sehir.yollar.slice()) { const P = cift(y.p), i = P.findIndex((p) => Math.hypot(p[0] - DUGUM[0], p[1] - DUGUM[1]) < 0.6); if (i > 0 && i < P.length - 1 && P.at(-1)[1] < -1340) { y.p = P.slice(0, i + 1).flat(); sehir.yollar.push({ ...y, s: 'servis', ad: '', kampus: 1, p: P.slice(i).flat() }); } }
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  sehir.merkezYuzyilorta = true; return n;
}

const YUZ = {}; // levhaların yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
function yapi(B) {
  const yer = B.Y(...W(-8, 4)), y = (h) => yer + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil;
  const S = duvarlar(B, TABAN.guney, y(ZG), TG - ZG, LEYLAK, { borusuz: true }), K = duvarlar(B, TABAN.kuzey, y(ZK), TK - ZK, LEYLAK, { borusuz: true });
  const sinirS = [[0, 5.83, KIREMIT], [5.83, 11.23, LEYLAK], [11.23, 16.45, KIREMIT], [16.45, 22.9, LEYLAK]], sinirK = [[0, 9.5, LEYLAK], [9.5, 14.97, KIREMIT], [14.97, 23.18, LEYLAK], [23.18, 30, KIREMIT]]; // yüz boyunca renk blokları (fotoğraf)
  const giyim = (F, blok, z, tas, ust) => { for (const [a, b, r] of blok) { parca(B, F, a, b, y(tas - 0.05), y(z + 0.55), r, 0.012); pano(B, F, a, b, y(z + 0.52), y(ust), r, 0.012); } parca(B, F, 0, F.L, y(-1.2), y(tas), TAS, 0.05, TIP.TAS); };
  const pencere = (F, s, h, w = PW, b = PH) => { tekPencere(B, F, s, y(h), w, b, { stil: 1, sove: renk(F, s) }); if (ince && b > 1) parca(B, F, s - w / 2 + 0.04, s + w / 2 - 0.04, y(h + b * 0.3), y(h + b * 0.3 + 0.06), '#e6e6e2', 0.062); }, renk = (F, s) => (F.blok ?? []).find(([a, b]) => s >= a && s <= b)?.[2] ?? LEYLAK;
  const ay = (blok, L) => blok.map(([a, b, r]) => [L - b, L - a, r]).reverse(), tek = (F, r) => [[0, F.L, r]];
  // ön yüzler: pencerelerin yeri fotoğraftan
  S[0].blok = sinirS; giyim(S[0], sinirS, ZG, 1.25, TG); for (const u of [-21.85, -19.29, -17.75, -15.18, -13.63, -11.07, -9.57, -7.11]) for (let k = 0; k < 3; k++) if (k || u < -10) pencere(S[0], u - G0, ZG + 0.95 + k * KH);
  for (const u of [-21.57, -19.54, -17.5, -15.3, -11.3]) pencere(S[0], u - G0, 1.54, 0.72, 0.42); for (const h of [4.88, 8.2, 11.57]) pencere(S[0], -2.99 - G0, h, 1.5, 0.48);
  K[0].blok = sinirK; giyim(K[0], sinirK, ZK, 0.96, TK); for (const u of [2.19, 3.65, 6.29, 7.81, 10.37, 11.93, 14.47, 15.99, 18.54, 20.04, 22.51, 24.08, 26.54]) for (let k = 0; k < 4; k++) if (k || u > 7) pencere(K[0], u - K0, ZK + 1.03 + k * KH);
  // öbür yüzler (TAHMİN): aynı pencere, eşit aralıkla; arkada ön yüzün renk blokları
  const sirali = (F, blok, z, tas, ust, kat, n, pay) => { izgara(B, F, { kat, kh: KH, n, P: 3.4, pay, w: PW, h: PH, alt: 1, stil: 1, sove: '#b9aeb4' }); giyim(F, blok, z, tas, ust); if (ince) for (let k = 0; k < kat; k++) for (let i = 0; i < n; i++) { const s = pay + 3.4 * (i + 0.5); parca(B, F, s - PW / 2 + 0.04, s + PW / 2 - 0.04, y(z + k * KH + 1 + PH * 0.3), y(z + k * KH + 1.06 + PH * 0.3), '#e6e6e2', 0.045); } };
  sirali(S[2], ay(sinirS, 22.9), ZG, 1.25, TG, 3, 6, 2.5); sirali(S[3], tek(S[3], KIREMIT), ZG, 1.25, TG, 3, 3, 1.8); giyim(S[1], tek(S[1], LEYLAK), ZG, 1.25, TG);
  sirali(K[1], tek(K[1], LEYLAK), ZK, 0.96, TK, 4, 2, 0.03); sirali(K[3], tek(K[3], LEYLAK), ZK, 0.96, TK, 4, 2, 0.04); sirali(K[4], ay([...sinirK.slice(0, 3), [23.18, 31.7, KIREMIT]], 31.7), ZK, 0.96, TK, 4, 9, 0.55); giyim(K[2], tek(K[2], KIREMIT), ZK, 0.96, TK); giyim(K[5], tek(K[5], LEYLAK), ZK, 0.96, TK);
  for (const s of ince ? [[S[0], 12.05, 10.02, 0.22, 0.32], [K[0], 21.4, 8.3, 0.36, 0.5]] : []) { const [F, a, h, en, boy] = s, p = F.P(a, 0, 0.18); B.kutu(p[0], p[2], en, 0.17, y(h), y(h + boy), '#cfcfca', { U: F.d, alt: true }); } // klima dış üniteleri

  // çatı: iki beşik dam; kuzey öbeğin batı eğimi ucuyla birlikte 1,7 m taşar
  const dam = { yuk: 2.5, sa: 0.5, uc: 0.4, renk: DAM, alin: SACAK, tavan: TAVAN };
  besikDam(B, W, { ...dam, y: y(TG + 0.22), on: [G0, -0.05], v: [AG, 0], kalkan: [[G0, -1, 0, KIREMIT], [0, 1, 1, LEYLAK]] });
  besikDam(B, W, { ...dam, y: y(TK + 0.22), on: [K0, K1], arka: [K0, K2], v: [AK, GV], kalkan: [[K0, -1, 0, LEYLAK], [K1, 1, 1, LEYLAK], [K2, 1, -1, LEYLAK]] });
  parca(B, yuz(W(K1, ORT), W(K2, ORT)), 0, K2 - K1, y(TK - 0.1), y(TK + 2.68), LEYLAK, 0.01); B.kutu(...W(8.4, -14.2), 0.45, 0.45, y(TK + 0.6), y(TK + 3.6), '#8b7b72', { U: W.U, ustRenk: '#4b4643' }); // taşan bölümün yanı; baca (yeri uydudaki gölgesinden)

  girisler(B, { y, q, ince, yer });
  // tabela ve kapılar
  YUZ.S = S[0]; YUZ.K = K[0]; YUZ.y = y;
}

// iki giriş: taş duvarlı ortak yükselti, güneydeki kapıya yandan çıkan merdiven, kuzeydeki kapının önünde geniş basamaklar
function girisler(B, { y, q, ince }) {
  const tas = (a, b, h0, h1, o = 0) => parca(B, yuz(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), y(h0), y(h1), TAS, o, TIP.TAS), ust = (u0, v0, u1, v1, h) => { cokgen(B, [q(u0, v0, h), q(u1, v0, h), q(u1, v1, h), q(u0, v1, h)], BETON, UST, TIP.MERMER); yuruAlan(B, W, [u0 - 0.03, v0 - 0.03, u1 + 0.03, v1 + 0.03], y(h)); };
  ust(S1, 0, S2, ON, ZG); ust(S2 + 0.05, 0, 0.1, ON, ZK); ust(0, GV, B1, ON, ZK);
  const duvar = (u0, u1, h0, h1) => { const F = yuz(W(u0, ON + 0.02), W(u1, ON + 0.02)); cokgen(B, [F.P(0, y(-1)), F.P(F.L, y(-1)), F.P(F.L, y(h1)), F.P(0, y(h0))], TAS, F.n, TIP.TAS, { kod: (i) => [0, 40 + (i === 1 || i === 2 ? F.L : 0), TIP.TAS, 0, [0.5, 0.5, h1 + 1.5, h0 + 1.5][i]] }); cokgen(B, [q(u0, ON + 0.02, h0), q(u1, ON + 0.02, h1), q(u1, ON - 0.22, h1), q(u0, ON - 0.22, h0)], '#8d867c', UST); const R = yuz(W(u1, ON - 0.22), W(u0, ON - 0.22)); cokgen(B, [R.P(0, y(Math.min(h0, h1, ZK))), R.P(R.L, y(Math.min(h0, h1, ZK))), R.P(R.L, y(h0)), R.P(0, y(h1))], '#7d756b', R.n); };
  duvar(S1, S2, ZG + 0.1, ZG + 0.1); duvar(S2, S3, ZG + 0.1, ZK + 0.12); duvar(S3, B0, ZK + 0.12, ZK + 0.12); tas(W(S1, 0), W(S1, ON + 0.02), -1, ZG + 0.1); tas(W(B1, ON), W(B1, GV), -1, ZK);
  merdiven(B, X, { u0: -(ON - 0.22), u1: 0, v0: S2, ust: y(ZG), alt: y(ZK), bas: 0.44, renk: ['#9d978d', '#928c82'], alin: '#777168' });
  const dip = B.Y(...W(4, ON + 2)), m = merdiven(B, W, { u0: B0, u1: B1, v0: ON, ust: y(ZK), alt: dip, bas: 0.3, h: 0.16, renk: ['#a7958a', '#9c8a80'], alin: '#75655e' }), son = m.uc + 0.3;
  for (const [a, b] of [[B0 - 0.14, B0], [B1, B1 + 0.14]]) prizma(B, W, [[ON - 0.01, dip - 0.6], [son, dip - 0.6], [son, dip + 0.1], [ON - 0.01, y(ZK) + 0.03]], a, b, TAS, { tip: TIP.TAS, ust: '#8d867c' }); B.engel.push([...W(S1, ON - 0.08), ...W(B0, ON - 0.08), 0.12], [...W(S1, 0), ...W(S1, ON), 0.1], [...W(B1 + 0.07, GV), ...W(B1 + 0.07, son - 0.3), 0.08], [...W(B0 - 0.07, ON), ...W(B0 - 0.07, son - 0.3), 0.08]);
  const k = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, R = { renk: BORU, h: 0.92, adim: ince ? 1 : 2.4, bar: ince ? [0.35, 0.68, 1] : [1], engel: false }; korkuluk(B, [k(S1 + 0.1, 0.1, ZG + 0.05), k(S1 + 0.1, ON - 0.1, ZG + 0.05), k(S2, ON - 0.1, ZG + 0.08), k(S3, ON - 0.1, ZK + 0.1), k(B0 - 0.1, ON - 0.1, ZK + 0.1)], R); korkuluk(B, [k(B1 - 0.08, GV + 0.1, ZK), k(B1 - 0.08, ON - 0.05, ZK)], R); korkuluk(B, [k(S2, 0.12, ZG), k(S3, 0.12, ZK)], R);
  // sundurmalar: bir tepede birleşen kiremit rengi sac, beyaz boru direkler
  const kulah = ([u0, v0, u1, v1], [tu, tv], h0, h1) => { const P = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; P.forEach((a, i) => { const b = P[(i + 1) % 4], F = yuz(W(...a), W(...b)); cokgen(B, [q(...a, h0), q(...b, h0), q(tu, tv, h1)], '#7e3434', UST, TIP.SAC); if (i !== 2) parca(B, F, 0, F.L, y(h0 - 0.13), y(h0 + 0.01), SACAK, 0.005, TIP.PVC); }); cokgen(B, P.map((p) => q(...p, h0 - 0.13)), '#8a7472', ALT, TIP.PVC); };
  kulah([-10.9, 0.02, -5.85, 2.62], [-8.3, 1.1], 5.38, 6.12); kulah([0.02, GV + 0.02, 6.3, 0.42], [3.2, -1.8], 3.72, 4.6); B.lamba.push(q(-8.3, 1.3, 5.1), q(3.2, -1.6, 3.4));
  for (const [u, v, a, b] of [[-9.85, ON - 0.12, ZG, 5.27], [-6.05, ON - 0.12, ZG - 0.4, 5.27], [2.35, 0.2, ZK, 3.6], [6, 0.2, ZK, 3.6]]) { B.boru(q(u, v, a), q(u, v, b), 0.045, BORU, { m: ince ? 7 : 4 }); nokta(B, W(u, v), 0.05); }
}

function avlu(B) {
  const ince = !B.mobil, yer = (u, v) => B.Y(...W(u, v)), ya = (P, r, e = 0.03) => B.yama(P, e, r, { adim: B.mobil ? 11 : 6 });
  // parke: açık gri ve soluk pembe taş, avlunun tamamı; kuzeyde iki boyalı alan, duvar dibinde açık renk beton
  ya([W(-23.4, 0.05), W(0.2, 0.05), W(0.2, 33), W(-14, 34.5)], PARKE); ya([W(0, -3.8), W(31, -3.8), W(31, 10.05), W(0, 14.08)], PARKE); ya([W(0, 11.8), W(16.2, 11.8), W(16.2, 33.2), W(0, 33.2)], PARKE); ya([W(16, 11.8), W(40.6, 8.6), W(43, 27.4), W(16, 33.2)], '#c0aca2', 0.04);
  ya([W(-23.1, 0.05), W(-13.6, 34.6), [-121, -1299.6], [-149.8, -1293.2]], PARKE);
  ya([[-153.3, -1351.4], [-147.4, -1352.6], [-145.9, -1344.2], [-151.7, -1343.2]], '#8e9294', 0.05); ya([[-143.6, -1353.6], [-137.6, -1354.6], [-136.4, -1346.2], [-142.3, -1345]], '#8e9294', 0.05); ya([[-164.8, -1343], [-159.2, -1343.8], [-157, -1331], [-162.4, -1330]], '#c7c0ba', 0.05); if (ince) ya([W(-23.2, 0.06), W(-10.3, 0.06), W(-10.3, 1.1), W(-23.2, 1.1)], '#8f8a83', 0.06);
  if (ince) { const c = (a, b) => serit(B, [a, b], 0.09, '#dcd6cb', 0.06); for (const [a, b, n] of [[[-151.5, -1343.8], [-148.6, -1324.2], 5.4], [[-141.5, -1345.8], [-138.2, -1324.9], 4.6]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (s, t) => [a[0] + d[0] * s - d[1] * t, a[1] + d[1] * s + d[0] * t], N = [p(0.6, -n), p(l - 0.6, -n), p(l - 0.6, n), p(0.6, n)]; N.forEach((k, i) => c(k, N[(i + 1) % 4])); c(p(l / 2, -n), p(l / 2, n)); } }
  // potalar
  for (const [a, b] of [[[-151.5, -1343.8], [-148.6, -1324.2]], [[-141.5, -1345.8], [-138.2, -1324.9]]]) for (const [p, r] of [[a, b], [b, a]]) { const l = Math.hypot(r[0] - p[0], r[1] - p[1]), d = [(r[0] - p[0]) / l, (r[1] - p[1]) / l], h = B.Y(...p), t = (s, k) => [p[0] + d[0] * s, h + k, p[1] + d[1] * s], n = [-d[1], d[0]]; B.boru(t(0, -0.3), t(0, 3), 0.075, '#6d7478', { m: 6 }); B.boru(t(0, 2.9), t(1.05, 3.25), 0.05, '#6d7478', { m: 4 }); B.kutu(...[t(1.08, 0)].map((k) => [k[0], k[2]])[0], 0.85, 0.03, h + 2.9, h + 3.9, '#e4e2da', { U: n, alt: true }); nokta(B, p, 0.12);
    if (ince) { const m = t(1.36, 3.05), C = Array.from({ length: 9 }, (_, i) => [m[0] + 0.23 * Math.cos((i / 8) * 6.2832), m[1], m[2] + 0.23 * Math.sin((i / 8) * 6.2832)]); for (let i = 1; i < 9; i++) B.boru(C[i - 1], C[i], 0.014, '#b4492e', { m: 3 }); } }
  // bayrak direği ve basamaklı mermer kaide
  { const z = yer(-15.6, 3.95); B.kutu(...W(-15.6, 3.95), 3.4, 1.25, z - 0.5, z + 0.16, '#c9c4ba', { U: W.U }); B.kutu(...W(-15.6, 3.95), 1, 0.85, z, z + 0.34, '#d6d2c9', { U: W.U }); yuruAlan(B, W, [-19, 2.7, -12.2, 5.2], z + 0.16); bayrak(B, W(-15.6, 3.95), 7.4, 0.95, 0.4); nokta(B, W(-15.6, 3.95), 0.75); }
  // çevre duvarları; Yunus Emre ile ortak güney duvarı onun dosyasında
  const T = { duvar: '#a9a092', ust: '#bab2a4', dh: 0.8, h: 1.75, demir: '#4b5350', adim: 3, ince: false }; tel(B, KUZEYD, { ...T, dh: 1.6, h: 1.6 }); tel(B, BATI, T); tel(B, DOGU, T);
  const d = [-0.4, -0.917]; for (const p of KAPI) { const h = B.Y(...p); B.kutu(...p, 0.27, 0.27, h - 0.5, h + 2.2, '#a9a092', { U: d }); B.kutu(...p, 0.35, 0.35, h + 2.2, h + 2.32, '#cbc4b7', { U: d, alt: true }); nokta(B, p, 0.3); }
  kanat(B, [-118.6, -1298.8], [-120.2, -1302.5], { h: 1.8, demir: '#4b5350' }); kanat(B, [-110.6, -1302.1], [-112.1, -1305.7], { h: 1.8, demir: '#4b5350' });
  rampa(B, RAMPA, [-3.4, 3.4, 1.2, 0.1, -4.4]); // şeritten avluya
}

// ---- levhalar ----
const tabela = (g, w, h) => { dolgu(g, '#256f9f', 0, 0, w, h); g.fillStyle = '#e8ebe8'; g.beginPath(); g.arc(h * 0.52, h * 0.5, h * 0.33, 0, 7); g.fill(); yazi(g, 'AĞRI - MERKEZ', h * 1.06, h * 0.27, h * 0.27, '#142436', { hiza: 'left', kalin: 700 }); yazi(g, '100.YIL ORTAOKULU', h * 1.0, h * 0.68, h * 0.46, '#122031', { hiza: 'left', en: w - h * 1.08 }); };
// camlı demir kapı: üstte iki sıra kemerli bölme, altta açık mavi sac
const kapi = (acik) => (g, w, h) => {
  dolgu(g, '#3b3236', 0, 0, w, h); const n = 6, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = c * (i + 0.5), y = h * (0.12 + j * 0.2); g.fillStyle = '#6a6d74'; g.fillRect(x - c * 0.42, y - h * 0.085, c * 0.84, h * 0.17); g.strokeStyle = '#33292c'; g.lineWidth = 7; g.beginPath(); g.arc(x, y + (j ? -h * 0.09 : h * 0.09), c * 0.4, 0, 7); g.stroke(); }
  for (let i = 0; i < n; i++) { dolgu(g, '#565c66', c * i + 6, h * 0.42, c - 12, h * 0.27); dolgu(g, '#8493b5', c * i + 6, h * 0.71, c - 12, h * 0.27); } g.fillStyle = '#d9d7d0'; for (const [a, b] of [[0.7, 0.47], [2.6, 0.5], [3.35, 0.47]]) g.fillRect(c * a + 14, h * b, c * 0.34, h * 0.13); dolgu(g, '#15161a', c * acik + 4, h * 0.41, c - 8, h * 0.59);
};
const levhalar = () => { const { S, K, y } = YUZ; return [
  { F: S, s: [18.03, 21.87], y: [y(5.44), y(6.4)], o: 0.09, px: [720, 180], isiksiz: true, ciz: tabela },
  { F: S, s: [12.78, 16.42], y: [y(ZG), y(5.36)], o: 0.05, px: [512, 320], isiksiz: true, ciz: kapi(2) },
  { F: K, s: [3.6, 9.3], y: [y(ZK), y(3.66)], o: 0.05, px: [512, 320], isiksiz: true, ciz: kapi(4) },
]; };
export const yuzyilortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_yuzyilorta', [['okul', W(2, -4), (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_yuzyilorta', W(2, -4), zemin, levhalar(), { mobil, boy: 512 }); };
export const YUZYILORTA_OLCU = { TABAN, YURU: [[RAMPA(0, -5), W(4, 12), W(4.4, 6), W(4.4, 1), W(4.8, -3.4)], [W(4.4, 1), W(-1.5, 1.15), W(-8, 1.15), W(-8.4, 0.4)], [W(4, 12), W(24, 10), W(31.6, 3), W(32.2, -14)]] };
