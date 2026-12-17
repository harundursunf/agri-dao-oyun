// Yeni gerçekçi araçların (arac-sportif.js ve sonrakiler) ortak yardımcıları: profil eğrileri, köşe biriktirici (Yigin),
// malzemeler (ayrıntı: köşe başına pürüzlülük/metallik + 9 lamba kanalı; tekerlek: dönme/direksiyon gölgelendiricide),
// ortam yansıması (sahne ortamı ya da garajda stüdyo PMREM), yedek plaka, ızgara yüzey yardımcıları, ön/arka yüz haritası.
// arac-hatchback.js'teki sürümlerle aynı; o dosya kendi kopyasını kullanmaya devam eder.
import * as THREE from './lib/three.module.js';
import { C, LAMBA } from './arac-ic.js';

// ---------------------------------------------------------------------------------------------
// Pürüzsüz profil eğrileri (tekdüze kübik, Fritsch–Carlson: aşma yok)
// ---------------------------------------------------------------------------------------------
export function egri(noktalar) {
  const n = noktalar.length;
  const xs = noktalar.map((p) => p[0]), ys = noktalar.map((p) => p[1]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) * 0.5;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (xs[k] > x) hi = k; else lo = k; }
    const h = xs[hi] - xs[lo], t = (x - xs[lo]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h * m[lo] + (-2 * t3 + 3 * t2) * ys[hi] + (t3 - t2) * h * m[hi];
  };
}
export const kuvvet = (a, e) => Math.pow(Math.max(0, a), e);
export const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const yumusakMin = (a, b, k = 0.02) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
export function bez(p0, p1, p2, p3, t) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}


// Köşe başına malzeme: [pürüzlülük, metallik]
export const M = {
  KROM: [0.08, 1], ALU: [0.22, 1], ALU_MAT: [0.4, 0.85], JANT: [0.26, 0.85], JANT_KOYU: [0.42, 0.7], DISK: [0.45, 0.9],
  PARLAK_SIYAH: [0.12, 0.05], SIYAH: [0.62, 0], DOKULU: [0.82, 0], LASTIK: [0.93, 0], LENS: [0.06, 0.35], LED: [0.2, 0],
  REFLEKTOR: [0.14, 1], KUMAS: [0.9, 0], PLASTIK: [0.72, 0], YUMUSAK: [0.66, 0], EKRAN: [0.05, 0.1], KALIPER: [0.35, 0.3],
  HALI: [0.95, 0], DERI: [0.5, 0], ALCANTARA: [0.94, 0], KARBON: [0.28, 0.3], SATEN: [0.34, 0.6], IC_VARSAYILAN: [0.72, 0],
};
// Lamba kanalları (kanal özniteliği = kanal + 1; 0 = lamba değil). 0-6 arac-ic.js LAMBA ile aynı (ortak uL dizisi)
export const K = { YOK: -1, FAR: LAMBA.FAR, STOP: LAMBA.STOP, GERI: LAMBA.GERI, SOL: LAMBA.SOL_SINYAL, SAG: LAMBA.SAG_SINYAL, PLAKA: LAMBA.PLAKA, IC: LAMBA.IC, GUNDUZ: 7, EKRAN: 8 };

