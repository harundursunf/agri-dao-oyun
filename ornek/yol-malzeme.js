// Gerçekçi yol yüzeyi (onaylanan örnek sahne ornek/ornekler/yol.js'ten oyuna): kodla üretilen asfalt (agrega taneleri,
// bağlayıcı), çakıl ve toprak dokuları; büyük ölçekli maske (yama, timsah sırtı çatlak, katranlı derz, su birikintisi);
// tekerlek izi koyulaşması; gölgelendiricide çizilen yol çizgileri (geometri yok, kalınlık yok: teker çizgiye gömülmez);
// ıslaklık (hava.js → HAVA_U.islaklik): koyulaşma, su filmi (bilgisayarda clearcoat), birikintide ayna gibi yüzey,
// damla halkaları, gökten Fresnel yansıması; gece çizgi ve reflektör parlaması. Hazır resim yok.
//
// Yol ağları köşe başına `yolB` niteliği taşır: (o: eksenden yanal uzaklık m, s: yol boyu m, tur, w: yarı genişlik m).
// tur: 0 eski görünüş (nitelik yok) · 1 asfalt · 2 asfalt + kesikli orta çizgi · 3 + kenar çizgileri · 4 stabilize ·
//      5 toprak · 6 banket çakılı · 7 çelik bariyer · 8 dikme gövdesi · 9 dikme bandı · 10 reflektör ·
//      11 bölünmüş yolun bir kolu (iki şerit + sağda kaplı banket; o > 0 sağ) · 12 tek şeritli tek yön (yalnız kenar çizgisi) ·
//      13 çevre yolunun bir kolu (refüjün dibinden üç şerit, sağı geniş, tozlu banket; 10,4 m'den dar kolda iki şerit) · 14 çizgisiz tek yön cadde (refüjlü caddenin kolu) ·
//      15 kaldırımsız ara sokak: asfaltın kenarı kırık, çakıla karışır (sokak-etek.js'in çakılıyla aynı renk), yer yer sökülmüş; yağmurda çukurunda su ·
//      16 gri kilit parke · 17 içinde kızıl taş öbekleri olan kilit parke · 18 çakıllı düz kasaba yolu (stabilize); 16–18 yalnız Tutak, Patnos ve Doğubayazıt'ta (tutak-sokak.js, patnos-sokak.js, bazit-sokak.js), öbür ilçelerin gölgelendiricisi aynı kalır
// Kasaba asfaltının görünüşü 2026-12-29 Doğubayazıt videolarından ölçüldü: güneşte ağarmış gri-boz (R/G 1,00, B/G 0,95; eskiden mavi-lacivertti),
// parlaklığı kenarındaki toprağa yakın; kenarında düzensiz toz, boydan boya kazı yaması, çizgiler ince ve aşınmış.
// Dokular dünya koordinatlı (gölgelendiricide, uv gerekmez). Tek derleme: değişen her şey uniform.
import * as THREE from './lib/three.module.js';
import { kureHesap, normalHesap } from './hizli-geo.js';
import { YENI, ILCE, YER_KISIK } from './ilce.js';
const KISIK = YER_KISIK < 1 ? `diffuseColor.rgb *= ${YER_KISIK.toFixed(3)};` : '', BOYA_KISIK = YER_KISIK < 1 ? ' * 0.86' : ''; // yerin gerçek yansıtma payı (ilce.js); çizgi boyası daha az kısılır

// Tutak'ın kilit parkesi: 20 × 16,5 cm'lik, beli ince geçmeli taş; sıralar yolu enine keser. Doku yok, hepsi yol koordinatından (yO, ySs) hesaplanır; taş ekranda seçilemeyecek kadar küçülünce düz ortalama renge erir (karıncalanma olmasın)
const PARKE = ILCE === 'tutak' || ILCE === 'patnos' || ILCE === 'dogubayazit' || ILCE === 'eleskirt', PARKE_TUR = PARKE ? '\nint yolPar = yTur == 16 ? 1 : (yTur == 17 ? 2 : 0); if (yolPar > 0) yTur = 1; if (yTur == 18) { yTur = 4; diffuseColor.rgb = vec3(0.3, 0.272, 0.224); }' : '';
const PARKE_DISI = PARKE ? ' && yolPar == 0' : ''; // asfaltın yaması, tozu parkede hesaplanmaz (üstü zaten örtülür)
const PARKE_YUZEY = PARKE ? `if (yolPar > 0) {
        float pPx = length(fwidth(vYolOS)), pUz = 1.0 - smoothstep(0.02, 0.085, pPx);
        float pB = ySs / 0.165, pC = yO / 0.2, pA = 0.13 * smoothstep(0.3, 0.7, 1.0 - abs(2.0 * fract(pC) - 1.0)) - 0.065, pJ = floor(pB + 0.5), pD = pB - pJ - (1.0 - 2.0 * mod(pJ, 2.0)) * pA;
        float pK = pD < 0.0 ? pJ - 1.0 : pJ, pV = pC + 0.5 * mod(pK, 2.0), pF = fract(pV), pDz = min(abs(pD) * 0.165, min(pF, 1.0 - pF) * 0.2); // pDz: en yakın derze uzaklık (m)
        float pR = yolK21(vec2(mod(pK, 509.0), floor(pV) + 40.0)), pDerz = (1.0 - smoothstep(0.002, 0.006 + pPx, pDz)) * pUz;
        vec3 pTas = vec3(0.268, 0.262, 0.245) * (1.0 + (pR - 0.5) * 0.26 * pUz) * (0.7 + 0.6 * a.g) * (0.86 + 0.28 * mk.b) * (1.0 - 0.09 * yolIz);
        if (yolPar == 2) { // kızıl taş öbekleri: 1,3 × 1,2 m'de bir artı biçimi, seyrek eksikli
          vec2 pH = vec2(floor(pK / 8.0), floor(pV / 6.0)), pI = vec2(pK, floor(pV)) - pH * vec2(8.0, 6.0) - vec2(3.0, 2.0);
          float pKz = step(abs(pI.x) + abs(pI.y), 1.5) * step(0.12, yolK21(mod(pH, 97.0) + 3.7)) * (1.0 - smoothstep(0.08, 0.3, pPx));
          pTas = mix(pTas, vec3(0.262, 0.142, 0.112) * (0.8 + 0.4 * pR), 0.85 * pKz);
        }
        float pKe = yW - yAo + 3.0 * yAgz, pTz = 0.72 * smoothstep(0.6, 0.02, pKe + (mk.b - 0.5) * 0.9) + 0.26 * smoothstep(0.5, 0.8, mk.b) * (1.0 - 0.7 * yolIz);
        pTas *= 1.0 - 0.05 * (1.0 - pUz); pTas = mix(pTas, mix(vec3(0.105, 0.098, 0.084), vec3(0.092, 0.112, 0.05), 0.7 * smoothstep(0.9, 0.2, pKe)), pDerz * 0.72); // derz: kumlu, kenarda otlu
        diffuseColor.rgb = mix(pTas, vec3(0.3, 0.27, 0.218) * (0.66 + 0.68 * a.g), pTz);
        yolDn = yolDn * 0.3 + (vec2(pR, fract(pR * 17.3)) - 0.5) * 0.3 * pUz; yolDnK = 1.0; yolPuruz = mix(0.84, 0.95, pTz); yolKatran = 0.0; // taşlar birbirinden az farklı yatar
      }
      ` : '';

