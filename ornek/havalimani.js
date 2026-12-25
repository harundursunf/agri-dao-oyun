// Ağrı Ahmed-i Hani Havalimanı (Ağrı Merkez ilçesi): 3.000 m'lik pist (16/34), dönüş cepleri, taksi yolu, apron, terminal, kontrol kulesi, park eden yolcu uçağı.
// Yerler uydudan, terminalin apron yüzü ve kule videodan (17 Mayıs 2026); terminalin yol yüzü, kule boyu ve iç kotlar tahmin. Uçağın boyası uydurmadır (gerçek şirket adı, logosu yok).
//   havaVeri(sehir): taban, bina türü, otopark ve tarla kaydı (dunyaKur'dan önce).  havaKur(zemin, { mobil }) → { grup, geceAyarla, sayi }.  havaBos(x, z): ot, kaya, ağaç konmaz.
//   havaKot(x, z): sert zeminin kotu; arazi verisi araclar/ilce-duzle.mjs ile buna göre düzlenir (yüzeyin 12 cm altı).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Ag, tuval, dokuYap, puruzDoku } from './stadyum.js';

// pist ekseni: başı kuzey eşiği (16), u güneye doğru metre, v doğuya
const BAS = [-2558.4, 5381.3], T = [0.26468, 0.96434], N = [T[1], -T[0]], BOY = 3001, YARI = 28.7, UC = 57.5;
export const P = (u, v) => [BAS[0] + u * T[0] + v * N[0], BAS[1] + u * T[1] + v * N[1]];
const UV = (x, z) => { const a = x - BAS[0], b = z - BAS[1]; return [a * T[0] + b * T[1], a * N[0] + b * N[1]]; };
export const HAVALIMANI = { ad: 'Ağrı Ahmed-i Hani Havalimanı', x: -2160, z: 6830, r: 1700 };
// pistin boyuna kotu (100 m'de bir, u = −100'den): yükselti verisinin yumuşatılmışı
const KOT = [1641.62, 1642.51, 1643.3, 1644.04, 1644.74, 1645.44, 1646.15, 1646.89, 1647.68, 1648.54, 1649.45, 1650.37, 1651.22, 1651.94, 1652.53, 1653.09, 1653.75, 1654.49, 1655.19, 1655.7, 1656.07, 1656.43, 1656.92, 1657.57, 1658.32, 1659.1, 1659.89, 1660.66, 1661.4, 1662.12, 1662.82, 1663.53, 1664.29];
const yum = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const pistY = (u) => { const q = Math.min(KOT.length - 1.001, Math.max(0, (u + 100) / 100)), i = Math.floor(q), t = q - i, g = (k) => KOT[Math.min(KOT.length - 1, Math.max(0, k))], m0 = (g(i + 1) - g(i - 1)) / 2, m1 = (g(i + 2) - g(i)) / 2; return g(i) * (2 * t ** 3 - 3 * t * t + 1) + m0 * (t ** 3 - 2 * t * t + t) + g(i + 1) * (3 * t * t - 2 * t ** 3) + m1 * (t ** 3 - t * t); };
export const APRON_Y = 1654;
export function havaKot(x, z) { const [u, v] = UV(x, z), eski = yum(1895, 1955, u) * yum(-235, -185, v), ap = APRON_Y + 1.8 * eski; return pistY(u) + (ap - pistY(u)) * yum(32, 205, -v) * yum(1450, 1700, u) * (1 - yum(2200, 2450, u)); } // apron yalnız taksi yolunun olduğu yerde alçalır; pist başındaki cepler pistle aynı kotta
// sert zeminler (dünya metresi, uydudan)
const PIST = [P(-UC, -YARI), P(BOY + UC, -YARI), P(BOY + UC, YARI), P(-UC, YARI)];
const CEP_K = [[-2631.8, 5394.4], [-2589.4, 5383.2], P(0, -YARI + 1), P(166, -YARI + 1), [-2550.3, 5514], [-2562, 5498], [-2581, 5480], [-2604.7, 5467], [-2613.5, 5460.6]];
const CEP_G = [[-1853.2, 8228.5], [-1836.5, 8205], [-1830, 8177], [-1829, 8153.5], P(2826, -YARI + 1), P(3001, -YARI + 1), [-1791, 8290], [-1833.5, 8302]];
const APRON = [[-2475.7, 7126], [-2423.3, 7108.3], [-2337.3, 7087.7], [-2320, 7150], [-2311.7, 7166.7], [-2293.3, 7176.7], [-2281.7, 7178.3], [-2226.7, 7166.7], [-2146.7, 7146.7], [-2126.7, 7135], [-2118.3, 7116.7], [-2120, 7085], P(1868, -YARI + 1), [-2076.7, 7216.7], [-2090, 7193.3], [-2110, 7181.7], [-2136.7, 7179.3], [-2173.3, 7188.3], [-2263.3, 7213.3], [-2280, 7221.7], [-2290, 7236.7], [-2293.3, 7253.3], [-2278.3, 7316.7], [-2280, 7323.3], [-2363.3, 7355], [-2408.3, 7369.3], [-2426.7, 7316.7], [-2460, 7196.7], [-2465, 7175]];
const ESKI = [[-2203, 7325], [-2155, 7313.3], [-2146.7, 7333.3], [-2140, 7336], [-2073.3, 7318.3], P(1950, -YARI + 1), P(1985, -YARI + 1), [-2130, 7360], [-2131.7, 7373], [-2101.7, 7470], [-2143.3, 7478.3]];
export const SERT = [PIST, CEP_K, CEP_G, APRON, ESKI];
export const OTOPARK = [[-2590, 7240], [-2545, 7226.7], [-2518.3, 7313.3], [-2563.3, 7325]], OTOPARK_Y = 1641.6;
const ic = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const KUTU = SERT.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]);
export const sertte = (x, z) => x > -2640 && x < -1720 && z > 5310 && z < 8345 && SERT.some((p, i) => x > KUTU[i][0] && x < KUTU[i][2] && z > KUTU[i][1] && z < KUTU[i][3] && ic(x, z, p));
export const havaAlani = (x, z) => { if (x < -2700 || x > -1600 || z < 5250 || z > 8400) return false; const [u, v] = UV(x, z); return u > -100 && u < BOY + 100 && ((v > -150 && v < 230) || (u > 1600 && u < 2250 && v > -420 && v < 0)); }; // çitin içi: tarla ekilmez
export function havaBos(x, z) { if (x < -2700 || x > -1700 || z < 5250 || z > 8400) return false; const [u, v] = UV(x, z); return (Math.abs(v) < 95 && u > -90 && u < BOY + 90) || (u > 1690 && u < 2090 && v > -425 && v < 0) || ic(x, z, OTOPARK); }

