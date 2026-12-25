// Hamur, Karlıca köyü: Şoşik Kalesi yıkıntısı, oturduğu kayalığın yarları, eteğindeki döküntü taşlar ve çıkış patikası. Kodla çizim.
// KAYNAKTAN (Y. Çetin, "Ağrı ve Çevresinde Osmanlı Döneminde Mimari Yapılaşma", dergipark 28897, V-2): köye hâkim kayalıkta, üç yanı uçurum; iç kale 10 × 20 m, dikdörtgen;
//   taşları "yumru biçimli" ve özenli işçilikli; içi yıkık, bazı bölmelerin kalıntısı duruyor; batı cephesinde 10 m genişliğindeki duvar ayakta, köşeleri hafif pahlı;
//   dış surlar moloz taş ve horasan harçlı, batıda birer metre genişliğinde iki burç kalıntısı; iç kalenin dışında, kuzeybatıda düzgün kesme taştan, beşik tonozlu, girişi ve üstü yıkılmış küçük yapı;
//   kaleye çıkmak için blok taşlardan basamaklar.
// UYDUDAN ölçülen: iç kalenin yeri, yönü, 17,7 × 12 m tabanı ve bölme duvarlarının yeri; yüksek duvarın kuzey-kuzeybatıya bakan uzun duvar olduğu, tepesinin basamaklı biçimi (gölgesinden: batıda alçak, doğu ucunda en yüksek)
//   ve içinden ışık geçen tek açıklığı; yarın batı ve kuzey üst kenarı; doğu ve kuzeydoğudaki kaya çıkıntılarının çizgisi; yarın dibindeki taşlık; patikanın kaleye yakın bölümü.
//   Köyden çekilmiş bir fotoğraftan: yarın düşey oluklu, kahverengi yüzü ve yaklaşık boyu; üstündeki otlu, taşlı yamaç.
// TAHMİN: duvar boyları (8–12 m; gölgenin boyundan), duvar kalınlıkları, taşların ölçüsü ve rengi, alçak duvarların tek tek boyu, güneydeki giriş boşluğu, dış surun izi, iki burcun ve tonozlu yapının tam yeri ve ölçüsü
//   (uydudaki silik izlerden), basamakların yeri, dökülmüş taşların tek tek yeri, yarın çıkıntıları, patikanın köye yakın bölümü.
// ÇİZİLMEYEN: kaynakta geçen "kör kuyu" oyukları, dere tarafındaki geçit ve karşı tepedeki gözetleme kulesi (yerleri bilinmiyor). Tabela yok; tarih ve yaptıran adı yazılmaz.
// Arazi: araclar/ilce/hamur/duz-sosik.mjs yarın içindeki düğümleri düzlüğe, dışındakileri dibe çeker; aradaki dik yüzü bu dosya örter.
//   SOSIK_YER | sosikVeri(sehir): dunyaKur'dan önce | sosikBos(x, z) | sosikKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';

// ===== yardımcılar =====
const sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ara = (a, b, t) => a + (b - a) * t;
const rast = (x, z = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const gur = (x, z = 0) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return ara(ara(rast(i, j), rast(i + 1, j), u), ara(rast(i, j + 1), rast(i + 1, j + 1), u), v); };
const uzak = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const uzakYol = (x, z, p) => { let e = 1e9; for (let i = 1; i < p.length; i++) e = Math.min(e, uzak(x, z, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1])); return e; };
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const cizgide = (L, t) => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t <= L[i][0]) return ara(L[i - 1][1], L[i][1], (t - L[i - 1][0]) / (L[i][0] - L[i - 1][0] || 1)); return L.at(-1)[1]; }; // [[t, değer] …]
const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, glsl = (h) => `vec3(${rgb(h).map((v) => v.toFixed(4)).join(', ')})`, carp = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ===== yerler (dünya metresi: x doğu, z güney) =====
const KOK = [16460, 2300, 8680]; // çizimin başlangıç noktası (köşe sayıları küçük kalsın)
export const SOSIK_YER = [{ ad: 'Şoşik Kalesi', x: 16460, z: 8690, r: 260 }];
// iç kale: a uzun kenar boyunca doğuya, b güneye (m); köşesi kuzeybatıda
const KO = [16464.5, 8672.7], KU = [0.943, -0.333], K = (a, b) => [KO[0] + KU[0] * a - KU[1] * b, KO[1] + KU[1] * a + KU[0] * b];
const kaleAB = (x, z) => { const dx = x - KO[0], dz = z - KO[1]; return [dx * KU[0] + dz * KU[1], -dx * KU[1] + dz * KU[0]]; };
// yarın üst kenarı, güneyden kuzeye, sonra doğuya: [x, z, üst kot]; sol yan (batı, kuzey) uçurum
const KENAR = [[16449, 8834, null], [16443, 8822, 2266], [16434, 8804, 2267], [16424, 8786, 2268.5], [16417, 8768, 2270.5], [16417, 8752, 2273.5], [16420, 8736, 2277.5], [16430, 8724, 2284], [16434, 8708, 2288.5], [16428, 8692, 2289.5], [16430, 8674, 2292], [16430, 8658, 2293], [16425, 8646, 2293.5], [16432, 8626, 2294.5], [16436, 8614, 2291], [16445, 8605, 2285], [16455, 8597, 2276], [16467, 8583, 2261], [16477, 8571, 2243], [16490, 8574, 2236.5], [16503, 8581, null]];
const DERIN = 26; // yar üstü düzlüğü kenardan bu kadar içeride araziye kavuşur
// kuzeydoğu ve doğudaki kaya çıkıntıları: [x, z, boy]; sol yan (kuzey) dik yüz
const CIKINTI = [
  [[16487, 8661, 0], [16494, 8661, 4], [16503, 8662.5, 5.5], [16512, 8662, 4.5], [16519, 8658, 0]],
  [[16488, 8641, 0], [16496, 8643.5, 5], [16505, 8644, 7], [16515, 8638.5, 6], [16524, 8632, 4], [16531, 8628, 0]],
  [[16501, 8609, 0], [16508, 8611, 4], [16517, 8611.5, 5], [16527, 8609, 4], [16534, 8606, 0]],
  [[16526, 8618, 0], [16533, 8619.5, 4], [16541, 8620, 5], [16549, 8617, 0]],
  [[16542, 8690, 0], [16549, 8689, 5], [16557, 8687.5, 9], [16564, 8686, 12], [16571, 8686, 9], [16579, 8686.5, 0]],
];
const TASLIK = [[16343, 8672], [16370, 8668], [16400, 8664], [16405, 8700], [16402, 8735], [16388, 8757], [16362, 8742], [16345, 8712]]; // yarın dibindeki iri taşlık
export const PATIKA = [[16456, 8925], [16455.5, 8903], [16457, 8881], [16463, 8859], [16456, 8842], [16449, 8826], [16441, 8800], [16437, 8784], [16436, 8767], [16438, 8752], [16441, 8738], [16446, 8723], [16453, 8710], [16462, 8699], [16470, 8690.5], [16474.2, 8683]];
const BASAMAK = [0.905, 0.985]; // patikanın bu aralığında blok taş basamaklar (boyun oranı)
const TONOZ = { o: [16454.4, 8665.9], u: [0.97, -0.24], hu: 2.05, hv: 3.1 }; // kuzeybatıdaki küçük yapı: u genişliği, tonozun ekseni kuzey-güney
const BURC = [[16445, 8675.8], [16445.8, 8684.6]], SUR = [[[16463.2, 8672.9], [16457.5, 8672.4], [16449.5, 8672.6], [16446.6, 8674.2]], [[16445.6, 8678.2], [16446.2, 8682.4]], [[16447.4, 8686.4], [16451.5, 8690.5], [16456, 8692.4]]]; // dış surun izi
const TEPE = [[16428, 8640], [16437, 8612], [16463, 8592], [16490, 8612], [16504, 8650], [16506, 8690], [16490, 8712], [16452, 8770], [16441, 8830], [16430, 8800], [16417, 8764]];

export const sosikBos = (x, z) => x > 16335 && x < 16585 && z > 8560 && z < 8930 && (icinde(x, z, TEPE) || icinde(x, z, TASLIK) || uzakYol(x, z, KENAR) < 14 || uzakYol(x, z, PATIKA) < 3 || CIKINTI.some((p) => uzakYol(x, z, p) < 8));

export function sosikVeri(sehir) { // köyün evleri köy verisinden gelir (kalenin yerindeki sahte ev köy dosyasında silinir); burada yalnız ağaçsız alan. Başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.hamurSosik || !(sehir.yollar?.some((y) => y.ad === 'Patnos - Hamur yolu') || sehir.binalar.some((b) => b.id === 'k2292400120'))) return 0; // ikincisi Karlıca'nın kimliği: stüdyo verisinde köy evleri de bu listede
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return true; const p = Array.isArray(b.p[0]) ? b.p : Array.from({ length: b.p.length / 2 }, (_, i) => [b.p[i * 2], b.p[i * 2 + 1]]), [a, c] = kaleAB(p.reduce((t, q) => t + q[0] / p.length, 0), p.reduce((t, q) => t + q[1] / p.length, 0)); return !(a > 0 && a < 18 && c > 0 && c < 12); });
  (sehir.agacOlculu ??= []).push(TEPE.flat(), TASLIK.flat()); sehir.hamurSosik = true; return once - sehir.binalar.length;
}

