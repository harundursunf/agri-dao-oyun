// Gerçekçi yol yüzeyi (onaylanan örnek sahne ornek/ornekler/yol.js'ten oyuna): kodla üretilen asfalt (agrega taneleri,
// bağlayıcı), çakıl ve toprak dokuları; büyük ölçekli maske (yama, timsah sırtı çatlak, katranlı derz, su birikintisi);
// tekerlek izi koyulaşması; gölgelendiricide çizilen yol çizgileri (geometri yok, kalınlık yok: teker çizgiye gömülmez);
// ıslaklık (hava.js → HAVA_U.islaklik): koyulaşma, su filmi (bilgisayarda clearcoat), birikintide ayna gibi yüzey,
// damla halkaları, gökten Fresnel yansıması; gece çizgi ve reflektör parlaması. Hazır resim yok.
//
// Yol ağları köşe başına `yolB` niteliği taşır: (o: eksenden yanal uzaklık m, s: yol boyu m, tur, w: yarı genişlik m).
// tur: 0 eski görünüş (nitelik yok) · 1 asfalt · 2 asfalt + kesikli orta çizgi · 3 + kenar çizgileri · 4 stabilize ·
//      5 toprak · 6 banket çakılı · 7 çelik bariyer · 8 dikme gövdesi · 9 dikme bandı · 10 reflektör ·
//      11 bölünmüş yolun bir kolu (iki şerit + sağda kaplı banket; o > 0 sağ) · 12 tek şeritli tek yön (yalnız kenar çizgisi)
// Dokular dünya koordinatlı (gölgelendiricide, uv gerekmez). Tek derleme: değişen her şey uniform.
import * as THREE from './lib/three.module.js';
import { kureHesap, normalHesap } from './hizli-geo.js';

export const YOL_TUR = { eski: 0, asfalt: 1, asfaltOrta: 2, asfaltKenar: 3, stabilize: 4, toprak: 5, banket: 6, bariyer: 7, dikme: 8, dikmeBant: 9, reflektor: 10, bolunmus: 11, tekYon: 12 };

// her karede yol-yansima.js günceller (bağlı değilse gök yansıması ve gece parlaması kapalı kalır)
export const YOL_U = (globalThis.__agridaYolU ??= {
  gok: { value: new THREE.Color(0, 0, 0) }, // ıslak yolda Fresnel ile yansıyan gök/pus rengi (doğrusal)
  gece: { value: 0 },
  d1: { value: null }, d2: { value: null }, d3: { value: null }, makro: { value: null },
});

// ---------------- kodla üretilen dokular ----------------
function karma(i, j, t = 0) {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x165667b1 + t * 0x27d4eb2f, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; h = Math.imul(h, 0x165667b1); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function rastgele(tohum = 1) { let s = tohum >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function fbm(n, katlar, tohum) { // döşenebilir değer gürültüsü toplamı: [[periyot hücre, genlik]]
  const o = new Float32Array(n * n);
  katlar.forEach(([p, g], k) => {
    const s = n / p, t = tohum * 31 + k;
    for (let y = 0; y < n; y++) {
      const fy = y / s, j = Math.floor(fy), ty = fy - j, uy = ty * ty * (3 - 2 * ty), j0 = j % p, j1 = (j + 1) % p;
      for (let x = 0; x < n; x++) {
        const fx = x / s, i = Math.floor(fx), tx = fx - i, ux = tx * tx * (3 - 2 * tx), i0 = i % p, i1 = (i + 1) % p;
        const a = karma(i0, j0, t), b = karma(i1, j0, t), c = karma(i0, j1, t), d = karma(i1, j1, t);
        o[y * n + x] += (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * g;
      }
    }
  });
  return o;
}
function taneler(n, adet, rMin, rMax, rnd, yaz) { // elips taşlar (sarmalı)
  for (let k = 0; k < adet; k++) {
    const cx = rnd() * n, cy = rnd() * n, r = rMin + (rMax - rMin) * Math.pow(rnd(), 1.6), e = 0.65 + rnd() * 0.5, a = rnd() * Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(r * 1.3), renk = rnd(), yuk = 0.6 + rnd() * 0.4;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const u = (dx * ca + dy * sa) / r, w = (-dx * sa + dy * ca) / (r * e), d = u * u + w * w;
      if (d > 1) continue;
      yaz(((Math.floor(cy) + dy + n) % n) * n + ((Math.floor(cx) + dx + n) % n), Math.sqrt(1 - d) * yuk, renk);
    }
  }
}
// yükseklikten normal (Sobel) → iki kanal (0..255)
function normalYaz(h, n, guc, v, ofs) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const H = (xx, yy) => h[((yy + n) % n) * n + ((xx + n) % n)];
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * guc;
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * guc;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4 + ofs;
    v[i] = (-dx / l * 0.5 + 0.5) * 255; v[i + 1] = (-dy / l * 0.5 + 0.5) * 255;
  }
}
const k8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));

