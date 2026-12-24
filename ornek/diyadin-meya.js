// Diyadin, Günbuldu köyü: Meya Mağaraları (Mağara Tepe'nin güneye bakan kızıl kaya duvarı, oyma odalar) ve Meya Şelalesi. Kodla çizim.
//   meyaVeri(sehir): iş yok (köyün evleri köy verisinde) · meyaBos(x, z): ot, kaya, ağaç konmaz · meyaKur(zemin, { mobil, dizin }) → { grup, konum(px, pz), sayi }
//   Oyuna bağlarken: konum her karede oyuncunun yeriyle çağrılır (oda ile düzlüğün aynı x, z'si var; uzakta gizleme ve geç kurulum da orada).
//   Köy arazisi (20 m'lik karo) yüklenmeden kurulursa bekler, karo gelince kendini kurar. Arazi araclar/ilce/diyadin/duz-meya.mjs ile hazırlanır (ARAZI buradan).
// Yer (kesin): N. Koçhan, C. Başaran, "Diyadin Çevresinin Arkeolojik Araştırması ve Toklucak Kaya Dehlizleri", 1986 (dergipark 3762617): köyün hemen batısında
//   "Mağara Tepe", dere yatağından ~160 m yüksek, güney yüzünde çok sayıda kaya odası; önünde küçük düzlük. Uyduda aynı yay biçimli yar, altında iri bloklu çayır;
//   tanıtım filmindeki (205–235. sn) görünüşle birebir. Şelale: Günbuldu ile Yıldız köyü arasındaki vadide, köye ~1 km, ~5 m (AA haberleri); uyduda köpüğü seçiliyor.
// Odalar aynı kaynaktan: dar kapı, düz tavan, kenarda sekiler, duvarda küçük nişler; birkaç oda yerden 5–8 m yukarıda, altında oyulmuş ayak yerleri (res. 7).
// Tahmin: ağızların tek tek yeri (filmden, ±30 m) ve ölçüsü, duvarın yüksekliği (filmden ~20–24 m; doğuya doğru alçalması), odaların planı, patikanın izi,
//   şelalede akışın gücü (yazlık orta akış; kışın buz). İçi gösteren film kareleri (178–200. sn) başka bir köyün mağaraları olabilir, kullanılmadı.
import * as THREE from './lib/three.module.js';
import { dokuEkle } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { AYAR } from './sahne.js';

export const MEYA_YER = [{ ad: 'Meya Mağaraları', x: -10060, z: 6070, r: 520 }, { ad: 'Meya Şelalesi', x: -11008, z: 7838, r: 160 }];

// ================= ortak araçlar (diyadin-toklucak.js de kullanır) =================
export const sik = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a)); return t * t * (3 - 2 * t); }, ara = (a, b, t) => a + (b - a) * t;
export const rast = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const _h = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const gur = (x, z = 0.37) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (_h(i, j) * (1 - a) + _h(i + 1, j) * a) * (1 - b) + (_h(i, j + 1) * (1 - a) + _h(i + 1, j + 1) * a) * b; };
export const tablo = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) return ara(T[i - 1][1], T[i][1], (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T.at(-1)[1]; };
export const icinde = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const cizgiye = (x, z, P) => { let e = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); e = Math.min(e, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return e; };
const _r = new THREE.Color();
export const R = (hex) => { _r.set(hex); return [_r.r, _r.g, _r.b]; }, kar2 = (a, b, t) => [ara(a[0], b[0], t), ara(a[1], b[1], t), ara(a[2], b[2], t)], carp = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// yarın üst kenarı: noktalar arası yumuşak eğri, 1 m'de bir örnek. n: ön yüz (gidiş yönünün sağı; oyuncunun baktığı boşluk). at(s, d): kenardan d m öne
export function egriKur(K, { yumusat = 3 } = {}) {
  const S = []; for (let i = 0; i + 1 < K.length; i++) { const a = K[i - 1] ?? K[i], b = K[i], c = K[i + 1], d = K[i + 2] ?? c, n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2)); for (let k = 0; k < n; k++) { const t = k / n, g = (e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t); S.push([g(0), g(1)]); } } S.push(K.at(-1));
  const P = [S[0]]; let kal = 1; for (let i = 1; i < S.length; i++) { let [ax, az] = S[i - 1]; const [bx, bz] = S[i]; let L = Math.hypot(bx - ax, bz - az); while (L >= kal) { const t = kal / L; ax += (bx - ax) * t; az += (bz - az) * t; P.push([ax, az]); L -= kal; kal = 1; } kal -= L; }
  const N = P.map((_, i) => { const a = P[Math.max(0, i - yumusat)], b = P[Math.min(P.length - 1, i + yumusat)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }), L = P.length - 1;
  const al = (s) => { const q = sik(s, 0, L), i = Math.min(L - 1, Math.floor(q)), t = q - i, nx = ara(N[i][0], N[i + 1][0], t), nz = ara(N[i][1], N[i + 1][1], t), u = Math.hypot(nx, nz) || 1; return [ara(P[i][0], P[i + 1][0], t), ara(P[i][1], P[i + 1][1], t), nx / u, nz / u]; };
  const at = (s, d = 0) => { const [x, z, nx, nz] = al(s); return [x + nx * d, z + nz * d]; };
  const x = P.map((p) => p[0]), z = P.map((p) => p[1]), kutu = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
  const yakin = (px, pz) => { // { s, d }: d > 0 ön yanda
    let e = 1e18, k = 0; for (let i = 0; i <= L; i += 3) { const q = (P[i][0] - px) ** 2 + (P[i][1] - pz) ** 2; if (q < e) { e = q; k = i; } } let en = 1e18, s = 0; for (let i = Math.max(0, k - 4); i < Math.min(L, k + 4); i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], t = sik(((px - P[i][0]) * dx + (pz - P[i][1]) * dz) / (dx * dx + dz * dz || 1)), q = (P[i][0] + dx * t - px) ** 2 + (P[i][1] + dz * t - pz) ** 2; if (q < en) { en = q; s = i + t; } }
    const [qx, qz, nx, nz] = al(s); return { s, d: Math.sqrt(en) * ((px - qx) * nx + (pz - qz) * nz < 0 ? -1 : 1) };
  };
  return { P, L, al, at, yakin, kutu };
}

// köşe toplayıcı: konum, renk (rgb) + leke payı (a: dikey akıntı izi), doku (5 m'de bir)
export const OLCEK = 5;
export class KayaAg {
  constructor(ox, oy, oz) { this.o = [ox, oy, oz]; this.p = []; this.c = []; this.u = []; this.i = []; this.n = 0; this.yuru = []; }
  k(x, y, z, r, leke = 0, u = x, v = z) { this.p.push(x, y, z); this.c.push(r[0], r[1], r[2], leke); this.u.push(u / OLCEK, v / OLCEK); return this.n++; }
  uc(a, b, c) { this.i.push(a, b, c); }
  // a, b, c, d çevre sırasıyla; dis: yüzün baktığı yön (yaklaşık)
  dort(a, b, c, d, dis, yuru = 0) {
    const p = this.p, A = a * 3, C = c * 3, B = b * 3, D = d * 3, e1 = [p[C] - p[A], p[C + 1] - p[A + 1], p[C + 2] - p[A + 2]], e2 = [p[D] - p[B], p[D + 1] - p[B + 1], p[D + 2] - p[B + 2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const T = n[0] * dis[0] + n[1] * dis[1] + n[2] * dis[2] < 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]; this.i.push(...T); if (yuru) this.yuru.push([T[0], T[1], T[2], yuru], [T[3], T[4], T[5], yuru]);
  }
  ag(m, ad, golge = true) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.p.length), c = new Uint16Array(this.c.length); for (let i = 0; i < p.length; i++) p[i] = this.p[i] - this.o[i % 3]; for (let i = 0; i < c.length; i++) c[i] = Math.round(sik(this.c[i]) * 65535);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m); o.name = ad; o.position.set(...this.o); o.castShadow = golge; o.receiveShadow = true; return o;
  }
}
// yürünen üçgenler: (x, z) → en yüksek yüz. tur süzgeci: f(tur) (1: ön yamaç ve patika, 2: düzlük, 3: oda tabanı)
export function yuruKur(aglar) {
  const H = 6, K = new Map(), T = []; for (const g of aglar) for (const [a, b, c, t] of g.yuru) { const q = [a, b, c].flatMap((k) => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]]), D = (q[5] - q[8]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[2] - q[8]); if (Math.abs(D) < 1e-6) continue; const n = T.push([...q, D, t]) - 1;
    for (let i = Math.floor(Math.min(q[0], q[3], q[6]) / H); i <= Math.floor(Math.max(q[0], q[3], q[6]) / H); i++) for (let j = Math.floor(Math.min(q[2], q[5], q[8]) / H); j <= Math.floor(Math.max(q[2], q[5], q[8]) / H); j++) { const k = i * 65536 + j; if (!K.has(k)) K.set(k, []); K.get(k).push(n); } }
  return (x, z, f = null) => { let en = null; for (const n of K.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const q = T[n]; if (f && !f(q[10])) continue; const a = ((q[5] - q[8]) * (x - q[6]) + (q[6] - q[3]) * (z - q[8])) / q[9], b = ((q[8] - q[2]) * (x - q[6]) + (q[0] - q[6]) * (z - q[8])) / q[9], c = 1 - a - b; if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue; const y = a * q[1] + b * q[4] + c * q[7]; if (en === null || y > en) en = y; } return en; };
}

// kaya malzemesi: köşe rengi × fotoğraf dokusunun ayrıntısı (CC0, depoda duran saray_kaya), dik yüzde koyu dikey akıntı izleri; kar ve ıslaklık ortak koddan (karı araziyle aynı fotoğraf dokusundan: düz beyaz kar şelale örtüsünün kenarını bıçak gibi gösteriyordu)
let _kaya = null;
export function kayaMalzeme(mobil) {
  if (_kaya) return _kaya; const tek = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }, U = { uKayaFoto: { value: 0 } };
  const m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true, map: tek(255, 255, 255), ...(mobil ? {} : { normalMap: tek(128, 128, 255), normalScale: new THREE.Vector2(0.55, 0.55) }) }), [], { havaTur: 'genel', karFoto: true }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { eski(s, r); s.uniforms.uKayaFoto = U.uKayaFoto;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKayaFoto;')
      .replace('#include <map_fragment>', `{ vec3 kf = texture2D(map, vMapUv).rgb, kg = texture2D(map, vMapUv.yx * 0.171 + 0.37).rgb; const vec3 kp = vec3(0.3, 0.59, 0.11); float kl = dot(kf, kp) / 0.146, km = dot(kg, kp) / 0.146; vec3 kr = kf / vec3(0.211, 0.134, 0.075) / max(kl, 0.05); diffuseColor.rgb *= mix(vec3(1.0), clamp(pow(kl, 0.75) * pow(km, 0.55), 0.3, 1.9) * mix(vec3(1.0), kr, 0.2), uKayaFoto); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float leke = vColor.a, dik = 1.0 - smoothstep(0.30, 0.70, abs(vDkN.y)); vec2 ku = vMapUv * ${OLCEK.toFixed(1)};
          float a1 = dkN(vec2(ku.x * 0.34, ku.y * 0.030 + 7.0)), a2 = dkN(vec2(ku.x * 1.35 + 3.0, ku.y * 0.075)), a3 = dkN(ku * vec2(0.9, 1.7) + 11.0);
          float iz = smoothstep(0.47, 0.72, a1 * 0.62 + a2 * 0.38 + (leke - 0.5) * 0.22) * leke * dik;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.22 + vec3(0.010, 0.009, 0.009), iz * 0.62);
          float acik = smoothstep(0.66, 0.86, dkN(vec2(ku.x * 0.9 + 31.0, ku.y * 0.05 + 2.0))) * leke * dik; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.50, 0.38), acik * 0.28);
          diffuseColor.rgb *= 0.88 + 0.24 * a3;
          float yos = smoothstep(-0.004, 0.014, vColor.g - max(vColor.r, vColor.b)) * dik * smoothstep(0.35, 0.65, uHavaKar); if (yos > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.13, 0.16, 0.16), vec3(0.66, 0.75, 0.79), smoothstep(0.35, 0.65, dkN(vec2(ku.x * 2.6, ku.y * 0.12)))), yos * 0.9); }`); };
  m.customProgramCacheKey = () => 'diyadin-kaya-5' + anahtar.call(m); m.name = 'diyadin_kaya';
  m.userData.hazir = typeof document === 'undefined' ? Promise.resolve() : Promise.all([doku('saray_kaya_renk'), mobil ? null : doku('saray_kaya_normal', { renk: false })]).then(([a, b]) => { if (a) { m.map = a; U.uKayaFoto.value = 1; } if (b && m.normalMap) m.normalMap = b; });
  return (_kaya = m);
}

