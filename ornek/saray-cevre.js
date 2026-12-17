// İshak Paşa Sarayı çevresi (kodla çizim; sarayın kendisi saray.js'te). Kullanıcının fotoğrafları (kafe terası, meydan ve
// kaya, zikzak yol ve istinat duvarları) ve Esri uydu görüntüsü (yerleşim: saray-cevre-veri.js):
//   - doğu meydanı: gri kilit parke döşeme (OSM: saraya çıkan yol surface=sett/paving_stones), ortasında doğal kaya adası
//     (birkaç tepecikli pürüzlü kaya, çatlaklarda koyu, düzlüklerde kuru ot), granit bordür, park yerleri (arabaları yerler.js),
//     güneyde yamacı tutan moloz taş duvar, taçkapı yakınında kırmızı çatılı gişe kulübesi
//   - saraya çıkan taş yol (OSM 'tas'): yol şeridinin üstüne aynı parke
//   - çevre yollarında (zikzaklar, kafe ve Müze Cafe yolları): yamaç tarafında moloz taş istinat duvarı, aşağı tarafta alçak
//     taş korkuluk (eğime göre kendiliğinden), yol boyunca eski tip dökme demir fenerler (gece yanar)
//   - Seyir Teras Kafe: yamaca oturan iki katlı taş yapının damı saraya bakan koyu kayrak döşemeli teras; kenarda ahşap çit,
//     minderli ahşap koltuk ve kanepeler, koyu masalar, beyaz çay termosları, ince belli çay bardakları, genç ağaçlar;
//     arka doğu köşede tek katlı köşk, batı köşede kırmızı çatılı büfe; terasın altındaki katın pencereleri saraya bakar
// Çizim: 6 malzeme (taş, kaya, parke, kayrak, eşya, ışık) → 6 çizim. Grup kimlik dönüşümünde (dünya koordinatlı ağlar).
// Yaya: terasta ve kayada yürür (zemin.yuzeyY sarılır), duvarlar ve eşya sabit kutularla itilir (arac-engel.js);
// araç: kaya adası, teras ve yol duvarları zemin.engelMi ile durdurur; köşk, büfe ve gişe bina dizininde (veri hazırlığı).
import * as THREE from './lib/three.module.js';
import { sabitAracEkle } from './arac-engel.js';
import { MEYDAN, MEYDAN_UST, KAYA_ADA, KAFE, kafeDunya, kafeYerel, icindePoli, PARK_YERLERI, UST_OTOPARK, SARAY_CEVRE } from './saray-cevre-veri.js';

export { SARAY_CEVRE };

// gişe kulübesi: taçkapının kuzeydoğusunda, döngü yolunun dışında (yerel çerçeve: merkez, yön)
const GISE = { x: 69.5, z: 9.8, yon: Math.atan2(-0.3, 0.95), en: 3.4, der: 2.6 }; // ön yüzü (gişe penceresi) meydana
const giseKoseler = () => {
  const c = Math.cos(GISE.yon), s = Math.sin(GISE.yon), w = GISE.en / 2, d = GISE.der / 2;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [GISE.x + a * c + b * s, GISE.z - a * s + b * c]);
};

// ---- veri hazırlığı: kafenin yerindeki apartman sanılan binalar ve meydandaki dolgu kulübe silinir; köşk, büfe ve gişe
// tabanları bina listesine "ozel" girer (çarpışma dizini ve harita; çizimleri bu modülde) ----
const SIL = new Set(['o1376092808', 'm120_146', 'm84_83', 'o1376092811']);
// Müze Cafe (OSM o1376092811): üst otoparkın güney kenarında uzun, alçak taş yapı (uyduda koyu düz dam, kuzey kenarı kırık)
const MUZE = [[168.7, 89], [167.7, 97], [182.3, 97.9], [199.8, 96.8], [198.7, 89.7], [183.2, 92]];
export function sarayCevreVeriHazirla(sehir, duzen = null) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.ozel === 'saray_cevre')) return [];
  const silinen = [];
  const alanda = (p) => { // tabanın ağırlık merkezi terasın ya da meydanın içinde mi
    let cx = 0, cz = 0; const n = p.length / 2; for (let i = 0; i < p.length; i += 2) { cx += p[i] / n; cz += p[i + 1] / n; }
    return icindePoli(cx, cz, KAFE.terasDunya) || icindePoli(cx, cz, MEYDAN);
  };
  sehir.binalar = sehir.binalar.filter((b, i) => { const id = b.id ?? 'i' + i; const s = SIL.has(id) || (b.p?.length >= 6 && !b.ozel && alanda(b.p)); if (s) silinen.push(id); return !s; });
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (SIL.has(id) || (b?.taban?.length >= 6 && alanda(b.taban))) { delete duzen.binalar[id]; silinen.push(id); }
  const duz = (poli) => poli.flatMap(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
  for (const [id, poli] of [['saray_kafe_kosk', KAFE.binaDunya], ['saray_kafe_bufe', KAFE.bufeDunya], ['saray_gise', giseKoseler()], ['saray_muze_cafe', MUZE]])
    sehir.binalar.push({ id, p: duz(poli), kat: 0, tarihi: 0, osm: 0, ozel: 'saray_cevre' });
  return silinen;
}

// ---------------- yardımcılar ----------------
const RENK = (h) => new THREE.Color(h);
const karma = (i, j, t = 0) => {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x165667b1 + t * 0x27d4eb2f, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; h = Math.imul(h, 0x165667b1); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const yumusak = (t) => t * t * (3 - 2 * t);
function gurultu(x, z, t = 0) { // değer gürültüsü 0..1
  const i = Math.floor(x), j = Math.floor(z), fx = yumusak(x - i), fz = yumusak(z - j);
  const a = karma(i, j, t), b = karma(i + 1, j, t), c = karma(i, j + 1, t), d = karma(i + 1, j + 1, t);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
const fbm = (x, z, t = 0, k = 4) => { let s = 0, g = 0.5, f = 1, top = 0; for (let i = 0; i < k; i++) { s += gurultu(x * f, z * f, t + i) * g; top += g; g *= 0.5; f *= 2.03; } return s / top; };
const sirtli = (x, z, t = 0) => { let s = 0, g = 0.55, f = 1; for (let i = 0; i < 3; i++) { s += (1 - Math.abs(gurultu(x * f, z * f, t + i) * 2 - 1)) * g; g *= 0.5; f *= 2.1; } return s / 0.9625; };
const kenarUzak = (x, z, p) => { // çokgen kenarına en kısa uzaklık
  let en = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j], [bx, bz] = p[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
    en = Math.min(en, Math.hypot(ax + ex * t - x, az + ez * t - z));
  }
  return en;
};
const kutuSinir = (p, pay = 0) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0 - pay, z0 - pay, x1 + pay, z1 + pay]; };
const kutuda = (k, x, z) => x >= k[0] && x <= k[2] && z >= k[1] && z <= k[3];

