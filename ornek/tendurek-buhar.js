// Tendürek krateri: sıcak buhar bacaları (duran beyaz buhar sütunu, kabuklu baca ağzı, tıslama ve krater rüzgârı).
// Kaynak: kraterde kayaların arasından kükürtlü gaz ve buhar çıkıyor, bazı bacalarda 84 °C ölçüldü (DHA ve ensonhaber haberi). Bacaların yeri temsilîdir (tendurek-krater.js BACALAR).
// 3 çizim: baca ağzı kayaları · yer lekesi (ıslak halka, kabuk, kışın kar erimiş çıplak yer) · buhar (tek örneklenmiş çizim).
// Buharın hareketi gölgelendiricide zamandan hesaplanır: JS yalnız birkaç uniform yazar, parçacık güncellemez. Işık eklemez; güneşi ve sis rengini sahneden okur.
import * as THREE from './lib/three.module.js';
import { KRATER, gurultu, rastgele, smo } from './tendurek-yer.js';
import { HAVA_U } from './stiller/ortak.js';
import { sesAyarKur } from './ses-ayar.js';

const UZAK_BIT = 2500, UZAK_SOL = 2050; // buhar bu uzaklıkta çizilmez; soluş başlangıcı (m)
const EN_COK = { masa: 14, tel: 12 }; // en çok baca (üçgen bütçesi: masaüstü 12 bin, telefon 4 bin)
const nefes = () => new Promise((r) => setTimeout(r, 0)); // kuruluş kareyi dondurmasın

// ---------- baca listesi ----------
export function bacaListesi(T) {
  let L = (T.parca?.krater?.bacalar ?? []).filter((b) => Number.isFinite(b?.x) && Number.isFinite(b?.z));
  if (!L.length) { // krater dosyası yoksa: dip çevresinde 8 geçici nokta
    const r = rastgele(84); L = Array.from({ length: 8 }, (_, i) => { const a = i * 2.4 + r() * 0.8, u = 18 + i * 15 + r() * 12; return { x: KRATER.dip.x + Math.cos(a) * u, z: KRATER.dip.z + Math.sin(a) * u, r: 1.6 + r() * 1.2, guc: 0.4 + r() * 0.6 }; });
  }
  return [...L].sort((a, b) => (b.guc ?? 0.6) - (a.guc ?? 0.6)).slice(0, T.mobil ? EN_COK.tel : EN_COK.masa).map((b, i) => {
    const r = Math.min(3.5, Math.max(0.8, b.r ?? 2)), guc = Math.min(1.2, Math.max(0.2, b.guc ?? 0.6)), d = 3, y = T.zemin.y(b.x, b.z);
    return { x: b.x, z: b.z, y, r, guc, R: r * 0.36, gx: (T.zemin.y(b.x + d, b.z) - T.zemin.y(b.x - d, b.z)) / (2 * d), gz: (T.zemin.y(b.x, b.z + d) - T.zemin.y(b.x, b.z - d)) / (2 * d), t: i * 7.31 + 1.7 };
  });
}

// ---------- buhar dokusu: 2×2 küme; RG = kabartı eğimi, B = iç ayrıntı, A = yoğunluk ----------
async function pufDokusu(S) {
  const W = S * 2, D = new Uint8Array(W * W * 4), H = new Float32Array(S * S), B = new Float32Array(S * S), A = new Float32Array(S * S);
  const fbm = (x, z) => gurultu(x, z) * 0.52 + gurultu(x * 2.1 + 5.2, z * 2.1 + 1.3) * 0.27 + gurultu(x * 4.3 + 9.1, z * 4.3 + 7.7) * 0.14 + gurultu(x * 8.7 + 2.2, z * 8.7 + 3.9) * 0.07;
  for (let p = 0; p < 4; p++) {
    await nefes(); const o = p * 37.4 + 11.3;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = ((i + 0.5) / S) * 2 - 1, v = ((j + 0.5) / S) * 2 - 1, r = Math.hypot(u, v), k = j * S + i, w = gurultu(u * 1.7 + o, v * 1.7 - o) * 0.35, f = r < 1 ? fbm(u * 1.9 + o + w, v * 1.9 + o * 0.7 - w) : 0;
      A[k] = smo(0.02, 1.0, 1.02 - Math.pow(r, 1.35) + f * 0.9) * (1 - smo(0.5, 0.98, r)); B[k] = Math.min(1, Math.max(0, 0.5 + f * 0.8)); H[k] = Math.sqrt(Math.max(0, 1 - r * r)) * 0.75 + (r < 1 ? gurultu(u * 1.9 + o + w, v * 1.9 + o * 0.7 - w) * 0.34 + gurultu(u * 4 + o, v * 4 - o) * 0.13 : 0);
    }
    const X = (p & 1) * S, Z = (p >> 1) * S, e = Math.round(S / 24), h = (i, j) => H[Math.min(S - 1, Math.max(0, j)) * S + Math.min(S - 1, Math.max(0, i))];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const k = j * S + i, q = ((Z + j) * W + X + i) * 4, gx = (h(i - e, j) - h(i + e, j)) * S / (4 * e), gy = (h(i, j - e) - h(i, j + e)) * S / (4 * e), L = Math.hypot(gx, gy, 1);
      D[q] = 127.5 + (gx / L) * 127; D[q + 1] = 127.5 + (gy / L) * 127; D[q + 2] = B[k] * 255; D[q + 3] = A[k] * 255;
    }
  }
  const t = new THREE.DataTexture(D, W, W); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------- buhar (tek çizim) ----------
