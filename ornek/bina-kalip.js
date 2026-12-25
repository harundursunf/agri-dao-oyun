// Kalıplı binalar: kendine özgü planı olan yapılar (TOKİ blokları, lojman, Devlet Hastanesi, okul, belediye …). Mahalle verisinde binaya
// "kalip":"ad" yazılır, bina.js gövdeyi buraya çizdirir; gece ışığı, uzakta sadeleşme, çarpışma ve bellek düzeni öbür binalarla ortaktır.
// Kaynak: plan ve çatı uydudan (4 piksel/m); TOKİ, lojman, hastanenin batı yüzü, okulun kuzeybatı yüzü ve yolun karşısındaki apartmanlar kullanıcının
// verdiği iki videodan. Videoda görünmeyen yüzler (hastanenin doğusu, TOKİ'nin arka yüzleri, avlular) ve belediyenin cephesi TAHMİNDİR.
// Yerel çerçeve: a → u, b → v (v, u'nun sağı). kn(a0,b0,a1,b1): dışı sağında kalan duvar; s, dışarıdan bakana göre soldan sağa artar.
import * as THREE from './lib/three.module.js';
import { TIP, kodUV, cepheKayit } from './bina-cephe.js';

const CATI = '#9c3f40', BEYAZ = '#efece3', FASYA = '#6f2c2f', KOYU = '#3a3f46';
class Cizer {
  constructor(t, zemin, Y, F, kot, yer, sade) { Object.assign(this, { t, zemin, Y, F, kot, yer, sade, mobil: Y.mobil, ince: !sade && !Y.mobil }); this.tab = []; }
  w(a, b) { const F = this.F; return [F.ox + F.ux * a + F.vx * b, F.oz + F.uz * a + F.vz * b]; }
  kn(a0, b0, a1, b1) { const [ax, az] = this.w(a0, b0), [bx, bz] = this.w(a1, b1), L = Math.hypot(bx - ax, bz - az) || 1, ex = (bx - ax) / L, ez = (bz - az) / L; return { ax, az, bx, bz, L, ex, ez, nx: -ez, nz: ex }; }
  // duvar parçası; pen: { c0: ilk pencerenin ortası (s), P: aralık, n: sayı, W, H, alt, katY, kot, cer, stil }: pencereler gölgelendiricide boyanır
  duvar(E, s0, s1, y0, y1, renk, pen = null, { o = 0, tip = TIP.SIVA } = {}) {
    if (s1 - s0 < 0.02 || y1 - y0 < 0.02) return; const { t } = this, c = this.Y.rk(renk);
    if (pen?.sira) { const yS = (pen.kot ?? this.kot) + pen.sira * (pen.katY ?? 2.8); if (yS < y1 - 0.02) { this.duvar(E, s0, s1, yS, y1, renk, null, { o, tip }); y1 = yS; } } // sira: kaç pencere sırası; üstü düz
    let K = 0, s_ = 0, nB = 0, ky = this.kot;
    if (pen) { const P = pen.P ?? 3; K = cepheKayit({ P, W: pen.W ?? 1.3, H: pen.H ?? 1.35, alt: pen.alt ?? 0.9, katY: pen.katY ?? 2.8, zY: 0.5, bAr: 1, cerceve: pen.cer ?? '#e9e6df', stil: pen.stil ?? 0 }); s_ = pen.c0 - P / 2; nB = pen.n ?? 1; ky = pen.kot ?? this.kot; }
    const p = (s, y) => { const k = kodUV(K, s - s_, tip, nB, Math.max(0.46, y - ky + 0.5)); return t.nokta(E.ax + E.ex * s + E.nx * o, y, E.az + E.ez * s + E.nz * o, c, k[0], k[1]); };
    // pencereli parçada kat tabanının altı ayrı dörtgen: kırpılan yükseklik kat çizgisini bozmasın
    const kes = pen && y0 < ky - 0.03 && y1 > ky ? [y0, ky, y1] : [y0, y1];
    for (let i = 1; i < kes.length; i++) { const v = [p(s0, kes[i - 1]), p(s1, kes[i - 1]), p(s1, kes[i]), p(s0, kes[i])]; t.ucgen(v[0], v[1], v[2]); t.ucgen(v[0], v[2], v[3]); }
  }
  kutu(E, s0, s1, o0, o1, y0, y1, renk, alt = false, tip = TIP.SIVA) { this.Y.kutu(this.t, E, s0, s1, o0, o1, y0, y1, this.Y.rk(renk), alt, tip, this.kot - 1); }
  // eksenlere hizalı kutu (a, b çerçevesinde)
  blok(a0, a1, b0, b1, y0, y1, renk, tip = TIP.SIVA, alt = false) { this.kutu(this.kn(a0, b1, a1, b1), 0, a1 - a0, -(b1 - b0), 0, y0, y1, renk, alt, tip); }
  // dışbükey yüzey [[a, b, y], …]; ilk kenar saçak: sac olukları ona dik iner
  yuzey(q, renk, { tip = TIP.SAC, dis = [0, 1, 0], ton = 1 } = {}) {
    const { t } = this, c = ton === 1 ? this.Y.rk(renk) : this.Y.rk(renk).clone().multiplyScalar(ton), P = q.map(([a, b, y]) => [...this.w(a, b), y]), dx = P[1][0] - P[0][0], dz = P[1][1] - P[0][1], L = Math.hypot(dx, dz) || 1;
    const v = P.map(([x, z, y]) => { const k = kodUV(0, ((x - P[0][0]) * dx + (z - P[0][1]) * dz) / L + 40, tip, 0, 1); return t.nokta(x, y, z, c, k[0], k[1]); }), F = this.F, d = [F.ux * dis[0] + F.vx * dis[2], dis[1], F.uz * dis[0] + F.vz * dis[2]];
    for (let i = 2; i < v.length; i++) t.yonlu(v[0], v[i - 1], v[i], ...d);
  }
  // yatay çokgen
  dosem(p, y, renk, tip = TIP.DAM, yon = 1) {
    const { t } = this, c = this.Y.rk(renk), v2 = p.map(([a, b]) => new THREE.Vector2(a, b)), bas = t.n;
    for (const [a, b] of p) { const [x, z] = this.w(a, b), k = kodUV(0, a - p[0][0] + 60, tip, 0, 1); t.nokta(x, y, z, c, k[0], k[1]); }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v2, [])) t.yonlu(bas + i, bas + j, bas + k, 0, yon, 0);
  }
  // kırma çatı: mahya uzun eksende; tas: saçak taşması; e: eğim (yükseklik/yatay)
  kirma(a0, a1, b0, b1, y, e, renk = CATI, tas = 0.7, { fasya = FASYA } = {}) {
    a0 -= tas; a1 += tas; b0 -= tas; b1 += tas; const A = a1 - a0, B = b1 - b0, k = Math.min(A, B) / 2, h = y + k * e, uz = A >= B;
    const m0 = uz ? [a0 + k, (b0 + b1) / 2, h] : [(a0 + a1) / 2, b0 + k, h], m1 = uz ? [a1 - k, (b0 + b1) / 2, h] : [(a0 + a1) / 2, b1 - k, h];
    if (uz) { this.yuzey([[a0, b1, y], [a1, b1, y], m1, m0], renk); this.yuzey([[a1, b0, y], [a0, b0, y], m0, m1], renk); this.yuzey([[a1, b1, y], [a1, b0, y], m1], renk); this.yuzey([[a0, b0, y], [a0, b1, y], m0], renk); }
    else { this.yuzey([[a1, b1, y], [a1, b0, y], m0, m1], renk); this.yuzey([[a0, b0, y], [a0, b1, y], m1, m0], renk); this.yuzey([[a0, b1, y], [a1, b1, y], m1], renk); this.yuzey([[a1, b0, y], [a0, b0, y], m0], renk); }
    this.yuzey([[a0, b0, y - 0.02], [a1, b0, y - 0.02], [a1, b1, y - 0.02], [a0, b1, y - 0.02]], fasya, { tip: TIP.BETON, dis: [0, -1, 0] });
    if (!this.sade) for (const E of [this.kn(a0, b1, a1, b1), this.kn(a1, b1, a1, b0), this.kn(a1, b0, a0, b0), this.kn(a0, b0, a0, b1)]) this.kutu(E, 0, E.L, -0.05, 0.02, y - 0.22, y + 0.05, fasya, true, TIP.METAL);
    return h;
  }
  // beşik çatı: eksen 'a' (mahya a boyunca) ya da 'b'; alin: alınlık rengi (null: açık)
  besik(a0, a1, b0, b1, y, h, renk = CATI, { eksen = 'a', tas = 0.5, uc = 0.3, alin = BEYAZ, kirik0 = 0, kirik1 = 0, renk2 = null } = {}) { // kirik: uçtaki kırma payı (m)
    const T = eksen === 'a' ? (p, q, yy) => [p, q, yy] : (p, q, yy) => [q, p, yy], [p0, p1, q0, q1] = eksen === 'a' ? [a0, a1, b0, b1] : [b0, b1, a0, a1], m = (q0 + q1) / 2, e = h / ((q1 - q0) / 2), y_ = y - tas * e;
    const s0 = p0 - uc, s1 = p1 + uc;
    this.yuzey([T(s0, q0 - tas, y_), T(s1, q0 - tas, y_), T(s1 - kirik1, m, y + h), T(s0 + kirik0, m, y + h)], renk); this.yuzey([T(s0, q1 + tas, y_), T(s1, q1 + tas, y_), T(s1 - kirik1, m, y + h), T(s0 + kirik0, m, y + h)], renk2 ?? renk);
    const d = (s) => (eksen === 'a' ? [s, 0, 0] : [0, 0, s]);
    for (const [p, s, k] of [[p0, -1, kirik0], [p1, 1, kirik1]]) { if (k) this.yuzey([T(p + s * uc, q0 - tas, y_), T(p + s * uc, q1 + tas, y_), T(p + s * (uc - k), m, y + h)], renk); else if (alin) this.yuzey([T(p, q0, y), T(p, q1, y), T(p, m, y + h)], alin, { tip: TIP.SIVA, dis: d(s) }); }
    this.yuzey([T(s0, q0 - tas, y_ - 0.03), T(s1, q0 - tas, y_ - 0.03), T(s1, q1 + tas, y_ - 0.03), T(s0, q1 + tas, y_ - 0.03)], FASYA, { tip: TIP.BETON, dis: [0, -1, 0] });
  }
  // girintili balkon (loca): arka duvarında geniş pencere; dolu korkuluk. n kat, ilk döşeme y0, kat boyu H. Uzakta düz karanlık açıklık
  loca(E, s0, s1, y0, n, H, renk, { der = 1.25, kork = renk, dol = 1.0, cer, alt = 0 } = {}) {
    const m = (s0 + s1) / 2, g = s1 - s0, { t } = this, c = this.Y.rk(renk);
    if (this.sade) { this.duvar(E, s0, s1, y0, y0 + n * H, renk, { c0: m, P: g, n: 1, W: g - 0.4, H: H - dol - 0.45, alt: dol, katY: H, kot: y0, cer, stil: 0 }); return; }
    this.duvar(E, s0, s1, y0, y0 + n * H, renk, { c0: m, P: g, n: 1, W: Math.min(2.3, g - 0.7), H: 2.05, alt: 0.12, katY: H, kot: y0, cer }, { o: -der });
    const koyu = c.clone().multiplyScalar(0.72), dort = (a, b, d, e, dx, dy, dz) => { const v = [a, b, d, e].map(([s, o, y]) => { const k = kodUV(0, s + o, TIP.SIVA, 0, 5); return t.nokta(E.ax + E.ex * s + E.nx * o, y, E.az + E.ez * s + E.nz * o, koyu, k[0], k[1]); }); t.yonlu(v[0], v[1], v[2], dx, dy, dz); t.yonlu(v[0], v[2], v[3], dx, dy, dz); };
    const Y0 = y0, Y1 = y0 + n * H; dort([s0, 0, Y0], [s0, -der, Y0], [s0, -der, Y1], [s0, 0, Y1], E.ex, 0, E.ez); dort([s1, 0, Y0], [s1, -der, Y0], [s1, -der, Y1], [s1, 0, Y1], -E.ex, 0, -E.ez);
    for (let f = alt; f < n; f++) { const y = y0 + f * H; this.kutu(E, s0, s1, -der, -0.04, y - 0.16, y + 0.02, '#b9b3a6', true, TIP.BETON); this.kutu(E, s0, s1, -0.12, 0, y - 0.16, y + dol, kork, true); }
    this.kutu(E, s0, s1, -der, 0.0, Y1 - 0.3, Y1, renk, true);
  }
  // çıkmalı balkon: döşeme + dolu korkuluk
  balkon(E, s0, s1, y, der, renk, dol = 1.0) { this.kutu(E, s0, s1, 0, der, y - 0.18, y + 0.02, renk, true); this.kutu(E, s0, s1, der - 0.12, der, y + 0.02, y + dol, renk); this.kutu(E, s0, s0 + 0.12, 0, der - 0.12, y + 0.02, y + dol, renk); this.kutu(E, s1 - 0.12, s1, 0, der - 0.12, y + 0.02, y + dol, renk); }
  // çatı bacası
  baca(a, b, y0, y1, g = 0.7, renk = '#d8d3c8') { this.blok(a - g / 2, a + g / 2, b - g / 2, b + g / 2, y0, y1, renk); this.blok(a - g / 2 - 0.08, a + g / 2 + 0.08, b - g / 2 - 0.08, b + g / 2 + 0.08, y1, y1 + 0.1, '#8f8b84', TIP.BETON); }
  canak(a, b, y, r = 0.55) { const [x, z] = this.w(a, b); this.Y.geometriMatris(this.t, this.Y.sekil('silindirX', r, r * 0.82, 0.08, 10), x, y + 0.8, z, -0.5, 0.15, 0, this.Y.rk('#ecebe6')); this.blok(a - 0.04, a + 0.04, b - 0.04, b + 0.04, y - 0.4, y + 0.8, '#9a9d9f', TIP.METAL); }
  // camlı çift kanat kapı, isteğe bağlı saçak
  kapi(E, s, y, { W = 1.5, H = 2.2, renk = '#7a4a34', sacak = 1.1, basamak = true } = {}) {
    this.kutu(E, s - W / 2 - 0.1, s + W / 2 + 0.1, 0, 0.07, y, y + H + 0.1, renk, false, TIP.METAL); this.kutu(E, s - W / 2 + 0.05, s - 0.03, 0.05, 0.1, y + 0.9, y + H - 0.1, '#2b3640', false, TIP.METAL); this.kutu(E, s + 0.03, s + W / 2 - 0.05, 0.05, 0.1, y + 0.9, y + H - 0.1, '#2b3640', false, TIP.METAL);
    if (sacak) this.kutu(E, s - W / 2 - 0.5, s + W / 2 + 0.5, 0, sacak, y + H + 0.25, y + H + 0.4, '#c9c4b8', true, TIP.BETON);
    if (basamak) for (let i = 0; i < 8; i++) { const o = 0.9 + i * 0.32, yy = y - 0.02 - i * 0.17, yer = this.zemin.y(E.ax + E.ex * s + E.nx * o, E.az + E.ez * s + E.nz * o); this.kutu(E, s - W / 2 - 0.45, s + W / 2 + 0.45, i ? o - 0.32 : 0, o, Math.min(yer, yy) - 0.3, yy, '#b7b2a7', false, TIP.BETON); if (yer >= yy - 0.17) break; }
  }
  yazi(E, s, o, y, en, boy, yazi, renk, yaziRenk) { this.tab.push({ x: E.ax + E.ex * s + E.nx * o, y, z: E.az + E.ez * s + E.nz * o, nx: E.nx, nz: E.nz, en, boy, yazi, renk, yaziRenk }); }
  dortDuvar(a0, a1, b0, b1) { return [this.kn(a0, b1, a1, b1), this.kn(a1, b1, a1, b0), this.kn(a1, b0, a0, b0), this.kn(a0, b0, a0, b1)]; } // +b, +a, −b, −a yüzleri
}

