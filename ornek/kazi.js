// Kazılabilir zemin (Ağrı Dağı eteğinde şantiye): 1,5 m çözünürlüklü yükseklik alanı. Kepçe kazar (kaz), kamyon döker
// (dok), dozer iter (it), tekerlek iz bırakır (iz). Kenarlar dağ ızgarasının hücre çizgilerine hizalı ve sabit: dağ ağıyla
// dikişsiz birleşir (dağ ağında bu kutu delik bırakılır).
import * as THREE from './lib/three.module.js';

const KURU = new THREE.Color('#8f6f4c'), ISLAK = new THREE.Color('#4a3727'), YIGIN = new THREE.Color('#a4865f'), SU = new THREE.Color('#56645f');
const gurultu = (x, z) => { const s = Math.sin(x * 0.37 + z * 0.11) * 0.5 + Math.sin(x * 0.13 - z * 0.29) * 0.5 + Math.sin(x * 1.7 + z * 1.3) * 0.15; return s; };

export class KaziAlani {
  // kutu: [x0, z0, x1, z1] (dağ ızgarası hücre çizgilerine hizalı), adim: hücre boyu (dağ hücresini tam bölmeli)
  constructor(zeminY, kutu, { adim = 1.5, malzeme = null, ad = 'Şantiye' } = {}) {
    const [x0, z0, x1, z1] = kutu;
    Object.assign(this, { x0, z0, x1, z1, adim, ad });
    this.nx = Math.round((x1 - x0) / adim) + 1; this.nz = Math.round((z1 - z0) / adim) + 1;
    const N = this.nx * this.nz;
    this.h = new Float32Array(N); this.taban = new Float32Array(N); this.islak = new Float32Array(N); this.sabit = new Uint8Array(N);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const k = j * this.nx + i, x = x0 + i * adim, z = z0 + j * adim, kenar = i === 0 || j === 0 || i === this.nx - 1 || j === this.nz - 1;
      const icerik = Math.min(i, j, this.nx - 1 - i, this.nz - 1 - j) * adim; // kenardan uzaklık
      const y = zeminY(x, z) + (kenar ? 0 : gurultu(x, z) * 0.18 * Math.min(1, icerik / 12));
      this.h[k] = this.taban[k] = y; this.sabit[k] = kenar ? 1 : 0;
      this.islak[k] = Math.min(1, Math.max(0, gurultu(z * 0.7, x * 0.7) + 0.45) * 0.85) * Math.min(1, icerik / 15); // geniş çamurlu lekeler
    }
    // ağ
    const P = new Float32Array(N * 3), C = new Float32Array(N * 3), I = new Uint32Array((this.nx - 1) * (this.nz - 1) * 6);
    let q = 0;
    for (let j = 0; j < this.nz - 1; j++) for (let i = 0; i < this.nx - 1; i++) {
      const a = j * this.nx + i, b = a + 1, c = a + this.nx, d = c + 1;
      I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    // ıslak çamur: arazi malzemesinin daha parlak (düşük pürüzlü) kopyası
    const m = malzeme ? malzeme.clone() : new THREE.MeshStandardMaterial({ vertexColors: true });
    if ('roughness' in m) m.roughness = 0.55;
    this.mesh = new THREE.Mesh(g, m);
    Object.assign(this.mesh, { receiveShadow: true, castShadow: false, name: 'kazi_alani' });
    this._yaz(0, 0, this.nx - 1, this.nz - 1);
    this.kirli = false;
  }
  icinde(x, z, pay = 0) { return x >= this.x0 + pay && x <= this.x1 - pay && z >= this.z0 + pay && z <= this.z1 - pay; }
  y(x, z) { // ağdaki üçgenlerle aynı (araç ve yaya tam yüzeye basar)
    let fx = (x - this.x0) / this.adim, fz = (z - this.z0) / this.adim;
    fx = Math.min(Math.max(fx, 0), this.nx - 1.000001); fz = Math.min(Math.max(fz, 0), this.nz - 1.000001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = this.nx, h = this.h;
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
  }
  _hucre(x, z, r) { // etkilenen hücre aralığı
    const i0 = Math.max(1, Math.floor((x - r - this.x0) / this.adim)), i1 = Math.min(this.nx - 2, Math.ceil((x + r - this.x0) / this.adim));
    const j0 = Math.max(1, Math.floor((z - r - this.z0) / this.adim)), j1 = Math.min(this.nz - 2, Math.ceil((z + r - this.z0) / this.adim));
    return [i0, j0, i1, j1];
  }
  // kepçe: (x,z) çevresinde r yarıçapta en çok `hacim` m³ toprak alır (en çok 7 m derine). Alınan hacmi döndürür.
  kaz(x, z, r, hacim) {
    const [i0, j0, i1, j1] = this._hucre(x, z, r), A = this.adim * this.adim, agirlik = [];
    let toplamW = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z);
      if (d > r) continue;
      const w = 1 - (d / r) ** 2; agirlik.push([j * this.nx + i, w]); toplamW += w;
    }
    if (!toplamW) return 0;
    let alinan = 0;
    for (const [k, w] of agirlik) {
      const dz = Math.min((hacim / A) * (w / toplamW), this.h[k] - (this.taban[k] - 7)); // toplam tam olarak `hacim`
      if (dz <= 0) continue;
      this.h[k] -= dz; alinan += dz * A; this.islak[k] = Math.min(1, this.islak[k] + 0.25);
    }
    this._yay(i0 - 1, j0 - 1, i1 + 1, j1 + 1); this._yaz(i0 - 2, j0 - 2, i1 + 2, j1 + 2);
    return alinan;
  }
  // döküm: hacmi (x,z) çevresine yayar, doğal yığılma açısına (~35°) gelene kadar kaydırır (en çok 6 m yığın)
  dok(x, z, r, hacim) {
    const [i0, j0, i1, j1] = this._hucre(x, z, r), A = this.adim * this.adim, liste = [];
    let toplamW = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z);
      if (d > r) continue;
      const w = 1 - d / r; liste.push([j * this.nx + i, w]); toplamW += w;
    }
    for (const [k, w] of liste) { const dz = Math.min((hacim / A) * (w / toplamW), this.taban[k] + 6 - this.h[k]); if (dz > 0) { this.h[k] += dz; this.islak[k] *= 0.5; } }
    const R = r + 6;
    for (let t = 0; t < 6; t++) this._yay(...this._hucre(x, z, R));
    this._yaz(...this._hucre(x, z, R + 2));
    return hacim;
  }
  // dozer bıçağı: (x,z) bıçak merkezi, (yx,yz) ileri yön, en bıçak boyu; bıçak önündeki toprağı derinlik kadar sıyırıp 1–2,5 m öne yığar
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
  // tekerlek/palet izi: hafif çöküntü ve ıslaklık (aynı yerden geçtikçe derinleşir, en çok 25 cm)
  iz(x, z, en = 0.5) {
    const [i0, j0, i1, j1] = this._hucre(x, z, en);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i;
      if (Math.hypot(this.x0 + i * this.adim - x, this.z0 + j * this.adim - z) > en) continue;
      if (this.h[k] > this.taban[k] - 0.25) this.h[k] -= 0.012;
      this.islak[k] = Math.min(1, this.islak[k] + 0.04);
    }
    this._yaz(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
  }
  _yay(i0, j0, i1, j1) { // yığılma açısı: komşu farkı adım × 0,7'yi aşarsa toprak aşağı kayar
    const n = this.nx, sinirFark = this.adim * 0.7;
    i0 = Math.max(1, i0); j0 = Math.max(1, j0); i1 = Math.min(this.nx - 2, i1); j1 = Math.min(this.nz - 2, j1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i;
      for (const m of [k + 1, k - 1, k + n, k - n]) {
        const f = this.h[k] - this.h[m];
        if (f > sinirFark && !this.sabit[m]) { const t = (f - sinirFark) * 0.5; this.h[k] -= t; this.h[m] += t; }
      }
    }
  }
  _yaz(i0, j0, i1, j1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(this.nx - 1, i1); j1 = Math.min(this.nz - 1, j1);
    const P = this.mesh.geometry.attributes.position.array, C = this.mesh.geometry.attributes.color.array, c = new THREE.Color();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.nx + i, fark = this.h[k] - this.taban[k];
      P[k * 3] = this.x0 + i * this.adim; P[k * 3 + 1] = this.h[k]; P[k * 3 + 2] = this.z0 + j * this.adim;
      c.copy(KURU).lerp(ISLAK, Math.min(1, this.islak[k] + Math.max(0, -fark) * 0.25));
      if (fark > 0.3) c.lerp(YIGIN, Math.min(1, fark / 2));
      if (fark < -1.2 && this.islak[k] > 0.6) c.lerp(SU, 0.6); // derin çukurda su birikir
      else if (this.islak[k] > 0.88) c.lerp(SU, 0.4 * (this.islak[k] - 0.88) / 0.12 + 0.2); // sığ su birikintisi
      const r = 0.94 + 0.12 * ((Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1 + 1) % 1;
      C[k * 3] = c.r * r; C[k * 3 + 1] = c.g * r; C[k * 3 + 2] = c.b * r;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
    this.kirli = true;
  }
  // her karede çağır: değişiklik olduysa normalleri yenile (en çok saniyede 15 kez)
  guncelle() {
    const simdi = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!this.kirli || simdi - (this._son ?? 0) < 66) return;
    this.mesh.geometry.computeVertexNormals(); this.mesh.geometry.computeBoundingSphere();
    this.kirli = false; this._son = simdi;
  }
}
