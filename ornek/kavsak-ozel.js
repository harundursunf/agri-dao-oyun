// Iğdır kavşağının ve çevre yolunun kendine özgü yapıları (videodan ve uydudan): çekme katlı pembe ev, siyah camlı uzun dükkân, çapraz korkuluklu balkon, otelin çatı çardağı, ocak bandı, kafes kule,
//   sac sundurmalar, kemer dam; bina.js'in çizdiği binaların üstüne konan parçalar (renkli dikmeler, tabela, ek kat) ve dükkân önündeki küçük mal. Yerler: kavsak-veri.js, ortak parçalar: kavsak-yapi.js.
import { cerceve, dunya, yuz, cokgen, duzlem, parca, duvarlar, tekPencere, dukkan, balkon, ara, uz, sirala, TIP, SICAK, SOGUK } from './tutak-ortak.js';
import { dukkanKenar } from './merkez-cephe.js';
import { YAPI, CAMLI } from './kavsak-veri.js';
import { IS, NO } from './kavsak-levha.js';
import { cekmeKat, sundurma, lastik, varil, yigin, moloz, paletli, kereste, hurda, telCit } from './kavsak-yapi.js';

const UST = [0, 1, 0], ALT = [0, -1, 0], KIR = '#a8272f';
const rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const nokta = (B, p, r) => B.engel.push([p[0], p[1], p[0] + 0.01, p[1], r]);
const kose = (W, u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; };
const dik = ([a, b, c, d]) => [[a, d], [c, d], [c, b], [a, b]];
const levha = (B, F, s0, s1, y0, y1, no, o = 0.03, solgun = 1) => B.levha.push({ F, s: [s0, s1], y: [y0, y1], o, no, solgun });
// yüz boyunca kiriş: o yüzden uzaklık, k yarı kalınlık
const kiris = (B, F, s0, s1, y0, y1, o, k, renk, ek = {}) => { const p = F.P((s0 + s1) / 2, 0, o); B.kutu(p[0], p[2], (s1 - s0) / 2, k, y0, y1, renk, { U: F.d, alt: true, ...ek }); };
const direk = (B, F, s, y0, y1, o, k, renk, ek = {}) => { const p = F.P(s, 0, o); B.kutu(p[0], p[2], k, k, y0, y1, renk, { U: F.d, ust: false, ...ek }); };

// bina.js'in çizdiği binanın kotları: kot zemin, zY zemin katın boyu, kY kat boyu, dam gövdenin üstü; F(k): k. kenarın dışa bakan yüzü (kapı, pencere hesabı bina.js ile aynı)
const KY = { apartman: 3, mustakil: 2.9, resmi: 3.4, depo: 4 };
export function yapiKot(B, id) {
  const q = YAPI.get(id); if (!q) return null; const { p, ek } = q, n = p.length / 2, K = (i) => [p[(i % n) * 2], p[(i % n) * 2 + 1]], on = ek.onKot && ek.onYuz?.length ? ek.onYuz : null;
  const kot = on ? on.reduce((a, k) => a + B.Y(...K(k)) + B.Y(...K(k + 1)), 0) / (2 * on.length) : Math.max(...sirala(n, (i) => B.Y(...K(i)))), kY = ek.katYuk ?? KY[ek.tur] ?? 3, zY = ek.dukkan ? ek.dYuk ?? 3.8 : kY; let s = 0; for (let i = 0; i < n; i++) { const a = K(i), b = K(i + 1); s += a[0] * b[1] - b[0] * a[1]; }
  return { kot, kY, zY, kat: ek.kat ?? 1, dam: kot + zY + ((ek.kat ?? 1) - 1) * kY, F: (k) => (s < 0 ? yuz(K(k), K(k + 1)) : yuz(K(k + 1), K(k))), P: sirala(n, K), ek };
}