// ---------- TOKİ: 3 katlı, 18 daireli olmayan küçük blok (krem sıva, köşe taşları, kırmızı kırma çatı) ----------
function toki3(C, T, { hu, hv }) {
  const D = T.kRenk ?? '#f4dfbd', H = 2.8, y0 = C.kot + 0.3, yE = y0 + 3 * H + 0.12, CER = '#efece6', SOVE = '#8a5f4c', TAS = ['#d3a48d', '#c8937c'];
  const [G, DO, K, B] = C.dortDuvar(-hu, hu, -hv, hv), pen = (c0, x = {}) => ({ c0, P: 2.4, n: 1, W: 1.2, H: 1.3, alt: 0.95, katY: H, kot: y0, cer: CER, ...x });
  // giriş yüzü (kuzey): iki uçta loca, iki pencere, ortada merdiven sahanlığı ve kapı
  const L = K.L, m = L / 2, lo = 3.5; for (const s0 of [0, L - lo]) C.loca(K, s0 + 0.35, s0 + lo - 0.35, y0, 3, H, D, { cer: CER });
  for (const [a, b] of [[0, 0.35], [lo - 0.35, lo], [L - lo, L - lo + 0.35], [L - 0.35, L]]) C.duvar(K, a, b, C.yer, yE, D);
  for (const [a, b] of [[0.35, lo - 0.35], [L - lo + 0.35, L - 0.35]]) { C.duvar(K, a, b, C.yer, y0, D); C.duvar(K, a, b, y0 + 3 * H, yE, D); }
  C.duvar(K, lo, lo + 2.6, C.yer, yE, D, pen(lo + 1.35)); C.duvar(K, L - lo - 2.6, L - lo, C.yer, yE, D, pen(L - lo - 1.35));
  C.duvar(K, lo + 2.6, m - 1.1, C.yer, yE, D); C.duvar(K, m + 1.1, L - lo - 2.6, C.yer, yE, D); C.duvar(K, m - 1.1, m + 1.1, C.yer, y0 + H, D); C.duvar(K, m - 1.1, m + 1.1, y0 + H, yE, D, pen(m, { W: 0.65, H: 0.6, alt: 0.35 }));
  // arka yüz (tahmin): dört pencere
  C.duvar(G, 0, G.L, C.yer, yE, D, pen(2.4, { P: (G.L - 4.8) / 3, n: 4, W: 1.35 }));
  // yan yüzler: güney köşesine yakın tek pencere sırası, gerisi sağır
  for (const [E, c] of [[B, B.L - 2.5], [DO, 2.5]]) { C.duvar(E, 0, c - 1.2, C.yer, yE, D); C.duvar(E, c - 1.2, c + 1.2, C.yer, yE, D, pen(c)); C.duvar(E, c + 1.2, E.L, C.yer, yE, D); }
  C.kirma(-hu, hu, -hv, hv, yE, 0.31, T.kDam ?? '#a33c40', 0.75);
  if (C.sade) return; C.kapi(K, m, y0 - 0.1, { W: 1.1, H: 2.15, renk: '#86503c', sacak: 1.0 });
  for (const x of [-0.42, 0.42]) C.baca(x * hu, x > 0 ? -1.4 : 1.2, yE + 0.8, yE + 2.9, 0.75, '#9a4a44');
  if (C.mobil) return;
  for (const E of [K, G, B, DO]) for (const uc of [0, 1]) for (let i = 0, y = y0 - 0.2; y < yE - 0.5; i++, y += 0.56) { const g = i % 2 ? 0.28 : 0.44, s = uc ? E.L - g : 0; C.duvar(E, s, s + g, y, y + 0.52, TAS[i % 2], null, { o: 0.025 }); } // köşe taşları
  for (const [E, c] of [[B, B.L - 2.5], [DO, 2.5], [K, lo + 1.35], [K, L - lo - 1.35]]) for (let f = 0; f < 3; f++) { const y = y0 + f * H + 0.95; for (const s of [c - 0.7, c + 0.61]) C.kutu(E, s, s + 0.09, 0, 0.05, y - 0.08, y + 1.42, SOVE, false); C.kutu(E, c - 0.7, c + 0.7, 0, 0.05, y + 1.33, y + 1.42, SOVE, true); C.kutu(E, c - 0.7, c + 0.7, 0, 0.1, y - 0.08, y, SOVE, true); }
}

