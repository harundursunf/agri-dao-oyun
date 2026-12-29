// Ekili arazi: uydu örtüsünün "ekili" dediği yerler (ESA WorldCover 40) şerit şerit tarlalara bölünür ve mevsime göre boyanır.
//   ilkbahar: yeşil ekin, sürülmüş toprak, yonca, çiçekli nadas · yaz: altın başak, biçilmiş anız, yonca · sonbahar: soluk anız, yeni sürülmüş toprak, filiz
//   kış: karın altından görünen karık ve anız. Şeritlerin yeri dünya konumundan hesaplanır (veri yok); hangi noktanın ekili olduğu ağın ekiliM niteliğinden gelir.
//   tarlaOrtuBagla(m): arazi malzemesine ekler (dokuEkle'li malzemeler; sahne.js) · TARLA_GLSL: aynı bölme 3B ekinde de kullanılır (ekin.js)
//   TARLA_U.mevsim: 0 ilkbahar, 1 yaz, 2 sonbahar, 3 kış (tarla.js günceller; gölgelendirici yeniden derlenmez)
import { AYAR } from './sahne.js'; // stiller/ortak.js alınmaz: tarayıcısız denemeler sahne.js'i açabilsin (orada 'three' adı çözülmez)

export const MEVSIM_NO = { ilkbahar: 0, yaz: 1, sonbahar: 2, kis: 3 };
export const TARLA_U = (globalThis.__agridaTarlaU ??= { mevsim: { value: 1 } });

// tarlaParca(p) → x: tür (0 sürülmüş, 1 anız, 2 yeşil ekin, 3 olgun, 4 yonca, 5 nadas, 6 filiz) · y: tarla sınırına uzaklık (m) · z: tarlanın tonu 0..1 · w: sıra ekseni (m)
export const TARLA_GLSL = `uniform float uMevsimT;
float tvH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tvN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(tvH(i), tvH(i + vec2(1.0, 0.0)), u.x), mix(tvH(i + vec2(0.0, 1.0)), tvH(i + vec2(1.0, 1.0)), u.x), u.y); }
vec4 tarlaParca(vec2 p) {
  vec2 b = floor((p + 24.0 * vec2(sin(p.y * 0.011), sin(p.x * 0.013))) / 340.0); // komşu tarlaların aynı yöne sürüldüğü blok
  float a = tvH(b + 3.1) * 3.1416, c = cos(a), s = sin(a);
  vec2 q = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
  float W = mix(24.0, 50.0, tvH(b + 7.7)), L = mix(110.0, 210.0, tvH(b + 1.3)), i = floor(q.x / W);
  float y = q.y + tvH(vec2(i, b.x + b.y * 7.0)) * L, j = floor(y / L);
  vec2 k = vec2(i, j) + b * 17.0, f = vec2(q.x - i * W, y - j * L);
  float h = tvH(k + 0.5), d = min(min(f.x, W - f.x), min(f.y, L - f.y)), t;
  if (uMevsimT < 0.5) t = h < 0.56 ? 2.0 : h < 0.74 ? 0.0 : h < 0.88 ? 4.0 : 5.0;
  else if (uMevsimT < 1.5) t = h < 0.50 ? 3.0 : h < 0.70 ? 1.0 : h < 0.86 ? 4.0 : 5.0;
  else if (uMevsimT < 2.5) t = h < 0.40 ? 1.0 : h < 0.74 ? 0.0 : h < 0.88 ? 6.0 : 5.0;
  else t = h < 0.42 ? 0.0 : h < 0.74 ? 1.0 : h < 0.90 ? 6.0 : 5.0;
  return vec4(t, d, tvH(k + 9.5), q.x);
}`;

