// Doğubayazıt köylerinde tam tarım döngüsü: traktörle sürüm/ekim + olgunlaşma + biçerdöverle hasat,
// tahıl tankı, römorka borudan boşaltma, saman balyaları ve localStorage ('agrida_tarla_v1') kalıcılığı.
// Sözleşme:
//   export function tarlaKur(ctx, { mobil } = {}) →
//     { grup, guncelle(dt, kamera), dispose(), isler(), durum(), aletTak(tur), aletIndir(inik?),
//       tahilBosalt(), koyYukle(koy), parselOlgunlastir(idx?) }
// Performans: köy başına tek parsel yüzeyi ağı + tek sınır/ekipman/balya ağı; telefonda her durumda ≤ 4 çizim, kurulum ≤ 40 ms.
// Mevsim: dokunulmamış parseller mevsime uygun başlar (BASLANGIC), sınır otu, balya ve gelincik de ona göre; masaüstünde kameranın çevresinde 3B ekin (ekin.js) ve dokulu balya (yuk.js): +2 çizim.
// Gerçek tarlalar: yalnız ctx.koyler.tarlaHucreleri(x, z, r) (20 m ESA WorldCover hücreleri) birleştirilerek kurulur.
import * as THREE from './lib/three.module.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { Ag } from './arac-ic.js';
import { karakterOlustur } from './karakter.js';
import { ekinKur } from './ekin.js';
import { URUNLER, yukKur } from './yuk.js';
import { MEVSIM_NO, TARLA_U } from './tarla-ortu.js';
import { ALET_BILGI, ALET_TURLERI, tarimAletiAgaEkle, tarimAletiOlustur } from './tarim-aletleri.js';
import { tussuz } from './telefon-ekran.js';

export const TARLA_KAYIT_ANAHTAR = 'agrida_tarla_v1';

const HUCRE = 20;            // ESA WorldCover ızgara adımı (m)
const DOKU_BOY = 256;        // Köy başına tek veri dokusu (4 kadran × 128×128)
const KADRAN = 128;
const KENAR_PAY = 2;
const KADRAN_IC = KADRAN - KENAR_PAY * 2; // 124 piksel (~1 m/piksel)
const YUKLE_R = 850;         // Köy tarlası yükleme yarıçapı (m)
const BIRAK_R = 1120;        // Köy tarlası boşaltma yarıçapı (m)

const DURUM_ANIZ = 0;        // Sürülmemiş (anız / nadas / biçilmiş sap)
const DURUM_SURULMUS = 85;   // Sürülmüş (koyu kahve, pulluk izli)
const DURUM_EKILI = 170;     // Ekili (ince yeşil filiz sıraları)
const DURUM_YESIL = 213;     // Boy atmış yeşil ekin (yalnız ilkbaharda dokunulmamış parselde durur; ekilen parsel büyürken buradan geçer)
const DURUM_OLGUN = 255;     // Olgun (rüzgârda dalgalanan altın buğday/arpa)
const BICILIYOR = -1;        // hasadı süren parsel: bir yanı biçilmiş (taze sap ve balya), öbür yanı olgun
// Oyuncunun hiç işlemediği parsellerin mevsime göre hâli (Ağrı ovası: ekim eylül-ekim, ekin nisan-mayısta yeşerir, hasat temmuz-ağustos). 0. parsel hep anız: çiftçinin işi oradan başlar.
const BASLANGIC = {
  ilkbahar: [DURUM_ANIZ, DURUM_YESIL, DURUM_YESIL, DURUM_SURULMUS],
  yaz: [DURUM_ANIZ, DURUM_OLGUN, DURUM_OLGUN, BICILIYOR],
  sonbahar: [DURUM_ANIZ, DURUM_SURULMUS, BICILIYOR, DURUM_EKILI],
  kis: [DURUM_ANIZ, DURUM_EKILI, DURUM_SURULMUS, DURUM_ANIZ],
};
const SINIR_RENK = { ilkbahar: ['#75804a', '#687340'], yaz: ['#a38c58', '#8f7a4b'], sonbahar: ['#8d7554', '#7e684a'], kis: ['#85735a', '#75654e'] };

function kayitOku() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const v = JSON.parse(localStorage.getItem(TARLA_KAYIT_ANAHTAR) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

function kayitYaz(tum) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(TARLA_KAYIT_ANAHTAR, JSON.stringify(tum));
  } catch {}
}

const STIL_ID = 'agrida-tarla-hud-stil';
function hudStilEkle() {
  if (typeof document === 'undefined' || document.getElementById(STIL_ID)) return;
  const s = document.createElement('style');
  s.id = STIL_ID;
  s.textContent = `
#tarlaHud{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:1100;display:none;
  align-items:center;gap:12px;padding:8px 14px;border-radius:12px;
  background:rgba(20,18,15,.84);backdrop-filter:blur(8px);border:1px solid rgba(235,190,92,.36);
  color:#f5efe2;font:600 12.5px/1.3 system-ui,-apple-system,sans-serif;pointer-events:none;
  box-shadow:0 8px 24px rgba(0,0,0,.36);white-space:nowrap}
#tarlaHud.acik{display:flex}
#tarlaHud .th-bas{color:#f4c554;font-weight:800}
#tarlaHud .th-cubuk{width:110px;height:7px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden}
#tarlaHud .th-dolgu{height:100%;width:0%;background:linear-gradient(90deg,#c97a2b,#5bb848);transition:width .18s}
#tarlaHud .th-dolgu.hasat{background:linear-gradient(90deg,#d8a228,#f6d658)}
#tarlaHud .th-tus{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);font-size:11px;color:#fff}
#dokTarlaBtn{position:fixed;right:calc(18px + var(--gr,0px));bottom:calc(164px + var(--gb,0px));z-index:1150;
  display:none;min-width:96px;min-height:46px;padding:0 12px;border-radius:12px;
  background:rgba(28,24,18,.82);color:#f5ead2;border:1.5px solid rgba(240,184,48,.7);
  font:800 13px system-ui,sans-serif;touch-action:none;pointer-events:auto}
#dokTarlaBtn.inik{background:rgba(54,128,58,.88);border-color:#7ce274;color:#fff}
html.dok-acik #dokTarlaBtn.gorunur{display:inline-flex;align-items:center;justify-content:center}
@media (max-height:460px){#tarlaHud{bottom:8px;padding:5px 10px;font-size:11px;gap:8px}#tarlaHud .th-cubuk{width:74px}}
`;
  document.head.appendChild(s);
}

