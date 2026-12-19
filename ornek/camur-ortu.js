// Çamur örtüsü: fiziğin çamur dediği her yerde (zemin.camur 0..1; köy karolarındaki çamur ve ıslak yerler) fotoğraf dokulu
// ıslak çamur (CC0 camur_renk/normal, Gemini). Kameranın çevresinde 2 m ızgaralı, 160 m'lik bir pencere; kamera 25 m kayınca
// yeniden kurulur (ağın kendi onBeforeRender'ı: kipten bağımsız, her araçta görünür). Kenar saydam; çok çamurda koyu, parlak,
// su birikintili. Teker izleri (renderOrder 1) üstüne çizilir. Dokular yoksa ya da zemin.camur tanımsızsa hiçbir şey yapmaz.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';

export async function camurOrtuKur(sahne, zemin, { mobil = false } = {}) {
  const [renk, normal] = await Promise.all([doku('camur_renk'), mobil ? Promise.resolve(null) : doku('camur_normal', { renk: false })]);
  if (!renk) return null;
  const A = 2, N = mobil ? 61 : 81, P = new Float32Array(N * N * 3), C = new Float32Array(N * N * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4));
  const I = []; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; I.push(a, c, b, b, c, d); }
  g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ map: renk, normalMap: normal, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCmW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCmW = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCmW;')
      .replace('#include <map_fragment>', `vec4 cmT = texture2D(map, vCmW / 3.2) * 0.65 + texture2D(map, vCmW / 11.0 + 0.4) * 0.35;
      cmT.rgb = mix(vec3(dot(cmT.rgb, vec3(0.3, 0.59, 0.11))), cmT.rgb, 0.6) * vec3(0.92, 0.86, 0.8); // fotoğraf fazla kırmızı
      float cmYog = vColor.a; // çamur yoğunluğu (kenar saydam)
      diffuseColor.rgb = cmT.rgb * mix(vec3(0.85), vec3(0.55, 0.5, 0.46), smoothstep(0.6, 1.0, cmYog)); // çok çamurda koyu, ıslak`)
      .replace('#include <color_fragment>', 'diffuseColor.a = smoothstep(0.12, 0.55, cmYog);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.6, 0.16, smoothstep(0.75, 1.0, cmYog)); // su birikintisi parlar')
      .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP
      { vec3 cn = texture2D(normalMap, vCmW / 3.2).xyz * 2.0 - 1.0; cn.xy *= 0.9 * (1.0 - smoothstep(0.85, 1.0, cmYog));
        vec3 cT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); cT = normalize(cT - normal * dot(normal, cT)); vec3 cB = -cross(normal, cT);
        normal = normalize(cT * cn.x + cB * cn.y + normal * max(0.25, cn.z)); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'camurOrtu';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'camur_ortusu'; mesh.frustumCulled = false; mesh.renderOrder = 0.5; mesh.receiveShadow = true;
  sahne.add(mesh);
  const yuzey = (x, z) => Math.max(zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z), zemin.gorunurY?.(x, z) ?? -1e9); // görünen arazi (köy karosunun ağı)
  let mx = 1e9, mz = 1e9;
  function kur(cx, cz) {
    mx = Math.round(cx / A) * A; mz = Math.round(cz / A) * A;
    const x0 = mx - ((N - 1) / 2) * A, z0 = mz - ((N - 1) / 2) * A; let var_ = false;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = x0 + i * A, z = z0 + j * A, k = j * N + i, c = zemin.camur?.(x, z) ?? 0;
      P[k * 3] = x; P[k * 3 + 2] = z; P[k * 3 + 1] = c > 0.05 ? yuzey(x, z) + 0.08 + 0.09 * c : -1e4; // köy çamur ağının (koyler.js: +4,5 cm, ortası +13,5 cm) üstü // çamursuz köşe görünmez (aşağı)
      C[k * 4] = C[k * 4 + 1] = C[k * 4 + 2] = 1; C[k * 4 + 3] = c; if (c > 0.05) var_ = true;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // komşusu çamurlu köşe: yüzeye otur, saydam (kenar yumuşak)
      const k = j * N + i; if (P[k * 3 + 1] > -1e3) continue;
      const kom = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1], [i - 1, j - 1], [i + 1, j + 1], [i - 1, j + 1], [i + 1, j - 1]].some(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && C[(b * N + a) * 4 + 3] > 0.05);
      if (kom) P[k * 3 + 1] = yuzey(P[k * 3], P[k * 3 + 2]) + 0.08;
    }
    void var_; // ağ hep görünür kalır (onBeforeRender çağrılsın); çamursuz üçgenler tam saydam ya da yerin altında
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  }
  // çamursuz üçgenler -1e4'e iner: kırpılır (görünmez); her karede kamera yeterince kaydıysa yeniden kur
  mesh.onBeforeRender = (r, s, kamera) => { if (!zemin.camur) return; if (Math.hypot(kamera.position.x - mx, kamera.position.z - mz) > 25) kur(kamera.position.x, kamera.position.z); };
  mesh.visible = true;
  return { mesh, kur };
}