// ---------------------------------------------------------------------------------------------
// Köşe biriktirici: konum, normal, renk, lamba kanalı, pürüzlülük/metallik, sabit (teker: dönmeyen parça)
// ---------------------------------------------------------------------------------------------
export class Yigin {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.R = []; this.S = []; this.c = new THREE.Color(); this.m = M.IC_VARSAYILAN; this.k = K.YOK; this.s = 0; this.ince = true; }
  ayar(renk, m = this.m, k = K.YOK) { this.c.copy(C(renk)); this.m = m ?? [0, 0]; this.k = k; return this; }
  kose(p, n) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(this.c.r, this.c.g, this.c.b);
    this.K.push(this.k + 1); this.R.push(this.m[0], this.m[1]); this.S.push(this.s);
  }
  ucgen(a, b, c, na, nb, nc) { this.kose(a, na); this.kose(b, nb ?? na); this.kose(c, nc ?? na); }
  dortgen(a, b, c, d, n = null) {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
      n = [nx / L, ny / L, nz / L];
    }
    this.ucgen(a, b, c, n); this.ucgen(a, c, d, n);
  }
  geo(g, mat = null) {
    const gg = g.index ? g.toNonIndexed() : g;
    if (mat) gg.applyMatrix4(mat);
    if (!gg.attributes.normal) gg.computeVertexNormals();
    const p = gg.attributes.position, n = gg.attributes.normal;
    for (let i = 0; i < p.count; i++) this.kose([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]);
    if (gg !== g) gg.dispose();
    g.dispose();
    return this;
  }
  kutu(x0, x1, y0, y1, z0, z1) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return this;
    return this.geo(new THREE.BoxGeometry(w, h, d).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  }
  // Yuvarlatılmış kutu (köşe yarıçapı r); mat: isteğe bağlı dönüşüm
  yKutu(cx, cy, cz, w, h, d, r, seg = 2, mat = null) {
    r = Math.min(r, w * 0.5 - 1e-4, h * 0.5 - 1e-4, d * 0.5 - 1e-4);
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
    const p = g.attributes.position, n = g.attributes.normal, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ix = Math.max(-hx, Math.min(hx, x)), iy = Math.max(-hy, Math.min(hy, y)), iz = Math.max(-hz, Math.min(hz, z));
      let dx = x - ix, dy = y - iy, dz = z - iz; const L = Math.hypot(dx, dy, dz);
      if (L > 1e-6) { dx /= L; dy /= L; dz /= L; } else { dx = n.getX(i); dy = n.getY(i); dz = n.getZ(i); }
      p.setXYZ(i, ix + dx * r, iy + dy * r, iz + dz * r); n.setXYZ(i, dx, dy, dz);
    }
    g.translate(cx, cy, cz);
    return this.geo(g, mat);
  }
  boru(a, b, r, seg = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r2, r, L, seg, 1, false);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return this.geo(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  // Yüzey üstünde şerit: noktalar + yüzey normalleri; gen genişlik, ofset normal yönünde kaldırma, kal kalınlık (yan yüzler)
  serit(noktalar, normaller, gen, ofset = 0.002, kal = 0) {
    const n = noktalar.length;
    if (n < 2) return this;
    if (!this.ince) { ofset += kal; kal = 0; }
    const sol = [], sag = [], solA = [], sagA = [];
    for (let i = 0; i < n; i++) {
      const p = noktalar[i], nn = normaller[i];
      const a = noktalar[Math.max(0, i - 1)], b = noktalar[Math.min(n - 1, i + 1)];
      const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      let sx = ty * nn[2] - tz * nn[1], sy = tz * nn[0] - tx * nn[2], sz = tx * nn[1] - ty * nn[0];
      const L = Math.hypot(sx, sy, sz) || 1; sx /= L; sy /= L; sz /= L;
      const o = ofset + kal, h = gen * 0.5;
      sol.push([p[0] + sx * h + nn[0] * o, p[1] + sy * h + nn[1] * o, p[2] + sz * h + nn[2] * o]);
      sag.push([p[0] - sx * h + nn[0] * o, p[1] - sy * h + nn[1] * o, p[2] - sz * h + nn[2] * o]);
      if (kal > 0) {
        solA.push([p[0] + sx * h + nn[0] * ofset, p[1] + sy * h + nn[1] * ofset, p[2] + sz * h + nn[2] * ofset]);
        sagA.push([p[0] - sx * h + nn[0] * ofset, p[1] - sy * h + nn[1] * ofset, p[2] - sz * h + nn[2] * ofset]);
      }
    }
    // sarım yönü: üçgen normali verilen yüzey normaliyle aynı yöne baksın
    const ters = (() => {
      const a = sol[0], b = sag[0], c = sag[1];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx, n0 = normaller[0];
      return gx * n0[0] + gy * n0[1] + gz * n0[2] < 0;
    })();
    const L_ = ters ? sag : sol, R_ = ters ? sol : sag, LA = ters ? sagA : solA, RA = ters ? solA : sagA;
    for (let i = 0; i < n - 1; i++) {
      const na = normaller[i], nb = normaller[i + 1];
      this.ucgen(L_[i], R_[i], R_[i + 1], na, na, nb);
      this.ucgen(L_[i], R_[i + 1], L_[i + 1], na, nb, nb);
      if (kal > 0) {
        for (const [A, B] of [[LA, L_], [R_, RA]]) {
          this.dortgen(A[i], B[i], B[i + 1], A[i + 1]);
          this.dortgen(A[i], A[i + 1], B[i + 1], B[i]);
        }
      }
    }
    return this;
  }
  // Arac-ic.js Ag içeriğini aktar (renk eşleme, lamba kanalı ve malzeme)
  agAktar(ag, { esle = null, lamba = false, malzeme = null } = {}) {
    const anahtar = (r, g, b) => `${Math.round(r * 2000)},${Math.round(g * 2000)},${Math.round(b * 2000)}`;
    const tablo = new Map();
    if (esle) for (const [kaynak, hedef] of esle) { const c = C(kaynak); tablo.set(anahtar(c.r, c.g, c.b), { c: C(hedef[0]), m: hedef[1] }); }
    const varsM = malzeme ?? M.IC_VARSAYILAN;
    for (let i = 0, n = ag.P.length / 3; i < n; i++) {
      const r = ag.C[i * 3], g = ag.C[i * 3 + 1], b = ag.C[i * 3 + 2];
      const e = tablo.get(anahtar(r, g, b));
      this.P.push(ag.P[i * 3], ag.P[i * 3 + 1], ag.P[i * 3 + 2]);
      this.N.push(ag.N[i * 3], ag.N[i * 3 + 1], ag.N[i * 3 + 2]);
      if (e) this.C.push(e.c.r, e.c.g, e.c.b); else this.C.push(r, g, b);
      this.K.push(lamba ? ag.U[i * 2] + 1 : 0);
      const mm = e?.m ?? varsM; this.R.push(mm[0], mm[1]); this.S.push(0);
    }
    return this;
  }
  // Başka yığını (isteğe bağlı dönüşümle) ekle
  ekle(y, mat = null) {
    const ekleDizi = (h, k) => { for (let i = 0; i < k.length; i++) h.push(k[i]); }; // push(...k) büyük dizide yığını taşırır
    if (!mat) { ekleDizi(this.P, y.P); ekleDizi(this.N, y.N); }
    else {
      const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mat);
      for (let i = 0; i < y.P.length; i += 3) {
        v.set(y.P[i], y.P[i + 1], y.P[i + 2]).applyMatrix4(mat); this.P.push(v.x, v.y, v.z);
        v.set(y.N[i], y.N[i + 1], y.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z);
      }
    }
    ekleDizi(this.C, y.C); ekleDizi(this.K, y.K); ekleDizi(this.R, y.R); ekleDizi(this.S, y.S);
    return this;
  }
  geometri({ sabit = false } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('kanal', new THREE.Float32BufferAttribute(this.K, 1));
    g.setAttribute('pbr', new THREE.Float32BufferAttribute(this.R, 2));
    if (sabit) g.setAttribute('sabit', new THREE.Float32BufferAttribute(this.S, 1));
    g.computeBoundingSphere();
    return g;
  }
  get bos() { return this.P.length === 0; }
}