// ================= genel parçalar =================
// dış dikdörtgenden iç dikdörtgene yükselen sac etek (saçak)
export function etek(B, W, R0, R1, y0, y1, renk, alin) {
  const D = dik(R0), I = dik(R1), t = (q, y) => kose(W, ...q, y); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cokgen(B, [t(D[i], y0), t(D[j], y0), t(I[j], y1), t(I[i], y1)], renk, UST, TIP.SAC); const F = yuz(W(...D[i]), W(...D[j])); parca(B, F, 0, F.L, y0 - 0.26, y0, alin, 0, TIP.METAL); if (!B.mobil) B.A.cok([t(D[i], y0 - 0.26), t(D[j], y0 - 0.26), t(I[j], y0 - 0.26), t(I[i], y0 - 0.26)], '#cbbdac', ALT); }
}
// damın üstünde ayaklı düz çelik sundurma
export function catiSac(B, W, [u0, v0, u1, v1], y, { h = 1.7, renk = '#33373a', kol = '#4a4d50', tasma = 0.9 } = {}) {
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, nu = Math.max(1, Math.round((u1 - u0) / 5)), nv = Math.max(1, Math.round((v1 - v0) / 5)); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) if (!i || !j || i === nu || j === nv) B.kutu(...W(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv), 0.07, 0.07, y, y + h, kol, { U: W.U, ust: false });
  B.kutu(...W(um, vm), (u1 - u0) / 2 + tasma, (v1 - v0) / 2 + tasma, y + h, y + h + 0.24, renk, { U: W.U, alt: true, ustRenk: '#4b4f52' });
}
// dam çardağı: çerçeve, iki yönde ince kirişler
export function cardak(B, W, [u0, v0, u1, v1], y, { h = 2.9, renk = '#2c4a3c', izgara = '#dfe3df', adim = 2.1 } = {}) {
  const G = B.M, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, a = (u1 - u0) / 2, b = (v1 - v0) / 2, k = (u, v, x, z, y0, y1, r) => B.kutu(...W(u, v), x, z, y0, y1, r, { U: W.U, alt: true, G }); for (const s of [-1, 1]) { k(um, vm + s * b, a, 0.09, y + h - 0.3, y + h, renk); k(um + s * a, vm, 0.09, b, y + h - 0.3, y + h, renk); }
  const nu = Math.round((2 * a) / (B.mobil ? adim * 2 : adim)), nv = Math.round((2 * b) / (B.mobil ? adim * 2 : adim)); for (let i = 1; i < nu; i++) k(u0 + (2 * a * i) / nu, vm, 0.05, b, y + h - 0.2, y + h - 0.04, izgara); for (let j = 1; j < nv; j++) k(um, v0 + (2 * b * j) / nv, a, 0.05, y + h - 0.12, y + h + 0.02, izgara); const mv = Math.max(1, Math.round((2 * b) / 4.6)); for (const s of [-1, 1]) for (let j = 0; j <= mv; j++) k(um + s * a, v0 + (2 * b * j) / mv, 0.1, 0.1, y, y + h - 0.3, renk);
}
// çapraz dolgulu demir korkuluk: yüzden o uzaklıkta, y ayak kotu
export function caprazKorkuluk(B, F, s0, s1, y, o, { h = 1, adim = 1.5, renk = '#eceae4' } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / adim)), q = (i, t) => F.P(s0 + ((s1 - s0) * i) / n, y + t, o), ince = !B.mobil; for (const t of [h, 0.1]) kiris(B, F, s0, s1, y + t - 0.05, y + t, o, 0.03, renk, { G: B.M, alt: ince });
  for (let i = 0; i <= n; i++) direk(B, F, s0 + ((s1 - s0) * i) / n, y, y + h, o, 0.025, renk, { G: B.M }); for (let i = 0; i < n; i++) { B.boru(q(i, 0.08), q(i + 1, h - 0.05), 0.022, renk, { m: 3, G: B.M }); if (ince) B.boru(q(i + 1, 0.08), q(i, h - 0.05), 0.022, renk, { m: 3, G: B.M }); }
}
// kemerli sac dam: u boyunca uzar, v yönünde kemer
export function kemerDam(B, W, [u0, v0, u1, v1], y, yuk, renk, { n = B.mobil ? 6 : 10, yan = '#b9b7a8', alt = true } = {}) {
  const q = (u, k) => { const t = (k / n) * Math.PI; return kose(W, u, (v0 + v1) / 2 - ((v1 - v0) / 2) * Math.cos(t), y + yuk * Math.sin(t)); }; for (let k = 0; k < n; k++) { const N = [q(u0, k), q(u1, k), q(u1, k + 1), q(u0, k + 1)], t = ((k + 0.5) / n) * Math.PI, dv = -Math.cos(t), dis = [W.V[0] * dv, Math.sin(t) + 0.2, W.V[1] * dv]; cokgen(B, N, renk, dis, TIP.SAC); if (alt) B.A.cok(N.map((p) => [p[0], p[1] - 0.05, p[2]]), '#8d8a83', dis.map((c) => -c)); }
  for (const [u, s] of [[u0, -1], [u1, 1]]) cokgen(B, sirala(n + 1, (k) => q(u, k)), yan, [W.U[0] * s, 0, W.U[1] * s], TIP.SAC);
}
// kafes kule: dört ayak, çapraz bağ, tepede anten; dibinde tel çit ve pano
export function kule(B, p, { h = 30, e = 1.4, uc = 0.35, renk = '#9aa1a5' } = {}) {
  const g = B.Y(...p), n = B.mobil ? 6 : 13, K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], r = (t) => Math.max(uc, e + ((uc - e) * t) / 0.86), q = ([s, t], k) => { const a = r(k / n); return [p[0] + s * a, g + (h * k) / n, p[1] + t * a]; }, G = B.M; for (const c of K) for (let k = 0; k < n; k++) B.boru(q(c, k), q(c, k + 1), 0.06, renk, { m: 3, G });
  for (let k = 0; k < n; k++) K.forEach((a, i) => { const b = K[(i + 1) % 4]; B.boru(q(k % 2 ? a : b, k), q(k % 2 ? b : a, k + 1), 0.03, renk, { m: 3, G }); if (!B.mobil) B.boru(q(a, k + 1), q(b, k + 1), 0.026, renk, { m: 3, G }); }); for (const [dy, m] of [[0.5, 0], [3, 0.6]]) for (let i = 0; i < 3; i++) { const a = m + (i * 2 * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a); B.kutu(p[0] + c * (uc + 0.45), p[1] + s * (uc + 0.45), 0.06, 0.15, g + h - dy - 1.9, g + h - dy, '#e4e6e6', { U: [c, s], alt: true, G }); }
  B.boru([p[0], g + h, p[1]], [p[0], g + h + 1.8, p[1]], 0.03, renk, { m: 3, G }); for (const y of [h * 0.72, h * 0.8]) B.boru([p[0] + r(y / h), g + y, p[1]], [p[0] + r(y / h) + 0.3, g + y, p[1]], 0.45, '#d9dbda', { m: B.mobil ? 6 : 12, uc: true, G }); for (const c of K) { const w = q(c, 0); B.kutu(w[0], w[2], 0.35, 0.35, g - 0.5, g + 0.25, '#949188'); } B.kutu(p[0] + 2.1, p[1] - 1.2, 0.35, 0.5, g - 0.2, g + 1.5, '#c9cbc8', {}); const R = 3; telCit(B, [[p[0] - R, p[1] - R], [p[0] + R, p[1] - R], [p[0] + R, p[1] + R], [p[0] - R, p[1] + R], [p[0] - R, p[1] - R]], { h: 1.8 }); nokta(B, p, e + 0.4);
}
// eğik kafes bant: a, b yerde [x, z], ya, yb yerden yükseklik
export function konveyor(B, [ax, az, ya, bx, bz, yb, renk = '#4b5450']) {
  const a = [ax, az], b = [bx, bz], L = uz(a, b), F = yuz(a, b), n = Math.max(2, Math.round(L / (B.mobil ? 3 : 1.5))), y = (t) => B.Y(...a) * (1 - t) + B.Y(...b) * t + ya + (yb - ya) * t, q = (t, o, h) => F.P(L * t, y(t) + h, o), G = B.M;
  for (const o of [-0.45, 0.45]) { for (const h of [0, 0.7]) B.boru(q(0, o, h), q(1, o, h), 0.045, renk, { m: 3, G }); for (let i = 0; i <= n; i++) { B.boru(q(i / n, o, 0), q(i / n, o, 0.7), 0.03, renk, { m: 3, G }); if (i < n) B.boru(q(i / n, o, i % 2 ? 0.7 : 0), q((i + 1) / n, o, i % 2 ? 0 : 0.7), 0.026, renk, { m: 3, G }); } }
  for (const [h, d] of [[0.62, UST], [0.55, ALT]]) B.A.cok([q(0, -0.4, h), q(1, -0.4, h), q(1, 0.4, h), q(0, 0.4, h)], '#2b2b2a', d); for (const t of [0.35, 0.92]) { const u = y(t); if (u - B.Y(...ara(a, b, t)) < 0.8) continue; for (const o of [-0.45, 0.45]) { const w = F.P(L * t, 0, o * 1.9); B.boru([w[0], B.Y(w[0], w[2]) - 0.2, w[2]], q(t, o, 0), 0.055, renk, { m: 3, G }); } } B.engel.push([...a, ...b, 0.6]);
}
export function silo(B, [x, z, aci]) { // ayaklı hazne: üstte beyaz sac gövde, altta huni
  const W = cerceve([x, z], aci), g = B.Y(x, z), q = (s, t, a, y) => kose(W, s * a, t * a, g + y), K = [[-1, 1], [1, 1], [1, -1], [-1, -1]], G = B.M; for (const [s, t] of K) B.kutu(...W(s * 1.1, t * 1.1), 0.09, 0.09, g - 0.3, g + 3.2, '#5f6663', { U: W.U, ust: false, G }); B.kutu(x, z, 1.25, 1.25, g + 3.1, g + 5.6, '#e4e4de', { U: W.U, ustRenk: '#d3d4ce' });
  K.forEach(([s, t], i) => { const [c, d] = K[(i + 1) % 4], m = [(s + c) / 2, (t + d) / 2]; B.A.cok([q(s, t, 1.25, 3.1), q(c, d, 1.25, 3.1), q(c, d, 0.35, 1.7), q(s, t, 0.35, 1.7)], '#c9cac4', [W.U[0] * m[0] + W.V[0] * m[1], -0.6, W.U[1] * m[0] + W.V[1] * m[1]]); }); if (!B.mobil) { for (let i = 0; i < 13; i++) B.kutu(...W(-1.36, 0), 0.03, 0.2, g + 0.3 + i * 0.4, g + 0.34 + i * 0.4, '#5f6663', { U: W.U, G }); for (const v of [-0.2, 0.2]) B.boru(kose(W, -1.36, v, g), kose(W, -1.36, v, g + 5.9), 0.025, '#5f6663', { m: 4, G }); } nokta(B, [x, z], 1.5);
}
// kulübe: sıvalı dört duvar, düz sac dam, kapı ve pencere (+v yüzünde)
export function kulubeKoy(B, [x, z, aci, a, b, h, renk, dam]) {
  const W = cerceve([x, z], aci), P = dunya(W, [-a, -b, a, b]), y0 = Math.max(...P.map((q) => B.Y(...q))) + 0.08, L = duvarlar(B, P, y0, h, renk, { borusuz: true }), F = L[0]; parca(B, F, 0.35, 1.2, y0, y0 + 2, '#5f6a6e', 0.04, TIP.METAL); if (F.L > 2.4) tekPencere(B, F, F.L - 0.9, y0 + 1, 0.9, 0.9, { sadeCam: true }); if (L[1].L > 2.6) tekPencere(B, L[1], L[1].L / 2, y0 + 1, 1, 0.9, { sadeCam: true });
  B.kutu(x, z, a + 0.3, b + 0.3, y0 + h, y0 + h + 0.16, dam, { U: W.U, alt: true, G: B.M });
}
// sac sundurma (kavsak-veri.js SACAK). iki: ortadan iki yana eğik, egik: arkadan öne, duz, kemer
export function sacak(B, q) {
  const W = cerceve(q.o, q.aci), [u0, v0, u1, v1] = q.r, P = dunya(W, q.r), y = Math.max(...P.map((p) => B.Y(...p))) + q.h, um = (u0 + u1) / 2, p = (u, v, h) => kose(W, u, v, y + h), lev = (N) => { duzlem(B, N, q.dam, UST, TIP.SAC); B.A.cok(N.map((c) => [c[0], c[1] - 0.06, c[2]]), '#8d8a83', ALT); }, V = [W.V[0], 0, W.V[1]], U = [W.U[0], 0, W.U[1]], ters = (n, s) => n.map((c) => c * s), alin = (N, n) => { B.A.cok(N, q.alin, n); if (!B.mobil) B.A.cok(N, '#8d8a83', ters(n, -1)); };
  if (q.tip === 'kemer') kemerDam(B, W, q.r, y - 0.4, 0.9, q.dam, { yan: q.alin }); else {
    const e = q.tip === 'iki' ? 0.55 : q.tip === 'egik' ? 0.6 : 0; if (q.tip === 'iki') { lev([p(u0, v0, 0), p(um, v0, e), p(um, v1, e), p(u0, v1, 0)]); lev([p(um, v0, e), p(u1, v0, 0), p(u1, v1, 0), p(um, v1, e)]); } else lev([p(u0, v0, e), p(u1, v0, e), p(u1, v1, 0), p(u0, v1, 0)]);
    const D = 0.34; for (const [v, s] of [[v0, -1], [v1, 1]]) { const h = q.tip === 'egik' && s < 0 ? e : 0; alin(q.tip === 'iki' ? [p(u0, v, -D), p(u1, v, -D), p(u1, v, 0.05), p(um, v, e + 0.05), p(u0, v, 0.05)] : [p(u0, v, h - D), p(u1, v, h - D), p(u1, v, h + 0.05), p(u0, v, h + 0.05)], ters(V, s)); } for (const [u, s] of [[u0, -1], [u1, 1]]) alin(q.tip === 'egik' ? [p(u, v0, e - D), p(u, v1, -D), p(u, v1, 0.05), p(u, v0, e + 0.05)] : [p(u, v0, -D), p(u, v1, -D), p(u, v1, 0.05), p(u, v0, 0.05)], ters(U, s));
  }
  const n = Math.max(1, Math.round((u1 - u0 - 0.8) / 5)); for (const v of v1 - v0 < 4.2 && q.tip === 'duz' ? [(v0 + v1) / 2] : [v0 + 0.35, v1 - 0.35]) for (let i = 0; i <= n; i++) { const w = W(u0 + 0.4 + ((u1 - u0 - 0.8) * i) / n, v); B.kutu(...w, 0.075, 0.075, B.Y(...w) - 0.3, y - 0.1 + (q.tip === 'egik' && v < 0 ? 0.4 : 0), q.direk, { U: W.U, ust: false, G: B.M }); nokta(B, w, 0.2); }
  if (q.yazi) { const F = yuz(P[0], P[1]), en = Math.min(F.L * 0.4, 2.6); levha(B, F, F.L / 2 - en / 2, F.L / 2 + en / 2, y - 0.3, y - 0.3 + en / 4 * 0.9, q.yazi, 0.04); }
}

