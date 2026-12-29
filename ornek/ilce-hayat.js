// İlçe kasabalarında evin çevresi: avlu zemini, kapıdan yola patika, sebze bahçesi, odun, çamaşır, park etmiş araç …
// Yer elle yazılmaz: evin tabanı, kapısı (bina.js binaKapisi), yolu ve çevresindeki her şey ölçülür; tohum evin yerinden, aynı ev hep aynı görünür.
//   hayatAlani({ … }) → { evler, plan(i, mobil) }   saf yerleşim, three kullanmaz (araclar/ilce-ev-hayat.mjs bunu dener)
//   ilceHayatKur(ctx, { d, sehir, sahne, zemin, bolgeler, mobil, derle }) → { grup, guncelle(kamera), sayi() }
// Çizim: bütün eşya tek BatchedMesh, bütün zemin lekeleri tek ağ; araçlar arac-kalabalik.js (yalnız iki tür: 4 çizim). Masaüstünde en çok 6, telefonda 2 çizim.
// Yalnız kameranın çevresi doludur; evler uzaklığına göre üç kademede, kare başına küçük payla kurulur.
// Hiçbir şey yola, kaldırıma, kapı önüne, başka binaya, duvara, ağaca, direğe, iş noktasına girmez. Bir evin eşyası kendine en yakın alanda kalır (komşuyla çakışmaz).
import * as THREE from './lib/three.module.js';
import * as B from './bina.js';
import { AYAR } from './sahne.js';
import { DOGU, ILCE, ILCE_MERKEZ, ilceBos, ilceListe, ilceYer } from './ilce.js';
import { inceEngelEkle } from './ince-engel.js';
import { aracKalabalikKur, parkAraci } from './arac-kalabalik.js';
import { dokuEkle, HAVA_U } from './stiller/ortak.js';
import { SEHIR_U } from './sehir-zemin.js';

// ================= eşya: ölçü (yarı en, yarı boy), en çok eğim, uzaktan da çizilir mi, içinden geçilmez mi, renkler =================
const PLASTIK = ['#f1efe9', '#f1efe9', '#2f6aa8', '#3b7d4c', '#8e2f2c', '#d8c9a4'], VARIL = ['#2c5f96', '#8c4a33', '#4b6b52', '#5d6367', '#b9b4a8'];
const OT_TON = DOGU ? ['#b9ba96', '#c3b98a', '#c9b680', '#b5a267'] : ['#ffffff', '#ffffff', '#f2e6b8', '#e9d59a']; // Doğubayazıt'ta ot kurak ve soluk (yerin gerçek yansıtma payı: ilce.js YER_KISIK)
export const ESYA = {
  odun: { hw: 1.12, hd: 0.34, egim: 0.2, uzak: 1, kati: 1, dar: [1, 1, 0.42] }, odunKisa: { hw: 0.72, hd: 0.34, egim: 0.2, uzak: 1, kati: 1, dar: [1, 0.9, 0.42] }, kutuk: { hw: 0.75, hd: 0.55, egim: 0.25 },
  tezek: { hw: 0.74, hd: 0.74, egim: 0.25, uzak: 1, kati: 1 }, briket: { hw: 0.64, hd: 0.36, egim: 0.2, uzak: 1, kati: 1 }, kum: { hw: 1.03, hd: 1.05, egim: 0.28, uzak: 1 },
  varil: { hw: 0.31, hd: 0.31, egim: 0.2, uzak: 1, kati: 1, renk: VARIL, dar: [0.7, 0.72, 0.68] }, bidon: { hw: 0.56, hd: 0.2, egim: 0.2, dar: [1, 1, 0.8], renk: ['#2f6cab', '#f0eee6', '#e2dfd2', '#3a6fa0'] },
  merdiven: { hw: 0.25, hd: 0.46, egim: 0.2, uzak: 1, dar: [1, 1, 0.34] }, tandir: { hw: 0.72, hd: 0.72, egim: 0.2, uzak: 1, kati: 1 }, ocak: { hw: 0.46, hd: 0.46, egim: 0.2 },
  camasir0: { hw: 2.16, hd: 0.46, egim: 0.2, uzak: 1 }, camasir1: { hw: 2.16, hd: 0.46, egim: 0.2, uzak: 1 }, camasir2: { hw: 2.16, hd: 0.46, egim: 0.2, uzak: 1 },
  hali: { hw: 1.28, hd: 0.34, egim: 0.16, uzak: 1 }, saksi: { hw: 0.55, hd: 0.2, egim: 0.2, dar: [1, 1, 0.75] }, lastik: { hw: 0.34, hd: 0.34, egim: 0.2 },
  bank: { hw: 0.8, hd: 0.27, egim: 0.14, kati: 1, dar: [1, 1, 0.68] }, kerevet: { hw: 1.02, hd: 0.5, egim: 0.12, uzak: 1, kati: 1 }, masa: { hw: 1.12, hd: 0.5, egim: 0.12, kati: 1, renk: PLASTIK },
  sandalye: { hw: 0.3, hd: 0.3, egim: 0.14, renk: PLASTIK }, bisiklet: { hw: 0.56, hd: 0.24, egim: 0.14, dar: [1, 1, 0.72], renk: ['#c23a2e', '#2f66b0', '#e8b52a', '#d85a94', '#3f8f57'] },
  top: { hw: 0.12, hd: 0.12, egim: 0.1, renk: ['#f4f2ec', '#e25a2c', '#e9c22f', '#3f7fc4'] }, elarabasi: { hw: 0.36, hd: 0.78, egim: 0.18, renk: ['#3e7a4c', '#b5392d', '#2f5f94', '#6b6f71'] },
  romork: { hw: 1, hd: 2.15, egim: 0.12, uzak: 1, kati: 1, renk: ['#b43a2b', '#2f6a9c', '#3f7a45', '#8f5a35'] }, komur: { hw: 0.62, hd: 0.36, egim: 0.2, dar: [0.9, 0.9, 0.45] }, kumes: { hw: 0.72, hd: 0.5, egim: 0.18, uzak: 1, kati: 1 },
  kurek: { hw: 0.24, hd: 0.2, egim: 0.25, dar: [1, 1, 0.75] }, kova: { hw: 0.36, hd: 0.18, egim: 0.2, dar: [1, 1, 0.8], renk: ['#3a78b8', '#c2453a', '#d9d6cc', '#4a8a5c'] }, ot: { hw: 0.55, hd: 0.17, egim: 0.35, dar: [1, 1, 0.6], renk: OT_TON }, otluk: { hw: 0.5, hd: 0.45, egim: 0.35, renk: OT_TON }, basamak: { hw: 0.65, hd: 0.45, egim: 1, uzak: 1 },
  odunluk: { hw: 1.42, hd: 0.8, egim: 0.18, uzak: 1, kati: 1 }, branda: { hw: 1.25, hd: 0.9, egim: 0.22, uzak: 1, kati: 1, renk: ['#66798a', '#a39f90', '#737e66', '#8d8163'] }, telcit: { hw: 0.5, hd: 0.05, egim: 0.3, uzak: 1, kati: 1 },
  cit: { hw: 0.5, hd: 0.04, egim: 0.3, uzak: 1, kati: 1 }, duvarcik: { hw: 0.5, hd: 0.09, egim: 0.3, uzak: 1, kati: 1 },
  domates: { hw: 1.2, hd: 0.3, egim: 0.3, uzak: 1 }, lahana: { hw: 1.2, hd: 0.3, egim: 0.3, uzak: 1 }, sogan: { hw: 1.2, hd: 0.27, egim: 0.3, uzak: 1 }, misir: { hw: 1.2, hd: 0.35, egim: 0.3, uzak: 1 }, karik: { hw: 1.2, hd: 0.25, egim: 0.3, uzak: 1 },
};
const URUN = new Set(['domates', 'lahana', 'sogan', 'misir', 'ot', 'otluk']);
export const YAZ = 1, KIS = 2; // eşyanın görüldüğü mevsim (bit)
const ARKADA = new Set(['odunluk', 'branda', 'tezek', 'kum', 'briket', 'kutuk']); // cephenin önüne konmaz
const KIS_ES = { saksi: ['bidon', 'kurek', 'kova'], bisiklet: ['kova', 'bidon'], sandalye: ['kurek'], masa: ['bidon', 'kova'], lastik: ['kurek'], hali: ['bidon', 'kova'] };
const ZEMIN = { toprak: 0, beton: 1, patika: 2, parke: 3, bahce: 4 };


// ================= saf yerleşim =================
const kes = (v) => v - Math.floor(v), rast = (a, b, k) => kes(Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453);
function tohumlu(a) { let t = Math.floor(a * 4294967296) >>> 0; return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const icindePoli = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const alanTers = (p) => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
const uzakPoli = (x, z, p) => { let en = Infinity; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], az = p[j + 1], ex = p[i] - ax, ez = p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), dx = ax + ex * t - x, dz = az + ez * t - z, d = dx * dx + dz * dz; if (d < en) en = d; } return Math.sqrt(en); };
// dönük dikdörtgen: { x, z, s, c, hw, hd } — yerel x ekseni (c, −s), z ekseni (s, c); s, c = sin, cos(yön)
const dik = (x, z, yon, hw, hd) => ({ x, z, s: Math.sin(yon), c: Math.cos(yon), hw, hd });
export function dikKesisir(a, b, pay = 0) { // ayıran eksen
  const dx = b.x - a.x, dz = b.z - a.z, u = a.hw + a.hd + b.hw + b.hd + pay; if (dx > u || dx < -u || dz > u || dz < -u) return false;
  for (const [p, q] of [[a, b], [b, a]]) for (const [ux, uz, h] of [[p.c, -p.s, p.hw], [p.s, p.c, p.hd]]) if (Math.abs(dx * ux + dz * uz) > h + pay + q.hw * Math.abs(q.c * ux - q.s * uz) + q.hd * Math.abs(q.s * ux + q.c * uz)) return false;
  return true;
}
const parcaDik = (ax, az, bx, bz, r, pay) => { // doğru parçası dikdörtgene (pay kadar büyütülmüş) giriyor mu
  const f = (x, z) => [(x - r.x) * r.c - (z - r.z) * r.s, (x - r.x) * r.s + (z - r.z) * r.c], [a0, a1] = f(ax, az), [b0, b1] = f(bx, bz); let t0 = 0, t1 = 1;
  for (const [a, b, h] of [[a0, b0, r.hw + pay], [a1, b1, r.hd + pay]]) { const d = b - a; if (Math.abs(d) < 1e-9) { if (Math.abs(a) > h) return false; continue; } let u = (-h - a) / d, v = (h - a) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; }
  return true;
};
const kesisir = (ax, az, bx, bz, cx, cz, dx, dz) => { const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0; };

// 32 m'lik kovalar; anahtar sayıya sıkıştırılır (çakışma zararsız: kullanan kutuya yine bakar)
function kovaKur(kutular, H = 32, N = 1 << 15) {
  const no = (a, c) => ((Math.imul(a, 73856093) ^ Math.imul(c, 19349663)) & (N - 1)) >>> 0, bas = new Uint32Array(N + 1), n = kutular.length / 4, gez = (fn) => { for (let k = 0; k < n; k++) for (let a = Math.floor(kutular[k * 4] / H); a <= Math.floor(kutular[k * 4 + 1] / H); a++) for (let c = Math.floor(kutular[k * 4 + 2] / H); c <= Math.floor(kutular[k * 4 + 3] / H); c++) fn(no(a, c), k); };
  gez((h) => { bas[h + 1]++; }); for (let i = 0; i < N; i++) bas[i + 1] += bas[i]; const son = bas.slice(0, N), L = new Uint32Array(bas[N]); gez((h, k) => { L[son[h]++] = k; });
  return (x0, x1, z0, z1) => { const S = new Set(); for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) { const h = no(a, c); for (let i = bas[h]; i < bas[h + 1]; i++) { const k = L[i]; if (kutular[k * 4] <= x1 && kutular[k * 4 + 1] >= x0 && kutular[k * 4 + 2] <= z1 && kutular[k * 4 + 3] >= z0) S.add(k); } } return S; };
}
const kutuYaz = (D, k, p) => { let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity; for (let i = 0; i < p.length; i += 2) { if (p[i] < a) a = p[i]; if (p[i] > b) b = p[i]; if (p[i + 1] < c) c = p[i + 1]; if (p[i + 1] > e) e = p[i + 1]; } D[k * 4] = a; D[k * 4 + 1] = b; D[k * 4 + 2] = c; D[k * 4 + 3] = e; };

// evlerin arasındaki ot: yumuşak gürültü, 0–1 (yaklaşık %55'i otlu). Hem kasaba zeminine boyanır hem ot öbeklerini dağıtır
const gur = (x, z) => { const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), f = (i, j) => rast(a + i, b + j, 3); return (f(0, 0) * (1 - p) + f(1, 0) * p) * (1 - q) + (f(0, 1) * (1 - p) + f(1, 1) * p) * q; };
export const otMik = (x, z) => { const n = gur(x / 8.5, z / 8.5) * 0.65 + gur(x / 3.1 + 40, z / 3.1) * 0.35; return Math.min(1, Math.max(0, (n - 0.37) / 0.17)); };
// kasaba zemin haritasının (sehir-zemin.js: kanal b bahçe, g otopark, a kasaba içi) evlere yakın hücrelerine ot yazar; kapı önü ve patika toprak kalır.
// Üreteç: her 8 evde bir durur, çağıran payı kadar sürdürür
export function* otBoya({ d, nx, nz, x0, z0, H }, A, R = 19) {
  const M = new Uint8Array(nx * nz); let say = 0, no = 0; for (const e of A.evler) { const p = A.tanim(e).taban, k = A.kapisi(e); let a = Infinity, b = -Infinity, c = Infinity, g = -Infinity; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); g = Math.max(g, p[i + 1]); }
    for (let j = Math.max(1, Math.floor((c - R - z0) / H)); j <= Math.min(nz - 2, Math.ceil((g + R - z0) / H)); j++) for (let i = Math.max(1, Math.floor((a - R - x0) / H)); i <= Math.min(nx - 2, Math.ceil((b + R - x0) / H)); i++) {
      const n = j * nx + i, o = n * 4; if (d[o + 3] < 128 || d[o + 1] > 60) continue; const x = x0 + (i + 0.5) * H, z = z0 + (j + 0.5) * H, u = Math.hypot(Math.max(a - x, x - b, 0), Math.max(c - z, z - g, 0)); if (u >= R) continue; if (!M[n]) M[n] = 1 + Math.round(otMik(x, z) * 254); if (M[n] < 3) continue; let v = ((M[n] - 1) / 254) * Math.min(1, (R - u) / 6);
      if (k) { const dx = x - k.x, dz = z - k.z, s = dx * k.nx + dz * k.nz, y = Math.abs(dx * k.nz - dz * k.nx); if (s > -1 && s < 9 && y < 1.6 + H) { v *= Math.min(1, Math.max(0, (y - 1) / 2.5)); d[o + 2] = Math.min(d[o + 2], Math.round(v * 225)); M[n] = 1 + Math.round(v * 254); } } const w = Math.round(v * 225); if (w > d[o + 2]) { d[o + 2] = w; say++; } }
    if (++no % 8 === 0) yield say; }
  return say;
}

// küçük ve orta konut mu (resmî yapı, cami, okul, dükkân, depo değil; mahalle çiziminde olan)
export function konutMu(T) {
  if (!T.mahalle || T.dukkan || T.kalip || !(T.taban?.length >= 6)) return false;
  const A = Math.abs(alanTers(T.taban)); return A >= 38 && ((T.tur === 'mustakil' && A < 330) || (T.tur === 'apartman' && T.kat <= 4 && A < 430));
}

