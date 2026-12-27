// Ağrı İbrahim Çeçen Üniversitesi: beş uzun dikdörtgen fakülte (Ağrı Merkez, kampüs): Fen-Edebiyat, İktisadi ve İdari Bilimler, Enstitüler, Spor Bilimleri ile Yabancı Diller, adı kesin olmayan beyaz yapı (kodla çizim).
//   UNIFAKULTE_YER | unifakulteVeri(sehir): merkez_bati'den sonra, dunyaKur'dan önce | unifakulteBos(x, z) | unifakulteKur(zemin, { mobil }): beşi birden (deneme) | UNIFAKULTE_OLCU
//   UNIFAKULTE: ilce.js listesine giren beş parça ({ yer, veri, bos, kur }): her yapı kendi yerine yaklaşınca ayrı kurulur, kamera dışındaki çizilmez
// Kaynak (iletisim/kurumlar/foto-merkez): İktisadi: kurum/aicu-iibf (önü), uni/video ga-021…031 (yazılar, sağ giriş), ww-001 (arkası ve kısa yüzü). Fen-Edebiyat: sc-007, sc-011 (önü), ga-046…051 (yazı, karo), ww-001 (arkası).
//   Enstitüler: ga-032…037 (önü), sc-019 (üstten). Spor ve Yabancı Diller: ga-040…045 (orta bölüm), sc-019 (girişler, uç bölümler). Adsız yapı: sc-019 (arka yüzü).
//   Taban, bahçe yolları, rampaların yeri uydudan (Bing 19, dam kayması düşülerek, ±1 m); kat ve pencere boyları kareden, kapı ve karo ölçeğiyle.
// TAHMİN: adsız yapının ön yüzü (eş tipteki Spor Bilimleri'nden), Spor Bilimleri'nin arka yüzü (adsız yapıdan), ikisinin kısa yüzleri; Enstitüler'in yan ve arka yüzleri (önündeki ritim);
//   Fen-Edebiyat girişinin kapı bölmeleri, rampaların eğimi. Adsız yapıya tabela yazılmadı. Üniversite amblemi çizilmedi: yerinde boş açık daire var.
import * as THREE from './lib/three.module.js';
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, camKapi, parca, cokgen, duzlem, tekPencere, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, dolgu } from './tutak-levha.js';
import { kemer, kemerDelik, kemerIc, merdiven, korkuluk, yuruAlan, rampa, merkezMi, yuvarla, ladin } from './okul-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0], TAS = ['#bfb39d', '#b7ab95'];

// ================= beş yapı =================
// u ön yüz boyunca (karşıdan bakınca sağa), v dışarı; c giriş çıkmalarının ortası; gir arka merdiven bölümü [uçtan başlangıç, bitiş, derinlik]; alt ilk kat penceresinin altı, kh kat, sac saçak altı, FL giriş sahanlığı
// yol: giriş yolunun [p0, p1] eni ve yola vardığı v (sol, sağ giriş)
const DOG = '#6e3f30';
const FEN = { ad: 'fen', O: [-4885.2, 21.5], aci: 160.6, u: [-43.3, 43.9], v: [-11.3, 10.4], c: [-21.4, 22], ct: 1.9, cy: 4.15, gir: [17.7, 25, 1.6], kat: 4, kh: 3.2, alt: 2.3, w: 1.25, h: 1.65, sac: 14, kaide: 1.25, FL: 1.25, dog: DOG,
  duvar: '#cdc4b7', karo: '#a79f93', kai: '#a89a95', dam: '#c9cfd2', alin: '#4b4e56', tavan: '#44464e', yol: [-4.2, 4.2], yv: [28.3, 31.7], PARKE: '#b9b0a3' };
const IIBF = { ad: 'iibf', O: [-5106.7, -81.8], aci: -110.3, u: [-42.8, 42.8], v: [-11.3, 10.8], c: [-21.6, 21.6], ct: 1.9, cy: 4.15, gir: [17.7, 25, 1.6], kat: 3, kh: 3.3, alt: 2, w: 1.25, h: 1.65, sac: 10.8, kaide: 0.72, FL: 1.15, dog: DOG,
  kremi: '#b3aa99', duvar: '#9b9387', karo: '#7d766b', kai: '#74706b', dam: '#c3c6c6', alin: '#46393a', tavan: '#5a4c47', yol: [-4.2, 3.4], yv: [43.4, 43.4], PARKE: '#b9ada0' };
const SPOR = { ad: 'spor', O: [-4564.6, -239.5], aci: 115.3, u: [-47.2, 48.6], v: [-12.3, 10.8], c: [-24.9, 26.3], ct: 1.9, cy: 4.4, gir: [18.2, 26.2, 0.35], kat: 3, kh: 3.2, alt: 2.4, w: 1.2, h: 1.55, sac: 10.8, kaide: 1.5, FL: 1.35, dog: '#eceae6', tip2: true,
  duvar: '#e0dcd5', karo: '#4a4a4e', kai: '#cdb999', dam: '#bcc6cd', alin: '#c4c0b8', tavan: '#cfcac0', kus: '#3454a0', yol: [-2.9, 2.1], yv: [30.6, 30.6], PARKE: '#bfb5a4' };
const ADSIZ = { ad: 'adsiz', O: [-4738.5, -101.4], aci: -65.3, u: [-47.2, 47.2], v: [-11.2, 11.05], c: [-25.6, 25.6], ct: 1.9, cy: 4.4, gir: [18.2, 26.2, 0.35], kat: 3, kh: 3.2, alt: 2.4, w: 1.2, h: 1.55, sac: 10.8, kaide: 1.4, FL: 1.35, dog: DOG, tip2: true,
  duvar: '#e6e2db', karo: '#b9b4ab', kai: '#c8bfb0', dam: '#bcc6cd', alin: '#b9bcbd', tavan: '#cfcac0', kus: '#4a3236', yol: [-2.9, 2.3], yv: [46.6, 47.6], PARKE: '#bfb5a4' };
