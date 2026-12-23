// Fotoğraf dokulu yol ve kaldırım (ornek.js açılışta bağlar; CC0 ambientCG: Asphalt031, PavingStones071, Concrete034 — KAYNAKLAR.md):
//  - Asfalt: yol gölgelendiricisinin (yol-malzeme.js) kodla üretilen asfalt dokuları (d1: tane rengi + pürüz, d2.rg: normal)
//    yerine aynı biçimde fotoğraftan doldurulur. Çizgiler, yamalar, katranlı derz, teker izi, ıslaklık olduğu gibi kalır.
//  - Kaldırım (sokak.js 'kaldirim_yaya', düz köşe rengi): üstü kilit taşı fotoğrafı, bordür yanları beton, 1 m'de bir derz (dünya koordinatında
//    üç yönlü izdüşüm; uv gerekmez). Malzeme kopyalanır, asıl zincir (stil, hava) korunur.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { yolDokulari } from './yol-malzeme.js';

const tuvaleCiz = (t, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(t.image, 0, 0, n, n); return g.getImageData(0, 0, n, n).data; };

export async function yolAsfaltFoto({ mobil = false } = {}) {
  const D = yolDokulari(mobil);
  for (let i = 0; i < 200 && !D.hazir; i++) await new Promise((ok) => setTimeout(ok, 100)); // kodla üretim bitsin (üstüne yazmasın)
  const [r, n] = await Promise.all([doku('asfalt_renk'), doku('asfalt_normal', { renk: false })]);
  if (!r || !n) return false;
  const N = D.d1.image.width, pr = tuvaleCiz(r, N), pn = tuvaleCiz(n, N), v1 = D.d1.image.data, v2 = D.d2.image.data;
  let ort = 0; for (let i = 0; i < pr.length; i += 4) ort += pr[i] * 0.3 + pr[i + 1] * 0.59 + pr[i + 2] * 0.11; ort /= pr.length / 4;
  for (let i = 0; i < v1.length; i += 4) {
    for (let k = 0; k < 3; k++) v1[i + k] = Math.min(255, Math.round((pr[i + k] / ort) * 128)); // gölgelendirici ×2: ortalama 1
    const l = (pr[i] * 0.3 + pr[i + 1] * 0.59 + pr[i + 2] * 0.11) / 255;
    v1[i + 3] = Math.round((0.93 - 0.25 * l) * 255); // açık agrega taneleri biraz daha düz
    v2[i] = pn[i]; v2[i + 1] = pn[i + 1]; // asfalt normali (ba: çakıl normali kalır)
  }
  D.d1.needsUpdate = true; D.d2.needsUpdate = true;
  return true;
}

export async function kaldirimFoto(sahne) {
  const mesh = sahne.getObjectByName('kaldirim_yaya'); if (!mesh) return false;
  if (mesh.userData.kaldirimFoto) return true; // bir kez
  const [kr, kn, br, bn] = await Promise.all([doku('kilit_tasi_renk'), doku('kilit_tasi_normal', { renk: false }), doku('bina_beton_renk'), doku('bina_beton_normal', { renk: false })]);
  if (!kr || !br) return false;
  const aglar = mesh.isMesh ? [mesh] : mesh.children, asil = aglar[0].material, m = asil.clone(), eski = asil.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    eski?.call(asil, s, r);
    Object.assign(s.uniforms, { kfR: { value: kr }, kfN: { value: kn }, kfBR: { value: br }, kfBN: { value: bn } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKfW; varying vec3 vKfN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKfW = (modelMatrix * vec4(transformed, 1.0)).xyz; vKfN = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vKfW; varying vec3 vKfN; uniform sampler2D kfR, kfN, kfBR, kfBN;`)
      .replace('#include <alphamap_fragment>', `// asıl zincirin desen/renk eklerinden sonra (onların üstüne)
      float kfUst = smoothstep(0.6, 0.85, abs(normalize(vKfN).y)); // üst yüz: kilit taşı; yan (bordür): beton
      vec3 kfW = pow(abs(normalize(vKfN)), vec3(4.0)); kfW /= kfW.x + kfW.y + kfW.z;
      vec3 kfK = texture2D(kfR, vKfW.xz / 1.25).rgb * vec3(1.06, 1.03, 0.97);
      vec3 kfB = texture2D(kfBR, vKfW.zy / 1.6).rgb * kfW.x + texture2D(kfBR, vKfW.xz / 1.6).rgb * kfW.y + texture2D(kfBR, vKfW.xy / 1.6).rgb * kfW.z;
      vec2 kfT = normalize(vec2(-vKfN.z, vKfN.x) + 1e-5); float kfS = dot(vKfW.xz, kfT); // bordür boyunca (m)
      float kfDerz = (1.0 - smoothstep(0.004, 0.012, abs(fract(kfS + 0.5) - 0.5))) * (1.0 - kfUst); // 1 m'de bir bordür derzi
      diffuseColor.rgb = mix(kfB * vec3(0.86, 0.84, 0.8) * (1.0 - 0.5 * kfDerz), kfK, kfUst);
      #include <alphamap_fragment>`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 nW = normalize(vKfN), w = pow(abs(nW), vec3(4.0)); w /= w.x + w.y + w.z;
        vec3 tY = texture2D(kfN, vKfW.xz / 1.25).xyz * 2.0 - 1.0, tX = texture2D(kfBN, vKfW.zy / 1.6).xyz * 2.0 - 1.0, tZ = texture2D(kfBN, vKfW.xy / 1.6).xyz * 2.0 - 1.0;
        tY.xy *= 1.3;
        tX = vec3(tX.xy + nW.zy, abs(tX.z) * nW.x); tY = vec3(tY.xy + nW.xz, abs(tY.z) * nW.y); tZ = vec3(tZ.xy + nW.xy, abs(tZ.z) * nW.z);
        normal = normalize((viewMatrix * vec4(normalize(tX.zyx * w.x + tY.xzy * w.y + tZ.xyz * w.z), 0.0)).xyz); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, 0.82);');
  };
  m.customProgramCacheKey = () => (asil.customProgramCacheKey?.() ?? '') + '|kaldirimFoto';
  for (const a of aglar) a.material = m; mesh.userData.kaldirimFoto = true;
  return true;
}