// tanimlar: bina tanımları · ozel: kendi modülünün çizdiği yapıların tabanı · duvarlar: bahçe duvarı çizgileri · yolMesafe(x, z): en yakın yol kenarı (m)
// engelMi, bos: dolu ve ayrılmış yer · yasak: [x, z, r] iş yerleri, duraklar · kutu: kaldırım çizilen alan · y: arazi · kaldirimMi: çizilen kaldırım · kapiBul(T) → { x, z, nx, nz, en, tur } | null ya da bütün kapıların dizisi
export function hayatAlani({ tanimlar, ozel = [], duvarlar = [], yolMesafe, engelMi = () => false, bos = () => false, yasak = [], kutu = null, y = () => 0, kaldirimMi = () => false, kapiBul, merkez = [0, 0], arsa = true }) {
  const T = [...tanimlar].filter((t) => t.taban?.length >= 6), P = [...T.map((t) => t.taban), ...ozel.filter((p) => p?.length >= 6)], K = new Float32Array(P.length * 4); P.forEach((p, k) => kutuYaz(K, k, p)); const binaAl = kovaKur(K);
  const D = []; for (const q of duvarlar) { const p = q.p ?? q; for (let i = 2; i < p.length; i += 2) D.push(p[i - 2], p[i - 1], p[i], p[i + 1]); }
  const DK = new Float32Array(D.length); for (let k = 0; k < D.length / 4; k++) kutuYaz(DK, k, D.slice(k * 4, k * 4 + 4)); const duvarHep = kovaKur(DK);
  // çizilen duvar engeldir (evin içinde kalan çizilmez). Evin sırası gelince sorulur: bahce-duvar.js duvarı karo karo hesaplar, baştan hepsi sorulursa bütün kasabanınki hesaplanır (telefonda 11 MB). İlk 120 parçanın onda biri bile engel değilse duvarlar daha kurulmamıştır, hepsi sayılır
  const cizik = new Uint8Array(D.length / 4), ciziliMi = (k) => (cizik[k] ||= [0.3, 0.5, 0.7].some((s) => engelMi(D[k * 4] + (D[k * 4 + 2] - D[k * 4]) * s, D[k * 4 + 1] + (D[k * 4 + 3] - D[k * 4 + 1]) * s)) ? 1 : 2) === 1; let kurulu = null;
  const duvarAl = (...q) => { const S = duvarHep(...q); if (!S.size) return S; if (kurulu === null) { const n = Math.min(120, cizik.length); let v = 0; for (let k = 0; k < n; k++) v += ciziliMi(k); kurulu = v > n * 0.1; } if (kurulu) for (const k of S) if (!ciziliMi(k)) S.delete(k); return S; };
  const kapilar = new Map(), kapiL = (k) => { let q = kapilar.get(k); if (!q) kapilar.set(k, (q = T[k] ? [kapiBul(T[k]) ?? []].flat() : [])); return q; }, kapi = (k) => kapiL(k)[0] ?? null;
  const kaldirimda = (x, z) => !!kutu && x > kutu[0] - 312 && x < kutu[2] + 312 && z > kutu[1] - 312 && z < kutu[3] + 312;
  const evler = []; T.forEach((t, k) => { if (!konutMu(t)) return; const x = (K[k * 4] + K[k * 4 + 1]) / 2, z = (K[k * 4 + 2] + K[k * 4 + 3]) / 2; evler.push({ k, x, z }); });

  const temizMi = (q, dar = false) => { // ince direk, kaldırımın köşesi, ayrılmış alan: 0,1 m'de bir
    const n = Math.ceil(q.hw / 0.05), m = Math.ceil(q.hd / 0.05); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = ((i / n) * 2 - 1) * q.hw, b = ((j / m) * 2 - 1) * q.hd, x = q.x + a * q.c + b * q.s, z = q.z - a * q.s + b * q.c, u = (i % 3 === 0 || i === n) && (j % 3 === 0 || j === m); if (engelMi(x, z) || (u && bos(x, z)) || (!dar && (i % 2 === 0 || i === n) && (j % 2 === 0 || j === m) && kaldirimMi(x, z))) return false; } return true; };
  // evlerin arasındaki boş arsa: 16 m'lik kareler, yalnız kendiliğinden biten ot
  const AH = 16, arsaK = new Set(), arsalar = []; if (arsa) for (const e of evler) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const i = Math.round(e.x / AH) + a, j = Math.round(e.z / AH) + b, n = i * 65536 + j; if (arsaK.has(n) || Math.hypot(i * AH - e.x, j * AH - e.z) > 34) continue; arsaK.add(n); arsalar.push({ k: -1, x: i * AH, z: j * AH }); }
  function arsaPlan(ev, mobil) {
    const esya = [], bosPlan = { esya, leke: null, arac: null, kapi: null, huy: 'arsa' }, m = AH / 2; if (mobil || bos(ev.x, ev.z)) return bosPlan; const r = tohumlu(rast(ev.x, ev.z, 9)), kom = [...binaAl(ev.x - m - 9, ev.x + m + 9, ev.z - m - 9, ev.z + m + 9)].map((q) => P[q]);
    for (let i = 0; i < 34 && esya.length < 15; i++) { const x = ev.x + (r() - 0.5) * AH, z = ev.z + (r() - 0.5) * AH, g = otMik(x, z), yon = r() * 6.3, b = 0.8 + r(), o = [b, 0.8 + r() * 1.2, b], rn = Math.floor(r() * 4); if (g < 0.35 || yolMesafe(x, z) < (kaldirimda(x, z) ? 2.4 : 0.7) || yasak.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.2)) continue;
      if (kom.some((p) => icindePoli(x, z, p) || uzakPoli(x, z, p) < 9)) continue; const q = dik(x, z, yon, ESYA.otluk.hw * o[0], ESYA.otluk.hd * o[2]), f = (a, b) => y(x + a * q.c + b * q.s, z - a * q.s + b * q.c), sx = (f(0.5, 0) - f(-0.5, 0)), sz = (f(0, 0.4) - f(0, -0.4)) / 0.8; if (Math.abs(sx) > 0.35 || Math.abs(sz) > 0.35 || ![-1, 1].every((a) => [-1, 1].every((b) => yolMesafe(x + a * q.hw * q.c + b * q.hd * q.s, z - a * q.hw * q.s + b * q.hd * q.c) > 0.2)) || !temizMi(q) || [...duvarAl(x - 2, x + 2, z - 2, z + 2)].some((k) => parcaDik(...D.slice(k * 4, k * 4 + 4), q, 0.2))) continue; esya.push({ t: 'otluk', x, z, y: y(x, z) - 0.015, yon, sx, sz, olcek: o, mev: YAZ, renk: ESYA.otluk.renk[rn], q }); }
    return bosPlan;
  }

  // yanında büyük yapı (350 m²'den geniş) olan seyrek yer: okul, kurum, depo çevresi; ev avlusu yakışmaz
  const kurumCevresi = (ev) => { const R = 80; let evS = 0, buyuk = 0; for (const q of binaAl(ev.x - R, ev.x + R, ev.z - R, ev.z + R)) { if (q === ev.k || Math.hypot((K[q * 4] + K[q * 4 + 1]) / 2 - ev.x, (K[q * 4 + 2] + K[q * 4 + 3]) / 2 - ev.z) > R) continue; if (T[q] && konutMu(T[q])) evS++; if (Math.abs(alanTers(P[q])) > 350) buyuk++; } return buyuk > 0 && evS <= 10; };

  function plan(ev, mobil = false) {
    if (ev.k < 0) return arsaPlan(ev, mobil);
    const k = ev.k, t = T[k], p = t.taban, kp = kapi(k), bosPlan = { esya: [], leke: null, arac: null, kapi: kp, neden: !kp || kp.tur !== 'ev' ? 'kapı' : bos(ev.x, ev.z) ? 'ayrılmış' : 'yol' }; if (!kp || kp.tur !== 'ev' || bos(ev.x, ev.z)) return bosPlan; if (kurumCevresi(ev)) { bosPlan.neden = 'kurum'; return bosPlan; }
    const x0 = K[k * 4] - 20, x1 = K[k * 4 + 1] + 20, z0 = K[k * 4 + 2] - 20, z1 = K[k * 4 + 3] + 20, kom = [], kapiD = [];
    for (const q of binaAl(x0, x1, z0, z1)) { if (q !== k) kom.push([P[q], K[q * 4], K[q * 4 + 1], K[q * 4 + 2], K[q * 4 + 3]]); for (const c of kapiL(q)) kapiD.push(dik(c.x + c.nx * 1.25, c.z + c.nz * 1.25, Math.atan2(c.nx, c.nz), c.en / 2 + 0.1, 1.3)); }
    const dv = [...duvarAl(x0, x1, z0, z1)].map((q) => D.slice(q * 4, q * 4 + 4)), ys = yasak.filter((q) => q[0] > x0 - q[2] && q[0] < x1 + q[2] && q[1] > z0 - q[2] && q[1] < z1 + q[2]);
    const r = tohumlu(rast(Math.round(ev.x * 4), Math.round(ev.z * 4), 5)), A = Math.abs(alanTers(p)), sgn = alanTers(p) > 0 ? -1 : 1, esya = [], dolu = [], doseme = [], ayri = [...kapiD];
    // yolu olmayan (yerleşke içi) yapı: avlusu kurulmaz
    let yolVar = false; for (let o = 0; o < 26 && !yolVar; o += 6) for (const [a, b] of [[kp.nx, kp.nz], [-kp.nx, -kp.nz], [kp.nz, -kp.nx], [-kp.nz, kp.nx]]) if (yolMesafe(kp.x + a * o, kp.z + b * o) < 12) { yolVar = true; break; } if (!yolVar) return bosPlan;

    const duvarArada = (x, z) => { if (!dv.length) return false; let en = Infinity, wx = 0, wz = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], az = p[j + 1], ex = p[i] - ax, ez = p[i + 1] - az, s = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), qx = ax + ex * s, qz = az + ez * s, d = (qx - x) ** 2 + (qz - z) ** 2; if (d < en) { en = d; wx = qx; wz = qz; } } return dv.some((q) => kesisir(x, z, wx, wz, ...q)); };
    // nokta bu evin payında mı: evin dışında, başka yapıdan çok bu eve yakın, yolun ve kaldırımın dışında. yolPay: yol kenarından en az uzaklık
    // dar: kaldırım evin duvarına dayanıyorsa duvara yaslanan ince eşya; yol kenarında 1,55 m yürüme payı kalır
    const payda = (x, z, pay, yolPay, dar = 0) => {
      if (icindePoli(x, z, p)) return false; const d = uzakPoli(x, z, p), m = yolMesafe(x, z), kal = kaldirimda(x, z); if (m < (dar || (kal ? Math.max(yolPay, 1.83) : yolPay))) return false; let en = d;
      for (const [q, a, b, c, e] of kom) { const g = Math.max(a - x, x - b, c - z, z - e); if (g > d + pay) continue; if (icindePoli(x, z, q)) return false; const u = uzakPoli(x, z, q); if (u < d + pay) return false; if (u < en) en = u; }
      return !!dar || !(kal && m < 3.5 && m + en < 3.5); // kaldırım 1,6 m'den yakın duvara kadar döşenir (sokak.js)
    };
    const serbest = (x, z, dar = 0) => payda(x, z, dar ? 0.05 : 0.12, 2.05, dar) && !engelMi(x, z);
    const bosMu = (q, pay = 0.12, dar = 0) => { // dar: yol kenarında kalacak en az pay (m)
      for (const a of ayri) if (dikKesisir(q, a, 0.05)) return false; for (const a of dolu) if (dikKesisir(q, a, pay)) return false; for (const s of dv) if (parcaDik(...s, q, 0.24)) return false;
      for (const s of ys) if (Math.hypot(s[0] - q.x, s[1] - q.z) < s[2] + Math.hypot(q.hw, q.hd)) return false;
      const n = Math.max(1, Math.ceil(q.hw / 0.2)), m = Math.max(1, Math.ceil(q.hd / 0.2)), sira = [0, n, n >> 1]; for (let i = 1; i < n; i++) if (i !== n >> 1) sira.push(i); // önce uçlar ve orta: dolu yer çabuk elenir
      for (const i of sira) for (let j = 0; j <= m; j++) { const a = ((i / n) * 2 - 1) * q.hw, b = ((j / m) * 2 - 1) * q.hd; if (!serbest(q.x + a * q.c + b * q.s, q.z - a * q.s + b * q.c, dar)) return false; }
      const R = Math.hypot(q.hw, q.hd), giren = (g, pay) => { for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if (parcaDik(g[j], g[j + 1], g[i], g[i + 1], q, pay)) return true; return false; }; // taban kenarıyla kesin denetim (sivri köşe örneklerin arasında kalmasın)
      if (giren(p, 0.01) || kom.some(([g, a, b, c, e]) => q.x + R > a && q.x - R < b && q.z + R > c && q.z - R < e && giren(g, 0.04))) return false;
      return !duvarArada(q.x, q.z) && temizMi(q, !!dar);
    };
    const egim = (q) => { const f = (a, b) => y(q.x + a * q.c + b * q.s, q.z - a * q.s + b * q.c), a0 = f(-q.hw, 0), a1 = f(q.hw, 0), b0 = f(0, -q.hd), b1 = f(0, q.hd); const o = (a0 + a1 + b0 + b1) / 4; return [o, (a1 - a0) / (2 * q.hw), (b1 - b0) / (2 * q.hd), Math.max(Math.abs(a0 + a1 - 2 * o), Math.abs(b0 + b1 - 2 * o), Math.abs(f(0, 0) - o))]; }; // son: arazinin kırığı
    // eşyayı koy: yer uygunsa kaydeder. o: { olcek: [x, y, z], mev, renk, kutusuz (çit: kendi bahçesinin kutusunda) }
    const koy = (tur, x, z, yon, o = {}) => {
      const E = ESYA[tur], s = o.olcek ?? [1, 1, 1], q = dik(x, z, yon, E.hw * s[0], E.hd * s[2]), [y0, sx, sz, kirik] = egim(q); if (Math.abs(sx) > E.egim || Math.abs(sz) > E.egim || kirik > 0.09) return null;
      if ((tur === 'ot' || tur === 'otluk') && doseme.some((a) => dikKesisir(q, a, 0.05))) return null; if (!o.kutusuz && !bosMu(q, o.pay, o.dar)) return null; if (!o.kutusuz && tur !== 'ot' && tur !== 'otluk') dolu.push(q);
      const e = { t: tur, x, z, y: y0 - 0.015, yon, sx, sz, olcek: s, mev: o.mev ?? 3, renk: o.renk ?? (E.renk ? E.renk[Math.floor(r() * E.renk.length)] : null), q }; if (o.dar) e.dar = true; esya.push(e); return e;
    };
    // duvarlar (dışa bakan kenarlar), uzun olan önce
    const kn = []; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], az = p[j + 1], L = Math.hypot(p[i] - ax, p[i + 1] - az); if (L < 1.4) continue; const ex = (p[i] - ax) / L, ez = (p[i + 1] - az) / L, nx = -ez * sgn, nz = ex * sgn; kn.push({ ax, az, ex, ez, nx, nz, L, yon: Math.atan2(nx, nz), on: nx * kp.nx + nz * kp.nz > 0.9 && Math.abs((kp.x - ax) * nx + (kp.z - az) * nz) < 0.3 }); }
    if (!kn.length) return bosPlan; const on = kn.find((e) => e.on) ?? kn[0], arka = kn.filter((e) => e !== on), karis = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    for (const e of kn) { const m = yolMesafe(e.ax + (e.ex * e.L) / 2 + e.nx * 1.5, e.az + (e.ez * e.L) / 2 + e.nz * 1.5); e.yola = Math.min(16, m); } // sokaktan görünen duvar
    const sokaga = () => arka.map((e) => [e.yola + r() * 12, e]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
    const yer = (e, s, o) => [e.ax + e.ex * s + e.nx * o, e.az + e.ez * s + e.nz * o], kapiS = (kp.x - on.ax) * on.ex + (kp.z - on.az) * on.ez;
    // duvar dibine; tercih: 'on' kapının yanı, 'arka' öbür duvarlar
    const dibe = (tur, tercih, o = {}) => {
      const E = ESYA[tur], hw = E.hw * (o.olcek?.[0] ?? 1), hd = E.hd * (o.olcek?.[2] ?? 1), l = tercih === 'yalnizOn' ? [on] : tercih === 'on' ? [on, ...sokaga()] : [...sokaga(), on];
      for (const e of l) { const son = e.L - hw - 0.1, S = []; if (son < hw + 0.1) continue; for (let s = hw + 0.1 + r() * 0.3; s <= son; s += 0.45) S.push(s); const sirali = tercih !== 'arka' && e === on ? S.sort((a, b) => Math.abs(a - kapiS) - Math.abs(b - kapiS)) : karis(S); for (const s of sirali.slice(0, mobil ? 6 : 12)) {
          const q = koy(tur, ...yer(e, s, hd + 0.1), e.yon, o); if (q) return q; if (!E.dar) continue; const [bx, bz] = yer(e, s, 0.05); if (!kaldirimda(bx, bz)) continue; const m = yolMesafe(bx, bz); if (m > 3.6) continue;
          const oz = Math.min(o.olcek?.[2] ?? 1, (Math.min(0.44, m - (tur === 'ot' ? 0.6 : 1.6)) / 2) / E.hd); if (oz < E.dar[2]) continue; const n = [E.dar[0] * (o.olcek?.[0] ?? 1), E.dar[1] * (o.olcek?.[1] ?? 1), oz], g = koy(tur, ...yer(e, s, E.hd * oz + 0.05), e.yon, { ...o, olcek: n, dar: tur === 'ot' ? 0.55 : 1.55 }); if (g) return g; } }
      return null;
    };
    // avlunun açık yerine; yan: duvara dik mi (araç, römork)
    const acik = (tur, { enAz = 1.1, enCok = 5.5, dene = mobil ? 8 : 16, kenar = null, dik: yan = false, don = 0, ...o } = {}) => {
      const E = ESYA[tur], hd = yan ? E.hw : E.hd; for (let i = 0; i < dene; i++) { const l = ARKADA.has(tur) && arka.length ? arka : kn, e = kenar ?? l[Math.floor(r() * l.length)], [x, z] = yer(e, -1.5 + r() * (e.L + 3), enAz + hd + r() * (enCok - enAz)); const q = koy(tur, x, z, e.yon + (yan ? Math.PI / 2 : 0) + (r() - 0.5) * don, o); if (q) return q; } return null;
    };

    // ---- zemin lekeleri: duvara hizalı karelerden; bu evin payında olmayan kare çizilmez, yumuşak türün kenarı söner ----
    const V = [], I = [], renkler = { toprak: [0.40, 0.335, 0.245], beton: [0.40, 0.385, 0.35], patika: [0.43, 0.375, 0.29], parke: [0.36, 0.335, 0.30], bahce: [0.17, 0.118, 0.074] };
    const leke = (e, u0, u1, v0, v1, tur, { adim = mobil ? 1.4 : 0.9, yumusak = tur !== 'beton' && tur !== 'parke', duvarSert = v0 < 0.3, dy = 0.03, enAzV = 0 } = {}) => {
      const nu = Math.max(yumusak ? 3 : 1, Math.round((u1 - u0) / adim)), nv = Math.max(yumusak ? 2 : 1, Math.round((v1 - v0) / adim)), ok = new Uint8Array(nu * nv), at = (i, j) => yer(e, u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv), uy = (x, z) => payda(x, z, 0, 0.12); let say = 0;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [cx, cz] = at(i + 0.5, j + 0.5); if (uy(cx, cz) && [[0.04, 0.04], [0.96, 0.04], [0.04, 0.96], [0.96, 0.96], [0.33, 0.33], [0.67, 0.67], [0.33, 0.67], [0.67, 0.33]].every(([a, b]) => uy(...at(i + a, j + b))) && !duvarArada(cx, cz)) { ok[j * nu + i] = 1; say++; } }
      if (say < 2 || say / (nu * nv) < enAzV) return 0; if (tur !== 'toprak') { const [x, z] = yer(e, (u0 + u1) / 2, (v0 + v1) / 2); doseme.push(dik(x, z, Math.atan2(e.nx, e.nz), (u1 - u0) / 2, (v1 - v0) / 2)); } const w = (nu + 1) * (nv + 1), no = new Int32Array(w).fill(-1), var_ = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && ok[j * nu + i], c = renkler[tur], ton = 0.93 + r() * 0.14, tp = ZEMIN[tur];
      const kose = (i, j) => { const m = j * (nu + 1) + i; if (no[m] >= 0) return no[m]; const [x, z] = at(i, j), d = 0.4, h = y(x, z), gx = (y(x + d, z) - y(x - d, z)) / (2 * d), gz = (y(x, z + d) - y(x, z - d)) / (2 * d), l = Math.hypot(gx, 1, gz); // içte 1, dış kenarda 0; duvar dibi sönmez
        const ic = !yumusak ? 1 : j === 0 && duvarSert ? +(var_(i - 1, 0) && var_(i, 0)) : +(var_(i - 1, j - 1) && var_(i, j - 1) && var_(i - 1, j) && var_(i, j)); no[m] = V.length / 13; V.push(x, h + dy, z, -gx / l, 1 / l, -gz / l, c[0] * ton, c[1] * ton, c[2] * ton, ic, u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv, tp); return no[m]; };
      const cevir = e.ex * e.nz - e.ez * e.nx < 0; // üst yüz yukarı baksın
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (!ok[j * nu + i]) continue; const a = kose(i, j), b = kose(i + 1, j), q = kose(i + 1, j + 1), f = kose(i, j + 1); if (cevir) I.push(a, b, q, a, q, f); else I.push(a, q, b, a, f, q); }
      return say;
    };

    // ---- evin huyu ----
    const uz = Math.hypot(ev.x - merkez[0], ev.z - merkez[1]), tek = t.tur === 'mustakil', kir = Math.min(1, Math.max(0, (uz - 180) / 800)) * (tek ? (t.kat === 1 ? 1 : 0.6) : 0.15), h0 = r(), huy = t.yarim ? 'insaat' : h0 < 0.2 ? 'sade' : h0 < 0.48 ? 'bakimli' : 'olagan';
    const C = { sade: 0.5, bakimli: 1, olagan: 1, insaat: 0.8 }[huy], olur = (q) => r() < q * C, bakim = huy === 'bakimli' ? 1.6 : 1, daginik = huy === 'bakimli' ? 0.25 : huy === 'insaat' ? 3 : 1;

    // ---- kapıdan yola patika ----
    const hedef = (x, z) => (kaldirimda(x, z) ? 1.9 : 0.2); let Lp = 0, vardi = false; const gx = kp.nx, gz = kp.nz, yanx = gz, yanz = -gx;
    for (let o = 0.35; o <= 17; o += 0.3) { const x = kp.x + gx * o, z = kp.z + gz * o, m = yolMesafe(x, z); if (m < hedef(x, z) || (o > 1 && kaldirimMi(x, z))) { vardi = true; break; } if ([-0.55, 0, 0.55].some((a) => !payda(x + yanx * a, z + yanz * a, 0, 0) || engelMi(x + yanx * a, z + yanz * a)) || duvarArada(x, z)) break; Lp = o; }
    const h1 = r(), yuz = h1 < (huy === 'bakimli' ? 0.4 : 0.22) ? 'parke' : h1 < 0.6 ? 'beton' : 'toprak', kapiE = { ax: kp.x, az: kp.z, ex: on.ex, ez: on.ez, nx: gx, nz: gz };
    let yolCiz = null; if (Lp > 1.2) { const w = 0.62 + r() * 0.15, tp = yuz === 'toprak' ? 'patika' : yuz, yu = tp === 'patika'; ayri.push(dik(kp.x + (gx * Lp) / 2, kp.z + (gz * Lp) / 2, Math.atan2(gx, gz), 0.72, Lp / 2)); if (Lp > 1.8) yolCiz = () => leke(kapiE, yu ? -w - 0.35 : -w, yu ? w + 0.35 : w, 0.05, Lp + 0.12, tp, { adim: yu ? 0.5 : 1.2, yumusak: yu, dy: 0.05 }); }
    if (vardi && Lp > 2.1 && kaldirimda(kp.x + gx * Lp, kp.z + gz * Lp)) { const o = Lp - 0.36, bq = dik(kp.x + gx * o, kp.z + gz * o, Math.atan2(gx, gz), 0.65, 0.45), temiz = !dv.some((s) => parcaDik(...s, bq, 0.14)) && !ys.some((s) => Math.hypot(s[0] - bq.x, s[1] - bq.z) < s[2] + 0.8) && temizMi(bq, true) && ![-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].some((a) => [-0.1, 0.12, 0.24, 0.34].some((b) => kaldirimMi(bq.x + a * 0.65 * bq.c + b * bq.s, bq.z - a * 0.65 * bq.s + b * bq.c))); if (temiz) esya.push({ t: 'basamak', x: kp.x + gx * o, z: kp.z + gz * o, y: y(kp.x + gx * o, kp.z + gz * o) - 0.02, yon: Math.atan2(gx, gz), sx: 0, sz: 0, olcek: [1, 0.6, 1], mev: 3, renk: null, q: dik(kp.x + gx * o, kp.z + gz * o, Math.atan2(gx, gz), 0.65, 0.45), kaldirima: true }); } // kaldırım araziden 0,6 m yüksek

    // ---- avlu (alttan üste: toprak, döşeme, patika) ----
    if (!mobil) for (const e of arka) if (e.L > 2.5 && r() < 0.62) leke(e, -0.8, e.L + 0.8, 0.05, 2.2 + r() * 2.4, 'toprak', { dy: 0.015 + r() * 0.008 });
    if (!mobil && yuz !== 'toprak' && r() < 0.55) leke(on, -1.2, on.L + 1.2, 0.05, 5.6 + r() * 1.5, 'toprak', { dy: 0.02 });
    if (!mobil || r() < 0.8) { const gen = Math.min(on.L + 1.5, 4.5 + r() * 4.5), kay = (r() - 0.5) * Math.max(0, on.L - gen), der = 2 + r() * 2.6; leke(on, Math.max(-1, on.L / 2 + kay - gen / 2), Math.min(on.L + 1, on.L / 2 + kay + gen / 2), 0.05, der + (yuz === 'toprak' ? 1.3 : 0), yuz); }
    yolCiz?.();

    // ---- park etmiş araç: yola 7 m'den yakın, geniş boşluk ----
    let arac = null; if (!mobil && olur(0.42)) { const tip = r() < 0.72 ? 'sedan' : 'kamyonet', hw = 1.12, hb = tip === 'sedan' ? 2.5 : 2.75;
      for (let i = 0; i < 22 && !arac; i++) { const e = kn[Math.floor(r() * kn.length)], yan = r() < 0.5, [x, z] = yer(e, -3 + r() * (e.L + 6), (yan ? hw : hb) + 0.7 + r() * 3.5), yon = e.yon + (yan ? Math.PI / 2 : r() < 0.5 ? Math.PI : 0), q = dik(x, z, yon, hw, hb); if (yolMesafe(x, z) > 7 + hb || !bosMu(q, 0.4)) continue; const [y0, sx, sz] = egim(q); if (Math.abs(sx) > 0.12 || Math.abs(sz) > 0.14) continue; dolu.push(q); arac = { tur: tip, x, z, y: y0, yon, q }; } }
    if (!mobil && tek && r() < 0.02 + 0.09 * kir) acik('romork', { enAz: 0.8, enCok: 4, dik: r() < 0.6, don: 0.2 });

    // ---- sebze bahçesi: çit ya da alçak briket duvarla çevrili ----
    if (tek && olur(mobil ? 0.3 : 0.62 * Math.min(1.25, bakim))) bahce: for (const [en, boy] of [[6.2, 4.6], [5, 3.8], [4.2, 3.1], [3.2, 2.7]]) for (let i = 0; i < (mobil ? 4 : 11); i++) {
      const e = kn[Math.floor(r() * kn.length)], gen = Math.min(en, e.L + 2.5), s = gen / 2 - 1 + r() * Math.max(0, e.L + 2 - gen), o = 0.95 + r() * (i < 7 ? 0.9 : 6) + boy / 2, [cx, cz] = yer(e, s, o), q = dik(cx, cz, e.yon, gen / 2 + 0.1, boy / 2 + 0.1); if (gen < 3 || !bosMu(q, 0.3)) continue; const [, sx, sz, kirik] = egim(q); if (Math.abs(sx) > 0.28 || Math.abs(sz) > 0.28 || kirik > 0.14) continue; dolu.push(q);
      leke({ ax: cx, az: cz, ex: e.ex, ez: e.ez, nx: e.nx, nz: e.nz }, -gen / 2, gen / 2, -boy / 2, boy / 2, 'bahce', { duvarSert: false, dy: 0.035, adim: mobil ? 1.5 : 1 });
      const X = [Math.cos(e.yon), -Math.sin(e.yon)], Z = [e.nx, e.nz], at = (a, b) => [cx + X[0] * a + Z[0] * b, cz + X[1] * a + Z[1] * b], sira = Math.floor((boy - 0.7) / 0.78), l = (gen - 0.8) / 2.4, UR = ['domates', 'lahana', 'sogan', 'misir', 'domates']; let u = Math.floor(r() * 5);
      for (let j = 0; j < sira; j++) { if (r() < 0.45) u = Math.floor(r() * 5); const [x, z] = at(0, -boy / 2 + 0.7 + j * 0.78), o2 = { olcek: [l, 0.9 + r() * 0.25, 1], kutusuz: true }; koy(UR[u], x, z, e.yon + (r() < 0.5 ? Math.PI : 0), { ...o2, mev: YAZ }); koy('karik', x, z, e.yon, { ...o2, mev: KIS }); }
      const c = r() < 0.62 ? 'cit' : 'duvarcik', kapiYan = Math.floor(r() * 2), kn2 = [[-gen / 2, boy / 2, gen / 2, boy / 2, 0], [gen / 2, -boy / 2, gen / 2, boy / 2, Math.PI / 2], [-gen / 2, -boy / 2, -gen / 2, boy / 2, Math.PI / 2], [-gen / 2, -boy / 2, gen / 2, -boy / 2, 0]].slice(0, mobil ? 1 : 4); // çit yalnız bu bahçenin çevresinde
      kn2.forEach(([a0, b0, a1, b1, don], w) => { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i < n; i++) { if (w === 1 + kapiYan && i === (n >> 1)) continue; const s = (i + 0.5) / n, [x, z] = at(a0 + (a1 - a0) * s, b0 + (b1 - b0) * s); koy(c, x, z, e.yon + don, { olcek: [L / n, 1, 1], kutusuz: true }); } });
      break bahce;
    }

    // ---- sınır: duvarı olmayan evde ön avluyu çeviren ya da iki ev arasındaki boşluğu kapatan kısa çit (yalnız evin yanında) ----
    if (r() < (dv.length < 3 ? 0.62 : 0.3) * (huy === 'insaat' ? 0.4 : 1)) {
      const w = r(), ct = w < 0.5 ? 'telcit' : w < 0.72 ? 'cit' : 'duvarcik', parca = (ax, az, ux, uz, yon, L, dur) => { // a'dan u yönünde L m; dur: dolu yere gelince biter
        const n = Math.max(1, Math.round(L / 1.7)), l = []; for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n, x = ax + ux * s, z = az + uz * s, q = dik(x, z, yon, L / n / 2, ESYA[ct].hd); if (bosMu(q, 0.08)) l.push([x, z, yon, L / n, q]); else if (dur) break; } return l; };
      const yaz = (l) => { for (const [x, z, yon, en, q] of l) if (koy(ct, x, z, yon, { olcek: [en, 1, 1], kutusuz: true })) dolu.push(q); };
      let tamam = false; const D = Math.min(Lp - (vardi ? (kaldirimda(kp.x + gx * Lp, kp.z + gz * Lp) ? 0.45 : 2.05) : 0.6), 6.5); if (D > 2.4 && r() < 0.75) { // ön avlu: kapı yolunda kendiliğinden açıklık kalır
        const u0 = -0.6 - r(), u1 = on.L + 0.6 + r(), G = u1 - u0, [ax, az] = yer(on, u0, D), l = parca(ax, az, on.ex, on.ez, on.yon, G, false); if (l.length * 1.7 > G * 0.45) { yaz(l); for (const u of [u0 - 0.06, u1 + 0.06]) { const [bx, bz] = yer(on, u, D - 0.1); yaz(parca(bx, bz, -on.nx, -on.nz, on.yon + Math.PI / 2, D - 0.5, true)); } tamam = true; } }
      if (!tamam) for (const [s, yon] of karis([[on.L + 0.15, 1], [-0.15, -1]])) { const [ax, az] = yer(on, s, -0.3), l = parca(ax, az, on.ex * yon, on.ez * yon, on.yon, 8.5, true); if (!l.length) continue; yaz(l); const g = l.length * 1.7; if (g > 2 && r() < 0.7) { const [bx, bz] = yer(on, s + yon * (g + 0.06), -0.45); yaz(parca(bx, bz, -on.nx, -on.nz, on.yon + Math.PI / 2, 3.4 + r() * 3.4, true)); } }
    }

    // ---- eşya ----
    const alcak = t.kat <= 2; let odunVar = false; if (alcak && r() < 0.3) { const [enAz, enCok] = r() < 0.6 ? [0.12, 0.3] : [1, 6]; odunVar = !!acik('odunluk', { enAz, enCok, dene: mobil ? 10 : 22 }); }
    if (alcak && r() < 0.17) acik('branda', { enAz: 0.4, enCok: 6, don: 0.5 });
    if (!odunVar && olur(tek ? 0.34 + 0.34 * kir : 0.14)) { if (!dibe('odun', 'arka')) dibe('odunKisa', 'arka'); if (!mobil && r() < 0.35) acik('kutuk', { enAz: 0.6, enCok: 3, don: 3 }); }
    if (tek && r() < (0.03 + 0.3 * kir) * Math.min(1, daginik)) acik('tezek', { enAz: 0.5, enCok: 5, don: 6 });
    if (olur(tek ? 0.27 : 0.14)) acik('camasir' + Math.floor(r() * 3), { enAz: 0.9, enCok: 5, mev: r() < 0.22 ? 3 : YAZ, don: 0.3 });
    if (olur(0.36 * bakim)) dibe(r() < 0.6 || mobil ? 'bank' : 'kerevet', 'on', { mev: r() < 0.6 ? 3 : YAZ });
    if (olur(0.42 * bakim)) { dibe('saksi', 'on', { mev: YAZ }); if (!mobil && r() < 0.4) dibe('saksi', 'on', { mev: YAZ }); }
    if (olur(0.24)) dibe('varil', 'arka');
    if (!mobil) {
      if (olur(0.12)) acik('hali', { enAz: 0.5, enCok: 4, mev: YAZ, don: 0.4 });
      if (olur(0.17 * bakim)) { const m = acik('masa', { kenar: on, enAz: 0.5, enCok: 3.5, mev: YAZ, don: 0.8 }); if (m && r() < 0.5) dibe('sandalye', 'on', { mev: YAZ, renk: m.renk }); } else if (olur(0.16)) dibe('sandalye', 'on', { mev: YAZ });
      if (olur(0.3)) dibe('bidon', 'arka');
      if (t.kat <= 2 && olur(0.17)) dibe('merdiven', 'arka');
      if (tek && r() < 0.04 + 0.2 * kir) acik('tandir', { enAz: 0.7, enCok: 4.5, don: 6 }); else if (tek && r() < 0.05 + 0.08 * kir) acik('ocak', { enAz: 0.6, enCok: 4, don: 6 });
      if (r() < 0.09 * daginik) dibe('briket', 'arka'); if (r() < 0.06 * daginik) acik('kum', { enAz: 0.4, enCok: 4, don: 6 });
      if (olur(0.17)) dibe('bisiklet', 'on', { mev: YAZ }); if (olur(0.13)) acik('top', { kenar: on, enAz: 0.6, enCok: 4, mev: YAZ, don: 6 });
      if (olur(0.15)) { if (!acik('elarabasi', { enAz: 0.4, enCok: 3.5, don: 6, dene: 8 })) dibe('elarabasi', 'arka'); }
      if (olur(0.12 * bakim)) dibe('lastik', 'on', { mev: YAZ });
      if (tek && r() < 0.04 + 0.14 * kir) dibe('kumes', 'arka');
      if (olur(0.4)) dibe('komur', 'arka', { mev: KIS }); if (olur(0.5)) dibe('kurek', 'on', { mev: KIS });
    }
    // evin çevresi yine boşsa huyuna göre tamamlanır: aynı eşyadan en çok iki
    const bahceMi = (e) => URUN.has(e.t) || e.t === 'karik' || e.t === 'cit' || e.t === 'duvarcik' || e.t === 'basamak', enAzi = Math.round(({ sade: 4, bakimli: 7, olagan: 6.5, insaat: 5 }[huy] + r() * 4) * (mobil ? 0.45 : 1)), adet = (tur) => esya.filter((e) => e.t.startsWith(tur)).length;
    // sokak yüzü boş kalmasın: kapının iki yanında en az iki şey
    const onde = () => esya.filter((e) => !bahceMi(e) && !e.t.startsWith('ot') && Math.abs((e.x - on.ax) * on.nx + (e.z - on.az) * on.nz) < 1.1 && (e.x - on.ax) * on.ex + (e.z - on.az) * on.ez > 0 && (e.x - on.ax) * on.ex + (e.z - on.az) * on.ez < on.L).length;
    for (const [tur, mev = 3] of karis([['bank'], ['saksi', YAZ], ['kova'], ['odunKisa'], ['bidon'], ['varil'], ['bisiklet', YAZ], ['saksi', YAZ]])) { if (onde() >= (huy === 'sade' || mobil ? 1 : 2)) break; if (!esya.some((e) => e.t === tur)) dibe(tur, 'yalnizOn', { mev }); }
    const torba = karis([['odun', 'arka'], ['odunKisa', 'arka'], ['saksi', 'on', YAZ], ['saksi', 'on', YAZ], ['saksi', 'arka', YAZ], ['bidon', 'arka'], ['bidon', 'arka'], ['kova', 'on'], ['kova', 'arka'], ['varil', 'arka'], ['bank', 'on'], ['bisiklet', 'on', YAZ], ['merdiven', 'arka'], ...(huy === 'bakimli' ? [['lastik', 'on', YAZ], ['bank', 'arka']] : [['briket', 'arka'], ['varil', 'arka']]), ['camasir' + Math.floor(r() * 3), null, YAZ], ['hali', null, YAZ], ['elarabasi', null], ['kutuk', null]]);
    for (const [tur, tercih, mev = 3] of torba) { if (esya.filter((e) => !bahceMi(e)).length >= enAzi) break; if (adet(tur.replace(/\d$/, '')) >= (tur === 'saksi' ? 3 : 2) || (tur.startsWith('camasir') && adet('camasir'))) continue; if (tercih) dibe(tur, tercih, { mev }); else if (!mobil || ESYA[tur].uzak) acik(tur, { enAz: 0.6, enCok: 7, mev, don: 0.4 }); }
    // yazlık eşyanın yerinde kışın başka şey durur: aynı yere sığan, yalnız kışın görünen eş
    for (const e of esya.slice()) { const l = KIS_ES[e.t]; if (!l || e.mev !== YAZ || r() > 0.62) continue; const tur = l[Math.floor(r() * l.length)], E = ESYA[tur], s = e.dar ? Math.min(1, e.q.hd / E.hd) : 1, o = [1, 1, s]; esya.push({ ...e, t: tur, olcek: o, mev: KIS, renk: E.renk ? E.renk[Math.floor(r() * E.renk.length)] : null, q: dik(e.x, e.z, e.yon, Math.min(E.hw, e.q.hw), E.hd * s) }); }
    // duvar dibinde ve avlunun kıyısında kendiliğinden biten ot
    if (!mobil) { for (let i = Math.round((huy === 'bakimli' ? 1.5 : 4) * (0.5 + r())); i > 0; i--) { const b = 0.7 + r() * 0.7; dibe('ot', 'arka', { mev: YAZ, olcek: [b, 0.6 + r() * 0.8, 1] }); } for (let i = 0; i < 38; i++) { const e = kn[Math.floor(r() * kn.length)], [x, z] = yer(e, -4 + r() * (e.L + 8), 0.8 + r() * 9), m = otMik(x, z); if (m < 0.35 || r() > m) continue; const b = 0.8 + r() * 0.9; koy('otluk', x, z, r() * 6.3, { mev: YAZ, olcek: [b, 0.8 + r() * 1.1, b] }); } }
    return { esya, leke: V.length ? { v: new Float32Array(V), i: new Uint16Array(I) } : null, arac, kapi: kp, huy, alan: A };
  }
  return { evler, arsalar, plan, tanim: (ev) => T[ev.k], kapisi: (ev) => kapi(ev.k), kaldirimda };
}