const ENST = { ad: 'enstitu', O: [-4617.9, -69], aci: 116.5, u: [-24.4, 24.4], v: [-12, 10.4], sac: 13.6, alt: 1.4, kh: 4.45, w: 0.86, h: 1.65, dog: '#5f3b2e', duvar: '#b7a89b', dam: '#bcc6cd', alin: '#c9c6be', tavan: '#d8d1c4', ayak: '#7b6e66', kaide: 0.56, kai: '#a89a8e', PARKE: '#bdb2a7' };
const HEP = [FEN, IIBF, ENST, SPOR, ADSIZ];
// yapının dış çizgisi: önden başlayıp dolanır; üçüncü değer o noktadan başlayan yüzün adı
function cizgi(K) {
  const [a, c] = K.u, [b, d] = K.v; if (K === ENST) return [[a, d, 'on0'], [-2.65, d, 'yan'], [-2.65, 8.9, 'oyuk'], [2.65, 8.9, 'yan'], [2.65, d, 'on1'], [c, d, 'uc'], [c, b, 'arka'], [a, b, 'uc']];
  const [g0, g1, gd] = K.gir, P = [[a, d, 'on0']]; K.c.forEach((m, i) => P.push([m - K.cy, d, 'yan'], [m - K.cy, d + K.ct, 'cikma' + i], [m + K.cy, d + K.ct, 'yan'], [m + K.cy, d, i ? 'on1' : 'orta']));
  return [...P, [c, d, 'uc'], [c, b, 'ark0'], [c - g0, b, 'yan'], [c - g0, b + gd, 'gir'], [c - g1, b + gd, 'yan'], [c - g1, b, 'arkorta'], [a + g1, b, 'yan'], [a + g1, b + gd, 'gir'], [a + g0, b + gd, 'yan'], [a + g0, b, 'ark1'], [a, b, 'uc']];
}
const YX = 5.5, YQ = 4, RI = 2.2, RO = 4; // yarım daire dönen engelli rampası: merkezi (p, q), iç ve dış yarıçapı (giriş çerçevesinde)
for (const K of HEP) {
  K.W = cerceve(K.O, K.aci); K.cz = cizgi(K); K.TABAN = { ['uf-' + K.ad]: K.cz.map(([u, v]) => K.W(u, v)) };
  // giriş çerçevesi: p kapıdan rampaya doğru, q dışarı
  K.X = (K.c ?? []).map((m, i) => { const s = i ? 1 : -1, v1 = K.v[1] + K.ct, X = (p, q) => K.W(m + s * p, v1 + q); X.U = K.W.U.map((k) => k * s); X.V = K.W.V; X.s = s; X.v1 = v1; return X; });
  K.X.forEach((X, i) => { K.TABAN[`teras-${K.ad}${i}`] = [X(-6.2, 0), X(-6.2, 5.2), X(-0.2, 8), X(9.4, 8), X(9.4, 0)]; }); if (K === ENST) K.TABAN['teras-enstitu'] = dunya(K.W, [-3.6, 8.9, 3.6, 13.2]);
  const [a, c] = K.u, [b] = K.v, on = K === ENST ? 40.2 : K === FEN ? 27.6 : K === IIBF ? 42.6 : 44.2; K.ALAN = [[a - 4.5, on], [c + 4.5, on], [c + 4.5, b - 5], [a - 4.5, b - 5]].map((p) => K.W(...p)); K.r = K === ENST ? 42 : 60;
}
SPOR.OTOPARK = [-29, 30.5, 27.5, 45.6];
// ağaçlar [u, v, tür (1 söğüt, 2 yuvarlak), boy] ve ladinler [u, v, boy]: seyrek, uydudaki koyu lekelerin yerinde; giriş ve yazıların önü açık
FEN.AGAC = [[-38, 17.5, 2, 4.2], [-33.5, 23.5, 2, 3.6], [-13.5, 17, 2, 3.4], [-8, 22, 2, 4.4], [3.5, 24, 2, 3.2], [12.5, 17.5, 2, 3.6], [36, 26, 2, 4.4], [40.5, 17, 2, 4], [-46.5, 2, 1, 5], [30, -15, 2, 4], [-12, -15, 2, 4.4]]; FEN.LADIN = [[-41, 22, 3.4], [6, 17.5, 2.8], [34, 19, 3.2]];
IIBF.AGAC = [[-39, 20.5, 2, 4.6], [-34, 26, 2, 5.4], [-14, 27, 2, 5], [-8.5, 23, 1, 4.6], [6.5, 21, 2, 4.8], [14.5, 25.5, 2, 4.4], [37.5, 17.5, 1, 5.2], [40, 25, 2, 4.6], [-46, -4, 2, 5], [20, -15, 2, 4.6], [-28, -15.5, 1, 5]]; IIBF.LADIN = [[-4, 19.5, 2.6], [33.6, 17.4, 4.2], [-31, 33, 3.4], [12, 33, 3]];
ENST.AGAC = [[-20, 20, 2, 3], [-14, 30, 2, 3.4], [15, 24, 2, 3], [21, 34, 2, 3.4], [-27.5, 22, 1, 4]]; ENST.LADIN = [[-9.5, 24, 2.4], [10, 33, 2.2]];
SPOR.AGAC = [[-40.5, 19.5, 2, 5], [-33, 25.5, 2, 5.4], [-15.5, 21, 2, 4.4], [-7, 25.6, 1, 4.6], [5.5, 21.5, 2, 5], [16.5, 25, 2, 4.4], [36, 25.5, 2, 5], [43.5, 20.5, 2, 4.4]]; SPOR.LADIN = [[-2, 16.6, 1.1], [11, 17.4, 1.3]];
ADSIZ.AGAC = [[-40, 23, 2, 4], [-34.5, 31, 2, 4.4], [-14, 26, 2, 3.8], [-3, 33, 2, 4.2], [9.5, 24, 2, 4], [15, 34, 2, 4.4], [36, 28, 2, 4], [42.5, 22, 2, 3.6], [-20, -16, 2, 4], [24, -15.5, 2, 4.4]]; ADSIZ.LADIN = [[3, 23, 2.6], [-9, 35, 3]];

const TABAN = Object.assign({}, ...HEP.map((K) => K.TABAN)), orta = (K) => K.W((K.u[0] + K.u[1]) / 2, 10);
export const UNIFAKULTE_YER = HEP.map((K) => ({ x: orta(K)[0], z: orta(K)[1], r: K.r }));
const icte = (K, x, z) => Math.abs(x - K.O[0]) < 75 && Math.abs(z - K.O[1]) < 75 && (icinde(x, z, K.ALAN) || (K === SPOR && icinde(x, z, dunya(K.W, K.OTOPARK))));
export const unifakulteBos = (x, z) => HEP.some((K) => icte(K, x, z));
export function unifakulteVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezUnifakulte) return 0; const n = yerAc(sehir, 'unifakulte', TABAN); duvarAyikla(sehir, unifakulteBos);
  for (const K of HEP) { (sehir.sehirZemin ??= []).push({ p: yuvarla(K.ALAN), t: 'bahce' }); (sehir.agacOlculu ??= []).push(yuvarla(K.ALAN)); (sehir.mahalleAgac ??= []).push(...K.AGAC.map(([u, v, t, h]) => [...yuvarla([K.W(u, v)]), t, h])); }
  sehir.sehirZemin.push({ p: yuvarla(dunya(SPOR.W, SPOR.OTOPARK)), t: 'otopark' }); sehir.merkezUnifakulte = true; return n;
}

