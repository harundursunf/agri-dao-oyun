// Ezilen kar ve çamur (4x4): aracın çevresinde 32 m'lik bir pencerede, tekerlerin içine gömüldüğü yumuşak katman.
// Karda (yerdeki kar ≥ %30) arazinin üstünde ~22 cm taze kar, çamurda (zemin.camur) ~20 cm çamur. Tekerin altı katmanda oluk açar
// (düz tabanlı, kenarı yuvarlak), yanlara kar/çamur iter (kabarma); tekerin geçtiği yer arkada iz olarak kalır. Oluk zemine
// inerse dibinde ıslak toprak görünür. Böylece teker zemine gömülüp içinden geçmez: katmanın içine batar, yanlarında oluk kalır.
// Toprak ve stabilize yolda ince katman, asfalt, bina, yaya alanı ve engelde katman yok.
//
// Veri:
//  - kaba ızgara (0,5 m; telefonda 1 m): görünen zemin yüksekliği, kar uygunluğu (yol/bina dışı 0..1), çamur — kayan pencere
//    (halka adresleme: dünya hücresi mod K); pencere 2 m kayınca yalnız giren şeritler sorgulanır.
//  - ince ızgara (12,5 cm; telefonda 25 cm): oluk derinliği ve kabarma (RGBA8) — kayan pencere, giren hücreler sıfırlanır.
// Ağ (N×N köşe) gölgelendiricide yerine oturur: yükseklik = zemin + katman − oluk + kabarma, normal komşu farklarından.
// Fizik (surus.js camurDerinlik): çamurda tekerin bastığı yüzey = zemin + çamur katmanı; batma bu katmanın içinde kalır.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { HAVA_U, KAR_FOTO, PROFIL, KAR_RENK_GLSL } from './stiller/ortak.js';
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
  // Pencere dışına taşan dolu hücreleri tek sayı olarak sakla. Bellek yol uzadıkça büyümez.
  const iz32 = new Uint32Array(iz.buffer), gecmis = new Map(), sinir = mobil ? 5000 : 18000;
  const anahtar = (i,j) => j*16777216+i;
  const izT = new THREE.DataTexture(iz, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  izT.minFilter = izT.magFilter = THREE.NearestFilter; izT.generateMipmaps = false; izT.needsUpdate = true;
  const kb = new Float32Array(K * K * 4);
  const kbT = new THREE.DataTexture(kb, K, K, THREE.RGBAFormat, THREE.FloatType);
  kbT.minFilter = kbT.magFilter = THREE.NearestFilter; kbT.generateMipmaps = false; kbT.needsUpdate = true;
  const CAMUR = { value: null }, CAMUR_N = { value: null };
  const temas = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -10, 0));
  karFotoYukle();
  doku('camur_renk').then((t) => { CAMUR.value = t; });
  if (!mobil) doku('camur_normal', { renk:false }).then(t => { CAMUR_N.value = t; });

  const U = {
    tEzKaba: { value: kbT }, tEzIz: { value: izT },
    uEzIO: { value: new THREE.Vector2() }, // ince pencere başlangıcı (hücre no)
    uEzMerkez: { value: new THREE.Vector2() }, // ızgaraya yuvarlanmamış araç konumu
    uEzKar: HAVA_U.kar, uEzIslak: HAVA_U.islaklik, uEzSaat: HAVA_U.zaman, uEzTemas: {value:temas}, uEzInce: { value: 0 }, // 1: binek araç lastiği (ince desenli iz)
  };

  // ---- ağ: N×N hücre (köşeler tam sayı konumlu: hücre no farkı) ----
  const P = new Float32Array((N + 1) * (N + 1) * 3), I = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = (j * (N + 1) + i) * 3; P[k] = i; P[k + 2] = j; }
  // Telefon: araçtan 11,8 m ötesi zaten saydam (gecis); pencere aracın 1,3 m'ye kadar gerisinde kalır. Çizilen daire bu payla 13,3 m, köşeler hiç işlenmez.
  const daire = mobil ? (13.3 / H) ** 2 : Infinity;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if ((i + 0.5 - N / 2) ** 2 + (j + 0.5 - N / 2) ** 2 > daire) continue; const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3));
  g.setIndex(I);

  const f = (v) => v.toFixed(5);
  const YUK_GLSL = `
uniform sampler2D tEzKaba; uniform sampler2D tEzIz; uniform vec2 uEzIO; uniform float uEzKar, uEzIslak;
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
  float yol = clamp(k.w-1.,0.,1.);
  float nem = max(k.b,yol*uEzIslak*.48*(1.-smoothstep(.05,.3,uEzKar)));
  float camD = 0.2 * smoothstep(0.2, 0.7, nem);
  float D = max(karD, camD) * kenar;
  float kazi = min(t.r * ${f(KAZI_EN)} * kenar, D + 0.01), kab = min(.65*D,t.g * ${f(KABARMA_EN)} * kenar);
  cam = k.w < 0.999 ? -1.0 : nem;
  return vec4(k.r + D - kazi + kab, D, kazi, kab);
}`;

  // saydam sırada çizilir (opaklık 1, derinlik yazar): aynı yükseklikteki saydam çamur örtüsünden (0,5) sonra gelsin, onu örtsün
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, transparent: true, depthWrite: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var, tEzCamur: CAMUR, tEzCamurN: CAMUR_N });
    if (!mobil) s.uniforms.tKarFotoN = KAR_FOTO.normal;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${YUK_GLSL}\nvarying vec3 vEzW; varying vec4 vEzV; varying float vEzCam; varying float vEzYol;`)
      .replace('#include <beginnormal_vertex>', `
