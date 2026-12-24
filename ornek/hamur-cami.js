// Hamur'un üç camisi (kodla çizim); ortak araçlar ornek/eleskirt-ortak.js.
//   CAMI_YER | camiVeri(sehir): dunyaKur'dan önce, kaba kutuları kaldırır | camiBos(x, z) | camiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Uydudan ölçülen: üçünün yeri, eni boyu, yönü; doğu köyündekinin kubbesi, avlusu, kırmızı saçağı; merkezdekinin avlusundaki yuvarlak şadırvan.
// Videodan (2024, `ilce` 24. ve 41. saniye): merkez camisinin turkuaz duvarı, kiremit rengi sac çatısı, koyu taş minaresi (yaklaşık 23 m, iki kareden ölçüldü);
//   ana cadde camisinin soluk yeşil iki katlı duvarı, gri sac çatısındaki küçük kubbe, altıgen çardak.
// TAHMİN: pencerelerin sayısı ve biçimi, kapılar, minarelerin şerefesi, doğu köyündeki minarenin rengi. Camilerin adı bilinmiyor; hiçbir yere ad yazılmaz.
import { bolumKur, icinde, orta, cift, bir, ara, sirala, SICAK } from './eleskirt-ortak.js';

// yapı: orta nokta o, U sağa (doğu), V kıbleye (güney); hu, hv yarı boylar
const yapi = (o, U, hu, hv) => { const l = Math.hypot(...U), u = [U[0] / l, U[1] / l], v = [-u[1], u[0]]; return { o, U: u, V: v, hu, hv, W: (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b] }; };
const MERKEZ = yapi([-53, 155.1], [10.7, 2.5], 5.5, 7.1), CADDE = yapi([236.1, -164.7], [10.8, 0.7], 5.4, 7.95), KOY = yapi([1603, 937.8], [9.9, 1], 5, 6.6);
const SADIRVAN = [-58.7, 139.1], CARDAK = [225, -177.6], AVLU = [[1587.4, 919.8], [1614.6, 923.8], [1609.8, 951.6], [1584.6, 948.2]];
const kutu = (Y, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => Y.W(a * (Y.hu + d), b * (Y.hv + d)));
const BOS = [kutu(MERKEZ, 1.6), kutu(CADDE, 1.2), kutu(KOY, 1.2), ...[[SADIRVAN, 3], [CARDAK, 2.8]].map(([[x, z], r]) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]])], AGACSIZ = [...BOS, AVLU, [[-65.4, 133], [-51, 134.6], [-48, 148.6], [-61.6, 147.6]]];
export const CAMI_YER = [{ x: -54, z: 149, r: 24 }, { x: 228, z: -167, r: 26 }, { x: 1600, z: 936, r: 24 }];
export const camiBos = (x, z) => AGACSIZ.some((p) => icinde(x, z, p));

export function camiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.hamurCami || !sehir.yollar?.some((y) => y.ad === 'Patnos - Hamur yolu')) return 0;
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return true; const m = orta(cift(b.p)); return !BOS.some((p) => icinde(...m, p)); });
  [MERKEZ, CADDE, KOY].forEach((y, i) => sehir.binalar.push({ id: 'ozel-hamur-cami-' + (i + 1), p: kutu(y, 0).flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true }));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !camiBos(x, z)); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => !cift(w.p ?? w).some((q, i, L) => camiBos(...q) || (i && camiBos(...ara(L[i - 1], q, 0.5)))));
  (sehir.agacOlculu ??= []).push(...AGACSIZ.map((p) => p.flat().map(bir))); sehir.hamurCami = true; return once + 3 - sehir.binalar.length;
}