// ---------- TOKİ: haç planlı büyük blok (4 katlı asansörsüz, 6 katlı asansörlü) ----------
function toki(C, T, { hu, hv }) {
  const n = T.kat, H = 2.8, y0 = C.kot + 1.15, yE = y0 + n * H + 0.25, D = T.kRenk ?? '#dddad6', D2 = '#cbc9cb', SU = '#8b8e97', KIR = '#8f3b45', CER = '#f1efe9', cik = 1.3, ho = hu - cik, w = 7.25;
  const pen = (c0, x = {}) => ({ c0, P: 2.6, n: 1, W: 1.3, H: 1.4, alt: 0.9, katY: H, kot: y0, cer: CER, ...x });
  const sua = (E, a = 0, b = E.L) => C.duvar(E, a, b, C.yer, y0, SU, null, { tip: TIP.BETON });
  for (const s of [1, -1]) {
    // uç yüz: ortada 14,5 m öne çıkan dört pencereli bölüm, iki yanında yatay fugalı sağır köşeler
    const E = s > 0 ? C.kn(hu, w, hu, -w) : C.kn(-hu, -w, -hu, w), L = E.L; sua(E); const cs = [1.75, 5.35, L - 5.35, L - 1.75];
    for (const [i, c] of cs.entries()) { const a = i ? (cs[i - 1] + c) / 2 : 0, b = i < 3 ? (c + cs[i + 1]) / 2 : L; C.duvar(E, a, b, y0, yE, D, pen(c, { W: i % 3 ? 1.1 : 1.5 })); }
    if (!C.sade) for (const c of [cs[0], cs[3]]) for (let f = n - 2; f >= 0; f -= 2) { const a = y0 + f * H + 0.8, b = y0 + (f + 1) * H + 2.4; // iki katı birleştiren beyaz çerçeve, arası kırmızı
      C.kutu(E, c - 0.75, c + 0.75, 0, 0.04, y0 + f * H + 2.42, y0 + (f + 1) * H + 0.84, KIR); if (C.ince) { for (const q of [c - 0.95, c + 0.77]) C.kutu(E, q, q + 0.18, 0, 0.1, a, b, '#e9e8e4'); C.kutu(E, c - 0.95, c + 0.95, 0, 0.1, b, b + 0.16, '#e9e8e4', true); C.kutu(E, c - 0.95, c + 0.95, 0, 0.12, a - 0.16, a, '#e9e8e4', true); } }
    for (const y of [-1, 1]) { const Q = s > 0 ? (y > 0 ? C.kn(ho, hv, ho, w) : C.kn(ho, -w, ho, -hv)) : y > 0 ? C.kn(-ho, w, -ho, hv) : C.kn(-ho, -hv, -ho, -w); sua(Q); C.duvar(Q, 0, Q.L, y0, yE, D2); if (!C.sade) for (let f = 1; f < n; f++) C.duvar(Q, 0, Q.L, y0 + f * H - 0.05, y0 + f * H + 0.05, '#80828c', null, { o: 0.02 });
      const R = y > 0 ? (s > 0 ? C.kn(ho, w, hu, w) : C.kn(-hu, w, -ho, w)) : s > 0 ? C.kn(hu, -w, ho, -w) : C.kn(-ho, -w, -hu, -w); sua(R); C.duvar(R, 0, R.L, y0, yE, D2); }
    // uzun yüz: uçlarda fugalı köşe, pencere, loca, pencere; ortada koyu merdiven girintisi
    const U = s > 0 ? C.kn(-ho, hv, ho, hv) : C.kn(ho, -hv, -ho, -hv), M = U.L / 2; sua(U, 0, M - 1.3); sua(U, M + 1.3, U.L);
    for (const yon of [0, 1]) { const S = (a, b, f) => (yon ? f(U.L - b, U.L - a) : f(a, b)), or = (a, b) => (a + b) / 2;
      S(0, 2.9, (a, b) => { C.duvar(U, a, b, y0, yE, D2, pen(or(a, b), { W: 0.7, H: 1.2, alt: 1.0 })); if (!C.sade) for (let f = 1; f < n; f++) C.duvar(U, a, b, y0 + f * H - 0.05, y0 + f * H + 0.05, '#80828c', null, { o: 0.02 }); });
      S(2.9, 5.1, (a, b) => C.duvar(U, a, b, y0, yE, D, pen(or(a, b), { P: 2.2, W: 1.2 }))); S(5.1, 8.3, (a, b) => { C.loca(U, a, b, y0, n, H, D, { kork: '#e4e3df', cer: CER }); C.duvar(U, a, b, y0 + n * H, yE, D); });
      S(8.3, M - 1.3, (a, b) => C.duvar(U, a, b, y0, yE, D, pen(or(a, b), { P: 2, W: 1.0 }))); }
    { const q = (o, a, b) => C.duvar(U, M - 1.3, M + 1.3, a, b, '#6d717c', { c0: M, P: 2.6, n: 1, W: 1.2, H: 0.9, alt: 1.2, katY: H, kot: y0 + H / 2, sira: n - 1, cer: '#c9cacc', stil: 1 }, { o }); if (C.sade) q(0, C.yer, yE); else { q(-1.5, C.yer, yE); const e0 = C.w(0, 0); void e0; for (const k of [-1.3, 1.3]) C.kutu(U, M + k - 0.02, M + k + 0.02, -1.5, 0, C.yer, yE, '#a4a7b0'); C.kutu(U, M - 1.3, M + 1.3, -1.5, 0, yE - 0.3, yE, D, true); } }
    if (!C.sade) { if (s > 0) C.kapi(U, M, C.kot + 0.15, { W: 1.7, H: 2.2, renk: '#6b3a2c', sacak: 1.5 }); if (C.ince) for (const x of [2.9, U.L - 2.9]) C.kutu(U, x - 0.06, x + 0.06, 0, 0.1, C.kot, yE, '#8d9096', false, TIP.METAL); } // iniş borusu
  }
  const yM = C.kirma(-hu + 0.4, hu - 0.4, -hv, hv, yE, 0.3, T.kDam ?? '#b5625c', 0.85);
  if (C.sade) return;
  for (const [a, b] of [[-0.42, -0.35], [0.42, 0.35], [-0.42, 0.35], [0.42, -0.35]]) C.baca(a * hu, b * hv, yE + 1.2, yM + 0.5, 0.85);
  if (n > 5) { C.blok(-3.2, 3.2, -1.5, 1.5, yM - 1.2, yM + 1.5, '#dcdad4'); C.dosem([[-3.5, -1.8], [3.5, -1.8], [3.5, 1.8], [-3.5, 1.8]], yM + 1.55, '#a8a39a', TIP.BETON); } // asansör kulesi
  if (C.ince) for (const [a, b] of [[-0.62, -0.2], [0.56, 0.22], [0.66, -0.15], [-0.3, 0.6]]) C.canak(a * hu, b * hv, yE + 1.7);
}

