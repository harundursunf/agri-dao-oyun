// Ezilen kar ve çamur (4x4): aracın çevresinde 32 m'lik bir pencerede, tekerlerin içine gömüldüğü yumuşak katman.
// Karda (yerdeki kar ≥ %30) arazinin üstünde ~22 cm taze kar, çamurda (zemin.camur) ~20 cm çamur. Tekerin altı katmanda oluk açar
// (düz tabanlı, kenarı yuvarlak), yanlara kar/çamur iter (kabarma); tekerin geçtiği yer arkada iz olarak kalır. Oluk zemine
// inerse dibinde ıslak toprak görünür. Böylece teker zemine gömülüp içinden geçmez: katmanın içine batar, yanlarında oluk kalır.
// Yol (köy yolu ve kasaba yolları), bina, yaya alanı ve engelde katman yok (oradan aşağısı görünmez, kesik kalır).
//
// Veri:
//  - kaba ızgara (0,5 m; telefonda 1 m): görünen zemin yüksekliği, kar uygunluğu (yol/bina dışı 0..1), çamur — kayan pencere
//    (halka adresleme: dünya hücresi mod K); pencere 2 m kayınca yalnız giren şeritler sorgulanır.
//  - ince ızgara (12,5 cm; telefonda 25 cm): oluk derinliği ve kabarma (RGBA8) — kayan pencere, giren hücreler sıfırlanır.
// Ağ (N×N köşe) gölgelendiricide yerine oturur: yükseklik = zemin + katman − oluk + kabarma, normal komşu farklarından.
// Fizik (surus.js camurDerinlik): çamurda tekerin bastığı yüzey = zemin + çamur katmanı; batma bu katmanın içinde kalır.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { HAVA_U, KAR_FOTO, PROFIL } from './stiller/ortak.js';
import { camurDerinlik, KAR_KATMAN } from './surus.js';
import { karFotoYukle } from './kis-zemin.js';

const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
const KAZI_EN = 0.5, KABARMA_EN = 0.25; // RGBA8 ölçekleri (m)

export function ezilenZeminKur(ctx, { mobil = false, yolBul = null } = {}) {
  const { sahne, zemin } = ctx;
  const dizin = ctx.d?.dizin;
  const N = mobil ? 128 : 256, H = mobil ? 0.25 : 0.125;   // ince: 32 m
  const K = mobil ? 56 : 88, KH = mobil ? 1.0 : 0.5;       // kaba: 56 m / 44 m; 2 m'de bir kayar → ince pencereyi (32 m + 1 m kayma) her an kaplar
  const yuzey = (x, z) => Math.max(zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z), zemin.gorunurY?.(x, z) ?? -1e9);

  // ---- dokular ----
  const iz = new Uint8Array(N * N * 4);
  const izT = new THREE.DataTexture(iz, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  izT.minFilter = izT.magFilter = THREE.NearestFilter; izT.generateMipmaps = false; izT.needsUpdate = true;
  const kb = new Float32Array(K * K * 4);
  const kbT = new THREE.DataTexture(kb, K, K, THREE.RGBAFormat, THREE.FloatType);
  kbT.minFilter = kbT.magFilter = THREE.NearestFilter; kbT.generateMipmaps = false; kbT.needsUpdate = true;
  const CAMUR = { value: null };
  karFotoYukle();
  doku('camur_renk').then((t) => { CAMUR.value = t; });

  const U = {
    tEzKaba: { value: kbT }, tEzIz: { value: izT },
    uEzIO: { value: new THREE.Vector2() }, // ince pencere başlangıcı (hücre no)
    uEzKar: HAVA_U.kar,
  };

  // ---- ağ: N×N hücre (köşeler tam sayı konumlu: hücre no farkı) ----
  const P = new Float32Array((N + 1) * (N + 1) * 3), I = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = (j * (N + 1) + i) * 3; P[k] = i; P[k + 2] = j; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3));
  g.setIndex(I);

  const f = (v) => v.toFixed(5);
  const YUK_GLSL = `
uniform sampler2D tEzKaba; uniform sampler2D tEzIz; uniform vec2 uEzIO; uniform float uEzKar;
vec4 ezKaba(vec2 w) {
  vec2 c = w / ${f(KH)}, b = floor(c), q = c - b;
  vec4 a = texelFetch(tEzKaba, ivec2(mod(b, ${f(K)})), 0), e = texelFetch(tEzKaba, ivec2(mod(b + vec2(1.0, 0.0), ${f(K)})), 0);
  vec4 o = texelFetch(tEzKaba, ivec2(mod(b + vec2(0.0, 1.0), ${f(K)})), 0), u = texelFetch(tEzKaba, ivec2(mod(b + vec2(1.0, 1.0), ${f(K)})), 0);
  return mix(mix(a, e, q.x), mix(o, u, q.x), q.y);
}
// ci: dünya ince hücre no; dönen: x yükseklik, y katman kalınlığı, z oluk, w kabarma
vec4 ezYuk(vec2 ci, out float cam) {
  vec4 k = ezKaba(ci * ${f(H)});
  vec4 t = texelFetch(tEzIz, ivec2(mod(ci, ${f(N)})), 0);
  vec2 l = ci - uEzIO;
  float kenar = smoothstep(0.0, ${f(3 / H)}, min(min(l.x, l.y), min(${f(N)} - l.x, ${f(N)} - l.y))); // pencere kenarında söner
  float karD = ${f(KAR_KATMAN)} * smoothstep(0.3, 0.8, uEzKar) * k.g;
  float camD = 0.2 * smoothstep(0.2, 0.7, k.b);
  float D = max(karD, camD) * kenar;
  float kazi = min(t.r * ${f(KAZI_EN)}, D + 0.03), kab = t.g * ${f(KABARMA_EN)} * kenar;
  cam = k.w < 0.999 ? -1.0 : k.b; // doldurulmamış kaba nokta: parça atılır
  return vec4(k.r + D - kazi + kab, D, kazi, kab);
}`;

  // saydam sırada çizilir (opaklık 1, derinlik yazar): aynı yükseklikteki saydam çamur örtüsünden (0,5) sonra gelsin, onu örtsün
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, transparent: true, depthWrite: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var, tEzCamur: CAMUR });
    if (!mobil) s.uniforms.tKarFotoN = KAR_FOTO.normal;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${YUK_GLSL}\nvarying vec3 vEzW; varying vec4 vEzV; varying float vEzCam;`)
      .replace('#include <beginnormal_vertex>', `
