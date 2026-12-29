// Iğdır kavşağının ve çevre yolunun yapı parçaları: akaryakıt sundurması ve direkli levhası, yaya üst geçidi, elektrik direkleri, bahçe duvarı, tel çit, sürgülü kapı,
//   sac sundurma, bitmemiş betonarme iskelet, otobüs durağı, yol boyunun eşyası (lastik yığını, varil, palet, kum, tuğla, hurda). Örgü: eleskirt-ortak.js, cephe: tutak-ortak.js.
//   B.levha: bölgenin tabela listesi (kavsak-levha.js). Bütün parçalar engeli B.engel'e yazar.
import { cerceve, dunya, yuz, cokgen, duzlem, duvarlar, kirma, sira, ara, uz, sirala, icinde, TIP, SICAK, SOGUK } from './tutak-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
const rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const nokta = (B, p, r) => B.engel.push([p[0], p[1], p[0] + 0.01, p[1], r]);
const kose = (W, u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; };
const levha = (B, F, s0, s1, y0, y1, no, o = 0.02) => B.levha.push({ F, s: [s0, s1], y: [y0, y1], o, no });

// ---- akaryakıt istasyonunun sundurması ----
// r: [u0, v0, u1, v1]; alin [üst renk, alt şerit]; yazi: levha hücresi, yazıldığı yüzler (0 +v, 1 +u, 2 −v, 3 −u); ada: pompa adaları [u, v] (v boyunca uzar: dik = true)
export function istasyon(B, W, r, { h = 5.1, kal = 0.85, alin = ['#1f8f98', '#e9e7e0'], yazi, yuz: Y = [0], direk = [], ada = [], dik = false, dam = '#b9b7ae', direkRenk = '#d8d9d5' } = {}) {
  const [u0, v0, u1, v1] = r, P = dunya(W, r), y = Math.max(...P.map((q) => B.Y(...q))) + h, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, k = (u, v, a, b, y0, y1, renk, ek) => B.kutu(...W(u, v), a, b, y0, y1, renk, { U: W.U, ...ek });
  k(um, vm, (u1 - u0) / 2, (v1 - v0) / 2, y, y + kal * 0.68, alin[0], { G: B.M, ust: false }); k(um, vm, (u1 - u0) / 2 + 0.015, (v1 - v0) / 2 + 0.015, y + kal * 0.68, y + kal, alin[1], { G: B.M, ustRenk: dam });
  B.A.cok(P.map((q) => [q[0], y, q[1]]), '#d9dad6', ALT); const nu = Math.max(2, Math.round((u1 - u0) / 4.5)), nv = Math.max(1, Math.round((v1 - v0) / 4.5)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) k(u0 + ((i + 0.5) * (u1 - u0)) / nu, v0 + ((j + 0.5) * (v1 - v0)) / nv, 0.45, 0.22, y - 0.03, y - 0.005, '#f1f2ee', { gece: [SOGUK, 0.95], alt: true, ust: false });
  for (const [u, v] of direk) { const p = W(u, v), g = B.Y(...p); k(u, v, 0.19, 0.19, g - 0.3, y, direkRenk, { ust: false, G: B.mobil ? B.A : B.M }); k(u, v, 0.24, 0.24, g - 0.3, g + 0.9, alin[0], {}); nokta(B, p, 0.34); }
  for (const [u, v] of ada) { const a = dik ? 0.55 : 2.1, b = dik ? 2.1 : 0.55, g = B.Y(...W(u, v)); k(u, v, a, b, g - 0.2, g + 0.16, '#a29f96'); for (const s of [-0.95, 0.95]) pompa(B, W, dik ? u : u + s, dik ? v + s : v, dik, alin[0]); const c = dik ? [W(u, v - 2.1), W(u, v + 2.1)] : [W(u - 2.1, v), W(u + 2.1, v)]; B.engel.push([...c[0], ...c[1], 0.55]); }
  if (yazi) for (const i of Y) { const F = yuz(P[i], P[(i + 1) % 4]), en = Math.min(F.L * 0.5, 7), b = kal * 0.62; levha(B, F, F.L / 2 - en / 2, F.L / 2 + en / 2, y + kal * 0.03, y + kal * 0.03 + b, yazi, 0.03); }
  return y;
}
function pompa(B, W, u, v, dik, renk) { // iki yüzü ekranlı pompa, hortumu yanında
  const p = W(u, v), g = B.Y(...p) + 0.16, U = dik ? W.V : W.U, V = [-U[1], U[0]]; B.kutu(...p, 0.42, 0.24, g, g + 1.75, '#e6e6e1', { U, G: B.M }); B.kutu(...p, 0.44, 0.26, g + 1.45, g + 1.8, renk, { U, G: B.M }); if (B.mobil) return;
  for (const s of [-1, 1]) { B.kutu(p[0] + V[0] * s * 0.25, p[1] + V[1] * s * 0.25, 0.27, 0.012, g + 0.98, g + 1.34, '#1a2024', { U, gece: [SOGUK, 0.5] }); B.kutu(p[0] + V[0] * s * 0.27 + U[0] * 0.34, p[1] + V[1] * s * 0.27 + U[1] * 0.34, 0.05, 0.06, g + 0.7, g + 1.1, '#17181a', { U }); }
}
// iki direkli yüksek levha: panolar [[y0, y1, en, hücre, renk], …] iki yüzlü (hücre null: yazısız düz pano); aci: levhanın eni (u) yönü, +v ve −v'ye bakar
export function direkliLevha(B, p, aci, panolar, { ara: a = 0.7, h, renk = '#e4e4df', r = 0.13 } = {}) {
  const W = cerceve(p, aci), g = B.Y(...p); for (const s of [-1, 1]) { const q = W(s * a, 0); B.boru([q[0], g - 0.5, q[1]], [q[0], g + h, q[1]], r, renk, { m: B.mobil ? 5 : 10, uc: true, G: B.mobil ? B.A : B.M }); nokta(B, q, r + 0.15); } B.kutu(...p, a + 0.5, 0.5, g - 0.4, g + 0.22, '#949188', { U: W.U });
  for (const [y0, y1, en, no, zemin = no === null ? '#1d1f22' : '#8b8f91'] of panolar) { B.kutu(...p, en / 2, 0.16, g + y0, g + y1, zemin, { U: W.U, alt: true, G: B.M }); if (no !== null) for (const s of [1, -1]) levha(B, yuz(W((-s * en) / 2, s * 0.16), W((s * en) / 2, s * 0.16)), 0, en, g + y0, g + y1, no, 0.02); }
}

