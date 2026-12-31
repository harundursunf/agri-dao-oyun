// Tutak yapılarının ortak çizim araçları (cephe, pencere, balkon, dam, yol şeridi, kamelya). Örgü ve kurulum: ornek/eleskirt-ortak.js.
import { sirala, uz, ara, bir, orta, cift, icinde, SICAK } from './eleskirt-ortak.js';
import { TIP, parca, cokgen, duvarKaydet, izgara, tekPencere } from './tutak-cephe.js';
export { sirala, uz, ara, bir, orta, cift, icinde, SICAK, SOGUK } from './eleskirt-ortak.js';
export { TIP, bolumKur, parca, cokgen, duzlem, izgara, tekPencere, camKapi, basamak, dukkan } from './tutak-cephe.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
// O başlangıçlı, u ekseni aci yönünde (derece; 0 doğu, −90 kuzey) yerel çerçeve; +v, +u'nun sağı (güneye dönük)
export const cerceve = (O, aci) => { const a = Math.cos((aci * Math.PI) / 180), b = Math.sin((aci * Math.PI) / 180), W = (u, v) => [O[0] + a * u - b * v, O[1] + b * u + a * v]; W.U = [a, b]; W.V = [-b, a]; return W; };
// [u0, v0, u1, v1] dikdörtgeninin köşeleri; yüz sırası 0 +v, 1 +u, 2 −v, 3 −u, dışarıdan bakınca soldan sağa
export const dik = ([a, b, c, d]) => [[a, d], [c, d], [c, b], [a, b]], dunya = (W, r) => dik(r).map((q) => W(...q));
export const kotlu = (B, P) => { const L = P.flatMap((q, i) => [B.Y(...q), B.Y(...ara(q, P[(i + 1) % P.length], 0.5))]), a = Math.min(...L), b = Math.max(...L); return { y0: b + 0.2 - Math.max(0, b - a - 2) * 0.4, alt: a - 0.8 }; };
export const yuz = (a, b) => { const L = uz(a, b), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return { a, b, L, n: [-dz, 0, dx], d: [dx, dz], P: (s, y, o = 0) => [a[0] + dx * s - dz * o, y, a[1] + dz * s + dx * o] }; };
export const yuzler = (P) => P.map((a, i) => yuz(a, P[(i + 1) % P.length]));
export const dort = (F, s0, s1, y0, y1, o = 0) => [F.P(s0, y0, o), F.P(s1, y0, o), F.P(s1, y1, o), F.P(s0, y1, o)];
// ışıksız düz parça sıvalıdır (duvarında pencere düzeni varsa pencereler üstünde de sürer); gece verilirse yapı örgüsünde kalır
export const pano = (B, F, s0, s1, y0, y1, renk, o = 0.03, gece) => { if (gece) B.A.cok(dort(F, s0, s1, y0, y1, o), renk, F.n, { gece }); else if (F.duvar) F.duvar.ek.push([s0, s1, y0, y1, renk, o]); else parca(B, F, s0, s1, y0, y1, renk, o); };
let tohum = 1; export const tohumla = (n) => { tohum = n; }, ras = () => { tohum = (Math.imul(tohum, 48271) >>> 0) % 2147483647; return tohum / 2147483647; }, isikli = () => (ras() < 0.42 ? [SICAK, 0.35 + ras() * 0.35] : [SICAK, 0.03]);
// pencere: s orta, y alt kenar
export const pencere = (B, F, s, y, w, h, ek) => tekPencere(B, F, s, y, w, h, ek);
export function balkon(B, F, s, y, w, d, renk, { h = 1, ic = '#8f8a84' } = {}) {
  const a = s - w / 2, b = s + w / 2, q = (S, Y, O) => F.P(S, Y, O), U = [F.d[0], 0, F.d[1]], E = [-F.d[0], 0, -F.d[1]]; tekPencere(B, F, s, y + 0.05, w - 0.5, 2.2, { sadeCam: true });
  parca(B, F, a, b, y - 0.14, y + h, renk, d); cokgen(B, [q(a, y - 0.14, 0), q(a, y - 0.14, d), q(a, y + h, d), q(a, y + h, 0)], renk, E); cokgen(B, [q(b, y - 0.14, 0), q(b, y - 0.14, d), q(b, y + h, d), q(b, y + h, 0)], renk, U);
  if (B.mobil) { B.A.cok([q(a, y + h, 0), q(b, y + h, 0), q(b, y + h, d), q(a, y + h, d)], ic, UST); return; }
  B.A.cok([q(a, y - 0.14, 0), q(b, y - 0.14, 0), q(b, y - 0.14, d), q(a, y - 0.14, d)], renk, ALT); B.A.cok([q(a, y, 0), q(b, y, 0), q(b, y, d), q(a, y, d)], ic, UST); B.A.cok(dort(F, a, b, y, y + h, d - 0.06), renk, F.n.map((v) => -v));
}
// duvarlar: araziye inen sıvalı (ek.tip ile taş) duvar, altı taş subasman, engel; köşelerde iniş borusu; yüzleri döndürür
export function duvarlar(B, P, y0, h, renk, ek = {}) {
  const L = yuzler(P); L.forEach((F, i) => { duvarKaydet(B, F, y0, y0 + h, renk, ek); B.engel.push([...F.a, ...F.b, 0.15]); if (!B.mobil && !ek.borusuz && h > 2.8 && i % 2 === 0) { const a = F.P(0.28, 0, 0.09), y = Math.min(y0, B.Y(a[0], a[2])) + 0.12; B.boru([a[0], y, a[2]], [a[0], y0 + h - 0.05, a[2]], 0.055, '#c4c7c5', { m: 5 }); } }); return L;
}
// saçak oluğu: yarım yuvarlak yerine üç yüzlü ince kanal
const oluk = (B, F, y) => { const r = '#c4c7c5'; parca(B, F, 0, F.L, y - 0.13, y - 0.01, r, 0.11, TIP.METAL); cokgen(B, [F.P(0, y - 0.01, 0), F.P(F.L, y - 0.01, 0), F.P(F.L, y - 0.01, 0.11), F.P(0, y - 0.01, 0.11)], '#8f9492', UST, TIP.METAL); cokgen(B, [F.P(0, y - 0.13, 0), F.P(F.L, y - 0.13, 0), F.P(F.L, y - 0.13, 0.11), F.P(0, y - 0.13, 0.11)], r, ALT, TIP.METAL); };
// dört yana eğimli nervürlü sac dam
export function kirma(B, W, [a, b, c, d], y, sacak, yuk, renk, alt, tavan = '#d9d4c9') {
  const x0 = a - sacak, z0 = b - sacak, x1 = c + sacak, z1 = d + sacak, uzun = x1 - x0 >= z1 - z0, g = Math.min(x1 - x0, z1 - z0) / 2, xo = (x0 + x1) / 2, zo = (z0 + z1) / 2, q = (u, v, h = 0) => { const w = W(u, v); return [w[0], y + h, w[1]]; };
  const T0 = uzun ? [x0 + g, zo] : [xo, z0 + g], T1 = uzun ? [x1 - g, zo] : [xo, z1 - g], K = dik([x0, z0, x1, z1]), t = (p) => q(...p, yuk), k = K.map((p) => q(...p)); // K: 0 (x0,z1) 1 (x1,z1) 2 (x1,z0) 3 (x0,z0)
  const YZ = uzun ? [[k[0], k[1], t(T1), t(T0)], [k[1], k[2], t(T1)], [k[2], k[3], t(T0), t(T1)], [k[3], k[0], t(T0)]] : [[k[0], k[1], t(T1)], [k[1], k[2], t(T0), t(T1)], [k[2], k[3], t(T0)], [k[3], k[0], t(T1), t(T0)]];
  YZ.forEach((N, i) => { cokgen(B, N, renk, UST, TIP.SAC); const F = yuz(W(...K[i]), W(...K[(i + 1) % 4])); parca(B, F, 0, F.L, y - 0.24, y, alt, 0, TIP.METAL); if (!B.mobil) oluk(B, F, y); });
  cokgen(B, K.map((p) => q(...p, -0.24)), tavan, ALT, TIP.PVC);
}
// köşeleri verilen dörtgenin üstüne beşik dam: mahya kuzey kenarın ortasından güney kenarın ortasına; P sırası GB, GD, KD, KB
export function besik(B, P, y, yuk, renk, alt, { sacak = 0.45, duvar } = {}) {
  const [gb, gd, kd, kb] = P, m = ara(ara(gb, gd, 0.5), ara(kb, kd, 0.5), 0.5), E = P.map((q) => { const l = uz(m, q); return ara(m, q, 1 + (sacak * 1.4) / l); }), t = (q, h) => [q[0], y + h, q[1]], G = ara(E[0], E[1], 0.5), K = ara(E[3], E[2], 0.5);
  cokgen(B, [t(E[3], 0), t(E[0], 0), t(G, yuk), t(K, yuk)], renk, UST, TIP.SAC); cokgen(B, [t(E[1], 0), t(E[2], 0), t(K, yuk), t(G, yuk)], renk, UST, TIP.SAC); cokgen(B, E.map((q) => t(q, -0.22)), '#d9d4c9', ALT, TIP.PVC);
  yuzler(E).forEach((F, i) => { if (i % 2) { parca(B, F, 0, F.L, y - 0.22, y, alt, 0, TIP.METAL); if (!B.mobil) oluk(B, F, y); } else B.A.cok([F.P(0, y - 0.22), F.P(F.L, y - 0.22), F.P(F.L, y), F.P(F.L / 2, y + yuk), F.P(0, y)], alt, F.n); });
  yuzler(P).forEach((F, i) => { if (i % 2 === 0) cokgen(B, [F.P(0, y - 0.05, 0.01 + sacak * 1.05), F.P(F.L, y - 0.05, 0.01 + sacak * 1.05), F.P(F.L / 2, y + yuk * 0.95, 0.01 + sacak * 1.05)], duvar ?? alt, F.n); });
}
// yüze eşit aralıklı pencere sırası; ek.atla(s, kat): o pencere çizilmez
export const sira = (B, F, y0, kat, kh, adim, w, h, ek = {}) => {
  const n = Math.max(1, Math.floor((F.L - 1.6) / adim)); if (F.duvar && Math.abs(F.duvar.y0 - y0) < 0.01 && izgara(B, F, { ...ek, kat, kh, n, P: adim, pay: (F.L - n * adim) / 2, w, h, alt: ek.y ?? 1.05 })) return;
  for (let k = 0; k < kat; k++) for (let e = 0; e < n; e++) { const s = F.L / 2 + (e - (n - 1) / 2) * adim; if (!ek.atla?.(s, k)) pencere(B, F, s, y0 + k * kh + (ek.y ?? 1.05), w, h, ek); }
};
// B.boru ve B.kutu'nun G'si: parça düz renk yerine sıvalı (ya da verilen türde) çizilir, ayrı çizim açmaz. kot: yağmur kirinin başladığı yükseklik
export const sivaAg = (B, kot, tip = TIP.SIVA) => ({ i: [], cok(N, renk, dis, { nk } = {}) { const l = Math.hypot(dis[0], dis[2]), t = l > 0.3 ? [-dis[2] / l, dis[0] / l] : [1, 0]; B.C.cok(N, renk, dis, { nk, kod: (i) => [0, 60 + ((N[i][0] * t[0] + N[i][2] * t[1]) % 40), tip, 0, l > 0.3 ? Math.max(0.5, N[i][1] - kot) : 5] }); } });
// duvarı dolanan silme: kat döşemesinin alnı ya da saçak altı. Öne çıkar, üstü ve altı kapalı, köşede komşusuyla birleşir; telefonda düz şerit. kes: { yüz: [s0, s1] } o aralık boş (kapı, merdiven penceresi)
export function silme(B, L, y, h, renk, { d = 0.07, haric = [], kes = {} } = {}) {
  L.forEach((F, i) => { if (haric.includes(i)) return; const K = kes[i], uc = B.mobil ? 0 : d; for (const [a, b] of K ? [[-uc, K[0]], [K[1], F.L + uc]] : [[-uc, F.L + uc]]) { if (b - a < 0.05) continue; if (B.mobil) { pano(B, F, a, b, y, y + h, renk, 0.02); continue; }
    parca(B, F, a, b, y, y + h, renk, d); cokgen(B, [F.P(a, y + h, d), F.P(b, y + h, d), F.P(b, y + h, 0), F.P(a, y + h, 0)], renk, UST); cokgen(B, [F.P(a, y, d), F.P(b, y, d), F.P(b, y, 0), F.P(a, y, 0)], renk, ALT); } });
}
// araziye serilen yol şeridi: P köşeleri, g genişlik; sık bölünür ki tepeye oturup batmasın
export function serit(B, P, g, renk, e = 0.09, { kapali = false, gece } = {}) {
  const adim = B.mobil ? 7 : 3.2, N = []; const S = kapali ? [...P, P[0]] : P; for (let i = 1; i < S.length; i++) { const n = Math.max(1, Math.round(uz(S[i - 1], S[i]) / adim)); for (let k = 0; k < n; k++) N.push(ara(S[i - 1], S[i], k / n)); } if (!kapali) N.push(S.at(-1));
  const m = N.length, K = N.map((q, i) => { const a = N[kapali ? (i - 1 + m) % m : Math.max(0, i - 1)], b = N[kapali ? (i + 1) % m : Math.min(m - 1, i + 1)], d = uz(a, b) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, l1 = uz(a, q) || 1, l2 = uz(q, b) || 1, c = ((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) / l1 / l2, w = (g / 2) * Math.min(1.5, 1 / Math.sqrt(Math.max(0.3, (1 + c) / 2))); return [-1, 0, 1].map((s) => { const x = q[0] + nx * w * s, z = q[1] + nz * w * s; return [x, B.Y(x, z) + e + (B.mobil ? 0.04 : 0), z]; }); });
  for (let i = 0; i < (kapali ? m : m - 1); i++) { const a = K[i], b = K[(i + 1) % m]; for (const s of g > 2.4 && !B.mobil ? [0, 1] : [-1]) { const [l, r] = s < 0 ? [0, 2] : [s, s + 1]; B.A.cok([a[l], b[l], b[r], a[r]], renk, UST, { gece }); } }
}
// araziye serilen daire ya da halka (ic = 0: dolu)
export function daire(B, [x, z], r, renk, { ic = 0, e = 0.1, n = B.mobil ? 14 : 28 } = {}) {
  const H = ic ? [ic, r] : B.mobil ? [0, r] : [0, r / 2, r], q = (R, k) => { const a = (k / n) * 2 * Math.PI, X = x + R * Math.cos(a), Z = z + R * Math.sin(a); return [X, B.Y(X, Z) + e, Z]; };
  for (let h = 1; h < H.length; h++) for (let k = 0; k < n; k++) B.A.cok(H[h - 1] ? [q(H[h - 1], k), q(H[h], k), q(H[h], k + 1), q(H[h - 1], k + 1)] : [q(0, 0), q(H[h], k), q(H[h], k + 1)], renk, UST);
}
// dört direkli kamelya: beton taban, masa ve iki oturak, dört yana eğimli dam
export function kamelya(B, [x, z], aci, { yari = 1.7, dam = '#1f6b52', alt = '#17503d', ahsap = '#6e4a34', duzDam = false } = {}) {
  const W = cerceve([x, z], aci), y = Math.max(B.Y(x, z), ...dunya(W, [-yari, -yari, yari, yari]).map((q) => B.Y(...q))) + 0.08, U = W.U, k = (u, v, a, b, y0, y1, r, o) => B.kutu(...W(u, v), a, b, y + y0, y + y1, r, { U, ...o });
  k(0, 0, yari, yari, -0.9, 0, '#b9b4aa'); for (const s of [-1, 1]) for (const t of [-1, 1]) k(s * (yari - 0.15), t * (yari - 0.15), 0.07, 0.07, 0, 2.35, ahsap, { ust: false });
  if (duzDam) k(0, 0, yari + 0.35, yari + 0.35, 2.35, 2.62, dam, { alt: true }); else { const q = (s, t, h) => { const w = W(s * (yari + 0.4), t * (yari + 0.4)); return [w[0], y + h, w[1]]; }, K = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, t]) => q(s, t, 2.3)); K.forEach((a, i) => B.M.cok([a, K[(i + 1) % 4], q(0, 0, 3.35)], dam, UST)); B.A.cok(K, alt, ALT); }
  if (B.mobil) return; k(0, 0, 0.8, 0.4, 0.68, 0.76, ahsap, { alt: true }); k(0, 0, 0.1, 0.1, 0, 0.68, ahsap, { ust: false }); for (const s of [-1, 1]) { k(0, s * 0.95, 1.1, 0.18, 0.4, 0.47, ahsap, { alt: true }); for (const t of [-0.8, 0.8]) k(t, s * 0.95, 0.05, 0.15, 0, 0.4, ahsap, { ust: false }); }
}
// Türk bayrağı: direk ve dalgalı kumaş. Oranlar 2893 sayılı kanunun ek çizelgesine göre: ay dış çap 1/2, iç çap 2/5, yıldız 1/4; dış daire merkezi uçkurdan 1/2
export function bayrak(B, [x, z], h, en, yon) {
  const y = B.Y(x, z), a = Math.cos(yon), b = Math.sin(yon), n = [-b, 0, a], m = B.mobil ? 6 : 14, L = en * 1.5, dal = (u) => Math.sin((u / L) * 5.2) * en * 0.09 * Math.min(1, u / L / 0.25), q = (u, v, o = 0) => { const w = dal(u) + o; return [x + a * (u + 0.12) + n[0] * w, y + h - 0.4 - en + v - (u / L) ** 1.5 * en * 0.12, z + b * (u + 0.12) + n[2] * w]; };
  B.boru([x, y - 0.5, z], [x, y + h, z], 0.16, '#d8dbdd', { r2: 0.09, uc: true, G: B.M }); B.kutu(x, z, 0.7, 0.7, y - 0.6, y + 0.35, '#c9c5bb');
  for (const s of [-1, 1]) { const N = n.map((v) => v * s); for (let i = 0; i < m; i++) { const u0 = (L * i) / m, u1 = (L * (i + 1)) / m; B.A.cok([q(u0, 0), q(u1, 0), q(u1, en), q(u0, en)], '#c8102e', N, { gece: [SICAK, 0.12] }); }
    const o = s * 0.04, D = B.mobil ? 10 : 20, dc = 0.5 * en, R = 0.25 * en, ic = dc + 0.0625 * en, r = 0.2 * en, kes = Math.acos((R * R + 0.0625 ** 2 * en * en - r * r) / (2 * R * 0.0625 * en)), kesI = Math.PI - Math.acos((r * r + 0.0625 ** 2 * en * en - R * R) / (2 * r * 0.0625 * en));
    for (let i = 0; i < D; i++) { const t = [i / D, (i + 1) / D].map((k) => [kes + (2 * Math.PI - 2 * kes) * k, kesI + (2 * Math.PI - 2 * kesI) * k]); B.A.cok([q(dc + R * Math.cos(t[0][0]), en / 2 + R * Math.sin(t[0][0]), o), q(dc + R * Math.cos(t[1][0]), en / 2 + R * Math.sin(t[1][0]), o), q(ic + r * Math.cos(t[1][1]), en / 2 + r * Math.sin(t[1][1]), o), q(ic + r * Math.cos(t[0][1]), en / 2 + r * Math.sin(t[0][1]), o)], '#f6f4f0', N, { gece: [SICAK, 0.2] }); }
    const yc = ic - r + en / 3 + 0.125 * en, yr = 0.125 * en, ko = (k, e) => q(yc + e * Math.cos(Math.PI + (k * Math.PI) / 5), en / 2 + e * Math.sin(Math.PI + (k * Math.PI) / 5), o); for (let k = 0; k < 10; k += 2) B.A.cok([q(yc, en / 2, o), ko(k - 1, yr * 0.382), ko(k, yr), ko(k + 1, yr * 0.382)], '#f6f4f0', N, { gece: [SICAK, 0.2] }); }
}
// veri işlevlerinin ortak kısmı: P tabanlarının altındaki mahalle binasını kaldırır, tabanları 'ozel' (yalnız çarpışma) olarak ekler; adı 'teras' ile başlayan taban yalnız yer açar, üstünde yürünür
export function yerAc(sehir, on, TABAN, { sil = [], temiz = [] } = {}) {
  const T = Object.values(TABAN), O = T.map(orta), once = sehir.binalar.length, KT = [...T, ...temiz], X = KT.flat().map((q) => q[0]), Z = KT.flat().map((q) => q[1]), k = [Math.min(...X) - 30, Math.min(...Z) - 30, Math.max(...X) + 30, Math.max(...Z) + 30];
  sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return true; if (!Array.isArray(b.p[0])) { const n = b.p.length / 2; let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i] / n; z += b.p[i + 1] / n; } if (x < k[0] || x > k[2] || z < k[1] || z > k[3]) return true; } const p = cift(b.p), m = orta(p); if (m[0] < k[0] || m[0] > k[2] || m[1] < k[1] || m[1] > k[3]) return true; return !(KT.some((t) => icinde(...m, t) || p.some((q) => icinde(...q, t))) || O.some((q) => icinde(...q, p)) || sil.some((q) => icinde(...q, p))); });
  const silinen = once - sehir.binalar.length; for (const [ad, p] of Object.entries(TABAN)) if (!ad.startsWith('teras')) sehir.binalar.push({ id: `ozel-tutak-${on}-${ad}`, p: p.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true }); return silinen;
}
export const tutakMi = (sehir) => !!sehir?.tutakIlce || (Array.isArray(sehir?.binalar) && !!sehir.yollar?.some((y) => y.ad === 'Tutak çarşısı') && (sehir.tutakIlce = true)); // bir kez tanınan ilçe işaretlenir: caddenin adı sonra gerçek adına çevrilir (tutak-sokak.js)
// ilçenin on bin duvarından yapıya uzak olanı baştan eler: yapının daireleri (…_YER; ilce.js sehir.yapiYeri) + 150 m dışında kalana 'bos' hiç sorulmaz. Elenmeden önce otuz okulun duvar işi açılışta
// bilgisayarda 45, telefonda 75 sn sürüyordu. Yeri bilinmeyen yapıda hiçbir duvar elenmez. Denetim: araclar/ilce-veri-olc.mjs
export const uzakDuvar = (sehir, pay = 150) => { const Y = sehir.yapiYeri; if (!Array.isArray(Y) || !Y.length || !Y.every((y) => Number.isFinite(y.r))) return () => false; return (w) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const ek = (x, z) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }, p = w.p ?? w; if (Array.isArray(p[0])) for (const q of p) ek(q[0], q[1]); else for (let i = 0; i < p.length; i += 2) ek(p[i], p[i + 1]); return Y.every((y) => { const r = y.r + pay; return x1 < y.x - r || x0 > y.x + r || z1 < y.z - r || z0 > y.z + r; }); }; };
export const duvarAyikla = (sehir, bos) => { const uzakta = uzakDuvar(sehir); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => uzakta(w) || !cift(w.p ?? w).some((q, i, L) => bos(...q) || (i && sirala(9, (k) => ara(L[i - 1], q, (k + 1) / 10)).some((s) => bos(...s))))); if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !bos(x, z)); };
