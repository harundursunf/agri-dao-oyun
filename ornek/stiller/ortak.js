// Üslupların ortak yardımcıları. Resim dosyası yok: doku da gök de kodla üretilir.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

// Malzemeye dünya konumuna bağlı, kodla üretilmiş yüzey dokusu ekler (parlaklık oynaması).
// katmanlar: [[ölçek_m, güç], ...]  ör. [[3, 0.1], [25, 0.12]]
// sari: büyük ölçekte (tarla lekeleri gibi) sarıya kayma gücü; sariOlcek: o lekelerin boyu (m)
// parke: { en, boy, harc (m), koyu (harç koyuluğu 0..1), oyna (taş başına ton oynaması) } → kilit taşı / plak döşeme;
// taş ekranda küçüldükçe desen söner (uzakta titreşmesin)
export function dokuEkle(m, katmanlar, { sari = 0, sariOlcek = 250, parke = null } = {}) {
  const f = (v) => v.toFixed(4);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDk;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 dk0 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          dk0 = instanceMatrix * dk0;
        #endif
        vDk = (modelMatrix * dk0).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vDk;
        float dkH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float dkN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
          return mix(mix(dkH(i), dkH(i + vec2(1.0, 0.0)), u.x), mix(dkH(i + vec2(0.0, 1.0)), dkH(i + vec2(1.0, 1.0)), u.x), u.y); }
        float dkF(vec2 p) { float t = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { t += a * dkN(p); p = p * 2.03 + 7.1; a *= 0.5; } return t; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dkT = 1.0;
        ${katmanlar.map(([o, g], i) => `dkT += ${f(g)} * (dkF(vDk.xz / ${f(o)} + ${f(i * 13.7)}) - 0.47) * 2.0;`).join('\n        ')}
        diffuseColor.rgb *= dkT;
        ${parke ? `{
          vec2 pk = vDk.xz / vec2(${f(parke.en)}, ${f(parke.boy)});
          float sira = floor(pk.y);
          pk.x += mod(sira, 2.0) * 0.5;
          vec2 hf = fract(pk), w = fwidth(pk), h = vec2(${f(parke.harc)}) / vec2(${f(parke.en)}, ${f(parke.boy)});
          float ic = smoothstep(h.x, h.x + w.x, hf.x) * smoothstep(h.x, h.x + w.x, 1.0 - hf.x)
                   * smoothstep(h.y, h.y + w.y, hf.y) * smoothstep(h.y, h.y + w.y, 1.0 - hf.y);
          float uzak = clamp(max(w.x, w.y) * 1.6 - 0.2, 0.0, 1.0);
          float ton = 1.0 + ${f(parke.oyna ?? 0.1)} * (dkH(floor(pk) + 3.7) - 0.5) * 2.0;
          diffuseColor.rgb *= mix(mix(1.0 - ${f(parke.koyu ?? 0.4)}, ton, ic), 1.0 - ${f((parke.koyu ?? 0.4) * 0.3)}, uzak);
        }` : ''}
        ${sari ? `diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 1.03, 0.80), ${f(sari)} * smoothstep(0.35, 0.65, dkF(vDk.xz / ${f(sariOlcek)} + 3.3)));` : ''}`);
  };
  m.customProgramCacheKey = () => 'dk' + JSON.stringify(katmanlar) + sari + sariOlcek + JSON.stringify(parke);
  return m;
}

// Fiziksel gök (Preetham), gökten ortam ışığı (PMREM), güneş yönü, ton eşleme ve pus.
// a: { ton ('aces' | 'agx' | 'notr'), yukseklik (°), azimut (° pusula: 0 kuzey, 90 doğu, 180 güney), bulaniklik, rayleigh, mie, mieG,
//      pozlama, gunesGucu, gunesRengi, ortamGucu, hemiGucu, sis, sisYogunluk }
export function gokKur(o, a) {
  const { renderer, sahne, gunes, hemi, kamera } = o;
  const gok = new Sky();
  gok.scale.setScalar(450000);
  const u = gok.material.uniforms;
  u.turbidity.value = a.bulaniklik ?? 3;
  u.rayleigh.value = a.rayleigh ?? 1.2;
  u.mieCoefficient.value = a.mie ?? 0.005;
  u.mieDirectionalG.value = a.mieG ?? 0.8;
  // pusula azimutu → yerel eksen (x doğu, z güney): x = sin A, z = -cos A
  const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - a.yukseklik), THREE.MathUtils.degToRad(180 - a.azimut));
  u.sunPosition.value.copy(yon);
  o.GUNES.copy(yon);
  o.gok.visible = false;

  renderer.toneMapping = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, notr: THREE.NeutralToneMapping }[a.ton ?? 'aces'];
  renderer.toneMappingExposure = a.pozlama ?? 0.6;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ortam = new THREE.Scene();
  ortam.add(gok);
  sahne.environment = pmrem.fromScene(ortam).texture;
  sahne.environmentIntensity = a.ortamGucu ?? 1;
  pmrem.dispose();
  sahne.add(gok);
  o.gokMesh = gok;

  gunes.intensity = a.gunesGucu ?? 3;
  if (a.gunesRengi) gunes.color.set(a.gunesRengi);
  hemi.intensity = a.hemiGucu ?? 0;
  sahne.fog = new THREE.FogExp2(a.sis ?? '#c8d0d8', a.sisYogunluk ?? 2.2e-5);
  kamera.far = 500000;
  kamera.updateProjectionMatrix();
  return gok;
}
