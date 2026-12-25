// Araçların kiri: çamur, toz ve kar. Aracın kendi malzemelerine eklenir (ek çizim ve ağ yok); kapalıyken maliyeti bir sınama.
//  - çamur etekten başlar, tekerlerin arkasında yelpaze gibi yükselir, üst sınırında damlalar halinde seyrelir; kuruyunca açılır
//  - toz bütün gövdede ince tabaka, arka yüzde ve etekte yoğun
//  - kar üstte birikir (tavan, kaput), sürüşte etek, kemer ve arka yüz karla sıvanır; dişlere kar dolar
//  - ön camda sileceklerin süpürdüğü iki yelpaze temiz kalır, kenarında sıvanmış iz olur
// kirKur(model) → { ayarla({ camur, toz, kar, sicrama, islak }), guncelle(dt, yuk), durum }. Model: araclar-modeller.js arayüzü.
import * as THREE from './lib/three.module.js';

const KIR_GLSL = (cam, mobil) => `
  float krK = 0.0, krS = 0.0;
  if (uKr.x + uKr.y + uKr.z + uKrE.x > 0.002) {
    vec3 kP = vKrP, kN = normalize(vKrN + vec3(1e-5));
    vec3 kQ = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64) * kP, kU = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60) * kP; // ızgara eğik: kare kare görünmez
    float n1 = krN(kQ * 3.3 + 17.0), n2 = krN(kU * 11.0 + 31.0)${mobil ? '' : ' * 0.62 + krN(kQ * 23.0 + 5.0) * 0.38'}, n3 = ${mobil ? 'n2' : 'krN(kQ * 47.0 + 11.0) * 0.55 + krN(kU * 97.0 + 3.0) * 0.45'}, kab = 0.0;
    float nem = uKrE.y;
    vec3 camurR = mix(vec3(0.225, 0.152, 0.088), vec3(0.066, 0.041, 0.024), nem) * (0.78 + 0.44 * n2), tozR = vec3(0.400, 0.318, 0.222), karR = vec3(0.86, 0.895, 0.94);
    float mC = 0.0, mT = 0.0, mK = 0.0;
    if (vKrT > 0.5) { // teker: x dingil, r yarıçap oranı
      float r = length(kP.yz) / uKrA.z, dis = smoothstep(0.90, 0.965, r);
      mC = smoothstep(0.0, 0.3, uKr.x) * max(dis * smoothstep(0.62 - uKr.x * 0.5, 0.86 - uKr.x * 0.4, n1 * 0.6 + n2 * 0.4 + 0.28), smoothstep(0.92, 1.12, r * 0.75 + (n1 - 0.5) * 0.7 + (n2 - 0.5) * 0.25 + uKr.x * 0.48));
      mT = uKr.y * (0.45 + 0.4 * n1) * (0.6 + 0.4 * r);
      float kk = max(uKrE.x, uKr.z * 0.5); mK = smoothstep(0.0, 0.25, kk) * max(dis * smoothstep(0.85 - kk * 0.6, 1.0 - kk * 0.4, n2 * 0.7 + n1 * 0.5), smoothstep(1.02, 1.16, r * 0.5 + n1 * 0.55 + n2 * 0.2 + kk * 0.35) * 0.9);
    } else {
      float yb = kP.y - uKrA.w, dA = uKrA.x - kP.z, dB = uKrA.y - kP.z;
      float yan = smoothstep(0.35, 0.8, abs(kN.x)), arka = smoothstep(0.25, 0.75, -kN.z), on = smoothstep(0.4, 0.85, kN.z);
      float yelp = max(smoothstep(0.16, 0.50, dA) * exp(-max(0.0, dA - 0.45) * 1.35), smoothstep(0.16, 0.48, dB) * exp(-max(0.0, dB - 0.45) * 1.1)); // tekerin arkası
      float dalga = (n1 - 0.5) * 0.42 + (n2 - 0.5) * 0.14;
      // çamur sınırı ve üstündeki damlalar
      float hC = -0.10 + uKr.x * (0.40 + 0.62 * yelp + 0.45 * arka - 0.24 * on - 0.40 * smoothstep(0.35, 0.8, kN.y)) + dalga * (0.35 + uKr.x);
      mC = smoothstep(0.0, 0.10, uKr.x) * (1.0 - smoothstep(hC - 0.12, hC + 0.05, yb)) * (0.80 + 0.36 * n3); kab = mC;
      { vec2 q = (abs(kN.z) > 0.6 || abs(kN.y) > 0.8 ? kP.xy : kP.zy) * 27.0; if (abs(kN.y) > 0.8) q = kP.xz * 27.0; vec2 h = floor(q), f = fract(q) - 0.5; float r1 = krH(vec3(h, 3.0)), r2 = krH(vec3(h, 9.0)), uz = max(0.0, yb - hC);
        float ol = uKr.x * (0.85 * yelp + 0.45 * arka + 0.28) * exp(-uz * 2.6), cp = 0.10 + 0.32 * r2 * r2; f += (vec2(r1, r2) - 0.5) * (1.0 - 2.0 * cp);
        mC = max(mC, step(1.0 - ol * 0.62, r1) * (1.0 - smoothstep(cp * 0.7, cp, length(f * vec2(1.0, 0.82)))) * 0.95); }
      mT = 0.80 * uKr.y * clamp(0.26 + 0.42 * (1.0 - smoothstep(0.0, 1.0, yb)) + 0.62 * arka + 0.22 * max(0.0, kN.y) + 0.25 * yelp, 0.0, 1.0) * (0.66 + 0.62 * n1) * (0.9 + 0.2 * n3);
      // kar: üstte birikme + etekte ve arkada sıvanma
      float ust = smoothstep(0.38, 0.86, kN.y + (n1 - 0.5) * 0.25), eK = 1.02 - uKr.z * 1.05;
      mK = smoothstep(0.0, 0.08, uKr.z) * smoothstep(eK - 0.16, eK + 0.12, ust * (0.50 + 0.42 * n1 + 0.16 * n2)) * step(0.05, ust);
      float hK = -0.12 + uKrE.x * (0.30 + 0.46 * yelp + 0.50 * arka) + dalga * 0.8; mK = max(mK, smoothstep(0.0, 0.10, uKrE.x) * (1.0 - smoothstep(hK - 0.10, hK + 0.07, yb)) * (0.66 + 0.5 * n2));
      ${cam ? `// camlar: kir az tutunur; ön camda silecek yelpazeleri temiz
      mC *= 0.8; mT *= 0.62; mK *= 0.92;
      if (kN.z > 0.18) { vec2 c = vec2(kP.x, dot(vec2(kP.y - uKrW.x, kP.z - uKrW.y), uKrW.zw)); float tm = 0.0, kn = 0.0;
        for (int i = 0; i < 2; i++) { vec2 e = c - vec2(i == 0 ? uKrB.x : uKrB.y, 0.0); float l = length(e) / uKrB.z, a = atan(e.y, e.x); // 0: sola yatık
          float ic = smoothstep(0.10, 0.16, l) * (1.0 - smoothstep(0.97, 1.0, l)) * smoothstep(0.02, 0.07, a) * (1.0 - smoothstep(1.95, 2.0, a)); tm = max(tm, ic); kn = max(kn, (1.0 - smoothstep(0.0, 0.035, abs(l - 1.0))) * step(0.0, a) * step(a, 2.0)); }
        float kal = 1.0 - 0.965 * tm; mC = mC * kal + kn * (1.0 - tm) * 0.35 * uKr.x; mT *= kal; mK *= 1.0 - tm; }` : ''}
    }
    kab = max(kab, vKrT > 0.5 ? mC : 0.0);
    mC = clamp(mC, 0.0, 0.97); mT = clamp(mT, 0.0, 0.85); mK = clamp(mK, 0.0, 0.98);
    diffuseColor.rgb = mix(diffuseColor.rgb, tozR, mT); diffuseColor.rgb = mix(diffuseColor.rgb, camurR, mC); diffuseColor.rgb = mix(diffuseColor.rgb, karR * (0.93 + 0.1 * n2), mK);
    krK = max(max(mC, mT * 0.8), mK); krS = mK;
    roughnessFactor = mix(roughnessFactor, mix(0.93, mix(0.86, 0.34, nem), step(0.001, mC) * (1.0 - mK)), krK); metalnessFactor *= 1.0 - krK;
    totalEmissiveRadiance *= 1.0 - 0.75 * max(mC, mK);
    ${cam ? 'diffuseColor.a = max(diffuseColor.a, mix(diffuseColor.a, 1.0, max(max(mC, mK), mT * 0.75)));' : ''}
    ${mobil ? '' : `{ float km = max(kab, mK), yk = km * (0.62 * n2 + 0.38 * n3); vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float hx = dFdx(yk), hy = dFdy(yk); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 kn = abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2) * 0.010; if (km > 0.05 && dot(kn, kn) > 1e-20) normal = normalize(kn); }`}
  }
`;
const BAS = `
uniform vec3 uKr; uniform vec2 uKrE; uniform vec4 uKrA, uKrW; uniform vec3 uKrB;
varying vec3 vKrP; varying vec3 vKrN; varying float vKrT;
float krH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float krN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(krH(i), krH(i + vec3(1, 0, 0)), f.x), mix(krH(i + vec3(0, 1, 0)), krH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(krH(i + vec3(0, 0, 1)), krH(i + vec3(1, 0, 1)), f.x), mix(krH(i + vec3(0, 1, 1)), krH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const DIS = /(^|_)(boya|govde|ayrinti|on_cam|cam|camlar|lambalar)$/, IC = /_ic$|kabin|kokpit|direksiyon|surucu|plaka|yolcu/;
const sinir = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function kirKur(model, { mobil = false } = {}) {
  if (!model?.grup || model.grup.userData.kir) return model?.grup?.userData.kir ?? null;
  const U = { uKr: { value: new THREE.Vector3() }, uKrE: { value: new THREE.Vector2(0, 1) }, uKrA: { value: new THREE.Vector4(1.3, -1.3, 0.33, 0.22) }, uKrW: { value: new THREE.Vector4(0.95, 0.9, 0.6, -0.8) }, uKrB: { value: new THREE.Vector3(0.42, -0.2, 0.5) } };
  const N = model.tekerNoktalari, R = model.tekerYaricap ?? model.surusAyar?.tekerYaricap ?? 0.33; if (N?.length === 4) U.uKrA.value.set(N[0][1], N[2][1], R, R * 0.62);
  else { const o = model.onlar?.[0]?.position.z ?? 1.3; U.uKrA.value.set(o, o - (model.surusAyar?.aks ?? 2.6), R, R * 0.62); }
  const tekerler = new Set(model.tekerler ?? []), malz = new Map(), camlar = []; let sayi = 0;
  model.grup.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return; const ad = o.name ?? '', tk = tekerler.has(o) || /teker/.test(ad); if (!tk && (IC.test(ad) || !DIS.test(ad))) return;
    const m = o.material; if (Array.isArray(m) || !m?.isMeshStandardMaterial) return;
    if (tk) { if (!o.geometry.getAttribute('kirTur')) o.geometry.setAttribute('kirTur', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count).fill(1), 1)); }
    else if (/cam/.test(ad)) camlar.push(o);
    if (!malz.has(m)) malz.set(m, m.transparent && !tk);
  });
  // ön camın düzlemi: öne ve yukarı bakan orta köşeler
  for (const o of camlar) { const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; let a = null, b = null, gen = 0; for (let i = 0; i < p.count; i++) { if (n.getZ(i) < 0.3 || Math.abs(n.getX(i)) > 0.6) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(x) < 0.35) { if (!a || y < a[0]) a = [y, z]; if (!b || y > b[0]) b = [y, z]; } gen = Math.max(gen, Math.abs(x)); }
    if (a && b && b[0] - a[0] > 0.2) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.max(0.5, gen); U.uKrW.value.set(a[0], a[1], (b[0] - a[0]) / d, (b[1] - a[1]) / d); U.uKrB.value.set(w * 0.34, -w * 0.42, Math.min(w * 0.80, d * 0.93)); } }
  for (const [m, cam] of malz) {
    const eski = m.onBeforeCompile, an = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = function (sh, r) {
      eski?.call(this, sh, r); Object.assign(sh.uniforms, U);
      if (!sh.vertexShader.includes('#include <begin_vertex>') || !sh.fragmentShader.includes('#include <lights_physical_fragment>')) { console.warn('kir eklenemedi', m.name); return; }
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kirTur; varying vec3 vKrP; varying vec3 vKrN; varying float vKrT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKrP = position; vKrN = normal; vKrT = kirTur;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + BAS).replace('#include <lights_physical_fragment>', KIR_GLSL(cam, mobil) + '\n#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - krK;\n#endif');
    };
    m.customProgramCacheKey = () => (an ? an() : '') + '|kir3' + (cam ? 'c' : '') + (mobil ? 'm' : ''); m.needsUpdate = true; sayi++;
  }
  const d = { camur: 0, toz: 0.10, kar: 0, sicrama: 0, islak: 0 };
  const yaz = () => { U.uKr.value.set(d.camur, d.toz, d.kar); U.uKrE.value.set(d.sicrama, d.islak); };
  const api = {
    durum: d, malzemeSayisi: sayi,
    ayarla(k) { Object.assign(d, k); yaz(); },
    // yuk: { camur, toz, kar } 0..1 (o zemine basan teker oranı), hiz m/sn, yagmur, karYagisi 0..1, ortamKar 0..1 (yerde kar)
    guncelle(dt, { camur = 0, toz = 0, kar = 0, hiz = 0, yagmur = 0, karYagisi = 0, ortamKar = 0 } = {}) {
      const v = Math.min(22, Math.abs(hiz));
      d.camur = sinir(d.camur + dt * (camur * v * 0.0075 - yagmur * (1 - camur) * 0.006 - (kar ? v * 0.0006 : 0)), 0, 0.95);
      d.islak += ((camur > 0.05 || yagmur > 0.2 ? 1 : 0) - d.islak) * Math.min(1, dt * (camur > 0.05 || yagmur > 0.2 ? 0.8 : 0.012)); // çamur yavaş kurur, rengi açılır
      d.toz = sinir(d.toz + dt * (toz * v * 0.0016 - yagmur * 0.02 - kar * 0.004), 0.04, 0.85);
      d.kar = sinir(d.kar + dt * (karYagisi * 0.012 * (1 - v / 40) - Math.max(0, v - 14) * 0.0006 - (ortamKar > 0.2 ? 0 : 0.04)), 0, 0.78);
      d.sicrama = sinir(d.sicrama + dt * (kar * v * 0.0055 - (kar ? 0 : 0.004) - (ortamKar > 0.2 ? 0 : 0.05)), 0, 0.85);
      yaz();
    },
  };
  yaz(); model.grup.userData.kir = api;
  model.kirAyarla ??= (c, t = 0) => api.ayarla({ camur: sinir(+c || 0), toz: sinir(+t || 0), islak: 0.6 });
  model.karAyarla ??= (k = 0) => api.ayarla({ kar: sinir(+k || 0), sicrama: sinir((+k || 0) * 0.8) });
  return api;
}
