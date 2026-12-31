// Fotoğraf dokulu yol ve kaldırım (ornek.js açılışta bağlar; CC0 ambientCG: Asphalt031, PavingStones071, Concrete034 — KAYNAKLAR.md):
//  - Asfalt: yol gölgelendiricisinin (yol-malzeme.js) kodla üretilen asfalt dokuları (d1: tane rengi + pürüz, d2.rg: normal)
//    yerine aynı biçimde fotoğraftan doldurulur. Çizgiler, yamalar, katranlı derz, teker izi, ıslaklık olduğu gibi kalır.
//  - Kaldırım (sokak.js 'kaldirim_yaya', düz köşe rengi): üstü kilit taşı fotoğrafı, bordür yanları beton, 1 m'de bir derz (dünya koordinatında
//    üç yönlü izdüşüm; uv gerekmez). Malzeme kopyalanır, asıl zincir (stil, hava) korunur.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { yolDokulari } from './yol-malzeme.js';
import { YENI } from './ilce.js';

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

// Doğubayazıt'ın kaldırımı (videolar v01, v03, v05): yeni ve mavimsi değil, sıcak ve tozlu. Bordür taşı ayrı (15 cm, 1 m'de bir ek), kimi kırık, kimi yerinden çıkmış;
// kilit taşının üstünde toz, yer yer sökülmüş taşın kumu. uv'yi sokak.js yazar: üst yüzde x = 1 + bordürden uzaklık (m), önde 0,5; y = yol boyu (m); 0: bilgisi yok (refüj)
const BAZIT_KALDIRIM = `
      bool kfVar = vKfU.x > 0.25, kfTz = vKfU.x > 10.0, kfPb = vKfU.x > 30.0 && vKfU.x < 50.0, kfBy = vKfU.x > 50.0 && vKfU.x < 70.0, kfOt = vKfU.x > 50.0; // x + 20: İshakpaşa yolunun kaldırımı (v05): çarşıdakinden açık, gri-bej; x + 40: Ağrı Caddesi'nin doğusu, uyduda pembemsi taş; + 60: saray yokuşunun sarı-siyah boyalı bordürü, ardında otlanmış bozuk kaldırım; + 80: aynı kaldırım, boyasız taş (saray-yolu.js)
      float kfN1 = dkF(vKfW.xz * 0.21 + 4.7), kfN2 = dkF(vKfW.xz * 1.9 + 1.3), kfO = vKfU.x - (kfOt ? (kfBy ? 61.0 : 81.0) : kfPb ? 41.0 : kfTz ? 21.0 : 1.0);
      kfK *= (kfPb ? vec3(1.06, 0.85, 0.665) : kfTz ? vec3(0.93, 0.885, 0.80) : vec3(0.74, 0.69, 0.61)) * (0.88 + 0.24 * kfN1); kfB *= kfTz ? vec3(0.99, 0.925, 0.815) : vec3(0.92, 0.85, 0.745);
      vec3 kfToz = (kfTz ? vec3(0.300, 0.264, 0.212) : vec3(0.258, 0.224, 0.176)) * (0.75 + 0.5 * kfN2);
      float kfE = kfVar ? smoothstep(0.655, 0.675, dkF(vKfW.xz * 0.43 + 9.1) + (kfN2 - 0.5) * 0.12) * smoothstep(0.2, 0.3, kfO) : 0.0; // taşı sökülmüş yer
      kfK = mix(kfK, kfToz, (0.16 + 0.42 * smoothstep(0.5, 0.72, kfN1 * 0.6 + kfN2 * 0.4)) * (1.0 - kfE)); kfK = mix(kfK, kfToz * 0.86, kfE);
      if (kfOt) { // yer yer ot ve toprak örtmüş, taşı kaymış kaldırım: dışa doğru toprağa karışır
        float kfY = smoothstep(0.34, 0.62, kfN1 * 0.55 + kfN2 * 0.45 + 0.16 * smoothstep(0.5, 2.2, kfO) - 0.05); kfK *= 0.94;
        kfK = mix(kfK, mix(vec3(0.225, 0.192, 0.128), vec3(0.158, 0.160, 0.082), smoothstep(0.42, 0.66, dkF(vKfW.xz * 0.9 + 17.0))) * (0.7 + 0.6 * dkN(vKfW.xz * 9.0)), kfY * 0.86);
      }
      if (kfVar) {
        float kfSt = floor(vKfU.y), kfF = vKfU.y - kfSt, kfH = fract(sin(kfSt * 91.7) * 43758.5453), kfG = fract(sin(kfSt * 37.9 + 5.1) * 24634.6345), kfEk = min(kfF, 1.0 - kfF); // taş taş
        float kfAra = 1.0 - smoothstep(0.005, 0.016 + fwidth(vKfU.y), kfEk), kfUc = kfEk + abs(kfO) * step(0.0, kfO) * 1.3;
        vec3 kfT = kfB * (0.84 + 0.26 * kfH) * (1.0 - 0.5 * kfAra); kfT = mix(kfT, kfToz, 0.2 + 0.25 * kfN2);
        float kfKir = kfG < 0.16 ? 1.0 - smoothstep(0.06, 0.09, kfUc - 0.14 * kfN2) : 0.0; kfT = mix(kfT, kfB * vec3(0.52, 0.5, 0.47), kfKir); // köşesi kırık: içi koyu
        if (kfBy) { // bir metre sarı, bir metre siyah; boya aşınmış, kırık yerde beton görünür
          vec3 kfBo = mod(kfSt, 2.0) < 0.5 ? vec3(0.60, 0.345, 0.028) : vec3(0.030, 0.030, 0.031); float kfAs = smoothstep(0.30, 0.42, dkF(vKfW.xz * 2.3 + vKfW.y * 3.1 + 8.0) * 0.7 + 0.3 * kfN1);
          kfT = mix(kfT * 0.92, kfBo * (0.85 + 0.3 * kfN2), kfAs * (1.0 - kfKir) * (1.0 - 0.6 * kfAra)); kfT = mix(kfT, kfToz, 0.10 + 0.12 * kfN2);
        }
        if (kfG > 0.955) kfT = kfToz * vec3(0.78, 0.74, 0.68) * (0.8 + 0.4 * kfN1); // yerinden çıkmış: toprak
        float kfTas = 1.0 - smoothstep(0.145, 0.155, kfO);
        kfK = mix(kfK, kfT, kfTas) * (1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.02, abs(kfO - 0.155))) * (1.0 - kfTas * 0.4)); kfB = kfT; kfDerz = 0.0;
        kfB *= 1.0 - 0.22 * smoothstep(0.35, 0.65, kfN2);
      }
      kfK *= clamp(1.0 + (kfTs - 1.0) * 0.95, 0.35, 1.5); // derz ve taş kenarı seçilsin (fotoğrafın kendi karşıtlığı güneşte siliniyordu)
      kfK *= 0.86; kfB *= 0.86; // yerin gerçek yansıtma payı (ilce.js YER_KISIK): kaldırım yoldan biraz açık kalır`;