// ---- yaya üst geçidi: a → b güverte, uçlarında bir yana inen merdiven. Merdiven kapalı (engel): güverteye çıkılmaz ki altından geçen araba yukarı sıçramasın ----
export function ustGecit(B, a, b, inis, { h = 5.9, en = 1.25, renk = '#6a7796', koyu = '#4f5a76' } = {}) {
  const L = uz(a, b), W = cerceve(a, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI), y = Math.max(B.Y(...a), B.Y(...b), B.Y(...ara(a, b, 0.5))) + h, G = B.mobil ? B.A : B.M, q = (u, v, Y) => kose(W, u, v, Y), ince = !B.mobil, n = Math.round(L / (ince ? 2.4 : 4.8));
  B.kutu(...W(L / 2, 0), L / 2, en, y - 0.34, y, koyu, { U: W.U, alt: true, ustRenk: '#9a9a96', G }); const cubuk = (p, r, k, c = renk) => B.boru(p, r, k, c, { m: ince ? 5 : 3, G });
  for (const s of [-1, 1]) { const v = s * en; for (const [t, k] of [[1.15, 0.05], [0.6, 0.025], [0.18, 0.025]]) if (ince || t > 1) cubuk(q(0, v, y + t), q(L, v, y + t), k); for (let i = 0; i <= n; i++) { const u = (L * i) / n; cubuk(q(u, v, y), q(u, v, y + 1.15), 0.03); if (ince && i < n) cubuk(q(u, v, y + 0.05), q(u + L / n, v, y + 1.12), 0.018); }
    const N = [W.V[0] * s, 0, W.V[1] * s], sac = [q(0, v, y - 0.34), q(L, v, y - 0.34), q(L, v, y + 0.16), q(0, v, y + 0.16)].map((p) => [p[0] + N[0] * 0.03, p[1], p[2] + N[2] * 0.03]); G.cok(sac, renk, N); }
  inis.forEach((c, i) => { // c: merdivenin yere değdiği nokta
    const e = i ? L : 0, bas = W(e, 0), D = uz(bas, c), M = cerceve(bas, (Math.atan2(c[1] - bas[1], c[0] - bas[0]) * 180) / Math.PI), yer = B.Y(...c), m = (u, v, Y) => kose(M, u, v, Y), orta2 = D * 0.52, yo = y - (y - yer) * 0.5, KOL = [[en + 0.2, y, orta2 - 0.7, yo], [orta2 + 0.7, yo, D, yer]]; B.kutu(...M(en * 0.5, 0), en * 0.7 + 0.3, 0.95, y - 0.2, y, koyu, { U: M.U, alt: true, ustRenk: '#9a9a96', G }); B.kutu(...M(orta2, 0), 0.72, 0.95, yo - 0.16, yo, koyu, { U: M.U, alt: true, ustRenk: '#9a9a96', G });
    for (const [u0, y0, u1, y1] of KOL) { const k = ince ? Math.round((y0 - y1) / 0.18) : 7; for (let j = 0; j < k; j++) { const u = u0 + ((j + 0.5) * (u1 - u0)) / k, Y = y0 - ((j + 1) * (y0 - y1)) / k; B.kutu(...M(u, 0), Math.abs(u1 - u0) / k / 2 + 0.02, 0.88, Y - 0.05, Y, '#83837f', { U: M.U, alt: true, G }); } for (const v of [-0.92, 0.92]) { const N = [M.V[0] * Math.sign(v), 0, M.V[1] * Math.sign(v)]; for (const t of [1, -1]) G.cok([m(u0, v, y0 - 0.28), m(u1, v, y1 - 0.28), m(u1, v, y1 + 0.06), m(u0, v, y0 + 0.06)], koyu, N.map((z) => z * t)); cubuk(m(u0, v, y0 + 1), m(u1, v, y1 + 1), 0.035); if (ince) { cubuk(m(u0, v, y0 + 0.55), m(u1, v, y1 + 0.55), 0.02); for (let j = 0; j <= 4; j++) { const t = j / 4, u = u0 + (u1 - u0) * t, Y = y0 + (y1 - y0) * t; cubuk(m(u, v, Y), m(u, v, Y + 1), 0.02); } } } }
    for (const [u, v, Y] of [[0, -0.85, y], [0, 0.85, y], [en + 0.5, -0.85, y], [en + 0.5, 0.85, y], [orta2, -0.85, yo], [orta2, 0.85, yo]]) { const p = M(u, v); B.kutu(...p, 0.11, 0.11, B.Y(...p) - 0.5, Y - 0.1, koyu, { U: M.U, ust: false, G }); if (Y === y) nokta(B, p, 0.25); } B.engel.push([...M(en + 1.5, 0), ...M(D + 0.4, 0), 0.95]);
  });
}

