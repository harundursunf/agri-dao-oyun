// Şehirleri birbirine bağlayan ana yollar (D100, D965, Iğdır ve Van yolları): refüj ve yol kenarı bariyeri, viraj levhası, yol dikmesi, kar direği.
// Ölçüt: kullanıcının gönderdiği iki yol videosu (Doğubayazıt–Ağrı, Ağrı–Patnos; yalnız bakıldı). Yolun yüzeyi ve çizgileri yol-malzeme.js'te (YOL_TUR.bolunmus).
// Haritada bölünmüş yolun iki kolu ayrı çizgidir (veride ty: 1, köşe sırası gidiş yönü). Kolun sağı o > 0, karşı kol hep o < 0.
// Tahmin: refüj açıklıklarının, mesafe levhalarının yeri ve bariyerin tek tek nerede olduğu (videoda Tutak–Patnos'un hemen hepsinde, D100'ün bir bölümünde var; burada 1,5 km'lik bölümlere dağıtılır).
//
//   anayolZinciri(yollar): uç uca gelen ana yol parçalarını zincirler; yola y.s0 (yol boyu, çizgi kesikleri kesintisiz) ve y.bolunmus (karşı kolu olan) yazar
//   anayolKur({...}): parça parça (400 m) donatı; guncelle(x, z, hepsi), carp(ax, az, bx, bz), dizinSar(dizin, surus)
import * as THREE from './lib/three.module.js';
import { YOL_TUR } from './yol-malzeme.js';
import { levhaAgi } from './anayol-levha.js';
import { refujAciklari } from './refuj-acik.js';

const ADIM = 8, PARCA = 400, BANKET = 1.3, KARSI_EN = 24, TEK_SIRA = 16, PENCERE = 10;
const karma = (a, b, t = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + t * 74.7) * 43758.5453; return v - Math.floor(v); };
const no = (x, z) => Math.floor(x / 8) * 65536 + Math.floor(z / 8);
const smo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const anayolMu = (y) => y.tur === 'ana' && y.yuzey === 'asfalt';

// ---- karşı kol: (x, z) noktasının solunda, ters yöne giden en yakın tek yönlü ana yol → { d, yol } (d: iki eksenin arası, m)
export function karsiKol(kovaAl, SH, x, z, tx, tz, yol, enCok = KARSI_EN) {
  let en = null; const a0 = Math.floor(x / SH), c0 = Math.floor(z / SH);
  for (let a = a0 - 1; a <= a0 + 1; a++) for (let c = c0 - 1; c <= c0 + 1; c++) for (const s of kovaAl(a, c) ?? []) {
    if (s.yol === yol || !s.yol.ty || !anayolMu(s.yol)) continue;
    const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez; if (L2 < 0.01 || (ex * tx + ez * tz) / Math.sqrt(L2) > -0.85) continue;
    const t = ((x - s.ax) * ex + (z - s.az) * ez) / L2; if (t < -0.02 || t > 1.02) continue;
    const dx = s.ax + ex * t - x, dz = s.az + ez * t - z, o = -tz * dx + tx * dz, d = Math.hypot(dx, dz);
    if (o < 0 && d > 5 && d < enCok && (!en || d < en.d)) en = { d, yol: s.yol };
  }
  return en;
}

