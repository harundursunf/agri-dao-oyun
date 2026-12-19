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
import { KAR_FOTO, HAVA_U, PROFIL } from './stiller/ortak.js';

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

// fotoğraf kar rengi (ortak.js ile aynı ölçek ve ton: yol kenarı araziyle dikişsiz birleşsin)
const KAR_GLSL = `vec3 kisKarRengi(vec2 p) {
  if (uKarFotoVar < 0.5) return vec3(0.93, 0.95, 0.98);
  vec3 kf = texture2D(tKarFoto, p / 2.7).rgb * 0.6 + texture2D(tKarFoto, p / 9.3 + vec2(0.37, 0.71)).rgb * 0.4;
  return clamp(kf * 1.42, 0.0, 1.0) * vec3(1.0, 0.995, 0.985);
}`;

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
      .replace('float dkH(vec2 p)', `${KAR_GLSL}\nfloat dkH(vec2 p)`) // kar rengi işlevi: dokuEkle'nin kar dokusu bildirimlerinden hemen sonra
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kisTaban = diffuseColor.rgb;') // dokuEkle'nin gürültü/kar adımından önceki toprak rengi
      .replace('#include <roughnessmap_fragment>', `if (uHavaKar > 0.005) {
  float kO = vKis.x, kW = max(vKis.y, 1.0), kS = vKis.z;
  float kn1 = dkF(vDk.xz * 0.8 + 1.7), kn2 = dkN(vDk.xz * 3.3 + 5.2), kn3 = dkF(vDk.xz * 0.23 + 8.4);
  float kar = smoothstep(0.0, 0.3, uHavaKar);
  // iki teker izi (eksenin ±0,82 m'si), yol boyunca hafif kıvrılır, kenarı düzensiz
  float kiv = (dkN(vec2(kS * 0.04, 2.7)) - 0.5) * 0.5;
  float izU = abs(abs(kO - kiv) - 0.82);
  float iz = 1.0 - smoothstep(0.10, 0.30, izU + (kn2 - 0.5) * 0.14);
  // kenara doğru kesintisiz kar (düzensiz sınır); izlerin arasındaki tümsekte ince, delik deşik kar; yer yer kirli kar lekeleri.
  // Teker izleri karı açar (kaplamanın içinde): araçların geçtiği iki şerit hep çamurlu kalır.
  float kenar = smoothstep(kW - 0.45, kW + 0.5, abs(kO) + (kn1 - 0.5) * 0.9);
  float orta = (1.0 - iz) * (1.0 - smoothstep(0.25, 0.75, abs(kO - kiv))) * smoothstep(0.35, 0.7, kn2 * 0.6 + kn1 * 0.6);
  float leke = smoothstep(0.68, 0.86, kn1 * 0.7 + kn3 * 0.5 + (uHavaKar - 0.6) * 0.25) * (1.0 - iz);
  float izAc = iz * (1.0 - smoothstep(kW - 0.1, kW + 0.5, abs(kO)));
  float karKap = clamp(max(max(kenar, leke), orta * 0.85) - izAc * 0.9, 0.0, 1.0) * kar;
  vec3 islak = kisTaban * vec3(0.36, 0.32, 0.28);                          // karı erimiş ıslak toprak
  vec3 camur = texture2D(tKisCamur, vDk.xz / 1.9).rgb * vec3(0.30, 0.27, 0.24); // izde koyu ıslak çamur
  vec3 zem = mix(islak, camur, iz * 0.95);
  float birik = smoothstep(0.55, 0.67, kn3 + (kn2 - 0.5) * 0.1) * smoothstep(0.2, 0.8, iz + 0.25); // izde sulu kar birikintisi
  zem = mix(zem, vec3(0.16, 0.18, 0.21), birik * 0.75);
  vec3 kirli = mix(kisKarRengi(vDk.xz) * vec3(0.90, 0.88, 0.86), islak * 1.3, 0.3 * (1.0 - kenar)); // ortada çiğnenmiş kirli kar
  diffuseColor.rgb = mix(zem, kirli, karKap);
  dkKarM = karKap * 0.96;
  kisIslak = (1.0 - karKap) * kar;
  kisBirik = birik * (1.0 - karKap) * kar;
}
#include <roughnessmap_fragment>`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
roughnessFactor = mix(roughnessFactor, 0.66, kisIslak); // ıslak toprak yarı mat (parlak kapalı gök yüzeyi soldurmasın)
roughnessFactor = mix(roughnessFactor, 0.04, kisBirik);`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'kisYol1';
  return m;
}

// ---------------------------------------------------------------------------------------------
// Kar yığınları: yol örtüsü kurulurken her 2 m'lik örnekte iki yana birer kesit (5 sütun) eklenir.
// ---------------------------------------------------------------------------------------------
const SUTUN = [0.05, 0.42, 0.98, 1.62, 2.35]; // kaplama kenarından dışa (m)
const PROFIL_Y = [0.0, 0.78, 1.0, 0.42, 0.0];   // kesit (en yüksek noktaya göre)
const gur = (a) => { const s = Math.sin(a * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const yumNoise = (t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return gur(i) * (1 - u) + gur(i + 1) * u; };

export function karSetiKur(sahne, { mobil = false } = {}) {
  karFotoYukle();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uHavaKar = HAVA_U.kar;
    s.uniforms.tKarFoto = KAR_FOTO.renk; s.uniforms.uKarFotoVar = KAR_FOTO.var;
    if (!mobil) s.uniforms.tKarFotoN = KAR_FOTO.normal;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aYuk;\nuniform float uHavaKar;\nvarying vec3 vKsW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= aYuk * (1.0 - smoothstep(0.12, 0.75, uHavaKar)); // kar azken yığın alçak')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvKsW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tKarFoto; uniform float uKarFotoVar; varying vec3 vKsW;
${mobil ? '' : 'uniform sampler2D tKarFotoN;'}
${KAR_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = kisKarRengi(vKsW.xz);')
      .replace('#include <normal_fragment_maps>', mobil ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
if (uKarFotoVar > 0.5) {
  vec3 kn = texture2D(tKarFotoN, vKsW.xz / 2.7).xyz * 2.0 - 1.0; kn.xy *= 0.8;
  vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT));
  vec3 kB = -cross(normal, kT);
  normal = normalize(kT * kn.x + kB * kn.y + normal * max(0.25, kn.z));
}`);
  };
  m.customProgramCacheKey = () => 'karSeti1' + (mobil ? 'm' : '');
  const bos = new THREE.BufferGeometry();
  bos.setAttribute('position', new THREE.Float32BufferAttribute([0, -1e4, 0, 1, -1e4, 0, 0, -1e4, 1], 3));
  bos.setAttribute('aYuk', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  const mesh = new THREE.Mesh(bos, m);
  mesh.name = 'kar_seti'; mesh.frustumCulled = false; mesh.castShadow = !mobil; mesh.receiveShadow = true; mesh.visible = false;
  sahne.add(mesh);

  // kurma: bas() → her yol için yol(nk, kapW, yol) → bitir()
  let P = [], Y = [], I = [];
  return {
    mesh,
    bas() { P = []; Y = []; I = []; },
    // nk: yolun 2 m'de bir örneklenmiş noktaları; kapW: kaplama yarı genişliği; yerY(x, z): yığının oturduğu zemin;
    // kes(x, z): orada yığın olmasın mı (başka yol, engel); ici(i): örnek pencerede mi
    yol(nk, kapW, yerY, kes, ici, tohum = 0) {
      if (nk.length < 3) return;
      for (const yan of [-1, 1]) {
        const n = nk.length, h = new Float32Array(n), tx = new Float32Array(n), tz = new Float32Array(n);
        let s = 0;
        for (let i = 0; i < n; i++) {
          const a = nk[Math.max(0, i - 1)], b = nk[Math.min(n - 1, i + 1)];
          let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; tx[i] = dx / L; tz[i] = dz / L;
          if (i) s += Math.hypot(nk[i][0] - nk[i - 1][0], nk[i][1] - nk[i - 1][1]);
          const o = yan * (kapW + 0.98), px = nk[i][0] - tz[i] * o, pz = nk[i][1] + tx[i] * o;
          const n1 = yumNoise(s / 7 + tohum + yan * 31), n2 = yumNoise(s / 2.2 + tohum * 3 + yan * 7), bosluk = yumNoise(s / 13 + tohum * 5 + yan * 3);
          h[i] = !ici(i) || kes(px, pz) ? 0 : (0.16 + 0.42 * n1 + 0.22 * n2) * (bosluk < 0.22 ? 0.25 : 1); // topak topak, arada alçak boşluklar
        }
        // kesilen yerin iki yanı yumuşakça alçalsın (iki geçiş)
        for (let g = 0; g < 2; g++) for (let i = 1; i < n - 1; i++) if (h[i] > 0) h[i] = Math.min(h[i], (h[i - 1] + h[i + 1]) * 0.5 + 0.08);
        h[0] = h[n - 1] = 0;
        let onceki = -1;
        s = 0;
        for (let i = 0; i < n; i++) {
          if (i) s += Math.hypot(nk[i][0] - nk[i - 1][0], nk[i][1] - nk[i - 1][1]);
          const satir = P.length / 3, kay = (yumNoise(s / 3.1 + tohum + yan * 13) - 0.5) * 0.35; // sütunlar düz çizgi olmasın
          for (let c = 0; c < SUTUN.length; c++) {
            const o = yan * (kapW + SUTUN[c] + kay * (c ? 1 : 0.3)), px = nk[i][0] - tz[i] * o, pz = nk[i][1] + tx[i] * o;
            const y = PROFIL_Y[c] * h[i] * (0.72 + 0.56 * gur(i * 7.31 + c * 3.17 + tohum + yan)); // sırt düz çizgi olmasın
            P.push(px, yerY(px, pz) - 0.03 + y, pz); Y.push(y);
          }
          if (onceki >= 0 && (h[i] > 0 || h[i - 1] > 0)) for (let c = 0; c < SUTUN.length - 1; c++) {
            const a0 = onceki + c, b0 = satir + c;
            if (yan > 0) I.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); else I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); // yüzler yukarı
          }
          onceki = satir;
        }
      }
    },
    bitir() {
      if (!I.length) { if (mesh.geometry !== bos) { mesh.geometry.dispose(); mesh.geometry = bos; } return; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('aYuk', new THREE.Float32BufferAttribute(Y, 1));
      g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
      if (mesh.geometry !== bos) mesh.geometry.dispose();
      mesh.geometry = g;
    },
    guncelle() { mesh.visible = HAVA_U.kar.value > 0.05; },
  };
}