// ---- elektrik direkleri. aci: hattın yönü ----
const izolator = (B, p, y) => { if (!B.mobil) B.boru([p[0], y, p[1]], [p[0], y + 0.22, p[1]], 0.05, '#5a4636', { m: 5, uc: true }); };
export function elektrikDirek(B, p, aci, tur = 'h', { h = 9.5 } = {}) {
  const W = cerceve(p, aci), g = B.Y(...p), q = (u, v, y) => kose(W, u, v, g + y), ince = !B.mobil; let uc = [];
  if (tur === 'kafes') { // dört köşe kafes, yukarı doğru daralır
    const e = (y) => 0.42 - (0.3 * y) / h, K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], n = ince ? 8 : 4, D = '#6b5d50'; for (const [s, t] of K) B.boru(q(s * e(0), t * e(0), -0.4), q(s * e(h), t * e(h), h), 0.045, D, { m: ince ? 4 : 3 }); for (let i = 0; i < n; i++) { const y0 = (h * i) / n, y1 = (h * (i + 1)) / n; K.forEach((a, j) => { const b = K[(j + 1) % 4], [c, d] = i % 2 ? [b, a] : [a, b]; B.boru(q(c[0] * e(y0), c[1] * e(y0), y0), q(d[0] * e(y1), d[1] * e(y1), y1), 0.025, D, { m: 3 }); }); }
    B.kutu(...p, 0.06, 1.1, g + h - 0.35, g + h - 0.22, D, { U: W.U, alt: true }); uc = [-0.95, 0, 0.95].map((v) => [v, h - 0.2]); nokta(B, p, 0.55);
  } else if (tur === 'h') { // iki ağaç direk, arada trafo sehpası
    for (const v of [-1.05, 1.05]) { B.boru(q(0, v, -0.4), q(0, v, h), 0.14, '#6a5644', { r2: 0.1, m: ince ? 8 : 5, uc: true }); nokta(B, W(0, v), 0.25); } for (const y of [h - 0.25, h - 1.9]) B.kutu(...p, 0.06, 1.5, g + y, g + y + 0.13, '#55585a', { U: W.U, alt: true }); if (ince) { B.boru(q(0, -1.05, h - 2.2), q(0, 1.05, h - 0.4), 0.03, '#55585a', { m: 4 }); B.boru(q(0, 1.05, h - 2.2), q(0, -1.05, h - 0.4), 0.03, '#55585a', { m: 4 }); }
    B.kutu(...p, 0.5, 1.1, g + 3.6, g + 3.72, '#55585a', { U: W.U, alt: true }); B.kutu(...p, 0.42, 0.62, g + 3.72, g + 4.75, '#7d8583', { U: W.U }); if (ince) { for (const v of [-0.62, 0.62]) for (let i = -2; i <= 2; i++) B.kutu(...W(i * 0.15, v * 1.08), 0.02, 0.06, g + 3.85, g + 4.6, '#6d7573', { U: W.U }); for (const v of [-0.35, 0, 0.35]) B.boru(q(0, v, 4.75), q(0, v, 5.1), 0.045, '#5a4636', { m: 5, uc: true }); } B.kutu(...W(0.2, 1.05), 0.16, 0.26, g + 1.3, g + 2.1, '#8d9391', { U: W.U, alt: true }); uc = [-1.35, 0, 1.35].map((v) => [v, h - 0.12]);
  } else { B.boru(q(0, 0, -0.4), q(0, 0, h), 0.15, '#a29d93', { r2: 0.09, m: ince ? 8 : 5, uc: true }); B.kutu(...p, 0.05, 0.95, g + h - 0.4, g + h - 0.28, '#6d7072', { U: W.U, alt: true }); uc = [-0.85, 0, 0.85].map((v) => [v, h - 0.28]); nokta(B, p, 0.28); }
  for (const [v, y] of uc) izolator(B, W(0, v), g + y); return uc.map(([v, y]) => q(0, v, y + 0.2));
}
export function teller(B, D) { // ardışık direklerin uçları arasında sarkan üç tel
  if (B.mobil) return; for (let i = 1; i < D.length; i++) D[i].forEach((b, j) => { const a = D[i - 1][j], n = 5, s = uz([a[0], a[2]], [b[0], b[2]]) * 0.022, q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * s * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < n; k++) if (B.tel) B.tel.push([q(k / n), q((k + 1) / n), 0.014]); else B.boru(q(k / n), q((k + 1) / n), 0.014, '#26282a', { m: 3 }); }); // B.tel: levha ağına yazılır, gölge düşürmez (ince telin gölgesi yolda kesik çizgi oluyordu)
}