// ---------- hastane lojmanı: 5 kat, köşelerde sarma balkon, krem ve bej düşey şeritler, beyaz mahyalı kırmızı çatı ----------
function lojman(C, T, { hu, hv }) {
  const n = 5, H = 2.9, y0 = C.kot + 0.6, yE = y0 + n * H + 0.35, D = '#f5e3c8', BEJ = '#d9bd84', CER = '#f3f1ea', g = 5.2, ic = 1.5;
  const pen = (c0, x = {}) => ({ c0, P: 2.4, n: 1, W: 1.05, H: 1.35, alt: 0.9, katY: H, kot: y0, cer: CER, ...x });
  // gövde: köşeleri ic kadar içeride, dört yüzün ortası dışarıda
  for (const [E, uz] of C.dortDuvar(-hu, hu, -hv, hv).map((E, i) => [E, i])) {
    const L = E.L, m = L / 2; C.duvar(E, g, L - g, C.yer, y0, '#c9bfa6');
    C.duvar(E, g, g + 1.1, y0, yE, BEJ); C.duvar(E, L - g - 1.1, L - g, y0, yE, BEJ); const a = g + 1.1, b = L - g - 1.1, k = b - a > 7 ? 3 : 2; C.duvar(E, a, b, y0, yE, D, pen(a + (b - a) / (2 * k), { P: (b - a) / k, n: k }));
    void uz; void m;
    for (const [s0, s1] of [[0, g], [L - g, L]]) { // köşe gövdesi (içeride) ve balkonlar
      C.duvar(E, s0 ? s0 : s0 + ic, s0 ? s1 - ic : s1, C.yer, yE, D, pen((s0 + s1) / 2 + (s0 ? -0.7 : 0.7), { P: 3.4, W: 2.0, H: 2.05, alt: 0.12 }), { o: -ic }); const yan = s0 ? s0 : s1; C.kutu(E, yan - 0.03, yan + 0.03, -ic, 0, C.yer, yE, BEJ);
      if (C.sade) continue; for (let f = 0; f < n; f++) { const y = y0 + f * H; C.kutu(E, s0 ? s0 - 0.02 : 0.0, s0 ? L : s1 + 0.02, -0.14, 0.05, y - 0.22, y + 1.02, '#efe9d6', true); }
    }
  }
  if (!C.sade) for (let f = 0; f < n; f++) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const y = y0 + f * H; C.dosem([[a * hu, b * hv], [a * (hu - g), b * hv], [a * (hu - g), b * (hv - ic)], [a * (hu - ic), b * (hv - ic)], [a * (hu - ic), b * (hv - g)], [a * hu, b * (hv - g)]], y, '#b9b3a6', TIP.BETON); C.dosem([[a * hu, b * hv], [a * (hu - g), b * hv], [a * (hu - g), b * (hv - ic)], [a * (hu - ic), b * (hv - ic)], [a * (hu - ic), b * (hv - g)], [a * hu, b * (hv - g)]], y - 0.2, '#cfc8b8', TIP.BETON, -1); }
  const yM = C.kirma(-hu, hu, -hv, hv, yE, 0.3, '#a5454a', 0.9);
  if (C.sade) return;
  for (const [a, b] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]]) C.baca(a * hu, b * hv, yE + 1.3, yM + 0.35, 0.8, '#e9e6de');
  C.yuzey([[-2.6, 1.9, yM + 0.15], [2.6, 1.9, yM + 0.15], [2.6, -1.1, yM + 1.35], [-2.6, -1.1, yM + 1.35]], '#27466e', { tip: TIP.METAL }); C.blok(-2.7, 2.7, -1.3, -0.9, yM - 0.6, yM + 1.4, '#8f9aa5', TIP.METAL); // güneş panelleri
  if (C.ince) for (const [a, b] of [[-0.55, 0.3], [0.52, 0.2], [0.6, -0.35]]) C.canak(a * hu, b * hv, yE + 1.6, 0.7);
  C.kapi(C.kn(hu, hv, hu, -hv), hv, y0 - 0.1, { W: 1.6, renk: '#6b4a38', sacak: 1.6 });
}

