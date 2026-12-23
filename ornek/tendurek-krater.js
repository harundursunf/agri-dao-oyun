// Tendürek Dağı'nın büyük krateri (249 m derin): KRATER kutusunun ince arazisi. Veri veri/tendurek-krater.bin (araclar/tendurek-krater-veri.mjs).
// Izgara zemin.ekler'in başına girer: zemin.y ve zemin.izgara kutu içinde bu ağdan okunur (çizilen üçgenlerle aynı köşegen). birak() geri çıkarır.
// Masaüstü 10 m, telefon 20 m (her iki aygıtta fizik kendi çizdiği ağla aynı). Kutunun kenarı 40 m'lik kaba ızgarayla birebir (tendurek-arazi.js kutunun içini çizmez).
// Çizim: arazi ağı + duvardaki lav katmanı çıkıntıları (iki biçim, örneklenmiş). Hepsi tek malzeme: üç eksenli kaya, yatay lav bantları, kızıl cüruf, döküntü, kül, mineral, kar.
import * as THREE from './lib/three.module.js';
import { Izgara } from './sahne.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { KRATER, gurultu, rastgele, smo } from './tendurek-yer.js';

export const KOT = 3300, krater_n = 161, krater_d = 10; // yükseklikler KOT'tan cm; düğüm sayısı ve aralığı (m)
// Buhar bacaları: tendurek-buhar.js kullanır. Yerleri TEMSİLÎDİR (tek tek noktaları ölçülmüş değil): dipte ve iç yamacın eteğinde, eğimi 0,4'ten az yerler. r m, guc 0..1
export const BACALAR = [
  { x: -22640, z: 18470, r: 3, guc: 1 }, { x: -22590, z: 18520, r: 2, guc: 0.6 }, { x: -22560, z: 18430, r: 2.4, guc: 0.8 }, { x: -22530, z: 18360, r: 1.6, guc: 0.45 }, { x: -22600, z: 18300, r: 2, guc: 0.55 },
  { x: -22670, z: 18400, r: 1.8, guc: 0.5 }, { x: -22700, z: 18440, r: 2.6, guc: 0.85 }, { x: -22690, z: 18530, r: 2, guc: 0.65 }, { x: -22500, z: 18490, r: 2.2, guc: 0.7 }, { x: -22480, z: 18420, r: 1.5, guc: 0.4 }, { x: -22620, z: 18570, r: 1.8, guc: 0.5 }, { x: -22730, z: 18330, r: 1.5, guc: 0.35 }, { x: -22508, z: 18362, r: 1.8, guc: 0.55 },
];
const KX = (KRATER.x0 + KRATER.x1) / 2, KZ = (KRATER.z0 + KRATER.z1) / 2, MX = KRATER.x + 16 - KX, MZ = KRATER.z - 10 - KZ; // ağın kökü (kutunun ortası) ve çukurun ekseni (köke göre)