// köşe renkli, dünya koordinatlı ağ biriktirici (indekssiz). uv: kutu eşleme (yüz normaline göre dünya metresi / s)
class Ag {
  constructor(s = 1) { this.P = []; this.N = []; this.C = []; this.U = []; this.s = s; }
  _uv(q, n) {
    const s = this.s, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    if (ay >= ax && ay >= az) return [q[0] / s, q[2] / s];
    if (ax >= az) return [q[2] / s, q[1] / s];
    return [q[0] / s, q[1] / s];
  }
  ucgen(a, b, c, renk, { na = null, nb = null, nc = null, ca = null, cb = null, cc = null, uv = null } = {}) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz);
    if (L < 1e-9) return; nx /= L; ny /= L; nz /= L;
    const n = [nx, ny, nz], ns = [na ?? n, nb ?? n, nc ?? n], cs = [ca ?? renk, cb ?? renk, cc ?? renk];
    [a, b, c].forEach((q, i) => {
      this.P.push(q[0], q[1], q[2]); this.N.push(ns[i][0], ns[i][1], ns[i][2]); this.C.push(cs[i].r, cs[i].g, cs[i].b);
      const t = uv ? uv(q) : this._uv(q, n); this.U.push(t[0], t[1]);
    });
  }
  dortgen(a, b, c, d, renk, o = {}) { this.ucgen(a, b, c, renk, o); this.ucgen(a, c, d, renk, o); }
  // dışa bakan (merkezden uzağa) yön zorlamalı dörtgen
  yuz(a, b, c, d, renk, m, o) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ox = (a[0] + c[0]) / 2 - m[0], oy = (a[1] + c[1]) / 2 - m[1], oz = (a[2] + c[2]) / 2 - m[2];
    if (nx * ox + ny * oy + nz * oz < 0) this.dortgen(a, d, c, b, renk, o); else this.dortgen(a, b, c, d, renk, o);
  }
  // yönlü kutu: f yerel → dünya eşlemesi; [x0, y0, z0] – [x1, y1, z1] yerel; yuzler: { alt, ust, on (+z), arka, sol (−x), sag (+x) }
  kutu(f, x0, y0, z0, x1, y1, z1, renk, { alt = false, ust = true, yuzler = null, ustRenk = null } = {}) {
    const k = [f(x0, y0, z0), f(x1, y0, z0), f(x1, y0, z1), f(x0, y0, z1), f(x0, y1, z0), f(x1, y1, z0), f(x1, y1, z1), f(x0, y1, z1)];
    const m = f((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), y = yuzler ?? {};
    if (y.on !== false) this.yuz(k[3], k[2], k[6], k[7], renk, m);
    if (y.arka !== false) this.yuz(k[1], k[0], k[4], k[5], renk, m);
    if (y.sag !== false) this.yuz(k[2], k[1], k[5], k[6], renk, m);
    if (y.sol !== false) this.yuz(k[0], k[3], k[7], k[4], renk, m);
    if (ust) this.yuz(k[7], k[6], k[5], k[4], ustRenk ?? renk, m);
    if (alt) this.yuz(k[0], k[1], k[2], k[3], renk, m);
  }
  // dikey kesik koni (yerel eksen x, z), n kenar
  silindir(f, x, z, r0, r1, y0, y1, n, renk, { ust = true, alt = false, ustRenk = null } = {}) {
    const m = f(x, (y0 + y1) / 2, z);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const p = (r, a, y) => f(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
      if (r0 > 1e-4 || r1 > 1e-4) this.yuz(p(r0, a0, y0), p(r0, a1, y0), p(r1, a1, y1), p(r1, a0, y1), renk, m);
      if (ust && r1 > 1e-4) this.ucgen(f(x, y1, z), p(r1, a1, y1), p(r1, a0, y1), ustRenk ?? renk);
      if (alt && r0 > 1e-4) this.ucgen(f(x, y0, z), p(r0, a0, y0), p(r0, a1, y0), renk);
    }
  }
  // yere dik serbest dörtgen bant (duvar yüzü): A → B, alt/üst kotlar her uçta
  bant(ax, az, ay0, ay1, bx, bz, by0, by1, renk, m) { this.yuz([ax, ay0, az], [bx, by0, bz], [bx, by1, bz], [ax, ay1, az], renk, m); }
  geometri() {
    if (!this.P.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.computeBoundingSphere();
    return g;
  }
}
// yerel çerçeve: (lx, ly, lz) → dünya; yaw: yerel +z'nin baktığı yön (atan2(dx, dz))
const cerceve = (ox, oy, oz, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (lx, ly, lz) => [ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c]; };

// Sutherland–Hodgman: çokgeni (içbükey olabilir) dikdörtgene kırp
function dikdortgeneKirp(p, x0, z0, x1, z1) {
  const kes = (l, ic, kesis) => { const o = []; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], ai = ic(a), bi = ic(b); if (ai) o.push(a); if (ai !== bi) o.push(kesis(a, b)); } return o; };
  const xK = (X) => (a, b) => [X, a[1] + ((b[1] - a[1]) * (X - a[0])) / (b[0] - a[0])];
  const zK = (Z) => (a, b) => [a[0] + ((b[0] - a[0]) * (Z - a[1])) / (b[1] - a[1]), Z];
  let l = p;
  l = kes(l, (q) => q[0] >= x0, xK(x0)); if (!l.length) return l;
  l = kes(l, (q) => q[0] <= x1, xK(x1)); if (!l.length) return l;
  l = kes(l, (q) => q[1] >= z0, zK(z0)); if (!l.length) return l;
  l = kes(l, (q) => q[1] <= z1, zK(z1));
  return l.filter((q, i) => { const r = l[(i + 1) % l.length]; return Math.abs(q[0] - r[0]) + Math.abs(q[1] - r[1]) > 1e-6; });
}
// çokgen içini ızgara hücreleriyle örten yüzey: y(x, z), normal arazi gibi sonlu farkla, renk(x, z, egim)
function yuzeyDoldur(ag, poli, adim, yF, renkF, uv = null, koseli = false) {
  const [X0, Z0, X1, Z1] = kutuSinir(poli);
  const nrm = (x, z) => { const e = 0.35, dx = yF(x + e, z) - yF(x - e, z), dz = yF(x, z + e) - yF(x, z - e); const L = Math.hypot(dx, 2 * e, dz); return [-dx / L, (2 * e) / L, -dz / L]; };
  const V = (x, z) => { const n = nrm(x, z); return { q: [x, yF(x, z), z], n, c: renkF(x, z, n) }; };
  const ucg = (a, b, c) => {
    const ab = [b.q[0] - a.q[0], b.q[2] - a.q[2]], ac = [c.q[0] - a.q[0], c.q[2] - a.q[2]];
    if (ab[0] * ac[1] - ab[1] * ac[0] > 0) [b, c] = [c, b]; // yukarı bakan sıra (x doğu, z güney)
    ag.ucgen(a.q, b.q, c.q, a.c, koseli ? { ca: a.c, cb: b.c, cc: c.c, uv } : { na: a.n, nb: b.n, nc: c.n, ca: a.c, cb: b.c, cc: c.c, uv });
  };
  for (let x = X0; x < X1; x += adim) for (let z = Z0; z < Z1; z += adim) {
    const x1 = Math.min(X1, x + adim), z1 = Math.min(Z1, z + adim);
    const tam = icindePoli(x, z, poli) && icindePoli(x1, z, poli) && icindePoli(x1, z1, poli) && icindePoli(x, z1, poli)
      && !poli.some(([px, pz]) => px > x && px < x1 && pz > z && pz < z1);
    if (tam) { const a = V(x, z), b = V(x1, z), c = V(x1, z1), d = V(x, z1); ucg(a, b, c); ucg(a, c, d); continue; }
    const k = dikdortgeneKirp(poli, x, z, x1, z1);
    if (k.length < 3) continue;
    let alan = 0; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; alan += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(alan) < 1e-4) continue;
    const vs = k.map(([px, pz]) => V(px, pz));
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(k.map(([px, pz]) => new THREE.Vector2(px, pz)), [])) ucg(vs[i], vs[j], vs[l]);
  }
}

