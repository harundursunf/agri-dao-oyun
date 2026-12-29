// Doğubayazıt Halk Eğitimi Merkezi (Rıfkı Başkaya Cd. 15): tek katlı tarihî kesme taş yapı; kemerli giriş, sarı söveli pencereler, mermer basamaklar, mavi ladinler (kodla çizim).
//   HEM_YER | hemVeri(sehir): dunyaKur'dan önce | hemBos(x, z) | hemKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön yüz fotoğrafı (iletisim/kurumlar/foto-dogubayazit/hem.jpg); taban ve kırma dam uydudan (Bing ve Esri, ±2 m).
// TAHMİN: girişin kuzeydoğu (Rıfkı Başkaya Cd.) yüzünde oluşu, ölçüler ve yükseklikler, yan ve arka yüzlerin pencereleri, güneydoğu kanadının yarım sekizgen ucu,
//   rampanın boyu, bankların ve ağaçların yeri, bacalar. Levhadaki amblem yerine boş daire.
import { bolumKur, cerceve, dunya, icinde, duvarlar, izgara, parca, cokgen, yuz, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, korkuluk, kemer, doguMi, yuvarla, duvarKes } from './okul-ortak.js';

const O = [-3950, -2930], ACI = -53.13, W = cerceve(O, ACI), S = cerceve(O, ACI - 90); // W: u kuzeydoğuya (ön), v güneydoğuya. S: +v = W'nin +u'su, u = −W.v
const TASR = '#877150', SOVE = '#c2a24e', AHSAP = '#4e2b1c', SIVA = '#a98f55', MERMER = '#bdb8ac', KOYU = '#4b4a4a', DAM = '#99503a', ALIN = '#5f3524', TAVAN = '#4a3022', UST = [0, 1, 0], ALT = [0, -1, 0];
const F0 = 1.05, H = 4.9, HK = 4.1, P = 2.3, PW = 1.15, PH = 1.75, PALT = 1.3; // F0 giriş döşemesi (bahçeden), H gövde duvarı, HK kanat duvarı
const ANA = [[-15, 5.6], [15, 5.6], [15, 4.5], [13.8, 4.5], [13.8, 1.8], [15, 1.8], [15, -5.8], [-15, -5.8]];
const KNT = [[-0.9, 5.6], [-0.9, 10], [1.4, 12.3], [6.8, 12.3], [9.1, 10], [9.1, 5.6]];
const TABAN = { ana: ANA.map((q) => W(...q)), kanat: KNT.map((q) => W(...q)), teras: dunya(W, [15, 1, 16.5, 6.6]) };
const KAMPUS = dunya(W, [-17, -10, 26.5, 15]), ON = dunya(W, [15, -0.5, 28, 7.5]);
export const HEM_YER = [{ x: -3948, z: -2933, r: 27 }];
export const hemBos = (x, z) => x > -3985 && x < -3910 && z > -2970 && z < -2895 && icinde(x, z, KAMPUS);
export function hemVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguHem) return 0; const n = yerAc(sehir, 'hem', TABAN, { sil: ['g-dogu-1-0'] }); duvarAyikla(sehir, hemBos); duvarKes(sehir, hemBos);
  // yalnız kapı önündeki ağaçlar kalkar
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !(icinde(a[0], a[1], ON) || icinde(a[0], a[1], TABAN.ana) || icinde(a[0], a[1], TABAN.kanat)));
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(dunya(W, [15, 0, 27, 6.8])), t: 'otopark' }, { p: yuvarla(dunya(W, [9, 5.5, 17, 13.2])), t: 'otopark' });
  sehir.doguHem = true; return n;
}

let LEV = null;