export function anayolZinciri(yollar, kovaAl, SH) {
  const ana = yollar.filter((y) => anayolMu(y) && y.n.length > 1), an = (p) => Math.round(p[0] * 5) + ',' + Math.round(p[1] * 5);
  const bas = new Map(), boy = new Map(), yon = (y, son) => { const n = y.n, [a, b] = son ? [n.at(-2), n.at(-1)] : [n[0], n[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (const y of ana) { const k = an(y.n[0]); (bas.get(k) ?? bas.set(k, []).get(k)).push(y); boy.set(y, y.n.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - y.n[i - 1][0], p[1] - y.n[i - 1][1]) : 0), 0)); }
  const sonraki = new Map(), onceki = new Map(), aday = [];
  for (const y of ana) { const [ax, az] = yon(y, true); for (const q of bas.get(an(y.n.at(-1))) ?? []) { if (q === y || !!q.ty !== !!y.ty) continue; const [bx, bz] = yon(q, false), c = ax * bx + az * bz; if (c > 0.86) aday.push([c, y, q]); } }
  aday.sort((a, b) => b[0] - a[0]);
  for (const [, y, q] of aday) if (!sonraki.has(y) && !onceki.has(q)) { sonraki.set(y, q); onceki.set(q, y); }
  const zincirler = [], gorulen = new Set();
  const gez = (ilk) => { const Z = { no: zincirler.length, yollar: [] }; let s = Math.floor(karma(ilk.n[0][0], ilk.n[0][1]) * 900); for (let y = ilk; y && !gorulen.has(y); y = sonraki.get(y)) { gorulen.add(y); y.s0 = s; y.zincir = Z.no; s += boy.get(y); Z.yollar.push(y); } zincirler.push(Z); };
  for (const y of ana) if (!onceki.has(y)) gez(y);
  for (const y of ana) if (!gorulen.has(y)) gez(y); // halka
  for (const Z of zincirler) { // karşı kolu olan zincir iki şeritli çizilir; olmayanı (katılım yolu, dönüş bağlantısı) yalnız kenar çizgili tek şerit
    if (!Z.yollar[0].ty) continue;
    let var_ = 0, hep = 0;
    for (const y of Z.yollar) for (let i = 1; i < y.n.length; i++) {
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.1) continue; const m = Math.ceil(L / 60);
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m; hep++; if (karsiKol(kovaAl, SH, ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / L, (bz - az) / L, y, 42)) var_++; }
    }
    for (const y of Z.yollar) y.bolunmus = var_ > hep * 0.5;
  }
  return zincirler;
}

