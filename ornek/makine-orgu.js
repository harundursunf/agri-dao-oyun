// İş makinelerinin ortak yapı takımı: pahlı parçalar (kutu, profil, torna, boru) tek geometriye örülür, hareketli
// parçalar kemikle oynar. Bir makinenin bütün boyalı gövdesi tek çizimdir (SkinnedMesh; her köşe tek kemiğe bağlı).
// Eskitme gölgelendiricide (makine_iz.jpg): kırılan boya ve altındaki pas, akıntı izi, çamur kabuğu, toz, kar, yağmurda ıslaklık.
// Temas gölgesi: makinenin kaba hacmi (hacimKur) 3B dokuya yazılır, gölgelendirici yüzeyden dışarı doğru birkaç yerde yoklar.
// Etiket, gösterge, far camı: makine_etiket.webp (araclar/makine-doku.py), yerleri makine-etiket.js'te; Orgu.etiket çizer.
// Eksenler: +Z ileri, +X sol, +Y yukarı. Birim metre.
import * as THREE from './lib/three.module.js';
import { ETIKET } from './makine-etiket.js';
// Bu dosyayı kasaba (sokak-esya.js, hayat.js) da kullanır; sahne.js'i ve araba dosyalarını kendisi içe aktarmaz, yoksa içe aktarma
// döngüsü kurulur (LAMBA hatası). Makineler için gerekenleri makine-parca.js bağlar.
export const BAG = { ayar: { mobil: false }, ortam: null };

const _r = new THREE.Color(), _P = new Float64Array(9), _N = new Float64Array(9);
// Yüzey türleri (gölgelendirici ona göre eskitir)
export const TUR = { boya: 0, demir: 1, lastik: 2, plastik: 3, baklava: 4, kumas: 5, petek: 6, figur: 7, lamba: 8 };
// Yüzey: renk, pürüz, maden (0..1), kir (0..1), ışık (gündüz parlaklığı 0..1; gece kendiliğinden artar), tür
export const yuzey = (renk, pu, me = 0, kir = 0.35, isik = 0, tur = isik ? 8 : me >= 0.6 ? 1 : 0) => {
  _r.set(renk);
  return { r: Math.sqrt(_r.r), g: Math.sqrt(_r.g), b: Math.sqrt(_r.b), pu, me: isik || me, kir, tur };
};

const cikar = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const birim = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const KUTU_YUZ = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];

