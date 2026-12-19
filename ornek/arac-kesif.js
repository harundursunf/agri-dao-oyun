// 5 kapılı özgün 4x4 keşif SUV'u (markasız, kopya/logo/yazı yok): kutumsu ama yuvarlatılmış kenarlı gövde, dik ön cam,
// düz yan yüzler, kısa ön/arka çıkıntılar, kapaklı (clamshell) kaput; önde yatay çıtalı düz ızgara ve yuvarlak LED farlar;
// cıvatalı geniş siyah çamurluk dodikleri, marşpiyel ve kaya koruma boruları; çelik vinçli ön tampon (tambur, kılavuz, kanca,
// kırmızı çeki halkaları, karter koruması); sağ ön direkte şnorkel; tavanda platform bagaj (LED bar, 2 bidon, 2 turuncu
// kurtarma tahtası); arka kapıda kılıflı yedek lastik taşıyıcısı, sol arkada merdiven, esnek anten ve paçalıklar; 34 bloklu
// yuvarlak silüetli 3B çamur lastikleri (lastik_dis_* dokulu) + siyah beadlock jantlar; hareketli çift silecek; kar örtüsü
// ve ön cam buzlanması; içeride ayrı temiz malzemeyle arac-kokpit.js + arac-ic.js.
// Fizik ölçüleri: R = 0.40, IZ = 0.80, AKS = 1.55 (dingil 3,10 m); boy ~4,82 m, en ~1,96 m, tavan ~1,94 m, yerden 28 cm.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; kök yerde, dinlenmede teker merkezi y = R.
// Sözleşme: kesifAraciOlustur({ mobil, renk }) → { grup, govde, R, farNoktalari, stopNoktalari,
//   tekerlerAyarla(ytler, dAci, dir, dirSimit), kirAyarla(c, t), karAyarla(k), silecekAyarla(a),
//   farlar(acik, guc), icGorunum(acik), kabinGoz(v), kabinBak(v, aci, egim), tekerDunya(i, v, ytler) }
import * as THREE from './lib/three.module.js';
import { C, aracIciKur, lambaMalzemesiKur, Ag } from './arac-ic.js';
import {
  egri, kuvvet, yumusak, yumusakMin, bez, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, ortamBagla,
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

// Silecek geometrisi sabitleri (cam-camur.js ile birebir aynı!)
const SILECEK_PIVOT = [0.60, -0.06];
const SILECEK_S0 = 0.03, SILECEK_BIC0 = 0.10, SILECEK_BOY = 0.58, SILECEK_ACI = 1.95;

// Hem [x, y, z] dizisi hem {x, y, z} nesnesi olarak okunabilen yerel nokta
const nokta3 = (x, y, z) => {
  const rx = Number(x.toFixed(3)), ry = Number(y.toFixed(3)), rz = Number(z.toFixed(3));
  return Object.assign([rx, ry, rz], { x: rx, y: ry, z: rz });
};

// Renk paleti
const SIYAH_R = '#111315', PLASTIK_SIYAH = '#181a1d', CELIK_R = '#24272b', KOYU_CELIK = '#1a1c1f';
const ALU_KORUMA = '#8c9197', KIRMIZI_HALKA = '#c92622', TURUNCU_KURTARMA = '#e8631c', BIDON_RENK = '#3d4a35';
const LASTIK_R = '#161719', JANT_SIYAH = '#141518', BEADLOCK_R = '#35393f', CIVATA_R = '#cfd4da';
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
const YEDEK_CAMUR = tekPikselDoku(58, 39, 25, 255, true, true);
const YEDEK_SICRAMA = tekPikselDoku(54, 36, 23, 0, true, false);
const YEDEK_LASTIK_R = tekPikselDoku(30, 31, 33, 255, true, true);
const YEDEK_NORMAL = tekPikselDoku(128, 128, 255, 255, false, true);

// ---------------------------------------------------------------------------------------------
// Gövde kesit profilleri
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
// Boya ortam yansıması: yatay/yukarı bakan kaput ve tavan yüzlerinde gökyüzü parlamasını sönümle (#111.4)
// ---------------------------------------------------------------------------------------------
// uOrtamHava = 1 (arac-ortam.js: yeri, ufku ve göğü olan açık hava ortamı bağlı): kısma yok, yansıma olduğu gibi
const BOYA_YER_ORTU = 'uniform float uOrtamHava;\nfloat boyaOrtu( vec3 v, float ustYuz ) { float g = mix( 0.10, 0.72, smoothstep( -0.2, 0.45, v.y ) ); return mix( g * ( 1.0 - 0.58 * ustYuz ), 1.0, uOrtamHava ); }\n';
function boyaYansimasi(sh) {
  const parca = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * boyaOrtu( reflectVec, smoothstep( 0.45, 0.88, vKN.y ) );')
    .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * boyaOrtu( worldNormal, smoothstep( 0.45, 0.88, vKN.y ) );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', BOYA_YER_ORTU + parca);
}

// ---------------------------------------------------------------------------------------------
// Dış yüzeyler için Islak Çamur + Sıçrama + Hafif Toz + Kar Birikmesi (#111.2, #111.3, #112.6)
// Konum maskesi YOKTUR: yalnız dış geometriye (boyaM ve ayrM'de vDis > 0.5 köşelerine) uygulanır!
// ---------------------------------------------------------------------------------------------
const DIS_ORTU_PARS = `
varying vec3 vKP;
varying vec3 vKN;
uniform float uKir;
uniform float uToz;
uniform float uKar;
uniform float uKarSicrama;
uniform sampler2D uCamurDoku;
uniform sampler2D uSicramaDoku;
float kHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float kNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(kHash(i), kHash(i + vec3(1,0,0)), f.x), mix(kHash(i + vec3(0,1,0)), kHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(kHash(i + vec3(0,0,1)), kHash(i + vec3(1,0,1)), f.x), mix(kHash(i + vec3(0,1,1)), kHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// yükseklikten (m) normal kabartması (ekran türevleri; uzaklıktan bağımsız): gövde çizgileri, kalınlıklı kar
vec3 kKabart(vec3 sp, vec3 n, float h, float fd) {
  vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * fd;
  return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}
vec4 sicramaOku(vec2 yerelUV, float col, float row) {
  if (yerelUV.x < 0.02 || yerelUV.x > 0.98 || yerelUV.y < 0.02 || yerelUV.y > 0.98) return vec4(0.0);
  return texture2D(uSicramaDoku, vec2((col + yerelUV.x) * 0.25, (row + yerelUV.y) * 0.5));
}
`;

function disOrtuFragKodu(kosul) {
  return `
float kirOran = 0.0;
float tozOran = 0.0;
float karOran = 0.0;
float karYuk = 0.0; // yapışık karın kalınlığı (m): normal kabartması için
if (${kosul}) {
  // ölçekler arasında eksen döndürülür: değer gürültüsünün ızgarası (eksene dizili kareler) belli olmasın
  const mat3 kDon = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
  float n1 = kNoise(vKP * 3.1), n2 = kNoise(kDon * vKP * 12.0 + 4.1), n3 = kNoise(kDon * kDon * vKP * 31.0 + 7.3);

  // --- A) Koyu ıslak kahverengi çamur ve sıçrama (c = 1'de bile camların altında biter!) ---
  if (uKir > 0.001) {
    float camSiniri = mix(1.20, 1.11, clamp((vKP.z + 2.1) / 4.2, 0.0, 1.0)); // bel çizgisinin hemen altı
    float camAlti = 1.0 - smoothstep(camSiniri - 0.12, camSiniri, vKP.y);
    float kemerOn = 1.0 - smoothstep(0.30, 0.98, abs(vKP.z - ${AKS.toFixed(2)}));
    float kemerAr = 1.0 - smoothstep(0.30, 0.98, abs(vKP.z + ${AKS.toFixed(2)}));
    float kemer = max(kemerOn, kemerAr) * (1.0 - smoothstep(0.40, 1.20, vKP.y));

    float sinir = 0.34 + uKir * 0.60 + kemer * uKir * 0.25;
    float camurYuk = (1.0 - smoothstep(sinir - 0.18, sinir + 0.14, vKP.y + (n1 - 0.5) * 0.28)) * smoothstep(0.0, 0.10, uKir);

    vec2 mUV = abs(vKP.x) > 0.62 ? vec2(vKP.z, vKP.y) * 0.9 : vec2(vKP.x, vKP.z + vKP.y) * 0.9;
    vec3 camurTex = texture2D(uCamurDoku, mUV).rgb;
    float dokuPar = clamp(dot(camurTex, vec3(0.333)) * 5.2, 0.0, 1.0);
    // Doğrusal uzayda koyu, zengin ıslak kahverengi (#322012 .. #563b22): siyah dodikleri ve tamponları da koyu kahveye boyar, grileştirmez!
    vec3 islakCamur = mix(vec3(0.030, 0.015, 0.007), vec3(0.090, 0.047, 0.021), clamp(dokuPar * 0.68 + n2 * 0.32, 0.0, 1.0));

    vec4 sp = vec4(0.0);
    if (abs(vKP.x) > 0.70 && uKir > 0.04) {
      float yanO = vKP.x > 0.0 ? 0.0 : 1.0;
      vec4 s1 = sicramaOku(vec2((1.18 - vKP.z) / 1.05, (vKP.y - 0.34) / 0.78), 1.0 + yanO * 2.0, 0.0);
      vec4 s2 = sicramaOku(vec2((0.24 - vKP.z) / 1.00, (vKP.y - 0.32) / 0.76), 0.0 + yanO * 2.0, 1.0);
      vec4 s3 = sicramaOku(vec2((-0.95 - vKP.z) / 1.10, (vKP.y - 0.34) / 0.80), 3.0 - yanO, 1.0);
      sp = s1.a > s2.a ? s1 : s2;
      if (s3.a > sp.a) sp = s3;
    } else if (vKP.z < -2.02 && uKir > 0.08) {
      sp = sicramaOku(vec2((vKP.x + 0.85) / 1.70, (vKP.y - 0.46) / 0.72), 2.0, 0.0);
    }
    float spGuc = sp.a * smoothstep(0.04, 0.48, uKir);
    kirOran = clamp(max(camurYuk * 0.96, spGuc * 0.93) * camAlti, 0.0, 0.96);
    vec3 lekeKahve = mix(vec3(0.026, 0.013, 0.006), islakCamur * 1.10, 0.5 + 0.5 * n3);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(islakCamur, lekeKahve, step(camurYuk, spGuc)), kirOran);
  }

  // --- B) Ayrı ve hafif kuru toz (yalnız uToz > 0 iken, çamurun olmadığı yerlerde hafif bej tül) ---
  if (uToz > 0.001) {
    float camSiniriT = mix(1.22, 1.13, clamp((vKP.z + 2.1) / 4.2, 0.0, 1.0));
    float tozAlt = 1.0 - smoothstep(0.30, camSiniriT + 0.12, vKP.y);
    tozOran = clamp(uToz * 0.25 * tozAlt * (0.55 + 0.45 * n1) * (1.0 - kirOran * 0.92), 0.0, 0.25);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.14, 0.10), tozOran);
  }

  // --- C) Kar birikmesi: yukarı bakan dış yüzeyler, çamurun üstüne biner, alt gövde beyazlamaz. Düz krema değil: dört ölçekli
  //     gürültüyle kenarı düzensiz (keskin sınırlı, girintili çıkıntılı), yuvarlak köşelerde ve rüzgâr alan kenarlarda ince,
  //     içeride kalın; kalınlık karYuk'a yazılır (normal kabartması: kenarda basamak, üstte tümsekler) ---
  if (uKar > 0.001) {
    vec3 nY = normalize(vKN);
    float yukari = smoothstep(0.30, 0.78, nY.y);
    float ustGovde = smoothstep(0.55, 0.63, vKP.y); // alt gövde, marşpiyel ve şasi hiç beyazlamasın
    float n4 = kNoise(vKP * 1.25 + 9.0);
    float gur = n4 * 0.32 + n1 * 0.30 + n2 * 0.23 + n3 * 0.15;
    float duz = smoothstep(0.78, 0.985, nY.y);     // köşe pahlarında (eğik normal) kar tutunmaz
    // k küçükken kaput-cam oluğu, kenar derzleri ve tavan bagajı oyuklarında serpinti başlar, k = 1'de tam örtü olur
    float oyuk = 0.30 * exp(-pow((vKP.z - 0.93) * 5.2, 2.0)) + 0.18 * smoothstep(0.64, 0.86, abs(vKP.x)) + 0.18 * step(1.94, vKP.y);
    float kEtk = pow(uKar, 1.15);
    float alan = yukari * ustGovde;
    float skor = alan * (0.26 + 0.78 * gur) * (0.50 + 0.50 * duz) + alan * oyuk * (1.15 - kEtk * 0.55);
    float esik = mix(1.02, 0.15, kEtk);
    float ortu = smoothstep(esik - 0.035, esik + 0.045, skor);
    karOran = clamp(ortu * smoothstep(0.0, 0.07, uKar) * smoothstep(0.15, 0.46, alan + kEtk * 0.22), 0.0, 0.98);
    float ic = smoothstep(esik, esik + 0.30, skor); // örtünün içi (kenardan uzak): kalın
    karYuk = karOran * (0.30 + 0.70 * ic) * (0.55 + 0.90 * (n4 * 0.36 + n1 * 0.36 + n2 * 0.28)) * 0.030;
    vec3 karRenk = mix(vec3(0.72, 0.77, 0.85), vec3(0.93, 0.95, 0.97), smoothstep(0.22, 0.72, gur + (n3 - 0.5) * 0.3));
    diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, karOran);
  }

  // --- D) Karda sürüş: tekerin savurduğu kar yapışır, sürdükçe artar. Kemerlerin içi ve çevresi, alt gövde (alttan yukarı),
  //     tampon/marşpiyel/boru üstleri (savrulan kar oturur), arka yüz (araç arkasındaki kar girdabı), tavan bagajının arkası.
  //     Keskin sınırlı topaklar (yapışık kar; boya lekesi gibi yarı saydam değil), kalınlığı karYuk'ta ---
  if (uKarSicrama > 0.001) {
    vec3 nS = normalize(vKN);
    float sc = uKarSicrama;
    float kOn = 1.0 - smoothstep(0.30, 0.90, abs(vKP.z - ${AKS.toFixed(2)})), kAr = 1.0 - smoothstep(0.30, 0.90, abs(vKP.z + ${AKS.toFixed(2)}));
    float kemerK = max(kOn, kAr) * (1.0 - smoothstep(0.62, 1.24, vKP.y));
    float altB = 1.0 - smoothstep(0.40, 0.46 + 0.50 * sc + 0.22 * kemerK, vKP.y + (n1 - 0.5) * 0.24);
    float arkaB = smoothstep(0.30, 0.80, -nS.z) * (1.0 - 0.55 * smoothstep(0.9, 1.9, vKP.y));
    float ustB = smoothstep(0.40, 0.80, nS.y) * (1.0 - smoothstep(0.74, 1.00, vKP.y));
    float bagajB = step(1.93, vKP.y) * smoothstep(0.30, 0.80, nS.y) * smoothstep(0.7, -1.9, vKP.z) * 0.72;
    float alan = max(max(altB * (0.80 + 0.20 * kemerK), kemerK), max(max(arkaB * 0.90, ustB), bagajB));
    float gurS = n1 * 0.40 + n2 * 0.46 + n3 * 0.14;
    float esikS = mix(1.15, 0.28, sc);
    float skorS = alan * (0.40 + 0.76 * gurS);
    float ks = smoothstep(esikS - 0.03, esikS + 0.04, skorS) * smoothstep(0.02, 0.20, sc) * 0.96;
    vec3 topakR = mix(vec3(0.68, 0.72, 0.78), vec3(0.88, 0.90, 0.93), smoothstep(0.25, 0.75, gurS));
    diffuseColor.rgb = mix(diffuseColor.rgb, topakR, ks);
    karYuk = max(karYuk, ks * (0.35 + 0.65 * smoothstep(esikS, esikS + 0.25, skorS)) * (0.62 + 0.26 * n1 + 0.50 * n2) * 0.015);
    karOran = max(karOran, ks);
  }
}
`;
}

function boyaMalzemeBagla(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.uniforms.uOrtamHava = U.uOrtamHava ?? { value: 0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKP;\nvarying vec3 vKN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = position;\nvKN = normalize(normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + DIS_ORTU_PARS);
    boyaYansimasi(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + disOrtuFragKodu('true'))
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.45, kirOran);
      roughnessFactor = mix(roughnessFactor, 0.78, tozOran);
      roughnessFactor = mix(roughnessFactor, 0.85, karOran);
      metalnessFactor *= (1.0 - max(kirOran * 0.88, karOran));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
      // Yukarı bakan kaput/tavan yüzlerinde vernik gökyüzü parlamasını azalt (#111.4), karda verniği sıfırla (#112.6), ıslak çamurda hafif ıslak parlaklık bırak
      float ustAzalt = smoothstep(0.45, 0.88, normalize(vKN).y) * 0.65 * (1.0 - 0.3 * uOrtamHava);
      material.clearcoat *= (1.0 - ustAzalt);
      material.clearcoat = mix(material.clearcoat, 0.18, kirOran);
      material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.30, kirOran);
      material.clearcoat *= (1.0 - tozOran * 0.75);
      material.clearcoat *= (1.0 - karOran);
      #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uKar > 0.001 || uKarSicrama > 0.001) normal = kKabart(-vViewPosition, normal, karYuk, faceDirection);`);
  };
  mat.customProgramCacheKey = () => 'agrida-kesif-boya-v5';
}

