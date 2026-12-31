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
import { DOGU, YENI, ILCE } from './ilce.js';
import { VITRIN_RESIM, VITRIN_KARMA, vitrinYukle } from './vitrin-tur.js';
const SAKIN = YENI; // yumuşak kabartma: derz ve sac oluğu piksel boyuna göre genişler, eğimi yatıktır, erken söner (keskin hâli güneşte kesik kesik beyaz parlıyordu). true: sekiz ilçede birden

export const CEPHE = { mobil: false };
export const TIP = { SIVA: 1, BRIKET: 2, TAS: 3, BOS: 4, SAC: 5, DAM: 6, MERMER: 7, PVC: 8, METAL: 9, BETON: 10, KORKULUK: 11, VITRIN: 12, KEPENK: 13, TENTE: 14, IS: 15 };
export const BRIKET_RENK = new Set(['#9b968e', '#a8a39a', '#8f8a83', '#b0a898', '#c29a7a']); // bina.js varsayilanTanim: sıvasız briket evler
const ARALIK = 400, ON_EN_COK = 1000; // uv.x = 2 + K·400 + 50 + s' (s' ∈ −50..350 m); float32 adımı K 328–654 arasında 1,6 cm, 655–1310 arasında 3,1 cm. 399 iken Tutak'ta, 650 iken Ağrı Merkez'de (bütün okullar gezilince) tablo doluyor, en son kurulan yapı penceresiz kalıyordu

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
// Telefon (CEPHE_HIZ): bir yüzde sabit kalan bilgi köşede bir kez çözülür, parça gölgelendiricisine 'flat' gelir (üçgenin üç köşesinde aynı). Eskiden her nokta
// paketli uv'yi açıyor ve pencere tablosundan iki kez 128 bitlik öğe okuyordu. Kapalı yolda vMapUv = (s', h) olur, levha dokusu yalnız vCt.x = 0 iken okunur.
const YUZ_BILGI = /* glsl */ `#ifdef CEPHE_HIZ
flat varying vec4 vCt; // tip (0: cephe kodu yok), kenardaki pencere sayısı, kapı sütunu (yoksa -99), kip (0 ön ayar yok · 1 pencereli · 2 penceresiz · 3 dükkân · 4 dükkân, penceresiz)
flat varying vec4 vO0; // pencere aralığı, eni, boyu, denizlik yüksekliği
flat varying vec4 vO1; // kat boyu, zemin kat üstü, üslup + 8 × balkon aralığı (balkonsuz 0), çerçeve rengi (paketli)
#endif
#ifdef CEPHE_HIZ
#define CEPHE_ICI vCt.x > 0.5
#else
#define CEPHE_ICI cU.x > 1.5
#endif`;
// konum ve normal dokuEkle'nin taşıdığıyla aynı (vDk, vDkN): telefonda ikinci kopya taşınmaz
const KONUM = /* glsl */ `#ifdef CEPHE_DK
#define vBk vDk
#define vBkN vDkN
#else
varying vec3 vBk;
varying vec3 vBkN;
#endif
`;
const ORTAK = /* glsl */ `
uniform sampler2D uCepheAtlas;
uniform sampler2D uCepheOn;
uniform float uCepheOnN;
uniform float uGeceK;
${KONUM}varying vec4 vCep;
varying vec4 vEvA;
varying vec4 vEvB;
${YUZ_BILGI}
${SAKIN ? '#ifndef CEPHE_HIZ\nvarying vec2 vSH; // yüzdeki yer (boy, yükseklik), köşede çözülmüş: paketli uv her noktada açılınca boy 8–30 mm, yükseklik 2 mm basamakla okunuyor, derz tırtıklı çıkıyordu\n#endif\n' : ''}float cHs(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cHs3(vec3 p) { return cHs(p.xz * 1.37 + vec2(p.y * 7.13, -p.y * 3.1)); }
vec4 cOn(float K, float i) { return texture2D(uCepheOn, vec2((K * 2.0 + i + 0.5) / uCepheOnN, 0.5)); }
// Türevler ÇAĞIRAN YERDE, koşulsuz alınır: dFdx/dFdy bir if içinde kalırsa 2×2 pikselin yarısı dala girmediğinde sonuç tanımsızdır. Eskiden bu
// işlev "if (cBumpK > 0.001)" içinde kendi türevini alıyordu: kabartının söndüğü uzaklık çizgisi boyunca duvarda simsiyah noktalar (NaN) çıkıyordu
// (25 Aralık 2026; kanıt ve denetim: araclar/ilce-ev-cephe.mjs). Eğim ~56° ile sınırlı; sonuç bozuksa düz normal kalır.
vec3 cTumsek(vec3 dpx, vec3 dpy, float dhx, float dhy, vec3 n, float k) {
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1), da = max(abs(det), 1e-12);
  vec3 g = k * sign(det) * (dhx * r1 + dhy * r2);
  g *= da / max(da, length(g) * ${SAKIN ? '2.2' : '0.67'});${SAKIN ? ' // en çok ~24°: üçgen kenarındaki bozuk türev de göze batmaz' : ''}
  vec3 s = da * n - g; float b = dot(s, s);
  return b > 1e-30 ? s * inversesqrt(b) : n;
}
// dal içinde doku: düzey piksel boyundan (m = dokunun bir tekrarının kapladığı metre)
float cDuzey(float px, float m) { return max(0.0, log2(max(px, 1e-4) * CEPHE_DOKU / m) - 0.6); }
// örgü (briket, tuğla): w (m), b taş boyu → x: harç (0..1), y: taşın tonu (0..1); harç uzakta söner
vec2 cOrgu(vec2 w, vec2 b, float px) {
  float sra = floor((w.y + 2.0) / b.y), bx = (w.x + mod(sra, 2.0) * b.x * 0.5) / b.x;
  vec2 f = vec2(fract(bx), fract((w.y + 2.0) / b.y)); f = min(f, 1.0 - f) * b;
${SAKIN ? `  float he = max(0.012, 1.6 * px);
  return vec2((1.0 - smoothstep(he * 0.33, he, min(f.x, f.y))) * min(1.0, 0.0192 / he) * (1.0 - smoothstep(b.y * 0.1, b.y * 0.35, px)), cHs(vec2(floor(bx), sra)));
` : `  return vec2((1.0 - smoothstep(0.004, 0.012 + px * 0.5, min(f.x, f.y))) * (1.0 - smoothstep(b.y * 0.1, b.y * 0.35, px)), cHs(vec2(floor(bx), sra)));
`}}
${SAKIN ? `// derz yanağının eğimi (boy, yükseklik yönünde). f: taşın içindeki yer 0..1, b: taşın boyu, W: yanağın eni, K: derzin derinliği. Türev kullanmaz: üçgen kenarındaki 2×2 pikselde türev bozuluyor, duvarda kesik siyah ve beyaz çizgi çıkıyordu
vec2 cEgim(vec2 f, vec2 b, float W, float K) {
  vec2 d = min(f, 1.0 - f) * b; float t = clamp(min(d.x, d.y) / W, 0.0, 1.0), e = 6.0 * K * t * (1.0 - t) / W;
  return d.x < d.y ? vec2(f.x < 0.5 ? e : -e, 0.0) : vec2(0.0, f.y < 0.5 ? e : -e);
}
` : ''}vec3 cPalet(float r, vec3 a, vec3 b, vec3 c, vec3 d) { return r < 0.25 ? a : r < 0.5 ? b : r < 0.75 ? c : d; }
// camda gök yansıması (sahnenin ortam ışığı zayıf: camlar gökyüzünü göstersin); gece söner
vec3 cGokYansi(vec3 V, vec3 N, float gece) {
  vec3 R = reflect(V, N);
  float F = 0.052 + 0.58 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0);
  vec3 gok = R.y > 0.0 ? mix(vec3(0.62, 0.7, 0.8), vec3(0.22, 0.38, 0.66), clamp(R.y * 1.6, 0.0, 1.0)) : vec3(0.1, 0.095, 0.085);
  // Yansıyan ufukta karşı cephenin yüksekliği değişir. Bu sadece camdaki ton, ek bir sahne çizilmez.
  float yatay = R.x * 6.5 + R.z * 4.25;
  float siluet = 0.09 + 0.19 * cHs(vec2(floor(yatay), 4.2));
  float ust = smoothstep(siluet - 0.025, siluet + 0.025, R.y);
  gok = mix(vec3(0.145, 0.155, 0.16) * (0.68 + 0.3 * step(0.38, fract(yatay * 3.0))), gok, ust);
  return gok * F * (1.0 - 0.92 * gece) * 1.18;
}
`;

