// Doğubayazıt köyleri (veri: koyler-hazirla.mjs → veri/koyler.json, koyler.bin, koyler-ortu.bin). Açılıştan sonra arka planda yüklenir.
//  · Köy arazisi: 1 km'lik, 20 m çözünürlüklü karolar. Yakındaki karolar ayrıntılı ağ olur; uzaktakiler tek parça, 100 m'lik sade ağdır
//    (tek çizim). Kaba arazi (200 m) karoların altında en az 30 m alçalır; karo bölgesinin dış 200 m'si kaba araziye yumuşakça karışır.
//  · İlçe yolları: asfalt, stabilize, toprak (iki teker izi, ortası otlu). Banket araziye iner. Yer yer çamur (su birikintisi, teker izi).
//  · Köy tabelaları (mavi zemin, beyaz yazı; ad OSM'den) ve köy yapıları (koy-yapilari.js varsa o, yoksa buradaki sade evler).
//  · zemin.zeminTuru(x, z) ve zemin.camur(x, z): araç tutunması için. Köy durakları haritadan ışınlanma için. Mini harita çizimi.
import { DOGU, VERI, ilceBos, ilceListe } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { Izgara, araziOlustur, binaDizini, PALET, karistir, AYAR } from './sahne.js';
import { SANTIYE_MERKEZ } from './santiye.js';
import { DOGAL_NOKTALAR } from './dogal.js';
import { YOL_TUR, koyYolTur } from './yol-malzeme.js';
import { anayolZinciri, anayolKur } from './anayol.js';
import { koyGercekMi, gercekAlanlariKur, gercekAlanGuncelle, gercekAlan } from './koy-gercek.js';
import { koseleriYumusat } from './yol-yumusat.js';
import { inceZeminKur, inceAgEkle, dereAc, osmKes } from './koy-ince-zemin.js';
import { ESNEMEZ, SERIT, taslikKur } from './esnemez-kaya.js';
import { koyVerisi } from './koy-verisi.js';
import { inceEngelEkle } from './ince-engel.js';
import { dosemeliGorunur } from './teker-temas.js';
import { koyAgacKur } from './koy-agac.js'; // alfa kartlı kavak ve söğüt (kışın yapraksız ve karlı)

const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PAY = { asfalt: 0.3, stabilize: 0.22, toprak: 0.14 }; // yol kaplamasının araziden yüksekliği (banketle iner)
const BANKET = 1.3;
const ANAH = (ti, tj) => (ti + 512) * 4096 + (tj + 512);
const OZEL = ilceListe('koyOzel') ?? [ // yol ve çamur çizilmeyen yerler (kazı alanı, meteor çukuru, gemi izi)
  { x: SANTIYE_MERKEZ.x, z: SANTIYE_MERKEZ.z, r: 170 },
  { x: DOGAL_NOKTALAR.meteor.x, z: DOGAL_NOKTALAR.meteor.z, r: 70 },
  { x: DOGAL_NOKTALAR.nuh.x, z: DOGAL_NOKTALAR.nuh.z, r: 120 },
  { x: -18169, z: 17301, r: 230 }, // Tendürek krater gölü: suyu tendurek-gol.js çizer (çamur ve buz davranışı suIslak'ta aynen durur)
];
const ozelde = (x, z) => OZEL.some((o) => Math.hypot(x - o.x, z - o.z) < o.r);

// Köşe, renk ve üçgen biriktirici: yassı gölgeli (her yüzün kendi köşeleri), uv sabit (bina dokusunun beyaz şeridi)
class Topla {
  constructor() { this.p = []; this.c = []; this.i = []; this.n = 0; this.b = []; this.yb = false; }
  // b: yol-malzeme.js niteliği [o, s, tur, w] (köy yolu); verilmezse 0 (eski görünüş)
  k(x, y, z, c, b = null) {
    this.p.push(x, y, z); this.c.push(c.r, c.g, c.b);
    if (b) { if (!this.yb) { this.yb = true; this.b = new Array(this.n * 4).fill(0); } this.b.push(b[0], b[1], b[2], b[3]); } else if (this.yb) this.b.push(0, 0, 0, 0);
    return this.n++;
  }
  u(a, b, c) { this.i.push(a, b, c); }
  dortgen(A, B, C, D, c, b = null) { const a = this.k(...A, c, b), bb = this.k(...B, c, b), cc = this.k(...C, c, b), d = this.k(...D, c, b); this.u(a, bb, cc); this.u(a, cc, d); }
  geometri(uv = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.yb) g.setAttribute('yolB', new THREE.Float32BufferAttribute(this.b, 4));
    if (uv) { const u = new Float32Array(this.n * 2); for (let q = 0; q < this.n; q++) { u[q * 2] = 0.04; u[q * 2 + 1] = 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}

// ---------------- sade köy yapıları (koy-yapilari.js yokken) ----------------
// Doğu Anadolu köyü: tek katlı kerpiç / taş / sıvalı evler, düz toprak dam ya da renkli saç çatı, uzun alçak ahırlar,
// duvar dibinde tezek yığınları, ahır yanında ot yığını; cami (kubbe, tek minare), okul (iki kat, kırma çatı, bayrak direği).
const RENK = (h) => new THREE.Color(h);
const DUVAR = [['#b39673', 3], ['#c4a882', 2], ['#d9c9a9', 3], ['#e7e1d3', 2], ['#9d9a94', 2], ['#8e8273', 1], ['#d6b9a4', 1]].flatMap(([h, n]) => Array(n).fill(RENK(h)));
const SAC = ['#3f6f8f', '#9a3b2f', '#4e7a4b', '#a9adb0', '#8a5a3c', '#2f5d7c'].map(RENK);
const R_DAM = RENK('#7d6950'), R_TEMEL = RENK('#857a6c'), R_PENCERE = RENK('#2b3036'), R_KAPI = RENK('#6b4a30'), R_TEZEK = RENK('#4d3c2b'), R_TEZEK2 = RENK('#5e4a36');
const R_AVLU = RENK('#8a8076'), R_TAS = RENK('#8e8273'), R_KERPIC = RENK('#a88d6c'), R_OT = RENK('#c4ab62'), R_CAMI = RENK('#ece8de'), R_KUBBE = RENK('#8b9399'), R_MINARE = RENK('#e9e6df'), R_KULAH = RENK('#b9bdc0'), R_OKUL = RENK('#e3d3a6'), R_KIREMIT = RENK('#9a3b2f'), R_DIREK = RENK('#cfd2d4');

function cokgenDuzelt(p) { // yön (saat yönünün tersi, y yukarı bakışta) + neredeyse doğrusal köşeleri at
  let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  const q = a < 0 ? p.slice() : p.slice().reverse(); // dışa bakan duvarlar için bu yön (x sağ, z aşağı; yukarıdan saat yönünün tersi)
  const r = [];
  for (let i = 0; i < q.length; i++) {
    const A = q[(i - 1 + q.length) % q.length], B = q[i], C = q[(i + 1) % q.length];
    const cr = (B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]) * Math.hypot(C[0] - B[0], C[1] - B[1]);
    if (L > 0 && Math.abs(cr) / L > 0.05 && Math.hypot(B[0] - A[0], B[1] - A[1]) > 0.3) r.push(B);
  }
  return { p: r.length >= 3 ? r : q, alan: Math.abs(a) / 2 };
}
function enKucukDikdortgen(p) { // en küçük alanlı yönlü dikdörtgen: merkez, eksenler, yarı boylar
  let en = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!en || A < en.A) en = { A, ux, uz, um: (u0 + u1) / 2, vm: (v0 + v1) / 2, a: (u1 - u0) / 2, b: (v1 - v0) / 2 };
  }
  if (!en) return null;
  const cx = en.um * en.ux - en.vm * en.uz, cz = en.um * en.uz + en.vm * en.ux;
  return en.a >= en.b ? { cx, cz, ux: en.ux, uz: en.uz, a: en.a, b: en.b, A: en.A } : { cx, cz, ux: -en.uz, uz: en.ux, a: en.b, b: en.a, A: en.A };
}

function sadeKoyYapilari(koy, zemin, { mobil = false, malzeme, yolMu = () => false, binaMi = () => false }) {
  const T = new Topla();
  const yer = (x, z) => zemin.y(x, z);
  const prizma = (p, y0, y1, c, cTaban = null, tabanY = null) => { // duvarlar (+ isteğe bağlı alt bant), üst yüz yok
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length];
      if (cTaban && tabanY > y0) { T.dortgen([ax, y0, az], [bx, y0, bz], [bx, tabanY, bz], [ax, tabanY, az], cTaban); T.dortgen([ax, tabanY, az], [bx, tabanY, bz], [bx, y1, bz], [ax, y1, az], c); }
      else T.dortgen([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], c);
    }
  };
  const kapak = (p, y, c) => { // düz üst yüz (üçgenleme)
    const v = p.map(([x, z]) => new THREE.Vector2(x, z)), tri = THREE.ShapeUtils.triangulateShape(v, []);
    const b = T.n; for (const [x, z] of p) T.k(x, y, z, c);
    for (const [a, b2, c2] of tri) { // yüzü yukarı bakan sıra
      const A = p[a], B = p[b2], C = p[c2];
      if ((B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0) T.u(b + a, b + b2, b + c2); else T.u(b + a, b + c2, b + b2);
    }
  };
  const kutu = (cx, cz, ux, uz, a, b, y0, y1, c, ust = true) => { // yönlü kutu
    const vx = -uz, vz = ux, P = [[-a, -b], [-a, b], [a, b], [a, -b]].map(([u, v]) => [cx + ux * u + vx * v, cz + uz * u + vz * v]);
    prizma(P, y0, y1, c); if (ust) kapak(P, y1, c);
  };
  const silindir = (cx, cz, r, y0, y1, c, n = 8, r1 = r) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      T.dortgen([cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], [cx + Math.cos(a0) * r1, y1, cz + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, y1, cz + Math.sin(a1) * r1], [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r], c);
    }
  };
  const koni = (cx, cz, r, y0, y1, c, n = 8) => { for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; const A = T.k(cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r, c), B = T.k(cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r, c), C = T.k(cx, y1, cz, c); T.u(A, C, B); } };
  const kubbe = (cx, cz, r, y0, c) => { const n = 10, m = 4; for (let j = 0; j < m; j++) { const t0 = (j / m) * Math.PI / 2, t1 = ((j + 1) / m) * Math.PI / 2; silindir(cx, cz, Math.cos(t0) * r, y0 + Math.sin(t0) * r, y0 + Math.sin(t1) * r, c, n, Math.cos(t1) * r); } };
  const pencereler = (p, y0, kat, c) => { // her uzun duvara 3,2 m'de bir pencere; en uzun duvara kapı
    let enUzun = 0, enI = 0;
    for (let i = 0; i < p.length; i++) { const L = Math.hypot(p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1]); if (L > enUzun) { enUzun = L; enI = i; } }
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 2.6) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, o = 0.04;
      const n = Math.max(1, Math.floor(L / 3.2));
      for (let k2 = 0; k2 < n; k2++) {
        const s = (L * (k2 + 0.5)) / n;
        if (i === enI && k2 === Math.floor(n / 2)) { // kapı
          const x0 = ax + tx * (s - 0.5) + nx * o, z0 = az + tz * (s - 0.5) + nz * o, x1 = ax + tx * (s + 0.5) + nx * o, z1 = az + tz * (s + 0.5) + nz * o;
          T.dortgen([x0, y0, z0], [x1, y0, z1], [x1, y0 + 2.0, z1], [x0, y0 + 2.0, z0], R_KAPI);
          continue;
        }
        for (let kk = 0; kk < kat; kk++) {
          const yy = y0 + 1.0 + kk * 2.8, w = 0.45;
          const x0 = ax + tx * (s - w) + nx * o, z0 = az + tz * (s - w) + nz * o, x1 = ax + tx * (s + w) + nx * o, z1 = az + tz * (s + w) + nz * o;
          T.dortgen([x0, yy, z0], [x1, yy, z1], [x1, yy + 1.0, z1], [x0, yy + 1.0, z0], c);
        }
      }
    }
  };
  const bayraklar = [];
  for (const b of koy.binalar) {
    const { p, alan } = cokgenDuzelt(b.taban);
    if (p.length < 3 || alan < 10) continue;
    const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length, r = karistir(cx, cz, 11), r2 = karistir(cz, cx, 5);
    let yMin = yer(cx, cz), yMax = yMin;
    for (const [x, z] of p) { const y = yer(x, z); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
    const y0 = yMin - 0.25, taban = yMax + 0.3;
    const tur = b.tur, rect = enKucukDikdortgen(p), dikdortgenMi = rect && alan / rect.A > 0.82 && rect.a < 22;
    if (tur === 'cami') {
      const ust = taban + 5.2;
      prizma(p, y0, ust, R_CAMI, R_TEMEL, taban); kapak(p, ust, R_CAMI);
      const rk = Math.min(4.5, Math.max(2.2, Math.sqrt(alan) * 0.28));
      silindir(cx, cz, rk, ust, ust + 0.6, R_CAMI, 10); kubbe(cx, cz, rk, ust + 0.6, R_KUBBE);
      const [mx, mz] = rect ? [rect.cx + rect.ux * (rect.a + 1.2) + -rect.uz * (rect.b - 1.0), rect.cz + rect.uz * (rect.a + 1.2) + rect.ux * (rect.b - 1.0)] : [cx + 4, cz];
      const my = yer(mx, mz) - 0.2;
      silindir(mx, mz, 0.95, my, my + 15, R_MINARE, 8); silindir(mx, mz, 1.35, my + 11, my + 11.4, R_MINARE, 8); silindir(mx, mz, 0.8, my + 15, my + 16.2, R_MINARE, 8); koni(mx, mz, 0.95, my + 16.2, my + 19.5, R_KULAH, 8);
      continue;
    }
    if (tur === 'okul') {
      const ust = taban + 6.4;
      prizma(p, y0, ust, R_OKUL, R_TEMEL, taban);
      if (dikdortgenMi) catiKur(rect, ust, R_KIREMIT, 1.8); else kapak(p, ust, R_DAM);
      if (!mobil) pencereler(p, taban, 2, R_PENCERE);
      if (rect) { const fx = rect.cx + rect.uz * (rect.b + 7), fz = rect.cz - rect.ux * (rect.b + 7), fy = yer(fx, fz); silindir(fx, fz, 0.07, fy, fy + 9, R_DIREK, 6); bayraklar.push([fx, fy + 9, fz]); }
      continue;
    }
    const ahir = tur === 'ahir', ikiKat = !ahir && alan > 85 && r2 < 0.015;
    const duvarR = ahir ? (r < 0.5 ? R_TAS : R_KERPIC) : DUVAR[Math.floor(r * DUVAR.length)];
    const ust = taban + (ahir ? 2.3 : ikiKat ? 5.6 : 2.7);
    prizma(p, y0, ust, duvarR, R_TEMEL, taban);
    const sacCati = !ahir && dikdortgenMi && (ikiKat || r2 > 0.55);
    if (sacCati) catiKur(rect, ust, SAC[Math.floor(karistir(cx, cz, 23) * SAC.length)], 1.1 + rect.b * 0.12);
    else { // düz toprak dam, dışa taşan ince saçak
      const s = 1 + 0.25 / Math.max(2, Math.sqrt(alan)), pd = p.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s]);
      prizma(pd, ust - 0.05, ust + 0.22, R_DAM); kapak(pd, ust + 0.22, R_DAM);
    }
    if (!mobil && !ahir) pencereler(p, taban, ikiKat ? 2 : 1, R_PENCERE);
    // taş avlu duvarı (evlerin üçte biri): evden 2,5–5 m dışarıda, 1,1 m; yol, başka bina ya da çok eğimli yerde kesilir;
    // yola en yakın kenarda 3 m'lik kapı boşluğu
    if (rect && !ahir && karistir(cx, cz, 31) < 0.34) {
      const pay = 2.5 + karistir(cz, cx, 33) * 2.5, a = rect.a + pay, b2 = rect.b + pay, vx = -rect.uz, vz = rect.ux;
      const K4 = [[-a, -b2], [-a, b2], [a, b2], [a, -b2]].map(([u, v]) => [rect.cx + rect.ux * u + vx * v, rect.cz + rect.uz * u + vz * v]);
      let kapiK = 0, kapiD = Infinity;
      for (let i = 0; i < 4; i++) { const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], mxx = (ax + bx) / 2, mzz = (az + bz) / 2; for (let dd = 0; dd < 30; dd += 3) if (yolMu(mxx + (mxx - rect.cx) / Math.hypot(mxx - rect.cx, mzz - rect.cz) * dd, mzz + (mzz - rect.cz) / Math.hypot(mxx - rect.cx, mzz - rect.cz) * dd)) { if (dd < kapiD) { kapiD = dd; kapiK = i; } break; } }
      for (let i = 0; i < 4; i++) {
        const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)), tx = (bx - ax) / L, tz = (bz - az) / L;
        let bas = null;
        const bitir = (son) => { // duvar en çok 4 m'lik parçalarla (eğimde basamaklanır)
          if (bas === null) return; const s0 = bas, s1 = son; bas = null; if (s1 - s0 < 1.4) return;
          const np = Math.ceil((s1 - s0) / 4);
          for (let q = 0; q < np; q++) {
            const p0 = s0 + ((s1 - s0) * q) / np, p1 = s0 + ((s1 - s0) * (q + 1)) / np, ya = yer(ax + tx * p0, az + tz * p0), yb = yer(ax + tx * p1, az + tz * p1);
            kutu(ax + tx * (p0 + p1) / 2, az + tz * (p0 + p1) / 2, tx, tz, (p1 - p0) / 2 + 0.02, 0.22, Math.min(ya, yb) - 0.3, Math.max(ya, yb) + 1.05, R_AVLU);
          }
        };
        for (let q = 0; q <= n; q++) {
          const ss = (L * q) / n, x = ax + tx * ss, z = az + tz * ss, kapi = i === kapiK && Math.abs(ss - L / 2) < 1.5;
          const engel = kapi || yolMu(x, z) || binaMi(x, z) || Math.abs(yer(x, z) - yer(x + tx * 1.5, z + tz * 1.5)) > 1.2;
          if (engel) bitir(Math.max(0, ss - 0.75)); else if (bas === null) bas = ss;
        }
        bitir(L);
      }
    }
    // tezek yığını (evlerin dörtte biri) ve ot yığını (ahırların üçte biri): duvarın dışına
    if (rect && (ahir ? r2 < 0.33 : r2 > 0.75)) {
      const yanI = r < 0.5 ? 1 : -1, ox = rect.cx + -rect.uz * (rect.b + 1.6) * yanI + rect.ux * rect.a * (r - 0.5), oz = rect.cz + rect.ux * (rect.b + 1.6) * yanI + rect.uz * rect.a * (r - 0.5), oy = yer(ox, oz) - 0.1;
      if (ahir) { silindir(ox, oz, 1.5, oy, oy + 1.3, R_OT, 8, 1.35); koni(ox, oz, 1.35, oy + 1.3, oy + 2.4, R_OT, 8); }
      else { silindir(ox, oz, 1.2, oy, oy + 0.9, R_TEZEK, 6, 1.0); silindir(ox, oz, 1.0, oy + 0.9, oy + 1.4, R_TEZEK2, 6, 0.6); koni(ox, oz, 0.6, oy + 1.4, oy + 1.7, R_TEZEK, 6); }
    }
  }
  function catiKur(rc, y, c, sirt) { // uzun eksende beşik çatı, 0,4 m saçak; alınlıklar duvar renginde değil çatı altı gölgesinde
    const { cx, cz, ux, uz } = rc, a = rc.a + 0.4, b = rc.b + 0.4, vx = -uz, vz = ux;
    const P = (u, v, h) => [cx + ux * u + vx * v, y + h, cz + uz * u + vz * v];
    T.dortgen(P(-a, -b, -0.1), P(-a, 0, sirt), P(a, 0, sirt), P(a, -b, -0.1), c);
    T.dortgen(P(a, b, -0.1), P(a, 0, sirt), P(-a, 0, sirt), P(-a, b, -0.1), c);
    const g = new THREE.Color(c).multiplyScalar(0.7);
    for (const s of [-1, 1]) { const A = T.k(...P(s * rc.a, -rc.b, 0), g), B = T.k(...P(s * rc.a, rc.b, 0), g), C = T.k(...P(s * rc.a, 0, sirt - 0.05), g); if (s > 0) T.u(A, C, B); else T.u(A, B, C); }
  }
  // çeşmeler (OSM noktası): taş gövde, önünde yalak
  for (const [x, z] of koy.cesme ?? []) { const y = yer(x, z) - 0.1; kutu(x, z, 1, 0, 0.7, 0.35, y, y + 1.6, R_TEMEL); kutu(x, z + 0.9, 1, 0, 0.9, 0.4, y, y + 0.55, R_TEMEL); }
  const grup = new THREE.Group(); grup.name = 'koy_yapilari';
  if (T.n) { const m = new THREE.Mesh(T.geometri(), malzeme); m.castShadow = !mobil; m.receiveShadow = true; m.name = 'koy_evler'; grup.add(m); }
  if (bayraklar.length) { // Türk bayrağı (okul bayrak direği)
    const tex = bayrakDokusu(), mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
    for (const [x, y, z] of bayraklar) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), mat); m.position.set(x + 0.95, y - 0.65, z); grup.add(m); }
  }
  return { grup, guncelle() {}, dispose() { grup.traverse((o) => { o.geometry?.dispose(); if (o.material && o.material !== malzeme) { o.material.map?.dispose(); o.material.dispose(); } }); } };
}
let _bayrak = null;
function bayrakDokusu() {
  if (_bayrak) return _bayrak;
  const c = document.createElement('canvas'); c.width = 150; c.height = 100; const g = c.getContext('2d');
  g.fillStyle = '#e30a17'; g.fillRect(0, 0, 150, 100);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 50, 25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e30a17'; g.beginPath(); g.arc(56.25, 50, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 5 : 12.5; g.lineTo(80 + Math.cos(a) * r, 50 + Math.sin(a) * r); }
  g.fill();
  _bayrak = new THREE.CanvasTexture(c); _bayrak.colorSpace = THREE.SRGBColorSpace;
  return _bayrak;
}

