// Araç sacı: yarım gövde yüzeyini (x ≥ 0) üçgenlere böler, üstünden bölge keser (cam, far, ızgara, stop, kemer...), kesilen
// bölgeyi içeri ya da dışarı alıp kenarına duvar örer ve iki yana aynalayarak yığına (arac-ortak.js Yigin) yazar.
// Kesim çizgisi ağın kendi çizgilerine bağlı değildir: bölge kenarı ölçülen yerden, düzgün geçer; üst üste binen yama yoktur.
//   const g = new Sac(normal);  g.izgara(satir, sutun, (i, j) => [x, y, z]);  const cam = g.kes(bolge, 0.008);
//   yaz(yigin, cam.uc);  yaz(yigin, cam.duvar(derinlik));
// normal(p, tur) → [nx, ny, nz]: yüzeyin gerçek normali (ağ seyrek olsa da parlaklık düzgün kalır).
// Üçgen: { p: [a, b, c], n: [na, nb, nc], t: tur }. Yerel eksenler: +Z ileri, +X sol, +Y yukarı.

const kar = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const birim = (n) => { const L = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / L, n[1] / L, n[2] / L]; };
const uzak = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); };
// Noktanın kimliği: 12,5 µm'lik ızgarada tek sayı (yazı anahtardan çok daha hızlı); en 2,4 × 2,4 × 5,6 m'lik araca yeter
const anahtar = (p) => (Math.round(p[0] * 8e4) * 192000 + Math.round(p[1] * 8e4)) * 448000 + Math.round((p[2] + 2.8) * 8e4);

// ---------------------------------------------------------------------------------------------
// Bölge tanımları (işaretli uzaklık: içeride eksi)
// ---------------------------------------------------------------------------------------------
// Köşeleri yuvarlatılmış çokgen. noktalar: [[u, v, yarıçap?], ...]; r: verilmeyen köşelerin yarıçapı
export function cokgen(noktalar, r = 0, adim = 5) {
  const n = noktalar.length, P = [];
  for (let i = 0; i < n; i++) {
    const a = noktalar[(i + n - 1) % n], b = noktalar[i], c = noktalar[(i + 1) % n], rr = b[2] ?? r;
    const u = [a[0] - b[0], a[1] - b[1]], w = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lw = Math.hypot(...w);
    if (rr <= 0 || lu < 1e-6 || lw < 1e-6) { P.push([b[0], b[1]]); continue; }
    const cos = Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / lu / lw)), yari = Math.acos(cos) / 2;
    if (yari > 1.53) { P.push([b[0], b[1]]); continue; }
    const t = Math.min(rr / Math.tan(yari), lu * 0.49, lw * 0.49);
    const A = [b[0] + u[0] / lu * t, b[1] + u[1] / lu * t], B = [b[0] + w[0] / lw * t, b[1] + w[1] / lw * t];
    for (let q = 0; q <= adim; q++) { const s = q / adim, k = 1 - s; P.push([k * k * A[0] + 2 * k * s * b[0] + s * s * B[0], k * k * A[1] + 2 * k * s * b[1] + s * s * B[1]]); }
  }
  return P;
}
// Çokgene işaretli uzaklık
export function cokgenUzaklik(P) {
  const n = P.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return (x, y) => {
    const kx = Math.max(x0 - x, 0, x - x1), ky = Math.max(y0 - y, 0, y - y1);
    if (kx + ky > 0.12) return Math.hypot(kx, ky);
    let d = 1e9, ic = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = P[i], b = P[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1];
      const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-12))), dx = wx - ex * t, dy = wy - ey * t;
      d = Math.min(d, dx * dx + dy * dy);
      if ((a[1] > y) !== (b[1] > y) && x < ex * (y - a[1]) / ey + a[0]) ic = !ic;
    }
    return ic ? -Math.sqrt(d) : Math.sqrt(d);
  };
}
// (u, v) düzleminde çokgen bölgesi. izd(p) → [u, v]; kosul(p): yüzeyin yalnız ilgili yanı
export function bolge(noktalar, izd, { r = 0, kosul = null, adim = 5 } = {}) {
  const P = cokgen(noktalar, r, adim), f = cokgenUzaklik(P);
  const g = (p) => { if (kosul && !kosul(p)) return 1; const [u, v] = izd(p); return f(u, v); };
  g.cizgi = P; g.uv = f;
  return g;
}
export const YAN = (p) => [p[2], p[1]], YUZ = (p) => [p[0], p[1]], UST = (p) => [p[0], p[2]];

