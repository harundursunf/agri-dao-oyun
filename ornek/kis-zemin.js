// Kış zemini (Whitepass kalitesi hedefi, özgün): fotoğraf dokulu kar, karda köy toprak yolu ve yol kenarında kar yığınları.
// - karFotoYukle(): CC0 kar_renk / kar_normal dokularını KAR_FOTO'ya yükler; arazinin karı (stiller/ortak.js dokuEkle, karFoto)
//   düz beyaz yerine gerçek kar yüzeyi olur. Doku yoksa eski düz kar kalır.
// - kisYolBagla(m): av-yol.js'teki köy yolu örtüsünün malzemesine kış görünümü: araçların karı erittiği ıslak, çamurlu iki teker
//   izi (yol boyunca hafif kıvrılır), izlerde gökyüzünü yansıtan sulu kar birikintileri, ortada ve kenarda sıkışmış kirli kar
//   lekeleri, yol kenarına doğru kesintisiz kar (düzensiz sınır). Yazda hiçbir şey değişmez (uHavaKar = 0).
//   Gerekli nitelik: aKis = [enine uzaklık (m, eksenden), kaplama yarı genişliği (m), yol boyu (m)].
// - KarSeti: yol örtüsüyle birlikte kurulan kar yığınları (iki yanda, kaplamanın hemen dışında, boyu yol boyunca oynar);
//   başka bir yolun girdiği yerde ve engelde kesilir. Yükseklik karın şiddetiyle büyür (gölgelendiricide; yeniden kurulmaz).
// Hepsi tek malzeme / tek çizim; yük yalnız kar varken (gölgelendiricide uHavaKar dalı).
import * as THREE from './lib/three.module.js';
import { doku, varlikAyarla } from './varlik.js';
import { KAR_FOTO, HAVA_U, PROFIL, KAR_RENK_GLSL } from './stiller/ortak.js';

const CAMUR_U = { value: null };
let yuklendi = null;
export function karFotoYukle() {
  if (!yuklendi && PROFIL.mobil) varlikAyarla({ mobil: true }); // telefonda küçük dokular (doku/512/)
  yuklendi ??= Promise.all([doku('kar_renk'), PROFIL.mobil ? Promise.resolve(null) : doku('kar_normal', { renk: false }), doku('camur_renk')]).then(([r, n, c]) => {
    if (r) { KAR_FOTO.renk.value = r; KAR_FOTO.normal.value = n; KAR_FOTO.var.value = 1; }
    CAMUR_U.value = c;
    return !!r;
  });
  return yuklendi;
}


