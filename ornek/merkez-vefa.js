// Şehit Er Vefa Çelik İlkokulu ve Ortaokulu (Ağrı Merkez, Fırat Mahallesi; iki okul tek yapıda): U planlı, dört katlı gri yapı; kolların başında kademeli yüksek alınlık, sivri kemerli uzun pencere, ortada üç gözlü iki katlı revak (kodla çizim).
//   VEFA_YER | vefaVeri(sehir): dunyaKur'dan önce | vefaBos(x, z) | vefaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iki okulun kendi sitesindeki kuzey cephe fotoğrafları (iletisim/kurumlar/foto-merkez/okul2/vefa-celik-ilk-1.jpg, vefacelik-1.jpg; sehitervefacelikilkokulu.meb.k12.tr, sehitervefacelikoo.meb.k12.tr). Yer, taban, çatı, avlu, kapı uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraf çözülünce (ortalama sapma 2 piksel) kolların eni, avlunun derinliği, revak ve doğu kolunun kapı merdiveni uydudaki yerleriyle tutuyor. Kat boyu 3,27 m, saçak 15,2 m, kol alınlığı 19,5 m aynı çözümden.
// TAHMİN: güney yüz ve doğu dış yüz (batı dış yüzün düzeniyle çizildi), batı çatı katı kulesinin pencereleri (uyduda yalnız çatısı görünüyor), güneydeki girintide bacanın boyu, bahçe kapısının kanatları. Levhadaki amblem çizilmedi, yeri boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, kemer, kemerDelik, merkezMi, yuvarla, yolEkle, duvarKes, yay } from './okul-ortak.js';