const CAM = '#2c3a40', TAS = '#a9a7a0', gece = [SICAK, 0.55];
// dört duvar: yüzler [n yönü, yarı boy, dışarı uzaklık]; P(s, y, o) yüzün üstünde nokta
const yuzler = (Y) => [[Y.V.map((v) => -v), Y.hu, Y.hv, 'on'], [Y.V, Y.hu, Y.hv, 'kible'], [Y.U, Y.hv, Y.hu, 'dogu'], [Y.U.map((v) => -v), Y.hv, Y.hu, 'bati']].map(([n, b, d, ad]) => { const s = [-n[1], n[0]]; return { ad, b, n: [n[0], 0, n[1]], P: (a, y, o = 0) => [Y.o[0] + s[0] * a + n[0] * (d + o), y, Y.o[1] + s[1] * a + n[1] * (d + o)] }; });
// kemerli açıklık: beyaz söve, içinde koyu cam ya da kapı
function acik(B, f, s, y, w, h, { renk = CAM, sove = '#f2f0ea', isik = gece } = {}) {
  const m = B.mobil ? 3 : 7, K = (r, a, o) => [f.P(s - r, a, o), f.P(s + r, a, o), ...sirala(m + 1, (i) => { const t = (i / m) * Math.PI; return f.P(s + r * Math.cos(t), y + h - w + r * Math.sin(t), o); })];
  B.A.cok(K(w + 0.14, y - 0.14, 0.03), sove, f.n); B.A.cok(K(w, y, 0.06), renk, f.n, { gece: isik }); if (!B.mobil && renk === CAM) { const g = 0.035; B.A.cok([f.P(s - g, y, 0.08), f.P(s + g, y, 0.08), f.P(s + g, y + h, 0.08), f.P(s - g, y + h, 0.08)], sove, f.n); B.A.cok([f.P(s - w, y + h * 0.5 - g, 0.08), f.P(s + w, y + h * 0.5 - g, 0.08), f.P(s + w, y + h * 0.5 + g, 0.08), f.P(s - w, y + h * 0.5 + g, 0.08)], sove, f.n); }
}
function govde(B, Y, y0, h, renk, { etek = TAS } = {}) { B.kutu(...Y.o, Y.hu, Y.hv, y0 - 1.6, y0 + h, renk, { U: Y.U }); B.kutu(...Y.o, Y.hu + 0.07, Y.hv + 0.07, y0 - 1.6, y0 + 0.55, etek, { U: Y.U }); const [a, b, c, d] = kutu(Y, 0); for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) B.engel.push([...p, ...q, 0.12]); }
// dört yana eğimli sac çatı; sacak: taşma, yuk: mahya yüksekliği
function kirma(B, Y, y, sacak, yuk, renk, alt) {
  const uz = Y.hv >= Y.hu, a = Y.hu + sacak, b = Y.hv + sacak, m = Math.abs(a - b), K = [[-a, -b], [a, -b], [a, b], [-a, b]], T = uz ? [[0, -m], [0, m]] : [[-m, 0], [m, 0]], P = ([u, v], h) => { const w = Y.W(u, v); return [w[0], y + h, w[1]]; }, N = (u, v) => [Y.U[0] * u + Y.V[0] * v, 1.6, Y.U[1] * u + Y.V[1] * v];
  const yuz = uz ? [[K[0], K[1], T[0]], [K[1], K[2], T[1], T[0]], [K[2], K[3], T[1]], [K[3], K[0], T[0], T[1]]] : [[K[0], K[1], T[1], T[0]], [K[1], K[2], T[1]], [K[2], K[3], T[0], T[1]], [K[3], K[0], T[0]]], yon = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  yuz.forEach((L, i) => { B.M.cok(L.map((q) => P(q, T.includes(q) ? yuk : 0)), renk, N(...yon[i])); B.A.cok([P(L[0], -0.22), P(L[1], -0.22), P(L[1], 0), P(L[0], 0)], alt, [Y.U[0] * yon[i][0] + Y.V[0] * yon[i][1], 0, Y.U[1] * yon[i][0] + Y.V[1] * yon[i][1]]); }); B.A.cok(K.map((q) => P(q, -0.22)), alt, [0, -1, 0]);
  if (!B.mobil) yuz.forEach((L, i) => { const p = L[0], q = L[1], t = L.slice(2).map((v) => v), n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.1); for (let k = 1; k < n; k++) { const s = ara(p, q, k / n), e = t.length === 1 ? t[0] : ara(t[1], t[0], Math.min(1, Math.max(0, (k / n - m / Math.hypot(q[0] - p[0], q[1] - p[1]) * 0) )) ), o = (e[0] - s[0]) * -yon[i][0] + (e[1] - s[1]) * -yon[i][1], ic = [s[0] - yon[i][0] * o, s[1] - yon[i][1] * o], du = Math.min(1, 2 * Math.min(k / n, 1 - k / n) * (Math.hypot(q[0] - p[0], q[1] - p[1]) / 2) / o), son = ara(s, ic, du), g = yon[i][0] ? [0, 0.03] : [0.03, 0], c = [[s, 0], [son, yuk * du]]; B.M.cok([P([c[0][0][0] - g[0], c[0][0][1] - g[1]], 0.035), P([c[0][0][0] + g[0], c[0][0][1] + g[1]], 0.035), P([c[1][0][0] + g[0], c[1][0][1] + g[1]], c[1][1] + 0.035), P([c[1][0][0] - g[0], c[1][0][1] - g[1]], c[1][1] + 0.035)], alt, N(...yon[i])); } }); // sac dikişleri: saçaktan mahyaya
}
function kubbe(B, [x, z], y, r, renk, { basik = 1, kas = 0, kasRenk = '#eceae4', alem = 1 } = {}) {
  const m = B.mobil ? 10 : 22, k = B.mobil ? 4 : 8, q = (i, j) => { const a = (i / m) * 2 * Math.PI, e = (j / k) * (Math.PI / 2), c = Math.cos(e), n = [c * Math.cos(a), Math.sin(e), c * Math.sin(a)]; return { n, p: [x + r * n[0], y + kas + r * basik * n[1], z + r * n[2]] }; };
  if (kas) B.boru([x, y - 0.4, z], [x, y + kas, z], r + 0.12, kasRenk, { m, uc: true });
  for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const L = j === k - 1 ? [q(i, j), q(i + 1, j), q(i, k)] : [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; B.M.cok(L.map((v) => v.p), renk, L[0].n.map((v, e) => v + L[1].n[e]), { nk: L.map((v) => v.n) }); }
  if (alem) { const t = y + kas + r * basik; B.boru([x, t - 0.05, z], [x, t + 1.1 * alem, z], 0.05 * alem + 0.02, '#c9a94e', { G: B.M, m: 4 }); B.boru([x, t + 0.35 * alem, z], [x, t + 0.6 * alem, z], 0.16 * alem, '#c9a94e', { G: B.M, m: 6, uc: true }); }
}
// minare: kare kaide, yuvarlak gövde, şerefe, petek, külah
function minare(B, [x, z], y0, H, r, renk, kulah, { U, serefe = '#d8d5cc' } = {}) {
  const m = B.mobil ? 8 : 14, n = (h) => [x, y0 + h, z], k = H * 0.2, s = H * 0.7, g = H * 0.86; B.kutu(x, z, r * 1.25, r * 1.25, y0 - 1.6, y0 + k, renk, { U });
  B.boru(n(k), n(k + 0.7), r * 1.3, renk, { m, r2: r }); B.boru(n(k + 0.7), n(s - 0.7), r, renk, { m, r2: r * 0.94 }); B.boru(n(s - 0.7), n(s), r * 0.96, serefe, { m, r2: r * 1.65 }); B.boru(n(s), n(s + 0.16), r * 1.65, serefe, { m, uc: true });
  B.boru(n(s + 0.16), n(s + 1.05), r * 1.6, serefe, { m }); B.boru(n(s + 1.04), n(s + 1.12), r * 1.68, serefe, { m, uc: true, gece: [SICAK, 0.6] }); B.boru(n(s + 1.1), n(g), r * 0.8, renk, { m }); B.boru(n(g), n(H), r * 0.98, kulah, { m, r2: 0.02, G: B.M }); B.boru(n(H - 0.15), n(H + 1.1), 0.05, '#c9a94e', { m: 4, G: B.M });
  if (!B.mobil) for (const h of [0.38, 0.56]) B.kutu(x - U[1] * r * 0.98, z + U[0] * r * 0.98, 0.1, 0.05, y0 + H * h, y0 + H * h + 0.7, '#1f2326', { U }); B.engel.push([x, z, x + 0.01, z, r * 1.35]); B.lamba.push(n(s + 1.4));
}
const zeminKot = (B, Y) => Math.max(...kutu(Y, 0).map((q) => B.Y(...q)), B.Y(...Y.o)) + 0.25;
function basamak(B, f, s, w, y0, n = 3) { for (let i = 0; i < n; i++) { const p = f.P(s, 0, 0.35 + i * 0.32), U = [-f.n[2], f.n[0]]; B.kutu(p[0], p[2], w, 0.36, y0 - 1.2, y0 + 0.02 - i * 0.16, i & 1 ? '#a3a19a' : '#b3b1aa', { U }); } const o = f.P(s, 0, 0.6), g = (x, z) => (Math.abs((x - o[0]) * -f.n[2] + (z - o[2]) * f.n[0]) < w && Math.abs((x - o[0]) * f.n[0] + (z - o[2]) * f.n[2]) < 0.8 ? y0 - 0.1 : null); g.yer = [[o[0], o[2]]]; B.yuru.push(g); }

