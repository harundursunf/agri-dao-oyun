// Kameranın çevresinde üç boyutlu ekin: buğday başağı, yeşil ekin, filiz, anız, yonca, gelincik. Tek çizim (örneklenmiş demetler), gölge düşürmez.
//   Türü ve boyu köşe gölgelendiricisi seçer: iş parselinde (tarla.js) durum dokusundan, geniş ovada tarlaParca()'dan (tarla-ortu.js). Böylece biçilen, sürülen yer anında değişir.
//   ekinKur({ durumU, zamanU, kaynak }) → { mesh, guncelle(x, z, arac), sifirla(), dispose() }
//     kaynak(x, z) → null | { y, u, v, tur } (tur 1: iş parseli, u/v durum dokusunda · 2: ova) · arac: { x, z, yon, en, boy } altındaki ekin yatar
import * as THREE from './lib/three.module.js';
import { HAVA_U } from './stiller/ortak.js';
import { TARLA_GLSL, TARLA_U } from './tarla-ortu.js';

const N = 56, ADIM = 0.5, R = (N / 2 - 1) * ADIM, SAP = 15; // 56 × 56 demet, ~13,5 m yarıçap, demet başına 15 sap (141 bin üçgen)
const karma = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 - 58); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function ekinKur({ durumU, zamanU, kaynak }) {
  const P = [], S = []; // P: x (−1..1 en), y (0..1 boy), z (0 sap, 1 başak) · S: demet içi yer, rastgele, sıra
  for (let i = 0; i < SAP; i++) { const dx = ((i % 3) - 1) * 0.165 + (karma(i, 1, 7) - 0.5) * 0.05, dz = ((i + 0.5) / SAP - 0.5) * ADIM + (karma(i, 2, 7) - 0.5) * 0.08, r = karma(i, 3, 7); for (const [x, y, b] of [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0.84, 1], [1, 0.91, 1], [-1, 0.91, 1], [-1, 0.91, 1], [1, 0.91, 1], [0, 1.1, 1]]) { P.push(x, y, b); S.push(dx, dz, r, i / SAP); } }
  const g = new THREE.InstancedBufferGeometry(), M = N * N, yer = new Float32Array(M * 4), uv = new Float32Array(M * 3), WX = new Float64Array(M), WY = new Float64Array(M), WZ = new Float64Array(M), HI = new Int32Array(M).fill(1e9), HJ = new Int32Array(M).fill(1e9);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, q) => (q % 3 === 1 ? 1 : 0)), 3)); /* yoksa three düz gölgeleme açar, güneşe karşı saplar kararır */ g.setAttribute('aSap', new THREE.Float32BufferAttribute(S, 4)); const aY = new THREE.InstancedBufferAttribute(yer, 4).setUsage(THREE.DynamicDrawUsage), aU = new THREE.InstancedBufferAttribute(uv, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iYer', aY); g.setAttribute('iUv', aU); g.instanceCount = M;
  const U = { uDurum: durumU, uZaman: zamanU, uHavaKar: HAVA_U.kar, uMevsimT: TARLA_U.mevsim, uArac: { value: new THREE.Vector4(1e6, 1e6, 0, 1) }, uAracB: { value: new THREE.Vector2(1, 1) } };
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aSap; attribute vec4 iYer; attribute vec3 iUv;
uniform sampler2D uDurum; uniform float uZaman; uniform float uHavaKar; uniform vec4 uArac; uniform vec2 uAracB;
varying vec3 vEk;
${TARLA_GLSL}`)
      .replace('#include <beginnormal_vertex>', `vec2 ekK = modelMatrix[3].xz, ekP = iYer.xz + aSap.xy, ekV = cameraPosition.xz - ekK - ekP; float ekD = length(ekV); ekV /= max(ekD, 0.001);
vec3 objectNormal = normalize(vec3(ekV.x * 0.08, 1.0, ekV.y * 0.08)); // zeminle aynı ışık: demet yandan bakınca kararmasın`)
      .replace('#include <begin_vertex>', `float r1 = aSap.z, r2 = iYer.w, r3 = fract(r1 * 7.31 + r2 * 13.7), h = position.y, bas = position.z, boy = 0.0, g01 = 0.0, tur = -1.0, en = 1.0, basE = 0.0;
if (iUv.z > 1.5) { // ova
  vec4 t = tarlaParca(ekK + ekP); if (t.y > 0.75) { tur = t.x; boy = tur < 0.5 ? 0.0 : tur < 1.5 ? 0.15 : tur < 2.5 ? 0.56 : tur < 3.5 ? 0.80 : tur < 4.5 ? 0.30 : tur < 5.5 ? step(0.72, r3) * 0.26 : 0.10; g01 = tur < 1.5 ? 0.0 : tur < 2.5 ? 0.5 : tur < 3.5 ? 1.0 : 0.05; } else { tur = 5.0; boy = step(0.55, r3) * 0.24; }
} else if (iUv.z > 0.5) { // iş parseli
  vec4 d = texture2D(uDurum, iUv.xy); if (d.r < 0.16) { tur = 1.0; boy = 0.15; } else if (d.r < 0.52) { tur = 0.0; } else { g01 = clamp((d.r - 0.6667) * 3.0, 0.0, 1.0); tur = g01 > 0.75 ? 3.0 : g01 > 0.2 ? 2.0 : 6.0; boy = mix(0.09, 0.56, smoothstep(0.0, 0.45, g01)) + 0.24 * smoothstep(0.5, 1.0, g01); } boy *= smoothstep(0.55, 0.9, d.a);
}
float sari = tur > 0.5 && tur < 1.5 ? 1.0 : smoothstep(0.58, 0.92, g01), gelincik = step(uMevsimT, 0.5) * step(1.5, tur) * step(0.972, r3) * smoothstep(0.35, 0.6, tvN((ekK + ekP) * 0.05 + 11.0));
basE = tur > 1.5 && tur < 3.5 ? smoothstep(0.35, 0.55, g01) : 0.0; en = tur > 3.5 && tur < 4.5 ? 2.6 : tur > 5.5 ? 1.5 : tur > 4.5 ? 1.2 : 1.0;
boy *= (0.78 + 0.4 * r1) * (0.92 + 0.16 * r2) * (1.0 - smoothstep(${(R * 0.7).toFixed(2)}, ${(R * 0.99).toFixed(2)}, ekD)) * smoothstep(0.25, 0.7, ekD);
float ekKar = smoothstep(0.08, 0.7, uHavaKar); boy *= mix(1.0, tur > 0.5 && tur < 1.5 ? 0.85 : tur > 4.5 && tur < 5.5 ? 0.8 : tur > 5.5 ? 0.35 : 0.45, ekKar);
if (gelincik > 0.5) { boy = max(boy * 1.08, 0.3); basE = 4.2; }
vec2 ekA = ekK + ekP - uArac.xy; ekA = vec2(ekA.x * uArac.w - ekA.y * uArac.z, ekA.x * uArac.z + ekA.y * uArac.w); if (abs(ekA.x) < uAracB.x && abs(ekA.y) < uAracB.y) boy *= 0.16; // aracın, ayağın altında yatar
float ekR = r3 * 6.2832; vec2 ekE = vec2(cos(ekR), sin(ekR)) * 0.17 * boy, ekW = vec2(0.83, 0.56) * (0.035 + 0.075 * (sin((ekK.x + ekP.x) * 0.28 + (ekK.y + ekP.y) * 0.19 + uZaman * 2.4) * 0.6 + sin(uZaman * 5.1 + r3 * 9.0) * 0.25)) * boy * 1.6;
float ekG = bas > 0.5 ? 0.0078 * basE : 0.0050 * en; ekG *= (1.0 + 0.10 * ekD) * step(0.004, boy);
vec2 ekO = ekP + (ekE + ekW) * h * h + vec2(ekV.y, -ekV.x) * position.x * ekG;
vec3 transformed = vec3(ekO.x, iYer.y + boy * (bas > 0.5 && basE < 0.01 ? 1.0 : h) * (1.0 - 0.06 * h * h) - 0.01, ekO.y);
vec3 cY = mix(vec3(0.075, 0.150, 0.030), vec3(0.20, 0.335, 0.08), h), cS = mix(vec3(0.40, 0.275, 0.09), vec3(0.71, 0.515, 0.195), h), cA = mix(vec3(0.33, 0.25, 0.125), vec3(0.62, 0.50, 0.28), h) * (uMevsimT > 1.5 ? vec3(0.84, 0.85, 0.9) : vec3(1.0));
if (tur > 3.5 && tur < 4.5) cY *= vec3(0.62, 0.72, 0.68); if (tur > 4.5 && tur < 5.5) cY = uMevsimT < 0.5 ? cY : cA * 0.85;
vEk = tur > 0.5 && tur < 1.5 ? cA : mix(cY, cS, sari); if (bas > 0.5) vEk = mix(vec3(0.27, 0.38, 0.12), vec3(0.80, 0.575, 0.215), sari); if (gelincik > 0.5 && bas > 0.5) vEk = vec3(0.68, 0.035, 0.016);
vEk *= 0.74 + 0.5 * fract(r3 * 5.7); vEk = mix(vEk, vec3(0.78, 0.81, 0.86), ekKar * (bas > 0.5 ? 0.5 : 0.22));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEk;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vEk;');
  };
  m.customProgramCacheKey = () => 'ekin3';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'tarla_ekin'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.visible = false;
  let kx = NaN, kz = NaN, dolu = 0;
  const kok = (x, z) => { kx = Math.round(x / 64) * 64; kz = Math.round(z / 64) * 64; mesh.position.set(kx, 0, kz); for (let q = 0; q < M; q++) { yer[q * 4] = WX[q] - kx; yer[q * 4 + 2] = WZ[q] - kz; } aY.clearUpdateRanges(); aY.needsUpdate = true; };
  return {
    mesh,
    sifirla() { HI.fill(1e9); },
    // yalnız çevreye yeni giren hücreler hesaplanır; kare başına en çok 400
    guncelle(x, z, arac = null) {
      if (!(Math.abs(x - kx) < 60 && Math.abs(z - kz) < 60)) kok(x, z); const ci = Math.round(x / ADIM), cj = Math.round(z / ADIM); let kalan = 400, degisti = false;
      for (let b = 0; b < N && kalan > 0; b++) for (let a = 0; a < N; a++) { const i = ci - N / 2 + a, j = cj - N / 2 + b, q = ((j % N) + N) % N * N + ((i % N) + N) % N; if (HI[q] === i && HJ[q] === j) continue;
        HI[q] = i; HJ[q] = j; const px = (i + (karma(i, j, 1) - 0.5) * 0.24) * ADIM, pz = (j + (karma(i, j, 2) - 0.5) * 0.7) * ADIM, k = kaynak(px, pz); if (uv[q * 3 + 2] > 0) dolu--; if (k) dolu++;
        WX[q] = px; WZ[q] = pz; WY[q] = k?.y ?? 0; yer[q * 4] = px - kx; yer[q * 4 + 1] = WY[q]; yer[q * 4 + 2] = pz - kz; yer[q * 4 + 3] = karma(i, j, 3); uv[q * 3] = k?.u ?? 0; uv[q * 3 + 1] = k?.v ?? 0; uv[q * 3 + 2] = k?.tur ?? 0; degisti = true; if (--kalan <= 0) break; }
      if (degisti) { aY.needsUpdate = true; aU.needsUpdate = true; } mesh.visible = dolu > 0;
      if (arac) { U.uArac.value.set(arac.x, arac.z, Math.sin(arac.yon), Math.cos(arac.yon)); U.uAracB.value.set(arac.en, arac.boy); } else U.uArac.value.set(1e6, 1e6, 0, 1);
    },
    dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); },
  };
}