// ===== malzemeler =====
const tek = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const FOTO = { kaya: { value: tek(125, 101, 76) }, moloz: { value: tek(130, 115, 95) } }; let _foto = null;
const fotoYukle = () => (_foto ??= typeof document === 'undefined' ? Promise.resolve() : Promise.all([doku('saray_kaya_renk'), doku('saray_sur_renk')]).then(([a, b]) => { if (a) FOTO.kaya.value = a; if (b) FOTO.moloz.value = b; }).catch(() => 0)); // depodaki CC0 dokular (KAYNAKLAR.md)
const U = () => ({ uKar: HAVA_U.kar, uIslak: HAVA_U.islaklik, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var, tKaya: FOTO.kaya, tMoloz: FOTO.moloz });
const ORTAK = `uniform sampler2D tKarFoto, tKaya, tMoloz; uniform float uKar, uIslak, uKarFotoVar; varying vec4 vK; varying vec3 vYer; float kKar = 0.0; vec2 kE = vec2(0.0);
  ${KAR_RENK_GLSL}
  float nH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float nN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(nH(i), nH(i + vec2(1.0, 0.0)), u.x), mix(nH(i + vec2(0.0, 1.0)), nH(i + vec2(1.0, 1.0)), u.x), u.y); }
  float nL(vec2 p) { return dot(texture2D(tKaya, p).rgb, vec3(0.3, 0.59, 0.11)) / 0.146; } // kaya fotoğrafının parlaklığı (ortalaması 1)
  float karPay(float yukari) { float n = nN(vYer.xz * 0.4 + 4.1) * 0.6 + nN(vYer.xz * 0.065) * 0.4, yuk = smoothstep(0.42, 0.78, yukari + (n - 0.5) * 0.5), ort = smoothstep(0.08, 0.88, uKar + (n - 0.5) * 0.32); return mix(yuk * ort * 0.96, yuk, smoothstep(0.4, 0.74, uKar)); }`;
const KAR_SON = `if (uKar > 0.005) { kKar = karPay(yukari); c = mix(c, kisKarRengi(vYer.xz + vec2(${KOK[0].toFixed(1)}, ${KOK[2].toFixed(1)})), kKar); }`;
const KOSE = ['#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vYer;'], KOSE2 = ['#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vYer = transformed;'];
// taşın yüzündeki küçük eğim (kE: yüz boyunca, yukarı) ekrandaki türevle değil köşe koordinatıyla uygulanır
const EGIM = `#include <normal_fragment_maps>\n{ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a), g = (dFdx(vK.x) * r1 + dFdy(vK.x) * r2) * sign(dot(a, r1)); if (dot(g, g) < 1e-12) g = cross(normal, viewMatrix[1].xyz + vec3(1e-3, 0.0, 0.0)); g = normalize(g); normal = normalize(normal + (g * kE.x + cross(normal, g) * kE.y) * (1.0 - kKar)); }`;
const PARLA = ['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (kKar > 0.01) totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * kKar * (uKarFotoVar > 0.5 ? 0.3 : 1.0);'], PURUZ = ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.6, uIslak * 0.6), 0.9, kKar);'];
const yukle = (s, renk, egim) => { Object.assign(s.uniforms, U()); s.vertexShader = s.vertexShader.replace(...KOSE).replace(...KOSE2); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ORTAK}`).replace('#include <color_fragment>', `#include <color_fragment>\n${renk}`).replace(...PURUZ).replace(...PARLA); if (egim) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', EGIM); };

