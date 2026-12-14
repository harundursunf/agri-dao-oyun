// Köy yapıları (koyler.js çağırır; dosya varsa sade evlerin yerine bu kullanılır).
// Doğubayazıt köylerinin gerçek bina tabanları (OSM + Microsoft) üzerine, Wikimedia Commons'taki Dostali köyü (Doğubayazıt)
// fotoğraflarına (Dosseman, CC BY-SA 4.0) bakılarak kodla çizilir:
//  · evler: tek katlı, alçak, çoğu sıvasız kaba taş; bir kısmı beyaz badana, gri sıva, briket ya da toprak sıva; birkaç yeni iki
//    katlı ev (mavi çerçeveli pencereler). Eğimde taş temel, yüksek tabanda taş basamak. Küçük pencereler (beyaz / mavi çerçeve,
//    ahşap kepenk), ahşap ya da metal kapı (yola bakan duvarda)
//  · damlar: düz toprak dam (kenarı hafif kalkık) ya da alçak eğimli oluklu saç beşik / kırma çatı (çoğu galvaniz gri);
//    çanak antenler (güneye, uyduya bakar), taş / sıvalı baca, siyah soba borusu, damda ot ya da tezek yığını, branda
//  · ahır: uzun, alçak, taş; küçük yüksek pencereler, geniş ahşap kapı, damında ot
//  · tezek: kubbe / arı kovanı yığınları ve duvar gibi tezek istifi; köy dışında yamaçta büyük ot yığınları (bazısı brandalı)
//  · kuru taş avlu duvarları (üstü düzensiz, yolda / binada / dik yerde kesilir, yola bakan kapı boşluğu), OSM duvarları
//  · cami (OSM tabanı): taş ya da beyaz gövde, saç kırma çatı, tek minare (gövde, şerefe, külah, alem)
//  · okul (OSM tabanı): uzun beyaz bina, taş temel, beton basamak, gri saç beşik çatı, sırtta bacalar, kepenkler, bayrak direği
//  · çeşme: taş gövde, sivri kemerli niş, musluk, akan su, taş yalak, ıslak zemin lekesi
//  · mezarlık (OSM): alçak taş duvar, sıralı mezar taşları; saha (OSM): toprak saha, çizgiler, kale direkleri
//  · tarım makineleri: römork, harman makinesi, traktör (avlularda, evlerin yanında)
// Taş örgü, briket, sıva, tezek kalıbı, oluklu saç, ot lifi ve toprak dam desenleri gölgelendiricide çizilir (dünya koordinatında;
// köşe başına desen numarası). Köy başına 1 ana ağ + okul varsa bayrak. Rastgelelik konumdan: her açılışta aynı köy.
import * as THREE from './lib/three.module.js';

const H = (x, z, s = 0) => { // konuma bağlı 0..1 sayı
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 3.17) | 0) + s * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const R = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const T = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const K2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// desen numaraları (gölgelendirici)
const D_DUZ = 0, D_TAS = 1, D_BRIKET = 2, D_SIVA = 3, D_TEZEK = 4, D_SAC = 5, D_OT = 6, D_TOPRAK = 7;

const D_TUGLA = 8, D_CAM = 9; // D_CAM: pencere camı (gece evin pencereleri yanar)
// renkler (Dostali fotoğraflarından)
const C = {
  kerpic: R('#a38b6c'), tuglaR: R('#a35a43'),
  tas: R('#9a8b74'), tas2: R('#8b7e6a'), tas3: R('#a39580'), temel: R('#8c8270'), avlu: R('#958670'), toz: R('#8a7c66'),
  beyaz: R('#ddd8cc'), griSiva: R('#b3afa5'), briket: R('#9c9a93'), toprakSiva: R('#a39279'),
  dam: R('#8b8274'), damKenar: R('#958c7d'),
  galvaniz: R('#a3a7a8'), sacMavi: R('#3f6c96'), sacKirmizi: R('#9c3f33'), sacYesil: R('#4f7752'),
  cam: R('#2e3940'), cerBeyaz: R('#ecebe6'), cerMavi: R('#3d6ea8'), cerAhsap: R('#6e5238'),
  kepenkYesil: R('#66756a'), kepenkAhsap: R('#7a5b3d'), kapiAhsap: R('#6b4a30'), kapiMetal: R('#5a6c7c'), kapiMavi: R('#41699a'),
  anten: R('#e9ebea'), antenArka: R('#c9cccc'), siyah: R('#272727'), baca: R('#d8d4ca'), bacaBas: R('#5c5a56'), tugla: R('#ab917e'),
  tezek: R('#4b3b2c'), tezek2: R('#57442f'), ot: R('#a8894f'), ot2: R('#b89a5d'), brandaBeyaz: R('#e6e4de'), brandaMavi: R('#2f5fae'), brandaTuruncu: R('#d6772f'),
  minare: R('#ecebe5'), kulah: R('#8e979c'), alem: R('#c9a64a'), camiCati: R('#7d8a86'),
  okul: R('#ecebe5'), beton: R('#b7b3aa'), direk: R('#cfd2d4'),
  su: R('#3f5a63'), suAkis: R('#9cc3d6'), islak: R('#5c5246'), musluk: R('#8c9196'), nis: R('#4e4a44'),
  mezarTas: R('#a9a59c'), mezarMermer: R('#d9d7d0'), mezarToprak: R('#8a8172'),
  saha: R('#a3927a'), sahaCizgi: R('#e8e6df'), kale: R('#efefef'),
  makMavi: R('#2f62b8'), makKirmizi: R('#b3392e'), lastik: R('#1f1f1f'), metal: R('#6f7275'), koltuk: R('#2a2a2a'),
};

// oyuncunun seçebildiği duvar türleri ("Evini düzenle"): desen + varsayılan renk
const DUVAR_TUR = {
  tas: { d: D_TAS, c: C.tas }, badana: { d: D_SIVA, c: C.beyaz }, siva: { d: D_SIVA, c: C.griSiva },
  briket: { d: D_BRIKET, c: C.briket }, kerpic: { d: D_BRIKET, c: C.kerpic }, tugla: { d: D_TUGLA, c: C.tuglaR },
};

// ---------------- köşe biriktirici (typed array; yüz başına köşe, yassı normal) ----------------
class Kurucu {
  constructor(kap = 1 << 15) {
    this.kap = kap; this.ik = kap * 2; this.n = 0; this.ni = 0;
    this.P = new Float32Array(kap * 3); this.N = new Int8Array(kap * 3); this.C = new Uint8Array(kap * 3); this.D = new Uint8Array(kap); this.I = new Uint32Array(this.ik);
  }
  yer(nv, ni) {
    if (this.n + nv > this.kap) {
      let k = this.kap; while (this.n + nv > k) k *= 2;
      const b = (A, m) => { const y = new A.constructor(k * m); y.set(A); return y; };
      this.P = b(this.P, 3); this.N = b(this.N, 3); this.C = b(this.C, 3); this.D = b(this.D, 1); this.kap = k;
    }
    if (this.ni + ni > this.ik) { let k = this.ik; while (this.ni + ni > k) k *= 2; const y = new Uint32Array(k); y.set(this.I); this.I = y; this.ik = k; }
  }
  _k(x, y, z, nx, ny, nz, c, d) {
    const i = this.n++, P = this.P, N = this.N, Cc = this.C;
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    N[i * 3] = nx; N[i * 3 + 1] = ny; N[i * 3 + 2] = nz;
    Cc[i * 3] = c[0] >= 1 ? 255 : c[0] <= 0 ? 0 : (c[0] * 255 + 0.5) | 0;
    Cc[i * 3 + 1] = c[1] >= 1 ? 255 : c[1] <= 0 ? 0 : (c[1] * 255 + 0.5) | 0;
    Cc[i * 3 + 2] = c[2] >= 1 ? 255 : c[2] <= 0 ? 0 : (c[2] * 255 + 0.5) | 0;
    this.D[i] = d;
    return i;
  }
  // dışbükey düzlem çokgen K = [[x,y,z],...]; ön yüz (B-A)x(C-A) yönü. disa verilirse normal ondan uzağa bakacak biçimde çevrilir.
  yuz(K, c, d, disa = null) {
    const m = K.length; this.yer(m, (m - 2) * 3);
    let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0;
    for (let i = 0; i < m; i++) {
      const a = K[i], b = K[(i + 1) % m];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
      mx += a[0]; my += a[1]; mz += a[2];
    }
    let ters = false;
    if (disa && nx * (mx / m - disa[0]) + ny * (my / m - disa[1]) + nz * (mz / m - disa[2]) < 0) { ters = true; nx = -nx; ny = -ny; nz = -nz; }
    const L = Math.hypot(nx, ny, nz); if (L < 1e-9) return;
    const NX = Math.round((nx / L) * 127), NY = Math.round((ny / L) * 127), NZ = Math.round((nz / L) * 127);
    const b0 = this.n;
    const cok = Array.isArray(c[0]);
    for (let q = 0; q < m; q++) { const qq = ters ? m - 1 - q : q, v = K[qq]; this._k(v[0], v[1], v[2], NX, NY, NZ, cok ? c[qq] : c, d); }
    for (let q = 1; q < m - 1; q++) { this.I[this.ni++] = b0; this.I[this.ni++] = b0 + q; this.I[this.ni++] = b0 + q + 1; }
  }
  // yatay çokgen (iç bükey olabilir): p = [[x,z],...], y sabit; yukarı (ya da aşağı) bakar
  yatay(p, y, c, d, yukari = true) {
    const tri = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
    this.yer(p.length, tri.length * 3);
    const b0 = this.n, ny = yukari ? 127 : -127;
    for (const [x, z] of p) this._k(x, y, z, 0, ny, 0, c, d);
    for (const [a, b, e] of tri) {
      const A = p[a], B = p[b], E = p[e], yuk = (B[1] - A[1]) * (E[0] - A[0]) - (B[0] - A[0]) * (E[1] - A[1]) > 0;
      if (yuk === yukari) { this.I[this.ni++] = b0 + a; this.I[this.ni++] = b0 + b; this.I[this.ni++] = b0 + e; }
      else { this.I[this.ni++] = b0 + a; this.I[this.ni++] = b0 + e; this.I[this.ni++] = b0 + b; }
    }
  }
  geometri() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.C.slice(0, n * 3), 3, true));
    g.setAttribute('desen', new THREE.BufferAttribute(this.D.slice(0, n), 1));
    g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ---------------- malzeme: köşe rengi × dünya koordinatlı desen ----------------