vec2 ezCi = uEzIO + position.xz; float ezCam, ezC2;
vec4 ezV = ezYuk(ezCi, ezCam);
float ezX1 = ezYuk(ezCi + vec2(1.0, 0.0), ezC2).x, ezX0 = ezYuk(ezCi - vec2(1.0, 0.0), ezC2).x;
float ezZ1 = ezYuk(ezCi + vec2(0.0, 1.0), ezC2).x, ezZ0 = ezYuk(ezCi - vec2(0.0, 1.0), ezC2).x;
vec3 objectNormal = normalize(vec3(-(ezX1 - ezX0) / ${f(2 * H)}, 1.0, -(ezZ1 - ezZ0) / ${f(2 * H)}));
vEzW = vec3(ezCi.x * ${f(H)}, ezV.x, ezCi.y * ${f(H)}); vEzV = ezV; vEzCam = ezCam;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vEzW;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vEzW; varying vec4 vEzV; varying float vEzCam;
uniform float uEzKar; uniform sampler2D tKarFoto; uniform float uKarFotoVar; uniform sampler2D tEzCamur;
${mobil ? '' : 'uniform sampler2D tKarFotoN;'}
float ezIslak = 0.0, ezKarM = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if ((vEzV.y < 0.006 && vEzV.w < 0.004) || vEzCam < -0.001) discard; // katman yok (yol, bina, kenar) ya da veri henüz yok
{
  vec3 kar = uKarFotoVar > 0.5 ? clamp((texture2D(tKarFoto, vEzW.xz / 2.7).rgb * 0.6 + texture2D(tKarFoto, vEzW.xz / 9.3 + vec2(0.37, 0.71)).rgb * 0.4) * 1.42, 0.0, 1.0) * vec3(1.0, 0.995, 0.985) : vec3(0.93, 0.95, 0.98);
  vec4 ct = texture2D(tEzCamur, vEzW.xz / 3.2) * 0.65 + texture2D(tEzCamur, vEzW.xz / 11.0 + 0.4) * 0.35;
  vec3 cam = mix(vec3(dot(ct.rgb, vec3(0.3, 0.59, 0.11))), ct.rgb, 0.5) * vec3(0.98, 0.88, 0.74) * mix(vec3(0.85), vec3(0.55, 0.5, 0.46), smoothstep(0.6, 1.0, vEzCam));
  float sikis = smoothstep(0.01, 0.12, vEzV.z);                                    // teker sıkıştırdı
  float dibe = smoothstep(vEzV.y - 0.07, vEzV.y - 0.01, vEzV.z) * step(0.03, vEzV.z); // oluk zemine indi
  // kışın çamur yalnız ıslak orta kısımda görünür (kenarı karın altında); yazın çamur her yerde
  float camG = smoothstep(0.2, 0.55, vEzCam) * mix(1.0, smoothstep(0.7, 0.92, vEzCam), smoothstep(0.3, 0.8, uEzKar));
  vec3 c = mix(kar * mix(1.0, 0.78, sikis) * mix(vec3(1.0), vec3(0.92, 0.95, 1.0), sikis), cam * mix(1.0, 0.72, sikis), camG);
  c = mix(c, vec3(0.085, 0.066, 0.05), dibe * (1.0 - camG) * 0.85);                // karın altındaki ıslak toprak
  diffuseColor.rgb = c;
  ezIslak = max(camG * (0.5 + 0.5 * sikis), dibe * 0.7);
  ezKarM = (1.0 - camG) * (1.0 - dibe);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(0.9, 0.3, ezIslak);`);
    if (!mobil) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uKarFotoVar > 0.5 && ezKarM > 0.05) {
  vec3 kn = texture2D(tKarFotoN, vEzW.xz / 2.7).xyz * 2.0 - 1.0; kn.xy *= 0.8 * ezKarM;
  vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT));
  vec3 kB = -cross(normal, kT);
  normal = normalize(kT * kn.x + kB * kn.y + normal * max(0.25, kn.z));
}`);
  };
  m.customProgramCacheKey = () => 'ezilenZemin1' + (mobil ? 'm' : '');
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'ezilen_zemin'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false;
  mesh.renderOrder = 0.6; // çamur örtüsünden (0,5) sonra, teker izlerinden (1) önce: izler katmanın altında kalır
  sahne.add(mesh);

  // ---- kaba ızgara doldurma ----
  const KO = [0, 0]; let kaba = false, karSay = 0, camurSay = 0;
  // kar uygunluğu: uy sert (0/1: yol, bina, yaya alanı, engel dışı), kr köy yolu kenarındaki yumuşak çarpan, dm en yakın
  // uygunsuz hücreye uzaklık (hücre). Katman kalınlığı uygunsuz yerin kenarında 0'dan başlayıp 2 m'de tam olur: kasabada
  // yol/kaldırım/bina kenarında 22 cm'lik dik, testere dişli set yerine yumuşak yatık kenar.
  const uy = new Uint8Array(K * K), kr = new Float32Array(K * K), dm = new Float32Array(K * K), YR = Math.round(2 / KH);
  function karYumusat() {
    const [oi, oj] = KO;
    dm.fill(99);
    for (let cj = oj; cj < oj + K; cj++) {
      const r0 = mod(cj, K) * K;
      for (let ci = oi; ci < oi + K; ci++) {
        const k = r0 + mod(ci, K);
        if (uy[k]) continue;
        dm[k] = 0;
        // yalnız sınır hücreleri damgalar (komşularından biri uygunsa)
        const kom = (a, b) => { const ii = ci + a, jj = cj + b; return ii >= oi && ii < oi + K && jj >= oj && jj < oj + K && uy[mod(jj, K) * K + mod(ii, K)]; };
        if (!(kom(1, 0) || kom(-1, 0) || kom(0, 1) || kom(0, -1))) continue;
        for (let b = -YR; b <= YR; b++) {
          const jj = cj + b; if (jj < oj || jj >= oj + K) continue;
          const r = mod(jj, K) * K;
          for (let a = -YR; a <= YR; a++) { const ii = ci + a; if (ii < oi || ii >= oi + K) continue; const q = r + mod(ii, K), dd = Math.hypot(a, b); if (dd < dm[q]) dm[q] = dd; }
        }
      }
    }
    for (let k = 0; k < K * K; k++) kb[k * 4 + 1] = uy[k] ? kr[k] * smo(0.4, YR, dm[k]) : 0;
  }
  const eksik = new Map(); // geçersiz değer dönen (köy verisi yüklenirken) noktalar: sonraki karelerde yeniden
  function kabaDoldur(ci, cj) {
    const x = ci * KH, z = cj * KH, k = (mod(cj, K) * K + mod(ci, K)) * 4;
    const y = yuzey(x, z), c0 = zemin.camur?.(x, z) ?? 0;
    if (!Number.isFinite(y) || !Number.isFinite(c0)) { kb[k + 3] = 0; uy[k >> 2] = 0; kr[k >> 2] = 0; eksik.set(k, [ci, cj]); return false; } // boş: çizilmez
    eksik.delete(k);
    let kar = 1, cam = Math.max(0, Math.min(1, c0));
    if (dizin?.icinde(x, z) || zemin.engelMi?.(x, z) || zemin.yayaMi?.(x, z)) { kar = 0; cam = 0; }
    else {
      if (zemin.yolUstunde?.(x, z)) kar = 0; // kasaba yolları
      const r = yolBul?.(x, z, 1.6); // köy yolları: kaplamada yok, kenardan 1,5 m'de tam kalınlık
      if (r) kar *= smo(0.15, 1.5, r.d);
      if (kar > 0 && zemin.zeminTuru?.(x, z) === 'asfalt') kar = 0;
    }
    if (!Number.isFinite(kar)) kar = 0;
    uy[k >> 2] = kar > 0 ? 1 : 0; kr[k >> 2] = kar;
    kb[k] = y; kb[k + 1] = kar; kb[k + 2] = cam; kb[k + 3] = 1; // w: dolu (doldurulmamış nokta çizilmez); g: karYumusat yeniden yazar
    return true;
  }
  function kabaMerkezle(x, z) {
    const yi = Math.round(x / KH) - K / 2, yj = Math.round(z / KH) - K / 2;
    if (kaba && Math.abs(yi - KO[0]) < 2 / KH && Math.abs(yj - KO[1]) < 2 / KH) return false;
    const [oi, oj] = KO, ilk = !kaba;
    KO[0] = yi; KO[1] = yj; kaba = true;
    for (let cj = yj; cj < yj + K; cj++) {
      const satirEski = !ilk && cj >= oj && cj < oj + K;
      for (let ci = yi; ci < yi + K; ci++) if (!satirEski || ci < oi || ci >= oi + K) kabaDoldur(ci, cj);
    }
    for (const [k, [ci, cj]] of eksik) if (ci < yi || ci >= yi + K || cj < yj || cj >= yj + K) eksik.delete(k); // pencereden çıkanlar
    karYumusat();
    karSay = camurSay = 0;
    for (let k = 0; k < kb.length; k += 4) { if (kb[k + 1] > 0.05) karSay++; if (kb[k + 2] > 0.2) camurSay++; }
    kbT.needsUpdate = true;
    return true;
  }

  // ---- ince ızgara (oluk) ----
  const IO = [0, 0]; let ince = false, tamYukle = true;
  function inceMerkezle(x, z) {
    const yi = Math.round(x / H) - N / 2, yj = Math.round(z / H) - N / 2;
    if (ince && Math.abs(yi - IO[0]) < 1 / H && Math.abs(yj - IO[1]) < 1 / H) return;
    const [oi, oj] = IO, ilk = !ince;
    IO[0] = yi; IO[1] = yj; ince = true;
    for (let cj = yj; cj < yj + N; cj++) {
      const satirEski = !ilk && cj >= oj && cj < oj + N, r = mod(cj, N) * N;
      for (let ci = yi; ci < yi + N; ci++) if (!satirEski || ci < oi || ci >= oi + N) { const k = (r + mod(ci, N)) * 4; iz[k] = iz[k + 1] = iz[k + 2] = iz[k + 3] = 0; }
    }
    tamYukle = true;
    U.uEzIO.value.set(yi, yj);
  }

  // gölgelendiricinin JS kopyası: (x, z)'de görünen zemin ve katman kalınlığı (oluk hariç)
  const _kv = [0, 0, 0, 0];
  function kabaOku(x, z) {
    const c0 = x / KH, c1 = z / KH, bi = Math.floor(c0), bj = Math.floor(c1), qx = c0 - bi, qz = c1 - bj;
    for (let n = 0; n < 4; n++) {
      const v = (ii, jj) => kb[(mod(jj, K) * K + mod(ii, K)) * 4 + n];
      _kv[n] = (v(bi, bj) * (1 - qx) + v(bi + 1, bj) * qx) * (1 - qz) + (v(bi, bj + 1) * (1 - qx) + v(bi + 1, bj + 1) * qx) * qz;
    }
    return _kv;
  }
  function katman(x, z) {
    const k = kabaOku(x, z), kar = HAVA_U.kar.value;
    const li = x / H - IO[0], lj = z / H - IO[1];
    const kenar = smo(0, 3 / H, Math.min(li, lj, N - li, N - lj));
    return { y: k[0], D: Math.max(KAR_KATMAN * smo(0.3, 0.8, kar) * k[1], camurDerinlik(k[2])) * kenar };
  }

  // ---- teker basması: kapsül (önceki → şimdiki temas noktası), düz tabanlı oluk + yanlarda kabarma ----
  const son = new Map();
  const W2 = 0.16, KB_EN = 0.3; // lastik yarı genişliği (+pay), kabarma bandı
  const kirli = new Set();
  function bas(id, x, z, yAlt) {
    if (!ince || !kaba) return;
    const { y, D } = katman(x, z);
    // teker katmana basınca en az %80'ini sıkıştırır (süspansiyon oynasa da oluk derinliği düzgün); çamurda batma kadar
    const kazi = D < 0.01 ? 0 : Math.max(Math.min(D + 0.03, y + D - yAlt), D * 0.8);
    let o = son.get(id); son.set(id, [x, z, kazi]);
    if (!o || Math.hypot(x - o[0], z - o[1]) > 3) o = [x, z, kazi];
    if (kazi < 0.008 && o[2] < 0.008) return;
    const ax = o[0], az = o[1], ex = x - ax, ez = z - az, L2 = ex * ex + ez * ez;
    const R = W2 + KB_EN;
    const i0 = Math.floor((Math.min(ax, x) - R) / H), i1 = Math.ceil((Math.max(ax, x) + R) / H);
    const j0 = Math.floor((Math.min(az, z) - R) / H), j1 = Math.ceil((Math.max(az, z) + R) / H);
    for (let cj = j0; cj <= j1; cj++) {
      if (cj < IO[1] || cj >= IO[1] + N) continue;
      const r = mod(cj, N) * N; let degisti = false;
      for (let ci = i0; ci <= i1; ci++) {
        if (ci < IO[0] || ci >= IO[0] + N) continue;
        const px = ci * H, pz = cj * H;
        const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / L2)) : 0;
        const d = Math.hypot(px - (ax + ex * t), pz - (az + ez * t));
        if (d >= R) continue;
        const k = (r + mod(ci, N)) * 4;
        const kazT = o[2] + (kazi - o[2]) * t; // derinlik iki temas arasında yumuşak geçer (basamak olmasın)
        if (d < W2) {
          const kz = kazT * (1 - smo(W2 - 0.05, W2, d)); // kenarı yuvarlak düz taban
          const v = Math.min(255, Math.round((kz / KAZI_EN) * 255));
          if (v > iz[k]) { iz[k] = v; degisti = true; }
          if (d < W2 - 0.03 && iz[k + 1]) { iz[k + 1] = 0; degisti = true; } // tekerin altındaki kabarma ezilir
        } else if (iz[k] < 8) {
          const u = (d - W2) / KB_EN, kb_ = kazT * 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.5;
          const v = Math.min(255, Math.round((kb_ / KABARMA_EN) * 255));
          if (v > iz[k + 1]) { iz[k + 1] = v; degisti = true; }
        }
      }
      if (degisti) kirli.add(mod(cj, N));
    }
  }

  function gonder() {
    if (tamYukle) { tamYukle = false; kirli.clear(); izT.clearUpdateRanges(); izT.needsUpdate = true; return; } // pencere kaydı: hepsi
    if (!kirli.size) return;
    for (const r of kirli) izT.addUpdateRange(r * N * 4, N * 4); // yalnız değişen satırlar
    kirli.clear();
    izT.needsUpdate = true;
  }

  return {
    mesh,
    katman, // (x, z) → { y: görünen zemin, D: katman kalınlığı } (deneme)
    // her karede (arazi kipi): pencere aracı izler
    guncelle(x, z) {
      if (!kabaMerkezle(x, z) && eksik.size) { // boş kalan noktaları karede en çok 64 tane yeniden dene
        // yalnız bir nokta gerçekten dolduysa yumuşat ve dokuyu gönder (veri hiç gelmeyen noktalar her karede iş çıkarmasın)
        let n = 0, doldu = false; for (const [, [ci, cj]] of eksik) { if (kabaDoldur(ci, cj)) doldu = true; if (++n >= 64) break; }
        if (doldu) { karYumusat(); kbT.needsUpdate = true; }
      }
      inceMerkezle(x, z);
      gonder();
      mesh.visible = (karSay > 0 && HAVA_U.kar.value > 0.3) || camurSay > 0;
    },
    bas, // (teker no, temas x, z, tekerin alt noktası y)
    birak(id) { son.delete(id); },
    yenile() { kaba = false; }, // hava/çamur değişince kaba ızgarayı baştan doldur
    durum: () => ({ eksik: eksik.size, karSay, camurSay, KO: [...KO], IO: [...IO] }), // deneme
  };
}