// ================= eşya biçimleri (köşe renkli, dizinsiz üçgenler; +z ön, +x yan, taban y = 0) =================
const LIN = new Map(), lin = (h) => { let c = LIN.get(h); if (!c) { const n = parseInt(h.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; LIN.set(h, (c = [f(n >> 16), f((n >> 8) & 255), f(n & 255)])); } return c; };
const ton = (h, k) => { const c = lin(h); return [c[0] * k, c[1] * k, c[2] * k]; }, rk = (r) => (typeof r === 'string' ? lin(r) : r), TAU = Math.PI * 2;
class Yap {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = 0; }
  h(k = this.k++) { return rast(k * 1.37, 3.1, 7); } // sıradan sayı: biçim hep aynı
  uc(a, b, c, r, N = null, serbest = false) { // N: köşe normalleri; yüzden 75°'den çok sapan (keskin ağız, kıvrım) yüzünkiyle değişir. serbest: olduğu gibi (ot)
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q); if (l < 1e-10) return; const e = q.map((s) => s / l), n = !N ? [e, e, e] : serbest ? N : N.map((m) => (m[0] * e[0] + m[1] * e[1] + m[2] * e[2] < 0.26 ? e : m));
    r = rk(r); this.p.push(...a, ...b, ...c); this.n.push(...n[0], ...n[1], ...n[2]); this.c.push(...r, ...r, ...r); }
  dort(a, b, c, d, r, N = null) { this.uc(a, b, c, r, N && [N[0], N[1], N[2]]); this.uc(a, c, d, r, N && [N[0], N[2], N[3]]); }
  iki(a, b, c, d, r, r2 = r) { this.dort(a, b, c, d, r); this.dort(a, d, c, b, r2); } // iki yüzlü
  // kutu: ortası (x, y, z); yan: y ekseninde, eg: x ekseninde (öne eğim), yat: z ekseninde dönüş
  kutu(w, h, d, x, y, z, r, { yan = 0, eg = 0, yat = 0, ust = r, alt = false, on = r, inc = 1 } = {}) {
    const cy = Math.cos(yan), sy = Math.sin(yan), cx = Math.cos(eg), sx = Math.sin(eg), cz = Math.cos(yat), sz = Math.sin(yat), f = (a, b, c) => { const k = b > 0 ? inc : 1; let X = (a * w * k) / 2, Y = (b * h) / 2, Z = (c * d * k) / 2; [X, Y] = [X * cz - Y * sz, X * sz + Y * cz]; [Y, Z] = [Y * cx - Z * sx, Y * sx + Z * cx]; return [x + X * cy + Z * sy, y + Y, z - X * sy + Z * cy]; };
    this.dort(f(-1, -1, 1), f(1, -1, 1), f(1, 1, 1), f(-1, 1, 1), on); this.dort(f(1, -1, -1), f(-1, -1, -1), f(-1, 1, -1), f(1, 1, -1), r); this.dort(f(1, -1, 1), f(1, -1, -1), f(1, 1, -1), f(1, 1, 1), r); this.dort(f(-1, -1, -1), f(-1, -1, 1), f(-1, 1, 1), f(-1, 1, -1), r); this.dort(f(-1, 1, 1), f(1, 1, 1), f(1, 1, -1), f(-1, 1, -1), ust); if (alt) this.dort(f(-1, -1, -1), f(1, -1, -1), f(1, -1, 1), f(-1, -1, 1), r); return this;
  }
  // a'dan b'ye yuvarlak çubuk; uc: 1 başlangıç, 2 bitiş kapağı
  boru(a, b, r0, r, { n = 6, r1 = r0, uc = 0, ucR = r, duz = false } = {}) {
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1; t.forEach((v, i) => { t[i] = v / l; }); const q = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const N = (i) => { const f = (i / n) * TAU, c = Math.cos(f), s = Math.sin(f); return [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]; }, P = (o, m, e) => [o[0] + m[0] * e, o[1] + m[1] * e, o[2] + m[2] * e];
    for (let i = 0; i < n; i++) { const m = N(i), k = N(i + 1); this.dort(P(a, m, r0), P(a, k, r0), P(b, k, r1), P(b, m, r1), r, duz ? null : [m, k, k, m]); if (uc & 2) this.uc(b, P(b, m, r1), P(b, k, r1), ucR); if (uc & 1) this.uc(a, P(a, k, r0), P(a, m, r0), ucR); } return this;
  }
  // dik eksende torna; profil [[r, y], …] aşağıdan yukarı; renk(i, j) ya da tek renk; oyna: köşe oynaklığı
  torna(x, z, L, n, r, { duz = false, oyna = 0, y = 0 } = {}) {
    const f = typeof r === 'function' ? r : () => r, G = L.map(([a], j) => Array.from({ length: n }, (_, i) => (a && oyna ? a * (1 + (rast(i, j, 11) - 0.5) * oyna) : a))), P = (i, j) => { const a = (i / n) * TAU, q = G[j][i % n]; return [x + Math.sin(a) * q, y + L[j][1], z + Math.cos(a) * q]; };
    const nj = L.map((_, j) => { const a = L[Math.max(0, j - 1)], b = L[Math.min(L.length - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; }), N = (i, j) => { const a = (i / n) * TAU; return [Math.sin(a) * nj[j][0], nj[j][1], Math.cos(a) * nj[j][0]]; };
    for (let j = 0; j + 1 < L.length; j++) for (let i = 0; i < n; i++) { const c = f(i, j), a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1), m = duz ? null : [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)]; if (L[j][0] < 1e-6) this.uc(a, d, e, c, m && [m[0], m[2], m[3]]); else if (L[j + 1][0] < 1e-6) this.uc(a, b, d, c, m && [m[0], m[1], m[2]]); else this.dort(a, b, d, e, c, m); } return this;
  }
  // kumaş: f(u, v) → [x, y, z]; iki yüzlü, düzgün normalli; renk(u, v)
  bez(f, nu, nv, r) {
    const c = typeof r === 'function' ? r : () => r, e = 0.01, N = (u, v) => { const a = f(Math.max(0, u - e), v), b = f(Math.min(1, u + e), v), g = f(u, Math.max(0, v - e)), h = f(u, Math.min(1, v + e)), p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [h[0] - g[0], h[1] - g[1], h[2] - g[2]], m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...m) || 1; return m.map((s) => s / l); }, t = (m) => m.map((s) => -s);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const K = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]), P = K.map((q) => f(...q)), M = K.map((q) => N(...q)), q = c((i + 0.5) / nu, (j + 0.5) / nv); this.dort(...P, q, M); this.dort(P[0], P[3], P[2], P[1], q, [t(M[0]), t(M[3]), t(M[2]), t(M[1])]); } return this;
  }
  sekiz(x, y, z, a, b, c, r, yan = 0) { const s = Math.sin(yan), k = Math.cos(yan), f = (X, Y, Z) => [x + X * k + Z * s, y + Y, z - X * s + Z * k], U = f(0, b, 0), D = f(0, -b, 0), Q = [f(a, 0, 0), f(0, 0, -c), f(-a, 0, 0), f(0, 0, c)]; for (let i = 0; i < 4; i++) { this.uc(Q[i], Q[(i + 1) % 4], U, r); this.uc(Q[(i + 1) % 4], Q[i], D, r); } return this; } // sekiz yüzlü küme (yaprak, top)
  yaprak(x, y, z, boy, en, yon, yat, r) { const s = Math.sin(yon), c = Math.cos(yon), u = [x + s * boy * Math.cos(yat), y + boy * Math.sin(yat), z + c * boy * Math.cos(yat)], m = 0.45, o = [x + (u[0] - x) * m, y + (u[1] - y) * m + boy * 0.1, z + (u[2] - z) * m], a = [o[0] + c * en, o[1], o[2] - s * en], b = [o[0] - c * en, o[1], o[2] + s * en], k = [x, y, z]; this.uc(k, a, u, r); this.uc(k, u, b, r); this.uc(k, u, a, r); this.uc(k, b, u, r); return this; }
}
const AH = ['#8a7358', '#7c6850', '#96805f', '#6f5d48', '#a38c68'], KUTUK = ['#c9a876', '#b8935f', '#d3b689', '#a98658', '#bd9b6b'], TOPRAK = '#5b4530';
const KILIM = ['#8e2a26', '#2b3a5c', '#d9c7a0', '#8e2a26', '#c98a2e', '#3f5a40', '#d9c7a0', '#6e2030'];
const sebze = (o, s, fn) => { const c = ton(TOPRAK, 0.9), d = ton(TOPRAK, 1.15), L = 1.2; o.dort([-L, 0, 0.27], [L, 0, 0.27], [L, 0.13, 0.05], [-L, 0.13, 0.05], d); o.dort([L, 0, -0.27], [-L, 0, -0.27], [-L, 0.13, -0.05], [L, 0.13, -0.05], c); o.dort([-L, 0.13, 0.05], [L, 0.13, 0.05], [L, 0.13, -0.05], [-L, 0.13, -0.05], d); fn?.(); };
const giysi = [ // ipe asılı: [en, boy, renk, tür]
  [[1.35, 1.05, '#e9e6de', 'c'], [0.52, 0.6, '#3e6c9e', 't'], [0.4, 0.92, '#2c3644', 'p'], [0.55, 0.8, '#b8443a', 'c'], [0.42, 0.5, '#e6c33c', 't'], [1.2, 1, '#9fb7c9', 'c'], [0.5, 0.62, '#efece4', 't'], [0.38, 0.88, '#5b4a3c', 'p'], [0.5, 0.78, '#5f8f63', 'c']],
  [[0.55, 0.65, '#efece4', 't'], [0.55, 0.65, '#7a2f36', 't'], [0.42, 0.95, '#39424c', 'p'], [0.42, 0.95, '#4c5f7d', 'p'], [0.5, 0.8, '#d9cdb2', 'c'], [1.5, 1.1, '#d88f8f', 'c'], [1.3, 1.05, '#ebe7dc', 'c'], [0.36, 0.45, '#5ea0b8', 't']],
  [[1.45, 1.15, '#c4b7d6', 'c'], [1.3, 1.1, '#eeeae0', 'c'], [0.55, 0.8, '#d7a94a', 'c'], [0.3, 0.4, '#d9695f', 't'], [0.3, 0.4, '#6fa57a', 't'], [0.32, 0.62, '#6d86ad', 'p'], [0.5, 0.62, '#35506e', 't'], [0.6, 0.85, '#b34f4f', 'c'], [0.4, 0.9, '#6b6258', 'p']]];