// iri taş: yüzleri kesik (düz kırık yüzeyli) yirmi yüzlü; ince: 80 üçgen
const YIRMI = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const L = Math.hypot(...v); return v.map((q) => q / L); }), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const V2 = V.map((v) => v), F2 = [], M = new Map(), or = (a, b) => { const k = a < b ? a * 100 + b : b * 100 + a; if (!M.has(k)) { const q = [0, 1, 2].map((e) => V[a][e] + V[b][e]), L = Math.hypot(...q); M.set(k, V2.push(q.map((e) => e / L)) - 1); } return M.get(k); }; for (const [a, b, c] of F) { const x = or(a, b), y = or(b, c), z = or(c, a); F2.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } return [[V, F], [V2, F2]]; })();
export function tasKoy(A, x, y, z, r, tohum, renk, { ince = false, basik = 0.78, uzun = 1 } = {}) {
  const q = rast(tohum), [V, F] = YIRMI[ince ? 1 : 0], a = q() * 6.28, ca = Math.cos(a), sa = Math.sin(a), K = Array.from({ length: ince ? 7 : 4 }, () => { const u = q() * 2 - 1, w = q() * 6.28, m = Math.sqrt(1 - u * u); return [m * Math.cos(w), u, m * Math.sin(w), 0.52 + 0.3 * q()]; }), Kv = [], sx = r * uzun * (0.9 + 0.35 * q()), sy = r * basik * (0.85 + 0.35 * q()), sz = r * (0.8 + 0.3 * q()), ton = 0.8 + 0.4 * q();
  for (const v of V) { let [vx, vy, vz] = v; const j = 0.9 + 0.22 * q(); vx *= j; vy *= j; vz *= j; for (const [kx, ky, kz, c] of K) { const t = vx * kx + vy * ky + vz * kz - c; if (t > 0) { vx -= t * kx; vy -= t * ky; vz -= t * kz; } } const X = vx * sx, Z = vz * sz, wx = x + X * ca - Z * sa, wz = z + X * sa + Z * ca; Kv.push([wx, y + vy * sy, wz, carp(renk(vy, gur(wx / 1.7 + tohum, wz / 1.7)), ton * (vy < -0.2 ? 0.62 : 1))]); }
  for (const f of F) { const [a, b, c] = f.map((i) => Kv[i]), nx = Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])), ny = Math.abs((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])), nz = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), [e, g] = ny >= nx && ny >= nz ? [0, 2] : nx > nz ? [2, 1] : [0, 1]; if (nx + ny + nz < 1e-7) continue; A.uc(...[a, b, c].map((p) => A.k(p[0], p[1], p[2], p[3], 0.25, p[e], p[g]))); }
}

// arazinin üstüne örtülen ağın köşe kotu: komşu köşeyle arasında tümsek varsa o kadar yukarıda
export const ortuY = (T, x, z, K) => { const t = T(x, z); let e = 0; for (const [a, b] of K) e = Math.max(e, T((x + a) / 2, (z + b) / 2) - (t + T(a, b)) / 2); return t + e; };
// Kaya duvarı: pano pano kırık yüzey. o: { s0, s1, genis: [en az, en çok], taban(s), boy(s), satir(H) → yükseklikler, ofs(s, h, H, po), renk(s, h, H, po, kenar) → [rgb, leke], pano: hazır panolar [{ a, b, goz: { satırNo: göz } }], sirt }
export function duvarKur(A, E, o) {
  const r = rast(o.tohum ?? 7), L = [], hazir = [...(o.pano ?? [])].sort((a, b) => a.a - b.a); let s = o.s0, no = 0;
  while (s < o.s1 - 0.05) { const h = hazir[0]; let w = ara(...o.genis, r()); const po = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, r()]; if (h && s >= h.a - 0.01) { L.push({ a: h.a, b: h.b, po, goz: h.goz, no: no++ }); s = h.b; hazir.shift(); continue; } const son = h ? h.a : o.s1; if (s + w > son - o.genis[0] * 0.6) w = son - s; L.push({ a: s, b: s + w, po, no: no++ }); s += w; }
  const kol = []; for (const p of L) { const g = p.b - p.a, e = p.goz ? 0.02 : Math.min(0.14, g * 0.07), c = o.catlak && !p.goz ? Math.min(o.catlak, g * 0.2) : 0; kol.push([p.a + e, p, 1]); if (c) kol.push([p.a + e + c, p, 0]); const ns = p.goz ? 1 : Math.max(1, Math.round((g - 2 * c) / (o.ara ?? o.genis[1] * 0.75))); for (let i = 1; i < ns; i++) kol.push([p.a + c + ((g - 2 * c) * (i + (p.po[3] - 0.5) * 0.4)) / ns, p, 0]); if (c) kol.push([p.b - e - c, p, 0]); kol.push([p.b - e, p, 1]); }
  let once = null; const gozler = [], ayak = [];
  for (const [ss, p, kenar] of kol) { const H = o.boy(ss), y0 = o.taban(ss), S = o.satir(H), ust = Math.max(0, H - 1) * 0 + p.po[3] * (o.sirt ?? 0.9) * sik(H / 8), K = []; ayak.push([ss, o.ofs(ss, 1.2, H, p.po, p)]);
    S.forEach((h, j) => { const son = j === S.length - 1, y = y0 + h + (son ? ust : 0), d = o.ofs(ss, h, H, p.po, p), [x, z] = E.at(ss, d), [c, l] = o.renk(ss, h, H, p.po, kenar, p); K.push(A.k(x, y, z, c, l, ss + d * 0.8, y)); });
    const son = o.ofs(ss, H, H, p.po, p), gr = 1.7 + (p.po[1] + 1) * (o.tepeEn ?? 0.35); for (const [d, y, yan] of [[son, y0 + H + ust], [son - gr, y0 + H + ust * (o.icYuk ?? 0.5)], [son - gr, y0 + H + ust * (o.icYuk ?? 0.5), 1], [son - gr - 0.4, y0 + H - 1.6, 1]]) { const [x, z] = E.at(ss, d), [c] = o.renk(ss, H, H, p.po, 0, p); K.push(A.k(x, y, z, o.tepeRenk ? o.tepeRenk(ss, d) : c, 0, yan ? ss : x, yan ? y : z)); }
    if (once) { const [, , nx, nz] = E.al(ss), q = once.K; for (let j = 0; j + 1 < K.length; j++) { if (j === S.length - 1 || j === S.length + 1) continue; const goz = p === once.p ? p.goz?.[j] : null; if (goz) gozler.push({ goz, k: [q[j], K[j], K[j + 1], q[j + 1]], n: [nx, nz], p }); else { A.uc(q[j], K[j], K[j + 1]); A.uc(q[j], K[j + 1], q[j + 1]); } } } once = { K, p }; }
  return { gozler, ayak, panolar: L };
}

// ================= MEYA: yer ve arazi =================
// yarın üst kenarı (uydudan, güneybatı ucundan doğuya) ve tepe kotu (yükselti verisinden, kenarın 10–15 m gerisi)
const KENAR = [[-10326, 6274], [-10332, 6230], [-10326, 6197], [-10324, 6169], [-10319, 6147], [-10306, 6121], [-10291, 6106], [-10279, 6090], [-10266, 6077], [-10244, 6065], [-10219, 6049], [-10197, 6040], [-10160, 6033], [-10122, 6027], [-10089, 6022], [-10042, 6024], [-10000, 6019], [-9981, 6007], [-9958, 5985], [-9900, 5932], [-9836, 5884], [-9764, 5866], [-9691, 5834], [-9636, 5826], [-9545, 5812], [-9480, 5762]];
const TEPE = [[0, 2168], [44, 2174], [78, 2177], [106, 2179], [129, 2181.5], [159, 2186], [180, 2189.5], [200, 2191.5], [217, 2192], [244, 2191.5], [298, 2190.5], [339, 2189.6], [376, 2189], [409, 2188.5], [456, 2186.5], [499, 2184.5], [553, 2184], [631, 2181.5], [713, 2179.5], [786, 2177.5], [867, 2175.5], [923, 2174], [1014, 2174], [1098, 2169]];
const BOY = [[0, 1.5], [25, 9], [60, 15], [106, 19], [159, 21.5], [217, 23], [339, 23], [409, 23.5], [456, 22.5], [519, 19.5], [600, 16], [713, 12.5], [867, 9.5], [1014, 7.5], [1070, 4.5], [1098, 1.2]];
export const YAR = egriKur(KENAR, { yumusat: 5 }); const SON = YAR.L;
const tepeY = (s) => tablo(TEPE, s), boyY = (s) => tablo(BOY, s), tabanY = (s) => tepeY(s) - boyY(s), sekiY = (s) => tabanY(s) - 1.35 * Math.min(1, boyY(s) / 12); // seki: duvarın önündeki dar düzlük, ağız eşiklerinden ~1,4 m aşağıda
const dalga = (s) => (gur(s / 17, 3.3) * 2 - 1) * 1.7 * yum(0, 60, s) * yum(0, 60, SON - s); // duvarın büyük girinti çıkıntısı
// odalar: [başlangıç, en, { satır: göz }]. Satır 1: yerden 0–2,6 m, 2: 2,6–5 m, 4: 6,4–9 m. göz: [ağız eni payı, alt, üst, köşelilik, derinlik, orta]
// Ölçü: filmin geniş karesinde yar ~23 m sayılınca küme 19–22 m; kemerli ağız 2,1 m, alçak geniş 3,4 × 1,7, üstteki niş 3,4 × 1,8, oval 2,5 × 1,1, tekiller 2,3–2,8 m. Üst uç (+%15) alındı.
const PANO = [ // batı ucundan doğuya (önden bakınca soldan sağa)
  [52, 3.2, { 1: [0.66, 0.03, 0.8, 3, 3] }], [176, 3.4, { 1: [0.66, 0.03, 0.86, 3.4, 3] }], [206, 3.6, { 1: [0.66, 0.03, 0.86, 2.6, 3.2] }], [213, 3.2, { 2: [0.66, 0.2, 0.86, 4, 2.4] }], [226, 4.2, { 1: 'oda2' }], [233, 3.4, { 1: [0.7, 0.05, 0.8, 2.4, 3] }], [262, 3.2, { 2: [0.64, 0.15, 0.82, 5, 2.4] }], [297, 3.6, { 1: [0.66, 0.03, 0.84, 3, 3.2] }],
  [330, 4, { 1: 'oda1' }], [335.6, 5.2, { 1: [0.76, 0.05, 0.76, 2.6, 3.6], 2: [0.38, 0.18, 0.9, 6, 2.8, 0.32] }], [340.8, 2.2, { 2: [0.6, 0.42, 0.9, 1.6, 2] }], [343, 5, { 1: [0.44, 0.25, 0.66, 2, 2.4, 0.36], 2: [0.8, 0.04, 0.92, 2.3, 2] }], [351.5, 3.8, { 2: [0.8, 0.3, 0.86, 2, 2.8] }], [357, 3.6, { 2: [0.8, 0.1, 0.84, 2.4, 0.9] }],
  [391, 3.4, { 1: [0.66, 0.05, 0.8, 3, 3] }], [398, 3.2, { 1: [0.66, 0.05, 0.8, 3, 2.6] }], [408, 4.6, { 4: [0.86, 0.08, 0.95, 9, 2.4] }], [433, 3.6, { 1: [0.68, 0.03, 0.86, 3, 3] }], [470, 3.2, { 2: [0.64, 0.15, 0.82, 3, 2.4] }]], PANO_MASA = [3, 10, 13, 15]; // telefonda çizilmeyenler
