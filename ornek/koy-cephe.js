// Köy yapılarında gerçekçi yüzeyler (koy-yapilari.js ile; kasabadaki bina-cephe.js yaklaşımı). Ölçüt: Wikimedia Commons'taki
// Dostali (Doğubayazıt) fotoğrafları (Dosseman, CC BY-SA 4.0): gri moloz taş duvarlar, beyaz badanalı ve gri sıvalı evler
// (sıvası yer yer dökülmüş), briket evler, düz toprak damlar, oluklu saç çatılar, küçük mavi / beyaz çerçeveli pencereler.
//  - Duvar: kaba taş (taş taş kabarık, dipte kuru derz gölgesi, ton farkı), sıva / badana (benek, leke, kılcal çatlak,
//    akıntı, yer yer dökülüp alttaki taşı gösteren sıva), briket, kerpiç (aşınmış kerpiç ve çamur sıva), tuğla, tezek, ot,
//    toprak dam (çatlak, çakıl, kuru ot lekesi), oluklu saç (oluk kabartması, levha bindirmesi, pas akıntısı, galvaniz parlaklığı),
//    branda, beton, ahşap kepenk.
//  - Pencere ve kapı GEOMETRİSİ AYNI (tek dörtgen); ayrıntı gölgelendiricide: pencerede kalın duvarın iç yanağı (paralaks),
//    doğrama ve kayıtlar, cam, sahte oda içi, tül ve perde, gök yansıması; gece pencere başına rastgele yanan odalar. Kapıda
//    tahta, saç ya da panel, kol, pas. Dörtgenin köşe rengi yerel koordinatı (r = u, g = v) ve ölçüyü (b) taşır.
// Kodla üretilen tek doku atlası (R benek, G akıntı, B leke, A çatlak; döşenebilir; bilgisayarda 512², telefonda 256²).
// Telefonda tümsek ve oda içi yok (piksel maliyeti). Gölgelendirici bir kez derlenir.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { DOGU } from './ilce.js';

// desen numaraları (köşe başına; Uint8)
export const D = {
  DUZ: 0, TAS: 1, BRIKET: 2, SIVA: 3, TEZEK: 4, SAC: 5, OT: 6, TOPRAK: 7, TUGLA: 8, CAM: 9,
  KERPIC: 10, BRANDA: 11, BETON: 12, KEPENK: 13,
  KURU: 14, // kuru taş duvar ve taşları (yalnız gerçekçi görünümde: fotoğraf yüzey)
  CAMUR: 15, // moloz taş üstüne çamur sıva: sıvası yer yer dökülmüş (yalnız gerçekçi görünümde; ilçe köyleri)
  PEN: 16, // 16..31: pencere (+ çerçeve 0..3 + 4 × üslup 0..3)
  KAPI: 32, // 32..47: kapı (+ tür)
  SACPAS: 48, // paslı saç: SAC gibi çizilir, pas lekesi ve pas kahvesi levha eklenir (yalnız gerçekçi görünümde)
};
export const PEN_CER = { beyaz: 0, mavi: 1, ahsap: 2, yesil: 3 };
export const PEN_STIL = { eski: 0, yeni: 1, ahir: 2, okul: 3 };
export const KAPI_TUR = { ahsap: 0, metal: 1, mavi: 2, ahir: 3, okul: 4, cami: 5, yesil: 6, kahve: 7 };

// pencere ölçü kodu (köşe renginin mavi kanalı): en ve boy 0,3–1,8 m, 10 cm adım
export function penOlcuKodu(w, h) {
  const kw = Math.max(0, Math.min(15, Math.round((w - 0.3) / 0.1))), kh = Math.max(0, Math.min(15, Math.round((h - 0.3) / 0.1)));
  return (kw * 16 + kh) / 255;
}
// kapı ölçü kodu: en 0,6–2,4 m (12 cm), boy 1,6–2,5 m (6 cm)
export function kapiOlcuKodu(w, h) {
  const kw = Math.max(0, Math.min(15, Math.round((w - 0.6) / 0.12))), kh = Math.max(0, Math.min(15, Math.round((h - 1.6) / 0.06)));
  return (kw * 16 + kh) / 255;
}
// ---------- köyün üslubu (verisi boş evler için tohumlu çeşit) ----------
// Tek tek evin duvarı bilinmiyor. Çatı evin eskisini yenisini ayırır (toprak dam → eski, boyalı saç → yeni, galvaniz → arada);
// duvar o grubun dağılımından seçilir. Dağılım Esnemez'in fotoğraflardan derlenen üslubundan ("uslup", araclar/koy-uslup.mjs) gelir;
// Dostali fotoğraflarındaki badana ve toprak sıva ile Esnemez'deki "cephesi sıvalı, yanı taş" evler eklendi. Bu ilçelerin kendi
// köylerinden ölçülmüş duvar verisi yoktur: hangi evin hangi duvar olduğu tahmindir; köyden köye yalnız ağırlıklar oynar.
// Ayrıntı dosyasında "uslup" varsa o geçerlidir. [duvar türü, renk, pay]
//   tas, briket, siva, kerpic, tugla: bütün gövde · camur: çamur sıvalı moloz taş · taskerpic: alt sıra taş, üstü kerpiç
//   onsiva: yalnız kapı cephesi sıvalı, yanlar taş · yarimsiva: kapı cephesi sıvalı, yanlar çıplak briket ya da tuğla
const KOY_USLUP = {
  eski: [['tas', '#57504a', 13], ['tas', '#756a5c', 13], ['tas', '#8b7e6a', 9], ['camur', '#9c8a6c', 12], ['camur', '#a89a80', 6], ['kerpic', '#9a8366', 8], ['taskerpic', '#9a8366', 6], ['briket', '#8e8d88', 7],
    ['onsiva', '#b5a78e', 3], ['onsiva', '#d9ccb0', 3], ['onsiva', '#dc9f80', 2], ['onsiva', '#ddd8cc', 6], ['siva', '#ddd8cc', 7], ['siva', '#a39279', 2], ['siva', '#d9ccb0', 2], ['siva', '#a2c2da', 2]],
  yeni: [['siva', '#a8a7a1', 15], ['briket', '#8f8e89', 16], ['siva', '#dc9f80', 8], ['siva', '#d9ccb0', 10], ['siva', '#d7b74f', 4], ['siva', '#d49ea0', 3], ['siva', '#a7cbb1', 3], ['siva', '#a2c2da', 5],
    ['siva', '#ddd8cc', 18], ['yarimsiva', '#a8a7a1', 6], ['yarimsiva', '#d9ccb0', 3], ['tas', '#6a6157', 6]],
  galvaniz: [['briket', '#8f8e89', 25], ['tas', '#57504a', 12], ['tas', '#7f7464', 12], ['camur', '#a08f73', 6], ['siva', '#a8a7a1', 7], ['siva', '#ddd8cc', 14], ['siva', '#d9ccb0', 4], ['siva', '#dc9f80', 3], ['siva', '#a2c2da', 2],
    ['siva', '#d7b74f', 2], ['yarimsiva', '#a8a7a1', 4], ['yarimsiva', '#d9ccb0', 1], ['onsiva', '#ddd8cc', 3], ['onsiva', '#dc9f80', 1]],
  ahir: [['briket', '#8f8e89', 38], ['tas', '#57504a', 26], ['tas', '#7f7464', 14], ['camur', '#9c8a6c', 13], ['kerpic', '#9a8366', 9]],
  // çatı rengi (veride yoksa): gri %65, kırmızı 12, mavi 8, yeşilimsi gri 8, paslı 7 (iletisim/ilce-ev-kaynak.md, tahmin; köy fotoğraflarında gri sac ağır basıyor)
  sac: [['#9da1a3', 38], ['#85868a', 27], ['#7f302b', 8], ['#8a3a30', 4], ['#3f6d9c', 5], ['#5b7f99', 3], ['#7d8a80', 8], ['#8f8174', 7]],
};
// Çatısı veride olmayan ev: düz / beşik / kırma payı. Eleşkirt, Hamur, Patnos: köy fotoğraflarından tahmin. Öbürleri (veri neredeyse tam): köylerinde ölçülen ortalama.
const KOY_CATI = { eleskirt: [25, 25, 50], hamur: [40, 35, 25], patnos: [40, 25, 35] }, KOY_CATI_ORTA = [52, 28, 20];
// t: köyden gelen 0..1 sayı üreteci (t(1), t(2), …)
export function koyUslubu(uslup, t, ilce = null) {
  const agirlik = (L, s) => L.map((q, i) => [...q.slice(0, -1), q[q.length - 1] * (0.55 + 1.1 * t(s + i))]), [dz, bs, kr] = KOY_CATI[ilce] ?? KOY_CATI_ORTA;
  const U = { duz: Math.max(0.1, dz / 100 + 0.2 * (t(1) - 0.5)), kirma: (kr / (bs + kr)) * (0.8 + 0.4 * t(3)), tasTon: t(2), pas: ilce === 'hamur' || ilce === 'tutak' ? 0.3 : 0.2 };
  ['eski', 'yeni', 'galvaniz', 'ahir', 'sac'].forEach((g, i) => { U[g] = Array.isArray(uslup?.[g]) ? uslup[g] : agirlik(KOY_USLUP[g], 20 + i * 20); });
  return U;
}
// ağırlıklı seçim: L'nin son sütunu pay, r 0..1
export function paydanSec(L, r) { let s = 0; for (const q of L) s += q[q.length - 1]; s *= r; for (const q of L) { s -= q[q.length - 1]; if (s <= 0) return q; } return L[L.length - 1]; }
// çatı renginden evin grubu: boyalı saç → yeni, gri ve paslı → galvaniz
export function sacGrubu(renk) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(renk ?? ''); if (!m) return renk && !/gr[ae]y|silver|white/i.test(renk) ? 'yeni' : 'galvaniz';
  const c = m.slice(1).map((h) => parseInt(h, 16)), en = Math.max(...c); return en && (en - Math.min(...c)) / en > 0.3 ? 'yeni' : 'galvaniz';
}

