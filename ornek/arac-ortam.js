// Araç boyası için açık hava yansıma ortamı (oyun sahnesinde). Sahnenin kendi ortamı yalnız açık göktür ve hava değişse de
// aynı kalır: boyada yansıyacak bir şey (ufuk çizgisi, yer, bulut) olmadığından vernik düz ve soluk görünüyordu.
// Burada havaya göre kodla bir kubbe çizilir → PMREM: gök (açıkta mavi, kapalıda bulutlu gri; ufukta pus), güneş parıltısı,
// ufukta tepeler ve ağaç/yapı çizgisi, yer (kar varken beyaz, yoksa toprak; aracın altı gölgeli). Renkler "ekranda göründüğü
// gibi" tanımlanır ve pozlamaya bölünür: yansıyan kar, yerdeki karla aynı parlaklıkta görünür.
// Durum hava.js'ten gelir (sahne.userData.hava = { kapali, gece, kar, gunes }); o yoksa (stüdyo, garaj) null döner ve
// çağıran sahnenin kendi ortamını kullanır. Yalnız durum belirgin değişince yeniden üretilir (pahalı), çizim dışında.
import * as THREE from './lib/three.module.js';
import { yedekOrtamIste } from './arac-ortak.js';
import { ortamDilimKur } from './ortam-dilim.js';

const DURUM = new WeakMap(); // çizici → { pmrem, sahne, u, hedef, anahtar, bekliyor, son }

function kubbeKur() {
  const u = {
    uTepe: { value: new THREE.Color() }, uUfuk: { value: new THREE.Color() }, uYer: { value: new THREE.Color() },
    uSil: { value: new THREE.Color() }, uGunesRenk: { value: new THREE.Color() }, uGunes: { value: new THREE.Vector3(0, 1, 0) },
    uKapali: { value: 0 }, uKar: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
varying vec3 vP;
uniform vec3 uTepe, uUfuk, uYer, uSil, uGunesRenk, uGunes;
uniform float uKapali, uKar;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float t = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { t += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return t; }
void main() {
  vec3 d = normalize(vP);
  float y = d.y, az = atan(d.z, d.x);
  // gök: ufuktan tepeye; bulut katmanı (kapalıda açıklı koyulu yumuşak örtü, açıkta seyrek beyaz kümeler)
  // kapalı gök: tepe ufuktan ~3 kat parlak (CIE kapalı gök dağılımı), açık gök: ufuk puslu ve parlak, tepe koyu mavi
  float yy = clamp(y, 0.0, 1.0);
  vec3 gok = mix(uUfuk, uTepe, mix(pow(yy, 0.42), yy, uKapali));
  float b = fbm(d.xz / (yy + 0.22) * 2.6 + 3.7);
  gok *= mix(1.0, mix(0.60, 1.30, smoothstep(0.25, 0.75, b)), uKapali);
  { // açık havada beyaz bulut kümeleri: kenarı belirgin (camda, kaputta ve tavanda bulut yansıması seçilsin), altı gölgeli
    float bk = smoothstep(0.50, 0.56, b) * (1.0 - uKapali) * smoothstep(0.03, 0.22, y);
    gok = mix(gok, uUfuk * mix(0.80, 1.55, smoothstep(0.54, 0.74, b)), bk * 0.9);
  }
  // güneş: açıkta keskin teker + hale; kapalıda bulutun arkasında geniş yumuşak parlaklık
  float gs = max(dot(d, normalize(uGunes)), 0.0);
  gok += uGunesRenk * mix(pow(gs, 600.0) * 26.0 + pow(gs, 40.0) * 1.4 + pow(gs, 7.0) * 0.45, pow(gs, 18.0) * 1.3 + pow(gs, 4.0) * 0.22, uKapali);
  // ufuk: uzak tepeler (pusun içinde; karda beyaz sırtlar) ve önünde koyu ağaç/yapı çizgisi
  float tepe = 0.035 + 0.075 * n2(vec2(az * 1.9 + 2.0, 0.3)) + 0.030 * n2(vec2(az * 7.0, 4.1));
  float agac = 0.020 + 0.060 * smoothstep(0.30, 0.75, n2(vec2(az * 4.0, 9.2))) * (0.55 + 0.45 * n2(vec2(az * 40.0, 1.7)));
  vec3 tepeR = mix(mix(uYer * 0.72, uYer * 0.98, uKar * smoothstep(0.3, 1.0, y / max(tepe, 1e-3))), uUfuk, 0.42);
  vec3 c = mix(tepeR, gok, smoothstep(tepe - 0.006, tepe + 0.006, y));
  c = mix(uSil, c, smoothstep(agac - 0.004, agac + 0.004, y));
  // yer: uzakta pusa karışır, aracın altında kendi gölgesi
  vec3 yer = uYer * (0.90 + 0.16 * n2(d.xz / max(-y, 0.05) * 1.6));
  yer = mix(yer, uUfuk, 0.35 * smoothstep(-0.10, 0.0, y));
  yer *= mix(1.0, 0.30, smoothstep(-0.55, -0.95, y));
  c = mix(yer, c, smoothstep(-0.004, 0.004, y));
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  const sahne = new THREE.Scene();
  sahne.add(new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), m));
  return { sahne, u, malzeme: m };
}

const _mavi = new THREE.Color(0.19, 0.37, 0.78), _c = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const _toprak = new THREE.Color(0.27, 0.23, 0.16), _karR = new THREE.Color(0.80, 0.83, 0.87);

