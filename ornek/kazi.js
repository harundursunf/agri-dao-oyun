// Kazılabilir zemin (Ağrı Dağı eteğinde şantiye). 0,75 m çözünürlüklü yükseklik alanı + 15 cm'lik iz dokusu.
// Kepçe kazar (kaz), kamyon döker (dok), dozer iter (it), palet/lastik desenli iz bırakır (iz).
// Gerçekçilik: kazıldıkça toprak katmanları (humus → alt toprak → çakıllı kaya), ıslak çamur gölgelendiricide koyulaşır
// ve parlar, derin ıslak çukurda su birikir (göğü yansıtır), dökümde topaklar. Kenarlar dağ ızgarasına hizalı ve sabit:
// dağ ağıyla dikişsiz birleşir (dağ ağında bu kutu delik bırakılır).
// Görünüş (videodaki boncuklu kum): kameranın önünde ekran kartında dizilen 8–11 cm'lik sık kum taneleri (_kumKur), uzakta
// aynı boyda boncuk deseni (_malzeme), açık bej palet, koyu kahve teker izi, döküm ve kayma taneleri de küçük yuvarlak.
import * as THREE from './lib/three.module.js';

// videodaki kum: açık bej zemin, kazılınca biraz daha açık alt toprak, dökülünce en açık; koyu kahve teker izi gölgelendiricide
const HUMUS = new THREE.Color('#a8865c'), ALT = new THREE.Color('#cfae80'), KIZIL = new THREE.Color('#c49b69'), KAYA = new THREE.Color('#9b9081');
const YIGIN = new THREE.Color('#d4b07c'), KURU = new THREE.Color('#c8a87c');
const CIM_KURU = new THREE.Color('#a8a35c'), CIM_YESIL = new THREE.Color('#78ac3a'); // çim örtüsü: kuru ot ↔ canlı yeşil (videodaki çim lekeleri)
const gurultu = (x, z) => Math.sin(x * 0.37 + z * 0.11) * 0.5 + Math.sin(x * 0.13 - z * 0.29) * 0.5 + Math.sin(x * 1.7 + z * 1.3) * 0.15;
const hash = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const NEMLI = 0.5; // kazı ve iz bir hücreyi en çok bu ıslaklığa çıkarır (su eşiği 0,9)
const _cr = new THREE.Color();
// doğrusal renk (0..1) → sRGB bayt (tane renk dokusu için arama tablosu)
const SRGB = new Uint8Array(4096).map((_, i) => { const x = i / 4095; return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); });
const srgb = (v) => SRGB[Math.max(0, Math.min(4095, Math.round(v * 4095)))];
const IZ_PX = 0.15; // iz dokusu çözünürlüğü (m/piksel)
const TOPAK_EN = 6000, TANE_EN = 4000; // yüzeyde kalan minik topaklar / havada-kayan taneler

