// Büyük Ağrı'nın kalıcı buz örtüsü: üç boyutlu buzlar ve oyuncunun çevresindeki kar yüzeyi. Karın ve buzun yer rengini arazi çizer (agridagi-arazi.js); burası onun ÜSTÜNE eklenir.
//   yarık  : zemine yatan ince yama; derinliği gölgelendirici ışın yürüterek hesaplar (zemin delinmez, düşme ve çarpışma yok). Biçim tYar dokusunda: satır = yarık, sütun = boyunca
//   buz    : buz kuleleri (serak), kar saçağı, buz dilinin kirli ucu, moren taşı; hepsi tek ağ, tek malzeme
//   yüzey  : rüzgârın yonttuğu kar sırtları (sastrugi) ve parıltı; alttaki rengi ÇARPAR (kendi rengi yok), bu yüzden arazinin karıyla arasında ek yeri olmaz
// Yerler veriden: T.buz (yaz sonunda kalan buz), yükselti ve eğim. Yarık, akış boyunca dikleşen (gerilen) 15–37° yamaçta, akışa dik; serak buzun uçuruma döküldüğü kuzeydoğu kenarında;
// saçak rüzgâraltı (doğu) kenarlarda; buz dili ucu buzun bittiği yatık yerde. Tek tek yarık ve kulelerin yeri ölçülmüş değildir, temsilîdir.
import * as THREE from './lib/three.module.js';
import { AGRIDAGI, AGRIDAGI_KUTU as K, KORU, MEVSIM_KAR, gurultu, korunan, rastgele, smo } from './agridagi-yer.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { mevsimKarGLSL } from './agridagi-uzak.js';
import { doku } from './varlik.js';
import { pusGLSL, pusKalan } from './pus.js';

export const MER = { x: 14600, y: 4500, z: -20900 }; // köşeler buna göre: dünya kökünden 25 km uzakta titremesin
// Buzun uçuruma döküldüğü kenarlar (yükselti verisinde eğimin birden arttığı çizgi). t: kenardan aşağı metre aralığı, dolu: blok sıklığı
export const KENAR = [
  { n: [[14190, -22420], [14185, -22290], [14250, -22185], [14340, -22110], [14470, -22035], [14610, -21975], [14710, -21870], [14790, -21760], [14815, -21650], [14770, -21560]], t0: -14, t1: 66, dolu: 0.9, boy: 1 },
  { n: [[14990, -21590], [15070, -21440], [15100, -21250], [15330, -21170], [15430, -21040], [15570, -20870], [15710, -20760]], t0: -18, t1: 66, dolu: 0.5, boy: 0.9 },
  { n: [[14990, -20420], [15080, -20450], [15190, -20480], [15290, -20505], [15420, -20490]], t0: 12, t1: 100, dolu: 0.55, boy: 0.8 },
];
// Kar saçağı: tepe düzlüğünün ve sırtların doğuya (rüzgâraltına) dikleşen kenarları
export const SACAK = [
  [[14950, -20345], [15060, -20385], [15180, -20420], [15290, -20460], [15420, -20430]],
  [[14760, -20085], [14860, -20095], [14960, -20080], [15080, -20080], [15200, -20115], [15300, -20160], [15420, -20210]],
];
const nefes = () => new Promise((r) => setTimeout(r, 0));
const dilimleyici = (ms) => { let t = performance.now(); return () => { if (performance.now() - t < ms) return null; return nefes().then(() => { t = performance.now(); }); }; }; // kare donmasın: ms dolunca sırayı bırak
const sikistir = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------- alan: buz bölgesinin yumuşatılmış eğimi ----------
export function alanKur(T) {
  const I0 = 137, J0 = 44, nx = 108, nz = 122, h = T.h, N = K.nx, n = nx * nz, gx = new Float32Array(n), gz = new Float32Array(n), kir = new Float32Array(n), Y = new Float32Array(n), x0 = K.x0 + I0 * K.dx, z0 = K.z0 + J0 * K.dz;
  const S = (i, j) => { let t = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) t += h[(j + b) * N + i + a] * (a ? 1 : 2) * (b ? 1 : 2); return t / 16; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) Y[j * nx + i] = S(I0 + i, J0 + j);
  const at = (A, i, j) => A[sikistir(j, 0, nz - 1) * nx + sikistir(i, 0, nx - 1)];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { gx[j * nx + i] = (at(Y, i + 1, j) - at(Y, i - 1, j)) / (2 * K.dx); gz[j * nx + i] = (at(Y, i, j + 1) - at(Y, i, j - 1)) / (2 * K.dz); }
  const oku = (A, x, z) => { const u = sikistir((x - x0) / K.dx, 0, nx - 1.001), v = sikistir((z - z0) / K.dz, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * nx + i; return (A[k] * (1 - p) + A[k + 1] * p) * (1 - q) + (A[k + nx] * (1 - p) + A[k + nx + 1] * p) * q; };
  // gerilme: aşağı 60 m ile yukarı 60 m arasındaki eğim farkı (artı = dışbükey, buz gerilir ve yarılır)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, L = Math.hypot(gx[k], gz[k]) || 1, dx = (-gx[k] / L) * 60, dz = (-gz[k] / L) * 60, x = x0 + i * K.dx, z = z0 + j * K.dz; kir[k] = Math.hypot(oku(gx, x + dx, z + dz), oku(gz, x + dx, z + dz)) - Math.hypot(oku(gx, x - dx, z - dz), oku(gz, x - dx, z - dz)); }
  return { x0, z0, x1: x0 + (nx - 1) * K.dx, z1: z0 + (nz - 1) * K.dz, inis: (x, z) => { const a = -oku(gx, x, z), b = -oku(gz, x, z), L = Math.hypot(a, b) || 1; return [a / L, b / L, L]; }, gerilme: (x, z) => oku(kir, x, z) };
}
// çizgiye uzaklık (parça listesi: [ax, az, bx, bz]); en çok "enCok"
const cizgiUzak = (P, x, z, enCok = 400) => { let en = enCok; for (const [ax, az, bx, bz] of P) { const ex = bx - ax, ez = bz - az, t = sikistir(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)), d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < en) en = d; } return en; };
const parcala = (n) => n.slice(1).map((p, i) => [...n[i], ...p]);
// Açık kalacak yerler: kamplar, patika, tırmanış çizgisi, slalom (gorevler.js: kayak noktasından en dik iniş, 10 kapı × 30 m). Dönen değer: en yakın engele metre (eksi: içinde)
export function acikKur(T) {
  const rota = parcala(KORU.filter((k) => ['kamp1', 'kamp2', 'kayak', 'zirveYakin', 'zirve'].includes(k.ad)).map((k) => [k.x, k.z])), p0 = KORU.find((k) => k.ad === 'kayak'), S = [[p0.x, p0.z]]; let x = p0.x, z = p0.z;
  for (let i = 0; i < 12; i++) { const hx = T.zemin.y(x + 6, z) - T.zemin.y(x - 6, z), hz = T.zemin.y(x, z + 6) - T.zemin.y(x, z - 6), L = Math.hypot(hx, hz) || 1; x -= (hx / L) * 30; z -= (hz / L) * 30; S.push([x, z]); }
  const slalom = parcala(S); return { slalom, uzak: (x, z) => Math.min(cizgiUzak(rota, x, z) - 7, cizgiUzak(slalom, x, z) - 24, (T.yolUzak?.(x, z) ?? 60) - 6, korunan(x, z, 60) ? Math.min(...KORU.map((k) => Math.hypot(x - k.x, z - k.z) - k.r - 8)) : 60) };
}
// Kenar çizgisi: 10 m'de bir nokta, eğimin en çok arttığı yere (±45 m) oturtulur → [{ x, z, s, nx, nz (aşağı yön), sx, sz (boyunca) }]
export function kenarCiz(T, A, n, ara = 10, otur = 45) {
  const P = []; let kalan = 0, s = 0; for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], [bx, bz] = n[i], L = Math.hypot(bx - ax, bz - az); for (let d = kalan; d < L; d += ara) { P.push({ x: ax + ((bx - ax) * d) / L, z: az + ((bz - az) * d) / L, s }); s += ara; } kalan = (kalan + Math.ceil((L - kalan) / ara) * ara) - L; }
  const Y = (x, z) => T.zemin.y(x, z); let t = P.map((p) => { const [a, b] = A.inis(p.x, p.z); p.nx = a; p.nz = b; let en = -9, iyi = 0; for (let u = -otur; u <= otur; u += 5) { const x = p.x + a * u, z = p.z + b * u, y = Y(x, z), k = (y - Y(x + a * 28, z + b * 28)) - (Y(x - a * 28, z - b * 28) - y) - Math.abs(u) * 0.05; if (k > en) { en = k; iyi = u; } } return iyi; });
  for (let e = 0; e < 5; e++) t = t.map((v, i) => (v * 2 + (t[i - 1] ?? v) + (t[i + 1] ?? v)) / 4);
  P.forEach((p, i) => { p.x += p.nx * t[i]; p.z += p.nz * t[i]; });
  P.forEach((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, q = A.inis(p.x, p.z); p.sx = (b.x - a.x) / L; p.sz = (b.z - a.z) / L; let nx = -p.sz, nz = p.sx; if (nx * q[0] + nz * q[1] < 0) { nx = -nx; nz = -nz; } p.nx = nx; p.nz = nz; });
  return P;
}
const kenarda = (P, s, t) => { const u = sikistir(s / (P[1].s - P[0].s), 0, P.length - 1.001), i = Math.floor(u), f = u - i, a = P[i], b = P[i + 1], nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f, L = Math.hypot(nx, nz) || 1; return [a.x + (b.x - a.x) * f + (nx / L) * t, a.z + (b.z - a.z) * f + (nz / L) * t]; };