// yar, çıkıntı ve iri doğal taşlar. aK: yar boyunca m, kenardan aşağı m, yüzün boyu m, tür (0 yar, 1 kopmuş taş)
function kayaMalzeme(mobil) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true });
  m.onBeforeCompile = (s) => yukle(s, `
    vec3 gN = cross(dFdx(vYer), dFdy(vYer)); float yukari = abs(gN.y) / max(length(gN), 1e-9), kPx = max(length(dFdx(vYer)), length(dFdy(vYer))), ince = 1.0 - smoothstep(0.06, 0.4, kPx), orta = 1.0 - smoothstep(0.5, 2.2, kPx);
    vec3 c = diffuseColor.rgb; float u = vK.x, v = vK.y; vec2 w = vK.w < 0.5 ? vec2(u, v) : (yukari > 0.6 ? vYer.xz : vec2(vYer.x + vYer.z, vYer.y));
    float f1 = nL(w / 6.1), f2 = ${mobil ? '1.0' : 'mix(1.0, nL(w.yx / 1.9 + 0.31), ince)'}, n0 = nN(w * vec2(0.11, 0.06)), n1 = nN(w * vec2(0.62, 0.2) + 7.0), n2 = nN(w * 2.3);
    if (vK.w < 0.5) {
      // düşey ince oluklar: sütunların arası koyu, boyunca akmış koyu ve açık lekeler
      float eg = u + (n1 - 0.5) * 0.7, s = eg / 0.86, k = floor(s), f = s - k, ol = smoothstep(0.0, 0.2, min(f, 1.0 - f)), hs = nH(vec2(k, 5.0)), boy = 1.8 + 3.6 * nH(vec2(k, 9.0)), t = v / boy + hs * 7.0, kt = nH(vec2(k, floor(t) + 31.0)), bg = smoothstep(0.0, 0.05, min(fract(t), 1.0 - fract(t)));
      float dik = 1.0 - smoothstep(0.35, 0.62, yukari); vec3 kaya = mix(${glsl('#8f8172')}, ${glsl('#b0927a')}, smoothstep(0.25, 0.75, n0 * 0.6 + n1 * 0.4)); kaya = mix(kaya, ${glsl('#cdb294')}, smoothstep(0.6, 0.95, kt * 0.6 + n1 * 0.4) * 0.55 * orta); kaya = mix(kaya, ${glsl('#75695f')}, smoothstep(0.62, 0.85, nN(vec2(u * 0.8 + 40.0, v * 0.035))) * 0.55);
      kaya *= mix(0.95, (0.68 + 0.32 * ol) * (0.86 + 0.28 * hs) * (0.8 + 0.2 * bg), orta * dik) * (0.82 + 0.36 * n2);
      float lik = smoothstep(0.6, 0.82, nN(vec2(u * 0.7 + 11.0, v * 0.45)) * 0.7 + n2 * 0.3) * smoothstep(0.8, 0.2, v / max(vK.z, 1.0)); kaya = mix(kaya, ${glsl('#a08a4e')} * (0.75 + 0.5 * n2), lik * 0.38);
      // yatay raflar ve yar üstü: toprak, kuru ot
      vec3 ot = mix(${glsl('#a08a66')}, ${glsl('#8e8651')}, smoothstep(0.35, 0.7, nN(vYer.xz * 0.35) * 0.6 + n2 * 0.4)) * (0.8 + 0.4 * nN(vYer.xz * 3.1)); c = c * mix(kaya, ot * 1.06, smoothstep(0.55, 0.8, yukari + (n2 - 0.5) * 0.25) * 0.85);
      kE = vec2((f - 0.5) * 1.1 * ol + (hs - 0.5) * 0.7, (kt - 0.5) * 0.4) * dik * orta;
    } else c *= mix(1.0, 0.72 + 0.5 * n2, 0.8);
    c *= mix(1.0, clamp(pow(f1, 0.85) * pow(f2, 0.6), 0.45, 1.8), 0.82) * 1.08; c *= 1.0 - 0.3 * uIslak; ${KAR_SON} diffuseColor.rgb = c;`, true);
  m.customProgramCacheKey = () => 'hamur-sosik-kaya-1' + (mobil ? 'm' : ''); m.userData.outlineParameters = { visible: false }; return m;
}
// yar üstünün, kale içinin, taşlığın ve patikanın saydam zemin örtüsü. aK: taş payı, örtücülük, çıplak toprak payı, patikada yana uzaklık (−1 … 1; 9: patika değil)
function ortuMalzeme(mobil) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => yukle(s, `
    vec2 p = vYer.xz; float yukari = 1.0, kPx = max(length(dFdx(vYer)), length(dFdy(vYer))), ince = 1.0 - smoothstep(0.05, 0.3, kPx), orta = 1.0 - smoothstep(0.2, 1.0, kPx), n0 = nN(p / 8.0 + 3.0), n1 = nN(p / 2.1 + 11.0), n2 = nN(p * 1.7 + 5.0), n3 = nN(p * 6.5), tas = clamp(vK.x, 0.0, 1.0), top = clamp(vK.z, 0.0, 1.0), al = vK.y;
    vec3 toprak = mix(${glsl('#a98c68')}, ${glsl('#bd9f79')}, n1) * (0.86 + 0.28 * n3), ot = mix(${glsl('#8b8450')}, ${glsl('#a3965f')}, n1 * 0.6 + n3 * 0.4) * (0.78 + 0.44 * n2), c = mix(ot, toprak, smoothstep(0.35, 0.65, top * 0.9 + (n0 - 0.5) * 0.7 + (n2 - 0.5) * 0.3)); float f1 = nL(p / 4.3); c *= mix(1.0, f1, 0.35);
    if (vK.w > 5.0) { // yüzeye gömülü taşlar ve ufak kırık
      vec2 q = p / 0.52 + (n2 - 0.5) * 0.7 + (n3 - 0.5) * 0.25, i = floor(q), f = q - i; float a = 9.0, b = 9.0, h = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), r = g + 0.16 + 0.68 * vec2(nH(i + g), nH(i + g + 57.0)) - f; float d = max(abs(r.x * 0.9 + r.y * 0.35), abs(r.y * 0.95 - r.x * 0.3)) + 0.35 * length(r); if (d < a) { b = a; a = d; h = nH(i + g + 13.0); } else b = min(b, d); }
      float pay = step(nH(vec2(h * 91.0, 3.0)), tas * 0.36 * smoothstep(0.3, 0.7, n0 * 0.45 + n1 * 0.55 + (tas - 0.6) * 0.5)), kn = smoothstep(0.1 + 0.3 * nH(vec2(h * 57.0, 8.0)), 0.3 + 0.35 * nH(vec2(h * 57.0, 8.0)), b - a) * pay * orta; vec3 tc = mix(${glsl('#8a7d6d')}, ${glsl('#b8a78e')}, h) * (0.55 + 0.45 * smoothstep(0.08, 0.36, b - a)) * mix(1.0, nL(p / 1.3 + h * 7.0), 0.7); c = mix(c * mix(1.0, 0.72, smoothstep(0.0, 0.1, b - a) * pay * orta * (1.0 - kn)), tc, kn); c = mix(c, ${glsl('#9f917c')} * (0.8 + 0.4 * n2), tas * 0.4 * (1.0 - orta)); c = mix(c, tc * (0.75 + 0.5 * n3), tas * 0.45 * smoothstep(0.52, 0.72, n3 * 0.6 + n1 * 0.4) * orta * (1.0 - kn));
      al *= smoothstep(0.02, 0.4, al + (n1 - 0.5) * 0.35 + (n2 - 0.5) * 0.3); al = min(al * 1.12, 1.0);
    } else { float yan = abs(vK.w) + (n2 - 0.5) * 0.5 + (n3 - 0.5) * 0.3; c = mix(${glsl('#b79b76')}, ${glsl('#c9af8b')}, n1) * (0.82 + 0.3 * n3) * mix(1.0, f1, 0.3); al *= 1.0 - smoothstep(0.45, 0.95, yan); }
    c *= diffuseColor.rgb * (1.0 - 0.34 * uIslak); ${KAR_SON} diffuseColor = vec4(c, al);`, false);
  m.customProgramCacheKey = () => 'hamur-sosik-ortu-2' + (mobil ? 'm' : ''); m.userData.outlineParameters = { visible: false }; return m;
}
// kalenin taşları. aK: taşın ortasından yana ve yukarı m, yarı en, yarı boy + 10 × tür (0 örgüdeki taş, 1 moloz dolgu, 2 dökülmüş blok); köşe rengi taşın rengi
function tasMalzeme(mobil) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 });
  m.onBeforeCompile = (s) => { yukle(s, `
    float tur = floor(vK.w / 10.0 + 0.001), hh = vK.w - tur * 10.0, yukari = clamp(vYon.y, 0.0, 1.0), kPx = max(length(dFdx(vYer)), length(dFdy(vYer))), ince = 1.0 - smoothstep(0.012, 0.09, kPx), orta = 1.0 - smoothstep(0.06, 0.45, kPx); vec3 c = diffuseColor.rgb; vec2 p = vK.xy;
    float n1 = nN(vec2(vYer.x + vYer.z, vYer.y) * 0.8), n2 = nN(vec2(vYer.x * 3.1 - vYer.z * 2.3, vYer.y * 3.7));
    if (tur > 0.5 && tur < 1.5) { vec3 mo = texture2D(tMoloz, p / 2.7).rgb; c *= mix(vec3(1.0), pow(mo / vec3(0.222, 0.171, 0.114), vec3(0.6)), 0.5) * (0.76 + 0.4 * n1); }
    else {
      vec2 q = p / 1.15 + fract(vec2(vK.z * 37.7, hh * 53.1) + c.rg * 41.0); float L = nL(q); ${mobil ? '' : 'float Lx = nL(q + vec2(0.012, 0.0)), Ly = nL(q + vec2(0.0, 0.012)); kE = vec2(L - Lx, L - Ly) * 0.8 * ince;'}
      c *= clamp(mix(1.0, pow(L, 0.8), 0.8), 0.45, 1.7) * (0.86 + 0.28 * n1);
      vec2 d = vec2(vK.z, hh) - abs(p); float e = min(d.x, d.y) + (n2 - 0.5) * 0.03; // derz: taşın kenarına uzaklık
      if (tur < 0.5) { float dz = smoothstep(${mobil ? '0.0, 0.05' : '-0.004, 0.035'}, e); c = mix(mix(c * 0.32, ${glsl('#a8967a')} * (0.5 + 0.3 * n1), step(0.62, n1) * 0.6), c, mix(1.0, dz, orta)); c *= mix(1.0, 0.84 + 0.16 * smoothstep(0.0, 0.14, e), orta); ${mobil ? 'kE += sign(p) * (1.0 - smoothstep(0.0, 0.1, d)) * vec2(0.8, 0.8) * orta;' : ''} }
      else c *= 0.88 + 0.24 * smoothstep(0.1, 0.0, e);
      c = mix(c, ${glsl('#8d8a5c')} * (0.6 + 0.6 * n2), smoothstep(0.66, 0.84, nN(vec2(vYer.x - vYer.z, vYer.y) * 1.7 + 20.0) * 0.75 + n2 * 0.25) * 0.24); // liken
    }
    c = mix(c, c * vec3(1.06, 0.97, 0.85), n1 * 0.5); c *= 1.0 - 0.3 * uIslak; ${KAR_SON} diffuseColor.rgb = c;`, true);
    s.vertexShader = s.vertexShader.replace('varying vec3 vYer;', 'varying vec3 vYer, vYon;').replace('vYer = transformed;', 'vYer = transformed; vYon = objectNormal;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vYer;', 'varying vec3 vYer, vYon;'); };
  m.customProgramCacheKey = () => 'hamur-sosik-tas-2' + (mobil ? 'm' : ''); m.userData.outlineParameters = { visible: false }; return m;
}

// ===== örgü: konum, normal, renk, aK =====
class Ag {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  k1(x, y, z, renk, a, n = null) { this.p.push(x - KOK[0], y - KOK[1], z - KOK[2]); this.n.push(...(n ?? [0, 0, 0])); this.c.push(...renk); this.k.push(...a); return this.p.length / 3 - 1; }
  uc(a, b, c) { this.i.push(a, b, c); }
  dort(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo(hesap) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 4)); g.setIndex(this.i); if (hesap) g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
// yürünen üçgenler: (x, z) → en yüksek yüz ya da null
function yuruKur(T) {
  const H = 6, kova = new Map(); T.forEach((q, n) => { for (let i = Math.floor(Math.min(q[0], q[3], q[6]) / H); i <= Math.floor(Math.max(q[0], q[3], q[6]) / H); i++) for (let j = Math.floor(Math.min(q[2], q[5], q[8]) / H); j <= Math.floor(Math.max(q[2], q[5], q[8]) / H); j++) { const k = i * 65536 + j; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(n); } });
  return (x, z) => { let en = null; for (const n of kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const q = T[n], D = (q[5] - q[8]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[2] - q[8]); if (Math.abs(D) < 1e-6) continue; const a = ((q[5] - q[8]) * (x - q[6]) + (q[6] - q[3]) * (z - q[8])) / D, b = ((q[8] - q[2]) * (x - q[6]) + (q[0] - q[6]) * (z - q[8])) / D, c = 1 - a - b; if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue; const y = a * q[1] + b * q[4] + c * q[7]; if (en === null || y > en) en = y; } return en; };
}