async function buharKur(L, M, mobil) {
  const K = mobil ? 20 : 46, KY = mobil ? 18 : 24, G = L.slice(0, mobil ? 1 : 2), n = L.length * K + G.length * KY, // G: en güçlü bacalar; ayrıca krater ağzını aşan soluk, yüksek duman
    g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4), r = rastgele(5151);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  let q = 0; for (let k = 0; k < K; k++) for (const B of L) { // aynı bacanın parçacıkları yaşça eşit dağılır (sütun kesik görünmez)
    a.set([B.x - M.x, B.y - M.y, B.z - M.z, B.guc], q * 4); b.set([B.r, B.gx, B.gz, B.t], q * 4); c.set([(k + r() * 0.45) / K, r(), r(), Math.floor(r() * 4)], q * 4); q++;
  }
  for (let k = 0; k < KY; k++) for (const B of G) { a.set([B.x - M.x, B.y - M.y, B.z - M.z, B.guc], q * 4); b.set([B.r, B.gx, B.gz, B.t + 0.37], q * 4); c.set([(k + r() * 0.4) / KY, r(), r(), 4 + Math.floor(r() * 4)], q * 4); q++; }
  g.setAttribute('aYer', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aEk', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('aTohum', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
  const R = Math.max(...L.map((B) => Math.hypot(B.x - M.x, B.y - M.y, B.z - M.z))); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 190, 0), R + 340);
  const doku = await pufDokusu(mobil ? 64 : 128), U = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tPuf: { value: doku }, uZaman: { value: 40 }, uSoguk: { value: 0 }, uRuzgar: { value: new THREE.Vector3(0.94, 0.34, 0.5) }, uGunes: { value: new THREE.Vector3(0.3, 0.8, 0.5) }, uIsik: { value: new THREE.Color(1, 1, 1) }, uOrtam: { value: new THREE.Color(0.6, 0.66, 0.72) }, uGorun: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, fog: true, // renk ekran uzayında (kar-tozu.js gibi): ton eşleme yok
    vertexShader: `
attribute vec4 aYer; attribute vec4 aEk; attribute vec4 aTohum;
uniform float uZaman, uSoguk, uGorun; uniform vec3 uRuzgar;
varying vec4 vA; varying vec4 vB; varying vec2 vC;
#include <fog_pars_vertex>
void main() {
  float yks = step(3.5, aTohum.w), omur = mix(10.0 + 8.0 * aYer.w, 75.0, yks), dv = uZaman / omur + aTohum.x + aEk.w, t = fract(dv), cev = floor(dv);
  vec2 h = fract(sin(vec2(cev * 12.9898 + aTohum.y * 78.233, cev * 39.346 + aTohum.z * 11.135)) * vec2(43758.5453, 24634.6345)); // her turda başka yol
  float dogum = uZaman - t * omur, s = aEk.w * 1.9; // aynı anda çıkan buhar aynı esintiyi alır: sütun dalga dalga kıvrılır
  float boy = mix((9.0 + 43.0 * aYer.w * aYer.w) * (1.0 + 0.5 * uSoguk), 330.0 * (1.0 + 0.3 * uSoguk), yks) * (0.85 + 0.35 * h.x); // ömür bacanın bütün parçacıklarında aynı: sütun kümelenmez
  float yuk = boy * pow(t, 1.25) * (1.55 - 0.55 * t) * (1.05 - 0.35 * uRuzgar.z); // dipte sık, yukarıda seyrek
  float esinti = sin(dogum * 0.62 + s) * 0.55 + sin(dogum * 1.37 + s * 2.3) * 0.3;
  float surukle = boy * (0.12 + 0.85 * uRuzgar.z) * pow(t, 1.7) * (1.0 + 0.3 * esinti), yan = boy * 0.13 * pow(t, 1.2) * (sin(dogum * 0.83 + s * 3.1) + 0.5 * sin(dogum * 1.9 + s));
  float cap = aEk.x * 0.30 + boy * mix(0.155, 0.15, yks) * pow(t, 0.8) * (0.75 + 0.5 * h.y); // yarıçap (m): yükseldikçe genişler
  vec2 yon = uRuzgar.xy; float ac = 6.2831 * h.y;
  vec3 p = aYer.xyz + vec3(yon.x * surukle - yon.y * yan, yuk + aEk.x * 0.05, yon.y * surukle + yon.x * yan) + vec3(cos(ac), 0.35 * sin(ac * 3.0), sin(ac)) * cap * 0.55 * h.x;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); float uz = -mv.z;
  float don = (aTohum.z - 0.5) * 6.2831 + (h.x - 0.5) * 2.6 * t, uza = 1.0 + 0.55 * (1.0 - smoothstep(0.0, 0.3, t)); // ağızda dikine uzun
  vec2 k = position.xy * cap * vec2(1.0, uza);
  vec3 sag = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), ust = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), w = p + sag * k.x + ust * k.y;
  mv.xy += k;
  float yer = w.y - aYer.y - aEk.y * (w.x - aYer.x) - aEk.z * (w.z - aYer.z); // bacanın eğik yer düzleminden yükseklik
  float al = smoothstep(0.0, 0.035, t) * pow(1.0 - t, 1.5) * (1.0 + 0.35 * (1.0 - smoothstep(0.05, 0.3, t))) * (0.65 + 0.35 * aYer.w) * (1.0 + 0.55 * uSoguk);
  al *= ${mobil ? '0.5' : '0.34'} * (1.0 + 0.9 * smoothstep(120.0, 700.0, uz)) * uGorun; // uzakta ince duman seçilsin
  al *= mix(1.0, 1.15 * smoothstep(0.03, 0.2, t) * smoothstep(60.0, 260.0, uz), yks);
  al *= smoothstep(1.2, 6.0, uz) * (1.0 - smoothstep(${mobil ? '0.55, 1.5' : '0.9, 2.6'}, cap / max(uz, 0.1))); // dibindeki ekranı kaplamaz (üst üste çizim sınırı)
  vA = vec4(position.xy, al, yer / (0.12 + cap * 0.55)); vB = vec4(cos(don), sin(don), aTohum.w - 4.0 * yks, t); vC = vec2(h.x, uZaman * 0.05 * (h.y - 0.5));
  gl_Position = al < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  #ifdef USE_FOG
    vFogDepth = uz;
  #endif
}`,
    fragmentShader: `
uniform sampler2D tPuf; uniform vec3 uGunes, uIsik, uOrtam;
varying vec4 vA; varying vec4 vB; varying vec2 vC;
#include <fog_pars_fragment>
void main() {
  float r2 = dot(vA.xy, vA.xy); if (r2 >= 1.0) discard;
  mat2 D = mat2(vB.x, vB.y, -vB.y, vB.x); vec2 k = D * vA.xy;
  float z1 = floor(vB.z + 0.5); vec4 p = texture2D(tPuf, vec2(mod(z1, 2.0), floor(z1 * 0.5)) * 0.5 + 0.25 + k * 0.244);
  float a = p.a;
  ${mobil ? '' : 'float z2 = mod(z1 + 1.0, 4.0); vec4 p2 = texture2D(tPuf, vec2(mod(z2, 2.0), floor(z2 * 0.5)) * 0.5 + 0.25 + vec2(-k.y, k.x) * 0.13 + (vC - vec2(0.5, 0.0)) * 0.1); a *= clamp(0.45 + 1.1 * p2.b, 0.0, 1.4);'}
  a *= vA.z * smoothstep(0.0, 1.0, vA.w); // yere değen kenar yumuşar
  if (a < 0.004) discard;
  vec2 e = (p.xy * 2.0 - 1.0) * D * ${mobil ? '0.62' : '0.82'}; vec3 n = vec3(e, sqrt(max(0.05, 1.0 - dot(e, e)))); // satır vektörü × D = ters döndürme
  float sar = dot(n, uGunes) * 0.5 + 0.5, arka = pow(max(0.0, -uGunes.z), 2.0) * (1.0 - p.a) * 0.45;
  vec3 c = uOrtam * (0.74 + 0.22 * n.y + 0.12 * (p.b - 0.5)) + uIsik * (0.08 + 0.42 * sar * sar + arka);
  gl_FragColor = vec4(min(c, vec3(0.97)), min(a, 0.92));
  #include <colorspace_fragment>
  #include <fog_fragment>
}` });
  const ag = new THREE.Mesh(g, m); ag.name = 'tendurek_buhar'; ag.renderOrder = 3; ag.raycast = () => {};
  const _v = new THREE.Vector3(), _c = new THREE.Color(), durum = { gece: 0, gunes: null };
  ag.onBeforeRender = (_r, s, kam) => { // ışık: güneşin yönü (görüş uzayı) ve rengi, ortam = sis rengi; gece söner (kendi ışığı yok)
    const gn = durum.gunes, gun = 1 - durum.gece; if (gn) { U.uGunes.value.copy(_v.copy(gn.position).sub(gn.target.position).normalize().transformDirection(kam.matrixWorldInverse)); U.uIsik.value.copy(gn.color).multiplyScalar(Math.min(1, gn.intensity / 1.6) * gun + 0.07 * durum.gece); }
    if (s.fog) { _c.copy(s.fog.color); const l = _c.r * 0.3 + _c.g * 0.59 + _c.b * 0.11; U.uOrtam.value.setRGB((_c.r + l) / 2, (_c.g + l) / 2, (_c.b + l) / 2); } m.uniformsNeedUpdate = true;
  };
  return { ag, U, durum, birak() { g.dispose(); m.dispose(); doku.dispose(); } };
}