const O = [-2530.5, 1345.06], ACI = 6.5, W = cerceve(O, ACI), N = cerceve(O, ACI + 180), G = cerceve(W(-41.2, -25.3), ACI + 90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye; ön yüz −v (kuzey). N: aynı yerin tersi, +v avluya. G: batı duvarındaki araba kapısı, +v dışarıya
const ACIK = '#a8aeb4', KOYU = '#747e89', FITIL = '#adb3b9', TAS = '#6f6b63', DERZ = '#3b3936', DAM = '#7a3937', ALIN = '#5b3533', TAVAN = '#918b89', KREM = '#c9b999', BEYAZ = '#d3d9de', DEMIR = '#343a3f', KAPI = '#2f2627', CITA = '#e2e0d5';
// yükseklikler avludan: F0 zemin kat döşemesi, KH kat, SUB taş subasman, SA saçak altı, P0–P2 kol başındaki alınlığın kademeleri, KU çatı katı kulesinin saçağı
const F0 = 2.27, KH = 3.27, SUB = 1.45, SA = 15.15, P0 = 16.8, P1 = 18.1, P2 = 19.5, KU = 21.1, PW = 0.85, PH = 1.5, PALT = 1.05, EG = 0.3, SC = 0.8;
const IC = 10.75, DIS = 28.95, VN = -14.2, VM = -3, VC = -3.8, VS = 13.5, REV = [-3.75, -7.2, 4.35]; // kolların iç ve dış yüzü, kuzey ucu, orta bölümün kuzey yüzü ve çıkması, güney yüz; revak: u0, ön yüzü, u1
const PL = [[-DIS, VS, 'gb'], [-7.4, VS, 'cent'], [-7.4, 6, 'cent'], [-3.1, 6, 'cent'], [-3.1, VS, 'gd'], [DIS, VS, 'dis'], [DIS, VN, 'bas'], [IC, VN, 'avluD'], [IC, VM, 'ortaD'], [4.05, VM], [4.05, VC, 'cikma'], [-3.95, VC], [-3.95, VM, 'ortaB'], [-IC, VM, 'avluB'], [-IC, VN, 'bas'], [-DIS, VN, 'dis']];
const KULE = [[-16.7, 3.4, -7.4, VS], [10.6, 3.4, 19.8, VS]], KD = 20.8, KB = -19.85; // çatı katı kuleleri; kol alınlıklarının ekseni (doğu, batı)
const MU = [-3.75, 1.6], RU = [1.8, 4.35], VR = -7.4, RS = -14.4, YK = [19.75, 22.35, -16.6]; // revak merdiveni ve rampası (u), başladıkları ve rampanın bittiği v; doğu kolunun kapı sahanlığı
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, [MU[0], RS, RU[1], VC]), terasYan: dunya(W, [YK[0], -21.4, YK[1], VN]) };
const KAMPUS = [W(-41, -29.8), W(38.3, -29.3), W(37.8, 22.8), W(-39.6, 21.6), G(3.2, 0), G(-3.2, 0)];
const AVLU = [W(-40.8, -29.2), W(35.4, -28.8), W(35.2, 21.8), W(-36.4, 20.8), W(-37, -21.8), W(-41, -22.2)], SERIT = [W(-54, -51), W(-41.9, -47), W(-41.7, -15.6), W(-51, -14.8), W(-54.5, -40)]; // kilit taşlı avlu; kapının önündeki geniş taş yol
const YOL = [W(-46.5, -48.9), W(-46.5, -40), ...yay(W(-46.5, -40), W(-46.5, -25.3), W(-41.2, -25.3), 5.2), G(0, -3)];
const AGAC = [...[-17, -11.5, -6, -0.5, 5, 10.5, 16].map((v, i) => [...W(37.1, v), 2, 4.6 + (i % 3) * 0.5]), ...[31.5, 34.6].map((u) => [...W(u, 21.4), 2, 4.6]), ...[15.6, 24.6, 28].map((u, i) => [...W(u, -28.4), 1, 3.4 + (i % 2) * 0.4]), ...[-14, -5, 4, 13].map((v, i) => [...W(-38.6, v), 2, 3.6 + (i % 2) * 0.6])];
export const VEFA_YER = [{ x: -2531, z: 1342, r: 70 }];
export const vefaBos = (x, z) => x > -2576 && x < -2488 && z > 1309 && z < 1375 && icinde(x, z, KAMPUS);
export function vefaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezVefa) return 0; const n = yerAc(sehir, 'vefa', TABAN); duvarAyikla(sehir, vefaBos); duvarKes(sehir, vefaBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(SERIT), t: 'otopark' }, { p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 4 }); sehir.merkezVefa = true; return n;
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]), yatay = (F, s, o) => { const p = F.P(s, 0, o); return [p[0], p[2]]; };
const arac = (B) => { const zt = B.Y(...W(0, -12)), y = (h) => zt + h; return { zt, y, q: (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };
// yüzden o kadar öne çıkan dolu parça: önü, iki yanı, üstü; dip: arkasının derinliği, arka: arka yüzünün başladığı kot
function blok(B, F, a, b, h0, h1, renk, o, dip = 0, { ust = renk, alt = null, arka = null, tip = TIP.SIVA } = {}) {
  parca(B, F, a, b, h0, h1, renk, o, tip); for (const [s, t] of [[a, -1], [b, 1]]) parca(B, t < 0 ? yuz(yatay(F, s, dip), yatay(F, s, o)) : yuz(yatay(F, s, o), yatay(F, s, dip)), 0, o - dip, h0, h1, renk, 0, tip);
  if (ust) cokgen(B, [F.P(a, h1, dip), F.P(b, h1, dip), F.P(b, h1, o), F.P(a, h1, o)], ust, UST); if (alt) cokgen(B, [F.P(a, h0, dip), F.P(b, h0, dip), F.P(b, h0, o), F.P(a, h0, o)], alt, ALT);
  if (arka !== null) parca(B, yuz(yatay(F, b, dip), yatay(F, a, dip)), 0, b - a, arka, h1, renk, 0);
}

// moloz taş kaplama: koyu derz üstünde köşeleri kaymış altıgenler (telefonda düz taş dokusu)
function moloz(B, F, s0, s1, y0, y1, o) {
  if (B.mobil) { parca(B, F, s0, s1, y0, y1, TAS, o, TIP.TAS); return; } parca(B, F, s0, s1, y0, y1, DERZ, o); const a = 0.31, b = 0.42, alt = y1 - 1.55, ras = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t) - 0.5; }, V = (i, j) => [s0 + i * a + ras(i, j, 1) * 0.22, alt + j * b + (((i + j) & 1) ? 0 : 0.14) + ras(i, j, 2) * 0.13], kis = ([s, h]) => [Math.max(s0, Math.min(s1, s)), Math.max(y0, Math.min(y1, h))];
  for (let j = -1; alt + j * b < y1; j++) for (let i = (j & 1) - 2; s0 + i * a < s1; i += 2) { const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]), en = (k) => Math.max(...N.map((p) => p[k])) - Math.min(...N.map((p) => p[k])); if (en(0) < 0.1 || en(1) < 0.1) continue; cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.92, m[1] + (h - m[1]) * 0.9, o + 0.012)), ['#77736b', '#838078', '#686560', '#7d776d'][Math.floor((ras(i, j, 3) + 0.5) * 3.99)], F.n); }
}