const camasir = (v) => (o, s) => {
  for (const x of [-2.02, 2.02]) { o.boru([x, -0.12, 0], [x, 1.92, 0], 0.032, '#7d8286', { n: s ? 4 : 6, uc: 2 }); o.kutu(0.04, 0.045, 0.72, x, 1.86, 0, '#6d7276'); }
  const G = giysi[v], y0 = 1.865, sark = (x) => y0 - 0.09 * (1 - (x / 2.02) ** 2); let i = 0;
  for (const z of [-0.3, 0.3]) {
    const n = s ? 3 : 8; for (let k = 0; k < n; k++) { const a = -2.02 + (4.04 * k) / n, b = -2.02 + (4.04 * (k + 1)) / n; o.boru([a, sark(a), z], [b, sark(b), z], 0.006, '#d7d3c8', { n: 3 }); }
    for (let x = -1.85 + (z > 0 ? 0.12 : 0); i < G.length; i++) { const [en, boy, r, t] = G[i]; if (x + en > 1.9) break; const c = x + en / 2, k = 0.03 + 0.03 * o.h(), f = o.h() * 6, dal = (u, w) => z + Math.sin(u * 7 + f) * k * w * 1.4 + Math.sin(w * 3 + f) * 0.05 * w, P = (X, w) => { const u = (X - x) / en; return [X, sark(X) - 0.004 - boy * w - (t === 'c' ? 0.03 * Math.sin(u * Math.PI) * w : 0), dal(u, w)]; }, R = lin(r), koyu = R.map((q) => q * 0.86);
      if (t === 'c') { o.bez((u, w) => P(x + en * u, w), s ? 2 : 5, s ? 1 : 3, (u) => (r === '#e9e6de' || (u > 0.12 && u < 0.88) ? R : koyu)); if (!s) o.bez((u, w) => { const q = P(x + en * u, w * 0.1); return [q[0], q[1] + 0.008, q[2] + 0.012]; }, 3, 1, R); }
      else if (t === 't') { o.bez((u, w) => P(c + (u - 0.5) * en * 0.6, w), s ? 1 : 2, s ? 1 : 2, R); for (const q of [-1, 1]) { const X = (e, w) => { const a = P(c + q * en * (0.3 + 0.2 * e), 0); return [a[0], a[1] - boy * (0.04 + 0.12 * e + w * 0.24), a[2] + 0.02 * e]; }; o.iki(X(0, -0.12), X(0, 1), X(1, 1), X(1, 0), R, koyu); } }
      else for (const q of [-1, 1]) o.bez((u, w) => { const a = P(c + (q * en * (u * 0.46 + 0.02)) * (1 + 0.25 * w), w); return a; }, 1, s ? 1 : 3, q > 0 ? R : koyu);
      if (!s) for (const e of [0.08, 0.92]) o.kutu(0.014, 0.05, 0.02, x + en * (t === 't' ? 0.5 + (e - 0.5) * 0.6 : e), sark(x + en * e) + 0.006, z, o.h() < 0.5 ? '#cf4b3a' : '#e6d27a'); // mandal
      x += en + 0.05 + o.h() * 0.12;
    }
  }
};
const odunYig = (W) => (o, s) => { // önden kesik uçlar görünür; üstte sac örtü, iki yanda kazık
  const H = 1, d = 0.13, nx = Math.floor((W * 2 - 0.14) / d), ny = 8, kok = ton('#3a2c20', 1); o.kutu(W * 2 - 0.1, H, 0.5, 0, H / 2, -0.02, ton('#6b573f', 0.8), { on: kok, ust: '#7a6549' });
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -W + 0.12 + (i + (j % 2 ? 0.5 : 0)) * d, y = 0.066 + j * 0.121, q = o.h(), z = 0.235 + q * 0.06, R = 0.052 + o.h() * 0.014, c = lin(KUTUK[Math.floor(o.h() * 5)]); if (x > W - 0.08) continue; if (s) { if ((i + j) % 2) o.dort([x - R * 1.1, y - R * 1.1, 0.26], [x + R * 1.1, y - R * 1.1, 0.26], [x + R * 1.1, y + R * 1.1, 0.26], [x - R * 1.1, y + R * 1.1, 0.26], c); } else o.boru([x, y, 0.2], [x, y, z], R, AH[Math.floor(q * 5)], { n: 5, uc: 2, ucR: c, duz: true }); }
  for (const x of [-W + 0.03, W - 0.03]) o.boru([x, -0.1, 0.14], [x, 1.2, 0.12], 0.03, '#6b5842', { n: s ? 3 : 5, uc: 2 });
  const sac = '#8b8f8e', n = s ? 1 : Math.round(W * 7); for (let i = 0; i < n; i++) { const a = -W + (W * 2 * i) / n, b = -W + (W * 2 * (i + 1)) / n, e = s ? 0 : i % 2 ? 0.018 : -0.004, f = s ? 0 : i % 2 ? -0.004 : 0.018; o.iki([a, 1.03 + e, 0.36], [b, 1.03 + f, 0.36], [b, 1.12 + f, -0.3], [a, 1.12 + e, -0.3], i % 5 === 3 ? '#8f6a52' : sac, '#5d605f'); }
  if (!s) { o.kutu(0.2, 0.1, 0.2, -W * 0.5, 1.13, 0.1, '#a7a197', { yan: 0.3 }); o.kutu(0.3, 0.09, 0.14, W * 0.45, 1.13, -0.02, '#9c9789', { yan: -0.4 }); }
};
const cicek = (o, s, x, y, z, R, renk, yes = '#4f7a3a') => { if (s) { o.sekiz(x, y + R * 0.75, z, R * 1.05, R * 0.95, R * 1.05, yes, 0.4); o.sekiz(x + R * 0.2, y + R * 1.6, z + R * 0.25, R * 0.45, R * 0.3, R * 0.45, renk); return; } for (let i = 0; i < 11; i++) o.yaprak(x, y, z, R * (1.1 + o.h() * 0.7), R * 0.34, i * 2.4, 0.35 + o.h() * 0.9, ton(yes, 0.8 + o.h() * 0.5)); for (let i = 0; i < 5; i++) { const a = i * 1.9 + o.h(); o.sekiz(x + Math.sin(a) * R * 0.55, y + R * (0.92 + o.h() * 0.34), z + Math.cos(a) * R * 0.55, R * 0.24, R * 0.18, R * 0.24, ton(renk, 0.85 + o.h() * 0.3), a); } };
const sandalyeCiz = (o, s, x, z, yan) => { // tek parça plastik sandalye; beyaz: renk örnekten gelir
  const c = Math.cos(yan), k = Math.sin(yan), f = (a, b) => [x + a * c + b * k, z - a * k + b * c], q = (w, h, d, a, y, b, o2 = {}) => { const [X, Z] = f(a, b); o.kutu(w, h, d, X, y, Z, ton('#ffffff', o2.t ?? 0.95), { yan, ...o2 }); };
  q(0.43, 0.035, 0.42, 0, 0.43, 0.02); q(0.42, 0.4, 0.03, 0, 0.66, -0.23, { eg: -0.16 }); if (!s) { q(0.3, 0.05, 0.034, 0, 0.88, -0.27, { eg: -0.16 }); for (const e of [-1, 1]) { q(0.045, 0.025, 0.36, e * 0.225, 0.64, 0, { t: 0.9 }); q(0.03, 0.2, 0.035, e * 0.225, 0.54, 0.16, { t: 0.85 }); } }
  for (const e of [-1, 1]) for (const g of [-1, 1]) q(0.04, 0.43, 0.04, e * 0.19, 0.215, g * 0.18 + 0.01, { t: 0.8, yat: -e * 0.06 });
};
const otBicimi = (o, s, L) => { const Y = ['#6f8440', '#7f9246', '#5d7a38', '#8a9850', '#a09a5c'], U = [0, 1, 0]; for (const [x, z, k] of L) for (let i = 0, n = s ? 4 : 11; i < n; i++) { const a = i * 2.4 + x * 5, e = (s ? 0.034 : 0.013) * k, ux = Math.cos(a) * e, uz = -Math.sin(a) * e, bx = x + Math.sin(a) * 0.035 * k, bz = z + Math.cos(a) * 0.035 * k, y = (0.4 + 0.6 * o.h()), h = (0.12 + 0.2 * y) * k, R = (0.17 - 0.08 * y) * k, p = [bx + Math.sin(a) * R, h, bz + Math.cos(a) * R * 0.75], c = lin(Y[Math.floor(o.h() * 5)]); o.uc([bx - ux, -0.04, bz - uz], [bx + ux, -0.04, bz + uz], p, c, [U, U, U], true); o.uc([bx + ux, -0.04, bz + uz], [bx - ux, -0.04, bz - uz], p, c, [U, U, U], true);  } };
const CIZ = {
  odun: odunYig(1.08), odunKisa: odunYig(0.68),
  kutuk(o, s) { o.boru([-0.25, -0.03, 0], [-0.25, 0.4, 0], 0.23, AH[1], { n: s ? 6 : 9, r1: 0.21, uc: 2, ucR: '#c3a272' }); o.boru([-0.22, 0.43, 0.02], [0.16, 0.86, 0.1], 0.017, '#a98a5c', { n: 4 }); o.kutu(0.06, 0.2, 0.03, -0.24, 0.45, 0.02, '#5a5f63', { yat: -0.7 }); for (let i = 0; i < (s ? 4 : 8); i++) { const a = i * 2.1, R = 0.32 + o.h() * 0.2, x = 0.2 + Math.cos(a) * R * 0.8, z = Math.sin(a) * R * 0.8, y = i % 3 === 2 ? 0.14 : 0.055; o.kutu(0.38, 0.09, 0.1, x, y, z, AH[i % 5], { yan: a * 1.7, on: KUTUK[i % 5], ust: KUTUK[(i + 2) % 5] }); } },
  tezek(o, s) { const n = s ? 9 : 13, m = s ? 5 : 9, L = Array.from({ length: m + 1 }, (_, j) => { const t = j / m; return [j === m ? 0 : 0.72 * Math.sqrt(1 - t * t * 0.96), t * 1.35 - 0.03]; }), R = ['#5c4932', '#6d583d', '#524029', '#7a6547', '#65513a']; o.torna(0, 0, L, n, (i, j) => ton(R[Math.floor(rast(i, j, 3) * 5)], 0.85 + rast(j, i, 4) * 0.35), { duz: true, oyna: 0.09 }); },
  briket(o, s) { const R = ['#a29d93', '#969187', '#aca79c']; if (s) { o.kutu(1.2, 0.6, 0.6, 0, 0.36, 0, R[0]); o.kutu(0.8, 0.2, 0.6, -0.2, 0.76, 0, R[2]); } else for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { if (j === 3 && (i === 2 || o.h() < 0.25)) continue; if (i === 1 && k === 1 && j < 2) continue; o.kutu(0.385, 0.188, 0.19, (i - 1) * 0.4 + (o.h() - 0.5) * 0.02, 0.16 + j * 0.2, (k - 1) * 0.2, ton(R[Math.floor(o.h() * 3)], 0.92 + o.h() * 0.16)); } for (const z of [-0.24, 0, 0.24]) o.kutu(1.2, 0.07, 0.09, 0, 0.03, z, '#8b7352'); },
  kum(o, s) { const n = s ? 9 : 14, L = s ? [[0.95, -0.05], [0.6, 0.28], [0, 0.6]] : [[0.98, -0.05], [0.84, 0.09], [0.6, 0.28], [0.34, 0.48], [0.13, 0.59], [0, 0.61]]; o.torna(0, 0, L, n, (i, j) => ton('#a8946f', 0.9 + rast(i, j, 6) * 0.18), { oyna: 0.16 }); o.boru([0.3, 0.3, 0.25], [0.62, 1.25, 0.5], 0.018, '#b08d5a', { n: 4 }); if (!s) o.iki([0.17, 0.36, 0.28], [0.36, 0.32, 0.14], [0.27, 0.1, 0.05], [0.12, 0.13, 0.16], '#6b7074'); },
  varil(o, s) { const w = '#ffffff', L = s ? [[0.28, 0], [0.285, 0.88], [0.25, 0.86], [0, 0.86]] : [[0.27, 0], [0.285, 0.02], [0.275, 0.05], [0.275, 0.28], [0.29, 0.3], [0.275, 0.32], [0.275, 0.56], [0.29, 0.58], [0.275, 0.6], [0.275, 0.84], [0.288, 0.87], [0.27, 0.88], [0.262, 0.855], [0, 0.855]]; o.torna(0, 0, L, s ? 8 : 16, (i, j) => (j >= L.length - 2 ? ton('#4d5357', 1) : ton(w, 0.62 + rast(i, j, 8) * 0.12)));  },
  bidon(o, s) { for (const [x, z, t, w] of [[-0.36, 0.01, 0.1, 1], [-0.03, -0.02, -0.15, 0.94]]) { o.kutu(0.27, 0.34, 0.2, x, 0.17, z, ton('#ffffff', 0.86 * w), { yan: t }); o.kutu(0.26, 0.08, 0.19, x, 0.38, z, ton('#ffffff', 0.92 * w), { yan: t, inc: 0.62 }); o.boru([x + 0.07, 0.41, z], [x + 0.07, 0.47, z], 0.03, '#2b2e30', { n: s ? 4 : 7, uc: 2 }); if (!s) o.kutu(0.14, 0.022, 0.03, x - 0.04, 0.46, z, ton('#ffffff', 0.8), { yan: t }); } o.torna(0.34, 0.02, [[0.11, 0], [0.145, 0.27], [0.152, 0.275], [0.135, 0.265], [0.12, 0.2], [0, 0.2]], s ? 7 : 12, (i, j) => (j < 2 ? ton('#6d7276', 1.1) : j < 3 ? '#54595c' : '#6f8792')); if (!s) o.boru([0.2, 0.275, 0.02], [0.26, 0.4, 0.05], 0.006, '#6d7276', { n: 3 }).boru([0.26, 0.4, 0.05], [0.42, 0.4, 0.05], 0.006, '#6d7276', { n: 3 }).boru([0.42, 0.4, 0.05], [0.48, 0.275, 0.02], 0.006, '#6d7276', { n: 3 }); },
  merdiven(o, s) { const a = [0.38, -0.02], b = [-0.42, 2.75], y = (t) => a[1] + (b[1] - a[1]) * t, z = (t) => a[0] + (b[0] - a[0]) * t; for (const x of [-1, 1]) o.boru([x * 0.22, y(0), z(0)], [x * 0.18, y(1), z(1)], 0.028, '#8b7656', { n: 4, uc: 2, duz: true }); const n = s ? 6 : 9; for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.4), w = 0.22 - 0.04 * t; o.boru([-w - 0.02, y(t), z(t) + 0.02], [w + 0.02, y(t), z(t) + 0.02], 0.018, '#9c8663', { n: 4, duz: true }); } },
  tandir(o, s) { const kil = (i, j) => ton('#a3835d', 0.88 + rast(i, j, 9) * 0.22); o.torna(0, 0, [[0.66, -0.04], [0.63, 0.2], [0.53, 0.38], [0.38, 0.46], [0.31, 0.47], [0.28, 0.44]], s ? 9 : 16, kil, { oyna: 0.05 }); o.torna(0, 0, [[0.28, 0.44], [0.32, 0.2], [0.3, 0.06], [0, 0.05]], s ? 9 : 16, (i, j) => (j < 1 ? '#3a2c22' : '#1c1714')); if (!s) { o.torna(0.05, 0.5, [[0.16, 0], [0.12, 0.03], [0, 0.04]], 8, '#8c8780'); o.boru([0.48, 0.05, 0.42], [0.62, 0.72, 0.08], 0.012, '#4a4d4f', { n: 4 }); } },
  ocak(o, s) { for (const [x, z, t] of [[-0.24, 0, 1.57], [0.24, 0, 1.57], [0, -0.26, 0]]) o.kutu(0.39, 0.19, 0.19, x, 0.09, z, ton('#8f8a80', 0.9), { yan: t, ust: '#6d685f' }); o.torna(0, 0, [[0, 0.21], [0.17, 0.22], [0.25, 0.32], [0.26, 0.46], [0.275, 0.47], [0.24, 0.455], [0, 0.44]], s ? 8 : 14, (i, j) => (j < 4 ? ton('#2b2a29', 1) : '#6b6156')); o.torna(0, 0.05, [[0.2, 0.0], [0.12, 0.05], [0, 0.06]], 7, '#77726b'); for (let i = 0; i < (s ? 2 : 4); i++) o.boru([-0.05 + i * 0.05, 0.05, 0.05], [-0.14 + i * 0.1, 0.04, 0.44], 0.022, AH[i], { n: 4, uc: 2, ucR: KUTUK[i] }); },
  camasir0: camasir(0), camasir1: camasir(1), camasir2: camasir(2),
  hali(o, s) { for (const x of [-1.14, 1.14]) { o.boru([x, -0.1, 0], [x, 1.2, 0], 0.035, '#74797c', { n: s ? 4 : 7, uc: 2 }); } o.boru([-1.2, 1.17, 0], [1.2, 1.17, 0], 0.03, '#74797c', { n: s ? 4 : 7, uc: 3 }); // kilim borudan iki yana sarkar
    const kilim = (x0, w, on, ark, R) => o.bez((u, v) => { const L = on + ark + 0.12, q = v * L, x = x0 + w * u, dal = Math.sin(u * 5 + x0) * 0.012; if (q < on) return [x, 1.2 - (on - q), 0.045 + dal + 0.02 * (1 - q / on)]; if (q < on + 0.12) { const a = ((q - on) / 0.12) * Math.PI; return [x, 1.2 + Math.sin(a) * 0.012, 0.045 * Math.cos(a)]; } return [x, 1.2 - (q - on - 0.12), -0.045 - dal]; }, s ? 5 : 11, s ? 6 : 14, R);
    kilim(-1.02, 1.25, 0.95, 0.75, (u, v) => { const i = Math.floor(u * 11), j = Math.floor(v * 14); if (i === 0 || i === 10) return lin('#2b2430'); return lin(Math.abs(i - 5) + (j % 6) === 4 || Math.abs(i - 5) === (j % 6) ? '#d9c7a0' : KILIM[Math.floor(v * 14 / 2) % 8]); }); kilim(0.36, 0.66, 0.6, 0.5, (u, v) => lin(['#40566b', '#d2c4a4', '#a44a34', '#40566b'][Math.floor(v * 14) % 4])); },
  saksi(o, s) { [['#c9a72f', '#c63a34', -0.36], ['#5d7f59', '#e2779b', 0.0], ['#b9bcbb', '#c93a2f', 0.36]].forEach(([t, c, x], i) => { const h = 0.24 + (i === 1 ? 0.05 : 0), z = (i - 1) * 0.02; if (i === 1) o.kutu(0.23, h, 0.23, x, h / 2, z, t, { ust: '#4a382a', yan: 0.1 }); else o.torna(x, z, [[0.105, 0], [0.12, h], [0.105, h - 0.02], [0, h - 0.02]], s ? 6 : 10, (q, j) => (j < 1 ? lin(t) : lin('#4a382a'))); cicek(o, s, x, h - 0.01, z, 0.13 + 0.02 * i, c); }); },
  lastik(o, s) { const n = s ? 9 : 16, L = [[0.3, 0], [0.33, 0.05], [0.33, 0.15], [0.29, 0.2], [0.22, 0.2], [0.19, 0.15], [0, 0.15]]; o.torna(0, 0, L, n, (i, j) => (j < 5 ? ton('#d9d5ca', 0.9) : '#4a382a')); cicek(o, s, 0, 0.15, 0, 0.2, '#d8632f', '#55803d'); },
  bank(o, s) { for (const z of [-0.11, 0.02, 0.15]) o.kutu(1.5, 0.035, 0.115, 0, 0.44, z, z ? '#8d6b45' : '#7f5f3c'); for (const x of [-0.6, 0.6]) { o.kutu(0.05, 0.43, 0.05, x, 0.215, 0.15, '#6f5436'); o.kutu(0.05, 0.84, 0.05, x, 0.42, -0.19, '#6f5436'); if (!s) o.kutu(0.04, 0.05, 0.36, x, 0.38, 0, '#6f5436'); } for (const y of s ? [0.72] : [0.63, 0.78]) o.kutu(1.5, s ? 0.2 : 0.1, 0.025, 0, y, -0.165, '#86653f'); o.kutu(0.62, 0.05, 0.36, -0.3, 0.482, 0.02, '#8e2a26', { ust: '#9c3630' }); if (!s) o.kutu(0.1, 0.052, 0.362, -0.3, 0.483, 0.02, '#d9c7a0'); },
  kerevet(o, s) { o.kutu(1.94, 0.07, 0.9, 0, 0.4, 0, '#7d6241'); for (const x of [-0.9, 0.9]) for (const z of [-0.38, 0.38]) o.kutu(0.07, z < 0 ? 0.82 : 0.4, 0.07, x, z < 0 ? 0.41 : 0.2, z, '#6b5236'); o.kutu(1.87, 0.07, 0.04, 0, 0.76, -0.4, '#7d6241'); if (!s) { o.kutu(1.87, 0.05, 0.03, 0, 0.58, -0.4, '#7d6241'); for (const x of [-0.92, 0.92]) o.kutu(0.04, 0.06, 0.78, x, 0.64, 0, '#7d6241'); } const n = s ? 4 : 8; for (let i = 0; i < n; i++) { const w = 1.8 / n; o.kutu(w + 0.002, 0.045, 0.84, -0.9 + w * (i + 0.5), 0.455, 0.01, KILIM[(i * (s ? 2 : 1)) % 8]); } for (const [x, r] of [[-0.55, '#a23c34'], [0.1, '#31476b'], [0.62, '#a23c34']]) o.kutu(0.5, 0.3, 0.13, x, 0.62, -0.29, r, { eg: -0.22, inc: 0.93 }); },
  masa(o, s) { o.kutu(0.78, 0.03, 0.78, 0, 0.72, 0, ton('#ffffff', 0.97)); if (!s) o.kutu(0.72, 0.05, 0.72, 0, 0.685, 0, ton('#ffffff', 0.82)); for (const x of [-1, 1]) for (const z of [-1, 1]) o.kutu(0.055, 0.7, 0.055, x * 0.32, 0.35, z * 0.32, ton('#ffffff', 0.84), { yat: x * 0.04 }); sandalyeCiz(o, s, -0.78, 0.04, 1.62); sandalyeCiz(o, s, 0.8, -0.03, -1.45); if (!s) { o.torna(0.08, 0.05, [[0.05, 0.735], [0.075, 0.76], [0.06, 0.86], [0.03, 0.89], [0, 0.9]], 8, '#8d9396'); for (const x of [-0.16, 0.24]) o.torna(x, -0.1, [[0.025, 0.735], [0.018, 0.77], [0.026, 0.81], [0, 0.8]], 6, '#a5441f'); } },
  sandalye(o, s) { sandalyeCiz(o, s, 0, 0, 0); },
  bisiklet(o, s) { // çocuk bisikleti, x boyunca; gövde beyaz (renk örnekten)
    const w = '#ffffff', R = 0.2, n = s ? 8 : 14; for (const x of [-0.34, 0.34]) { for (let i = 0; i < n; i++) { const f = (a, r, z) => [x + Math.cos(a) * r, R + Math.sin(a) * r, z], a = (i / n) * TAU, b = ((i + 1) / n) * TAU, L = '#25272a'; o.dort(f(a, R, 0.018), f(a, R, -0.018), f(b, R, -0.018), f(b, R, 0.018), L); o.dort(f(a, R - 0.036, 0.016), f(a, R, 0.018), f(b, R, 0.018), f(b, R - 0.036, 0.016), L); o.dort(f(a, R, -0.018), f(a, R - 0.036, -0.016), f(b, R - 0.036, -0.016), f(b, R, -0.018), L); if (!s && i % 2) o.boru(f(a, 0.01, 0), f(a, R - 0.03, 0), 0.0035, '#b9bdc0', { n: 3 }); } o.boru([x, R, -0.04], [x, R, 0.04], 0.018, '#8d9296', { n: 5, uc: 3 }); }
    const t = (a, b, r = 0.014, c = w) => o.boru(a, b, r, c, { n: s ? 3 : 5 }); t([-0.34, R, 0.03], [-0.1, 0.47, 0]); t([-0.34, R, -0.03], [-0.1, 0.47, 0]); t([-0.34, R, 0.03], [-0.04, 0.2, 0]); t([-0.04, 0.2, 0], [-0.13, 0.56, 0]); t([-0.04, 0.2, 0], [0.24, 0.52, 0], 0.018); t([-0.1, 0.45, 0], [0.24, 0.55, 0]); t([0.34, R, 0.03], [0.23, 0.56, 0.012]); t([0.34, R, -0.03], [0.23, 0.56, -0.012]); t([0.23, 0.54, 0], [0.21, 0.66, 0], 0.012, '#9ba0a3'); t([0.19, 0.69, -0.21], [0.21, 0.66, 0], 0.011, '#9ba0a3'); t([0.21, 0.66, 0], [0.19, 0.69, 0.21], 0.011, '#9ba0a3');
    o.kutu(0.2, 0.045, 0.12, -0.14, 0.58, 0, '#26282b', { yat: 0.06 }); for (const z of [-0.21, 0.21]) o.kutu(0.09, 0.03, 0.03, 0.165, 0.69, z * 0.98, '#26282b'); if (!s) { for (const [x, y, z] of [[0.05, 0.12, 0.09], [-0.13, 0.28, -0.09]]) { t([-0.04, 0.2, Math.sign(z) * 0.04], [x, y, z * 0.7], 0.008, '#8d9296'); o.kutu(0.08, 0.018, 0.06, x, y, z, '#26282b'); } } o.boru([-0.2, 0.22, 0.05], [-0.24, 0.0, 0.17], 0.009, '#8d9296', { n: 3 }); },
  top(o, s) { const n = s ? 6 : 10, m = s ? 4 : 7; o.torna(0, 0, Array.from({ length: m + 1 }, (_, j) => { const a = -Math.PI / 2 + (Math.PI * j) / m; return [j === 0 || j === m ? 0 : Math.cos(a) * 0.115, 0.115 + Math.sin(a) * 0.115]; }), n, (i, j) => ((i + j * 2) % 5 === 0 ? ton('#3a3d42', 1) : ton('#ffffff', 0.95))); },
  elarabasi(o, s) { const w = ton('#ffffff', 0.85), ic = ton('#ffffff', 0.55), a = [[-0.3, 0.6, 0.36], [0.3, 0.6, 0.36], [0.3, 0.6, -0.36], [-0.3, 0.6, -0.36]], b = [[-0.17, 0.33, 0.2], [0.17, 0.33, 0.2], [0.17, 0.33, -0.26], [-0.17, 0.33, -0.26]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o.iki(b[i], b[j], a[j], a[i], w, ic); } o.iki(b[3], b[2], b[1], b[0], w, ic);
    for (const x of [-1, 1]) { o.boru([x * 0.06, 0.2, 0.6], [x * 0.2, 0.36, 0.1], 0.016, '#565b5e', { n: 4 }); o.boru([x * 0.2, 0.36, 0.1], [x * 0.27, 0.6, -0.74], 0.016, '#565b5e', { n: 4 }); o.boru([x * 0.27, 0.6, -0.64], [x * 0.272, 0.61, -0.76], 0.022, '#25272a', { n: 5, uc: 2 }); o.boru([x * 0.2, 0.34, -0.2], [x * 0.24, 0, -0.28], 0.015, '#565b5e', { n: 4 }); }
    const n = s ? 8 : 12; o.boru([-0.045, 0.19, 0.6], [0.045, 0.19, 0.6], 0.19, '#25272a', { n, uc: 3, ucR: '#4c5054' }); },
  romork(o, s) { const w = ton('#ffffff', 0.85), ic = ton('#ffffff', 0.6), S = '#33373a'; o.kutu(1.7, 0.08, 2.9, 0, 0.86, -0.6, w, { ust: '#8b7a63', alt: true }); for (const x of [-1, 1]) { o.kutu(0.05, 0.42, 2.9, x * 0.84, 1.11, -0.6, w); o.kutu(0.12, 0.13, 2.7, x * 0.42, 0.755, -0.6, S); if (!s) for (const z of [-1.95, -1.05, -0.15, 0.75]) o.kutu(0.03, 0.42, 0.06, x * 0.88, 1.11, z, ic); } o.kutu(1.7, 0.42, 0.05, 0, 1.11, 0.83, w); o.kutu(1.7, 0.42, 0.05, 0, 1.11, -2.03, w); if (!s) for (const x of [-0.5, 0, 0.5]) o.kutu(0.06, 0.42, 0.03, x, 1.11, -2.07, ic);
    o.boru([-0.42, 0.72, 0.7], [0, 0.55, 2.02], 0.045, S, { n: 5 }); o.boru([0.42, 0.72, 0.7], [0, 0.55, 2.02], 0.045, S, { n: 5 }); o.kutu(0.12, 0.05, 0.2, 0, 0.55, 2.03, S); o.boru([0.12, 0, 1.6], [0.12, 0.66, 1.6], 0.03, S, { n: 5 }); o.kutu(0.18, 0.03, 0.18, 0.12, 0.015, 1.6, S); o.boru([-0.8, 0.4, -0.85], [0.8, 0.4, -0.85], 0.05, S, { n: 5 }); for (const x of [-1, 1]) { o.boru([x * 0.64, 0.4, -0.85], [x * 0.86, 0.4, -0.85], 0.4, '#232527', { n: s ? 9 : 16, uc: 3, ucR: '#2c2e30' }); o.boru([x * 0.75, 0.4, -0.85], [x * 0.872, 0.4, -0.85], 0.2, '#b9b4a6', { n: s ? 6 : 10, uc: x > 0 ? 2 : 2 }); } },
  komur(o, s) { [[-0.3, 0, 0, 0.1], [0.28, 0.02, 0, -0.12], [-0.02, 0, 0.27, 0.05]].forEach(([x, z, y, t], i) => { const c = ton(['#d9d4c4', '#c9c6ba', '#d3c39d'][i], 0.95); if (s) o.kutu(0.54, 0.26, 0.42, x, y + 0.13, z, c, { yan: t, inc: 0.82 }); else { o.kutu(0.56, 0.15, 0.44, x, y + 0.08, z, c, { yan: t, inc: 1.04 }); o.kutu(0.58, 0.13, 0.46, x, y + 0.215, z, c, { yan: t, inc: 0.72 }); o.kutu(0.2, 0.1, 0.012, x, y + 0.1, z + 0.235, ['#3b4a5a', '#7a2d28', '#3f5a40'][i], { yan: t }); } }); if (!s) for (let i = 0; i < 6; i++) o.sekiz(0.5 - o.h() * 0.2, 0.035, 0.16 + o.h() * 0.14, 0.05, 0.04, 0.045, '#1b1a1a', i); },
  kumes(o, s) { const T = '#8a7250'; for (const x of [-0.58, 0.58]) for (const z of [-0.36, 0.36]) o.kutu(0.05, 1, 0.05, x, 0.5, z, '#6f5a3e'); o.kutu(1.2, 0.04, 0.76, 0, 0.26, 0, T); o.kutu(1.16, 0.62, 0.03, 0, 0.58, -0.35, T); for (const x of [-0.58, 0.58]) o.kutu(0.03, 0.62, 0.7, x, 0.58, 0, T); o.kutu(0.5, 0.62, 0.03, -0.33, 0.58, 0.35, '#7d6646'); o.dort([-0.08, 0.28, 0.33], [0.57, 0.28, 0.33], [0.57, 0.9, 0.33], [-0.08, 0.9, 0.33], '#241f1a'); const n = s ? 3 : 9; for (let i = 0; i < n; i++) o.kutu(0.012, 0.62, 0.012, -0.06 + (0.62 * i) / (n - 1), 0.59, 0.36, '#9ea3a4'); if (!s) for (const y of [0.42, 0.58, 0.74]) o.kutu(0.64, 0.01, 0.01, 0.25, y, 0.364, '#9ea3a4'); o.iki([-0.7, 0.92, 0.48], [0.7, 0.92, 0.48], [0.7, 1.12, -0.46], [-0.7, 1.12, -0.46], '#8b8f8e', '#55524b'); },
  kurek(o, s) { o.boru([0, 0.16, 0.13], [0, 1.35, -0.13], 0.016, '#b08d5a', { n: s ? 3 : 5, uc: 2 }); o.iki([-0.22, 0.02, 0.17], [0.22, 0.02, 0.17], [0.2, 0.33, 0.1], [-0.2, 0.33, 0.1], '#b5392d', '#8f2c23'); },
  kova(o, s) { const w = '#ffffff', L = [[0.1, 0], [0.135, 0.26], [0.142, 0.27], [0.128, 0.255], [0, 0.2]]; o.torna(-0.2, 0.02, L, s ? 7 : 12, (i, j) => (j < 3 ? lin(w) : lin('#5f7f8c'))); if (!s) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI, b = ((i + 1) / 5) * Math.PI; o.boru([-0.2 + Math.cos(a) * 0.14, 0.26 - Math.sin(a) * 0.05, 0.02 + Math.sin(a) * 0.1], [-0.2 + Math.cos(b) * 0.14, 0.26 - Math.sin(b) * 0.05, 0.02 + Math.sin(b) * 0.1], 0.005, '#8d9294', { n: 3 }); }
    o.boru([0.16, 0.2, 0.09], [0.2, 1.22, -0.14], 0.013, '#c7a566', { n: s ? 3 : 5, uc: 2 }); o.kutu(0.09, 0.09, 0.05, 0.156, 0.19, 0.09, '#a8433a', { eg: -0.2 }); o.uc([0.02, 0, 0.12], [0.29, 0, 0.12], [0.16, 0.24, 0.1], '#c9a95a'); o.uc([0.29, 0, 0.1], [0.02, 0, 0.1], [0.16, 0.24, 0.09], '#a98c48'); }, // kova ve çalı süpürgesi
  ot(o, s) { // üç öbek
    otBicimi(o, s, [[-0.36, 0.01, 0.9], [0.02, -0.02, 1.15], [0.4, 0.02, 0.75]]); },
  otluk(o, s) { otBicimi(o, s, s ? [[-0.2, 0.12, 1], [0.24, -0.1, 0.8], [-0.02, -0.24, 0.6]] : [[-0.2, 0.12, 1.1], [0.24, -0.1, 0.8], [-0.05, -0.24, 0.6], [0.12, 0.26, 0.55], [-0.36, -0.12, 0.45], [0.02, 0.02, 0.9]]); },
  basamak(o) { for (let i = 0; i < 3; i++) o.kutu(1.3, (i + 1) / 3 + 0.12, 0.3 + (i === 2 ? 0.02 : 0), 0, ((i + 1) / 3 - 0.12) / 2, -0.3 + i * 0.3, ton('#aca69a', 0.94 + i * 0.03), { ust: ton('#b8b2a6', 1) }); }, // yüksekliği örnekten: kaldırıma çıkar
  odunluk(o, s) { // sac damlı açık odunluk
    const T = '#7d6546', W = 1.24, sac = '#878c8c'; for (const x of [-W, W]) { o.kutu(0.09, 1.95, 0.09, x, 0.9, 0.62, T); o.kutu(0.09, 1.62, 0.09, x, 0.72, -0.62, T); }
    const n = s ? 1 : 7; for (let i = 0; i < n; i++) o.kutu((2 * W) / n - (s ? 0 : 0.015), 1.5, 0.03, -W + ((i + 0.5) * 2 * W) / n, 0.75, -0.64, ton('#8a7252', 0.85 + o.h() * 0.25)); for (const x of [-W, W]) for (let i = 0; i < (s ? 1 : 3); i++) o.kutu(0.03, s ? 1.1 : 0.32, 1.2, x, s ? 0.6 : 0.22 + i * 0.44, 0, ton('#83694a', 0.85 + o.h() * 0.25));
    o.kutu(2 * W - 0.1, 1.05, 0.7, 0, 0.5, -0.1, '#5a4530', { ust: '#8d7250', on: '#4a3826' }); const nx = s ? 8 : 15, ny = s ? 4 : 7; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -W + 0.16 + ((i + (j % 2 ? 0.5 : 0.1)) * (2 * W - 0.3)) / nx, y = 0.07 + ((j + 0.1) * 0.95) / ny, R = s ? 0.1 : 0.066, c = lin(KUTUK[Math.floor(o.h() * 5)]); if (x > W - 0.12) continue; if (s) o.dort([x - R, y - R * 0.8, 0.26], [x + R, y - R * 0.8, 0.26], [x + R, y + R * 0.8, 0.26], [x - R, y + R * 0.8, 0.26], c); else o.boru([x, y, 0.22], [x, y, 0.27 + o.h() * 0.06], R * (0.85 + o.h() * 0.25), '#6b5136', { n: 5, uc: 2, ucR: c, duz: true }); }
    const m = s ? 1 : 12; for (let i = 0; i < m; i++) { const a = -1.4 + (2.8 * i) / m, b = -1.4 + (2.8 * (i + 1)) / m, e = s ? 0 : i % 2 ? 0.02 : -0.005, g = s ? 0 : i % 2 ? -0.005 : 0.02; o.iki([a, 1.93 + e, 0.78], [b, 1.93 + g, 0.78], [b, 1.57 + g, -0.78], [a, 1.57 + e, -0.78], i % 5 === 2 ? '#8a6148' : sac, '#5b5e5d'); }
    if (!s) for (const [x, z] of [[-0.8, 0.3], [0.7, -0.2]]) o.kutu(0.26, 0.12, 0.2, x, 1.76 + z * 0.23 + 0.06, z, '#8c867b', { yan: x }); },
  branda(o, s) { // üstü örtülü yığın: yassı ve uzunca, sırtı eğri; solgun örtü (renk örnekten) eteğe doğru kıvrımlı ve tozlu, dibinde taşlar
    const n = s ? 10 : 20, m = s ? 3 : 6, P = (i, j) => { const I = i % n, a = (I / n) * TAU, v = j / m, ek = 1 - v, k = Math.cos((v * Math.PI) / 2) ** 0.5, q = 1 + ((rast(I, 3, 21) - 0.5) * 0.12 + Math.sin(a * 7 + 1) * 0.035 * ek) * (j < m ? 1 : 0), x = Math.sin(a) * 1.18 * k * q; return [x, j === m ? 0.8 : Math.sin((v * Math.PI) / 2) ** 0.85 * 0.82 * (1 + 0.1 * Math.sin(x * 2.3 + 0.6) + 0.05 * (rast(I, j, 5) - 0.5)), Math.cos(a) * 0.82 * k * q]; };
    const N = (i, j) => { const p = P(i, j), q = [p[0] / 1.39, p[1] / 0.67 + 0.12, p[2] / 0.67], l = Math.hypot(...q) || 1; return q.map((u) => u / l); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = ton('#ffffff', 0.8 + 0.2 * Math.min(1, (j + 0.5) / (m * 0.6))); if (j + 1 === m) o.uc(P(i, j), P(i + 1, j), P(0, m), c, [N(i, j), N(i + 1, j), [0, 1, 0]]); else o.dort(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), c, [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)]); }
    for (let i = 0; i < (s ? 4 : 8); i++) { const a = (i / (s ? 4 : 8)) * TAU + 0.3, k = 0.9 + 0.3 * o.h(); o.kutu(0.24 * k, 0.16 * k, 0.18 * k, Math.sin(a) * 1.12, 0.05, Math.cos(a) * 0.79, ton('#efe6d8', 0.95 + o.h() * 0.35), { yan: a * 1.7, inc: 0.75 }); } },
  telcit(o, s) { // seyrek ağaç kazık, üç sıra tel (1 m; boyu ölçekle uzar)
    o.boru([-0.47, -0.25, 0], [-0.462, 1.12, 0.01], 0.032, '#7a664a', { n: s ? 4 : 6, uc: 2 }); if (!s) { const Y = [0.32, 0.64, 0.96]; for (const y of Y) for (let i = 0; i < 2; i++) o.boru([-0.47 + i * 0.5, y - (i ? 0.018 : 0), 0.012], [0.03 + i * 0.5, y - (i ? 0 : 0.018), 0.012], 0.006, '#8b8d8a', { n: 3 }); } else for (const y of [0.35, 0.9]) o.iki([-0.47, y - 0.008, 0.012], [0.53, y - 0.008, 0.012], [0.53, y + 0.008, 0.012], [-0.47, y + 0.008, 0.012], '#8b8d8a'); },
  cit(o, s) { const T = '#8f7a58'; o.boru([-0.47, -0.2, 0], [-0.47, 1, 0], 0.035, '#77644a', { n: s ? 3 : 5, uc: 2, duz: true }); for (const y of [0.3, 0.76]) o.kutu(1, 0.05, 0.022, 0, y, 0.01, T); const n = s ? 5 : 7; for (let i = 0; i < n; i++) o.kutu(0.55 / n, 0.84 + o.h() * 0.12, 0.018, -0.38 + (0.84 * i) / (n - 1), 0.5, 0.032, ton(T, 0.82 + o.h() * 0.4), { yat: (o.h() - 0.5) * 0.06 }); },
  duvarcik(o, s) { o.kutu(1, 0.8, 0.15, 0, 0.18, 0, '#8f8a80'); const R = ['#a7a197', '#9b958a', '#b0aa9e']; if (!s) for (const z of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = Math.max(-0.5, -0.5 + (i - (j % 2) * 0.5) * 0.4 + 0.005), b = Math.min(0.5, a + (i === 0 && j % 2 ? 0.19 : 0.39)), y = -0.01 + j * 0.2, k = z * 0.079; if (b <= a) continue; const P = [[a * z, y, k], [b * z, y, k], [b * z, y + 0.185, k], [a * z, y + 0.185, k]]; o.dort(...P, R[(i + j) % 3]); } o.kutu(1, 0.05, 0.2, 0, 0.605, 0, '#b9b3a6'); },
  domates(o, s) { sebze(o, s, () => { const n = s ? 5 : 7; for (let i = 0; i < n; i++) { const x = -1.05 + (2.1 * i) / (n - 1); o.kutu(0.022, 1, 0.022, x, 0.55, 0, '#9a8258'); const y = ['#48702f', '#3c6229', '#578038']; o.sekiz(x + 0.02, 0.36, 0.02, 0.19, 0.22, 0.17, y[i % 3], i); o.sekiz(x - 0.03, 0.7, 0, 0.15, 0.22, 0.14, y[(i + 1) % 3], i * 2); if (!s) for (let q = 0; q < 4; q++) { const a = q * 1.7 + i; o.sekiz(x + Math.sin(a) * 0.15, 0.3 + q * 0.13, Math.cos(a) * 0.14, 0.035, 0.035, 0.035, q % 3 ? '#c4351f' : '#c98a2e'); o.yaprak(x, 0.35 + q * 0.12, 0, 0.27, 0.06, a + 0.8, 0.2, y[q % 3]); } } }); },
  lahana(o, s) { sebze(o, s, () => { const n = s ? 5 : 6; for (let i = 0; i < n; i++) { const x = -1 + (2 * i) / (n - 1); o.sekiz(x, 0.22, 0, 0.13, 0.12, 0.13, '#9db878', i); if (s) o.sekiz(x, 0.16, 0, 0.22, 0.05, 0.22, '#5f8553', i); else for (let q = 0; q < 7; q++) o.yaprak(x, 0.13, 0, 0.27, 0.1, q * 0.9 + i, 0.32 + (q % 2) * 0.35, q % 2 ? '#7fa065' : '#5f8553'); } }); },
  sogan(o, s) { sebze(o, s, () => { const n = s ? 7 : 13; for (let i = 0; i < n; i++) { const x = -1.12 + (2.24 * i) / (n - 1); for (let q = 0; q < (s ? 2 : 4); q++) o.yaprak(x, 0.12, 0, 0.3 + o.h() * 0.12, 0.02, q * 1.6 + i, 1.05 + o.h() * 0.35, ton('#6d9a4c', 0.8 + o.h() * 0.4)); } }); },
  misir(o, s) { sebze(o, s, () => { const n = s ? 5 : 8; for (let i = 0; i < n; i++) { const x = -1.02 + (2.04 * i) / (n - 1), h = 1.45 + o.h() * 0.35; o.boru([x, 0.1, 0], [x + 0.03, h, 0.02], 0.017, '#7f9a4a', { n: 3 }); for (let q = 0; q < (s ? 3 : 6); q++) o.yaprak(x, 0.3 + (q * h) / (s ? 4.2 : 8), 0, 0.38, 0.045, q * 2.6 + i, 0.5 - (q % 2) * 0.25, ton('#5f8a3a', 0.8 + o.h() * 0.4)); o.yaprak(x + 0.03, h, 0.02, 0.22, 0.03, i, 1.3, '#c9b06a'); if (!s) o.sekiz(x + 0.05, h * 0.55, 0.03, 0.035, 0.12, 0.035, '#a9b65a'); } }); },
  karik(o, s) { sebze(o, s); },
};
export function esyaBicimi(tur, sade = false) { const o = new Yap(); CIZ[tur](o, sade); return { p: new Float32Array(o.p), n: new Float32Array(o.n), c: new Float32Array(o.c), ucgen: o.p.length / 9 }; }