// ---------- Devlet Hastanesi. Koordinatlar dünya x, z (uydudaki dam izi, yükseklik kayması düşülmüş); çerçeve taşınmışsa birlikte kayar ----------
const HC = { krem: '#f3dfc3', gri: '#a9a59b', beyaz: '#f6eadb', cati: '#a0484a', cer: '#efece4' };
const hPen = (c0, n, P, kot, x = {}) => ({ c0, n, P, W: 1.35, H: 1.45, alt: 0.95, katY: 3.6, kot, cer: HC.cer, stil: 1, ...x });
// iki katlı kanat yüzü: alt kat gri, üst kat krem; gruplar [ilk pencere, sayı, aralık]
function hYuz(C, E, y0, yE, gr, { alt = true, ust = yE } = {}) {
  const kes = [0]; gr.forEach((g, i) => { if (i) { const o = gr[i - 1], son = o[0] + (o[1] - 1) * o[2]; kes.push((son + g[0]) / 2); } }); kes.push(E.L); const yA = y0 + 3.55;
  if (!gr.length) { C.duvar(E, 0, E.L, C.yer, yA, HC.gri); C.duvar(E, 0, E.L, yA, ust, HC.krem); }
  gr.forEach(([c, n, P], i) => { C.duvar(E, kes[i], kes[i + 1], C.yer, yA, HC.gri, alt ? hPen(c, n, P, y0, { W: 1.2, H: 1.0, alt: 1.35, katY: 3.55 }) : null); C.duvar(E, kes[i], kes[i + 1], yA, yE, HC.krem, hPen(c, n, P, yA)); if (ust > yE) C.duvar(E, kes[i], kes[i + 1], yE, ust, HC.krem); });
  if (!C.sade) C.kutu(E, 0, E.L, 0, 0.08, yA - 0.12, yA + 0.1, HC.beyaz, true);
}
function hastaneBati(C) {
  const y0 = C.kot + 0.2, yE = y0 + 7.4, R = HC.cati, k = (a0, a1, b0, b1) => C.dortDuvar(a0, a1, b0, b1); // G, D, K, B
  // kuzey kanatları: iki beşik çatılı uzun kütle, arada avlu
  { const [G, D, K, B] = k(-9448.3, -9425.8, -2197, -2155); hYuz(C, B, y0, yE, [[3, 2, 2.6], [9.4, 1, 2], [16.2, 7, 2.95]]); hYuz(C, K, y0, yE, [[4, 5, 3.6]]); hYuz(C, D, y0, yE, [[4, 11, 3.4]]); hYuz(C, G, y0, yE, [[5, 3, 4]]);
    C.besik(-9448.3, -9425.8, -2197, -2155, yE, 4.1, R, { eksen: 'b', tas: 0.7, alin: HC.beyaz, kirik1: 6 }); if (!C.sade) { C.kutu(B, 12.4, 13.3, 0, 0.05, C.yer, yE, '#8b8a86'); C.kutu(K, 0, K.L, -0.3, 0.25, yE - 0.3, yE + 0.1, HC.beyaz, true); } }
  { const [G, D, K, B] = k(-9416.7, -9393.8, -2197, -2155); hYuz(C, B, y0, yE, [[4, 11, 3.4]]); hYuz(C, K, y0, yE, [[4, 5, 3.6]]); hYuz(C, D, y0, yE, [[3.6, 11, 3.45]]); hYuz(C, G, y0, yE, [[5, 3, 4]]); C.besik(-9416.7, -9393.8, -2197, -2155, yE, 4.1, R, { eksen: 'b', tas: 0.7, alin: HC.beyaz, kirik1: 6 }); }
  // kuzey girişi: iki kanadı bağlayan camlı kavis ve üstünde hilal çatı
  { const yay = [[-9406, -2197], [-9409.5, -2200.6], [-9415, -2202], [-9421.5, -2202.5], [-9428, -2202], [-9433.5, -2200.6], [-9437, -2197]];
    for (let i = 1; i < yay.length; i++) { const E = C.kn(...yay[i - 1], ...yay[i]); C.duvar(E, 0, E.L, C.yer, y0, HC.gri); C.duvar(E, 0, E.L, y0, yE, '#b9c4cb', { c0: E.L / 8, P: E.L / 4, n: 4, W: E.L / 4 - 0.1, H: 1.68, alt: 0.08, katY: 1.85, kot: y0, cer: '#f4f3ee', stil: 1 }); }
    const di = [[-9402.6, -2204], [-9411, -2206.2], [-9421.5, -2207], [-9432, -2206.2], [-9440.4, -2204]], ii = [[-9408, -2197.5], [-9414, -2199], [-9421.5, -2199.6], [-9429, -2199], [-9435, -2197.5]];
    for (let i = 1; i < 5; i++) { C.yuzey([[...di[i - 1], yE + 0.7], [...di[i], yE + 0.7], [...ii[i], yE + 2.4], [...ii[i - 1], yE + 2.4]], R); C.yuzey([[...di[i - 1], yE + 0.35], [...di[i], yE + 0.35], [...ii[i], yE + 0.35], [...ii[i - 1], yE + 0.35]], HC.beyaz, { tip: TIP.BETON, dis: [0, -1, 0] }); const E = C.kn(...di[i - 1], ...di[i]), Q = C.kn(...ii[i], ...ii[i - 1]); C.duvar(E, 0, E.L, yE + 0.35, yE + 0.72, HC.beyaz); C.duvar(Q, 0, Q.L, yE - 0.2, yE + 2.4, HC.krem); }
    C.dosem(yay, yE, '#b5b0a6'); C.yuzey([[-9437, -2189, yE - 0.2], [-9406, -2189, yE - 0.2], [-9406, -2197.4, yE + 2.2], [-9437, -2197.4, yE + 2.2]], R); const E = C.kn(-9425.8, -2189, -9416.7, -2189); hYuz(C, E, y0, yE - 0.2, [[2.3, 2, 4.5]]); if (!C.sade) for (const a of [-9436, -9407]) C.blok(a - 0.25, a + 0.25, -2203.4, -2202.9, C.yer, yE + 0.4, HC.beyaz); }
  // güney kanatları: avluya yükselen tek yüzeyli çatılar, güneyde kırma
  const zK = -2146, zG = -2097, zM = -2106, yT = yE + 4.9, bi = 0.7;
  { const E = C.kn(-9441.4, zK, -9441.4, zG); hYuz(C, E, y0, yE, [[34, 1, 2], [25.2, 1, 2], [27.4, 6, 2.75]].slice(2), { alt: true }); if (!C.sade) { C.kutu(E, 22.4, 23.5, 0, 0.05, C.yer, yE, '#7d7c78'); C.kutu(E, 43, E.L, 0, 0.35, y0 + 3.4, yE, HC.krem, true); }
    C.yuzey([[-9441.4 - bi, zK, yE - 0.2], [-9441.4 - bi, zG + bi, yE - 0.2], [-9426.3, zM, yT], [-9426.3, zK, yT]], R); C.yuzey([[-9441.4 - bi, zG + bi, yE - 0.2], [-9426.3, zG + bi, yE - 0.2], [-9426.3, zM, yT]], R);
    const Q = C.kn(-9426.3, zM, -9426.3, zK); C.duvar(Q, 0, Q.L, C.yer, y0 + 7.2, HC.krem, hPen(3, 11, 3.4, y0, { katY: 3.6 })); C.duvar(Q, 0, Q.L, y0 + 7.2, yT + 0.5, HC.krem); C.kutu(Q, 0, Q.L, -0.35, 0.05, yT + 0.1, yT + 0.55, HC.beyaz, true);
    const N = C.kn(-9426.3, zK, -9441.4, zK); C.duvar(N, 0, N.L, C.yer, yE - 0.2, HC.krem); C.yuzey([[-9441.4, zK, yE - 0.2], [-9426.3, zK, yE - 0.2], [-9426.3, zK, yT]], HC.krem, { tip: TIP.SIVA, dis: [0, 0, -1] }); }
  { const E = C.kn(-9401.3, zG, -9401.3, zK); hYuz(C, E, y0, yE, [[4, 13, 3.4]]); C.yuzey([[-9401.3 + bi, zG + bi, yE - 0.2], [-9401.3 + bi, zK, yE - 0.2], [-9415, zK, yT], [-9415, zM, yT]], R); C.yuzey([[-9415, zG + bi, yE - 0.2], [-9401.3 + bi, zG + bi, yE - 0.2], [-9415, zM, yT]], R);
    const Q = C.kn(-9415, zK, -9415, zM); C.duvar(Q, 0, Q.L, C.yer, y0 + 7.2, HC.krem, hPen(3, 11, 3.4, y0)); C.duvar(Q, 0, Q.L, y0 + 7.2, yT + 0.5, HC.krem); C.kutu(Q, 0, Q.L, -0.35, 0.05, yT + 0.1, yT + 0.55, HC.beyaz, true);
    const N = C.kn(-9401.3, zK, -9415, zK); C.duvar(N, 0, N.L, C.yer, yE - 0.2, HC.krem); C.yuzey([[-9401.3, zK, yE - 0.2], [-9415, zK, yE - 0.2], [-9415, zK, yT]], HC.krem, { tip: TIP.SIVA, dis: [0, 0, -1] }); }
  { const E = C.kn(-9441.4, zG, -9401.3, zG); hYuz(C, E, y0, yE, [[3.2, 12, 3.05]]); C.yuzey([[-9426.3, zG + bi, yE - 0.2], [-9415, zG + bi, yE - 0.2], [-9415, zM, yT], [-9426.3, zM, yT]], R, { ton: 1.08 }); const Q = C.kn(-9415, zM, -9426.3, zM); C.duvar(Q, 0, Q.L, C.yer, yT + 0.2, HC.krem, hPen(2.6, 3, 3, y0)); }
  // omurga: iki bölümü birleştiren yüksek hol (açık renkli çatı) ve iki yanındaki camlı geçişler
  { const [G, D, K, B] = k(-9427.5, -9414.5, -2157, -2134), yH = y0 + 10.6; for (const E of [G, D, K, B]) { C.duvar(E, 0, E.L, C.yer, yH - 2.4, HC.krem); C.duvar(E, 0, E.L, yH - 2.4, yH, HC.krem, hPen(1.6, Math.floor((E.L - 1) / 2.4), 2.4, yH - 2.4, { W: 1.9, H: 1.7, alt: 0.35, katY: 2.6 })); } C.besik(-9427.5, -9414.5, -2157, -2134, yH, 2.2, '#cf938c', { eksen: 'b', tas: 0.6, alin: HC.beyaz });
    C.dosem([[-9426.3, -2134], [-9415, -2134], [-9415, -2126], [-9426.3, -2126]], y0 + 3.6, '#c8b98c', TIP.BETON);
    for (const [a0, a1, yon] of [[-9438.6, -9427.5, -1], [-9414.5, -9403, 1]]) { const [g, d, , b] = k(a0, a1, -2155.2, -2145.8), E = yon < 0 ? b : d; void g; C.duvar(E, 0, E.L, C.yer, y0 + 0.4, HC.gri); C.duvar(E, 0, E.L, y0 + 0.4, y0 + 7.8, HC.beyaz, { c0: 2.2, P: 1.7, n: 4, W: 1.6, H: 1.75, alt: 0.08, katY: 1.85, kot: y0 + 0.4, cer: '#f6f5f0', stil: 1 }); C.besik(a0, a1, -2155.2, -2145.8, y0 + 7.8, 2, R, { eksen: 'a', tas: 0.5, uc: 0.8, alin: HC.beyaz }); } }
  // acil servis saçağı: sarı ayaklar, üçgen alınlıklı kırmızı çatı
  { const a0 = -9452.8, a1 = -9441.4, b0 = -2140, b1 = -2127.6, yS = y0 + 3.7; C.besik(a0, a1, b0, b1, yS + 0.5, 2.1, R, { eksen: 'a', tas: 0.8, uc: 0.5, alin: HC.beyaz }); C.blok(a0 - 0.1, a1, b0 - 0.2, b1 + 0.2, yS - 0.1, yS + 0.5, HC.beyaz, TIP.SIVA, true);
    if (!C.sade) for (const a of [a0 + 0.6, a0 + 5.6]) for (const b of [b0 + 0.6, b1 - 0.6]) C.blok(a - 0.35, a + 0.35, b - 0.35, b + 0.35, C.yer, yS, '#d8bf6a');
    const E = C.kn(-9447, b0 + 1.6, -9447, b1 - 1.6); C.duvar(E, 0, E.L, C.yer, y0 + 0.9, '#6f86a8'); C.duvar(E, 0, E.L, y0 + 0.9, yS, '#dfe3e6', { c0: 1.0, P: 1.52, n: 6, W: 1.42, H: 2.4, alt: 0.05, katY: 2.8, kot: y0 + 0.9, cer: '#f4f3ee', stil: 1 }); for (const q of [C.kn(-9441.4, b0 + 1.6, -9447, b0 + 1.6), C.kn(-9447, b1 - 1.6, -9441.4, b1 - 1.6)]) C.duvar(q, 0, q.L, C.yer, yS, HC.krem);
    if (!C.sade) C.kapi(E, E.L / 2, y0 - 0.05, { W: 2.4, H: 2.4, renk: '#d9dcdf', sacak: 0 }); C.yazi(C.kn(a0 - 0.1, b0 - 0.2, a0 - 0.1, b1 + 0.2), (b1 - b0) / 2 + 0.2, 0.02, yS + 1.18, 5.2, 0.8, 'ACİL SERVİS', '#f1eee4', '#c2222c'); }
}
// yüksek doğu bloğu: batıda büyük pencere kuşağı ve kademeli alınlık, güneyde camlı cephe, kuzeyde payandalı yüz; arada iç avlu
function hastaneDogu(C) {
  const x0 = -9398, x1 = -9337, z0 = -2147.7, z1 = -2129.3, z2 = -2116.7, z3 = -2100.7, y0 = C.kot + 0.2, yE = y0 + 16.6, R = HC.cati, xi = -9374, D = '#f5e7d6';
  const B = C.kn(x0, z0, x0, z3), L = B.L; C.duvar(B, 0, L, C.yer, y0 + 12, D); C.duvar(B, 0, L, y0 + 12, y0 + 15.9, D, { c0: 2.7, P: 3.62, n: 9, W: 2.5, H: 3.2, alt: 0.35, katY: 3.9, kot: y0 + 12, cer: '#f2f0ea', stil: 1 });
  const pro = [[0, 17], [6.4, 19.6], [16.5, 19.6], [19, 19.9], [23.4, 21.5], [28, 20], [34, 19.7], [L, 19.4]]; for (let i = 1; i < pro.length; i++) { const [s, h] = pro[i - 1], [s2, h2] = pro[i]; C.yuzey([[x0, z0 + s, y0 + 15.9], [x0, z0 + s2, y0 + 15.9], [x0, z0 + s2, y0 + h2], [x0, z0 + s, y0 + h]], D, { tip: TIP.SIVA, dis: [-1, 0, 0] }); C.yuzey([[x0 + 0.5, z0 + s, y0 + 12], [x0 + 0.5, z0 + s2, y0 + 12], [x0 + 0.5, z0 + s2, y0 + h2], [x0 + 0.5, z0 + s, y0 + h]], D, { tip: TIP.SIVA, dis: [1, 0, 0] }); C.yuzey([[x0 - 0.12, z0 + s, y0 + h + 0.03], [x0 - 0.12, z0 + s2, y0 + h2 + 0.03], [x0 + 0.62, z0 + s2, y0 + h2 + 0.03], [x0 + 0.62, z0 + s, y0 + h + 0.03]], '#ffffff', { tip: TIP.BETON }); }
  if (!C.sade) for (let i = 0; i <= 9; i++) C.kutu(B, 0.72 + i * 3.62, 1.06 + i * 3.62, 0, 0.22, y0 + 11.4, y0 + (i < 5 ? 17.4 + Math.min(1.6, i) : 16.1), '#fbf9f2', true);
  // güney: camlı cephe
  { const E = C.kn(x0, z3, x1, z3); C.duvar(E, 0, E.L, C.yer, y0 + 1.2, '#b9b2a4', null, { tip: TIP.BETON }); C.duvar(E, 0, 2.2, y0 + 1.2, yE, D); C.duvar(E, E.L - 2.2, E.L, y0 + 1.2, yE, D); C.duvar(E, 2.2, E.L - 2.2, y0 + 1.2, yE, '#8f9ca0', { c0: 2.2 + 1.0107, P: 2.0214, n: 28, W: 1.96, H: 1.87, alt: 0.03, katY: 1.925, kot: y0 + 1.2, cer: '#8b999d', stil: 3 }); if (!C.sade) for (let i = 0; i <= 7; i++) C.kutu(E, 2.05 + i * 8.086, 2.35 + i * 8.086, 0, 0.18, y0 + 1.2, yE, '#f7f6f1'); }
  { const E = C.kn(x1, z0, x0, z0), p = hPen(3, 14, 4.25, y0, { W: 2.5, H: 1.8, katY: 4.1, alt: 1.1 }); C.duvar(E, 0, E.L, C.yer, yE, D, p); if (!C.sade) for (let i = 0; i < 15; i++) C.kutu(E, 0.65 + i * 4.25, 1.1 + i * 4.25, 0, 0.7, C.yer, yE - 0.4, '#f4f1e8'); }
  for (const [a, b] of [[z1, z0], [z3, z2]]) { const E = C.kn(x1, a, x1, b); C.duvar(E, 0, E.L, C.yer, yE, D, hPen(2.6, 4, (E.L - 5.2) / 3, y0, { W: 2.0, H: 1.8, katY: 4.1, alt: 1.1 })); }
  // iç avlu (doğuya açık) ve alçak bağlantı
  { const a = C.kn(xi, z1, x1, z1), b = C.kn(x1, z2, xi, z2), c = C.kn(xi, z2, xi, z1); for (const E of [a, b, c]) C.duvar(E, 0, E.L, C.yer, yE, D, hPen(2.5, Math.floor((E.L - 2) / 3.6), 3.6, y0, { W: 2.0, H: 1.8, katY: 4.1, alt: 1.1 })); const E = C.kn(x1 - 1.5, z2, x1 - 1.5, z1); C.duvar(E, 0, E.L, C.yer, y0 + 4.1, D, hPen(2.2, 3, 4, y0, { W: 2.4, katY: 4.1 })); C.dosem([[xi, z1], [x1 - 1.5, z1], [x1 - 1.5, z2], [xi, z2]], y0 + 4.2, '#a9a59b'); }
  C.besik(x0 + 0.5, x1, z0, z1, yE, 3.0, R, { eksen: 'a', tas: 0.7, uc: 0, alin: null, kirik1: 7 }); C.besik(x0 + 0.5, x1, z2, z3, yE, 2.7, R, { eksen: 'a', tas: 0.7, uc: 0, alin: null, kirik1: 7 }); C.yuzey([[x0 + 0.5, z1, yE + 0.1], [xi, z1, yE + 0.1], [xi, z2, yE + 0.1], [x0 + 0.5, z2, yE + 0.1]], '#b0574f'); C.besik(x0 + 0.5, xi + 1.5, z1 - 1, z2 + 1, yE, 2.2, '#b5524f', { eksen: 'a', tas: 0, uc: 0, alin: D });
  if (!C.sade) { for (const [a, b] of [[-9352, -2138], [-9352, -2109]]) C.blok(a - 3, a + 3, b - 2.4, b + 2.4, yE + 1.5, yE + 3.9, HC.krem); for (const a of [-9379, -9376.5]) C.baca(a, -2124.5, yE, yE + 3, 0.8, '#7d7c78'); }
}
// kuzeydoğudaki alçak bölüm: dikdörtgen kütle, ona bağlı iki kavisli kanat, pergola, küçük kulübe
function hastaneKuzey(C) {
  const y0 = C.kot + 0.15, R = '#8f3a3b', yE = y0 + 5.2, [G, D, K, B] = C.dortDuvar(-9390.5, -9370, -2182, -2160); void D;
  for (const E of [G, K, B]) hYuz(C, E, y0, yE, [], {}); for (const E of [G, K, B]) if (!C.sade) C.kutu(E, 1.2, E.L - 1.2, 0, 0.06, y0 + 1.1, y0 + 2.7, KOYU, false, TIP.METAL);
  C.yuzey([[-9391.1, -2182.6, yE], [-9370, -2182.6, yE], [-9370, -2171, yE + 2.6], [-9391.1, -2171, yE + 2.6]], R); C.yuzey([[-9391.1, -2159.4, yE], [-9370, -2159.4, yE], [-9370, -2171, yE + 2.6], [-9391.1, -2171, yE + 2.6]], '#e6ddd4'); C.yuzey([[-9390.5, -2182, yE], [-9390.5, -2160, yE], [-9390.5, -2171, yE + 2.6]], HC.beyaz, { tip: TIP.SIVA, dis: [-1, 0, 0] });
  // kavisli kanatlar: kuzey kenar, mahya, güney kenar (mahyanın güneyi parlak sac)
  for (const [kz, mh, gn] of [[[[-9370, -2182], [-9364, -2183.4], [-9358, -2186.4], [-9353.5, -2189.4]], [[-9370, -2174], [-9361, -2175], [-9353, -2178.6], [-9346, -2183.4]], [[-9370, -2167], [-9360.5, -2167.6], [-9351.5, -2171.6], [-9343.5, -2179.8]]],
    [[[-9370, -2167.4], [-9360, -2168], [-9348, -2168.6], [-9341, -2166.4]], [[-9370, -2163.6], [-9360, -2163.8], [-9349, -2164], [-9341.5, -2163.8]], [[-9370, -2160], [-9360, -2159.6], [-9349, -2159.8], [-9341.4, -2161.2]]]]) {
    for (let i = 1; i < 4; i++) { C.yuzey([[...kz[i - 1], yE], [...kz[i], yE], [...mh[i], yE + 2.2], [...mh[i - 1], yE + 2.2]], R); C.yuzey([[...gn[i - 1], yE], [...gn[i], yE], [...mh[i], yE + 2.2], [...mh[i - 1], yE + 2.2]], '#ece5dd'); for (const E of [C.kn(...kz[i], ...kz[i - 1]), C.kn(...gn[i - 1], ...gn[i])]) { C.duvar(E, 0, E.L, C.yer, y0 + 1, HC.gri); C.duvar(E, 0, E.L, y0 + 1, yE, HC.krem, hPen(E.L / 6, 3, E.L / 3, y0 + 1, { W: 1.8, H: 2.1, alt: 0.3 })); } }
    const E = C.kn(...gn[3], ...kz[3]); C.duvar(E, 0, E.L, C.yer, yE, HC.krem); C.yuzey([[...gn[3], yE], [...kz[3], yE], [...mh[3], yE + 2.2]], HC.krem, { tip: TIP.SIVA, dis: [1, 0, 0] }); }
  if (!C.sade) for (let i = 0; i < 4; i++) { const a = -9390 + i * 6.2; C.blok(a - 0.18, a + 0.18, -2188.5, -2182, yE - 1.6, yE - 1.2, HC.beyaz, TIP.SIVA, true); C.blok(a - 0.18, a + 0.18, -2188.5, -2188.1, C.yer, yE - 1.6, HC.beyaz); if (i < 3) C.blok(a, a + 6.2, -2188.5, -2188.1, yE - 1.6, yE - 1.2, HC.beyaz, TIP.SIVA, true); }
}