// taban: arazinin kendi rengi · m: ekili oranı · px: piksel başına metre · cikan: karın üstünde görünen pay
const BOYA_GLSL = `vec3 tarlaBoya(vec3 taban, vec2 p, float m, float px, float zaman, out float cikan) {
  vec4 t = tarlaParca(p); float n1 = tvN(p * 0.045 + 3.0), n2 = tvN(p * 0.8), n3 = tvN(p * 3.1), ton = 0.84 + 0.32 * t.z, soluk = step(1.5, uMevsimT);
  float yakin = 1.0 - smoothstep(0.07, 0.26, px), orta = 1.0 - smoothstep(0.5, 2.2, px), sira = 0.5 + 0.5 * sin(t.w * 8.4 + (n2 - 0.5) * 0.8) * yakin;
  float iz = smoothstep(0.42, 0.16, abs(abs(fract(t.w / 13.0) - 0.5) * 13.0 - 0.9)) * (1.0 - smoothstep(0.25, 1.1, px)); // traktör izi
  float gecis = 1.0 + 0.07 * sin(t.w * 1.05) * orta;
  vec3 toprak = mix(vec3(0.098, 0.066, 0.043), vec3(0.205, 0.146, 0.098), sira * 0.62 + n3 * 0.2 * yakin + n1 * 0.3) * mix(vec3(1.0), vec3(1.22, 1.2, 1.16), step(uMevsimT, 1.5));
  vec3 aniz = mix(vec3(0.31, 0.238, 0.12), vec3(0.52, 0.418, 0.228), 0.2 + 0.3 * n1 + 0.28 * sira + 0.22 * n2) * mix(vec3(1.0), vec3(0.8, 0.82, 0.88), soluk);
  vec3 r;
  if (t.x < 0.5) r = toprak;
  else if (t.x < 1.5) r = aniz;
  else if (t.x < 2.5) r = mix(mix(vec3(0.082, 0.165, 0.034), vec3(0.185, 0.305, 0.07), 0.25 + 0.45 * n1 + 0.3 * n3 * yakin), toprak, 0.25 * (1.0 - sira) * yakin);
  else if (t.x < 3.5) r = mix(vec3(0.42, 0.285, 0.085), vec3(0.70, 0.505, 0.18), 0.22 + 0.4 * n1 + 0.2 * n3 * yakin + 0.18 * orta * (0.5 + 0.5 * sin(p.x * 0.28 + p.y * 0.19 + zaman * 2.4)));
  else if (t.x < 4.5) r = mix(vec3(0.052, 0.118, 0.026), vec3(0.115, 0.215, 0.05), 0.3 + 0.5 * n2 * orta + 0.2 * n1);
  else if (t.x < 5.5) r = mix(taban, uMevsimT < 0.5 ? vec3(0.17, 0.215, 0.07) : vec3(0.27, 0.215, 0.12), 0.3 + 0.45 * n1);
  else r = mix(toprak, vec3(0.135, 0.235, 0.055), 0.32 + 0.4 * sira * yakin);
  if (t.x > 1.5 && t.x < 4.5) r = mix(r, toprak, iz * 0.7); else r *= 1.0 - 0.14 * iz;
  r *= ton * gecis;
  if (t.x > 1.5 && t.x < 3.5) r *= 1.0 - 0.34 * (1.0 - smoothstep(5.0, 13.0, distance(p, cameraPosition.xz))); // üç boyutlu sapların dibi gölgeli
  if (px < 0.07) r *= 1.0 + (tvN(p * 10.0) + tvN(p * 27.0) - 1.0) * (t.x < 0.5 ? 0.62 : 0.5) * (1.0 - smoothstep(0.012, 0.07, px)); // yakında kesek, sap, yaprak kırıntısı
  if (uMevsimT < 0.5 && px < 0.2 && t.x > 1.5) { float g = step(0.972, tvH(floor(p * 5.0))) * smoothstep(0.52, 0.72, tvN(p * 0.05 + 11.0)) * smoothstep(0.006, 0.016, px) * (1.0 - smoothstep(0.06, 0.2, px)); r = mix(r, vec3(0.56, 0.028, 0.014), g * step(length(fract(p * 5.0) - 0.5), 0.36)); } // uzaktaki gelincik (yakındaki 3B: ekin.js)
  float ic = smoothstep(0.3 - px * 0.5, 1.0 + px * 0.5, t.y); // sınırdaki otlu an
  r = mix(taban * (uMevsimT < 0.5 ? vec3(0.74, 0.92, 0.62) : vec3(0.86, 0.82, 0.72)), r, ic);
  // kışın karın altından: sürülmüş toprağın karık sırtları, anızın sapları, sınırdaki kuru ot
  cikan = t.x < 0.5 ? 0.15 + 0.10 * t.z + 0.30 * smoothstep(0.6, 1.0, sira) * yakin : t.x < 1.5 ? 0.24 + 0.12 * t.z + 0.24 * smoothstep(0.45, 0.8, n3) * yakin : t.x > 5.5 ? 0.07 + 0.06 * sira : 0.05 + 0.10 * n2;
  cikan = m * mix(0.32, cikan * (0.7 + 0.6 * n1), ic);
  return mix(taban, r, m);
}`;