// ===== yar =====
// kenar çizgisi → sütunlar: her oluk bir dip ve bir ya da iki sırt noktası; n: uçuruma bakan yatay yön (düzgünleştirilmiş)
function sutunlar(P, en, tohum) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const B = S.at(-1);
  const yer = (s) => { s = sik(s, 0, B); let i = 1; while (i < P.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [ara(P[i - 1][0], P[i][0], t), ara(P[i - 1][1], P[i][1], t), ara(P[i - 1][2], P[i][2], t)]; }, R = Math.min(9, B / 6);
  const orta = (s) => { const t = [0, 0, 0]; for (let k = -3; k <= 3; k++) { const q = yer(sik(s + k * R * 0.28, 0, B)); for (let e = 0; e < 3; e++) t[e] += q[e] / 7; } return t; }, L = [];
  const koy = (s, dip, no, po) => { const q = orta(s), a = orta(s - R * 0.6), b = orta(s + R * 0.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; L.push({ s, x: q[0], z: q[1], h: q[2], nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l, dip, no, po }); };
  for (let s = 0, i = 0; s < B - 0.3; i++) { const w = Math.min(B - s, en * (0.65 + 0.8 * rast(i, tohum))), po = rast(i, tohum + 3); koy(s, 1, i, po); if (w > en * 0.95) { koy(s + w * 0.3, 0, i, po); koy(s + w * 0.74, 0, i, po); } else koy(s + w * 0.5, 0, i, po); s += w; } koy(B, 1, 999, 0.5); return L;
}
const SATIR = [0, 0.03, 0.12, 0.22, 0.325, 0.345, 0.46, 0.57, 0.675, 0.695, 0.8, 0.91, 1], SATIR_M = [0, 0.05, 0.31, 0.34, 0.66, 0.69, 1];
const GRI = rgb('#ffffff');
// L: sütunlar (h: üst kot); T(x, z): arazi; buyuk: büyük yar (iri girinti, iki raf); döner: diplerin çizgisi
function yarYuzu(A, L, T, { mobil, buyuk, us = 0 }) {
  const F = mobil || !buyuk ? SATIR_M : SATIR, dip = []; let once = null;
  for (const q of L) {
    const g = gur(q.s / 8.5 + us, 3.3), gir = buyuk ? 5.2 * yum(0.42, 0.24, g) : 0.9 * yum(0.45, 0.2, g), sis = buyuk ? 3 * (gur(q.s / 19 + us, 8.1) - 0.45) : 0, oluk = q.dip ? (buyuk ? 0.75 + 0.7 * q.po : 0.45) : 0, cik = (q.po - 0.45) * (buyuk ? 1.5 : 0.8), h0 = q.h + (q.dip ? -0.35 : (rast(q.no, 21) - 0.35) * (buyuk ? 1.3 : 0.8));
    const r1 = buyuk ? 3.4 * yum(0.4, 0.8, gur(q.s / 9 + us, 7.7)) + 0.8 * rast(q.no, 5) ** 3 : 0.35, r2 = buyuk ? 4 * yum(0.35, 0.8, gur(q.s / 12 + us, 9.9)) + 0.9 * rast(q.no, 6) ** 3 : 0.5, kay = (gur(q.s / 12 + us, 12.2) - 0.5) * 0.3 + (rast(q.no, 7) - 0.5) * 0.09, // raflar yer yer; yüksekliği oluktan oluğa değişir
      taban = -gir * 0.8 - oluk + cik + sis;
    // yarın dibi: arazinin yatıştığı yer
    let d = 1.5; const Tn = (o) => T(q.x + q.nx * o, q.z + q.nz * o); if (buyuk) while (d < 26 && (Tn(d) - Tn(d + 2.5)) / 2.5 > 1) d += 0.75; let H = Math.max(0.4, h0 - Tn(buyuk ? d : 2) + 1.2);
    const satir = F.map((f, k) => { const fk = k && k < F.length - 1 ? sik(f + kay * Math.sin(Math.PI * f), 0.01, 0.99) : f, y = h0 - H * fk, raf = r1 * yum(0.335, 0.343, f) + r2 * yum(0.685, 0.693, f); let o = Math.max(-4.2 * (1 - f) - 0.2, taban * yum(0, 0.05, f + 0.02)) + 0.055 * H * fk + raf * Math.min(1, H / 22) + (rast(q.no * 13 + k, 31) - 0.5) * (buyuk ? 0.45 : 0.3) * (k ? 1 : 0.4);
      if (buyuk && k) { let r = -8; while (r < d + 1.5 && Tn(r) > y - 0.3) r += 0.6; if (r > o - 0.7) o = Math.min(r, d + 1.5) + 0.7 + 0.25 * cik; } // arazinin kaya yüzünü delmesin
      const koyu = (q.dip ? 0.62 : 1) * (1 - 0.34 * yum(0.4, 0.2, g)) * (0.9 + 0.2 * rast(q.no, 9)) * (f > 0.9 ? 0.85 : 1); return [q.x + q.nx * o, y, q.z + q.nz * o, carp(GRI, koyu), [q.s + us * 50, H * fk, H, 0], o]; });
    const sutun = satir.map((v) => A.k1(...v.slice(0, 5))); if (once) for (let k = 1; k < F.length; k++) A.dort(once[k - 1], sutun[k - 1], sutun[k], once[k]); once = sutun; q.tepe = satir[0]; q.boy = H; const o = satir.at(-1)[5]; dip.push([q.x + q.nx * o, q.z + q.nz * o, H, q.nx, q.nz, q.s]);
  }
  return dip;
}
// yarın üstünden içeriye uzanan kaya kapağı; y(q, ic): kenardan ic metre içerideki kot
function yarKapak(A, L, IC, y, us) { let once = null; for (const q of L) { const t = q.tepe, s = [A.k1(...t.slice(0, 5)), ...IC.map((d, k) => { const x = q.x - q.nx * d, z = q.z - q.nz * d; return A.k1(x, y(q, d, x, z) + (k < IC.length - 2 ? (rast(q.no, 41 + k) - 0.5) * 0.35 : 0), z, carp(GRI, 0.92 + 0.12 * rast(q.no, k)), [q.s + us * 50, -d, 1, 0]); })]; if (once) for (let k = 1; k < s.length; k++) A.dort(once[k], s[k], s[k - 1], once[k - 1]); once = s; } }

// ===== doğal taş ve kesme blok =====
const YIRMI = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }); return [V, [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]]; })();
const SEKIZ = [[[0, 1, 0], [1, 0.1, 0], [0, 0, 1], [-1, 0.05, 0], [0, 0.1, -1], [0, -1, 0]], [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4]]]; // telefonda: yalnız üst yarı
const DOGAL = ['#a8947d', '#b5a187', '#998876', '#c0ab8e', '#8e7f6f'].map(rgb);
function dogalTas(A, x, y, z, r, no, mobil) {
  const [V, F] = mobil ? SEKIZ : YIRMI, a = rast(no, 1) * 6.28, ca = Math.cos(a), sa = Math.sin(a), sx = r * (0.85 + 0.5 * rast(no, 2)), sy = r * (0.6 + 0.35 * rast(no, 3)), sz = r * (0.75 + 0.3 * rast(no, 4)), renk = carp(DOGAL[Math.floor(rast(no, 5) * 5)], 0.85 + 0.3 * rast(no, 6)), KES = [0, 1, 2].map((k) => { const u = rast(no, 10 + k) * 1.6 - 0.6, w = rast(no, 20 + k) * 6.28, m = Math.sqrt(Math.max(0, 1 - u * u)); return [m * Math.cos(w), u, m * Math.sin(w), 0.5 + 0.28 * rast(no, 30 + k)]; });
  const I = V.map((v, i) => { let [p, q, w] = v; const j = 0.88 + 0.26 * rast(no * 7 + i, 8); p *= j; q *= j; w *= j; for (const [kx, ky, kz, c] of KES) { const t = p * kx + q * ky + w * kz - c; if (t > 0) { p -= t * kx; q -= t * ky; w -= t * kz; } } return A.k1(x + p * sx * ca - w * sz * sa, y + q * sy, z + p * sx * sa + w * sz * ca, carp(renk, q < -0.1 ? 0.6 : 1), [no, 0, 1, 1]); }); for (const [p, q, w] of F) A.uc(I[p], I[mobil ? w : q], I[mobil ? q : w]);
}
const YERLI = ['#ad967c', '#bba388', '#a08b77', '#c4ad8f', '#a89078', '#978270', '#b89e7e', '#c9b596'].map(rgb), KESME = ['#cbbba0', '#bfae94', '#d3c4a9', '#b9a98f'].map(rgb), DOLGU = rgb('#a8937a');
const tasRenk = (L, a, b) => carp(L[Math.floor(rast(a, b) * L.length)], 0.86 + 0.28 * rast(a, b + 0.5));
// dönük dikdörtgen blok: orta, yarı boylar, eksen u (yatay), eğim
function blok(A, x, y, z, hu, hh, hv, yon, egim, renk, no) {
  const cu = Math.cos(yon), su = Math.sin(yon), ce = Math.cos(egim), se = Math.sin(egim), ex = [cu * ce, se, su * ce], ey = [-cu * se, ce, -su * se], ez = [-su, 0, cu], Y = [[ex, ey, ez, hu, hh, hv], [ex, ey, ez.map((v) => -v), hu, hh, hv], [ez, ey, ex, hv, hh, hu], [ez, ey, ex.map((v) => -v), hv, hh, hu], [ex, ez, ey, hu, hv, hh]];
  Y.forEach(([u, v, n, a, b, c], f) => { const I = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => { const kir = 1 - 0.14 * rast(no * 3 + s, t + f * 0.1), q = [0, 1, 2].map((e) => u[e] * a * s * kir + v[e] * b * t * kir + n[e] * c); return A.k1(x + q[0], y + q[1], z + q[2], renk, [a * s, b * t, a, b + 20], n); }), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0) A.dort(...I); else A.dort(I[3], I[2], I[1], I[0]); });
}

