// Kazılabilir zemin (Ağrı Dağı eteğinde şantiye). 0,75 m çözünürlüklü yükseklik alanı + 15 cm'lik iz dokusu.
// Kepçe kazar (kaz), kamyon döker (dok), dozer iter (it), palet/lastik desenli iz bırakır (iz).
// Gerçekçilik: kazıldıkça toprak katmanları (humus → alt toprak → çakıllı kaya), ıslak çamur gölgelendiricide koyulaşır
// ve parlar, derin ıslak çukurda su birikir (göğü yansıtır), dökümde topaklar. Kenarlar dağ ızgarasına hizalı ve sabit:
// dağ ağıyla dikişsiz birleşir (dağ ağında bu kutu delik bırakılır).
import * as THREE from './lib/three.module.js';

const HUMUS = new THREE.Color('#4f3b2a'), ALT = new THREE.Color('#93673f'), KIZIL = new THREE.Color('#a4693f'), KAYA = new THREE.Color('#7a7166');
const YIGIN = new THREE.Color('#9b7650'), KURU = new THREE.Color('#7d6047');
const gurultu = (x, z) => Math.sin(x * 0.37 + z * 0.11) * 0.5 + Math.sin(x * 0.13 - z * 0.29) * 0.5 + Math.sin(x * 1.7 + z * 1.3) * 0.15;
const hash = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const IZ_PX = 0.15; // iz dokusu çözünürlüğü (m/piksel)
const TOPAK_EN = 2500;

