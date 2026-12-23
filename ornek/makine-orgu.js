// İş makinelerinin ortak yapı takımı: pahlı parçalar (kutu, profil, torna, boru) tek geometriye örülür, hareketli
// parçalar kemikle oynar. Bir makinenin bütün boyalı gövdesi tek çizimdir (SkinnedMesh; her köşe tek kemiğe bağlı).
// Eskitme gölgelendiricide: köşelerde aşınan boya, alttan çamur, üst yüzeylerde toz, karda kar.
// Eksenler: +Z ileri, +X sol, +Y yukarı. Birim metre.
import * as THREE from './lib/three.module.js';

const _r = new THREE.Color();
// Yüzey: renk, pürüz, maden (0..1), kir (0..1), ışıldar mı
export const yuzey = (renk, pu, me = 0, kir = 0.35, isik = 0) => {
  _r.set(renk);
  return { r: Math.sqrt(_r.r), g: Math.sqrt(_r.g), b: Math.sqrt(_r.b), pu, me: isik ? 1 : me * 0.4, kir };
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
    this.p = []; this.n = []; this.c = []; this.u = []; this.k = [];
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
  // Üçgen: yönü normallerden kendisi bulur
  uc(a, b, c, na, nb, nc, y, kenar = 0) {
    const e = this.M.elements, q = this.NM.elements;
    const P = [a, b, c].map((v) => [e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]]);
    const N = [na, nb, nc].map((v) => birim([q[0] * v[0] + q[3] * v[1] + q[6] * v[2], q[1] * v[0] + q[4] * v[1] + q[7] * v[2], q[2] * v[0] + q[5] * v[1] + q[8] * v[2]]));
    const d = carp(cikar(P[1], P[0]), cikar(P[2], P[0]));
    if (nokta(d, d) < 1e-14) return;
    const s = nokta(d, [N[0][0] + N[1][0] + N[2][0], N[0][1] + N[1][1] + N[2][1], N[0][2] + N[1][2] + N[2][2]]) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of s) {
      const kir = Math.min(1, y.kir + (this.yerKiri && this.kemik === 0 ? Math.max(0, 1.15 - P[i][1]) * 0.42 * (y.kir > 0 ? 1 : 0) : 0));
      this.p.push(P[i][0], P[i][1], P[i][2]); this.n.push(N[i][0], N[i][1], N[i][2]);
      this.c.push(y.r, y.g, y.b, kir * 0.49 + (kenar ? 0.5 : 0)); this.u.push(y.pu, y.me); this.k.push(this.kemik);
    }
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
    if (Orgu.sade && pah < 0.012) pah = 0;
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
    if (Orgu.sade) n = Math.max(6, Math.round(n * 0.6));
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
    return this.torna(y, pah > 0 ? [[-L / 2, 0], [-L / 2, r - pah], [pah - L / 2, r], [L / 2 - pah, r2], [L / 2, r2 - pah], [L / 2, 0]] : [[-L / 2, 0], [-L / 2, r], [L / 2, r2], [L / 2, 0]], n, t);
  }
  dikey(y, r, L, n, x, yy, z, o) { return this.silindir(y, r, L, n, [x, yy, z, 0, 0, Math.PI / 2], o); } // Y ekseninde (r2 üst uç)
  boylama(y, r, L, n, x, yy, z, o) { return this.silindir(y, r, L, n, [x, yy, z, 0, -Math.PI / 2, 0], o); } // Z ekseninde (r2 ön uç)
  // A'dan B'ye yuvarlak uçlu çubuk
  cubuk(y, A, B, r, r2 = r, n = 8, duz = false) {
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
    if (Orgu.sade) { n = Math.max(4, n - 2); if (!keskin) parca = Math.ceil(parca * 0.6); }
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
  geometri(iskeletli = false) {
    const g = new THREE.BufferGeometry(), n = this.k.length, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), U = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127);
      for (let k = 0; k < 4; k++) C[i * 4 + k] = Math.round(Math.min(1, this.c[i * 4 + k]) * 255);
      U[i * 4] = Math.round(this.u[i * 2] * 255); U[i * 4 + 1] = Math.round(this.u[i * 2 + 1] * 255);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 4, true)); // x: pürüz, y: maden / ışık
    if (iskeletli) {
      const K = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { K[i * 4] = this.k[i]; W[i * 4] = 255; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(K, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
    }
    return g;
  }
}

