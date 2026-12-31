// Bordürsüz sokağın kenarı (yalnız Doğubayazıt). Yol şeridi arazinin 36–50 cm üstünde düz bir banttır; tozlu ara sokakta kaldırım kalkınca bandın
// yanı boşta kalıyordu. Gerçekte asfalt kırıla döküle çakıla karışır, çakıl da evin, duvarın dibine ya da toprağa iner (videolar v07, v04): burada
// şeridin iki yanına üç dilimli, eni ve eğimi değişen dar bir çakıl eteği örülür. Bahçe duvarında duvarın dibinde, evin önünde cephenin dibinde biter.
// Kaldırımın çizildiği yerde (sokak.js) aynı etek kaldırımın dış kenarından başlar: arkasında yarım metrelik düz yüz kalmaz.
//   sokakEtekKur(sehir, zemin, { yd, kaldirimda(x, z, yol, yan, s), bos(x, z) }) → {
//     y(x, z): eteğin üstü ya da null (zemin.yuzeyY sorar; oyuncunun çevresinde çizilen üçgenden, uzakta kesit formülünden)
//     tabanY(x, z): direğin, eşyanın oturduğu kot · duvarY(x, z): bahçe duvarının · acik(x, z, nx, nz): yol kenarından dışa kaç metre boş (en çok ERIM)
//     bagla(dizin): bina dizini · disKenar(…): kaldırımın dış kenarı · ag(malzeme, mobil): çizim }
// Çizim: kameranın çevresindeki 48 m'lik karolardan kurulan tek ağ, yolun kendi malzemesiyle (yeni gölgelendirici yok). Karo ilk gerektiğinde hesaplanır.
import * as THREE from './lib/three.module.js';
import { ETEK_TOZ, YOL_TUR } from './yol-malzeme.js';

