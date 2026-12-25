// ROTA AĞRI TURİZM · 13 m, 2+1 şehirler arası otobüsün DIŞI. +Z ön, +X sürücü yanı, lastik altı y = 0. Ölçüler otobus-olcu.js'te;
// iç mekânı otobus-ic.js kurar (otobusIcKur). Dış 4 çizimdir: boya (kaplama dokulu), ayrıntı + lambalar, camlar, tekerler.
// Kapı kanatları ve bagaj kapakları bu ağların içinde durur; açılınca yalnız kendi köşeleri işlemcide taşınır.
import * as THREE from './lib/three.module.js';
import { egri, yumusak, Yigin, M, K, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla } from './arac-ortak.js';
import { lambaMalzemesiKur } from './arac-ic.js';
import { aynaTabani } from './arac-ayna.js';
import { OLCU, yanYuz, onYuz, soforCamAlt } from './otobus-olcu.js';
import { otobusIcKur } from './otobus-ic.js';

const KREM = '#f3ead9', LACIVERT = '#0a2f4a', AMBER = '#e9a03b', SIYAH = '#0b0d10', FIRIT = '#050608', FITIL = '#0a0b0c', KOYU = '#15181b', GRI = '#3b4045', METAL = '#c3c9ce', ALTLIK = '#101214';
const [ZO, ZA] = OLCU.AKS, R = OLCU.R, PI = Math.PI, ikiYan = [1, -1];
const DW = 2048, DH = 1024;                                             // kaplama dokusunun ölçü birimi (telefonda yarı çözünürlük)
const YB = 0.285, YU = 2.02, ustPx = (y) => ((YU - y) / (YU - YB)) * 540, zPx = (z) => 8 + (6.5 - z) * 156.3;
const YAZI = { z0: -1.23, z1: 4.80, y0: 1.29, y1: 1.93 };               // yandaki firma adı (kendi doku alanı var, iki yanda da düz okunur)
const ARKA_YAZI = { x: 0.88, y0: 1.56, y1: 1.79 };

// ───────────────────────────── kaplama dokusu ─────────────────────────────
// Üst şerit yan yüz (iki yan ortak: dağ, dalga), altında firma adı, arka yazı, LED tabela, plaka ve düz renk alanları.
const ALAN = { yazi: [0, 548, 2048, 748], arka: [0, 760, 1000, 888], led: [1012, 756, 2040, 900], plaka: [0, 908, 460, 1008], duz: [500, 920, 560, 1000], lacivert: [600, 920, 660, 1000] };
function kaplama(renk, plaka, hat, mobil) {
  if (typeof document === 'undefined') return {};
  const c = document.createElement('canvas'), o = mobil ? 0.5 : 1; c.width = DW * o; c.height = DH * o;
  const g = c.getContext('2d'); if (!g) return {};
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = mobil ? 4 : 8;
  const FONT = '"Barlow Semi Condensed","Barlow C",Barlow,"Arial Narrow",Arial,sans-serif';
  const yol = (nk, renk2) => { g.fillStyle = renk2; g.beginPath(); nk.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  // dalga: önde etekten başlar, arkada bel çizgisine çıkar (z → y, metre)
  const dalga = egri([[-6.6, 1.40], [-5.6, 1.30], [-4.2, 1.14], [-2.6, 0.99], [-0.9, 0.86], [1.2, 0.74], [3.2, 0.58], [4.8, 0.40], [6.0, 0.20]]);
  const seritYaz = (kay, kal, renk2) => { const N = 60, ust = [], alt = []; for (let i = 0; i <= N; i++) { const z = -6.6 + 13.1 * i / N, y = dalga(z) + kay * (0.35 + 0.65 * (1 - i / N)); ust.push([zPx(z), ustPx(y + kal * (1 - 0.75 * i / N))]); alt.push([zPx(z), ustPx(y)]); } yol([...ust, ...alt.reverse()], renk2); };
  // çizim gibi yalın dağ: yayvan koni, doruktan inen sırtlar, dişli kar örtüsü. zc merkez, en yarı en, doruk/etek kotu (metre); gun: ışığın geldiği yan
  function dag(zc, en, doruk, etek, kar, [kaya, golge, karA, karK], tohum) {
    const r = (i) => { const v = Math.sin(i * 12.9898 + tohum * 78.233) * 43758.5453; return v - Math.floor(v); }, H = doruk - etek, yam = (a) => Math.pow(1 - Math.min(1, a), 1.5) * (1 - 0.06 * Math.exp(-a * 18)), P = (q, h) => [zPx(zc) + q * en * 156.3, ustPx(etek + H * h)];
    const N = 26, sil = (s, h0) => { const L = []; for (let i = 0; i <= N; i++) { const a = i / N, h = yam(a) + (i && i < N ? (r(i + s * 40) - 0.5) * 0.022 : 0); if (h < h0 && i > 1) break; L.push(P(s * a, h)); } return L; };
    const sol = sil(-1, 0), sag = sil(1, 0), alt = [P(1, -0.6), P(-1, -0.6)], tepe = P(0, yam(0));
    yol([...[...sol].reverse(), ...sag.slice(1), ...alt], kaya);
    // sırt: doruktan eteğe kırıklı iner; gölgeli yüz sağında kalır
    const sirt = (q1, n, s) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = Math.abs(q1) * t; return P(q1 * t + (i && i < n ? (r(s + i) - 0.5) * 0.07 : 0), Math.min(yam(a) - 0.02 * t, 1 - t * 1.05)); });
    yol([...sirt(0.16, 7, 100), P(0.2, -0.6), P(1, -0.6), ...[...sag].reverse()], golge);
    g.globalAlpha = 0.30; for (const [q, w, s] of [[-0.62, 0.10, 130], [-0.36, 0.09, 150], [-0.13, 0.07, 170], [0.44, 0.10, 190], [0.74, 0.08, 210]]) { const L = sirt(q, 6, s); yol([...L.slice(1), P(q + w, -0.05)], q < 0 ? golge : '#1d3d57'); } g.globalAlpha = 1;
    // kar: silueti izler, alt kenarı sırt sırt sarkar
    const disli = (s, renk2) => { const K = sil(s, 1 - kar * 1.12), u = K.at(-1), n = 5, L = []; for (let i = 1; i <= n * 2; i++) { const t = 1 - i / (n * 2), q = (u[0] - tepe[0]) * t, taban = ara2(1 - kar * 0.62, 1 - kar * 1.12, t), d = i % 2 ? kar * (0.06 + 0.26 * r(i + s * 7 + 300)) : -kar * 0.05 * r(i + 320); L.push([tepe[0] + q, ustPx(etek + H * Math.min(yam(Math.abs(q) / (en * 156.3)) - 0.01, taban - d))]); } yol([...K, ...L], renk2); };
    if (kar > 0.05) { disli(-1, karA); disli(1, karK); }
  }
  const ara2 = (a, b, t) => a + (b - a) * t;
  function ciz() {
    g.setTransform(o, 0, 0, o, 0, 0); g.globalAlpha = 1;
    g.fillStyle = renk; g.fillRect(0, 0, DW, DH);
    dag(-4.75, 1.75, 1.42, 0.85, 0.02, ['#b3c4cd', '#9db2bf', '#dfe8ec', '#c4d3dc'], 5);     // uzak sırt
    dag(-5.35, 0.95, 1.80, 0.90, 0.30, ['#5d86a2', '#3c637f', '#fbfdff', '#bfd2de'], 2);     // Küçük Ağrı
    dag(-3.42, 2.05, 1.985, 0.72, 0.42, ['#547f9c', '#335878', '#ffffff', '#bcd0dd'], 9);     // Ağrı Dağı
    seritYaz(-0.02, 0.055, AMBER); { const N = 60, p = []; for (let i = 0; i <= N; i++) { const z = -6.6 + 13.1 * i / N; p.push([zPx(z), ustPx(dalga(z) - 0.02)]); } yol([...p, [zPx(6.5), 546], [zPx(-6.6), 546]], LACIVERT); }
    seritYaz(-0.135, 0.018, '#5f8dab'); seritYaz(-0.20, 0.010, '#2f5f80');
    { const [x0, y0, x1, y1] = ALAN.yazi; g.fillStyle = renk; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = '6px';
      g.font = `700 172px ${FONT}`; g.letterSpacing = '14px'; g.fillStyle = LACIVERT; g.fillText('ROTA AĞRI', 40, y1 - 40); const w = 40 + g.measureText('ROTA AĞRI').width + 46; g.fillStyle = '#c9781a'; g.fillText('TURİZM', w, y1 - 40, 2000 - w);
      g.letterSpacing = '0px'; }
    { const [x0, y0, x1, y1] = ALAN.arka; g.fillStyle = renk; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.textAlign = 'center'; g.letterSpacing = '10px'; g.font = `700 104px ${FONT}`; g.fillStyle = LACIVERT; g.fillText('ROTA AĞRI TURİZM', (x0 + x1) / 2, y1 - 26, 960); g.letterSpacing = '0px'; }
    { const [x0, y0, x1, y1] = ALAN.led, h = y1 - y0; g.fillStyle = '#07090b'; g.fillRect(x0, y0, x1 - x0, h); g.textAlign = 'center'; g.font = '700 104px Consolas,monospace'; g.fillStyle = '#ffae2e'; g.fillText(hat, (x0 + x1) / 2, y0 + 108, x1 - x0 - 50);
      g.fillStyle = 'rgba(6,8,10,0.55)'; for (let x = x0; x < x1; x += 6) g.fillRect(x, y0, 2, h); for (let y = y0; y < y1; y += 6) g.fillRect(x0, y, x1 - x0, 2); }
    { const [x0, y0, x1, y1] = ALAN.plaka, h = y1 - y0; g.fillStyle = '#f6f5ef'; g.fillRect(x0, y0, x1 - x0, h); g.fillStyle = '#1b479e'; g.fillRect(x0, y0, 46, h); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `700 26px ${FONT}`; g.fillText('TR', x0 + 23, y1 - 16, 38);
      g.fillStyle = '#121316'; g.font = `700 78px ${FONT}`; g.letterSpacing = '3px'; g.fillText(plaka, x0 + 252, y1 - 22, 390); g.letterSpacing = '0px'; g.strokeStyle = '#17181a'; g.lineWidth = 5; g.strokeRect(x0 + 3, y0 + 3, x1 - x0 - 6, h - 6); }
    for (const [a, r2] of [[ALAN.duz, renk], [ALAN.lacivert, LACIVERT]]) { g.fillStyle = r2; g.fillRect(a[0] - 12, a[1] - 12, a[2] - a[0] + 24, a[3] - a[1] + 24); }
    map.needsUpdate = true;
  }
  ciz(); document.fonts?.ready?.then?.(() => ciz());                    // oyunun yazı tipi sonradan yüklenirse yeniden yazılır
  return { map, boya(v) { renk = v; ciz(); }, plaka(v) { plaka = v; ciz(); }, hat(v) { hat = v; ciz(); } };
}
const duzUv = () => [(ALAN.duz[0] + ALAN.duz[2]) / 2, (ALAN.duz[1] + ALAN.duz[3]) / 2], alanUv = ([x0, y0, x1, y1], u, v) => [x0 + 2 + (x1 - x0 - 4) * u, y0 + 2 + (y1 - y0 - 4) * v]; // u, v: 0..1 (v aşağı)

// ───────────────────────────── yüzey örgüsü ─────────────────────────────
const ara = (a, b, t) => a + (b - a) * t, sinir = (v, a, b) => Math.max(a, Math.min(b, v)), birim = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
const aralik = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), kay = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d], fark = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const orta3 = (q) => [0, 1.9, sinir(q[2], -5.2, 5.2)];

// Boya ağı: Yigin + doku eşlemesi
class Boya { constructor() { this.y = new Yigin(); this.uv = []; this.y.ayar('#ffffff', [0, 0]); } get adet() { return this.y.P.length / 3; } ayar(r) { this.y.ayar(r, [0, 0]); return this; }
  uc(a, b, c, uvf) { this.y.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); for (const q of [a, b, c]) { const t = (uvf ?? duzUv)(q); this.uv.push(t[0] / DW, 1 - t[1] / DH); } }
  geometri() { const g = this.y.geometri(); for (const a of ['kanal', 'pbr']) g.deleteAttribute(a); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return g; } }
// Cam ağı: köşe başına renk + saydamlık
class Cam { constructor() { this.P = []; this.N = []; this.C = []; this.ayar('#0b1013', 0.7); } get adet() { return this.P.length / 3; } ayar(r, a) { const c = new THREE.Color(r); this.c = [c.r, c.g, c.b, a]; return this; }
  uc(a, b, c) { for (const q of [a, b, c]) { this.P.push(...q.p); this.N.push(...q.n); this.C.push(...this.c); } }
  geometri() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 4)); g.computeBoundingSphere(); return g; } }
// üçgeni normallerine göre doğru sarımla yaz
function uc3(h, a, b, c, uvf) {
  const n = capraz(fark(b.p, a.p), fark(c.p, a.p)); if (Math.hypot(...n) < 1e-9) return;
  if (nk(n, a.n) + nk(n, b.n) + nk(n, c.n) < 0) [b, c] = [c, b];
  if (h instanceof Yigin) h.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); else h.uc(a, b, c, uvf);
}
// Yüzey: { f(u, v) → nokta, e: [eu, ev] sayısal türev adımı, s: [u0, u1, v0, v1] türevin geçerli aralığı, m: u biriminin metresi, bak: dışarı yönün başlangıcı }
function nokta(F, u, v, ofs = 0) {
  const [eu, ev] = F.e ?? [0.01, 0.004], s = F.s ?? [-1e9, 1e9, -1e9, 1e9], a = sinir(u, s[0] + eu, s[1] - eu), b = sinir(v, s[2] + ev, s[3] - ev), p = F.f(u, v);
  let n = birim(capraz(fark(F.f(a + eu, b), F.f(a - eu, b)), fark(F.f(a, b + ev), F.f(a, b - ev)))); if (nk(n, fark(p, (F.bak ?? orta3)(p))) < 0) n = [-n[0], -n[1], -n[2]];
  return { p: ofs ? kay(p, n, ofs) : p, n, u, v };
}
const koseAra = (a, b, t) => ({ p: [ara(a.p[0], b.p[0], t), ara(a.p[1], b.p[1], t), ara(a.p[2], b.p[2], t)], n: birim([ara(a.n[0], b.n[0], t), ara(a.n[1], b.n[1], t), ara(a.n[2], b.n[2], t)]), u: ara(a.u, b.u, t), v: ara(a.v, b.v, t) });
// çokgenlerden dışbükey deliği çıkar (parametre düzleminde); kalan parçalar dışbükeydir
function cikar(polar, delik) {
  let al = 0; delik.forEach((p, i) => { const q = delik[(i + 1) % delik.length]; al += p[0] * q[1] - q[0] * p[1]; }); const D = al < 0 ? [...delik].reverse() : delik, son = [];
  for (let P of polar) for (let i = 0; i < D.length && P; i++) {
    const [ax, ay] = D[i], [bx, by] = D[(i + 1) % D.length], d = P.map((q) => (bx - ax) * (q.v - ay) - (by - ay) * (q.u - ax)); // > 0: içeride
    if (d.every((x) => x <= 1e-9)) { son.push(P); P = null; break; }
    if (d.every((x) => x >= -1e-9)) continue;
    const ic = [], dis = []; P.forEach((q, k) => { const l = (k + 1) % P.length, r = P[l]; if (d[k] >= 0) ic.push(q); if (d[k] <= 0) dis.push(q); if ((d[k] > 0 && d[l] < 0) || (d[k] < 0 && d[l] > 0)) { const m = koseAra(q, r, d[k] / (d[k] - d[l])); ic.push(m); dis.push(m); } });
    if (dis.length > 2) son.push(dis); P = ic.length > 2 ? ic : null;
  }
  return son;
}
// Izgara yama. pah: içe kıvrılan kenarlar ('a' u0, 'b' u1, 'c' v0, 'd' v1): sac panelin gerçek kenarı gibi ışık alır
function yama(h, F, us, vs, { delik = [], uv = null, pah = '', ters = false, ofs = 0, pe = 0.007, pd = 0.005 } = {}) {
  const U = [...us], V = [...vs], eu = pe / (F.m ?? 1), yu = Math.sign(U.at(-1) - U[0]) || 1, yv = Math.sign(V.at(-1) - V[0]) || 1, ev = pe / (F.mv ?? 1);
  if (pah.includes('a')) U.splice(1, 0, U[0] + eu * yu); if (pah.includes('b')) U.splice(-1, 0, U.at(-1) - eu * yu); if (pah.includes('c')) V.splice(1, 0, V[0] + ev * yv); if (pah.includes('d')) V.splice(-1, 0, V.at(-1) - ev * yv);
  const ni = U.length, nj = V.length, G = []; for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) G.push(nokta(F, U[i], V[j], ofs));
  if (pah) { const A = G.map((q) => q.p); for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const q = G[j * ni + i], y = [0, 0, 0]; let var_ = false; const ek = (di, dj) => { const k = birim(fark(A[j * ni + i], A[(j + dj) * ni + i + di])); y[0] += k[0]; y[1] += k[1]; y[2] += k[2]; var_ = true; };
    if (i === 0 && pah.includes('a')) ek(1, 0); if (i === ni - 1 && pah.includes('b')) ek(-1, 0); if (j === 0 && pah.includes('c')) ek(0, 1); if (j === nj - 1 && pah.includes('d')) ek(0, -1); if (var_) { q.p = kay(q.p, q.n, -pd); q.n = birim(kay(q.n, y, 0.95)); } } }
  if (ters) for (const q of G) q.n = [-q.n[0], -q.n[1], -q.n[2]];
  const kutular = delik.map((d) => [Math.min(...d.map((p) => p[0])), Math.max(...d.map((p) => p[0])), Math.min(...d.map((p) => p[1])), Math.max(...d.map((p) => p[1]))]);
  for (let j = 0; j < nj - 1; j++) for (let i = 0; i < ni - 1; i++) {
    const A = G[j * ni + i], B = G[j * ni + i + 1], C = G[(j + 1) * ni + i + 1], D = G[(j + 1) * ni + i], uvf = uv?.((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2) ?? null, u0 = Math.min(U[i], U[i + 1]), u1 = Math.max(U[i], U[i + 1]), v0 = Math.min(V[j], V[j + 1]), v1 = Math.max(V[j], V[j + 1]);
    const L = delik.filter((_, k) => kutular[k][0] < u1 - 1e-9 && kutular[k][1] > u0 + 1e-9 && kutular[k][2] < v1 - 1e-9 && kutular[k][3] > v0 + 1e-9);
    if (!L.length) { uc3(h, A, B, C, uvf); uc3(h, A, C, D, uvf); continue; }
    let P = [[A, B, C], [A, C, D]]; for (const d of L) P = cikar(P, d); for (const q of P) for (let k = 1; k + 1 < q.length; k++) uc3(h, q[0], q[k], q[k + 1], uvf);
  }
}
const dik = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];              // dikdörtgen delik
// düz dörtgen: yüzü verilen yöne bakar
function dortgen(h, a, b, c, d, yon, uvs = null) { const n = birim(yon), q = [a, b, c, d].map((p, i) => ({ p, n, i })), f = uvs ? (k) => uvs[k.i] : null; uc3(h, q[0], q[1], q[2], f); uc3(h, q[0], q[2], q[3], f); }
// deliğin duvarı: kenar noktalarından içeri iner (kapalı halka); yüzü deliğin ortasına bakar
function duvar(y, L, der, kapali = true, kis = 0) {
  const o = [0, 1, 2].map((k) => L.reduce((s, q) => s + q.p[k], 0) / L.length), n = L.length;
  for (let i = 0; i < (kapali ? n : n - 1); i++) { const a = L[i], b = L[(i + 1) % n], ic = (q) => { const p = kay(q.p, q.n, -der); return kis ? kay(p, fark(o, q.p), kis) : p; }, m = [0, 1, 2].map((k) => (a.p[k] + b.p[k]) / 2); let v = fark(o, m); v = kay(v, a.n, -nk(v, a.n)); if (Math.hypot(...v) < 1e-6) continue; dortgen(y, a.p, b.p, ic(b), ic(a), v); }
}
const hat3 = (L) => [L.map((q) => q.p), L.map((q) => q.n)];
const seritYuz = (y, L, gen, ofs, kal = 0) => { const [p, n] = hat3(L); y.serit(p, n, gen, ofs, kal); };
function boruYol(y, nkt, r, adim, seg, kapali = false) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nkt.map((p) => new THREE.Vector3(...p)), kapali), adim, 1, seg, kapali), P = g.attributes.position, N = g.attributes.normal; // yarıçap yol boyunca değişebilir
  for (let i = 0; i < P.count; i++) { const t = Math.floor(i / (seg + 1)) / adim, k = (typeof r === 'function' ? r(t) : r) - 1; P.setXYZ(i, P.getX(i) + N.getX(i) * k, P.getY(i) + N.getY(i) * k, P.getZ(i) + N.getZ(i) * k); } y.geo(g); }
