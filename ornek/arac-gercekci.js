// Gerçekçi spor roadster (markasız, özgün tasarım; logo, amblem ve belirli bir modelin imza ayrıntısı yok).
// Gövde: kontrol noktalı kesitlerden (Catmull-Rom) pürüzsüz loft, yumuşak normaller, gövdeden oyulmuş jant kemerleri,
// koltuk arkası kamburlar, ön cam çerçevesi, yan hava girişleri, kapı çizgileri; boya MeshPhysicalMaterial (vernik/clearcoat).
// Ortam yansıması: sahnenin kendi ortamı (scene.environment; gündüz/gece ile değişir) yalnız bu aracın malzemelerine envMap
// olarak bağlanır; sahnede ortam yoksa (garaj önizlemesi) araca özel küçük bir stüdyo ortamı (PMREM) üretilir.
// Ayrıntılar tek çizimde: köşe rengi + köşe başına pürüzlülük/metallik (krom, alaşım jant, lastik, karbon, deri, plastik).
// Sözleşme araclar-modeller.js ile aynı:
//   sporArabaOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) →
//   { grup, tekerler, onlar, renkAyarla, plakaAyarla, lambalar(durum), farlar(gece), farNoktalari, stopNoktalari,
//     kabinGoz(v), direksiyon, ibreler, icGorunum, surusAyar }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { Ag, C, LAMBA, lambaMalzemesiKur, aracIciKur, MALZ } from './arac-ic.js';
import { Yigin as IcYigin } from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, yanAynaKur, aynaZ } from './arac-ic-kur.js';