// ---------------------------------------------------------------------------------------------
// Malzemeler
// ---------------------------------------------------------------------------------------------
// Yer ve sokak örtüsü: araç yan yüzleri ve altı gökyüzünü yansıtıp krom ya da soluk görünmesin; yansıma vektörü yataya ve
// aşağıya döndükçe ortam ışığı azalır (yukarı bakan kaput ve tavan gökyüzünü tam yansıtır)
export const YER_ORTU = 'float yerOrtu( vec3 v ) { return mix( 0.12, 1.0, smoothstep( -0.2, 0.5, v.y ) ); }\n';
export function yerYansimasi(sh) {
  const parca = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * yerOrtu( reflectVec );')
    .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * yerOrtu( worldNormal );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', YER_ORTU + parca);
}

// Köşe başına pürüzlülük/metallik (pbr) ve 9 kanallı lamba ışıması (kanal) — ayrıntı, lamba, iç mekân aynı çizimde
export function ayrintiMalzemesi(uL, uSabit) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uL = uL; sh.uniforms.uSabit = uSabit;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kanal;\nattribute vec2 pbr;\nvarying float vKanal;\nvarying vec2 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKanal = kanal;\nvPbr = pbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nuniform vec2 uSabit;\nvarying float vKanal;\nvarying vec2 vPbr;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(floor(vKanal + 0.5)) - 1;
        float guc = 0.0;
        if (li >= 0) guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : li == 6 ? uL[6] : li == 7 ? uSabit.x : uSabit.y;
        totalEmissiveRadiance += diffuseColor.rgb * guc;
      }`);
  };
  mat.customProgramCacheKey = () => 'agrida-ortak-ayrinti-v1';
  return mat;
}

// Tekerlek: 4 örnek tek çizim; dönme (x ekseni) ve direksiyon (y ekseni) gölgelendiricide (uTek[i] = açı, dönüş, genişlik, yan)
export function tekerMalzemesi(uTek) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uTek = uTek;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 pbr;
attribute float sabit;
uniform vec4 uTek[4];
varying vec2 vPbr;
vec3 tekerDon(vec3 v, vec4 tk, bool nrm) {
  if (nrm) v.x /= tk.z; else v.x *= tk.z;
  if (sabit < 0.5) { float c = cos(tk.y), s = sin(tk.y); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
  if (tk.w < 0.0) v = vec3(-v.x, v.y, -v.z);
  float c2 = cos(tk.x), s2 = sin(tk.x);
  return vec3(c2 * v.x + s2 * v.z, v.y, -s2 * v.x + c2 * v.z);
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(tekerDon(objectNormal, uTek[gl_InstanceID], true));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tekerDon(transformed, uTek[gl_InstanceID], false);\nvPbr = pbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPbr;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }');
  };
  mat.customProgramCacheKey = () => 'agrida-ortak-teker-v1';
  return mat;
}

// Sahnede ortam yoksa (garaj önizlemesi): yumuşak stüdyo (degrade kubbe + ışık panelleri) → PMREM (çizici başına bir kez)
const YEDEK_ORTAM = new WeakMap();
export function yedekOrtamIste(renderer) {
  if (YEDEK_ORTAM.has(renderer)) return YEDEK_ORTAM.get(renderer);
  YEDEK_ORTAM.set(renderer, null);
  setTimeout(() => { // çizim sırasında başka çizim başlatma
    try {
      const s = new THREE.Scene();
      const kubbe = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vP; void main(){
          float y = vP.y;
          vec3 ust = vec3(0.55, 0.62, 0.72), ufuk = vec3(0.92, 0.9, 0.86), yer = vec3(0.07, 0.07, 0.075);
          vec3 c = y > 0.0 ? mix(ufuk, ust, pow(y, 0.6)) : mix(ufuk * 0.35, yer, pow(-y, 0.35));
          gl_FragColor = vec4(c, 1.0); }`,
      }));
      s.add(kubbe);
      const pm = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6), side: THREE.DoubleSide });
      const panel = (w, h, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); return m; };
      const ps = [panel(30, 6, 0, 18, 0, Math.PI / 2, 0), panel(5, 16, -22, 6, -4, 0, Math.PI / 2), panel(5, 16, 22, 6, 6, 0, -Math.PI / 2), panel(18, 3, 0, 8, -24, 0, 0)];
      const gen = new THREE.PMREMGenerator(renderer);
      YEDEK_ORTAM.set(renderer, gen.fromScene(s, 0.03).texture);
      gen.dispose();
      kubbe.geometry.dispose(); kubbe.material.dispose(); for (const p of ps) p.geometry.dispose(); pm.dispose();
    } catch (h) { /* ortamsız devam */ }
  }, 0);
  return null;
}
// Ortamı yalnız bu aracın malzemelerine bağla (sahne ortamı gündüz/gece değişir; yoğunluk ona göre)
export function ortamBagla(mesh, liste) {
  mesh.onBeforeRender = (renderer, scene) => {
    let env = scene?.environment ?? null, guc = 1;
    if (env) guc = Math.min(1.15, Math.max(0.06, (scene.environmentIntensity ?? 1) * 7));
    else env = yedekOrtamIste(renderer);
    for (const [m, k] of liste) {
      if (!m.envMap !== !env) m.needsUpdate = true;
      m.envMap = env;
      m.envMapIntensity = guc * k;
    }
  };
}