export const ETEK_TOZ = [0.222, 0.202, 0.165]; // kaldırımsız sokağın kenarındaki çakıl ve toz (doğrusal renk): asfaltın döküldüğü yer (gölgelendirici) ve eteğin iç ucu (sokak-etek.js)
export const YOL_TUR = { eski: 0, asfalt: 1, asfaltOrta: 2, asfaltKenar: 3, stabilize: 4, toprak: 5, banket: 6, bariyer: 7, dikme: 8, dikmeBant: 9, reflektor: 10, bolunmus: 11, tekYon: 12, cevre: 13, cadde: 14, tozlu: 15, parke: 16, parkeDesenli: 17, duzStabilize: 18 };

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
    // Koyu bağlayıcı, güneşte açılan agrega. Ortalama yol tonu aşağıda yine ölçülen renge dengelenir.
    const b = 0.20 + 0.046 * ince[i] + 0.024 * buyuk[i];
    let r = b, g = b, bb = b * 1.02;
    if (!(C[i] < 0 || H[i] < 0.18)) {
      const t = C[i], gg = 0.30 + 0.22 * t + 0.035 * buyuk[i], sic = t > 0.85 ? 0.035 : t < 0.1 ? -0.02 : 0, kenar = Math.min(1, H[i] * 2.2);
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
// büyük ölçekli asfalt maskesi (12 m × 96 m, o × s): R su birikintisi tabanı, G koyuluk (leke, yorgun asfalt), B toz, A çatlak dolgusu (katran)
function makroUret(W, L, v) {
  const ppm = W / 12, rnd = rastgele(5);
  const gur = (x, y, hucre, t) => {
    const fx = x / hucre, fy = y / hucre, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
    const P = Math.round(96 / hucre), J = (q) => ((q % P) + P) % P;
    const a = karma(i, J(j), t), b = karma(i + 1, J(j), t), c = karma(i, J(j + 1), t), d = karma(i + 1, J(j + 1), t);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  // çatlak dolgusu: kıvrılan, kesik tek çizgiler (boyuna üç, enine beş). Yama burada değil: gölgelendirici dolu alan olarak çizer (her yerde başka)
  const cizgi = (d, w) => (w > 0 ? Math.max(0, Math.min(1, (w - Math.abs(d)) * ppm + 0.5)) * Math.min(1, w * 50) : 0);
  const enine = Array.from({ length: 5 }, () => { const e = 2 + rnd() * 92, a = -4.6 + rnd() * 5, boy = 1.4 + rnd() * 3; return Array.from({ length: W }, (_, x) => { const o = x / ppm - 6, u = Math.min(o - a, a + boy - o); return [e + (gur(o, e, 1.2, 21) - 0.5) * 0.7 + (gur(o, e, 0.32, 22) - 0.5) * 0.16, u > 0 ? Math.min(0.028, u * 0.06) : 0]; }); });
  for (let y = 0; y < L; y++) {
    const s = y / ppm, boyuna = [-2.2, 0.2, 2.6].map((o, k) => { const v = gur(k * 17.3, s, 8, 23) * 0.7 + gur(k * 17.3, s, 1.6, 24) * 0.3; return [o + (gur(k * 9.1, s, 6, 25) - 0.5) * 1.5 + (gur(k * 9.1, s, 1.2, 26) - 0.5) * 0.34 + (gur(k * 9.1, s, 0.32, 27) - 0.5) * 0.1, Math.max(0, Math.min(0.032, (v - 0.62) * 0.4))]; });
    for (let x = 0; x < W; x++) {
      const o = x / ppm - 6, ao = Math.abs(o), i = (y * W + x) * 4;
      const n1 = gur(o, s, 1.6, 2), n2 = gur(o, s, 0.5, 3), n3 = gur(o, s, 6, 4);
      const su = Math.max(0, Math.min(1, n1 * 0.65 + n2 * 0.35 + (n3 - 0.5) * 0.5));
      let koyu = 0, katran = 0;
      for (const [c, w] of boyuna) katran = Math.max(katran, cizgi(o - c, w) * 0.9);
      for (const E of enine) katran = Math.max(katran, cizgi(s - E[x][0], E[x][1]) * 0.85);
      // yorgun asfalt: teker izinde yer yer koyu, pürüzlü alan (ince çatlak ağı bu çözünürlükte seçilmez; çizilince parke taşı gibi duruyordu)
      const iz = Math.max(0, Math.min(1, 1.9 - Math.min(Math.abs(ao - 1.05), Math.abs(ao - 2.65)) * 3)), yor = Math.max(0, Math.min(1, (gur(o, s, 8, 7) - 0.58) * 6));
      koyu = Math.max(iz * yor * (0.14 + 0.34 * n2), (gur(o, s, 2.5, 8) - 0.5) * 0.4 + 0.08);
      const toz = 0.42 * gur(o, s, 1.2, 11) + 0.3 * gur(o, s, 0.4, 12) + 0.16 * gur(o, s, 0.16, 13) + 0.12 * gur(o, s, 4, 14);
      v[i] = Math.round(su * 255); v[i + 1] = Math.round(Math.max(0, Math.min(1, koyu)) * 255); v[i + 2] = Math.round(Math.max(0, Math.min(1, 0.5 + (toz - 0.5) * 1.5)) * 255); v[i + 3] = Math.round(katran * 255);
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
  for (let i = 0; i < vm.length; i += 4) { vm[i + 1] = 20; vm[i + 2] = 128; }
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
// Kasaba asfaltının yakın ayrıntısı: 5–10 mm'lik taş taneleri, dikdörtgen kazı yamaları, enine çatlaklar, bordür dibine dökülmüş kuru yaprak. Yeni doku yok (asfalt dokusu ikinci, küçük ölçekte okunur).
const AYRINTI_ASFALT = /* glsl */ `      if (!yolBol && yW > 1.8) {
        float yUz = length(vViewPosition), yYk = 1.0 - smoothstep(13.0, 34.0, yUz), yKe = yW - yAo + 3.0 * yAgz;
        float yG = dot(texture2D(uYolD1, vDk.zx / 0.77 + 0.13).rgb, vec3(0.3, 0.59, 0.11)) * 2.0;
        diffuseColor.rgb *= vec3(0.85, 0.87, 0.905) * mix(1.0, clamp(1.0 + (yG - 1.0) * 1.9, 0.45, 1.85), yYk); // bej tozlu ton biraz koyu ve nötr: yakından asfalt okunsun
        if (!yolSok) {
          float dB = (ySs + step(0.0, yO) * 8.3) / 21.0, dN = floor(dB), dR = yolK21(vec2(dN, 44.1 + step(0.0, yO)));
          if (dR < 0.40) { // kazı yaması: kenarı testereyle kesilmiş, içi yeni ve koyu, çevresinde katran
            vec2 dY = vec2(0.55 + 1.1 * yolK21(vec2(dN, 5.3)), 0.32 + 0.34 * yolK21(vec2(dN, 9.7))), dQ = abs(vec2((dB - dN) * 21.0 - 4.0 - 12.0 * yolK21(vec2(dN, 17.9)), abs(yO) - max(yW - 1.4, 0.4) * yolK21(vec2(dN, 23.3)))) - dY;
            float dM = max(dQ.x, dQ.y) + (a.g - 0.5) * 0.06 + (mk.b - 0.5) * 0.09, dI = 1.0 - smoothstep(-0.02, 0.02, dM), dZ = smoothstep(0.35, 0.65, yolK21(floor(vec2(ySs, yO) / 0.35)) * 0.6 + 0.4 * a.g); // dZ: katran çizgisi yer yer aşınmış
            diffuseColor.rgb *= (1.0 - 0.27 * dI) * (1.0 - 0.42 * dZ * exp(-dM * dM / 0.0007) * (1.0 - smoothstep(12.0, 40.0, yUz))); yolYama = max(yolYama, dI);
          }
          float cB = ySs / 9.3, cN = floor(cB), cR = yolK21(vec2(cN, 71.3));
          if (cR < 0.55 && yUz < 40.0) { // enine çatlak: yolun bir kenarından başlar, kıvrılır, yarıda söner
            float cD = abs((cB - cN - 0.5) * 9.3 - 0.4 * sin(yO * 1.7 + cN) - 0.13 * sin(yO * 6.1 + cN * 2.0) - (mk.b - 0.5) * 0.7 - (a.g - 0.5) * 0.10), cU = 1.0 - smoothstep(0.0, 1.9 * yW * cR + 0.6, yW + (cR < 0.27 ? yO : -yO));
            diffuseColor.rgb *= 1.0 - 0.5 * cU * (1.0 - smoothstep(0.003, 0.014 + 0.0011 * yUz, cD)) * (1.0 - smoothstep(18.0, 40.0, yUz)) * (1.0 - yolYama);
          }
        }
        if (yKe < 1.25 && yUz < 30.0 && uHavaKar < 0.02) { // kuru yaprak
          vec2 yH = vDk.xz / 0.12, yI = floor(yH); float h1 = yolK21(yI), h2 = yolK21(yI + 37.0), h3 = yolK21(yI + 91.0), yS = clamp(1.0 - yKe / 1.25, 0.0, 1.0);
          if (h1 < yS * yS * 0.62 * smoothstep(0.3, 0.68, mk.b + 0.12)) {
            vec2 p = fract(yH) - 0.5 - (vec2(h2, h3) - 0.5) * 0.46; float an = h2 * 6.28, cs = cos(an), sn = sin(an); p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
            float yL = length(p * vec2(1.0, 2.2 + h3)), yM = (1.0 - smoothstep(0.19, 0.25, yL)) * (1.0 - smoothstep(18.0, 30.0, yUz));
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.27, 0.165, 0.06), vec3(0.20, 0.19, 0.055), h3) * (0.55 + 0.75 * h2) * (0.75 + 0.35 * smoothstep(0.02, 0.05, abs(p.y))), yM * 0.92);
          }
        }
      }
`;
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
      .replace('#include <common>', '#include <common>\nattribute vec4 yolB;\nvarying vec2 vYolOS;\nflat varying float vYolTur;\nvarying float vYolW;\nvarying float vYolAg;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYolOS = yolB.xy; vYolTur = floor(yolB.z + 0.1); vYolAg = (yolB.z - vYolTur) * 1.25; vYolW = yolB.w;') // türün kesirli kısmı: kenarın yan yol ağzında kalan payı (sahne.js agizBul);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uYolD1; uniform sampler2D uYolD2; uniform sampler2D uYolD3; uniform sampler2D uYolMakro;
uniform vec3 uYolGok; uniform float uYolGece;
varying vec2 vYolOS; flat varying float vYolTur; varying float vYolW; varying float vYolAg;
float yolK21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
int yTur = int(vYolTur + 0.5);${PARKE_TUR} bool yolSok = yTur == 15; if (yolSok) yTur = 1; float yolCk = 0.0; // kaldırımsız ara sokak; yolCk: asfaltın döküldüğü yerin payı
bool yolBol = yTur == 11, yolTek = yTur == 12, yolCev = yTur == 13, yolCad = yTur == 14, yolAna = yTur >= 11; if (yolAna) yTur = 3; // şehirlerarası yol: çizgileri ve izleri ayrı, gerisi asfalt
float yolIz = 0.0, yolSuT = 0.0, yolCizgi = 0.0, yolKatran = 0.0, yolPuruz = -1.0, yolMetal = 0.0, yolRefl = 0.0, yolDnK = 0.0;
float yolKarKap = -1.0, yolKisIslak = 0.0; // kışın asfalt: kar örtüsü oranı (−1: bilinmiyor, düz örtü), karı erimiş ıslaklık
vec3 yolKarTon = vec3(1.0);
vec2 yolDn = vec2(0.0);
if (yTur >= 1) {
  float yO = vYolOS.x, ySs = vYolOS.y, yW = vYolW, yAo = abs(yO), yAgz = clamp(vYolAg, 0.0, 1.0); // yAgz: yan yolun ağzı (kaplama kenarda bitmiyor, sürüyor)
  if (yTur <= 3) { // asfalt: iki ölçekte (3 m ve ~10 m, döndürülmüş; ana yolda 37° dönük 4,2 m) agrega dokusu → karo tekrarı görünmesin
    vec2 u1 = vDk.xz / 3.0;
    vec4 a = texture2D(uYolD1, u1), a2 = texture2D(uYolD1, yolAna ? vec2(u1.x * 0.8 - u1.y * 0.6, u1.x * 0.6 + u1.y * 0.8) * 0.713 + 0.37 : vec2(u1.y, -u1.x) * 0.29 + 0.37);
    float yKr = yolAna ? 0.5 + 0.24 * sin(vDk.x * 0.73 + 1.7 * sin(vDk.z * 0.41)) : 0.35;
    diffuseColor.rgb *= mix(a.rgb, a2.rgb, yKr) * 2.0;
    yolPuruz = mix(a.a, a2.a, yKr);
    yolDn = texture2D(uYolD2, u1).rg * 2.0 - 1.0; yolDnK = 1.0;
    bool yOl0 = vColor.r > vColor.b, yOlc = !yolBol && yOl0; // rengi uydudan ölçülmüş yol (tonRenk)
    if (!yolBol && vColor.b > vColor.r) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.05, 1.0, 0.925), 0.88) * 1.72;
    float yToz = yOlc ? clamp((vColor.r - vColor.b) / max(vColor.r, 0.01) * 5.0 - 0.35, 0.0, 1.0) * (yolCev ? 0.35 : 1.0) : 0.0; // tozlu sokak: 0–1
    if (yToz > 0.2) { float cK = (yToz - 0.2) * 0.8; diffuseColor.rgb *= mix(vec3(1.0), texture2D(uYolD3, vDk.zx / 1.9 + 0.31).rgb * 2.0, cK); yolPuruz = mix(yolPuruz, 0.97, yToz); yolDnK = 1.0 - 0.4 * yToz; }
    if (yW > 0.5) {
      float serit = yW > 2.6 ? yW * 0.5 : 0.0;
      float dIz = min(abs(yAo - max(serit - 0.8, 0.0)), abs(yAo - (serit + 0.8)));
      if (yolBol) dIz = abs(abs(abs(yO + 0.65) - 1.7) - 0.8); // iki şeridin ortası −2,35 ve +1,05
      bool yCg = yW > 5.2; float yCn = yCg ? 3.0 : 2.0, yCw = yCg ? 3.25 : (2.0 * yW - 0.9) / yCn, yCk = yO + yW - (yCg ? 0.0 : 0.45); // çevre yolu: refüjün dibinden üç şerit (3,25 m), sağı geniş banket; dar kolda iki eşit şerit
      if (yolCev) dIz = yCk > yCn * yCw ? 9.0 : abs(abs(mod(yCk, yCw) - 0.5 * yCw) - 0.82);
      if (yolSok) dIz = abs(abs(yO + 0.3 * sin(ySs * 0.043) + 0.12 * sin(ySs * 0.19)) - 0.82); // dar sokakta herkes ortadan gider
      yolIz = exp(-(dIz * dIz) / 0.1);
      vec4 mk = texture2D(uYolMakro, vec2(1.0 - abs(1.0 - abs((yO + 6.0) / 12.0)), ySs / 96.0)); // 6 m'den geniş yarıda ayna
      yolKatran = mk.a * step(yAo, yW - 0.15) * (yolBol ? 0.8 : 0.6 * (1.0 - 0.85 * yToz));
      diffuseColor.rgb *= 1.0 - (yolBol ? 0.45 : 0.36 * (1.0 - 0.5 * yToz)) * mk.g;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(yolBol ? 0.035 : 0.055), yolKatran * 0.75);
      diffuseColor.rgb *= mix(1.0, 0.81 + 0.09 * mk.b, yolIz);
      float yolEski = 0.0, yolYama = 0.0;
      if (!yolBol${PARKE_DISI}) { // kasaba asfaltı: 110–150 m'lik bölümler (yeni koyu / eski açık), boydan boya kazı yaması, toz
        float kB = ySs / 131.0, kN = floor(kB), kU = (kB - kN) * 131.0, kR = yolK21(vec2(kN, 7.3));
        yolEski = kR < 0.2 ? -1.0 : (kR > 0.62 ? 1.0 : 0.0);
        diffuseColor.rgb *= yOlc ? 1.0 + 0.045 * yolEski : (yolEski < -0.5 ? 0.74 : (yolEski > 0.5 ? 1.1 : 0.97));
        // Bordür dibinde kirli ince oluk, tekerin süpürdüğü kesimde belirgin taş taneleri.
        float oluk = (1.0 - smoothstep(0.02, 0.39, yW - yAo + (mk.b - 0.5) * 0.26)) * (1.0 - yAgz);
        diffuseColor.rgb *= (0.81 + 0.30 * mk.b - 0.27 * oluk) * vec3(0.957, 0.986, 1.026);
        diffuseColor.rgb *= 1.0 - 0.5 * (1.0 - yToz) * (1.0 - smoothstep(0.03, 0.09, min(kU, 131.0 - kU) + (mk.b - 0.5) * 0.06)); // bölüm eki
        // kazı yaması: su, kanal hattı; 0,7–1,1 m'lik dolu şerit: kenarı dalgalı, köşesi yuvarlak, rengi çevresine yakın (biraz koyu yeni asfalt ya da biraz soluk)
        float hB = ySs / 87.0 + 0.41, hN = floor(hB), hU = (hB - hN) * 87.0, hR = yolK21(vec2(hN, 13.9));
        if (hR < 0.21 && !yolCev) {
          float hE = 0.34 + 0.2 * yolK21(vec2(hN, 2.2)), hO = (yolK21(vec2(hN, 31.7)) - 0.5) * 2.0 * max(yW - 1.3, 0.2), hL = 39.0 * (0.35 + 0.65 * yolK21(vec2(hN, 8.8))), hY = yO - hO - 0.05 * sin(ySs * 0.8 + hN);
          vec2 hQ = vec2(abs(hU - 6.0 - hL) - hL, abs(hY) - hE) + 0.3; // köşesi 30 cm yuvarlak kutuya uzaklık; iki kenarı ayrı ayrı dalgalanır
          float hI = 0.3 - length(max(hQ, 0.0)) - min(max(hQ.x, hQ.y), 0.0) + 0.045 * sin(ySs * 1.9 + (hY > 0.0 ? 1.3 : 4.1)) + 0.02 * sin(ySs * 5.3 + yO * 6.0) + (mk.b - 0.5) * 0.14 + (a.g - 0.5) * 0.05;
          yolYama = smoothstep(0.0, 0.06, hI) * (1.0 - 0.7 * yToz);
          diffuseColor.rgb *= 1.0 + yolYama * (hR < 0.135 ? -0.17 : 0.09);
          diffuseColor.rgb *= 1.0 - 0.13 * yolYama * (1.0 - smoothstep(0.03, 0.12, hI));
        }
      }
      if (yolBol || yolCev) { // yama: dolu alan, içi biraz koyu (yeni) ya da açık (soluk), kenarı eğri; çerçevesi yok
        float pH = yolBol ? 52.0 : 71.0, pN = yolBol ? step(-0.65, yO) : floor(yCk / yCw), pY = yolBol ? yO + 2.35 - 3.4 * pN : yCk - (pN + 0.5) * yCw, pB = ySs / pH + pN * 0.37, pK = floor(pB), pU = (pB - pK) * pH, pR = yolK21(vec2(pK, pN * 9.1 + 3.3));
        if (pR < 0.13 && (yolBol || pN < yCn)) {
          float pE = 0.55 + 0.95 * yolK21(vec2(pK, pN + 5.7)), pL = 2.5 + 17.0 * pow(yolK21(vec2(pK, pN + 21.3)), 2.0), pS = (pR * 14.0 - 0.9) * (1.5 - pE);
          yolYama = smoothstep(0.0, 0.05, min(min(pU - 4.0, 4.0 + pL - pU), pE - abs(pY - pS)) + (mk.b - 0.5) * 0.22 + 0.05 * sin(ySs * 1.3 + pK) + 0.04 * sin(yO * 4.1 + pK));
          diffuseColor.rgb *= 1.0 + yolYama * (pR < 0.085 ? -0.2 : 0.1);
        }
      }
      if ((!yolBol || yOl0)${PARKE_DISI}) { // toz: kenarda düzensiz dillerle yola taşan toprak ve çakıl, şerit aralarında ince örtü; teker izi temiz (koyu) kalır
        float kGen = smoothstep(2.0, 5.0, yW), tKe = yW - yAo + 3.0 * yAgz, tEn = mix(0.45, 1.25, yolK21(vec2(floor(ySs / 43.0), 4.1 + step(0.0, yO)))) * mix(0.75, 1.1, kGen) * (1.0 + 0.8 * yToz);
        float tM = smoothstep(0.62, 0.18, tKe / tEn + (mk.b - 0.5) * 1.5);
        vec3 tR = (yOl0 ? vec3(0.292, 0.253, 0.2) : vec3(0.335, 0.292, 0.226)) * (0.55 + 0.9 * a.g * mix(0.8, 1.2, a2.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, tR, tM * 0.88);
        diffuseColor.rgb = mix(diffuseColor.rgb, tR, (0.05 + 0.2 * smoothstep(0.45, 0.8, mk.b) + 0.3 * yToz * smoothstep(0.35, 0.7, mk.b)) * (1.0 - yolIz) * (yolEski < -0.5 ? 0.4 : 1.0));
        yolYama = max(yolYama, tM); yolIz *= 1.0 - tM; // çizgiyi tozun ve yamanın altı örter
        if (yolSok) { // kenarı ısırık ısırık dökülmüş asfalt, içeride yer yer sökülmüş yer: ikisinin de dibi çakıl
          float sU = ySs / 6.7 + step(0.0, yO) * 37.3, sI = floor(sU), sF = sU - sI; sF = sF * sF * (3.0 - 2.0 * sF);
          float sD = mix(yolK21(vec2(sI, 51.3)), yolK21(vec2(sI + 1.0, 51.3)), sF); // kenar boyunca 7 m'lik dalga
          float sB = texture2D(uYolMakro, vec2(abs(fract(vDk.x / 47.0) * 2.0 - 1.0), vDk.z / 120.0)).b; // sökülmüş yerler: 1–3 m, seyrek
          float sK = tKe - 0.06 - 0.62 * sD * sD - (mk.b - 0.5) * 0.62, sS = 0.74 + 0.13 * (1.0 - yToz) - sB + (0.5 - mk.b) * 0.25 + 0.14 * smoothstep(0.4, 1.4, tKe), sM = min(sK, sS * 3.0), sFw = max(fwidth(tKe), 0.004);
          float sY = smoothstep(0.4, 0.62, mix(yolK21(vec2(sI, 77.1)), yolK21(vec2(sI + 1.0, 77.1)), sF) * 0.7 + mk.r * 0.3); // 1: sınırı toz örtmüş, 0: kırığı açıkta
          yolCk = 1.0 - smoothstep(-0.02 - sFw, 0.02 + sFw + 0.34 * sY, sM + (a.g - 0.5) * 0.3 * sY);
          diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - sY) * (1.0 - yolCk) * (1.0 - smoothstep(0.015, 0.06 + sFw, sM)); // kırığın ağzı koyu
          vec2 sG = vDk.xz / 1.1; vec3 sC = mix(texture2D(uYolD3, sG).rgb, texture2D(uYolD3, vec2(sG.y, -sG.x) * 1.73 + 0.21).rgb, 0.4) * 2.0; // tür 6 ile aynı örnekleme
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.975, 1.0, 1.085), min(yToz * 1.4, 1.0)); // videodaki sokak sarıya çalmıyor: açık boz (koyu asfalt maviye dönmesin)
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${ETEK_TOZ.join(', ')}) * sC, yolCk);
          diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.7, vec3(${ETEK_TOZ.join(', ')}) * sC), 0.6 * (1.0 - yolCk) * smoothstep(0.62, 0.8, sC.g * 0.62) * (1.0 - smoothstep(0.05, 0.8, sM))); // kenara serpilmiş tek tek çakıl: koyu asfaltta bembeyaz durmaz
          yolDn = mix(yolDn, texture2D(uYolD2, sG).ba * 2.0 - 1.0, yolCk); yolPuruz = mix(yolPuruz, 0.93, yolCk); yolKatran *= 1.0 - yolCk;
        }
      }
      if (yolBol) { // uzun yol tek renk değil: 500–700 m'lik taze (koyu) ve eski (açık, boz) kaplama bölümleri, ek yerinde koyu derz
        float bB = ySs / 640.0, bN = floor(bB), bR = yolK21(vec2(bN, 3.7)), bU = (bB - bN) * 640.0, yEk = 1.0 - smoothstep(0.05, 0.1, min(bU, 640.0 - bU) + (mk.b - 0.5) * 0.08);
        yolEski = bR < 0.34 ? -1.0 : (bR > 0.68 ? 1.0 : 0.0);
        if (!yOl0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.05, 1.0, 0.925), 0.88); // videolardaki sıcak gri asfalt (köşe rengi maviye çalıyor)
        float yTon = yolEski > 0.5 ? 1.16 + 0.1 * dkF(vDk.xz * 0.11 + 3.3) : (yolEski < -0.5 ? 0.74 : 0.97);
        diffuseColor.rgb *= yOl0 ? 1.0 + 0.045 * yolEski : yTon; // ölçülmüş yolda parlaklık zaten uydudan
        if (yolEski > 0.5 && !yOl0) diffuseColor.rgb *= vec3(1.03, 1.0, 0.94);
        yolKatran = max(yolKatran * (yolEski < -0.5 ? 0.0 : 1.0), yEk * 0.6);
        diffuseColor.rgb *= 1.0 - 0.45 * yEk;
      }