// ---------------- dokular (tuval) ----------------
function rastgele(tohum) { let s = tohum >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const tuval = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function doku(c, maxAniso) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const rgb = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
// sarılan (döşenebilir) dolu dikdörtgen: kenardan taşanı karşı kenara da çizer
function sarDik(x, W, H, px, py, w, h, r = 0) {
  for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
    const a = px + ox, b = py + oy; if (a > W || b > H || a + w < 0 || b + h < 0) continue;
    if (r > 0) { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); } else x.fillRect(a, b, w, h);
  }
}
// moloz/yarı kesme taş duvar: açık harç, satır satır düzensiz taşlar; satır yükseklikleri ve satır içi taş enleri karoya tam
// bölünür (dikişsiz döşenir). Taş başına hafif ton ve doku, üstte ışık, altta gölge kenarı (3 m'lik karo)
function tasDuvarDoku(maxAniso, N) {
  const [c, x] = tuval(N), r = rastgele(91), ppm = N / 3;
  x.fillStyle = '#d3ccbf'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < N * 8; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '120,110,96' : '240,236,228'},0.18)`; x.fillRect(r() * N, r() * N, 1.5, 1.5); }
  const hs = []; let top = 0; while (top < 3) { const h = 0.2 + r() * 0.16; hs.push(h); top += h; }
  const satH = hs.map((h) => (h / top) * N);
  let y = 0;
  for (const h of satH) {
    const ws = []; let wt = 0; while (wt < 3) { const w = 0.3 + r() * 0.42; ws.push(w); wt += w; }
    let xx = r() * N;
    for (const w0 of ws) {
      const w = (w0 / wt) * N, t = r(), k = 0.9 + r() * 0.14, g = 0.028 * ppm;
      const base = t < 0.18 ? [196, 176, 150] : t < 0.36 ? [184, 178, 168] : t < 0.75 ? [206, 196, 178] : [190, 180, 162];
      x.fillStyle = rgb(base[0] * k, base[1] * k, base[2] * k);
      sarDik(x, N, N, xx + g, y + g, w - 2 * g, h - 2 * g, ppm * 0.025);
      x.fillStyle = 'rgba(255,252,244,0.16)'; sarDik(x, N, N, xx + g * 1.6, y + g * 1.4, w - 3.2 * g, ppm * 0.025);
      x.fillStyle = 'rgba(70,58,44,0.14)'; sarDik(x, N, N, xx + g * 1.6, y + h - g - ppm * 0.03, w - 3.2 * g, ppm * 0.025);
      for (let q = 0; q < 22; q++) { x.fillStyle = r() < 0.5 ? 'rgba(90,78,64,0.12)' : 'rgba(255,250,240,0.1)'; sarDik(x, N, N, xx + g + r() * (w - 2 * g), y + g + r() * (h - 2 * g), 2, 1.5); }
      xx += w;
    }
    y += h;
  }
  return doku(c, maxAniso);
}
// gri kilit parke (2,4 m karo, 20 × 10 cm taş, şaşırtmalı)
function parkeDoku(maxAniso, N) {
  const [c, x] = tuval(N), r = rastgele(17), ppm = N / 2.4, tw = 0.2 * ppm, th = 0.1 * ppm;
  x.fillStyle = '#6d6c69'; x.fillRect(0, 0, N, N);
  const sat = Math.round(2.4 / 0.1), sut = Math.round(2.4 / 0.2);
  for (let j = 0; j < sat; j++) for (let i = 0; i < sut + 1; i++) {
    const px = i * tw + (j % 2) * tw / 2, py = j * th, t = r();
    const l = r() * 18, v = t < 0.06 ? [150 + l, 143 + l, 132 + l] : t < 0.14 ? [116 + l, 115 + l, 112 + l] : [136 + l, 135 + l, 131 + l];
    x.fillStyle = rgb(v[0], v[1], v[2]); sarDik(x, N, N, px + 1, py + 1, tw - 2, th - 2, 1.5);
    x.fillStyle = 'rgba(255,255,255,0.07)'; sarDik(x, N, N, px + 1.5, py + 1.5, tw - 3, 1.2);
    for (let q = 0; q < 6; q++) { x.fillStyle = r() < 0.5 ? 'rgba(40,40,40,0.12)' : 'rgba(255,255,255,0.08)'; sarDik(x, N, N, px + r() * tw, py + r() * th, 1.5, 1.5); }
  }
  // seyrek lekeler (yağ, toz)
  for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, ppm * (0.2 + r() * 0.4)); g.addColorStop(0, 'rgba(40,36,32,0.16)'); g.addColorStop(1, 'rgba(40,36,32,0)'); x.save(); x.translate(r() * N, r() * N); x.fillStyle = g; x.fillRect(-ppm, -ppm, 2 * ppm, 2 * ppm); x.restore(); }
  return doku(c, maxAniso);
}
// koyu kayrak (arduvaz) levhalar: 3,6 m karo, 60 × 40 cm civarı, şaşırtmalı, açık derz
function kayrakDoku(maxAniso, N) {
  const [c, x] = tuval(N), r = rastgele(23), ppm = N / 3.6;
  x.fillStyle = '#a4a29c'; x.fillRect(0, 0, N, N);
  const sh = 0.4 * ppm, nS = Math.round(3.6 / 0.4);
  for (let j = 0; j < nS; j++) {
    let xx = (j % 2) * 0.3 * ppm;
    const son = xx + N;
    while (xx < son - 1) {
      const w = Math.min(son - xx, ppm * (0.45 + r() * 0.35)), t = r(), g = 1.2;
      const l = r() * 14, v = t < 0.12 ? [86 + l, 88 + l, 90 + l] : t < 0.22 ? [112 + l, 112 + l, 110 + l] : [96 + l, 98 + l, 100 + l];
      x.fillStyle = rgb(v[0], v[1], v[2]); sarDik(x, N, N, xx + g, j * sh + g, w - 2 * g, sh - 2 * g);
      const gr = x.createLinearGradient(xx, j * sh, xx + w, j * sh + sh); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.07)');
      x.fillStyle = gr; sarDik(x, N, N, xx + g, j * sh + g, w - 2 * g, sh - 2 * g);
      for (let q = 0; q < 16; q++) { x.fillStyle = r() < 0.5 ? 'rgba(30,32,36,0.12)' : 'rgba(230,230,225,0.08)'; sarDik(x, N, N, xx + r() * w, j * sh + r() * sh, 2, 1); }
      xx += w;
    }
  }
  return doku(c, maxAniso);
}
// kaya: pürüz ve damar (5 m karo, gri tonlar; renk köşeden gelir)
function kayaDoku(maxAniso, N) {
  const [c, x] = tuval(N), img = x.createImageData(N, N), P = 7;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i / N) * P, v = (j / N) * P;
    let s = 0, g = 0.5, f = 1; for (let k = 0; k < 4; k++) { s += gurultu(u * f * 3, v * f * 3, 40 + k) * g; g *= 0.5; f *= 2; }
    const damar = Math.pow(1 - Math.abs(gurultu(u * 2.2, v * 5.5, 70) * 2 - 1), 8);
    let L = 0.72 + s * 0.38 - damar * 0.25; // (döşenebilir değil; sık ve küçük karoda dikiş seçilmiyor)
    L = Math.max(0, Math.min(1.1, L));
    const o = (j * N + i) * 4; img.data[o] = 255 * Math.min(1, L * 1.0); img.data[o + 1] = 255 * Math.min(1, L * 0.98); img.data[o + 2] = 255 * Math.min(1, L * 0.95); img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return doku(c, maxAniso);
}

// ---------------- kurulum ----------------
export function sarayCevreKur(zemin, { maxAniso = 4, mobil = false, yollar = [] } = {}) {
  const grup = new THREE.Group(); grup.name = 'saray_cevre';
  const yolY = (x, z) => zemin.yolYuzey?.y?.(x, z) ?? null;
  const yolda = (x, z) => !!zemin.yolUstunde?.(x, z);

  const T = {
    tas: tasDuvarDoku(maxAniso, mobil ? 256 : 512), parke: parkeDoku(maxAniso, mobil ? 256 : 512),
    kayrak: kayrakDoku(maxAniso, mobil ? 256 : 512), kaya: kayaDoku(maxAniso, mobil ? 128 : 256),
  };
  const S = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, ...o });
  const M = {
    tas: S({ map: T.tas, roughness: 0.92 }),
    kaya: S({ map: T.kaya, roughness: 0.95 }),
    parke: S({ map: T.parke, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -8 }),
    kayrak: S({ map: T.kayrak, roughness: 0.62 }),
    esya: S({ roughness: 0.72 }),
    isik: S({ roughness: 0.42, metalness: 0.05, emissive: RENK('#ffcc88'), emissiveIntensity: 0 }),
  };
  const A = { tas: new Ag(3), kaya: new Ag(5), parke: new Ag(2.4), kayrak: new Ag(3.6), esya: new Ag(1), isik: new Ag(1) };

  // renkler
  const R = {
    istinat: RENK('#f2ede4'), istinatUst: RENK('#fbf8f2'), bordur: RENK('#d4d1ca'), kesme: RENK('#fbeedb'), kesmeKoyu: RENK('#eadbc2'),
    beyaz: RENK('#f2efe8'), koyuCam: RENK('#26292b'), fenerCam: RENK('#efe6cc'), demir: RENK('#22252a'), demirAcik: RENK('#3b3f45'),
    ahsap: RENK('#8a5f3c'), ahsapKoyu: RENK('#4d3121'), cit: RENK('#6b4330'), citAcik: RENK('#7a4f38'), minder: RENK('#56595d'), minderAcik: RENK('#6d7075'),
    masa: RENK('#2a2725'), cay: RENK('#9b3412'), cayCam: RENK('#d9c9b6'), tabak: RENK('#f4f1ea'), kirmizi: RENK('#b3392b'),
    termosKapak: RENK('#c63b2f'), kiremit: RENK('#a8452f'), kiremitKoyu: RENK('#8a3624'), sac: RENK('#4a4d51'), saksi: RENK('#6b6a66'),
    govde: RENK('#6b5847'), yaprak: RENK('#7d9a3c'), yaprak2: RENK('#a7a447'), cizgi: new THREE.Color(2.4, 2.4, 2.3), toprak: RENK('#7a6a55'),
  };
  // sabit (yaya) kutusu: dünya uzayında segment A → B, kalınlık, kot aralığı
  const yayaKutu = (ax, az, bx, bz, kal, y0, y1) => {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.05) return;
    sabitAracEkle(grup, { x: (ax + bx) / 2, z: (az + bz) / 2, yon: Math.atan2(-(bz - az), bx - ax), kutu: { cx: 0, cz: 0, hx: L / 2, hz: kal / 2, ymin: y0, ymax: y1 } });
  };
  // araç engeli: dünya segmentleri (ızgara kovalı)
  const ENG_H = 8, engKova = new Map(), engAnah = (a, c) => (a + 4096) * 8192 + (c + 4096);
  const engelEkle = (ax, az, bx, bz, r) => {
    const s = [ax, az, bx, bz, r];
    for (let a = Math.floor((Math.min(ax, bx) - r) / ENG_H); a <= Math.floor((Math.max(ax, bx) + r) / ENG_H); a++)
      for (let c = Math.floor((Math.min(az, bz) - r) / ENG_H); c <= Math.floor((Math.max(az, bz) + r) / ENG_H); c++) {
        const k = engAnah(a, c); let l = engKova.get(k); if (!l) engKova.set(k, (l = [])); l.push(s);
      }
  };

  // ===== 1) doğu meydanı: parke döşeme =====
  const meydanY = (x, z) => { const y = zemin.y(x, z) + MEYDAN_UST, r = yolY(x, z); return r !== null ? Math.max(y, r + 0.07) : y; };
  const parkeRenk = (x, z) => { const k = 0.9 + 0.12 * fbm(x / 14, z / 14, 5, 3); return new THREE.Color(k, k, k * 0.985); };
  yuzeyDoldur(A.parke, MEYDAN, mobil ? 4 : 2, meydanY, parkeRenk);

  // ===== 2) kaya adası =====
  const TEPE = [[68, 41, 3.6, 8], [80, 45, 2.8, 7.5], [95, 48, 1.8, 6], [64, 55, 2.2, 5], [75, 33, 2.0, 5.5], [88, 54, 1.4, 4]];
  const kayaY = (x, z) => {
    const d = kenarUzak(x, z, KAYA_ADA);
    let h = 0.7; for (const [tx, tz, th, tr] of TEPE) h += th * Math.exp(-((x - tx) ** 2 + (z - tz) ** 2) / (tr * tr));
    const kenar = yumusak(Math.min(1, Math.max(0, (d - 0.2) / 2.6)));
    const kaba = 0.7 + 0.6 * fbm(x / 8, z / 8, 11, 3);
    // katmanlı kaya: kademeli (taraçalı) yükselti + sırt gürültüsü çatlakları
    let k = kenar * h * kaba; const kat = 0.55; k = Math.floor(k / kat) * kat + yumusak((k / kat) % 1) * kat * 0.85 + (k % kat) * 0.15;
    const catlak = (sirtli(x / 2.6, z / 2.6, 21) - 0.55) * 1.3 + (gurultu(x / 0.9, z / 0.9, 31) - 0.5) * 0.4;
    return zemin.y(x, z) + MEYDAN_UST + 0.12 + k + Math.min(1, d / 1.2) * catlak * (0.45 + 0.55 * kenar) + 0.3 * Math.min(1, d / 0.6);
  };
  const kayaRenk = (x, z, n) => {
    const egim = Math.sqrt(Math.max(0, 1 - n[1] * n[1])), lek = fbm(x / 6, z / 6, 51, 3), cat = sirtli(x / 2.6, z / 2.6, 21);
    const kaya = RENK('#b2a796').lerp(RENK('#957d66'), lek * 0.5).lerp(RENK('#b9b2a5'), Math.max(0, gurultu(x / 3, z / 3, 41) - 0.6) * 1.5)
      .multiplyScalar(0.72 + 0.42 * Math.pow(cat, 1.5));
    const ot = RENK('#9a8f5c').lerp(RENK('#6f6c44'), gurultu(x / 2.5, z / 2.5, 61));
    const otOran = Math.max(0, Math.min(1, (0.42 - egim) * 3)) * Math.max(0, fbm(x / 5, z / 5, 71, 2) * 1.6 - 0.45);
    return kaya.lerp(ot, Math.min(0.9, otOran));
  };
  yuzeyDoldur(A.kaya, KAYA_ADA, mobil ? 1.5 : 0.75, kayaY, kayaRenk, null, true);
  // ada üstünde ve kenarında iri kaya blokları (bozulmuş yirmi yüzlü)
  {
    const ico = new THREE.IcosahedronGeometry(1, 1), p = ico.attributes.position, r = rastgele(7);
    for (let k = 0; k < (mobil ? 12 : 26); k++) {
      let x, z, d; let deneme = 0;
      do { x = 57 + r() * 55; z = 24 + r() * 41; d = icindePoli(x, z, KAYA_ADA) ? kenarUzak(x, z, KAYA_ADA) : -1; } while ((d < 1.2 || d > 9) && ++deneme < 40);
      if (d < 0) continue;
      const s = 0.6 + r() * 1.7, sy = s * (0.45 + r() * 0.35), yaw = r() * 6.28, y0 = kayaY(x, z) - sy * 0.4;
      const f = cerceve(x, y0, z, yaw), Q = [];
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), b = 0.75 + 0.5 * gurultu(vx * 2 + k * 7, vz * 2 + vy * 3, 81 + k);
        Q.push(f(vx * s * b * (1 + r() * 0.0), vy * sy * b, vz * s * 0.85 * b));
      }
      const renk = RENK('#a1957f').lerp(RENK('#857260'), r() * 0.6).multiplyScalar(0.8 + r() * 0.3);
      for (let i = 0; i < p.count; i += 3) { const a = Q[i], b = Q[i + 1], c = Q[i + 2]; A.kaya.yuz(a, b, c, c, renk, [x, y0 + sy * 0.2, z]); }
    }
  }
  // adanın granit bordürü
  const bordur = (poli, y0F, yUst, kal = 0.26, renk = R.bordur, adim = 1.5) => {
    for (let i = 0; i < poli.length; i++) {
      const [ax, az] = poli[i], [bx, bz] = poli[(i + 1) % poli.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / adim));
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let k = 0; k < n; k++) {
        const x0 = ax + tx * (L * k / n), z0 = az + tz * (L * k / n), x1 = ax + tx * (L * (k + 1) / n), z1 = az + tz * (L * (k + 1) / n);
        const y0 = Math.min(y0F(x0, z0), y0F(x1, z1)) - 0.25, y1 = Math.max(y0F(x0, z0), y0F(x1, z1)) + yUst;
        const f = cerceve((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(tx, tz));
        A.tas.kutu(f, -kal / 2, y0, -L / n / 2 - 0.01, kal / 2, y1, L / n / 2 + 0.01, renk, { ustRenk: renk });
      }
    }
  };
  bordur(KAYA_ADA, meydanY, 0.16);

  // ===== 3) kenarlar: meydan çevresi (yamaç tarafında istinat, aşağıda korkuluk, düzde bordür) =====
  // duvar koşusu: [{x, z, nx, nz (dışa), y0, y1}] → ön yüz, arka yüz, üst taş (biraz taşkın, açık renk)
  const duvarKos = (k, kal, renk, ustRenk, { yaya = true, arac = true, yayaUst = null } = {}) => {
    if (k.length < 2) return;
    for (let i = 1; i < k.length; i++) {
      const a = k[i - 1], b = k[i];
      const ia = [a.x, a.z], ib = [b.x, b.z], oa = [a.x + a.nx * kal, a.z + a.nz * kal], ob = [b.x + b.nx * kal, b.z + b.nz * kal];
      const m = [(a.x + b.x) / 2 + (a.nx + b.nx) * kal / 4, (a.y0 + a.y1 + b.y0 + b.y1) / 4, (a.z + b.z) / 2 + (a.nz + b.nz) * kal / 4];
      A.tas.bant(ia[0], ia[1], a.y0, a.y1 - 0.12, ib[0], ib[1], b.y0, b.y1 - 0.12, renk, m);
      A.tas.bant(oa[0], oa[1], a.y0, a.y1 - 0.12, ob[0], ob[1], b.y0, b.y1 - 0.12, renk, m);
      // üst taş: iki yana 4 cm taşkın
      const e = 0.04, ua = [ia[0] - a.nx * e, ia[1] - a.nz * e], ub = [ib[0] - b.nx * e, ib[1] - b.nz * e], va = [oa[0] + a.nx * e, oa[1] + a.nz * e], vb = [ob[0] + b.nx * e, ob[1] + b.nz * e];
      const tm = [m[0], (a.y1 + b.y1) / 2 - 0.06, m[2]];
      A.tas.yuz([ua[0], a.y1, ua[1]], [ub[0], b.y1, ub[1]], [vb[0], b.y1, vb[1]], [va[0], a.y1, va[1]], ustRenk, [tm[0], tm[1] - 1, tm[2]]);
      A.tas.bant(ua[0], ua[1], a.y1 - 0.12, a.y1, ub[0], ub[1], b.y1 - 0.12, b.y1, ustRenk, tm);
      A.tas.bant(va[0], va[1], a.y1 - 0.12, a.y1, vb[0], vb[1], b.y1 - 0.12, b.y1, ustRenk, tm);
      if (i === 1) A.tas.bant(ia[0], ia[1], a.y0, a.y1, oa[0], oa[1], a.y0, a.y1, renk, [m[0] + (b.x - a.x), m[1], m[2] + (b.z - a.z)]);
      if (i === k.length - 1) A.tas.bant(ib[0], ib[1], b.y0, b.y1, ob[0], ob[1], b.y0, b.y1, renk, [m[0] - (b.x - a.x), m[1], m[2] - (b.z - a.z)]);
      const cx0 = (ia[0] + oa[0]) / 2, cz0 = (ia[1] + oa[1]) / 2, cx1 = (ib[0] + ob[0]) / 2, cz1 = (ib[1] + ob[1]) / 2;
      if (yaya) yayaKutu(cx0, cz0, cx1, cz1, kal + 0.04, Math.min(a.y0, b.y0) - 1, (yayaUst ?? Math.min(a.y1, b.y1)));
      if (arac) engelEkle(cx0, cz0, cx1, cz1, kal / 2 + 0.15);
    }
  };
  // poligon kenarı (saat yönü bağımsız): dış normal, örnekleme; tur(n) → 'istinat' | 'korkuluk' | 'bordur' | null
  const poliKenar = (poli, adim, f) => {
    let alan = 0; for (let i = 0; i < poli.length; i++) { const a = poli[i], b = poli[(i + 1) % poli.length]; alan += a[0] * b[1] - b[0] * a[1]; }
    const yon = alan > 0 ? 1 : -1; // x doğu, z güney: alan > 0 → saat yönü (yukarıdan)
    const nok = [];
    for (let i = 0; i < poli.length; i++) {
      const [ax, az] = poli[i], [bx, bz] = poli[(i + 1) % poli.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / adim));
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * yon, nz = tx * yon;
      for (let k = 0; k <= n; k++) { if (k === n && i < poli.length - 1) continue; nok.push({ x: ax + tx * L * k / n, z: az + tz * L * k / n, nx, nz, kose: k === 0 || k === n }); }
    }
    // dış normal testi: biraz dışarısı çokgenin dışında olmalı
    const t = nok[Math.floor(nok.length / 3)];
    if (icindePoli(t.x + t.nx * 0.5, t.z + t.nz * 0.5, poli)) for (const q of nok) { q.nx = -q.nx; q.nz = -q.nz; }
    return f(nok);
  };
  const kosula = (nok, tip, kal, renk, ust, o) => { // ardışık aynı tipteki noktaları koşuya böl
    let kos = [];
    const bitir = () => { if (kos.length >= 2) duvarKos(kos, kal, renk, ust, o); kos = []; };
    for (const q of nok) { if (q.tip === tip) kos.push(q); else bitir(); }
    bitir();
  };
  poliKenar(MEYDAN, 1.6, (nok) => {
    for (const q of nok) {
      const yi = meydanY(q.x, q.z), yd = zemin.y(q.x + q.nx * 2.5, q.z + q.nz * 2.5);
      if (yolda(q.x + q.nx * 0.6, q.z + q.nz * 0.6) || yolda(q.x - q.nx * 0.3, q.z - q.nz * 0.3)) { q.tip = null; continue; }
      const guney = q.z > 64 && q.x > 74 && q.x < 121 && q.nz > 0.5; // uydudaki uzun gölgeli duvar
      if (yd > yi + 0.45 || guney) { q.tip = 'istinat'; q.y0 = yi - 0.25; q.y1 = Math.max(guney ? yi + 1.5 : 0, Math.min(yi + 3.4, yd + 0.35)); }
      else if (yd < yi - 0.7) { q.tip = 'korkuluk'; q.y0 = zemin.y(q.x + q.nx * 0.4, q.z + q.nz * 0.4) - 0.5; q.y1 = yi + 0.62; }
      else { q.tip = 'bordur'; q.y0 = Math.min(yi, zemin.y(q.x + q.nx * 0.3, q.z + q.nz * 0.3)) - 0.35; q.y1 = yi + 0.14; }
    }
    // üst kotu komşularla yumuşat (taş sıraları basamaksız aksın)
    for (let k = 0; k < 2; k++) for (let i = 1; i < nok.length - 1; i++) if (nok[i].tip && nok[i - 1].tip === nok[i].tip && nok[i + 1].tip === nok[i].tip) nok[i].y1 = (nok[i - 1].y1 + 2 * nok[i].y1 + nok[i + 1].y1) / 4;
    kosula(nok, 'istinat', 0.5, R.istinat, R.istinatUst, {});
    kosula(nok, 'korkuluk', 0.34, R.istinat, R.istinatUst, {});
    kosula(nok, 'bordur', 0.26, R.bordur, R.bordur, { yaya: false, arac: false });
  });

  // ===== 4) park yeri çizgileri (arabaları yerler.js koyar) =====
  for (let i = 0; i < PARK_YERLERI.length; i++) {
    const p = PARK_YERLERI[i], q = PARK_YERLERI[i + 1], sonuncu = !q || Math.hypot(q.dip[0] - p.dip[0], q.dip[1] - p.dip[1]) > 3;
    const fx = Math.sin(p.yon), fz = Math.cos(p.yon);
    for (const yan of sonuncu ? [-1.3, 1.3] : [-1.3]) {
      const cx = p.x + p.tx * yan, cz = p.z + p.tz * yan, w = 0.06, L = 2.45;
      const Q = [[-w, -L], [w, -L], [w, L], [-w, L]].map(([a, b]) => { const x = cx + p.tx * a + fx * b, z = cz + p.tz * a + fz * b; return [x, meydanY(x, z) + 0.012, z]; });
      A.parke.yuz(Q[0], Q[1], Q[2], Q[3], R.cizgi, [cx, -1e4, cz]);
    }
  }

  // ===== 5) saraya çıkan taş yol (OSM 'tas') parke şeridi; çevre yollarında istinat duvarları, korkuluklar, fenerler =====
  const fenerler = [];
  const MERKEZ = [95, 110], MENZIL = 330;
  const terasKutu = kutuSinir(KAFE.terasDunya, 4);
  const yakinYollar = yollar.filter((y) => { if (!y?.p?.length) return false; for (let i = 0; i < y.p.length; i += 2) if (Math.hypot(y.p[i] - MERKEZ[0], y.p[i + 1] - MERKEZ[1]) < MENZIL + 20) return true; return false; });
  for (const y of yakinYollar) {
    if (y.s === 'toprak' || y.s === 'yaya' || y.k) continue;
    // 2,5 m'de bir yeniden örnekle
    const P = [];
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 2.5));
      for (let k = i === 2 ? 0 : 1; k <= n; k++) P.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
    }
    if (P.length < 3) continue;
    const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tas = y.s === 'tas';
    // taş yol: parke şerit (meydanın dışında kalan kısmı)
    if (tas) { // enine 3 köşe (yol sırtını izler), her köşe yol yüzeyinin 4 cm üstünde
      const w = y.g / 2 - 0.08, up = [0, 1, 0];
      const q = (x, z) => { const r = yolY(x, z); return [x, (r ?? zemin.y(x, z) + 0.44) + 0.04, z]; };
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i];
        if (icindePoli(ax, az, MEYDAN) && icindePoli(bx, bz, MEYDAN)) continue;
        const nA = normalAt(P, i - 1), nB = normalAt(P, i), ca = parkeRenk(ax, az), cb = parkeRenk(bx, bz);
        const sA = [w, 0, -w].map((d) => q(ax + nA[0] * d, az + nA[1] * d)), sB = [w, 0, -w].map((d) => q(bx + nB[0] * d, bz + nB[1] * d));
        for (let k = 0; k < 2; k++) {
          const a1 = sA[k], a2 = sA[k + 1], b1 = sB[k], b2 = sB[k + 1];
          A.parke.yuz(a1, b1, b2, a2, ca, [(ax + bx) / 2, -1e4, (az + bz) / 2], { na: up, nb: up, nc: up, ca, cb, cc: cb });
        }
      }
    }
    // duvarlar: her iki yan
    for (const yan of [1, -1]) {
      const nok = [];
      for (let i = 0; i < P.length; i++) {
        const [px, pz] = P[i], n = normalAt(P, i), q = { x: 0, z: 0, nx: n[0] * yan, nz: n[1] * yan, tip: null };
        if (Math.hypot(px - MERKEZ[0], pz - MERKEZ[1]) > MENZIL) { nok.push(q); continue; }
        // dönemeç keskinse (firkete içi) duvar yok
        const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)];
        const d1 = Math.atan2(px - a[0], pz - a[1]), d2 = Math.atan2(b[0] - px, b[1] - pz);
        if (Math.abs(Math.atan2(Math.sin(d2 - d1), Math.cos(d2 - d1))) > 0.55) { nok.push(q); continue; }
        const yr = yolY(px, pz) ?? zemin.y(px, pz) + 0.4, kenar = y.g / 2;
        const yd = zemin.y(px + q.nx * (kenar + 2.5), pz + q.nz * (kenar + 2.5));
        const dy = yd - yr;
        const d = dy > 0 ? kenar + 0.5 : kenar + 0.3;
        q.x = px + q.nx * d; q.z = pz + q.nz * d;
        if (icindePoli(q.x, q.z, MEYDAN) || kenarUzak(q.x, q.z, MEYDAN) < 1.5 || (kutuda(terasKutu, q.x, q.z) && (icindePoli(q.x, q.z, KAFE.terasDunya) || kenarUzak(q.x, q.z, KAFE.terasDunya) < 2.5))) { nok.push(q); continue; }
        if (yolda(q.x, q.z) || yolda(q.x + q.nx * 0.6, q.z + q.nz * 0.6)) { nok.push(q); continue; }
        if (icindePoli(q.x, q.z, UST_OTOPARK) || kenarUzak(q.x, q.z, UST_OTOPARK) < 1.5) { nok.push(q); continue; }
        if (dy > 0.5) { q.tip = 'istinat'; q.y0 = yr - 0.4; q.y1 = yr + Math.min(3.2, Math.max(1.0, dy + 0.45)); }
        else if (dy < -0.9) { q.tip = 'korkuluk'; q.y0 = zemin.y(q.x + q.nx * 0.3, q.z + q.nz * 0.3) - 0.5; q.y1 = yr + 0.6; }
        nok.push(q);
      }
      // tek kalan boşlukları doldur, kısa koşuları at, yumuşat
      for (let i = 1; i < nok.length - 1; i++) if (!nok[i].tip && nok[i - 1].tip && nok[i - 1].tip === nok[i + 1].tip && nok[i].x) { const o = nok[i]; o.tip = nok[i - 1].tip; o.y0 = (nok[i - 1].y0 + nok[i + 1].y0) / 2; o.y1 = (nok[i - 1].y1 + nok[i + 1].y1) / 2; }
      let bas = 0;
      for (let i = 0; i <= nok.length; i++) if (i === nok.length || nok[i].tip !== nok[bas].tip) { if (nok[bas].tip && i - bas < 3) for (let k = bas; k < i; k++) nok[k].tip = null; bas = i; }
      for (let k = 0; k < 2; k++) for (let i = 1; i < nok.length - 1; i++) if (nok[i].tip && nok[i - 1].tip === nok[i].tip && nok[i + 1].tip === nok[i].tip) nok[i].y1 = (nok[i - 1].y1 + 2 * nok[i].y1 + nok[i + 1].y1) / 4;
      kosula(nok, 'istinat', 0.5, R.istinat, R.istinatUst, {});
      kosula(nok, 'korkuluk', 0.32, R.istinat, R.istinatUst, {});
    }
    // fenerler: yol boyunca 34 m'de bir, sol kenarda (duvarın önünde)
    for (let k = 1, i = 0; i < P.length; i++) {
      const [px, pz] = P[i];
      if (s[i] < k * 34) continue;
      k = Math.floor(s[i] / 34) + 1;
      if (Math.hypot(px - MERKEZ[0], pz - MERKEZ[1]) > (tas ? 300 : 240)) continue;
      const n = normalAt(P, i), d = y.g / 2 + 0.1, fx = px + n[0] * d, fz = pz + n[1] * d;
      if (icindePoli(fx, fz, MEYDAN) || kenarUzak(fx, fz, MEYDAN) < 2 || yolda(fx + n[0] * 0.4, fz + n[1] * 0.4)) continue;
      fenerler.push([fx, zemin.y(fx, fz), fz]);
    }
  }
  // meydanın fenerleri: kaya adasının köşelerinde ve gişe yanında
  for (const i of [0, 3, 5, 8, 11]) { const [x, z] = KAYA_ADA[i]; const c = kutuMerkez(KAYA_ADA); const L = Math.hypot(x - c[0], z - c[1]); const fx = x + (x - c[0]) / L * 0.9, fz = z + (z - c[1]) / L * 0.9; fenerler.push([fx, meydanY(fx, fz), fz]); }

  // ===== 6) fenerler (dökme demir direk + dört camlı fener) =====
  for (const [x, y, z] of fenerler) {
    const f = cerceve(x, y, z, 0), e = A.esya;
    e.silindir(f, 0, 0, 0.17, 0.15, -0.3, 0.12, 8, R.demir);
    e.silindir(f, 0, 0, 0.13, 0.08, 0.12, 0.55, 8, R.demir);
    e.silindir(f, 0, 0, 0.055, 0.045, 0.55, 3.35, 8, R.demir, { ust: false });
    e.silindir(f, 0, 0, 0.09, 0.09, 1.1, 1.2, 8, R.demirAcik);
    e.silindir(f, 0, 0, 0.12, 0.07, 3.3, 3.45, 8, R.demir);
    e.kutu(f, -0.17, 3.45, -0.17, 0.17, 3.5, 0.17, R.demir);
    for (const [a, b] of [[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]]) e.kutu(f, a - 0.02, 3.5, b - 0.02, a + 0.02, 3.95, b + 0.02, R.demir);
    A.isik.kutu(f, -0.135, 3.52, -0.135, 0.135, 3.93, 0.135, R.fenerCam, { ust: false });
    e.silindir(f, 0, 0, 0.24, 0.02, 3.95, 4.2, 4, R.demir, { alt: true });
    e.silindir(f, 0, 0, 0.03, 0.03, 4.2, 4.32, 6, R.demir);
    yayaKutu(x - 0.15, z, x + 0.15, z, 0.3, y - 1, y + 3);
    engelEkle(x, z, x, z, 0.2);
  }

  // ===== 7) gişe kulübesi (taş duvar, kırmızı kiremit kırma çatı, cam gişe penceresi) =====
  {
    const gy = Math.max(...giseKoseler().map(([x, z]) => meydanY(x, z))) + 0.05, f = cerceve(GISE.x, gy, GISE.z, GISE.yon), w = GISE.en / 2, d = GISE.der / 2;
    A.tas.kutu(f, -w, -0.8, -d, w, 2.75, d, R.kesme, { ustRenk: R.kesmeKoyu });
    A.tas.kutu(f, -w - 0.08, -0.8, -d - 0.08, w + 0.08, 0.15, d + 0.08, R.istinat);
    A.isik.kutu(f, -0.9, 1.0, d, 0.9, 2.05, d + 0.04, R.koyuCam);
    A.tas.kutu(f, -1.05, 0.88, d, 1.05, 1.0, d + 0.3, R.kesmeKoyu);
    A.isik.kutu(f, w, 0.2, -0.45, w + 0.04, 2.15, 0.45, R.koyuCam);
    catiKur(A.esya, f, -w - 0.35, -d - 0.35, w + 0.35, d + 0.35, 2.75, 1.0, R.kiremit, R.kiremitKoyu);
  }

  // ===== 7b) Müze Cafe: tek katlı kesme taş, otoparka ve saraya bakan pencereler, koyu düz dam ve alçak parapet =====
  {
    let y0 = Infinity, y1 = -Infinity; for (const [x, z] of MUZE) { const h = zemin.y(x, z); y0 = Math.min(y0, h); y1 = Math.max(y1, h); }
    const YB = y1 + 0.15, H = 3.5, c = kutuMerkez(MUZE), m = [c[0], YB + 1, c[1]];
    for (let i = 0; i < MUZE.length; i++) {
      const [ax, az] = MUZE[i], [bx, bz] = MUZE[(i + 1) % MUZE.length], L = Math.hypot(bx - ax, bz - az);
      A.tas.bant(ax, az, y0 - 0.6, YB + H + 0.45, bx, bz, y0 - 0.6, YB + H + 0.45, R.kesme, m);
      const tx = (bx - ax) / L, tz = (bz - az) / L; let nx = -tz, nz = tx;
      if (icindePoli((ax + bx) / 2 + nx * 0.5, (az + bz) / 2 + nz * 0.5, MUZE)) { nx = -nx; nz = -nz; }
      const n = Math.floor((L - 1.5) / 3);
      for (let k = 0; k < n; k++) {
        const t = (L - (n - 1) * 3) / 2 + k * 3, ox = ax + tx * t + nx * 0.03, oz = az + tz * t + nz * 0.03, w = 0.7;
        A.isik.yuz([ox - tx * w, YB + 0.9, oz - tz * w], [ox + tx * w, YB + 0.9, oz + tz * w], [ox + tx * w, YB + 2.6, oz + tz * w], [ox - tx * w, YB + 2.6, oz - tz * w], R.koyuCam, [ox - nx, YB + 1.7, oz - nz]);
        const fs = cerceve(ox, 0, oz, Math.atan2(nx, nz));
        A.tas.kutu(fs, -w - 0.12, YB + 0.76, -0.03, w + 0.12, YB + 0.9, 0.12, R.kesmeKoyu);
        A.tas.kutu(fs, -w - 0.1, YB + 2.6, -0.03, w + 0.1, YB + 2.74, 0.08, R.kesmeKoyu);
      }
    }
    // dam: koyu, parapetin 0,45 m altında
    const tri = THREE.ShapeUtils.triangulateShape(MUZE.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [i, j, k] of tri) { const P3 = (q) => [MUZE[q][0], YB + H, MUZE[q][1]]; A.esya.yuz(P3(i), P3(j), P3(k), P3(k), R.sac, [c[0], YB, c[1]]); }
  }

  // ===== 8) Seyir Teras Kafe =====
  const eskiYuzey0 = zemin.yuzeyY; // bu modülün sarmasından önceki yüzey (yol dahil)
  const kafe = kafeKur();
  function kafeKur() {
    const KU = KAFE.u;
    const kd = (u, v) => kafeDunya(u, v);
    // teras kotu: köşkün dışında kalan terasın en yüksek arazisi + 10 cm (arazi döşemeden çıkmasın)
    let YT = -Infinity;
    for (let u = -16.5; u <= 15.8; u += 1) for (let v = -8.1; v <= 9.4; v += 1) {
      if (!icindePoli(u, v, KAFE.teras) || icindePoli(u, v, KAFE.bina)) continue;
      const [x, z] = kd(u, v); YT = Math.max(YT, zemin.y(x, z) + 0.1);
    }
    // yerel çerçeve: yerel x = −u, yerel z = v (dünya dönüşü yon); kutuları (u, v) ile vermek için
    const f0 = cerceve(KAFE.O[0], YT, KAFE.O[1], KAFE.yon);
    const F = (u, y, v) => f0(-u, y, v);
    const kb = (ag, u0, y0, v0, u1, y1, v1, renk, o) => ag.kutu((lx, ly, lz) => F(-lx, ly, lz), Math.min(-u0, -u1), y0, v0, Math.max(-u0, -u1), y1, v1, renk, o);
    const ks = (ag, u, v, r0, r1, y0, y1, n, renk, o) => ag.silindir((lx, ly, lz) => F(-lx, ly, lz), -u, v, r0, r1, y0, y1, n, renk, o);
    // kayrak döşeme (uv terasın eksenlerinde)
    const terasW = KAFE.terasDunya;
    const kUV = (q) => { const [u, v] = kafeYerel(q[0], q[2]); return [u / 3.6, v / 3.6]; };
    yuzeyDoldur(A.kayrak, terasW, 4, () => YT, (x, z) => { const k = 0.94 + 0.1 * fbm(x / 7, z / 7, 9, 2); return new THREE.Color(k, k, k); }, kUV);

    // teras kenarı: aşağıdan gelen taş duvar (alt katın cephesi), üstte taşkın kenar taşı; arazi yüksekse (arka) duvar yok
    const kenar = [];
    poliKenar(terasW, 1.2, (nok) => {
      for (const q of nok) {
        const [u, v] = kafeYerel(q.x, q.z);
        const giris = v < -6 && u > -9.5 && u < 2.4; // yoldan giriş (arka kenar)
        const bina = icindePoli(u + 0.0, v, KAFE.bina) || kenarUzak(u, v, KAFE.bina) < 0.6;
        const ya = zemin.y(q.x + q.nx * 0.6, q.z + q.nz * 0.6);
        q.u = u; q.v = v;
        if (giris || (bina && v < -1)) { q.tip = null; continue; }
        q.tip = 'duvar'; q.y0 = Math.min(ya, zemin.y(q.x, q.z)) - 0.5; q.y1 = YT + 0.12;
      }
      kosula(nok, 'duvar', 0.42, R.kesme, R.kesmeKoyu, { yayaUst: YT + 1.0 });
      kenar.push(...nok);
    });
    // alt katın pencereleri (duvar yeterince yüksekse): saraya bakan kenarlarda iki sıra
    for (let i = 0; i < kenar.length; i++) {
      const q = kenar[i]; if (q.tip !== 'duvar' || i % 3 !== 1 || q.kose) continue;
      const h = YT - zemin.y(q.x + q.nx * 0.6, q.z + q.nz * 0.6);
      const sira = [];
      if (h > 3.6) sira.push([YT - 3.3, YT - 1.3]);
      if (h > 6.8) sira.push([YT - 6.5, YT - 4.7]);
      const tx = -q.nz, tz = q.nx, w = 0.62;
      for (const [y0, y1] of sira) {
        const ox = q.x + q.nx * 0.44, oz = q.z + q.nz * 0.44;
        const a = [ox - tx * w, y0, oz - tz * w], b = [ox + tx * w, y0, oz + tz * w], c = [ox + tx * w, y1, oz + tz * w], d = [ox - tx * w, y1, oz - tz * w];
        A.isik.yuz(a, b, c, d, R.koyuCam, [q.x, (y0 + y1) / 2, q.z]);
        // taş söve (dört kenar) ve denizlik
        const fs = cerceve(ox, 0, oz, Math.atan2(q.nx, q.nz));
        A.tas.kutu(fs, -w - 0.14, y0 - 0.16, -0.02, w + 0.14, y0, 0.14, R.kesmeKoyu);
        A.tas.kutu(fs, -w - 0.12, y1, -0.02, w + 0.12, y1 + 0.16, 0.1, R.kesmeKoyu);
        A.tas.kutu(fs, -w - 0.12, y0, -0.02, -w, y1, 0.08, R.kesmeKoyu);
        A.tas.kutu(fs, w, y0, -0.02, w + 0.12, y1, 0.08, R.kesmeKoyu);
        // pencere kayıtları
        A.esya.kutu(fs, -0.03, y0, 0.0, 0.03, y1, 0.05, R.demirAcik);
        A.esya.kutu(fs, -w, (y0 + y1) / 2 + 0.25, 0.0, w, (y0 + y1) / 2 + 0.31, 0.05, R.demirAcik);
      }
    }
    // ahşap çit: duvarlı kenarlarda, kenar taşının 0,15 m içinde (dikmeler 1,8 m, aralıklı dikey tahtalar)
    {
      let kos = [];
      const bitir = () => {
        if (kos.length >= 2) {
          for (let i = 1; i < kos.length; i++) {
            const a = kos[i - 1], b = kos[i], ax = a.x - a.nx * 0.12, az = a.z - a.nz * 0.12, bx = b.x - b.nx * 0.12, bz = b.z - b.nz * 0.12;
            const L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
            const f = cerceve((ax + bx) / 2, YT + 0.12, (az + bz) / 2, Math.atan2(bx - ax, bz - az));
            // yatay kuşaklar (yerel z segment boyunca)
            A.esya.kutu(f, -0.035, 0.86, -L / 2, 0.035, 0.91, L / 2, R.citAcik);
            A.esya.kutu(f, -0.01 + 0.03, 0.66, -L / 2, 0.01 + 0.03, 0.72, L / 2, R.cit, { ust: false });
            A.esya.kutu(f, -0.01 + 0.03, 0.16, -L / 2, 0.01 + 0.03, 0.22, L / 2, R.cit, { ust: false });
            const ara = mobil ? 0.2 : 0.115;
            for (let t = -L / 2 + ara / 2; t < L / 2; t += ara) A.esya.kutu(f, -0.011, 0.06, t - 0.032, 0.011, 0.86, t + 0.032, renkKaydir(R.cit, karma(Math.round(t * 100), i, 3)));
            if (i % 2 === 1 || i === kos.length - 1) { A.esya.kutu(f, -0.045, 0, -L / 2 - 0.045, 0.045, 0.95, -L / 2 + 0.045, R.ahsapKoyu); }
          }
        }
        kos = [];
      };
      for (const q of kenar) { if (q.tip === 'duvar') kos.push(q); else bitir(); }
      bitir();
    }

    // köşk (arka doğu köşe): taş duvar, büyük pencereler terasa, koyu sac kırma çatı
    {
      const u0 = 2.2, u1 = 15.7, v0 = -6.75, v1 = -1.2, H = 3.3;
      let yAlt = YT; for (const [u, v] of KAFE.bina) { const [x, z] = kd(u, v); yAlt = Math.min(yAlt, zemin.y(x, z)); }
      // arka kenar terasın kenarına paralel değil: tabanı çokgenle (prizma) kur
      const taban = KAFE.bina.map(([u, v]) => kd(u, v)), m = [...kd((u0 + u1) / 2, (v0 + v1) / 2)];
      for (let i = 0; i < taban.length; i++) {
        const [ax, az] = taban[i], [bx, bz] = taban[(i + 1) % taban.length];
        A.tas.bant(ax, az, yAlt - 0.5, YT + H, bx, bz, yAlt - 0.5, YT + H, R.kesme, [m[0], YT, m[1]]);
      }
      // ön (terasa bakan, v = v1): pencereler ve kapı
      for (const [a, b, y0, y1] of [[3.2, 5.2, 0.9, 2.5], [6.0, 8.0, 0.9, 2.5], [10.4, 12.4, 0.9, 2.5], [13.0, 15.0, 0.9, 2.5], [8.6, 9.8, 0.02, 2.3]]) {
        kb(A.isik, a, y0, v1, b, y1, v1 + 0.05, R.koyuCam);
        kb(A.tas, a - 0.14, y1, v1, b + 0.14, y1 + 0.16, v1 + 0.12, R.kesmeKoyu);
        if (y0 > 0.1) kb(A.tas, a - 0.14, y0 - 0.12, v1, b + 0.14, y0, v1 + 0.16, R.kesmeKoyu);
        kb(A.esya, (a + b) / 2 - 0.03, y0, v1 + 0.04, (a + b) / 2 + 0.03, y1, v1 + 0.08, R.demirAcik);
      }
      // saçak bandı ve kırma çatı
      kb(A.tas, u0 - 0.1, H - 0.25, v0 - 0.1, u1 + 0.1, H, v1 + 0.1, R.kesmeKoyu, { ust: false });
      catiKur(A.esya, F, u0 - 0.45, v0 - 0.3, u1 + 0.45, v1 + 0.45, H, 1.05, R.sac, RENK('#3d4044'));
      // tente (terasa)
      kb(A.esya, u0 + 0.6, 2.75, v1 + 0.05, u1 - 0.6, 2.82, v1 + 1.6, RENK('#7a2e24'));
    }
    // büfe (batı köşe): taş, kırmızı kiremit kırma çatı, terasa (doğuya) bakan servis penceresi ve tezgah
    {
      const [u0, v0, u1, v1] = [-15.4, -1.6, -10.2, 3.8], H = 2.9;
      kb(A.tas, u0, -0.6, v0, u1, H, v1, R.kesme, { ustRenk: R.kesmeKoyu });
      kb(A.isik, u1, 0.95, -0.6, u1 + 0.05, 2.1, 2.8, R.koyuCam);
      kb(A.tas, u1, 0.85, -0.75, u1 + 0.38, 0.97, 2.95, R.kesmeKoyu);
      kb(A.isik, -14.2, 0.02, v1, -13.0, 2.2, v1 + 0.05, R.koyuCam);
      catiKur(A.esya, F, u0 - 0.38, v0 - 0.38, u1 + 0.38, v1 + 0.38, H, 1.15, R.kiremit, R.kiremitKoyu);
    }

    // oturma takımları: masa + kanepe (manzaraya bakar) + iki koltuk (masanın uçlarında), masada termos ve çay bardakları
    const takimlar = [];
    for (const u of [-7.2, -2.8, 1.6, 6.0, 10.4]) takimlar.push([u, 6.7]);
    for (const u of [-5.0, -0.6, 3.8, 8.2, 12.6]) takimlar.push([u, 2.5]);
    for (const u of [-8.0, -3.6]) takimlar.push([u, -2.6]);
    const r = rastgele(5);
    for (const [u, v] of takimlar) {
      const f = (lx, ly, lz) => F(u - lx, ly, v + lz); // yerel: +z manzaraya (v), +x = −u
      const e = A.esya;
      // masa
      e.kutu(f, -0.68, 0.69, -0.39, 0.68, 0.74, 0.39, R.masa);
      for (const [a, b] of [[-0.6, -0.31], [0.6, -0.31], [0.6, 0.31], [-0.6, 0.31]]) e.kutu(f, a - 0.03, 0, b - 0.03, a + 0.03, 0.69, b + 0.03, R.ahsapKoyu, { ust: false });
      // kanepe (masanın arkasında, manzaraya bakar)
      koltuk(e, (lx, ly, lz) => f(lx, ly, lz - 1.0), 1.45);
      // koltuklar (uçlarda, birbirine dönük, hafif manzaraya)
      for (const sx of [-1, 1]) { const c = Math.cos(sx * -1.35), s = Math.sin(sx * -1.35); koltuk(e, (lx, ly, lz) => f(sx * 1.12 + lx * c + lz * s, ly, 0.05 - lx * s + lz * c), 0.72); }
      // termos, şekerlik, bardaklar
      const tx = (r() - 0.5) * 0.5;
      e.silindir(f, tx, 0.05, 0.068, 0.064, 0.74, 0.98, mobil ? 8 : 12, R.beyaz);
      e.silindir(f, tx, 0.05, 0.05, 0.04, 0.98, 1.03, 8, R.termosKapak);
      e.kutu(f, tx + 0.06, 0.8, 0.035, tx + 0.1, 0.94, 0.065, R.beyaz);
      e.silindir(f, tx - 0.3 + r() * 0.1, -0.12, 0.045, 0.04, 0.74, 0.8, 8, R.tabak);
      const nb = mobil ? 2 : 2 + Math.floor(r() * 3);
      for (let b = 0; b < nb; b++) {
        const bx = -0.45 + b * 0.3 + r() * 0.08, bz = (b % 2 ? 0.18 : -0.16) + r() * 0.05;
        e.silindir(f, bx, bz, 0.06, 0.06, 0.74, 0.75, 10, b % 2 ? R.kirmizi : R.tabak);
        e.silindir(f, bx, bz, 0.02, 0.016, 0.75, 0.8, 8, R.cay);
        e.silindir(f, bx, bz, 0.016, 0.026, 0.8, 0.855, 8, R.cay);
        e.silindir(f, bx, bz, 0.026, 0.028, 0.855, 0.865, 8, R.cayCam, { ust: false });
      }
      // yaya: takımın kutusu
      const [c0x, c0z] = kd(u, v - 0.35);
      const L = 3.1, yon = Math.atan2(KU[0], KU[1]);
      yayaKutu(c0x - Math.sin(yon) * L / 2, c0z - Math.cos(yon) * L / 2, c0x + Math.sin(yon) * L / 2, c0z + Math.cos(yon) * L / 2, 1.9, YT - 1, YT + 1.0);
    }
    // genç ağaçlar (ön çit boyunca takımların arasında) ve saksılar
    for (const [u, v] of [[-9.6, 8.4], [-5.0, 8.4], [-0.6, 8.4], [3.8, 8.4], [8.2, 8.4], [12.6, 8.4], [-13.0, -5.6], [-11.5, 5.6]]) {
      const f = (lx, ly, lz) => F(u - lx, ly, v + lz), e = A.esya;
      e.kutu(f, -0.3, 0, -0.3, 0.3, 0.42, 0.3, R.saksi, { ustRenk: R.toprak });
      e.silindir(f, 0, 0, 0.055, 0.035, 0.42, 2.7, 6, R.govde, { ust: false });
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + u, rr = 0.45 + 0.2 * Math.sin(a * 3.1);
        const cx = Math.cos(a) * 0.32, cz = Math.sin(a) * 0.32, cy = 2.3 + (k % 2) * 0.45 + 0.15 * Math.sin(a);
        e.kutu(f, cx - 0.04, cy - 0.5, cz - 0.04, cx + 0.04, cy, cz + 0.04, R.govde);
        yaprakTop(e, f, cx, cy + 0.05, cz, rr, k % 2 ? R.yaprak : R.yaprak2, k + u * 3);
      }
      const [x, z] = kd(u, v);
      yayaKutu(x - 0.3, z, x + 0.3, z, 0.6, YT - 1, YT + 2);
    }
    // teras fenerleri
    for (const [u, v] of [[-8.0, 8.9], [13.4, 8.8], [-14.0, 5.0], [-13.4, -7.4], [1.6, -6.2]]) {
      const [x, z] = kd(u, v);
      const f = cerceve(x, YT + 0.12, z, 0), e = A.esya;
      e.silindir(f, 0, 0, 0.12, 0.1, 0, 0.3, 8, R.demir);
      e.silindir(f, 0, 0, 0.045, 0.04, 0.3, 2.55, 8, R.demir, { ust: false });
      e.kutu(f, -0.15, 2.55, -0.15, 0.15, 2.6, 0.15, R.demir);
      for (const [a, b] of [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]]) e.kutu(f, a - 0.018, 2.6, b - 0.018, a + 0.018, 2.98, b + 0.018, R.demir);
      A.isik.kutu(f, -0.115, 2.62, -0.115, 0.115, 2.96, 0.115, R.fenerCam, { ust: false });
      e.silindir(f, 0, 0, 0.21, 0.02, 2.98, 3.2, 4, R.demir, { alt: true });
    }
    // giriş rampası: yol kenarından terasın arka kenarına parke döşeli hafif eğim (yol ile teras arasındaki çukur dolar)
    const kenarV = (u) => { const [a, b] = [KAFE.teras[4], KAFE.teras[3]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
    const RV = -9.7, RU0 = -9.4, RU1 = 2.1;
    const rampaY = (u, v) => {
      const [xr, zr] = kd(u, RV), yr = eskiYuzey0(xr, zr), t = Math.max(0, Math.min(1, (v - RV) / (kenarV(u) - RV)));
      return yr + (YT - yr) * yumusak(t);
    };
    const rampa = [[RU0, RV], [RU1, RV], [RU1, kenarV(RU1)], [RU0, kenarV(RU0)]].map(([u, v]) => kd(u, v));
    yuzeyDoldur(A.parke, rampa, 0.7, (x, z) => { const [u, v] = kafeYerel(x, z); return rampaY(u, v) + 0.02; }, (x, z) => parkeRenk(x, z), kUV);
    for (const [u0, u1] of [[RU0 - 0.3, RU0], [RU1, RU1 + 0.3]]) for (let k = 0; k < 6; k++) { // yan bordürler
      const v0 = RV + (kenarV(u0) - RV) * k / 6, v1 = RV + (kenarV(u0) - RV) * (k + 1) / 6;
      kb(A.tas, u0, rampaY(u0, v0) - YT - 0.4, v0, u1, rampaY(u0, v1) - YT + 0.12, v1, R.bordur);
    }
    // araç terasa giremez
    return { YT, poli: terasW, kutu: kutuSinir(terasW), rampa, rampaY, rampaKutu: kutuSinir(rampa) };
  }

  // ===== ağlar =====
  const GOLGE = { tas: [true, true], kaya: [true, true], parke: [false, true], kayrak: [false, true], esya: [true, true], isik: [false, false] };
  for (const [ad, ag] of Object.entries(A)) {
    const g = ag.geometri(); if (!g) continue;
    const m = new THREE.Mesh(g, M[ad]); m.name = 'saray_cevre_' + ad;
    [m.castShadow, m.receiveShadow] = GOLGE[ad];
    grup.add(m);
  }
  grup.updateMatrixWorld(true);
  for (const c of grup.children) c.matrixAutoUpdate = false;

  // ===== yüzey ve engeller =====
  const mKutu = kutuSinir(MEYDAN, 0.5), aKutu = kutuSinir(KAYA_ADA, 0.5);
  const eskiYuzey = zemin.yuzeyY;
  zemin.yuzeyY = (x, z) => {
    let e = eskiYuzey(x, z);
    if (zemin.yolUstunde?.(x, z) === 'tas') e += 0.04; // taş yolun parkesi
    if (kutuda(kafe.kutu, x, z) && icindePoli(x, z, kafe.poli)) return kafe.YT;
    if (kutuda(kafe.rampaKutu, x, z) && icindePoli(x, z, kafe.rampa)) { const [u, v] = kafeYerel(x, z); return Math.max(e, kafe.rampaY(u, v) + 0.02); }
    if (!kutuda(mKutu, x, z)) return e;
    if (kutuda(aKutu, x, z) && icindePoli(x, z, KAYA_ADA)) return Math.max(e, kayaY(x, z));
    if (icindePoli(x, z, MEYDAN)) { const r = yolY(x, z); return Math.max(e, zemin.y(x, z) + MEYDAN_UST, r !== null ? r + 0.07 : -Infinity); }
    return e;
  };
  const eskiEngel = zemin.engelMi;
  zemin.engelMi = (x, z) => {
    if (kutuda(aKutu, x, z) && icindePoli(x, z, KAYA_ADA)) return true;
    if (kutuda(kafe.kutu, x, z) && icindePoli(x, z, kafe.poli)) return true;
    const l = engKova.get(engAnah(Math.floor(x / ENG_H), Math.floor(z / ENG_H)));
    if (l) for (const [ax, az, bx, bz, r] of l) {
      const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
      if (Math.hypot(ax + ex * t - x, az + ez * t - z) < r) return true;
    }
    return eskiEngel ? eskiEngel(x, z) : false;
  };

  let sonGece = -1;
  return {
    grup, kafe: { YT: kafe.YT, ...SARAY_CEVRE.kafe },
    guncelle(gece = 0) {
      const g = Math.round(gece * 20) / 20; if (g === sonGece) return; sonGece = g;
      M.isik.emissiveIntensity = 1.5 * g;
    },
  };
}

// ---- küçük parçalar ----
const renkKaydir = (c, t) => c.clone().multiplyScalar(0.86 + 0.28 * t);
function normalAt(P, i) { // polyline noktasında sol normal (x, z)
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  return [-dz / L, dx / L];
}
function kutuMerkez(p) { let x = 0, z = 0; for (const q of p) { x += q[0] / p.length; z += q[1] / p.length; } return [x, z]; }
// kırma çatı: yerel dikdörtgen (x0, z0)–(x1, z1), saçak kotu y, yükseklik h; mahya uzun kenar boyunca
function catiKur(ag, f, x0, z0, x1, z1, y, h, renk, renk2) {
  const wx = x1 - x0, wz = z1 - z0, m = f((x0 + x1) / 2, y + h / 3, (z0 + z1) / 2);
  const uzunX = wx >= wz, k = Math.min(wx, wz) / 2;
  const r1 = uzunX ? [x0 + k, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z0 + k];
  const r2 = uzunX ? [x1 - k, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z1 - k];
  const A = f(x0, y, z0), B = f(x1, y, z0), C = f(x1, y, z1), D = f(x0, y, z1), M1 = f(...r1), M2 = f(...r2);
  if (uzunX) { ag.yuz(A, B, M2, M1, renk, m); ag.yuz(C, D, M1, M2, renk, m); ag.yuz(D, A, M1, M1, renk2, m); ag.yuz(B, C, M2, M2, renk2, m); }
  else { ag.yuz(B, C, M2, M1, renk, m); ag.yuz(D, A, M1, M2, renk, m); ag.yuz(A, B, M1, M1, renk2, m); ag.yuz(C, D, M2, M2, renk2, m); }
  // saçak altı
  ag.yuz(A, D, C, B, renk2, [m[0], m[1] + 5, m[2]]);
}
// minderli ahşap koltuk/kanepe: genişlik w, ön +z, oturak 0,44 m
function koltuk(e, f, w) {
  const hw = w / 2, R_A = new THREE.Color('#8a5f3c'), R_K = new THREE.Color('#5a3a26'), R_M = new THREE.Color('#56595d'), R_M2 = new THREE.Color('#62666b');
  for (const sx of [-1, 1]) {
    const x = sx * (hw - 0.04);
    e.kutu(f, x - 0.035, 0, 0.22, x + 0.035, 0.62, 0.29, R_K);
    e.kutu(f, x - 0.035, 0, -0.33, x + 0.035, 0.62, -0.26, R_K);
    e.kutu(f, x - 0.045, 0.6, -0.35, x + 0.045, 0.65, 0.33, R_A);
    e.kutu(f, x - 0.02, 0.14, -0.28, x + 0.02, 0.2, 0.24, R_A);
  }
  e.kutu(f, -hw + 0.08, 0.3, -0.3, hw - 0.08, 0.36, 0.27, R_A);
  e.kutu(f, -hw + 0.08, 0.36, -0.27, hw - 0.08, 0.47, 0.26, R_M, { ustRenk: R_M2 });
  // sırt: çıtalar ve minder
  e.kutu(f, -hw + 0.04, 0.36, -0.37, hw - 0.04, 0.86, -0.32, R_A);
  e.kutu(f, -hw + 0.1, 0.47, -0.32, hw - 0.1, 0.82, -0.2, R_M2);
}
// yaprak öbeği: küçük bozulmuş yirmi yüzlü
const _ico = new THREE.IcosahedronGeometry(1, 0);
function yaprakTop(e, f, x, y, z, r, renk, tohum) {
  const p = _ico.attributes.position, Q = [];
  for (let i = 0; i < p.count; i++) { const b = 0.8 + 0.4 * gurultu(p.getX(i) * 3 + tohum, p.getZ(i) * 3 + p.getY(i), 91); Q.push(f(x + p.getX(i) * r * b, y + p.getY(i) * r * 0.8 * b, z + p.getZ(i) * r * b)); }
  const m = f(x, y, z);
  for (let i = 0; i < p.count; i += 3) e.yuz(Q[i], Q[i + 1], Q[i + 2], Q[i + 2], renk, m);
}
