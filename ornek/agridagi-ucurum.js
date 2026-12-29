// Ağrı Dağı: kuzeydoğudaki derin yarık (UCURUM), Küçük Ağrı konisi ve iki dağın arasındaki volkan konileri.
// Arazi (zemin.y, dag.bin) değişmez: üstüne giydirilen ağ, kenarı saydamlaşarak arazinin kendi yüzeyine karışır. Yarığın duvarında ağ kat kat kabarır (lav bantları, sırtlar);
// oyuncuya yaklaşan yerde kabarma söner, yüzey zemin.y'ye iner (ayak ve teker gömülmez). Küçük Ağrı ve konilerde kabarma yok: arazinin üçgenleriyle aynı düzlem.
// En çok üç çizim: örtü (BatchedMesh; karo karo sıklık) · kırık kaya basamakları (örneklenmiş) · moloz (örneklenmiş). İri olanlar katıdır: carp(x, z, pay), agridagi-kaya.js'in engel zincirinden sorulur.
// Döküntü çizgileri: gürültü arazinin eğimi boyunca süpürülür (tIz), yani oluklar ve taş yelpazeleri gerçek yamacı izler.
import * as THREE from './lib/three.module.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { pusGLSL } from './pus.js';
import { AGRI_U } from './agridagi-arazi.js';
import { mevsimKarGLSL } from './agridagi-uzak.js';
import { AGRIDAGI, AGRIDAGI_KUTU as B, KUCUK, MEVSIM_KAR, UCURUM, gurultu, korunan, rastgele, smo } from './agridagi-yer.js';

const D = B.dx, DZ = B.dz, N = B.nx, NZ = B.nz, Y0 = 3500, O = { x: 18000, z: -18000 }, KARO = 8; // Y0, O: grubun kökü
// yarığın dibi (yükselti verisinde en alçak yol) ve iki yana yarı genişliği (m)
const DERE = [[15000, -21200, 1000], [15450, -21860, 1150], [15724, -22382, 1200], [16081, -22842, 1200], [16424, -23318, 1150], [16857, -23717, 1100], [17316, -24095, 1000], [17711, -24540, 950], [18147, -24905, 900], [18549, -25346, 900]];
// küçük volkan konileri (yükselti verisinden): [x, z, koninin yarıçapı, krater yarıçapı | 0]
export const KONILER = [[20040, -14430, 620, 145], [19260, -14500, 250, 0], [19100, -15080, 250, 0], [19200, -14120, 270, 0], [19500, -14170, 210, 0], [19270, -13750, 290, 0], [19530, -13740, 260, 0], [19440, -13350, 170, 0], [19780, -12810, 680, 190],
  [18930, -12110, 270, 130], [19020, -11680, 170, 75], [20420, -10620, 380, 150], [18770, -15540, 290, 95], [18790, -15980, 260, 120]];
const bolgeKur = (ad, x0, z0, x1, z1) => { const i0 = Math.max(0, Math.round((x0 - B.x0) / D)), j0 = Math.max(0, Math.round((z0 - B.z0) / DZ)), nx = Math.min(N - 1, Math.round((x1 - B.x0) / D)) - i0 + 1, nz = Math.min(NZ - 1, Math.round((z1 - B.z0) / DZ)) - j0 + 1, bx = B.x0 + i0 * D, bz = B.z0 + j0 * DZ, gen = (nx - 1) * D, boy = (nz - 1) * DZ; return { ad, i0, j0, nx, nz, x0: bx, z0: bz, gen, boy, mx: bx + gen / 2, mz: bz + boy / 2 }; };
const BOLGELER = [bolgeKur('ucurum', UCURUM.x0, UCURUM.z0, UCURUM.x1, UCURUM.z1), bolgeKur('kucuk', KUCUK.x - 2650, KUCUK.z - 2650, KUCUK.x + 2650, KUCUK.z + 2650), bolgeKur('koni', 18250, -16400, 20850, -10100)];
const nefes = () => new Promise((r) => setTimeout(r, 0));
const dilimleyici = (ms) => { let t = performance.now(); return () => { if (performance.now() - t < ms) return null; return nefes().then(() => { t = performance.now(); }); }; }; // ms dolunca sırayı bırak: kare donmasın

// ---------- lav katmanları ----------
// Katman kotu S = y + 0,2·(zirveye uzaklık) + kıvrım: akıntılar zirveden dışa eğimli. Her katmanın altı uçurum, üstü basamak
const S0 = 2200, S_BOY = 3600, KAT = (() => { const r = rastgele(5137), L = []; for (let s = S0; s < S0 + S_BOY + 200;) { const h = 46 + 62 * r(); L.push({ s, h, ton: r(), kizil: r() < 0.24 ? 0.5 + 0.5 * r() : 0, g: 0.35 + 0.65 * r() }); s += h; } return L; })();
const KAT_NO = (() => { const o = new Uint8Array(S_BOY / 4 + 60); for (let i = 0, k = 0; i < o.length; i++) { while (k + 1 < KAT.length && KAT[k + 1].s <= S0 + i * 4) k++; o[i] = k; } return o; })();
const katBul = (S) => { let k = KAT_NO[Math.max(0, Math.min(KAT_NO.length - 1, ((S - S0) / 4) | 0))]; if (k + 1 < KAT.length && S >= KAT[k + 1].s) k++; return KAT[k]; };
const UC = 0.45; // katmanın bu payına dek uçurum, sonrası basamak
function katDokusu() { // S boyunca: ton, kızıllık, uçurum dibi gölgesi, sütunlu mu
  const n = 1024, V = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const S = S0 + ((i + 0.5) / n) * S_BOY, k = katBul(S), t = (S - k.s) / k.h; V.set([k.ton * 255, k.kizil * 255, 255 * k.g * (1 - smo(0, 0.16, t)), (k.ton * 7.3) % 1 < 0.42 ? 255 : 0], i * 4); }
  const d = new THREE.DataTexture(V, n, 1); Object.assign(d, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); return d;
}