function yapi(B) {
  const { zt, y, q, ince } = arac(B), L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(F0), SA - F0, ACIK, { borusuz: true }), tur = (t) => L.filter((_, i) => PL[i][2] === t), pen = { stil: 1, sove: '#c3cad1' }, iz = { ...pen, kat: 4, kh: KH, P: 1.3, w: PW, h: PH, alt: PALT }, kat = (k) => y(F0 + PALT + k * KH);
  const bant = (F, a, b) => { parca(B, F, a, b, y(SUB), y(F0 + 0.5), KOYU, 0.012); pano(B, F, a, b, y(F0 + 0.5), y(SA), KOYU, 0.012); };
  L.forEach((F, i) => { const t = PL[i][2]; parca(B, F, 0, F.L, y(SUB - 0.02), y(F0 + 0.56), ACIK, 0.008); if (t === 'bas') { const m = i < 9 ? DIS - KD : -IC - KB; moloz(B, F, -0.05, m - 6.2, y(-0.6), y(SUB), 0.05); moloz(B, F, m + 6.2, F.L + 0.05, y(-0.6), y(SUB), 0.05); } else if (/avlu|orta/.test(t)) moloz(B, F, -0.05, F.L + 0.05, y(-0.6), y(SUB), 0.05); else parca(B, F, -0.05, F.L + 0.05, y(-1), y(SUB), TAS, 0.05, TIP.TAS); if (ince) cokgen(B, [F.P(-0.05, y(SUB), 0.05), F.P(F.L + 0.05, y(SUB), 0.05), F.P(F.L, y(SUB), 0), F.P(0, y(SUB), 0)], '#8b877f', UST); });
  // dış yüzler: iki uçta koyu şerit, arada dörtlü pencereler; birinci–ikinci ve üçüncü–dördüncü kat arası koyu
  for (const F of tur('dis')) { izgara(B, F, { ...iz, n: 20, pay: 0.85, atla: (s) => { const i = Math.round((s - 1.5) / 1.3); return [1, 2, 7, 12, 17, 18].includes(i); } }); for (const [a, b] of [[0, 2.3], [F.L - 2.3, F.L]]) bant(F, a, b); for (const k of [0, 2]) parca(B, F, 2.9, F.L - 2.9, kat(k) + PH + 0.12, kat(k + 1) - 0.1, KOYU, 0.012); }
  // güney yüz (TAHMİN)
  { const [a] = tur('gb'), [b] = tur('gd'); izgara(B, a, { ...iz, n: 15, pay: 0.85, atla: (s) => [1, 2, 7].includes(Math.round((s - 1.5) / 1.3)) }); bant(a, 0, 2.3); izgara(B, b, { ...iz, n: 23, pay: 1.3, atla: (s) => [8, 14, 20, 21].includes(Math.round((s - 1.95) / 1.3)) }); bant(b, b.L - 2.3, b.L); for (const F of [a, b]) for (const k of [0, 2]) parca(B, F, F === a ? 2.9 : 0.4, F === a ? F.L - 0.4 : F.L - 2.9, kat(k) + PH + 0.12, kat(k + 1) - 0.1, KOYU, 0.012); }
  for (const k of [0, 1, 2, 3]) tekPencere(B, tur('cent')[1], 2.9, kat(k), PW, PH, pen);
  // avluya bakan iç yüzler: baştan koyu şerit ve tek pencere, dörtlü pencere, sonda küçük pencereler
  for (const [ad, yon] of [['avluD', 1], ['avluB', -1]]) for (const F of tur(ad)) { const s = (d) => (yon > 0 ? d : F.L - d); parca(B, F, Math.min(s(0), s(2.4)), Math.max(s(0), s(2.4)), y(SUB), y(SA), KOYU, 0.012); for (let k = 0; k < 4; k++) { for (const d of [1.03, 2.98, 4.15, 5.32, 6.49]) tekPencere(B, F, s(d), kat(k), PW, PH, pen); for (const d of [7.8, 10.4]) tekPencere(B, F, s(d), kat(k) + 0.8, 0.55, 0.65, { ...pen, sadeCam: true }); } }
  for (const F of tur('ortaD')) izgara(B, F, { ...iz, n: 3, pay: 3 }); for (const F of tur('ortaB')) izgara(B, F, { ...iz, n: 3, pay: 0.1 });
  { const F = tur('cikma')[0], s = (u) => 4.05 - u; izgara(B, F, { ...iz, n: 6, pay: 0.1 }); for (const [u, w] of [[0.05, 0.85], [-2.6, 0.6]]) { camKapi(B, F, s(u) - w, s(u) + w, y(F0), y(4.75), { cerceve: KAPI, kanat: w, o: 0.05 }); if (ince) parca(B, F, s(u) - w, s(u) + w, y(F0), y(F0 + 0.95), KAPI, 0.07, TIP.PVC); } }

  // çatı: kolların mahyası kuzey–güney, güney ucu kırma; ortanın mahyası doğu–batı, iki kolun çatısına girer
  const ys = SA + 0.24, yuzle = (a, b, k0 = ys - 0.24) => { const F = yuz(W(...a), W(...b)); parca(B, F, 0, F.L, y(k0), y(ys + 0.02), ALIN, 0, TIP.METAL); }, tavan = (a, b, c, d) => cokgen(B, [q(a, d, ys - 0.24), q(c, d, ys - 0.24), q(c, b, ys - 0.24), q(a, b, ys - 0.24)], TAVAN, ALT, TIP.PVC);
  for (const t of [-1, 1]) { const u0 = t < 0 ? -DIS - SC : IC - SC, u1 = t < 0 ? -IC + SC : DIS + SC, m = (u0 + u1) / 2, g = (u1 - u0) / 2, r = ys + g * EG, k = VN + 0.5, s = VS + SC;
    cokgen(B, [q(u0, s, ys), q(u0, k, ys), q(m, k, r), q(m, s - g, r)], DAM, UST, TIP.SAC); cokgen(B, [q(u1, k, ys), q(u1, s, ys), q(m, s - g, r), q(m, k, r)], DAM, UST, TIP.SAC); cokgen(B, [q(u0, s, ys), q(u1, s, ys), q(m, s - g, r)], DAM, UST, TIP.SAC);
    yuzle([u0, k], [u0, s]); yuzle([u0, s], [u1, s]); yuzle([u1, s], [u1, k]); tavan(u0, k, t < 0 ? -DIS : IC, s); tavan(t < 0 ? -IC : DIS, k, u1, s); tavan(u0, VS, u1, s); }
  { const vm = (VM + VS) / 2, g = vm - VC, r = ys + g * EG, s = vm + g; cokgen(B, [q(-19.8, VC, ys), q(19.8, VC, ys), q(19.8, vm, r), q(-19.8, vm, r)], DAM, UST, TIP.SAC); cokgen(B, [q(-3.6, s, ys), q(19.8, s, ys), q(19.8, vm, r), q(-3.6, vm, r)], DAM, UST, TIP.SAC); cokgen(B, [q(-19.8, 6.5, ys + (s - 6.5) * EG), q(-3.6, 6.5, ys + (s - 6.5) * EG), q(-3.6, vm, r), q(-19.8, vm, r)], DAM, UST, TIP.SAC);
    yuzle([IC, VC], [4.8, VC]); yuzle([-4.7, VC], [-IC, VC]); tavan(-IC, VC, IC, VM); yuzle([-3.6, s], [IC, s]); yuzle([-3.6, 6.5], [-3.6, s]); { const F = yuz(W(-7.4, 6.5), W(-3.6, 6.5)), h = ys + (s - 6.5) * EG; parca(B, F, 0, F.L, y(SA - 0.1), y(h + 0.02), ACIK, 0); } tavan(-3.6, VS, IC, s);
    const b = VC - SC; cokgen(B, [q(-4.7, b, ys), q(4.8, b, ys), q(4.8, VC, ys + 0.03), q(-4.7, VC, ys + 0.03)], DAM, UST, TIP.SAC); yuzle([4.8, b], [-4.7, b]); yuzle([4.8, VC], [4.8, b]); yuzle([-4.7, b], [-4.7, VC]); tavan(-4.7, b, 4.8, VC); }
  for (const r of KULE) { yuzler(dunya(W, r)).forEach((F, i) => { parca(B, F, 0, F.L, y(i === 0 ? SA : SA + 0.3), y(KU), ACIK, 0); for (const s of [2.4, F.L - 2.2]) tekPencere(B, F, s, y(19.2), 1.7, 1.55, pen); }); kirma(B, W, r, y(KU + 0.24), 0.6, 1.15, DAM, ALIN); }
  B.kutu(...W(-5.2, 9), 0.5, 0.5, y(-0.5), y(19.6), '#99999a', { U: W.U, ustRenk: '#3d3a38' }); // baca: güneydeki girintide, isi uyduda damın üstünde görünüyor
  kolBasi(B, tur('bas')[0], DIS - KD, [0.95, 16.3], true); kolBasi(B, tur('bas')[1], -IC - KB, [1.55, 16.62], false); revak(B); yanKapi(B, tur('bas')[0]);
}

