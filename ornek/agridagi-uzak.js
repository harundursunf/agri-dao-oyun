// Ağrı Dağı'nın uzaktan görünüşü (şehirden ~22 km): sade dağ ağlarına (arazi_dag, arazi_dag_uzak) uydudaki yüzey rengi, gerçek buzul sınırı ve vadi/sırt kabartması.
// Ağın kendisi değişmez; iki dokusu olan ayrı bir malzeme takılır ('arazi' malzemesinin kopyası: gün saati, sis, kar, ıslaklık onunkiyle aynı çalışır, öteki araziler etkilenmez).
//   tUaR: veri/agridagi-renk.jpg (Sentinel-2, 22 m) · tUaN: 45 m yükseltiden kurulur: RG kabartma normali (eğim NORMAL_K kat), B sırt (açık) / vadi (koyu), A yazın kalan kar
// Kutu kenarında ve şantiye (KAZI) çevresinde eski köşe rengine yumuşak geçilir: çevredeki araziyle dikiş görünmez.
import * as THREE from './lib/three.module.js';
import { HARITA_SINIR } from './stiller/ortak.js';
import { AGRIDAGI as ZIRVE, AGRIDAGI_KUTU as K, KAZI, KAR_SINIRI, KORU, MEVSIM_KAR, smo, gurultu } from './agridagi-yer.js';

// Yakın arazi (agridagi-arazi.js) aynı oranları kullanır: burada bir sayı değişirse orada da değişmeli (yaklaşınca renk sıçramasın)
const NORMAL_K = 1.6; // uzaktan bakınca yumuşayan yamaçları belirginleştirir
// MEVSİM KARI (ilkbahar, sonbahar, kış): şehirde kar yokken de dağın yukarısında duran kar. Uzak ve yakın yüzey, kaya ve uçurum aynı işlevi kullanır: yaklaşınca kar yer değiştirmesin.
//   gölgelendiriciye: '#include <common>' ardına ${mevsimKarGLSL}; s.uniforms.uMevsimKar = MEVSIM_KAR (agridagi-yer.js); customProgramCacheKey'i yenile
//   mevsimKar(konum, normal, sirt) → 0..1    konum: dünya (m) · normal: dünya, birim, ABARTISIZ · sirt: 0 vadi .. 1 sırt (45 m'lik kabartma: agridagi-arazi.js tAgK.a), bilmiyorsan 0.5
//   mevsimKar(yukseklik, normal, gurultu[, sirt]): gürültü (-1..1) senden; aynı görünsün diye mkGurultu(konum.xz) ver
//   Kar = max(yağan kar, mevsim karı). DİKKAT: stiller/ortak.js kar bloğu "if (uHavaKar > 0.005)" ile açılır, yağan kar 0 iken atlanır; koşula "|| mkVar(vDk.y)" eklenmeli
export const mevsimKarGLSL = `
        uniform float uMevsimKar; // m: bu yüksekliğin üstünde kar (yaz 9000: yok)
        float mkH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float mkN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(mkH(i), mkH(i + vec2(1.0, 0.0)), u.x), mix(mkH(i + vec2(0.0, 1.0)), mkH(i + vec2(1.0, 1.0)), u.x), u.y); }
        float mkGurultu(vec2 xz) { vec2 p = xz - vec2(17300.0, -17200.0); return clamp((mkN(p / 760.0 + 5.3) * 0.5 + mkN(p / 270.0 + 1.7) * 0.32 + mkN(p / 95.0 + 8.1) * 0.18 - 0.5) * 2.6, -1.0, 1.0); }
        bool mkVar(float y) { return uMevsimKar < 6000.0 && y > uMevsimKar - 1100.0; }
        float mevsimKar(float y, vec3 n, float g, float sirt) {
          if (!mkVar(y)) return 0.0;
          float ust = y - uMevsimKar - g * 200.0 - clamp(n.z * 2.4, -0.5, 1.0) * 250.0 - (sirt - 0.5) * 1000.0; // güney yamaçta ve sırtta sınır yukarıda, olukta aşağıda
          float acik = smoothstep(0.55, 0.72, sirt + (1.0 - n.y) * 0.35 + g * 0.05) * mix(0.92, 0.28, smoothstep(200.0, 1700.0, ust)); // rüzgârın süpürdüğü sırt: koyu taş
          return smoothstep(-150.0, 200.0, ust) * (1.0 - acik) * smoothstep(0.68, 0.79, n.y); // 45°'den dik kayada kar yok
        }
        float mevsimKar(float y, vec3 n, float g) { return mevsimKar(y, n, g, 0.5); }
        float mevsimKar(vec3 p, vec3 n, float sirt) { return mkVar(p.y) ? mevsimKar(p.y, n, mkGurultu(p.xz), sirt) : 0.0; }`;