// iş yerleri, duraklar, cepler: [x, z, eşyasız yarıçap]
export function yasakYerler(noktalar = []) {
  const Y = [], ekle = (l, r) => { for (const q of Array.isArray(l) ? l : [l]) if (q && Math.abs(q.x) < 5e5) Y.push([q.x, q.z, r]); };
  for (const [ad, r] of [['galeri', 20], ['taksiDuragi', 11], ['akaryakit', 26], ['cay', 7], ['simit', 7], ['bakkal', 7], ['hal', 14], ['kurtarma', 14]]) ekle(ilceYer(ad), r);
  for (const [ad, r] of [['minibus', 9], ['duraklar', 6], ['cepler', 11], ['hizliDuraklar', 5], ['dukkanlar', 5]]) ekle(ilceListe(ad), r); ekle(noktalar, 5);
  return Y;
}

export const kaldirimMiKur = (zemin, yolMesafe) => (x, z) => { const m = yolMesafe(x, z); return m > 0 && m < 1e6 && zemin.yuzeyY(x, z) > zemin.y(x, z) + 0.12; };
// eşyanın matrisi: dikler dik kalır, taban eğimi izler; kaldırımdaki eşya kaldırımın gerçek yüksekliğine çıkar
export function oturt(e, zemin, M = new THREE.Matrix4()) {
  const s = Math.sin(e.yon), c = Math.cos(e.yon), [a, b, g] = e.olcek; let { y, sx, sz } = e, by = b;
  if (e.kaldirima) { const f = e.q.hd + 0.6, u = zemin.yuzeyY(e.x + s * f, e.z + c * f) - y; by = u > 0.2 && u < 1.3 ? u - 0.01 : 0.6; }
  else if (e.dar) { const h = (u) => { const v = zemin.yuzeyY(e.x + c * u, e.z - s * u) - 0.01; return v > e.y - 0.1 && v < e.y + 1.4 ? v : null; }, o = h(0), l = h(-e.q.hw), r = h(e.q.hw); if (o !== null) { y = o; const k = l !== null && r !== null ? (r - l) / (2 * e.q.hw) : 0; sx = Math.abs(k) < 0.25 ? k : 0; sz = 0; } }
  return M.set(c * a, 0, s * g, e.x, sx * a, by, sz * g, y, -s * a, 0, c * g, e.z, 0, 0, 0, 1);
}

