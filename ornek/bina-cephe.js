// Kasaba binalarında gerçekçi cephe (bina.js ile birlikte; onaylı örnek: ornek/ornekler/ev.js):
//  - Duvar: sıva (benek, geniş leke ve solma, kılcal çatlak, zemin sıçraması), taş subasman, sıvasız briket, kesme taş;
//    kat döşemesi altı ve denizlik altı akıntılar.
//  - Pencereler GEOMETRİ DEĞİL, gölgelendiricide boyanır: iç yanak paralaksı (13 cm), PVC doğrama ve kayıtlar,
//    mermer denizlik, panjur kutusu ve yarı inik panjur, sahte oda içi (interior mapping: arka ve yan duvar, taban, tavan,
//    dolap), tül ve yan perde; gece pencere başına rastgele yanan odalar (zaman.js uGece). Uzak (sade) ve yakın (ayrıntılı)
//    binalarda aynı pencere aynı yerde ve aynı ışıkla: geçiş göze batmaz. Pencere başına üçgen yok.
//  - Saç çatı nervürü (normal), pas akıntısı; düz dam betonu; mermer, PVC, metal; korkuluk çubukları (discard);
//    dükkân vitrini içi, kepenk, çizgili tente; soba borusu isi.
// Veri: köşe uv'si paketli (x ≥ 2 ise cephe kodu) + ayrıntılı ağda aCep (yerel u, v, en, boy). Pencere ölçüleri ön ayar
// dokusundan (bina başına değil, ölçü takımı başına bir kayıt). Kodla üretilen tek doku atlası (R benek, G akıntı,
// B leke, A çatlak; döşenebilir; bilgisayarda 512², telefonda 256²). Gölgelendirici bir kez derlenir.
import * as THREE from './lib/three.module.js';

export const CEPHE = { mobil: false };
export const TIP = { SIVA: 1, BRIKET: 2, TAS: 3, BOS: 4, SAC: 5, DAM: 6, MERMER: 7, PVC: 8, METAL: 9, BETON: 10, KORKULUK: 11, VITRIN: 12, KEPENK: 13, TENTE: 14, IS: 15 };
export const BRIKET_RENK = new Set(['#9b968e', '#a8a39a', '#8f8a83', '#b0a898']); // bina.js varsayilanTanim: sıvasız briket evler
const ARALIK = 400, ON_EN_COK = 399; // uv.x = 2 + K·400 + 50 + s' (s' ∈ −50..350 m); K ≤ 399 → float32 adımı < 1 cm

// köşe uv kodu: K (ön ayar), s' (pencere ızgarası başlangıcından kenar boyu, m), tip, nB (kenardaki pencere sayısı),
// h (kottan yükseklik, m; −9,9..89,9: eğimli arazide duvar dibi kotun metrelerce altında olabilir, kırpılırsa doğrusallık bozulur)
const _uv = [0, 0]; // ortak sonuç (açılışta yüz binlerce köşe: küçük dizi çöpü olmasın); çağıran hemen kullanır
export function kodUV(K, sP, tip, nB, h) {
  _uv[0] = 2 + K * ARALIK + 50 + Math.min(349.9, Math.max(-49.9, sP));
  _uv[1] = tip * 10000 + Math.min(99, Math.max(0, nB | 0)) * 100 + Math.min(99.9, Math.max(0.05, h + 10));
  return _uv;
}

// ---------- pencere ön ayarları (DataTexture: ön ayar başına 2 doku öğesi; bayraklar ve çerçeve rengi paketli) ----------
const ON_GEN = (ON_EN_COK + 1) * 2;
const onVeri = new Float32Array(ON_GEN * 4);
export const onDoku = new THREE.DataTexture(onVeri, ON_GEN, 1, THREE.RGBAFormat, THREE.FloatType);
onDoku.magFilter = onDoku.minFilter = THREE.NearestFilter; onDoku.generateMipmaps = false; onDoku.needsUpdate = true;
const onAnahtar = new Map();
let onSayi = 1, onTasti = false;
const renk01 = new THREE.Color();
// o: { P, W, H, alt, katY, zY, kapi, dukkan, balkon, penYok, bAr, cerceve (hex), stil (0 konut, 1 resmî, 2 cami, 3 depo/tarihî) }
export function cepheKayit(o) {
  const y2 = (v) => Math.round(v * 100) / 100;
  const fl = (o.kapi ? 1 : 0) + (o.dukkan ? 2 : 0) + (o.balkon ? 4 : 0) + (o.penYok ? 8 : 0);
  const a = [y2(o.P), y2(o.W), y2(o.H), y2(o.alt), y2(o.katY), y2(o.zY), fl, o.bAr | 0, o.cerceve ?? '#efece6', o.stil | 0].join('|');
  let K = onAnahtar.get(a);
  if (K !== undefined) return K;
  if (onSayi > ON_EN_COK) { if (!onTasti) { onTasti = true; console.warn('bina-cephe: pencere ön ayarı sınırı aşıldı (' + ON_EN_COK + ')'); } return 0; }
  K = onSayi++;
  onAnahtar.set(a, K);
  renk01.set(o.cerceve ?? '#efece6');
  const bay = fl + Math.min(15, Math.max(1, o.bAr | 0)) * 16 + (o.stil | 0) * 256; // bayrak, balkon aralığı, üslup
  const rp = Math.round(renk01.r * 255) * 65536 + Math.round(renk01.g * 255) * 256 + Math.round(renk01.b * 255); // doğrusal renk, 8 bit
  onVeri.set([y2(o.P), y2(o.W), y2(o.H), y2(o.alt), y2(o.katY), y2(o.zY), bay, rp], K * 8);
  onDoku.needsUpdate = true;
  return K;
}