const nefes = () => new Promise((r) => setTimeout(r, 0));

// Yazın da karlı kalan kayak yamacı: zirve → zirveYakin → kayak → en dik iniş (pist bu hatta), 3.900 m'ye kadar. agridagi-arazi.js kayakKari ile aynı ölçüler: yaklaşınca kar yer değiştirmesin
export function kayakKari(yuk) {
  const H = ['zirve', 'zirveYakin', 'kayak'].map((ad) => KORU.find((k) => k.ad === ad)).map((k) => [k.x, k.z]); let [x, z] = H[2];
  for (let i = 0; i < 80 && yuk(x, z) > KAR_SINIRI - 90; i++) { const gx = yuk(x + 45, z) - yuk(x - 45, z), gz = yuk(x, z + 45) - yuk(x, z - 45), L = Math.hypot(gx, gz) || 1; x -= (gx / L) * 30; z -= (gz / L) * 30; if (i % 3 === 2) H.push([x, z]); }
  const uzak = (X, Z) => { let en = Infinity; for (let i = 1; i < H.length; i++) { const [ax, az] = H[i - 1], ex = H[i][0] - ax, ez = H[i][1] - az, t = Math.min(1, Math.max(0, ((X - ax) * ex + (Z - az) * ez) / (ex * ex + ez * ez))); en = Math.min(en, Math.hypot(ax + ex * t - X, az + ez * t - Z)); } return en; };
  return (X, Z, Y) => (Y < KAR_SINIRI - 110 || Math.abs(X - 14300) > 1500 || Z > -17500 ? 0 : (1 - smo(200, 470, uzak(X, Z) + gurultu(X / 130, Z / 130) * 90)) * smo(KAR_SINIRI - 95, KAR_SINIRI - 25, Y + gurultu(X / 90 + 5, Z / 90) * 22));
}

// 200 m'lik genel arazi ağı (arazi_uzak) dağın altında yalnız 30 m alçak: dik yamaçta ve vadide üste çıkıp eski renkli çizgiler bırakıyordu.
// Kutunun içindeki köşeleri, çevresindeki 200 m'nin en alçak yerinin altına iner (kenardaki sıra olduğu gibi kalır, açıklık olmaz).
export function genelAraziyiIndir(sahne, u, h) {
  HARITA_SINIR.value.set(u.x0, u.z0, u.x0 + (u.nx - 1) * u.dx, u.z0 + (u.nz - 1) * u.dz); // verinin bittiği ufuk puslanır (stiller/ortak.js)
  const uygun = (o) => { const P = o.isMesh && o.geometry?.attributes?.position; return !!P && P.count === u.nx * u.nz && Math.abs(P.getX(0) - u.x0) < 1 && Math.abs(P.getZ(0) - u.z0) < 1 && P.array?.length; };
  const ag = sahne.children.find(uygun); if (!ag) return false; const P = ag.geometry.attributes.position, A = P.array, ri = Math.ceil(u.dx / K.dx), rj = Math.ceil(u.dz / K.dz);
  for (let j = Math.ceil((K.z0 + u.dz - u.z0) / u.dz); u.z0 + j * u.dz <= K.z1 - u.dz; j++) for (let i = Math.ceil((K.x0 + u.dx - u.x0) / u.dx); u.x0 + i * u.dx <= K.x1 - u.dx; i++) {
    const ci = Math.round((u.x0 + i * u.dx - K.x0) / K.dx), cj = Math.round((u.z0 + j * u.dz - K.z0) / K.dz); let en = Infinity;
    for (let b = Math.max(0, cj - rj); b <= Math.min(K.nz - 1, cj + rj); b++) for (let a = Math.max(0, ci - ri); a <= Math.min(K.nx - 1, ci + ri); a++) { const y = h[b * K.nx + a]; if (y < en) en = y; }
    const k = (j * u.nx + i) * 3 + 1; if (en - 25 < A[k]) A[k] = en - 25;
  }
  P.needsUpdate = true; return true;
}