// dükkân camının içi (Doğubayazıt): eskisi kodla çizilen raf ve panoydu, yenisi iki katmanlı resim
const VITRIN_KOD = /* glsl */ `  } else if (cTip < 12.5) { // dükkân vitrini: içi resimden (vitrin-tur.js, varlik/doku/vitrin.webp)
    // Kod köşe renginde: r = 3 kapı solda, 4 kapı sağda; g × 256 = arka duvar + 16 × cam önü; b = tohum. r < 0,9: adı bilinmeyen dükkân, tür konumdan.
    float u = vCep.x, v = vCep.y, Wv = max(vCep.z, 0.3), Hv = max(vCep.w, 0.3);
    vec3 cT = normalize(vec3(cN.z, 0.0, -cN.x) + vec3(1e-5, 0.0, 0.0));
    vec2 yer = floor((vBk.xz - cT.xz * u) * 0.5 + 0.3); float r1 = cHs(yer), gece = uGeceK, acik = step(r1, 0.62);
    bool adli = cR.r > 2.9, vSag = adli ? cR.r > 3.5 : r1 > 0.5; float vToh = adli ? cR.b : fract(r1 * 7.31), kod = floor(cR.g * 256.0 + 0.5);
    if (!adli) { float q = floor(cHs(yer + 17.0) * 7.99); kod = 0.0; ${VITRIN_KARMA.map(([a, o], i) => `if (q == ${i}.0) kod = ${a + 16 * o}.0;`).join(' ')} }
    float uk = vSag ? Wv - u : u, kapi = min(1.08, Wv * 0.48), ust = min(2.14, Hv - 0.15);
    float bolme = (Wv - kapi) / max(1.0, floor((Wv - kapi) / 1.55 + 0.5));
    bool kol = abs(uk - kapi + 0.14) < 0.018 && v > 0.82 && v < 1.37;
    bool profil = uk > kapi && abs(fract((uk - kapi) / bolme + 0.5) - 0.5) * bolme < 0.026;
    if (kol || profil || abs(uk - kapi) < 0.048 || abs(v - ust) < 0.038 || u < 0.06 || u > Wv - 0.06 || v < (uk < kapi ? 0.11 : 0.19) || v > Hv - 0.06) {
      cR = kol ? vec3(0.62, 0.63, 0.64) : vec3(0.065, 0.073, 0.08);
      cRough = 0.34; cMetal = 0.45;
    } else {
      cCam = 1.0;
      vec3 V = normalize(vBk - cameraPosition);
      vec3 dl = vec3(dot(V, cT), V.y, -dot(V, cN)); dl.z = max(dl.z, 0.04);
      const float DER = 2.4; // arka duvarın derinliği
      float t1 = ((dl.x > 0.0 ? Wv + 0.12 : -0.12) - u) / (abs(dl.x) > 1e-4 ? dl.x : 1e-4);
      float t2 = ((dl.y > 0.0 ? Hv + 0.1 : -0.12) - v) / (abs(dl.y) > 1e-4 ? dl.y : 1e-4);
      float t3 = DER / dl.z, th = min(t1, min(t2, t3)), uz = length(vBk - cameraPosition), lod0 = log2(max(cPx * CEPHE_VT * 0.62, 0.6));
      vec3 hp = vec3(u, v, 0.0) + dl * th, ic;
      float ar = mod(kod, 16.0), on = floor(kod / 16.0), kay = max(4.8 - Wv, 0.0) * vToh;
      if (th == t3 || th == t1) { // arka ya da yan duvar: aynı raf resmi
        float x = th == t3 ? hp.x + kay : (dl.x > 0.0 ? 4.7 - hp.z : 0.1 + hp.z);
        ic = cVitrin(ar, vec2(x, hp.y), lod0 + log2(1.0 + th / uz)).rgb * (th == t3 ? 0.86 : 0.62);
      } else if (dl.y > 0.0) ic = vec3(0.86, 0.82, 0.74) * (0.4 + 1.7 * step(0.86, fract(hp.z / 0.8 + 0.3)) * step(0.12, fract(hp.x / 1.5)));
      else { // karo zemin: derz ve raftan düşen yumuşak yansıma
        vec2 k = abs(fract(vec2(hp.x, hp.z) / 0.6) - 0.5); ic = vec3(0.46, 0.44, 0.4) * (max(k.x, k.y) > 0.487 ? 0.72 : 1.0) * (0.6 + 0.4 * smoothstep(DER, 0.2, hp.z));
      }
      ic *= mix(0.62, 1.0, smoothstep(0.0, 2.3, hp.y)) * mix(1.0, 0.72, smoothstep(0.2, DER, hp.z)); // ışık tavandan gelir, içeri doğru azalır
      // cam önü malı: camın 0,38 m gerisindeki saydam düzlem; kapının önü boş
      vec2 q = vec2(u, v) + dl.xy / dl.z * 0.38; float xo = (vSag ? Wv - q.x : q.x) - kapi, en = Wv - kapi;
      if (xo > 0.0 && q.y > 0.19 && q.x > 0.0 && q.x < Wv) {
        float yer1 = max(4.8 - en, 0.0) * fract(vToh * 5.3); if (on == 1.0) yer1 = 0.04 + 0.92 * floor(vToh * 2.99); // manken ortadan kesilmesin
        vec4 m = cVitrin(16.0 + on, vec2(min(xo + yer1, 4.79), q.y - 0.17), lod0); ic = ic * (1.0 - m.a) + m.rgb * (0.82 + 0.3 * smoothstep(0.0, 1.4, q.y));
      }
      cR = vec3(0.02, 0.024, 0.028);
      float gol = smoothstep(0.02, 0.38, Hv - v);
      ic = ic * ic * 0.55 + ic * 0.42; // içeri dışarıdan loş: karşıtlık artar
      cEmis = ic * mix(0.66, mix(0.02, 1.35, acik), gece) * (0.63 + 0.37 * gol);
      cEmis += cGokYansi(V, cN, gece) * 0.8;
    }`;
// hücrenin rengi: p metre (sol alttan), l mip düzeyi; hücre kenarında komşuya taşmaz
const VITRIN_OKU = /* glsl */ `uniform sampler2D uVitrin;
vec4 cVitrin(float no, vec2 p, float l) {
  float d = 1.2 * exp2(clamp(l, 0.0, 5.0)); vec2 B = vec2(CEPHE_VH, CEPHE_VH * 0.5), k = clamp(p / vec2(4.8, 2.7) * B, vec2(d), B - d) / B;
  return textureLod(uVitrin, vec2((mod(no, 4.0) + k.x) * 0.25, 1.0 - (floor(no / 4.0) + 1.0 - k.y) * 0.125), l);
}
`;