// ---------- doku atlası (kodla; döşenebilir; tuvalsiz, tipli dizilerle: telefonda birkaç ms) ----------
function rastgele(tohum) { let s = tohum >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// döşenebilir değer gürültüsü: periyot p hücre, genlik g → o'ya eklenir
function gurultuEkle(o, n, p, g, rnd) {
  const q = new Float32Array(p * p); for (let i = 0; i < q.length; i++) q[i] = rnd() - 0.5;
  const h = n / p;
  for (let y = 0; y < n; y++) {
    const fy = y / h, j = Math.floor(fy), ty = fy - j, uy = ty * ty * (3 - 2 * ty), j0 = (j % p) * p, j1 = ((j + 1) % p) * p;
    for (let x = 0; x < n; x++) {
      const fx = x / h, i = Math.floor(fx), tx = fx - i, ux = tx * tx * (3 - 2 * tx), i0 = i % p, i1 = (i + 1) % p;
      const a = q[j0 + i0], b = q[j0 + i1], c = q[j1 + i0], d = q[j1 + i1];
      o[y * n + x] += g * (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy);
    }
  }
}
function atlasKur(n) {
  const rnd = rastgele(91), N = n * n, R = new Float32Array(N).fill(0.5), G = new Float32Array(N).fill(1), B = new Float32Array(N).fill(0.5), A = new Float32Array(N).fill(1);
  const ix = (x, y) => (((y % n) + n) % n) * n + (((x % n) + n) % n);
  // R: sıva beneği (ince gürültü + seyrek gözenek)
  gurultuEkle(R, n, 8, 0.35, rnd); gurultuEkle(R, n, 32, 0.22, rnd); gurultuEkle(R, n, n / 4, 0.14, rnd);
  for (let i = 0; i < N; i++) R[i] += (rnd() - 0.5) * 0.08;
  const gr = Math.max(1, Math.round(n / 512));
  for (let k = 0; k < n * 0.9; k++) { const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n), v = rnd() < 0.7 ? -0.12 : 0.06; for (let dy = 0; dy < gr; dy++) for (let dx = 0; dx < gr; dx++) R[ix(x + dx, y + dy)] += v; }
  // G: akıntı izleri (dikey, yukarıdan aşağı söner; 1 = iz yok)
  for (let k = 0; k < 140; k++) {
    const x0 = Math.floor(rnd() * n), en = Math.max(1, Math.round(1 + rnd() * (n / 60))), boy = Math.floor(n * (0.15 + rnd() * 0.85)), y0 = rnd() < 0.7 ? 0 : Math.floor(rnd() * n * 0.5), a = 0.12 + rnd() * 0.4;
    for (let y = 0; y < boy; y++) { const t = y / boy, k2 = a * (t < 0.4 ? 1 - t * 1.0 : 0.6 * (1 - (t - 0.4) / 0.6)); for (let dx = 0; dx < en; dx++) { const i = ix(x0 + dx, y0 + y); G[i] *= 1 - k2; } }
  }
  // B: geniş lekeler, solma
  gurultuEkle(B, n, 3, 0.6, rnd); gurultuEkle(B, n, 6, 0.4, rnd); gurultuEkle(B, n, 12, 0.25, rnd); gurultuEkle(B, n, 24, 0.12, rnd);
  // A: kılcal çatlaklar (rastgele yürüyüş çizgileri; 1 = yok)
  for (let k = 0; k < 14; k++) {
    let x = rnd() * n, y = rnd() * n, a = rnd() * Math.PI * 2; const adim = n / 90, say = 5 + rnd() * 10, koyu = 0.25 + rnd() * 0.3;
    for (let q = 0; q < say; q++) {
      a += (rnd() - 0.5) * 1.1; const nx = x + Math.cos(a) * adim, ny = y + Math.sin(a) * adim, m = Math.ceil(adim);
      for (let s2 = 0; s2 <= m; s2++) { const px = Math.round(x + (nx - x) * (s2 / m)), py = Math.round(y + (ny - y) * (s2 / m)); for (let dy = 0; dy < gr; dy++) for (let dx = 0; dx < gr; dx++) { const i = ix(px + dx, py + dy); A[i] = Math.min(A[i], 1 - koyu); } }
      x = nx; y = ny;
    }
  }
  const v = new Uint8Array(N * 4), k8 = (f) => (f <= 0 ? 0 : f >= 1 ? 255 : (f * 255 + 0.5) | 0);
  for (let i = 0; i < N; i++) { v[i * 4] = k8(R[i]); v[i * 4 + 1] = k8(G[i]); v[i * 4 + 2] = k8(B[i]); v[i * 4 + 3] = k8(A[i]); }
  const t = new THREE.DataTexture(v, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
let _atlas = null;
const atlasAl = () => {
  if (_atlas) return _atlas;
  const t0 = performance.now();
  _atlas = atlasKur(CEPHE.mobil ? 256 : 512);
  console.info('bina-cephe atlas', Math.round(performance.now() - t0), 'ms');
  return _atlas;
};

// ---------- gölgelendirici ----------
const ORTAK = /* glsl */ `
uniform sampler2D uCepheAtlas;
uniform sampler2D uCepheOn;
uniform float uCepheOnN;
uniform float uGeceK;
varying vec3 vBk;
varying vec3 vBkN;
varying vec4 vCep;
float cHs(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cHs3(vec3 p) { return cHs(p.xz * 1.37 + vec2(p.y * 7.13, -p.y * 3.1)); }
vec4 cOn(float K, float i) { return texture2D(uCepheOn, vec2((K * 2.0 + i + 0.5) / uCepheOnN, 0.5)); }
// KOŞULSUZ çağrılır: dFdx/dFdy bir if içinde kalırsa 2×2 pikselin yarısı dala girmediğinde sonuç tanımsızdır. Eskiden
// "if (cBumpK > 0.001)" içindeydi: kabartının söndüğü uzaklık çizgisi boyunca duvarda simsiyah noktalar (NaN) çıkıyordu
// (25 Aralık 2026; kanıt ve denetim: araclar/ilce-ev-cephe.mjs). Eğim ~56° ile sınırlı; sonuç bozuksa düz normal kalır.
vec3 cTumsek(vec3 p, vec3 n, float h, float k) {
  vec3 dpx = dFdx(p), dpy = dFdy(p); float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1), da = max(abs(det), 1e-12);
  vec3 g = k * sign(det) * (dhx * r1 + dhy * r2);
  g *= da / max(da, length(g) * 0.67);
  vec3 s = da * n - g; float b = dot(s, s);
  return b > 1e-30 ? s * inversesqrt(b) : n;
}
vec3 cPalet(float r, vec3 a, vec3 b, vec3 c, vec3 d) { return r < 0.25 ? a : r < 0.5 ? b : r < 0.75 ? c : d; }
// camda gök yansıması (sahnenin ortam ışığı zayıf: camlar gökyüzünü göstersin); gece söner
vec3 cGokYansi(vec3 V, vec3 N, float gece) {
  vec3 R = reflect(V, N);
  float F = 0.04 + 0.96 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0);
  vec3 gok = R.y > 0.0 ? mix(vec3(0.62, 0.7, 0.8), vec3(0.22, 0.38, 0.66), clamp(R.y * 1.6, 0.0, 1.0)) : vec3(0.1, 0.095, 0.085);
  return gok * F * (1.0 - 0.92 * gece) * 1.15;
}
`;

// renk dönüşümü: bu sabitler doğrusal (linear) uzayda
const RENK_KODU = /* glsl */ `
float cRough = -1.0, cMetal = 0.0, cYuk = 0.0, cBumpK = 0.0, cCam = 0.0;
vec3 cEmis = vec3(0.0);
#ifdef USE_MAP
vec2 cU = vMapUv;
#else
vec2 cU = vec2(0.0);
#endif
if (cU.x > 1.5) {
  float cxx = cU.x - 2.0, cK = floor(cxx / 400.0), cS = cxx - cK * 400.0 - 50.0;
  float cTip = floor(cU.y / 10000.0), cyy = cU.y - cTip * 10000.0, cNB = floor(cyy / 100.0), cH = cyy - cNB * 100.0 - 10.0;
  vec3 cN = normalize(vBkN);
  float cPx = length(fwidth(vViewPosition)); // görüş uzayı: dünya konumu (binlerce metre) float32'de kaba, titriyordu
  float cYakin = 1.0 - smoothstep(0.012, 0.05, cPx);
  vec3 cR = diffuseColor.rgb;
  vec2 cW = vec2(cS, cH);
  float grain = texture2D(uCepheAtlas, cW / 1.3).r;
  vec4 cA2 = texture2D(uCepheAtlas, cW / vec2(7.3, 5.9) + 0.37);
  float blot = cA2.b;
  bool duvar = cTip < 4.5 || cTip > 14.5;
  if (duvar) {
#ifdef CEPHE_MOBIL
    float crack = 1.0;
#else
    float crack = texture2D(uCepheAtlas, cW / 3.2 + 0.71).a;
#endif
    if (cTip < 1.5 || cTip > 14.5) { // sıva
      cR *= 0.93 + 0.14 * grain;
      cR *= 0.86 + 0.26 * blot;
      cR = mix(cR, cR * vec3(0.92, 0.88, 0.8), smoothstep(0.58, 0.9, blot) * 0.6);
      cR *= 1.0 - (1.0 - crack) * 0.4 * cYakin;
      float spl = (1.0 - smoothstep(0.0, 1.0, cH)) * (0.5 + 0.5 * grain);
      cR = mix(cR, cR * vec3(0.58, 0.51, 0.43), spl * 0.6);
      cYuk = grain * 0.3 + crack * 0.3; cBumpK = 0.07 * cYakin; cRough = 0.93;
      if (cH < 0.45) { // taş subasman
        float sra = floor((cH + 2.0) / 0.22), sx = cS + sra * 0.37, bi = floor(sx / 0.55);
        float fx = fract(sx / 0.55), fy = fract((cH + 2.0) / 0.22);
        float harc = 1.0 - smoothstep(0.004, 0.012, min(min(fx, 1.0 - fx) * 0.55, min(fy, 1.0 - fy) * 0.22));
        float ton = cHs(vec2(bi, sra));
        vec3 tas = vec3(0.16, 0.15, 0.14) * (0.65 + 0.7 * ton) * (0.85 + 0.3 * grain);
        cR = mix(tas, vec3(0.3, 0.29, 0.27), harc * cYakin);
        if (cH > 0.42) cR *= 0.7;
        cYuk = ton * 0.3 - harc * 0.5; cBumpK = 0.4 * cYakin; cRough = 0.85;
      }
    } else if (cTip < 2.5 || cTip > 3.5) { // briket (sıvasız ya da bitmemiş kat)
      float sra = floor((cH + 2.0) / 0.2), bx = cS + mod(sra, 2.0) * 0.2, bi = floor(bx / 0.4);
      float fx = fract(bx / 0.4), fy = fract((cH + 2.0) / 0.2);
      float harc = (1.0 - smoothstep(0.004, 0.012, min(min(fx, 1.0 - fx) * 0.4, min(fy, 1.0 - fy) * 0.2))) * (1.0 - smoothstep(0.02, 0.06, cPx));
      float ton = 0.86 + 0.28 * cHs(vec2(bi, sra));
      cR *= ton * (0.82 + 0.3 * grain) * (0.9 + 0.2 * blot);
      cR = mix(cR, cR * 0.6, harc);
      float spl = (1.0 - smoothstep(0.0, 0.8, cH));
      cR = mix(cR, cR * vec3(0.62, 0.55, 0.47), spl * 0.5);
      cYuk = -harc * 0.7; cBumpK = 0.4 * cYakin; cRough = 0.96;
    } else { // kesme taş (tarihî yapı)
      float sra = floor((cH + 2.0) / 0.36), sx = cS + cHs(vec2(sra, 3.1)) * 0.9, bw = 0.55 + 0.35 * cHs(vec2(sra, 1.7)), bi = floor(sx / bw);
      float fx = fract(sx / bw), fy = fract((cH + 2.0) / 0.36);
      float harc = 1.0 - smoothstep(0.005, 0.014, min(min(fx, 1.0 - fx) * bw, min(fy, 1.0 - fy) * 0.36));
      float ton = cHs(vec2(bi, sra));
      cR *= (0.8 + 0.35 * ton) * (0.85 + 0.25 * grain) * (0.88 + 0.2 * blot);
      cR = mix(cR, cR * 0.7, harc * cYakin);
      cYuk = ton * 0.4 - harc * 0.6; cBumpK = 0.4 * cYakin; cRough = 0.9;
    }
    // soba borusu isi (yerel çıkartma)
    if (cTip > 14.5 && vCep.w > 0.01) {
      float u = vCep.x / max(vCep.z, 0.01) - 0.5, v = vCep.y / vCep.w;
      float m = exp(-u * u * 10.0) * smoothstep(0.0, 0.15, v) * (1.0 - v) * (0.7 + 0.3 * grain);
      cR *= 1.0 - 0.8 * m;
    }
    // ----- boyalı pencereler -----
    if (cK > 0.5) {
      vec4 o0 = cOn(cK, 0.0), o1 = cOn(cK, 1.0);
      float P = o0.x, Wn = o0.y, Hn = o0.z, Alt = o0.w, katY = o1.x, zY = o1.y;
      float stil = floor(o1.z / 256.0), bAr = floor(mod(o1.z, 256.0) / 16.0), fl = mod(o1.z, 16.0);
      vec3 cerc = vec3(floor(o1.w / 65536.0), mod(floor(o1.w / 256.0), 256.0), mod(o1.w, 256.0)) / 255.0;
      float fKapi = mod(fl, 2.0), fDuk = mod(floor(fl / 2.0), 2.0), fBal = mod(floor(fl / 4.0), 2.0), fPenYok = mod(floor(fl / 8.0), 2.0);
      float f = cH < zY ? 0.0 : 1.0 + floor((cH - zY) / katY);
      float yT = f < 0.5 ? 0.0 : zY + (f - 1.0) * katY, fH = f < 0.5 ? zY : katY;
      float wi = floor(cS / P), sc = (wi + 0.5) * P;
      bool var = wi > -0.5 && wi < cNB - 0.5 && cH > -0.05;
      bool kapi = fKapi > 0.5 && f < 0.5 && abs(wi - floor(cNB / 2.0)) < 0.5;
      float y0 = yT + Alt, y1 = min(yT + Alt + Hn, yT + fH - 0.2), w = Wn;
      if (kapi) { y0 = yT; y1 = yT + min(2.2, fH - 0.3); w = 1.1; }
      else if (fPenYok > 0.5) var = false;
      bool dukBand = fDuk > 0.5 && f < 0.5;
      if (dukBand) var = false;
      bool balkonK = fBal > 0.5 && f > 0.5 && mod(wi, bAr) < 0.5 && !kapi;
      if (balkonK) y0 = yT + 0.05;
      bool bos = cTip > 3.5 && cTip < 4.5;
      float lx = cS - sc, ly = cH - y0, oh = y1 - y0, hw = w * 0.5;
      vec3 cT = normalize(vec3(cN.z, 0.0, -cN.x) + vec3(1e-5, 0.0, 0.0));
      vec3 merkez = vBk - cT * lx - vec3(0.0, ly - oh * 0.5, 0.0);
      float r1 = cHs3(floor(merkez * 2.0 + 0.5)), r2 = fract(r1 * 7.31 + 0.13), r3 = fract(r1 * 13.7 + 0.51), r4 = fract(r1 * 3.17 + 0.77);
      bool penc = !kapi && !bos;
      float ak = texture2D(uCepheAtlas, vec2(lx / 2.6 + r2, (-ly - 0.1) / 1.8 * 0.6 + r3 * 0.4)).g; // akıntı (koşul dışında: türev)
      if (var && oh > 0.2) {
        // Söve kenarlarında ve çıkmanın altında yumuşak temas gölgesi.
        if (stil < 0.5 && !bos) {
          vec2 dis = max(vec2(abs(lx) - hw, abs(ly - oh * 0.5) - oh * 0.5), 0.0);
          float temas = 1.0 - smoothstep(0.02, 0.28, max(dis.x, dis.y));
          cR *= 1.0 - 0.26 * temas;
          if (balkonK) cR *= 0.75 + 0.25 * smoothstep(0.0, 0.55, fH - (cH - yT));
          if (kapi) cR *= 0.68 + 0.32 * smoothstep(0.0, 0.48, abs(ly - oh));
        }
        // denizlik (boyalı; yakında geometri üstünü örter), altında gölge; panjur kutusu; akıntılar
        if (penc && !balkonK && abs(lx) < hw + 0.1 && ly < 0.0 && ly > -0.055) { cR = vec3(0.7, 0.68, 0.64) * (0.9 + 0.1 * grain); cRough = 0.35; cBumpK = 0.0; }
        else if (penc && !balkonK && abs(lx) < hw + 0.1 && ly <= -0.055 && ly > -0.1) cR *= 0.7;
        if (penc && stil < 0.5 && abs(lx) < hw + 0.03 && ly > oh && ly < oh + 0.2) { cR = cerc * (ly < oh + 0.025 ? 0.62 : 0.92); cRough = 0.45; cBumpK = 0.0; }
        if (penc && !balkonK && cTip < 1.5 && abs(lx) < hw + 0.14 && ly < -0.1 && ly > -1.9) {
          float yay = (1.0 - smoothstep(0.0, 1.8, -ly - 0.1)) * (1.0 - smoothstep(hw, hw + 0.14, abs(lx)));
          cR *= 1.0 - (1.0 - ak) * yay * (0.35 + 0.65 * r4) * 0.9;
        }
        if (abs(lx) < hw && ly > 0.0 && ly < oh) {
          vec3 V = normalize(vBk - cameraPosition);
          vec3 dl = vec3(dot(V, cT), V.y, -dot(V, cN));
          dl.z = max(dl.z, 0.04);
          float dd = kapi ? 0.07 : (bos ? 0.2 : 0.13);
          float tg = dd / dl.z;
          vec2 q = vec2(lx, ly) + dl.xy * tg;
          #ifdef CEPHE_MOBIL
          float cBas = 0.0; // telefonda oda içi izdüşümü yok (piksel maliyeti)
#else
          float cBas = 1.0 - smoothstep(0.05, 0.15, cPx); // oda içi ~150 m'ye kadar
#endif
          bool cam = abs(q.x) < hw && q.y > 0.0 && q.y < oh;
          cBumpK = 0.0; cRough = 0.9;
          if (!cam) { // iç yanak (sıva / briket)
            float tx = (sign(dl.x) * hw - lx) / (abs(dl.x) > 1e-4 ? dl.x : 1e-4);
            float ty = ((dl.y > 0.0 ? oh : 0.0) - ly) / (abs(dl.y) > 1e-4 ? dl.y : 1e-4);
            cR *= tx < ty ? 0.74 : (dl.y > 0.0 ? 0.5 : 0.95);
          } else if (bos) { // bitmemiş kat: çerçevesiz karanlık boşluk
            cR = vec3(0.035, 0.034, 0.032) * (0.7 + 0.6 * grain); cEmis = vec3(0.0);
          } else if (kapi) {
            float ke = min(min(q.x + hw, hw - q.x), oh - q.y);
            vec3 kr = cPalet(r2, vec3(0.16, 0.09, 0.05), vec3(0.06, 0.11, 0.08), vec3(0.17, 0.18, 0.19), vec3(0.32, 0.18, 0.08));
            if (stil > 2.5) kr = vec3(0.18, 0.19, 0.2);
            cR = kr;
            vec2 pq = vec2(abs(q.x) / hw, q.y / oh);
            float pan = step(0.12, pq.y) * step(pq.y, 0.47) + step(0.53, pq.y) * step(pq.y, 0.9);
            pan *= step(pq.x, 0.78);
            cR *= 1.0 - 0.18 * (1.0 - pan) * step(0.05, ke);
            if (ke < 0.05) cR = cerc * 0.55;
            if (stil < 0.5 && pq.y > 0.55 && pq.y < 0.88 && pq.x < 0.62) { cR = vec3(0.02); cEmis = vec3(0.05, 0.045, 0.04) * (1.0 + uGeceK * 3.0 * step(r1, 0.5)); cCam = 1.0; }
            if (stil < 0.5) {
              if (pq.y > 0.55 && pq.y < 0.88 && pq.x < 0.62) {
                cEmis += 0.35 * cGokYansi(V, cN, uGeceK);
                if (abs(q.x) < 0.014 || abs(q.y - oh * 0.72) < 0.014) {
                  cCam = 0.0; cEmis = vec3(0.0); cR = kr;
                }
              }
              if (q.y < 0.12 && ke > 0.05) { cR = vec3(0.22, 0.23, 0.23); cMetal = 0.5; }
              if (abs(q.x - hw + 0.14) < 0.034 && abs(q.y - 0.98) < 0.1)
                cR = vec3(0.07, 0.065, 0.055);
            }
            if (abs(q.x - hw + 0.20) < 0.085 && abs(q.y - 1.02) < 0.021) {
              cR = vec3(0.75, 0.7, 0.55); cMetal = 0.75;
            }
            cRough = 0.5; cMetal = max(cMetal, r2 > 0.5 && r2 < 0.75 ? 0.4 : 0.0);
          } else {
            float fw = 0.06;
            float ke = min(min(q.x + hw, hw - q.x), min(q.y, oh - q.y));
            bool cer = ke < fw;
            if (stil < 1.5 && w > 0.85) {
              float ax = abs(q.x);
              if (ax < 0.035) cer = true;
              float sd = min(min(ax - 0.035, hw - fw - ax), min(q.y - fw, oh - fw - q.y));
              if (sd < 0.045 && sd > -0.01) cer = true;
            } else if (stil > 1.5 && stil < 2.5) { // cami: üstte kemer
              float kem = length(vec2(q.x, q.y - (oh - hw))) - hw;
              if (q.y > oh - hw && kem > -fw) cer = kem < 0.0;
            }
            if (cer) {
              cR = cerc * (0.88 + 0.12 * smoothstep(0.0, fw, ke));
              cRough = 0.38;
            } else {
              float pj = (stil < 0.5 && r3 < 0.32) ? 0.15 + 0.7 * r4 : 0.0;
              if (q.y > oh * (1.0 - pj)) { // yarı inik panjur
                cR = cerc * 0.9 * (0.84 + 0.16 * smoothstep(0.2, 0.8, fract(q.y / 0.045)));
                cRough = 0.5;
              } else {
                // sahte oda içi
                cCam = 1.0;
                float gece = uGeceK, yanik = step(r1, 0.42);
                vec3 isik = mix(vec3(1.0, 0.74, 0.44), vec3(0.6, 0.72, 1.0), step(r1, 0.05));
                vec3 icR;
                if (cBas > 0.01) {
                  float oD = 3.4, xL = -hw - 0.9, xR = hw + 0.9, yF = -Alt - (balkonK ? -0.05 : 0.0), yC = (yT + fH) - y0 - 0.08;
                  if (balkonK) yF = -0.05;
                  float t1 = ((dl.x > 0.0 ? xR : xL) - q.x) / (abs(dl.x) > 1e-4 ? dl.x : 1e-4);
                  float t2 = ((dl.y > 0.0 ? yC : yF) - q.y) / (abs(dl.y) > 1e-4 ? dl.y : 1e-4);
                  float t3 = oD / dl.z;
                  float th = min(t1, min(t2, t3));
                  vec3 hp = vec3(q, 0.0) + dl * th;
                  vec3 duvarR = cPalet(r4, vec3(0.62, 0.55, 0.42), vec3(0.45, 0.52, 0.42), vec3(0.6, 0.47, 0.42), vec3(0.5, 0.55, 0.6));
                  vec3 zeminR = cPalet(r2, vec3(0.28, 0.08, 0.06), vec3(0.3, 0.18, 0.1), vec3(0.16, 0.12, 0.1), vec3(0.35, 0.25, 0.15));
                  if (stil > 0.5) { duvarR = vec3(0.6, 0.6, 0.56); zeminR = vec3(0.3, 0.28, 0.25); }
                  if (th == t3) {
                    icR = duvarR;
                    float mx = hp.x - (r3 - 0.5) * (w + 1.0);
                    if (stil < 0.5 && abs(mx) < 0.5 && hp.y + y0 - yT < 2.0) icR = cPalet(r3, vec3(0.2, 0.12, 0.07), vec3(0.08, 0.07, 0.07), vec3(0.55, 0.5, 0.45), vec3(0.3, 0.2, 0.12));
                    if (stil > 0.5 && stil < 1.5) icR *= 0.85 + 0.15 * step(0.5, fract(hp.y / 0.4));
                  } else if (th == t1) icR = duvarR * 0.78;
                  else if (dl.y > 0.0) icR = vec3(0.8, 0.79, 0.75) * (1.0 + gece * yanik * 0.6);
                  else icR = zeminR;
                  icR *= 1.0 - 0.6 * clamp(hp.z / oD, 0.0, 1.0);
                } else icR = vec3(0.34, 0.3, 0.26) * (0.55 + 0.45 * smoothstep(0.0, oh, q.y)) * (0.8 + 0.4 * r4);
                float duzey = mix(0.16, mix(0.012, 1.3, yanik), gece);
                icR *= duzey;
                icR = mix(icR, icR * isik * 1.2, gece * yanik);
                // tül ve yan perde
                float tul = (stil < 0.5 && r2 > 0.5) ? 0.3 + 0.3 * r4 : 0.0;
                float kiv = 0.75 + 0.25 * sin(q.x * 40.0 + r3 * 6.0);
                float pg = (stil < 0.5 && r3 > 0.42) ? 0.2 * w : 0.0;
                bool perde = q.x < -hw + fw + pg || q.x > hw - fw - pg;
                vec3 camR = vec3(0.016, 0.02, 0.024);
                if (perde && pg > 0.0) {
                  vec3 pr = cPalet(r4, vec3(0.45, 0.12, 0.1), vec3(0.5, 0.42, 0.25), vec3(0.18, 0.25, 0.4), vec3(0.42, 0.38, 0.33));
                  cR = pr * 0.5 * (0.7 + 0.3 * sin(q.x * 55.0));
                  cEmis = pr * isik * 0.45 * gece * yanik;
                } else {
                  cR = mix(camR, vec3(0.42, 0.41, 0.38) * kiv, tul * 0.7);
                  cEmis = icR * (1.0 - tul * 0.7) + isik * tul * 0.55 * gece * yanik;
                }
                // üst iç yanak gölgesi (camın üst kenarı) ve gök yansıması
                float gl = smoothstep(oh - 0.25, oh - 0.02, q.y) * 0.5;
                cR *= 1.0 - gl; cEmis *= 1.0 - gl * 0.5;
                cEmis += cGokYansi(V, cN, gece) * (1.0 - gl);
              }
            }
          }
        }
      }
      // uzak dükkân bandı (yakında vitrin geometrisi var: vCep.z = -1)
      if (dukBand && vCep.z > -0.5 && cH > 0.15 && cH < zY - 0.12) {
        float yy = cH, ust = zY - 0.95;
        if (yy < ust) {
          float pf = fract(cS / 4.0) * 4.0;
          if (pf > 0.15 && pf < 3.85) { cR = vec3(0.03, 0.035, 0.04); cCam = 1.0; cEmis = vec3(0.32, 0.3, 0.27) * mix(0.6, 1.6 * step(fract(floor(cS / 4.0) * 0.37), 0.6), uGeceK); }
        } else if (yy < ust + 0.2) cR = vec3(0.45, 0.47, 0.48);
        else { float tr = fract(floor(cS / 6.0) * 0.618); cR = cPalet(tr, vec3(0.35, 0.03, 0.02), vec3(0.02, 0.1, 0.3), vec3(0.03, 0.2, 0.07), vec3(0.7, 0.45, 0.02)); }
      }
    }
  } else if (cTip < 5.5) { // saç çatı: trapez nervür, pas akıntısı
    vec3 tR = normalize(cross(vec3(0.0, 1.0, 0.0), cN) + vec3(1e-5));
    float rib = dot(vBk, tR), dn = dot(vBk.xz, normalize(cN.xz + vec2(1e-5)));
    float pr = fract(rib / 0.25);
    float prof = smoothstep(0.0, 0.1, pr) * (1.0 - smoothstep(0.32, 0.42, pr));
    float uzak = smoothstep(0.02, 0.06, cPx);
    prof = mix(prof, 0.35, uzak);
    float pas = texture2D(uCepheAtlas, vec2(rib / 3.0, dn / 2.5)).g;
    float bl = texture2D(uCepheAtlas, vec2(rib, dn) / 6.5 + 0.3).b;
    cR *= (0.82 + 0.26 * prof) * (0.84 + 0.28 * bl);
    cR = mix(cR, cR * vec3(0.7, 0.5, 0.36), (1.0 - pas) * 0.4);
    cYuk = prof * 0.6; cBumpK = 0.9 * (1.0 - uzak); cRough = 0.48; cMetal = 0.3;
  } else if (cTip < 6.5) { // düz dam (beton / izolasyon)
    cR *= (0.78 + 0.34 * blot) * (0.88 + 0.2 * grain);
    float crack = texture2D(uCepheAtlas, cW / 3.1 + 0.2).a;
    cR *= 1.0 - (1.0 - crack) * 0.4;
    cR = mix(cR, cR * 0.7, smoothstep(0.62, 0.8, blot) * 0.6);
    cRough = 0.95;
  } else if (cTip < 7.5) { // mermer
    float da = texture2D(uCepheAtlas, cW * vec2(0.6, 2.3) + 0.11).a;
    cR = vec3(0.78, 0.76, 0.71) * (0.92 + 0.1 * grain) * (1.0 - (1.0 - da) * 0.4);
    cRough = 0.3;
  } else if (cTip < 8.5) { cRough = 0.38; cR *= 0.96 + 0.06 * grain; } // PVC
  else if (cTip < 9.5) { cR *= 0.85 + 0.25 * blot; cRough = 0.42; cMetal = 0.55; } // metal
  else if (cTip < 10.5) { // beton
    cR *= (0.82 + 0.28 * grain) * (0.85 + 0.28 * blot);
    cYuk = grain * 0.2; cBumpK = 0.12 * cYakin; cRough = 0.95;
  } else if (cTip < 11.5) { // demir korkuluk: çubuklar dışı atılır
    float u = vCep.x, v = vCep.y, Hk = max(vCep.w, 0.3);
    bool dolu = v > Hk - 0.045 || v < 0.04 || abs(v - Hk * 0.5) < 0.012 || abs(fract(u / 0.12) - 0.5) * 0.12 < 0.009 || cPx > 0.06;
    if (!dolu) discard;
    cRough = 0.5; cMetal = 0.45;
  } else if (cTip < 12.5) { // dükkân vitrini: içi
    float u = vCep.x, v = vCep.y, Wv = max(vCep.z, 0.3), Hv = max(vCep.w, 0.3);
    vec3 cT = normalize(vec3(cN.z, 0.0, -cN.x) + vec3(1e-5, 0.0, 0.0));
    float r1 = cHs(floor((vBk.xz - cT.xz * u) * 0.5 + 0.3)), gece = uGeceK, acik = step(r1, 0.62);
    float kapi = min(1.08, Wv * 0.48), ust = min(2.14, Hv - 0.15);
    float bolme = (Wv - kapi) / max(1.0, floor((Wv - kapi) / 1.55 + 0.5));
    bool kol = abs(u - kapi + 0.14) < 0.023 && v > 0.82 && v < 1.37;
    bool profil = u > kapi && abs(fract((u - kapi) / bolme + 0.5) - 0.5) * bolme < 0.026;
    if (kol || profil || abs(u - kapi) < 0.048 || abs(v - ust) < 0.038 ||
        u < 0.06 || u > Wv - 0.06 || v < (u < kapi ? 0.11 : 0.19) || v > Hv - 0.06) {
      cR = kol ? vec3(0.83, 0.72, 0.52) : vec3(0.065, 0.073, 0.08);
      cRough = 0.34; cMetal = 0.45;
    } else {
      cCam = 1.0;
      vec3 V = normalize(vBk - cameraPosition);
      vec3 dl = vec3(dot(V, cT), V.y, -dot(V, cN)); dl.z = max(dl.z, 0.04);
      float t1 = ((dl.x > 0.0 ? Wv + 0.4 : -0.4) - u) / (abs(dl.x) > 1e-4 ? dl.x : 1e-4);
      float t2 = ((dl.y > 0.0 ? Hv + 0.4 : -0.15) - v) / (abs(dl.y) > 1e-4 ? dl.y : 1e-4);
      float t3 = 4.0 / dl.z, th = min(t1, min(t2, t3));
      vec3 hp = vec3(u, v, 0.0) + dl * th;
      vec3 ic;
      if (th == t3 || th == t1) {
        float x = th == t3 ? hp.x : hp.z;
        vec2 hucre = vec2(x / 0.24, (hp.y - 0.22) / 0.49);
        float urun = cHs(floor(hucre) + r1 * 31.0);
        vec2 f = fract(hucre);
        ic = vec3(0.17, 0.13, 0.10);
        if (r1 < 0.55) {
          // Ahşap tezgâh ve düşey panolar. Bazı dükkânlarda ayna, bazılarında niş.
          float panel = abs(fract(x / 1.45) - 0.5);
          ic = mix(vec3(0.19, 0.13, 0.10), vec3(0.49, 0.40, 0.31), step(0.96, hp.y));
          if (hp.y < 0.96) ic *= 0.75 + 0.25 * step(0.12, fract(x * 9.0));
          if (abs(hp.y - 0.96) < 0.045) ic = vec3(0.78, 0.68, 0.52);
          if (panel < 0.36 && hp.y > 1.1 && hp.y < 2.22) {
            ic = vec3(0.08, 0.065, 0.052);
            if (panel < 0.33 && hp.y > 1.15 && hp.y < 2.17)
              ic = r1 < 0.3 ? vec3(0.28, 0.38, 0.44) * (hp.y - 0.6) : vec3(0.18, 0.14, 0.12);
          }
        } else if (hp.y > 0.22 && hp.y < 2.18) {
          if (f.y < 0.075) ic = vec3(0.56, 0.36, 0.19);
          else if (f.x > 0.08 && f.y < 0.4 + urun * 0.52) {
            ic = mix(vec3(0.09, 0.19, 0.21), vec3(0.78, 0.46, 0.24), urun);
            if (abs(f.y - 0.31) < 0.09) ic = vec3(0.78, 0.73, 0.62);
          }
          ic *= 1.0 - f.y * 0.48;
        }
        if (th == t1) ic *= 0.7;
      }
      else if (dl.y > 0.0) ic = vec3(1.0, 0.88, 0.72) * (0.42 + 2.2 * step(0.89, fract(hp.z / 1.2)));
      else ic = vec3(0.42, 0.4, 0.37) * (0.85 + 0.15 * step(0.5, fract((hp.x + hp.z) / 0.6)));
      ic *= 1.0 - 0.45 * clamp(hp.z / 4.0, 0.0, 1.0);
      cR = vec3(0.02, 0.024, 0.028);
      cEmis = ic * mix(0.55, mix(0.02, 1.4, acik), gece) + cGokYansi(V, cN, gece) * 0.44;
    }
  } else if (cTip < 13.5) { // kepenk: yatay lameller
    float v = vCep.y;
    cR *= 0.78 + 0.22 * smoothstep(0.15, 0.6, fract(v / 0.075));
    cR *= 0.9 + 0.2 * blot;
    cRough = 0.45; cMetal = 0.5;
  } else if (cTip < 14.5) { // tente: çizgili kumaş
    float s = step(0.5, fract(vCep.x / 0.5));
    cR = mix(cR, vec3(0.82, 0.8, 0.74), s);
    cR *= 0.9 + 0.15 * grain;
    cRough = 0.9;
  }
  diffuseColor.rgb = isnan(cR.r + cR.g + cR.b) ? vec3(0.4) : max(cR, vec3(0.0));
}
`;

export function cepheMalzemesi(m, { mobil = false } = {}) {
  CEPHE.mobil = !!mobil;
  if (!m || m.userData?.cephe) return m;
  const atlas = atlasAl(), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, r) => {
    once?.call(m, sh, r);
    sh.uniforms.uCepheAtlas = { value: atlas };
    sh.uniforms.uCepheOn = { value: onDoku };
    sh.uniforms.uCepheOnN = { value: ON_GEN };
    // gece: zaman.js aynı derlemede uGece'yi ekler (sonra); yoksa 0 (düzenleyici, fotoğraf)
    sh.uniforms.uGeceK = { get value() { return sh.uniforms.uGece ? sh.uniforms.uGece.value : 0; } };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCep;\nvarying vec3 vBk;\nvarying vec3 vBkN;\nvarying vec4 vCep;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBkN = normalize(mat3(modelMatrix) * objectNormal);\nvBk = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCep = aCep;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + (CEPHE.mobil ? '#define CEPHE_MOBIL\n' : '') + ORTAK)
      .replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vMapUv.x < 1.5) { vec4 sampledDiffuseColor = texture2D(map, vMapUv); diffuseColor *= sampledDiffuseColor; }\n#endif')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + RENK_KODU)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (cRough >= 0.0) roughnessFactor = cRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, cMetal);\nif (cCam > 0.5) roughnessFactor = mix(0.05, roughnessFactor, 0.12);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifndef CEPHE_MOBIL\nnormal = cTumsek(-vViewPosition, normal, cYuk, cBumpK);\n#endif') // koşula alma (cTumsek notu)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEmis;')
      // son güvenlik: ışık hesabından bozuk değer çıkarsa siyah nokta yerine duvarın düz rengi
      .replace('#include <opaque_fragment>', 'float cSon = dot(outgoingLight, vec3(1.0));\nif (isnan(cSon) || isinf(cSon) || cSon < 0.0) outgoingLight = diffuseColor.rgb * 0.5;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + '|cephe5' + (CEPHE.mobil ? 'm' : '');
  m.userData.cephe = true;
  m.needsUpdate = true;
  return m;
}

// gölge haritası için derinlik malzemesi: demir korkuluk çubuklarının arası gölge düşürmesin (çubuklar gibi atılır)
let _derinlik = null;
export function cepheDerinlik() {
  if (_derinlik) return _derinlik;
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCep;\nvarying vec4 vCepD;\nvarying vec2 vUvD;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCepD = aCep;\nvUvD = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vCepD;\nvarying vec2 vUvD;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vUvD.x > 1.5) {
          float tip = floor(vUvD.y / 10000.0);
          if (tip > 10.5 && tip < 11.5) {
            float u = vCepD.x, v = vCepD.y, Hk = max(vCepD.w, 0.3);
            bool dolu = v > Hk - 0.045 || v < 0.04 || abs(v - Hk * 0.5) < 0.012 || abs(fract(u / 0.12) - 0.5) * 0.12 < 0.009;
            if (!dolu) discard;
          }
        }`);
  };
  m.customProgramCacheKey = () => 'cepheDerinlik1';
  return (_derinlik = m);
}