// ---------------- elektrik: direk, pilon, ahşap köy direği ve sarkık teller ----------------
const R_BETON = RENK('#a7a49c'), R_CELIK = RENK('#7d8286'), R_AHSAP = RENK('#6b5d4f'), R_IZOL = RENK('#d8d4c8');
const TEL_YER = { // direğin üstündeki tel bağlantıları: [yanal, yükseklik]
  pilon: [[-5.2, 20.5], [5.2, 20.5], [-3.6, 24.5], [3.6, 24.5]],
  beton: [[-0.85, 9.3], [0, 9.6], [0.85, 9.3]],
  ahsap: [[-0.5, 7.9], [0.5, 7.9]],
};
function yonluKutu(T, cx, cy, cz, ux, uz, a, b, h, c, ust = true) { // y ekseni boyunca cy..cy+h; yatay ux,uz eksenli
  const vx = -uz, vz = ux, P = [[-a, -b], [-a, b], [a, b], [a, -b]].map(([u, v]) => [cx + ux * u + vx * v, cz + uz * u + vz * v]);
  for (let i = 0; i < 4; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 4]; T.dortgen([ax, cy, az], [bx, cy, bz], [bx, cy + h, bz], [ax, cy + h, az], c); }
  if (ust) { const A = T.k(P[0][0], cy + h, P[0][1], c), B = T.k(P[1][0], cy + h, P[1][1], c), C = T.k(P[2][0], cy + h, P[2][1], c), D = T.k(P[3][0], cy + h, P[3][1], c); T.u(A, C, B); T.u(A, D, C); }
}
function direkKur(T, x, y, z, tx, tz, tur, egik = 0) {
  const nx = -tz, nz = tx; // hatta dik yön (kollar bu yönde)
  if (tur === 'pilon') { // dört bacaklı, yukarı daralan çelik kafes yerine sade gövde + iki kol + tepe
    for (const [i, j] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { const bx = x + (tx * i + nx * j) * 2.6, bz = z + (tz * i + nz * j) * 2.6, ux = x + (tx * i + nx * j) * 0.9, uz = z + (tz * i + nz * j) * 0.9; T.dortgen([bx, y - 0.5, bz], [bx + 0.25, y - 0.5, bz], [ux + 0.25, y + 19, uz], [ux, y + 19, uz], R_CELIK); T.dortgen([bx + 0.25, y - 0.5, bz], [bx, y - 0.5, bz], [ux, y + 19, uz], [ux + 0.25, y + 19, uz], R_CELIK); }
    yonluKutu(T, x, y + 19, z, tx, tz, 0.9, 0.9, 7, R_CELIK);
    yonluKutu(T, x, y + 20.2, z, nx, nz, 5.6, 0.25, 0.35, R_CELIK); yonluKutu(T, x, y + 24.2, z, nx, nz, 4.0, 0.25, 0.35, R_CELIK);
    return;
  }
  if (tur === 'beton') { yonluKutu(T, x, y - 0.3, z, tx, tz, 0.16, 0.16, 10, R_BETON); yonluKutu(T, x, y + 9.05, z, nx, nz, 1.05, 0.07, 0.12, R_CELIK); for (const [o] of TEL_YER.beton) yonluKutu(T, x + nx * o, y + 9.17, z + nz * o, tx, tz, 0.05, 0.05, 0.3, R_IZOL); return; }
  // ahşap köy direği: hafif eğik gövde, kısa kol, iki porselen izolatör
  const ex = tx * egik, ez = tz * egik;
  for (let i = 0; i < 6; i++) { const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2, r = 0.12, P = (a, h) => [x + Math.cos(a) * r * (1 - h / 30) + ex * h, y - 0.3 + h, z + Math.sin(a) * r * (1 - h / 30) + ez * h]; T.dortgen(P(a0, 0), P(a0, 8.3), P(a1, 8.3), P(a1, 0), R_AHSAP); }
  yonluKutu(T, x + ex * 7.8, y + 7.6, z + ez * 7.8, nx, nz, 0.7, 0.05, 0.1, R_AHSAP);
  for (const [o] of TEL_YER.ahsap) yonluKutu(T, x + ex * 7.8 + nx * o, y + 7.7, z + ez * 7.8 + nz * o, tx, tz, 0.04, 0.04, 0.2, R_IZOL);
}
function telKur(dizi, a, b, tur, yuk, ya = null, yb = null) { // a→b arası sarkık teller (parabol, 8 parça)
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1 || L > 700) return;
  const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx, y0 = ya ?? yuk(a[0], a[1]), y1 = yb ?? yuk(b[0], b[1]), sark = Math.min(6, L * 0.025);
  for (const [o, h] of TEL_YER[tur]) {
    let px = a[0] + nx * o, py = y0 + h, pz = a[1] + nz * o;
    for (let i = 1; i <= 8; i++) { const t = i / 8, x = a[0] + (b[0] - a[0]) * t + nx * o, z = a[1] + (b[1] - a[1]) * t + nz * o, y = y0 + (y1 - y0) * t + h - sark * 4 * t * (1 - t); dizi.push(px, py, pz, x, y, z); px = x; py = y; pz = z; }
  }
}
let _telM = null, sonGece = -1; const _telGece = new THREE.Color('#0c0c0e');
// çizgi hep bir piksel kalınlıkta: uzakta teller üst üste binip koyu şerit gibi görünmesin diye 60 m'den sonra solar
function telMalzemesi() {
  const m = new THREE.LineBasicMaterial({ color: '#3d3b38', transparent: true, opacity: 0.55, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTelU;').replace('#include <project_vertex>', '#include <project_vertex>\nvTelU = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTelU;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= clamp(60.0 / max(vTelU, 1.0), 0.0, 1.0) * smoothstep(1400.0, 700.0, vTelU);');
  };
  m.customProgramCacheKey = () => 'koy-tel-1'; return m;
}
function telCizgi(dizi) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(dizi, 3)); g.computeBoundingSphere();
  const m = new THREE.LineSegments(g, (_telM ??= telMalzemesi())); m.name = 'tel'; return m;
}

// ---------------- köy tabelası ----------------
const _tabelaDoku = new Map();
function tabelaDokusu(ad) {
  if (_tabelaDoku.has(ad)) return _tabelaDoku.get(ad);
  const c = document.createElement('canvas'); c.width = 512; c.height = 176; const g = c.getContext('2d');
  g.fillStyle = '#0d4fa0'; g.fillRect(0, 0, 512, 176);
  g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(12, 12, 488, 152);
  const yazi = ad.toLocaleUpperCase('tr-TR');
  let boy = 84; g.font = `700 ${boy}px "Arial Narrow", Arial, sans-serif`;
  while (g.measureText(yazi).width > 450 && boy > 30) { boy -= 4; g.font = `700 ${boy}px "Arial Narrow", Arial, sans-serif`; }
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yazi, 256, 92);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  _tabelaDoku.set(ad, t);
  return t;
}
function tabelaKur(tab, zemin, M) {
  const g = new THREE.Group(), y = zemin.y(tab.x, tab.z);
  const on = new THREE.Mesh(M.panel, new THREE.MeshStandardMaterial({ map: tabelaDokusu(tab.ad), roughness: 0.55, metalness: 0 }));
  on.position.set(0, 2.25, 0.035);
  const arka = new THREE.Mesh(M.kutu, M.gri); arka.position.set(0, 2.25, 0); arka.scale.set(2.5, 0.86, 0.06);
  g.add(on, arka);
  for (const s of [-0.85, 0.85]) { const d = new THREE.Mesh(M.direk, M.gri); d.position.set(s, 1.35, -0.06); g.add(d); }
  g.position.set(tab.x, y - 0.05, tab.z); g.rotation.y = tab.yon;
  on.castShadow = arka.castShadow = true;
  return g;
}

// köy binasından yapı kurucusuna geçen alanlar (koyler.json, ayrıntı dosyası; oyuncunun "Evini düzenle" seçimi bunların üstüne yazılır)
const BINA_ALANLARI = ['kat', 'cati', 'catiRenk', 'duvar', 'duvarRenk', 'anten', 'avlu', 'minare', 'minareBant', 'altRenk'];