// ---------- 45 m'lik düğüm alanları ----------
async function dugumler(T, R, no, dilim) {
  const h = T.h, n = R.nx * R.nz, A = Object.fromEntries(['a', 'k', 'kz', 'bz', 'ao', 'kb', 'gx', 'gz', 'eg', 'kab', 'r', 'g', 'b'].map((e) => [e, new Float32Array(n)])); Object.assign(R, A);
  const at = (i, j) => h[Math.min(NZ - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))], YON = Array.from({ length: 8 }, (_, a) => [Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4)]), dog = (v) => Math.pow(v, 2.2);
  for (let v = 0; v < R.nz; v++) {
    for (let u = 0; u < R.nx; u++) {
      const q = v * R.nx + u, i = R.i0 + u, j = R.j0 + v, x = B.x0 + i * D, z = B.z0 + j * DZ, y = at(i, j), gx = (at(i + 1, j) - at(i - 1, j)) / (2 * D), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * DZ), eg = Math.hypot(gx, gz), kab = y - (at(i + 2, j) + at(i - 2, j) + at(i, j + 2) + at(i, j - 2)) / 4, kv = Math.max(-0.35, Math.min(0.35, kab / 40)), nb = gurultu(x / 420 + 3, z / 420), nk = gurultu(x / 150 + 9, z / 150), buz = T.buz?.(x, z) ?? 0;
      let ao = 0; for (const [c, s] of YON) { let en = 0; for (const m of [1.5, 3, 6, 11, 18]) en = Math.max(en, (at(Math.round(i + c * m), Math.round(j + s * m)) - y) / (m * D)); ao += en / Math.hypot(1, en); } ao = 1 - ao / 8;
      let a = 0, k = 0, kz = 0, kb = 0;
      if (no === 0) {
        let d = 1e9, w = 1000; for (let e = 1; e < DERE.length; e++) { const [ax, az, aw] = DERE[e - 1], [bx, bz, bw] = DERE[e], ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), m = Math.hypot(ax + ex * t - x, az + ez * t - z); if (m < d) { d = m; w = aw + (bw - aw) * t; } }
        const ic = 1 - smo(w * 0.78, w * 1.18, d + nb * 170), dik = smo(0.80, 1.12, eg) * (1 - smo(1900, 2500, d));
        a = Math.max(ic, dik) * (1 - smo(0.35, 0.7, buz) * (1 - smo(0.85, 1.2, eg))) * (1 - smo(2750, 2500, y) * (1 - smo(0.3, 0.5, eg))) * smo(260, 620, Math.hypot(x - AGRIDAGI.x, z - AGRIDAGI.z)) * Math.min(1, smo(40, 420, z - B.z0)) * smo(0, 300, z - R.z0) * smo(0, 300, x - R.x0) * smo(0, 300, R.x0 + R.gen - x) * smo(0, 300, R.z0 + R.boy - z);
        k = smo(0.70, 1.06, eg + kv * 0.6 + nk * 0.10); kz = smo(0.12, 0.65, nb + 0.45 * gurultu(x / 190 + 5, z / 190)) * 0.85; kb = (1 - smo(0.42, 0.66, eg)) * ic * smo(3020, 3260, y + nk * 90) * (1 - smo(500, 900, d));
      } else if (no === 1) {
        const r = Math.hypot(x - KUCUK.x, z - KUCUK.z); a = 1 - smo(1850, 2550, r + nb * 260); k = Math.max(smo(0.80, 1.05, eg + kv * 0.8) * 0.7, smo(330, 90, r + nk * 110) * 0.85, smo(0.10, 0.26, kv) * smo(1500, 700, r) * (0.35 + 0.35 * nk)); kz = Math.max(smo(760, 160, r + nk * 190), 0.5 * smo(0.25, 0.6, nb) * smo(1700, 900, r));
      } else for (const [cx, cz, kr, ag] of KONILER) {
        const d = Math.hypot(x - cx, z - cz) + nk * kr * 0.10; a = Math.max(a, 1 - smo(kr * 0.72, kr * 1.06, d)); kz = Math.max(kz, ag ? Math.max(1 - smo(ag * 1.15, ag * 1.9, d), 0.45 * (1 - smo(kr * 0.4, kr * 0.9, d))) : 0.72 * (1 - smo(kr * 0.2, kr * 0.85, d))); if (ag) k = Math.max(k, 0.55 * smo(ag * 0.35, ag * 0.2, Math.abs(d - ag * 1.05)) * (0.55 + 0.45 * nk)); k = Math.max(k, smo(0.85, 1.05, eg) * 0.7);
      }
      const re = T.renk?.(x, z), yk = smo(2600, 4200, y); A.a[q] = a; A.k[q] = k; A.kz[q] = kz; A.kb[q] = kb; A.bz[q] = buz; A.ao[q] = ao; A.gx[q] = gx; A.gz[q] = gz; A.eg[q] = eg; A.kab[q] = kab;
      // uydu rengi (sRGB → doğrusal); karlı piksel kayanın rengi sayılmaz
      const L = re ? 0.3 * re[0] + 0.59 * re[1] + 0.11 * re[2] : 1, w = re ? 1 - smo(0.50, 0.66, L) : 0; A.r[q] = (re ? dog(re[0]) * w : 0) + (0.150 - 0.034 * yk) * (1 - w); A.g[q] = (re ? dog(re[1]) * w : 0) + (0.124 - 0.026 * yk) * (1 - w); A.b[q] = (re ? dog(re[2]) * w : 0) + (0.094 - 0.012 * yk) * (1 - w);
    }
    const w = dilim(); if (w) await w;
  }
  const P = R.P = new Float32Array(n * 10); ALAN.forEach((e, c) => { const V = A[e]; for (let q = 0; q < n; q++) P[q * 10 + c] = V[q]; });
}
// (u, v) düğüm birimi → yüzeyin bütün değerleri (o'ya yazar; o.v: ALAN sırası). Yükseklik Izgara.yukseklik ile aynı köşegende
const ALAN = ['a', 'k', 'kz', 'bz', 'ao', 'kb', 'r', 'g', 'b', 'eg'];
const yeniO = () => ({ v: new Float32Array(10) });
function deger(h, R, no, u, v, o) {
  const x = R.x0 + u * D, z = R.z0 + v * DZ, fx = Math.min(N - 1.00001, Math.max(0, u + R.i0)), fz = Math.min(NZ - 1.00001, Math.max(0, v + R.j0)), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, c = j * N + i, A = h[c], E = h[c + 1], C = h[c + N], G = h[c + N + 1];
  o.x = x; o.z = z; o.y = tx + tz <= 1 ? A + (E - A) * tx + (C - A) * tz : G + (C - G) * (1 - tx) + (E - G) * (1 - tz);
  const v_ = o.v, P = R.P, uu = Math.min(R.nx - 1.00001, Math.max(0, u)), vv = Math.min(R.nz - 1.00001, Math.max(0, v)), a = Math.floor(uu), b = Math.floor(vv), s = uu - a, t = vv - b, q = (b * R.nx + a) * 10, q2 = q + R.nx * 10, w0 = (1 - s) * (1 - t), w1 = s * (1 - t), w2 = (1 - s) * t, w3 = s * t; for (let e = 0; e < 10; e++) v_[e] = P[q + e] * w0 + P[q + 10 + e] * w1 + P[q2 + e] * w2 + P[q2 + 10 + e] * w3;
  o.off = 0; o.S = o.y; o.t = 1; o.amp = 0; o.H = 50;
  if (no === 0) {
    const kf = smo(0.28, 0.80, v_[1]), ks = 0.2 * Math.hypot(x - AGRIDAGI.x, z - AGRIDAGI.z) + 15 * gurultu(x / 330 + 1, z / 330) + 5 * gurultu(x / 95, z / 95 + 4); o.S = o.y + ks;
    if (kf > 0.01) { // basamak: katmanın altı dik çıkar, üstü yatıklaşıp araziye döner (hep arazinin üstünde) + sırtlar
      const K = katBul(o.S), t = (o.S - K.s) / K.h, p = Math.min(1, t / UC), amp = K.g * smo(-0.45, 0.45, gurultu(x / 210 + K.ton * 40, z / 210)); o.t = t; o.amp = amp * kf; o.H = K.h;
      const sirt = 1 - Math.abs(gurultu(x / 120 + 7, z / 120)); o.off = kf * (Math.min(27, K.h * (p * (1.25 - 0.25 * p) - t) * amp * 0.95) + 9 * sirt * sirt * smo(0.3, 0.8, v_[1]) + 3.4 * (gurultu(x / 37, z / 37 + 2) + 0.6)) * smo(0.05, 0.4, v_[0]); if (o.off < 0) o.off = 0; }
  }
  return o;
}

// ---------- döküntü çizgileri: eğim boyunca süpürülmüş gürültü ----------
// Katman başına N×N, iki kanal: r ince çizgi (~10 m), g geniş oluk (~70 m)
async function izDokusu(BL, mobil, dilim) {
  const M = mobil ? 320 : 576, V = new Uint8Array(M * M * 2 * BOLGELER.length), r = rastgele(3896);
  for (const [no, R] of BL.entries()) for (const kaba of [1, 0]) {
    const n = kaba ? M / 2 : M, tx = R.gen / n, tz = R.boy / n, adim = Math.max(tx, tz), sayi = kaba ? 24 : mobil ? 8 : 11, W = new Float32Array(n * n), X = new Float32Array(n * n), Y = new Float32Array(n * n), C = new Float32Array(n * n); for (let i = 0; i < W.length; i++) W[i] = r();
    // beyaz gürültüyü çizgi genişliğine yumuşat (kutu süzgeci, metrede eşit)
    const suz = async (cx, cz) => { for (const [yat, en] of [[1, cx], [0, cz]]) { if (en) for (let a = 0; a < n; a++) { let s = 0; const k = (b) => (yat ? a * n + ((b + n) % n) : ((b + n) % n) * n + a); for (let b = -en; b <= en; b++) s += W[k(b)]; for (let b = 0; b < n; b++) { C[k(b)] = s / (2 * en + 1); s += W[k(b + en + 1)] - W[k(b - en)]; } if (a === n - 1) W.set(C); } await nefes(); } };
    await nefes(); if (kaba) { const e = Math.max(1, Math.round(26 / tx)), f = Math.max(1, Math.round(26 / tz)); await suz(e, f); await suz(e, f); } else if (tx < 6) await suz(1, 0);
    for (let j = 0; j < n; j++) { const v = Math.min(R.nz - 1.001, ((j + 0.5) / n) * (R.nz - 1)), b = Math.floor(v), t = v - b; for (let i = 0; i < n; i++) { const u = Math.min(R.nx - 1.001, ((i + 0.5) / n) * (R.nx - 1)), a = Math.floor(u), s = u - a, q = b * R.nx + a, f = (A) => (A[q] * (1 - s) + A[q + 1] * s) * (1 - t) + (A[q + R.nx] * (1 - s) + A[q + R.nx + 1] * s) * t, k = j * n + i; if (f(R.a) < 0.004) { X[k] = 9; continue; } const gx = f(R.gx), gz = f(R.gz), g = Math.hypot(gx, gz) || 1, e = smo(0.03, 0.16, g) / g; X[k] = (gx * e * adim * 1.25) / tx; Y[k] = (gz * e * adim * 1.25) / tz; } const w = dilim(); if (w) await w; }
    let ort = 0, kare = 0, say = 0;
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const k = j * n + i; if (X[k] === 9) { C[k] = -1; continue; } let s = W[k], c = 1; for (const yon of [1, -1]) { let x = i + 0.5, z = j + 0.5, q = k; for (let e = 0; e < sayi; e++) { x += X[q] * yon; z += Y[q] * yon; if (x < 0 || z < 0 || x >= n || z >= n) break; q = (z | 0) * n + (x | 0); if (X[q] === 9) break; s += W[q]; c++; } } const d = s / c; C[k] = d; ort += d; kare += d * d; say++; } const w = dilim(); if (w) await w; }
    ort /= say || 1; const ss = Math.sqrt(Math.max(1e-9, kare / (say || 1) - ort * ort)), U = (k) => (C[k] < 0 ? 0.5 : Math.min(1, Math.max(0, 0.5 + ((C[k] - ort) / ss) * 0.21))), e0 = no * M * M * 2;
    await nefes(); if (!kaba) for (let k = 0; k < n * n; k++) V[e0 + k * 2] = U(k) * 255;
    else for (let j = 0; j < M; j++) { const v = Math.min(n - 1.001, Math.max(0, (j + 0.5) / 2 - 0.5)), b = Math.floor(v), t = v - b; for (let i = 0; i < M; i++) { const u = Math.min(n - 1.001, Math.max(0, (i + 0.5) / 2 - 0.5)), a = Math.floor(u), s = u - a, q = b * n + a; V[e0 + (j * M + i) * 2 + 1] = ((U(q) * (1 - s) + U(q + 1) * s) * (1 - t) + (U(q + n) * (1 - s) + U(q + n + 1) * s) * t) * 255; } }
    const w = dilim(); if (w) await w;
  }
  const t = new THREE.DataArrayTexture(V, M, M, BOLGELER.length); Object.assign(t, { format: THREE.RGFormat, type: THREE.UnsignedByteType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: mobil ? 2 : 4, unpackAlignment: 2, needsUpdate: true, name: 'agridagi_dokuntu_izi' }); return t;
}