// Torna: eksen verilen noktadan verilen yöne; prof [yarıçap, eksen boyu]. Dışbükey yüz eksen yönüne bakar
function torna(y, prof, seg, c = null, yon = null) {
  const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-5), h)), seg), m = c ? new THREE.Matrix4().compose(new THREE.Vector3(...c), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...birim(yon))), new THREE.Vector3(1, 1, 1)) : null;
  y.geo(g, m);
}

// ───────────────────────────── teker ─────────────────────────────
// Dövme alüminyum jant tek parça: A yüzü (+X) bombeli (önde dışa bakar), B yüzü (−X) derin çanak (arkada, çift tekerin dış tarafında).
const YE = 0.147, RJ = 0.286;                                            // lastiğin yarı eni, jant yarıçapı (22,5")
function tekerYigini(az) {
  const y = new Yigin(), seg = az ? 18 : 32, X = [1, 0, 0], don = (L, r, m) => { y.ayar(r, m); torna(y, L, seg, [0, 0, 0], X); };
  const yan = az ? [[RJ + 0.004, 0.112], [0.345, 0.146], [0.45, 0.142], [0.497, 0.122]] : [[RJ + 0.004, 0.112], [0.312, 0.137], [0.365, YE], [0.440, 0.143], [0.485, 0.130]];
  const sirt = az ? [[R, 0.10]] : [[0.508, 0.110], [R, 0.095], [R, 0.050], [0.499, 0.048], [0.499, 0.036], [R, 0.034]];
  const dis = [...yan, ...sirt]; don([...dis.map(([r, h]) => [r, -h]), ...dis.reverse()], '#1a1b1d', M.LASTIK);
  if (!az) for (const s of [1, -1]) { // yanakta kabartma: iki halka ve yazı gibi dizilmiş bloklar
    for (const [r, h] of [[0.352, 0.1455]]) { const k = [[r + 0.004, s * (h - 0.001)], [r, s * (h + 0.0030)], [r - 0.004, s * (h - 0.001)]]; don(s > 0 ? k : k.reverse(), '#131416', M.LASTIK); }
    y.ayar('#26272a', [0.86, 0]); for (const f0 of [0.3, PI + 0.3]) [1, 0.7, 1, 1, 0.5, 0, 1, 0.8, 1, 0.6, 1].forEach((g, i) => { if (!g) return; const a = f0 + i * 0.082, b = a + 0.052, p = (r, f) => [s * (YE + 0.0016), Math.cos(f) * r, Math.sin(f) * r]; dortgen(y, p(0.405 - 0.018 * g, a), p(0.405 - 0.018 * g, b), p(0.405 + 0.018 * g, b), p(0.405 + 0.018 * g, a), [s, 0, 0]); });
  }
  const PAR = [0.17, 0.95], SAT = [0.30, 0.88];
  // A yüzü: dudak, delikli bombeli tabla, bijon halkası, göbek kapağı
  don([[RJ + 0.001, 0.104], [0.302, 0.121], [0.3045, 0.128], [0.300, 0.132], [0.289, 0.128], [0.281, 0.117], [0.274, 0.098], [0.262, 0.088]], '#dfe2e4', PAR);
  const tab = egri([[0.10, 0.133], [0.178, 0.132], [0.196, 0.124], [0.222, 0.108], [0.246, 0.094], [0.264, 0.087]]), T1 = { f: (f, r) => [tab(r), r * Math.cos(f), r * Math.sin(f)], e: [0.01, 0.002], s: [-9, 9, 0.10, 0.264], bak: () => [-1, 0, 0] };
  const nd = 10, dn = az ? 6 : 10, delikler = [], RD = 0.2235, rd = 0.028; for (let i = -1; i <= nd; i++) { const a = (i + 0.5) / nd * 2 * PI; delikler.push(Array.from({ length: dn }, (_, j) => { const q = j / dn * 2 * PI; return [a + rd / RD * Math.cos(q), RD + rd * Math.sin(q)]; })); }
  y.ayar('#d3d7da', SAT); yama(y, T1, aralik(0, 2 * PI, az ? 18 : 30), az ? [0.264, 0.190, 0.135] : [0.264, 0.1945, 0.178, 0.135], { delik: az ? [] : delikler });
  if (az) { y.ayar('#0a0b0c', M.DOKULU); for (let i = 0; i < nd; i++) { const b = (i + 0.5) / nd * 2 * PI, p = (q) => { const r = RD + rd * Math.sin(q), a = b + rd / RD * Math.cos(q); return { p: [tab(r) + 0.0025, r * Math.cos(a), r * Math.sin(a)], n: [1, 0, 0] }; }; for (let j = 1; j < 5; j++) uc3(y, p(0), p(j / 6 * 2 * PI), p((j + 1) / 6 * 2 * PI)); } }
  if (!az) { y.ayar('#8f959a', SAT); for (const D of delikler.slice(1, nd + 1)) duvar(y, D.map(([f, r]) => nokta(T1, f, r)), 0.026); }
  y.ayar('#08090a', M.DOKULU); torna(y, [[0.268, 0.066], [0.10, 0.066]], az ? 12 : 24, [0, 0, 0], X);
  y.ayar('#c8cdd1', SAT); torna(y, [[0.141, 0.130], [0.141, 0.158], [0.134, 0.166], [0.110, 0.172], [0.101, 0.186], [0, 0.188]], az ? 10 : 22, [0, 0, 0], X);
  if (!az) { y.ayar('#2b3138', [0.1, 0.4]); torna(y, [[0.052, 0.187], [0.050, 0.194], [0, 0.196]], 18, [0, 0, 0], X); }
  // B yüzü: jantın iç kasnağı, çanağın dibi, tahrik göbeği
  don([[0.090, -0.012], [0.138, -0.008], [0.143, 0.112], [0.180, 0.108], [0.222, 0.092], [0.250, 0.060], [0.256, -0.050], [0.281, -0.117], [0.291, -0.130], [0.3035, -0.129], [0.302, -0.121], [RJ + 0.001, -0.104]].slice(1), '#cfd3d6', SAT);
  y.ayar('#aeb4b8', SAT); torna(y, [[0.139, 0.012], [0.134, 0.022], [0.092, 0.026], [0.086, 0.044], [0, 0.046]], az ? 10 : 22, [0, 0, 0], [-1, 0, 0]);
  for (let i = 0; i < nd; i++) { const a = i / nd * 2 * PI, c = Math.cos(a) * 0.1675, s = Math.sin(a) * 0.1675;
    for (const [x, u] of [[0.131, 1], [0.109, -1]]) { y.ayar('#b7bcc0', [0.24, 0.92]); if (az) { torna(y, [[0.017, 0], [0, 0.030]], 4, [x, c, s], [u, 0, 0]); continue; } torna(y, u > 0 ? [[0.019, 0], [0.0155, 0.006], [0.0155, 0.028], [0, 0.040]] : [[0.017, 0], [0.0155, 0.026], [0, 0.034]], 6, [x, c, s], [u, 0, 0]); }
    { const b = (i + 0.5) / nd * 2 * PI, p = (q) => [0, 0, 0].map((_, k) => (k === 0 ? 0.0895 : k === 1 ? Math.cos(b) * RD + Math.cos(q) * rd : Math.sin(b) * RD + Math.sin(q) * rd)), n = az ? 6 : 10; y.ayar('#0a0b0c', M.DOKULU); for (let j = 1; j < n - 1; j++) uc3(y, { p: p(0), n: [-1, 0, 0] }, { p: p(j / n * 2 * PI), n: [-1, 0, 0] }, { p: p((j + 1) / n * 2 * PI), n: [-1, 0, 0] }); } }
  return y;
}

// ───────────────────────────── gövdenin yüzeyleri ─────────────────────────────
const YT = 3.40, X0 = yanYuz(YT), TX = 0.240, TY = 0.225, FE = 85.4 * PI / 180, CX = X0 - TX, XT = CX + TX * Math.cos(FE), YTE = YT + TY * Math.sin(FE), SIRT = 0.0386;
const tavanKes = (a) => { const s = Math.sign(a) || 1, q = 1 - Math.abs(a); if (q < 0.5) { const f = q / 0.5 * FE; return [s * (CX + TX * Math.cos(f)), YT + TY * Math.sin(f)]; } const x = XT * (1 - (q - 0.5) / 0.5); return [s * x, YTE + SIRT * (1 - (x / XT) ** 2)]; }; // a: −1 sağ kenar … 0 orta … 1 sol kenar
const zOnT = (a) => OLCU.KOSE_Z - 0.34 * Math.pow(Math.cos(Math.abs(a) * PI / 2), 1.4), AK = -6.30, zArT = (a) => AK + 0.12 * Math.pow(Math.cos(Math.abs(a) * PI / 2), 1.4);
const arkaKot = egri([[0.29, -6.385], [0.33, -6.455], [0.42, -6.496], [0.72, -6.496], [0.80, -6.482], [1.20, -6.480], [1.94, -6.472], [2.60, -6.466], [3.20, -6.452], [3.40, -6.432]]);
const arkaYuz = (x, y) => { const X = yanYuz(y), t = Math.min(1, Math.abs(x) / X), b = arkaKot(y); return [Math.sign(x) * t * X, y, b - (b - AK) * (0.14 * t * t + 0.86 * (1 - Math.sqrt(1 - t ** 9)))]; };
const YAN = (s) => ({ f: (z, y) => [s * yanYuz(y), y, z], e: [0.01, 0.003], bak: (p) => [0, p[1], p[2]] });
const HP = PI / 2, ON = { f: (t, y) => onYuz(yanYuz(y) * Math.sin(t), y), e: [0.006, 0.004], s: [-HP, HP, 0.28, 3.44], m: 1.27 }, ARKA = { f: (t, y) => arkaYuz(yanYuz(y) * Math.sin(t), y), e: [0.006, 0.004], s: [-HP, HP, 0.28, 3.44], m: 1.27 };
const TAVAN = { f: (a, w) => { const [x, y] = tavanKes(a); return [x, y, ara(zArT(a), zOnT(a), w)]; }, e: [0.004, 0.01], s: [-1, 1, 0, 1] };
const tac = (yz, zt) => ({ f: (t, b) => { const f = b * HP, a = Math.abs(t) / HP * (Math.sign(t) || 1), al = yz(X0 * Math.sin(t), YT), us = tavanKes(a), g = Math.sin(f) ** 2; return [ara(al[0], us[0], g), YT + (us[1] - YT) * Math.sin(f), zt(a) + (al[2] - zt(a)) * Math.cos(f)]; }, e: [0.01, 0.01], s: [-HP + 0.03, HP - 0.03, 0, 1], m: 1.25, mv: 0.4 });
const ONTAC = tac(onYuz, zOnT), ARKATAC = tac(arkaYuz, zArT);
const tOf = (x, y) => Math.asin(sinir(x / yanYuz(y), -1, 1));            // x → köşe parametresi
// eğri şerit yüzeyi: u ∈ [u0, u1], k 0…1 → iki eğrinin arası (yüzey F üstünde)
const seritF = (F, uFn, A, B, e = 0.004) => ({ f: (x, k) => { const y = ara(A(x), B(x), k); return F.f(uFn(x, y), y); }, e: [e, 0.04], bak: F.bak });
const yanSerit = (s, A, B) => ({ f: (z, k) => { const y = ara(A(z), B(z), k); return [s * yanYuz(y), y, z]; }, e: [0.01, 0.02], bak: (p) => [0, p[1], p[2]] });
const halkaYolu = (F, uFn, A, B, xs) => { const L = []; for (const x of xs) { const y = A(x); L.push(nokta(F, uFn(x, y), y)); } for (const x of [...xs].reverse()) { const y = B(x); L.push(nokta(F, uFn(x, y), y)); } return L; };
const seritDelik = (uFn, A, B, xs) => xs.slice(1).map((x1, i) => { const x0 = xs[i]; return [[uFn(x0, A(x0)), A(x0)], [uFn(x1, A(x1)), A(x1)], [uFn(x1, B(x1)), B(x1)], [uFn(x0, B(x0)), B(x0)]]; });

// far, sis, ızgara ve arka lamba sınırları (x → y)
const FAR_A = egri([[0.44, 0.882], [0.60, 0.868], [0.88, 0.878], [1.08, 0.914], [1.20, 0.962], [1.262, 1.010]]), FAR_U = egri([[0.44, 0.902], [0.60, 0.948], [0.88, 1.016], [1.08, 1.062], [1.20, 1.094], [1.262, 1.104]]), FX = [0.44, 1.262];
const SIS_A = egri([[0.80, 0.372], [1.0, 0.374], [1.17, 0.395]]), SIS_U = egri([[0.80, 0.505], [0.95, 0.560], [1.17, 0.600]]), SX = [0.80, 1.17];
const IZG_A = () => 0.345, IZG_U = egri([[0, 0.566], [0.45, 0.562], [0.70, 0.505]]), IX = 0.70;
const STOP_X = egri([[0.93, 1.085], [1.02, 1.012], [1.20, 0.985], [1.52, 1.0], [1.70, 1.055], [1.77, 1.105]]), SY = [0.93, 1.77], STOP_T = 1.44;
const kemerDelik = (z, n) => [[z + 0.605, 0.2], ...Array.from({ length: n + 1 }, (_, i) => [z + 0.605 * Math.cos(i / n * PI), 0.53 + 0.605 * Math.sin(i / n * PI)]), [z - 0.605, 0.2]];
// kaplama eşlemesi: yan yüz (yazı alanı ayrı) ve arka yüz
const yanUv = (zc, yc) => (zc > YAZI.z0 && zc < YAZI.z1 && yc > YAZI.y0 && yc < YAZI.y1
  ? (q) => { const t = (YAZI.z1 - q.p[2]) / (YAZI.z1 - YAZI.z0); return alanUv(ALAN.yazi, q.p[0] > 0 ? t : 1 - t, (YAZI.y1 - q.p[1]) / (YAZI.y1 - YAZI.y0)); }
  : (q) => [zPx(q.p[2]), sinir(ustPx(q.p[1]), 1, 538)]);