const ODA_S = [[322, 342], [220, 236]]; // girilen odaların arkası: arazi burada da alçalır
// şelale: kaya basamağının üst kenarı (uydudan ve fotoğraftan), güney kıyısının aşağı ucundan başlar, suyun başını dolanıp kuzey kıyısına geçer
const SU_UST = 2098.6, SU_ALT = 2093.6;
const SKENAR = [[-10946, 7839.5], [-10964, 7841.2], [-10980, 7841.4], [-10995, 7842.2], [-11003, 7844.6], [-11008.6, 7845.6], [-11012.4, 7842.4], [-11014.6, 7838], [-11015.4, 7831], [-11012, 7824], [-11005, 7819.5], [-10995, 7817]];
export const SAR = egriKur(SKENAR, { yumusat: 2 }); const SDUDAK = SAR.yakin(-11010.9, 7844.2).s, SDY = 3.1; // suyun döküldüğü yer ve yarı eni
const STEPE = [[0, 2095.2], [8, 2098], [18, 2100.6], [32, 2101.8], [50, 2101.2], [58, 2100.2], [SDUDAK - 4, 2099.4], [SDUDAK, 2099.2], [SDUDAK + 4.4, 2099.3], [SDUDAK + 14, 2099], [SDUDAK + 22, 2098], [SAR.L, 2095.6]];
const DERE_UST = [[-11010.9, 7844.2], [-11015, 7848.6], [-11028.6, 7862.9], [-11045.7, 7882.9], [-11065.7, 7904.3], [-11085, 7918]], DERE_ALT = [[-10985.7, 7836.4], [-10970, 7836.6], [-10957, 7834.4], [-10928.6, 7832.9], [-10900, 7824], [-10880, 7810]];
const GOLCUK = [[-11013.5, 7841], [-11009, 7846.5], [-11002, 7845], [-10990, 7843], [-10976, 7842.4], [-10976, 7834.6], [-10984, 7832.4], [-10990, 7828.6], [-10998, 7826.2], [-11006, 7826.8], [-11012.5, 7831]];

// arazi (20 m'lik düğümler) için hedef kot; araclar/ilce/diyadin/duz-meya.mjs çağırır. ham(x, z): düzeltilmemiş kot. Duvarın önündeki yüz ayağa iner, düzlük yerinde kalır; aradaki geçişi modülün düzlüğü örter
const onu = (x, z, f) => { for (let i = -1; i <= 1; i += 0.25) for (let j = -1; j <= 1; j += 0.25) if (f(x + i * 19.9, z + j * 19.9)) return true; return false; };
export const ARAZI = {
  kutular: [[-10460, 5700, -9420, 6400], [-11140, 7700, -10880, 7960]],
  kot(x, z, ham) {
    const h = ham(x, z);
    if (x > -10460 && x < -9420 && z > 5700 && z < 6400) {
      const { s, d } = YAR.yakin(x, z); if (d > 170 || d < -45) return h; if ((s <= 0.01 || s >= SON - 0.01) && Math.abs(d) > 12) return h;
      const oda = (q) => ODA_S.some(([a, b]) => q.s > a && q.s < b && q.d > -13); if (d > 0) return Math.min(h, sekiY(s) - 0.15 - 0.55 * Math.min(d, 36)); return onu(x, z, (a, b) => { const q = YAR.yakin(a, b); return q.d > -4.5 || oda(q); }) ? Math.min(h, sekiY(s) - 0.5) : h;
    }
    if (x > -11140 && x < -10880 && z > 7700 && z < 7960) { // yükselti verisinde vadi tabanı gerçek dereden ~12 m güneyde: alan kaydırılır
      const w = 12 * yum(140, 60, Math.hypot(x + 11000, z - 7838)), g = ham(x, z + w), { s, d } = SAR.yakin(x, z), uc = s <= 0.01 || s >= SAR.L - 0.01, on = (a, b) => { const q = SAR.yakin(a, b); return q.d > -1.6 && q.d < 40 && q.s > 0.01 && q.s < SAR.L - 0.01; };
      const du = cizgiye(x, z, DERE_UST), da = cizgiye(x, z, DERE_ALT); let y = g; if (d <= 0 && !uc && d > -60) y = Math.max(y, (du < 9 ? SU_UST - 0.55 : tablo(STEPE, s) - 0.5) + Math.max(0, -d - 24) * 0.05); if (du < 9 && d < 0) y = sik(y, SU_UST - 0.55, SU_UST + 0.3);
      if (da < 24) y = Math.min(y, ara(SU_ALT - 0.9, 2090.6, yum(-10985, -10925, x)) + Math.max(0, da - 7) * 0.42); if (!uc && onu(x, z, on)) y = Math.min(y, SU_ALT - 1); return ara(h, y, yum(130, 90, Math.hypot(x + 11000, z - 7838)));
    }
    return h;
  },
};

// ================= bitki konmayan yer =================
const kutuda = (x, z, k, p) => x > k[0] - p && x < k[2] + p && z > k[1] - p && z < k[3] + p;
export function meyaBos(x, z) {
  if (kutuda(x, z, YAR.kutu, 55)) { const { s, d } = YAR.yakin(x, z); if (d > -14 && d < 9 && s > 0.01 && s < SON - 0.01) return true; if (d > 0 && d < 30 && s > 60 && s < 600) return gur(x / 7, z / 7) > 0.35; return Math.min(cizgiye(x, z, PATIKA), cizgiye(x, z, PATIKA2)) < 1.6; }
  if (kutuda(x, z, SAR.kutu, 45)) { if (icinde(x, z, GOLCUK) || cizgiye(x, z, DERE_UST) < 5 || cizgiye(x, z, DERE_ALT) < 5) return true; const { s, d } = SAR.yakin(x, z); return Math.abs(d) < 4 && s > 0.01 && s < SAR.L - 0.01; }
  return false;
}
export const meyaVeri = () => 0; // köyün evleri ve yolları köy verisinden gelir; değiştirilecek kasaba verisi yok

// ================= duvarın görünüşü =================
const C = { tan: R('#d6b08e'), turuncu: R('#d0966c'), kizil: R('#b3724e'), griD: R('#9c9186'), koyu: R('#6c5f56'), soluk: R('#e2cbae'), tuf: R('#e6dcc8'), krem: R('#e0caa6'), okra: R('#c9a677'), gri: R('#bdb29e'), moloz: R('#a19a86'), molozY: R('#8f8d6c'), duz: R('#8b8069'), duzOt: R('#8f8455'), tas: R('#7b736a'), tasK: R('#a35f36'), tasA: R('#8f8a80'), yol: R('#b09a76'), is: R('#2b2420'), kara: R('#0c0907') };
const SATIR = (H) => [-3.2, 0, 2.6, 5, 6.4, 9].map((h) => h * Math.min(1, H / 12)).concat([0.38, 0.7, 1].map((t) => { const a = 9 * Math.min(1, H / 12); return a + (H - a) * t; }));
const SATIR_M = (H) => [-3.2, 0, 2.6, 5, 6.4, 9].map((h) => h * Math.min(1, H / 12)).concat([0.5, 1].map((t) => { const a = 9 * Math.min(1, H / 12); return a + (H - a) * t; }));
function yarOfs(s, h, H, po, p) {
  const k = Math.min(1, H / 12), g = h / k, b = dalga(s); if (g <= 5.05) return b - 1.25 * k + po[0] * (p?.goz ? 0.1 : 0.22) * k - (g > 4 ? 0.2 : 0);
  const cik = g < 6.5 ? (gur(s / 7.5, 4.4) - 0.6) * 0.9 : 0, kus = h < H * 0.62 ? 1 : 2; return b + cik + (po[kus] * 0.75 + (p?.goz ? 0 : 0.15) + (gur(s / 4.5, h / 6 + 3) - 0.5) * 0.7 * (p?.goz ? 0.3 : 1)) * k - 0.05 * (g - 6.4) - (kus === 2 ? 0.45 : 0) - (h > H * 0.9 ? 0.3 * po[3] : 0);
}
function yarRenk(s, h, H, po, kenar, p) {
  const k = Math.min(1, H / 12), g = h / k, n1 = gur(s / 19, h / 8 + 5), n2 = gur(s / 7 + 40, h / 13), t = h / H; let c, l;
  if (g <= 5.05) { c = kar2(C.krem, C.soluk, n1); c = kar2(c, C.tuf, 0.45 * (1 - g / 5)); c = kar2(c, C.tan, sik(0.2 + 0.75 * yum(0.3, 0.8, gur(s / 11 + 20, g / 3)) * (0.5 + g / 8))); c = kar2(c, C.gri, 0.5 * yum(0.55, 0.85, gur(s / 8 + 50, g / 4))); c = carp(c, 0.95 + po[1] * 0.05 - (g > 4 ? 0.14 + 0.16 * gur(s / 5, 7) : 0)); l = 0.3 + 0.4 * gur(s / 9, 1); }
  else { const n3 = gur(s / 16 + 70, h / 11 + 2); c = kar2(C.tan, C.turuncu, yum(0.35, 0.75, n1)); c = kar2(c, C.kizil, yum(0.62, 0.9, n2) * 0.6); c = kar2(c, C.soluk, yum(0.7, 1, po[2]) * 0.4); c = kar2(c, C.griD, yum(0.5, 0.72, n3 + (t > 0.62 ? 0.08 : -0.08)) * 0.6); c = kar2(c, C.koyu, yum(0.72, 1, t + (n2 - 0.5) * 0.35) * 0.65); c = carp(c, 1 + po[1] * 0.07); l = 0.4 + 0.6 * yum(0.3, 0.65, gur(s / 26 + 9, 2.1)); if (g < 6.6) c = carp(kar2(c, C.krem, 0.45 * gur(s / 6 + 3, 2)), 0.74 + 0.14 * gur(s / 7, 5)); if (p?.goz && g < 9.5) c = kar2(c, C.is, 0.3); }
  const kz = yum(560, 760, s); if (kz) c = kar2(c, carp(C.koyu, 1.5), kz * 0.45); // doğuya doğru griye döner (uydu)
  return [kenar && !p?.goz ? carp(c, 0.55) : c, l];
}