// kış: tarlanın da üstünü kar örter; renk ve ışıma arazinin karıyla aynı (stiller/ortak.js)
const KAR_ISIMA = `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * trKar * (uKarFotoVar > 0.5 ? 0.3 : 1.0);`;
const KAR_BAS = 'uniform float uHavaKar; uniform sampler2D tKarFoto; uniform float uKarFotoVar;\n' + KAR_RENK_GLSL;
// parsel kenarındaki toprak set, tabela ve park hâlindeki aletler: yukarı bakan yüzler karlı
function sinirKarBagla(m) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uHavaKar: HAVA_U.kar, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTrUst;\nvarying vec2 vTrDunya;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvTrUst = objectNormal.y;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrDunya = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTrUst;\nvarying vec2 vTrDunya;\n' + KAR_BAS)
      .replace('#include <color_fragment>', `#include <color_fragment>
float trKar = smoothstep(0.08, 0.7, uHavaKar) * 0.95 * smoothstep(0.3, 0.58, abs(vTrUst)); // aynı ağdaki alet ve tabelanın yalnız üstü
diffuseColor.rgb = mix(diffuseColor.rgb, kisKarRengi(vTrDunya), trKar);`)
      .replace('#include <emissivemap_fragment>', KAR_ISIMA);
  };
  m.customProgramCacheKey = () => 'tarla-sinir-kar-2';
  return m;
}
// ---------------- 4 durumlu dünya koordinatlı tarla gölgelendiricisi ----------------
function tarlaMalzemesiKur(veriDoku, zamanRef, merkez, mobil) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 0, // sabit kaydırma (yüzey araziden 8 cm yukarıda): eğime bağlı kaydırma traktör tekerinin altını örtüyordu
    polygonOffsetUnits: -2,
  });
  const U = {
    uDurum: { value: veriDoku },
    uZaman: zamanRef,
    uRuzgar: { value: 1.0 },
    uHavaKar: HAVA_U.kar,
    tKarFoto: KAR_FOTO.renk,
    uKarFotoVar: KAR_FOTO.var,
    uMerkez: { value: new THREE.Vector2(merkez.x, merkez.z) },
    uMevsimT: TARLA_U.mevsim, // 0 ilkbahar, 1 yaz, 2 sonbahar, 3 kış
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uDurum;
uniform float uZaman;
uniform float uRuzgar;
uniform float uHavaKar;
uniform vec2 uMerkez;
varying vec2 vTrYerel;
varying vec2 vTrUv;
varying vec3 vTrNorm;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 trD = texture2D(uDurum, uv);
float trBuyume = smoothstep(0.68, 0.84, trD.r), trOlgun = smoothstep(0.80, 0.98, trD.r); // filiz → yeşil ekin → başak
float trEkili = smoothstep(0.45, 0.67, trD.r);
vec3 trWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vec2 trL = trWp.xz - uMerkez;
// Olgun buğday/arpa yüksekliği ve rüzgârda dalgalanma
float trDalga = sin(trL.x * 0.28 + trL.y * 0.19 + uZaman * 2.4) * 0.11
              + sin(trL.x * 0.62 - trL.y * 0.44 + uZaman * 3.6) * 0.045;
transformed.y += (0.05 * trEkili + (0.27 + trDalga * uRuzgar * 0.6) * trBuyume + (0.13 + trDalga * uRuzgar * 0.4) * trOlgun) * trD.a * (1.0 - 0.8 * smoothstep(0.08, 0.7, uHavaKar)); // karda ekin yatar
vTrYerel = trL;
vTrUv = uv;
vTrNorm = normalize(mat3(modelMatrix) * objectNormal);`);

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uDurum;
uniform float uZaman;
uniform float uRuzgar;
uniform float uMevsimT;
uniform vec2 uMerkez;
${KAR_BAS}
varying vec2 vTrYerel;
varying vec2 vTrUv;
varying vec3 vTrNorm;
float trH(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float trN(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(trH(i), trH(i + vec2(1.0, 0.0)), f.x), mix(trH(i + vec2(0.0, 1.0)), trH(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec4 trS = texture2D(uDurum, vTrUv);
float s = trS.r;
float yon = trS.g * 6.2831853;
float tirmik = trS.b;
vec2 pL = vTrYerel;
// 4 yönlü sabit fazlı karık harmanı (sınırda sıfır hare/moiré, traktör yönüne uyumlu izler)
float wx = max(0.0, cos(yon * 2.0));
float wz = max(0.0, -cos(yon * 2.0));
float wd1 = max(0.0, sin(yon * 2.0));
float wd2 = max(0.0, -sin(yon * 2.0));
float wTop = max(0.001, wx + wz + wd1 + wd2);
float karik = (sin(pL.x * 10.2) * wx + sin(pL.y * 10.2) * wz + sin((pL.x + pL.y) * 7.21) * wd1 + sin((pL.x - pL.y) * 7.21) * wd2) / wTop;
float karikTurev = (cos(pL.x * 10.2) * wx + cos(pL.y * 10.2) * wz + cos((pL.x + pL.y) * 7.21) * wd1 + cos((pL.x - pL.y) * 7.21) * wd2) / wTop;
float siraDalga = (sin(pL.x * 13.8) * wx + sin(pL.y * 13.8) * wz + sin((pL.x + pL.y) * 9.75) * wd1 + sin((pL.x - pL.y) * 9.75) * wd2) / wTop;
vec2 trPerp = normalize(vec2(wx + (wd1 + wd2) * 0.707, wz + (wd1 - wd2) * 0.707) + vec2(0.0001));

float n1 = trN(pL * 0.18);
float n2 = trN(pL * 1.45);
float n3 = trN(pL * 3.2);

// 0) Sürülmemiş (anız / nadas / biçilmiş taze sap şeridi: tirmik>0.5 iken taze biçilmiş açık saman anızı)
float anizIz = sin(pL.x * 1.9 + pL.y * 0.5) * 0.5 + 0.5;
vec3 cAniz = mix(vec3(0.42, 0.34, 0.21), vec3(0.62, 0.52, 0.31), 0.35 + 0.45 * n1 + 0.20 * n2);
vec3 cSap = mix(vec3(0.46, 0.365, 0.19), vec3(0.64, 0.53, 0.285), 0.35 + 0.45 * (karik * 0.5 + 0.5) + 0.20 * n3);
cAniz = mix(cAniz, cSap, smoothstep(0.45, 0.85, tirmik));
cAniz *= 0.90 + 0.14 * anizIz;
float trPx = length(fwidth(pL)), trYakin = 1.0 - smoothstep(0.07, 0.28, trPx); // ince desen uzakta söner
float anizSira = smoothstep(0.55, 0.95, siraDalga * 0.5 + 0.5) * trYakin; // sap sıraları
cAniz = mix(cAniz, cAniz * 1.32, anizSira * 0.5);
if (uMevsimT < 0.5) cAniz = mix(cAniz, mix(vec3(0.20, 0.27, 0.085), vec3(0.31, 0.36, 0.13), n2), smoothstep(0.30, 0.62, n1 * 0.65 + n2 * 0.35) * 0.72); // ilkbaharda ot bürür
else if (uMevsimT > 1.5) cAniz *= uMevsimT > 2.5 ? vec3(0.70, 0.71, 0.76) : vec3(0.84, 0.84, 0.87); // güzün solar

// 1) Sürülmüş: koyu nemli kahve toprak + keskin pulluk karıkları (tırmıkla yumuşar)
float karik01 = karik * 0.5 + 0.5;
float kesek = mix(n3, 0.5, tirmik * 0.65);
vec3 cSurulmus = mix(vec3(0.11, 0.072, 0.044), vec3(0.24, 0.165, 0.105), karik01 * (1.0 - tirmik * 0.25) + 0.18 * kesek);
cSurulmus *= 0.88 + 0.24 * n2;

// 2) Ekili: koyu-orta toprak üstünde paralel ince yeşil filiz sıraları
float sira = smoothstep(0.26, 0.74, siraDalga * 0.5 + 0.5);
float filiz = sira * smoothstep(0.22, 0.68, n2 * 0.7 + n3 * 0.3);
vec3 cToprak = mix(vec3(0.18, 0.125, 0.08), vec3(0.26, 0.19, 0.125), 0.5 + 0.3 * n1);
vec3 cFiliz = mix(vec3(0.16, 0.34, 0.09), vec3(0.29, 0.52, 0.14), n2);
vec3 cEkili = mix(cToprak, cFiliz, filiz * 0.88);
// boy atan ekin: sıralar kapanır, tarla yeşile döner; ilkbaharda öbek öbek gelincik
vec3 cYesil = mix(vec3(0.085, 0.175, 0.036), vec3(0.20, 0.33, 0.078), 0.2 + 0.4 * n1 + 0.25 * n2 + 0.15 * (sin(pL.x * 0.28 + pL.y * 0.19 + uZaman * 2.4) * 0.5 + 0.5)) * (0.88 + 0.12 * siraDalga * trYakin);
if (uMevsimT < 0.5) { vec2 gp = pL * 5.0; float gl = smoothstep(0.006, 0.016, trPx) * step(0.965, trH(floor(gp))) * step(length(fract(gp) - 0.5), 0.33) * smoothstep(0.46, 0.7, trN(pL * 0.06 + 11.0)) * (1.0 - smoothstep(0.06, 0.2, trPx)); cYesil = mix(cYesil, vec3(0.60, 0.030, 0.014), gl); }
cEkili = mix(cEkili, cYesil, smoothstep(0.68, 0.80, s));

// 3) Olgun: rüzgârda dalgalanan altın sarısı buğday / arpa tarlası
float ruzDalga = sin(pL.x * 0.28 + pL.y * 0.19 + uZaman * 2.4) * 0.5 + 0.5;
float basak = trN(pL * 4.2 + vec2(ruzDalga * 0.35, 0.0));
vec3 cOlgun = mix(vec3(0.48, 0.34, 0.10), vec3(0.84, 0.66, 0.22), 0.38 + 0.36 * ruzDalga * uRuzgar + 0.26 * basak);
cOlgun *= 0.90 + 0.18 * n1;

// 4 durum arası temiz geçiş (hasat kesim kenarında taze sap ↔ olgun buğday doğrudan geçer, kahve/yeşil şerit oluşmaz!)
float w1 = smoothstep(0.10, 0.30, s);
float w2 = smoothstep(0.45, 0.64, s);
float w3 = smoothstep(0.855, 0.985, s);
vec3 colNormal = mix(mix(mix(cAniz, cSurulmus, w1), cEkili, w2), cOlgun, w3);
float hasatKenar = smoothstep(0.32, 0.72, tirmik) * (1.0 - smoothstep(0.88, 0.99, s));
vec3 colHasat = mix(cAniz, cOlgun, smoothstep(0.28, 0.72, s));
vec3 col = mix(colNormal, colHasat, hasatKenar);
if (trPx < 0.07) col *= 1.0 + (trN(pL * 10.0) + trN(pL * 27.0) - 1.0) * 0.55 * (1.0 - smoothstep(0.012, 0.07, trPx)); // yakında kesek, sap, yaprak kırıntısı
${mobil ? '' : 'col *= 1.0 - 0.34 * smoothstep(0.76, 0.86, s) * (1.0 - smoothstep(5.0, 13.0, distance(pL + uMerkez, cameraPosition.xz))); // üç boyutlu sapların dibi gölgeli'}
diffuseColor.rgb = col;
float trKarikEgim = karikTurev * w1 * (1.0 - w2 * 0.65) * (1.0 - tirmik * 0.5) * (1.0 - hasatKenar);
// kar: anızı neredeyse örter; sürülmüş yerde karık sırtları, ekilide filiz uçları, olgunda başaklar seyrek görünür (iş izlenebilsin)
float trCikan = (1.0 - w1) * (0.10 + 0.26 * anizSira * smoothstep(0.4, 0.75, n3)) + w1 * (1.0 - w2) * smoothstep(0.62, 0.95, karik01) * 0.6 + w2 * (1.0 - w3) * sira * smoothstep(0.52, 0.8, trN(pL * 8.0)) * 0.22 * trYakin + w3 * smoothstep(0.66, 0.86, basak) * 0.45;
float trKar = smoothstep(0.08, 0.88, uHavaKar + (n1 - 0.5) * 0.32) * 0.96 * (1.0 - trCikan);
diffuseColor.rgb = mix(diffuseColor.rgb, kisKarRengi(vTrYerel + uMerkez), trKar);
trKarikEgim *= 1.0 - 0.6 * trKar;`)
      .replace('#include <emissivemap_fragment>', KAR_ISIMA)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 trN = normalize(vTrNorm + vec3(trPerp.x, 0.0, trPerp.y) * trKarikEgim * 0.55);
  normal = normalize(mat3(viewMatrix) * trN);
}`);
  };
  mat.customProgramCacheKey = () => 'tarla-v8' + (mobil ? 'm' : '');
  return mat;
}

// ---------------- Gerçek 20 m hücreleri komşu parsellere böl ----------------
function parselleriGrupla(hucreler, koyX, koyZ) {
  if (!hucreler?.length) return [];
  const harita = new Map();
  for (const [cx, cz] of hucreler) {
    const gx = Math.round(cx / HUCRE), gz = Math.round(cz / HUCRE);
    const k = `${gx},${gz}`;
    if (!harita.has(k)) harita.set(k, { gx, gz, cx, cz });
  }

  const ziyaret = new Set();
  const parcalar = [];
  for (const [k, bas] of harita) {
    if (ziyaret.has(k)) continue;
    const bilesen = [];
    const kuyruk = [bas];
    ziyaret.add(k);
    while (kuyruk.length) {
      const h = kuyruk.pop();
      bilesen.push(h);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = `${h.gx + dx},${h.gz + dz}`;
        if (!ziyaret.has(nk) && harita.has(nk)) {
          ziyaret.add(nk);
          kuyruk.push(harita.get(nk));
        }
      }
    }
    if (bilesen.length < 3) continue;

    if (bilesen.length <= 28) {
      parcalar.push(bilesen);
    } else {
      const blok = new Map();
      for (const h of bilesen) {
        const bx = Math.floor(h.gx / 5), bz = Math.floor(h.gz / 5);
        const bk = `${bx},${bz}`;
        if (!blok.has(bk)) blok.set(bk, []);
        blok.get(bk).push(h);
      }
      for (const alt of blok.values()) {
        if (alt.length >= 4) parcalar.push(alt);
      }
    }
  }

  const ozet = parcalar.map((liste) => {
    let sx = 0, sz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const h of liste) {
      sx += h.cx; sz += h.cz;
      if (h.cx - 10 < x0) x0 = h.cx - 10;
      if (h.cx + 10 > x1) x1 = h.cx + 10;
      if (h.cz - 10 < z0) z0 = h.cz - 10;
      if (h.cz + 10 > z1) z1 = h.cz + 10;
    }
    const mx = sx / liste.length, mz = sz / liste.length;
    return {
      hucreler: liste,
      mx, mz, x0, x1, z0, z1,
      uzaklik: Math.hypot(mx - koyX, mz - koyZ),
      donum: Math.round(liste.length * 0.4 * 10) / 10,
    };
  });
  ozet.sort((a, b) => a.uzaklik - b.uzaklik);
  return ozet.slice(0, 4);
}

// Saman balyası: preslenmiş saman katları, iki ip, uçlarından taşan saplar (0,95 × 0,46 × 0,5 m)
function balyaEkle(ag, x, y, z, yon, mobil) {
  const c = Math.cos(yon), s = Math.sin(yon), rnd = (k) => { const v = Math.sin(x * 12.9 + z * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); };
  const n = (u, h, v) => [x + u * c + v * s, y + h, z - u * s + v * c], kut = (u0, u1, h0, h1, v0, v1, renk) => { const A = n(u0, h0, v0), B = n(u1, h0, v0), C = n(u1, h0, v1), D = n(u0, h0, v1), E = n(u0, h1, v0), F = n(u1, h1, v0), G = n(u1, h1, v1), H = n(u0, h1, v1); ag.dortgen(E, H, G, F, renk, true); ag.dortgen(D, C, G, H, renk, true); ag.dortgen(B, A, E, F, renk, true); ag.dortgen(C, B, F, G, renk, true); ag.dortgen(A, D, H, E, renk, true); };
  const K = ['#cdb064', '#c2a457', '#d6bb72', '#b99a4e'], kat = mobil ? 1 : 3; for (let i = 0; i < kat; i++) { const u0 = -0.475 + (0.95 * i) / kat, u1 = -0.475 + (0.95 * (i + 1)) / kat, e = mobil ? 0 : 0.012 * rnd(i); kut(u0, u1, 0.0, 0.46 - e, -0.25 + e, 0.25 - e, K[Math.floor(rnd(i + 9) * 4)]); }
  for (const u of [-0.24, 0.24]) kut(u - 0.011, u + 0.011, 0.0, 0.468, -0.256, 0.256, '#7b5a2c');
  if (!mobil) for (let i = 0; i < 10; i++) { const u = -0.45 + 0.9 * rnd(i + 20), h = 0.05 + 0.4 * rnd(i + 40), v = i % 2 ? 0.25 : -0.25, d = (0.05 + 0.09 * rnd(i + 60)) * Math.sign(v); ag.dortgen(n(u, h, v), n(u + 0.012, h, v), n(u + 0.014, h - 0.05, v + d), n(u + 0.002, h - 0.05, v + d), '#e0cc8e', true); }
}
// Korkuluk: çatılmış iki sırık, saman dolu eski ceket, hasır şapka
function korkulukEkle(ag, x, y, z, yon, mobil) {
  const c = Math.cos(yon), s = Math.sin(yon), n = (u, h, v) => [x + u * c + v * s, y + h, z - u * s + v * c], sg = mobil ? 5 : 8;
  ag.boru(n(0, -0.2, 0), n(0, 1.72, 0), 0.03, '#6b4e30', 5); ag.boru(n(-0.78, 1.33, 0), n(0.78, 1.37, 0), 0.024, '#765636', 5);
  ag.boru(n(0, 0.78, 0), n(0, 1.42, 0), 0.19, '#4d5a6b', sg, 0.15); ag.boru(n(0.1, 1.36, 0), n(0.6, 1.33, 0.02), 0.085, '#4d5a6b', sg, 0.07); ag.boru(n(-0.1, 1.36, 0), n(-0.6, 1.33, 0.02), 0.085, '#46536a', sg, 0.07);
  for (const k of [1, -1]) for (let i = 0; i < (mobil ? 2 : 5); i++) ag.boru(n(k * 0.58, 1.33, 0.02), n(k * (0.72 + 0.03 * i), 1.24 + 0.05 * i, 0.06 - 0.03 * i), 0.008, '#d9c27a', 3);
  ag.boru(n(0, 1.44, 0), n(0, 1.68, 0), 0.105, '#cdb78a', sg, 0.115); ag.boru(n(0, 1.66, 0), n(0, 1.685, 0), 0.27, '#b8994f', sg + 2, 0.26); ag.boru(n(0, 1.68, 0), n(0, 1.84, 0), 0.135, '#c4a659', sg, 0.1); ag.boru(n(0, 1.685, 0), n(0, 1.72, 0), 0.14, '#8c2f26', sg, 0.137);
}

// ---------------- Ana kurucu ----------------
export function tarlaKur(ctx = {}, sec = {}) {
  const sahne = sec.sahne ?? ctx?.sahne ?? null;
  const mobil = !!(sec.mobil ?? ctx?.mobil);
  const bildir = (y) => (sec.bildir ?? ctx?.bildir ?? ctx?.oyunUi?.bildir)?.(y);
  const paraVer = (tl, neden = 'tarla') => {
    if (ctx?.ekonomi?.kazan) ctx.ekonomi.kazan(tl, neden);
    else if (typeof ctx?.paraEkle === 'function') ctx.paraEkle(tl, neden);
    else if (typeof sec.paraEkle === 'function') sec.paraEkle(tl, neden);
    kazanilanToplam += tl;
    if (neden === 'hasat') hasatKazanc += tl;
  };

  const grup = new THREE.Group();
  grup.name = 'tarlalar';
  if (sahne) sahne.add(grup);

  const zamanRef = { value: 0 };
  const sinirMat = sinirKarBagla(mobil
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.08 }));

  // Toprak / saman / tahıl parçacıkları (tek Points = 1 çizim; yalnız aktif çalışmada görünür)
  const TOZ_EN = mobil ? 48 : 96;
  const tozPos = new Float32Array(TOZ_EN * 3);
  const tozVel = new Float32Array(TOZ_EN * 3);
  const tozOmur = new Float32Array(TOZ_EN);
  const tozGeo = new THREE.BufferGeometry();
  tozGeo.setAttribute('position', new THREE.BufferAttribute(tozPos, 3));
  let tozMap = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g2 = c.getContext('2d');
    const gr = g2.createRadialGradient(16, 16, 2, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0.75)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g2.fillStyle = gr; g2.fillRect(0, 0, 32, 32);
    tozMap = new THREE.CanvasTexture(c);
  }
  const tozMat = new THREE.PointsMaterial({
    color: '#9c7852',
    map: tozMap,
    size: mobil ? 0.42 : 0.52,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const tozPoints = new THREE.Points(tozGeo, tozMat);
  tozPoints.name = 'tarla_toz';
  tozPoints.frustumCulled = false;
  tozPoints.visible = false;
  grup.add(tozPoints);
  let tozSira = 0;

  function tozYay(x, y, z, vx, vy, vz, adet = 2, renkHex = '#9c7852') {
    tozMat.color.set(renkHex);
    for (let i = 0; i < adet; i++) {
      const k = tozSira++ % TOZ_EN;
      tozPos[k * 3] = x + (Math.random() - 0.5) * 0.55;
      tozPos[k * 3 + 1] = y + 0.10 + Math.random() * 0.16;
      tozPos[k * 3 + 2] = z + (Math.random() - 0.5) * 0.55;
      tozVel[k * 3] = vx + (Math.random() - 0.5) * 1.3;
      tozVel[k * 3 + 1] = vy + 0.75 + Math.random() * 1.1;
      tozVel[k * 3 + 2] = vz + (Math.random() - 0.5) * 1.3;
      tozOmur[k] = 0.55 + Math.random() * 0.45;
    }
  }

  function tozGuncelle(dt) {
    let aktif = 0;
    for (let k = 0; k < TOZ_EN; k++) {
      if (tozOmur[k] <= 0) {
        tozPos[k * 3 + 1] = -9999;
        continue;
      }
      tozOmur[k] -= dt;
      tozPos[k * 3] += tozVel[k * 3] * dt;
      tozPos[k * 3 + 1] += tozVel[k * 3 + 1] * dt;
      tozPos[k * 3 + 2] += tozVel[k * 3 + 2] * dt;
      tozVel[k * 3 + 1] -= 3.6 * dt;
      aktif++;
    }
    tozPoints.visible = aktif > 0;
    if (aktif > 0) tozGeo.attributes.position.needsUpdate = true;
  }

  // Hafif HUD + mobil alet düğmesi
  let hudEl = null, hudBasEl = null, hudAletEl = null, hudYuzdeEl = null, hudDolguEl = null, hudTusEl = null, dokBtnEl = null;
  if (typeof document !== 'undefined') {
    hudStilEkle();
    hudEl = document.createElement('div');
    hudEl.id = 'tarlaHud';
    hudEl.innerHTML = `<span class="th-bas">Tarla</span><span class="th-alet">Alet yok</span><div class="th-cubuk"><div class="th-dolgu"></div></div><span class="th-yuzde">%0</span><span class="th-tus">V · İndir/Kaldır</span>`;
    document.body.appendChild(hudEl);
    hudBasEl = hudEl.querySelector('.th-bas');
    hudAletEl = hudEl.querySelector('.th-alet');
    hudDolguEl = hudEl.querySelector('.th-dolgu');
    hudYuzdeEl = hudEl.querySelector('.th-yuzde');
    hudTusEl = hudEl.querySelector('.th-tus');

    dokBtnEl = document.createElement('button');
    dokBtnEl.id = 'dokTarlaBtn';
    dokBtnEl.type = 'button';
    dokBtnEl.textContent = 'Aleti İndir';
    dokBtnEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (ctx?.d?.araba?.tur === 'bicerdover') tahilBosalt();
      else aletIndir();
    });
    document.body.appendChild(dokBtnEl);
  }

  // Aktif durum
  let aktifKoy = null;
  let balyaYuk = null, balyaM = null;
  let ekin = null; // 3B ekin (yalnız masaüstü; ilk köyle kurulur)
  const mevsimAl = () => { try { const m = ctx?.hava?.durum?.().mevsim; if (m in MEVSIM_NO) return m; } catch {} return sec.mevsim in MEVSIM_NO ? sec.mevsim : 'yaz'; };
  const bosDoku = new THREE.DataTexture(new Uint8Array(4), 1, 1); bosDoku.needsUpdate = true;
  const ekinDoku = { value: bosDoku };
  let takiliAlet = null;
  let hidrolikSure = 0;
  let dizelCalisiyor = false;
  let kazanilanToplam = 0;
  let hasatKazanc = 0;
  let tank = 0;           // Biçerdöver tahıl tankı (0..100%)
  let boruAnim = 0;       // Boşaltma borusu açıklığı (0..1)
  let bosaltmaSure = 0;   // Aktif boşaltma animasyon süresi (sn)
  let tankDoluUyari = false;
  let balyaSayac = 0;
  let aktifIs = null;
  let olgunZaman = 0;
  let sonOyunSaati = null;
  let kontrolZaman = 0;
  let uyariZaman = 0;
  const _v3 = new THREE.Vector3();
  const _q4 = new THREE.Quaternion();
  const _ekOfset = new THREE.Vector3(0, 0.58, -1.76);

  function parselKaydet(p, durumAd) {
    if (!p) return;
    const tum = kayitOku();
    const anah = `${p.koyId}:${p.index}`;
    tum[anah] = {
      durum: durumAd,
      ekimMs: durumAd === 'ekili' ? (tum[anah]?.ekimMs ?? Date.now()) : Date.now(),
    };
    kayitYaz(tum);
  }

  // Sınır + park edilmiş aletler + tarladaki saman balyaları + römorktaki tahıl tek çizimde!
  function sinirVeAletAgiKur(kayit) {
    const zemin = ctx?.zemin ?? ctx?.d?.zemin;
    const zY = (x, z) => (zemin?.y ? zemin.y(x, z) : 0);
    const ag = new Ag();

    const TAS = '#8c8578', TAS2 = '#787166', [SET, SET2] = SINIR_RENK[kayit.mevsim] ?? SINIR_RENK.sonbahar;
    for (const p of kayit.parseller) {
      const setH = new Set(p.hucreler.map((h) => `${h.gx},${h.gz}`));
      const kenarlar = [
        [0, -1, -10, -10, 10, -10, 0, -1],
        [0, 1, -10, 10, 10, 10, 0, 1],
        [-1, 0, -10, -10, -10, 10, -1, 0],
        [1, 0, 10, -10, 10, 10, 1, 0],
      ];
      for (const h of p.hucreler) {
        for (const [dx, dz, ax, az, bx, bz, nx, nz] of kenarlar) {
          if (setH.has(`${h.gx + dx},${h.gz + dz}`)) continue;
          const x1 = h.cx + ax, z1 = h.cz + az, x2 = h.cx + bx, z2 = h.cz + bz;
          const y1 = zY(x1, z1), y2 = zY(x2, z2);
          const w = 0.26, ht = 0.28;
          const p1i = [x1 - nx * w, y1 - 0.04, z1 - nz * w], p2i = [x2 - nx * w, y2 - 0.04, z2 - nz * w];
          const p1t = [x1, y1 + ht, z1], p2t = [x2, y2 + ht, z2];
          const p1o = [x1 + nx * w, y1 - 0.04, z1 + nz * w], p2o = [x2 + nx * w, y2 - 0.04, z2 + nz * w];
          ag.dortgen(p1i, p2i, p2t, p1t, SET, true);
          ag.dortgen(p1t, p2t, p2o, p1o, SET2, true);
          const s = Math.abs(h.gx * 13 + h.gz * 7 + dx * 3 + dz) % 3;
          if (!mobil && s === 0) {
            const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5, ym = (y1 + y2) * 0.5;
            ag.kutu(mx - 0.30, mx + 0.30, ym - 0.02, ym + 0.36, mz - 0.26, mz + 0.26, (h.gx & 1) ? TAS : TAS2);
          }
        }
      }
    }

    // Tarla başı ahşap işaret direği
    const tx = kayit.ciftciYer.x + 1.15, tz = kayit.ciftciYer.z + 0.5;
    const ty = zY(tx, tz);
    ag.kutu(tx - 0.07, tx + 0.07, ty - 0.1, ty + 2.05, tz - 0.07, tz + 0.07, '#6e4e2e');
    ag.kutu(tx - 0.65, tx + 0.65, ty + 1.55, ty + 2.08, tz - 0.05, tz + 0.05, '#e8be3a');
    ag.kutu(tx - 0.58, tx + 0.58, ty + 1.62, ty + 2.01, tz - 0.06, tz + 0.06, '#263824');

    // Park hâlindeki tarım aletleri + tahıl boşaltılmış römork kasası yığını
    for (const slot of kayit.aletSlotlar) {
      if (takiliAlet?.tur === slot.tur) continue;
      const sy = zY(slot.x, slot.z) + (slot.tur === 'romork' ? 0.58 : 0.62);
      tarimAletiAgaEkle(ag, slot.tur, { x: slot.x, y: sy, z: slot.z, ry: slot.yon, mobil });
      if (slot.tur === 'romork' && kayit.romorkTahil > 0) {
        const dol = Math.min(1, kayit.romorkTahil);
        const yer = new Ag();
        yer.kutu(-0.84, 0.84, 0.22, 0.34 + dol * 0.62, -3.44, -1.04, '#e2b942');
        yer.kutu(-0.66, 0.66, 0.34 + dol * 0.60, 0.44 + dol * 0.74, -3.18, -1.30, '#ecc858');
        const c = Math.cos(slot.yon), s = Math.sin(slot.yon);
        for (let i = 0; i < yer.P.length; i += 3) {
          const px = yer.P[i], py = yer.P[i + 1], pz = yer.P[i + 2];
          const nx = yer.N[i], ny = yer.N[i + 1], nz = yer.N[i + 2];
          ag.P.push(slot.x + px * c + pz * s, sy + py, slot.z - px * s + pz * c);
          ag.N.push(nx * c + nz * s, ny, -nx * s + nz * c);
          ag.C.push(yer.C[i], yer.C[i + 1], yer.C[i + 2]);
          ag.U.push(0, 0);
        }
      }
    }

    // Hasat sonrası tarlada kalan altın sarısı saman balyaları (ek çizim çağrısı yok!)
    if (kayit.balyaAg) { kayit.koyGrup.remove(kayit.balyaAg); kayit.balyaAg.dispose(); kayit.balyaAg = null; }
    if (!mobil && typeof document !== 'undefined' && kayit.balyalar.length) { // masaüstünde dokulu balya (yuk.js, tek çizim); telefonda sınır ağının içinde sade kutu
      balyaYuk ??= yukKur({ mobil }); const q = { ...URUNLER.find((u) => u.bicim === 'balya'), boy: [0.52, 0.46, 0.96] }, L = kayit.balyalar, m = balyaYuk.yigin(q, L.length); balyaM ??= sinirKarBagla(m.material.clone()); m.material = balyaM;
      balyaYuk.yiginDiz(m, q, L.length, (i) => [L[i].x, zY(L[i].x, L[i].z) + 0.03, L[i].z, L[i].yon ?? 0]); m.name = 'tarla_balya'; kayit.balyaAg = m; kayit.koyGrup.add(m);
    } else for (const b of kayit.balyalar) balyaEkle(ag, b.x, zY(b.x, b.z), b.z, b.yon ?? 0, mobil);
    if (kayit.korkuluk) korkulukEkle(ag, kayit.korkuluk.x, zY(kayit.korkuluk.x, kayit.korkuluk.z), kayit.korkuluk.z, kayit.korkuluk.yon, mobil);

    if (kayit.sinirMesh) {
      kayit.koyGrup.remove(kayit.sinirMesh);
      kayit.sinirMesh.geometry.dispose();
    }
    const mesh = new THREE.Mesh(ag.geometri(true, false), sinirMat);
    mesh.name = 'tarla_sinir';
    mesh.castShadow = !mobil;
    mesh.receiveShadow = true;
    kayit.sinirMesh = mesh;
    kayit.koyGrup.add(mesh);
  }

  function koyBosalt() {
    if (!aktifKoy) return;
    if (ctx?.etkilesim?.sil) {
      for (const id of aktifKoy.etkIds) ctx.etkilesim.sil(id);
    }
    grup.remove(aktifKoy.koyGrup);
    aktifKoy.yuzeyMesh?.geometry?.dispose();
    aktifKoy.yuzeyMat?.dispose();
    aktifKoy.doku?.dispose();
    aktifKoy.sinirMesh?.geometry?.dispose();
    aktifKoy.balyaAg?.dispose();
    aktifKoy = null;
    ekinDoku.value = bosDoku; ekin?.sifirla();
  }

  // 3B ekinin yeri: iş parselindeyse durum dokusundaki nokta; değilse köy ovasının ekili yeri (yolda, evde, engelde yok)
  function ekinKaynak(x, z) {
    const zemin = ctx?.zemin ?? ctx?.d?.zemin, zY = zemin?.y ? zemin.y(x, z) : 0;
    if (aktifKoy?.hucreSet?.has(Math.round(x / HUCRE) * 100000 + Math.round(z / HUCRE))) {
      const gx = Math.round(x / HUCRE), gz = Math.round(z / HUCRE), p = aktifKoy.parseller.find((q) => q.hucreler.some((h) => h.gx === gx && h.gz === gz)); if (!p) return null;
      return { y: zY + 0.08, u: (p.qx + KENAR_PAY + (x - p.x0) / p.texelM) / DOKU_BOY, v: (p.qy + KENAR_PAY + (z - p.z0) / p.texelM) / DOKU_BOY, tur: 1 };
    }
    const K = ctx?.koyler; if (!K?.ekiliMi?.(x, z)) return null;
    const yol = K.yolBul?.(x, z, 1.6); if (yol || zemin?.engelMi?.(x, z) || zemin?.yayaMi?.(x, z) || ctx?.d?.dizin?.icinde?.(x, z)) return null;
    return { y: zY, u: 0, v: 0, tur: 2 };
  }

  // Bir köyün gerçek ESA WorldCover tarlalarını kur (≤ 40 ms!)
  function koyYukle(koy) {
    if (!koy) return null;
    if (aktifKoy?.koy?.id === koy.id) return aktifKoy;
    koyBosalt();

    const hucreFn = ctx?.koyler?.tarlaHucreleri ?? sec.tarlaHucreleri;
    if (typeof hucreFn !== 'function') return null;
    let parsellerHam = parselleriGrupla(hucreFn(koy.x, koy.z, 650, { evsiz: true }), koy.x, koy.z); // evlerin arasındaki dar yerlere iş tarlası kurulmaz
    if (parsellerHam.length < 3) parsellerHam = parselleriGrupla(hucreFn(koy.x, koy.z, 650), koy.x, koy.z);
    if (!parsellerHam.length) return null;

    const zemin = ctx?.zemin ?? ctx?.d?.zemin;
    const zY = (x, z) => (zemin?.y ? zemin.y(x, z) : 0);
    const kayitli = kayitOku(), mevsim = mevsimAl(), balyalar = [];
    TARLA_U.mevsim.value = MEVSIM_NO[mevsim];

    const veri = new Uint8Array(DOKU_BOY * DOKU_BOY * 4);
    const doku = new THREE.DataTexture(veri, DOKU_BOY, DOKU_BOY, THREE.RGBAFormat, THREE.UnsignedByteType);
    doku.magFilter = THREE.LinearFilter;
    doku.minFilter = THREE.LinearFilter;
    doku.wrapS = THREE.ClampToEdgeWrapping;
    doku.wrapT = THREE.ClampToEdgeWrapping;
    doku.generateMipmaps = false;

    const P = [], N = [], UV = [], IND = [];
    let vSay = 0;
    const parseller = [];
    const altBol = mobil ? 2 : 4;

    parsellerHam.forEach((ph, q) => {
      const qx = (q & 1) * KADRAN;
      const qy = (q >> 1) * KADRAN;
      const span = Math.max(ph.x1 - ph.x0, ph.z1 - ph.z0, HUCRE);
      const texelM = Math.max(1.0, span / KADRAN_IC);
      const gw = Math.min(KADRAN_IC, Math.ceil((ph.x1 - ph.x0) / texelM));
      const gh = Math.min(KADRAN_IC, Math.ceil((ph.z1 - ph.z0) / texelM));

      const aktifMaske = new Uint8Array(gw * gh);
      const hucreDurum = new Uint8Array(gw * gh);
      const setH = new Set(ph.hucreler.map((h) => `${h.gx},${h.gz}`));

      // localStorage'daki durumu geri yükle (ekili bırakıldıysa 35 sn sonra olgunlaşmış olsun!)
      const kay = kayitli[`${koy.id}:${q}`];
      let basDurum = BASLANGIC[mevsim][q] ?? DURUM_ANIZ, taze = 0; // taze: yeni biçilmiş sap (b kanalı)
      const biciliyor = basDurum === BICILIYOR && !kay?.durum, bicSinir = 0.42 + 0.2 * (((koy.id?.length ?? 3) * 7 + q * 3) % 5) / 4; // biçilen yan: parselin batısı
      if (basDurum === BICILIYOR) basDurum = DURUM_OLGUN;
      if (kay?.durum === 'surulmus') basDurum = DURUM_SURULMUS;
      else if (kay?.durum === 'olgun') basDurum = DURUM_OLGUN;
      else if (kay?.durum === 'ekili') {
        const gecen = Date.now() - (kay.ekimMs ?? 0);
        basDurum = gecen >= 35000 ? DURUM_OLGUN : DURUM_EKILI;
      } else if (kay?.durum === 'aniz') basDurum = DURUM_ANIZ;

      const basYon = 0;
      let toplamAktif = 0, surulmusSay = 0, ekiliSay = 0, olgunSay = 0;
      if (!kay?.durum && basDurum === DURUM_ANIZ && (mevsim === 'yaz' || mevsim === 'sonbahar')) taze = mevsim === 'yaz' ? 200 : 120;
      const olgunMu = basDurum;
      for (let j = 0; j < gh; j++) {
        const wz = ph.z0 + (j + 0.5) * texelM;
        const gz = Math.round(wz / HUCRE);
        for (let i = 0; i < gw; i++) {
          const wx = ph.x0 + (i + 0.5) * texelM;
          const gx = Math.round(wx / HUCRE);
          const icinde = setH.has(`${gx},${gz}`);
          const idxM = j * gw + i;
          const px = qx + KENAR_PAY + i;
          const py = qy + KENAR_PAY + j;
          const o4 = (py * DOKU_BOY + px) * 4;
          const bicildi = biciliyor && i / gw < bicSinir + 0.012 * Math.sin(j * 0.21), basDurum = bicildi ? DURUM_ANIZ : olgunMu;
          if (icinde) {
            aktifMaske[idxM] = 1;
            hucreDurum[idxM] = basDurum;
            veri[o4] = basDurum;
            veri[o4 + 1] = basYon;
            veri[o4 + 2] = bicildi ? 220 : taze;
            veri[o4 + 3] = 255;
            toplamAktif++;
            if (basDurum >= DURUM_SURULMUS) surulmusSay++;
            if (basDurum >= DURUM_EKILI) ekiliSay++;
            if (basDurum >= DURUM_OLGUN - 15) olgunSay++;
          } else {
            veri[o4] = basDurum;
            veri[o4 + 1] = basYon;
            veri[o4 + 2] = bicildi ? 220 : taze;
            veri[o4 + 3] = 0;
          }
        }
      }

      // hasattan kalan balyalar: biçilmiş yerde seyrek sıralar (yaz ve sonbahar)
      if (biciliyor || taze) for (let bz = ph.z0 + 7, k = 0; bz < ph.z1 - 3; bz += mobil ? 19 : 12.5) for (let bx = ph.x0 + 6; bx < ph.x1 - 3; bx += mobil ? 17 : 13, k++) {
        const x = bx + Math.sin(k * 7.3 + q) * 2.6, z = bz + Math.sin(k * 4.1 + q * 2) * 2.2, i = Math.floor((x - ph.x0) / texelM), j = Math.floor((z - ph.z0) / texelM);
        if (i < 2 || j < 2 || i > gw - 3 || j > gh - 3 || !aktifMaske[j * gw + i] || hucreDurum[j * gw + i] !== DURUM_ANIZ || !aktifMaske[j * gw + i + 2] || hucreDurum[j * gw + i + 2] !== DURUM_ANIZ || !aktifMaske[j * gw + i - 2]) continue;
        if (Math.sin(k * 12.9 + q * 5 + koy.x) > 0.55 || balyalar.length >= (mobil ? 12 : 34)) continue; balyalar.push({ x, z, yon: Math.sin(k * 3.7) * 0.5 + (k % 3 === 0 ? 1.57 : 0), sus: true });
      }

      const adim = HUCRE / altBol;
      const noktaMap = new Map();
      const koseAl = (ix, iz) => {
        const k = `${ix},${iz}`;
        let id = noktaMap.get(k);
        if (id !== undefined) return id;
        const wx = ix * adim, wz = iz * adim;
        const wy = zY(wx, wz) + 0.08;
        const hL = zY(wx - 2, wz), hR = zY(wx + 2, wz), hD = zY(wx, wz - 2), hU = zY(wx, wz + 2);
        let nx = hL - hR, ny = 4.0, nz = hD - hU;
        const nl = Math.hypot(nx, ny, nz) || 1;
        P.push(wx, wy, wz);
        N.push(nx / nl, ny / nl, nz / nl);
        const lx = Math.max(0, Math.min(KADRAN_IC, (wx - ph.x0) / texelM));
        const lz = Math.max(0, Math.min(KADRAN_IC, (wz - ph.z0) / texelM));
        UV.push((qx + KENAR_PAY + lx) / DOKU_BOY, (qy + KENAR_PAY + lz) / DOKU_BOY);
        id = vSay++;
        noktaMap.set(k, id);
        return id;
      };

      for (const h of ph.hucreler) {
        const ix0 = Math.round((h.cx - 10) / adim);
        const iz0 = Math.round((h.cz - 10) / adim);
        for (let sj = 0; sj < altBol; sj++) {
          for (let si = 0; si < altBol; si++) {
            const a = koseAl(ix0 + si, iz0 + sj);
            const b = koseAl(ix0 + si + 1, iz0 + sj);
            const c = koseAl(ix0 + si, iz0 + sj + 1);
            const d = koseAl(ix0 + si + 1, iz0 + sj + 1);
            IND.push(a, c, b, b, c, d);
          }
        }
      }

      const odul = Math.max(240, Math.min(720, Math.round((ph.donum * 52) / 10) * 10));
      parseller.push({
        index: q,
        koyId: koy.id,
        koyAd: koy.ad,
        hucreler: ph.hucreler,
        mx: ph.mx, mz: ph.mz,
        x0: ph.x0, x1: ph.x1, z0: ph.z0, z1: ph.z1,
        donum: ph.donum,
        odul,
        qx, qy, gw, gh, texelM,
        aktifMaske,
        hucreDurum,
        toplamAktif: Math.max(1, toplamAktif),
        surulmusSay, ekiliSay, olgunSay,
        bicilmisSay: 0,
        hasatHedef: olgunSay,
        hasatPrim: false,
        basDurum,
        dokunulmamis: !kay?.durum, // oyuncu işleyene kadar mevsimin hâli değişmez (kendiliğinden olgunlaşmaz)
      });
    });

    doku.needsUpdate = true;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(IND);
    geo.computeBoundingSphere();

    const yuzeyMat = tarlaMalzemesiKur(doku, zamanRef, { x: koy.x, z: koy.z }, mobil);
    const yuzeyMesh = new THREE.Mesh(geo, yuzeyMat);
    yuzeyMesh.name = 'tarla_yuzey';
    yuzeyMesh.receiveShadow = true;
    yuzeyMesh.castShadow = false;

    const koyGrup = new THREE.Group();
    koyGrup.name = 'tarla_koy_' + (koy.id ?? '0');
    koyGrup.add(yuzeyMesh);

    // Ana parselin (#0) köye en yakın kenarına çiftçi + 4 park edilmiş tarım aleti (römork = tahıl boşaltma noktası)
    const p0 = parseller[0];
    let enYakinH = p0.hucreler[0], enD = Infinity;
    for (const h of p0.hucreler) {
      const dd = Math.hypot(h.cx - koy.x, h.cz - koy.z);
      if (dd < enD) { enD = dd; enYakinH = h; }
    }
    const dirX = koy.x - enYakinH.cx, dirZ = koy.z - enYakinH.cz;
    const dl = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / dl, uz = dirZ / dl;
    const tx = -uz, tz = ux;
    const yon = Math.atan2(ux, uz);
    const ciftciYer = { x: enYakinH.cx + ux * 12.2, z: enYakinH.cz + uz * 12.2 };

    const aletSlotlar = ALET_TURLERI.map((tur, i) => ({
      tur,
      x: ciftciYer.x + tx * (3.6 + i * 3.4),
      z: ciftciYer.z + tz * (3.6 + i * 3.4),
      yon: yon + Math.PI,
    }));
    const romorkSlot = aletSlotlar.find((s) => s.tur === 'romork') ?? aletSlotlar[aletSlotlar.length - 1];

    const ciftci = karakterOlustur((koy.id?.length ?? 5) * 17 + 3, { mobil });
    ciftci.grup.name = 'tarla_ciftci';
    ciftci.grup.position.set(ciftciYer.x, zY(ciftciYer.x, ciftciYer.z), ciftciYer.z);
    ciftci.grup.rotation.y = yon;
    koyGrup.add(ciftci.grup);

    const etkIds = [];
    const kayit = {
      koy, koyGrup, parseller, veri, doku, yuzeyMat, yuzeyMesh,
      sinirMesh: null, ciftci, ciftciYer, aletSlotlar, romorkSlot,
      balyalar, romorkTahil: 0, etkIds, mevsim, korkuluk: null,
    };
    { // korkuluk: ekinli bir parselin içinde (kışın yok)
      const p = mevsim === 'kis' ? null : parseller.find((q) => q.index > 0 && q.basDurum >= DURUM_EKILI); let en = null, enD = Infinity;
      if (p) for (const h of p.hucreler) { const dd = Math.hypot(h.cx - p.mx, h.cz - p.mz); if (dd < enD) { enD = dd; en = h; } }
      if (en) kayit.korkuluk = { x: en.cx + 1.3, z: en.cz + 0.8, yon: Math.atan2(koy.x - en.cx, koy.z - en.cz) };
    }
    ekinDoku.value = doku;
    if (!mobil && !ekin) { ekin = ekinKur({ durumU: ekinDoku, zamanU: zamanRef, kaynak: ekinKaynak }); grup.add(ekin.mesh); }
    ekin?.sifirla();
    sinirVeAletAgiKur(kayit);
    grup.add(koyGrup);
    aktifKoy = kayit;
    // teker teması (teker-temas.js): tarla yüzeyi araziden 8 cm yukarıda çizilir; tekerler onun üstüne otursun
    kayit.hucreSet = new Set(parsellerHam.flatMap((ph) => ph.hucreler.map((h) => Math.round(h.cx / HUCRE) * 100000 + Math.round(h.cz / HUCRE))));
    if (zemin && !zemin._tarlaGorunur) {
      zemin._tarlaGorunur = true;
      const eski = zemin.gorunurY ?? ((x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z)));
      zemin.gorunurY = (x, z) => {
        const y = eski(x, z), H = aktifKoy?.hucreSet;
        return H && H.has(Math.round(x / HUCRE) * 100000 + Math.round(z / HUCRE)) ? Math.max(y, zemin.y(x, z) + 0.08) : y;
      };
    }

    // Aşamaya göre köylü teklif metni: "Tarlamı sür" / "Tohum ek" / "Hasadı kaldır"
    const asamaMetin = (p) => {
      const olg = parselYuzde(p, 'olgun');
      const ek = parselYuzde(p, 'ekili');
      const sur = parselYuzde(p, 'surulmus');
      if (olg >= 60) return { kod: 'hasat', yazi: `Hasadı kaldır (${koy.ad} · ${p.donum} dönüm · Biçerdöver)` };
      if (ek >= 70) return { kod: 'buyuyor', yazi: `Ekin büyüyor (%${Math.round(olg)} olgun)` };
      if (sur >= 75) return { kod: 'ek', yazi: `Tohum ek (${koy.ad} · ${p.donum} dönüm · Mibzer)` };
      return { kod: 'sur', yazi: `Tarlamı sür (${koy.ad} · ${p.donum} dönüm · ${p.odul} ₺)` };
    };

    if (ctx?.etkilesim?.ekle) {
      etkIds.push(ctx.etkilesim.ekle({
        id: `tarla-is-${koy.id}`,
        x: ciftciYer.x,
        z: ciftciYer.z,
        r: 9,
        yazi: () => {
          const p = parseller[aktifIs?.koyId === koy.id ? (aktifIs.parselIdx ?? 0) : 0] ?? p0;
          return `F · ${asamaMetin(p).yazi}`;
        },
        kosul: (c) => !c?.kip || c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'arac',
        eylem: (c) => kayit.ciftciEylem(c),
      }));
      // çiftçiyle konuşma ve köy iş tahtası (is-noktasi.js) aynı işi başlatır; hedefIs verilirse tahtadaki satırla (tarla/hasat) aşama uyuşmalı
      kayit.ciftciEylem = (c, hedefIs = null) => {
          const p = parseller[aktifIs?.koyId === koy.id ? (aktifIs.parselIdx ?? 0) : 0] ?? p0;
          const a = asamaMetin(p);
          if (hedefIs === 'tarla' && a.kod === 'hasat') { bildir(`${koy.ad}: tarla olgun, şimdi hasat işi var (biçerdöver)`); return; }
          if (hedefIs === 'hasat' && a.kod !== 'hasat') { bildir(`${koy.ad}: hasat için tarla henüz olgun değil`); return; }
          if (a.kod !== 'buyuyor' && c?.ekonomi && !c.ekonomi.isBildir(a.kod === 'hasat' ? 'hasat' : 'tarla')) return; // traktör / biçerdöver satın alınmadan iş alınmaz (fiyat ve eksik para yazılır)
          isiBaslat(kayit, p.index);
          const tur = c?.d?.araba?.tur;
          if (a.kod === 'hasat') {
            if (tur !== 'bicerdover') bildir(`"${koy.ad}: Hasadı kaldırır mısın?" — Garaj'dan (K) Biçerdöver seç!`);
            else bildir(`${koy.ad}: Olgun buğdayı biç, tank dolunca yandaki römorka boşalt!`);
          } else if (a.kod === 'ek') {
            if (tur !== 'traktor') bildir(`"${koy.ad}: Toprak hazır, tohum eker misin?" — Traktör + Mibzer seç!`);
            else bildir(`${koy.ad}: Yandaki Mibzer'i takıp (F) V ile indirerek ek!`);
          } else if (a.kod === 'buyuyor') {
            bildir(`${koy.ad}: Filizler büyüyor (%${Math.round(parselYuzde(p, 'olgun'))} olgun). Birazdan biçilebilir!`);
          } else {
            if (tur !== 'traktor') bildir(`"${koy.ad}: Tarlamı sürer misin?" — Garaj'dan (K) Traktör seçip Pulluk tak!`);
            else if (!takiliAlet) bildir(`"${koy.ad}: Tarlamı sürer misin?" — Yandaki Pulluk'u F ile tak, V ile indir!`);
            else bildir(`${koy.ad} tarlası (${p.donum} dönüm): V ile aleti indirip sür!`);
          }
      };

      // Park edilmiş römorkta biçerdöver tahıl boşaltma etkileşimi
      etkIds.push(ctx.etkilesim.ekle({
        id: `tarla-bosalt-${koy.id}`,
        x: romorkSlot.x,
        z: romorkSlot.z,
        r: 11,
        yazi: () => {
          const tl = Math.max(40, Math.round((tank * 2.2) / 5) * 5);
          return `F · Tahıl boşalt (Tank %${Math.round(tank)} → +${tl} ₺)`;
        },
        kosul: (c) => c?.d?.araba?.tur === 'bicerdover' && tank >= 5 && bosaltmaSure <= 0,
        eylem: () => tahilBosalt(),
      }));

      for (const slot of aletSlotlar) {
        const b = ALET_BILGI[slot.tur];
        etkIds.push(ctx.etkilesim.ekle({
          id: `tarla-alet-${koy.id}-${slot.tur}`,
          x: slot.x,
          z: slot.z,
          r: 6.5,
          yazi: (c) => {
            if (takiliAlet?.tur === slot.tur) return `F · ${b.kisa} bırak`;
            if (c?.d?.araba?.tur !== 'traktor') return `F · ${b.kisa} (Traktör gerekli)`;
            return `F · ${b.kisa} tak`;
          },
          kosul: (c) => {
            if (c?.d?.araba?.tur === 'bicerdover' && slot.tur === 'romork' && tank >= 5) return false;
            return !c?.kip || c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'arac';
          },
          eylem: (c) => {
            if (takiliAlet?.tur === slot.tur) {
              aletTak(null);
              bildir(`${b.ad} bırakıldı.`);
              return;
            }
            if (c?.d?.araba?.tur !== 'traktor') {
              bildir(`${b.ad} için Garaj'dan (K) Traktör seçmelisin.`);
              return;
            }
            aletTak(slot.tur);
            if (!aktifIs || aktifIs.koyId !== koy.id) isiBaslat(kayit, 0);
            bildir(`${b.ad} takıldı! V ile indirip kaldırabilirsin.`);
          },
        }));
      }
    }

    return kayit;
  }

  function isiBaslat(kayit, parselIdx = 0) {
    const p = kayit?.parseller?.[parselIdx];
    if (!p) return;
    const olg = parselYuzde(p, 'olgun');
    const ek = parselYuzde(p, 'ekili');
    const sur = parselYuzde(p, 'surulmus');
    aktifIs = {
      koyId: kayit.koy.id,
      koyAd: kayit.koy.ad,
      parselIdx,
      donum: p.donum,
      odul: p.odul,
      asama: olg >= 60 ? 'hasat' : (ek >= 80 ? 'olgunlasma' : (sur >= 80 ? 'ek' : 'sur')),
      sonBasamak: Math.floor(sur / 20),
      surPrim: sur >= 80,
      ekPrim: ek >= 80,
    };
  }

  function parselYuzde(p, tur = 'surulmus') {
    if (!p) return 0;
    if (tur === 'ekili') return (p.ekiliSay / p.toplamAktif) * 100;
    if (tur === 'olgun') return (p.olgunSay / p.toplamAktif) * 100;
    if (tur === 'hasat') {
      const hedef = Math.max(1, p.hasatHedef || p.toplamAktif);
      return Math.min(100, (p.bicilmisSay / hedef) * 100);
    }
    return (p.surulmusSay / p.toplamAktif) * 100;
  }

  // Test/hızlı geçiş yardımcısı: seçili parseli anında olgun altın buğdaya çevir
  function parselOlgunlastir(idx = 0) {
    const p = aktifKoy?.parseller?.[idx];
    if (!p) return false;
    p.dokunulmamis = false;
    p.surulmusSay = p.toplamAktif;
    p.ekiliSay = p.toplamAktif;
    p.olgunSay = p.toplamAktif;
    p.bicilmisSay = 0;
    p.hasatHedef = p.toplamAktif;
    p.hasatPrim = false;
    for (let j = 0; j < p.gh; j++) {
      for (let i = 0; i < p.gw; i++) {
        const idxM = j * p.gw + i;
        if (!p.aktifMaske[idxM]) continue;
        p.hucreDurum[idxM] = DURUM_OLGUN;
        const px = p.qx + KENAR_PAY + i, py = p.qy + KENAR_PAY + j;
        const o4 = (py * DOKU_BOY + px) * 4;
        aktifKoy.veri[o4] = DURUM_OLGUN;
        aktifKoy.veri[o4 + 2] = 0;
      }
    }
    aktifKoy.doku.needsUpdate = true;
    parselKaydet(p, 'olgun');
    isiBaslat(aktifKoy, idx);
    hudGuncelle();
    return true;
  }

  function aletTak(tur) {
    if (takiliAlet) {
      takiliAlet.dispose();
      takiliAlet = null;
    }
    if (tur && ALET_BILGI[tur]) {
      takiliAlet = tarimAletiOlustur(tur, { mobil });
      grup.add(takiliAlet.grup);
      takiliAlet.indir(false);
    }
    if (aktifKoy) sinirVeAletAgiKur(aktifKoy);
    hudGuncelle();
    return takiliAlet;
  }

  function aletIndir(inik) {
    if (!takiliAlet || takiliAlet.tur === 'romork') return false;
    const yeni = inik === undefined ? !takiliAlet.inik : !!inik;
    takiliAlet.indir(yeni);
    hidrolikSure = 0.38;
    hudGuncelle();
    return yeni;
  }

  // Biçerdöver tahıl tankını park edilmiş römorka borudan boşalt → 'hasat' kazancı!
  function tahilBosalt() {
    if (tank < 3) return 0;
    const tl = Math.max(40, Math.round((tank * 2.2) / 5) * 5);
    const eskiTank = Math.round(tank);
    tank = 0;
    tankDoluUyari = false;
    bosaltmaSure = 2.0;
    hidrolikSure = 0.35;
    ctx?.d?.araba?.model?.boruAc?.(1);
    ctx?.d?.araba?.model?.tankDoluluk?.(0);
    if (aktifKoy) {
      aktifKoy.romorkTahil = Math.min(1, aktifKoy.romorkTahil + eskiTank / 100);
      sinirVeAletAgiKur(aktifKoy);
    }
    paraVer(tl, 'hasat');
    bildir(`Tahıl römorka boşaltıldı (%${eskiTank}) · +${tl} ₺`);
    hudGuncelle();
    return tl;
  }

  // Biçerdöverle olgun (≥225) hücreleri biç: anız/sap bırak, tankı doldur, saman balyası düşür
  function hasatIsle(wx, wz, yon) {
    if (!aktifKoy || tank >= 100) return 0;
    const yonByte = Math.round((((yon % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 255) & 255;
    let bicilen = 0;

    for (const p of aktifKoy.parseller) {
      if (wx < p.x0 - 1.5 || wx > p.x1 + 1.5 || wz < p.z0 - 1.5 || wz > p.z1 + 1.5) continue;
      if (p.olgunSay <= 0) continue;
      const cx = Math.floor((wx - p.x0) / p.texelM);
      const cz = Math.floor((wz - p.z0) / p.texelM);
      const rPix = Math.max(1, Math.round(0.85 / p.texelM));

      for (let dz = -rPix; dz <= rPix; dz++) {
        const j = cz + dz;
        if (j < 0 || j >= p.gh) continue;
        for (let dx = -rPix; dx <= rPix; dx++) {
          const i = cx + dx;
          if (i < 0 || i >= p.gw) continue;
          const idxM = j * p.gw + i;
          if (!p.aktifMaske[idxM]) continue;
          if (p.hucreDurum[idxM] < 225) continue;

          p.dokunulmamis = false;
          if (p.hasatHedef < p.olgunSay) p.hasatHedef = p.olgunSay;
          p.hucreDurum[idxM] = DURUM_ANIZ;
          p.olgunSay = Math.max(0, p.olgunSay - 1);
          p.ekiliSay = Math.max(0, p.ekiliSay - 1);
          p.surulmusSay = Math.max(0, p.surulmusSay - 1);
          p.bicilmisSay++;

          const px = p.qx + KENAR_PAY + i, py = p.qy + KENAR_PAY + j;
          const o4 = (py * DOKU_BOY + px) * 4;
          aktifKoy.veri[o4] = DURUM_ANIZ;
          aktifKoy.veri[o4 + 1] = yonByte;
          aktifKoy.veri[o4 + 2] = 220; // taze biçilmiş sarı sap/anız görünümü
          bicilen++;
        }
      }

      if (bicilen > 0) {
        aktifKoy.doku.needsUpdate = true;
        tank = Math.min(100, tank + bicilen * 0.12);
        balyaSayac += bicilen;
        if (balyaSayac >= 90 && aktifKoy.balyalar.filter((b) => !b.sus).length < (mobil ? 10 : 18)) {
          balyaSayac = 0;
          const fx = Math.sin(yon), fz = Math.cos(yon);
          aktifKoy.balyalar.push({ x: wx - fx * 4.6, z: wz - fz * 4.6, yon: yon + 1.57 });
          sinirVeAletAgiKur(aktifKoy);
        }
        if (tank >= 100 && !tankDoluUyari) {
          tankDoluUyari = true;
          bildir('Tahıl tankı %100 doldu! Tarla kenarındaki römorka yanaşıp F ile boşalt.');
        }
        if (!aktifIs || aktifIs.koyId !== aktifKoy.koy.id || aktifIs.parselIdx !== p.index) {
          isiBaslat(aktifKoy, p.index);
        }
        // %80 hasat tamamlanınca hasat primi öde ve parseli yeni ekim döngüsüne aç
        if (!p.hasatPrim && parselYuzde(p, 'hasat') >= 80) {
          p.hasatPrim = true;
          const prim = Math.max(180, Math.round((p.odul * 0.75) / 10) * 10);
          paraVer(prim, 'hasat');
          parselKaydet(p, 'aniz');
          bildir(`${p.koyAd} hasadı tamamlandı! +${prim} ₺ · Tanktaki tahılı römorka boşaltabilirsin.`);
        }
      }
    }
    return bicilen;
  }

  function topragiIsle(wx, wz, yon, islev) {
    if (!aktifKoy) return 0;
    const yonByte = Math.round((((yon % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 255) & 255;
    let degisen = 0;

    for (const p of aktifKoy.parseller) {
      if (wx < p.x0 - 1.5 || wx > p.x1 + 1.5 || wz < p.z0 - 1.5 || wz > p.z1 + 1.5) continue;
      const cx = Math.floor((wx - p.x0) / p.texelM);
      const cz = Math.floor((wz - p.z0) / p.texelM);
      const rPix = Math.max(1, Math.round(0.9 / p.texelM));

      for (let dz = -rPix; dz <= rPix; dz++) {
        const j = cz + dz;
        if (j < 0 || j >= p.gh) continue;
        for (let dx = -rPix; dx <= rPix; dx++) {
          const i = cx + dx;
          if (i < 0 || i >= p.gw) continue;
          const idxM = j * p.gw + i;
          if (!p.aktifMaske[idxM]) continue;

          const eski = p.hucreDurum[idxM];
          const px = p.qx + KENAR_PAY + i;
          const py = p.qy + KENAR_PAY + j;
          const o4 = (py * DOKU_BOY + px) * 4;

          if (islev === 'surme') {
            if (eski < DURUM_SURULMUS) {
              p.hucreDurum[idxM] = DURUM_SURULMUS;
              p.surulmusSay++;
              aktifKoy.veri[o4] = DURUM_SURULMUS;
              aktifKoy.veri[o4 + 1] = yonByte;
              aktifKoy.veri[o4 + 2] = 18;
              degisen++;
            }
          } else if (islev === 'tirmik') {
            if (eski < DURUM_SURULMUS) {
              p.hucreDurum[idxM] = DURUM_SURULMUS;
              p.surulmusSay++;
              aktifKoy.veri[o4] = DURUM_SURULMUS;
              aktifKoy.veri[o4 + 1] = yonByte;
              aktifKoy.veri[o4 + 2] = 225;
              degisen++;
            } else if (eski === DURUM_SURULMUS && aktifKoy.veri[o4 + 2] < 200) {
              aktifKoy.veri[o4 + 2] = 225;
              aktifKoy.veri[o4 + 1] = yonByte;
              degisen++;
            }
          } else if (islev === 'ekim') {
            if (eski >= DURUM_SURULMUS && eski < DURUM_EKILI) {
              p.hucreDurum[idxM] = DURUM_EKILI;
              p.ekiliSay++;
              aktifKoy.veri[o4] = DURUM_EKILI;
              aktifKoy.veri[o4 + 1] = yonByte;
              degisen++;
            } else if (eski < DURUM_SURULMUS && uyariZaman <= 0) {
              uyariZaman = 6;
              bildir('Önce Pulluk ile toprağı sür, sonra Mibzer ile ek!');
            }
          }
        }
      }

      if (degisen > 0) {
        p.dokunulmamis = false;
        aktifKoy.doku.needsUpdate = true;
        if (!aktifIs || aktifIs.koyId !== aktifKoy.koy.id || aktifIs.parselIdx !== p.index) {
          isiBaslat(aktifKoy, p.index);
        }
        odulKontrol(p);
      }
    }
    return degisen;
  }

  function odulKontrol(p) {
    if (!aktifIs || aktifIs.koyId !== p.koyId || aktifIs.parselIdx !== p.index) return;
    const surY = parselYuzde(p, 'surulmus');
    const ekY = parselYuzde(p, 'ekili');

    if (!aktifIs.surPrim) {
      const basamak = Math.floor(surY / 20);
      if (basamak > aktifIs.sonBasamak && basamak < 4) {
        const araTl = Math.max(30, Math.round((p.odul * 0.12) / 5) * 5);
        aktifIs.sonBasamak = basamak;
        paraVer(araTl, 'tarla');
        bildir(`Tarla sürümü %${basamak * 20} · +${araTl} ₺`);
      }
      if (surY >= 80) {
        aktifIs.surPrim = true;
        aktifIs.asama = 'ek';
        aktifIs.sonBasamak = Math.floor(ekY / 20);
        const prim = Math.max(110, Math.round((p.odul * 0.48) / 10) * 10);
        paraVer(prim, 'tarla');
        parselKaydet(p, 'surulmus');
        bildir(`${p.koyAd} tarlası sürüldü! +${prim} ₺ · Şimdi Mibzer ile tohum ekebilirsin.`);
      }
    } else if (!aktifIs.ekPrim) {
      const basamak = Math.floor(ekY / 20);
      if (basamak > aktifIs.sonBasamak && basamak < 4) {
        const araTl = Math.max(30, Math.round((p.odul * 0.12) / 5) * 5);
        aktifIs.sonBasamak = basamak;
        paraVer(araTl, 'tarla');
        bildir(`Ekim ilerlemesi %${basamak * 20} · +${araTl} ₺`);
      }
      if (ekY >= 80) {
        aktifIs.ekPrim = true;
        aktifIs.asama = 'olgunlasma';
        const prim = Math.max(130, Math.round((p.odul * 0.52) / 10) * 10);
        paraVer(prim, 'tarla');
        parselKaydet(p, 'ekili');
        bildir(`${p.koyAd} tarlası ekildi! +${prim} ₺ · Ekin olgunlaşınca Biçerdöverle hasat et.`);
      }
    }
  }

  // Ekili filizlerin zamanla (gerçek süre ~40 sn + oyun saati ctx.o.zaman) altın buğdaya olgunlaşması
  function olgunlasmaGuncelle(dt) {
    if (!aktifKoy) return;
    let ekSure = dt;
    const saat = ctx?.o?.zaman?.saat;
    if (Number.isFinite(saat)) {
      if (sonOyunSaati !== null) {
        let ds = saat - sonOyunSaati;
        if (ds < -12) ds += 24;
        if (ds > 0 && ds < 6) ekSure = Math.max(ekSure, ds * 18);
      }
      sonOyunSaati = saat;
    }
    olgunZaman += ekSure;
    if (olgunZaman < 0.5) return;
    const artis = Math.max(1, Math.round(olgunZaman * 2.1));
    olgunZaman = 0;
    let degisti = false;
    for (const p of aktifKoy.parseller) {
      if (p.dokunulmamis || p.ekiliSay <= p.olgunSay) continue;
      const onceYuzde = parselYuzde(p, 'olgun');
      for (let j = 0; j < p.gh; j++) {
        for (let i = 0; i < p.gw; i++) {
          const idxM = j * p.gw + i;
          if (!p.aktifMaske[idxM]) continue;
          const v = p.hucreDurum[idxM];
          if (v >= DURUM_EKILI && v < DURUM_OLGUN) {
            const nv = Math.min(DURUM_OLGUN, v + artis);
            p.hucreDurum[idxM] = nv;
            const px = p.qx + KENAR_PAY + i, py = p.qy + KENAR_PAY + j;
            aktifKoy.veri[(py * DOKU_BOY + px) * 4] = nv;
            if (v < DURUM_OLGUN - 15 && nv >= DURUM_OLGUN - 15) p.olgunSay++;
            degisti = true;
          }
        }
      }
      if (onceYuzde < 75 && parselYuzde(p, 'olgun') >= 75) {
        p.hasatHedef = p.olgunSay;
        p.bicilmisSay = 0;
        p.hasatPrim = false;
        parselKaydet(p, 'olgun');
      }
    }
    if (degisti) aktifKoy.doku.needsUpdate = true;
  }

  function hudGuncelle() {
    if (!hudEl) return;
    const tur = ctx?.d?.araba?.tur;
    const traktorMu = tur === 'traktor';
    const bicerMu = tur === 'bicerdover';
    const goster = !!(aktifKoy && (bicerMu || takiliAlet || (aktifIs && aktifIs.koyId === aktifKoy.koy.id)));
    hudEl.classList.toggle('acik', goster);
    if (goster && aktifKoy) {
      const p = aktifKoy.parseller[aktifIs?.parselIdx ?? 0] ?? aktifKoy.parseller[0];
      hudDolguEl.classList.toggle('hasat', bicerMu);
      if (bicerMu) {
        const hasY = Math.round(parselYuzde(p, 'hasat'));
        const tY = Math.round(tank);
        hudBasEl.textContent = `${aktifKoy.koy.ad} · Hasat`;
        hudAletEl.textContent = `Tank %${tY}`;
        hudDolguEl.style.width = `${Math.min(100, tY)}%`;
        hudYuzdeEl.textContent = `Biçilen %${hasY}`;
        hudTusEl.textContent = tY >= 95 ? tussuz('Römorka boşalt (F)') : 'Olgun buğdayı biç';
      } else {
        const sur = Math.round(parselYuzde(p, 'surulmus'));
        const ek = Math.round(parselYuzde(p, 'ekili'));
        const modEk = takiliAlet?.tur === 'mibzer' || (aktifIs?.surPrim && !aktifIs?.ekPrim);
        const yuzde = modEk ? ek : sur;
        hudBasEl.textContent = `${aktifKoy.koy.ad} · ${p.donum} dönüm`;
        hudAletEl.textContent = takiliAlet
          ? `${takiliAlet.bilgi.kisa} (${takiliAlet.inik ? 'İnik' : 'Kalkık'})`
          : tussuz(traktorMu ? 'Alet tak (F)' : 'Traktör seç (K)');
        hudDolguEl.style.width = `${Math.min(100, yuzde)}%`;
        hudYuzdeEl.textContent = `${modEk ? 'Ekim' : 'Sürüm'} %${yuzde}`;
        hudTusEl.textContent = 'V · İndir/Kaldır';
      }
    }
    if (dokBtnEl) {
      const aracKipte = !ctx?.kip || ctx.kip.aktifAd === 'arac';
      const btnTr = !!(traktorMu && takiliAlet && takiliAlet.tur !== 'romork' && aracKipte);
      const btnBc = !!(bicerMu && tank >= 5 && aracKipte);
      dokBtnEl.classList.toggle('gorunur', btnTr || btnBc);
      if (btnBc) {
        dokBtnEl.classList.toggle('inik', tank >= 95);
        dokBtnEl.textContent = `Boşalt %${Math.round(tank)}`;
      } else if (btnTr) {
        dokBtnEl.classList.toggle('inik', takiliAlet.inik);
        dokBtnEl.textContent = takiliAlet.inik ? `${takiliAlet.bilgi.kisa}: İnik` : `${takiliAlet.bilgi.kisa} İndir`;
      }
    }
  }

  // ---------------- Her kare güncellemesi ----------------
  function guncelle(dt, kamera) {
    const dtC = Math.min(dt || 0.016, 0.1);
    zamanRef.value += dtC;
    if (uyariZaman > 0) uyariZaman -= dtC;

    // 1) En yakın köyü bulup 850 m içinde tarlasını kur, 1120 m dışında boşalt
    kontrolZaman += dtC;
    const kamPos = kamera?.position ?? kamera ?? (ctx?.d?.surus ? { x: ctx.d.surus.x, z: ctx.d.surus.z } : null);
    if (kamPos && Number.isFinite(kamPos.x) && kontrolZaman >= 0.4) {
      kontrolZaman = 0;
      const mevsim = mevsimAl(); // mevsim değişince ova hemen, oyuncunun işlemediği parseller köy yeniden kurularak değişir
      if (MEVSIM_NO[mevsim] !== TARLA_U.mevsim.value) TARLA_U.mevsim.value = MEVSIM_NO[mevsim];
      if (aktifKoy && aktifKoy.mevsim !== mevsim && aktifIs?.koyId !== aktifKoy.koy.id && !aktifKoy.balyalar.some((b) => !b.sus)) { const k = aktifKoy.koy; koyBosalt(); koyYukle(k); }
      const koyListe = ctx?.koyler?.liste;
      if (Array.isArray(koyListe) && koyListe.length) {
        let en = null, enD = Infinity;
        for (const k of koyListe) {
          const d = Math.hypot(k.x - kamPos.x, k.z - kamPos.z);
          if (d < enD) { enD = d; en = k; }
        }
        if (en && enD <= YUKLE_R) {
          if (aktifKoy?.koy?.id !== en.id) koyYukle(en);
        } else if (aktifKoy && Math.hypot(aktifKoy.koy.x - kamPos.x, aktifKoy.koy.z - kamPos.z) > BIRAK_R) {
          koyBosalt();
        }
      }
      hudGuncelle();
    }

    // 2) Araç tipini kontrol et
    const araba = ctx?.d?.araba;
    const surus = ctx?.d?.surus;
    const traktorAktif = araba?.tur === 'traktor';
    const bicerAktif = araba?.tur === 'bicerdover';
    if (takiliAlet && !traktorAktif) aletTak(null);

    // 3) V tuşu: traktörde alet indir/kaldır; biçerdöverde boru aç/kapa
    if (ctx?.girdi?.tusuAldi?.('KeyV')) {
      if (takiliAlet && traktorAktif) aletIndir();
      else if (bicerAktif) {
        const hedef = boruAnim > 0.5 ? 0 : 1;
        bosaltmaSure = hedef > 0.5 ? 0.01 : 0;
        boruAnim = hedef;
        araba?.model?.boruAc?.(boruAnim);
        hidrolikSure = 0.35;
      }
    }

    // 4) Traktör aleti + toprak işleme
    let toprakCalisiyor = false;
    if (takiliAlet && traktorAktif && araba?.grup) {
      takiliAlet.guncelle(dtC);
      araba.grup.updateMatrixWorld(true);
      araba.grup.getWorldQuaternion(_q4);
      _v3.copy(_ekOfset).applyQuaternion(_q4).add(araba.grup.position);
      takiliAlet.grup.position.copy(_v3);
      takiliAlet.grup.quaternion.copy(_q4);

      const hiz = Math.abs(surus?.hiz ?? 0);
      const islev = takiliAlet.bilgi.islev;
      if (takiliAlet.inik && islev !== 'tasima' && hiz > 0.35 && aktifKoy) {
        const yon = surus?.yon ?? araba.grup.rotation.y;
        const fx = Math.sin(yon), fz = Math.cos(yon);
        const rx = fz, rz = -fx;
        const barX = (surus?.x ?? araba.grup.position.x) + fx * takiliAlet.bilgi.isZ;
        const barZ = (surus?.z ?? araba.grup.position.z) + fz * takiliAlet.bilgi.isZ;
        const yari = takiliAlet.genislik * 0.5;
        let islenen = 0;
        for (let s = -2; s <= 2; s++) {
          const sx = barX + rx * (s / 2) * yari;
          const sz = barZ + rz * (s / 2) * yari;
          islenen += topragiIsle(sx, sz, yon, islev);
        }
        const tarlaIcinde = islenen > 0 || aktifKoy.parseller.some((p) => barX >= p.x0 && barX <= p.x1 && barZ >= p.z0 && barZ <= p.z1);
        if (tarlaIcinde) {
          toprakCalisiyor = true;
          const zY = ctx?.zemin?.y ?? ctx?.d?.zemin?.y;
          const py = zY ? zY(barX, barZ) : araba.grup.position.y;
          tozYay(barX, py, barZ, -fx * hiz * 0.35, 0.35, -fz * hiz * 0.35, mobil ? 1 : 2, '#9c7852');
          if (surus && Math.abs(surus.hiz) > 5.2) surus.hiz *= Math.max(0.88, 1 - dtC * 0.65);
          if (islenen > 0) hudGuncelle();
        }
      }
    }

    // 5) Biçerdöver: döner makara, olgun buğday hasadı, saman tozu, tahıl boşaltma borusu
    if (bicerAktif && araba?.grup) {
      const m = araba.model;
      const hiz = Math.abs(surus?.hiz ?? 0);
      if (m?.makara) m.makara.rotation.x += dtC * (hiz > 0.2 ? 4.4 : 1.1);
      m?.tankDoluluk?.(tank / 100);

      // Boşaltma borusu animasyonu + altın tahıl akışı
      if (bosaltmaSure > 0) {
        bosaltmaSure = Math.max(0, bosaltmaSure - dtC);
        boruAnim = Math.min(1, boruAnim + dtC * 2.8);
        m?.boruAc?.(boruAnim);
        // Altın tahıl akışını doğrudan açık boşaltma borusu ucundan römork kasasına dök
        araba.grup.updateMatrixWorld(true);
        _v3.set(1.08 + 3.30 * Math.sin(boruAnim * 1.48), 2.58, 0.32 - 3.30 * Math.cos(boruAnim * 1.48)).applyMatrix4(araba.grup.matrixWorld);
        tozYay(_v3.x, _v3.y, _v3.z, 0, -2.8, 0, mobil ? 1 : 3, '#ecc44a');
      } else if (boruAnim > 0) {
        boruAnim = Math.max(0, boruAnim - dtC * 2.0);
        m?.boruAc?.(boruAnim);
      }

      if (hiz > 0.25 && aktifKoy && tank < 100) {
        const yon = surus?.yon ?? araba.grup.rotation.y;
        const fx = Math.sin(yon), fz = Math.cos(yon);
        const rx = fz, rz = -fx;
        const tablaZ = m?.tablaZ ?? 3.10;
        const yari = (m?.tablaGenislik ?? 4.2) * 0.5;
        const bx = (surus?.x ?? araba.grup.position.x) + fx * tablaZ;
        const bz = (surus?.z ?? araba.grup.position.z) + fz * tablaZ;
        let bicilen = 0;
        for (let s = -3; s <= 3; s++) {
          bicilen += hasatIsle(bx + rx * (s / 3) * yari, bz + rz * (s / 3) * yari, yon);
        }
        if (bicilen > 0) {
          toprakCalisiyor = true;
          const zY = ctx?.zemin?.y ?? ctx?.d?.zemin?.y;
          const py = zY ? zY(bx, bz) : araba.grup.position.y;
          // Ön tabladan ve arka saman kıyıcıdan altın saman tozu
          tozYay(bx, py + 0.55, bz, -fx * 1.4, 0.7, -fz * 1.4, mobil ? 1 : 2, '#dfb958');
          const ax = (surus?.x ?? araba.grup.position.x) - fx * 2.8;
          const az = (surus?.z ?? araba.grup.position.z) - fz * 2.8;
          tozYay(ax, py + 0.95, az, -fx * 2.1, 0.35, -fz * 2.1, 1, '#d6b24e');
          hudGuncelle();
        }
      }
    }

    // 6) Motor yük, hidrolik, toz ve çiftçi (toz önce güncellenir → telefonda çizim sayısı her karede ≤ 4!)
    if (hidrolikSure > 0) {
      hidrolikSure -= dtC;
      ctx?.ses?.hidrolikGuncelle?.(hidrolikSure > 0);
    }
    if (toprakCalisiyor) {
      const yuk = Math.min(1, 0.48 + Math.abs(surus?.hiz ?? 0) * 0.09);
      ctx?.ses?.dizelGuncelle?.(yuk, true);
      dizelCalisiyor = true;
    } else if (dizelCalisiyor) {
      ctx?.ses?.dizelGuncelle?.(0, false);
      dizelCalisiyor = false;
    }

    tozGuncelle(dtC);
    if (aktifKoy?.ciftci) {
      const gosterCiftci = !(mobil && tozPoints.visible);
      aktifKoy.ciftci.grup.visible = gosterCiftci;
      if (gosterCiftci) {
        const dC = kamPos ? Math.hypot(aktifKoy.ciftciYer.x - kamPos.x, aktifKoy.ciftciYer.z - kamPos.z) : 0;
        if (dC < 120) aktifKoy.ciftci.animasyon(dtC, { elSalla: dC < 32 && (!aktifIs || aktifIs.koyId !== aktifKoy.koy.id) });
      }
    }
    olgunlasmaGuncelle(dtC);
    if (ekin && kamPos && aktifKoy) {
      const yayaMi = ctx?.kip?.aktifAd === 'yaya', k = ctx?.kip?.konum?.() ?? surus;
      ekin.guncelle(kamPos.x, kamPos.z, k && Number.isFinite(k.x) ? { x: k.x, z: k.z, yon: k.yon ?? 0, en: yayaMi ? 0.4 : bicerAktif ? 1.7 : 1.15, boy: yayaMi ? 0.4 : bicerAktif ? 3.2 : 2.4 } : null);
    } else if (ekin) ekin.mesh.visible = false;
  }

  function isler() {
    if (!aktifKoy) return [];
    return aktifKoy.parseller.map((p) => {
      const olg = parselYuzde(p, 'olgun');
      const ek = parselYuzde(p, 'ekili');
      const sur = parselYuzde(p, 'surulmus');
      const durumAd = olg >= 60 ? 'olgun' : (ek >= 70 ? 'ekili' : (sur >= 75 ? 'surulmus' : 'aniz'));
      const teklif = durumAd === 'olgun' ? 'Hasadı kaldır' : (durumAd === 'ekili' ? 'Ekin büyüyor' : (durumAd === 'surulmus' ? 'Tohum ek' : 'Tarlamı sür'));
      return {
        id: `tarla:${p.koyId}:${p.index}`,
        koyId: p.koyId,
        koyAd: p.koyAd,
        ad: `${p.koyAd} Tarlası ${p.index + 1}`,
        teklif,
        x: Math.round(p.mx),
        z: Math.round(p.mz),
        donum: p.donum,
        odul: p.odul,
        durum: durumAd,
        surulmusYuzde: Math.round(sur * 10) / 10,
        ekiliYuzde: Math.round(ek * 10) / 10,
        olgunYuzde: Math.round(olg * 10) / 10,
        hasatYuzde: Math.round(parselYuzde(p, 'hasat') * 10) / 10,
        aktif: !!(aktifIs && aktifIs.koyId === p.koyId && aktifIs.parselIdx === p.index),
      };
    });
  }

  function durum() {
    const p = aktifKoy?.parseller?.[aktifIs?.parselIdx ?? 0] ?? aktifKoy?.parseller?.[0] ?? null;
    let cizim = 0;
    grup.traverseVisible((o) => { if (o.isMesh || o.isPoints) cizim++; });
    return {
      koyAd: aktifKoy?.koy?.ad ?? null,
      ciftciYer: aktifKoy?.ciftciYer ? { x: aktifKoy.ciftciYer.x, z: aktifKoy.ciftciYer.z } : null, // deneme: iş noktası
      parselSayisi: aktifKoy?.parseller?.length ?? 0,
      alet: takiliAlet?.tur ?? null,
      inik: !!takiliAlet?.inik,
      aktifIs: aktifIs ? { ...aktifIs } : null,
      surulmusYuzde: p ? Math.round(parselYuzde(p, 'surulmus') * 10) / 10 : 0,
      ekiliYuzde: p ? Math.round(parselYuzde(p, 'ekili') * 10) / 10 : 0,
      olgunYuzde: p ? Math.round(parselYuzde(p, 'olgun') * 10) / 10 : 0,
      bicilmisYuzde: p ? Math.round(parselYuzde(p, 'hasat') * 10) / 10 : 0,
      tank: Math.round(tank * 10) / 10,
      boruAcik: Math.round(boruAnim * 100) / 100,
      balyaSayisi: aktifKoy?.balyalar?.filter((b) => !b.sus).length ?? 0,
      mevsim: aktifKoy?.mevsim ?? null,
      kazanilan: kazanilanToplam,
      hasatKazanc,
      cizim,
      parselKonum: p ? { x: p.mx, z: p.mz, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 } : null,
      ciftciKonum: aktifKoy?.ciftciYer ?? null,
      romorkKonum: aktifKoy?.romorkSlot ?? null,
    };
  }

  function dispose() {
    if (dizelCalisiyor) ctx?.ses?.dizelGuncelle?.(0, false);
    if (hidrolikSure > 0) ctx?.ses?.hidrolikGuncelle?.(false);
    aletTak(null);
    koyBosalt();
    tozGeo.dispose();
    tozMat.dispose();
    tozMap?.dispose();
    sinirMat.dispose();
    ekin?.dispose(); bosDoku.dispose();
    if (grup.parent) grup.parent.remove(grup);
    hudEl?.remove();
    dokBtnEl?.remove();
  }

  return {
    grup,
    guncelle,
    dispose,
    isler,
    durum,
    aletTak,
    aletIndir,
    tahilBosalt,
    parselOlgunlastir,
    // Yol kenarı bitkileri ekili alanın ve aletlerin dönüş payının dışında kalır.
    parseldeMi(x, z, pay = 0) {
      return aktifKoy?.parseller.some(p => x >= p.x0-pay && x <= p.x1+pay && z >= p.z0-pay && z <= p.z1+pay) ?? false;
    },
    get parselMerkezi() { return aktifKoy?.koy.id; },
    koyYukle,
    // köy iş tahtasından (is-noktasi.js) tarla / hasat işi: köyün tarlası yüklü değilse yüklenir, çiftçiyle konuşmayla aynı iş başlar
    koyIsiBaslat(koyId, hedefIs = null) {
      const koy = ctx?.koyler?.koyler?.find((q) => q.id === koyId);
      if (!koy) return false;
      const k = koyYukle(koy);
      if (!k?.ciftciEylem) { bildir(`${koy.ad}: çevrede işlenecek tarla yok`); return false; }
      k.ciftciEylem(ctx, hedefIs);
      return true;
    },
  };
}