// ---------- baca ağzı ----------
const GLSL = `
varying vec4 vBh; varying vec3 vBhD; uniform float uBhKar, uBhIslak;
float bhH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bhN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(bhH(i), bhH(i + vec2(1.0, 0.0)), u.x), mix(bhH(i + vec2(0.0, 1.0)), bhH(i + vec2(1.0, 1.0)), u.x), u.y); }
vec3 bhTumsek(vec3 p, vec3 n, float h) { vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }
vec3 bhKabuk(float n) { return mix(vec3(0.50, 0.47, 0.40), vec3(0.46, 0.38, 0.15), smoothstep(0.42, 0.72, n)); }`; // sarı-beyaz mineral kabuk
function agizMalzemesi(yer, mobil) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: !yer, roughness: 0.92, metalness: 0, flatShading: !yer, transparent: yer, depthWrite: !yer, ...(yer ? { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 } : {}) });
  m.onBeforeCompile = (s) => {
    s.uniforms.uBhKar = HAVA_U.kar; s.uniforms.uBhIslak = HAVA_U.islaklik;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBh; varying vec4 vBh; varying vec3 vBhD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBh = aBh; vBhD = transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', yer ? `#include <color_fragment>
  vec2 bq = vBh.xy; float bs = vBh.z * 7.3, bl = length(bq), b1 = bhN(bq * 0.9 + bs), b2 = bhN(bq * 2.7 + bs * 1.7), b3 = bhN(vBhD.xz * 7.0), b4 = bhN(vBhD.xz * 23.0);
  float bd = bl + (b1 - 0.5) * 2.0 + (b2 - 0.5) * 0.8, bIs = 1.0 - smoothstep(2.2, 3.7, bd);
  vec3 bc = mix(vec3(0.150, 0.122, 0.098), vec3(0.042, 0.037, 0.033), bIs) * (0.62 + 0.45 * b3 + 0.35 * b4);
  float bKb = smoothstep(0.46, 0.76, b2 * 0.45 + b1 * 0.2 + b3 * 0.35) * smoothstep(1.5, 2.3, bd) * (1.0 - smoothstep(3.0, 4.5, bd)); // kabuk lekeleri
  bc = mix(bc, bhKabuk(bhN(bq * 1.6 + bs + 9.0)) * (0.7 + 0.5 * b4), bKb * 0.8);
  float bA = mix((1.0 - smoothstep(2.9, 4.7, bd)) * 0.96, 1.0 - smoothstep(4.7, 5.5, bd), uBhKar) * (1.0 - smoothstep(6.0, 6.9, bl)); // kışın kar erimiş çıplak halka daha geniş
  bc *= 1.0 - 0.35 * uBhKar * smoothstep(3.6, 5.0, bd); // erime kıyısı ıslak
  diffuseColor = vec4(bc, bA);` : `#include <color_fragment>
  vec3 bYn = normalize(cross(dFdx(vBhD), dFdy(vBhD))); vec2 bP = abs(bYn.y) > 0.62 ? vBhD.xz : vec2(abs(bYn.x) > abs(bYn.z) ? vBhD.z : vBhD.x, vBhD.y); // yüzün baktığı yöne göre izdüşüm (dik yüzde desen uzamaz)
  float b3 = bhN(bP * 5.0 + vBh.z) * 0.6 + bhN(bP * 11.0 + 3.1) * 0.4, b4 = bhN(bP * 27.0), bIs = vBh.x * (1.0 - vBh.y);
  diffuseColor.rgb *= 0.55 + 0.5 * b3 + 0.4 * b4;
  diffuseColor.rgb = mix(diffuseColor.rgb, bhKabuk(bhN(bP * 1.9 + vBh.z * 3.0)) * (0.6 + 0.5 * b4), smoothstep(0.80 - 0.5 * vBh.y, 1.02 - 0.5 * vBh.y, b3 * 0.7 + b4 * 0.2 + 0.08) * 0.85); // kabuk ağza yaklaştıkça örter
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.547, 0.542), uBhKar * (1.0 - smoothstep(0.12, 0.45, vBh.x)) * smoothstep(0.3, 0.6, abs(bYn.y) + (b3 - 0.5) * 0.25)); // yalnız uzaktaki soğuk taş kar tutar
  diffuseColor.rgb *= 1.0 - vBh.w;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n  roughnessFactor = mix(0.94, ${yer ? '0.46' : '0.58'}, max(bIs${yer ? ' * (1.0 - bKb)' : ' * (1.0 - vBh.w)'}, uBhIslak * 0.7));`)
      .replace('#include <normal_fragment_maps>', mobil ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>\n  normal = bhTumsek(-vViewPosition, normal, (b3 * 0.035 + b4 * 0.012${yer ? ' + bKb * 0.02' : ''}) * (1.0 - smoothstep(12.0, 45.0, length(vViewPosition))));`);
  };
  m.customProgramCacheKey = () => 'tendurek-baca-' + (yer ? 'yer' : 'kaya') + (mobil ? '-m' : '') + '-5'; return m;
}