// ~250 km/sa tepe hız, yüksek ivme ve fren, alçak gövde
export const SPOR_SURUS = { maxHiz: 69, ivme: 14, fren: 22, donus: 1.1, agirlik: 1450, yerdenYukseklik: 0.12, tekerYaricap: 0.345, aks: 2.64 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ZKO = 0.74;   // kokpit açıklığı önü (ön cam tabanı)
const ZKA = -0.80;  // kokpit açıklığı arkası (koltuk arkası)
const YW = SPOR_SURUS.tekerYaricap;
const ON_AKS = 1.30, ARKA_AKS = -1.34;
const ON_IZ = 0.835, ARKA_IZ = 0.825;
const ON_EN = 0.245, ARKA_EN = 0.295;
const JANT_R = 0.245;
const KEMERLER = [{ zw: ON_AKS, r: 0.415 }, { zw: ARKA_AKS, r: 0.425 }];

// Köşe başına malzeme: [pürüzlülük, metallik]
const M = {
  LASTIK: [0.9, 0.0], YANAK: [0.82, 0.0], JANT: [0.3, 1.0], JANT_IC: [0.5, 0.8], KROM: [0.1, 1.0], DISK: [0.38, 0.85],
  KALIPER: [0.32, 0.1], MAT: [0.66, 0.0], KARA: [0.95, 0.0], PARLAK: [0.12, 0.2], KARBON: [0.3, 0.35], DERI: [0.5, 0.0], LENS: [0.04, 0.55],
  AYNA: [0.03, 1.0], IZGARA: [0.45, 0.3],
};

// ---------------------------------------------------------------------------------------------
// Pürüzsüz profil eğrileri (tekdüze kübik, Fritsch–Carlson: aşma yok)
// ---------------------------------------------------------------------------------------------
function egri(noktalar) {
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

// Boyuna profiller (z: -2,25 kuyruk … +2,25 burun)
const genis = egri([[-2.25, 0.86], [-2.22, 0.93], [-2.15, 0.965], [-2.0, 0.985], [-1.6, 0.995], [-1.34, 0.997], [-1.0, 0.975], [-0.7, 0.945],
  [-0.3, 0.925], [0.2, 0.925], [0.7, 0.94], [1.0, 0.957], [1.3, 0.963], [1.6, 0.955], [1.85, 0.94], [2.02, 0.915], [2.13, 0.88], [2.2, 0.835], [2.25, 0.77]]);
const altY = egri([[-2.25, 0.30], [-2.15, 0.26], [-2.0, 0.20], [-1.8, 0.15], [-1.5, 0.125], [1.6, 0.12], [1.9, 0.125], [2.1, 0.138], [2.25, 0.15]]);
const belY = egri([[-2.25, 0.52], [-2.0, 0.50], [-1.34, 0.48], [0, 0.46], [1.3, 0.46], [2.0, 0.38], [2.25, 0.31]]);
const ortaY = egri([[-2.25, 0.80], [-2.235, 0.855], [-2.2, 0.885], [-2.12, 0.905], [-2.0, 0.905], [-1.7, 0.895], [-1.3, 0.885], [-0.95, 0.875],
  [-0.8, 0.87], [ZKO, 0.84], [1.0, 0.80], [1.3, 0.755], [1.6, 0.69], [1.85, 0.625], [2.05, 0.565], [2.16, 0.52], [2.22, 0.475], [2.25, 0.43]]);
const camurlukY = egri([[-2.25, 0.80], [-2.235, 0.86], [-2.2, 0.895], [-2.12, 0.92], [-2.0, 0.93], [-1.7, 0.955], [-1.34, 0.965], [-1.0, 0.95],
  [-0.8, 0.93], [-0.5, 0.905], [0.0, 0.89], [0.4, 0.885], [ZKO, 0.885], [1.0, 0.85], [1.3, 0.83], [1.6, 0.79], [1.85, 0.715], [2.05, 0.62],
  [2.16, 0.55], [2.22, 0.49], [2.25, 0.44]]);
const tepeIc = egri([[-2.25, 0.20], [-1.34, 0.25], [-0.8, 0.18], [-0.5, 0.14], [0.4, 0.14], [ZKO, 0.16], [1.3, 0.21], [2.25, 0.18]]);
const oyukD = egri([[-1.05, 0], [-0.78, 0.048], [-0.45, 0.055], [0.0, 0.03], [0.5, 0.0]]);
const kenarX = egri([[-2.25, 0.48], [-1.2, 0.60], [-0.8, 0.665], [ZKO, 0.665], [1.2, 0.55], [2.25, 0.45]]);

// Yarım kesitin 8 kontrol noktası (x ≥ 0): taban ortası → taban kenarı → alt köşe → en geniş → omuz → çamurluk tepesi
// → kokpit kenarı (açıklıkta kapı üstü iç kenarı) → üst orta
function kontrolNoktalari(z) {
  const W = genis(z), yb = altY(z), ym = belY(z), yF = camurlukY(z), yC = ortaY(z);
  const xPk = W - tepeIc(z);
  const xc = Math.min(kenarX(z), xPk - 0.06);
  const disari = z > ZKO ? z - ZKO : z < ZKA ? ZKA - z : 0;
  const s = Math.max(0, 1 - disari / 0.14), ss = s * s * (3 - 2 * s);
  const yE = (yC + (yF - yC) * 0.3) * (1 - ss) + (yF - 0.02) * ss;
  const oy = oyukD(z);
  return [[0, yb], [W - 0.32, yb], [W - 0.04 - oy * 0.5, yb + 0.07], [W - oy, ym - oy * 0.6], [W - 0.035, ym + (yF - ym) * 0.62], [xPk, yF], [xc, yE], [0, yC]];
}

// Merkezcil Catmull-Rom (kıvrılma ve aşma yok)
function crNokta(p0, p1, p2, p3, f) {
  const uz = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t0 = 0, t1 = uz(p0, p1), t2 = t1 + uz(p1, p2), t3 = t2 + uz(p2, p3);
  const t = t1 + (t2 - t1) * f;
  const L = (a, b, ta, tb) => { const w = (t - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; };
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  return L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2);
}

// Kesit üstünde sürekli parametre t ∈ [0, 7] (tam sayılar kontrol noktaları)
function kesitNokta(z, t, K = kontrolNoktalari(z)) {
  const i = Math.max(0, Math.min(6, Math.floor(t)));
  const f = Math.min(1, Math.max(0, t - i));
  const ek = [[-K[1][0], K[1][1]], ...K, [-K[6][0], K[6][1]]];
  return crNokta(ek[i], ek[i + 1], ek[i + 2], ek[i + 3], f);
}

// Sol yüzey noktası ve dışa bakan normal
function yuzey(z, t) {
  const a = kesitNokta(z, t);
  const pa = kesitNokta(z, Math.min(7, t + 0.02)), pb = kesitNokta(z, Math.max(0, t - 0.02));
  const e = 0.004, za = kesitNokta(z + e, t), zb = kesitNokta(z - e, t);
  const Tt = new THREE.Vector3(pa[0] - pb[0], pa[1] - pb[1], 0);
  const Tz = new THREE.Vector3(za[0] - zb[0], za[1] - zb[1], 2 * e);
  const n = new THREE.Vector3().crossVectors(Tt, Tz);
  if (n.lengthSq() < 1e-12) n.set(0, 1, 0);
  return { p: new THREE.Vector3(a[0], a[1], z), n: n.normalize() };
}

// Üst yüzeyde verilen |x| için t (t ∈ [5, 7]: çamurluk tepesi → orta)
function tX(z, x) {
  const K = kontrolNoktalari(z);
  let lo = 5, hi = 7;
  for (let k = 0; k < 26; k++) {
    const m = (lo + hi) * 0.5;
    if (kesitNokta(z, m, K)[0] > x) lo = m; else hi = m;
  }
  return (lo + hi) * 0.5;
}
const ustY = (z, x) => kesitNokta(z, tX(z, Math.abs(x)))[1];

// Gövde kesit istasyonları (uçlarda ve jant kemerlerinde sık)
function istasyonlar(mobil) {
  const z = [];
  const aralik = (a, b, adim) => { const n = Math.max(1, Math.round((b - a) / adim)); for (let i = 0; i <= n; i++) z.push(a + (b - a) * (i / n)); };
  if (mobil) {
    z.push(-2.25, -2.242, -2.22, -2.17, -2.09);
    aralik(-1.99, -0.88, 0.12);
    z.push(ZKA);
    aralik(-0.45, 0.45, 0.30);
    z.push(ZKO);
    aralik(0.85, 1.80, 0.12);
    z.push(1.91, 2.01, 2.10, 2.17, 2.215, 2.24, 2.25);
  } else {
    z.push(-2.25, -2.247, -2.24, -2.228, -2.21, -2.185, -2.15, -2.10, -2.04);
    aralik(-1.97, -0.87, 0.05);
    z.push(ZKA);
    aralik(-0.70, 0.64, 0.10);
    z.push(ZKO);
    aralik(0.80, 1.80, 0.05);
    z.push(1.86, 1.92, 1.98, 2.04, 2.09, 2.135, 2.17, 2.20, 2.222, 2.238, 2.247, 2.25);
  }
  z.sort((a, b) => a - b);
  return z.filter((v, i) => i === 0 || v - z[i - 1] > 1e-4);
}

// ---------------------------------------------------------------------------------------------
// Köşe başına pürüzlülük/metallik taşıyan ağ (uv.x = pürüzlülük, uv.y = 1 + metallik; uv.y = 0 → malzeme varsayılanı)
// ---------------------------------------------------------------------------------------------
class PbrAg extends Ag {
  constructor() { super(); this.pbr = null; }
  m(p) { this.pbr = p; return this; }
  _isle(bas) {
    if (!this.pbr) return;
    const [r, mt] = this.pbr;
    for (let i = bas; i < this.U.length; i += 2) { this.U[i] = r; this.U[i + 1] = 1 + mt; }
  }
  ekle(geo, renk, mat4, lambaId) { const b = this.U.length; super.ekle(geo, renk, mat4, lambaId); this._isle(b); return this; }
  dortgen(a, b, c, d, renk, ciftYon, lambaId) { const bs = this.U.length; super.dortgen(a, b, c, d, renk, ciftYon, lambaId); this._isle(bs); return this; }
  // Köşe normalli üçgen (yüz yönü normale göre kendiliğinden düzelir)
  ucgen(a, na, b, nb, c, nc, renk, lambaId = 0) {
    const bs = this.U.length;
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * (na.x + nb.x + nc.x) + fy * (na.y + nb.y + nc.y) + fz * (na.z + nb.z + nc.z) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    const col = C(renk);
    for (const [p, n] of [[a, na], [b, nb], [c, nc]]) {
      this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.C.push(col.r, col.g, col.b); this.U.push(lambaId, 0);
    }
    this._isle(bs);
    return this;
  }
}

// Gövde yüzeyine oturan yama (f(u, v) → [z, t]; s = +1 sol, -1 sağ)
function yama(ag, f, { nu = 4, nv = 2, kalk = 0.004, renk = '#111111', lambaId = 0, s = 1 }) {
  const iz = [];
  for (let i = 0; i <= nu; i++) {
    const sat = [];
    for (let j = 0; j <= nv; j++) {
      const [z, t] = f(i / nu, j / nv);
      const { p, n } = yuzey(z, t);
      p.addScaledVector(n, kalk);
      if (s < 0) { p.x = -p.x; n.x = -n.x; }
      sat.push([p, n]);
    }
    iz.push(sat);
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = iz[i][j], b = iz[i + 1][j], c = iz[i + 1][j + 1], d = iz[i][j + 1];
      ag.ucgen(a[0], a[1], b[0], b[1], c[0], c[1], renk, lambaId);
      ag.ucgen(a[0], a[1], c[0], c[1], d[0], d[1], renk, lambaId);
    }
  }
}

// Halka dilimi blok (fren kaliperi, kemer astarı): açı a, +Z'den +Y'ye ölçülür
function yayBlok(ag, { cx = 0, cy, cz, r0, r1, a0, a1, x0, x1, n = 4, renk, sadeceIc = false }) {
  const P = (r, a, x) => [x, cy + r * Math.sin(a), cz + r * Math.cos(a)];
  for (let i = 0; i < n; i++) {
    const aA = a0 + (a1 - a0) * (i / n), aB = a0 + (a1 - a0) * ((i + 1) / n);
    ag.dortgen(P(r0, aA, cx + x0), P(r0, aB, cx + x0), P(r0, aB, cx + x1), P(r0, aA, cx + x1), renk);
    if (sadeceIc) continue;
    ag.dortgen(P(r1, aA, cx + x0), P(r1, aA, cx + x1), P(r1, aB, cx + x1), P(r1, aB, cx + x0), renk);
    ag.dortgen(P(r0, aA, cx + x1), P(r0, aB, cx + x1), P(r1, aB, cx + x1), P(r1, aA, cx + x1), renk);
    ag.dortgen(P(r0, aA, cx + x0), P(r1, aA, cx + x0), P(r1, aB, cx + x0), P(r0, aB, cx + x0), renk);
  }
  if (!sadeceIc) {
    ag.dortgen(P(r0, a0, cx + x0), P(r0, a0, cx + x1), P(r1, a0, cx + x1), P(r1, a0, cx + x0), renk);
    ag.dortgen(P(r0, a1, cx + x0), P(r1, a1, cx + x0), P(r1, a1, cx + x1), P(r0, a1, cx + x1), renk);
  }
}

// ---------------------------------------------------------------------------------------------
// Malzemeler ve ortam yansıması
// ---------------------------------------------------------------------------------------------
// Ortam yalnız gökten üretildiği için aşağı bakan yansımalar da açık gök görür (alt gövde pembeleşir). Aracın kendi
// malzemelerinde: yansıma yönü ufkun altına indikçe yansıma, normal aşağı döndükçe ortam ışığı kısılır (yer ve gölge payı).
const YER_GOLGESI = `#include <lights_fragment_maps>
#if defined( USE_ENVMAP )
{
  vec3 nW = inverseTransformDirection( geometryNormal, viewMatrix );
  vec3 rW = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
  float kR = mix( 0.10, 1.0, smoothstep( -0.10, 0.08, rW.y ) );
  float kN = mix( 0.25, 1.0, smoothstep( -0.70, 0.40, nW.y ) );
  #if defined( RE_IndirectSpecular )
  radiance *= kR;
  clearcoatRadiance *= kR;
  #endif
  #if defined( RE_IndirectDiffuse )
  iblIrradiance *= kN;
  #endif
}
#endif`;

function boyaMalzemesi(renk) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: C(renk), metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', YER_GOLGESI);
  };
  mat.customProgramCacheKey = () => 'agrida-spor-boya-v1';
  return mat;
}

