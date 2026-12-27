// Ağrı İbrahim Çeçen Üniversitesi kampüsünden üç yapı (kodla çizim): Merkezî Yemekhane, lacivert-beyaz büyük spor salonu, taş alınlıklı alçak yapı; önlerindeki parke, otopark ve bahçe yolları.
//   UNIYEMEK_YER | uniyemekVeri(sehir): dunyaKur'dan önce, merkez-bati.js'ten sonra (oradaki eski kutuları kaldırır) | uniyemekBos(x, z) | uniyemekKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: kampüsün havadan videoları (kareler iletisim/kurumlar/foto-merkez/uni/video: vn-095, vn-080, vn-105, sc-007…sc-035, ucak-16…24) ve uydu (Bing 19). Beş karenin kamerası birlikte çözüldü (sapma 1–2 piksel);
//   kemerlerin yeri, duvar ve çatı kotları, pencereler o kameralarla ölçüldü (±0,3 m), tabanlar uyduyla denetlendi (±1 m).
// TAHMİN: yemekhanenin arka yüzü ve kulesinin arkası; spor salonunun arka ve kuzey yüzündeki kapılar; alçak yapının arka ve güney cephesi, terasın basamağı. Alçak yapının ve salonun adı bilinmiyor: tabelasız.
//   Yemekhane kapısının üstündeki iki satır kırmızı yazı karelerde okunmuyor: yazılmadı. Üniversite amblemi çizilmedi, yerinde boş açık daire var.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, camKapi, parca, cokgen, serit, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { cepheKayit } from './bina-cephe.js';
import { yuruAlan, merdiven, korkuluk, kemer, kemerDolu, kemerSerit, kemerIc, boyda, terslik, ladin, merkezMi, yuvarla } from './okul-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
// yerel çerçeveler: +v caddeye (batı-kuzeybatı), +u güney-güneybatıya
const W = cerceve([-4834.85, -240.33], 116.2), S = cerceve([-4756.57, -391.71], 115.3), T = cerceve([-4854.2, -200], 115.2);
const dizi = (C, L) => L.map((q) => C(...q)), nok = (C, y0) => (u, v, h) => { const w = C(u, v); return [w[0], y0 + h, w[1]]; };

// ===== tabanlar =====
const A = 30.15, BL = 14.5, AR = -6.76, PO = 5.34, ON = -5, DR = -53, KULE = [-14.7, -32, 14.7, -21]; // yemekhane: yarı en, ön blokların iç kenarı, geri çekik ara, portalın yarı eni ve önü, arka yüz, kule
const YEMEK = [[-A, 0], [-BL, 0], [-BL, AR], [-PO, AR], [-PO, ON], [PO, ON], [PO, AR], [BL, AR], [BL, 0], [A, 0], [A, DR], [-A, DR]];
const SU = 37.9, SE = 49.9, SG = 64.1; // spor salonu: ana gövdenin, birinci ekin, ikinci ekin güney kenarı
const TD = 50.3, TG = [67.1, 80.9]; // alçak yapı: kuzey ve güney bölümün sınırı, taş alınlığın iki kenarı
const TABAN = {
  yemek: dizi(W, YEMEK), spor: dunya(S, [0, -84, SU, 0]), sporek: dunya(S, [SU, -60.4, SE, -15]), sporarka: dunya(S, [SU, -84, SG, -60.4]), sporiki: dunya(S, [SE, -60.4, SG, -41]), sporuc: dunya(S, [SE, -41, 56.5, -32.3]), sportek: dunya(S, [4.6, -88.4, 19, -84]),
  tas: dunya(T, [-0.5, -40, TD, -1]), taskanat: dunya(T, [12, -51.2, 51, -40]), tasguney: dunya(T, [TD, -41, TG[1], -2]), tasalin: dunya(T, [TG[0], -2, TG[1], 5]),
};
// ===== kaplamalar: [çerçeve, köşeler, renk] =====
const PARKE = '#9c9184', ASFALT = '#a79f90', YOLRENK = '#b3a898', CIM = '#747b4b';
const KAP = [
  [W, [[-32, 0], [32.7, 0], [32.7, 15.7], [-32, 15.7]], PARKE], [W, [[-19.4, 15.7], [32.7, 15.7], [32.7, 20], [-19.4, 20]], ASFALT], // yemekhanenin önü; otoparkın gerisini merkez-bati.js çizer
  [W, [[-19, 36], [-9, 36], [-9, 48.6], [-19, 48.6]], ASFALT], // otoparkın caddeye çıkışı
  [W, [[-34, 15.7], [-19.4, 15.7], [-19, 44], [-24, 44]], CIM], [W, [[-14.6, -6.7], [14.6, -6.7], [14.6, 0.1], [-14.6, 0.1]], PARKE], // otoparkın kuzeyindeki çimlik; girişin iki yanı
  [T, [[-7.7, 16.5], [-7.7, -62], [-3.4, -62], [-3.4, 16.5]], YOLRENK], [T, [[-3.4, 15.2], [41, 15.2], [41, 20], [-3.4, 20]], ASFALT], // iki yapının arasındaki yol
  [T, [[52.6, 19.4], [63.2, 19.4], [63.2, 49], [52.6, 49]], PARKE], // alçak yapının giriş yolu
  [S, [[-22, 28], [75, 28], [75, 44.2], [-22, 44.2]], ASFALT], [S, [[8, 44.2], [20.5, 44.2], [20.5, 53.2], [8, 53.2]], ASFALT], [S, [[10, 0.05], [21.4, 0.05], [21.4, 28], [10, 28]], PARKE], // salonun otoparkı, caddeye çıkışı, giriş yolu
  [S, [[97, -81], [109.8, -82], [109.6, -36], [97, -38]], ASFALT], [S, [[66.9, -38], [97, -38], [97, -32], [66.9, -32]], PARKE], // yan yoldaki küçük otopark ve oradan salonun yan kapısına giden yol
].map(([C, L, r]) => [dizi(C, L), r]);
const YOLLAR = [[[-4739.7, -554.7], [-4854, -315.5], [-4892.9, -234.3], [-4959.7, -94.4]], [[-4854, -315.5], [-4848.4, -312.8], [-4649.7, -216.5]]]; // kampüs caddesinin bu yakadaki kolu ve yan yol (haritadaki çizgiler): kaplama yola yaklaşınca yolun kotuna çıkar
const yolaUzak = (x, z) => { let e = 1e9; for (const P of YOLLAR) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); e = Math.min(e, Math.hypot(x - a - dx * t, z - b - dz * t)); } return e; };
const yum = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, kalk = (x, z) => 0.16 + 0.22 * (1 - yum(2.6, 11, yolaUzak(x, z)));
const BAHCE = [dizi(W, [[-40, -58], [39, -58], [39, 16], [-40, 16]]), dizi(T, [[-3, -62], [98, -62], [98, 44], [41, 44], [41, 15], [-3, 15]]), dizi(S, [[-24, -92], [96, -92], [108, -30], [108, 46], [-24, 46]])];
const genis = (P, k) => { const m = P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]); return P.map(([x, z]) => { const l = Math.hypot(x - m[0], z - m[1]); return [x + ((x - m[0]) * k) / l, z + ((z - m[1]) * k) / l]; }); };
const BOSLAR = [...Object.values(TABAN).map((p) => genis(p, 3)), ...KAP.map(([p]) => p), dunya(T, [-1, -1, 39.5, 5]), dunya(T, [TG[1], -41, 90, 5.5]), dunya(T, [51, -2, 61, 20]), dunya(T, [2, -59, 14, -40]), dunya(S, [55, -42, 69, -20]), dunya(S, [-10, -76, 0, -56]), dunya(S, [0, 0, 37, 11])];
export const UNIYEMEK_YER = [{ x: -4810, z: -212, r: 48 }, { x: -4735, z: -330, r: 62 }, { x: -4850, z: -150, r: 58 }];
export const uniyemekBos = (x, z) => x > -4960 && x < -4640 && z > -450 && z < -60 && BOSLAR.some((p) => icinde(x, z, p));