// ---- bahçe: duvar, tel çit, kapı ----
export const duvarCiz = (B, P, { h = 1.6, renk = '#a39d92', ust = '#b9b3a6', kal = 0.2 } = {}) => { for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], h, kal, renk, { ust }); };
export function telCit(B, P, { h = 1.7, renk = '#7d8480', adim = B.mobil ? 5 : 2.5 } = {}) {
  const G = B.mobil ? B.A : B.M; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = uz(a, b), n = Math.max(1, Math.round(L / adim)), q = (t, y) => { const w = ara(a, b, t); return [w[0], B.Y(...w) + y, w[1]]; }; for (let k = 0; k <= n; k++) B.boru(q(k / n, -0.2), q(k / n, h), 0.035, renk, { m: 4, G, uc: true }); for (let k = 0; k < n; k++) for (const y of B.mobil ? [h - 0.04, h * 0.5] : [h - 0.04, h * 0.76, h * 0.52, h * 0.28, 0.12]) B.boru(q(k / n, y), q((k + 1) / n, y), 0.012, renk, { m: 3, G }); B.engel.push([...a, ...b, 0.1]); }
}
// raylı sac kapı: a → b kanadın kapalı hâli; acik 0..1 yana kaymış
export function surguKapi(B, a, b, { h = 1.9, renk = '#46695a', acik = 0 } = {}) {
  const k = [(b[0] - a[0]) * acik, (b[1] - a[1]) * acik], c = [a[0] - k[0], a[1] - k[1]], d = [b[0] - k[0], b[1] - k[1]], F = yuz(c, d), y = Math.max(B.Y(...c), B.Y(...d)), G = B.mobil ? B.A : B.M; for (const [s, o] of [[1, 0.03], [-1, -0.03]]) { const N = F.n.map((v) => v * s); cokgen(B, [F.P(0, y + 0.12, o), F.P(F.L, y + 0.12, o), F.P(F.L, y + h, o), F.P(0, y + h, o)], renk, N, TIP.SAC); }
  for (const t of [0.12, h * 0.55, h - 0.05]) { const m = F.P(F.L / 2, 0); B.kutu(m[0], m[2], F.L / 2, 0.05, y + t, y + t + 0.06, '#3c4144', { U: F.d, G }); } for (const p of [a, b]) { const g = B.Y(...p); B.kutu(...p, 0.16, 0.16, g - 0.4, g + h + 0.25, '#8f8a80', { U: F.d }); nokta(B, p, 0.24); } B.engel.push([...c, ...d, 0.1]);
}
// evin önüne ince direkli eğik sac sundurma: F yüzü, s0..s1, y duvardaki kot, der öne
export function sundurma(B, F, s0, s1, y, der, renk, { dus = 0.45, direk = true } = {}) {
  const q = (s, o, k = 0) => F.P(s, y - (dus * o) / der + k, o), N = [q(s0, 0), q(s1, 0), q(s1, der), q(s0, der)]; duzlem(B, N, renk, UST, TIP.SAC); cokgen(B, N.map((p) => [p[0], p[1] - 0.05, p[2]]), '#6d6a64', ALT, TIP.METAL); cokgen(B, [q(s0, der, -0.16), q(s1, der, -0.16), q(s1, der), q(s0, der)], renk, F.n, TIP.METAL);
  if (!direk) return; const n = Math.max(1, Math.round((s1 - s0) / 4)); for (let i = 0; i <= n; i++) { const s = s0 + 0.1 + ((s1 - s0 - 0.2) * i) / n, p = F.P(s, 0, der - 0.12), g = B.Y(p[0], p[2]); B.boru([p[0], g - 0.2, p[2]], [p[0], y - dus - 0.05, p[2]], 0.045, '#5d6468', { m: B.mobil ? 4 : 6, G: B.mobil ? B.A : B.M }); nokta(B, [p[0], p[2]], 0.14); }
}
// bitmemiş betonarme iskelet: kolon, kiriş, döşeme; üstte filiz demirleri
export function iskelet(B, W, [u0, v0, u1, v1], { kat = 2, kh = 3, adim = 4.2, renk = '#a9a49a', tugla = [] } = {}) {
  const P = dunya(W, [u0, v0, u1, v1]), y = Math.max(...P.map((p) => B.Y(...p))) + 0.1, nu = Math.max(1, Math.round((u1 - u0) / adim)), nv = Math.max(1, Math.round((v1 - v0) / adim)), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  for (let k = 1; k <= kat; k++) B.kutu(...W(um, vm), (u1 - u0) / 2 + 0.25, (v1 - v0) / 2 + 0.25, y + k * kh - 0.32, y + k * kh, renk, { U: W.U, alt: true, ustRenk: '#8f8a80' }); B.kutu(...W(um, vm), (u1 - u0) / 2, (v1 - v0) / 2, y - 0.9, y, '#7d7970', { U: W.U });
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = u0 + 0.15 + ((u1 - u0 - 0.3) * i) / nu, v = v0 + 0.15 + ((v1 - v0 - 0.3) * j) / nv, kenar = i === 0 || j === 0 || i === nu || j === nv; if (!kenar && B.mobil) continue; B.kutu(...W(u, v), 0.16, 0.16, y, y + kat * kh, renk, { U: W.U, ust: false }); if (!B.mobil) for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]]) { const w = W(u + a, v + b); B.boru([w[0], y + kat * kh, w[1]], [w[0], y + kat * kh + 0.8 + 0.3 * rast(u + a, v), w[1]], 0.012, '#7a4a30', { m: 3 }); } }
  const YZ = P.map((a, i) => yuz(a, P[(i + 1) % 4])); for (const [i, k, t0, t1] of tugla) { const F = YZ[i], a = y + k * kh, b = a + kh - 0.32; cokgen(B, [F.P(F.L * t0, a, -0.05), F.P(F.L * t1, a, -0.05), F.P(F.L * t1, b, -0.05), F.P(F.L * t0, b, -0.05)], '#a9694c', F.n, TIP.BRIKET); } for (const F of YZ) B.engel.push([...F.a, ...F.b, 0.2]);
}
// düz damın üstünde çekme kat: P taban köşeleri (GB, GD, KD, KB sırası cerceve dik ile aynı), y dam kotu
export function cekmeKat(B, W, r, y, { h = 2.7, renk = '#d9a3a0', dam = '#a32630', yuk = 1.9, alt = 1.05, w = 1.1, boy = 1.2, adim = 2.9 } = {}) { const P = dunya(W, r), n = B.engel.length, L = duvarlar(B, P, y, h, renk, { borusuz: true }); for (const F of L) { sira(B, F, y, 1, h, adim, w, boy, { y: alt }); F.duvar.alt = y - 0.2; } B.engel.length = n; kirma(B, W, r, y + h, 0.5, yuk, dam, '#5a4038'); }

