// Tutak'ın girişi: çevre yolundaki göbekli kavşak (Ağrı – Patnos bölünmüş yolu × Karayazı yolu × kasaba yolu). Kodla çizim.
//   GIRIS_YER | girisVeri(sehir): dunyaKur'dan önce (kavşak asfaltı, refüj fidanları) | girisBos(x, z) | girisKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Yer: göbek, döşeli geniş refüj, kırmızı fidan yuvaları, köprülü levha, dört yön levhası ve lambalar uydudan (2023-04-19).
// Tahmin: levhaların yüksekliği ve yazı düzeni (yazılar haritadaki yol adlarından: Ağrı, Patnos, Van, Karayazı), fidanların türü, ilçe adı levhasının yeri.
import * as THREE from './lib/three.module.js';
import { bolumKur, sirala, uz, ara, cift, bir, icinde, tutakMi, duvarAyikla, SOGUK } from './tutak-ortak.js';

const PAY = 0.5, UST = [0, 1, 0], GRI = '#9aa1a3', DOSE = ['#8d9388', '#8a9085', '#90968b'], BANT = '#d6d1c3', KIRMIZI = '#8e4a3c';
const G = [-1737.2, 891.8], GR = 10.2, KUZEY_SON = 869, GUNEY_BAS = 913.6, DAR = 7.7; // göbek; refüjün kavşaktaki iki ucu; bundan dar yeri dar-refuj.js çizer
const FIDAN_Z = [763, 777.5, 790.5, 803, 815.5, 827.5, 840.5, 852.5, 928, 941, 954, 967, 980]; // 940'ın güneyi aynı aralıkla: tahmin
let BATI = [[-1741, 779.4], [-1747.3, 848.2], [-1750.9, 880.1], [-1754.2, 908.6], [-1734.1, 1055.1]], DOGU = [[-1716.1, 729.4], [-1719.1, 873.1], [-1719.5, 905.3], [-1721.2, 1038.2]], YG = 8.5; // iki kolun ekseni; girisVeri haritadan alır
const LAMBA = [[-1715.2, 892, [-1, 0]], [-1702.6, 860.2, [-0.65, -0.76]], [-1770, 921.8, [-0.6, -0.8]], [-1780.9, 935.6, [-0.6, -0.8]]];
// d: sürücünün gidiş yönü, p: direk, yan: levhanın direğe göre tarafı (+ sağ), h: yazı gözleri (üstten alta)
const LEVHA = [{ p: [-1728.7, 862.6], d: [0, -1], yan: 1, h: [4, 3], w: 3.6 }, { p: [-1746.3, 918], d: [0, 1], yan: 1, h: [1], w: 4.6 }, { p: [-1763.6, 902.2], d: [0.72, -0.69], yan: -0.5, h: [5, 6, 7], w: 3.6 }, { p: [-1700.6, 831.6], d: [-0.66, 0.75], yan: -0.5, h: [10, 8, 9], w: 3.6 }];
const ADLEVHA = { p: [-1653.5, 803.5], d: [0.57, -0.82] }, KOPRU_Z = 651;
export const GIRIS_YER = [{ x: -1737, z: 880, r: 130 }, { x: -1734, z: 700, r: 90 }];
const xAt = (L, z) => { for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]]; if (z >= a[1] && z <= b[1] && b[1] > a[1]) { const t = (z - a[1]) / (b[1] - a[1]), l = uz(a, b); return { x: a[0] + (b[0] - a[0]) * t, k: l / (b[1] - a[1]) }; } } return null; };
const kenar = (z) => { const a = xAt(BATI, z), b = xAt(DOGU, z); return a && b ? [a.x + (YG / 2) * a.k + 0.15, b.x - (YG / 2) * b.k - 0.15] : null; }; // refüjün batı ve doğu kıyısı
const refujde = (x, z, pay = 0) => { if (z > KUZEY_SON + pay && z < GUNEY_BAS - pay) return false; const k = z > 690 && z < 1060 ? kenar(z) : null; return !!k && k[1] - k[0] > DAR && x > k[0] - pay && x < k[1] + pay; };
export const girisBos = (x, z) => x > -1810 && x < -1645 && z > 690 && z < 1060 && (refujde(x, z) || (x > -1748 && x < -1722 && z > KUZEY_SON - 1 && z < GUNEY_BAS + 1) || icinde(x, z, [[-1798, 936], [-1757, 896], [-1756, 911]]) || icinde(x, z, [[-1716, 845], [-1696, 834], [-1700, 850], [-1715, 868]]) || [...LEVHA, ADLEVHA].some((L) => uz([x, z], L.p) < 2) || LAMBA.some((l) => uz([x, z], l) < 1.5));