function uret(renderer, d, hv, sis) {
  const u = d.u, poz = Math.max(0.2, renderer.toneMappingExposure || 1), k = 1 / poz;
  const gun = 1 - hv.gece, kapali = hv.kapali, kar = hv.kar;
  _c.copy(sis);
  u.uUfuk.value.copy(_c).multiplyScalar((1.25 - 0.55 * kapali) * k);
  u.uTepe.value.copy(_mavi).multiplyScalar(gun * gun).lerp(_c.multiplyScalar(1.55), kapali).addScalar(0.012).multiplyScalar(k);
  // yer biraz kısık (0,62): yan yüzlere yansıyan parlak kar boyayı soldurmasın (yansıma değil "soluk boya" gibi okunuyor)
  u.uYer.value.copy(_toprak).lerp(_karR, kar).multiplyScalar(0.62 * (0.30 + 0.70 * gun * gun) * (1 - 0.22 * kapali) * (0.2 + 0.8 * gun) * k);
  u.uSil.value.setRGB(0.05, 0.055, 0.05).lerp(sis, 0.30).multiplyScalar((0.15 + 0.85 * gun) * k);
  const g = hv.gunes;
  if (g) {
    g.getWorldPosition(_v); g.target.getWorldPosition(_w);
    u.uGunes.value.copy(_v.sub(_w).normalize());
    u.uGunesRenk.value.copy(g.color).multiplyScalar(Math.min(1.2, 0.35 + g.intensity / 4) * (gun > 0.5 ? 1 : 0.25) * k);
  } else u.uGunesRenk.value.setScalar(0);
  u.uKapali.value = kapali; u.uKar.value = kar;
  if (d.hedef && (d.dilim ??= ortamDilimKur(THREE, d.pmrem))) { // aynı dokunun içine, işi karelere bölerek (ortam-dilim.js)
    const ilerle = () => { if (d.dilim.adim()) setTimeout(ilerle, 40); };
    d.dilim.basla(d.sahne, d.hedef, 0.1, 100); setTimeout(ilerle, 40);
    return;
  }
  const eski = d.hedef;
  d.hedef = d.pmrem.fromScene(d.sahne, 0, 0.1, 100);
  if (eski) setTimeout(() => eski.dispose(), 600); // eski doku birkaç kare daha bağlı kalabilir
}

// oyun sahnesinde (hava durumu varken) araca özel ortam dokusu; yoksa null
export function havaOrtamIste(renderer, scene, mobil = false) {
  const hv = scene?.userData?.hava;
  if (!hv || !scene.fog?.color) return null;
  let d = DURUM.get(renderer);
  if (!d) { d = { ...kubbeKur(), pmrem: new THREE.PMREMGenerator(renderer), hedef: null, anahtar: '', bekliyor: false, son: -1e9, sayac: 0 }; DURUM.set(renderer, d); }
  // durum (hava, ışık) 30 karede bir denetlenir: her karede anahtar dizgisi ve vektör hesabı yok (telefonda çöp birikmesin)
  if (d.hedef && (d.sayac = (d.sayac + 1) % 30) !== 0) return d.hedef.texture;
  const g = hv.gunes;
  let yon = '';
  if (g) { g.getWorldPosition(_v); g.target.getWorldPosition(_w); _v.sub(_w).normalize(); yon = `${Math.round(Math.atan2(_v.x, _v.z) * 8 / Math.PI)},${Math.round(_v.y * 12)}`; }
  const q = (x, n) => Math.round(x * n);
  const anahtar = `${q(hv.kapali, 8)}|${q(hv.gece, 10)}|${q(hv.kar, 8)}|${yon}|${q(renderer.toneMappingExposure, 12)}|${q(scene.fog.color.r + scene.fog.color.g + scene.fog.color.b, 12)}`;
  const simdi = performance.now();
  if (anahtar !== d.anahtar && !d.bekliyor && simdi - d.son > (d.hedef ? (mobil ? 6000 : 1500) : 0)) {
    d.bekliyor = true;
    const durum = { kapali: hv.kapali, gece: hv.gece, kar: hv.kar, gunes: g }, sis = scene.fog.color.clone();
    setTimeout(() => { // çizim sırasında başka çizim başlatma
      try { uret(renderer, d, durum, sis); d.anahtar = anahtar; } catch (h) { console.warn('araç ortamı üretilemedi', h); d.anahtar = anahtar; }
      d.bekliyor = false; d.son = performance.now();
    }, 0);
  }
  return d.hedef?.texture ?? null;
}

// Ortamı yalnız bu aracın malzemelerine bağla. liste: [malzeme, güç (sahne ortamı), güç (açık hava ortamı; yoksa 1)].
// uHava: açık hava ortamı bağlıyken 1 olan uniform (boya gölgelendiricisi eski yer/üst yüz kısmasını bununla kapatır)
export function havaOrtamBagla(mesh, liste, { mobil = false, uHava = null } = {}) {
  mesh.onBeforeRender = (renderer, scene) => {
    let env = havaOrtamIste(renderer, scene, mobil), guc = 1;
    const hava = !!env;
    if (!env) {
      env = scene?.environment ?? null;
      if (env) guc = Math.min(1.15, Math.max(0.06, (scene.environmentIntensity ?? 1) * 7));
      else env = yedekOrtamIste(renderer);
    }
    if (uHava) uHava.value = hava ? 1 : 0;
    for (const [m, k, kHava = 1] of liste) {
      if (!m.envMap !== !env) m.needsUpdate = true;
      m.envMap = env;
      m.envMapIntensity = hava ? kHava : guc * k;
    }
  };
}