// ===== duvar =====
const SIRA = (() => { const L = [-4]; for (let i = 0; L.at(-1) < 14; i++) L.push(L.at(-1) + 0.4 + 0.17 * rast(i, 77)); return L; })(); // taş sıralarının kotu: bütün duvarlarda aynı (kale zeminine göre)
// D0 → D1 dış yüz, I0 → I1 iç yüz (dünya x, z); boy(t): tepe (y0'a göre); delik: [t0, t1, alt, üst] içinden görünen açıklık
function duvar(A, y0, zem, D0, D1, I0, I1, boy, { tohum = 1, kaplama = [1, 1], renk = YERLI, delik = null, mobil, uc = [1, 1], adim = 0.7, oyna = 1 }) {
  const uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), kar = (a, b, t) => [ara(a[0], b[0], t), ara(a[1], b[1], t)], L = uz(D0, D1), m = [(D0[0] + D1[0] - I0[0] - I1[0]) / 2, (D0[1] + D1[1] - I0[1] - I1[1]) / 2];
  const prof = (t) => boy(t) + ((gur(t * L * 1.15 + tohum * 7, tohum) - 0.5) * 1.1 + (gur(t * L * 3 + tohum, 5.5) - 0.5) * 0.35) * oyna, alt = (p) => zem(...p) - y0 - 0.45;
  // moloz dolgu: yüzlerin 5 cm gerisinde gövde, düzensiz tepe
  const N = Math.max(1, Math.round(L / adim)), T = Array.from({ length: N + 1 }, (_, i) => i / N); if (delik) { let a = 0, b = 0; T.forEach((t, i) => { if (Math.abs(t - delik[0]) < Math.abs(T[a] - delik[0])) a = i; if (Math.abs(t - delik[1]) < Math.abs(T[b] - delik[1])) b = i; }); if (b <= a) b = a + 1; T[a] = delik[0]; T[b] = delik[1]; }
  const tepe = T.map((t, i) => (i === 0 || i === N ? prof(t) - 0.25 * rast(i, tohum) : prof(t) + (rast(i, tohum + 2) - 0.5) * 0.3 * oyna) - 0.1), yuz = [[D0, D1, 1], [I0, I1, -1]].map(([a, b, yan]) => { const l = uz(a, b); let n = l > 0.05 ? [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] : [0, 0]; if ((n[0] * m[0] + n[1] * m[1]) * yan < 0) n = [-n[0], -n[1]]; return { a, b, l, n }; });
  const nk = (f, t, geri) => { const q = kar(f.a, f.b, t); return [q[0] - f.n[0] * geri, q[1] - f.n[1] * geri]; }, dolgu = carp(DOLGU, 0.9 + 0.2 * rast(tohum, 3));
  const pano = (P, Q, y0a, y1a, y0b, y1b, n, u0, u1) => { if (y1a <= y0a && y1b <= y0b) return; const I = [[P, y0a, u0], [Q, y0b, u1], [Q, y1b, u1], [P, y1a, u0]].map(([p, y, u]) => A.k1(p[0], y0 + y, p[1], dolgu, [u, y, 0, 10], [n[0], 0, n[1]])), dx = Q[0] - P[0], dz = Q[1] - P[1]; if (-dz * n[0] + dx * n[1] > 0) A.dort(...I); else A.dort(I[3], I[2], I[1], I[0]); };
  for (const f of yuz) { if (f.l < 0.3) continue; for (let i = 0; i < N; i++) { const P = nk(f, T[i], 0.05), Q = nk(f, T[i + 1], 0.05), u0 = T[i] * L + tohum * 3, u1 = T[i + 1] * L + tohum * 3, a0 = Math.min(alt(P), tepe[i]), b0 = Math.min(alt(Q), tepe[i + 1]); if (delik && T[i] === delik[0]) { pano(P, Q, a0, delik[2], b0, delik[2], f.n, u0, u1); pano(P, Q, delik[3], tepe[i], delik[3], tepe[i + 1], f.n, u0, u1); } else pano(P, Q, a0, tepe[i], b0, tepe[i + 1], f.n, u0, u1); } }
  for (let i = 0; i < N; i++) { const q = [nk(yuz[0], T[i], 0.05), nk(yuz[0], T[i + 1], 0.05), nk(yuz[1], T[i + 1], 0.05), nk(yuz[1], T[i], 0.05)], h = [tepe[i], tepe[i + 1], tepe[i + 1] - 0.15, tepe[i] - 0.15 * rast(i, 8)], I = q.map((p, k) => A.k1(p[0], y0 + h[k], p[1], carp(dolgu, 0.95), [p[0] - KOK[0], p[1] - KOK[2], 0, 10], [0, 1, 0])), D = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (D < 0) A.dort(...I); else A.dort(I[3], I[2], I[1], I[0]); }
  for (const [e, t] of [[0, 0], [1, 1]]) if (uc[e]) { const P = nk(yuz[0], t, 0.05), Q = nk(yuz[1], t, 0.05), h = tepe[t ? N : 0], s = t ? 1 : -1, l = L || 1; pano(P, Q, Math.min(alt(P), h), h, Math.min(alt(Q), h), h - 0.1, [((D1[0] - D0[0]) / l) * s, ((D1[1] - D0[1]) / l) * s], 0, uz(P, Q)); }
  if (delik) { const [t0, t1, a, b] = delik, P = [nk(yuz[0], t0, 0.05), nk(yuz[0], t1, 0.05), nk(yuz[1], t1, 0.05), nk(yuz[1], t0, 0.05)], yv = (Q, n) => { const I = Q.map(([p, y]) => A.k1(p[0], y0 + y, p[1], carp(dolgu, 0.7), [p[0] - KOK[0] + p[1] - KOK[2], y, 0, 10], n)), g = [0, 1, 2].map((e) => { const v = (k) => [Q[k][0][0], Q[k][1], Q[k][0][1]], u = v(1).map((x, j) => x - v(0)[j]), w = v(2).map((x, j) => x - v(0)[j]); return u[(e + 1) % 3] * w[(e + 2) % 3] - u[(e + 2) % 3] * w[(e + 1) % 3]; }); if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0) A.dort(...I); else A.dort(I[3], I[2], I[1], I[0]); }, d = [(D1[0] - D0[0]) / L, (D1[1] - D0[1]) / L]; yv(P.map((p) => [p, a]), [0, 1, 0]); yv(P.map((p) => [p, b]), [0, -1, 0]); yv([[P[0], a], [P[3], a], [P[3], b], [P[0], b]], [d[0], 0, d[1]]); yv([[P[1], a], [P[2], a], [P[2], b], [P[1], b]], [-d[0], 0, -d[1]]); }
  // yüzdeki taşlar: her biri ayrı; ortası kabarık (yumru), kenarı derze iner
  yuz.forEach((f, yn) => { if (!kaplama[yn] || f.l < 0.3) return; const du = [(f.b[0] - f.a[0]) / f.l, (f.b[1] - f.a[1]) / f.l], ters = -du[1] * f.n[0] + du[0] * f.n[1] < 0;
    for (let j = 1; j < SIRA.length; j++) { const ya = SIRA[j - 1], yb = SIRA[j]; let s = -0.9 * rast(j, tohum + yn * 9);
      for (let i = 0; s < f.l - 0.05; i++) { let w = (0.52 + 0.56 * rast(j * 31 + i, tohum + yn)) * (renk === KESME ? 0.85 : 1); let s0 = Math.max(0, s), s1 = Math.min(f.l, s + w); if (f.l - s1 < 0.22) s1 = f.l; s = s1 === f.l ? f.l : s + w; if (s1 - s0 < 0.12) continue; const so = (s0 + s1) / 2, t = so / f.l, P = [f.a[0] + du[0] * so, f.a[1] + du[1] * so], no = j * 57 + i + tohum * 311 + yn * 77;
        if (yb < zem(...P) - y0 - 0.1 || ya + (yb - ya) * 0.55 > prof(t) + (rast(no, 4) - 0.5) * 0.35) continue; if (prof(t) - yb > 1 && rast(no, 6) > 0.985) continue; if (delik && yb > delik[2] + 0.08 && ya < delik[3] - 0.08) { const a = delik[0] * f.l, b = delik[1] * f.l; if (so > a && so < b) continue; if (s1 > a && s0 < a) s1 = a; else if (s0 < b && s1 > b) s0 = b; if (s1 - s0 < 0.08) continue; }
        const hw = (s1 - s0) / 2, hh = (yb - ya) / 2, sm = (s0 + s1) / 2, ym = (ya + yb) / 2, r = tasRenk(renk, no, 2), d = 0.02 + 0.05 * rast(no, 7), kb = Math.min(0.085, hh * 0.3), Pt = (u, v, o) => [f.a[0] + du[0] * (sm + u) + f.n[0] * o, y0 + ym + v, f.a[1] + du[1] * (sm + u) + f.n[1] * o], nrm = (u, v, e) => { const x = f.n[0] + du[0] * u * e, z = f.n[1] + du[1] * u * e, y = v * e, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, K4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        if (mobil) { const I = K4.map(([a, b]) => A.k1(...Pt(a * hw, b * hh, d * 0.4), r, [a * hw, b * hh, hw, hh], [f.n[0], 0, f.n[1]])); if (ters) A.dort(I[3], I[2], I[1], I[0]); else A.dort(...I); continue; }
        const G = K4.map(([a, b]) => A.k1(...Pt(a * hw, b * hh, -0.04), r, [a * hw, b * hh, hw, hh], nrm(a, b, 1.5))), O = K4.map(([a, b], q) => { const e = kb * (0.75 + 0.6 * rast(no, 11 + q)); return A.k1(...Pt(a * (hw - e), b * (hh - e), 0.05 + d), r, [a * (hw - e), b * (hh - e), hw, hh], nrm(a, b, 0.3)); });
        const dd = (a, b, c, e) => (ters ? A.dort(e, c, b, a) : A.dort(a, b, c, e)); dd(...O); for (let q = 0; q < 4; q++) { const w2 = (q + 1) % 4; dd(G[q], G[w2], O[w2], O[q]); } } } });
  return { L, prof };
}