// ---------- yarıkların yeri ----------
// → [{ n: [[x, z], …] orta çizgi (ADIM aralıklı), boy, w (yarı en), tohum, kopru }]
export async function yarikYerleri(T, A, acik, kenarlar) {
  const { mobil } = T, r = rastgele(7731), ADAY = [], ARA = 26, ADIM = 5, enCok = mobil ? 150 : 330, dilim = dilimleyici(12), KP = kenarlar.map((P) => parcala(P.map((p) => [p.x, p.z])));
  const kenarU = (x, z) => { let en = 400, yan = 0; kenarlar.forEach((P, k) => { const d = cizgiUzak(KP[k], x, z); if (d < en) { en = d; let e = 1e9, q = P[0]; for (const p of P) { const m = Math.hypot(p.x - x, p.z - z); if (m < e) { e = m; q = p; } } yan = (x - q.x) * q.nx + (z - q.z) * q.nz; } }); return [en, yan]; };
  const uygun = (x, z) => { const [, , g] = A.inis(x, z); return g > 0.16 && g < 0.86 && T.buz(x, z) > 0.6 && acik.uzak(x, z) > 7; };
  for (let z = A.z0 + 60; z < A.z1 - 60; z += ARA) {
    const b = dilim(); if (b) await b;
    for (let x = A.x0 + 60; x < A.x1 - 60; x += ARA) {
      const X = x + (r() - 0.5) * ARA, Z = z + (r() - 0.5) * ARA, buz = T.buz(X, Z); if (buz < 0.62) continue; const [, , g] = A.inis(X, Z); if (g < 0.2 || g > 0.82) continue;
      const [ku, yan] = kenarU(X, Z); if (ku < 90 && yan > -26) continue; // seraklar burada
      const kY = ku < 330 && yan < 0 ? 1 - smo(60, 330, ku) : 0, p = (smo(-0.06, 0.17, A.gerilme(X, Z)) * smo(0.2, 0.36, g) * (1 - smo(0.68, 0.82, g)) + 0.30 * smo(0.36, 0.5, g) * (1 - smo(0.62, 0.8, g)) + kY * 0.85) * (0.58 + 0.75 * gurultu(X / 210 + 9, Z / 210)) * smo(0.6, 0.85, buz);
      if (p > 0.13) ADAY.push([p * (0.85 + 0.3 * r()), X, Z, kY]);
    }
  }
  await nefes(); ADAY.sort((a, b) => b[0] - a[0]); const L = [], H = new Map(), an = (x, z) => Math.floor(x / 20) * 65536 + Math.floor(z / 20); // komşu yarığın noktaları
  const bos = (x, z, m) => { const q = Math.ceil(m / 20), a = Math.floor(x / 20), b = Math.floor(z / 20); for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j++) for (const p of H.get((a + i) * 65536 + b + j) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < m) return false; return true; };
  for (const [p, X, Z, kY] of ADAY) {
    const dl = dilim(); if (dl) await dl;
    if (L.length >= enCok) break; const m = 13 + 15 * (1 - Math.min(1, p)) + 8 * r(); if (!bos(X, Z, m) || !uygun(X, Z)) continue;
    const boyH = (24 + 150 * r() * r() * Math.min(1, p + 0.25) + 26 * r()) * (kY > 0.4 ? 1.25 : 1), donus = (r() - 0.5) * 0.3, faz = r() * 90, yurut = (yon) => { const o = []; let x = X, z = Z; for (let d = ADIM; d < boyH / 2; d += ADIM) { const [a, b] = A.inis(x, z), t = donus + gurultu(d / 45 + faz, yon * 7) * 0.3, c = Math.cos(t), s = Math.sin(t), ex = (-b * c - a * s) * yon, ez = (a * c - b * s) * yon; x += ex * ADIM; z += ez * ADIM; if (!uygun(x, z) || !bos(x, z, m * 0.72)) break; const [u, yan] = kenarU(x, z); if (u < 70 && yan > -22) break; o.push([x, z]); } return o; };
    const n = [...yurut(-1).reverse(), [X, Z], ...yurut(1)], boy = (n.length - 1) * ADIM; if (boy < 18) continue;
    const w = sikistir(boy / 42, 0.42, 2.7) * (0.62 + 0.6 * r()); for (const q of n) { const k = an(q[0], q[1]); (H.get(k) ?? H.set(k, []).get(k)).push(q); }
    L.push({ n, boy, w, tohum: Math.floor(r() * 9000), kopru: r() < 0.55 ? 0.12 + 0.35 * r() : 2 });
  }
  return L;
}
// kırıklı gürültü: düğümler arası doğru (yumuşatmasız), −1..1
const kirik = (t, s) => { const i = Math.floor(t), h = (k) => { let q = Math.imul(k, 374761393) ^ Math.imul(s | 0, 668265263); q = Math.imul(q ^ (q >>> 13), 1274126177); return (((q ^ (q >>> 16)) >>> 0) / 4294967296) * 2 - 1; }; return h(i) + (h(i + 1) - h(i)) * (t - i); };
// Yarığın biçimi: u (m, −boy/2…boy/2) → [orta kayması, sol yarı en, sağ yarı en, köprü payı (m, artı = üstü karla örtülü)]
export function yarikBicim(y, u) {
  const t = Math.abs(u) / (y.boy / 2), uc = Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.75), s = y.tohum, bogum = 0.45 + 0.55 * smo(-0.75, -0.2, kirik(u / 26, s + 5));
  const c = (kirik(u / 15, s) * 1.15 + kirik(u / 5.2, s + 1) * 0.42) * Math.min(y.w, 1.8) + kirik(u / 1.7, s + 2) * 0.16, en = (e) => Math.max(0, y.w * uc * bogum * (0.86 + 0.34 * kirik(u / 6.5, s + e)) + (0.12 + 0.05 * y.w) * kirik(u / 1.35, s + e + 1) * uc);
  return [c, en(10), en(20), sikistir((gurultu(u / 8.5 + s, s * 0.37) - y.kopru) * 8, -4, 4)];
}
async function yarikAg(T, L) {
  const { mobil } = T, dilim = dilimleyici(12), W = mobil ? 160 : 384, D = new Uint16Array(W * L.length * 4), hf = THREE.DataUtils.toHalfFloat, P = [], N = [], TE = [], C = [], E = [], I = [], sik = mobil ? 2 : 1, VQ = 2, Y = (x, z) => T.zemin.y(x, z);
  for (const [k, y] of L.entries()) {
    const dl = dilim(); if (dl) await dl; let yan = 0; for (let i = 0; i < W; i++) { const b = yarikBicim(y, (i / (W - 1) - 0.5) * y.boy); yan = Math.max(yan, Math.abs(b[0]) + Math.max(b[1], b[2])); for (let e = 0; e < 4; e++) D[(k * W + i) * 4 + e] = hf(b[e]); }
    y.yan = yan; const pay = yan + 2.4, uz = []; for (let i = 0; i < y.n.length; i += sik) uz.push(i); if (uz.at(-1) !== y.n.length - 1) uz.push(y.n.length - 1); const bas = P.length / 3, derin = sikistir(y.w * 11, 6, 30);
    for (const i of uz) {
      const a = y.n[Math.max(0, i - 1)], b = y.n[Math.min(y.n.length - 1, i + 1)], [x, z] = y.n[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uz2 = (b[1] - a[1]) / d, sx = -uz2, sz = ux, e = 9;
      const gx = (Y(x + e, z) - Y(x - e, z)) / (2 * e), gz = (Y(x, z + e) - Y(x, z - e)) / (2 * e), nl = Math.hypot(gx, 1, gz), ty = gx * ux + gz * uz2, tl = Math.hypot(1, ty);
      for (let q = 0; q <= VQ; q++) { const v = (q / VQ - 0.5) * 2 * pay, X = x + sx * v, Z = z + sz * v; P.push(X - MER.x, Y(X, Z) + 0.05 - MER.y, Z - MER.z); N.push(-gx / nl, 1 / nl, -gz / nl); TE.push(ux / tl, ty / tl, uz2 / tl); C.push(i * 5 - y.boy / 2, v, y.boy / 2, y.w); E.push((k + 0.5) / L.length, derin, y.tohum % 97); }
    }
    for (let i = 0; i + 1 < uz.length; i++) for (let q = 0; q < VQ; q++) { const a = bas + i * (VQ + 1) + q, c = a + VQ + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  const g = new THREE.BufferGeometry(), ek = (ad, A, n) => g.setAttribute(ad, new THREE.Float32BufferAttribute(A, n)); ek('position', P, 3); ek('normal', N, 3); ek('aYu', TE, 3); ek('aYc', C, 4); ek('aYe', E, 3); g.setIndex(I); g.computeBoundingSphere();
  // üçgenler yukarı baksın
  const p = g.attributes.position, a = new THREE.Vector3().fromBufferAttribute(p, I[0]), b = new THREE.Vector3().fromBufferAttribute(p, I[1]), c = new THREE.Vector3().fromBufferAttribute(p, I[2]); if (b.sub(a).cross(c.sub(a)).y < 0) { const X = g.index.array; for (let i = 0; i < X.length; i += 3) { const t = X[i + 1]; X[i + 1] = X[i + 2]; X[i + 2] = t; } }
  const t = new THREE.DataTexture(D, W, L.length, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; t.name = 'agridagi_yarik'; return { g, t, W };
}

// ---------- ortak gölgelendirici parçaları ----------
const H3 = `float bH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float bN(vec3 p) { vec3 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
    return mix(mix(mix(bH(i), bH(i + vec3(1,0,0)), u.x), mix(bH(i + vec3(0,1,0)), bH(i + vec3(1,1,0)), u.x), u.y), mix(mix(bH(i + vec3(0,0,1)), bH(i + vec3(1,0,1)), u.x), mix(bH(i + vec3(0,1,1)), bH(i + vec3(1,1,1)), u.x), u.y), u.z); }`;
// arazinin yükseklik sisiyle aynı (stiller/ortak.js): dağ ovanın pusunun üstünde kalır
const SIS = (y) => `#ifdef USE_FOG
  { ${pusGLSL(`(${y} + ${MER.y.toFixed(1)})`)}
    float bSisK = mix(1.0, 0.08, smoothstep(cameraPosition.y + 200.0, cameraPosition.y + 2200.0, ${y} + ${MER.y.toFixed(1)}));
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp(-fogDensity * fogDensity * bSisK * bSisK * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor); }
#endif`;
const GUNES = '\n#if NUM_DIR_LIGHTS > 0\n vec3 bGun = normalize((vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz), bGunR = directionalLights[0].color;\n#else\n vec3 bGun = vec3(0.0, 1.0, 0.0), bGunR = vec3(0.0);\n#endif\n';
// derinliği kameraya doğru çeker (ekrandaki yeri değişmez): arazinin seyrek uzak ağı yamayı örtmesin
const CEK = (a, b) => `{ float bU = -mvPosition.z; if (bU > 0.0) { vec4 bQ = projectionMatrix * vec4(mvPosition.xyz * (1.0 - min(0.3, (${a.toFixed(3)} + bU * ${b.toFixed(4)}) / bU)), 1.0); gl_Position.z = bQ.z / bQ.w * gl_Position.w; } }`;
// kar dokusu (CC0, Poly Haven snow_02): kışın kis-zemin.js'in de kullandığı dosya; yalnız aydınlığı alınır
const FOTO = { kar: { value: null }, var: { value: 0 }, buzN: { value: null }, karN: { value: null }, varN: { value: 0 } };
const fotoYukle = (mobil) => Promise.all([doku('kar_renk'), mobil ? null : doku('saray_kaya_normal', { renk: false }), mobil ? null : doku('kar_normal', { renk: false })]).then(([a, b, c]) => { if (a) { FOTO.kar.value = a; FOTO.var.value = 1; } if (b && c) { FOTO.buzN.value = b; FOTO.karN.value = c; FOTO.varN.value = 1; } }).catch(() => 0);
// Kar rengi arazinin karıyla aynı (agridagi-arazi.js karR: aşağıda 0,655 · 0,676 · 0,706, tepede 0,785 · 0,801 · 0,826); taze kar (yağan ya da mevsim karı) oradaki gibi kisKarRengi'ne döner
const KAR_KATKI = `${KAR_RENK_GLSL}${mevsimKarGLSL}
      uniform float uAraziFoto; vec3 bzIsima(float taze) { return vec3(0.14, 0.16, 0.19) * taze * (uAraziFoto > 0.5 ? 0.3 : 1.0); } // stiller/ortak.js'teki taze karın ışıma payı: arazinin karıyla aynı açıklıkta dursun
      float bzTaze(vec3 w) { float uS = mix(5400.0, 800.0, smoothstep(0.0, 0.72, uHavaKar)); return 0.96 * max(smoothstep(uS - 250.0, uS + 250.0, w.y), mevsimKar(w, vec3(0.0, 1.0, 0.0), 0.5)); }
      vec3 bzKar(vec3 w, float taze, float uz) { vec3 k = kisKarRengi(w.xz - vec2(${MER.x.toFixed(1)}, ${MER.z.toFixed(1)})); return mix(k * mix(vec3(1.19, 1.236, 1.303), vec3(1.427, 1.464, 1.524), clamp(smoothstep(3950.0, 4750.0, w.y) * 0.75 + 0.20, 0.0, 1.0)), k * mix(1.0, 0.89, smoothstep(400.0, 2500.0, uz)), taze); }`;
const MERG = `vec3(${MER.x.toFixed(1)}, ${MER.y.toFixed(1)}, ${MER.z.toFixed(1)})`;

// ---------- yarık malzemesi ----------
function yarikMalzeme(tYar, mobil) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, depthWrite: false }); // karışımlı ama opak sırada çizilir: bulut ve tipi üstünde kalır
  const ADIM = mobil ? 10 : 22, KES = mobil ? 3 : 5, GOLGE = mobil ? 3 : 7;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tYar: { value: tYar }, uHavaKar: HAVA_U.kar, uMevsimKar: MEVSIM_KAR, uAraziFoto: KAR_FOTO.var, tKarFoto: FOTO.kar, uKarFotoVar: FOTO.var });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYu, aYe; attribute vec4 aYc; varying vec3 vYu, vYn, vYe, vYp; varying vec4 vYc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYu = aYu; vYn = normal; vYe = aYe; vYc = aYc; vYp = position;').replace('#include <project_vertex>', '#include <project_vertex>\n' + CEK(0.12, 0.008));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vYu, vYn, vYe, vYp; varying vec4 vYc; uniform highp sampler2D tYar; uniform float uHavaKar, uKarFotoVar; uniform sampler2D tKarFoto;
      ${KAR_KATKI}
      ${H3}
      float yR = 0.3, yD = 10.0;
      vec4 yOku(float u) { return textureLod(tYar, vec2(clamp(u / vYc.z, -1.0, 1.0) * 0.5 * ${((tYar.image.width - 1) / tYar.image.width).toFixed(5)} + 0.5, vYe.x), 0.0); }
      // boşluk mu (artı) dolu mu (eksi); p: boyunca, enine, aşağı (m). Ağız yuvarlak, aşağı indikçe daralır; köprü: üstte asılı kar
      float yF(vec3 p) {
        vec4 q = yOku(p.x); float d = max(p.z, 0.0), en = q.y + q.z, a = max(0.0, 1.0 - d / yR), ac = yR * (1.0 - sqrt(max(0.0, 1.0 - a * a))) * smoothstep(0.05, 0.5, en), dar = 1.0 - 0.8 * smoothstep(0.0, 1.0, d / yD);
        float f = min(p.y - (q.x - q.y * dar - ac), (q.x + q.z * dar + ac) - p.y), vv = clamp((p.y - q.x) / max(en * 0.5, 0.2), -1.0, 1.0), d0 = 0.05 + (0.22 + 0.10 * en) * (1.0 - vv * vv);
        return min(f, -min(q.w + uHavaKar * 1.6, min(d - d0, d0 + 0.55 + 0.1 * en - d))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 yN = normalize(vYn), yU = normalize(vYu - yN * dot(vYu, yN)), yV = cross(yU, yN); // yV: enine (köşe düzeninde +v)
      vec3 bak = normalize(vYp + vec3(${MER.x.toFixed(1)}, ${MER.y.toFixed(1)}, ${MER.z.toFixed(1)}) - cameraPosition); vec3 rd = vec3(dot(bak, yU), dot(bak, yV), max(0.03, -dot(bak, yN))), ro = vec3(vYc.xy, 0.0);
      float px = max(length(vec2(dFdx(vYc.x), dFdy(vYc.x))), length(vec2(dFdx(vYc.y), dFdy(vYc.y)))); vec4 q0 = yOku(ro.x); float en0 = q0.y + q0.z; yR = 0.16 + 0.10 * vYc.w; yD = vYe.y;
      float f0 = yF(ro), ic = clamp(f0 / max(px, 0.02), 0.0, 1.0) * min(1.0, (en0 + 2.0 * yR) / max(px, 0.01) * 1.3), yL = 1.0, yS = 1.0, yBuz = 0.0; vec3 yNn = yN, yW = vYp + ${MERG}; float yTaze = bzTaze(yW); vec3 yRenk = bzKar(yW, yTaze, length(vViewPosition));
      ${GUNES}
      vec3 gun = vec3(dot(bGun, yU), dot(bGun, yV), -dot(bGun, yN));
      if (ic > 0.004) {
        // ışın: ağızdan içeri, duvara ya da dibe kadar
        float hz = abs(rd.y) + 0.65 * abs(rd.x) + 0.35 * rd.z, tm = yD / rd.z, t0 = 0.0, t1 = 0.0; bool vur = false;
        for (int i = 0; i < ${ADIM}; i++) { t1 = t0 + max(0.05, 0.92 * yF(ro + rd * t0) / hz) * (1.0 + float(i) * 0.03); if (t1 > tm) { t0 = tm; break; } if (yF(ro + rd * t1) < 0.0) { vur = true; break; } t0 = t1; }
        if (vur) for (int i = 0; i < ${KES}; i++) { float t = 0.5 * (t0 + t1); if (yF(ro + rd * t) < 0.0) t1 = t; else t0 = t; } else vur = t0 < tm;
        vec3 p = ro + rd * t0; float d = clamp(p.z, 0.0, yD); const float e = 0.07;
        vec3 g = vur ? vec3(yF(p + vec3(e, 0.0, 0.0)) - yF(p - vec3(e, 0.0, 0.0)), yF(p + vec3(0.0, e, 0.0)) - yF(p - vec3(0.0, e, 0.0)), yF(p + vec3(0.0, 0.0, e)) - yF(p - vec3(0.0, 0.0, e))) : vec3(0.0, 0.0, -1.0); g = normalize(g + vec3(0.0, 0.0, -0.02));
        vec4 q = yOku(p.x); float en = max(0.15, q.y + q.z), s = vYe.z;
        // buz katmanları: yıllık bantlar (yatay), ince mavi buz mercekleri, dikey çatlak
        float yk = d + bN(vec3(p.x / 9.0, s, 3.0)) * 1.6, b1 = bN(vec3(p.x / 7.0 + s, yk / 0.55, p.y * 0.15)), b2 = bN(vec3(p.x / 2.2 + s, yk / 0.16, 5.0)), ct = bN(vec3(p.x / 0.5 + s, d / 5.0, 9.0)), ince = 1.0 - smoothstep(0.03, 0.18, px);
        yBuz = smoothstep(0.9, 4.2, d + (b1 - 0.5) * 1.4);
        vec3 firn = mix(vec3(0.555, 0.580, 0.605), vec3(0.420, 0.475, 0.520), smoothstep(0.40, 0.60, b1) * 0.8 + smoothstep(0.62, 0.78, b2) * 0.35 * ince), buz = mix(vec3(0.285, 0.455, 0.545), vec3(0.455, 0.565, 0.620), smoothstep(0.35, 0.65, b1 * 0.65 + b2 * 0.35 * ince + 0.175 * (1.0 - ince)));
        buz *= 1.0 - 0.35 * smoothstep(0.34, 0.44, ct) * (1.0 - smoothstep(0.44, 0.52, ct)) * ince;
        yRenk = mix(yRenk, firn * mix(1.28, 1.0, yTaze), smoothstep(0.02, 0.6, d)); yRenk = mix(yRenk, buz * mix(1.15, 1.0, yTaze), yBuz) * exp(-d * vec3(0.34, 0.135, 0.075)); // derine inen ışığın kırmızısı kaybolur
        ${mobil ? '' : `if (ince > 0.02) { vec3 k = vec3(p.x / 1.15 + s, p.y / 0.5, p.z / 0.17); float k0 = bN(k); g = normalize(g - (vec3(bN(k + vec3(0.4, 0.0, 0.0)), bN(k + vec3(0.0, 0.4, 0.0)), bN(k + vec3(0.0, 0.0, 0.4))) - k0) * vec3(0.45, 0.35, 1.15) * ince * smoothstep(0.1, 0.8, d)); }`} // buzun ve sıkışmış karın pütürü
        // açık gök payı ve güneş (kenarın gölgesi duvara düşer)
        yS = clamp(en / (en + 1.35 * max(0.0, d - 0.08)), 0.0, 1.0); yS = max(yS * (0.55 + 0.45 * clamp(-g.z + 0.35, 0.0, 1.0)), 0.025);
        if (gun.z < -0.02) { vec3 a = p + g * 0.10; float ts = a.z / -gun.z, k = 1.0; for (int i = 1; i <= ${GOLGE}; i++) { float f = yF(a + gun * ts * float(i) / ${(GOLGE + 1).toFixed(1)}); k = min(k, smoothstep(-0.10, 0.10, f)); } yL = k; } else yL = 0.0;
        yNn = normalize(yU * g.x + yV * g.y - yN * g.z);
      }
      // ağzın dışı: rüzgârın biriktirdiği alçak, yumuşak kar dudağı (yalnız ışık farkı; arazinin karının üstüne ince örtü)
      float dis = max(0.0, -f0), du = exp(-dis * dis / 1.1) * smoothstep(0.15, 0.7, en0) * (1.0 - smoothstep(0.3, 1.6, px)), yon = sign(vYc.y - q0.x); yNn = normalize(mix(normalize(yN + yV * yon * du * 0.42 * smoothstep(0.0, 0.35, dis)), yNn, ic));
      diffuseColor.rgb = yRenk; totalEmissiveRadiance += bzIsima(yTaze) * (1.0 - ic); diffuseColor.a = max(ic, du * 0.55 * (1.0 - smoothstep(vYc.z - 3.0, vYc.z, abs(vYc.x)))); if (diffuseColor.a < 0.004) discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.92, 0.42, yBuz);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(yNn, 0.0)).xyz); nonPerturbedNormal = vec3(0.0, 0.0, 1.0);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float w = mix(1.0, yS, ic), l = mix(1.0, yL, ic); reflectedLight.directDiffuse *= l; reflectedLight.directSpecular *= l * 0.6; reflectedLight.indirectDiffuse *= w; reflectedLight.indirectSpecular *= w * 0.5;
        reflectedLight.indirectDiffuse += yRenk * bGunR * vec3(0.030, 0.055, 0.072) * ic * yS * (0.3 + 0.7 * max(0.0, bGun.y)); } // buzun içinden süzülen ışık`)
      .replace('#include <fog_fragment>', SIS('vYp.y')).replace('#include <premultiplied_alpha_fragment>', '').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= gl_FragColor.a;');
  };
  m.customProgramCacheKey = () => 'agridagi-yarik-v7' + (mobil ? 'm' : ''); return m;
}