// m: dokuEkle(…, { havaTur: 'genel', karFoto: true }) ile kurulmuş köy yolu örtüsü malzemesi (map: toprak yol fotoğrafı)
export function kisYolBagla(m) {
  karFotoYukle();
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    s.uniforms.tKisCamur = CAMUR_U;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aKis;\nvarying vec3 vKis;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKis = aKis;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vKis;
uniform sampler2D tKisCamur;
float kisIslak = 0.0, kisBirik = 0.0;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kisTaban = diffuseColor.rgb;') // dokuEkle'nin gürültü/kar adımından önceki toprak rengi
      .replace('#include <roughnessmap_fragment>', `if (uHavaKar > 0.005) {
  float kO = vKis.x, kW = max(vKis.y, 1.0), kS = vKis.z;
  float kn1 = dkF(vDk.xz * 0.8 + 1.7), kn2 = dkN(vDk.xz * 3.3 + 5.2), kn3 = dkF(vDk.xz * 0.23 + 8.4);
  float kar = smoothstep(0.0, 0.3, uHavaKar);
  // iki teker izi (eksenin ±0,82 m'si), yol boyunca hafif kıvrılır, kenarı düzensiz
  float kiv = (dkN(vec2(kS * 0.04, 2.7)) - 0.5) * 0.5;
  float izU = abs(abs(kO - kiv) - 0.82);
  float iz = 1.0 - smoothstep(0.20, 0.50, izU + (kn2 - 0.5) * 0.22 + (kn3 - 0.5) * 0.16); // geniş, kenarı düzensiz çamur şeridi (lastik + savrulan sulu kar)
  // kenara doğru kesintisiz kar (düzensiz sınır); izlerin arasındaki tümsekte ince, delik deşik kar; yer yer kirli kar lekeleri.
  // Teker izleri karı açar (kaplamanın içinde): araçların geçtiği iki şerit hep çamurlu kalır.
  float kenar = smoothstep(kW - 0.45, kW + 0.5, abs(kO) + (kn1 - 0.5) * 0.9);
  float orta = (1.0 - iz) * (1.0 - smoothstep(0.25, 0.75, abs(kO - kiv))) * smoothstep(0.42, 0.74, kn2 * 0.6 + kn1 * 0.6);
  float leke = smoothstep(0.68, 0.86, kn1 * 0.7 + kn3 * 0.5 + (uHavaKar - 0.6) * 0.25) * (1.0 - iz);
  float izAc = iz * (1.0 - smoothstep(kW - 0.1, kW + 0.5, abs(kO)));
  float karKap = clamp(max(max(kenar, leke), orta * 0.85) - izAc * 0.9, 0.0, 1.0) * kar;
  vec3 islak = kisTaban * vec3(0.34, 0.30, 0.26);                          // karı erimiş ıslak toprak
  vec3 camur = texture2D(tKisCamur, vDk.xz / 1.9).rgb * vec3(0.27, 0.235, 0.20); // izde koyu ıslak çamur
  vec3 zem = mix(islak, camur, iz * 0.95);
  float birik = smoothstep(0.55, 0.67, kn3 + (kn2 - 0.5) * 0.1) * smoothstep(0.2, 0.8, iz + 0.25); // izde sulu kar birikintisi
  zem = mix(zem, vec3(0.16, 0.18, 0.21), birik * 0.75);
  vec3 kirli = mix(kisKarRengi(vDk.xz) * vec3(0.90, 0.88, 0.86), islak * 1.3, 0.3 * (1.0 - kenar)); // ortada çiğnenmiş kirli kar
  // Dağ Hattı'ndaki soğuk kar tonu, sıkışan iki şeritte yer yer ortaya çıkan toprak.
  float sikisik = smoothstep(.2,.86,iz + (kn3-.5)*.52);
  vec3 taze = kisKarRengi(vDk.xz) * vec3(.75,.84,.96);
  taze *= mix(vec3(1.),vec3(.55,.64,.73),sikisik);
  float kapali = smoothstep(.26,.72,kn1*.55 + kn3*.45 + .12 - iz*.28);
  karKap = max(karKap,kar*max(kapali,.67*(1.-sikisik)));
  diffuseColor.rgb = mix(zem, mix(kirli,taze,.84), karKap);
  dkKarM = karKap * 0.96;
  // İzden çıkınca temiz yol karı çevredeki karla aynı tona döner.
  diffuseColor.rgb = mix(diffuseColor.rgb, kisKarRengi(vDk.xz), (1.0 - sikisik) * smoothstep(.35, .75, karKap));
  kisIslak = (1.0 - karKap) * kar;
  kisBirik = birik * (1.0 - karKap) * kar;
} else if (uHavaIslak > .015) {
  float iz = exp(-4.0*pow(abs(abs(vKis.x)-.97),2.));
  float nem = smoothstep(.05,.8,uHavaIslak);
  float su = smoothstep(.52,.84,dkF(vDk.xz*.36)+iz*.23);
  vec3 kil = texture2D(tKisCamur,vDk.xz*.26).rgb*vec3(.92,.69,.54);
  diffuseColor.rgb = mix(diffuseColor.rgb,kil*(1.-.32*iz),nem*.9);
  kisIslak=nem;
  kisBirik=su*nem;
}
#include <roughnessmap_fragment>`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
roughnessFactor = mix(roughnessFactor, 0.66, kisIslak); // ıslak toprak yarı mat (parlak kapalı gök yüzeyi soldurmasın)
roughnessFactor = mix(roughnessFactor, 0.04, kisBirik);`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'kisYol6';
  return m;
}

// ---------------------------------------------------------------------------------------------
// Kar yığınları: yol örtüsü kurulurken yolun iki yanına kesitler eklenir (7 sütun; yakında 1 m'de, uzakta 2 m'de bir satır).
// Greyderin/araçların kenara ittiği kar: düzgün bir set değil. Yol boyunca iki ölçekte (6,5 / 2,6 m) oynayan yükseklik
// (topak topak), yer yer birkaç metrelik kesikler, sütun başına ayrı oynama (sırt düz çizgi olmaz), yol tarafı dik (kesilmiş
// yüz) dış tarafı yatık; yol kenarında ince sürülmüş kar şeridi ve dağınık kar topakları. Yol tarafı kirli (aKir).
// ---------------------------------------------------------------------------------------------
const SUTUN = [-0.12, 0.12, 0.42, 0.80, 1.25, 1.85, 2.6];   // kaplama kenarından dışa (m)
const PROFIL_Y = [0.0, 0.0, 0.58, 0.95, 1.0, 0.60, 0.0];     // kesit (en yüksek noktaya göre); 1. sütun: sürülmüş ince şerit
const KIR_S = [0.9, 1.0, 0.95, 0.62, 0.30, 0.08, 0.0];       // yol tarafı kirli
// telefon: 5 sütunlu sade kesit (sürülmüş şerit yok; yeniden kurulum ~%30 hafif). Yuvarlak ve alçak: dik yüzlü, geniş kesit
// 2 m'lik satırlarla düz gri bir levha gibi duruyordu (kullanıcı: "burası neden böyle")
const SUTUN_M = [0.0, 0.5, 1.05, 1.7, 2.35], PROFIL_M = [0.0, 0.6, 1.0, 0.55, 0.0], KIR_M = [0.8, 0.42, 0.1, 0.0, 0.0];
const EZIK_N = 28; // aracın yığını ezdiği son noktalar (halka; yığın oralarda yatık kalır)
const gur = (a) => { const s = Math.sin(a * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const yumNoise = (t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return gur(i) * (1 - u) + gur(i + 1) * u; };
const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function karSetiKur(sahne, { mobil = false } = {}) {
  karFotoYukle();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const uEzik = { value: Array.from({ length: EZIK_N }, () => new THREE.Vector3(0, 1e9, 0.001)) }; // x, z, yarıçap
  let ezikI = 0, ezikX = 1e9, ezikZ = 1e9;
  m.onBeforeCompile = (s) => {
    s.uniforms.uHavaKar = HAVA_U.kar;
    s.uniforms.uEzik = uEzik;
    s.uniforms.tKarFoto = KAR_FOTO.renk; s.uniforms.uKarFotoVar = KAR_FOTO.var;
    if (!mobil) s.uniforms.tKarFotoN = KAR_FOTO.normal;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aYuk;\nattribute float aKir;\nuniform float uHavaKar;\nuniform vec3 uEzik[${EZIK_N}];\nvarying vec3 vKsW;\nvarying float vKir;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKir = aKir;
float ksEz = 0.0; // aracın geçtiği yerde yığın ezilir (yığın yalnız görüntü: araç içine gömülmüş görünmesin)
for (int i = 0; i < ${EZIK_N}; i++) ksEz = max(ksEz, 1.0 - smoothstep(uEzik[i].z * 0.5, uEzik[i].z, distance(position.xz, uEzik[i].xy)));
vKir = max(vKir, ksEz * 0.55);
transformed.y -= aYuk * max(1.0 - smoothstep(0.12, 0.75, uHavaKar), ksEz * 0.94); // kar azken yığın alçak`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvKsW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tKarFoto; uniform float uKarFotoVar; varying vec3 vKsW; varying float vKir;
${mobil ? '' : 'uniform sampler2D tKarFotoN;'}
float ksH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ksN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ksH(i), ksH(i + vec2(1.0, 0.0)), f.x), mix(ksH(i + vec2(0.0, 1.0)), ksH(i + vec2(1.0, 1.0)), f.x), f.y); }
${KAR_RENK_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb = kisKarRengi(vKsW.xz);
{ // yoldan sıçrayan çamurlu su ve sürülmüş kar: yol tarafı gri-kahve lekeli, dışa doğru temiz
  float kn = ksN(vKsW.xz * 2.3) * 0.6 + ksN(vKsW.xz * 7.1 + 3.7) * 0.4;
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.52, 0.48), clamp(vKir * (0.20 + 0.95 * kn), 0.0, 0.8));
}`)
      .replace('#include <normal_fragment_maps>', mobil ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
if (uKarFotoVar > 0.5) {
  vec3 kn = texture2D(tKarFotoN, vKsW.xz / 2.7).xyz * 2.0 - 1.0; kn.xy *= 0.8;
  vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT));
  vec3 kB = -cross(normal, kT);
  normal = normalize(kT * kn.x + kB * kn.y + normal * max(0.25, kn.z));
}`);
  };
  m.customProgramCacheKey = () => 'karSeti5' + (mobil ? 'm' : '');
  const bos = new THREE.BufferGeometry();
  bos.setAttribute('position', new THREE.Float32BufferAttribute([0, -1e4, 0, 1, -1e4, 0, 0, -1e4, 1], 3));
  bos.setAttribute('aYuk', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  bos.setAttribute('aKir', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  const mesh = new THREE.Mesh(bos, m);
  mesh.name = 'kar_seti'; mesh.frustumCulled = false; mesh.castShadow = !mobil; mesh.receiveShadow = true; mesh.visible = false;
  sahne.add(mesh);

  // kurma: bas() → her yol için yol(nk, kapW, yol) → bitir()
  let P = [], Y = [], Kr = [], I = [];
  const SUT = mobil ? SUTUN_M : SUTUN, PRO = mobil ? PROFIL_M : PROFIL_Y, KIR = mobil ? KIR_M : KIR_S, ICS = mobil ? 0 : 1; // ICS: yol tarafındaki sabit sütun sayısı − 1
  return {
    mesh,
    bas() { P = []; Y = []; Kr = []; I = []; },
    // nk: yolun 2 m'de bir örneklenmiş noktaları; kapW: kaplama yarı genişliği; yerY(x, z): yığının oturduğu zemin;
    // kes(x, z): orada yığın olmasın mı (başka yol, engel); ici(i): örnek pencerede mi; yakin(i): ince ayrıntı (1 m satır, topak)
    yol(nk, kapW, yerY, kes, ici, tohum = 0, yakin = null) {
      if (nk.length < 3) return;
      // satırlar: her örnek + yakındaysa bir ara satır
      const S = [];
      let sT = 0;
      for (let i = 0; i < nk.length; i++) {
        const a = nk[Math.max(0, i - 1)], b = nk[Math.min(nk.length - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        if (i) sT += Math.hypot(nk[i][0] - nk[i - 1][0], nk[i][1] - nk[i - 1][1]);
        const ince = !mobil && !!yakin?.(i);
        S.push({ x: nk[i][0], z: nk[i][1], tx, tz, s: sT, i, ince });
        if (ince && i < nk.length - 1) {
          const c = nk[i + 1], dx = c[0] - nk[i][0], dz = c[1] - nk[i][1], d = Math.hypot(dx, dz) || 1;
          S.push({ x: nk[i][0] + dx / 2, z: nk[i][1] + dz / 2, tx: dx / d, tz: dz / d, s: sT + d / 2, i, ince });
        }
      }
      const n = S.length;
      for (const yan of [-1, 1]) {
        const h = new Float32Array(n);
        for (let k = 0; k < n; k++) {
          const q = S[k], o = yan * (kapW + 0.9), px = q.x - q.tz * o, pz = q.z + q.tx * o;
          if (!ici(q.i) || kes(px, pz)) continue;
          const n1 = yumNoise(q.s / 6.5 + tohum + yan * 31), n2 = yumNoise(q.s / 2.6 + tohum * 3 + yan * 7);
          const kesik = yumusak(0.20, 0.33, yumNoise(q.s / 15 + tohum * 5 + yan * 3)); // yer yer birkaç metrelik kesik
          h[k] = (0.16 + 0.46 * n1 + 0.28 * n2) * kesik * (mobil ? 0.8 : 1);
          // yol yamaca oyulmuşsa (dış taraf yükseliyor) kar yamaca yaslanır: ayrı bir set olmaz (yoksa yamaçta geniş, yatık bir
          // levha gibi duruyordu); aşağı inen yanda da alçak
          const dx = yan * (kapW + 2.4), dy = yerY(q.x - q.tz * dx, q.z + q.tx * dx) - yerY(q.x - q.tz * yan * kapW, q.z + q.tx * yan * kapW);
          h[k] *= 1 - 0.75 * yumusak(0.35, 1.1, Math.abs(dy));
        }
        // engelle kesilen yerin iki yanı yumuşakça alçalsın (iki geçiş)
        for (let g = 0; g < 2; g++) for (let k = 1; k < n - 1; k++) if (h[k] > 0) h[k] = Math.min(h[k], (h[k - 1] + h[k + 1]) * 0.5 + 0.06);
        h[0] = h[n - 1] = 0;
        let onceki = -1;
        for (let k = 0; k < n; k++) {
          const q = S[k], satir = P.length / 3, kay = (yumNoise(q.s / 3.1 + tohum + yan * 13) - 0.5) * 0.36; // sütunlar düz çizgi olmasın
          const genis = 0.45 + 0.83 * Math.min(1, h[k] / 0.6); // büyük yığın daha geniş (alçak yığın dar: yerde geniş gri bir örtü gibi durmasın)
          for (let c = 0; c < SUT.length; c++) {
            const o = yan * (kapW + SUT[c] * (c > ICS ? genis : 1) + kay * (c > ICS ? 1 : 0.25)), px = q.x - q.tz * o, pz = q.z + q.tx * o;
            const oyna = 0.78 + 0.44 * yumNoise(q.s / 2.7 + c * 13.7 + tohum + yan * 5); // sütun başına oynama (yuvarlak tümsekler)
            const y = !mobil && c === 1 ? Math.min(0.065, h[k] * 0.4) : PRO[c] * h[k] * oyna;
            P.push(px, yerY(px, pz) - 0.03 + y, pz); Y.push(y); Kr.push(KIR[c]);
          }
          if (onceki >= 0 && (h[k] > 0 || h[k - 1] > 0)) for (let c = 0; c < SUT.length - 1; c++) {
            const a0 = onceki + c, b0 = satir + c;
            if (yan > 0) I.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); else I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); // yüzler yukarı
          }
          onceki = satir;
        }
        // dağınık kar topakları: yığının yol tarafındaki eteğinde, kaplamanın kenarında (yakında)
        for (let k = 1; k < n - 1; k++) {
          const q = S[k]; if (!q.ince || h[k] < 0.14 || gur(q.s * 3.7 + tohum + yan * 2.3) > 0.42) continue;
          const r1 = gur(q.s * 1.3 + yan), r2 = gur(q.s * 2.9 + tohum), b = 0.09 + r1 * 0.2, o = yan * (kapW - 0.3 + r2 * 0.75);
          const cx = q.x - q.tz * o + q.tx * (r1 - 0.5), cz = q.z + q.tx * o + q.tz * (r1 - 0.5), y0 = yerY(cx, cz) - 0.02, t0 = P.length / 3, aci = r2 * 6.28;
          for (let v = 0; v < 6; v++) { const a = aci + (v / 6) * Math.PI * 2, rr = b * (0.8 + 0.4 * gur(q.s + v * 1.7)); P.push(cx + Math.cos(a) * rr, y0, cz + Math.sin(a) * rr); Y.push(0); Kr.push(0.75); }
          P.push(cx + (r2 - 0.5) * b * 0.3, y0 + b * (0.45 + r1 * 0.35), cz + (r1 - 0.5) * b * 0.3); Y.push(b * 0.6); Kr.push(0.5);
          for (let v = 0; v < 6; v++) I.push(t0 + v, t0 + 6, t0 + ((v + 1) % 6));
        }
      }
    },
    bitir() {
      if (!I.length) { if (mesh.geometry !== bos) { mesh.geometry.dispose(); mesh.geometry = bos; } return; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('aYuk', new THREE.Float32BufferAttribute(Y, 1));
      g.setAttribute('aKir', new THREE.Float32BufferAttribute(Kr, 1));
      g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
      if (mesh.geometry !== bos) mesh.geometry.dispose();
      mesh.geometry = g;
    },
    guncelle() { mesh.visible = HAVA_U.kar.value > 0.05; },
    // araç (x, z)'den geçti: yığın orada ezilir (r m yarıçap); son EZIK_N nokta tutulur (≈ 36 m'lik iz), eskisi geri kabarır
    ezik(x, z, r = 1.7) { // yarıçap araç genişliği kadar: yolun ortasından giden araç kenardaki yığına dokunmaz
      if (Math.hypot(x - ezikX, z - ezikZ) < 1.2) return;
      ezikX = x; ezikZ = z; uEzik.value[ezikI].set(x, z, r); ezikI = (ezikI + 1) % EZIK_N;
    },
  };
}