async function agizGeo(L, M, T, mobil) {
  const Y = (x, z) => T.zemin.y(x, z), kP = [], kR = [], kB = [], kI = [], yP = [], yN = [], yB = [], yI = [], ico = [0, 1, -1].map((d) => { const g = d < 0 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, m = new Map(), v = [], ix = []; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], k = a.map((e) => e.toFixed(3)).join(); if (!m.has(k)) { m.set(k, v.length); v.push(a); } ix.push(m.get(k)); } g.dispose(); return { v, ix }; });
  const S = mobil ? 11 : 18, YS = mobil ? 11 : 20, IRI = 3, pay = (mobil ? 3860 : 11750) / L.length - (mobil ? S * 7 + YS * 6 + 40 : S * 11 + YS * 8 + 92) - IRI * (mobil ? 20 : 80), ORTA = Math.min(6, Math.max(1, Math.floor(pay * 0.5 / 20))), KIRIK = Math.min(14, Math.max(2, Math.floor((pay - ORTA * 20) / 8))), TAS = IRI + ORTA + KIRIK; // dudağa yaslanan iri kayalar · orta taşlar · leke kıyısındaki kabuk ve taş kırıkları (bütçeye göre)
  // yığın kesiti: [yarıçap, yükseklik, renk (0 siyah … 1 kaya), kabuk]; en dışı yere gömülü
  const KES = mobil ? [[2.7, -0.3, 1, 0.1], [1.85, 0.2, 1, 0.5], [1.2, 0.48, 0.85, 0.9], [0.82, 0.2, 0.08, 0.2]] : [[2.8, -0.3, 1, 0.05], [2.15, 0.1, 1, 0.3], [1.6, 0.3, 1, 0.6], [1.2, 0.5, 0.85, 0.9], [0.95, 0.38, 0.4, 0.6], [0.76, 0.14, 0.03, 0]];
  for (const B of L) {
    if (L.indexOf(B) % 3 === 2) await nefes(); const r = rastgele(Math.round(B.x * 13 + B.z * 7) >>> 0), th = r() * Math.PI, c = Math.cos(th), s = Math.sin(th), ex = 1.12 + r() * 0.2, ez = 0.92 - r() * 0.2, R = B.R, dud = (0.42 + 0.34 * Math.min(1, B.guc)) / 0.5, dun = (u, v) => [B.x + (c * u * ex - s * v * ez) * R, B.z + (s * u * ex + c * v * ez) * R];
    // 1) kırık kaya yığını: dudağı girintili halka, içi kara delik (yer delinmez; dipteki kara yüz derin görünür)
    const ilk = kP.length / 3, dis = Array.from({ length: S }, () => r()), orta = [B.x, B.z];
    let ic = B.y; for (let i = 0; i < 12; i++) ic = Math.max(ic, Y(...dun(Math.cos(i * 0.5236) * 0.95, Math.sin(i * 0.5236) * 0.95))); ic += 0.1; // kara iç yüzey hep arazinin üstünde (krater ağı delinmez)
    KES.forEach(([ro, yu, rk, kb], hal) => { for (let i = 0; i < S; i++) { const a = (i / S) * Math.PI * 2, q = hal && hal < KES.length - 1 ? 0.78 + 0.5 * dis[i] : 1 + (dis[i] - 0.5) * 0.25, ro2 = ro * (0.9 + 0.22 * dis[(i * 5 + hal * 3) % S]), [x, z] = dun(Math.cos(a) * ro2, Math.sin(a) * ro2), t = 0.10 + 0.06 * r();
      kP.push(x - M.x, (hal > KES.length - 2 ? Math.max(ic, Y(x, z) + 0.1) : Y(x, z)) + yu * q * dud - M.y, z - M.z); kR.push(t * rk, t * 0.93 * rk, t * 0.86 * rk); kB.push(1, kb, B.t, 1 - Math.min(1, rk * 1.05)); } });
    for (let h = 0; h < KES.length - 1; h++) for (let i = 0; i < S; i++) { const a = ilk + h * S + i, b = ilk + h * S + (i + 1) % S; kI.push(a, a + S, b, b, a + S, b + S); }
    const mer = kP.length / 3, son = ilk + (KES.length - 1) * S; kP.push(orta[0] - M.x, ic + 0.02 - M.y, orta[1] - M.z); kR.push(0, 0, 0); kB.push(1, 0, B.t, 1); for (let i = 0; i < S; i++) kI.push(son + i, mer, son + (i + 1) % S);
    // 2) çevreye dağılmış köşeli taşlar: yakındakiler kabuklu ve sıcak (kar tutmaz)
    for (let k = 0; k < TAS; k++) {
      const iri = k < IRI, kirik = k >= IRI + ORTA, G = ico[kirik ? 2 : iri && !mobil ? 1 : 0], a = iri ? (k / IRI) * Math.PI * 2 + r() * 0.9 : r() * Math.PI * 2, ro = iri ? 1.5 + r() * 0.5 : kirik ? 2.5 + r() * 2.6 : 1.9 + Math.pow(r(), 1.3) * 3.6, bo = R * (iri ? 0.6 + r() * 0.42 : kirik ? 0.12 + r() * 0.2 : 0.18 + r() * 0.3);
      const [x, z] = dun(Math.cos(a) * ro, Math.sin(a) * ro), y = Y(x, z) + bo * (iri ? 0.12 : kirik ? 0.08 : 0.2), dn = r() * 6.283, cd = Math.cos(dn), sd = Math.sin(dn), sx = 0.8 + r() * 0.6, sy = kirik ? 0.3 + r() * 0.35 : 0.6 + r() * 0.4, sz = 0.7 + r() * 0.5, ey = (r() - 0.5) * 0.4, t0 = 0.065 + r() * 0.06, kabuk = kirik && r() < 0.6 && ro < 4.4 ? 0.95 : 0, il = kP.length / 3, isi = 1 - smo(4.2, 5.4, ro);
      if (T.yolUzak && T.yolUzak(x, z) < 1.6 + bo * 1.5) continue; // patikaya taş düşmez
      const kes = Array.from({ length: 5 }, () => { const u = r() * 6.283, w = r() * 1.6 - 0.6, q = Math.sqrt(Math.max(0, 1 - w * w)); return [Math.cos(u) * q, w, Math.sin(u) * q, 0.42 + r() * 0.3]; }); if (kirik) kes.length = 2; kes.push([(r() - 0.5) * 0.5, 0.94, (r() - 0.5) * 0.5, 0.4 + r() * 0.15]); // düzlem kesikleri: kırık, köşeli kaya
      for (const V of G.v) { let [vx, vy, vz] = V; for (const [ax, ay, az, m] of kes) { const e = vx * ax + vy * ay + vz * az - m; if (e > 0) { vx -= ax * e; vy -= ay * e; vz -= az * e; } } const j = 1.06 + r() * 0.24, px = vx * sx * j, pz = vz * sz * j, py = vy * sy * j + px * ey; kP.push(x + (px * cd - pz * sd) * bo - M.x, y + py * bo - M.y, z + (px * sd + pz * cd) * bo - M.z); kR.push(t0 * 1.03, t0 * 0.96, t0 * 0.88); const ux = x + (px * cd - pz * sd) * bo - B.x, uz = z + (px * sd + pz * cd) * bo - B.z; kB.push(isi, Math.max(kabuk, (1 - smo(0.9, 2.5, Math.hypot(ux, uz) / R)) * (0.75 + 0.25 * Math.sign(vy))), B.t + k, 0); }
      for (const e of G.ix) kI.push(il + e);
    }
    // 3) yer lekesi: arazinin üstüne serilen halka; arazi kırığının altında kalmasın diye komşu orta noktalara göre kaldırılır
    const HAL = mobil ? [1.7, 3.2, 5.0, 7.0] : [1.7, 2.7, 3.9, 5.3, 7.0], yi = yP.length / 3, no = (ro, i) => { const a = ((i + YS) % YS) / YS * Math.PI * 2; return [Math.cos(a) * ro, Math.sin(a) * ro]; }, yy = (u, v) => { const [x, z] = dun(u, v); return Y(x, z); };
    HAL.forEach((ro, h) => { for (let i = 0; i < YS; i++) { const [u, v] = no(ro, i), [x, z] = dun(u, v), y = Y(x, z); let kal = 0; for (const [u2, v2] of [no(ro, i - 1), no(ro, i + 1), ...(h ? [no(HAL[h - 1], i)] : []), ...(h < HAL.length - 1 ? [no(HAL[h + 1], i)] : [])]) kal = Math.max(kal, yy((u + u2) / 2, (v + v2) / 2) - (y + yy(u2, v2)) / 2);
      yP.push(x - M.x, y + 0.035 + Math.min(0.25, kal * 1.1) - M.y, z - M.z); const L1 = Math.hypot(B.gx, 1, B.gz); yN.push(-B.gx / L1, 1 / L1, -B.gz / L1); yB.push(u, v, B.t, B.guc); } });
    for (let h = 0; h < HAL.length - 1; h++) for (let i = 0; i < YS; i++) { const a = yi + h * YS + i, b = yi + h * YS + (i + 1) % YS; yI.push(a, b, a + YS, b, b + YS, a + YS); }
  }
  const yap = (P, I, B, ek) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aBh', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute(ek[0], new THREE.Float32BufferAttribute(ek[1], 3)); g.setIndex(I); g.computeBoundingSphere(); return g; };
  return { kaya: yap(kP, kI, kB, ['color', kR]), yer: yap(yP, yI, yB, ['normal', yN]) };
}

