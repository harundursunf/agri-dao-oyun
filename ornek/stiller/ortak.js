// Üslupların ortak yardımcıları. Resim dosyası yok: doku da gök de kodla üretilir.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { doku } from '../varlik.js';
import { SEHIR_U, SEHIR_GLSL, SEHIR_BOYA } from '../sehir-zemin.js';
import { YER_KISIK } from '../ilce.js';
import { pusGLSL } from '../pus.js';
import { GERCEK_U, GERCEK_GLSL } from '../koy-gercek.js';
import { KAR_RENK_GLSL, KAR_FOTO } from './kar-renk.js';
import { gurultuU, GURULTU_GLSL } from '../gurultu-doku.js';

const cayirFoto = { value:null }, cayirHazir = { value:0 };
let cayirIstek;

// Malzemeye dünya konumuna bağlı, kodla üretilmiş yüzey dokusu ekler (parlaklık oynaması).
// katmanlar: [[ölçek_m, güç], ...]  ör. [[3, 0.1], [25, 0.12]]
// sari: büyük ölçekte (tarla lekeleri gibi) sarıya kayma gücü; sariOlcek: o lekelerin boyu (m)
// parke: { en, boy, harc (m), koyu (harç koyuluğu 0..1), oyna (taş başına ton oynaması) } → kilit taşı / plak döşeme;
// taş ekranda küçüldükçe desen söner (uzakta titreşmesin)
// kaya: true → arazide eğime bağlı kaya çıkıntıları, yamaç boyunca sel yarıntıları ve güneşte görünen kaba yüzey (normal bozma).
//   DEM 30 m olduğu için tepeler pürüzsüz "kum tepesi" gibi durmasın diye; kar örtüsünde yalnız çok dik sırtlar kayalaşır.
// Cihaz profili: ornek.js açılışta doldurur (telefon/tablet → mobil: hafif gölgelendiriciler, az nesne, gölgesiz)
export const PROFIL = { mobil: false, kalite: 'orta' }; // kalite (telefonda): dusuk | orta | yuksek

// Oyun içi dinamik hava ortak uniform'ları (tek derleme, çalışma zamanında gölgelendirici yeniden derlenmez!)
export const HAVA_U = (globalThis.__agridaHavaU ??= {
  islaklik: { value: 0 }, // 0..1: yağmurda ıslak, parlak asfalt + su birikintileri
  kar: { value: 0 },      // 0..1: karda arazi, damlar ve yolda yüzey normaline göre biriken beyaz örtü
  zaman: { value: 0 },    // sn: birikintide hafif damla titreşimi
});
HAVA_U.gunesYok ??= { value: 0 }; // 0..1: gündüz bulutun ardında kalan güneş (hava.js yazar); ıslak yerde güneş parlaması olmaz, gece far yansıması kalır. Nesneyi önce başka dosya kurmuş olabilir
// Fotoğraf dokulu kar (CC0 kar_renk / kar_normal, kis-zemin.js yükler): araziye düşen kar düz beyaz değil, gerçek kar yüzeyi.
// var = 0 iken (doku yok ya da yüklenmedi) eski düz kar rengi kalır.
// Arazi, yol, kar seti ve teker altındaki katman aynı kar rengini kullanır.
// Doku yalnız parlaklık ayrıntısı verir, mip seviyesi değişince renk kaymaz.
export { KAR_RENK_GLSL, KAR_FOTO }; // kar-renk.js: three'siz dosya, tarayıcısız denemeler de açabilsin

// Arazi verisinin bittiği yer (x0, z0, x1, z1): dağın tepesinden bakınca ova bıçakla kesilmiş gibi bitmesin, puslanıp ufka karışsın.
// agridagi-uzak.js yazar; yazılmamışsa etkisi yok. Kuzey ve doğuda 12 km, batı ve güneyde (Tendürek yakın) 3,5 km; yalnız kameradan alçak ve uzak yerde.
export const HARITA_SINIR = (globalThis.__agridaHaritaSinir ??= { value: new THREE.Vector4(-1e6, -1e6, 1e6, 1e6) });
// sis renginden ufuktaki gök rengine çarpan: açık günde gök sisten aydınlık, kapalı havada ve gece aynı (agridagi-hava.js yazar)
export const HARITA_UFUK = (globalThis.__agridaHaritaUfuk ??= { value: new THREE.Vector3(1, 1, 1) });