// Telefon: genel arazi gölgelendiricisi görünmeyecek rengi hesaplamaz, görüntü aynı kalır. Üç kestirme:
//   dkGor: kar yeri tam kapatmışsa (kış, eğim ~30° altı) alttaki toprak, kaya, kasaba ve köy boyası atlanır; yalnız tümsek ve kar rengi kalır.
//   dkKaya: düz ve pürüzü düşük yerde kaya payı zaten sıfırdır; kaya adası, çatlak ve kaya rengi hesaplanmaz.
//   gercekM: altı köy için altı ayrı geçiş eğrisi yerine en yakın sınırın tek eğrisi (açık alanlarda w = 1, kapalıda uzaklık hep eksi).
// Metin stiller/ortak.js ile birlikte değişir: aranan satırlardan biri yoksa gölgelendirici olduğu gibi kalır ve uyarı yazılır.
const HIZLI = [
  ['float dkT = 1.0;', `float dkKarN = 0.5, dkKarY = 0.0;
        if (uHavaKar > 0.005) { dkKarN = dkN(vDk.xz * 0.065 + 4.1); dkKarY = smoothstep(0.42, 0.76, vDkN.y + (dkKarN - 0.5) * 0.22); }
        bool dkGor = uHavaKar < 0.7 || dkKarY < 0.9999 || vEkili > 0.2;
        float dkT = 1.0; if (dkGor) {`],
  ['diffuseColor.rgb *= dkT;', 'diffuseColor.rgb *= dkT; }'],
  ['vec2 cz = vDk.xz +', `dkTumsekK = 0.9 * (1.0 - smoothstep(0.3, 1.1, px)) * (1.0 - smoothstep(0.4, 0.7, egim));
          if (dkGor || dkTumsekK > 0.001) {
          vec2 cz = vDk.xz +`],
  ['float kN = dkF(cz / 11.0 + 5.3);', `float kN = dkF(cz / 11.0 + 5.3);
          bool dkKaya = egim > 0.04 || egim + (kN - 0.5) * 0.36 > 0.11 || vDk.y > 2350.0;
          if (!dkKaya) { if (dkTumsekK > 0.001) dkYuk = dkNh(cz / 6.0) * 0.2 * yakinO; } else {`],
  ['vec3 kayaR = mix(', 'if (dkGor) { vec3 kayaR = mix('],
  ['diffuseColor.rgb = mix(diffuseColor.rgb, kayaR, kayaM);', 'diffuseColor.rgb = mix(diffuseColor.rgb, kayaR, kayaM); }'],
  ['- catlak * 0.06); }', '- catlak * 0.06); } } }'],
  ['diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10', 'if (dkGor) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10'],
  ['vec4 sZ = texture2D(tSehirZ, (vDk.xz - uSehirK.xy) / uSehirK.zw); float sehirM = sZ.a * smoothstep(0.72, 0.9, vDkN.y);',
    'vec4 sZ = vec4(0.0); float sehirM = 0.0; if (dkGor) { sZ = texture2D(tSehirZ, (vDk.xz - uSehirK.xy) / uSehirK.zw); sehirM = sZ.a * smoothstep(0.72, 0.9, vDkN.y); }'],
  ['float koyG = gercekM(vDk.xz) * smoothstep(0.80, 0.95, vDkN.y), koyOt = 0.5;', 'float koyG = 0.0, koyOt = 0.5; if (dkGor && vDkN.y > 0.80) koyG = gercekM(vDk.xz) * smoothstep(0.80, 0.95, vDkN.y);'],
  ['float m = 0.0; for', 'float m = -1e9; for'],
  ['m = max(m, a.w * (1.0 - smoothstep(a.z - 60.0, a.z, distance(p, a.xy)))); } return m; }', 'm = max(m, a.z * a.w - distance(p, a.xy)); } return smoothstep(0.0, 60.0, m); }'],
  ['float kN2 = dkN(vDk.xz * 0.065 + 4.1);', 'float kN2 = dkKarN;'],
  ['float yukari = smoothstep(0.42, 0.76, vDkN.y + (kN2 - 0.5) * 0.22);', 'float yukari = dkKarY;'],
];
export function araziHizlandir(f) {
  if (!f.includes('uniform sampler2D uDkN;')) return f; // yalnız pürüzü resimden okuyan (telefon) gölgelendirici
  let y = f; for (const [a, b] of HIZLI) { const i = y.indexOf(a); if (i < 0) { console.warn('arazi kestirmesi uygulanamadı, satır yok:', a.slice(0, 60)); return f; } y = y.slice(0, i) + b + y.slice(i + a.length); }
  return y;
}

