// İbrahim Çeçen İlkokulu (Ağrı Merkez): kuzeye bakan üç katlı beyaz ana blok (renkli pencere araları, pembe girinti, kırmızı saçaklı giriş) ve doğusunda tek katlı, gri sac çatılı, renkli ek bina (kodla çizim).
//   CECEN_YER | cecenVeri(sehir): dunyaKur'dan önce | cecenBos(x, z) | cecenKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesi (ibrahimcecenilkokulu.meb.k12.tr): 2021-07 tarihli cephe fotoğrafı, 2018 dolaylarında stratejik plandaki resim, tarihçe. Yer, taban, çatı ve avlu uydudan (Bing, ±1 m).
//   Okul 2024-25'te yenilendi; yeni cephenin bütününü gösteren fotoğraf bulunamadığından 2021 hâli çizildi. Batı avlusundaki yeni anaokulunun yeri boş bırakıldı.
// TAHMİN: güney ve batı yüzlerin pencereleri, ek binanın yan ve arka pencereleri, arkadaki eklenti ve giriş saçağı, ana sahanlığın batı basamakları, doğu, güney ve batı avlu duvarları, kapı kanatları,
//   sağ kanatta fotoğrafta seçilemeyen yanak renkleri, ana tabelanın yazısı (fotoğrafta okunmuyor; Bakanlıktaki ad yazıldı). Tabelalardaki amblem yerine boş daire var.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, camKapi, parca, cokgen, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-2405.1, 181.6], W = cerceve(O, 180), G = cerceve([-2362.6, 151.2], 180); // W: ana bloğun kuzeydoğu köşesi, u batıya, v kuzeye; G: araba kapısı, +v sokağa
const UST = [0, 1, 0], ALT = [0, -1, 0];
const BEYAZ = '#dcdcd7', TURKUAZ = '#72a9ac', MOR = '#66668c', SARI = '#c4a844', PEMBE = '#c58f9e', GPEMBE = '#b97f92', KIRMIZI = '#8e2c2b', PETROL = '#628997', LEYLAK = '#9e8db0', TAS = '#a09283', SAC = '#a3a8a9', BORDO = '#56202a', DEMIR = '#4a4d50', DOGRAMA = '#f1efe9';
const KOYUSU = { [TURKUAZ]: '#4f8285', [MOR]: '#4b4b6b', [SARI]: '#9a8230', [PEMBE]: '#9d6a7a', [GPEMBE]: '#91607a', [PETROL]: '#476a76', [LEYLAK]: '#76688a', [BEYAZ]: '#b9b9b4' };
const KAT = [[1.6, 2.96], [4.86, 6.22], [8.12, 9.48]], H = 10.2, DU = 33.3, DV = 17.65, VM = -DV / 2, EG = 0.3316;
const dam = (v) => 10.55 + (v >= VM ? 0.5 - v : v + DV + 0.5) * EG; // ana çatının kesiti
const ANA = [[0, 0], [13.5, 0], [13.5, -0.45], [19.8, -0.45], [19.8, 0], [DU, 0], [DU, -DV], [0, -DV], [0, -10], [1.3, -10], [1.3, -7.75], [0, -7.75]];
const EK = [-30.9, -13.9, -2.9, 2.61], ARKA = [25.7, -23, 33.2, -DV];
const TABAN = { ana: ANA.map(([u, v]) => W(u, v)), ek: dunya(W, EK), arka: dunya(W, ARKA), terasgiris: dunya(W, [10.1, -0.45, 22.6, 3.7]), terasek: dunya(W, [-25.3, 2.61, -19.7, 5.5]) };
const KUZEY = [[-2500, 201], [-2490, 197], [-2480, 192.6], [-2470, 188], [-2456, 181.9], [-2450, 179.6], [-2445.8, 177.9], [-2428.7, 171.3], [-2401.7, 160.4], [-2394.2, 157.1], [-2380.8, 152.9], [-2375, 152.1], [-2370, 151.7], G(3.25, 0)];
const DOGU = [G(-3.25, 0), [-2355, 151.3], [-2354.5, 195], [-2356, 236]], GUNEY = [[-2356, 236], [-2407, 237.5], [-2490, 237.5], [-2501, 236]], BATI = [[-2501, 221], [-2500, 201]];
const KAMPUS = [...KUZEY, [-2366, 149.8], ...DOGU, ...GUNEY.slice(1), ...BATI];
const YOL = [[-2369.7, 139.8], G(0, 6.5), G(0, 0), G(0, -3)];
const AGAC = [[-2475, 194, 2, 8], [-2419, 166, 2, 9], [-2463, 188, 2, 8], [-2488, 198, 2, 7.5], [-2493, 216, 2, 8], [-2388.6, 160.1, 2, 10], [-2391.4, 161, 2, 9.4], [-2408, 166.5, 2, 9.6]];
export const CECEN_YER = [{ x: -2397, z: 190, r: 52 }];
export const cecenBos = (x, z) => x > -2503 && x < -2352 && z > 149 && z < 240 && icinde(x, z, KAMPUS);
export function cecenVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezCecen) return 0; const n = yerAc(sehir, 'cecen', TABAN); duvarAyikla(sehir, cecenBos); duvarKes(sehir, cecenBos, 0.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 1.4 }); sehir.merkezCecen = true; return n;
}