// ---------- malzeme ----------
const v3 = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; }, f1 = (v) => v.toFixed(5);
const tek = (hex, renk) => { const c = new THREE.Color(hex).getHex(THREE.SRGBColorSpace), t = new THREE.DataTexture(new Uint8Array([c >> 16, (c >> 8) & 255, c & 255, 255]), 1, 1); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const HASH = 'float kH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }';
function malzemeKur(mobil, tIz, BL, uydu) { // uydu: arazinin renk dokusu (AGRI_U.tAgR, kutunun tamamı) ya da null: köşe rengi
  const yedek = { kaya: tek('#3a342c', true), moloz: tek('#948862', true), n: tek('#8080ff', false), kat: katDokusu() }, M = tIz.image.width;
  const U = { tIz: { value: tIz }, tKat: { value: yedek.kat }, tKaya: { value: yedek.kaya }, tMoloz: { value: yedek.moloz }, tKayaN: { value: yedek.n }, uOyuncu: { value: new THREE.Vector3(0, -1e5, 0) }, uKamera: { value: new THREE.Vector3() }, uKes: { value: new THREE.Vector2(150, 150) }, uMer: { value: BL.map((r) => new THREE.Vector2(r.mx - O.x, r.mz - O.z)) }, tUydu: { value: uydu ?? yedek.moloz }, uKat: AGRI_U.uAgKat, tSirt: { value: AGRI_U.tAgK.value ?? yedek.moloz }, uMevsimKar: MEVSIM_KAR, uBoy: { value: BL.map((r) => new THREE.Vector2(r.gen, r.boy)) } };
  const hazir = typeof document === 'undefined' ? Promise.resolve() : Promise.all([['tKaya', 'kaya_renk', true], ['tMoloz', 'arsa_toprak_renk', true], ...(mobil ? [] : [['tKayaN', 'kaya_normal', false]])].map(([u, ad, renk]) => doku(ad, { renk }).then((t) => { if (t) U[u].value = t; }).catch(() => 0)));
  const yap = (ornek) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, transparent: !ornek }); // örtü saydam sırada çizilir: kenarı arazinin üstüne karışır, derinliği yine yazar
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, { uHavaIslak: HAVA_U.islaklik, uHavaKar: HAVA_U.kar, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aA, aB, aRk; ${ornek ? 'attribute vec4 aC; attribute float aKol; uniform vec3 uKamera; uniform vec2 uKes;' : 'attribute vec2 aC;'} uniform vec3 uOyuncu; uniform vec2 uMer[3];
        varying vec4 vA, vB; varying vec3 vRk, vKp, vKn, vE; varying vec3 vBl; float kDus = 0.0; ${HASH}`)
        .replace('#include <begin_vertex>', () => `#include <begin_vertex>
          vA = aA; vB = aB; vRk = aRk.rgb * aRk.rgb; vKn = objectNormal; vBl = vec3(1.0, 1.0, 0.5); int kTur = int(aB.w * 255.0 + 0.5); vec3 kDun;
          ${ornek ? `{ vec3 kt = vec3(aC.w, aC.w * 1.7 + 3.1, aC.w * 2.3 + 7.7), yer = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
            if (aKol >= 0.0) { // kaya basamağı: yan yana bloklar başka boyda, önde ya da geride; çatlak yerleri kayar
              float ust = smoothstep(-1.0, -0.35, position.y), sn = floor((position.x + 0.5) * 4.0 + 0.5);
              transformed.x += (kH(vec3(sn * 3.7, kt.xy)) - 0.5) * 0.19 * step(abs(position.x), 0.49); vBl.x = smoothstep(-1.1, -0.1, position.y); vBl.z = step((aKol + 0.5) / 4.0 - 0.5, position.x); vKn = normalize(normalize(instanceMatrix[2].xyz) + normalize(instanceMatrix[1].xyz) * 0.7);
              transformed.y += ((kH(vec3(aKol * 5.3, kt.zx)) - 0.5) * 0.26 + (kH(position * 9.1 + kt) - 0.5) * 0.10 + (kH(vec3(kt.xy, 4.0)) - 0.5) * position.x * 0.22) * ust; transformed.z += ((kH(vec3(aKol * 8.9, kt.yz)) - 0.5) * 0.30 + (kH(position.zxy * 7.7 + kt) - 0.5) * 0.10) * ust;
            } else { transformed *= 0.66 + 0.62 * kH(position * 7.3 + kt); vKn = vec3(0.0, 1.0, 0.0); vBl.x = 0.5 + 0.5 * smoothstep(-0.45, 0.1, position.y); } // moloz: köşeli taş
            transformed = mix(aKol >= 0.0 ? vec3(position.x * 0.3, -0.9, -0.9) : vec3(0.0, -0.6, 0.0), transformed, 1.0 - smoothstep(0.8, 1.0, distance(yer, uKamera) / (aC.z * (aKol >= 0.0 ? uKes.x : uKes.y)))); // uzakta yamacın içine çekilir
            kDus = aC.x * (1.0 - smoothstep(22.0, 110.0, distance(yer, uOyuncu))); vKp = (instanceMatrix * vec4(transformed, 1.0)).xyz; kDun = vKp; vKp.xz -= uMer[kTur]; }` : `vKp = transformed;
            #ifdef USE_BATCHING
              kDun = (batchingMatrix * vec4(transformed, 1.0)).xyz;
            #else
              kDun = transformed;
            #endif
            vBl.y = smoothstep(22.0, 110.0, distance((modelMatrix * vec4(kDun, 1.0)).xyz, uOyuncu)); kDus = aC.x * (1.0 - vBl.y); transformed.y -= kDus; vKp = transformed;`}
          vE = vec3(aC.y, vKp.y + ${f1(Y0)}, float(kTur));`)
        .replace('#include <project_vertex>', () => `vec4 mvPosition = vec4(transformed, 1.0);
          #ifdef USE_BATCHING
            mvPosition = batchingMatrix * mvPosition;
          #endif
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition; mvPosition.y -= kDus;
          #endif
          mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;
          { float kU = max(-mvPosition.z, 1.0), kC = 0.0007 + ${mobil ? '0.011' : '0.005'} * max(0.0, kU - 300.0) / kU; vec4 kP = projectionMatrix * vec4(mvPosition.xyz * (1.0 - kC), 1.0); gl_Position.z = kP.z / kP.w * gl_Position.w; } // derinlikte kameraya çekilir: uzakta seyrekleşen arazi ağı örtüyü delmesin`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', () => `#include <common>
        varying vec4 vA, vB; varying vec3 vRk, vKp, vKn, vE; varying vec3 vBl; uniform float uHavaIslak, uHavaKar, uKarFotoVar; uniform highp sampler2DArray tIz; uniform sampler2D tKat, tKaya, tMoloz, tKayaN, tKarFoto; uniform vec2 uBoy[3], uMer[3]; uniform sampler2D tUydu, tSirt; uniform float uKat;${mevsimKarGLSL}
        ${KAR_RENK_GLSL}
        ${HASH}
        // değer gürültüsü (x) ve üç eksende türevi (yzw): kabartma eğimi ekran türeviyle hesaplanmaz
        vec4 kD(vec3 p) { vec3 i = floor(p), w = p - i, u = w * w * (3.0 - 2.0 * w), t = 6.0 * w * (1.0 - w); float a = kH(i), b = kH(i + vec3(1,0,0)), c = kH(i + vec3(0,1,0)), d = kH(i + vec3(1,1,0)), e = kH(i + vec3(0,0,1)), f = kH(i + vec3(1,0,1)), g = kH(i + vec3(0,1,1)), h = kH(i + vec3(1,1,1));
          float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
          return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, t * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }
        // kırık kaya: uzay hücreleri. Döner: x aydınlık çarpanı (parça tonu, çatlak ve saçak gölgesi, dudak ışığı); egim: parçanın yüzü. pc: hücre biriminde piksel, pt: çatlağı pürüzlendiren pay
        vec3 kH3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
        vec2 kKirik(vec3 p, float pc, float pt, out vec3 egim) {
          vec3 i = floor(p - 0.5), f = p - i, a = vec3(0.5), b = a, ra = vec3(0.0), rb = ra; float d1 = 9.0, d2 = 9.0;
          for (int n = 0; n < 8; n++) { vec3 g = vec3(float(n & 1), float((n >> 1) & 1), float((n >> 2) & 1)), h = kH3(i + g), r = g + 0.5 + (h - 0.5) * 0.9 - f; float d = dot(r, r); if (d < d1) { d2 = d1; b = a; rb = ra; d1 = d; a = h; ra = r; } else if (d < d2) { d2 = d; b = h; rb = r; } }
          float ke = sqrt(d2) - sqrt(d1) + pt, ust = smoothstep(0.25, 0.75, normalize(rb - ra + 1e-4).y), h = fract(dot(a + b, vec3(5.31, 3.17, 7.77))), cik = smoothstep(0.0, 0.25, b.z - a.z) * ust, guc = max(cik, 0.75 * smoothstep(0.62, 0.86, h) * (1.0 - ust)), en = 0.04 + 0.20 * cik; // üstteki parça öne çıkıksa altına gölge düşer
          float cz = (1.0 - smoothstep(en * 0.15, en + pc * 0.8, ke)) * guc * min(1.0, (en * 1.6 + 0.05) / (pc + 0.05)), dudak = (1.0 - smoothstep(0.03, 0.12 + pc, ke)) * smoothstep(0.0, 0.25, a.z - b.z) * ust * min(1.0, 0.2 / (pc + 0.05));
          egim = a.zxy - 0.5; return vec2((0.85 + 0.30 * a.x) * (1.0 - 0.66 * cz) * (1.0 + 0.20 * dudak), cz); }
        const vec3 LU = vec3(0.3, 0.59, 0.11); float kAO = 1.0, kKar = 0.0, kIsl = 0.0, kTaze = 0.0; vec3 kN0 = vec3(0.0, 1.0, 0.0), kEg = vec3(0.0);`)
        .replace('#include <color_fragment>', () => `#include <color_fragment>
        vec3 kp = vKp; float yd = vE.y; int tur = int(vE.z + 0.5); vec2 boy = uBoy[tur]; ${ornek ? 'kN0 = normalize(cross(dFdx(kp), dFdy(kp))); // düz kırık yüz' : 'kN0 = normalize(vKn); if (vBl.y < 0.99) kN0 = normalize(mix(normalize(cross(dFdx(kp), dFdy(kp))), kN0, vBl.y)); // kabarma sönen yerde düz yüzeyin normali'}
        float px = length(fwidth(kp)), yakin = 1.0 - smoothstep(0.05, 0.40, px), o1 = 1.0 - smoothstep(5.0, 20.0, px), o2 = 1.0 - smoothstep(2.0, 9.0, px), o3 = 1.0 - smoothstep(0.7, 3.2, px);
        vec4 g1 = kD(kp / vec3(63.0, 49.0, 63.0) + 60.0), g2 = kD(kp / 10.7 + 300.0); float n1 = g1.x - 0.5, n2 = (g2.x - 0.5) * o2;
        // eğim boyunca akan döküntü çizgileri ve geniş oluklar
        vec3 iu = vec3(kp.xz / boy + 0.5, float(tur)); vec2 iz = texture(tIz, iu).rg, em = boy / ${f1(M)}; float akis = iz.g, akisI = iz.r;
        vec2 gO = vec2(texture(tIz, iu + vec3(${f1(1 / M)}, 0.0, 0.0)).g - texture(tIz, iu - vec3(${f1(1 / M)}, 0.0, 0.0)).g, texture(tIz, iu + vec3(0.0, ${f1(1 / M)}, 0.0)).g - texture(tIz, iu - vec3(0.0, ${f1(1 / M)}, 0.0)).g) / (2.0 * em);
        float sk = yd + vE.x + n1 * 9.0; vec4 s1 = kD(vec3(kp.x / 118.0, sk / 12.5, kp.z / 118.0) + 90.0), s2 = kD(vec3(kp.x / 36.0, sk / 3.3, kp.z / 36.0) + 20.0); float inceG = n2 * 0.55 + (s2.x - 0.5) * 0.6 * o3; // ince gürültü: kar ve buz kıyısı
        float ara = vA.x + (n1 * 0.9 + n2 * 0.35 + (akis - 0.5) * 0.6) * 4.0 * vA.x * (1.0 - vA.x); ${ornek ? 'float kaya = 1.0;' : `{ float kn = smoothstep(0.06, 0.30, vA.w), en = mix(0.22, 0.02, kn); diffuseColor.a = smoothstep(0.40 - en, 0.40 + en, ara + inceG * 1.1 * kn); } if (diffuseColor.a < 0.02) discard;
        float kaya = smoothstep(0.40, 0.58, vA.y + n1 * 0.42 + n2 * 0.34 - (akis - 0.5) * 0.9 * (1.0 - vA.y)) * mix(1.0, smoothstep(0.84, 0.68, kN0.y + n2 * 0.22), 0.8);
        { float yer = 1.0 - smoothstep(0.03, 0.55, vBl.y + n2 * 0.12); diffuseColor.a *= 1.0 - yer * (1.0 - smoothstep(0.35, 0.75, kaya)); if (diffuseColor.a < 0.02) discard; } // oyuncunun yakınında (~65 m) döküntü zemini arazinin kendi taşlı yüzeyine bırakılır; kaya duvar kalır`}
        // lav katmanları: kot dışa eğimli (vE.x); kalın katman tKat'tan, ince bantlar gürültüden
        vec4 kat = texture2D(tKat, vec2((sk - ${f1(S0)}) / ${f1(S_BOY)}, 0.5)); if (tur > 0) kat = vec4(0.45, 0.0, 0.0, 0.0);
        float dikK = smoothstep(0.86, 0.66, kN0.y), ton = clamp(0.5 + (kat.r - 0.5) * 0.75 + (s1.x - 0.5) * 1.0 * o1 + (s2.x - 0.5) * 0.6 * o3, 0.0, 1.0);
        float yarik = (smoothstep(0.30, 0.44, s1.x) * (1.0 - smoothstep(0.44, 0.49, s1.x)) * o1 * 0.8 + smoothstep(0.28, 0.40, s2.x) * (1.0 - smoothstep(0.40, 0.46, s2.x)) * 0.5 * o3) * dikK; // katman arası saçak gölgesi
        vec4 cq = kD(vec3(kp.x / 2.7, kp.y / 31.0, kp.z / 2.7) + 40.0); float oC = 1.0 - smoothstep(0.15, 1.1, px), catlak = smoothstep(0.60, 0.85, cq.x) * oC * dikK; // dikine kırık ve sızıntı lekesi
        // fotoğraflar yalnız aydınlık ayrıntısı (ortalamasına bölünmüş)
        vec3 kw = abs(vec3(kN0.x, kN0.y * mix(1.0, 0.4, kaya), kN0.z)); kw *= kw; kw *= kw; kw /= kw.x + kw.y + kw.z; vec2 ux = vec2(kp.z, kp.y) / 7.3, uy = kp.xz / 7.3, uz = kp.xy / 7.3; const vec3 KO = vec3(0.0423, 0.0343, 0.0252);
        float kL = dot((texture2D(tKaya, ux).rgb * kw.x + texture2D(tKaya, uy).rgb * kw.y + texture2D(tKaya, uz).rgb * kw.z) / KO, LU); ${mobil ? '' : 'kL *= mix(1.0, dot((texture2D(tKaya, ux * 0.17 + 0.3).rgb * kw.x + texture2D(tKaya, uy * 0.17 + 0.3).rgb * kw.y + texture2D(tKaya, uz * 0.17 + 0.3).rgb * kw.z) / KO, LU), mix(0.35, 0.80, smoothstep(0.03, 0.25, px))) * mix(1.0, dot((texture2D(tKaya, ux * 0.029 + 0.6).rgb * kw.x + texture2D(tKaya, uy * 0.029 + 0.6).rgb * kw.y + texture2D(tKaya, uz * 0.029 + 0.6).rgb * kw.z) / KO, LU), 0.66 * smoothstep(0.15, 0.9, px));'}
        float iy = 1.0 - smoothstep(0.012, 0.07, px); kL *= mix(1.0, dot((texture2D(tKaya, ux * 4.3 + 0.1).rgb * kw.x + texture2D(tKaya, uy * 4.3 + 0.1).rgb * kw.y + texture2D(tKaya, uz * 4.3 + 0.1).rgb * kw.z) / KO, LU), 0.75 * iy); // dibinde taşın kendi dokusu
        kL = clamp(kL, 0.32, 2.4);
        // ikinci ölçek: kırık kaya (4–15 m; sütunlu katmanda düşey, ötekinde yassı), yakında 1–3 m'lik parçalar. Her parçanın yüzü az başka yöne bakar; çatlak her kenarda değil, öne çıkan parçanın altında ve bazı düşey kırıklarda
        float bT = 1.0; vec3 bN = vec3(0.0), bE; float mB = kaya * mix(0.25, 1.0, dikK);
        if (mB > 0.02 && px < 5.0) { vec3 bp = vec3(kp.x, sk, kp.z) + (g2.yzw * vec3(0.45, 0.0, 0.45) + (g2.x - 0.5) * vec3(7.0, 2.4, 7.0)) + (s2.x - 0.5) * vec3(3.4, 0.7, 3.4) + (cq.x - 0.5) * vec3(0.9, 0.9, 0.9) * oC; float pt = (kL - 1.0) * 0.09 * (1.0 - smoothstep(0.1, 1.0, px));
          ${ornek ? '' : `{ float kol = step(0.5, kat.a); vec2 q = kKirik(bp / mix(vec3(13.0, 3.8, 11.0), vec3(4.4, 17.0, 5.6), kol) + 70.0, px / mix(5.6, 5.0, kol), pt, bE); float g = mB * (1.0 - smoothstep(1.4, 5.0, px)) * mix(0.30, 1.0, smoothstep(0.38, 0.60, g1.x * 0.45 + s1.x * 0.55)); bT *= mix(1.0, q.x, g); bN += bE * vec3(0.72, 0.5, 0.72) * g; }`}
          ${mobil ? '' : `if (px < 0.9) { vec2 q = kKirik(bp.zyx / vec3(3.4, 1.3, 2.6) + 30.0, px / 1.9, pt, bE); float g = mB * (1.0 - smoothstep(0.28, 0.9, px)) * 0.85; bT *= mix(1.0, q.x, g); bN += bE * vec3(0.75, 0.5, 0.75) * g; }`} }
        vec2 mu = kp.xz / 5.3; float mL = dot(texture2D(tMoloz, mu).rgb, LU) / 0.247; ${mobil ? 'mL *= mix(1.0, dot(texture2D(tMoloz, mat2(0.8, 0.6, -0.6, 0.8) * mu * 0.13).rgb, LU) / 0.247, 0.9);' : 'mL *= mix(1.0, dot(texture2D(tMoloz, mat2(0.8, 0.6, -0.6, 0.8) * mu * 0.19).rgb, LU) / 0.247, mix(0.30, 0.65, smoothstep(0.03, 0.25, px))) * mix(1.0, dot(texture2D(tMoloz, mat2(0.5, 0.866, -0.866, 0.5) * mu * 0.037).rgb, LU) / 0.247, 0.58 * smoothstep(0.12, 0.8, px));'} mL = clamp(mL, 0.35, 1.9);
        // kaya: koyu lav – açık andezit; kükürtlü sarı-kahve ve kızıl bozulma
        vec3 rk = vRk; ${uydu ? `{ vec3 q = texture2D(tUydu, (kp.xz + uMer[tur] + vec2(n2, n1) * 14.0 + vec2(${f1(O.x - B.x0)}, ${f1(O.z - B.z0)})) / vec2(${f1((N - 1) * D)}, ${f1((NZ - 1) * DZ)})).rgb; rk = mix(q, rk, smoothstep(0.26, 0.40, dot(q, LU))); }` : ''} rk *= uKat; // karlı piksel kayanın rengi değildir
        vec3 kayaR = mix(${v3('#453f3b')}, ${v3('#8d8377')}, ton); kayaR = mix(kayaR, rk * (0.45 + 0.85 * ton), 0.55);
        float kizil = smoothstep(0.30, 0.72, vA.z + kat.g * 0.45 * vA.y + (s1.x - 0.5) * 0.5 * o1 + n1 * 0.5); kayaR = mix(kayaR, (tur == 0 ? mix(${v3('#64493e')}, ${v3('#937a5e')}, smoothstep(0.30, 0.70, g1.x + (s1.x - 0.5) * 0.4)) : mix(${v3('#5a3b32')}, ${v3('#8c6654')}, smoothstep(0.25, 0.75, g1.x * 0.5 + g2.x * 0.5))) * (0.72 + 0.5 * ton), kizil * (tur == 0 ? 0.30 : 0.72));
        kayaR *= (1.0 - 0.62 * yarik) * (1.0 - 0.42 * kat.b * dikK) * mix(1.0, kL, 0.84) * (0.80 + 0.40 * akisI) * (1.0 - 0.45 * catlak) * bT;
        // döküntü: uydu rengi; oluk çizgileri açık (taze, ince) ve koyu (iri, yıkanmış)
        float cz = (akis - 0.5) * 1.25 + (akisI - 0.5) * 0.9 + n2 * 0.25, kon = tur == 0 ? 0.85 : tur == 1 ? 1.30 : 0.7; vec3 dokR = rk * exp(cz * kon) * mix(vec3(1.04, 0.99, 0.93), vec3(0.97, 1.0, 1.04), smoothstep(-0.25, 0.25, cz));
        float cur = smoothstep(0.22, 0.70, vA.z + n1 * 0.45 + n2 * 0.25 + (akis - 0.5) * 0.7) * (tur == 0 ? 0.18 : tur == 1 ? 0.72 : 0.74); dokR = mix(dokR, (tur == 2 ? mix(${v3('#432d27')}, ${v3('#7e5343')}, clamp(0.45 + cz * 0.7 + n1 * 0.5 + n2 * 0.5, 0.0, 1.0)) : mix(${v3('#4a3b33')}, ${v3('#836754')}, clamp(0.5 + cz * 0.8 + n1 * 0.4 + n2 * 0.5, 0.0, 1.0))) * mix(1.0, dot(rk, LU) / 0.20, 0.35), cur); // cüruf kızılı
        dokR *= mix(1.0, kL, 0.32 * smoothstep(0.25, 1.2, px)) * mix(1.0, mL, mix(0.72, 0.9, yakin)) * (tur == 0 ? 1.0 - 0.25 * kaya : 1.0);
        // buzulun altından çıkan taş örtülü kirli buz: gri buz lekeleri, akışa dik çatlaklar
        float kb = smoothstep(0.42, 0.68, vB.y + n1 * 0.7 + (akis - 0.5) * 0.7) * (1.0 - kaya), kir = smoothstep(0.30, 0.62, akisI * 0.55 + g2.x * 0.45), kc = abs(fract(yd / 6.1 + n1 * 2.6) - 0.5) * 2.0, kcat = (1.0 - smoothstep(0.05, 0.20, kc)) * smoothstep(0.42, 0.62, g2.x * 0.5 + akis * 0.5) * o3;
        vec3 buzR = mix(${v3('#a5afb3')}, ${v3('#6b635a')}, kir * 0.85) * mix(1.0, mL, 0.45) * (1.0 - 0.6 * kcat); dokR = mix(dokR, buzR, kb * 0.72); ${ornek ? 'kayaR = mix(kayaR, mix(vec3(0.44, 0.50, 0.53), vec3(0.20, 0.185, 0.165), smoothstep(0.35, 0.7, g2.x + (s2.x - 0.5) * 0.5)) * (0.75 + 0.25 * kL), step(0.5, vB.y)); if (tur == 2) kayaR *= 0.72;' : ''}
        diffuseColor.rgb = mix(dokR, kayaR, kaya)${ornek ? ' * mix(0.42, 1.0, vBl.x) * mix(0.55, 1.0, smoothstep(0.0, 0.085, min(vBl.z, 1.0 - vBl.z)))' : ''};
        // yazın da kalan kar: yalnız basamaklarda ve oluklarda (uydu)
        vec3 kNb = normalize(kN0 - bN * 0.35); float kW = 0.045 + 0.16 * smoothstep(1.5, 9.0, px), kG = inceG + clamp(kL - 1.0, -0.5, 0.5) * 0.22 * (1.0 - smoothstep(0.05, 0.6, px)); // kar eşiği: uzakta yumuşak, yakında net; parçanın yatık yüzü tutar
        float kTz = smoothstep(0.02, 0.5, uHavaKar); // taze kar (yağan ya da mevsim karı) ışır, eski kar arazinin karı gibi açık
        kKar = smoothstep(0.64 - kW, 0.64 + kW, vA.w + (kNb.y - 0.74) * 1.7 + n1 * 0.3 + (akis - 0.5) * 0.3 + kG * 0.7) * smoothstep(0.05, 0.3, vA.w) * smoothstep(0.60, 0.68, kNb.y);
        if (uHavaKar > 0.005) { float yuk = kNb.y + n1 * 0.12 + kG * 0.22 + kaya * (s1.x - 0.60) * 0.35 * o1 - (akis - 0.5) * 0.22; kKar = max(kKar, smoothstep(0.69 - kW, 0.69 + kW, yuk) * max(smoothstep(0.08, 0.88, uHavaKar + n2 * 0.32), smoothstep(0.40, 0.74, uHavaKar)) * 0.97); }
        if (mkVar(yd)) { vec2 kd = kp.xz + uMer[tur] + vec2(${f1(O.x)}, ${f1(O.z)}); float sirt = ${uydu ? `texture2D(tSirt, ((kd - vec2(${f1(B.x0)}, ${f1(B.z0)})) / vec2(${f1(D)}, ${f1(DZ)}) + 0.5) / vec2(${f1(N)}, ${f1(NZ)})).a` : '0.5'}; // mevsim karı: araziyle aynı sınır; oluklar daha karlı, dik duvar koyu
          float mk = mevsimKar(vec3(kd.x, yd, kd.y), kNb, sirt + (0.5 - akis) * 0.16); kTz = max(kTz, smoothstep(0.02, 0.4, mk)); kKar = max(kKar, 0.97 * smoothstep(0.42 - kW, 0.42 + kW, mk + kG * 0.55 * smoothstep(0.0, 0.12, mk))); }
        kAO = mix(vB.x, 1.0, 0.15); diffuseColor.rgb = mix(diffuseColor.rgb * mix(0.72, 1.0, kAO), kisKarRengi(kp.xz) * mix(vec3(1.36, 1.40, 1.45), vec3(1.0), kTz), kKar); kTaze = kTz; kIsl = uHavaIslak * (1.0 - kKar); diffuseColor.rgb *= mix(1.0, 0.70, kIsl);
        // kabartma eğimi (m/m), dünya ekseninde: katman saçakları, kırıklar, oluklar. Piksele sığmayan söner
        { float k = kaya * (1.0 - 0.7 * kKar), d = (1.0 - kaya) * (1.0 - 0.5 * kKar); vec3 a = s1.yzw / vec3(118.0, 12.5, 118.0) * 5.6 * o1 + s2.yzw / vec3(36.0, 3.3, 36.0) * 1.4 * o3 + cq.yzw / vec3(2.7, 31.0, 2.7) * 0.55 * oC;
          kEg = a * k * ${ornek ? '0.45' : '1.0'} + g2.yzw / 10.7 * o2 * (k * 1.5 + d * 0.9) + bN * (1.0 - 0.7 * kKar) + g1.yzw / 55.0 * (k * 9.0 + d * 2.5) + vec3(gO.x, 0.0, gO.y) * (tur == 0 ? 7.0 : tur == 1 ? 15.0 : 5.0) * (0.35 * k + d) * ${ornek ? '0.0' : '1.0'}; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.70, kIsl), 0.9, kKar);')
        .replace('#include <normal_fragment_maps>', () => `#include <normal_fragment_maps>
        { vec3 e = kEg - dot(kEg, kN0) * kN0; e *= 0.95 / sqrt(1.0 + dot(e, e) * 1.6); vec3 dn = vec3(0.0);
          ${mobil ? '' : `float yk = 1.0 - smoothstep(0.02, 0.6, px); if (yk > 0.01) { vec3 a = texture2D(tKayaN, ux).xyz * 2.0 - 1.0, b = texture2D(tKayaN, uy).xyz * 2.0 - 1.0, c = texture2D(tKayaN, uz).xyz * 2.0 - 1.0; dn = (vec3(0.0, a.y, a.x) * kw.x + vec3(b.x, 0.0, b.y) * kw.y + vec3(c.x, c.y, 0.0) * kw.z) * yk * mix(0.5, 0.85, kaya) * (1.0 - 0.8 * kKar); }`}
          normal = normalize((viewMatrix * vec4(normalize(kN0 - e + dn${ornek ? ' + normalize(vKn) * 0.5' : ''}), 0.0)).xyz); } // blok, arkasındaki duvarın ışığına yaklaşır: gölgedeki duvarda diş gibi parlamaz`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float kP = 1.0 - 0.72 * (1.0 - 0.35 * uHavaIslak) * (1.0 - kKar); material.specularColor *= kP; material.specularColorBlended *= kP; } // pürüzlü kaya: çukurlar mavi gök yansıtmasın')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(0.45, 1.0, kAO) * (1.0 + 0.6 * (1.0 - kAO)) * mix(vec3(1.62, 1.50, 1.36), vec3(1.0), kKar); reflectedLight.directDiffuse *= mix(0.80, 1.0, kAO); // gölgedeki duvarı karşı yamaç da aydınlatır')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * kKar * kTaze * (uKarFotoVar > 0.5 ? 0.3 : 1.0);')
        // arazinin yükseklik sisiyle aynı (stiller/ortak.js)
        .replace('#include <fog_fragment>', () => `#ifdef USE_FOG
          { ${pusGLSL('vE.y')}
            float dkSisK = mix(1.0, 0.08, smoothstep(cameraPosition.y + 200.0, cameraPosition.y + 2200.0, vE.y));
            #ifdef FOG_EXP2
              float fogFactor = 1.0 - exp(-fogDensity * fogDensity * dkSisK * dkSisK * vFogDepth * vFogDepth);
            #else
              float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
            #endif
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor); }
        #endif`);
    };
    m.customProgramCacheKey = () => 'agridagi-ucurum-14' + (mobil ? 'm' : '') + (ornek ? 'i' : '') + (uydu ? 'u' : ''); return m;
  };
  const ortu = yap(false), kaya = yap(true);
  return { ortu, kaya, U, hazir, birak() { ortu.dispose(); kaya.dispose(); tIz.dispose(); for (const t of Object.values(yedek)) t.dispose(); } }; // fotoğraflar varlik.js'in ortak önbelleğinde: bırakılmaz
}