// oyma göz: düz duvar parçasının içinde yuvarlatılmış ağız, içeri kararan oyuk. Dönen: iç ağız halkası (oda bağlamak için)
const N8 = (mobil) => (mobil ? 8 : 16);
function agizCevre(g, n) { const [w, y0, y1, us, , o = 0.5] = g, a = w / 2, b = (y1 - y0) / 2, ic = [], dis = []; for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), L = 1 / Math.pow(Math.abs(c) ** us + Math.abs(q) ** us, 1 / us); let v = (y0 + y1) / 2 + q * L * b * (q < 0 ? 1.12 : 1); v = Math.max(y0, v); ic.push([o + c * L * a, v]); const m = 1 / Math.max(Math.abs(c), Math.abs(q)); dis.push([0.5 + (c * m) / 2, 0.5 + (q * m) / 2]); } return { ic, dis }; }
function gozCiz(A, { goz, k, n }, mobil, der, renk) {
  const P = (i) => [A.p[k[i] * 3], A.p[k[i] * 3 + 1], A.p[k[i] * 3 + 2]], [a, b, c, d] = [0, 1, 2, 3].map(P), nk = N8(mobil), { ic, dis } = agizCevre(goz, nk), bil = (u, v) => [0, 1, 2].map((e) => ara(ara(a[e], b[e], u), ara(d[e], c[e], u), v)), su = A.u[k[0] * 2] * OLCEK, eu = A.u[k[1] * 2] * OLCEK, nx = n[0], nz = n[1], yon = [nx, 0.1, nz];
  const koy = (L, r, l = 0.1) => L.map(([u, v]) => { const q = bil(u, v); return A.k(q[0], q[1], q[2], typeof r === 'function' ? r(v) : r, l, ara(su, eu, u), q[1]); }), isli = (v) => (v > 0.99 ? kar2(renk, C.is, 0.32) : renk), D = koy(dis, isli), I = koy(ic, (v) => kar2(carp(renk, v < goz[1] + 0.06 ? 0.95 : 0.6), C.is, yum(goz[1] + (goz[2] - goz[1]) * 0.25, goz[2], v) * 0.8)); for (let i = 0; i < nk; i++) { const j = (i + 1) % nk; A.dort(D[i], D[j], I[j], I[i], yon); const [ku, kv] = [0, 1].map((e) => [dis[i][e], dis[j][e]].find((v) => v < 1e-6 || v > 1 - 1e-6)); if (Math.abs(dis[i][0] - dis[j][0]) > 1e-6 && Math.abs(dis[i][1] - dis[j][1]) > 1e-6) { const [q] = koy([[ku, kv]], isli); A.dort(D[i], q, q, D[j], yon); } }
  // oyuk: iki kademe karanlık
  const mr = bil(goz[5] ?? 0.5, (goz[1] + goz[2]) / 2), halka = (dr, kk, r) => ic.map(([u, v]) => { const q = bil(u, v), x = mr[0] + (q[0] - mr[0]) * kk - nx * dr, z = mr[2] + (q[2] - mr[2]) * kk - nz * dr, y = v <= goz[1] + 0.02 ? q[1] : mr[1] + (q[1] - mr[1]) * kk; return A.k(x, y, z, r, 0, u * 3 + dr, y); });
  const birles = (X, Y) => { for (let i = 0; i < nk; i++) { const j = (i + 1) % nk, o = [0, 1, 2].map((e) => mr[e] - (A.p[X[i] * 3 + e] + A.p[X[j] * 3 + e]) / 2); A.dort(X[i], X[j], Y[j], Y[i], o); } };
  (A.agiz ??= []).push({ x: mr[0], y: mr[1], z: mr[2], n, en: goz[0] * Math.hypot(b[0] - a[0], b[2] - a[2]), boy: (goz[2] - goz[1]) * (d[1] - a[1]), alt: a[1] + goz[1] * (d[1] - a[1]) });
  if (der <= 0) return { ic: I, bil, mr, dis }; const X = halka(der * 0.3, 1.02, carp(renk, 0.17)), Y = halka(der, 0.94, C.kara); birles(I, X); birles(X, Y); const m = A.k(mr[0] - nx * der * 1.05, mr[1], mr[2] - nz * der * 1.05, carp(C.kara, 0.8), 0); for (let i = 0; i < nk; i++) A.dort(Y[i], Y[(i + 1) % nk], m, m, yon); return null;
}
// (ağzın üstü isli, eşiği aşınmış; içi hızla kararır)
// girilen oda: dar kapı → düz tavanlı oda, iki yanda seki, duvarlarda küçük nişler; oda1'in arkasında ikinci küçük oda. Dönen: çarpışma için serbest dikdörtgenler (yayanın yarıçapı 0,42 m: kapıda serbest en kapının kendisi, yoksa geçilecek yer yarım metreye iner)
function odaCiz(A, G, ad, mobil, renk) {
  const g = ad === 'oda1' ? [0.6, 0.05, 0.92, 2.8] : [0.54, 0.05, 0.9, 2.6], K = gozCiz(A, { ...G, goz: g }, mobil, 0, renk), nk = N8(mobil), [nx, nz] = G.n, tx = nz, tz = -nx, O = K.bil(0.5, 0), ty = O[1] + g[1] * (K.bil(0.5, 1)[1] - O[1]), Q = ad === 'oda1' ? { w: 5.2, a: 1.1, d: 5.3, h: 2.35, sol: -2.9 } : { w: 4, a: 1, d: 4.4, h: 2.2, sol: -2 }, P = (u, y, v) => [O[0] + tx * u - nx * v, ty + y, O[2] + tz * u - nz * v];
  // köşe sırası: u sağa (duvara önden bakınca doğu yönü ters olabilir) — yalnız iç ölçü; ton: kapıya uzaklıkla kararır
  const ton = (u, y, v) => 0.42 * Math.exp(-Math.max(0, v - 0.6) / 3) * (1 - 0.25 * Math.min(1, Math.abs(u) / 3)) + 0.07, ko = (u, y, v, t = 1, yat = 0) => { const p = P(u, y, v); return A.k(p[0], p[1], p[2], carp(renk, ton(u, y, v) * t), 0, yat ? u : u + v, yat ? v : y); }, dq = (a, b, c, d, dis, yr = 0, t = 1) => A.dort(...[a, b, c, d].map((q) => ko(...q, t, Math.abs(dis[1]) > 0.5)), dis, yr), Y = [0, 1, 0], yn = (u, y, v) => [tx * u - nx * v, y, tz * u - nz * v];
  const kutu = (u0, u1, v0, v1, H, kapi, arkaKapi) => { const m = (v0 + v1) / 2; for (const [p, q] of [[v0, m], [m, v1]]) { dq([u0, 0, p], [u1, 0, p], [u1, 0, q], [u0, 0, q], Y, 3, 0.9); dq([u0, H, p], [u1, H, p], [u1, H, q], [u0, H, q], [0, -1, 0], 0, 0.7); dq([u0, 0, p], [u0, H, p], [u0, H, q], [u0, 0, q], yn(1, 0, 0)); dq([u1, 0, p], [u1, H, p], [u1, H, q], [u1, 0, q], yn(-1, 0, 0)); }
    const del = (v, yon, D) => { if (!D) return dq([u0, 0, v], [u1, 0, v], [u1, H, v], [u0, H, v], yon); const [a, b, y] = D; dq([u0, 0, v], [a, 0, v], [a, H, v], [u0, H, v], yon); dq([b, 0, v], [u1, 0, v], [u1, H, v], [b, H, v], yon); dq([a, y, v], [b, y, v], [b, H, v], [a, H, v], yon); }; del(v0, yn(0, 0, 1), kapi); del(v1, yn(0, 0, -1), arkaKapi); };
  const seki = (u0, u1, v0, v1, H = 0.45) => { dq([u0, H, v0], [u1, H, v0], [u1, H, v1], [u0, H, v1], Y, 3, 1.15); const ic = Math.abs(u0) < Math.abs(u1) ? u0 : u1; dq([ic, 0, v0], [ic, H, v0], [ic, H, v1], [ic, 0, v1], yn(ic === u1 ? 1 : -1, 0, 0), 0, 0.8); dq([u0, 0, v0], [u1, 0, v0], [u1, H, v0], [u0, H, v0], yn(0, 0, -1), 0, 0.8); };
  const nis = (u, y, v, e, h, yan) => { const q = yan ? [[u, y, v - e], [u, y, v + e], [u, y + h, v + e], [u, y + h, v - e]] : [[u - e, y, v], [u + e, y, v], [u + e, y + h, v], [u - e, y + h, v]]; dq(...q, yan ? yn(-Math.sign(u), 0, 0) : yn(0, 0, -1), 0, 0.16); };
  const e = Q.sol, f = Q.sol + Q.w, kw = ad === 'oda1' ? 0.95 : 0.9, kh = 2.1, serbest = [[-kw + 0.03, kw - 0.03, -2.6, Q.a + 0.5], [e + 0.25, f - 0.25, Q.a + 0.25, Q.a + Q.d - 0.25]];
  // kapı boğazı: dış ağız halkasından odanın ön yüzündeki dikdörtgen kapıya
  { const yer = (u, v, s) => ko(s * (u - 0.5) * 2 * kw, v * kh, Q.a, 1), B1 = K.dis.map(([u, v]) => yer(u, v, 1)), uzk = (a, b) => Math.hypot(A.p[a * 3] - A.p[b * 3], A.p[a * 3 + 2] - A.p[b * 3 + 2]), sg = uzk(K.ic[0], B1[0]) > uzk(K.ic[0], B1[nk / 2 - 1]) ? -1 : 1, BB = sg > 0 ? B1 : K.dis.map(([u, v]) => yer(u, v, -1)), or = P(0, 1, Q.a / 2);
    for (let i = 0; i < nk; i++) { const j = (i + 1) % nk, o = [0, 1, 2].map((q) => or[q] - (A.p[K.ic[i] * 3 + q] + A.p[K.ic[j] * 3 + q]) / 2); A.dort(K.ic[i], K.ic[j], BB[j], BB[i], o); const a = K.dis[i], b = K.dis[j]; if (Math.abs(a[0] - b[0]) > 1e-6 && Math.abs(a[1] - b[1]) > 1e-6) { const q = yer(a[0] + b[0] > 1 ? 1 : 0, a[1] + b[1] > 1 ? 1 : 0, sg); A.dort(BB[i], q, q, BB[j], o); } } dq([-kw, 0.02, -0.5], [kw, 0.02, -0.5], [kw, 0.02, Q.a + 0.02], [-kw, 0.02, Q.a + 0.02], Y, 3, 1.3); }
  const ark = ad === 'oda1' ? [0.6, 1.6, 1.7] : null; kutu(e, f, Q.a, Q.a + Q.d, Q.h, [-kw, kw, kh], ark); seki(e, e + 0.75, Q.a + 0.6, Q.a + Q.d); seki(f - 0.75, f, Q.a + 0.6, Q.a + Q.d - (ark ? 1.2 : 0)); const z1 = Q.a + Q.d - 0.012; for (const u of ark ? [-2, -1.2, -0.4] : [-1.1, 0, 1.1]) nis(u, 1.1, z1, 0.17, 0.34); for (const v of [Q.a + 1.6, Q.a + 2.9]) { nis(e + 0.012, 1.05, v, 0.17, 0.34, true); nis(f - 0.012, 1.05, v, 0.17, 0.34, true); }
  if (ark) { const v1 = Q.a + Q.d, v2 = v1 + 0.5; dq([ark[0], 0.01, v1], [ark[1], 0.01, v1], [ark[1], 0.01, v2], [ark[0], 0.01, v2], Y, 3); for (const [u, s] of [[ark[0], 1], [ark[1], -1]]) dq([u, 0, v1], [u, ark[2], v1], [u, ark[2], v2], [u, 0, v2], yn(s, 0, 0)); dq([ark[0], ark[2], v1], [ark[1], ark[2], v1], [ark[1], ark[2], v2], [ark[0], ark[2], v2], [0, -1, 0]); kutu(-0.7, 2.4, v2, v2 + 3, 2, [ark[0], ark[1], ark[2]], null); seki(-0.7, 0, v2 + 0.3, v2 + 3, 0.4); for (const u of [0.4, 1.4]) nis(u, 1, v2 + 2.988, 0.17, 0.32); serbest.push([ark[0] + 0.03, ark[1] - 0.03, v1 - 0.4, v2 + 0.4], [-0.45, 2.15, v2 + 0.25, v2 + 2.75]); }
  return { O, tx, tz, nx, nz, serbest, kutu: [e - 0.4, f + 0.4, -0.6, ark ? 10.6 : 6.2], ty, ad };
}

// patika: çayırdaki izden odalara (uydudaki toprak izin ucu; yukarısı tahmin)
// odalara duvar dibinden taş toprak rampayla çıkılır: [rampa başı, sahanlık başı, sahanlık sonu]
const RAMPA = [[322.6, 329.9, 334.4], [238.4, 230.7, 225.9]], dibi = (s, e = 0.35) => YAR.at(s, dalga(s) + e);
const izle = (K) => egriKur(K, { yumusat: 2 }).P.filter((_, i, L) => i % 2 === 0 || i === L.length - 1);
const PATIKA = izle([[-10048, 6199], [-10072, 6176], [-10098, 6158], [-10113, 6138], [-10104, 6118], [-10122, 6101], [-10098, 6087], [-10126, 6074], [-10103, 6063], YAR.at(362, 26), YAR.at(340, 16), YAR.at(324, 9.5), YAR.at(315.5, 5), dibi(318.5, 1.6), dibi(322.6), dibi(327), dibi(332)]);
const PATIKA2 = izle([YAR.at(315.5, 5), YAR.at(306, 4), YAR.at(290, 3.4), YAR.at(268, 3.2), YAR.at(250, 3), dibi(243, 1.4), dibi(238.4), dibi(233), dibi(228.1)]);