// kolun kuzey yüzü: kademeli alınlık, iki koyu pano, açık renk fitiller, ortada nişli sivri kemerli uzun pencere ve ay yıldız. m: alınlığın ekseni (yüz boyunca)
function kolBasi(B, F, m, yan, kapi) {
  const { y, ince } = arac(B), D = 1.875, R = 2.955, E = 6.2, dip = -0.5, kat = (k) => y(F0 + PALT + k * KH);
  blok(B, F, 0, F.L, y(SA - 0.02), y(P0), ACIK, 0, dip, { arka: y(SA) });
  for (const t of [-1, 1]) { const a = (x, z) => (t < 0 ? [m - z, m - x] : [m + x, m + z]); blok(B, F, ...a(R, E), y(SUB), y(P1), KOYU, 0.3, dip, { arka: y(P0) }); // koyu pano
    const [s0, s1] = a(D, R), o0 = t < 0 ? 0.3 : 0.55, o1 = t < 0 ? 0.55 : 0.3, h = y(P1 + 0.22); cokgen(B, [F.P(s0, y(SUB), o0), F.P(s1, y(SUB), o1), F.P(s1, h, o1), F.P(s0, h, o0)], FITIL, F.n); cokgen(B, [F.P(s0, h, dip), F.P(s1, h, dip), F.P(s1, h, o1), F.P(s0, h, o0)], FITIL, UST); parca(B, yuz(yatay(F, s1, dip), yatay(F, s0, dip)), 0, s1 - s0, y(P0), h, FITIL, 0); } // panodan ortaya eğik fitil
  blok(B, F, m - D, m + D, y(SUB), y(P2), KOYU, 0.55, dip, { arka: y(P0) }); moloz(B, F, m - E, m + E, y(-0.6), y(SUB), 0.6); for (const t of [-1, 1]) { const s = m + t * E, K = t < 0 ? yuz(yatay(F, s, 0), yatay(F, s, 0.6)) : yuz(yatay(F, s, 0.6), yatay(F, s, 0)); parca(B, K, 0, 0.6, y(-1), y(SUB), TAS, 0, TIP.TAS); } cokgen(B, [F.P(m - E, y(SUB), 0), F.P(m + E, y(SUB), 0), F.P(m + E, y(SUB), 0.6), F.P(m - E, y(SUB), 0.6)], '#8b877f', UST); B.engel.push([...yatay(F, m - E, 0.4), ...yatay(F, m + E, 0.4), 0.22]);
  // açık renk niş ve uzun pencere: üç sütun, 72 cm'de bir yatay çıta
  cokgen(B, [[-1.5, SUB], [1.5, SUB], [1.5, 14.5], [0.75, 15.35], [-0.75, 15.35], [-1.5, 14.5]].map(([s, h]) => F.P(m + s, y(h), 0.565)), ACIK, F.n); const w = 0.82, YA = 5.87, YU = 13, DH = (YU - YA) / 3; for (let i = 0; i < 3; i++) camKapi(B, F, m - w, m + w, y(YA + i * DH), y(YA + (i + 1) * DH), { cerceve: CITA, kanat: 0.55, o: 0.58 });
  cokgen(B, kemer(m - w, m + w, y(YU), y(YU), 1.75, { sivri: true, n: ince ? 6 : 3 }).slice(2).map(([s, h]) => F.P(s, h, 0.58)), '#30363c', F.n, TIP.PVC);
  const cita = (s0, s1, h0, h1) => parca(B, F, m + s0, m + s1, y(h0), y(h1), CITA, 0.6, TIP.PVC); for (const s of [-0.28, 0.28]) cita(s - 0.03, s + 0.03, YU, YU + 1.05); for (let i = 0; i < 12; i++) { const h = YA + i * 0.72, d = h > YU ? w * (1 - ((h - YU) / 1.75) ** 1.6) : w; if (ince || i % 2 === 0) cita(-d, d, h, h + 0.05); }
  if (!kapi) { camKapi(B, F, m - w, m + w, y(3.28), y(5.02), { cerceve: CITA, kanat: 0.55, o: 0.58 }); if (ince) for (const h of [3.28, 3.84, 4.42, 4.97]) cita(-w, w, h, h + 0.05); }
  if (ince) { const p = F.P(m + 0.15, 0, 0.72); B.kutu(p[0], p[2], 0.17, 0.14, y(5.36), y(5.62), '#4c4f52', { U: F.d }); } // projektör
  // yan pencereler: iki yanı ve üstü koyu bantlı
  for (const s of yan) for (let k = 0; k < 4; k++) { const h = kat(k), a = s - PW / 2, b = s + PW / 2; for (const [c, d, e, f] of [[a - 0.28, a, h - 0.06, h + PH + 0.28], [b, b + 0.28, h - 0.06, h + PH + 0.28], [a, b, h + PH, h + PH + 0.28]]) parca(B, F, c, d, e, f, KOYU, 0.02); tekPencere(B, F, s, h, PW, PH, { stil: 1, sadeCam: true }); if (ince) parca(B, F, a - 0.05, b + 0.05, h - 0.08, h, '#d9dcdd', 0.08); }
  // ay yıldızlı kırmızı yuvarlak
  const n = ince ? 24 : 12, d = (x, r, o, renk) => cokgen(B, Array.from({ length: n }, (_, i) => F.P(m + x + r * Math.cos((i / n) * 2 * Math.PI), y(18.2) + r * Math.sin((i / n) * 2 * Math.PI), o)), renk, F.n, TIP.PVC); d(0, 0.75, 0.57, '#c8102e'); d(-0.12, 0.44, 0.58, '#f6f4f0'); d(-0.01, 0.35, 0.59, '#c8102e'); for (let i = 0; i < 5; i++) { const p = (k, r) => F.P(m + 0.36 + r * Math.cos(Math.PI + (k * Math.PI) / 5), y(18.2) + r * Math.sin(Math.PI + (k * Math.PI) / 5), 0.6), j = i * 2; cokgen(B, [p(0, 0), p(j - 1, 0.08), p(j, 0.21), p(j + 1, 0.08)], '#f6f4f0', F.n, TIP.PVC); }
}