// ---------- örtü karosu ----------
const bayt = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
// q > 0: hücre başına q×q (4 yakın, 2 orta, 1 arazinin üçgenleri) · q < 0: −q hücrede bir (uzak). etek: komşu karo başka sıklıktaysa aradaki açıklığı kapatır
function karoGeo(h, R, no, ci, cj, q, etek) {
  const s = q > 0 ? 1 / q : -q, e = (a0, son) => { const L = []; for (let k = 0; ; k++) { const p = a0 + k * s; if (p >= son - 1e-6) { L.push(son); break; } L.push(p); } return L; }, I = e(ci, Math.min(R.nx - 1, ci + KARO)), J = e(cj, Math.min(R.nz - 1, cj + KARO)), nx = I.length, nz = J.length, o = yeniO(), W = nx + 4, G = new Float32Array(W * (nz + 4)), Q = new Float32Array(W * (nz + 4)), F = new Float32Array(nx * nz), H = new Float32Array(nx * nz * 14), no_ = new Int32Array(nx * nz).fill(-1), L = [], X = [];
  const U = (a) => (a < 0 ? I[0] + a * s : a >= nx ? I[nx - 1] + (a - nx + 1) * s : I[a]), V = (b) => (b < 0 ? J[0] + b * s : b >= nz ? J[nz - 1] + (b - nz + 1) * s : J[b]), suz = q === 2;
  for (let b = -2; b < nz + 2; b++) for (let a = -2; a < nx + 2; a++) { if (!suz && (a < -1 || b < -1 || a > nx || b > nz)) continue; const m = (b + 2) * W + a + 2; deger(h, R, no, U(a), V(b), o); G[m] = o.y; Q[m] = o.off; if (a >= 0 && b >= 0 && a < nx && b < nz) { const k = (b * nx + a) * 14; H.set(o.v, k); H[k + 10] = o.x; H[k + 11] = o.y; H[k + 12] = o.z; H[k + 13] = o.S - o.y; } }
  for (let b = -1; b <= nz; b++) for (let a = -1; a <= nx; a++) { const m = (b + 2) * W + a + 2, f = suz ? Q[m] * 0.56 + (Q[m - 1] + Q[m + 1] + Q[m - W] + Q[m + W]) * 0.11 : Q[m]; G[m] += f; if (a >= 0 && b >= 0 && a < nx && b < nz) F[b * nx + a] = f; } // orta sıklıkta kabarma çevresiyle ortalanır (seyrek örnek diş diş durmasın)
  const var_ = (u0, v0, u1, v1) => { for (let v = Math.floor(v0 + 1e-6); v <= Math.ceil(v1 - 1e-6); v++) for (let u = Math.floor(u0 + 1e-6); u <= Math.ceil(u1 - 1e-6); u++) if (R.a[Math.min(R.nz - 1, v) * R.nx + Math.min(R.nx - 1, u)] > 0.02) return true; return false; };
  const kose = (a, b) => { const k = b * nx + a; if (no_[k] < 0) { no_[k] = L.length; L.push([a, b, 0]); } return no_[k]; };
  for (let b = 0; b + 1 < nz; b++) for (let a = 0; a + 1 < nx; a++) if (var_(I[a], J[b], I[a + 1], J[b + 1])) { const p = kose(a, b), c = kose(a, b + 1), d = kose(a + 1, b), g = kose(a + 1, b + 1); X.push(p, c, d, d, c, g); } // Izgara.yukseklik ile aynı köşegen
  if (!X.length) return null;
  if (etek) for (let yan = 0; yan < 4; yan++) { const m = yan < 2 ? nx : nz, ust = (t) => (yan === 0 ? [t, 0] : yan === 1 ? [t, nz - 1] : yan === 2 ? [0, t] : [nx - 1, t]); for (let t = 0; t + 1 < m; t++) { const [a0, b0] = ust(t), [a1, b1] = ust(t + 1), k0 = no_[b0 * nx + a0], k1 = no_[b1 * nx + a1]; if (k0 < 0 || k1 < 0 || Math.max(F[b0 * nx + a0], F[b1 * nx + a1]) < 0.6) continue; const c0 = L.push([a0, b0, 1]) - 1, c1 = L.push([a1, b1, 1]) - 1; if (yan === 0 || yan === 3) X.push(k0, k1, c0, k1, c1, c0); else X.push(k0, c0, k1, k1, c0, c1); } }
  const n = L.length, P = new Float32Array(n * 3), Nr = new Int8Array(n * 4), A4 = new Uint8Array(n * 4), B4 = new Uint8Array(n * 4), C4 = new Uint8Array(n * 4), E = new Float32Array(n * 2); let y0 = 1e9, y1 = -1e9;
  L.forEach(([a, b, alt], k) => {
    const i = b * nx + a, j = i * 14, m = (b + 2) * W + a + 2, dx = (U(a + 1) - U(a - 1)) * D, dz = (V(b + 1) - V(b - 1)) * DZ, gx = (G[m + 1] - G[m - 1]) / dx, gz = (G[m + W] - G[m - W]) / dz, t = 127 / Math.hypot(gx, 1, gz); let f = F[i], x = H[j + 10], y = H[j + 11], z = H[j + 12], S = H[j + 13], v_ = H, c = j;
    if (q === 4 && f > 2.5 && !alt && a && b && a < nx - 1 && b < nz - 1) { const g = Math.min(1, (f - 2.5) / 5) * 0.34 * s, u = I[a], v = J[b], ka = a & 3, kb = b & 3; let du = ka ? gurultu(u * 71.3, v * 57.7) * g : 0, dv = kb ? gurultu(u * 43.1 + 9, v * 77.9) * g : 0; if (ka && kb && ka + kb === 4) { du = (du - dv) / 2; dv = -du; } deger(h, R, no, u + du, v + dv, o); f = o.off; x = o.x; y = o.y; z = o.z; S = o.S - o.y; v_ = o.v; c = 0; } // kabaran duvarda köşeler dağınık: ızgara izi kalmasın. Arazi üçgeninin kenarındaki köşe yalnız kenar boyunca kayar: kabarma sönünce yüzey zemin.y'nin altına inmesin
    y += alt ? -1 : f; P[k * 3] = x - R.mx; P[k * 3 + 1] = y - Y0; P[k * 3 + 2] = z - R.mz; if (y < y0) y0 = y; if (y > y1) y1 = y; Nr[k * 4] = Math.round(-gx * t); Nr[k * 4 + 1] = Math.round(t); Nr[k * 4 + 2] = Math.round(-gz * t); yaz(A4, B4, C4, k, v_, c, no); E[k * 2] = alt ? 0 : f; E[k * 2 + 1] = S;
  });
  const g = new THREE.BufferGeometry(), at = (ad, d, b, nr) => g.setAttribute(ad, new THREE.BufferAttribute(d, b, nr)); at('position', P, 3); at('normal', Nr, 4, true); at('aA', A4, 4, true); at('aB', B4, 4, true); at('aRk', C4, 4, true); at('aC', E, 2); g.setIndex(X);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(R.x0 + I[0] * D - R.mx, y0 - Y0, R.z0 + J[0] * DZ - R.mz), new THREE.Vector3(R.x0 + I[nx - 1] * D - R.mx, y1 - Y0, R.z0 + J[nz - 1] * DZ - R.mz)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return g;
}
function yaz(A4, B4, C4, k, v, c, no) { // köşe ve örnek nitelikleri: a örtü payı, kaya, kızıl, kalıcı kar · ortam, kirli buz, eğim, bölge · uydu rengi (karekökü)
  k *= 4; A4[k] = bayt(v[c]); A4[k + 1] = bayt(v[c + 1]); A4[k + 2] = bayt(v[c + 2]); A4[k + 3] = bayt(v[c + 3]); B4[k] = bayt(v[c + 4]); B4[k + 1] = bayt(v[c + 5]); B4[k + 2] = bayt(v[c + 9] / 2); B4[k + 3] = no; C4[k] = bayt(Math.sqrt(v[c + 6])); C4[k + 1] = bayt(Math.sqrt(v[c + 7])); C4[k + 2] = bayt(Math.sqrt(v[c + 8])); C4[k + 3] = 255;
}