// iri bloklar: çayırdakiler uydudan tek tek [x, z, yarıçap]
const BLOK = [[-10015, 6128, 5.2], [-10090, 6099, 4], [-10072, 6099, 3.2], [-10083, 6112, 2.8], [-10055, 6135, 3], [-10051, 6091, 3.6], [-10046, 6097, 2.6], [-10032, 6099, 2.4], [-10046, 6109, 2.6], [-10109, 6121, 2.6], [-10119, 6109, 2.6], [-10166, 6127, 4.4], [-10160, 6124, 3], [-10153, 6120, 2.6], [-10139, 6128, 3.4], [-10147, 6133, 2.6], [-10198, 6121, 2.4], [-10164, 6151, 3.2], [-10178, 6155, 2], [-10216, 6165, 3.4], [-10204, 6184, 2.8], [-10222, 6194, 2.2], [-10132, 6191, 4.2], [-10124, 6195, 2.6], [-10141, 6163, 2.6], [-10129, 6167, 2.6], [-10089, 6176, 2.8], [-10117, 6223, 2.6], [-10132, 6225, 3], [-10195, 6217, 3.4], [-10199, 6206, 3], [-10185, 6231, 2.8], [-10172, 6224, 2.2], [-10208, 6247, 3], [-10057, 6194, 2.6], [-10058, 6180, 1.8], [-10069, 6219, 3.4], [-10092, 6226, 3.4], [-10032, 6158, 3.4], [-10020, 6160, 3.2], [-9996, 6167, 2.8], [-9981, 6149, 2.6], [-9964, 6158, 3], [-9955, 6130, 2.6], [-10017, 6187, 3.4], [-10036, 6202, 2.4], [-10004, 6216, 2.8], [-9979, 6220, 2.8], [-9964, 6202, 3], [-10247, 6224, 2.6], [-10241, 6234, 2.4], [-10251, 6215, 2]];
const tasRenk = (vy, g) => kar2(kar2(C.tas, C.tasA, g), C.tasK, yum(0.5, 0.78, g + (vy > 0 ? 0.12 : 0)) * 0.85), bazaltRenk = (vy, g) => kar2(R('#5a514a'), R('#7f6a58'), g);