// ---------- katı buz ağı ----------
// köşe toplayıcı; a: [kar payı, açıklık, kir, taş] 0..1
class Yigin {
  constructor() { this.P = []; this.A = []; this.I = []; }
  k(x, y, z, kar, acik, kir = 0, tas = 0) { this.P.push(x - MER.x, y - MER.y, z - MER.z); this.A.push(kar, acik, kir, tas); return this.P.length / 3 - 1; }
  d(a, b, c, e) { this.I.push(a, b, c, c, b, e); } // a b / c e dörtgeni
  // bütünüyle yerin altında kalan üçgenleri ve boşa çıkan köşeleri atar (köşeleri, kenar ortaları ve ortası yerin altında; üç köşesi de 1 m'den derindeyse bakmadan)
  async ayikla(T) {
    const { P, A, I } = this, dilim = dilimleyici(10), n = P.length / 3, f = new Float32Array(n), fark = (x, y, z) => y + MER.y - T.zemin.y(x + MER.x, z + MER.z), yeni = new Int32Array(n).fill(-1), P2 = [], A2 = [], I2 = [];
    for (let i = 0; i < n; i++) { if ((i & 1023) === 0) { const dl = dilim(); if (dl) await dl; } f[i] = fark(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); }
    for (let k = 0; k < I.length; k += 3) {
      if ((k & 1023) === 0) { const dl = dilim(); if (dl) await dl; } const u = [I[k], I[k + 1], I[k + 2]];
      const ust = Math.max(f[u[0]], f[u[1]], f[u[2]]); if (ust < -1) continue; if (ust < 0) { const o = (a, b, c) => fark(P[u[0] * 3] * a + P[u[1] * 3] * b + P[u[2] * 3] * c, P[u[0] * 3 + 1] * a + P[u[1] * 3 + 1] * b + P[u[2] * 3 + 1] * c, P[u[0] * 3 + 2] * a + P[u[1] * 3 + 2] * b + P[u[2] * 3 + 2] * c) < 0; if (o(0.5, 0.5, 0) && o(0, 0.5, 0.5) && o(0.5, 0, 0.5) && o(1 / 3, 1 / 3, 1 / 3)) continue; }
      for (const e of u) { if (yeni[e] < 0) { yeni[e] = P2.length / 3; P2.push(P[e * 3], P[e * 3 + 1], P[e * 3 + 2]); A2.push(A[e * 4], A[e * 4 + 1], A[e * 4 + 2], A[e * 4 + 3]); } I2.push(yeni[e]); }
    }
    this.P = P2; this.A = A2; this.I = I2;
  }
  async ag() {
    const { P, A, I } = this, nk = P.length / 3, a = new Uint8Array(A.length), n = new Float32Array(P.length), N = new Int8Array(P.length), g = new THREE.BufferGeometry(), dizin = new Uint32Array(I), yer = new Float32Array(P); for (let i = 0; i < A.length; i++) a[i] = sikistir(A[i]) * 255 + 0.5; await nefes();
    for (let i = 0; i < dizin.length; i += 3) { const p = dizin[i] * 3, q = dizin[i + 1] * 3, r = dizin[i + 2] * 3, ux = yer[q] - yer[p], uy = yer[q + 1] - yer[p + 1], uz = yer[q + 2] - yer[p + 2], vx = yer[r] - yer[p], vy = yer[r + 1] - yer[p + 1], vz = yer[r + 2] - yer[p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [p, q, r]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; } } await nefes();
    for (let i = 0; i < nk * 3; i += 3) { const L = 127 / (Math.hypot(n[i], n[i + 1], n[i + 2]) || 1); N[i] = Math.round(n[i] * L); N[i + 1] = Math.round(n[i + 1] * L); N[i + 2] = Math.round(n[i + 2] * L); }
    g.setAttribute('position', new THREE.BufferAttribute(yer, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('aBz', new THREE.BufferAttribute(a, 4, true)); g.setIndex(new THREE.BufferAttribute(dizin, 1)); g.computeBoundingSphere(); this.P = this.A = this.I = null; return g;
  }
}
// dışbükey gövdeyi düzlemle keser (düzlemin n yönündeki yanı gider), kesik yeri yeni yüzle kapatır. F: yüz listesi, yüz: [x, y, z] köşeleri
function kes3(F, p, n) {
  const O = [], K = []; for (const f of F) { const o = []; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], da = (a[0] - p[0]) * n[0] + (a[1] - p[1]) * n[1] + (a[2] - p[2]) * n[2], db = (b[0] - p[0]) * n[0] + (b[1] - p[1]) * n[1] + (b[2] - p[2]) * n[2]; if (da <= 0) o.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db), c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; o.push(c); if (!K.some((q) => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) < 1e-3)) K.push(c); } } if (o.length > 2) O.push(o); }
  if (K.length > 2) { const m = [0, 1, 2].map((e) => K.reduce((t, q) => t + q[e], 0) / K.length), u0 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [n[2], 0, -n[0]], v = [n[1] * u0[2] - n[2] * u0[1], n[2] * u0[0] - n[0] * u0[2], n[0] * u0[1] - n[1] * u0[0]], u = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]], ac = (q) => Math.atan2((q[0] - m[0]) * v[0] + (q[1] - m[1]) * v[1] + (q[2] - m[2]) * v[2], (q[0] - m[0]) * u[0] + (q[1] - m[1]) * u[1] + (q[2] - m[2]) * u[2]); O.push(K.map((q) => [ac(q), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1])); }
  return O;
}
const birim = (v) => { const L = Math.hypot(...v) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
// Buz kulesi: geniş tabanlı, yukarı daralan ve yana yatan çokgen gövde; tepesi iki eğik düzlemle kırık, çoğunun bir yanı boydan kopuk. Köşeler yerine göre kayar (yüz düzgün olmaz; komşu yüzler ayrılmaz)
function kuleYap(Q, T, r, o) {
  const { x, z, y0, y1, R, dar, yat, asagi, yer, kir, mobil } = o, n = 5 + Math.floor(r() * 2.6), a0 = r() * 6.28, H = y1 - y0, A = [], B = [], HB = mobil ? 9 : 4.2, tohum = r() * 40;
  for (let i = 0; i < n; i++) { const a = a0 - ((i + (r() - 0.5) * 0.7) / n) * 6.283, q = R * (0.78 + 0.44 * r()), c = Math.cos(a) * q, d = Math.sin(a) * q * 0.86, k = dar * (0.8 + 0.4 * r()); A.push([x + c, y0, z + d]); B.push([x + c * k + yat[0] * H, y1, z + d * k + yat[1] * H]); }
  let F = A.map((p, i) => { const j = (i + 1) % n; return [p, A[j], B[j], B[i]]; }); F.push([...B]);
  const kes = (yon, dik, pay, uz) => { const e = yat, py = y0 + H * pay; F = kes3(F, [x + e[0] * H * pay + Math.cos(yon) * uz, py, z + e[1] * H * pay + Math.sin(yon) * uz], birim([Math.cos(yon) * Math.sin(dik), Math.cos(dik), Math.sin(yon) * Math.sin(dik)])); }, y = r() * 6.28;
  kes(y, 0.45 + 0.55 * r(), 0.80 + 0.12 * r(), 0); kes(y + 1.9 + 2.2 * r(), 0.65 + 0.5 * r(), 0.84 + 0.12 * r(), 0); if (r() < 0.65) kes(r() * 6.28, 1.22 + 0.22 * r(), 0.6, R * (0.36 + 0.3 * r()));
  const G = mobil ? 0.5 : 0.62, kay = (p) => { const [a, b, c] = p; return [a + G * gurultu(a / 3.4 + b * 0.21 + tohum, c / 3.4 + 7), b + G * 0.4 * gurultu(a / 2.6 + 11, c / 2.6 + b * 0.3 + tohum), c + G * gurultu(c / 3.4 - b * 0.17 + 31, a / 3.4 + tohum)]; }, ym = (y0 + y1) / 2, xm = x + yat[0] * H / 2, zm = z + yat[1] * H / 2;
  for (const f of F) {
    const m = [0, 1, 2].map((e) => f.reduce((t, q) => t + q[e], 0) / f.length), N = [0, 0, 0]; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; N[0] += (a[1] - b[1]) * (a[2] + b[2]); N[1] += (a[2] - b[2]) * (a[0] + b[0]); N[2] += (a[0] - b[0]) * (a[1] + b[1]); } const al = Math.hypot(...N) / 2; if (al < 0.05) continue;
    const ters = N[0] * (m[0] - xm) + N[1] * (m[1] - ym) + N[2] * (m[2] - zm) < 0 ? -1 : 1, nn = birim(N).map((e) => e * ters), on = nn[0] * asagi[0] + nn[2] * asagi[1], ust = nn[1] > 0.42, kos = (p) => { const [X, Y, Z] = kay(p), q = sikistir((Y - yer) / Math.max(4, y1 - yer)); return Q.k(X, Y, Z, ust ? 0.60 : 0.10 + 0.16 * q, 0.14 + 0.86 * smo(-0.8, Math.max(3, (y1 - yer) * 0.55), Y - yer) * (0.74 + 0.26 * smo(-0.6, 0.5, on)), kir * (1 - q)); };
    const L = []; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / HB)); for (let e = 0; e < k; e++) { const t = e / k; L.push(kos([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])); } }
    if (L.length === 3) { Q.I.push(L[0], L[ters > 0 ? 1 : 2], L[ters > 0 ? 2 : 1]); continue; } const c = kos(m); for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; if (ters > 0) Q.I.push(a, b, c); else Q.I.push(b, a, c); }
  }
}
// Seraklar: buzun kayanın ağzında kırılıp döküldüğü çağlayan. Önce sürekli bir buz basamağı (üstü karlı düzlük, önü dik ve çatlak yüz, dibinde kar yelpazesi); kuleler bu kenardan öbek öbek kopar: boyları 4–20 m, kimi öne devrik, kimi yanındakine yaslanmış
export async function serakKur(Q, T, kenarlar, acik) {
  const { mobil } = T, dilim = dilimleyici(12), Y = (x, z) => T.zemin.y(x, z), egimi = (x, z, e) => Math.hypot(Y(x + e, z) - Y(x - e, z), Y(x, z + e) - Y(x, z - e)) / (2 * e), dikPay = (x, z) => (1 - smo(0.95, 1.3, egimi(x, z, 14))) * (1 - smo(0.85, 1.12, egimi(x, z, 45))), olur = (x, z, u = 14) => T.buz(x, z) > 0.42 && acik.uzak(x, z) > u && dikPay(x, z) > 0.5; let say = 0; // dikPay: 45°'den dik yeri arazi çıplak kaya çizer, uçurum örtüsü (agridagi-ucurum.js) 90 m'de ölçülen 0,85–1,2 eğimde buzun üstüne geçer; orada sahipsiz buz kalmasın
  for (const [kn, P] of kenarlar.entries()) {
    const { t0, t1, dolu, boy } = KENAR[kn], S = P.at(-1).s, GS = mobil ? 8 : 3.4, ns = Math.ceil(S / GS), ab = t0 - 12, r = rastgele(5119 + kn * 101), K0 = [];
    for (let i = 0; i <= ns; i++) { // sütun: on = basamağın önü (kenardan aşağı m), H = buzun kalınlığı
      const dl = dilim(); if (dl) await dl; const s = Math.min(S - 0.01, i * GS), hedef = t0 + 18 + (t1 - t0) * 0.18 + 17 * gurultu(s / 46 + kn * 5, 3.3) + 7 * gurultu(s / 14, kn + 5.5); let on = t0 - 8; for (let t = on; t <= hedef; t += 3) { if (!olur(...kenarda(P, s, t), 12)) break; on = t; } K0.push({ s, on });
    }
    const kol = K0.map((c, i) => { const s = c.s, on = Math.min(c.on + 1.5, ((K0[i - 1] ?? c).on + c.on * 2 + (K0[i + 1] ?? c).on) / 4) + (mobil ? 0 : 1.5 * gurultu(s / 4.4, kn + 9)), kume = gurultu(s / 95 + kn * 7, 2.5) * 0.6 + gurultu(s / 34 + kn * 7, 8.5) * 0.4; return { s, on, H: (3.0 + 8.5 * Math.pow(gurultu(s / 27 + kn * 3, 6.1) * 0.5 + 0.5, 1.4)) * boy * (0.55 + 0.45 * dolu) * smo(0, 35, Math.min(s, S - s)) * smo(4, 15, c.on - (t0 - 8)) * smo(-0.6, -0.2, kume) }; });
    const kolon = (s) => { const u = sikistir(s / GS, 0, ns - 0.001), i = Math.floor(u), f = u - i, a = kol[i], b = kol[i + 1]; return { on: a.on + (b.on - a.on) * f, H: a.H + (b.H - a.H) * f }; }, buzH = (s, t) => { const { on, H } = kolon(s); return t <= on ? H * smo(ab, ab + (on - ab) * 0.6, t) : H * 0.28 * Math.max(0, 1 - (t - on) / 8); };
    // basamak: üç ayrı şerit (düzlük, dik yüz, yelpaze); aralarındaki kenar keskin kalsın
    const serit = (n, kos) => { let once = null; const yap = []; for (let i = 0; i <= ns; i++) { const c = kol[i], L = []; if (c.H > 0.15) for (let k = 0; k < n; k++) L.push(kos(c, k)); yap.push(L); } for (let i = 1; i <= ns; i++) { const a = yap[i - 1], b = yap[i]; if (!a.length || !b.length) continue; const i0 = Q.I.length; for (let k = 0; k + 1 < n; k++) Q.d(a[k], b[k], a[k + 1], b[k + 1]); const [x0, z0] = kenarda(P, kol[i].s, 0), [x1, z1] = kenarda(P, kol[i].s, 1); yuzCevir(Q, i0, n === YUZ.length ? [x1 - x0, 0.25, z1 - z0] : [0, 1, 0]); } };
    const DUZ = mobil ? [0, 0.45, 0.8, 1] : [0, 0.25, 0.5, 0.72, 0.88, 1], YUZ = mobil ? [0, 0.5, 1] : [0, 0.3, 0.62, 0.85, 1], YEL = mobil ? [0, 1] : [0, 0.45, 1], gen = (c) => 0.9 + c.H * 0.14;
    serit(DUZ.length, (c, k) => { const f = DUZ[k], t = ab + (c.on - ab) * f, [x, z] = kenarda(P, c.s, t), h = f === 0 ? -1.4 : buzH(c.s, t) + (f < 1 ? 1.1 * Math.min(1, c.H / 3) * gurultu(c.s / 5.5 + kn, t / 5) : 0); return Q.k(x, Y(x, z) + h, z, 0.75, 0.95, 0); }); { const dl = dilim(); if (dl) await dl; }
    serit(YUZ.length, (c, k) => { const f = YUZ[k], kenar = f === 0 || f === 1, t = c.on + gen(c) * f + (kenar ? 0 : 0.9 * gurultu(c.s / 3.1, k * 3.7 + kn)), [x, z] = kenarda(P, c.s, t); return Q.k(x, Y(x, z) + (f === 1 ? -0.8 : c.H * (1 - f) + (kenar ? 0 : 0.5 * gurultu(c.s / 2.3, k + 20))), z, 0.12 * (1 - f), 0.95 - 0.55 * f + 0.25 * gurultu(c.s / 3.1, k * 3.7 + kn) * (kenar ? 0 : 1), 0.10 + 0.32 * f); }); { const dl = dilim(); if (dl) await dl; }
    serit(YEL.length, (c, k) => { const f = YEL[k], t = c.on + gen(c) * 0.45 + f * (4.5 + c.H * 0.7 + 3 * gurultu(c.s / 9, kn + 2)), [x, z] = kenarda(P, c.s, t), d = dikPay(x, z); return Q.k(x, Y(x, z) + (f === 1 ? -0.5 : (c.H * (0.40 - 0.55 * f) * (0.75 + 0.6 * gurultu(c.s / 7, kn + 13)) + 0.3) * d - (1 - d) * 1.3), z, 1, 0.9, 0); }); { const dl = dilim(); if (dl) await dl; }
    // öbekler: aralıkları düzensiz; en büyüğü ortada, ötekiler çevresinde
    const V = []; for (let s0 = 4 + 10 * r(); s0 < S - 5; s0 += (mobil ? 9 : 5.5) + r() * r() * (mobil ? 26 : 22) / (0.4 + 0.6 * dolu)) {
      const dl = dilim(); if (dl) await dl; const c0 = kolon(s0); if (c0.H < 0.7) continue; const g = 0.35 + 0.65 * r(), adet = mobil ? 2 + Math.floor(3.4 * r()) : 3 + Math.floor(7 * r() * (0.5 + 0.5 * dolu)), ana = [];
      for (let k = 0; k < adet; k++) {
        const s = s0 + (k ? (r() - 0.5) * (12 + 16 * g) : 0), t = kolon(sikistir(s, 0, S)).on + (r() < 0.72 ? 3 - 15 * Math.pow(r(), 1.4) : 2 + 13 * r()); if (s < 2 || s > S - 2) continue; const [x, z] = kenarda(P, s, t); if (!olur(x, z)) continue;
        const [x2, z2] = kenarda(P, s, t + 1), ax = x2 - x, az = z2 - z, hT = buzH(s, t), boyu = sikistir((4 + 16 * g * (k ? 0.10 + 0.80 * r() : 0.95)) * (0.6 + 0.4 * boy) * (t > kolon(s).on + 4 ? 0.7 : 1), hT + 1.8, 20), R = sikistir(boyu * (0.29 + 0.19 * r()) + 1.0, 2, 8.5); if (V.some((v) => Math.hypot(v.x - x, v.z - z) < 0.42 * (v.R + R))) continue;
        const yc = Y(x, z), alt = Math.min(yc, Y(x + ax * R, z + az * R), Y(x + az * R, z - ax * R), Y(x - az * R, z + ax * R)) - 1.2, yas = k && ana.length && r() < 0.55, L = yas ? Math.hypot(ana[0] - x, ana[1] - z) || 1 : 1, e = yas ? 0.10 + 0.16 * r() : 0.03 + (t > kolon(s).on - 3 ? 0.24 : 0.10) * r() * r(), yat = [(yas ? (ana[0] - x) / L : ax) * e + (r() - 0.5) * 0.10, (yas ? (ana[1] - z) / L : az) * e + (r() - 0.5) * 0.10]; if (!k) ana.push(x, z);
        kuleYap(Q, T, r, { x, z, y0: alt, y1: yc + boyu, R, dar: 0.34 + 0.30 * r(), yat, asagi: [ax, az], yer: yc + hT * 0.8, kir: 0.12 + 0.34 * r(), mobil }); V.push({ x, z, s, t, R, h: boyu }); say++;
      }
    }
    for (const v of V) { // dipte: kulenin önünde kar yelpazesi, çevresinde kopmuş buz parçaları
      const dl = dilim(); if (dl) await dl; const N = mobil ? 5 : 8, h0 = Math.min(3.2, v.h * 0.17) * (0.7 + 0.6 * r()), hal = (f) => Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * Math.PI * 1.5 - Math.PI * 0.25, ds = Math.cos(a), dt = Math.sin(a), u = v.R * (f < 1 ? 0.72 : 1.25 + 0.75 * Math.max(0, dt)) * (0.85 + 0.3 * gurultu(i * 1.7 + v.s, v.t)), [x, z] = kenarda(P, sikistir(v.s + ds * u, 0, S), v.t + dt * u); return Q.k(x, Y(x, z) + buzH(sikistir(v.s + ds * u, 0, S), v.t + dt * u) + (f < 1 ? h0 * (0.25 + 0.95 * Math.max(0, dt)) * (0.6 + 0.6 * dikPay(x, z)) : -0.35), z, 1, 0.85, 0); }), i0 = Q.I.length, a = hal(0), b = hal(1); for (let i = 0; i < N; i++) Q.d(a[i], a[i + 1], b[i], b[i + 1]); yuzCevir(Q, i0, [0, 1, 0]);
      for (let i = 0, n = mobil ? (r() < 0.6 ? 1 : 0) : 2 + Math.floor(3.4 * r()); i < n; i++) { const s = v.s + (r() - 0.5) * v.R * 3.6, t = v.t + v.R * (0.3 + 2.3 * r()), b0 = (0.35 + 1.5 * r() * r()) * (mobil ? 1.5 : 1); if (s < 0 || s > S) continue; const [x, z] = kenarda(P, s, t); if (olur(x, z, 10)) tasYap(Q, x, Y(x, z) + buzH(s, t) + b0 * 0.2, z, b0, r, true); }
    }
  }
  return say;
}
// Kar saçağı: rüzgârın kenardan dışarı uzattığı, altı oyuk kar dudağı; boyu düzensiz, yer yer kopuk
export async function sacakKur(Q, T, A, acik) {
  const { mobil } = T, dilim = dilimleyici(12), KES = mobil ? [[-7, -0.5], [-2.5, 0.5], [1.4, 1.0], [2.9, 0.35], [1.2, -1.6], [0.1, -2.6]] : [[-10, -0.5], [-6, 0.25], [-3, 0.72], [-0.5, 1.0], [1.4, 1.12], [2.7, 0.95], [3.4, 0.45], [3.35, -0.1], [2.6, -0.75], [1.6, -1.5], [0.7, -2.5], [0.2, -3.4]]; let boyT = 0;
  for (const [no, n] of SACAK.entries()) {
    const P = kenarCiz(T, A, n, mobil ? 8 : 4, 30); let once = null; boyT += P.at(-1).s;
    for (const p of P) {
      const dl = dilim(); if (dl) await dl; const k0 = 0.62 + 0.55 * gurultu(p.s / 42 + no * 9, 1.5) + 0.28 * gurultu(p.s / 13, no + 4) + 0.10 * gurultu(p.s / 4, no + 8), uc = smo(0, 26, Math.min(p.s, P.at(-1).s - p.s)), k = Math.max(0, k0 * uc) * 1.55; if (k < 0.3 || T.buz(p.x, p.z) < 0.4 || acik.uzak(p.x, p.z) < 12) { once = null; continue; }
      const y0 = T.zemin.y(p.x, p.z), geri = (y0 - T.zemin.y(p.x - p.nx * 10, p.z - p.nz * 10)) / 10, S = KES.map(([o, dy], i) => { const oo = o > 0 ? o * k * (1 + 0.16 * gurultu(p.s / 2.6 + i, no)) : o * (0.7 + 0.3 * k), x = p.x + p.nx * oo, z = p.z + p.nz * oo, yer = T.zemin.y(x, z), alt = i >= (mobil ? 4 : 8), y = o <= 0 && !alt ? yer + dy * k : y0 + geri * Math.min(oo, 0.5) + dy * k - (alt ? 0 : 0.05 * oo * oo); return Q.k(x, i === KES.length - 1 ? Math.min(y, yer - 0.4) : y, z, alt ? 0 : 1, alt ? 0.45 : 1); });
      if (once) for (let i = 0; i + 1 < S.length; i++) Q.d(once[i], S[i], once[i + 1], S[i + 1]); once = S;
    }
  }
  return Math.round(boyT);
}
// ters duran dörtgenleri düzeltir: [i0, i1) üçgenlerinde "dışarı" yönü kur(üçgen ortası) verir
function yuzCevir(Q, i0, dis) { const { P, I } = Q; for (let i = i0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], d = dis; if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } }
// Buz dilinin ucu: buzun bittiği (T.buz ~0,5) yatık yerler; en çok "adet" tane, biri tırmanış yolundan görülecek yakınlıkta. Ortası ve eni buzun kendi eninden
export function dilYerleri(T, A, acik, kenarlar, adet) {
  const C = []; for (let z = A.z0 + 90; z < A.z1 - 90; z += 30) for (let x = A.x0 + 90; x < A.x1 - 90; x += 30) { const b = T.buz(x, z); if (b < 0.3 || b > 0.8) continue; const [ax, az, g] = A.inis(x, z), fark = Math.min(T.buz(x - ax * 60, z - az * 60), T.buz(x - ax * 120, z - az * 120)) - T.buz(x + ax * 60, z + az * 60); if (g > 0.66 || fark < 0.45) continue; const yan = Math.min(T.buz(x - az * 55 - ax * 40, z + ax * 55 - az * 40), T.buz(x + az * 55 - ax * 40, z - ax * 55 - az * 40)), u = acik.uzak(x, z); if (yan < 0.45 || u < 36 || T.zemin.y(x, z) > 5010 || kenarlar.some((P) => P.some((p) => Math.hypot(p.x - x, p.z - z) < 130))) continue; C.push({ x, z, ax, az, p: fark + yan * 0.6 - g * 1.6 }); }
  const rota = KORU.filter((k) => ['kamp2', 'kayak', 'zirveYakin'].includes(k.ad)), yakin = (c) => Math.min(...rota.map((k) => Math.hypot(k.x - c.x, k.z - c.z))), L = [], ekle = (D) => { for (const c of D) if (L.length < adet && L.every((q) => Math.hypot(q.x - c.x, q.z - c.z) > 520)) { L.push(c); return true; } return false; };
  C.sort((a, b) => b.p - a.p); ekle(C); ekle(C.filter((c) => yakin(c) < 750)); while (L.length < adet && ekle(C));
  for (const d of L) { const sx = -d.az, sz = d.ax, git = (y) => { let m = 0; while (m < 130 && T.buz(d.x + sx * y * (m + 12) - d.ax * 32, d.z + sz * y * (m + 12) - d.az * 32) > 0.5) m += 12; return m; }, a = git(1), b = git(-1); d.x += sx * (a - b) / 2; d.z += sz * (a - b) / 2; d.en = Math.max(80, a + b); }
  return L;
}
export async function dilKur(Q, T, L) {
  const { mobil } = T, r = rastgele(911), Y = (x, z) => T.zemin.y(x, z), KES = mobil ? [[-34, -0.35], [-14, 0.62], [-4, 0.95], [0.6, 0.86], [3.4, 0.45], [6, -0.25]] : [[-46, -0.35], [-32, 0.22], [-21, 0.55], [-12, 0.80], [-5.5, 0.95], [-1.5, 1.0], [1.2, 0.84], [2.8, 0.60], [4.6, 0.38], [6.2, 0.14], [7.2, -0.3]]; // akış yönünde kesit: [kenara uzaklık, kalınlık payı]; yuvarlak sırt, 45–60° ön yüz
  for (const [no, d] of L.entries()) {
    await nefes(); const W = d.en, NA = Math.max(8, Math.round(W / (mobil ? 9 : 2.4))), H = 7 + 5 * r(), sx = -d.az, sz = d.ax, i0 = Q.I.length, yer = (a, t) => [d.x + sx * a * W * 0.5 + d.ax * t, d.z + sz * a * W * 0.5 + d.az * t], kenar = [];
    for (let i = 0; i <= NA; i++) { const a = (i / NA) * 2 - 1; let t = 60; while (t > -80 && T.buz(...yer(a, t)) < 0.45) t -= 6; kenar.push(t); } for (let e = 0; e < 4; e++) for (let i = 1; i < NA; i++) kenar[i] = (kenar[i - 1] + kenar[i] * 2 + kenar[i + 1]) / 4;
    const uc = (a) => { const u = sikistir((a + 1) / 2) * NA, k = Math.min(NA - 1, Math.floor(u)); return kenar[k] + (kenar[k + 1] - kenar[k]) * (u - k) + gurultu(a * W / 26 + no * 3, 1.2) * 5 + gurultu(a * W / 9 + no, 4.2) * 1.8; }, kal = (a) => H * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 2.6)), 0.7) * (0.85 + 0.35 * gurultu(a * W / 38 + 20 + no, 0.7)); let once = null;
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * 2 - 1, tf = uc(a), h = kal(a), S = KES.map(([o, f], k) => { const on = o > -3, [x, z] = yer(a, tf + o * (on ? 0.35 + h / 9 : 1) + (on ? (gurultu(a * W / 5.2 + k * 0.5, no + 3) * 0.9 + (mobil ? 0 : gurultu(a * W / 2.3, no + k * 0.35) * 0.45)) * smo(0, 0.5, f) : 0)), kr = smo(-26, 2, o); return Q.k(x, Y(x, z) + (f > 0 ? h * f + gurultu(x / 6, z / 6) * 0.7 * f : f * 4), z, on ? 0.1 : 1 - 0.85 * smo(0.35, 0.85, kr + gurultu(x / 13, z / 13) * 0.35), on ? 0.35 + 0.65 * Math.max(0, f) : 1, 0.10 + 0.72 * kr + (on ? 0.2 * (1 - f) : 0), 0.3); });
      if (once) for (let k = 0; k + 1 < S.length; k++) Q.d(once[k], S[k], once[k + 1], S[k + 1]); once = S;
    }
    yuzCevir(Q, i0, [d.ax, 1, d.az]);
    // moren: buzun önünde alçak, kopuk taş setleri; üstünde ve çevresinde irili ufaklı bloklar
    const i1 = Q.I.length; once = null; for (let i = 0; i <= NA; i++) { const a = ((i / NA) * 2 - 1) * 1.08, tf = uc(a) + 13 + gurultu(a * W / 30, no + 9) * 7, hs = Math.max(0, 0.75 + 2.1 * gurultu(a * W / 24, no + 2) + 0.5 * gurultu(a * W / 6, no + 5)) * smo(0, 0.16, 1.08 - Math.abs(a)), S = [[-6, -0.8], [-2.2, 0.7], [0.3, 1], [2.8, 0.6], [7, -0.8]].map(([o, y]) => { const [x, z] = yer(a, tf + o); return Q.k(x, Y(x, z) + (y > 0 ? y * hs + gurultu(x / 1.7, z / 1.7) * 0.6 - 0.2 : y), z, 0, 0.9, 0, 0.75); }); if (once) for (let k = 0; k < 4; k++) Q.d(once[k], S[k], once[k + 1], S[k + 1]); once = S; } yuzCevir(Q, i1, [0, 1, 0]);
    for (let i = 0; i < (mobil ? 44 : 190); i++) { const a = (r() * 2 - 1) * 1.1, ust = r() < 0.36 && Math.abs(a) < 0.8, tf = uc(a), t = ust ? -2 - 16 * r() * r() : 7 + 26 * Math.pow(r(), 1.6), [x, z] = yer(a, tf + t), b = 0.22 + 1.6 * Math.pow(r(), 3.4), f = ust ? 1 + t * 0.02 : 0; tasYap(Q, x, Y(x, z) + kal(a) * f - b * 0.25, z, b, r); }
  }
}
const IKO = (() => { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, V = [], I = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; let k = V.findIndex((q) => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 1e-4); if (k < 0) k = V.push(v) - 1; I.push(k); } g.dispose(); return { V, I }; })();
const SEKIZ = { V: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], I: [2, 4, 0, 2, 1, 4, 2, 5, 1, 2, 0, 5, 3, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0] };
// tek taş ya da kopmuş buz parçası; ufak taş ve buz kıymığı sekiz yüzlü. Düz kırık yüzler: köşeler paylaşılmaz
function tasYap(Q, x, y, z, b, r, buz = false) {
  const G = buz || b < 0.55 ? SEKIZ : IKO, a = r() * 6.28, c = Math.cos(a), s = Math.sin(a), eg = buz ? (r() - 0.5) * 1.3 : 0, e = buz ? [0.7 + 1.1 * r(), 0.55 + 0.6 * r(), 0.6 + 0.6 * r()] : [0.8 + 0.7 * r(), 0.55 + 0.45 * r(), 0.7 + 0.5 * r()], W = G.V.map((v) => { const q = 0.72 + 0.5 * r(), X = v[0] * e[0] * q * b, Z = v[2] * e[2] * q * b; return [x + X * c - Z * s, y + v[1] * e[1] * q * b + X * eg, z + X * s + Z * c, v[1]]; });
  for (let i = 0; i < G.I.length; i += 3) Q.I.push(...[0, 1, 2].map((k) => { const w = W[G.I[i + k]]; return Q.k(w[0], w[1], w[2], buz ? 0.3 : 0, 0.55 + 0.45 * smo(-0.8, 0.3, w[3]), 0, buz ? 0 : 1); }));
}