// ---------- TOKİ okulu: iki yan kanat, ortada giriş; bant pencereler arasında payeler, köşe parapetleri, kanatların üstünde yükseltilmiş kat ----------
function okul(C, T) {
  const y0 = C.kot + 0.35, H = 3.5, yE = y0 + 3 * H + 0.4, D = '#dccfc0', D2 = '#c7b0a6', BY = '#efe8d9', R = '#a34a4c', x = [-9407, -9387, -9366.8, -9347], z0 = -1987, z1 = -1961.2;
  const ban = (E, a, b, ek = {}) => { const n = Math.max(1, Math.floor((b - a - 0.8) / 2)), P = (b - a - 0.8) / n; C.duvar(E, a, b, C.yer, y0, '#8d857b', null, { tip: TIP.BETON }); C.duvar(E, a, b, y0, yE, D, { c0: a + 0.4 + P / 2, P, n, W: P - 0.55, H: 1.75, alt: 0.95, katY: H, kot: y0, cer: '#e8e6e1', stil: 1, ...ek });
    if (C.ince) for (let i = 0; i <= n; i++) C.kutu(E, a + 0.4 + i * P - 0.17, a + 0.4 + i * P + 0.17, 0, 0.14, y0 + 0.6, yE - 0.5, BY); if (!C.sade) for (let f = 1; f < 3; f++) C.kutu(E, a, b, 0, 0.09, y0 + f * H - 0.25, y0 + f * H + 0.2, D2, true); };
  for (const [a0, a1] of [[x[0], x[1]], [x[2], x[3]]]) { const am = (a0 + a1) / 2, yay = [[a0, z1 - 3.4], [a0 + 3.2, z1 - 1.2], [am - 3, z1], [am + 3, z1], [a1 - 3.2, z1 - 1.2], [a1, z1 - 3.4]];
    const B = C.kn(a0, z0, a0, z1 - 3.4), Do = C.kn(a1, z1 - 3.4, a1, z0), K = C.kn(a1, z0, a0, z0); ban(B, 0, B.L); ban(Do, 0, Do.L); ban(K, 0, K.L); for (let i = 1; i < yay.length; i++) { const E = C.kn(...yay[i - 1], ...yay[i]); ban(E, 0, E.L); }
    // yavru köşe parapetleri ve kavisli saçak
    for (const [a, b] of [[a0, z0], [a1 - 3, z0]]) C.blok(a - 0.15, a + 3.15, b - 0.15, b + 3, yE - 1.1, yE + 1.7, BY); for (const a of [a0, a1 - 2.6]) C.blok(a - 0.1, a + 2.7, z1 - 4.6, z1 - 2, yE - 0.9, yE + 0.9, BY);
    const s = 0.5, dz = [[a0 - s, z0 - s], [a0 - s, z1 - 3.4], [a0 + 3, z1 - 0.8], [am - 3, z1 + s], [am + 3, z1 + s], [a1 - 3, z1 - 0.8], [a1 + s, z1 - 3.4], [a1 + s, z0 - s]], m0 = [am, z0 + 6, yE + 3], m1 = [am, z1 - 6.5, yE + 3];
    C.yuzey([[...dz[0], yE], [...dz[1], yE], m1, m0], R); C.yuzey([[...dz[7], yE], [...dz[6], yE], m1, m0], R); C.yuzey([[...dz[0], yE], [...dz[7], yE], m0], R); for (let i = 2; i < 7; i++) C.yuzey([[...dz[i - 1], yE], [...dz[i], yE], m1], R); C.dosem(dz, yE - 0.03, FASYA, TIP.BETON, -1);
    // yükseltilmiş bölüm: koyu bant pencere, geniş saçaklı kırma çatı
    const i0 = a0 === x[0] ? a1 - 10.6 : a0 + 0.2, i1 = i0 + 10.4; for (const E of C.dortDuvar(i0, i1, z0 + 1.4, z0 + 14)) { C.duvar(E, 0, E.L, yE, yE + 1.4, D2); C.duvar(E, 0, E.L, yE + 1.4, yE + 3.3, '#4a4f57', { c0: 1, P: 1.72, n: Math.floor(E.L / 1.72), W: 1.5, H: 1.4, alt: 0.2, katY: 2.4, kot: yE + 1.4, cer: '#8a8d92', stil: 1 }); } C.kirma(i0, i1, z0 + 1.4, z0 + 14, yE + 3.3, 0.36, R, 0.9); }
  { const K = C.kn(x[2], z0 - 2.4, x[1], z0 - 2.4), G = C.kn(x[1], -1971.5, x[2], -1971.5); ban(K, 0, K.L); for (const q of [C.kn(x[1], z0 - 2.4, x[1], z0), C.kn(x[2], z0, x[2], z0 - 2.4)]) C.duvar(q, 0, q.L, C.yer, yE, D);
    C.duvar(G, 0, G.L, C.yer, y0 + 3.4, D); C.duvar(G, 0, G.L, y0 + 3.4, yE, '#dfe3e6', { c0: 0.95, P: 1.6, n: 12, W: 1.5, H: 1.62, alt: 0.05, katY: 1.72, sira: 4, kot: y0 + 3.4, cer: '#f4f3ee', stil: 1 }); C.besik(x[1], x[2], z0 - 2.4, -1971.5, yE - 0.2, 2.8, '#b25356', { eksen: 'a', tas: 0.8, uc: 0, alin: null });
    if (!C.sade) { C.kapi(G, G.L / 2, y0 - 0.05, { W: 3, H: 2.5, renk: '#8c4038', sacak: 0 }); C.kutu(G, G.L / 2 - 4, G.L / 2 + 4, 0, 3.2, y0 + 3, y0 + 3.35, BY, true); for (const s of [-3.6, 3.2]) C.kutu(G, G.L / 2 + s, G.L / 2 + s + 0.4, 2.6, 3, C.yer, y0 + 3, BY); } }
  void T;
}