// Köy dere yatağının sık ağında (koy-ince-zemin.js, yatakM niteliği) kaya kabartmasının eğime bağlı payı söner: o pay eğimin ekran türevinden
// çıkıyor, 2 m'lik üçgenlerde eğim çabuk değişince her üçgen ayrı ton alıyor, yamaçta keskin kenarlı koyu lekeler görünüyordu.
const YATAK_CAPA = 'float ince = mix(0.5,', KAR_ONCE = 'float dkKarM = 0.0;', KAR_SON = 'diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);';
// Yatağın kendi boyası (yatakT: x = tabanın payı, + kuru çakıl, − sulu; y = çıplak toprak kıyı). Köşe rengi yetmiyordu: köyün içindeki toprak boyası ve ot dokusu onu örtüyor,
// kuru yatak çevresiyle aynı görünüyordu. y eksiyse bazalt yarın dibi: koyu kızıl kahve cüruf toprağı (Esnemez fotoğrafları). Karda rüzgâr alan kıyı yer yer açık kalır, taban hafif gölgeli: yatak kışın da seçilir.
const YATAK_BOYA = `if (abs(vYatakT.x) + vYatakT.y > 0.01) {
          float yA = dkN(vDk.xz * 0.55 + 7.3), yB = dkN(vDk.xz * 2.7 + 1.9), yT = abs(vYatakT.x), yU = 1.0 - smoothstep(0.10, 0.45, length(fwidth(vDk.xz)));
          vec3 cakil = mix(vec3(0.270, 0.222, 0.165), vec3(0.405, 0.348, 0.270), yA) * mix(1.0, 0.74 + 0.52 * yB, yU), yas = mix(vec3(0.130, 0.120, 0.072), vec3(0.215, 0.190, 0.120), yA) * mix(1.0, 0.82 + 0.36 * yB, yU);
          vec3 kiyi = mix(vec3(0.150, 0.100, 0.066), vec3(0.265, 0.185, 0.122), dkN(vec2(vDk.x + vDk.z, vDk.y * 6.0) * 0.45)) * mix(1.0, 0.80 + 0.40 * yB, yU);
          diffuseColor.rgb = mix(diffuseColor.rgb, kiyi, clamp(vYatakT.y, 0.0, 1.0) * (0.62 + 0.34 * yA));
          diffuseColor.rgb = mix(diffuseColor.rgb, vYatakT.x > 0.0 ? cakil : yas, smoothstep(0.15, 0.75, yT + (yB - 0.5) * 0.35 * yU) * 0.88);
        }
        if (vYatakT.y < -0.01) {
          float cA = dkN(vDk.xz * 0.47 + 5.1), cB = dkN(vDk.xz * 3.1 + 8.7), cU = 1.0 - smoothstep(0.10, 0.45, length(fwidth(vDk.xz)));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.066, 0.045, 0.035), vec3(0.148, 0.092, 0.060), cA) * mix(1.0, 0.70 + 0.60 * cB, cU), 0.9 * smoothstep(0.10, 0.62, -vYatakT.y + (cA - 0.5) * 0.55 + (cB - 0.5) * 0.25 * cU));
        }`;