export function girisVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakGiris) return 0;
  for (const y of sehir.yollar) if (y.s === 'tas') y.s = 'ana'; // çarşı caddesinin batı kolu: haritada (OSM) parke taşı, oyunda parke yol dokusu yok; doğu koluyla aynı asfalt çizilir
  const kol = (q) => sehir.yollar.filter((y) => y.ty && !y.k && y.s === 'ana' && /Hamur|Patnos/.test(y.ad ?? '') && [y.p.slice(0, 2), y.p.slice(-2)].some((u) => uz(u, q) < 3)).flatMap((y) => cift(y.p)).filter((u) => u[1] > 450 && u[1] < 1500).sort((a, b) => a[1] - b[1]).filter((u, k, L) => !k || uz(u, L[k - 1]) > 0.5);
  const b = kol([-1754.2, 908.6]), d = kol([-1719.1, 873.1]); if (b.length > 4) BATI = b; if (d.length > 4) DOGU = d;
  // göbeğin çevresi ve kollar arasındaki üçgenler asfalt
  (sehir.yolDolgu ??= []).push(...[[23, [-1748.9, 890.5, -1723.1, 890.5]], [5, [-1746.9, 871.4, -1723.1, 871.4]], [5.4, [-1748.9, 911.2, -1723.1, 911.2]], [8, [-1792, 929, -1757, 902.5]], [12, [-1715.5, 852.6, -1695, 842.6]]].map(([g, p]) => ({ s: 'ana', g, p, ty: 1, dolgu: 1 })));
  duvarAyikla(sehir, girisBos); (sehir.mahalleAgac ??= []).push(...fidanlar().map(([x, z], i) => [bir(x), bir(z), 1, bir(3 + (i % 3) * 0.3)])); sehir.tutakGiris = true; return 1;
}
const fidanlar = () => [...FIDAN_Z.map((z) => { const k = kenar(z); return k && refujde((k[0] + k[1]) / 2, z) ? [(k[0] + k[1]) / 2, z] : null; }).filter(Boolean), G];