// ---- durak kulübesi (beyaz, turkuaz; camlı) ----
export function durak(B, p, aci) {
  const W = cerceve(p, aci), g = B.Y(...p), k = (u, v, a, b, y0, y1, renk, ek) => B.kutu(...W(u, v), a, b, g + y0, g + y1, renk, { U: W.U, ...ek }), G = B.mobil ? B.A : B.M; k(0, 0, 2, 0.75, -0.3, 0.1, '#a9a59b'); k(0, 0, 2.05, 0.95, 2.35, 2.5, '#e6e8e4', { alt: true, G }); for (const s of [-1, 1]) { k(s * 1.9, 0, 0.05, 0.7, 0.1, 2.35, '#9fd0cb', { G }); for (const v of [-0.7, 0.7]) k(s * 1.92, v, 0.05, 0.05, 0.1, 2.35, '#e6e8e4', { G }); }
  k(0, -0.7, 1.85, 0.02, 0.45, 2.1, '#35474c', { G }); k(0, -0.7, 1.9, 0.04, 0.1, 0.45, '#e6e8e4', { G }); k(0, -0.42, 1.5, 0.18, 0.5, 0.56, '#7a5a3c', { alt: true }); for (const u of [-1.2, 1.2]) k(u, -0.42, 0.04, 0.14, 0.1, 0.5, '#55585a'); const F = yuz(W(-2, 0.95), W(2, 0.95)); B.kutu(...W(0, 0.93), 1.2, 0.04, g + 2.5, g + 2.95, '#1f8f98', { U: W.U }); levha(B, F, 0.9, 3.1, g + 2.5, g + 2.95, 'durak', 0.04);
  B.engel.push([...W(-1.9, -0.7), ...W(1.9, -0.7), 0.12], [...W(-1.9, -0.7), ...W(-1.9, 0.7), 0.1], [...W(1.9, -0.7), ...W(1.9, 0.7), 0.1]);
}
// camlı satış kulübesi, büfe
export function bufe(B, p, aci, { en = 2, boy = 1.4, renk = '#2f6d56', cam = '#26383a', h = 2.6 } = {}) { const W = cerceve(p, aci), g = B.Y(...p), G = B.mobil ? B.A : B.M, k = (a, b, y0, y1, r, ek) => B.kutu(...p, a, b, g + y0, g + y1, r, { U: W.U, ...ek }); k(en, boy, -0.4, 0.75, renk, { G }); k(en - 0.05, boy - 0.05, 0.75, h - 0.25, cam, { G, gece: [SICAK, 0.35], ust: false }); k(en + 0.15, boy + 0.15, h - 0.25, h, renk, { G, alt: true }); for (const s of [-1, 1]) for (const t of [-1, 1]) B.kutu(...W(s * (en - 0.05), t * (boy - 0.05)), 0.06, 0.06, g + 0.7, g + h - 0.2, renk, { U: W.U, G, ust: false }); B.engel.push([...W(-en + boy, 0), ...W(en - boy + 0.01, 0), boy + 0.05]); }

