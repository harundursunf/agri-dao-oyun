// Ağrı Dağı patikaları: yere serilmiş, basılmaktan açılmış iz (veri/agridagi-yol.json patikalar; araclar/agridagi-yol.mjs üretir); karda ayak izli oluk.
// Patikalar 40 km tuttuğu için hepsi kurulmaz: yalnız kameranın çevresindeki parça tek ağda tutulur (tek çizim), kamera kaydıkça birkaç karede yeniden dizilir.
// Yükseklik zemin.y'den; dağ ızgarasının (45 m) kırıldığı çizgilere ek sıra konur, böylece uzun adım atsa da iz yere gömülmez. Kenar alfayla dağılır.
// Dağdaki toprak yolları (json yollar) bu dosya çizmez: koyler.js çizer.
import * as THREE from './lib/three.module.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { AGRIDAGI_KUTU as B, KORU, KAR_SINIRI, gurultu, smo } from './agridagi-yer.js';

const MX = Math.round((B.x0 + B.x1) / 2), MZ = Math.round((B.z0 + B.z1) / 2); // desenler kutunun ortasına göre: büyük koordinatta gürültü bozulmaz
const ARA = 2, OBEK = 48, dogrusal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), TOZ = [0.61, 0.555, 0.485], YEDEK = [0.47, 0.42, 0.36]; // sRGB: çiğnenmiş açık toz · renk resmi yokken yer
const KAMP = { eli: [5, 17], kamp1: [5, 16], kamp2: [4, 15], kayak: [3, 11], zirve: [2, 10], kucukAgriEtek: [3, 10] }; // kampların kendi çiğnenmiş yeri var (dag-yerleri.js): iz oraya varınca silinir