// ---------- ses: tıslama, baca boğazı uğultusu, krater rüzgârı ----------
// Oyunun kendi ses bağlamı (ses.js "baglam"): ana kazanç M tuşuyla susar. Düğümler yalnız yakında kurulur, uzaklaşınca ve birak()'ta kapanır.
export function buharSesi(ctx, L) {
  let ac = null, d = null, bekle = 0, sus = 0, t = 0;
  const kapat = () => { if (!d) return; for (const s of d.kaynak) { try { s.stop(); } catch {} } for (const x of d.hepsi) { try { x.disconnect(); } catch {} } d = null; ac = null; };
  const kur = (b) => {
    ac = b.ctx; const hepsi = [], kaynak = [], al = (x) => (hepsi.push(x), x);
    const kay = (hiz) => { const s = al(ac.createBufferSource()); s.buffer = b.gurultu; s.loop = true; s.playbackRate.value = hiz; s.start(0, Math.random() * 1.8); kaynak.push(s); return s; };
    const kol = (s, tip, f, q, cik) => { const flt = al(ac.createBiquadFilter()), g = al(ac.createGain()); flt.type = tip; flt.frequency.value = f; flt.Q.value = q; g.gain.value = 0; s.connect(flt); flt.connect(g); g.connect(cik); return { f: flt, g }; };
    const s1 = kay(0.87), s2 = kay(0.53), pan = ac.createStereoPanner ? al(ac.createStereoPanner()) : null; pan?.connect(b.ana); const c = pan ?? b.ana;
    d = { hepsi, kaynak, pan, tis: kol(s1, 'bandpass', 4200, 0.55, c), nefes: kol(s1, 'bandpass', 1500, 0.8, c), bogaz: kol(s2, 'lowpass', 150, 0.9, c), ruz: kol(s2, 'bandpass', 340, 0.8, b.ana), islik: kol(s2, 'bandpass', 760, 7, b.ana) };
  };
  const ayarla = sesAyarKur(() => ac), ayar = (p, v, s = 0.12) => ayarla(p, v, ac.currentTime, s);
  return {
    get dugum() { return d?.hepsi.length ?? 0; }, kapat,
    guncelle(dt, D, ruzgar) {
      t += dt; if ((bekle -= dt) > 0) return; bekle = 0.09; // saniyede ~11 kez yeter
      let top = 0, en = 0, yx = 0, yz = 0; for (const B of L) { const u = Math.hypot(D.kx - B.x, D.ky - B.y - 1, D.kz - B.z), k = u < 190 ? B.guc * (1 - smo(110, 190, u)) / (1 + (u / 6.5) ** 2) : 0; top += k; yx += (B.x - D.kx) * k / (u + 1); yz += (B.z - D.kz) * k / (u + 1); if (k > en) en = k; }
      const uz = Math.hypot(D.kx - KRATER.x, D.kz - KRATER.z), icK = 1 - smo(480, 780, uz), kabin = D.kip === 'arac' || D.kip === 'arazi' ? 0.45 : 1, kapali = !!ctx?.ses?.sessiz, acik = !kapali && (top > 0.0015 || icK > 0.01);
      if (!acik) { if (d && (sus += 0.09) > 2) { kapat(); sus = 0; } else if (d) for (const a of ['tis', 'nefes', 'bogaz', 'ruz', 'islik']) ayar(d[a].g.gain, 0, 0.2); return; } sus = 0;
      const b = ctx?.ses?.baglam; if (!b?.ctx || !b.gurultu || b.ctx.state === 'closed') { if (d) kapat(); return; } if (d && ac !== b.ctx) kapat(); if (!d) { try { kur(b); } catch (h) { console.warn('buhar sesi', h); kapat(); return; } }
      top = Math.min(1.15, top); const pf = 0.78 + 0.22 * gurultu(t * 1.9, 3.1) + 0.14 * gurultu(t * 6.3, 8.7); // basınç soluğu
      ayar(d.tis.g.gain, 0.085 * top * pf * kabin); ayar(d.tis.f.frequency, 3600 + 1300 * Math.min(1, en) + 500 * gurultu(t * 1.1, 5.5)); ayar(d.nefes.g.gain, 0.05 * Math.sqrt(top) * Math.min(1, top * 3) * pf * kabin); ayar(d.bogaz.g.gain, 0.16 * top * top * (0.8 + 0.3 * gurultu(t * 2.7, 1.2)));
      const derin = Math.min(1, Math.max(0, (KRATER.agizY - D.ky) / 220)), hm = 0.6 + 0.55 * gurultu(t * 0.23, 2.4) + 0.25 * gurultu(t * 0.71, 6.6), rz = icK * (0.35 + ruzgar) * Math.max(0.12, hm) * kabin; // hamleli; dipte boğuk, ağızda parlak
      ayar(d.ruz.g.gain, 0.085 * rz * (1 - 0.35 * derin), 0.35); ayar(d.ruz.f.frequency, 260 + 260 * (1 - derin) + 130 * hm, 0.35); ayar(d.islik.g.gain, 0.05 * rz * rz * (1 - 0.7 * derin), 0.4); ayar(d.islik.f.frequency, 640 + 240 * hm, 0.4);
      const e = ctx?.kamera?.matrixWorld?.elements, u = Math.hypot(yx, yz); if (d.pan) ayar(d.pan.pan, e && u > 1e-6 ? Math.max(-0.7, Math.min(0.7, ((yx * e[0] + yz * e[2]) / u) * 0.7)) : 0, 0.15);
    },
  };
}

