// 5 kapılı özgün 4x4 keşif SUV'u (markasız, kopya/logo/yazı yok): kutumsu ama yuvarlatılmış kenarlı gövde, dik ön cam,
// düz yan yüzler, kısa ön/arka çıkıntılar, kapaklı (clamshell) kaput; önde yatay çıtalı düz ızgara ve yuvarlak LED farlar;
// cıvatalı geniş siyah çamurluk dodikleri, marşpiyel ve kaya koruma boruları; çelik vinçli ön tampon (tambur, kılavuz, kanca,
// kırmızı çeki halkaları, karter koruması); sağ ön direkte şnorkel; tavanda platform bagaj (LED bar, 2 bidon, 2 turuncu
// kurtarma tahtası); arka kapıda kılıflı yedek lastik taşıyıcısı, sol arkada merdiven, esnek anten ve paçalıklar; 3B diş
// bloklu ve yanak dişli çamur lastikleri (lastik_dis_* dokulu) + siyah beadlock jantlar; içeride arac-kokpit.js + arac-ic.js.
// Fizik ölçüleri: R = 0.40, IZ = 0.80, AKS = 1.55 (dingil 3,10 m); boy ~4,82 m, en ~1,96 m, tavan ~1,94 m, yerden 28 cm.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; kök yerde, dinlenmede teker merkezi y = R.
// Sözleşme (arazi-araci.js ile birebir aynı): kesifAraciOlustur({ mobil, renk }) → { grup, govde, R,
//   tekerlerAyarla(ytler, dAci, dir, dirSimit), kirAyarla(c, t), farlar(acik, guc), icGorunum(acik),
//   kabinGoz(v), kabinBak(v, aci, egim), tekerDunya(i, v, ytler) }
import * as THREE from './lib/three.module.js';
import { C, aracIciKur, lambaMalzemesiKur, Ag } from './arac-ic.js';
import {
  egri, kuvvet, yumusak, yumusakMin, bez, M, K, Yigin, yerYansimasi, ortamBagla,
  plakaYedekMalzeme, izgaraNormal, hucreYaz, yuzHaritasi,
} from './arac-ortak.js';
import { kokpitKur } from './arac-kokpit.js';
import { doku } from './varlik.js';

// ---------------------------------------------------------------------------------------------
// Fizik ve gövde ölçüleri (m)
// ---------------------------------------------------------------------------------------------
const R = 0.40, IZ = 0.80, AKS = 1.55;
const TEK = [[IZ, AKS], [-IZ, AKS], [IZ, -AKS], [-IZ, -AKS]];
const KEMER = [{ zw: AKS, r: 0.485, xi: 0.56 }, { zw: -AKS, r: 0.485, xi: 0.58 }];

const Z_ON_KAP = 2.12, RC_ON = 0.12, M_ON = 3.8, YM_ON = 0.86;     // burun ucu z ≈ 2.24 (tampon/vinç ile +2.44)
const Z_ARKA_KAP = -2.14, RC_ARKA = 0.08, M_ARKA = 4.5, YM_ARKA = 0.96; // kuyruk ucu z ≈ -2.22 (tampon/stepne ile -2.54)
const Z_CAM_ON = 0.92, Z_CAM_ARKA = -2.06;                         // dik ön cam tabanı ve dik arka cam tabanı
const Z_CAM_UST = 0.36, Z_ARKA_CAM_UST = -1.88;                    // ön cam üstü (dik eğim), arka cam üstü
const BOLMELER = [{ z: -0.08, w: 0.075 }, { z: -1.04, w: 0.065 }]; // B direği (ön/arka kapı), C direği (arka kapı / keşif camı)
const GOZ = [0.40, 1.62, 0.10];

// Renk paleti
const SIYAH_R = '#111315', PLASTIK_SIYAH = '#181a1d', CELIK_R = '#24272b', KOYU_CELIK = '#1a1c1f';
const ALU_KORUMA = '#8c9197', KIRMIZI_HALKA = '#c92622', TURUNCU_KURTARMA = '#e8631c', BIDON_RENK = '#3d4a35';
const LASTIK_R = '#17181a', JANT_SIYAH = '#141518', BEADLOCK_R = '#35393f', CIVATA_R = '#cfd4da';
const TAVAN_IC = '#bdb8ae', DIREK_IC = '#2c2b29', HALI_R = '#201f1d', KOLTUK_YAN = '#2b2825', KOLTUK_ORTA = '#3b352f', TORP_R = '#212224';

// ---------------------------------------------------------------------------------------------
// Doku yedekleri (1x1 DataTexture: gölgelendirici yeniden derlenmeden varlik.js dokusu gelince güncellenir)
// ---------------------------------------------------------------------------------------------
function tekPikselDoku(r, g, b, a = 255, srgb = true, tekrar = true) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
const YEDEK_CAMUR = tekPikselDoku(68, 49, 34, 255, true, true);
const YEDEK_SICRAMA = tekPikselDoku(62, 44, 30, 0, true, false);
const YEDEK_LASTIK_R = tekPikselDoku(32, 33, 35, 255, true, true);
const YEDEK_NORMAL = tekPikselDoku(128, 128, 255, 255, false, true);

// ---------------------------------------------------------------------------------------------
// Gövde kesit profilleri (kutumsu, yuvarlatılmış omuzlu, düz yan yüzlü, yerden 28 cm yüksek 5 kapılı keşif SUV)
// ---------------------------------------------------------------------------------------------
const PR = {
  w: egri([[-2.14, 0.885], [-1.90, 0.912], [-1.55, 0.920], [0.0, 0.920], [1.55, 0.918], [1.92, 0.900], [2.12, 0.875]]),
  yc: egri([[-2.14, 0.86], [-1.55, 0.84], [0.0, 0.83], [1.55, 0.82], [2.12, 0.80]]),
  ybot: egri([[-2.14, 0.54], [-1.92, 0.44], [-1.62, 0.31], [-1.15, 0.28], [1.15, 0.28], [1.65, 0.32], [1.96, 0.43], [2.12, 0.52]]),
  ins: egri([[-2.14, 0.065], [-1.60, 0.052], [0.0, 0.048], [1.40, 0.055], [2.12, 0.072]]),
  yb: egri([[-2.14, 1.25], [-1.50, 1.245], [0.0, 1.235], [0.92, 1.225], [1.55, 1.20], [1.95, 1.165], [2.12, 1.13]]),
  al: egri([[-2.14, 0.16], [-1.50, 0.12], [0.50, 0.11], [0.95, 0.16], [1.60, 0.24], [2.12, 0.30]]),
  yt: egri([[-2.14, 1.27], [-1.00, 1.265], [0.92, 1.255], [1.55, 1.24], [1.95, 1.205], [2.12, 1.165]]),
  nl: egri([[-2.14, 6.5], [-1.50, 6.0], [1.50, 6.0], [2.12, 6.8]]),
  lu: egri([[-2.14, 0.10], [0.85, 0.10], [1.15, 0.05], [2.12, 0.04]]),
  yk: egri([[-2.14, 0.36], [0.85, 0.36], [1.20, 0.28], [2.12, 0.26]]),
  // Kabin (dik ön cam, düz uzun tavan ~1.94 m, dik arka bagaj camı)
  ycl: egri([
    [-2.06, 1.27], [-2.01, 1.50], [-1.95, 1.74], [-1.89, 1.895], [-1.78, 1.930],
    [-0.90, 1.936], [0.15, 1.932], [0.36, 1.908], [0.53, 1.74], [0.73, 1.49], [0.92, 1.255],
  ]),
  ag: egri([[-2.06, 0.22], [-1.80, 0.19], [0.0, 0.18], [0.55, 0.20], [0.92, 0.23]]),
  xt3: egri([[-2.06, 0.66], [-1.80, 0.68], [-0.50, 0.685], [0.35, 0.685], [0.92, 0.72]]),
};

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return { z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: PR.nl(z), lu: PR.lu(z), yk: PR.yk(z) };
}
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl;
  return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p), k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p)];
}
function yanN(k, a) {
  const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), L = Math.hypot(k.w - k.xb, h) * k.yk;
  return bez([k.w, k.yc], [k.w, k.yc + h * 0.48], [k.xb + sa * L, k.yb - ca * L], [k.xb, k.yb], a);
}
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al), L = k.xb * k.lu;
  return bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.58, k.yt], [0, k.yt], a);
}
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.08, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.07, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.94 * h, k.yb + ca * 0.94 * h], [k.xb * 0.78, ycl], [0, ycl], t);
  return [u[0] + (c[0] - u[0]) * beta, u[1] + (c[1] - u[1]) * beta];
}
const kabinNokta = (z, t) => kabinN(kesit(z), PR.ycl(z), PR.ag(z), kabinBeta(z), t);

function yanNokta(z, y) {
  const k = kesit(z);
  const f = y <= k.yc ? (a) => altN(k, a) : (a) => yanN(k, a);
  let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (f(m)[1] < y) lo = m; else hi = m; }
  return f((lo + hi) * 0.5)[0];
}
function ustNokta(z, x) {
  const k = kesit(z);
  let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (ustN(k, m)[0] > x) lo = m; else hi = m; }
  return ustN(k, (lo + hi) * 0.5)[1];
}

// ---------------------------------------------------------------------------------------------
// Kir / Çamur / Sıçrama / Toz gölgelendirici eklentisi (boya ve dış ayrıntı malzemeleri için ortak)
// ---------------------------------------------------------------------------------------------
const KIR_PARS = `
varying vec3 vKP;
uniform float uKir;
uniform float uToz;
uniform sampler2D uCamurDoku;
uniform sampler2D uSicramaDoku;
float kHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float kNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(kHash(i), kHash(i + vec3(1,0,0)), f.x), mix(kHash(i + vec3(0,1,0)), kHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(kHash(i + vec3(0,0,1)), kHash(i + vec3(1,0,1)), f.x), mix(kHash(i + vec3(0,1,1)), kHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec4 sicramaOku(vec2 yerelUV, float col, float row) {
  if (yerelUV.x < 0.02 || yerelUV.x > 0.98 || yerelUV.y < 0.02 || yerelUV.y > 0.98) return vec4(0.0);
  return texture2D(uSicramaDoku, vec2((col + yerelUV.x) * 0.25, (row + yerelUV.y) * 0.5));
}
`;

