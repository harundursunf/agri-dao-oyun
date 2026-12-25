// Çamur örtüsü: köyün çamur lekelerinde (zemin.camurLeke 0..1; dere kıyısında değil: orada suyu ve yolu örtüyordu) fotoğraf dokulu
// ıslak çamur (CC0 camur_renk/normal, Gemini). Kameranın çevresinde 2 m ızgaralı, 160 m'lik bir pencere; kamera 25 m kayınca
// yeniden kurulur (ağın kendi onBeforeRender'ı: kipten bağımsız, her araçta görünür). Kenar saydam; çok çamurda koyu, parlak,
// su birikintili. Teker izleri (renderOrder 1) üstüne çizilir. Dokular yoksa ya da zemin.camurLeke tanımsızsa hiçbir şey yapmaz.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { GERCEK_YOL_GLSL } from './koy-gercek.js';
import { HAVA_U } from './stiller/ortak.js'; // kışın: çamur karın altında, yalnız en ıslak orta kısım sulu kar

export async function camurOrtuKur(sahne, zemin, { mobil = false } = {}) {
  const [renk, normal] = await Promise.all([doku('camur_renk'), mobil ? Promise.resolve(null) : doku('camur_normal', { renk: false })]);
  if (!renk) return null;
  const A = 2, N = mobil ? 61 : 81, P = new Float32Array(N * N * 3), C = new Float32Array(N * N * 4), Cc = new Float32Array(N * N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4));
  const I = []; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; I.push(a, c, b, b, c, d); }
  // normal baştan bulunsun: ilk kez çizim sırasında (kur) eklenince ilk derlenen program onu bağlamıyordu, telefonda çamur simsiyah kalıyordu
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * N * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ map: renk, normalMap: normal, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uHavaKar = HAVA_U.kar;
    const gurultu = `float cmH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float cmN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(cmH(i), cmH(i + vec2(1.0, 0.0)), f.x), mix(cmH(i + vec2(0.0, 1.0)), cmH(i + vec2(1.0, 1.0)), f.x), f.y); }`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCmW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCmW = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCmW;\nuniform float uHavaKar;\nfloat cmKar = 0.0;\n' + GERCEK_YOL_GLSL + gurultu)
      .replace('#include <map_fragment>', `vec4 cmT = texture2D(map, vCmW / 3.2) * 0.65 + texture2D(map, vCmW / 11.0 + 0.4) * 0.35;
      cmT.rgb = mix(vec3(dot(cmT.rgb, vec3(0.3, 0.59, 0.11))), cmT.rgb, 0.5) * vec3(0.98, 0.88, 0.74); // fotoğraf fazla kırmızı: toprak kahvesine
      float cmG = cmN(vCmW * 0.55) * 0.65 + cmN(vCmW * 1.7 + 3.1) * 0.35; // kenar düzensizliği
      float cmYog = vColor.a; // çamur yoğunluğu (kenar saydam)
      diffuseColor.rgb = cmT.rgb * mix(vec3(0.85), vec3(0.55, 0.5, 0.46), smoothstep(0.6, 1.0, cmYog)); // çok çamurda koyu, ıslak
      float cmGm = gercekM(vCmW); // gerçekçi köy: mor-kırmızı değil, koyu toprak rengi, yarı kurumuş
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.47, 0.335) * (0.25 + dot(cmT.rgb, vec3(0.9, 1.77, 0.33))) * mix(0.62, 0.36, smoothstep(0.55, 1.0, cmYog + (cmG - 0.5) * 0.4)), cmGm);
      if (uHavaKar > 0.005) { // kış: çamur karın altında (örtü saydamlaşır: alttaki karlı zemin ya da kış yolu görünür); yalnız en ıslak orta koyu sulu kar
        cmKar = smoothstep(0.0, 0.4, uHavaKar) * (1.0 - smoothstep(0.78, 0.96, cmYog + (cmG - 0.5) * 0.25));
        diffuseColor.rgb *= mix(1.0, 0.7, uHavaKar);
      }`)
      .replace('#include <color_fragment>', 'diffuseColor.a = smoothstep(0.04, 0.3, cmYog + (cmG - 0.5) * 0.24) * smoothstep(0.0, 0.05, cmYog) * (1.0 - cmKar); // köyün düz çamur lekesini kenarına dek örter')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.6, 0.16, smoothstep(0.75, 1.0, cmYog)); // su birikintisi parlar\nroughnessFactor = mix(roughnessFactor, mix(0.92, 0.42, smoothstep(0.9, 1.05, cmYog + (cmG - 0.5) * 0.5)), cmGm);')
      .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP
      { vec3 cn = texture2D(normalMap, vCmW / 3.2).xyz * 2.0 - 1.0; cn.xy *= 0.9 * (1.0 - smoothstep(0.85, 1.0, cmYog));
        vec3 cT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); cT = normalize(cT - normal * dot(normal, cT)); vec3 cB = -cross(normal, cT);
        normal = normalize(cT * cn.x + cB * cn.y + normal * max(0.25, cn.z)); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'camurOrtu5';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'camur_ortusu'; mesh.frustumCulled = false; mesh.renderOrder = 0.5; mesh.receiveShadow = true;
  sahne.add(mesh);
  const yuzey = (x, z) => Math.max(zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z), zemin.gorunurY?.(x, z) ?? -1e9); // görünen arazi (köy karosunun ağı)
  let mx = 1e9, mz = 1e9, bos = true, sonDeneme = 0;
  // normal yalnız görünen komşuların yüksekliğinden: -1e4'e inen gizli üçgenler hesaba girince örtünün kenarı simsiyah çıkıyordu
  function normaller() {
    const n = g.attributes.normal, h = (i, j, y) => { if (i < 0 || j < 0 || i >= N || j >= N) return y; const v = P[(j * N + i) * 3 + 1]; return v > -1e3 ? v : y; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, y = P[k * 3 + 1]; if (y < -1e3) { n.setXYZ(k, 0, 1, 0); continue; }
      const a = (h(i - 1, j, y) - h(i + 1, j, y)) / (2 * A), b = (h(i, j - 1, y) - h(i, j + 1, y)) / (2 * A), u = Math.hypot(a, 1, b); n.setXYZ(k, a / u, 1 / u, b / u);
    }
    n.needsUpdate = true;
  }
  function kur(cx, cz) {
    mx = Math.round(cx / A) * A; mz = Math.round(cz / A) * A;
    const x0 = mx - ((N - 1) / 2) * A, z0 = mz - ((N - 1) / 2) * A; let var_ = false;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; Cc[k] = zemin.camurLeke?.(x0 + i * A, z0 + j * A) ?? 0; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      // yoğunluk bir göz (2 m) genişletilir: köyün çamur lekesi (koyler.js) camur=0 olan kenarına dek çizilir; örtü onu tümüyle kapatsın
      const x = x0 + i * A, z = z0 + j * A, k = j * N + i, c = Cc[k]; let a = c;
      for (let b = Math.max(0, j - 1); b <= Math.min(N - 1, j + 1); b++) for (let q = Math.max(0, i - 1); q <= Math.min(N - 1, i + 1); q++) a = Math.max(a, Cc[b * N + q] * 0.8);
      P[k * 3] = x; P[k * 3 + 2] = z; P[k * 3 + 1] = a > 0.03 ? yuzey(x, z) + 0.11 + 0.09 * c : -1e4; // köy çamur ağının (+4,5 cm, ortası +13,5 cm) ve yol dokusunun (+8 cm) üstü; çamursuz köşe görünmez (aşağı)
      C[k * 4] = C[k * 4 + 1] = C[k * 4 + 2] = 1; C[k * 4 + 3] = a; if (c > 0.05) var_ = true;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // komşusu çamurlu köşe: yüzeye otur, saydam (kenar yumuşak)
      const k = j * N + i; if (P[k * 3 + 1] > -1e3) continue;
      const kom = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1], [i - 1, j - 1], [i + 1, j + 1], [i - 1, j + 1], [i + 1, j - 1]].some(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && P[(b * N + a) * 3 + 1] > -1e3 && C[(b * N + a) * 4 + 3] > 0.03);
      if (kom) { P[k * 3 + 1] = yuzey(P[k * 3], P[k * 3 + 2]) + 0.11; C[k * 4 + 3] = 0; }
    }
    bos = !var_; void var_; // ağ hep görünür kalır (onBeforeRender çağrılsın); çamursuz üçgenler tam saydam ya da yerin altında
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; normaller(); g.computeBoundingSphere();
  }
  // çamursuz üçgenler -1e4'e iner: kırpılır (görünmez); her karede kamera yeterince kaydıysa yeniden kur
  mesh.onBeforeRender = (r, s, kamera) => { // kamera 25 m kayınca; çamur bulunamadıysa (köy verisi yükleniyor olabilir) 3 sn'de bir yeniden
    if (!zemin.camurLeke) return;
    const simdi = performance.now();
    if (Math.hypot(kamera.position.x - mx, kamera.position.z - mz) > 25 || (bos && simdi - sonDeneme > 3000)) { sonDeneme = simdi; kur(kamera.position.x, kamera.position.z); }
  };
  mesh.visible = true;
  return { mesh, kur };
}