let yolY = null; const yuzler = [];
function refujCiz(B) {
  const u = PAY + 0.17, q = (x, z, h = u) => [x, B.Y(x, z) + h, z], ad = B.mobil ? 9 : 2.6, m = B.mobil ? 2 : 6, BE = 0.75;
  for (const [z0, z1] of [[700, KUZEY_SON], [GUNEY_BAS, 1050]]) {
    const Z = []; for (let z = z0; z < z1; z += ad) Z.push(z); Z.push(z1); let ilk = true;
    for (let i = 1; i < Z.length; i++) { const a = Z[i - 1], b = Z[i], k = kenar(a), l = kenar(b); if (!k || !l || k[1] - k[0] <= DAR || l[1] - l[0] <= DAR) continue; const X = (K, t) => K[0] + (K[1] - K[0]) * t, t0 = BE / (k[1] - k[0]), t1 = BE / (l[1] - l[0]);
      for (const [s, o] of [[0, -1], [1, 1]]) { const e = [o, 0, 0]; B.A.cok([q(k[s], a, PAY - 0.5), q(l[s], b, PAY - 0.5), q(l[s], b), q(k[s], a)], '#bfb9ab', e); B.A.cok([q(k[s], a), q(l[s], b), q(X(l, s ? 1 - t1 : t1), b), q(X(k, s ? 1 - t0 : t0), a)], BANT, UST); }
      for (let j = 0; j < m; j++) { const f = (t, j2) => t + ((1 - 2 * t) * j2) / m; B.A.cok([q(X(k, f(t0, j)), a), q(X(l, f(t1, j)), b), q(X(l, f(t1, j + 1)), b), q(X(k, f(t0, j + 1)), a)], DOSE[(i * 7 + j * 5 + ((i * j) % 3)) % 3], UST); }
      const uc = (K, z, o) => { for (let j = 0; j < m; j++) { const x0 = X(K, j / m), x1 = X(K, (j + 1) / m); B.A.cok([q(x0, z, PAY - 0.5), q(x1, z, PAY - 0.5), q(x1, z), q(x0, z)], '#bfb9ab', [0, 0, o]); B.A.cok([q(x0, z, u + 0.01), q(x1, z, u + 0.01), q(x1, z - o * BE, u + 0.01), q(x0, z - o * BE, u + 0.01)], BANT, UST); } }; if (ilk) { uc(k, a, -1); ilk = false; } if (b === KUZEY_SON) uc(l, b, 1); } }
  // göbek
  const n = B.mobil ? 18 : 44, h = (r, y) => sirala(n, (i) => { const t = (i / n) * 2 * Math.PI, x = G[0] + r * Math.cos(t), z = G[1] + r * Math.sin(t); return q(x, z, y); }), K = [h(GR, PAY - 0.4), h(GR, u), h(GR - 0.9, u), h(GR * 0.5, u), h(0, u)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = ((i + 0.5) / n) * 2 * Math.PI; B.A.cok([K[0][i], K[0][j], K[1][j], K[1][i]], '#bfb9ab', [Math.cos(t), 0, Math.sin(t)]); B.A.cok([K[1][i], K[1][j], K[2][j], K[2][i]], BANT, UST); B.A.cok([K[2][i], K[2][j], K[3][j], K[3][i]], DOSE[(i * 7) % 3], UST); B.A.cok([K[3][i], K[3][j], K[4][i]], DOSE[(i * 5 + 1) % 3], UST); }
  for (const [x, z] of fidanlar()) { const r = B.mobil ? 8 : 14, c = sirala(r, (i) => q(x + 1.25 * Math.cos((i / r) * 2 * Math.PI), z + 1.25 * Math.sin((i / r) * 2 * Math.PI), u + 0.025)); B.A.cok(c, KIRMIZI, UST); }
  const f = (x, z) => (refujde(x, z) || uz([x, z], G) < GR ? B.Y(x, z) + u : null); f.yer = [G]; for (let z = 700; z < 1050; z += 8) { const k = kenar(z); if (k && refujde((k[0] + k[1]) / 2, z)) f.yer.push([(k[0] + k[1]) / 2, z]); } B.yuru.push(f);
  // taranmış üçgenler: eğik beyaz çizgiler
  const cz = (a, b, en, d) => { const l = uz(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = [-t[1], t[0]], w = 0.22, k = (x, z) => [x, yolY(x, z) + 0.035, z]; for (let e = 0; e <= l; e += d) { const o = ara(a, b, e / l), v = (i, j) => k(o[0] + t[0] * (i * w + j * en * 0.5) + s[0] * j * en * 0.5, o[1] + t[1] * (i * w + j * en * 0.5) + s[1] * j * en * 0.5); B.A.cok([v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)], '#eceae2', UST); } }, sk = B.mobil ? 5 : 2.2;
  cz([-1796, 932.4], [-1777, 916.4], 1.7, sk); cz([-1776, 914], [-1762.5, 903.5], 1.1, sk); cz([-1773, 915], [-1759, 908.6], 1.1, sk); cz([-1713.6, 851], [-1706.5, 853.5], 2.6, sk); cz([-1714, 868], [-1706.5, 859.5], 1.1, sk);
}
const saga = (d) => [-d[1], d[0]];
function yuzEkle(M, R, d, w, h, y, no) { // sürücünün gördüğü yüz: sol alt, sağ alt, sağ üst, sol üst
  const q = (s, t) => [M[0] + (R[0] * s * w) / 2 - d[0] * 0.06, y + (t * h) / 2, M[1] + (R[1] * s * w) / 2 - d[1] * 0.06]; yuzler.push({ no, k: [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], n: [-d[0], 0, -d[1]] });
}
function levhaCiz(B) {
  const m = B.mobil ? 5 : 9, birim = (d) => { const l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  for (const L of LEVHA) { const d = birim(L.d), R = saga(d), y0 = yolY(...L.p), h = 1.5, U = y0 + 5.3 + L.h.length * (h + 0.08), c = L.yan === 1 ? L.w / 2 + 0.5 : 0; B.boru([L.p[0], y0 - 1, L.p[1]], [L.p[0], U + 0.1, L.p[1]], 0.16, GRI, { r2: 0.12, m, uc: true, G: B.M }); B.engel.push([...L.p, L.p[0] + 0.01, L.p[1], 0.28]); B.kutu(...L.p, 0.45, 0.45, y0 - 0.8, y0 + 0.28, '#b9b4a8', { U: R });
    L.h.forEach((no, i) => { const y = U - h / 2 - i * (h + 0.08), M = [L.p[0] + R[0] * c - d[0] * 0.22, L.p[1] + R[1] * c - d[1] * 0.22]; B.kutu(...M, L.w / 2, 0.04, y - h / 2, y + h / 2, '#a3a9ab', { U: R, alt: true }); for (const e of [-0.45, 0.45]) B.boru([L.p[0], y + e, L.p[1]], [M[0] + R[0] * c * 0.7, y + e, M[1] + R[1] * c * 0.7], 0.05, GRI, { m: 4, G: B.M }); yuzEkle(M, R, d, L.w, h, y, no); }); }
  // köprülü levha: güneye giden kolun üstünde, kavşaktan 240 m önce
  const k = xAt(BATI, KOPRU_Z) ?? { x: -1733.5 }, d = birim([-0.115, 1]), R = saga(d), o = [k.x, KOPRU_Z], yer = (s) => [o[0] + R[0] * s, o[1] + R[1] * s], Y0 = yolY(...o), S = YG / 2 + 2.1, H = 5.6;
  for (const s of [-S, S]) { const p = yer(s), y = B.Y(...p); B.kutu(...p, 0.22, 0.22, y - 0.8, Y0 + H + 2.2, GRI, { U: R, G: B.M }); B.kutu(...p, 0.55, 0.55, y - 0.6, y + 0.45, '#b9b4a8', { U: R }); B.engel.push([...p, p[0] + 0.01, p[1], 0.5]); }
  for (const y of [H + 0.25, H + 1.95]) B.boru([yer(-S)[0], Y0 + y, yer(-S)[1]], [yer(S)[0], Y0 + y, yer(S)[1]], 0.1, GRI, { m: B.mobil ? 4 : 6, G: B.M }); const N = B.mobil ? 5 : 10; for (let i = 0; i < N; i++) { const a = yer(-S + (2 * S * i) / N), b = yer(-S + (2 * S * (i + 1)) / N), t = i % 2 ? [H + 0.25, H + 1.95] : [H + 1.95, H + 0.25]; B.boru([a[0], Y0 + t[0], a[1]], [b[0], Y0 + t[1], b[1]], 0.05, GRI, { m: 3, G: B.M }); }
  [0, 1, 2].forEach((no, i) => { const M = yer((i - 1) * 4), F = [M[0] - d[0] * 0.2, M[1] - d[1] * 0.2]; B.kutu(...F, 1.92, 0.04, Y0 + H + 0.25, Y0 + H + 1.95, '#a3a9ab', { U: R, alt: true }); yuzEkle(F, R, d, 3.84, 1.7, Y0 + H + 1.1, no); });
  // ilçe adı levhası, kasaba yolunun sağında
  { const e = birim(ADLEVHA.d), Q = saga(e), y = B.Y(...ADLEVHA.p); for (const s of [-1, 1]) { const p = [ADLEVHA.p[0] + Q[0] * s, ADLEVHA.p[1] + Q[1] * s]; B.boru([p[0], y - 0.6, p[1]], [p[0], y + 3.1, p[1]], 0.05, GRI, { m: 5, uc: true, G: B.M }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); } B.kutu(ADLEVHA.p[0] - e[0] * 0.08, ADLEVHA.p[1] - e[1] * 0.08, 1.35, 0.03, y + 1.95, y + 3.1, '#a3a9ab', { U: Q, alt: true }); yuzEkle([ADLEVHA.p[0] - e[0] * 0.08, ADLEVHA.p[1] - e[1] * 0.08], Q, e, 2.7, 1.15, y + 2.525, 11); }
  // lambalar: boru direk, yola uzanan kol
  for (const [x, z, d0] of LAMBA) { const e = birim(d0), y = B.Y(x, z), u = [x + e[0] * 2.2, y + 10.2, z + e[1] * 2.2]; B.boru([x, y - 0.6, z], [x, y + 9, z], 0.11, GRI, { r2: 0.06, m, G: B.M }); B.boru([x, y + 9, z], [x + e[0] * 0.6, y + 9.9, z + e[1] * 0.6], 0.055, GRI, { m: 4, G: B.M }); B.boru([x + e[0] * 0.6, y + 9.9, z + e[1] * 0.6], u, 0.05, GRI, { m: 4, G: B.M }); B.kutu(u[0], u[2], 0.42, 0.14, u[1] - 0.06, u[1] + 0.06, '#e7eae9', { U: e, alt: true, gece: [SOGUK, 0.95] }); B.engel.push([x, z, x + 0.01, z, 0.2]); B.lamba.push([u[0], u[1] - 0.1, u[2]]); }

}

// ---- yazılar: tek doku, 2 × 6 göz ----
const GOZ = [['Tutak', 'sol', 1], [['Patnos', 'Van'], 'duz'], ['Karayazı', 'sag'], ['Tutak', 'sag', 1], ['Ağrı', 'duz'], ['Tutak', 'duz', 1], ['Ağrı', 'sol'], ['Patnos', 'sag'], ['Ağrı', 'sag'], ['Patnos', 'sol'], ['Karayazı', 'duz'], ['TUTAK', null, 1]];
function yaziDoku(mobil) {
  if (typeof document === 'undefined') return null; const k = mobil ? 0.5 : 1, c = document.createElement('canvas'); c.width = 1024 * k; c.height = 1320 * k; const g = c.getContext('2d'); g.scale(k, k); g.textBaseline = 'middle';
  GOZ.forEach(([ad, ok, beyaz], i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 220, renk = beyaz ? '#15181a' : '#f3f6f8', S = [ad].flat(); g.fillStyle = beyaz ? '#e7eaea' : '#1259a6'; g.fillRect(x, y, 512, 220); g.strokeStyle = g.fillStyle = renk; g.lineWidth = 6; g.strokeRect(x + 11, y + 11, 490, 198);
    if (ok) { const sag = ok === 'sag'; g.save(); g.translate(x + (sag ? 432 : 80), y + 110); g.rotate(ok === 'sol' ? -Math.PI / 2 : sag ? Math.PI / 2 : 0); g.beginPath(); [[0, -48], [32, -8], [10, -14], [10, 48], [-10, 48], [-10, -14], [-32, -8]].forEach(([a, b], j) => (j ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); g.restore(); }
    S.forEach((t, j) => { g.font = `600 ${ok ? 78 : 118}px Arial, sans-serif`; g.textAlign = ok ? 'left' : 'center'; g.fillText(t, ok ? x + (ok === 'sag' ? 44 : 150) : x + 256, y + (S.length > 1 ? 68 + j * 86 : 114), ok ? 320 : 460); }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mobil ? 2 : 8; return t;
}
export function girisKur(zemin, { mobil = false } = {}) {
  yolY = (x, z) => zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + PAY; yuzler.length = 0; const S = bolumKur('tutak_giris', [['kavsak', [G[0], G[1]], refujCiz], ['levha', [-1735, 800], levhaCiz]], zemin, mobil);
  const o = yuzler[0].k[0], P = [], N = [], T = [], I = [], doku = yaziDoku(mobil), m = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.55, emissive: '#ffffff', emissiveMap: doku, emissiveIntensity: 0 }); m.userData.outlineParameters = { visible: false };
  for (const { no, k, n } of yuzler) { const b = P.length / 3, u = (no % 2) / 2, v = 1 - (Math.floor(no / 2) + 1) / 6; for (const q of k) { P.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); N.push(...n); } T.push(u, v, u + 0.5, v, u + 0.5, v + 1 / 6, u, v + 1 / 6); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeBoundingSphere(); const a = new THREE.Mesh(g, m); a.name = 'tutak_giris_yazi'; a.position.set(...o); S.grup.add(a); S.sayi.cizim++; S.sayi.ucgen += I.length / 3; a.updateMatrix(); a.matrixAutoUpdate = false; S.grup.updateMatrixWorld(true);
  const eski = S.geceAyarla; S.geceAyarla = (q = 0) => { eski(q); m.emissiveIntensity = 0.28 * q; }; S.geceAyarla(0); return S;
}
export const GIRIS_OLCU = { G, GR, kenar, YURU: [[[-1735, 860], [-1731, 790]], [[-1737, 920], [-1737, 960]]] };