// asfalt: RGB = albedo çarpanı / 2 (ortalama ~1), A = pürüzlülük; yükseklik normal için döner (3 m karo)
function asfaltUret(n, v) {
  const metre = 3, rnd = rastgele(7), H = new Float32Array(n * n), C = new Float32Array(n * n).fill(-1);
  const px = n / metre / 1000;
  const ince = fbm(n, [[Math.max(8, n / 4), 0.5], [Math.max(4, n / 8), 0.3], [Math.max(2, n / 16), 0.2]], 3), buyuk = fbm(n, [[4, 0.6], [8, 0.4]], 5);
  taneler(n, Math.round(n * n / (px * px) / 260), Math.max(0.8, 4 * px), Math.max(1.2, 8 * px), rnd, (i, h, r) => { if (h > H[i]) { H[i] = h; C[i] = r; } });
  taneler(n, Math.round(n * n / (px * px) / 90), Math.max(0.5, 1.5 * px), Math.max(0.8, 3.5 * px), rnd, (i, h, r) => { const hh = h * 0.7; if (hh > H[i]) { H[i] = hh; C[i] = r; } });
  const L = new Float32Array(n * n * 3); let top = 0;
  for (let i = 0; i < n * n; i++) {
    const b = 0.22 + 0.025 * ince[i] + 0.02 * buyuk[i];
    let r = b, g = b, bb = b * 1.02;
    if (!(C[i] < 0 || H[i] < 0.18)) {
      const t = C[i], gg = 0.29 + 0.15 * t + 0.03 * buyuk[i], sic = t > 0.85 ? 0.035 : t < 0.1 ? -0.02 : 0, kenar = Math.min(1, H[i] * 2.2);
      r = b + (gg + sic - b) * kenar; g = b + (gg + sic * 0.4 - b) * kenar; bb = b + (gg - sic * 0.5 + 0.01 - b) * kenar;
    }
    L[i * 3] = r; L[i * 3 + 1] = g; L[i * 3 + 2] = bb; top += (r + g + bb) / 3;
  }
  const ort = top / (n * n);
  for (let i = 0; i < n * n; i++) {
    v[i * 4] = k8(L[i * 3] / ort / 2); v[i * 4 + 1] = k8(L[i * 3 + 1] / ort / 2); v[i * 4 + 2] = k8(L[i * 3 + 2] / ort / 2);
    v[i * 4 + 3] = k8((C[i] < 0 || H[i] < 0.18 ? 0.93 : 0.72 - 0.1 * H[i]) + 0.04 * ince[i]);
    H[i] = H[i] * 0.9 + ince[i] * 0.12 - (C[i] < 0 ? 0.08 : 0);
  }
  return H;
}
// çakıl ve toprak (1,6 m karo): RGB albedo çarpanı / 2, A pürüzlülük
function cakilUret(n, v) {
  const rnd = rastgele(11), H = new Float32Array(n * n), C = new Float32Array(n * n).fill(-1), ince = fbm(n, [[Math.max(4, n / 8), 0.6], [Math.max(2, n / 32), 0.4]], 9);
  const k = n / 512;
  taneler(n, Math.round(2600 * k * k), Math.max(0.8, 3 * k), Math.max(1.5, 9 * k), rnd, (i, h, r) => { if (h > H[i]) { H[i] = h; C[i] = r; } });
  taneler(n, Math.round(9000 * k * k), Math.max(0.5, 1 * k), Math.max(0.8, 3 * k), rnd, (i, h, r) => { if (h * 0.6 > H[i]) { H[i] = h * 0.6; C[i] = r; } });
  const L = new Float32Array(n * n * 3); let top = 0;
  for (let i = 0; i < n * n; i++) {
    let r, g, b;
    if (C[i] < 0) { const t = 0.34 + 0.08 * ince[i]; r = t * 1.05; g = t * 0.97; b = t * 0.86; }
    else { const t = C[i], gg = 0.38 + 0.32 * t, sic = t > 0.6 ? 0.05 : 0, kk = Math.min(1, H[i] * 1.8) * (0.75 + 0.25 * ince[i]); r = gg * kk + sic; g = gg * kk + sic * 0.5; b = gg * kk * 0.95; r = Math.max(r, 0.12); g = Math.max(g, 0.11); b = Math.max(b, 0.1); }
    L[i * 3] = r; L[i * 3 + 1] = g; L[i * 3 + 2] = b; top += (r + g + b) / 3;
  }
  const ort = top / (n * n);
  for (let i = 0; i < n * n; i++) {
    v[i * 4] = k8(L[i * 3] / ort / 2); v[i * 4 + 1] = k8(L[i * 3 + 1] / ort / 2); v[i * 4 + 2] = k8(L[i * 3 + 2] / ort / 2);
    v[i * 4 + 3] = k8(0.9 - 0.14 * H[i]);
  }
  return H;
}
// büyük ölçekli asfalt maskesi (12 m × 96 m, o × s): R su birikintisi tabanı, G koyuluk (yama, çatlak, leke), A katranlı derz
function makroUret(W, L, v) {
  const ppm = W / 12, rnd = rastgele(5);
  const gur = (x, y, hucre, t) => {
    const fx = x / hucre, fy = y / hucre, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
    const P = Math.round(96 / hucre), J = (q) => ((q % P) + P) % P;
    const a = karma(i, J(j), t), b = karma(i + 1, J(j), t), c = karma(i, J(j + 1), t), d = karma(i + 1, J(j + 1), t);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const yamalar = [];
  for (let k = 0; k < 7; k++) { const o = (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 3.2), s = rnd() * 96, en = 0.8 + rnd() * 2.2, boy = 1 + rnd() * 5; yamalar.push([o - en / 2, o + en / 2, s, s + boy]); }
  const enine = Array.from({ length: 9 }, () => rnd() * 96);
  for (let y = 0; y < L; y++) {
    const s = y / ppm;
    for (let x = 0; x < W; x++) {
      const o = x / ppm - 6, ao = Math.abs(o), i = (y * W + x) * 4;
      const n1 = gur(o, s, 1.6, 2), n2 = gur(o, s, 0.5, 3), n3 = gur(o, s, 6, 4);
      const su = Math.max(0, Math.min(1, n1 * 0.65 + n2 * 0.35 + (n3 - 0.5) * 0.5));
      let koyu = 0, katran = 0;
      for (const [a, b, c, d] of yamalar) if (o > a && o < b && s > c && s < d) { koyu = Math.max(koyu, 0.35); if (Math.min(o - a, b - o, s - c, d - s) < 0.05) katran = 1; }
      if (Math.abs(o - 0.02 * Math.sin(s * 0.7)) < 0.025 + 0.02 * gur(o, s, 0.4, 5) && gur(0, s, 4, 6) > 0.35) katran = Math.max(katran, 0.9);
      for (const e of enine) { if (Math.abs(s - e - 0.15 * Math.sin(o * 1.7 + e)) < 0.02 && ao < 4.4) katran = Math.max(katran, 0.85); }
      const izBolge = Math.min(Math.abs(ao - 1.05), Math.abs(ao - 2.65)) < 0.45;
      const timsah = izBolge && gur(o, s, 8, 7) > 0.62 ? (Math.abs(Math.sin(o * 21 + s * 3.3) * Math.sin(s * 17 - o * 5)) < 0.06 ? 0.7 : 0) : 0;
      koyu = Math.max(koyu, timsah * 0.8, (gur(o, s, 2.5, 8) - 0.5) * 0.4 + 0.08);
      v[i] = Math.round(su * 255); v[i + 1] = Math.round(Math.max(0, Math.min(1, koyu)) * 255); v[i + 2] = 0; v[i + 3] = Math.round(katran * 255);
    }
  }
}
function doku(v, w, h, tekrarS = true) {
  const t = new THREE.DataTexture(v, w, h, THREE.RGBAFormat);
  t.wrapS = tekrarS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  return t;
}

// Dokular bir kez kurulur. Önce nötr (çarpan 1, düz normal) kurulur, asıl içerik açılıştan sonra boşta üretilir: açılış uzamaz.
let _dokular = null;
export function yolDokulari(mobil) {
  if (_dokular) return _dokular;
  const n = mobil ? 256 : 512, MW = mobil ? 128 : 256, ML = mobil ? 1024 : 2048;
  const v1 = new Uint8Array(n * n * 4).fill(128), v2 = new Uint8Array(n * n * 4).fill(128), v3 = new Uint8Array(n * n * 4).fill(128), vm = new Uint8Array(MW * ML * 4);
  for (let i = 3; i < v1.length; i += 4) { v1[i] = 230; v3[i] = 225; }
  for (let i = 0; i < vm.length; i += 4) vm[i + 1] = 20;
  const d1 = doku(v1, n, n), d2 = doku(v2, n, n), d3 = doku(v3, n, n), makro = doku(vm, MW, ML, false);
  d2.anisotropy = 4;
  YOL_U.d1.value = d1; YOL_U.d2.value = d2; YOL_U.d3.value = d3; YOL_U.makro.value = makro;
  _dokular = { d1, d2, d3, makro, hazir: false, sure: 0, bellekMB: ((n * n * 3 + MW * ML) * 4 * 1.33) / 1048576 };
  const yukle = (r) => { // üretilen veriyi dokulara koy (GPU'ya bir kez yüklenir)
    v1.set(r.v1); v2.set(r.v2); v3.set(r.v3); vm.set(r.vm);
    d1.needsUpdate = d2.needsUpdate = d3.needsUpdate = makro.needsUpdate = true;
    _dokular.hazir = true; _dokular.sure = r.sure;
  };
  const uret = (n, MW, ML) => { // saf hesap: hem işçide hem ana iş parçacığında çalışır
    const t0 = performance.now(), v1 = new Uint8Array(n * n * 4), v2 = new Uint8Array(n * n * 4), v3 = new Uint8Array(n * n * 4), vm = new Uint8Array(MW * ML * 4);
    normalYaz(asfaltUret(n, v1), n, 1.5, v2, 0);
    normalYaz(cakilUret(n, v3), n, 3.5, v2, 2);
    makroUret(MW, ML, vm);
    return { v1, v2, v3, vm, sure: performance.now() - t0 };
  };
  // Doku üretimi Web Worker'da (ana iş parçacığı takılmaz; telefonda ~0,3–1 sn hesap). İşçi yoksa boşta, tek seferde.
  const isciyle = () => {
    const kod = [karma, rastgele, fbm, taneler, normalYaz, asfaltUret, cakilUret, makroUret].map(String).join('\n')
      + `\nconst k8 = ${String(k8)};\nconst uret = ${String(uret)};\nonmessage = (e) => { const r = uret(...e.data); postMessage(r, [r.v1.buffer, r.v2.buffer, r.v3.buffer, r.vm.buffer]); close(); };`;
    const url = URL.createObjectURL(new Blob([kod], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = (e) => { yukle(e.data); URL.revokeObjectURL(url); };
    w.onerror = (h) => { console.warn('yol dokusu işçisi', h.message); URL.revokeObjectURL(url); bostaUret(); };
    w.postMessage([n, MW, ML]);
  };
  const bostaUret = () => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => yukle(uret(n, MW, ML)), { timeout: 3000 }) : setTimeout(() => yukle(uret(n, MW, ML)), 100));
  if (typeof location !== 'undefined' && /[?&](foto|yoldoku)/.test(location.search)) yukle(uret(n, MW, ML)); // görüntü kipinde hemen
  else if (typeof Worker === 'function' && typeof Blob === 'function') { try { setTimeout(isciyle, 1500); } catch { bostaUret(); } }
  else setTimeout(bostaUret, 2500);
  return _dokular;
}

// ---------------- gölgelendirici ----------------
// m: dokuEkle(…, { havaTur: 'yol', yolYeni: true }) ile kurulmuş malzeme (vDk, vDkN, dkKarM, uHavaIslak, uHavaZaman ondan)
export function yolGolgelendiriciEkle(m, { mobil = false } = {}) {
  const D = yolDokulari(mobil);
  m.defaultAttributeValues = { ...(m.defaultAttributeValues ?? {}), yolB: [0, 0, 0, 0] }; // niteliksiz ağlar: eski görünüş
  m.userData.yolCizgiGolgelendirici = true; // sahne.js / koyler.js: geometrik çizgi kurma
  const eski = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    Object.assign(s.uniforms, { uYolD1: { value: D.d1 }, uYolD2: { value: D.d2 }, uYolD3: { value: D.d3 }, uYolMakro: { value: D.makro }, uYolGok: YOL_U.gok, uYolGece: YOL_U.gece });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 yolB;\nvarying vec2 vYolOS;\nflat varying float vYolTur;\nvarying float vYolW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYolOS = yolB.xy; vYolTur = yolB.z; vYolW = yolB.w;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uYolD1; uniform sampler2D uYolD2; uniform sampler2D uYolD3; uniform sampler2D uYolMakro;
uniform vec3 uYolGok; uniform float uYolGece;
varying vec2 vYolOS; flat varying float vYolTur; varying float vYolW;
float yolK21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
int yTur = int(vYolTur + 0.5);
bool yolBol = yTur == 11, yolTek = yTur == 12; if (yTur >= 11) yTur = 3; // şehirlerarası yol: çizgileri ve izleri ayrı, gerisi asfalt
float yolIz = 0.0, yolSuT = 0.0, yolCizgi = 0.0, yolKatran = 0.0, yolPuruz = -1.0, yolMetal = 0.0, yolRefl = 0.0, yolDnK = 0.0;
float yolKarKap = -1.0, yolKisIslak = 0.0; // kışın asfalt: kar örtüsü oranı (−1: bilinmiyor, düz örtü), karı erimiş ıslaklık
vec3 yolKarTon = vec3(1.0);
vec2 yolDn = vec2(0.0);
if (yTur >= 1) {
  float yO = vYolOS.x, ySs = vYolOS.y, yW = vYolW, yAo = abs(yO);
  if (yTur <= 3) { // asfalt: iki ölçekte (3 m ve ~10 m, döndürülmüş) agrega dokusu → karo tekrarı görünmesin
    vec2 u1 = vDk.xz / 3.0;
    vec4 a = texture2D(uYolD1, u1), a2 = texture2D(uYolD1, vec2(u1.y, -u1.x) * 0.29 + 0.37);
    diffuseColor.rgb *= mix(a.rgb, a2.rgb, 0.35) * 2.0;
    yolPuruz = mix(a.a, a2.a, 0.35);
    yolDn = texture2D(uYolD2, u1).rg * 2.0 - 1.0; yolDnK = 1.0;
    if (yW > 0.5) {
      float serit = yW > 2.6 ? yW * 0.5 : 0.0;
      float dIz = min(abs(yAo - max(serit - 0.8, 0.0)), abs(yAo - (serit + 0.8)));
      if (yolBol) dIz = abs(abs(abs(yO + 0.65) - 1.7) - 0.8); // iki şeridin ortası −2,35 ve +1,05
      yolIz = exp(-(dIz * dIz) / 0.1);
      vec4 mk = texture2D(uYolMakro, vec2(clamp((yO + 6.0) / 12.0, 0.0, 1.0), ySs / 96.0));
      yolKatran = mk.a * step(yAo, yW - 0.15);
      diffuseColor.rgb *= 1.0 - 0.45 * mk.g;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035), yolKatran * 0.75);
      diffuseColor.rgb *= mix(1.0, 0.86, yolIz);
      float yolEski = 0.0, yolYama = 0.0;
      if (yolBol) { // uzun yol tek renk değil: 500–700 m'lik taze (koyu) ve eski (açık, boz) kaplama bölümleri, ek yerinde koyu derz, şeritte dörtgen yamalar
        float bB = ySs / 640.0, bN = floor(bB), bR = yolK21(vec2(bN, 3.7)), bU = (bB - bN) * 640.0;
        yolEski = bR < 0.34 ? -1.0 : (bR > 0.68 ? 1.0 : 0.0);
        float seN = yO < -0.65 ? 1.0 : 2.0, yB = ySs / 52.0 + seN * 0.37, yN = floor(yB), yR = yolK21(vec2(yN, seN * 9.1)), yU = (yB - yN) * 52.0, yBoy = 7.0 + 30.0 * yolK21(vec2(yN, seN + 21.3));
        float yYan = yO + 0.65 + (seN < 1.5 ? 1.7 : -1.7); // şerit ortasından uzaklık
        if (yR < (yolEski > 0.5 ? 0.2 : (yolEski < -0.5 ? 0.0 : 0.09))) yolYama = step(4.0, yU) * step(yU, 4.0 + yBoy) * step(abs(yYan), 1.55);
        float yKe = yolYama * (1.0 - step(0.05, min(min(yU - 4.0, 4.0 + yBoy - yU), 1.55 - abs(yYan))));
        float yTon = yolEski > 0.5 ? 1.16 + 0.1 * dkF(vDk.xz * 0.11 + 3.3) : (yolEski < -0.5 ? 0.74 : 0.97);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.05, 1.0, 0.94), 0.8); // videolardaki gri-boz asfalt (kasaba asfaltı maviye çalıyor)
        diffuseColor.rgb *= mix(yTon, 0.7, yolYama) * (yolEski > 0.5 && yolYama < 0.5 ? vec3(1.03, 1.0, 0.94) : vec3(1.0));
        yolKatran = max(yolKatran * (yolEski < -0.5 ? 0.0 : 1.0), max(yKe, 1.0 - step(0.09, min(bU, 640.0 - bU))) * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035), max(yKe, 1.0 - step(0.09, min(bU, 640.0 - bU))) * 0.6);
      }
      float kenar = smoothstep(yW - 1.1, yW - 0.15, yAo);
      yolSuT = clamp((mk.r * (0.45 + 0.6 * kenar + 0.35 * yolIz) - 0.28) * 2.6, 0.0, 1.0);
      float fo = max(fwidth(yO), 0.002);
      if (yolBol) { // solda ve sağda düz çizgi, iki şeridin arasında 6 m çizgi + 12 m boşluk; sağdaki çizginin dışı kaplı banket
        yolCizgi = (1.0 - smoothstep(0.065 - fo, 0.065 + fo, abs(yO + 0.65))) * step(fract(ySs / 18.0), 0.3333);
        yolCizgi = max(yolCizgi, 1.0 - smoothstep(0.075 - fo, 0.075 + fo, min(abs(yO + yW - 0.45), abs(yO - yW + 1.75))));
        if (yolEski > 0.5) yolCizgi *= smoothstep(0.18, 0.5, dkF(vDk.xz * 2.7 + 0.9) + 0.12); // eski kaplamada çizgi aşınmış
        yolCizgi *= 1.0 - yolYama * step(0.5, yolK21(vec2(floor(ySs / 52.0), 5.5)));
      } else if (yolTek) yolCizgi = 1.0 - smoothstep(0.075 - fo, 0.075 + fo, abs(yAo - (yW - 0.35)));
      else if (yTur >= 2) yolCizgi = (1.0 - smoothstep(0.06 - fo, 0.06 + fo, yAo)) * step(fract(ySs / 12.0), 0.3333);
      if (yTur == 3 && !yolBol && !yolTek) yolCizgi = max(yolCizgi, 1.0 - smoothstep(0.075 - fo, 0.075 + fo, abs(yAo - (yW - 0.35))));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.83, 0.79) * (0.88 + 0.24 * a.g), yolCizgi * 0.93);
      // Karda asfalt bembeyaz kalmaz: araçların geçtiği teker izlerinde kar erir (ıslak koyu asfalt, kenarı düzensiz),
      // izlerin arasında ve şerit ortasında yer yer çiğnenmiş kirli kar, kenarlarda kar (düzensiz sınır)
      if (uHavaKar > 0.005) {
        float kn1 = dkF(vDk.xz * 0.7 + 1.7), kn2 = dkN(vDk.xz * 3.1 + 5.2);
        float izAc = 1.0 - smoothstep(0.20, 0.50, dIz + (kn2 - 0.5) * 0.22);
        float kenarK = smoothstep(yW - 1.2, yW - 0.3, yAo + (kn1 - 0.5) * 0.8);
        // izlerin dışı: çiğnenmiş sıkı kar (yer yer incelir, asfalt seçilir); izler karı keser
        float ortaK = (0.82 - 0.50 * smoothstep(0.52, 0.80, kn1 + (kn2 - 0.5) * 0.12)) * (0.45 + 0.55 * uHavaKar);
        yolKarKap = clamp(max(kenarK, ortaK) * (1.0 - izAc * 0.97), 0.0, 1.0);
        yolKarTon = mix(vec3(0.80, 0.78, 0.76), vec3(1.0), kenarK);
        yolKisIslak = (1.0 - yolKarKap) * smoothstep(0.0, 0.3, uHavaKar);
      }
    }
  } else if (yTur <= 6) { // stabilize, toprak, banket: çakıl/toprak
    vec2 u3 = vDk.xz / 1.1;
    vec4 g = texture2D(uYolD3, u3), g2 = texture2D(uYolD3, vec2(u3.y, -u3.x) * 1.73 + 0.21);
    float guc = yTur == 5 ? 0.5 : (yTur == 6 ? 1.0 : 0.85);
    diffuseColor.rgb *= mix(vec3(1.0), mix(g.rgb, g2.rgb, 0.4) * 2.0, guc);
    yolPuruz = g.a;
    yolDn = texture2D(uYolD2, u3).ba * 2.0 - 1.0; yolDnK = 0.6 + guc * 0.6;
    if (yTur == 5 || yTur == 4) {
      float dIz = abs(yAo - 0.8);
      yolIz = exp(-(dIz * dIz) / 0.06) * step(yAo, yW);
      vec4 mk = texture2D(uYolMakro, vec2(fract(vDk.x / 11.0), vDk.z / 87.0));
      yolSuT = clamp((mk.r * (0.35 + 0.85 * yolIz) - 0.3) * 2.6, 0.0, 1.0) * (yTur == 5 ? 1.0 : 0.6);
      if (uHavaKar > 0.005 && yW > 0.5) {
        // Karda toprak/stabilize yol: araçların çiğnediği geniş, koyu, ıslak çamur şeridi (iki teker izi birbirine yakın,
        // kenarları düzensiz; izlerde su tutar), ortada yer yer kirli kar sırtı, kenarlarda kar. Çamur sıcak kahverengi.
        float kn1 = dkF(vDk.xz * 0.7 + 1.7), kn2 = dkN(vDk.xz * 3.1 + 5.2), kn3 = dkN(vDk.xz * 0.23 + 8.3);
        float izAc = (1.0 - smoothstep(0.34, 0.74, dIz + (kn2 - 0.5) * 0.26 + (kn3 - 0.5) * 0.3)) * step(yAo, yW);
        float kenarK = smoothstep(yW - 0.75, yW - 0.1, yAo + (kn1 - 0.5) * 0.7);
        float ortaK = (0.80 - 0.55 * smoothstep(0.42, 0.74, kn1 + (kn2 - 0.5) * 0.12)) * (0.45 + 0.55 * uHavaKar);
        yolKarKap = clamp(max(kenarK, ortaK) * (1.0 - izAc * 0.98), 0.0, 1.0);
        yolKarTon = mix(vec3(0.74, 0.70, 0.64), vec3(1.0), kenarK); // çiğnenmiş kar çamurlu, kirli
        yolKisIslak = (1.0 - yolKarKap) * smoothstep(0.0, 0.3, uHavaKar);
        float camurM = (1.0 - yolKarKap) * smoothstep(0.0, 0.3, uHavaKar);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.165, 0.135) * (0.75 + 0.5 * g.g) * (0.8 + 0.4 * kn2), camurM * 0.72);
        yolSuT = clamp((mk.r * (0.45 + 0.75 * yolIz) - 0.52) * 3.2, 0.0, 1.0) * izAc; // izlerin çukurunda yer yer su (her yer ayna olmasın)
      }
    }
  } else if (yTur == 7) { yolMetal = 1.0; yolPuruz = 0.5; diffuseColor.rgb *= 0.78 + 0.34 * dkN(vec2(dot(vDk.xz, vec2(0.7, 0.7)) * 0.9, vDk.y * 6.0)); } // galvaniz: lekeli, yarı mat
  else if (yTur <= 9) { yolPuruz = 0.55; }
  else { yolRefl = 1.0; yolPuruz = 0.3; }
}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
float yolIslak = 0.0, yolSu = 0.0;
if (yTur >= 1) {
  if (yolPuruz >= 0.0) roughnessFactor = yolPuruz;
  roughnessFactor = mix(roughnessFactor, 0.5, yolCizgi);
  roughnessFactor = mix(roughnessFactor, 0.55, yolKatran) - 0.08 * yolIz;
  metalnessFactor = max(metalnessFactor, yolMetal * 0.4);
  if (uHavaIslak > 0.005 || yolKisIslak > 0.005) {
    float isM = max(uHavaIslak * (1.0 - dkKarM), yolKisIslak * 0.62); // yağmur ya da karı erimiş asfalt
    yolIslak = isM * (0.82 + 0.18 * yolIz) * (yTur >= 4 && yTur <= 6 ? 0.75 : 1.0);
    yolSu = yolSuT * isM;
    diffuseColor.rgb *= mix(1.0, yTur <= 3 ? 0.48 : (yTur <= 6 ? 0.62 : 0.85), yolIslak);
    diffuseColor.rgb *= 1.0 - 0.45 * yolSu;
    roughnessFactor = mix(roughnessFactor, 0.3 * roughnessFactor + 0.1, yolIslak);
    roughnessFactor = mix(roughnessFactor, 0.035, yolSu);
  }
  roughnessFactor = clamp(roughnessFactor, 0.03, 1.0);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (yTur >= 1 && yolDnK > 0.0) {
  float yPx = length(fwidth(vDk.xz));
  float yK = yolDnK * 0.6 * (1.0 - smoothstep(0.015, 0.1, yPx)) * (1.0 - clamp(yolSu * 1.3 + yolIslak * 0.6, 0.0, 1.0));
  vec3 yN = normalize(vDkN + vec3(yolDn.x, 0.0, -yolDn.y) * yK);
  #ifndef USE_CLEARCOAT
  if (yolSu > 0.02) { // telefonda damla halkaları ana normalde (tek tur)
    vec2 q = vDk.xz * 4.2, c = floor(q), f = fract(q) - 0.5, mm = vec2(yolK21(c), yolK21(c + 3.1)) - 0.5, dv = f - mm * 0.6;
    float dd = length(dv), faz = fract(uHavaZaman * 1.1 + yolK21(c + 7.7));
    float h = exp(-pow((dd - faz * 0.34) * 46.0, 2.0)) * (1.0 - faz) * step(0.35, yolK21(c + 1.3));
    yN = normalize(yN + vec3(dv.x, 0.0, dv.y) / (dd + 1e-3) * h * 0.25 * yolSu);
  }
  #endif
  normal = normalize((viewMatrix * vec4(yN, 0.0)).xyz);
}`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
#ifdef USE_CLEARCOAT
if (yTur >= 1 && yolIslak > 0.01) { // damla halkaları (su filmi)
  vec3 dalga = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    vec2 q = vDk.xz * 4.2 + float(k) * vec2(0.37, 0.71), c = floor(q), f = fract(q) - 0.5;
    vec2 mm = vec2(yolK21(c), yolK21(c + 3.1)) - 0.5, dv = f - mm * 0.6; float dd = length(dv);
    float faz = fract(uHavaZaman * 1.1 + yolK21(c + 7.7) + float(k) * 0.33);
    float h = exp(-pow((dd - faz * 0.34) * 46.0, 2.0)) * (1.0 - faz) * step(0.35, yolK21(c + 1.3));
    dalga.xz += dv / (dd + 1e-3) * h;
  }
  clearcoatNormal = normalize(clearcoatNormal + (viewMatrix * vec4(dalga, 0.0)).xyz * 0.32 * uHavaIslak * max(yolSu, 0.25));
}
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (yTur >= 1) {
  vec3 yV = normalize(cameraPosition - vDk);
  float yNdV = clamp(dot(normalize(vDkN), yV), 0.0, 1.0), yFr = 0.02 + 0.98 * pow(1.0 - yNdV, 5.0);
  totalEmissiveRadiance += uYolGok * yFr * (yolIslak * 0.3 + yolSu * 0.9);
  float yYak = 1.0 - smoothstep(12.0, 85.0, length(vViewPosition));
  totalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * yolCizgi * uYolGece * yYak * 0.2;
  totalEmissiveRadiance += vec3(1.0, 0.5, 0.1) * yolRefl * (0.25 + uYolGece * 2.2 * yYak);
}`)
      // yağmurda gök kapalı: ortam haritası açık gökten (mavi) üretildiği için ıslak yolun dolaylı yansıması ve ortam ışığı
      // renksizleştirilir (yalnız yol niteliği taşıyan ağlarda)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (yTur >= 1 && uHavaIslak > 0.005) {
  float yDs = uHavaIslak * 0.85;
  vec3 yL = vec3(0.3, 0.59, 0.11);
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(dot(reflectedLight.indirectSpecular, yL)), yDs);
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse, yL)), yDs * 0.7);
  #ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect = mix(clearcoatSpecularIndirect, vec3(dot(clearcoatSpecularIndirect, yL)), yDs);
  #endif
}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat = yTur >= 1 ? clamp(yolIslak * (0.22 + 0.3 * yolIz) + yolSu * 0.75, 0.0, 1.0) : 0.0;
material.clearcoatRoughness = mix(0.12, 0.025, clamp(yolSu + yolIz * yolIslak * 0.6, 0.0, 1.0));
#endif`);
  };
  const eskiAnahtar = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => (eskiAnahtar ? eskiAnahtar() : '') + '|yol8';
  return m;
}

