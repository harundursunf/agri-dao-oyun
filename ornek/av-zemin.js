// Av sahası zemini, fotoğraf dokulu (CC0, ornek/varlik/doku/): orman tabanı (iğne, toprak), çayır, kaya, kar.
// Sahanın 20 m'lik orman tabanı katmanının (av-saha.js) malzemesini değiştirir: köşe başına orman yoğunluğu ve ton
// (aAvK.xy) ile dünya koordinatından iki ölçekli doku karışımı (tekrar belli olmasın); dik yerde kaya; karda (genel kar ve
// yer yer kar lekeleri) kar dokusu. Ardından eski düzen: dokuEkle (hava: ıslaklık, kar), gök ışığı, kar lekeleri.
// Dokular yoksa hiçbir şey değişmez (eski kodla boyanmış taban kalır).
import * as THREE from './lib/three.module.js';
import { dokuEkle } from './stiller/ortak.js';
import { ortamIsigi, karLekesiEkle } from './av-agac.js';
import { doku } from './varlik.js';

const DOKULAR = ['cayir', 'orman_taban', 'kaya', 'kar'];

// taban: av-saha.js'teki orman tabanı ağı (geometri: position, color, aAvK [yoğunluk, ton, kenar saydamlığı])
export async function zeminDokula(taban, { mobil = false } = {}) {
  const renk = await Promise.all(DOKULAR.map((a) => doku(`${a}_renk`)));
  if (renk.some((t) => !t)) return false; // eksik doku: eski görünüm
  const normal = mobil ? [] : await Promise.all(DOKULAR.slice(0, 3).map((a) => doku(`${a}_normal`, { renk: false })));
  const normalVar = normal.length === 3 && normal.every(Boolean);
  const m = karLekesiEkle(ortamIsigi(dokuEkle(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.94, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), [[22, 0.05]], { havaTur: 'genel' }), 1.4), true);
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    const [tC, tO, tK, tS] = renk;
    Object.assign(s.uniforms, { tAvC: { value: tC }, tAvO: { value: tO }, tAvK: { value: tK }, tAvS: { value: tS } });
    if (normalVar) Object.assign(s.uniforms, { tAvCn: { value: normal[0] }, tAvOn: { value: normal[1] }, tAvKn: { value: normal[2] } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aAvK;\nvarying vec3 vAvK;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAvK = aAvK;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tAvC; uniform sampler2D tAvO; uniform sampler2D tAvK; uniform sampler2D tAvS;
${normalVar ? 'uniform sampler2D tAvCn; uniform sampler2D tAvOn; uniform sampler2D tAvKn;' : ''}
varying vec3 vAvK;
vec3 avIki(sampler2D t, vec2 a, vec2 b) { return texture2D(t, a).rgb * 0.62 + texture2D(t, b).rgb * 0.38; }`)
      // doku karışımı: dokuEkle'nin renk adımından (gürültü, ıslaklık, kar) önce
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 avUV = vDk.xz / 3.4, avUV2 = vDk.xz / 14.3 + vec2(0.37, 0.71);
float avGec = dkN(vDk.xz / 9.0 + 3.3), avGec2 = dkN(vDk.xz / 31.0 + 8.1);
float avM = smoothstep(0.32, 0.68, vAvK.x + (avGec - 0.5) * 0.55 + (avGec2 - 0.5) * 0.35); // orman tabanı ↔ çayır, lekeli geçiş
float avKy = smoothstep(0.30, 0.52, 1.0 - vDkN.y + (avGec - 0.5) * 0.12);                   // dik yerde kaya
vec3 avOr = avIki(tAvO, avUV, avUV2); avOr = mix(vec3(dot(avOr, vec3(0.3, 0.59, 0.11))), avOr, 0.45) * vec3(0.6, 0.56, 0.5); // iğne döküntüsü: fotoğraf fazla turuncu, soldur ve koyulaştır
vec3 avR = mix(avIki(tAvC, avUV, avUV2) * vec3(0.92, 0.98, 0.82), avOr, avM);
avR = mix(avR, avIki(tAvK, avUV * 0.7, avUV2 * 0.8), avKy);
diffuseColor.rgb = avR * vAvK.y;
diffuseColor.a = vAvK.z;
vec3 avKarRenk = avIki(tAvS, avUV, avUV2) * 1.04;`)
      // kar (genel kar ve kar lekeleri, dkKarM) kar dokusuyla
      .replace('#include <roughnessmap_fragment>', `if (dkKarM > 0.005) diffuseColor.rgb = mix(diffuseColor.rgb, avKarRenk, dkKarM);
#include <roughnessmap_fragment>`);
    if (normalVar) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ // dünya koordinatlı normal doku (zemin neredeyse yatay: teğet dünya x, ikiteğet dünya z)
  vec3 avN = mix(mix(texture2D(tAvCn, avUV).xyz, texture2D(tAvOn, avUV).xyz, avM), texture2D(tAvKn, avUV * 0.7).xyz, avKy) * 2.0 - 1.0;
  avN.xy *= 0.85 * (1.0 - dkKarM * 0.7);
  vec3 avT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); avT = normalize(avT - normal * dot(normal, avT));
  vec3 avB = -cross(normal, avT);
  normal = normalize(avT * avN.x + avB * avN.y + normal * max(0.2, avN.z));
}`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'avZemin' + (normalVar ? 'n' : '');
  taban.material.dispose();
  taban.material = m;
  return true;
}

// kaya (örnekli, uv'siz): dünya koordinatından üç yönlü (triplanar) kaya fotoğraf dokusu; kendi dünya konumu/normali
// değişkenleriyle (üsluba bağlı değil), özgün malzemenin zinciri korunur; renk köşe/örnek rengiyle hafif tonlanır
export async function kayaDokula(mesh) {
  const t = await doku('kaya_renk'); if (!t) return false;
  const kok = mesh.material, m = kok.clone(), eski = kok.onBeforeCompile, anahtar = kok.customProgramCacheKey?.bind(kok);
  m.onBeforeCompile = (s, r) => {
    eski?.call(kok, s, r);
    s.uniforms.tAvKaya = { value: t };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAvKw; varying vec3 vAvKn;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 aw = vec4(transformed, 1.0); vec3 an = objectNormal;
  #ifdef USE_INSTANCING
  aw = instanceMatrix * aw; an = mat3(instanceMatrix) * an;
  #endif
  vAvKw = (modelMatrix * aw).xyz; vAvKn = normalize(mat3(modelMatrix) * an); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tAvKaya; varying vec3 vAvKw; varying vec3 vAvKn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 w = pow(abs(normalize(vAvKn)), vec3(4.0)); w /= (w.x + w.y + w.z);
  vec3 kr = texture2D(tAvKaya, vAvKw.zy / 2.2).rgb * w.x + texture2D(tAvKaya, vAvKw.xz / 2.2).rgb * w.y + texture2D(tAvKaya, vAvKw.xy / 2.2).rgb * w.z;
  diffuseColor.rgb = kr * 1.15 * mix(vec3(1.0), diffuseColor.rgb / max(0.2, dot(diffuseColor.rgb, vec3(0.333))), 0.25); }`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'avKaya';
  mesh.material = m;
  return true;
}