// Köşe gölgelendiricisi: bina boyunca sabit kalan her şey (tohum, ton, gri sıva, solma, yarım sıva, subasman türü, damın pası) burada, köşe başına bir kez.
// vEvA: duvarda (ev mi, eskilik, gri sıva, tohum kayması) · sac damda (konut mu, pürüz, pas, farklı levha payı)
// vEvB: duvarda (yarım sıva payı; eksiyse tuğla, örgünün başladığı yükseklik, subasman −1 boyalı · 0 taş · 1 çimento, leke genliği)
const TEPE = /* glsl */ `
uniform sampler2D uCepheAtlas;
uniform sampler2D uCepheOn;
uniform float uCepheOnN;
varying vec4 vEvA;
varying vec4 vEvB;
${YUZ_BILGI}
vec2 cSH;
${SAKIN ? '#ifndef CEPHE_HIZ\nvarying vec2 vSH;\n#endif\n' : ''}float cLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// Ağrı'nın soluk ev boyaları, bina tohumuna göre yumuşak geçişli (dört yüz ayrı renge düşmesin): pembe, krem, açık sarı, yeşil, mavi
vec3 cBoya(float r) {
  vec3 b = mix(vec3(0.76, 0.56, 0.47), vec3(0.78, 0.66, 0.47), smoothstep(0.392, 0.41, r));
  b = mix(b, vec3(0.8, 0.67, 0.38), smoothstep(0.448, 0.468, r)); b = mix(b, vec3(0.49, 0.62, 0.43), smoothstep(0.502, 0.518, r));
  return mix(b, vec3(0.46, 0.61, 0.73), smoothstep(0.542, 0.558, r));
}
vec3 cTepe(vec3 p, vec3 nw, vec2 kod, vec3 c) {
  vEvA = vec4(0.0); vEvB = vec4(0.0, 0.0, 0.0, 0.75);
  float x = kod.x - 2.0, K = floor(x / 400.0), s = x - K * 400.0 - 50.0, tip = floor(kod.y / 10000.0), y = kod.y - tip * 10000.0, nB = floor(y / 100.0), h = y - nB * 100.0 - 10.0;
#ifdef CEPHE_HIZ
  vCt = vec4(0.0); vO0 = vec4(0.0); vO1 = vec4(0.0); vec4 hO0 = vec4(0.0), hO1 = vec4(0.0);
  if (kod.x > 1.5) {
    cSH = vec2(s, h); vCt = vec4(max(tip, 1.0), nB, -99.0, 0.0);
    if (K > 0.5 && (tip < 4.5 || tip > 14.5)) {
      hO0 = texture2D(uCepheOn, vec2((K * 2.0 + 0.5) / uCepheOnN, 0.5)); hO1 = texture2D(uCepheOn, vec2((K * 2.0 + 1.5) / uCepheOnN, 0.5));
      float fl = mod(hO1.z, 16.0);
      vCt.zw = vec2(mod(fl, 2.0) > 0.5 ? floor(nB / 2.0) : -99.0, 1.0 + floor(fl / 8.0) + 2.0 * mod(floor(fl / 2.0), 2.0));
      vO0 = vec4(max(hO0.x, 0.5), hO0.yzw);
      vO1 = vec4(max(hO1.x, 0.5), hO1.y, floor(hO1.z / 256.0) + (mod(floor(fl / 4.0), 2.0) > 0.5 ? 8.0 * floor(mod(hO1.z, 256.0) / 16.0) : 0.0), hO1.w);
    }
  }
#endif
  if (kod.x < 1.5 || (tip > 2.5 && tip < 3.5) || (tip > 5.5 && tip < 14.5)) return c;
  vec3 N = normalize(nw + vec3(1e-6, 0.0, 0.0));
  if (tip > 4.5 && tip < 5.5) { // sac dam. Kalıp ve resmî yapı h = 1, nB = 0 verir: temiz kalır
    if (h > 0.5 && nB < 0.5) return c;
    vec4 t = textureLod(uCepheAtlas, p.xz / 110.0, CEPHE_LOD);
    float eb = max(c.r, max(c.g, c.b)), boyali = smoothstep(0.15, 0.45, (eb - min(c.r, min(c.g, c.b))) / max(eb, 0.02));
    // boyanın güneşte solması (soluk, tebeşirimsi); mahyaya doğru biraz daha açık (h = saçaktan yukarı metre, nB = eğim boyu × 5)
    c = mix(c, vec3(cLum(c) * 1.35 + 0.05) * vec3(1.12, 0.98, 0.93), boyali * (${YENI ? '0.01 + 0.12' : '0.3 + 0.32'} * smoothstep(0.45, 0.75, t.b)));${YENI ? ' c = mix(c, c * 0.66 + 0.007, boyali);' : ''} // Doğubayazıt'ın sac çatıları bordo ve kırmızı, biraz tozlu (videolarda ekranda 170, 45, 60 dolayı)
    if (nB > 0.5) c = mix(c, vec3(cLum(c) * 1.15 + 0.03), ${YENI ? '0.09' : '0.22'} * clamp(h * 5.0 / nB, 0.0, 1.0));
    vEvA = vec4(1.0, mix(0.55, 0.8, max(boyali * 0.7, smoothstep(0.5, 0.75, t.b))), smoothstep(CEPHE_P, CEPHE_P + 0.075, t.r), 0.06 * smoothstep(0.7, 0.73, t.b));
    return c;
  }
  // Yaşanmışlık yalnız konutta: pencere ön ayarı konut üslubunda ya da konutun sağır yüzü (K = 0, nB > 0). Resmî yapı ve cami (stil 1, 2),
  // depo ve tarihî yapı (3), kalıp yapılar (zemin çizgisi 0,5 m) ve söve, silme gibi ekler (K = 0, nB = 0) temiz kalır.
  float P = 3.2, zY = 3.0; bool yan = true, dolu = false; // yan: sokağa bakmadığı kesin yüz (sağır ya da bina.js'in seyrek pencereli yan ve arka yüzü, PEN_SEYREK)
  if (K < 0.5) { if (nB < 0.5) return c; }
  else {
#ifdef CEPHE_HIZ
    vec4 o1 = hO1;
#else
    vec4 o1 = texture2D(uCepheOn, vec2((K * 2.0 + 1.5) / uCepheOnN, 0.5));
#endif
    if (o1.z > 255.5 || o1.y < 0.6) return c; // stil = o1.z / 256
#ifdef CEPHE_HIZ
    vec4 o0 = hO0;
#else
    vec4 o0 = texture2D(uCepheOn, vec2((K * 2.0 + 0.5) / uCepheOnN, 0.5));
#endif
    P = max(o0.x, 0.5); zY = o1.y; dolu = mod(floor(o1.z / 2.0), 4.0) > 0.5; // dükkân ya da balkon
    yan = mod(o1.z, 8.0) < 0.5 && abs(o0.y - 1.1) < 0.02 && (abs(o0.x - 4.2) < 0.02 || abs(o0.x - 5.2) < 0.02); // kapı, dükkân, balkon yok ve ölçü PEN_SEYREK (4,2 ya da 5,2 × 1,1)
  }
  // binanın tohumu: yüzün ortasından 5 m içerisi (dört yüzde de yaklaşık binanın ortası) → düşük sıklıklı üç sayı
  vec2 T = normalize(vec2(N.z, -N.x) + vec2(1e-5, 0.0));
  vec4 t = textureLod(uCepheAtlas, (p.xz - T * (s - nB * P * 0.5) - N.xz * 5.0) / 110.0, CEPHE_LOD);
  float yas = smoothstep(${YENI ? '0.555, 0.685' : '0.6, 0.7'}, t.b), gri = 0.0;
  if (tip < 1.5 || tip > 14.5) {
    float yL = cLum(c), eb = max(c.r, max(c.g, c.b)), dS = 1.0 - min(c.r, min(c.g, c.b)) / max(eb, 0.02);
    float solgun = (1.0 - smoothstep(0.15, 0.165, dS)) * smoothstep(0.13, 0.18, yL); // verisi gri ya da beyaz ev (koyu modern cephe değil). Geçiş dar: yarım karışım iki rengi griye söndürür
#ifdef CEPHE_RENK
    // altı ilçede: evin kendi rengi korunur ve biraz canlanır, aşırı canlıya tavan konur. Gri evler soluk bir renge boyanır, beyazlar kirli beyaz olur
    // (Tutak'ın renkleri ölçülü, Doğubayazıt'ın görünümü onaylı: dokunulmaz)
    c = max(mix(vec3(yL), c, 1.0 + 0.25 * (1.0 - smoothstep(0.3, 0.55, dS)) - 0.5 * max(0.0, dS - 0.64)), vec3(0.0));
    c = mix(c, mix(cBoya(t.r), vec3(0.74, 0.69, 0.6), smoothstep(0.5, 0.508, yL)) * (0.55 + 0.7 * yL), 0.85 * solgun);
#endif
    // boyasız gri çimento sıva: yan yüzlerin küçük bir payı, daha çok gri ve beyaz evde. Ön yüz yalnız verisi gri olan evin eskisinde; renkli ve beyaz evin ön yüzü hep boyalı
    gri = smoothstep(0.0, 0.006, t.r - mix(CEPHE_G2, CEPHE_G1, solgun)) * (yan ? 1.0 : dolu ? 0.0 : solgun * smoothstep(0.66, 0.67, t.b) * (1.0 - smoothstep(0.495, 0.515, yL)));
    c = mix(c, vec3(0.46, 0.425, 0.365) * (0.72 + 0.42 * t.b), gri);
    // binadan binaya küçük ton ve sıcaklık sapması; üst yarı güneşte solar: griye değil, kendi renginin açığına
    c *= (1.0 + (t.r - 0.48) * 0.55) * mix(vec3(1.02, 1.0, 0.955), vec3(0.985, 1.0, 1.03), smoothstep(0.42, 0.74, t.b));
    c = mix(c, mix(c, vec3(cLum(c)), 0.12) * 1.26 + 0.02, (0.22 + 0.32 * yas) * (0.65 + 0.35 * clamp(N.z * 0.8 + abs(N.x) * 0.35, 0.0, 1.0)) * clamp(h / 3.2, 0.0, 1.0));
    // yarım kalmış sıva (küçük bir pay): ya zemin katın üstü ya yan ve arka yüzün tamamı örgü
${YENI ? '    vec2 cHq = mod(floor((p.xz - T * (s - nB * P * 0.5) - N.xz * 5.0) / 31.0), 64.0); // tuğla mı briket mi: yerden, küçük tam sayılarla; dokudan okununca telefonda ve masaüstünde başka çıkıyordu\n' : ''}    float yarim = (1.0 - smoothstep(CEPHE_Y, CEPHE_Y + 0.004, t.r)) * ${YENI ? ILCE === 'taslicay' || ILCE === 'diyadin' || ILCE === 'patnos' || ILCE === 'eleskirt' ? '1.0' /* sokak kayıtlarında turuncu tuğla duvar yok, briket */ : '(mod(dot(cHq, vec2(17.0, 29.0)) + cHq.x * cHq.y * 3.0, 13.0) < 3.5 ? -1.0 : 1.0)' : '(t.g < 0.85 ? -1.0 : 1.0)'};
    float etek = smoothstep(CEPHE_E, CEPHE_E + 0.005, t.b), alt = smoothstep(CEPHE_S, CEPHE_S + 0.005, t.b) * (1.0 - etek) - etek; if (gri > 0.5) alt = abs(alt); // boyasız yüzde boyalı etek olmaz: çimento
    vEvB = vec4(yarim, t.b < 0.6 ? max(zY, 2.6) : (yan ? -20.0 : 99.0), alt, ${YENI ? '1.0 + 0.7 * yas' : '0.7 + 0.65 * yas'});
  } else {
#ifdef CEPHE_RENK
    // briket: çoğu sıcak, topraklı gri; verideki en sıcak tonlu olanlar (dörtte biri) badanalı: krem, açık sarı, soluk pembe
    float bd = 0.8 * smoothstep(0.22, 0.25, 1.0 - c.b / max(c.r, 0.02));
    c = mix(c * mix(vec3(1.14, 1.05, 0.9), vec3(1.04, 1.02, 0.97), smoothstep(0.42, 0.74, t.b)), cBoya(min(t.r, 0.49)) * (0.5 + 0.8 * cLum(c)), bd);
#endif
    c *= 1.0 + (t.r - 0.48) * 0.8; // binadan binaya ton
  }
  vEvA = vec4(1.0, yas, gri, t.b * 7.0 + t.r * 11.0);
  return c;
}
// tepe sonu
`;

// renk dönüşümü: bu sabitler doğrusal (linear) uzayda
// CEPHE_DELIKSIZ (telefon): korkuluk üçgenleri ayrı ağdadır (cepheDelikAyir), bu programda discard yoktur. Bir programda discard geçmesi bile telefonun ekran
// kartında (Adreno) derinliğe erken yazmayı ve düşük çözünürlüklü derinlik elemesini (LRZ) kapatır: öndeki binanın arkasında kalan binalar ve arazi de gölgelenir.
// CEPHE_DELIK: o ayrı ağın küçük programı, yalnız çubuklar.
const RENK_KODU = /* glsl */ `
float cRough = -1.0, cMetal = 0.0, cYuk = 0.0, cBumpK = 0.0, cCam = 0.0;
${SAKIN ? 'vec2 cGr = vec2(0.0); // derz eğimi\n' : ''}#ifndef CEPHE_MOBIL
vec3 cDx = dFdx(vViewPosition), cDy = dFdy(vViewPosition);
#endif
vec3 cEmis = vec3(0.0);
#ifdef USE_MAP
vec2 cU = vMapUv;
#else
vec2 cU = vec2(0.0);
#endif
#ifdef CEPHE_DELIK
if (CEPHE_ICI) {
  float cPx = length(fwidth(vViewPosition)), u = vCep.x, v = vCep.y, Hk = max(vCep.w, 0.3);
  bool dolu = v > Hk - 0.045 || v < 0.04 || abs(v - Hk * 0.5) < 0.012 || abs(fract(u / 0.12) - 0.5) * 0.12 < 0.009;
  if (cPx > 0.06) dolu = mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 4.0) < 1.0; // aşağıdaki korkuluk kolunun aynısı
  if (!dolu) discard;
  cRough = 0.5; cMetal = 0.45;
  diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));
}
#else
if (CEPHE_ICI) {
#ifdef CEPHE_HIZ
  float cS = vMapUv.x, cH = vMapUv.y, cTip = vCt.x, cNB = vCt.y, cK = vCt.w; // cK: ön ayar var mı (> 0,5) ve kipi
#else
  float cxx = cU.x - 2.0, cK = floor(cxx / 400.0), cS = cxx - cK * 400.0 - 50.0;
  float cTip = floor(cU.y / 10000.0), cyy = cU.y - cTip * 10000.0, cNB = floor(cyy / 100.0), cH = cyy - cNB * 100.0 - 10.0;${SAKIN ? ' cS = vSH.x; cH = vSH.y;' : ''}
#endif
  vec3 cN = vBkN; // köşede birim boyda, yüz düz
#ifdef CEPHE_MOBIL
  float cPx = length(fwidth(vViewPosition));
#else
  float cPx = length(abs(cDx) + abs(cDy));
#endif
  // görüş uzayı: dünya konumu (binlerce metre) float32'de kaba, titriyordu
  float cYakin = 1.0 - smoothstep(0.012, 0.05, cPx);
${SAKIN ? '  float cYakD = 1.0 - smoothstep(0.003, 0.009, cPx), cHe = max(0.012, 1.6 * cPx); // derzin kabartması ~7 m, rengi ~40 m; eni en az 1,6 piksel\n' : ''}  vec3 cR = diffuseColor.rgb;
  vec2 cW = vec2(cS, cH);
  float grain = 0.5, blot = 0.5, orta = 0.5${YENI ? ', akS = 1.0, akC = 1.0' : ''};
  if (cTip < 4.5 || (cTip > 5.5 && cTip < 10.5) || cTip > 12.5) { grain = texture2D(uCepheAtlas, cW / 1.3).r; vec4 q = texture2D(uCepheAtlas, cW / vec2(7.3, ${YENI ? '-5.9' : '5.9'}) + 0.37); blot = q.b; orta = q.r;${YENI ? ' akS = q.g; akC = q.a;' : ''} } // sac dam, korkuluk ve vitrin kullanmaz
  bool duvar = cTip < 4.5 || cTip > 14.5;
  if (duvar) {
    float ev = vEvA.x, yas = vEvA.y, gri = vEvA.z, ham = 0.0; // ham: örgüsü görünen (sıvasız) yer
#ifndef CEPHE_HIZ
    vec4 o0 = vec4(0.0), o1 = vec4(0.0); if (cK > 0.5) { o0 = cOn(cK, 0.0); o1 = cOn(cK, 1.0); } // pencere ön ayarı
#endif
    if (cTip < 1.5 || cTip > 14.5) { // sıva
${YENI ? '      float acik = smoothstep(0.36, 0.56, dot(cR, vec3(0.2126, 0.7152, 0.0722))), cEb = max(cR.r, max(cR.g, cR.b)); // beyaz ve açık duvarda leke yarı yarıya, mavisiz: yakından bulut gibi duruyordu\n      cR.b = mix(cR.b, min(cR.b, cR.g * 0.955), acik * (1.0 - smoothstep(0.14, 0.24, 1.0 - min(cR.r, min(cR.g, cR.b)) / max(cEb, 0.02))));\n' : ''}      vec3 cB = cR; // kirden önceki boya: etek buradan
      // Zemine yakın sıva daha mat ve kirli. Eşik yerel kotu izler, tekrarlı yatay bir bant bırakmaz.
      cR *= 1.0 - (1.0 - smoothstep(0.0, 0.72, cH + (orta - 0.5) * 0.53)) * vec3(0.21, 0.24, 0.27);
      cR *= (${YENI ? '0.76 + 0.42 * grain' : '0.85 + 0.25 * grain'}) * (1.0 + (0.43 * blot - 0.205 + 0.24 * (orta - 0.5)) * vEvB.w${YENI ? ' * (1.0 - 0.5 * acik)' : ''});
      if (blot > 0.589) cR *= 1.0 - ${YENI ? 'mix(vec3(0.07, 0.1, 0.155), vec3(0.036, 0.042, 0.05), acik)' : 'vec3(0.048, 0.072, 0.12)'} * min(blot * 3.4 - 2.0, 1.0);
${YENI ? '#ifdef CEPHE_MOBIL\n      cR *= 1.0 - vec3(0.86, 1.0, 1.14) * (ev * (1.0 - akS) * (0.2 + 0.32 * yas));\n#endif\n' : ''}      cRough = 0.93;
${YENI ? `      if (cEb < 0.06 && cPx < 0.07) { // koyu boyalı cephe karo kaplıdır: 60 × 45 cm karo, tonu taştan taşa oynar, derzi koyu, yüzü az parlak
        vec2 kP = vec2(cS / 0.6, cH / 0.45), kF = abs(fract(kP) - 0.5) * vec2(0.6, 0.45), kW = vec2(0.3, 0.225) - kF; float kE = max(0.006, 0.7 * cPx), kS = 1.0 - smoothstep(0.03, 0.07, cPx), kT = cHs(floor(kP));
        cR = mix(cR, cR * (1.05 + 0.75 * kT) + 0.003, kS); cR *= 1.0 - 0.62 * kS * min(1.0, 0.9 * 0.012 / kE + 0.25) * (1.0 - smoothstep(kE * 0.5, kE * 1.2, min(kW.x, kW.y))); cRough = mix(0.93, 0.5 + 0.12 * kT, kS); }