// ---------- belediye: planı ve kırmızı kırma çatısı uydudan, dört kat gölge boyundan; cephesi TAHMİN (fotoğraf gelince düzeltilecek) ----------
function belediye(C, T, { hu, hv }) {
  const n = T.kat ?? 4, H = 3.4, y0 = C.kot + 0.55, y1 = y0 + 3.9, yE = y1 + (n - 1) * H + 0.5, TAS = '#8f8376', D = '#e6ddc9', D2 = '#cdbb98', BY = '#f3efe4', CER = '#4b5259';
  const P4 = C.dortDuvar(-hu, hu, -hv, hv), on = 2; // ön yüz: −b (refüjlü cadde ve çarşı tarafı)
  P4.forEach((E, i) => { const L = E.L, uzun = i % 2 === 0, w = uzun ? 7.6 : 0, a = L / 2 - w / 2, b = L / 2 + w / 2; C.duvar(E, 0, L, C.yer, y0, '#6e655b', null, { tip: TIP.BETON });
    const bol = (s0, s1) => { if (s1 - s0 < 1) return; const k = Math.max(1, Math.round((s1 - s0 - 0.8) / 2.75)), P = (s1 - s0 - 0.8) / k, c0 = s0 + 0.4 + P / 2; C.duvar(E, s0, s1, y0, y1, TAS, { c0, P, n: k, W: P - 0.75, H: 2.1, alt: 0.85, katY: 3.9, kot: y0, cer: CER, stil: 1 }); C.duvar(E, s0, s1, y1, yE, D, { c0, P, n: k, W: P - 1.0, H: 1.9, alt: 0.85, katY: H, kot: y1, cer: CER, stil: 1 });
      if (!C.sade) for (let q = 0; q <= k; q++) { const s = s0 + 0.4 + q * P; C.kutu(E, s - 0.22, s + 0.22, 0, 0.16, y1 + 0.2, yE - 0.45, BY); } // payeler
      if (C.ince) for (let q = 0; q < k; q++) for (let f = 0; f < n - 1; f++) { const c = c0 + q * P; C.kutu(E, c - (P - 1) / 2, c + (P - 1) / 2, 0, 0.07, y1 + f * H + 0.18, y1 + f * H + 0.78, D2); } }; // pencere altı pano
    bol(0, a); bol(b, L);
    if (uzun) { C.duvar(E, a, b, y0, yE, '#dfe3e4', { c0: a + 0.76, P: 1.52, n: 5, W: 1.44, H: 1.84, alt: 0.06, katY: 1.95, sira: 7, kot: y0, cer: '#5c646b', stil: 1 }); if (!C.sade) for (const s of [a - 0.35, b - 0.35]) C.kutu(E, s, s + 0.7, 0, 0.5, C.yer, yE + 0.2, BY); }
    if (!C.sade) { C.kutu(E, 0, L, 0, 0.14, y1 - 0.18, y1 + 0.2, BY, true); C.kutu(E, 0, L, 0, 0.25, yE - 0.45, yE, BY, true); for (const s of [0, L - 0.7]) C.kutu(E, s, s + 0.7, 0, 0.12, y0, yE - 0.45, BY); } });
  { const E = P4[on], m = E.L / 2; C.duvar(E, m - 4.6, m + 4.6, yE - 0.1, yE + 2.1, BY, null, { o: 0.52 }); C.kutu(E, m - 4.6, m + 4.6, -0.6, 0.5, yE - 0.1, yE + 2.1, BY, true); C.kutu(E, m - 4.8, m + 4.8, -0.7, 0.62, yE + 2.1, yE + 2.3, D2, true); C.yazi(E, m, 0.56, yE + 1.0, 8.6, 0.95, 'DOĞUBAYAZIT BELEDİYESİ', '#f3efe4', '#7a1f24');
    if (!C.sade) { C.kapi(E, m, y0 - 0.05, { W: 3.2, H: 2.6, renk: '#3c4248', sacak: 0 }); C.kutu(E, m - 5, m + 5, 0, 3.4, y0 + 3.3, y0 + 3.75, BY, true); for (const s of [-4.6, -2, 1.6, 4.2]) C.kutu(E, m + s, m + s + 0.42, 2.8, 3.22, C.yer, y0 + 3.3, BY); C.kutu(E, m - 5, m + 5, 0.9, 3.4, C.yer, y0 - 0.12, '#b7b0a3', false, TIP.BETON); }
    const G = P4[0]; if (!C.sade) { C.kapi(G, G.L / 2, y0 - 0.05, { W: 2, H: 2.4, renk: '#3c4248', sacak: 1.6 }); } C.yazi(G, G.L / 2, 0.2, yE - 0.95, 7.0, 0.62, 'T.C. DOĞUBAYAZIT BELEDİYESİ', '#e6ddc9', '#7a1f24'); }
  const yM = C.kirma(-hu, hu, -hv, hv, yE, 0.36, T.kDam ?? '#b14a49', 0.9); if (C.sade) return;
  C.besik(hu - 9, hu + 0.6, hv - 7.5, hv + 0.5, yE + 0.1, 1.7, '#b85450', { eksen: 'a', tas: 0.3, uc: 0.2, alin: D }); for (const a of [-0.35, 0.3]) C.baca(a * hu, 1.2, yE + 1.6, yM + 0.4, 0.8); if (C.ince) C.canak(-hu * 0.55, hv * 0.4, yE + 1.7, 0.7);
}