// Kışın kaldırım: esnaf önünü kürer, gelip geçen çiğner; kalan kar öbek öbek, karı erimiş taş ıslak (fotoğraf rengi üslubun kar örtüsünün üstüne yazıyordu, kar hiç görünmüyordu)
const BAZIT_KIS = `
      if (uHavaKar > 0.005) {
        float kkA = dkF(vKfW.xz * 0.38 + 2.3), kkB = dkN(vKfW.xz * 2.7 + 8.1), kkY = smoothstep(0.86, 1.0, uHavaKar);
        float kkD = kfO - 1.2 - 1.1 * (kfN1 - 0.47), kkIz = kfVar ? mix(-0.05, kkD < 0.0 ? 0.32 : 0.2, smoothstep(0.3, 0.75, abs(kkD))) : 0.0; // ortada çiğnenmiş iz; bordür dibinde kar durur, duvar önünde çoğu yerde
        float kkO = smoothstep(0.0, 0.13, kkA * 0.78 + kkB * 0.22 - mix(0.49, 0.4, kkY) + kkIz);
        dkKarM *= mix(mix(0.06, 0.34, kkY), 1.0, kkO);
        diffuseColor.rgb *= 1.0 - 0.36 * (1.0 - dkKarM) * smoothstep(0.0, 0.3, uHavaKar) * kfUst;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.6, 0.575), vec3(0.93, 0.93, 0.945), kkO * (0.55 + 0.45 * kkB)), dkKarM);
      }`;