const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const yW = (a, b) => yuz(W(...a), W(...b)); // W çerçevesinde yüz: a'dan b'ye, dışı solda
// boyalı yüz şeridi: y0..y1 arasında [s0, s1, renk] parçaları; D deliklerinin (s0, s1, y0, y1) yeri boş kalır
function boya(B, F, y0, y1, P, D = [], o = 0) {
  for (const [a, b, r] of P) { let s = a; for (const d of D.filter((d) => d.s1 > a && d.s0 < b && d.y1 > y0 + 1e-3 && d.y0 < y1 - 1e-3).sort((x, y) => x.s0 - y.s0)) { const l = Math.max(a, d.s0), r2 = Math.min(b, d.s1); parca(B, F, s, l, y0, y1, r, o); parca(B, F, l, r2, y0, Math.min(y1, d.y0), r, o); parca(B, F, l, r2, Math.max(y0, d.y1), y1, r, o); s = r2; } parca(B, F, s, b, y0, y1, r, o); }
}
// gömülü pencere: yanaklar (sag: sağ yanağın rengi), lento, denizlik, camlar (bol: alttan yukarı [pay, stil]), parmaklık
function pencere(B, F, { s0, s1, y0, y1 }, { der = 0.2, ic = BEYAZ, sag = ic, esik = '#e6e5df', bol, kn = 0.75, par = false }) {
  const d = -der, dy = [F.d[0], 0, F.d[1]], ince = !B.mobil;
  if (ince) { cokgen(B, [F.P(s0, y0, 0), F.P(s0, y0, d), F.P(s0, y1, d), F.P(s0, y1, 0)], ic, dy); cokgen(B, [F.P(s1, y0, 0), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s1, y1, 0)], sag, dy.map((v) => -v)); cokgen(B, [F.P(s0, y1, 0), F.P(s1, y1, 0), F.P(s1, y1, d), F.P(s0, y1, d)], ic, ALT);
    parca(B, F, s0 - 0.05, s1 + 0.05, y0 - 0.07, y0, esik, 0.05, TIP.PVC); cokgen(B, [F.P(s0 - 0.05, y0, 0.05), F.P(s1 + 0.05, y0, 0.05), F.P(s1 + 0.05, y0, d), F.P(s0 - 0.05, y0, d)], esik, UST, TIP.PVC); }
  let y = y0; for (const [pay, stil] of bol) { camKapi(B, F, s0, s1, y, y + pay, { cerceve: DOGRAMA, kanat: kn, stil, o: d + 0.02 }); y += pay; }
  if (par && ince) { for (let s = s0 + 0.19; s < s1 - 0.1; s += 0.22) parca(B, F, s - 0.012, s + 0.012, y0, y1, DEMIR, d + 0.1, TIP.PVC); for (const t of [0.12, 0.6, 0.92]) parca(B, F, s0, s1, y0 + (y1 - y0) * t, y0 + (y1 - y0) * t + 0.025, DEMIR, d + 0.11, TIP.PVC); }
}
// ay yıldız: F yüzünde (s, y) ortalı; r ayın yarıçapı
function ayyildiz(B, F, s, y, r, o, zem = KIRMIZI) {
  const d = (cs, cy, R, renk, oo, n = 14) => cokgen(B, Array.from({ length: n }, (_, i) => F.P(cs + R * Math.cos((i / n) * 2 * Math.PI), cy + R * Math.sin((i / n) * 2 * Math.PI), oo)), renk, F.n, TIP.PVC);
  d(s - r * 0.35, y, r, '#f4f2ee', o); d(s - r * 0.1, y, r * 0.8, zem, o + 0.004);
  const c = s + r, k = (i, R) => F.P(c + R * Math.cos(Math.PI + (i * Math.PI) / 5), y + R * Math.sin(Math.PI + (i * Math.PI) / 5), o + 0.006); for (let i = 0; i < 10; i += 2) cokgen(B, [F.P(c, y, o + 0.006), k(i - 1, r * 0.2), k(i, r * 0.52), k(i + 1, r * 0.2)], '#f4f2ee', F.n, TIP.PVC);
}

let LEV = []; // tabelaların yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const zt = B.Y(...W(17.3, 4.5)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  LEV = []; ana(B, { y, q }); giris(B, { y, q, zt }); ekBina(B, { y: (h) => zt + h - 0.2, q: (u, v, h) => q(u, v, h - 0.2) }); arka(B, { y, q });
}