// ---------- yolun karşısındaki yapılar ----------
function karkas(C, T, { hu, hv }) { // bitmemiş betonarme: kat döşemeleri, kolonlar, boş açıklıklar, kırmızı çatı
  const n = 3, H = 3.3, y0 = C.kot + 0.2, yE = y0 + n * H, BET = '#b8b3a9';
  for (const E of C.dortDuvar(-hu, hu, -hv, hv)) { const k = Math.max(2, Math.round(E.L / 4.4)), P = E.L / k; C.duvar(E, 0, E.L, C.yer, y0, BET); C.duvar(E, 0, E.L, y0, yE, '#aaa398', { c0: P / 2, P, n: k, W: P - 1.1, H: 2.2, alt: 0.45, katY: H, kot: y0, stil: 1 }, { tip: TIP.BOS });
    if (!C.sade) { for (let i = 0; i <= k; i++) { const s = Math.min(E.L - 0.4, Math.max(0, i * P - 0.2)); C.kutu(E, s, s + 0.4, 0, 0.06, C.yer, yE, BET, false, TIP.BETON); } for (let f = 1; f <= n; f++) C.kutu(E, 0, E.L, 0, 0.09, y0 + f * H - 0.4, y0 + f * H, BET, true, TIP.BETON); } }
  C.kirma(-hu, hu, -hv, hv, yE + 0.05, 0.36, T.kDam ?? '#a34a45', 1.0);
}
function hal(C, T, { hu, hv }) { // tek katlı uzun dükkân hâli: önü açık, tek yüzeyli ya da beşik sac çatı
  const y0 = C.kot + 0.15, yE = y0 + 4.2, [K, D, G, B] = C.dortDuvar(-hu, hu, -hv, hv), W = T.kRenk ?? '#d8d3c6'; for (const E of [D, K, B]) C.duvar(E, 0, E.L, C.yer, yE, W);
  const n = Math.max(1, Math.round(G.L / 4.2)), P = G.L / n; C.duvar(G, 0, G.L, C.yer, y0, W); C.duvar(G, 0, G.L, y0, yE, W, { c0: P / 2, P, n, W: P - 0.6, H: 2.7, alt: 0.1, katY: 4.2, kot: y0, cer: '#7c8288', stil: 3 });
  C.besik(-hu, hu, -hv, hv, yE, Math.min(2.6, hv * 0.3), T.kDam ?? '#9fa8ae', { eksen: hu >= hv ? 'a' : 'b', tas: 0.6, uc: 0.5, alin: W }); if (!C.sade) C.kutu(G, 0.2, G.L - 0.2, 0, 0.12, yE - 1.0, yE - 0.3, T.kBant ?? '#8f2f2a', true, TIP.METAL);
}
function terasli(C, T, { hu, hv, zemin, t, baglam }) { // altı olağan apartman (bina.js), üstünde boydan boya camlı teras katı ve kırma çatı
  const r = C.Y.binaYap({ ...T, kalip: null, cati: 'duz', filiz: false, damsiz: true }, zemin, t, baglam, { sade: C.sade }), y = C.kot + (T.dukkan ? T.dYuk ?? 3.8 : T.katYuk) + (T.kat - 1) * T.katYuk + 0.5, s = 0.7;
  for (const E of C.dortDuvar(-hu - s, hu + s, -hv - s, hv + s)) { const n = Math.floor(E.L / 1.9), P = E.L / n; C.duvar(E, 0, E.L, y - 0.35, y + 0.35, '#eef3f5'); C.duvar(E, 0, E.L, y + 0.35, y + 2.5, '#59636b', { c0: P / 2, P, n, W: P - 0.12, H: 1.9, alt: 0.05, katY: 2.4, kot: y + 0.35, cer: '#8b959c', stil: 1 }); }
  C.dosem([[-hu - s, -hv - s], [hu + s, -hv - s], [hu + s, hv + s], [-hu - s, hv + s]], y - 0.36, '#cfd6da', TIP.BETON, -1); C.kirma(-hu - s, hu + s, -hv - s, hv + s, y + 2.5, 0.32, T.kDam ?? '#9c4044', 0.5); C.tab.push(...r.tabelalar); C.onYuz = r.onYuz;
}

const KALIP = { toki3, toki, lojman, hastaneBati, hastaneDogu, hastaneKuzey, okul, belediye, karkas, hal, terasli };
// dünya koordinatıyla yazılan kalıplar: tabanın çevreleyen kutusunun kuzeybatı köşesi burada durmalı (kurulumda bina itilmişse çizim de kayar)
const KOK = { hastaneBati: [-9448.3, -2202.5], hastaneDogu: [-9398, -2147.7], hastaneKuzey: [-9390.5, -2189.4], okul: [-9407, -1989.4] };
export const kalipVar = (ad) => !!KALIP[ad];
export function kalipYap(T, zemin, t, baglam, sade, Y) {
  const p = T.taban, k = KOK[T.kalip]; let F, o = {}, yMin = 1e9, yMax = -1e9, top = 0; const n = p.length / 2;
  for (let i = 0; i < n; i++) { const y = zemin.y(p[i * 2], p[i * 2 + 1]); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); top += y / n; }
  if (k) F = { ox: Math.min(...p.filter((_, i) => !(i % 2))) - k[0], oz: Math.min(...p.filter((_, i) => i % 2)) - k[1], ux: 1, uz: 0, vx: 0, vz: 1 };
  else { const O = Y.tabanOlcu(p), r = (O.aci * Math.PI) / 180; let ux = Math.cos(r), uz = Math.sin(r), hu = O.boy / 2, hv = O.en / 2; // yon: [x, z] ön (−b) yüzün baktığı taraf
    const yon = T.yon ?? (T.kalip === 'hal' || T.kalip === 'terasli' ? [0, -1] : null); if (yon) { let en = -9, sec = 0; for (let i = 0; i < 4; i++) { const c = [[uz, -ux], [ux, uz], [-uz, ux], [-ux, -uz]][i], d = c[0] * yon[0] + c[1] * yon[1]; if (d > en) { en = d; sec = i; } } // −v = [uz, −ux]
      for (let i = 0; i < sec; i++) { [ux, uz] = [-uz, ux]; [hu, hv] = [hv, hu]; } }
    F = { ox: O.cx, oz: O.cz, ux, uz, vx: -uz, vz: ux }; o = { hu, hv }; }
  const C = new Cizer(t, zemin, Y, F, k ? (top + yMax) / 2 : (yMin + 2 * yMax) / 3, yMin - 0.8, sade); KALIP[T.kalip](C, T, { ...o, zemin, t, baglam });
  return { tabelalar: C.tab, onYuz: C.onYuz ?? [] };
}