function malzemeKur(mobil, SON) {
  const bos = new THREE.DataTexture(new Uint8Array([150, 145, 138, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const U = { tCakil: { value: bos }, uKar: HAVA_U.kar, uIslak: HAVA_U.islaklik, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var, uKok: { value: new THREE.Vector2() } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
  doku('cakil_renk').then((t) => { if (t) U.tCakil.value = t; }).catch(() => 0);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uKok; attribute vec4 aIz; attribute vec2 aYon; varying vec4 vIz; varying vec2 vXz, vYon; varying float vKy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIz = aIz; vYon = aYon; vXz = position.xz + uKok; vKy = position.y + modelMatrix[3].y - normal.z * 420.0; { float ge = 1.7 * smoothstep(110.0, 700.0, distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz)) * aIz.x; vec2 yn = vec2(-aYon.y, aYon.x) * ge; transformed += vec3(yn.x, -dot(yn, normal.xz) / max(normal.y, 0.3), yn.y); }')
      // (yukarıda) uzakta iz genişler: bir pikselin altına düşüp kaybolmasın
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ float uz = length(mvPosition.xyz); mvPosition.xyz *= 1.0 - max(clamp(0.07 / max(uz, 0.1), 0.0022, 0.03), 0.006 * smoothstep(250.0, 900.0, uz)); gl_Position = projectionMatrix * mvPosition; }'); // kameraya doğru azıcık çekilir (ekrandaki yeri değişmez): araziyle titreşmez
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vIz; varying vec2 vXz, vYon; varying float vKy; vec2 pEgim = vec2(0.0); float pKar = 0.0; uniform sampler2D tCakil, tKarFoto; uniform float uKar, uIslak, uKarFotoVar;
      ${KAR_RENK_GLSL}
      float pH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float pN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), u.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + vec2(1.0, 1.0)), u.x), u.y); }
      float pCak(vec2 p) { return dot(texture2D(tCakil, p / 1.35).rgb, vec3(0.3, 0.59, 0.11)); }
      // köşeli taşlar: hc m'lik hücrede bir taş (sey: boş hücre payı), kenarı altı rastgele doğru → (kenardan uzaklık: içi < 1, sayı, eğim x, z)
      vec4 pTas(vec2 p, float hc, float sey) { vec2 q = p / hc, h0 = floor(q), hb = vec2(0.0), db = vec2(9.0); float en = 9.0, rb = 1.0; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { vec2 h = h0 + vec2(float(a), float(b)); if (pH(h + 5.0) < sey) continue; float r1 = pH(h + 17.0), r2 = pH(h + 41.0), r = 0.13 + 0.3 * r1 * r1 + 0.06 * r2; vec2 d = q - h - 0.25 - 0.5 * vec2(r1, r2); float m = length(d) / r; if (m < en) { en = m; hb = h; db = d; rb = r; } }
        if (en > 1.9) return vec4(9.0, 0.0, 0.0, 0.0); float r3 = pH(hb + 63.0), m = 0.0; vec2 yon = vec2(1.0, 0.0); for (int i = 0; i < 6; i++) { float r4 = pH(hb + vec2(float(i) * 7.0, 83.0)), ac = (float(i) + 0.75 * r4) * 1.0472 + r3 * 6.0; vec2 n = vec2(cos(ac), sin(ac)); float k = dot(db, n) / (rb * (0.62 + 0.5 * pH(hb + vec2(29.0, float(i) * 5.0)))); if (k > m) { m = k; yon = n; } }
        return vec4(m, fract(r3 * 7.3), (vec2(r3, pH(hb + 71.0)) - 0.5) * 0.5 - yon * smoothstep(0.66, 0.92, m)); }
      // karda üst üste ayak izleri (0,72 m adım, iki sıra): yo iz ekseninden yana m, sb yol boyunca m
      float pAyak(vec2 yo, float n2, float n3) { float iz = 0.0; for (int a = 0; a < 2; a++) { float f = float(a), kay = (f - 0.5) * 0.26 + 0.3 * (pN(vec2(yo.y * 0.22, f * 9.0)) - 0.5), yan = yo.x - kay, sg = yan < 0.0 ? -1.0 : 1.0, sb = yo.y / 0.72 + f * 0.37 + 0.25 * pN(vec2(yo.y * 0.4, f * 5.0)) + (sg > 0.0 ? 0.5 : 0.0), h = floor(sb);
        vec2 d = vec2(abs(yan) - 0.12 - 0.05 * pH(vec2(h, f + sg)), (fract(sb) - 0.5) * 0.72 + 0.12 * (pH(vec2(h + 3.0, f - sg)) - 0.5)); d.x += d.y * 0.2 * (pH(vec2(h, f + 9.0)) - 0.2); d += (vec2(n2, n3) - 0.5) * 0.05; float bo = 0.85 + 0.35 * pH(vec2(h + 7.0, f * 2.0 + sg)), sil = 0.35 + 0.65 * smoothstep(0.15, 0.6, pH(vec2(h + 11.0, f + sg * 3.0))); iz = max(iz, sil * (1.0 - smoothstep(0.35, 1.25, length(d / vec2(0.07, 0.165)) / bo))); } return iz; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float px = length(fwidth(vXz)), yakin = 1.0 - smoothstep(0.02, 0.14, px), orM = 1.0 - smoothstep(0.1, 0.5, px), n0 = pN(vXz * 0.55), n1 = pN(vXz * 2.3 + 7.0), n2 = pN(vXz * 9.0 + 3.0);
      float eskiKar = smoothstep(0.3, 0.62, vIz.w + (n0 - 0.5) * 0.3 + (n1 - 0.5) * 0.2), uS = mix(5400.0, 800.0, smoothstep(0.0, 0.72, uKar)) + (n0 - 0.5) * 120.0; // yazın da kalan kar ve buz · yeni kar yukarıdan aşağı iner (agridagi-arazi.js ile aynı)
      pKar = max(smoothstep(uS - 160.0, uS + 160.0, vKy) * step(0.005, uKar), eskiKar);
      float cl = 0.5, ku = abs(vIz.x) * mix(1.0, 1.22, pKar); if (pKar < 0.98) { cl = pCak(vXz) * 0.6 + dot(texture2D(tCakil, vXz / 4.1 + 0.37).rgb, vec3(0.3, 0.59, 0.11)) * 0.4; }
      float k = ku + (n0 - 0.5) * mix(0.34, 0.2, pKar) + (n1 - 0.5) * mix(0.4, 0.14, pKar) * orM + (n2 - 0.5) * mix(0.34, 0.07, pKar) * yakin + (0.35 - cl) * 0.5 * yakin * (1.0 - pKar); // kenar düzensiz: taşın üstü açık kalır, arası dolar
      float ic = 1.0 - smoothstep(0.1, 0.6, k), al = (1.0 - smoothstep(mix(0.42, 0.46, yakin), mix(0.98, 0.7, yakin), k)) * vIz.z * (0.82 + 0.18 * smoothstep(0.2, 0.6, pN(vXz * 0.21 + 19.0)));
      float leke = pN(vXz * 0.9 + 51.0), ince = pN(vXz * 23.0 + 9.0); diffuseColor.rgb *= mix(1.0, clamp(0.35 + cl * 1.45, 0.45, 1.7), 0.75 * max(yakin, 0.35)) * (0.84 + 0.26 * ic) * (0.86 + 0.28 * mix(leke, n1, 0.35)) * (1.0 + (ince - 0.5) * 0.3 * yakin);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 0.99, 0.9), smoothstep(0.35, 0.75, n0)) * (1.0 + 0.22 * smoothstep(0.12, 0.6, px)); // yer yer kızıl toz
      vec2 yanY = vec2(-vYon.y, vYon.x); float yb = sign(vIz.x) * smoothstep(0.12, 0.3, k) * (1.0 - smoothstep(0.45, 0.75, k)); pEgim = yanY * yb * mix(0.2, 0.3, pKar) * vIz.z; // oluğun yanları: ortası hafif çukur
      if (yakin > 0.02 && pKar < 0.98) { float e = 0.025, c0 = pCak(vXz); pEgim += vec2(pCak(vXz + vec2(e, 0.0)) - c0, pCak(vXz + vec2(0.0, e)) - c0) / e * 0.017 * yakin * (1.0 - pKar);
        // izin iki yanına itilmiş taşlar, ortasında tek tek gömülü olanlar (karda örtülü)
        float ac = (1.0 - pKar) * yakin * vIz.z, bant = smoothstep(0.36, 0.6, k) * (1.0 - smoothstep(0.98, 1.25, k)); vec4 t1 = pTas(vXz, 0.19, 1.0 - 0.62 * bant); ${mobil ? '' : 'vec4 t2 = pTas(vXz + 3.7, 0.43, 0.74 + 0.2 * leke); if (t2.x < t1.x && k < 1.1) t1 = t2;'}
        float tas = (1.0 - smoothstep(0.9, 1.0, t1.x)) * ac * step(k, 1.3), golge = (1.0 - smoothstep(1.0, 1.55, t1.x)) * ac * (1.0 - tas) * step(k, 1.3);
        diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.42 * golge), mix(vec3(0.07, 0.066, 0.063), vec3(0.25, 0.23, 0.205), t1.y) * (0.6 + cl * 0.9) * (0.85 + 0.3 * n2), tas); al = max(al, max(tas, golge * 0.5) * vIz.z); pEgim = mix(pEgim, t1.zw, tas); }
      diffuseColor.rgb *= 1.0 - 0.38 * uIslak * (1.0 - pKar);
      if (pKar > 0.02) { float iz = 0.42; vec2 yo = vec2(vIz.x * 1.03, vIz.y); float ay = 1.0 - smoothstep(0.03, 0.16, px); if (ay > 0.01) { float n3 = pN(vXz * 11.0 + 31.0), i0 = pAyak(yo, n2, n3); iz = mix(0.42, i0, ay);${mobil ? '' : ' float yk = 1.0 - smoothstep(0.012, 0.05, px); if (yk > 0.01) pEgim += (yanY * (pAyak(yo + vec2(0.025, 0.0), n2, n3) - i0) + vYon * (pAyak(yo + vec2(0.0, 0.025), n2, n3) - i0)) / 0.025 * -0.03 * yk * pKar;'} }
        float cukur = max(ic * 0.66, iz * (1.0 - smoothstep(0.5, 0.95, k))); vec3 ezik = mix(kisKarRengi(vXz) * 1.02, vec3(0.585, 0.615, 0.665) * (0.9 + 0.2 * n0), eskiKar * (1.0 - 0.7 * uKar)) * mix(vec3(0.95, 0.97, 1.0), vec3(0.56, 0.625, 0.73), cukur) * (0.96 + 0.08 * n2);
        diffuseColor.rgb = mix(diffuseColor.rgb, ezik, pKar * 0.96); al *= mix(1.0, 0.92, pKar); }
      diffuseColor.a *= al * mix(1.0, 0.8, smoothstep(0.08, 0.5, px)) * (1.0 - smoothstep(${(SON * 0.45).toFixed(1)}, ${(SON * 0.97).toFixed(1)}, length(vViewPosition))); if (diffuseColor.a < 0.012) discard;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(clamp(pEgim, -1.1, 1.1), 0.0, 0.0).xzyw).xyz * (1.0 - smoothstep(0.05, 0.4, px)));') // kabartma eğimi dünya ekseninde (x, z) hesaplanır; dFdx yatık bakışta kesik çizgi çıkarıyordu
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, uIslak * (1.0 - pKar) * 0.7);');
  };
  m.customProgramCacheKey = () => 'agridagi-patika-4' + (mobil ? 'm' : ''); return { m, bos, U };
}

