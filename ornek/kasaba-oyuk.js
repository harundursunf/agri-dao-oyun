// Kasaba içinden geçen derenin yatağı: 16 m'lik kasaba ızgarasının tutamadığı dar kanal gerçekten oyulur.
// Kanal ızgaraya işlenmez; ızgarada kanalın kapladığı yer delinir, içine akış boyunca dizilmiş kesitlerden kurulan ayrı ağ oturur. Böylece kıyı çizgisi
// düzgün kalır (ızgarayı 1 m'ye inceltmek aynı iş için on kat üçgen isterdi). Yükseklik (araba, yaya, ot) çizilen üçgenlerin kendisinden okunur.
//   oyukKesit(hat, { kapali, mobil, engeller, duvarlar, kopruler }) → { K: kesitler, parca: [[ilk, son], …] }   kasaba verisi hazırken, dünya kurulmadan önce
//     hat: [[x, z, yarı en, sol duvarlı, sağ duvarlı], …] akış yönünde · kapali: [[[x, z], [x, z]], …] yolun altından geçen parçalar
//     engeller: [[x, z, pay], …] yaklaşılmayacak noktalar (ev cephesi, yol kenarı) · kopruler: [{ p, g }]: altında kıyı dik duvar olur
//   oyukBirlestir([oyukKesit(…), …]) → tek yatak takımı (kesitler art arda, kol: her derenin ilk ve son kesiti); bir gözde iki dere olsa da delik bir kez açılır
//   new KasabaOyuk(yakin, sehir.oyuk)   yakin.yukseklik'i kanal içinde kendi üçgenlerine çevirir; dizinDel(I) arazi dizininden delinen gözleri siler; agKur(...) ağları kurar
// Kesit: dudak, kenar, yamaç ortası, yamaç dibi, dip, … (dokuz nokta). Duvarlı yanda yamaç 15 cm'de dikilir, önüne taş duvarı kasaba-dere.js koyar.
import * as THREE from './lib/three.module.js';

const sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rast = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const gur = (v, t) => { const i = Math.floor(v), u = yum(0, 1, v - i); return rast(i, t) * (1 - u) + rast(i + 1, t) * u; };
export const DERIN = 1.55, DERIN_DUVAR = 2.05, EN_DERIN = 3.4; // kıyının üstünden dibe (m; ölçüsü yok, tahmin): toprak kıyı, taş duvarlı kıyı, en çok
const SU = 0.32, DUDAK = 0.4, DIK = 0.15, YAMAC = 2.25, EN_AZ = 0.5; // su derinliği, kenarın toprağın altına giren payı, duvarlı yanda yamacın eni, toprak yamacın eni, dibin bir yandaki en az eni
const TASMA = 0.35; // en ve kenar, akış boyunca metrede en çok bu kadar değişir (sivri köşe olmasın)