function merkezCiz(B) {
  const Y = MERKEZ, y0 = zeminKot(B, Y), h = 5.4, F = yuzler(Y); govde(B, Y, y0, h, '#8cc3c2'); kirma(B, Y, y0 + h, 0.55, 2.3, '#b4553c', '#7d3a2b');
  for (const f of F) { if (f.ad === 'on') { acik(B, f, 0, 0.02 + y0, 0.85, 2.7, { renk: '#6a4528', isik: [SICAK, 0.25] }); for (const s of [-3.3, 3.3]) acik(B, f, s, y0 + 1.5, 0.55, 2.4); basamak(B, f, 0, 1.6, y0); } else for (const s of f.ad === 'kible' ? [-3, 3] : [-5, -1.7, 1.7, 5]) acik(B, f, s, y0 + 1.5, 0.55, 2.7); }
  minare(B, Y.W(-6, -3), y0 - 0.2, 23, 1, '#6a645c', '#474a4d', { U: Y.U, serefe: '#7d766c' });
  { const [x, z] = SADIRVAN, y = B.Y(x, z), n = B.mobil ? 6 : 10; B.boru([x, y - 0.6, z], [x, y + 0.18, z], 2.6, '#b6b3aa', { m: n, uc: true, duz: true }); B.boru([x, y + 0.1, z], [x, y + 1.05, z], 0.95, '#dedad0', { m: n, uc: true }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI, p = [x + 1.85 * Math.cos(a), z + 1.85 * Math.sin(a)]; B.boru([p[0], y, p[1]], [p[0], y + 2.5, p[1]], 0.08, '#d9d7d0', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); } B.boru([x, y + 2.45, z], [x, y + 2.62, z], 2.3, '#e8e5dc', { m: n, uc: true, G: B.M }); B.boru([x, y + 2.6, z], [x, y + 3.6, z], 2.28, '#f0ede5', { m: n, r2: 0.05, G: B.M }); B.A.cok(sirala(n, (i) => { const a = (i / n) * 2 * Math.PI; return [x + 2.28 * Math.cos(a), y + 2.44, z + 2.28 * Math.sin(a)]; }), '#cfcabd', [0, -1, 0], { gece: [SICAK, 0.7] }); B.engel.push([x, z, x + 0.01, z, 1]); }
}
function caddeCiz(B) {
  const Y = CADDE, y0 = zeminKot(B, Y), h = 6.2, F = yuzler(Y); govde(B, Y, y0, h, '#cddabf'); kirma(B, Y, y0 + h, 0.6, 2.1, '#b7c2c9', '#8d979d');
  for (const f of F) { const L = f.ad === 'on' || f.ad === 'kible' ? [-3.4, 3.4] : [-6, -3, 0, 3, 6]; for (const s of L) { acik(B, f, s, y0 + 0.9, 0.42, 1.5); acik(B, f, s, y0 + 3.4, 0.42, 1.9); } for (const s of f.ad === 'on' || f.ad === 'kible' ? [] : [-7.6, -4.5, -1.5, 1.5, 4.5, 7.6]) { const a = f.P(s - 0.13, 0, 0.09), b = f.P(s + 0.13, 0, 0.09); B.A.cok([[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y0 + h - 0.2, b[2]], [a[0], y0 + h - 0.2, a[2]]], '#e6ecdc', f.n); } if (f.ad === 'on') { acik(B, f, 0, y0 + 0.02, 0.95, 2.8, { renk: '#5e3d26', isik: [SICAK, 0.25] }); acik(B, f, 0, y0 + 3.7, 0.5, 1.6); basamak(B, f, 0, 1.8, y0); } }
  kubbe(B, Y.W(-0.4, 3), y0 + h + 1.1, 1.95, '#e4e7e6', { kas: 0.8, kasRenk: '#dfe2df' });
  { const [x, z] = CARDAK, y = B.Y(x, z); B.boru([x, y - 0.6, z], [x, y + 0.2, z], 2.3, '#a5a39c', { m: 6, uc: true, duz: true }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI, p = [x + 2 * Math.cos(a), z + 2 * Math.sin(a)], b = a + Math.PI / 3, q = [x + 2 * Math.cos(b), z + 2 * Math.sin(b)]; B.boru([p[0], y, p[1]], [p[0], y + 2.6, p[1]], 0.09, '#6d7276', { m: 4 }); if (i) { B.duvar(p, q, 0.95, 0.1, '#8b9094', { adim: 9 }); } } B.boru([x, y + 2.55, z], [x, y + 2.75, z], 2.55, '#7f868b', { m: 6, uc: true, duz: true, G: B.M }); B.boru([x, y + 2.74, z], [x, y + 4.1, z], 2.55, '#8f969b', { m: 6, r2: 0.05, duz: true, G: B.M }); B.boru([x, y + 0.2, z], [x, y + 0.95, z], 0.5, '#8a6844', { m: 6, uc: true }); }
}
function koyCiz(B) {
  const Y = KOY, { mobil } = B; B.yama(AVLU, 0.1, '#8d8b86'); const y0 = zeminKot(B, Y) + 0.1, h = 4.8, F = yuzler(Y); govde(B, Y, y0, h, '#eceae2'); B.kutu(...Y.o, Y.hu + 0.25, Y.hv + 0.25, y0 + h, y0 + h + 0.35, '#dedbd1', { U: Y.U, alt: true });
  for (const f of F) for (const s of f.ad === 'kible' ? [-2.7, 2.7] : f.ad === 'on' ? [-2.8, 0, 2.8] : f.ad === 'bati' ? [-4.6, 1.8] : [-4.4, 0, 4.4]) acik(B, f, s, y0 + 1.1, 0.55, 2.6);
  kubbe(B, Y.W(0.1, 1.4), y0 + h + 0.3, 4.1, '#9aa7ad', { kas: 0.9, kasRenk: '#e6e3da', basik: 0.9 });
  { const f = F[3], [a, b] = [1.6, 6.2], P = (s, o) => { const q = f.P(s, 0, o); return [q[0], q[2]]; }, m = P((-a - b) / 2 * -1, 1.35), G = yapi(m, Y.U, 1.45, (b - a) / 2 + 0.4), y = y0 - 0.1; kirma(B, G, y + 2.9, 0.15, 0.9, '#a8323a', '#6f2027'); for (const [u, v] of [[-1.3, -2.4], [-1.3, 0], [-1.3, 2.4]]) { const q = G.W(u, v); B.boru([q[0], y - 0.6, q[1]], [q[0], y + 2.75, q[1]], 0.1, '#e4e0d6', { m: 6 }); B.engel.push([...q, q[0] + 0.01, q[1], 0.12]); } acik(B, f, (a + b) / 2, y0 + 0.02, 0.8, 2.5, { renk: '#5e3d26', isik: [SICAK, 0.3] }); }
  minare(B, Y.W(-6.1, 0.4), y0 - 0.2, 14, 0.72, '#e6e3da', '#7d868b', { U: Y.U });
  const [a, b, c, d] = AVLU, g = ara(a, b, 0.1), e = ara(a, b, 0.24); for (const [p, q] of [[a, g], [e, b], [b, c], [c, d], [d, a]]) B.duvar(p, q, 1.05, 0.25, '#b9b4a8', { ust: '#9b968b' }); for (const q of [g, e]) { const y = B.Y(...q); B.kutu(...q, 0.24, 0.24, y - 0.5, y + 1.7, '#a9a498'); }
  const f = (x, z) => (icinde(x, z, AVLU) ? B.Y(x, z) + 0.1 : null); f.yer = []; for (let x = 1583; x < 1616; x += 8) for (let z = 920; z < 954; z += 8) f.yer.push([x, z]); B.yuru.push(f); if (!mobil) for (const [u, v] of [[8.6, -6], [8.6, 4]]) { const q = Y.W(u, v), y = B.Y(...q) + 0.1; B.kutu(...q, 0.25, 0.9, y + 0.38, y + 0.46, '#8a6844', { U: Y.U, alt: true }); B.kutu(...q, 0.2, 0.75, y, y + 0.38, '#77756f', { U: Y.U, ust: false }); }
}

export function camiKur(zemin, { mobil = false } = {}) { return bolumKur('hamur_cami', [['merkez', [-54, 150], merkezCiz], ['cadde', [230, -167], caddeCiz], ['koy', [1600, 936], koyCiz]], zemin, mobil); }