// ---------- örneklenen kayalar ----------
// Kaya basamağı: x eni −0,5…0,5 (dört blok), +z yamaçtan dışarı; yamaç y = −z doğrusu. Blokların boyunu ve çıkıntısını köşe gölgelendiricisi her örnekte değiştirir
function basamakGeo(mobil) {
  const K = mobil ? [[0.44, -1.0], [0.30, 0.36], [-0.35, 0.55], [-1.5, 0.5]] : [[0.46, -1.0], [0.34, 0.24], [0.16, 0.44], [-0.35, 0.56], [-1.5, 0.5]], P = [], S = [], n = 4;
  const uc = (a, b, c, k) => { P.push(...a, ...b, ...c); S.push(k, k, k); }; for (let k = 0; k < n; k++) { const x0 = k / n - 0.5, x1 = (k + 1) / n - 0.5, e = k === 0 || k === n - 1 ? 0.09 : 0, p = (x, i) => [x, K[i][0] - e, K[i][1] - (i ? e * 1.3 : 0)]; for (let i = 0; i + 1 < K.length; i++) { uc(p(x0, i), p(x0, i + 1), p(x1, i + 1), k); uc(p(x0, i), p(x1, i + 1), p(x1, i), k); } const son = K.length - 1; for (let i = 1; i < son; i++) { uc(p(x0, 0), p(x0, i + 1), p(x0, i), k); uc(p(x1, 0), p(x1, i), p(x1, i + 1), k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aKol', new THREE.Float32BufferAttribute(S, 1)); g.computeVertexNormals(); return g;
}
function molozGeo(mobil) { const g = new THREE.IcosahedronGeometry(0.62, mobil ? 0 : 1), p = g.attributes.position; g.deleteAttribute('uv'); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.8); g.setAttribute('aKol', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(-1), 1)); return g; }
// Çarpma kalıbı (yandan bakınca değil, üstten): taş daire [x, z, r]; basamak yamaca oturan dikdörtgen [x, z, r, ux, uz, yarı en, arka, ön] (u: basamağın boyu; arka/ön: yamaç yukarı eksi, aşağı artı). Küçük taş null
const KATI = 0.65; // bu yarıçaptan (m) küçük taş kimseyi durdurmaz
const tasKalip = (x, z, boy) => { const r = 0.26 * (boy.x + boy.z); return r > KATI ? [x, z, r] : null; };
const basamakKalip = (x, z, X, Z, boy, g) => { const l = Math.hypot(X.x, X.z) || 1, b = boy.z * Math.hypot(Z.x, Z.z), en = boy.x * 0.48 * l, ux = X.x / l, uz = X.z / l, yon = Z.x * -uz + Z.z * ux < 0 ? -1 : 1, arka = -b * Math.min(1, 0.3 / Math.max(0.05, (g * b) / boy.y)), on = 0.5 * b; return [x, z, Math.hypot(en, Math.max(-arka, on)), ux * yon, uz * yon, en, arka, on]; }; // arka: üstünün yamaca kavuştuğu yer
// kayalar → carp(x, z, pay ≤ 1): en derin girilen kayadan çıkış [derinlik, x, z yönü] ya da null
export async function engelKur(L, dilim = () => null) {
  const A = 24, kova = new Map(), an = (i, j) => (i + 32768) * 65536 + j + 32768; let n = 0;
  for (const c of L.flat()) { if (!c.e) continue; const [x, z, r] = c.e, R = r + 1; for (let j = Math.floor((z - R) / A); j <= Math.floor((z + R) / A); j++) for (let i = Math.floor((x - R) / A); i <= Math.floor((x + R) / A); i++) { const k = an(i, j), q = kova.get(k); if (q) q.push(c.e); else kova.set(k, [c.e]); } if (!(++n % 400)) { const w = dilim(); if (w) await w; } }
  return { sayi: n, carp(x, z, pay = 0) {
    const q = kova.get(an(Math.floor(x / A), Math.floor(z / A))); if (!q) return null; let en = null;
    for (const e of q) { const dx = x - e[0], dz = z - e[1], d = Math.hypot(dx, dz), t = e[2] + pay - d; if (t <= 0) continue;
      if (e.length === 3) { if (!en || t > en[0]) en = d > 1e-3 ? [t, dx / d, dz / d] : [t, 1, 0]; continue; }
      const ux = e[3], uz = e[4], u = dx * ux + dz * uz, v = dz * ux - dx * uz, a = e[5] + pay - Math.abs(u), b = v - e[6] + pay, c = e[7] + pay - v, m = Math.min(a, b, c); if (m <= 0 || (en && m <= en[0])) continue; // en yakın kenardan çıkar
      const s = u < 0 ? -1 : 1; en = m === a ? [m, ux * s, uz * s] : m === b ? [m, uz, -ux] : [m, -uz, ux]; }
    return en; } };
}
export async function kayaYerleri(T, BL, mobil, dilim) {
  const r = rastgele(1840), h = T.h, L = [[], []], o = yeniO(), o2 = yeniO(), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), q = new THREE.Quaternion(), yer = new THREE.Vector3(), boy = new THREE.Vector3(), yol = T.yolUzak ?? (() => 60), buzlu = (x, z, m) => !!T.buz && [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => T.buz(x + a, z + b) > 0.4); // buzulda ve kıyısında kaya kurulmaz (seraklar orada)
  const yuk = (R, no, x, z) => { deger(h, R, no, (x - R.x0) / D, (z - R.z0) / DZ, o2); return o2.y + o2.off; };
  const ekle = (tur, R, no, x, z, H, en, buz = 0) => {
    if (korunan(x, z, 12 + H) || yol(x, z) < 1.5 + en * 0.6 || buzlu(x, z, en * 0.6 + 8)) return; const e = Math.max(5, H * 0.8), gx = (yuk(R, no, x + e, z) - yuk(R, no, x - e, z)) / (2 * e), gz = (yuk(R, no, x, z + e) - yuk(R, no, x, z - e)) / (2 * e), g = Math.hypot(gx, gz) || 0.01; deger(h, R, no, (x - R.x0) / D, (z - R.z0) / DZ, o);
    if (tur === 0) { if (g < (no ? 0.32 : 0.6)) return; Z.set(-gx / g + (r() - 0.5) * 0.7, 0, -gz / g + (r() - 0.5) * 0.7).normalize(); Y.set((r() - 0.5) * 0.24, 1, (r() - 0.5) * 0.24).addScaledVector(Z, -0.06).normalize(); X.crossVectors(Y, Z).normalize();
      const yo = yuk(R, no, x, z); let ya, yb; for (let t = 0; ; t++) { ya = yuk(R, no, x - X.x * en * 0.5, z - X.z * en * 0.5); yb = yuk(R, no, x + X.x * en * 0.5, z + X.z * en * 0.5); if (Math.max(yo - ya, yo - yb) < H * 0.45 && Math.abs(ya - yb) < en * 0.6) break; if (t || en < H * 1.2) return; en *= 0.6; } // iki ucu da yamaca oturmayan blok kısalır ya da kurulmaz
      X.set(X.x, (yb - ya) / en, X.z).normalize(); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); boy.set(en, H, Math.min(H * 1.3, H / g) * (0.8 + 0.4 * r()));
      const ar = 1.4 * boy.z; if (yuk(R, no, x - Z.x * ar, z - Z.z * ar) - yo < H * 0.5 || o2.y - o.y < H * 0.3) return; } // arkası yamaca gömülmeyen (sırtın üstündeki) blok kurulmaz
    else { q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.8, r() * 6.283, (r() - 0.5) * 0.8)); boy.set(en, H, en * (0.7 + 0.5 * r())); }
    yer.set(x - O.x, o.y + o.off - Y0 + (tur ? H * 0.12 : H * (r() * 0.2 - 0.12)), z - O.z); const A4 = new Uint8Array(4), B4 = new Uint8Array(4), C4 = new Uint8Array(4); o.v[0] = 1; o.v[1] = 1; o.v[5] = buz; yaz(A4, B4, C4, 0, o.v, 0, no); L[tur].push({ m: new Float32Array(new THREE.Matrix4().compose(yer, q, boy).elements), A4, B4, C4, c: [o.off, o.S - o.y, tur ? Math.max(H, en) : Math.sqrt(H * en), r() * 97], x, y: o.y + o.off, z, e: tur ? tasKalip(x, z, boy) : basamakKalip(x, z, X, Z, boy, g) });
  };
  const U = BL[0], dene = mobil ? 1 : 4;
  for (let v = 1; v < U.nz - 2; v++) {
    for (let u = 1; u < U.nx - 2; u++) {
      const k = v * U.nx + u; if (U.a[k] < 0.35) continue;
      if (U.k[k] > 0.5) for (let e = 0; e < dene; e++) { // katmanın dudağına taşı: basamak çizgisi boyunca dizilir, yer yer kesilir
        const a = u + r(), b = v + r(); deger(h, U, 0, a, b, o); if (o.amp < 0.16 || o.v[1] < 0.5 || r() < 0.12) continue; const gx = U.gx[k], gz = U.gz[k], g = Math.hypot(gx, gz), kay = Math.max(-45, Math.min(45, ((UC * (0.75 + 0.3 * r()) - o.t) * o.H) / g)), H = 3 + 7 * r() * r() + o.amp * 6; ekle(0, U, 0, o.x + (gx / g) * kay, o.z + (gz / g) * kay, H, H * (1.7 + 2.9 * r())); }
      const eg = U.eg[k]; if (eg < 0.78 && eg > 0.08) for (let e = 0; e < (mobil ? 1 : 2); e++) if (r() < 0.2 + 0.5 * smo(0.35, 0.6, eg) + 0.35 * U.kb[k]) { const H = 0.7 + 5.2 * Math.pow(r(), 4) + 1.2 * r(); ekle(1, U, 0, U.x0 + (u + r()) * D, U.z0 + (v + r()) * DZ, H, H * (1 + 0.6 * r())); } // buz bloğu yok: yakında zemin taşlı göründüğü için düz gri ve mavi duruyordu
    }
    const w = dilim(); if (w) await w;
  }
  for (let e = 0; e < (mobil ? 700 : 2400); e++) { const t = r() * (DERE.length - 1.001), i = Math.floor(t), s = t - i, [ax, az] = DERE[i], [bx, bz] = DERE[i + 1], a = r() * 6.283, m = 330 * Math.sqrt(-Math.log(1 - 0.95 * r())) * 0.6, x = ax + (bx - ax) * s + Math.cos(a) * m, z = az + (bz - az) * s + Math.sin(a) * m, H = 0.5 + 1.6 * r() * r() + (r() < 0.05 ? 3 + 5 * r() : 0); ekle(1, U, 0, x, z, H, H * (1 + 0.8 * r())); const w = e % 200 ? null : dilim(); if (w) await w; } // vadi dibinin molozu
  const Kc = BL[1]; for (let e = 0; e < (mobil ? 200 : 760); e++) { const a = r() * 6.283, d = 42 + 520 * r() * r(), x = KUCUK.x + Math.cos(a) * d, z = KUCUK.z + Math.sin(a) * d, H = 1.2 + 5.5 * r() * r(); ekle(r() < 0.6 ? 0 : 1, Kc, 1, x, z, H, H * (1.1 + 1.1 * r())); }
  for (let e = 0; e < (mobil ? 90 : 300); e++) { const a = r() * 6.283, d = 56 + 130 * r(), x = KUCUK.x + Math.cos(a) * d, z = KUCUK.z + Math.sin(a) * d; if (gurultu(Math.cos(a) * 2.6 + 3, Math.sin(a) * 2.6) < -0.12) continue; const H = 2.6 + 7 * r() * r(); ekle(r() < 0.75 ? 0 : 1, Kc, 1, x, z, H, H * (1.3 + 1.6 * r())); } // Küçük Ağrı'nın tepesindeki kızıl-kahve kaya çıkıntısı: kümeler, arada boşluk
  for (let e = 0; e < (mobil ? 250 : 900); e++) { const a = r() * 6.283, d = 420 + 1500 * r(), x = KUCUK.x + Math.cos(a) * d, z = KUCUK.z + Math.sin(a) * d, k = Math.round((z - Kc.z0) / DZ) * Kc.nx + Math.round((x - Kc.x0) / D), sirt = Kc.kab[k] > 3.5; if (sirt || r() < 0.35) { const H = 0.8 + 3.6 * Math.pow(r(), 3); ekle(sirt && r() < 0.45 ? 0 : 1, Kc, 1, x, z, H, H * (1 + r())); } }
  const Ko = BL[2]; for (const [cx, cz, kr, ag] of KONILER) { for (let e = 0; e < (mobil ? 18 : 60) * (ag ? 2 : 0.7); e++) { const a = r() * 6.283, d = ag ? ag * (1.02 + (r() + r() - 1) * 0.34) : kr * 0.5 * Math.sqrt(r()), H = 0.7 + 3.8 * Math.pow(r(), 3); ekle(1, Ko, 2, cx + Math.cos(a) * d, cz + Math.sin(a) * d, H, H * (1 + 0.7 * r())); } const w = dilim(); if (w) await w; } // koni ağzının taşları
  return L;
}