let _malz = null, _bayrakM = null;
function malzeme() {
  if (_malz) return _malz;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 });
  m.userData.gece = { value: 0 };
  m.userData.kar = { value: 0 };
  m.userData.islak = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float desen;\nvarying float vDesen;\nvarying vec3 vDP;\nvarying vec3 vDN;\nvarying float vUz;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDesen = desen;
        vec4 kdW = modelMatrix * vec4(transformed, 1.0);
        vUz = length(kdW.xyz - cameraPosition);
        vDP = vec3(mod(kdW.x, 512.0), mod(kdW.y, 512.0), mod(kdW.z, 512.0)); // büyük koordinatta karma sayı bozulmasın
        vDN = normalize(mat3(modelMatrix) * normal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vDesen; varying vec3 vDP; varying vec3 vDN; varying float vUz;
        float kdH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float kdG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(kdH(i), kdH(i + vec2(1.0, 0.0)), f.x), mix(kdH(i + vec2(0.0, 1.0)), kdH(i + vec2(1.0, 1.0)), f.x), f.y); }
        uniform float uGece;
        uniform float uKar;
        uniform float uIslak;
        float koyDesen() {
          float d = floor(vDesen + 0.5);
          if (d < 0.5 || d > 8.5) return 1.0;
          float sol = smoothstep(110.0, 35.0, vUz);
          vec3 n = normalize(vDN);
          bool yatay = abs(n.y) > 0.72;
          vec2 p;
          if (yatay) p = vDP.xz; else { vec2 t = normalize(vec2(-n.z, n.x) + 1e-5); p = vec2(dot(vDP.xz, t), vDP.y); }
          float k = 1.0;
          // ince desen ekranda pikselden küçülünce söner (titreme / hare olmasın)
          float aa = clamp(1.0 - max(fwidth(p.x), fwidth(p.y)) * 7.0, 0.0, 1.0);
          if (d < 1.5) { // kaba taş örgü: sıra yüksekliği ve taş boyu oynar, açık harç, taş taş ton farkı
            float yb = p.y / 0.26;
            float sira = floor(yb);
            float gen = 0.3 + 0.26 * kdH(vec2(sira, 9.1));
            float xb = p.x / gen + kdH(vec2(sira, 3.7)) * 7.0 + (kdG(vec2(yb * 3.0, sira)) - 0.5) * 0.12;
            vec2 id = vec2(floor(xb), sira), f = vec2(fract(xb), fract(yb));
            float kenar = min(min(f.x, 1.0 - f.x) * gen, min(f.y, 1.0 - f.y) * 0.26);
            float harc = smoothstep(0.004, 0.024, kenar + (kdG(p * 13.0) - 0.5) * 0.018);
            float tas = (0.84 + 0.3 * kdH(id)) * (0.92 + 0.12 * kdG(p * 6.0 + id));
            k = mix(mix(1.0, 0.74, aa), 1.0, harc) * mix(1.0, tas, harc * (0.4 + 0.6 * aa));
          } else if (d < 2.5) { // briket 40 × 20 cm
            vec2 q = p / vec2(0.4, 0.2); q.x += mod(floor(q.y), 2.0) * 0.5;
            vec2 f = fract(q), id = floor(q), kn = min(f, 1.0 - f) * vec2(0.4, 0.2);
            k = mix(mix(1.0, 0.78, aa), 1.0, smoothstep(0.004, 0.013, min(kn.x, kn.y))) * (0.94 + 0.1 * kdH(id)) * (0.95 + 0.08 * kdG(p * 6.0));
          } else if (d < 3.5) { // sıva / badana: geniş lekeler, ince pürüz, yer yer kirlenme
            k = 0.91 + 0.09 * kdG(p * 0.8) + 0.05 * kdG(p * 7.0) - 0.05 * kdG(p * 23.0);
          } else if (d < 4.5) { // tezek kalıpları: sıra sıra yassı yuvarlak kekler
            vec2 q = p / vec2(0.3, 0.13); float sira = floor(q.y); q.x += mod(sira, 2.0) * 0.5 + kdH(vec2(sira, 1.0)) * 0.3;
            vec2 f = fract(q) - 0.5, id = floor(q);
            float e = length(f * vec2(1.0, 1.25));
            k = mix(mix(0.9, 0.6, aa), 1.1, smoothstep(0.56, 0.34, e)) * (0.8 + 0.32 * kdH(id)) * (0.9 + 0.14 * kdG(p * 11.0));
          } else if (d < 5.5) { // oluklu saç: oluklar eğim yönünde, 7,6 cm aralık; levha bindirmeleri
            float s, u;
            if (yatay) { vec2 eg = n.xz; float L = length(eg); vec2 t = L > 0.02 ? eg / L : vec2(1.0, 0.0); s = dot(vDP.xz, vec2(-t.y, t.x)); u = dot(vDP.xz, t); }
            else { s = p.x; u = p.y; }
            float aaS = clamp(1.0 - fwidth(s) / 0.03, 0.0, 1.0);
            k = 0.9 + 0.13 * sin(s * 6.2832 / 0.076) * aaS + 0.05 * kdG(vec2(s * 0.4, u * 0.4)) - 0.07 * smoothstep(0.96, 1.0, fract(u / 0.9)) * aa;
          } else if (d < 6.5) { // ot lifleri
            k = 0.8 + 0.3 * kdG(vec2(p.x * 14.0, p.y * 1.6)) + 0.12 * kdG(p * 40.0) - 0.06;
          } else if (d < 7.5) { // toprak dam: benekli, sıkıştırılmış toprak
            k = 0.88 + 0.16 * kdG(p * 0.7) + 0.08 * kdG(p * 5.0) - 0.04 * kdG(p * 19.0);
          } else { // tuğla 24 × 7,5 cm, açık harç
            vec2 q = p / vec2(0.24, 0.075); q.x += mod(floor(q.y), 2.0) * 0.5;
            vec2 f = fract(q), id = floor(q), kn = min(f, 1.0 - f) * vec2(0.24, 0.075);
            k = mix(mix(1.0, 1.35, aa), 1.0, smoothstep(0.004, 0.011, min(kn.x, kn.y))) * (0.88 + 0.2 * kdH(id));
          }
          return mix(1.0, k, sol);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= koyDesen();
        float kdKarM = 0.0;
        if (uKar > 0.005 && floor(vDesen + 0.5) < 8.5) {
          float kN = kdG(vDP.xz * 0.25 + 2.3);
          float yuk = smoothstep(0.45, 0.78, vDN.y + (kN - 0.5) * 0.2);
          kdKarM = yuk * smoothstep(0.08, 0.88, uKar + (kN - 0.5) * 0.3) * 0.96;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.97, 1.00) * (0.94 + 0.06 * kN), kdKarM);
        }
        if (uIslak > 0.005 && floor(vDesen + 0.5) < 8.5) {
          diffuseColor.rgb *= mix(1.0, 0.82, uIslak * (1.0 - uKar * 0.8) * (0.4 + 0.6 * clamp(vDN.y, 0.0, 1.0)));
        }`)
      // gece: evlerin bir kısmının pencereleri sıcak sarı yanar (ev ve kat başına: 7 m'lik hücre, 2,8 m'lik kat)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (kdKarM > 0.01) totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * kdKarM;
        if (uGece > 0.01 && floor(vDesen + 0.5) > 8.5) {
          vec3 hc = floor(vDP / vec3(7.0, 2.8, 7.0));
          float yanik = step(kdH(hc.xz + hc.y * 7.31), 0.58);
          totalEmissiveRadiance += vec3(1.0, 0.72, 0.4) * uGece * yanik * (1.2 + 0.4 * kdH(hc.zx));
        }`);
    sh.uniforms.uGece = m.userData.gece;
    sh.uniforms.uKar = m.userData.kar;
    sh.uniforms.uIslak = m.userData.islak;
  };
  m.customProgramCacheKey = () => 'koy-yapilari-5';
  _malz = m;
  return m;
}
let _bayrakDoku = null;
function bayrakMalzeme() {
  if (_bayrakM) return _bayrakM;
  const c = document.createElement('canvas'); c.width = 150; c.height = 100; const g = c.getContext('2d');
  g.fillStyle = '#e30a17'; g.fillRect(0, 0, 150, 100);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 50, 25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e30a17'; g.beginPath(); g.arc(56.25, 50, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 5 : 12.5; g.lineTo(80 + Math.cos(a) * r, 50 + Math.sin(a) * r); }
  g.fill();
  _bayrakDoku = new THREE.CanvasTexture(c); _bayrakDoku.colorSpace = THREE.SRGBColorSpace;
  _bayrakM = new THREE.MeshStandardMaterial({ map: _bayrakDoku, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 });
  return _bayrakM;
}

// ---------------- çokgen yardımcıları ----------------
function cokgenDuzelt(p) { // dışa bakan duvarlar için yön (shoelace < 0; x sağ, z aşağı) + neredeyse doğrusal / çok kısa köşeleri at
  let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  const q = a < 0 ? p.slice() : p.slice().reverse();
  const r = [];
  for (let i = 0; i < q.length; i++) {
    const A = q[(i - 1 + q.length) % q.length], B = q[i], Cc = q[(i + 1) % q.length];
    const cr = (B[0] - A[0]) * (Cc[1] - B[1]) - (B[1] - A[1]) * (Cc[0] - B[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]) * Math.hypot(Cc[0] - B[0], Cc[1] - B[1]);
    if (L > 0 && Math.abs(cr) / L > 0.05 && Math.hypot(B[0] - A[0], B[1] - A[1]) > 0.3) r.push(B);
  }
  return { p: r.length >= 3 ? r : q, alan: Math.abs(a) / 2 };
}
function enKucukDikdortgen(p) { // en küçük alanlı yönlü dikdörtgen: merkez, uzun eksen (ux,uz), yarı boylar a ≥ b
  let en = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!en || A < en.A) en = { A, ux, uz, um: (u0 + u1) / 2, vm: (v0 + v1) / 2, a: (u1 - u0) / 2, b: (v1 - v0) / 2 };
  }
  if (!en) return null;
  const cx = en.um * en.ux - en.vm * en.uz, cz = en.um * en.uz + en.vm * en.ux;
  return en.a >= en.b ? { cx, cz, ux: en.ux, uz: en.uz, a: en.a, b: en.b, A: en.A } : { cx, cz, ux: -en.uz, uz: en.ux, a: en.b, b: en.a, A: en.A };
}
const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const olcekle = (p, cx, cz, s) => p.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s]);