` : ''}#ifndef CEPHE_MOBIL
      cYuk = grain * 0.3; cBumpK = (0.014 + 0.012 * yas) * cYakin;
      if (cYakin > 0.0) { // ince çatlak ve gri sıvada mala izi: yalnız yakında
        float crack = textureLod(uCepheAtlas, cW / 3.2 + 0.71, cDuzey(cPx, 3.2)).a;
        cR *= (1.0 - (1.0 - crack) * mix(0.4, 0.1 + 0.55 * yas, ev) * cYakin) * (1.0 + gri * (orta - 0.5) * 0.3 * cYakin);
      }
#endif
      if (ev > 0.5) {
        float ayr = clamp(2.17 - cPx * 16.7, 0.0, 1.0); // yama ve akıntı ~50 m'den sonra söner, ~90 m'den sonra hesaplanmaz
        if (ayr > 0.0) {
${YENI ? `          cR *= 1.0 - (1.0 - akC) * ayr * (0.5 + 0.6 * yas); // uzun kılcal çatlak (leke okumasının boş kanalı)
#ifdef CEPHE_MOBIL
#ifdef CEPHE_HIZ
          float kA = cK > 0.5 ? vO1.x : 3.0, kZ = cK > 0.5 ? vO1.y : 0.0, kD = cH < kZ ? kZ - cH : kA - mod(cH - kZ, kA);
          if (kD < 2.2) cR *= 1.0 - vec3(0.86, 1.0, 1.14) * ayr * (1.0 - akS) * (0.18 + 0.3 * yas) * smoothstep(0.0, 0.14, kD) * (1.0 - smoothstep(0.3, 2.2, kD)); // kat çizgisinden aşağı yağmur izi
          if (kD < 0.45 && cNB > 0.5) cR *= 1.0 - vec3(0.86, 1.0, 1.14) * (ayr * (0.06 + 0.13 * yas) * (0.5 + orta) * (1.0 - smoothstep(0.06, 0.45, kD)));
#else
          float kD = 9.0;
#endif
#endif
` : ''}          // yama ve rötuş: hücre başına en çok bir, kenarı düzensiz; bakımlı evde seyrek. Tek tük eski evde sıva dökülmüş, örgü görünür
          vec2 yq = cW / vec2(2.9, 2.3) + vec2(vEvA.w, vEvA.w * 0.7), yi = floor(yq);
          float yh = cHs(yi + 7.0);
          if (yh < ${YENI ? '0.1 + 0.26 * yas' : '0.05 + 0.2 * yas'}) {
            float y2 = fract(yh * 173.0); vec2 yd = (abs(yq - yi - vec2(0.44 + 0.12 * y2, 0.5)) - vec2(0.12 + 0.2 * y2, 0.1 + 0.2 * fract(y2 * 13.7))) * vec2(2.9, 2.3);
            float kenar = max(yd.x, yd.y) + (blot - 0.5) * 0.9 + (orta - 0.5) * 0.5 + (grain - 0.5) * 0.2, yama = ayr * (1.0 - smoothstep(-0.02, 0.03 + cPx, kenar));
            if (yh < ${YENI ? '0.012 + 0.06 * yas' : '0.03 * yas'}) ham = yama; else cR = mix(cR, y2 < 0.3 ? vec3(0.43, 0.395, 0.335) : cR * (y2 < 0.65 ? vec3(0.89, 0.875, 0.86) : vec3(1.16, 1.15, 1.13)), yama * (y2 < 0.3 ? 0.4 : 0.85)${YENI ? ' * (1.0 - 0.5 * acik)' : ''}); // çimento yama ya da aynı boyanın koyusu, açığı
          }
#ifndef CEPHE_MOBIL
          // yağmur izi: kör yüzde duvar boyunca, pencereli yüzde kat çizgisinin altında
          float kD = cK > 0.5 ? (cH < o1.y ? o1.y - cH : o1.x - mod(cH - o1.y, max(o1.x, 0.5))) : fract(cH / 5.3) * 5.3;
          if (kD < 2.6) cR *= 1.0 - vec3(0.86, 1.0, 1.14) * ayr * (1.0 - textureLod(uCepheAtlas, vec2(cS / 3.4 + vEvA.w, kD / 3.1), cDuzey(cPx, 3.4)).g) * (${YENI ? '0.2 + 0.34 * yas + 0.18 * gri' : '0.1 + 0.28 * yas + 0.16 * gri'}) * smoothstep(0.0, 0.14, kD) * (1.0 - smoothstep(0.3, 2.6, kD));
${YENI ? '          if (kD < 0.45) cR *= 1.0 - vec3(0.86, 1.0, 1.14) * (ayr * (0.05 + 0.13 * yas) * (0.5 + orta) * (1.0 - smoothstep(0.06, 0.45, kD))); // kat çizgisinin ve saçağın altı kirli\n' : ''}#endif
${YENI ? `          if (cK > 0.5 && kD < 0.6 && cH > 2.0) { // döşeme hizasında derz ve duvara tutturulmuş kablo: evden eve biri, öbürü ya da ikisi
            float jt = fract(vEvA.w * 3.7), ince = ayr * min(1.0, 0.02 / max(cPx, 0.001));
            if (jt < 0.65) cR *= 1.0 - 0.42 * ince * (1.0 - smoothstep(0.004, 0.01 + cPx, abs(kD - 0.13 - (orta - 0.5) * 0.05)));
            if (jt > 0.4) { float ky = kD - 0.3 - 0.05 * abs(sin(cS * 1.3 + vEvA.w)) - 0.02 * sin(cS * 0.43); cR = mix(cR, vec3(0.075, 0.072, 0.068), 0.8 * ince * (1.0 - smoothstep(0.007, 0.011 + cPx, abs(ky)))); }
          }
` : ''}        }
        if (cH < 1.6) { // yerden sıçrayan toprak ve nem: subasmanın üstünde 0,4–0,7 m; eskide daha yüksek, nem çizgisinin ucu ağarık
          float spl = 1.0 - smoothstep(0.25, 0.75 + 0.4 * orta + 0.25 * yas, cH - (blot - 0.5) * 0.4);
          cR *= 1.0 - vec3(0.4, 0.47, 0.55) * (spl * (0.5 + 0.33 * yas) * (0.6 + 0.4 * grain));
          cR = mix(cR, vec3(0.34, 0.265, 0.175), spl * spl * 0.27);
          if (yas > 0.02) {
            float nU = 0.35 + 0.7 * orta + 0.5 * blot, nem = smoothstep(nU - 0.1, nU, cH);
            cR = mix(cR * (1.0 - 0.15 * yas * (1.0 - nem)), vec3(0.6, 0.58, 0.53), 0.22 * yas * nem * (1.0 - smoothstep(nU, nU + 0.07, cH)));
          }
        }
        if (vEvB.x != 0.0) ham = max(ham, abs(vEvB.x) * smoothstep(-0.02, 0.04 + cPx, cH - vEvB.y + (blot - 0.5) * 0.5 + (grain - 0.5) * 0.2));
        if (ham > 0.004) {
          bool tugla = vEvB.x < 0.0; vec2 og = cOrgu(cW, tugla ? vec2(0.2, 0.19) : vec2(0.4, 0.2), cPx);
          vec3 oR = (tugla ? ${YENI ? 'vec3(0.36, 0.178, 0.11)' : 'vec3(0.4, 0.175, 0.095)'} : vec3(0.31, 0.295, 0.265)) * ((0.87 + 0.26 * og.y) * (0.82 + 0.3 * grain) * (0.88 + 0.24 * blot));
${YENI ? `          if (vEvB.x != 0.0) { // sıvasız yüzde betonarme karkas: kat döşemesi ve kolonlar (büyük yüz düz levha gibi duruyordu)
#ifdef CEPHE_HIZ
            vec2 kO = cK > 0.5 ? vO1.xy : vec2(3.0, 0.0);
#else
            vec2 kO = cK > 0.5 ? o1.xy : vec2(3.0, 0.0);
#endif
            float kh = max(kO.x, 2.4), kk = 1.0 - smoothstep(-0.006 - 0.5 * cPx, 0.006 + 0.5 * cPx, min(abs(mod(cH - kO.y + 0.12 + 0.5 * kh, kh) - 0.5 * kh) - 0.15, abs(mod(cS + 2.3, 4.6) - 2.3) - 0.16));
            oR = mix(oR, vec3(0.35, 0.335, 0.3) * (0.8 + 0.4 * grain), kk); og.x *= 1.0 - kk;
          }