// ===== kurulum =====
export function sosikKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(), engel = [], YURU = [], T = (x, z) => zemin.y(x, z), Rk = new Ag(), Or = new Ag(), Ts = new Ag(); grup.name = 'hamur_sosik';
  // ---- yar ----
  const kenar = KENAR.map(([x, z, h]) => [x, z, h ?? T(x, z) + 0.3]), L = sutunlar(kenar, mobil ? 5.6 : 2.9, 1), Ld = mobil ? L.filter((q, i) => i % 2 === 0) : L;
  for (const q of L) { let t = 0; for (const d of [-4, 0, 4]) t += T(q.x - q.nx * DERIN - q.nz * d, q.z - q.nz * DERIN + q.nx * d) / 3; q.ic = t; }
  // yar üstü düzlüğünün kotu; d: kenardan içeriye uzaklık (eksi: dışarıda)
  const kenarda = (x, z) => { let en = 1e9, b = null; for (const q of Ld) { const m = (q.x - x) ** 2 + (q.z - z) ** 2; if (m < en) { en = m; b = q; } } const dn = (x - b.x) * b.nx + (z - b.z) * b.nz, uc = (b === Ld[0] || b === Ld.at(-1)) && Math.sqrt(en) > Math.abs(dn) + 1.5; return { d: Math.abs(dn) > Math.sqrt(en) * 0.5 ? -Math.sign(dn) * Math.sqrt(en) : -dn, q: b, uc }; };
  const moloz = (x, z) => { const [a, b] = kaleAB(x, z); if (a < -4 || a > 22 || b < -4 || b > 16) return 0; const e = Math.min(Math.abs(b), Math.abs(b - 12) + 0.6, Math.abs(a) + 0.4, Math.abs(a - 17.8), a > 3 && a < 13 ? Math.abs(b - 6.8) + 0.5 : 9); return 0.55 * yum(3.2, 0.8, e) * (0.4 + 0.9 * gur(a / 1.7, b / 1.7 + 4)); }; // duvar diplerindeki yığıntı
  const tepeY = (x, z) => { const t = T(x, z), k = kenarda(x, z); if (k.uc || k.d > DERIN + 2) return t + moloz(x, z); const y = k.d <= 0 ? k.q.h : ara(k.q.h, k.q.ic, k.d / DERIN); return Math.max(t, y + (gur(x / 5, z / 5) - 0.5) * 0.7 * yum(0, 3, k.d) * yum(DERIN, 16, k.d)) + moloz(x, z); };
  const dip = yarYuzu(Rk, L, T, { mobil, buyuk: true }); yarKapak(Rk, L, mobil ? [2, 6, 13] : [1.3, 3.5, 7, 12], (q, d, x, z) => (d > 11 ? Math.min(tepeY(x, z) - 0.9, T(x, z) + 1) : tepeY(x, z) - 0.3 * yum(2, 5, d)), 0);
  CIKINTI.forEach((p, c) => { const M = sutunlar(p.map(([x, z, h]) => [x, z, T(x, z) + h]), mobil ? 5.5 : 3.1, 11 + c); yarYuzu(Rk, M, T, { mobil, buyuk: false, us: c + 1 }); yarKapak(Rk, M, mobil ? [3, 9, 16] : [1.5, 4, 8, 13, 19], (q, d, x, z) => { const y = q.h + 0.08 * d; return y > T(x, z) ? y : T(x, z) - 0.5; }, c + 1); for (let i = 1; i < p.length; i++) engel.push([p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], 0.8]); });
  // uçurum kenarında durulur; aşağıdan gelen de kayaya giremez
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (Math.min(a.boy, b.boy) < 3.5) continue; engel.push([a.x - a.nx * 0.9, a.z - a.nz * 0.9, b.x - b.nx * 0.9, b.z - b.nz * 0.9, 0.7]); engel.push([dip[i - 1][0], dip[i - 1][1], dip[i][0], dip[i][1], 0.6]); }
  // ---- zemin örtüsü: 20 m'lik arazi karesine oturan ağ (köşegeni de aynı), arazi üstüne çıkmaz ----
  const AD = mobil ? 5 : 2.5, dugum = new Map(), kaleO = K(8.9, 6), beyaz = [1, 1, 1];
  const nokta = (i, j) => { const k = i * 65536 + j; let v = dugum.get(k); if (v) return v; const x = i * AD, z = j * AD, e = kenarda(x, z), kd = Math.hypot(x - kaleO[0], z - kaleO[1]), kenarPay = e.uc ? 0 : yum(0.2, 2.6, e.d), al = Math.max(kenarPay * yum(DERIN + 1, DERIN - 8, e.d), kenarPay * yum(42, 27, kd)) * 0.96, t = T(x, z), y = tepeY(x, z) + 0.1, yol = uzakYol(x, z, PATIKA);
    v = { x, y, z, al, duz: y - t < 0.105, k: [ara(0.9, 0.55, yum(4, 14, e.d)) * yum(0.8, 4, yol), al, Math.max(yum(9, 2, yol) * 0.85, yum(20, 9, kd) * 0.7, 0.3), 9] }; dugum.set(k, v); return v; };
  const uc3 = (A, a, b, c) => { const I = [a, b, c].map((q) => (q.no ??= A.k1(q.x, q.y, q.z, beyaz, q.k, [0, 1, 0]))); A.uc(...I); YURU.push([a.x, a.y - 0.04, a.z, b.x, b.y - 0.04, b.z, c.x, c.y - 0.04, c.z]); };
  const kare = (i, j, w) => { const a = nokta(i, j), b = nokta(i + w, j), c = nokta(i, j + w), d = nokta(i + w, j + w); if (Math.max(a.al, b.al, c.al) > 0.02) uc3(Or, a, c, b); if (Math.max(d.al, b.al, c.al) > 0.02) uc3(Or, d, b, c); };
  for (let j = Math.floor(8565 / AD / 2) * 2; j < 8840 / AD; j += 2) for (let i = Math.floor(16410 / AD / 2) * 2; i < 16520 / AD; i += 2) { let duz = !mobil; for (let p = 0; p < 9 && duz; p++) duz = nokta(i + (p % 3), j + Math.floor(p / 3)).duz; if (duz) kare(i, j, 2); else for (let p = 0; p < 4; p++) kare(i + (p % 2), j + (p >> 1), 1); }
  const yuruOrtu = yuruKur(YURU), ust = (x, z) => Math.max(T(x, z), yuruOrtu(x, z) ?? -1e9); // yürünen gerçek yüzey
  { // yarın dibindeki taşlık ve etek
    const AT = 5, D = new Map(), uzakDip = (x, z) => { let e = 1e9; for (const q of dip) if (q[2] > 5) e = Math.min(e, Math.hypot(q[0] - x, q[1] - z)); return e; }, nk = (i, j) => { const k = i * 65536 + j; let v = D.get(k); if (v) return v; const x = i * AT, z = j * AT, ic = icinde(x, z, TASLIK), e = uzakYol(x, z, [...TASLIK, TASLIK[0]]), al = Math.max(ic ? yum(0, 7, e) : 0, yum(17, 5, uzakDip(x, z)) * 0.9); v = { x, y: T(x, z) + 0.12, z, al, k: [ic ? 1 : 0.75, al, 0.25, 9] }; D.set(k, v); return v; };
    const uc4 = (a, b, c) => { if (Math.max(a.al, b.al, c.al) > 0.02) Or.uc(...[a, b, c].map((q) => (q.no ??= Or.k1(q.x, q.y, q.z, beyaz, q.k, [0, 1, 0])))); }; for (let j = Math.floor(8555 / AT); j < 8830 / AT; j++) for (let i = Math.floor(16340 / AT); i < 16480 / AT; i++) { const a = nk(i, j), b = nk(i + 1, j), c = nk(i, j + 1), d = nk(i + 1, j + 1); if ([a, b, c, d].some((q) => kenarda(q.x, q.z).d > 0 && !kenarda(q.x, q.z).uc)) continue; uc4(a, c, b); uc4(d, b, c); }
  }
  // ---- patika ----
  const PB = [0]; for (let i = 1; i < PATIKA.length; i++) PB.push(PB[i - 1] + Math.hypot(PATIKA[i][0] - PATIKA[i - 1][0], PATIKA[i][1] - PATIKA[i - 1][1])); const PL = PB.at(-1);
  const patikada = (s) => { const w = (k) => PATIKA[sik(k, 0, PATIKA.length - 1)]; let i = 1; while (i < PATIKA.length - 1 && PB[i] < s) i++; const t = sik((s - PB[i - 1]) / (PB[i] - PB[i - 1]), 0, 1), [a, b, c, d] = [w(i - 2), w(i - 1), w(i), w(i + 1)]; return [0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)); };
  { let once = null; const n = Math.round(PL / (mobil ? 3.2 : 1.6)); for (let i = 0; i <= n; i++) { const s = (i / n) * PL, p = patikada(s), q = patikada(Math.min(PL, s + 0.5)), r = patikada(Math.max(0, s - 0.5)), l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, nx = -(q[1] - r[1]) / l, nz = (q[0] - r[0]) / l, w = 0.75 + 0.3 * gur(s / 6, 2), al = Math.min(1, s / 6 + 0.1, (PL - s) / 3 + 0.2) * 0.92, S = [-1, 0, 1].map((e) => { const x = p[0] + nx * w * e, z = p[1] + nz * w * e; return Or.k1(x, ust(x, z) + 0.09, z, beyaz, [0, al, 1, e * 1.1], [0, 1, 0]); }); if (once) for (let e = 0; e < 2; e++) Or.dort(once[e], S[e], S[e + 1], once[e + 1]); once = S; } }
  const BYURU = []; { const s0 = BASAMAK[0] * PL, s1 = BASAMAK[1] * PL, n = 40; for (let i = 0; i < n; i++) { if (rast(i, 60) < 0.12) continue; const s = ara(s0, s1, (i + 0.5) / n), p = patikada(s), q = patikada(s + 0.4), yon = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2 + (rast(i, 61) - 0.5) * 0.34, hu = 0.36 + 0.26 * rast(i, 62), hv = 0.19 + 0.08 * rast(i, 63), y = ust(...p) + 0.05 * rast(i, 67), kay = (rast(i, 64) - 0.5) * 0.5, x = p[0] + Math.cos(yon) * kay, z = p[1] + Math.sin(yon) * kay; blok(Ts, x, y - 0.17, z, hu, 0.2, hv, yon, (rast(i, 65) - 0.5) * 0.06, tasRenk(YERLI, i, 66), i + 900); const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + Math.cos(yon) * hu * a - Math.sin(yon) * hv * b, y + 0.03, z + Math.sin(yon) * hu * a + Math.cos(yon) * hv * b]); BYURU.push([...c[0], ...c[1], ...c[2]], [...c[0], ...c[2], ...c[3]]); } }
  // ---- iç kale ----
  const y0 = (ust(...K(4, 3)) + ust(...K(13, 3)) + ust(...K(9, 9))) / 3, TA = mobil ? { adim: 1.3 } : {}, seg = (a0, b0, a1, b1, c0, d0, c1, d1, boy, ek = {}) => { duvar(Ts, y0, ust, K(a0, b0), K(a1, b1), K(c0, d0), K(c1, d1), boy, { mobil, ...TA, ...ek }); };
  const kuzey = [[0, 3.4], [1.1, 5.4], [2.3, 7.3], [3, 7.7], [7.6, 7.9], [8.2, 8.5], [10.2, 9.3], [12.1, 9.4], [12.7, 8.5], [13.8, 8.7], [14.5, 11], [16.6, 11.7], [17.7, 11.2]], dogu = [[1.1, 11], [2.2, 9.6], [2.9, 6.6], [4.2, 4.6], [5.4, 3.2], [7.4, 2.2], [8.6, 1.3], [10, 1.6]], bati = [[1.1, 3.4], [2.2, 2.1], [4.5, 1.1], [6.6, 0.7], [8, 1.5], [10.2, 1], [12, 1.2]];
  const kz = (a0, a1) => (t) => cizgide(kuzey, ara(a0, a1, t)), dg = (b0, b1) => (t) => cizgide(dogu, ara(b0, b1, t)), bt = (b0, b1) => (t) => cizgide(bati, ara(b0, b1, t)), dal = (alt, us, c) => (t) => ara(alt, us, gur(t * 4.1 + c, c));
  seg(1.1, 0, 16.6, 0, 1.3, 1.6, 16.4, 1.6, kz(1.1, 16.6), { tohum: 1, delik: [(10.6 - 1.1) / 15.5, (11.5 - 1.1) / 15.5, 5.55, 6.35] }); // yüksek duvar; delik: uydudaki gölgenin içinden geçen ışık
  seg(0, 1.1, 1.1, 0, 1.3, 1.6, 1.3, 1.6, bt(1.1, 0.4), { tohum: 2, adim: 0.8 }); seg(16.6, 0, 17.7, 1.1, 16.4, 1.6, 16.4, 1.6, (t) => ara(11.7, 11, t), { tohum: 3, adim: 0.8 }); // pahlı köşeler
  seg(17.7, 1.1, 18, 10, 16.4, 1.6, 16.8, 9.6, dg(1.1, 10), { tohum: 4 }); seg(0, 1.1, -0.2, 12, 1.3, 1.6, 1, 11.6, bt(1.1, 12), { tohum: 5 });
  seg(-0.2, 12, 7.7, 12.4, 1, 10.9, 7.7, 11.3, dal(0.8, 2.3, 3), { tohum: 6 }); seg(14.2, 10.9, 18, 10, 14, 9.8, 16.8, 9.1, dal(0.9, 2, 5), { tohum: 7 });
  seg(3.1, 6.1, 9.7, 6, 3.1, 7, 9.7, 6.9, dal(1.1, 2.7, 8), { tohum: 8 }); seg(9.8, 8.1, 12.2, 7.95, 9.8, 8.95, 12.2, 8.8, dal(0.8, 1.8, 9), { tohum: 9 }); seg(14.4, 5.6, 16.7, 5.35, 14.4, 6.45, 16.7, 6.2, dal(1.3, 2.7, 10), { tohum: 10 }); seg(1, 7.7, 2.3, 7.7, 1, 8.5, 2.3, 8.5, dal(0.8, 1.5, 11), { tohum: 11 }); seg(9.7, 7.1, 9.7, 9.2, 8.9, 7.1, 8.9, 9.2, dal(0.5, 1.2, 12), { tohum: 12 });
  const cit = (L, r) => { for (let i = 1; i < L.length; i++) engel.push([...K(...L[i - 1]), ...K(...L[i]), r]); };
  cit([[0.9, 0.8], [17, 0.8], [17.3, 9.6]], 0.75); cit([[17, 0.9], [17.2, 1.4]], 0.75); cit([[0.6, 1.2], [0.4, 11.6]], 0.6); cit([[0.4, 11.5], [7.7, 11.85]], 0.55); cit([[14.3, 10.35], [17.3, 9.6]], 0.55); cit([[3.1, 6.55], [9.7, 6.45], [9.3, 9.2]], 0.45); cit([[9.8, 8.5], [12, 8.4]], 0.45); cit([[14.6, 6], [16.7, 5.75]], 0.45); cit([[1, 8.1], [2.3, 8.1]], 0.45);
  // ---- dış sur ve iki burç: moloz taş, horasan harcı ----
  const mol = (P, Q, kal, boy, tohum, y) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1, nx = (-(Q[1] - P[1]) / l) * kal * 0.5, nz = ((Q[0] - P[0]) / l) * kal * 0.5; duvar(Ts, y ?? Math.min(ust(...P), ust(...Q)), ust, [P[0] + nx, P[1] + nz], [Q[0] + nx, Q[1] + nz], [P[0] - nx, P[1] - nz], [Q[0] - nx, Q[1] - nz], boy, { tohum, kaplama: [0, 0], mobil, adim: mobil ? 1.6 : 0.6, oyna: 0.5 }); engel.push([...P, ...Q, kal * 0.5]); };
  SUR.forEach((p, c) => { for (let i = 1; i < p.length; i++) mol(p[i - 1], p[i], 0.95, dal(0.15, 1.15, 20 + c * 3 + i), 20 + c * 5 + i); });
  BURC.forEach(([x, z], c) => { const y = ust(x, z), n = mobil ? 4 : 6, q = (i) => { const a = Math.PI * (0.52 + (0.96 * i) / n); return [x + 1.75 * Math.cos(a) + 0.5, z + 2.1 * Math.sin(a)]; }; for (let i = 0; i < n; i++) mol(q(i), q(i + 1), 1, (t) => ara(1.1, 2.7, gur((i + t) * 0.8 + c * 9, 3.3)) * (i === 0 ? ara(0.4, 1, t) : i === n - 1 ? ara(1, 0.35, t) : 1), 40 + c * 10 + i, y); });
  // ---- kuzeybatıdaki tonozlu küçük yapı: iki yan duvar, tonozun başlangıcı ve arka (kuzey) alın duvarı ----
  { const { o, u, hu, hv } = TONOZ, v = [-u[1], u[0]], W = (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b], y = ust(...o) + 0.15, ic = hu - 0.6, dr = ic + 0.45, uzen = 1.05, omuz = 0.45, n = mobil ? 5 : 9, KA = mobil ? 0.5 : 0.3;
    const tepeAci = (t, s) => sik(1.32 - 0.95 * yum(0.35, 1, t) - 0.45 * gur(t * 5 + (s > 0 ? 5 : 0), 6.6) - 0.3 * rast(Math.round(t * 40) + (s > 0 ? 50 : 0), 71), 0.2, 1.3); // t: 0 arka (kuzey), 1 yıkık giriş; tonoz tepeye varmadan kırık
    const q4 = (P, nn, r, hw, hh, tur = 0) => { const I = P.map((p, k) => Ts.k1(p[0], p[1], p[2], r, [[-1, 1, 1, -1][k] * hw, [-1, -1, 1, 1][k] * hh, hw, hh + tur * 10], nn)), a = P[1].map((q, e) => q - P[0][e]), b = P[3].map((q, e) => q - P[0][e]), g = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; if (g[0] * nn[0] + g[1] * nn[1] + g[2] * nn[2] > 0) Ts.dort(...I); else Ts.dort(I[3], I[2], I[1], I[0]); }, nk = (a, b, h) => { const p = W(a, b); return [p[0], y + h, p[1]]; };
    for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const b0 = ara(-hv, hv, i / n), b1 = ara(-hv, hv, (i + 1) / n), hw = (b1 - b0) / 2, am = tepeAci((i + 0.5) / n, s), alt = Math.min(...[b0, b1].flatMap((b) => [ust(...W(ic * s, b)), ust(...W(hu * s, b))])) - y - 0.35, no = i * 9 + (s + 1) * 50;
      const icK = [], disK = [], sat = (L, h0, h1, x, boy) => { const m = Math.max(1, Math.round((h1 - h0) / boy)); for (let k = 0; k <= m; k++) L.push([x, ara(h0, h1, k / m)]); }; sat(icK, alt, uzen, ic, 0.42); const ka = Math.max(1, Math.round(am / KA)); for (let k = 1; k <= ka; k++) { const t = (am * k) / ka; icK.push([ic * Math.cos(t), uzen + ic * Math.sin(t)]); }
      sat(disK, alt, uzen + omuz, hu, 0.42); const a0 = Math.asin(omuz / dr); if (am > a0 + 0.05) { const m = Math.max(1, Math.round((am - a0) / KA)); for (let k = 0; k <= m; k++) { const t = ara(a0, am, k / m); disK.push([Math.min(hu, dr * Math.cos(t)), uzen + dr * Math.sin(t)]); } }
      for (const [L, yn] of [[icK, -1], [disK, 1]]) for (let k = 1; k < L.length; k++) { const [x0, h0] = L[k - 1], [x1, h1] = L[k], l = Math.hypot(x1 - x0, h1 - h0); if (l < 0.02) continue; const nx = ((h1 - h0) / l) * yn, ny = (-(x1 - x0) / l) * yn; q4([nk(x0 * s, b0, h0), nk(x0 * s, b1, h0), nk(x1 * s, b1, h1), nk(x1 * s, b0, h1)], [u[0] * nx * s, ny, u[1] * nx * s], tasRenk(KESME, no + k, yn + 7), hw, l / 2); }
      const pi = icK.at(-1), pd = disK.at(-1), kir = carp(DOLGU, 1.1); q4([nk(pi[0] * s, b0, pi[1]), nk(pi[0] * s, b1, pi[1]), nk(pd[0] * s, b1, pd[1]), nk(pd[0] * s, b0, pd[1])], [0, 1, 0], kir, 0.4, 0.3, 2);
      for (const [b, e, k] of [[b0, -1, i - 1], [b1, 1, i + 1]]) { if (k >= 0 && k < n && tepeAci((k + 0.5) / n, s) >= am - 0.02) continue; const E = [v[0] * e, 0, v[1] * e]; q4([nk(ic * s, b, alt), nk(hu * s, b, alt), nk(hu * s, b, uzen), nk(ic * s, b, uzen)], E, kir, 0.35, 0.6, 2); const m = 3; for (let q = 0; q < m; q++) { const t0 = (am * q) / m, t1 = (am * (q + 1)) / m, di = (t) => [Math.min(hu, dr * Math.cos(t)), uzen + Math.max(dr * Math.sin(t), t === 0 ? 0 : 0)], [p, r2] = [di(t0), di(t1)]; q4([nk(ic * Math.cos(t0) * s, b, uzen + ic * Math.sin(t0)), nk(p[0] * s, b, p[1]), nk(r2[0] * s, b, r2[1]), nk(ic * Math.cos(t1) * s, b, uzen + ic * Math.sin(t1))], E, kir, 0.3, 0.3, 2); } } }
      engel.push([...W((ic + 0.3) * s, -hv), ...W((ic + 0.3) * s, hv), 0.33]); }
    duvar(Ts, y, ust, W(-hu, -hv - 0.5), W(hu, -hv - 0.5), W(-hu, -hv + 0.05), W(hu, -hv + 0.05), (t) => 1.1 + 1.25 * Math.sin(Math.PI * sik(t, 0, 1)), { tohum: 61, renk: KESME, mobil, oyna: 0.5, ...TA }); engel.push([...W(-hu, -hv - 0.22), ...W(hu, -hv - 0.22), 0.33]); }
  // ---- dökülmüş taşlar ----
  const yolUzak = (x, z) => uzakYol(x, z, PATIKA), duvarda = (x, z) => engel.some(([a, b, c, d, r]) => uzak(x, z, a, b, c, d) < r + 0.1);
  { const n = mobil ? 45 : 170; let k = 0; for (let i = 0; k < n && i < n * 6; i++) { // iç kalenin yıkılan blokları: duvar diplerinde, daha çok kuzey eteğinde
      const u = rast(i, 71), v = rast(i, 72), g = Math.sqrt(-2 * Math.log(rast(i, 73) + 1e-6)) * Math.cos(6.28 * rast(i, 74)); let a, b; if (u < 0.34) [a, b] = [v * 19 - 1, -1.2 - Math.abs(g) * 3.4]; else if (u < 0.5) [a, b] = [19 + Math.abs(g) * 1.8, v * 13 - 1]; else if (u < 0.66) [a, b] = [v * 18, 12.8 + Math.abs(g) * 1.6]; else if (u < 0.76) [a, b] = [-1 - Math.abs(g) * 1.6, v * 13]; else [a, b] = [1.6 + v * 15, 2 + rast(i, 75) * 9.2];
      const [x, z] = K(a, b); if (duvarda(x, z) || yolUzak(x, z) < 1 || kenarda(x, z).d < 1.5) continue; const r = 0.2 + 0.24 * rast(i, 76) ** 1.5, y = ust(x, z); blok(Ts, x, y + r * 0.25, z, r * (1 + 0.6 * rast(i, 77)), r * 0.72, r * 0.85, rast(i, 78) * 6.28, (rast(i, 79) - 0.5) * 0.9, tasRenk(YERLI, i, 80), i); if (r > 0.34 && u < 0.76) engel.push([x, z, x + 0.01, z, r * 0.8]); k++; } }
  { const n = mobil ? 70 : 140; let k = 0; const yer = (i) => { if (i % 5 < 3) return [ara(16343, 16405, rast(i, 81)), ara(8664, 8757, rast(i, 82)), 0]; if (i % 5 === 3) { const q = dip[Math.floor(rast(i, 83) * dip.length)], e = 0.5 + 11 * rast(i, 84) ** 1.6; return q[2] < 6 ? null : [q[0] + q[3] * e, q[1] + q[4] * e, 1]; } return [ara(16420, 16515, rast(i, 85)), ara(8600, 8800, rast(i, 86)), 2]; };
    for (let i = 0; k < n && i < n * 5; i++) { const p = yer(i); if (!p) continue; const [x, z, t] = p; if (t === 0 && !icinde(x, z, TASLIK)) continue; if (t === 2 && (!icinde(x, z, TEPE) || kenarda(x, z).d < 2.5 || Math.hypot(x - kaleO[0], z - kaleO[1]) < 13)) continue; if (duvarda(x, z) || yolUzak(x, z) < 1.8) continue; const r = t === 2 ? 0.3 + 0.75 * rast(i, 87) ** 2 : 0.5 + 1.15 * rast(i, 87) ** 2, y = t === 2 ? ust(x, z) : T(x, z); dogalTas(Rk, x, y + r * 0.12, z, r, i + 1, mobil); if (r > 0.45) engel.push([x, z, x + 0.01, z, r * 0.75]); k++; } }
  // ---- ağlar ----
  let ucgen = 0; for (const [A, m, ad, hesap] of [[Rk, kayaMalzeme(mobil), 'kaya', true], [Or, ortuMalzeme(mobil), 'ortu', true], [Ts, tasMalzeme(mobil), 'tas', false]]) { const o = new THREE.Mesh(A.geo(hesap), m); o.name = 'hamur_sosik_' + ad; o.position.set(...KOK); o.castShadow = !mobil && ad !== 'ortu'; o.receiveShadow = true; if (ad === 'ortu') o.renderOrder = 1; grup.add(o); ucgen += A.i.length / 3; }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  // ---- yürünen yüzey ve engeller ----
  const yuruY = yuruKur([...YURU, ...BYURU]), eskiY = zemin.yuzeyY, eskiE = zemin.engelMi, H = 8, kova = new Map(); engel.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } });
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k), y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { for (const i of kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const [a, b, c, d, r] = engel[i]; if (uzak(x, z, a, b, c, d) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  return { grup, geceAyarla: () => {}, sayi: { cizim: grup.children.length, ucgen }, engel, yuruY, hazir: fotoYukle(), y0 };
}
