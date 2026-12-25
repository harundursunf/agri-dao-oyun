// Ortak yol ağı ve A* (kasaba yolları + ilçe yolları). Yol tarifi (navigasyon.js), harita (harita.js), köy şoförlüğü (sofor.js),
// taksicilik ve taşımacılık bunu kullanır.
// Arayüz (ctx.yolAgi):
//   rota(ax, az, bx, bz)  → { noktalar: [[x, z], ...], uzunluk } | null   (en yakın yol düğümlerinden; uçlar verilen noktalar)
//   enYakinYol(x, z, sinir = 600) → { x, z, d, tur } | null              (en yakın yol parçası üstündeki nokta)
//   yollar               → [{ n: [[x, z], ...], tur, yuzey, ad }]          (çizim için: kasaba + ilçe; ilçe yolları köyler gelince eklenir)
//   hazir                → Promise (ilçe yolları eklenince)
//   surum                → ağ her genişlediğinde artar
// Kasaba ağı açılışta kurulur; ilçe yolları (veri/koyler.json, tarayıcı önbelleğinde) ilk istekte ya da köyler yüklenince eklenir.

import { DOGU, VERI } from './ilce.js';
import { koseleriYumusat } from './yol-yumusat.js'; // köy yolu çizimiyle (koyler.js) aynı köşeler
export class YolAgi {
  constructor() { this.x = []; this.z = []; this.k = []; this.anah = new Map(); this.kova = new Map(); this.H = 60; }
  dugum(x, z) {
    const a = (Math.round(x * 2) + 262144) * 524288 + (Math.round(z * 2) + 262144); // sayı anahtar (±65 km; eskiden "x,z" yazısı)
    let i = this.anah.get(a);
    if (i === undefined) { i = this.x.push(x) - 1; this.z.push(z); this.k.push([]); this.anah.set(a, i); }
    return i;
  }
  kenar(a, b, carpan = 1, ters = 1) { if (a === b) return; const L = Math.hypot(this.x[b] - this.x[a], this.z[b] - this.z[a]) * carpan; this.k[a].push(b, L); this.k[b].push(a, L * ters); }
  // ters: yolun tersine gitmenin ek çarpanı (tek yönlü kol: yol tarifi ters yöne sokmasın; kenar yine durur, ağ kopmaz)
  hat(noktalar, carpan = 1, ters = 1) { let o = this.dugum(noktalar[0][0], noktalar[0][1]); for (let i = 1; i < noktalar.length; i++) { const s = this.dugum(noktalar[i][0], noktalar[i][1]); this.kenar(o, s, carpan, ters); o = s; } }
  _K(a, c) { return a * 100003 + c; }
  bitir() {
    const H = this.H;
    this.kova = new Map();
    for (let i = 0; i < this.x.length; i++) { if (!this.k[i].length) continue; const a = this._K(Math.floor(this.x[i] / H), Math.floor(this.z[i] / H)); let L = this.kova.get(a); if (!L) this.kova.set(a, (L = [])); L.push(i); }
    // çıkmaz uçları (ilçe yolu kasaba sınırında kesik) 30 m içindeki başka bir düğüme bağla
    for (let i = 0; i < this.x.length; i++) {
      if (this.k[i].length !== 2) continue;
      const j = this.enYakin(this.x[i], this.z[i], 30, (q) => q !== i && q !== this.k[i][0]);
      if (j >= 0) this.kenar(i, j, 1.3);
    }
    // A* için düz diziler (her sorguda yeniden ayrılmaz)
    const n = this.x.length;
    this._g = new Float64Array(n); this._once = new Int32Array(n); this._kapali = new Uint8Array(n); this._yigin = new Int32Array(n * 4 + 16); this._anahtar = new Float64Array(n * 4 + 16);
  }
  enYakin(x, z, sinir = 600, filtre = null) {
    let en = -1, d = sinir;
    const H = this.H, r = Math.ceil(sinir / H), a0 = Math.floor(x / H), c0 = Math.floor(z / H);
    for (let a = a0 - r; a <= a0 + r; a++) for (let c = c0 - r; c <= c0 + r; c++) for (const i of this.kova.get(this._K(a, c)) ?? []) {
      if (filtre && !filtre(i)) continue;
      const e = Math.hypot(this.x[i] - x, this.z[i] - z); if (e < d) { d = e; en = i; }
    }
    return en;
  }
  // A*: düz dizilerle, ikili yığın (öncelik = g + kuş uçuşu)
  // uzak: verilirse yola 600 m'den uzak uçlar için bu sınıra kadar yol aranır (dağdaki yere: önce en yakın yola kadar); yolsuz gitmek daha kısaysa null
  bul(ax, az, bx, bz, uzak = 0) {
    let s = this.enYakin(ax, az), h = this.enYakin(bx, bz);
    if (uzak && (s < 0 || h < 0)) {
      if (s < 0) s = this.enYakin(ax, az, uzak); if (h < 0) h = this.enYakin(bx, bz, uzak);
      if (s >= 0 && h >= 0 && Math.hypot(this.x[s] - ax, this.z[s] - az) + Math.hypot(this.x[h] - bx, this.z[h] - bz) >= Math.hypot(ax - bx, az - bz)) return null;
    }
    if (s < 0 || h < 0 || !this._g) return null;
    const X = this.x, Z = this.z, K = this.k, g = this._g, once = this._once, kapali = this._kapali, Y = this._yigin, A = this._anahtar;
    g.fill(Infinity); once.fill(-1); kapali.fill(0);
    const hx = X[h], hz = Z[h];
    let n = 0;
    const it = (v, k) => { if (n >= Y.length) return; let i = n++; Y[i] = v; A[i] = k; while (i > 0) { const p = (i - 1) >> 1; if (A[p] <= A[i]) break; const tv = Y[p], tk = A[p]; Y[p] = Y[i]; A[p] = A[i]; Y[i] = tv; A[i] = tk; i = p; } };
    const al = () => { const u = Y[0]; n--; if (n > 0) { Y[0] = Y[n]; A[0] = A[n]; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < n && A[l] < A[m]) m = l; if (r < n && A[r] < A[m]) m = r; if (m === i) break; const tv = Y[m], tk = A[m]; Y[m] = Y[i]; A[m] = A[i]; Y[i] = tv; A[i] = tk; i = m; } } return u; };
    g[s] = 0; it(s, Math.hypot(X[s] - hx, Z[s] - hz));
    while (n > 0) {
      const u = al();
      if (u === h) break;
      if (kapali[u]) continue; kapali[u] = 1;
      const Ku = K[u], gu = g[u];
      for (let q = 0; q < Ku.length; q += 2) {
        const v = Ku[q], yeni = gu + Ku[q + 1];
        if (yeni < g[v]) { g[v] = yeni; once[v] = u; it(v, yeni + Math.hypot(X[v] - hx, Z[v] - hz)); }
      }
    }
    if (!(g[h] < Infinity)) return null;
    const nokta = []; for (let v = h; v !== -1; v = once[v]) nokta.push([X[v], Z[v]]);
    nokta.reverse(); nokta.push([bx, bz]); nokta.unshift([ax, az]);
    return { nokta, uzunluk: g[h] + Math.hypot(X[s] - ax, Z[s] - az) + Math.hypot(hx - bx, hz - bz) };
  }
}