// yolYeni: yol-malzeme.js gölgelendiricisi ekleniyor; yol niteliği taşıyan ağlarda (vYolTur ≥ 1) eski ıslaklık kodu çalışmaz
// karFoto: karı fotoğraf dokusuyla çiz (KAR_FOTO); varsayılan yalnız arazi. karNormal: kar dokusunun normali (telefonda kapalı)
const GURULTU_HESAP = typeof location !== 'undefined' && new URLSearchParams(location.search).get('gurultu') === 'hesap'; // telefonda eski yol (önce/sonra kıyası)
export function dokuEkle(m, katmanlar, { sari = 0, sariOlcek = 250, parke = null, kaya = false, havaTur = 'genel', yolYeni = false, karFoto = havaTur === 'arazi', yerRenk = false } = {}) { // yerRenk: arazinin köşe rengi uydudan (yer-renk.js), yakındaki ot fotoğrafı onu örtmez
  if (PROFIL.mobil && PROFIL.kalite === 'dusuk') kaya = false; // düşük kalitede piksel başına gürültü hesabı yok
  const f = (v) => v.toFixed(4);
  const yolMu = havaTur === 'yol';
  const binaMu = havaTur === 'bina';
  const karNormal = karFoto && !PROFIL.mobil;
  const resimden = PROFIL.mobil && !GURULTU_HESAP; // telefonda pürüz hazır resimden okunur (gurultu-doku.js)
  const cayir = havaTur === 'arazi' && !(PROFIL.mobil && PROFIL.kalite === 'dusuk');
  if (cayir && typeof document !== 'undefined') {
    cayirIstek ??= doku('cayir_renk').then(t => {
      if (t) { cayirFoto.value=t; cayirHazir.value=1; }
    });
  }
  m.onBeforeCompile = (s) => {
    s.uniforms.uHavaIslak = HAVA_U.islaklik; if (!binaMu) s.uniforms.uGunesYok = HAVA_U.gunesYok;
    s.uniforms.uHavaKar = HAVA_U.kar;
    s.uniforms.uHavaZaman = HAVA_U.zaman;
    if (resimden) Object.assign(s.uniforms, gurultuU());
    if (havaTur === 'arazi') { s.uniforms.uHaritaSinir = HARITA_SINIR; s.uniforms.uHaritaUfuk = HARITA_UFUK; }
    if (karFoto) { s.uniforms.tKarFoto = KAR_FOTO.renk; s.uniforms.uKarFotoVar = KAR_FOTO.var; }
    if (karNormal) s.uniforms.tKarFotoN = KAR_FOTO.normal;
    if (cayir) Object.assign(s.uniforms, SEHIR_U); // kasaba içi zemin (sehir-zemin.js)
    if (cayir) { s.uniforms.tCayir = cayirFoto; s.uniforms.uCayir = cayirHazir; s.uniforms.uGercekAlan = GERCEK_U; }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDk;\nvarying vec3 vDkN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDkN = normalize(mat3(modelMatrix) * objectNormal);
        vec4 dk0 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          dk0 = instanceMatrix * dk0;
        #endif
        vDk = (modelMatrix * dk0).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vDk;
        varying vec3 vDkN;
        uniform float uHavaIslak;${binaMu ? '' : '\n        uniform float uGunesYok;'}
        uniform float uHavaKar;
        ${havaTur === 'arazi' ? 'uniform vec4 uHaritaSinir; uniform vec3 uHaritaUfuk;' : ''}
        uniform float uHavaZaman;
        ${cayir ? SEHIR_GLSL : ''}
        ${cayir ? 'uniform sampler2D tCayir; uniform float uCayir;\n' + GERCEK_GLSL : ''}
        ${karFoto ? 'uniform sampler2D tKarFoto; uniform float uKarFotoVar;' : ''}
        ${karNormal ? 'uniform sampler2D tKarFotoN;' : ''}
        ${karFoto ? KAR_RENK_GLSL : ''}
        float dkH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        ${resimden ? GURULTU_GLSL : `float dkN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
          return mix(mix(dkH(i), dkH(i + vec2(1.0, 0.0)), u.x), mix(dkH(i + vec2(0.0, 1.0)), dkH(i + vec2(1.0, 1.0)), u.x), u.y); }
        float dkF(vec2 p) { float t = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { t += a * dkN(p); p = p * 2.03 + 7.1; a *= 0.5; } return t; }`}
        ${kaya ? `
        // yükseklik alanından normal bozma (türev tabanlı tümsek). KOŞULSUZ çağrılır: dFdx/dFdy if içinde kalınca sönme çizgisinde tanımsız, siyah nokta (bkz. bina-cephe.js cTumsek)
        vec3 dkTumsek(vec3 p, vec3 n, float h, float k) {
          vec3 dpx = dFdx(p), dpy = dFdy(p); float dhx = dFdx(h), dhy = dFdy(h);
          if (k < 1e-4) return n; // uzakta kabartma yok; sırt çizgisinde türevler taşıp siyah nokta bırakıyordu
          vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1);
          vec3 s = max(abs(det), 1e-12) * n - k * sign(det) * (dhx * r1 + dhy * r2); float b = dot(s, s);
          return b > 1e-30 ? s * inversesqrt(b) : n;
        }` : ''}`)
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
        float dkYuk = 0.0, dkTumsekK = 0.0;
        ${kaya ? `{
          float egim = 1.0 - clamp(vDkN.y, 0.0, 1.0); // 0 düz · 0,1 ≈ 26° · 0,29 ≈ 45°
          float px = length(fwidth(vDk.xz)); // piksel başına metre: ince ayrıntı uzakta söner (titreşmesin)
          float yakinI = 1.0 - smoothstep(0.25, 0.9, px), yakinO = 1.0 - smoothstep(1.5, 6.0, px);
          vec2 cz = vDk.xz + (vec2(dkN(vDk.xz / 23.0), dkN(vDk.xz / 23.0 + 4.1)) - 0.5) * 16.0; // bükülmüş alan: düzgün desen olmasın
          float kN = dkF(cz / 11.0 + 5.3);
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), kar = smoothstep(0.42, 0.7, lum);
          float yamac = smoothstep(0.04, 0.14, egim);
          float volkan = smoothstep(2350.0, 3000.0, vDk.y) * (1.0 - kar); // Ağrı Dağı: bazalt bloklu, lav akıntılı volkanik yamaç
          // kaya: dik yerde keskin sınırlı çıkıntılar + orta eğimde yer yer kaya adaları
          float kayaM = smoothstep(0.155, 0.185, egim + (kN - 0.5) * 0.36 + volkan * 0.07); // dik yamaçta lekeli kaya, arada toprak
          float adaN = dkF(cz / 34.0 + 1.7), adaE = 0.72 - volkan * 0.12, adaG = max(smoothstep(0.05, 0.1, egim), volkan * 0.6) * 0.8;
          float kayaY = max(smoothstep(0.11, 0.23, egim + (kN - 0.5) * 0.36 + volkan * 0.07), smoothstep(adaE - 0.06, adaE + 0.08, adaN) * adaG); // tümsek için yumuşak maske
          kayaM = max(kayaM, smoothstep(adaE, adaE + 0.025, adaN) * adaG);
          kayaM *= mix(1.0, smoothstep(0.3, 0.36, egim + (kN - 0.5) * 0.1), kar); // karda yalnız dik sırtlar
          float ince = mix(0.5, dkN(cz / 1.9 + 9.1), yakinI);
          float dikey = smoothstep(0.4, 0.7, egim); // ~65° üstü: yatay izdüşümlü desen dikine uzar, çatlak/tümsek söner
          float catlak = smoothstep(0.9, 0.97, 1.0 - abs(dkN(cz / 3.2 + 1.3) * 2.0 - 1.0)) * (1.0 - smoothstep(0.05, 0.16, px)) * (1.0 - dikey); // kaya çatlakları: çizgi 10–30 cm, pikselden inceyken söner (yamaçta simsiyah kesik çizgi oluyordu)
          vec3 kayaR = mix(diffuseColor.rgb * vec3(0.62, 0.58, 0.55), vec3(0.15, 0.13, 0.115), 0.42) * (0.78 + 0.45 * ince) * (0.8 + 0.4 * kN) * (1.0 - 0.28 * catlak);
          kayaR = mix(kayaR, vec3(0.055, 0.05, 0.047) * (0.8 + 0.5 * ince) * (0.85 + 0.35 * kN), volkan * 0.65); // koyu bazalt
          diffuseColor.rgb *= 1.0 - 0.12 * yamac * (1.0 - kar) * smoothstep(0.55, 0.25, kN); // yamaçta hafif ton farkı
          diffuseColor.rgb = mix(diffuseColor.rgb, kayaR, kayaM);
          dkTumsekK = 0.9 * (1.0 - smoothstep(0.3, 1.1, px)) * (1.0 - dikey);
          ${resimden ? `if (dkTumsekK > 0.001) { dkYuk = dkNh(cz / 6.0) * 0.2 * yakinO; if (kayaY > 0.001) dkYuk += kayaY * (dkFh(cz / 11.0 + 5.3) * 1.3 + mix(0.5, dkNh(cz / 1.9 + 9.1), yakinI) * 0.3 - catlak * 0.06); }` : 'dkYuk = kayaY * (kN * 1.3 + ince * 0.3 - catlak * 0.06) + dkN(cz / 6.0) * 0.2 * yakinO;'}
        }` : ''}
        ${sari ? `diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 1.03, 0.80), ${f(sari)} * smoothstep(0.35, 0.65, dkF(vDk.xz / ${f(sariOlcek)} + 3.3)));` : ''}
        ${cayir ? SEHIR_BOYA : ''}
        ${cayir ? `// Gerçekçi köyün içi (koy-gercek.js): kum sarısı yerine kahverengi toprak, yer yer zeytin yeşili ve soluk kuru ot.
        float koyG = gercekM(vDk.xz) * smoothstep(0.80, 0.95, vDkN.y), koyOt = 0.5;
        if (koyG > 0.001) {
          float kA = dkF(vDk.xz / 38.0 + 2.7), kB = dkF(vDk.xz / 9.0 + 6.1), kC = dkF(vDk.xz / 2.3 + 1.9);
          koyOt = smoothstep(0.40, 0.58, kA * 0.55 + kB * 0.45);
          vec3 toprakR = mix(vec3(0.225, 0.158, 0.105), vec3(0.315, 0.238, 0.165), kB), otR = mix(vec3(0.255, 0.228, 0.108), vec3(0.385, 0.318, 0.178), smoothstep(0.35, 0.62, kC));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(toprakR, otR, koyOt) * (0.82 + 0.38 * kC), koyG * 0.72 * (1.0 - smoothstep(0.42, 0.7, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)))));
        }
        // Yakında fotoğraf ayrıntısı, uzakta özgün uydu örtüsü.
        float yakinOt = (1.-smoothstep(28.,106.,distance(cameraPosition,vDk))) * uCayir;
        yakinOt *= 1.0 - smoothstep(0.02, 0.30, uHavaKar);
        yakinOt *= 1.0 - sehirM;
        if(yakinOt>.001 && uHavaKar<.93){
          vec3 ot = texture2D(tCayir,vDk.xz*.17).rgb * vec3(1.1,.94,.71);
          if (koyG > 0.001) { float otL = dot(ot, vec3(0.3, 0.59, 0.11)); ot = mix(ot, diffuseColor.rgb * (0.30 + 3.1 * otL), koyG * mix(0.95, 0.72, koyOt)); } // köyde dokunun yalnız ayrıntısı
          ${yerRenk ? 'ot = mix(ot, diffuseColor.rgb * (0.30 + 3.1 * dot(ot, vec3(0.3, 0.59, 0.11))), 0.88);' : ''}
          float oran = smoothstep(.71,.94,vDkN.y)*(1.-smoothstep(.38,.74,diffuseColor.g));
          diffuseColor.rgb=mix(diffuseColor.rgb,ot,oran*yakinOt*.72);
        }` : ''}
        // Dinamik hava: ıslaklık (koyulaşma + yolda parlayan su birikintileri) ve yüzey normaline göre beyaz kar örtüsü
        float dkKarM = 0.0;${havaTur === 'arazi' && YER_KISIK < 1 ? `
        diffuseColor.rgb *= mix(${f(YER_KISIK)}, 1.0, smoothstep(0.44, 0.64, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)))); // gerçek yansıtma payı (ilce.js); dağın karı ve buzulu parlak kalır` : ''}
        float dkBirik = 0.0;
        if (uHavaKar > 0.005${binaMu ? ' && vDkN.y > 0.4' : ''}) { // bina: eğimi az yüzde (y < 0,41) örtü tam 0 çıkar, duvarda hiç hesaplanmaz
          float kN2 = dkN(vDk.xz * 0.065 + 4.1);
          float yukari = smoothstep(${binaMu ? '0.52' : '0.42'}, ${binaMu ? '0.80' : '0.76'}, vDkN.y + (kN2 - 0.5) * 0.22);
          float ortu = smoothstep(0.08, 0.88, uHavaKar + (kN2 - 0.5) * 0.32);
          dkKarM = yukari * ortu * ${yolMu ? '0.72 * mix(1.0, 0.12, uHavaIslak)' : '0.96'}; // yolda yağmur karı eritir (tarla ve damlar karlı kalır)
          ${yolYeni ? 'if (yolKarKap >= 0.0) dkKarM = yukari * ortu * yolKarKap * 0.95 * mix(1.0, 0.12, uHavaIslak); // asfalt: sürülmüş yol (yol-malzeme.js)' : ''}
          vec3 karRenk = vec3(0.965, 0.965, 0.975) * (0.94 + 0.06 * kN2);
          ${yolYeni ? 'karRenk *= yolKarTon;' : ''}
          ${karFoto ? 'karRenk = kisKarRengi(vDk.xz);' : ''}
          ${havaTur === 'arazi' ? 'dkKarM = mix(dkKarM, yukari, smoothstep(0.40, 0.74, uHavaKar));' : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);
        }
        if (uHavaIslak > 0.005${yolYeni ? ' && vYolTur < 0.5' : ''}) {
          float isM = uHavaIslak * (1.0 - dkKarM);
          ${yolMu ? `
          float bN = dkF(vDk.xz * 0.11 + 2.3);
          dkBirik = smoothstep(0.50, 0.68, bN) * isM * smoothstep(0.75, 0.96, vDkN.y);
          float halka = sin(length(fract(vDk.xz * 0.55) - 0.5) * 28.0 - uHavaZaman * 7.5) * 0.5 + 0.5;
          diffuseColor.rgb *= mix(1.0, 0.76, isM);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.37, 0.44) + vec3(0.06) * halka, dkBirik * 0.62);` : `
          diffuseColor.rgb *= mix(1.0, ${binaMu ? '0.88' : '0.78'}, isM * (0.35 + 0.65 * clamp(vDkN.y, 0.0, 1.0)));`}
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (uHavaIslak > 0.005${yolYeni ? ' && vYolTur < 0.5' : ''}) {
          float isR = uHavaIslak * (1.0 - dkKarM);
          roughnessFactor = mix(roughnessFactor, ${yolMu ? '0.22' : (binaMu ? '0.62' : '0.52')}, isR);
          ${yolMu ? 'roughnessFactor = mix(roughnessFactor, 0.05, dkBirik);' : ''}
        }
        if (dkKarM > 0.01) roughnessFactor = mix(roughnessFactor, 0.90, dkKarM);`)
      .replace('#include <lights_fragment_end>', binaMu ? '#include <lights_fragment_end>' : `#include <lights_fragment_end>
        reflectedLight.directSpecular *= 1.0 - 0.88 * uGunesYok;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect *= 1.0 - 0.88 * uGunesYok;
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (dkKarM > 0.01) totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * dkKarM${karFoto ? ' * (uKarFotoVar > 0.5 ? 0.3 : 1.0)' : ''};`); // fotoğraf karda ışık gölgeyi göstersin (düz parlama yok)
    // Arazide yükseklik sisi: kameradan 200–2200 m yüksekteki yamaçlarda sis 12 kat seyrek. Karda, yağmurda ova puslu kalır,
    // Ağrı Dağı ve çevre dağların yüksek kısımları sisin üstünde görünür (alçak yamaçlar ve ova sisin içinde).
    if (havaTur === 'arazi') s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
        {
          float dkSisK = mix(1.0, 0.08, smoothstep(cameraPosition.y + 200.0, cameraPosition.y + 2200.0, vDk.y));
          ${pusGLSL('vDk.y')}
          #ifdef FOG_EXP2
            float fogFactor = 1.0 - exp(- fogDensity * fogDensity * dkSisK * dkSisK * vFogDepth * vFogDepth);
          #else
            float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
          #endif
          float dkKy = min(min((vDk.x - uHaritaSinir.x) / 3500.0, (uHaritaSinir.z - vDk.x) / 12000.0), min((vDk.z - uHaritaSinir.y) / 12000.0, (uHaritaSinir.w - vDk.z) / 3500.0)); // verinin kenarı: 0, içeride 1
          float dkUf = (1.0 - smoothstep(0.03, 1.0, dkKy)) * smoothstep(5000.0, 12000.0, vFogDepth) * (1.0 - smoothstep(-500.0, 0.0, vDk.y - cameraPosition.y));
          gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, fogColor, fogFactor), min(fogColor * uHaritaUfuk, vec3(1.0)), dkUf);
        }
        #endif`);
    if (karNormal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (dkKarM > 0.01 && uKarFotoVar > 0.5) { // kar dokusunun normali (zemin neredeyse yatay: teğet dünya x, ikiteğet dünya z)
          vec3 kn = texture2D(tKarFotoN, vDk.xz / 2.7).xyz * 2.0 - 1.0;
          kn.xy *= 0.9 * dkKarM;
          vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT));
          vec3 kB = -cross(normal, kT);
          normal = normalize(kT * kn.x + kB * kn.y + normal * max(0.25, kn.z));
        }`);
  };
  if (kaya) {
    const eski = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      eski(s, r);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = dkTumsek(-vViewPosition, normal, dkYuk, dkTumsekK);`);
    };
  }
  m.customProgramCacheKey = () => 'dk' + JSON.stringify(katmanlar) + sari + sariOlcek + JSON.stringify(parke) + (kaya ? 'k10' : '') + havaTur + (binaMu ? 'hv4' : 'hv5') + (yolYeni ? 'y2' : '') + (karFoto ? 'kf2' : '') + (karNormal ? 'n' : '') + (havaTur === 'arazi' ? 's8' : '') + (yerRenk ? 'yr1' : '') + (cayir ? 'ot7' : '') + (resimden ? 'gr1' : '');
  return m;
}