const T = 48, ADIM = 3, ERIM = 2.9, KA = 6, KN = T / KA; // karo, kesit aralığı (yol şeridiyle aynı), engel arama erimi, karonun içindeki sorgu ızgarası
const E1 = 0.44, E2 = 1.28, E3 = 2.4; // kesit formülünün ortalama enleri: asfaltın yanında düz pay, yamaç, toprakla buluşma
const PAY = { ana: 0.5, ara: 0.46, tas: 0.44, sokak: 0.42, servis: 0.4, toprak: 0.36 };
const TOZ = ETEK_TOZ, CAKIL = [0.214, 0.191, 0.151], TOPRAK = [0.232, 0.204, 0.158], DIKIM = [0.205, 0.170, 0.126] /* duvar dibindeki dikim toprağı */; // doğrusal renk: asfaltın döküldüğü yerin çakılı → yol kenarındaki tozlu toprak (sehir-zemin.js kenar bandı)
const karma = (i, t) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(t + 0x165667b1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const gur = (u, t) => { const i = Math.floor(u), f = u - i, k = f * f * (3 - 2 * f), a = karma(i, t); return a + (karma(i + 1, t) - a) * k; }; // yol boyunca yumuşak gürültü, 0–1
const profil = (d, a, b, c) => (d <= 0 ? 1 : d < a ? 1 - (0.07 * d) / a : d < b ? 0.93 - (0.43 * (d - a)) / (b - a) : d < c ? 0.5 - (0.5 * (d - b)) / (c - b) : 0); // payın kaçta kaçı kaldı
const anahtar = (i, j) => (i + 4096) * 8192 + j + 4096;

export function sokakEtekKur(sehir, zemin, { yd, kaldirimda = () => false, bos = () => false, toprakRenk = TOZ } = {}) {
  const yollar = sehir.yollar.filter((y) => y.etek && y.p?.length >= 4); if (!yollar.length) return null;
  const etekli = (q) => !!q.etek, sira = new Map(), dis = [], disSira = new Map(); let dizin = null, duvarK = null;
  const kaydet = (m, no, i, x0, x1, z0, z1) => { for (let a = Math.floor(x0 / T); a <= Math.floor(x1 / T); a++) for (let b = Math.floor(z0 / T); b <= Math.floor(z1 / T); b++) { const k = anahtar(a, b), l = m.get(k); if (l) l.push(no, i); else m.set(k, [no, i]); } };
  // iz: eteğin olabileceği 5 m'lik gözler (karma tablo; kot sorgusu her karede binlerce kez gelir, çoğu yer burada elenir)
  const IZ = 5, iz = new Uint8Array(1 << 20), izNo = (a, b) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & 0xfffff, izle = (ax, az, bx, bz, r) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4)); for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; for (let a = Math.floor((x - r) / IZ); a <= Math.floor((x + r) / IZ); a++) for (let b = Math.floor((z - r) / IZ); b <= Math.floor((z + r) / IZ); b++) iz[izNo(a, b)] = 1; } };
  yollar.forEach((y, no) => { const p = y.p, g = y.g / 2 + ERIM + 0.4; for (let i = 2; i < p.length; i += 2) izle(p[i - 2], p[i - 1], p[i], p[i + 1], g + 0.6), kaydet(sira, no, i, Math.min(p[i - 2], p[i]) - g, Math.max(p[i - 2], p[i]) + g, Math.min(p[i - 1], p[i + 1]) - g, Math.max(p[i - 1], p[i + 1]) + g); });

  // ---- engeller: bahçe duvarı çizgisi, bina ----
  const duvarlar = () => { // 32 m'lik kovalar; ilk karo hesaplanırken kurulur
    duvarK = new Map(); for (const [L, tip] of [[sehir.mahalleDuvar, 1], [sehir.etekDuvar, 3]]) for (const q of L ?? []) { const p = q.p ?? q; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1]; for (let a = Math.floor(Math.min(ax, bx) / 32); a <= Math.floor(Math.max(ax, bx) / 32); a++) for (let b = Math.floor(Math.min(az, bz) / 32); b <= Math.floor(Math.max(az, bz) / 32); b++) { const k = anahtar(a, b), l = duvarK.get(k); if (l) l.push(ax, az, bx, bz, tip); else duvarK.set(k, [ax, az, bx, bz, tip]); } } }
    return duvarK; };
  const _e = [0, 0], engel = (x, z, nx, nz) => { // [uzaklık, tür]: 0 yok, 1 duvar, 2 bina, 3 arası kaldırım düzeyinde dolu duvar (sehir.etekDuvar)
    let en = ERIM, tur = 0; const K = duvarK ?? duvarlar(), x1 = x + nx * ERIM, z1 = z + nz * ERIM;
    for (let a = Math.floor(Math.min(x, x1) / 32); a <= Math.floor(Math.max(x, x1) / 32); a++) for (let b = Math.floor(Math.min(z, z1) / 32); b <= Math.floor(Math.max(z, z1) / 32); b++) { const l = K.get(anahtar(a, b)); if (l) for (let q = 0; q < l.length; q += 5) {
      const ex = l[q + 2] - l[q], ez = l[q + 3] - l[q + 1], pay = nx * ez - nz * ex; if (Math.abs(pay) < 1e-6) continue; const ox = l[q] - x, oz = l[q + 1] - z, d = (ox * ez - oz * ex) / pay, u = (ox * nz - oz * nx) / pay; if (u < -0.01 || u > 1.01 || d < -0.5 || d >= en) continue; en = Math.max(0, d); tur = l[q + 4]; } }
    if (dizin) { let o = 0; for (const d of [0.12, 0.45, 0.85, 1.3, 1.75, 2.2, 2.6, 2.9]) { if (d > en + (tur ? 1.7 : 0)) break; if (dizin.icinde(x + nx * d, z + nz * d)) { let a = o, b = d; for (let k = 0; k < 3; k++) { const m = (a + b) / 2; if (dizin.icinde(x + nx * m, z + nz * m)) b = m; else a = m; } en = a; tur = 2; break; } o = d; } } // duvarın 1,7 m gerisinde ev varsa duvar orada çizilmez (bahce-duvar.js): cepheye kadar
    _e[0] = en; _e[1] = tur; return _e; };

  // ---- bir kesit: kenardaki (x, z) noktasından dışa (nx, nz) dört nokta ----
  // P: x, y, z · N: yön · C: renk · B: yol niteliği (eksenden uzaklık, yol boyu)
  let P = new Float32Array(3 * 4096), N = new Float32Array(3 * 4096), C = new Float32Array(3 * 4096), B = new Float32Array(2 * 4096), I = new Uint16Array(6 * 4096), nv = 0, ni = 0;
  const buyut = (A, n) => { const Y = new A.constructor(n); Y.set(A); return Y; };
  const D = [0, 0, 0, 0], Yk = [0, 0, 0, 0];
  // yu: kenarın üstü; ic: rengin iç ucu; yarim: yolun yarı eni (yalnız doku niteliği); tas: kaldırımın arkası (daha dik, daha dar)
  function kesit(x, z, nx, nz, tx, tz, yu, s, tohum, ic, yarim, tas) {
    const t0 = zemin.y(x, z), fark = yu - t0; if (fark < 0.03 || fark > 1.4) return -1;
    const [w, tur] = engel(x, z, nx, nz), h1 = gur(s / 3.1, tohum), h2 = gur(s / 5.3, tohum + 7), h3 = gur(s / 4.1, tohum + 13), h4 = gur(s / 2.3, tohum + 19);
    const a = tas ? 0.18 + 0.2 * h1 : 0.26 + 0.36 * h1, b = tas ? 0.75 + 0.4 * h2 : 1.02 + 0.52 * h2, c = tas ? 1.5 + 0.6 * h3 : 2 + 0.8 * h3;
    const dolu = tas && tur === 3; if (dolu) { D[1] = w * 0.3; D[2] = w * (0.62 + 0.15 * h1); D[3] = w + 0.12; } else if (w >= c) { D[1] = a; D[2] = b; D[3] = c; } else if (tur === 1) { D[1] = Math.min(a, w * 0.45); D[2] = Math.max(D[1] + 0.005, w - 0.03); D[3] = Math.max(D[2] + 0.005, w + 0.13); } else { D[1] = Math.min(a, w * 0.35); D[2] = Math.max(D[1] + 0.005, w * 0.8); D[3] = Math.max(D[2] + 0.005, w + 0.1); }
    D[0] = -0.07; Yk[0] = yu - 0.02;
    for (let j = 1; j < 4; j++) { const d = D[j], X = x + nx * d, Z = z + nz * d; if (dolu) { Yk[j] = yu - (j === 1 ? 0.035 + 0.03 * h2 : j === 2 ? 0.04 + 0.05 * h4 : 0.03); continue; } const t = zemin.y(X, Z), ust = zemin.yolYuzey?.y(X, Z) ?? null; Yk[j] = j === 3 ? t - 0.06 : t + (w < c && tur === 2 && j === 2 ? Math.min(0.11, fark * profil(d, a, b, c)) : fark * profil(d, a, b, c)) - 0.012; if (ust !== null && Yk[j] > ust - 0.06) Yk[j] = ust - 0.06; } // kavşakta öbür yolun altında kalır
    const e = (zemin.y(x + tx * 1.5, z + tz * 1.5) - zemin.y(x - tx * 1.5, z - tz * 1.5)) / 3; // yol boyunca eğim
    if ((nv + 4) * 3 > P.length) { P = buyut(P, P.length * 2); N = buyut(N, N.length * 2); C = buyut(C, C.length * 2); B = buyut(B, B.length * 2); }
    const ilk = nv;
    for (let j = 0; j < 4; j++) {
      const q = nv * 3, o0 = Math.max(0, j - 1), o1 = Math.min(2, j); let u = 0, v = 0; for (let k = o0; k <= o1; k++) { const dd = D[k + 1] - D[k], dy = Yk[k + 1] - Yk[k], l = Math.hypot(dd, dy) || 1; u -= dy / l; v += dd / l; }
      let X = nx * u - tx * e * v, Y = v, Z = nz * u - tz * e * v; const l = Math.hypot(X, Y, Z) || 1; X /= l; Y /= l; Z /= l;
      P[q] = x + nx * D[j]; P[q + 1] = Yk[j]; P[q + 2] = z + nz * D[j]; N[q] = X; N[q + 1] = Y; N[q + 2] = Z;
      const R = dolu ? (j < 1 ? ic : DIKIM) : j < 2 ? ic : j === 2 ? CAKIL : TOPRAK, k = (0.9 + 0.2 * (j & 1 ? h2 : h4)) * (w < c && j > 1 ? 0.86 : 1); C[q] = R[0] * k; C[q + 1] = R[1] * k; C[q + 2] = R[2] * k;
      B[nv * 2] = yarim + D[j]; B[nv * 2 + 1] = s; nv++;
    }
    return ilk;
  }

  // ---- karo ----
  const karolar = new Map(); let hesap = 0;
  const _d = [0, 0, 0, 0, 0];
  const dugum = (p, i, k, n, L) => { // i. parçanın k. kesiti: x, z ve yön (sahne.js kesitDoldur ile aynı)
    const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az; let X = ax + (dx * k) / n, Z = az + (dz * k) / n, gx = dx / L, gz = dz / L;
    if (k === 0 && i > 2) { const ex = ax - p[i - 4], ez = az - p[i - 3], l = Math.hypot(ex, ez), m = Math.max(1, Math.ceil(l / ADIM)); gx = dx / n + ex / m; gz = dz / n + ez / m; } else if (k === n && i + 2 < p.length) { const ex = p[i + 2] - p[i], ez = p[i + 3] - p[i + 1], l = Math.hypot(ex, ez), m = Math.max(1, Math.ceil(l / ADIM)); gx = dx / n + ex / m; gz = dz / n + ez / m; }
    const l = Math.hypot(gx, gz) || 1; _d[0] = X; _d[1] = Z; _d[2] = gx / l; _d[3] = gz / l; return _d; };
  function hesapla(ti, tj) {
    const k0 = anahtar(ti, tj), S = sira.get(k0), Q = disSira.get(k0); if (!S && !Q) { karolar.set(k0, null); return null; }
    nv = ni = 0; hesap++; const x0 = ti * T, z0 = tj * T, x1 = x0 + T, z1 = z0 + T, ek = []; // ek: komşu karonun buraya sarkan dörtgenleri, yalnız kot sorgusu için
    const dort = (a, b) => { // iki kesit arasındaki üç dilim
      if (a < 0 || b < 0) return; const A = a * 3, E = b * 3, mx = (P[A] + P[A + 9] + P[E] + P[E + 9]) / 4, mz = (P[A + 2] + P[A + 11] + P[E + 2] + P[E + 11]) / 4, icte = mx >= x0 && mx < x1 && mz >= z0 && mz < z1;
      if (!icte && (Math.max(P[A], P[A + 9], P[E], P[E + 9]) < x0 || Math.min(P[A], P[A + 9], P[E], P[E + 9]) > x1 || Math.max(P[A + 2], P[A + 11], P[E + 2], P[E + 11]) < z0 || Math.min(P[A + 2], P[A + 11], P[E + 2], P[E + 11]) > z1)) return;
      const ust = (P[A + 9] - P[A]) * (P[E + 2] - P[A + 2]) - (P[A + 11] - P[A + 2]) * (P[E] - P[A]) < 0; // dış yan hangi elde: üst yüz yukarı baksın
      if (ni + 18 > I.length) I = buyut(I, I.length * 2);
      for (let j = 0; j < 3; j++) { const u = ust ? [a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1] : [a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1]; if (icte) for (const v of u) I[ni++] = v; else ek.push(...u); } };
    if (S) for (let q = 0; q < S.length; q += 2) {
      const y = yollar[S[q]], i = S[q + 1], p = y.p, dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = Math.hypot(dx, dz); if (L < 0.02) continue;
      const n = Math.max(1, Math.ceil(L / ADIM)), w = y.g / 2, ic = y.s === 'toprak' ? toprakRenk : TOZ, tohum = S[q] * 4, pay = PAY[y.s] ?? 0.42; let s0 = 0; for (let m = 2; m < i; m += 2) s0 += Math.hypot(p[m] - p[m - 2], p[m + 1] - p[m - 1]);
      const sec = (X, Z, nx, nz, tx, tz, s, yan) => { // kenar noktasında çizilecek kesit var mı
        if (X < x0 - 4 || X > x1 + 4 || Z < z0 - 4 || Z > z1 + 4) return -2; if (kaldirimda(X + nx * 0.3, Z + nz * 0.3, y, yan, s) || bos(X + nx * 0.8, Z + nz * 0.8) || zemin.kopruY?.(X, Z) != null) return -1;
        const yol = zemin.yolYuzey, yu = yol?.y(X - nx * 0.05, Z - nz * 0.05) ?? zemin.y(X, Z) + pay; if (yol && yol.y(X + nx * 0.35, Z + nz * 0.35) != null && yol.y(X + nx * 1.4, Z + nz * 1.4) != null && yol.y(X + nx * 2.3, Z + nz * 2.3) != null) return -1; // başka yolun altında
        return kesit(X, Z, nx, nz, tx, tz, yu, s, tohum + (yan > 0 ? 0 : 1), ic, w, false); };
      for (const yan of [1, -1]) { let once = -2; for (let k = 0; k <= n; k++) { const [x, z, tx, tz] = dugum(p, i, k, n, L), nx = -tz * yan, nz = tx * yan, bu = sec(x + nx * w, z + nz * w, nx, nz, tx, tz, s0 + (L * k) / n, yan); if (k && once >= 0 && bu >= 0) dort(once, bu); else if (k && Math.min(once, bu) === -1 && Math.max(once, bu) >= 0) { // etek kaldırıma, köprüye, öbür yola dek uzanır: 3 m'lik boşluk kalmaz
        let var1 = once >= 0 ? k - 1 : k, yok = once >= 0 ? k : k - 1, son = -1; for (let u = 0; u < 3; u++) { const m = (var1 + yok) / 2, [X, Z, tx, tz] = dugum(p, i, m, n, L), nx = -tz * yan, nz = tx * yan, v = sec(X + nx * w, Z + nz * w, nx, nz, tx, tz, s0 + (L * m) / n, yan); if (v >= 0) { var1 = m; son = v; } else yok = m; } if (son >= 0) once >= 0 ? dort(once, son) : dort(son, bu); }
        once = bu; } }
      // yolun ucu: etek köşeleri dolanır (öbür yola bağlanıyorsa o yolun altında kalır)
      for (const bas of [1, 0]) { if (bas ? i !== 2 : i !== p.length - 2) continue; const [x, z, tx0, tz0] = dugum(p, i, bas ? 0 : n, n, L), tx = bas ? -tx0 : tx0, tz = bas ? -tz0 : tz0, s = bas ? 0 : s0 + L; if (zemin.yolYuzey?.y(x + tx * 1.2, z + tz * 1.2) != null && zemin.yolYuzey.y(x + tx * 2.6, z + tz * 2.6) != null) continue;
        let once = -1; for (const [o, a] of [[1, 90], [1, 60], [1, 30], [1, 0], [0.33, 0], [-0.33, 0], [-1, 0], [-1, -30], [-1, -60], [-1, -90]]) { const c = Math.cos((a * Math.PI) / 180), f = Math.sin((a * Math.PI) / 180), nx = tx * c - tz * f, nz = tz * c + tx * f, X = x - tz * w * o - tx * 0.05, Z = z + tx * w * o - tz * 0.05, bu = sec(X, Z, nx, nz, -nz, nx, s + a * 0.02 + o, 1); dort(once, bu); once = bu; } }
    }
    if (Q) for (let q = 0; q < Q.length; q += 2) { // kaldırımın dış kenarı
      const o = Q[q], A = dis.slice(o, o + 10), ks = (e) => { const X = A[e], Z = A[e + 1], nx = A[e + 2], nz = A[e + 3]; return bos(X + nx * 0.8, Z + nz * 0.8) || zemin.yolYuzey?.y(X + nx * 0.4, Z + nz * 0.4) != null ? -1 : kesit(X, Z, nx, nz, -nz, nx, A[e + 4], (X + Z) * 0.71, 91, CAKIL, 5, true); };
      dort(ks(0), ks(5)); }
    if (!ni && !ek.length) { karolar.set(k0, null); return null; }
    const say = ni; while (ni + ek.length > I.length) I = buyut(I, I.length * 2); I.set(ek, ni); ni += ek.length;
    const K = { P: P.slice(0, nv * 3), N: N.slice(0, nv * 3), C: C.slice(0, nv * 3), B: B.slice(0, nv * 2), I: I.slice(0, ni), say, x0, z0, bas: new Uint16Array(KN * KN + 1), dz: null, ti, tj };
    const h = (v, o) => Math.max(0, Math.min(KN - 1, Math.floor((v - o) / KA))); // sorgu ızgarası: üçgenler 6 m'lik gözlerde
    for (const yaz of [false, true]) { let uc = null; if (yaz) { for (let c = 0; c < KN * KN; c++) K.bas[c + 1] += K.bas[c]; uc = K.bas.slice(0, KN * KN); K.dz = new Uint16Array(K.bas[KN * KN]); }
      for (let t = 0; t < ni; t += 3) { const a = K.I[t] * 3, b = K.I[t + 1] * 3, c = K.I[t + 2] * 3, p = K.P, a0 = h(Math.min(p[a], p[b], p[c]), x0), a1 = h(Math.max(p[a], p[b], p[c]), x0), c0 = h(Math.min(p[a + 2], p[b + 2], p[c + 2]), z0), c1 = h(Math.max(p[a + 2], p[b + 2], p[c + 2]), z0); for (let u = a0; u <= a1; u++) for (let v = c0; v <= c1; v++) { const g = v * KN + u; if (yaz) K.dz[uc[g]++] = t; else K.bas[g + 1]++; } } }
    karolar.set(k0, K); return K;
  }

  const cizilenY = (K, x, z) => { // karonun üçgenlerinden kot
    const g = Math.min(KN - 1, Math.floor((z - K.z0) / KA)) * KN + Math.min(KN - 1, Math.floor((x - K.x0) / KA)), p = K.P; let en = null;
    for (let q = K.bas[g], son = K.bas[g + 1]; q < son; q++) { const t = K.dz[q], a = K.I[t] * 3, b = K.I[t + 1] * 3, c = K.I[t + 2] * 3, ax = p[a] - p[c], az = p[a + 2] - p[c + 2], bx = p[b] - p[c], bz = p[b + 2] - p[c + 2], d = bz * ax - bx * az; if (Math.abs(d) < 1e-7) continue;
      const u = (bz * (x - p[c]) - bx * (z - p[c + 2])) / d, v = (ax * (z - p[c + 2]) - az * (x - p[c])) / d; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; const y = u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1]; if (en === null || y > en) en = y; }
    return en; };
  const formul = (x, z) => { const d = yd.mesafe(x, z, etekli); return d > -0.5 && d < E3 ? 0.42 * profil(d, E1, E2, E3) : 0; };
  const y = (x, z, t = zemin.y(x, z)) => { if (!iz[izNo(Math.floor(x / IZ), Math.floor(z / IZ))]) return null; const k = anahtar(Math.floor(x / T), Math.floor(z / T)), K = karolar.get(k); if (K === null) return null; if (K === undefined) { if (!sira.has(k) && !disSira.has(k)) return null; const f = formul(x, z); return f > 0.004 && !kaldirimda(x, z, null) && !bos(x, z) ? t + f : null; } const v = cizilenY(K, x, z); return v !== null && v > t ? v : null; };

  // ---- çizim: kameranın çevresindeki karolar tek ağda ----
  class EtekAgi extends THREE.LOD { // çizici her karede update çağırır (bahce-duvar.js gibi)
    constructor(malzeme, mobil) { super(); Object.assign(this, { name: 'sokak_etek', R: mobil ? 130 : 420, sure: mobil ? 2 : 3.5, lx: 1e9, lz: 1e9, liste: [], eksik: [], kap: 0, imza: '', bekle: 0, malzeme }); this.g = new THREE.BufferGeometry(); this.m = null; }
    update(kamera) {
      const e = kamera.matrixWorld.elements, x = e[12], z = e[14]; if (this.bekle > 0) this.bekle--;
      if ((x - this.lx) ** 2 + (z - this.lz) ** 2 > 100) { this.lx = x; this.lz = z; this.liste = [];
        const r = this.R, L = []; for (let a = Math.floor((x - r) / T); a <= Math.floor((x + r) / T); a++) for (let b = Math.floor((z - r) / T); b <= Math.floor((z + r) / T); b++) { const k = anahtar(a, b); if (!sira.has(k) && !disSira.has(k)) continue; const d = Math.hypot(Math.max(0, Math.abs((a + 0.5) * T - x) - T / 2), Math.max(0, Math.abs((b + 0.5) * T - z) - T / 2)); if (d < r) L.push([d, a, b, k]); }
        L.sort((p, q) => p[0] - q[0]); this.liste = L; this.eksik = L.filter((q) => karolar.get(q[3]) === undefined).reverse(); this.imza2 = L.map((q) => q[3]).sort().join();
        if (karolar.size > (this.R < 200 ? 260 : 1600)) for (const [k, K] of karolar) if (K && Math.hypot(K.x0 - x, K.z0 - z) > this.R * 2.2) karolar.delete(k); }
      let yeni = false; if (this.eksik.length) { const t = performance.now(); do { const q = this.eksik.pop(); hesapla(q[1], q[2]); yeni = true; } while (this.eksik.length && performance.now() - t < this.sure); }
      if (yeni || this.imza !== this.imza2) { this.kirli = true; this.imza = this.imza2; } if (this.kirli && (!this.eksik.length || !this.bekle)) this.kur();
    }
    kur() {
      this.kirli = false; this.bekle = 8; let v = 0, s = 0; const L = this.liste.map((q) => karolar.get(q[3])).filter(Boolean); for (const K of L) { v += K.P.length / 3; s += K.say; } if (!v) { if (this.m) this.m.visible = false; return; }
      const g = this.g; if (v > this.kap || s > this.kapI) { g.dispose(); this.kap = Math.ceil(v * 1.35); this.kapI = Math.ceil(s * 1.35); for (const [ad, n] of [['position', 3], ['normal', 3], ['color', 3], ['yolB', 4]]) g.setAttribute(ad, new THREE.BufferAttribute(new Float32Array(this.kap * n), n).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.kapI), 1).setUsage(THREE.DynamicDrawUsage)); }
      const A = g.attributes, I2 = g.index.array; let o = 0, i = 0;
      for (const K of L) { const n = K.P.length / 3; A.position.array.set(K.P, o * 3); A.normal.array.set(K.N, o * 3); A.color.array.set(K.C, o * 3); const b = A.yolB.array; for (let q = 0; q < n; q++) { const r = (o + q) * 4; b[r] = K.B[q * 2]; b[r + 1] = K.B[q * 2 + 1]; b[r + 2] = YOL_TUR.banket; b[r + 3] = 0; } for (let q = 0; q < K.say; q++) I2[i++] = K.I[q] + o; o += n; }
      for (const [ad, n] of [['position', 3], ['normal', 3], ['color', 3], ['yolB', 4]]) { A[ad].clearUpdateRanges(); A[ad].addUpdateRange(0, o * n); A[ad].needsUpdate = true; } g.index.clearUpdateRanges(); g.index.addUpdateRange(0, i); g.index.needsUpdate = true; g.setDrawRange(0, i);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.lx, zemin.y(this.lx, this.lz), this.lz), this.R + T * 1.5);
      if (!this.m) { this.m = new THREE.Mesh(g, this.malzeme); Object.assign(this.m, { name: 'sokak_etek_ag', receiveShadow: true, matrixAutoUpdate: false }); this.add(this.m); this.m.updateMatrixWorld(true); } this.m.visible = true;
    }
  }

  return {
    y, engel, formul, hesapla, karolar, bos,
    tabanY: (x, z) => zemin.y(x, z) + formul(x, z),
    duvarY: (x, z) => zemin.y(x, z) + Math.min(0.28, formul(x, z)), // bahçe duvarı: 35 cm'si gömülü, arka yüzünün altı açılmasın
    acik: (x, z, nx, nz) => engel(x, z, nx, nz)[0],
    bagla(d) { dizin = d; },
    disKenar(ax, az, anx, anz, ay, bx, bz, bnx, bnz, by) { const o = dis.length; dis.push(ax, az, anx, anz, ay, bx, bz, bnx, bnz, by); izle(ax, az, bx, bz, 3.2); kaydet(disSira, o, 0, Math.min(ax, bx) - 2.6, Math.max(ax, bx) + 2.6, Math.min(az, bz) - 2.6, Math.max(az, bz) + 2.6); },
    ag: (malzeme, mobil = false) => new EtekAgi(malzeme, mobil),
    sayi: () => { let v = 0, u = 0, k = 0; for (const K of karolar.values()) if (K) { k++; v += K.P.length / 3; u += K.say / 3; } return { karo: k, kose: v, ucgen: u, hesap }; },
    get dugumSay() { return sira.size; },
  };
}