// üç gözlü revak: altta kapı önü, üstte kemerli balkon; önünde merdiven, solunda (doğuda) rampa
function revak(B) {
  const { zt, y, q, ince } = arac(B), [u0, V, u1] = REV, F = yuz(W(u1, V), W(u0, V)), A = 0.34, w = (F.L - 4 * A) / 3, IY = '#7f8c99', kutu = (a, b, c, d, h0, h1, r, o) => B.kutu(...W((a + c) / 2, (b + d) / 2), (c - a) / 2, (d - b) / 2, y(h0), y(h1), r, { U: W.U, ...o });
  parca(B, F, 0, F.L, y(8.42), y(10.1), ACIK, 0); LEV = { F, s: [0.85, 6.85], y: [y(9.02), y(10.05)] }; for (const [a, b] of [[0.25, 0.72], [6.98, 7.75]]) parca(B, F, a, b, y(9.32), y(9.86), '#7a8087', 0.03, TIP.PVC);
  for (let i = 0; i < 4; i++) { const a = i * (w + A), m = W(u1 - a - A / 2, V + A / 2); parca(B, F, a, a + A, y(F0 - 0.1), y(8.42), ACIK, 0); for (const [s, t] of [[a, -1], [a + A, 1]]) parca(B, t < 0 ? yuz(yatay(F, s, -A), yatay(F, s, 0)) : yuz(yatay(F, s, 0), yatay(F, s, -A)), 0, A, y(F0 - 0.1), y(8.42), ACIK, 0); if (ince) { parca(B, yuz(yatay(F, a + A, -A), yatay(F, a, -A)), 0, A, y(F0 - 0.1), y(8.42), ACIK, 0); parca(B, F, a - 0.02, a + A + 0.02, y(F0 - 0.1), y(F0 + 0.75), KREM, 0.02); } nokta(B, m, 0.22); }
  for (let i = 0; i < 3; i++) { const a = A + i * (w + A), b = a + w; // üst göz: kademeli beyaz kenar, arkasında sivri kemerli koyu yüz
    const K = [[a, a + 0.3, 7.6], [a + 0.3, a + 0.6, 7.9], [a + 0.6, a + 0.88, 8.18], [b - 0.88, b - 0.6, 8.18], [b - 0.6, b - 0.3, 7.9], [b - 0.3, b, 7.6]]; for (const [c, d, h] of K) { parca(B, F, c, d, y(h), y(8.43), ACIK, 0); if (ince) cokgen(B, [F.P(c, y(h), 0), F.P(d, y(h), 0), F.P(d, y(h), -0.24), F.P(c, y(h), -0.24)], IY, ALT); }
    const NK = kemer(a + 0.18, b - 0.18, y(5.5), y(6), 2, { sivri: true, n: ince ? 6 : 3 }); kemerDelik(B, F, [a, b], [y(5.5), y(8.45)], NK, IY, { o: -0.24 }); { const R = yuz(yatay(F, b, -0.26), yatay(F, a, -0.26)), t = (s) => b - s, NR = kemer(t(b - 0.18), t(a + 0.18), y(5.5), y(6), 2, { sivri: true, n: ince ? 6 : 3 }); if (ince) kemerDelik(B, R, [0, w], [y(5.5), y(8.45)], NR, IY); }
    blok(B, F, a - 0.08, b + 0.08, y(4.95), y(5.9), BEYAZ, 0.2, -0.24, { alt: IY, arka: y(5.45) }); for (const [c, d, h] of [[a, a + 0.3, 4.58], [a + 0.3, a + 0.62, 4.78], [b - 0.62, b - 0.3, 4.78], [b - 0.3, b, 4.58]]) blok(B, F, c, d, y(h), y(4.96), BEYAZ, 0.14, -0.2, { ust: null, alt: IY }); } // balkon korkuluğu ve altındaki kademeler
  // yanlar: iki katta dikdörtgen açıklık
  for (const [u, t] of [[u1, 1], [u0, -1]]) { const K = t > 0 ? yuz(W(u, VC), W(u, V)) : yuz(W(u, V), W(u, VC)); for (const [h0, h1, r] of [[8.2, 10.1, ACIK], [4.9, 5.55, ACIK], [5.55, 6.4, IY]]) { parca(B, K, 0, K.L, y(h0), y(h1), r, 0); parca(B, yuz(yatay(K, K.L, -0.2), yatay(K, 0, -0.2)), 0, K.L, y(h0), y(h1), r, 0); } cokgen(B, [K.P(0, y(6.4), 0), K.P(K.L, y(6.4), 0), K.P(K.L, y(6.4), -0.2), K.P(0, y(6.4), -0.2)], BEYAZ, UST); cokgen(B, [K.P(0, y(8.2), 0), K.P(K.L, y(8.2), 0), K.P(K.L, y(8.2), -0.2), K.P(0, y(8.2), -0.2)], IY, ALT);
    parca(B, K, 0, K.L, y(-0.8), y(2.85), t > 0 ? ACIK : TAS, 0.02, t > 0 ? TIP.SIVA : TIP.TAS); parca(B, yuz(yatay(K, K.L, -0.22), yatay(K, 0, -0.22)), 0, K.L, y(F0 - 0.1), y(2.85), KREM, 0); cokgen(B, [K.P(0, y(2.85), 0.05), K.P(K.L, y(2.85), 0.05), K.P(K.L, y(2.85), -0.22), K.P(0, y(2.85), -0.22)], KREM, UST); B.engel.push([...K.a, ...K.b, 0.2]); }
  const doseme = (h, r, n) => cokgen(B, [q(u0, V, h), q(u1, V, h), q(u1, VC, h), q(u0, VC, h)], r, n); doseme(4.96, '#c9cdd1', ALT); doseme(5.5, '#9a9790', UST); doseme(8.4, '#c9cdd1', ALT); doseme(9.75, '#9c5a57', UST); parca(B, yuz(W(u0, V + 0.2), W(u1, V + 0.2)), 0, F.L, y(9.7), y(10.1), ACIK, 0); cokgen(B, [q(u0, V, 10.1), q(u1, V, 10.1), q(u1, V + 0.2, 10.1), q(u0, V + 0.2, 10.1)], BEYAZ, UST); for (const u of [-2.6, 0.3, 3.2]) B.lamba.push(q(u, V + 1.7, 4.7));
  // sahanlık, merdiven, rampa ve eğik korkuluk duvarları
  const zf = y(F0 - 0.05), dip = B.Y(...W(-1, -12)), ra = B.Y(...W(3, RS)); cokgen(B, [q(u0, VR, F0 - 0.05), q(u1, VR, F0 - 0.05), q(u1, VC, F0 - 0.05), q(u0, VC, F0 - 0.05)], '#b7b0a2', UST, TIP.MERMER); yuruAlan(B, W, [u0, VR - 0.01, u1, VC + 0.05], zf);
  const m = merdiven(B, N, { u0: -MU[1], u1: -MU[0], v0: -VR, ust: zf, alt: dip, bas: 0.33, h: 0.165, renk: ['#c7bca3', '#bdb298'], alin: '#a59a82' }), son = m.uc + 0.35;
  cokgen(B, [N(-RU[1], -VR), N(-RU[0], -VR), N(-RU[0], -RS), N(-RU[1], -RS)].map((p, i) => [p[0], i < 2 ? zf : ra + 0.01, p[1]]), '#a5a19a', UST); yuruAlan(B, N, [-RU[1], -VR - 0.01, -RU[0], -RS], (_, v) => zf + ((ra + 0.01 - zf) * Math.max(0, v + VR)) / (VR - RS));
  const duvar = (a, b, uc, alt, renk, tip) => { prizma(B, N, [[-VR - 0.2, dip - 0.7], [uc, dip - 0.7], [uc, alt + 0.5], [-VR - 0.2, zf + 0.62]], a, b, renk, { ust: KREM, tip }); B.engel.push([...N((a + b) / 2, -VR), ...N((a + b) / 2, uc), 0.12]); };
  duvar(-MU[0], -MU[0] + 0.24, son, dip, TAS, TIP.TAS); duvar(-RU[0], -MU[1], son, dip, KREM, TIP.SIVA); duvar(-RU[1] - 0.2, -RU[1], -RS, ra, ACIK, TIP.SIVA);
}

