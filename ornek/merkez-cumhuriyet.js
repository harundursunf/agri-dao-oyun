// Cumhuriyet Anadolu Lisesi (Ağrı Merkez, Cumhuriyet Mahallesi): yan yana iki uzun blok, üçlü pencereler, kahverengi düşey şeritler, sundurmalı yan giriş, iki koyu ayaklı bahçe kapısı, yanındaki örtülü salon (kodla çizim).
//   CUMHURIYET_YER | cumhuriyetVeri(sehir): dunyaKur'dan önce | cumhuriyetBos(x, z) | cumhuriyetKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön yüz, pencere ve şerit düzeni, giriş, sarı tabela, bahçe duvarı ve kapısı okulun fotoğraflarından (iletisim/kurumlar/foto-merkez 03, 35, 36; agricumhuriyetanadolu.meb.k12.tr; renkler yeni boyadan: 35, 36); yer, taban, dam, salon uydudan (±1,5 m).
//   Yerin kanıtı: sokaktan çekilen fotoğrafta öndeki kısa blok, geride kalan alçak uzun blok, kapının yeri, arkadaki mavi apartmanlar, çift minare ve sağdaki beyaz örtülü salon uyduyla bire bir tutuyor.
// TAHMİN: arka (kuzey) yüzler ve doğu kalkanı, bodrum katın yeni rengi, salonun uçları ve görevi, kuzey ile batıdaki telin biçimi.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [555, 128], ACI = -5.5, W = cerceve(O, ACI), G = cerceve([552.9, 157.3], ACI), D = cerceve([613.1, 122.3], -5.2), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (avluya); G: bahçe kapısı, +v sokağa; D: örtülü salon
const KREM = '#e6d7ca', KIREMIT = '#a27b6f', TAS = '#bcb7ae', DAM = '#b5605f', SACAK = '#4d3e3b', SOVE = '#e6dfd6', DEMIR = '#e3e1dc';
const BATI = [-17.8, -10.8, 3.6, 5.2], DOGU = [3.6, -15.3, 40, 0.7], KH = 3.25, KB = 1.35, KD = 0.2, TERAS = [-5.9, 5.2, -0.5, 8.6], SALON = [-12.7, -23.25, 12.7, 23.25]; // KB, KD: batı bloğun zemin katı ile doğu bloğun bodrum katının avludan yüksekliği
const TABAN = { bati: dunya(W, BATI), dogu: dunya(W, DOGU), teras: dunya(W, [TERAS[0], TERAS[1], TERAS[2] + 2.6, TERAS[3]]), salon: dunya(D, SALON) };
const KAMPUS = [[519, 160.4], [547, 157.8], [556.6, 156.9], [583, 152.9], [597.5, 151.4], [630.5, 147.6], [626, 95.5], [594.5, 100.2], [556, 106.8], [552, 110], [535, 113.6], [519, 121]];
const AVLU = [[521, 158.6], [582.4, 151.2], [582.4, 143.4], [599.4, 142], [597.6, 124], [559, 127.8], [559.6, 132.6], [536.5, 135], [534.6, 117], [521, 122.4]];
const YOL = [[554.03, 160.23], G(0, 0), G(0, -3.4)], RAMPA = [-2.3, 2.3, -3.2, -5.7, -10.4];
const AGAC = [[564.5, 151.6, 2, 5], [573, 150.5, 2, 5.6], [580.5, 149.4, 2, 4.8], [523, 151, 2, 4.4], [523.5, 141, 2, 5]];
export const CUMHURIYET_YER = [{ x: 572, z: 128, r: 62 }];
export const cumhuriyetBos = (x, z) => x > 518 && x < 631 && z > 95 && z < 161 && icinde(x, z, KAMPUS);
export function cumhuriyetVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezCumhuriyet) return 0; const n = yerAc(sehir, 'cumhuriyet', TABAN); duvarAyikla(sehir, cumhuriyetBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.4, 'servis', { kose: 0 }); sehir.merkezCumhuriyet = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
// mahyası u boyunca uzanan beşik sac dam; kalkan duvarları duvarın kendi düzleminde
function besikDam(B, [a, b, c, d], y, yuk, { sacak = 0.5, uc = 0.3 } = {}) {
  const m = (b + d) / 2, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, e = (yuk * sacak) / (m - b), A = a - uc, C = c + uc;
  for (const v of [b - sacak, d + sacak]) { cokgen(B, [q(A, v, y - e), q(C, v, y - e), q(C, m, y + yuk), q(A, m, y + yuk)], DAM, UST, TIP.SAC); cokgen(B, [q(A, v, y - e - 0.08), q(C, v, y - e - 0.08), q(C, v < m ? b : d, y - 0.08), q(A, v < m ? b : d, y - 0.08)], '#8b7f77', ALT, TIP.PVC); }
  parca(B, yuz(W(A, d + sacak), W(C, d + sacak)), 0, C - A, y - e - 0.2, y - e + 0.03, SACAK, 0, TIP.METAL); parca(B, yuz(W(C, b - sacak), W(A, b - sacak)), 0, C - A, y - e - 0.2, y - e + 0.03, SACAK, 0, TIP.METAL);
  for (const [u, x, s] of [[a, A, -1], [c, C, 1]]) { const n = [W.U[0] * s, 0, W.U[1] * s]; cokgen(B, [q(u, b, y - 0.1), q(u, d, y - 0.1), q(u, m, y + yuk)], KREM, n); for (const v of [b - sacak, d + sacak]) for (const N of [n, n.map((k) => -k)]) cokgen(B, [q(x, v, y - e - 0.2), q(x, v, y - e + 0.03), q(x, m, y + yuk + 0.03), q(x, m, y + yuk - 0.2)], SACAK, N, TIP.METAL); }
}
function yapi(B) {
  const z0 = B.Y(...W(-7, 8)) + 0.03, y = (h) => z0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, pen = { kat: 4, kh: KH, w: 0.7, h: 1.25, alt: 1, stil: 1, sove: SOVE, cerceve: '#ecebe7' }, HB = 4 * KH, bT = KB + HB, dT = KD + HB;
  const sub = (F, kot) => { const g = Math.max(...[0, 0.5, 1].map((t) => { const p = F.P(F.L * t, 0); return B.Y(p[0], p[2]); })); /* gölgelendiricinin gri taşı görünmesin: üstü sıva */ const t = Math.max(y(0.95), g + 0.45); parca(B, F, 0, F.L, z0 - 3.2, t, TAS, 0.05, TIP.TAS); if (y(kot + 0.56) > t) parca(B, F, 0, F.L, t - 0.02, y(kot + 0.56), KREM, 0.02); };
  const dus = (F, a, b, alt, ust) => parca(B, F, a, b, alt, ust, KIREMIT, 0.025), kucuk = (F, s, h) => tekPencere(B, F, s, h, 0.62, 0.58, { stil: 1, sove: SOVE, cerceve: '#ecebe7' });
  // batı blok: dört kat, önde dört üçlü pencere, girişin üstünde küçük çiftler
  { const L = duvarlar(B, dunya(W, BATI), y(KB), HB, KREM, { borusuz: true }), [F, E, K, S] = L, P = 0.95, k1 = y(KB + KH + 0.95); L.forEach((N) => sub(N, KB));
    izgara(B, F, { ...pen, n: 16, P, pay: 1.05, atla: (s) => Math.round((s - 1.05) / P - 0.5) % 4 === 3 }); for (let k = 0; k < 4; k++) for (const s of [17.85, 18.8]) kucuk(F, s, y(KB + k * KH + 1.65));
    for (const [a, b] of [[0, 1.05], [3.86, 5.09], [11.46, 12.69], [20.35, 21.4]]) dus(F, a, b, k1, y(bT)); dus(F, 7.66, 8.89, y(KB + KH + 1), y(KB + KH + 2.25));
    izgara(B, K, { ...pen, n: 20, P, pay: 1.2, atla: (s, k) => !k || Math.round((s - 1.2) / P - 0.5) % 4 === 3 });
    dus(E, 0, E.L, y(0.9), y(bT)); dus(S, S.L / 2 - 0.9, S.L / 2 + 0.9, y(0.9), y(bT)); for (let k = 1; k < 4; k++) kucuk(S, S.L / 2 + 0.35, y(KB + k * KH + 0.2)); besikDam(B, BATI, y(bT), 2.6); B.kutu(...W(-10.4, -4.4), 0.45, 0.45, y(bT + 0.8), y(bT + 3.6), '#8d8781', { U: W.U, ustRenk: '#5d5855' });
    // giriş: yüksek teras, demir korkuluk, beyaz üçgen alınlıklı sac sundurma; merdiven doğu yanda
    const u0 = BATI[0], [a, b, c, d] = TERAS, ust = y(KB) - 0.03, yer = B.Y(...W(c + 2, 7)); camKapi(B, F, 12.4, 15.9, y(KB), y(KB + 2.55), { cerceve: '#4a4542', kanat: 0.88 }); cokgen(B, [q(a, b, ust), q(c, b, ust), q(c, d, ust), q(a, d, ust)], '#a8a39a', UST, TIP.MERMER); yuruAlan(B, W, [a, b - 0.02, c + 0.02, d], ust);
    for (const N of [yuz(W(a, d), W(c, d)), yuz(W(a, b), W(a, d))]) parca(B, N, 0, N.L, z0 - 1.6, ust, TAS, 0, TIP.TAS); const X = cerceve(W(c, d - 0.25), ACI - 90), m = merdiven(B, X, { u0: 0, u1: d - b - 0.25, v0: 0, ust, alt: yer, bas: 0.3, renk: ['#a5a19a', '#9b978f'], alin: '#7f7b74' });
    prizma(B, X, [[0, yer - 0.6], [m.uc + 0.25, yer - 0.6], [m.uc + 0.25, yer + 0.3], [0, ust + 0.25]], -0.25, 0, TAS, { tip: TIP.TAS, ust: '#a9a59d' }); B.engel.push([...W(c, d - 0.12), ...W(c + m.uc + 0.2, d - 0.12), 0.14]);
    korkuluk(B, [q(a + 0.08, b + 0.1, ust), q(a + 0.08, d - 0.1, ust), q(c, d - 0.1, ust)], { renk: DEMIR, adim: B.mobil ? 1.4 : 0.55, bar: [0.12, 0.98], h: 1 });
    const T = ust + 3, A = a - 0.35, C = c + 0.35, V = d + 0.45, o = (a + c) / 2; for (const u of [a + 0.15, c - 0.15]) for (const v of [b + 0.3, d - 0.2]) B.boru(q(u, v, ust), q(u, v, T + 0.02), 0.055, DEMIR, { m: 6 });
    for (const [u, s] of [[A, -1], [C, 1]]) { cokgen(B, [q(u, b, T), q(u, V, T), q(o, V - 0.5, T + 1.15), q(o, b, T + 1.15)], '#dcd8d2', UST, TIP.SAC); parca(B, s > 0 ? yuz(W(u, V), W(u, b)) : yuz(W(u, b), W(u, V)), 0, V - b, T - 0.12, T + 0.02, '#cfcac3', 0, TIP.METAL); }
    cokgen(B, [q(A, V, T), q(C, V, T), q(o, V - 0.5, T + 1.15)], '#e2ded7', [W.V[0], 0, W.V[1]], TIP.METAL); parca(B, yuz(W(A, V), W(C, V)), 0, C - A, T - 0.12, T + 0.02, '#cfcac3', 0.01, TIP.METAL); cokgen(B, [q(A, b, T - 0.1), q(C, b, T - 0.1), q(C, V, T - 0.1), q(A, V, T - 0.1)], '#c4bfb7', ALT, TIP.PVC);
    B.lamba.push(q(o, 6.6, T - 0.25)); ON = { F, y0: y(KB), u0 }; }
  // doğu blok: bodrum ve üç kat, önde sekiz üçlü pencere
  { const L = duvarlar(B, dunya(W, DOGU), y(KD), HB, KREM, { borusuz: true }), [F, E, K] = L, P = 1.09, pay = 1.3; L.forEach((N) => sub(N, KD)); const bos = (s) => Math.round((s - pay) / P - 0.5) % 4 === 3, k1 = y(KD + KH + 0.95), x = (i) => pay + (i * 4 + 3.5) * P;
    izgara(B, F, { ...pen, n: 31, P, pay, atla: bos }); izgara(B, K, { ...pen, n: 31, P, pay, atla: (s, k) => !k || bos(s) }); for (const N of [F, K]) for (const [a, b] of [[0, 1.3], [x(1) - 0.7, x(1) + 0.7], [x(3) - 0.7, x(3) + 0.7], [x(5) - 0.7, x(5) + 0.7], [F.L - 1.3, F.L]]) dus(N, a, b, k1, y(dT)); for (const i of [0, 2, 4, 6]) dus(F, x(i) - 0.7, x(i) + 0.7, y(KD + KH + 1), y(KD + KH + 2.25));
    dus(E, E.L / 2 - 0.9, E.L / 2 + 0.9, y(1.2), y(dT)); for (let k = 1; k < 4; k++) kucuk(E, E.L / 2, y(KD + k * KH + 0.2)); besikDam(B, DOGU, y(dT), 2.6); for (const u of [11.5, 30]) B.kutu(...W(u, -8.6), 0.45, 0.45, y(dT + 1), y(dT + 3.5), '#8d8781', { U: W.U, ustRenk: '#5d5855' }) }
}
// örtülü salon: kuzey-güney uzanan bej branda tonoz
function salon(B) {
  const [a, b, c, d] = SALON, z = Math.min(...dunya(D, SALON).map((p) => B.Y(...p))) + 0.02, m = (a + c) / 2, R = (c - a) / 2, n = B.mobil ? 6 : 14, H = 8.4, k = B.mobil ? 1 : 8, q = (i, v) => { const t = (Math.PI * i) / n, w = D(m + R * Math.cos(t), v); return [w[0], z + H * Math.sin(t) ** 0.8, w[1]]; }, nn = (i) => { const t = (Math.PI * i) / n, e = [R * Math.sin(t) * 0 + H * Math.cos(t), R * Math.sin(t)], l = Math.hypot(...e) || 1; return [(D.U[0] * e[0]) / l, e[1] / l, (D.U[1] * e[0]) / l]; };
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const v0 = b + ((d - b) * j) / k, v1 = b + ((d - b) * (j + 1)) / k; B.A.cok([q(i, v0), q(i, v1), q(i + 1, v1), q(i + 1, v0)], j % 2 ? '#e2d8c2' : '#e9e0cc', nn(i + 0.5), { nk: [nn(i), nn(i), nn(i + 1), nn(i + 1)] }); }
  for (const [v, s] of [[b, -1], [d, 1]]) { for (let i = 0; i < n; i++) { const p = q(i, v), r = q(i + 1, v); B.A.cok([[p[0], z - 1.5, p[2]], [r[0], z - 1.5, r[2]], r, p], '#d8ceb9', [D.V[0] * s, 0, D.V[1] * s]); } }
  { const F = yuz(D(a, d), D(c, d)); camKapi(B, F, F.L / 2 - 1.3, F.L / 2 + 1.3, B.Y(...D(0, d)) + 0.05, B.Y(...D(0, d)) + 2.6, { cerceve: '#7d8588' }); } for (const F of yuzler(dunya(D, SALON))) B.engel.push([...F.a, ...F.b, 0.15]);
}
function avlu(B) {
  const T = { h: 2.45, dh: 1.75, kal: 0.3, duvar: '#d5d1c8', ust: '#e4e1da', demir: '#c3a9a4', adim: 2.6 }, N = { h: 1.7, dh: 0.45, duvar: '#b3ada1', ust: '#c1bbaf', demir: '#6b716e', adim: 3.4, ince: false }; tel(B, [[519, 160.4], G(-3.7, 0)], T); tel(B, [G(3.7, 0), [583, 152.9], [597.5, 151.4]], T); tel(B, [[519, 160.4], [519, 121], [535, 113.6], [552, 110], [556, 106.8], [594.5, 100.2]], N);
  // bahçe kapısı: iki koyu ayak, üstünde yazılı kiriş
  const y0 = B.Y(...G(0, 0)), ay = '#3c4146'; for (const s of [-1, 1]) { const p = G(s * 3.25, 0); B.kutu(...p, 0.5, 0.5, y0 - 0.6, y0 + 4.9, ay, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.55]); } const g = dunya(G, [-4.05, -0.6, 4.05, 0.6]); yuzler(g).forEach((F) => parca(B, F, 0, F.L, y0 + 4.85, y0 + 5.65, '#8b8e90', 0, TIP.METAL)); for (const [h, n] of [[5.65, UST], [4.85, ALT]]) cokgen(B, g.map((p) => [p[0], y0 + h, p[1]]), '#a9abab', n, TIP.METAL);
  kanat(B, G(-2.7, -0.4), G(-2.6, -2.9), { demir: '#2f3336' }); kanat(B, G(2.7, -0.4), G(2.6, -2.9), { demir: '#2f3336' }); rampa(B, G, RAMPA); ON.kapi = { F: yuz(G(-4.05, 0.6), G(4.05, 0.6)), y: y0 };
  bayrak(B, W(-1.2, 11.4), 10, 1.2, 0.4); B.engel.push([...W(-1.2, 11.4), ...W(-1.19, 11.4), 0.72]);
  { const p = W(6.8, 16), y = B.Y(...p), r = W(5.6, 16); B.boru([p[0], y - 0.3, p[1]], [p[0], y + 2.9, p[1]], 0.08, '#7d8386', { m: 6 }); B.boru([p[0], y + 2.8, p[1]], [r[0], y + 3.2, r[1]], 0.06, '#7d8386', { m: 5 }); B.kutu(...r, 0.03, 0.9, y + 2.8, y + 3.85, '#e4e6e8', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); } // pota
}
const levhalar = ({ F, y0, kapi }) => [
  { F, s: [6.05, 11.7], y: [y0 + 2 * KH + 0.02, y0 + 2 * KH + 0.96], o: 0.12, px: [1024, 170], ciz: (g, w, h) => { dolgu(g, '#d9d6cc', 0, 0, w, h); dolgu(g, '#e6da4c', 6, 6, w - 12, h - 12); g.fillStyle = '#f3f0e4'; g.beginPath(); g.arc(94, h / 2, 62, 0, 7); g.fill(); yazi(g, 'AĞRI-MERKEZ', 176, 42, 40, '#24262b', { hiza: 'left' }); yazi(g, 'CUMHURİYET ANADOLU LİSESİ', 172, 108, 84, '#1d1f24', { en: w - 196, hiza: 'left' }); } },
  { F: kapi.F, s: [0.1, 8], y: [kapi.y + 4.9, kapi.y + 5.6], o: 0.03, px: [1024, 92], ciz: (g, w, h) => { dolgu(g, '#94979a', 0, 0, w, h); for (const [x, r] of [[48, '#e9ebe9'], [w - 48, '#d8cf52']]) { g.fillStyle = r; g.beginPath(); g.arc(x, h / 2, 34, 0, 7); g.fill(); } yazi(g, 'CUMHURİYET ANADOLU LİSESİ', w / 2 + 2, h / 2 + 5, 66, '#4a4a42', { en: w - 220, ara: 3 }); yazi(g, 'CUMHURİYET ANADOLU LİSESİ', w / 2, h / 2 + 3, 66, '#c9c3a0', { en: w - 220, ara: 3 }); } },
];
export const cumhuriyetKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_cumhuriyet', [['yapi', W(11, 0), yapi], ['avlu', W(20, 10), (B) => { salon(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_cumhuriyet', O, zemin, levhalar(ON), { mobil, boy: 512 }); };
export const CUMHURIYET_OLCU = { TABAN, YURU: [[G(0, 5), G(0, -12), W(6, 16), W(4, 7), W(-1.5, 7), W(-3.6, 6)], [G(0, -12), W(20, 9), W(36, 9)]] };