// ---------- plan: kesitlerin yeri, eni, duvarlı mı ----------
function egri(hat) { // noktalardan geçen yumuşak eğri (merkezcil Catmull-Rom), ~1 m aralık
  const R = [], n = hat.length, al = (i) => hat[sik(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const p1 = al(i), p2 = al(i + 1); let p0 = al(i - 1), p3 = al(i + 2); if (i === 0) p0 = [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]]; if (i === n - 2) p3 = [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const ar = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))), t1 = ar(p0, p1), t2 = t1 + ar(p1, p2), t3 = t2 + ar(p2, p3), m = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
    for (let k = 0; k < m; k++) {
      const u = k / m, t = t1 + (t2 - t1) * u, q = [0, 1].map((e) => { const kar = (a, b, ta, tb) => (a * (tb - t) + b * (t - ta)) / (tb - ta), a1 = kar(p0[e], p1[e], 0, t1), a2 = kar(p1[e], p2[e], t1, t2), a3 = kar(p2[e], p3[e], t2, t3), b1 = (a1 * (t2 - t) + a2 * t) / t2, b2 = (a2 * (t3 - t) + a3 * (t - t1)) / (t3 - t1); return (b1 * (t2 - t) + b2 * (t - t1)) / (t2 - t1); });
      R.push([q[0], q[1], p1[2] + (p2[2] - p1[2]) * u, (u < 0.5 ? p1 : p2)[3], (u < 0.5 ? p1 : p2)[4]]);
    }
  }
  R.push(al(n - 1)); return R;
}
export function oyukKesit(hat, { kapali = [], mobil = false, engeller = [], kopruler = [] } = {}) {
  const E = egri(hat), L = [0]; for (let i = 1; i < E.length; i++) L.push(L[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
  const n = Math.round(L.at(-1) / (mobil ? 6 : 4)), K = []; let j = 1;
  for (let i = 0; i <= n; i++) {
    const s = (L.at(-1) * i) / n; while (j < L.length - 1 && L[j] < s) j++; const a = E[j - 1], b = E[j], t = (s - L[j - 1]) / (L[j] - L[j - 1] || 1), w = Math.max(EN_AZ, a[2] + (b[2] - a[2]) * t);
    K.push({ s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yan: [{ w, duvar: !!(t < 0.5 ? a : b)[3] }, { w, duvar: !!(t < 0.5 ? a : b)[4] }], kapali: false, kopru: -1 }); // yan[0] sol, yan[1] sağ
  }
  const N = K.length, D = K[1].s, bul = (x, z) => { let e = 1e18, k = 0; for (let i = 0; i < N; i++) { const u = (K[i].x - x) ** 2 + (K[i].z - z) ** 2; if (u < e) { e = u; k = i; } } return k; };
  K.forEach((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(N - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; k.tx = (b.x - a.x) / l; k.tz = (b.z - a.z) / l; k.nx = -k.tz; k.nz = k.tx; }); // n: sağa
  for (const [a, b] of kapali) { const i = bul(...a), m = bul(...b); for (let k = i; k <= m; k++) K[k].kapali = true; }
  // köprünün altı: iki yan dik duvar (kenar ayak)
  kopruler.forEach(({ p, g }, no) => { for (const k of K) { if (k.kapali) continue; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = sik(((k.x - p[i - 2]) * dx + (k.z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(k.x - p[i - 2] - dx * t, k.z - p[i - 1] - dz * t) < g / 2 + D * 0.6) { k.kopru = no; k.yan[0].duvar = k.yan[1].duvar = true; } } } });
  // en geniş kenar: ev ve yol payı, kıvrımın içinde kesitler birbirini kesmesin
  for (const k of K) for (const y of k.yan) y.sinir = 60;
  const H = 24, kova = new Map(); K.forEach((k, i) => { const h = Math.floor(k.x / H) * 65536 + Math.floor(k.z / H), l = kova.get(h); if (l) l.push(i); else kova.set(h, [i]); });
  const [A0, A1, B0, B1] = K.reduce((t, k) => { const a = Math.floor(k.x / H), b = Math.floor(k.z / H); return [Math.min(t[0], a - 1), Math.max(t[1], a + 1), Math.min(t[2], b - 1), Math.max(t[3], b + 1)]; }, [1e9, -1e9, 1e9, -1e9]); // derenin gözleri: dışındaki engel hiç aranmaz
  for (const [x, z, pay] of engeller) {
    let e = 1e18, m = -1; const a = Math.floor(x / H), b = Math.floor(z / H); if (a < A0 || a > A1 || b < B0 || b > B1) continue; for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) for (const i of kova.get(p * 65536 + q) ?? []) { const u = (K[i].x - x) ** 2 + (K[i].z - z) ** 2; if (u < e) { e = u; m = i; } } if (m < 0) continue;
    for (const i of [m - 1, m, m + 1]) { const k = K[i]; if (!k || k.kapali) continue; const o = (x - k.x) * k.nx + (z - k.z) * k.nz, l = Math.abs((x - k.x) * k.tx + (z - k.z) * k.tz); if (l > D * 1.1) continue; const y = k.yan[o > 0 ? 1 : 0]; y.sinir = Math.min(y.sinir, Math.abs(o) - pay); }
  }
  for (let i = 1; i < N - 1; i++) { const a = K[i - 1], b = K[i + 1], don = a.tx * b.tz - a.tz * b.tx, ds = b.s - a.s, r = ds / Math.max(1e-6, Math.abs(Math.asin(sik(don, -1, 1)))); const ic = K[i].yan[don > 0 ? 1 : 0]; ic.sinir = Math.min(ic.sinir, r * 0.78); } // don > 0: sağa döner, iç yan sağ
  for (const e of [0, 1]) {
    for (const k of K) { const y = k.yan[e]; y.dar = y.sinir < y.w + 1; if (y.dar) y.duvar = true; y.w = Math.max(EN_AZ, Math.min(y.w, y.sinir - DIK)); }
    const kis = (al, yaz) => { for (let i = 1; i < N; i++) yaz(K[i].yan[e], Math.min(al(K[i].yan[e]), al(K[i - 1].yan[e]) + TASMA * D)); for (let i = N - 2; i >= 0; i--) yaz(K[i].yan[e], Math.min(al(K[i].yan[e]), al(K[i + 1].yan[e]) + TASMA * D)); };
    kis((y) => y.w, (y, v) => { y.w = v; });
    for (const k of K) { const y = k.yan[e]; y.u = y.duvar ? y.w + DIK : Math.min(y.sinir, y.w + YAMAC + 0.9 * (gur(k.s / 11, 3 + e) - 0.4)); }
    kis((y) => y.u, (y, v) => { y.u = Math.max(y.w + DIK, v); });
  }
  const parca = []; for (let i = 0; i < N; i++) if (!K[i].kapali) { if (!parca.length || parca.at(-1)[1] !== i - 1) parca.push([i, i]); else parca.at(-1)[1] = i; }
  K[0].uc = 'bas'; K[N - 1].uc = 'son'; return { K, parca, D, kol: [[0, N - 1]] };
}
export function oyukBirlestir(L) {
  if (L.length === 1) return L[0]; const K = [], parca = [], kol = []; let s = 0; // s dereden dereye sürer: taş dizisi ve gürültü her derede başka
  for (const o of L) { const n = K.length; for (const k of o.K) { k.s += s; K.push(k); } for (const [a, b] of o.parca) parca.push([a + n, b + n]); kol.push([n, K.length - 1]); s = K.at(-1).s + 40; }
  return { K, parca, D: Math.max(...L.map((o) => o.D)), kol };
}

// (x, z) → { k: en yakın kesit, i, e: yan, o: eksenden uzaklık, d: kanalın kenarından uzaklık (içeride eksi) }; kanaldan 24 m'den uzakta null. kapali: yolun altındaki parça da sayılsın mı
export function kanalBul({ K, D }) {
  const H = 32, kova = new Map(); K.forEach((k, i) => { for (let a = Math.floor((k.x - 26) / H); a <= Math.floor((k.x + 26) / H); a++) for (let b = Math.floor((k.z - 26) / H); b <= Math.floor((k.z + 26) / H); b++) { const h = a * 65536 + b, l = kova.get(h); if (l) l.push(i); else kova.set(h, [i]); } });
  return (x, z, kapali = false) => {
    const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (!l) return null; let en = 676, i = -1; for (const j of l) { const u = (K[j].x - x) ** 2 + (K[j].z - z) ** 2; if (u < en) { en = u; i = j; } } if (i < 0 || (K[i].kapali && !kapali)) return null;
    const k = K[i], a = (x - k.x) * k.tx + (z - k.z) * k.tz; if (Math.abs(a) > D * 1.5) return null; const o = (x - k.x) * k.nx + (z - k.z) * k.nz, e = o > 0 ? 1 : 0; return { k, i, e, o: Math.abs(o), d: Math.abs(o) - k.yan[e].u };
  };
}

// ---------- kesitlerin kotu, delik ve ağ ----------
const R_TABAN = new THREE.Color('#756b55'), R_ISLAK = new THREE.Color('#5b5341'), R_KURU = new THREE.Color('#a4977f'), R_YAMAC = new THREE.Color('#84694b'), R_YAMAC2 = new THREE.Color('#6c5440');
const SUT = 9, ORTA = 4; // kesitteki nokta sayısı; 1…7 deliğin içi, 0 ve 8 toprağın altına giren dudak
export class KasabaOyuk {
  constructor(yakin, { K, parca, D, kol = [[0, K.length - 1]] }) {
    Object.assign(this, { yakin, K, parca, D, kol }); const Y = (this.asilY = yakin.yukseklik.bind(yakin));
    for (const k of K) for (const [e, y] of k.yan.entries()) { const m = e ? 1 : -1; y.ky = Y(k.x + k.nx * y.u * m, k.z + k.nz * y.u * m); y.dy = Y(k.x + k.nx * (y.u + DUDAK) * m, k.z + k.nz * (y.u + DUDAK) * m) - 0.06; } // kenarın ve dudağın kotu: ızgaranın kendisi (dikiş yok)
    for (const [a, b] of kol) this.dipKur(K.slice(a, b + 1), Y);
    this.delikKur();
    yakin.yukseklik = (x, z) => { const i = Math.floor((x - yakin.x0) / yakin.dx), j = Math.floor((z - yakin.z0) / yakin.dz); if (i >= 0 && j >= 0 && i < yakin.nx - 1 && j < yakin.nz - 1 && this.goz[j * (yakin.nx - 1) + i]) { const y = this.y(x, z); if (y !== null) return y; } return Y(x, z); };
  }
  dipKur(K, Y) { // bir derenin dibi: iki kıyının alçağından derinlik kadar aşağıda, akış yönünde hiç yükselmez. Derinlik çarpanı k.derin (yoksa 1)
    const N = K.length;
    const al = K.map((k) => Math.min(k.yan[0].ky, k.yan[1].ky)), yay = (d, r) => d.map((_, i) => { let t = 0, n = 0; for (let j = Math.max(0, i - r); j <= Math.min(N - 1, i + r); j++) { t += d[j]; n++; } return t / n; });
    const s0 = K[0].s, boy = K[N - 1].s, uc = (s) => Math.min(yum(-6, 45, s - s0), yum(-4, 60, boy - s)), derin = yay(K.map((k) => (k.yan[0].duvar && k.yan[1].duvar ? DERIN_DUVAR : DERIN) * (k.derin ?? 1)), 4).map((d, i) => d * (0.16 + 0.84 * uc(K[i].s)));
    const B = []; K.forEach((k, i) => { B.push({ y: al[i] - derin[i], n: 1 }); while (B.length > 1 && B.at(-2).y < B.at(-1).y) { const b = B.pop(), a = B.at(-1); a.y = (a.y * a.n + b.y * b.n) / (a.n + b.n); a.n += b.n; } }); // hiç yükselmeyen en yakın çizgi
    let dip = B.flatMap((b) => Array(b.n).fill(b.y)); dip = dip.map((y, i) => (K[i].kapali ? y : Math.min(y, al[i] - 0.5 * derin[i]))); for (let i = 1; i < N; i++) dip[i] = Math.min(dip[i], dip[i - 1]);
    // tümsek (yükselti verisi ağaçları, damları da sayar) dibi çok derine düşürmesin: gerisindeki dip, 0,7 m derinlik kalana dek yükseltilir
    { let R = -Infinity; const Z = new Array(N); for (let i = N - 1; i >= 0; i--) { if (!K[i].kapali) R = Math.max(R, al[i] - EN_DERIN * (K[i].derin ?? 1)); Z[i] = Math.max(dip[i], R); } let ust = Infinity; for (let i = 0; i < N; i++) { if (!K[i].kapali) ust = Math.min(ust, Math.max(dip[i], al[i] - 0.7)); dip[i] = Math.min(Z[i], ust); } }
    dip = yay(dip, 3); for (let i = 0; i < N; i++) dip[i] = Math.min(dip[i], i ? dip[i - 1] : Infinity, K[i].kapali ? Infinity : al[i] - 0.1); // ağızda arazi birden alçalıyorsa dip havada kalmaz
    const sonSu = Y(K[N - 1].x, K[N - 1].z) + 0.3; // karıştığı çayın yüzü (sahne.js: arazi + 0,3)
    K.forEach((k, i) => { k.dip = dip[i]; k.su = Math.min(i ? K[i - 1].su : 1e9, Math.max(dip[i] + SU, Math.min(sonSu, al[i] - 0.02))); k.p = this.kesit(k); });
  }
  kesit(k) { // soldan sağa dokuz nokta: [eksenden uzaklık, kot]
    const p = Array(SUT); p[ORTA] = [(k.yan[1].w - k.yan[0].w) * 0.35, k.dip];
    for (const [e, y] of k.yan.entries()) { const m = e ? 1 : -1, r = gur(k.s / 7, 9 + e), dip = k.dip + (y.duvar ? 0.06 : 0.2), boy = y.ky - dip; p[ORTA + m] = [m * y.w, dip]; p[ORTA + 2 * m] = [m * (y.w + (y.u - y.w) * (y.duvar ? 0.5 : 0.42 + 0.2 * r)), dip + boy * (y.duvar ? 0.5 : 0.62 + 0.16 * r)]; p[ORTA + 3 * m] = [m * y.u, y.ky]; p[ORTA + 4 * m] = [m * (y.u + DUDAK), y.dy]; }
    return p;
  }
  nokta(k, q) { const p = k.p[q]; return [k.x + k.nx * p[0], p[1], k.z + k.nz * p[0]]; }
  suKenar(k, e) { // su yüzünün o yandaki kenarı (eksenden uzaklık)
    const m = e ? 1 : -1; for (let q = 1; q < 3; q++) { const a = k.p[ORTA + q * m], b = k.p[ORTA + (q + 1) * m]; if (b[1] >= k.su) return Math.abs(a[0]) + (Math.abs(b[0]) - Math.abs(a[0])) * sik((k.su - a[1]) / (b[1] - a[1] || 1), 0, 1); } return k.yan[e].u;
  }
  // kanalın üçgenleri (yükseklik için) ve deldiği gözler
  delikKur() {
    const { yakin: iz, K } = this, H = (this.H = 8), T = [], kova = (this.kova = new Map()), nx = iz.nx - 1, nz = iz.nz - 1, dort = new Map(); this.goz = new Uint8Array(nx * nz);
    const ucgen = (a, b, c) => { if (Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) < 1e-7) return; const no = T.length; T.push(...a, ...b, ...c); for (let i = Math.floor(Math.min(a[0], b[0], c[0]) / H); i <= Math.floor(Math.max(a[0], b[0], c[0]) / H); i++) for (let j = Math.floor(Math.min(a[2], b[2], c[2]) / H); j <= Math.floor(Math.max(a[2], b[2], c[2]) / H); j++) { const h = i * 65536 + j, l = kova.get(h); if (l) l.push(no); else kova.set(h, [no]); } };
    for (const [i0, i1] of this.parca) for (let i = i0; i < i1; i++) {
      const a = K[i], b = K[i + 1]; for (let q = 1; q < SUT - 2; q++) { const A = this.nokta(a, q), B = this.nokta(a, q + 1), C = this.nokta(b, q), E = this.nokta(b, q + 1); ucgen(A, C, B); ucgen(B, C, E); }
      const P = [this.nokta(a, 1), this.nokta(a, SUT - 2), this.nokta(b, SUT - 2), this.nokta(b, 1)].map((p) => [p[0], p[2]]), xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
      for (let c = Math.floor((Math.min(...xs) - iz.x0) / iz.dx); c <= Math.floor((Math.max(...xs) - iz.x0) / iz.dx); c++) for (let r = Math.floor((Math.min(...zs) - iz.z0) / iz.dz); r <= Math.floor((Math.max(...zs) - iz.z0) / iz.dz); r++) { if (c < 0 || r < 0 || c >= nx || r >= nz) continue; const h = r * nx + c, l = dort.get(h); if (l) l.push([i, P]); else dort.set(h, [[i, P]]); }
    }
    this.T = new Float64Array(T);
    // gözün iki üçgeninden kanal çıkarılır; kalan parçalar ağa eklenir
    this.kalan = []; for (const [h, L] of dort) {
      const c = h % nx, r = (h - c) / nx, x0 = iz.x0 + c * iz.dx, z0 = iz.z0 + r * iz.dz, x1 = x0 + iz.dx, z1 = z0 + iz.dz; let cikan = 0; const P = [];
      for (const [t, U] of [[0, [[x0, z0], [x0, z1], [x1, z0]]], [1, [[x1, z0], [x0, z1], [x1, z1]]]]) { let l = [U]; const once = alan(U); for (const [, Q] of L) for (const q of disbukey(Q)) l = l.flatMap((p) => cikar(p, q)); let kal = 0; for (const p of l) { const a = alan(p); if (a < 0.004) continue; kal += a; P.push([t, p]); } cikan += once - kal; }
      if (cikan < 0.01) continue; this.goz[h] = 1; this.kalan.push({ h, i: L[0][0], P });
    }
  }
  y(x, z) { // kanalın içindeyse çizilen yüzeyin kotu, dışındaysa null
    const l = this.kova.get(Math.floor(x / this.H) * 65536 + Math.floor(z / this.H)); if (!l) return null; const T = this.T;
    for (const o of l) { const ax = T[o], az = T[o + 2], bx = T[o + 3], bz = T[o + 5], cx = T[o + 6], cz = T[o + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), p = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d; if (p < -1e-5) continue; const q = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (q < -1e-5 || p + q > 1.00001) continue; return p * T[o + 1] + q * T[o + 4] + (1 - p - q) * T[o + 7]; }
    return null;
  }
  icinde(x, z) { return this.y(x, z) !== null; }
  dizinDel(I) { const nx = this.yakin.nx - 1; for (const { h } of this.kalan) I.fill(0, h * 6, h * 6 + 6); return nx; } // uzunluk değişmez: silinen üçgenler tek noktaya iner (araziHesap: göz başına altı sayı, satır satır)
  // g: kasaba arazisinin ağı (köşe renkleri, normaller, tarla payı oradan). Döner: ~BOY metrelik parçaların ağları
  // yer: köşe renkleri uydudan ölçülü (yer-renk.js); kıyı da aynı toprak, yalnız nemden koyu
  agKur(g, malzeme, { BOY = 800, yer = false } = {}) {
    const { yakin: iz, K, D } = this, C = g.attributes.color.array, NR = g.attributes.normal.array, EK = g.attributes.ekiliM?.array, PB = Math.round(BOY / D), par = new Map(), r1 = new THREE.Color(), r2 = new THREE.Color(), nx = iz.nx;
    const al = (i) => { const h = Math.floor(i / PB); let t = par.get(h); if (!t) par.set(h, (t = { P: [], N: [], C: [], E: [], Y: [], B: [], I: [] })); return t; };
    const kar = (x, z) => { const fx = sik((x - iz.x0) / iz.dx, 0, nx - 1.000001), fz = sik((z - iz.z0) / iz.dz, 0, iz.nz - 1.000001), i = Math.floor(fx), j = Math.floor(fz), s = fx - i, w = fz - j, a = j * nx + i, alt = s + w <= 1; return alt ? [a, a + 1, a + nx, 1 - s - w, s, w] : [a + nx + 1, a + nx, a + 1, s + w - 1, 1 - s, 1 - w]; };
    const oku = (d, [a, b, c, u, v, w], e, n) => d[a * n + e] * u + d[b * n + e] * v + d[c * n + e] * w;
    const kose = (t, x, y, z, k, n, yatak, ek, taban = 0, kiyi = 0) => { t.B.push(taban, kiyi); t.P.push(x, y, z); t.N.push(...n); t.C.push(r1.r * k, r1.g * k, r1.b * k); t.E.push(ek); t.Y.push(yatak); return t.P.length / 3 - 1; };
    const uc = (t, a, b, c) => { const P = t.P, u = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]); if (u > 0) t.I.push(a, b, c); else t.I.push(a, c, b); }; // yüzü yukarı
    for (const { i, P } of this.kalan) { const t = al(i); for (const [, p] of P) { const n0 = p.map(([x, z]) => { const q = kar(x, z); r1.setRGB(oku(C, q, 0, 3), oku(C, q, 1, 3), oku(C, q, 2, 3)); return kose(t, x, this.asilY(x, z), z, 1, [oku(NR, q, 0, 3), oku(NR, q, 1, 3), oku(NR, q, 2, 3)], 0, EK ? oku(EK, q, 0, 1) : 0); }); for (let q = 1; q < n0.length - 1; q++) uc(t, n0[0], n0[q], n0[q + 1]); } }
    for (const [i0, i1] of this.parca) for (let h = Math.floor(i0 / PB); h <= Math.floor((i1 - 1) / PB); h++) {
      const a = Math.max(i0, h * PB), b = Math.min(i1, (h + 1) * PB), t = al(a), b0 = t.P.length / 3;
      for (let i = a; i <= b; i++) { const k = K[i]; for (let q = 0; q < SUT; q++) {
        const [x, y, z] = this.nokta(k, q), e = kar(x, z), m = Math.abs(q - ORTA), yan = k.yan[q > ORTA ? 1 : 0], ben = 0.9 + 0.2 * rast(Math.round(x * 3), Math.round(z * 3)); r1.setRGB(oku(C, e, 0, 3), oku(C, e, 1, 3), oku(C, e, 2, 3));
        if (m < 2) r1.lerp(k.kuru ? r2.copy(R_KURU).lerp(R_TABAN, (m ? 0.45 : 0.15) + 0.2 * gur(k.s / 5, 33)) : r2.copy(R_TABAN).lerp(R_ISLAK, m ? 0.2 : 0.55), 0.9); else if (yer) { if (m === 2) r1.multiplyScalar(0.72 + 0.18 * gur(k.s / 9, 21)); } else if (m === 2) r1.lerp(r2.copy(R_YAMAC).lerp(R_YAMAC2, gur(k.s / 9, 21)), yan.duvar ? 0.6 : 0.78); else if (m === 3) r1.lerp(R_YAMAC, yan.duvar ? 0.1 : 0.22 * gur(k.s / 13, 5));
        const c = k.p[Math.max(0, q - 1)], d = k.p[Math.min(SUT - 1, q + 1)], eg = (d[1] - c[1]) / Math.max(0.2, d[0] - c[0]), l = Math.hypot(1, eg); kose(t, x, y, z, m < 3 ? ben : 1, [-k.nx * eg / l, 1 / l, -k.nz * eg / l], 1, 0, (k.kuru ? 1 : -0.9) * (m < 1 ? 1 : m < 2 ? 0.85 : 0), yan.duvar ? 0 : m === 2 ? 0.6 : m === 3 ? 0.12 + 0.2 * gur(k.s / 13, 5) : 0);
      } }
      for (let i = 0; i < b - a; i++) for (let q = 0; q < SUT - 1; q++) { const o = b0 + i * SUT + q; uc(t, o, o + SUT, o + 1); uc(t, o + 1, o + SUT, o + SUT + 1); }
    }
    return [...par.entries()].map(([h, t]) => {
      const y = new THREE.BufferGeometry(), n = t.P.length / 3; for (const [ad, d, b] of [['position', t.P, 3], ['color', t.C, 3], ['normal', t.N, 3], ['yatakM', t.Y, 1], ['yatakT', t.B, 2], ...(EK ? [['ekiliM', t.E, 1]] : [])]) y.setAttribute(ad, new THREE.BufferAttribute(new Float32Array(d), b));
      y.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(t.I) : new Uint16Array(t.I), 1)); y.computeBoundingSphere(); return Object.assign(new THREE.Mesh(y, malzeme), { receiveShadow: true, name: 'arazi_oyuk' + h });
    });
  }
}