export function plakaYedekMalzeme(metin) {
  if (typeof document === 'undefined') return new THREE.MeshBasicMaterial({ color: '#f0eee6' });
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#f5f4ee'; x.fillRect(0, 0, 256, 64);
  x.fillStyle = '#1b479e'; x.fillRect(0, 0, 32, 64);
  x.fillStyle = '#fff'; x.font = '700 16px Barlow SC, system-ui, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TR', 16, 46);
  x.strokeStyle = '#181818'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
  x.fillStyle = '#141414'; x.font = '700 33px Barlow C, system-ui, Arial'; x.fillText(String(metin).slice(0, 12), 144, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t });
}

// ---------------------------------------------------------------------------------------------
// Izgara yüzey yardımcıları (konum dizisi + yumuşak normaller + hücre seçimi)
// ---------------------------------------------------------------------------------------------
export function izgaraNormal(pos, satir, sutun, hucreler, ters) {
  const nor = new Float32Array(pos.length);
  const ekle = (a, b, c) => {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { nor[i * 3] += nx; nor[i * 3 + 1] += ny; nor[i * 3 + 2] += nz; }
  };
  for (const [i, j] of hucreler) {
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    if (ters) { ekle(v00, v11, v10); ekle(v00, v01, v11); } else { ekle(v00, v10, v11); ekle(v00, v11, v01); }
  }
  for (let i = 0; i < nor.length; i += 3) {
    const L = Math.hypot(nor[i], nor[i + 1], nor[i + 2]);
    if (L > 1e-12) { nor[i] /= L; nor[i + 1] /= L; nor[i + 2] /= L; } else nor[i + 1] = 1;
  }
  return nor;
}
export function hucreYaz(y, pos, nor, sutun, i, j, ters, ofset = 0, icTers = false) {
  const v = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
  const P = v.map((k) => [pos[k * 3] + nor[k * 3] * ofset, pos[k * 3 + 1] + nor[k * 3 + 1] * ofset, pos[k * 3 + 2] + nor[k * 3 + 2] * ofset]);
  const N = v.map((k) => (icTers ? [-nor[k * 3], -nor[k * 3 + 1], -nor[k * 3 + 2]] : [nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]]));
  const t = ters !== icTers;
  if (t) { y.ucgen(P[0], P[3], P[2], N[0], N[3], N[2]); y.ucgen(P[0], P[1], P[3], N[0], N[1], N[3]); } else { y.ucgen(P[0], P[2], P[3], N[0], N[2], N[3]); y.ucgen(P[0], P[3], P[1], N[0], N[3], N[1]); }
}