// ---------------------------------------------------------------------------------------------
export class Sac {
  // tol: sadeleştirmede yüzeyin en çok kayacağı pay (m; kesim kenarında üçte biri), aci: parlaklık normalinin en çok sapması (derece)
  constructor(normal, { tol = 0, aci = 3, kilit = new Set(), zincir = new Map() } = {}) { this.normal = normal; this.uc = []; this.tol = tol; this.aci = aci; this.kilit = kilit; this.zincir = zincir; this.temiz = false; }
  // satır × sütun ızgara (yüz: i artan × j artan çapraz çarpımı dışa bakar; ters: çevrilir)
  izgara(satir, sutun, nokta, { tur = 0, ters = false, normaller = null } = {}) {
    this.temiz = false;
    const P = [], N = [];
    for (let i = 0; i < satir; i++) for (let j = 0; j < sutun; j++) { const p = nokta(i, j); P.push(p); N.push(normaller?.(i, j, p) ?? this.normal(p, tur)); }
    const ek = (a, b, c) => { if (uzak(P[a], P[b]) < 1e-6 || uzak(P[b], P[c]) < 1e-6 || uzak(P[a], P[c]) < 1e-6) return; this.uc.push(ters ? { p: [P[a], P[c], P[b]], n: [N[a], N[c], N[b]], t: tur } : { p: [P[a], P[b], P[c]], n: [N[a], N[b], N[c]], t: tur }); };
    for (let i = 0; i < satir - 1; i++) for (let j = 0; j < sutun - 1; j++) {
      const a = i * sutun + j, b = a + 1, c = a + sutun, d = c + 1;
      if (uzak(P[a], P[d]) <= uzak(P[b], P[c])) { ek(a, c, d); ek(a, d, b); } else { ek(a, c, b); ek(b, c, d); }
    }
    return this;
  }
  // Bölgeyi yüzeyden ayırır: dönen { uc, kenar }; geri kalan this.uc içinde kalır. ince: kesim çizgisi boyunca en büyük kenar (m)
  kes(f, ince = 0.008, { delme = false, gecici = false } = {}) {
    const ic = [], dis = [], kenar = [], degmez = [], bak = new Map();
    // Bölme kararı kenarın kendisine bağlı: komşu iki üçgen ortak kenarı aynı yerden böler, arada boşluk kalmaz
    let is = []; for (const T of this.uc) { const a = f(T.p[0]), b = f(T.p[1]), c = f(T.p[2]); if (a > 0.2 && b > 0.2 && c > 0.2 && uzak(T.p[0], T.p[1]) < 0.36 && uzak(T.p[1], T.p[2]) < 0.36 && uzak(T.p[2], T.p[0]) < 0.36) dis.push(T); else is.push([T, a, b, c]); }
    const bolunur = (p, q, a, b) => { const L = uzak(p, q); return L > ince && Math.min(Math.abs(a), Math.abs(b)) < ((a < 0) !== (b < 0) ? 1e9 : L * 0.55); };
    const orta = (p, q, m, n) => { const x = p[0] + q[0], y = p[1] + q[1], z = p[2] + q[2], k = [x / 2, y / 2, z / 2], a = anahtar(k); let r = bak.get(a); if (!r) { r = [k, birim([m[0] + n[0], m[1] + n[1], m[2] + n[2]]), f(k)]; bak.set(a, r); } return r; };
    for (let tur = 0; tur < 9 && is.length; tur++) {
      const son = [];
      for (const k of is) {
        const [T, a, b, c] = k, [A, B, C] = T.p, [x, y, z] = T.n, t = T.t, u = bolunur(A, B, a, b), v = bolunur(B, C, b, c), w = bolunur(C, A, c, a), say = u + v + w;
        if (!say) { degmez.push(k); continue; }
        const ek = (p, q, r) => son.push([{ p: [p[0], q[0], r[0]], n: [p[1], q[1], r[1]], t }, p[2], q[2], r[2]]);
        const V = [[A, x, a], [B, y, b], [C, z, c]], O = [u && orta(A, B, x, y), v && orta(B, C, y, z), w && orta(C, A, z, x)];
        if (say === 3) { ek(V[0], O[0], O[2]); ek(O[0], V[1], O[1]); ek(O[2], O[1], V[2]); ek(O[0], O[1], O[2]); }
        else if (say === 1) { const i = u ? 0 : v ? 1 : 2, j = (i + 1) % 3, m = (i + 2) % 3; ek(V[i], O[i], V[m]); ek(O[i], V[j], V[m]); }
        else { const m = !u ? 0 : !v ? 1 : 2, i = (m + 1) % 3, j = (m + 2) % 3; // m → i kenarı bütün; öbür ikisi bölünür
          ek(O[i], V[j], O[j]); if (uzak(V[m][0], O[i][0]) < uzak(V[i][0], O[j][0])) { ek(V[m], V[i], O[i]); ek(V[m], O[i], O[j]); } else { ek(V[m], V[i], O[j]); ek(V[i], O[i], O[j]); } }
      }
      is = son;
    }
    for (const k of [...degmez, ...is]) {
      const T = k[0], d = [k[1], k[2], k[3]], s = [d[0] < 0, d[1] < 0, d[2] < 0], say = s[0] + s[1] + s[2];
      if (say === 3) { ic.push(T); continue; } if (say === 0) { dis.push(T); continue; }
      const tek = say === 1 ? s.indexOf(true) : s.indexOf(false), i = tek, j = (tek + 1) % 3, m = (tek + 2) % 3;
      const kes1 = (u, v) => { let t = d[u] / (d[u] - d[v]); if (t < 0.02) t = 0; else if (t > 0.98) t = 1; return { p: kar(T.p[u], T.p[v], t), n: birim(kar(T.n[u], T.n[v], t)) }; };
      const e = kes1(i, j), g = kes1(i, m), uc1 = { p: [T.p[i], e.p, g.p], n: [T.n[i], e.n, g.n], t: T.t };
      const iki = [{ p: [e.p, T.p[j], T.p[m]], n: [e.n, T.n[j], T.n[m]], t: T.t }, { p: [e.p, T.p[m], g.p], n: [e.n, T.n[m], g.n], t: T.t }];
      if (say === 1) { ic.push(uc1); dis.push(...iki); kenar.push([e, g]); } else { dis.push(uc1); ic.push(...iki); kenar.push([g, e]); }
    }
    if (!delme) this.uc = dis; // delme: yalnız kopyasını al, yüzey bütün kalsın
    const parca = new Sac(this.normal, this); parca.uc = ic; parca.kenar = this.tol && !gecici ? kenarBirlestir(kenar, this.tol / 3, this.kilit, this.zincir) : kenar; if (kenar.length) this.temiz = false;
    return parca;
  }
  // Kırık çizgisi: üçgenleri f = 0 boyunca böler, yeni köşeleri gerçek yüzeye oturtur (oturt(p) → p); yüzey bütün kalır
  kirik(f, oturt, ince = 0.02) {
    const parca = this.kes(f, ince, { gecici: true }), hepsi = [...this.uc, ...parca.uc], bak = new Map();
    const yer = (p, n, t) => { if (Math.abs(f(p)) > ince * 1.5) return [p, n]; const a = anahtar(p); let r = bak.get(a); if (!r) { const q = oturt(p, t); r = q ? [q, this.normal(q, t)] : [p, n]; bak.set(a, r); } return r; };
    for (const T of hepsi) for (let i = 0; i < 3; i++) { const [p, n] = yer(T.p[i], T.n[i], T.t); T.p[i] = p; T.n[i] = n; }
    this.uc = hepsi; this.temiz = false; return this;
  }
  // Kesimden kalan gereksiz küçük üçgenleri birleştirir (biçim tol, parlaklık aci içinde kalır). Kesim çizgisinin köşeleri iki
  // parçada da aynıdır (kilit), aradaki noktalar (zincir) iki yanda da silinir: parçalar arasında ışık sızan aralık kalmaz
  sadele() {
    if (this.temiz || !this.tol) return this;
    this.uc = ucgenBirlestir(this.uc, this.tol, this.aci, this.kilit, this.zincir); this.temiz = true; return this;
  }
  // Yüzeyi kaydırılmış kopya: d > 0 dışa; yon verilirse o doğrultuda (ör. ızgara tabanı düz geriye)
  kaydir(d, yon = null) {
    this.sadele(); const y = new Sac(this.normal, this); y.temiz = true; y.kenar = this.kenar?.map(([a, b]) => [kay(a, d, yon), kay(b, d, yon)]);
    y.uc = this.uc.map((T) => ({ p: T.p.map((p, i) => kay({ p, n: T.n[i] }, d, yon).p), n: T.n, t: T.t }));
    return y;
  }
  // Kesim kenarından d0 → d1 arası duvar. Yüzü bölgenin içine bakar; disa: dışa bakar (kabartma)
  duvar(d0, d1, { yon = null, disa = false } = {}) {
    this.sadele(); const uc = [];
    for (const [a, b] of this.kenar) {
      const A = kay(a, d0, yon).p, B = kay(b, d0, yon).p, C = kay(b, d1, yon).p, D = kay(a, d1, yon).p;
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
      let n = birim([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      // kenar yönü: bölge solda kalır; (kenar × içeri) bölgenin içine bakar
      const s = (d1 < d0) !== disa ? 1 : -1, m = [n[0] * s, n[1] * s, n[2] * s];
      if (s > 0) uc.push({ p: [A, B, C], n: [m, m, m] }, { p: [A, C, D], n: [m, m, m] }); else uc.push({ p: [A, C, B], n: [m, m, m] }, { p: [A, D, C], n: [m, m, m] });
    }
    return uc;
  }
}
function kay(k, d, yon) { const v = yon ?? k.n; return { p: [k.p[0] + v[0] * d, k.p[1] + v[1] * d, k.p[2] + v[2] * d], n: k.n }; }

// Üçgenleri yığına yazar: yarım → iki yan (ikiYan: 0 ikisi, 1 yalnız sol, -1 yalnız sağ). ters: arka yüzü yaz (iç döşeme)
export function yaz(y, uc, { yan = 0, ters = false, ofset = 0 } = {}) {
  if (uc instanceof Sac) uc = uc.sadele().uc;
  for (const T of uc) {
    let [a, b, c] = T.p, [na, nb, nc] = T.n;
    if (ofset) { a = [a[0] + na[0] * ofset, a[1] + na[1] * ofset, a[2] + na[2] * ofset]; b = [b[0] + nb[0] * ofset, b[1] + nb[1] * ofset, b[2] + nb[2] * ofset]; c = [c[0] + nc[0] * ofset, c[1] + nc[1] * ofset, c[2] + nc[2] * ofset]; }
    if (ters) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; na = na.map((q) => -q); nb = nb.map((q) => -q); nc = nc.map((q) => -q); }
    if (yan >= 0) y.ucgen(a, b, c, na, nb, nc);
    if (yan <= 0) y.ucgen([-a[0], a[1], a[2]], [-c[0], c[1], c[2]], [-b[0], b[1], b[2]], [-na[0], na[1], na[2]], [-nc[0], nc[1], nc[2]], [-nb[0], nb[1], nb[2]]);
  }
}
// Cam üçgenleri: ekle(p, n, rgba) biçiminde (arac dosyalarının camEkle'si)
export function camYaz(ekle, uc, rgba, { yan = 0, ofset = 0 } = {}) {
  const y = { ucgen(a, b, c, na, nb, nc) { ekle(a, na, rgba); ekle(b, nb, rgba); ekle(c, nc, rgba); } };
  yaz(y, uc, { yan, ofset });
}

// ---------------------------------------------------------------------------------------------
// Sadeleştirme: köşeyi komşusuna taşıyarak üçgen azaltır (dördüncül hata ölçüsü). Köşeler yerinden oynamaz, yalnız azalır;
// kalan köşelerin konumu ve normali gerçek yüzeyin değeridir. Kesim kenarı yalnız kendi üstünde kısalır.
// ---------------------------------------------------------------------------------------------
export function ucgenBirlestir(uc, tol, aci, kilit = null, zincir = null) {
  const bak = new Map(), P = [], N = [], F = [], komsu = [], cins = []; // cins: 1 kilitli, 2 kesim çizgisinin silinecek noktası
  for (const T of uc) {
    const v = T.p.map((p, i) => { const a = anahtar(p); let k = bak.get(a); if (k === undefined) { k = P.length; bak.set(a, k); P.push(zincir?.get(a) ?? p); // kesim çizgisinin ara noktası iki köşe arasındaki doğruya oturur: silinemese de aralık açmaz
      N.push(T.n[i]); komsu.push([]); cins.push(kilit?.has(a) ? 1 : zincir?.has(a) ? 2 : 0); } return k; });
    if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue;
    const f = F.length; F.push([v[0], v[1], v[2], T.t]); for (const k of v) komsu[k].push(f);
  }
  const n = P.length, Q = new Float64Array(n * 10), sapma = new Float64Array(n), olu = new Uint8Array(n), sinir = new Uint8Array(n);
  const duzlem = (k, a, b, c, d, w) => { const o = k * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const yuzN = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const kenarSay = new Map(), ka = (a, b) => (a < b ? a * n + b : b * n + a);
  for (const f of F) for (let i = 0; i < 3; i++) { const k = ka(f[i], f[(i + 1) % 3]); kenarSay.set(k, (kenarSay.get(k) ?? 0) + 1); }
  for (const f of F) {
    const m = yuzN(P[f[0]], P[f[1]], P[f[2]]), l = Math.hypot(m[0], m[1], m[2]); if (l < 1e-14) continue; const a = m[0] / l, b = m[1] / l, c = m[2] / l, p = P[f[0]], d = -(a * p[0] + b * p[1] + c * p[2]);
    for (let i = 0; i < 3; i++) {
      duzlem(f[i], a, b, c, d, 1); const j = (i + 1) % 3; if (kenarSay.get(ka(f[i], f[j])) !== 1) continue;
      const q = P[f[i]], r = P[f[j]], ex = r[0] - q[0], ey = r[1] - q[1], ez = r[2] - q[2]; let nx = ey * c - ez * b, ny = ez * a - ex * c, nz = ex * b - ey * a; const L = Math.hypot(nx, ny, nz); sinir[f[i]]++; sinir[f[j]]++; if (L < 1e-12) continue; nx /= L; ny /= L; nz /= L;
      const e = -(nx * q[0] + ny * q[1] + nz * q[2]); duzlem(f[i], nx, ny, nz, e, 9); duzlem(f[j], nx, ny, nz, e, 9); // kesim kenarı: pay üçte bir
    }
  }
  const hata = (u, v) => { const [x, y, z] = P[v]; let s = 0; for (const k of [u, v]) { const o = k * 10; s += Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; } return Math.abs(s); };
  const acik = (u) => { const m = new Set(); for (const f of komsu[u]) { const g = F[f]; for (let i = 0; i < 3; i++) if (g[i] !== u) m.add(g[i]); } return m; };
  const enAci = aci * Math.PI / 180;
  // u → v taşınabilir mi: üçgen ters dönmesin, incecik kalmasın, u'daki parlaklık normali korunsun. Dönen: normal sapması ya da -1
  const olur = (u, v, kat) => {
    const p = P[u], q = P[v], nu = N[u]; let enIyi = 1e9, kalan = 0;
    for (const fi of komsu[u]) {
      const f = F[fi]; if (f[0] === v || f[1] === v || f[2] === v) continue; kalan++;
      const k = f[0] === u ? 0 : f[1] === u ? 1 : 2, a = f[(k + 1) % 3], b = f[(k + 2) % 3], A = P[a], B = P[b], m0 = yuzN(p, A, B), m1 = yuzN(q, A, B), l0 = Math.hypot(...m0), l1 = Math.hypot(...m1);
      const en = Math.max(uzak(q, A), uzak(q, B), uzak(A, B)); if (l1 < en * en * (kat > 1 ? 0.0015 : 0.012)) return -1; // incecik üçgen olmasın (kesim çizgisi noktasında daha gevşek)
      if (l0 > 1e-13 && (m0[0] * m1[0] + m0[1] * m1[1] + m0[2] * m1[2]) < 0.8 * l0 * l1) return -1;
      // u yeni üçgenin (q, A, B) neresinde: oradaki ara normal
      const w = [0, 1, 2].map((i) => m1[i] / l1), s = (X, Y) => { const e = yuzN(p, X, Y); return (e[0] * w[0] + e[1] * w[1] + e[2] * w[2]) / l1; }; let wq = s(A, B), wa = s(B, q), wb = s(q, A); const dis = Math.max(0, -wq, -wa, -wb);
      wq = Math.max(0, wq); wa = Math.max(0, wa); wb = Math.max(0, wb); const t = wq + wa + wb || 1, na = N[a], nb = N[b], nv = N[v];
      const x = (wq * nv[0] + wa * na[0] + wb * nb[0]) / t, y = (wq * nv[1] + wa * na[1] + wb * nb[1]) / t, z = (wq * nv[2] + wa * na[2] + wb * nb[2]) / t, c = (x * nu[0] + y * nu[1] + z * nu[2]) / (Math.hypot(x, y, z) || 1);
      if (dis < 0.02) enIyi = Math.min(enIyi, Math.acos(Math.min(1, c)));
    }
    if (enIyi > 1e8) { const nv = N[v]; enIyi = kalan ? Math.acos(Math.min(1, nv[0] * nu[0] + nv[1] * nu[1] + nv[2] * nu[2])) : 1e9; } // kenarda: iki uç arası
    return sapma[u] + enIyi <= enAci * kat ? enIyi : -1;
  };
  const bekle = new Float64Array(n); // çevresi değişmeyen köşe, eşik bu değeri geçene kadar yeniden denenmez
  for (const pay of [0.02, 0.12, 0.45, 1, 1]) {
    for (let u = 0; u < n; u++) {
      if (olu[u] || cins[u] === 1 || !komsu[u].length || sinir[u] > 2) continue;
      const z = cins[u] === 2 && sinir[u] ? 3 : 1, esik = tol * tol * pay * pay * z * z; if (esik <= bekle[u]) continue;
      const ks = acik(u); let en = esik, sec = -1, sap = 0, alt = 1e9;
      if (sinir[u]) for (const v of [...ks]) { let c = 0; for (const f of komsu[u]) { const g = F[f]; if (g[0] === v || g[1] === v || g[2] === v) c++; } if (c !== 1) ks.delete(v); } // kenar köşesi yalnız kenar boyunca
      for (const v of ks) { const h = hata(u, v); if (h >= en) { if (h >= esik && h < alt) alt = h; continue; } const s = olur(u, v, z); if (s < 0) continue; en = h; sec = v; sap = s; }
      if (sec < 0) { bekle[u] = alt; continue; }
      const v = sec, ku = acik(u), kv = acik(v); let ortak = 0; for (const k of ku) if (kv.has(k)) ortak++;
      if (ortak !== (sinir[u] ? 1 : 2)) continue; // ağ düğümlenmesin
      for (const k of ku) bekle[k] = 0; for (const k of kv) bekle[k] = 0; bekle[v] = 0;
      for (const fi of komsu[u]) { const f = F[fi], i = f[0] === u ? 0 : f[1] === u ? 1 : 2; if (f[0] === v || f[1] === v || f[2] === v) { for (const k of [f[0], f[1], f[2]]) if (k !== u) komsu[k] = komsu[k].filter((q) => q !== fi); F[fi] = null; } else { f[i] = v; komsu[v].push(fi); } }
      for (let q = 0; q < 10; q++) Q[v * 10 + q] += Q[u * 10 + q]; sapma[v] = Math.max(sapma[v], sapma[u] + sap); olu[u] = 1; komsu[u] = [];
    }
  }
  return F.filter(Boolean).map((f) => ({ p: [P[f[0]], P[f[1]], P[f[2]]], n: [N[f[0]], N[f[1]], N[f[2]]], t: f[3] }));
}
// Kesim kenarı parçalarını zincire dizip düz giden ara noktaları atar
function kenarBirlestir(kenar, tol, kilit, zincir) {
  const son = new Map(), bas = new Set(); for (const k of kenar) { if (anahtar(k[0].p) === anahtar(k[1].p)) continue; son.set(anahtar(k[0].p), k); bas.add(anahtar(k[1].p)); }
  const cik = [], gez = (k0) => {
    const Z = [k0[0]]; let k = k0; while (k) { son.delete(anahtar(k[0].p)); Z.push(k[1]); k = son.get(anahtar(k[1].p)); }
    const kapali = anahtar(Z[0].p) === anahtar(Z[Z.length - 1].p), al = (a, b) => { // Douglas-Peucker
      let en = 0, m = -1; const A = Z[a].p, B = Z[b].p, d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
      for (let i = a + 1; i < b; i++) { const p = Z[i].p, t = L ? Math.max(0, Math.min(1, ((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1] + (p[2] - A[2]) * d[2]) / L)) : 0, h = Math.hypot(p[0] - A[0] - d[0] * t, p[1] - A[1] - d[1] * t, p[2] - A[2] - d[2] * t); if (h > en) { en = h; m = i; } }
      if (en > tol) { al(a, m); al(m, b); } else { cik.push([Z[a], Z[b]]); for (let i = a; i <= b; i++) { const k = anahtar(Z[i].p); if (i === a || i === b) { kilit.add(k); zincir.delete(k); } else if (!kilit.has(k)) { const p = Z[i].p, A = Z[a].p, B = Z[b].p, e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], t = ((p[0] - A[0]) * e[0] + (p[1] - A[1]) * e[1] + (p[2] - A[2]) * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1); zincir.set(k, kar(A, B, Math.max(0, Math.min(1, t)))); } } }
    };
    if (kapali && Z.length > 3) { const o = Z.length >> 1; al(0, o); al(o, Z.length - 1); } else al(0, Z.length - 1);
  };
  for (const k of kenar) if (!bas.has(anahtar(k[0].p)) && son.has(anahtar(k[0].p))) gez(k); // açık zincirler
  while (son.size) gez(son.values().next().value);
  return cik;
}