// köşe dizisi → merkezcil Catmull–Rom, eşit aralıklı (ARA m) sık hat: Float32 [x, z, tx, tz] (x, z kutunun ortasına göre)
function sikHat(n) {
  const S = [], P = (i) => (i < 0 ? [2 * n[0][0] - n[1][0], 2 * n[0][1] - n[1][1]] : i >= n.length ? [2 * n.at(-1)[0] - n.at(-2)[0], 2 * n.at(-1)[1] - n.at(-2)[1]] : n[i]);
  for (let i = 0; i < n.length - 1; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), h = (p, q) => Math.sqrt(Math.hypot(p[0] - q[0], p[1] - q[1])) || 1e-3, t1 = h(a, b), t2 = t1 + h(b, c), t3 = t2 + h(c, d), m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2));
    for (let k = 0; k < m; k++) { const t = t1 + ((t2 - t1) * k) / m, r = [0, 0]; for (let e = 0; e < 2; e++) { const A1 = (a[e] * (t1 - t) + b[e] * t) / t1, A2 = (b[e] * (t2 - t) + c[e] * (t - t1)) / (t2 - t1), A3 = (c[e] * (t3 - t) + d[e] * (t - t2)) / (t3 - t2), B1 = (A1 * (t2 - t) + A2 * t) / t2, B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1); r[e] = (B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1); } S.push(r[0], r[1]); } }
  S.push(...n.at(-1)); const N = S.length / 2; let L = 0; const top = new Float64Array(N); for (let i = 1; i < N; i++) top[i] = L += Math.hypot(S[i * 2] - S[i * 2 - 2], S[i * 2 + 1] - S[i * 2 - 1]);
  const M = Math.max(2, Math.round(L / ARA)), H = new Float32Array((M + 1) * 4); let i = 1; for (let k = 0; k <= M; k++) { const s = (L * k) / M; while (i < N - 1 && top[i] < s) i++; const e = top[i] - top[i - 1] || 1, t = (s - top[i - 1]) / e; H[k * 4] = S[i * 2 - 2] + (S[i * 2] - S[i * 2 - 2]) * t - MX; H[k * 4 + 1] = S[i * 2 - 1] + (S[i * 2 + 1] - S[i * 2 - 1]) * t - MZ; }
  for (let k = 0; k <= M; k++) { const a = Math.max(0, k - 1) * 4, b = Math.min(M, k + 1) * 4, x = H[b] - H[a], z = H[b + 1] - H[a + 1], l = Math.hypot(x, z) || 1; H[k * 4 + 2] = x / l; H[k * 4 + 3] = z / l; }
  return { H, M, ds: L / M, L };
}