function yatakBagla(s) {
  if (!s.fragmentShader.includes(YATAK_CAPA) || !s.fragmentShader.includes('float kayaY')) return; const boya = s.fragmentShader.includes(KAR_ONCE) && s.fragmentShader.includes(KAR_SON);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float yatakM;\nattribute vec2 yatakT;\nvarying float vYatakM;\nvarying vec2 vYatakT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYatakM = yatakM; vYatakT = yatakT;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vYatakM;\nvarying vec2 vYatakT;').replace(YATAK_CAPA, `kayaY *= 1.0 - vYatakM;\n          ${YATAK_CAPA}`);
  if (boya) s.fragmentShader = s.fragmentShader.replace(KAR_ONCE, `${YATAK_BOYA}\n        ${KAR_ONCE}`).replace(KAR_SON, `if (abs(vYatakT.x) + vYatakT.y > 0.01) { dkKarM *= 1.0 - 0.80 * clamp(vYatakT.y, 0.0, 1.0) * smoothstep(0.34, 0.60, dkN(vDk.xz * 0.42 + 3.1) + 0.12 * (dkN(vDk.xz * 2.1) - 0.5)); karRenk *= 1.0 - 0.17 * min(1.0, abs(vYatakT.x)); }\n          if (vYatakT.y < -0.01) dkKarM *= 1.0 - 0.86 * smoothstep(0.42, 0.72, -vYatakT.y * 0.8 + (dkN(vDk.xz * 0.42 + 3.1) - 0.5) * 0.8 + (dkN(vDk.xz * 2.1) - 0.5) * 0.25);\n          ${KAR_SON}`);
}

export function tarlaOrtuBagla(m) {
  if (!m) return m;
  if (AYAR.mobil && AYAR.bitkiOran <= 0.4) { // telefonda düşük kalite (ornek.js bitkiOran 0,4): tarla yok
    const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { eski?.call(this, s, r); yatakBagla(s); }; m.customProgramCacheKey = function () { return (eskiK?.call(this) ?? '') + 'yatak4'; };
    return m;
  }
  const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey, CAPA = 'float dkKarM = 0.0;', KAR = 'diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);';
  m.onBeforeCompile = function (s, r) {
    eski?.call(this, s, r); yatakBagla(s); if (!s.fragmentShader.includes(CAPA) || !s.vertexShader.includes('vDk = ')) return; // dokuEkle'siz üslup: dokunma
    s.uniforms.uMevsimT = TARLA_U.mevsim; const sehir = /float sehirM\b/.test(s.fragmentShader) ? ' * (1.0 - sehirM)' : ''; // kasaba içi zeminde (sehir-zemin.js) tarla olmaz
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ekiliM;\nvarying float vEkili;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEkili = ekiliM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vEkili;\n${TARLA_GLSL}\n${BOYA_GLSL}`)
      .replace(CAPA, `float tarlaCikan = 0.0, tPx = length(fwidth(vDk.xz));
        if (vEkili > 0.08) {
          float tm = smoothstep(0.40, 0.60, vEkili + (dkN(vDk.xz * 0.07 + 2.0) - 0.5) * 0.36) * smoothstep(0.80, 0.93, vDkN.y)${sehir};
          if (tm > 0.004) diffuseColor.rgb = tarlaBoya(diffuseColor.rgb, vDk.xz, tm, tPx, uHavaZaman, tarlaCikan);
        }
        ${CAPA}`)
      .replace(KAR, `dkKarM *= 1.0 - tarlaCikan;\n          ${KAR}`);
    if (AYAR.mobil && !this?.userData?.tamMetin) s.fragmentShader = araziHizlandir(s.fragmentShader); // tamMetin: metni sonradan kendi değiştiren malzeme (agridagi-uzak.js)
  };
  m.customProgramCacheKey = function () { return (eskiK?.call(this) ?? '') + 'tarlaova7' + (AYAR.mobil && !this?.userData?.tamMetin ? 'h1' : ''); };
  return m;
}