// fidanlar: uydudaki dağılıma göre [çerçeve, u, v, tür, boy]
const FIDAN = [...[[34.8, 3, 2, 2.6], [34.8, 7.5, 2, 2.4], [34.8, 12, 2, 2.7], [-31.2, 16.3, 2, 2.8], [-16, 12, 2, 2.6], [-9.5, 13.2, 2, 2.4], [-3.4, 13.4, 2, 3], [4.8, 13, 2, 2.6], [11, 13.4, 2, 2.4], [18, 13, 2, 2.8], [25, 13.4, 2, 2.6], [-36, 4, 2, 3], [-26, 30, 2, 2.6], [-37, -12, 2, 2.8], [-37, -26, 2, 3], [-37, -38, 2, 2.6]].map((q) => [W, ...q]),
  ...[[4, 11, 2, 2.4], [12, 9, 2, 2.6], [21, 12, 2, 2.4], [29, 9, 2, 2.6], [37, 11, 2, 2.8], [47, 24, 2, 3.4], [47, 32, 2, 3.2], [47, 40, 2, 3.4], [68, 13, 2, 3], [74, 24, 1, 3.4], [80, 14, 2, 3], [88, 22, 2, 2.8], [93, 10, 2, 3], [94, -8, 2, 2.6], [94, -26, 2, 2.8], [72, 35, 2, 3], [84, 36, 2, 2.8]].map((q) => [T, ...q]),
  ...[[-6, 18, 2, 2.6], [4, 16, 2, 2.8], [28, 18, 2, 2.4], [36, 22, 2, 2.8], [45, 6, 2, 2.4], [50, 20, 2, 2.6], [58, 10, 2, 2.8], [62, -4, 2, 2.6], [70, 20, 2, 3], [72, -10, 2, 2.4], [80, 6, 2, 2.6], [84, -22, 2, 2.8], [90, 18, 2, 2.6], [74, -46, 2, 2.8], [82, -58, 2, 2.6], [76, -72, 2, 2.8], [92, 34, 1, 3.4], [100, 10, 2, 3]].map((q) => [S, ...q])];
export function uniyemekVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezUniyemek) return 0; const n = yerAc(sehir, 'uniyemek', TABAN, { temiz: [dunya(T, [52.5, 0.5, 60, 19]), dunya(S, [57, -40, 63.5, -33])] }); // giriş saçaklarının altı boş duvarAyikla(sehir, uniyemekBos);
  (sehir.sehirZemin ??= []).push(...BAHCE.map((p) => ({ p: yuvarla(p), t: 'bahce' })), ...KAP.map(([p, r]) => ({ p: yuvarla(p), t: r === CIM ? 'bahce' : 'otopark' }))); (sehir.agacOlculu ??= []).push(...BAHCE.map(yuvarla));
  (sehir.mahalleAgac ??= []).push(...FIDAN.map(([C, u, v, t, b]) => [...yuvarla([C(u, v)]), t, b])); (sehir.otoparkArac ??= []).push(...[[28, 31], [31, 31], [34.2, 31], [43.4, 31], [52.6, 31], [55.8, 31], [30, 41.2], [46, 41.2], [49.2, 41.2]].map(([u, v]) => [...yuvarla([S(u, v)]), 1.15]));
  sehir.merkezUniyemek = true; return n;
}