// ---------- malzeme ----------
const tek = (hex, renk) => { const c = new THREE.Color(hex), t = new THREE.DataTexture(new Uint8Array(renk ? [c.getHex(THREE.SRGBColorSpace) >> 16, (c.getHex(THREE.SRGBColorSpace) >> 8) & 255, c.getHex(THREE.SRGBColorSpace) & 255, 255] : [128, 128, 255, 255]), 1, 1); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const v3 = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
// Büyük renk uydudan (tRenk, 10 m); yakın ayrıntı CC0 fotoğraflardan, yalnız parlaklık olarak
function malzemeKur(mobil, renk) {
  const tRenk = new THREE.DataTexture(new Uint8Array(renk), krater_n, krater_n); Object.assign(tRenk, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  const yedek = { kaya: tek('#3a342c', true), moloz: tek('#948862', true), cakil: tek('#dad6ce', true), n: tek('#8080ff', false) };
  const U = { tRenk: { value: tRenk }, tKaya: { value: yedek.kaya }, tMoloz: { value: yedek.moloz }, tCakil: { value: yedek.cakil }, tKayaN: { value: yedek.n }, tMolozN: { value: yedek.n } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const hazir = Promise.all([['tKaya', 'kaya_renk', true], ['tMoloz', 'arsa_toprak_renk', true], ['tCakil', 'cakil_renk', true], ...(mobil ? [] : [['tKayaN', 'kaya_normal', false], ['tMolozN', 'arsa_toprak_normal', false]])].map(([u, ad, renk]) => doku(ad, { renk }).then((t) => { if (t) U[u].value = t; }).catch(() => 0)));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uHavaIslak: HAVA_U.islaklik, uHavaKar: HAVA_U.kar, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aYer, aEk; varying vec4 vYer, vEk; varying vec3 vKp, vKn; varying float vKg;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vYer = aYer; vEk = aEk; vKn = objectNormal; vKp = transformed; vKg = 1.0;
        #ifdef USE_INSTANCING
          vKg = clamp(position.y + 0.5, 0.0, 1.0); vKp = (instanceMatrix * vec4(transformed, 1.0)).xyz; mat3 kM3 = mat3(instanceMatrix); vKn = normalize(kM3 * (objectNormal / vec3(dot(kM3[0], kM3[0]), dot(kM3[1], kM3[1]), dot(kM3[2], kM3[2]))));
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vYer, vEk; varying vec3 vKp, vKn; varying float vKg; uniform float uHavaIslak, uHavaKar, uKarFotoVar; uniform sampler2D tRenk, tKaya, tMoloz, tCakil, tKayaN, tMolozN, tKarFoto;
      ${KAR_RENK_GLSL}
      float kH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float kN(vec3 p) { vec3 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
        return mix(mix(mix(kH(i), kH(i + vec3(1,0,0)), u.x), mix(kH(i + vec3(0,1,0)), kH(i + vec3(1,1,0)), u.x), u.y), mix(mix(kH(i + vec3(0,0,1)), kH(i + vec3(1,0,1)), u.x), mix(kH(i + vec3(0,1,1)), kH(i + vec3(1,1,1)), u.x), u.y), u.z); }
      vec3 kTumsek(vec3 p, vec3 n, float h) { vec3 dpx = dFdx(p), dpy = dFdy(p); float dhx = dFdx(h), dhy = dFdy(h); vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float d = dot(dpx, r1); return normalize(abs(d) * n - sign(d) * (dhx * r1 + dhy * r2)); }
      const vec3 LU = vec3(0.3, 0.59, 0.11);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 kn0 = normalize(vKn), kp = vKp; float px = length(fwidth(kp)), yakin = 1.0 - smoothstep(0.05, 0.35, px), orta = 1.0 - smoothstep(0.5, 2.4, px);
      float ic = vYer.x, n1 = kN(kp / vec3(46.0, 34.0, 46.0) + 40.0), n2 = kN(kp / 9.0 + 90.0);
      vec2 yon = kp.xz - vec2(${MX.toFixed(1)}, ${MZ.toFixed(1)}); float yr = length(yon); yon /= max(yr, 1.0);
      yon += (vec2(n1, kN(kp / 40.0 + 11.0)) - 0.5) * 0.09; float akisG = smoothstep(90.0, 230.0, yr) * ic, akis = mix(0.5, kN(vec3(yon * 62.0, yr / 75.0) + 70.0), akisG), akisI = mix(0.5, kN(vec3(yon * 210.0, yr / 30.0) + 130.0), akisG);
      vec3 uydu = texture2D(tRenk, (kp.xz + (vec2(n2, n1) - 0.5) * 9.0 + 800.0) / 1610.0 + 0.0031056).rgb * 1.25; // yüzeyin gerçek rengi // yamaç aşağı akan döküntü çizgileri (yön birim çemberde: ek yeri yok)
      // kaya / döküntü sınırı: olukların içinde döküntü duvarın içine tırmanır
      float duvar = vYer.y + (n1 - 0.5) * 0.5 + (n2 - 0.5) * 0.3 - smoothstep(0.5, 0.85, akis) * 0.35 * (1.0 - vYer.y);
      #ifdef USE_INSTANCING
        duvar = 1.0;
      #endif
      float kaya = smoothstep(0.40, 0.56, duvar);
      // yatay lav katmanları: yatayda uzamış gürültü (mercek biçimli akıntılar); kot hafif kıvrılır
      float yk = kp.y + (n1 - 0.5) * 13.0 + kp.x * 0.015, s1 = kN(vec3(kp.x / 105.0, yk / 8.5, kp.z / 105.0) + 20.0), s2 = kN(vec3(kp.x / 42.0, yk / 2.6, kp.z / 42.0) + 55.0), bant = mix(s1, s2, 0.38 * orta);
      float yarik = (1.0 - smoothstep(0.0, 0.055, abs(s1 - 0.5))) * 0.8 + (1.0 - smoothstep(0.0, 0.07, abs(s2 - 0.42))) * 0.55 * orta; // katman araları: koyu, girintili
      // dokular: yalnız ayrıntı (ortalamasına bölünmüş); renk aşağıdaki paletten
      vec3 kw = abs(normalize(vec3(kn0.x, kn0.y * mix(1.0, 0.32, kaya), kn0.z))); kw *= kw; kw *= kw; kw /= kw.x + kw.y + kw.z;
      vec2 ux = vec2(kp.z, kp.y) / 7.0, uy = kp.xz / 7.0, uz = kp.xy / 7.0;
      vec3 kd = (texture2D(tKaya, ux).rgb * kw.x + texture2D(tKaya, uy).rgb * kw.y + texture2D(tKaya, uz).rgb * kw.z) / vec3(0.0423, 0.0343, 0.0252);
      ${mobil ? '' : 'kd *= mix(vec3(1.0), (texture2D(tKaya, ux * 0.21 + 0.3).rgb * kw.x + texture2D(tKaya, uy * 0.21 + 0.3).rgb * kw.y + texture2D(tKaya, uz * 0.21 + 0.3).rgb * kw.z) / vec3(0.0423, 0.0343, 0.0252), 0.7);'}
      kd = clamp(kd, 0.3, 2.6); float kL = dot(kd, LU);
      vec2 mu = kp.xz / 5.5; float mL = dot(texture2D(tMoloz, mu).rgb, LU) / 0.247; ${mobil ? '' : 'mL *= mix(1.0, dot(texture2D(tMoloz, mat2(0.8, 0.6, -0.6, 0.8) * mu * 0.23).rgb, LU) / 0.247, 0.6);'} mL = clamp(mL, 0.35, 1.9);
      float cL = clamp(dot(texture2D(tCakil, kp.xz / 1.9).rgb, LU) / 0.67, 0.5, 1.4);
      // kaya: koyu bazalt – açık andezit bantları; kızıl oksitlenmiş cüruf mercekleri
      vec3 kayaR = mix(${v3('#4a4440')}, ${v3('#91867a')}, smoothstep(0.30, 0.72, bant)); kayaR = mix(kayaR, uydu, 0.3 + 0.3 * n2);
      float kizil = smoothstep(0.34, 0.62, vEk.y + (s1 - 0.5) * 0.55 + (n2 - 0.5) * 0.2); kayaR = mix(kayaR, mix(${v3('#5a2f24')}, ${v3('#96593f')}, bant), kizil * 0.6);
      kayaR *= mix(1.0, 0.42, yarik * (1.0 - kizil * 0.4)) * (0.72 + 0.28 * kd) * mix(1.0, 0.86 + 0.28 * akis, 0.8);
      // döküntü: açık gri-bej, ince taneli; oluk çizgileri açık-koyu, kızıl duvarın altında kızarık
      vec3 dokR = uydu * mix(0.80, 1.16, smoothstep(0.2, 0.8, akis * 0.65 + akisI * 0.35 * orta + (1.0 - orta) * 0.17)); dokR = mix(dokR, dokR * vec3(1.16, 0.94, 0.82), smoothstep(0.25, 0.75, vEk.y + (akis - 0.5) * 0.5) * 0.6); dokR *= mix(1.0, mL, mix(0.55, 0.85, yakin));
      // dip: çakıl ve kül; dışarısı arazinin ot ve lavı
      vec3 dipR = uydu * (0.92 + 0.16 * n2) * mix(1.0, cL * mL, 0.6), disR = uydu * (0.86 + 0.28 * n1) * mix(1.0, mL, 0.7);
      vec3 yer = mix(dokR, dipR, smoothstep(0.35, 0.75, vYer.w + (n2 - 0.5) * 0.25)); yer = mix(disR, yer, smoothstep(0.3, 0.7, ic + (n2 - 0.5) * 0.3)); diffuseColor.rgb = mix(yer, kayaR, kaya);
      // baca çevresinde ve kül düzünde sönük sarı-beyaz mineral kabuk
      float mineral = smoothstep(0.34, 0.8, vEk.z + (n2 - 0.5) * 0.45 + (kN(kp / 1.7) - 0.5) * 0.4 * orta) * step(0.02, vEk.z); diffuseColor.rgb = mix(diffuseColor.rgb, mix(${v3('#cdbb78')}, ${v3('#d9d2c0')}, smoothstep(0.35, 0.65, n2)) * (0.75 + 0.25 * mL), mineral * 0.72);
      diffuseColor.rgb *= mix(1.0, 0.45 + 0.55 * smoothstep(0.35, 0.95, vEk.x), ic) * mix(0.55, 1.0, smoothstep(0.0, 0.45, vKg));
      // kar: dik duvarda tutunmaz (yalnız basamak üstleri), döküntüde oluklara, dipte her yere birikir. Kutunun dışa bakan yerinde arazinin eşiği
      float kKar = 0.0;
      if (uHavaKar > 0.005) { float egK = mix(0.42, 0.72, ic), yuk = kn0.y + (n1 - 0.5) * 0.14 + (n2 - 0.5) * 0.1 + ic * (kaya * (s1 - 0.62) * 0.35 + (akis - 0.5) * 0.16 * (1.0 - kaya)); kKar = smoothstep(egK, egK + mix(0.34, 0.12, ic), yuk) * max(smoothstep(0.08, 0.88, uHavaKar + (n2 - 0.5) * 0.32), smoothstep(0.40, 0.74, uHavaKar)) * 0.97; kKar *= 1.0 - mineral * 0.75; diffuseColor.rgb = mix(diffuseColor.rgb, kisKarRengi(kp.xz), kKar); }
      float isl = uHavaIslak * (1.0 - kKar); diffuseColor.rgb *= mix(1.0, 0.72, isl);
      // yükseklik alanı (m): normal bozma için; uzakta söner
      float kYuk = (kaya * ((s1 - 0.5) * 3.2 + (s2 - 0.5) * 1.3 * orta - yarik * 0.7 + (kL - 1.0) * 0.10 * yakin) + (1.0 - kaya) * ic * ((akis - 0.5) * 1.3 + (akisI - 0.5) * 0.45 * orta) + (mL - 1.0) * 0.05 * yakin * (1.0 - kaya)) * (1.0 - kKar * 0.75) * (1.0 - smoothstep(1.5, 7.0, px));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.55, isl), 0.9, kKar);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${mobil ? '' : `{ vec3 a = texture2D(tKayaN, ux).xyz * 2.0 - 1.0, b = texture2D(tKayaN, uy).xyz * 2.0 - 1.0, c = texture2D(tKayaN, uz).xyz * 2.0 - 1.0, d = texture2D(tMolozN, mu).xyz * 2.0 - 1.0;
        vec3 dn = (vec3(0.0, a.y, a.x) * kw.x + vec3(b.x, 0.0, b.y) * kw.y + vec3(c.x, c.y, 0.0) * kw.z) * kaya * 1.1 + vec3(d.x, 0.0, d.y) * (1.0 - kaya) * 0.8; normal = normalize(normal + (viewMatrix * vec4(dn * (1.0 - kKar * 0.85), 0.0)).xyz); }`}
      normal = kTumsek(-vViewPosition, normal, kYuk);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * kKar * (uKarFotoVar > 0.5 ? 0.3 : 1.0);')
      // arazinin yükseklik sisiyle aynı (stiller/ortak.js): dağ ovanın pusunun üstünde kalır
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
        { float dkSisK = mix(1.0, 0.08, smoothstep(cameraPosition.y + 200.0, cameraPosition.y + 2200.0, vKp.y + ${KOT.toFixed(1)}));
          #ifdef FOG_EXP2
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * dkSisK * dkSisK * vFogDepth * vFogDepth);
          #else
            float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'tendurek-krater-v2' + (mobil ? 'm' : '');
  return { m, hazir, birak() { m.dispose(); tRenk.dispose(); for (const t of Object.values(yedek)) t.dispose(); } }; // fotoğraf dokuları varlik.js'in ortak önbelleğinde: bırakılmaz
}

// ---------- lav katmanı çıkıntıları ----------
// Birim blok: x eni −0,5…0,5, y boyu, +z yamaçtan dışarı. Yan yana sütunlar (soğuma çatlaklı bazalt) farklı öne çıkar; uçlar yamaca gömülür. Düz gölgeli.
function cikintiBicim(tohum, sutun) {
  const r = rastgele(tohum), P = [], X = [0]; for (let i = 0; i < sutun; i++) X.push(X[i] + 0.55 + r()); const L = X[sutun], uc = (a, b, c) => P.push(...a, ...b, ...c), dort = (a, b, c, d) => { uc(a, b, c); uc(a, c, d); }; let on = null;
  for (let i = 0; i < sutun; i++) {
    const t = (i + 0.5) / sutun, g = Math.pow(Math.sin(Math.PI * t), 0.45), x0 = X[i] / L - 0.5, x1 = X[i + 1] / L - 0.5, z = g * (0.62 + 0.38 * r()) - 0.25, ust = 0.5 - (1 - g) * 0.35 - r() * 0.22, orta = -0.02 + (r() - 0.5) * 0.3, zo = z + 0.05 + r() * 0.13, za = z - 0.06 - r() * 0.12, e = (r() - 0.5) * 0.09, j = (v) => v + (r() - 0.5) * 0.03;
    const K = { a0: [j(x0), -0.55, za], a1: [j(x1), -0.55, za + e], o0: [j(x0), orta, zo], o1: [j(x1), orta + e, zo + e], u0: [j(x0), ust, z], u1: [j(x1), ust + e, z + e], g0: [x0, ust + 0.1, -0.95], g1: [x1, ust + 0.1 + e, -0.95] };
    dort(K.a0, K.a1, K.o1, K.o0); dort(K.o0, K.o1, K.u1, K.u0); dort(K.u0, K.u1, K.g1, K.g0);
    const yan = (p, q, a, o, u, gg) => { const A = [p[a][0], -0.55, -0.95]; if (q) { uc(A, p[a], p[o]); uc(A, p[o], p[u]); uc(A, p[u], p[gg]); } else { uc(A, p[o], p[a]); uc(A, p[u], p[o]); uc(A, p[gg], p[u]); } }; // sütunun iki yanağı (komşudan öndeyse görünür)
    if (!on || zo > on.zo) yan(K, true, 'a0', 'o0', 'u0', 'g0'); if (on && on.zo > zo) yan(on.K, false, 'a1', 'o1', 'u1', 'g1'); on = { K, zo };
  }
  yanSon(on.K); function yanSon(K) { const A = [K.a1[0], -0.55, -0.95]; uc(A, K.o1, K.a1); uc(A, K.u1, K.o1); uc(A, K.g1, K.u1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
// Yerleri: her yön için eksenden dışarı kesit alınır; aynı kottaki (≈13 m arayla) duvar noktalarına eş yükselti boyunca yan yana dizilir → yatay kaya bantları
function cikintiYer(iz, mA, mB, mobil, yolUzak) {
  const r = rastgele(4177), L = [], adimA = mobil ? 0.042 : 0.0195, katB = mobil ? 26 : 13, N0 = krater_n, q3 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), yer = new THREE.Vector3(), boy = new THREE.Vector3(), HY = (x, z) => iz.yukseklik(x + KX, z + KZ);
  for (let a = 0; a < Math.PI * 2; a += adimA) {
    const c = Math.cos(a), s = Math.sin(a); let y0 = HY(MX + c * 120, MZ + s * 120);
    for (let u = 132; u < 690; u += 12) {
      const y1 = HY(MX + c * u, MZ + s * u), egri = gurultu(c * 3 + 5, s * 3) * 7, k0 = Math.floor((y0 + egri) / katB), k1 = Math.floor((y1 + egri) / katB);
      if (k1 > k0) { const t = (k1 * katB - y0 - egri) / (y1 - y0), ru = u - 12 + 12 * t, x = MX + c * ru, z = MZ + s * ru, i = Math.round((x + KX - KRATER.x0) / krater_d), j = Math.round((z + KZ - KRATER.z0) / krater_d), o = (j * N0 + i) * 4, d = mA[o + 1] / 255, kum = gurultu(c * 7 + k1 * 3.7, s * 7) * 0.5 + 0.5; // kum: bant parça parça (mercek)
        if (i > 2 && j > 2 && i < N0 - 3 && j < N0 - 3 && d > 0.55 && kum > 0.34 + 0.3 * (1 - d) && yolUzak(x + KX, z + KZ) > 9) {
          const gx = (HY(x + 9, z) - HY(x - 9, z)) / 18, gz = (HY(x, z + 9) - HY(x, z - 9)) / 18, g = Math.hypot(gx, gz) || 1, en = ru * adimA * (1.15 + r() * 0.5), h = (3.2 + 4.2 * r() * r()) * (0.7 + 0.6 * kum), yat = 0.9 + r() * 0.5;
          Z.set(-gx / g, 0, -gz / g); Y.set(gx / g * 0.08 + (r() - 0.5) * 0.06, 1, gz / g * 0.08 + (r() - 0.5) * 0.06).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); q3.setFromRotationMatrix(M4.makeBasis(X, Y, Z));
          boy.set(en * (r() < 0.5 ? 1 : 1), h, Math.min(5.5, (h / g) * yat)); yer.set(x, HY(x, z) - KOT + h * 0.12, z); L.push({ m: new THREE.Matrix4().compose(yer, q3, boy), o, s: r() < 0.5 ? 0 : 1 }); } }
      y0 = y1;
    }
  }
  return L;
}

export async function kur(T) {
  const { zemin, mobil } = T, N0 = krater_n, buf = T.kraterVeri ?? await fetch(new URL('./veri/tendurek-krater.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error('tendurek-krater.bin yok'); return r.arrayBuffer(); });
  const cm = new Int16Array(buf, 0, N0 * N0), S = mobil ? 2 : 1, n = (N0 - 1) / S + 1, d = krater_d * S, h = new Float32Array(n * n), kaba = zemin.ekler.find((e) => e.ad === 'tendurek'), ortu = new Uint8Array(n * n);
  const mA = new Uint8Array(buf, N0 * N0 * 2, N0 * N0 * 4), mB = new Uint8Array(buf, N0 * N0 * 6, N0 * N0 * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = KRATER.x0 + i * d, z = KRATER.z0 + j * d, k = j * n + i, q = j * S * N0 + i * S; h[k] = i && j && i < n - 1 && j < n - 1 ? cm[q] / 100 + KOT : kaba.yukseklik(x, z); ortu[k] = mA[q * 4] > 127 ? 60 : T.ortu(x, z); } // ortu 60 (çıplak): koyler.js zeminTuru 'toprak'
  const iz = Object.assign(new Izgara({ x0: KRATER.x0, z0: KRATER.z0, dx: d, dz: d, nx: n, nz: n }, h, ortu), { ad: 'tendurek_krater' });
  // köşeler kutunun ortasına göre (dünya kökünden 23 km uzakta titremesin); kenarda normal kaba ızgaranınki
  const P = new Float32Array(n * n * 3), Nr = new Float32Array(n * n * 3), a4 = new Uint8Array(n * n * 4), b4 = new Uint8Array(n * n * 4), I = new Uint16Array((n - 1) * (n - 1) * 6), kE = (x, z) => [(kaba.yukseklik(x + 40, z) - kaba.yukseklik(x - 40, z)) / 80, (kaba.yukseklik(x, z + 40) - kaba.yukseklik(x, z - 40)) / 80];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, q = (j * S * N0 + i * S) * 4, x = KRATER.x0 + i * d, z = KRATER.z0 + j * d, iA = Math.max(0, i - 1), iB = Math.min(n - 1, i + 1), jA = Math.max(0, j - 1), jB = Math.min(n - 1, j + 1), kenar = Math.min(i, j, n - 1 - i, n - 1 - j) * d; let gx = (h[j * n + iB] - h[j * n + iA]) / ((iB - iA) * d), gz = (h[jB * n + i] - h[jA * n + i]) / ((jB - jA) * d);
    if (kenar < 80) { const w = smo(0, 80, kenar), [ex, ez] = kE(x, z); gx = ex + (gx - ex) * w; gz = ez + (gz - ez) * w; } const L = Math.hypot(gx, gz, 1);
    P[k * 3] = x - KX; P[k * 3 + 1] = h[k] - KOT; P[k * 3 + 2] = z - KZ; Nr[k * 3] = -gx / L; Nr[k * 3 + 1] = 1 / L; Nr[k * 3 + 2] = -gz / L; for (let e = 0; e < 4; e++) { a4[k * 4 + e] = mA[q + e]; b4[k * 4 + e] = mB[q + e]; }
  }
  let q = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, c = a + n; I[q++] = a; I[q++] = c; I[q++] = a + 1; I[q++] = a + 1; I[q++] = c; I[q++] = c + 1; } // Izgara.yukseklik köşegeni
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nr, 3)); g.setAttribute('aYer', new THREE.BufferAttribute(a4, 4, true)); g.setAttribute('aEk', new THREE.BufferAttribute(b4, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  const malz = malzemeKur(mobil, new Uint8Array(buf, N0 * N0 * 10, N0 * N0 * 4)), grup = new THREE.Group(), ag = Object.assign(new THREE.Mesh(g, malz.m), { name: 'tendurek_krater_ag', receiveShadow: true, castShadow: false }), geo = [g], ornek = []; grup.position.set(KX, KOT, KZ); grup.add(ag);
  await new Promise((r) => setTimeout(r, 0)); // kare donmasın: ağ ve çıkıntılar ayrı karelerde
  const yer = cikintiYer(iz, mA, mB, mobil, T.yolUzak ?? (() => 60));
  for (const s of [0, 1]) { const L = yer.filter((c) => c.s === s); if (!L.length) continue; const gc = cikintiBicim(31 + s * 17, mobil ? 4 : 7), Y = new Uint8Array(L.length * 4), E = new Uint8Array(L.length * 4); L.forEach((c, i) => { for (let e = 0; e < 4; e++) { Y[i * 4 + e] = mA[c.o + e]; E[i * 4 + e] = mB[c.o + e]; } });
    gc.setAttribute('aYer', new THREE.InstancedBufferAttribute(Y, 4, true)); gc.setAttribute('aEk', new THREE.InstancedBufferAttribute(E, 4, true)); const im = new THREE.InstancedMesh(gc, malz.m, L.length); L.forEach((c, i) => im.setMatrixAt(i, c.m)); im.computeBoundingSphere(); Object.assign(im, { name: 'tendurek_krater_cikinti', receiveShadow: true, castShadow: false }); geo.push(gc); ornek.push(im); grup.add(im); }
  await Promise.race([malz.hazir, new Promise((r) => setTimeout(r, 1500))]); // fotoğraflar çoğunlukla burada hazır; gecikirse düz renkle başlar, gelince kendiliğinden değişir
  zemin.ekler.unshift(iz); let durur = true; if (globalThis.location?.host === 'dag.test' && !globalThis.__araziVar) T.uzakAg.visible = false; // GEÇİCİ
  return { grup, kutu: KRATER, bacalar: BACALAR, izgara: iz, y: (x, z) => iz.yukseklik(x, z),
    birak() { if (!durur) return; durur = false; const s = zemin.ekler.indexOf(iz); if (s >= 0) zemin.ekler.splice(s, 1); for (const o of ornek) o.dispose(); for (const o of geo) o.dispose(); malz.birak(); } };
}