function buzMalzeme(mobil) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, side: THREE.DoubleSide }); // kırık kenarda ters dönen küçük üçgen delik görünmesin
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uHavaKar: HAVA_U.kar, uMevsimKar: MEVSIM_KAR, uAraziFoto: KAR_FOTO.var, tKarFoto: FOTO.kar, uKarFotoVar: FOTO.var, tBuzN: FOTO.buzN, tKarN: FOTO.karN, uBuzNVar: FOTO.varN });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBz; varying vec4 vBz; varying vec3 vBp, vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBz = aBz; vBp = position; vBn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vBz; varying vec3 vBp, vBn; uniform float uHavaKar, uKarFotoVar, uBuzNVar; uniform sampler2D tKarFoto; ${mobil ? '' : 'uniform sampler2D tBuzN, tKarN;'}
      ${KAR_KATKI}
      ${H3}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bp = vBp, bn = normalize(vBn), bf = normalize(cross(dFdx(bp), dFdy(bp))); // bf: üçgenin kendi yüzü (buz düz yüzeylerle kırılır)
      float px = length(fwidth(bp)), y1 = 1.0 - smoothstep(0.06, 0.4, px), y2 = 1.0 - smoothstep(0.5, 2.5, px), n1 = bN(bp / 6.5 + 40.0), n2 = mix(0.5, bN(bp / 1.7 + 90.0), y2);
      float bTaze = bzTaze(bp + ${MERG}), kOrt = max(uHavaKar, bTaze), bTas = step(0.5, vBz.w), bSet = bTas * (1.0 - step(0.9, vBz.w)), bDil = step(0.15, vBz.w) * (1.0 - bTas), bKar = smoothstep(0.52, 0.70, bn.y + (n1 - 0.5) * 0.30 + (n2 - 0.5) * 0.20 + (vBz.x - 0.35) * 0.75 + kOrt * (0.22 + 0.22 * max(vBz.z, bTas))) * (1.0 - bTas * (1.0 - smoothstep(0.35, 0.8, kOrt))); // yağan kar ve mevsim karı kirli buzu, moreni örter; dik yüzler açık kalır // w: 0 kule ve basamak, 0,3 buz dili, 0,75 moren seti, 1 taş
      vec3 gN = vec3(0.0); // kabartının eğimi (m/m), dünya ekseninde
      float uz = length(vViewPosition);
      // yıllık katmanlar: hafif kıvrık, yatay; beyaz (kabarcıklı) ve mavi (saydam) buz, ince toz çizgileri
      float yk = bp.y + (bN(bp / vec3(34.0, 26.0, 34.0)) - 0.5) * 9.0 + bp.x * 0.05, s1 = bN(vec3(bp.x / 45.0, yk / 1.9, bp.z / 45.0) + 20.0), s2 = mix(0.5, bN(vec3(bp.x / 16.0, yk / 0.5, bp.z / 16.0) + 55.0), y2), bant = smoothstep(0.30, 0.68, s1 * 0.62 + s2 * 0.38);
      float ct = bN(vec3(bp.x / 1.5, bp.y / 8.0, bp.z / 1.5) + 33.0), cat = smoothstep(0.34, 0.45, ct) * (1.0 - smoothstep(0.45, 0.53, ct)) * y2 * (1.0 - bKar);
      float firn = smoothstep(0.03, 0.30, vBz.x) * 0.6, parlak = mix(1.22, 0.92, bTaze); // tepeye yakın buz daha genç, beyaz
      vec3 buz = mix(vec3(0.315, 0.440, 0.515), vec3(0.560, 0.605, 0.635), clamp(bant * 0.55 + (n1 - 0.40) * 0.9 + firn + 0.24, 0.0, 1.0)); buz = mix(buz, vec3(0.265, 0.250, 0.232), smoothstep(0.64, 0.72, s1) * (1.0 - smoothstep(0.74, 0.82, s1)) * 0.30);
      buz *= mix(vec3(1.0), vec3(0.70, 0.82, 0.89), cat); float ac = vBz.y; buz *= mix(vec3(0.24, 0.46, 0.62), vec3(1.0), smoothstep(0.10, 0.60, ac)) * parlak; // aralıkta ışık mavileşir
      float kir = smoothstep(0.34, 0.86, vBz.z + (n1 - 0.5) * 0.55 + (s1 - 0.5) * 0.45 + (n2 - 0.5) * 0.25); buz = mix(buz, vec3(0.150, 0.132, 0.115) * (0.65 + 0.7 * n2), kir * 0.86);
      if (bDil > 0.5) { // buz dilinin önü: yatay kirli katmanlar, düşey erime olukları, ince çatlak
        vec3 q = vec3(bp.x / 1.9, bp.y / 9.0, bp.z / 1.9) + 12.0; const float e = 0.3; float o0 = bN(q), gx = bN(q + vec3(e, 0.0, 0.0)) - o0, gz = bN(q + vec3(0.0, 0.0, e)) - o0; gN = vec3(gx, 0.0, gz) * 1.5 * y2;
        ${mobil ? '' : `if (y1 > 0.02) { q = vec3(bp.x / 0.6, bp.y / 3.6, bp.z / 0.6) + 71.0; float o1 = bN(q); gN += vec3(bN(q + vec3(e, 0.0, 0.0)) - o1, 0.0, bN(q + vec3(0.0, 0.0, e)) - o1) * 1.0 * y1; o0 = mix(o0, o1, 0.25 * y1); }`}
        float yd = bp.y + (bN(bp / 21.0 + 5.0) - 0.5) * 6.0 + dot(bp.xz, vec2(0.035, -0.02)), k1 = bN(vec3(bp.x / 24.0, yd / 0.95, bp.z / 24.0) + 70.0), k2 = mix(0.5, bN(vec3(bp.x / 8.0, yd / 0.23, bp.z / 8.0) + 31.0), y2);
        ${mobil ? '' : 'gN.y += (bN(vec3(bp.x / 24.0, (yd + 0.2) / 0.95, bp.z / 24.0) + 70.0) - k1) * 1.1 * y2;'} // katmanların basamağı
        buz = mix(vec3(0.330, 0.420, 0.470), vec3(0.560, 0.605, 0.625), smoothstep(0.28, 0.62, k1 * 0.6 + k2 * 0.4)) * mix(0.74, 1.10, smoothstep(0.25, 0.70, o0)) * mix(vec3(0.55, 0.68, 0.78), vec3(1.0), smoothstep(0.15, 0.70, vBz.y)) * mix(1.0, 0.86, bTaze);
        float toz = clamp(smoothstep(0.54, 0.68, k1) * 0.62 + smoothstep(0.56, 0.70, k2) * 0.50 + smoothstep(0.55, 1.0, vBz.z + (n1 - 0.5) * 0.7) * 0.60 + (0.45 - o0) * 0.5, 0.0, 0.92); buz = mix(buz, vec3(0.235, 0.208, 0.180) * (0.75 + 0.5 * n2), toz); kir = max(kir, toz);
        ${mobil ? '' : `float c1 = abs(bN(vec3(bp.x / 2.4, bp.y / 17.0, bp.z / 2.4) + 90.0) - 0.5), kal = 0.005 + 0.16 * min(px, 0.15); buz *= mix(vec3(1.0), vec3(0.42, 0.54, 0.62), (1.0 - smoothstep(kal * 0.5, kal * 1.5, c1)) * smoothstep(0.50, 0.62, bN(bp / 5.0 + 23.0)) * (1.0 - smoothstep(0.08, 0.30, px)));`} // ince çatlak yalnız masaüstünde: telefonda halka gibi görünüyordu
      }
      vec3 tas = mix(vec3(0.085, 0.074, 0.066), vec3(0.175, 0.155, 0.138), n1 * 0.6 + n2 * 0.4) * (0.7 + 0.6 * mix(0.5, bN(bp / 0.23), y1));
      if (bSet > 0.5) { // moren seti: köşeli taş yığını; her taşın kendi eğimi ve rengi var, aralarında koyu boşluk
        float yS = 1.0 - smoothstep(0.08, 0.40, px), f1 = 9.0, f2 = 9.0; vec3 q = vec3(bp.x * 0.83 + bp.z * 0.56, bp.y * 1.25, bp.z * 0.83 - bp.x * 0.56) / 0.58, h0 = floor(q - 0.5), no = vec3(0.0);
        for (int i = 0; i < 8; i++) { vec3 c = h0 + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), o = vec3(bH(c), bH(c + 19.0), bH(c + 47.0)), v = q - c - 0.5 - (o - 0.5) * 0.8; float l = dot(v, v); if (l < f1) { f2 = f1; f1 = l; no = o; } else if (l < f2) f2 = l; }
        float ara = smoothstep(0.02, 0.16, sqrt(f2) - sqrt(f1)); tas = mix(vec3(0.150, 0.126, 0.106), tas * mix(vec3(1.0), vec3(1.25, 1.08, 0.94), no.y) * (0.75 + 1.0 * no.x) * mix(0.30, 1.0, ara), yS); gN = (no - 0.5) * 1.5 * yS * ara; }
      vec3 kar = bzKar(bp + ${MERG}, bTaze, uz); kar = mix(kar, kar * vec3(0.72, 0.69, 0.66), smoothstep(0.4, 0.9, vBz.z + (n1 - 0.5) * 0.6) * (1.0 - kOrt)); // buz dilinin ucunda tozlu kar
      diffuseColor.rgb = mix(mix(buz, tas, bTas), kar, bKar); totalEmissiveRadiance += bzIsima(bTaze) * bKar; float bSaf = (1.0 - bKar) * (1.0 - bTas) * (1.0 - kir);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.93, 0.30 + 0.35 * n2, bSaf);')
      .replace('#include <normal_fragment_maps>', `{ vec3 n = normalize(mix(bn, bf, (1.0 - bKar) * 0.35 * (1.0 - max(bDil, bSet)))); gN *= 1.0 - 0.85 * bKar; n = normalize(n - (gN - n * dot(gN, n)));
      ${mobil ? '' : `if (uBuzNVar > 0.5 && y1 > 0.01) { vec3 w = abs(n); w *= w; w *= w; w /= w.x + w.y + w.z; vec2 ux = bp.zy / 3.1, uy = bp.xz / 3.1, uz = bp.xy / 3.1;
        vec3 a = texture2D(tBuzN, ux).xyz * 2.0 - 1.0, b = texture2D(tBuzN, uy).xyz * 2.0 - 1.0, c = texture2D(tBuzN, uz).xyz * 2.0 - 1.0, k = texture2D(tKarN, bp.xz / 2.7).xyz * 2.0 - 1.0;
        n = normalize(n + (vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z) * (1.0 - bKar) * 0.55 * y1 + vec3(k.x, 0.0, k.y) * bKar * 0.5 * y1); }`}
      normal = normalize((viewMatrix * vec4(n, 0.0)).xyz); nonPerturbedNormal = vec3(0.0, 0.0, 1.0); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { ${GUNES} float a = mix(1.0, smoothstep(0.05, 0.85, vBz.y), 1.0 - bKar); reflectedLight.directDiffuse *= mix(0.30, 1.0, a); reflectedLight.directSpecular *= a; reflectedLight.indirectDiffuse *= mix(0.42, 1.0, a); reflectedLight.indirectSpecular *= mix(0.25, 1.0, a) * mix(0.3, 1.0, bSaf);
        float w = max(0.0, (dot(normalize(vBn), bGun) + 0.75) / 1.75); reflectedLight.directDiffuse += diffuseColor.rgb * bGunR * vec3(0.045, 0.065, 0.075) * w * w * bSaf * (0.35 + 0.65 * a); } // ışık buzun içine sızar: gölgedeki yüz de hafif mavi parlar`)
      .replace('#include <fog_fragment>', SIS('vBp.y'));
  };
  m.customProgramCacheKey = () => 'agridagi-buz-v10' + (mobil ? 'm' : ''); return m;
}

