// Tutak çarşısının meydanı: üç katlı beyaz yapı, betonlu alan, çimenlik, anıt, bayraklar. Kodla çizim.
//   MEYDAN_YER | meydanVeri(sehir): dunyaKur'dan önce | meydanBos(x, z) | meydanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Yer: yapının damı, çimenlik, yeşil şeritler, kulübe uydudan (2023-04-19). Yapının cephesi ve meydanda sonradan yapılan anıt Harun'un videosundan (v4 20–25. sn).
// Tahmin: anıtın biçimi (videoda yalnız krem renkli, ~7 m yüksek bir dikme seçiliyor) ve yeri (±5 m), banklar, lambalar, yapının girişi. Yapının ne olduğu bilinmiyor; üstüne yazı konmadı.
import { bolumKur, uz, cerceve, dunya, icinde, bir, duvarlar, kirma, sira, pano, pencere, camKapi, kotlu, serit, bayrak, yerAc, tutakMi, duvarAyikla, SOGUK } from './tutak-ortak.js';

const UST = [0, 1, 0], W = cerceve([-138, -100.7], 8.5), R = [-7.1, -15, 7.1, 15], TABAN = { yapi: dunya(W, R), kulube: dunya(cerceve([-137.8, -67.4], 4), [-2.1, -1.4, 2.1, 1.4]) };
const ALAN = [[-126, -118], [-117.5, -109], [-99, -104], [-97, -84], [-101, -72], [-103, -59], [-115.5, -56.5], [-151, -60], [-150, -84], [-130, -83]], CIM = [[-117, -108], [-107.8, -106.8], [-99.4, -103.8], [-106.4, -84.3], [-119.3, -77.9], [-119.9, -92.7], [-116.6, -97.7]], UCGEN = [[-115.2, -57.4], [-102.8, -62.6], [-103.2, -56]];
const SERIT = [[[-151.4, -59.6], [-124.4, -56.6]], [[-150.2, -83], [-151.6, -62]]], ANIT = [-109.5, -70.5], BANK = [[-122.6, -88, 95], [-121.6, -80.5, 80], [-133, -61.2, 6], [-143, -62.3, 6]], LAMBA = [[-128.5, -63.5], [-122.8, -97], [-146.5, -74], [-105, -78.5]];
export const MEYDAN_YER = [{ x: -127, z: -86, r: 45 }];
const yakinCim = (x, z) => icinde(x, z, CIM) || icinde(x, z, UCGEN) || SERIT.some(([a, b]) => { const l = uz(a, b), t = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l))); return Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z) < 1.4; });
export const meydanBos = (x, z) => x > -153 && x < -96 && z > -120 && z < -55 && ((icinde(x, z, ALAN) && !yakinCim(x, z)) || icinde(x, z, dunya(W, [-8.4, -16.3, 8.4, 16.3])));
export function meydanVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakMeydan) return 0; const n = yerAc(sehir, 'meydan', TABAN), duz = (p) => p.flat().map(bir); duvarAyikla(sehir, meydanBos);
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = w.p ?? w; for (let i = 0; i < p.length; i += 2) if (p[i] > -152 && p[i] < -101 && p[i + 1] > -100 && p[i + 1] < -53.5) return false; return true; });
  (sehir.sehirZemin ??= []).push({ p: duz(ALAN), t: 'otopark' }, { p: duz(CIM), t: 'bahce' }, { p: duz(UCGEN), t: 'bahce' }); (sehir.agacOlculu ??= []).push(duz(ALAN)); sehir.tutakMeydan = true; return n;
}