const arkaUv = (tc, yc) => (yc > ARKA_YAZI.y0 && yc < ARKA_YAZI.y1 && Math.abs(tc) < tOf(ARKA_YAZI.x, 1.63) ? (q) => alanUv(ALAN.arka, 0.5 - q.p[0] / (2 * ARKA_YAZI.x), (ARKA_YAZI.y1 - q.p[1]) / (ARKA_YAZI.y1 - ARKA_YAZI.y0)) : (q) => [zPx(-6.45), sinir(ustPx(q.p[1]), 1, 538)]);
const arasi = (V, a, b) => [a, ...V.filter((y) => y > a + 0.009 && y < b - 0.009), b];
// yuvarlak kenarlı çıkıntı (klima, kapak): dip çevresi köşe yarıçaplı dikdörtgen, üst kenarı yuvarlatılmış
function tumsekYaz(h, cx, y0, cz, hx, hz, H, rc, rp, nc, np) {
  const cev = [], hal = []; for (let k = 0; k < 4; k++) { const sx = [1, -1, -1, 1][k], sz = [1, 1, -1, -1][k]; for (let i = 0; i <= nc; i++) { const f = (k + i / nc) * HP, c = Math.cos(f), s = Math.sin(f); cev.push({ x: cx + sx * (hx - rc) + rc * c, z: cz + sz * (hz - rc) + rc * s, n: [c, 0, s] }); } }
  hal.push(cev.map((q) => ({ p: [q.x, y0, q.z], n: q.n }))); for (let j = 0; j <= np; j++) { const b = j / np * HP, d = rp * (1 - Math.cos(b)); hal.push(cev.map((q) => ({ p: [q.x - q.n[0] * d, y0 + H - rp + rp * Math.sin(b), q.z - q.n[2] * d], n: birim([q.n[0] * Math.cos(b), Math.sin(b), q.n[2] * Math.cos(b)]) }))); }
  const N = cev.length; for (let j = 0; j + 1 < hal.length; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, a = hal[j][i], b = hal[j][k], c = hal[j + 1][k], d = hal[j + 1][i]; uc3(h, a, b, c); uc3(h, a, c, d); } const T = hal.at(-1), o = { p: [cx, y0 + H, cz], n: [0, 1, 0] }; for (let i = 0; i < N; i++) uc3(h, o, T[i], T[(i + 1) % N]);
}
function boyaMalzemesi(doku) {
  const boyaM = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.10, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.05 });
  if (doku.map) boyaM.map = doku.map;
  { const [x0, y0, x1, y1] = ALAN.led, kose = `vMapUv.x > ${(x0 / DW).toFixed(5)} && vMapUv.x < ${(x1 / DW).toFixed(5)} && vMapUv.y > ${(1 - y1 / DH).toFixed(5)} && vMapUv.y < ${(1 - y0 / DH).toFixed(5)}`, dokulu = !!doku.map;
    boyaM.onBeforeCompile = (sh) => { yerYansimasi(sh); if (dokulu) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif (${kose}) { totalEmissiveRadiance += vec3(1.0, 0.42, 0.05) * smoothstep(0.02, 0.35, diffuseColor.r) * 2.6; diffuseColor.rgb *= 0.25; }`); }; boyaM.customProgramCacheKey = () => 'rota-otobus-boya-v1' + (dokulu ? 'd' : ''); } // LED tabela kendi ışığıyla okunur
  return boyaM;
}

// ───────────────────────────── kurucu ─────────────────────────────
export function otobusOlustur(sec = {}, bilgi = {}) {
  if (sec.ic === false) return sec.sade === true ? otobusSade(sec, bilgi) : null; // sade istenmezse trafiğin ve otogarların kısa eski gövdesi kalır
  const mobil = !!sec.mobil, az = mobil, grup = new THREE.Group(), bo = new Boya(), ayr = new Yigin(), cam = new Cam(); grup.name = 'rota_agri_turizm'; ayr.ince = !az;
  const hat0 = String(sec.hat ?? 'AĞRI - ANKARA'), doku = kaplama(sec.renk ?? KREM, sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 AB 404', hat0, mobil);
  const lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(1.3, 1.0) };
  const G = (r, m, k) => ayr.ayar(r, m, k), kutu = (r, m, x, y, z, w, h, d, k = -1) => ayr.ayar(r, m, k).kutu(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2);
  const farNoktalari = [], stopNoktalari = [], yanAynalar = [], oynak = { on: [], orta: [], bagaj: [], icSol: [], icSag: [] };
  const say = () => [bo.adet, ayr.P.length / 3, cam.adet], oyna = (ad, kur) => { const a = say(); kur(); const b = say(); oynak[ad].push(a.map((v, i) => [v, b[i] - v])); };

  const ALTV = az ? [0.29, 0.325, 0.40, 0.60, 0.90, 1.165, 1.178] : [0.29, 0.306, 0.325, 0.36, 0.40, 0.50, 0.60, 0.90, 1.10, 1.165, 1.178];
  const USTV = az ? [1.194, 1.207, 1.29, 1.66, 1.735, 1.765, 1.805, 1.93, 2.005] : [1.194, 1.207, 1.25, 1.29, 1.45, 1.66, 1.72, 1.738, 1.752, 1.766, 1.785, 1.805, 1.83, 1.87, 1.93, 2.005];
  const kn = az ? 12 : 26, YC = 3.388, BZ = [[-0.68, 1.07], [1.08, 2.83]], KO = OLCU.KAPI_ON, KR = OLCU.KAPI_ORTA, PZ = [-6.15, -5.22, 0.46, 1.06];

  // cam takımı: siyah emaye çerçeve (dış ve iç yüz), geçiş bandı, füme cam. A: alt kenar eğrisi (z → y)
  function pencere(s, z0, z1, A, { kolon = 1, fA = 0.055, fU = 0.07, fY = 0.045, ust = YC, renk = ['#0b1114', 0.74] } = {}) {
    const zs = aralik(z0, z1, kolon), ic = zs.map((z) => sinir(z, z0 + fY, z1 - fY)), B = () => ust, A2 = (z) => A(z) + fA, B2 = () => ust - fU, F = (a, b, h) => ({ ...yanSerit(s, a, b), mv: h }), g = az ? 0 : 0.014;
    const dort = (h, ek) => { yama(h, F(A, A2, fA), zs, [0, 1], { ...ek, pah: ek.pah ? 'abc' : '' }); yama(h, F(B2, B, fU), zs, [0, 1], { ...ek, pah: ek.pah ? 'abd' : '' }); yama(h, F(A2, B2, 1.2), [z0, z0 + fY], [0, 1], { ...ek, pah: ek.pah ? 'a' : '' }); yama(h, F(A2, B2, 1.2), [z1 - fY, z1], [0, 1], { ...ek, pah: ek.pah ? 'b' : '' }); };
    G(FIRIT, M.PARLAK_SIYAH); dort(ayr, { pah: 1, pe: 0.006, pd: 0.004 }); G(FIRIT, M.SIYAH); dort(ayr, { ters: true, ofs: -0.008 });
    cam.ayar(...renk); yama(cam, F(A2, B2, 1), ic, [0, 1]);
    if (g) { cam.ayar('#030405', 0.5); yama(cam, F(A2, (z) => A2(z) + g, g), ic, [0, 1]); yama(cam, F(() => ust - fU - g, B2, g), ic, [0, 1]); for (const [a, b] of [[z0 + fY, z0 + fY + g], [z1 - fY - g, z1 - fY]]) yama(cam, F((z) => A2(z) + g, () => ust - fU - g, 1), [a, b], [0, 1]); }
  }
  // kapı/kapak kanadının kalınlığı: çevre duvarı (dışa bakar) ve iç sac
  const kanatCevre = (s, z0, z1, y0, y1, der, ys) => { const Y = YAN(s), p = (z, y, d) => nokta(Y, z, y, -d).p; for (let i = 0; i < ys.length - 1; i++) { const a = sinir(ys[i], y0, y1), b = sinir(ys[i + 1], y0, y1); if (b - a < 1e-4) continue; dortgen(ayr, p(z0, a, 0.004), p(z0, b, 0.004), p(z0, b, der), p(z0, a, der), [0, 0, -1]); dortgen(ayr, p(z1, a, 0.004), p(z1, b, 0.004), p(z1, b, der), p(z1, a, der), [0, 0, 1]); }
    dortgen(ayr, p(z0, y0, 0.004), p(z1, y0, 0.004), p(z1, y0, der), p(z0, y0, der), [0, -1, 0]); dortgen(ayr, p(z0, y1, 0.004), p(z1, y1, 0.004), p(z1, y1, der), p(z0, y1, der), [0, 1, 0]); };
  const pervaz = (z0, z1, y0, y1, ys, dudak) => { z0 += 0.0025; z1 -= 0.0025; y0 += 0.002; y1 -= 0.002; // iç kaplamanın kenarıyla aynı düzlemde kalmasın
     const p = (z, y) => [-yanYuz(y) + 0.003, y, z], q = (z, y) => [-1.20, y, z], q2 = (z, y) => [dudak ? -1.183 : -1.20, y, z]; G(KOYU, M.SATEN); for (let i = 0; i < ys.length - 1; i++) { const a = sinir(ys[i], y0, y1), b = sinir(ys[i + 1], y0, y1); if (b - a < 1e-4) continue; dortgen(ayr, p(z0, a), p(z0, b), q2(z0, b), q2(z0, a), [0, 0, 1]); dortgen(ayr, p(z1, a), p(z1, b), q2(z1, b), q2(z1, a), [0, 0, -1]); }
    dortgen(ayr, p(z0, y0), p(z1, y0), q(z1, y0), q(z0, y0), [0, 1, 0]); dortgen(ayr, p(z0, y1), p(z1, y1), q(z1, y1), q(z0, y1), [0, -1, 0]);
    if (dudak) { G(FITIL, M.LASTIK); const w = 0.017, X = (z, y) => [-yanYuz(y) + 0.056, y, z], serit = (za, zb, ya, yb) => { const L = [X(za, ya), X(za, yb), X(zb, yb), X(zb, ya)]; dortgen(ayr, ...L, [1, 0, 0]); dortgen(ayr, ...L, [-1, 0, 0]); };
      serit(z0, z1, y1 - w, y1); serit(z0, z1, y0, y0 + w); for (let i = 0; i < ys.length - 1; i++) for (const z of [z0, z1 - w]) serit(z, z + w, sinir(ys[i], y0, y1), sinir(ys[i + 1], y0, y1)); } }; // kasaya sabit fitil: kapalı kanadın kenarından ışık sızmaz
  const kilit = (s, z, y) => { const Y = YAN(s); G(FITIL, M.PARLAK_SIYAH); yama(ayr, Y, [z - 0.075, z + 0.075], [y - 0.034, y + 0.034], { ofs: 0.0022, pah: az ? '' : 'abcd', pe: 0.008, pd: 0.0016 }); const x = s * (yanYuz(y) + 0.009); G(METAL, M.SATEN); if (az) ayr.kutu(x - 0.006, x + 0.006, y - 0.013, y + 0.013, z - 0.055, z + 0.03); else { ayr.yKutu(x, y + 0.002, z - 0.012, 0.012, 0.026, 0.09, 0.005, 1); G('#7b8187', M.KROM); torna(ayr, [[0.011, 0], [0.010, 0.004], [0, 0.005]], 10, [s * (yanYuz(y) + 0.003), y, z + 0.052], [s, 0, 0]); } };
  const cizgi = (F, L, gen = 0.006, renk = FITIL, m = M.DOKULU, ofs = 0.0022) => { G(renk, m); seritYuz(ayr, L.map(([u, v]) => nokta(F, u, v)), gen, ofs); };
  const cerceve = (F, u0, u1, v0, v1, gen = 0.006) => { cizgi(F, [[u0, v0], [u1, v0]], gen); cizgi(F, [[u0, v1], [u1, v1]], gen); cizgi(F, [[u0, v0], [u0, v1]], gen); cizgi(F, [[u1, v0], [u1, v1]], gen); };

  // ============================ 1) YAN YÜZLER ============================
  for (const s of ikiYan) {
    const sag = s < 0, Y = YAN(s), kem = [kemerDelik(ZO, kn), kemerDelik(ZA, kn)], panjur = dik(...PZ);
    const camDelik = aralik(4.82, 6.12, az ? 8 : 16).slice(1).map((z1, i, L) => { const z0 = i ? L[i - 1] : 4.82; return [[z0, soforCamAlt(z0) - 0.012], [z1, soforCamAlt(z1) - 0.012], [z1, 2.3], [z0, 2.3]]; });
    const alt = (z0, z1, pah = 'abcd', delik = []) => yama(bo, Y, [z0, z1], ALTV, { uv: yanUv, pah, delik }), ust = (zs, pah = 'abcd', delik = []) => yama(bo, Y, zs, USTV, { uv: yanUv, pah, delik });
    alt(-6.296, -5.06, 'bcd', [panjur]); alt(-5.05, -3.93); alt(-3.92, -2.42, 'abcd', [kem[1]]); alt(2.84, 4.46, 'abcd', [kem[0]]); ust([-6.296, -5.06], 'bcd');
    if (!sag) {
      alt(-2.41, -0.69); for (const [a, b] of BZ) alt(a, b); alt(4.47, OLCU.KOSE_Z, 'acd'); ust([-5.05, YAZI.z0, YAZI.z1, 4.795]); ust([4.805, OLCU.KOSE_Z], 'ac', camDelik);
    } else {
      alt(-2.41, KR.z0 - 0.004); alt(KR.z1 + 0.004, -0.69); alt(4.47, KO.z0 - 0.004); ust([-5.05, KR.z0 - 0.004]); ust([KR.z1 + 0.004, YAZI.z0, YAZI.z1, KO.z0 - 0.004]);
      yama(bo, Y, [KO.z1 + 0.004, OLCU.KOSE_Z], arasi(ALTV, 0.29, 1.345), { uv: yanUv });
    }
    // derzlerin ardındaki koyu sac (dışa bakar)
    const kapilar = sag ? [dik(KO.z0, KO.z1, 0.2, 2.3), dik(KR.z0, KR.z1, 0.2, 2.3), dik(BZ[0][0], BZ[1][1], 0.2, 1.186)] : [];
    G(FITIL, M.DOKULU); yama(ayr, Y, [-6.30, OLCU.KOSE_Z], [0.296, 0.40, 0.90, 1.186, 1.25, 1.70, 1.81, 2.03], { ofs: -0.013, delik: [...kem, panjur, ...kapilar, ...(sag ? [] : camDelik)] });
    yama(ayr, Y, [-6.30, OLCU.KOSE_Z], [3.375, 3.41], { ofs: -0.010 });
    // camlar
    const derz = (F, L) => { for (const t of [false, true]) { G('#08090a', M.LASTIK); const N = L.map(([u, v]) => { const q = nokta(F, u, v); return t ? { p: kay(q.p, q.n, -0.0108), n: q.n.map((x) => -x) } : { p: kay(q.p, q.n, -0.0062), n: q.n }; }); seritYuz(ayr, N, 0.036, 0); } }, zk = OLCU.DIREK; // cam ek yerlerinin ardındaki fitil (iki yüzü de kapalı)
    for (const z of zk) derz(Y, [2.02, 2.7, 3.39].map((y) => [z, y])); derz(Y, [[-6.05, 2.016], [4.80, 2.016]]); derz(Y, [[-6.29, 3.392], [sag ? KO.z0 : 6.07, 3.392]]); derz(Y, [1.345, 2.0, 2.7, 3.39].map((y) => [sag ? KO.z1 + 0.012 : 6.042, y])); if (!sag) derz(Y, aralik(4.80, 6.07, az ? 8 : 16).map((z) => [z, soforCamAlt(z) - 0.004]));
     for (let i = 0; i < zk.length - 1; i++) pencere(s, zk[i + 1] + 0.004, zk[i] - 0.004, () => 2.022, {});
    const siyahPano = (z0, z1, y0, pah = 'abcd') => { const V = y0 < 2 ? [y0, 1.7, 1.81, 2.4, 3.0, YC] : [y0, 2.6, 3.1, YC]; G(FIRIT, M.PARLAK_SIYAH); yama(ayr, Y, [z0, z1], V, { pah, pe: 0.006, pd: 0.004 }); G(FIRIT, M.SIYAH); yama(ayr, Y, [z0, z1], V, { ters: true, ofs: -0.008 }); };
    siyahPano(-6.296, zk.at(-1) - 0.004, 2.022, 'bcd');
    if (sag) { siyahPano(zk[0] + 0.004, KO.z0 - 0.004, 2.022); siyahPano(KO.z1 + 0.004, OLCU.KOSE_Z, 1.345, ''); }
    else {
      pencere(s, zk[0] + 0.004, 6.04, (z) => soforCamAlt(z) + 0.004, { kolon: az ? 8 : 16, renk: ['#0c1418', 0.52] }); siyahPano(6.044, OLCU.KOSE_Z, 1.345, 'a');
      for (const t of [false, true]) { G(FIRIT, t ? M.SIYAH : M.PARLAK_SIYAH); yama(ayr, yanSerit(s, soforCamAlt, () => 3.34), [5.300, 5.334], [0.02, 0.5, 1], { ofs: t ? -0.007 : 0.003, ters: t }); } // sürme camın dikmesi
    }
    // çamurluk: lastik fitil, dudak, davlumbaz
    for (const z of [ZO, ZA]) {
      const yay = (r, n = kn) => [[z + r, 0.292], ...Array.from({ length: n + 1 }, (_, i) => [z + r * Math.cos(i / n * PI), 0.53 + r * Math.sin(i / n * PI)]), [z - r, 0.292]].map(([a, b]) => nokta(Y, a, b));
      G('#17191b', M.SIYAH); seritYuz(ayr, yay(0.617), 0.036, 0.001, 0.011); G(ALTLIK, M.DOKULU);
      { const L = yay(0.605, az ? 10 : 18), D = [[0, 1], [1.205, 1], [1.14, 1.06], [0.60, 1.06]], q = (k, i) => { const p = L[i].p, dy = p[1] - 0.53, dz = p[2] - z, n = birim([0, -Math.max(dy, -0.02), -dz]); return { p: [k ? s * D[k][0] : p[0] - s * 0.001, 0.53 + dy * D[k][1], z + dz * D[k][1]], n }; };
        for (let i = 0; i < L.length - 1; i++) { for (let k = 0; k < 3; k++) { uc3(ayr, q(k, i), q(k, i + 1), q(k + 1, i + 1)); uc3(ayr, q(k, i), q(k + 1, i + 1), q(k + 1, i)); } const n = [s, 0, 0]; uc3(ayr, { p: [s * 0.60, 0.292, z], n }, { p: q(3, i).p, n }, { p: q(3, i + 1).p, n }); } }
    }
    // motor bölmesi panjuru
    panjurYap(Y, (z) => z, PZ[0], PZ[1], PZ[2], PZ[3], az ? 6 : 10, 1);
    // bagaj ve servis kapaklarının kilitleri, menteşeleri, yan işaret lambaları, yakıt ve AdBlue kapakları
    const kilitler = sag ? [[-1.09, 1.07]] : [[-1.95, 1.07], [-1.12, 1.07], [-0.32, 1.07], [0.72, 1.07], [1.44, 1.07], [2.48, 1.07]]; for (const [z, y] of [...kilitler, [-4.86, 1.07], [-4.12, 1.07], sag ? [4.78, 1.07] : [5.15, 1.07]]) kilit(s, z, y);
    if (!az) for (const [a, b] of [...BZ, [-5.05, -3.93], ...(sag ? [] : [[-2.41, -0.69], [4.47, 6.0]])]) for (const t of [0.12, 0.5, 0.88]) { const z = ara(a, b, t), x = s * (yanYuz(1.186) - 0.001); G(KOYU, M.SATEN); ayr.boru([x, 1.186, z - 0.05], [x, 1.186, z + 0.05], 0.0062, 5); }
    for (const z of [-5.56, -4.49, -1.09, 0.20, 1.95, 4.78]) { if (sag && z < 2 && z > -0.6) continue; const x = s * (yanYuz(0.44) + 0.004); G('#101214', M.PLASTIK); ayr.kutu(x - 0.006, x + 0.006, 0.418, 0.462, z - 0.062, z + 0.062); G('#e8871a', M.LED, K.PLAKA); if (az) ayr.kutu(x - 0.012, x + 0.012, 0.424, 0.456, z - 0.055, z + 0.055); else ayr.yKutu(x, 0.44, z, 0.030, 0.032, 0.110, 0.010, 1); }
    if (!az) { const [a, b] = sag ? [-4.78, -4.30] : [4.92, 5.50]; cerceve(Y, a, b, 0.60, 0.96); G(METAL, M.SATEN); torna(ayr, [[0.016, 0], [0.016, 0.004], [0, 0.005]], 14, [s * (yanYuz(0.78) + 0.001), 0.78, b - 0.05], [s, 0, 0]); cerceve(Y, -5.02, -4.30, 1.32, 1.70); for (let i = 0; i < 6; i++) cizgi(Y, [[-4.98, 1.38 + i * 0.052], [-4.34, 1.38 + i * 0.052]], 0.020, FITIL, M.DOKULU, 0.0026); }
  }
  // panjur: çerçeveli çukur, dışa ve aşağı bakan kanatlar
  function panjurYap(F, uFn, u0, u1, y0, y1, n, m) {
    const kenar = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].flatMap(([a, y], i, L) => { const [b, y2] = L[(i + 1) % 4], k = 4; return Array.from({ length: k }, (_, j) => nokta(F, uFn(ara(a, b, j / k), ara(y, y2, j / k)), ara(y, y2, j / k))); });
    G('#050607', M.DOKULU); yama(ayr, { ...F, f: (u, y) => F.f(uFn(u, y), y) }, aralik(u0, u1, 4), [y0, y1], { ofs: -0.055 }); G(KOYU, M.PLASTIK); duvar(ayr, kenar, 0.055); G('#1b1e21', M.SIYAH); seritYuz(ayr, [...kenar, kenar[0]], 0.016, 0.001, 0.003);
    const us = aralik(u0, u1, m), h = (y1 - y0) / n; G('#23272b', [0.5, 0.25]);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (u, y, d) => nokta(F, uFn(u, y), y, -d), a = p(us[j], y0 + h * (i + 0.12), 0.004), b = p(us[j + 1], y0 + h * (i + 0.12), 0.004), c = p(us[j + 1], y0 + h * (i + 1.02), 0.042), d = p(us[j], y0 + h * (i + 1.02), 0.042), a2 = p(us[j], y0 + h * (i + 0.04), 0.008), b2 = p(us[j + 1], y0 + h * (i + 0.04), 0.008); dortgen(ayr, a.p, b.p, c.p, d.p, kay(a.n, [0, 1, 0], 0.7)); dortgen(ayr, a2.p, b2.p, b.p, a.p, kay(a.n, [0, -1, 0], 0.6)); }
  }

  // ============================ 2) KAPILAR VE BAGAJ KAPAKLARI (oynar) ============================
  for (const [ad, K0, ust, bel] of [['on', KO, YC, 0.94], ['orta', KR, 2.005, 1.262]]) oyna(ad, () => {
    const s = -1, Y = YAN(s), z0 = K0.z0 + 0.006, z1 = K0.z1 - 0.006, y0 = 0.300, V = arasi([...ALTV, ...USTV], y0, bel), der = 0.045, tum = [...V, ...arasi([1.7, 1.81, 2.4, 3.0], bel, ust)];
    yama(bo, Y, [z0, z1], V, { uv: yanUv, pah: 'abcd' }); pencere(s, z0, z1, () => bel + 0.012, { ust, fA: 0.06, fU: 0.06, fY: 0.05, renk: ['#0c1418', 0.58] });
    // iç yüz: alt sac, çerçeve, cam çıtası, tutamak, çevre fitili
    G('#2a2e32', M.PLASTIK); yama(ayr, Y, [z0, z1], [y0, bel * 0.62, bel + 0.078], { ters: true, ofs: -der }); const F = (a, b) => ({ ...YAN(s), f: (z, k) => { const y = ara(a, b, k); return [s * yanYuz(y), y, z]; } });
    for (const [a, b, c, d] of [[z0, z0 + 0.055, bel + 0.078, ust], [z1 - 0.055, z1, bel + 0.078, ust], [z0 + 0.055, z1 - 0.055, ust - 0.065, ust]]) yama(ayr, F(c, d), [a, b], [0, 0.5, 1], { ters: true, ofs: -der });
    G(FITIL, M.LASTIK); const ic = (z, y, d) => nokta(Y, z, y, -d).p, yd = aralik(bel + 0.078, ust - 0.065, 3); for (let i = 0; i < 3; i++) { dortgen(ayr, ic(z0 + 0.055, yd[i], 0.009), ic(z0 + 0.055, yd[i + 1], 0.009), ic(z0 + 0.055, yd[i + 1], der), ic(z0 + 0.055, yd[i], der), [0, 0, 1]); dortgen(ayr, ic(z1 - 0.055, yd[i], 0.009), ic(z1 - 0.055, yd[i + 1], 0.009), ic(z1 - 0.055, yd[i + 1], der), ic(z1 - 0.055, yd[i], der), [0, 0, -1]); }
    dortgen(ayr, ic(z0 + 0.055, bel + 0.078, 0.009), ic(z1 - 0.055, bel + 0.078, 0.009), ic(z1 - 0.055, bel + 0.078, der), ic(z0 + 0.055, bel + 0.078, der), [0, 1, 0]); dortgen(ayr, ic(z0 + 0.055, ust - 0.065, 0.009), ic(z1 - 0.055, ust - 0.065, 0.009), ic(z1 - 0.055, ust - 0.065, der), ic(z0 + 0.055, ust - 0.065, der), [0, -1, 0]);
    G(KOYU, M.SATEN); kanatCevre(s, z0, z1, y0, ust, der, tum);
    G(FITIL, M.LASTIK); for (const z of [z0 + 0.004, z1 - 0.004]) boruYol(ayr, tum.filter((_, i) => i % 2 === 0 || i === tum.length - 1).map((y) => ic(z, y, 0.024)), 0.0105, az ? 5 : 10, az ? 4 : 8);
    const zt = z1 - 0.028, ya = bel + 0.13, yb = Math.min(ust - 0.12, bel + 1.02), xt = (y) => s * (yanYuz(y) - 0.105); G('#c9ced2', M.SATEN); boruYol(ayr, [[s * (yanYuz(ya) - 0.040), ya, zt], [xt(ya), ya + 0.03, zt], [xt(ya), ya + 0.12, zt], [xt(yb), yb - 0.12, zt], [xt(yb), yb - 0.03, zt], [s * (yanYuz(yb) - 0.040), yb, zt]], 0.014, az ? 10 : 22, az ? 5 : 9);
    if (ad === 'on') { G(FITIL, M.PARLAK_SIYAH); yama(ayr, Y, [z0 + 0.10, z0 + 0.20], [0.80, 0.87], { ofs: 0.002, pah: az ? '' : 'abcd', pe: 0.006, pd: 0.0015 }); G('#c6281f', M.LED); torna(ayr, [[0.017, 0], [0.017, 0.005], [0, 0.007]], az ? 8 : 16, [s * (yanYuz(0.835) + 0.002), 0.835, z0 + 0.15], [s, 0, 0]); }
  });
  pervaz(KO.z0, KO.z1, 0.296, 3.40, [0.296, 0.40, 0.9, 1.19, 1.7, 1.81, 2.4, 3.0, 3.40], true); pervaz(KR.z0, KR.z1, 0.296, 2.012, [0.296, 0.40, 0.9, 1.19, 1.7, 1.81, 2.012], true); pervaz(BZ[0][0], BZ[1][1], 0.296, 1.184, [0.296, 0.40, 0.9, 1.184]);
  for (const [z0, z1] of BZ) oyna('bagaj', () => {
    const s = -1, Y = YAN(s), a = z0 + 0.003, b = z1 - 0.003, der = 0.034; yama(bo, Y, [a, b], arasi(ALTV, 0.300, 1.178), { uv: yanUv, pah: 'abcd' });
    G('#8b9196', [0.5, 0.4]); yama(ayr, Y, [a, b], [0.300, 0.40, 0.9, 1.178], { ters: true, ofs: -der }); G(KOYU, M.PLASTIK); kanatCevre(s, a, b, 0.300, 1.178, der, [0.300, 0.40, 0.9, 1.178]);
    for (const t of [0.2, 0.5, 0.8]) { const z = ara(a, b, t); G('#767c81', [0.5, 0.4]); ayr.kutu(-yanYuz(0.7) + der, -yanYuz(0.7) + der + 0.018, 0.36, 1.12, z - 0.03, z + 0.03); } for (const z of [a + 0.36, b - 0.36]) kilit(s, z, 1.07);
    const x = -(yanYuz(0.44) + 0.004), z = (a + b) / 2; G('#101214', M.PLASTIK); ayr.kutu(x - 0.006, x + 0.006, 0.418, 0.462, z - 0.062, z + 0.062); G('#e8871a', M.LED, K.PLAKA); ayr.kutu(x - 0.012, x + 0.012, 0.424, 0.456, z - 0.055, z + 0.055);
  });

  // ============================ 3) ÖN YÜZ ============================
  const TK = 62 * PI / 180, TH = [...aralik(-HP, -TK, az ? 5 : 11), ...aralik(-TK, TK, az ? 8 : 16).slice(1, -1), ...aralik(TK, HP, az ? 5 : 11)], // köşelerde sık, ortada seyrek
     xU = (s) => (x, y) => tOf(s * x, y), xDuz = (x, y) => tOf(x, y), onDelik = [], arkaDelik = [];
  const fxs = aralik(FX[0], FX[1], az ? 6 : 11), sxs = aralik(SX[0], SX[1], az ? 3 : 6), ixs = aralik(-IX, IX, az ? 8 : 12), izgU = (x) => IZG_U(Math.abs(x));
  for (const s of ikiYan) onDelik.push(...seritDelik(xU(s), FAR_A, FAR_U, fxs), ...seritDelik(xU(s), SIS_A, SIS_U, sxs)); onDelik.push(...seritDelik(xDuz, IZG_A, izgU, ixs));
  const BURUN = az ? [0.802, 0.87, 0.95, 1.06, 1.17, 1.25, 1.31, 1.345] : [0.802, 0.83, 0.87, 0.91, 0.95, 1.0, 1.06, 1.11, 1.17, 1.22, 1.27, 1.31, 1.345], TAMPON = az ? [0.29, 0.325, 0.40, 0.56, 0.70, 0.790] : [0.29, 0.306, 0.325, 0.36, 0.40, 0.48, 0.56, 0.64, 0.72, 0.790];
  yama(bo, ON, TH, BURUN, { pah: 'cd', delik: onDelik }); yama(bo, ON, TH, TAMPON, { pah: 'cd', delik: onDelik });
  G(FITIL, M.DOKULU); yama(ayr, ON, aralik(-HP, HP, az ? 12 : 20), [0.30, 0.40, 0.56, 0.70, 0.80, 0.95, 1.10, 1.25, 1.375], { ofs: -0.012, delik: onDelik });
  // ön cam: siyah emaye çerçeve, geçiş bandı, tek parça bombeli cam; dışında A direği
  const T1 = Math.asin(OLCU.ON_CAM_X / 1.258), fy = 0.036, camY = az ? [1.445, 1.9, 2.5, 2.97, YC - 0.055] : [1.445, 1.68, 2.05, 2.48, 2.8, 2.97, 3.15, YC - 0.055], camT = aralik(-T1 + fy, T1 - fy, az ? 14 : 28), CY = [1.363, ...camY, YC];
  for (const t of [false, true]) { const e = (pah) => (t ? { ters: true, ofs: -0.008 } : { pah, pe: 0.006, pd: 0.004 }); G(FIRIT, t ? M.SIYAH : M.PARLAK_SIYAH);
    yama(ayr, ON, [-T1, ...camT, T1], [1.363, 1.445], e('abc')); yama(ayr, ON, [-T1, ...camT, T1], [YC - 0.055, YC], e('abd')); yama(ayr, ON, [-T1, -T1 + fy], camY, e('a')); yama(ayr, ON, [T1 - fy, T1], camY, e('b'));
    for (const s of ikiYan) yama(ayr, ON, aralik(s * (T1 + 0.004), s * HP, az ? 3 : 7), [1.345, 1.68, 2.48, 2.97, 3.25, 3.40], t ? { ters: true, ofs: -0.010 } : { pah: 'a', pe: 0.006, pd: 0.004 }); }
  cam.ayar('#11191d', 0.36); yama(cam, ON, camT, camY); if (!az) { cam.ayar('#030405', 0.5); yama(cam, ON, camT, [1.445, 1.462]); yama(cam, ON, camT, [YC - 0.072, YC - 0.055]); }
  // hedef tabelası: camın ardında siyah pano ve LED yüz
  { const T = OLCU.TABELA, zP = T.z - 0.018; G('#070809', M.SIYAH); ayr.dortgen([-1.16, 2.86, zP], [1.16, 2.86, zP], [1.16, 3.40, zP], [-1.16, 3.40, zP], [0, 0, 1]); const L = ALAN.led, q = (x, y) => alanUv(L, (x + T.x) / (2 * T.x), (T.y1 - y) / (T.y1 - T.y0)), p = [[-T.x, T.y0], [T.x, T.y0], [T.x, T.y1], [-T.x, T.y1]];
    dortgen(bo, ...p.map(([x, y]) => [x, y, T.z]), [0, 0, 1], p.map(([x, y]) => q(x, y))); G('#1d2023', M.PLASTIK); for (const y of [T.y0 - 0.012, T.y1 + 0.012]) ayr.kutu(-T.x - 0.02, T.x + 0.02, y - 0.012, y + 0.012, zP, T.z + 0.006); }

  for (const s of ikiYan) {
    const uf = xU(s), sin = s > 0 ? K.SOL : K.SAG, yol = (Y, x0, x1, n, F = ON) => aralik(x0, x1, n).map((x) => nokta(F, uf(x, Y(x)), Y(x)));
    // far: çukur yuva, üç mercek, gündüz ışığı, sinyal, şeffaf koruma camı
    const FF = seritF(ON, uf, FAR_A, FAR_U), L = halkaYolu(ON, uf, FAR_A, FAR_U, fxs); G('#090a0c', [0.45, 0]); yama(ayr, FF, fxs, [0, 0.5, 1], { ofs: -0.075 }); G('#14171a', [0.35, 0.3]); duvar(ayr, L, 0.075); G('#0d0f11', M.PARLAK_SIYAH); seritYuz(ayr, [...L, L[0]], 0.012, 0.0006, 0.002);
    const nl = az ? 8 : 20, dr = (y) => (x) => FAR_U(x) - y; G('#9aa3aa', M.JANT); seritYuz(ayr, yol(dr(0.021), 0.50, 1.235, nl), 0.034, -0.034); G('#eef6ff', M.LED, K.GUNDUZ); seritYuz(ayr, yol(dr(0.013), 0.485, 1.240, nl), 0.012, -0.012); seritYuz(ayr, aralik(0, 1, 4).map((t) => { const y = ara(FAR_U(1.236) - 0.012, FAR_A(1.236) + 0.016, t); return nokta(ON, uf(1.236, y), y); }), 0.011, -0.012);
    G('#f08a12', M.LED, sin); seritYuz(ayr, yol(dr(0.030), 0.86, 1.222, nl), 0.011, -0.016);
    for (const [x, r] of [[0.70, 0.032], [0.845, 0.038], [0.985, 0.040], [1.115, 0.036]]) {
      const y = ara(FAR_A(x), FAR_U(x), 0.38), o = nokta(ON, uf(x, y), y, -0.034), yon = birim(kay(o.n, [0, 0, 1], 0.9)), ns = az ? 8 : 16; if (az && x > 1.1) continue; if (!az) { G('#07080a', M.SIYAH); torna(ayr, [[r * 1.32, -0.036], [r * 1.30, -0.010], [r * 1.12, -0.006]], ns, o.p, yon); }
      G('#c7ced3', M.KROM); torna(ayr, [[r * 1.12, -0.010], [r * 1.13, 0.003], [r * 1.06, 0.005], [r * 0.98, -0.006]], ns, o.p, yon); G('#3c4a55', [0.04, 0.55]); torna(ayr, [[r * 0.99, -0.007], [r * 0.86, 0.007], [r * 0.62, 0.017]], ns, o.p, yon); G('#8fa6b6', [0.04, 0.45], K.FAR); torna(ayr, [[r * 0.62, 0.017], [r * 0.30, 0.0235], [0, 0.025]], ns, o.p, yon);
    }
    cam.ayar('#dfe8ee', 0.10); yama(cam, FF, fxs, [0, 0.5, 1], { ofs: 0.0008 }); farNoktalari.push({ x: s * 0.88, y: 0.95, z: 6.47 });
    // sis farı yuvası
    const SF = seritF(ON, uf, SIS_A, SIS_U), SL = halkaYolu(ON, uf, SIS_A, SIS_U, sxs); G('#0a0b0d', M.SIYAH); yama(ayr, SF, sxs, [0, 1], { ofs: -0.055 }); G('#15181b', M.PLASTIK); duvar(ayr, SL, 0.055); G('#1b1e22', M.SATEN); seritYuz(ayr, [...SL, SL[0]], 0.014, 0.0006, 0.004); G(METAL, M.SATEN); seritYuz(ayr, yol((x) => SIS_U(x) - 0.004, 0.82, 1.165, az ? 4 : 10), 0.013, 0.004, 0.003);
    for (const [x, r, k] of [[0.93, 0.045, K.FAR], [1.06, 0.034, K.GUNDUZ]]) { const y = 0.455, o = nokta(ON, uf(x, y), y, -0.030), yon = birim(kay(o.n, [0, 0, 1], 0.8)), ns = az ? 8 : 14; G('#aab2b8', M.KROM); torna(ayr, [[r * 1.12, -0.022], [r * 1.18, 0.006], [r * 1.04, 0.009], [r, 0]], ns, o.p, yon); G('#8b9aa5', M.LENS, k); torna(ayr, [[r, 0], [r * 0.7, 0.008], [0, 0.012]], ns, o.p, yon); }
    if (!az) cizgi(ON, aralik(0, 1, 6).map((t) => [s * ara(T1 + 0.10, HP - 0.02, 0) , ara(0.30, 0.78, t)]), 0.005);
  }
  // alt ızgara
  { const F = seritF(ON, xDuz, IZG_A, izgU), L = halkaYolu(ON, xDuz, IZG_A, izgU, ixs), hat2 = (Y, x0, x1, n) => aralik(x0, x1, n).map((x) => nokta(ON, xDuz(x, Y(x)), Y(x))); G('#050607', M.DOKULU); yama(ayr, F, ixs, [0, 1], { ofs: -0.075 }); G('#121417', M.PLASTIK); duvar(ayr, L, 0.075); G('#1c1f22', M.SATEN); seritYuz(ayr, [...L, L[0]], 0.016, 0.0006, 0.005);
    G('#24282c', [0.45, 0.35]); const n = az ? 3 : 5; for (let i = 0; i < n; i++) { const y = 0.345 + 0.205 * (i + 0.6) / n, xe = y > 0.51 ? 0.63 - (y - 0.51) * 3.2 : 0.685; seritYuz(ayr, hat2(() => y, -xe, xe, az ? 6 : 14), 0.013, -0.034, 0.022); }
    if (!az) for (let i = -10; i <= 10; i++) { const x = i * 0.064, yu = izgU(x) - 0.004; seritYuz(ayr, aralik(0.350, yu, 3).map((y) => nokta(ON, xDuz(x, y), y)), 0.005, -0.036); }
    G('#0b0c0e', M.PARLAK_SIYAH); ayr.yKutu(0, 0.452, 6.452, 0.12, 0.085, 0.03, 0.012, az ? 1 : 3);
    // farları birleştiren siyah kuşak ve ince çıta, plaka
    G(FIRIT, M.PARLAK_SIYAH); seritYuz(ayr, hat2(() => 0.892, -0.452, 0.452, az ? 6 : 14), 0.036, 0.0006, 0.003); G('#d5dadd', M.KROM); seritYuz(ayr, hat2(() => 0.892, -0.452, 0.452, az ? 6 : 14), 0.0055, 0.0036, 0.002);
    const zp = 6.490; G('#15171a', M.PLASTIK); ayr.yKutu(0, 0.685, zp, 0.556, 0.136, 0.020, 0.006, 1); const p = [[-0.26, 0.63], [0.26, 0.63], [0.26, 0.74], [-0.26, 0.74]]; dortgen(bo, ...p.map(([x, y]) => [x, y, zp + 0.0115]), [0, 0, 1], p.map(([x, y]) => alanUv(ALAN.plaka, (x + 0.26) / 0.52, (0.74 - y) / 0.11)));
    // burundaki amblem: Ağrı Dağı ve Küçük Ağrı
    const y0 = 1.105, nz = (x, y, o) => { const q = nokta(ON, xDuz(x, y), y, o); return q.p; }; for (const [x, w, h, k] of [[-0.035, 0.115, 0.125, 0.75], [0.098, 0.066, 0.070, 0.9]]) for (const s of ikiYan) { const T = nz(x + 0.004, y0 + h, 0.012), A = nz(x + s * w, y0, 0.006), O = nz(x + 0.012, y0, 0.014), n = birim([s * k, 0.15, 1]); G(s > 0 ? '#eceff1' : '#aeb6bc', M.KROM); uc3(ayr, { p: T, n }, { p: A, n }, { p: O, n }); }
    G('#d5dadd', M.KROM); seritYuz(ayr, hat2(() => 1.092, -0.165, 0.165, 4), 0.006, 0.004, 0.003);
  }
  // iki parça silecek: kollar uçtaki millerden ortaya yatar
  for (const s of ikiYan) { const q = (x, y, o) => nokta(ON, xDuz(s * x, y), y, o).p, seg = az ? 4 : 7; G(KOYU, M.SATEN); const mil = nokta(ON, xDuz(s * 1.02, 1.352), 1.352, 0); torna(ayr, [[0.026, 0], [0.026, 0.022], [0.018, 0.034], [0, 0.036]], az ? 8 : 16, mil.p, mil.n);
    G('#111315', M.SIYAH); boruYol(ayr, [q(1.02, 1.352, 0.028), q(0.90, 1.395, 0.050), q(0.70, 1.462, 0.052), q(0.505, 1.510, 0.040)], (t) => 0.013 - 0.005 * t, az ? 5 : 12, seg); boruYol(ayr, [q(0.965, 1.352, 0.024), q(0.85, 1.392, 0.044), q(0.68, 1.450, 0.046), q(0.50, 1.496, 0.036)], 0.0055, az ? 4 : 8, az ? 3 : 5);
    const tel = aralik(0.05, 0.96, az ? 5 : 12); boruYol(ayr, tel.map((x) => q(x, 1.480 + 0.030 * Math.sin((x - 0.05) / 0.91 * PI), 0.020)), 0.0085, az ? 6 : 12, az ? 3 : 5); G(FITIL, M.LASTIK); boruYol(ayr, tel.map((x) => q(x, 1.480 + 0.030 * Math.sin((x - 0.05) / 0.91 * PI), 0.008)), 0.005, az ? 6 : 12, 3); }

  // ============================ 4) ARKA YÜZ ============================
  const tL = Math.asin(0.93 / 1.27), lampF = (s) => ({ f: (k, y) => ARKA.f(ara(tOf(s * STOP_X(y), y), s * STOP_T, k), y), e: [0.02, 0.006], s: [0, 1, 0.3, 3.3], bak: ARKA.bak, m: 0.25 }), sy = aralik(SY[0], SY[1], az ? 6 : 14), GZ = [-0.70, 0.70, 0.86, 1.38];
  for (const s of ikiYan) for (let i = 1; i < sy.length; i++) { const a = sy[i - 1], b = sy[i]; arkaDelik.push([[tOf(s * STOP_X(a), a), a], [s * STOP_T, a], [s * STOP_T, b], [tOf(s * STOP_X(b), b), b]]); }
  const gt = tOf(GZ[1], 1.1), arkaIzgara = dik(-gt, gt, GZ[2], GZ[3]);
  const ARKAV = az ? [0.757, 0.93, 1.2, 1.38, 1.52, 1.74, 1.90, 1.935] : [0.757, 0.80, 0.86, 0.93, 1.05, 1.2, 1.38, 1.52, 1.63, 1.74, 1.83, 1.90, 1.935], tY = tOf(ARKA_YAZI.x, 1.63);
  yama(bo, ARKA, TH, az ? [0.29, 0.33, 0.42, 0.56, 0.72, 0.745] : [0.29, 0.306, 0.33, 0.37, 0.42, 0.56, 0.68, 0.72, 0.745], { pah: 'cd', uv: arkaUv });
  yama(bo, ARKA, [-tL, ...aralik(-tY, tY, az ? 6 : 12), tL], ARKAV, { pah: 'abcd', uv: arkaUv, delik: [arkaIzgara] }); for (const s of ikiYan) yama(bo, ARKA, [s * (tL + 0.005), ...aralik(s * TK, s * HP, az ? 5 : 10)], ARKAV, { pah: 'acd', uv: arkaUv, delik: arkaDelik });
  G(FITIL, M.DOKULU); yama(ayr, ARKA, aralik(-HP, HP, az ? 12 : 20), [0.30, 0.42, 0.72, 0.80, 1.20, 1.94, 1.97], { ofs: -0.012, delik: [...arkaDelik, arkaIzgara] });
  panjurYap(ARKA, xDuz, GZ[0], GZ[1], GZ[2], GZ[3], az ? 5 : 9, az ? 4 : 8);
  // kapalı, cam gibi parlak siyah üst panel (yan camlarla birleşir) ve içinde fitilli füme alan
  { const V = [1.947, 2.10, 2.60, 3.20, YC]; G(FIRIT, M.PARLAK_SIYAH); yama(ayr, ARKA, TH, V, { pah: 'cd', pe: 0.006, pd: 0.004 }); const t = tOf(0.98, 2.6), W = aralik(-t, t, az ? 6 : 12); G('#0d1418', [0.035, 0.3]); yama(ayr, ARKA, W, [2.09, 2.6, 3.2], { ofs: 0.002, pah: 'abcd', pe: 0.010, pd: 0.0018 }); G(FITIL, M.LASTIK); const hl = [...W.map((a) => [a, 2.09]), ...[...W].reverse().map((a) => [a, 3.2])].map(([a, y]) => nokta(ARKA, a, y)); seritYuz(ayr, [...hl, hl[0]], 0.012, 0.0030, 0.002); G('#060708', M.SIYAH); yama(ayr, ARKA, aralik(-HP, HP, 10), [3.375, 3.41], { ofs: -0.010 }); yama(ayr, ON, aralik(-HP, HP, 10), [3.375, 3.41], { ofs: -0.010 }); }
  { const L = aralik(-0.36, 0.36, 8).map((x) => nokta(ARKA, tOf(x, 3.30), 3.30)); G('#141619', M.PLASTIK); seritYuz(ayr, L, 0.052, 0.0006, 0.006); G('#c00f1b', M.LED, K.STOP); seritYuz(ayr, L.slice(0), 0.022, 0.0068, 0.003); }
  for (const s of ikiYan) { // arka lamba takımı: C biçimli ışık kılavuzu, LED stop ızgarası, sinyal, geri
    const F = lampF(s), sin = s > 0 ? K.SOL : K.SAG, q = (k, y, o = 0) => nokta(F, k, y, o), L = [...sy.map((y) => q(0, y)), ...[...sy].reverse().map((y) => q(1, y))];
    G('#16090b', [0.3, 0.2]); yama(ayr, F, aralik(0, 1, az ? 2 : 4), sy, { ofs: -0.048 }); G('#1a1c1f', M.SATEN); duvar(ayr, L, 0.048); G('#0c0d0f', M.PARLAK_SIYAH); seritYuz(ayr, [...L, L[0]], 0.014, 0.0006, 0.004);
    const C = [[0.10, 1.735], [0.45, 1.728], [0.74, 1.705], [0.84, 1.65], [0.86, 1.5], [0.86, 1.3], [0.86, 1.12], [0.82, 1.03], [0.70, 0.985], [0.40, 0.968], [0.12, 0.965]]; G('#d4121e', M.LED, K.STOP); seritYuz(ayr, C.map(([k, y]) => q(k, y)), 0.028, -0.018, 0.010);
    const nx = az ? 1 : 4, ny = az ? 3 : 7; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k0 = 0.10 + 0.62 * i / nx, k1 = 0.10 + 0.62 * (i + 0.80) / nx, a = 1.36 + 0.315 * j / ny, b = 1.36 + 0.315 * (j + 0.76) / ny; G('#c4101b', M.LED, K.STOP); yama(ayr, F, [k0, k1], [a, b], { ofs: -0.026, pah: az ? '' : 'abcd', pe: 0.004, pd: 0.004 }); }
    for (const [a, b, r, k, n] of [[1.185, 1.335, '#f0890f', sin, az ? 2 : 5], [1.03, 1.155, '#dfe7ec', K.GERI, az ? 1 : 3]]) for (let j = 0; j < n; j++) { G(r, M.LED, k); yama(ayr, F, [0.10, 0.72], [ara(a, b, j / n), ara(a, b, (j + 0.72) / n)], { ofs: -0.026, pah: az ? '' : 'cd', pe: 0.004, pd: 0.004 }); }
    cam.ayar('#7a0d14', 0.30); yama(cam, F, aralik(0, 1, az ? 2 : 4), sy, { ofs: 0.0008 }); stopNoktalari.push({ x: s * 1.12, y: 1.42, z: -6.47 });
    G('#8d0f14', [0.25, 0.1]); { const y = 0.50; seritYuz(ayr, aralik(0.80, 1.02, 3).map((x) => nokta(ARKA, tOf(s * x, y), y)), 0.045, 0.0006, 0.006); }
    G('#1a1d20', M.PLASTIK); ayr.yKutu(s * 0.17, 0.722, -6.515, 0.07, 0.022, 0.035, 0.007, 1); G('#f4f1e2', M.LED, K.PLAKA); ayr.kutu(s * 0.17 - 0.024, s * 0.17 + 0.024, 0.707, 0.7115, -6.527, -6.506);
    G('#a30f16', M.LED, K.PLAKA); { const o = nokta(ARKATAC, s * 1.0, 0.30, 0.002); ayr.yKutu(o.p[0], o.p[1], o.p[2], 0.09, 0.026, 0.032, 0.010, az ? 1 : 2); } G('#e9a63c', M.LED, K.PLAKA); { const o = nokta(ONTAC, s * 0.85, 0.36, 0.004); ayr.yKutu(o.p[0], o.p[1], o.p[2], 0.10, 0.026, 0.045, 0.011, az ? 1 : 2); }
  }
  { const zp = -6.502, p = [[0.26, 0.585], [-0.26, 0.585], [-0.26, 0.695], [0.26, 0.695]]; G('#15171a', M.PLASTIK); ayr.yKutu(0, 0.64, zp, 0.556, 0.136, 0.020, 0.006, 1); dortgen(bo, ...p.map(([x, y]) => [x, y, zp - 0.0115]), [0, 0, -1], p.map(([x, y]) => alanUv(ALAN.plaka, (0.26 - x) / 0.52, (0.695 - y) / 0.11))); G('#17191c', M.PLASTIK); seritYuz(ayr, aralik(-0.62, 0.62, 10).map((x) => nokta(ARKA, tOf(x, 0.365), 0.365)), 0.10, 0.0006, 0.010); if (!az) { G('#6d6f70', M.ALU_MAT); torna(ayr, [[0.050, -0.30], [0.050, 0], [0.046, 0.002], [0.044, -0.05]], 16, [0.86, 0.265, -6.40], [0, -0.12, -1]); } }

  // ============================ 5) TAVAN ============================
  { const A = az ? [-1, -0.86, -0.72, -0.6, -0.5, 0, 0.5, 0.6, 0.72, 0.86, 1] : [...aralik(-1, -0.5, 9), -0.25, 0, 0.25, ...aralik(0.5, 1, 9)], B = aralik(0, 1, az ? 4 : 9), AT = A.map((a) => a * HP); yama(bo, TAVAN, A, aralik(0, 1, 2)); yama(bo, ONTAC, AT, B); yama(bo, ARKATAC, AT, B); }
  const tumsek = (...a) => tumsekYaz(...a, az ? 2 : 5, az ? 2 : 4);
  tumsek(bo, 0, 3.60, -1.30, 0.90, 1.85, 0.205, 0.22, 0.075); const kU = 3.805; G('#1a1d20', M.PLASTIK); tumsek(ayr, 0, 3.60, -1.30, 0.925, 1.875, 0.075, 0.24, 0.015);
  for (const z of [-2.45, -1.70, -0.90, -0.15]) for (const x of az ? [0] : [-0.40, 0.40]) { const r = az ? 0.30 : 0.265, ns = az ? 12 : 18; G('#0c0d0f', M.DOKULU); torna(ayr, [[r, 0.001], [0, 0.001]], ns, [x, kU, z], [0, 1, 0]); G('#2b2f33', M.PLASTIK); torna(ayr, [[r + 0.020, 0], [r + 0.012, 0.015], [r - 0.006, 0.006]], ns, [x, kU, z], [0, 1, 0]); if (az) continue; for (const q of [0.55]) torna(ayr, [[r * q + 0.006, 0.010], [r * q - 0.006, 0.0101]], ns, [x, kU, z], [0, 1, 0]); for (let i = 0; i < 6; i++) { const f = i / 6 * PI, a = [Math.cos(f) * r, Math.sin(f) * r], e = [-Math.sin(f) * 0.004, Math.cos(f) * 0.004], y = kU + 0.011; ayr.dortgen([x - a[0] + e[0], y, z - a[1] + e[1]], [x + a[0] + e[0], y, z + a[1] + e[1]], [x + a[0] - e[0], y, z + a[1] - e[1]], [x - a[0] - e[0], y, z - a[1] - e[1]], [0, 1, 0]); } torna(ayr, [[0.05, 0.004], [0.040, 0.018], [0, 0.019]], 10, [x, kU, z], [0, 1, 0]); }
  if (!az) for (const s of ikiYan) for (let i = 0; i < 12; i++) { const z = -2.85 + i * 0.28; G(FITIL, M.DOKULU); ayr.kutu(s * 0.901 - 0.001, s * 0.901 + 0.001, 3.695, 3.718, z - 0.10, z + 0.10); }
  for (const z of [2.35, -4.75]) { G('#d8d6cf', [0.4, 0]); tumsek(ayr, 0, 3.64, z, 0.42, 0.36, 0.045, 0.07, 0.014); G('#1a2024', [0.12, 0.1]); tumsek(ayr, 0, 3.66, z, 0.36, 0.30, 0.055, 0.06, 0.022); }
  { G('#141619', M.PLASTIK); tumsek(ayr, 0.42, 3.63, 4.55, 0.055, 0.10, 0.075, 0.04, 0.035); boruYol(ayr, [[-0.42, 3.645, 4.55], [-0.42, 3.70, 4.53], [-0.42, 3.92, 4.36]], (t) => (t < 0.2 ? 0.016 - 0.06 * t : 0.004), 8, 6); G('#cfd2d2', [0.4, 0]); tumsek(ayr, 0, 3.64, 4.05, 0.16, 0.16, 0.085, 0.13, 0.05); }

  // ============================ 6) AYNALAR ============================
  for (const [ad, s] of [['sol', 1], ['sag', -1]]) {
    const D = OLCU.AYNA, C0 = D[ad], t = aynaTabani(C0, OLCU.GOZ, [s * 0.16, -0.045, -1]), m = new THREE.Matrix4().makeBasis(t.u, t.v, t.n).setPosition(t.c), W = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), nn = t.n.toArray(), us = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e);
    const hw = D.w / 2 + 0.020, hh = 0.283, cy = -0.066, cev = (f, k) => [hw * k * us(Math.cos(f), D.kose), cy + hh * (1 - (1 - k) * 0.55) * us(Math.sin(f), D.kose)], nf = az ? 16 : 32, FS = aralik(0, 2 * PI, nf);
    const pr = [[0.006, 0.985], [0.008, 1.0], [0.000, 1.03], [-0.035, 1.055], [-0.080, 1.02], [-0.118, 0.90], [-0.143, 0.66], [-0.154, 0.36], [-0.157, 0.0001]], F = { f: (f, i) => { const j = Math.min(pr.length - 2, Math.max(0, Math.floor(i))), q = i - j, [x, y] = cev(f, ara(pr[j][1], pr[j + 1][1], q)); return W(x, y, ara(pr[j][0], pr[j + 1][0], q)); }, e: [0.02, 0.25], s: [-9, 9, 0, 8], bak: () => W(0, cy, -0.045) };
    G(SIYAH, M.PARLAK_SIYAH); yama(ayr, F, FS, [0, 1, 2, 3]); yama(bo, F, FS, [3, 4, 5, 6, 7, 8]);
    const halka = (w, h, y, g, e = D.kose) => FS.slice(0, nf).map((f) => [(w / 2 + g) * us(Math.cos(f), e), y + (h / 2 + g) * us(Math.sin(f), e)]), dis = FS.slice(0, nf).map((f) => cev(f, 0.985)), D3 = (p, z) => W(p[0], p[1], z);
    G('#0c0d0f', M.DOKULU); for (let i = 0; i < nf; i++) { const j = (i + 1) % nf; dortgen(ayr, D3(dis[i], 0.006), D3(dis[j], 0.006), W(0, cy, -0.002), W(0, cy, -0.002), nn); } // ayna yuvası
    for (const [w, h, y] of [[D.w, D.h, 0], [D.w, 0.125, -0.274]]) { const a = halka(w, h, y, 0), b = halka(w, h, y, 0.006), c = W(0, y, 0.0085); G('#16181a', M.SIYAH); for (let i = 0; i < nf; i++) { const j = (i + 1) % nf; dortgen(ayr, D3(b[i], 0.001), D3(b[j], 0.001), D3(a[j], 0.0102), D3(a[i], 0.0102), nn); } G('#aab5c0', M.KROM); for (let i = 0; i < nf; i++) uc3(ayr, { p: c, n: nn }, { p: D3(a[i], 0.0085), n: nn }, { p: D3(a[(i + 1) % nf], 0.0085), n: nn }); }
    G('#f08a12', M.LED, s > 0 ? K.SOL : K.SAG); { const L = aralik(-0.10, 0.12, 5).map((y) => { const e = (s > 0 ? -1 : 1) * hw * 1.045; return { p: W(e, y, -0.055), n: birim(fark(W(e, 0, -0.055), W(0, 0, -0.045))) }; }); seritYuz(ayr, L, 0.014, 0.0005, 0.003); }
    // boynuz kolu: ön üst köşeden çıkar, öne ve aşağı sarkar
    const kok = nokta(ONTAC, s * 1.12, 0.22, -0.02), ust = W(0, cy + hh - 0.03, -0.055), uz = s > 0 ? 0.10 : 0.20; const kol = [kok.p, kay(kok.p, kok.n, 0.07), [ara(kok.p[0], ust[0], 0.62) + s * 0.03, kok.p[1] + 0.055, ara(kok.p[2], ust[2], 0.62) + uz * 0.35], [ust[0] + s * 0.02, ara(kok.p[1], ust[1], 0.33), ust[2] + uz * 0.42], [ust[0] + s * 0.008, ara(kok.p[1], ust[1], 0.72), ust[2] + uz * 0.22], ust];
    G(SIYAH, [0.22, 0.1]); boruYol(ayr, kol, (q) => 0.060 - 0.020 * Math.sin(Math.min(1, q * 1.1) * HP) + 0.012 * Math.max(0, q - 0.85) / 0.15, az ? 10 : 22, az ? 7 : 12); G(KOYU, M.PLASTIK); torna(ayr, [[0.086, 0.012], [0.084, 0.030], [0.066, 0.040], [0.045, 0.042]], az ? 10 : 22, kok.p, kok.n);
    yanAynalar.push({ c: t.c.clone().addScaledVector(t.n, 0.0105), u: t.u, v: t.v, n: t.n, w: D.w, h: D.h, kose: D.kose, disbukey: D.disbukey });
  }

  // ============================ 7) ALT TAKIM ============================
  { G(ALTLIK, M.DOKULU); const xi = 0.605, taban = (x0, x1, z0, z1) => ayr.dortgen([x0, 0.345, z0], [x1, 0.345, z0], [x1, 0.345, z1], [x0, 0.345, z1], [0, -1, 0]); taban(-xi, xi, -6.36, 6.36); for (const s of ikiYan) for (const [a, b] of [[-6.30, ZA - 0.60], [ZA + 0.60, ZO - 0.60], [ZO + 0.60, 6.10]]) taban(...(s > 0 ? [xi, 1.252] : [-1.252, -xi]), a, b);
    const seg = az ? 6 : 14; G('#1d2023', [0.6, 0.4]); for (const [z, r] of [[ZO, 0.062], [ZA, 0.095]]) { ayr.boru([-0.62, 0.47, z], [0.62, 0.47, z], r, seg); for (const s of ikiYan) ayr.boru([s * 0.60, R, z], [s * (z > 0 ? 0.99 : 0.64), R, z], z > 0 ? 0.11 : 0.15, seg); }
    ayr.yKutu(0, 0.47, ZA, 0.42, 0.40, 0.44, 0.14, az ? 1 : 3); ayr.boru([0, 0.44, ZA], [0, 0.40, ZA - 1.4], 0.045, seg); G('#0b0c0d', M.LASTIK); for (const z of [ZO - 0.32, ZO + 0.32, ZA - 0.36, ZA + 0.36]) for (const s of ikiYan) torna(ayr, az ? [[0.12, -0.12], [0.12, 0.10]] : [[0.10, -0.13], [0.128, -0.10], [0.128, -0.05], [0.108, -0.03], [0.130, -0.005], [0.130, 0.045], [0.10, 0.08]], seg, [s * 0.44, 0.33, z], [0, 1, 0]);
    G('#25292d', [0.6, 0.3]); ayr.yKutu(0, 0.36, -5.1, 0.9, 0.20, 1.2, 0.05, 1); for (const z of [1.2, 1.9]) ayr.boru([-0.35, 0.31, z - 0.28], [-0.35, 0.31, z + 0.28], 0.10, seg); }

  // ============================ 8) TEKERLER ============================
  // dört teker tek InstancedMesh: ön ikisi A yüzü dışarı, arkadakiler ters takılı (çanak dışarı). Arkanın iç lastikleri ayrıntı ağında durur, yaylanınca köşeleri birlikte taşınır (ek çizim yok)
  const xD = 1.255 - YE, xI = xD - 0.335, yerler = [[xD, ZO, 1], [-xD, ZO, -1], [-xD, ZA, 1], [xD, ZA, -1]], TEMAS = [0, 1, 3, 2], uTek = { value: yerler.map(([, , w]) => new THREE.Vector4(0, 0, 1, w)) }, tekerM = tekerMalzemesi(uTek);
  const im = new THREE.InstancedMesh(tekerYigini(az).geometri({ sabit: true }), tekerM, 4), _m = new THREE.Matrix4(), onlar = [], tekerler = [], tekerNoktalari = [[xD, ZO], [-xD, ZO], [xD, ZA], [-xD, ZA]];
  for (const [ad, s] of [['icSol', 1], ['icSag', -1]]) oyna(ad, () => { const L = [[0.30, 0.112], [0.365, YE], [0.485, 0.130], [R, 0.095]]; G('#17181a', M.LASTIK); torna(ayr, [...L.map(([r, h]) => [r, -h]), ...L.reverse()], az ? 14 : 28, [s * xI, R, ZA], [1, 0, 0]); G('#0d0e0f', M.DOKULU); for (const q of [1, -1]) torna(ayr, [[0.30, 0.062], [0.28, 0], [0, 0.001]], az ? 14 : 28, [s * (xI + q * 0.05), R, ZA], [s * q, 0, 0]); });
  let icTeker = () => {}, tekerOfsetAyarla;
  im.name = 'otobus_tekerler'; im.frustumCulled = false; im.castShadow = !mobil; im.receiveShadow = true;
  tekerOfsetAyarla = (dy) => { yerler.forEach(([x, z], i) => im.setMatrixAt(i, _m.makeTranslation(x, R + (dy[TEMAS[i]] || 0), z))); im.instanceMatrix.needsUpdate = true; icTeker(dy); }; tekerOfsetAyarla([0, 0, 0, 0]); im.computeBoundingBox(); im.computeBoundingSphere(); grup.add(im);
  { const g0 = new THREE.BufferGeometry(), vekil = () => { const v = new THREE.Mesh(g0, tekerM); v.visible = false; v.userData.yaricap = R; return v; }; // dönme vekilleri: oyun döngüsü rotation yazar, gölgelendirici çizimde okur
    for (const x of [xD, -xD]) { const mil = new THREE.Group(), v = vekil(); mil.position.set(x, R, ZO); mil.add(v); grup.add(mil); onlar.push(mil); tekerler.push(v); } const v = vekil(); v.position.set(0, R, ZA); grup.add(v); tekerler.push(v);
    im.onBeforeRender = () => { const u = uTek.value; yerler.forEach(([, , w], i) => { u[i].x = i < 2 ? onlar[i].rotation.y : 0; u[i].y = w * (i < 2 ? tekerler[i] : tekerler[2]).rotation.x; }); }; }

  // ============================ 9) ÇİZİMLER ============================
  const boyaM = boyaMalzemesi(doku), ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.02, metalness: 0, depthWrite: false, side: THREE.DoubleSide }); camM.userData.outlineParameters = { visible: false }; camM.forceSinglePass = true; camM.onBeforeCompile = yerYansimasi; camM.customProgramCacheKey = () => 'rota-otobus-cam-v1';
  const ag = (ad, geo, mat, golge) => { const q = new THREE.Mesh(geo, mat); q.name = ad; q.castShadow = golge; q.receiveShadow = true; grup.add(q); return q; };
  const boyaMesh = ag('otobus_boya', bo.geometri(), boyaM, true), ayrMesh = ag('otobus_ayrinti', ayr.geometri(), ayrM, !mobil), camMesh = ag('otobus_cam', cam.geometri(), camM, false); camMesh.renderOrder = 2; camMesh.receiveShadow = false;
  // oynar parçalar: ilk hâlleri saklanır, açılınca yalnız o köşeler yazılır
  const aglar = [boyaMesh, ayrMesh, camMesh].map((q) => { const p = q.geometry.attributes.position, n = q.geometry.attributes.normal; q.geometry.boundingSphere.radius += 1.2; return { p, n }; }), ilk = {};
  for (const [ad, L] of Object.entries(oynak)) ilk[ad] = L.flatMap((D) => D.map(([i0, n], k) => ({ k, i0, n, P: aglar[k].p.array.slice(i0 * 3, (i0 + n) * 3), N: aglar[k].n.array.slice(i0 * 3, (i0 + n) * 3) })).filter((q) => q.n));
  function tasi(ad, f, doner) { for (const q of ilk[ad]) { const { p, n } = aglar[q.k]; f(q.P, p.array, q.N, n.array, q.i0 * 3, q.n * 3); for (const a of doner ? [p, n] : [p]) { if (!a.updateRanges.some((r) => r.start === q.i0 * 3)) a.addUpdateRange(q.i0 * 3, q.n * 3); a.needsUpdate = true; } } }
  const otele = (ad, dx, dy, dz) => tasi(ad, (P, p, N, n, o, L) => { for (let i = 0; i < L; i += 3) { p[o + i] = P[i] + dx; p[o + i + 1] = P[i + 1] + dy; p[o + i + 2] = P[i + 2] + dz; } });
  { const son = [0, 0]; icTeker = (dy) => [['icSol', 2], ['icSag', 3]].forEach(([ad, k], i) => { const y = dy[k] || 0; if (Math.abs(y - son[i]) > 0.003) { son[i] = y; otele(ad, 0, y, 0); } }); }
  const MX = -(yanYuz(1.186) - 0.012), MY = 1.186, don = (a) => { const c = Math.cos(a), s = Math.sin(a); tasi('bagaj', (P, p, N, n, o, L) => { for (let i = 0; i < L; i += 3) { const x = P[i] - MX, y = P[i + 1] - MY; p[o + i] = MX + c * x - s * y; p[o + i + 1] = MY + s * x + c * y; n[o + i] = c * N[i] - s * N[i + 1]; n[o + i + 1] = s * N[i] + c * N[i + 1]; } }, true); };

  const ic = otobusIcKur({ mobil, sade: false, grup, lamba, uSabit, hat: hat0, tur: 'otobus', yanAynalar }) ?? {};
  let sonKapi = 0, sonBagaj = 0;
  function kapiAc(t) { // önce dışarı, sonra gövde boyunca geriye
    const u = sinir(+t || 0, 0, 1); if (u === sonKapi) return; sonKapi = u; const x = -0.165 * yumusak(0, 0.32, u), z = -yumusak(0.18, 1, u); otele('on', x, 0, z * 0.985); otele('orta', x, 0, z * 0.80); ic.kapiDurum?.(u); ic.degis?.('kapi', u > 0);
  }
  function bagajAc(t) { const u = sinir(+t || 0, 0, 1); if (u === sonBagaj) return; sonBagaj = u; don(-1.60 * u * u * (3 - 2 * u)); ic.degis?.('bagaj', u > 0); }
  ortamBagla(boyaMesh, [[boyaM, 1.0], [ayrM, 1.0], [camM, 2.2], [tekerM, 1.0]]); // iç mekân kendi malzemelerini kendisi bağlar
  lamba.guncelle({});
  function lambalar(d = {}) { lamba.guncelle(d); ic.degis?.('far', d.far ?? 0); ic.degis?.('sinyal', d.sinyalYanik ? (d.sinyal === 2 ? 2 : -(d.sinyal || 0)) : 0); }
  const goz = new THREE.Vector3(...OLCU.GOZ);
  return {
    grup, tekerler, onlar, tekerNoktalari, tekerYaricap: R, R, tekerOfsetAyarla, direksiyon: ic.direksiyon, ibreler: ic.ibreler, kollariGuncelle: ic.kollariGuncelle, aynalar: ic.aynalar, koltuklar: ic.koltuklar ?? [], yolcuAyarla: ic.yolcuAyarla ?? (() => {}),
    kapi: { x: -1.63, z: (KO.z0 + KO.z1) / 2 }, kapiAc, bagajAc,
    kabinGoz: ic.kabinGoz ?? ((v) => v.copy(goz).applyMatrix4(grup.matrixWorld)),
    icGorunum(acik) { camM.opacity = acik ? 0.34 : 1; ic.icGorunum?.(acik); },
    farNoktalari, spot: { sonum: 1.5, kisa: 70, uzun: 130 }, stopNoktalari, lambalar, farlar(gece) { lambalar({ far: gece ? 1 : 0, ic: !!gece }); },
    renkAyarla(css) { if (css) doku.boya?.(css); }, plakaAyarla(p) { doku.plaka?.(String(p ?? '').toUpperCase().trim().slice(0, 12) || '04 AB 404'); },
    hatAyarla(ad) { const h = String(ad).toLocaleUpperCase('tr-TR').slice(0, 32); doku.hat?.(h); ic.degis?.('hat', h); },
    seferAyarla(b) { ic.degis?.('sefer', b ?? null); }, // orta ekrandaki sefer kartı: { durak, kalan (m), varis, kapasite, not } ya da null
    surusAyar: { ...bilgi?.surusAyar, tekerYaricap: R, aks: ZO - ZA, burun: 6.45, yariEn: 1.27 },
  };
}

// ───────────────────────────── hafif hâl ─────────────────────────────
// Peronda bekleyen firma otobüsü ({ ic: false, sade: true }): yüzeyler, kaplama, ölçü tam otobüsle aynı; camlar koyu, derz ve kapaklar yüzeye çizilen
// çizgi, iç mekân ve oynar parça yok, tekerler gövdeyle birleşik. 2 çizim.
function otobusSade(sec, bilgi) {
  const mobil = !!sec.mobil, n = (a, b) => (mobil ? a : b), grup = new THREE.Group(), bo = new Boya(), ayr = new Yigin(); grup.name = 'rota_agri_turizm'; ayr.ince = !mobil;
  const doku = kaplama(sec.renk ?? KREM, sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 AB 404', String(sec.hat ?? 'AĞRI - ANKARA'), mobil), lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(1.3, 1.0) };
  const G = (r, m, k) => ayr.ayar(r, m, k), KO = OLCU.KAPI_ON, KR = OLCU.KAPI_ORTA, YC = 3.388, KZ = OLCU.KOSE_Z, CAMR = ['#10181d', [0.035, 0.3]], SIY = [FIRIT, M.PARLAK_SIYAH], farNoktalari = [], stopNoktalari = [], OF = n(0.008, 0.005);
  const yuz = (F, us, vs, [r, m, k], ofs = 0) => { G(r, m, k); yama(ayr, F, us, vs, { ofs }); }, cizgi = (F, L, gen = 0.011, [r, m, k] = [FITIL, M.DOKULU], ofs = 0.0035) => { G(r, m, k); seritYuz(ayr, L.map(([u, v]) => nokta(F, u, v)), gen, ofs); };
  const ALT = n([0.29, 0.325, 0.42, 0.90, 1.186], [0.29, 0.306, 0.325, 0.36, 0.42, 0.60, 0.90, 1.10, 1.186]), UST = n([1.186, 1.29, 1.66, 1.765, 1.93, 2.022], [1.186, 1.207, 1.29, 1.45, 1.66, 1.735, 1.765, 1.805, 1.87, 1.93, 2.022]), CAMV = [2.022, 2.70, YC], TUM = [...ALT, ...UST.slice(1)];

  // yan yüzler
  for (const s of ikiYan) {
    const sag = s < 0, Y = YAN(s), son = sag ? KO.z0 : KZ, kn = n(10, 20), dikey = (z, V, ...k) => cizgi(Y, V.map((y) => [z, y]), ...k);
    yama(bo, Y, [AK, -3.92, -2.42, 2.84, 4.46, son], ALT, { uv: yanUv, delik: [kemerDelik(ZO, kn), kemerDelik(ZA, kn)] }); yama(bo, Y, [AK, YAZI.z0, YAZI.z1, ...(sag ? [son] : [])], UST, { uv: yanUv });
    yuz(Y, [AK, sag ? son : 4.80], CAMV, CAMR); yuz(Y, [AK, KZ], [3.375, 3.41], [FITIL, M.DOKULU], -0.010);
    cizgi(Y, [[AK, 2.050], [sag ? son : 4.80, 2.050]], 0.056, SIY, 0.002); cizgi(Y, [[AK, 3.352], [KZ, 3.352]], 0.072, SIY, 0.002); yuz(Y, [AK, OLCU.DIREK.at(-1)], CAMV, SIY, 0.0025);
    for (const z of OLCU.DIREK) { dikey(z, CAMV, 0.10, SIY, 0.003); dikey(z, CAMV, 0.009, [FITIL, M.DOKULU], 0.0055); }
    if (sag) { // kapalı kapılar
      yama(bo, Y, [KO.z0, KO.z1], arasi(ALT, 0.29, 0.952), { uv: yanUv }); yama(bo, Y, [KO.z1, KZ], arasi(TUM, 0.29, 1.345), { uv: yanUv }); const V = [0.952, 1.345, 1.70, 1.81, 2.70, YC]; yuz(Y, [KO.z0, KO.z1], V, CAMR); yuz(Y, [KO.z1, KZ], V.slice(1), SIY);
      for (const z of [KO.z0, KO.z1]) { dikey(z + (z < 5.5 ? 0.03 : -0.03), V, 0.055, SIY, 0.002); dikey(z, [...arasi(ALT, 0.29, 0.952), ...V.slice(1)], 0.012, undefined, 0.005); } cizgi(Y, [[KO.z0, 0.975], [KO.z1, 0.975]], 0.06, SIY, 0.002);
      const D = [KR.z0 + 0.05, KR.z1 - 0.05], K = arasi(TUM, 0.29, KR.ust); yuz(Y, D, [1.335, 1.66, 1.765, 1.945], CAMR, 0.004); for (const z of [KR.z0, KR.z1]) dikey(z, K); for (const z of D) dikey(z, [1.28, 1.66, 1.765, 2.0], 0.055, SIY, 0.0055); for (const y of [1.305, 1.975]) cizgi(Y, [[D[0], y], [D[1], y]], 0.06, SIY, 0.0055);
    } else { // şoför camı ve altındaki sac
      const zs = aralik(4.80, KZ, n(6, 14)); yama(bo, yanSerit(s, () => 1.186, soforCamAlt), zs, n([0, 0.55, 1], [0, 0.3, 0.6, 0.8, 1]), { uv: yanUv }); yuz(yanSerit(s, soforCamAlt, () => YC), zs, [0, 0.35, 1], CAMR);
      cizgi(Y, zs.map((z) => [z, soforCamAlt(z) + 0.026]), 0.055, SIY, 0.003); yuz(Y, [6.02, KZ], [1.345, 1.70, 1.81, 2.70, YC], SIY, 0.003); cizgi(Y, [[5.317, soforCamAlt(5.317) + 0.03], [5.317, 1.81], [5.317, 2.70], [5.317, 3.34]], 0.034, SIY, 0.004);
    }
    for (const z of [AK + 0.012, KZ - 0.012]) dikey(z, [0.30, 1.0, 2.0, YC], 0.05, [FITIL, M.DOKULU], -0.006); // köşe ek yerinin ardı
    // derzler, kilitler, yan işaret lambaları, motor panjuru
    cizgi(Y, [[AK, 1.186], [son, 1.186]], 0.014); for (const z of [-5.055, -3.925, -2.415, -0.685, 1.075, 2.835, 4.465]) dikey(z, ALT); dikey(-5.055, UST); dikey(4.80, UST);
    for (const z of [-4.86, -4.12, ...(sag ? [-0.32, 0.72, 1.44, 2.48, 4.78] : [-1.95, -1.12, -0.32, 0.72, 1.44, 2.48, 5.15])]) { cizgi(Y, [[z - 0.075, 1.07], [z + 0.075, 1.07]], 0.066, SIY); if (!mobil) cizgi(Y, [[z - 0.055, 1.072], [z + 0.03, 1.072]], 0.026, [METAL, M.SATEN], 0.008); }
    for (const z of [-5.56, -4.49, -1.09, 0.20, 1.95, 4.78]) { if (!mobil) cizgi(Y, [[z - 0.062, 0.44], [z + 0.062, 0.44]], 0.044, ['#101214', M.PLASTIK], 0.006); cizgi(Y, [[z - 0.055, 0.44], [z + 0.055, 0.44]], 0.032, ['#e8871a', M.LED, K.PLAKA], 0.010); }
    yuz(Y, [-6.15, -5.22], [0.46, 0.60, 0.90, 1.06], ['#08090a', M.DOKULU], 0.003); for (let i = 0, k = n(5, 9); i < k; i++) { const y = 0.46 + 0.6 * (i + 0.5) / k; cizgi(Y, [[-6.15, y], [-5.22, y]], 0.36 / k, ['#23272b', [0.5, 0.25]], 0.006); }
    if (!mobil) for (let i = 0; i < 6; i++) cizgi(Y, [[-4.98, 1.38 + i * 0.052], [-4.34, 1.38 + i * 0.052]], 0.020);
    // çamurluk: dudak, davlumbaz
    for (const z of [ZO, ZA]) {
      const L = [[z + 0.605, 0.292], ...Array.from({ length: kn + 1 }, (_, i) => [z + 0.605 * Math.cos(i / kn * PI), 0.53 + 0.605 * Math.sin(i / kn * PI)]), [z - 0.605, 0.292]].map(([a, b]) => nokta(Y, a, b)); G('#17191b', M.SIYAH); seritYuz(ayr, L, 0.050, 0.009);
      G(ALTLIK, M.DOKULU); const N = L.map(({ p }) => birim([0, -Math.max(p[1] - 0.53, -0.02), z - p[2]])), q = [s, 0, 0]; for (let i = 0; i + 1 < L.length; i++) { const a = L[i].p, b = L[i + 1].p, A = [s * 0.60, a[1], a[2]], B = [s * 0.60, b[1], b[2]]; uc3(ayr, { p: a, n: N[i] }, { p: b, n: N[i + 1] }, { p: B, n: N[i + 1] }); uc3(ayr, { p: a, n: N[i] }, { p: B, n: N[i + 1] }, { p: A, n: N[i] }); uc3(ayr, { p: [s * 0.60, 0.292, z], n: q }, { p: A, n: q }, { p: B, n: q }); }
    }
  }

  // ön yüz
  const TK = 62 * PI / 180, TH = [...aralik(-HP, -TK, n(5, 9)), ...aralik(-TK, TK, n(6, 14)).slice(1, -1), ...aralik(TK, HP, n(5, 9))], xDuz = (x, y) => tOf(x, y), T1 = Math.asin(OLCU.ON_CAM_X / 1.258) - 0.036, camY = n([1.445, 1.9, 2.5, 2.97, YC - 0.055], [1.445, 1.68, 2.05, 2.48, 2.97, 3.15, YC - 0.055]);
  yama(bo, ON, TH, n([0.29, 0.325, 0.42, 0.56, 0.796, 0.95, 1.10, 1.25, 1.345], [0.29, 0.306, 0.325, 0.42, 0.56, 0.68, 0.796, 0.87, 0.95, 1.10, 1.18, 1.25, 1.31, 1.345])); cizgi(ON, TH.map((t) => [t, 0.796]), 0.013, undefined, OF * 0.7);
  const orta = TH.filter((t) => Math.abs(t) < T1 - 0.02), CT = [-T1, ...orta, T1]; yuz(ON, TH, [1.345, 1.445], SIY); yuz(ON, TH, [YC - 0.055, YC], SIY); yuz(ON, TH, [3.375, 3.41], [FITIL, M.DOKULU], -0.010); yuz(ON, CT, camY, [CAMR[0], CAMR[1]]); for (const s of ikiYan) yuz(ON, [s * T1, ...TH.filter((t) => t * s > T1 + 0.01).sort((a, b) => (a - b) * s)], camY, SIY);
  { const T = OLCU.TABELA, tx = tOf(T.x, 3.127); yuz(ON, aralik(-tx * 1.04, tx * 1.04, n(6, 12)), [T.y0 - 0.03, T.y1 + 0.03], ['#070809', M.SIYAH], OF); yama(bo, ON, aralik(-tx, tx, n(6, 12)), [T.y0, T.y1], { ofs: OF + 0.004, uv: () => (q) => alanUv(ALAN.led, sinir((q.p[0] + T.x) / (2 * T.x), 0, 1), sinir((T.y1 - q.p[1]) / (T.y1 - T.y0), 0, 1)) }); }
  // farın sütunları gövdenin köşe sütunlarına oturur: yüzey kırığının altında kalmaz
  const farX = [...new Set([FX[0], 0.64, ...TH.filter((t) => t > 0.6).map((t) => 1.2745 * Math.sin(t)).filter((x) => x < FX[1] - 0.004), 0.98, FX[1]])].sort((a, b) => a - b);
  for (const s of ikiYan) {
    const uf = (x, y) => tOf(s * x, y), sin = s > 0 ? K.SOL : K.SAG, yol = (Y, x0, x1) => [x0, ...farX.filter((x) => x > x0 + 0.01 && x < x1 - 0.01), x1].map((x) => [uf(x, Y(x)), Y(x)]), mercek = (x, y, r, k, o) => { const q = nokta(ON, uf(x, y), y, o), yon = birim(kay(q.n, [0, 0, 1], 0.8)), ns = n(7, 12); G('#c7ced3', M.KROM); torna(ayr, [[r * 1.12, 0], [r * 0.72, 0.006]], ns, q.p, yon); G('#8fa6b6', [0.04, 0.45], k); torna(ayr, [[r * 0.72, 0.006], [r * 0.4, 0.013], [0, 0.015]].slice(n(1, 0)).map((q2, i) => (i || !mobil ? q2 : [r * 0.72, 0.006])), ns, q.p, yon); };
    yuz(seritF(ON, uf, FAR_A, FAR_U), farX, [0, 0.5, 1], ['#171b1f', [0.08, 0.3]], OF); cizgi(ON, yol((x) => FAR_U(x) - 0.013, 0.485, 1.240), 0.013, ['#eef6ff', M.LED, K.GUNDUZ], OF + 0.005); cizgi(ON, yol((x) => FAR_U(x) - 0.030, 0.86, 1.222), 0.011, ['#f08a12', M.LED, sin], OF + 0.005);
    for (const [x, r] of [[0.70, 0.030], [0.845, 0.035], [0.985, 0.037], [1.115, 0.033]]) mercek(x, ara(FAR_A(x), FAR_U(x), 0.38), r, K.FAR, OF + 0.002);
    yuz(seritF(ON, uf, SIS_A, SIS_U), aralik(SX[0], SX[1], n(3, 6)), [0, 0.5, 1], ['#0b0c0e', M.SIYAH], OF); mercek(0.93, 0.455, 0.045, K.FAR, OF + 0.002); mercek(1.06, 0.455, 0.034, K.GUNDUZ, OF + 0.002); farNoktalari.push({ x: s * 0.88, y: 0.95, z: 6.47 });
    // silecek
    const q = (x, y, o) => nokta(ON, tOf(s * x, y), y, o).p; G('#111315', M.SIYAH); boruYol(ayr, [q(1.02, 1.352, 0.022), q(0.90, 1.395, 0.050), q(0.70, 1.462, 0.052), q(0.505, 1.510, 0.036)], 0.012, n(4, 6), n(3, 4)); boruYol(ayr, aralik(0.05, 0.96, 5).map((x) => q(x, 1.480 + 0.030 * Math.sin((x - 0.05) / 0.91 * PI), 0.018)), 0.010, n(5, 7), n(3, 4));
  }
  { const izg = (x) => IZG_U(Math.abs(x)), F = seritF(ON, xDuz, IZG_A, izg), hat = (Y, a, b, k) => aralik(a, b, k).map((x) => [xDuz(x, Y), Y]); yuz(F, aralik(-IX, IX, n(8, 14)), [0, 0.5, 1], ['#08090a', M.DOKULU], OF); const k = n(3, 5); for (let i = 0; i < k; i++) { const y = 0.345 + 0.205 * (i + 0.6) / k, xe = y > 0.51 ? 0.63 - (y - 0.51) * 3.2 : 0.685; cizgi(ON, hat(y, -xe, xe, n(6, 12)), 0.018, ['#24282c', [0.45, 0.35]], OF + 0.006); }
    cizgi(ON, hat(0.892, -0.452, 0.452, n(6, 12)), 0.036, SIY, OF); cizgi(ON, hat(0.892, -0.452, 0.452, n(6, 12)), 0.006, ['#d5dadd', M.KROM], OF + 0.004); cizgi(ON, hat(1.092, -0.165, 0.165, 4), 0.006, ['#d5dadd', M.KROM], OF);
    const nz = (x, y, o) => nokta(ON, xDuz(x, y), y, o).p; for (const [x, w, h, g] of [[-0.035, 0.115, 0.125, 0.75], [0.098, 0.066, 0.070, 0.9]]) for (const s of ikiYan) { const m = birim([s * g, 0.15, 1]); G(s > 0 ? '#eceff1' : '#aeb6bc', M.KROM); uc3(ayr, { p: nz(x + 0.004, 1.105 + h, OF + 0.008), n: m }, { p: nz(x + s * w, 1.105, OF), n: m }, { p: nz(x + 0.012, 1.105, OF + 0.010), n: m }); } }
  // plakalar (önde, arkada)
  for (const [d, z, y] of [[1, 6.490, 0.685], [-1, -6.502, 0.64]]) { G('#15171a', M.PLASTIK); ayr.kutu(-0.278, 0.278, y - 0.068, y + 0.068, z - 0.010, z + 0.010); const zz = z + d * 0.0125; dortgen(bo, [-0.26, y - 0.055, zz], [0.26, y - 0.055, zz], [0.26, y + 0.055, zz], [-0.26, y + 0.055, zz], [0, 0, d], [[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) => alanUv(ALAN.plaka, d > 0 ? u : 1 - u, v))); }

  // arka yüz
  { const tY = tOf(ARKA_YAZI.x, 1.63), tL = Math.asin(0.93 / 1.27), TA = [...aralik(-HP, -TK, n(5, 9)), -tL, -tY, 0, tY, tL, ...aralik(TK, HP, n(5, 9))], hat = (Y, a, b, k) => aralik(a, b, k).map((x) => [tOf(x, Y), Y]);
    yama(bo, ARKA, TA, n([0.29, 0.33, 0.42, 0.56, 0.75, 1.2, 1.52, 1.79, 1.94], [0.29, 0.306, 0.33, 0.42, 0.56, 0.75, 0.93, 1.2, 1.38, 1.52, 1.79, 1.94]), { uv: arkaUv }); cizgi(ARKA, TA.map((t) => [t, 0.75]), 0.013, undefined, OF * 0.7); yuz(ARKA, TA, [1.94, 2.60, 3.20, YC], SIY); yuz(ARKA, TA, [3.375, 3.41], [FITIL, M.DOKULU], -0.010);
    const t = tOf(0.98, 2.6), W = aralik(-t, t, n(4, 8)); yuz(ARKA, W, [2.09, 2.6, 3.2], ['#0d1418', [0.035, 0.3]], OF); cizgi(ARKA, [...W.map((a) => [a, 2.09]), ...[...W].reverse().map((a) => [a, 3.2]), [W[0], 2.09]], 0.012, [FITIL, M.LASTIK], OF + 0.002);
    yuz(ARKA, aralik(-tOf(0.70, 1.1), tOf(0.70, 1.1), 4), [0.86, 1.12, 1.38], ['#08090a', M.DOKULU], 0.006); for (let i = 0, k = n(5, 9); i < k; i++) cizgi(ARKA, hat(0.86 + 0.52 * (i + 0.5) / k, -0.70, 0.70, 4), 0.30 / k, ['#23272b', [0.5, 0.25]], 0.010);
    cizgi(ARKA, hat(3.30, -0.36, 0.36, 4), 0.052, ['#141619', M.PLASTIK], OF); cizgi(ARKA, hat(3.30, -0.36, 0.36, 4), 0.022, ['#c00f1b', M.LED, K.STOP], OF + 0.006); cizgi(ARKA, hat(0.365, -0.62, 0.62, 4), 0.10, ['#17191c', M.PLASTIK], OF);
    for (const s of ikiYan) { const kol = [...TA.filter((t) => t > TK - 0.01 && t < STOP_T - 0.02), STOP_T], KS = kol.length, F = { f: (u, y) => { const i = Math.min(KS - 1, Math.max(0, Math.floor(u))), a = i ? kol[i - 1] : tOf(STOP_X(y), y); return ARKA.f(s * ara(a, kol[i], u - i), y); }, e: [0.02, 0.006], s: [0, KS, 0.3, 3.3], bak: ARKA.bak }, sut = (a, b) => [a, ...aralik(1, KS - 1, KS - 2).filter((u) => u > a + 0.05 && u < b - 0.05), b], sin = s > 0 ? K.SOL : K.SAG, blok = (a, b, r, k, m) => { for (let i = 0; i < m; i++) yuz(F, sut(0.35, KS - 1), [ara(a, b, i / m), ara(a, b, (i + 0.78) / m)], [r, M.LED, k], OF + 0.004); };
      yuz(F, sut(0, KS), aralik(SY[0], SY[1], n(4, 8)), ['#2a0a0d', [0.10, 0.2]], OF); cizgi(F, [...sut(0.4, KS - 1).map((u) => [u, 1.728]), [KS - 0.55, 1.66], [KS - 0.5, 1.36], [KS - 0.55, 1.06], ...sut(0.4, KS - 1).reverse().map((u) => [u, 0.972])], 0.028, ['#d4121e', M.LED, K.STOP], OF + 0.006);
      blok(1.36, 1.675, '#c4101b', K.STOP, n(3, 5)); blok(1.185, 1.335, '#f0890f', sin, n(2, 4)); blok(1.03, 1.155, '#dfe7ec', K.GERI, n(1, 3)); stopNoktalari.push({ x: s * 1.12, y: 1.42, z: -6.47 }); cizgi(ARKA, [[tOf(s * 0.80, 0.5), 0.5], [tOf(s * 1.02, 0.5), 0.5]], 0.045, ['#8d0f14', [0.25, 0.1]], OF);
      G('#1a1d20', M.PLASTIK); ayr.kutu(s * 0.17 - 0.035, s * 0.17 + 0.035, 0.711, 0.733, -6.5325, -6.4975); for (const [Z, x, b, r] of [[ARKATAC, 1.0, 0.30, '#a30f16'], [ONTAC, 0.85, 0.36, '#e9a63c']]) { const o = nokta(Z, s * x, b, 0.002).p; G(r, M.LED, K.PLAKA); ayr.kutu(o[0] - 0.045, o[0] + 0.045, o[1] - 0.013, o[1] + 0.013, o[2] - 0.018, o[2] + 0.018); }
    } }

  // tavan, klima, kapaklar, anten
  { const A = n([-1, -0.86, -0.72, -0.5, 0, 0.5, 0.72, 0.86, 1], [...aralik(-1, -0.5, 6), 0, ...aralik(0.5, 1, 6)]), B = aralik(0, 1, n(3, 6)), AT = A.map((a) => a * HP), nc = n(1, 3), np = n(1, 3), tum = (h, ...a) => tumsekYaz(h, ...a, nc, np); yama(bo, TAVAN, A, [0, 1]); yama(bo, ONTAC, AT, B); yama(bo, ARKATAC, AT, B);
    tum(bo, 0, 3.60, -1.30, 0.90, 1.85, 0.205, 0.22, 0.075); for (const z of [-2.45, -1.70, -0.90, -0.15]) { G('#0c0d0f', M.DOKULU); torna(ayr, [[0.30, 0.004], [0, 0.004]], n(8, 14), [0, 3.805, z], [0, 1, 0]); G('#2b2f33', M.PLASTIK); torna(ayr, [[0.32, 0], [0.306, 0.013]], n(8, 14), [0, 3.805, z], [0, 1, 0]); }
    for (const z of [2.35, -4.75]) { G('#d8d6cf', [0.4, 0]); tum(ayr, 0, 3.64, z, 0.42, 0.36, 0.045, 0.07, 0.014); G('#1a2024', [0.12, 0.1]); tum(ayr, 0, 3.66, z, 0.36, 0.30, 0.055, 0.06, 0.022); } G('#cfd2d2', [0.4, 0]); tum(ayr, 0, 3.64, 4.05, 0.16, 0.16, 0.085, 0.13, 0.05); G('#141619', M.PLASTIK); tum(ayr, 0.42, 3.63, 4.55, 0.055, 0.10, 0.075, 0.04, 0.035); boruYol(ayr, [[-0.42, 3.645, 4.55], [-0.42, 3.70, 4.53], [-0.42, 3.92, 4.36]], 0.005, 4, 3); }

  // aynalar: kap, cam, işaret şeridi, boynuz kolu
  for (const [ad, s] of [['sol', 1], ['sag', -1]]) {
    const D = OLCU.AYNA, t = aynaTabani(D[ad], OLCU.GOZ, [s * 0.16, -0.045, -1]), m = new THREE.Matrix4().makeBasis(t.u, t.v, t.n).setPosition(t.c), W = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), nn = t.n.toArray(), us = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e);
    const hw = D.w / 2 + 0.020, hh = 0.283, cy = -0.066, nf = n(12, 20), FS = aralik(0, 2 * PI, nf), cev = (f, k) => [hw * k * us(Math.cos(f), D.kose), cy + hh * (1 - (1 - k) * 0.55) * us(Math.sin(f), D.kose)], pr = n([[0.008, 1.0], [-0.035, 1.055], [-0.118, 0.90], [-0.157, 0.0001]], [[0.008, 1.0], [-0.035, 1.055], [-0.080, 1.02], [-0.118, 0.90], [-0.143, 0.66], [-0.157, 0.0001]]), son = pr.length - 1;
    const F = { f: (f, i) => { const j = Math.min(son - 1, Math.max(0, Math.floor(i))), q = i - j, [x, y] = cev(f, ara(pr[j][1], pr[j + 1][1], q)); return W(x, y, ara(pr[j][0], pr[j + 1][0], q)); }, e: [0.02, 0.25], s: [-9, 9, 0, son], bak: () => W(0, cy, -0.045) }; G(...SIY); yama(ayr, F, FS, [0, 1]); yama(bo, F, FS, aralik(1, son, son - 1));
    for (const [r, m2, k, z] of [['#0c0d0f', M.DOKULU, 1, 0.006], ['#aab5c0', M.KROM, 0.86, 0.0085]]) { G(r, m2); for (let i = 0; i < nf; i++) { const a = cev(FS[i], 1), b = cev(FS[i + 1], 1), c = [a, b, [0, cy]].map(([x, y]) => ({ p: W(x * k, cy + (y - cy) * k, z), n: nn })); uc3(ayr, ...c); } }
    G('#f08a12', M.LED, s > 0 ? K.SOL : K.SAG); seritYuz(ayr, [-0.10, 0.12].map((y) => { const e = (s > 0 ? -1 : 1) * hw * 1.045; return { p: W(e, y, -0.055), n: birim(fark(W(e, 0, -0.055), W(0, 0, -0.045))) }; }), 0.014, 0.004);
    const kok = nokta(ONTAC, s * 1.12, 0.22, -0.02), ust = W(0, cy + hh - 0.03, -0.055), uz = s > 0 ? 0.10 : 0.20; G(SIYAH, [0.22, 0.1]); boruYol(ayr, [kok.p, kay(kok.p, kok.n, 0.07), [ara(kok.p[0], ust[0], 0.62) + s * 0.03, kok.p[1] + 0.055, ara(kok.p[2], ust[2], 0.62) + uz * 0.35], [ust[0] + s * 0.02, ara(kok.p[1], ust[1], 0.33), ust[2] + uz * 0.42], [ust[0] + s * 0.008, ara(kok.p[1], ust[1], 0.72), ust[2] + uz * 0.22], ust], (q) => 0.060 - 0.020 * Math.sin(Math.min(1, q * 1.1) * HP) + 0.012 * Math.max(0, q - 0.85) / 0.15, n(8, 12), n(5, 7));
  }

  // alt yüz ve dingiller
  { G(ALTLIK, M.DOKULU); const taban = (x0, x1, z0, z1) => ayr.dortgen([x0, 0.345, z0], [x1, 0.345, z0], [x1, 0.345, z1], [x0, 0.345, z1], [0, -1, 0]); taban(-0.605, 0.605, -6.36, 6.36); for (const s of ikiYan) for (const [a, b] of [[-6.30, ZA - 0.60], [ZA + 0.60, ZO - 0.60], [ZO + 0.60, 6.10]]) taban(...(s > 0 ? [0.605, 1.252] : [-1.252, -0.605]), a, b); G('#1d2023', [0.6, 0.4]); for (const z of [ZO, ZA]) ayr.boru([-0.99, 0.47, z], [0.99, 0.47, z], 0.08, n(4, 8)); }

  // tekerler: lastik, jant, göbek, bijonlar; arkada derin çanak ve iç teker (dönmez)
  const xD = 1.255 - YE, seg = n(14, 24), PAR = [0.17, 0.95], SAT = [0.30, 0.88], tekerNoktalari = [[xD, ZO], [-xD, ZO], [xD, ZA], [-xD, ZA]];
  for (const [x, z] of tekerNoktalari) { const o = [x, R, z], e = [Math.sign(x), 0, 0], don = (L, r, m, sg = seg) => { G(r, m); torna(ayr, L, sg, o, e); }; don(n([[0.45, -0.142], [R, -0.095], [R, 0.095], [0.44, 0.143], [0.365, YE], [0.29, 0.112]], [[0.40, -0.145], [0.485, -0.130], [R, -0.095], [R, 0.095], [0.485, 0.130], [0.44, 0.143], [0.365, YE], [0.312, 0.137], [0.29, 0.112]]), '#1a1b1d', M.LASTIK);
    const on = z > 0, delikli = (r0, h, m, yy) => { G('#0a0b0c', M.DOKULU); for (let i = 0; i < 10; i++) { const b = (i + 0.5) / 10 * 2 * PI, k = n(4, 6), p = (q) => ({ p: [x + e[0] * h, R + Math.cos(b) * r0 + Math.cos(q) * m, z + Math.sin(b) * r0 + Math.sin(q) * m], n: birim([e[0], Math.cos(b) * yy, Math.sin(b) * yy]) }); for (let j = 1; j < k - 1; j++) uc3(ayr, p(0), p(j / k * 2 * PI), p((j + 1) / k * 2 * PI)); } };
    if (on) { don([[0.291, 0.106], [0.3035, 0.130], [0.281, 0.117], [0.262, 0.088], [0.222, 0.108], [0.178, 0.132], [0.135, 0.133]].slice(n(1, 0)), '#d9dcdf', PAR); don([[0.141, 0.130], [0.141, 0.158], [0.110, 0.172], [0.101, 0.186], [0, 0.188]], '#c8cdd1', SAT, n(8, 14)); delikli(0.2235, 0.1115, 0.027, 0.2); }
    else { don([[0.302, 0.121], [0.3035, 0.129], [0.281, 0.117], [0.256, 0.050], [0.250, -0.060], [0.222, -0.092], [0.143, -0.112], [0.138, 0.008]].slice(n(1, 0)), '#cfd3d6', SAT); don([[0.139, 0.008], [0.134, 0.022], [0.092, 0.026], [0.086, 0.044], [0, 0.046]], '#aeb4b8', SAT, n(8, 14)); if (!mobil) delikli(0.2235, -0.086, 0.027, 0); G('#17181a', M.LASTIK); torna(ayr, [[0.36, -YE], [R, -0.095], [R, 0.095], [0.36, YE]], n(8, 16), [x - e[0] * 0.335, R, z], e); }
    if (!mobil) { G('#b7bcc0', [0.24, 0.92]); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; torna(ayr, [[0.0165, 0], [0, 0.036]], 5, [x + e[0] * (on ? 0.131 : -0.110), R + Math.cos(a) * 0.1675, z + Math.sin(a) * 0.1675], e); } } }

  const boyaM = boyaMalzemesi(doku), ayrM = ayrintiMalzemesi(lamba.uL, uSabit), ag = (ad, geo, mat, golge) => { const q = new THREE.Mesh(geo, mat); q.name = ad; q.castShadow = golge; q.receiveShadow = true; grup.add(q); return q; };
  ag('otobus_ayrinti', ayr.geometri(), ayrM, !mobil); ortamBagla(ag('otobus_boya', bo.geometri(), boyaM, true), [[boyaM, 1.0], [ayrM, 1.0]]); lamba.guncelle({});
  const bos = () => {}, lambalar = (d = {}) => lamba.guncelle(d);
  return { grup, tekerler: [], onlar: [], tekerNoktalari, tekerYaricap: R, R, kapi: { x: -1.63, z: (KO.z0 + KO.z1) / 2 }, koltuklar: [], kapiAc: bos, bagajAc: bos, yolcuAyarla: bos, tekerOfsetAyarla: bos, icGorunum: bos, farNoktalari, stopNoktalari, lambalar, farlar(gece) { lambalar({ far: gece ? 1 : 0 }); },
    renkAyarla(css) { if (css) doku.boya?.(css); }, plakaAyarla(p) { doku.plaka?.(String(p ?? '').toUpperCase().trim().slice(0, 12) || '04 AB 404'); }, hatAyarla(ad) { doku.hat?.(String(ad).toLocaleUpperCase('tr-TR').slice(0, 32)); },
    surusAyar: { ...bilgi?.surusAyar, tekerYaricap: R, aks: ZO - ZA, burun: 6.45, yariEn: 1.27 } };
}