// ================= ortak parçalar =================
let LEV = [];
const yz = (a, b, d) => { const F = yuz(a, b); return F.n[0] * d[0] + F.n[2] * d[1] < 0 ? yuz(b, a) : F; }; // a–b kenarının d yönüne bakan yüzü (aynalı çerçevede de doğru)
const kutu = (B, W, r, y0, y1, renk, { tip = TIP.SIVA, ust = renk, alt = null, yan = [0, 1, 2, 3] } = {}) => { const P = dunya(W, r), L = yuzler(P); for (const i of yan) parca(B, L[i], 0, L[i].L, y0, y1, renk, 0, tip); if (ust) cokgen(B, P.map((p) => [p[0], y1, p[1]]), ust, UST, tip); if (alt) cokgen(B, P.map((p) => [p[0], y0, p[1]]), alt, ALT, tip); return L; };
const cubuk = (B, F, a, b, y0, y1, renk, o) => parca(B, F, a, b, y0, y1, renk, o, TIP.PVC);
// pencere: iki kanat ve üstte açılan bölme (bölmenin çubuğu yalnız bilgisayarda)
function pencere(B, F, K, s, y, w = K.w, h = K.h) { tekPencere(B, F, s, y, w, h, { stil: 1, cerceve: K.dog, sove: K.duvar, sadeCam: true, o: 0.055 }); if (!B.mobil) cubuk(B, F, s - w / 2 + 0.04, s + w / 2 - 0.04, y + h * 0.63, y + h * 0.63 + 0.07, K.dog, 0.062); }
// orta kayıtsız yüksek pencere, iki yatay kayıtlı
function yuksek(B, F, K, s, y, w, h, n = 3) { tekPencere(B, F, s, y, w, h, { stil: 3, cerceve: K.dog, sove: K.duvar, sadeCam: true, o: 0.055 }); if (!B.mobil) for (let i = 1; i < n; i++) cubuk(B, F, s - w / 2 + 0.04, s + w / 2 - 0.04, y + (h * i) / n - 0.035, y + (h * i) / n + 0.035, K.dog, 0.062); }
const alin = (B, a, b, y, renk, d) => { const F = yz(a, b, d); parca(B, F, 0, F.L, y - 0.24, y, renk, 0, TIP.METAL); };
const sira = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// araziye oturan parke döşeme
function parke(B, W, [u0, v0, u1, v1], renk, e = 0.05) { const n = Math.max(1, Math.round((v1 - v0) / (B.mobil ? 12 : 5))), m = Math.max(1, Math.round((u1 - u0) / (B.mobil ? 24 : 8))), q = (i, j) => { const w = W(u0 + ((u1 - u0) * i) / m, v0 + ((v1 - v0) * j) / n); return [w[0], B.Y(...w) + e, w[1]]; }; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) duzlem(B, [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], renk, UST, TIP.BRIKET); }
// yaprak biçimli beyaz başlı bahçe lambası (ga-022, ga-036)
function direk(B, W, u, v, d) {
  const p = W(u, v), y = B.Y(...p), U = [W.U[0] * d, W.U[1] * d], q = (a, h, t = 0) => [p[0] + U[0] * a - U[1] * t, y + h, p[1] + U[1] * a + U[0] * t]; B.boru([p[0], y - 0.3, p[1]], [p[0], y + 3.3, p[1]], 0.085, '#dcd7c6', { m: B.mobil ? 4 : 8, uc: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); B.lamba.push(q(0.5, 3.5)); if (B.mobil) { for (const s of [1, -1]) B.A.cok([[-0.2, 3.3, 0], [0.1, 3.6, 0.15], [0.62, 4.2, 0], [0.1, 3.6, -0.15]].map(([a, h, t]) => q(a, h, t)), '#e4e4e0', [0, s, 0]); return; }
  B.boru(q(0, 3.3), q(-0.16, 3.62), 0.035, '#e8e8e4', { m: 5 }); B.boru(q(-0.16, 3.62), q(-0.05, 3.95), 0.035, '#e8e8e4', { m: 5 }); const N = [[-0.2, 3.78, 0], [0, 3.8, 0.17], [0.32, 3.98, 0.17], [0.62, 4.28, 0], [0.32, 3.98, -0.17], [0, 3.8, -0.17]]; B.A.cok(N.map(([a, h, t]) => q(a, h + 0.05, t)), '#eeeeea', UST); B.A.cok(N.map(([a, h, t]) => q(a, h, t)), '#d9dad6', ALT, { gece: [3, 0.8] }); B.A.cok(N.map(([a, h, t]) => q(0.2 + (a - 0.2) * 0.5, 3.93 + (h - 3.95) * 0.5 - 0.02, t * 0.55)), '#55565a', ALT, { gece: [3, 0.9] });
}
function bank(B, W, u, v) { const y = B.Y(...W(u, v)); for (const s of [-0.7, 0.7]) B.kutu(...W(u + s, v), 0.04, 0.24, y, y + 0.42, '#2d3130', { U: W.U, ust: false }); B.kutu(...W(u, v + 0.02), 0.85, 0.2, y + 0.42, y + 0.47, '#4a5145', { U: W.U, alt: true }); B.kutu(...W(u, v - 0.22), 0.85, 0.025, y + 0.55, y + 0.86, '#4a5145', { U: W.U }); B.engel.push([...W(u - 0.8, v), ...W(u + 0.8, v), 0.22]); }

// ================= gövde =================
// duvarlar, kaide, karo derzleri, çatı ve giriş çıkmalarının küçük çatıları; yüzleri adıyla döndürür
function govde(B, K, G, y) {
  const L = duvarlar(B, K.cz.map(([u, v]) => K.W(u, v)), y(0), K.sac, K.duvar, { borusuz: true }), [u0, u1] = K.u, [v0, v1] = K.v, T = 0.9, g = (v1 - v0) / 2 + T, yuk = 3.6, eg = yuk / g; L.forEach((F, i) => { F.ad = K.cz[i][2]; });
  kirma(B, K.W, [u0, v0, u1, v1], y(K.sac), T, yuk, K.dam, K.alin, K.tavan);
  for (const m of K.c ?? []) { const e = K.cy + T, vf = v1 + K.ct + T, h = e * eg, q = (u, v, t) => { const w = K.W(u, v); return [w[0], y(K.sac) + t, w[1]]; }, vb = v1 + T, dam = (N) => cokgen(B, N, K.dam, UST, TIP.SAC);
    dam([q(m - e, vf, 0), q(m + e, vf, 0), q(m, vf - e, h)]); for (const s of [-1, 1]) { dam([q(m + s * e, vf, 0), q(m, vf - e, h), q(m, vb - e, h), q(m + s * e, vb, 0)]); alin(B, K.W(m + s * e, vf), K.W(m + s * e, vb), y(K.sac), K.alin, K.W.U.map((k) => k * s)); }
    alin(B, K.W(m - e, vf), K.W(m + e, vf), y(K.sac), K.alin, K.W.V); cokgen(B, [q(m - e, vf, -0.24), q(m + e, vf, -0.24), q(m + e, vb, -0.24), q(m - e, vb, -0.24)], K.tavan, ALT, TIP.PVC); }
  if (K.kaide) for (const F of L) { const dip = Math.min(...[0, 0.5, 1].map((t) => { const p = F.P(F.L * t, 0); return B.Y(p[0], p[2]); })) - 0.6; parca(B, F, 0, F.L, dip, y(K.kaide), K.kai, 0.05); if (!B.mobil && F.L > 3) cokgen(B, [F.P(0, y(K.kaide), 0), F.P(F.L, y(K.kaide), 0), F.P(F.L, y(K.kaide), 0.05), F.P(0, y(K.kaide), 0.05)], K.kai, UST); }
  return Object.assign(L, { tur: (ad) => L.filter((F) => F.ad === ad) });
}
// karo kaplamanın derzleri: du × dh metre
function karo(B, L, K, y, du, dh, en = 0.018) { if (B.mobil) return; for (const F of L) { if (F.L < 1) continue; for (let h = K.kaide + dh; h < K.sac - 0.3; h += dh) parca(B, F, 0, F.L, y(h), y(h + en), K.karo, 0.014); const n = Math.round(F.L / du); for (let k = 1; k < n; k++) parca(B, F, (F.L * k) / n - en / 2, (F.L * k) / n + en / 2, y(K.kaide), y(K.sac - 0.24), K.karo, 0.014); } }

// ================= giriş: sahanlık, merdiven, iki çiçeklik, dönen rampa =================
const M0 = -3.8, M1 = -0.2; // merdivenin iki yanı (p)
function giris(B, K, X, y, i) {
  const ince = !B.mobil, FL = K.FL, KREM = K.kremi ?? '#c6bba7', n = [...X.V], q = (p, r, h) => { const w = X(p, r); return [w[0], h, w[1]]; }, at = Math.min(B.Y(...X(M0, 5.2)), B.Y(...X(M1, 5.2))) + 0.01, dip = (p, r) => B.Y(...X(p, r)) - 0.4, P1 = K.cy;
  cokgen(B, [q(M0, 0, y(FL)), q(P1, 0, y(FL)), q(P1, 3.2, y(FL)), q(M0, 3.2, y(FL))], '#c3baa8', UST, TIP.MERMER); yuruAlan(B, X, [M0, -0.05, P1 + 0.3, 3.2], y(FL)); const M = merdiven(B, X, { u0: M0, u1: M1, v0: 3.2, ust: y(FL), alt: at, bas: 0.3, renk: TAS, alin: '#b0a48f' }); K.uc = 3.2 + (M.n - 1) * 0.3;
  // çiçeklikler: karo kaplı duvar, üstünde toprak ve çim
  const yk = y(FL + 0.45), duv = (a, b, d) => { const F = yz(X(...a), X(...b), d); parca(B, F, 0, F.L, Math.min(dip(...a), dip(...b)), yk, KREM, 0); if (ince) for (let s = 0.9; s < F.L - 0.3; s += 0.9) parca(B, F, s - 0.008, s + 0.008, y(0.1), yk - 0.05, '#a99f8a', 0.006); B.engel.push([...X(...a), ...X(...b), 0.06]); return F; }, U = X.U, UT = U.map((k) => -k), VT = n.map((k) => -k);
  const ust = (N) => { cokgen(B, N.map(([p, r]) => q(p, r, yk)), ince ? '#cbc1ad' : '#878b62', UST); const m = N.reduce((t, p) => [t[0] + p[0] / N.length, t[1] + p[1] / N.length], [0, 0]); if (ince) cokgen(B, N.map(([p, r]) => { const l = Math.hypot(p - m[0], r - m[1]), k = 1 - 0.24 / l; return q(m[0] + (p - m[0]) * k, m[1] + (r - m[1]) * k, yk + 0.012); }), '#7f8557', UST); };
  const A = [[-6.2, -K.ct], [-6.2, 5], [M0, 5], [M0, 0], [-P1, 0], [-P1, -K.ct]]; duv(A[0], A[1], UT); const S2 = duv(A[1], A[2], n); duv([M0, 0], [M0, 5], U); ust([[-6.2, -K.ct], [-6.2, 5], [M0, 5], [M0, 0], [-P1, 0]].slice(0, 5));
  const yay = sira(ince ? 9 : 5, (k) => { const a = Math.PI / 2 - (Math.PI * k) / (ince ? 8 : 4); return [YX + RI * Math.cos(a), YQ + RI * Math.sin(a)]; }), S3 = duv([M1, YQ + RI], [YX, YQ + RI], n); duv([M1, 3.2], [M1, YQ + RI], UT); duv([M1, 3.2], [P1, 3.2], VT); duv([P1, 3.2], [P1, YQ - RI], UT); duv([P1, YQ - RI], [YX, YQ - RI], VT);
  for (let k = 1; k < yay.length; k++) { const a = yay[k - 1], b = yay[k]; duv(a, b, [U[0] * ((a[0] + b[0]) / 2 - YX) + n[0] * ((a[1] + b[1]) / 2 - YQ), U[1] * ((a[0] + b[0]) / 2 - YX) + n[1] * ((a[1] + b[1]) / 2 - YQ)]); }
  ust([[M1, 3.2], [M1, YQ + RI], [P1, YQ + RI], [P1, 3.2]]); ust([[P1, YQ - RI], [P1, YQ + RI], ...yay]);
  // rampa: önde rampaya paralel çıkar, yarım daire döner, sahanlığa bağlanır
  const p0 = 0.6, RM = (RI + RO) / 2, L1 = YX - p0, L2 = Math.PI * RM, L3 = YX - P1, LT = L1 + L2 + L3, g0 = B.Y(...X(p0, YQ + RM)) + 0.03, kot = (t) => g0 + (y(FL) - g0) * Math.min(1, Math.max(0, t / LT)), m = ince ? 12 : 6;
  const S = [[p0, YQ + RI, p0, YQ + RO, 0], ...sira(m + 1, (k) => { const a = Math.PI / 2 - (Math.PI * k) / m, c = Math.cos(a), s = Math.sin(a); return [YX + RI * c, YQ + RI * s, YX + RO * c, YQ + RO * s, L1 + (L2 * k) / m]; }), [P1, YQ - RI, P1, YQ - RO, LT]].map(([a, b, c, d, t]) => ({ i: [a, b], d: [c, d], y: kot(t) }));
  for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k]; B.A.cok([q(...a.i, a.y), q(...b.i, b.y), q(...b.d, b.y), q(...a.d, a.y)], '#b5aea2', UST); const o = [(a.d[0] + b.d[0] - a.i[0] - b.i[0]) / 2, (a.d[1] + b.d[1] - a.i[1] - b.i[1]) / 2], dis = [U[0] * o[0] + n[0] * o[1], 0, U[1] * o[0] + n[1] * o[1]];
    B.A.cok([q(...a.d, dip(...a.d)), q(...b.d, dip(...b.d)), q(...b.d, b.y + 0.14), q(...a.d, a.y + 0.14)], KREM, dis); if (ince) { const e = (s, h) => { const f = 1 - 0.14 / (RO - RI); return q(s.i[0] + (s.d[0] - s.i[0]) * f, s.i[1] + (s.d[1] - s.i[1]) * f, h); }; B.A.cok([e(a, a.y - 0.05), e(b, b.y - 0.05), e(b, b.y + 0.14), e(a, a.y + 0.14)], KREM, dis.map((v) => -v)); B.A.cok([q(...a.d, a.y + 0.14), q(...b.d, b.y + 0.14), e(b, b.y + 0.14), e(a, a.y + 0.14)], '#ddd4c1', UST); } }
  const ko = S.map((s) => q(s.i[0] + (s.d[0] - s.i[0]) * 0.96, s.i[1] + (s.d[1] - s.i[1]) * 0.96, s.y + 0.14)); korkuluk(B, ko, { renk: '#e4e4e0', h: 0.85, adim: 1.5, bar: ince ? [0.4, 0.7, 1] : [1] });
  { const O = X(0, 0), f = (x, z) => { const dx = x - O[0], dz = z - O[1], p = dx * U[0] + dz * U[1], r = dx * n[0] + dz * n[1]; if (p <= YX) { const t = r - YQ; if (t > RI && t < RO && p > p0 - 0.02) return kot(p - p0); if (-t > RI && -t < RO && p > P1 - 0.02) return kot(L1 + L2 + YX - p); return null; } const h = Math.hypot(p - YX, r - YQ); return h > RI && h < RO ? kot(L1 + (Math.PI / 2 - Math.atan2(r - YQ, p - YX)) * RM) : null; }; f.yer = S.map((s) => X((s.i[0] + s.d[0]) / 2, (s.i[1] + s.d[1]) / 2)); B.yuru.push(f); }
  // giriş yolu: merdiven ve rampa ayağından yola
  const [a, b] = K.yol, ve = K.yv[i] - X.v1, uc = K === SPOR ? ve : ve - 4.6; parke(B, X, [-4.4, K.uc - 0.3, 0.55, YQ + RO + 0.1], K.PARKE); parke(B, X, [a, YQ + RO + 0.05, b, uc], K.PARKE);
  if (ince) for (const s of [a, b]) B.kutu(...X(s, (YQ + RO + uc) / 2), 0.07, (uc - YQ - RO) / 2, Math.min(dip(s, YQ + RO), dip(s, uc)) + 0.2, Math.max(B.Y(...X(s, YQ + RO)), B.Y(...X(s, uc))) + 0.1, '#cfc6b4', { U });
  if (K !== SPOR) rampa(B, X, [a, b, ve + 0.45, ve - 0.4, ve - 5], 0.4, '#aaa296'); direk(B, X, b + 0.8, 13.6, -1); if (ince) direk(B, X, a - 0.8, 17.5, 1);
  return { S2, S3, yk, q };
}
// kavisli açık renk saçak (iki fakültede de aynı): ortası kalkık, telle duvara asılı
function kavisli(B, X, y0, { yar = 4.35, der = 2.4, yuk = 0.6 } = {}) {
  const n = B.mobil ? 4 : 12, R = '#e4ddcb', q = (p, r, h) => { const w = X(p, r); return [w[0], y0 + h, w[1]]; }, H = (p) => yuk * (1 - (p / yar) ** 2); for (let k = 0; k < n; k++) { const a = -yar + (2 * yar * k) / n, b = -yar + (2 * yar * (k + 1)) / n; cokgen(B, [q(a, 0, H(a) + 0.2), q(b, 0, H(b) + 0.2), q(b, der, H(b)), q(a, der, H(a))], R, UST, TIP.PVC); cokgen(B, [q(a, 0, H(a) + 0.02), q(b, 0, H(b) + 0.02), q(b, der, H(b) - 0.2), q(a, der, H(a) - 0.2)], '#cfc7b3', ALT, TIP.PVC); cokgen(B, [q(a, der, H(a) - 0.2), q(b, der, H(b) - 0.2), q(b, der, H(b)), q(a, der, H(a))], R, [X.V[0], 0, X.V[1]], TIP.PVC); }
  for (const s of [-1, 1]) { cokgen(B, [q(s * yar, 0, 0), q(s * yar, der, -0.2), q(s * yar, der, 0), q(s * yar, 0, 0.2)], R, [X.U[0] * s, 0, X.U[1] * s], TIP.PVC); if (!B.mobil) for (const [p, h] of [[3.75, 1.3], [3.75, 0.95]]) B.boru(q(s * p, 0.03, h), q(s * (p + 0.1), der * (h > 1 ? 0.9 : 0.45), H(p) + 0.05), 0.014, '#8b8a86', { m: 3 }); }
  B.lamba.push(q(0, 1.2, -0.1));
}
// uç, orta ve arka bölümlerin pencere yerleri (yüz boyunca m); uçtakiler dış köşeden, 'on1' ve 'ark1' aynalanır
const UCP = [2.1, 4.6, 7.1, 10.2, 12.7, 15.2], ORTAP = [1.2, 3.75, 6.35, 9.5, 12.05, 14.75, 20.15, 22.85, 25.4, 28.55, 31.15, 33.7], ARKP = [1.6, 4.1, 6.7, 11.1, 15.9], ARKO = sira(4, (g) => [0, 1, 2].map((k) => 2.05 + g * 8.9 + k * 2.55)).flat();
function eskiTip(B, K, L, y) { // Fen-Edebiyat ile İktisadi: karo kaplama, üçlü pencere kümeleri
  const kat = sira(K.kat, (k) => K.alt + k * K.kh), koy = (F, S, h = kat) => { for (const s of S) for (const a of h) pencere(B, F, K, s, y(a)); }, ay = (F, S) => S.map((s) => F.L - s);
  for (const F of L.tur('on0')) koy(F, UCP); for (const F of L.tur('on1')) koy(F, ay(F, UCP)); for (const F of L.tur('orta')) koy(F, ORTAP.map((s) => (s * F.L) / 34.9)); for (const F of L.tur('arkorta')) { const e = (F.L - 35.6 + 0.4) / 2; koy(F, ARKO.map((s) => s + e)); }
  for (const F of L.tur('ark0')) koy(F, K === IIBF ? [1.9, 4.5, 7.1, 10.4, 13, 15.6] : ARKP); for (const F of L.tur('ark1')) koy(F, ay(F, ARKP));
  for (const F of L.tur('gir')) for (let k = 0; k < K.kat - 1; k++) for (const s of K === IIBF ? [2.3, 5] : [2.4]) pencere(B, F, K, s, y(K.alt + (k + 0.5) * K.kh), K.w, 1.65); // merdiven sahanlıkları: iki kat arası
  const p = K.W(0, K.v[1] + 0.09); B.boru([p[0], y(0.1), p[1]], [p[0], y(K.sac - 0.2), p[1]], 0.055, '#e9e8e4', { m: B.mobil ? 3 : 6 }); if (!B.mobil) for (const s of [K.u[0] + 0.3, K.u[1] - 0.3]) { const r = K.W(s, K.v[1] + 0.09); B.boru([r[0], y(0.1), r[1]], [r[0], y(K.sac - 0.2), r[1]], 0.05, '#cfcbc3', { m: 5 }); }
}
function kapiTakimi(B, K, F, y) { // ortada açık renk kapı ve üst camı, iki yanında dar pencere
  const s = F.L / 2; camKapi(B, F, s - 0.89, s + 0.89, y(K.FL), y(K.FL + 2.65), { cerceve: '#dcd6c8', kanat: 0.89 }); if (!B.mobil) cubuk(B, F, s - 0.86, s + 0.86, y(K.FL + 2.12), y(K.FL + 2.22), '#dcd6c8', 0.075); for (const e of [-2.35, 2.35]) yuksek(B, F, K, s + e, y(K.FL + 0.2), 1.05, 2.45);
}