const KIR_COLOR_FRAG = `
float kirOran = 0.0;
float tozOran = 0.0;
{
  // Kabin içi kutusunu koru (koltuk, torpido ve tavan döşemesine çamur bulaşmasın)
  float kabinIc = step(abs(vKP.x), 0.83) * step(0.46, vKP.y) * step(vKP.y, 1.90) * step(-1.98, vKP.z) * step(vKP.z, 0.86);
  if (kabinIc < 0.5 && (uKir > 0.001 || uToz > 0.001)) {
    float n1 = kNoise(vKP * 2.8), n2 = kNoise(vKP * 11.5 + 4.1);
    float kemerOn = smoothstep(0.95, 0.32, abs(vKP.z - ${AKS.toFixed(2)}));
    float kemerAr = smoothstep(0.95, 0.32, abs(vKP.z + ${AKS.toFixed(2)}));
    float kemer = max(kemerOn, kemerAr) * smoothstep(1.45, 0.45, vKP.y);

    // 1) Alttan yükselen ıslak çamur örtüsü (camur_renk dokusuyla)
    float sinir = 0.26 + uKir * 0.92 + kemer * uKir * 0.42;
    float camurYuk = smoothstep(sinir + 0.14, sinir - 0.20, vKP.y + (n1 - 0.5) * 0.36) * smoothstep(0.0, 0.14, uKir);
    vec2 mUV = abs(vKP.x) > 0.62 ? vec2(vKP.z, vKP.y) * 0.85 : vec2(vKP.x, vKP.z + vKP.y) * 0.85;
    vec3 camurTex = texture2D(uCamurDoku, mUV).rgb;
    vec3 camurRenk = mix(camurTex * 0.78, camurTex * 1.12 + vec3(0.04, 0.03, 0.02), n2);

    // 2) Çamurluk arkası ve kapı altlarına camur_sicrama.png (4x2 = 8 hücreli atlas) lekeleri
    vec4 sp = vec4(0.0);
    if (abs(vKP.x) > 0.72 && uKir > 0.04) {
      float yanO = vKP.x > 0.0 ? 0.0 : 1.0;
      vec4 s1 = sicramaOku(vec2((1.18 - vKP.z) / 1.10, (vKP.y - 0.36) / 0.98), 1.0 + yanO * 2.0, 0.0);
      vec4 s2 = sicramaOku(vec2((0.25 - vKP.z) / 1.05, (vKP.y - 0.34) / 0.92), 0.0 + yanO * 2.0, 1.0);
      vec4 s3 = sicramaOku(vec2((-0.95 - vKP.z) / 1.15, (vKP.y - 0.38) / 1.02), 3.0 - yanO, 1.0);
      sp = s1.a > s2.a ? s1 : s2;
      if (s3.a > sp.a) sp = s3;
    } else if (vKP.z < -2.05 && uKir > 0.08) {
      sp = sicramaOku(vec2((vKP.x + 0.85) / 1.70, (vKP.y - 0.48) / 0.95), 2.0, 0.0);
    }
    float spGuc = sp.a * smoothstep(0.04, 0.55, uKir) * smoothstep(1.68, 0.55, vKP.y);

    kirOran = clamp(max(camurYuk * 0.95, spGuc * 0.92), 0.0, 0.96);
    vec3 sonCamur = mix(camurRenk, sp.rgb * 0.95 + camurRenk * 0.25, step(camurYuk, spGuc));
    diffuseColor.rgb = mix(diffuseColor.rgb, sonCamur, kirOran);

    // 3) Kuru açık bej toz örtüsü
    tozOran = clamp(uToz * (0.28 + 0.72 * smoothstep(2.05, 0.28, vKP.y)) * (0.58 + 0.42 * n1), 0.0, 0.62);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.57, 0.45), tozOran * (1.0 - kirOran * 0.55));
  }
}
`;

function boyaKirBagla(mat, U) {
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + KIR_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + KIR_COLOR_FRAG)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.94, max(kirOran, tozOran * 0.65));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= (1.0 - clamp(kirOran * 0.95 + tozOran * 0.75, 0.0, 0.96));\n#endif');
  };
  mat.customProgramCacheKey = () => 'agrida-kesif-boya-v1';
}

