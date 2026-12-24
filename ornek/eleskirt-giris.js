// Eleşkirt'in çevre yolundaki göbekli kavşağı (bulvarın başı) ve yaya üst geçidi (kodla çizim); ortak araçlar ornek/eleskirt-ortak.js.
//   GIRIS_YER | girisVeri(sehir): caddeVeri'den sonra, dunyaKur'dan önce; göbeğin doğusundaki bağlantı yolunu uydudaki yerine çeker | girisBos(x, z) | girisKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// Uydudan ölçülen: göbek (246,3; 554,1), yarıçap 9,2 m, çim; üst geçidin iki ucu ve eni. Videodan (kış gecesi, havadan): düz çelik kafes korkuluklu düz tabliye.
// TAHMİN: üst geçidin yüksekliği (alt kiriş yoldan 5,4 m), ayaklarının yeri, merdivenlerin yönü (yol boyunca), göbekteki çalılar.
import { bolumKur, uz, ara, sirala, SICAK } from './eleskirt-ortak.js';

const G = [246.3, 554.1], R = 9.2, U0 = [227, 527.4], U1 = [215, 577.4], EN = 1.25; // göbek; üst geçidin uçları, yarı eni
const L = uz(U0, U1), T = [(U1[0] - U0[0]) / L, (U1[1] - U0[1]) / L], N = [-T[1], T[0]], yer = (s, v = 0) => [U0[0] + T[0] * s + N[0] * v, U0[1] + T[1] * s + N[1] * v]; // s: kuzeyden güneye, v: batıya
const MERDIVEN = [[1.1, [-0.998, 0.06]], [L - 1.1, [-0.999, 0.035]]], BOY = 10.5, KOL = MERDIVEN.map(([s, d]) => ({ s, d, o: yer(s, EN - 0.1) })), kol = (K, a, w = 0) => [K.o[0] + K.d[0] * a - K.d[1] * w, K.o[1] + K.d[1] * a + K.d[0] * w]; // iki uçta da batıya, yola paralel iner (güneydeki uyduda görünüyor, kuzeydeki ağacın altında: tahmin); a: aşağı doğru, w: enine
export const GIRIS_YER = [{ x: 234, z: 552, r: 60 }];
export const girisBos = (x, z) => { if (Math.hypot(x - G[0], z - G[1]) < R + 0.6) return true; return KOL.some((K) => { const x1 = x - K.o[0], z1 = z - K.o[1], a = x1 * K.d[0] + z1 * K.d[1]; return Math.abs(x1 * K.d[1] - z1 * K.d[0]) < 1.8 && a > -3 && a < BOY + 1.5; }); };

export function girisVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.yollar) || sehir.eleskirtGiris) return 0; let n = 0;
  for (const y of sehir.yollar) { const p = y.p; if (!p || y.ad !== 'Ağrı - Erzurum Yolu' || p.length > 8) continue; const [ax, az, bx, bz] = [p[0], p[1], p.at(-2), p.at(-1)], kuz = az < bz ? [ax, az] : [bx, bz], gun = az < bz ? [bx, bz] : [ax, az]; // kısa kuzey-güney bağlantı, göbeğin doğusunda
    if (Math.hypot(kuz[0] - 253.3, kuz[1] - 540.1) > 7 || Math.hypot(gun[0] - 255.9, gun[1] - 567) > 7) continue; const o = [[257.6, 545.4], [260.2, 551.5], [260.4, 557], [259, 562.5]]; y.p = (az < bz ? [kuz, ...o, gun] : [gun, ...o.reverse(), kuz]).flat(); y.g = Math.min(y.g, 7); n++; }
  if (n) sehir.eleskirtGiris = true; return n;
}