// ---------- düzlemde kırpma (çokgen: [[x, z], …]) ----------
const alan = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(a) / 2; };
const donus = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function disbukey(Q) { const d = Q.map((_, i) => donus(Q[i], Q[(i + 1) % 4], Q[(i + 2) % 4])); return d.every((v) => v > 1e-9) || d.every((v) => v < -1e-9) ? [Q] : [[Q[0], Q[1], Q[3]], [Q[1], Q[2], Q[3]]]; }
function bol(p, a, b, yon) { // çokgen, a→b doğrusuyla: [içte kalan, dışta kalan]
  const ic = [], dis = [], f = (q) => { const v = donus(a, b, q) * yon; return Math.abs(v) < 1e-7 ? 0 : v; }; let o = p.at(-1), fo = f(o);
  for (const q of p) { const fq = f(q); if ((fo > 0 && fq < 0) || (fo < 0 && fq > 0)) { const t = fo / (fo - fq), m = [o[0] + (q[0] - o[0]) * t, o[1] + (q[1] - o[1]) * t]; ic.push(m); dis.push(m); } if (fq >= 0) ic.push(q); if (fq <= 0) dis.push(q); o = q; fo = fq; }
  return [ic, dis];
}
function cikar(p, Q) { // p − Q (ikisi de dışbükey): dışta kalan dışbükey parçalar
  const yon = Math.sign(donus(Q[0], Q[1], Q[2])) || 1, R = []; let ic = p;
  for (let i = 0; i < Q.length; i++) { const [a, b] = bol(ic, Q[i], Q[(i + 1) % Q.length], yon); if (a.length < 3 || alan(a) < 1e-4) return [p]; if (b.length > 2 && alan(b) > 1e-4) R.push(b); ic = a; } // içte bir şey kalmadı: değmiyorlar
  return R;
}