// ===== ortak parçalar =====
const eksi = (B, F) => Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => { const p = F.P(F.L * t, 0); return B.Y(p[0], p[2]); }));
// tek duvar yüzü: örgü, engel, koyu dip şeridi
function duvar(B, F, y0, h, renk, { tip = TIP.PVC, dip = 0.4, dipRenk = '#4b4d50', engel = true } = {}) { duvarKaydet(B, F, y0, y0 + h, renk, { tip }); if (engel) B.engel.push([...F.a, ...F.b, 0.15]); if (dip) parca(B, F, 0, F.L, eksi(B, F) - 0.7, y0 + dip, dipRenk, 0.04); return F; }
// pencere tablosunda az satır: bütün düz camlar üç satırdan birine gerilir. [göz eni, boy, doğrama]
const KOYU = [1.2, 1.6, '#30353b'], ACIK = [1.2, 1.6, '#e0e0e0'];
function cam(B, F, s0, s1, y0, y1, [P, H, cerceve], goz, o = 0.06) {
  const n = Math.max(1, Math.round((s1 - s0) / goz)), K = cepheKayit({ P, W: P - 0.03, H: H - 0.05, alt: 0, katY: H + 1, zY: 0.5, bAr: 1, cerceve, stil: 1 });
  B.C.cok([[s0, y0], [s1, y0], [s1, y1], [s0, y1]].map(([s, y]) => F.P(s, y, o)), cerceve, F.n, { kod: (i) => [K, i === 1 || i === 2 ? n * P : 0, TIP.SIVA, n, 0.5 + (i > 1 ? H : 0)] });
}
// kemerli cam: N köşeleri [s, y]; [W, H, doğrama] tablodaki satır, kod gerçek boya gerilir
function kemerCam(B, F, N, s, y0, w, h, [G, H, cerceve], o) { const K = cepheKayit({ P: G + 0.5, W: G, H, alt: 1, katY: H + 1.6, zY: 0.5, bAr: 1, cerceve, stil: 2 }); /* üslup 2: doğrama kemeri izler */ B.C.cok(N.map(([a, b]) => F.P(a, b, o)), cerceve, F.n, { kod: (i) => [K, (G + 0.5) / 2 + ((N[i][0] - s) * G) / w, TIP.SIVA, 1, 1.5 + ((N[i][1] - y0) * H) / h] }); }
// kabarık söveli kemerli pencere: s orta, y0..y1 sövenin altı ve tepesi, en dıştan dışa, k söve eni
function kemerli(B, F, s, y0, y1, en, k, { sove, tablo, kayit = 0, orta = false }) {
  const w = en / 2 - k, r = (a) => kemer(s - w - a, s + w + a, y0 + (a ? 0 : k * 0.8), y1 - k - w, w + a, { n: B.mobil ? 3 : kayit ? 7 : 5 }), dikey = (n, kal, o) => { for (let i = 1; i <= n; i++) { const a = -w + (2 * w * i) / (n + 1); parca(B, F, s + a - kal, s + a + kal, y0 + k * 0.8, y1 - k - w + Math.sqrt(w * w - a * a) - 0.05, tablo[2], o, TIP.METAL); } };
  if (B.mobil) { kemerDolu(B, F, r(k), sove, 0.03); kemerCam(B, F, r(0), s, y0 + k * 0.8, w * 2, y1 - y0 - k * 1.8, tablo, 0.06); if (kayit) dikey(3, 0.06, 0.08); return; }
  const N = r(0); kemerCam(B, F, N, s, y0 + k * 0.8, w * 2, y1 - y0 - k * 1.8, tablo, 0.03); kemerSerit(B, F, N, k, sove, 0.1, { alt: true }); parca(B, F, s - en / 2, s + en / 2, y0, y0 + k * 0.8, sove, 0.13);
  dikey(kayit, 0.035, 0.06); if (orta) { dikey(1, 0.035, 0.05); parca(B, F, s - w, s + w, y1 - k - w - 0.04, y1 - k - w + 0.04, tablo[2], 0.052, TIP.PVC); }
}
// dört yana eğimli dam (oluksuz, ince alınlı); eg eğim
function dam(B, C, [a, b, c, d], y, sac, eg, renk, alin, tavan) {
  const u0 = a - sac, v0 = b - sac, u1 = c + sac, v1 = d + sac, yatay = u1 - u0 >= v1 - v0, g = Math.min(u1 - u0, v1 - v0) / 2, q = (u, v, h = 0) => { const w = C(u, v); return [w[0], y + h, w[1]]; }, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, t = g * eg, T0 = yatay ? q(u0 + g, vm, t) : q(um, v0 + g, t), T1 = yatay ? q(u1 - g, vm, t) : q(um, v1 - g, t);
  const K = [q(u0, v1), q(u1, v1), q(u1, v0), q(u0, v0)], Y = yatay ? [[K[0], K[1], T1, T0], [K[1], K[2], T1], [K[2], K[3], T0, T1], [K[3], K[0], T0]] : [[K[0], K[1], T1], [K[1], K[2], T0, T1], [K[2], K[3], T0], [K[3], K[0], T1, T0]];
  Y.forEach((N) => cokgen(B, N, renk, UST, TIP.BETON)); /* koyu mat dam: sacın parlaması karede yok */ yuzler(dunya(C, [u0, v0, u1, v1])).forEach((F) => parca(B, F, 0, F.L, y - 0.24, y, alin, 0, TIP.METAL)); cokgen(B, K.map(([x, , z]) => [x, y - 0.24, z]), tavan, ALT, TIP.PVC);
}
// [u, h] dışbükey kesiti v0'dan v1'e uzatır; kenar(i): i. kenarın rengi (yoksa çizilmez), on/arka: uçların rengi
function boyuna(B, C, y0, N, v0, v1, kenar, on, arka) {
  const q = nok(C, y0), V = [C.V[0], 0, C.V[1]], m = N.reduce((t, p) => [t[0] + p[0] / N.length, t[1] + p[1] / N.length], [0, 0]);
  if (on) cokgen(B, N.map(([u, h]) => q(u, v1, h)), on, V, TIP.PVC); if (arka) cokgen(B, N.map(([u, h]) => q(u, v0, h)), arka, V.map((k) => -k), TIP.PVC);
  N.forEach((a, i) => { const b = N[(i + 1) % N.length], r = kenar(i); if (!r) return; let e = [b[1] - a[1], a[0] - b[0]]; if (e[0] * ((a[0] + b[0]) / 2 - m[0]) + e[1] * ((a[1] + b[1]) / 2 - m[1]) < 0) e = [-e[0], -e[1]]; const l = Math.hypot(...e); cokgen(B, [q(a[0], v0, a[1]), q(a[0], v1, a[1]), q(b[0], v1, b[1]), q(b[0], v0, b[1])], r, [(C.U[0] * e[0]) / l, e[1] / l, (C.U[1] * e[0]) / l], e[1] / l > 0.4 ? TIP.SAC : TIP.PVC); });
}
// araziye serilen kaplama: yola yaklaşan ucu yolun kotuna çıkar, kenarı eteklidir; üstünde yürünür ve sürülür
function kaplama(B, P, renk) {
  const adim = B.mobil ? 9 : 5, bol = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.round(Math.max(bol(P[0], P[1]), bol(P[3], P[2])) / adim)), m = Math.max(1, Math.round(Math.max(bol(P[1], P[2]), bol(P[0], P[3])) / adim)), k = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], g = (i, j) => k(k(P[0], P[1], i / n), k(P[3], P[2], i / n), j / m), q = (i, j, e = 0) => { const w = g(i, j); return [w[0], e || B.Y(...w) + kalk(...w), w[1]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B.A.cok([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], renk, UST);
  const o = g(n / 2, m / 2), etek = (a, b) => { const p = q(...a), r = q(...b); if (Math.max(p[1] - B.Y(p[0], p[2]), r[1] - B.Y(r[0], r[2])) < 0.19) return; const d = [-(r[2] - p[2]), 0, r[0] - p[0]], s = d[0] * (p[0] - o[0]) + d[2] * (p[2] - o[1]) < 0 ? -1 : 1; B.A.cok([p, r, [r[0], r[1] - 0.6, r[2]], [p[0], p[1] - 0.6, p[2]]], '#8c8478', d.map((v) => v * s)); };
  for (let i = 0; i < n; i++) { etek([i, 0], [i + 1, 0]); etek([i, m], [i + 1, m]); } for (let j = 0; j < m; j++) { etek([0, j], [0, j + 1]); etek([n, j], [n, j + 1]); }
  const f = (x, z) => (icinde(x, z, P) ? B.Y(x, z) + kalk(x, z) : null); f.yer = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) f.yer.push(g(i, j)); B.yuru.push(f);
}
// eğimi yol boyunca süren beton rampa: P [u, v, kot] orta çizgi
function yolRampa(B, C, P, en, renk = '#d3cdc0') {
  const K = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return [-1, 1].map((s) => { const w = C(p[0] + (n[0] * s * en) / 2, p[1] + (n[1] * s * en) / 2); return [w[0], p[2], w[1]]; }); });
  for (let i = 1; i < K.length; i++) { const [a, b] = [K[i - 1], K[i]]; B.A.cok([a[0], a[1], b[1], b[0]], renk, UST); for (const s of [0, 1]) { const d = [a[s][0] - a[1 - s][0], 0, a[s][2] - a[1 - s][2]], ind = (p) => [p[0], Math.min(p[1], B.Y(p[0], p[2])) - 0.3, p[2]]; B.A.cok([a[s], b[s], ind(b[s]), ind(a[s])], '#bdb6a8', d); } }
  if (!B.mobil) for (const s of [0, 1]) korkuluk(B, K.map((k) => k[s]), { renk: '#b9bdc0', adim: 1.8, bar: [0.5, 0.95] });
  const t = terslik(C), f = (x, z) => { const [u, v] = t(x, z); let y = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(u - a[0] - dx * k, v - a[1] - dz * k) < en / 2) y = Math.max(y ?? -1e9, a[2] + (b[2] - a[2]) * k); } return y; }; f.yer = P.map((p) => C(p[0], p[1])); B.yuru.push(f);
}
// U biçimli rampanın orta çizgisi: üst uç (ua, v0), yarım daire ortası (um, vm), alt uç karşı kolda v1; yon: dairenin v yönü
const uCizgi = (B, C, um, vm, r, tarafa, v0, v1, yon, ust) => { const n = B.mobil ? 4 : 8, L = [[um + tarafa * r, v0]]; for (let i = 0; i <= n; i++) { const a = (Math.PI * i) / n; L.push([um + tarafa * r * Math.cos(a), vm + yon * r * Math.sin(a)]); } L.push([um - tarafa * r, v1]); const l = [0]; for (let i = 1; i < L.length; i++) l.push(l[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const son = B.Y(...C(...L.at(-1))) + 0.03; return L.map((p, i) => [...p, ust + ((son - ust) * l[i]) / l.at(-1)]); };
// üstü düz alçak platform
function platform(B, C, r, ust, renk, yan = '#bdb6a8', { yuru = true } = {}) { const P = dunya(C, r); cokgen(B, P.map((p) => [p[0], ust, p[1]]), renk, UST, TIP.BETON); yuzler(P).forEach((F) => parca(B, F, 0, F.L, eksi(B, F) - 0.5, ust, yan, 0, TIP.BETON)); if (yuru) yuruAlan(B, C, [r[0] - 0.02, r[1] - 0.02, r[2] + 0.02, r[3] + 0.02], ust); }

// ===== 1. Merkezî Yemekhane =====
const KREM = '#f7dfb6', SOVE = '#d0894a', DAM = '#212b39', SAC = '#1b222d';
function yemek(B) {
  const ince = !B.mobil, y0 = Math.max(...TABAN.yemek.map((p) => B.Y(...p))) + 0.2, y = (h) => y0 + h, q = nok(W, y0), L = duvarlar(B, TABAN.yemek, y0, 9.5, KREM, { borusuz: true }), s = (F, u, v) => boyda(F, W(u, v)), EG = 0.21;
  for (const F of L) { parca(B, F, 0, F.L, eksi(B, F) - 0.7, y(0.08), '#57504a', 0.05); parca(B, F, 0, F.L, y(0.08), y(0.62), KREM, 0.012); }
  const uzun = (F, m) => kemerli(B, F, m, y(0.35), y(8.75), 3.5, 0.5, { sove: SOVE, tablo: [2.4, 7.2, '#909090'], kayit: 4 }), kucuk = (F, m, a = 5.45, b = 8.65, en = 1.9) => kemerli(B, F, m, y(a), y(b), en, 0.36, { sove: SOVE, tablo: [1.2, 2.4, '#f0f0f0'], orta: true }), iki = (F, m, en) => { kucuk(F, m, 5.45, 8.65, en); kucuk(F, m, 0.45, 3.6, en); }, cift = (F, m) => { iki(F, m - 1.02); iki(F, m + 1.02); };
  // ön yüz: köşe bloklarında üç dar uzun kemer, geri çekik arada iki katlı çift pencereler
  for (const [i, t] of [[0, -1], [8, 1]]) for (const u of [17.4, 22.4, 27.4]) uzun(L[i], s(L[i], t * u, 0)); for (const [i, t] of [[2, -1], [6, 1]]) for (const u of [6.55, 8.6, 11.25, 13.35]) iki(L[i], s(L[i], t * u, AR));
  for (const i of [1, 7]) { const F = L[i]; for (const v of [1.9, 3.87]) iki(F, s(F, i === 1 ? -BL : BL, -v)); iki(F, s(F, i === 1 ? -BL : BL, -6), 1.36); }
  // yan yüzler önden arkaya on göz, arka yüz on iki göz: C çift pencere, U uzun kemer
  [...'CUCUCU CUC'].forEach((k, i) => { for (const [n, u] of [[9, A], [11, -A]]) { const F = L[n], m = s(F, u, -5.3 * (i + 0.5)); if (k === 'C') cift(F, m); else if (k === 'U') uzun(F, m); } });
  [...'CUCUCUUCUCUC'].forEach((k, i) => { const F = L[10], m = (F.L * (i + 0.5)) / 12; if (k === 'C') cift(F, m); else uzun(F, m); });
  // portal: çatıyı aşan kemerli cam giriş; yan duvarları ana dama kama gibi girer
  const P = L[4], o = P.L / 2; parca(B, P, 0, P.L, y(9.5), y(13), KREM, 0); for (const F of [yuz(W(PO, ON), W(PO, -21)), yuz(W(-PO, -21), W(-PO, ON))]) parca(B, F, 0, F.L, y(9.5), y(13), KREM, 0);
  { const N = kemer(o - 2.97, o + 2.97, y(0.05), y(9.32), 2.97, { n: ince ? 10 : 4 }); kemerCam(B, P, N, o, y(0.05), 5.94, 12.24, [6, 12.4, '#909090'], 0.03); kemerSerit(B, P, N, 0.46, SOVE, 0.14); if (ince) kemerIc(B, P, N, 0.02, 0.14, '#9c602c');
    { const e = ince ? 0.04 : 0.06; for (const a of [-1.98, -0.99, 0, 0.99, 1.98]) parca(B, P, o + a - e, o + a + e, y(Math.abs(a) > 1 ? 2.45 : 0.05), y(9.32 + Math.sqrt(2.97 ** 2 - a * a) - 0.05), '#8b9095', 0.07, TIP.METAL); parca(B, P, o - 2.95, o + 2.95, y(2.45), y(2.55), '#a9adb0', 0.075, TIP.METAL); }
    for (const t of [-1, 1]) camKapi(B, P, o + t * 1.98 - 0.96, o + t * 1.98 + 0.96, y(0.05), y(2.42), { cerceve: '#e8eae9', kanat: 0.96, o: 0.085 }); const D = Array.from({ length: ince ? 18 : 8 }, (_, i, l) => { const a = (i * 2 * Math.PI) / (ince ? 18 : 8); return P.P(o + 0.76 * Math.cos(a), y(11.25 + 0.76 * Math.sin(a)), 0.11); }); cokgen(B, D, '#f3f2ee', P.n, TIP.PVC); }
  { const yer = Math.min(...[-4, 0, 4].map((u) => B.Y(...W(u, ON + 3)))) + 0.16; platform(B, W, [-PO, ON, PO, ON + 2], y(0.03), '#b7afa2'); if (y(0.03) - yer > 0.22) merdiven(B, W, { u0: -PO, u1: PO, v0: ON + 2, ust: y(0.03), alt: yer, renk: ['#b7afa2', '#aea699'], alin: '#958d81' }); }
  // damlar: ana kırma dam, ona giren iki köşe bloğu, portal; ortada kule
  const D = (r, h, sac, e = EG) => dam(B, W, r, y(h), sac, e, DAM, SAC, '#d8cdb8'); D([-A, DR, A, AR], 9.72, 0.85); for (const t of [-1, 1]) D(t < 0 ? [-A, -22.6, -BL, 0] : [BL, -22.6, A, 0], 9.708, 0.85); D([-PO, -27, PO, ON], 13.22, 0.6);
  const K = yuzler(dunya(W, KULE)); for (const F of K) parca(B, F, 0, F.L, y(10.6), y(16.9), KREM, 0); D(KULE, 17.12, 0.9);
  const kp = (F, m, a = 13.35, b = 16.5) => kucuk(F, m, a, b, 1.75); for (const u of [6.6, 8.65, 11.3, 13.25]) for (const t of [-1, 1]) { kp(K[0], 14.7 + t * u); kp(K[2], 14.7 + t * u, 14.6, 16.5); } for (const [i, u] of [[1, 14.7], [3, -14.7]]) for (const v of [23.6, 25.6, 27.6, 29.6]) kp(K[i], s(K[i], u, -v), 13.7, 16.5);
  if (ince) for (const F of [K[0], K[2]]) for (let i = 0; i <= 6; i++) parca(B, F, Math.max(0, 4.9 * i - 0.06), Math.min(F.L, 4.9 * i + 0.06), y(12.4), y(16.9), '#6a625a', 0.05, TIP.METAL);
  const cati = (u, v) => 9.72 + EG * Math.min(A + 0.85 - Math.abs(u), v - DR + 0.85, AR + 0.85 - v);
  if (ince) { for (const [u, v, r, h] of [[19, -36, 0.35, 0.9], [22, -39, 0.45, 0.7], [24.5, -35, 0.3, 1], [17, -43, 0.4, 0.8], [-20, -40, 0.35, 0.9]]) { const p = W(u, v); B.kutu(...p, r, r, y(cati(u, v) - 0.2), y(cati(u, v) + h), '#8f959a', { U: W.U }); }
    const tut = (u0, u1, v, h) => { const F = yuz(W(u0, v), W(u1, v)); parca(B, F, 0, F.L, y(h), y(h + 0.09), '#a9adb0', 0, TIP.METAL); }; for (const t of [-1, 1]) { tut(...(t < 0 ? [-A + 0.4, -BL - 0.4] : [BL + 0.4, A - 0.4]), 0.1, 9.88); tut(...(t < 0 ? [-BL + 0.9, -PO] : [PO, BL - 0.9]), AR + 0.1, 9.89); } tut(-PO + 0.4, PO - 0.4, ON - 0.1, 13.38); } // kar tutucular
  // zemin
  for (const i of [0, 1, 2, 3, 4]) kaplama(B, ...KAP[i]); platform(B, W, [-A, DR - 0.9, A, DR], y(-0.12), '#c9c2b5'); serit(B, dizi(W, [[-32, 5.5], [-52, 7.5]]), 1.1, YOLRENK, 0.12); serit(B, dizi(W, [[-A - 1.9, -44.5], [-49.5, -45]]), 4.4, YOLRENK, 0.14);
  // otoparkın kenarında mavi-beyaz durak, turuncu dikme ve koyu pano (yazısız)
  { const p = W(-20.4, 29.6), h = Math.max(B.Y(...W(-20.4, 26.5)), B.Y(...W(-20.4, 32.7))) + 0.16, G = cerceve(p, 206.2), k = (u, v, a, b, y0, y1, r, ek) => B.kutu(...G(u, v), a, b, h + y0, h + y1, r, { U: G.U, ...ek }), MAVI = '#2468ad'; // G: +u caddeye, +v kuzeye (durağın arkası)
    k(0, 0, 3.15, 0.8, -0.5, 0, '#bdb7ab'); k(0, 0, 3.15, 0.85, 2.4, 2.98, MAVI, { alt: true, ustRenk: '#dfe5e8' }); k(0, 0.72, 3.05, 0.03, 0.15, 2.4, '#dfe6e2', { ust: false }); for (const t of [-1, 1]) k(t * 3.05, 0.1, 0.03, 0.62, 0.15, 2.4, '#d3dde0', { ust: false }); if (ince) { for (const t of [-3.05, -1, 1, 3.05]) k(t, 0.68, 0.06, 0.06, 0, 2.4, MAVI, { ust: false }); for (const t of [-3.05, 3.05]) k(t, -0.7, 0.05, 0.05, 0, 2.4, MAVI, { ust: false }); k(0, 0.35, 2.2, 0.2, 0.42, 0.48, '#8a6a4a', { alt: true }); for (const t of [-1.8, 0, 1.8]) k(t, 0.35, 0.05, 0.15, 0, 0.42, '#5a6066', { ust: false }); }
    B.engel.push([...G(-3.1, 0.7), ...G(3.1, 0.7), 0.1], [...G(-3.1, -0.4), ...G(-3.1, 0.7), 0.08], [...G(3.1, -0.4), ...G(3.1, 0.7), 0.08]); }
  { const p = W(-22.6, 38.6), h = B.Y(...p), g = W(-27, 37.8), a = B.Y(...g); B.kutu(...p, 0.45, 0.14, h - 0.3, h + 3.5, '#dd8a22', { U: W.U }); B.kutu(...g, 1.85, 0.08, a + 2.25, a + 4.65, '#3b3431', { U: W.U, alt: true }); for (const t of [-1.7, 1.7]) { const w = W(-27 + t, 37.8); B.kutu(...w, 0.07, 0.07, a - 0.3, a + 2.3, '#a5643a', { U: W.U, ust: false }); } B.engel.push([...p, p[0] + 0.01, p[1], 0.5], [...W(-28.8, 37.8), ...W(-25.2, 37.8), 0.12]); }
  B.lamba.push(q(-3.2, ON + 1.6, 2.9), q(3.2, ON + 1.6, 2.9));
}

// ===== 2. lacivert-beyaz spor salonu =====
const BEYAZ = '#f4f2ea', LAC = '#555d65', ALIN = '#434b53', SACD = '#8c9aa4', KIVRIM = '#697982';
function spor(B) {
  const ince = !B.mobil, y0 = 1628.02, y = (h) => y0 + h, q = nok(S, y0), Fz = (a, b) => yuz(S(...a), S(...b)), VP = [S.V[0], 0, S.V[1]], VN = VP.map((k) => -k), us = (F, h, u, v) => boyda(F, S(u, v));
  // tek yana yükselen damlar: yukarı ucu yuvarlak kıvrılıp yan duvara iner
  const kes = (d) => [[-0.35, 7.45 - d], [-0.35, 9.25 - d], [36.2, 14.28 - d], [37.5, 14.4 - d], [38.35, 14.02 - d], [38.75, 13.2 - d], [38.75, 12.2 - d]], damR = (i) => [ALIN, SACD, SACD, KIVRIM, KIVRIM, ALIN, null][i], ekR = (i) => [SACD, SACD, KIVRIM, KIVRIM, ALIN, null, null][i];
  boyuna(B, S, y0, kes(0), -61, 0.45, damR, ALIN, ALIN); boyuna(B, S, y0, kes(2.55), -84.4, -61, damR, ALIN, ALIN);
  boyuna(B, S, y0, [[SU, 10.7], [48.7, 8.9], [49.7, 8.68], [50.3, 8.2], [50.5, 7.5], [50.5, 7.1], [SU, 8.8]], -60.4, -14.6, ekR, ALIN, ALIN);
  boyuna(B, S, y0, [[SE, 7.3], [62.9, 5.33], [63.9, 5.05], [64.5, 4.6], [64.7, 4], [64.7, 3.25], [SE, 5.6]], -60.4, -31.9, ekR, ALIN, null); boyuna(B, S, y0, [[SU, 9.12], [62.9, 5.33], [63.9, 5.05], [64.5, 4.6], [64.7, 4], [64.7, 3.25], [SU, 7.3]], -84.4, -60.4, ekR, null, ALIN);
  for (const [a, b, c, d, v0, v1] of [[-0.35, 7.45, 38.75, 12.2, -0.05, 0.45], [SU, 8.8, 50.5, 7.1, -15.05, -14.6], [SE, 5.6, 64.7, 3.25, -41, -31.9]]) cokgen(B, [q(a, v0, b), q(c, v0, d), q(c, v1, d), q(a, v1, b)], '#59646e', ALT, TIP.PVC); // saçak altları
  // duvarlar: önü beyaz, yanı koyu
  const D = (a, b, h, renk, ek) => duvar(B, Fz(a, b), y0, h, renk, ek), ust = (N, renk, n) => cokgen(B, N.map((p) => q(...p)), renk, n, TIP.PVC), on = D([0, 0], [SU, 0], 7.4, BEYAZ); ust([[0, 0, 7.4], [SU, 0, 7.4], [SU, 0, 12.15], [0, 0, 7.5]], BEYAZ, VP);
  const yan = D([SU, 0], [SU, -15], 12.4, LAC); parca(B, Fz([SU, -15], [SU, -61]), 0, 46, y(8), y(12.4), LAC, 0, TIP.PVC); parca(B, Fz([SU, -61], [SU, -84]), 0, 23, y(6.8), y(9.8), LAC, 0, TIP.PVC);
  ust([[0, -61, 4.5], [SU, -61, 9], [SU, -61, 12.3], [0, -61, 7.6]], LAC, VN); // ana gövdenin alçak arka damın üstünde kalan yüzü
  D([SU, -15], [SE, -15], 7.05, BEYAZ); ust([[SU, -15, 7.05], [SE, -15, 7.05], [SE, -15, 7.2], [SU, -15, 8.85]], BEYAZ, VP); const ek1 = D([SE, -15], [SE, -32.3], 7.3, BEYAZ); parca(B, Fz([SE, -32.3], [SE, -60.4]), 0, 28.1, y(5), y(7.3), BEYAZ, 0, TIP.PVC);
  const ek2 = D([SE, -32.3], [56.5, -32.3], 4.5, BEYAZ); ust([[SE, -32.3, 4.5], [56.5, -32.3, 4.5], [56.5, -32.3, 4.62], [SE, -32.3, 5.65]], BEYAZ, VP); D([56.5, -32.3], [56.5, -41], 4.7, BEYAZ); const ic = D([56.5, -41], [SG, -41], 4.7, '#3a4148', { dip: 0 }), ek3 = D([SG, -41], [SG, -84], 3.45, BEYAZ);
  const ark = D([SG, -84], [0, -84], 3.3, BEYAZ); ust([[SG, -84, 3.3], [SU, -84, 3.3], [SU, -84, 7.3], [SG, -84, 3.4]], BEYAZ, VN); ust([[SU, -84, 3.3], [0, -84, 3.3], [0, -84, 4.95], [SU, -84, 9.6]], BEYAZ, VN); const kuz = D([0, -84], [0, 0], 4.95, LAC); parca(B, Fz([0, -61], [0, 0]), 0, 61, y(4.95), y(7.5), LAC, 0, TIP.PVC);
  // ön yüz: iki şerit pencere, küçük pencere, camlı giriş ve üstündeki yazısız mavi bant, dar cam, uzun pencere ve bayrak
  cam(B, on, 5.4, 10.6, y(5.75), y(7), KOYU, 1.3); cam(B, on, 5.4, 10.6, y(1.4), y(2.8), KOYU, 1.3); cam(B, on, 12.9, 14.9, y(1.9), y(2.9), KOYU, 1); cam(B, on, 15.6, 22.2, y(0.05), y(2.5), KOYU, 1.1); cam(B, on, 15.6, 22.2, y(2.5), y(3.8), KOYU, 1.1); cam(B, on, 22.9, 25.1, y(0.9), y(3.8), KOYU, 1.1); cam(B, on, 27.3, 31.2, y(1.1), y(4.2), KOYU, 1.3); cam(B, on, 27.3, 31.2, y(4.2), y(6.75), KOYU, 1.3);
  { const b = [15.3, 22.5]; parca(B, on, ...b, y(3.8), y(4.6), '#23508c', 0.4, TIP.PVC); for (const [h, n] of [[4.6, UST], [3.8, ALT]]) cokgen(B, [on.P(b[0], y(h), 0), on.P(b[1], y(h), 0), on.P(b[1], y(h), 0.4), on.P(b[0], y(h), 0.4)], '#1c4275', n, TIP.PVC); if (ince) for (const k of b) cokgen(B, [on.P(k, y(3.8), 0), on.P(k, y(3.8), 0.4), on.P(k, y(4.6), 0.4), on.P(k, y(4.6), 0)], '#1c4275', [S.U[0] * (k > 18 ? 1 : -1), 0, S.U[1] * (k > 18 ? 1 : -1)], TIP.PVC); }
  { const g = 2.05, x = 27.7, h = 4.62, n = ince ? 16 : 8, p = (a, b, o = 0.12) => on.P(x + a * g, y(h + b * g), o), ay = (r, c, a) => p(c + r * Math.cos(a), 0.5 + r * Math.sin(a), 0.135); cokgen(B, [p(0, 0), p(1.5, 0), p(1.5, 1), p(0, 1)], '#c8102e', on.n, TIP.PVC); // camdaki bayrak (oranlar 2893 sayılı kanun)
    const t0 = Math.acos((0.25 ** 2 + 0.0625 ** 2 - 0.2 ** 2) / (2 * 0.25 * 0.0625)), t1 = Math.PI - Math.acos((0.2 ** 2 + 0.0625 ** 2 - 0.25 ** 2) / (2 * 0.2 * 0.0625)); for (let i = 0; i < n; i++) { const A2 = (k) => t0 + (2 * Math.PI - 2 * t0) * k, B2 = (k) => t1 + (2 * Math.PI - 2 * t1) * k; cokgen(B, [ay(0.25, 0.5, A2(i / n)), ay(0.25, 0.5, A2((i + 1) / n)), ay(0.2, 0.5625, B2((i + 1) / n)), ay(0.2, 0.5625, B2(i / n))], '#f6f4f0', on.n, TIP.PVC); }
    const yc = 0.5625 - 0.2 + 1 / 3 + 0.125, ko = (k, r) => p(yc + r * Math.cos(Math.PI + (k * Math.PI) / 5), 0.5 + r * Math.sin(Math.PI + (k * Math.PI) / 5), 0.135); for (let k = 0; k < 10; k += 2) cokgen(B, [p(yc, 0.5, 0.135), ko(k - 1, 0.048), ko(k, 0.125), ko(k + 1, 0.048)], '#f6f4f0', on.n, TIP.PVC); }
  cam(B, yan, 1.5, 5.3, y(4.5), y(6.6), KOYU, 1.27); cam(B, yan, 1.5, 5.3, y(1.1), y(3.9), KOYU, 1.27);
  cam(B, ek1, 5.9, 7, y(5.25), y(6.5), KOYU, 1.1); cam(B, ek1, 5.9, 7, y(0.05), y(2.5), KOYU, 1.1); cam(B, ek1, 11.6, 16.4, y(5.2), y(6.45), KOYU, 1.2); cam(B, ek1, 11.6, 16.4, y(0.8), y(2.7), KOYU, 1.2);
  for (const [a, b] of [[7.8, 12.5], [13.3, 18.6], [19.8, 24.9], [26, 30.9], [32.5, 37.1]]) { cam(B, ek3, a, b, y(0.55), y(2.6), ACIK, 0.98); if (ince) parca(B, ek3, a, b, y(0.55), y(1.05), '#b9707a', 0.075, TIP.PVC); }
  cam(B, ic, 0.15, 7.45, y(0.42), y(3.2), KOYU, 1.2); // yan girişin içeri çekik camı
  { const p = S(60.3, -36.6), g = y(0.4); platform(B, S, [56.5, -41, SG + 2.6, -30.6], g, '#b9b2a5'); for (const [u, v] of [[63.7, -32.7], [60.1, -32.7], [63.7, -36.8]]) { const w = S(u, v), h = 5.6 - ((u - SE) * 2.35) / 14.8; B.boru([w[0], g, w[1]], [w[0], y(h), w[1]], 0.13, '#5a646d', { m: ince ? 8 : 4 }); B.engel.push([...w, w[0] + 0.01, w[1], 0.15]); }
    yolRampa(B, S, uCizgi(B, S, 63, -26.4, 3, 1, -30.6, -29, 1, g), 1.9); const X = cerceve(S(SG + 2.6, -35), 25.3), yer = B.Y(...X(0, 0.9)) + 0.15; merdiven(B, X, { u0: -3, u1: 3, v0: 0, ust: g, alt: yer, bas: 0.32, h: 0.15, renk: ['#b9b2a5', '#b0a99c'], alin: '#968f83' }); B.lamba.push([p[0], y(3.3), p[1]]); }
  // arka: alçak gri ek, dar uzun pencere, yan kapı; kuzeyde yükseltilmiş kapı ve U rampa
  { const P = TABAN.sportek; duvarlar(B, P, y0 - 0.1, 2.8, '#6d7479', { borusuz: true, tip: TIP.BETON }); cokgen(B, P.map((p) => [p[0], y(2.7), p[1]]), '#7f878c', UST, TIP.DAM); platform(B, S, [0, -88.4, 4.6, -84], y(0), '#c4bdb0'); cam(B, ark, SG - 34.3, SG - 31.8, y(1), y(5), KOYU, 1.25); cam(B, ark, SG - 3.4, SG - 1.2, y(0.05), y(2.4), KOYU, 1.1); platform(B, S, [0, -84.9, SG, -84], y(-0.02), '#cdc7ba', '#bdb6a8', { yuru: false });
    cam(B, kuz, 84 - 64.2, 84 - 62.4, y(0.42), y(2.7), ACIK, 0.9); cam(B, kuz, 84 - 68.5, 84 - 65.5, y(1.2), y(2.7), ACIK, 1); platform(B, S, [-2.4, -66.2, 0, -57.4], y(0.4), '#c9c2b5'); yolRampa(B, S, uCizgi(B, S, -4.3, -70.2, 3.1, 1, -66.2, -62, -1, y(0.4)), 1.9); { const X = cerceve(S(-1.2, -57.4), 115.3), yer = B.Y(...X(0, 0.8)) + 0.03; merdiven(B, X, { u0: -1.2, u1: 1.2, v0: 0, ust: y(0.4), alt: yer, h: 0.14, renk: ['#c9c2b5', '#c0b9ac'], alin: '#a39c90' }); }
    serit(B, dizi(S, [[-0.9, -55.5], [-0.9, 1]]), 1.3, '#bdb5a6', 0.07); }
  // önü: giriş yolu, solunda alçak beyaz duvarlı bahçe; otopark
  { serit(B, dizi(S, [[21.4, 1.6], [36, 1.6]]), 2.2, PARKE, 0.09); serit(B, dizi(S, [[22, 8.2], [34, 8.2]]), 3, PARKE, 0.09); const k = { ust: '#dedad0' }; for (const [a, b] of [[[21.8, 10], [34.4, 10]], [[34.4, 10], [36.4, 4.5]], [[24, 6.4], [33.4, 6.4]]]) B.duvar(S(...a), S(...b), 0.55, 0.25, '#e9e6dc', k); }
  for (const i of [8, 9, 10, 11, 12]) kaplama(B, ...KAP[i]); serit(B, dizi(S, [[60, -23.4], [48, -8], [38, 3.4], [35, 12], [21.5, 20]]), 0.9, '#a9a394', 0.06);
  if (ince) { for (const [u, v, h] of [[12, 4, 0], [24, 13, 3.2], [26.5, 3.6, 2.6], [33.5, 14, 3], [9, 12, 2.6]]) if (h) ladin(B, S(u, v), h); for (let u = -20; u < 74; u += 3) if (u > 24) { const F = yuz(S(u, 28.4), S(u, 33)), a = F.P(0, 0), b = F.P(F.L, 0), d = 0.06, w = (p, s) => [p[0] + S.U[0] * d * s, B.Y(p[0], p[2]) + 0.2, p[2] + S.U[1] * d * s]; B.A.cok([w(a, -1), w(a, 1), w(b, 1), w(b, -1)], '#d8d4ca', UST); } } // park çizgileri
  B.lamba.push(q(18.9, 0.7, 3.6));
}

// ===== 3. taş alınlıklı alçak yapı =====
const TBEY = '#eceae2', TDAM = '#56687a', TSAC = '#2c3d50', TASR = '#7b7c7b';
function tas(B) {
  const ince = !B.mobil, y0 = 1627.42, y = (h) => y0 + h, q = nok(T, y0), Fz = (a, b) => yuz(T(...a), T(...b)), VP = [T.V[0], 0, T.V[1]], VN = VP.map((k) => -k), UP = [T.U[0], 0, T.U[1]], UN = UP.map((k) => -k), D = (a, b, h, renk, ek) => duvar(B, Fz(a, b), y(0.1), h - 0.1, renk, { dip: 0.25, ...ek }), yuzey = (N, renk, n, tip = TIP.PVC) => cokgen(B, N.map((p) => q(...p)), renk, n, tip);
  // kuzey bölüm: yola bakan yüzde basık dam öne iner, ortada saçak yükselir
  const M = 9.1, VM = -21, on = D([-0.5, -1], [TD, -1], 2.85, TBEY); yuzey([[19.9, -1, 2.85], [TD, -1, 2.85], [TD, -1, 6.45], [25.5, -1, 6.45]], TBEY, VP); const uc = D([-0.5, -40], [-0.5, -1], 2.85, TBEY); yuzey([[-0.5, -40, 2.85], [-0.5, -1, 2.85], [-0.5, -1, 3.2], [-0.5, VM, M - 0.05], [-0.5, -40, 3.55]], TBEY, UN); const ar = D([TD, -40], [-0.5, -40], 3.4, TBEY);
  const S0 = -0.35, U0 = -0.85, U1 = 49.75; yuzey([[U0, S0, 3.05], [19.6, S0, 3.05], [27, VM, M], [U0, VM, M]], TDAM, UST, TIP.SAC); yuzey([[19.6, S0, 3.05], [25.3, S0, 6.6], [27, VM, M]], TDAM, UST, TIP.SAC); yuzey([[25.3, S0, 6.6], [TD, S0, 6.6], [TD, VM, M], [27, VM, M]], TDAM, UST, TIP.SAC); yuzey([[U0, VM, M], [TD, VM, M], [TD, -40.7, 3.4], [U0, -40.7, 3.4]], TDAM, UST, TIP.SAC);
  for (const N of [[[U0, S0, 2.62], [19.6, S0, 2.62], [19.6, S0, 3.05], [U0, S0, 3.05]], [[19.6, S0, 2.62], [25.4, S0, 6.12], [25.3, S0, 6.6], [19.6, S0, 3.05]], [[25.4, S0, 6.12], [U1, S0, 6.12], [U1, S0, 6.6], [25.3, S0, 6.6]]]) yuzey(N, TSAC, VP); yuzey([[U0, S0, 2.62], [19.6, S0, 2.62], [19.6, -1, 2.62], [U0, -1, 2.62]], '#c8c5bd', ALT); yuzey([[25.4, S0, 6.12], [U1, S0, 6.12], [U1, -1, 6.12], [25.4, -1, 6.12]], '#c8c5bd', ALT); yuzey([[19.6, S0, 2.62], [25.4, S0, 6.12], [25.4, -1, 6.12], [19.6, -1, 2.62]], '#c8c5bd', ALT);
  for (const [a, b, ha, hb] of [[VM, S0, M, 3.05], [-40.7, VM, 3.4, M]]) yuzey([[U0, a, ha - 0.32], [U0, b, hb - 0.32], [U0, b, hb], [U0, a, ha]], TSAC, UN); yuzey([[U0, -40.7, 3.08], [TD, -40.7, 3.08], [TD, -40.7, 3.4], [U0, -40.7, 3.4]], TSAC, VN);
  // ön yüz: altı geniş camlı göz, üstte iki şerit pencere, küçük kapı, iki yatık pencere, ince koyu kuşak
  const s = (u) => u + 0.5; for (const u of [1.77, 7.7, 13.6, 19.75, 25.7, 31.65]) cam(B, on, s(u), s(u + 4.95), y(0.45), y(2.45), KOYU, 1.24); for (const u of [31.45, 37.35]) cam(B, on, s(u), s(u + 5.25), y(4.5), y(5.8), ACIK, 1.05); cam(B, on, s(38.95), s(39.85), y(0.15), y(2.3), KOYU, 0.9); for (const u of [44.1, 46.6]) cam(B, on, s(u), s(u + 1.75), y(2.02), y(2.56), KOYU, 1.75); parca(B, on, s(21.9), s(TD), y(4.15), y(4.24), '#5c5f63', 0.03, TIP.PVC);
  for (const [v, h0, h1, w] of [[-34.3, 1.9, 3.2, 1.7], [-30.6, 1.9, 3.2, 1.7], [-25.2, 0.4, 2.6, 1.7], [-12.4, 0.9, 2.3, 1.7]]) cam(B, uc, 40 + v - w / 2, 40 + v + w / 2, y(h0), y(h1), KOYU, 0.85); // kuzey ucu
  // güney bölüm: yüksek dam ve ona dik, ucu taş kaplı ikinci dam
  const H = 11.5, E = 6.86, GV = -22, GS = -0.6, GR = 73, gd = D([TD, -2], [TG[0], -2], 6.75, '#5b5f63'), al = duvar(B, Fz([TG[0], 5], [TG[1], 5]), y(0.1), 6.6, TASR, { tip: TIP.TAS, dip: 0 }); { const N = [[0, 6.7], [TG[1] - TG[0], 6.7], [GR - TG[0], H - 0.1]]; cokgen(B, N.map(([a, h]) => al.P(a, y(h), 0)), TASR, VP, TIP.TAS, { kod: (i) => [0, N[i][0], TIP.TAS, 0, N[i][1] - 0.1] }); } duvar(B, Fz([TG[0], -2], [TG[0], 5]), y(0.1), 6.65, TASR, { tip: TIP.TAS, dip: 0 });
  parca(B, al, 0, al.L, eksi(B, al) - 0.7, y(0.65), '#54575a', 0.02, TIP.TAS); const gy = D([TG[1], 5], [TG[1], -41], 6.75, TBEY), ga = D([TG[1], -41], [TD, -41], 6.75, TBEY); yuzey([[TG[1], -41, 6.75], [TG[0], -41, 6.75], [GR, -41, H - 0.1]], TBEY, VN); { const F = Fz([TD, -41], [TD, -2]); parca(B, F, 0, F.L, y(2.8), y(6.75), TBEY, 0); yuzey([[TD, -41, 6.75], [TD, -2, 6.75], [TD, -2, 7.12], [TD, GV, H - 0.05], [TD, -41, 6.95]], TBEY, UN); }
  yuzey([[U1, GS, E], [66.8, GS, E], [GR, GV, H], [U1, GV, H]], TDAM, UST, TIP.SAC); yuzey([[U1, -41.6, E], [66.8, -41.6, E], [GR, GV, H], [U1, GV, H]], TDAM, UST, TIP.SAC); yuzey([[66.8, 5.15, E], [GR, 5.15, H], [GR, GV, H], [66.8, GS, E]], TDAM, UST, TIP.SAC); yuzey([[66.8, -41.6, E], [GR, -41.6, H], [GR, GV, H]], TDAM, UST, TIP.SAC); yuzey([[GR, 5.15, H], [81.2, 5.15, E], [81.2, -41.6, E], [GR, -41.6, H]], TDAM, UST, TIP.SAC);
  for (const [a, b, ha, hb] of [[GV, GS, H, E], [-41.6, GV, E, H]]) yuzey([[U1, a, ha - 0.4], [U1, b, hb - 0.4], [U1, b, hb], [U1, a, ha]], '#e4e2da', UN); yuzey([[U1, GS, E - 0.42], [66.8, GS, E - 0.42], [66.8, GS, E], [U1, GS, E]], TSAC, VP); yuzey([[U1, GS, E - 0.42], [TG[0], GS, E - 0.42], [TG[0], -2, E - 0.42], [U1, -2, E - 0.42]], '#4a5057', ALT); yuzey([[66.8, GS, E - 0.3], [66.8, 5.15, E - 0.3], [66.8, 5.15, E], [66.8, GS, E]], TSAC, UN); yuzey([[81.2, 5.15, E - 0.3], [81.2, -41.6, E - 0.3], [81.2, -41.6, E], [81.2, 5.15, E]], TSAC, UP); yuzey([[81.2, -41.6, E - 0.3], [U1, -41.6, E - 0.3], [U1, -41.6, E], [81.2, -41.6, E]], TSAC, VN);
  for (const [v, n, d] of [[5.15, VP, 5], [-41.6, VN, -41]]) for (const [u, h, m, k] of [[66.8, E, GR, H], [GR, H, 81.2, E]]) { yuzey([[u, v, h - 0.32], [m, v, k - 0.32], [m, v, k], [u, v, h]], TSAC, n); if (v < 0) yuzey([[u, v, h - 0.32], [m, v, k - 0.32], [m, d, k - 0.32], [u, d, h - 0.32]], '#c8c5bd', ALT); }
  // taş alınlık: dar uzun cam, geniş aydınlık pencere
  const t = (u) => u - TG[0]; cam(B, al, t(70.28), t(71.55), y(5.35), y(8.75), KOYU, 1.27); cam(B, al, t(70.28), t(71.55), y(2.25), y(4.4), KOYU, 1.27); parca(B, al, t(70.28), t(71.55), y(4.4), y(5.35), '#d9d7d0', 0.05, TIP.PVC); cam(B, al, t(74.15), t(78.45), y(2), y(4.1), ACIK, 1.08);
  cam(B, gd, 54.6 - TD, 58.95 - TD, y(4.85), y(6.05), KOYU, 1.1); for (const u of [54.25, 59.25]) parca(B, gd, u - TD - 0.25, u - TD + 0.25, y(3.4), y(6.4), '#f4f3ee', 0.12); cam(B, gd, 53.3 - TD, 59.3 - TD, y(0.12), y(2.9), KOYU, 1.2); cam(B, gd, 61.4 - TD, 66.3 - TD, y(1), y(2.9), KOYU, 1.22);
  for (let i = 0; i < 6; i++) cam(B, gy, 5 + i * 6.6, 9.95 + i * 6.6, y(i === 2 ? 0.12 : 0.5), y(2.6), KOYU, 1.24); for (let i = 0; i < 4; i++) cam(B, ga, 3 + i * 6.9, 6.6 + i * 6.9, y(1.1), y(2.6), KOYU, 1.2);
  // arka kanat: mahyası gövdeye dik, basık beşik dam
  { const r = [12, -51.2, 51, -40], K = duvarlar(B, dunya(T, r), y(0.1), 3, TBEY, { borusuz: true, tip: TIP.PVC }); K.forEach((F) => parca(B, F, 0, F.L, eksi(B, F) - 0.7, y(0.35), '#4b4d50', 0.04)); const o = 31.5, v0 = -51.8; yuzey([[r[0], -51.2, 3.05], [r[2], -51.2, 3.05], [o, -51.2, 5]], TBEY, VN); for (const [u, n] of [[11.5, UN], [51.5, UP]]) { yuzey([[u, v0, 3.12], [o, v0, 5.2], [o, -33.9, 5.2], [u, -41.5, 3.12]], TDAM, UST, TIP.SAC); yuzey([[u, v0, 2.85], [u, -40, 2.85], [u, -40, 3.12], [u, v0, 3.12]], TSAC, n); yuzey([[u, v0, 2.85], [o, v0, 4.93], [o, v0, 5.2], [u, v0, 3.12]], TSAC, VN); }
    for (let i = 0; i < 5; i++) cam(B, K[2], 2.4 + i * 7.4, 6 + i * 7.4, y(1.1), y(2.6), KOYU, 1.2); cam(B, ar, TD - 9.6, TD - 7.8, y(0.12), y(2.3), KOYU, 0.9); cam(B, ar, TD - 5.5, TD - 1.9, y(1.1), y(2.5), KOYU, 1.2); }
  if (ince) for (const [u, v, h] of [[38, -26.5, 7.3], [44, -27, 7.2], [47.5, -22.5, 8.4], [12, -37.5, 4.3], [55, -32, 9.3], [73.5, -17, 11.4], [26, -39.5, 4.6], [30, -39, 4.95], [19, -47.5, 3.9], [42, -49.5, 4.1]]) { const p = T(u, v); B.boru([p[0], y(h - 0.3), p[1]], [p[0], y(h + 0.75), p[1]], 0.28, '#b9c0c4', { m: 7, uc: true }); } // havalandırma başlıkları
  // giriş saçağı: direkli, önü beşik; döşemesi yola doğru iner
  { const a = 52.1, b = 60.4, o = 56.3, v1 = 19.7, h = 3.62, k = 4.98, yer = (v) => B.Y(...T(o, v)) + 0.17, dose = (v) => (v < 2 ? y(0.1) : y(0.1) + ((yer(v1) - y(0.1)) * (v - 2)) / (v1 - 2)); for (const [u, n] of [[a, UN], [b, UP]]) { yuzey([[u, -2, h], [u, v1, h], [o, v1, k], [o, -2, k]], TDAM, UST, TIP.SAC); yuzey([[u, -2, h - 0.38], [u, v1, h - 0.38], [u, v1, h], [u, -2, h]], '#e4e2da', n); yuzey([[u, v1, h - 0.38], [o, v1, k - 0.38], [o, v1, k], [u, v1, h]], '#eceae2', VP); }
    yuzey([[a, -2, h - 0.38], [b, -2, h - 0.38], [b, v1, h - 0.38], [a, v1, h - 0.38]], '#575c61', ALT); yuzey([[a, v1 - 0.05, h - 0.38], [b, v1 - 0.05, h - 0.38], [o, v1 - 0.05, k - 0.38]], '#4a4f55', VP); for (const v of ince ? [1, 4.9, 8.8, 12.7, 16.6, 19.3] : [1, 7, 13, 19.3]) for (const u of [52.6, 59.9]) { const p = T(u, v); B.kutu(...p, 0.2, 0.2, Math.min(dose(v), B.Y(...p)) - 0.4, y(h - 0.38), '#efede6', { U: T.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.22]); }
    const V = [-2, 2, ...(ince ? [6.4, 10.8, 15.2] : []), v1], z = (u, v, e = 0) => { const w = T(u, v); return [w[0], e || dose(v), w[1]]; }; for (let i = 1; i < V.length; i++) { B.A.cok([z(a, V[i - 1]), z(b, V[i - 1]), z(b, V[i]), z(a, V[i])], '#9f978a', UST); for (const [u, n] of [[a, UN], [b, UP]]) B.A.cok([z(u, V[i - 1]), z(u, V[i]), z(u, V[i], 1626.4), z(u, V[i - 1], 1626.4)], '#8d867a', n); } yuruAlan(B, T, [a, -2, b, v1 + 0.1], (u, v) => dose(v)); B.lamba.push(q(o, 16, 3.1), q(o, 4, 3.1)); }
  // teraslar: önde uzun beyaz teras ve ucundaki basamak, güneyde yan teras; arkada U rampa
  { const g = y(0.1); platform(B, T, [-0.5, -1, 39.2, 4.7], g, '#d9d5ca', '#6b6a67'); if (ince) korkuluk(B, [[-0.4, 4.6], [39.1, 4.6]].map(([u, v]) => q(u, v, 0.1)), { h: 0.9, renk: '#c9cccd', adim: 2.4 }); else B.engel.push([...T(-0.4, 4.6), ...T(39.1, 4.6), 0.08]); const X = cerceve(T(39.2, 1.9), 25.2); merdiven(B, X, { u0: -2.7, u1: 2.7, v0: 0, ust: g, alt: B.Y(...X(0, 1.5)) + 0.03, renk: ['#cfcabe', '#c6c1b5'], alin: '#a8a398' });
    platform(B, T, [TG[1], -41, 90, 5.4], g, '#ded9ce', '#a7a196'); { const Z = cerceve(T(85.5, 5.4), 115.2); merdiven(B, Z, { u0: -2.5, u1: 2.5, v0: 0, ust: g, alt: B.Y(...Z(0, 1.5)) + 0.03, renk: ['#cfcabe', '#c6c1b5'], alin: '#a8a398' }); } for (const L of [[[82, 5.3], [83, 5.3]], [[88, 5.3], [89.9, 5.3], [89.9, -40.9], [81.2, -40.9]]]) if (ince) korkuluk(B, L.map(([u, v]) => q(u, v, 0.1)), { h: 0.9, renk: '#c9cccd', adim: 2.6 }); else for (let i = 1; i < L.length; i++) B.engel.push([...T(...L[i - 1]), ...T(...L[i]), 0.08]);
    platform(B, T, [-0.5, -44.6, 12, -40], g, '#cbc5b8'); { const Z = cerceve(T(-0.5, -42.3), 205.2); merdiven(B, Z, { u0: -2.2, u1: 2.2, v0: 0, ust: g, alt: B.Y(...Z(0, 1.4)) + 0.05, h: 0.13, renk: ['#cbc5b8', '#c2bcaf'], alin: '#a39d91' }); } yolRampa(B, T, uCizgi(B, T, 7.4, -52.4, 3.2, 1, -44.6, -48, -1, g), 1.9); serit(B, dizi(T, [[4.2, -48.6], [-3.6, -48.6]]), 1.8, YOLRENK, 0.08);
    platform(B, T, [12, -52.6, 51, -51.2], y(-0.15), '#d2ccbf', '#a7a196', { yuru: false }); platform(B, T, [51, -42, 90, -41], y(-0.2), '#d2ccbf', '#a7a196', { yuru: false }); }
  for (const i of [5, 6, 7]) kaplama(B, ...KAP[i]); serit(B, dizi(T, [[-5.5, -61], [4, -66], [45, -66.8], [76, -67.9], [126, -61]]), 4, YOLRENK, 0.14); // arka yol
  if (ince) { for (const [u, v, h] of [[49, 21, 3.4], [50.2, 12, 3], [62.5, 13.5, 3.6], [64.5, 9, 3.2], [66, 17, 3.8], [45, 8, 2.8]]) ladin(B, T(u, v), h); }
}

export const uniyemekKur = (zemin, { mobil = false } = {}) => bolumKur('merkez_uniyemek', mobil ? [['yemek', W(0, -25), yemek], ['iki', S(40, -20), (B) => { spor(B); tas(B); }]] : [['yemek', W(0, -25), yemek], ['spor', S(35, -40), spor], ['tas', T(42, -18), tas]], zemin, mobil);
export const UNIYEMEK_OLCU = { TABAN, YURU: [[W(0, 14), W(0, 4), W(2, -4.6)], [S(16, 40), S(16, 20), S(18, 0.6)], [S(80, -35), S(68, -35), S(60, -36), S(60, -40.4)], [S(60, -28.4), S(60, -26.4)], [T(58, 40), T(58, 20), T(56.3, 10), T(56.3, -1.6)], [T(44, 2), T(38, 2), T(2, 2)], [T(-5.5, 14), T(-5.5, -30)]] };