// ================= kavşağın evleri (kullanıcının havadan videosu) =================
// pembe ev: dört katın üstünde kırmızı sac etek, içerde çekme kat ve kırma dam; doğu yüzü sağır, birkaç küçük pencere, köşede koyu balkon boşluğu
export function pembeEv(B) {
  const K = yapiKot(B, 'g-buyuk-agri-41'); if (!K) return; const W = cerceve([-5541.5, -3837.2], -12.65), y = K.dam, pembe = '#dba6a2', R = [1.6, -15.4, 13.5, -1.6]; etek(B, W, [-0.65, -17.65, 15.75, 0.65], R, y + 0.3, y + 1.65, KIR, '#8a2a2b'); cekmeKat(B, W, R, y, { h: 3.05, renk: pembe, dam: KIR, yuk: 2.6, alt: 1.86, w: 1.3, boy: 0.82, adim: 2.4 });
  { const c = W(12.2, -9.4), D = cerceve(c, -12.65), k = (u, v, a, b, y0, y1, r, ek) => B.kutu(...D(u, v), a, b, y0, y1, r, { U: D.U, ...ek }), F = yuz(D(1.35, 1.9), D(1.35, -1.9)); k(0, 0, 1.3, 1.9, y + 3.2, y + 4.7, '#e6e0d8'); k(0.1, 0, 1.6, 2.1, y + 4.7, y + 4.84, KIR, { alt: true }); for (let i = 0; i < 4; i++) tekPencere(B, F, 0.5 + i * 0.93, y + 3.75, 0.72, 0.75, { sadeCam: true, o: 0.03 }); } // damın doğusundaki çatı penceresi
  const F = K.F(1), kat = (n) => K.kot + K.zY + (n - 1) * K.kY, kucuk = (s, yy, w = 0.6, h = 0.68) => tekPencere(B, F, s, yy, w, h, { sadeCam: true, stil: 1, cerceve: '#6d6a66', o: 0.03 }); for (const s of [7.3, 10]) kucuk(s, kat(3) + 1.15); for (const s of [5, 7.3, 8.3, 9.6]) kucuk(s, kat(2) + 1.15); for (const s of [4.8, 7.3, 8.3, 9.4]) kucuk(s, kat(1) + 1.15); kucuk(3.4, K.kot + 1.7); tekPencere(B, F, 10.2, K.kot + 1.25, 1.5, 1.15);
  { const a = 0.75, b = 5.1, y0 = kat(3) + 0.05, y1 = kat(3) + 2.5; parca(B, F, a, b, y0, y1, '#2a2527', 0.02); parca(B, F, a + 1.4, a + 2.4, y0 + 0.1, y0 + 2.1, '#454c52', 0.03, TIP.PVC); for (const s of [a, b]) direk(B, F, s, y0 - 0.1, y1 + 0.1, 0.05, 0.08, '#e3cfca'); kiris(B, F, a - 0.1, b + 0.1, y1, y1 + 0.16, 0.06, 0.08, '#e3cfca'); kiris(B, F, a, b, y0 + 0.95, y0 + 1.02, 0.07, 0.03, '#d8d6cf', { G: B.M }); if (!B.mobil) for (let i = 1; i < 14; i++) direk(B, F, a + ((b - a) * i) / 14, y0, y0 + 0.95, 0.07, 0.012, '#d8d6cf', { G: B.M }); }
}
// blok boyunca siyah camlı tek katlı dükkân, açık renk düz dam
export function camliDukkan(B) {
  const W = cerceve(CAMLI.o, CAMLI.aci), r = CAMLI.r, P = dunya(W, r), y0 = Math.max(...P.map((p) => B.Y(...p))) + 0.12, h = 4.1, [on, dogu] = duvarlar(B, P, y0, h, '#24272a', { borusuz: true }), n = 6, b = (on.L - 0.5) / n, um = (r[0] + r[2]) / 2, vm = (r[1] + r[3]) / 2;
  for (let i = 0; i < n; i++) dukkan(B, on, 0.25 + i * b + 0.05, 0.25 + (i + 1) * b - 0.05, y0 + 0.1, y0 + 2.95); dukkan(B, dogu, 0.4, 3.4, y0 + 0.1, y0 + 2.95); for (const F of [on, dogu]) { parca(B, F, 0, F.L, y0 + 3.08, y0 + h, '#141618', 0.12, TIP.PVC); B.A.cok([F.P(0, y0 + 3.02, 0.13), F.P(F.L, y0 + 3.02, 0.13), F.P(F.L, y0 + 3.08, 0.13), F.P(0, y0 + 3.08, 0.13)], '#cfd6d8', F.n, { gece: [SOGUK, 0.9] }); }
  B.kutu(...W(um, vm), (r[2] - r[0]) / 2 + 0.28, (r[3] - r[1]) / 2 + 0.28, y0 + h, y0 + h + 0.24, '#dad9d3', { U: W.U, alt: true, ustRenk: '#c4c3bb' }); levha(B, on, on.L / 2 - 2.1, on.L / 2 + 2.1, y0 + 3.2, y0 + 3.98, NO['OTO GALERİ'], 0.15);
  for (const [u, v, a, c, t] of [[3, -4.8, 1.2, 0.6, 1.1], [6.2, -5.4, 0.5, 0.4, 0.8], [11.6, -5, 0.45, 0.35, 0.75]]) { B.kutu(...W(u, v), a, c, y0 + h + 0.24, y0 + h + 0.24 + t, '#e6e6e1', { U: W.U, G: B.M }); if (!B.mobil) B.kutu(...W(u, v + c), a * 0.7, 0.02, y0 + h + 0.4, y0 + h + 0.12 + t, '#3b4043', { U: W.U }); }
  for (let i = 0; i < 3; i++) { const p = W(2.4 + i * 5, 1.5); B.kutu(...p, 0.3, 0.3, B.Y(...p) - 0.1, B.Y(...p) + 0.5, '#8f8b82', { U: W.U, ustRenk: '#4f6b3f' }); nokta(B, p, 0.4); }
}
// kuzeydoğu köşesi: iki evin önünde bir boy balkon, beyaz kolon ve çapraz korkuluk; üstünü damın saçağı örter
export function kuzeydoguBalkon(B) {
  const a = yapiKot(B, 'kv-kuzeydogu-a'), b = yapiKot(B, 'kv-kuzeydogu-b'); if (!a || !b) return; const Fa = a.F(3), Fb = b.F(3), F = yuz(Fa.a, Fb.b), kot = (a.kot + b.kot) / 2, y1 = Math.min(a.kot + a.zY, b.kot + b.zY) - 0.1, ust = Math.max(a.dam, b.dam) - 0.1, D = 1.75, n = 8, ak = '#efede7';
  kiris(B, F, 0, F.L, y1 - 0.2, y1, D / 2, D / 2, '#dcd8ce', { ustRenk: '#a9a59c' }); caprazKorkuluk(B, F, 0.1, F.L - 0.1, y1, D - 0.08, { h: 1.05, adim: 1.75 }); for (const s of [0.1, F.L - 0.1]) { const E = yuz([F.P(s, 0, 0)[0], F.P(s, 0, 0)[2]], [F.P(s, 0, D)[0], F.P(s, 0, D)[2]]); kiris(B, E, 0, D, y1 + 1, y1 + 1.05, 0, 0.03, ak, { G: B.M }); }
  for (let i = 0; i <= n; i++) { const s = 0.15 + ((F.L - 0.3) * i) / n, p = F.P(s, 0, D - 0.1); direk(B, F, s, B.Y(p[0], p[2]) - 0.3, ust - 0.2, D - 0.1, 0.12, ak); nokta(B, [p[0], p[2]], 0.2); } kiris(B, F, -0.1, F.L + 0.1, ust - 0.45, ust - 0.15, D - 0.1, 0.13, ak);
  const N = [F.P(-0.5, ust + 0.35, -0.2), F.P(F.L + 0.5, ust + 0.35, -0.2), F.P(F.L + 0.5, ust - 0.12, D + 0.45), F.P(-0.5, ust - 0.12, D + 0.45)]; duzlem(B, N, '#8e2129', UST, TIP.SAC); B.A.cok(N.map((p) => [p[0], p[1] - 0.06, p[2]]), '#b9a48e', ALT); cokgen(B, [N[3], N[2], [N[2][0], N[2][1] - 0.2, N[2][2]], [N[3][0], N[3][1] - 0.2, N[3][2]]], '#7a1f25', F.n, TIP.METAL);
}
// güneybatıdaki yeşil hol: yola bakan kalkanında iki yüksek kepenk, ortada camlı büro
export function yesilHol(B) {
  const K = yapiKot(B, 'g-vatan-567'); if (!K) return; const F = K.F(2), y = K.kot + 0.05; for (const s of [1.5, F.L - 6.7]) { dukkan(B, F, s, s + 5.2, y, y + 4.5, { kapali: true }); for (const t of [s - 0.12, s + 5.32]) direk(B, F, t, y, y + 4.7, 0.08, 0.1, '#e3e6e2'); kiris(B, F, s - 0.22, s + 5.42, y + 4.55, y + 4.8, 0.08, 0.1, '#e3e6e2'); }
  const a = F.L / 2 - 3.6, b = F.L / 2 + 3.6; dukkan(B, F, a, b, y + 0.1, y + 2.9, {}); parca(B, F, a - 0.1, b + 0.1, y + 3, y + 3.35, '#1f2a26', 0.12, TIP.PVC); levha(B, F, F.L / 2 - 3, F.L / 2 + 3, y + 3.5, y + 4.62, NO['İŞ MAKİNESİ'], 0.08); kiris(B, F, a - 0.5, b + 0.5, y + 2.95, y + 3.08, 0.75, 0.75, '#24493a');
}