export async function kaldirimFoto(sahne) {
  const mesh = sahne.getObjectByName('kaldirim_yaya'); if (!mesh) return false;
  if (mesh.userData.kaldirimFoto) return true; // bir kez
  const [kr, kn, br, bn] = await Promise.all([doku('kilit_tasi_renk'), doku('kilit_tasi_normal', { renk: false }), doku('bina_beton_renk'), doku('bina_beton_normal', { renk: false })]);
  if (!kr || !br) return false;
  const aglar = mesh.isMesh ? [mesh] : mesh.children, asil = aglar[0].material, m = asil.clone(), eski = asil.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    eski?.call(asil, s, r);
    Object.assign(s.uniforms, { kfR: { value: kr }, kfN: { value: kn }, kfBR: { value: br }, kfBN: { value: bn } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKfW; varying vec3 vKfN;' + (YENI ? ' varying vec2 vKfU;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKfW = (modelMatrix * vec4(transformed, 1.0)).xyz; vKfN = normalize(mat3(modelMatrix) * objectNormal);' + (YENI ? ' vKfU = uv;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vKfW; varying vec3 vKfN;${YENI ? ' varying vec2 vKfU;' : ''} uniform sampler2D kfR, kfN, kfBR, kfBN;`)
      .replace('#include <alphamap_fragment>', `// asıl zincirin desen/renk eklerinden sonra (onların üstüne)
      float kfUst = smoothstep(0.6, 0.85, abs(normalize(vKfN).y)); // üst yüz: kilit taşı; yan (bordür): beton
      vec3 kfW = pow(abs(normalize(vKfN)), vec3(4.0)); kfW /= kfW.x + kfW.y + kfW.z;
      vec3 kfK = texture2D(kfR, vKfW.xz / 1.25).rgb * vec3(1.06, 1.03, 0.97);
      ${YENI ? 'float kfTs = dot(kfK, vec3(0.3, 0.59, 0.11)) / max(dot(textureLod(kfR, vKfW.xz / 1.25, 6.0).rgb, vec3(0.3, 0.59, 0.11)), 0.02);' : ''}
      vec3 kfB = texture2D(kfBR, vKfW.zy / 1.6).rgb * kfW.x + texture2D(kfBR, vKfW.xz / 1.6).rgb * kfW.y + texture2D(kfBR, vKfW.xy / 1.6).rgb * kfW.z;
      vec2 kfT = normalize(vec2(-vKfN.z, vKfN.x) + 1e-5); float kfS = dot(vKfW.xz, kfT); // bordür boyunca (m)
      float kfDerz = (1.0 - smoothstep(0.004, 0.012, abs(fract(kfS + 0.5) - 0.5))) * (1.0 - kfUst); // 1 m'de bir bordür derzi${YENI ? BAZIT_KALDIRIM : ''}
      diffuseColor.rgb = mix(kfB * vec3(0.86, 0.84, 0.8) * (1.0 - 0.5 * kfDerz), kfK, kfUst);${YENI && s.fragmentShader.includes('float dkKarM') ? BAZIT_KIS : ''}
      #include <alphamap_fragment>`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 nW = normalize(vKfN), w = pow(abs(nW), vec3(4.0)); w /= w.x + w.y + w.z;
        vec3 tY = texture2D(kfN, vKfW.xz / 1.25).xyz * 2.0 - 1.0, tX = texture2D(kfBN, vKfW.zy / 1.6).xyz * 2.0 - 1.0, tZ = texture2D(kfBN, vKfW.xy / 1.6).xyz * 2.0 - 1.0;
        tY.xy *= 1.3;
        tX = vec3(tX.xy + nW.zy, abs(tX.z) * nW.x); tY = vec3(tY.xy + nW.xz, abs(tY.z) * nW.y); tZ = vec3(tZ.xy + nW.xy, abs(tZ.z) * nW.z);
        normal = normalize((viewMatrix * vec4(normalize(tX.zyx * w.x + tY.xzy * w.y + tZ.xyz * w.z), 0.0)).xyz); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, 0.82);');
  };
  m.customProgramCacheKey = () => (asil.customProgramCacheKey?.() ?? '') + (YENI ? '|kaldirimFotoB12' : '|kaldirimFoto');
  for (const a of aglar) a.material = m; mesh.userData.kaldirimFoto = true;
  return true;
}