// ================= kurulum =================
export function meyaKur(zemin, { mobil = false, dizin = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'diyadin_meya'; const sayi = { cizim: 0, ucgen: 0 }, hazirMi = () => typeof zemin.izgara !== 'function' || zemin.izgara(-10100, 6100).dx === 20; let D = null, coz; const hazir = new Promise((r) => { coz = r; });
  const kur = () => { D = insa(zemin, mobil, dizin, grup, sayi); coz(kayaMalzeme(mobil).userData.hazir); }; if (hazirMi()) kur();
  return { grup, sayi, hazir, geceAyarla() {}, konum(px, pz) { if (!D) { if (!hazirMi()) return; kur(); } D.konum(px, pz); }, get ic() { return D; } };
}

function insa(zemin, mobil, dizin, grup, sayi) {
  const T = (x, z) => zemin.y(x, z), M = kayaMalzeme(mobil), A = new KayaAg(-10080, 2140, 6060), B = new KayaAg(-10000, 2110, 6130), F = new KayaAg(-11000, 2096, 7838), serbestOda = [], tas = [];
  // ---- 1. yar ----
  const pano = PANO.filter((_, i) => !mobil || !PANO_MASA.includes(i)).map(([a, w, g]) => ({ a, b: a + w, goz: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v])) }));
  const ortak = { taban: tabanY, boy: boyY, satir: mobil ? SATIR_M : SATIR, ofs: yarOfs, renk: yarRenk, sirt: 0.9, tepeRenk: (s, d) => kar2(C.koyu, C.duz, gur(s / 3, d)) };
  const W1 = duvarKur(A, YAR, { ...ortak, s0: 0, s1: 600, genis: mobil ? [7, 15] : [4.5, 13], ara: mobil ? 8 : 4.6, catlak: mobil ? 0 : 0.4, pano, tohum: 71 }), W2 = duvarKur(A, YAR, { ...ortak, s0: 600, s1: SON, genis: mobil ? [14, 26] : [7, 15], ara: mobil ? 14 : 7, tohum: 72 });
  for (const G of W1.gozler) { const ad = typeof G.goz === 'string' ? G.goz : null, rk = carp(kar2(C.krem, C.soluk, 0.4), 0.98); if (ad) serbestOda.push(odaCiz(A, G, ad, mobil, rk)); else gozCiz(A, { ...G, goz: G.goz }, mobil, G.goz[4], G.k && A.p[G.k[0] * 3 + 1] > tabanY(G.p.a) + 5.5 ? yarRenk(G.p.a, 7.5, 23, G.p.po, 0, G.p)[0] : rk); }
  // yüksekteki odanın altındaki ayak yerleri (iki sıra küçük oyuk)
  if (!mobil) { const p = PANO.find((q) => q[2][4]), sm = p[0] + p[1] / 2; for (let i = 0; i < 9; i++) for (const e of [-0.24, 0.24]) { const h = 0.7 + i * 0.62 + (e > 0 ? 0.3 : 0), s = sm + e, d = yarOfs(s, h, 23, [0, 0, 0, 0], { goz: 1 }) + 0.05 + (h > 5 ? 1.25 * yum(5, 6.4, h) : 0), y = tabanY(s) + h, k = [[-0.09, 0], [0.09, 0], [0.09, 0.15], [-0.09, 0.15]].map(([a, b]) => { const [x, z] = YAR.at(s + a, d); return A.k(x, y + b, z, C.kara, 0, s, y); }), n = YAR.al(s); A.dort(...k, [n[2], 0, n[3]]); } }
  // düzlük (yarın üstü): alçalan araziyi örter, geride araziye iner. Duvarın bloklu kenarı bunun üstüne taşar
  const GERI = [-1.6, -6, -13, -21, -30, -38, -46], tepeKot = (s, d, x, z, son, ds, d0, d1) => { if (son) return T(x, z) - 0.25; const t = ortuY(T, x, z, [YAR.at(s + ds, d), YAR.at(s - ds, d), YAR.at(s, d0), YAR.at(s, d1), YAR.at(s + ds, d1), YAR.at(s - ds, d0)]); const u = yum(4, 44, -d), [ax, az] = YAR.at(s, -46); return Math.max(t + 0.14, ara(tepeY(s) - 0.3 + (gur(s / 9, d / 6) - 0.5) * 0.5, T(ax, az), u)); };
  { let on = null; const adim = mobil ? 15 : 6.5; for (let s = 0; s <= SON + 0.01; s += SON / Math.round(SON / adim)) { const K = GERI.map((d0, j) => { const d = j ? d0 : dalga(s) - 1.6, [x, z] = YAR.at(s, d), y = tepeKot(s, d, x, z, j === GERI.length - 1, adim, GERI[j - 1] ?? d, GERI[j + 1] ?? d), ot = yum(6, 26, -d + gur(x / 6, z / 6) * 12); return A.k(x, y, z, carp(kar2(kar2(C.duz, C.koyu, 0.35 * gur(x / 4, z / 4)), C.duzOt, ot * 0.75), 0.9 + 0.2 * gur(x / 11, z / 11)), 0); }); if (on) for (let j = 0; j + 1 < K.length; j++) A.dort(on[j], K[j], K[j + 1], on[j + 1], [0, 1, 0], 2); on = K; } }
  // ---- 2. yarın önü: beyaz-krem yatay tüf tabakaları, üstünde moloz konileri; patika yakınında düz ----
  // önde dar seki, sonra göz hizasından dik (0,42'den) iniş: çayırdan bakınca ağızların eşiği görünür kalır
  const onTavan = (s, d) => sekiY(s) + 0.1 - Math.min(d, 2.5) * 0.12 - sik(d - 2.5, 0, 17.5) * 0.5 - Math.max(0, d - 20) * 0.42, ETEK = 54, KAT = 2.5, yolda = (x, z) => Math.min(cizgiye(x, z, PATIKA), cizgiye(x, z, PATIKA2));
  const etekKot = (s, d, x, z, ds = 0, dd = 0) => { const t = ds ? ortuY(T, x, z, [YAR.at(s + ds, d), YAR.at(s - ds, d), YAR.at(s, d + dd), YAR.at(s, d - dd), YAR.at(s + ds, d + dd), YAR.at(s - ds, d - dd)]) : T(x, z), q = t + (gur(s / 24, 1.7) - 0.5) * 2.4, uc = yum(40, 90, s) * yum(640, 560, s) * yum(2.2, 6, yolda(x, z)), fr = s / 27 + 0.35 * gur(s / 40, 9), koni = yum(13, 30, d) * yum(ETEK, ETEK - 9, d) * uc * Math.max(0, 1 - 2.3 * Math.abs(fr - Math.floor(fr) - 0.5)), m = yum(0.36, 0.6, gur(s / 21 + 3, d / 26) * 0.75 + gur(s / 7, d / 9) * 0.35) * yum(0, 5, d) * yum(34, 20, d) * uc * (1 - koni); return { t, m, q, koni, y: t + 0.14 + m * (Math.ceil(q / KAT) * KAT - q) * (mobil ? 0.45 : 0.85) + koni * 2.8 }; };
  { let on = null; const ad = mobil ? 13 : 5.5, SD = mobil ? [0, 0.4, 3, 8, 14, 20, 27, 35, 44, ETEK] : Array.from({ length: 26 }, (_, j) => j / 25 * (ETEK - 0.4) + 0.4), nd = SD.length - 1; for (let s = 30; s <= 650; s += ad) { const K = []; for (let j = 0; j <= nd; j++) { const d = j ? SD[j] : dalga(s) - 2.4, [x, z] = YAR.at(s, d), e = etekKot(s, Math.max(0, d), x, z, ad, mobil ? Math.max(4, (SD[j + 1] ?? d) - (SD[j] ?? 0), (SD[j] ?? 0) - (SD[j - 1] ?? 0)) : ETEK / nd), son = j === nd, uc = s <= 30.1 || s + ad > 650; let y = Math.max(e.t + 0.14, Math.min(e.y, onTavan(s, d))); if (!j) y = sekiY(s) + 0.08; else if (d < 4) y = Math.max(y, ara(sekiY(s) + 0.1, y, yum(1.5, 4, d))); if (son || (uc && j)) y = e.t - 0.4;
      // üst 25 m'de ince, soluk yatay tabakalar; aşağısı gri-yeşil moloz (film)
      const v = (((Math.ceil(e.q / 0.9) * 7919) % 97) + 97) % 97 / 97, tb = v < 0.4 ? C.tuf : v < 0.65 ? C.krem : v < 0.75 ? C.okra : v < 0.88 ? C.gri : C.soluk, ot = gur(x / 9, z / 9), ml = kar2(kar2(C.moloz, C.molozY, ot * 0.9), C.tas, gur(x / 2.3, z / 2.3) * 0.4), ak = yum(42, 24, d + (gur(s / 11, 3) - 0.5) * 16) * yum(0.2, 0.55, gur(s / 19 + 7, d / 12) + 0.22) * (1 - e.koni) + (d < 4 ? 0.4 : 0); K.push(A.k(x, y, z, carp(kar2(ml, tb, sik(ak)), 0.88 + 0.24 * gur(x / 3, z / 3)), 0)); }
    if (on) for (let j = 0; j < nd; j++) A.dort(on[j], K[j], K[j + 1], on[j + 1], [0, 1, 0], 1); on = K; } }
  // odalara çıkan rampalar: duvara yaslı, dışa eğimli dolgu
  for (const [s0, s1, s2] of RAMPA) { const n = mobil ? 5 : 9, yon = Math.sign(s2 - s0), L = Array.from({ length: n + 1 }, (_, i) => [ara(s0, s1, i / n), i / n]).concat([[ara(s1, s2, 0.5), 1], [s2, 1], ...(mobil ? [] : [[s2 + yon * 0.7, 0.62]]), [s2 + yon * 1.5, -0.12]]); let on = null; for (const [s, ust] of L) { const r = ara(-0.22, 1.51, ust), tb = sekiY(s) - 0.12, dd = dalga(s), g = mobil ? 0 : (gur(s * 1.3, 4) - 0.5) * 0.4, rr = Math.max(0, r);
      const K = [[dd - 1.75, r], [dd + 1.05 + g, r - 0.05], ...(mobil ? [] : [[dd + 1.2 + g + rr * (0.4 + 0.25 * gur(s * 0.9, 8)), r * 0.52 - 0.06]]), [dd + 1.35 + g + rr * (1 + 0.4 * gur(s * 0.7, 2)), null]].map(([q, y], j, M) => { const yan = j > 1, dip = (e) => Math.min(tb - 0.45, T(...YAR.at(s, e)) + 0.05); if (y === null) q += Math.min(1.1, 0.5 * (tb - 0.45 - dip(q))); const [x, z] = YAR.at(s, q), Y = y === null ? dip(q) : tb + y; return A.k(x, Y, z, carp(yan ? kar2(kar2(C.moloz, C.krem, 0.55 * gur(s * 1.1, j)), C.tas, 0.35 * gur(s * 2.3, j + 5)) : kar2(C.yol, C.krem, gur(s, j) * 0.6), 0.86 + 0.28 * gur(s * 2, j)), 0.1, s, yan ? q + tb + r - Y : q); });
      if (on) for (let j = 0; j + 1 < K.length; j++) A.dort(on[j], K[j], K[j + 1], on[j + 1], [0, 1, 0], 1); on = K; } }
  let yA = null; const onY = (x, z) => Math.max(T(x, z), yA(x, z) ?? 0);
  // eteğin altındaki soluk alçak bant (uyduda çayırın kuzey sınırı, filmde sağ altta): dikine oyulmuş yumuşak tüf, tepesini yer yer moloz örtmüş
  { const E2 = egriKur([[-10122, 6071], [-10098, 6067], [-10072, 6071], [-10044, 6078], [-10012, 6088], [-9984, 6089], [-9958, 6080]]), h2 = (s) => 3.9 * yum(0, 26, s) * yum(0, 30, E2.L - s) * sik(0.35 + 1.25 * gur(s / 13, 6.6) - 0.5 * gur(s / 4, 2.2)) * yum(4, 9, yolda(...E2.at(s, 0))), oyuk = (s) => { const f = s / 3.3 + 1.3 * gur(s / 6, 5.5); return Math.abs(2 * (f - Math.floor(f)) - 1) ** 1.6; }; let on = null; const L = []; for (let s = 2; s < E2.L - 2; s += mobil ? 5.5 : 0.95 + 0.9 * gur(s * 1.7, 8)) L.push(s);
    for (const s of L) { const H = h2(s), o = oyuk(s), dal = (gur(s / 17, 3.1) - 0.5) * 5, r = [[1.6, -0.6], [0.55, 0.3], [0.2, 0.72], [-0.75, 1]].map(([d, h]) => [dal + d * (0.4 + 0.25 * H) + o * 1.15 * (1 - 0.55 * Math.max(0, h)), h]), tb = Math.min(...[0, 2].map((d) => T(...E2.at(s, dal + d)))); const K = r.map(([d, h], j) => { const [x, z] = E2.at(s, d); return A.k(x, h < 0 ? tb - 0.5 : tb + H * h * (0.94 + 0.12 * gur(s, j)) - 0.1, z, carp(kar2(kar2(C.krem, C.gri, gur(s / 5, h * 2)), C.moloz, h > 0.9 ? 0.6 : h < 0 ? 0.5 : 0), 0.52 + 0.46 * o + 0.1 * gur(s * 2, j)), 0.25, s + d, tb + H * h); }); for (const g of [3.4, 7.5]) { const [x, z] = E2.at(s, dal - g), t = T(x, z); K.push(A.k(x, g > 5 ? t - 0.3 : Math.max(t + 0.1, tb + H * 0.93), z, carp(C.moloz, 0.9 + 0.2 * gur(x / 3, z / 3)), 0)); }
      if (on) for (let j = 0; j + 1 < K.length; j++) { A.uc(on[j], K[j], K[j + 1]); A.uc(on[j], K[j + 1], on[j + 1]); A.yuru.push([on[j], K[j], K[j + 1], 1], [on[j], K[j + 1], on[j + 1], 1]); } on = K; } }
  // patika
  yA = yuruKur([A]);
  for (const P of [PATIKA, PATIKA2]) { let on = null; P.forEach((p, i) => { if (mobil && i % 2 && i < P.length - 1) return; const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, K = [-1, -0.45, 0.45, 1].map((e, j) => { const x = p[0] + nx * e * 0.75, z = p[1] + nz * e * 0.75; return A.k(x, onY(x, z) + (j === 1 || j === 2 ? 0.07 : -0.1), z, carp(C.yol, 0.9 + 0.25 * gur(x, z)), 0); }); if (on) for (let j = 0; j < 3; j++) A.dort(on[j], K[j], K[j + 1], on[j + 1], [0, 1, 0], 1); on = K; }); }
  // ---- 3. bloklar ----
  const koy = (x, z, r, i, ince, o) => { if (yolda(x, z) < r + 1.1) return; { const q = YAR.yakin(x, z); if (q.d > 0 && q.d < 7 + r * 2 && A.agiz.some((g) => Math.hypot(g.x - x, g.z - z) < q.d + 3 + r)) return; } // ağzın önü açık kalsın
    let y = onY(x, z); for (let a = 0; a < 6; a++) y = Math.min(y, onY(x + Math.cos(a * 1.05) * r * 0.6, z + Math.sin(a * 1.05) * r * 0.6) + r * 0.06); tasKoy(B, x, y + r * 0.24, z, r, i * 37 + 11, tasRenk, { ince: ince && r > 2.2, ...o }); if (r > 0.55) tas.push([x, z, r * (r > 1.1 ? 0.92 : 0.75)]); };
  BLOK.forEach(([x, z, r], i) => { if (!mobil || r > 2.5) koy(x, z, r, i, !mobil, { basik: 0.8 }); });
  { const q = rast(905), n = mobil ? 20 : 185; for (let i = 0, k = 0; k < n && i < n * 6; i++) { const alan = q(), s = alan < 0.62 ? ara(362, 545, q()) : alan < 0.86 ? ara(120, 345, q()) : ara(545, 1040, q()), d = 2.5 + (alan < 0.62 ? 48 : 62) * q() ** 1.35, [x, z] = YAR.at(s, d); if (gur(s / 13 + 5, d / 17) < (alan < 0.62 ? 0.34 : 0.52)) continue; koy(x, z, (mobil ? 1.2 : 0.6) + (alan < 0.62 ? 2.9 : 2) * q() ** 2.6, 1000 + i, false, {}); k++; } }
  { const q = rast(906), n = mobil ? 14 : 70; for (let i = 0; i < n; i++) { const b = BLOK[Math.floor(q() * BLOK.length)], a = q() * 6.28, u = b[2] + 1 + q() * 9; koy(b[0] + Math.cos(a) * u, b[1] + Math.sin(a) * u, 0.5 + 1.1 * q() ** 2, 3000 + i, false, {}); } }

  // ---- 4. şelale ----
  const SU = selaleCiz(F, T, mobil, tas);
  grup.add(A.ag(M, 'meya_yar', !mobil), B.ag(M, 'meya_bloklar', !mobil), F.ag(M, 'meya_selale_kaya', !mobil), SU); const yar = grup.children.slice(0, 2), sel = grup.children.slice(2);
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; }); sayi.cizim = grup.children.length; sayi.ucgen = Math.round(grup.children.reduce((t, o) => t + o.geometry.index.count / 3, 0));

  // ---- yürünen yüzey ve çarpışma ----
  const yuruY = yuruKur([A, F]), K1 = YAR.kutu.map((v, i) => v + (i < 2 ? -70 : 70)), K2 = SAR.kutu.map((v, i) => v + (i < 2 ? -60 : 60)); let alt = true, ox = 1e9, oz = 1e9;
  const ay = [...W1.ayak, ...W2.ayak], ayakD = (s) => { let a = 0, b = ay.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (ay[m][0] < s) a = m; else b = m; } return ara(ay[a][1], ay[b][1], sik((s - ay[a][0]) / (ay[b][0] - ay[a][0] || 1))); };
  const yerel = (o, x, z) => [(x - o.O[0]) * o.tx + (z - o.O[2]) * o.tz, -((x - o.O[0]) * o.nx + (z - o.O[2]) * o.nz)], odada = (x, z) => serbestOda.find((o) => { const [u, v] = yerel(o, x, z); return u > o.kutu[0] && u < o.kutu[1] && v > o.kutu[2] && v < o.kutu[3]; }) ?? null, serbest = (o, x, z) => { const [u, v] = yerel(o, x, z); return o.serbest.some(([a, b, c, d]) => u > a && u < b && v > c && v < d); };
  const konum = (x, z) => { const y1 = Math.hypot(x + 10000, z - 6060), y2 = Math.hypot(x + 11000, z - 7838), a = y1 < (mobil ? 1650 : 3000), b = y2 < (mobil ? 600 : 1300); for (const o of yar) o.visible = a; for (const o of sel) o.visible = b; if (y1 > 900) { ox = x; oz = z; return; } const atla = Math.hypot(x - ox, z - oz) > 25; ox = x; oz = z; const { s, d } = YAR.yakin(x, z); if (atla || !odada(x, z)) alt = d > dalga(s) - 1; if (zemin.yuzeyY !== sarY && zemin.yuzeyY) sar(); };
  // köy dünyası sonradan kurulup yuzeyY'yi değiştirirse yeniden sarılır; başka modül üste sardıysa zincirde olup olmadığımıza sınama noktasıyla bakılır
  const SINA = YAR.at(300, -3); let sarY = null; const y1 = (x, z) => { if (kutuda(x, z, K1, 0)) return alt && (odada(x, z) || kati(x, z)) ? yuruY(x, z, (t) => t !== 2) : yuruY(x, z, alt ? null : (t) => t !== 3); return kutuda(x, z, K2, 0) ? yuruY(x, z) : null; };
  const sar = () => { if (sarY) { const e = alt; alt = false; const v = zemin.yuzeyY(...SINA), b = y1(...SINA); alt = e; if (Math.abs(v - b) < 0.5) return; } for (const ad of ['yuzeyY', 'gorunurY']) { const eski = zemin[ad]; if (!eski) continue; const f = (x, z, ...k) => { const e = eski.call(zemin, x, z, ...k), y = y1(x, z); return y === null ? e : Math.max(e, y); }; zemin[ad] = f; if (ad === 'yuzeyY') sarY = f; } }; if (zemin.yuzeyY) sar();
  const kati = (x, z) => {
    if (kutuda(x, z, K1, 0)) { const { s, d } = YAR.yakin(x, z); if (s > 0.01 && s < SON - 0.01 && boyY(s) > 2.5) { const f = ayakD(s); if (alt) { if (d < f + 0.35 && d > f - 14) { const o = odada(x, z); if (!o || !serbest(o, x, z)) return true; } } else if (d > f - 1.4 && d < f + 0.6) return true; } }
    else if (kutuda(x, z, K2, 0)) { const { s, d } = SAR.yakin(x, z); if (s > 6 && s < SAR.L - 8 && Math.abs(d) < 0.7) return true; } else return false;
    for (const i of kova.get(Math.floor(x / 12) * 65536 + Math.floor(z / 12)) ?? []) if (Math.hypot(tas[i][0] - x, tas[i][1] - z) < tas[i][2]) return true; return false;
  };
  const kova = new Map(); tas.forEach(([x, z, r], i) => { for (let a = Math.floor((x - r) / 12); a <= Math.floor((x + r) / 12); a++) for (let b = Math.floor((z - r) / 12); b <= Math.floor((z + r) / 12); b++) { const k = a * 65536 + b; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } });
  katiBagla(zemin, dizin, kati, (x, z) => alt && !!odada(x, z));
  return { konum, yuruY, kati, tas, agiz: A.agiz, oda: serbestOda, ayakD, yuzey: y1, altta: (v) => { if (v !== undefined) alt = v; return alt; } };
}
// çarpışmayı oyuna verir: araçlar zemin.engelMi, yaya bina dizini üzerinden. icerde: kamera kaya içinden geçmesin
export function katiBagla(zemin, dizin, kati, icerde = null) {
  if (dizin?.icinde) {
    const { icinde: eI, enYakinKenar: eK, kesisim: eS } = dizin; dizin.icinde = (x, z, ...k) => kati(x, z) || eI.call(dizin, x, z, ...k);
    const R = 0.42, dolu = (x, z) => kati(x, z) || kati(x + R, z) || kati(x - R, z) || kati(x, z + R) || kati(x, z - R); // yayanın sorduğu beş nokta (kipler/yaya.js)
    if (eK) dizin.enYakinKenar = (x, z, r = 6) => { if (kati(x, z)) for (let m = 0.15; m <= 1.6; m += 0.15) for (let a = 0; a < 12; a++) { const c = Math.cos((a * Math.PI) / 6), q = Math.sin((a * Math.PI) / 6); if (!kati(x + c * m, z + q * m)) return { mesafe: m, nx: c, nz: q, px: x + c * m, pz: z + q * m }; }
      else if (dolu(x, z)) for (const m of [0.03, 0.06, 0.1, 0.16, 0.24, 0.34, 0.45]) { let ax = 0, az = 0; for (let a = 0; a < 24; a++) { const c = Math.cos((a * Math.PI) / 12), q = Math.sin((a * Math.PI) / 12); if (!dolu(x + c * m, z + q * m)) { ax += c; az += q; } } const l = Math.hypot(ax, az); if (l > 0.1) return { mesafe: m, nx: ax / l, nz: az / l, px: x, pz: z }; } // omzu kayaya değen yaya duvar boyunca kayar
      return eK.call(dizin, x, z, r); };
    if (eS && icerde) dizin.kesisim = (ax, az, bx, bz) => { const t = eS.call(dizin, ax, az, bx, bz); if (!icerde(ax, az)) return t; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2); for (let i = 1; i <= n; i++) if (kati(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return Math.min(t ?? 1, Math.max(0.02, (i - 1) / n)); return t; };
  } else { const e = zemin.engelMi; zemin.engelMi = (x, z, ...k) => kati(x, z) || (e ? !!e.call(zemin, x, z, ...k) : false); }
}

// ================= şelale =================
const B_ = { bazalt: R('#6f5c4e'), kahve: R('#8d6547'), koyu: R('#37312d'), yosun: R('#4d6a24'), ot: R('#6d7446'), kuru: R('#948a66'), toprak: R('#7a6a55'), cakil: R('#6a6259') };
function selaleCiz(F, T, mobil, tas) {
  const tepe = (s) => tablo(STEPE, s), sLip = (s) => Math.abs(s - SDUDAK), dip = SU_ALT - 1.2, lipte = (s) => yum(SDY + 0.7, SDY - 0.1, sLip(s));
  const ust = (s) => ara(tepe(s), SU_UST - 0.22, lipte(s));
  duvarKur(F, SAR, { s0: 0, s1: SAR.L, genis: mobil ? [2.2, 4] : [0.9, 2.1], ara: 9, catlak: mobil ? 0 : 0.14, taban: () => dip, boy: (s) => ust(s) - dip, satir: (H) => (mobil ? [-0.8, 1.2, H * 0.6, H] : [-0.8, 1.1, H * 0.4, H * 0.7, H]), sirt: 0.55, tohum: 31,
    ofs: (s, h, H, po) => { const l = lipte(s); return (gur(s / 6, 8) - 0.5) * 1.3 * (1 - l) + po[h < H * 0.55 ? 0 : 1] * (0.34 - 0.2 * l) - 0.05 * h + (h < 1.3 ? 0.25 : 0); },
    renk: (s, h, H, po, k) => { const y = dip + h; let c = kar2(B_.bazalt, B_.kahve, yum(0.35, 0.75, gur(s / 5, h / 3))); c = kar2(c, B_.koyu, yum(1.6, 0.5, y - SU_ALT) * 0.75 + 0.2 * po[3]); const m = yum(6.5, 3.4, sLip(s)); c = kar2(c, B_.koyu, m * 0.6); if (sLip(s) > SDY && sLip(s) < 6.4 && po[2] > 0.1) c = kar2(c, B_.yosun, 0.65); if (h > H - 0.1) c = kar2(c, C.tasA, 0.35); return [carp(c, (k ? 0.6 : 1) + po[1] * 0.12), 0.35]; },
    tepeRenk: (s, d) => (sLip(s) < SDY + 0.5 ? B_.koyu : kar2(C.tasA, B_.ot, gur(s / 2, d) * 0.8)) });
  // çevredeki arazinin rengi (oyunun üslubundan): örtünün kenarı yama gibi durmasın
  const _r = new THREE.Color(), yer = (x, z) => { if (!AYAR.araziRengi) return B_.kuru; const e = 9, gx = (T(x + e, z) - T(x - e, z)) / (2 * e), gz = (T(x, z + e) - T(x, z - e)) / (2 * e), tan = Math.min(0.5, Math.hypot(gx, gz)); AYAR.araziRengi(T(x, z), tan, 0.5, _r, 30, { kuzey: 0, cukur: 0 }); return [_r.r, _r.g, _r.b]; };
  // yarın üstü: dere yatağı ve otlu kıyılar; geride araziye karışır
  { const GERI = [-1.3, -3.5, -7, -12, -17.5, -24, -31.5, -40], L = []; for (let s = 0; s < SAR.L;) { L.push(s); s += sLip(s) < 9 ? (mobil ? 1.6 : 0.9) : mobil ? 5 : 2.6; } L.push(SAR.L); let on = null; const uclar = [];
    for (const s of L) { const N = [], K = GERI.map((d, j) => { const [x, z] = SAR.at(s, d), t = j ? ortuY(T, x, z, [SAR.at(s, GERI[j - 1]), SAR.at(s, GERI[j + 1] ?? d), SAR.at(s + 2.6, d), SAR.at(s - 2.6, d)]) : T(x, z), du = cizgiye(x, z, DERE_UST), y0 = Math.min(ust(s) + lipte(s) * 0, 1e9), [ax, az] = SAR.at(s, -40); let y = ara(ust(s) - 0.12 + (gur(x / 3, z / 3) - 0.5) * 0.3, T(ax, az), yum(3, 40, -d)); y = Math.max(y, t + (j > 2 ? 0.3 : 0.12)); const kanal = yum(5.2, 2.9, du), yat = SU_UST - 0.3 + Math.max(0, -d - 4) * 0.012; if (kanal > 0) y = Math.max(t + 0.1, ara(y, yat, kanal)); if (du >= 5.2 && du < 9) y = Math.max(y, SU_UST + 0.25); if (j === GERI.length - 1) y = t - 0.3;
        const g = gur(x / 5, z / 5), c0 = kanal > 0.6 ? B_.cakil : kar2(kar2(B_.ot, B_.kuru, g), B_.toprak, yum(8, 4, du) * 0.7 + (d > -3 ? 0.35 : 0)), kr = (1 - kanal) * sik(Math.max(yum(7, 26, -d), yum(16, 2, s), yum(SAR.L - 16, SAR.L - 2, s)) * 1.3 + (gur(x / 6, z / 6) - 0.5) * 0.5), c = kr > 0 ? kar2(c0, yer(x, z), kr) : c0; N.push([x, y, z]); return F.k(x, y, z, carp(c, 0.85 + 0.3 * gur(x / 1.3, z / 1.3)), 0); }); if (!s || s === SAR.L) uclar.push([K, N, s ? 1 : -1]); if (on) for (let j = 0; j + 1 < K.length; j++) F.dort(on[j], K[j], K[j + 1], on[j + 1], [0, 1, 0], 2); on = K; }
    // iki uçta arazi 3–9 m aşağıda kalıyor: örtü orada havada bitmesin, yamaç olup araziye insin
    for (const [K, N, yon] of uclar) { const s = yon > 0 ? SAR.L : 0, [ax, az] = SAR.at(s, 0), [bx, bz] = SAR.at(s - yon * 2, 0), l = Math.hypot(ax - bx, az - bz) || 1, tx = (ax - bx) / l, tz = (az - bz) / l, [ox, oz] = SAR.at(s, 0.7), on0 = F.k(ox, T(ox, oz) - 0.4, oz, yer(ox, oz), 0); let on = [on0, ...K];
      for (const e of mobil ? [8, 18] : [4, 9, 14, 20]) { const M = [[ox, T(ox, oz) - 0.4, oz], ...N].map(([x, y, z]) => { const X = x + tx * e, Z = z + tz * e, t = T(X, Z), u = yum(0, 20, e), q = e > 17 ? t - 0.4 : cizgiye(X, Z, DERE_ALT) < 5 ? Math.min(y, t - 0.3) : Math.max(t - 0.4, ara(y, t - 0.4, u) + (gur(X / 3, Z / 3) - 0.5) * 0.3); return F.k(X, q, Z, carp(yer(X, Z), 0.88 + 0.24 * gur(X / 1.3, Z / 1.3)), 0); }); for (let j = 0; j + 1 < M.length; j++) F.dort(on[j], M[j], M[j + 1], on[j + 1], [0, 1, 0], 2); on = M; } } }
  // gölcüğün dibi ve kuzey kıyısı: ot, çakıl, moloz (kare ağ; duvarın arkasına geçmez)
  const kiyiY = (x, z) => { const ic = icinde(x, z, GOLCUK), g = cizgiye(x, z, [...GOLCUK, GOLCUK[0]]), da = cizgiye(x, z, DERE_ALT), su = ara(SU_ALT, 2091.5, yum(-10980, -10925, x)), u = Math.min(ic ? -g : g, x > -10984 ? da - 3.4 : 1e9); return u < 0 ? su - 0.15 + Math.max(-0.75, u * 0.35) : su - 0.12 + u * 0.34 - Math.max(0, u - 9) * 0.05; };
  { const h = mobil ? 3.8 : 2, x0 = -11020, x1 = -10936, z0 = 7806, z1 = 7846, nx = Math.round((x1 - x0) / h), nz = Math.round((z1 - z0) / h), no = new Map(), kose = (i, j) => { const k = i * 1000 + j; if (no.has(k)) return no.get(k); const x = x0 + (i / nx) * (x1 - x0), z = z0 + (j / nz) * (z1 - z0), q = SAR.yakin(x, z), t = Math.max(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(([a, b]) => T(x + a * h * 0.6, z + b * h * 0.6))), ken = Math.min(x1 - x, z - z0) / 6; let y = Math.max(t + 0.1, kiyiY(x, z) + (gur(x / 2.2, z / 2.2) - 0.5) * 0.35); if (ken < 1) y = ara(t - 0.25, y, sik(ken)); const yuk = y - SU_ALT, g = gur(x / 4, z / 4); const c = yuk < 0.15 ? B_.cakil : kar2(kar2(B_.cakil, B_.ot, yum(0.15, 0.7, yuk)), kar2(B_.kuru, B_.toprak, g), yum(1.2, 4, yuk + g)); const kr = sik(Math.max(yum(1.6, 4.5, yuk), yum(2.2, 0.6, ken)) * 1.2 + (g - 0.5) * 0.4) * (yuk > 0.3 ? 1 : 0); const v = q.d < -1.15 * h && q.s > 0.5 && q.s < SAR.L - 0.5 ? -1 : F.k(x, y, z, carp(kr > 0 ? kar2(c, yer(x, z), kr) : c, 0.82 + 0.34 * gur(x / 1.1, z / 1.1)), 0); no.set(k, v); return v; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [kose(i, j), kose(i + 1, j), kose(i + 1, j + 1), kose(i, j + 1)]; if (q.every((v) => v >= 0)) F.dort(...q, [0, 1, 0], 1); } }
  // dökülmüş bloklar: ağızdaki çavlan, kuzey kıyısı, üstteki dere
  { const L = [[-10979, 7838.4, 1.3], [-10977.4, 7836.2, 0.8], [-10980.5, 7835, 0.7], [-10975, 7839.6, 0.7], [-10987, 7830.4, 0.9], [-10993, 7826.4, 0.8], [-11001, 7824.6, 0.9], [-11007.5, 7825.6, 0.7], [-10970, 7831.6, 1.1], [-11022, 7853.2, 0.45], [-11026.5, 7862, 0.5]], q = rast(77), n = mobil ? 10 : 58; for (let i = 0; i < n; i++) { const s = SAR.L - q() * 24, d = 1 + 13 * q(), [x, z] = SAR.at(s, d); if (!icinde(x, z, GOLCUK)) L.push([x, z, 0.3 + 0.75 * q() ** 2]); }
    L.forEach(([x, z, r], i) => { const t = SAR.yakin(x, z).d < 0 ? SU_UST - 0.3 : Math.max(T(x, z), kiyiY(x, z)); tasKoy(F, x, t + r * 0.25, z, r, 7000 + i * 13, bazaltRenk, { ince: !mobil && r > 1.05 }); if (r > 0.75) tas.push([x, z, r * 0.9]); }); }
  // ---- su: tek ağ. aSu: x tür (0 düz su, 1 dökülen, 2 serpinti), y en (0..1), z boy ----
  const P = [], S = [], I = [], k = (x, y, z, a, b, c) => { P.push(x - F.o[0], y - F.o[1], z - F.o[2]); S.push(a, b, c); return P.length / 3 - 1; }, dort = (a, b, c, d) => I.push(a, b, c, a, c, d);
  for (const [a, b, c] of [THREE.ShapeUtils.triangulateShape(GOLCUK.map((p) => new THREE.Vector2(...p)), [])].flat()) { const q = [a, b, c].map((i) => k(GOLCUK[i][0], SU_ALT, GOLCUK[i][1], 0, 0.5, 0)); I.push(q[0], q[1], q[2]); }
  const serit = (E, g0, g1, yF) => { let on = null; const n = Math.ceil(E.L / 3); for (let i = 0; i <= n; i++) { const s = (E.L * i) / n, w = ara(g0, g1, i / n), q = [-1, 1].map((e) => { const [x, z] = E.at(s, e * w); return k(x, yF(s, x, z), z, 0, (e + 1) / 2, s); }); if (on) dort(on[0], q[0], q[1], on[1]); on = q; } };
  serit(egriKur(DERE_UST.slice(0, 5).reverse()), 1.1, 3.6, (s, x, z) => { const d = Math.hypot(x + 11010.9, z - 7844.2); return Math.max(SU_UST + Math.max(0, d - 4) * 0.012, d > 26 ? T(x, z) + 0.12 : 0); }); serit(egriKur([[-10977, 7838], ...DERE_ALT.slice(2, 4)]), 3.7, 2.4, (s, x) => ara(SU_ALT - 0.02, 2091.55, yum(-10978, -10925, x)));
  { const nu = mobil ? 4 : 8, nv = mobil ? 5 : 9; for (const [kat, en, on] of mobil ? [[0, 1, 0]] : [[0, 1, 0], [1, 0.72, 0.3]]) { let onceki = null; for (let j = 0; j <= nv; j++) { const t = j / nv, y = SU_UST + 0.02 - (SU_UST - SU_ALT) * t * t, d = -0.7 + 0.75 * sik(j) + 1.35 * t + on * t, q = []; for (let i = 0; i <= nu; i++) { const u = i / nu, s = SDUDAK + (u - 0.5) * 2 * SDY * en * (1 + 0.14 * t), [x, z] = SAR.at(s, d + (gur(i * 1.7, kat * 5 + 2) - 0.5) * 0.35 * t); q.push(k(x, y, z, 1, u + kat * 7, t)); } if (onceki) for (let i = 0; i < nu; i++) dort(onceki[i], onceki[i + 1], q[i + 1], q[i]); onceki = q; } } }
  { const [cx, cz, nx, nz] = SAR.al(SDUDAK), tx = nz, tz = -nx; for (const [d, w, h, e] of mobil ? [[1.9, 4.2, 1.6, 0]] : [[1.5, 3.8, 1.5, -0.3], [2.4, 4.6, 1.9, 0.4]]) { const x = cx + nx * d + tx * e, z = cz + nz * d + tz * e; dort(k(x - tx * w, SU_ALT, z - tz * w, 2, 0, 0), k(x + tx * w, SU_ALT, z + tz * w, 2, 1, 0), k(x + tx * w, SU_ALT + h, z + tz * w, 2, 1, 1), k(x - tx * w, SU_ALT + h, z - tz * w, 2, 0, 1)); } }
  const g = new THREE.BufferGeometry(), N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aSu', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, suMalzeme()); o.name = 'meya_selale_su'; o.position.set(...F.o); o.renderOrder = 2; o.receiveShadow = true; return o;
}
// kar örtüsünün satırı (stiller/ortak.js): gölcüğün buzu yer yer açıkta, dökülen buz karsız
const KAR_SATIR = 'diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);';
function suMalzeme() {
  const [fx, fz] = SAR.at(SDUDAK, 1.6), [, , nx, nz] = SAR.al(SDUDAK), f = (v) => v.toFixed(2), m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false }), [], { havaTur: 'genel' }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { eski(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSu; varying vec3 vSu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = aSu;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSu; float suP = 0.12;\n#define BUZS(u, h) (dkN(vec2((u) * 8.0, (h) * 0.6)) * 0.55 + dkN(vec2((u) * 23.0 + 3.0, (h) * 1.4)) * 0.45)').replace(KAR_SATIR, () => 'float rz = smoothstep(0.52, 0.66, dkN(vDk.xz * 0.16 + 4.0) * 0.65 + dkN(vDk.xz * vec2(0.9, 0.35)) * 0.35); dkKarM *= vSu.x < 0.5 ? 1.0 - 0.8 * rz * step(vSu.z, 0.001) : vSu.x < 1.5 ? 1.0 - smoothstep(0.0, 0.07, vSu.z) : 0.0; ' + KAR_SATIR).replace('#include <color_fragment>', `#include <color_fragment>
        float don = smoothstep(0.35, 0.65, uHavaKar), t0 = uHavaZaman * (1.0 - don);
        if (vSu.x < 0.5) { // gölcük ve dere: yeşile çalan koyu su, dökülen yerde köpük
          float dk = distance(vDk.xz, vec2(${f(fx)}, ${f(fz)})), ak = step(0.001, vSu.z); vec2 q = vDk.xz * 0.9; float n1 = dkN(q * 1.4 + vec2(t0 * 0.5, -t0 * 0.35)), n2 = dkN(q * 3.7 - vec2(t0 * 0.9, t0 * 0.6));
          float kopuk = smoothstep(0.42, 0.80, n1 * 0.55 + n2 * 0.45 + 0.80 * (1.0 - smoothstep(0.5, 7.5, dk)) - 0.30), cag = ak * smoothstep(0.66, 0.92, dkN(vec2(vSu.y * 5.0, vSu.z * 0.7 - t0 * 1.6)) * 0.6 + n2 * 0.4) * 0.75; kopuk = max(kopuk, cag);
          diffuseColor.rgb = mix(mix(vec3(0.050, 0.062, 0.040), vec3(0.105, 0.110, 0.070), n1), vec3(0.80, 0.84, 0.82), kopuk); diffuseColor.a = mix(0.86, 0.97, kopuk); suP = mix(0.2, 0.65, kopuk);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.72, 0.78) * (0.85 + 0.2 * n1), don); diffuseColor.a = mix(diffuseColor.a, 0.97, don);
        } else if (vSu.x < 1.5) { // dökülen su: aşağı akan teller
          float h = vSu.z, a = dkN(vec2(vSu.y * 11.0, h * 2.2 - t0 * 2.6)), b = dkN(vec2(vSu.y * 29.0 + 5.0, h * 5.0 - t0 * 5.2)), c = dkN(vec2(vSu.y * 5.0 + 9.0, h * 0.6 - t0 * 0.5)), yan = fract(vSu.y);
          float dol = a * 0.45 + b * 0.35 + c * 0.35, kn = smoothstep(0.0, 0.10, yan) * (1.0 - smoothstep(0.90, 1.0, yan)); diffuseColor.rgb = mix(vec3(0.40, 0.46, 0.44), vec3(0.90, 0.93, 0.93), smoothstep(0.32, 0.72, dol)); diffuseColor.a = smoothstep(0.24, 0.60, dol + 0.12 * h) * kn * 0.94; suP = 0.6;
          if (don > 0.0) { float bz = BUZS(vSu.y, h), dl = dkN(vec2(vSu.y * 16.0 + 40.0, h * 0.35)), uc = smoothstep(0.30, 1.0, h) * smoothstep(0.50, 0.68, dl), ky = min(yan, 1.0 - yan) * 9.0 + (dkN(vec2(yan * 3.0, h * 7.0)) - 0.5) * 0.9;
            vec3 br = mix(vec3(0.16, 0.25, 0.30), vec3(0.60, 0.72, 0.78), smoothstep(0.24, 0.62, bz)); br = mix(br, vec3(0.80, 0.85, 0.87), smoothstep(0.60, 0.82, bz)); br = mix(br, vec3(0.44, 0.42, 0.33), 0.22 * dkN(vec2(vSu.y * 3.0, h * 1.5 + 20.0)));
            diffuseColor.rgb = mix(diffuseColor.rgb, br, don); diffuseColor.a = mix(diffuseColor.a, smoothstep(0.1, 0.5, ky) * (1.0 - 0.92 * uc) * 0.98, don); suP = mix(suP, 0.32, don); }
        } else { float u = vSu.y * 2.0 - 1.0; diffuseColor.rgb = vec3(0.93, 0.95, 0.95); suP = 1.0; diffuseColor.a = (1.0 - u * u) * (1.0 - vSu.z) * smoothstep(0.30, 0.85, dkN(vec2(vSu.y * 6.0 + t0 * 0.4, vSu.z * 3.0 - t0 * 0.9)) * 0.6 + dkN(vec2(vSu.y * 17.0, vSu.z * 9.0 - t0 * 1.7)) * 0.4) * 0.55 * (1.0 - don); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = suP;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vSu.x < 0.5) { float t1 = uHavaZaman * (1.0 - smoothstep(0.35, 0.65, uHavaKar)); vec2 q = vDk.xz * 1.9 + vec2(t1 * 0.7, -t1 * 0.5); float e = 0.12, a = dkF(q); vec3 w = normalize(vec3((a - dkF(q + vec2(e, 0.0))) * 1.5, 1.0, (a - dkF(q + vec2(0.0, e))) * 1.5)); normal = normalize((viewMatrix * vec4(w, 0.0)).xyz); }
        else { float dn = smoothstep(0.35, 0.65, uHavaKar); vec3 w = vec3(0.55, 0.6, -0.55); if (dn > 0.0 && vSu.x < 1.5) { float eg = (BUZS(vSu.y + 0.012, vSu.z) - BUZS(vSu.y - 0.012, vSu.z)) * 3.4; w = mix(w, vec3(${f(nx)}, 0.28, ${f(nz)}) - vec3(${f(nz)}, 0.0, ${f(-nx)}) * eg, dn); } normal = normalize((viewMatrix * vec4(w, 0.0)).xyz); }`); };
  m.customProgramCacheKey = () => 'diyadin-su-3' + anahtar.call(m); m.name = 'diyadin_su'; return m;
}
export const MEYA_OLCU = { RAMPA, PATIKA2, sekiY, YAR, SAR, SDUDAK, SU_UST, SU_ALT, SON, PATIKA, BLOK, GOLCUK, DERE_UST, DERE_ALT, tepeY, boyY, tabanY };