// uL: lamba kanalları (uv.y < -1 olan üçgenler lambadır, kanal uv.x); lambalar ayrıntı ağının içinde, ek çizim yok
function detayMalzemesi(uL) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.04, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uL = uL;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPbr;\nuniform float uL[7];')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.y > 0.5) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y - 1.0; } else if (vPbr.y < -1.0) { roughnessFactor = 0.22; metalnessFactor = 0.08; }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vPbr.y < -1.0) { int li = int(clamp(floor(vPbr.x + 0.5), 0.0, 6.0)); totalEmissiveRadiance += diffuseColor.rgb * (li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : uL[6]); }')
      .replace('#include <lights_fragment_maps>', YER_GOLGESI);
  };
  mat.customProgramCacheKey = () => 'agrida-spor-pbr-v2';
  return mat;
}

// Sahnede ortam yoksa (garaj önizlemesi): gökyüzü degradesi + yumuşak ışık panelleri → PMREM (çizici başına bir kez)
const YEDEK_ORTAM = new WeakMap();
function yedekOrtamIste(renderer) {
  if (YEDEK_ORTAM.has(renderer)) return YEDEK_ORTAM.get(renderer);
  YEDEK_ORTAM.set(renderer, null);
  // Çizim sırasında başka bir çizim başlatma: bir sonraki görev döngüsünde üret
  setTimeout(() => {
    try {
      const s = new THREE.Scene();
      const gok = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vP; void main(){
          float y = vP.y;
          vec3 ust = vec3(0.62, 0.74, 0.95) * 1.25, ufuk = vec3(1.0, 0.98, 0.95) * 1.1, yer = vec3(0.10, 0.10, 0.11);
          vec3 c = y > 0.0 ? mix(ufuk, ust, pow(y, 0.55)) : mix(ufuk * 0.45, yer, pow(-y, 0.4));
          gl_FragColor = vec4(c, 1.0); }`,
      }));
      s.add(gok);
      const panelM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5), side: THREE.DoubleSide });
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(26, 5), panelM); p1.position.set(0, 18, 4); p1.rotation.x = Math.PI / 2; s.add(p1);
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(4, 14), panelM); p2.position.set(-20, 7, -6); p2.rotation.y = Math.PI / 2; s.add(p2);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(4, 14), panelM); p3.position.set(20, 7, 8); p3.rotation.y = -Math.PI / 2; s.add(p3);
      const pm = new THREE.PMREMGenerator(renderer);
      YEDEK_ORTAM.set(renderer, pm.fromScene(s, 0.02).texture);
      pm.dispose();
      gok.geometry.dispose(); gok.material.dispose(); p1.geometry.dispose(); p2.geometry.dispose(); p3.geometry.dispose(); panelM.dispose();
    } catch (h) { /* ortamsız devam */ }
  }, 0);
  return null;
}

function ortamBagla(mesh, liste) {
  mesh.onBeforeRender = (renderer, scene) => {
    let env = scene?.environment ?? null, guc = 1;
    if (env) guc = Math.min(1.1, Math.max(0.05, (scene.environmentIntensity ?? 1) * 7));
    else env = yedekOrtamIste(renderer);
    for (const [m, k] of liste) {
      if (!m.envMap !== !env) m.needsUpdate = true;
      m.envMap = env;
      m.envMapIntensity = guc * k;
    }
  };
}

function plakaGeometrisi(yerler) {
  const P = [], N = [], U = [];
  for (const { x = 0, y, z, w = 0.5, h = 0.11, arka = false } of yerler) {
    const hw = w * 0.5, hh = h * 0.5;
    const a = arka ? [x + hw, y - hh, z] : [x - hw, y - hh, z], b = arka ? [x - hw, y - hh, z] : [x + hw, y - hh, z];
    const c = arka ? [x - hw, y + hh, z] : [x + hw, y + hh, z], d = arka ? [x + hw, y + hh, z] : [x - hw, y + hh, z];
    P.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1);
    U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------------------------
// Gövde loft'u (+ uç kapakları, kemer oyma, kokpit açıklığı)
// ---------------------------------------------------------------------------------------------
function govdeGeometrisi(mobil) {
  const zler = istasyonlar(mobil);
  const adim = mobil ? [1, 1, 2, 2, 2, 2, 3] : [3, 2, 4, 4, 4, 3, 6];
  const idx = [0];
  for (const a of adim) idx.push(idx[idx.length - 1] + a);
  const Nh = idx[7], R = 2 * Nh, S = zler.length;
  const pos = new Float32Array(S * R * 3);
  const icerde = new Uint8Array(S * R); // jant kemeri çemberinin içinde kalan yan yüz köşeleri
  for (let s = 0; s < S; s++) {
    const z = zler[s], K = kontrolNoktalari(z);
    const yarim = [];
    for (let i = 0; i < 7; i++) for (let k = 0; k < adim[i]; k++) yarim.push(kesitNokta(z, i + k / adim[i], K));
    yarim.push(K[7]);
    for (let r = 0; r < R; r++) {
      const h = r <= Nh ? r : 2 * Nh - r, sg = r <= Nh ? 1 : -1;
      let [x, y] = yarim[h];
      let zz = z;
      // Jant kemeri: çemberin içindeki yan yüz köşeleri en yakın yay noktasına taşınır; tamamen içerde kalan yüzler atlanır
      // (aşağıda) → kemer kenarı temiz bir yay olur
      if (h >= idx[1] && h <= idx[5]) {
        for (const k of KEMERLER) {
          const dz = zz - k.zw, dy = y - YW, d = Math.hypot(dz, dy);
          if (d >= k.r) continue;
          icerde[s * R + r] = 1;
          if (dy >= 0) { const o = k.r / Math.max(d, 1e-5); zz = k.zw + dz * o; y = YW + dy * o; }
          else zz = k.zw + (dz >= 0 ? 1 : -1) * Math.sqrt(k.r * k.r - dy * dy);
        }
      }
      const o = (s * R + r) * 3;
      pos[o] = x * sg; pos[o + 1] = y; pos[o + 2] = zz;
    }
  }
  const ind = [];
  for (let s = 0; s < S - 1; s++) {
    const acik = zler[s] >= ZKA - 1e-6 && zler[s + 1] <= ZKO + 1e-6;
    for (let r = 0; r < R; r++) {
      if (acik && r >= idx[6] && r <= 2 * Nh - idx[6] - 1) continue;
      const r2 = (r + 1) % R;
      const a = s * R + r, b = (s + 1) * R + r, c = (s + 1) * R + r2, d = s * R + r2;
      if (icerde[a] && icerde[b] && icerde[c] && icerde[d]) continue;
      ind.push(a, d, c, a, c, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();

  // Uç kapakları (ön tampon yüzü, arka panel): düz normal, ayrı köşeler
  const kapak = (s, yon) => {
    const P = [], N = [];
    let cx = 0, cy = 0;
    for (let r = 0; r < R; r++) { cx += pos[(s * R + r) * 3]; cy += pos[(s * R + r) * 3 + 1]; }
    cx /= R; cy /= R;
    const z = pos[(s * R) * 3 + 2];
    for (let r = 0; r < R; r++) {
      const r2 = (r + 1) % R;
      const A = [pos[(s * R + r) * 3], pos[(s * R + r) * 3 + 1], z], B = [pos[(s * R + r2) * 3], pos[(s * R + r2) * 3 + 1], z];
      if (yon > 0) P.push(cx, cy, z, ...A, ...B); else P.push(cx, cy, z, ...B, ...A);
      for (let i = 0; i < 3; i++) N.push(0, 0, yon);
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    kg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    return kg;
  };
  return { govde: g, onKapak: kapak(S - 1, 1), arkaKapak: kapak(0, -1), zler };
}

// Koltuk arkası kambur (yarım elips kesitli, önü yuvarlak, kuyruğa doğru incelir)
function kamburGeometrisi(s, mobil) {
  const nu = mobil ? 6 : 20, nv = mobil ? 6 : 14;
  const x0 = 0.375 * s, z0 = -0.765, L = 1.10, uR = 0.09;
  const pos = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const z = z0 - u * L;
    const fr = u < uR ? Math.sqrt(Math.max(0, 1 - ((uR - u) / uR) ** 2)) : 1;
    const incel = u < uR ? 1 : Math.pow(1 - (u - uR) / (1 - uR), 1.15);
    const a = 0.135 * fr * (1 - 0.3 * u);
    const h = (0.175 * incel + 0.035) * fr;
    const yb = ustY(z, Math.abs(x0)) - 0.035;
    for (let j = 0; j <= nv; j++) {
      const f = Math.PI * (j / nv), cf = Math.cos(f), sf = Math.sin(f);
      const x = x0 + s * a * Math.sign(cf) * Math.pow(Math.abs(cf), 0.85);
      pos.push(x, yb + h * Math.pow(sf, 0.8), z);
    }
  }
  const ind = [];
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = (i + 1) * (nv + 1) + j, c = b + 1, d = a + 1;
      if (s > 0) ind.push(a, b, c, a, c, d); else ind.push(a, c, b, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------------------------
// Teker: alçak profilli lastik + 5 kollu çanaklı alaşım jant + delikli disk görünümü + bijon + göbek kapağı
// ---------------------------------------------------------------------------------------------
function tekerEkle(ag, { cx = 0, r, en, sol, mobil, sade }) {
  const seg = sade ? 12 : mobil ? 14 : 44;
  const sg = sol ? 1 : -1, hw = en * 0.5, jr = JANT_R;
  const JANT = '#a7abb1', LASTIK = '#141415', YANAK = '#1b1b1d';
  const prof = mobil || sade
    ? [[jr + 0.006, -hw * 0.82], [r - 0.032, -hw], [r - 0.006, -hw * 0.92], [r, -hw * 0.7], [r, hw * 0.7], [r - 0.006, hw * 0.92], [r - 0.032, hw], [jr + 0.006, hw * 0.82]]
    : [[jr + 0.006, -hw * 0.82], [jr + 0.03, -hw * 0.98], [r - 0.032, -hw], [r - 0.008, -hw * 0.94], [r, -hw * 0.78],
      [r, hw * 0.78], [r - 0.008, hw * 0.94], [r - 0.032, hw], [jr + 0.03, hw * 0.98], [jr + 0.006, hw * 0.82]];
  const lastik = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), seg).rotateZ(Math.PI / 2).translate(cx, 0, 0);
  ag.m(M.LASTIK).ekle(lastik, LASTIK);
  if (!sade && !mobil) {
    // Lastik yanağında ince parlak sırt (yanak ile jant arasında koruma çizgisi)
    ag.m(M.YANAK).ekle(new THREE.TorusGeometry(jr + 0.034, 0.006, 4, seg).rotateY(Math.PI / 2).translate(cx + sg * hw * 0.9, 0, 0), YANAK);
  }
  // Jant çanağı (iç yüzü görünür) + dış dudak
  ag.m(M.JANT_IC).ekle(new THREE.CylinderGeometry(jr - 0.004, jr - 0.004, en * 0.8, seg, 1, true).rotateZ(Math.PI / 2).translate(cx, 0, 0), '#4b4e54');
  ag.m(M.JANT).ekle(new THREE.TorusGeometry(jr - 0.004, 0.012, sade || mobil ? 3 : 6, seg).rotateY(Math.PI / 2).translate(cx + sg * hw * 0.8, 0, 0), JANT);
  // Fren diski (tekerle döner) + disk göbeği
  if (!sade) {
    ag.m(M.DISK).ekle(new THREE.CylinderGeometry(0.182, 0.182, 0.026, mobil ? 12 : 36).rotateZ(Math.PI / 2).translate(cx - sg * 0.015, 0, 0), '#8a8c8f');
    ag.m(M.JANT_IC).ekle(new THREE.CylinderGeometry(0.09, 0.09, 0.05, mobil ? 8 : 16, 1, mobil).rotateZ(Math.PI / 2).translate(cx + sg * 0.012, 0, 0), '#3a3b3e');
  }
  // 5 çanaklı kol: göbekte içeride, jantta dudakla aynı düzlemde; köke doğru incelir, janta doğru açılır
  ag.m(M.JANT);
  const xYuz = hw * 0.74, derin = 0.03, r0 = 0.066, r1 = jr - 0.008;
  const qs = sade || mobil ? [0, 1] : [0, 0.3, 0.65, 1];
  for (let k = 0; k < 5; k++) {
    const al = (k / 5) * Math.PI * 2 + 0.3;
    const ca = Math.cos(al), sa = Math.sin(al);
    const nokta = (q, yan, arka) => {
      const rho = r0 + (r1 - r0) * q;
      const w = (0.021 + 0.016 * q + (q > 0.8 ? (q - 0.8) * 0.12 : 0)) * yan;
      const xf = sg * (xYuz - 0.034 * (1 - q) * (1 - q * 0.4) - (arka ? derin : 0));
      return [cx + xf, rho * ca - w * sa, rho * sa + w * ca];
    };
    for (let i = 0; i < qs.length - 1; i++) {
      const qa = qs[i], qb = qs[i + 1];
      ag.dortgen(nokta(qa, -1, false), nokta(qb, -1, false), nokta(qb, 1, false), nokta(qa, 1, false), JANT);
      if (sade) continue;
      ag.dortgen(nokta(qa, 1, false), nokta(qb, 1, false), nokta(qb, 1, true), nokta(qa, 1, true), JANT);
      ag.dortgen(nokta(qa, -1, true), nokta(qb, -1, true), nokta(qb, -1, false), nokta(qa, -1, false), JANT);
    }
  }
  // Göbek + kapak (logo yok) + 5 bijon
  ag.m(M.JANT).ekle(new THREE.CylinderGeometry(0.068, 0.074, 0.03, sade || mobil ? 8 : 16).rotateZ(Math.PI / 2).translate(cx + sg * (xYuz - 0.049), 0, 0), JANT);
  ag.m(M.PARLAK).ekle(new THREE.CylinderGeometry(0.033, 0.033, 0.012, sade || mobil ? 8 : 16).rotateZ(Math.PI / 2).translate(cx + sg * (xYuz - 0.03), 0, 0), '#151618');
  if (!mobil && !sade) {
    ag.m(M.KROM);
    for (let k = 0; k < 5; k++) {
      const al = (k / 5) * Math.PI * 2 + 0.3 + Math.PI / 5;
      ag.ekle(new THREE.CylinderGeometry(0.0085, 0.0095, 0.016, 6).rotateZ(Math.PI / 2).translate(cx + sg * (xYuz - 0.03), 0.05 * Math.cos(al), 0.05 * Math.sin(al)), '#d6d8dc');
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function sporArabaOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#b3141b';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 SPR 04';
  const plakaMalzemesi = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : null;
  const ince = !mobil && !sade;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'spor';
  const korunan = new Set();

  // Malzemeler
  const boyaM = boyaMalzemesi(renk);
  const lamba = lambaMalzemesiKur(), detayM = detayMalzemesi(lamba.mat.userData.uL);
  const camM = new THREE.MeshStandardMaterial({
    color: '#0e161c', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
  });
  camM.userData.outlineParameters = { visible: false };

  const boya = new Ag();       // boya (tek çizim): gövde + kapaklar + kamburlar + ayna kabukları
  const ayr = new PbrAg();      // ayrıntı + iç mekân (tek çizim)
  const lam = new PbrAg();      // lambalar (tek çizim, 7 kanal)
  const cam = new Ag();         // ön cam (tek çizim)

  // ---- 1) GÖVDE ----
  const { govde, onKapak, arkaKapak } = govdeGeometrisi(mobil);
  boya.ekle(govde, '#ffffff');
  boya.ekle(onKapak, '#ffffff');
  boya.ekle(arkaKapak, '#ffffff');
  for (const s of [1, -1]) boya.ekle(kamburGeometrisi(s, mobil), '#ffffff');

  // ---- 2) JANT KEMERİ ASTARLARI + İÇ DUVAR (gövde kabuğunun içi görünmez) ----
  ayr.m(M.KARA);
  for (const k of KEMERLER) {
    const W = genis(k.zw), yb = altY(k.zw) + 0.035;
    const aMin = Math.asin(Math.max(-0.95, (yb - YW) / k.r));
    const xo = W - 0.012, xi = W - 0.345;
    const n = sade ? 6 : mobil ? 8 : 16;
    for (const s of [1, -1]) {
      yayBlok(ayr, { cx: 0, cy: YW, cz: k.zw, r0: k.r + 0.004, r1: k.r + 0.004, a0: aMin, a1: Math.PI - aMin, x0: s * xo, x1: s * xi, n, renk: '#050505', sadeceIc: true });
      // iç duvar (yelpaze)
      const merkez = [s * xi, YW, k.zw];
      for (let i = 0; i < n; i++) {
        const aA = aMin + (Math.PI - 2 * aMin) * (i / n), aB = aMin + (Math.PI - 2 * aMin) * ((i + 1) / n);
        ayr.dortgen(merkez, [s * xi, YW + (k.r + 0.004) * Math.sin(aA), k.zw + (k.r + 0.004) * Math.cos(aA)],
          [s * xi, YW + (k.r + 0.004) * Math.sin(aB), k.zw + (k.r + 0.004) * Math.cos(aB)], merkez, '#050505');
      }
      const yA = YW + (k.r + 0.004) * Math.sin(aMin), zA = (k.r + 0.004) * Math.cos(aMin);
      ayr.dortgen([s * xi, yA, k.zw + zA], [s * xi, yA, k.zw - zA], merkez, merkez, '#050505');
    }
  }

  // ---- 3) ALT GÖVDE: koyu taban sacı + arka difüzör + ön splitter ----
  ayr.m(M.MAT).kutu(-0.62, 0.62, 0.114, 0.118, -1.85, 1.95, '#121213');
  ayr.m(M.KARBON);
  ayr.dortgen([0.72, 0.118, -1.80], [-0.72, 0.118, -1.80], [-0.72, 0.285, -2.252], [0.72, 0.285, -2.252], '#18191b', true);
  if (!sade) {
    ayr.m(M.MAT);
    for (const fx of [-0.54, -0.27, 0, 0.27, 0.54]) {
      ayr.dortgen([fx, 0.13, -1.86], [fx, 0.29, -2.255], [fx, 0.20, -2.27], [fx, 0.125, -1.98], '#121214', true);
    }
  }
  ayr.m(M.KARA).kutu(-0.70, 0.70, 0.12, 0.132, 2.02, 2.272, '#0b0b0c');                               // ön splitter
  ayr.kutu(-0.80, 0.80, 0.292, 0.40, -2.262, -2.249, '#141416');                            // arka alt panel (difüzör yüzü)

  // ---- 4) ÖN YÜZ (z = +2,25 kapağı): orta hava girişi + yan girişler ----
  {
    const zf = 2.252;
    ayr.m(M.IZGARA).kutu(-0.46, 0.46, 0.19, 0.335, zf - 0.008, zf + 0.002, '#0b0b0c');
    if (!sade) {
      ayr.m(M.PARLAK);
      for (const y of [0.225, 0.262, 0.299]) ayr.kutu(-0.44, 0.44, y - 0.004, y + 0.004, zf, zf + 0.006, '#26272a');
      for (const s of [-1, 1]) {
        ayr.m(M.IZGARA).kutu(s > 0 ? 0.50 : -0.62, s > 0 ? 0.62 : -0.50, 0.215, 0.315, zf - 0.008, zf + 0.002, '#0b0b0c');
        ayr.m(M.PARLAK).kutu(s > 0 ? 0.50 : -0.62, s > 0 ? 0.62 : -0.50, 0.262, 0.270, zf, zf + 0.005, '#2a2b2e');
      }
    }
  }

  // ---- 5) FARLAR (ince eğik LED şerit + projektör + sinyal; çamurluk köşesine oturur) ----
  const farZT = (u, v) => { const a = 3.9 + 0.85 * u, b = 4.75 + 0.45 * u; return [2.19 - 0.36 * u, a + (b - a) * v]; };
  for (const s of [1, -1]) {
    const nu = sade ? 2 : mobil ? 4 : 10, nv = sade ? 1 : 2;
    const k0 = mobil ? 0.006 : 0.004;
    ayr.m(M.LENS);
    yama(ayr, farZT, { nu, nv, kalk: k0, renk: '#1a1f25', s });
    if (!sade) {
      ayr.m(M.KROM);
      yama(ayr, (u, v) => farZT(0.1 + 0.85 * u, 0.22 + 0.48 * v), { nu, nv: 1, kalk: k0 + 0.002, renk: '#8e959d', s });
    }
    const kanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    yama(lam, (u, v) => farZT(0.02 + 0.98 * u, 0.76 + 0.18 * v), { nu, nv: 1, kalk: k0 + 0.004, renk: '#f4f8ff', lambaId: LAMBA.FAR, s });
    yama(lam, (u, v) => farZT(0.16 + 0.26 * u, 0.30 + 0.36 * v), { nu: sade ? 1 : 2, nv: 1, kalk: k0 + 0.004, renk: '#e4ebf7', lambaId: LAMBA.FAR, s });
    yama(lam, (u, v) => farZT(0.0 + 0.09 * u, 0.10 + 0.64 * v), { nu: 1, nv: 1, kalk: k0 + 0.004, renk: '#ff9a26', lambaId: kanal, s });
  }

  // ---- 6) YAN: kapı çizgileri, kapı kolu, yan hava girişi, eşik (karbon) ----
  for (const s of [1, -1]) {
    const kalk = mobil ? 0.006 : 0.0035;
    if (!sade) {
      ayr.m(M.MAT);
      for (const zc of [0.70, -0.52]) yama(ayr, (u, v) => [zc - 0.0035 + 0.007 * v, 2.15 + 3.85 * u], { nu: mobil ? 4 : 12, nv: 1, kalk, renk: '#08080a', s });
      // Kapı kolu: gömme koyu yuva + krom çubuk
      yama(ayr, (u, v) => [-0.42 + 0.15 * u, 4.20 + 0.20 * v], { nu: 2, nv: 1, kalk, renk: '#0e0e10', s });
      ayr.m(M.KROM);
      yama(ayr, (u, v) => [-0.41 + 0.13 * u, 4.27 + 0.06 * v], { nu: 2, nv: 1, kalk: kalk + 0.005, renk: '#d4d6da', s });
    }
    // Yan hava girişi (arka kemerin önünde, eğik ön kenar) + iç kanatçıklar
    const giris = (u, v) => [(-0.64 - 0.24 * u) * (1 - v) + (-0.50 - 0.48 * u) * v, 2.95 + 1.30 * v];
    ayr.m(M.MAT);
    yama(ayr, giris, { nu: sade ? 2 : mobil ? 3 : 8, nv: sade ? 1 : mobil ? 2 : 4, kalk, renk: '#0b0b0d', s });
    if (!sade) {
      ayr.m(M.PARLAK);
      for (const v0 of [0.3, 0.6]) yama(ayr, (u, v) => giris(0.05 + 0.9 * u, v0 + 0.05 * v), { nu: mobil ? 2 : 6, nv: 1, kalk: kalk + 0.006, renk: '#2a2b2f', s });
    }
    // Karbon eşik
    ayr.m(M.KARBON);
    yama(ayr, (u, v) => [-0.93 + 1.83 * u, 1.55 + 0.75 * v], { nu: sade ? 2 : mobil ? 6 : 26, nv: sade ? 1 : 2, kalk: kalk + 0.002, renk: '#1a1b1e', s });
  }

  // ---- 7) ARKA YÜZ: yuvarlak çift halkalı LED stoplar, ızgara bandı, 3. stop, plaka yuvası, çift egzoz, reflektör ----
  const stopNoktalari = [];
  {
    const zr = -2.25;
    const segH = sade ? 10 : mobil ? 12 : 32;
    for (const s of [1, -1]) {
      const lx = s * 0.63, ly = 0.655;
      stopNoktalari.push({ x: lx, y: ly, z: zr - 0.03 });
      const kanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
      ayr.m(M.KROM).ekle(new THREE.CylinderGeometry(0.104, 0.108, 0.034, segH, 1, true).rotateX(Math.PI / 2).translate(lx, ly, zr - 0.017), '#bfc2c7');
      ayr.m(M.LENS).ekle(new THREE.CircleGeometry(0.104, segH).rotateY(Math.PI).translate(lx, ly, zr - 0.03), '#1d0606');
      lam.ekle(new THREE.TorusGeometry(0.081, 0.011, sade || mobil ? 3 : 6, segH).translate(lx, ly, zr - 0.033), '#e00c06', null, LAMBA.STOP);
      lam.ekle(new THREE.TorusGeometry(0.049, 0.009, sade || mobil ? 3 : 6, segH).translate(lx, ly, zr - 0.033), '#ff7c18', null, kanal);
      lam.ekle(new THREE.CircleGeometry(0.023, sade ? 8 : 16).rotateY(Math.PI).translate(lx, ly, zr - 0.036), '#f6f4ee', null, LAMBA.GERI);
      if (!sade) {
        ayr.m(M.LENS).kutu(s > 0 ? 0.70 : -0.80, s > 0 ? 0.80 : -0.70, 0.322, 0.345, zr - 0.016, zr - 0.012, '#5a0909'); // reflektör
      }
    }
    // Stoplar arası koyu ızgara bandı + ince yatay çıtalar
    ayr.m(M.IZGARA).kutu(-0.48, 0.48, 0.585, 0.705, zr - 0.006, zr + 0.002, '#0b0b0c');
    if (!sade) {
      ayr.m(M.PARLAK);
      for (const y of [0.612, 0.645, 0.678]) ayr.kutu(-0.47, 0.47, y - 0.004, y + 0.004, zr - 0.01, zr - 0.004, '#28292c');
    }
    lam.kutu(-0.30, 0.30, 0.764, 0.776, zr - 0.006, zr + 0.001, '#d80a04', LAMBA.STOP);      // 3. stop (ince LED şerit)
    // Plaka yuvası + plaka lambası
    ayr.m(M.MAT).kutu(-0.29, 0.29, 0.40, 0.545, zr - 0.006, zr + 0.002, '#101012');
    ayr.m(M.PARLAK).kutu(-0.09, 0.09, 0.532, 0.548, zr - 0.02, zr - 0.004, '#1a1b1e');
    lam.kutu(-0.065, 0.065, 0.528, 0.534, zr - 0.018, zr - 0.006, '#ffe9b8', LAMBA.PLAKA);
    // Çift egzoz (iki yanda birer uç; ortada değil)
    for (const s of [1, -1]) {
      const ex = s * 0.44, ey = 0.345;
      ayr.m(M.KROM).ekle(new THREE.CylinderGeometry(0.047, 0.047, 0.09, sade ? 10 : mobil ? 14 : 24, 1, true).rotateX(Math.PI / 2).translate(ex, ey, zr - 0.02), '#cfd2d6');
      if (ince) ayr.m(M.KROM).ekle(new THREE.TorusGeometry(0.047, 0.006, 4, 24).translate(ex, ey, zr - 0.065), '#e2e4e8');
      ayr.m(M.MAT).ekle(new THREE.CircleGeometry(0.044, sade ? 10 : 16).rotateY(Math.PI).translate(ex, ey, zr - 0.04), '#060606');
    }
  }

  // ---- 8) ÜST: motor kapağı panjurları (kamburlar arası), ön kaput hava çıkışları ve kaput çizgisi ----
  if (!sade) {
    const panjurZT = (z0, z1, x0, x1) => (u, v) => { const z = z0 + (z1 - z0) * u; return [z, tX(z, x0 + (x1 - x0) * v)]; };
    const kalkU = mobil ? 0.006 : 0.0035;
    // Kaput çizgisi (ön bagaj kapağı kenarı): ön kenar, iki yan, arka kenar
    ayr.m(M.MAT);
    const kaputX = (z) => 0.44 + (2.08 - z) * 0.11;
    for (const s of [1, -1]) {
      yama(ayr, (u, v) => { const z = 2.08 - 1.10 * u; const x = kaputX(z) - 0.0025 + 0.005 * v; return [z, tX(z, x)]; }, { nu: mobil ? 4 : 14, nv: 1, kalk: kalkU, renk: '#0a0a0b', s });
      yama(ayr, (u, v) => { const z = 2.08 - 0.0025 + 0.005 * v; return [z, tX(z, kaputX(2.08) * (1 - u))]; }, { nu: mobil ? 2 : 6, nv: 1, kalk: kalkU, renk: '#0a0a0b', s });
      yama(ayr, (u, v) => { const z = 0.98 - 0.0025 + 0.005 * v; return [z, tX(z, kaputX(0.98) * (1 - u))]; }, { nu: mobil ? 2 : 6, nv: 1, kalk: kalkU, renk: '#0a0a0b', s });
      // Kaput hava çıkışı (radyatör): koyu yuva + 4 ince kanat
      yama(ayr, panjurZT(1.60, 1.90, 0.40, 0.14), { nu: mobil ? 2 : 4, nv: mobil ? 1 : 3, kalk: kalkU, renk: '#0b0b0c', s });
      if (!mobil) {
        ayr.m(M.PARLAK);
        for (let i = 0; i < 4; i++) {
          const zc = 1.635 + i * 0.077;
          yama(ayr, panjurZT(zc - 0.008, zc + 0.008, 0.39, 0.15), { nu: 1, nv: 3, kalk: 0.007, renk: '#2b2c30', s });
        }
        ayr.m(M.MAT);
      }
    }
    ayr.m(M.MAT);
    yama(ayr, panjurZT(-1.70, -1.02, 0.205, 0.0), { nu: mobil ? 2 : 6, nv: mobil ? 1 : 3, kalk: mobil ? 0.006 : 0.004, renk: '#0b0b0c', s: 1 });
    yama(ayr, panjurZT(-1.70, -1.02, 0.205, 0.0), { nu: mobil ? 2 : 6, nv: mobil ? 1 : 3, kalk: mobil ? 0.006 : 0.004, renk: '#0b0b0c', s: -1 });
    ayr.m(M.PARLAK);
    const nSlat = mobil ? 4 : 8;
    for (let i = 0; i < nSlat; i++) {
      const zc = -1.06 - (i + 0.5) * (0.64 / nSlat);
      for (const s of [1, -1]) yama(ayr, panjurZT(zc - 0.012, zc + 0.012, 0.195, 0.0), { nu: 1, nv: mobil ? 1 : 3, kalk: mobil ? 0.010 : 0.008, renk: '#2b2c30', s });
    }
  }

  // ---- 9) ÖN CAM + ÇERÇEVE ----
  const camNokta = (u, v) => {
    const xb = 0.70 * u, zb = ZKO + 0.004 - 0.015 * u * u;
    const yb = ustY(zb, Math.abs(xb)) + 0.006;
    const xt = 0.585 * u, yt = 1.15 - 0.03 * u * u, zt = 0.20 - 0.06 * u * u;
    return [xb + (xt - xb) * v, yb + (yt - yb) * v, zb + (zt - zb) * v];
  };
  {
    const nu = mobil || sade ? 4 : 12, nv = mobil || sade ? 1 : 3;
    const hedef = sade ? ayr : cam;
    if (sade) ayr.m(M.LENS);
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const u0 = -1 + 2 * (i / nu), u1 = -1 + 2 * ((i + 1) / nu), v0 = j / nv, v1 = (j + 1) / nv;
        hedef.dortgen(camNokta(u0, v0), camNokta(u1, v0), camNokta(u1, v1), camNokta(u0, v1), '#101a20');
      }
    }
    ayr.m(M.PARLAK);
    const rS = 0.022;
    const ust = [];
    for (let i = 0; i <= (mobil ? 4 : 10); i++) ust.push(camNokta(-1 + 2 * (i / (mobil ? 4 : 10)), 1));
    for (let i = 0; i < ust.length - 1; i++) ayr.boru(ust[i], ust[i + 1], rS, '#111214', ince ? 6 : 4);
    for (const u of [-1, 1]) {
      const a = camNokta(u, 0), b = camNokta(u, 1);
      ayr.boru([a[0] + u * 0.004, a[1] - 0.01, a[2] + 0.01], b, 0.024, '#111214', ince ? 7 : 4);
    }
    ayr.m(M.MAT);
    const alt = [];
    for (let i = 0; i <= (mobil ? 4 : 10); i++) alt.push(camNokta(-1 + 2 * (i / (mobil ? 4 : 10)), 0));
    for (let i = 0; i < alt.length - 1; i++) ayr.boru(alt[i], alt[i + 1], 0.011, '#0d0d0e', ince ? 5 : 3);
    // Silecek (tek kol, sürücü önünde)
    if (!sade) ayr.boru([0.06, ustY(ZKO + 0.05, 0.06) + 0.012, ZKO + 0.05], [0.56, ustY(ZKO + 0.02, 0.56) + 0.03, ZKO + 0.0], 0.007, '#121214', 5);
  }

  // ---- 10) DIŞ AYNALAR (gövde renkli kabuk + koyu sap + ayna camı) ----
  const yanAynalar = [], GOZ = [0.36, 1.04, -0.32];
  // arac-ortak yığınını bu dosyanın ağlarına ekle: hedef boya (düz renk), ayrıntı (uv: pürüz, 1 + metallik) ve lambalar (uv: kanal)
  const yiginAktar = (y, hedef) => {
    for (let i = 0; i < y.K.length; i++) {
      const lm = hedef !== boya && y.K[i] > 0, h = lm ? lam : hedef;
      h.P.push(y.P[i * 3], y.P[i * 3 + 1], y.P[i * 3 + 2]); h.N.push(y.N[i * 3], y.N[i * 3 + 1], y.N[i * 3 + 2]); h.C.push(y.C[i * 3], y.C[i * 3 + 1], y.C[i * 3 + 2]);
      if (lm) h.U.push(y.K[i] - 1, 0); else if (hedef === boya) { h.U.push(0, 0); h.M.push(0); } else h.U.push(y.R[i * 2], 1 + y.R[i * 2 + 1]);
    }
  };
  if (!sade) { // gerçek aynalar: sürücüye ayarlı cam (arac-ayna.js), ince ayak
    const yB = new IcYigin().ayar('#ffffff', [0, 0]), yA = new IcYigin();
    for (const s of [1, -1]) {
      const zC = aynaZ(GOZ, 0.955, 41), kx = kontrolNoktalari(zC + 0.13)[5];
      yanAynalar.push(yanAynaKur({ boya: yB, ayr: yA, s, c: [s * 0.955, 0.985, zC], kok: [s * (kx[0] - 0.01), kx[1] - 0.006, zC + 0.13], goz: GOZ, w: 0.164, h: 0.090, kose: 0.72, derin: 0.10, az: mobil }));
    }
    yiginAktar(yB, boya); yiginAktar(yA, ayr);
  } else for (const s of [1, -1]) {
    const hx = s * 0.975, hy = 0.965, hz = 0.55;
    const kabuk = new THREE.SphereGeometry(1, mobil || sade ? 10 : 18, mobil || sade ? 6 : 12, 0, Math.PI).scale(0.096, 0.05, 0.088).translate(hx, hy, hz);
    boya.ekle(kabuk, '#ffffff');
    ayr.m(M.PARLAK).boru([s * 0.84, 0.885, 0.615], [s * 0.95, 0.955, 0.585], 0.013, '#121214', 6);
    ayr.m(M.AYNA).ekle(new THREE.CircleGeometry(1, mobil || sade ? 10 : 20).scale(0.086, 0.043, 1).rotateY(Math.PI).translate(hx, hy, hz - 0.001), '#9aa4ae');
    if (ince) ayr.m(M.PARLAK).ekle(new THREE.TorusGeometry(1, 0.08, 3, 20).scale(0.092, 0.047, 0.08).translate(hx, hy, hz - 0.002), '#121214');
  }

  // ---- 11) KOKPİT KENARI: kapı içi döşemeleri, arka bölme, deri kenar şeridi ----
  if (!sade) {
    const zK = [];
    const nK = mobil ? 6 : 16;
    for (let i = 0; i <= nK; i++) zK.push(ZKA + (ZKO - ZKA) * (i / nK));
    ayr.m(M.DERI);
    for (const s of [1, -1]) { // kapı döşemesi arac-ic-kur.js'te
      // Kapı üstü deri kenar şeridi
      const kenar = zK.map((z) => { const k = kontrolNoktalari(z)[6]; return [s * (k[0] - 0.004), k[1] - 0.004, z]; });
      if (ince) for (let i = 0; i < kenar.length - 1; i++) ayr.boru(kenar[i], kenar[i + 1], 0.013, '#151517', 6);
    }
    // Arka bölme (koltuk arkası) + arka kenar şeridi
    const KA = kontrolNoktalari(ZKA);
    const nB = mobil ? 4 : 10;
    const arkaKenar = [];
    for (let i = 0; i <= nB; i++) {
      const x = -KA[6][0] + 2 * KA[6][0] * (i / nB);
      arkaKenar.push([x, ustY(ZKA, Math.abs(x)) - 0.004, ZKA + 0.002]);
    }
    for (let i = 0; i < nB; i++) {
      const a = arkaKenar[i], b = arkaKenar[i + 1];
      ayr.dortgen([a[0], 0.2, a[2]], [b[0], 0.2, b[2]], b, a, '#18181a');
      if (ince) ayr.boru(a, b, 0.013, '#151517', 6);
    }
  }

  // ---- 12) FREN KALİPERLERİ (dönmez; disk arkasında) ----
  if (!sade) {
    ayr.m(M.KALIPER);
    for (const [iz, zw, en] of [[ON_IZ, ON_AKS, ON_EN], [ARKA_IZ, ARKA_AKS, ARKA_EN]]) {
      for (const s of [1, -1]) {
        const xd = s * iz - s * 0.015;
        yayBlok(ayr, { cx: xd, cy: YW, cz: zw, r0: 0.128, r1: 0.196, a0: 2.15, a1: 2.95, x0: -0.032, x1: 0.032, n: mobil ? 2 : 5, renk: '#d9a521' });
      }
    }
  }

  // ---- 13) İÇ MEKÂN (torpido, kadranlar, sürücü, direksiyon, eller; tavan yok) + spor koltuklar ----
  ayr.m(null);
  let icm = null;
  if (!sade) {
    const ic = icYiginHazirla(new IcYigin()), ek = new IcYigin(), kY = (z) => kontrolNoktalari(Math.max(ZKA, Math.min(ZKO, z)))[6];
    const KIRMIZI = '#4c1518', DELIKLI = [M.DERI, MALZ.DELIKLI_DERI], FIRCA = ['#3b3b3d', [0.34, 0.85], MALZ.METAL];
    icm = icMekanKur({
      sec, mobil, az: mobil, grup, korunan, ic, ayr: ek, ayrM: detayM, lamba, ad: 'spor', yanAynalar,
      cfg: {
        goz: GOZ, yTaban: 0.20, zCamAlt: ZKO, camTabanY: (x) => ustY(ZKO + 0.012, Math.min(Math.abs(x), 0.66)) + 0.002,
        duvarX: (z) => kY(z)[0] - 0.002, yBel: (z) => kY(z)[1] - 0.004, zKapiArka: ZKA + 0.012, zZeminArka: ZKA + 0.002,
        yTavan: 1.14, zOnCamUst: 0.19, onCamY: (z) => 1.135 - (Math.max(0.20, Math.min(ZKO, z)) - 0.20) / (ZKO - 0.20) * 0.30, ustuAcik: true, kemerYok: true,
        direksiyonR: 0.176, direksiyonIleri: 0.55, direksiyonAsagi: 0.32, kolonEgim: 0.42, maxKmh: 320, maxRpm: 9000, koltukGeri: 0.02, sirtBoy: 0.60,
        tema: { vurgu: '#c8141e', ortam: '#ff3326', dikis: '#b3121b', koltukYan: '#1c1b1b', koltukOrta: KIRMIZI, koltukOrtaMalz: DELIKLI, desen: null, torpido: '#222222', torpidoDeri: true, kumas: KIRMIZI, kapiPanelMalz: M.DERI, sus: FIRCA, konsolUst: FIRCA, kadran: 'spor', kolcak: '#1c1b1b', surusKipi: 'SPOR' },
      },
      arka: () => { // koltuk arkası bölmesi: deri kaplı alın, dikişli üst kenar
        if (mobil) { // seyrek gövdede açıklığın kenarı kırık çizgidir: fitil aynı köşelerden geçer, kapı üstüyle gövde arasında aralık kalmaz
          const Z = [ZKA, -0.45, -0.15, 0.15, 0.45, ZKO], iki = (a, b, c, e) => { ic.dortgen(a, b, c, e); ic.dortgen(e, c, b, a); };
          ic.ayar('#121313', M.DOKULU);
          for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = kY(Z[i]), b = kY(Z[i + 1]); iki([s * a[0], a[1] + 0.001, Z[i]], [s * b[0], b[1] + 0.001, Z[i + 1]], [s * (b[0] - 0.016), b[1] - 0.035, Z[i + 1]], [s * (a[0] - 0.016), a[1] - 0.035, Z[i]]); }
          const K = kontrolNoktalari(ZKA), P = [0, 1, 2, 3].map((k) => (k === 3 ? K[7] : kesitNokta(ZKA, 6 + k / 3, K)));
          for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1]; iki([s * a[0], a[1] + 0.001, ZKA], [s * b[0], b[1] + 0.001, ZKA], [s * b[0], b[1] - 0.04, ZKA + 0.009], [s * a[0], a[1] - 0.04, ZKA + 0.009]); }
        }
        const n = mobil ? 6 : 16, X = kY(ZKA)[0] - 0.002, z = ZKA + 0.006, yU = (x) => ustY(ZKA, Math.min(Math.abs(x), X)) - 0.006;
        for (let i = 0; i < n; i++) {
          const xa = X - 2 * X * i / n, xb = X - 2 * X * (i + 1) / n;
          ic.ayar('#1f1f1f', M.DERI); ic.dortgen([xa, 0.20, z], [xa, yU(xa), z], [xb, yU(xb), z], [xb, 0.20, z], [0, 0, 1]);
          ic.ayar('#b3121b', M.DERI); if (!mobil) for (let q = 0; q < 4; q++) { const u0 = xa + (xb - xa) * (q + 0.2) / 4, u1 = xa + (xb - xa) * (q + 0.8) / 4; ic.dortgen([u0, yU(u0) - 0.0385, z + 0.0015], [u0, yU(u0) - 0.0365, z + 0.0015], [u1, yU(u1) - 0.0365, z + 0.0015], [u1, yU(u1) - 0.0385, z + 0.0015], [0, 0, 1]); }
        }
      },
    });
    yiginAktar(ek, ayr);
  }
  const icSon = icm ?? aracIciKur(grup, korunan, ayr, lam, detayM, lamba.mat, {
    tur: 'spor',
    goz: [0.36, 1.04, -0.32],
    en: 1.33,
    yTaban: 0.20,
    yCamAlt: 0.885,
    yTavan: 1.14,
    zOnCamAlt: 0.70,
    zOnCamUst: 0.19,
    zArka: ZKA + 0.02,
    arkaKoltukZ: null,
    direksiyonR: 0.172,
    direksiyonIleri: 0.55,
    kadranAsagi: 0.27,
    kolonEgim: 0.42,
    maxKmh: 320,
    maxRpm: 9000,
    ceketRenk: '#2b2f36',
    koltukRenk: '#1c1c1f',
    koltuklarDisarda: true,
    tavansiz: true,
  }, sec);

  // ---- 14) PLAKALAR ----
  const plakaYerleri = [
    { x: 0, y: 0.262, z: 2.262, w: 0.50, h: 0.105, arka: false },
    { x: 0, y: 0.472, z: -2.262, w: 0.50, h: 0.11, arka: true },
  ];
  let plakaMesh = null;
  if (sade || !plakaMalzemesi) {
    ayr.m(M.MAT);
    for (const p of plakaYerleri) {
      const dz = p.arka ? -0.006 : 0.006;
      ayr.kutu(p.x - p.w / 2, p.x + p.w / 2, p.y - p.h / 2, p.y + p.h / 2, Math.min(p.z, p.z - dz), Math.max(p.z, p.z - dz), '#eeece4');
    }
  } else {
    plakaMesh = new THREE.Mesh(plakaGeometrisi(plakaYerleri), plakaMalzemesi(plakaYazi));
    plakaMesh.name = 'plaka';
    grup.add(plakaMesh);
  }

  // ---- 15) MESH'LER ----
  const boyaMesh = new THREE.Mesh(boya.geometri(false, false), boyaM);
  boyaMesh.name = 'govde';
  boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  { const L = lam.P.length / 3; for (let i = 0; i < L; i++) ayr.U.push(lam.U[i * 2], -5); for (const k of ['P', 'N', 'C', 'M']) for (const v of lam[k]) ayr[k].push(v); } // lambalar ayrıntı ağına
  const ayrMesh = new THREE.Mesh(ayr.geometri(true, true), detayM);
  ayrMesh.name = 'ayrinti';
  ayrMesh.castShadow = !sade || !mobil; ayrMesh.receiveShadow = true;
  grup.add(boyaMesh, ayrMesh);
  if (!sade) {
    const camMesh = new THREE.Mesh(cam.geometri(false, false), camM);
    camMesh.name = 'on_cam';
    camMesh.renderOrder = 2;
    grup.add(camMesh);
  }
  icm?.bitir([boya.P, ayr.P]);
  ortamBagla(boyaMesh, [[boyaM, 0.55], [detayM, 0.6], [camM, 1.0], ...(icm?.malzeme ? [[icm.malzeme, 1.0]] : [])]);

  // ---- 16) TEKERLER (ön ikisi direksiyon milinde, arka ikisi tek ağ) ----
  const tekerler = [], onlar = [];
  if (sade) {
    const tAg = new PbrAg();
    for (const [x, z, en, sol] of [[ON_IZ, ON_AKS, ON_EN, true], [-ON_IZ, ON_AKS, ON_EN, false], [ARKA_IZ, ARKA_AKS, ARKA_EN, true], [-ARKA_IZ, ARKA_AKS, ARKA_EN, false]]) {
      const b = tAg.P.length;
      tekerEkle(tAg, { cx: 0, r: YW, en, sol, mobil, sade: true });
      for (let i = b; i < tAg.P.length; i += 3) { tAg.P[i] += x; tAg.P[i + 1] += YW; tAg.P[i + 2] += z; }
    }
    const m = new THREE.Mesh(tAg.geometri(true, true), detayM);
    m.userData.yaricap = YW;
    m.castShadow = !mobil; m.receiveShadow = true;
    grup.add(m); korunan.add(m);
    tekerler.push(m);
  } else {
    for (const sol of [true, false]) {
      const mil = new THREE.Group();
      mil.position.set(sol ? ON_IZ : -ON_IZ, YW, ON_AKS);
      grup.add(mil);
      const tAg = new PbrAg();
      tekerEkle(tAg, { cx: 0, r: YW, en: ON_EN, sol, mobil, sade: false });
      const m = new THREE.Mesh(tAg.geometri(true, true), detayM);
      m.userData.yaricap = YW;
      m.castShadow = true; m.receiveShadow = true;
      m.name = 'teker_on';
      mil.add(m);
      onlar.push(mil);
      tekerler.push(m);
    }
    const tAg = new PbrAg();
    tekerEkle(tAg, { cx: ARKA_IZ, r: YW, en: ARKA_EN, sol: true, mobil, sade: false });
    tekerEkle(tAg, { cx: -ARKA_IZ, r: YW, en: ARKA_EN, sol: false, mobil, sade: false });
    const arka = new THREE.Mesh(tAg.geometri(true, true), detayM);
    arka.position.set(0, YW, ARKA_AKS);
    arka.userData.yaricap = YW;
    arka.castShadow = true; arka.receiveShadow = true;
    arka.name = 'teker_arka';
    grup.add(arka); korunan.add(arka);
    tekerler.push(arka);
  }

  const farNoktalari = [1, -1].map((s) => { const { p } = yuzey(2.02, 4.55); return { x: s * p.x, y: p.y, z: p.z + 0.04 }; });

  return {
    grup,
    tekerler,
    onlar,
    direksiyon: icSon.direksiyon,
    ibreler: icSon.ibreler,
    kabinGoz: icSon.kabinGoz,
    icGorunum: icSon.icGorunum,
    kollariGuncelle: icSon.kollariGuncelle,
    aynalar: icm?.aynalar ?? null,
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? SPOR_SURUS) },
    renkAyarla(css) {
      if (css) boyaM.color.set(css);
    },
    plakaAyarla(yazi) {
      if (!plakaMesh || !plakaMalzemesi) return;
      const temiz = String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi;
      plakaMesh.material = plakaMalzemesi(temiz);
    },
    lambalar(durum) {
      lamba.guncelle(durum);
    },
    farlar(gece) {
      lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece });
    },
  };
}
