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
// (u, v) düzleminde çokgen bölgesi. izd(p) → [u, v]; kosul(p): yüzeyin yalnız ilgili yanı (kosul.kutu: koşulun geçerli olabileceği kutu)
// kutu: bölgeyi içine alan [x0, x1, y0, y1, z0, z1]; bilinen üç izdüşümde kendiliğinden bulunur, kesimde uzaktaki üçgenler hesapsız geçilir
export function bolge(noktalar, izd, { r = 0, kosul = null, adim = 5, kutu = null } = {}) {
  const P = cokgen(noktalar, r, adim), f = cokgenUzaklik(P);
  const g = (p) => { if (kosul && !kosul(p)) return 1; const [u, v] = izd(p); return f(u, v); };
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of P) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const a = kutu ?? (izd === YAN ? [-9, 9, v0, v1, u0, u1] : izd === YUZ ? [u0, u1, v0, v1, -9, 9] : izd === UST ? [u0, u1, -9, 9, v0, v1] : null), b = kosul?.kutu;
  g.kutu = a && b ? a.map((q, i) => (i & 1 ? Math.min(q, b[i]) : Math.max(q, b[i]))) : a ?? b ?? null;
  g.cizgi = P; g.uv = f;
  return g;
}
export const YAN = (p) => [p[2], p[1]], YUZ = (p) => [p[0], p[1]], UST = (p) => [p[0], p[2]];

// Üçgenin bütün köşeleri kutunun aynı yanından 0,2 m'den uzakta mı (bölge ona değemez); kenarları 0,36 m'den kısa mı (0,2 / 0,55: bölünmez)
const disarida = (K, A, B, C) => (A[2] < K[4] - 0.2 && B[2] < K[4] - 0.2 && C[2] < K[4] - 0.2) || (A[2] > K[5] + 0.2 && B[2] > K[5] + 0.2 && C[2] > K[5] + 0.2) || (A[1] < K[2] - 0.2 && B[1] < K[2] - 0.2 && C[1] < K[2] - 0.2) || (A[1] > K[3] + 0.2 && B[1] > K[3] + 0.2 && C[1] > K[3] + 0.2) || (A[0] < K[0] - 0.2 && B[0] < K[0] - 0.2 && C[0] < K[0] - 0.2) || (A[0] > K[1] + 0.2 && B[0] > K[1] + 0.2 && C[0] > K[1] + 0.2);
const kisa = (A, B, C) => uzak(A, B) < 0.36 && uzak(B, C) < 0.36 && uzak(C, A) < 0.36;