export async function kur(T) {
  const { zemin, mobil } = T, PL = (T.patikalar ?? []).filter((p) => p.n?.length > 1); if (!PL.length) return {};
  const KOL = mobil ? [-1, 0, 1] : [-1, -0.36, 0.36, 1], C = KOL.length, R = mobil ? 340 : 950, SIRA = mobil ? 1000 : 2600, KAY = mobil ? 30 : 45; // sıra sınırı → en çok üçgen: 4 bin / 15,6 bin
  const HAT = [], YARI = (OBEK * ARA) / 2 + 4; for (const p of PL) { if (HAT.length) await new Promise((c) => setTimeout(c, 0)); const h = sikHat(p.n), O = []; for (let a = 0; a < h.M; a += OBEK) { const b = Math.min(h.M, a + OBEK), o = ((a + b) >> 1) * 4; O.push({ a, b, x: h.H[o], z: h.H[o + 1] }); } HAT.push({ ...h, gen: p.gen ?? 1.2, O }); }
  const KM = KORU.filter((k) => KAMP[k.ad]).map((k) => [k.x - MX, k.z - MZ, ...KAMP[k.ad]]);
  const V = SIRA * C, G = { poz: new Float32Array(V * 3), nor: new Float32Array(V * 3), renk: new Float32Array(V * 3), iz: new Float32Array(V * 4), yon: new Float32Array(V * 2) }, D = new (V > 65535 ? Uint32Array : Uint16Array)((SIRA - 1) * (C - 1) * 6);
  const geo = new THREE.BufferGeometry(), A = { poz: ['position', 3], nor: ['normal', 3], renk: ['color', 3], iz: ['aIz', 4], yon: ['aYon', 2] }; for (const k in A) geo.setAttribute(A[k][0], new THREE.BufferAttribute(new Float32Array(V * A[k][1]), A[k][1]).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(new THREE.BufferAttribute(new D.constructor(D.length), 1).setUsage(THREE.DynamicDrawUsage)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 2); geo.setDrawRange(0, 0);
  const { m, bos, U } = malzemeKur(mobil, R), ag = new THREE.Mesh(geo, m), grup = new THREE.Group(); ag.name = 'agridagi_patika'; ag.receiveShadow = !mobil; ag.renderOrder = 1; ag.visible = false; grup.name = 'agridagi_yol'; grup.add(ag);
  // yazın karlı mı: arazi parçası söylüyorsa ondan, yoksa uydudaki buz ve kayak yamacının kar sınırı
  const karli = (x, z, y) => T.parca?.arazi?.kar?.(x, z) ?? Math.max(T.buz(x, z), smo(KAR_SINIRI - 40, KAR_SINIRI + 60, y) * smo(900, 500, Math.hypot(x - 14223, z + 19210)));
  let is = null, cx = 1e9, cz = 1e9, sira = 0, uc = 0, ucgen = 0;

  // bir sıra: hattın dikine C köşe. x, z kutunun ortasına göre
  function siraKoy(h, x, z, tx, tz, s) {
    if (sira >= SIRA) return false; const X = x + MX, Z = z + MZ, l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const w = (h.gen / 2) * (1.38 + 0.26 * gurultu(s / 9, 3.7)), kay = 0.16 * gurultu(s / 6, 11.3);
    let a = Math.min(1, 0.15 + s / 2.5, 0.15 + (h.L - s) / 2.5); for (const k of KM) { const d = Math.hypot(x - k[0], z - k[1]); if (d < k[3]) a *= smo(k[2], k[3], d); }
    const e = 16, gx = (zemin.y(X + e, Z) - zemin.y(X - e, Z)) / (2 * e), gz = (zemin.y(X, Z + e) - zemin.y(X, Z - e)) / (2 * e), nl = Math.hypot(gx, 1, gz), yer = T.renk?.(X, Z) ?? YEDEK, p = 0.95 + 0.1 * gurultu(s / 17, 5.1), pr = (yer[0] + yer[1] + yer[2]) / 3; let kr = -1;
    for (let c = 0; c < C; c++) { const u = KOL[c], b = u * w + kay, vx = x - tz * b, vz = z + tx * b, y = zemin.y(vx + MX, vz + MZ), v = sira * C + c; if (kr < 0) kr = karli(X, Z, y);
      G.poz[v * 3] = vx - is.x; G.poz[v * 3 + 1] = y + 0.035 - is.y; G.poz[v * 3 + 2] = vz - is.z; G.nor[v * 3] = -gx / nl; G.nor[v * 3 + 1] = 1 / nl; G.nor[v * 3 + 2] = -gz / nl;
      for (let q = 0; q < 3; q++) G.renk[v * 3 + q] = dogrusal(Math.min(0.78, (yer[q] * 0.42 + TOZ[q] * (0.42 + pr * 0.75) * 0.58) * 1.24 * p)); // çevresinin açığı: üstü sıyrılmış, tozlu
      G.iz[v * 4] = u; G.iz[v * 4 + 1] = s; G.iz[v * 4 + 2] = a; G.iz[v * 4 + 3] = kr; G.yon[v * 2] = tx; G.yon[v * 2 + 1] = tz; }
    if (is.bagli) for (let q = 0; q < C - 1; q++) { const o = (sira - 1) * C + q, n = sira * C + q; D[uc++] = o; D[uc++] = o + 1; D[uc++] = n; D[uc++] = o + 1; D[uc++] = n + 1; D[uc++] = n; } is.bagli = true; sira++; return true;
  }
  const KES = []; // iki sık nokta arasında ızgaranın kırılma çizgileri (dikey, yatay, köşegen)
  const kesisme = (x0, z0, x1, z1) => { KES.length = 0; const a0 = (x0 + MX - B.x0) / B.dx, b0 = (z0 + MZ - B.z0) / B.dz, a1 = (x1 + MX - B.x0) / B.dx, b1 = (z1 + MZ - B.z0) / B.dz; for (const [p, q] of [[a0, a1], [b0, b1], [a0 + b0, a1 + b1]]) { const f = Math.floor(p), g = Math.floor(q); if (f !== g) { const t = (Math.max(f, g) - p) / (q - p); if (t > 0.02 && t < 0.98) KES.push(t); } } return KES.sort((p, q) => p - q); };
  function basla(x, z) { is = { x: Math.round(x - MX), z: Math.round(z - MZ), y: Math.round(zemin.y(x, z)), px: x - MX, pz: z - MZ, i: 0, L: [], k: -1, bagli: false }; sira = uc = 0; for (const h of HAT) for (const o of h.O) { const d = Math.hypot(o.x - is.px, o.z - is.pz); if (d < R + YARI) is.L.push({ h, o, d }); } }
  function ilerle(butce) { // en çok "butce" sıra; bitince true
    const ilk = sira; for (; is.i < is.L.length; is.i++, is.k = -1) { const { h, o } = is.L[is.i], H = h.H, ard = is.i && is.L[is.i - 1].h === h && is.L[is.i - 1].o.b === o.a; if (is.k < 0) { is.k = o.a; if (!ard) is.bagli = false; else is.k++; }
      for (; is.k <= o.b; is.k++) { if (sira - ilk > butce) return false; const k = is.k, q = k * 4, x = H[q], z = H[q + 1]; 
        if (is.bagli && k > 0) for (const t of kesisme(H[q - 4], H[q - 3], x, z)) if (!siraKoy(h, H[q - 4] + (x - H[q - 4]) * t, H[q - 3] + (z - H[q - 3]) * t, H[q - 2] + (H[q + 2] - H[q - 2]) * t, H[q - 1] + (H[q + 3] - H[q - 1]) * t, (k - 1 + t) * h.ds)) return true;
        const d = Math.hypot(x - is.px, z - is.pz), adim = d < (mobil ? 40 : 90) ? 1 : d < 220 ? 2 : d < 480 ? 4 : 8, don = k > 1 && k < h.M - 1 ? Math.abs(H[q - 6] * H[q + 7] - H[q - 5] * H[q + 6]) : 1; // uzakta seyrek; dönemeçte sık
        if (is.bagli && k % adim && k !== o.a && k !== o.b && don < (adim > 4 ? 0.55 : adim > 2 ? 0.35 : 0.22)) continue; if (!siraKoy(h, x, z, H[q + 2], H[q + 3], k * h.ds)) return true; } }
    return true; }
  function yaz() { ag.position.set(is.x + MX, is.y, is.z + MZ); ag.updateMatrix(); ag.updateMatrixWorld(true); U.uKok.value.set(is.x, is.z); const n = sira * C; for (const k in A) { const a = geo.attributes[A[k][0]], u = n * A[k][1]; a.array.set(G[k].subarray(0, u)); a.clearUpdateRanges(); a.addUpdateRange(0, u); a.needsUpdate = true; } geo.index.array.set(D.subarray(0, uc)); geo.index.clearUpdateRanges(); geo.index.addUpdateRange(0, uc); geo.index.needsUpdate = true; geo.setDrawRange(0, uc); ucgen = uc / 3; ag.visible = uc > 0; geo.boundingSphere.center.set(0, 0, 0); geo.boundingSphere.radius = R * 1.6 + 100; cx = is.px + MX; cz = is.pz + MZ; is = null; }
  ag.matrixAutoUpdate = false; const k0 = T.ctx?.kip?.konum?.(); if (k0 && Number.isFinite(k0.x)) { basla(k0.x, k0.z); if (is.L.length) { ilerle(1e9); yaz(); } else { cx = k0.x; cz = k0.z; is = null; } }
  return { grup, get ucgen() { return ucgen; }, get sira() { return sira; }, SIRA,
    guncelle(dt, D) { if (is) { if (ilerle(mobil ? 70 : 130)) yaz(); return; } if (Math.hypot(D.kx - cx, D.kz - cz) > KAY) { basla(D.kx, D.kz); if (!is.L.length) { cx = D.kx; cz = D.kz; is = null; ag.visible = false; geo.setDrawRange(0, 0); } } },
    birak() { grup.removeFromParent(); geo.dispose(); m.dispose(); bos.dispose(); } };
}