` : ''}          cR = mix(cR, mix(oR, vec3(0.34, 0.32, 0.285), og.x * 0.75) * (0.75 + 0.25 * smoothstep(0.2, 0.9, cH)), ham); ${SAKIN ? 'cYuk = mix(cYuk, -0.4, ham); if (cYakD > 0.0) { vec2 ob = tugla ? vec2(0.2, 0.19) : vec2(0.4, 0.2); float os = floor((cW.y + 2.0) / ob.y); cGr = cEgim(vec2(fract((cW.x + mod(os, 2.0) * ob.x * 0.5) / ob.x), fract((cW.y + 2.0) / ob.y)), ob, cHe * 1.6, 0.005 * cYakD * ham); }' : 'cYuk = mix(cYuk, -og.x * 0.5, ham); cBumpK = mix(cBumpK, 0.03 * cYakin, ham);'}
        }
      } else {
        float spl = (1.0 - smoothstep(0.0, 1.0, cH)) * (0.5 + 0.5 * grain);
        cR = mix(cR, cR * vec3(0.58, 0.51, 0.43), spl * 0.6);
      }
      // subasman: iri taş sıra, düz çimento ya da boyalı etek (bina tohumundan); yokuşta taş 0,6 m iner, altı çimento sıva
      if (cH < 0.8) if (cH < (vEvB.z < -0.5 ? 0.8 : 0.45) && ham < 0.5) {
        if (vEvB.z < -0.5 && cH > -0.65) { // evin renginin koyusu; beyaza yakın evde kiremit, kahve, petrol ya da yeşil. Dibi tozlu
          float eB = max(cB.r, max(cB.g, cB.b)); vec3 kB = cB * cB / max(eB, 0.02);
          cR = eB < 0.3 || eB - min(cB.r, min(cB.g, cB.b)) > 0.08 ? mix(kB, vec3(dot(kB, vec3(0.2126, 0.7152, 0.0722))), 0.32) * 0.56 + cB * 0.05 : cPalet(fract(vEvA.w * 1.7), vec3(0.27, 0.1, 0.07), vec3(0.22, 0.145, 0.09), vec3(0.1, 0.165, 0.22), vec3(0.11, 0.18, 0.12));
          cR = mix(cR * (0.86 + 0.28 * blot), vec3(0.34, 0.265, 0.175), 0.45 * (1.0 - smoothstep(-0.1, 0.45 + 0.3 * (orta - 0.5), cH))); if (cH > 0.78) cR *= 0.85; cRough = 0.7;
        }
        else if (vEvB.z > 0.5 || cH < -0.65) { cR = vec3(0.235, 0.225, 0.205) * (0.75 + 0.35 * grain) * (0.8 + 0.4 * blot); if (cH > 0.42) cR *= 0.8; cRough = 0.95; }
        else {
        float sra = floor((cH + 2.0) / 0.22), sx = cS + sra * 0.37, bi = floor(sx / 0.55);
        float fx = fract(sx / 0.55), fy = fract((cH + 2.0) / 0.22);
${SAKIN ? '        float de = min(min(fx, 1.0 - fx) * 0.55, min(fy, 1.0 - fy) * 0.22), harc = (1.0 - smoothstep(cHe * 0.33, cHe, de)) * min(1.0, 0.0192 / cHe);\n' : '        float harc = 1.0 - smoothstep(0.004, 0.012, min(min(fx, 1.0 - fx) * 0.55, min(fy, 1.0 - fy) * 0.22));\n'}        float ton = cHs(vec2(bi, sra));
        vec3 tas = vec3(0.16, 0.15, 0.14) * (0.65 + 0.7 * ton) * (0.85 + 0.3 * grain);
        cR = mix(tas, vec3(0.3, 0.29, 0.27), harc * cYakin);
        if (cH > 0.42) cR *= 0.7;
        ${SAKIN ? 'cYuk = 0.0; cBumpK = 0.0; cGr = cEgim(vec2(fx, fy), vec2(0.55, 0.22), cHe * 1.6, (0.005 + 0.003 * ton) * cYakD);' : 'cYuk = ton * 0.3 - harc * 0.5; cBumpK = 0.05 * cYakin;'} cRough = 0.85;
        }
      }
    } else if (cTip < 2.5 || cTip > 3.5) { // briket (sıvasız ya da bitmemiş kat)
      float sra = floor((cH + 2.0) / 0.2), bx = cS + mod(sra, 2.0) * 0.2, bi = floor(bx / 0.4);
      float fx = fract(bx / 0.4), fy = fract((cH + 2.0) / 0.2);
${SAKIN ? '      float de = min(min(fx, 1.0 - fx) * 0.4, min(fy, 1.0 - fy) * 0.2), harc = (1.0 - smoothstep(cHe * 0.33, cHe, de)) * min(1.0, 0.0192 / cHe) * (1.0 - smoothstep(0.02, 0.06, cPx));\n' : '      float harc = (1.0 - smoothstep(0.004, 0.012, min(min(fx, 1.0 - fx) * 0.4, min(fy, 1.0 - fy) * 0.2))) * (1.0 - smoothstep(0.02, 0.06, cPx));\n'}      float ton = 0.86 + 0.28 * cHs(vec2(bi, sra));
      cR *= ton * (0.82 + 0.3 * grain) * (0.9 + 0.2 * blot);
      cR = mix(cR, cR * 0.6, harc);
      cR = mix(cR, vec3(0.47, 0.455, 0.42), ev * smoothstep(0.6, 0.85, blot) * 0.22); // tuz ağarması
      float spl = (1.0 - smoothstep(0.0, 0.8, cH));
      cR = mix(cR, cR * vec3(0.62, 0.55, 0.47), spl * 0.5);
      ${SAKIN ? 'cGr = cEgim(vec2(fx, fy), vec2(0.4, 0.2), cHe * 1.6, 0.0045 * cYakD);' : 'cYuk = -harc * 0.7; cBumpK = 0.035 * cYakin;'} cRough = 0.96;
    } else { // kesme taş (tarihî yapı)
      float sra = floor((cH + 2.0) / 0.36), sx = cS + cHs(vec2(sra, 3.1)) * 0.9, bw = 0.55 + 0.35 * cHs(vec2(sra, 1.7)), bi = floor(sx / bw);
      float fx = fract(sx / bw), fy = fract((cH + 2.0) / 0.36);
${SAKIN ? '      float de = min(min(fx, 1.0 - fx) * bw, min(fy, 1.0 - fy) * 0.36), harc = (1.0 - smoothstep(cHe * 0.38, cHe * 1.1, de)) * min(1.0, 0.0192 / cHe);\n' : '      float harc = 1.0 - smoothstep(0.005, 0.014, min(min(fx, 1.0 - fx) * bw, min(fy, 1.0 - fy) * 0.36));\n'}      float ton = cHs(vec2(bi, sra));
      cR *= (0.8 + 0.35 * ton) * (0.85 + 0.25 * grain) * (0.88 + 0.2 * blot);
      cR = mix(cR, cR * 0.7, harc * cYakin);
      ${SAKIN ? 'cGr = cEgim(vec2(fx, fy), vec2(bw, 0.36), cHe * 1.6, (0.005 + 0.003 * ton) * cYakD);' : 'cYuk = ton * 0.4 - harc * 0.6; cBumpK = 0.06 * cYakin;'} cRough = 0.9;
    }
    // soba borusu isi (yerel çıkartma)
    if (cTip > 14.5 && vCep.w > 0.01) {
      float u = vCep.x / max(vCep.z, 0.01) - 0.5, v = vCep.y / vCep.w;
      float m = exp(-u * u * 10.0) * smoothstep(0.0, 0.15, v) * (1.0 - v) * (0.7 + 0.3 * grain);
#ifndef CEPHE_DELIKSIZ
      if (cK < 0.5 && m < 0.06) discard; // çıkartma duvarın tonunu bilmiyor: isin dışı çizilmez
#endif
      cR *= 1.0 - 0.8 * m;
    }
    // ----- boyalı pencereler -----
    if (cK > 0.5) {
#ifdef CEPHE_HIZ
      float P = vO0.x, Wn = vO0.y, Hn = vO0.z, Alt = vO0.w, katY = vO1.x, zY = vO1.y, cerP = vO1.w;
      float bAr = floor(vO1.z / 8.0), stil = vO1.z - bAr * 8.0, fDuk = cK - 2.0, fBal = bAr, fPenYok = 1.0 - mod(cK, 2.0);
#else
      float P = max(o0.x, 0.5), Wn = o0.y, Hn = o0.z, Alt = o0.w, katY = max(o1.x, 0.5), zY = o1.y, cerP = o1.w;
      float stil = floor(o1.z / 256.0), bAr = floor(mod(o1.z, 256.0) / 16.0), fl = mod(o1.z, 16.0);
      float fKapi = mod(fl, 2.0), fDuk = mod(floor(fl / 2.0), 2.0), fBal = mod(floor(fl / 4.0), 2.0), fPenYok = mod(floor(fl / 8.0), 2.0);
#endif
      float f = cH < zY ? 0.0 : 1.0 + floor((cH - zY) / katY);
      float yT = f < 0.5 ? 0.0 : zY + (f - 1.0) * katY, fH = f < 0.5 ? zY : katY;
      float wi = floor(cS / P), sc = (wi + 0.5) * P;
      bool var = wi > -0.5 && wi < cNB - 0.5 && cH > -0.05;
#ifdef CEPHE_HIZ
      bool kapi = f < 0.5 && abs(wi - vCt.z) < 0.5;
#else
      bool kapi = fKapi > 0.5 && f < 0.5 && abs(wi - floor(cNB / 2.0)) < 0.5;
#endif
      float y0 = yT + Alt, y1 = min(yT + Alt + Hn, yT + fH - 0.2), w = Wn;
      if (kapi) { y0 = yT; y1 = yT + min(2.2, fH - 0.3); w = 1.1; }
      else if (fPenYok > 0.5) var = false;
      bool dukBand = fDuk > 0.5 && f < 0.5;
      if (dukBand) var = false;
      bool balkonK = fBal > 0.5 && f > 0.5 && mod(wi, max(bAr, 1.0)) < 0.5 && !kapi;
      if (balkonK) y0 = yT + 0.05;
      bool bos = cTip > 3.5 && cTip < 4.5;
      float lx = cS - sc, ly = cH - y0, oh = y1 - y0, hw = w * 0.5;
      if (var && oh > 0.2) {
        bool penc = !kapi && !bos;
        // Söve kenarlarında ve çıkmanın altında yumuşak temas gölgesi.
        if (stil < 0.5 && !bos) {
          vec2 dis = max(vec2(abs(lx) - hw, abs(ly - oh * 0.5) - oh * 0.5), 0.0);
          // sıvasız duvarda pencere çevresi çimentoyla çevrilir (evlerin bir bölümünde)
          bool orgu = cTip > 1.5 && cTip < 4.5;
          if (ev > 0.5 && (ham > 0.01 || orgu) && fract(vEvA.w) < 0.6) cR = mix(cR, vec3(0.37, 0.35, 0.315) * (0.85 + 0.3 * grain), (orgu ? 0.85 : 0.85 * ham) * (1.0 - smoothstep(0.1, 0.12 + cPx, max(dis.x, dis.y) + (grain - 0.5) * 0.08)));
          float temas = 1.0 - smoothstep(0.02, 0.28, max(dis.x, dis.y));
          cR *= 1.0 - 0.34 * temas;
          if (balkonK) cR *= 0.75 + 0.25 * smoothstep(0.0, 0.55, fH - (cH - yT));
          if (kapi) cR *= 1.0 - 0.32 * (1.0 - smoothstep(0.0, 0.48, abs(ly - oh))) * (1.0 - smoothstep(hw + 0.1, hw + 0.75, abs(lx)));
        }
        // denizlik, panjur kutusu, akıntı ve pencerenin kendisi bu dikdörtgenin dışına taşmaz: duvarın geri kalanı pencere sayılarını (tohum, çerçeve rengi) hiç hesaplamaz
        if (abs(lx) < hw + 0.14 && ly > -1.9 && ly < oh + 0.2) {
        vec3 cT = normalize(vec3(cN.z, 0.0, -cN.x) + vec3(1e-5, 0.0, 0.0)), merkez = vBk - cT * lx - vec3(0.0, ly - oh * 0.5, 0.0);
        float r1 = cHs3(floor(merkez * 2.0 + 0.5)), r2 = fract(r1 * 7.31 + 0.13), r3 = fract(r1 * 13.7 + 0.51), r4 = fract(r1 * 3.17 + 0.77);
        vec3 cerc = vec3(floor(cerP / 65536.0), mod(floor(cerP / 256.0), 256.0), mod(cerP, 256.0)) / 255.0;
        // denizlik (boyalı; yakında geometri üstünü örter), altında gölge; panjur kutusu; akıntılar
        if (penc && !balkonK && abs(lx) < hw + 0.1 && ly < 0.0 && ly > -0.055) { cR = vec3(0.7, 0.68, 0.64) * (0.9 + 0.1 * grain); cRough = 0.35; cBumpK = 0.0; }
        else if (penc && !balkonK && abs(lx) < hw + 0.1 && ly <= -0.055 && ly > -0.1) cR *= 0.7;
        if (penc && stil < 0.5 && abs(lx) < hw + 0.03 && ly > oh && ly < oh + 0.2) { cR = cerc * (ly < oh + 0.025 ? 0.62 : 0.92); cRough = 0.45; cBumpK = 0.0; }
        if (penc && !balkonK && cTip < 1.5 && abs(lx) < hw + 0.14 && ly < -0.1 && ly > -1.9) {
          float yay = (1.0 - smoothstep(0.0, 1.8, -ly - 0.1)) * (1.0 - smoothstep(hw, hw + 0.14, abs(lx)));
          float ak = textureLod(uCepheAtlas, vec2(lx / 2.6 + r2, (-ly - 0.1) / 3.0 + r3 * 0.4), cDuzey(cPx, 2.6)).g;
          cR *= 1.0 - (1.0 - ak) * yay * (0.35 + 0.65 * r4) * mix(0.9, 0.62 + 0.33 * yas, ev) * vec3(0.9, 1.0, 1.1);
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
              // Çerçeve duvarın içine gömülür, iç kenarı gün ışığını alır.
              cR = cerc * (0.61 + 0.31 * smoothstep(0.0, fw, ke));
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
                // Pencere başına sabit ışık şiddeti. Üstte lamba, alt kenarda denizlik gölgesi.
                float duzey = mix(0.15, mix(0.012, (0.8 + 0.63 * r4) * (0.77 + 0.46 * q.y / oh), yanik), gece);
                icR *= duzey;
                icR = mix(icR, icR * isik * 1.2, gece * yanik);
                // Camın ardında tül ve iki kanat. Bakış kayınca kumaş çerçeveye göre yer değiştirir.
                // Uzaktan kıvrım aralığı bir piksele düşünce çizgiler ortalamaya karışır.
                float py = q.y / oh, px = q.x + dl.x * min(tg, 0.24) * 0.55;
                float buk = (py - 0.42) * (py - 0.42);
                float ac = abs(px + (r4 - 0.5) * w * 0.16) - buk * (0.08 + 0.17 * r2);
                float tul = (stil < 0.5 && r2 > 0.22) ? 0.32 + 0.54 * r4 : 0.0;
                float kiv = 0.74 + 0.26 * sin(ac * (31.0 + 12.0 * r4) + 6.0 * r3) * (1.0 - smoothstep(0.022, 0.087, cPx));
                float pg = (stil < 0.5 && r3 > 0.22) ? w * (0.11 + 0.32 * r2) : 0.0;
                bool perde = ac > hw - fw - pg;
                vec3 camR = vec3(0.016, 0.02, 0.024);
                if (perde && pg > 0.0) {
                  vec3 pr = cPalet(r4, vec3(0.45, 0.12, 0.1), vec3(0.5, 0.42, 0.25), vec3(0.18, 0.25, 0.4), vec3(0.42, 0.38, 0.33));
                  cR = pr * (0.56 * kiv);
                  cEmis = pr * isik * (0.14 + 0.44 * kiv) * gece * yanik;
                } else {
                  cR = mix(camR, vec3(0.47, 0.455, 0.42) * kiv, tul * 0.82);
                  cEmis = icR * (1.0 - tul * 0.7) + isik * tul * 0.61 * kiv * gece * yanik;
                }
                // üst iç yanak gölgesi (camın üst kenarı) ve gök yansıması
                float gl = 0.5 * smoothstep(oh - 0.32, oh - 0.02, q.y) + 0.25 * (1.0 - smoothstep(fw, 0.16, ke));
                cR *= 1.0 - gl; cEmis *= 1.0 - gl * 0.5;
                cEmis += cGokYansi(V, cN, gece) * (1.0 - gl);
              }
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
          if (pf > 0.15 && pf < 3.85) { ${ILCE === 'diyadin' || ILCE === 'patnos' || ILCE === 'eleskirt' ? `float dn = floor(cS / 4.0), dk = fract(dn * 0.618 + floor(vBk.x / 40.0) * 0.27); // telefonda yakın köşede de görünür: cam göğü yansıtıp düz beyaz duruyordu; üçte biri inik kepenk, öbürü koyu cam ve raf
              float yum = 1.0 - smoothstep(0.02, 0.06, cPx);
              if (dk < 0.36) cR = mix(vec3(0.26, 0.27, 0.28), vec3(0.34, 0.33, 0.31), fract(dn * 0.37)) * (1.0 - 0.22 * yum * step(0.62, fract(cH / 0.13)));
              else { float raf = step(0.12, fract(cH / 0.46)), kutu = 0.5 + 0.5 * cHs(floor(vec2(cS / 0.17, cH / 0.46)) + dn), dkm = step(0.05, fract((pf - 0.15) / 1.2333));
                cR = mix(vec3(0.028, 0.03, 0.033), mix(${ILCE === 'patnos' || ILCE === 'eleskirt' ? `mix(vec3(0.034, 0.041, 0.05), cPalet(cHs(floor(vec2((pf - 0.15) / 1.2333, cH / 0.92)) + dn * 3.0), vec3(0.1, 0.05, 0.035), vec3(0.05, 0.07, 0.1), vec3(0.11, 0.095, 0.07), vec3(0.055, 0.08, 0.055)), 0.7 * step(0.1, fract(cH / 0.92)) * step(cH, 2.1))` : 'vec3(0.075, 0.062, 0.048)'}, mix(vec3(0.115, 0.07, 0.045), vec3(0.075, 0.085, 0.09), fract(kutu * 7.3)), 0.5 * raf * yum * smoothstep(0.55, 0.95, kutu)), dkm); cCam = 0.22 * dkm; cEmis = cR * vec3(1.0, 0.78, 0.5) * (0.25 + 0.75 * step(0.55, fract(dn * 0.37 + 0.2)) * uGeceK); }` : `cR = vec3(0.03, 0.035, 0.04); cCam = 1.0; cEmis = vec3(0.32, 0.3, 0.27) * mix(0.6, 1.6 * step(fract(floor(cS / 4.0) * 0.37), 0.6), uGeceK);`} }
        } else if (yy < ust + 0.2) cR = vec3(0.45, 0.47, 0.48);
        else { float tr = fract(floor(cS / 6.0) * 0.618); cR = cPalet(tr, vec3(0.35, 0.03, 0.02), vec3(0.02, 0.1, 0.3), vec3(0.03, 0.2, 0.07), vec3(0.7, 0.45, 0.02)); }
      }
    }
  } else if (cTip < 5.5) { // saç çatı: trapez nervür, pas akıntısı
    vec2 dY = normalize(cN.xz + vec2(1e-5)); float rib = dot(vBk.xz, vec2(dY.y, -dY.x)), dn = dot(vBk.xz, dY);
    // oluk (25 cm): kenarı, bir pikselin oluk yönünde kapladığı yere göre yumuşar; oluk 3–6 piksele inerken düz tona söner (moiré yok)
    float oluk = rib / 0.25, ow = fwidth(oluk), prof = 0.32;
    if (ow < 0.42) { float oe = ${SAKIN ? '0.1 + 0.8 * ow' : '0.05 + 0.5 * ow'}, uzak = smoothstep(0.16, 0.42, ow); prof = mix(1.0 - smoothstep(0.16 - oe, 0.16 + oe, abs(fract(oluk + 0.29) - 0.5)), 0.32, uzak); cBumpK = ${SAKIN ? '0.03 * (1.0 - uzak) * (1.0 - smoothstep(0.015, 0.04, cPx))' : '0.09 * (1.0 - uzak) * (1.0 - smoothstep(0.02, 0.06, cPx))'}; }
    float pas = texture2D(uCepheAtlas, vec2(${YENI ? 'rib / 2.3, dn / 4.6' : 'rib / 3.0, dn / 2.5'})).g, bl = texture2D(uCepheAtlas, vec2(rib, dn) / 6.5 + 0.3).b;
    cR *= (0.82 + 0.26 * prof) * (${YENI ? '0.74 + 0.45 * bl' : '0.84 + 0.28 * bl'});
    cYuk = prof * 0.6; ${SAKIN ? 'cMetal = 0.12; cRough = 0.66;' : 'cMetal = 0.25; cRough = 0.55;'}
    if (vEvA.x > 0.5) { // konut damı
      ${YENI ? 'float es = clamp(vEvA.y * 4.0 - 2.2, 0.0, 1.0); cRough = max(vEvA.y, 0.64); cR *= 1.0 - vec3(0.9, 1.0, 1.05) * ((1.0 - pas) * (0.3 + 0.2 * es)); // es: damın eskiliği; yağmur izi saçağa doğru iner' : 'cRough = vEvA.y; cR *= 1.0 - (1.0 - pas) * 0.28;'}
      float ek = 0.0, ince = 1.0 - smoothstep(0.05, 0.16, cPx);
      if (ince > 0.0 || vEvA.w > 0.001) { // levhalar: 1 m en, 3,1 m boy; ek yeri ince koyu çizgi, levhadan levhaya hafif ton, tek tük sonradan değişmiş levha
        vec2 lv = vec2(rib, dn / 3.1 + 0.37), li = floor(lv), lf = min(fract(lv), 1.0 - fract(lv)); float lh = cHs(li + 5.0);
        ek = ince * max(1.0 - smoothstep(0.012, 0.02 + cPx, lf.y * 3.1), 0.6 * (1.0 - smoothstep(0.008, 0.015 + cPx, lf.x)));
        cR *= 1.0 + (lh - 0.5) * ${YENI ? '0.17' : '0.12'} * ince;
${YENI ? '        float sol = smoothstep(0.52, 0.95, cHs(vec2(li.x, 7.0))) * (0.45 + 0.55 * es) * (0.55 + 0.45 * lh); // mahyadan saçağa solmuş şerit: boyası tebeşirleşmiş levha dizisi\n        cR = mix(cR, vec3(dot(cR, vec3(0.2126, 0.7152, 0.0722)) * 1.3 + 0.03) * vec3(1.2, 0.95, 0.9), 0.17 * sol * ince);\n' : ''}        if (lh < vEvA.w) cR = mix(cR, ${YENI ? 'vec3(0.25, 0.24, 0.225) * (0.8 + 0.3 * bl), 0.6' : 'vec3(0.36, 0.365, 0.355) * (0.8 + 0.3 * bl), 0.7'});
        cR *= 1.0 - ek * 0.35;
      }
      // pas: damların küçük bir bölümünde, ek yerinden aşağı
      if (vEvA.z > 0.001) cR = mix(cR, vec3(0.2, 0.098, 0.052) * (0.75 + 0.5 * bl), min(0.8, vEvA.z * (smoothstep(0.5, 0.78, bl + (0.5 - pas) * 0.35 + ek * 0.12) + (1.0 - pas) * 0.45)));
${YENI ? '      if (cNB > 0.5) { float mh = cNB * 0.2 - cH; cR *= 1.0 - vec3(0.85, 1.0, 1.1) * (0.27 * (1.0 - smoothstep(0.0, 0.95, cH)) * (1.35 - 0.8 * pas) + 0.15 * (1.0 - smoothstep(0.05, 0.45, mh))); } // saçak ucu ve mahya dibi kirli\n' : '      if (cNB > 0.5 && cH < 0.5) cR *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.5, cH)) * (1.4 - 0.8 * pas); // saçak ucu kirli\n'}    } else cR *= 1.0 - vec3(0.12, 0.2, 0.256) * (1.0 - pas);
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
    cYuk = grain * 0.2; cBumpK = ${SAKIN ? '0.02 * (1.0 - smoothstep(0.004, 0.014, cPx))' : '0.12 * cYakin'}; cRough = 0.95;
#ifndef CEPHE_DELIKSIZ
  } else if (cTip < 11.5) { // demir korkuluk: çubuklar dışı atılır
    float u = vCep.x, v = vCep.y, Hk = max(vCep.w, 0.3);
    bool dolu = v > Hk - 0.045 || v < 0.04 || abs(v - Hk * 0.5) < 0.012 || abs(fract(u / 0.12) - 0.5) * 0.12 < 0.009;
    if (cPx > 0.06) dolu = mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 4.0) < 1.0; // çubuk pikselden ince: dörtte biri dolu (hepsi dolu olunca uzakta kapkara levhaydı)
    if (!dolu) discard;
    cRough = 0.5; cMetal = 0.45;
#endif
${VITRIN_RESIM ? VITRIN_KOD : `  } else if (cTip < 12.5) { // dükkân vitrini: içi
    // Dükkân türü köşe renginden: r = 1 kapı solda, r = 2 kapı sağda; g × 8 = tip (0 raf · 1 tezgâh ve ayna · 2 manken · 3 boş dükkân, camı kâğıtlı ·
    // 4 cam önünde yığılı mal · 5 camlı alçak tezgâh), b = tohum. r < 0,9: tür bilinmiyor, eski görünüm.
    float vTip = cR.r > 0.9 ? floor(cR.g * 8.0 + 0.5) : -1.0, vToh = cR.b; bool vSag = cR.r > 1.5;
    float u = vCep.x, v = vCep.y, Wv = max(vCep.z, 0.3), Hv = max(vCep.w, 0.3), uk = vSag ? Wv - u : u;
    vec3 cT = normalize(vec3(cN.z, 0.0, -cN.x) + vec3(1e-5, 0.0, 0.0));
    float r1 = cHs(floor((vBk.xz - cT.xz * u) * 0.5 + 0.3)), gece = uGeceK, acik = step(r1, 0.62);
    float rv = vTip < -0.5 ? r1 : (vTip > 0.5 && vTip < 1.5 ? 0.2 + 0.25 * vToh : 0.8);
    float kapi = min(1.08, Wv * 0.48), ust = min(2.14, Hv - 0.15);
    float bolme = (Wv - kapi) / max(1.0, floor((Wv - kapi) / 1.55 + 0.5));
    bool kol = abs(uk - kapi + 0.14) < 0.023 && v > 0.82 && v < 1.37;
    bool profil = uk > kapi && abs(fract((uk - kapi) / bolme + 0.5) - 0.5) * bolme < 0.026;
    if (kol || profil || abs(uk - kapi) < 0.048 || abs(v - ust) < 0.038 ||
        u < 0.06 || u > Wv - 0.06 || v < (uk < kapi ? 0.11 : 0.19) || v > Hv - 0.06) {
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
        if (rv < 0.55) {
          // Ahşap tezgâh ve düşey panolar. Bazı dükkânlarda ayna, bazılarında niş.
          float panel = abs(fract(x / 1.45) - 0.5);
          ic = mix(vec3(0.19, 0.13, 0.10), vec3(0.49, 0.40, 0.31), step(0.96, hp.y));
          if (hp.y < 0.96) ic *= 0.75 + 0.25 * step(0.12, fract(x * 9.0));
          if (abs(hp.y - 0.96) < 0.045) ic = vec3(0.78, 0.68, 0.52);
          if (panel < 0.36 && hp.y > 1.1 && hp.y < 2.22) {
            ic = vec3(0.08, 0.065, 0.052);
            if (panel < 0.33 && hp.y > 1.15 && hp.y < 2.17)
              ic = rv < 0.3 ? vec3(0.28, 0.38, 0.44) * (hp.y - 0.6) : vec3(0.18, 0.14, 0.12);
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
      if (vTip > 1.5) { // camın 0,5 m gerisindeki düzlem
        vec2 q = vec2(u, v) + dl.xy / dl.z * 0.5; float tk = floor(vToh * 64.0);
        bool ici = q.x > 0.05 && q.x < Wv - 0.05 && q.y > 0.0, camda = ici && (vSag ? Wv - q.x : q.x) > kapi;
        if (vTip < 2.5 && camda) { // manken
          float h = cHs(vec2(floor(q.x / 0.8) + 3.0, tk));
          vec2 m = vec2((fract(q.x / 0.8) - 0.5) * 0.8, q.y - 0.22);
          float govde = m.y > 0.78 && m.y < 1.42 ? mix(0.15, 0.2, smoothstep(0.85, 1.35, m.y)) : 0.0;
          float bacak = m.y > 0.05 && m.y < 0.8 && abs(m.x) > 0.012 ? 0.115 : 0.0;
          if (h > 0.22) {
            if (length((m - vec2(0.0, 1.6)) / vec2(0.075, 0.105)) < 1.0) ic = vec3(0.72, 0.68, 0.62);
            else if (abs(m.x) < govde) ic = cPalet(fract(h * 7.0), vec3(0.07, 0.07, 0.09), vec3(0.42, 0.09, 0.1), vec3(0.62, 0.58, 0.5), vec3(0.1, 0.16, 0.3));
            else if (abs(m.x) < bacak) ic = cPalet(fract(h * 13.0), vec3(0.06, 0.07, 0.09), vec3(0.12, 0.17, 0.27), vec3(0.3, 0.26, 0.2), vec3(0.05, 0.05, 0.05));
          }
        } else if (vTip > 3.5 && vTip < 4.5 && camda) { // üst üste kutu, çuval
          float s = floor(q.x / 0.36);
          if (q.y < 0.45 + 0.75 * cHs(vec2(s, tk + 7.0))) ic = cPalet(cHs(vec2(s, floor(q.y / 0.27) + 11.0)), vec3(0.5, 0.37, 0.22), vec3(0.62, 0.6, 0.54), vec3(0.42, 0.12, 0.09), vec3(0.16, 0.27, 0.36)) * (0.6 + 0.4 * step(0.09, fract(q.y / 0.27)) * step(0.05, fract(q.x / 0.36)));
        } else if (vTip > 4.5 && ici && q.y < 1.22) { // camlı tezgâh
          ic = q.y < 0.55 ? vec3(0.66, 0.65, 0.62) : (q.y > 1.17 ? vec3(0.75, 0.75, 0.74) : cPalet(cHs(vec2(floor(q.x / 0.19), tk + floor(q.y / 0.31))), vec3(0.46, 0.13, 0.1), vec3(0.62, 0.42, 0.2), vec3(0.6, 0.55, 0.42), vec3(0.32, 0.2, 0.12)) * (0.55 + 0.45 * smoothstep(0.0, 0.2, fract(q.y / 0.31))));
        }
      }
      cR = vec3(0.02, 0.024, 0.028);
      // Vitrin üstündeki gölge ve sıcak raf ışığı
      float gol = smoothstep(0.02, 0.38, Hv - v);
      cEmis = ic * mix(0.48, mix(0.018, 1.25, acik), gece) * (0.63 + 0.37 * gol);
      cEmis += cGokYansi(V, cN, gece) * 0.72;
      if (vTip > 2.5 && vTip < 3.5 && v < Hv - 0.35) { cR = vec3(0.5, 0.47, 0.4) * (0.85 + 0.15 * cHs(floor(vec2(u / 0.62, v / 0.9)) + vToh)); cEmis = vec3(0.0); cCam = 0.0; } // boş dükkân: cam kâğıtla kapalı
    }`}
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
  diffuseColor.rgb = max(cR, vec3(0.0));
}
#endif
`;

// Eşikler bina tohumunun (atlasın R ve B kanalı, bulanık) yüzdeliklerinden: R %5 = 0,374 · %10 = 0,394 · %20 = 0,419 · %33 = 0,446 · %67 = 0,511 · %80 = 0,544;
// B %50 = 0,593 · %67 = 0,65 · %80 = 0,703. Doğubayazıt'ta 29 Aralık 2026'da videolara göre artırıldı: yarım sıva %12, gri yan yüz ~%20, paslı dam ~%20. G2 (gri ya da beyaz evde G1) üstü: gri sıvalı yan yüz.
// Verisinde rengi olan ev renginde kalır (briket evler zaten verinin beşte biri). Gerçek yapılarda ölçü: node araclar/ilce-ev-cephe-renk.mjs <ilçe>. Paslı dam Hamur ve Tutak'ta daha çok.
function tanimlar() {
  const dogu = ILCE === 'dogubayazit', E = dogu ? { Y: 0.4, G1: 0.505, G2: 0.55, S: 0.6, P: 0.51, E: 0.645 } : { Y: 0.386, G1: 0.48, G2: 0.532, S: 0.575, E: 0.632, P: ILCE === 'hamur' || ILCE === 'tutak' ? 0.485 : 0.51 };
  return (CEPHE.mobil ? '#define CEPHE_MOBIL\n#if defined( USE_MAP ) && defined( USE_COLOR )\n#define CEPHE_HIZ\n#endif\n' : '') + (dogu || ILCE === 'tutak' ? '' : '#define CEPHE_RENK\n') + `#define CEPHE_LOD ${CEPHE.mobil ? '3.0' : '4.0'}\n#define CEPHE_DOKU ${CEPHE.mobil ? '256.0' : '512.0'}\n${VITRIN_RESIM ? `#define CEPHE_VH ${CEPHE.mobil ? '256.0' : '512.0'}\n#define CEPHE_VT ${CEPHE.mobil ? '53.3' : '106.7'}\n` : ''}`
    + Object.entries(E).map(([k, v]) => `#define CEPHE_${k} ${v.toFixed(3)}\n`).join('');
}

// deliksiz: ağlarda korkuluk (TIP.KORKULUK) üçgeni yok, onları cepheDelikAyir ayırır ve cepheDelik(m) çizer (sahne.js BinaParcasi)
export function cepheMalzemesi(m, { mobil = false, deliksiz = false } = {}) {
  CEPHE.mobil = !!mobil;
  if (!m || m.userData?.cephe) return m;
  if (deliksiz) { m.defines = { ...m.defines, CEPHE_DELIKSIZ: '' }; m.userData.deliksiz = true; }
  const atlas = atlasAl(), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, r) => {
    once?.call(m, sh, r);
    sh.uniforms.uCepheAtlas = { value: atlas };
    sh.uniforms.uCepheOn = { value: onDoku };
    sh.uniforms.uCepheOnN = { value: ON_GEN }; if (VITRIN_RESIM) sh.uniforms.uVitrin = vitrinYukle(CEPHE.mobil);
    // gece: zaman.js aynı derlemede uGece'yi ekler (sonra); yoksa 0 (düzenleyici, fotoğraf)
    sh.uniforms.uGeceK = { get value() { return sh.uniforms.uGece ? sh.uniforms.uGece.value : 0; } };
    const dk = CEPHE.mobil && /varying vec3 vDk;/.test(sh.fragmentShader) && /varying vec3 vDkN;/.test(sh.fragmentShader) ? '#define CEPHE_DK\n' : '';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCep;\n' + tanimlar() + dk + KONUM + 'varying vec4 vCep;\n' + TEPE)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBkN = normalize(mat3(modelMatrix) * objectNormal);\nvBk = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCep = aCep;\n' + (SAKIN ? '#ifndef CEPHE_HIZ\n{ float kx = uv.x - 2.0, ky = mod(uv.y, 10000.0); vSH = vec2(kx - floor(kx / 400.0) * 400.0 - 50.0, ky - floor(ky / 100.0) * 100.0 - 10.0); }\n#endif\n' : '') + '#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )\nvColor.rgb = cTepe(vBk, vBkN, uv, vColor.rgb);\n#ifdef CEPHE_HIZ\nif (uv.x > 1.5) vMapUv = cSH;\n#endif\n#else\nvEvA = vEvB = vec4(0.0);\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + tanimlar() + dk + ORTAK + (VITRIN_RESIM ? VITRIN_OKU : ''))
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n#ifdef CEPHE_HIZ\nif (vCt.x < 0.5)\n#else\nif (vMapUv.x < 1.5)\n#endif\n{ vec4 sampledDiffuseColor = texture2D(map, vMapUv); diffuseColor *= sampledDiffuseColor; }\n#endif')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + RENK_KODU)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (cRough >= 0.0) roughnessFactor = cRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, cMetal);\nif (cCam > 0.5) roughnessFactor = mix(0.05, roughnessFactor, 0.12);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifndef CEPHE_MOBIL\nfloat cHx = dFdx(cYuk), cHy = dFdy(cYuk);\nif (cBumpK > 0.001) normal = cTumsek(-cDx, -cDy, cHx, cHy, normal, cBumpK);\n' + (SAKIN ? 'if (cGr.x != 0.0 || cGr.y != 0.0) { vec3 cUs = vec3(0.0, normal.z, -normal.y); cUs *= (cUs.y < 0.0 ? -1.0 : 1.0) / max(length(cUs), 0.001); normal = normalize(normal - cross(cUs, normal) * cGr.x - cUs * cGr.y); }\n' : '') + '#endif') // türevler koşulun dışında kalsın (cTumsek notu)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEmis;')
      // son güvenlik: ışık hesabından bozuk değer çıkarsa siyah nokta yerine duvarın düz rengi (telefonda kabartı yok, gerekmez)
      .replace('#include <opaque_fragment>', '#ifndef CEPHE_MOBIL\nfloat cSon = dot(outgoingLight, vec3(1.0));\nif (isnan(cSon) || isinf(cSon)) outgoingLight = diffuseColor.rgb * 0.5;\n#endif\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + (YENI ? (DOGU ? '|cephe22a' : ILCE === 'diyadin' ? '|cephe19d2' : ILCE === 'taslicay' ? '|cephe19t' : ILCE === 'patnos' ? '|cephe20p' : ILCE === 'eleskirt' ? '|cephe20f' : '|cephe19m') : '|cephe11') + (CEPHE.mobil ? 'm2' : 'b');
  m.userData.cephe = true;
  m.needsUpdate = true;
  return m;
}

// korkuluk ağının malzemesi: asıl malzemenin eşi (gece ışığı dahil aynı ekler), yalnız çubukları çizen küçük program
const _delik = new WeakMap();
export function cepheDelik(m) {
  let d = _delik.get(m); if (d) return d;
  d = m.clone(); d.defines = { ...m.defines, CEPHE_DELIK: '' }; delete d.defines.CEPHE_DELIKSIZ;
  d.onBeforeCompile = (sh, r) => m.onBeforeCompile(sh, r); d.customProgramCacheKey = () => m.customProgramCacheKey() + '|delik1'; // m'ye sonradan eklenenler (zaman.js) de geçer
  Object.defineProperty(d, 'version', { get: () => m.version, set() {} }); // m yeniden derlenince (needsUpdate) bu da derlenir
  _delik.set(m, d); return d;
}
// g'nin korkuluk üçgenlerini çıkarır, aynı köşe verisini kullanan ayrı ağ olarak verir (yoksa null)
export function cepheDelikAyir(g) {
  const I = g.index.array, U = g.attributes.uv.array, D = []; let n = 0;
  for (let i = 0; i < I.length; i += 3) {
    const k = I[i] * 2, v = U[k + 1];
    if (v >= 110000 && v < 120000 && U[k] > 1.5) D.push(I[i], I[i + 1], I[i + 2]);
    else { if (n !== i) { I[n] = I[i]; I[n + 1] = I[i + 1]; I[n + 2] = I[i + 2]; } n += 3; }
  }
  if (!D.length) return null;
  const d = new THREE.BufferGeometry(); for (const [ad, a] of Object.entries(g.attributes)) d.setAttribute(ad, a);
  d.setIndex(new THREE.BufferAttribute(I.constructor.from(D), 1)); d.boundingSphere = g.boundingSphere?.clone() ?? null;
  g.setIndex(new THREE.BufferAttribute(I.slice(0, n), 1));
  return d;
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