// kutu ortalaması (2r+1 kare), ayrılabilir kayan toplam
function ortala(h, nx, nz, r) {
  const a = new Float32Array(h.length), b = new Float32Array(h.length), n = 2 * r + 1;
  for (let j = 0; j < nz; j++) { const s = j * nx; let t = h[s] * r; for (let i = 0; i <= r; i++) t += h[s + i]; for (let i = 0; i < nx; i++) { a[s + i] = t / n; t += h[s + Math.min(nx - 1, i + r + 1)] - h[s + Math.max(0, i - r)]; } }
  for (let i = 0; i < nx; i++) { let t = a[i] * r; for (let j = 0; j <= r; j++) t += a[j * nx + i]; for (let j = 0; j < nz; j++) { b[j * nx + i] = t / n; t += a[Math.min(nz - 1, j + r + 1) * nx + i] - a[Math.max(0, j - r) * nx + i]; } }
  return b;
}
async function kabartmaDokusu(h, buz, kayak) {
  const { nx, nz, dx, dz, x0, z0 } = K, V = new Uint8Array(nx * nz * 4), A = ortala(h, nx, nz, 3); await nefes(); const B = ortala(h, nx, nz, 12); await nefes();
  for (let j = 0; j < nz; j++) {
    if (j % 60 === 59) await nefes();
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i, gx = (h[j * nx + Math.min(nx - 1, i + 1)] - h[j * nx + Math.max(0, i - 1)]) / (2 * dx) * NORMAL_K, gz = (h[Math.min(nz - 1, j + 1) * nx + i] - h[Math.max(0, j - 1) * nx + i]) / (2 * dz) * NORMAL_K, u = 1 / Math.sqrt(1 + gx * gx + gz * gz);
      const f = (h[k] - A[k]) / 16, g = (h[k] - B[k]) / 62, s = f / (1 + Math.abs(f)) * 0.55 + g / (1 + Math.abs(g)) * 0.6; // yakın dere yatağı + geniş vadi
      V[k * 4] = Math.round((-gx * u * 0.5 + 0.5) * 255); V[k * 4 + 1] = Math.round((-gz * u * 0.5 + 0.5) * 255); V[k * 4 + 2] = Math.round(Math.min(1, Math.max(0, 0.5 + 0.5 * s)) * 255);
      V[k * 4 + 3] = Math.max(buz ? buz[k] : 255 * smo(4300, 4650, h[k]), Math.round(255 * kayak(x0 + i * dx, z0 + j * dz, h[k])));
    }
  }
  return Object.assign(new THREE.DataTexture(V, nx, nz, THREE.RGBAFormat), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
}