export class KaziAlani {
  // kutu: [x0, z0, x1, z1] (dağ ızgarası hücre çizgilerine hizalı), adim: hücre boyu (dağ hücresini tam bölmeli)
  constructor(zeminY, kutu, { adim = 0.75, malzeme = null, ad = 'Şantiye' } = {}) {
    const [x0, z0, x1, z1] = kutu;
    Object.assign(this, { x0, z0, x1, z1, adim, ad });
    this.nx = Math.round((x1 - x0) / adim) + 1; this.nz = Math.round((z1 - z0) / adim) + 1;
    const N = this.nx * this.nz;
    this.h = new Float32Array(N); this.taban = new Float32Array(N); this.islak = new Float32Array(N); this.yigin = new Float32Array(N); this.sabit = new Uint8Array(N);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const k = j * this.nx + i, x = x0 + i * adim, z = z0 + j * adim, kenar = i === 0 || j === 0 || i === this.nx - 1 || j === this.nz - 1;
      const icerik = Math.min(i, j, this.nx - 1 - i, this.nz - 1 - j) * adim;
      const y = zeminY(x, z) + (kenar ? 0 : gurultu(x, z) * 0.16 * Math.min(1, icerik / 12));
      this.h[k] = this.taban[k] = y; this.sabit[k] = kenar ? 1 : 0;
      this.islak[k] = Math.min(1, Math.max(0, gurultu(z * 0.7, x * 0.7) + 0.35) * 0.68) * Math.min(1, icerik / 15); // seyrek, küçük birikintiler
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
    g.setIndex(new THREE.BufferAttribute(I, 1));
    // iz dokusu: her piksel 0..255 iz derinliği (palet nervürü / lastik tırtılı)
    this.izW = Math.round((x1 - x0) / IZ_PX); this.izH = Math.round((z1 - z0) / IZ_PX);
    this.izVeri = new Uint8Array(this.izW * this.izH);
    this.izDoku = new THREE.DataTexture(this.izVeri, this.izW, this.izH, THREE.RedFormat, THREE.UnsignedByteType);
    this.izDoku.magFilter = THREE.LinearFilter; this.izDoku.minFilter = THREE.LinearFilter; this.izDoku.needsUpdate = true;
    this.mesh = new THREE.Mesh(g, this._malzeme(malzeme));
    Object.assign(this.mesh, { receiveShadow: true, castShadow: false, name: 'kazi_alani' });
    // dökümde topaklar (halka arabellek)
    this.topaklar = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: '#8a6644', roughness: 0.95, flatShading: true }), TOPAK_EN);
    this.topaklar.count = 0; this.topakSira = 0; this.topakYer = new Float32Array(TOPAK_EN * 2);
    Object.assign(this.topaklar, { castShadow: true, receiveShadow: true, name: 'kazi_topak', frustumCulled: false });
    this.mesh.add(this.topaklar);
    this._yaz(0, 0, this.nx - 1, this.nz - 1);
    this.kirli = false; this.izKirli = false;
  }
  _malzeme(kaynak) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
    const U = { uIz: { value: this.izDoku }, uIzKutu: { value: new THREE.Vector4(this.x0, this.z0, 1 / (this.x1 - this.x0), 1 / (this.z1 - this.z0)) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float islak;\nvarying float vIslak;\nvarying vec3 vKz;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIslak = islak;\nvKz = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vIslak; varying vec3 vKz; uniform sampler2D uIz; uniform vec4 uIzKutu;
        float kzH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float kzN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(kzH(i), kzH(i + vec2(1, 0)), u.x), mix(kzH(i + vec2(0, 1)), kzH(i + vec2(1, 1)), u.x), u.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 kzUv = (vKz.xz - uIzKutu.xy) * uIzKutu.zw;
        float kzIz = texture2D(uIz, kzUv).r;
        float kzKenar = clamp(length(vec2(dFdx(kzIz), dFdy(kzIz))) * 6.0, 0.0, 1.0);
        float kzTane = kzN(vKz.xz * 3.1) * 0.6 + kzN(vKz.xz * 11.0) * 0.4;
        float kzSu = smoothstep(0.9, 0.97, vIslak);
        diffuseColor.rgb *= (0.88 + 0.24 * kzTane) * (1.0 - 0.38 * vIslak) * (1.0 - 0.28 * kzIz) * (1.0 - 0.35 * kzKenar);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.11, 0.11), kzSu * 0.85); // bulanık koyu su`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.32, clamp(vIslak + kzIz * 0.5, 0.0, 1.0) * 0.85);
        roughnessFactor = mix(roughnessFactor, 0.12, kzSu);`);
    };
    m.customProgramCacheKey = () => 'kazi-v2';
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
      this.h[k] -= dz; alinan += dz * A; this.islak[k] = Math.min(1, this.islak[k] + 0.12); this.yigin[k] = Math.max(0, this.yigin[k] - dz);
    }
    this._topakSil(x, z, r + 0.5);
    this._yay(i0 - 1, j0 - 1, i1 + 1, j1 + 1); this._yaz(i0 - 2, j0 - 2, i1 + 2, j1 + 2);
    return alinan;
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
      if (dz > 0) { this.h[k] += dz; this.yigin[k] += dz; this.islak[k] *= 0.4; }
    }
    const R = r + 6;
    for (let t = 0; t < 8; t++) this._yay(...this._hucre(x, z, R));
    this._yaz(...this._hucre(x, z, R + 2));
    const adet = Math.min(40, Math.round(hacim * 6));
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
      this.h[k] -= dz; tasinan += dz * A;
    }
    if (tasinan > 0) this.dok(x + yx * 1.8, z + yz * 1.8, en / 2 + 0.5, tasinan);
    return tasinan;
  }
  // iz: hafif çöküntü + ıslaklık + iz dokusuna desen. Yön verilirse palet nervürü (enine çizgiler) ya da lastik tırtılı (V)
  iz(x, z, en = 0.5, yonX = 0, yonZ = 1, tur = 'lastik') {
    const [i0, j0, i1, j1] = this._hucre(x, z, en);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i;
      if (Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z) > en) continue;
      if (this.h[k] > this.taban[k] - 0.22) this.h[k] -= 0.006;
      this.islak[k] = Math.min(1, this.islak[k] + 0.02);
    }
    this._yaz(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
    const L = Math.hypot(yonX, yonZ) || 1, dx = yonX / L, dz = yonZ / L, uz = 0.9;
    const pr = Math.ceil((Math.max(en, uz) + 0.2) / IZ_PX), cx = (x - this.x0) / IZ_PX, cz = (z - this.z0) / IZ_PX;
    for (let py = Math.max(0, Math.floor(cz - pr)); py <= Math.min(this.izH - 1, Math.ceil(cz + pr)); py++)
      for (let px = Math.max(0, Math.floor(cx - pr)); px <= Math.min(this.izW - 1, Math.ceil(cx + pr)); px++) {
        const wx = (px - cx) * IZ_PX, wz = (py - cz) * IZ_PX, boy = wx * dx + wz * dz, yan = -wx * dz + wz * dx;
        if (Math.abs(boy) > uz / 2 || Math.abs(yan) > en / 2) continue;
        const ub = x * dx + z * dz + boy; // dünyada sabit desen (araç ilerledikçe kaymaz)
        const desen = tur === 'palet' ? ((((ub / 0.28) % 1) + 1) % 1 < 0.5 ? 1 : 0.55) : (((((ub + Math.abs(yan) * 0.9) / 0.24) % 1) + 1) % 1 < 0.45 ? 1 : 0.6);
        const kenar = 1 - Math.max(0, (Math.abs(yan) / (en / 2) - 0.8) / 0.2), v = Math.round(255 * desen * kenar), o = py * this.izW + px;
        if (v > this.izVeri[o]) this.izVeri[o] = v;
      }
    this.izKirli = true;
  }
  _topak(x, z) {
    const s = this.topakSira, o = new THREE.Object3D(), b = 0.6 + Math.random() * 1.4;
    o.position.set(x, this.y(x, z) + 0.06 * b, z); o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); o.scale.setScalar(b);
    o.updateMatrix(); this.topaklar.setMatrixAt(s, o.matrix); this.topakYer[s * 2] = x; this.topakYer[s * 2 + 1] = z;
    this.topakSira = (s + 1) % TOPAK_EN; this.topaklar.count = Math.max(this.topaklar.count, s + 1);
    this.topaklar.instanceMatrix.needsUpdate = true;
  }
  _topakSil(x, z, r) {
    const sifir = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let s = 0; s < this.topaklar.count; s++) if (Math.hypot(this.topakYer[s * 2] - x, this.topakYer[s * 2 + 1] - z) < r) { this.topaklar.setMatrixAt(s, sifir); this.topakYer[s * 2] = 1e9; }
    this.topaklar.instanceMatrix.needsUpdate = true;
  }
  _yay(i0, j0, i1, j1) { // yığılma açısı: komşu farkı adım × 0,7'yi aşarsa toprak aşağı kayar
    const n = this.nx, sinirFark = this.adim * 0.7;
    i0 = Math.max(1, i0); j0 = Math.max(1, j0); i1 = Math.min(this.nx - 2, i1); j1 = Math.min(this.nz - 2, j1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i;
      for (const m of [k + 1, k - 1, k + n, k - n]) {
        const f = this.h[k] - this.h[m];
        if (f > sinirFark && !this.sabit[m]) { const t = (f - sinirFark) * 0.5; this.h[k] -= t; this.h[m] += t; const yy = Math.min(this.yigin[k], t); this.yigin[k] -= yy; this.yigin[m] += yy; }
      }
    }
  }
  _yaz(i0, j0, i1, j1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(this.nx - 1, i1); j1 = Math.min(this.nz - 1, j1);
    const G = this.mesh.geometry.attributes, P = G.position.array, C = G.color.array, W = G.islak.array, c = new THREE.Color();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i, derin = this.taban[k] - this.h[k];
      P[k * 3] = this.x0 + i * this.adim; P[k * 3 + 1] = this.h[k]; P[k * 3 + 2] = this.z0 + j * this.adim;
      if (derin < 0.35) c.copy(KURU).lerp(HUMUS, 0.55);
      else if (derin < 2.5) c.copy(ALT).lerp(KIZIL, hash(i >> 3, j >> 3) * 0.6).lerp(HUMUS, Math.max(0, 0.7 - derin) * 0.8);
      else c.copy(ALT).lerp(KAYA, Math.min(1, (derin - 2.5) / 1.5));
      if (this.yigin[k] > 0.15) c.lerp(YIGIN, Math.min(1, this.yigin[k] / 1.2));
      const r = 0.93 + 0.14 * hash(i, j);
      C[k * 3] = c.r * r; C[k * 3 + 1] = c.g * r; C[k * 3 + 2] = c.b * r;
      W[k] = Math.min(1, this.islak[k] + (derin > 1.2 && this.islak[k] > 0.5 ? 0.35 : 0));
    }
    G.position.needsUpdate = true; G.color.needsUpdate = true; G.islak.needsUpdate = true;
    this.kirli = true;
  }
  // her karede çağır: değişiklik olduysa normalleri (en çok 15/sn) ve iz dokusunu (en çok 5/sn) yenile
  guncelle() {
    const simdi = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (this.kirli && simdi - (this._son ?? 0) >= 66) { this.mesh.geometry.computeVertexNormals(); this.mesh.geometry.computeBoundingSphere(); this.kirli = false; this._son = simdi; }
    if (this.izKirli && simdi - (this._sonIz ?? 0) >= 200) { this.izDoku.needsUpdate = true; this.izKirli = false; this._sonIz = simdi; }
  }
}