function gobekCiz(B) {
  const { mobil, Y, A } = B, n = mobil ? 16 : 36, y0 = Y(...G) + 0.42, h = (r, y) => sirala(n, (i) => { const t = (i / n) * 2 * Math.PI; return [G[0] + r * Math.cos(t), y0 + y, G[1] + r * Math.sin(t)]; }), K = [h(R, -0.6), h(R, 0.17), h(R - 0.28, 0.19), h(R - 0.3, 0.15), h(R * 0.55, 0.42)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = ((i + 0.5) / n) * 2 * Math.PI, d = [Math.cos(t), 0, Math.sin(t)]; A.cok([K[0][i], K[0][j], K[1][j], K[1][i]], i & 1 ? '#d8d3c8' : '#c9b23c', d); A.cok([K[1][i], K[1][j], K[2][j], K[2][i]], i & 1 ? '#e2ded4' : '#d2bb42', [0, 1, 0]); A.cok([K[3][i], K[3][j], K[4][j], K[4][i]], '#4f7a36', [0, 1, 0]); }
  A.cok(K[4], '#557f3a', [0, 1, 0]); for (let i = 0; i < (mobil ? 5 : 9); i++) { const t = (i / (mobil ? 5 : 9)) * 2 * Math.PI, x = G[0] + 4.4 * Math.cos(t), z = G[1] + 4.4 * Math.sin(t); B.boru([x, y0 + 0.2, z], [x, y0 + 0.75, z], 0.5, '#3c5f2c', { m: 6, r2: 0.5 }); B.boru([x, y0 + 0.75, z], [x, y0 + 1.05, z], 0.5, '#46702f', { m: 6, r2: 0.2, uc: true }); }
  B.engel.push(...sirala(8, (i) => { const a = (i / 8) * 2 * Math.PI, b = ((i + 1) / 8) * 2 * Math.PI, r = 4.4; return [G[0] + r * Math.cos(a), G[1] + r * Math.sin(a), G[0] + r * Math.cos(b), G[1] + r * Math.sin(b), 0.5]; }));
}
function gecitCiz(B) {
  const { mobil, Y, A } = B, yb = Math.max(...sirala(11, (i) => Y(...yer((L * i) / 10)))) + 0.45, H = yb + 5.95, CEL = '#8d979c', KOYU = '#5b656b', nk = (s, v, y) => { const w = yer(s, v); return [w[0], y, w[1]]; }, NV = [N[0], 0, N[1]], TV = [T[0], 0, T[1]], eksi = (d) => d.map((v) => -v);
  A.cok([nk(-0.4, -EN, H), nk(L + 0.4, -EN, H), nk(L + 0.4, EN, H), nk(-0.4, EN, H)], '#a7a59d', [0, 1, 0]); A.cok([nk(-0.4, -EN, H - 0.5), nk(L + 0.4, -EN, H - 0.5), nk(L + 0.4, EN, H - 0.5), nk(-0.4, EN, H - 0.5)], KOYU, [0, -1, 0], { gece: [SICAK, 0.05] });
  const goz = mobil ? 12 : 22; for (const v of [-1, 1]) { const d = v > 0 ? NV : eksi(NV), ac = MERDIVEN.map(([m]) => (v > 0 ? m : null)); A.cok([nk(-0.4, v * EN, H - 0.5), nk(L + 0.4, v * EN, H - 0.5), nk(L + 0.4, v * EN, H + 0.06), nk(-0.4, v * EN, H + 0.06)], CEL, d);
    for (let i = 0; i < goz; i++) { const a = (L * i) / goz, b = (L * (i + 1)) / goz, m = (a + b) / 2; if (ac.some((q) => q !== null && Math.abs(q - m) < 1.4)) continue; B.boru(nk(a, v * EN, H + 1.15), nk(b, v * EN, H + 1.15), 0.05, CEL, { m: 4 }); B.boru(nk(a, v * EN, H), nk(a, v * EN, H + 1.15), 0.035, CEL, { m: 3 }); if (!mobil) B.boru(nk(a, v * EN, i & 1 ? H + 0.05 : H + 1.12), nk(b, v * EN, i & 1 ? H + 1.12 : H + 0.05), 0.025, KOYU, { m: 3 }); } }
  // ayaklar: iki uç ve orta refüj
  for (const s of [0.9, L * 0.5, L - 0.9]) for (const v of [-0.8, 0.8]) { const w = yer(s, v), y = Y(...w); B.boru([w[0], y - 0.5, w[1]], [w[0], H - 0.45, w[1]], 0.17, CEL, { m: mobil ? 5 : 8 }); B.engel.push([w[0], w[1], w[0] + 0.01, w[1], 0.22]); }
  // merdivenler: tabliyeden batıya iner, sahanlıksız tek kol
  for (const K of KOL) { const dip = Math.min(H - 3, Y(...kol(K, BOY)) + 0.05), n = mobil ? 9 : 26, da = BOY / n, dh = (H - dip) / n, W = 0.95, g = (a, w, y) => { const q = kol(K, a, w); return [q[0], y, q[1]]; }, DV = [K.d[0], 0, K.d[1]], YV = [-K.d[1], 0, K.d[0]]; for (let i = 0; i < n; i++) { const a = da * i, b = da * (i + 1), k = H - dh * i; A.cok([g(a, -W, k), g(a, W, k), g(b, W, k), g(b, -W, k)], '#9fa19e', [0, 1, 0]); A.cok([g(b, -W, k - dh), g(b, W, k - dh), g(b, W, k), g(b, -W, k)], '#7d807f', DV); }
    for (const w of [-W, W]) { const a = g(0, w, H), b = g(BOY, w, dip), d = w > 0 ? YV : eksi(YV), yk = (p, h) => [p[0], p[1] + h, p[2]]; for (const [r, q] of [[CEL, d], [KOYU, eksi(d)]]) A.cok([yk(a, -0.32), yk(b, -0.32), yk(b, 0.04), yk(a, 0.04)], r, q); B.boru(yk(a, 1.1), yk(b, 1.1), 0.045, CEL, { m: 4 }); for (let i = 0, m = mobil ? 3 : 8; i <= m; i++) { const q = ara(a, b, i / m); B.boru(q, yk(q, 1.1), 0.03, CEL, { m: 3 }); } B.engel.push([...kol(K, BOY, w), ...kol(K, 0.3, w), 0.12]); }
    A.cok([g(0, -W, H - 0.33), g(0, W, H - 0.33), g(BOY, W, dip - 0.33), g(BOY, -W, dip - 0.33)], KOYU, [0, -1, 0]); B.engel.push([...kol(K, BOY * 0.55, -W), ...kol(K, BOY * 0.55, W), 0.15]); // merdivenin altı ve üstü: yaya çıkamaz (iki katlı yüzey yok)
  }
  for (const s of [L * 0.18, L * 0.5, L * 0.82]) { const w = nk(s, 0, H - 0.53); A.cok([nk(s - 0.4, -0.1, w[1]), nk(s + 0.4, -0.1, w[1]), nk(s + 0.4, 0.1, w[1]), nk(s - 0.4, 0.1, w[1])], '#f4eedd', [0, -1, 0], { gece: [SICAK, 1] }); B.lamba.push([w[0], w[1] - 0.1, w[2]]); }
}
export function girisKur(zemin, { mobil = false } = {}) { return bolumKur('eleskirt_giris', [['gobek', G, (B) => { gobekCiz(B); gecitCiz(B); }]], zemin, mobil); }
export const GIRIS_OLCU = { G, R, U0, U1, YURU: [] }; // deneme betiği için