${YENI ? AYRINTI_ASFALT : ''}      float kenar = smoothstep(yW - 1.1, yW - 0.15, yAo - 3.0 * yAgz);
      yolSuT = clamp((mk.r * (0.45 + 0.6 * kenar + 0.35 * yolIz) - 0.28) * 2.6, 0.0, 1.0);
      if (yolSok) yolSuT = max(yolSuT * (1.0 - 0.6 * yolCk), smoothstep(0.35, 0.75, yolCk) * smoothstep(0.34, 0.52, mk.r) * step(0.5, yW - yAo)); // sökülmüş yerin çukurunda su birikir
      float fo = max(fwidth(yO), 0.002);
      if (yolBol) { // solda ve sağda düz çizgi, iki şeridin arasında 6 m çizgi + 12 m boşluk; sağdaki çizginin dışı kaplı banket
        yolCizgi = (1.0 - smoothstep(0.065 - fo, 0.065 + fo, abs(yO + 0.65))) * step(fract(ySs / 18.0), 0.3333);
        yolCizgi = max(yolCizgi, 1.0 - smoothstep(0.075 - fo, 0.075 + fo, min(abs(yO + yW - 0.45), abs(yO - yW + 1.75))));
        if (yolEski > 0.5) yolCizgi *= smoothstep(0.18, 0.5, dkF(vDk.xz * 2.7 + 0.9) + 0.12); // eski kaplamada çizgi aşınmış
        yolCizgi *= 1.0 - 0.7 * yolYama;
      } else if (yolTek) yolCizgi = 1.0 - smoothstep(0.075 - fo, 0.075 + fo, abs(yAo - (yW - 0.35)));
      else if (yolCev) { // çevre yolu (uydudan): iki sıra kesikli çizgi (3 m çizgi, 3,5 m boşluk; dar kolda 3 + 6), sağda silik kenar çizgisi; soldaki düz çizgi yalnız dar kolda
        float yCi = mod(yCk + 0.5 * yCw, yCw) - 0.5 * yCw; // en yakın şerit sınırı
        yolCizgi = (1.0 - smoothstep(0.065 - fo, 0.065 + fo, abs(yCi))) * step(0.5 * yCw, yCk) * step(yCk, (yCn - 0.5) * yCw) * (yCg ? step(fract(ySs / 6.5), 0.46) : step(fract(ySs / 9.0), 0.3333));
        if (!yCg) yolCizgi = max(yolCizgi, 1.0 - smoothstep(0.07 - fo, 0.07 + fo, abs(yO + yW - 0.45)));
        yolCizgi = max(yolCizgi, 0.6 * (1.0 - smoothstep(0.06 - fo, 0.06 + fo, abs(yO - yW + (yCg ? 1.25 : 0.75)))));
      } else if (yTur >= 2 && !yolCad) yolCizgi = (1.0 - smoothstep(0.05 - fo, 0.05 + fo, yAo)) * step(fract(ySs / 12.0), 0.3333);
      if (yTur == 3 && !yolBol && !yolTek && !yolCev && !yolCad) yolCizgi = max(yolCizgi, 1.0 - smoothstep(0.055 - fo, 0.055 + fo, abs(yAo - (yW - 0.45))));
      yolCizgi *= 1.0 - 0.95 * smoothstep(0.25, 0.6, yAgz) * step(yW - 2.0, yAo); // kenar çizgisi yan yolun ağzında kesilir
      if (!yolBol) { // aşınma: boya taneler arasında döküldü, kimi bölümde neredeyse silindi; toz ve yama üstünü örtmüş
        float cA = yolK21(vec2(floor(ySs / 131.0), 21.7)), cE = yolCev ? 0.2 : (yTur == 2 ? 0.52 : 0.34);
        yolCizgi *= smoothstep(cE - 0.16, cE + 0.12, mk.b * 0.75 + a.g * 0.35 - 0.12 + 0.18 * cA) * mix(0.55, 1.0, cA) * (1.0 - 0.8 * yolYama);
      }
      ${PARKE_YUZEY}${KISIK}
      diffuseColor.rgb = mix(diffuseColor.rgb, (yolBol ? vec3(0.84, 0.83, 0.79) : vec3(0.66, 0.645, 0.6)) * (0.88 + 0.24 * a.g)${BOYA_KISIK}, yolCizgi * 0.93);
      // Karda asfalt bembeyaz kalmaz: araçların geçtiği teker izlerinde kar erir (ıslak koyu asfalt, kenarı düzensiz),
      // izlerin arasında ve şerit ortasında yer yer çiğnenmiş kirli kar, kenarlarda kar (düzensiz sınır)
      if (uHavaKar > 0.005) {
        ${YENI ? 'bool kKur = yolAna || yTur >= 2; float kn1 = dkF(kKur ? vec2(yO * 0.95 + 0.4 * sin(ySs * 0.05), ySs * 0.12) + 1.7 : vDk.xz * 0.7 + 1.7), kn2 = dkN(kKur ? vec2(yO * 4.6, ySs * 0.8) + 5.2 : vDk.xz * 3.1 + 5.2); // kürenen yolda desen gidiş yönünde uzar: tekerler ve kürek ezip çeker' : 'float kn1 = dkF(vDk.xz * 0.7 + 1.7), kn2 = dkN(vDk.xz * 3.1 + 5.2);'}${YENI ? `
        if (kKur) { // Doğubayazıt'ın ana yolu ve caddesi kürenir, tuzlanır (v12): çıplak ıslak asfalt, çizgiler görünür; kenarda küreğin yığdığı kirli kar, şerit aralarında ince boz sulu kar
          float kYag = smoothstep(0.86, 1.0, uHavaKar), kTk = yW - yAo + 3.0 * yAgz; // kYag: yağarken 1, dinince 0; yan yolun ağzında yığın yok
          float kEn = (yolCev && yO < 0.0 ? 0.12 : 0.3 + 1.5 * smoothstep(0.3, 0.8, mk.b)) * mix(0.55, 1.0, smoothstep(2.0, 5.0, yW)) * (1.0 + 0.35 * kYag);
          float kIri = dkN(vDk.xz * 5.3 + 3.1), kKum = smoothstep(kEn + 0.14, kEn - 0.12, kTk + (kn1 - 0.5) * 0.7 + (kn2 - 0.5) * 0.24 + (kIri - 0.5) * 0.3 + (a.g - 0.5) * 0.5); // kIri: kürekten dökülen topaklar; sınır düz bir eğri gibi durmasın
          float kArt = smoothstep(kEn + 1.5, kEn, kTk + (kn1 - 0.5) * 1.6); // kümenin eteği: erimiş, seyrek
          float kTn = (a.g - 0.5) * 0.3 + (a2.g - 0.5) * 0.2; // sulu karın kenarı agreganın arasına girer: lekenin sınırı taneli
          float kInce = max((0.08 + 0.42 * kYag) * smoothstep(0.46, 0.64, kn1 + (kn2 - 0.5) * 0.24 + kTn), 0.42 * kArt * smoothstep(0.38, 0.6, kn2 + kTn)) * (1.0 - 0.9 * yolIz) * (yTur == 2 ? 1.3 : 1.0);
          yolKarKap = clamp(max(kKum, kInce), 0.0, 1.0);
          yolKarTon = mix(mix(vec3(0.46, 0.44, 0.41), vec3(0.8, 0.79, 0.78), kYag), mix(vec3(0.72, 0.7, 0.67), vec3(0.97), smoothstep(kEn * 0.75, 0.0, kTk + (kn2 - 0.5) * 0.3)), kKum);
          yolKisIslak = (1.0 - yolKarKap) * smoothstep(0.0, 0.3, uHavaKar) * (0.72 + 0.28 * mk.b); yolSuT *= 0.3;
          diffuseColor.rgb *= 1.0 - 0.4 * smoothstep(0.0, 0.3, uHavaKar); // tuzlu suyla ıslanmış asfalt koyu (v12: 83, 81, 77; kar 235)
        } else {` : ''}
        float izAc = 1.0 - ${YENI ? 'smoothstep(0.14 + 0.3 * mk.b, 0.34 + 0.34 * mk.b, dIz + (dkN(vec2(yO * 2.4, ySs * 0.34) + 9.4) - 0.5) * 0.3 + (kn2 - 0.5) * 0.1 + (a.g - 0.5) * 0.26)' : 'smoothstep(0.20, 0.50, dIz + (kn2 - 0.5) * 0.22)'};
        float kenarK = smoothstep(yW - 1.2, yW - 0.3, yAo - 3.0 * yAgz + (kn1 - 0.5) * 0.8);
        // izlerin dışı: çiğnenmiş sıkı kar (yer yer incelir, asfalt seçilir); izler karı keser
        float ortaK = (0.82 - 0.50 * smoothstep(0.52, 0.80, kn1 + (kn2 - 0.5) * 0.12)) * (0.45 + 0.55 * uHavaKar);
        yolKarKap = clamp(max(kenarK, ortaK) * (1.0 - izAc * 0.97), 0.0, 1.0);
        yolKarTon = mix(${YENI ? 'mix(vec3(0.47, 0.445, 0.41), vec3(0.7, 0.685, 0.665), smoothstep(0.86, 1.0, uHavaKar) * 0.6 + 0.4 * kn2) * (0.8 + 0.4 * mk.b)' : 'vec3(0.80, 0.78, 0.76)'}, vec3(1.0), kenarK);
        yolKisIslak = (1.0 - yolKarKap) * smoothstep(0.0, 0.3, uHavaKar);${YENI ? ' }' : ''}
      }
    }
    else if (vColor.b > 0.4) { // asfalta çekilmiş beyaz bant ve ok (yolayrinti.js cizik): taneler arasında dökülmüş boya
      float bA = smoothstep(0.34, 0.66, texture2D(uYolMakro, vec2(abs(fract(vDk.x / 23.0) * 2.0 - 1.0), vDk.z / 61.0)).b * 0.8 + a.g * 0.35);
      diffuseColor.rgb = mix(vec3(0.21, 0.2, 0.175) * (0.6 + 0.8 * a.g)${YER_KISIK < 1 ? ` * ${YER_KISIK.toFixed(3)}` : ''}, diffuseColor.rgb${BOYA_KISIK}, 0.22 + 0.78 * bA);
    }${KISIK && ` else { ${KISIK} }`}${YENI ? `
    if (yW < 0.5 && yO > 0.5 && uHavaKar > 0.005) { yolKarKap = 0.3 * smoothstep(0.86, 1.0, uHavaKar) * smoothstep(0.42, 0.66, dkF(vDk.xz * 0.7 + 1.7)); yolKarTon = vec3(0.8, 0.79, 0.78); yolKisIslak = 0.8 * smoothstep(0.0, 0.3, uHavaKar); } // kürenmiş yolun üstündeki yama, kapak, bant (yolayrinti.js: o = 1)` : ''}
  } else if (yTur <= 6) { // stabilize, toprak, banket: çakıl/toprak
    vec2 u3 = vDk.xz / 1.1;
    vec4 g = texture2D(uYolD3, u3), g2 = texture2D(uYolD3, vec2(u3.y, -u3.x) * 1.73 + 0.21);
    float guc = yTur == 5 ? 0.5 : (yTur == 6 ? 1.0 : 0.85);
    diffuseColor.rgb *= mix(vec3(1.0), mix(g.rgb, g2.rgb, 0.4) * 2.0, guc);
    yolPuruz = g.a;
    yolDn = texture2D(uYolD2, u3).ba * 2.0 - 1.0; yolDnK = 0.6 + guc * 0.6;
    ${KISIK}
    if (yTur == 5 || yTur == 4) {
      float dIz = abs(yAo - 0.8);
      yolIz = exp(-(dIz * dIz) / 0.06) * step(yAo, yW);${YENI ? `
      if (yTur == 5 && yW > 0.5) { // Doğubayazıt'ın toprak sokağı: çiğnenen iki şerit sıkışmış, düzgün ve biraz açık; ortası ve kenarı iri taneli, yer yer kuru ot (koyu iz gölge gibi duruyordu)
        float tO = yO + 0.26 * sin(ySs * 0.061) + 0.13 * sin(ySs * 0.23 + 1.7), tD = abs(abs(tO) - 0.8);
        vec2 tB = vec2(abs(fract(vDk.x / 47.0) * 2.0 - 1.0), vDk.z / 113.0); float tN = texture2D(uYolMakro, tB).b, tL = texture2D(uYolMakro, tB.yx * 1.9 + 0.37).b;
        yolIz = exp(-(tD * tD) / 0.075) * smoothstep(0.2, 0.55, tN) * step(yAo, yW); float tG = (1.0 - yolIz) * (0.55 + 0.9 * tL);
        diffuseColor.rgb *= 0.93 + 0.14 * tL + 0.09 * yolIz;
        diffuseColor.rgb *= mix(vec3(1.0), g.rgb * 2.0, 0.42 * tG * (1.0 - smoothstep(0.02, 0.12, length(fwidth(vDk.xz)))));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.223, 0.198, 0.119) * (0.6 + 0.8 * g2.g), 0.4 * smoothstep(0.52, 0.72, tL) * (1.0 - smoothstep(0.15, 0.5, abs(tO))) * step(1.9, yW));
        yolDnK *= 1.0 - 0.45 * yolIz;
      }` : ''}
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
    diffuseColor.rgb *= mix(1.0, yTur <= 3 ? mix(0.48, 0.62, yolCk) : (yTur <= 6 ? 0.62 : 0.85), yolIslak * (1.0 - 0.25 * yolCk));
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
if (yTur >= 1 && ${YENI ? 'max(uHavaIslak, yolKisIslak)' : 'uHavaIslak'} > 0.005) {
  float yDs = ${YENI ? 'max(uHavaIslak, yolKisIslak * 0.95)' : 'uHavaIslak'} * 0.85;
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
  m.customProgramCacheKey = () => (eskiAnahtar ? eskiAnahtar() : '') + '|yol23' + (YENI ? 'd4' : '') + (PARKE ? 'p2' : '');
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
// Uydudan ölçülmüş yol tonu (veri/yol-ton.json, bazit-yol.js bağlar): 25 m'ye bir harf, a–z: parlaklık 0–250 → kaplamanın doğrusal rengi.
// Koyu (yeni) asfalt nötr, açık ton tozludur: sıcak bej. Gölgelendirici kırmızısı mavisinden büyük köşe rengini ölçülmüş sayar, yeniden boyamaz.
const TON = Array.from({ length: 26 }, (_, i) => { const L = (i * 10) / 255, d = L <= 0.04045 ? L / 12.92 : ((L + 0.055) / 1.055) ** 2.4, a = (0.03 + 0.3 * d) / 0.9, q = Math.max(0, Math.min(1, (i * 10 - 120) / 85)), w = q * q * (3 - 2 * q); return [a * (0.99 + 0.05 * w), a, a * (0.935 - 0.125 * w)]; });
export function tonRenk(ton, s, o) { // s: yolun başından uzaklık (m); o: { r, g, b } (yazılır, döner)
  const n = ton.length, u = Math.max(0, Math.min(n - 1, s / 25 - 0.5)), i = Math.floor(u), a = ton.charCodeAt(i) - 97, b = ton.charCodeAt(Math.min(i + 1, n - 1)) - 97, f = Math.max(0, Math.min(1, (u - i - 0.5) * (1 + Math.abs(a - b)) + 0.5)), A = TON[a], B = TON[b]; // fark büyükse geçiş kısa (yeni asfaltın bittiği yer)
  o.r = A[0] + (B[0] - A[0]) * f; o.g = A[1] + (B[1] - A[1]) * f; o.b = A[2] + (B[2] - A[2]) * f; return o;
}
// köy yolu (yuzey, tur) → tur
export const koyYolTur = (yol) => (yol.yuzey === 'asfalt' ? (yol.tur === 'ana' ? (yol.ty ? (yol.bolunmus ? YOL_TUR.bolunmus : YOL_TUR.tekYon) : YOL_TUR.asfaltKenar) : yol.tur === 'ara' ? YOL_TUR.asfaltOrta : YOL_TUR.asfalt) : yol.yuzey === 'stabilize' ? YOL_TUR.stabilize : YOL_TUR.toprak);
