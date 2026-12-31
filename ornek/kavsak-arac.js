// Yol boyundaki bahçelerde duran iş araçları: tır, dorse, tanker, kamyon, otobüs, minibüs, kepçe, ekskavatör, traktör, konteyner (kodla çizim).
//   aracKoy(B, tur, x, z, aci, ek): aracı bölümün örgüsüne yazar; ayrı çizim çağrısı yok. aci: burnun baktığı yön (derece; 0 doğu, -90 kuzey, 90 güney).
//   Aynı tür ve renk bir kez kurulur, sonra yerine kopyalanır; araç arazinin eğimine yatar. Arabalar burada değil: sehir.otoparkArac (arac-kalabalik.js).
// Ölçüler ortak Avrupa tırı ve otobüsü boylarıdır (dorse 13,6 m, en 2,55 m, boy 4 m). Marka, logo, plaka yazısı yok.
import { kurucu, sirala } from './eleskirt-ortak.js';

const CAM = '#1b2328', LASTIK = '#1c1c1d', SASI = '#2a2b2d', JANT = '#8d9194', GRI = '#55585a', FAR = '#dfe4e6', STOP = '#8e1f1a';
const tonla = (r, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(r.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

// ---- yerel parçalar (x öne, y yukarı, z sağa) ----
const kutu = (B, x0, x1, z0, z1, y0, y1, renk, ek = {}) => B.kutu((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1, renk, { G: B.K, alt: true, ...ek });
// yandan görünüş N [x, y] (dışbükey), yarı eni w; kenar: { sıra: renk }
function govde(B, N, w, renk, { kenar = {}, G = B.K } = {}) {
  const o = N.reduce((t, q) => [t[0] + q[0] / N.length, t[1] + q[1] / N.length], [0, 0]); for (const s of [-1, 1]) G.cok(N.map(([x, y]) => [x, y, s * w]), renk, [0, 0, s]);
  N.forEach((a, i) => { const b = N[(i + 1) % N.length]; G.cok([[...a, -w], [...b, -w], [...b, w], [...a, w]], kenar[i] ?? renk, [(a[0] + b[0]) / 2 - o[0], (a[1] + b[1]) / 2 - o[1], 0]); });
}
// önden görünüş N [z, y] (dışbükey), x0..x1 boyunca uzar
function boyuna(B, N, x0, x1, renk, { uc = renk, G = B.K, ust } = {}) {
  const oy = N.reduce((t, q) => t + q[1] / N.length, 0); N.forEach((a, i) => { const b = N[(i + 1) % N.length], my = (a[1] + b[1]) / 2 - oy, mz = (a[0] + b[0]) / 2; G.cok([[x0, a[1], a[0]], [x0, b[1], b[0]], [x1, b[1], b[0]], [x1, a[1], a[0]]], ust && my > 0 && Math.abs(mz) < 0.5 ? ust : renk, [0, my, mz]); });
  for (const [x, s] of [[x0, -1], [x1, 1]]) G.cok(N.map(([z, y]) => [x, y, z]), uc, [s, 0, 0]);
}
const yan = (B, s, w, N, renk, o = 0.012, G = B.K) => G.cok(N.map(([x, y]) => [x, y, s * (w + o)]), renk, [0, 0, s]);
const yanDik = (B, w, x0, x1, y0, y1, renk, o = 0.012, G) => { for (const s of [-1, 1]) yan(B, s, w, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], renk, o, G); };
// kesitin a→b kenarında (ön cam, panjur, arka yüz) t0..t1 oranında, z0..z1 eninde parça; ileri: yüzün baktığı yön (1 öne, -1 arkaya)
const alin = (B, a, b, z0, z1, t0, t1, renk, ileri = 1, o = 0.014, G = B.K) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [Math.abs((b[1] - a[1]) / L) * ileri, Math.abs((b[0] - a[0]) / L)], q = (t, z) => [a[0] + (b[0] - a[0]) * t + n[0] * o, a[1] + (b[1] - a[1]) * t + n[1] * o, z]; G.cok([q(t0, z0), q(t1, z0), q(t1, z1), q(t0, z1)], renk, [n[0], n[1], 0]); };
const disk = (B, x, y, z, r, renk, s, m, G = B.A) => G.cok(sirala(m, (k) => [x + r * Math.cos((k / m) * 2 * Math.PI), y + r * Math.sin((k / m) * 2 * Math.PI), z]), renk, [0, 0, s]);
// z: tekerin dış yüzü (yönüyle)
function teker(B, x, z, r = 0.5, en = 0.3, jant = JANT) {
  const s = Math.sign(z), m = B.mobil ? 7 : 14; B.boru([x, r, z - s * en], [x, r, z], r, LASTIK, { m, G: B.A }); disk(B, x, r, z, r, LASTIK, s, m); disk(B, x, r, z + s * 0.006, r * 0.6, jant, s, m > 8 ? 12 : 6); if (!B.mobil) { disk(B, x, r, z + s * 0.012, r * 0.42, tonla(jant, 0.55), s, 12); disk(B, x, r, z + s * 0.018, r * 0.17, jant, s, 8); }
}
const dingil = (B, x, w, r, en, jant) => { for (const s of [-1, 1]) teker(B, x, s * w, r, en, jant); };
const camurluk = (B, x, w, r, renk = '#17181a') => { const n = B.mobil ? 6 : 10; for (const s of [-1, 1]) yan(B, s, w, sirala(n + 1, (k) => [x + r * Math.cos((k / n) * Math.PI), Math.max(0.44, r * 0.86 * Math.sin((k / n) * Math.PI) + 0.5 * 0.9)]), renk, 0.006); };

// ---- kabin: x burnun ucu ----
function kabin(B, x, renk, { h = 3.62, boy = 2.2, w = 1.23 } = {}) {
  const N = [[x - 0.12, 0.4], [x, 1.0], [x - 0.05, 1.86], [x - 0.36, h - 0.52], [x - 0.8, h - 0.05], [x - boy + 0.08, h], [x - boy, 0.92], [x - boy + 0.5, 0.4]], koyu = tonla(renk, 0.72), ince = !B.mobil;
  govde(B, N, w, renk, { kenar: { 0: '#36393b', 7: SASI } }); alin(B, N[2], N[3], -1.1, 1.1, 0.03, 0.95, CAM); alin(B, N[1], N[2], -0.94, 0.94, 0.1, 0.72, '#1f2123');
  for (const s of [-1, 1]) {
    yan(B, s, w, [[x - 0.2, 1.92], [x - 0.5, h - 0.66], [x - 1.3, h - 0.66], [x - 1.3, 1.92]], CAM); alin(B, N[0], N[1], s > 0 ? 0.72 : -1.16, s > 0 ? 1.16 : -0.72, 0.42, 0.9, FAR);
    kutu(B, x - 0.36, x - 0.2, s > 0 ? w + 0.08 : -w - 0.26, s > 0 ? w + 0.26 : -w - 0.08, 2.0, 2.86, '#1a1b1c', { alt: ince });
    if (!ince) continue; kutu(B, x - 0.32, x - 0.26, s > 0 ? w : -w - 0.1, s > 0 ? w + 0.1 : -w, 2.78, 2.82, '#1a1b1c');
    yan(B, s, w, [[x - 1.36, 0.95], [x - 1.33, 0.95], [x - 1.33, h - 0.55], [x - 1.36, h - 0.55]], koyu); yan(B, s, w, [[x - 0.16, 1.02], [x - 0.13, 1.02], [x - 0.17, 1.86], [x - 0.2, 1.86]], koyu); yan(B, s, w, [[x - 1.28, 1.5], [x - 1.06, 1.5], [x - 1.06, 1.55], [x - 1.28, 1.55]], '#222426', 0.02);
    kutu(B, x - 0.78, x - 0.28, s > 0 ? w - 0.06 : -w - 0.03, s > 0 ? w + 0.03 : -w + 0.06, 0.5, 0.56, '#4a4d50'); // basamak
  }
  if (ince) { for (const t of [0.22, 0.36, 0.5, 0.64]) alin(B, N[1], N[2], -0.9, 0.9, t, t + 0.035, '#5c6063', 1, 0.022); alin(B, N[3], N[4], -1.05, 1.05, 0.2, 0.45, '#25282a', 1, 0.05); for (const z of [-0.8, -0.4, 0.4, 0.8]) kutu(B, x - 0.86, x - 0.78, z - 0.09, z + 0.09, h - 0.06, h + 0.01, '#d08a2a'); alin(B, N[2], N[3], -0.7, -0.02, 0.06, 0.09, '#0e1113', 1, 0.024); alin(B, N[2], N[3], 0.1, 0.78, 0.06, 0.09, '#0e1113', 1, 0.024); }
  camurluk(B, x - 1.36, w, 0.66); dingil(B, x - 1.36, w + 0.03, 0.5, 0.31);
}
const sasi = (B, x0, x1, y = 0.95) => { for (const z of [-0.42, 0.42]) kutu(B, x0, x1, z - 0.05, z + 0.05, y - 0.26, y, SASI, { G: B.A }); };
function cekiciYap(B, x, renk, ek) { // çekici: burnu x'te, 6 m
  kabin(B, x, renk, ek); sasi(B, x - 6, x - 2); dingil(B, x - 4.9, 1.24, 0.5, 0.58); if (B.mobil) return;
  for (const s of [-1, 1]) { B.boru([x - 3.7, 0.72, s * 0.95], [x - 2.45, 0.72, s * 0.95], 0.3, '#a9adaf', { m: 10, uc: true, G: B.K }); disk(B, x - 2.45, 0.72, s * 0.95, 0.01, GRI, 1, 4); boyuna(B, [[s * 0.94, 1.0], [s * 0.94, 1.12], [s * 1.24, 1.12], [s * 1.24, 1.0]], x - 5.5, x - 4.3, '#1d1e20'); }
  B.kutu(x - 5, 0, 0.5, 0.42, 0.95, 1.12, '#232426', { G: B.A }); B.boru([x - 2.35, 1, -0.9], [x - 2.35, 3.4, -0.9], 0.07, '#8b8f91', { m: 7, G: B.K, uc: true });
}

// ---- dorse: x0 arka uç, x1 ön uç; kasa: branda | sac | acik | tank | yatik (alçak yükleyici) ----
function dorseYap(B, x0, x1, { kasa = 'branda', renk = '#9a9c98', yuk = 0, ayak = true } = {}) {
  const ince = !B.mobil, koyu = tonla(renk, 0.8), w = 1.27, dip = 1.2, bas = x0 + 2.3;
  if (kasa === 'yatik') { kutu(B, x0, x1 - 3.4, -1.3, 1.3, 0.72, 0.95, '#6b4a3a'); kutu(B, x1 - 3.4, x1, -1.1, 1.1, 1.25, 1.45, SASI); kutu(B, x1 - 3.7, x1 - 3.2, -1, 1, 0.72, 1.45, SASI); for (const x of [x0 + 1.4, x0 + 2.4, x0 + 3.4]) dingil(B, x, 1.24, 0.42, 0.34); if (yuk) { kutu(B, x0 + 2, x1 - 5, -0.9, 0.9, 0.95, 1.5, '#8d8a80'); } return; }
  sasi(B, x0 + 0.1, x1 - 0.6, 1.12);
  if (kasa === 'tank') {
    const m = ince ? 18 : 9, y = 2.3, r = 1.1; B.boru([x0 + 0.35, y, 0], [x1 - 0.1, y, 0], r, renk, { m, G: B.K, uc: true }); { const N = sirala(m, (k) => [x0 + 0.35, y + r * Math.cos((k / m) * 2 * Math.PI), r * Math.sin((k / m) * 2 * Math.PI)]); B.K.cok(N, koyu, [-1, 0, 0]); }
    if (ince) { for (const x of [x0 + 0.5, x0 + 3.6, x0 + 6.8, x0 + 10, x1 - 0.3]) B.boru([x - 0.05, y, 0], [x + 0.05, y, 0], r + 0.025, koyu, { m, G: B.K }); for (const x of [x0 + 2.4, x0 + 6, x0 + 9.4]) B.boru([x, y + r - 0.05, 0], [x, y + r + 0.16, 0], 0.28, GRI, { m: 10, uc: true, G: B.K }); kutu(B, x0 + 0.3, x0 + 0.36, -0.75, -0.4, 0.9, 3.4, '#7d8183'); }
    kutu(B, x0 + 0.8, x1 - 1, -0.24, 0.24, y + r - 0.02, y + r + 0.05, '#7d8183'); for (const s of [-1, 1]) kutu(B, x0 + 1, x1 - 4, s > 0 ? 0.95 : -1.2, s > 0 ? 1.2 : -0.95, 0.98, 1.24, SASI);
  } else if (kasa === 'acik') {
    boyuna(B, [[-w, dip], [-w, dip + 0.75], [w, dip + 0.75], [w, dip]], x0, x1, renk, { ust: '#6d6458' }); kutu(B, x1 - 0.12, x1, -w, w, dip, dip + 1.6, koyu); if (ince) for (let x = x0 + 1.6; x < x1 - 0.5; x += 2.3) yanDik(B, w, x, x + 0.08, dip, dip + 0.78, koyu, 0.03);
    if (yuk === 1) for (const [a, b, c, h] of [[0.6, 4.2, 1.05, 0.7], [4.8, 8.6, 1.0, 0.9], [9.1, 12.4, 1.08, 0.6]]) kutu(B, x0 + a, x0 + b, -c, c, dip + 0.7, dip + 0.75 + h, ['#b98f5c', '#a8553c', '#9b9890'][Math.round(a) % 3], { G: B.A });
  } else {
    const sac = kasa === 'sac', G = sac ? B.K : B.A, h = 3.96; boyuna(B, [[-w, dip], [-w, h - 0.13], [-w + 0.12, h], [w - 0.12, h], [w, h - 0.13], [w, dip]], x0, x1, renk, { G, uc: sac ? renk : '#c4c5c1', ust: tonla(renk, 1.06) });
    yanDik(B, w, x0, x1, dip, dip + 0.13, '#3b3d3f'); if (ince) { const a = sac ? 0.95 : 1.24; for (let x = x0 + 0.05; x < x1; x += a) yanDik(B, w, x, x + (sac ? 0.03 : 0.06), dip + 0.14, h - 0.14, koyu, 0.01, G); if (!sac) yanDik(B, w, x0, x1, h - 0.24, h - 0.17, koyu, 0.014, G); for (const x of [x0, x1 - 0.1]) yanDik(B, w, x, x + 0.1, dip, h - 0.13, sac ? koyu : '#b9bbb8', 0.016); }
    const arka = [[x0, dip + 0.1], [x0, h - 0.1]]; if (!sac) alin(B, ...arka, -1.2, 1.2, 0, 1, '#bcbdb8', -1); if (ince) { alin(B, ...arka, -0.012, 0.012, 0, 1, '#4a4c4d', -1, 0.03); for (const z of [-0.85, -0.3, 0.3, 0.85]) alin(B, ...arka, z - 0.018, z + 0.018, 0, 1, '#77797a', -1, 0.035); }
  }
  for (const x of [bas, bas + 1.31, bas + 2.62]) dingil(B, x, 1.24, 0.5, 0.36); kutu(B, x0, x0 + 0.12, -1.2, 1.2, 0.62, 0.8, '#3b3d3f', { G: B.A });
  for (const s of [-1, 1]) { alin(B, [x0, 0.98], [x0, 1.14], s > 0 ? 0.75 : -1.2, s > 0 ? 1.2 : -0.75, 0, 1, STOP, -1, 0.02); if (ince) { for (const x of [bas - 0.66, bas + 0.655, bas + 1.965, bas + 3.27]) kutu(B, x - 0.02, x + 0.02, s > 0 ? 0.88 : -1.24, s > 0 ? 1.24 : -0.88, 0.5, 1.08, '#1a1b1c', { G: B.A }); for (const y of [0.55, 0.82]) kutu(B, bas + 3.6, x1 - 3.4, s * 1.2 - 0.02, s * 1.2 + 0.02, y, y + 0.1, '#8d9092'); } }
  if (ayak) for (const s of [-1, 1]) { kutu(B, x1 - 2.75, x1 - 2.6, s * 0.7 - 0.07, s * 0.7 + 0.07, 0.06, 1.0, GRI, { G: B.A }); kutu(B, x1 - 2.85, x1 - 2.5, s * 0.7 - 0.14, s * 0.7 + 0.14, 0, 0.07, GRI, { G: B.A }); }
}

// ---- türler: boy L ve en W yalnız engel ve oturma için ----
const TUR = {
  tir: { L: 16.4, W: 2.55, ciz(B, { renk = '#d9d8d2', ...k }) { cekiciYap(B, 8.2, renk, {}); dorseYap(B, -8.2, 5.4, { ...k, renk: k.kasaRenk ?? '#9a9c98', ayak: false }); } },
  cekici: { L: 6, W: 2.5, ciz(B, { renk = '#d9d8d2' }) { cekiciYap(B, 3, renk, {}); } },
  dorse: { L: 13.6, W: 2.55, ciz(B, k) { dorseYap(B, -6.8, 6.8, { ...k, renk: k.renk ?? '#9a9c98' }); } },
  kamyon: { L: 8.6, W: 2.5, ciz(B, { renk = '#d9d8d2', kasa = 'kutu', kasaRenk = '#dfded8' }) {
    const ince = !B.mobil, w = 1.24, koyu = tonla(kasaRenk, 0.82); kabin(B, 4.3, renk, { h: 2.95, boy: 1.85, w: 1.16 }); sasi(B, -4.2, 2.4); dingil(B, -2.3, 1.2, 0.48, 0.56); if (kasa === 'tank') { B.boru([-4.1, 2.02, 0], [2.1, 2.02, 0], 1.02, kasaRenk, { m: ince ? 16 : 8, G: B.K, uc: true }); B.K.cok(sirala(12, (k) => [-4.1, 2.02 + 1.02 * Math.cos(k * 0.5236), 1.02 * Math.sin(k * 0.5236)]), koyu, [-1, 0, 0]); if (ince) for (const x of [-4, -1, 2]) B.boru([x - 0.04, 2.02, 0], [x + 0.04, 2.02, 0], 1.045, koyu, { m: 16, G: B.K }); return; }
    const damper = kasa === 'damper', acik = kasa === 'acik' || damper, h = acik ? (damper ? 2.25 : 1.75) : 3.35; boyuna(B, damper ? [[-1, 1.05], [-w, 1.4], [-w, h], [w, h], [w, 1.4], [1, 1.05]] : [[-w, 1.05], [-w, h], [w, h], [w, 1.05]], -4.3, 2.2, kasaRenk, { G: kasa === 'branda' ? B.A : B.K, ust: acik ? '#7d705c' : tonla(kasaRenk, 1.05) });
    if (acik) kutu(B, 2.08, 2.2, -w, w, 1.05, damper ? 2.7 : 2.6, koyu); if (ince) for (let x = -4.25; x < 2.2; x += acik ? 1.06 : 1.28) yanDik(B, w, x, x + (damper ? 0.1 : 0.05), 1.42, h - 0.05, koyu, damper ? 0.03 : 0.01); if (!acik && ince) { alin(B, [-4.3, 1.15], [-4.3, h - 0.1], -0.012, 0.012, 0, 1, '#4a4c4d', -1); for (const z of [-0.6, 0.6]) alin(B, [-4.3, 1.15], [-4.3, h - 0.1], z - 0.02, z + 0.02, 0, 1, '#8a8c8c', -1); }
    for (const s of [-1, 1]) alin(B, [-4.3, 0.86], [-4.3, 1.02], s > 0 ? 0.7 : -1.15, s > 0 ? 1.15 : -0.7, 0, 1, STOP, -1, 0.02); kutu(B, -4.3, -4.2, -1.15, 1.15, 0.6, 0.76, '#3b3d3f', { G: B.A });
  } },
  otobus: { L: 12.1, W: 2.55, ciz(B, { renk = '#e4e4df', serit = '#33597f', serit2 = '#b8502c' }) {
    const ince = !B.mobil, w = 1.26, N = [[5.9, 0.38], [6.05, 1.1], [5.96, 2.2], [5.6, 3.22], [5.2, 3.42], [-5.8, 3.42], [-6.0, 3.05], [-6.02, 0.5], [-5.9, 0.38]]; govde(B, N, w, renk, { kenar: { 0: tonla(renk, 0.7), 8: SASI } });
    alin(B, N[1], N[2], -1.16, 1.16, 0.32, 1, CAM); alin(B, N[2], N[3], -1.16, 1.16, 0, 0.92, CAM); alin(B, N[3], N[4], -0.9, 0.9, 0.1, 0.8, tonla(renk, 0.9), 1, 0.02); alin(B, N[6], N[7], -0.95, 0.95, 0.08, 0.42, CAM, -1); alin(B, N[6], N[7], -0.9, 0.9, 0.62, 0.88, '#2b2e30', -1);
    yanDik(B, w, -5.75, 5.42, 1.62, 2.92, '#151a1e'); for (const s of [-1, 1]) { yan(B, s, w, [[-5.6, 0.62], [-2, 0.62], [-0.4, 1.56], [-5.6, 1.56]], serit, 0.008); yan(B, s, w, [[-1.7, 0.62], [-0.9, 0.62], [0.7, 1.56], [-0.1, 1.56]], serit2, 0.008); alin(B, N[0], N[1], s > 0 ? 0.7 : -1.18, s > 0 ? 1.18 : -0.7, 0.45, 0.95, FAR); alin(B, N[6], N[7], s > 0 ? 0.98 : -1.2, s > 0 ? 1.2 : -0.98, 0.45, 0.85, STOP, -1); kutu(B, 5.75, 6.1, s > 0 ? 1.3 : -1.5, s > 0 ? 1.5 : -1.3, 2.2, 2.75, '#1a1b1c'); }
    if (ince) { for (let x = -4.4; x < 5; x += 1.42) yanDik(B, w, x, x + 0.05, 1.62, 2.92, '#30363b', 0.018); for (const x of [-4.6, -3.2, -1.2, 0.3, 1.8]) yanDik(B, w, x, x + 0.02, 0.6, 1.55, tonla(renk, 0.62), 0.014); yan(B, 1, w, [[4.3, 0.5], [5.25, 0.5], [5.25, 2.95], [4.3, 2.95]], '#171c20', 0.02); yan(B, 1, w, [[4.76, 0.55], [4.79, 0.55], [4.79, 2.9], [4.76, 2.9]], '#8b9094', 0.03); yan(B, 1, w, [[-1.1, 0.5], [-0.2, 0.5], [-0.2, 2.95], [-1.1, 2.95]], '#171c20', 0.02); yanDik(B, w, -5.9, 5.6, 3.16, 3.2, tonla(renk, 0.75)); }
    kutu(B, -2.4, 0.6, -0.95, 0.95, 3.42, 3.62, tonla(renk, 0.9)); for (const x of [3.55, -2.75]) { camurluk(B, x, w, 0.66); dingil(B, x, w + 0.02, 0.5, x > 0 ? 0.3 : 0.56); }
  } },
  minibus: { L: 6.1, W: 2.05, ciz(B, { renk = '#e8e8e4', camli = true }) {
    const ince = !B.mobil, w = 1.0, N = [[2.3, 0.36], [2.36, 1.28], [1.62, 2.34], [1.2, 2.56], [-2.95, 2.56], [-3.05, 2.3], [-3.06, 0.42], [-2.95, 0.36]], H = [[3.02, 0.4], [3.06, 0.92], [2.3, 1.3], [2.3, 0.36]]; govde(B, N, w, renk, { kenar: { 7: SASI } }); govde(B, H, w - 0.02, renk, { kenar: { 0: '#2d3032', 3: SASI } });
    alin(B, N[1], N[2], -0.9, 0.9, 0.04, 0.95, CAM); alin(B, N[5], N[6], -0.8, 0.8, 0.06, 0.45, CAM, -1); for (const s of [-1, 1]) { yan(B, s, w, [[2.12, 1.36], [1.5, 2.2], [1.0, 2.2], [1.0, 1.36]], CAM); if (camli) yan(B, s, w, [[0.88, 1.36], [0.88, 2.2], [-2.8, 2.2], [-2.8, 1.36]], CAM); alin(B, H[0], H[1], s > 0 ? 0.55 : -0.93, s > 0 ? 0.93 : -0.55, 0.4, 0.95, FAR); alin(B, N[5], N[6], s > 0 ? 0.8 : -0.96, s > 0 ? 0.96 : -0.8, 0.45, 0.8, STOP, -1); kutu(B, 1.95, 2.1, s > 0 ? 1.02 : -1.2, s > 0 ? 1.2 : -1.02, 1.32, 1.62, '#1a1b1c'); }
    if (ince) { for (const x of camli ? [-0.35, -1.6] : []) yanDik(B, w, x, x + 0.05, 1.36, 2.2, tonla(renk, 0.9), 0.018); for (const x of [0.92, -0.4]) yanDik(B, w, x, x + 0.018, 0.55, 2.3, tonla(renk, 0.6), 0.016); yanDik(B, w, -2.9, 2.2, 0.78, 0.86, '#3a3d3f'); alin(B, H[1], H[2], -0.5, 0.5, 0.02, 0.14, '#26282a'); }
    for (const x of [2.02, -1.85]) { camurluk(B, x, w - 0.02, 0.44); dingil(B, x, w + 0.01, 0.35, 0.22); }
  } },
  kepce: { L: 7.2, W: 2.5, ciz(B, { renk = '#d9a21c', kova = 0.25 }) {
    const kr = tonla(renk, 0.8); govde(B, [[-3.0, 0.95], [-3.08, 1.7], [-2.7, 2.05], [-1.0, 2.1], [-0.95, 0.75]], 0.95, renk, { kenar: { 0: '#2b2d2f' } }); if (!B.mobil) yanDik(B, 0.95, -2.7, -1.5, 1.2, 1.75, '#24272a'); govde(B, [[-1.0, 1.5], [-1.05, 3.05], [0.2, 3.1], [0.42, 1.85], [0.3, 1.4]], 0.74, CAM); kutu(B, -1.15, 0.35, -0.82, 0.82, 3.05, 3.2, renk);
    for (const x of [-1.02, 0.22]) for (const s of [-1, 1]) kutu(B, x - 0.05, x + 0.05, s * 0.72 - 0.05, s * 0.72 + 0.05, 1.5, 3.1, kr); kutu(B, 0.2, 1.7, -0.42, 0.42, 0.7, 1.55, kr); for (const s of [-1, 1]) { B.boru([0.75, 1.62, s * 0.5], [2.45, 0.75 + kova, s * 0.55], 0.13, renk, { m: 6, G: B.K }); B.boru([0.7, 0.95, s * 0.35], [2.1, 1.0 + kova, s * 0.45], 0.07, '#a9adaf', { m: 6, G: B.K }); }
    govde(B, [[2.3, 0.1 + kova], [3.45, 0.06 + kova], [3.5, 0.2 + kova], [2.75, 1.05 + kova], [2.35, 1.0 + kova]], 1.26, tonla(renk, 0.7), { kenar: { 2: '#3a352c' } }); for (const x of [1.15, -2.0]) dingil(B, x, 1.2, 0.76, 0.55, renk);
  } },
  ekskavator: { L: 8.4, W: 2.9, ciz(B, { renk = '#d8921f' }) {
    for (const s of [-1, 1]) { boyuna(B, [[s * 0.85, 0.02], [s * 0.85, 0.82], [s * 1.42, 0.82], [s * 1.42, 0.02]], -2.6, 1.5, '#2b2a29', { G: B.A }); if (!B.mobil) for (const x of [-2.1, -1.3, -0.5, 0.3, 1.0]) disk(B, x, 0.42, s * 1.43, 0.26, '#55524c', s, 10); } kutu(B, -1.2, 0.4, -0.7, 0.7, 0.8, 1.05, '#3a3c3e');
    govde(B, [[-3.1, 1.05], [-3.15, 1.9], [-2.8, 2.15], [0.9, 2.15], [0.95, 1.05]], 1.3, renk, { kenar: { 0: '#2b2d2f' } }); { const o = -0.62, N = [[-0.6, 1.6], [-0.6, 2.95], [0.85, 2.95], [1.15, 1.9], [1.1, 1.3]]; for (const s of [-1, 1]) B.K.cok(N.map(([x, y]) => [x, y, o + s * 0.6]), CAM, [0, 0, s]); N.forEach((a, i) => { const b = N[(i + 1) % 5]; B.K.cok([[...a, o - 0.6], [...b, o - 0.6], [...b, o + 0.6], [...a, o + 0.6]], i === 1 ? renk : CAM, [(a[0] + b[0]) / 2 - 0.4, (a[1] + b[1]) / 2 - 2.1, 0]); }); }
    const K = [[0.9, 1.7], [2.7, 3.9], [4.3, 3.5], [4.9, 1.4]]; for (let i = 0; i < 3; i++) B.boru([...K[i], 0.35], [...K[i + 1], 0.35], [0.26, 0.22, 0.17][i], renk, { m: 5, r2: [0.24, 0.18, 0.13][i], G: B.K }); B.boru([1.2, 1.5, 0.35], [2.6, 3.4, 0.35], 0.08, '#a9adaf', { m: 6, G: B.K }); { const N = [[4.7, 1.5], [5.15, 1.35], [4.9, 0.5], [4.2, 0.35], [4.15, 0.75]]; for (const s of [-1, 1]) B.K.cok(N.map(([x, y]) => [x, y, 0.35 + s * 0.5]), '#4a4640', [0, 0, s]); N.forEach((a, i) => { const b = N[(i + 1) % 5]; B.K.cok([[...a, -0.15], [...b, -0.15], [...b, 0.85], [...a, 0.85]], '#4a4640', [(a[0] + b[0]) / 2 - 4.6, (a[1] + b[1]) / 2 - 0.9, 0]); }); }
  } },
  traktor: { L: 3.9, W: 1.9, ciz(B, { renk = '#2f6a9a' }) {
    govde(B, [[1.85, 0.72], [1.9, 1.25], [1.6, 1.5], [-0.1, 1.55], [-0.1, 0.7]], 0.36, renk, { kenar: { 0: '#26282a' } }); kutu(B, -1.5, -0.1, -0.42, 0.42, 0.55, 1.05, '#33373a'); govde(B, [[-1.35, 1.1], [-1.3, 2.35], [-0.35, 2.4], [-0.05, 1.5], [-0.05, 1.05]], 0.62, CAM); kutu(B, -1.45, -0.2, -0.72, 0.72, 2.38, 2.5, renk); for (const s of [-1, 1]) boyuna(B, [[s * 0.45, 1.32], [s * 0.45, 1.42], [s * 0.92, 1.42], [s * 0.92, 1.32]], -1.75, -0.45, renk);
    dingil(B, -1.12, 0.93, 0.74, 0.42, '#c9b23a'); dingil(B, 1.32, 0.82, 0.42, 0.26, '#c9b23a'); B.boru([0.9, 1.5, 0.12], [0.9, 2.15, 0.12], 0.04, '#26282a', { m: 5, G: B.K });
  } },
  konteyner: { L: 6.06, W: 2.44, ciz(B, { renk = '#3b6a94' }) { boyuna(B, [[-1.22, 0.05], [-1.22, 2.6], [1.22, 2.6], [1.22, 0.05]], -3.03, 3.03, renk); const k = tonla(renk, 0.78); if (!B.mobil) { for (let x = -2.8; x < 2.9; x += 0.28) yanDik(B, 1.22, x, x + 0.13, 0.2, 2.46, k, 0.006); for (const x of [-3.03, 2.93]) yanDik(B, 1.22, x, x + 0.1, 0.05, 2.6, k, 0.012); for (const z of [-0.75, -0.25, 0.25, 0.75]) alin(B, [3.03, 0.1], [3.03, 2.5], z - 0.02, z + 0.02, 0, 1, '#a9adaf'); alin(B, [3.03, 0.1], [3.03, 2.5], -0.015, 0.015, 0, 1, '#1d1e20'); } } },
};
export const ARAC_OLCU = Object.fromEntries(Object.entries(TUR).map(([k, v]) => [k, [v.L, v.W]]));

const KALIP = new Map(), TOZ = [0.29, 0.22, 0.14]; // yol tozu (doğrusal renk): araçların altı tozlu, yukarı doğru temizlenir
function kalip(tur, ek, mobil) {
  const ad = mobil + tur + JSON.stringify(ek); let k = KALIP.get(ad); if (k) return k; const B = kurucu(mobil, () => 0); B.K = mobil ? B.A : B.M; TUR[tur].ciz(B, ek); k = [B.A, B.M];
  for (const { p, c } of k) for (let i = 0; i < p.length; i += 3) { const t = 0.42 * Math.max(0, 1 - p[i + 1] / 2.4); for (let e = 0; e < 3; e++) c[i + e] += (TOZ[e] - c[i + e]) * t; } KALIP.set(ad, k); return k;
}
export const kalipBosalt = () => KALIP.clear(); // bölge kurulunca kalıplar bırakılır (telefonda 5 MB); öbür bölge gerekeni yeniden çizer
// kasa ve renk: ek. Döner: engel parçası
export function aracKoy(B, tur, x, z, aci, ek = {}) {
  const { L, W } = TUR[tur], a = (aci * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), bo = L * 0.32, en = W * 0.4, yer = (u, v) => B.Y(x + c * u - s * v, z + s * u + c * v), on = yer(bo, 0), ar = yer(-bo, 0), sa = yer(0, en), so = yer(0, -en);
  const y = (on + ar + sa + so) / 4 + 0.03, U = [c, (on - ar) / (2 * bo), s], V = [-s, (sa - so) / (2 * en), c]; for (const q of [U, V]) { const l = Math.hypot(...q); for (let i = 0; i < 3; i++) q[i] /= l; } const N = [V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]];
  kalip(tur, ek, B.mobil).forEach((K, i) => { if (!K.i.length) return; const G = i ? B.M : B.A, k0 = G.p.length / 3, p = K.p, n = K.n; for (let j = 0; j < p.length; j += 3) { const [q, r, t] = [p[j], p[j + 1], p[j + 2]], [d, e, f] = [n[j], n[j + 1], n[j + 2]]; G.p.push(x + U[0] * q + N[0] * r + V[0] * t, y + U[1] * q + N[1] * r + V[1] * t, z + U[2] * q + N[2] * r + V[2] * t); G.n.push(U[0] * d + N[0] * e + V[0] * f, U[1] * d + N[1] * e + V[1] * f, U[2] * d + N[2] * e + V[2] * f); } for (const v of K.c) G.c.push(v); for (const v of K.u) G.u.push(v); for (const v of K.i) G.i.push(v + k0); });
  const r = W / 2, u = L / 2 - r, e = [x - c * u, z - s * u, x + c * u, z + s * u, r]; B.engel.push(e); return e;
}
// aracın yerdeki dört köşesi (deneme ve boş alan için)
export const aracKose = (tur, x, z, aci) => { const [L, W] = ARAC_OLCU[tur], a = (aci * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (c * u * L) / 2 - (s * v * W) / 2, z + (s * u * L) / 2 + (c * v * W) / 2]); };