export async function kur(T) {
  const { h, mobil = false } = T; if (!h) throw new Error('dağ yükselti ızgarası yok');
  const dilim = dilimleyici(mobil ? 9 : 14), grup = new THREE.Group(), BL = BOLGELER.map((R) => ({ ...R })); grup.name = 'agridagi_ucurum'; grup.position.set(O.x, Y0, O.z);
  for (const [no, R] of BL.entries()) await dugumler(T, R, no, dilim);
  const tIz = await izDokusu(BL, mobil, dilim), malz = malzemeKur(mobil, tIz, BL, T.parca?.arazi ? AGRI_U.tAgR.value : null);
  // örtü karoları: sıklık listesi (yakından uzağa); dik duvarlı karo ince, geri kalanı arazinin üçgenleri
  const K = []; let nV = 0, nI = 0;
  for (const [no, R] of BL.entries()) for (let cj = 0; cj < R.nz - 1; cj += KARO) for (let ci = 0; ci < R.nx - 1; ci += KARO) {
    let en = 0, dik = 0; for (let v = cj; v <= Math.min(R.nz - 1, cj + KARO); v++) for (let u = ci; u <= Math.min(R.nx - 1, ci + KARO); u++) { const k = v * R.nx + u; en = Math.max(en, R.a[k]); if (R.a[k] > 0.05) dik = Math.max(dik, R.k[k]); } if (en <= 0.02) continue;
    const duvar = no === 0 && dik > 0.3, S = duvar ? (mobil ? [2, 1, -2] : [4, 2, 1]) : no === 0 ? [1, -2] : [1, -2, -4], G = S.map((q, i) => (duvar && !i ? null : karoGeo(h, R, no, ci, cj, q, duvar))); if (!G[S.length - 1]) continue; // duvarın en ince ağı kamera yaklaşınca kurulur (guncelle)
    for (const g of G) if (g) { nV += g.attributes.position.count; nI += g.index.count; } if (duvar) { const n = KARO * S[0]; nV += (n + 1) ** 2 + 8 * n; nI += (n * n + 4 * n) * 6; }
    K.push({ G, S, R, no, ci, cj, duvar, b: G[S.length - 1].boundingBox.clone().translate(new THREE.Vector3(R.mx - O.x, 0, R.mz - O.z)), id: [], lod: S.length - 1, ag: 0 }); const w = dilim(); if (w) await w;
  }
  const ag = new THREE.BatchedMesh(K.length, nV, nI, malz.ortu); Object.assign(ag, { name: 'agridagi_ucurum_ortu', receiveShadow: true, castShadow: false, frustumCulled: false, sortObjects: false, renderOrder: -20 }); const kok = BL.map((R) => new THREE.Matrix4().makeTranslation(R.mx - O.x, 0, R.mz - O.z)); // çizim sırası: bulutlardan, patikadan ve kar yüzeyinden önce
  for (const k of K) { k.id = k.G.map((g) => (g ? ag.addGeometry(g) : -1)); k.G = null; k.ag = ag.addInstance(k.id[k.lod]); ag.setMatrixAt(k.ag, kok[k.no]); const w = dilim(); if (w) await w; }
  // sıklık yakından uzağa S sırasıyla; sınırda gidip gelmesin diye geri dönüş payı
  const ESIK = mobil ? { duvar: [420, 4200], ova: [900, 4600], koni: [1500, 6000] } : { duvar: [900, 6500], ova: [2600, 8000], koni: [2600, 8000] }, sonK = new THREE.Vector3(1e9, 0, 0), kes = (b, x, y, z) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - z, 0, z - b.max.z));
  let bekleyen = [];
  const sec = (x, y, z) => { bekleyen = []; for (const k of K) { const E = k.duvar ? ESIK.duvar : k.no === 2 ? ESIK.koni : ESIK.ova, d = kes(k.b, x, y, z); let l = 0; while (l < k.id.length - 1 && l < E.length && d > E[l] * (k.lod > l ? 0.93 : 1.05)) l++; if (k.id[l] < 0) { bekleyen.push([d, k]); continue; } if (l !== k.lod) { k.lod = l; ag.setGeometryIdAt(k.ag, k.id[l]); } } bekleyen.sort((a, b) => b[0] - a[0]); };
  const inceKur = () => { const [, k] = bekleyen.pop(), g = karoGeo(h, k.R, k.no, k.ci, k.cj, k.S[0], true); k.id[0] = ag.addGeometry(g); k.lod = 0; ag.setGeometryIdAt(k.ag, k.id[0]); }; // karede bir karo (~2 ms)
  // örneklenen kayalar: kameraya göre görünmeye değer olanlar (uzaklık / boy) seçilir
  const L = await kayaYerleri(T, BL, mobil, dilim), engel = await engelKur(L, dilim), EN = mobil ? [70, 70] : [430, 270], KES = mobil ? [75, 70] : [170, 160], KA = [basamakGeo(mobil), molozGeo(mobil)].map((g, i) => {
    const C = EN[i], n = (b, F, nr) => { const a = new THREE.InstancedBufferAttribute(new F(C * b), b, nr); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('aA', n(4, Uint8Array, true)); g.setAttribute('aB', n(4, Uint8Array, true)); g.setAttribute('aRk', n(4, Uint8Array, true)); g.setAttribute('aC', n(4, Float32Array, false));
    const m = new THREE.InstancedMesh(g, malz.kaya, C); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); Object.assign(m, { name: i ? 'agridagi_ucurum_moloz' : 'agridagi_ucurum_basamak', frustumCulled: false, receiveShadow: true, castShadow: false, count: 0 }); return m;
  });
  const dol = (x, y, z) => KA.forEach((m, i) => {
    let S = []; for (const c of L[i]) { const d = Math.hypot(c.x - x, c.y - y, c.z - z) / c.c[2]; if (d < KES[i]) S.push([d, c]); } let k = KES[i]; if (S.length > EN[i]) { S.sort((a, b) => a[0] - b[0]); k = S[EN[i] - 1][0]; S = S.slice(0, EN[i]); } malz.U.uKes.value.setComponent(i, k);
    const g = m.geometry.attributes; S.forEach(([, c], n) => { m.instanceMatrix.array.set(c.m, n * 16); g.aA.array.set(c.A4, n * 4); g.aB.array.set(c.B4, n * 4); g.aRk.array.set(c.C4, n * 4); g.aC.array.set(c.c, n * 4); }); m.count = S.length; m.visible = S.length > 0; for (const a of [m.instanceMatrix, g.aA, g.aB, g.aRk, g.aC]) a.needsUpdate = true;
  });
  grup.add(ag, ...KA); await Promise.race([malz.hazir, new Promise((r) => setTimeout(r, 1500))]); let bitti = false;
  const git = (x, y, z) => { sonK.set(x, y, z); const a = x - O.x, b = y - Y0, c = z - O.z; sec(a, b, c); dol(x, y, z); };
  git(AGRIDAGI.x, 5000, -23000);
  return { grup, ag, kayalar: KA, carp: engel.carp, get bekleyen() { return bekleyen.length; }, KONILER, sayilar: { karo: K.length, kose: nV, basamak: L[0].length, moloz: L[1].length, kati: engel.sayi },
    guncelle(dt, d) { malz.U.uOyuncu.value.set(d.px, d.py, d.pz); malz.U.uKamera.value.set(d.kx, d.ky, d.kz); if (Math.abs(d.kx - sonK.x) + Math.abs(d.ky - sonK.y) + Math.abs(d.kz - sonK.z) > 24) git(d.kx, d.ky, d.kz); else if (bekleyen.length) inceKur(); },
    birak() { if (bitti) return; bitti = true; grup.removeFromParent(); ag.dispose(); for (const m of KA) { m.geometry.dispose(); m.dispose(); } malz.birak(); } };
}