// ================= yol boyundaki apartmanlar =================
// yüzün önüne düşey renkli bant: [s0, s1]
export const bantlar = (B, F, L, y0, y1, renk, o = 0.05) => { for (const [a, b] of L) parca(B, F, a, b, y0, y1, renk, o); };
export function buyukAgri(B) {
  { const K = yapiKot(B, 'g-buyuk-agri-38'); if (K) { const F = K.F(6); parca(B, F, 0, F.L, K.kot, K.dam + 0.1, '#4b5257', 0.04); for (let k = 0; k < K.kat; k++) tekPencere(B, F, F.L / 2, K.kot + K.zY + (k - 0.45) * K.kY, 1.1, 0.7, { sadeCam: true, o: 0.06 }); } } // koyu merdiven bölümü
  { const K = yapiKot(B, 'g-buyuk-agri-24'); if (K) { const y0 = K.kot + K.zY, y1 = K.dam + 0.95, R = '#3f9aa0'; for (const [k, L] of [[6, [0.05, 7, 14.2, 21.1]], [7, [0.05, 7.6, 15.4, 23.3]]]) bantlar(B, K.F(k), L.map((s) => [s, s + 1.45]), y0, y1, R); } }
}
export function batiOtelleri(B) {
  { const K = yapiKot(B, 'kv-otel-komsu'); if (K) { const F = K.F(0), W = cerceve([-5916, -3621], -15), y0 = K.kot + K.zY, m = F.L / 2; catiSac(B, W, [-19.6, -15.6, -0.4, -0.4], K.dam, { h: 2, tasma: 1 }); parca(B, F, m - 2, m + 2, y0, K.dam + 0.5, '#eceeeb', 0.05); for (const s of [m - 2.15, m + 2.15]) parca(B, F, s - 0.13, s + 0.13, K.kot, K.dam + 0.5, '#7b6455', 0.14);
    for (let k = 0; k < K.kat - 1; k++) { const y = y0 + k * K.kY; cokgen(B, [F.P(m - 1.35, y + 2.55, 0.07), F.P(m + 1.35, y + 2.55, 0.07), F.P(m, y + 0.75, 0.07)], '#25282b', F.n, TIP.PVC); if (!B.mobil) cokgen(B, [F.P(m - 0.42, y + 2.55, 0.08), F.P(m + 0.42, y + 2.55, 0.08), F.P(m, y + 1.9, 0.08)], '#eceeeb', F.n); balkon(B, F, F.L - 2.6, y + 0.1, 3.6, 1.25, '#e9e6df'); }
    for (const [a, b] of [[0.3, m - 0.4], [m + 0.4, F.L - 0.3]]) sundurma(B, F, a, b, K.kot + 2.92, 2.7, '#2c6fae', { dus: 0.4 }); } }
  { const K = yapiKot(B, 'kv-otel-komsu-2'); if (K) { const p = cerceve([-5865.6, -3650.3], -15)(-6, -8), y = K.dam + 2.2; for (const [a, b] of [[-0.35, -0.3], [0.35, -0.3], [0, 0.4]]) B.boru([p[0] + a, y - 1, p[1] + b], [p[0] + a * 0.7, y + 5.4, p[1] + b * 0.7], 0.035, '#7d8488', { m: 3, G: B.M }); for (let i = 0; i < 3; i++) { const t = i * 2.1, c = Math.cos(t), s = Math.sin(t); B.kutu(p[0] + c * 0.5, p[1] + s * 0.5, 0.06, 0.14, y + 3.4, y + 5.3, '#e6e8e8', { U: [c, s], alt: true, G: B.M }); } } } // damdaki küçük anten
  { const K = yapiKot(B, 'g-sanayi-57'); if (K) { const F = K.F(3); sundurma(B, F, 0.1, F.L - 0.1, K.kot + 2.86, 2.4, '#3a3f43', { dus: 0.3 }); } }
  { const K = yapiKot(B, 'g-vatan-576'); if (K) { let F = K.F(0); for (let k = 1; k < 6; k++) { const G = K.F(k); if (G.L > 8 && G.n[2] < F.n[2]) F = G; } levha(B, F, F.L / 2 - 4.4, F.L / 2 + 4.4, K.dam - 0.25, K.dam + 1.4, 'ertur-uzun', 0.62); } } // otelin adı, yola bakan saçağın önünde
}
export function agaOtel(B) { // sekiz katlı siyah blok: ışıklı ince dikmeler, tabela, giriş saçağı, damda çardak
  const K = yapiKot(B, 'g-yeni-mahalle-153'); if (!K) return; const D = K.F(0), G = K.F(3), y0 = K.kot + K.zY + 0.2, y1 = K.dam + 0.35, W = cerceve([-4514, -4085.7], -3); for (const [F, L] of [[D, [7.6, 8.5, 19.6, 20.5, D.L - 0.35]], [G, [0.35, G.L - 0.35]]]) for (const s of L) B.A.cok([F.P(s - 0.06, y0, 0.05), F.P(s + 0.06, y0, 0.05), F.P(s + 0.06, y1, 0.05), F.P(s - 0.06, y1, 0.05)], '#d8cfb8', F.n, { gece: [SICAK, 0.95] });
  levha(B, D, 0.9, 6.7, K.dam - 1.35, K.dam - 0.26, 'aga', 0.08); levha(B, G, G.L / 2 - 3.7, G.L / 2 + 3.7, K.kot + 3.05, K.kot + 4.4, 'aga', 0.1); kiris(B, G, G.L / 2 - 3, G.L / 2 + 3, K.kot + 2.75, K.kot + 2.98, 1.1, 1.1, '#17181a', { G: B.M }); const p = G.P(G.L / 2, 0, 1.1); B.kutu(p[0], p[2], 2.6, 0.8, K.kot + 2.72, K.kot + 2.745, '#f3efe2', { U: G.d, alt: true, ust: false, gece: [SICAK, 0.9] });
  cardak(B, W, [0.7, -15, 12.5, -0.8], K.dam, {});
}
// üst geçidin güneyindeki iki yeni blok: beyaz dikmeler, ortada kemerli alınlık
export function kemerliBlok(B, id, KN) { const K = yapiKot(B, id); if (!K) return; for (const k of KN) { const F = K.F(k), n = Math.max(2, Math.round(F.L / 6.2)), R = 2.5, m = F.L / 2; for (let i = 0; i <= n; i++) { const s = Math.min(F.L - 0.28, Math.max(0.28, (F.L * i) / n)); parca(B, F, s - 0.26, s + 0.26, K.kot, K.dam + 0.45, '#efede7', 0.13); } cokgen(B, [F.P(m - R, K.dam - 0.1, 0.16), F.P(m + R, K.dam - 0.1, 0.16), ...sirala(9, (i) => { const t = (i / 8) * Math.PI; return F.P(m + R * Math.cos(t), K.dam + 0.5 + R * 0.8 * Math.sin(t), 0.16); })], '#efede7', F.n); cokgen(B, sirala(9, (i) => { const t = (i / 8) * Math.PI; return F.P(m + 1.4 * Math.cos(t), K.dam + 0.45 + 1.15 * Math.sin(t), 0.18); }), '#3b444a', F.n, TIP.PVC); } }
export function kuleCevresi(B) { // v01
  { const K = yapiKot(B, 'g-yeni-mahalle-194'); if (K) { const F = K.F(0), n = B.mobil ? 8 : 15, adim = (K.dam - K.kot - 2.6) / n, N = K.F(3), m = N.L / 2, [x, , z] = N.P(m, 0, -1.15);
    for (let i = 0; i < n; i++) tekPencere(B, F, F.L / 2, K.kot + 1.7 + i * adim, 0.6, B.mobil ? 1.1 : 0.85, { sadeCam: true });
    parca(B, N, m - 1.9, m + 1.9, K.kot, K.dam + 0.5, '#e9e8e3', 0.3); B.kutu(x, z, 1.9, 1.45, K.dam + 0.2, K.dam + 2.9, '#efeeea', { U: N.d, ustRenk: '#a9a59b' }); if (!B.mobil) for (let k = 1; k < K.kat; k++) tekPencere(B, N, m, K.kot + K.zY + (k - 1) * K.kY + 0.6, 1.1, 1.5, { o: 0.32, sadeCam: true });
  } }
  { const K = yapiKot(B, 'g-ahmedi-hani-kuzey-55'); if (K) for (const k of [1, 0]) { const F = K.F(k), n = Math.floor(F.L / (B.mobil ? 3.4 : 1.7)), y = K.dam - 1.75; parca(B, F, 0.05, F.L - 0.05, y - 0.35, y - 0.13, '#efe9df', 0.08); parca(B, F, 0.05, F.L - 0.05, K.dam - 0.3, K.dam - 0.08, '#efe9df', 0.08); if (k) for (let i = 0; i < n; i++) tekPencere(B, F, (F.L * (i + 0.5)) / n, y, B.mobil ? 2 : 1.05, 1.25, { sadeCam: true, o: 0.05 }); } }
}
export function pembeOrta(B) { // yolun kuzeyindeki yeşil apartmanın pembe orta bölümü
  { const K = yapiKot(B, 'g-yeni-mahalle-545'); if (K) { const F = K.F(3), m = F.L / 2; parca(B, F, m - 2.7, m + 2.7, K.kot + K.zY, K.dam + 1.7, '#d6a09c', 0.06); for (const s of [m - 2.8, m + 2.8]) parca(B, F, s - 0.14, s + 0.14, K.kot + K.zY, K.dam + 1.7, '#efede7', 0.12); for (let k = 1; k < K.kat; k++) tekPencere(B, F, m, K.kot + K.zY + (k - 1) * K.kY + 0.95, 2.6, 1.5, { o: 0.08 }); cokgen(B, [F.P(m - 3, K.dam + 1.7, 0.1), F.P(m + 3, K.dam + 1.7, 0.1), F.P(m, K.dam + 2.9, 0.1)], '#efede7', F.n); } }
}
export function kemerDamli(B) { // briket evin kemerli sac damı
  { const K = yapiKot(B, 'g-yeni-mahalle-536'); if (K) kemerDam(B, cerceve([-4387.5, -4095.6], -87.5), [-0.3, -0.3, 14.2, 11.8], K.dam + 0.45, 2.3, '#a9b283', { yan: '#8f8a80', alt: false }); }
}