// hikâyenin ve ilçe görevlerinin yerleri (kişiler, bekleyen arabalar, işaretler): önlerine eşya konmaz
export async function hikayeYerleri() {
  const Y = [], gez = (o, n) => { if (!o || typeof o !== 'object' || n > 7) return; if (typeof o.x === 'number' && typeof o.z === 'number') Y.push([o.x, o.z, 2.6]); for (const v of Object.values(o)) gez(v, n + 1); };
  for (const ad of ILCE === 'dogubayazit' ? ['hikaye'] : ['hikaye', 'gorev']) try { gez(Object.values(await import(`./${ad}-${ILCE}.js`)), 0); } catch { /* yoksa boş */ } return Y;
}

// ================= oyundaki kurulum =================
// zemin lekesi: aYer = duvara hizalı metre (u, v) ve tür (0 toprak, 1 beton, 2 patika, 3 parke, 4 bahçe)
export function lekeMalzemesi(R) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), [[0.9, 0.07], [4.5, 0.09]], { havaTur: 'genel' }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    eski(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYer;\nvarying vec3 vIh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIh = aYer;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIh;').replace('float dkT = 1.0;', 'vec3 ihHam = diffuseColor.rgb; float dkT = 1.0;').replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
      {
        float ihN = dkF(vDk.xz * 1.3 + 5.1), ihI = dkN(vDk.xz * 11.0 + 2.7), ihC = dkN(vDk.xz * 34.0 + 8.3), ihPx = length(fwidth(vDk.xz)), ihYak = 1.0 - smoothstep(0.03, 0.14, ihPx);
        float ihBeton = step(0.5, vIh.z) * step(vIh.z, 1.5), ihParke = step(2.5, vIh.z) * step(vIh.z, 3.5), ihDose = ihBeton + ihParke, ihYol = step(1.5, vIh.z) * step(vIh.z, 2.5);
        vec2 ihB = abs(fract(vIh.xy / 2.4) - 0.5) * 2.4, ihP = abs(fract(vIh.xy / vec2(0.40, 0.20)) - 0.5) * vec2(0.40, 0.20);
        float ihDerz = smoothstep(1.2 - 0.014 - ihPx, 1.2 - 0.004, max(ihB.x, ihB.y)); // beton döşemenin 2,4 m'lik derzi
        float ihCat = (1.0 - smoothstep(0.004, 0.016 + ihPx * 0.5, abs(dkN(vIh.xy * 0.8 + 3.7) - 0.5))) * smoothstep(0.44, 0.62, ihN);
        float ihTas = max(smoothstep(0.186, 0.198, ihP.x), smoothstep(0.086, 0.098, ihP.y)); // parke taşının araları
        float ihTon = 0.90 + 0.20 * dkH(floor(vIh.xy / vec2(0.40, 0.20)) + 3.1);
        vec3 ihR = diffuseColor.rgb;
        ihR *= mix(1.0, (1.0 - 0.38 * ihDerz) * (1.0 - 0.32 * ihCat * ihYak) * (0.84 + 0.32 * ihN), ihBeton);
        ihR *= mix(1.0, mix(1.0, ihTon * (1.0 - 0.45 * ihTas), 1.0 - smoothstep(0.03, 0.13, ihPx)), ihParke);
        float ihCakil = smoothstep(0.70, 0.86, ihC) * ihYak * (1.0 - ihDose);
        ihR = mix(ihR, ihR * 1.45 + 0.02, ihCakil * (0.35 + 0.45 * ihYol)); // ufak taş
        ihR *= 1.0 - 0.16 * smoothstep(0.55, 0.25, ihI) * ihYak * (1.0 - ihDose);
        // kar: avlu ve bahçe örtülür; patika ve döşeme kürenmiş, çiğnenmiş görünür
        float ihKar = smoothstep(0.10, 0.70, uHavaKar), ihAcik = min(1.0, ihDose + ihYol) * smoothstep(0.32, 0.60, ihN + 0.10);
        ihR = mix(ihR, mix(ihHam * 0.62, vec3(0.62, 0.64, 0.68), 0.45), ihKar * ihAcik);
        float ihA = smoothstep(0.26, 0.60, diffuseColor.a + (ihN - 0.47) * 0.55 + (ihI - 0.5) * 0.16);
        ihA = mix(ihA, diffuseColor.a, ihDose) * (1.0 - ihKar * (1.0 - 0.72 * ihAcik)) * (1.0 - smoothstep(${(R - 16).toFixed(1)}, ${(R - 3).toFixed(1)}, distance(cameraPosition, vDk)));
        diffuseColor = vec4(ihR, ihA);
      }`);
  };
  m.customProgramCacheKey = () => anahtar + 'ilceYer1' + R; m.userData.outlineParameters = { visible: false }; return m;
}

export function ilceHayatKur(ctx, { d, sehir, sahne, zemin, bolgeler = null, mobil = false, derle = null } = {}) {
  if (!sehir) return null;
  const R = mobil ? 50 : 108, ORTA = mobil ? 0 : 56, YAKIN = mobil ? 0 : 27, ENCOK = mobil ? 260 : 1900, ARAC = 16, PAY_MS = mobil ? 0.8 : 1.2;
  const yasak = yasakYerler(ctx.isNoktalari?.noktalar?.() ?? []); let hazir = false; hikayeYerleri().then((l) => { yasak.push(...l); hazir = true; }, () => { hazir = true; });
  const kb = B.binaKapilari ?? B.binaKapisi, kapiBul = kb ? (T) => kb(T, d.bina.baglam) : () => null;
  const A = hayatAlani({ tanimlar: d.binaTanim.values(), ozel: sehir.binalar.filter((b) => b.ozel).map((b) => b.p), duvarlar: sehir.mahalleDuvar ?? [], yolMesafe: d.bina.baglam.yolMesafe, engelMi: (x, z) => !!zemin.engelMi?.(x, z), bos: ilceBos, yasak, kutu: bolgeler?.carsi?.kutu ?? null, y: (x, z) => zemin.y(x, z), kaldirimMi: kaldirimMiKur(zemin, d.bina.baglam.yolMesafe), kapiBul, merkez: ILCE_MERKEZ, arsa: !mobil });
  if (!A.evler.length) return null;
  let otIs = null; { const D = SEHIR_U.tSehirZ.value, I = D?.image, k = SEHIR_U.uSehirK.value; if (I?.data?.length > 4 && I.width * I.height * 4 === I.data.length) otIs = otBoya({ d: I.data, nx: I.width, nz: I.height, x0: k.x, z0: k.y, H: k.z / I.width }, A); } // evlerin arası otlu bahçe: kasaba zemin haritasına bir kez yazılır (kare kare), çizim eklemez
  const G = 64, izgara = new Map(), hucre = (x, z) => Math.floor(x / G) * 65536 + Math.floor(z / G); const yerler = [...A.evler, ...A.arsalar]; yerler.forEach((e, i) => { const k = hucre(e.x, e.z), l = izgara.get(k); if (l) l.push(i); else izgara.set(k, [i]); });

  // ---- eşya ağı: örnekler baştan ayrılır, boştakiler görünmez ----
  const turler = Object.keys(ESYA), geo = [], kimlik = {}; let kose = 0;
  for (const t of turler) for (const s of mobil ? [1] : [0, 1]) { const b = esyaBicimi(t, !!s), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(b.c, 3)); geo.push([t, s, g]); kose += b.p.length / 3; }
  const mal = AYAR.malzeme?.('bina', { vertexColors: true }, THREE) ?? new THREE.MeshLambertMaterial({ vertexColors: true }); mal.userData.outlineParameters = { visible: false };
  const ag = new THREE.BatchedMesh(ENCOK, kose, 0, mal); Object.assign(ag, { name: 'ilce_hayat_esya', castShadow: !mobil, receiveShadow: true, frustumCulled: false, sortObjects: false }); const ucgen = new Map();
  for (const [t, s, g] of geo) { const no = ag.addGeometry(g); (kimlik[t] ??= [])[s] = no; ucgen.set(no, g.attributes.position.count / 3); } for (const t of turler) kimlik[t][0] ??= kimlik[t][1];
  const bosta = [], beyaz = new THREE.Color(1, 1, 1), M = new THREE.Matrix4(), RENK = new THREE.Color(); for (let i = 0; i < ENCOK; i++) { ag.addInstance(kimlik.top[1]); ag.setColorAt(i, beyaz); ag.setVisibleAt(i, false); bosta.push(ENCOK - 1 - i); }

  // ---- zemin lekeleri: yakındaki evlerin parçaları tek tampona dizilir ----
  const VN = mobil ? 7000 : 26000, IN = VN * 6, tampon = new THREE.InterleavedBuffer(new Float32Array(VN * 13), 13), lg = new THREE.BufferGeometry(), dz = new THREE.BufferAttribute(new Uint32Array(IN), 1); tampon.setUsage(THREE.DynamicDrawUsage); dz.setUsage(THREE.DynamicDrawUsage);
  for (const [ad, n, o] of [['position', 3, 0], ['normal', 3, 3], ['color', 4, 6], ['aYer', 3, 10]]) lg.setAttribute(ad, new THREE.InterleavedBufferAttribute(tampon, n, o)); lg.setIndex(dz); lg.setDrawRange(0, 0); lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const leke = new THREE.Mesh(lg, lekeMalzemesi(R)); Object.assign(leke, { name: 'ilce_hayat_zemin', receiveShadow: true, castShadow: false, frustumCulled: false }); let lekeN = 0;
  leke.onBeforeRender = (a, b, c, g, m) => { if (m?.isMeshNormalMaterial) lg.setDrawRange(0, 0); }; leke.onAfterRender = () => { lg.setDrawRange(0, lekeN); }; // köşe gölgesi geçişinde saydam leke yok

  // ---- park etmiş araçlar: sabit havuz, yakındaki evlere dağıtılır ----
  const araclar = mobil ? [] : Array.from({ length: ARAC }, (_, i) => { const a = parkAraci([0, -500, 0, 0], () => 0.5); return Object.assign(a, { tur: i < 11 ? 'sedan' : 'kamyonet', gizli: true, sahip: -1 }); }), K = araclar.length ? aracKalabalikKur(araclar, { mobil, ad: 'avlu' }) : null, aracLeke = K?.grup.children[0]; if (aracLeke) aracLeke.frustumCulled = false;
  const aracYaz = (i) => { if (!aracLeke) return; aracLeke.setMatrixAt(i, araclar[i].gizli ? M.makeScale(0, 0, 0) : araclar[i].m); aracLeke.instanceMatrix.needsUpdate = true; K.tazele(); }; araclar.forEach((_, i) => aracYaz(i));

  const grup = new THREE.Group(); grup.name = 'ilce_hayat'; grup.add(leke, ag); if (K) grup.add(K.grup); (derle ?? ((g) => sahne.add(g)))(grup);

  // ---- ev kademeleri: 0 yok, 1 uzak (büyük eşya, sade), 2 orta (hepsi, sade), 3 yakın (hepsi, ayrıntılı) ----
  const planlar = new Map(), kademe = new Map(), ornekler = new Map(), engelli = new Set(); let kuyruk = [], sonX = 1e9, sonZ = 1e9, sonMev = '', kirli = false, bekle = 0, hizli = 0, enMs = 0;
  const mevsim = () => (HAVA_U.kar.value > 0.35 ? 'kis' : ctx.hava?.durum?.().mevsim ?? 'yaz');
  const birak = (i) => { for (const o of ornekler.get(i) ?? []) { ag.setVisibleAt(o, false); bosta.push(o); } ornekler.delete(i); };
  function uygula(i, k) {
    let p = planlar.get(i); if (!p) { p = A.plan(yerler[i], mobil); planlar.set(i, p); if (k) return false; } // plan ayrı karede
    const once = kademe.get(i) ?? 0; birak(i); if (k) kademe.set(i, k); else kademe.delete(i); if ((once > 0) !== (k > 0) && p.leke) kirli = true;
    if (k) {
      const L = [], bit = sonMev === 'kis' ? KIS : YAZ;
      for (const e of p.esya) { const E = ESYA[e.t]; if (!(e.mev & bit) || (k === 1 && !E.uzak && !mobil)) continue; const o = bosta.pop(); if (o === undefined) break; oturt(e, zemin, M);
        ag.setGeometryIdAt(o, kimlik[e.t][k === 3 ? 0 : 1]); ag.setMatrixAt(o, M); RENK.set(e.renk ?? '#ffffff'); if (sonMev === 'sonbahar' && URUN.has(e.t)) RENK.setRGB(1.3, 0.92, 0.5); else if (sonMev === 'ilkbahar' && URUN.has(e.t)) RENK.setRGB(0.95, 1.12, 0.9); ag.setColorAt(o, RENK); ag.setVisibleAt(o, true); L.push(o); }
      ornekler.set(i, L);
      if (!engelli.has(i)) { engelli.add(i); const kutu = p.esya.filter((e) => ESYA[e.t].kati).map((e) => [e.x, e.z, e.yon, e.q.hw, Math.max(0.1, e.q.hd)]); if (p.arac) kutu.push([p.arac.x, p.arac.z, p.arac.yon, 0.95, p.arac.q.hd - 0.2]); if (kutu.length) inceEngelEkle(zemin, { kutu }); }
    }
    if (p.arac && K) { const n = araclar.findIndex((a) => a.sahip === i); if (!k && n >= 0) { araclar[n].gizli = true; araclar[n].sahip = -1; aracYaz(n); } else if (k && n < 0) { const q = p.arac, b = araclar.findIndex((a) => a.sahip < 0 && a.tur === q.tur); if (b >= 0) { const v = parkAraci([q.x, zemin.y(q.x, q.z), q.z, q.yon], (t) => rast(q.x, q.z, t), zemin, true), a = araclar[b]; a.m.copy(v.m); a.renk.copy(v.renk); a.durum = v.durum; if (v.tur === 'taksi') a.renk.set('#e7e5df'); a.gizli = false; a.sahip = i; aracYaz(b); } } }
    return true;
  }
  function lekeDiz() {
    let v = 0, n = 0; const F = tampon.array, X = dz.array; for (const [i] of kademe) { const l = planlar.get(i).leke; if (!l || v + l.v.length / 13 > VN || n + l.i.length > IN) continue; F.set(l.v, v * 13); for (let q = 0; q < l.i.length; q++) X[n + q] = l.i[q] + v; v += l.v.length / 13; n += l.i.length; }
    tampon.clearUpdateRanges(); tampon.addUpdateRange(0, v * 13); tampon.needsUpdate = true; dz.clearUpdateRanges(); dz.addUpdateRange(0, n); dz.needsUpdate = true; lekeN = n; lg.setDrawRange(0, n); kirli = false;
  }
  function hedefler(x, z) { // çevredeki evlerin istenen kademesi; değişenler yakından uzağa kuyruğa
    const L = [], G2 = Math.ceil((R + 12) / G), gx = Math.floor(x / G), gz = Math.floor(z / G), gorulen = new Set();
    for (let a = -G2; a <= G2; a++) for (let b = -G2; b <= G2; b++) for (const i of izgara.get((gx + a) * 65536 + gz + b) ?? []) { const e = yerler[i], arsa = e.k < 0, u = Math.hypot(e.x - x, e.z - z), s = kademe.get(i) ?? 0, k = u < YAKIN + (s === 3 ? 5 : 0) ? 3 : u < ORTA + (s >= 2 ? 6 : 0) ? 2 : u < R + (s ? 6 : -4) && !arsa ? 1 : 0; if (k || s) gorulen.add(i); if (k !== s) L.push([k ? u : u - 1000, i, k]); }
    for (const i of kademe.keys()) if (!gorulen.has(i)) L.push([-2000, i, 0]); kuyruk = L.sort((a, b) => a[0] - b[0]); // önce boşalanlar
  }
  let kapali = false; const guncelle = (kamera) => { if (!kapali && hazir) try { adimla(kamera); } catch (h) { kapali = true; console.warn('ev çevresi durdu', h); } }; // hata oyunu durdurmaz
  function adimla(kamera) {
    const x = kamera.position.x, z = kamera.position.z, t0 = performance.now(), adim = Math.hypot(x - sonX, z - sonZ); bekle++;
    if (otIs && bekle > 5) { const t = performance.now(); let b = null; while (performance.now() - t < 2.5 && !(b = otIs.next()).done); if (b?.done) { otIs = null; SEHIR_U.tSehirZ.value.needsUpdate = true; } }
    const m = bekle % 40 === 1 ? mevsim() : sonMev; if (m !== sonMev) { sonMev = m; for (const i of [...kademe.keys()]) birak(i); for (const i of kademe.keys()) kademe.set(i, -1); sonX = 1e9; }
    if (adim > 80) hizli = 40; // ışınlanma: ilk karelerde pay büyür
    if (adim > 3 || sonX > 1e8) { sonX = x; sonZ = z; hedefler(x, z); }
    const pay = hizli > 0 ? (hizli--, PAY_MS * 4) : PAY_MS; while (kuyruk.length && performance.now() - t0 < pay) { const [, i, k] = kuyruk[0]; if (uygula(i, k)) kuyruk.shift(); }
    if (kirli && (!kuyruk.length || bekle % 12 === 0)) lekeDiz(); const s = performance.now() - t0; if (s > enMs) enMs = s;
  }
  const sayi = () => { let u = 0, n = 0; for (const [, L] of ornekler) for (const o of L) { n++; u += ucgen.get(ag.getGeometryIdAt(o)) ?? 0; } return { ev: A.evler.length, dolu: kademe.size, esya: n, ucgen: u, leke: lekeN / 3, arac: araclar.filter((a) => !a.gizli).length, kuyruk: kuyruk.length, planli: planlar.size, enMs: +enMs.toFixed(2) }; };
  return { grup, guncelle, sayi, alan: A };
}