// ---------------------------------------------------------------------------------------------
export class Sac {
  // tol: sadeleştirmede yüzeyin en çok kayacağı pay (m; kesim kenarında üçte biri), aci: parlaklık normalinin en çok sapması (derece)
  // uyum: kesim çizgisi bir kenar boyunca bu paydan (m) az eğriliyorsa kenar ince boya inmeden bırakılır (en çok 5 × ince; 0: hep ince)
  constructor(normal, { tol = 0, aci = 3, uyum = 0, kilit = new Set(), zincir = new Map() } = {}) { this.normal = normal; this.uc = []; this.tol = tol; this.aci = aci; this.uyum = uyum; this.kilit = kilit; this.zincir = zincir; this.temiz = false; }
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
  // f.kutu = [x0, x1, y0, y1, z0, z1] verilirse (bölgeyi içine alan kutu) uzaktaki üçgenlerde f hiç hesaplanmaz; sonuç değişmez
  kes(f, ince = 0.008, { delme = false, gecici = false } = {}) {
    const ic = [], dis = [], kenar = [], dT = [], dD = [], bak = new Map(), K = f.kutu ?? null;
    // Bölme kararı kenarın kendisine bağlı: komşu iki üçgen ortak kenarı aynı yerden böler, arada boşluk kalmaz
    let iT = [], iD = [];
    for (const T of this.uc) {
      const p = T.p, A = p[0], B = p[1], C = p[2]; if (K && disarida(K, A, B, C) && kisa(A, B, C)) { dis.push(T); continue; }
      const a = f(A), b = f(B), c = f(C); if (a > 0.2 && b > 0.2 && c > 0.2 && kisa(A, B, C)) dis.push(T); else { iT.push(T); iD.push(a, b, c); }
    }
    const uyum = this.uyum, bolunur = (p, q, a, b) => { const L = uzak(p, q); if (L <= ince || ((a < 0) === (b < 0) && Math.min(Math.abs(a), Math.abs(b)) >= L * 0.55)) return false; return !uyum || L > ince * 5 || Math.abs(f([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]) - (a + b) / 2) > uyum; };
    const orta = (p, q, m, n) => { const x = p[0] + q[0], y = p[1] + q[1], z = p[2] + q[2], k = [x / 2, y / 2, z / 2], a = anahtar(k); let r = bak.get(a); if (!r) { r = [k, birim([m[0] + n[0], m[1] + n[1], m[2] + n[2]]), f(k)]; bak.set(a, r); } return r; };
    for (let tur = 0; tur < 9 && iT.length; tur++) {
      const sT = [], sD = [], ek = (p, q, r, t) => { sT.push({ p: [p[0], q[0], r[0]], n: [p[1], q[1], r[1]], t }); sD.push(p[2], q[2], r[2]); };
      for (let k = 0; k < iT.length; k++) {
        const T = iT[k], p = T.p, A = p[0], B = p[1], C = p[2], a = iD[k * 3], b = iD[k * 3 + 1], c = iD[k * 3 + 2], u = bolunur(A, B, a, b), v = bolunur(B, C, b, c), w = bolunur(C, A, c, a), say = u + v + w;
        if (!say) { dT.push(T); dD.push(a, b, c); continue; }
        const [x, y, z] = T.n, t = T.t, V = [[A, x, a], [B, y, b], [C, z, c]], O = [u && orta(A, B, x, y), v && orta(B, C, y, z), w && orta(C, A, z, x)];
        if (say === 3) { ek(V[0], O[0], O[2], t); ek(O[0], V[1], O[1], t); ek(O[2], O[1], V[2], t); ek(O[0], O[1], O[2], t); }
        else if (say === 1) { const i = u ? 0 : v ? 1 : 2, j = (i + 1) % 3, m = (i + 2) % 3; ek(V[i], O[i], V[m], t); ek(O[i], V[j], V[m], t); }
        else { const m = !u ? 0 : !v ? 1 : 2, i = (m + 1) % 3, j = (m + 2) % 3; // m → i kenarı bütün; öbür ikisi bölünür
          ek(O[i], V[j], O[j], t); if (uzak(V[m][0], O[i][0]) < uzak(V[i][0], O[j][0])) { ek(V[m], V[i], O[i], t); ek(V[m], O[i], O[j], t); } else { ek(V[m], V[i], O[j], t); ek(V[i], O[i], O[j], t); } }
      }
      iT = sT; iD = sD;
    }
    const ayir = (T, d0, d1, d2) => {
      const s0 = d0 < 0, s1 = d1 < 0, s2 = d2 < 0, say = s0 + s1 + s2; if (say === 3) { ic.push(T); return; } if (say === 0) { dis.push(T); return; }
      const d = [d0, d1, d2], i = say === 1 ? (s0 ? 0 : s1 ? 1 : 2) : (!s0 ? 0 : !s1 ? 1 : 2), j = (i + 1) % 3, m = (i + 2) % 3;
      const kes1 = (u, v) => { let t = d[u] / (d[u] - d[v]); if (t < 0.02) t = 0; else if (t > 0.98) t = 1; return { p: kar(T.p[u], T.p[v], t), n: birim(kar(T.n[u], T.n[v], t)) }; };
      const e = kes1(i, j), g = kes1(i, m), uc1 = { p: [T.p[i], e.p, g.p], n: [T.n[i], e.n, g.n], t: T.t };
      const iki = [{ p: [e.p, T.p[j], T.p[m]], n: [e.n, T.n[j], T.n[m]], t: T.t }, { p: [e.p, T.p[m], g.p], n: [e.n, T.n[m], g.n], t: T.t }];
      if (say === 1) { ic.push(uc1); dis.push(iki[0], iki[1]); kenar.push([e, g]); } else { dis.push(uc1); ic.push(iki[0], iki[1]); kenar.push([g, e]); }
    };
    for (let k = 0; k < dT.length; k++) ayir(dT[k], dD[k * 3], dD[k * 3 + 1], dD[k * 3 + 2]);
    for (let k = 0; k < iT.length; k++) ayir(iT[k], iD[k * 3], iD[k * 3 + 1], iD[k * 3 + 2]);
    if (!delme) this.uc = dis; // delme: yalnız kopyasını al, yüzey bütün kalsın
    const parca = new Sac(this.normal, this); parca.uc = ic; parca.kenar = this.tol && !gecici ? kenarBirlestir(kenar, this.tol / 3, this.kilit, this.zincir) : kenar; if (kenar.length) this.temiz = false;
    return parca;
  }
  // Kırık çizgisi: üçgenleri f = 0 boyunca böler, yeni köşeleri gerçek yüzeye oturtur (oturt(p) → p); yüzey bütün kalır
  kirik(f, oturt, ince = 0.02) {
    const parca = this.kes(f, ince, { gecici: true }), hepsi = this.uc.concat(parca.uc), bak = new Map(), K = f.kutu ?? null;
    for (const T of hepsi) {
      const P = T.p, N = T.n; if (K && disarida(K, P[0], P[1], P[2])) continue;
      for (let i = 0; i < 3; i++) { const p = P[i]; if (Math.abs(f(p)) > ince * 1.5) continue; const a = anahtar(p); let r = bak.get(a); if (!r) { const q = oturt(p, T.t); r = q ? [q, this.normal(q, T.t)] : [p, N[i]]; bak.set(a, r); } P[i] = r[0]; N[i] = r[1]; }
    }
    this.uc = hepsi; this.temiz = false; return this;
  }
  // Arka arkaya çok kesimi yalnız kutuya yakın üçgenlerle yapar: uzaktakiler her seferinde yeniden taranmaz
  yerel(K, is) {
    const uzakta = [], yakin = []; for (const T of this.uc) { const p = T.p; (disarida(K, p[0], p[1], p[2]) && kisa(p[0], p[1], p[2]) ? uzakta : yakin).push(T); }
    this.uc = yakin; is(this); this.uc = uzakta.concat(this.uc); return this;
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
  const bak = new Map(), P = [], N = [], komsu = [], cins = [], F = new Int32Array(uc.length * 3), tur = []; // cins: 1 kilitli, 2 kesim çizgisinin silinecek noktası
  let m = 0; const v = [0, 0, 0];
  for (const T of uc) {
    for (let i = 0; i < 3; i++) { const p = T.p[i], a = anahtar(p); let k = bak.get(a); if (k === undefined) { k = P.length; bak.set(a, k); P.push(zincir?.get(a) ?? p); // kesim çizgisinin ara noktası iki köşe arasındaki doğruya oturur: silinemese de aralık açmaz
      N.push(T.n[i]); komsu.push([]); cins.push(kilit?.has(a) ? 1 : zincir?.has(a) ? 2 : 0); } v[i] = k; }
    if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue;
    F[m * 3] = v[0]; F[m * 3 + 1] = v[1]; F[m * 3 + 2] = v[2]; tur.push(T.t); komsu[v[0]].push(m); komsu[v[1]].push(m); komsu[v[2]].push(m); m++;
  }
  // Telefonda da hızlı koşsun diye bütün sayılar düz dizilerde: iç döngülerde yeni nesne yaratılmaz
  const n = P.length, X = new Float64Array(n * 3), R = new Float64Array(n * 3), Q = new Float64Array(n * 10), kendi = new Float64Array(n), sapma = new Float64Array(n), olu = new Uint8Array(n), sinir = new Uint8Array(n), sil = new Uint8Array(m);
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { X[i * 3 + q] = P[i][q]; R[i * 3 + q] = N[i][q]; }
  const duzlem = (k, a, b, c, d, w) => { const o = k * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const tekKenar = (a, b) => { let c = 0; const L = komsu[a]; for (let i = 0; i < L.length; i++) { const o = L[i] * 3; if (F[o] === b || F[o + 1] === b || F[o + 2] === b) c++; } return c === 1; };
  for (let f = 0; f < m; f++) {
    const o = f * 3, p = F[o] * 3, q = F[o + 1] * 3, r = F[o + 2] * 3, ux = X[q] - X[p], uy = X[q + 1] - X[p + 1], uz = X[q + 2] - X[p + 2], vx = X[r] - X[p], vy = X[r + 1] - X[p + 1], vz = X[r + 2] - X[p + 2];
    const mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx, l = Math.hypot(mx, my, mz); if (l < 1e-14) continue; const a = mx / l, b = my / l, c = mz / l, d = -(a * X[p] + b * X[p + 1] + c * X[p + 2]);
    for (let i = 0; i < 3; i++) {
      const g = F[o + i], h = F[o + (i + 1) % 3]; duzlem(g, a, b, c, d, 1); if (!tekKenar(g, h)) continue;
      const g3 = g * 3, h3 = h * 3, ex = X[h3] - X[g3], ey = X[h3 + 1] - X[g3 + 1], ez = X[h3 + 2] - X[g3 + 2]; let nx = ey * c - ez * b, ny = ez * a - ex * c, nz = ex * b - ey * a; const L = Math.hypot(nx, ny, nz); sinir[g]++; sinir[h]++; if (L < 1e-12) continue; nx /= L; ny /= L; nz /= L;
      const e = -(nx * X[g3] + ny * X[g3 + 1] + nz * X[g3 + 2]); duzlem(g, nx, ny, nz, e, 9); duzlem(h, nx, ny, nz, e, 9); // kesim kenarı: pay üçte bir
    }
  }
  const olc = (k, x, y, z) => { const o = k * 10; return Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; };
  for (let i = 0; i < n; i++) kendi[i] = olc(i, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
  const enAci = aci * Math.PI / 180, iz = new Int32Array(n), say = new Int32Array(n), ks = [], ku = []; let damga = 0;
  const cevre = (u, d) => { damga++; d.length = 0; const L = komsu[u]; for (let i = 0; i < L.length; i++) { const o = L[i] * 3; for (let q = o; q < o + 3; q++) { const k = F[q]; if (k === u) continue; if (iz[k] === damga) say[k]++; else { iz[k] = damga; say[k] = 1; d.push(k); } } } return d; };
  // u → v taşınabilir mi: üçgen ters dönmesin, incecik kalmasın, u'daki parlaklık normali korunsun. Dönen: normal sapması ya da -1
  const olur = (u, v, kat) => {
    const u3 = u * 3, v3 = v * 3, px = X[u3], py = X[u3 + 1], pz = X[u3 + 2], qx = X[v3], qy = X[v3 + 1], qz = X[v3 + 2], nx = R[u3], ny = R[u3 + 1], nz = R[u3 + 2], vx = R[v3], vy = R[v3 + 1], vz = R[v3 + 2];
    const L = komsu[u], incelik = kat > 1 ? 0.0015 : 0.012; let enC = -2, kalan = 0;
    for (let i = 0; i < L.length; i++) {
      const o = L[i] * 3, f0 = F[o], f1 = F[o + 1], f2 = F[o + 2]; if (f0 === v || f1 === v || f2 === v) continue; kalan++;
      const a = (f0 === u ? f1 : f1 === u ? f2 : f0) * 3, b = (f0 === u ? f2 : f1 === u ? f0 : f1) * 3, ax = X[a], ay = X[a + 1], az = X[a + 2], bx = X[b], by = X[b + 1], bz = X[b + 2];
      const ux = ax - qx, uy = ay - qy, uz = az - qz, wx = bx - qx, wy = by - qy, wz = bz - qz, m1x = uy * wz - uz * wy, m1y = uz * wx - ux * wz, m1z = ux * wy - uy * wx, l1 = Math.sqrt(m1x * m1x + m1y * m1y + m1z * m1z);
      const en = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, wx * wx + wy * wy + wz * wz, (ax - bx) * (ax - bx) + (ay - by) * (ay - by) + (az - bz) * (az - bz))); if (l1 < en * en * incelik) return -1; // incecik üçgen olmasın (kesim çizgisi noktasında daha gevşek)
      const cx = ax - px, cy = ay - py, cz = az - pz, dx = bx - px, dy = by - py, dz = bz - pz, m0x = cy * dz - cz * dy, m0y = cz * dx - cx * dz, m0z = cx * dy - cy * dx, l0 = Math.sqrt(m0x * m0x + m0y * m0y + m0z * m0z);
      if (l0 > 1e-13 && m0x * m1x + m0y * m1y + m0z * m1z < 0.8 * l0 * l1) return -1;
      // u yeni üçgenin (q, A, B) neresinde: oradaki ara normal
      const w0 = m1x / l1, w1 = m1y / l1, w2 = m1z / l1, gx = qx - px, gy = qy - py, gz = qz - pz;
      let wq = (m0x * w0 + m0y * w1 + m0z * w2) / l1, wa = ((dy * gz - dz * gy) * w0 + (dz * gx - dx * gz) * w1 + (dx * gy - dy * gx) * w2) / l1, wb = ((gy * cz - gz * cy) * w0 + (gz * cx - gx * cz) * w1 + (gx * cy - gy * cx) * w2) / l1;
      if (-wq >= 0.02 || -wa >= 0.02 || -wb >= 0.02) continue;
      wq = Math.max(0, wq); wa = Math.max(0, wa); wb = Math.max(0, wb); const t = wq + wa + wb || 1;
      const x = (wq * vx + wa * R[a] + wb * R[b]) / t, y = (wq * vy + wa * R[a + 1] + wb * R[b + 1]) / t, z = (wq * vz + wa * R[a + 2] + wb * R[b + 2]) / t, c = (x * nx + y * ny + z * nz) / (Math.sqrt(x * x + y * y + z * z) || 1);
      if (c > enC) enC = c;
    }
    if (enC < -1.5) { if (!kalan) return -1; enC = vx * nx + vy * ny + vz * nz; } // kenarda: iki uç arası
    const s = Math.acos(Math.min(1, enC)); return sapma[u] + s <= enAci * kat ? s : -1;
  };
  const cikar = (L, f) => { let i = L.indexOf(f); if (i < 0) return; for (; i < L.length - 1; i++) L[i] = L[i + 1]; L.length--; };
  const bekle = new Float64Array(n); // çevresi değişmeyen köşe, eşik bu değeri geçene kadar yeniden denenmez
  for (const pay of [0.02, 0.12, 0.45, 1, 1]) {
    for (let u = 0; u < n; u++) {
      if (olu[u] || cins[u] === 1 || !komsu[u].length || sinir[u] > 2) continue;
      const z = cins[u] === 2 && sinir[u] ? 3 : 1, esik = tol * tol * pay * pay * z * z; if (esik <= bekle[u]) continue;
      cevre(u, ks); let en = esik, sec = -1, sap = 0, alt = 1e9;
      for (let i = 0; i < ks.length; i++) {
        const v = ks[i]; if (sinir[u] && say[v] !== 1) continue; // kenar köşesi yalnız kenar boyunca
        const h = Math.abs(olc(u, X[v * 3], X[v * 3 + 1], X[v * 3 + 2]) + kendi[v]); if (h >= en) { if (h >= esik && h < alt) alt = h; continue; } const s = olur(u, v, z); if (s < 0) continue; en = h; sec = v; sap = s;
      }
      if (sec < 0) { bekle[u] = alt; continue; }
      const v = sec; cevre(v, ku); let ortak = 0; for (let i = 0; i < ks.length; i++) if (iz[ks[i]] === damga) ortak++;
      if (ortak !== (sinir[u] ? 1 : 2)) continue; // ağ düğümlenmesin
      for (let i = 0; i < ks.length; i++) bekle[ks[i]] = 0; for (let i = 0; i < ku.length; i++) bekle[ku[i]] = 0; bekle[v] = 0;
      const L = komsu[u]; for (let i = 0; i < L.length; i++) { const f = L[i], o = f * 3; if (F[o] === v || F[o + 1] === v || F[o + 2] === v) { for (let q = o; q < o + 3; q++) if (F[q] !== u) cikar(komsu[F[q]], f); sil[f] = 1; } else { F[F[o] === u ? o : F[o + 1] === u ? o + 1 : o + 2] = v; komsu[v].push(f); } }
      for (let q = 0; q < 10; q++) Q[v * 10 + q] += Q[u * 10 + q]; kendi[v] = olc(v, X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); sapma[v] = Math.max(sapma[v], sapma[u] + sap); olu[u] = 1; komsu[u] = [];
    }
  }
  const cik = []; for (let f = 0; f < m; f++) if (!sil[f]) { const a = F[f * 3], b = F[f * 3 + 1], c = F[f * 3 + 2]; cik.push({ p: [P[a], P[b], P[c]], n: [N[a], N[b], N[c]], t: tur[f] }); }
  return cik;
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