const f = (v) => v.toFixed(4), v2 = (a, b) => `vec2(${f(a)}, ${f(b)})`;
const TANIM = `uniform sampler2D tUaR, tUaN; float uaM = 0.0, uaK = 0.5, uaE = 0.0; vec3 uaN = vec3(0.0, 1.0, 0.0);${mevsimKarGLSL}`;
const BOYA = `{ // Ağrı Dağı: uydu rengi (agridagi-uzak.js)
          vec2 uP = vDk.xz - ${v2(K.x0, K.z0)}, uG = ${v2(K.x1 - K.x0, K.z1 - K.z0)}, uE = min(uP, uG - uP);
          float uKen = min(uE.x, uE.y), uGu = dkF(uP / 1300.0 + 3.1);
          uaM = smoothstep(0.0, 1900.0, uKen + (uGu - 0.47) * 1500.0 * smoothstep(0.0, 700.0, uKen));
          uaM *= smoothstep(4.0, 230.0, length(max(abs(vDk.xz - ${v2((KAZI.x0 + KAZI.x1) / 2, (KAZI.z0 + KAZI.z1) / 2)}) - ${v2((KAZI.x1 - KAZI.x0) / 2, (KAZI.z1 - KAZI.z0) / 2)}, 0.0)));
          if (uaM > 0.001) {
            vec4 uV = texture2D(tUaN, (uP / ${v2(K.dx, K.dz)} + 0.5) / ${v2(K.nx, K.nz)});
            vec3 uR = texture2D(tUaR, uP / uG).rgb; float uL = dot(uR, vec3(0.30, 0.59, 0.11));
            uaN = vec3(uV.x * 2.0 - 1.0, 0.0, uV.y * 2.0 - 1.0); uaN.y = sqrt(max(0.04, 1.0 - dot(uaN, uaN))); uaK = uV.z; uaE = length(uaN.xz) / uaN.y / ${f(NORMAL_K)};
            // taş ve ot: uydunun düşük karşıtlığı açılır; kuru otlu etek oyunun aydınlık bozkır rengine çekilir (çevreyle birleşir), yukarısı uydudaki koyu volkan taşı
            // kar kenarı: zirveden aşağı uzanan oluklar boyunca parçalanır (oluk dolu, sırt açık)
            vec2 uZ = vDk.xz - ${v2(ZIRVE.x, ZIRVE.z)}; float uIz = dkF(vec2(atan(uZ.x + uZ.y, uZ.y - uZ.x) * 26.0, length(uZ) / 520.0) + 9.0) - 0.47, uW = uV.w + 4.0 * uV.w * (1.0 - uV.w) * (uIz * 1.9 + (0.5 - uaK) * 1.3);
            float uBuz = max(smoothstep(0.20, 0.52, uL), smoothstep(0.34, 0.66, uW)), uYak = 1.0 - smoothstep(1.0, 5.0, length(fwidth(vDk.xz)));
            vec3 uT = mix(vec3(uL), uR, 1.35) * pow(clamp(uL / 0.105, 0.45, 2.2), 0.7) * mix(vec3(2.95, 2.72, 1.92), vec3(1.55, 1.5, 1.47), smoothstep(1800.0, 2950.0, vDk.y + (uGu - 0.47) * 700.0)) * mix(0.52, 1.30, uaK) * mix(1.0, dkT, uYak);
            // kar ve buz: çıplak buz gri-mavi, yaşlı kar beyaz; oluklarda gölgeli
            vec3 uB = mix(vec3(0.50, 0.56, 0.62), vec3(0.945, 0.95, 0.96), max(smoothstep(0.36, 0.60, uL), 1.0 - smoothstep(0.22, 0.38, uL))) * mix(0.70, 1.04, smoothstep(0.1, 0.62, uaK));
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(uT, uB, uBuz), uaM);
          }
        }
        float dkKarM = 0.0;`;