// ================= Fen-Edebiyat Fakültesi =================
function fen(B) {
  const K = FEN, G = zeminKot(B, K), y = (h) => G + h, L = govde(B, K, G, y); eskiTip(B, K, L, y); karo(B, L, K, y, 0.9, 0.56);
  for (const F of L.tur('uc')) for (let k = 0; k < 4; k++) for (const s of [4.3, 7.3, 10.75, 14.2, 17.2]) pencere(B, F, K, s, y(K.alt + k * K.kh), s === 10.75 ? 1.8 : K.w);
  K.X.forEach((X, i) => { giris(B, K, X, y, i); const F = L.tur('cikma' + i)[0], s = F.L / 2; kavisli(B, X, y(3.95)); kapiTakimi(B, K, F, y);
    if (i) for (let k = 1; k < 4; k++) for (const e of [-2.15, 2.15]) pencere(B, F, K, s + e, y(K.alt + k * K.kh)); else { for (const e of [-2.2, 2.2]) pencere(B, F, K, s + e, y(K.alt + 3 * K.kh)); for (const k of [1, 2]) pencere(B, F, K, s, y(K.alt + k * K.kh - 0.2), 1.8, 2.05); } });
  { const [a] = K.u, P = [[a - 3.4, K.v[0] - 2], [a - 0.9, K.v[0] - 2], [a - 0.9, K.v[1] + 2.4], [a - 3.4, K.v[1] + 2.4]]; parke(B, K.W, [P[0][0], P[0][1], P[1][0], P[2][1]], '#b98d7e'); } // batı ucundaki pembe parke
  const F = L.tur('orta')[0], m = 0 - (K.c[0] + K.cy), R = '#6b6461'; // gri kutu harf, iniş borusunun iki yanında (ga-047)
  yaziKoy(F, 'FEN EDEBİYAT', m - 8, m + 0.6, y(11.02), 0.6, R); yaziKoy(F, 'FAKÜLTESİ', m + 1.9, m + 7.9, y(11.02), 0.6, R); yaziKoy(F, '2007', m + 6.4, m + 7.8, y(10.6), 0.27, R); daireKoy(F, m, y(12.35), 0.55);
  K.LADIN.forEach(([u, v, h]) => ladin(B, K.W(u, v), h));
}