export class KaziAlani {
  // kutu: [x0, z0, x1, z1] (dağ ızgarası hücre çizgilerine hizalı), adim: hücre boyu (dağ hücresini tam bölmeli)
  constructor(zeminY, kutu, { adim = 0.75, malzeme = null, ad = 'Şantiye', cim = null, mobil = false } = {}) {
    this.mobil = mobil; // telefon: 3B topak alanı küçük, gölgelendiricide tek topak katmanı
    // cim(x, z) → 0..1: başlangıçta toprağı örten ot/çim (kazınca, dökünce, palet geçince kalkar; bitki.js buna göre çizer)
    const [x0, z0, x1, z1] = kutu;
    Object.assign(this, { x0, z0, x1, z1, adim, ad });
    this.nx = Math.round((x1 - x0) / adim) + 1; this.nz = Math.round((z1 - z0) / adim) + 1;
    const N = this.nx * this.nz;
    this.h = new Float32Array(N); this.taban = new Float32Array(N); this.islak = new Float32Array(N); this.yigin = new Float32Array(N); this.sabit = new Uint8Array(N);
    this.cim = new Float32Array(N); this.cimSurum = 0; this.kayma = false;
    this.ezik = new Float32Array(N); // 0..1: tekerlek/palet/bıçağın sıkıştırdığı yer (top halısı seyrekleşir); taze dökülen toprakta sıfırlanır
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const k = j * this.nx + i, x = x0 + i * adim, z = z0 + j * adim, kenar = i === 0 || j === 0 || i === this.nx - 1 || j === this.nz - 1;
      const icerik = Math.min(i, j, this.nx - 1 - i, this.nz - 1 - j) * adim;
      const y = zeminY(x, z) + (kenar ? 0 : gurultu(x, z) * 0.16 * Math.min(1, icerik / 12));
      this.h[k] = this.taban[k] = y; this.sabit[k] = kenar ? 1 : 0;
      this.islak[k] = Math.min(0.78, Math.max(0, gurultu(z * 0.7, x * 0.7) + 0.35) * 0.68) * Math.min(1, icerik / 15); // seyrek ıslak lekeler (su eşiği 0,9'un altında: mavi leke olmasın)
      if (cim) { this.cim[k] = Math.max(0, Math.min(1, cim(x, z))); if (this.cim[k] > 0.3) this.islak[k] *= 0.3; }
    }
    // ağ
    const P = new Float32Array(N * 3), C = new Float32Array(N * 3), W = new Float32Array(N), I = new Uint32Array((this.nx - 1) * (this.nz - 1) * 6);
    let q = 0;
    for (let j = 0; j < this.nz - 1; j++) for (let i = 0; i < this.nx - 1; i++) {
      const a = j * this.nx + i, b = a + 1, c = a + this.nx, d = c + 1;
      I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setAttribute('islak', new THREE.BufferAttribute(W, 1));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('gevsek', new THREE.BufferAttribute(new Float32Array(N), 1)); // gevşek toprak 0..1: iri topaklar (kazılmış, dökülmüş, çiğnenmiş)
    g.setIndex(new THREE.BufferAttribute(I, 1));
    // iz dokusu: her piksel 0..255 iz derinliği (palet nervürü / lastik tırtılı)
    this.izPx = this.mobil ? IZ_PX * 2 : IZ_PX; // telefonda iz dokusu 600×600 (yüklemesi 4 kat hafif)
    this.izW = Math.round((x1 - x0) / this.izPx); this.izH = Math.round((z1 - z0) / this.izPx);
    this.izVeri = new Uint8Array(this.izW * this.izH);
    this.izDoku = new THREE.DataTexture(this.izVeri, this.izW, this.izH, THREE.RedFormat, THREE.UnsignedByteType);
    this.izDoku.magFilter = THREE.LinearFilter; this.izDoku.minFilter = THREE.LinearFilter; this.izDoku.needsUpdate = true;
    this.mesh = new THREE.Mesh(g, this._malzeme(malzeme));
    Object.assign(this.mesh, { receiveShadow: true, castShadow: false, name: 'kazi_alani' });
    // dökümde topaklar (halka arabellek)
    const taneM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 });
    this.topakEn = this.mobil ? 3000 : 12000; this.taneEn = this.mobil ? 1500 : TANE_EN; // telefonda bellek ve işlemci için az
    const taneG = new THREE.IcosahedronGeometry(0.045, this.mobil ? 0 : 1); // videodaki gibi 8–10 cm'lik yuvarlak kum tanesi
    this.topaklar = new THREE.InstancedMesh(taneG, taneM, this.topakEn);
    this.topaklar.count = 0; this.topakSira = 0; this.topakYer = new Float32Array(this.topakEn * 2);
    Object.assign(this.topaklar, { castShadow: true, receiveShadow: true, name: 'kazi_topak', frustumCulled: false });
    this.mesh.add(this.topaklar);
    // taneli toprak: düşen, seken, yamaçta kayan minik taneler; durunca hacmini yığına bırakır ve topak olarak kalır
    this.taneler = new THREE.InstancedMesh(taneG, taneM, this.taneEn);
    { // her yuvaya kalıcı bir ton: açık bej, arada koyu ve birkaç yeşil (kazılan çim) tane
      const c = new THREE.Color(), KOYU = new THREE.Color('#9c7b56'), YESIL = new THREE.Color('#7d9f42');
      for (const [im, en] of [[this.topaklar, this.topakEn], [this.taneler, this.taneEn]]) for (let i = 0; i < en; i++) {
        const t = hash(i, en); c.copy(YIGIN).lerp(KURU, 0.5).multiplyScalar(0.78 + 0.26 * hash(en, i));
        if (t > 0.95) c.copy(YESIL).multiplyScalar(0.85 + 0.3 * hash(i, 7)); else if (t < 0.1) c.copy(KOYU);
        im.setColorAt(i, c);
      }
    }
    Object.assign(this.taneler, { castShadow: false, receiveShadow: true, name: 'kazi_tane', frustumCulled: false });
    this.taneler.count = 0; this.taneler.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const TE = this.taneEn;
    this.tP = new Float32Array(TE * 3); this.tV = new Float32Array(TE * 3); this.tPay = new Float32Array(TE); this.tDur = new Float32Array(TE);
    this.tAktif = new Uint8Array(TE); this.tSira = 0; this.tSayi = 0;
    this.mesh.add(this.taneler);
    this._topSurum = 0;
    this._kumKur(); // kameranın çevresinde sık kum taneleri (ekran kartında dizilir)
    this._yaz(0, 0, this.nx - 1, this.nz - 1);
    this._kumYaz(0, this.nz - 1); this._kumSatir = null;
    this._normalYaz(0, 0, this.nx - 1, this.nz - 1);
    g.computeBoundingSphere(); g.boundingSphere.radius += 12; // kazı/yığın ±7 m: küre bir kez, payla (her güncellemede yeniden hesaplanmaz)
    this.kirli = false; this.izKirli = false; this._kirliK = null;
    this.kayma = true; // bundan sonra yığılma açısını aşan yamaçta toprak tane tane yuvarlanır
  }
  _malzeme(kaynak) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
    const U = { uIz: { value: this.izDoku }, uIzKutu: { value: new THREE.Vector4(this.x0, this.z0, 1 / (this.x1 - this.x0), 1 / (this.z1 - this.z0)) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float islak;\nattribute float gevsek;\nvarying float vIslak;\nvarying float vGevsek;\nvarying vec3 vKz;\nvarying vec3 vKzN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIslak = islak;\nvGevsek = gevsek;\nvKz = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvKzN = normalize(mat3(modelMatrix) * objectNormal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vIslak; varying float vGevsek; varying vec3 vKz; varying vec3 vKzN; uniform sampler2D uIz; uniform vec4 uIzKutu;
        vec2 kzH2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
        // topak deseni: her hücrede bir yuvarlak topak; x: kubbe yüksekliği 0..1, yz: merkeze göre konum (normal için), w: hücre rastgelesi
        vec4 kzTopak(vec2 p) {
          vec2 i = floor(p), f = fract(p); float en = 9.0; vec2 ev = vec2(0.0); float er = 0.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y)), r = kzH2(i + g), o = g + 0.15 + r * 0.7 - f; float d = dot(o, o);
            if (d < en) { en = d; ev = -o; er = r.x; }
          }
          float R = 0.52 + er * 0.2, t = clamp(1.0 - en / (R * R), 0.0, 1.0);
          return vec4(sqrt(t), ev / R, er);
        }
        float kzH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float kzN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(kzH(i), kzH(i + vec2(1, 0)), u.x), mix(kzH(i + vec2(0, 1)), kzH(i + vec2(1, 1)), u.x), u.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 kzUv = (vKz.xz - uIzKutu.xy) * uIzKutu.zw;
        float kzIz = texture2D(uIz, kzUv).r;
        float kzKenar = clamp(length(vec2(dFdx(kzIz), dFdy(kzIz))) * 6.0, 0.0, 1.0);
        float kzTane = kzN(vKz.xz * 3.1) * 0.6 + kzN(vKz.xz * 11.0) * 0.4;
        float kzSu = smoothstep(0.9, 0.97, vIslak);
        diffuseColor.rgb *= (0.9 + 0.2 * kzTane) * (1.0 - 0.38 * vIslak) * (1.0 - 0.3 * kzKenar);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.6, 0.5, 0.4), kzIz * 0.85); // teker/palet izi: koyu kahve
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.11, 0.11), kzSu * 0.85); // bulanık koyu su
        // boncuklu kum: her yerde birbirine değen 8 cm'lik yuvarlak taneler (videodaki gibi); aralar hafif koyu, her tane kendi tonunda.
        // Kameranın yakınında gerçek tane halısı (_kumKur) üstünü örter; uzakta bu desen, çok uzakta düz renk (titreme olmasın).
        float kzPx = length(fwidth(vKz.xz)), kzYakin = (1.0 - smoothstep(0.01, 0.035, kzPx)) * (1.0 - kzSu);
        vec4 kzT = kzTopak(vKz.xz / 0.08 + 7.3);
        float kzIzT = 1.0 - kzIz * 0.6; // izde taneler ezik, desen sönük
        float kzAo = mix(1.0, 0.6 + 0.4 * kzT.x, kzYakin * kzIzT);
        float kzTon = mix(1.0, (0.84 + 0.3 * kzT.w) * (kzT.w > 0.93 ? 1.18 : (kzT.w < 0.07 ? 0.75 : 1.0)), kzYakin);
        diffuseColor.rgb *= kzAo * kzTon;
        vec2 kzEgim = kzT.yz * kzT.x * kzYakin * kzIzT;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.62, smoothstep(0.6, 0.92, vIslak + kzIz * 0.15)); // nemli toprak mat kalır, yalnız çamur/su parlar
        roughnessFactor = mix(roughnessFactor, 0.12, kzSu);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 kzN = normalize(vKzN + vec3(kzEgim.x, 0.0, kzEgim.y) * 0.9); normal = normalize(mat3(viewMatrix) * kzN); }`);
    };
    m.customProgramCacheKey = () => 'kazi-v7' + (this.mobil ? 'm' : '');
    return m;
  }
  icinde(x, z, pay = 0) { return x >= this.x0 + pay && x <= this.x1 - pay && z >= this.z0 + pay && z <= this.z1 - pay; }
  y(x, z) { // ağdaki üçgenlerle aynı (araç ve yaya tam yüzeye basar)
    let fx = (x - this.x0) / this.adim, fz = (z - this.z0) / this.adim;
    fx = Math.min(Math.max(fx, 0), this.nx - 1.000001); fz = Math.min(Math.max(fz, 0), this.nz - 1.000001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = this.nx, h = this.h;
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
  }
  _hucre(x, z, r) {
    const i0 = Math.max(1, Math.floor((x - r - this.x0) / this.adim)), i1 = Math.min(this.nx - 2, Math.ceil((x + r - this.x0) / this.adim));
    const j0 = Math.max(1, Math.floor((z - r - this.z0) / this.adim)), j1 = Math.min(this.nz - 2, Math.ceil((z + r - this.z0) / this.adim));
    return [i0, j0, i1, j1];
  }
  // kepçe: (x,z) çevresinde r yarıçapta tam `hacim` m³ toprak alır (en çok 7 m derine). Alınan hacmi döndürür.
  kaz(x, z, r, hacim) {
    const [i0, j0, i1, j1] = this._hucre(x, z, r), A = this.adim * this.adim, ag = [];
    let toplamW = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z);
      if (d > r) continue;
      const w = 1 - (d / r) ** 2; ag.push([j * this.nx + i, w]); toplamW += w;
    }
    if (!toplamW) return 0;
    let alinan = 0;
    for (const [k, w] of ag) {
      const dz = Math.min((hacim / A) * (w / toplamW), this.h[k] - (this.taban[k] - 7));
      if (dz <= 0) continue;
      this.h[k] -= dz; alinan += dz * A; this.cim[k] = 0; this.islak[k] = Math.max(this.islak[k], Math.min(NEMLI, this.islak[k] + 0.12)); this.yigin[k] = Math.max(0, this.yigin[k] - dz); // taze kazı nemli, su değil
    }
    this._topakSil(x, z, r + 0.5); this.cimSurum++; this._topSurum++;
    const g = Math.ceil(4 / this.adim); // tepenin eteğinden alınca üstü göçsün
    for (let t = 0; t < 2; t++) this._yay(i0 - g, j0 - g, i1 + g, j1 + g);
    this._yaz(i0 - g - 1, j0 - g - 1, i1 + g + 1, j1 + g + 1);
    return alinan;
  }
  // hazır toprak tepesi: 3–4 kamyon dökümünün üst üste bindiği doğal, topaklı yığın (kazılır, itilir, üstüne çıkılır, göçer)
  yiginKur(x, z, r, h, tohum = 1) {
    const kayma = this.kayma; this.kayma = false;
    const parca = [[0, 0, 1, 1]];
    for (let p = 1; p < 4; p++) { const a = hash(tohum, p) * 6.283, d = r * 0.4 * (0.5 + hash(p, tohum)); parca.push([Math.cos(a) * d, Math.sin(a) * d, 0.5 + hash(tohum * 3, p) * 0.3, 0.55 + hash(p, tohum * 7) * 0.35]); }
    const RR = r * 1.5, [i0, j0, i1, j1] = this._hucre(x, z, RR);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i, px = this.x0 + i * this.adim, pz = this.z0 + j * this.adim;
      let ek = 0;
      for (const [ox, oz, rs, hs] of parca) { const d = Math.hypot(px - x - ox, pz - z - oz) / (r * rs); if (d < 1) ek = Math.max(ek, h * hs * Math.pow(1 - d * d, 0.85)); }
      if (ek < 0.01) continue;
      ek *= 0.95 + 0.1 * hash(i >> 1, j >> 1) + 0.04 * gurultu(px * 2.3, pz * 2.3); // kova kova dökülmüş topaklı yüzey
      this.h[k] += ek; this.yigin[k] += ek; this.cim[k] = 0; this.islak[k] *= 0.25;
    }
    const g = Math.ceil(5 / this.adim);
    for (let t = 0; t < 14; t++) this._yay(i0 - g, j0 - g, i1 + g, j1 + g);
    this._yaz(i0 - g - 1, j0 - g - 1, i1 + g + 1, j1 + g + 1);
    const adet = Math.min(320, Math.round(r * r * 4));
    for (let q = 0; q < adet; q++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r * 1.1; this._topak(x + Math.cos(a) * d, z + Math.sin(a) * d); }
    this.kayma = kayma; this.cimSurum++;
  }
  // kenar kuşağı: bozulmamış toprak, alan sınırına yaklaştıkça dışarıdaki arazinin rengine (ornek(x, z, renk)) karışır; dikiş görünmez
  kenarRengi(ornek, kusak = 28) {
    const N = this.nx * this.nz, c = new THREE.Color();
    this.disR = new Float32Array(N * 3); this.disW = new Float32Array(N);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const k = j * this.nx + i, d = Math.min(i, j, this.nx - 1 - i, this.nz - 1 - j) * this.adim;
      if (d >= kusak) continue;
      ornek(this.x0 + i * this.adim, this.z0 + j * this.adim, c);
      this.disR[k * 3] = c.r; this.disR[k * 3 + 1] = c.g; this.disR[k * 3 + 2] = c.b;
      const t = 1 - d / kusak; this.disW[k] = t * t * (3 - 2 * t);
    }
    this._yaz(0, 0, this.nx - 1, this.nz - 1);
  }
  // yükseklik farklarından köşe normalleri (yalnız verilen dikdörtgen; tüm ağı yeniden hesaplamaz) + o satırları gönder
  _normalYaz(i0, j0, i1, j1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(this.nx - 1, i1); j1 = Math.min(this.nz - 1, j1);
    const NA = this.mesh?.geometry.attributes.normal ?? null, NN = NA ? NA.array : null;
    if (!NN) return;
    const h = this.h, n = this.nx, a = this.adim;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i, il = i > 0 ? k - 1 : k, ir = i < n - 1 ? k + 1 : k, jd = j > 0 ? k - n : k, ju = j < this.nz - 1 ? k + n : k;
      const gx = (h[il] - h[ir]) / (a * (ir - il)), gz = (h[jd] - h[ju]) / (a * ((ju - jd) / n));
      const L = Math.hypot(gx, 1, gz);
      NN[k * 3] = gx / L; NN[k * 3 + 1] = 1 / L; NN[k * 3 + 2] = gz / L;
    }
    NA.addUpdateRange(j0 * n * 3, (j1 - j0 + 1) * n * 3); NA.needsUpdate = true;
  }
  // bıçağın/kovanın önünde toplar: ileri itilip yuvarlanır (yalnız görsel); en: bıçak eni
  itTane(x, y, z, yx, yz, en, adet) {
    const L = Math.hypot(yx, yz) || 1; yx /= L; yz /= L;
    for (let q = 0; q < adet; q++) {
      const a = (Math.random() - 0.5) * en, h = 0.6 + Math.random() * 1.6;
      this._tane(x - yz * a + yx * Math.random() * 0.4, y + Math.random() * 0.35, z + yx * a + yz * Math.random() * 0.4, yx * h + (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 1.2, yz * h + (Math.random() - 0.5) * 0.6, 0);
    }
  }
  // Kum taneleri: kameranın çevresinde (bilgisayarda 12 m, telefonda 7 m) birbirine değen 8–11 cm'lik yuvarlak taneler.
  // Her tane kameraya dönük bir dörtgen; parçacık gölgelendiricisinde küre normali verilir, böylece zeminle aynı ışığı
  // (güneş, gök, ortam, gölge haritası, sis, gece-gündüz) alır. Yerleşim tamamen ekran kartında: tane yeri dünyaya sabit ızgara
  // + rastgele kayma, yükseklik yükseklik dokusundan (kazi.h, ağdaki üçgenlerle aynı), renk hücre rengi dokusundan; teker izi
  // ve ezik yerde taneler küçük ve koyu kahve. Kamera kayınca işlemcide yeniden dizme yok; toprak değişince yalnız dokular gider.
  _kumKur() {
    const YAR = this.mobil ? 8 : 12, ADIM = this.mobil ? 0.11 : 0.08, M = Math.ceil((YAR * 2) / ADIM) + 2;
    this.hDoku = new THREE.DataTexture(this.h, this.nx, this.nz, THREE.RedFormat, THREE.FloatType);
    this.hDoku.magFilter = this.hDoku.minFilter = THREE.NearestFilter; this.hDoku.needsUpdate = true;
    this._renkVeri = new Uint8Array(this.nx * this.nz * 4);
    this.renkDoku = new THREE.DataTexture(this._renkVeri, this.nx, this.nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    Object.assign(this.renkDoku, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace, needsUpdate: true });
    const pg = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry();
    g.index = pg.index; g.setAttribute('position', pg.attributes.position); g.setAttribute('normal', pg.attributes.normal);
    g.instanceCount = M * M;
    const U = {
      uYuk: { value: this.hDoku }, uRenk: { value: this.renkDoku }, uIz: { value: this.izDoku },
      uKutu: { value: new THREE.Vector4(this.x0, this.z0, this.adim, 0) }, uIzKutu: { value: new THREE.Vector4(this.x0, this.z0, 1 / (this.x1 - this.x0), 1 / (this.z1 - this.z0)) },
      uN: { value: new THREE.Vector2(this.nx, this.nz) }, uKam: { value: new THREE.Vector3() }, uAdim: { value: ADIM }, uYar: { value: YAR }, uM: { value: M },
      uGolge: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    };
    this._kumU = U;
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform sampler2D uYuk; uniform sampler2D uRenk; uniform sampler2D uIz; uniform vec4 uKutu; uniform vec4 uIzKutu; uniform vec2 uN;
        uniform vec3 uKam; uniform float uAdim; uniform float uYar; uniform int uM; uniform vec4 uGolge[6];
        varying vec2 vTk; varying vec3 vTaneRenk;
        float tH(ivec2 p, int s) { uint x = uint(p.x + 50000) * 1597334677u ^ uint(p.y + 50000 + s * 7919) * 3812015801u; x ^= x >> 16u; x *= 2246822519u; x ^= x >> 13u; return float(x & 16777215u) / 16777215.0; }
        float tYuk(vec2 f) { // kazi.y ile aynı üçgen ara değeri
          ivec2 i = ivec2(floor(f)); vec2 t = f - vec2(i);
          float a = texelFetch(uYuk, i, 0).r, b = texelFetch(uYuk, i + ivec2(1, 0), 0).r, c = texelFetch(uYuk, i + ivec2(0, 1), 0).r, d = texelFetch(uYuk, i + ivec2(1, 1), 0).r;
          return t.x + t.y <= 1.0 ? a + (b - a) * t.x + (c - a) * t.y : d + (c - d) * (1.0 - t.x) + (b - d) * (1.0 - t.y);
        }`)
        .replace('#include <beginnormal_vertex>', `vec3 tSag = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), tUst = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 objectNormal = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);`)
        .replace('#include <begin_vertex>', `
        ivec2 tG = ivec2(floor((uKam.xz - uKutu.xy) / uAdim)) + ivec2(gl_InstanceID % uM, gl_InstanceID / uM) - ivec2(uM / 2);
        vec2 tL = (vec2(tG) + 0.15 + vec2(tH(tG, 1), tH(tG, 2)) * 0.7) * uAdim; // kutu köşesine göre (küçük sayılar)
        vec2 tF = tL / uKutu.z, tFc = clamp(tF, vec2(0.0), uN - 1.001);
        float tUz = length(tL + uKutu.xy - uKam.xz);
        float tIc = step(0.6, tF.x) * step(0.6, tF.y) * step(tF.x, uN.x - 1.6) * step(tF.y, uN.y - 1.6);
        vec4 tRk = texture2D(uRenk, (tFc + 0.5) / uN);
        float tIz = texture2D(uIz, tL * uIzKutu.zw).r, tEz = max(tRk.a * 0.6, tIz);
        float tBoy = uAdim * (0.62 + 0.24 * tH(tG, 3)) * mix(1.0, 0.7, tEz) * smoothstep(uYar, uYar * 0.55, tUz) * tIc; // yarıçap (dış kuşakta tane tane küçülüp zemin desenine karışır)
        vec3 tMer = vec3(tL.x + uKutu.x, tYuk(tFc) + tBoy * 0.4, tL.y + uKutu.y);
        vec3 transformed = tMer + (tSag * position.x + tUst * position.y) * tBoy;
        vTk = position.xy;
        float tT = tH(tG, 5), tTon = (0.84 + 0.3 * tH(tG, 4)) * (tT > 0.93 ? 1.2 : (tT < 0.07 ? 0.72 : 1.0));
        float tGol = 1.0;
        for (int i = 0; i < 6; i++) { vec4 u = uGolge[i]; if (u.z > 0.0) tGol *= 1.0 - u.w * (1.0 - smoothstep(u.z * 0.55, u.z, length(tMer.xz - u.xy))); }
        vTaneRenk = tRk.rgb * tTon * tGol * mix(vec3(1.0), vec3(0.6, 0.5, 0.4), tEz * 0.85);`)
        // gölge haritası tanenin tepesinden okunur: kameraya dönük dörtgenin zemine giren alt yarısı kendi kendini gölgelemesin
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = modelMatrix * vec4(tMer + vec3(0.0, tBoy * 1.2 + 0.04, 0.0), 1.0);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTk; varying vec3 vTaneRenk;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float tR2 = dot(vTk, vTk);
        if (tR2 > 1.0) discard;
        diffuseColor.rgb = vTaneRenk * (0.84 + 0.16 * sqrt(1.0 - tR2)); // kenarda hafif koyu: taneler birbirinden ayrılır`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { // küre normali (görüş uzayı), yukarıya doğru eğik: tane gölgeli ve yuvarlak görünür ama zemin kadar ışık alır
          vec3 tKure = vec3(vTk, sqrt(max(0.0, 1.0 - dot(vTk, vTk)))), tYukari = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          normal = normalize(tKure * 0.6 + tYukari * 0.9);
        }`);
    };
    mat.customProgramCacheKey = () => 'kazi-tane-v1';
    this.kum = new THREE.Mesh(g, mat);
    Object.assign(this.kum, { name: 'kazi_kum', frustumCulled: false, castShadow: false, receiveShadow: true });
    this.cakil = this.kum; // eski ad (tane halısı tek nesne)
    const kv = new THREE.Vector3(), kd = new THREE.Vector3();
    this.kum.onBeforeRender = (r, sc, kam) => {
      kam.getWorldPosition(kv); this.mesh.worldToLocal(kv);
      kam.getWorldDirection(kd); kd.y = 0; const L = Math.hypot(kd.x, kd.z) || 1;
      U.uKam.value.set(kv.x + (kd.x / L) * YAR * 0.55, kv.y, kv.z + (kd.z / L) * YAR * 0.55); // halı ortası kameranın önünde (arkada boşa tane yok)
      const disari = kv.x < this.x0 - YAR || kv.x > this.x1 + YAR || kv.z < this.z0 - YAR || kv.z > this.z1 + YAR || kv.y - this.y(kv.x, kv.z) > 60;
      g.instanceCount = disari ? 1 : M * M; // alan dışında ya da çok yüksekte tek (görünmez) tane: gölgelendirici açılışta derlenir, varınca takılmaz
    };
    this.mesh.add(this.kum); // dokular: toprak ağı yazılınca (_yaz renk dokusunu, _kumYaz yüklemeyi yapar)
  }
  _kumYaz() { // toprak değişti: yükseklik ve renk dokularını ekran kartına gönder (guncelle en çok 15/sn çağırır)
    if (this.hDoku) { this.hDoku.needsUpdate = true; this.renkDoku.needsUpdate = true; }
  }
  // makinelerin altına yumuşak gölge: [[x, z, yarıçap, güç], ...] (en çok 6; gölge haritası olmayan telefonda da görünür)
  golgeAyarla(liste) {
    if (!this._kumU) return;
    const u = this._kumU.uGolge.value;
    for (let i = 0; i < 6; i++) { const g = liste[i]; if (g) u[i].set(g[0], g[1], g[2], this.mobil ? g[3] : g[3] * 0.5); else u[i].set(0, 0, 0, 0); }
  }
  cimAt(x, z) { // en yakın hücrenin çim örtüsü (alan dışında -1)
    if (!this.icinde(x, z)) return -1;
    return this.cim[Math.round((z - this.z0) / this.adim) * this.nx + Math.round((x - this.x0) / this.adim)];
  }
  // döküm: hacmi (x,z) çevresine yayar, ~35° yığılma açısına kadar kaydırır (en çok 6 m yığın), üstüne topaklar
  dok(x, z, r, hacim) {
    const [i0, j0, i1, j1] = this._hucre(x, z, r), A = this.adim * this.adim, liste = [];
    let toplamW = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z);
      if (d > r) continue;
      const w = 1 - d / r; liste.push([j * this.nx + i, w]); toplamW += w;
    }
    for (const [k, w] of liste) {
      const dz = Math.min((hacim / A) * (w / toplamW), this.taban[k] + 6 - this.h[k]);
      if (dz > 0) { this.h[k] += dz; this.yigin[k] += dz; this.islak[k] *= 0.4; if (dz > 0.03) { this.cim[k] = 0; this.ezik[k] = 0; } }
    }
    const R = r + 6; this.cimSurum++; this._topSurum++;
    for (let t = 0; t < 8; t++) this._yay(...this._hucre(x, z, R));
    this._yaz(...this._hucre(x, z, R + 2));
    const adet = Math.min(140, Math.round(hacim * 45));
    for (let n = 0; n < adet; n++) { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (r + 1); this._topak(x + Math.cos(a) * d, z + Math.sin(a) * d); }
    return hacim;
  }
  // dozer bıçağı: (x,z) bıçak merkezi, (yx,yz) ileri yön, en bıçak boyu; bıçak önündeki toprağı sıyırıp 1–2,5 m öne yığar
  it(x, z, yx, yz, en, derinlik = 0.15) {
    const L = Math.hypot(yx, yz) || 1; yx /= L; yz /= L;
    const sx = -yz, sz = yx, A = this.adim * this.adim, r = en / 2 + 3;
    const [i0, j0, i1, j1] = this._hucre(x, z, r);
    let tasinan = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i, px = this.x0 + i * this.adim - x, pz = this.z0 + j * this.adim - z, ileri = px * yx + pz * yz, yan = Math.abs(px * sx + pz * sz);
      if (yan > en / 2 || ileri < -0.8 || ileri > 0.2) continue;
      const dz = Math.max(0, Math.min(derinlik, this.h[k] - (this.taban[k] - 5)));
      this.h[k] -= dz; tasinan += dz * A; this.ezik[k] = Math.max(this.ezik[k], 0.6);
    }
    if (tasinan > 0) this.dok(x + yx * 1.8, z + yz * 1.8, en / 2 + 0.5, tasinan);
    this.itTane(x + yx * 0.5, this.y(x, z) + 0.1, z + yz * 0.5, yx, yz, en, this.mobil ? 3 : 9);
    return tasinan;
  }
  // iz: hafif çöküntü + ıslaklık + iz dokusuna desen. Yön verilirse palet nervürü (enine çizgiler) ya da lastik tırtılı (V)
  iz(x, z, en = 0.5, yonX = 0, yonZ = 1, tur = 'lastik') {
    const [i0, j0, i1, j1] = this._hucre(x, z, en);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i;
      if (Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z) > en) continue;
      if (this.h[k] > this.taban[k] - 0.22) this.h[k] -= 0.006;
      this.islak[k] = Math.max(this.islak[k], Math.min(NEMLI, this.islak[k] + 0.02)); // çiğnenen toprak koyulaşır; su yalnız doğal birikintide
      if (this.cim[k] > 0) { this.cim[k] = this.cim[k] < 0.08 ? 0 : this.cim[k] * 0.82; this._cimIz = (this._cimIz || 0) + 1; } // palet/lastik geçtikçe çim ezilir, yol açılır
      if (this.ezik[k] < 1) { this.ezik[k] = Math.min(1, this.ezik[k] + 0.3); this._cimIz = (this._cimIz || 0) + 1; }
    }
    // tekerlek/palet arkaya küçük toplar fırlatır (yalnız görsel; hacim taşımaz)
    const LL = Math.hypot(yonX, yonZ) || 1;
    for (let q = 0, n = this.mobil ? 1 : 3; q < n; q++) {
      const a = (Math.random() - 0.5) * en * 1.6;
      this._tane(x - (yonZ / LL) * a, this.y(x, z) + 0.06, z + (yonX / LL) * a, -yonX / LL * (0.6 + Math.random() * 1.4) + (Math.random() - 0.5), 0.8 + Math.random() * 1.6, -yonZ / LL * (0.6 + Math.random() * 1.4) + (Math.random() - 0.5), 0);
    }
    if (this._cimIz > 40) { this._cimIz = 0; this.cimSurum++; }
    this._yaz(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
    const L = Math.hypot(yonX, yonZ) || 1, dx = yonX / L, dz = yonZ / L, uz = 0.9;
    const IP = this.izPx, pr = Math.ceil((Math.max(en, uz) + 0.2) / IP), cx = (x - this.x0) / IP, cz = (z - this.z0) / IP;
    for (let py = Math.max(0, Math.floor(cz - pr)); py <= Math.min(this.izH - 1, Math.ceil(cz + pr)); py++)
      for (let px = Math.max(0, Math.floor(cx - pr)); px <= Math.min(this.izW - 1, Math.ceil(cx + pr)); px++) {
        const wx = (px - cx) * IP, wz = (py - cz) * IP, boy = wx * dx + wz * dz, yan = -wx * dz + wz * dx;
        if (Math.abs(boy) > uz / 2 || Math.abs(yan) > en / 2) continue;
        const ub = x * dx + z * dz + boy; // dünyada sabit desen (araç ilerledikçe kaymaz)
        const desen = tur === 'palet' ? ((((ub / 0.28) % 1) + 1) % 1 < 0.5 ? 1 : 0.55) : (((((ub + Math.abs(yan) * 0.9) / 0.24) % 1) + 1) % 1 < 0.45 ? 1 : 0.6);
        const kenar = 1 - Math.max(0, (Math.abs(yan) / (en / 2) - 0.8) / 0.2), v = Math.round(255 * desen * kenar), o = py * this.izW + px;
        if (v > this.izVeri[o]) this.izVeri[o] = v;
      }
    this.izKirli = true;
  }
  _topak(x, z) {
    const s = this.topakSira, o = (this._to ??= new THREE.Object3D()), b = 0.6 + Math.random() * 0.9;
    o.position.set(x, this.y(x, z) + 0.05 * b, z); o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); o.scale.setScalar(b);
    o.updateMatrix(); this.topaklar.setMatrixAt(s, o.matrix); this.topakYer[s * 2] = x; this.topakYer[s * 2 + 1] = z;
    this.topakSira = (s + 1) % this.topakEn; this.topaklar.count = Math.max(this.topaklar.count, s + 1);
    this.topaklar.instanceMatrix.needsUpdate = true;
  }
  _topakSil(x, z, r) {
    const sifir = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let s = 0; s < this.topaklar.count; s++) if (Math.hypot(this.topakYer[s * 2] - x, this.topakYer[s * 2 + 1] - z) < r) { this.topaklar.setMatrixAt(s, sifir); this.topakYer[s * 2] = 1e9; }
    this.topaklar.instanceMatrix.needsUpdate = true;
  }
  _yay(i0, j0, i1, j1) { // yığılma açısı: komşu farkı adım × 0,7'yi aşarsa toprak aşağı kayar
    const n = this.nx, sinirFark = this.adim * 0.7, A = this.adim * this.adim;
    let butce = 240; // bir çağrıda en çok bu kadar kayan tane (gerisi anında yerleşir)
    i0 = Math.max(1, i0); j0 = Math.max(1, j0); i1 = Math.min(this.nx - 2, i1); j1 = Math.min(this.nz - 2, j1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i;
      for (const m of [k + 1, k - 1, k + n, k - n]) {
        const f = this.h[k] - this.h[m];
        if (!(f > sinirFark) || this.sabit[m]) continue;
        const t = (f - sinirFark) * 0.5, yy = Math.min(this.yigin[k], t);
        this.h[k] -= t; this.yigin[k] -= yy; this.cim[k] = 0;
        if (this.kayma && t > 0.03 && butce > 0) { // görünür göçük: toprak minik taneler hâlinde yamaçtan aşağı yuvarlanır (hacmi tanelerle taşınır)
          const hacim = t * A, adet = Math.min(4, Math.ceil(hacim / 0.006)), di = m - k === 1 ? 1 : m - k === -1 ? -1 : 0, dj = m - k === n ? 1 : m - k === -n ? -1 : 0;
          const px = this.x0 + i * this.adim, pz = this.z0 + j * this.adim;
          for (let q = 0; q < adet; q++) this._tane(px + (Math.random() - 0.5) * this.adim, this.h[k] + 0.07, pz + (Math.random() - 0.5) * this.adim, di * (0.8 + Math.random()) + (Math.random() - 0.5) * 0.5, 0, dj * (0.8 + Math.random()) + (Math.random() - 0.5) * 0.5, hacim / adet);
          butce -= adet;
        } else { this.h[m] += t; this.yigin[m] += yy; if (t > 0.03) this.cim[m] = 0; }
      }
    }
  }
  _yaz(i0, j0, i1, j1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(this.nx - 1, i1); j1 = Math.min(this.nz - 1, j1);
    const G = this.mesh.geometry.attributes, P = G.position.array, C = G.color.array, W = G.islak.array, GV = G.gevsek.array, c = new THREE.Color(), RV = this._renkVeri;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i, derin = this.taban[k] - this.h[k];
      P[k * 3] = this.x0 + i * this.adim; P[k * 3 + 1] = this.h[k]; P[k * 3 + 2] = this.z0 + j * this.adim;
      if (derin < 0.35) c.copy(KURU).lerp(HUMUS, 0.55);
      else if (derin < 2.5) c.copy(ALT).lerp(KIZIL, hash(i >> 3, j >> 3) * 0.6).lerp(HUMUS, Math.max(0, 0.7 - derin) * 0.8);
      else c.copy(ALT).lerp(KAYA, Math.min(1, (derin - 2.5) / 1.5));
      if (this.cim[k] > 0.02) { const xw = this.x0 + i * this.adim, zw = this.z0 + j * this.adim, yesil = Math.min(1, Math.max(0, gurultu(xw * 0.045 + 3.1, zw * 0.045) * 0.7 + 0.62)); _cr.copy(CIM_KURU).lerp(CIM_YESIL, yesil); c.lerp(_cr, Math.min(1, this.cim[k] * 1.1)); } // videodaki gibi canlı yeşil çim lekeleri
      if (this.yigin[k] > 0.15) c.lerp(YIGIN, Math.min(1, this.yigin[k] / 1.2));
      let r = 0.93 + 0.14 * hash(i, j);
      if (this.disW && this.disW[k] > 0) { // kenar kuşağı: kazılmamışsa dış arazi rengine karış
        const w = this.disW[k] * Math.max(0, 1 - Math.abs(derin) / 0.3 - this.yigin[k] / 0.3);
        if (w > 0) { c.r += (this.disR[k * 3] - c.r) * w; c.g += (this.disR[k * 3 + 1] - c.g) * w; c.b += (this.disR[k * 3 + 2] - c.b) * w; r = 1 + (r - 1) * (1 - w); }
      }
      C[k * 3] = c.r * r; C[k * 3 + 1] = c.g * r; C[k * 3 + 2] = c.b * r;
      if (RV) { const o = k * 4; RV[o] = srgb(C[k * 3]); RV[o + 1] = srgb(C[k * 3 + 1]); RV[o + 2] = srgb(C[k * 3 + 2]); RV[o + 3] = Math.round(this.ezik[k] * 255); } // tane renk dokusu
      W[k] = Math.min(1, this.islak[k] + (derin > 1.2 && this.islak[k] > 0.5 ? 0.35 : 0));
      GV[k] = Math.min(1, Math.abs(derin) / 0.12 + this.yigin[k] / 0.15) * (1 - this.cim[k]) * 0.75 + 0.25 * (1 - this.cim[k]);
    }
    if (this._kumSatir) { this._kumSatir[0] = Math.min(this._kumSatir[0], j0); this._kumSatir[1] = Math.max(this._kumSatir[1], j1); } else this._kumSatir = [j0, j1];
    const bas = j0 * this.nx, say = (j1 - j0 + 1) * this.nx; // değişen satırlar bitişik: yalnız o aralık ekran kartına gider
    for (const [a, b] of [[G.position, 3], [G.color, 3], [G.islak, 1], [G.gevsek, 1]]) { a.addUpdateRange(bas * b, say * b); a.needsUpdate = true; }
    const K = this._kirliK;
    this._kirliK = K ? [Math.min(K[0], i0), Math.min(K[1], j0), Math.max(K[2], i1), Math.max(K[3], j1)] : [i0, j0, i1, j1];
    this.kirli = true;
  }
  // taneli döküm: (x,y,z) ağzından `hacim` m³ toprak minik taneler hâlinde düşer, yamaçta kayar, durunca yığına katılır
  dokAkis(x, y, z, hacim, { vx = 0, vy = 0, vz = 0, yayilma = 0.35, adet = null } = {}) {
    const n = Math.max(1, Math.min(900, adet ?? Math.round(hacim * 260))), pay = hacim / n;
    for (let k = 0; k < n; k++) this._tane(x + (Math.random() - 0.5) * yayilma, y + Math.random() * 0.3, z + (Math.random() - 0.5) * yayilma,
      vx + (Math.random() - 0.5) * 1.2, vy - Math.random() * 0.8, vz + (Math.random() - 0.5) * 1.2, pay);
  }
  // kazarken kovadan dökülen birkaç tane (yalnız görsel, hacim taşımaz)
  kazSacilma(x, y, z, adet = 60) {
    for (let k = 0; k < adet; k++) this._tane(x + (Math.random() - 0.5) * 0.8, y, z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2, 0);
  }
  _tane(x, y, z, vx, vy, vz, pay) {
    const i = this.tSira; this.tSira = (i + 1) % this.taneEn;
    if (this.tAktif[i] && this.tPay[i] > 0) this._birak(i); // halka dolduysa en eski taneyi hemen yığına bırak
    this.tP.set([x, y, z], i * 3); this.tV.set([vx, vy, vz], i * 3); this.tPay[i] = pay; this.tDur[i] = 0; this.tAktif[i] = 1;
    this.taneler.count = Math.max(this.taneler.count, i + 1);
  }
  _birak(i) { // tanenin hacmini en yakın hücreye ekle, yerinde minik topak bırak
    const x = this.tP[i * 3], z = this.tP[i * 3 + 2];
    if (this.icinde(x, z, this.adim) && this.tPay[i] > 0) {
      const ci = Math.round((x - this.x0) / this.adim), cj = Math.round((z - this.z0) / this.adim), k = cj * this.nx + ci;
      if (!this.sabit[k]) { const dz = this.tPay[i] / (this.adim * this.adim); this.h[k] += dz; this.yigin[k] += dz; this.ezik[k] = 0; if (this.cim[k] > 0) { this.cim[k] = 0; this._cimIz = (this._cimIz || 0) + 8; } this._birikim = this._birikim ? [Math.min(this._birikim[0], ci), Math.min(this._birikim[1], cj), Math.max(this._birikim[2], ci), Math.max(this._birikim[3], cj)] : [ci, cj, ci, cj]; }
      if (Math.random() < 0.35) this._topak(x, z);
    } else if (this.icinde(x, z, this.adim) && Math.random() < 0.55) this._topak(x, z); // itilen/fırlatılan top düştüğü yerde kalır
    this.tAktif[i] = 0;
  }
  _taneAdim(dt) {
    const P = this.tP, V = this.tV, e = this.adim, o = this._o ??= new THREE.Object3D(), gizli = this._gizli ??= new THREE.Matrix4().makeScale(0, 0, 0);
    let aktif = 0;
    for (let i = 0; i < this.taneler.count; i++) {
      if (!this.tAktif[i]) { this.taneler.setMatrixAt(i, gizli); continue; }
      aktif++;
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      V[i * 3 + 1] -= 9.81 * dt;
      x += V[i * 3] * dt; y += V[i * 3 + 1] * dt; z += V[i * 3 + 2] * dt;
      if (!this.icinde(x, z, 0.5)) { this.tAktif[i] = 0; continue; }
      const zy = this.y(x, z);
      if (y <= zy + 0.05) { // zeminde: seğir, eğimde kay, yavaşlayınca dur
        y = zy + 0.05;
        const gx = (this.y(x + e, z) - this.y(x - e, z)) / (2 * e), gz = (this.y(x, z + e) - this.y(x, z - e)) / (2 * e), egim = Math.hypot(gx, gz);
        if (V[i * 3 + 1] < -2) V[i * 3 + 1] *= -0.25; else V[i * 3 + 1] = 0;
        if (egim > 0.7) { V[i * 3] -= gx * 7 * dt; V[i * 3 + 2] -= gz * 7 * dt; } // yığılma açısını aşan yamaçta aşağı kayar
        V[i * 3] *= 0.9; V[i * 3 + 2] *= 0.9;
        if (Math.hypot(V[i * 3], V[i * 3 + 2]) < 0.12 && egim < 0.75) { this.tDur[i] += dt; if (this.tDur[i] > 0.5) { this._birak(i); continue; } }
      }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      o.position.set(x, y, z); o.rotation.set(x * 7, z * 5, y * 3); o.scale.setScalar(0.7 + (i % 5) * 0.12); o.updateMatrix();
      this.taneler.setMatrixAt(i, o.matrix);
    }
    if (aktif === 0 && this.taneler.count > 0 && !this.tAktif.some(Boolean)) this.taneler.count = 0;
    this.taneler.instanceMatrix.needsUpdate = true;
    if (this._birikim && (!this._sonYay || performance.now() - this._sonYay > 150)) { // biriken taneleri yığılma açısına göre yay
      const [a, b, c, d] = this._birikim; this._birikim = null; this._sonYay = performance.now(); this._topSurum++;
      this._yay(a - 2, b - 2, c + 2, d + 2); this._yaz(a - 3, b - 3, c + 3, d + 3);
    }
  }
  // her karede çağır: değişiklik olduysa normalleri (en çok 15/sn) ve iz dokusunu (en çok 5/sn) yenile
  guncelle() {
    const simdi = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = Math.min(0.05, ((simdi - (this._sonKare ?? simdi)) || 16) / 1000); this._sonKare = simdi;
    if (this.taneler.count) this._taneAdim(dt);
    if (this.kirli && simdi - (this._son ?? 0) >= (this.mobil ? 100 : 66)) { const K = this._kirliK; this._kirliK = null; if (K) this._normalYaz(K[0] - 1, K[1] - 1, K[2] + 1, K[3] + 1); this.kirli = false; this._son = simdi; }
    if (this.izKirli && simdi - (this._sonIz ?? 0) >= 200) { this.izDoku.needsUpdate = true; this.izKirli = false; this._sonIz = simdi; }
    if (this._kumSatir && this.kum && simdi - (this._sonKum ?? 0) >= (this.mobil ? 120 : 66)) { const [a, b] = this._kumSatir; this._kumSatir = null; this._kumYaz(a - 1, b + 1); this._sonKum = simdi; }
  }
}