function yapi(B) {
  const P = TABAN.yapi, { y0 } = kotlu(B, P), KH = 3.3, H = KH * 3 + 0.5, D = duvarlar(B, P, y0, H, '#f0ede6', '#a9a49a'); kirma(B, W, R, y0 + H, 0.7, 2.7, '#6f463a', '#51332a');
  D.forEach((F, i) => { const uzun = F.L > 20; sira(B, F, y0, 3, KH, uzun ? 2.7 : 2.6, 1.3, 1.6, { y: 1.15, sove: '#dcd8ce', stil: 1, atla: (s, k) => (i === 0 && k === 0 && Math.abs(s - F.L / 2) < 2.2) || (i === 3 && k < 3 && s > F.L * 0.64 && s < F.L * 0.72) });
    if (!B.mobil) { for (const k of [1, 2]) pano(B, F, 0, F.L, y0 + KH * k + 0.1, y0 + KH * k + 0.24, '#dedad0', 0.045); } pano(B, F, 0, F.L, y0, y0 + 0.55, '#b9b3a7', 0.04); });
  // güney giriş: basamak, iki ayaklı saçak, camlı kapı
  const F = D[0], m = F.L / 2, o = (s, v) => { const p = F.P(s, 0, v); return [p[0], p[2]]; }; camKapi(B, F, m - 1.5, m + 1.5, y0, y0 + 2.7);
  const c = o(m, 1.4), g = Math.max(0, y0 - B.Y(...c)), n = Math.max(1, Math.ceil(g / 0.18)); for (let i = 0; i < n; i++) B.kutu(...o(m, 0.9 + i * 0.16), 2.3, 0.9 + i * 0.16, B.Y(...c) - 0.5, y0 - (g * i) / n - 0.01, i % 2 ? '#bdb7ab' : '#c6c0b4', { U: F.d });
  B.kutu(...c, 2.6, 1.5, y0 + 2.95, y0 + 3.2, '#e6dfcd', { U: F.d, alt: true }); for (const s of [-2.3, 2.3]) { const p = o(m + s, 2.6); B.kutu(...p, 0.16, 0.16, B.Y(...p) - 0.4, y0 + 2.95, '#e6dfcd', { U: F.d, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
  const f = (x, z) => { const dx = x - F.a[0], dz = z - F.a[1], s = dx * F.d[0] + dz * F.d[1], v = dx * F.n[0] + dz * F.n[2]; return Math.abs(s - m) < 2.3 && v > 0 && v < 1.8 + n * 0.32 ? y0 - Math.max(0, (g * (v - 1.8)) / (n * 0.32)) : null; }; f.yer = [c]; B.yuru.push(f); B.lamba.push([c[0], y0 + 2.85, c[1]]);
}
function meydan(B) {
  const cim = (P, e, renk) => { const o = P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]), k = (q) => [q[0], B.Y(...q) + e, q[1]]; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; B.A.cok([k(o), k(a), k(b)], renk[i % renk.length], UST); B.duvar(a, b, e + 0.1, 0.2, '#cfcabd', { engel: false, adim: 12 }); }); };
  cim(CIM, 0.1, ['#6d7f3d', '#728443', '#687a3a']); cim(UCGEN, 0.1, ['#6d7f3d', '#728443']); B.duvar([-115.4, -57.6], [-103, -63], 0.75, 0.25, '#d5cfc1', { ust: '#e2ddd0' });
  for (const [a, b] of SERIT) { const l = uz(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = 1.1; serit(B, [a, b], g * 2, '#6b6a3f', 0.12); for (const s of [-1, 1]) B.duvar([a[0] - d[1] * g * s, a[1] + d[0] * g * s], [b[0] - d[1] * g * s, b[1] + d[0] * g * s], 0.24, 0.16, '#cfcabd', { engel: false, adim: 12 });
    const n = Math.round(l / (B.mobil ? 4.5 : 1.7)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t + Math.sin(i * 7.3) * 0.25, z = a[1] + (b[1] - a[1]) * t + Math.cos(i * 5.1) * 0.25, y = B.Y(x, z), r = 0.42 + 0.16 * Math.abs(Math.sin(i * 3.7)); B.boru([x, y, z], [x, y + r * 0.9, z], r * 0.75, i % 3 ? '#4c6630' : '#7d6a35', { m: B.mobil ? 4 : 7, r2: r }); B.boru([x, y + r * 0.9, z], [x, y + r * 1.8, z], r, i % 3 ? '#56713a' : '#8b773e', { m: B.mobil ? 4 : 7, r2: r * 0.35, uc: true }); } }
  // kulübe
  { const P = TABAN.kulube, { y0 } = kotlu(B, P), D = duvarlar(B, P, y0, 2.5, '#d8d6cf'); B.kutu(-137.8, -67.4, 2.4, 1.7, y0 + 2.5, y0 + 2.66, '#eef0ef', { U: cerceve([0, 0], 4).U, alt: true }); pano(B, D[0], 0.5, 1.5, y0, y0 + 2.1, '#5a656b', 0.04); pencere(B, D[0], 2.9, y0 + 0.95, 1.6, 1.05, { stil: 1 }); }
  // anıt: üç basamaklı kaide, krem dikme
  { const [x, z] = ANIT, y = B.Y(x, z), U = cerceve([0, 0], 20).U; [[3, 0.18], [2.4, 0.36], [1.8, 0.54]].forEach(([r, h], i) => B.kutu(x, z, r, r, y - 0.4, y + h, i % 2 ? '#cbc4b3' : '#d5cebe', { U })); B.kutu(x, z, 1.15, 0.8, y + 0.54, y + 1.7, '#d9ccb2', { U, ustRenk: '#e5dcc8' }); B.kutu(x, z, 0.75, 0.42, y + 1.7, y + 6.9, '#e6dbc3', { U }); B.kutu(x, z, 0.86, 0.52, y + 6.9, y + 7.15, '#d4c7ab', { U, alt: true }); if (!B.mobil) for (const s of [-0.86, 0.86]) { const p = [x + U[0] * s, z + U[1] * s]; B.kutu(...p, 0.1, 0.3, y + 1.7, y + 5.4, '#d4c7ab', { U }); } B.engel.push([x - U[0] * 0.8, z - U[1] * 0.8, x + U[0] * 0.8, z + U[1] * 0.8, 0.9]);
    const f = (a, b) => { const dx = a - x, dz = b - z, u = Math.abs(dx * U[0] + dz * U[1]), v = Math.abs(-dx * U[1] + dz * U[0]), m = Math.max(u, v); return m < 1.8 ? y + 0.54 : m < 2.4 ? y + 0.36 : m < 3 ? y + 0.18 : null; }; f.yer = [ANIT]; B.yuru.push(f); for (const s of [-4.2, 4.2]) { const p = [x + U[0] * s + 0.4, z + U[1] * s - 0.8]; bayrak(B, p, 7.5, 1.3, 0.5); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); } }
  for (const [x, z, a] of BANK) { const V = cerceve([x, z], a), y = B.Y(x, z), k = (u, v, p, q, y0, y1, r) => B.kutu(...V(u, v), p, q, y + y0, y + y1, r, { U: V.U, alt: true }); k(0, 0, 0.9, 0.22, 0.4, 0.46, '#8a5a3a'); k(0, -0.24, 0.9, 0.03, 0.52, 0.86, '#8a5a3a'); for (const s of [-0.7, 0.7]) k(s, -0.03, 0.05, 0.22, -0.1, 0.4, '#3c4246'); B.engel.push([...V(-0.8, 0), ...V(0.8, 0), 0.25]); }
  for (const [x, z] of LAMBA) { const y = B.Y(x, z); B.boru([x, y - 0.4, z], [x, y + 4.2, z], 0.075, '#2f3a40', { r2: 0.05, m: B.mobil ? 4 : 8, G: B.M }); B.boru([x, y + 4.2, z], [x, y + 4.62, z], 0.12, '#f3f2ea', { m: 6, r2: 0.2, uc: true, gece: [SOGUK, 0.95] }); B.engel.push([x, z, x + 0.01, z, 0.15]); B.lamba.push([x, y + 4.4, z]); }
}
export const meydanKur = (zemin, { mobil = false } = {}) => bolumKur('tutak_meydan', [['yapi', [-138, -100], yapi], ['alan', [-125, -75], meydan]], zemin, mobil);
export const MEYDAN_OLCU = { TABAN, ALAN, YURU: [[[-120, -56.5], [-126, -72], [-128, -80]], [W(0, 21), W(0, 16.2)], [[-120, -58], [-118, -72], [-113.5, -71]]] };