// ================= dükkân tabelası ve kapı önü =================
export function dukkanTabela(B, q) { // q: kavsak-veri.js DUKKAN öğesi; zemin kotu bina.js ile aynı hesap (ön yüzlerin uçları)
  let kot = 0; for (const k of q.on) { const e = dukkanKenar(q.p, k); kot += (B.Y(e.ax, e.az) + B.Y(e.bx, e.bz)) / (2 * q.on.length); } const E = dukkanKenar(q.p, q.k), F0 = yuz([E.ax, E.az], [E.bx, E.bz]), ters = F0.n[0] * E.nx + F0.n[2] * E.nz < 0, F = ters ? yuz([E.bx, E.bz], [E.ax, E.az]) : F0, Y = kot + q.dYuk, alt = Y - (q.balkon ? 0.93 : 0.76);
  for (const b of q.bol) {
    const t = rast(b.s + q.x, q.z), no = NO[b.is]; if (no === undefined || b.en < 1.9 || t < 0.1) continue; const h = q.balkon ? 0.66 : 0.68 + 0.22 * rast(q.z, b.s), en = Math.min(b.en - 0.28, h * 5.33 * 1.12), c = ters ? E.L - b.s - b.en / 2 : b.s + b.en / 2, s0 = c - en / 2, s1 = c + en / 2, o = B.mobil ? 0.2 : 0.22, renk = IS[no][2]; levha(B, F, s0, s1, alt, alt + h, no, o, t > 0.86 ? 0.74 : t > 0.6 ? 0.88 : 1); if (B.mobil) continue;
    for (const [N, n] of [[[[s0, alt, 0], [s1, alt, 0], [s1, alt, o], [s0, alt, o]], ALT], [[[s0, alt + h, 0], [s1, alt + h, 0], [s1, alt + h, o], [s0, alt + h, o]], UST], [[[s0, alt, 0], [s0, alt, o], [s0, alt + h, o], [s0, alt + h, 0]], [-F.d[0], 0, -F.d[1]]], [[[s1, alt, 0], [s1, alt, o], [s1, alt + h, o], [s1, alt + h, 0]], [F.d[0], 0, F.d[1]]]]) B.A.cok(N.map((p) => F.P(...p)), renk, n);
  }
  if (q.sundurma) sundurma(B, F, 0.25, F.L - 0.25, Y - 0.98, Math.min(3, Math.max(2.2, q.yol - 2.4)), q.sundurma, { dus: 0.42 });
}
function masa(B, p, aci) { const W = cerceve(p, aci), g = B.Y(...p), k = (u, v, a, b, y0, y1, r, e) => B.kutu(...W(u, v), a, b, g + y0, g + y1, r, { U: W.U, ...e }), R = ['#a8322c', '#e6e3da', '#2f6d56', '#3f5f8f'][Math.floor(rast(...p) * 4)]; k(0, 0, 0.36, 0.36, 0.7, 0.74, '#e9e6de', { alt: true }); k(0, 0, 0.05, 0.05, 0, 0.7, '#8b8f92', { ust: false }); for (const [u, v] of [[-0.66, 0], [0.66, 0], [0, -0.66], [0, 0.66]]) { k(u, v, 0.2, 0.2, 0.4, 0.45, R, { alt: !B.mobil }); k(u * 1.3, v * 1.3, u ? 0.02 : 0.2, u ? 0.2 : 0.02, 0.4, 0.84, R); k(u, v, 0.17, 0.02, 0, 0.4, '#8b8f92', { ust: false }); if (!B.mobil) k(u, v, 0.02, 0.17, 0, 0.4, '#8b8f92', { ust: false }); } nokta(B, p, 0.55); }
function kasalar(B, p, aci) { const W = cerceve(p, aci), g = B.Y(...p), R = ['#2f7a4a', '#b3322d', '#2f5f9a', '#c9a227'], U = ['#c8642a', '#7a9a3a', '#a8322c', '#d9b13a', '#8a6a4a']; for (let i = 0; i < 3; i++) { const u = (i - 1) * 0.6, n = 1 + Math.floor(rast(p[0] + i, p[1]) * 3), r = R[Math.floor(rast(p[1], i) * 4)]; for (let k = 0; k < (B.mobil ? 1 : n); k++) B.kutu(...W(u, 0), 0.27, 0.19, g + k * 0.28, g + (B.mobil ? n : k + 1) * 0.28 - 0.02, r, { U: W.U, ust: false }); B.kutu(...W(u, 0), 0.24, 0.16, g + n * 0.28 - 0.1, g + n * 0.28 - 0.04, U[Math.floor(rast(i, p[0]) * 5)], { U: W.U }); } nokta(B, p, 0.6); }
function demir(B, p, aci) { const W = cerceve(p, aci), g = B.Y(...p), R = ['#7d8488', '#6b5146', '#8f9497', '#5a4a42'], n = B.mobil ? 4 : 9; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = -0.65 + (1.3 * i) / (n - 1), h = 1.9 + 0.7 * rast(i + p[0], s); B.boru(kose(W, u, s * 0.42, g), kose(W, u, -s * 0.08, g + h), 0.028, R[(i + (s > 0 ? 1 : 0)) % 4], { m: 4 }); } for (const u of [-0.75, 0.75]) for (const s of [-1, 1]) B.boru(kose(W, u, s * 0.45, g - 0.1), kose(W, u, 0, g + 1.7), 0.035, '#3f4447', { m: 4 }); B.boru(kose(W, -0.8, 0, g + 1.66), kose(W, 0.8, 0, g + 1.66), 0.035, '#3f4447', { m: 4 }); nokta(B, p, 0.7); }
function hali(B, p, aci) { const W = cerceve(p, aci), g = B.Y(...p), R = [['#8a2430', '#d9b98a'], ['#2f4a7a', '#d8d0bc'], ['#7a5a34', '#e0cfa8'], ['#2f5f4a', '#cfae6a'], ['#a83a2c', '#2b2f45']]; for (const u of [-1.15, 1.15]) B.boru(kose(W, u, 0, g - 0.1), kose(W, u, 0, g + 2.1), 0.04, '#6d7478', { m: 5 }); B.boru(kose(W, -1.25, 0, g + 2.05), kose(W, 1.25, 0, g + 2.05), 0.035, '#6d7478', { m: 5 }); for (let i = 0; i < 3; i++) { const [a, b] = R[Math.floor(rast(p[0] + i, p[1]) * 5)], u0 = -1.08 + i * 0.73, u1 = u0 + 0.68; for (const s of [-1, 1]) { const N = [W.V[0] * s, 0, W.V[1] * s], q = (u, y, o) => kose(W, u, s * o, g + y); B.A.cok([q(u0, 0.55, 0.12), q(u1, 0.55, 0.12), q(u1, 2.08, 0.05), q(u0, 2.08, 0.05)], a, N); if (!B.mobil) { B.A.cok([q(u0 + 0.09, 0.66, 0.125), q(u1 - 0.09, 0.66, 0.125), q(u1 - 0.09, 1.96, 0.066), q(u0 + 0.09, 1.96, 0.066)], b, N); B.A.cok([q(u0 + 0.16, 0.76, 0.13), q(u1 - 0.16, 0.76, 0.13), q(u1 - 0.16, 1.86, 0.08), q(u0 + 0.16, 1.86, 0.08)], a, N); } } } B.engel.push([...W(-1.15, 0), ...W(1.15, 0), 0.16]); }
function cop(B, p, aci) { const W = cerceve(p, aci), g = B.Y(...p), r = rast(...p) < 0.5 ? '#4f6b52' : '#7d8385'; B.kutu(...p, 0.62, 0.46, g + 0.16, g + 1.02, r, { U: W.U, alt: true, ust: false, G: B.M }); B.kutu(...p, 0.66, 0.5, g + 1.02, g + 1.1, '#3b4043', { U: W.U, G: B.M }); if (!B.mobil) { B.kutu(...p, 0.6, 0.3, g + 1.1, g + 1.2, '#3b4043', { U: W.U, G: B.M }); for (const u of [-0.5, 0.5]) for (const v of [-0.36, 0.36]) B.kutu(...W(u, v), 0.08, 0.03, g, g + 0.17, '#1c1c1d', { U: W.U }); for (const u of [-0.69, 0.69]) B.kutu(...W(u, 0), 0.03, 0.2, g + 0.82, g + 0.9, '#3b4043', { U: W.U }); } nokta(B, p, 0.62); }
// ESYA ve KAPI_ONU öğesi
export function esyaKoy(B, e) {
  const [tur, x, z, a, b, c, d] = e, p = [x, z]; if (tur === 'lastik') lastik(B, p, B.mobil ? Math.min(a, 5) : a, Math.round(x)); else if (tur === 'varil') varil(B, p, a); else if (tur === 'yigin') yigin(B, p, a, b, c); else if (tur === 'moloz') moloz(B, p, a); else if (tur === 'paletli') paletli(B, p, a, b); else if (tur === 'kereste') kereste(B, p, a, { boy: b, en: c, h: d }); else if (tur === 'hurda') hurda(B, p, a, Math.round(z)); else ({ masa, kasa: kasalar, demir, hali, cop })[tur]?.(B, p, a);
}
