// Araba boyasında ve camında sokağın keskin yansıması. Ortam haritası (PMREM) çok bulanık: boya plastik gibi duruyordu.
// Işın aracın kendi ekseninde (x yan, y yukarı, z boy) iki yandaki cepheye, yola ya da göğe çarpar; renk hesapla bulunur. Doku ve ek çizim yok, gece sahnenin ışığıyla söner.
// Kullanan: arac-kalabalik.js (park eden ve giden araçlar), oyuncunun arabası (vernikEkle). Şehir dışında cepheler alçalıp uzak tepeye döner.
import * as THREE from './lib/three.module.js';

// uSkYan: oyuncunun solundaki (+x) ve sağındaki cephenin uzaklığı (m); uSkSokak: 1 bina arası, 0 açık arazi; uSkGuc: oyuncunun boyasında yansıma (garajda 0, orada stüdyo ışığı var)
export const SOKAK_U = { uSkYan: { value: new THREE.Vector2(9, 13) }, uSkSokak: { value: 1 }, uSkGuc: { value: 0 } };

// P: yüzeydeki nokta, I: bakış yönü, N: dışa bakan normal, z0: aracın cadde boyunca yeri (yansıma binalara bağlı dursun). a: gök payı
export const YANSI = `
  uniform float uSkSokak;
  float akHs(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  vec4 skYansi(vec3 P, vec3 I, vec3 N, float z0, vec2 yanlar) {
    vec3 R = reflect(I, N); float yan = R.x < 0.0 ? -1.0 : 1.0, t = ((yan > 0.0 ? yanlar.x : yanlar.y) - abs(P.x)) / max(abs(R.x), 0.02);
    float z = P.z + R.z * t + z0, y = P.y + R.y * t, no = floor(z / 12.0) + yan * 57.0, h = akHs(no), H = mix(1.0 + 1.2 * akHs(no + 9.1), 8.0 + 8.0 * akHs(no + 3.7), uSkSokak), yum = 0.05 + 0.008 * t;
    vec3 gok = mix(vec3(0.86, 0.91, 0.97), vec3(0.34, 0.54, 0.86), smoothstep(0.02, 0.75, R.y)); gok += 0.35 * smoothstep(0.35, 0.8, sin(R.x * 5.0 + 2.0 * sin(R.z * 3.0)) * sin(R.z * 4.0 + 1.3)); // bulut
    vec3 duvar = (h < 0.4 ? vec3(0.66, 0.60, 0.50) : h < 0.65 ? vec3(0.70, 0.45, 0.34) : h < 0.85 ? vec3(0.74, 0.72, 0.68) : vec3(0.50, 0.54, 0.56)) * (yan > 0.0 ? 0.72 : 1.0);
    vec2 g = abs(fract(vec2(z / 3.0, (y - 3.4) / 3.0)) - 0.5); float pen = (1.0 - smoothstep(0.27 - yum, 0.27 + yum, g.x)) * (1.0 - smoothstep(0.26 - yum, 0.26 + yum, g.y));
    vec3 c = mix(duvar, vec3(0.13, 0.16, 0.20), 0.8 * pen); // üst katlar
    vec3 dk = mix(vec3(0.10, 0.11, 0.12), 0.44 + 0.16 * vec3(sin(h * 40.0), sin(h * 71.0 + 1.0), sin(h * 97.0 + 2.0)), smoothstep(2.5 - yum, 2.5 + yum, y)); // dükkân: koyu vitrin, renkli tabela
    c = mix(dk, c, smoothstep(3.3 - yum, 3.3 + yum, y)); c = mix(vec3(0.30, 0.29, 0.22), c, uSkSokak); float yk = P.y / max(-R.y, 0.02); c = mix(vec3(0.23, 0.225, 0.215) * (R.y < 0.0 ? mix(0.3, 1.0, smoothstep(0.1, 1.5, abs(P.x + R.x * yk) - 0.85 + 0.25 * max(0.0, abs(P.z + R.z * yk) - 2.2))) : 1.0), c, smoothstep(-0.25, 0.25, y)); // tepe; yol: aracın dibinde kendi gölgesi
    float a = max(smoothstep(H - 0.3, H + 0.3, y), smoothstep(70.0, 120.0, t)); return vec4(mix(c, gok, a), a); }
#if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
  #define AK_GUN ((hemisphereLights[0].skyColor + 0.55 * directionalLights[0].color) * RECIPROCAL_PI)
#else
  #define AK_GUN vec3(0.5)
#endif
  vec3 skGun(vec3 gun) { float gL = dot(gun, vec3(0.2126, 0.7152, 0.0722)); return mix(vec3(gL), gun, 0.45) * smoothstep(0.0, 0.7, gL); }
  float skFr(vec3 I, vec3 N) { float k = 1.0 - clamp(-dot(I, N), 0.0, 1.0), k2 = k * k; return k2 * k2 * k; }
  // vernik: dik bakışta F0, yatayda ayna; güneş küçük ve keskin parlar. gunes: gölgeyle çarpılmış güneş rengi, gc: yansıyan bakışın güneşe yakınlığı
  vec3 skVernik(vec3 P, vec3 I, vec3 N, float z0, vec2 yanlar, vec3 F0, float yat, vec3 gun, vec3 gunes, float gc) {
    vec4 y = skYansi(P, I, N, z0, yanlar); vec3 F = F0 + (1.0 - F0) * yat * skFr(I, N);
    return F * (y.rgb * skGun(gun) + gunes * y.a * (5.0 * pow(gc, 1500.0) + 0.35 * pow(gc, 90.0))); }
`;
// kapı boyunca kırım çizgisi: üstü göğe, altı yola döner. Yan yüzlerde (|N.x| büyük) normali eğer. yk: çizginin yerden yüksekliği (m)
export const KIRIM = `
  vec3 skKirim(vec3 N, float y, float yk, float guc) { float t = (y - yk) / 0.15, s = t > 0.0 ? max(0.0, 1.0 - t) : -max(0.0, 1.0 + 0.8 * t); s *= smoothstep(0.0, max(fwidth(t), 0.05), abs(t)); return normalize(N + vec3(0.0, guc * s * smoothstep(0.62, 0.86, abs(N.x)), 0.0)); }
`;