// ---------- yakın kar yüzeyi ----------
const RUZ = [0.94, 0.34]; // rüzgârın estiği yön (x doğu, z güney): batı-kuzeybatıdan
function yuzeyMalzeme(mobil) {
  const m = new THREE.ShaderMaterial({ lights: true, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog, { uGece: { value: 0 }, uYar: { value: mobil ? 38 : 72 } }]),
    vertexShader: `#include <common>
      #include <fog_pars_vertex>
      attribute vec2 aMas; varying vec3 vP, vNo; varying vec2 vMas; void main() { vP = position; vNo = normal; vMas = aMas; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${CEK(0.10, 0.006)}
      #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      #include <bsdfs>
      #include <lights_pars_begin>
      varying vec3 vP, vNo; varying vec2 vMas; uniform float uHavaKar, uGece, uYar;
      float sH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 sN(vec2 p) { vec2 i = floor(p), u = p - i, s = u * u * (3.0 - 2.0 * u), t = 6.0 * u * (1.0 - u); float a = sH(i), b = sH(i + vec2(1.0, 0.0)), c = sH(i + vec2(0.0, 1.0)), k = a - b - c + sH(i + vec2(1.0, 1.0)); return vec3(a + (b - a) * s.x + (c - a) * s.y + k * s.x * s.y, t.x * (b - a + k * s.y), t.y * (c - a + k * s.x)); } // değer ve türevi
      const vec2 RZ = vec2(${RUZ[0]}, ${RUZ[1]});
      // rüzgâr yontusu → (yükseklik m, eğim rüzgâr boyunca, eğim enine). Üst üste sert kar levhaları: rüzgâra bakan kenarı dik ve oyuk, kuyruğu yatık; arada yumuşak dalga
      vec3 yontu(vec2 p, float y1, float y2) {
        vec2 q = vec2(dot(p, RZ), dot(p, vec2(-RZ.y, RZ.x))); vec3 g = sN(q / vec2(27.0, 15.0) + 3.7); float al = smoothstep(0.28, 0.60, g.x); vec2 k = sN(q / vec2(6.5, 5.0) + 21.0).yz; q += vec2(g.x * 5.0, 0.0) + k * vec2(0.55, 0.42);
        vec3 a = sN(q / vec2(3.9, 1.25)), b = sN(q / vec2(1.35, 0.47) + 7.3); a.yz /= vec2(3.9, 1.25); b.yz *= y2 / vec2(1.35, 0.47); vec3 n = a * 0.68 + vec3(mix(0.5, b.x, y2), b.yz) * 0.32;
        float kop = smoothstep(0.38, 0.66, sN(q / vec2(1.7, 0.9) + 13.0).x), w = mix(0.45, 0.085, smoothstep(0.02, 0.17, n.y) * kop), t1 = clamp((n.x - 0.47) / w, 0.0, 1.0), t2 = clamp((n.x - 0.60) / w, 0.0, 1.0); // t: levhanın kenarı
        vec3 h = vec3(n.x * 0.13 + 0.042 * t1 * t1 * (3.0 - 2.0 * t1) + 0.036 * t2 * t2 * (3.0 - 2.0 * t2), n.yz * (0.13 + (0.042 * 6.0 * t1 * (1.0 - t1) + 0.036 * 6.0 * t2 * (1.0 - t2)) / w)) * (0.18 + 0.82 * al);
        ${mobil ? '' : 'if (y1 > 0.01) { vec3 c = sN(q / vec2(0.34, 0.13) + 2.9); h += vec3(c.x, c.yz / vec2(0.34, 0.13)) * 0.0075 * y1; }'} return h; }
      void main() {
        vec3 vek = cameraPosition - (vP + vec3(${MER.x.toFixed(1)}, ${MER.y.toFixed(1)}, ${MER.z.toFixed(1)})); float uz = length(vek), px = length(vec2(length(dFdx(vP.xz)), length(dFdy(vP.xz)))); vek /= uz;
        float mas = max(vMas.x, smoothstep(0.35, 0.85, uHavaKar)) * vMas.y * (1.0 - smoothstep(uYar * 0.45, uYar * 0.96, length(vP.xz - (cameraPosition.xz - vec2(${MER.x.toFixed(1)}, ${MER.z.toFixed(1)}))))); if (mas < 0.004) discard;
        float y1 = 1.0 - smoothstep(0.012, 0.05, px), y2 = 1.0 - smoothstep(0.08, 0.30, px), y3 = 1.0 - smoothstep(0.22, 0.95, px); vec3 no = normalize(vNo); vec2 p = vP.xz;
        ${mobil ? '' : '{ float h0 = yontu(p, 0.0, y2).x; p -= clamp(vek.xz / max(vek.y, 0.18), -2.2, 2.2) * -h0 * 0.8 * y3; }'} // hafif derinlik kayması
        vec3 h = yontu(p, y1, y2) * y3; vec2 e = RZ * h.y + vec2(-RZ.y, RZ.x) * h.z; float el = length(e); e *= min(1.0, 0.95 / max(el, 1e-3)); vec3 n = normalize(no - vec3(e.x, 0.0, e.y));
        #if NUM_DIR_LIGHTS > 0
          vec3 L = normalize((vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz), G = directionalLights[0].color;
        #else
          vec3 L = vec3(0.0, 1.0, 0.0), G = vec3(0.0);
        #endif
        vec3 gok = ambientLightColor + G * vec3(0.20, 0.27, 0.38);
        #if NUM_HEMI_LIGHTS > 0
          gok += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, 0.8);
        #endif
        float a0 = max(dot(no, L), 0.0), a1 = max(dot(n, L), 0.0), oyuk = 1.0 - 0.14 * (1.0 - smoothstep(0.03, 0.10, h.x)) * y3;
        ${mobil ? '' : '{ float hg = yontu(p + L.xz / max(L.y, 0.2) * 0.11, 0.0, y2).x; a1 *= 1.0 - 0.75 * smoothstep(0.012, 0.05, hg - h.x - 0.030) * y2; }'} // sırtın kendi gölgesi
        vec3 oran = clamp((gok * oyuk + G * a1) / max(gok + G * a0, vec3(1e-4)), 0.35, 1.6);
        // parıltı: rastgele yönlü kar taneleri güneşi yansıtır; tane boyu ekrandaki noktaya göre seçilir
        ${mobil ? '' : `if (a0 > 0.02 && uGece < 0.6 && uz < 45.0) { float bo = 0.014 * exp2(ceil(max(0.0, log2(px * 1.9 / 0.014)))); vec2 c = vP.xz / bo, ci = floor(c); float r1 = sH(ci + 3.1), r2 = sH(ci.yx + 11.7), r3 = sH(ci + 27.3); vec3 t = normalize(no + (vec3(r1, 0.5, r2) - 0.5) * 1.5), H = normalize(L + vek); float d = length(fract(c) - 0.5 - (vec2(r2, r3) - 0.5) * 0.5);
          oran += vec3(1.0, 0.98, 0.94) * smoothstep(0.9972, 0.9995, dot(t, H)) * (1.0 - smoothstep(0.16, 0.34, d)) * 1.2 * (1.0 - uGece) * (1.0 - smoothstep(18.0, 45.0, uz)) * min(1.0, dot(G, vec3(0.33))); }`}
        #ifdef USE_FOG
          #ifdef FOG_EXP2
            mas *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth) * ${pusKalan()};
          #else
            mas *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
          #endif
        #endif
        oran = mix(vec3(1.0), oran, mas); vec4 a = linearToOutputTexel(vec4(oran * 0.25, 1.0)), b = linearToOutputTexel(vec4(vec3(0.25), 1.0)); gl_FragColor = vec4(min(a.rgb / b.rgb, vec3(2.0)) * 0.5, 1.0); // sonuç = alttaki renk × oran
      }` });
  m.uniforms.uHavaKar = HAVA_U.kar; return m;
}
// Kameranın çevresinde kare ağ; arazi karesinin tam bölümü ve köşegeni aynı, yani her üçgen arazinin tek üçgeninin üstünde yatar (gömülmez, havada kalmaz); kamera ilerledikçe yalnız yeni sıraların yüksekliği hesaplanır
function yuzeyKur(T) {
  const { mobil } = T, N = mobil ? 23 : 59, A = K.dx / (mobil ? 12 : 18), AZ = K.dz / (mobil ? 12 : 18), g = new THREE.BufferGeometry(), P = new Float32Array(N * N * 3), No = new Float32Array(N * N * 3), M = new Float32Array(N * N * 2), I = [], tut = [P, No, M];
  for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < N; i++) { const a = j * N + i, c = a + N; I.push(a, c, a + 1, a + 1, c, c + 1); }
  for (const [ad, D, n] of [['position', P, 3], ['normal', No, 3], ['aMas', M, 2]]) g.setAttribute(ad, new THREE.BufferAttribute(D, n).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = yuzeyMalzeme(mobil), ag = new THREE.Mesh(g, m); ag.name = 'agridagi_kar_yuzeyi'; ag.frustumCulled = false; ag.renderOrder = 1; ag.visible = false; let oi = NaN, oj = NaN, varMi = false; const dolu = new Uint8Array(N * N);
  // kr: arazinin yazın da karlı çizdiği yer (buz + kayak yamacı)
  const hesap = (k, x, z) => { const y = T.zemin.y(x, z), e = 6, gx = (T.zemin.y(x + e, z) - T.zemin.y(x - e, z)) / (2 * e), gz = (T.zemin.y(x, z + e) - T.zemin.y(x, z - e)) / (2 * e), L = Math.hypot(gx, 1, gz), kr = T.parca?.arazi?.kar, b = Math.max(T.buz(x, z), kr ? (kr(x - 17, z - 17) + kr(x + 17, z - 17) + kr(x - 17, z + 17) + kr(x + 17, z + 17)) / 4 : 0); P[k * 3] = x - MER.x; P[k * 3 + 1] = y - MER.y + 0.02; P[k * 3 + 2] = z - MER.z; No[k * 3] = -gx / L; No[k * 3 + 1] = 1 / L; No[k * 3 + 2] = -gz / L;
    let koru = smo(0.4, 2.6, T.yolUzak?.(x, z) ?? 60); for (const q of KORU) koru = Math.min(koru, smo(q.r * 0.35, q.r * 0.8, Math.hypot(x - q.x, z - q.z))); M[k * 2] = smo(0.5, 0.85, b); M[k * 2 + 1] = koru * smo(3000, 3300, y) * (1 - smo(0.75, 1.1, Math.hypot(gx, gz))); dolu[k] = 1; };
  const kay = (di, dj) => { // eldeki değerleri kaydır
    for (const D of [...tut, dolu]) { const n = D.length / (N * N), E = D.slice(); for (let j = 0; j < N; j++) { const jj = j + dj; for (let i = 0; i < N; i++) { const ii = i + di, k = (j * N + i) * n; if (ii >= 0 && jj >= 0 && ii < N && jj < N) { const s = (jj * N + ii) * n; for (let e = 0; e < n; e++) D[k + e] = E[s + e]; } else if (D === dolu) D[k] = 0; } } } };
  return { ag, m, guncelle(d) {
    const zy = T.zemin.y(d.kx, d.kz), gor = zy > 3000 && d.ky - zy < (mobil ? 30 : 60) && d.kx > K.x0 && d.kx < K.x1 && d.kz > K.z0 && d.kz < K.z1; if (!gor) { ag.visible = false; return; } m.uniforms.uGece.value = d.gece;
    const i = Math.round((d.kx - K.x0) / A) - (N >> 1), j = Math.round((d.kz - K.z0) / AZ) - (N >> 1); if (i !== oi || j !== oj) { if (Number.isNaN(oi) || Math.abs(i - oi) >= N || Math.abs(j - oj) >= N) dolu.fill(0); else kay(i - oi, j - oj); oi = i; oj = j; varMi = true; }
    if (varMi) { let kalan = mobil ? 90 : 220, bitti = true, degis = false; for (let h = 0; h <= N >> 1 && bitti; h++) { const c = N >> 1; for (let b = -h; b <= h && bitti; b++) for (let a = -h; a <= h; a += Math.abs(b) === h ? 1 : 2 * h || 1) { const k = (c + b) * N + c + a; if (dolu[k]) continue; if (kalan-- <= 0) { bitti = false; break; } hesap(k, K.x0 + (oi + c + a) * A, K.z0 + (oj + c + b) * AZ); degis = true; } } // içten dışa
      if (degis || bitti) for (const q of ['position', 'normal', 'aMas']) g.attributes[q].needsUpdate = true; if (bitti) { varMi = false; ag.visible = true; } else ag.visible = false; } }, birak() { g.dispose(); m.dispose(); } };
}