function kesifAyrintiMalzemesi(uL, uSabit, U) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uL = uL; sh.uniforms.uSabit = uSabit;
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kanal;\nattribute vec2 pbr;\nvarying float vKanal;\nvarying vec2 vPbr;\nvarying vec3 vKP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKanal = kanal;\nvPbr = pbr;\nvKP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nuniform vec2 uSabit;\nvarying float vKanal;\nvarying vec2 vPbr;\n' + KIR_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + KIR_COLOR_FRAG)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }\nroughnessFactor = mix(roughnessFactor, 0.95, max(kirOran, tozOran * 0.6));\nmetalnessFactor *= (1.0 - kirOran * 0.85);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(floor(vKanal + 0.5)) - 1;
        float guc = 0.0;
        if (li >= 0) guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : li == 6 ? uL[6] : li == 7 ? uSabit.x : uSabit.y;
        totalEmissiveRadiance += diffuseColor.rgb * guc * (1.0 - kirOran * 0.35);
      }`);
  };
  mat.customProgramCacheKey = () => 'agrida-kesif-ayrinti-v1';
  return mat;
}

// ---------------------------------------------------------------------------------------------
// Tekerlek malzemesi: dönme + direksiyon + lastik_dis_* silindirik sırt dokusu + çamur/toz sıvaması
// ---------------------------------------------------------------------------------------------
function kesifTekerMalzemesi(uTek, U) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uTek = uTek;
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 pbr;
attribute float sabit;
uniform vec4 uTek[4];
varying vec2 vPbr;
varying vec3 vLP;
vec3 tekerDon(vec3 v, vec4 tk, bool nrm) {
  if (nrm) v.x /= tk.z; else v.x *= tk.z;
  if (sabit < 0.5) { float c = cos(tk.y), s = sin(tk.y); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
  if (tk.w < 0.0) v = vec3(-v.x, v.y, -v.z);
  float c2 = cos(tk.x), s2 = sin(tk.x);
  return vec3(c2 * v.x + s2 * v.z, v.y, -s2 * v.x + c2 * v.z);
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(tekerDon(objectNormal, uTek[gl_InstanceID], true));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;\ntransformed = tekerDon(transformed, uTek[gl_InstanceID], false);\nvPbr = pbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vPbr;
varying vec3 vLP;
uniform float uKir;
uniform float uToz;
uniform sampler2D uCamurDoku;
uniform sampler2D uLastikRenk;
uniform sampler2D uLastikNormal;
float tHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float tKir = 0.0;
      {
        float rYZ = length(vLP.yz);
        // Lastik sırtında (r > 0.345 ve kauçuk pbr) lastik_dis_renk + normal gölgelemesi
        if (vPbr.x > 0.88 && rYZ > 0.345) {
          float ang = atan(vLP.z, vLP.y);
          vec2 tuv = vec2(fract(ang * (3.0 / 6.2831853)), clamp(vLP.x / 0.29 + 0.5, 0.02, 0.98));
          vec3 td = texture2D(uLastikRenk, tuv).rgb;
          vec3 tn = texture2D(uLastikNormal, tuv).rgb * 2.0 - 1.0;
          float omuz = smoothstep(0.345, 0.372, rYZ);
          diffuseColor.rgb = mix(diffuseColor.rgb, td * (0.85 + 0.32 * tn.z + 0.18 * tn.y), omuz * 0.88);
        }
        if (uKir > 0.001 || uToz > 0.001) {
          float n = tHash(floor(vLP * 34.0)) * 0.55 + tHash(floor(vLP * 10.0) + 2.3) * 0.45;
          float jantMi = vPbr.x < 0.85 ? 0.68 : 1.0;
          tKir = clamp(smoothstep(0.95 - uKir * 1.15, 1.15 - uKir * 1.15, n + (rYZ > 0.34 ? 0.18 : 0.0)) * jantMi, 0.0, 0.93);
          vec3 mCol = texture2D(uCamurDoku, vec2(atan(vLP.z, vLP.y) * 0.5, vLP.x * 2.2)).rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb, mCol * (0.72 + 0.35 * n), tKir);
          float tz = clamp(uToz * 0.52 * jantMi * (0.5 + 0.5 * n), 0.0, 0.52);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.48, 0.38), tz * (1.0 - tKir * 0.5));
        }
      }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }\nroughnessFactor = mix(roughnessFactor, 0.95, tKir);\nmetalnessFactor *= (1.0 - tKir * 0.85);');
  };
  mat.customProgramCacheKey = () => 'agrida-kesif-teker-v1';
  return mat;
}

// ---------------------------------------------------------------------------------------------
// İri bloklu 3B çamur lastiği (R = 0.40, 285/75 R17) + siyah beadlock (boncuk kilitli) jant
// ---------------------------------------------------------------------------------------------
function kesifTekerYigini(L) {
  const y = new Yigin();
  const seg = L >= 2 ? 32 : 18;
  const W = 0.142;  // yarı genişlik (~285 mm kalın arazi lastiği)
  const RJ = 0.225; // 17" arazi jant yarıçapı (kalın yanak!)
  const RS = 0.387; // ana karkas sırt yarıçapı (3B diş blokları R = 0.402'ye çıkar)

  const torna = (prof, renk, m, s = seg) => {
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), s);
    g.rotateZ(Math.PI / 2);
    y.geo(g);
  };

  // 1) Ana lastik gövdesi (şişkin arazi yanağı)
  const lp = L >= 2
    ? [
      [RJ + 0.002, -W * 0.86], [0.265, -W * 0.98], [0.315, -W * 1.03], [0.358, -W * 0.98],
      [RS, -W * 0.82], [RS, W * 0.82],
      [0.358, W * 0.98], [0.315, W * 1.03], [0.265, W * 0.98], [RJ + 0.002, W * 0.86],
    ]
    : [[RJ + 0.002, -W * 0.86], [0.315, -W * 1.02], [RS, -W * 0.82], [RS, W * 0.82], [0.315, W * 1.02], [RJ + 0.002, W * 0.86]];
  torna(lp, LASTIK_R, M.LASTIK);

  // 2) Gerçek 3B çıkıntılı çamur diş blokları + yanak dişleri (sidewall biters)
  const disSay = L >= 2 ? 22 : 14;
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1);
  const M4 = (px, py, pz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(px, py, pz), _q.setFromEuler(_e.set(rx, ry, rz)), _s);
  y.ayar('#1f2124', M.LASTIK);
  for (let i = 0; i < disSay; i++) {
    const a0 = (i / disSay) * Math.PI * 2;
    for (const [yan, ofs] of [[-1, 0], [1, 0.5]]) {
      const b = a0 + (ofs * Math.PI * 2) / disSay;
      const rDis = RS + 0.011;
      const mLug = M4(yan * 0.062, Math.cos(b) * rDis, Math.sin(b) * rDis, b, 0, 0)
        .multiply(M4(0, 0, 0, 0, yan * 0.34, 0));
      y.geo(new THREE.BoxGeometry(0.106, 0.024, 0.068), mLug);
      // Yanak dişleri (hem dış +X hem iç -X omuzda; mobilde yalnız dış omuzda)
      if (L >= 2 || yan > 0) {
        const rYan = 0.358;
        const mYan = M4(yan * (W * 0.94), Math.cos(b) * rYan, Math.sin(b) * rYan, b, 0, 0);
        y.geo(new THREE.BoxGeometry(0.028, 0.048, 0.052), mYan);
      }
    }
    // Orta sırt kilit blokları
    if (L >= 2 && i % 2 === 0) {
      const b = a0 + Math.PI / disSay;
      y.geo(new THREE.BoxGeometry(0.052, 0.021, 0.058), M4(0, Math.cos(b) * (RS + 0.009), Math.sin(b) * (RS + 0.009), b, 0.22, 0));
    }
  }

  // 3) Siyah boncuk kilitli (beadlock) arazi jantı (dış yüz +X)
  torna([[RJ - 0.005, -W * 0.86], [RJ - 0.005, W * 0.78]], JANT_SIYAH, M.JANT_KOYU, L >= 2 ? 24 : 14);
  // Derin çanaklı mat siyah jant gövdesi + 8 yuvarlak arazi penceresi
  y.ayar(JANT_SIYAH, M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(RJ - 0.012, RJ - 0.035, 0.032, L >= 2 ? 24 : 14).rotateZ(Math.PI / 2).translate(W * 0.56, 0, 0));
  y.ayar('#08090a', M.SIYAH);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    y.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.012, L >= 2 ? 10 : 6).rotateZ(Math.PI / 2).translate(W * 0.69, Math.cos(a) * 0.145, Math.sin(a) * 0.145));
  }
  // Beadlock sıkıştırma halkası (koyu saten çelik) + 16 adet beadlock cıvatası
  y.ayar(BEADLOCK_R, M.SATEN);
  const blDis = RJ + 0.006, blIc = RJ - 0.034;
  const halkaSh = new THREE.Shape();
  halkaSh.absarc(0, 0, blDis, 0, Math.PI * 2, false);
  const delik = new THREE.Path();
  delik.absarc(0, 0, blIc, 0, Math.PI * 2, true);
  halkaSh.holes.push(delik);
  const halkaG = new THREE.ExtrudeGeometry(halkaSh, { depth: 0.016, bevelEnabled: L >= 2, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: L >= 2 ? 24 : 12 });
  halkaG.rotateY(Math.PI / 2);
  halkaG.translate(W * 0.78, 0, 0);
  y.geo(halkaG);

  const civSay = L >= 2 ? 16 : 8;
  y.ayar(CIVATA_R, M.ALU);
  for (let i = 0; i < civSay; i++) {
    const a = (i / civSay) * Math.PI * 2, rc = (blDis + blIc) * 0.5;
    y.geo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6).rotateZ(Math.PI / 2).translate(W * 0.89, Math.cos(a) * rc, Math.sin(a) * rc));
  }
  // Ağır hizmet 4x4 serbest göbek kilidi (hub) + 6 bijon
  y.ayar('#1d1f23', M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(0.068, 0.075, 0.052, L >= 2 ? 16 : 10).rotateZ(Math.PI / 2).translate(W * 0.74, 0, 0));
  y.ayar('#b8541c', M.SATEN);
  y.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.016, 10).rotateZ(Math.PI / 2).translate(W * 0.94, 0, 0));
  y.ayar(CIVATA_R, M.KROM);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    y.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.018, 6).rotateZ(Math.PI / 2).translate(W * 0.78, Math.cos(a) * 0.050, Math.sin(a) * 0.050));
  }
  // İç fren diski + sabit kaliper
  y.ayar('#6d7177', M.DISK);
  y.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.022, L >= 2 ? 22 : 12).rotateZ(Math.PI / 2).translate(-0.02, 0, 0));
  y.s = 1;
  y.ayar('#3c3f45', M.KALIPER);
  y.yKutu(-0.018, 0.125, -0.085, 0.055, 0.072, 0.15, 0.016, 1);
  y.s = 0;
  return y;
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function kesifAraciOlustur({ mobil = false, renk = '#b5541c', plaka = '04 AG 404', plakaMalzemesi = null } = {}) {
  const L = mobil ? 1 : 2;
  const az = L < 2;
  const plakaMalz = typeof plakaMalzemesi === 'function' ? plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'kesif_araci';

  // Ortak kir/çamur/doku uniformları
  const U = {
    uKir: { value: 0 },
    uToz: { value: 0 },
    uCamurDoku: { value: YEDEK_CAMUR },
    uSicramaDoku: { value: YEDEK_SICRAMA },
    uLastikRenk: { value: YEDEK_LASTIK_R },
    uLastikNormal: { value: YEDEK_NORMAL },
  };

  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.4, 1.0) }; // halka DRL + ekran

  const boyaM = new THREE.MeshPhysicalMaterial({
    color: C(renk),
    metalness: 0.26,
    roughness: 0.34,
    clearcoat: 0.88,
    clearcoatRoughness: 0.06,
    normalScale: new THREE.Vector2(0.16, 0.16),
  });
  boyaKirBagla(boyaM, U);

  const ayrM = kesifAyrintiMalzemesi(lamba.uL, uSabit, U);

  const uCamIc = { value: 1.0 }; // icGorunum(true) olduğunda cam saydamlaşır
  const camM = new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, opacity: 1.0, roughness: 0.03, metalness: 0.0,
    depthWrite: false, side: THREE.DoubleSide,
  });
  camM.userData.outlineParameters = { visible: false };
  camM.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uCamIc = uCamIc;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCamIc;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= mix(uCamIc, 1.0, step(0.88, diffuseColor.a));');
  };
  camM.customProgramCacheKey = () => 'agrida-kesif-cam-v1';

  // Dış CC0 dokuları eşzamansız bağla (geldiğinde gölgelendirici yeniden derlenmeden devreye girer)
  doku('camur_renk').then((t) => { if (t) U.uCamurDoku.value = t; });
  doku('camur_sicrama.png', { tekrar: false }).then((t) => { if (t) U.uSicramaDoku.value = t; });
  doku('lastik_dis_renk').then((t) => { if (t) U.uLastikRenk.value = t; });
  doku('lastik_dis_normal', { renk: false }).then((t) => { if (t) U.uLastikNormal.value = t; });
  if (!mobil) {
    doku('boya_pul_normal', { renk: false }).then((t) => {
      if (t) { t.repeat.set(14, 14); boyaM.normalMap = t; boyaM.needsUpdate = true; }
    });
  }

  const boya = new Yigin(), ayr = new Yigin(), cam = [], ic = new Yigin();
  ayr.ince = ic.ince = !az;
  boya.ayar('#ffffff', [0, 0]);
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });

  // ============================ 1) ANA GÖVDE LOFT ============================
  const Nt = az ? 4 : 8, Ns = az ? 4 : 7, Nl = az ? 5 : 11;
  const yari = Nt + Ns + Nl, sutun = 2 * yari + 1;
  const satirlar = [];
  const capSay = az ? 4 : 9;
  for (let i = 0; i < capSay; i++) {
    const f = (1 - i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'on', k: kuvvet(Math.cos(f), 2 / M_ON), z: Z_ON_KAP + RC_ON * kuvvet(Math.sin(f), 2 / M_ON) });
  }
  {
    const zs = [];
    let z = Z_ON_KAP;
    const carpan = az ? 2.1 : 1.0;
    const adim = (zz) => (Math.min(Math.abs(zz - AKS), Math.abs(zz + AKS)) < 0.56 ? 0.052 : 0.09) * carpan;
    while (z > Z_ARKA_KAP + 1e-6) { zs.push(z); z -= adim(z); }
    zs.push(Z_ARKA_KAP);
    for (const tam of [Z_CAM_ON, Z_CAM_ARKA]) {
      let en = 0; for (let i = 1; i < zs.length; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      zs[en] = tam;
    }
    for (const zz of zs) satirlar.push({ kap: null, k: 1, z: zz });
  }
  for (let i = 1; i <= capSay; i++) {
    const f = (i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'arka', k: kuvvet(Math.cos(f), 2 / M_ARKA), z: Z_ARKA_KAP - RC_ARKA * kuvvet(Math.sin(f), 2 / M_ARKA) });
  }
  const satir = satirlar.length;
  const kOn = kesit(Z_ON_KAP), kArka = kesit(Z_ARKA_KAP);
  const pos = new Float32Array(satir * sutun * 3);
  const itildi = new Int8Array(satir * sutun);
  const kesitNoktasi = (k, j) => {
    const sol = j <= yari, jj = sol ? j : sutun - 1 - j;
    const p = jj <= Nt ? ustN(k, 1 - jj / Nt) : jj <= Nt + Ns ? yanN(k, 1 - (jj - Nt) / Ns) : altN(k, 1 - (jj - Nt - Ns) / Nl);
    return [sol ? p[0] : -p[0], p[1]];
  };
  const kemerUygun = (j) => {
    const jj = j <= yari ? j : sutun - 1 - j;
    if (jj < Nt || jj > yari) return false;
    if (jj <= Nt + Ns) return jj > Nt;
    return 1 - (jj - Nt - Ns) / Nl >= 0.16;
  };
  for (let i = 0; i < satir; i++) {
    const s = satirlar[i];
    const k = s.kap === 'on' ? kOn : s.kap === 'arka' ? kArka : kesit(s.z);
    const ym = s.kap === 'on' ? YM_ON : YM_ARKA;
    for (let j = 0; j < sutun; j++) {
      let [x, y] = kesitNoktasi(k, j), z = s.z;
      if (s.kap) { x *= s.k; y = ym + (y - ym) * s.k; }
      else if (kemerUygun(j)) {
        for (const km of KEMER) {
          const dz = z - km.zw, dy = y - R;
          if (dz * dz + dy * dy < km.r * km.r) {
            if (dy >= 0) { const Lr = Math.hypot(dz, dy) || 1e-6; z = km.zw + dz / Lr * km.r; y = R + dy / Lr * km.r; itildi[i * sutun + j] = 2; }
            else { const sg = dz >= 0 ? 1 : -1; z = km.zw + sg * Math.sqrt(km.r * km.r - dy * dy); itildi[i * sutun + j] = sg; }
          }
        }
      }
      const o = (i * sutun + j) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    }
  }
  const hucreler = [], govdeTris = [];
  for (let i = 0; i < satir - 1; i++) {
    const zm = (satirlar[i].z + satirlar[i + 1].z) * 0.5;
    const kabinde = !satirlar[i].kap && !satirlar[i + 1].kap && zm < Z_CAM_ON && zm > Z_CAM_ARKA;
    for (let j = 0; j < sutun - 1; j++) {
      if (kabinde && (j < Nt || j >= sutun - 1 - Nt)) continue;
      const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
      const f = vv.map((q) => itildi[q]);
      if (f.includes(1) && f.includes(-1)) continue;
      if (f.every((q) => q !== 0)) {
        let en = 0;
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) en = Math.max(en, Math.hypot(pos[vv[a] * 3 + 1] - pos[vv[b] * 3 + 1], pos[vv[a] * 3 + 2] - pos[vv[b] * 3 + 2]));
        if (en > (az ? 0.22 : 0.10)) continue;
      }
      hucreler.push([i, j]);
    }
  }
  let ters = false;
  {
    const nT = izgaraNormal(pos, satir, sutun, hucreler, false);
    if (nT[(Math.floor(satir / 2) * sutun + Nt + Ns) * 3] < 0) ters = true;
  }
  const nor = izgaraNormal(pos, satir, sutun, hucreler, ters);
  for (let i = 0; i < satir; i++) {
    const a = i * sutun * 3, b = (i * sutun + sutun - 1) * 3;
    const ny = (nor[a + 1] + nor[b + 1]) * 0.5, nz = (nor[a + 2] + nor[b + 2]) * 0.5, Ln = Math.hypot(ny, nz) || 1;
    nor[a] = nor[b] = 0; nor[a + 1] = nor[b + 1] = ny / Ln; nor[a + 2] = nor[b + 2] = nz / Ln;
  }
  for (const [i, nz] of [[0, 1], [satir - 1, -1]]) for (let j = 0; j < sutun; j++) { const o = (i * sutun + j) * 3; nor[o] = 0; nor[o + 1] = 0; nor[o + 2] = nz; }
  for (const [i, j] of hucreler) {
    const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
    let ym = 0; for (const q of vv) ym += pos[q * 3 + 1]; ym /= 4;
    const s = satirlar[i], zz = s.z;
    const esik = s.kap === 'on' || zz > 1.92 ? 0.54 : s.kap === 'arka' || zz < -1.92 ? 0.58 : PR.ybot(Math.max(Z_ARKA_KAP, Math.min(Z_ON_KAP, zz))) + 0.08;
    if (ym < esik) { ayr.ayar(PLASTIK_SIYAH, M.DOKULU); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
    else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.35, Z_ON_KAP + RC_ON);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.35, Z_ARKA_KAP - RC_ARKA);

  // Yardımcı yüzey örnekleyicileri
  const yanYuzey = (z, y, sag = false) => {
    const e = 0.01, x0 = yanNokta(z, y), xz = yanNokta(z + e, y), xy = yanNokta(z, y + e);
    const t1 = [xz - x0, 0, e], t2 = [xy - x0, e, 0];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    if (n[0] < 0) n = n.map((q) => -q);
    const Ln = Math.hypot(...n) || 1; n = n.map((q) => q / Ln);
    return sag ? { p: [-x0, y, z], n: [-n[0], n[1], n[2]] } : { p: [x0, y, z], n };
  };
  const ustYuzey = (z, x) => {
    const e = 0.01, y0 = ustNokta(z, Math.abs(x)), yz = ustNokta(z + e, Math.abs(x)), yx = ustNokta(z, Math.abs(x) + e);
    const sx = Math.sign(x) || 1;
    let n = [-(yx - y0) / e * sx, 1, -(yz - y0) / e];
    const Ln = Math.hypot(...n) || 1; n = n.map((q) => q / Ln);
    return { p: [x, y0, z], n };
  };
  const yolYan = (y, yol, carpan, gen, ofs, kal = 0) => {
    for (const sag of [false, true]) {
      const P = [], N = [];
      for (let q = 0; q < yol.length - 1; q++) {
        const [za, ya] = yol[q], [zb, yb] = yol[q + 1];
        const n = Math.max(1, Math.round(Math.hypot(zb - za, yb - ya) / 0.045 * carpan));
        for (let u = (q === 0 ? 0 : 1); u <= n; u++) { const r = yanYuzey(za + (zb - za) * u / n, ya + (yb - ya) * u / n, sag); P.push(r.p); N.push(r.n); }
      }
      y.serit(P, N, gen, ofs, kal);
    }
  };

  // Tekerlek davlumbaz iç astarları + motor/bagaj iç bölmeleri
  for (const km of KEMER) {
    const n = az ? 12 : 22;
    for (const s of [1, -1]) {
      const P = [], O = [s * km.xi, 0.26, km.zw];
      ayr.ayar('#0b0c0d', M.DOKULU);
      for (let i = 0; i <= n; i++) {
        const a = -1.42 + (i / n) * 2.84;
        const z = km.zw + Math.sin(a) * (km.r - 0.004), yy = R + Math.cos(a) * (km.r - 0.004);
        const xd = Math.max(km.xi + 0.02, yanNokta(Math.max(Z_ARKA_KAP, Math.min(Z_ON_KAP, z)), Math.max(yy, 0.34)) + 0.01);
        P.push({ z, y: yy, xd, nz: -Math.sin(a), ny: -Math.cos(a) });
      }
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1];
        const n0 = [0, a.ny, a.nz], n1 = [0, b.ny, b.nz];
        const A0 = [s * km.xi, a.y, a.z], A1 = [s * a.xd, a.y, a.z], B0 = [s * km.xi, b.y, b.z], B1 = [s * b.xd, b.y, b.z];
        if (s > 0) { ayr.ucgen(A0, A1, B1, n0, n0, n1); ayr.ucgen(A0, B1, B0, n0, n1, n1); ayr.ucgen(O, A0, B0, [1, 0, 0]); }
        else { ayr.ucgen(A0, B1, A1, n0, n1, n0); ayr.ucgen(A0, B0, B1, n0, n1, n1); ayr.ucgen(O, B0, A0, [-1, 0, 0]); }
      }
    }
  }
  {
    ayr.ayar('#090a0b', M.SIYAH);
    const kf = kesit(Z_CAM_ON + 0.02), kr = kesit(Z_CAM_ARKA - 0.02);
    ayr.dortgen([-kf.xb + 0.02, 0.28, Z_CAM_ON + 0.02], [kf.xb - 0.02, 0.28, Z_CAM_ON + 0.02], [kf.xb - 0.02, kf.yb, Z_CAM_ON + 0.02], [-kf.xb + 0.02, kf.yb, Z_CAM_ON + 0.02], [0, 0, 1]);
    ayr.dortgen([-kf.xb + 0.02, 0.28, Z_CAM_ON + 0.02], [-kf.xb + 0.02, kf.yb, Z_CAM_ON + 0.02], [kf.xb - 0.02, kf.yb, Z_CAM_ON + 0.02], [kf.xb - 0.02, 0.28, Z_CAM_ON + 0.02], [0, 0, -1]);
    ayr.ayar('#222427', M.PLASTIK);
    ayr.dortgen([-kr.xb + 0.02, 0.42, Z_CAM_ARKA - 0.02], [kr.xb - 0.02, 0.42, Z_CAM_ARKA - 0.02], [kr.xb - 0.02, kr.yb, Z_CAM_ARKA - 0.02], [-kr.xb + 0.02, kr.yb, Z_CAM_ARKA - 0.02], [0, 0, 1]);
  }

  // ============================ 2) KABİN VE 5 KAPI CAM EVİ ============================
  {
    const zs = [];
    const adim = az ? 0.14 : 0.05;
    for (let z = Z_CAM_ON; z > Z_CAM_ARKA + 1e-6; z -= adim) zs.push(z);
    zs.push(Z_CAM_ARKA);
    const isaretler = [Z_CAM_UST, Z_ARKA_CAM_UST];
    for (const b of BOLMELER) isaretler.push(b.z + b.w / 2, b.z - b.w / 2);
    for (const tam of isaretler) {
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < adim * 0.32) zs[en] = tam; else zs.push(tam);
    }
    zs.sort((a, b) => b - a);

    const BS = az ? [1, 2, 1, 2, 4] : [1, 5, 1, 3, 8];
    const yh = BS.reduce((a, b) => a + b, 0), ks = 2 * yh + 1, Rz = zs.length;
    const kp = new Float32Array(Rz * ks * 3), bantSinir = [];
    for (let i = 0; i < Rz; i++) {
      const z = zs[i], k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), beta = kabinBeta(z);
      const f = (t) => kabinN(k, ycl, ag, beta, t);
      const tY = (yh0) => { let lo = 0, hi = 1; if (f(1)[1] <= yh0) return 1; for (let q = 0; q < 22; q++) { const m = (lo + hi) / 2; if (f(m)[1] < yh0) lo = m; else hi = m; } return (lo + hi) / 2; };
      const tX = (xh) => { let lo = 0, hi = 1; if (f(0)[0] <= xh) return 0; for (let q = 0; q < 22; q++) { const m = (lo + hi) / 2; if (f(m)[0] > xh) lo = m; else hi = m; } return (lo + hi) / 2; };
      const xt3 = PR.xt3(z);
      const yA = f(tX(xt3 + 0.025))[1], yTav = ycl - 0.068;
      const yW = yumusakMin(yA, yTav, 0.016);
      const y1 = k.yb + 0.022;
      const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.014, y1)), t3 = Math.max(t2c, tX(xt3));
      const sinir = [0, t1, t2, t2c, t3, 1];
      bantSinir.push(sinir);
      const tler = [];
      for (let b = 0; b < 5; b++) for (let q = 0; q < BS[b]; q++) tler.push(sinir[b] + (sinir[b + 1] - sinir[b]) * (q / BS[b]));
      tler.push(1);
      for (let j = 0; j < ks; j++) {
        const sol = j <= yh, jj = sol ? j : ks - 1 - j, p = f(tler[jj]), o = (i * ks + j) * 3;
        kp[o] = sol ? p[0] : -p[0]; kp[o + 1] = p[1]; kp[o + 2] = z;
      }
    }
    const bantOf = (j) => { const jj = j < yh ? j : ks - 2 - j; let s = 0; for (let b = 0; b < 5; b++) { if (jj < s + BS[b]) return b; s += BS[b]; } return 4; };
    const ustIlk = BS[0] + BS[1] + BS[2] + BS[3];
    const kh = [];
    for (let i = 0; i < Rz - 1; i++) for (let j = 0; j < ks - 1; j++) kh.push([i, j]);
    let kters = false;
    if (izgaraNormal(kp, Rz, ks, kh, false)[(Math.floor(Rz / 2) * ks + 3) * 3] < 0) kters = true;
    const kn = izgaraNormal(kp, Rz, ks, kh, kters);
    for (let i = 0; i < Rz; i++) { const a = (i * ks + yh) * 3; kn[a] = 0; const Ln = Math.hypot(kn[a + 1], kn[a + 2]) || 1; kn[a + 1] /= Ln; kn[a + 2] /= Ln; }

    const CAM_ON = [0.07, 0.09, 0.10, 0.26], CAM_YAN = [0.05, 0.065, 0.07, 0.40], CAM_KOYU = [0.03, 0.04, 0.045, 0.58];
    const CAM_ARKA = [0.035, 0.045, 0.05, 0.54], FRIT = [0.012, 0.013, 0.015, 0.95];
    const camHucre = (i, j, rgba) => {
      const v = [i * ks + j, i * ks + j + 1, (i + 1) * ks + j, (i + 1) * ks + j + 1];
      const P = v.map((q) => [kp[q * 3], kp[q * 3 + 1], kp[q * 3 + 2]]), N = v.map((q) => [kn[q * 3], kn[q * 3 + 1], kn[q * 3 + 2]]);
      const tri = kters ? [[0, 3, 2], [0, 1, 3]] : [[0, 2, 3], [0, 3, 1]];
      for (const t of tri) for (const q of t) camEkle(P[q], N[q], rgba);
    };
    for (const [i, j] of kh) {
      const b = bantOf(j), zm = (zs[i] + zs[i + 1]) * 0.5;
      const sinA = bantSinir[i], sinB = bantSinir[i + 1];
      if ((sinA[b + 1] - sinA[b]) < 1e-5 && (sinB[b + 1] - sinB[b]) < 1e-5) continue;
      const jj = j < yh ? j : ks - 2 - j;
      let tur = 'tavan_boya';
      if (b === 0) tur = 'bel';
      else if (b === 2) tur = 'cerceve';
      else if (b === 1) {
        if (BOLMELER.some((q) => zm < q.z + q.w / 2 && zm > q.z - q.w / 2) || zm < Z_ARKA_CAM_UST + 0.04) tur = 'direk';
        else tur = zm > BOLMELER[0].z ? 'cam_yan' : 'cam_yan_arka';
      } else if (b === 4) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_ARKA_CAM_UST) tur = 'tavan_boya';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on' || tur === 'cam_arka') {
        const on = tur === 'cam_on';
        const kenar = (!on && jj === ustIlk) || (on ? (zs[i] > Z_CAM_ON - 0.045 || zs[i + 1] < Z_CAM_UST + 0.035) : (zs[i] > Z_ARKA_CAM_UST - 0.03 || zs[i + 1] < Z_CAM_ARKA + 0.04));
        camHucre(i, j, !az && kenar ? FRIT : on ? CAM_ON : CAM_ARKA);
      } else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_yan_arka') camHucre(i, j, CAM_KOYU);
      else if (tur === 'tavan_boya') hucreYaz(boya, kp, kn, ks, i, j, kters); // gövde rengi tavan ve A/D direk rayları
      else if (tur === 'direk') { ayr.ayar(SIYAH_R, M.SATEN); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
      else { ayr.ayar(PLASTIK_SIYAH, M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }

      if (!tur.startsWith('cam')) { ic.ayar(b === 4 ? TAVAN_IC : DIREK_IC, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.014, true); }
    }

    // Ön cam tabanı havalandırma ızgarası + çift silecek
    const Pw = [], Nw = [], nw = az ? 8 : 18;
    for (let q = 0; q <= nw; q++) { const r = ustYuzey(Z_CAM_ON + 0.03, -0.76 + 1.52 * q / nw); Pw.push(r.p); Nw.push(r.n); }
    ayr.ayar('#0e1012', M.DOKULU); ayr.serit(Pw, Nw, 0.075, 0.003);
    ayr.ayar('#15171a', M.SIYAH);
    for (const [x0, x1] of [[0.60, 0.02], [-0.06, -0.64]]) {
      const a = ustYuzey(Z_CAM_ON + 0.02, x0), b = ustYuzey(Z_CAM_ON + 0.03, x1);
      ayr.boru([a.p[0], a.p[1] + 0.016, a.p[2] - 0.01], [b.p[0], b.p[1] + 0.024, b.p[2] - 0.03], 0.007, 5);
    }
  }

  // ============================ 3) KAPAKLI KAPUT, 5 KAPI, DODİKLER, KAYA KORUMASI ============================
  // Kapaklı (clamshell) kaput kabartması, yan birleşim derzleri, kaput üstü havalandırma panjuru ve yan tutamaklar
  {
    const mKaput = new THREE.Matrix4().makeRotationX(0.052).setPosition(0, 1.236, 1.50);
    boya.yKutu(0, 0, 0, 1.02, 0.052, 1.00, 0.022, az ? 1 : 2, mKaput);
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(0, 1.272, 1.12, 0.60, 0.016, 0.15, 0.006, 1); // kaput arka havalandırma ızgarası
    for (const s of [1, -1]) {
      // Kapaklı kaput yan derzi + sağlam dış kaput mandalı
      const P = [], N = [], n = az ? 8 : 16;
      for (let q = 0; q <= n; q++) { const z = Z_CAM_ON + 0.04 + (2.06 - Z_CAM_ON) * (q / n); const r = ustYuzey(z, s * (kesit(z).xb - 0.02)); P.push(r.p); N.push(r.n); }
      ayr.ayar('#07080a', M.SIYAH); ayr.serit(P, N, 0.005, 0.0014);
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.yKutu(s * 0.835, 1.18, 1.92, 0.045, 0.075, 0.045, 0.008, 1);
    }

    // 5 kapı derz çizgileri ve eldivenle tutulabilir sağlam siyah çekme kolları + yan dikiz aynaları
    const c = az ? 0.6 : 1.0;
    ayr.ayar('#07080a', M.SIYAH);
    yolYan(ayr, [[0.86, 1.21], [0.86, 0.42]], c, 0.005, 0.0014);     // ön kapı ön derzi
    yolYan(ayr, [[-0.08, 1.22], [-0.08, 0.40]], c, 0.005, 0.0014);   // B direği (ön / arka kapı arası)
    yolYan(ayr, [[-1.02, 1.23], [-1.02, 0.88]], c, 0.005, 0.0014);   // arka kapı arka derzi
    yolYan(ayr, [[0.86, 0.40], [-1.02, 0.40]], c, 0.005, 0.0014);    // eşik derzi
    for (const zk of [0.12, -0.82]) {
      for (const s of [1, -1]) {
        const r = yanYuzey(zk, 1.11, s < 0);
        ayr.ayar('#0a0b0d', M.SIYAH);
        ayr.yKutu(r.p[0] + s * 0.006, 1.11, zk, 0.02, 0.048, 0.17, 0.006, 1);
        ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
        ayr.yKutu(r.p[0] + s * 0.024, 1.11, zk, 0.028, 0.036, 0.16, 0.008, 1);
      }
    }
    // Karemsi dik arazi yan aynaları (çift kollu)
    for (const s of [1, -1]) {
      const zA = 0.72, r = yanYuzey(zA, 1.24, s < 0);
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.yKutu(r.p[0] + s * 0.015, 1.25, zA, 0.04, 0.09, 0.09, 0.008, 1);
      ayr.boru([r.p[0] + s * 0.01, 1.27, zA + 0.02], [r.p[0] + s * 0.13, 1.30, zA - 0.01], 0.013, 6);
      ayr.boru([r.p[0] + s * 0.01, 1.22, zA + 0.02], [r.p[0] + s * 0.13, 1.24, zA - 0.01], 0.013, 6);
      ayr.yKutu(r.p[0] + s * 0.16, 1.31, zA - 0.015, 0.13, 0.20, 0.08, 0.02, az ? 1 : 2);
      ayr.ayar('#9aa6b2', M.KROM);
      ayr.yKutu(r.p[0] + s * 0.16, 1.31, zA - 0.056, 0.11, 0.17, 0.008, 0.003, 1);
    }
  }

  // Geniş cıvatalı siyah çamurluk dodikleri + paçalıklar + marşpiyel ve kaya koruma barları (rock sliders)
  for (const s of [1, -1]) {
    for (const zc of [AKS, -AKS]) {
      const sh = new THREE.Shape(), rIc = 0.475, rDis = 0.595, a0 = 0.10, a1 = Math.PI - 0.10;
      // Yamuk-yuvarlak arazi dodiği
      const segD = az ? 10 : 18;
      for (let i = 0; i <= segD; i++) {
        const a = a0 + (a1 - a0) * (i / segD);
        // Üst düzlüğü biraz belirginleştirilmiş özgün kemer
        const duz = 1.0 - 0.055 * Math.pow(Math.sin(a), 4);
        const px = Math.cos(a) * rDis, py = Math.sin(a) * rDis * duz;
        if (i === 0) sh.moveTo(px, py); else sh.lineTo(px, py);
      }
      for (let i = segD; i >= 0; i--) {
        const a = a0 + (a1 - a0) * (i / segD);
        sh.lineTo(Math.cos(a) * rIc, Math.sin(a) * rIc);
      }
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.135, bevelEnabled: !az, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 1 });
      g.rotateY(-Math.PI / 2); // şekil +X -> +Z, uzatma -X yönünde
      g.translate(s > 0 ? 0.985 : -0.850, R, zc);
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.geo(g);

      // Dodik üstü paslanmaz çelik gömme cıvatalar
      if (!az) {
        ayr.ayar(CIVATA_R, M.ALU);
        for (let i = 1; i < 8; i++) {
          const a = a0 + 0.12 + (a1 - a0 - 0.24) * (i / 8);
          const duz = 1.0 - 0.055 * Math.pow(Math.sin(a), 4);
          const cz = zc + Math.cos(a) * 0.555, cy = R + Math.sin(a) * 0.555 * duz;
          ayr.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6).rotateZ(Math.PI / 2).translate(s * 0.988, cy, cz));
        }
      }
      // Esnek kauçuk çamurluk lastiği / paçalık (mud flap)
      ayr.ayar('#101113', M.LASTIK);
      ayr.kutu(s * 0.68, s * 0.97, 0.17, 0.44, zc - 0.59, zc - 0.565);
    }

    // Siyah marşpiyel kaplaması + çelik kaya koruma boruları (rock sliders)
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(s * 0.90, 0.34, 0.0, 0.09, 0.11, 2.02, 0.015, 1);
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.boru([s * 0.96, 0.275, 0.96], [s * 0.96, 0.275, -0.96], 0.026, az ? 6 : 10);
    ayr.boru([s * 1.015, 0.285, 0.86], [s * 1.015, 0.285, -0.86], 0.022, az ? 6 : 10);
    for (const zb of [0.86, 0.0, -0.86]) {
      ayr.boru([s * 0.88, 0.28, zb], [s * 1.015, 0.285, zb], 0.020, 6);
    }
    // Kaymaz delikli basamak üst sacı
    ayr.ayar('#2e3136', M.ALU_MAT);
    ayr.kutu(s * 0.93, s * 1.02, 0.304, 0.314, -0.82, 0.82);
  }

  // ============================ 4) ÖN YÜZ: DÜZ IZGARA, YUVARLAK LED FARLAR, VİNÇLİ TAMPON ============================
  {
    const zOn = onYuz.z(0, 0.96) - 0.016;
    // Mat siyah dik ön ızgara çerçevesi (amblemsiz, yazısız, özgün 3 çift yatay çıtalı, gövdeye tam gömülü)
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(0, 0.965, zOn, 1.46, 0.34, 0.08, 0.042, az ? 1 : 2);
    // Koyu iç petek zemini
    ayr.ayar('#070809', M.SIYAH);
    ayr.kutu(-0.44, 0.44, 0.825, 1.105, zOn + 0.015, zOn + 0.042);
    // Yatay saten-antrasit ızgara çıtaları
    ayr.ayar('#383c42', M.SATEN);
    for (const yy of [1.055, 0.965, 0.875]) {
      ayr.yKutu(0, yy, zOn + 0.046, 0.86, 0.034, 0.024, 0.008, 1);
    }
    // Dikey iç destek bölmeleri
    ayr.ayar('#16181b', M.SIYAH);
    for (const xx of [-0.23, 0, 0.23]) ayr.kutu(xx - 0.012, xx + 0.012, 0.825, 1.105, zOn + 0.028, zOn + 0.044);

    // Yuvarlak LED farlar (derin siyah yuva + tam halka DRL + çift mercekli LED projektör) + kehribar sinyal
    for (const s of [1, -1]) {
      const fx = s * 0.575, fy = 0.975, fz = zOn + 0.038;
      ayr.ayar('#090a0c', M.PARLAK_SIYAH);
      ayr.geo(new THREE.CylinderGeometry(0.118, 0.112, 0.036, az ? 14 : 24).rotateX(Math.PI / 2).translate(fx, fy, fz));
      ayr.ayar('#cfd6de', M.REFLEKTOR);
      ayr.geo(new THREE.CylinderGeometry(0.096, 0.088, 0.018, az ? 14 : 24).rotateX(Math.PI / 2).translate(fx, fy, fz + 0.012));
      // Yuvarlak LED gündüz halkası (DRL)
      ayr.ayar('#f4f7ff', M.LED, K.GUNDUZ);
      ayr.geo(new THREE.TorusGeometry(0.102, 0.009, 6, az ? 16 : 28).translate(fx, fy, fz + 0.022));
      // Ana LED far merceği (üst ve alt projektör)
      ayr.ayar('#fff9eb', M.LED, K.FAR);
      ayr.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.016, az ? 12 : 20).rotateX(Math.PI / 2).translate(fx, fy + 0.012, fz + 0.018));
      ayr.yKutu(fx, fy - 0.036, fz + 0.020, 0.095, 0.022, 0.012, 0.005, 1);
      // Dış yan sinyal lambası (kehribar LED)
      ayr.ayar('#ff981a', M.LED, s > 0 ? K.SOL : K.SAG);
      ayr.yKutu(s * 0.745, 0.855, fz + 0.016, 0.075, 0.028, 0.02, 0.006, 1);
    }

    // Çelik vinçli ön tampon + alçak A-koruma barı + vinç + kanca + kırmızı çeki halkaları + karter koruması
    const zTam = 2.29;
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.yKutu(0, 0.62, zTam, 1.32, 0.24, 0.26, 0.025, az ? 1 : 2); // orta vinç beşigi
    for (const s of [1, -1]) {
      // Yaklaşma açısı yüksek yan çelik tampon kanatları
      const mK = new THREE.Matrix4().makeRotationY(-s * 0.22).setPosition(s * 0.78, 0.65, zTam - 0.07);
      ayr.ayar(CELIK_R, M.SATEN);
      ayr.yKutu(0, 0, 0, 0.42, 0.21, 0.22, 0.022, 1, mK);
      // Gömme sis farı
      ayr.ayar('#fff3d6', M.LED, K.FAR);
      ayr.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 12).rotateX(Math.PI / 2), mK.clone().multiply(new THREE.Matrix4().makeTranslation(0.02 * s, 0, 0.105)));
      // Kırmızı dövme çelik çeki halkaları (D-shackle)
      ayr.ayar(KOYU_CELIK, M.SATEN);
      ayr.yKutu(s * 0.46, 0.58, zTam + 0.13, 0.055, 0.075, 0.06, 0.01, 1);
      ayr.ayar(KIRMIZI_HALKA, M.SATEN);
      ayr.geo(new THREE.TorusGeometry(0.044, 0.013, 6, 14).rotateY(Math.PI / 2).translate(s * 0.46, 0.545, zTam + 0.165));
    }
    // Tampon üstü alçak çelik koruma barı (farları kapatmaz)
    ayr.ayar(KOYU_CELIK, M.SATEN);
    for (const s of [1, -1]) ayr.boru([s * 0.42, 0.73, zTam + 0.04], [s * 0.36, 0.94, zTam + 0.02], 0.026, 8);
    ayr.boru([0.36, 0.94, zTam + 0.02], [-0.36, 0.94, zTam + 0.02], 0.026, 8);

    // Elektrikli vinç tamburu + çelik halat + makaralı kılavuz + çelik kanca
    ayr.ayar('#2e3238', M.ALU_MAT);
    ayr.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.36, 12).rotateZ(Math.PI / 2).translate(0, 0.67, zTam + 0.04));
    ayr.ayar('#6f757d', M.ALU); // sarılı çelik halat dokusu
    ayr.geo(new THREE.CylinderGeometry(0.073, 0.073, 0.24, 14).rotateZ(Math.PI / 2).translate(0, 0.67, zTam + 0.04));
    ayr.ayar(ALU_KORUMA, M.ALU); // alüminyum kılavuz (hawse fairlead)
    ayr.yKutu(0, 0.64, zTam + 0.138, 0.24, 0.07, 0.026, 0.01, 1);
    ayr.ayar('#111214', M.SIYAH);
    ayr.kutu(-0.08, 0.08, 0.628, 0.652, zTam + 0.13, zTam + 0.154);
    // Çelik vinç kancası + turuncu çekme şeridi
    ayr.ayar('#d2d6dc', M.ALU);
    ayr.geo(new THREE.TorusGeometry(0.032, 0.010, 6, 12, Math.PI * 1.45).translate(0.02, 0.625, zTam + 0.175));
    ayr.ayar(KIRMIZI_HALKA, M.KUMAS);
    ayr.kutu(0.01, 0.055, 0.54, 0.61, zTam + 0.172, zTam + 0.182);

    // Alüminyum nervürlü ön karter koruması (skid plate)
    ayr.ayar(ALU_KORUMA, M.ALU_MAT);
    const skA = [-0.52, 0.50, zTam + 0.09], skB = [0.52, 0.50, zTam + 0.09], skC = [0.48, 0.30, 1.72], skD = [-0.48, 0.30, 1.72];
    ayr.dortgen(skA, skD, skC, skB);
    ayr.dortgen(skA, skB, skC, skD);
  }

  // ============================ 5) SAĞ ŞNORKEL + PLATFORM TAVAN BAGAJI ============================
  // Sağ ön direkte (-X = sağ yolcu tarafı) yüksek hava emiş şnorkeli
  {
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(-0.885, 1.19, 1.24, 0.08, 0.10, 0.34, 0.02, 1); // çamurluk yan emiş gövdesi
    ayr.boru([-0.905, 1.21, 1.09], [-0.885, 1.32, 0.94], 0.042, 8);
    ayr.boru([-0.885, 1.32, 0.94], [-0.795, 1.93, 0.38], 0.040, 8); // sağ A direği boyunca yükselen boru
    ayr.yKutu(-0.79, 1.985, 0.39, 0.11, 0.11, 0.17, 0.022, 1);       // ram hava emiş başlığı
    ayr.ayar('#070809', M.SIYAH);
    ayr.kutu(-0.835, -0.745, 1.945, 2.02, 0.47, 0.482);              // ön emiş ızgarası
  }

  // Tavanda alçak profilli platform bagaj: LED bar, 2 bidon (jerrycan), 2 turuncu kurtarma tahtası
  {
    const yR = 1.995, zR0 = 0.32, zR1 = -1.84, xR = 0.68;
    ayr.ayar(KOYU_CELIK, M.SATEN);
    // 6 bağlantı ayağı (her yanda 3 ayak)
    for (const s of [1, -1]) {
      for (const zf of [0.20, -0.76, -1.72]) {
        const yT = PR.ycl(zf) - 0.02;
        ayr.kutu(s * (xR - 0.03), s * (xR + 0.025), yT, yR, zf - 0.04, zf + 0.04);
      }
      // Yan platform rayları + üst korkuluk borusu
      ayr.yKutu(s * xR, yR, (zR0 + zR1) * 0.5, 0.045, 0.042, zR0 - zR1, 0.008, 1);
      ayr.boru([s * xR, yR + 0.055, zR0 - 0.08], [s * xR, yR + 0.055, zR1 + 0.06], 0.014, 6);
    }
    // Enine platform slat profilleri
    const slatSay = az ? 5 : 9;
    for (let i = 0; i < slatSay; i++) {
      const zs = zR1 + 0.08 + (zR0 - zR1 - 0.16) * (i / (slatSay - 1));
      ayr.yKutu(0, yR - 0.004, zs, xR * 2, 0.024, 0.065, 0.004, 1);
    }
    // Ön rüzgâr deflektörü + çok mercekli ince LED ışık barı
    ayr.dortgen([-xR, yR - 0.03, zR0 + 0.05], [xR, yR - 0.03, zR0 + 0.05], [xR - 0.04, yR + 0.045, zR0 - 0.03], [-xR + 0.04, yR + 0.045, zR0 - 0.03]);
    ayr.ayar('#0d0f12', M.PARLAK_SIYAH);
    ayr.yKutu(0, yR + 0.038, zR0 + 0.035, 1.08, 0.062, 0.065, 0.012, 1);
    ayr.ayar('#fffaf0', M.LED, K.FAR);
    ayr.kutu(-0.50, 0.50, yR + 0.020, yR + 0.056, zR0 + 0.064, zR0 + 0.072);

    // 2 adet keşif yakıt bidonu (jerrycan — sağ arka platform üstünde yatık/dik sabitlenmiş)
    for (let b = 0; b < 2; b++) {
      const bz = -1.12 - b * 0.40, bx = -0.36;
      ayr.ayar(BIDON_RENK, M.SATEN);
      ayr.yKutu(bx, yR + 0.11, bz, 0.34, 0.19, 0.32, 0.028, az ? 1 : 2);
      // Bidon X-kabartması + kırmızı kapak + siyah bağlama kayışı
      ayr.ayar('#2e3828', M.DOKULU);
      ayr.kutu(bx - 0.11, bx + 0.11, yR + 0.202, yR + 0.208, bz - 0.10, bz + 0.10);
      ayr.ayar(KIRMIZI_HALKA, M.PLASTIK);
      ayr.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 8).translate(bx + 0.11, yR + 0.21, bz + 0.10));
      ayr.ayar('#111214', M.KUMAS);
      ayr.kutu(bx - 0.18, bx + 0.18, yR + 0.01, yR + 0.212, bz - 0.022, bz + 0.022);
    }

    // 2 adet üst üste istifli turuncu kurtarma paleti (traction / recovery boards — sol platform üstünde)
    for (let k = 0; k < 2; k++) {
      const ky = yR + 0.028 + k * 0.034, kx = 0.34, kz = -0.82;
      ayr.ayar(TURUNCU_KURTARMA, M.PLASTIK);
      ayr.yKutu(kx, ky, kz, 0.33, 0.026, 1.16, 0.012, 1);
      if (!az && k === 1) {
        ayr.ayar('#b8470e', M.DOKULU);
        for (let t = -4; t <= 4; t++) ayr.kutu(kx - 0.12, kx + 0.12, ky + 0.013, ky + 0.020, kz + t * 0.11 - 0.015, kz + t * 0.11 + 0.015);
      }
    }
    ayr.ayar('#111214', M.KUMAS);
    for (const sz of [-0.48, -1.16]) ayr.kutu(0.16, 0.52, yR + 0.01, yR + 0.082, sz - 0.02, sz + 0.02);
  }

  // ============================ 6) ARKA KAPI, KILIFLI STEPNE, MERDİVEN, ANTEN, ŞASİ ============================
  {
    const zAr = arkaYuz.z(0, 0.95);
    // Dik arka bagaj kapısı derzi, sağ menteşeler, sol kapı kolu ve üçüncü stop lambası
    ayr.ayar('#07080a', M.SIYAH);
    ayr.kutu(-0.74, 0.74, 0.62, 0.63, zAr - 0.006, zAr + 0.004);
    for (const sx of [-0.74, 0.74]) ayr.kutu(sx - 0.004, sx + 0.004, 0.62, 1.25, zAr - 0.006, zAr + 0.004);
    // Ağır hizmet dış arka kapı menteşeleri (sağda) ve çekme kolu (solda)
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    for (const hy of [0.76, 1.14]) ayr.yKutu(-0.70, hy, zAr - 0.02, 0.12, 0.055, 0.04, 0.008, 1);
    ayr.yKutu(0.62, 1.06, zAr - 0.022, 0.15, 0.042, 0.042, 0.008, 1);
    // Tavan üstü üçüncü stop lambası
    ayr.ayar('#ff1e24', M.LED, K.STOP);
    ayr.yKutu(0, 1.905, Z_ARKA_CAM_UST - 0.05, 0.34, 0.026, 0.03, 0.006, 1);

    // Dik köşe LED stop kuleleri (stop + kehribar sinyal + beyaz geri vites + siyah koruma kafesi)
    for (const s of [1, -1]) {
      const lx = s * 0.825, lz = zAr - 0.012;
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.yKutu(lx, 0.96, lz, 0.12, 0.42, 0.045, 0.014, 1);
      ayr.ayar('#e61c24', M.LED, K.STOP);
      ayr.yKutu(lx, 1.07, lz - 0.018, 0.088, 0.15, 0.02, 0.008, 1);
      ayr.ayar('#ff981a', M.LED, s > 0 ? K.SOL : K.SAG);
      ayr.yKutu(lx, 0.93, lz - 0.018, 0.088, 0.075, 0.02, 0.006, 1);
      ayr.ayar('#f5f5f0', M.LED, K.GERI);
      ayr.yKutu(lx, 0.83, lz - 0.018, 0.088, 0.068, 0.02, 0.006, 1);
    }

    // Arka kapıda çelik yedek lastik taşıyıcısı + kılıflı tam boy yedek lastik (R = 0.40, x = -0.10)
    const sx = -0.10, sy = 1.04, sz = zAr - 0.165;
    ayr.ayar(KOYU_CELIK, M.SATEN);
    ayr.yKutu(sx, sy - 0.04, zAr - 0.025, 0.28, 0.24, 0.06, 0.012, 1);
    // Kılıflı yedek lastik: kapalı düz dış yüzlü (-Z yönünde) gergin mat antrasit vinil kılıf
    const kProf = [
      [0.0, -0.140], [0.355, -0.140], [0.392, -0.112], [0.404, -0.02],
      [0.404, 0.05], [0.390, 0.115], [0.335, 0.138], [0.14, 0.138],
    ].map(([r, z_]) => new THREE.Vector2(r, z_));
    ayr.ayar('#1b1d21', M.DERI);
    const stepneG = new THREE.LatheGeometry(kProf, az ? 20 : 32).rotateX(Math.PI / 2);
    stepneG.computeVertexNormals();
    stepneG.translate(sx, sy, sz);
    ayr.geo(stepneG);
    // Dış yüz düz kapak diski (-Z normaliyle tam kapalı) + kılıf dikiş fitili + amblemsiz orta rozet
    ayr.ayar('#1d2025', M.DERI);
    ayr.geo(new THREE.CircleGeometry(0.358, az ? 20 : 32).rotateY(Math.PI).translate(sx, sy, sz - 0.141));
    ayr.ayar('#2e333a', M.KUMAS);
    ayr.geo(new THREE.TorusGeometry(0.362, 0.008, 6, az ? 18 : 28).translate(sx, sy, sz - 0.136));
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.geo(new THREE.CylinderGeometry(0.105, 0.115, 0.016, az ? 14 : 22).rotateX(Math.PI / 2).translate(sx, sy, sz - 0.145));

    // Sol arkada tavana çıkan çelik keşif merdiveni (x = +0.54)
    const mx0 = 0.43, mx1 = 0.65, mz = zAr - 0.065;
    ayr.ayar(KOYU_CELIK, M.SATEN);
    for (const mx of [mx0, mx1]) {
      ayr.boru([mx, 0.72, mz], [mx, 1.88, mz + 0.09], 0.014, 6);
      ayr.boru([mx, 0.72, zAr], [mx, 0.72, mz], 0.014, 6);
      ayr.boru([mx, 1.88, Z_ARKA_CAM_UST], [mx, 1.88, mz + 0.09], 0.014, 6);
    }
    for (let r = 0; r < 5; r++) {
      const t = r / 4, ry = 0.78 + t * 1.04, rz = mz + t * 0.082;
      ayr.boru([mx0, ry, rz], [mx1, ry, rz], 0.011, 6);
    }

    // Sol arka köşede esnek yaylı keşif telsiz/CB anteni
    ayr.ayar(CELIK_R, M.ALU);
    ayr.yKutu(0.84, 1.24, zAr - 0.03, 0.05, 0.05, 0.06, 0.008, 1);
    ayr.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.065, 8).translate(0.85, 1.28, zAr - 0.045)); // yay
    ayr.ayar('#111214', M.SATEN);
    ayr.boru([0.85, 1.31, zAr - 0.045], [0.83, 2.26, zAr - 0.09], 0.0045, 5, 0.002);

    // Çelik arka tampon + kaymaz basamak + çeki demiri + kırmızı arka çeki halkaları + egzoz
    const zAT = -2.30;
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.yKutu(0, 0.54, zAT, 1.88, 0.20, 0.20, 0.024, az ? 1 : 2);
    ayr.ayar('#34383e', M.ALU_MAT);
    ayr.kutu(-0.66, 0.66, 0.638, 0.650, zAT - 0.08, zAT + 0.06);
    ayr.ayar(KOYU_CELIK, M.SATEN);
    ayr.yKutu(0, 0.44, zAT - 0.11, 0.09, 0.09, 0.16, 0.01, 1);
    ayr.ayar('#c4c8ce', M.KROM);
    ayr.geo(new THREE.SphereGeometry(0.034, 8, 6).translate(0, 0.50, zAT - 0.17));
    for (const s of [1, -1]) {
      ayr.ayar(KIRMIZI_HALKA, M.SATEN);
      ayr.geo(new THREE.TorusGeometry(0.040, 0.012, 6, 12).rotateY(Math.PI / 2).translate(s * 0.58, 0.50, zAT - 0.11));
    }
    ayr.ayar('#55595e', M.ALU_MAT);
    ayr.boru([-0.64, 0.37, -2.05], [-0.66, 0.35, zAT - 0.06], 0.032, 8);

    // Şasi altı: merdiven şasi kirişleri, sabit ön/arka aks boruları, diferansiyel karpuzları ve kardan mili
    ayr.ayar('#16181a', M.DOKULU);
    for (const s of [1, -1]) ayr.kutu(s * 0.42, s * 0.51, 0.34, 0.48, -2.18, 2.16);
    ayr.ayar('#1f2124', M.SATEN);
    for (const zc of [AKS, -AKS]) {
      ayr.boru([-0.72, R, zc], [0.72, R, zc], 0.044, 8);
      ayr.geo(new THREE.SphereGeometry(0.135, 10, 8).translate(zc > 0 ? -0.16 : 0.0, R, zc + (zc > 0 ? -0.04 : 0.04)));
    }
    ayr.boru([0, 0.38, -AKS + 0.12], [0, 0.38, AKS - 0.12], 0.034, 6);
  }

  // ============================ 7) PLAKALAR (ÖN VE SOL ARKA TAMPON) ============================
  const plakaYerleri = [
    { x: 0.0, y: 0.525, z: 2.425, arka: false },
    { x: 0.54, y: 0.555, z: -2.406, arka: true },
  ];
  ayr.ayar('#0b0c0e', M.SIYAH);
  for (const pl of plakaYerleri) {
    const dz = pl.arka ? -1 : 1;
    ayr.kutu(pl.x - 0.26, pl.x + 0.26, pl.y - 0.06, pl.y + 0.06, Math.min(pl.z - dz * 0.025, pl.z), Math.max(pl.z - dz * 0.025, pl.z));
  }
  ayr.ayar('#fff6e0', M.LED, K.PLAKA);
  ayr.kutu(0.46, 0.62, 0.618, 0.626, -2.416, -2.398);
  const plakaGeo = (() => {
    const P = [], N = [], Uv = [];
    for (const { x, y, z, arka } of plakaYerleri) {
      const hw = 0.245, hh = 0.054;
      const a = arka ? [x + hw, y - hh, z] : [x - hw, y - hh, z], b = arka ? [x - hw, y - hh, z] : [x + hw, y - hh, z];
      const c = arka ? [x - hw, y + hh, z] : [x + hw, y + hh, z], d = arka ? [x + hw, y + hh, z] : [x - hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1);
      Uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2));
    g.computeBoundingSphere();
    return g;
  })();

  // ============================ 8) İÇ MEKÂN (arac-kokpit.js + arac-ic.js + arka sıra ve bagaj) ============================
  const yTaban = 0.54;
  const korunan = new Set();
  const icAg = new Ag(), lamAg = new Ag();
  const camX = (z, y) => {
    const k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), beta = kabinBeta(z);
    if (kabinN(k, ycl, ag, beta, 1)[1] <= y) return 0.35;
    let lo = 0, hi = 1;
    for (let q = 0; q < 20; q++) { const m = (lo + hi) / 2; if (kabinN(k, ycl, ag, beta, m)[1] < y) lo = m; else hi = m; }
    return kabinN(k, ycl, ag, beta, (lo + hi) / 2)[0];
  };
  const duvarX = (z, y) => {
    const zz = Math.max(Z_CAM_ARKA + 0.06, Math.min(Z_CAM_ON - 0.01, z)), yb = PR.yb(zz);
    return y <= yb - 0.005 ? yanNokta(zz, Math.max(y, PR.ybot(zz) + 0.04)) - 0.045 : camX(zz, y) - 0.035;
  };
  const kok = kokpitKur({
    ic, grup, korunan, mobil, az,
    cfg: {
      goz: GOZ, yTaban, zCamAlt: Z_CAM_ON,
      camTabanY: (x) => { const zc = Z_CAM_ON + 0.015, k = kesit(zc); return ustNokta(zc, Math.min(Math.abs(x), k.xb - 0.005)); },
      duvarX,
      yBel: (z) => PR.yb(Math.max(Z_CAM_ARKA, Math.min(Z_CAM_ON, z))),
      zKapiArka: BOLMELER[0].z - BOLMELER[0].w / 2,
      zZeminArka: -1.42,
      yTavan: 1.90,
      zOnCamUst: Z_CAM_UST,
      direksiyonR: 0.19, direksiyonIleri: 0.56, direksiyonAsagi: 0.36, kolonEgim: 0.34,
      maxKmh: 180, maxRpm: 5000, torpidoAsagi: 0.28,
      onCamY: (z) => PR.ycl(Math.max(Z_CAM_UST, Math.min(Z_CAM_ON, z))) - 0.014,
      tema: {
        vurgu: '#c85a1e', ortam: '#ff9e44', dikis: '#c85a1e',
        koltukYan: KOLTUK_YAN, koltukOrta: KOLTUK_ORTA, desen: '#2f2a25',
        tavan: TAVAN_IC, torpido: TORP_R, kumas: '#2d2a27',
        duzTaban: false, surusKipi: '4x4 ARAZI', ekranVurgu: '#e07828',
      },
    },
  });
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, {
    tur: 'suv', goz: GOZ, en: 1.62, yTaban, yCamAlt: 1.22, yTavan: 1.90, zOnCamAlt: Z_CAM_ON, zOnCamUst: Z_CAM_UST,
    direksiyonR: 0.19, direksiyonIleri: 0.56, direksiyonAsagi: 0.36, kolonEgim: 0.34, maxKmh: 180, maxRpm: 5000,
    yalnizSurucu: true, ibreler: kok?.ibreler, icGorunum: kok?.icGorunum, koltuklarDisarda: true, tavansiz: true,
  }, { mobil });
  kok.direksiyonuGiydir(icSon.direksiyon);
  ic.agAktar(icAg);
  ayr.agAktar(lamAg, { lamba: true, malzeme: M.LENS });

  // Arka koltuk sırası, bagaj tabanı ve keşif iç kaplamaları (mobilde daha sade)
  {
    const zR = -0.68, yR = yTaban + 0.07, sg = az ? 1 : 2;
    ic.ayar(KOLTUK_YAN, M.DERI);
    ic.yKutu(0, yR + 0.13, zR + 0.04, 1.38, 0.16, 0.50, 0.04, sg);
    const egim = new THREE.Matrix4().makeRotationX(-0.20);
    const mS = (dx, dy, dz) => new THREE.Matrix4().makeTranslation(dx, yR + 0.21, zR - 0.21).multiply(egim).multiply(new THREE.Matrix4().makeTranslation(0, dy, dz));
    ic.yKutu(0, 0, 0, 1.38, 0.56, 0.11, 0.04, sg, mS(0, 0.27, 0));
    for (const xh of [0.44, 0, -0.44]) ic.yKutu(0, 0, 0, 0.24, 0.13, 0.09, 0.03, sg, new THREE.Matrix4().makeTranslation(xh, 0, 0).multiply(mS(0, 0.64, -0.01)));
    // Arka bagaj kauçuk havuz paspası ve yan iç duvarlar
    ic.ayar(HALI_R, M.HALI);
    ic.kutu(-0.76, 0.76, yTaban + 0.08, yTaban + 0.11, Z_CAM_ARKA + 0.04, -0.92);
    for (const s of [1, -1]) {
      ic.ayar('#1f2022', M.PLASTIK);
      ic.kutu(s * 0.74, s * 0.84, yTaban + 0.08, 1.21, Z_CAM_ARKA + 0.04, -0.10);
    }
  }

  // ============================ 9) 4 TEKERLEK VE BİRLEŞİK ÇİZİM AĞLARI ============================
  const uTek = {
    value: [
      new THREE.Vector4(0, 0, 1, 1),
      new THREE.Vector4(0, 0, 1, -1),
      new THREE.Vector4(0, 0, 1, 1),
      new THREE.Vector4(0, 0, 1, -1),
    ],
  };
  const tekerM = kesifTekerMalzemesi(uTek, U);
  const tekerIM = new THREE.InstancedMesh(kesifTekerYigini(L).geometri({ sabit: true }), tekerM, 4);
  tekerIM.name = 'kesif_tekerler';
  const _m = new THREE.Matrix4();
  TEK.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R, z)));
  tekerIM.instanceMatrix.needsUpdate = true;
  tekerIM.frustumCulled = false;
  tekerIM.castShadow = true; tekerIM.receiveShadow = true;

  const govde = new THREE.Mesh(boya.geometri(), boyaM);
  govde.name = 'kesif_govde'; govde.castShadow = true; govde.receiveShadow = true;

  const birlesik = new Yigin();
  birlesik.ekle(ayr); birlesik.ekle(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'kesif_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;

  const camGeo = (() => {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4);
    cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
    g.computeBoundingSphere();
    return g;
  })();
  const camMesh = new THREE.Mesh(camGeo, camM);
  camMesh.name = 'kesif_cam'; camMesh.renderOrder = 2;

  const plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plaka));
  plakaMesh.name = 'kesif_plaka';

  grup.add(govde, ayrMesh, camMesh, plakaMesh, tekerIM);
  ortamBagla(govde, [[boyaM, 1.0], [ayrM, 1.0], [camM, 2.1], [tekerM, 0.9]]);

  lamba.guncelle({});
  const donusAci = [0, 0, 0, 0];

  return {
    grup,
    govde,
    R,
    direksiyon: icSon.direksiyon,
    ibreler: icSon.ibreler,
    kollariGuncelle: icSon.kollariGuncelle,
    lambalar(durum) { lamba.guncelle(durum); },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    tekerlerAyarla(ytler, dAci, dir = 0, dirSimit = 0) {
      const u = uTek.value;
      for (let i = 0; i < 4; i++) {
        const artis = Array.isArray(dAci) ? (dAci[i] ?? 0) : (Number(dAci) || 0);
        donusAci[i] += artis;
        const [x, z] = TEK[i], sag = x < 0, yt = ytler?.[i] ?? R;
        tekerIM.setMatrixAt(i, _m.makeTranslation(x, yt, z));
        u[i].x = z > 0 ? dir : 0;
        u[i].y = sag ? -donusAci[i] : donusAci[i];
      }
      tekerIM.instanceMatrix.needsUpdate = true;
      if (icSon.direksiyon) icSon.direksiyon.rotation.z = -dirSimit;
      icSon.kollariGuncelle?.();
    },
    kirAyarla(c, t = 0) {
      U.uKir.value = Math.max(0, Math.min(1, Number(c) || 0));
      U.uToz.value = Math.max(0, Math.min(1, Number(t) || 0));
    },
    farlar(acik, guc = 1) {
      const a = !!acik;
      lamba.guncelle({ far: a ? guc : 0, stop: a, plaka: a, ic: a });
      uSabit.value.x = a ? 1.8 + 0.4 * guc : 1.3;
    },
    icGorunum(acik) {
      const a = !!acik;
      uCamIc.value = a ? 0.24 : 1.0;
      icSon.icGorunum(a);
    },
    kabinGoz(v) {
      return v.set(GOZ[0], GOZ[1], GOZ[2]).applyMatrix4(grup.matrixWorld);
    },
    kabinBak(v, aci = 0, egim = 0) {
      return v.set(GOZ[0] + Math.sin(aci) * 10, GOZ[1] - 0.12 + egim * 10, GOZ[2] + Math.cos(aci) * 10).applyMatrix4(grup.matrixWorld);
    },
    tekerDunya(i, v, ytler) {
      const [x, z] = TEK[i];
      return v.set(x, (ytler?.[i] ?? R) - R + 0.05, z).applyMatrix4(grup.matrixWorld);
    },
  };
}