// Köşeleri yuvarlatılmış çokgen: noktalar [a, b, (yarıçap)]; r varsayılan yarıçap
export function yuvar(noktalar, r = 0.1, n = 3) {
  const C = [], L = noktalar.length;
  for (let i = 0; i < L; i++) {
    const p = noktalar[i], a = noktalar[(i + L - 1) % L], b = noktalar[(i + 1) % L], rr = p[2] ?? r;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), d = Math.min(rr, la * 0.48, lb * 0.48);
    if (d < 0.004) { C.push([p[0], p[1]]); continue; }
    const A = [p[0] + (a[0] - p[0]) / la * d, p[1] + (a[1] - p[1]) / la * d], B = [p[0] + (b[0] - p[0]) / lb * d, p[1] + (b[1] - p[1]) / lb * d];
    for (let k = 0; k <= n; k++) { const t = k / n, s = 1 - t; C.push([s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]); }
  }
  return C;
}
// Eğri boyunca kalınlığı olan şerit (kova sırtı, bıçak, çamurluk): noktalardan sola doğru kal kadar kalınlaşır
export function serit(yol, kal) {
  const D = yol.map((p, i) => {
    const a = yol[Math.max(0, i - 1)], b = yol[Math.min(yol.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (b[1] - a[1]) / l * kal, p[1] + (b[0] - a[0]) / l * kal];
  });
  return [...yol, ...D.reverse()];
}
// Düzgün eğri: denetim noktalarından Catmull-Rom ile n ara nokta
export function egri(noktalar, n = 4) {
  const c = new THREE.CatmullRomCurve3(noktalar.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal');
  return c.getPoints((noktalar.length - 1) * n).map((p) => [p.x, p.y]);
}
export const yayNokta = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

export class Orgu {
  static sade = false; // telefonda: yuvarlaklarda az dilim, küçük parçalarda pah yok
  constructor({ yerKiri = false } = {}) {
    this.p = []; this.n = []; this.c = []; this.u = []; this.k = []; this.e = []; this._e = null;
    this.kemik = 0; this.yerKiri = yerKiri; // yerKiri: kemik 0'daki parçalar yere yaklaştıkça çamurlanır
    this.M = new THREE.Matrix4(); this.NM = new THREE.Matrix3(); this.yigin = [];
  }
  // İçerideki parçalar bu dönüşümle yerleşir (olcek: tek sayı ya da [x,y,z]; eksi değer aynalar)
  yer(t, fn, olcek = 1) {
    this.yigin.push(this.M.clone());
    const [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] = t ?? [], s = Array.isArray(olcek) ? olcek : [olcek, olcek, olcek];
    this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s)));
    this.NM.getNormalMatrix(this.M);
    fn(this);
    this.M = this.yigin.pop(); this.NM.getNormalMatrix(this.M);
  }
  iki(fn) { fn(this, 1); this.yer(null, (o) => fn(o, -1), [-1, 1, 1]); } // sol + aynalanmış sağ
  // Üçgen: yönü normallerden kendisi bulur (sık çağrılır: ara dizi ayırmaz)
  uc(a, b, c, na, nb, nc, y, kenar = 0) {
    const e = this.M.elements, q = this.NM.elements, P = _P, N = _N;
    for (let k = 0; k < 3; k++) {
      const v = k === 0 ? a : k === 1 ? b : c, w = k === 0 ? na : k === 1 ? nb : nc, i = k * 3;
      P[i] = e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12]; P[i + 1] = e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13]; P[i + 2] = e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14];
      const x = q[0] * w[0] + q[3] * w[1] + q[6] * w[2], z = q[1] * w[0] + q[4] * w[1] + q[7] * w[2], t = q[2] * w[0] + q[5] * w[1] + q[8] * w[2], l = Math.sqrt(x * x + z * z + t * t) || 1;
      N[i] = x / l; N[i + 1] = z / l; N[i + 2] = t / l;
    }
    const ax = P[3] - P[0], ay = P[4] - P[1], az = P[5] - P[2], bx = P[6] - P[0], by = P[7] - P[1], bz = P[8] - P[2], dx = ay * bz - az * by, dy = az * bx - ax * bz, dz = ax * by - ay * bx;
    if (dx * dx + dy * dy + dz * dz < 1e-14) return;
    const ters = dx * (N[0] + N[3] + N[6]) + dy * (N[1] + N[4] + N[7]) + dz * (N[2] + N[5] + N[8]) < 0, yer = this.yerKiri && this.kemik === 0 && y.kir > 0, u = this._e;
    for (let k = 0; k < 3; k++) {
      const m = k === 0 ? 0 : ters ? 3 - k : k, i = m * 3, kir = Math.min(1, y.kir + (yer ? Math.max(0, 1.15 - P[i + 1]) * 0.42 : 0));
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]);
      this.c.push(y.r, y.g, y.b, kir * 0.49 + (kenar ? 0.5 : 0)); this.u.push(y.pu, y.me, y.tur ?? 0); this.k.push(this.kemik);
      if (u) this.e.push(u[m][0], u[m][1]); else this.e.push(0, 0);
    }
  }
  // Etiket levhasından bir parça (X-Y düzleminde, +Z'ye bakar): ad (makine-etiket.js), en (boy verilmezse orandan); y: altındaki yüzey
  etiket(y, ad, en, t, { boy = null, kes = [0, 1] } = {}) {
    const [u0, v0, u1, v1, oran] = ETIKET[ad], h = (boy ?? en * (kes[1] - kes[0]) / oran * 1) / 2, w = en / 2, ua = u0 + (u1 - u0) * kes[0], ub = u0 + (u1 - u0) * kes[1], n = [0, 0, 1];
    this.yer(t, () => {
      const ters = this.M.determinant() < 0, a = ters ? ub : ua, b = ters ? ua : ub; // aynalanan yanda yazı ters dönmesin
      this._e = [[a, v1], [b, v1], [b, v0]]; this.uc([-w, -h, 0], [w, -h, 0], [w, h, 0], n, n, n, y);
      this._e = [[a, v1], [b, v0], [a, v0]]; this.uc([-w, -h, 0], [w, h, 0], [-w, h, 0], n, n, n, y);
      this._e = null;
    });
    return this;
  }
  etiketUc(y, ad, P, r, n) { // levhadaki parçadan üçgen: P −1..1 (parçanın içinde), r ölçek
    const [u0, v0, u1, v1] = ETIKET[ad]; this._e = P.map(([a, b]) => [(u0 + u1) / 2 + a * (u1 - u0) / 2, (v0 + v1) / 2 - b * (v1 - v0) / 2]);
    this.uc(...P.map(([a, b]) => [a * r, b * r, 0]), n, n, n, y); this._e = null;
  }
  dort(a, b, c, d, na, nb, nc, nd, y, kenar = 0) { this.uc(a, b, c, na, nb, nc, y, kenar); this.uc(a, c, d, na, nc, nd, y, kenar); }

  // Sekiz köşeli dışbükey parça (köşe no = x + 2y + 4z), kenarları pah kadar kırık
  alti(y, K, pah = 0.02) {
    const m = [0, 1, 2].map((i) => K.reduce((t, q) => t + q[i], 0) / 8);
    const F = KUTU_YUZ.map((q) => {
      let n = birim(carp(cikar(K[q[2]], K[q[0]]), cikar(K[q[3]], K[q[1]])));
      const o = [0, 1, 2].map((i) => (K[q[0]][i] + K[q[1]][i] + K[q[2]][i] + K[q[3]][i]) / 4);
      if (nokta(n, cikar(o, m)) < 0) n = [-n[0], -n[1], -n[2]];
      const ic = {};
      q.forEach((k, i) => {
        const v = K[k].slice();
        if (pah > 0) for (const kk of [q[(i + 1) % 4], q[(i + 3) % 4]]) { const d = cikar(K[kk], K[k]), l = Math.hypot(...d) || 1, t = Math.min(pah, l * 0.42) / l; v[0] += d[0] * t; v[1] += d[1] * t; v[2] += d[2] * t; }
        ic[k] = v;
      });
      return { n, ic, q };
    });
    for (const { n, ic, q } of F) this.dort(ic[q[0]], ic[q[1]], ic[q[2]], ic[q[3]], n, n, n, n, y);
    if (!(pah > 0)) return this;
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const o = F[i].q.filter((k) => F[j].q.includes(k));
      if (o.length === 2) this.dort(F[i].ic[o[0]], F[i].ic[o[1]], F[j].ic[o[1]], F[j].ic[o[0]], F[i].n, F[i].n, F[j].n, F[j].n, y, 1);
    }
    for (let k = 0; k < 8; k++) { const f = F.filter((q) => q.q.includes(k)); this.uc(f[0].ic[k], f[1].ic[k], f[2].ic[k], f[0].n, f[1].n, f[2].n, y, 1); }
    return this;
  }
  // Kutu: w (X) × h (Y) × d (Z), merkezde. pah verilmezse ince parçalar pahsız çizilir. bic(x, y, z): köşeyi kaydırır (x,y,z = ±1)
  kutu(y, w, h, d, t, { pah = null, bic = null } = {}) {
    const K = [];
    for (let i = 0; i < 8; i++) {
      const s = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], v = [s[0] * w / 2, s[1] * h / 2, s[2] * d / 2], b = bic?.(...s);
      K.push(b ? [v[0] + b[0], v[1] + b[1], v[2] + b[2]] : v);
    }
    const ince = Math.min(w, h, d), p = Orgu.sade && Math.max(w, h, d) < 0.6 ? 0 : pah ?? (ince < 0.05 ? 0 : Math.min(0.03, ince * 0.16));
    if (t) this.yer(t, () => this.alti(y, K, p)); else this.alti(y, K, p);
    return this;
  }
  // Yan görünüşü verilen parça: noktalar [z, y], X boyunca en kadar kalın. delik: iç çokgenler. enF(z, y): noktada en
  profil(y, noktalar, en, t, { pah = 0.018, delik = [], yum = 0.82, enF = null } = {}) {
    if (Orgu.sade && pah < 0.021) pah = 0;
    const ciz = () => {
      const alan = (L) => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
      const temiz = (L) => L.filter((p, i) => { const q = L[(i + 1) % L.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5; });
      const H = [noktalar, ...delik].map((L, i) => { const q = temiz(L); return (alan(q) > 0) === (i === 0) ? q : q.reverse(); });
      const ic = [], yarim = (p) => (enF ? enF(p[0], p[1]) : en) / 2;
      H.forEach((L) => {
        const N = L.length, kn = L.map((p, i) => { const q = L[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }); // dışa bakan kenar normali
        const I = L.map((p, i) => {
          const a = kn[(i + N - 1) % N], b = kn[i], m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m) || 1, u = [m[0] / l, m[1] / l], k = pah / Math.max(0.4, u[0] * b[0] + u[1] * b[1]);
          return [p[0] - u[0] * k, p[1] - u[1] * k];
        });
        ic.push(pah > 0 ? I : L);
        const kn1 = (i, k) => { // i. köşede k. kenarın normali; komşu kenarla açı küçükse yumuşar
          const a = kn[(i + N - 1) % N], b = kn[i];
          if (a[0] * b[0] + a[1] * b[1] < yum) return k === i ? [0, b[1], b[0]] : [0, a[1], a[0]];
          return birim([0, a[1] + b[1], a[0] + b[0]]);
        };
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N, p = L[i], q = L[j], n0 = kn1(i, i), n1 = kn1(j, i), xp = yarim(p), xq = yarim(q), P = Math.min(pah, xp * 0.6);
          this.dort([xp - P, p[1], p[0]], [xq - P, q[1], q[0]], [P - xq, q[1], q[0]], [P - xp, p[1], p[0]], n0, n1, n1, n0, y);
          if (P > 0) for (const s of [1, -1]) this.dort([s * (xp - P), p[1], p[0]], [s * (xq - P), q[1], q[0]], [s * xq, I[j][1], I[j][0]], [s * xp, I[i][1], I[i][0]], n0, n1, [s, 0, 0], [s, 0, 0], y, 1);
        }
      });
      const V = ic.map((L) => L.map((p) => new THREE.Vector2(p[0], p[1]))), hep = ic.flat();
      for (const f of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) for (const s of [1, -1]) {
        const [a, b, c] = f.map((i) => [s * yarim(hep[i]), hep[i][1], hep[i][0]]);
        this.uc(a, b, c, [s, 0, 0], [s, 0, 0], [s, 0, 0], y);
      }
    };
    if (t) this.yer(t, ciz); else ciz();
    return this;
  }
  // Aynı şey, noktalar [x, y] ve Z boyunca kalınlık (önden görünüş) / noktalar [x, z] ve Y boyunca (üstten görünüş)
  profilZ(y, noktalar, en, t, o) { return this._don(t, [0, Math.PI / 2, 0], () => this.profil(y, noktalar, en, null, o)); }
  profilY(y, noktalar, en, t, o) { return this._don(t, [0, 0, 0], () => this.yer(null, () => { this.M.multiply(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); this.NM.getNormalMatrix(this.M); this.profil(y, noktalar, en, null, o); })); }
  _don(t, r, fn) { this.yer(t ?? [], () => this.yer([0, 0, 0, ...r], fn)); return this; }

  // Torna: X ekseni çevresinde döner; kesit [x, yarıçap, (yüzey)] soldan sağa
  torna(y, kesit, n, t, { yum = 0.75 } = {}) {
    if (Orgu.sade) n = Math.max(6, Math.round(n * 0.5));
    const ciz = () => {
      const S = kesit.slice(1).map((b, i) => { const a = kesit[i], dx = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dx, dr) || 1; return [-dr / l, dx / l]; });
      const nrm = (i, k) => { const a = S[i - 1], b = S[i]; if (!a || !b || a[0] * b[0] + a[1] * b[1] < yum) return S[k]; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
      for (let i = 0; i < S.length; i++) {
        const A = kesit[i], B = kesit[i + 1], na = nrm(i, i), nb = nrm(i + 1, i), yy = B[2] ?? y;
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
          this.dort([A[0], A[1] * ca, A[1] * sa], [B[0], B[1] * ca, B[1] * sa], [B[0], B[1] * cb, B[1] * sb], [A[0], A[1] * cb, A[1] * sb],
            [na[0], na[1] * ca, na[1] * sa], [nb[0], nb[1] * ca, nb[1] * sa], [nb[0], nb[1] * cb, nb[1] * sb], [na[0], na[1] * cb, na[1] * sb], yy);
        }
      }
    };
    if (t) this.yer(t, ciz); else ciz();
    return this;
  }
  silindir(y, r, L, n, t, { r2 = r, pah = Math.min(0.02, r * 0.2, L * 0.2) } = {}) {
    if (Orgu.sade && pah < 0.016) pah = 0;
    return this.torna(y, pah > 0 ? [[-L / 2, 0], [-L / 2, r - pah], [pah - L / 2, r], [L / 2 - pah, r2], [L / 2, r2 - pah], [L / 2, 0]] : [[-L / 2, 0], [-L / 2, r], [L / 2, r2], [L / 2, 0]], n, t);
  }
  dikey(y, r, L, n, x, yy, z, o) { return this.silindir(y, r, L, n, [x, yy, z, 0, 0, Math.PI / 2], o); } // Y ekseninde (r2 üst uç)
  boylama(y, r, L, n, x, yy, z, o) { return this.silindir(y, r, L, n, [x, yy, z, 0, -Math.PI / 2, 0], o); } // Z ekseninde (r2 ön uç)
  // A'dan B'ye yuvarlak uçlu çubuk
  cubuk(y, A, B, r, r2 = r, n = 8, duz = Orgu.sade) {
    const d = cikar(B, A), L = Math.hypot(...d), X = birim(d), yan = Math.abs(X[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], Z = birim(carp(X, yan)), Y = carp(Z, X);
    this.yer(null, () => {
      this.M.multiply(new THREE.Matrix4().set(X[0], Y[0], Z[0], A[0], X[1], Y[1], Z[1], A[1], X[2], Y[2], Z[2], A[2], 0, 0, 0, 1)); this.NM.getNormalMatrix(this.M);
      this.torna(y, duz ? [[0, 0], [0, r], [L, r2], [L, 0]] : [[-r, 0], [-0.7 * r, 0.7 * r], [0, r], [L, r2], [L + 0.7 * r2, 0.7 * r2], [L + r2, 0]], n, null, duz ? {} : { yum: 0.3 });
    });
    return this;
  }
  // Noktalardan geçen boru (tırabzan, egzoz, hortum)
  boru(y, noktalar, r, n = 6, parca = noktalar.length * 4, keskin = false) {
    const V = noktalar.map((q) => new THREE.Vector3(...q));
    if (Orgu.sade) { n = Math.max(4, n - 2); if (!keskin) parca = Math.ceil(parca * 0.5); }
    const c = keskin ? new THREE.CurvePath() : new THREE.CatmullRomCurve3(V, false, 'centripetal');
    if (keskin) for (let i = 0; i < V.length - 1; i++) c.add(new THREE.LineCurve3(V[i], V[i + 1]));
    return this.geo(y, new THREE.TubeGeometry(c, parca, r, n));
  }
  geo(y, g, t, olcek) {
    const ciz = () => {
      const P = g.attributes.position, N = g.attributes.normal, I = g.index, al = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
      for (let i = 0; i < (I ? I.count : P.count); i += 3) { const q = [0, 1, 2].map((k) => (I ? I.getX(i + k) : i + k)); this.uc(...q.map((k) => al(P, k)), ...q.map((k) => al(N, k)), y); }
    };
    if (t || olcek) this.yer(t ?? [], ciz, olcek ?? 1); else ciz();
    return this;
  }
  // Sıradan köşe renkli malzemelere (üslup kancasının 'bina' malzemesi) uygun geometri: konum, normal, renk, uv (0)
  duzGeometri() {
    const g = new THREE.BufferGeometry(), n = this.k.length, C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = this.c[i * 4 + k] ** 2;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    return g;
  }
  get ucgen() { return this.k.length / 3; }
  // hacim: hacimKur sonucu (temas gölgesi); yoksa öznitelik yazılmaz
  geometri(iskeletli = false, hacim = null) {
    const g = new THREE.BufferGeometry(), n = this.k.length, N = new Int16Array(n * 4), C = new Uint8Array(n * 4), U = new Uint8Array(n * 4), E = new Uint16Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(this.n[i * 3 + k] * 32767);
      for (let k = 0; k < 4; k++) C[i * 4 + k] = Math.round(Math.min(1, this.c[i * 4 + k]) * 255);
      U[i * 4] = Math.round(this.u[i * 3] * 255); U[i * 4 + 1] = Math.round(this.u[i * 3 + 1] * 255); U[i * 4 + 2] = this.u[i * 3 + 2] * 16;
      E[i * 2] = Math.round(this.e[i * 2] * 65535); E[i * 2 + 1] = Math.round(this.e[i * 2 + 1] * 65535);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
    g.setAttribute('aYz', new THREE.BufferAttribute(U, 4, true)); // x: pürüz, y: maden / ışık, z: tür × 16
    g.setAttribute('aEt', new THREE.BufferAttribute(E, 2, true)); // etiket levhasındaki yer (0: yok)
    if (hacim) g.setAttribute('aHac', new THREE.BufferAttribute(hacim.yer, 4, true));
    if (iskeletli) {
      const K = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { K[i * 4] = this.k[i]; W[i * 4] = 255; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(K, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    }
    return g;
  }
}

// ---------------- temas gölgesi hacmi ----------------
// Makinenin eklemleri sıfır duruşta iken doluluk ızgarası (içi kapalı gövdeler dolu, camların arkası boş, yer dolu) → 3B doku.
// almaz: dönen parçalar (hacme katılır, gölge almaz); disi: ne katılır ne alır (pistonlar); kutular: [x0,y0,z0,x1,y1,z1] ek dolu yer
export function hacimKur(o, kemikler, { almaz = [], disi = [], kutular = [], yer = true } = {}) {
  const n = o.k.length, kok = kemikler[0], h = Orgu.sade ? 0.14 : 0.07, A = new Set(almaz), D = new Set(disi), P = o.p;
  const OFF = kemikler.map((b) => { const v = [0, 0, 0]; for (let q = b; q && q !== kok; q = q.parent) { v[0] += q.position.x; v[1] += q.position.y; v[2] += q.position.z; } return v; });
  const R = new Float32Array(n * 3), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) { const f = OFF[o.k[i]]; for (let k = 0; k < 3; k++) { const v = R[i * 3 + k] = P[i * 3 + k] + f[k]; if (!D.has(o.k[i])) { if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } } }
  if (yer) a[1] = Math.min(a[1], 0);
  const X0 = a.map((v) => v - h * 3), B = b.map((v, k) => Math.ceil((v - X0[k]) / h) + 3), [nx, ny, nz] = B, V = new Uint8Array(nx * ny * nz), no = (x, y, z) => x + nx * (y + ny * z);
  const ih = 1 / h, xa = X0[0], ya = X0[1], za = X0[2], nxy = nx * ny, koy = (x, y, z) => { V[((x - xa) * ih | 0) + nx * ((y - ya) * ih | 0) + nxy * ((z - za) * ih | 0)] = 1; };
  for (let i = 0; i < n; i += 3) {
    if (D.has(o.k[i])) continue;
    const p = i * 3, x0 = R[p], y0 = R[p + 1], z0 = R[p + 2], ax = R[p + 3] - x0, ay = R[p + 4] - y0, az = R[p + 5] - z0, bx = R[p + 6] - x0, by = R[p + 7] - y0, bz = R[p + 8] - z0;
    const m = Math.max(1, Math.ceil(Math.sqrt(Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2)) * ih / 0.85)), im = 1 / m;
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const f = u * im, k = v * im; koy(x0 + ax * f + bx * k, y0 + ay * f + by * k, z0 + az * f + bz * k); }
  }
  for (const q of kutular) for (let x = q[0]; x <= q[3]; x += h * 0.8) for (let y = q[1]; y <= q[4]; y += h * 0.8) for (let z = q[2]; z <= q[5]; z += h * 0.8) koy(x, y, z);
  if (yer) { const y0 = Math.floor((0 - X0[1]) / h); for (let z = 0; z < nz; z++) for (let y = 0; y < y0; y++) for (let x = 0; x < nx; x++) V[no(x, y, z)] = 1; }
  // dışarıdan ulaşılamayan yerler dolu sayılır
  const S = new Int32Array(V.length), dis = new Uint8Array(V.length); let t = 0; const it = (q) => { if (!V[q] && !dis[q]) { dis[q] = 1; S[t++] = q; } };
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) it(no(x, ny - 1, z));
  while (t) {
    const q = S[--t], x = q % nx, y = Math.floor(q / nx) % ny, z = Math.floor(q / (nx * ny));
    if (x > 0) it(q - 1); if (x < nx - 1) it(q + 1); if (y > 0) it(q - nx); if (y < ny - 1) it(q + nx); if (z > 0) it(q - nx * ny); if (z < nz - 1) it(q + nx * ny);
  }
  for (let i = 0; i < V.length; i++) V[i] = dis[i] ? 0 : 255;
  const boy = [nx * h, ny * h, nz * h], Y = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) Y[i * 4 + k] = Math.max(0, Math.min(65535, Math.round((R[i * 3 + k] - X0[k]) / boy[k] * 65535))); Y[i * 4 + 3] = A.has(o.k[i]) || D.has(o.k[i]) ? 0 : 65535; }
  const doku = new THREE.Data3DTexture(V, nx, ny, nz); doku.format = THREE.RedFormat; doku.type = THREE.UnsignedByteType; doku.magFilter = THREE.LinearFilter; doku.minFilter = THREE.LinearMipmapLinearFilter;
  doku.generateMipmaps = true; doku.unpackAlignment = 1; doku.needsUpdate = true;
  return { doku, yer: Y, boy: new THREE.Vector3(...boy), olcu: [nx, ny, nz] };
}