// ---------------- köy ----------------
export function koyYapilariKur(girdi, zemin, _THREE, secenek = {}) {
  const t0 = performance.now();
  const mobil = !!secenek.mobil;
  // çarpışma engelleri (araç ve yaya için): avlu duvarları, tezek ve ot yığınları, tarım makineleri — düz [x,z,x,z,...] çokgenler
  const engeller = [];
  const engelDikdortgen = (cx, cz, ux, uz, a, b) => { const vx = -uz, vz = ux; engeller.push([[-a, -b], [a, -b], [a, b], [-a, b]].flatMap(([u, v]) => [cx + ux * u + vx * v, cz + uz * u + vz * v])); };
  const engelDaire = (x, z, r) => { const p = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.push(x + Math.cos(a) * r, z + Math.sin(a) * r); } engeller.push(p); };
  // yol ve bina denetimi: verilmezse girdiden kendi dizinlerimiz (köy yollarının orta çizgisi ± 3,2 m, bina tabanları)
  const kAnah = (a, c) => (a + 32768) * 65536 + (c + 32768);
  let yolMu = secenek.yolMu, binaMi = secenek.binaMi;
  if (!binaMi) {
    const BK = 16, kova = new Map();
    girdi.binalar.forEach((b, i) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of b.taban) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const k = { p: b.taban, x0, x1, z0, z1 };
      for (let a = Math.floor(x0 / BK); a <= Math.floor(x1 / BK); a++) for (let c = Math.floor(z0 / BK); c <= Math.floor(z1 / BK); c++) { const an = kAnah(a, c); let L = kova.get(an); if (!L) kova.set(an, (L = [])); L.push(k); }
    });
    binaMi = (x, z) => { for (const k of kova.get(kAnah(Math.floor(x / BK), Math.floor(z / BK))) ?? []) if (x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1 && icindeMi(x, z, k.p)) return true; return false; };
  }
  if (!yolMu) {
    const YK = 20, kova = new Map(), YAR = 3.2;
    for (const c of girdi.yollar ?? []) for (let i = 1; i < c.length; i++) {
      const [ax, az] = c[i - 1], [bx, bz] = c[i], sg = { ax, az, bx, bz };
      for (let a = Math.floor((Math.min(ax, bx) - YAR) / YK); a <= Math.floor((Math.max(ax, bx) + YAR) / YK); a++) for (let cc = Math.floor((Math.min(az, bz) - YAR) / YK); cc <= Math.floor((Math.max(az, bz) + YAR) / YK); cc++) { const an = kAnah(a, cc); let L = kova.get(an); if (!L) kova.set(an, (L = [])); L.push(sg); }
    }
    yolMu = (x, z) => {
      for (const s of kova.get(kAnah(Math.floor(x / YK), Math.floor(z / YK))) ?? []) { const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / L2)); if (Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) < YAR) return true; }
      const t = zemin.zeminTuru?.(x, z); return t === 'asfalt' || t === 'stabilize';
    };
  }
  const yer = (x, z) => zemin.y(x, z);
  const B = new Kurucu(mobil ? 1 << 14 : 1 << 16);
  const dagilim = {}; let _son = 0, _ad = null; const say = (ad) => { if (_ad) dagilim[_ad] = (dagilim[_ad] ?? 0) + (B.ni - _son) / 3; _ad = ad; _son = B.ni; };

  // ---- şekil yardımcıları ----
  // duvar: p (shoelace < 0) kenarları boyunca dikey yüzler; alt ve üst sabit
  const duvarlar = (p, y0, y1, c, d, kir = 0.8) => { // alt köşeler koyu: dipte toz, sıçrayan çamur
    const ca = T(K2(c, C.toz, 0.25), kir), cs = [ca, ca, c, c];
    for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; B.yuz([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], kir < 1 ? cs : c, d); }
  };
  // yönlü kutu (merkez cx,cz; uzun eksen ux,uz; yarı boylar a,b; y0..y1); alt yüz isteğe bağlı
  const kutu = (cx, cz, ux, uz, a, b, y0, y1, c, d, alt = false, cUst = c, dUst = d) => {
    const vx = -uz, vz = ux, P = (u, v, y) => [cx + ux * u + vx * v, y, cz + uz * u + vz * v], ic = [cx, (y0 + y1) / 2, cz];
    const k = [[-a, -b], [a, -b], [a, b], [-a, b]];
    for (let i = 0; i < 4; i++) { const [u1, v1] = k[i], [u2, v2] = k[(i + 1) % 4]; B.yuz([P(u1, v1, y0), P(u2, v2, y0), P(u2, v2, y1), P(u1, v1, y1)], c, d, ic); }
    B.yuz(k.map(([u, v]) => P(u, v, y1)), cUst, dUst, ic);
    if (alt) B.yuz(k.map(([u, v]) => P(u, v, y0)), c, d, ic);
  };
  // yerel çerçevede kutu (makineler için): u0..u1 ileri, v0..v1 yan, y0..y1 (zemin yüksekliğine göre)
  const yerelKutu = (o, u0, u1, v0, v1, y0, y1, c, d = D_DUZ) => {
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    kutu(o.x + o.ux * um - o.uz * vm, o.z + o.uz * um + o.ux * vm, o.ux, o.uz, (u1 - u0) / 2, (v1 - v0) / 2, o.y + y0, o.y + y1, c, d, y0 > 0.15);
  };
  // dönel yüzey: profil [[r, h], ...] (alttan üste), seg dilim; renk ring indeksine göre işlev olabilir
  const torna = (cx, y0, cz, profil, seg, c, d, aci0 = 0) => {
    for (let j = 0; j < profil.length - 1; j++) {
      const [r0, h0] = profil[j], [r1, h1] = profil[j + 1], cc = typeof c === 'function' ? c(j) : c, dd = typeof d === 'function' ? d(j) : d;
      const dr = r1 - r0, dh = h1 - h0, rm = (r0 + r1) / 2, hm = y0 + (h0 + h1) / 2;
      for (let i = 0; i < seg; i++) {
        const a0 = aci0 + (i / seg) * Math.PI * 2, a1 = aci0 + ((i + 1) / seg) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const am = (a0 + a1) / 2, ca = Math.cos(am), sa = Math.sin(am), disa = [cx + ca * rm - ca * dh * 50, hm + dr * 50, cz + sa * rm - sa * dh * 50]; // dış normalin tersi yönde uzak nokta
        if (r1 < 1e-3) B.yuz([[cx + c0 * r0, y0 + h0, cz + s0 * r0], [cx, y0 + h1, cz], [cx + c1 * r0, y0 + h0, cz + s1 * r0]], cc, dd, disa);
        else if (r0 < 1e-3) B.yuz([[cx, y0 + h0, cz], [cx + c0 * r1, y0 + h1, cz + s0 * r1], [cx + c1 * r1, y0 + h1, cz + s1 * r1]], cc, dd, disa);
        else B.yuz([[cx + c0 * r0, y0 + h0, cz + s0 * r0], [cx + c0 * r1, y0 + h1, cz + s0 * r1], [cx + c1 * r1, y0 + h1, cz + s1 * r1], [cx + c1 * r0, y0 + h0, cz + s1 * r0]], cc, dd, disa);
      }
    }
  };
  // teker: yerel çerçevede ekseni yan (v) yönünde silindir
  const teker = (o, u, v, yc, r, w, seg = mobil ? 6 : 8) => {
    const vx = -o.uz, vz = o.ux, mx = o.x + o.ux * u + vx * v, mz = o.z + o.uz * u + vz * v, my = o.y + yc, ic = [mx, my, mz];
    const nokta = (t, s) => [mx + o.ux * Math.cos(t) * r + vx * s, my + Math.sin(t) * r, mz + o.uz * Math.cos(t) * r + vz * s];
    for (let i = 0; i < seg; i++) { const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2; B.yuz([nokta(t0, -w / 2), nokta(t1, -w / 2), nokta(t1, w / 2), nokta(t0, w / 2)], C.lastik, D_DUZ, ic); }
    for (const s of [-w / 2, w / 2]) B.yuz(Array.from({ length: seg }, (_, i) => nokta((i / seg) * Math.PI * 2, s)), C.metal, D_DUZ, ic);
  };
  // duvar düzleminde (kenar a→b, dışa normal (-tz, tx)) s0..s1, y0..y1 dörtgeni, o kadar dışarıda
  const duvarUstu = (ax, az, tx, tz, s0, s1, y0, y1, o, c, d = D_DUZ) => {
    const nx = -tz, nz = tx, P = (s, y) => [ax + tx * s + nx * o, y, az + tz * s + nz * o];
    B.yuz([P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1)], c, d);
  };
  // kuru taş duvar: sürekli şerit (iki yan + üst), üstü dalgalı (taş taş); uçlarda kapak. Nokta aralığı zemine göre 1,5–6 m.
  const kuruDuvar = (ax, az, bx, bz, yuk, kal, c = C.avlu) => {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.6) return;
    const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * kal / 2, nz = tx * kal / 2, cc = T(c, 0.9 + 0.2 * H(ax, az, 72));
    engelDikdortgen((ax + bx) / 2, (az + bz) / 2, tx, tz, L / 2, Math.max(0.4, kal / 2)); // çarpışma: hızlı araç içinden geçmesin diye biraz kalın
    const S = [0]; let son = 0, ySon = yer(ax, az);
    for (let s = 1.5; s < L; s += 1.5) { const y = yer(ax + tx * s, az + tz * s); if (s - son >= 7.5 || Math.abs(y - ySon) > 0.4) { S.push(s); son = s; ySon = y; } }
    if (L - son > 0.3) S.push(L); else S[S.length - 1] = L;
    const N = S.map((s) => { const x = ax + tx * s, z = az + tz * s, y = yer(x, z); return { x, z, alt: y - 0.35, ust: y + yuk * (0.85 + 0.3 * H(x, z, 71)) }; });
    for (let i = 0; i < N.length - 1; i++) {
      const A = N[i], Bq = N[i + 1];
      B.yuz([[A.x + nx, A.alt, A.z + nz], [A.x + nx, A.ust, A.z + nz], [Bq.x + nx, Bq.ust, Bq.z + nz], [Bq.x + nx, Bq.alt, Bq.z + nz]], cc, D_TAS, [A.x - nx * 50, A.ust, A.z - nz * 50]);
      B.yuz([[A.x - nx, A.alt, A.z - nz], [A.x - nx, A.ust, A.z - nz], [Bq.x - nx, Bq.ust, Bq.z - nz], [Bq.x - nx, Bq.alt, Bq.z - nz]], cc, D_TAS, [A.x + nx * 50, A.ust, A.z + nz * 50]);
      B.yuz([[A.x + nx, A.ust, A.z + nz], [A.x - nx, A.ust + 0.04, A.z - nz], [Bq.x - nx, Bq.ust + 0.04, Bq.z - nz], [Bq.x + nx, Bq.ust, Bq.z + nz]], T(cc, 1.06), D_TAS, [(A.x + Bq.x) / 2, A.ust - 50, (A.z + Bq.z) / 2]);
    }
    for (const [Q, yon] of [[N[0], -1], [N[N.length - 1], 1]]) B.yuz([[Q.x + nx, Q.alt, Q.z + nz], [Q.x - nx, Q.alt, Q.z - nz], [Q.x - nx, Q.ust, Q.z - nz], [Q.x + nx, Q.ust, Q.z + nz]], cc, D_TAS, [Q.x - tx * yon * 50, Q.ust, Q.z - tz * yon * 50]);
  };

  // ---- yapılar ----
  const evler = []; // makineler ve avlu öğeleri için
  const bayraklar = [];
  const yolaYakinKenar = (p, cx, cz) => { // kapı: yola en yakın kenar; yol yoksa köy merkezine bakan kenar
    let en = -1, enD = Infinity, enIyi = -1, enDot = -Infinity;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 1.6) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (let dd = 2; dd <= 26; dd += 4) if (yolMu(mx + nx * dd, mz + nz * dd)) { if (dd < enD) { enD = dd; en = i; } break; }
      const dm = Math.hypot(girdi.x - mx, girdi.z - mz) || 1, dt = (nx * (girdi.x - mx) + nz * (girdi.z - mz)) / dm + L * 0.02;
      if (dt > enDot) { enDot = dt; enIyi = i; }
    }
    return en >= 0 ? en : enIyi >= 0 ? enIyi : 0;
  };
  const pencereKur = (ax, az, tx, tz, s, y0, w, h, cer, kepenk, denizlik = true) => {
    if (!mobil) duvarUstu(ax, az, tx, tz, s - w / 2 - 0.07, s + w / 2 + 0.07, y0 - 0.07, y0 + h + 0.07, 0.025, cer);
    duvarUstu(ax, az, tx, tz, s - w / 2, s + w / 2, y0, y0 + h, 0.04, C.cam, D_CAM);
    if (!mobil) {
      // denizlik
      const nx = -tz, nz = tx, P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
      if (denizlik) B.yuz([P(s - w / 2 - 0.1, y0 - 0.07, 0.14), P(s + w / 2 + 0.1, y0 - 0.07, 0.14), P(s + w / 2 + 0.1, y0 - 0.07, 0.0), P(s - w / 2 - 0.1, y0 - 0.07, 0.0)], T(cer, 0.92), D_DUZ, [ax + tx * s, y0 - 5, az + tz * s]);
      if (kepenk) { duvarUstu(ax, az, tx, tz, s - w / 2 - 0.07 - w / 2, s - w / 2 - 0.07, y0, y0 + h, 0.035, kepenk); duvarUstu(ax, az, tx, tz, s + w / 2 + 0.07, s + w / 2 + 0.07 + w / 2, y0, y0 + h, 0.035, kepenk); }
    }
  };
  const anten = (x, y, z, r, az) => { // çanak anten: direk + güneye ve yukarı bakan çanak (Türksat yönü kabaca güney)
    const el = 0.62, dx = Math.sin(az) * Math.cos(el), dy = Math.sin(el), dz = Math.cos(az) * Math.cos(el);
    const e1x = Math.cos(az), e1z = -Math.sin(az), e2x = -dy * Math.sin(az), e2y = Math.cos(el), e2z = -dy * Math.cos(az);
    const my = y + 0.75, kos = [], arka = [];
    const n = mobil ? 5 : 6;
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; kos.push([x + e1x * c1 + e2x * s1, my + e2y * s1, z + e1z * c1 + e2z * s1]); }
    const merkez = [x - dx * r * 0.25, my - dy * r * 0.25, z - dz * r * 0.25];
    for (let i = 0; i < n; i++) { B.yuz([merkez, kos[i], kos[(i + 1) % n]], C.anten, D_DUZ, [x - dx * 5, my - dy * 5, z - dz * 5]); arka.push(kos[i]); }
    B.yuz(arka, C.antenArka, D_DUZ, [x + dx * 5, my + dy * 5, z + dz * 5]);
    const px = x - dx * 0.15, pz = z - dz * 0.15; // direk: iki çapraz ince yüz
    B.yuz([[px - 0.04, y, pz], [px + 0.04, y, pz], [px + 0.04, my, pz], [px - 0.04, my, pz]], C.metal, D_DUZ, [px, my, pz - 5]);
    B.yuz([[px, y, pz - 0.04], [px, y, pz + 0.04], [px, my, pz + 0.04], [px, my, pz - 0.04]], C.metal, D_DUZ, [px - 5, my, pz]);
  };
  const baca = (x, y, z, ux, uz, c, d, yuk = 0.9) => {
    kutu(x, z, ux, uz, 0.24, 0.24, y - 0.1, y + yuk, c, d);
    const vx = -uz, vz = ux, P = (u, v) => [x + ux * u + vx * v, y + yuk + 0.08, z + uz * u + vz * v];
    B.yuz([P(-0.31, -0.31), P(0.31, -0.31), P(0.31, 0.31), P(-0.31, 0.31)], C.bacaBas, D_DUZ, [x, y - 50, z]);
  };
  const soba = (x, y, z, ux, uz) => { // siyah soba borusu, ucu dirsekli
    kutu(x, z, ux, uz, 0.06, 0.06, y - 0.05, y + 1.05, C.siyah, D_DUZ);
    kutu(x + ux * 0.18, z + uz * 0.18, ux, uz, 0.22, 0.06, y + 0.95, y + 1.07, C.siyah, D_DUZ, true);
  };
  const tezekKubbe = (x, z, r, h) => {
    engelDaire(x, z, r * 0.95);
    const y = yer(x, z) - 0.12, c = T(C.tezek, 0.85 + 0.3 * H(x, z, 81));
    torna(x, y, z, mobil ? [[r, 0], [r * 0.92, h * 0.55], [r * 0.45, h * 0.9], [0, h]] : [[r, 0], [r * 1.02, h * 0.3], [r * 0.86, h * 0.65], [r * 0.45, h * 0.9], [0, h]], 6, c, D_TEZEK, H(z, x, 82) * 6);
  };
  const otYigini = (x, z, r, h, branda) => {
    engelDaire(x, z, r * 0.95);
    const y = yer(x, z) - 0.15, c = T(K2(C.ot, C.ot2, H(x, z, 91)), 0.9 + 0.2 * H(z, x, 92));
    const bc = branda === 1 ? C.brandaBeyaz : branda === 2 ? C.brandaMavi : null;
    torna(x, y, z, [[r, 0], [r * 0.99, h * 0.3], [r * 0.86, h * 0.55], [r * 0.6, h * 0.78], [r * 0.3, h * 0.93], [0, h]], mobil ? 7 : 10, (j) => (bc && j >= 2 ? bc : c), (j) => (bc && j >= 2 ? D_SIVA : D_OT), H(x, z, 93) * 6);
  };
  // beşik çatı (dikdörtgen üzerine, uzun eksen boyunca sırt); alınlıklar duvar renginde
  const besikCati = (rc, y, sirt, c, alinlikC, alinlikD, sacak = 0.35, altYuz = true) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux;
    const P = (u, v, h) => [cx + ux * u + vx * v, y + h, cz + uz * u + vz * v], alt = [cx, y - 50, cz];
    B.yuz([P(-a, -b, -0.12), P(-a, 0, sirt), P(a, 0, sirt), P(a, -b, -0.12)], c, D_SAC, alt);
    B.yuz([P(a, b, -0.12), P(a, 0, sirt), P(-a, 0, sirt), P(-a, b, -0.12)], c, D_SAC, alt);
    if (altYuz && !mobil) { // saçak altı (alttan bakınca gök görünmesin)
      const g = T(c, 0.55), ust = [cx, y + 50, cz];
      B.yuz([P(-a, -b, -0.15), P(-a, 0, sirt - 0.03), P(a, 0, sirt - 0.03), P(a, -b, -0.15)], g, D_DUZ, ust);
      B.yuz([P(a, b, -0.15), P(a, 0, sirt - 0.03), P(-a, 0, sirt - 0.03), P(-a, b, -0.15)], g, D_DUZ, ust);
    }
    for (const s of [-1, 1]) B.yuz([P(s * rc.a, -rc.b, 0), P(s * rc.a, rc.b, 0), P(s * rc.a, 0, sirt - 0.1)], alinlikC, alinlikD, [cx, y, cz]);
  };
  // tek eğimli çatı: kısa eksen boyunca yüksek yandan (yon) alçak yana iner; yan alınlıklar ve yüksek yanın duvar şeridi duvar renginde
  const tekEgimCati = (rc, y, yuk, c, duvarC, duvarD, yon = 1, sacak = 0.35) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux;
    const P = (u, v, h) => [cx + ux * u + vx * v * yon, y + h, cz + uz * u + vz * v * yon], ic = [cx, y, cz];
    const hAt = (v) => yuk + ((v + b) / (2 * b)) * (-0.12 - yuk); // v = -b yüksek, +b alçak
    B.yuz([P(-a, -b, hAt(-b)), P(a, -b, hAt(-b)), P(a, b, hAt(b)), P(-a, b, hAt(b))], c, D_SAC, [cx, y - 50, cz]);
    if (!mobil) B.yuz([P(-a, -b, hAt(-b) - 0.04), P(a, -b, hAt(-b) - 0.04), P(a, b, hAt(b) - 0.04), P(-a, b, hAt(b) - 0.04)], T(c, 0.55), D_DUZ, [cx, y + 50, cz]);
    const hy = hAt(-rc.b), ha = hAt(rc.b);
    for (const s of [-1, 1]) B.yuz([P(s * rc.a, -rc.b, 0), P(s * rc.a, rc.b, 0), P(s * rc.a, rc.b, Math.max(0, ha)), P(s * rc.a, -rc.b, hy)].filter((q, i) => !(i === 2 && ha <= 0.01)), duvarC, duvarD, ic);
    B.yuz([P(-rc.a, -rc.b, 0), P(rc.a, -rc.b, 0), P(rc.a, -rc.b, hy), P(-rc.a, -rc.b, hy)], duvarC, duvarD, ic);
  };
  // kırma çatı: dört eğimli yüz (sırt uzun eksende), saçaklı
  const kirmaCati = (rc, y, sirt, c, sacak = 0.4) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux, r = Math.max(0, a - b);
    const P = (u, v, h) => [cx + ux * u + vx * v, y + h, cz + uz * u + vz * v], alt = [cx, y - 50, cz];
    B.yuz([P(-a, -b, -0.12), P(-r, 0, sirt), P(r, 0, sirt), P(a, -b, -0.12)].filter((q, i, A) => !(i === 2 && r < 0.01)), c, D_SAC, alt);
    B.yuz([P(a, b, -0.12), P(r, 0, sirt), P(-r, 0, sirt), P(-a, b, -0.12)].filter((q, i, A) => !(i === 2 && r < 0.01)), c, D_SAC, alt);
    B.yuz([P(a, -b, -0.12), P(r, 0, sirt), P(a, b, -0.12)], c, D_SAC, alt);
    B.yuz([P(-a, b, -0.12), P(-r, 0, sirt), P(-a, -b, -0.12)], c, D_SAC, alt);
    if (!mobil) { const g = T(c, 0.55); B.yuz([P(-a, -b, -0.15), P(a, -b, -0.15), P(a, b, -0.15), P(-a, b, -0.15)], g, D_DUZ, [cx, y + 50, cz]); }
  };
  // düz toprak dam: dışa hafif taşan döşeme, kenarı kalkık (ortası 8 cm çukur)
  const toprakDam = (p, cx, cz, alan, y, c) => {
    const s = 1 + 0.16 / Math.max(2, Math.sqrt(alan)), pd = olcekle(p, cx, cz, s);
    duvarlar(pd, y - 0.08, y + 0.3, T(c, 0.92), D_TOPRAK);
    if (mobil) { B.yatay(pd, y + 0.3, c, D_TOPRAK); return; }
    const pi = olcekle(p, cx, cz, 1 - 0.45 / Math.max(2, Math.sqrt(alan)));
    for (let i = 0; i < pd.length; i++) { const j = (i + 1) % pd.length; B.yuz([[pd[i][0], y + 0.3, pd[i][1]], [pd[j][0], y + 0.3, pd[j][1]], [pi[j][0], y + 0.3, pi[j][1]], [pi[i][0], y + 0.3, pi[i][1]]], T(C.damKenar, 0.95 + 0.1 * H(cx, cz, 5)), D_TOPRAK, [cx, y - 50, cz]); }
    for (let i = 0; i < pi.length; i++) { const j = (i + 1) % pi.length; B.yuz([[pi[j][0], y + 0.22, pi[j][1]], [pi[i][0], y + 0.22, pi[i][1]], [pi[i][0], y + 0.3, pi[i][1]], [pi[j][0], y + 0.3, pi[j][1]]], T(c, 0.85), D_TOPRAK, null); }
    B.yatay(pi, y + 0.22, c, D_TOPRAK);
  };

  for (const b of girdi.binalar) {
    const { p, alan } = cokgenDuzelt(b.taban);
    if (p.length < 3 || alan < 8) continue;
    let cx = 0, cz = 0; for (const [x, z] of p) { cx += x; cz += z; } cx /= p.length; cz /= p.length;
    const r1 = H(cx, cz, 1), r2 = H(cx, cz, 2), r3 = H(cx, cz, 3), r4 = H(cx, cz, 4), r5 = H(cx, cz, 5), r6 = H(cx, cz, 6);
    let yMin = yer(cx, cz), yMax = yMin;
    for (const [x, z] of p) { const y = yer(x, z); if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
    const rc = enKucukDikdortgen(p), dik = rc && alan / rc.A > 0.8 && rc.a < 26;
    const tur = b.tur, kapiK = yolaYakinKenar(p, cx, cz);
    const temelUst = yMax + 0.2, alt = yMin - 0.35;
    say(tur === 'cami' || tur === 'okul' ? tur : 'duvar');

    if (tur === 'cami') {
      const tas = r1 < 0.55, govdeC = tas ? T(C.tas3, 0.95 + 0.1 * r2) : C.beyaz, govdeD = tas ? D_TAS : D_SIVA, ust = temelUst + 5.4;
      duvarlar(p, alt, temelUst, C.temel, D_TAS); duvarlar(p, temelUst, ust, govdeC, govdeD);
      if (dik) kirmaCati(rc, ust, Math.min(2.6, 0.8 + rc.b * 0.22), r3 < 0.6 ? C.camiCati : C.galvaniz, 0.5); else toprakDam(p, cx, cz, alan, ust, C.dam);
      for (let i = 0; i < p.length; i++) { // uzun, sivri kemerli pencereler
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 3) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, n = Math.max(1, Math.floor(L / 3.2));
        for (let k = 0; k < n; k++) {
          const s = (L * (k + 0.5)) / n, y0 = temelUst + 1.5, w = 0.5, h = 1.9, P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
          if (i === kapiK && k === Math.floor(n / 2)) { // kapı + saçak
            duvarUstu(ax, az, tx, tz, s - 0.75, s + 0.75, temelUst, temelUst + 2.5, 0.04, C.kapiAhsap);
            B.yuz([P(s - 1.3, temelUst + 3.0, 0), P(s + 1.3, temelUst + 3.0, 0), P(s + 1.3, temelUst + 2.8, 1.6), P(s - 1.3, temelUst + 2.8, 1.6)], C.galvaniz, D_SAC, [ax + tx * s, temelUst - 50, az + tz * s]);
            continue;
          }
          if (!mobil) B.yuz([P(s - w - 0.08, y0 - 0.08, 0.025), P(s + w + 0.08, y0 - 0.08, 0.025), P(s + w + 0.08, y0 + h, 0.025), P(s, y0 + h + w + 0.25, 0.025), P(s - w - 0.08, y0 + h, 0.025)], C.cerBeyaz, D_DUZ);
          B.yuz([P(s - w, y0, 0.04), P(s + w, y0, 0.04), P(s + w, y0 + h, 0.04), P(s, y0 + h + w * 0.85, 0.04), P(s - w, y0 + h, 0.04)], C.cam, D_CAM);
        }
      }
      // minare: kare kaide, sekizgen gövde, şerefe, üst gövde, kurşun külah, alem
      const mrc = rc ?? { cx, cz, ux: 1, uz: 0, a: 3, b: 3 }, vx = -mrc.uz, vz = mrc.ux, yan = r4 < 0.5 ? 1 : -1;
      const mx = mrc.cx + mrc.ux * (mrc.a + 1.0) + vx * (mrc.b - 1.0) * yan, mz = mrc.cz + mrc.uz * (mrc.a + 1.0) + vz * (mrc.b - 1.0) * yan, my = yer(mx, mz) - 0.2;
      const mc = tas ? C.tas3 : C.minare, md = tas ? D_TAS : D_SIVA, sg = mobil ? 6 : 8;
      kutu(mx, mz, mrc.ux, mrc.uz, 0.95, 0.95, my, my + 2.6, mc, md);
      torna(mx, my + 2.6, mz, [[0.95, 0], [0.82, 0.3], [0.82, 8.4], [1.25, 8.8], [1.28, 9.15]], sg, mc, md, Math.PI / 8);
      torna(mx, my + 11.75, mz, [[1.28, 0], [1.2, 0.0001], [1.2, 0.75], [0.7, 0.75], [0.7, 3.0]], sg, (j) => (j === 1 ? C.cerBeyaz : mc), md, Math.PI / 8);
      torna(mx, my + 14.75, mz, [[0.84, 0], [0.84, 0.15], [0, 3.4]], sg, C.kulah, D_DUZ, Math.PI / 8);
      kutu(mx, mz, 1, 0, 0.03, 0.03, my + 18.1, my + 18.8, C.alem, D_DUZ);
      torna(mx, my + 18.75, mz, [[0.001, 0], [0.13, 0.12], [0.001, 0.25]], 6, C.alem, D_DUZ);
      continue;
    }

    if (tur === 'okul') {
      const kat = Math.max(1, Math.min(3, b.kat ?? (alan > 320 ? 2 : 1))), ust = temelUst + 0.4 + kat * 3.1;
      duvarlar(p, alt, temelUst + 0.4, C.temel, D_TAS); duvarlar(p, temelUst + 0.4, ust, C.okul, D_SIVA);
      if (dik) {
        const sirt = Math.min(2.2, 0.5 + rc.b * 0.13);
        besikCati(rc, ust, sirt, C.galvaniz, C.okul, D_SIVA, 0.45);
        const nb = rc.a > 9 ? 3 : 2;
        for (let k = 0; k < nb; k++) { const u = (-0.6 + (1.2 * k) / Math.max(1, nb - 1)) * rc.a * 0.8; baca(rc.cx + rc.ux * u, ust + sirt - 0.2, rc.cz + rc.uz * u, rc.ux, rc.uz, C.tugla, D_BRIKET, 1.0); }
      } else toprakDam(p, cx, cz, alan, ust, C.dam);
      for (let i = 0; i < p.length; i++) {
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 2.6) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, n = Math.max(1, Math.floor(L / 2.9));
        for (let k = 0; k < n; k++) {
          const s = (L * (k + 0.5)) / n;
          if (i === kapiK && k === Math.floor(n / 2)) {
            duvarUstu(ax, az, tx, tz, s - 0.7, s + 0.7, temelUst + 0.4, temelUst + 2.6, 0.04, C.kapiMetal);
            // beton sahanlık ve basamaklar (081.jpg)
            const nx = -tz, nz = tx, yb = yer(ax + tx * s + nx * 2, az + tz * s + nz * 2), fark = temelUst + 0.4 - yb, adim = Math.max(1, Math.min(8, Math.round(fark / 0.17)));
            kutu(ax + tx * s + nx * 0.5, az + tz * s + nz * 0.5, tx, tz, 1.4, 0.5, yb - 0.3, temelUst + 0.42, C.beton, D_SIVA);
            for (let q = 1; q < adim; q++) { const o = 1.0 + 0.3 * (q - 0.5), yy = temelUst + 0.42 - (fark * q) / adim; kutu(ax + tx * s + nx * o, az + tz * s + nz * o, tx, tz, 1.4, 0.15, yb - 0.3, yy, C.beton, D_SIVA); }
            continue;
          }
          for (let kk = 0; kk < kat; kk++) pencereKur(ax, az, tx, tz, s, temelUst + 1.4 + kk * 3.1, 1.15, 1.3, C.cerBeyaz, C.kepenkYesil);
        }
      }
      if (rc) { // bayrak direği: kapı tarafında, binadan 6 m önde
        const [ax, az] = p[kapiK], [bx, bz] = p[(kapiK + 1) % p.length], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
        const fx = (ax + bx) / 2 + nx * 6 + ((bx - ax) / L) * 3, fz = (az + bz) / 2 + nz * 6 + ((bz - az) / L) * 3, fy = yer(fx, fz);
        if (!yolMu(fx, fz)) { torna(fx, fy - 0.2, fz, [[0.18, 0], [0.18, 0.4], [0.05, 0.4], [0.04, 9.2], [0.07, 9.25], [0.001, 9.4]], 6, C.direk, D_DUZ); bayraklar.push([fx, fy + 9.1, fz]); }
      }
      continue;
    }

    // ---- ev ve ahır ----
    const ahir = tur === 'ahir';
    // kat sayısı: veri ya da oyuncunun "Evini düzenle" seçimi (1–3); yoksa büyük evlerin bir kısmı iki katlı
    const kat = Math.max(1, Math.min(3, Math.round(b.kat ?? (!ahir && alan > 85 && r2 < 0.14 ? 2 : 1)))), ikiKat = kat >= 2;
    let duvarC, duvarD, cerC = r5 < 0.3 ? C.cerMavi : r5 < 0.8 ? C.cerBeyaz : C.cerAhsap;
    if (b.duvar && DUVAR_TUR[b.duvar]) { // oyuncunun seçtiği duvar (renk verilmişse o)
      const dt = DUVAR_TUR[b.duvar]; duvarD = dt.d; duvarC = b.duvarRenk ? R(b.duvarRenk) : dt.c;
      if (ikiKat && duvarD === D_SIVA) cerC = r5 < 0.7 ? C.cerMavi : C.cerBeyaz;
    } else if (ahir) { duvarC = T(r1 < 0.75 ? C.tas2 : C.toprakSiva, 0.9 + 0.2 * r3); duvarD = r1 < 0.75 ? D_TAS : D_SIVA; }
    else if (ikiKat) { duvarC = r1 < 0.6 ? C.beyaz : C.griSiva; duvarD = D_SIVA; cerC = r5 < 0.7 ? C.cerMavi : C.cerBeyaz; }
    else if (r1 < 0.55) { duvarC = T(K2(C.tas, r3 < 0.5 ? C.tas2 : C.tas3, r4), 0.92 + 0.16 * r6); duvarD = D_TAS; }
    else if (r1 < 0.7) { duvarC = T(C.beyaz, 0.95 + 0.06 * r6); duvarD = D_SIVA; }
    else if (r1 < 0.8) { duvarC = C.griSiva; duvarD = D_SIVA; }
    else if (r1 < 0.92) { duvarC = C.briket; duvarD = D_BRIKET; }
    else { duvarC = C.toprakSiva; duvarD = D_SIVA; }
    const katY = ahir ? 2.4 : 2.75, ust = temelUst + kat * katY + (kat - 1) * 0.25;
    if (yMax - yMin > 0.3 || duvarD !== D_TAS) { duvarlar(p, alt, temelUst, T(C.temel, 0.92 + 0.15 * r4), D_TAS); duvarlar(p, temelUst, ust, duvarC, duvarD); }
    else duvarlar(p, alt, ust, duvarC, duvarD); // düz yerde taş ev: temel bandı gövdeyle aynı örgü
    for (let kk = 1; kk < kat; kk++) duvarlar(olcekle(p, cx, cz, 1 + 0.05 / Math.sqrt(alan)), temelUst + kk * (katY + 0.25) - 0.25, temelUst + kk * (katY + 0.25) - 0.03, C.beton, D_SIVA, 1); // kat döşemesi hattı
    // çatı: OSM çatı bilgisi varsa o; yoksa çoğu düz toprak dam, yenilerde ve badanalılarda oluklu saç
    say('cati');
    let catiTur = b.cati === 'gabled' ? 'besik' : b.cati === 'hipped' ? 'kirma' : b.cati === 'shed' ? 'tek' : b.cati === 'flat' ? 'dam' : null;
    if (!catiTur) catiTur = !dik || ahir ? 'dam' : (ikiKat ? r3 < 0.6 : duvarD === D_SIVA ? r3 < 0.35 : r3 < 0.12) ? (rc.a / rc.b < 1.35 ? 'kirma' : 'besik') : 'dam';
    if (catiTur !== 'dam' && !rc) catiTur = 'dam';
    // kapı cephesi kısa eksenin hangi yanında (tek eğimli çatıda kapı yanı yüksek, arkaya iner)
    const kapiYan = rc ? (() => { const [ax, az] = p[kapiK], [bx, bz] = p[(kapiK + 1) % p.length]; return (-(bz - az)) * -rc.uz + (bx - ax) * rc.ux > 0 ? 1 : -1; })() : 1;
    const sacC = b.catiRenk ? R(b.catiRenk) : r6 < 0.62 ? T(C.galvaniz, 0.9 + 0.15 * r4) : r6 < 0.76 ? C.sacMavi : r6 < 0.9 ? C.sacKirmizi : C.sacYesil;
    let sirtY = ust + 0.3;
    if (catiTur === 'besik') { const s = Math.min(1.8, 0.35 + rc.b * 0.16); besikCati(rc, ust, s, sacC, duvarC, duvarD); sirtY = ust + s; }
    else if (catiTur === 'kirma') { const s = Math.min(2.0, 0.4 + rc.b * 0.22); kirmaCati(rc, ust, s, sacC); sirtY = ust + s; }
    else if (catiTur === 'tek') { const s = Math.min(1.6, 0.3 + rc.b * 0.16); tekEgimCati(rc, ust, s, sacC, duvarC, duvarD, -kapiYan); sirtY = ust + s; }
    else toprakDam(p, cx, cz, alan, ust, b.cati === 'flat' && b.catiRenk ? R(b.catiRenk) : T(C.dam, 0.9 + 0.18 * r2));

    say('pencere');
    let kapiS = null;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 2.2) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      const kapida = i === kapiK, hk = H(cx + i * 1.7, cz, 14);
      const n = kapida ? (ahir ? 1 + Math.floor(L / 4.5) : Math.max(1, Math.floor((L - 0.6) / 2.9))) : mobil ? 0 : ahir ? (hk < 0.4 && L > 5 ? 1 : 0) : L > 3.4 && hk < (ikiKat ? 0.75 : 0.45) ? (L > 8 ? 2 : 1) : 0;
      for (let k = 0; k < n; k++) {
        const s = (L * (k + 0.5)) / n;
        if (kapida && k === Math.floor(n / 2)) {
          const w = ahir ? 1.1 : 0.5, kc = ahir ? C.kapiAhsap : r4 < 0.5 ? C.kapiAhsap : r4 < 0.8 ? C.kapiMetal : C.kapiMavi;
          if (!mobil) duvarUstu(ax, az, tx, tz, s - w - 0.08, s + w + 0.08, temelUst, temelUst + 2.08, 0.02, T(kc, 0.75));
          duvarUstu(ax, az, tx, tz, s - w, s + w, temelUst, temelUst + 2.0, 0.035, kc);
          kapiS = { ax, az, tx, tz, s };
          // taş basamaklar (taban yerden yüksekse)
          const nx = -tz, nz = tx, yk = yer(ax + tx * s + nx * 1.2, az + tz * s + nz * 1.2), fark = temelUst - yk;
          if (fark > 0.3) { // taş basamaklar: üst, ön ve iki yan yüz (arka duvara dayalı, alt toprağa gömülü)
            const adim = Math.min(mobil ? 1 : 2, Math.round(fark / 0.22)), bc = T(C.temel, 1.05), P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
            for (let q = 0; q < adim; q++) {
              const o0 = 0.02, o1 = 0.32 * (adim - q) + 0.02, yy = temelUst - (fark * (q + 1)) / (adim + 1), s0 = s - w - 0.3, s1 = s + w + 0.3, ic = [ax + tx * s + nx * 0.1, yy - 0.5, az + tz * s + nz * 0.1];
              B.yuz([P(s0, yy, o0), P(s1, yy, o0), P(s1, yy, o1), P(s0, yy, o1)], bc, D_TAS, ic);
              B.yuz([P(s0, yk - 0.3, o1), P(s1, yk - 0.3, o1), P(s1, yy, o1), P(s0, yy, o1)], bc, D_TAS, ic);
              if (!mobil) { B.yuz([P(s0, yk - 0.3, o0), P(s0, yk - 0.3, o1), P(s0, yy, o1), P(s0, yy, o0)], bc, D_TAS, ic); B.yuz([P(s1, yk - 0.3, o0), P(s1, yk - 0.3, o1), P(s1, yy, o1), P(s1, yy, o0)], bc, D_TAS, ic); }
            }
          }
          if (!ahir && !mobil && r6 > 0.82) { const P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o]; B.yuz([P(s - w - 0.5, temelUst + 2.45, 0), P(s + w + 0.5, temelUst + 2.45, 0), P(s + w + 0.5, temelUst + 2.25, 1.1), P(s - w - 0.5, temelUst + 2.25, 1.1)], C.galvaniz, D_SAC, [ax + tx * s, temelUst - 50, az + tz * s]); }
          continue;
        }
        if (ahir) pencereKur(ax, az, tx, tz, s, temelUst + 1.55, 0.55, 0.38, C.cerAhsap, null);
        else for (let kk = 0; kk < kat; kk++) pencereKur(ax, az, tx, tz, s, temelUst + 0.95 + kk * (katY + 0.25), ikiKat ? 1.0 : 0.72, ikiKat ? 1.15 : 0.85, cerC, kapida && !ikiKat && H(cx + i, cz, 13) < 0.3 ? (r6 < 0.5 ? C.kepenkYesil : C.kepenkAhsap) : null, kapida && ikiKat);
      }
    }

    say('dam_ayrinti');
    if (rc) {
      const vx = -rc.uz, vz = rc.ux;
      const damNokta = (u, v) => [rc.cx + rc.ux * u * rc.a + vx * v * rc.b, rc.cz + rc.uz * u * rc.a + vz * v * rc.b];
      if (b.anten === true || (b.anten !== false && !ahir && r3 > (mobil ? 0.5 : 0.35))) { // çanak anten: güneye bakan dam kenarında
        const na = mobil || b.anten === true ? 1 : r3 > 0.8 ? 2 : 1;
        for (let q = 0; q < na; q++) {
          let en = null, enZ = -Infinity;
          for (const [u, v] of [[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75], [0, 0.75], [0, -0.75]]) { const [x, z] = damNokta(u + q * 0.35 * (u < 0 ? 1 : -1), v); if (z > enZ) { enZ = z; en = [x, z]; } }
          const yy = catiTur === 'dam' ? ust + 0.22 : ust + (catiTur === 'tek' ? 0.6 : 0.1);
          anten(en[0] + rc.ux * (q - 1) * 0.9, yy, en[1] + rc.uz * (q - 1) * 0.9, 0.42 + 0.14 * H(cx, cz, 30 + q), (H(cz, cx, 31) - 0.5) * 0.5);
        }
      }
      if (!ahir && r4 > (mobil ? 0.65 : 0.42)) { const [x, z] = damNokta(0.45 * (r5 < 0.5 ? 1 : -1), catiTur === 'dam' ? 0.3 : 0); baca(x, catiTur === 'dam' ? ust + 0.22 : sirtY - 0.15, z, rc.ux, rc.uz, duvarD === D_TAS ? duvarC : C.baca, duvarD === D_TAS ? D_TAS : D_SIVA); }
      if (!ahir && !mobil && r6 > 0.62) { const [x, z] = damNokta(-0.5 * (r5 < 0.5 ? 1 : -1), catiTur === 'dam' ? -0.35 : -0.5); soba(x, catiTur === 'dam' ? ust + 0.22 : ust + 0.3, z, rc.ux, rc.uz); }
      if (catiTur === 'dam') { // damda ot, tezek ya da branda
        const yy = ust + 0.2, dr = H(cx, cz, 17);
        if (ahir ? dr < 0.6 : dr < 0.16) { const [x, z] = damNokta(0.15, 0.05); torna(x, yy, z, [[Math.min(rc.b * 0.7, 1.9), 0], [Math.min(rc.b * 0.66, 1.8), 0.5], [Math.min(rc.b * 0.45, 1.3), 1.0], [0, 1.35]], mobil ? 6 : 8, T(C.ot, 0.9 + 0.2 * dr), D_OT); }
        else if (!ahir && dr < 0.24) { const [x, z] = damNokta(-0.2, 0.1); kutu(x, z, rc.ux, rc.uz, Math.min(1.6, rc.a * 0.4), Math.min(0.8, rc.b * 0.4), yy, yy + 0.9, C.tezek2, D_TEZEK); }
        else if (!ahir && dr < 0.32) { const [x, z] = damNokta(0.25, -0.15); kutu(x, z, rc.ux, rc.uz, Math.min(1.1, rc.a * 0.35), Math.min(0.7, rc.b * 0.4), yy, yy + 0.55, dr < 0.28 ? C.brandaMavi : C.brandaTuruncu, D_SIVA); }
      }
    }

    // avlu duvarı (evlerin çoğu): evden 2,5–5,5 m dışarıda; yol, başka bina ya da dik yerde kesilir; kapı tarafında boşluk
    say('avlu');
    let avlu = null;
    if (rc && (b.avlu === true || (b.avlu !== false && !ahir && H(cx, cz, 31) < (mobil ? 0.22 : 0.66)))) {
      const pay = 1.8 + H(cz, cx, 33) * 2.6, a = rc.a + pay, b2 = rc.b + pay, vx = -rc.uz, vz = rc.ux;
      const K4 = [[-a, -b2], [-a, b2], [a, b2], [a, -b2]].map(([u, v]) => [rc.cx + rc.ux * u + vx * v, rc.cz + rc.uz * u + vz * v]);
      // kapı kenarının dış normaline en yakın avlu kenarı → kapı boşluğu
      const [kax, kaz] = p[kapiK], [kbx, kbz] = p[(kapiK + 1) % p.length], kL = Math.hypot(kbx - kax, kbz - kaz) || 1, knx = -(kbz - kaz) / kL, knz = (kbx - kax) / kL;
      let kapiA = 0, enD = -Infinity;
      for (let i = 0; i < 4; i++) { const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L, dd = nx * knx + nz * knz; if (dd > enD) { enD = dd; kapiA = i; } }
      for (let i = 0; i < 4; i++) {
        const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)), tx = (bx - ax) / L, tz = (bz - az) / L;
        let bas = null;
        const bitir = (son) => { if (bas === null) return; const s0 = bas; bas = null; if (son - s0 < 1.4) return; kuruDuvar(ax + tx * s0, az + tz * s0, ax + tx * son, az + tz * son, 1.15, 0.5); };
        for (let q = 0; q <= n; q++) {
          const s = (L * q) / n, x = ax + tx * s, z = az + tz * s, kapi = i === kapiA && Math.abs(s - L / 2) < 1.6;
          const engel = kapi || yolMu(x, z) || binaMi(x, z) || Math.abs(yer(x, z) - yer(x + tx * 1.5, z + tz * 1.5)) > 1.1;
          if (engel) bitir(Math.max(0, s - 0.75)); else if (bas === null) bas = s;
        }
        bitir(L);
      }
      avlu = { pay };
    }
    evler.push({ rc, cx, cz, p, kapiK, avlu, ahir });

    say('tezek');
    // tezek: avluda ya da duvar dibinde kubbe yığınlar; bazı evlerde duvar gibi tezek istifi
    if (rc && (ahir ? r2 < (mobil ? 0.4 : 0.65) : r2 < (mobil ? 0.28 : 0.58))) {
      const vx = -rc.uz, vz = rc.ux, kn = (-(p[(kapiK + 1) % p.length][1] - p[kapiK][1])) * vx + (p[(kapiK + 1) % p.length][0] - p[kapiK][0]) * vz, arka = kn > 0 ? -1 : 1;
      const n = 1 + (!mobil && H(cx, cz, 41) < 0.15 ? 1 : 0);
      for (let q = 0; q < n; q++) {
        const r = 0.95 + 0.7 * H(cx + q, cz, 44), u = (H(cx + q, cz, 42) - 0.5) * 1.6 * rc.a, v = arka * (rc.b + r + 0.3 + H(cz, cx + q, 43) * 0.8);
        const x = rc.cx + rc.ux * u + vx * v, z = rc.cz + rc.uz * u + vz * v;
        if (yolMu(x, z) || binaMi(x, z) || binaMi(x + r, z) || binaMi(x - r, z)) continue;
        tezekKubbe(x, z, r, r * (1.35 + 0.45 * H(z, x, 45)));
      }
      if (!mobil && H(cx, cz, 46) < 0.22) {
        const v = arka * (rc.b + 1.0), u = (H(cx, cz, 47) - 0.5) * rc.a, x = rc.cx + rc.ux * u + vx * v, z = rc.cz + rc.uz * u + vz * v, L = 1.4 + 1.2 * H(x, z, 48);
        if (!yolMu(x, z) && !binaMi(x, z)) { engelDikdortgen(x, z, rc.ux, rc.uz, L, 0.5); const y = yer(x, z) - 0.1, c = T(C.tezek, 0.9 + 0.2 * H(z, x, 49)); kutu(x, z, rc.ux, rc.uz, L, 0.45, y, y + 1.4, c, D_TEZEK); const P = (uu, vv, h) => [x + rc.ux * uu + vx * vv, y + h, z + rc.uz * uu + vz * vv]; B.yuz([P(-L, -0.45, 1.4), P(L, -0.45, 1.4), P(L, 0, 1.75), P(-L, 0, 1.75)], c, D_TEZEK, [x, y, z]); B.yuz([P(L, 0.45, 1.4), P(-L, 0.45, 1.4), P(-L, 0, 1.75), P(L, 0, 1.75)], c, D_TEZEK, [x, y, z]); }
      }
    }
  }

  say('ot_yigini');
  // ---- köy dışında ot yığınları (yamaçta kümeler; bazısı brandalı) ----
  {
    const uz = evler.map((e) => Math.hypot(e.cx - girdi.x, e.cz - girdi.z)).sort((a, b) => a - b);
    const R85 = uz.length ? uz[Math.floor(uz.length * 0.85)] : 150, kume = Math.max(2, Math.min(mobil ? 6 : 16, Math.round(evler.length / 30)));
    for (let k = 0; k < kume; k++) {
      const a = H(girdi.x + k, girdi.z, 51) * Math.PI * 2, d = R85 + 25 + H(girdi.z, girdi.x + k, 52) * 140, kx = girdi.x + Math.cos(a) * d, kz = girdi.z + Math.sin(a) * d;
      const n = 1 + Math.floor(H(kx, kz, 53) * (mobil ? 2 : 4));
      for (let q = 0; q < n; q++) {
        const x = kx + (H(kx + q, kz, 54) - 0.5) * 16, z = kz + (H(kz, kx + q, 55) - 0.5) * 16, r = 1.7 + H(x, z, 56) * 1.1;
        if (yolMu(x, z) || binaMi(x, z) || Math.abs(yer(x + r, z) - yer(x - r, z)) > r * 0.9) continue;
        const br = H(z, x, 57); otYigini(x, z, r, r * (1.3 + H(x, z, 58) * 0.6), br < 0.18 ? 1 : br < 0.26 ? 2 : 0);
      }
    }
  }

  say('cesme');
  // ---- çeşmeler: taş gövde, sivri kemerli niş, musluk, akan su, taş yalak, ıslak zemin ----
  for (const [x, z] of girdi.cesme ?? []) {
    let fx = 0, fz = 1, enD = Infinity;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, ax = Math.cos(a), az = Math.sin(a); for (let d = 2; d <= 14; d += 3) if (yolMu(x + ax * d, z + az * d)) { if (d < enD) { enD = d; fx = ax; fz = az; } break; } }
    if (enD === Infinity) { const L = Math.hypot(girdi.x - x, girdi.z - z) || 1; fx = (girdi.x - x) / L; fz = (girdi.z - z) / L; }
    const rx = -fz, rz = fx, y = Math.min(yer(x, z), yer(x + fx * 1.2, z + fz * 1.2)) - 0.05; // sağ: (rx, rz); ön: (fx, fz)
    const P = (s, h, o) => [x + rx * s + fx * o, y + h, z + rz * s + fz * o];
    kutu(x - fx * 0.1, z - fz * 0.1, rx, rz, 0.9, 0.38, y - 0.4, y + 1.95, C.tas3, D_TAS);
    kutu(x - fx * 0.1, z - fz * 0.1, rx, rz, 1.0, 0.48, y + 1.95, y + 2.08, C.temel, D_TAS);
    B.yuz([P(-1.0, 2.08, 0.38), P(1.0, 2.08, 0.38), P(0, 2.45, 0.38)], C.temel, D_TAS, [x - fx * 5, y + 2.1, z - fz * 5]);
    B.yuz([P(1.0, 2.08, -0.58), P(-1.0, 2.08, -0.58), P(0, 2.45, -0.58)], C.temel, D_TAS, [x + fx * 5, y + 2.1, z + fz * 5]);
    B.yuz([P(-1.0, 2.08, -0.58), P(-1.0, 2.08, 0.38), P(0, 2.45, 0.38), P(0, 2.45, -0.58)], C.temel, D_TAS, [x, y, z]);
    B.yuz([P(1.0, 2.08, 0.38), P(1.0, 2.08, -0.58), P(0, 2.45, -0.58), P(0, 2.45, 0.38)], C.temel, D_TAS, [x, y, z]);
    // niş (sivri kemer) ve kitabe yeri yok (yazı yok)
    B.yuz([P(-0.45, 0.55, 0.29), P(0.45, 0.55, 0.29), P(0.45, 1.35, 0.29), P(0.2, 1.62, 0.29), P(0, 1.72, 0.29), P(-0.2, 1.62, 0.29), P(-0.45, 1.35, 0.29)], C.nis, D_TAS, [x - fx * 5, y + 1, z - fz * 5]);
    kutu(x + fx * 0.38, z + fz * 0.38, fx, fz, 0.12, 0.035, y + 0.82, y + 0.88, C.musluk, D_DUZ);
    // akan su: musluktan yalağa ince şerit (iki çapraz yüz)
    for (const [ax, az] of [[rx, rz], [fx, fz]]) B.yuz([[x + fx * 0.48 - ax * 0.025, y + 0.4, z + fz * 0.48 - az * 0.025], [x + fx * 0.48 + ax * 0.025, y + 0.4, z + fz * 0.48 + az * 0.025], [x + fx * 0.48 + ax * 0.025, y + 0.83, z + fz * 0.48 + az * 0.025], [x + fx * 0.48 - ax * 0.025, y + 0.83, z + fz * 0.48 - az * 0.025]], C.suAkis, D_DUZ, [x + fx * 0.48 - az * 5, y + 0.6, z + fz * 0.48 + ax * 5]);
    // yalak: dış yüzler, kenar halkası, su
    const ox = x + fx * 0.72, oz = z + fz * 0.72, ic = [ox, y + 0.25, oz], L = 0.8, W = 0.3;
    const Q = (s, o, h) => [ox + rx * s + fx * o, y + h, oz + rz * s + fz * o];
    for (const [a, bq] of [[[-L, -W], [L, -W]], [[L, -W], [L, W]], [[L, W], [-L, W]], [[-L, W], [-L, -W]]]) B.yuz([Q(a[0], a[1], -0.3), Q(bq[0], bq[1], -0.3), Q(bq[0], bq[1], 0.5), Q(a[0], a[1], 0.5)], C.tas3, D_TAS, ic);
    const i2 = 0.1;
    B.yuz([Q(-L, -W, 0.5), Q(L, -W, 0.5), Q(L - i2, -W + i2, 0.5), Q(-L + i2, -W + i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(L, W, 0.5), Q(-L, W, 0.5), Q(-L + i2, W - i2, 0.5), Q(L - i2, W - i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(L, -W, 0.5), Q(L, W, 0.5), Q(L - i2, W - i2, 0.5), Q(L - i2, -W + i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(-L, W, 0.5), Q(-L, -W, 0.5), Q(-L + i2, -W + i2, 0.5), Q(-L + i2, W - i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(-L + i2, -W + i2, 0.42), Q(L - i2, -W + i2, 0.42), Q(L - i2, W - i2, 0.42), Q(-L + i2, W - i2, 0.42)], C.su, D_DUZ, [ox, y - 50, oz]);
    { const a2 = L - i2, w2 = W - i2; // iç yüzler (sudan kenara)
      B.yuz([Q(-a2, -w2, 0.42), Q(a2, -w2, 0.42), Q(a2, -w2, 0.5), Q(-a2, -w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(0, -20, 0.45));
      B.yuz([Q(-a2, w2, 0.42), Q(a2, w2, 0.42), Q(a2, w2, 0.5), Q(-a2, w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(0, 20, 0.45));
      B.yuz([Q(-a2, -w2, 0.42), Q(-a2, w2, 0.42), Q(-a2, w2, 0.5), Q(-a2, -w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(-20, 0, 0.45));
      B.yuz([Q(a2, -w2, 0.42), Q(a2, w2, 0.42), Q(a2, w2, 0.5), Q(a2, -w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(20, 0, 0.45)); }
    // ıslak zemin lekesi (taşan su)
    const n = 12, mx2 = ox + fx * 0.9, mz2 = oz + fz * 0.9, kenar = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 1.3 * (1 + 0.25 * Math.sin(a * 3 + x)), px = mx2 + Math.cos(a) * r, pz = mz2 + Math.sin(a) * r; kenar.push([px, yer(px, pz) + 0.035, pz]); }
    const merk = [mx2, yer(mx2, mz2) + 0.04, mz2];
    for (let i = 0; i < n; i++) B.yuz([merk, kenar[i], kenar[(i + 1) % n]], C.islak, D_TOPRAK, [mx2, merk[1] - 50, mz2]);
  }

  say('diger');
  // ---- OSM taş duvarları ----
  for (const c of girdi.duvar ?? []) for (let i = 1; i < c.length; i++) kuruDuvar(c[i - 1][0], c[i - 1][1], c[i][0], c[i][1], 1.15, 0.5);

  // ---- mezarlıklar: alçak taş duvar (girişte boşluk), sıralı mezar taşları ----
  for (const q0 of girdi.mezarlik ?? []) {
    const { p: q } = cokgenDuzelt(q0); if (q.length < 3) continue;
    let giris = 0, enD = Infinity;
    for (let i = 0; i < q.length; i++) { const mx = (q[i][0] + q[(i + 1) % q.length][0]) / 2, mz = (q[i][1] + q[(i + 1) % q.length][1]) / 2, d = Math.hypot(mx - girdi.x, mz - girdi.z); if (d < enD) { enD = d; giris = i; } }
    for (let i = 0; i < q.length; i++) {
      const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length];
      if (i === giris) { const L = Math.hypot(bx - ax, bz - az), t = Math.max(0, (L / 2 - 1.2) / L); kuruDuvar(ax, az, ax + (bx - ax) * t, az + (bz - az) * t, 0.8, 0.45); kuruDuvar(bx + (ax - bx) * t, bz + (az - bz) * t, bx, bz, 0.8, 0.45); }
      else kuruDuvar(ax, az, bx, bz, 0.8, 0.45);
    }
    const rc = enKucukDikdortgen(q); if (!rc) continue;
    const vx = -rc.uz, vz = rc.ux, sinir = mobil ? 60 : 260;
    let say = 0;
    for (let u = -rc.a + 1.2; u < rc.a - 0.8 && say < sinir; u += 1.7) for (let v = -rc.b + 1.5; v < rc.b - 1.0 && say < sinir; v += 2.7) {
      const x = rc.cx + rc.ux * u + vx * v + (H(u, v, 61) - 0.5) * 0.3, z = rc.cz + rc.uz * u + vz * v + (H(v, u, 62) - 0.5) * 0.3;
      if (!icindeMi(x, z, q) || H(x, z, 63) > 0.72) continue;
      const y = yer(x, z), h = 0.5 + 0.45 * H(z, x, 64), yan = (H(x, z, 65) - 0.5) * 0.16, ux = rc.ux * Math.cos(yan) - rc.uz * Math.sin(yan), uz2 = rc.uz * Math.cos(yan) + rc.ux * Math.sin(yan);
      kutu(x, z, ux, uz2, 0.24, 0.06, y - 0.2, y + h, H(x, z, 66) < 0.3 ? C.mezarMermer : T(C.mezarTas, 0.9 + 0.2 * H(z, x, 67)), D_SIVA);
      if (!mobil && H(x, z, 68) < 0.55) kutu(x - vx * 0.95, z - vz * 0.95, ux, uz2, 0.32, 0.85, y - 0.2, y + 0.16, C.mezarToprak, D_TAS);
      say++;
    }
  }

  // ---- sahalar: toprak saha (araziye oturan ızgara), çizgiler, iki kale ----
  for (const q0 of girdi.saha ?? []) {
    const { p: q } = cokgenDuzelt(q0); const rc = enKucukDikdortgen(q); if (!rc || rc.a < 8) continue;
    const vx = -rc.uz, vz = rc.ux, P = (u, v, dy = 0.06) => { const x = rc.cx + rc.ux * u + vx * v, z = rc.cz + rc.uz * u + vz * v; return [x, yer(x, z) + dy, z]; };
    const nu = Math.max(2, Math.ceil(rc.a / 5)), nv = Math.max(2, Math.ceil(rc.b / 5));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u0 = -rc.a + (2 * rc.a * i) / nu, u1 = -rc.a + (2 * rc.a * (i + 1)) / nu, v0 = -rc.b + (2 * rc.b * j) / nv, v1 = -rc.b + (2 * rc.b * (j + 1)) / nv; B.yuz([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], C.saha, D_TOPRAK, [rc.cx, P(0, 0)[1] - 50, rc.cz]); }
    if (!mobil) for (const [u0, v0, u1, v1] of [[-rc.a + 1, -rc.b + 1, rc.a - 1, -rc.b + 1], [-rc.a + 1, rc.b - 1, rc.a - 1, rc.b - 1], [-rc.a + 1, -rc.b + 1, -rc.a + 1, rc.b - 1], [rc.a - 1, -rc.b + 1, rc.a - 1, rc.b - 1], [0, -rc.b + 1, 0, rc.b - 1]]) {
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.ceil(L / 4)), tu = (u1 - u0) / L, tv = (v1 - v0) / L;
      for (let k = 0; k < n; k++) { const s0 = (L * k) / n, s1 = (L * (k + 1)) / n, w = 0.06; B.yuz([P(u0 + tu * s0 + tv * w, v0 + tv * s0 - tu * w, 0.09), P(u0 + tu * s1 + tv * w, v0 + tv * s1 - tu * w, 0.09), P(u0 + tu * s1 - tv * w, v0 + tv * s1 + tu * w, 0.09), P(u0 + tu * s0 - tv * w, v0 + tv * s0 + tu * w, 0.09)], C.sahaCizgi, D_DUZ, [rc.cx, -1e4, rc.cz]); }
    }
    const kg = Math.min(3.66, rc.b * 0.35);
    for (const s of [-1, 1]) {
      const u = s * (rc.a - 1.0), [x1, y1, z1] = P(u, -kg, 0), [x2, y2, z2] = P(u, kg, 0);
      kutu(x1, z1, rc.ux, rc.uz, 0.06, 0.06, y1 - 0.2, y1 + 2.44, C.kale, D_DUZ); kutu(x2, z2, rc.ux, rc.uz, 0.06, 0.06, y2 - 0.2, y2 + 2.44, C.kale, D_DUZ);
      const [mx, my, mz] = P(u, 0, 0); kutu(mx, mz, -rc.uz, rc.ux, kg + 0.06, 0.06, Math.max(y1, y2) + 2.38, Math.max(y1, y2) + 2.5, C.kale, D_DUZ);
    }
  }

  // ---- tarım makineleri: römork, harman makinesi, traktör (evlerin yanında, yolda değil) ----
  {
    const nm = Math.max(evler.length > 6 ? 1 : 0, Math.min(mobil ? 2 : 7, Math.floor(evler.length / 70) + 1));
    let kondu = 0;
    for (let k = 0; k < evler.length * 3 && kondu < nm; k++) {
      const e = evler[Math.floor(H(girdi.x + k * 3.1, girdi.z, 101) * evler.length)];
      if (!e?.rc) continue;
      const vx = -e.rc.uz, vz = e.rc.ux, yan = H(e.cx, e.cz, 102) < 0.5 ? 1 : -1, v = yan * (e.rc.b + 2.3), u = (H(e.cz, e.cx, 103) - 0.5) * e.rc.a;
      const x = e.rc.cx + e.rc.ux * u + vx * v, z = e.rc.cz + e.rc.uz * u + vz * v;
      let bos = true; for (const [du, dv] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 1.2], [0, -1.2]]) { const px = x + e.rc.ux * du + vx * dv, pz = z + e.rc.uz * du + vz * dv; if (yolMu(px, pz) || binaMi(px, pz)) { bos = false; break; } }
      if (!bos || Math.abs(yer(x + e.rc.ux * 2, z + e.rc.uz * 2) - yer(x - e.rc.ux * 2, z - e.rc.uz * 2)) > 0.9) continue;
      const tur = H(x, z, 104), renk = H(z, x, 105) < 0.65 ? C.makMavi : C.makKirmizi, s = H(x, z, 106) < 0.5 ? 1 : -1;
      const o = { x, z, y: yer(x, z), ux: e.rc.ux * s, uz: e.rc.uz * s };
      engelDikdortgen(x + o.ux * 0.3, z + o.uz * 0.3, o.ux, o.uz, 2.6, 1.0); // makine (römork, harman, traktör) kaba kutusu
      if (tur < 0.45) { // römork
        yerelKutu(o, -1.7, 1.7, -0.85, 0.85, 0.55, 0.65, T(renk, 0.8));
        for (const [u0, u1, v0, v1] of [[-1.7, 1.7, -0.85, -0.8], [-1.7, 1.7, 0.8, 0.85], [-1.7, -1.65, -0.85, 0.85], [1.65, 1.7, -0.85, 0.85]]) yerelKutu(o, u0, u1, v0, v1, 0.65, 1.15, renk);
        teker(o, 0, -0.98, 0.38, 0.38, 0.22); teker(o, 0, 0.98, 0.38, 0.38, 0.22);
        yerelKutu(o, 1.7, 2.9, -0.06, 0.06, 0.45, 0.55, C.metal); yerelKutu(o, 2.65, 2.72, -0.04, 0.04, 0, 0.45, C.metal);
      } else if (tur < 0.75) { // harman makinesi
        yerelKutu(o, -1.1, 1.1, -0.7, 0.7, 0.5, 1.9, renk); yerelKutu(o, -0.4, 0.4, -0.5, 0.5, 1.9, 2.3, T(renk, 0.8));
        yerelKutu(o, 1.1, 1.85, -0.18, 0.18, 1.35, 1.6, T(renk, 0.85));
        teker(o, -0.4, 0.78, 1.25, 0.45, 0.08); // kayış kasnağı (kırmızı değil: lastik rengi yerine metal yan yüz)
        teker(o, 0, -0.85, 0.4, 0.4, 0.2); teker(o, 0, 0.85, 0.4, 0.4, 0.2);
        yerelKutu(o, -2.2, -1.1, -0.06, 0.06, 0.45, 0.55, C.metal);
      } else { // traktör
        yerelKutu(o, 0, 1.5, -0.42, 0.42, 0.55, 1.25, renk); yerelKutu(o, -0.85, 0, -0.5, 0.5, 0.6, 1.1, renk);
        yerelKutu(o, -0.65, -0.25, -0.25, 0.25, 1.1, 1.35, C.koltuk); yerelKutu(o, -0.12, -0.05, -0.03, 0.03, 1.1, 1.65, C.koltuk);
        for (const sv of [-1, 1]) { yerelKutu(o, -1.05, -0.15, sv > 0 ? 0.55 : -0.95, sv > 0 ? 0.95 : -0.55, 1.42, 1.48, renk); teker(o, -0.6, sv * 0.78, 0.72, 0.72, 0.4); teker(o, 1.15, sv * 0.6, 0.38, 0.38, 0.2); }
        yerelKutu(o, 1.15, 1.23, 0.2, 0.28, 1.25, 2.05, C.siyah);
        if (H(x, z, 107) < 0.5) { for (const [uu, vv] of [[-0.95, -0.5], [-0.95, 0.5], [0.05, -0.5], [0.05, 0.5]]) yerelKutu(o, uu - 0.03, uu + 0.03, vv - 0.03, vv + 0.03, 1.1, 2.3, C.metal); yerelKutu(o, -1.05, 0.15, -0.65, 0.65, 2.3, 2.36, renk); }
      }
      kondu++;
    }
  }

  // ---- ağlar ----
  const grup = new THREE.Group(); grup.name = 'koy_yapilari';
  let mesh = null;
  if (B.n) { mesh = new THREE.Mesh(B.geometri(), malzeme()); mesh.castShadow = !mobil; mesh.receiveShadow = true; mesh.name = 'koy_yapilari_ag'; grup.add(mesh); }
  const bayrakAglari = [];
  for (const [x, y, z] of bayraklar) {
    const g = new THREE.PlaneGeometry(1.5, 1.0, mobil ? 1 : 6, 1).translate(0.75, 0, 0), m = new THREE.Mesh(g, bayrakMalzeme());
    m.position.set(x + 0.04, y - 0.5, z); m.rotation.y = H(x, z, 111) * 6.28; m.userData.taban = g.attributes.position.array.slice();
    grup.add(m); bayrakAglari.push(m);
  }
  const sure = performance.now() - t0;
  say(null);
  if (girdi.ad) console.info(`köy yapıları: ${girdi.ad} · ${girdi.binalar.length} bina · ${Math.round(B.ni / 3000)}k üçgen · ${Math.round(sure)} ms · ${JSON.stringify(Object.fromEntries(Object.entries(dagilim).map(([k, v]) => [k, Math.round(v / 1000)])))}`);
  grup.userData.bilgi = { ucgen: B.ni / 3, kose: B.n, sure: Math.round(sure), bina: girdi.binalar.length, dagilim: Object.fromEntries(Object.entries(dagilim).map(([k, v]) => [k, Math.round(v)])) };
  let zaman = 0;
  return {
    grup,
    engeller,
    bilgi: grup.userData.bilgi,
    guncelle(dt = 0.016) { // bayrak dalgalanması
      if (mobil || !bayrakAglari.length) return;
      zaman += dt;
      for (const m of bayrakAglari) {
        const P = m.geometry.attributes.position, A = P.array, T0 = m.userData.taban;
        for (let i = 0; i < P.count; i++) { const u = T0[i * 3]; A[i * 3 + 2] = T0[i * 3 + 2] + Math.sin(zaman * 5 - u * 4.2) * 0.09 * u; }
        P.needsUpdate = true;
      }
    },
    dispose() { mesh?.geometry.dispose(); for (const m of bayrakAglari) m.geometry.dispose(); },
  };
}

// malzemeleri önceden derle: ilk köy görünürken gölgelendirici derlemesi takılma yapmasın
// gece 0..1 (zaman.gece): pencere ışıkları; kar/ıslaklık 0..1 (hava.js): damlarda ve taş duvar üstlerinde biriken kar/yağmur
export function koyGeceAyarla(gece) { const m = malzeme(); m.userData.gece.value = Math.max(0, Math.min(1, gece || 0)); }
export function koyKarAyarla(kar) { const m = malzeme(); m.userData.kar.value = Math.max(0, Math.min(1, kar || 0)); }
export function koyIslaklikAyarla(islak) { const m = malzeme(); m.userData.islak.value = Math.max(0, Math.min(1, islak || 0)); }

export async function koyYapilariIsit(renderer, sahne, kamera) {
  const g = new THREE.Group();
  const B = new Kurucu(64);
  B.yuz([[-1, 0, 0], [1, 0, 0], [1, 2, 0], [-1, 2, 0]], C.tas, D_TAS);
  const m = new THREE.Mesh(B.geometri(), malzeme()); m.castShadow = true; m.receiveShadow = true;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bayrakMalzeme());
  g.add(m, f);
  g.position.set(kamera.position.x, kamera.position.y - 1000, kamera.position.z); // görünmeyen yerde (derleme yine yapılır)
  sahne.add(g);
  try { await renderer.compileAsync(sahne, kamera); } catch { /* eski tarayıcı: ilk çizimde derlenir */ }
  sahne.remove(g); m.geometry.dispose(); f.geometry.dispose();
}