// ---------- kuruluş ----------
export async function kur(T) {
  const { ctx, sahne, mobil } = T, L = bacaListesi(T); if (!L.length) return {};
  const M = { x: 0, y: 0, z: 0 }; for (const B of L) { M.x += B.x / L.length; M.y += B.y / L.length; M.z += B.z / L.length; } // köşeler ortaya göre (dünya kökünden uzakta titremesin)
  const grup = new THREE.Group(); grup.name = 'tendurek_buhar_grup'; grup.position.set(M.x, M.y, M.z);
  const G = await agizGeo(L, M, T, mobil), kayaM = agizMalzemesi(false, mobil), yerM = agizMalzemesi(true, mobil), kaya = new THREE.Mesh(G.kaya, kayaM), yer = new THREE.Mesh(G.yer, yerM), buhar = await buharKur(L, M, mobil), ses = buharSesi(ctx, L);
  kaya.name = 'tendurek_baca'; kaya.castShadow = !mobil; kaya.receiveShadow = true; yer.name = 'tendurek_baca_yer'; yer.receiveShadow = true; yer.renderOrder = 1; yer.raycast = () => {}; grup.add(yer, kaya, buhar.ag);
  const AGIZ = mobil ? 420 : 900, R = L.reduce((a, B) => Math.max(a, Math.hypot(B.x - M.x, B.z - M.z)), 0), rz = { hedef: 0.45, simdi: 0.45, bekle: 0 };
  return { grup, bacalar: L, ses,
    guncelle(dt, D) {
      const uz = Math.hypot(D.kx - M.x, D.ky - M.y, D.kz - M.z); buhar.ag.visible = uz < UZAK_BIT; kaya.visible = yer.visible = uz - R < AGIZ;
      if ((rz.bekle -= dt) <= 0) { rz.bekle = 1; const r = ctx?.hava?.durum?.()?.ruzgar; rz.hedef = 0.3 + 0.6 * Math.min(1.2, Number.isFinite(r) ? r : 0.25); } rz.simdi += (rz.hedef - rz.simdi) * Math.min(1, dt * 0.25); // zirve hep biraz rüzgârlı
      ses.guncelle(dt, D, rz.simdi); if (!buhar.ag.visible) return;
      const U = buhar.U; U.uZaman.value += Math.min(dt, 0.25); U.uRuzgar.value.z = rz.simdi; U.uSoguk.value = Math.min(1, D.kar * 0.85 + D.gece * 0.3); U.uGorun.value = 1 - smo(UZAK_SOL, UZAK_BIT - 20, uz);
      buhar.durum.gece = D.gece; buhar.durum.gunes ??= ctx?.o?.gunes ?? sahne?.children.find((q) => q.isDirectionalLight) ?? null;
    },
    birak() { ses.kapat(); grup.removeFromParent(); buhar.birak(); G.kaya.dispose(); G.yer.dispose(); kayaM.dispose(); yerM.dispose(); } };
}