// ---------------- kurulum ----------------
export async function koylerKur({ d, sahne, renderer, kamera, mobil = false, ctx = null }) {
  let apiRef = null; // dönen nesne (tarlaHucreleri gibi yöntemlere iç işlevlerden erişim)
  const isN = ctx?.isNoktalari ?? null; // iş tahtaları (is-noktasi.js): kayıt defteri her köy için, ağ yalnız yüklü köyde
  const url = (f) => new URL('./' + VERI + f, import.meta.url);
  const INCE = new URLSearchParams(location.search).get('incezemin') !== '0'; // köylerin oyulmuş dere yatakları (?incezemin=0 kapatır)
  const [veri, binH, binO, dagYolu, yolLevha, inceTanim, inceDere, inceKaya] = await Promise.all([
    koyVerisi().then((v) => v.veri), // yol-agi.js ile ortak: dosya bir kez indirilir, bir kez ayrıştırılır
    fetch(url('koyler.bin')).then((r) => r.arrayBuffer()),
    fetch(url('koyler-ortu.bin')).then((r) => r.arrayBuffer()),
    DOGU ? fetch(url('tendurek-yol.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null, // Tendürek 4x4 yolu (araclar/tendurek-yol.mjs); yoksa hiçbir şey değişmez
    fetch(url('anayol-levha.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null), // ana yolun mesafe levhaları (araclar/anayol-levha-yaz.mjs)
    DOGU && INCE ? fetch(url('koy/zemin.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null, // elle okunan köy: dere yatağı ve yar (araclar/koy-zemin-yaz.mjs)
    INCE ? fetch(url('koy/dere.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null, // bütün köylerin dere yatakları (araclar/koy-zemin-uret.mjs)
    INCE ? fetch(url('koy/kaya.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null, // kayalık köyler (araclar/koy-kaya-uret.mjs)
  ]);
  for (const y of dagYolu?.yollar ?? []) if (veri.yollar.some((q) => Math.hypot(q.n[0][0] - y.n[0][0], q.n[0][1] - y.n[0][1]) < 2)) veri.yollar.push({ tur: 'toprak', yuzey: 'toprak', ad: y.ad ?? null, gen: y.gen, n: y.n }); // yalnız göl yolunun ucuna bağlanabiliyorsa
  // ayrıntılı köyler (uydudan ev ev çizilmiş, araclar/koy-ayrinti.mjs): veri/koy/<ad>.json kaba Microsoft tabanlarının,
  // OSM cami/okul/çeşme yerlerinin yerine geçer; avlu ve tarla duvarları, ağaçlar, ot yığınları gerçek yerlerinde (?ayrinti=0 kapatır)
  if (new URLSearchParams(location.search).get('ayrinti') !== '0') {
    const adlar = await fetch(url('koy/dizin.json')).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    await Promise.all(adlar.map(async (ad) => {
      const a = await fetch(url('koy/' + ad + '.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const k = a && veri.koyler.find((q) => q.id === a.id); if (!k) return;
      // Kısmi ekler eski evlerin sırasını ve oyuncunun düzenleme kimliklerini korur.
      if (a.ekBinalar) { if (!k.ayrinti) k.binalar.push(...a.ekBinalar); return; }
      k.binalar = a.binalar; k.ayrinti = a;
      k.duvar = [...(k.duvar ?? []), ...(a.duvarlar ?? [])];
      for (const alan of ['cesme', 'cami', 'okul']) if (a[alan]?.length) k[alan] = a[alan];
      // köy sokakları uydudan (yüzey 2025 görüntüsüne göre); OSM'deki karşılıkları ilk noktalarıyla silinir
      if (a.osmYolSil?.length) veri.yollar = veri.yollar.filter((y) => !a.osmYolSil.some(([x, z]) => Math.abs(y.n[0][0] - x) < 0.05 && Math.abs(y.n[0][1] - z) < 0.05));
      if (a.yollar?.length) veri.yollar.push(...a.yollar);
    }));
  }
  const zemin = d.zemin, Y = zemin.yakin, U = zemin.uzak, EK = zemin.ekler;
  // ev düzenleri ("kendi evini tanı"): oyun dosyasındaki ortak düzen + bu cihazda yapılanlar (cihazdaki önce gelir)
  const YEREL_DUZEN = 'agrida_koy_duzen_v1';
  const ortakDuzen = await fetch(url('duzen/koyler.json'), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  let yerelDuzen = {}; try { yerelDuzen = JSON.parse(localStorage.getItem(YEREL_DUZEN) ?? '{}') ?? {}; } catch { yerelDuzen = {}; }
  const duzenAl = (id) => yerelDuzen[id] ?? ortakDuzen.binalar?.[id] ?? null;
  const K = veri.karo, KB = K.boy, KA = K.adim, KN = K.n, NN = KN * KN;
  const grup = new THREE.Group(); grup.name = 'koyler'; sahne.add(grup);

  // --- karolar ---
  const karolar = new Map(), H16 = new Uint16Array(binH), O8 = new Uint8Array(binO);
  K.liste.forEach(([ti, tj], idx) => {
    const h = new Float32Array(NN); for (let k = 0; k < NN; k++) h[k] = 1000 + H16[idx * NN + k] / 10;
    const t = new Izgara({ x0: K.x0 + ti * KB, z0: K.z0 + tj * KB, dx: KA, dz: KA, nx: KN, nz: KN }, h, O8.subarray(idx * NN, (idx + 1) * NN));
    Object.assign(t, { ti, tj, ad: 'koy', ince: null, sade: null, sadeAralik: null });
    karolar.set(ANAH(ti, tj), t);
  });
  const karoAl = (x, z) => karolar.get(ANAH(Math.floor((x - K.x0) / KB), Math.floor((z - K.z0) / KB)));
  // Kurulum tek seferde telefonda ~1 sn donduruyordu (oyun başlarken): aşama aralarında ve uzun döngülerde kare çizilsin diye
  // kısa nefes (setTimeout 0). Yarım kurulum görünmez: köy dünyası koyDunya'ya ancak sonda verilir; zemin.izgara hemen tutarlı.
  // nefes: bir kare çizilsin. Uzun döngülerin içinde de ~8 ms'de bir (DOLU()): tek parça döngüler (köy yollarının kova dizini,
  // karo kenar harmanı, yol hücreleri) telefonda 150–230 ms donduruyordu. Bu yapılar köy kurulumu bitene dek oyuna verilmez.
  let _nt = performance.now();
  const nefes = () => new Promise((r) => setTimeout(() => { _nt = performance.now(); r(); }, Math.max(0, (AYAR.arkaBekle ?? 0) - performance.now()))); // Başla geçişinde bekler
  const DOLU = () => performance.now() - _nt > 8;
  await nefes();
  // karo bölgesinin dış 200 m'si kaba araziye karışır (komşu karosu olmayan kenar ve köşelerden uzaklık)
  const KUSAK = U.dx; // 200 m: kaba arazinin bir hücresi (köşesinin dört komşu hücresi bölgedeyse alçaltıldığı için yeter)
  const ustPay = (dd) => 0.06 + 0.24 * Math.min(1, dd / 20); // kaba ağın üstünde kalma payı; kenarda 6 cm (30 cm'lik payla yol dikişte basamak yapıyordu). sahne.js'teki sınır kuşağıyla aynı
  // kaba ağın o noktada alçaldığı metre: karoların içinde en az 30, vadi daha derinse köşenin çevresindeki dört hücrenin en alçak karo noktasının 1 m altı (sabit 30 m'de
  // derin vadide kaba arazi yolun ve evlerin üstünü örtüyordu). Kuşakta vadi kaba araziden alçaksa karo da bu kadar iner; yoksa 200 m boyunca kabada kalıp birden 30–50 m düşüyordu
  const karoVar = (x, z) => karolar.has(ANAH(Math.floor((x - K.x0) / KB), Math.floor((z - K.z0) / KB))), inikler = new Map(), enAlt = new Float32Array(U.nx * U.nz).fill(Infinity);
  for (const t of karolar.values()) {
    if (DOLU()) await nefes();
    for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) { // hücre çizgisine bir adımdan yakın nokta iki hücreye de sayılır (ince üçgen çizgiyi aşar)
      const fx = (t.x0 + i * KA - U.x0) / U.dx, fz = (t.z0 + j * KA - U.z0) / U.dz, e = KA / U.dx * 0.999, y = t.h[j * KN + i], p1 = Math.min(U.nx - 1, Math.floor(fx + e)), q1 = Math.min(U.nz - 1, Math.floor(fz + e));
      for (let q = Math.max(0, Math.floor(fz - e)); q <= q1; q++) for (let p = Math.max(0, Math.floor(fx - e)); p <= p1; p++) if (y < enAlt[q * U.nx + p]) enAlt[q * U.nx + p] = y;
    }
  }
  const inikMi = (i, j) => {
    const a = i * 4096 + j; let v = inikler.get(a); if (v !== undefined) return v; v = 0;
    const x = U.x0 + i * U.dx, z = U.z0 + j * U.dz, h = U.dx / 2, k = j * U.nx + i;
    if (i > 0 && j > 0 && i < U.nx && j < U.nz && karoVar(x - h, z - h) && karoVar(x + h, z - h) && karoVar(x - h, z + h) && karoVar(x + h, z + h)) v = Math.max(30, U.h[k] - Math.min(enAlt[k], enAlt[k - 1], enAlt[k - U.nx], enAlt[k - U.nx - 1]) + 1);
    inikler.set(a, v); return v;
  };
  const inis = (x, z) => {
    const fx = (x - U.x0) / U.dx, fz = (z - U.z0) / U.dz, i = Math.min(U.nx - 2, Math.floor(fx + 1e-9)), j = Math.min(U.nz - 2, Math.floor(fz + 1e-9)), p = fx - i, q = fz - j;
    const a = inikMi(i, j), b = inikMi(i + 1, j), c = inikMi(i, j + 1), e = inikMi(i + 1, j + 1); return p + q <= 1 ? a + (b - a) * p + (c - a) * q : e + (c - e) * (1 - p) + (b - e) * (1 - q);
  };
  for (const t of karolar.values()) {
    if (DOLU()) await nefes();
    const yok = (a, b) => !karolar.has(ANAH(t.ti + a, t.tj + b));
    const W = yok(-1, 0), E = yok(1, 0), N = yok(0, -1), S = yok(0, 1), NW = yok(-1, -1), NE = yok(1, -1), SW = yok(-1, 1), SE = yok(1, 1);
    if (!(W || E || N || S || NW || NE || SW || SE)) continue;
    for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) {
      const lx = i * KA, lz = j * KA, rx = KB - lx, rz = KB - lz;
      let dd = Infinity;
      if (W) dd = Math.min(dd, lx); if (E) dd = Math.min(dd, rx); if (N) dd = Math.min(dd, lz); if (S) dd = Math.min(dd, rz);
      if (NW) dd = Math.min(dd, Math.hypot(lx, lz)); if (NE) dd = Math.min(dd, Math.hypot(rx, lz)); if (SW) dd = Math.min(dd, Math.hypot(lx, rz)); if (SE) dd = Math.min(dd, Math.hypot(rx, rz));
      if (dd >= KUSAK) continue;
      const k = j * KN + i, kaba = U.yukseklik(t.x0 + lx, t.z0 + lz) + ustPay(dd), u = dd / KUSAK, yy = u * u * (3 - 2 * u), f = t.h[k] - kaba;
      t.h[k] = kaba + (f >= 0 ? yy * f : Math.max(yy * f, -29 / 30 * inis(t.x0 + lx, t.z0 + lz)));
    }
  }
  // Kasaba kutusuna taşan karolar (Yanoba ve kuzeydeki mezralar): kutunun içinde kasaba ağının altına iner, dışındaki ilk 200 m'de kasabanın
  // kenarı gibi kaba araziye karışır. Yoksa 100 m'lik sade karo ağı kasabanın sokaklarını örtüyordu.
  const KIYI = mobil ? 200 : 100; // sade ağın köşe aralığı: sınıra komşu köşe kaba arazinin hizasında kalsın
  for (const t of karolar.values()) {
    if (t.x0 > Y.x1 + KUSAK || t.x1 < Y.x0 - KUSAK || t.z0 > Y.z1 + KUSAK || t.z1 < Y.z0 - KUSAK) continue;
    if (DOLU()) await nefes();
    for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) {
      const x = t.x0 + i * KA, z = t.z0 + j * KA, ax = Math.max(Y.x0 - x, x - Y.x1), az = Math.max(Y.z0 - z, z - Y.z1);
      const dd = ax > 0 && az > 0 ? Math.hypot(ax, az) : Math.max(ax, az);
      if (dd >= KUSAK) continue;
      const k = j * KN + i, kaba = U.yukseklik(x, z) + ustPay(Math.max(0, dd));
      if (dd < 0) { t.h[k] = kaba - (dd < -KIYI ? Math.max(30, Y.inis?.(x, z) ?? 0) : dd < -KA ? 1 : -0.1 * dd / KA); continue; } // sınıra komşu köşe: kenardan geçen yol 1 m basamak atlamasın
      const u = dd / KUSAK, yy = u * u * (3 - 2 * u), f = t.h[k] - kaba; if (f < 0 && f > -0.25) continue; // karo bölgesinin kenarı da burada: 6 cm'lik payı bozma
      t.h[k] = kaba + (f >= 0 ? yy * f : Math.max(yy * f, -29 / 30 * inis(x, z))); // vadi: yukarıdaki gibi
    }
  }
  // zemin: önce kasaba ve diğer ayrıntılı alanlar, sonra köy karosu, en son kaba arazi. Haritanın sınırı artık bütün ilçe.
  zemin.izgara = (x, z) => { if (Y.icinde(x, z)) return Y; for (const e of EK) if (e.icinde(x, z)) return e; return karoAl(x, z) ?? U; };
  zemin.icinde = (x, z, pay = 0) => U.icinde(x, z, pay + 600);

  await nefes();
  // kaba arazi karo bölgesinin içinde alçalır (en az 30 m, yukarıdaki inikMi; köşesinin dört komşu hücresi de bölgedeyse; kenar köşeleri yerinde kalır)
  const uzakM = d.gruplar.arazi[1];
  {
    const A = uzakM.geometry.attributes.position.array, dusuk = new Uint8Array(U.nx * U.nz);
    for (const t of karolar.values()) {
      const i0 = Math.max(0, Math.round((t.x0 - U.x0) / U.dx)), i1 = Math.min(U.nx - 1, Math.round((t.x1 - U.x0) / U.dx));
      const j0 = Math.max(0, Math.round((t.z0 - U.z0) / U.dz)), j1 = Math.min(U.nz - 1, Math.round((t.z1 - U.z0) / U.dz));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * U.nx + i, dus = dusuk[k] ? 0 : inikMi(i, j); if (!dus) continue;
        A[k * 3 + 1] -= dus; dusuk[k] = 1;
      }
    }
    uzakM.geometry.attributes.position.needsUpdate = true;
    uzakM.geometry.computeVertexNormals();
  }

  await nefes();
  // köy içi zemin: evlerin sık olduğu yerde çıplak, tozlu gri-bej toprak (Dostali fotoğrafları); bina merkezleri 20 m'lik hücrelerde sayılır
  const TOZ = new Map(), TH = 20, tozAnah = (a, c) => (a + 8192) * 16384 + (c + 8192);
  for (const k of veri.koyler) for (const b of k.binalar) { let x = 0, z = 0; for (const q of b.p) { x += q[0]; z += q[1]; } x /= b.p.length; z /= b.p.length; const a = tozAnah(Math.floor(x / TH), Math.floor(z / TH)); TOZ.set(a, (TOZ.get(a) ?? 0) + 1); }
  const tozYogun = (x, z) => {
    const i0 = Math.floor(x / TH), j0 = Math.floor(z / TH); let n = 0;
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const v = TOZ.get(tozAnah(i0 + a, j0 + c)); if (v) n += v * (Math.abs(a) <= 1 && Math.abs(c) <= 1 ? 1 : 0.45); }
    return smo(0.6, 4.5, n);
  };
  const TOZ_RENK = new THREE.Color(PALET.arazi.bozkir).lerp(PALET.arazi.gri, 0.5).multiplyScalar(0.97), _tc = new THREE.Color();
  // kayalık köyler: { renk, yarlar, serit, pay }; renge göre taşlık zeminin koyulaşması
  const KAYA = koyGercekMi() ? { ...inceKaya, ...(inceTanim?.[ESNEMEZ] ? { [ESNEMEZ]: { renk: 0, yarlar: inceTanim[ESNEMEZ].yarlar, serit: SERIT, sik: true } } : {}) } : {}, TASLIK = Object.values(KAYA), TAS_TON = [[0.69, 0.67, 0.56], [0.36, 0.35, 0.3], [0.1, 0.11, 0.1], [0.2, 0.4, 0.44]]; for (const q of TASLIK) q.pay = taslikKur(q.serit);
  const tozla = (g) => {
    const P = g.attributes.position.array, C = g.attributes.color.array;
    for (let q = 0; q < P.length / 3; q++) { const t = tozYogun(P[q * 3], P[q * 3 + 2]) * 0.85; if (t <= 0.01) continue; _tc.setRGB(C[q * 3], C[q * 3 + 1], C[q * 3 + 2]).lerp(TOZ_RENK, t); C[q * 3] = _tc.r; C[q * 3 + 1] = _tc.g; C[q * 3 + 2] = _tc.b; }
    for (const q of TASLIK) if (q.pay.karo(P[0], P[2], K.boy)) {
      const [a, b, c] = TAS_TON[q.renk];
      for (let i = 0; i < P.length; i += 3) {
        const t = q.pay(P[i], P[i + 2]); if (!t) continue;
        C[i] *= 1 - a * t; C[i + 1] *= 1 - b * t; C[i + 2] *= 1 - c * t;
      }
    }
    return g;
  };

  // sade ağ: bütün karolar 100 m aralıkla tek parça (ayrıntılı karo yüklenince onun köşeleri 60 m aşağı iner).
  // Telefonda 200 m (bölge arazisiyle aynı aralık): kasabadan da her karede çizilen ~206 bin üçgen → ~75 bin; yakındaki köy
  // karoları yine ayrıntılı yüklenir.
  const araziM = d.gruplar.arazi[0].material, SADE = mobil && (KN - 1) % 10 === 0 ? 10 : 5, SN = (KN - 1) / SADE + 1;
  await nefes();
  const sadeM = await (async () => {
    const parcalar = [];
    let nk = 0, ni = 0, say = 0;
    for (const t of karolar.values()) {
      if (++say % 40 === 0) await nefes(); // ~700 karo: 40'ta bir kare çizilsin
      const h = new Float32Array(SN * SN), o = new Uint8Array(SN * SN);
      for (let j = 0; j < SN; j++) for (let i = 0; i < SN; i++) { h[j * SN + i] = t.h[j * SADE * KN + i * SADE]; o[j * SN + i] = t.ortu ? t.ortu[j * SADE * KN + i * SADE] : 0; }
      t.sade = new Izgara({ x0: t.x0, z0: t.z0, dx: KA * SADE, dz: KA * SADE, nx: SN, nz: SN }, h, o);
      const g = tozla(araziOlustur(t.sade, { duvar: 40 }));
      t.sadeAralik = [nk, g.attributes.position.count];
      parcalar.push(g); nk += g.attributes.position.count; ni += g.index.count;
    }
    const P = new Float32Array(nk * 3), C = new Float32Array(nk * 3), Nn = new Float32Array(nk * 3), E = new Float32Array(nk), I = new Uint32Array(ni);
    let ok = 0, oi = 0;
    for (const g of parcalar) {
      P.set(g.attributes.position.array, ok * 3); C.set(g.attributes.color.array, ok * 3); Nn.set(g.attributes.normal.array, ok * 3); if (g.attributes.ekiliM) E.set(g.attributes.ekiliM.array, ok);
      const gi = g.index.array; for (let q = 0; q < gi.length; q++) I[oi + q] = gi[q] + ok;
      ok += g.attributes.position.count; oi += gi.length; g.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('ekiliM', new THREE.BufferAttribute(E, 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, araziM); m.name = 'koy_arazi_sade'; m.receiveShadow = true;
    grup.add(m);
    return m;
  })();
  const sadeGizle = (t, gizli) => {
    const P = sadeM.geometry.attributes.position, [s, n] = t.sadeAralik, dy = gizli ? -60 : 60;
    for (let q = s; q < s + n; q++) P.array[q * 3 + 1] += dy;
    P.addUpdateRange(s * 3, n * 3); P.needsUpdate = true;
  };
  const karoYukle = (t) => {
    if (t.ince) return; zemin.ince?.hazirla(t);
    t.ince = Object.assign(new THREE.Mesh(inceAgEkle(t, tozla(araziOlustur(t, { duvar: 40 }))), araziM), { receiveShadow: true, name: 'koy_arazi' });
    grup.add(t.ince); sadeGizle(t, true);
  };
  const karoBirak = (t) => {
    if (!t.ince) return;
    grup.remove(t.ince); t.ince.geometry.dispose(); t.ince = null; sadeGizle(t, false);
  };
  const gorunenY = (x, z) => { const t = karoAl(x, z); if (t && !(Y.icinde(x, z) || EK.some((e) => e.icinde(x, z)))) return t.ince ? t.yukseklik(x, z) : t.sade.yukseklik(x, z); return zemin.y(x, z); };

  await nefes();
  // --- yollar ---
  const yollar = koseleriYumusat(veri.yollar).map((y) => {
    const gen = y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6);
    return { ...y, gen, pay: PAY[y.yuzey] ?? 0.2 };
  });
  // kasaba kapısı: kasabanın yolu kutu kenarından 25–150 m içeride başlar (köy yolunun ucunda). Aradaki parça da köy yolundan çizilir (ucta), kaplama payı son 25 m'de kasabanınkine çıkar
  const KASABA_PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36 }; // sahne.js YOL_PAY
  for (const y of yollar) for (const [a, b] of [y.n[0], y.n.at(-1)]) { const s = Y.icinde(a, b, 2) && zemin.yolUstunde?.(a, b); if (s) (y.uc ??= []).push([a, b, KASABA_PAY[s] ?? 0.42]); }
  const payi = (y, x, z) => { let v = y.pay; if (y.uc) for (const [a, b, p] of y.uc) v = Math.max(v, y.pay + (p - y.pay) * (1 - smo(0, 25, Math.hypot(x - a, z - b)))); return v; };
  const ucYaninda = (y, x, z, r) => !!y.uc?.some(([a, b]) => Math.hypot(x - a, z - b) < r);
  const SH = 40, segKova = new Map(), kovaAnah = (a, c) => (a + 4096) * 8192 + (c + 4096);
  for (const y of yollar) for (let i = 1; i < y.n.length; i++) {
    if (DOLU()) await nefes();
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], s = { ax, az, bx, bz, yol: y }, p = y.gen / 2 + BANKET + 1;
    for (let a = Math.floor((Math.min(ax, bx) - p) / SH); a <= Math.floor((Math.max(ax, bx) + p) / SH); a++)
      for (let c = Math.floor((Math.min(az, bz) - p) / SH); c <= Math.floor((Math.max(az, bz) + p) / SH); c++) {
        const k = kovaAnah(a, c); let L = segKova.get(k); if (!L) segKova.set(k, (L = [])); L.push(s);
      }
  }
  const kovaAl = (a, c) => segKova.get(kovaAnah(a, c)), zincirler = anayolZinciri(yollar, kovaAl, SH); await nefes(); // ana yollar: uç uca zincir, karşı kolu olanlar (y.s0, y.bolunmus)
  // en yakın yol (d < 0: kaplamanın üstünde, 0..BANKET: bankette). Birkaç kaplamanın içindeyse en yükseği (toprak yolun asfalta girdiği ağızda asfalt);
  // pay: orada bütün yolların en yüksek payı, gor: çizilen şeridin payı. Yalnız en yakına bakılınca ağızda asfaltın üstünde 16–20 cm çukur kalıyordu
  const yolBul = (x, z, enCok = BANKET) => {
    const L = segKova.get(kovaAnah(Math.floor(x / SH), Math.floor(z / SH))); if (!L) return null;
    let en = null, enD = Infinity, enT = 0, enS = Infinity, pay = 0, gor = 0;
    for (const s of L) {
      const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / L2));
      const dd = Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) - s.yol.gen / 2;
      const yp = payi(s.yol, x, z), sira = dd < 0 ? dd - yp * 100 : dd; if (sira < enS) { enS = sira; enD = dd; en = s; enT = t; }
      if (dd < BANKET) { pay = Math.max(pay, dd < 0 ? yp : yp * (1 - smo(0, BANKET, dd))); gor = Math.max(gor, dd < 0 ? yp : yp - (0.06 + yp) * (dd / BANKET)); }
    }
    return en && enD < enCok ? { yol: en.yol, d: enD, s: en, t: enT, pay, gor } : null;
  };
  // aynı yerden geçen öbür yollardan (kavşak) bu yolun üstünde çizilenin payı, yoksa 0. Sıra: kaplama payı, genişlik, dosyadaki yer. Uç uca eklenen yolun ucu sayılmaz
  yollar.forEach((y, i) => { y.sira = y.pay * 1e6 + y.gen * 1e3 - i / 1e3; });
  const ustYol = (yol, x, z) => {
    let v = 0; for (const s of segKova.get(kovaAnah(Math.floor(x / SH), Math.floor(z / SH))) ?? []) {
      if (s.yol === yol || s.yol.sira < yol.sira || s.yol.pay <= v) continue; const ex = s.bx - s.ax, ez = s.bz - s.az, t = ((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez || 1), u = Math.min(1, Math.max(0, t));
      if (s.yol.pay === yol.pay && ((t <= 0.001 && s.ax === s.yol.n[0][0] && s.az === s.yol.n[0][1]) || (t >= 0.999 && s.bx === s.yol.n.at(-1)[0] && s.bz === s.yol.n.at(-1)[1]))) continue;
      if (Math.hypot(s.ax + ex * u - x, s.az + ez * u - z) < s.yol.gen / 2) v = s.yol.pay;
    } return v;
  };
  const ucta = (x, z, enCok) => { const r = yolBul(x, z, enCok); return r?.yol.uc?.some(([a, b]) => Math.hypot(x - a, z - b) < 160) && !zemin.yolUstunde(x, z) ? r : null; }; // kasaba kutusunun içinde: köy yolunun kasaba yoluna bağlanan ucu
  const puruz = (y, x, z) => y.yuzey === 'asfalt' ? 0 : (y.yuzey === 'toprak' ? 0.045 : 0.022) * (Math.sin(x * 0.9 + z * 0.37) * Math.sin(z * 0.83 - x * 0.29) + 0.5 * Math.sin(x * 2.3 + z * 1.9));

  // --- çamur ---
  const MH = 30, camurKova = new Map();
  const camurlar = veri.camurlar.filter(([x, z]) => !ozelde(x, z) && !Y.icinde(x, z, -30));
  for (const m of camurlar) for (let a = Math.floor((m[0] - m[2] * 1.3) / MH); a <= Math.floor((m[0] + m[2] * 1.3) / MH); a++) for (let c = Math.floor((m[1] - m[2] * 1.3) / MH); c <= Math.floor((m[1] + m[2] * 1.3) / MH); c++) {
    const k = kovaAnah(a, c); let L = camurKova.get(k); if (!L) camurKova.set(k, (L = [])); L.push(m);
  }
  const camurR = (m, aci) => m[2] * (1 + 0.13 * Math.sin(aci * 3 + m[0] * 0.1) + 0.08 * Math.sin(aci * 7 + m[1] * 0.13));
  const camur = (x, z) => {
    const L = camurKova.get(kovaAnah(Math.floor(x / MH), Math.floor(z / MH))); if (!L) return 0;
    let v = 0;
    for (const m of L) { const dx = x - m[0], dz = z - m[1], dd = Math.hypot(dx, dz); if (dd > m[2] * 1.25) continue; const R = camurR(m, Math.atan2(dz, dx)); v = Math.max(v, smo(R, R * 0.55, dd)); }
    return v;
  };

  // --- dereler ve göletler (OSM): suda ve kıyısında araç çamurdaki gibi zorlanır ---
  const DERE_GEN = { river: 7, canal: 3, stream: 2.2, ditch: 1.2, drain: 1.2 };
  const inceDereler = dereAc(inceDere), dereler = koseleriYumusat(osmKes(veri.dereler ?? [], [...inceDereler, ...(inceDere?.kes ?? []).map((osm) => ({ osm }))]).filter((r) => r.n.length > 1), 2).map((r) => ({ ...r, gen: DERE_GEN[r.tur] ?? 2 }));
  // ince zemin: köyün deresi geçen gözlerde arazi gerçekten oyulur (koy-ince-zemin.js); yatağın suyu da buradan gelir
  const yolKenari = (x, z, enCok) => { // en yakın yolun kenarına uzaklık (yolBul yalnız 2,3 m öteyi görür)
    let e = enCok; const bak = new Set(); for (const a of [x - enCok, x + enCok]) for (const c of [z - enCok, z + enCok]) bak.add(kovaAnah(Math.floor(a / SH), Math.floor(c / SH)));
    for (const k of bak) for (const s of segKova.get(k) ?? []) { const ex = s.bx - s.ax, ez = s.bz - s.az, t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez || 1))); e = Math.min(e, Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) - s.yol.gen / 2); }
    return e;
  };
  const yolSeg = (x0, z0, x1, z1) => { const L = new Set(); for (let a = Math.floor(x0 / SH); a <= Math.floor(x1 / SH); a++) for (let c = Math.floor(z0 / SH); c <= Math.floor(z1 / SH); c++) for (const s of segKova.get(kovaAnah(a, c)) ?? []) L.add(s); return [...L].map((s) => [s.ax, s.az, s.bx, s.bz, s.yol.gen / 2]); };
  if (inceTanim || inceDereler.length || inceKaya) try {
    const T = [...Object.values(inceTanim ?? {}), ...Object.entries(KAYA).filter(([id]) => id !== ESNEMEZ).map(([, q]) => ({ dereler: [], yarlar: q.yarlar }))]; await nefes();
    zemin.ince = await inceZeminKur({ nefes, karolar: karolar.values(), tanim: T, dereler: inceDereler, evler: veri.koyler.flatMap((k) => k.binalar.map((b) => b.p)), yolSeg, koyler: veri.koyler, mobil }); for (const t of T) dereler.push(...t.dereler); dereler.push(...inceDereler); await nefes();
  } catch (h) { console.warn('köy ince zemini kurulamadı', h); }
  const sular = (veri.sular ?? []).map((q) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of q.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { p: q.p, x0, z0, x1, z1 }; });
  const dereKova = new Map();
  for (const r of dereler) for (let i = 1; i < r.n.length; i++) {
    if (DOLU()) await nefes();
    if (r.kuru || (Y.icinde(...r.n[i - 1], 2) && Y.icinde(...r.n[i], 2))) continue; // kuru yatakta su yok; kasabanın içi: dere sehir.json'dan çizilir (araclar/kasaba-dere.mjs), sokak çamur sayılmaz
    const [ax, az] = r.n[i - 1], [bx, bz] = r.n[i], sg = { ax, az, bx, bz, r }, p = r.gen / 2 + 3;
    for (let a = Math.floor((Math.min(ax, bx) - p) / SH); a <= Math.floor((Math.max(ax, bx) + p) / SH); a++) for (let c = Math.floor((Math.min(az, bz) - p) / SH); c <= Math.floor((Math.max(az, bz) + p) / SH); c++) { const k = kovaAnah(a, c); let L = dereKova.get(k); if (!L) dereKova.set(k, (L = [])); L.push(sg); }
  }
  const icindeCokgen = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
  const suIslak = (x, z) => { // 0..1: dere yatağında ve gölette 0,9, kıyıda azalır
    let v = 0;
    for (const sg of dereKova.get(kovaAnah(Math.floor(x / SH), Math.floor(z / SH))) ?? []) {
      const ex = sg.bx - sg.ax, ez = sg.bz - sg.az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - sg.ax) * ex + (z - sg.az) * ez) / L2));
      const dd = Math.hypot(sg.ax + ex * t - x, sg.az + ez * t - z) - sg.r.gen / 2; v = Math.max(v, 0.9 * smo(2.5, 0, dd));
    }
    for (const q of sular) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && icindeCokgen(x, z, q.p) && !(ozelde(x, z) && zemin.y(x, z) >= 3180.2)) v = 1; // Tendürek gölü: çokgenin sudan yüksekte kalan kıyısı kuru (tendurek-gol.js su düzeyi)
    return v;
  };

  // zemin: yol yüzeyi (araç), zemin türü ve çamur
  const eskiYuzey = zemin.yuzeyY;
  const kasabada = (x, z) => Y.icinde(x, z, 2); // kasaba ızgarası: yollar ve yüzey sehir.json'dan
  // toprak ve stabilize yolun fotoğraf dokulu örtüsü (av-yol.js) kaplamanın 8 cm üstünde (teker izinde ~5,5 cm): araba ve yaya ona basar, yoksa lastiğin altı toprağa
  // gömülü görünüyordu. Banketin 1,1 m'sinde söner. Örtünün kendisi kurulurken zemin.ortusuz açılır (altındaki kaplamayı sorar)
  const ORTU = 0.055, ortuPay = (r) => (zemin.ortusuz || r.yol.yuzey === 'asfalt' ? 0 : ORTU * Math.min(1, Math.max(0, 1 - r.d / 1.1)));
  zemin.yuzeyY = (x, z) => {
    const ic = kasabada(x, z), r = ic ? ucta(x, z) : ozelde(x, z) ? null : yolBul(x, z);
    if (ic && !(r?.d < 0)) return r ? Math.max(eskiYuzey(x, z), zemin.y(x, z) + r.pay) : eskiYuzey(x, z);
    const y = zemin.y(x, z); if (!r) return y;
    return y + Math.max(r.pay, (r.d < 0 ? r.yol.pay : r.pay) + ortuPay(r)) + (r.d < 0 ? puruz(r.yol, x, z) : 0);
  };
  // görünen yüzey (teker teması: teker-temas.js): yol şeridinin çizildiği kesit birebir (ortada 2 cm tepe, toprak yolda
  // teker izleri, bankette eğim), çizilen arazi (gorunenY); yalnız sarsıntı için olan pürüz yok (gövde onunla sarsılır)
  const eskiGorunur = zemin.gorunurY;
  const kesitDy = (yol, o) => { // o: yol ekseninden uzaklık (m)
    if (yol.yuzey === 'toprak') {
      if (o < 0.55) return 0.02 * (1 - o / 0.55);
      if (o < 0.8) return -0.035 * ((o - 0.55) / 0.25);
      if (o < 1.05) return -0.035 * (1 - (o - 0.8) / 0.25);
      return 0;
    }
    return 0.02 * Math.max(0, 1 - o / (yol.gen / 2));
  };
  zemin.gorunurY = (x, z) => {
    const ic = kasabada(x, z), r = ic ? ucta(x, z) : ozelde(x, z) ? null : yolBul(x, z);
    if (ic && !r) return eskiGorunur ? eskiGorunur(x, z) : eskiYuzey(x, z);
    const y = gorunenY(x, z); if (!r) return y;
    const o = ortuPay(r); return y + (r.d < 0 && r.gor <= r.yol.pay + o ? Math.max(r.gor - 0.035, r.yol.pay + kesitDy(r.yol, r.yol.gen / 2 + r.d) + o) : r.gor + (r.d < 0 ? 0 : o)); // bankette şerit araziye iner
  };
  zemin.gorunurY = dosemeliGorunur(zemin, zemin.gorunurY); // köylerden sonra kurulan ilçe yapılarının döşemesi (teker-temas.js)
  const donmus = () => (zemin.hava?.kar ?? 0) > 0.5; // kışın dereler ve göletler buz tutar: çamur gibi batırmaz, kaydırır (zemin türü 'buz')
  zemin.camurLeke = camur; // yalnız çamur lekesi: çamur örtüsü (camur-ortu.js) dereyi kapatmasın
  zemin.camur = (x, z) => { const c = camur(x, z); if (c > 0.9) return c; const r = yolBul(x, z, 0.5); return (r && r.d < 0) || donmus() ? c : Math.max(c, suIslak(x, z)); }; // yol suyun üstünden geçer (menfezler)
  zemin.zeminTuru = (x, z) => {
    if (kasabada(x, z)) { const s = zemin.yolUstunde?.(x, z); return s ? (s === 'toprak' ? 'toprak' : 'asfalt') : ucta(x, z, 0.2)?.yol.yuzey ?? 'cayir'; }
    if (camur(x, z) > 0.3) return 'camur';
    const r = yolBul(x, z, 0.2); if (r) return r.yol.yuzey;
    if (suIslak(x, z) > 0.3) return donmus() ? (suIslak(x, z) > 0.55 ? 'buz' : 'cayir') : 'camur';
    const iz = zemin.izgara(x, z);
    if (iz.ortu) { const i = Math.round((x - iz.x0) / iz.dx), j = Math.round((z - iz.z0) / iz.dz), o = iz.ortu[Math.min(iz.nz - 1, Math.max(0, j)) * iz.nx + Math.min(iz.nx - 1, Math.max(0, i))]; if (o === 60) return 'toprak'; }
    const ex = zemin.y(x + 1.5, z) - zemin.y(x - 1.5, z), ez = zemin.y(x, z + 1.5) - zemin.y(x, z - 1.5);
    return Math.hypot(ex, ez) / 3 > 0.6 ? 'kaya' : 'cayir';
  };

  await nefes();
  // yolları 1 km'lik hücrelere böl (karo kafesiyle aynı): hücre, kendi karosunun görünen yüzeyine oturur
  const ornekle = (n, adim) => { const r = [[n[0][0], n[0][1]]]; for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], [bx, bz] = n[i], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / adim)); for (let k = 1; k <= m; k++) r.push([ax + ((bx - ax) * k) / m, az + ((bz - az) * k) / m]); } return r; };
  // yolun hangi ucuna yuvarlak kaplama gerekir (y.kapak: [baş, son]): ortak uçta en üstteki yolunki. Geniş yolun ortasına bağlanan uçta ve dümdüz süren aynı kaplamada gerekmez
  {
    const ucNo = (p) => kovaAnah(Math.round(p[0] * 2) >> 3, Math.round(p[1] * 2) >> 3) * 64 + (Math.round(p[0] * 2) & 7) * 8 + (Math.round(p[1] * 2) & 7), D = new Map(), al = (p) => { const k = ucNo(p); let d = D.get(k); if (!d) D.set(k, (d = { uc: [], ic: 0 })); return d; };
    for (const y of yollar) for (const son of [0, 1]) { const n = y.n, p = son ? n.at(-1) : n[0], q = son ? n.at(-2) : n[1]; al(p).uc.push({ y, son, x: p[0], z: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) }); }
    for (const y of yollar) for (let i = 1; i < y.n.length - 1; i++) { const d = D.get(ucNo(y.n[i])); if (d) d.ic = Math.max(d.ic, y.sira); }
    for (const { uc, ic } of D.values()) {
      const u = uc.reduce((a, b) => (b.y.sira > a.y.sira ? b : a)), es = uc.filter((q) => q !== u && q.y.pay === u.y.pay); if (ic > u.y.sira || u.y.uc?.some(([a, b]) => Math.hypot(a - u.x, b - u.z) < 1)) continue;
      if (es.some((q) => Math.cos(q.a - u.a) < -0.995 && q.y.gen > u.y.gen - 0.5)) continue; (u.y.kapak ??= [null, null])[u.son] = { x: u.x, z: u.z, in: es.length || ic ? 0.025 : 0 };
    }
  }
  const hucreler = new Map();
  for (const y of yollar) {
    if (DOLU()) await nefes();
    const pts = ornekle(y.n, y.tur === 'ana' || y.tur === 'ara' ? 8 : 6);
    let cur = null, curK = null, sTop = y.s0 ?? Math.floor(karistir(y.n[0][0], y.n[0][1], 17) * 900); // yol boyu (yol-malzeme.js: çizgi kesikleri, maske)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, sA = sTop;
      sTop += Math.hypot(b[0] - a[0], b[1] - a[1]);
      // kasaba yolu ucunda düz biter, ama yolUstunde ucun yarım genişlik ilerisini de yol sayar: köy yolunun ilk 8 m'si çizilmiyor, asfaltı toprak şerit kesiyordu (ucYaninda)
      if ((kasabada(mx, mz) && !ucta(mx, mz, 0) && !ucYaninda(y, mx, mz, 9)) || ozelde(mx, mz)) { curK = null; continue; }
      const k = ANAH(Math.floor((mx - K.x0) / KB), Math.floor((mz - K.z0) / KB));
      if (k !== curK) { cur = { yol: y, pts: [a], s0: sA }; curK = k; let h = hucreler.get(k); if (!h) hucreler.set(k, (h = { k, ti: Math.floor((mx - K.x0) / KB), tj: Math.floor((mz - K.z0) / KB), parca: [], camur: [], mesh: null, durum: null })); h.parca.push(cur); }
      cur.pts.push(b);
    }
  }
  for (const m of camurlar) { const k = ANAH(Math.floor((m[0] - K.x0) / KB), Math.floor((m[1] - K.z0) / KB)); hucreler.get(k)?.camur.push(m); }
  const hucreAl = (x, z) => { const ti = Math.floor((x - K.x0) / KB), tj = Math.floor((z - K.z0) / KB), k = ANAH(ti, tj); let h = hucreler.get(k); if (!h) hucreler.set(k, (h = { k, ti, tj, parca: [], camur: [], mesh: null, durum: null })); return h; };
  for (const r of dereler) {
    if (DOLU()) await nefes(); if (r.kuru) continue;
    const pts = ornekle(r.n, r.ince ? 2.5 : 5); let cur = null, curK = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (kasabada(mx, mz) || ozelde(mx, mz) || (r.ince && yolKenari(mx, mz, 9) < zemin.ince.dolgu + 0.3)) { curK = null; continue; } // oyulmuş yatakta su yol dolgusunun altından geçer
      const h = hucreAl(mx, mz);
      if (h.k !== curK) { cur = { r, pts: [a] }; curK = h.k; (h.dere ??= []).push(cur); }
      cur.pts.push(b);
    }
  }
  for (const q of sular) { const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; if (!kasabada(cx, cz) && !ozelde(cx, cz)) (hucreAl(cx, cz).su ??= []).push(q); }
  // menfez ve küçük köprü: derenin yolu kestiği yerde yolun iki yanında beton baş duvarı (ağzı koyu, kanatlı); nehirde ayaklı ve korkuluklu
  const menfezler = [];
  for (const r of dereler) for (let i = 1; i < r.n.length; i++) {
    if (DOLU()) await nefes();
    const [ax, az] = r.n[i - 1], [bx, bz] = r.n[i], dx = bx - ax, dz = bz - az, dl = Math.hypot(dx, dz), bak = new Set(); if (dl < 0.01) continue;
    for (let a = Math.floor(Math.min(ax, bx) / SH); a <= Math.floor(Math.max(ax, bx) / SH); a++) for (let c = Math.floor(Math.min(az, bz) / SH); c <= Math.floor(Math.max(az, bz) / SH); c++) for (const y of segKova.get(kovaAnah(a, c)) ?? []) {
      if (bak.has(y)) continue; bak.add(y);
      const ex = y.bx - y.ax, ez = y.bz - y.az, el = Math.hypot(ex, ez), D = dx * ez - dz * ex, sin = Math.abs(D) / (dl * el || 1); if (sin < 0.3) continue; // dere yolla yan yana gidiyor
      const t = ((y.ax - ax) * ez - (y.az - az) * ex) / D, q = ((y.ax - ax) * dz - (y.az - az) * dx) / D; if (t < 0 || t > 1 || q < 0 || q > 1) continue;
      const x = ax + dx * t, z = az + dz * t; if (kasabada(x, z) || ozelde(x, z) || menfezler.some((m) => m.yol === y.yol && Math.hypot(m.x - x, m.z - z) < 14)) continue;
      const tx = ex / el, tz = ez / el, w = y.yol.gen / 2, dn = (dx * -tz + dz * tx) / dl, dt = (dx * tx + dz * tz) / dl, yan = [], boy = Math.min(18, r.gen / sin + 1.8);
      for (const sg of [1, -1]) { // o: yol ekseninden uzaklık, kay: suyun duvara vardığı yerin yol boyunca kayması
        const o = w + (r.ince ? zemin.ince.dolgu : y.yol.tur === 'ana' ? 1.1 : 0.7), kay = Math.max(-7, Math.min(7, (dt / dn) * sg * (o + 0.3))), cx = x + tx * kay - tz * sg * o, cz = z + tz * kay + tx * sg * o;
        if ([-0.5, -0.25, 0, 0.25, 0.5].some((f) => { const v = yolBul(cx + tx * boy * f, cz + tz * boy * f, 0.35); return v && v.d < 0.35; })) continue; // başka yolun (ya da kıvrılan yolun) üstüne duvar konmaz
        yan.push({ sg, cx, cz });
      }
      if (!yan.length) continue;
      const m = { x, z, tx, tz, w, boy, gen: Math.min(r.gen / sin, boy - 0.9), nehir: r.gen >= 5, yol: y.yol, yan }; menfezler.push(m); (hucreAl(x, z).menfez ??= []).push(m);
    }
  }
  inceEngelEkle(zemin, { kutu: menfezler.flatMap((m) => m.yan.map((q) => [q.cx - m.tz * q.sg * 0.22, q.cz + m.tx * q.sg * 0.22, Math.atan2(m.tx, m.tz), 0.4, m.boy / 2])) });
  // hattın direği yola denk gelirse yolun kenarına çekilir (çelik direğin ayakları 2,6 m açık)
  const yoldanCek = ([x, z], pay) => {
    const q = yolBul(x, z, pay); if (!q) return [x, z];
    const { ax, az, bx, bz } = q.s, L = Math.hypot(bx - ax, bz - az) || 1, ox = ax + (bx - ax) * q.t, oz = az + (bz - az) * q.t, nx = -(bz - az) / L, nz = (bx - ax) / L, o = q.yol.gen / 2 + pay + 0.3, yan = (x - ox) * nx + (z - oz) * nz < 0 ? -1 : 1;
    return [yan, -yan].map((w) => [ox + nx * o * w, oz + nz * o * w]).find(([a, b]) => !yolBul(a, b, pay)) ?? [x, z];
  };
  for (const e of veri.elektrik ?? []) { // OSM hatları: düğümlerde direk/pilon, aralarında sarkık teller
    const n = e.n.map((p) => (ozelde(...p) ? p : yoldanCek(p, e.tur === 'line' ? 3 : 0.9)));
    for (let i = 0; i < n.length; i++) {
      const [x, z] = n[i]; if (ozelde(x, z)) continue; // kasabanın içinden geçen hat da burada çizilir (şehir verisinde yok)
      const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      (hucreAl(x, z).direk ??= []).push({ x, z, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L, tur: e.tur });
      if (i < n.length - 1) { const [x2, z2] = n[i + 1]; (hucreAl((x + x2) / 2, (z + z2) / 2).tel ??= []).push({ a: [x, z], b: [x2, z2], tur: e.tur }); }
    }
  }
  const yolM = d.gruplar.yol[0]?.material ?? new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
  const RY = () => ({
    asfalt: { ana: PALET.yol.ana, ara: PALET.yol.ara, sokak: PALET.yol.sokak },
    stabilize: new THREE.Color(PALET.yol.toprak).lerp(PALET.yol.tas, 0.55).multiplyScalar(1.04),
    toprak: new THREE.Color(PALET.yol.toprak).multiplyScalar(0.93),
    iz: new THREE.Color(PALET.yol.toprak).multiplyScalar(0.7),
    ot: new THREE.Color(PALET.yol.toprak).lerp(PALET.arazi.yesil, 0.55),
    banket: new THREE.Color(PALET.yol.toprak).lerp(PALET.arazi.bozkir, 0.4).multiplyScalar(0.92),
    kiyi: new THREE.Color(PALET.arazi.yesil).multiplyScalar(0.9), kiyiIslak: RENK('#5a5040'), su2: new THREE.Color(PALET.su).multiplyScalar(0.85), suInce: RENK('#5b6357'), kiyiInce: new THREE.Color(PALET.arazi.yesil).lerp(RENK('#5a5040'), 0.62), kiyiKuru: new THREE.Color(0.222, 0.174, 0.126), // kiyiKuru: kıyı şeridinin dış ucu, ekranda yatağın ıslak tabanıyla (tarla-ortu.js YATAK_BOYA) aynı ton
    cizgi: PALET.cizgi, camur: RENK('#4a3a29'), camurKoyu: RENK('#33281d'), camurAcik: RENK('#5f4c38'), su: RENK('#3c4243'),
  });
  let YR = null;
  const R_BARIYER = RENK('#a9afb3'), R_DIREK_B = RENK('#8d9397'); // galvaniz boru (köprü korkuluğu); ana yolun bariyeri, levhası ve dikmesi: anayol.js
  const R_BETON = RENK('#aaa69c'), R_BETON2 = RENK('#8f8b82'), R_AGIZ = RENK('#17191a');
  function menfezCiz(T, { tx, tz, w, boy, gen, nehir, yol, yan }) {
    const D4 = (A, B, C, D, col, n) => { // n: yüzün baktığı yön
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], c = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
      if (c >= 0) T.dortgen(A, B, C, D, col); else T.dortgen(A, D, C, B, col);
    };
    for (const { sg, cx, cz } of yan) {
      const nx = -tz * sg, nz = tx * sg, K = 0.3, H = boy / 2, us = nehir ? 0.35 : 0.42; // n: yoldan dışarı
      const P = (u, v, y) => [cx + tx * u + nx * v, y, cz + tz * u + nz * v], yer = (u, v) => gorunenY(cx + tx * u + nx * v, cz + tz * u + nz * v);
      const yolY = (u) => Math.max(yer(u, 0), yer(u, -0.7)) + yol.pay, tepe = [-H, H].map((u) => yolY(u) + us), dip = [-H, H].map((u) => Math.min(yer(u, 0), yer(u, K + 0.4)) - 0.7);
      const ara = (d, u) => d[0] + ((d[1] - d[0]) * (u + H)) / boy, U = [tx, 0, tz], N = [nx, 0, nz], ters = (a) => a.map((q) => -q);
      const duvar = (u0, u1, v0, v1, alt, ust, col) => { // yol boyunca uzanan beton (üstü yolun eğimine uyar)
        const a0 = alt(u0), a1 = alt(u1), b0 = ust(u0), b1 = ust(u1);
        D4(P(u0, v1, a0), P(u1, v1, a1), P(u1, v1, b1), P(u0, v1, b0), col, N); D4(P(u0, v0, a0), P(u1, v0, a1), P(u1, v0, b1), P(u0, v0, b0), col, ters(N));
        D4(P(u0, v0, b0), P(u1, v0, b1), P(u1, v1, b1), P(u0, v1, b0), col, [0, 1, 0]); D4(P(u1, v0, a1), P(u1, v1, a1), P(u1, v1, b1), P(u1, v0, b1), col, U); D4(P(u0, v0, a0), P(u0, v1, a0), P(u0, v1, b0), P(u0, v0, b0), col, ters(U));
      };
      duvar(-H, H, 0, K, (u) => ara(dip, u), (u) => ara(tepe, u) - 0.12, R_BETON2);
      duvar(-H - 0.06, H + 0.06, -0.06, K + 0.06, (u) => ara(tepe, u) - 0.12, (u) => ara(tepe, u), R_BETON); // başlık
      // suyun girdiği koyu ağız: nehirde ayaklarla bölünür
      const goz = nehir ? Math.max(2, Math.round(gen / 3.2)) : 1, bo = gen / goz, pay = nehir ? 0.2 : 0;
      for (let g = 0; g < goz; g++) { const u0 = -gen / 2 + g * bo + pay, u1 = u0 + bo - 2 * pay, y0 = (u) => yer(u, K + 0.05) - 0.1, y1 = (u) => Math.max(y0(u) + 0.3, ara(tepe, u) - 0.24); D4(P(u0, K + 0.015, y0(u0)), P(u1, K + 0.015, y0(u1)), P(u1, K + 0.015, y1(u1)), P(u0, K + 0.015, y1(u0)), R_AGIZ, N); }
      // kanat duvarları: dere yatağına doğru açılıp alçalır
      for (const s of [-1, 1]) {
        const u0 = s * H, k = nehir ? 2 : 1.3, A = [u0, K], B = [u0 + s * k * 0.6, K + k], e = [-0.16 * s, 0.1], t0 = ara(tepe, u0) - 0.14, t1 = yer(...B) + 0.12, d0 = yer(...A) - 0.6, d1 = yer(...B) - 0.6, q = [tx * s * 0.8 - nx * 0.6, 0, tz * s * 0.8 - nz * 0.6];
        const A2 = [A[0] + e[0], A[1] + e[1]], B2 = [B[0] + e[0], B[1] + e[1]];
        D4(P(...A, d0), P(...B, d1), P(...B, t1), P(...A, t0), R_BETON2, q); D4(P(...A2, d0), P(...B2, d1), P(...B2, t1), P(...A2, t0), R_BETON2, ters(q)); D4(P(...A, t0), P(...B, t1), P(...B2, t1), P(...A2, t0), R_BETON, [0, 1, 0]);
      }
      if (nehir) { // boru korkuluk
        const n = Math.max(2, Math.round(boy / 2)), y = (u) => ara(tepe, u), bor = (u0, u1, h, r) => { for (const [v, m] of [[K / 2 + r, N], [K / 2 - r, ters(N)]]) D4(P(u0, v, y(u0) + h - r), P(u1, v, y(u1) + h - r), P(u1, v, y(u1) + h + r), P(u0, v, y(u0) + h + r), R_DIREK_B, m); D4(P(u0, K / 2 - r, y(u0) + h + r), P(u1, K / 2 - r, y(u1) + h + r), P(u1, K / 2 + r, y(u1) + h + r), P(u0, K / 2 + r, y(u0) + h + r), R_BARIYER, [0, 1, 0]); };
        bor(-H, H, 0.42, 0.03); bor(-H, H, 0.8, 0.035);
        for (let i = 0; i <= n; i++) { const u = -H + 0.05 + ((boy - 0.1) * i) / n; duvar(u - 0.035, u + 0.035, K / 2 - 0.035, K / 2 + 0.035, y, (q) => y(q) + 0.82, R_DIREK_B); }
      }
    }
  }
  // Şerit (yol, dere) 5–8 m'de bir örneklenir, arazi ağı 20 m'de bir kırılır: kırık iki örneğin arasında kalınca toprak şeridi deliyor, su ve asfalt kesik görünüyordu.
  // Delinen aralığa kırığın üstünden ek nokta girer (yalnız gereken yere). yan: şeridin iki kenarı (m), pay: araziden yüksekliği.
  // cukur (yolda): şerit araziden bu kadar ayrılınca da nokta girer. Teker ve gövde arazi + pay'a oturur (yuzeyY, gorunurY); çukurun üstünden düz geçen asfaltta araba 30–60 cm gömülüyordu.
  const kirikEkle = (pts, yan, pay, cukur = Infinity) => {
    for (let tur = 0; tur < 3; tur++) { // nokta eklenince köşedeki kenar çizgisi azıcık kayar: yeniden bakılır
      const r = [pts[0]], N = pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      for (let k = 1; k < pts.length; k++) {
        const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az), ek = [];
        if (L > 0.8) for (const o of [-yan, 0, yan]) {
          const px = ax + N[k - 1][0] * o, pz = az + N[k - 1][1] * o, dx = bx + N[k][0] * o - px, dz = bz + N[k][1] * o - pz, y0 = gorunenY(px, pz), y1 = gorunenY(px + dx, pz + dz);
          for (const [a, d] of [[px, dx], [pz, dz], [px + pz, dx + dz]]) for (let q = Math.ceil(Math.min(a, a + d) / KA), s = Math.floor(Math.max(a, a + d) / KA); q <= s; q++) { // karo ağının x, z ve köşegen çizgileri
            const t = (q * KA - a) / d; if (t * L > 0.4 && (1 - t) * L > 0.4 && ((f) => f > pay - 0.02 || Math.abs(f) > cukur)(gorunenY(px + dx * t, pz + dz * t) - y0 - (y1 - y0) * t)) ek.push(t);
          }
        }
        let son = 0; for (const t of ek.sort((a, b) => a - b)) if ((t - son) * L > 0.4) { r.push([ax + (bx - ax) * t, az + (bz - az) * t]); son = t; }
        r.push(pts[k]);
      }
      if (r.length === pts.length) break; pts = r;
    }
    return pts;
  };
  // dörtgenin iki köşegeninden yüksek olanı: arazinin sırtı şeridin altında kalır (son köşe C ya da A: q. sütunun türü)
  // pay (yolda): araziye + pay'a daha yakın olan köşegen (teker oraya oturur), yeter ki arazi delmesin
  const dortgenKur = (T, A, B, C, D, pay = null) => {
    const P = T.p, y = (q) => P[q * 3 + 1]; let ad = (y(A) + y(D)) / 2, bc = (y(B) + y(C)) / 2, sec = ad > bc + 0.005;
    if (pay !== null && Math.abs(ad - bc) > 0.03) { const g = (a, b) => gorunenY((P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2), e = ad - g(A, D), f = bc - g(B, C); if (Math.min(e, f) > 0.05) sec = Math.abs(e - pay) < Math.abs(f - pay); }
    if (sec) { T.u(B, D, A); T.u(A, D, C); } else { T.u(A, B, C); T.u(B, D, C); }
  };
  function hucreKur(h) {
    YR ??= RY();
    const T = new Topla(), c = new THREE.Color(), gurul = (col, x, z) => c.copy(col).multiplyScalar(0.93 + 0.14 * karistir(x, z, 7));
    const yeni = !!yolM.userData?.yolCizgiGolgelendirici; // yol-malzeme.js: niteliğe göre doku, çizgi, ıslaklık
    for (const { yol, pts: P0, s0 = 0 } of h.parca) {
      if (P0.length < 2) continue;
      const w = yol.gen / 2, pay = yol.pay, pts = kirikEkle(P0, w, pay, 0.03), n = pts.length;
      // kesit: [uzaklık, renk, yükseklik payı]
      const anaRenk = yol.yuzey === 'asfalt' ? YR.asfalt[yol.tur] ?? YR.asfalt.sokak : yol.yuzey === 'stabilize' ? YR.stabilize : YR.toprak;
      const kesit = yol.yuzey === 'toprak'
        ? [[-w - BANKET, YR.banket, -0.06], [-w, anaRenk, pay], [-1.05, anaRenk, pay], [-0.8, YR.iz, pay - 0.035], [-0.55, anaRenk, pay], [0, YR.ot, pay + 0.02], [0.55, anaRenk, pay], [0.8, YR.iz, pay - 0.035], [1.05, anaRenk, pay], [w, anaRenk, pay], [w + BANKET, YR.banket, -0.06]]
        : [[-w - BANKET, YR.banket, -0.06], [-w, anaRenk, pay], [0, anaRenk, pay + 0.02], [w, anaRenk, pay], [w + BANKET, YR.banket, -0.06]];
      // sütun türü: üçgenler (A,B,C)/(B,D,C) son köşesi C = q. sütun (düz/flat değişken) → q..q+1 bandının türü q. sütunda
      const yTur = koyYolTur(yol), sTur = kesit.map((_, q) => (q === 0 || q >= kesit.length - 2 ? YOL_TUR.banket : yTur));
      const satir = [], sYol = [];
      let sk = s0;
      for (let k = 0; k < n; k++) {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        const [x, z] = pts[k], nx = -tz, nz = tx;
        if (k) sk += Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1]);
        sYol.push(sk);
        satir.push(kesit.map(([o, col, dy], q) => { const px = x + nx * o, pz = z + nz * o;
          if (dy > 0) { const u = ustYol(yol, px, pz); if (u) dy = u > pay ? Math.min(dy, u - 0.13) : dy - 0.03; } // kavşakta üstteki yolun altında kalsın: toprak asfaltın, aynı kaplamada dar yol genişin (aynı yükseklikte üst üste binen iki asfaltın çizgileri titreşiyordu)
          if (dy > 0 && yol.uc) dy += payi(yol, px, pz) - pay - (ucYaninda(yol, x, z, 6) ? 0.03 : 0); // uçta kasaba asfaltının 3 cm altında: üst üste gelince titremesin
          return T.k(px, gorunenY(px, pz) + dy, pz, gurul(col === YR.banket && (yol.yuzey === 'toprak' ? koyGercekMi() : gercekAlan(px, pz)) ? BANKET_TOPRAK : col, px, pz), yeni ? [o, sk, sTur[q], w] : null); }));
        satir[k].t = [tx, tz];
      }
      for (let k = 0; k < n - 1; k++) for (let q = 0; q < kesit.length - 1; q++) { const A = satir[k][q], B = satir[k][q + 1], C = satir[k + 1][q], D = satir[k + 1][q + 1]; dortgenKur(T, A, B, C, D, Math.max(0, (kesit[q][2] + kesit[q + 1][2]) / 2)); }
      // yolun ucu (çıkmaz, asfalttan toprağa geçiş, açılı ek yeri): yarım yuvarlak kaplama ve banket. Teker yüzeyi (yolBul) ucu yuvarlak sayar; şerit düz bitince orada boşluk ya da toprağın üstünde yüzen araba kalıyordu
      for (const [ucu, i, j] of [[0, 0, 1], [1, n - 1, n - 2]]) { const kp = yol.kapak?.[ucu]; if (!kp || Math.hypot(pts[i][0] - kp.x, pts[i][1] - kp.z) > 0.05) continue;
        const { x, z } = kp, a0 = Math.atan2(z - pts[j][1], x - pts[j][0]) - Math.PI / 2, tr = yol.yuzey === 'asfalt' ? YOL_TUR.asfalt : yTur, sk0 = sYol[i], N = 8, ic = [], dis = [];
        const nk = (r, dy, col, tur, k) => { const px = x + (r ? Math.cos(a0 + (k * Math.PI) / N) * r : 0), pz = z + (r ? Math.sin(a0 + (k * Math.PI) / N) * r : 0), u = dy > 0 ? ustYol(yol, px, pz) : 0; return T.k(px, gorunenY(px, pz) + (u > pay ? Math.min(dy, u - 0.13) : u ? dy - 0.03 : dy), pz, gurul(col, px, pz), yeni ? [w * 0.5, sk0, tur, w] : null); };
        const m = nk(0, pay - kp.in, anaRenk, tr, 0); for (let k = 0; k <= N; k++) { ic.push(nk(w, pay - kp.in, anaRenk, tr, k)); dis.push(nk(w + BANKET, -0.06, YR.banket, YOL_TUR.banket, k)); }
        for (let k = 0; k < N; k++) { T.u(m, ic[k + 1], ic[k]); T.u(ic[k], ic[k + 1], dis[k]); T.u(ic[k + 1], dis[k + 1], dis[k]); }
      }
      // kasaba yoluyla açı yapan uçta dış köşe açık kalmasın: ortak uca yarım genişlikte yuvarlak kaplama (sahne.js'teki gibi)
      if (yol.uc) for (const [x, z] of [P0[0], P0.at(-1)]) if (ucYaninda(yol, x, z, 0.5)) {
        const nokta = (px, pz) => T.k(px, gorunenY(px, pz) + payi(yol, px, pz) - 0.03, pz, gurul(anaRenk, px, pz), yeni ? [w * 0.5, s0, yol.yuzey === 'asfalt' ? YOL_TUR.asfalt : yTur, w] : null), m = nokta(x, z), cevre = [];
        for (let q = 0; q < 16; q++) cevre.push(nokta(x + Math.cos((q * Math.PI) / 8) * w, z + Math.sin((q * Math.PI) / 8) * w));
        for (let q = 0; q < 16; q++) T.u(m, cevre[(q + 1) % 16], cevre[q]);
      }
      // asfaltta çizgiler (gölgelendirici yoksa geometri): anayolda sürekli kenar çizgisi + kesikli orta, ara yolda kesikli orta
      if (!yeni && yol.yuzey === 'asfalt' && (yol.tur === 'ana' || yol.tur === 'ara')) {
        const serit = (o, kesik) => {
          let s = 0;
          for (let k = 0; k < n - 1; k++) {
            const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az); s += L;
            if (kesik && Math.floor(s / 4) % 3 !== 0) continue;
            const [tx, tz] = satir[k].t, nx = -tz, nz = tx, ww = 0.08;
            const P = (x, z, oo) => [x + nx * oo, gorunenY(x + nx * oo, z + nz * oo) + pay + 0.05, z + nz * oo];
            T.dortgen(P(ax, az, o - ww), P(ax, az, o + ww), P(bx, bz, o + ww), P(bx, bz, o - ww), YR.cizgi);
          }
        };
        serit(0, true);
        if (yol.tur === 'ana') { serit(w - 0.35, false); serit(-w + 0.35, false); }
      }
    }
    // çamur: düzensiz kenarlı leke (ıslak, koyu), çoğunda ortada su birikintisi; yol üstündeyse teker izleri
    for (const m of h.camur) {
      const [mx, mz] = m, r = yolBul(mx, mz, 4), ust = (x, z) => { const q = yolBul(x, z); return gorunenY(x, z) + (q ? q.pay : 0) + 0.045; };
      // dört halka (merkez, %35, %70, kenar): sık köşe, yol tümseği ve arazi yüzeyi altında kalmasın diye 5-9 cm yukarıda
      const N = 28, HALKA = [[0.35, 0.085, YR.camurKoyu], [0.7, 0.075, YR.camur], [1, 0.045, YR.camurAcik]];
      const merkez = T.k(mx, ust(mx, mz) + 0.09, mz, YR.camurKoyu), halkalar = [];
      for (const [o, dy, col] of HALKA) {
        const h = [];
        for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, R = camurR(m, a) * o, x = mx + Math.cos(a) * R, z = mz + Math.sin(a) * R; h.push(T.k(x, ust(x, z) + dy, z, col)); }
        halkalar.push(h);
      }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N; T.u(merkez, halkalar[0][j], halkalar[0][i]);
        for (let q = 0; q < HALKA.length - 1; q++) { const A = halkalar[q], B = halkalar[q + 1]; T.u(A[i], A[j], B[i]); T.u(B[i], A[j], B[j]); }
      }
      if (karistir(mx, mz, 3) < 0.6 && !koyGercekMi()) { // su birikintisi: düz yüzey, merkez yüksekliğinde (eğimde alçak yana toplanır)
        const sy = ust(mx, mz) + 0.11, sr = m[2] * 0.42, b0 = T.k(mx, sy, mz, YR.su), kenar = [];
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, R = sr * (1 + 0.2 * Math.sin(a * 2 + mx)); kenar.push(T.k(mx + Math.cos(a) * R, sy, mz + Math.sin(a) * R, YR.su)); }
        for (let i = 0; i < 14; i++) T.u(b0, kenar[(i + 1) % 14], kenar[i]);
      }
      if (r && r.d < 0 && !koyGercekMi()) { // teker izleri (yol boyunca); gerçekçi çamurda iz dokunun içinde (camur-ortu.js)
        const ex = r.s.bx - r.s.ax, ez = r.s.bz - r.s.az, L = Math.hypot(ex, ez) || 1, tx = ex / L, tz = ez / L, nx = -tz, nz = tx, uz2 = m[2] * 0.9;
        for (const o of [-0.8, 0.8]) for (let s = -uz2; s < uz2; s += 1.5) {
          const P = (ss, oo) => { const x = mx + tx * ss + nx * oo, z = mz + tz * ss + nz * oo; return [x, ust(x, z) + 0.1, z]; };
          T.dortgen(P(s, o - 0.2), P(s, o + 0.2), P(s + 1.5, o + 0.2), P(s + 1.5, o - 0.2), YR.camurKoyu);
        }
      }
    }
    // dereler: su şeridi ve iki yanda yeşil kıyı (bozkırda dere boyu çimenlidir)
    for (const { r, pts: P0 } of h.dere ?? []) {
      if (P0.length < 2) continue;
      const w = r.gen / 2, pts = kirikEkle(P0, w, 0.07), n = pts.length, kiyi = r.tur === 'river' ? 3.5 : r.ince ? 1.3 : 2.2;
      const su = r.ince ? YR.suInce : YR.su2, kiyiC = r.ince ? YR.kiyiInce : YR.kiyi, kesit = [[-w - kiyi, kiyiC, -0.04], [-w, YR.kiyiIslak, 0.05], [-w + 0.01, su, 0.07], ...(w > 2 ? [[0, su, 0.07]] : []), [w - 0.01, su, 0.07], [w, YR.kiyiIslak, 0.05], [w + kiyi, kiyiC, -0.04]];
      if (r.ince) { kesit[0] = [-w - kiyi * 0.42, kiyiC, 0.04]; kesit[kesit.length - 1] = [w + kiyi * 0.42, kiyiC, 0.04]; kesit.unshift([-w - kiyi * 1.4, YR.kiyiKuru, -0.05]); kesit.push([w + kiyi * 1.4, YR.kiyiKuru, -0.05]); } // yeşil toprağa sönerek biter (kesik kenar testere dişi gibi duruyordu)
      const satir = [];
      for (let k = 0; k < n; k++) {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        const [x, z] = pts[k], en = r.ince ? 0.72 + 0.3 * Math.sin(x * 0.23 + z * 0.17) + 0.22 * Math.sin(x * 0.09 - z * 0.31) : 1; // köy deresi: eni değişen ince su
        satir.push(kesit.map(([o0, col, dy]) => { const o = o0 * en, px = x - tz * o, pz = z + tx * o; return T.k(px, gorunenY(px, pz) + dy, pz, gurul(col, px, pz)); }));
      }
      // arazinin kırığı suyu yine de deliyorsa (yol şevinin dibi, dar vadi) şerit orada o kadar yükselir
      const ic = r.ince ? 2 : 1, Q = kesit.length - 1 - ic, kalk = new Float32Array(n), sutun = w > 2 ? [ic, (Q + ic) >> 1, Q] : [ic, Q];
      for (let k = 0; k < n - 1; k++) { let e = 0;
        for (let q = 0; q < sutun.length - 1; q++) { const A = satir[k][sutun[q]] * 3, B = satir[k][sutun[q + 1]] * 3, C = satir[k + 1][sutun[q]] * 3, D = satir[k + 1][sutun[q + 1]] * 3, P = T.p;
          for (const u of [0.2, 0.5, 0.8]) for (const v of [0.2, 0.5, 0.8]) { const al = (j) => (P[A + j] * (1 - u) + P[B + j] * u) * (1 - v) + (P[C + j] * (1 - u) + P[D + j] * u) * v; e = Math.max(e, gorunenY(al(0), al(2)) + 0.02 - al(1)); } }
        if (e > 0) { e = Math.min(e, 0.6); kalk[k] = Math.max(kalk[k], e); kalk[k + 1] = Math.max(kalk[k + 1], e); } }
      for (let k = 0; k < n; k++) if (kalk[k]) for (let q = ic; q <= Q; q++) T.p[satir[k][q] * 3 + 1] += kalk[k];
      for (let k = 0; k < n - 1; k++) for (let q = 0; q < kesit.length - 1; q++) { const A = satir[k][q], B = satir[k][q + 1], C = satir[k + 1][q], D = satir[k + 1][q + 1]; dortgenKur(T, A, B, C, D); }
    }
    for (const m of h.menfez ?? []) menfezCiz(T, m);
    // göletler: düz su yüzeyi (kıyı yüksekliklerinin ortancası)
    for (const q of h.su ?? []) {
      const ys = q.p.map(([x, z]) => gorunenY(x, z)).sort((a, b) => a - b), y = ys[Math.floor(ys.length / 2)] + 0.08;
      const v = q.p.map(([x, z]) => new THREE.Vector2(x, z)); let tri; try { tri = THREE.ShapeUtils.triangulateShape(v, []); } catch { continue; }
      const b0 = T.n; for (const [x, z] of q.p) T.k(x, y, z, YR.su2);
      for (const [a, b2, c2] of tri) { const A = q.p[a], B = q.p[b2], C = q.p[c2]; if ((B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0) T.u(b0 + a, b0 + b2, b0 + c2); else T.u(b0 + a, b0 + c2, b0 + b2); }
    }
    // elektrik direkleri (OSM): yüksek gerilimde çelik pilon, alçakta beton direk
    const tel = [];
    for (const dk of h.direk ?? []) direkKur(T, dk.x, gorunenY(dk.x, dk.z), dk.z, dk.tx, dk.tz, dk.tur === 'line' ? 'pilon' : 'beton');
    for (const tl of h.tel ?? []) telKur(tel, tl.a, tl.b, tl.tur === 'line' ? 'pilon' : 'beton', gorunenY);
    if (!T.n) return null;
    const mesh = new THREE.Mesh(T.geometri(false), yolM); mesh.receiveShadow = true; mesh.name = 'koy_yol';
    if (tel.length) mesh.add(telCizgi(tel));
    return mesh;
  }

  await nefes();
  // --- köyler, tabelalar, yapılar ---
  const tabelaM = { panel: new THREE.PlaneGeometry(2.4, 0.82), kutu: new THREE.BoxGeometry(1, 1, 1), direk: new THREE.CylinderGeometry(0.045, 0.045, 2.7, 6), gri: new THREE.MeshStandardMaterial({ color: '#9aa0a4', roughness: 0.5, metalness: 0.3 }) };
  const binaM = d.gruplar.bina?.[0]?.material ?? new THREE.MeshLambertMaterial({ vertexColors: true });
  let yapiKur = null, yapiMod = null, hayatMod = null, zeminMod = null;
  if (veri.koyler.some((k) => koyGercekMi(k.ayrinti?.uslup))) try { zeminMod = await import('./koy-zemin.js'); zeminMod.koyZeminIsit(renderer, sahne, kamera, mobil).catch((h) => console.warn('köy zemini ısıtılamadı', h)); } catch (h) { console.warn('köy zemini yüklenemedi', h); }
  if (!new URLSearchParams(location.search).has('hayatsiz')) try { hayatMod = await import('./koy-hayati.js'); } catch (h) { console.warn('köy hayatı yüklenemedi', h); hayatMod = null; } // Gemini: koyunlar, çoban, köpek, inek, tavuk, eşek, köylüler
  try { const r = await fetch(new URL('./koy-yapilari.js', import.meta.url), { method: 'HEAD' }); if (r.ok) { const mod = await import('./koy-yapilari.js'); yapiMod = mod; yapiKur = mod.koyYapilariAdim ?? null; try { await mod.koyYapilariIsit?.(renderer, sahne, kamera); } catch (h) { console.warn('köy yapıları ısıtılamadı', h); } } } catch { yapiKur = null; }
  const koyler = veri.koyler.map((k) => ({ ...k, nesne: null }));
  // köyün yarıçapı: evlerin %90'ı; zemin alanı (koy-gercek.js) seyrek mezrada daha dar
  const koyYaricap = (k) => { const uz = k.binalar.map((b) => Math.hypot(b.p[0][0] - k.x, b.p[0][1] - k.z)).sort((a, b) => a - b); return uz.length >= 3 ? Math.max(220, uz[Math.floor(uz.length * 0.9)] + 40) : 220; };
  const zeminYaricap = (k, Rk = koyYaricap(k)) => Math.min(Rk + 60, 260 + 30 * Math.sqrt(k.binalar.length));
  gercekAlanlariKur(koyler.filter((k) => k.binalar.length >= 3 && koyGercekMi(k.ayrinti?.uslup)).map((k) => ({ x: k.x, z: k.z, r: zeminYaricap(k) })));
  const tabelaKoy = new Map(); for (const t of veri.tabelalar) { if (ozelde(t.x, t.z)) continue; if (!tabelaKoy.has(t.koy)) tabelaKoy.set(t.koy, []); tabelaKoy.get(t.koy).push(t); }
  // yüklü köylerin bina dizinleri: araç ve yaya çarpışması, kamera duvar denetimi ve bitki (kasabanın dizinine eklenir)
  const aktifDizin = new Set(), D = d.dizin;
  if (D) {
    const eI = D.icinde.bind(D), eK = D.enYakinKenar?.bind(D), eS = D.kesisim?.bind(D);
    D.icinde = (x, z) => { if (eI(x, z)) return true; for (const q of aktifDizin) if (q.icinde(x, z)) return true; return false; };
    if (eK) D.enYakinKenar = (x, z, r) => { let en = eK(x, z, r); for (const q of aktifDizin) { const v = q.enYakinKenar(x, z, r); if (v && (!en || v.mesafe < en.mesafe)) en = v; } return en; };
    if (eS) D.kesisim = (ax, az, bx, bz) => { let en = eS(ax, az, bx, bz); for (const q of aktifDizin) { const v = q.kesisim(ax, az, bx, bz); if (v !== null && (en === null || v < en)) en = v; } return en; };
  }
  zemin.bitkiYok = (x, z) => {
    if (kasabada(x, z)) return !!ucta(x, z, 0.7);
    if (gercekAlan(x, z)) return true; // gerçekçi köyde ot ve taşı koy-zemin.js çizer
    if (yolBul(x, z, 0.7) || camur(x, z) > 0.45 || suIslak(x, z) > 0.6) return true;
    if (karistir(x, z, 51) < tozYogun(x, z) * 0.9) return true; // köy içi çıplak toprak
    for (const q of aktifDizin) if (q.icinde(x, z)) return true;
    return false;
  };
  const bitkiDegisti = (x, z, r) => { zemin.bitkiDegisti = { no: (zemin.bitkiDegisti?.no ?? 0) + 1, x, z, r }; }; bitkiDegisti(0, 0, Infinity); // bitki.js bunu görünce otları yeniden dizer
  // Köyün toprak lekeleri (koy-zemin.js) seyrek köşeli ağ: asfaltın üstündeki görünen yüzeye oturtulunca üçgenleri yolu keskin kenarlı
  // yamalarla örtüyordu. Asfaltta ona arazinin kendisi verilir, leke kaplamanın altında kalır (toprak yolda örtü, av-yol.js, zaten lekenin üstüne çizilir)
  const lekeZemini = Object.create(zemin, { gorunurY: { value: (x, z) => { if (yolBul(x, z)?.yol.yuzey === 'asfalt') return gorunenY(x, z); zemin.ortusuz = true; const v = zemin.gorunurY(x, z); zemin.ortusuz = false; return v; } } });
  // üreteç: köy sürüş sırasında karelere bölünerek kurulur (kurmayiSurdur); ışınlanmada ve düzenlemede hepsi birden (koyKur)
  function* koyKurAdim(k) {
    const g = new THREE.Group(); g.name = 'koy_' + (k.ad ?? k.id);
    k.dizin = binaDizini(k.binalar.map((b) => ({ p: b.p.flat() })));
    aktifDizin.add(k.dizin);
    const yakinYollar = yollar.filter((y) => y.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 900)).map((y) => y.n);
    const Rk = koyYaricap(k);
    // ayrıntılı köyde uydudan bulunan avlu duvarları: 8 m yakınında böyle bir duvar olan evde kendiliğinden avlu kurulmaz
    const avluDuvari = (p) => {
      const D = k.ayrinti?.duvarlar; if (!D?.length) return false;
      let cx = 0, cz = 0; for (const [x, z] of p) { cx += x; cz += z; } cx /= p.length; cz /= p.length;
      for (const d of D) for (let i = 1; i < d.length; i++) {
        const [ax, az] = d[i - 1], [bx, bz] = d[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((cx - ax) * ex + (cz - az) * ez) / L2));
        if (Math.hypot(ax + ex * t - cx, az + ez * t - cz) < 8) return true;
      }
      return false;
    };
    const girdi = {
      ad: k.ad, x: k.x, z: k.z, yollar: yakinYollar, cami: k.cami, okul: k.okul,
      binalar: k.binalar.map((b, i) => {
        const o = { id: k.id + ':' + i, taban: b.p, tur: b.tur };
        for (const a of BINA_ALANLARI) if (b[a] != null) o[a] = b[a];
        if (o.avlu == null && avluDuvari(b.p)) o.avlu = false;
        return Object.assign(o, duzenAl(k.id + ':' + i) ?? {});
      }),
      cesme: koyCesmeleri(k), mezarlik: k.mezarlik ?? [], duvar: k.duvar ?? [], saha: k.saha ?? [], uslup: k.ayrinti?.uslup ?? null,
    };
    let yapi = null;
    if (yapiKur) { try { yapi = yield* yapiKur(girdi, zemin, THREE, { mobil, yolMu: (x, z) => !!yolBul(x, z, 0.8), binaMi: (x, z) => k.dizin.icinde(x, z) }); } catch (h) { console.warn('koy-yapilari.js hata verdi, sade evler kullanılıyor', h); yapi = null; } }
    yapi ??= sadeKoyYapilari(girdi, zemin, { mobil, malzeme: binaM, yolMu: (x, z) => !!yolBul(x, z, 0.8), binaMi: (x, z) => k.dizin.icinde(x, z) });
    g.add(yapi.grup);
    let yerEk = null;
    if (koyGercekMi(girdi.uslup) && zeminMod && k.binalar.length >= 3) {
      try { yerEk = yield* zeminMod.koyZeminAdim({ x: k.x, z: k.z, R: zeminYaricap(k, Rk) - 20, zemin: lekeZemini, mobil, binalar: k.binalar,
        kaya: KAYA[k.id] ?? null,
        yolMu: (x, z, p = 0.8) => !!yolBul(x, z, p), binaMi: (x, z) => k.dizin.icinde(x, z) || (!KAYA[k.id] && ilceBos(x, z)), engelMi: (x, z) => !!k.engelDizin?.icinde(x, z) || !!apiRef?.ekiliMi?.(x, z) }); g.add(yerEk.grup); } catch (h) { console.warn('köy zemini kurulamadı', h); }
    }
    yield 'ağaç';
    let agac = null; try { agac = koyAgaclari(k); if (agac) g.add(agac); } catch (h) { console.warn('köy ağaçları kurulamadı', h); }
    yield 'elektrik';
    const elk = yield* koyElektrigi(k, Rk); if (elk) g.add(elk);
    // çarpışma: avlu duvarları, tezek ve ot yığınları, makineler (koy-yapilari engeller), direkler ve kavaklar (araç ve yaya)
    const engel = [...(yapi.engeller ?? []), ...(yerEk?.engeller ?? [])];
    const kare = (x, z, r) => engel.push([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]);
    for (const p of elk?.userData.direkler ?? []) kare(p[0], p[1], 0.3);
    for (const p of agac?.userData.yerler ?? []) kare(p[0], p[1], 0.45);
    if (engel.length) { k.engelDizin = binaDizini(engel.map((p) => ({ p }))); aktifDizin.add(k.engelDizin); }
    k.engeller = engel;
    girdi.engeller = engel; // köy eşyası direğe ve ağaca da girmesin (koy-hayati.js okur)
    yield 'hayat';
    let hayat = null;
    if (hayatMod?.koyHayatiKur) { try { hayat = hayatMod.koyHayatiKur(girdi, zemin, THREE, { mobil, yolMu: (x, z) => !!yolBul(x, z, 0.8), binaMi: (x, z) => k.dizin.icinde(x, z) }); if (hayat?.grup) g.add(hayat.grup); } catch (h) { console.warn('köy hayatı kurulamadı', k.ad, h); hayat = null; } }
    yield 'tabela';
    for (const t of tabelaKoy.get(k.id) ?? []) g.add(tabelaKur(t, zemin, tabelaM));
    grup.add(g);
    k.nesne = { grup: g, yapi, hayat, yerEk }; bitkiDegisti(k.x, k.z, koyYaricap(k));
    try { isTahtasiKur(k); } catch (h) { console.warn('iş tahtası kurulamadı', k.ad, h); }
  }
  // kavaklar: köy çevresinde uydu örtüsünün ağaçlık (10) dediği 20 m hücrelere 2-4 kavak (yol, bina ve çamura girmez)
  function koyAgaclari(k) {
    // bitkiYok burada kullanılmaz: gerçekçi köyün bütün alanını kapatır (otu koy-zemin.js çizer), ağaçlar da kaybolurdu
    const agacYok = (x, z) => kasabada(x, z) || !!yolBul(x, z, 1.4) || camur(x, z) > 0.45 || suIslak(x, z) > 0.6 || [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].some(([a, b]) => k.dizin.icinde(x + a, z + b));
    const yerler = [], R = 750, SINIR = mobil ? 160 : 450;
    for (let ti = Math.floor((k.x - R - K.x0) / KB); ti <= Math.floor((k.x + R - K.x0) / KB); ti++) for (let tj = Math.floor((k.z - R - K.z0) / KB); tj <= Math.floor((k.z + R - K.z0) / KB); tj++) {
      const t = karolar.get(ANAH(ti, tj)); if (!t?.ortu) continue;
      for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) {
        if (t.ortu[j * KN + i] !== 10) continue;
        const cx = t.x0 + i * KA, cz = t.z0 + j * KA; if (Math.hypot(cx - k.x, cz - k.z) > R) continue;
        const n = 2 + Math.floor(karistir(cx, cz, 41) * 3);
        for (let q = 0; q < n; q++) { const x = cx + (karistir(cx + q, cz, 42) - 0.5) * 18, z = cz + (karistir(cz, cx + q, 43) - 0.5) * 18; if (!agacYok(x, z)) yerler.push([x, z]); }
      }
    }
    if (!yerler.length) return null;
    yerler.sort((a, b) => Math.hypot(a[0] - k.x, a[1] - k.z) - Math.hypot(b[0] - k.x, b[1] - k.z)); yerler.length = Math.min(yerler.length, SINIR);
    const m = koyAgacKur(yerler.map(([x, z]) => { // çoğu kavak; arada söğüt ve meyve ağacı
      const r = karistir(x, z, 9), t = karistir(z, x, 62), tur = t < 0.12 ? 1 : t < 0.3 ? 3 : 0;
      return { x, y: zemin.y(x, z), z, tur, yon: r * 6.283, boy: [10 + karistir(x, z, 61) * 6.5, 6.5 + r * 2.5, 0, 3.8 + r * 1.8][tur] };
    }), { mobil, zemin });
    if (!m) return null;
    m.userData.yerler = yerler; // çarpışma (koyKur)
    return m;
  }
  // köy çeşmesi: OSM'deki çeşme ve pınarlar; köy merkezinin 400 m'sinde yoksa caminin (yoksa merkezin) yakınında yol kenarına bir çeşme
  function koyCesmeleri(k) {
    const liste = (k.cesme ?? []).map((q) => [q[0], q[1]]);
    if (liste.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 400) || !k.binalar.length) return liste;
    const [ox, oz] = k.cami?.[0] ?? [k.x, k.z];
    for (let r = 8; r < 170; r += 6) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + r * 0.37, x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r, q = yolBul(x, z, 4);
      if (!q || q.d < 1.6 || k.dizin.icinde(x, z) || k.dizin.icinde(x + 2, z) || k.dizin.icinde(x - 2, z) || k.dizin.icinde(x, z + 2) || k.dizin.icinde(x, z - 2)) continue;
      liste.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); return liste;
    }
    return liste;
  }
  // köy içi elektrik: köy yollarının bir yanında ~38 m'de bir ahşap direk, aralarında iki tel; bazı evlere direkten tel iner.
  // Direğin yeri yol boyunca yürünerek seçilir (eskiden yolun her köşesine de dikiliyordu, kıvrımlı yolda 8 m'de bir): ev cephesinin
  // önüne geleni evlerin arasına kayar, başka yolun direği yakınsa ona bağlanır. Yol başına bir kez hesaplanır; direği en yakın köy çizer.
  const DIREK = { ara: 38, geri: 16, ileri: 22, on: 5.5, yakin: 16 }, ONAYLI_SIRA = 'k1496516734'; // Dostali: onaylı görünüş, direk sırası eskisi gibi; yalnız ev önündeki kayar
  const evKova = new Map(), EH = 24, direkKova = new Map(); let evSira = 0;
  const evEkle = (k) => { for (const b of k.binalar) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const P = DIREK.on; for (let a = Math.floor((x0 - P) / EH); a <= Math.floor((x1 + P) / EH); a++) for (let c = Math.floor((z0 - P) / EH); c <= Math.floor((z1 + P) / EH); c++) { const n = kovaAnah(a, c); if (!evKova.has(n)) evKova.set(n, []); evKova.get(n).push(b.p); } } };
  const evler = (x, z) => evKova.get(kovaAnah(Math.floor(x / EH), Math.floor(z / EH))) ?? [];
  const evOnu = (x, z) => { // 0: boş yer · büyüdükçe cephenin ortasına ve duvara yakın · Infinity: binanın içi ya da dibi
    let v = 0;
    for (const p of evler(x, z)) { if (icindeCokgen(x, z, p)) return Infinity;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ex = p[i][0] - p[j][0], ez = p[i][1] - p[j][1], L = Math.hypot(ex, ez); if (L < 0.5) continue; const u = ((x - p[j][0]) * ex + (z - p[j][1]) * ez) / L, w = Math.abs((x - p[j][0]) * ez - (z - p[j][1]) * ex) / L; if (u < -0.4 || u > L + 0.4 || w > DIREK.on) continue; if (w < 0.7) return Infinity; if (L > 2 && u > 0.4 && u < L - 0.4) v = Math.max(v, 8 + 3 * Math.min(u, L - u) * (1.2 - w / DIREK.on)); } }
    return v;
  };
  const evUstu = (a, x, z) => { const L = Math.hypot(x - a.x, z - a.z), n = Math.ceil(L / 3); let v = 0; for (let i = 1; i < n; i++) { const px = a.x + ((x - a.x) * i) / n, pz = a.z + ((z - a.z) * i) / n; if (evler(px, pz).some((p) => icindeCokgen(px, pz, p))) v++; } return v; }; // telin üstünden geçtiği ev (3 m'lik adım)
  const yakinDirek = (x, z, r) => { let en = null; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const q of direkKova.get(kovaAnah(Math.floor(x / EH) + a, Math.floor(z / EH) + c)) ?? []) { const m = Math.hypot(q.x - x, q.z - z); if (m < r) { r = m; en = q; } } return en; };
  const direkSahibi = (x, z) => { let en = null, enD = Infinity; for (const k of koyler) { const m = Math.hypot(k.x - x, k.z - z); if (m < enD && k.binalar.length && m <= (k.yaricap ??= koyYaricap(k))) { enD = m; en = k; } } return en; };
  function* yolDirekleri(y) { // üreteç (telefonda karelere bölünür) → { direk: [{ x, z, tx, tz, yan, koy }], tel: [[a, b]] }
    const S = [0], n = y.n, sonuc = { direk: [], tel: [] }; for (let i = 1; i < n.length; i++) S.push(S[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]));
    const boy = S.at(-1); let q = 1; if (boy < 1) return sonuc;
    const nokta = (s) => { s = Math.max(0, Math.min(boy, s)); while (q > 1 && S[q - 1] > s) q--; while (q < n.length - 1 && S[q] < s) q++; const t = (s - S[q - 1]) / (S[q] - S[q - 1] || 1); return [n[q - 1][0] + (n[q][0] - n[q - 1][0]) * t, n[q - 1][1] + (n[q][1] - n[q - 1][1]) * t]; };
    const yer = (s, yan) => { const [x, z] = nokta(s), a = nokta(s - 3), b = nokta(s + 3), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, o = (y.gen / 2 + 2.0) * yan; return { x: x - tz * o, z: z + tx * o, tx, tz, yan, s }; };
    const olur = (d) => !yolBul(d.x, d.z, 0.9) && !(kasabada(d.x, d.z) && zemin.yolUstunde?.(d.x, d.z)); // 0.9: kavşakta öbür yolun kenarına yapışan direk de dikilmez (araba çarpıyordu); kendi yolu 2 m ötede
    const dik = (d, once) => { sonuc.direk.push(d); const a = kovaAnah(Math.floor(d.x / EH), Math.floor(d.z / EH)); if (!direkKova.has(a)) direkKova.set(a, []); direkKova.get(a).push(d); if (once) sonuc.tel.push([once, d]); };
    const D0 = koyler.find((k) => k.id === ONAYLI_SIRA);
    if (D0 && n.some(([x, z]) => Math.hypot(x - D0.x, z - D0.z) < (D0.yaricap ??= koyYaricap(D0)))) { // onaylı köyün yolu
      let s = 0, once = null; const P = ornekle(n, DIREK.ara);
      for (let i = 0; i < P.length; i++) { if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); let en = null, enV = Infinity;
        for (const e of [0, 2, -2, 4, -4, 6, -6]) { const d = yer(s + e, 1);
          if (!e) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = y.gen / 2 + 2; d.tx = (b[0] - a[0]) / L; d.tz = (b[1] - a[1]) / L; d.x = P[i][0] - d.tz * o; d.z = P[i][1] + d.tx * o; }
          const v = olur(d) ? evOnu(d.x, d.z) + Math.abs(e) * 0.1 : Infinity; if (v < enV) { enV = v; en = d; } if (!enV || (!e && !olur(d))) break; }
        en &&= Object.assign(en, { koy: direkSahibi(en.x, en.z) }); if (!en?.koy) { once = null; continue; } if (enV >= 8 && once) continue; dik(en, once); once = en; if (i % 8 === 7) yield; }
      return sonuc;
    }
    // hangi yan: evlerin önüne daha az gelen (belirgin fark yoksa sağ)
    const say = [0, 0]; for (let s = 4; s < boy; s += 6) for (const w of [1, -1]) { const d = yer(s, w); if (evOnu(d.x, d.z)) say[w > 0 ? 0 : 1]++; }
    const yan = say[1] < say[0] * 0.75 - 1 ? -1 : 1; let once = null, hedef = 6, yedek = null;
    const enYakinKoy = (x, z) => { let en = Infinity; for (const k of koyler) if (k.binalar.length) en = Math.min(en, Math.hypot(k.x - x, k.z - z) - (k.yaricap ??= koyYaricap(k))); return en; };
    while (hedef - DIREK.geri < boy) {
      const uzak = enYakinKoy(...nokta(hedef)) - 50; if (uzak > 0) { once = yedek = null; hedef += Math.max(DIREK.ileri, uzak); continue; } // köyün dışı
      yield;
      let en = null, enV = Infinity;
      for (let s = Math.max(once ? once.s + 20 : 2, hedef - DIREK.geri); s <= Math.min(boy - 1, hedef + DIREK.ileri); s += 2) {
        const d = yer(s, yan); d.koy = direkSahibi(d.x, d.z); if (!d.koy) continue;
        const komsu = yakinDirek(d.x, d.z, DIREK.yakin); let v = Math.abs(s - hedef) * 0.12; // başka yolun direği: yenisi dikilmez, tel ona bağlanır
        if (komsu) { if (komsu === once?.d) continue; d.ortak = komsu; } else { if (!olur(d)) continue; v += d.ev = evOnu(d.x, d.z); }
        if (once) v += evUstu(once.d, (d.ortak ?? d).x, (d.ortak ?? d).z) * 4;
        if (v < enV) { enV = v; en = d; }
      }
      if (en?.ev && once && !yedek) { yedek = en; hedef += DIREK.ileri; continue; } // evler bitişik: 20 m daha ileri bakılır, orada da boş yer yoksa bulunan en iyisi
      if (yedek) { if (!en || en.ev) en = yedek; yedek = null; }
      if (!en) { if (once && hedef + DIREK.ileri - once.s > 70) once = null; hedef += DIREK.ileri; continue; }
      const d = en.ortak ?? en, bag = once && once.d !== d && Math.hypot(once.d.x - d.x, once.d.z - d.z) < 84 ? once.d : null;
      if (en.ortak) { if (bag) sonuc.tel.push([bag, d]); } else dik(en, bag);
      once = { d, s: en.s }; hedef = en.s + DIREK.ara;
    }
    return sonuc;
  }
  function* koyElektrigi(k, Rk) {
    const T = new Topla(), tel = [], direkler = [], lambalar = []; // lambalar: direğin yola uzanan kolunda (isik-havuzu.js gece yakar)
    while (evSira < koyler.length) { evEkle(koyler[evSira++]); if (evSira % 4 === 0) yield 'elektrik'; }
    const tepe = (d) => (d.tepe ??= (() => { const y = zemin.y(d.x, d.z), egik = (karistir(d.x, d.z, 61) - 0.5) * 0.05; return { p: [d.x + d.tx * egik * 7.8, d.z + d.tz * egik * 7.8], y, egik }; })());
    for (const y of yollar) {
      if (!y.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < Rk)) continue;
      yield 'elektrik';
      while (!y.elektrik) { const q = (y.elektrikAdim ??= yolDirekleri(y)).next(); if (q.done) { y.elektrik = q.value; y.elektrikAdim = null; } else yield 'elektrik'; } // yarım kalan sıra sonraki köyün kurulumunda sürer
      for (const d of y.elektrik.direk) {
        if (d.koy !== k) continue; const { p, y: yy, egik } = tepe(d);
        direkKur(T, d.x, yy, d.z, d.tx, d.tz, 'ahsap', egik); direkler.push({ x: p[0], z: p[1], y: yy });
        if (k.id === ONAYLI_SIRA ? direkler.length % 3 === 1 : direkler.length % 3) { // lamba kolu yola doğru; üç direkten ikisinde (direk seyrekleşti, köyün gece ışığı aynı kaldı)
          const lx = p[0] + d.tz * 1.2 * d.yan, lz = p[1] - d.tx * 1.2 * d.yan;
          yonluKutu(T, (p[0] + lx) / 2, yy + 7.05, (p[1] + lz) / 2, d.tz, -d.tx, 0.62, 0.03, 0.05, R_AHSAP);
          yonluKutu(T, lx, yy + 6.88, lz, d.tx, d.tz, 0.12, 0.22, 0.12, R_IZOL);
          lambalar.push([lx, yy + 6.86, lz]);
        }
      }
      for (const [a, b] of y.elektrik.tel) if (b.koy === k) { const A = tepe(a), B = tepe(b); telKur(tel, A.p, B.p, 'ahsap', null, A.y, B.y); }
    }
    // evlere inen teller (direğin 30 m çevresindeki evlerin bir kısmı)
    for (const [i, dk] of direkler.entries()) { if (i % 24 === 0) yield 'teller'; for (const b of k.binalar) {
      const [bx, bz] = b.p[0]; if (Math.abs(bx - dk.x) > 24 || Math.abs(bz - dk.z) > 24 || karistir(bx, bz, 62) > 0.16) continue;
      const L = Math.hypot(bx - dk.x, bz - dk.z); if (L < 6 || L > 24) continue;
      const hy = zemin.y(bx, bz) + 2.9, sy = dk.y + 7.7, sark = L * 0.03;
      let px = dk.x, py = sy, pz = dk.z;
      for (let i = 1; i <= 5; i++) { const t = i / 5, x = dk.x + (bx - dk.x) * t, z = dk.z + (bz - dk.z) * t, y = sy + (hy - sy) * t - sark * 4 * t * (1 - t); tel.push(px, py, pz, x, y, z); px = x; py = y; pz = z; }
    } }
    yield 'elektrik ağı';
    if (!T.n) return null;
    const m = new THREE.Mesh(T.geometri(true), binaM); m.name = 'koy_elektrik'; m.castShadow = !mobil; m.receiveShadow = true;
    m.userData.direkler = direkler.map((d) => [d.x, d.z]); // çarpışma (koyKur)
    m.userData.lambalar = lambalar;
    if (tel.length) m.add(telCizgi(tel));
    return m;
  }
  // iş tahtası (is-noktasi.js): caminin yanı; cami yoksa çeşme, o da yoksa köy merkezi. Yolun hemen kenarında (bankette), binaya ve engele girmez; levha yola bakar
  function isTahtasiKur(k) {
    const n = isN?.bul('koy:' + k.id); if (!n) return;
    const [ox, oz] = k.cami?.[0] ?? koyCesmeleri(k)[0] ?? [k.x, k.z];
    const bos = (x, z) => ![[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]].some(([a, b]) => k.dizin?.icinde(x + a, z + b) || k.engelDizin?.icinde(x + a, z + b)) && suIslak(x, z) < 0.3;
    let en = null, yedek = null;
    for (let r = 5; r <= 50 && !en; r += 2.5) for (let i = 0; i < 16 && !en; i++) {
      const a = (i / 16) * Math.PI * 2 + r * 0.41, x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (!bos(x, z)) continue;
      const q = yolBul(x, z, 8);
      if (q && q.d >= 1.6) en = { x, z, q }; else if (!q && !yedek) yedek = { x, z, q: null };
    }
    en ??= yedek ?? { x: ox + 7, z: oz + 7, q: null };
    let yon = Math.atan2(k.x - en.x, k.z - en.z); // yol yoksa köy merkezine bakar
    if (en.q) { const s = en.q.s, px = s.ax + (s.bx - s.ax) * en.q.t, pz = s.az + (s.bz - s.az) * en.q.t; yon = Math.atan2(px - en.x, pz - en.z); }
    isN.yerGuncelle(n.id, Math.round(en.x * 10) / 10, Math.round(en.z * 10) / 10, yon);
    isN.yapiKur(n.id);
  }
  let kurulan = null; // sürmekte olan kurulum: { k, adim }
  const kurSay = []; // [köy, toplam ms, en uzun adım ms, hangi adım] (sayac)
  function koyKur(k) { const a = kurulan?.k === k ? kurulan.adim : koyKurAdim(k); if (kurulan?.k === k) kurulan = null; while (!a.next().done); }
  function kurmayiBirak() { // yarım kurulum: henüz sahnede değil, yalnız dizinleri geri al
    const { k } = kurulan; kurulan = null; if (k.dizin) aktifDizin.delete(k.dizin); k.dizin = null; if (k.engelDizin) aktifDizin.delete(k.engelDizin); k.engelDizin = null; k.engeller = null;
  }
  function kurmayiSurdur(ms) {
    if (!kurulan) return;
    const bas = performance.now(); let t = bas;
    try {
      do { const { done: bitti, value: sonraki } = kurulan.adim.next(), u = performance.now(); if (u - t > (kurulan.enUzun ?? 0)) { kurulan.enUzun = u - t; kurulan.hangi = kurulan.ad ?? 'yapı/zemin'; } kurulan.ad = bitti ? null : sonraki; t = u; if (bitti) { kurSay.push([kurulan.k.ad ?? kurulan.k.id, Math.round((kurulan.top ?? 0) + t - bas), Math.round(kurulan.enUzun), kurulan.hangi]); kurulan = null; return; } } while (t - bas < ms);
      kurulan.top = (kurulan.top ?? 0) + t - bas;
    } catch (h) { console.warn('köy kurulamadı', kurulan.k.ad, h); kurulan.k.bozuk = true; kurmayiBirak(); }
  }
  function koyBirak(k) {
    if (!k.nesne) return;
    isN?.yapiKaldir('koy:' + k.id);
    aktifDizin.delete(k.dizin); k.dizin = null;
    if (k.engelDizin) { aktifDizin.delete(k.engelDizin); k.engelDizin = null; }
    grup.remove(k.nesne.grup);
    try { k.nesne.yapi.dispose?.(); } catch {}
    try { k.nesne.hayat?.dispose?.(); } catch {}
    try { k.nesne.yerEk?.dispose(); } catch {}
    for (const c of k.nesne.grup.children) if (c !== k.nesne.yapi.grup && c !== k.nesne.hayat?.grup && c !== k.nesne.yerEk?.grup) c.traverse((o) => { // hayat: kendi dispose'u (ortak malzeme silinmez)
      if (o.isInstancedMesh && o.userData.agacKart) { o.geometry.dispose(); o.dispose(); return; } // kartlı ağaçlar: malzeme ortak
      if (o.isInstancedMesh && o.userData.paylasimli) { o.dispose(); return; }
      if (o.name === 'koy_elektrik' || o.name === 'tel') { o.geometry.dispose(); return; }
      if (o.isMesh && o.material !== tabelaM.gri) o.material.dispose();
    });
    k.nesne = null;
  }

  // --- akış: kameraya göre yükle / bırak (çağrı başına sınırlı iş; ışınlanmada hepsi birden) ---
  const R_KARO = mobil ? 1700 : 3200, R_YOL = mobil ? 2600 : 5200, R_KOY = mobil ? 1400 : 2700;
  const kutuUzak = (x0, z0, x1, z1, x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  // hücredeki yolun ve derenin değdiği karoların inceliği. Yalnız kendi karosuna bakılınca, sınırı aşan son noktalar komşunun
  // kaba yüksekliğinde kalıyordu: komşu incelince yolun ucu 1-2 m havada duruyordu.
  const BANKET_TOPRAK = new THREE.Color('#a08a6c'); // toprak yolun ve köy içindeki yolların kenarı sarı değil toprak rengi
  const yolSay = [0, 0]; // kurulan yol hücresi, harcanan ms (sayac)
  function karoDurumu(h) {
    if (!h.karo) {
      const S = new Set([h.k]), G = 4;
      for (const p of [...h.parca, ...(h.dere ?? [])]) for (const [x, z] of p.pts) for (const [a, b] of [[0, 0], [G, G], [G, -G], [-G, G], [-G, -G]]) S.add(ANAH(Math.floor((x + a - K.x0) / KB), Math.floor((z + b - K.z0) / KB)));
      h.karo = [...S].map((k) => karolar.get(k)).filter(Boolean);
    }
    let y = ''; for (const t of h.karo) y += t.ince ? 2 : 1; return y;
  }
  // ana yolların bariyeri, viraj levhası, dikmesi (anayol.js). Tutak–Patnos yolunda refüj bariyeri hemen hemen kesintisiz, D100'de bölüm bölüm (yol videoları)
  const anayol = anayolKur({
    yollar, zincirler, kovaAl, SH, gorunenY, levhalar: yolLevha?.levhalar ?? [], malzeme: yolM, grup, mobil, sik: /patnos|tutak|hamur/.test(VERI) ? 0.92 : 0.6, disari: (x, z) => kasabada(x, z) || ozelde(x, z),
    durum: (x0, z0, x1, z1) => { let v = ''; for (const [a, c] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) v += karoAl(a, c)?.ince ? 2 : 1; return v; },
  });
  if (D) { d.surusDizin = (s) => anayol.dizinSar(D, s); if (d.surus) d.surus.dizin = d.surusDizin(d.surus); }
  function guncelle(x, z, sinirsiz = false) {
    let is = sinirsiz ? Infinity : 3, sira = null, siraD = Infinity;
    gercekAlanGuncelle(x, z);
    const bekleyen = [];
    for (const t of karolar.values()) {
      const dd = t.uzak = kutuUzak(t.x0, t.z0, t.x1, t.z1, x, z);
      if (t.ince && dd > R_KARO + 400) karoBirak(t);
      else if (!t.ince && dd < R_KARO) bekleyen.push([dd, () => { if (sinirsiz || !zemin.ince || zemin.ince.hazirla(t, 4)) karoYukle(t); }]); // oyulmuş gözler çağrılara bölünerek hesaplanır, karo sonra çizilir
    }
    for (const h of hucreler.values()) {
      const x0 = K.x0 + h.ti * KB, z0 = K.z0 + h.tj * KB, dd = kutuUzak(x0, z0, x0 + KB, z0 + KB, x, z), durumAl = () => karoDurumu(h);
      if (h.mesh && dd > R_YOL + 600) { grup.remove(h.mesh); h.mesh.traverse((o) => o.geometry?.dispose()); h.mesh = null; h.durum = null; }
      else if (dd < R_YOL && h.durum !== durumAl()) bekleyen.push([Math.max(dd, ...h.karo.map((t) => (t.ince ? 0 : t.uzak < R_KARO ? t.uzak : 0))) + (h.mesh ? 50 : 0) + 1, () => { // incelecek komşu karolar önce yüklenir, yol bir kez kurulur
        if (h.durum === durumAl()) return; const t0 = performance.now(), m = hucreKur(h); yolSay[0]++; yolSay[1] += performance.now() - t0; if (h.mesh) { grup.remove(h.mesh); h.mesh.traverse((o) => o.geometry?.dispose()); } h.mesh = m; h.durum = durumAl(); if (m) grup.add(m); }]);
    }
    for (const k of koyler) {
      const dd = Math.hypot(k.x - x, k.z - z);
      if (k.nesne && dd > R_KOY + 500) koyBirak(k);
      else if (kurulan?.k === k && dd > R_KOY + 500) kurmayiBirak();
      else if (!k.nesne && !k.bozuk && dd < R_KOY && k.binalar.length + (tabelaKoy.get(k.id)?.length ?? 0) > 0) {
        if (sinirsiz && dd < koyYaricap(k) + 500) bekleyen.push([dd + 100, () => koyKur(k)]); // ışınlanılan köy hemen; komşuları karelere bölünerek
        else if (dd < siraD) { siraD = dd; sira = k; }
      }
    }
    if (sira && !kurulan) kurulan = { k: sira, adim: koyKurAdim(sira) };
    bekleyen.sort((a, b) => a[0] - b[0]);
    for (const [, f] of bekleyen) { if (is-- <= 0) break; f(); }
    anayol.guncelle(x, z, sinirsiz);
    // karo değişince yol hücresi yeniden kurulsun diye: önce karolar, sonra yollar sıralı (aynı çağrıda yetişmezse sonrakinde)
  }

  // --- haritadan köye: köy girişindeki tabelanın 30 m dışından, köye bakarak; tabela yoksa merkeze en yakın yol ---
  function koyDuragi(k) {
    const yolaOtur = (x, z, r = 25) => { const q = yolBul(x, z, r); if (!q) return null; const s = q.s, ex = s.bx - s.ax, ez = s.bz - s.az; return { x: s.ax + ex * q.t, z: s.az + ez * q.t, s }; };
    const tabs = tabelaKoy.get(k.id) ?? [];
    for (const t of tabs) {
      const ox = Math.sin(t.yon), oz = Math.cos(t.yon), p = yolaOtur(t.x + ox * 30, t.z + oz * 30);
      if (p) { const ex = p.s.bx - p.s.ax, ez = p.s.bz - p.s.az, ic = (k.x - p.x) * ex + (k.z - p.z) * ez > 0 ? 1 : -1; return { x: p.x, z: p.z, yon: Math.atan2(ex * ic, ez * ic) }; }
    }
    let en = null, enD = 900;
    for (const y of yollar) for (const [x, z] of y.n) { const dd = Math.hypot(x - k.x, z - k.z); if (dd < enD) { enD = dd; en = [x, z]; } }
    if (en) { const p = yolaOtur(en[0], en[1], 5) ?? { x: en[0], z: en[1], s: { ax: en[0], az: en[1], bx: k.x, bz: k.z } }; const ex = p.s.bx - p.s.ax, ez = p.s.bz - p.s.az; return { x: p.x, z: p.z, yon: Math.atan2(ex, ez) }; }
    return { x: k.x + 12, z: k.z + 12, yon: 0 };
  }
  // iş noktaları kayıt defteri: adlı her köy bir tahta; hangi köyde hangi iş geçici kurala göre (köylere iş dağıtımı sonraki işte elle düzeltilecek)
  if (isN) {
    const AV = { x: 10735, z: 11290 }; // haritadaki av sahası girişi (harita.js); en yakın köy av işi alır
    const adli = koyler.filter((k) => k.ad && k.ad.toLocaleLowerCase('tr-TR') !== 'mezra');
    let avKoy = null, avD = 9000;
    for (const k of adli) { const dd = Math.hypot(k.x - AV.x, k.z - AV.z); if (DOGU && dd < avD) { avD = dd; avKoy = k; } }
    for (const k of adli) {
      const [ox, oz] = k.cami?.[0] ?? k.cesme?.[0] ?? [k.x, k.z]; // yerleşim koyKur'da kesinleşir
      const isler = ['yolcu']; if (k.binalar.length >= 20) isler.push('tasima'); if (k === avKoy) isler.push('av');
      let yuk = 0; try { yuk = zemin.y(k.x, k.z); } catch {}
      if (yuk >= 1950) isler.push('kis');
      isN.ekle({ id: 'koy:' + k.id, tur: 'koy', koyId: k.id, ad: k.ad, alt: k.tur === 'village' ? 'Köy iş tahtası' : 'Mezra iş tahtası', x: ox + 6, z: oz + 6, yon: 0, isler });
    }
    // tarla ve hasat: çevresinde uydu örtüsünün ekili alanı olan köyler (tarla.js ile aynı ölçüt: 650 m); yükü dağıtmak için sırayla, bir köy bir karede
    let sira = 0;
    const tarlaSor = () => {
      const k = adli[sira++]; if (!k) return;
      try { if (apiRef.tarlaHucreleri(k.x, k.z, 650).length >= 30) { isN.isEkle('koy:' + k.id, 'tarla'); isN.isEkle('koy:' + k.id, 'hasat'); } } catch {}
      setTimeout(tarlaSor, 30);
    };
    setTimeout(tarlaSor, 4000);
  }
  const liste = koyler.filter((k) => k.ad && k.ad.toLocaleLowerCase('tr-TR') !== 'mezra').map((k) => ({ id: k.id, ad: k.ad, tur: k.tur, x: k.x, z: k.z, bina: k.binalar.length, durak: () => koyDuragi(k) })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));

  // mini harita: oyuncunun çevresindeki ilçe yolları ve köy adları (çağıran dönüşümü kurmuştur; dünya → harita: (v - kök) * S)
  function miniHaritaCiz(m, Yk, S, kx, kz, zoom) {
    const R = 520, gor = new Set();
    for (let a = Math.floor((kx - R) / SH); a <= Math.floor((kx + R) / SH); a++) for (let c = Math.floor((kz - R) / SH); c <= Math.floor((kz + R) / SH); c++) for (const s of segKova.get(kovaAnah(a, c)) ?? []) gor.add(s);
    m.lineCap = 'round';
    for (const s of gor) {
      const y = s.yol;
      m.strokeStyle = y.yuzey === 'asfalt' ? (y.tur === 'ana' ? '#f4dc8e' : '#fbf7ee') : y.yuzey === 'stabilize' ? '#eee3c9' : '#e2cfa9';
      m.lineWidth = Math.max(1.2, y.gen * S * 1.6);
      m.beginPath(); m.moveTo((s.ax - Yk.x0) * S, (s.az - Yk.z0) * S); m.lineTo((s.bx - Yk.x0) * S, (s.bz - Yk.z0) * S); m.stroke();
    }
    m.fillStyle = 'rgba(110, 72, 40, 0.55)';
    for (let a = Math.floor((kx - R) / MH); a <= Math.floor((kx + R) / MH); a++) for (let c = Math.floor((kz - R) / MH); c <= Math.floor((kz + R) / MH); c++) for (const q of camurKova.get(kovaAnah(a, c)) ?? []) { if (Math.abs(q[0] - kx) > R || Math.abs(q[1] - kz) > R) continue; m.beginPath(); m.arc((q[0] - Yk.x0) * S, (q[1] - Yk.z0) * S, q[2] * S, 0, Math.PI * 2); m.fill(); }
    for (const k of koyler) {
      if (Math.abs(k.x - kx) > 1500 || Math.abs(k.z - kz) > 1500) continue;
      m.fillStyle = '#b3a487';
      for (const b of k.binalar) { const p = b.p; m.beginPath(); m.moveTo((p[0][0] - Yk.x0) * S, (p[0][1] - Yk.z0) * S); for (let i = 1; i < p.length; i++) m.lineTo((p[i][0] - Yk.x0) * S, (p[i][1] - Yk.z0) * S); m.closePath(); m.fill(); }
    }
  }

  // tabela gölgelendiricisini önceden derle (ilk tabela görünürken takılmasın)
  try { const t = tabelaKur({ ad: 'Köy', x: kamera.position.x, z: kamera.position.z - 30, yon: 0 }, zemin, tabelaM); grup.add(t); await renderer.compileAsync(sahne, kamera); grup.remove(t); t.traverse((o) => { if (o.isMesh && o.material !== tabelaM.gri) o.material.dispose(); }); } catch {}

  console.info(`köyler: ${koyler.length} yerleşim, ${karolar.size} karo, ${yollar.length} yol, ${camurlar.length} çamur, ${veri.tabelalar.length} tabela, yapılar: ${yapiKur ? 'koy-yapilari.js' : 'sade'}`);
  return apiRef = {
    grup, liste, koyler, guncelle, yolBul, anayol, camur, kaynak: veri.kaynak, miniHaritaCiz,
    yollar, // ilçe yolları (salt okunur: n düğümler, yuzey, gen, tur); kurtarma.js toprak yolda kalan araba yeri seçer
    hazirla(x, z) { guncelle(x, z, true); guncelle(x, z, true); },
    kare(dt, kamera, gece = 0) {
      kurmayiSurdur(mobil ? 3 : 4); // köy kurulumu; her kare: bayrak dalgası, çeşme suyu; gece: pencere ışıkları, teller karanlıkta koyulaşır
      for (const k of koyler) if (k.nesne) { k.nesne.yapi.guncelle?.(dt, kamera); k.nesne.yerEk?.guncelle(kamera.position.x, kamera.position.z); k.nesne.hayat?.guncelle?.(dt, kamera, gece); }
      if (Math.abs(gece - sonGece) > 0.01) { sonGece = gece; yapiMod?.koyGeceAyarla?.(gece); hayatMod?.koyHayatiGeceAyarla?.(gece); _telM?.color.set('#3d3b38').lerp(_telGece, gece); }
    },
    durak: (id) => { const k = koyler.find((q) => q.id === id); return k ? koyDuragi(k) : null; },
    // en yakın köy evi (yüklü köylerde): taban çokgenine uzaklık r'den azsa { id, koy, ad, sira, taban, uzaklik }
    binaBul(x, z, r = 6) {
      let en = null, enD = r;
      for (const k of koyler) {
        if (!k.nesne || Math.abs(k.x - x) > 1600 || Math.abs(k.z - z) > 1600) continue;
        k.binalar.forEach((b, i) => {
          const p = b.p; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
          for (const [px, pz] of p) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
          if (x < x0 - r || x > x1 + r || z < z0 - r || z > z1 + r) return;
          let dd = icindeCokgen(x, z, p) ? 0 : Infinity;
          if (dd) for (let q = 0; q < p.length; q++) { const [ax, az] = p[q], [bx, bz] = p[(q + 1) % p.length], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)); dd = Math.min(dd, Math.hypot(ax + ex * t - x, az + ez * t - z)); }
          if (dd < enD) { enD = dd; en = { id: k.id + ':' + i, koy: k, ad: k.ad ?? 'Mezra', sira: i + 1, tur: b.tur, taban: p, uzaklik: dd }; }
        });
      }
      return en;
    },
    duzenAl,
    // tarlalar: (x,z)'nin r metre çevresinde uydu örtüsünün (ESA WorldCover) "ekili alan" (40) dediği 20 m'lik hücrelerin merkezleri
    // evsiz: içine ev ya da ahır düşen (3 m payla) hücreler atlanır; iş tarlası evin üstüne binmesin (tarla.js)
    tarlaHucreleri(x, z, r = 1500, { evsiz = false } = {}) {
      const sonuc = [], evler = new Set();
      if (evsiz) for (const k of koyler) { if (Math.hypot(k.x - x, k.z - z) > r + 1500) continue; for (const b of k.binalar) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [px, pz] of b.p) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); } for (let i = Math.round((x0 - 3 - K.x0) / KA); i <= Math.round((x1 + 3 - K.x0) / KA); i++) for (let j = Math.round((z0 - 3 - K.z0) / KA); j <= Math.round((z1 + 3 - K.z0) / KA); j++) evler.add(i * 100000 + j); } }
      for (let ti = Math.floor((x - r - K.x0) / KB); ti <= Math.floor((x + r - K.x0) / KB); ti++) for (let tj = Math.floor((z - r - K.z0) / KB); tj <= Math.floor((z + r - K.z0) / KB); tj++) {
        const t = karolar.get(ANAH(ti, tj)); if (!t?.ortu) continue;
        for (let j = 0; j < KN - 1; j++) for (let i = 0; i < KN - 1; i++) {
          if (t.ortu[j * KN + i] !== 40) continue;
          const cx = t.x0 + i * KA, cz = t.z0 + j * KA; if (evsiz && evler.has(Math.round((cx - K.x0) / KA) * 100000 + Math.round((cz - K.z0) / KA))) continue;
          if (Math.hypot(cx - x, cz - z) <= r && !yolBul(cx, cz, 2) && !zemin.dizin?.icinde?.(cx, cz)) sonuc.push([cx, cz]);
        }
      }
      return sonuc;
    },
    // (x,z) ekili arazinin içinde mi (ekin.js, 3B ekin): kıyıya, yola ve köyün evlerine taşmasın diye dört köşenin ağırlığı aranır
    ekiliMi(x, z) {
      const t = karoAl(x, z); if (!t?.ortu || !t.ince) return false;
      const fx = (x - t.x0) / KA, fz = (z - t.z0) / KA, i = Math.min(KN - 2, Math.floor(fx)), j = Math.min(KN - 2, Math.floor(fz)), u = fx - i, v = fz - j, o = (a, b) => (t.ortu[(j + b) * KN + i + a] === 40 ? 1 : 0);
      return (o(0, 0) * (1 - u) + o(1, 0) * u) * (1 - v) + (o(0, 1) * (1 - u) + o(1, 1) * u) * v > 0.64;
    },
    // deneme: (x,z)'ye en yakın engel çokgeni (avlu duvarı, tezek, direk...) — düz [x,z,...]
    engelBul(x, z, r = 120) { let en = null, enD = r; for (const k of koyler) for (const p of k.engeller ?? []) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < enD && p.length === 8 && Math.hypot(p[0] - p[4], p[1] - p[5]) > 4) { enD = d; en = p; } } return en; },
    // ayar null ise bu cihazdaki düzen silinir (ortak düzen ya da kendi seçimi geçerli olur); ortak: oyun dosyasına da yaz (yalnız bu bilgisayarda)
    async duzenYaz(id, ayar, { ortak = false } = {}) {
      if (ayar) yerelDuzen[id] = ayar; else delete yerelDuzen[id];
      try { localStorage.setItem(YEREL_DUZEN, JSON.stringify(yerelDuzen)); } catch {}
      let sonuc = null;
      if (ortak) {
        const yeni = { ...ortakDuzen, binalar: { ...(ortakDuzen.binalar ?? {}) } };
        if (ayar) yeni.binalar[id] = ayar; else delete yeni.binalar[id];
        const r = await fetch('/api/duzen/koyler', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(yeni) }).catch(() => null);
        sonuc = r ? await r.json().catch(() => null) : null;
        if (sonuc?.ok) Object.assign(ortakDuzen, yeni);
      }
      const k = koyler.find((q) => id.startsWith(q.id + ':'));
      if (k?.nesne) { koyBirak(k); koyKur(k); }
      return sonuc;
    },
    sayac: () => ({ kuruluyor: kurulan?.k.ad ?? null, koyKurma: kurSay.slice(-6), yolKurma: yolSay.map(Math.round), karo: [...karolar.values()].filter((t) => t.ince).length, yol: [...hucreler.values()].filter((h) => h.mesh).length, koy: koyler.filter((k) => k.nesne).length }),
  };
}