// ================= İktisadi ve İdari Bilimler Fakültesi =================
function iibf(B) {
  const K = IIBF, G = zeminKot(B, K), y = (h) => G + h, L = govde(B, K, G, y); eskiTip(B, K, L, y); karo(B, L, K, y, 0.9, 0.585);
  for (const F of L.tur('uc')) { for (let k = 0; k < 3; k++) for (const s of [2.1, 4.9, 7.7, 14.6, 17.4, 20.1]) pencere(B, F, K, s, y(K.alt + k * K.kh)); const s = 11.2; yuksek(B, F, K, s, y(7), 1.05, 2.45); if (F === L.tur('uc')[0]) { camKapi(B, F, s - 0.89, s + 0.89, y(0.9), y(3.55), { cerceve: '#dcd6c8', kanat: 0.89 }); kutu(B, K.W, [K.u[1], -1.6, K.u[1] + 1.5, 1.1], G - 0.6, y(0.55), TAS[0]); kutu(B, K.W, [K.u[1], -1.3, K.u[1] + 1.2, 0.8], y(0.5), y(0.88), TAS[1]); } else pencere(B, F, K, s, y(K.alt)); }
  const LV = K.X.map((X, i) => { const Gi = giris(B, K, X, y, i), F = L.tur('cikma' + i)[0], s = F.L / 2, a = i ? 1 : -1; kavisli(B, X, y(3.72)); kapiTakimi(B, K, F, y); for (const [e, w] of [[-2.35 * a, 1.1], [0, 1.76], [2.35 * a, 1.1]]) yuksek(B, F, K, s + e, y(4.38), w, 2.78); return Gi; });
  parke(B, K.W, [K.u[0] - 0.6, K.v[1] + 0.1, K.c[0] - K.cy - 5.4, K.v[1] + 2.5], '#b58c80'); parke(B, K.W, [K.c[0] + 6.3, K.v[1] + 0.1, K.c[1] - 6.3, K.v[1] + 2.5], '#b58c80'); parke(B, K.W, [K.c[1] + K.cy + 5.4, K.v[1] + 0.1, K.u[1] + 0.6, K.v[1] + 2.5], '#b58c80'); // duvar dibindeki pembe parke
  const F = L.tur('orta')[0], m = 0 - (K.c[0] + K.cy), S = '#231f1e'; yaziKoy(F, 'İKTİSADİ VE İDARİ', m - 11.6, m - 1.05, y(7.42), 0.72, S); yaziKoy(F, 'BİLİMLER FAKÜLTESİ', m - 0.35, m + 11.6, y(7.42), 0.72, S); daireKoy(F, m, y(9.25), 0.55);
  // kuzey ucundaki bölümde yüksekokulun adı (ga-022…024; kesinliği B, tek satırla kalkar)
  { const T = L.tur('on1')[0]; yaziKoy(T, 'TURİZM İŞLETMECİLİĞİ VE OTELCİLİK YÜKSEKOKULU', 1.45, 15.6, y(7.5), 0.42, S); daireKoy(T, 8.35, y(8.95), 0.52); }
  // çiçeklik duvarlarındaki gri levhalar: sağ girişte DEKANLIK, sol girişte fakültenin İngilizce adı
  const lev = (F2, a, b, yk, satir) => LEV.push({ F: F2, s: [a, b], y: [yk - 0.72, yk - 0.1], o: 0.03, px: [512, 128], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#b9babc', 0, 0, w, h); satir.forEach((t, k) => harf(g, t, 14, (h * (k + 0.5)) / satir.length, (h / satir.length) * 0.62, '#2b2f35', w - 28)); } });
  lev(LV[1].S3, 0.25, 2.85, LV[1].yk, ['DEKANLIK']); { const F2 = LV[0].S2; lev(F2, F2.L - 2.3, F2.L - 0.1, LV[0].yk, ['FACULTY OF ECONOMICS', 'AND ADMINISTRATIVE SCIENCES']); }
  K.LADIN.forEach(([u, v, h]) => ladin(B, K.W(u, v), h));
}

// ================= Spor Bilimleri ile Yabancı Diller; aynı tipteki adsız yapı =================
const EN = 0.37, PAYK = 0.05; // renkli kuşağın eni, pencereden uzaklığı
// kare dalga: xs sınırlar, ust her aralıkta kuşak üstte mi; dikmeler sınırda
function dalga(B, F, K, xs, ust, y0, y1) { const a = y0 - PAYK - EN, b = y1 + PAYK, h = EN / 2, R = K.kus; ust.forEach((u, i) => cubuk(B, F, xs[i] - h, xs[i + 1] + h, u ? b : a, (u ? b : a) + EN, R, 0.08)); xs.forEach((x, i) => { if (i && i < ust.length && ust[i] === ust[i - 1]) return; cubuk(B, F, x - h, x + h, a + (i < ust.length && !ust[i] || (i && !ust[i - 1]) ? EN : 0), b + ((i < ust.length && ust[i]) || (i && ust[i - 1]) ? 0 : EN * 0), R, 0.08); }); }
function kare(B, F, K, a, b, y0, y1) { const R = K.kus, t = y1 + PAYK, d = y0 - PAYK - EN; cubuk(B, F, a, b, t, t + EN, R, 0.08); cubuk(B, F, a, b, d, d + EN, R, 0.08); cubuk(B, F, a, a + EN * 0.8, d + EN, t, R, 0.08); cubuk(B, F, b - EN * 0.8, b, d + EN, t, R, 0.08); }
function yeniTip(B, K, L, y) {
  const kat = [0, 1, 2].map((k) => K.alt + k * K.kh), koy = (F, S) => { (F.pen ??= []).push(...S); for (const s of S) for (const a of kat) pencere(B, F, K, s, y(a)); }, uclu = (F, M, dikme) => { for (const m of M) { koy(F, [m - 2.55, m, m + 2.55]); for (const a of kat) kare(B, F, K, m - 3.5, m + 3.5, y(a), y(a + K.h)); } if (dikme) { const [a, b] = M.map((m, i) => (i ? m - 3.5 : m + 3.5 - EN * 0.8)).sort((p, q) => p - q); for (const s of [a, b]) cubuk(B, F, s, s + EN * 0.8, y(K.alt - EN), y(kat[2] + K.h), K.kus, 0.075); } };
  for (const F of L.tur('on0')) uclu(F, [F.L - 12.6, F.L - 4], true); for (const F of L.tur('on1')) uclu(F, [4, 12.6], true);
  { const F = L.tur('orta')[0], g = F.L / 5, W = sira(15, (i) => g * (Math.floor(i / 3) + 0.5) + ((i % 3) - 1) * 2.55); koy(F, W);
    if (K === SPOR) { const xs = sira(6, (i) => (i === 0 ? 0.5 : i === 5 ? F.L - 0.5 : g * i)); dalga(B, F, K, xs, [0, 1, 0, 1, 0], y(kat[2]), y(kat[2] + K.h)); dalga(B, F, K, xs, [1, 0, 1, 0, 1], y(kat[1]), y(kat[1] + K.h)); const x0 = [0.5, ...W.slice(1).map((s, i) => (s + W[i]) / 2), F.L - 0.5]; dalga(B, F, K, x0, W.map((_, i) => i % 2), y(kat[0]), y(kat[0] + K.h)); }
    else for (let k = 0; k < 5; k++) for (const a of kat) kare(B, F, K, g * (k + 0.5) - 3.5, g * (k + 0.5) + 3.5, y(a), y(a + K.h)); }
  // arka yüz: uçlarda dönüşlü kuşak, ortada 4, 2, 3, 3, 3 pencerelik çerçeveler
  for (const [ad, t] of [['ark0', 0], ['ark1', 1]]) for (const F of L.tur(ad)) { const m = (s) => (t ? F.L - s : s); koy(F, [1.55, 7.35, 10.1, 15.8].map(m)); [[0, 1], [0, 1], [1, 0]].forEach((u, k) => { const xs = [0.7, 8.7, 16.65].map(m); dalga(B, F, K, t ? xs.reverse() : xs, t ? [...u].reverse() : u, y(kat[k]), y(kat[k] + K.h)); }); }
  for (const F of L.tur('arkorta')) { const e = (F.L - 42) / 2; for (const S of [[1.7, 4.55, 7.3, 10.05], [12.7, 15.5], [18.1, 20.95, 23.8], [27, 29.8, 32.6], [35.2, 38, 40.8]]) { koy(F, S.map((s) => s + e)); for (const a of kat) kare(B, F, K, S[0] + e - 0.95, S.at(-1) + e + 0.95, y(a), y(a + K.h)); } }
  for (const F of L.tur('gir')) for (const k of [0.5, 1.5]) pencere(B, F, K, F.L / 2, y(K.alt + k * K.kh), 1.7, 1.65);
  for (const F of L.tur('uc')) { uclu(F, [4.6, F.L - 4.6]); koy(F, [F.L / 2]); }
  // kaplamanın derzleri: pencere sıralarının altında ve üstünde yatay, ayaklarda dikey
  if (!B.mobil) for (const F of L) { if (F.L < 3) continue; const en = 0.024, yat = (h) => parca(B, F, 0, F.L, y(h), y(h + en), K.karo, 0.014); for (const a of kat) { yat(a - 0.46); yat(a + K.h + 0.46); } const dik = (s, h0, h1) => { if (s > 0.2 && s < F.L - 0.2) parca(B, F, s - en / 2, s + en / 2, y(h0), y(h1), K.karo, 0.014); }, n = Math.round(F.L / 2.1); for (const [i, a] of kat.entries()) { if (F.pen) for (const s of F.pen) for (const e of [-0.92, 0.92]) dik(s + e, a - 0.46, a + K.h + 0.46); else for (let k = 1; k < n; k++) dik(((k + (i % 2) * 0.4) * F.L) / n, a - 0.46, a + K.h + 0.46); for (let k = 1; k < n; k++) dik(((k - 0.5) * F.L) / n, Math.max(K.kaide, a - 1.19), a - 0.46); } }
  // girişler: ortada tek cam sütunu, önünde koyu ayaklı düz damlı revak
  K.X.forEach((X, i) => { giris(B, K, X, y, i); const F = L.tur('cikma' + i)[0], s = F.L / 2, KOYU = K === SPOR ? '#403d40' : '#4b4546', ys = y(4.05); pencere(B, F, K, s, y(8.7), 2.2, 1.75); parca(B, F, s - 1.1, s + 1.1, y(7.35), y(8.66), '#cfd2d2', 0.03, TIP.PVC); yuksek(B, F, { dog: K === SPOR ? '#33559b' : K.dog, duvar: K.duvar }, s, y(4.55), 2.2, 2.78);
    camKapi(B, F, s - 1.8, s + 1.8, y(K.FL), y(K.FL + 2.45), { cerceve: K === SPOR ? '#dcd6c8' : '#6e3f30', kanat: 0.9 }); if (!B.mobil) cubuk(B, F, s - 1.77, s + 1.77, y(K.FL + 2.0), y(K.FL + 2.1), K === SPOR ? '#dcd6c8' : '#6e3f30', 0.075);
    const R = (p0, q0, p1, q1) => [K.c[i] + Math.min(X.s * p0, X.s * p1), X.v1 + q0, K.c[i] + Math.max(X.s * p0, X.s * p1), X.v1 + q1]; kutu(B, K.W, R(-3.75, 0, 3.75, 3.3), ys, ys + 0.42, KOYU, { alt: '#8d8782' }); for (const p of [-3.45, 3.45]) for (const q of [2.9, 0.3]) { kutu(B, K.W, R(p - 0.25, q - 0.25, p + 0.25, q + 0.25), y(K.FL - 0.1), ys, KOYU, { ust: null }); B.engel.push([...X(p, q), ...X(p, q + 0.01), 0.27]); } B.lamba.push([X(0, 1.6)[0], ys - 0.1, X(0, 1.6)[1]]); });
  K.LADIN.forEach(([u, v, h]) => ladin(B, K.W(u, v), h));
}
function spor(B) {
  const K = SPOR, G = zeminKot(B, K), y = (h) => G + h, L = govde(B, K, G, y); yeniTip(B, K, L, y); const F = L.tur('orta')[0], m = F.L / 2, R = '#36438f';
  yaziKoy(F, 'SPOR BİLİMLERİ FAKÜLTESİ', m - 7.6, m + 7.9, y(7.66), 0.56, R, SERIF); daireKoy(F, m - 8.5, y(7.98), 0.42); yaziKoy(F, 'YABANCI DİLLER YÜKSEKOKULU', m - 9.1, m + 9.1, y(4.46), 0.56, R, SERIF);
  const [a, b, c, d] = K.OTOPARK; B.yama(dunya(K.W, [a, b, c, d - 0.8]), 0.045, '#a39c90', { adim: B.mobil ? 20 : 9 }); rampa(B, K.W, [a, c, d + 0.25, d - 0.5, d - 5], 0.4, '#9d978b'); // girişlerin önündeki park yeri, yola eğimle çıkar
  if (!B.mobil) for (let u = a + 6; u < c - 5; u += 2.6) if (Math.abs(u) < 19) { const P = [[u, b + 0.3], [u + 0.1, b + 0.3], [u + 0.1, b + 5], [u, b + 5]].map((p) => K.W(...p)); B.A.cok(P.map((p) => [p[0], B.Y(...p) + 0.075, p[1]]), '#d8d4ca', UST); }
}
function adsiz(B) { const K = ADSIZ, G = zeminKot(B, K), y = (h) => G + h, L = govde(B, K, G, y); yeniTip(B, K, L, y); }

// ================= Enstitüler =================
const AO = [3.175, 7.325, 11.475, 15.625, 19.775, 23.925]; // ön yüzdeki koyu taş ayakların ortası (|u|)
function enstitu(B) {
  const K = ENST, W = K.W, G = zeminKot(B, K), y = (h) => G + h, ince = !B.mobil, L = govde(B, K, G, y), [u0, u1] = K.u, [v0, v1] = K.v, FL = 0.32, DIP = G - 0.7, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  // ayaklar: duvardan 0,28 m öne çıkar, saçağa kadar
  const ay = (r, h = K.sac - 0.24) => { const D = kutu(B, W, r, DIP, y(h), K.ayak, { ust: null }); if (ince) for (const F of D) { if (F.L < 0.5) continue; for (let k = 0, h0 = 0.55; h0 < h - 0.4; k++, h0 += 0.62) { parca(B, F, 0, F.L, y(h0), y(h0 + 0.014), '#4f4541', 0.006); if ((k * 7 + Math.round(F.a[0] * 3)) % 4 === 0) parca(B, F, 0, F.L, y(h0 + 0.014), y(Math.min(h, h0 + 0.62)), k % 3 ? '#877a71' : '#70645d', 0.004); } } }, o = 0.28, e = 0.475;
  for (const s of [-1, 1]) for (const u of AO.slice(1, -1)) { ay([s * u - e, v1, s * u + e, v1 + o]); ay([s * u - e, v0 - o, s * u + e, v0]); } for (const s of [-1, 1]) ay([s * AO[0] - e, v0 - o, s * AO[0] + e, v0]);
  const VA = sira(4, (i) => v0 + e + ((v1 - v0 - 2 * e) * (i + 1)) / 5); for (const v of VA) { ay([u1, v - e, u1 + o, v + e]); ay([u0 - o, v - e, u0, v + e]); } for (const a of [u0 - o, u1 - 2 * e]) for (const b of [v0 - o, v1 - 2 * e]) ay([a, b, a + 2 * e + o, b + 2 * e + o]);
  // pencereler: her gözde iki, ortada üç; en üst kat yuvarlak kemerli
  const pen = (F, s) => { for (const k of [0, 1]) pencere(B, F, K, s, y(K.alt + k * K.kh)); ustP(F, s); }, ustP = (F, s) => { const a = K.alt + 2 * K.kh, N = kemer(s - 0.43, s + 0.43, y(a), y(a + 1.08), 0.43, { n: ince ? 5 : 2 }); tekPencere(B, F, s, y(a), 0.86, 1.51, { stil: 1, cerceve: K.dog, sove: K.duvar, N, o: 0.055 }); if (ince) cubuk(B, F, s - 0.4, s + 0.4, y(a + 0.98), y(a + 1.05), K.dog, 0.062); };
  const goz = (F, b0, en) => { pen(F, b0 + en / 2 - 0.725); pen(F, b0 + en / 2 + 0.725); }, on = (F, uSol, yon) => { for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { const m = s * (AO[i] + AO[i - 1]) / 2, t = (m - uSol) * yon; if (t > 0 && t < F.L) goz(F, t - 1.6, 3.2); } };
  on(L.tur('on0')[0], u0, 1); on(L.tur('on1')[0], 2.65, 1); { const F = L.tur('arka')[0]; on(F, u1, -1); for (const d of [-1.9, 0, 1.9]) { pencere(B, F, K, F.L / 2 + d, y(K.alt + K.kh)); ustP(F, F.L / 2 + d); } camKapi(B, F, F.L / 2 - 0.92, F.L / 2 + 0.92, y(0.2), y(2.6), { cerceve: DOG, kanat: 0.92 }); }
  for (const F of L.tur('uc')) { const V = [0, ...sira(4, (i) => ((F.L - 2 * e) * (i + 1)) / 5), F.L - 2 * e]; for (let i = 0; i < 5; i++) goz(F, (V[i] + V[i + 1]) / 2 + e - 1.6, 3.2); }
  // orta göz: zemin kat içeri çekik, üstü duvarla iner
  const O = yuz(W(-2.65, v1), W(2.65, v1)); parca(B, O, 0, O.L, y(4.1), y(K.sac), K.duvar, 0); parca(B, O, 0, O.L, y(3.92), y(4.28), '#a3968b', 0.12); cokgen(B, [q(-2.65, v1 + 0.12, 3.92), q(2.65, v1 + 0.12, 3.92), q(2.65, 8.9, 3.92), q(-2.65, 8.9, 3.92)], '#8f867e', ALT); for (const d of [-1.9, 0, 1.9]) { pencere(B, O, K, O.L / 2 + d, y(K.alt + K.kh)); ustP(O, O.L / 2 + d); }
  { const F = L.tur('oyuk')[0]; parca(B, F, 0, F.L, y(2.72), y(3.92), '#968b82', 0.03); camKapi(B, F, 0.35, F.L - 0.35, y(FL), y(FL + 2.4), { cerceve: DOG, kanat: 0.92 }); if (ince) cubuk(B, F, 0.38, F.L - 0.38, y(FL + 1.86), y(FL + 1.95), K.dog, 0.075); B.lamba.push(F.P(F.L / 2, y(3.7), 0.9)); }
  // taşların tonu: blok blok koyulu açıklı kaplama
  if (ince) for (const F of [...L, O]) { if (F.L < 3) continue; const alt = F === O ? 4.4 : 0.1; for (let h = alt + 0.5; h < K.sac - 0.3; h += 0.5) parca(B, F, 0, F.L, y(h), y(h + 0.014), '#8d8177', 0.016); let t = Math.round(Math.abs(F.a[0] * 7 + F.a[1] * 13)) + 1; const rs = () => (t = (Math.imul(t, 48271) >>> 0) % 2147483647) / 2147483647; const n = Math.round(F.L * 1.7); for (let i = 0; i < n; i++) { const h = alt + 0.514 + 0.5 * Math.floor(rs() * ((K.sac - alt - 1.2) / 0.5)), s = Math.floor(rs() * (F.L - 1.3) * 2) / 2 + 0.1, w = rs() < 0.5 ? 0.62 : 1.05; parca(B, F, s, s + w, y(h), y(h + 0.486), ['#a5978b', '#c4b7aa', '#ab9c8f', '#9d8f85'][Math.floor(rs() * 4)], 0.012); } }
  // taç kapı: iki koyu ayak, aralarında yuvarlak kemer, üstünde siyah tabela
  const vk = v1 + 2.7, h1 = 9.9, KU = 9; for (const s of [-1, 1]) { ay([s > 0 ? 2.65 : -3.6, v1, s > 0 ? 3.6 : -2.65, vk], h1); B.engel.push([...W(s * 3.12, v1), ...W(s * 3.12, vk - 0.4), 0.48]); } cokgen(B, dunya(W, [-3.6, v1, 3.6, vk]).map((p) => [p[0], y(h1), p[1]]), '#8c827a', UST);
  const F = yuz(W(-2.65, vk - 0.06), W(2.65, vk - 0.06)), N = kemer(0, F.L, y(5.9), y(6.06), 2.11, { n: ince ? 10 : 4 }); kemerDelik(B, F, [0, F.L], [y(6.06), y(KU)], N, '#b5a89c'); kemerIc(B, F, N, -0.55, 0, '#a3968b'); if (ince) { const D = yuz(W(2.65, vk - 0.61), W(-2.65, vk - 0.61)); kemerDelik(B, D, [0, D.L], [y(6.06), y(KU)], kemer(0, D.L, y(5.9), y(6.06), 2.11, { n: 6 }), '#a3968b'); for (let h = 8.35; h < KU; h += 0.5) parca(B, F, 0, F.L, y(h), y(h + 0.014), '#8d8177', 0.008); }
  cokgen(B, [q(-2.65, v1, KU), q(2.65, v1, KU), q(2.65, vk - 0.06, KU), q(-2.65, vk - 0.06, KU)], '#a3968b', ALT); const T = yuz(W(-2.65, vk + 0.05), W(2.65, vk + 0.05)); parca(B, T, 0, T.L, y(KU - 0.05), y(h1), '#1d1e20', 0, TIP.PVC); cokgen(B, [T.P(0, y(KU - 0.05), 0), T.P(T.L, y(KU - 0.05), 0), T.P(T.L, y(KU - 0.05), -0.12), T.P(0, y(KU - 0.05), -0.12)], '#1d1e20', ALT, TIP.PVC);
  LEV.push({ F: T, s: [0, T.L], y: [y(KU - 0.05), y(h1)], o: 0.012, px: [1024, 182], ciz: (g, w, h) => { dolgu(g, '#1d1e20', 0, 0, w, h); harf(g, 'ENSTİTÜLER', w * 0.155, h * 0.52, h * 0.52, '#e5c25a', w * 0.69); for (const x of [0.075, 0.925]) daire(g, w * x, h / 2, h * 0.34); } });
  // eşik: iki basamak, solda küçük rampa
  const at = Math.min(B.Y(...W(-2, vk)), B.Y(...W(2, vk))) + 0.06; cokgen(B, [q(-2.65, 8.9, FL), q(2.65, 8.9, FL), q(2.65, vk - 0.5, FL), q(-2.65, vk - 0.5, FL)], '#b5aca1', UST, TIP.MERMER); yuruAlan(B, W, [-2.65, 8.85, 2.65, vk - 0.5], y(FL)); merdiven(B, W, { u0: -1.35, u1: 2.65, v0: vk - 0.5, ust: y(FL), alt: at, bas: 0.32, h: 0.14, renk: ['#b5aca1', '#aca398'], alin: '#8f867c' });
  { const a = vk - 0.5, b = a + 2.6, k = (v) => y(FL) + ((at - y(FL)) * (v - a)) / (b - a), P = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }; B.A.cok([P(-2.65, a, k(a)), P(-1.35, a, k(a)), P(-1.35, b, k(b)), P(-2.65, b, k(b))], '#a59e96', UST); for (const [u, s] of [[-2.65, -1], [-1.35, 1]]) B.A.cok([P(u, a, at - 0.3), P(u, b, at - 0.3), P(u, b, k(b)), P(u, a, k(a))], '#8f867c', [W.U[0] * s, 0, W.U[1] * s]); yuruAlan(B, W, [-2.65, a, -1.35, b], (u, v) => k(v)); }
  parke(B, W, [-3.75, vk - 0.1, 3.75, 40.3], K.PARKE); parke(B, W, [-31, -4, -26.5, 15.5], '#c2b8aa'); parke(B, W, [24.8, 11.6, 31, 15.5], '#c2b8aa');
  if (ince) for (const s of [-1, 1]) { B.kutu(...W(s * 3.85, (vk + 40.3) / 2 + 0.6), 0.08, (40.3 - vk) / 2 - 0.6, G - 0.4, Math.max(B.Y(...W(s * 3.85, vk)), B.Y(...W(s * 3.85, 40))) + 0.09, '#d0c7ba', { U: W.U }); bank(B, W, s * 5.2, v1 + 2.6); }
  for (const s of [-1, 1]) direk(B, W, s * 4.7, 16.8, -s); if (ince) for (const s of [-1, 1]) direk(B, W, s * 4.7, 30, -s); K.LADIN.forEach(([u, v, h]) => ladin(B, W(u, v), h));
}
// yapının sıfır kotu: ön yüzün dibindeki arazi (bina boyunca en çok 0,35 m oynar)
const zeminKot = (B, K) => Math.max(...(K.c ?? [0]).map((m) => B.Y(...K.W(m, K.v[1] + 4))));

// ================= duvardaki yazılar =================
// kutu harfler: saydam zeminde yalnız harf çizilir, duvarın kendi dokusu altta kalır. Yazılar yalnız karede okunan metinlerdir
const DUZ = '"Barlow SC", Arial, sans-serif', SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
function harf(g, metin, x, yo, px, renk, en, yazi = DUZ) { g.save(); g.font = `${yazi === DUZ ? 800 : 900} ${px / 0.72}px ${yazi}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = renk; let w = g.measureText(metin).width || 1; if ('letterSpacing' in g && w * 1.08 < en) { g.letterSpacing = (en / 1.08 - w) / metin.length + 'px'; w = g.measureText(metin).width || w; } g.translate(x, yo + px / 2); g.scale(en / w, 1); g.fillText(metin, 0, 0); if (yazi !== DUZ) { g.strokeStyle = renk; g.lineWidth = px * 0.055; g.lineJoin = 'round'; g.strokeText(metin, 0, 0); } g.restore(); }
const daire = (g, x, y, r) => { g.fillStyle = '#f2f1ec'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#c3ccd0'; g.lineWidth = Math.max(1, r * 0.05); g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.stroke(); };
const saydam = (g, renk, w, h) => { g.globalAlpha = 0.012; g.fillStyle = renk; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }; // boş yerin rengi harfle aynı olsun: uzakta harfin kenarı kararmaz
// yüzde s0..s1 arasına, tabanı y0'da, büyük harf boyu h olan yazı; en çok 512 noktalık parçalara bölünür
function yaziKoy(F, metin, s0, s1, y0, h, renk, yazi) {
  const pay = h * 0.42, H = h + 2 * pay, ppm = Math.min(96, 46 / h), W = (s1 - s0 + 0.2) * ppm, n = Math.ceil(W / 512), pw = Math.min(512, Math.ceil(W / n)), ph = Math.ceil(H * ppm);
  for (let i = 0; i < n; i++) { const a = s0 - 0.1 + ((s1 - s0 + 0.2) * i) / n, b = s0 - 0.1 + ((s1 - s0 + 0.2) * (i + 1)) / n; LEV.push({ F, s: [a, b], y: [y0 - pay, y0 + h + pay], o: 0.09, px: [pw, ph], ciz: (g, w, hh) => { saydam(g, renk, w, hh); g.save(); g.translate(-i * w, 0); harf(g, metin, 0.1 * ppm, hh / 2, h * ppm, renk, (s1 - s0) * ppm * ((n * w) / W), yazi); g.restore(); } }); }
}
const daireKoy = (F, s, y, r) => LEV.push({ F, s: [s - r, s + r], y: [y - r, y + r], o: 0.13, px: [96, 96], ciz: (g, w, h) => { saydam(g, '#f2f1ec', w, h); daire(g, w / 2, h / 2, w * 0.49); } });

// ================= kurulum =================
const CIZ = { fen, iibf, enstitu, spor, adsiz };
function parcaKur(K, zemin, mobil) {
  LEV = []; const O = K.W((K.u[0] + K.u[1]) / 2, 0), ad = 'merkez_unifakulte_' + K.ad, R = bolumKur(ad, [['yapi', O, CIZ[K.ad]]], zemin, mobil); if (!LEV.length) return R; const S = levhaKur(R, ad, O, zemin, LEV, { mobil, boy: K === IIBF || K === SPOR ? 512 : 256 });
  const m = S.grup.getObjectByName(ad + '_levha').material; m.transparent = true; m.depthWrite = false; return S;
}
export const UNIFAKULTE = HEP.map((K, i) => ({ yer: [UNIFAKULTE_YER[i]], veri: i ? undefined : unifakulteVeri, bos: (x, z) => icte(K, x, z), kur: (zemin, { mobil = false } = {}) => parcaKur(K, zemin, mobil) }));
export function unifakulteKur(zemin, { mobil = false } = {}) {
  const L = HEP.map((K) => parcaKur(K, zemin, mobil)), grup = new THREE.Group(), top = (k) => L.reduce((t, r) => t + (r.sayi[k] ?? 0), 0); grup.name = 'merkez_unifakulte'; for (const r of L) grup.add(r.grup); grup.updateMatrixWorld(true);
  return { grup, engel: L.flatMap((r) => r.engel), yuruY: (x, z) => L.reduce((t, r) => { const y = r.yuruY(x, z); return y === null ? t : t === null ? y : Math.max(t, y); }, null), geceAyarla: (g) => L.forEach((r) => r.geceAyarla(g)), sayi: { cizim: top('cizim'), ucgen: top('ucgen'), lamba: top('lamba'), parca: L.map((r, i) => `${HEP[i].ad} ${r.sayi.cizim}/${r.sayi.ucgen}`).join(' ') } };
}
// yürünen hatlar: yoldan merdivenle ve rampayla kapıya
const MER = (K, i) => { const X = K.X[i], v = K.yv[i] - X.v1; return [X(-1, v - 6), X(-1.6, 9), X(-1.9, 5.6), X(-1.9, 2.4), X(0, 1.4)]; }, RAM = (K, i) => { const X = K.X[i], R = (RI + RO) / 2; return [X(-0.6, YQ + R), X(YX, YQ + R), ...sira(7, (k) => { const a = Math.PI / 2 - (Math.PI * (k + 1)) / 8; return X(YX + R * Math.cos(a), YQ + R * Math.sin(a)); }), X(YX, YQ - R), X(2.6, 1.2), X(0, 1.4)]; };
export const UNIFAKULTE_OLCU = { TABAN, HEP, YURU: [...[FEN, IIBF, SPOR, ADSIZ].flatMap((K) => [0, 1].flatMap((i) => [MER(K, i), RAM(K, i)])), [ENST.W(0, 39), ENST.W(0.6, 14), ENST.W(0.6, 9.4)], [ENST.W(-2, 17), ENST.W(-2, 9.6)]] };