// dörtgenin köşe renkleri (sıra: sol alt, sağ alt, sağ üst, sol üst)
export const yerelRenk = (b) => [[0, 0, b], [1, 0, b], [1, 1, b], [0, 1, b]];

// ---------- doku atlası (kodla; döşenebilir; tipli dizilerle) ----------
function rastgele(tohum) { let s = tohum >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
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
  const rnd = rastgele(4721), N = n * n, R = new Float32Array(N).fill(0.5), G = new Float32Array(N).fill(1), B = new Float32Array(N).fill(0.5), A = new Float32Array(N).fill(1);
  const ix = (x, y) => (((y % n) + n) % n) * n + (((x % n) + n) % n);
  const gr = Math.max(1, Math.round(n / 512));
  // R: benek (ince gürültü + gözenek)
  gurultuEkle(R, n, 8, 0.32, rnd); gurultuEkle(R, n, 32, 0.24, rnd); gurultuEkle(R, n, n / 4, 0.16, rnd);
  for (let i = 0; i < N; i++) R[i] += (rnd() - 0.5) * 0.1;
  for (let k = 0; k < n * 1.2; k++) { const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n), v = rnd() < 0.7 ? -0.14 : 0.07; for (let dy = 0; dy < gr; dy++) for (let dx = 0; dx < gr; dx++) R[ix(x + dx, y + dy)] += v; }
  // G: dikey akıntılar (1 = iz yok)
  for (let k = 0; k < 160; k++) {
    const x0 = Math.floor(rnd() * n), en = Math.max(1, Math.round(1 + rnd() * (n / 50))), boy = Math.floor(n * (0.15 + rnd() * 0.85)), y0 = Math.floor(rnd() * n), a = 0.1 + rnd() * 0.42;
    for (let y = 0; y < boy; y++) { const t = y / boy, k2 = a * (t < 0.35 ? 1 - t : 0.65 * (1 - (t - 0.35) / 0.65)); for (let dx = 0; dx < en; dx++) { const i = ix(x0 + dx, y0 + y); G[i] *= 1 - k2; } }
  }
  // B: geniş lekeler
  gurultuEkle(B, n, 3, 0.6, rnd); gurultuEkle(B, n, 6, 0.42, rnd); gurultuEkle(B, n, 12, 0.26, rnd); gurultuEkle(B, n, 24, 0.12, rnd);
  // A: kılcal çatlaklar (rastgele yürüyüş)
  for (let k = 0; k < 18; k++) {
    let x = rnd() * n, y = rnd() * n, a = rnd() * Math.PI * 2; const adim = n / 80, say = 5 + rnd() * 12, koyu = 0.3 + rnd() * 0.35;
    for (let q = 0; q < say; q++) {
      a += (rnd() - 0.5) * 1.2; const nx = x + Math.cos(a) * adim, ny = y + Math.sin(a) * adim, m = Math.ceil(adim);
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

// ---------- fotoğraf yüzeyler (gerçekçi görünüm; CC0, araclar/koy-doku.py) ----------
// Dört katmanlı tek doku dizisi (tek örnekleyici): 0 kuru taş, 1 harçlı taş, 2 sıva, 3 toprak dam. RGB renk (doğrusal ortalaması
// 0,25: köşe rengi × 4 × doku), A kabartı. Dosya yoksa düz gri kalır, renkler yine köşelerden gelir.
const FOTO = { value: null };
let _fotoSoz = null;
function fotoDizi(n, veri) {
  const t = new THREE.DataArrayTexture(veri, n, n, 4);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = n > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  // 1×1 yer tutucuda mipmap üretilmez: Adreno sürücüsü tek düzeyli dizi dokuda glGenerateMipmap'te dizinin dışını okuyup uygulamayı çökertiyor (Redmi Note 9S)
  t.generateMipmaps = n > 1; t.anisotropy = KOY.mobil ? 2 : 8; t.needsUpdate = true;
  return t;
}
export function koyFotoYukle() {
  if (_fotoSoz) return _fotoSoz;
  FOTO.value = fotoDizi(1, new Uint8Array(16).map((_, i) => (i % 4 === 3 ? 128 : 137)));
  _fotoSoz = (async () => {
    const [r, y] = await Promise.all([doku('koy_yuzey_renk'), doku('koy_yuzey_yukseklik', { renk: false })]);
    if (!r?.image || !y?.image) return false;
    const n = r.image.width, cv = document.createElement('canvas'); cv.width = n; cv.height = n;
    const g = cv.getContext('2d', { willReadFrequently: true }), V = new Uint8Array(n * n * 16);
    for (let k = 0; k < 4; k++) { // katman katman, arada bir kare çizilsin
      g.drawImage(r.image, 0, k * n, n, n, 0, 0, n, n); const a = g.getImageData(0, 0, n, n).data;
      g.drawImage(y.image, 0, (k * y.image.height) / 4, y.image.width, y.image.height / 4, 0, 0, n, n); const b = g.getImageData(0, 0, n, n).data;
      const o = k * n * n * 4;
      for (let i = 0; i < a.length; i += 4) { // satırlar ters: doku yukarı doğru
        const sat = (i / 4 / n) | 0, j = o + ((n - 1 - sat) * n + ((i / 4) % n)) * 4;
        V[j] = a[i]; V[j + 1] = a[i + 1]; V[j + 2] = a[i + 2]; V[j + 3] = b[i];
      }
      await new Promise((c) => setTimeout(c, 0));
    }
    const eski = FOTO.value; FOTO.value = fotoDizi(n, V); eski.dispose(); r.dispose(); y.dispose();
    return true;
  })().catch((h) => { console.warn('köy yüzey dokusu yüklenemedi', h); return false; });
  return _fotoSoz;
}

// ---------- gölgelendirici parçaları ----------
const ORTAK = /* glsl */ `
varying float vDesen; varying vec3 vDP; varying vec3 vDN; varying float vUz; varying vec3 vKW;
uniform float uGece;
uniform float uKar;
uniform float uIslak;
uniform sampler2D uKoyAtlas;
#ifdef KOY_GERCEK
uniform highp sampler2DArray uKoyFoto;
vec2 kFx, kFy; // kP'nin ekran türevleri: dallardan önce bir kez (dal içinde örtük türev derlemeyi saniyelere çıkarıyordu)
vec4 kFoto(float kat, vec2 p, float olcek) { vec4 f = textureGrad(uKoyFoto, vec3(p / olcek, kat), kFx / olcek, kFy / olcek); f.rgb *= 4.0; return f; }
// kabartının eğimi (metre / metre): iki ek örnek; adım piksel boyuna göre açılır, uzakta kendiliğinden yumuşar
vec2 kEgim(float kat, vec2 p, float olcek, float a, float px) {
  float e = max(0.004, px);
  return vec2(textureGrad(uKoyFoto, vec3((p + vec2(e, 0.0)) / olcek, kat), kFx / olcek, kFy / olcek).a - a, textureGrad(uKoyFoto, vec3((p + vec2(0.0, e)) / olcek, kat), kFx / olcek, kFy / olcek).a - a) / e;
}
#endif
float kdH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float kdG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(kdH(i), kdH(i + vec2(1.0, 0.0)), f.x), mix(kdH(i + vec2(0.0, 1.0)), kdH(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 kPalet(float r, vec3 a, vec3 b, vec3 c, vec3 d) { return r < 0.25 ? a : r < 0.5 ? b : r < 0.75 ? c : d; }
vec3 kTumsek(vec3 p, vec3 n, float h, float k) {
  vec3 dpx = dFdx(p), dpy = dFdy(p); float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1);
  vec3 s = abs(det) * n - k * sign(det) * (dhx * r1 + dhy * r2); float b = dot(s, s);
  return b > 1e-30 ? s * inversesqrt(b) : n; // üçgen kenarında sıfır vektör: siyah nokta olmasın
}
// camda gök yansıması; gece söner
vec3 kGokYansi(vec3 V, vec3 N, float gece) {
  vec3 R = reflect(V, N);
  float F = 0.04 + 0.96 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0);
  vec3 gok = R.y > 0.0 ? mix(vec3(0.62, 0.7, 0.8), vec3(0.22, 0.38, 0.66), clamp(R.y * 1.6, 0.0, 1.0)) : vec3(0.12, 0.11, 0.095);
  return gok * F * (1.0 - 0.92 * gece) * 1.1;
}
// kaba moloz taş (p metre): yatay eğilimli düzensiz taşlar (ızgara içinde kaydırılmış merkezlerden Voronoi; F2 − F1 ≈ derze
// uzaklık); döner: x = derz (0..1), y = kabarıklık, z = ton, w = kimlik karması
vec4 kTas(vec2 p, float aa) {
  vec2 sz = vec2(0.32, 0.17);
  vec2 q = p / sz, ip = floor(q), fp = fract(q);
  float d1 = 9.0, d2 = 9.0; vec2 id = ip;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), c = ip + g;
    vec2 o = vec2(kdH(c), kdH(c + 19.7)) * vec2(0.85, 0.6) + vec2(0.075, 0.2);
    vec2 r = (g + o - fp) * sz;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = c; } else if (d < d2) d2 = d;
  }
  float e = (sqrt(d2) - sqrt(d1)) * 0.5 + (kdG(p * 13.0) - 0.5) * 0.016;
  float derz = (1.0 - smoothstep(0.002, 0.014, e)) * aa;
  float hh = kdH(id + 3.1);
  float kubbe = 1.0 - smoothstep(0.0, 0.24, sqrt(d1));               // taşın ortası kabarık
  float kab = smoothstep(0.0, 0.035, e) * (0.35 + 0.65 * kubbe) * (0.75 + 0.25 * hh) + (kdG(p * 7.0 + id) - 0.5) * 0.12;
  return vec4(derz, kab, hh, kdH(id + 17.3));
}
`;

const RENK_KODU = /* glsl */ `
float kRough = -1.0, kMetal = 0.0, kYuk = 0.0, kBumpK = 0.0, kCam = 0.0, kIslakK = 1.0;
vec3 kEmis = vec3(0.0);
vec2 kEg = vec2(0.0); vec3 kTu = vec3(0.0), kTv = vec3(0.0); // gerçekçi görünüm: kabartı eğimi ve yüzey eksenleri
float kD = floor(vDesen + 0.5), kPasli = step(47.5, kD); if (kPasli > 0.5) kD = 5.0;
vec3 kN = normalize(vDN);
bool kYatay = abs(kN.y) > 0.72;
vec2 kP;
if (kYatay) kP = vDP.xz; else { vec2 tt = normalize(vec2(-kN.z, kN.x) + 1e-5); kP = vec2(dot(vDP.xz, tt), vDP.y); }
float kPx = length(fwidth(vDP));
#ifdef KOY_GERCEK
kFx = dFdx(kP); kFy = dFdy(kP);
vec2 kSe = kN.xz; { float L = length(kSe); kSe = kYatay ? (L > 0.02 ? kSe / L : vec2(1.0, 0.0)) : vec2(0.0); }
float kSs = kYatay ? dot(vDP.xz, vec2(-kSe.y, kSe.x)) : kP.x, kSu = kYatay ? dot(vDP.xz, kSe) : kP.y, kSf = fwidth(kSs); // saç: oluklara dik ve oluk boyunca
vec4 kS1 = texture2D(uKoyAtlas, vec2(kSs / 2.8, kSu / 3.6) + 0.17), kS2 = texture2D(uKoyAtlas, vec2(kSs / 7.1, kSu / 9.0) + 0.43);
#endif
float kYakin = 1.0 - smoothstep(0.012, 0.05, kPx);
float kAA = clamp(1.0 - max(fwidth(kP.x), fwidth(kP.y)) * 7.0, 0.0, 1.0);
float kSol = smoothstep(130.0, 40.0, vUz); // uzakta desen söner (titreme olmasın)
vec4 kA1 = texture2D(uKoyAtlas, kP / 1.35);
vec4 kA2 = texture2D(uKoyAtlas, kP / vec2(6.1, 4.7) + 0.37);
vec4 kA3 = texture2D(uKoyAtlas, kP / vec2(3.3, 2.2) + 0.61);
float kAk = texture2D(uKoyAtlas, vec2(kP.x / 5.5, kP.y / 6.0) + 0.21).g;
float kOtL = texture2D(uKoyAtlas, kP / 5.3 + 0.9).b;
float grain = kA1.r, blot = kA2.b;
vec3 kR = diffuseColor.rgb;
vec3 kV = normalize(vKW - cameraPosition);
if (kD > 15.5 && kD < 31.5) {
  // ---------------- pencere ----------------
  float var = kD - 16.0, cerI = mod(var, 4.0), stil = floor(var / 4.0);
  float code = floor(vColor.b * 255.0 + 0.5), kw = floor(code / 16.0), kh = code - kw * 16.0;
  float W = 0.3 + 0.1 * kw, Hh = 0.3 + 0.1 * kh, hw = W * 0.5;
  float lx = (vColor.r - 0.5) * W, ly = vColor.g * Hh;
  vec3 cer = cerI < 0.5 ? vec3(0.83, 0.82, 0.78) : cerI < 1.5 ? vec3(0.05, 0.16, 0.42) : cerI < 2.5 ? vec3(0.16, 0.085, 0.04) : vec3(0.11, 0.2, 0.12);
  vec3 kT = normalize(vec3(kN.z, 0.0, -kN.x) + vec3(1e-5, 0.0, 0.0));
  vec3 dl = vec3(dot(kV, kT), kV.y, -dot(kV, kN)); dl.z = max(dl.z, 0.04);
  float dd = stil > 1.5 && stil < 2.5 ? 0.3 : stil > 0.5 && stil < 1.5 ? 0.14 : 0.22; // kalın taş duvar: derin yanak
  vec2 q = vec2(lx, ly) + dl.xy * (dd / dl.z);
  vec3 mrk = vDP - kT * lx - vec3(0.0, ly - Hh * 0.5, 0.0);
  float r1 = kdH(floor(mrk.xz * 2.0 + 0.5) + floor(mrk.y * 2.0 + 0.5) * 7.31), r2 = fract(r1 * 7.31 + 0.13), r3 = fract(r1 * 13.7 + 0.51), r4 = fract(r1 * 3.17 + 0.77);
  bool cam = abs(q.x) < hw && q.y > 0.0 && q.y < Hh;
  kRough = 0.9; kIslakK = 0.0;
  if (!cam) { // iç yanak (badanalı ya da kaba sıva)
    float tx = (sign(dl.x) * hw - lx) / (abs(dl.x) > 1e-4 ? dl.x : 1e-4);
    float ty = ((dl.y > 0.0 ? Hh : 0.0) - ly) / (abs(dl.y) > 1e-4 ? dl.y : 1e-4);
    vec3 yan = (stil > 1.5 && stil < 2.5) ? vec3(0.3, 0.27, 0.22) : vec3(0.62, 0.6, 0.55);
    kR = yan * (0.85 + 0.2 * grain) * (tx < ty ? 0.72 : (dl.y > 0.0 ? 0.42 : 0.95));
  } else if (stil > 1.5 && stil < 2.5 && r2 < 0.55) { // ahır penceresi: camsız, karanlık; iki demir çubuk
    kR = vec3(0.025, 0.022, 0.02);
    if (abs(abs(q.x) - W * 0.17) < 0.012) { kR = vec3(0.07, 0.065, 0.06); kMetal = 0.5; kRough = 0.6; }
    kEmis = vec3(0.0);
  } else {
    bool yeni = stil > 0.5 && stil < 1.5;
    float fw = yeni ? 0.06 : 0.045;
    float ke = min(min(q.x + hw, hw - q.x), min(q.y, Hh - q.y));
    bool cerv = ke < fw;
    if (W > 0.6 && abs(q.x) < (yeni ? 0.032 : 0.022)) cerv = true;                     // orta kayıt
    if (!yeni && Hh > 0.7 && stil < 2.5 && abs(q.y - Hh * 0.66) < 0.02) cerv = true;    // vasistas kaydı (eski ahşap)
    if (stil > 2.5 && abs(fract(q.x / max(W / 3.0, 0.3)) - 0.5) * max(W / 3.0, 0.3) > max(W / 3.0, 0.3) * 0.5 - 0.02) cerv = true; // okul: üç bölme
    if (cerv) {
      kR = cer * (0.86 + 0.14 * smoothstep(0.0, fw, ke)) * (0.92 + 0.12 * grain);
      if (cerI > 1.5 && cerI < 2.5) kR *= 0.85 + 0.3 * kdG(vec2(q.x * 3.0, q.y * 60.0)); // ahşap damar
      kRough = yeni ? 0.4 : 0.6;
      kR *= 1.0 - 0.35 * smoothstep(Hh - 0.12, Hh, q.y); // üst yanak gölgesi
    } else {
      float pj = yeni && r3 < 0.4 ? 0.2 + 0.55 * r4 : 0.0; // yeni evde yarı inik panjur
      if (q.y > Hh * (1.0 - pj)) {
        kR = vec3(0.74, 0.73, 0.7) * (0.84 + 0.16 * smoothstep(0.2, 0.8, fract(q.y / 0.045)));
        kRough = 0.5;
      } else {
        kCam = 1.0;
        float gece = uGece;
        float yanma = stil > 2.5 ? 0.05 : stil > 1.5 ? 0.0 : 0.48;
        float yanik = step(r1, yanma);
        vec3 isik = mix(vec3(1.0, 0.64, 0.32), vec3(0.62, 0.74, 1.0), step(r1, 0.03));
        vec3 icR;
#ifdef KOY_MOBIL
        icR = vec3(0.3, 0.27, 0.23) * (0.55 + 0.45 * smoothstep(0.0, Hh, q.y)) * (0.8 + 0.4 * r4);
#else
        float cBas = 1.0 - smoothstep(0.05, 0.15, kPx);
        if (cBas > 0.01) { // sahte oda içi: duvarlar, taban (kilim), tavan, dolap / yük
          float oD = 3.0, xL = -hw - 0.8, xR = hw + 0.8, yF = -0.85, yC = Hh + 0.45;
          float t1 = ((dl.x > 0.0 ? xR : xL) - q.x) / (abs(dl.x) > 1e-4 ? dl.x : 1e-4);
          float t2 = ((dl.y > 0.0 ? yC : yF) - q.y) / (abs(dl.y) > 1e-4 ? dl.y : 1e-4);
          float t3 = oD / dl.z;
          float th = min(t1, min(t2, t3));
          vec3 hp = vec3(q, 0.0) + dl * th;
          vec3 duvarR = stil > 2.5 ? vec3(0.62, 0.64, 0.6) : kPalet(r4, vec3(0.62, 0.6, 0.55), vec3(0.42, 0.52, 0.5), vec3(0.6, 0.5, 0.42), vec3(0.5, 0.56, 0.62));
          vec3 zeminR = stil > 2.5 ? vec3(0.32, 0.26, 0.2) : kPalet(r2, vec3(0.38, 0.08, 0.06), vec3(0.3, 0.12, 0.1), vec3(0.18, 0.12, 0.1), vec3(0.34, 0.2, 0.08));
          if (th == t3) {
            icR = duvarR;
            float mx = hp.x - (r3 - 0.5) * (W + 0.8);
            if (stil < 2.5 && abs(mx) < 0.45 && hp.y < 1.5) icR = kPalet(r3, vec3(0.18, 0.1, 0.06), vec3(0.5, 0.45, 0.4), vec3(0.32, 0.12, 0.1), vec3(0.22, 0.3, 0.42)); // yük / dolap
            if (stil > 2.5 && abs(hp.x) < 0.9 && hp.y > 0.3 && hp.y < 1.1) icR = vec3(0.06, 0.12, 0.09); // okul: kara tahta
          } else if (th == t1) icR = duvarR * 0.78;
          else if (dl.y > 0.0) icR = vec3(0.78, 0.77, 0.73) * (1.0 + gece * yanik * 0.6);
          else icR = zeminR * (0.85 + 0.15 * step(0.5, fract((hp.x + hp.z) * 2.5)));
          icR *= 1.0 - 0.55 * clamp(hp.z / oD, 0.0, 1.0);
        } else icR = vec3(0.3, 0.27, 0.23) * (0.55 + 0.45 * smoothstep(0.0, Hh, q.y)) * (0.8 + 0.4 * r4);
#endif
        icR *= mix(0.15, mix(0.01, 1.3, yanik), gece);
        icR = mix(icR, icR * isik * 1.2, gece * yanik);
        // tül ve yan perde (evlerde)
        float tul = (stil < 1.5 && r2 > 0.45) ? 0.32 + 0.3 * r4 : 0.0;
        float kiv = 0.8 + 0.2 * sin(q.x * 30.0 + r3 * 6.0 + sin(q.y * 5.0));
        float pg = (stil < 1.5 && r3 > 0.38) ? 0.22 * W : 0.0;
        bool perde = q.x < -hw + fw + pg || q.x > hw - fw - pg;
        vec3 camR = vec3(0.016, 0.02, 0.024);
        if (perde && pg > 0.0) {
          vec3 pr = kPalet(r4, vec3(0.5, 0.12, 0.1), vec3(0.52, 0.42, 0.22), vec3(0.16, 0.24, 0.42), vec3(0.45, 0.4, 0.34));
          kR = pr * 0.55 * (0.78 + 0.22 * sin(q.x * 26.0 + sin(q.y * 4.0 + r2 * 6.0) * 1.2));
          kEmis = pr * isik * 0.45 * gece * yanik;
        } else {
          kR = mix(camR, vec3(0.44, 0.43, 0.4) * kiv, tul * 0.7);
          kEmis = icR * (1.0 - tul * 0.7) + isik * isik * tul * 0.6 * gece * yanik;
        }
        float gl = smoothstep(Hh - 0.22, Hh - 0.02, q.y) * 0.5;
        kR *= 1.0 - gl; kEmis *= 1.0 - gl * 0.5;
        kEmis += kGokYansi(kV, kN, gece) * (1.0 - gl);
      }
    }
  }
#ifdef KOY_GERCEK
  if (stil < 1.5 && r4 < 0.7) { // demir parmaklık (köy evlerinin çoğunda): duvar yüzünde, camın önünde
    float ara = W / max(3.0, floor(W / 0.13 + 0.5)), cx = abs(fract((lx + hw) / ara) - 0.5) * ara;
    float inc = 0.5 * ara - cx, kal = 0.007 + 0.35 * kPx; // çubuk ince: uzakta kalınlaşıp soluklaşır
    float cub = (1.0 - smoothstep(kal, kal + 0.004 + kPx, inc)) * min(1.0, 0.007 / kal * 1.6);
    float yat = min(abs(ly - Hh * 0.24), abs(ly - Hh * 0.76));
    cub = max(cub, (1.0 - smoothstep(kal, kal + 0.004 + kPx, yat)) * min(1.0, 0.007 / kal * 1.6));
    vec3 dem = r3 < 0.5 ? vec3(0.055, 0.05, 0.048) : vec3(0.42, 0.41, 0.38);
    kR = mix(kR, dem, cub); kEmis *= 1.0 - cub; kRough = mix(kRough, 0.6, cub);
  }
#endif
} else if (kD > 31.5 && kD < 47.5) {
  // ---------------- kapı ----------------
  float tur = kD - 32.0;
  float code = floor(vColor.b * 255.0 + 0.5), kw = floor(code / 16.0), kh = code - kw * 16.0;
  float W = 0.6 + 0.12 * kw, Hh = 1.6 + 0.06 * kh, hw = W * 0.5;
  float x = (vColor.r - 0.5) * W, y = vColor.g * Hh, ax = abs(x);
  vec3 mrk = vDP - normalize(vec3(kN.z, 0.0, -kN.x) + vec3(1e-5, 0.0, 0.0)) * x - vec3(0.0, y, 0.0); // kapının ortası (yoksa tek kapı iki üç renge bölünür)
  float r1 = kdH(floor(mrk.xz * 2.0 + 0.5) + 3.3);
  float ke = min(hw - ax, Hh - y);
  kRough = 0.6; kIslakK = 0.6;
  if (tur < 0.5 || (tur > 4.5 && tur < 5.5)) { // ahşap: dikey tahtalar (cami: çift kanat paneller)
    vec3 ah = kPalet(r1, vec3(0.2, 0.11, 0.05), vec3(0.14, 0.08, 0.045), vec3(0.24, 0.15, 0.08), vec3(0.1, 0.13, 0.17));
    float tg = fract((x + hw) / 0.12);
    float damar = 0.82 + 0.3 * kdG(vec2(x * 30.0, y * 2.2)) + 0.12 * kdG(vec2(x * 90.0, y * 9.0));
    kR = ah * damar * (1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.06, min(tg, 1.0 - tg))));
    kYuk = smoothstep(0.0, 0.08, min(tg, 1.0 - tg)) * 0.5; kBumpK = 0.14 * kYakin; kRough = 0.78;
#ifdef KOY_GERCEK
    kBumpK = 0.0; // piksel türevli kabartı tahta aralarında kesik kesik siyah çizgi bırakıyordu
#endif
    if (tur > 4.5) { // cami: panelli çift kanat
      float kx = ax - hw * 0.5; vec2 pnl = vec2(abs(kx), abs(fract(y / 0.55) - 0.5) * 0.55);
      float ic = step(pnl.x, hw * 0.36) * step(pnl.y, 0.2);
      kR = vec3(0.17, 0.09, 0.04) * damar * (1.0 - 0.18 * ic); kYuk = ic * 0.5; kBumpK = 0.4 * kYakin;
      if (ax < 0.015) kR *= 0.4;
    }
    kR *= 1.0 - 0.25 * (1.0 - kA3.b) ; // yıpranma
    kR = mix(kR, kR * vec3(1.15, 1.1, 1.0), smoothstep(0.5, 1.0, grain) * 0.4);
  } else if (tur < 2.5 || tur > 5.5) { // saç kapı: kabartma paneller, perçin, dipte pas
    vec3 boya = tur < 1.5 ? vec3(0.17, 0.22, 0.27) : tur < 2.5 ? vec3(0.05, 0.16, 0.42) : tur < 6.5 ? vec3(0.07, 0.15, 0.1) : vec3(0.15, 0.065, 0.045);
    vec2 pp = vec2(ax, y);
    float pan = step(0.12, hw - ax) * (step(0.15, y) * step(y, Hh * 0.46) + step(Hh * 0.52, y) * step(y, Hh - 0.15));
    float kenarP = pan * (1.0 - smoothstep(0.0, 0.02, min(min(hw - 0.12 - ax, y - 0.15), 0.1)));
    kR = boya * (0.9 + 0.15 * blot) * (1.0 - 0.12 * pan);
    kYuk = pan * 0.5; kBumpK = 0.5 * kYakin; kRough = 0.45; kMetal = 0.35;
#ifdef KOY_GERCEK
    kBumpK = 0.0; kR *= 1.0 - 0.35 * kenarP; kMetal = 0.1; kRough = 0.6;
#endif
    float pas = (1.0 - smoothstep(0.0, 0.45, y)) * (0.4 + 0.6 * kA3.b) + (1.0 - kAk) * 0.5;
    kR = mix(kR, vec3(0.2, 0.08, 0.03) * (0.7 + 0.5 * grain), clamp(pas, 0.0, 1.0) * 0.75);
    float pc = step(length(vec2(fract(y / 0.25) - 0.5, (hw - ax - 0.05) / 0.25)), 0.08); kR *= 1.0 - 0.3 * pc;
  } else if (tur < 3.5) { // ahır: geniş çift kanat ahşap, Z kuşak
    float kx = ax; float tg = fract(x / 0.16);
    vec3 ah = vec3(0.17, 0.11, 0.06) * (0.8 + 0.35 * kdG(vec2(x * 25.0, y * 1.8)));
    kR = ah * (1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.05, min(tg, 1.0 - tg))));
    float lx = x < 0.0 ? x + hw * 0.5 : x - hw * 0.5;
    float zk = abs(lx * (Hh * 0.42) / (hw * 0.5) - (y - Hh * 0.5)); // çapraz kuşak
    if (abs(y - Hh * 0.18) < 0.07 || abs(y - Hh * 0.82) < 0.07 || zk < 0.07) kR = ah * 1.15;
    if (ax < 0.02) kR *= 0.35;
    kR *= 0.75 + 0.35 * kA3.b; kYuk = smoothstep(0.0, 0.06, min(tg, 1.0 - tg)) * 0.4; kBumpK = 0.12 * kYakin; kRough = 0.82;
  } else { // okul: metal çerçeve, üstte cam
    kR = vec3(0.3, 0.34, 0.36) * (0.9 + 0.15 * blot); kMetal = 0.5; kRough = 0.4;
    if (y > Hh * 0.45 && y < Hh - 0.1 && hw - ax > 0.08 && ax > 0.03) { kR = vec3(0.02, 0.025, 0.03); kCam = 1.0; kEmis = kGokYansi(kV, kN, uGece); }
  }
  if (ke < 0.035) kR *= 0.55; // kasa gölgesi
  // kol
  vec2 kol = vec2(x - (hw - 0.1) * (tur > 2.5 && tur < 3.5 ? 0.0 : 1.0), y - 1.02);
  if (tur < 2.5 || tur > 3.5) { if (abs(kol.y) < 0.018 && kol.x > -0.12 && kol.x < 0.0) { kR = vec3(0.55, 0.5, 0.4); kMetal = 0.85; kRough = 0.3; } }
} else if (kD > 0.5 && kD < 15.5 && abs(kD - 9.0) > 0.5) {
  // ---------------- yüzey desenleri ----------------
  float k = 1.0;
#ifdef KOY_GERCEK
  bool kEski = false;
  if (kYatay) { kTu = vec3(1.0, 0.0, 0.0); kTv = vec3(0.0, 0.0, 1.0); } else { kTu = normalize(vec3(-kN.z, 0.0, kN.x) + vec3(1e-5, 0.0, 0.0)); kTv = vec3(0.0, 1.0, 0.0); }
  float buyuk = 0.86 + 0.28 * blot; // metrelerce süren ton farkı: tekrar görünmesin
  if (kD > 14.5) { // moloz taş üstüne çamur sıva: sıvanın döküldüğü yerde taş görünür
    vec4 t = kFoto(1.0, kP, 2.2), f = kFoto(3.0, kP, 1.6);
    float dg = kA3.b * 0.6 + kOtL * 0.4 + (kdG(kP * 4.0) - 0.5) * 0.14 + (kdG(kP * 15.0) - 0.5) * 0.05, siva = 1.0 - smoothstep(0.52, 0.56, dg);
    kR = mix(mix(vec3(0.2, 0.175, 0.145), kR, 0.3) * t.rgb * (0.94 + 0.1 * grain), kR * f.rgb * (0.88 + 0.2 * grain), siva) * buyuk;
    kR *= 1.0 - 0.32 * (smoothstep(0.52, 0.55, dg) - smoothstep(0.55, 0.6, dg)); // sıva kalınlığının gölgesi
    kR *= 1.0 - (1.0 - kAk) * 0.28;
#ifndef KOY_MOBIL
    kEg = mix(kEgim(1.0, kP, 2.2, t.a, kPx) * 0.03, kEgim(3.0, kP, 1.6, f.a, kPx) * 0.014, siva);
#endif
    kRough = 0.96;
  } else if (kD > 13.5) { // kuru taş duvar: bazalt
    vec4 f = kFoto(0.0, kP, 2.3);
    kR *= f.rgb * (0.62 + 0.55 * f.a) * buyuk;
    kR = mix(kR, kR * vec3(1.35, 1.3, 1.02), smoothstep(0.62, 0.9, kOtL) * 0.35); // liken, tozlu taş
#ifndef KOY_MOBIL
    kEg = kEgim(0.0, kP, 2.3, f.a, kPx) * 0.055;
#endif
    kRough = 0.96;
  } else if (kD < 1.5) { // harçlı moloz taş ev duvarı
    vec4 f = kFoto(1.0, kP, 2.2);
    kR *= f.rgb * buyuk * (0.94 + 0.1 * grain);
    kR *= 1.0 - (1.0 - kAk) * 0.22;
#ifndef KOY_MOBIL
    kEg = kEgim(1.0, kP, 2.2, f.a, kPx) * 0.03;
#endif
    kRough = 0.95;
  } else if (kD < 2.5) { // briket 40 × 20: yüzü fotoğraf sıva, derzi eğimden
    vec2 qq = kP / vec2(0.4, 0.2); float tek = mod(floor(qq.y), 2.0) * 0.5; qq.x += tek;
    vec2 fr = fract(qq), id = floor(qq), kn = min(fr, 1.0 - fr) * vec2(0.4, 0.2);
    float harc = (1.0 - smoothstep(0.003, 0.009 + kPx, min(kn.x, kn.y))) * clamp(1.0 - kPx * 22.0, 0.0, 1.0);
    vec4 f = kFoto(2.0, kP + kdH(id) * 0.33, 0.9);
    kR *= mix(vec3(1.0), f.rgb, 0.6) * (0.78 + 0.4 * kdH(id)) * (0.88 + 0.24 * grain) * buyuk;
    kR = mix(kR, kR * mix(0.5, 1.3, smoothstep(0.35, 0.65, kdG(kP * 2.3))), harc); // derz: yer yer taşmış açık harç
    kR *= 1.0 - (1.0 - kAk) * 0.16;                                         // yağmur akıntısı
    float kabp = clamp(1.0 - kPx * 30.0, 0.0, 1.0) * 0.45;
    kEg = vec2(kn.x < 0.01 ? (fr.x < 0.5 ? 1.0 : -1.0) : 0.0, kn.y < 0.01 ? (fr.y < 0.5 ? 1.0 : -1.0) : 0.0) * kabp;
    kRough = 0.96;
  } else if (kD < 3.5 || (kD > 11.5 && kD < 12.5)) { // sıva, badana, beton
    vec4 f = kFoto(2.0, kP, 1.7), f2 = kFoto(2.0, kP + 1.1, 5.3);
    float bet = step(11.5, kD);
#ifdef KOY_DOGU
    kR *= mix(vec3(1.0), f.rgb * f2.rgb, 0.85) * (0.9 + 0.2 * blot);
#else
    // Fotoğraftaki siyah delikler kırpılır (5,3 m'lik katta 20 cm'lik göz gibi okunuyordu); 1,7 m'de yineleyen yatay dalga, başka boyda ters örnekle öbek öbek karışır.
    vec3 fr = f.rgb;
#ifndef KOY_MOBIL
    vec2 p2 = vec2(-kP.x - 0.83, kP.y + 0.37); vec4 g2 = kFoto(2.0, p2, 2.3); float kg = smoothstep(0.36, 0.64, kdG(kP * vec2(0.8, 0.95) + vec2(3.7, 1.9))); fr = mix(fr, g2.rgb, kg);
#endif
    kR *= mix(vec3(1.0), clamp(fr, 0.74, 1.35) * clamp(f2.rgb, 0.86, 1.16), 0.85) * (0.9 + 0.2 * blot);
#endif
    kR = mix(kR, kR * vec3(0.84, 0.79, 0.7), smoothstep(0.5, 0.9, blot) * 0.6 * (1.0 - bet));
    kR *= 1.0 - (1.0 - kAk) * 0.24;                                         // saçaktan inen su izi
    kR *= 1.0 - (1.0 - kA3.a) * 0.4 * kYakin;                               // kılcal çatlak
#ifndef KOY_MOBIL
#ifdef KOY_DOGU
    kEg = kEgim(2.0, kP, 1.7, f.a, kPx) * 0.012;
#else
    kEg = mix(kEgim(2.0, kP, 1.7, f.a, kPx), kEgim(2.0, p2, 2.3, g2.a, kPx) * vec2(-1.0, 1.0), kg) * 0.008;
#endif
#endif
    kRough = 0.93;
#ifdef KOY_DOGU
    float dg = kA3.b * 0.7 + kOtL * 0.3 + (kdG(kP * 5.0) - 0.5) * 0.07 + (kdG(kP * 17.0) - 0.5) * 0.03, dok = smoothstep(0.785, 0.795, dg) * (1.0 - bet);
    if (dok > 0.001) { // dökülen sıva: altında harçlı taş, kenarında sıva kalınlığının gölgesi (Doğubayazıt: Dostali fotoğrafları)
      vec4 t = kFoto(1.0, kP, 2.2);
      kR = mix(kR, mix(vec3(0.24, 0.205, 0.165), kR, 0.25) * t.rgb * buyuk, dok);
      kR *= 1.0 - 0.45 * (smoothstep(0.785, 0.792, dg) - smoothstep(0.792, 0.815, dg));
    }
#else
    // geniş, soluk nem izi: metrelerce süren yumuşak koyuluk, kurumuş kenarında belli belirsiz çizgi (küçük koyu dökük lekeler kurşun deliği gibi okunuyordu)
    float nm = kdG(kP * vec2(0.42, 0.55) + vDP.xz * 0.013 + 7.7) * 0.6 + kdG(kP * vec2(1.3, 1.1) + 2.9) * 0.24 + kOtL * 0.16, nem = smoothstep(0.5, 0.72, nm) * (1.0 - 0.6 * bet);
    kR *= mix(vec3(1.0), vec3(0.87, 0.84, 0.78), nem);
    kR *= 1.0 - 0.06 * smoothstep(0.5, 0.535, nm) * (1.0 - smoothstep(0.535, 0.6, nm)) * kYakin;
#endif
  } else if (kD > 6.5 && kD < 7.5) { // toprak dam
    vec4 f = kFoto(3.0, kP, 2.1), f2 = kFoto(3.0, kP + 3.1, 7.7);
    kR *= f.rgb * f2.rgb * buyuk;
    float ot = smoothstep(0.55, 0.85, kOtL + (kdG(kP * 3.0) - 0.5) * 0.2) * (kYatay ? 1.0 : 0.3) * smoothstep(0.3, 0.75, kdG(kP * 15.0));
    kR = mix(kR, kR * vec3(1.1, 1.08, 0.74) * (0.75 + 0.5 * kdG(kP * 31.0)), ot * 0.6); // damda biten kuru ot
#ifndef KOY_MOBIL
    kEg = kEgim(3.0, kP, 2.1, f.a, kPx) * 0.02;
#endif
    kRough = 0.98;
  } else if (kD > 9.5 && kD < 10.5) { // kerpiç: çamur sıva, yer yer kerpiç sıraları
    vec4 f = kFoto(3.0, kP, 1.6), f2 = kFoto(2.0, kP, 3.1);
#ifndef KOY_DOGU
    f2.rgb = clamp(f2.rgb, 0.8, 1.25);
#endif
    vec2 qq = kP / vec2(0.34, 0.13); float sira = floor(qq.y); qq.x += mod(sira, 2.0) * 0.5 + (kdG(vec2(kP.y * 3.0, sira)) - 0.5) * 0.2;
    vec2 fr = fract(qq), kn = min(fr, 1.0 - fr) * vec2(0.34, 0.13);
    float acik = 1.0 - smoothstep(0.4, 0.5, kA3.b);                         // sıvası gitmiş yer
    float harc = (1.0 - smoothstep(0.003, 0.02, min(kn.x, kn.y) + (kdG(kP * 14.0) - 0.5) * 0.02)) * kAA * acik;
    kR *= f.rgb * f2.rgb * buyuk * (1.0 - 0.38 * harc) * mix(1.0, 0.88 + 0.22 * kdH(floor(qq)), acik);
    kR *= 1.0 - (1.0 - kAk) * 0.35;
#ifndef KOY_MOBIL
    kEg = kEgim(2.0, kP, 3.1, f2.a, kPx) * 0.05 + kEgim(3.0, kP, 1.6, f.a, kPx) * 0.012;
#endif
    kRough = 0.97;
  } else if (kD > 4.5 && kD < 5.5) { // saç: galvaniz ince oluklu, boyalı trapez levha
    float s = kSs, u = kSu, fs = kSf; vec3 yS = kYatay ? vec3(-kSe.y, 0.0, kSe.x) : kTu;
    float sat = max(kR.r, max(kR.g, kR.b)) - min(kR.r, min(kR.g, kR.b)), galv = 1.0 - smoothstep(0.03, 0.12, sat);
    float ol = cos(s * 6.2832 / 0.076), aaG = clamp(1.0 - fs / 0.03, 0.0, 1.0);
    float r = abs(fract(s / 0.25) - 0.5) * 0.25, aaT = clamp(1.0 - fs / 0.1, 0.0, 1.0);   // r: kaburga ortasına uzaklık
    float yan = smoothstep(0.018, 0.022, r) * (1.0 - smoothstep(0.038, 0.042, r)) * sign(fract(s / 0.25) - 0.5);
    float lev = floor(s / 1.0) * 3.1 + floor(u / 3.2), ek = smoothstep(0.985, 1.0, fract(u / 3.2));
    vec4 pr = kS1, pt = kS2;
    kR *= (0.9 + 0.16 * kdH(vec2(lev, 1.7))) * (0.86 + 0.28 * pt.b) * (1.0 - 0.3 * ek * kAA);
    kR = mix(kR, vec3(dot(kR, vec3(0.3, 0.5, 0.2))) * vec3(1.12, 1.03, 0.94), (1.0 - galv) * (0.12 + 0.3 * smoothstep(0.45, 0.8, pt.b))); // güneşte solmuş boya, toz
    kR *= mix(1.0 - 0.3 * abs(yan) * aaT, 0.93 + 0.07 * sin(s * 6.2832 / 0.076) * aaG, galv);
    float pasL = smoothstep(0.66, 0.86, pr.b) * 0.6;
#ifndef KOY_DOGU
    pasL *= smoothstep(0.5, 0.68, kdG(vec2(s, u) * 0.27 + 5.1)); // aynı leke her 2,8 m'de yinelenmesin (gri sac bu köylerde çok)
#endif
    float pas = clamp((1.0 - pr.g) * 1.2 + pasL, 0.0, 1.0) * (0.22 + 0.6 * galv);
    pas = max(pas, kPasli * clamp(smoothstep(0.44, 0.66, pt.b * 0.62 + pr.b * 0.38) * 0.75 + step(0.84, kdH(vec2(lev, 5.3))) * 0.6, 0.0, 1.0)); // eski dam: geniş pas lekesi, araya konmuş kahverengi levha
    kR = mix(kR, vec3(0.2, 0.085, 0.035) * (0.7 + 0.6 * grain), pas * (0.7 + 0.14 * kPasli));
    kTu = yS; kTv = vec3(0.0);
    kEg = vec2(mix(-yan * 0.9 * aaT, ol * 0.62 * aaG, galv), 0.0);
    kRough = mix(0.62, 0.46, galv) + pas * 0.35; kMetal = mix(0.05, 0.5, galv) * (1.0 - pas);
  } else kEski = true;
  if (!kEski) {} else
#endif
#ifndef KOY_GERCEK
  if (kD < 1.5) { // kaba taş
    vec4 t = kTas(kP, kAA);
    vec3 ton = mix(vec3(0.95, 0.97, 1.02), vec3(1.06, 1.0, 0.92), t.w) * (0.78 + 0.4 * t.z);
    kR *= mix(vec3(1.0), ton, kSol) * (0.93 + 0.12 * grain) * (0.88 + 0.22 * blot);
    kR *= 1.0 - 0.38 * t.x * kSol;                                  // kuru derz: gölge
    kR = mix(kR, kR * vec3(0.86, 0.9, 0.78), smoothstep(0.88, 0.97, t.w) * 0.4 * kSol); // liken
    kYuk = t.y * 0.5 + grain * 0.05; kBumpK = 0.16 * kYakin; kRough = 0.95;
  } else if (kD < 2.5) { // briket 40 × 20
    vec2 qq = kP / vec2(0.4, 0.2); qq.x += mod(floor(qq.y), 2.0) * 0.5;
    vec2 f = fract(qq), id = floor(qq), kn = min(f, 1.0 - f) * vec2(0.4, 0.2);
    float harc = (1.0 - smoothstep(0.004, 0.013, min(kn.x, kn.y))) * kAA;
    k = (0.88 + 0.22 * kdH(id)) * (0.84 + 0.3 * grain) * (0.88 + 0.22 * blot);
    kR *= mix(1.0, k, kSol); kR = mix(kR, kR * 0.62, harc * kSol);
    kR *= 1.0 - (1.0 - kAk) * 0.35 * kSol;
    kYuk = -harc * 0.7 + grain * 0.15; kBumpK = 0.2 * kYakin; kRough = 0.96;
  } else if (kD < 3.5) { // sıva / badana: benek, leke, çatlak, akıntı; yer yer dökülmüş (altında taş)
    float crack = kA3.a;
    kR *= mix(1.0, (0.92 + 0.14 * grain) * (0.84 + 0.28 * blot), kSol);
    kR = mix(kR, kR * vec3(0.9, 0.86, 0.76), smoothstep(0.58, 0.9, blot) * 0.55 * kSol);
    kR *= 1.0 - (1.0 - crack) * 0.42 * kYakin;
    kR *= 1.0 - (1.0 - kAk) * 0.12 * kSol;
    kYuk = grain * 0.3 + crack * 0.3; kBumpK = 0.08 * kYakin; kRough = 0.92;
    float dg = kA3.b + (kdG(kP * 4.0) - 0.5) * 0.06;
    float dok = smoothstep(0.775, 0.8, dg);
    if (dok > 0.001) { // dökük sıva: ince koyu kenar (sıva kalınlığının gölgesi), içinde kaba taş
      vec4 t = kTas(kP, kAA);
      vec3 tas = mix(kR * 0.62, vec3(0.34, 0.32, 0.28), 0.55) * (0.82 + 0.32 * t.z) * (1.0 - 0.45 * t.x) * (0.92 + 0.14 * grain);
      float ic = smoothstep(0.79, 0.815, dg);
      kR = mix(kR * mix(1.0, 0.82, dok), tas, ic * kSol);
      kYuk = mix(kYuk, -0.6 + t.y * 0.4, dok); kBumpK = 0.16 * kYakin; kRough = 0.95;
    }
  } else
#endif
  if (kD < 4.5) { // tezek kalıpları
    vec2 qq = kP / vec2(0.3, 0.13); float sira = floor(qq.y); qq.x += mod(sira, 2.0) * 0.5 + kdH(vec2(sira, 1.0)) * 0.3;
    vec2 f = fract(qq) - 0.5, id = floor(qq);
    float e = length(f * vec2(1.0, 1.25));
    float kek = smoothstep(0.56, 0.3, e);
    k = mix(mix(0.92, 0.72, kAA), 1.08, kek) * (0.82 + 0.28 * kdH(id)) * (0.88 + 0.18 * kdG(kP * 11.0));
    kR *= mix(1.0, k, kSol);
    kR = mix(kR, kR * vec3(1.25, 1.18, 0.95), smoothstep(0.7, 0.95, kdG(kP * 34.0)) * 0.35); // saman lifi
    kYuk = kek * 0.6; kBumpK = 0.22 * kYakin; kRough = 0.97;
  } else
#ifndef KOY_GERCEK
  if (kD < 5.5) { // oluklu saç: oluk (7,6 cm), levha bindirmesi, pas, galvaniz
    float s, u;
    if (kYatay) { vec2 eg = kN.xz; float L = length(eg); vec2 t = L > 0.02 ? eg / L : vec2(1.0, 0.0); s = dot(vDP.xz, vec2(-t.y, t.x)); u = dot(vDP.xz, t); }
    else { s = kP.x; u = kP.y; }
    float aaS = clamp(1.0 - fwidth(s) / 0.03, 0.0, 1.0);
    float ol = sin(s * 6.2832 / 0.076);
    float lev = floor(u / 0.9) + floor(s / 0.84) * 3.1;
    float bind = smoothstep(0.955, 1.0, fract(u / 0.9));
    float sat = max(kR.r, max(kR.g, kR.b)) - min(kR.r, min(kR.g, kR.b));
    float galv = 1.0 - smoothstep(0.03, 0.12, sat);
    vec4 pr = texture2D(uKoyAtlas, vec2(s / 2.8, u / 3.6) + 0.17);
    kR *= (0.9 + 0.1 * ol * aaS) * (0.88 + 0.16 * kdH(vec2(lev, 1.7))) * (1.0 - 0.18 * bind * kAA);
    float pas = clamp((1.0 - pr.g) * 1.3 + smoothstep(0.62, 0.86, pr.b) * 0.6, 0.0, 1.0) * (0.35 + 0.65 * galv);
    kR = mix(kR, vec3(0.22, 0.09, 0.035) * (0.7 + 0.6 * grain), pas * 0.7 * kSol);
    kYuk = ol * 0.5; kBumpK = 0.22 * aaS * kYakin; kRough = mix(0.5, 0.38, galv) + pas * 0.4; kMetal = mix(0.12, 0.55, galv) * (1.0 - pas);
  } else
#endif
  if (kD < 6.5) { // ot lifleri
    k = 0.8 + 0.3 * kdG(vec2(kP.x * 14.0, kP.y * 1.6)) + 0.12 * kdG(kP * 40.0) - 0.06;
    kR *= k; kYuk = k * 0.6; kBumpK = 0.35 * kYakin; kRough = 0.98;
  } else
#ifndef KOY_GERCEK
  if (kD < 7.5) { // toprak dam: sıkıştırılmış toprak, çatlak, çakıl, kuru ot lekesi
    float crack = kA3.a;
    k = (0.86 + 0.18 * kdG(kP * 0.7)) * (0.88 + 0.22 * grain) * (0.86 + 0.26 * blot);
    kR *= mix(1.0, k, kSol);
    kR *= 1.0 - (1.0 - crack) * 0.5 * kYakin;
    vec2 cq = kP * 14.0, cf = fract(cq) - 0.5;
    float cakil = step(0.9, kdH(floor(cq))) * (1.0 - smoothstep(0.18, 0.3, length(cf))) * kYakin * (kYatay ? 1.0 : 0.0);
    kR = mix(kR, kR * vec3(1.15, 1.12, 1.08), cakil * 0.6);
    float ot = smoothstep(0.6, 0.9, kOtL + (kdG(kP * 3.0) - 0.5) * 0.18) * (kYatay ? 1.0 : 0.0) * smoothstep(0.35, 0.75, kdG(kP * 18.0));
    kR = mix(kR, kR * vec3(1.18, 1.06, 0.72) * (0.8 + 0.4 * kdG(kP * 31.0)), ot * 0.38 * kSol);
    kYuk = grain * 0.3 + crack * 0.4; kBumpK = 0.15 * kYakin; kRough = 0.97;
  } else
#endif
  if (kD < 8.5) { // tuğla 24 × 7,5
    vec2 qq = kP / vec2(0.24, 0.075); qq.x += mod(floor(qq.y), 2.0) * 0.5;
    vec2 f = fract(qq), id = floor(qq), kn = min(f, 1.0 - f) * vec2(0.24, 0.075);
    float harc = (1.0 - smoothstep(0.004, 0.011, min(kn.x, kn.y))) * kAA;
    kR *= mix(1.0, (0.84 + 0.26 * kdH(id)) * (0.88 + 0.22 * grain), kSol);
    kR = mix(kR, vec3(0.5, 0.48, 0.44), harc * kSol);
    kYuk = -harc * 0.6; kBumpK = 0.2 * kYakin; kRough = 0.9;
  } else
#ifndef KOY_GERCEK
  if (kD < 10.5) { // kerpiç: aşınmış kerpiç tuğla, yer yer çamur sıva
    vec2 qq = kP / vec2(0.34, 0.13); float sira = floor(qq.y); qq.x += mod(sira, 2.0) * 0.5 + (kdG(vec2(kP.y * 3.0, sira)) - 0.5) * 0.2;
    vec2 f = fract(qq), id = floor(qq), kn = min(f, 1.0 - f) * vec2(0.34, 0.13);
    float e = min(kn.x, kn.y) + (kdG(kP * 14.0) - 0.5) * 0.03;
    float harc = (1.0 - smoothstep(0.003, 0.022, e)) * kAA;
    float siv = smoothstep(0.46, 0.56, kA3.b);
    kR *= mix(1.0, (0.86 + 0.24 * kdH(id)) * (0.84 + 0.3 * grain), kSol);
    kR = mix(kR, kR * 0.66, harc * (1.0 - siv) * kSol);
    kR = mix(kR, kR * vec3(1.06, 1.03, 0.98) * (0.9 + 0.18 * blot), siv * kSol);
    kR *= 1.0 - (1.0 - kAk) * 0.4 * kSol;
    kYuk = mix(smoothstep(0.0, 0.05, e) * 0.6, grain * 0.3, siv); kBumpK = 0.2 * kYakin; kRough = 0.97;
  } else
#endif
  if (kD < 11.5) { // branda: kumaş kıvrımı
    kR *= 0.86 + 0.18 * kdG(kP * vec2(2.0, 6.0)) + 0.06 * grain; kRough = 0.75;
  } else
#ifndef KOY_GERCEK
  if (kD < 12.5) { // beton
    kR *= (0.84 + 0.26 * grain) * (0.86 + 0.26 * blot);
    kR *= 1.0 - (1.0 - kA3.a) * 0.3 * kYakin;
    kYuk = grain * 0.2; kBumpK = 0.12 * kYakin; kRough = 0.95;
  } else
#endif
  { // ahşap kepenk: tahta ve damar
    float tg = fract(kP.y / 0.11);
    kR *= (0.82 + 0.3 * kdG(vec2(kP.x * 2.0, kP.y * 40.0))) * (1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.1, min(tg, 1.0 - tg))));
    kR *= 0.8 + 0.3 * kA3.b;
    kYuk = smoothstep(0.0, 0.12, min(tg, 1.0 - tg)) * 0.6; kBumpK = 0.3 * kYakin; kRough = 0.7;
  }
} else if (abs(kD - 9.0) < 0.5) { // cami camı (beşgen): koyu cam, gök yansıması
  kR = vec3(0.02, 0.025, 0.03); kCam = 1.0; kRough = 0.1; kIslakK = 0.0;
  vec3 hc = floor(vDP / vec3(7.0, 2.8, 7.0));
  float yanik = step(kdH(hc.xz + hc.y * 7.31), 0.7);
  kEmis = kGokYansi(kV, kN, uGece) + vec3(1.0, 0.72, 0.4) * uGece * yanik * (1.1 + 0.4 * kdH(hc.zx));
}
diffuseColor.rgb = kR;
float kdKarM = 0.0;
if (uKar > 0.005 && kD < 15.5 && abs(kD - 9.0) > 0.5) {
  float kN2 = kdG(vDP.xz * 0.25 + 2.3);
  float yuk = smoothstep(0.45, 0.78, vDN.y + (kN2 - 0.5) * 0.2);
  kdKarM = yuk * smoothstep(0.08, 0.88, uKar + (kN2 - 0.5) * 0.3) * 0.96;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.97, 1.00) * (0.94 + 0.06 * kN2), kdKarM);
}
float kIs = 0.0;
if (uIslak > 0.005 && kD < 47.5) {
  kIs = uIslak * (1.0 - uKar * 0.8) * kIslakK * (0.45 + 0.55 * clamp(vDN.y, 0.0, 1.0));
  diffuseColor.rgb *= mix(1.0, 0.8, kIs);
}
`;

export const KOY = { mobil: false };
let _atlas = null;
export const koyAtlasi = () => {
  if (_atlas) return _atlas;
  const t0 = performance.now();
  _atlas = atlasKur(KOY.mobil ? 256 : 512);
  console.info('koy-cephe atlas', Math.round(performance.now() - t0), 'ms');
  return _atlas;
};

// köy yapılarının tek malzemesi (köşe rengi × desen); userData.gece/kar/islak: koyGeceAyarla vb.
export function koyMalzemesiKur({ mobil = false, gercek = false } = {}) {
  KOY.mobil = !!mobil;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 });
  m.userData.gece = { value: 0 };
  m.userData.kar = { value: 0 };
  m.userData.islak = { value: 0 };
  const atlas = koyAtlasi();
  if (gercek) koyFotoYukle();
  m.onBeforeCompile = (sh) => {
    if (gercek) sh.uniforms.uKoyFoto = FOTO;
    sh.uniforms.uGece = m.userData.gece;
    sh.uniforms.uKar = m.userData.kar;
    sh.uniforms.uIslak = m.userData.islak;
    sh.uniforms.uKoyAtlas = { value: atlas };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float desen;\nvarying float vDesen;\nvarying vec3 vDP;\nvarying vec3 vDN;\nvarying float vUz;\nvarying vec3 vKW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // +128 / +64: yüz 512 m'lik dilim çizgisini kesiyor (koy-yapilari.js Kurucu.dilim), desen koordinatı yarım dilim kayar
        float kdZ = step(127.5, desen), kdX = step(63.5, desen - 128.0 * kdZ);
        vDesen = desen - 128.0 * kdZ - 64.0 * kdX;
        #ifdef USE_INSTANCING
        mat4 kdM = modelMatrix * instanceMatrix;
        #elif defined(USE_BATCHING)
        mat4 kdM = modelMatrix * batchingMatrix;
        #else
        mat4 kdM = modelMatrix;
        #endif
        vec4 kdW = kdM * vec4(transformed, 1.0);
        vKW = kdW.xyz;
        vUz = length(kdW.xyz - cameraPosition);
        vDP = vec3(mod(kdW.x + 256.0 * kdX, 512.0), kdW.y - 1536.0, mod(kdW.z + 256.0 * kdZ, 512.0)); // büyük koordinatta karma sayı bozulmasın
        vDN = normalize(mat3(kdM) * normal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + (KOY.mobil ? '#define KOY_MOBIL\n' : '') + (gercek ? '#define KOY_GERCEK\n' : '') + (DOGU ? '#define KOY_DOGU\n' : '') + ORTAK)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + RENK_KODU + (gercek ? '\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(0.98, 1.0, 1.04), 0.3 * uKar * (1.0 - kdKarM)); // karlı kapalı havada taş soğuk görünür' : ''))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (kRough >= 0.0) roughnessFactor = kRough;
        if (kCam > 0.5) roughnessFactor = 0.08;
        roughnessFactor = mix(roughnessFactor, kD > 4.5 && kD < 5.5 ? 0.18 : 0.42, kIs);
        if (kdKarM > 0.01) roughnessFactor = mix(roughnessFactor, 0.9, kdKarM);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, kMetal * (1.0 - kdKarM));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifndef KOY_MOBIL\nnormal = kTumsek(-vViewPosition, normal, kYuk, kBumpK * (1.0 - step(0.5, kdKarM))); // koşula alma: dal sınırında türev tanımsız, siyah nokta çıkar\n#endif' + (gercek ? '\nif (dot(kEg, kEg) > 1e-8) normal = normalize(normal - mat3(viewMatrix) * (kTu * kEg.x + kTv * kEg.y) * (1.0 - 0.8 * kdKarM));' : ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += kEmis;${gercek ? `
        // yerden duvara vuran ışık (yazın sıcak toprak, kışın soğuk kar): gölgedeki yüzler yalnız mavi gökle aydınlanıp lacivert kalmasın
        totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.17, 0.145, 0.115), vec3(0.125, 0.14, 0.165), uKar) * (0.62 - 0.5 * vDN.y) * (1.0 - uGece) * (1.0 - 0.6 * uIslak) * (1.0 - metalnessFactor);` : ''}
        if (kdKarM > 0.01) totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * kdKarM;`)
      // son güvenlik: ışık hesabından bozuk değer çıkarsa siyah nokta yerine yüzeyin düz rengi
      .replace('#include <opaque_fragment>', 'float kSon = dot(outgoingLight, vec3(1.0));\nif (isnan(kSon) || isinf(kSon) || kSon < 0.0) outgoingLight = diffuseColor.rgb * 0.5;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'koy-yapilari-9' + (KOY.mobil ? 'm' : '') + (gercek ? 'g8' : '') + (DOGU ? 'd' : '');
  return m;
}