// Görünen göğün rengi (gokKur a.gercek; ortam ışığına dokunmaz). Modelin öğle göğü ekranın 4-10 katı parlak çıkıyor, ton eşleme onu soluk mora
// (178, 207, 253) sıkıştırıyordu. Film eğrisi (1 - e^-x) yukarıyı koyu, ufku açık bırakır. Ölçü Doğubayazıt videoları: ufuktan ~18° yukarıda
// 85, 152, 230; ~9°'de 124, 190, 238; ufukta 179, 225, 232. Güneş alçalınca (24° → 7°) modelin kendi rengine döner: gün batımı değişmez.
// Gece: kapkara yerine lacivert (ton eşlemenin en koyu yerde kıstığı pay hesaba katılı), ufukta kasabanın ışığı, yıldızlar ve ay ışığının geldiği yönde ay
// (zaman.js: güneşin karşısı, yükseklik payı 0,55).
function gercekGok(m, mobil = false) {
  // Aynı dört gürültü katını farklı doğrultulara yay. Ufka doğru seyrek, kenarı parçalı bulutlar.
  const f = m.fragmentShader
    .replace('p = p * 2.0 + drift;', 'p = mat2(1.80, 1.35, -1.35, 1.80) * p + drift;')
    .replace('cloudUV *= cloudScale;', 'cloudUV *= cloudScale * mix(1.0, 1.62, gercek);')
    .replace('fbm( cloudUV * 1000.0, evolve ) * 0.7 + 0.5', 'fbm( cloudUV * 1000.0, evolve ) * 0.7 + 0.5 - gercek * 0.043')
    .replace('void main() {', `
		float yildiz( vec3 d ) { // küp yüzüne açılır (tepede sıkışma yok); hücre ~1°, en çok bir yıldız, piksel boyunda
			vec3 a = abs( d ); vec2 p = a.x > a.y && a.x > a.z ? d.yz / a.x + 2.0 : a.y > a.z ? d.xz / a.y + 5.0 : d.xy / a.z + 9.0; p *= ${mobil ? '38.0' : '52.0'};
			vec2 h = floor( p ), g = gradient( h + 17.0 ), k = gradient( h + 91.0 ); float par = k.x * 0.5 + 0.5; if ( par < 0.62 ) return 0.0;
			float r = length( p - h - 0.5 - g * 0.36 ), px = max( length( fwidth( d ) ) * ${mobil ? '38.0' : '52.0'} * 0.75, 0.018 );
			return ( 1.0 - smoothstep( px * 0.45, px * 1.25, r ) ) * pow( ( par - 0.62 ) / 0.38, 5.0 );
		}
		void main() {`)
    .replace('vec3( 0.0, 0.0003, 0.00075 );', `vec3( 0.0, 0.0003, 0.00075 );
			float gercek = uOrtam > 0.0 ? 0.0 : smoothstep( 0.12, 0.4, vSunDirection.y ), guc = pow( max( vSunE, 1.0 ), - 1.5 );
			if ( gercek > 0.0 ) texColor = mix( texColor, 1.04 - exp( - texColor * min( 1.0, 1700.0 * guc ) * vec3( 1.09, 1.13, 1.54 ) ), gercek );`)
    .replace('// Clouds', `float gece = uOrtam > 0.0 ? 0.0 : 1.0 - smoothstep( - 0.03, 0.09, vSunDirection.y );
			if ( gece > 0.0 ) {
				float yG = max( direction.y, 0.0 ); vec3 ay = normalize( vec3( - vSunDirection.x, 0.55, - vSunDirection.z ) ), gG = mix( vec3( 0.0285, 0.0315, 0.0415 ), vec3( 0.049, 0.0525, 0.064 ), pow( 1.0 - yG, 5.0 ) );
				float aA = dot( direction, ay ); gG += vec3( 0.030, 0.034, 0.045 ) * pow( max( aA, 0.0 ), 60.0 ) + vec3( 0.10, 0.11, 0.13 ) * pow( max( aA, 0.0 ), 1500.0 );
				gG += vec3( 0.95, 0.97, 1.0 ) * yildiz( direction ) * smoothstep( 0.02, 0.22, yG ) * ( 1.0 - smoothstep( 0.93, 0.99, aA ) ) * gece * gece * gece; // alacada yıldız yok
				gG = mix( gG, vec3( 0.92, 0.93, 0.95 ), smoothstep( 0.999945, 0.999965, aA ) * gece ); texColor += gG * gece;
			}

			// Clouds`)
    .replace('cloudColor *= max( dayFactor, 0.03 );', `cloudColor *= max( dayFactor, 0.03 ); cloudColor += vec3( 0.040, 0.043, 0.052 ) * gece;
				if ( gercek > 0.0 ) { vec3 bz = mix( vec3( dot( cloudColor, vec3( 0.2126, 0.7152, 0.0722 ) ) ), cloudColor, 0.15 ); cloudColor = mix( cloudColor, 1.04 - exp( - bz * min( 1.0, 5200.0 * guc ) ), gercek ); } // bulut beyazdır, göğün mavisini almaz`)
    .replace('// Occlude the sun disc', 'alpha = mix( alpha, 1.0 - ( 1.0 - alpha ) * ( 1.0 - alpha ), gercek ); // altındaki mavi az sızsın\n\t\t\t\t// Occlude the sun disc')
    .replace('mix( texColor, cloudColor, Fex )', 'mix( texColor, cloudColor, mix( Fex, vec3( dot( Fex, vec3( 0.3333 ) ) ), gercek ) )');
  if (f.split('gercek').length < 8 || f.split('gece').length < 5 || !f.includes('float yildiz')) console.warn('gök eğrisi eklenemedi (Sky.js değişmiş)'); else m.fragmentShader = f;
}