// sarı taş söve (geniş çerçeve ve denizlik)
function sove(B, F, s, y) {
  const a = s - PW / 2, b = s + PW / 2, k = 0.22;
  for (const [s0, s1, y0, y1] of [[a - k, a, y - 0.02, y + PH + k], [b, b + k, y - 0.02, y + PH + k], [a, b, y + PH, y + PH + k], [a - k, b + k, y - 0.2, y]]) parca(B, F, s0, s1, y0, y1, SOVE, 0.065, TIP.PVC);
}
// kaba kesme taş: duvara serpilmiş farklı tonda bloklar
function taslar(B, F, y0, y1, bos = () => false) {
  if (B.mobil) return; let t = Math.round(F.L * 977 + F.a[0] * 13) >>> 0 || 7; const r = () => (t = (Math.imul(t, 48271) >>> 0) % 2147483647) / 2147483647;
  for (let y = y0; y < y1 - 0.34; y += 0.34) for (let s = r() * 0.4; s < F.L - 0.3; ) { const w = Math.min(0.3 + r() * 0.45, F.L - s); if (r() < 0.42 && !bos(s, s + w, y, y + 0.3)) parca(B, F, s + 0.02, s + w - 0.02, y + 0.02, y + 0.31, ['#9c825a', '#6f5c40', '#93774e', '#80705a'][(r() * 4) | 0], 0.008, TIP.TAS); s += w; }
}
// bir yüz: pencereler (s ortaları P aralıklı), sövesi, taşları, koyu taş subasman
function cephe(B, F, z, yuk, n, ilk, subasman = true) {
  const y0 = z + F0;
  if (n > 0) { izgara(B, F, { kat: 1, kh: yuk, n, P, pay: ilk - P / 2, w: PW, h: PH, alt: PALT, stil: 1, cerceve: AHSAP, sove: SOVE }); for (let i = 0; i < n; i++) sove(B, F, ilk + i * P, y0 + PALT); }
  parca(B, F, 0, F.L, y0, y0 + 0.56, TASR, 0.004, TIP.TAS);
  if (subasman) parca(B, F, -0.04, F.L + 0.04, z - 1.4, y0, KOYU, 0.05, TIP.TAS);
  taslar(B, F, y0 + 0.02, y0 + yuk, (a, b, c, d) => n > 0 && d > y0 + PALT - 0.25 && c < y0 + PALT + PH + 0.25 && Array.from({ length: n }, (_, i) => ilk + i * P).some((s) => b > s - PW / 2 - 0.25 && a < s + PW / 2 + 0.25));
}
const sira = (L) => { const n = Math.max(0, Math.floor((L - 0.8) / P)); return [n, (L - (n - 1) * P) / 2]; };

