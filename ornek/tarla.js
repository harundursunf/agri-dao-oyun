// Doğubayazıt köylerinde traktörle tarım (ESA WorldCover gerçek ekili alan parselleri + 4 durumlu veri dokusu gölgelendiricisi).
// Sözleşme:
//   export function tarlaKur(ctx, { mobil } = {}) →
//     { grup, guncelle(dt, kamera), dispose(), isler(), durum(), aletTak(tur), aletIndir(inik?), koyYukle(koy) }
// Performans: köy başına tek parsel yüzeyi ağı + tek sınır/ekipman ağı; telefonda her durumda ≤ 4 çizim, kurulum ≤ 40 ms.
// Gerçek tarlalar: yalnız ctx.koyler.tarlaHucreleri(x, z, r) (20 m uydu örtüsü hücreleri) birleştirilerek kurulur.
import * as THREE from './lib/three.module.js';
import { Ag } from './arac-ic.js';
import { karakterOlustur } from './karakter.js';
import { ALET_BILGI, ALET_TURLERI, tarimAletiAgaEkle, tarimAletiOlustur } from './tarim-aletleri.js';

const HUCRE = 20;            // ESA WorldCover ızgara adımı (m)
const DOKU_BOY = 256;        // Köy başına tek veri dokusu (4 kadran × 128×128)
const KADRAN = 128;
const KENAR_PAY = 2;
const KADRAN_IC = KADRAN - KENAR_PAY * 2; // 124 piksel (~1 m/piksel)
const YUKLE_R = 850;         // Köy tarlası yükleme yarıçapı (m)
const BIRAK_R = 1120;        // Köy tarlası boşaltma yarıçapı (m)

const DURUM_ANIZ = 0;        // Sürülmemiş (anız / nadas)
const DURUM_SURULMUS = 85;   // Sürülmüş (koyu kahve, pulluk izli)
const DURUM_EKILI = 170;     // Ekili (ince yeşil filiz sıraları)
const DURUM_OLGUN = 255;     // Olgun (rüzgârda dalgalanan altın buğday/arpa)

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

// ---------------- 4 durumlu dünya koordinatlı tarla gölgelendiricisi ----------------
function tarlaMalzemesiKur(veriDoku, zamanRef, merkez, mobil) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const U = {
    uDurum: { value: veriDoku },
    uZaman: zamanRef,
    uRuzgar: { value: 1.0 },
    uMerkez: { value: new THREE.Vector2(merkez.x, merkez.z) },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uDurum;
uniform float uZaman;
uniform float uRuzgar;
uniform vec2 uMerkez;
varying vec2 vTrYerel;
varying vec2 vTrUv;
varying vec3 vTrNorm;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 trD = texture2D(uDurum, uv);
float trOlgun = smoothstep(0.68, 0.98, trD.r);
float trEkili = smoothstep(0.45, 0.67, trD.r) * (1.0 - trOlgun);
vec3 trWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vec2 trL = trWp.xz - uMerkez;
// Olgun buğday/arpa yüksekliği ve rüzgârda dalgalanma
float trDalga = sin(trL.x * 0.28 + trL.y * 0.19 + uZaman * 2.4) * 0.11
              + sin(trL.x * 0.62 - trL.y * 0.44 + uZaman * 3.6) * 0.045;
transformed.y += (0.09 * trEkili + (0.44 + trDalga * uRuzgar) * trOlgun) * trD.a;
vTrYerel = trL;
vTrUv = uv;
vTrNorm = normalize(mat3(modelMatrix) * objectNormal);`);

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uDurum;
uniform float uZaman;
uniform float uRuzgar;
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

// 0) Sürülmemiş (anız / nadas): kuru sarı-kahve saplar ve seyrek toprak lekeleri
float anizIz = sin(pL.x * 1.9 + pL.y * 0.5) * 0.5 + 0.5;
vec3 cAniz = mix(vec3(0.42, 0.34, 0.21), vec3(0.62, 0.52, 0.31), 0.35 + 0.45 * n1 + 0.20 * n2);
cAniz *= 0.90 + 0.14 * anizIz;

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

// 3) Olgun: rüzgârda dalgalanan altın sarısı buğday / arpa tarlası
float ruzDalga = sin(pL.x * 0.28 + pL.y * 0.19 + uZaman * 2.4) * 0.5 + 0.5;
float basak = trN(pL * 4.2 + vec2(ruzDalga * 0.35, 0.0));
vec3 cOlgun = mix(vec3(0.48, 0.34, 0.10), vec3(0.84, 0.66, 0.22), 0.38 + 0.36 * ruzDalga * uRuzgar + 0.26 * basak);
cOlgun *= 0.90 + 0.18 * n1;

// 4 durum arası temiz geçiş (0 → 0.333 → 0.667 → 1.0)
float w1 = smoothstep(0.10, 0.30, s);
float w2 = smoothstep(0.45, 0.64, s);
float w3 = smoothstep(0.74, 0.98, s);
vec3 col = mix(cAniz, cSurulmus, w1);
col = mix(col, cEkili, w2);
col = mix(col, cOlgun, w3);
diffuseColor.rgb = col;
float trKarikEgim = karikTurev * w1 * (1.0 - w2 * 0.65) * (1.0 - tirmik * 0.5);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 trN = normalize(vTrNorm + vec3(trPerp.x, 0.0, trPerp.y) * trKarikEgim * 0.55);
  normal = normalize(mat3(viewMatrix) * trN);
}`);
  };
  mat.customProgramCacheKey = () => 'tarla-v2' + (mobil ? 'm' : '');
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

  // 4-komşu bağlantılı bileşenler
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

    // Çok büyük uydu kümesini (ör. 300+ hücre) 20 m kafesi bozmadan ~100×100 m doğal tarla parsellerine böl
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

  // Köye en yakın 4 gerçek parseli seç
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
      donum: Math.round(liste.length * 0.4 * 10) / 10, // her 20×20 m = 400 m² = 0,4 dönüm
    };
  });
  ozet.sort((a, b) => a.uzaklik - b.uzaklik);
  return ozet.slice(0, 4);
}