function kesifAyrintiMalzemesi(uL, uSabit, U) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uL = uL; sh.uniforms.uSabit = uSabit;
    Object.assign(sh.uniforms, U);
    sh.uniforms.uLedBar = U.uLedBar ?? { value: 0 }; // lamba kanalı 9: tavan LED barı (ayrı tuşla; arac-kesif2.js)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kanal;\nattribute vec2 pbr;\nattribute float disMi;\nvarying float vKanal;\nvarying vec2 vPbr;\nvarying float vDis;\nvarying vec3 vKP;\nvarying vec3 vKN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKanal = kanal;\nvPbr = pbr;\nvDis = disMi;\nvKP = position;\nvKN = normalize(normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nuniform vec2 uSabit;\nuniform float uLedBar;\nvarying float vKanal;\nvarying vec2 vPbr;\nvarying float vDis;\n' + DIS_ORTU_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + disOrtuFragKodu('vDis > 0.5 && gl_FrontFacing'))
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }
      if (vDis > 0.5) {
        roughnessFactor = mix(roughnessFactor, 0.48, kirOran);
        roughnessFactor = mix(roughnessFactor, 0.80, tozOran);
        roughnessFactor = mix(roughnessFactor, 0.85, karOran);
        metalnessFactor *= (1.0 - max(kirOran * 0.90, karOran));
      }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(floor(vKanal + 0.5)) - 1;
        float guc = 0.0;
        if (li >= 0) guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : li == 6 ? uL[6] : li == 7 ? uSabit.x : li == 8 ? uSabit.y : uLedBar;
        totalEmissiveRadiance += diffuseColor.rgb * guc * (1.0 - kirOran * 0.30 - karOran * 0.40);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uKar > 0.001 || uKarSicrama > 0.001) normal = kKabart(-vViewPosition, normal, karYuk, faceDirection);`);
  };
  mat.customProgramCacheKey = () => 'agrida-kesif-ayrinti-v6';
  return mat;
}

// ---------------------------------------------------------------------------------------------
// Tekerlek malzemesi: dönme + direksiyon + lastik_dis_* dokusu + diş aralarını dolduran koyu ıslak çamur (#113.8)
// Lastik yanakları ve iç parçalarda kar beyazlaması YOKTUR (#112.6).
// adet = 5 ise 5. örnek stepnedir (dönmez; fren diski ve kaliperi çizilmez; üstünde kar birikir, arkasına kar/çamur sıçrar).
// ---------------------------------------------------------------------------------------------
// kabin (isteğe bağlı): { u: { value }, x, y, z0, z1 }: kabin kamerasında (u = 1) tekerin kabin hacmine giren parçası çizilmez.
// İri lastik ayak boşluğunun ve bagaj yanının içine uzanır (gerçek araçta orada davlumbaz kabartması olur): kabinden bakınca
// karlı lastik ayakların dibinde "dışarısı" gibi görünüyordu. Dış görünümde lastik aynen (u = 0).
function kesifTekerMalzemesi(uTek, U, { adet = 4, kabin = null } = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uTek = uTek;
    Object.assign(sh.uniforms, U);
    if (kabin) sh.uniforms.uKabinIc = kabin.u;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 pbr;
attribute float sabit;
uniform vec4 uTek[${adet}];
varying vec2 vPbr;
varying vec3 vLP;
varying vec3 vLN;
varying float vSabit;
varying float vYedek;
${kabin ? 'varying vec3 vAracP;' : ''}
vec3 tekerDon(vec3 v, vec4 tk, bool nrm) {
  if (nrm) v.x /= tk.z; else v.x *= tk.z;
  if (sabit < 0.5) { float c = cos(tk.y), s = sin(tk.y); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
  if (tk.w < 0.0) v = vec3(-v.x, v.y, -v.z);
  float c2 = cos(tk.x), s2 = sin(tk.x);
  return vec3(c2 * v.x + s2 * v.z, v.y, -s2 * v.x + c2 * v.z);
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(tekerDon(objectNormal, uTek[gl_InstanceID], true));')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vLP = position; vLN = normal; vSabit = sabit; vPbr = pbr;
vYedek = gl_InstanceID >= 4 ? 1.0 : 0.0;
if (vYedek > 0.5 && sabit > 0.5) transformed = vec3(0.0); // stepnede fren diski ve kaliper yok
else transformed = tekerDon(transformed, uTek[gl_InstanceID], false);${kabin ? `
#ifdef USE_INSTANCING
vAracP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vAracP = transformed;
#endif` : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vPbr;
varying vec3 vLP;
varying vec3 vLN;
varying float vSabit;
varying float vYedek;
${kabin ? 'varying vec3 vAracP;\nuniform float uKabinIc;' : ''}
uniform float uKir;
uniform float uToz;
uniform float uKar;
uniform float uKarSicrama;
uniform float uKarTeker;
uniform sampler2D uCamurDoku;
uniform sampler2D uLastikRenk;
uniform sampler2D uLastikNormal;
float tHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// pürüzsüz değer gürültüsü (karo karo floor() gürültüsü yerine: kar ve çamur yakından da uzaktan da doğal)
float tN(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(tHash(i), tHash(i + vec3(1,0,0)), f.x), mix(tHash(i + vec3(0,1,0)), tHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(tHash(i + vec3(0,0,1)), tHash(i + vec3(1,0,1)), f.x), mix(tHash(i + vec3(0,1,1)), tHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// yükseklikten (m) normal kabartması: yapışık kar topakları kalınlıklı görünür (ekran türevleri, uzaklıktan bağımsız)
vec3 tKabart(vec3 sp, vec3 n, float h, float fd) {
  vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * fd;
  return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${kabin ? `if (uKabinIc > 0.5 && abs(vAracP.x) < ${kabin.x.toFixed(4)} && vAracP.y > ${kabin.y.toFixed(4)} && vAracP.z > ${kabin.z0.toFixed(4)} && vAracP.z < ${kabin.z1.toFixed(4)}) discard;` : ''}
      float tKir = 0.0, tKar = 0.0, tKarYuk = 0.0;
      {
        float rYZ = length(vLP.yz);
        float ang = atan(vLP.z, vLP.y);
        float kirU = vYedek > 0.5 ? 0.0 : uKir, karT = vYedek > 0.5 ? 0.0 : uKarTeker; // stepne dönmez: dişe çamur/kar dolmaz
        float ince = 1.0 - smoothstep(0.25, 0.9, length(fwidth(vLP)) * 55.0);
        // Lastik sırtında lastik_dis_renk + normal mikro gölgelemesi (koyu kauçuk taban rengini bozmadan modüle eder!)
        if (vPbr.x > 0.88 && rYZ > 0.355) {
          vec2 tuv = vec2(fract(ang * (3.0 / 6.2831853)), clamp(vLP.x / 0.28 + 0.5, 0.02, 0.98));
          vec3 td = texture2D(uLastikRenk, tuv).rgb;
          vec3 tn = texture2D(uLastikNormal, tuv).rgb * 2.0 - 1.0;
          float omuz = smoothstep(0.355, 0.378, rYZ);
          float mikro = clamp((0.76 + 0.45 * dot(td, vec3(0.333))) * (0.88 + 0.22 * tn.z + 0.14 * tn.y), 0.58, 1.32);
          diffuseColor.rgb *= mix(1.0, mikro, omuz * 0.88);
        }
        // #113.8: Kir yüksekken diş araları koyu ıslak kahve çamurla dolar; yanak ve jant kirlenir; c = 1'de lastik siyah değil çamur rengi görünür!
        if (uKir > 0.001) {
          float n = tN(vLP * 34.0) * 0.5 + tN(vLP * 11.0 + 2.3) * 0.5;
          bool lastikMi = vPbr.x > 0.86;
          // Diş olukları (rYZ 0.355..0.384 arası karkas yüzeyi) c arttıkça ilk önce %100 çamurla dolar (tüm smoothstep'lerde edge0 < edge1!)
          float oluk = lastikMi ? (1.0 - smoothstep(0.381, 0.396, rYZ)) * smoothstep(0.345, 0.370, rYZ) : 0.0;
          float sirtUst = lastikMi ? smoothstep(0.374, 0.396, rYZ) : 0.0;
          float yanak = lastikMi ? smoothstep(0.220, 0.265, rYZ) * (1.0 - smoothstep(0.375, 0.396, rYZ)) : 0.0;

          float kOluk = smoothstep(0.05, 0.42, kirU) * oluk;
          float kSirt = smoothstep(0.16, 0.78, kirU + (n - 0.5) * 0.22) * sirtUst;
          float kYanak = smoothstep(0.14, 0.76, kirU + (n - 0.5) * 0.24) * yanak;
          float kJant = (!lastikMi && vSabit < 0.5) ? smoothstep(0.20, 0.85, kirU + (n - 0.5) * 0.28) * 0.88 : 0.0;

          tKir = clamp(max(max(kOluk, kSirt), max(kYanak, kJant)), 0.0, 0.97);
          vec3 mTex = texture2D(uCamurDoku, vec2(ang * 0.55, vLP.x * 2.4)).rgb;
          float mp = clamp(dot(mTex, vec3(0.333)) * 5.2, 0.0, 1.0);
          // Oluk içi daha koyu ıslak çamur, sırt ve yanak zengin koyu kahve çamur (c = 1'de lastik siyah değil çamur kahvesi!)
          vec3 koyuKahve = mix(vec3(0.032, 0.016, 0.007), vec3(0.094, 0.049, 0.022), clamp(mp * 0.65 + n * 0.35, 0.0, 1.0));
          koyuKahve *= mix(1.0, 0.74, oluk * (1.0 - sirtUst));
          diffuseColor.rgb = mix(diffuseColor.rgb, koyuKahve, tKir);
        }
        if (uToz > 0.001) {
          float nT = tN(vLP * 19.0 + 1.7);
          float tz = clamp(uToz * 0.24 * (0.55 + 0.45 * nT) * (1.0 - tKir * 0.92), 0.0, 0.24);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.13, 0.095), tz);
        }
        // Karda sürüş: kar önce diş oluklarına (oluk tabanı + blok yanları) dolar, sonra blok üstlerinde topak topak durur,
        // yanakta omuzdan janta doğru seyrelen düzensiz lekeler, jant girintilerinde serpinti. Pürüzsüz gürültü, üç ölçek
        // (8 / 21 / 55 1/m: ~12 cm, ~5 cm, ~2 cm); en ince ölçek uzakta söner (kırpışmaz).
        if (uKarTeker > 0.001) {
          float k = karT;
          bool lastikMi = vPbr.x > 0.86;
          float rd = dot(normalize(vLN).yz, vLP.yz / max(rYZ, 1e-4)); // 1: çevreye bakan yüz (blok üstü, oluk tabanı), 0: yan yüz
          float nA = tN(vLP * 8.0 + 3.1), nB = tN(vLP * 21.0 + 11.7);
          float nC = mix(0.5, tN(vLP * 55.0 + 5.3), ince);
          float gur = nA * 0.48 + nB * 0.34 + nC * 0.18;
          float ust = lastikMi ? smoothstep(0.387, 0.395, rYZ) * smoothstep(0.5, 0.85, rd) : 0.0; // blok üstü
          float sirtB = lastikMi ? smoothstep(0.364, 0.377, rYZ) : 0.0;                           // sırt bölgesi (oluk + blok)
          float oluk = sirtB * (1.0 - ust);
          float yanak = lastikMi ? smoothstep(0.235, 0.262, rYZ) * (1.0 - sirtB) : 0.0;
          float kO = oluk * smoothstep(0.03, 0.34, k + (nA - 0.5) * 0.22) * smoothstep(0.0, 0.05, k);
          float eS = mix(0.86, 0.40, smoothstep(0.15, 1.0, k));
          float kS = ust * smoothstep(eS, eS + 0.09, gur);
          float rN = clamp((rYZ - 0.24) / 0.13, 0.0, 1.0);
          float eY = mix(1.02, 0.60, smoothstep(0.1, 1.0, k)) - rN * rN * 0.22;
          float kY = yanak * smoothstep(eY, eY + 0.10, gur);
          float eJ = mix(1.0, 0.62, k);
          float kJ = (!lastikMi && vSabit < 0.5) ? smoothstep(eJ, eJ + 0.12, gur) * 0.85 : 0.0;
          tKar = clamp(max(max(kO, kS), max(kY, kJ)), 0.0, 0.97);
          tKarYuk = tKar * (0.5 + gur);
          vec3 karR = mix(vec3(0.72, 0.75, 0.80), vec3(0.92, 0.94, 0.96), clamp(nB * 0.65 + nC * 0.5, 0.0, 1.0));
          karR *= 1.0 - 0.10 * oluk; // oluğa sıkışmış kar biraz daha koyu
          diffuseColor.rgb = mix(diffuseColor.rgb, karR, tKar);
        }
        // Stepne (arka kapıda, dış yüzü arkaya bakar): alttan sıçrayan çamur lekeleri, üstte biriken kar (yukarı bakan yüzler:
        // lastiğin üst yayı, blok üstleri, jantın iç alt kenarı), arkaya savrulan kar tozu (alttan yukarı seyrelen topaklar)
        if (vYedek > 0.5 && (uKir > 0.001 || uKar > 0.001 || uKarSicrama > 0.001)) {
          vec3 nL = normalize(vLN);
          float nA = tN(vLP * 7.0 + 9.2), nB = tN(vLP * 19.0 + 4.4);
          float nC = mix(0.5, tN(vLP * 50.0 + 1.3), ince);
          float gur = nA * 0.48 + nB * 0.34 + nC * 0.18;
          if (uKir > 0.001) {
            float alt = 1.0 - smoothstep(-0.42, 0.10, vLP.y + (nA - 0.5) * 0.30);
            float eC = 0.70 - uKir * 0.26 - alt * 0.16;
            tKir = alt * smoothstep(eC, eC + 0.10, gur) * smoothstep(0.08, 0.55, uKir) * 0.94;
            vec3 mTex = texture2D(uCamurDoku, vLP.zy * 1.6).rgb;
            vec3 kahve = mix(vec3(0.032, 0.016, 0.007), vec3(0.094, 0.049, 0.022), clamp(dot(mTex, vec3(0.333)) * 3.4 + nB * 0.35, 0.0, 1.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, kahve, tKir);
          }
          float kUst = 0.0, kArka = 0.0;
          if (uKar > 0.001) {
            float yuk = smoothstep(0.30, 0.80, nL.y);
            float eU = mix(1.02, 0.24, pow(uKar, 1.1));
            kUst = yuk * smoothstep(eU - 0.08, eU + 0.12, 0.38 + 0.62 * gur + 0.22 * yuk) * smoothstep(0.0, 0.07, uKar);
          }
          if (uKarSicrama > 0.001) {
            float arka = smoothstep(0.15, 0.70, nL.x);
            float alt = 1.0 - smoothstep(-0.34, 0.36, vLP.y + (nA - 0.5) * 0.25);
            float eA = mix(0.98, 0.50, uKarSicrama) - alt * 0.20;
            kArka = (0.30 + 0.70 * arka) * smoothstep(eA, eA + 0.11, gur) * smoothstep(0.02, 0.40, uKarSicrama) * 0.92;
          }
          tKar = clamp(max(kUst, kArka), 0.0, 0.97);
          tKarYuk = tKar * (0.5 + gur) + kUst * 1.2;
          vec3 karR = mix(vec3(0.72, 0.75, 0.80), vec3(0.92, 0.94, 0.96), clamp(nB * 0.65 + nC * 0.5, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, karR, tKar);
        }
      }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }
      roughnessFactor = mix(roughnessFactor, 0.58, tKir);
      roughnessFactor = mix(roughnessFactor, 0.88, tKar);
      metalnessFactor *= (1.0 - max(tKir * 0.92, tKar));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uKarTeker > 0.001 || uKar > 0.001 || uKarSicrama > 0.001) normal = tKabart(-vViewPosition, normal, tKarYuk * 0.016, faceDirection);`);
  };
  mat.customProgramCacheKey = () => 'agrida-kesif-teker-v6-' + adet + (kabin ? `k${kabin.x}|${kabin.y}|${kabin.z0}|${kabin.z1}` : '');
  return mat;
}

// ---------------------------------------------------------------------------------------------
// Yuvarlak silüetli 34 bloklu gerçekçi 3B çamur lastiği (R = 0.40, 2–2.2 cm diş, küçük yanak dişleri) (#111.1)
// ---------------------------------------------------------------------------------------------
function kesifTekerYigini(L) {
  const y = new Yigin();
  const seg = L >= 2 ? 48 : 24;
  const W = 0.140;  // yarı genişlik (~280 mm)
  const RJ = 0.225; // 17" arazi jant yarıçapı
  const RS = 0.380; // karkas yarıçapı (diş üstü R = 0.400 → tam 2.0 cm diş yüksekliği, yuvarlak silüet!)

  const torna = (prof, renk, m, s = seg) => {
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), s);
    g.rotateZ(-Math.PI / 2);
    y.geo(g);
  };

  // 1) Yuvarlak omuzlu ana lastik karkası
  const lp = L >= 2
    ? [
      [RJ + 0.002, -W * 0.86], [0.265, -W * 0.98], [0.318, -W * 1.02], [0.356, -W * 0.96],
      [0.374, -W * 0.84], [RS, -W * 0.68], [RS, W * 0.68], [0.374, W * 0.84],
      [0.356, W * 0.96], [0.318, W * 1.02], [0.265, W * 0.98], [RJ + 0.002, W * 0.86],
    ]
    : [[RJ + 0.002, -W * 0.86], [0.318, -W * 1.01], [0.372, -W * 0.84], [RS, -W * 0.68], [RS, W * 0.68], [0.372, W * 0.84], [0.318, W * 1.01], [RJ + 0.002, W * 0.86]];
  torna(lp, LASTIK_R, M.LASTIK);

  // 2) Çevrede 34 adet sık aralıklı (2 cm yüksek, R = 0.400 dış silüetli) çamur sırt bloğu + küçük yanak dişleri
  const disSay = L >= 2 ? 34 : 24;
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1);
  const M4 = (px, py, pz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(px, py, pz), _q.setFromEuler(_e.set(rx, ry, rz)), _s);
  y.ayar('#1d1f22', M.LASTIK);
  // Her adımda sol ve sağ omuz blokları yarım adım kaymalı, teğet boyunca geniş (0.054 m) olduğundan dış çember yuvarlak görünür
  const rMerkez = 0.388; // kutu yarı yüksekliği 0.012 → dış tepe 0.400 m (karkas 0.380'den net 2.0 cm diş!)
  for (let i = 0; i < disSay; i++) {
    const a0 = (i / disSay) * Math.PI * 2;
    for (const [yan, ofs] of [[-1, 0], [1, 0.5]]) {
      const b = a0 + (ofs * Math.PI * 2) / disSay;
      const mLug = M4(yan * 0.058, Math.cos(b) * rMerkez, Math.sin(b) * rMerkez, b, 0, 0)
        .multiply(M4(0, 0, 0, 0, yan * 0.28, -yan * 0.08));
      y.geo(new THREE.BoxGeometry(0.098, 0.024, 0.052), mLug);

      // Küçük, zarif üst yanak dişleri (her 2 blokta bir veya ince kabartma, silüeti bozmaz)
      if (L >= 2 || yan > 0) {
        const rYan = 0.356;
        const mYan = M4(yan * (W * 0.94), Math.cos(b) * rYan, Math.sin(b) * rYan, b, 0, yan * 0.18);
        y.geo(new THREE.BoxGeometry(0.014, 0.026, 0.028), mYan);
      }
    }
    // Orta sırt bağlayıcı bloklar (yuvarlak sırt sürekliliği için)
    const bm = a0 + (0.25 * Math.PI * 2) / disSay;
    y.geo(new THREE.BoxGeometry(0.044, 0.022, 0.044), M4((i % 2 ? 1 : -1) * 0.012, Math.cos(bm) * 0.388, Math.sin(bm) * 0.388, bm, (i % 2 ? 0.22 : -0.22), 0));
  }

  // 3) Siyah boncuk kilitli (beadlock) arazi jantı (dış yüz +X)
  torna([[RJ - 0.005, -W * 0.86], [RJ - 0.005, W * 0.78]], JANT_SIYAH, M.JANT_KOYU, L >= 2 ? 24 : 14);
  y.ayar(JANT_SIYAH, M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(RJ - 0.012, RJ - 0.035, 0.032, L >= 2 ? 24 : 14).rotateZ(Math.PI / 2).translate(W * 0.56, 0, 0));
  y.ayar('#08090a', M.SIYAH);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    y.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.012, L >= 2 ? 10 : 6).rotateZ(Math.PI / 2).translate(W * 0.69, Math.cos(a) * 0.145, Math.sin(a) * 0.145));
  }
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
  y.ayar('#1d1f23', M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(0.068, 0.075, 0.052, L >= 2 ? 16 : 10).rotateZ(Math.PI / 2).translate(W * 0.74, 0, 0));
  y.ayar('#b8541c', M.SATEN);
  y.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.016, 10).rotateZ(Math.PI / 2).translate(W * 0.94, 0, 0));
  y.ayar(CIVATA_R, M.KROM);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    y.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.018, 6).rotateZ(Math.PI / 2).translate(W * 0.78, Math.cos(a) * 0.050, Math.sin(a) * 0.050));
  }
  y.s = 1; // fren diski ve kaliper: sabit (disk dönel simetrik, dönmemesi görünmez); stepne örneğinde ikisi de gizlenir
  y.ayar('#6d7177', M.DISK);
  y.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.022, L >= 2 ? 22 : 12).rotateZ(Math.PI / 2).translate(-0.02, 0, 0));
  y.ayar('#3c3f45', M.KALIPER);
  y.yKutu(-0.018, 0.125, -0.085, 0.055, 0.072, 0.15, 0.016, 1);
  y.s = 0;
  return y;
}

// ---------------------------------------------------------------------------------------------
// Hareketli tekil silecek geometrisi (yerel +X bıçak ekseni: 0 → 0.58 m; +Z camdan dışa normal) (#113.7)
// z = 0 düzlemi camın 7 mm önündedir; lastik süpürge (r = 0.10..0.58 m) z = -0.004..+0.004 m ile cama 3–7 mm yaklaşır.
// ---------------------------------------------------------------------------------------------
function silecekGeometrisi(az) {
  const y = new Yigin();
  // 1) Pivot mafsal kapağı (r = 0)
  y.ayar('#121417', M.SATEN);
  y.geo(new THREE.CylinderGeometry(0.016, 0.019, 0.016, az ? 8 : 12).rotateX(Math.PI / 2).translate(0, 0, 0.008));
  y.yKutu(0.018, 0, 0.011, 0.044, 0.022, 0.014, 0.005, 1);
  // 2) Metal silecek kolu (pivot r = 0.02'den bıçak orta klipsine r = 0.33'e hafif kavisle yükselir)
  y.ayar('#16181c', M.SATEN);
  y.boru([0.025, -0.003, 0.012], [0.18, -0.002, 0.017], 0.0048, 6);
  y.boru([0.18, -0.002, 0.017], [0.33, 0.0, 0.014], 0.0040, 6);
  // Orta bağlantı klipsi
  y.yKutu(0.33, 0, 0.011, 0.036, 0.014, 0.010, 0.003, 1);
  // 3) Esnek aero bıçak sırtı (r = 0.10 .. 0.58 m -> toplam boy 0.58 m, cam-camur.js BIC0=0.10..BOY=0.58 ile birebir!)
  const bOrta = (SILECEK_BIC0 + SILECEK_BOY) * 0.5, bUzun = SILECEK_BOY - SILECEK_BIC0;
  y.ayar('#101215', M.PLASTIK);
  y.yKutu(bOrta, 0, 0.006, bUzun, 0.010, 0.006, 0.002, 1);
  // 4) İnce kauçuk süpürge dudağı (cam yüzeyine bakan alt kenar, 6–8 mm öndeki bıçak hattı)
  y.ayar('#08090a', M.LASTIK);
  y.kutu(SILECEK_BIC0, SILECEK_BOY, -0.0018, 0.0018, -0.001, 0.004);
  return y.geometri();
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

  const U = {
    uKir: { value: 0 },
    uToz: { value: 0 },
    uKar: { value: 0 },
    uKarSicrama: { value: 0 },
    uKarTeker: { value: 0 },
    uCamurDoku: { value: YEDEK_CAMUR },
    uSicramaDoku: { value: YEDEK_SICRAMA },
    uLastikRenk: { value: YEDEK_LASTIK_R },
    uLastikNormal: { value: YEDEK_NORMAL },
  };

  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.4, 1.0) };

  // Gövde boyası: kaput parlamasını kontrollü tutan clearcoat (#111.4)
  const boyaM = new THREE.MeshPhysicalMaterial({
    color: C(renk),
    metalness: 0.20,
    roughness: 0.38,
    clearcoat: 0.62,
    clearcoatRoughness: 0.12,
    normalScale: new THREE.Vector2(0.16, 0.16),
  });
  boyaMalzemeBagla(boyaM, U);

  // Dış ayrıntı malzemesi (disMi = 1 köşelerinde çamur/toz/kar; disMi = 0 iç köşelerinde sıfır kir!)
  const ayrM = kesifAyrintiMalzemesi(lamba.uL, uSabit, U);
  // Direksiyon, eller, ön kollar, sürücü ve silecekler için kir gölgelendiricisi hiç olmayan temiz malzeme (#111.3)
  const temizIcM = ayrintiMalzemesi(lamba.uL, uSabit);

  const uCamIc = { value: 1.0 };
  const camM = new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, opacity: 1.0, roughness: 0.03, metalness: 0.0,
    depthWrite: false, side: THREE.DoubleSide,
  });
  camM.userData.outlineParameters = { visible: false };
  camM.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uCamIc = uCamIc;
    sh.uniforms.uKar = U.uKar;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCamP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCamP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uCamIc;
uniform float uKar;
varying vec3 vCamP;
float cHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cHash(i), cHash(i + vec2(1,0)), f.x), mix(cHash(i + vec2(0,1)), cHash(i + vec2(1,1)), f.x), f.y);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      bool fritMi = diffuseColor.a >= 0.88;
      diffuseColor.a *= fritMi ? 1.0 : uCamIc;
      // #112.6: Ön camda k > 0.5 iken alt köşelerde beyaz yarı saydam buzlanma
      if (!fritMi && uKar > 0.5 && vCamP.z > 0.34 && vCamP.y > 1.24) {
        float kBuz = smoothstep(0.50, 1.0, uKar);
        float altY = 1.0 - smoothstep(1.255, 1.58, vCamP.y);
        float koseX = smoothstep(0.28, 0.74, abs(vCamP.x));
        float tabanSerit = (1.0 - smoothstep(1.255, 1.34, vCamP.y)) * 0.45;
        float fn = cNoise(vCamP.xy * 26.0) * 0.6 + cNoise(vCamP.xy * 68.0 + 3.1) * 0.4;
        float buz = clamp((altY * koseX + tabanSerit) * (0.62 + 0.55 * fn) * kBuz, 0.0, 0.76);
        buz = smoothstep(0.14, 0.68, buz) * 0.68;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.89, 0.94), buz);
        diffuseColor.a = max(diffuseColor.a, buz * mix(1.0, 0.72, 1.0 - uCamIc));
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (uKar > 0.5 && vCamP.z > 0.34) roughnessFactor = mix(roughnessFactor, 0.55, smoothstep(0.5, 1.0, uKar) * (1.0 - smoothstep(1.26, 1.52, vCamP.y)) * smoothstep(0.32, 0.74, abs(vCamP.x)));`);
  };
  camM.customProgramCacheKey = () => 'agrida-kesif-cam-v2';

  // Dış CC0 dokuları eşzamansız bağla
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
      else if (tur === 'tavan_boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'direk') { ayr.ayar(SIYAH_R, M.SATEN); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
      else { ayr.ayar(PLASTIK_SIYAH, M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }

      if (!tur.startsWith('cam')) { ic.ayar(b === 4 ? TAVAN_IC : DIREK_IC, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.014, true); }
    }

    // Ön cam tabanı havalandırma ızgarası (sabit silecek boruları kaldırıldı; aşağıda hareketli ağ olarak ekleniyor!)
    const Pw = [], Nw = [], nw = az ? 8 : 18;
    for (let q = 0; q <= nw; q++) { const r = ustYuzey(Z_CAM_ON + 0.03, -0.76 + 1.52 * q / nw); Pw.push(r.p); Nw.push(r.n); }
    ayr.ayar('#0e1012', M.DOKULU); ayr.serit(Pw, Nw, 0.075, 0.003);
  }

  // ============================ 3) KAPAKLI KAPUT, 5 KAPI, DODİKLER, KAYA KORUMASI ============================
  {
    const mKaput = new THREE.Matrix4().makeRotationX(0.052).setPosition(0, 1.236, 1.50);
    boya.yKutu(0, 0, 0, 1.02, 0.052, 1.00, 0.022, az ? 1 : 2, mKaput);
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(0, 1.272, 1.12, 0.60, 0.016, 0.15, 0.006, 1);
    for (const s of [1, -1]) {
      const P = [], N = [], n = az ? 8 : 16;
      for (let q = 0; q <= n; q++) { const z = Z_CAM_ON + 0.04 + (2.06 - Z_CAM_ON) * (q / n); const r = ustYuzey(z, s * (kesit(z).xb - 0.02)); P.push(r.p); N.push(r.n); }
      ayr.ayar('#07080a', M.SIYAH); ayr.serit(P, N, 0.005, 0.0014);
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.yKutu(s * 0.835, 1.18, 1.92, 0.045, 0.075, 0.045, 0.008, 1);
    }

    const c = az ? 0.6 : 1.0;
    ayr.ayar('#07080a', M.SIYAH);
    yolYan(ayr, [[0.86, 1.21], [0.86, 0.42]], c, 0.005, 0.0014);
    yolYan(ayr, [[-0.08, 1.22], [-0.08, 0.40]], c, 0.005, 0.0014);
    yolYan(ayr, [[-1.02, 1.23], [-1.02, 0.88]], c, 0.005, 0.0014);
    yolYan(ayr, [[0.86, 0.40], [-1.02, 0.40]], c, 0.005, 0.0014);
    for (const zk of [0.12, -0.82]) {
      for (const s of [1, -1]) {
        const r = yanYuzey(zk, 1.11, s < 0);
        ayr.ayar('#0a0b0d', M.SIYAH);
        ayr.yKutu(r.p[0] + s * 0.006, 1.11, zk, 0.02, 0.048, 0.17, 0.006, 1);
        ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
        ayr.yKutu(r.p[0] + s * 0.024, 1.11, zk, 0.028, 0.036, 0.16, 0.008, 1);
      }
    }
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

  // Geniş cıvatalı siyah çamurluk dodikleri + paçalıklar + marşpiyel ve kaya koruma barları
  for (const s of [1, -1]) {
    for (const zc of [AKS, -AKS]) {
      const sh = new THREE.Shape(), rIc = 0.475, rDis = 0.595, a0 = 0.10, a1 = Math.PI - 0.10;
      const segD = az ? 10 : 18;
      for (let i = 0; i <= segD; i++) {
        const a = a0 + (a1 - a0) * (i / segD);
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
      g.rotateY(-Math.PI / 2);
      g.translate(s > 0 ? 0.985 : -0.850, R, zc);
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.geo(g);

      if (!az) {
        ayr.ayar(CIVATA_R, M.ALU);
        for (let i = 1; i < 8; i++) {
          const a = a0 + 0.12 + (a1 - a0 - 0.24) * (i / 8);
          const duz = 1.0 - 0.055 * Math.pow(Math.sin(a), 4);
          const cz = zc + Math.cos(a) * 0.555, cy = R + Math.sin(a) * 0.555 * duz;
          ayr.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6).rotateZ(Math.PI / 2).translate(s * 0.988, cy, cz));
        }
      }
      ayr.ayar('#101113', M.LASTIK);
      ayr.kutu(s * 0.68, s * 0.97, 0.17, 0.44, zc - 0.59, zc - 0.565);
    }

    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(s * 0.90, 0.34, 0.0, 0.09, 0.11, 2.02, 0.015, 1);
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.boru([s * 0.96, 0.275, 0.96], [s * 0.96, 0.275, -0.96], 0.026, az ? 6 : 10);
    ayr.boru([s * 1.015, 0.285, 0.86], [s * 1.015, 0.285, -0.86], 0.022, az ? 6 : 10);
    for (const zb of [0.86, 0.0, -0.86]) {
      ayr.boru([s * 0.88, 0.28, zb], [s * 1.015, 0.285, zb], 0.020, 6);
    }
    ayr.ayar('#2e3136', M.ALU_MAT);
    ayr.kutu(s * 0.93, s * 1.02, 0.304, 0.314, -0.82, 0.82);
  }

  // ============================ 4) ÖN YÜZ: DÜZ IZGARA, YUVARLAK LED FARLAR, VİNÇLİ TAMPON ============================
  const farNoktalari = [];
  {
    const zOn = onYuz.z(0, 0.96) - 0.016;
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(0, 0.965, zOn, 1.46, 0.34, 0.08, 0.042, az ? 1 : 2);
    ayr.ayar('#070809', M.SIYAH);
    ayr.kutu(-0.44, 0.44, 0.825, 1.105, zOn + 0.015, zOn + 0.042);
    ayr.ayar('#383c42', M.SATEN);
    for (const yy of [1.055, 0.965, 0.875]) {
      ayr.yKutu(0, yy, zOn + 0.046, 0.86, 0.034, 0.024, 0.008, 1);
    }
    ayr.ayar('#16181b', M.SIYAH);
    for (const xx of [-0.23, 0, 0.23]) ayr.kutu(xx - 0.012, xx + 0.012, 0.825, 1.105, zOn + 0.028, zOn + 0.044);

    for (const s of [1, -1]) {
      const fx = s * 0.575, fy = 0.975, fz = zOn + 0.038;
      farNoktalari.push(nokta3(fx, fy, fz + 0.03));
      ayr.ayar('#090a0c', M.PARLAK_SIYAH);
      ayr.geo(new THREE.CylinderGeometry(0.118, 0.112, 0.036, az ? 14 : 24).rotateX(Math.PI / 2).translate(fx, fy, fz));
      ayr.ayar('#cfd6de', M.REFLEKTOR);
      ayr.geo(new THREE.CylinderGeometry(0.096, 0.088, 0.018, az ? 14 : 24).rotateX(Math.PI / 2).translate(fx, fy, fz + 0.012));
      ayr.ayar('#f4f7ff', M.LED, K.GUNDUZ);
      ayr.geo(new THREE.TorusGeometry(0.102, 0.009, 6, az ? 16 : 28).translate(fx, fy, fz + 0.022));
      ayr.ayar('#fff9eb', M.LED, K.FAR);
      ayr.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.016, az ? 12 : 20).rotateX(Math.PI / 2).translate(fx, fy + 0.012, fz + 0.018));
      ayr.yKutu(fx, fy - 0.036, fz + 0.020, 0.095, 0.022, 0.012, 0.005, 1);
      ayr.ayar('#ff981a', M.LED, s > 0 ? K.SOL : K.SAG);
      ayr.yKutu(s * 0.745, 0.855, fz + 0.016, 0.075, 0.028, 0.02, 0.006, 1);
    }

    const zTam = 2.29;
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.yKutu(0, 0.62, zTam, 1.32, 0.24, 0.26, 0.025, az ? 1 : 2);
    for (const s of [1, -1]) {
      const mK = new THREE.Matrix4().makeRotationY(-s * 0.22).setPosition(s * 0.78, 0.65, zTam - 0.07);
      ayr.ayar(CELIK_R, M.SATEN);
      ayr.yKutu(0, 0, 0, 0.42, 0.21, 0.22, 0.022, 1, mK);
      ayr.ayar('#fff3d6', M.LED, K.FAR);
      ayr.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 12).rotateX(Math.PI / 2), mK.clone().multiply(new THREE.Matrix4().makeTranslation(0.02 * s, 0, 0.105)));
      ayr.ayar(KOYU_CELIK, M.SATEN);
      ayr.yKutu(s * 0.46, 0.58, zTam + 0.13, 0.055, 0.075, 0.06, 0.01, 1);
      ayr.ayar(KIRMIZI_HALKA, M.SATEN);
      ayr.geo(new THREE.TorusGeometry(0.044, 0.013, 6, 14).rotateY(Math.PI / 2).translate(s * 0.46, 0.545, zTam + 0.165));
    }
    ayr.ayar(KOYU_CELIK, M.SATEN);
    for (const s of [1, -1]) ayr.boru([s * 0.42, 0.73, zTam + 0.04], [s * 0.36, 0.94, zTam + 0.02], 0.026, 8);
    ayr.boru([0.36, 0.94, zTam + 0.02], [-0.36, 0.94, zTam + 0.02], 0.026, 8);

    ayr.ayar('#2e3238', M.ALU_MAT);
    ayr.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.36, 12).rotateZ(Math.PI / 2).translate(0, 0.67, zTam + 0.04));
    ayr.ayar('#6f757d', M.ALU);
    ayr.geo(new THREE.CylinderGeometry(0.073, 0.073, 0.24, 14).rotateZ(Math.PI / 2).translate(0, 0.67, zTam + 0.04));
    ayr.ayar(ALU_KORUMA, M.ALU);
    ayr.yKutu(0, 0.64, zTam + 0.138, 0.24, 0.07, 0.026, 0.01, 1);
    ayr.ayar('#111214', M.SIYAH);
    ayr.kutu(-0.08, 0.08, 0.628, 0.652, zTam + 0.13, zTam + 0.154);
    ayr.ayar('#d2d6dc', M.ALU);
    ayr.geo(new THREE.TorusGeometry(0.032, 0.010, 6, 12, Math.PI * 1.45).translate(0.02, 0.625, zTam + 0.175));
    ayr.ayar(KIRMIZI_HALKA, M.KUMAS);
    ayr.kutu(0.01, 0.055, 0.54, 0.61, zTam + 0.172, zTam + 0.182);

    ayr.ayar(ALU_KORUMA, M.ALU_MAT);
    const skA = [-0.52, 0.50, zTam + 0.09], skB = [0.52, 0.50, zTam + 0.09], skC = [0.48, 0.30, 1.72], skD = [-0.48, 0.30, 1.72];
    ayr.dortgen(skA, skD, skC, skB);
    ayr.dortgen(skA, skB, skC, skD);
  }

  // ============================ 5) SAĞ ŞNORKEL + PLATFORM TAVAN BAGAJI ============================
  {
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    ayr.yKutu(-0.885, 1.19, 1.24, 0.08, 0.10, 0.34, 0.02, 1);
    ayr.boru([-0.905, 1.21, 1.09], [-0.885, 1.32, 0.94], 0.042, 8);
    ayr.boru([-0.885, 1.32, 0.94], [-0.795, 1.93, 0.38], 0.040, 8);
    ayr.yKutu(-0.79, 1.985, 0.39, 0.11, 0.11, 0.17, 0.022, 1);
    ayr.ayar('#070809', M.SIYAH);
    ayr.kutu(-0.835, -0.745, 1.945, 2.02, 0.47, 0.482);
  }

  {
    const yR = 1.995, zR0 = 0.32, zR1 = -1.84, xR = 0.68;
    ayr.ayar(KOYU_CELIK, M.SATEN);
    for (const s of [1, -1]) {
      for (const zf of [0.20, -0.76, -1.72]) {
        const yT = PR.ycl(zf) - 0.02;
        ayr.kutu(s * (xR - 0.03), s * (xR + 0.025), yT, yR, zf - 0.04, zf + 0.04);
      }
      ayr.yKutu(s * xR, yR, (zR0 + zR1) * 0.5, 0.045, 0.042, zR0 - zR1, 0.008, 1);
      ayr.boru([s * xR, yR + 0.055, zR0 - 0.08], [s * xR, yR + 0.055, zR1 + 0.06], 0.014, 6);
    }
    const slatSay = az ? 5 : 9;
    for (let i = 0; i < slatSay; i++) {
      const zs = zR1 + 0.08 + (zR0 - zR1 - 0.16) * (i / (slatSay - 1));
      ayr.yKutu(0, yR - 0.004, zs, xR * 2, 0.024, 0.065, 0.004, 1);
    }
    ayr.dortgen([-xR, yR - 0.03, zR0 + 0.05], [xR, yR - 0.03, zR0 + 0.05], [xR - 0.04, yR + 0.045, zR0 - 0.03], [-xR + 0.04, yR + 0.045, zR0 - 0.03]);
    ayr.ayar('#0d0f12', M.PARLAK_SIYAH);
    ayr.yKutu(0, yR + 0.038, zR0 + 0.035, 1.08, 0.062, 0.065, 0.012, 1);
    ayr.ayar('#fffaf0', M.LED, K.FAR);
    ayr.kutu(-0.50, 0.50, yR + 0.020, yR + 0.056, zR0 + 0.064, zR0 + 0.072);

    for (let b = 0; b < 2; b++) {
      const bz = -1.12 - b * 0.40, bx = -0.36;
      ayr.ayar(BIDON_RENK, M.SATEN);
      ayr.yKutu(bx, yR + 0.11, bz, 0.34, 0.19, 0.32, 0.028, az ? 1 : 2);
      ayr.ayar('#2e3828', M.DOKULU);
      ayr.kutu(bx - 0.11, bx + 0.11, yR + 0.202, yR + 0.208, bz - 0.10, bz + 0.10);
      ayr.ayar(KIRMIZI_HALKA, M.PLASTIK);
      ayr.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 8).translate(bx + 0.11, yR + 0.21, bz + 0.10));
      ayr.ayar('#111214', M.KUMAS);
      ayr.kutu(bx - 0.18, bx + 0.18, yR + 0.01, yR + 0.212, bz - 0.022, bz + 0.022);
    }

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
  const stopNoktalari = [];
  {
    const zAr = arkaYuz.z(0, 0.95);
    ayr.ayar('#07080a', M.SIYAH);
    ayr.kutu(-0.74, 0.74, 0.62, 0.63, zAr - 0.006, zAr + 0.004);
    for (const sx of [-0.74, 0.74]) ayr.kutu(sx - 0.004, sx + 0.004, 0.62, 1.25, zAr - 0.006, zAr + 0.004);
    ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
    for (const hy of [0.76, 1.14]) ayr.yKutu(-0.70, hy, zAr - 0.02, 0.12, 0.055, 0.04, 0.008, 1);
    ayr.yKutu(0.62, 1.06, zAr - 0.022, 0.15, 0.042, 0.042, 0.008, 1);
    ayr.ayar('#ff1e24', M.LED, K.STOP);
    ayr.yKutu(0, 1.905, Z_ARKA_CAM_UST - 0.05, 0.34, 0.026, 0.03, 0.006, 1);

    for (const s of [1, -1]) {
      const lx = s * 0.825, lz = zAr - 0.012;
      stopNoktalari.push(nokta3(lx, 1.07, lz - 0.035));
      ayr.ayar(PLASTIK_SIYAH, M.DOKULU);
      ayr.yKutu(lx, 0.96, lz, 0.12, 0.42, 0.045, 0.014, 1);
      ayr.ayar('#e61c24', M.LED, K.STOP);
      ayr.yKutu(lx, 1.07, lz - 0.018, 0.088, 0.15, 0.02, 0.008, 1);
      ayr.ayar('#ff981a', M.LED, s > 0 ? K.SOL : K.SAG);
      ayr.yKutu(lx, 0.93, lz - 0.018, 0.088, 0.075, 0.02, 0.006, 1);
      ayr.ayar('#f5f5f0', M.LED, K.GERI);
      ayr.yKutu(lx, 0.83, lz - 0.018, 0.088, 0.068, 0.02, 0.006, 1);
    }

    const sx = -0.10, sy = 1.04, sz = zAr - 0.165;
    ayr.ayar(KOYU_CELIK, M.SATEN);
    ayr.yKutu(sx, sy - 0.04, zAr - 0.025, 0.28, 0.24, 0.06, 0.012, 1);
    const kProf = [
      [0.0, -0.140], [0.355, -0.140], [0.392, -0.112], [0.404, -0.02],
      [0.404, 0.05], [0.390, 0.115], [0.335, 0.138], [0.14, 0.138],
    ].map(([r, z_]) => new THREE.Vector2(r, z_));
    ayr.ayar('#1b1d21', M.DERI);
    const stepneG = new THREE.LatheGeometry(kProf, az ? 20 : 32).rotateX(Math.PI / 2);
    stepneG.computeVertexNormals();
    stepneG.translate(sx, sy, sz);
    ayr.geo(stepneG);
    ayr.ayar('#1d2025', M.DERI);
    ayr.geo(new THREE.CircleGeometry(0.358, az ? 20 : 32).rotateY(Math.PI).translate(sx, sy, sz - 0.141));
    ayr.ayar('#2e333a', M.KUMAS);
    ayr.geo(new THREE.TorusGeometry(0.362, 0.008, 6, az ? 18 : 28).translate(sx, sy, sz - 0.136));
    ayr.ayar(CELIK_R, M.SATEN);
    ayr.geo(new THREE.CylinderGeometry(0.105, 0.115, 0.016, az ? 14 : 22).rotateX(Math.PI / 2).translate(sx, sy, sz - 0.145));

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

    ayr.ayar(CELIK_R, M.ALU);
    ayr.yKutu(0.84, 1.24, zAr - 0.03, 0.05, 0.05, 0.06, 0.008, 1);
    ayr.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.065, 8).translate(0.85, 1.28, zAr - 0.045));
    ayr.ayar('#111214', M.SATEN);
    ayr.boru([0.85, 1.31, zAr - 0.045], [0.83, 2.26, zAr - 0.09], 0.0045, 5, 0.002);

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

    ayr.ayar('#16181a', M.DOKULU);
    for (const s of [1, -1]) ayr.kutu(s * 0.42, s * 0.51, 0.34, 0.48, -2.18, 2.16);
    ayr.ayar('#1f2124', M.SATEN);
    for (const zc of [AKS, -AKS]) {
      ayr.boru([-0.72, R, zc], [0.72, R, zc], 0.044, 8);
      ayr.geo(new THREE.SphereGeometry(0.135, 10, 8).translate(zc > 0 ? -0.16 : 0.0, R, zc + (zc > 0 ? -0.04 : 0.04)));
    }
    ayr.boru([0, 0.38, -AKS + 0.12], [0, 0.38, AKS - 0.12], 0.034, 6);
  }

  // ============================ 7) PLAKALAR ============================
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

  // ============================ 8) İÇ MEKÂN (Ayrı temiz malzeme + disMi = 0 köşe işareti, kir/kar sıfır!) ============================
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
      torpidoDerin: 0.16, // dik ön cam tabanı göze yakın (z 0.92): ekranlar camın en az 6 cm gerisinde kalsın (#117)
      onCamY: (z) => PR.ycl(Math.max(Z_CAM_UST, Math.min(Z_CAM_ON, z))) - 0.014,
      tema: {
        vurgu: '#c85a1e', ortam: '#ff9e44', dikis: '#c85a1e',
        koltukYan: KOLTUK_YAN, koltukOrta: KOLTUK_ORTA, desen: '#2f2a25',
        tavan: TAVAN_IC, torpido: TORP_R, kumas: '#2d2a27',
        duzTaban: false, surusKipi: '4x4 ARAZI', ekranVurgu: '#e07828',
      },
    },
  });
  // ÖNEMLİ (#111.3): aracIciKur'a kir gölgelendiricili ayrM yerine temizIcM veriyoruz → direksiyon, eller, kollar ve sürücü hiç kirlenmez!
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, temizIcM, lamba.mat, {
    tur: 'suv', goz: GOZ, en: 1.62, yTaban, yCamAlt: 1.22, yTavan: 1.90, zOnCamAlt: Z_CAM_ON, zOnCamUst: Z_CAM_UST,
    direksiyonR: 0.19, direksiyonIleri: 0.56, direksiyonAsagi: 0.36, kolonEgim: 0.34, maxKmh: 180, maxRpm: 5000,
    yalnizSurucu: true, ibreler: kok?.ibreler, icGorunum: kok?.icGorunum, koltuklarDisarda: true, tavansiz: true,
  }, { mobil });
  kok.direksiyonuGiydir(icSon.direksiyon);
  ic.agAktar(icAg);
  ic.agAktar(lamAg, { lamba: true, malzeme: M.LENS }); // kabin içi tavan/gösterge lambaları da disMi = 0 (ic) içinde!

  {
    const zR = -0.68, yR = yTaban + 0.07, sg = az ? 1 : 2;
    ic.ayar(KOLTUK_YAN, M.DERI);
    ic.yKutu(0, yR + 0.13, zR + 0.04, 1.38, 0.16, 0.50, 0.04, sg);
    const egim = new THREE.Matrix4().makeRotationX(-0.20);
    const mS = (dx, dy, dz) => new THREE.Matrix4().makeTranslation(dx, yR + 0.21, zR - 0.21).multiply(egim).multiply(new THREE.Matrix4().makeTranslation(0, dy, dz));
    ic.yKutu(0, 0, 0, 1.38, 0.56, 0.11, 0.04, sg, mS(0, 0.27, 0));
    for (const xh of [0.44, 0, -0.44]) ic.yKutu(0, 0, 0, 0.24, 0.13, 0.09, 0.03, sg, new THREE.Matrix4().makeTranslation(xh, 0, 0).multiply(mS(0, 0.64, -0.01)));
    ic.ayar(HALI_R, M.HALI);
    ic.kutu(-0.76, 0.76, yTaban + 0.08, yTaban + 0.11, Z_CAM_ARKA + 0.04, -0.92);
    for (const s of [1, -1]) {
      ic.ayar('#1f2022', M.PLASTIK);
      ic.kutu(s * 0.74, s * 0.84, yTaban + 0.08, 1.21, Z_CAM_ARKA + 0.04, -0.10);
    }
  }

  // ============================ 9) HAREKETLİ ÇİFT SİLECEK AĞI (#113.7) ============================
  // Ön cam düzlemi tabanı B = (0, PR.ycl(Z_CAM_ON), Z_CAM_ON), yukarı birim vektör eS (s ekseni), dışa birim normal eN
  const camY0 = PR.ycl(Z_CAM_ON), camY1 = PR.ycl(0.54);
  const silEs = new THREE.Vector3(0, camY1 - camY0, 0.54 - Z_CAM_ON).normalize(); // cam boyunca yukarı (+s)
  const silEx = new THREE.Vector3(1, 0, 0);                                       // cam düzleminde +x
  const silEn = new THREE.Vector3().crossVectors(silEx, silEs).normalize();       // camdan dışa dik normal (+0.63 Y, +0.78 Z)
  const silecekIM = new THREE.InstancedMesh(silecekGeometrisi(az), temizIcM, 2);
  silecekIM.name = 'kesif_silecekler';
  silecekIM.frustumCulled = false;
  silecekIM.castShadow = !mobil;
  const _silBx = new THREE.Vector3(), _silBy = new THREE.Vector3(), _silP = new THREE.Vector3(), _silM = new THREE.Matrix4();
  function silecekAyarla(a = 0) {
    const aa = Math.max(0, Math.min(1, Number(a) || 0));
    const th = Math.PI - aa * SILECEK_ACI; // a = 0 → π (−x'e yatık), a = 1 → π − 1.95 (yukarı ve biraz +x'e)
    const ct = Math.cos(th), st = Math.sin(th);
    // Bıçak ekseni (+X_yerel) = cos(θ)·eX + sin(θ)·eS; düzlem içi dik (+Y_yerel) = −sin(θ)·eX + cos(θ)·eS; dış normal (+Z_yerel) = eN
    _silBx.copy(silEx).multiplyScalar(ct).addScaledVector(silEs, st);
    _silBy.copy(silEx).multiplyScalar(-st).addScaledVector(silEs, ct);
    for (let i = 0; i < 2; i++) {
      // Pivot: x = 0.60 ve x = -0.06, tabandan s = 0.03 m yukarıda, camın 7 mm (6–8 mm) önünde!
      _silP.set(SILECEK_PIVOT[i], camY0, Z_CAM_ON).addScaledVector(silEs, SILECEK_S0).addScaledVector(silEn, 0.007);
      _silM.makeBasis(_silBx, _silBy, silEn).setPosition(_silP);
      silecekIM.setMatrixAt(i, _silM);
    }
    silecekIM.instanceMatrix.needsUpdate = true;
  }
  silecekAyarla(0);

  // ============================ 10) 4 TEKERLEK VE BİRLEŞİK ÇİZİM AĞLARI ============================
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

  // Dış ayrıntı (ayr -> disMi = 1.0) ve iç kabin (ic -> disMi = 0.0) köşe işaretiyle birleşir (#111.3)
  const nDis = ayr.P.length / 3, nIc = ic.P.length / 3;
  const birlesik = new Yigin();
  birlesik.ekle(ayr); birlesik.ekle(ic);
  const ayrGeo = birlesik.geometri();
  const disDizi = new Float32Array(nDis + nIc);
  disDizi.fill(1.0, 0, nDis);
  disDizi.fill(0.0, nDis, nDis + nIc);
  ayrGeo.setAttribute('disMi', new THREE.BufferAttribute(disDizi, 1));
  const ayrMesh = new THREE.Mesh(ayrGeo, ayrM);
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

  grup.add(govde, ayrMesh, camMesh, plakaMesh, tekerIM, silecekIM);
  ortamBagla(govde, [[boyaM, 0.72], [ayrM, 1.0], [temizIcM, 0.9], [camM, 2.0], [tekerM, 0.85]]);

  lamba.guncelle({});
  const donusAci = [0, 0, 0, 0];

  return {
    grup,
    govde,
    R,
    farNoktalari,
    stopNoktalari,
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
    karAyarla(k = 0) {
      U.uKar.value = Math.max(0, Math.min(1, Number(k) || 0));
    },
    // karda sürüş: tekerin dişine dolan kar ve alt gövdeye sıçrayan kar (0..1)
    karSurusAyarla(teker = 0, sicrama = 0) { U.uKarTeker.value = Math.max(0, Math.min(1, teker)); U.uKarSicrama.value = Math.max(0, Math.min(1, sicrama)); },
    silecekAyarla,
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

// arac-kesif2.js (yeni gövde) bu malzeme ve parçaları kullanır
export { boyaMalzemeBagla, kesifAyrintiMalzemesi, kesifTekerMalzemesi, kesifTekerYigini, silecekGeometrisi, YEDEK_CAMUR, YEDEK_SICRAMA, YEDEK_LASTIK_R, YEDEK_NORMAL };