function yapi(B, z) {
  const y0 = z + F0, ic = !B.mobil;
  const L = duvarlar(B, TABAN.ana, y0, H, TASR, { tip: TIP.TAS, borusuz: true });
  // yüzler: 0 güneydoğu, 1 kemerin solu, 2 girinti yanı, 3 girinti dibi, 4 girinti yanı, 5 ön (sağ), 6 kuzeybatı, 7 güneybatı
  cephe(B, L[0], z, H, ...[5, 2.2]); cephe(B, L[1], z, H, 0, 0); cephe(B, L[5], z, H, 2, 2.7); cephe(B, L[6], z, H, 11, (L[6].L - 10 * P) / 2); cephe(B, L[7], z, H, ...sira(L[7].L));
  for (const i of [2, 3, 4]) parca(B, L[i], 0, L[i].L, y0, y0 + 3.9, SIVA, 0.02);
  // kemer: ön düzlemde açıklığın üstünü kapatan taşlar, çevresinde kemer taşları
  const F = yuz(W(15, 4.5), W(15, 1.8)), r = 1.35, yk = y0 + 2.75, N = B.mobil ? 8 : 16;
  for (let i = 0; i < N; i++) { const a = Math.PI - (i / N) * Math.PI, b = Math.PI - ((i + 1) / N) * Math.PI; parca(B, F, r + r * Math.cos(a), r + r * Math.cos(b), yk + r * Math.sin((a + b) / 2), y0 + H, TASR, 0, TIP.TAS); }
  for (let i = 0; i < N; i++) { const a = Math.PI - (i / N) * Math.PI, b = Math.PI - ((i + 1) / N) * Math.PI, q = (t, k) => F.P(r + k * Math.cos(t), yk + k * Math.sin(t), 0.035); cokgen(B, [q(a, r - 0.04), q(b, r - 0.04), q(b, r + 0.46), q(a, r + 0.46)], i & 1 ? '#77633f' : '#94794f', F.n); }
  // kemer ayaklarının iri taşları
  for (let y = y0, i = 0; y < yk - 0.1; y += 0.34, i++) { const h = Math.min(0.31, yk - y), k = i & 1 ? 0.62 : 0.45; parca(B, F, -k, 0, y, y + h, i & 1 ? '#94794f' : '#7d6a4a', 0.03, TIP.TAS); parca(B, F, 2 * r, 2 * r + k, y, y + h, i & 1 ? '#94794f' : '#7d6a4a', 0.03, TIP.TAS); }
  cokgen(B, [W(15, 4.5), W(15, 1.8), W(13.8, 1.8), W(13.8, 4.5)].map(([x, c]) => [x, y0 + 3.9, c]), '#3b2d22', ALT);
  // kemerli ahşap çift kanat kapı
  const D = L[3], kapi = (a, b, h, t, renk, o) => cokgen(B, kemer(a, b, y0, y0 + h, t, { n: B.mobil ? 3 : 6 }).map(([s, y]) => D.P(s, y, o)), renk, D.n, TIP.PVC);
  kapi(0.45, 2.25, 2.3, 0.55, '#6b4a30', 0.035); kapi(0.55, 2.15, 2.25, 0.5, '#2d1d15', 0.045);
  parca(B, D, 0.57, 1.33, y0 + 0.02, y0 + 2.2, AHSAP, 0.055, TIP.PVC); parca(B, D, 1.37, 2.13, y0 + 0.02, y0 + 2.2, AHSAP, 0.055, TIP.PVC);
  if (ic) for (const s of [0.68, 1.48]) for (const [a, b] of [[0.2, 0.75], [0.9, 2.05]]) { parca(B, D, s, s + 0.54, y0 + a, y0 + b, '#6a3d27', 0.065, TIP.PVC); parca(B, D, s + 0.07, s + 0.47, y0 + a + 0.07, y0 + b - 0.07, '#42241a', 0.072, TIP.PVC); }
  // ilan panosu, kapı numarası, saçak altı armatürleri
  parca(B, D, 2.3, 2.68, y0 + 1.2, y0 + 1.85, '#e4e2da', 0.05, TIP.PVC); parca(B, D, 2.34, 2.64, y0 + 1.55, y0 + 1.8, '#8d3b34', 0.06, TIP.PVC);
  parca(B, L[5], 0.14, 0.34, y0 + 2.45, y0 + 2.65, '#2a5688', 0.06, TIP.PVC);
  for (const s of [0.1, 3.4]) parca(B, L[5], s, s + 0.4, y0 + H - 0.55, y0 + H - 0.42, '#b9bbb8', 0.08, TIP.METAL);
  LEV = { F: L[1], s: [0.02, 1.08], y: [y0 + 2.15, y0 + 2.83] };

  // güneydoğu kanadı (yarım sekizgen uç)
  const K = duvarlar(B, TABAN.kanat, y0, HK, TASR, { tip: TIP.TAS, borusuz: true });
  cephe(B, K[0], z, HK, ...sira(K[0].L)); cephe(B, K[1], z, HK, 1, K[1].L / 2); cephe(B, K[2], z, HK, 2, (K[2].L - P) / 2); cephe(B, K[3], z, HK, 1, K[3].L / 2); cephe(B, K[4], z, HK, 1, 3.05);

  // damlar: geniş ahşap saçaklı kiremit kırma
  const q = (u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; };
  const dam = (E, T, ye, yt, YZ) => {
    for (const [a, b, ...t] of YZ) cokgen(B, [q(...E[a], ye), q(...E[b], ye), ...t.map((i) => q(...T[i], yt))], (a & 1) ? '#8c4834' : DAM, UST, TIP.SAC);
    E.forEach((e, i) => { const f = yuz(W(...e), W(...E[(i + 1) % E.length])); parca(B, f, 0, f.L, ye - 0.24, ye, ALIN, 0, TIP.METAL); });
    cokgen(B, E.map((e) => q(...e, ye - 0.24)), TAVAN, ALT, TIP.PVC);
  };
  dam([[-15.9, 6.5], [15.9, 6.5], [15.9, -6.7], [-15.9, -6.7]], [[-9.6, -0.1], [9.6, -0.1]], y0 + H + 0.24, y0 + H + 2.5, [[0, 1, 1, 0], [1, 2, 1], [2, 3, 0, 1], [3, 0, 0]]);
  dam([[-1.7, 2], [-1.7, 10.3], [1.1, 13.1], [7.1, 13.1], [9.9, 10.3], [9.9, 2]], [[4.1, 0.5], [4.1, 8.6]], y0 + HK + 0.24, y0 + HK + 2.3, [[0, 1, 1, 0], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 0, 1], [5, 0, 0]]);
  for (const [u, v] of [[-8, -0.1], [2, -0.1], [9, -0.1], [4.1, 6]]) B.kutu(...W(u, v), 0.3, 0.3, y0 + H + 1.2, y0 + H + 3, '#6e4636', { U: W.U });
  B.lamba.push(q(15.6, 3.15, y0 + 3.4));
}