// Ön / arka yüz: (x, y) → gövde yüzeyinde en önde / en arkada nokta ve yumuşak normal (ızgara, far, stop yüzeye oturur).
// Tam ışın-üçgen kesişimi (xy kovalarında), normal köşe normallerinden ağırlıklı
export function yuzHaritasi(pos, nor, tris, onMu, zEsik, zVars = onMu ? 2.0 : -2.0) {
  const NX = 42, NY = 26, X0 = -1.0, X1 = 1.0, Y0 = 0.1, Y1 = 1.1;
  const kova = Array.from({ length: NX * NY }, () => []);
  const kx = (x) => Math.min(NX - 1, Math.max(0, Math.floor((x - X0) / (X1 - X0) * NX)));
  const ky = (y) => Math.min(NY - 1, Math.max(0, Math.floor((y - Y0) / (Y1 - Y0) * NY)));
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const za = pos[a * 3 + 2], zb = pos[b * 3 + 2], zc = pos[c * 3 + 2];
    if (onMu ? Math.max(za, zb, zc) < zEsik : Math.min(za, zb, zc) > zEsik) continue;
    const xs = [pos[a * 3], pos[b * 3], pos[c * 3]], ys = [pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]];
    for (let j = ky(Math.min(...ys)); j <= ky(Math.max(...ys)); j++) for (let i = kx(Math.min(...xs)); i <= kx(Math.max(...xs)); i++) kova[j * NX + i].push(t);
  }
  const vur = (x, y) => {
    let en = null, enZ = onMu ? -1e9 : 1e9;
    for (const t of kova[ky(y) * NX + kx(x)]) {
      const a = tris[t], b = tris[t + 1], c = tris[t + 2];
      const ax = pos[a * 3], ay = pos[a * 3 + 1], bx = pos[b * 3], by = pos[b * 3 + 1], cx = pos[c * 3], cy = pos[c * 3 + 1];
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-12) continue;
      const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const z = l1 * pos[a * 3 + 2] + l2 * pos[b * 3 + 2] + l3 * pos[c * 3 + 2];
      if (onMu ? z > enZ : z < enZ) { enZ = z; en = [a, b, c, l1, l2, l3]; }
    }
    return en ? { z: enZ, h: en } : null;
  };
  const z = (x, y) => { const r = vur(x, y); return r ? r.z : zVars; };
  const nokta = (x, y) => {
    const r = vur(x, y);
    if (!r) return { p: [x, y, zVars], n: [0, 0, onMu ? 1 : -1] };
    const [a, b, c, l1, l2, l3] = r.h;
    let n = [0, 1, 2].map((k) => l1 * nor[a * 3 + k] + l2 * nor[b * 3 + k] + l3 * nor[c * 3 + k]);
    const L = Math.hypot(...n) || 1; n = n.map((q) => q / L);
    return { p: [x, y, r.z], n };
  };
  return { z, nokta, vurur: (x, y) => !!vur(x, y) };
}