// ---- yol boyunun eşyası ----
export function lastik(B, [x, z], n = 5, tohum = 1) { // yan yana yığınlar
  for (let i = 0; i < n; i++) { const a = rast(x + i, z + tohum) * 6.28, d = i ? 0.75 + 0.35 * Math.floor(i / 5) : 0, X = x + Math.cos(i * 2.4) * d, Z = z + Math.sin(i * 2.4) * d, g = B.Y(X, Z), k = 2 + Math.floor(rast(z + i, x) * 4); for (let j = 0; j < k; j++) { const y = g + j * 0.27, r = 0.47 + 0.05 * rast(i + j, a), e = 0.05 * Math.sin(a + j); B.boru([X + e, y, Z], [X + e, y + 0.24, Z], r, j % 2 ? '#202021' : '#1a1a1b', { m: B.mobil ? 6 : 10, uc: true }); } if (!B.mobil) { const y = g + k * 0.27 - 0.025; B.A.cok(sirala(8, (t) => [X + 0.26 * Math.cos(t * 0.785), y, Z + 0.26 * Math.sin(t * 0.785)]), '#4d463c', UST); } } nokta(B, [x, z], 0.6 + 0.12 * n);
}
export function varil(B, [x, z], n = 3) { const R = ['#2f5f8f', '#8a3a2c', '#4a4d4f', '#35694f']; for (let i = 0; i < n; i++) { const X = x + (i % 2) * 0.66, Z = z + Math.floor(i / 2) * 0.66, g = B.Y(X, Z), r = R[Math.floor(rast(X, Z) * 4)]; B.boru([X, g - 0.05, Z], [X, g + 0.88, Z], 0.29, r, { m: B.mobil ? 6 : 10, uc: true, G: B.mobil ? B.A : B.M }); if (!B.mobil) for (const y of [0.28, 0.58]) B.boru([X, g + y, Z], [X, g + y + 0.03, Z], 0.305, r, { m: 10, G: B.M }); } nokta(B, [x + 0.33, z + 0.2], 0.3 + 0.18 * n); }
export function yigin(B, [x, z], r, h, renk = '#8c7d66') { const m = B.mobil ? 7 : 12, g = B.Y(x, z), H = [[1, 0], [0.62, 0.62], [0.25, 0.95]], q = (k, [a, b], i) => { const t = (k / m) * 2 * Math.PI, R = r * a * (0.88 + 0.24 * rast(k % m, x + i)); const X = x + R * Math.cos(t), Z = z + R * Math.sin(t); return [X, (i ? g : B.Y(X, Z) - 0.1) + h * b * (0.92 + 0.16 * rast(z + (k % m), i)), Z]; }; for (let i = 0; i < 2; i++) for (let k = 0; k < m; k++) B.A.cok([q(k, H[i], i), q(k + 1, H[i], i), q(k + 1, H[i + 1], i + 1), q(k, H[i + 1], i + 1)], i ? renk : renk, [Math.cos(((k + 0.5) / m) * 6.283), 0.6, Math.sin(((k + 0.5) / m) * 6.283)]); for (let k = 0; k < m; k++) B.A.cok([q(k, H[2], 2), q(k + 1, H[2], 2), [x, g + h, z]], renk, UST); nokta(B, [x, z], r * 0.8); } // kum, çakıl, moloz
export function moloz(B, [x, z], r = 3) { // yıkıntı: kırık beton, briket ve tuğla parçaları; alçak, düzensiz
  const n = Math.round((B.mobil ? 1.5 : 5) * r), R = ['#9b9488', '#867f74', '#b3ada1', '#8d5b45', '#938d82']; for (let i = 0; i < n; i++) { const t = rast(i * 7.1 + x, z) * 6.283, d = r * Math.sqrt(rast(z + i * 3.3, x)), X = x + d * Math.cos(t), Z = z + d * Math.sin(t), e = rast(X, i), aci = rast(X + i, Z) * 3.14, g = B.Y(X, Z); B.kutu(X, Z, 0.12 + (B.mobil ? 0.55 : 0.42) * e * e, 0.1 + 0.3 * rast(Z, i), g - 0.1, g + 0.06 + 0.32 * rast(X, Z) * (1 - (0.6 * d) / r), R[i % 5], { U: [Math.cos(aci), Math.sin(aci)] }); }
  B.engel.push([x, z, x + 0.1, z, r * 0.55]);
}
export function paletli(B, p, aci, tur = 'tugla') { const W = cerceve(p, aci), g = B.Y(...p), [a, b, h, r] = { tugla: [0.6, 0.5, 1.05, '#a5604a'], briket: [0.62, 0.52, 1.2, '#a09c93'], cimento: [0.6, 0.5, 0.8, '#b9b3a2'], kutu: [0.6, 0.5, 1.3, '#a58b60'] }[tur]; B.kutu(...p, a, b, g, g + 0.14, '#8a6f4c', { U: W.U }); B.kutu(...p, a - 0.03, b - 0.03, g + 0.14, g + 0.14 + h, r, { U: W.U }); if (!B.mobil) for (let i = 1; i < 4; i++) B.kutu(...p, a - 0.02, b - 0.02, g + 0.14 + (h * i) / 4 - 0.012, g + 0.14 + (h * i) / 4 + 0.012, '#7d7466', { U: W.U, ust: false }); nokta(B, p, 0.62); }
export function kereste(B, p, aci, { en = 2.6, boy = 4.2, h = 1.4, renk = '#9a7750' } = {}) { const W = cerceve(p, aci), g = Math.min(...dunya(W, [-boy / 2, -en / 2, boy / 2, en / 2]).map((q) => B.Y(...q))), n = Math.max(2, Math.round(h / 0.35)); for (let i = 0; i < n; i++) { const k = 1 - i * 0.05, r = i % 2 ? renk : '#8a6843'; B.kutu(...W(0.1 * Math.sin(i * 2), 0), (boy / 2) * k, (en / 2) * k, g + (h * i) / n, g + (h * (i + 0.82)) / n, r, { U: W.U }); } B.engel.push([...W(-boy / 2 + en / 2, 0), ...W(boy / 2 - en / 2 + 0.01, 0), en / 2]); }
export function hurda(B, [x, z], r = 2, tohum = 1) { // üst üste sac, boru, kaporta parçaları
  const R = ['#7a4a30', '#5d5f60', '#8a8d8e', '#6b2f28', '#3f4a55', '#94724a'], n = B.mobil ? 7 : 16; for (let i = 0; i < n; i++) { const a = rast(i, x + tohum) * 6.28, d = Math.sqrt(rast(z + tohum, i)) * r * 0.8, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, b = 0.25 + 0.55 * rast(i * 3, z), c = 0.12 + 0.4 * rast(i * 5, x), y = B.Y(X, Z) + (1 - d / r) * 0.55 * rast(i, 7), t = rast(i, 9) * 3.14; B.kutu(X, Z, b, c, y - 0.1, y + 0.18 + 0.35 * rast(i, 11), R[i % 6], { U: [Math.cos(t), Math.sin(t)] }); } if (!B.mobil) for (let i = 0; i < 5; i++) { const a = rast(i, z) * 6.28, y = B.Y(x, z); B.boru([x + Math.cos(a) * r * 0.9, y + 0.1, z + Math.sin(a) * r * 0.9], [x - Math.cos(a) * r * 0.5, y + 0.5 + 0.3 * rast(i, 3), z - Math.sin(a) * r * 0.5], 0.04, R[i], { m: 4 }); } nokta(B, [x, z], r * 0.8);
}
// yerde kararmış iz: tekerleğin döndüğü yaylar ve düz çift izler (yalnız masaüstünde; toprağın üstünde ince şerit)
export function izler(B, L, renk = '#7c6b52') { if (B.mobil) return; for (const [x, z, r, a0, a1] of L) for (const e of [0, 1.9]) { const R = r + e, n = Math.max(4, Math.round((Math.abs(a1 - a0) * R) / 1.6)), q = (k, s) => { const a = a0 + ((a1 - a0) * k) / n, X = x + (R + s) * Math.cos(a), Z = z + (R + s) * Math.sin(a); return [X, B.Y(X, Z) + 0.035, Z]; }; for (let k = 0; k < n; k++) { const g = 0.13 * Math.min(1, k / 2, (n - k) / 2) + 0.03; B.A.cok([q(k, -g), q(k + 1, -g), q(k + 1, g), q(k, g)], renk, UST); } } }
export { cerceve, dunya, yuz, icinde, uz, ara };