// doğu kolunun kapısı: beşik damlı koyu sundurma, kuzeye inen merdiven
function yanKapi(B, F) {
  const { y, q, ince } = arac(B), [a, b, V] = YK, zf = y(F0 - 0.05), dip = B.Y(...W(21, -21)), KOY = '#3e4347', m = (a + b) / 2, s = DIS - KD;
  camKapi(B, F, s - 0.95, s + 0.95, y(F0), y(4.6), { cerceve: KAPI, kanat: 0.95, o: 0.6 }); parca(B, F, s - 0.95, s + 0.95, y(F0), y(F0 + 0.95), KAPI, 0.62, TIP.PVC);
  cokgen(B, [q(a, V, F0 - 0.05), q(b, V, F0 - 0.05), q(b, VN - 0.5, F0 - 0.05), q(a, VN - 0.5, F0 - 0.05)], '#b7b0a2', UST, TIP.MERMER); yuruAlan(B, W, [a, V - 0.01, b, VN + 0.05], zf); const mr = merdiven(B, N, { u0: -b, u1: -a, v0: -V, ust: zf, alt: dip, bas: 0.33, h: 0.165, renk: ['#c7bca3', '#bdb298'], alin: '#a59a82' }), son = mr.uc + 0.3;
  for (const [c, d] of [[-b - 0.2, -b], [-a, -a + 0.2]]) { prizma(B, N, [[-VN, dip - 0.7], [-V, dip - 0.7], [-V, zf + 0.6], [-VN, zf + 0.6]], c, d, TAS, { ust: KREM, tip: TIP.TAS }); prizma(B, N, [[-V, dip - 0.7], [son, dip - 0.7], [son, dip + 0.5], [-V, zf + 0.6]], c, d, TAS, { ust: KREM, tip: TIP.TAS }); B.engel.push([...N((c + d) / 2, -VN), ...N((c + d) / 2, son), 0.12]); }
  // sundurma: mahyası kapıya dik
  const g = 1.75, h0 = 4.5, h1 = 5.22, vo = V - 0.2, vi = VN - 0.5; for (const t of [-1, 1]) { const e = m + t * g; cokgen(B, [q(e, vo, h0), q(e, vi, h0), q(m, vi, h1), q(m, vo, h1)], KOY, UST, TIP.SAC); cokgen(B, [q(e, vo, h0 - 0.05), q(e, vi, h0 - 0.05), q(m, vi, h1 - 0.05), q(m, vo, h1 - 0.05)], '#2f3336', ALT); const K = t > 0 ? yuz(W(e, vi), W(e, vo)) : yuz(W(e, vo), W(e, vi)); parca(B, K, 0, K.L, y(h0 - 0.14), y(h0 + 0.02), KOY, 0, TIP.PVC); for (const v of [V + 0.15, vi - 0.1]) { const w = W(m + t * 1.32, v); B.kutu(...w, 0.05, 0.05, zf, y(h0 - 0.02), DEMIR, { U: W.U, ust: false }); } }
  { const K = yuz(W(m + g, vo), W(m - g, vo)); cokgen(B, [K.P(0, y(h0 - 0.14)), K.P(K.L, y(h0 - 0.14)), K.P(K.L, y(h0)), K.P(g, y(h1)), K.P(0, y(h0))], KOY, K.n, TIP.PVC); } B.lamba.push(q(m, V + 0.8, 4.3)); if (ince) for (const t of [-1, 1]) { const u = m + t * 1.32; B.boru(q(u, V + 0.15, 4.3), q(u, vi, 4.3), 0.03, DEMIR, { m: 4 }); }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#c3c7cb', ust: '#dcdedf', dh: 1.1, kal: 0.22, h: 1.75, demir: '#3b4044', adim: 2.7, ince: false }; tel(B, [G(-3.35, 0), W(-41, -29.8), W(38.3, -29.3), W(37.8, 22.8), W(-39.6, 21.6), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2, '#c3c7cb', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2, g + 2.12, '#dcdedf', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(3.45, -0.3), G(6.3, -0.42), { h: 1.75, demir: DEMIR }); kanat(B, G(-3.35, -0.32), G(-4, -3.1), { h: 1.75, demir: DEMIR }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10.5]); // kanatlar duvara yaslı: araba avluda dönebilsin
  const ya = (r, renk = '#b5ab9b') => B.yama([[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]].map((p) => W(...p)), 0.03, renk, { adim: ince ? 7 : 14 }); ya([-36.6, -29.2, 35.4, -14.0]); ya([-36.6, -14.2, -28.8, 20.8]); ya([28.8, -14.2, 35.2, 21.8]); ya([-28.9, 13.3, 28.9, 21.2]); ya([-10.9, -14.2, 10.9, -2.9]);
  // aydınlatma direkleri ve bayrak
  for (const [u, v, t] of [[14.6, -21.5, -1], [-13.6, -20.5, 1]]) { const w = W(u, v), g = B.Y(...w), k = W(u + t * 1.7, v); B.boru([w[0], g - 0.3, w[1]], [w[0], g + 6.6, w[1]], 0.07, '#a9afb3', { G: B.M, r2: 0.045 }); B.boru([w[0], g + 6.6, w[1]], [k[0], g + 7, k[1]], 0.035, '#a9afb3', { G: B.M, m: 5 }); B.kutu(...k, 0.32, 0.11, g + 6.94, g + 7.06, '#e4e6e6', { U: W.U, alt: true }); B.lamba.push([k[0], g + 6.8, k[1]]); nokta(B, w, 0.12); }
  bayrak(B, W(6.1, -10.2), 7.8, 0.95, 2.4); nokta(B, W(6.1, -10.2), 0.72);
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.05, px: [1024, 176], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#1c84c4', 0, 0, w, h); g.fillStyle = '#eef1f1'; g.beginPath(); g.arc(94, h / 2, 64, 0, 7); g.fill(); g.strokeStyle = '#9fb3c0'; g.lineWidth = 5; g.beginPath(); g.arc(94, h / 2, 46, 0, 7); g.stroke(); const r = '#14304f'; yazi(g, 'AĞRI-MERKEZ', 190, 30, 34, r, { hiza: 'left' }); yazi(g, 'ŞEHİT ER VEFA ÇELİK', 186, 86, 82, r, { hiza: 'left', en: w - 210 }); yazi(g, 'ORTAOKULU', 190, 146, 48, r, { hiza: 'left' }); } }];
export const vefaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_vefa', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_vefa', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const VEFA_OLCU = { TABAN, YURU: [[G(0, -8), W(-26, -22), W(0.3, -17), W(0.3, -4.6)], [W(0.3, -17), W(3.1, -16.4), W(3.1, -6.4), W(0, -5.6)], [W(0.3, -17), W(12, -24.5), W(21.05, -24), W(21.05, -15.4)], [G(0, -8), W(-33, -10), W(-33, 17), W(-20, 17.5)]] };