// ---------------- Ana kurucu ----------------
export function tarlaKur(ctx = {}, sec = {}) {
  const sahne = sec.sahne ?? ctx?.sahne ?? null;
  const mobil = !!(sec.mobil ?? ctx?.mobil);
  const bildir = (y) => (sec.bildir ?? ctx?.bildir ?? ctx?.oyunUi?.bildir)?.(y);
  const paraVer = (tl) => {
    if (ctx?.ekonomi?.kazan) ctx.ekonomi.kazan(tl, 'tarla');
    else if (typeof ctx?.paraEkle === 'function') ctx.paraEkle(tl, 'tarla');
    else if (typeof sec.paraEkle === 'function') sec.paraEkle(tl, 'tarla');
    kazanilanToplam += tl;
  };

  const grup = new THREE.Group();
  grup.name = 'tarlalar';
  if (sahne) sahne.add(grup);

  const zamanRef = { value: 0 };
  const sinirMat = mobil
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.08 });

  // Toprak / toz parçacıkları (tek Points = 1 çizim; yalnız aktif sürüm/ekimde görünür)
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
    gr.addColorStop(0, 'rgba(130,96,62,1)');
    gr.addColorStop(0.55, 'rgba(110,80,52,0.75)');
    gr.addColorStop(1, 'rgba(110,80,52,0)');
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
  let tozAktifSay = 0;

  function tozYay(x, y, z, vx, vy, vz, adet = 2) {
    for (let i = 0; i < adet; i++) {
      const k = tozSira++ % TOZ_EN;
      tozPos[k * 3] = x + (Math.random() - 0.5) * 0.5;
      tozPos[k * 3 + 1] = y + 0.08 + Math.random() * 0.14;
      tozPos[k * 3 + 2] = z + (Math.random() - 0.5) * 0.5;
      tozVel[k * 3] = vx + (Math.random() - 0.5) * 1.2;
      tozVel[k * 3 + 1] = vy + 0.7 + Math.random() * 1.1;
      tozVel[k * 3 + 2] = vz + (Math.random() - 0.5) * 1.2;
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
    tozAktifSay = aktif;
    tozPoints.visible = aktif > 0;
    if (aktif > 0) tozGeo.attributes.position.needsUpdate = true;
  }

  // Hafif HUD + mobil alet düğmesi
  let hudEl = null, hudBasEl = null, hudAletEl = null, hudYuzdeEl = null, hudDolguEl = null, dokBtnEl = null;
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

    dokBtnEl = document.createElement('button');
    dokBtnEl.id = 'dokTarlaBtn';
    dokBtnEl.type = 'button';
    dokBtnEl.textContent = 'Aleti İndir';
    dokBtnEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      aletIndir();
    });
    document.body.appendChild(dokBtnEl);
  }

  // Aktif durum
  let aktifKoy = null; // { koy, koyGrup, parseller, veri, doku, yuzeyMat, yuzeyMesh, sinirMesh, ciftci, ekipmanYer, ekipmanYon, ciftciYer, etkIds }
  let takiliAlet = null; // tarimAletiOlustur(...)
  let hidrolikSure = 0;
  let dizelCalisiyor = false;
  let kazanilanToplam = 0;
  let aktifIs = null; // { koyId, koyAd, parselIdx, baslik, donum, odul, asama: 'sur'|'ek'|'bitti', sonBasamak: 0, surPrim: false, ekPrim: false }
  let olgunZaman = 0;
  let kontrolZaman = 0;
  let uyariZaman = 0;
  const _v3 = new THREE.Vector3();
  const _q4 = new THREE.Quaternion();
  const _ekOfset = new THREE.Vector3(0, 0.58, -1.76); // traktör 3 nokta arka askı pimi

  // Köyün sınır + park edilmiş (takılı olmayan) aletler ağını tek çizimde kur
  function sinirVeAletAgiKur(kayit) {
    const zemin = ctx?.zemin ?? ctx?.d?.zemin;
    const zY = (x, z) => (zemin?.y ? zemin.y(x, z) : 0);
    const ag = new Ag();

    const TAS = '#8c8578', TAS2 = '#787166', SET = '#8d7554';
    // Her parselin dış 20 m kenarlarına taş sınır / alçak toprak set (sıfır geçici geometri tahsisi → < 5 ms kurulum!)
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
          // Düzgün eğimli toprak set (3 yüz: iç yamaç, üst sırt, dış yamaç)
          const p1i = [x1 - nx * w, y1 - 0.04, z1 - nz * w], p2i = [x2 - nx * w, y2 - 0.04, z2 - nz * w];
          const p1t = [x1, y1 + ht, z1], p2t = [x2, y2 + ht, z2];
          const p1o = [x1 + nx * w, y1 - 0.04, z1 + nz * w], p2o = [x2 + nx * w, y2 - 0.04, z2 + nz * w];
          ag.dortgen(p1i, p2i, p2t, p1t, SET, true);
          ag.dortgen(p1t, p2t, p2o, p1o, '#7e684a', true);
          // Aralıklı sınır taşları (düşük üçgenli kütle)
          const s = Math.abs(h.gx * 13 + h.gz * 7 + dx * 3 + dz) % 3;
          if (!mobil && s === 0) {
            const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5, ym = (y1 + y2) * 0.5;
            ag.kutu(mx - 0.30, mx + 0.30, ym - 0.02, ym + 0.36, mz - 0.26, mz + 0.26, (h.gx & 1) ? TAS : TAS2);
          }
        }
      }
    }

    // Tarla başı ahşap işaret direği
    const cy = zY(kayit.ciftciYer.x, kayit.ciftciYer.z);
    const tx = kayit.ciftciYer.x + 1.15, tz = kayit.ciftciYer.z + 0.5;
    const ty = zY(tx, tz);
    ag.kutu(tx - 0.07, tx + 0.07, ty - 0.1, ty + 2.05, tz - 0.07, tz + 0.07, '#6e4e2e');
    ag.kutu(tx - 0.65, tx + 0.65, ty + 1.55, ty + 2.08, tz - 0.05, tz + 0.05, '#e8be3a');
    ag.kutu(tx - 0.58, tx + 0.58, ty + 1.62, ty + 2.01, tz - 0.06, tz + 0.06, '#263824');

    // Park hâlindeki (şu an traktöre takılı olmayan) tarım aletleri — tek ağda!
    for (const slot of kayit.aletSlotlar) {
      if (takiliAlet?.tur === slot.tur) continue;
      const sy = zY(slot.x, slot.z) + (slot.tur === 'romork' ? 0.58 : 0.62);
      tarimAletiAgaEkle(ag, slot.tur, { x: slot.x, y: sy, z: slot.z, ry: slot.yon, mobil });
    }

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

  // Köy tarlalarını boşalt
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
    aktifKoy = null;
  }

  // Bir köyün gerçek ESA WorldCover tarlalarını kur (hedef ≤ 40 ms!)
  function koyYukle(koy) {
    if (!koy) return null;
    if (aktifKoy?.koy?.id === koy.id) return aktifKoy;
    koyBosalt();

    const hucreFn = ctx?.koyler?.tarlaHucreleri ?? sec.tarlaHucreleri;
    if (typeof hucreFn !== 'function') return null;
    const ham = hucreFn(koy.x, koy.z, 650);
    const parsellerHam = parselleriGrupla(ham, koy.x, koy.z);
    if (!parsellerHam.length) return null;

    const zemin = ctx?.zemin ?? ctx?.d?.zemin;
    const zY = (x, z) => (zemin?.y ? zemin.y(x, z) : 0);

    // Tek 256×256 RGBA DataTexture (4 kadran × 128×128; her parsel ~1 m çözünürlük)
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
    const altBol = 2; // 20 m hücre başına 10 m alt ızgara (20 m yükselti kafesine tam oturur, < 25 ms kurulum!)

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

      // 0. parsel (ana iş): sürülmemiş anız; komşu parseller canlı köy çeşitliliği (ekili / olgun buğday)
      const basDurum = q === 0 ? DURUM_ANIZ : (q === 1 ? DURUM_EKILI : (q === 2 ? DURUM_OLGUN : DURUM_ANIZ));
      const basYon = ((q * 57 + 25) % 256);

      let toplamAktif = 0, surulmusSay = 0, ekiliSay = 0, olgunSay = 0;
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
          if (icinde) {
            aktifMaske[idxM] = 1;
            hucreDurum[idxM] = basDurum;
            veri[o4] = basDurum;
            veri[o4 + 1] = basYon;
            veri[o4 + 2] = 0;
            veri[o4 + 3] = 255;
            toplamAktif++;
            if (basDurum >= DURUM_SURULMUS) surulmusSay++;
            if (basDurum >= DURUM_EKILI) ekiliSay++;
            if (basDurum >= DURUM_OLGUN - 10) olgunSay++;
          } else {
            veri[o4] = DURUM_ANIZ;
            veri[o4 + 1] = basYon;
            veri[o4 + 2] = 0;
            veri[o4 + 3] = 0;
          }
        }
      }

      // 20 m gerçek hücrelerden araziye oturan üçgen ağı kur
      const adim = HUCRE / altBol;
      const noktaMap = new Map();
      const koseAl = (ix, iz) => {
        const k = `${ix},${iz}`;
        let id = noktaMap.get(k);
        if (id !== undefined) return id;
        const wx = ix * adim, wz = iz * adim;
        const wy = zY(wx, wz) + 0.08;
        // Normal tahmini (hızlı merkezi fark)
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

      const odul = Math.max(220, Math.min(680, Math.round((ph.donum * 48) / 10) * 10));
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
        basDurum,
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

    // Ana parselin (#0) köye en yakın kenarına çiftçi + 4 park edilmiş tarım aleti diz
    const p0 = parseller[0];
    let enYakinH = p0.hucreler[0], enD = Infinity;
    for (const h of p0.hucreler) {
      const dd = Math.hypot(h.cx - koy.x, h.cz - koy.z);
      if (dd < enD) { enD = dd; enYakinH = h; }
    }
    const dirX = koy.x - enYakinH.cx, dirZ = koy.z - enYakinH.cz;
    const dl = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / dl, uz = dirZ / dl;       // köye bakan dış yön
    const tx = -uz, tz = ux;                    // kenar boyunca yan yön
    const yon = Math.atan2(ux, uz);
    const ciftciYer = { x: enYakinH.cx + ux * 12.2, z: enYakinH.cz + uz * 12.2 };

    // 4 alet yuvası (çiftçinin hemen yanında yan yana)
    const aletSlotlar = ALET_TURLERI.map((tur, i) => ({
      tur,
      x: ciftciYer.x + tx * (3.6 + i * 3.2),
      z: ciftciYer.z + tz * (3.6 + i * 3.2),
      yon: yon + Math.PI, // askı tarafı dışa/traktöre baksın
    }));

    // Tarla başı köylüsü ("Tarlamı sürer misin?" — el sallayan 1 çizim karakter)
    const ciftci = karakterOlustur((koy.id?.length ?? 5) * 17 + 3, { mobil });
    ciftci.grup.name = 'tarla_ciftci';
    ciftci.grup.position.set(ciftciYer.x, zY(ciftciYer.x, ciftciYer.z), ciftciYer.z);
    ciftci.grup.rotation.y = yon;
    koyGrup.add(ciftci.grup);

    const etkIds = [];
    const kayit = {
      koy, koyGrup, parseller, veri, doku, yuzeyMat, yuzeyMesh,
      sinirMesh: null, ciftci, ciftciYer, aletSlotlar, etkIds,
    };
    sinirVeAletAgiKur(kayit);
    grup.add(koyGrup);
    aktifKoy = kayit;

    // Etkileşimler: çiftçi (tarla işi al) + 4 tarım aleti (tak / bırak)
    if (ctx?.etkilesim?.ekle) {
      etkIds.push(ctx.etkilesim.ekle({
        id: `tarla-is-${koy.id}`,
        x: ciftciYer.x,
        z: ciftciYer.z,
        r: 9,
        yazi: () => {
          const isAktif = aktifIs?.koyId === koy.id && aktifIs.asama !== 'bitti';
          if (isAktif) return `F · Tarla işi sürüyor (%${Math.round(parselYuzde(p0, aktifIs.asama === 'ek' ? 'ekili' : 'surulmus'))})`;
          return `F · Tarla işi al (${koy.ad} · ${p0.donum} dönüm · ${p0.odul} ₺)`;
        },
        kosul: (c) => !c?.kip || c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'arac',
        eylem: (c) => {
          isiBaslat(kayit, 0);
          if (c?.d?.araba?.tur !== 'traktor') {
            bildir(`"${koy.ad} tarlamı sürer misin?" — Garaj'dan (K) Traktör seçip yanındaki pulluğu tak!`);
          } else if (!takiliAlet) {
            bildir(`"${koy.ad} tarlamı sürer misin?" — Yandaki Pulluk'a yanaşıp F ile tak, V ile indirip sür!`);
          } else {
            bildir(`${koy.ad} tarlası (${p0.donum} dönüm): V ile aleti indirip sürmeye başla!`);
          }
        },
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
          kosul: (c) => !c?.kip || c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'arac',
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
    aktifIs = {
      koyId: kayit.koy.id,
      koyAd: kayit.koy.ad,
      parselIdx,
      donum: p.donum,
      odul: p.odul,
      asama: parselYuzde(p, 'surulmus') >= 80 ? 'ek' : 'sur',
      sonBasamak: Math.floor(parselYuzde(p, 'surulmus') / 20),
      surPrim: parselYuzde(p, 'surulmus') >= 80,
      ekPrim: parselYuzde(p, 'ekili') >= 80,
    };
  }

  function parselYuzde(p, tur = 'surulmus') {
    if (!p) return 0;
    if (tur === 'ekili') return (p.ekiliSay / p.toplamAktif) * 100;
    if (tur === 'olgun') return (p.olgunSay / p.toplamAktif) * 100;
    return (p.surulmusSay / p.toplamAktif) * 100;
  }

  // Alet tak / çıkar (null = çıkar)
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

  // Aleti indir / kaldır
  function aletIndir(inik) {
    if (!takiliAlet || takiliAlet.tur === 'romork') return false;
    const yeni = inik === undefined ? !takiliAlet.inik : !!inik;
    takiliAlet.indir(yeni);
    hidrolikSure = 0.38;
    hudGuncelle();
    return yeni;
  }

  // Belirli dünya koordinatındaki 1 m hücreleri boya (sürme / tırmık / ekim)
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
        aktifKoy.doku.needsUpdate = true;
        // Oyuncu tarlaya direkt girdiyse işi otomatik etkinleştir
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

    // Sürme aşaması ara ödemeleri (her %20'de) ve %80 tamamlama primi
    if (!aktifIs.surPrim) {
      const basamak = Math.floor(surY / 20);
      if (basamak > aktifIs.sonBasamak && basamak < 4) {
        const araTl = Math.max(30, Math.round((p.odul * 0.15) / 5) * 5);
        aktifIs.sonBasamak = basamak;
        paraVer(araTl);
        bildir(`Tarla sürümü %${basamak * 20} · +${araTl} ₺`);
      }
      if (surY >= 80) {
        aktifIs.surPrim = true;
        aktifIs.asama = 'ek';
        aktifIs.sonBasamak = Math.floor(ekY / 20);
        const prim = Math.max(120, Math.round((p.odul * 0.55) / 10) * 10);
        paraVer(prim);
        bildir(`${p.koyAd} tarlası sürüldü! +${prim} ₺ · Şimdi Mibzer ile ekebilirsin.`);
      }
    } else if (!aktifIs.ekPrim) {
      const basamak = Math.floor(ekY / 20);
      if (basamak > aktifIs.sonBasamak && basamak < 4) {
        const araTl = Math.max(30, Math.round((p.odul * 0.15) / 5) * 5);
        aktifIs.sonBasamak = basamak;
        paraVer(araTl);
        bildir(`Ekim ilerlemesi %${basamak * 20} · +${araTl} ₺`);
      }
      if (ekY >= 80) {
        aktifIs.ekPrim = true;
        aktifIs.asama = 'bitti';
        const prim = Math.max(150, Math.round((p.odul * 0.65) / 10) * 10);
        paraVer(prim);
        bildir(`${p.koyAd} tarlası ekildi! +${prim} ₺ · Filizler zamanla olgunlaşacak.`);
      }
    }
  }

  // Ekili filizlerin zamanla altın buğday/arpaya olgunlaşması (170 → 255)
  function olgunlasmaGuncelle(dt) {
    if (!aktifKoy) return;
    olgunZaman += dt;
    if (olgunZaman < 0.5) return;
    const artis = Math.max(1, Math.round(olgunZaman * 2.1)); // ~40 sn'de olgunlaşır
    olgunZaman = 0;
    let degisti = false;
    for (const p of aktifKoy.parseller) {
      if (p.ekiliSay <= p.olgunSay) continue;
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
            if (v < DURUM_OLGUN - 10 && nv >= DURUM_OLGUN - 10) p.olgunSay++;
            degisti = true;
          }
        }
      }
    }
    if (degisti) aktifKoy.doku.needsUpdate = true;
  }

  function hudGuncelle() {
    if (!hudEl) return;
    const traktorMu = ctx?.d?.araba?.tur === 'traktor';
    const goster = !!(aktifKoy && (takiliAlet || (aktifIs && aktifIs.koyId === aktifKoy.koy.id && aktifIs.asama !== 'bitti')));
    hudEl.classList.toggle('acik', goster);
    if (goster && aktifKoy) {
      const p = aktifKoy.parseller[aktifIs?.parselIdx ?? 0] ?? aktifKoy.parseller[0];
      const sur = Math.round(parselYuzde(p, 'surulmus'));
      const ek = Math.round(parselYuzde(p, 'ekili'));
      const modEk = takiliAlet?.tur === 'mibzer' || (aktifIs?.surPrim && !aktifIs?.ekPrim);
      const yuzde = modEk ? ek : sur;
      hudBasEl.textContent = `${aktifKoy.koy.ad} · ${p.donum} dönüm`;
      hudAletEl.textContent = takiliAlet
        ? `${takiliAlet.bilgi.kisa} (${takiliAlet.inik ? 'İnik' : 'Kalkık'})`
        : (traktorMu ? 'Alet tak (F)' : 'Traktör seç (K)');
      hudDolguEl.style.width = `${Math.min(100, yuzde)}%`;
      hudYuzdeEl.textContent = `${modEk ? 'Ekim' : 'Sürüm'} %${yuzde}`;
    }
    if (dokBtnEl) {
      const btnAcik = !!(traktorMu && takiliAlet && takiliAlet.tur !== 'romork' && (!ctx?.kip || ctx.kip.aktifAd === 'arac'));
      dokBtnEl.classList.toggle('gorunur', btnAcik);
      if (btnAcik) {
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

    // 2) Traktör aracı değiştiyse aleti güvenle çıkar
    const araba = ctx?.d?.araba;
    const surus = ctx?.d?.surus;
    const traktorAktif = araba?.tur === 'traktor';
    if (takiliAlet && !traktorAktif) aletTak(null);

    // 3) V tuşu ile aleti indir / kaldır
    if (takiliAlet && traktorAktif && ctx?.girdi?.tusuAldi?.('KeyV')) {
      aletIndir();
    }

    // 4) Takılı aleti traktör arka 3 nokta askısına kilitle + aktif toprak işleme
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
        // Tarla sınırının içindeyse toz, hafif çekiş yükü ve dizel motor yük sesi
        const tarlaIcinde = islenen > 0 || aktifKoy.parseller.some((p) => barX >= p.x0 && barX <= p.x1 && barZ >= p.z0 && barZ <= p.z1);
        if (tarlaIcinde) {
          toprakCalisiyor = true;
          const zY = ctx?.zemin?.y ?? ctx?.d?.zemin?.y;
          const py = zY ? zY(barX, barZ) : (araba.grup.position.y);
          tozYay(barX, py, barZ, -fx * hiz * 0.35, 0.35, -fz * hiz * 0.35, mobil ? 1 : 2);
          // Hafif toprak sürüm direnci (gerçekçi traktör çekiş hissi)
          if (surus && Math.abs(surus.hiz) > 5.2) surus.hiz *= Math.max(0.88, 1 - dtC * 0.65);
          if (islenen > 0) hudGuncelle();
        }
      }
    }

    // 5) Motor yük, hidrolik, toz ve çiftçi (toz önce güncellenir → telefonda çizim sayısı her karede ≤ 4!)
    if (hidrolikSure > 0) {
      hidrolikSure -= dtC;
      ctx?.ses?.hidrolikGuncelle?.(hidrolikSure > 0);
    }
    if (toprakCalisiyor) {
      const yuk = Math.min(1, 0.42 + Math.abs(surus?.hiz ?? 0) * 0.08);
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
  }

  // Harita ve HUD için tarla işleri listesi
  function isler() {
    if (!aktifKoy) return [];
    return aktifKoy.parseller.map((p) => ({
      id: `tarla:${p.koyId}:${p.index}`,
      koyId: p.koyId,
      koyAd: p.koyAd,
      ad: `${p.koyAd} Tarlası ${p.index + 1}`,
      x: Math.round(p.mx),
      z: Math.round(p.mz),
      donum: p.donum,
      odul: p.odul,
      durum: parselYuzde(p, 'olgun') >= 75 ? 'olgun'
        : parselYuzde(p, 'ekili') >= 75 ? 'ekili'
        : parselYuzde(p, 'surulmus') >= 75 ? 'surulmus' : 'aniz',
      surulmusYuzde: Math.round(parselYuzde(p, 'surulmus') * 10) / 10,
      ekiliYuzde: Math.round(parselYuzde(p, 'ekili') * 10) / 10,
      olgunYuzde: Math.round(parselYuzde(p, 'olgun') * 10) / 10,
      aktif: !!(aktifIs && aktifIs.koyId === p.koyId && aktifIs.parselIdx === p.index),
    }));
  }

  function durum() {
    const p = aktifKoy?.parseller?.[aktifIs?.parselIdx ?? 0] ?? aktifKoy?.parseller?.[0] ?? null;
    let cizim = 0;
    grup.traverseVisible((o) => { if (o.isMesh || o.isPoints) cizim++; });
    return {
      koyAd: aktifKoy?.koy?.ad ?? null,
      parselSayisi: aktifKoy?.parseller?.length ?? 0,
      alet: takiliAlet?.tur ?? null,
      inik: !!takiliAlet?.inik,
      aktifIs: aktifIs ? { ...aktifIs } : null,
      surulmusYuzde: p ? Math.round(parselYuzde(p, 'surulmus') * 10) / 10 : 0,
      ekiliYuzde: p ? Math.round(parselYuzde(p, 'ekili') * 10) / 10 : 0,
      olgunYuzde: p ? Math.round(parselYuzde(p, 'olgun') * 10) / 10 : 0,
      kazanilan: kazanilanToplam,
      cizim,
      parselKonum: p ? { x: p.mx, z: p.mz, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 } : null,
      ciftciKonum: aktifKoy?.ciftciYer ?? null,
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
    koyYukle,
  };
}