// ---- donatı ağı: düzgün (paylaşılan köşeli) ızgaralar; yolB niteliği türü taşır, yol ağıyla aynı malzeme
class Ag {
  constructor() { this.p = []; this.c = []; this.b = []; this.i = []; this.n = 0; }
  k(x, y, z, c, tur) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.b.push(0, 0, tur, 0); return this.n++; }
  dort(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  yuz(A, B, C, D, col, tur) { this.dort(this.k(...A, col, tur), this.k(...B, col, tur), this.k(...C, col, tur), this.k(...D, col, tur)); }
  geometri() {
    const g = new THREE.BufferGeometry(), uv = new Float32Array(this.n * 2); for (let q = 0; q < this.n; q++) { uv[q * 2] = 0.04; uv[q * 2 + 1] = 0.5; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('yolB', new THREE.Float32BufferAttribute(this.b, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}

const RENK = (h) => new THREE.Color(h), R = { bariyer: RENK('#bcbbb3'), direk: RENK('#9a9a94'), dikme: RENK('#eeeee8'), bant: RENK('#151515'), refl: RENK('#ffb23e'), levha: RENK('#eceae4'), ok: RENK('#7d1420'), arka: RENK('#878c8f'), kar: RENK('#6d7072') };
// W profil: [yola doğru çıkıntı, yükseklik] (m)
const PROFIL = [[0, 0.78], [0.045, 0.765], [0.078, 0.71], [0.036, 0.655], [0.036, 0.615], [0.078, 0.56], [0.045, 0.505], [0, 0.49]], PROFIL_SADE = [[0, 0.78], [0.075, 0.71], [0.036, 0.635], [0.075, 0.56], [0, 0.49]];

// yollar: köylerin yolları (anayolZinciri'nden geçmiş) · kovaAl(a, c): segment kovası (SH m) · gorunenY: çizilen arazi · disari(x, z): kasabanın içi, özel alan (donatı yok)
// levhalar: mesafe levhaları (anayol-levha.js) · durum(x0, z0, x1, z1): o kutudaki arazi karolarının inceliği (değişince parça yeniden kurulur) · sik: bariyerli bölümlerin oranı (0..1)
export function anayolKur({ yollar, zincirler, kovaAl, SH, gorunenY, disari, durum, malzeme, grup, mobil = false, sik = 0.6, levhalar = [] }) {
  const R_DON = mobil ? 420 : 1300, PR = mobil ? PROFIL_SADE : PROFIL, parcalar = new Map(), kova = new Map(), aktif = new Set(), say = { parca: 0, ucgen: 0, ms: 0 };
  // zincir → eşit aralıklı noktalar (x, z, s) ve parça dizini
  const Z = zincirler.map((z) => {
    const P = [], y0 = z.yollar[0]; let s = y0.s0;
    for (const y of z.yollar) for (let i = P.length ? 1 : 0; i < y.n.length; i++) {
      if (!P.length) { P.push(y.n[0][0], y.n[0][1], s); continue; }
      const ax = P[P.length - 3], az = P[P.length - 2], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / ADIM)); if (L < 0.05) continue;
      for (let k = 1; k <= m; k++) P.push(ax + ((bx - ax) * k) / m, az + ((bz - az) * k) / m, s + (L * k) / m); s += L;
    }
    return { no: z.no, tek: !!y0.ty, bolunmus: !!y0.bolunmus, w: y0.gen / 2, pay: y0.pay, P: Float32Array.from(P), n: P.length / 3 };
  });
  for (const z of Z) for (let k = 0, p = null; k < z.n - 1; k++) {
    const mx = (z.P[k * 3] + z.P[k * 3 + 3]) / 2, mz = (z.P[k * 3 + 1] + z.P[k * 3 + 4]) / 2; if (disari(mx, mz)) { p = null; continue; }
    const a = Math.floor(mx / PARCA), c = Math.floor(mz / PARCA), an = (a + 4096) * 8192 + c + 4096;
    if (p?.an !== an) { let h = parcalar.get(an); if (!h) parcalar.set(an, (h = { a, c, dilim: [], ag: null, durum: null, kutu: [] })); h.dilim.push((p = { an, z, k0: k, k1: k + 1 })); } else p.k1 = k + 1;
  }
  for (const t of levhalar) { const h = parcalar.get((Math.floor(t.x / PARCA) + 4096) * 8192 + Math.floor(t.z / PARCA) + 4096); if (h) (h.mesafe ??= []).push(t); }
  const yer = (z, k) => { const q = Math.max(0, Math.min(z.n - 1, k)) * 3; return [z.P[q], z.P[q + 1], z.P[q + 2]]; };
  const teget = (z, k) => { const a = yer(z, k - 1), b = yer(z, k + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  // o noktada başka bir yolun ağzı var mı (bariyer açılır). Yan yana giden yol ancak üstüne binerse sayılır
  const agizda = (x, z, tx, tz, zn, tek) => {
    for (const s of kovaAl(Math.floor(x / SH), Math.floor(z / SH)) ?? []) {
      const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, c = (ex * tx + ez * tz) / Math.sqrt(L2);
      const t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / L2)), d = Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) - s.yol.gen / 2;
      if (d < (tek && c < -0.85 && s.yol.ty && anayolMu(s.yol) ? 0.1 : s.yol.zincir === zn || Math.abs(c) > 0.94 ? 0.3 : 2.2)) return true;
    }
    return false;
  };
  // refüj açıklığı (refuj-acik.js): köy yolu ağızlarında ve en çok ~1,7 km'de bir; yol tarifi de karşı kola buradan geçirir
  const acikKova = new Map(); for (const q of refujAciklari(yollar)) for (let a = Math.floor((q.x - 20) / SH); a <= Math.floor((q.x + 20) / SH); a++) for (let c = Math.floor((q.z - 20) / SH); c <= Math.floor((q.z + 20) / SH); c++) { const k = (a + 4096) * 8192 + c + 4096, l = acikKova.get(k); if (l) l.push(q); else acikKova.set(k, [q]); }
  const acik = (x, z) => (acikKova.get((Math.floor(x / SH) + 4096) * 8192 + Math.floor(z / SH) + 4096) ?? []).some((q) => Math.abs((x - q.x) * q.tx + (z - q.z) * q.tz) < 9 && Math.abs((x - q.x) * q.tz - (z - q.z) * q.tx) < 16);
  const bolumVar = (x, z) => karma(Math.floor(x / 1500), Math.floor(z / 1500), 5) < sik;

  // dilimin [k0 − PENCERE, k1 + PENCERE] penceresinde bariyer sıraları: [{ o: Float64Array, var: boolean[], cift, sg }] (parça sınırında komşusuyla aynı sonuç çıksın diye pencere geniş)
  function siralar(z, k0, k1) {
    const a = Math.max(0, k0 - PENCERE), b = Math.min(z.n - 1, k1 + PENCERE), n = b - a + 1, N = [], T = [];
    for (let k = a; k <= b; k++) { N.push(yer(z, k)); T.push(teget(z, k)); }
    const kenarY = (i, o) => { const x = N[i][0] - T[i][1] * o, q = N[i][1] + T[i][0] * o; return gorunenY(x, q); };
    const toparla = (v) => { // ±2 noktaya genişler, ağızlarda kesilir, 4 noktadan kısası atılır
      const g = v.ihtiyac.map((_, i) => v.ihtiyac.slice(Math.max(0, i - 2), i + 3).some(Boolean) && Number.isFinite(v.o[i]));
      for (let i = 0; i < n; i++) if (g[i]) { const x = N[i][0] - T[i][1] * v.o[i], q = N[i][1] + T[i][0] * v.o[i], j1 = g[i + 1] ? i + 1 : i, ox = (x + N[j1][0] - T[j1][1] * v.o[j1]) / 2, oz = (q + N[j1][1] + T[j1][0] * v.o[j1]) / 2; if (disari(x, q) || (v.refuj && acik(x, q)) || agizda(x, q, ...T[i], z.no, z.tek) || agizda(ox, oz, ...T[i], z.no, z.tek)) for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < n) v.agiz[j] = true; }
      for (let i = 0; i < n; i++) if (v.agiz[i]) g[i] = false;
      for (let i = 0; i < n;) { if (!g[i]) { i++; continue; } let e = i; while (e < n && g[e]) e++; if (e - i < 5 && i > 0 && e < n) g.fill(false, i, e); i = e; }
      v.var = g; return v;
    };
    const yeni = (sg, cift, o) => ({ sg, cift, o: new Array(n).fill(o), ihtiyac: new Array(n).fill(false), agiz: new Array(n).fill(false), var: null });
    const out = [];
    // kenar: dolgu (yol yandaki araziden yüksek) ya da dar virajın dışı
    for (const sg of z.tek ? [1] : [1, -1]) {
      const v = yeni(sg, false, sg * (z.w + 0.75));
      for (let i = 0; i < n; i++) {
        const p = T[Math.max(0, i - 2)], q = T[Math.min(n - 1, i + 2)], L = Math.max(1, N[Math.min(n - 1, i + 2)][2] - N[Math.max(0, i - 2)][2]), cr = p[0] * q[1] - p[1] * q[0], yar = L / Math.max(1e-4, Math.abs(Math.asin(Math.max(-1, Math.min(1, cr)))));
        v.ihtiyac[i] = kenarY(i, sg * z.w) + z.pay - kenarY(i, sg * (z.w + 4.5)) > 1.3 || (yar < 420 && Math.sign(cr) === -sg);
      }
      out.push(toparla(v));
    }
    if (z.bolunmus) { // refüj: dar refüjde ortada tek sıra, iki yüzlü (iki koldan küçük numaralısı çizer); genişte her kol kendi kenarına; çok genişse yok
      const D = N.map(([x, q], i) => karsiKol(kovaAl, SH, x, q, ...T[i], null)), d = D.map((_, i) => { let t = 0, m = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) if (D[j]) { t += D[j].d; m++; } return D[i] && m ? t / m : 0; });
      const orta = yeni(-1, true, NaN), kendi = yeni(-1, false, -(z.w + 0.75)); kendi.d = d;
      for (let i = 0; i < n; i++) {
        if (d[i] < 2 * z.w + 0.3) continue; if (!bolumVar(N[i][0], N[i][1]) && !bolumVar(N[i][0] - T[i][1] * -d[i], N[i][1] + T[i][0] * -d[i])) continue;
        if (d[i] < TEK_SIRA) { orta.o[i] = -d[i] / 2; orta.ihtiyac[i] = z.no < D[i].yol.zincir; } else kendi.ihtiyac[i] = true;
      }
      for (let i = 0; i < n; i++) if (!Number.isFinite(orta.o[i])) orta.ihtiyac[i] = false;
      orta.refuj = kendi.refuj = true; out.push(toparla(orta), toparla(kendi));
    }
    return { a, N, T, L: out };
  }

  const KUTU = (A, x, y0, y1, z, tx, tz, u, v, col, tur, ust = true) => { // yola dik duran kutu: u yol boyunca, v enine yarı boy
    const nx = -tz, nz = tx, P = (a, b, y) => [x + tx * a + nx * b, y, z + tz * a + nz * b], K = [[-u, -v], [-u, v], [u, v], [u, -v]];
    for (let q = 0; q < 4; q++) { const [a, b] = K[q], [c, d] = K[(q + 1) % 4]; A.yuz(P(a, b, y0), P(c, d, y0), P(c, d, y1), P(a, b, y1), col, tur); }
    if (ust) A.yuz(P(-u, -v, y1), P(-u, v, y1), P(u, v, y1), P(u, -v, y1), col, tur);
  };
  // viraj levhası: beyaz kare, koyu kırmızı ok, gri direk. (yx, yz): levhanın baktığı yön; ok: +1 bakanın sağı, −1 solu
  const levha = (A, x, y, z, yx, yz, ok) => {
    const sx = yz, sz = -yx, H = 0.375, y0 = y + 1.55, P = (a, h, e) => [x + sx * a + yx * e, y0 + h, z + sz * a + yz * e], D = YOL_TUR.dikme; // sx: bakanın sağı
    KUTU(A, x - yx * 0.05, y - 0.4, y0 + 2 * H - 0.05, z - yz * 0.05, sx, sz, 0.03, 0.03, R.direk, YOL_TUR.bariyer, false);
    A.yuz(P(H, 0, -0.012), P(-H, 0, -0.012), P(-H, 2 * H, -0.012), P(H, 2 * H, -0.012), R.arka, D);
    const uc = 0.29 * ok, kuy = -0.12 * ok, k = 0.21 * ok; // okun iç kenarı: ortada uc, üstte ve altta kuy; kalınlığı k (geriye)
    for (const [h0, h1, e0, e1] of [[0.06, H, kuy, uc], [H, 2 * H - 0.06, uc, kuy]]) {
      const X = [[-H * ok, -H * ok], [e0 - k, e1 - k], [e0, e1], [H * ok, H * ok]];
      for (let q = 0; q < 3; q++) { const [a0, a1] = X[q], [b0, b1] = X[q + 1], c = q === 1 ? R.ok : R.levha, L = [P(a0, h0, 0), P(b0, h0, 0), P(b1, h1, 0), P(a1, h1, 0)]; A.yuz(...(ok > 0 ? L : L.reverse()), c, D); }
    }
    for (const [h0, h1] of [[0, 0.06], [2 * H - 0.06, 2 * H]]) A.yuz(P(-H, h0, 0), P(H, h0, 0), P(H, h1, 0), P(-H, h1, 0), R.levha, D);
  };

  function kur(h) {
    const t0 = performance.now(), A = new Ag();
    for (const { z, k0, k1 } of h.dilim) {
      const { a, N, T, L } = siralar(z, k0, k1), w = z.w, pay = z.pay;
      const nokta = (i, o) => [N[i][0] - T[i][1] * o, N[i][1] + T[i][0] * o];
      const yolY = (i, o) => { const [x, q] = nokta(i, Math.sign(o) * w); return gorunenY(x, q) + pay; };
      const zeminY = (i, o) => { const [x, q] = nokta(i, o), y = gorunenY(x, q); return y + Math.max(0, pay - (0.06 + pay) * Math.min(1, (Math.abs(o) - w) / BANKET)); }; // bankette yüzey
      for (const v of L) {
        const taban = (i) => Math.max(zeminY(i, v.o[i]), yolY(i, v.o[i]) - 0.16); // refüjün çukurunda bariyer yolun altında kalmasın
        const yuzler = v.cift ? [1, -1] : [-v.sg], bitti = (i) => i < 0 || i >= v.var.length || !v.var[i], onceki = new Map();
        for (let i = Math.max(0, k0 - a); i <= Math.min(v.var.length - 1, k1 - a); i++) {
          if (!v.var[i]) { onceki.clear(); continue; }
          const [x, q] = nokta(i, v.o[i]), [tx, tz] = T[i], y = taban(i), uc = bitti(i - 1) || bitti(i + 1) ? 0.52 : 0, sol = i > k0 - a && v.var[i - 1]; // sıranın iki ucu yere iner
          for (const f of yuzler) { // f: yüzün baktığı yan (+1 sağ)
            const ic = v.cift ? 0.07 : 0, S = PR.map(([d, yk]) => { const o = f * (ic + d); return A.k(x - tz * o, y + yk - uc, q + tx * o, R.bariyer, YOL_TUR.bariyer); });
            const E = onceki.get(f); if (sol && E) for (let j = 0; j < S.length - 1; j++) f > 0 ? A.dort(E[j], E[j + 1], S[j + 1], S[j]) : A.dort(E[j], S[j], S[j + 1], E[j + 1]);
            onceki.set(f, S);
            if (!v.cift) { // arka yüz (4 mm geride)
              const B = (mobil ? [PR[0], PR.at(-1)] : PR).map(([d, yk]) => { const o = f * (mobil ? -0.004 : d - 0.004); return A.k(x - tz * o, y + yk - uc, q + tx * o, R.bariyer, YOL_TUR.bariyer); }), G = onceki.get('a');
              if (sol && G) for (let j = 0; j < B.length - 1; j++) f > 0 ? A.dort(G[j], B[j], B[j + 1], G[j + 1]) : A.dort(G[j], G[j + 1], B[j + 1], B[j]);
              onceki.set('a', B);
            }
          }
          if (!sol) continue; // dikmeler ve çarpışma: önceki noktadan buraya
          const [px, pz] = nokta(i - 1, v.o[i - 1]), y1 = taban(i - 1), m = Math.max(1, Math.round((N[i][2] - N[i - 1][2]) / 4)), g = v.cift ? 0 : v.sg * 0.05;
          for (let e = 0; e < m; e++) { const t = (e + 0.5) / m, cx = px + (x - px) * t - tz * g, cz = pz + (q - pz) * t + tx * g, cy = y1 + (y - y1) * t, us = 0.75 - ((bitti(i - 2) ? 0.52 * (1 - t) : 0) + uc * t); KUTU(A, cx, Math.min(cy, gorunenY(cx, cz)) - 0.35, cy + us, cz, tx, tz, 0.055, 0.045, R.direk, YOL_TUR.bariyer, !mobil); }
          h.kutu.push([px, pz, x, q]);
        }
      }
      // yol dikmeleri (50 m), kar direkleri ve viraj levhaları: bariyerin olmadığı kenarda
      for (let i = k0 - a; i < k1 - a; i++) for (const v of L) {
        if (v.cift || v.var[i] || v.var[i + 1] || v.agiz[i] || v.agiz[i + 1]) continue; if (v.d && v.d[i] > 0 && v.d[i] < TEK_SIRA) continue; // dar refüjde ortadaki bariyer yeter
        const s0 = N[i][2], s1 = N[i + 1][2], dik = (ara, kay) => { const c = Math.ceil((s0 - kay) / ara) * ara + kay; return c < s1 ? (c - s0) / (s1 - s0) : -1; }, [tx, tz] = T[i], sg = v.sg;
        const yerel = (t, o) => { const x = N[i][0] + (N[i + 1][0] - N[i][0]) * t - tz * o, q = N[i][1] + (N[i + 1][1] - N[i][1]) * t + tx * o; return [x, q, gorunenY(x, q) + Math.max(0, pay - (0.06 + pay) * Math.min(1, (Math.abs(o) - w) / BANKET))]; };
        let t = dik(50, 0);
        if (t >= 0) {
          const [x, q, y] = yerel(t, sg * (w + 1.05)); if (!agizda(x, q, tx, tz, z.no, z.tek)) {
            KUTU(A, x, y - 0.2, y + 1, q, tx, tz, 0.06, 0.05, R.dikme, YOL_TUR.dikme); KUTU(A, x, y + 0.7, y + 0.9, q, tx, tz, 0.063, 0.053, R.bant, YOL_TUR.dikmeBant, false);
            KUTU(A, x + tz * sg * 0.055, y + 0.76, y + 0.86, q - tx * sg * 0.055, tx, tz, 0.035, 0.008, R.refl, YOL_TUR.reflektor, false);
          }
        }
        if (sg > 0 && karma(Math.floor(N[i][0] / 1900), Math.floor(N[i][1] / 1900), 9) < 0.4 && (t = dik(50, 25)) >= 0) { const [x, q, y] = yerel(t, w + 2.3); if (!agizda(x, q, tx, tz, z.no, z.tek)) KUTU(A, x, y - 0.4, y + 2.5, q, tx, tz, 0.025, 0.025, R.kar, YOL_TUR.dikme, false); }
      }
      // viraj levhası: yarıçapı 600 m'den dar virajın dışında, 40 m'de bir (iki yönlü yolda iki yöne de bakar)
      for (let i = k0 - a; i < k1 - a; i++) {
        const s0 = N[i][2], s1 = N[i + 1][2], c = Math.ceil(s0 / 40) * 40; if (c >= s1) continue;
        const p = T[Math.max(0, i - 4)], r = T[Math.min(T.length - 1, i + 4)], cr = p[0] * r[1] - p[1] * r[0], Lm = N[Math.min(N.length - 1, i + 4)][2] - N[Math.max(0, i - 4)][2]; if (Lm / Math.max(1e-4, Math.abs(cr)) > 600) continue;
        const sg = cr > 0 ? -1 : 1; if (z.tek && sg < 0) continue; // cr > 0: sağa döner, dışı sol. Bölünmüş yolda yalnız sağ kenar (refüjde bariyer var)
        const t = (c - s0) / (s1 - s0), [tx, tz] = T[i], o = sg * (w + 1.75), x = N[i][0] + (N[i + 1][0] - N[i][0]) * t - tz * o, q = N[i][1] + (N[i + 1][1] - N[i][1]) * t + tx * o; if (agizda(x, q, tx, tz, z.no, z.tek)) continue;
        const y = gorunenY(x, q); levha(A, x, y, q, -tx, -tz, -sg); if (!z.tek) levha(A, x + tx * 0.12, y, q + tz * 0.12, tx, tz, sg);
      }
    }
    say.parca++; say.ms += performance.now() - t0; say.ucgen = A.i.length / 3;
    if (!A.n) return null;
    const ag = Object.assign(new THREE.Mesh(A.geometri(), malzeme), { receiveShadow: true, castShadow: !mobil, name: 'anayol_donati' });
    if (h.mesafe) { const l = levhaAgi(h.mesafe, gorunenY); if (l) ag.add(l); }
    return ag;
  }

  // ---- çarpışma: kurulu parçaların bariyer çizgileri (8 m'lik kova)
  const kovaYaz = (h) => { h.anah = []; for (const s of h.kutu) { const m = Math.max(1, Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 4)), K = new Set(); for (let q = 0; q <= m; q++) { const x = s[0] + ((s[2] - s[0]) * q) / m, z = s[1] + ((s[3] - s[1]) * q) / m; for (const dx of [-3, 0, 3]) for (const dz of [-3, 0, 3]) K.add(no(x + dx, z + dz)); } for (const k of K) { let l = kova.get(k); if (!l) kova.set(k, (l = [])); l.push(s); h.anah.push([k, s]); } } };
  const birak = (h) => { if (h.ag) { grup.remove(h.ag); h.ag.traverse((o) => o.geometry?.dispose()); h.ag = null; } for (const [k, s] of h.anah ?? []) { const l = kova.get(k), i = l?.indexOf(s) ?? -1; if (i >= 0) l.splice(i, 1); if (l && !l.length) kova.delete(k); } h.anah = []; h.kutu = []; h.durum = null; aktif.delete(h); };
  // (ax, az) → (bx, bz) yolu bir bariyeri kesiyor ya da ucu bariyere değiyorsa o bariyer
  const carp = (ax, az, bx, bz, r = 0.14) => {
    if (!kova.size) return null; const l = kova.get(no(bx, bz)); if (!l) return null;
    for (const s of l) {
      const ex = s[2] - s[0], ez = s[3] - s[1], L2 = ex * ex + ez * ez || 1, L = Math.sqrt(L2), yb = ((bx - s[0]) * -ez + (bz - s[1]) * ex) / L, tb = ((bx - s[0]) * ex + (bz - s[1]) * ez) / L2;
      if (Math.abs(yb) < r && tb > -0.02 && tb < 1.02) return s;
      const ya = ((ax - s[0]) * -ez + (az - s[1]) * ex) / L; if (ya * yb >= 0) continue; const f = ya / (ya - yb), t = ((ax + (bx - ax) * f - s[0]) * ex + (az + (bz - az) * f - s[1]) * ez) / L2; if (t > -0.02 && t < 1.02) return s;
    }
    return null;
  };
  // Aracın gördüğü bina dizini (yalnız o araç için; yaya bariyerin üstünden atlar, kamera takılmaz): bariyere değen araç durmaz, boyunca kayar (surus.js'teki duvar kayması)
  const dizinSar = (dizin, s) => Object.assign(Object.create(dizin), {
    icinde: (x, z) => !!carp(s.x, s.z, x, z) || dizin.icinde(x, z),
    enYakinKenar: (x, z, e = 6) => {
      const bina = dizin.enYakinKenar?.(x, z, e) ?? null; let en = null;
      for (const q of kova.get(no(x, z)) ?? []) { const ex = q[2] - q[0], ez = q[3] - q[1], L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - q[0]) * ex + (z - q[1]) * ez) / L2)), m = Math.hypot(q[0] + ex * t - x, q[1] + ez * t - z); if (m < 1.8 && (!en || m < en.mesafe)) en = { mesafe: m, ex: ex / Math.sqrt(L2), ez: ez / Math.sqrt(L2), q }; }
      if (!en || (bina && dizin.icinde(x, z))) return bina;
      const yan = Math.sign((s.x - en.q[0]) * -en.ez + (s.z - en.q[1]) * en.ex) || 1; return { mesafe: en.mesafe, nx: -en.ez * yan, nz: en.ex * yan };
    },
  });

  function guncelle(x, z, hepsi = false) {
    for (const h of [...aktif]) if (Math.hypot(Math.max(h.a * PARCA - x, 0, x - (h.a + 1) * PARCA), Math.max(h.c * PARCA - z, 0, z - (h.c + 1) * PARCA)) > R_DON + 250) birak(h);
    const r = Math.ceil(R_DON / PARCA), a0 = Math.floor(x / PARCA), c0 = Math.floor(z / PARCA), sira = [];
    for (let a = a0 - r; a <= a0 + r; a++) for (let c = c0 - r; c <= c0 + r; c++) {
      const h = parcalar.get((a + 4096) * 8192 + c + 4096); if (!h) continue;
      const d = Math.hypot(Math.max(a * PARCA - x, 0, x - (a + 1) * PARCA), Math.max(c * PARCA - z, 0, z - (c + 1) * PARCA)); if (d > R_DON) continue;
      const D = durum(a * PARCA - 20, c * PARCA - 20, (a + 1) * PARCA + 20, (c + 1) * PARCA + 20); if (h.durum !== D) sira.push([d, h, D]);
    }
    sira.sort((a, b) => a[0] - b[0]);
    for (const [, h, D] of hepsi ? sira : sira.slice(0, 1)) { birak(h); h.ag = kur(h); h.durum = D; aktif.add(h); kovaYaz(h); if (h.ag) grup.add(h.ag); }
  }
  return { guncelle, carp, dizinSar, parcalar, siralar, zincir: Z, kur, sayac: () => ({ ...say, ms: Math.round(say.ms), acik: aktif.size }) };
}