// köşe gölgesi geçişi (GTAO, canli.js) bu yamaları kendi düz malzemesiyle çizmesin
const aoAtla = (ag) => { ag.onBeforeRender = (r, s, k, g, mal) => { if (mal?.isMeshNormalMaterial) { ag.userData.say = g.drawRange.count; g.setDrawRange(0, 0); } }; ag.onAfterRender = (r, s, k, g) => { if (ag.userData.say !== undefined) { g.setDrawRange(0, ag.userData.say); delete ag.userData.say; } }; };

export async function kur(T) {
  const { mobil } = T; if (!T.h) throw new Error('dağ yükselti ızgarası yok');
  const foto = typeof document !== 'undefined' ? fotoYukle(mobil) : Promise.resolve(), A = alanKur(T), acik = acikKur(T); await nefes();
  const kenarlar = KENAR.map((k) => kenarCiz(T, A, k.n)), L = await yarikYerleri(T, A, acik, kenarlar); await nefes();
  const Y = await yarikAg(T, L), yM = yarikMalzeme(Y.t, mobil), yAg = new THREE.Mesh(Y.g, yM); await nefes();
  const Q = new Yigin(), serak = await serakKur(Q, T, kenarlar, acik); await nefes(); const sacak = await sacakKur(Q, T, A, acik), dil = dilYerleri(T, A, acik, kenarlar, mobil ? 2 : 4); await dilKur(Q, T, dil); await nefes();
  await Q.ayikla(T); const bG = await Q.ag(); await nefes(); const bM = buzMalzeme(mobil), bAg = new THREE.Mesh(bG, bM), yuzey = yuzeyKur(T), grup = new THREE.Group(); grup.name = 'agridagi_buzul';
  yAg.name = 'agridagi_yarik'; yAg.renderOrder = 2; yAg.receiveShadow = true; bAg.name = 'agridagi_buz'; bAg.receiveShadow = true; for (const a of [yAg, bAg]) { a.position.set(MER.x, MER.y, MER.z); a.matrixAutoUpdate = false; a.updateMatrix(); grup.add(a); } yuzey.ag.position.copy(yAg.position); grup.add(yuzey.ag); aoAtla(yAg); aoAtla(yuzey.ag);
  const merkezler = kenarlar.flatMap((P) => P.filter((_, i) => i % 6 === 0)).concat(dil);
  if (typeof document !== 'undefined') { const c = T.ctx, sure = (ms) => new Promise((r) => setTimeout(r, ms)); yuzey.ag.visible = true; await Promise.race([Promise.all([foto, c?.renderer?.compileAsync && c.kamera ? c.renderer.compileAsync(grup, c.kamera, T.sahne) : null]).catch(() => 0), sure(2500)]); yuzey.ag.visible = false; } // gölgelendirici hazır olmadan sahneye girmesin
  // dag.js'in eski düz yarıkları: ornek.js bu işarete uyar
  const eski = []; const eskiGizle = () => { if (!eski.length) T.sahne?.traverse?.((o) => { if (o.name === 'dag_buzul_yarik') { o.userData.agridagiGizli = true; o.visible = false; eski.push(o); } }); }; eskiGizle(); let bekle = 3, deneme = 8, birakti = false; // dag.js bizden sonra kurulabilir: birkaç kez daha bakılır
  return { grup, bilgi: { yarik: L.length, serak, sacak, dil: dil.map((d) => [Math.round(d.x), Math.round(d.z)]) }, yariklar: L,
    guncelle(dt, D) { yuzey.guncelle(D); if (!eski.length && deneme > 0 && (bekle -= dt) < 0) { bekle = 4; deneme--; eskiGizle(); } if (!mobil) { const g = merkezler.some((p) => Math.hypot(p.x - D.kx, p.z - D.kz) < 220); if (g !== bAg.castShadow) bAg.castShadow = g; } }, // gölge yalnız kulelerin dibinde
    birak() { if (birakti) return; birakti = true; for (const o of eski) { o.userData.agridagiGizli = false; o.visible = true; } grup.removeFromParent(); Y.g.dispose(); Y.t.dispose(); yM.dispose(); bG.dispose(); bM.dispose(); yuzey.birak(); } };
}