// ---------------- boya malzemesi ----------------
const malzemeler = {};
export function makineBoya(ad = 'duz') { // iskeletli, örneklenmiş ve düz ağlar ayrı malzeme kullanır (aynı malzeme iki türde dönüşümlü derlenmesin)
  if (malzemeler[ad]) return malzemeler[ad];
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1 });
  m.name = 'makine_boya_' + ad;
  m.userData.eskitildi = true; // eskitme.js bir daha eskitmesin
  m.onBeforeCompile = (s) => {
    s.uniforms.uKarMk = globalThis.__agridaHavaU?.kar ?? { value: 0 }; // stiller/ortak.js HAVA_U
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vYz;\nvarying vec3 vMp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYz = uv; vMp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vYz; varying vec3 vMp; uniform float uKarMk; float mkOrt = 0.0;
      float mkH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float mkN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(mkH(i), mkH(i + vec3(1, 0, 0)), f.x), mix(mkH(i + vec3(0, 1, 0)), mkH(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(mkH(i + vec3(0, 0, 1)), mkH(i + vec3(1, 0, 1)), f.x), mix(mkH(i + vec3(0, 1, 1)), mkH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `
      {
        vec3 boya = vColor.rgb * vColor.rgb;
        float kenar = step(0.497, vColor.a), kir = clamp((vColor.a - 0.5 * kenar) * 2.05, 0.0, 1.0), isikli = step(0.9, vYz.y);
        float n1 = mkN(vMp * 2.9 + 11.0), n2 = mkN(vMp * 13.0 + 5.0), n3 = mkN(vMp * vec3(38.0, 7.0, 38.0) + 3.0);
        boya *= 0.90 + 0.18 * n1;
        float asinma = kenar * kir * smoothstep(0.50, 0.70, n2 * 0.62 + n1 * 0.42) + kir * smoothstep(0.80, 0.86, n2 * 0.7 + n3 * 0.35) * 0.7;
        boya = mix(boya, vec3(0.135, 0.118, 0.105), clamp(asinma, 0.0, 0.85) * (1.0 - isikli));
        float ust = max(0.0, inverseTransformDirection(normalize(vNormal), viewMatrix).y);
        float camur = smoothstep(0.42, 0.95, kir * (0.55 + 0.75 * n1 + 0.35 * n2));
        mkOrt = clamp(camur * 0.82 + ust * ust * min(1.0, kir * 2.2) * (0.10 + 0.34 * n1), 0.0, 0.88) * (1.0 - isikli);
        boya = mix(boya, vec3(0.262, 0.198, 0.132) * (0.8 + 0.4 * n2), mkOrt);
        float kar = uKarMk * smoothstep(0.42, 0.78, ust + (n1 - 0.5) * 0.4) * step(0.001, kir);
        boya = mix(boya, vec3(0.84, 0.88, 0.94), kar); mkOrt = max(mkOrt, kar);
        diffuseColor.rgb *= boya;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * mix(vYz.x, 0.95, mkOrt);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * min(1.0, vYz.y * 2.5) * step(vYz.y, 0.9) * (1.0 - mkOrt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * step(0.9, vYz.y) * 0.9;');
  };
  m.customProgramCacheKey = () => 'makine_boya1';
  return (malzemeler[ad] = m);
}
export function makineCam() {
  return (malzemeler.cam ??= Object.assign(new THREE.MeshStandardMaterial({ color: '#152530', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.36, depthWrite: false }), { name: 'makine_cam' }));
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
export function govdeAgi(orgu, kok, kemikler, ad, kure) {
  const m = new THREE.SkinnedMesh(orgu.geometri(true), makineBoya('iskelet'));
  m.name = ad; m.bindMode = THREE.DetachedBindMode; m.castShadow = m.receiveShadow = true;
  kok.add(m); kok.updateMatrixWorld(true);
  m.bind(new MakineIskelet(kok, kemikler), new THREE.Matrix4());
  m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(...kure.slice(0, 3)), kure[3]);
  m.boundingSphere = m.geometry.boundingSphere.clone();
  return m;
}
export function duzAg(orgu, ad, malzeme = makineBoya('duz'), golge = true) {
  const m = new THREE.Mesh(orgu.geometri(), malzeme);
  m.name = ad; m.castShadow = golge; m.receiveShadow = true;
  return m;
}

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