vec2 ezCi = uEzIO + position.xz; float ezCam, ezC2;
vec4 ezV = ezYuk(ezCi, ezCam);
vEzYol = clamp(ezKaba(ezCi * ${f(H)}).w-1.,0.,1.);
float ezX1 = ezYuk(ezCi + vec2(1.0, 0.0), ezC2).x, ezX0 = ezYuk(ezCi - vec2(1.0, 0.0), ezC2).x;
float ezZ1 = ezYuk(ezCi + vec2(0.0, 1.0), ezC2).x, ezZ0 = ezYuk(ezCi - vec2(0.0, 1.0), ezC2).x;
vec3 objectNormal = normalize(vec3(-(ezX1 - ezX0) / ${f(2 * H)}, 1.0, -(ezZ1 - ezZ0) / ${f(2 * H)}));
vEzW = vec3(ezCi.x * ${f(H)}, ezV.x, ezCi.y * ${f(H)}); vEzV = ezV; vEzCam = ezCam;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vEzW;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vEzW; varying vec4 vEzV; varying float vEzCam; varying float vEzYol;
uniform sampler2D tEzIz; uniform vec4 uEzTemas[4]; uniform float uEzSaat;
uniform float uEzKar, uEzInce; uniform sampler2D tKarFoto; uniform float uKarFotoVar; uniform sampler2D tEzCamur;
uniform vec2 uEzMerkez;
${KAR_RENK_GLSL}
${mobil ? '' : 'uniform sampler2D tKarFotoN; uniform sampler2D tEzCamurN;'}
float ezIslak = 0.0, ezKarM = 0.0, ezSu = 0.0;
vec2 ezDalga = vec2(0.);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if ((vEzV.y < 0.006 && vEzV.w < 0.004) || vEzCam < -0.001) discard; // katman yok (yol, bina, kenar) ya da veri henüz yok
{
  // Kare pencerenin son 3 metresinde yüzey zemine eğiliyor. Bu eğim
  // görünmeden önce alttaki sabit zemine geç. Olukları daha uzun tut.
  float uzaklik = distance(vEzW.xz, uEzMerkez);
  float izPayi = smoothstep(0.001, 0.025, max(vEzV.z, vEzV.w));
  float gecis = smoothstep(mix(3.5, 8.0, izPayi), 11.8, uzaklik);
  if (1.0 - gecis < 0.002) discard; // görünmeyecek nokta: dokular okunmadan
  // kışın çamur yalnız ıslak orta kısımda görünür (kenarı karın altında); yazın çamur her yerde
  float camG = mix(1.,smoothstep(0.7, 0.92, vEzCam),smoothstep(0.3, 0.8, uEzKar));
  vec3 kar = vec3(0.0), cam = vec3(0.0); vec4 ct = vec4(0.0); // yalnız payı olan yüzeyin dokusu okunur
  if (camG < 1.0) kar = kisKarRengi(vEzW.xz);
  if (camG > 0.0) { ct = texture2D(tEzCamur, vEzW.xz / 3.2) * 0.65 + texture2D(tEzCamur, vEzW.xz / 11.0 + 0.4) * 0.35;
  cam = mix(vec3(dot(ct.rgb, vec3(0.3, 0.59, 0.11))), ct.rgb, 0.5) * vec3(0.98, 0.88, 0.74) * mix(vec3(0.85), vec3(0.55, 0.5, 0.46), smoothstep(0.6, 1.0, vEzCam)); }
  float sikis = smoothstep(0.01, 0.12, vEzV.z);                                    // teker sıkıştırdı
  float dibe = smoothstep(vEzV.y - 0.07, vEzV.y - 0.01, vEzV.z) * step(0.03, vEzV.z); // oluk zemine indi
  vec3 c = mix(kar * mix(1.0, 0.78, sikis) * mix(vec3(1.0), vec3(0.92, 0.95, 1.0), sikis), cam * mix(1.0, 0.72, sikis), camG);
  c = mix(c, vec3(0.085, 0.066, 0.05), dibe * (1.0 - camG) * 0.85);                // karın altındaki ıslak toprak
  if (camG>.5 || uEzInce>.5) {
  // Tek hücreye sıkışan dişler için enine konum ve diş fazını pikselde tamamla.
  vec2 hucre = floor(vEzW.xz / ${f(H)} + .5);
  vec4 iz = texelFetch(tEzIz,ivec2(mod(hucre,${f(N)})),0);
  vec2 ofset = vEzW.xz - hucre*${f(H)};
  float aci = floor(iz.b*255.+.5) * .0245436926;
  vec2 ileri = vec2(sin(aci),cos(aci));
  float paket = floor(iz.a*255.+.5);
  float enine = (floor(paket/16.)-7.5)*.05 + dot(ofset,vec2(ileri.y,-ileri.x));
  float adim = .319;
  float faz = mod(paket,16.)/16. + (dot(ofset,ileri)+abs(enine)*.55)/adim;
  float dis = (1.-smoothstep(.10,.17,abs(fract(faz)-.5))) * smoothstep(.015,.065,vEzV.z)*step(.001,iz.r);
  if (uEzInce>.5) { // binek lastiği: boyuna iki kanal ve sık enine kılcallar; uzakta düz görünür
    float yakin = 1.-smoothstep(5.,15.,distance(cameraPosition,vEzW));
    float kanal = 1.-smoothstep(.006,.016,abs(abs(enine)-.036));
    float kilcal = smoothstep(.27,.36,abs(fract(faz*5.-abs(enine)*2.6)-.5))*(1.-smoothstep(.07,.105,abs(enine)));
    dis = max(kanal,kilcal*.75)*smoothstep(.03,.08,vEzV.z)*step(.001,iz.r)*yakin;
    c *= 1.-.17*dis*(1.-camG);
  }
  if (camG>.5) {
  float ezik = smoothstep(.02,.13,vEzV.z);
  c *= (1.-.43*dis)*(1.-.24*ezik);
  // Su düzensiz çukurlarda birikir. Her lastik ilk temasından sonra büyüyen halkalar bırakır.
  float cukur = texture2D(tEzCamur,vEzW.xz*.13+.27).g;
  // Dokunun doğrusal yeşil kanalının ortancası 0,027. Açık sırtları suyun dışında tut.
  float alcalti=clamp((.028-ct.g)*6.+(.029-cukur)*11.,-.26,.17);
  float dalgaBoyu=sin(vEzW.x*.92+cos(vEzW.z*1.27))*cos(vEzW.z*.77+vEzW.x*.31);
  ezSu = smoothstep(.54,.72,vEzCam+.145*ezik+alcalti+.095*dalgaBoyu-.07*dis);
  if(ezSu>.015){
    for(int i=0;i<4;i++){
      vec2 fark=vEzW.xz-uEzTemas[i].xy;
      float r=length(fark), yas=max(0.,uEzSaat-uEzTemas[i].z);
      float dalga=r-1.48*yas;
      float guc=exp(-13.*dalga*dalga-1.65*yas)*uEzTemas[i].w;
      ezDalga+=fark/max(.05,r)*cos(34.*dalga)*guc;
    }
    c=mix(c,vec3(.055,.043,.035),ezSu*.46);
  }
  diffuseColor.a *= mix(1.,smoothstep(.015,.105,vEzV.y)*(.62+.38*ezik),vEzYol);
  }
  }
  diffuseColor.a *= 1.0 - gecis;
  if (diffuseColor.a < 0.002) discard;
  diffuseColor.rgb = c;
  ezIslak = max(camG * (0.5 + 0.5 * sikis), dibe * 0.7);
  ezKarM = (1.0 - camG) * (1.0 - dibe);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(mix(0.92, 0.41, ezIslak),.115,ezSu);`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${mobil ? '' : `
if (uKarFotoVar > 0.5 && ezKarM > 0.05) {
  vec3 kn = texture2D(tKarFotoN, vEzW.xz / 2.7).xyz * 2.0 - 1.0; kn.xy *= 0.8 * ezKarM;
  vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT));
  vec3 kB = -cross(normal, kT);
  normal = normalize(kT * kn.x + kB * kn.y + normal * max(0.25, kn.z));
}
if(ezIslak>.05){
  vec2 puruz=texture2D(tEzCamurN,vEzW.xz/3.2).xy*2.-1.;
  normal=normalize(normal+mat3(viewMatrix)*vec3(puruz.x,0.,puruz.y)*.53*ezIslak);
}`}
if(ezSu>.015){
  vec3 suN=normalize(mat3(viewMatrix)*vec3(ezDalga.x*.19,1.,ezDalga.y*.19));
  normal=normalize(mix(normal,suN,ezSu*.93));
}`).replace('#include <opaque_fragment>', `
#ifdef USE_FOG
  // Yatık bakışta gök daha kuvvetli yansır; dalga ve dişlerde yansıma kırılır.
  float aciSu=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float parlama=.046+.74*pow(1.-aciSu,3.);
  outgoingLight=mix(outgoingLight,fogColor,ezSu*parlama);
#endif
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ezilenZemin9' + (mobil ? 'm' : '');
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'ezilen_zemin'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false;
  mesh.renderOrder = 1.1; // Düz teker izi (1) yakın olukları örtmesin. Uzakta yalnız düz iz kalır.
  sahne.add(mesh);

  // ---- kaba ızgara doldurma ----
  const KO = [0, 0]; let kaba = false, karSay = 0, camurSay = 0, yolSay = 0;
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
    let kar = 1, cam = Math.max(0, Math.min(1, c0)), yol = 0;
    if (dizin?.icinde(x, z) || zemin.engelMi?.(x, z) || zemin.yayaMi?.(x, z)) { kar = 0; cam = 0; }
    else {
      if (zemin.yolUstunde?.(x, z)) kar = 0; // kasaba yolları
      const r = yolBul?.(x, z, 1.6);
      const tur = zemin.zeminTuru?.(x, z);
      if (r && (r.yol.yuzey === 'toprak' || r.yol.yuzey === 'stabilize') && tur !== 'asfalt' && tur !== 'buz') {
        yol = 1 - smo(-.18, 1.3, r.d);
      }
      if (r) kar *= smo(0.15, 1.5, r.d);
      if (tur === 'asfalt' || tur === 'buz') { kar = 0; cam = 0; }
    }
    if (!Number.isFinite(kar)) kar = 0;
    uy[k >> 2] = kar > 0 ? 1 : 0; kr[k >> 2] = kar;
    kb[k] = y; kb[k + 1] = kar; kb[k + 2] = cam; kb[k + 3] = 1 + yol; // w: 0 boş, 1 dolu, + yol payı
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
    karSay = camurSay = yolSay = 0;
    for (let k = 0; k < kb.length; k += 4) { if (kb[k + 1] > 0.05) karSay++; if (kb[k + 2] > 0.2) camurSay++; if(kb[k+3]>1) yolSay++; }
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
      for (let ci = yi; ci < yi + N; ci++) if (!satirEski || ci < oi || ci >= oi + N) {
        const k = r + mod(ci,N);
        if (!ilk && iz32[k]) {
          const eski = anahtar(oi+mod(ci-oi,N),oj+mod(cj-oj,N));
          gecmis.set(eski,iz32[k]);
          if (gecmis.size>sinir) gecmis.delete(gecmis.keys().next().value);
        }
        const yeni=anahtar(ci,cj);
        iz32[k]=gecmis.get(yeni)??0;
        if(iz32[k])gecmis.delete(yeni);
        sonBaski[k]=0;
      }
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
    const nem = Math.max(k[2],Math.max(0,k[3]-1)*HAVA_U.islaklik.value*.48*(1-smo(.05,.3,kar)));
    const D = Math.max(KAR_KATMAN * smo(0.3, 0.8, kar) * k[1], camurDerinlik(nem)) * kenar;
    const i = (mod(Math.round(z/H),N)*N+mod(Math.round(x/H),N))*4;
    return { y:k[0], D, oluk: Math.min(D,iz[i]*KAZI_EN/255), kabarma:Math.min(.65*D,iz[i+1]*KABARMA_EN/255), nem };
  }

  // ---- teker basması: kapsül (önceki → şimdiki temas noktası), düz tabanlı oluk + yanlarda kabarma ----
  const son = new Map();
  const KB_EN = mobil ? .44 : .32; // telefonda 25 cm aralıklı ağda sırt kaybolmasın
  // Hücre aynı tekerle temasını kesmeden ikinci kez sıkışmasın. Basınç kare hızına bağlı değil.
  const sonBaski = new Uint32Array(N*N);
  let sira = 0;
  const kirli = new Set();
  function bas(id, x, z, yAlt, ayar = null) {
    if (!ince || !kaba) return;
    const { y, D, nem } = katman(x, z);
    const W2 = (ayar?.en ?? .32)*.5, yumusak = ayar?.yumusak ?? .05; // yumusak: oluk yanağının eni; ince lastikte hücreden geniş olmazsa kenar tırtıklı çıkar
    U.uEzInce.value = ayar?.yumusak ? 1 : 0;
    const oran = ayar ? Math.min(.87,ayar.baski+.17*ayar.kayma) : .8;
    const kazi = D < .01 ? 0 : ayar ? D*oran : Math.max(Math.min(D + 0.01, y + D - yAlt), D*.8);
    let o = son.get(id);
    if (!o || Math.hypot(x - o[0], z - o[1]) > 3) o = [x, z, kazi, 0, -1];
    const dx=x-o[0], dz=z-o[1], L=Math.hypot(dx,dz);
    const yon=ayar?.yon ?? Math.atan2(dx,dz), sx=Math.sin(yon), cz=Math.cos(yon);
    const yol=o[3]+dx*sx+dz*cz;
    const damga=++sira;
    son.set(id,[x,z,kazi,yol,damga]);
    const halka=temas[id], saat=HAVA_U.zaman.value;
    if(halka && nem>.39 && L>.002 && saat-halka.z>.36) halka.set(x,z,saat,Math.min(1,ayar?.hiz*.19 || .55));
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
          const tekrar=sonBaski[k>>2]===o[4];
          sonBaski[k>>2]=damga;
          const eski=iz[k]*KAZI_EN/255;
          const sinir=Math.max(kazT,Math.min(D,kazT/Math.max(.1,oran))*.96);
          const baski=ayar && !tekrar && eski>.008 ? Math.max(kazT,eski+(sinir-eski)*.46) : kazT;
          const kz = baski * (1 - smo(W2 - yumusak, W2, d));
          const v = Math.min(255, Math.round((kz / KAZI_EN) * 255));
          if (v > iz[k]) { iz[k] = v; degisti = true; }
          if (!tekrar && v>0) {
            const yan=(px-x)*cz-(pz-z)*sx;
            const ilerleme=yol+(px-x)*sx+(pz-z)*cz;
            iz[k+2]=mod(Math.round(yon*256/(2*Math.PI)),256);
            iz[k+3]=Math.max(0,Math.min(15,Math.round(yan/.05+7.5)))*16+mod(Math.round(ilerleme/.319*16),16);
            degisti=true;
          }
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
      U.uEzMerkez.value.set(x, z);
      if (!kabaMerkezle(x, z) && eksik.size) { // boş kalan noktaları karede en çok 64 tane yeniden dene
        // yalnız bir nokta gerçekten dolduysa yumuşat ve dokuyu gönder (veri hiç gelmeyen noktalar her karede iş çıkarmasın)
        let n = 0, doldu = false; for (const [, [ci, cj]] of eksik) { if (kabaDoldur(ci, cj)) doldu = true; if (++n >= 64) break; }
        if (doldu) { karYumusat(); kbT.needsUpdate = true; }
      }
      inceMerkezle(x, z);
      gonder();
      mesh.visible = (karSay > 0 && HAVA_U.kar.value > 0.3) || camurSay > 0 || (yolSay>0 && HAVA_U.islaklik.value>.42);
    },
    bas, // (teker no, temas x, z, tekerin alt noktası y)
    birak(id) { son.delete(id); },
    yenile() { kaba = false; }, // hava/çamur değişince kaba ızgarayı baştan doldur
    durum: () => ({ eksik: eksik.size, karSay, camurSay, KO: [...KO], IO: [...IO] }), // deneme
  };
}