// sahanlık, mermer basamaklar, sarı korkuluklu rampa, bayrak, saksı, bank, ladin
function bahce(B, z) {
  const zf = z + F0, ic = !B.mobil, q = (u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; }, nokta = (u, v, r) => { const [x, c] = W(u, v); B.engel.push([x, c, x + 0.01, c, r]); };
  B.kutu(...W(15.75, 3.8), 0.75, 2.8, z - 0.8, zf, MERMER, { U: W.U }); B.kutu(...W(14.4, 3.15), 0.6, 1.35, z - 0.4, zf - 0.004, '#9d988d', { U: W.U });
  yuruAlan(B, W, [13.7, 1, 16.55, 6.6], zf);
  merdiven(B, S, { u0: -6.6, u1: -1, v0: 16.5, ust: zf, alt: B.Y(...W(18.6, 3.5)), bas: 0.34, h: 0.15, renk: [MERMER, '#b0ab9f'], alin: '#8f8a80' });
  korkuluk(B, [q(15.05, 1.08, zf), q(16.4, 1.08, zf)], { renk: '#c9a227', h: 0.9 });
  // rampa
  const v0 = 6.6, v1 = 12.8, kot = (v) => zf - (F0 - 0.02) * Math.min(1, Math.max(0, (v - v0) / (v1 - v0))), son = B.Y(...W(15.75, v1));
  cokgen(B, [q(15, v0, zf), q(16.5, v0, zf), q(16.5, v1, son + 0.02), q(15, v1, son + 0.02)], '#a7a296', UST, TIP.BETON);
  for (const [u, t] of [[15, -1], [16.5, 1]]) cokgen(B, [q(u, v0, zf), q(u, v1, son + 0.02), q(u, v1, son - 0.4), q(u, v0, z - 0.4)], '#8f8a80', [W.U[0] * t, 0, W.U[1] * t]);
  yuruAlan(B, W, [15, v0, 16.5, v1], (u, v) => Math.max(son + 0.02, kot(v)));
  for (const u of [15.04, 16.46]) korkuluk(B, [q(u, v0, zf), q(u, v1 - 0.3, kot(v1 - 0.3))], { renk: '#c9a227', h: 0.9, adim: 2 });
  korkuluk(B, [q(15.04, 5.65, zf), q(15.04, v0, zf)], { renk: '#c9a227', h: 0.9 });
  // bayrak
  const [bx, bz] = W(17.3, 6.3); B.boru([bx, z - 0.2, bz], [bx, z + 8.9, bz], 0.05, '#b8bcbf', { m: B.mobil ? 4 : 6 }); nokta(17.3, 6.3, 0.12);
  for (const t of [1, -1]) { const n = [W.U[0] * t, 0, W.U[1] * t], y = z + 7.3; cokgen(B, [q(17.3, 6.25, y + 0.1), q(17.3, 5.65, y - 0.3), q(17.3, 5.7, y + 1), q(17.3, 6.25, y + 1.5)], '#b3161d', n, TIP.PVC);
    if (ic) for (const [r, dv, renk, o] of [[0.2, 0, '#e8e6e0', 0.008], [0.16, -0.06, '#b3161d', 0.014]]) cokgen(B, Array.from({ length: 10 }, (_, i) => q(17.3 + t * o, 5.98 + dv + r * Math.cos(i * 0.628), y + 0.55 + r * Math.sin(i * 0.628))), renk, n, TIP.PVC); }
  // saksılar
  for (const v of [7.2, 0.2]) { const p = W(19.2, v), g = B.Y(...p); B.kutu(...p, 0.3, 0.55, g - 0.2, g + 0.55, '#a5807a', { U: W.U }); B.boru([p[0], g + 0.55, p[1]], [p[0], g + 1.05, p[1]], 0.45, v > 3 ? '#4c5a34' : '#9a6a2c', { m: B.mobil ? 4 : 7, r2: 0.15 }); nokta(19.2, v, 0.5); }
  // banklar
  for (const v of [7.8, 10.4]) { const p = W(11.6, v), g = B.Y(...p); B.kutu(...p, 0.26, 0.85, g + 0.4, g + 0.47, '#6e3f2a', { U: W.U, alt: true }); B.kutu(...W(11.32, v), 0.04, 0.85, g + 0.6, g + 0.95, '#6e3f2a', { U: W.U, alt: true }); for (const d of [-0.78, 0.78]) B.kutu(...W(11.5, v + d), 0.3, 0.05, g - 0.1, g + 0.62, '#232426', { U: W.U }); const a = W(11.6, v - 0.8), b = W(11.6, v + 0.8); B.engel.push([...a, ...b, 0.3]); }
  // kaldırımdan bahçeye inen taş rampa (kaldırım bahçeden ~0,6 m yüksek)
  const g0 = B.Y(...W(23.6, 3.15)) + 0.02, g1 = B.Y(...W(26, 3.15)) + 0.58;
  cokgen(B, [q(23.6, 1.6, g0), q(23.6, 4.7, g0), q(26.1, 4.7, g1), q(26.1, 1.6, g1)], '#a7a296', UST, TIP.BETON);
  for (const [v, t] of [[1.6, -1], [4.7, 1]]) cokgen(B, [q(23.6, v, g0), q(26.1, v, g1), q(26.1, v, g1 - 1), q(23.6, v, g0 - 0.3)], '#8f8a80', [W.V[0] * t, 0, W.V[1] * t]);
  yuruAlan(B, W, [23.6, 1.6, 26.1, 4.7], (u) => g0 + (g1 - g0) * Math.min(1, (u - 23.6) / 2.4));
  // mavi ladinler: dalları yukarıda başlar, kapıyı örtmez
  for (const [u, v, h] of [[17.4, -4.4, 11], [17.8, 9.4, 9.5], [20.5, 12.4, 10]]) {
    const [x, c] = W(u, v), y = B.Y(x, c), m = B.mobil ? 5 : 9, n = B.mobil ? 4 : 14;
    B.boru([x, y - 0.1, c], [x, y + h * 0.55, c], 0.2, '#8a8078', { m: B.mobil ? 4 : 6, r2: 0.1 });
    for (let i = 0; i < n; i++) { const t = i / n, a = y + h * (0.27 + 0.66 * t), d = h * (0.27 - 0.22 * t) * (i & 1 ? 0.86 : 1); B.boru([x, a, c], [x, a + h * (B.mobil ? 0.26 : 0.13), c], d, i & 1 ? '#5d7370' : '#475d59', { m, r2: 0 }); }
    nokta(u, v, 0.3);
  }
  // sağdaki çalılar
  for (const [u, v, r] of [[18.6, -3.8, 0.8], [19.4, -5, 0.65]]) { const [x, c] = W(u, v), y = B.Y(x, c); B.boru([x, y, c], [x, y + r, c], r, '#3f5a40', { m: B.mobil ? 4 : 7, r2: r * 0.4 }); nokta(u, v, r * 0.8); }
}

const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.08, px: [512, 320], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#8a8f93', 0, 0, w, h); dolgu(g, '#eef0ee', 6, 6, w - 12, h - 12);
  g.strokeStyle = '#a3262c'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, 70, 44, 0, 7); g.stroke();
  yazi(g, 'AĞRI - DOĞUBAYAZIT', w / 2, 165, 38, '#1c2a3a', { kalin: 700, en: 470 });
  yazi(g, 'HALK EĞİTİMİ', w / 2, 225, 54, '#1c2a3a', { kalin: 800, en: 470 }); yazi(g, 'MERKEZİ', w / 2, 280, 54, '#1c2a3a', { kalin: 800, en: 470 });
} }];
export const hemKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_hem', [['yapi', O, (B) => { const z = B.Y(...W(18.6, 3.5)); yapi(B, z); bahce(B, z); }]], zemin, mobil); return levhaKur(R, 'dogu_hem', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const HEM_OLCU = { TABAN, YURU: [[W(23, 3.15), W(20, 3.15), W(16, 3.15), W(14.4, 3.15)]] };