// ---------------- boya malzemesi ----------------
const malzemeler = {}, uGece = { value: 0 }, uKar0 = { value: 0 }, uIz = { value: null }, uEt = { value: null };
function dokular() { // ilk makine kurulurken yüklenir; gelene kadar düz gri (1 piksel)
  if (uIz.value) return;
  const tek = (r, a) => { const t = new THREE.DataTexture(new Uint8Array([r, r, r, a]), 1, 1); t.needsUpdate = true; return t; };
  uIz.value = tek(110, 255); uEt.value = tek(60, 0);
  if (typeof document === 'undefined') return;
  const y = new THREE.TextureLoader(), kok = new URL(BAG.ayar.mobil ? './varlik/doku/512/' : './varlik/doku/', import.meta.url).href;
  y.load(kok + 'makine_iz.jpg', (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = BAG.ayar.mobil ? 1 : 4; uIz.value = t; });
  y.load(kok + 'makine_etiket.webp', (t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = BAG.ayar.mobil ? 2 : 8; t.needsUpdate = true; uEt.value = t; });
}
// Yansıyan gök yalnız bu ağların malzemelerine bağlanır; gece değeri lambalar için
function ortam(ag, m, guc = 0.40, hava = 0.80) {
  BAG.ortam?.(ag, [[m, guc, hava]], { mobil: !!BAG.ayar.mobil });
  const f = ag.onBeforeRender;
  ag.onBeforeRender = function (r, s, ...x) { uGece.value = s?.userData?.hava?.gece ?? s?.userData?.gece ?? 0; f.call(this, r, s, ...x); };
  return ag;
}
const KOSE = `attribute vec4 aYz; attribute vec2 aEt; varying vec4 vYz; varying vec3 vMp, vMn; varying vec2 vEt;`;
// iskeletli, örneklenmiş ve düz ağlar ayrı malzeme kullanır (aynı malzeme iki türde dönüşümlü derlenmesin); hacim: makineye özel
export function makineBoya(ad = 'duz', hacim = null) {
  if (!hacim && malzemeler[ad]) return malzemeler[ad];
  dokular();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1 }), sade = !!BAG.ayar.mobil;
  m.name = 'makine_boya_' + ad;
  m.userData.eskitildi = true; // eskitme.js bir daha eskitmesin
  m.onBeforeCompile = (s) => {
    const H = globalThis.__agridaHavaU;
    Object.assign(s.uniforms, { uKarMk: H?.kar ?? uKar0, uIslakMk: H?.islaklik ?? uKar0, uGece, uIz, uEt });
    if (hacim) Object.assign(s.uniforms, { uHacim: { value: hacim.doku }, uHacBoy: { value: hacim.boy } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KOSE}${hacim ? ' attribute vec4 aHac; varying vec4 vHac;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvYz = aYz; vMp = position; vMn = normal; vEt = aEt;${hacim ? ' vHac = aHac;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vYz; varying vec3 vMp, vMn; varying vec2 vEt; uniform float uKarMk, uIslakMk, uGece; uniform sampler2D uIz, uEt;
      ${hacim ? 'varying vec4 vHac; uniform highp sampler3D uHacim; uniform vec3 uHacBoy;' : ''}
      float mkAo = 1.0, mkPu = 1.0, mkMe = 0.0, mkYuk = 0.0; vec3 mkIsik = vec3(0.0);
      vec3 mkEgim(vec3 n, vec3 vp, float h) { vec3 a = dFdx(vp), b = dFdy(vp), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }`)
      .replace('#include <color_fragment>', `
      {
        vec3 boya = vColor.rgb * vColor.rgb, N = normalize(vMn), w = pow(abs(N), vec3(6.0)); w /= w.x + w.y + w.z;
        float kenar = step(0.497, vColor.a), kir = clamp((vColor.a - 0.5 * kenar) * 2.05, 0.0, 1.0), pu = vYz.x, me = 0.0, uzak = 1.0 / (1.0 + 0.02 * dot(vViewPosition, vViewPosition)); int tur = int(vYz.z * 15.9375 + 0.5);
        vec3 p = vMp * 0.74, ustV = inverseTransformDirection(normalize(vNormal), viewMatrix); float ust = max(0.0, ustV.y), yan = 1.0 - w.y;
        vec2 q = w.x > w.y && w.x > w.z ? p.zy : (w.y > w.z ? p.xz : p.xy);
        ${sade ? 'vec3 iz = texture2D(uIz, q).rgb; float mak = iz.g;'
    : 'vec3 iz = texture2D(uIz, p.zy).rgb * w.x + texture2D(uIz, p.xz).rgb * w.y + texture2D(uIz, p.xy).rgb * w.z; float mak = texture2D(uIz, q * 0.21 + 0.37).g;'}
        ${hacim ? `if (vHac.w > 0.5) {
          vec3 nn = N / uHacBoy; float a = textureLod(uHacim, vHac.xyz + nn * 0.115, 0.0).r, c = textureLod(uHacim, vHac.xyz + nn * 0.55, 2.6).r;
          ${sade ? 'mkAo = (1.0 - 0.55 * a) * (1.0 - 0.75 * c);' : 'float b = textureLod(uHacim, vHac.xyz + nn * 0.26, 1.3).r; mkAo = (1.0 - 0.50 * a) * (1.0 - 0.55 * b) * (1.0 - 0.62 * c);'}
        }` : ''}
        float kuytu = 1.0 - mkAo, toz = 0.0, camur = 0.0; vec4 etk = texture2D(uEt, vEt); etk.a *= step(0.002, vEt.x);
        if (tur == 8) { // lamba ve ekran: gündüz sönük cam, gece ışır
          vec3 et = mix(boya, etk.rgb * (0.25 + 0.75 * boya), etk.a);
          mkIsik = et * (vYz.y * 0.55 + uGece * (0.5 + vYz.y) * mix(1.5, 5.0, smoothstep(0.25, 0.75, min(et.r, min(et.g, et.b))))); boya = et; pu = 0.12; me = 0.35; kir *= 0.5;
        } else {
          if (tur == 0) { // boya: solma, akıntı, kırık (astar → pas → kenarda parlayan çelik)
            boya *= 0.90 + 0.16 * mak; boya = mix(boya, vec3(dot(boya, vec3(0.33))) * vec3(1.06, 1.0, 0.92), 0.10 * ust * kir * 2.0);
            boya = mix(boya, etk.rgb, etk.a * (0.84 + 0.16 * iz.r));
            float kap = kenar * (0.05 + 0.62 * kir) + kir * 0.030 + kir * kir * 0.11, k1 = smoothstep(0.985 - kap, 1.015 - kap, iz.r), k2 = smoothstep(0.985 - kap * 0.60, 1.015 - kap * 0.60, iz.r);
            boya *= 1.0 - vec3(0.30, 0.36, 0.46) * smoothstep(0.52, 0.98, iz.b) * yan * kir * (0.6 + 0.8 * kuytu);
            vec3 pas = mix(vec3(0.115, 0.043, 0.020), vec3(0.27, 0.105, 0.040), iz.g); boya = mix(boya, pas * 1.4, smoothstep(0.90, 1.0, iz.b) * yan * kir * 0.42 * smoothstep(0.35, 0.8, mak));
            float par = kenar * k2 * smoothstep(0.35, 0.6, mak);
            boya = mix(boya, mix(vec3(0.235, 0.215, 0.19), mix(pas, vec3(0.42, 0.41, 0.40), par), k2), k1); me = par * k1 * 0.85; pu = mix(pu + 0.16 * (iz.g - 0.5) + 0.10 * kir * iz.b, mix(0.86, 0.42, par), k1); mkYuk = -0.0009 * k1 + 0.0011 * mak;
          } else if (tur == 1 || tur == 4) { // çıplak demir: işlek yerde parlar, kuytuda paslanır; baklava sac
            float bak = 0.0; if (tur == 4) { vec2 g = q * 38.0 / 0.74 * 0.74, c = fract(g) - 0.5; c = mod(floor(g.x) + floor(g.y), 2.0) < 0.5 ? vec2(c.x + c.y, c.x - c.y) : vec2(c.x - c.y, c.x + c.y); bak = smoothstep(0.17, 0.09, abs(c.y)) * smoothstep(0.60, 0.46, abs(c.x)) * uzak; }
            float pk = clamp(kir * 0.62 + kuytu * 0.35 * step(0.05, kir), 0.0, 0.92), ps = smoothstep(0.93 - pk, 1.07 - pk, iz.g * 0.7 + iz.r * 0.3) * (1.0 - 0.8 * bak);
            boya *= 0.72 + 0.50 * iz.r; boya = mix(boya, etk.rgb, etk.a);
            boya = mix(boya, mix(vec3(0.098, 0.040, 0.021), vec3(0.205, 0.088, 0.038), iz.r), ps * 0.85); boya = mix(boya, vec3(0.40), bak * 0.45);
            me = vYz.y * (1.0 - ps * 0.9); pu = mix(pu * (0.80 + 0.5 * iz.g), 0.88, ps); mkYuk = 0.0010 * ps * iz.r + 0.0024 * bak;
          } else if (tur == 6) { // delikli/panjurlu sac
            boya = mix(boya, etk.rgb * 0.8, etk.a); me = 0.3;
          } else { // lastik, plastik, döşeme, figür
            float kum = tur == 5 ? (0.86 + 0.14 * sin(q.x * 1500.0) * sin(q.y * 1500.0) * uzak) : 1.0; boya *= kum * (0.86 + 0.24 * mak + 0.06 * iz.r);
            boya = mix(boya, etk.rgb, etk.a); pu = mix(pu, 0.25, etk.a);
            if (tur == 2) { boya = mix(boya, boya * 1.9 + 0.012, smoothstep(0.80, 1.0, iz.r) * 0.6); kuytu = max(kuytu, 0.25); }
            pu = clamp(pu + 0.18 * (iz.r - 0.5), 0.05, 1.0); mkYuk = tur == 3 ? 0.0002 * iz.r : 0.0;
          }
        }
        float kr0 = step(0.03, kir), K = clamp((kir - 0.33) * 1.45, 0.0, 0.93), kb = iz.g * 0.72 + mak * 0.28;
        camur = smoothstep(0.96 - K, 1.05 - K, kb) * kr0; toz = kr0 * clamp(ust * ust * min(1.0, kir * 2.2) * (0.10 + 0.50 * iz.g) + kuytu * kir * 1.15 * (0.25 + 0.75 * iz.g) + kir * kir * 0.16, 0.0, 0.80);
        boya = mix(boya, vec3(0.375, 0.272, 0.168), toz * (1.0 - 0.5 * uIslakMk)); boya = mix(boya, vec3(0.232, 0.152, 0.084) * (0.62 + 0.62 * iz.r + 0.25 * mak), camur * 0.94);
        mkYuk += camur * (0.0030 + 0.0035 * iz.r);
        float kar = uKarMk * smoothstep(0.42, 0.72, ust + (mak - 0.5) * 0.35 + (iz.g - 0.5) * 0.15) * kr0 * (1.0 - 0.8 * kuytu);
        boya = mix(boya, vec3(0.84, 0.88, 0.94), kar); mkYuk += kar * 0.006 * iz.g;
        float ort = max(max(toz * 0.85, camur), kar); mkMe = me * (1.0 - ort); mkPu = mix(pu, 0.95, ort); mkYuk *= uzak;
        float isl = uIslakMk * kr0 * (0.35 + 0.65 * ust) * (1.0 - kar); boya *= 1.0 - 0.32 * isl * max(ort, 0.3); mkPu = mix(mkPu, 0.16, isl * 0.75);
        diffuseColor.rgb *= boya;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp(mkPu, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * mkMe;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = mkEgim(normal, -vViewPosition, mkYuk * 2.2);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mkIsik;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= mkAo; reflectedLight.indirectSpecular *= mkAo * mkAo; reflectedLight.directDiffuse *= mix(1.0, mkAo, 0.42); reflectedLight.directSpecular *= mix(1.0, mkAo, 0.6);`);
  };
  m.customProgramCacheKey = () => 'makine_boya3' + (sade ? 's' : '') + (hacim ? 'h' : '');
  return hacim ? m : (malzemeler[ad] = m);
}
// Cam: hafif yeşil, kenara doğru yansıyan, altı tozlu; yansıma saydamlıkla sönmez
export function makineCam() {
  if (malzemeler.cam) return malzemeler.cam;
  dokular();
  const m = Object.assign(new THREE.MeshStandardMaterial({ color: '#0d1714', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.30, depthWrite: false }), { name: 'makine_cam' });
  m.userData.eskitildi = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uIz = uIz;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMp, vMn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMp = position; vMn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMp, vMn; uniform sampler2D uIz; float mkToz = 0.0, mkYakin = 1.0;')
      .replace('#include <color_fragment>', `{ vec3 a = abs(vMn), p = vMp * 0.74; vec3 iz = texture2D(uIz, a.x > a.y && a.x > a.z ? p.zy : (a.y > a.z ? p.xz : p.xy)).rgb;
        mkToz = clamp(0.05 + 0.20 * smoothstep(0.45, 1.0, iz.g) + 0.10 * smoothstep(0.7, 1.0, iz.b) + 0.10 * smoothstep(0.93, 1.0, iz.r), 0.0, 0.5); mkYakin = smoothstep(1.0, 2.6, length(vViewPosition)); mkToz *= mix(0.32, 1.0, mkYakin); diffuseColor.a *= mix(0.22, 1.0, mkYakin); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.32, 0.22), mkToz * 0.8); diffuseColor.a = mix(diffuseColor.a, 0.75, mkToz); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + mkToz * 0.5;')
      .replace('#include <opaque_fragment>', `float mkF = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 4.0); diffuseColor.a = clamp(diffuseColor.a + mkF * mix(0.12, 0.55, mkYakin), 0.0, 1.0); outgoingLight = totalDiffuse + totalSpecular * (1.0 + mkF) * mix(0.10, 1.0, mkYakin) / max(diffuseColor.a, 0.12);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'makine_cam3';
  return (malzemeler.cam = m);
}

// ---------------- iskelet ----------------
// Kemikler sahnedeki gerçek nesnelerdir. Matrisler makinenin köküne göre yazılır: harita uzağındaki makinede titreme olmaz.
class MakineIskelet extends THREE.Skeleton {
  constructor(kok, kemikler) { super(kemikler, kemikler.map(() => new THREE.Matrix4())); this.kok = kok; this._t = new THREE.Matrix4(); this._m = new THREE.Matrix4(); }
  update() {
    this._t.copy(this.kok.matrixWorld).invert();
    for (let i = 0; i < this.bones.length; i++) this._m.multiplyMatrices(this._t, this.bones[i].matrixWorld).toArray(this.boneMatrices, i * 16);
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
export function govdeAgi(orgu, kok, kemikler, ad, kure, hacimSecenek = {}) {
  const hacim = hacimKur(orgu, kemikler, hacimSecenek), m = new THREE.SkinnedMesh(orgu.geometri(true, hacim), makineBoya('iskelet', hacim));
  m.name = ad; m.bindMode = THREE.DetachedBindMode; m.castShadow = m.receiveShadow = true;
  kok.add(m); kok.updateMatrixWorld(true);
  m.bind(new MakineIskelet(kok, kemikler), new THREE.Matrix4());
  m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(...kure.slice(0, 3)), kure[3]);
  m.boundingSphere = m.geometry.boundingSphere.clone();
  return ortam(m, m.material);
}
export function duzAg(orgu, ad, malzeme = makineBoya('duz'), golge = true) {
  const m = new THREE.Mesh(orgu.geometri(), malzeme);
  m.name = ad; m.castShadow = golge; m.receiveShadow = true;
  return ortam(m, malzeme, malzeme.name === 'makine_cam' ? 0.8 : 0.40, malzeme.name === 'makine_cam' ? 1.0 : 0.80);
}
export const ortamAgi = (m) => ortam(m, m.material); // örneklenmiş ağlar (palet pabucu, toprak)

// Hidrolik silindir: gövde A'da, piston B'de durur; ikisi de birbirine bakar, boyları değişmez (piston gövdeden çıkar).
// pozlar(): uzunluk aralığını ölçmek için eklemleri uçlara götüren işlevler. ciz(orgu, gövdeKemik, pistonKemik) sonra çağrılır.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
export function pistonKur(ust, A, bDugum, kademe = 1) {
  const D = Array.from({ length: kademe + 1 }, () => { const o = new THREE.Object3D(); ust.add(o); return o; });
  const P = {
    kemikler: D, enAz: Infinity, enCok: 0,
    boy() { ust.updateWorldMatrix(true, false); return ust.worldToLocal(bDugum.getWorldPosition(_b)).distanceTo(_a.set(...A)); },
    olc() { const L = P.boy(); P.enAz = Math.min(P.enAz, L); P.enCok = Math.max(P.enCok, L); },
    guncelle() {
      const L = P.boy(); _b.sub(_a).divideScalar(L || 1);
      D.forEach((o, i) => { o.quaternion.setFromUnitVectors(_z, _b); o.position.copy(_a).addScaledVector(_b, i === kademe ? L : kademe > 1 ? (L - P.govdeBoy) * i / kademe : 0); });
    },
    // tek kademeli: gövde kemikNo, piston kemikNo+1. xler: aynı eksende yan yana kaç silindir
    ciz(o, kemikNo, { r, xler = [0], boya, krom, celik }) {
      const Lb = P.govdeBoy = P.enAz - r * 1.5, Lp = Math.max(P.enCok - Lb + r * 1.5, r * 3);
      for (const x of xler) {
        o.kemik = kemikNo;
        o.silindir(celik, r * 0.95, r * 1.5, 12, [x, 0, 0]);                                   // dip gözü
        o.yer([x, 0, 0, 0, -Math.PI / 2, 0], () => o.torna(boya, [[r * 0.5, 0], [r * 0.5, r * 0.8], [r * 0.9, r], [Lb - r * 1.2, r], [Lb - r * 1.2, r * 1.16], [Lb - r * 0.1, r * 1.16], [Lb, r * 1.05], [Lb, 0]], 14));
        o.boru(celik, [[x, r * 0.8, r * 1.4], [x, r * 1.42, r * 2.2], [x, r * 1.42, Lb - r * 2.4], [x, r * 0.9, Lb - r * 1.1]], r * 0.17, 5, 8, true); // yağ borusu
        o.kemik = kemikNo + 1;
        o.silindir(celik, r * 0.95, r * 1.5, 12, [x, 0, 0]);
        o.boylama(krom, r * 0.52, Lp - r * 0.5, 12, x, 0, -(Lp + r * 0.5) / 2, { pah: 0 });
      }
    },
  };
  return P;
}

// ---------------- oturan operatör ----------------
// Kalça merkezi (0,0,0), yüzü +Z. eller: [sol, sağ] el konumu. Baretli, reflektörlü yelekli.
const OP = {
  yelek: yuzey('#ef6a1c', 0.85, 0, 0.12), serit: yuzey('#d9dfc6', 0.35, 0, 0), gomlek: yuzey('#3d4a5e', 0.9, 0, 0.1), pantolon: yuzey('#2c3850', 0.92, 0, 0.2),
  bot: yuzey('#2b221b', 0.7, 0, 0.3), ten: yuzey('#b98563', 0.62, 0, 0), sac: yuzey('#1d1713', 0.9, 0, 0), baret: yuzey('#f1c21e', 0.35, 0, 0.05), eldiven: yuzey('#8a7a5c', 0.9, 0, 0),
};
export function operatorKur({ eller = [[0.3, 0.22, 0.34], [-0.3, 0.22, 0.34]], ayak = 0.62, baret = '#f1c21e' } = {}) {
  const o = new Orgu(), B = yuzey(baret, 0.35, 0, 0.05);
  o.yer([0, 0, 0, -0.07, 0, 0], () => {
    o.yer([0, 0, 0], () => o.torna(OP.yelek, [[-0.07, 0], [-0.07, 0.13], [0, 0.165, OP.pantolon], [0.09, 0.16, OP.pantolon], [0.2, 0.158], [0.215, 0.163], [0.25, 0.166, OP.serit], [0.265, 0.168], [0.4, 0.182], [0.49, 0.165], [0.54, 0.11], [0.565, 0.06, OP.gomlek], [0.6, 0.055, OP.gomlek], [0.6, 0]], 14, [0, 0, 0, 0, 0, Math.PI / 2], { yum: 0.4 }), [1.12, 1, 0.74]);
    for (const s of [1, -1]) o.kutu(OP.serit, 0.035, 0.3, 0.012, [s * 0.1, 0.38, 0.128, -0.06]);
    o.cubuk(OP.ten, [0, 0.56, 0], [0, 0.66, 0.012], 0.05, 0.048, 10);
    o.geo(OP.ten, new THREE.SphereGeometry(1, 14, 12), [0, 0.735, 0.022], [0.076, 0.108, 0.092]);
    o.geo(OP.sac, new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), [0, 0.745, 0.008, -0.5], [0.081, 0.1, 0.094]);
    o.kutu(OP.ten, 0.022, 0.04, 0.03, [0, 0.727, 0.112, -0.2]);
    o.kutu(OP.sac, 0.06, 0.014, 0.014, [0, 0.701, 0.106]);
    for (const s of [1, -1]) { o.kutu(OP.sac, 0.03, 0.007, 0.01, [s * 0.03, 0.768, 0.104]); o.kutu(OP.sac, 0.016, 0.01, 0.008, [s * 0.03, 0.75, 0.105]); o.geo(OP.ten, new THREE.SphereGeometry(1, 6, 5), [s * 0.077, 0.735, 0.012], [0.012, 0.028, 0.018]); }
    o.yer([0, 0.785, 0.012, -0.08], () => {
      o.yer(null, () => o.torna(B, [[0, 0.118], [0.004, 0.121], [0.03, 0.112], [0.07, 0.098], [0.1, 0.066], [0.115, 0.03], [0.117, 0]], 18, [0, 0, 0, 0, 0, Math.PI / 2], { yum: 0.3 }), [0.94, 1, 1.12]);
      o.profilY(B, yuvar([[-0.09, 0.09], [0.09, 0.09], [0.07, 0.185], [-0.07, 0.185]], 0.05), 0.012, [0, 0.004, 0], { pah: 0 });
    });
  });
  [1, -1].forEach((s, i) => {
    const om = [s * 0.215, 0.47, -0.03], el = eller[i], y = [(om[0] + el[0]) / 2 + s * 0.05, Math.min(om[1], el[1]) + 0.02, (om[2] + el[2]) / 2 - 0.06];
    o.cubuk(OP.yelek, [s * 0.17, 0.485, -0.035], om, 0.066, 0.062, 8); o.cubuk(OP.gomlek, om, y, 0.054, 0.045, 8); o.cubuk(OP.gomlek, y, [el[0], el[1] + 0.01, el[2] - 0.05], 0.043, 0.032, 8);
    o.kutu(OP.eldiven, 0.062, 0.075, 0.085, [el[0], el[1], el[2], 0.2], { pah: 0.02 });
    const diz = [s * 0.15, 0.055, 0.44], bil = [s * 0.15, -0.34, ayak];
    o.cubuk(OP.pantolon, [s * 0.09, 0.02, 0.03], diz, 0.082, 0.062, 9); o.cubuk(OP.pantolon, diz, bil, 0.06, 0.045, 9);
    o.kutu(OP.bot, 0.095, 0.085, 0.27, [s * 0.15, -0.395, ayak + 0.06], { pah: 0.025, bic: (x, yy, z) => [0, yy > 0 && z > 0 ? -0.035 : 0, 0] });
  });
  return duzAg(o, 'operator', makineBoya('duz'), false);
}