// terminal: yerel eksen a güneye (pistle koşut), b doğuya (aprona); köşe [a = 0, b = 0] kuzeybatı
const TK = [-2498, 7214], TER = (a, b) => [TK[0] + a * T[0] + b * N[0], TK[1] + a * T[1] + b * N[1]], EN = 47.4, UZ = 107, KULE = [-2309.4, 7370.4];
const kutuTaban = (a0, a1, b0, b1) => [TER(a0, b0), TER(a1, b0), TER(a1, b1), TER(a0, b1)].flat();
const METAL = { 'o1431686338': [2, 3.6], 'o1431686341': [1, 7], 'o1431686335': [1, 5], 'o1431686336': [1, 7], 'o1431686337': [1, 5], 'o870830789': [1, 8] }; // kulenin yanındaki teknik yapılar: beyaz sac çatı
export function havaVeri(sehir) {
  if (!Array.isArray(sehir?.binalar)) return 0; const SIL = new Set(['o568504489', 'o568504486', 'o568504487', 'o568505638', 'o1431686340']); let n = 0;
  sehir.binalar = sehir.binalar.filter((b) => { if (SIL.has(b.id)) { n++; return false; } const m = METAL[b.id]; if (m) { b.kat = m[0]; b.ek = { tur: 'depo', kat: m[0], katYuk: m[1], cati: 'besik', egim: 9, catiRenk: '#e2e4e2', cephe: '#e6e1d6', zemin: '#cfc9bd', cerceve: '#8b9196', dukkan: false, balkon: false, parmaklik: false }; } return true; });
  for (const y of sehir.yollar ?? []) if (y.k && y.p[0] < -2460 && y.p[0] > -2540 && y.p[1] > 7140 && y.p[1] < 7420) y.k = 0; // terminal önünün rampaları haritada köprü yazılı; burada dolgu (duz.mjs)
  const taban = (id, p) => sehir.binalar.push({ id, p: p.map((q) => Math.round(q * 10) / 10), kat: 0, tarihi: 0, osm: 0, ozel: true });
  taban('ozel-hava-terminal', kutuTaban(0, UZ, 0, EN)); taban('ozel-hava-kuzey', kutuTaban(-9.6, 0, 16, EN)); taban('ozel-hava-guney', kutuTaban(UZ, UZ + 11, 11, EN)); taban('ozel-hava-kopru', kutuTaban(41, 48, -48, -42)); taban('ozel-hava-tup', kutuTaban(42.5, 46.5, -37.2, -32)); // yaya köprüsünün kulesi ve şeve inen ucu (altı baştan alçak)
  taban('ozel-hava-kule', Array.from({ length: 8 }, (_, i) => [KULE[0] + 4 * Math.cos((i * Math.PI) / 4), KULE[1] + 4 * Math.sin((i * Math.PI) / 4)]).flat());
  (sehir.sehirZemin ??= []).push({ p: OTOPARK.flat(), t: 'otopark' }); (sehir.agacOlculu ??= []).push(OTOPARK.flat());
  const [A, B, , D] = OTOPARK, k = (s, t) => [A[0] + (B[0] - A[0]) * s + (D[0] - A[0]) * t, A[1] + (B[1] - A[1]) * s + (D[1] - A[1]) * t], yon = Math.atan2(B[0] - A[0], B[1] - A[1]);
  for (const [s, dolu] of [[0.93, 0.75], [0.62, 0.4], [0.34, 0.2]]) for (let i = 0; i < 26; i++) { const r = Math.abs(Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1; if (r < dolu) (sehir.otoparkArac ??= []).push([...k(s, 0.06 + i * 0.034).map((q) => Math.round(q * 10) / 10), yon]); }
  return n;
}

export function havaKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'havalimani'; const KOK = [-2300, APRON_Y, 7200]; grup.position.set(...KOK);
  const [Z, G, PN, C, Y, L] = [1, 2.4, 3, 1, 1, 1].map((o) => Object.assign(new Ag(o), { kok: KOK })), UST = [0, 1, 0], ALT = [0, -1, 0], rk = new THREE.Color(), n = mobil ? 6 : 10;
  const ucgen = (A, a, b, c, renk, uv) => { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) { [b, c] = [c, b]; uv = [uv[0], uv[2], uv[1]]; } rk.set(renk); [a, b, c].forEach((v, i) => { A.p.push(...v); A.n.push(0, 1, 0); A.c.push(rk.r, rk.g, rk.b); A.u.push(...uv[i]); }); A.i.push(A.k, A.k + 1, A.k + 2); A.k += 3; };
  const kirp = (q, e, s, yon) => { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = (a[e] - s) * yon, db = (b[e] - s) * yon; if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  // çokgeni pist eksenli karelere bölüp kotuna serer; kenarına 40 cm'lik etek
  const ser = (p, renk, lift, adim) => {
    const Q = p.map(([x, z]) => UV(x, z)), V = Q.map((q) => new THREE.Vector2(...q));
    for (const t of THREE.ShapeUtils.triangulateShape(V, [])) {
      const U = t.map((i) => Q[i]), a0 = Math.min(...U.map((q) => q[0])), a1 = Math.max(...U.map((q) => q[0]));
      for (let a = Math.floor(a0 / adim); a * adim < a1; a++) { const s = kirp(kirp(U, 0, a * adim, 1), 0, (a + 1) * adim, -1); if (s.length < 3) continue; const b0 = Math.min(...s.map((q) => q[1])), b1 = Math.max(...s.map((q) => q[1])), duz = b0 > -YARI - 1 ? 60 : adim;
        for (let b = Math.floor(b0 / duz); b * duz < b1; b++) { const k = kirp(kirp(s, 1, b * duz, 1), 1, (b + 1) * duz, -1); if (k.length < 3) continue; const w = k.map(([u, v]) => { const [x, z] = P(u, v); return [x, havaKot(x, z) + lift, z]; }), uv = k.map(([u, v]) => [u / 10, v / 10]); for (let i = 1; i + 1 < w.length; i++) ucgen(Z, w[0], w[i], w[i + 1], renk, [uv[0], uv[i], uv[i + 1]]); } }
    }
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], uz = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(uz / 60)), on = ic((a[0] + b[0]) / 2 + ((b[1] - a[1]) / uz) * 0.3, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / uz) * 0.3, p) ? -1 : 1; for (let k = 0; k < m; k++) { const [q, r] = [k / m, (k + 1) / m].map((t) => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, havaKot(x, z) + lift, z]; }); G.dort([q, r, [r[0], r[1] - 0.45, r[2]], [q[0], q[1] - 0.45, q[2]]], '#8d867a', [((b[1] - a[1]) / uz) * on, 0, (-(b[0] - a[0]) / uz) * on]); } }
  };
  ser(PIST, '#c4bbab', 0, 30); ser(CEP_K, '#cbc2b1', -0.02, 30); ser(CEP_G, '#cbc2b1', -0.02, 30); ser(APRON, '#d2c9b8', -0.02, 24); ser(ESKI, '#bcb2a0', -0.03, 24);

  // ---- boya çizgileri: yüzeyin 3 cm üstünde ----
  const BZ = '#f3f1ea', SR = '#e8c437', H = 0.035;
  const cizgi = (u0, u1, v0, v1, renk = BZ, adim = 60) => { const m = Math.max(1, Math.ceil((u1 - u0) / adim)); for (let i = 0; i < m; i++) { const a = u0 + ((u1 - u0) * i) / m, b = u0 + ((u1 - u0) * (i + 1)) / m; G.dort([[a, v0], [b, v0], [b, v1], [a, v1]].map(([u, v]) => { const [x, z] = P(u, v); return [x, havaKot(x, z) + H, z]; }), renk, UST); } };
  const yolCiz = (K0, en, renk) => { const K = K0.flatMap((b, i) => { if (!i) return [b]; const a = K0[i - 1], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14)); return Array.from({ length: m }, (_, k) => [a[0] + ((b[0] - a[0]) * (k + 1)) / m, a[1] + ((b[1] - a[1]) * (k + 1)) / m]); }); /* uzun çizgi bölünür: yoksa zeminin çukurunda havada kalıyordu */ for (let i = 1; i < K.length; i++) { const [a, b] = [K[i - 1], K[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * en / 2, nz = ((b[0] - a[0]) / l) * en / 2; G.dort([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]].map(([x, z]) => [x, havaKot(x, z) + H, z]), renk, UST); } };
  for (const s of [1, -1]) cizgi(0, BOY, s * 22 - 0.45, s * 22 + 0.45); for (let u = 74; u < BOY - 100; u += 50) cizgi(u, Math.min(u + 30, BOY - 74), -0.45, 0.45);
  const uc = (f) => { // f(u): eşikten içeri uzaklık → eksen boyu
    const c = (a, b, v0, v1) => { const [p, q] = [f(a), f(b)]; cizgi(Math.min(p, q), Math.max(p, q), v0, v1); };
    for (const s of [1, -1]) { for (let i = 0; i < 8; i++) { const v = 1.9 + i * 2.55; c(8, 38, s * v, s * (v + 1.6)); } for (const [d, k, uz, en] of [[150, 3, 22.5, 1.8], [310, 1, 55, 7], [450, 2, 22.5, 1.8], [600, 2, 22.5, 1.8], [750, 1, 22.5, 1.8], [900, 1, 22.5, 1.8]]) for (let i = 0; i < k; i++) { const v = 9 + i * (en + 1.4); c(d, d + uz, s * v, s * (v + en)); } }
  }; uc((d) => d); uc((d) => BOY - d);
  const RAKAM = { 1: [[0.35, 0.65, 0, 1]], 6: [[0, 0.22, 0, 1], [0, 1, 0, 0.14], [0, 1, 0.43, 0.57], [0, 1, 0.86, 1], [0.78, 1, 0, 0.5]], 3: [[0.78, 1, 0, 1], [0, 1, 0, 0.14], [0.2, 1, 0.43, 0.57], [0, 1, 0.86, 1]], 4: [[0.62, 0.84, 0, 1], [0, 1, 0.3, 0.44], [0, 0.2, 0.3, 1]] }; // [x0, x1, y0, y1], y yukarı
  const yaz = (f, yon, r, x) => { for (const [a, b, c, d] of RAKAM[r]) { const [p, q] = [f(48 + c * 9), f(48 + d * 9)], v = [x + a * 3.4, x + b * 3.4].map((t) => t * yon); cizgi(Math.min(p, q), Math.max(p, q), Math.min(...v), Math.max(...v)); } }; // pilotun sağı: güneye giderken batı
  yaz((d) => d, -1, 1, -4.6); yaz((d) => d, -1, 6, 1.2); yaz((d) => BOY - d, 1, 3, -4.6); yaz((d) => BOY - d, 1, 4, 1.2);
  // taksi yolu ve park çizgileri (sarı)
  const yay = (a, b, c, m = mobil ? 5 : 9) => Array.from({ length: m + 1 }, (_, i) => { const t = i / m; return [0, 1].map((e) => (1 - t) ** 2 * a[e] + 2 * t * (1 - t) * b[e] + t * t * c[e]); });
  const O = [-2338, 7211], PO = [-2094, 7146]; yolCiz([PO, [-2160, 7164], O], 0.3, SR); yolCiz(yay(PO, P(1812, -14), P(1770, -0.8)), 0.3, SR); yolCiz(yay(PO, P(1825, -10), P(1875, -0.8)), 0.3, SR);
  const PARKLAR = [[-2424, 7168], [-2413, 7206], [-2402, 7245], [-2391, 7284]]; for (const [i, q] of PARKLAR.entries()) { const d = [q[0] + 44, q[1] - 12.1]; yolCiz([q, d], 0.3, SR); yolCiz(yay(d, [d[0] + 34, d[1] - 9.3], i < 2 ? [d[0] + 40, O[1] - (O[1] - d[1]) * 0.45] : [d[0] + 42, O[1] + (d[1] - O[1]) * 0.45]), 0.3, SR); yolCiz(yay(i < 2 ? [d[0] + 40, O[1] - (O[1] - d[1]) * 0.45] : [d[0] + 42, O[1] + (d[1] - O[1]) * 0.45], [O[0] + 4, O[1] + (i < 2 ? -8 : 8)], [O[0] + 14, O[1] - 3.7]), 0.3, SR); }
  for (const b of [EN + 9.5]) { const [a, c] = [TER(-60, b), TER(UZ + 8, b)]; yolCiz([a, c], 0.22, '#b8453a'); } for (const v of [-62, -63.2]) cizgi(1836, 1856, v, v + 0.4, SR); // apron servis çizgisi, pist bekleme çizgisi
  for (const [x, z] of [[-2101, 7341], [-2166, 7372]]) for (const s of [1, -1]) yolCiz([[x - 4, z - 4 * s], [x + 4, z + 4 * s]], 1.2, SR); // kapalı taksi yolu işareti

  // ---- örme araçları ----
  const dort = (A, q, renk, dis, o) => A.dort(q, renk, dis, o);
  const kutu = (A, F, x0, x1, y0, y1, z0, z1, renk, o) => { const D = (a, b, c) => { const p = F(0, 0, 0), q = F(a, b, c); return [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; }; dort(A, [F(x0, y0, z0), F(x1, y0, z0), F(x1, y1, z0), F(x0, y1, z0)], renk, D(0, 0, -1), o); dort(A, [F(x0, y0, z1), F(x1, y0, z1), F(x1, y1, z1), F(x0, y1, z1)], renk, D(0, 0, 1), o); dort(A, [F(x0, y0, z0), F(x0, y0, z1), F(x0, y1, z1), F(x0, y1, z0)], renk, D(-1, 0, 0), o); dort(A, [F(x1, y0, z0), F(x1, y0, z1), F(x1, y1, z1), F(x1, y1, z0)], renk, D(1, 0, 0), o); dort(A, [F(x0, y1, z0), F(x1, y1, z0), F(x1, y1, z1), F(x0, y1, z1)], renk, UST, o); };
  const halkalar = (A, H2, renk, m, kapa = true) => { // H2: [merkez F(θ) → nokta] halka dizisi
    for (let i = 1; i < H2.length; i++) for (let k = 0; k < m; k++) { const q = [H2[i - 1](k / m), H2[i](k / m), H2[i]((k + 1) / m), H2[i - 1]((k + 1) / m)], o = H2[i - 1].o, d = [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e] + q[3][e]) / 4 - (o[e] + H2[i].o[e]) / 2); dort(A, q, typeof renk === 'function' ? renk(i, (k + 0.5) / m) : renk, d); }
  };
  const boru = (A, p, q, r, renk, m = 5, r2 = r) => { const d = [0, 1, 2].map((e) => q[e] - p[e]), l = Math.hypot(...d) || 1, t = d.map((v) => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; const h = (o, R) => Object.assign((s) => { const c = Math.cos(s * 6.28318) * R, k = Math.sin(s * 6.28318) * R; return [0, 1, 2].map((e) => o[e] + u[e] * c + w[e] * k); }, { o }); halkalar(A, [h(p, r), h(q, r2)], renk, m); };

  // ---- terminal ----
  const TF = (a, h, b) => { const [x, z] = TER(a, b); return [x, APRON_Y + h, z]; }, yB = [N[0], 0, N[1]], yA = [T[0], 0, T[1]], eksi = (d) => d.map((v) => -v), taban = (a, b) => { const [x, z] = TER(a, b); return zemin.y(x, z) - APRON_Y - 0.6; };
  const PNL = '#eef0ef', CAM = '#5f8f8c', GRI = '#8a9198', cati = (b) => 9.5 + 4 * Math.sin(Math.PI * Math.min(1, Math.max(0, (b + 2.6) / (EN + 5.2)))) ** 0.85;
  const duvar = (A, a0, a1, h0, h1, b, dis, renk, o = {}) => { const m = Math.max(1, Math.round(Math.abs(a1 - a0) / 14)); for (let i = 0; i < m; i++) { const p = a0 + ((a1 - a0) * i) / m, q = a0 + ((a1 - a0) * (i + 1)) / m; dort(A, [TF(p, h0, b), TF(q, h0, b), TF(q, h1, b), TF(p, h1, b)], renk, dis, { uv: [[p / 3, h0 / 3], [q / 3, h0 / 3], [q / 3, h1 / 3], [p / 3, h1 / 3]], ...o }); } };
  const yan = (A, a, b0, b1, h0, h1, dis, renk) => dort(A, [TF(a, h0, b0), TF(a, h0, b1), TF(a, h1, b1), TF(a, h1, b0)], renk, dis, { uv: [[b0 / 3, h0 / 3], [b1 / 3, h0 / 3], [b1 / 3, h1 / 3], [b0 / 3, h1 / 3]] });
  duvar(PN, 0, UZ, -0.3, 9.2, EN, yB, PNL);
  for (let i = 0; i < 6; i++) { const a = 45.5 + i * 10.3; duvar(C, a, a + 7.4, i === 2 || i === 4 ? 3.6 : 0.5, 8.7, EN + 0.12, yB, CAM, {}); } // apron yüzünün cam bölümü
  const kapi = (a, en, h, koyu) => duvar(G, a - en / 2, a + en / 2, 0, h, EN + 0.14, yB, koyu); kapi(12, 5.4, 3.7, '#23272a'); kapi(30, 5.4, 3.7, '#23272a'); kapi(39, 1.6, 2.4, '#6c7378');
  for (const a of [12, 30, 69.6, 90.2]) { // kemerli çelik saçak
    const w = 6.2, d = 3.8, m = mobil ? 4 : 8, y = (s) => 4.3 + 1.5 * (1 - s * s); for (let i = 0; i < m; i++) { const s0 = -1 + (2 * i) / m, s1 = -1 + (2 * (i + 1)) / m, q = [TF(a + s0 * w, y(s0), EN), TF(a + s1 * w, y(s1), EN), TF(a + s1 * w, y(s1) - 0.1, EN + d), TF(a + s0 * w, y(s0) - 0.1, EN + d)]; dort(G, q, '#dfe3e2', UST, { iki: true }); dort(G, [q[3], q[2], [q[2][0], q[2][1] - 0.28, q[2][2]], [q[3][0], q[3][1] - 0.28, q[3][2]]], '#f1f2f0', yB); }
    for (const s of [-1, 1]) boru(G, TF(a + s * (w - 0.2), 1.4, EN + 0.05), TF(a + s * (w - 0.1), 4.2, EN + d - 0.2), 0.09, '#e8eae8', 4);
  }
  for (const a of [69.6, 90.2]) { duvar(C, a - 2.4, a + 2.4, 0, 2.9, EN + 0.16, yB, '#4c6f6e'); }
  const levha = (a0, a1, h0, h1, b, uv) => dort(Y, [TF(a1, h0, b), TF(a0, h0, b), TF(a0, h1, b), TF(a1, h1, b)], '#ffffff', yB, { uv: [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] }); // aprondan bakınca sol güneydir
  levha(13, 38, 5.7, 8.7, EN + 0.16, [0, 0.5, 1, 1]); levha(66, 73.2, 3.05, 3.65, EN + 0.3, [0, 0, 0.5, 0.5]); levha(86.6, 93.8, 3.05, 3.65, EN + 0.3, [0.5, 0, 1, 0.5]);
  // çatı: apron yönüne kavisli sac, enine gri-beyaz bantlar; iki yanda yuvarlak saçak
  const BANT = [[-1.4, 38, '#f2f3f1'], [38, 49, GRI], [49, 56, '#f2f3f1'], [56, 64, GRI], [64, UZ + 1.4, '#f2f3f1']], kesit = [[-1.6, 8.5], [-2.8, 9.0], ...Array.from({ length: n + 1 }, (_, i) => { const b = -2.6 + ((EN + 5.2) * i) / n; return [b, cati(b)]; }), [EN + 2.8, 9.0], [EN + 1.6, 8.5]];
  for (const [a0, a1, renk] of BANT) for (let i = 1; i < kesit.length; i++) { const [p, q] = [kesit[i - 1], kesit[i]], d = [q[1] - p[1], q[0] - p[0]], y = [-d[0] * yB[0], Math.max(0.05, d[1]), -d[0] * yB[2]]; if (i === 1) { y[0] = -yB[0]; y[2] = -yB[2]; } if (i === kesit.length - 1) { y[0] = yB[0]; y[2] = yB[2]; } dort(G, [TF(a0, p[1], p[0]), TF(a1, p[1], p[0]), TF(a1, q[1], q[0]), TF(a0, q[1], q[0])], renk, y); }
  for (const [b0, b1, y] of [[-1.6, 0, 8.5], [EN, EN + 1.6, 8.5]]) dort(G, [TF(-1.4, y, b0), TF(UZ + 1.4, y, b0), TF(UZ + 1.4, y + 0.2, b1), TF(-1.4, y + 0.2, b1)], '#c9cdcc', ALT, { iki: true });
  for (const [a, dis] of [[0, eksi(yA)], [UZ, yA]]) for (let i = 0; i < 4; i++) { const b0 = (EN * i) / 4, b1 = (EN * (i + 1)) / 4; dort(PN, [TF(a, taban(a, b0), b0), TF(a, taban(a, b1), b1), TF(a, cati(b1) - 0.1, b1), TF(a, cati(b0) - 0.1, b0)], PNL, dis, { uv: [[b0 / 3, taban(a, b0) / 3], [b1 / 3, taban(a, b1) / 3], [b1 / 3, cati(b1) / 3], [b0 / 3, cati(b0) / 3]] }); }
  // yol yüzü (tahmin): altta taş kaide, üstte panel ve cam
  for (let i = 0; i < 9; i++) { const a0 = (UZ * i) / 9, a1 = (UZ * (i + 1)) / 9, h = Math.min(taban(a0, 0), taban(a1, 0)); duvar(G, a0, a1, h, -5.2, 0, eksi(yB), '#a59c8e'); duvar(PN, a0, a1, -5.2, 9.2, 0, eksi(yB), PNL); if (i % 4 !== 0) { duvar(C, a0 + 0.8, a1 - 0.8, -4.6, -0.7, -0.12, eksi(yB), CAM); duvar(C, a0 + 0.8, a1 - 0.8, 0.6, 8.4, -0.12, eksi(yB), CAM); } }
  const ekYap = (a0, a1, b0, b1, h) => { for (const [b, d] of [[b0, eksi(yB)], [b1, yB]]) duvar(PN, a0, a1, Math.min(taban(a0, b), taban(a1, b)), h, b, d, PNL); for (const [a, d] of [[a0, eksi(yA)], [a1, yA]]) yan(PN, a, b0, b1, Math.min(taban(a, b0), taban(a, b1)), h, d, PNL); dort(G, [TF(a0 - 0.3, h, b0 - 0.3), TF(a1 + 0.3, h, b0 - 0.3), TF(a1 + 0.3, h, b1 + 0.3), TF(a0 - 0.3, h, b1 + 0.3)], '#e9ebea', UST); };
  ekYap(-9.6, 0, 16, EN, 7.6); ekYap(UZ, UZ + 11, 11, EN, 5.2);

  // ---- kontrol kulesi: sekizgen gövde pembe-beyaz kuşaklı, geniş gözetleme katı ----
  const ky = zemin.y(...KULE), oct = (h, r) => Object.assign((s) => { const a = s * 6.28318 + 0.3927; return [KULE[0] + Math.cos(a) * r, ky + h, KULE[1] + Math.sin(a) * r]; }, { o: [KULE[0], ky + h, KULE[1]] });
  for (let i = 0; i < 6; i++) halkalar(PN, [oct(i ? i * 2.9 : -0.6, 3.5), oct((i + 1) * 2.9, 3.5)], i % 2 ? '#efece6' : '#c48a92', 8);
  halkalar(PN, [oct(17.4, 3.5), oct(18.6, 5.5), oct(20.3, 5.7)], (i) => (i === 1 ? '#efece6' : '#c48a92'), 8); halkalar(G, [oct(20.3, 5.7), oct(20.32, 0.1)], '#a7a9a8', 8); halkalar(C, [oct(20.3, 4.5), oct(23.7, 5.2)], '#3f5a60', 8); halkalar(G, [oct(23.7, 5.7), oct(24.4, 5.6), oct(24.9, 0.1)], '#e4e3dd', 8);
  for (let i = 0; i < 8; i++) boru(G, oct(20.3, 4.55)(i / 8), oct(23.7, 5.25)(i / 8), 0.09, '#d9dad6', 4); if (!mobil) for (let i = 0; i < 8; i++) boru(G, oct(21.3, 5.6)(i / 8), oct(21.3, 5.6)((i + 1) / 8), 0.035, '#c9ccca', 3); for (const [s, h] of [[0.1, 28.6], [0.55, 27.4], [0.8, 27.9]]) boru(G, oct(24.6, 2.4)(s), oct(h, 2.4)(s), 0.05, '#d24b3e', 4);

  // ---- apron direkleri: kırmızı-beyaz, 24 m ----
  const lambalar = [], noktalar = []; for (const [a, b] of [[-42, EN + 5], [20, EN + 5], [80, EN + 5], [150, EN + 2]]) { const [x, z] = TER(a, b), y = sertte(x, z) ? havaKot(x, z) : zemin.y(x, z), M = (h) => [x, y + h, z]; for (let i = 0; i < 6; i++) boru(G, M(i * 4 - (i ? 0 : 0.4)), M(i * 4 + 4), 0.27 - i * 0.03, i % 2 ? '#f0efea' : '#c1382f', mobil ? 5 : 8, 0.24 - i * 0.03);
    const F = (p, h, q) => [x + N[0] * p + T[0] * q, y + h, z + N[1] * p + T[1] * q]; kutu(G, F, -0.9, 0.9, 23.9, 24.05, -0.9, 0.9, '#7d8388'); for (const [p, q] of [[0.9, 0.5], [0.9, -0.5], [-0.3, 1], [-0.3, -1]]) { kutu(G, F, p - 0.25, p + 0.25, 24.05, 24.5, q - 0.3, q + 0.3, '#575d62'); dort(L, [F(p + 0.27, 24.05, q - 0.28), F(p + 0.27, 24.05, q + 0.28), F(p + 0.27, 24.48, q + 0.28), F(p + 0.27, 24.48, q - 0.28)], '#fff2d6', yB); } lambalar.push(F(4, 24, 0)); noktalar.push([x, z, 0.35]); }
  // pist kenar ışıkları (60 m arayla) ve eşik ışıkları
  const isik = (u, v, renk) => { const [x, z] = P(u, v), y = havaKot(x, z), F = (a, h, b) => [x + a, y + h, z + b]; kutu(L, F, -0.13, 0.13, -0.02, 0.32, -0.13, 0.13, renk); }; for (let u = 0; u <= BOY; u += mobil ? 120.04 : 60.02) for (const s of [1, -1]) isik(u, s * 24.5, u < 5 || u > BOY - 5 ? '#59d37a' : '#fff6dc'); if (!mobil) for (const u of [-2, BOY + 2]) for (let v = -21; v <= 21; v += 6) isik(u, v, '#59d37a');

  // ---- park eden yolcu uçağı (39,5 m): burnu terminalde, ön ve arka kapıda merdiven ----
  const UB = PARKLAR[2], uf = [-N[0], -N[1]], ur = [-uf[1], uf[0]], UY = APRON_Y - 0.02, W = (a, h, b) => [UB[0] + uf[0] * (a - 6) + ur[0] * b, UY + h, UB[1] + uf[1] * (a - 6) + ur[1] * b], yon = (a, h, b) => [uf[0] * a + ur[0] * b, h, uf[1] * a + ur[1] * b]; // a ileri (burun a = 6), b sağ
  { const GV = '#f4f5f4', KY = '#d98f2b', m = mobil ? 8 : 14, R = 1.95, ist = [[5.9, 0.12, -0.45], [5.4, 0.75, -0.35], [4.3, 1.3, -0.18], [2.4, 1.78, -0.03], [0, R, 0], [-24, R, 0], [-28, 1.65, 0.3], [-31.5, 1.05, 0.85], [-33.6, 0.35, 1.35]];
    const hal = ist.map(([a, r, k]) => Object.assign((s) => W(a, 3.55 + k + Math.cos(s * 6.28318) * r, Math.sin(s * 6.28318) * r), { o: W(a, 3.55 + k, 0) })); halkalar(G, hal, (i, s) => (s > 0.36 && s < 0.64 ? '#c4c9cc' : i > 6 ? KY : GV), m);
    const kanat = (kok, uc2, kal, renk) => { for (const s of [1, -1]) { const K = [[kok[0], kok[2], kok[3]], [uc2[0], uc2[2], uc2[3]], [uc2[1], uc2[2], uc2[3]], [kok[1], kok[2], kok[3]]], us = K.map(([a, b, h]) => W(a, h + kal, b * s)), al = K.map(([a, b, h]) => W(a, h, b * s)); dort(G, us, renk, UST); dort(G, al, '#c9ced0', ALT); dort(G, [us[0], us[1], al[1], al[0]], '#d9dcdd', yon(1, 0, 0)); dort(G, [us[3], us[2], al[2], al[3]], renk, yon(-1, 0, 0)); dort(G, [us[1], us[2], al[2], al[1]], renk, yon(0, 0, s)); } };
    kanat([-9.2, -17, 1.2, 2.35], [-16.2, -18, 17, 3.6], 0.3, '#dfe2e3'); kanat([-29.6, -33, 0.5, 4.5], [-32.4, -34, 6.2, 5], 0.16, '#e6e8e8'); for (const s of [1, -1]) dort(G, [W(-16.4, 3.8, 17 * s), W(-18, 3.8, 17 * s), W(-18.6, 6.1, 17.5 * s), W(-17.8, 6.1, 17.5 * s)], KY, yon(0, 0, s), { iki: true });
    for (const s of [0.13, -0.13]) dort(G, [W(-26.6, 5.1, s), W(-32.8, 5.1, s), W(-34.9, 11.6, s), W(-32.4, 11.6, s)], KY, yon(0, 0, s)); dort(G, [W(-26.6, 5.1, 0.13), W(-26.6, 5.1, -0.13), W(-32.4, 11.6, -0.13), W(-32.4, 11.6, 0.13)], '#e7b25f', yon(1, 0.5, 0));
    for (const s of [1, -1]) { const c = (a, r) => Object.assign((t) => W(a, 1.75 + Math.cos(t * 6.28318) * r, 5.6 * s + Math.sin(t * 6.28318) * r), { o: W(a, 1.75, 5.6 * s) }), k = mobil ? 7 : 12; halkalar(G, [c(-6.4, 0.95), c(-7.2, 1.12), c(-9.6, 1.05), c(-11, 0.62)], (i) => (i === 1 ? '#b9bec2' : GV), k); halkalar(G, [c(-6.5, 0.94), c(-6.6, 0.05)], '#2a2e31', k); halkalar(G, [c(-11, 0.62), c(-10.9, 0.03)], '#4a4f53', k); kutu(G, W, -10.6, -8, 2.5, 3, 5.6 * s - 0.15, 5.6 * s + 0.15, '#dfe2e3'); }
    for (const [a, b] of [[1.5, 0], [-15.2, 2.9], [-15.2, -2.9]]) { boru(G, W(a, 0.4, b), W(a, 2.3, b), 0.12, '#9da3a7', 5); for (const s of [0.3, -0.3]) boru(G, W(a, 0.5, b + s - 0.13), W(a, 0.5, b + s + 0.13), 0.5, '#1f2123', mobil ? 6 : 9); }
    for (const s of [1, -1]) { const yz = (a0, a1, h0, h1, r = R + 0.015) => dort(G, [[a0, h0], [a1, h0], [a1, h1], [a0, h1]].map(([a, h]) => W(a, 3.55 + h, s * Math.sqrt(Math.max(0, r * r - h * h)))), '#26333b', yon(0, 0.2, s)); if (mobil) yz(-24, 0, 0.42, 0.68); else for (let a = 0; a > -24; a -= 0.86) yz(a - 0.27, a, 0.38, 0.72); dort(G, [W(4.75, 4.08, 1.02 * s), W(3.5, 4.12, 1.52 * s), W(3.7, 4.6, 1.22 * s), W(4.55, 4.5, 0.8 * s)], '#1e272d', yon(1, 0.6, s)); }
    dort(G, [W(4.8, 4.08, -1), W(4.8, 4.08, 1), W(4.58, 4.5, 0.78), W(4.58, 4.5, -0.78)], '#1e272d', yon(1, 0.6, 0));
    for (const a of [1.6, -25.4]) { dort(G, [W(a, 3.05, -1.93), W(a - 0.9, 3.05, -1.93), W(a - 0.9, 4.95, -1.42), W(a, 4.95, -1.42)], '#3b464c', yon(0, 0, -1)); const c = a - 0.45, BS = mobil ? 5 : 14, S0 = -2.2, S1 = -9.4; for (let i = 0; i < BS; i++) { const b0 = S0 + ((S1 - S0) * i) / BS, b1 = S0 + ((S1 - S0) * (i + 1)) / BS, h = 3.05 - (2.85 * (i + 1)) / BS; dort(G, [W(c - 0.7, h, b0), W(c + 0.7, h, b0), W(c + 0.7, h, b1), W(c - 0.7, h, b1)], '#aeb4b7', UST); dort(G, [W(c - 0.7, h, b0), W(c + 0.7, h, b0), W(c + 0.7, h + 2.85 / BS, b0), W(c - 0.7, h + 2.85 / BS, b0)], '#8c9296', yon(0, 0, -1)); } // merdiven sola (güneye)
      for (const s of [0.75, -0.75]) { dort(G, [W(c + s, 2.75, S0), W(c + s, 0, S1), W(c + s, 1.15, S1), W(c + s, 4.1, S0)], '#e9ebea', yon(Math.sign(s), 0, 0), { iki: true }); boru(G, W(c + s, 0, S0 - 1), W(c + s, 2.7, S0 - 1), 0.07, '#8c9296', 4); } }
  }
  const govde = [W(5.5, 0, 0), W(-33, 0, 0)], engel = [[govde[0][0], govde[0][2], govde[1][0], govde[1][2], 2], ...[1, -1].map((s) => { const p = W(-6.6, 0, 5.6 * s), q = W(-10.8, 0, 5.6 * s); return [p[0], p[2], q[0], q[2], 1.1]; }), ...[2.9, -2.9].map((b) => { const p = W(-15.2, 0, b); return [p[0], p[2], p[0], p[2], 0.6]; }), ...[1.15, -25.85].map((a) => { const p = W(a, 0, -2), q = W(a, 0, -9.4); return [p[0], p[2], q[0], q[2], 0.9]; })];
  // bagaj arabaları ve otoparktan terminale yaya köprüsü
  if (!mobil) for (const a of [20, 23.4, 26.8]) { const [p, q] = [TER(a - 0.8, EN + 4.6), TER(a + 0.8, EN + 4.6)]; engel.push([...p, ...q, 0.8]); }
  if (!mobil) for (const [a, k] of [[20, 0], [23.4, 1], [26.8, 2]]) { const F = (p, h, q) => TF(a + p, h - 0.02, EN + 4.6 + q); kutu(G, F, -1.4, 1.4, 0.45, 0.6, -0.8, 0.8, '#6f767b'); for (const s of [-1.4, 1.35]) kutu(G, F, s, s + 0.05, 0.6, 1.5, -0.8, 0.8, '#8c9296'); for (const [p, q] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) boru(G, F(p, 0.25, q - 0.05), F(p, 0.25, q + 0.05), 0.25, '#202224', 7); ['#7a3f6a', '#2f4468', '#30343a', '#b8862c'].forEach((r, i) => kutu(G, F, -1.15 + i * 0.6, -0.65 + i * 0.6, 0.6, 1.05 + ((i * 7 + k * 5) % 4) * 0.12, -0.55, 0.55, r)); }
  { const M = (a, h, b) => TF(a, h, b), h0 = zemin.y(...TER(44.5, -31)) - APRON_Y + 0.25; for (const [b0, b1] of [[-42, -32]]) { dort(G, [M(42.5, h0, b0), M(46.5, h0, b0), M(46.5, h0, b1), M(42.5, h0, b1)], '#b9bdbd', ALT); dort(G, [M(42.2, h0 + 3.4, b0), M(46.8, h0 + 3.4, b0), M(46.8, h0 + 3.4, b1), M(42.2, h0 + 3.4, b1)], '#e4e6e5', UST); for (const [a, s] of [[42.5, -1], [46.5, 1]]) dort(C, [M(a, h0, b0), M(a, h0, b1), M(a, h0 + 3.4, b1), M(a, h0 + 3.4, b0)], CAM, yA.map((v) => v * s), { uv: [[0, 0], [5, 0], [5, 1.1], [0, 1.1]] }); } const yk = Math.min(zemin.y(...TER(44.5, -45)), OTOPARK_Y) - APRON_Y - 0.4; for (const [b, d] of [[-48, eksi(yB)], [-42, yB]]) duvar(PN, 41, 48, yk, h0 + 4.4, b, d, '#d9d5cb'); for (const [a, d] of [[41, eksi(yA)], [48, yA]]) yan(PN, a, -48, -42, yk, h0 + 4.4, d, '#d9d5cb'); dort(G, [M(40.7, h0 + 4.4, -48.3), M(48.3, h0 + 4.4, -48.3), M(48.3, h0 + 4.4, -41.7), M(40.7, h0 + 4.4, -41.7)], '#8a9198', UST); }

  // ---- malzemeler ----
  const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshLambertMaterial(o), tar = typeof document !== 'undefined', D = tar ? { beton: betonDoku(mobil), puruz: puruzDoku(), panel: panelDoku(), cam: camDoku(), yazi: yaziDoku(mobil) } : {};
  const zm = mal({ vertexColors: true, map: D.beton ?? null, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 }), gm = mal({ vertexColors: true, map: D.puruz ?? null }), pm = mal({ vertexColors: true, map: D.panel ?? null });
  const cm = new THREE.MeshStandardMaterial({ vertexColors: true, map: D.cam ?? null, roughness: 0.16, metalness: 0.35, emissive: '#ffdfa8', emissiveIntensity: 0, emissiveMap: D.cam ?? null }), ym = new THREE.MeshStandardMaterial({ map: D.yazi ?? null, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: D.yazi ?? null }), lm = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffe9bf', emissiveIntensity: 0.05, roughness: 0.4 });
  for (const [A, m, ad, g] of [[Z, zm, 'zemin'], [G, gm, 'yapi', 1], [PN, pm, 'panel', 1], [C, cm, 'cam'], [Y, ym, 'yazi'], [L, lm, 'lamba']]) { if (!A.k) continue; const o = A.ag(m, 'hava_' + ad); o.receiveShadow = A !== L; o.castShadow = !!g && !mobil; m.userData.outlineParameters = { visible: false }; if (A === Z) o.renderOrder = -1; grup.add(o); }
  grup.userData.lambalar = lambalar; grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // ---- sürüş yüzeyi ve çarpışma ----
  const eskiY = zemin.yuzeyY, eskiT = zemin.yolUstunde, eskiE = zemin.engelMi, yakin = (x, z) => x > -2640 && x < -1720 && z > 5310 && z < 8345, par = [...engel, ...noktalar.map(([x, z, r]) => [x, z, x, z, r])];
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => (yakin(x, z) && sertte(x, z) ? havaKot(x, z) : eskiY.call(zemin, x, z, ...k));
  zemin.yolUstunde = (x, z, ...k) => (yakin(x, z) && sertte(x, z) ? 'servis' : eskiT?.call(zemin, x, z, ...k));
  zemin.engelMi = (x, z, ...k) => { if (x > -2480 && x < -2340 && z > 7060 && z < 7400) for (const [a, b, c, d, r] of par) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  const geceAyarla = (g = 0) => { cm.emissiveIntensity = g * 0.55; ym.emissiveIntensity = g * 0.04; lm.emissiveIntensity = 0.05 + g * 2.4; };
  return { grup, geceAyarla, engel: par, sayi: { cizim: grup.children.length, ucgen: Math.round(grup.children.reduce((t, o) => t + o.geometry.index.count / 3, 0)), parca: Object.fromEntries(grup.children.map((o) => [o.name, o.geometry.index.count / 3])) } };
}

// ---------------- dokular ----------------
const rast = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
function betonDoku(mobil) { // 10 × 10 m: 5 m'lik dökme beton plaklar, derz ve lekeler
  const B = mobil ? 256 : 512, [c, g] = tuval(B), r = rast(11), y = B / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 234 + Math.round(r() * 9); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * y, j * y, y, y); }
  for (let i = 0; i < B * 7; i++) { const v = r() < 0.5 ? 255 : 150; g.fillStyle = `rgba(${v},${v},${v},${0.06 + r() * 0.1})`; const s = 1 + r() * 2; g.fillRect(r() * B, r() * B, s, s); }
  g.fillStyle = 'rgba(70,66,60,0.3)'; const e = Math.max(1, B / 256); for (const k of [0, y]) { g.fillRect(k, 0, e, B); g.fillRect(0, k, B, e); } const t = dokuYap(c); t.anisotropy = 8; return t;
}
function panelDoku() { const [c, g] = tuval(128); g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#eeeeee'; g.fillRect(64, 0, 64, 64); g.fillStyle = '#8d9193'; for (const k of [0, 64]) { g.fillRect(k, 0, 2, 128); g.fillRect(0, k, 128, 2); } return dokuYap(c); } // 3 × 3 m: 1,5 m'lik kompozit levhalar
function camDoku() { const [c, g] = tuval(128), q = g.createLinearGradient(0, 0, 128, 128); q.addColorStop(0, '#ffffff'); q.addColorStop(0.5, '#b9c6c6'); q.addColorStop(1, '#eef4f3'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4c5557'; for (const k of [0, 64]) { g.fillRect(k, 0, 4, 128); g.fillRect(0, k, 128, 4); } return dokuYap(c); }
function yaziDoku(mobil) { // üst yarı: cephe yazısı (saydam zemin); alt yarı: iki kapı levhası
  const k = mobil ? 1 : 2, [c, g] = tuval(512 * k, 128 * k); g.scale(k, k); g.fillStyle = '#f3f4f3'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#9ba0a2'; for (let x = 0; x < 512; x += 30.72) g.fillRect(x, 0, 0.7, 64); for (const y of [15, 47]) g.fillRect(0, y, 512, 0.7); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(40,46,50,0.55)'; g.shadowOffsetX = g.shadowOffsetY = 1.4 * k; g.fillStyle = '#868e94'; g.font = '700 27px "Barlow SC", Arial, sans-serif'; g.fillText('AĞRI AHMED-İ HANİ', 256, 17, 500); g.fillText('HAVALİMANI / AIRPORT', 256, 47, 500); g.shadowColor = 'transparent';
  for (const [x, a, b] of [[0, 'İÇ HATLAR GELEN YOLCU', 'Domestic Arrivals'], [256, 'İÇ HATLAR GİDEN YOLCU', 'Domestic Departures']]) { g.fillStyle = '#1c1f22'; g.fillRect(x, 64, 256, 64); g.fillStyle = '#ffffff'; g.font = '700 21px "Barlow SC", Arial, sans-serif'; g.fillText(a, x + 128, 86, 240); g.font = '600 15px "Barlow SC", Arial, sans-serif'; g.fillText(b, x + 128, 110, 240); }
  return dokuYap(c, false);
}