const CARPAN = { ana: 0.85, ara: 0.95, sokak: 1, servis: 1.05, toprak: 1.25, tas: 1.05 };

export function yolAgiKur(ctx, { sehir } = {}) {
  const yollar = [];
  let ag = null, surum = 0, ilceYukleniyor = null, ilceVar = false;
  const kasaba = [...(sehir?.yollar ?? []), ...(sehir?.altYollar ?? [])].filter((y) => y.s !== 'yaya' && y.p?.length >= 4).map((y) => {
    const n = []; for (let i = 0; i < y.p.length; i += 2) n.push([y.p[i], y.p[i + 1]]);
    return { n, tur: y.s, yuzey: y.s === 'toprak' ? 'toprak' : 'asfalt', ad: y.ad ?? null, g: y.g, kasaba: true, ty: !!y.ty };
  });
  yollar.push(...kasaba);
  let ilce = [];
  // uzun düz parçanın ortasına da düğüm konur: en yakın yol yalnız düğümlerin çevresinde aranır, 1–3 km'lik düzlükte yol tarifi bulunamıyordu
  const sik = (n) => { const L = [n[0]]; for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], [bx, bz] = n[i], d = Math.hypot(bx - ax, bz - az), k = d > 150 ? Math.ceil(d / 110) : 1; for (let q = 1; q < k; q++) L.push([ax + ((bx - ax) * q) / k, az + ((bz - az) * q) / k]); L.push(n[i]); } return L; };
  const kur = () => {
    const a = new YolAgi();
    for (const y of kasaba) a.hat(y.n, CARPAN[y.tur] ?? 1, y.ty ? 8 : 1);
    for (const y of ilce) a.hat(sik(y.n), y.yuzey === 'asfalt' ? (y.tur === 'ana' ? 0.85 : 1) : y.yuzey === 'stabilize' ? 1.1 : 1.3, y.ty ? 8 : 1);
    a.bitir(); ag = a; surum++;
  };
  kur();
  // ilçe yolları: koyler.json (köy dünyası aynı dosyayı indirir; tarayıcı önbelleğinden gelir)
  const ilceYukle = () => (ilceYukleniyor ??= Promise.all([fetch(new URL('./' + VERI + 'koyler.json', import.meta.url)).then((r) => r.json()),
    DOGU ? fetch(new URL('./veri/tendurek-yol.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null]).then(([j, dag]) => { // dag: Tendürek 4x4 yolu (koyler.js de aynı dosyayı çizer)
    ilce = koseleriYumusat([...(j.yollar ?? []), ...(dag?.yollar ?? []).map((y) => ({ ...y, tur: 'toprak', yuzey: 'toprak' }))].filter((y) => y.n?.length > 1)).map((y) => ({ n: y.n, tur: y.tur, yuzey: y.yuzey, ad: y.ad ?? null, ty: !!y.ty }));
    yollar.push(...ilce); ilceVar = true; kur(); return api;
  }).catch((h) => { console.warn('yol ağı: ilçe yolları eklenemedi', h); ilceYukleniyor = null; return api; }));

  // en yakın yol parçası üstündeki nokta (düğüm kovasından başlayıp komşu kenarlara izdüşüm)
  function enYakinYol(x, z, sinir = 600) {
    if (!ag) return null;
    const i = ag.enYakin(x, z, sinir); if (i < 0) return null;
    let en = { x: ag.x[i], z: ag.z[i], d: Math.hypot(ag.x[i] - x, ag.z[i] - z) };
    // düğümün 120 m çevresindeki düğümlerin kenarları
    const H = ag.H, a0 = Math.floor(x / H), c0 = Math.floor(z / H);
    for (let a = a0 - 1; a <= a0 + 1; a++) for (let c = c0 - 1; c <= c0 + 1; c++) for (const u of ag.kova.get(ag._K(a, c)) ?? []) {
      const Ku = ag.k[u];
      for (let q = 0; q < Ku.length; q += 2) {
        const v = Ku[q], ax = ag.x[u], az = ag.z[u], ex = ag.x[v] - ax, ez = ag.z[v] - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
        const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(px - x, pz - z);
        if (d < en.d) en = { x: px, z: pz, d };
      }
    }
    return en;
  }
  const api = {
    yollar,
    get surum() { return surum; },
    get ilceVar() { return ilceVar; },
    hazir: null,
    ilceYukle,
    rota(ax, az, bx, bz) {
      const r = ag?.bul(ax, az, bx, bz, 4000);
      return r ? { noktalar: r.nokta, uzunluk: r.uzunluk } : null;
    },
    bul(ax, az, bx, bz) { return ag?.bul(ax, az, bx, bz) ?? null; }, // sofor.js uyumu: { nokta, uzunluk }
    enYakinYol,
  };
  api.hazir = new Promise((coz) => { api._coz = coz; });
  // köyler yüklenince (ya da ilk rota isteğinde) ilçe yollarını ekle
  const bekle = () => { if (ctx.koyler) ilceYukle().then(() => api._coz(api)); else setTimeout(bekle, 1500); };
  setTimeout(bekle, 2500);
  return api;
}