function ana(B, { y, q }) {
  const ince = !B.mobil, P = ANA.map(([u, v]) => W(u, v)); yuzler(P).forEach((F) => B.engel.push([...F.a, ...F.b, 0.15]));
  const DL = (s0, s1, [a, b], e = {}) => ({ s0, s1, y0: y(a), y1: y(b), ...e });
  // bir yüzün tamamı: kat şeritlerinde boyalar, aralarda beyaz
  const yuzCiz = (F, D, renk = BEYAZ, serit = () => null) => { let h = -0.8; KAT.forEach(([a, b], k) => { boya(B, F, y(h), y(a), [[0, F.L, renk]], D); boya(B, F, y(a), y(b), serit(k) ?? [[0, F.L, renk]], D); h = b; }); boya(B, F, y(h), y(H), [[0, F.L, renk]], D); };
  const camla = (F, D, e = {}) => D.forEach((d) => pencere(B, F, d, { bol: [[0.88, 1], [0.48, 3]], ...e, ...d }));
  const WIN = [0.655, 4.075, 7.495, 10.915], PAN = [[2.905, 4.075], [6.325, 7.495], [9.745, 10.915]];
  // ön kanatlar: s = u (sol) ve u − 19,8 (sağ); renkler alttan üste, soldan sağa
  const SOL = { pan: [[PEMBE, TURKUAZ, MOR], [MOR, SARI, PEMBE], [TURKUAZ, MOR, SARI]], yan: [[TURKUAZ, PEMBE, TURKUAZ, MOR], [MOR, SARI, PEMBE, TURKUAZ], [SARI, TURKUAZ, MOR, SARI]] };
  const SAG = { pan: [[PEMBE, MOR, TURKUAZ], [TURKUAZ, SARI, PEMBE], [SARI, TURKUAZ, MOR]], yan: [[PEMBE, PEMBE, MOR, TURKUAZ], [TURKUAZ, SARI, PEMBE, MOR], [PEMBE, SARI, TURKUAZ, MOR]] };
  for (const [F, u0, R] of [[yW([0, 0], [13.5, 0]), 0, SOL], [yW([19.8, 0], [DU, 0]), 19.8, SAG]]) {
    const X = u0 ? WIN.map((a) => DU - a - 2.25 - u0).reverse() : WIN, PN = u0 ? PAN.map(([a, b]) => [DU - b - u0, DU - a - u0]).reverse() : PAN;
    const D = KAT.flatMap((k, i) => X.map((s, j) => DL(s, s + 2.25, k, { sag: R.yan[i][j], par: i === 0 })));
    yuzCiz(F, D, BEYAZ, (i) => { const L = []; let s = 0; PN.forEach(([a, b], j) => { L.push([s, a, BEYAZ], [a, b, R.pan[i][j]]); s = b; }); L.push([s, F.L, BEYAZ]); return L; }); camla(F, D);
  }
  // pembe girinti: kapı ve üstünde ikişer pencere
  { const F = yW([13.5, -0.45], [19.8, -0.45]), D = [1, 2].flatMap((i) => [0.075, 3.975].map((s) => DL(s, s + 2.25, KAT[i], { ic: KOYUSU[GPEMBE] })));
    yuzCiz(F, D, GPEMBE, (i) => (i ? [[0, 2.325, GPEMBE], [2.325, 3.975, i > 1 ? TURKUAZ : MOR], [3.975, F.L, GPEMBE]] : null)); camla(F, D);
    for (const [a, b] of [[[13.5, 0], [13.5, -0.45]], [[19.8, -0.45], [19.8, 0]]]) parca(B, yW(a, b), 0, 0.45, y(-0.8), y(H), GPEMBE, 0);
    LEV.push({ F, s: [0.5, 6], y: [y(6.4), y(7.65)], o: 0.05, px: [1024, 234], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e6eaec', 0, 0, w, h); dolgu(g, '#2668ab', 7, 7, w - 14, h - 14); g.strokeStyle = '#e6eaec'; g.lineWidth = 9; g.beginPath(); g.arc(112, h / 2, 70, 0, 7); g.stroke(); yazi(g, 'AĞRI', 604, 62, 58, '#ffffff', { en: 780 }); yazi(g, 'İBRAHİM ÇEÇEN İLKOKULU', 604, 160, 84, '#ffffff', { en: 790 }); } }); }
  // doğu (kalkan) duvarı: penceresiz beyaz, ortasında derin pembe girinti; s = v + 17,65
  { const a = yW([0, -DV], [0, -10]), b = yW([0, -7.75], [0, 0]), kalkan = (F, v0, v1) => { const L = [[F.P(0, y(H)), F.P(F.L, y(H)), F.P(F.L, y(dam(v1))), ...(v0 < VM && v1 > VM ? [F.P(F.L * (VM - v0) / (v1 - v0), y(dam(VM)))] : []), F.P(0, y(dam(v0)))]]; for (const N of L) cokgen(B, N, BEYAZ, F.n); };
    for (const [F, v0, v1] of [[a, -DV, -10], [b, -7.75, 0]]) { parca(B, F, 0, F.L, y(-0.8), y(H), BEYAZ, 0); kalkan(F, v0, v1); }
    const F = yW([1.3, -10], [1.3, -7.75]), D = KAT.map((k) => DL(0.375, 1.875, k, { ic: KOYUSU[GPEMBE] })); yuzCiz(F, D, GPEMBE); camla(F, D);
    cokgen(B, [F.P(0, y(H)), F.P(F.L, y(H)), F.P(F.L, y(dam(-7.75))), F.P(VM + 10, y(dam(VM))), F.P(0, y(dam(-10)))], GPEMBE, F.n);
    for (const [v, s] of [[-10, 1], [-7.75, -1]]) cokgen(B, [q(0, v, -0.8), q(1.3, v, -0.8), q(1.3, v, dam(v)), q(0, v, dam(v))], GPEMBE, [W.V[0] * s, 0, W.V[1] * s]); }
  // batı ve güney (TAHMİN): aynı pencere düzeni
  { const F = yW([DU, 0], [DU, -DV]), D = KAT.flatMap((k, i) => [1.3, 5.5, 9.9, 14.1].map((s) => DL(s, s + 2.25, k, { par: i === 0 }))); yuzCiz(F, D); camla(F, D, { der: 0.14 });
    cokgen(B, [F.P(0, y(H)), F.P(F.L, y(H)), F.P(F.L, y(dam(-DV))), F.P(-VM, y(dam(VM))), F.P(0, y(dam(0)))], BEYAZ, F.n); }
  { const F = yW([DU, -DV], [0, -DV]), D = KAT.flatMap((k, i) => [...WIN, ...WIN.map((a) => DU - a - 2.25)].filter((s) => i || (s > 8 && !(s > 8 && s < 12.2))).map((s) => DL(s, s + 2.25, k, { par: i === 0 }))); yuzCiz(F, D); camla(F, D, { der: 0.14 });
    parca(B, F, 0, F.L, y(H), y(dam(-DV)), BEYAZ, 0); }
  parca(B, yW([0, 0], [13.5, 0]), 0, 13.5, y(H), y(dam(0)), BEYAZ, 0); parca(B, yW([19.8, 0], [DU, 0]), 0, 13.5, y(H), y(dam(0)), BEYAZ, 0); parca(B, yW([13.5, -0.45], [19.8, -0.45]), 0, 6.3, y(H), y(dam(-0.45)), GPEMBE, 0);
  // beşik çatı: doğudaki girintide kenar içeri kırılır
  for (const [a, b, c] of [[0.5, -7.75, 0], [-7.75, VM, 1.3], [VM, -10, 1.3], [-10, -DV - 0.5, 0]]) cokgen(B, [q(c, a, dam(a)), q(DU, a, dam(a)), q(DU, b, dam(b)), q(c, b, dam(b))], '#8d9293', UST, TIP.SAC);
  for (const [v, s] of [[0.5, 1], [-DV - 0.5, -1]]) { const F = s > 0 ? yW([0, v], [DU, v]) : yW([DU, v], [0, v]); parca(B, F, 0, DU, y(10.2), y(10.56), '#c3c6c5', 0, TIP.PVC); cokgen(B, [q(0, v, 10.2), q(DU, v, 10.2), q(DU, v - 0.5 * s, 10.2), q(0, v - 0.5 * s, 10.2)], '#cfd0cc', ALT, TIP.PVC); }
  // zemin kat önünde kırmızı beyaz bordür
  if (ince) for (let i = 0; i < 16; i++) B.kutu(...W(0.3 + i * 0.606, 0.75), 0.303, 0.15, y(-0.5), y(0.22), i & 1 ? '#d9d8d2' : KIRMIZI, { U: W.U }); else B.kutu(...W(4.85, 0.75), 4.85, 0.15, y(-0.5), y(0.22), KIRMIZI, { U: W.U });
  B.engel.push([...W(0.2, 0.75), ...W(9.6, 0.75), 0.15]);
}

// kapı, yüksek sahanlık, iki yana inen basamaklar, kırmızı korkuluk duvarı ve üçgen alınlı saçak
function giris(B, { y, q, zt }) {
  const ince = !B.mobil, F = yW([13.5, -0.45], [19.8, -0.45]), SH = 0.88;
  parca(B, F, 1.3, 6.25, y(SH), y(3.1), KIRMIZI, 0.02, TIP.PVC); parca(B, F, 1.52, 6.02, y(SH), y(1.9), '#dfded9', 0.03, TIP.PVC); camKapi(B, F, 1.52, 6.02, y(1.9), y(2.78), { cerceve: DOGRAMA, kanat: 0.75, o: 0.04 });
  if (ince) { for (let s = 1.75; s < 6; s += 0.25) parca(B, F, s - 0.015, s + 0.015, y(1.9), y(2.78), '#e9e8e3', 0.06, TIP.PVC); for (const s of [2.27, 3.77, 5.27]) parca(B, F, s - 0.02, s + 0.02, y(SH), y(1.9), '#8a8a86', 0.04, TIP.PVC); }
  // sahanlık
  cokgen(B, [q(11.6, -0.45, SH), q(21, -0.45, SH), q(21, 3.4, SH), q(11.6, 3.4, SH)], '#77736d', UST, TIP.PVC); yuruAlan(B, W, [11.58, -0.45, 21.02, 3.4], y(SH));
  const renk = ['#5c5a57', '#53514f'];
  merdiven(B, cerceve(W(11.6, 0), -90), { u0: 0, u1: 3.4, v0: 0, ust: y(SH), alt: B.Y(...W(10, 1.7)), renk, alin: '#3f3e3c' });
  merdiven(B, cerceve(W(21, 0), 90), { u0: -3.4, u1: 0, v0: 0, ust: y(SH), alt: B.Y(...W(22.7, 1.7)), renk, alin: '#3f3e3c' });
  // öndeki kırmızı korkuluk duvarı (u; h)
  prizma(B, cerceve(O, 90), [[11.1, y(-0.6)], [22.6, y(-0.6)], [22.6, y(0.61)], [21, y(1.33)], [11.9, y(1.35)], [11.1, y(0.94)]], -3.6, -3.4, KIRMIZI, { ust: '#a8403b' });
  B.engel.push([...W(11.15, 3.5), ...W(22.55, 3.5), 0.12]);
  if (ince) for (let u = 12.6; u < 20.6; u += 1.2) parca(B, yW([11.1, 3.6], [22.6, 3.6]), u - 11.1, u - 11.06, y(0), y(1.28), '#b9534e', 0.006);
  // saçak: mahyası duvara dik
  const A = 10.6, C = 22.6, T = 16.5, V = 3.7, v0 = -0.45;
  for (const [a, b] of [[A, T], [T, C]]) { const h = (u) => (u === T ? 4.82 : 3.73); cokgen(B, [q(a, v0, h(a)), q(b, v0, h(b)), q(b, V, h(b)), q(a, V, h(a))], SAC, UST, TIP.SAC); }
  cokgen(B, [q(A, v0, 3.5), q(C, v0, 3.5), q(C, V, 3.5), q(A, V, 3.5)], '#d5d4ce', ALT, TIP.PVC);
  const O1 = yW([A, V], [C, V]); parca(B, O1, 0, O1.L, y(3.5), y(3.73), KIRMIZI, 0.01, TIP.PVC); cokgen(B, [O1.P(0, y(3.73), 0.01), O1.P(O1.L, y(3.73), 0.01), O1.P(T - A, y(4.82), 0.01)], KIRMIZI, O1.n, TIP.PVC);
  ayyildiz(B, O1, T - A, y(4.17), 0.22, 0.02);
  for (const [a, b] of [[[A, v0], [A, V]], [[C, V], [C, v0]]]) parca(B, yW(a, b), 0, V - v0, y(3.5), y(3.73), KIRMIZI, 0, TIP.PVC);
  const M = B.mobil ? B.A : B.M;
  for (const [u, v] of [[10.9, 3.6], [18.5, 3.7], [22.5, 3.7], [10.6, 0.1], [14.3, 3.65]]) { B.boru(q(u, v, -0.4), q(u, v, 3.52), 0.045, '#e8e7e2', { m: ince ? 6 : 3, G: M }); nokta(B, W(u, v), 0.07); }
}

function ekBina(B, { y, q }) {
  const ince = !B.mobil, [a, b, c, d] = EK; yuzler(dunya(W, EK)).forEach((F) => B.engel.push([...F.a, ...F.b, 0.15]));
  const ac = (m, e = {}) => ({ s0: m - 0.75, s1: m + 0.75, y0: y(0.95), y1: y(2.4), ...e }), camla = (F, D, e) => D.forEach((p) => pencere(B, F, p, { der: 0.3, bol: [[0.45, 1], [1, 1]], kn: 0.5, esik: KIRMIZI, par: true, ...e, ...p }));
  const sivaliPetrol = (F, p, o = 0) => boya(B, F, y(-0.6), y(0.95), p, [], o);
  // ön yüz (s = u + 30,9)
  { const F = yW([a, d], [c, d]), S = (u) => u - a, kapi = { s0: S(-23.41), s1: S(-21.91), y0: y(0.36), y1: y(2.4) };
    const M = [-24.4, -20.87, -18.27, -16.03, -12.66, -10.35, -7.01, -4.73].map(S), IC = [SARI, LEYLAK, SARI, LEYLAK, SARI, LEYLAK, SARI, PETROL];
    const D = M.map((m, i) => ac(m, { ic: KOYUSU[IC[i]], sag: KOYUSU[IC[i]] }));
    boya(B, F, y(-0.6), y(0.95), [[0, S(-25.26), PETROL], [S(-25.26), S(-20.11), TAS], [S(-20.11), F.L, PETROL]], [kapi]);
    const X = [-25.25, -23.7, -20.87, -18.27, -16.03, -12.66, -10.35, -7.01, -4.73].map(S), R = [PETROL, BEYAZ, SARI, LEYLAK, SARI, LEYLAK, SARI, LEYLAK, SARI];
    boya(B, F, y(0.95), y(2.4), [[0, X[0], PETROL], [X[0], X[1], BEYAZ], [X[1], X[2], SARI], ...[3, 4, 5, 6, 7, 8].map((i) => [X[i - 1], X[i], R[i]]), [X[8], F.L, PETROL]], [...D, kapi]);
    boya(B, F, y(2.4), y(3.15), [[0, F.L, BEYAZ]]); camla(F, D);
    // kapı: altı beyaz, üstü demirli cam
    parca(B, F, kapi.s0, kapi.s1, y(0.36), y(1.28), '#dfded9', -0.14, TIP.PVC); camKapi(B, F, kapi.s0, kapi.s1, y(1.28), y(2.28), { cerceve: DOGRAMA, kanat: 0.5, o: -0.14 }); parca(B, F, kapi.s0, kapi.s1, y(2.28), y(2.4), '#dfded9', -0.14, TIP.PVC);
    const dy = [F.d[0], 0, F.d[1]]; for (const [s, t] of [[kapi.s0, 1], [kapi.s1, -1]]) cokgen(B, [F.P(s, y(0.36), 0), F.P(s, y(0.36), -0.16), F.P(s, y(2.4), -0.16), F.P(s, y(2.4), 0)], KOYUSU[SARI], dy.map((v) => v * t));
    if (ince) { for (let s = kapi.s0 + 0.2; s < kapi.s1 - 0.1; s += 0.22) parca(B, F, s - 0.014, s + 0.014, y(1.3), y(2.26), DEMIR, -0.1, TIP.PVC);
      // petrol sıvanın taş kabartması
      for (let i = 0; i < 46; i++) { const s = 0.15 + ((i * 1.37) % 5.2), h = 0.12 + ((i * 0.53) % (i & 1 ? 2.1 : 1.6)); parca(B, F, s, s + 0.22 + (i % 3) * 0.08, y(h), y(h + 0.11 + (i % 2) * 0.05), i % 3 ? '#557c8a' : '#709aa8', 0.008); } }
    LEV.push({ F, s: [S(-30.2), S(-26.4)], y: [y(1.92), y(2.95)], o: 0.03, px: [944, 256], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e6eaec', 0, 0, w, h); dolgu(g, '#2668ab', 7, 7, w - 14, h - 14); g.strokeStyle = '#e6eaec'; g.lineWidth = 9; g.beginPath(); g.arc(112, h / 2, 72, 0, 7); g.stroke(); yazi(g, 'AĞRI', 570, 56, 56, '#ffffff', { en: 690 }); yazi(g, 'İBRAHİM ÇEÇEN', 570, 130, 92, '#ffffff', { en: 700 }); yazi(g, 'İLKOKULU', 570, 212, 76, '#ffffff', { en: 700 }); } }); }
  // yan ve arka yüzler (TAHMİN)
  for (const [F, M] of [[yW([a, b], [a, d]), [2.2, 6, 9.8, 14.6]], [yW([c, d], [c, b]), [3.5, 8.2, 12.9]], [yW([c, b], [a, b]), [2.5, 5.8, 9.1, 12.4, 15.7, 19, 22.3, 25.6]]]) { const D = M.map((m) => ac(m)); sivaliPetrol(F, [[0, F.L, PETROL]]); boya(B, F, y(0.95), y(3.15), [[0, F.L, BEYAZ]], D); camla(F, D, { ic: BEYAZ, der: 0.18 }); }
  // gri sac kırma çatı, bordo alın
  const E = [[a - 0.45, d + 0.45], [c + 0.45, d + 0.45], [c + 0.45, b - 0.45], [a - 0.45, b - 0.45]], k = (i) => q(...E[i], 3.4), T0 = q(-22, -5.6, 5.9), T1 = q(-10.5, -5.6, 5.9);
  for (const [N, r] of [[[k(0), k(1), T1, T0], SAC], [[k(1), k(2), T1], '#969b9c'], [[k(2), k(3), T0, T1], '#969b9c'], [[k(3), k(0), T0], SAC]]) cokgen(B, N, r, UST, TIP.SAC);
  if (ince) for (let u = a + 0.2; u < c; u += 0.75) { const uT = Math.max(-22, Math.min(-10.5, u)), t = u < -22 ? (u - E[0][0]) / (-22 - E[0][0]) : u > -10.5 ? (E[1][0] - u) / (E[1][0] + 10.5) : 1, v1 = E[0][1] + (-5.6 - E[0][1]) * t; B.boru(q(u, E[0][1] - 0.03, 3.42), q(uT === u ? u : u, v1, 3.42 + 2.5 * t), 0.022, '#8b9091', { m: 3, G: B.M }); }
  yuzler(E.map((p) => W(...p))).forEach((F) => parca(B, F, 0, F.L, y(3.13), y(3.41), BORDO, 0, TIP.PVC)); // alın
  cokgen(B, E.map((p) => q(...p, 3.13)), '#d5d4ce', ALT, TIP.PVC);
  // giriş sahanlığı, basamakları ve küçük saçak
  cokgen(B, [q(-25, d, 0.36), q(-20.3, d, 0.36), q(-20.3, 4.65, 0.36), q(-25, 4.65, 0.36)], '#b4a58f', UST, TIP.PVC); yuruAlan(B, W, [-25, d - 0.02, -20.3, 4.66], y(0.36));
  merdiven(B, W, { u0: -25, u1: -20.3, v0: 4.65, ust: y(0.36), alt: B.Y(...W(-22.6, 5.6)), h: 0.13, renk: ['#a9a296', '#9f988c'], alin: '#7d776d' });
  for (const u of [-25, -20.3]) cokgen(B, [q(u, d, -0.5), q(u, 4.65, -0.5), q(u, 4.65, 0.36), q(u, d, 0.36)], '#8d857a', [W.U[0] * (u < -22 ? -1 : 1), 0, W.U[1] * (u < -22 ? -1 : 1)]);
  const A = -25.25, C = -19.7, T = -22.5, V = 5.2;
  for (const [p, r] of [[A, T], [T, C]]) { const h = (u) => (u === T ? 3.35 : 2.9); cokgen(B, [q(p, d, h(p)), q(r, d, h(r)), q(r, V, h(r)), q(p, V, h(p))], '#b9bebf', UST, TIP.SAC); }
  cokgen(B, [q(A, d, 2.75), q(C, d, 2.75), q(C, V, 2.75), q(A, V, 2.75)], '#d5d4ce', ALT, TIP.PVC);
  const F = yW([A, V], [C, V]); parca(B, F, 0, F.L, y(2.75), y(2.9), KIRMIZI, 0.01, TIP.PVC); cokgen(B, [F.P(0, y(2.9), 0.01), F.P(F.L, y(2.9), 0.01), F.P(T - A, y(3.35), 0.01)], KIRMIZI, F.n, TIP.PVC); ayyildiz(B, F, T - A, y(3.03), 0.15, 0.02);
  for (const [p, r] of [[[A, d], [A, V]], [[C, V], [C, d]]]) parca(B, yW(p, r), 0, V - d, y(2.75), y(2.9), KIRMIZI, 0, TIP.PVC);
  const M = B.mobil ? B.A : B.M;
  for (const [u, v] of [[-25.16, 2.76], [-19.75, 2.8], [-19.76, 5.1]]) { B.boru(q(u, v, -0.3), q(u, v, 2.76), 0.04, '#e8e7e2', { m: ince ? 6 : 3, G: M }); nokta(B, W(u, v), 0.06); }
  // bayrak direği (saçağın ön sol köşesi)
  B.boru(q(-25.2, 5.3, -0.3), q(-25.2, 5.3, 5.05), 0.035, '#d8dbdd', { m: ince ? 6 : 3, G: M, uc: true }); nokta(B, W(-25.2, 5.3), 0.06);
  for (const [p, r] of [[[-25.17, 5.3], [-24.2, 5.3]], [[-24.2, 5.29], [-25.17, 5.29]]]) { const f = yW(p, r), s = p[0] < -25 ? 0 : 0.97; cokgen(B, [f.P(0, y(4.35)), f.P(f.L, y(4.35)), f.P(f.L, y(4.98)), f.P(0, y(4.98))], '#b5101f', f.n, TIP.PVC); if (!s) ayyildiz(B, f, 0.36, y(4.66), 0.17, 0.006, '#b5101f'); }
}

// arkadaki tek katlı eklenti ve giriş saçağı (TAHMİN)
function arka(B, { y, q }) {
  const [a, b, c, d] = ARKA; yuzler(dunya(W, ARKA)).forEach((F, i) => { B.engel.push([...F.a, ...F.b, 0.15]); if (i !== 0) parca(B, F, 0, F.L, y(-0.8), y(3.1), BEYAZ, 0); });
  cokgen(B, [q(a, b, 3.1), q(c, b, 3.1), q(c, d, 3.1), q(a, d, 3.1)], '#8d9293', UST, TIP.SAC);
  const F = yW([25.4, -DV], [21.2, -DV]); parca(B, F, 1.2, 3, y(-0.2), y(2.4), '#dfded9', 0.02, TIP.PVC); camKapi(B, F, 1.35, 2.85, y(1.3), y(2.3), { cerceve: DOGRAMA, kanat: 0.5, o: 0.04 });
  for (const [N, r, dis] of [[[q(21.2, -DV, 2.95), q(25.4, -DV, 2.95), q(25.4, -DV - 4, 2.75), q(21.2, -DV - 4, 2.75)], SAC, UST], [[q(21.2, -DV, 2.85), q(25.4, -DV, 2.85), q(25.4, -DV - 4, 2.65), q(21.2, -DV - 4, 2.65)], '#c8c7c1', ALT]]) cokgen(B, N, r, dis, TIP.SAC);
  for (const u of [21.35, 25.25]) { B.boru(q(u, -DV - 3.9, -0.3), q(u, -DV - 3.9, 2.68), 0.05, '#e8e7e2', { m: B.mobil ? 3 : 6, G: B.mobil ? B.A : B.M }); nokta(B, W(u, -DV - 3.9), 0.07); }
}

function avlu(B) {
  const ince = !B.mobil, T = { ust: '#b7aac4' };
  const D = (P, pembe) => { for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.94, 0.22, pembe && i % 4 === 3 ? PEMBE : LEYLAK, T); };
  D(KUZEY, true); D(DOGU); D(GUNEY); D(BATI);
  for (const s of [-3.25, 3.25]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.5, g + 2.15, LEYLAK, { U: G.U }); B.kutu(...p, 0.29, 0.29, g + 2.15, g + 2.27, '#8f8574', { U: G.U, alt: true }); nokta(B, p, 0.24); }
  kanat(B, G(-3.2, -0.35), G(-5.8, -0.6), { h: 1.8 }); kanat(B, G(3.2, -0.35), G(5.8, -0.6), { h: 1.8 }); rampa(B, G, [-2.5, 2.5, -2.8, -5.5, -10]);
  // kilit taşlı avlu (batı ucu, anaokulunun yeri, taşsız kalır)
  const ya = (...P) => B.yama(P, 0.03, '#a09a8c', { adim: ince ? 7 : 16 });
  ya([-2402, 160.8], [-2380.8, 153.2], [-2380.8, 214], [-2402, 214]); ya([-2381, 153.2], [-2355.4, 151.7], [-2355.4, 205], [-2381, 205]); ya([-2448, 178.9], [-2401.8, 160.7], [-2401.8, 214], [-2448, 214]);
  if (!ince) return;
  const cz = (P, r) => B.yama(P, 0.055, r, { adim: 3 }), O2 = [-2373.5, 162.6], n = 28, p = (i, R) => [O2[0] + R * Math.cos((i / n) * 2 * Math.PI), O2[1] + R * Math.sin((i / n) * 2 * Math.PI)];
  for (let i = 0; i < n; i++) cz([p(i, 3.11), p(i + 1, 3.11), p(i + 1, 2.99), p(i, 2.99)], '#dcd9d0');
  const kare = ([x, z]) => { for (const [x0, z0, x1, z1] of [[-0.4, -0.4, 0.4, -0.28], [-0.4, 0.28, 0.4, 0.4], [-0.4, -0.28, -0.28, 0.28], [0.28, -0.28, 0.4, 0.28]]) cz([[x + x0, z + z0], [x + x1, z + z0], [x + x1, z + z1], [x + x0, z + z1]], '#c9a53a'); };
  kare(O2); for (let i = 0; i < 6; i++) kare(p(i * (n / 6), 3.05));
  for (let x = -2386.7; x < -2382.5; x += 1.02) cz([[x, 161], [x + 0.07, 161], [x + 0.07, 162], [x, 162]], '#dcd9d0'); for (const z of [161, 161.93]) cz([[-2386.7, z], [-2382.6, z], [-2382.6, z + 0.07], [-2386.7, z + 0.07]], '#dcd9d0');
  for (let i = 0; i < 8; i++) { const a = [-2402.2 - 0.2625 * i, 168 - 0.4625 * i]; B.kutu(a[0] - 0.13, a[1] - 0.23, 0.26, 0.09, B.Y(...a) - 0.2, B.Y(...a) + 0.16, i & 1 ? '#d9d8d2' : KIRMIZI, { U: [-0.494, -0.87] }); }
  B.engel.push([-2402.2, 168, -2404.3, 164.3, 0.12]);
}

export const cecenKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_cecen', [['okul', O, yapi], ['avlu', [-2385, 175], avlu]], zemin, mobil); return levhaKur(R, 'merkez_cecen', O, zemin, LEV, { mobil, boy: 512 }); };
export const CECEN_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -14), W(-25, 14), W(-22.66, 9), W(-22.66, 3.3)], [W(-22.66, 9), W(-10, 9), W(7, 6), W(8.5, 1.8), W(13, 1.8), W(17.3, 0.2)], [W(-10, 9), W(-1.45, 8), W(-1.45, -17), W(-10, -18), W(-36, -17), W(-36, 8), W(-28, 9)], [W(7, 6), W(8, 8), W(24, 6), W(36, 3), W(36, -27), W(15, -27)]] };