// Oyuncunun arabası: MeshStandard/Physical malzemeye yansımayı ekler. boya: gövde boyası (vernik + marşpiyel ve çamurluk ağzında koyuluk), değilse yalnız krom yansıtır.
// uTk: ön aks z, arka aks z, teker yarıçapı, gövdenin yarı eni
function vernikEkle(m, boya, uTk) {
  if (m.userData.vernik) return; m.userData.vernik = true; const once = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    once?.(s, r); Object.assign(s.uniforms, SOKAK_U, { uSkTk: uTk });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkP; varying vec3 vSkN; flat varying vec4 vSkG;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkP = position; vSkN = normal; vSkG = vec4((cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix), dot(modelMatrix[3].xyz, modelMatrix[2].xyz));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkP; varying vec3 vSkN; flat varying vec4 vSkG; uniform vec2 uSkYan; uniform float uSkGuc; uniform vec4 uSkTk;')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + YANSI)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + (boya ? `
        { float r = min(distance(vSkP.yz, vec2(uSkTk.z, uSkTk.x)), distance(vSkP.yz, vec2(uSkTk.z, uSkTk.y))) - uSkTk.z;
          diffuseColor.rgb *= mix(1.0, (0.66 + 0.34 * smoothstep(0.12, 0.66, vSkP.y)) * (1.0 - 0.45 * smoothstep(0.14, 0.02, r) * step(0.6 * uSkTk.w, abs(vSkP.x))), uSkGuc); }` : ''))
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        { vec3 skN = normalize(vSkN), skI = normalize(vSkP - vSkG.xyz); float skK = ${boya ? 'uSkGuc' : 'uSkGuc * step(0.5, metalnessFactor) * smoothstep(0.34, 0.14, roughnessFactor)'}; if (skK > 0.01 && dot(skN, skI) < 0.0) {
          #if NUM_DIR_LIGHTS > 0
            float skG = max(0.0, dot(reflect(-geometryViewDir, geometryNormal), directionalLights[0].direction)); vec3 skR = directLight.color;
          #else
            float skG = 0.0; vec3 skR = vec3(0.0);
          #endif
          reflectedLight.indirectSpecular += skK * skVernik(vSkP, skI, skN, vSkG.w, uSkYan, ${boya ? 'vec3(0.055)' : '0.8 * diffuseColor.rgb'}, 0.9, AK_GUN, skR, skG); } }`);
  };
  m.customProgramCacheKey = () => anahtar + (boya ? '-vernik2' : '-krom1'); m.needsUpdate = true;
}
// Aracın boya, tavan ve ayrıntı ağlarına uygular (ad: ..._boya, ..._tavan, ..._ayrinti). a: aracModeliOlustur çıktısı
export function vernikBagla(a, uygun = () => true) {
  const T = a?.tekerNoktalari, uTk = { value: new THREE.Vector4(1.2, -1.2, 0.3, 0.7) }; if (T?.length > 3) uTk.value.set(Math.max(...T.map((q) => q[1])), Math.min(...T.map((q) => q[1])), a.tekerYaricap ?? a.surusAyar?.tekerYaricap ?? 0.3, Math.max(...T.map((q) => Math.abs(q[0]))));
  a?.grup?.traverse((o) => { const k = o.isMesh && /_(boya|tavan|ayrinti)$/.exec(o.name)?.[1]; if (k) for (const m of [o.material].flat()) if (m.isMeshStandardMaterial && !m.transparent && (k === 'ayrinti' || uygun(m))) vernikEkle(m, k !== 'ayrinti', uTk); });
}

// Oyunda, saniyede birkaç kez: iki yandaki cephenin uzaklığı. dizin: binaDizini (sahne.js)
let sonT = 0; const hed = [9, 13], ERIM = 34;
export function sokakYansiGuncelle(su, dizin, acik) {
  SOKAK_U.uSkGuc.value = acik ? 1 : 0; if (!su) return; const t = performance.now(), Y = SOKAK_U.uSkYan.value;
  if (t - sonT > 220 && dizin?.kesisim) { sonT = t; const c = Math.cos(su.yon), s = Math.sin(su.yon); for (const [i, y] of [[0, 1], [1, -1]]) { const x2 = su.x + c * ERIM * y, z2 = su.z - s * ERIM * y, u = dizin.kesisim(su.x, su.z, x2, z2); hed[i] = Math.max(3, Math.min(ERIM, (Number.isFinite(u) ? u : 1) * ERIM)); } }
  Y.x += (hed[0] - Y.x) * 0.06; Y.y += (hed[1] - Y.y) * 0.06; const ac = Math.min(1, Math.max(0, (Math.min(Y.x, Y.y) - 18) / 14)); SOKAK_U.uSkSokak.value = 1 - ac;
}