// ---------------- yol ağı biriktirici (yolB niteliğiyle; sahne.js kasaba yolları) ----------------
// Bir parçanın köşe ve üçgenleri büyüyen düz dizilerde: JS listelerine göre kopyasız, çöpü az (sonuç bit bit aynı: Float32Array'e yazmak = sonda çevirmek)
export class YolToplayici {
  constructor() { this.n = 0; this.m = 0; this.kap = 512; this.p = new Float32Array(1536); this.c = new Float32Array(1536); this.b = new Float32Array(2048); this.i = new Uint32Array(3072); }
  nokta(x, y, z, c, o, s, tur, w) {
    const n = this.n++;
    if (n === this.kap) { this.kap *= 2; for (const [ad, k] of [['p', 3], ['c', 3], ['b', 4]]) { const Y = new Float32Array(this.kap * k); Y.set(this[ad]); this[ad] = Y; } }
    const q = n * 3, r = n * 4, p = this.p, C = this.c, b = this.b;
    p[q] = x; p[q + 1] = y; p[q + 2] = z; C[q] = c.r; C[q + 1] = c.g; C[q + 2] = c.b; b[r] = o; b[r + 1] = s; b[r + 2] = tur; b[r + 3] = w;
    return n;
  }
  ucgen(a, b, c) {
    if (this.m + 3 > this.i.length) { const Y = new Uint32Array(this.i.length * 2); Y.set(this.i); this.i = Y; }
    const I = this.i, m = this.m; I[m] = a; I[m + 1] = b; I[m + 2] = c; this.m = m + 3;
  }
  geometri(yolB = true) { // listeler bırakılır
    const g = new THREE.BufferGeometry(), P = this.p.slice(0, this.n * 3), I = this.n > 65535 ? this.i.slice(0, this.m) : new Uint16Array(this.i.subarray(0, this.m));
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, this.n * 3), 3));
    if (yolB) g.setAttribute('yolB', new THREE.BufferAttribute(this.b.slice(0, this.n * 4), 4));
    g.setIndex(new THREE.BufferAttribute(I, 1)); this.p = this.c = this.b = this.i = null;
    g.setAttribute('normal', new THREE.BufferAttribute(normalHesap(P, I, I.length), 3)); // = computeVertexNormals, bit bit aynı
    const k = kureHesap(P); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(k[0], k[1], k[2]), k[3]);
    return g;
  }
}
export class YolParcalar {
  constructor(parca = 256) { this.P = parca; this.m = new Map(); }
  al(x, z) {
    const k = Math.floor(x / this.P) + ',' + Math.floor(z / this.P);
    let t = this.m.get(k);
    if (!t) this.m.set(k, (t = new YolToplayici()));
    return t;
  }
  meshler(malzeme, ayar = {}) {
    return [...this.m.values()].filter((t) => t.n).map((t) => Object.assign(new THREE.Mesh(t.geometri(), malzeme), ayar));
  }
}
// kasaba yol sınıfı → tur
export const kasabaYolTur = (s, g) => (s === 'ana' ? (g >= 7 ? YOL_TUR.asfaltKenar : YOL_TUR.asfaltOrta) : s === 'ara' ? YOL_TUR.asfaltOrta : s === 'sokak' || s === 'servis' ? YOL_TUR.asfalt : s === 'toprak' ? YOL_TUR.toprak : YOL_TUR.eski);
// köy yolu (yuzey, tur) → tur
export const koyYolTur = (yol) => (yol.yuzey === 'asfalt' ? (yol.tur === 'ana' ? (yol.ty ? (yol.bolunmus ? YOL_TUR.bolunmus : YOL_TUR.tekYon) : YOL_TUR.asfaltKenar) : yol.tur === 'ara' ? YOL_TUR.asfaltOrta : YOL_TUR.asfalt) : yol.yuzey === 'stabilize' ? YOL_TUR.stabilize : YOL_TUR.toprak);