// Yeni kar yukarıdan aşağı iner (HAVA_U.kar 0 → 1): sınır kuzey yamaçta ve oluklarda daha aşağıda; dik kaya sırtları karda da koyu kalır
const KAR = `if (uaM > 0.001) {
            float uS = mix(5400.0, 800.0, smoothstep(0.0, 0.72, uHavaKar)) + uaN.z * 420.0 + (uaK - 0.5) * 900.0 + (kN2 - 0.5) * 220.0;
            float uKaya = smoothstep(0.46, 0.80, uaE + (uaK - 0.5) * 0.6 + (kN2 - 0.5) * 0.12) * 0.85 * smoothstep(1900.0, 2900.0, vDk.y);
            float uYagan = smoothstep(uS - 160.0, uS + 160.0, vDk.y) * 0.96 * (1.0 - uKaya), uMevs = mevsimKar(vDk, normalize(vec3(uaN.x / ${f(NORMAL_K)}, uaN.y, uaN.z / ${f(NORMAL_K)})), uaK) * 0.96;
            dkKarM = mix(dkKarM, max(uYagan, uMevs), uaM);
            karRenk *= mix(1.0, mix(0.74, 1.04, uaK), uaM);
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);`;

function malzemeKur(asil, tR, tN) {
  const m = asil.clone(), eski = asil.onBeforeCompile, anahtar = asil.customProgramCacheKey, U = { tUaR: { value: tR }, tUaN: { value: tN } };
  m.name = 'agridagi_uzak'; m.userData.tamMetin = true; // aşağıdaki satır aramaları arazinin kısaltılmamış metnine göre yazıldı (tarla-ortu.js araziHizlandir)
  m.onBeforeCompile = function (s, r) {
    eski?.call(this, s, r); const F = s.fragmentShader, C1 = 'float dkKarM = 0.0;', C2 = 'diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);', C3 = 'if (uHavaKar > 0.005) {'; if (!F.includes(C1) || !F.includes(C2) || !F.includes(C3)) return; // dokuEkle'siz üslup: eski görünüş kalır
    Object.assign(s.uniforms, U, { uMevsimKar: MEVSIM_KAR });
    s.fragmentShader = F.replace('#include <common>', '#include <common>\n' + TANIM).replace(C1, BOYA).replace(C3, 'if (uHavaKar > 0.005 || (uaM > 0.001 && mkVar(vDk.y))) { // mevsim karı yağan kar 0 iken de çizilir').replace(C2, KAR)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if (uaM > 0.001) normal = normalize(mix(normal, normalize((viewMatrix * vec4(uaN, 0.0)).xyz), uaM));`);
  };
  m.customProgramCacheKey = function () { return (anahtar?.call(this) ?? '') + 'agriuzak7'; };
  return m;
}

// ek: { ctx, sahne, zemin, mobil, araziDag, dagUzak, V: { renk: { resim }, buz } } → { malzeme, sure }
export async function uzakKur(ek) {
  const { ctx, sahne, zemin, mobil, araziDag, dagUzak, V } = ek, h = zemin.ekler?.find((e) => e.ad === 'dag')?.h, asil = (dagUzak ?? araziDag)?.material; if (!h || !asil || !V.renk?.resim) return null;
  const t0 = performance.now(), tN = await kabartmaDokusu(h, V.buz, kayakKari((x, z) => zemin.y(x, z))), maxA = ctx?.renderer?.capabilities?.getMaxAnisotropy?.() ?? 8;
  const tR = Object.assign(new THREE.Texture(V.renk.resim), { colorSpace: THREE.SRGBColorSpace, flipY: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true }); tR.anisotropy = tN.anisotropy = Math.min(maxA, mobil ? 4 : 8);
  const m = malzemeKur(asil, tR, tN);
  if (dagUzak && ctx?.renderer?.compileAsync && ctx.kamera) { const g = new THREE.Mesh(dagUzak.geometry, m); g.frustumCulled = false; try { await Promise.race([ctx.renderer.compileAsync(g, ctx.kamera, sahne), new Promise((r) => setTimeout(r, 4000))]); } catch { /* eski tarayıcı: ilk çizimde derlenir */ } } // takılmadan önce derlensin, kare donmasın
  await nefes(); const indi = genelAraziyiIndir(sahne, zemin.uzak, h);
  for (const a of [araziDag, dagUzak]) if (a) a.material = m;
  return { malzeme: m, indi, sure: Math.round(performance.now() - t0) };
}