// Fiziksel gök (Preetham), gökten ortam ışığı (PMREM), güneş yönü, ton eşleme ve pus.
// a: { ton ('aces' | 'agx' | 'notr'), yukseklik (°), azimut (° pusula: 0 kuzey, 90 doğu, 180 güney), bulaniklik, rayleigh, mie, mieG,
//      pozlama, gunesGucu, gunesRengi, ortamGucu, hemiGucu, sis, sisYogunluk, gercek (görünen gök film eğrisiyle) }
export function gokKur(o, a) {
  const { renderer, sahne, gunes, hemi, kamera } = o;
  const gok = new Sky();
  gok.scale.setScalar(450000);
  const u = gok.material.uniforms;
  // uOrtam: yalnız ortam ışığı üretilirken (zaman.js) gök bu oranda solar; modelin mavisi gerçeğinden çok koyudur, gölgedeki yol ve duvarlar masmavi çıkıyordu
  u.uOrtam = { value: 0 };
  gok.material.fragmentShader = 'uniform float uOrtam;\n' + gok.material.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );',
    'gl_FragColor = vec4( uOrtam > 0.0 ? mix( texColor, vec3( dot( texColor, vec3( 0.2126, 0.7152, 0.0722 ) ) ), uOrtam ) : texColor, 1.0 );');
  if (a.gercek) gercekGok(gok.material, PROFIL.mobil);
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
  // Kapalı hava (a.ortamKapali): ortam ışığı açık gökten (masmavi) değil, bulut örtüsünden gelir: nötr gri. Açık gök ortamıyla
  // kapalı kış sahnesinde kar camgöbeğine dönüyordu (ölçüm: kırmızı / mavi 0,82; örnek oyunda 0,96). CIE kapalı gök dağılımı
  // (tepe ufkun üç katı parlak), ufkun altı yerden yansıyan ışık (karlı zemin açık). { tepe, yer }: ışıma (doğrusal)
  if (a.ortamKapali) {
    ortam.remove(gok);
    const [tr, tg, tb] = a.ortamKapali.tepe, [yr, yg, yb] = a.ortamKapali.yer;
    ortam.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vY; void main() { vY = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vY; void main() { float s = normalize(vY).y;
        vec3 gk = vec3(${tr.toFixed(3)}, ${tg.toFixed(3)}, ${tb.toFixed(3)}) * (1.0 + 2.0 * max(s, 0.0)) / 3.0;
        vec3 yer = vec3(${yr.toFixed(3)}, ${yg.toFixed(3)}, ${yb.toFixed(3)});
        gl_FragColor = vec4(mix(yer, gk, smoothstep(-0.06, 0.04, s)), 1.0); }`,
    })));
  }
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
