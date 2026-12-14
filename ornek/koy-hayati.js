// Doğubayazıt köy hayatı (koyler.js köy kurulunca çağırır).
// Arayüz: koyHayatiKur(koy, zemin, THREE, { mobil, yolMu, binaMi }) → { grup, guncelle(dt, kamera, gece?), dispose(), bilgi }
//  · Koyun sürüsü (20–60; telefonda yarı), çoban (sopalı) ve 1–2 Kangal köpeği (oyuncu yaklaşınca havlar)
//  · İnekler ve yanlarında buzağılar (ahır ve köy kenarlarında)
//  · Tavuklar, horoz ve kazlar (avlularda; tavuklar seker ve yemlenir)
//  · Yüklü / bağlı eşekler (binek.js oranları ve kilim heybe)
//  · Köylüler: çeşme başında su dolduran kadınlar, avluda tezek kalıplayan/istifleyenler,
//    yol kenarında oturan yaşlılar, sahada (veya düz açıklıkta) top oynayan çocuklar (gece çoğu içeride)
//  · Performans: köy başına ≤ 6 çizim (4 InstancedMesh + 2 BatchedMesh), ≤ 40 ms kurulum,
//    150 m dışında canlandırma durur, 400 m dışında çizilmez. Yol, bina ve çamur üstüne konmaz.

import { hayvanSesiKur } from './ses-hayvan.js';

// Konuma bağlı kararlı 0..1 karma sayı
function H(x, z, s = 0) {
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b)
        ^ Math.imul((Math.floor(z * 3.17) | 0) + s * 1013, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// Çokgen içinde mi (ray casting)
function icindeCokgen(x, z, p) {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi)) ic = !ic;
  }
  return ic;
}

// -------- Hafif köşe renkli geometri biriktirici (modül düzeyinde bir kez kurulur) --------
class GeoTopla {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.I = [];
    this.n = 0;
  }
  _rgb(hex, THREE) {
    const c = new THREE.Color(hex);
    return [c.r, c.g, c.b];
  }
  // Yönlendirilmiş kutu (yerel merkez cx,cy,cz, yarı/tam boyut wx,hy,dz, isteğe bağlı rx,ry,rz dönüş)
  kutu(cx, cy, cz, wx, hy, dz, hex, THREE, rx = 0, ry = 0, rz = 0) {
    const [r, g, b] = this._rgb(hex, THREE);
    const hx = wx * 0.5, h2 = hy * 0.5, hz = dz * 0.5;
    const m = (rx || ry || rz)
      ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      : null;
    const v = new THREE.Vector3(), nm = new THREE.Vector3();
    const yuzler = [
      { n: [1, 0, 0], k: [[hx, -h2, hz], [hx, -h2, -hz], [hx, h2, -hz], [hx, h2, hz]], s: 0.96 },
      { n: [-1, 0, 0], k: [[-hx, -h2, -hz], [-hx, -h2, hz], [-hx, h2, hz], [-hx, h2, -hz]], s: 0.92 },
      { n: [0, 1, 0], k: [[-hx, h2, hz], [hx, h2, hz], [hx, h2, -hz], [-hx, h2, -hz]], s: 1.05 },
      { n: [0, -1, 0], k: [[-hx, -h2, -hz], [hx, -h2, -hz], [hx, -h2, hz], [-hx, -h2, hz]], s: 0.78 },
      { n: [0, 0, 1], k: [[-hx, -h2, hz], [hx, -h2, hz], [hx, h2, hz], [-hx, h2, hz]], s: 1.0 },
      { n: [0, 0, -1], k: [[hx, -h2, -hz], [-hx, -h2, -hz], [-hx, h2, -hz], [hx, h2, -hz]], s: 0.9 },
    ];
    for (const f of yuzler) {
      nm.set(f.n[0], f.n[1], f.n[2]);
      if (m) nm.transformDirection(m);
      const b0 = this.n;
      for (const [px, py, pz] of f.k) {
        v.set(px, py, pz);
        if (m) v.applyMatrix4(m);
        this.P.push(cx + v.x, cy + v.y, cz + v.z);
        this.N.push(nm.x, nm.y, nm.z);
        this.C.push(Math.min(1, r * f.s), Math.min(1, g * f.s), Math.min(1, b * f.s));
        this.n++;
      }
      this.I.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
    }
  }
  // Dikey veya eğik silindir/koni parçası (rAlt, rUst, h, seg)
  silindir(cx, cy, cz, rAlt, rUst, h, seg, hex, THREE, rx = 0, ry = 0, rz = 0) {
    const [r, g, b] = this._rgb(hex, THREE);
    const m = (rx || ry || rz)
      ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      : null;
    const v = new THREE.Vector3(), nm = new THREE.Vector3();
    const h2 = h * 0.5;
    const ekle = (px, py, pz, nx, ny, nz, s) => {
      v.set(px, py, pz);
      nm.set(nx, ny, nz);
      if (m) { v.applyMatrix4(m); nm.transformDirection(m); }
      this.P.push(cx + v.x, cy + v.y, cz + v.z);
      this.N.push(nm.x, nm.y, nm.z);
      this.C.push(Math.min(1, r * s), Math.min(1, g * s), Math.min(1, b * s));
      return this.n++;
    };
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const nx = Math.cos(am), nz = Math.sin(am);
      const A = ekle(c0 * rAlt, -h2, s0 * rAlt, nx, 0, nz, 0.94);
      const B = ekle(c1 * rAlt, -h2, s1 * rAlt, nx, 0, nz, 0.94);
      const C = ekle(c1 * rUst, h2, s1 * rUst, nx, 0, nz, 1.02);
      const D = ekle(c0 * rUst, h2, s0 * rUst, nx, 0, nz, 1.02);
      this.I.push(A, C, B, A, D, C);
      if (rUst > 0.005) {
        const T0 = ekle(0, h2, 0, 0, 1, 0, 1.05);
        const T1 = ekle(c0 * rUst, h2, s0 * rUst, 0, 1, 0, 1.05);
        const T2 = ekle(c1 * rUst, h2, s1 * rUst, 0, 1, 0, 1.05);
        this.I.push(T0, T2, T1);
      }
      if (rAlt > 0.005) {
        const B0 = ekle(0, -h2, 0, 0, -1, 0, 0.8);
        const B1 = ekle(c0 * rAlt, -h2, s0 * rAlt, 0, -1, 0, 0.8);
        const B2 = ekle(c1 * rAlt, -h2, s1 * rAlt, 0, -1, 0, 0.8);
        this.I.push(B0, B1, B2);
      }
    }
  }
  bitir(THREE) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// -------- Modül düzeyinde önbellekli tür geometrileri ve tek ortak malzeme --------
const _onbellek = new WeakMap();

function kaynakAl(THREE) {
  let k = _onbellek.get(THREE);
  if (k) return k;

  const malzeme = new THREE.MeshLambertMaterial({ vertexColors: true });

  // 1) Akkaraman / Morkaraman koyun (+Z ileri, ayak tabanı Y=0)
  const koyunGeo = (() => {
    const G = new GeoTopla();
    // Kabarık yuvarlakça yün gövde (katmanlı polar/yün silueti)
    G.kutu(0, 0.66, 0.0, 0.46, 0.42, 0.80, '#f2ede2', THREE);
    G.kutu(0, 0.69, 0.02, 0.54, 0.30, 0.64, '#ebe4d5', THREE);
    G.kutu(0, 0.85, -0.02, 0.34, 0.12, 0.64, '#f6f2e8', THREE);
    G.kutu(0, 0.45, 0.0, 0.36, 0.08, 0.66, '#dfd6c4', THREE); // alt karın yuvarlatması
    // Akkaraman kalın yağlı kuyruk
    G.kutu(0, 0.58, -0.44, 0.24, 0.24, 0.16, '#e6decb', THREE, 0.22, 0, 0);
    // Doğal hafif öne eğik boyun, koyu yüz, burun ve sarkık kulaklar
    G.kutu(0, 0.72, 0.41, 0.23, 0.22, 0.22, '#ebe4d5', THREE, 0.42, 0, 0);
    G.kutu(0, 0.69, 0.56, 0.19, 0.19, 0.24, '#3d342d', THREE, 0.36, 0, 0);
    G.kutu(0, 0.62, 0.68, 0.12, 0.11, 0.11, '#4e443c', THREE, 0.2, 0, 0);
    G.kutu(-0.14, 0.74, 0.51, 0.11, 0.045, 0.075, '#38302a', THREE, 0, 0, -0.45);
    G.kutu(0.14, 0.74, 0.51, 0.11, 0.045, 0.075, '#38302a', THREE, 0, 0, 0.45);
    // 4 ince konik koyu bacak (yere sağlam basar)
    for (const sx of [-0.15, 0.15]) {
      for (const sz of [-0.27, 0.25]) {
        G.silindir(sx, 0.24, sz, 0.036, 0.052, 0.48, 5, '#3b332d', THREE);
      }
    }
    return G.bitir(THREE);
  })();

  // 2) Anadolu ineği (buzağı aynı geometrinin 0.60× ölçeği)
  const inekGeo = (() => {
    const G = new GeoTopla();
    // Ana gövde + yanlardan net görünen Anadolu alaca benek plakaları
    G.kutu(0, 1.12, 0.0, 0.64, 0.68, 1.54, '#ede8de', THREE);
    G.kutu(0, 1.22, 0.40, 0.67, 0.50, 0.54, '#3c3028', THREE); // omuz/yan beneği
    G.kutu(0, 1.16, -0.34, 0.67, 0.44, 0.50, '#44362c', THREE); // arka yan benek
    G.kutu(0, 1.46, 0.26, 0.44, 0.11, 0.56, '#e6dfd1', THREE); // cidago
    G.kutu(0, 0.78, 0.04, 0.52, 0.10, 1.28, '#ddd5c7', THREE); // karın altı
    // Meme ve kuyruk
    G.kutu(0, 0.70, -0.38, 0.28, 0.16, 0.30, '#e2b5aa', THREE);
    G.kutu(0, 0.88, -0.80, 0.055, 0.62, 0.055, '#d9d2c5', THREE, 0.12, 0, 0);
    G.kutu(0, 0.54, -0.84, 0.085, 0.14, 0.085, '#322a24', THREE);
    // Boyun, baş, geniş burun, kıvrık boynuzlar ve kulaklar
    G.kutu(0, 1.16, 0.84, 0.33, 0.42, 0.36, '#e7e1d4', THREE, 0.28, 0, 0);
    G.kutu(0, 1.16, 1.12, 0.32, 0.34, 0.38, '#3d322b', THREE, 0.32, 0, 0);
    G.kutu(0, 1.02, 1.32, 0.25, 0.19, 0.16, '#d6b2a2', THREE);
    G.kutu(-0.22, 1.36, 1.04, 0.16, 0.055, 0.055, '#e2d7be', THREE, 0, 0.25, 0.45);
    G.kutu(0.22, 1.36, 1.04, 0.16, 0.055, 0.055, '#e2d7be', THREE, 0, -0.25, -0.45);
    G.kutu(-0.22, 1.24, 1.00, 0.14, 0.065, 0.08, '#4a3d35', THREE, 0, 0, -0.2);
    G.kutu(0.22, 1.24, 1.00, 0.14, 0.065, 0.08, '#4a3d35', THREE, 0, 0, 0.2);
    // 4 güçlü bacak ve koyu toynak
    for (const sx of [-0.22, 0.22]) {
      for (const sz of [-0.55, 0.53]) {
        G.silindir(sx, 0.43, sz, 0.058, 0.078, 0.72, 6, '#e5dfd2', THREE);
        G.kutu(sx, 0.06, sz + 0.01, 0.13, 0.12, 0.14, '#2b2521', THREE);
      }
    }
    return G.bitir(THREE);
  })();

  // 3) Köy tavuğu ve horozu (horoz 1.28× ölçek + bakır-kızıl renk)
  const tavukGeo = (() => {
    const G = new GeoTopla();
    G.kutu(0, 0.27, 0.0, 0.22, 0.20, 0.30, '#f0e7d8', THREE);
    G.kutu(0, 0.34, -0.18, 0.12, 0.18, 0.14, '#d9cab2', THREE, -0.45, 0, 0); // dik kuyruk
    G.kutu(0, 0.40, 0.14, 0.11, 0.16, 0.12, '#efe5d4', THREE, -0.15, 0, 0); // boyun
    G.kutu(0, 0.49, 0.18, 0.11, 0.10, 0.12, '#f2e8d8', THREE); // baş
    G.kutu(0, 0.56, 0.18, 0.035, 0.07, 0.09, '#cf241c', THREE); // kırmızı ibik
    G.kutu(0, 0.44, 0.22, 0.035, 0.045, 0.04, '#cf241c', THREE); // sakal
    G.kutu(0, 0.48, 0.26, 0.045, 0.04, 0.07, '#e69b28', THREE); // gaga
    for (const sx of [-0.055, 0.055]) {
      G.kutu(sx, 0.09, 0.0, 0.032, 0.18, 0.032, '#d88c24', THREE);
      G.kutu(sx, 0.012, 0.03, 0.055, 0.022, 0.08, '#d88c24', THREE);
    }
    return G.bitir(THREE);
  })();

  // 4) Anadolu eşeği (binek.js oranları + kilim heybe ve yük)
  const esekGeo = (() => {
    const G = new GeoTopla();
    // Gövde, açık karın, koyu sırt çizgisi
    G.kutu(0, 0.96, 0.0, 0.44, 0.48, 1.16, '#8c7f73', THREE);
    G.kutu(0, 0.74, 0.0, 0.36, 0.12, 0.94, '#cec5b8', THREE);
    G.kutu(0, 1.21, 0.0, 0.09, 0.04, 1.06, '#483f38', THREE);
    // Boyun, yele, baş, açık burun, uzun dik eşek kulakları
    G.kutu(0, 1.18, 0.62, 0.23, 0.46, 0.28, '#8a7d71', THREE, 0.45, 0, 0);
    G.kutu(0, 1.24, 0.50, 0.07, 0.38, 0.10, '#3e3630', THREE, 0.45, 0, 0);
    G.kutu(0, 1.38, 0.88, 0.22, 0.24, 0.42, '#8b7e72', THREE, 0.32, 0, 0);
    G.kutu(0, 1.30, 1.08, 0.18, 0.17, 0.16, '#d6cec2', THREE, 0.2, 0, 0);
    G.kutu(-0.08, 1.62, 0.74, 0.06, 0.34, 0.08, '#7a6d62', THREE, -0.18, 0, 0.16);
    G.kutu(0.08, 1.62, 0.74, 0.06, 0.34, 0.08, '#7a6d62', THREE, -0.18, 0, -0.16);
    // Kuyruk
    G.kutu(0, 0.82, -0.62, 0.06, 0.46, 0.06, '#6e6359', THREE, 0.14, 0, 0);
    G.kutu(0, 0.56, -0.66, 0.08, 0.13, 0.08, '#38302a', THREE);
    // Doğu Anadolu kilim heybe + çuval yükü
    G.kutu(0, 1.23, -0.02, 0.52, 0.10, 0.52, '#a8342a', THREE);
    G.kutu(-0.29, 0.98, -0.02, 0.15, 0.42, 0.42, '#a8342a', THREE);
    G.kutu(0.29, 0.98, -0.02, 0.15, 0.42, 0.42, '#a8342a', THREE);
    G.kutu(-0.37, 0.98, -0.02, 0.03, 0.12, 0.38, '#d9a441', THREE);
    G.kutu(0.37, 0.98, -0.02, 0.03, 0.12, 0.38, '#d9a441', THREE);
    G.kutu(-0.37, 0.84, -0.02, 0.03, 0.08, 0.38, '#2d4f6e', THREE);
    G.kutu(0.37, 0.84, -0.02, 0.03, 0.08, 0.38, '#2d4f6e', THREE);
    G.kutu(0, 1.35, -0.04, 0.38, 0.22, 0.46, '#c7b58c', THREE); // üst çuval
    // 4 bacak + toynak
    for (const sx of [-0.15, 0.15]) {
      for (const sz of [-0.42, 0.40]) {
        G.kutu(sx, 0.40, sz, 0.095, 0.72, 0.095, '#86796d', THREE);
        G.kutu(sx, 0.05, sz + 0.01, 0.105, 0.10, 0.11, '#2f2924', THREE);
      }
    }
    return G.bitir(THREE);
  })();

  // 5) Kangal çoban köpeği (krem-açık boz gövde, siyah maske & kulaklar, kıvrık kuyruk)
  const kopekGeo = (() => {
    const G = new GeoTopla();
    G.kutu(0, 0.62, 0.0, 0.34, 0.38, 0.88, '#d8c5a3', THREE);
    G.kutu(0, 0.66, 0.28, 0.38, 0.42, 0.36, '#dfd0b2', THREE); // geniş göğüs
    // Boyun, Kangal kafası, siyah maske ve sarkık siyah kulaklar
    G.kutu(0, 0.82, 0.46, 0.24, 0.28, 0.24, '#d9c6a4', THREE, 0.35, 0, 0);
    G.kutu(0, 0.90, 0.64, 0.23, 0.22, 0.24, '#cbb692', THREE);
    G.kutu(0, 0.86, 0.80, 0.14, 0.13, 0.16, '#282320', THREE); // siyah maske
    G.kutu(-0.14, 0.90, 0.62, 0.06, 0.14, 0.10, '#26211e', THREE, 0, 0, 0.22);
    G.kutu(0.14, 0.90, 0.62, 0.06, 0.14, 0.10, '#26211e', THREE, 0, 0, -0.22);
    // Kıvrık Kangal kuyruğu (yukarı dönük yay)
    G.kutu(0, 0.84, -0.48, 0.09, 0.30, 0.10, '#d2be9a', THREE, -0.55, 0, 0);
    G.kutu(0, 0.98, -0.44, 0.08, 0.20, 0.10, '#443b34', THREE, 0.65, 0, 0);
    // 4 güçlü bacak
    for (const sx of [-0.12, 0.12]) {
      for (const sz of [-0.32, 0.32]) {
        G.kutu(sx, 0.26, sz, 0.09, 0.52, 0.09, '#d1be9c', THREE);
      }
    }
    return G.bitir(THREE);
  })();

  // 6) Köy kazı (uzun ince boyunlu beyaz-gri Anadolu kazı, turuncu gaga ve ayak)
  const kazGeo = (() => {
    const G = new GeoTopla();
    G.kutu(0, 0.32, -0.02, 0.26, 0.22, 0.44, '#f2f0ea', THREE);
    G.kutu(0, 0.36, -0.26, 0.16, 0.12, 0.14, '#e2dfd7', THREE, -0.25, 0, 0);
    G.kutu(0, 0.56, 0.18, 0.09, 0.36, 0.09, '#f4f2ec', THREE, 0.16, 0, 0); // uzun boyun
    G.kutu(0, 0.74, 0.23, 0.11, 0.10, 0.14, '#f4f2ec', THREE);
    G.kutu(0, 0.72, 0.33, 0.065, 0.055, 0.10, '#e37e24', THREE); // turuncu gaga
    for (const sx of [-0.07, 0.07]) {
      G.kutu(sx, 0.11, -0.02, 0.036, 0.22, 0.036, '#df7b22', THREE);
      G.kutu(sx, 0.015, 0.02, 0.08, 0.025, 0.10, '#df7b22', THREE);
    }
    return G.bitir(THREE);
  })();

  // 7) Çoban (keçe yelek/kepenek tonu, kasket, elinde uzun ahşap çoban sopası)
  const cobanGeo = (() => {
    const G = new GeoTopla();
    // Çizme ve koyu pantolon
    for (const sx of [-0.11, 0.11]) {
      G.kutu(sx, 0.12, 0.02, 0.11, 0.24, 0.18, '#342c26', THREE);
      G.kutu(sx, 0.52, 0, 0.14, 0.60, 0.16, '#43464b', THREE);
    }
    // Keçe çoban yeleği / paltosu
    G.kutu(0, 1.10, 0, 0.44, 0.62, 0.26, '#c4b49a', THREE);
    G.kutu(0, 1.12, 0.03, 0.36, 0.54, 0.24, '#7d6952', THREE); // iç yelek
    // Kollar (sağ el sopayı tutar)
    G.kutu(-0.28, 1.06, 0.04, 0.12, 0.50, 0.13, '#b8a88e', THREE, -0.15, 0, 0.08);
    G.kutu(0.28, 1.12, 0.16, 0.12, 0.46, 0.13, '#b8a88e', THREE, -0.68, 0, -0.05);
    // Baş, ten ve kasket
    G.kutu(0, 1.54, 0.01, 0.22, 0.24, 0.22, '#dfb595', THREE);
    G.kutu(0, 1.67, 0.02, 0.24, 0.08, 0.26, '#49443e', THREE);
    G.kutu(0, 1.64, 0.15, 0.20, 0.03, 0.10, '#3a3632', THREE);
    // Uzun ahşap çoban sopası (sağ elde, Y=0..1.92)
    G.silindir(0.32, 0.96, 0.26, 0.022, 0.026, 1.92, 6, '#6e4e32', THREE, 0.04, 0, 0);
    G.kutu(0.32, 1.92, 0.32, 0.045, 0.05, 0.14, '#5e4128', THREE); // kanca ucu
    return G.bitir(THREE);
  })();

  // 8) Köy kadını (yazma başörtüsü, uzun etek/şalvar, önde çalışan kollar — çeşme ve tezek için)
  const kadinGeo = (() => {
    const G = new GeoTopla();
    // Uzun etek ve ayakkabılar
    G.kutu(-0.09, 0.07, 0.02, 0.10, 0.14, 0.16, '#362e29', THREE);
    G.kutu(0.09, 0.07, 0.02, 0.10, 0.14, 0.16, '#362e29', THREE);
    G.silindir(0, 0.48, 0, 0.26, 0.18, 0.72, 7, '#8e3844', THREE); // bordo/al etek
    G.kutu(0, 1.06, 0, 0.36, 0.50, 0.22, '#3b6878', THREE); // hırka/yelek
    // Öne uzanan eller (su doldurma / tezek kalıplama pozu)
    G.kutu(-0.23, 1.02, 0.12, 0.10, 0.42, 0.11, '#3b6878', THREE, -0.52, 0, 0.1);
    G.kutu(0.23, 1.02, 0.12, 0.10, 0.42, 0.11, '#3b6878', THREE, -0.52, 0, -0.1);
    // Yüz + beyaz/krem başörtüsü (yazma)
    G.kutu(0, 1.44, 0.02, 0.19, 0.21, 0.19, '#e0b89a', THREE);
    G.kutu(0, 1.48, -0.02, 0.24, 0.24, 0.24, '#f0e7d6', THREE);
    G.kutu(0, 1.32, -0.08, 0.26, 0.22, 0.12, '#eae0cc', THREE); // omuza inen eşarp
    return G.bitir(THREE);
  })();

  // 9) Yol kenarında oturan köy yaşlısı (alçak taş blok + oturan figür + yelek + kasket)
  const yasliGeo = (() => {
    const G = new GeoTopla();
    // Oturulan kuru taş blok
    G.kutu(0, 0.22, -0.06, 0.56, 0.44, 0.42, '#968a78', THREE);
    // Oturan bacaklar (uyluk ileri + baldır aşağı)
    for (const sx of [-0.12, 0.12]) {
      G.kutu(sx, 0.48, 0.16, 0.14, 0.14, 0.42, '#41444a', THREE);
      G.kutu(sx, 0.24, 0.34, 0.13, 0.44, 0.14, '#3c3f45', THREE);
      G.kutu(sx, 0.06, 0.40, 0.11, 0.12, 0.18, '#2d2723', THREE);
    }
    // Gövde (koyu ceket/yelek, hafif öne eğik)
    G.kutu(0, 0.80, -0.04, 0.42, 0.56, 0.25, '#59524a', THREE, 0.08, 0, 0);
    // Dizde dinlenen kollar
    G.kutu(-0.25, 0.72, 0.12, 0.11, 0.38, 0.12, '#625a52', THREE, -0.75, 0, 0.12);
    G.kutu(0.25, 0.72, 0.12, 0.11, 0.38, 0.12, '#625a52', THREE, -0.75, 0, -0.12);
    // Baş, ak sakal, kasket
    G.kutu(0, 1.20, 0.0, 0.21, 0.23, 0.21, '#dcb394', THREE);
    G.kutu(0, 1.11, 0.08, 0.15, 0.09, 0.09, '#d9d5cc', THREE); // kır sakal
    G.kutu(0, 1.32, 0.01, 0.23, 0.07, 0.25, '#423f3b', THREE);
    G.kutu(0, 1.30, 0.14, 0.19, 0.025, 0.09, '#35322e', THREE);
    return G.bitir(THREE);
  })();

  // 10) Top oynayan köy çocuğu (canlı kazak, koşu/oyun pozu, ~1.28 m)
  const cocukGeo = (() => {
    const G = new GeoTopla();
    G.kutu(-0.09, 0.30, 0.04, 0.11, 0.52, 0.12, '#3a4659', THREE, -0.18, 0, 0);
    G.kutu(0.09, 0.30, -0.04, 0.11, 0.52, 0.12, '#3a4659', THREE, 0.18, 0, 0);
    G.kutu(-0.09, 0.05, 0.08, 0.10, 0.10, 0.15, '#2b2826', THREE);
    G.kutu(0.09, 0.05, -0.06, 0.10, 0.10, 0.15, '#2b2826', THREE);
    G.kutu(0, 0.78, 0, 0.32, 0.44, 0.20, '#d9483b', THREE); // kazak
    G.kutu(-0.21, 0.76, -0.04, 0.09, 0.36, 0.10, '#d9483b', THREE, 0.35, 0, 0.12);
    G.kutu(0.21, 0.76, 0.06, 0.09, 0.36, 0.10, '#d9483b', THREE, -0.35, 0, -0.12);
    G.kutu(0, 1.12, 0, 0.19, 0.20, 0.19, '#e2ba9b', THREE);
    G.kutu(0, 1.22, -0.01, 0.20, 0.07, 0.20, '#30261f', THREE); // saç
    return G.bitir(THREE);
  })();

  // 11) Çeşme su bidonu ve testi
  const bidonGeo = (() => {
    const G = new GeoTopla();
    G.kutu(-0.14, 0.24, 0, 0.24, 0.46, 0.20, '#2a6cb0', THREE); // mavi su bidonu
    G.kutu(-0.14, 0.50, 0, 0.07, 0.08, 0.07, '#f0f0f0', THREE);
    G.silindir(0.20, 0.20, 0.06, 0.11, 0.09, 0.38, 7, '#b56d44', THREE); // toprak testi
    G.silindir(0.20, 0.42, 0.06, 0.05, 0.07, 0.10, 7, '#b56d44', THREE);
    return G.bitir(THREE);
  })();

  // 12) Taze tezek kalıpları / istifi (tezek yapan köylünün önünde)
  const tezekGeo = (() => {
    const G = new GeoTopla();
    G.silindir(0, 0.10, 0, 0.42, 0.38, 0.18, 7, '#4c3a29', THREE);
    G.silindir(0.03, 0.26, -0.02, 0.34, 0.28, 0.16, 7, '#5c4632', THREE);
    G.silindir(-0.02, 0.40, 0.02, 0.24, 0.16, 0.14, 7, '#473626', THREE);
    // Yere kurumaya dizilmiş yassı tezek kekleri
    G.silindir(0.54, 0.04, 0.14, 0.16, 0.15, 0.07, 6, '#584430', THREE);
    G.silindir(0.46, 0.04, -0.22, 0.15, 0.14, 0.07, 6, '#4d3a28', THREE);
    return G.bitir(THREE);
  })();

  // 13) Siyah-beyaz futbol topu (çocukların sahadaki topu)
  const topGeo = (() => {
    const G = new GeoTopla();
    G.kutu(0, 0.15, 0, 0.26, 0.26, 0.26, '#f4f4f0', THREE);
    G.kutu(0, 0.15, 0, 0.275, 0.12, 0.12, '#222428', THREE);
    G.kutu(0, 0.15, 0, 0.12, 0.275, 0.12, '#222428', THREE);
    G.kutu(0, 0.15, 0, 0.12, 0.12, 0.275, '#222428', THREE);
    return G.bitir(THREE);
  })();

  k = {
    malzeme,
    koyunGeo, inekGeo, tavukGeo, esekGeo,
    kopekGeo, kazGeo, cobanGeo, kadinGeo, yasliGeo, cocukGeo,
    bidonGeo, tezekGeo, topGeo,
  };
  _onbellek.set(THREE, k);
  return k;
}

// Modül düzeyinde gece ve ses paylaşımı
let _hariciGece = null;
let _ortakSes = null;
export function koyHayatiGeceAyarla(gece) {
  _hariciGece = Number.isFinite(gece) ? Math.max(0, Math.min(1, gece)) : null;
}

function sesAl(secSes) {
  if (secSes) return secSes;
  if (_ortakSes) return _ortakSes;
  if (typeof window === 'undefined') return null;
  try { _ortakSes = hayvanSesiKur(null); } catch { _ortakSes = null; }
  return _ortakSes;
}

// Canlı saat bilgisini oku (önce verilen saatAl, sonra #saatGosterge / URL)
function saatOku(saatAl) {
  if (typeof saatAl === 'function') {
    const s = saatAl();
    if (Number.isFinite(s)) return s;
  }
  if (typeof window !== 'undefined') {
    if (Number.isFinite(window.__oyun?.saat)) return window.__oyun.saat;
    const el = document.getElementById?.('saatGosterge');
    const txt = el?.textContent?.trim();
    if (txt && txt.includes(':')) {
      const [sa, dk] = txt.split(':').map(Number);
      if (Number.isFinite(sa) && Number.isFinite(dk)) return sa + dk / 60;
    }
    try {
      const qs = new URLSearchParams(window.location.search).get('saat');
      if (qs !== null && qs !== '') {
        const n = Number(qs);
        if (Number.isFinite(n)) return n;
      }
    } catch {}
  }
  return 14.0;
}

// ---------------- Ana kurucu ----------------
export function koyHayatiKur(koy, zemin, THREE, sec = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mobil = !!sec.mobil;
  const yolMu = typeof sec.yolMu === 'function' ? sec.yolMu : () => false;
  const binaMi = typeof sec.binaMi === 'function' ? sec.binaMi : () => false;
  const saatAl = sec.saatAl ?? null;

  const K = kaynakAl(THREE);
  const kx = koy.x ?? 0, kz = koy.z ?? 0;
  const binalar = Array.isArray(koy.binalar) ? koy.binalar : [];
  const cesmeler = Array.isArray(koy.cesme) ? koy.cesme : [];
  const mezarliklar = Array.isArray(koy.mezarlik) ? koy.mezarlik : [];
  const sahalar = Array.isArray(koy.saha) ? koy.saha : [];
  const yollar = Array.isArray(koy.yollar) ? koy.yollar : [];

  const yer = (x, z) => {
    const y = zemin?.y ? zemin.y(x, z) : 0;
    return Number.isFinite(y) ? y : 0;
  };
  const camurMu = (x, z) => {
    if (zemin?.zeminTuru && zemin.zeminTuru(x, z) === 'camur') return true;
    if (zemin?.camur && zemin.camur(x, z) > 0.14) return true;
    return false;
  };
  const mezarliktaMi = (x, z) => {
    for (const m of mezarliklar) {
      if (m.length >= 3 && icindeCokgen(x, z, m)) return true;
    }
    return false;
  };
  const dikMi = (x, z, maxEgim = 0.42) => {
    const dx = Math.abs(yer(x + 2, z) - yer(x - 2, z)) * 0.25;
    const dz = Math.abs(yer(x, z + 2) - yer(x, z - 2)) * 0.25;
    return dx > maxEgim || dz > maxEgim;
  };
  // Yol, bina, çamur, mezarlık ve dik eğimden arınmış güvenli konum testi
  const uygunMu = (x, z, r = 1.0, maxEgim = 0.42) => {
    if (yolMu(x, z) || binaMi(x, z) || camurMu(x, z) || mezarliktaMi(x, z)) return false;
    if (dikMi(x, z, maxEgim)) return false;
    if (r > 0.75) {
      if (yolMu(x + r, z) || yolMu(x - r, z) || yolMu(x, z + r) || yolMu(x, z - r)) return false;
      if (binaMi(x + r, z) || binaMi(x - r, z) || binaMi(x, z + r) || binaMi(x, z - r)) return false;
      if (camurMu(x + r, z) || camurMu(x - r, z) || camurMu(x, z + r) || camurMu(x, z - r)) return false;
    }
    return true;
  };

  // Köy binalarını hızlıca özetle (en çok ~120 örnekleyerek ≤ 1 ms tut)
  const evler = [], ahirlar = [];
  const adimB = Math.max(1, Math.floor(binalar.length / 120));
  const mesafeler = [];
  for (let i = 0; i < binalar.length; i++) {
    const b = binalar[i], p = b?.taban;
    if (!p || p.length < 3) continue;
    const d0 = Math.hypot(p[0][0] - kx, p[0][1] - kz);
    mesafeler.push(d0);
    if (i % adimB !== 0 && b.tur !== 'ahir') continue;
    let cx = 0, cz = 0;
    for (const q of p) { cx += q[0]; cz += q[1]; }
    cx /= p.length; cz /= p.length;
    let rMax = 3;
    for (const q of p) rMax = Math.max(rMax, Math.hypot(q[0] - cx, q[1] - cz));
    const o = { cx, cz, r: Math.min(rMax, 18), d: Math.hypot(cx - kx, cz - kz), tur: b.tur };
    if (b.tur === 'ahir') ahirlar.push(o);
    else if (b.tur !== 'cami' && b.tur !== 'okul') evler.push(o);
  }
  mesafeler.sort((a, b) => a - b);
  const r50 = mesafeler.length ? mesafeler[Math.floor(mesafeler.length * 0.5)] : 45;
  const r88 = mesafeler.length ? mesafeler[Math.floor(mesafeler.length * 0.88)] : 75;
  // Büyük köylerde (Karabulak vb.) hem merkez/orta kuşakta hem dış yamaçta yaşam olsun
  const rSuru = Math.max(38, Math.min(260, r88 > 240 ? r50 * 0.72 : r88 + 26));

  // Örneklenmiş köy içi yol noktaları (yaşlılar ve çeşme yönelimi için)
  const yolNoktalari = [];
  for (const yl of yollar) {
    if (!Array.isArray(yl)) continue;
    for (let i = 0; i < yl.length; i += 2) {
      const [px, pz] = yl[i];
      if (Math.hypot(px - kx, pz - kz) < Math.max(220, r88 + 40)) {
        const b = yl[Math.min(yl.length - 1, i + 1)];
        const tx = b[0] - px, tz = b[1] - pz, L = Math.hypot(tx, tz) || 1;
        yolNoktalari.push({ x: px, z: pz, tx: tx / L, tz: tz / L });
        if (yolNoktalari.length >= 90) break;
      }
    }
    if (yolNoktalari.length >= 90) break;
  }

  // Konum çakışma listesi (küçük, ~90 kayıt)
  const dolu = [];
  const bosMu = (x, z, minD = 1.1) => {
    const m2 = minD * minD;
    for (let i = 0; i < dolu.length; i++) {
      const dx = dolu[i][0] - x, dz = dolu[i][1] - z;
      if (dx * dx + dz * dz < m2) return false;
    }
    return true;
  };
  const yerles = (x, z) => { dolu.push([x, z]); };

  // Yakındaki boş bir noktayı spiral taramayla bul
  function yakinBosBul(ox, oz, rMin, rMax, rKoruma = 1.0, maxEgim = 0.42, tohum = 1, minAra = 1.1) {
    const faz = H(ox, oz, tohum) * Math.PI * 2;
    for (let adim = 0; adim < 18; adim++) {
      const t = adim / 17;
      const r = rMin + (rMax - rMin) * t;
      const a = faz + adim * 2.39996; // altın açı
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (bosMu(x, z, minAra) && uygunMu(x, z, rKoruma, maxEgim)) return [x, z];
    }
    return null;
  }

  // ---------------- 1) KOYUN SÜRÜSÜ + ÇOBAN + KANGAL KÖPEKLERİ ----------------
  // Masaüstü: 24–54 koyun (bina sayısına göre), telefon: yarısı (12–27)
  const buyukKoy = binalar.length >= 120;
  const bazKoyun = Math.min(54, Math.max(22, Math.round(22 + Math.sqrt(Math.max(1, binalar.length)) * 1.6)));
  const koyunHedef = mobil ? Math.max(11, Math.round(bazKoyun * 0.5)) : bazKoyun;
  const suruSayisi = (buyukKoy && !mobil) ? 2 : 1;

  const suruler = [];
  const koyunlar = [];
  const cobanlar = [];
  const kopekler = [];

  for (let sIdx = 0; sIdx < suruSayisi; sIdx++) {
    let sx = null, sz = null;
    const temelAci = H(kx, kz, 11 + sIdx * 17) * Math.PI * 2 + sIdx * Math.PI;
    const radAday = sIdx === 0
      ? [rSuru, rSuru + 24, rSuru - 22, rSuru + 52, 48, 85, 130]
      : [Math.min(340, r88 * 0.65), Math.min(300, r50 * 0.9), 150, 190];
    outer: for (const rr of radAday) {
      if (rr < 18) continue;
      for (let i = 0; i < 16; i++) {
        const a = temelAci + (i / 16) * Math.PI * 2;
        const cx = kx + Math.cos(a) * rr, cz = kz + Math.sin(a) * rr;
        // Sürü merası: geniş 5 m çaplı temiz otlak yamaç
        if (uygunMu(cx, cz, 3.8, 0.36) && uygunMu(cx + 5, cz, 2.0, 0.38) && uygunMu(cx - 5, cz, 2.0, 0.38)) {
          sx = cx; sz = cz; break outer;
        }
      }
    }
    if (sx === null) {
      const fb = yakinBosBul(kx, kz, 18, 120, 1.8, 0.46, 13 + sIdx, 2.0);
      if (fb) { sx = fb[0]; sz = fb[1]; }
    }
    if (sx === null) continue;

    const adet = sIdx === 0
      ? Math.ceil(koyunHedef / suruSayisi)
      : koyunHedef - Math.ceil(koyunHedef / suruSayisi);
    const suru = {
      ox: sx, oz: sz, x: sx, z: sz,
      yon: H(sx, sz, 21) * Math.PI * 2,
      faz: H(sx, sz, 22) * 10,
      sesSayac: 2.5 + H(sx, sz, 23) * 4,
      canSayac: 1.5 + H(sx, sz, 24) * 3,
    };
    suruler.push(suru);

    for (let i = 0; i < adet; i++) {
      const a = i * 2.39996 + H(sx, sz, 30 + i) * 0.5;
      const r = 1.6 + Math.sqrt((i + 0.5) / adet) * (6.5 + Math.min(8, adet * 0.18));
      let x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
      if (!uygunMu(x, z, 0.7, 0.44)) {
        const alt = yakinBosBul(sx, sz, 1.0, 14, 0.7, 0.44, 40 + i, 0.85);
        if (!alt) continue;
        x = alt[0]; z = alt[1];
      }
      yerles(x, z);
      const rKuzu = H(x, z, 41);
      const rRenk = H(z, x, 42);
      const olcek = rKuzu < 0.14 ? (0.64 + rKuzu * 0.6) : (0.88 + rKuzu * 0.24);
      // Akkaraman krem, bej ve arada Morkaraman koyu kahve/siyah koyun
      const renk = rRenk < 0.62 ? 0xffffff : rRenk < 0.84 ? 0xebe0cc : rRenk < 0.94 ? 0x9b8068 : 0x5c5047;
      koyunlar.push({
        suru, x, z, y: yer(x, z),
        offX: x - sx, offZ: z - sz,
        yon: H(x, z, 43) * Math.PI * 2,
        hedefYon: H(z, x, 44) * Math.PI * 2,
        olcek, renk,
        faz: H(x, z, 45) * Math.PI * 2,
        hiz: 0.22 + H(x, z, 46) * 0.25,
        otlama: H(x, z, 47) < 0.65,
        durumSure: 2 + H(x, z, 48) * 6,
      });
    }

    // Çoban (sürünün kenarında, sopasıyla)
    const cobYer = yakinBosBul(sx + 6, sz + 4, 2.5, 14, 0.8, 0.44, 51 + sIdx, 1.5);
    if (cobYer) {
      yerles(cobYer[0], cobYer[1]);
      cobanlar.push({
        suru, x: cobYer[0], z: cobYer[1], ox: cobYer[0], oz: cobYer[1],
        y: yer(cobYer[0], cobYer[1]),
        yon: Math.atan2(sx - cobYer[0], sz - cobYer[1]),
        faz: H(cobYer[0], cobYer[1], 52) * 6.28,
      });
    }

    // 1–2 Kangal çoban köpeği (sürüyü bekler; oyuncu yaklaşınca havlar)
    const kopekSay = mobil ? 1 : (sIdx === 0 ? 2 : 1);
    for (let dk = 0; dk < kopekSay; dk++) {
      const a = temelAci + (dk === 0 ? 0.9 : -1.4);
      const kpYer = yakinBosBul(sx + Math.cos(a) * 8, sz + Math.sin(a) * 8, 1.5, 13, 0.8, 0.44, 60 + sIdx * 5 + dk, 1.6);
      if (!kpYer) continue;
      yerles(kpYer[0], kpYer[1]);
      kopekler.push({
        suru,
        ox: kpYer[0], oz: kpYer[1],
        x: kpYer[0], z: kpYer[1], y: yer(kpYer[0], kpYer[1]),
        yon: H(kpYer[0], kpYer[1], 61) * Math.PI * 2,
        olcek: 0.96 + H(kpYer[0], kpYer[1], 62) * 0.14,
        faz: H(kpYer[0], kpYer[1], 63) * 6.28,
        havlaBekle: 0,
        havlaAn: 0,
      });
    }
  }

  // ---------------- 2) İNEKLER VE BUZAĞILAR ----------------
  const inekHedef = mobil ? 3 : Math.min(8, Math.max(4, Math.round(3 + binalar.length * 0.015)));
  const inekler = [];
  const inekAdaylari = [...ahirlar, ...evler.filter((e) => e.d > r50 * 0.45)].slice(0, 40);
  const inekRenkleri = [0xffffff, 0xf2e8dc, 0xd9a77e, 0xa86446, 0xede5d8];

  for (let i = 0; i < inekAdaylari.length && inekler.length < inekHedef; i++) {
    const e = inekAdaylari[(i * 7 + Math.floor(H(kx, kz, 71) * 11)) % inekAdaylari.length];
    const yerIn = yakinBosBul(e.cx, e.cz, e.r + 3.0, e.r + 14, 1.35, 0.36, 72 + i, 2.5);
    if (!yerIn) continue;
    yerles(yerIn[0], yerIn[1]);
    const anneRenk = inekRenkleri[Math.floor(H(yerIn[0], yerIn[1], 73) * inekRenkleri.length)];
    inekler.push({
      ox: yerIn[0], oz: yerIn[1], x: yerIn[0], z: yerIn[1], y: yer(yerIn[0], yerIn[1]),
      yon: H(yerIn[0], yerIn[1], 74) * Math.PI * 2,
      olcek: 0.96 + H(yerIn[0], yerIn[1], 75) * 0.14,
      renk: anneRenk,
      buzagi: false,
      faz: H(yerIn[0], yerIn[1], 76) * 6.28,
      otlama: H(yerIn[0], yerIn[1], 77) < 0.7,
      durumSure: 3 + H(yerIn[0], yerIn[1], 78) * 6,
    });
    // İneklerin yaklaşık yarısının yanında buzağısı olsun
    if (inekler.length < inekHedef && H(yerIn[0], yerIn[1], 79) < 0.58) {
      const bz = yakinBosBul(yerIn[0], yerIn[1], 1.7, 3.2, 0.85, 0.38, 80 + i, 1.3);
      if (bz) {
        yerles(bz[0], bz[1]);
        inekler.push({
          ox: bz[0], oz: bz[1], x: bz[0], z: bz[1], y: yer(bz[0], bz[1]),
          yon: Math.atan2(yerIn[0] - bz[0], yerIn[1] - bz[1]),
          olcek: 0.58 + H(bz[0], bz[1], 81) * 0.08,
          renk: anneRenk,
          buzagi: true,
          faz: H(bz[0], bz[1], 82) * 6.28,
          otlama: true,
          durumSure: 2 + H(bz[0], bz[1], 83) * 5,
        });
      }
    }
  }
  // Ev yoksa köy kenarına birkaç inek ekle
  while (inekler.length < Math.min(inekHedef, 3)) {
    const fb = yakinBosBul(kx, kz, 22, 95, 1.35, 0.38, 85 + inekler.length, 2.5);
    if (!fb) break;
    yerles(fb[0], fb[1]);
    inekler.push({
      ox: fb[0], oz: fb[1], x: fb[0], z: fb[1], y: yer(fb[0], fb[1]),
      yon: H(fb[0], fb[1], 86) * 6.28, olcek: 1.0, renk: 0xffffff, buzagi: false,
      faz: H(fb[0], fb[1], 87) * 6.28, otlama: true, durumSure: 4,
    });
  }

  // ---------------- 3) AVLU TAVUKLARI, HOROZ VE KAZLAR ----------------
  const tavukHedef = mobil ? 8 : Math.min(20, Math.max(10, Math.round(10 + binalar.length * 0.02)));
  const kazHedef = mobil ? 2 : 5;
  const tavuklar = [];
  const kazlar = [];
  const avluMerkezleri = [];

  // Evlerin avlularından 4–6 güneşli kümes noktası seç (bir kısmı köy merkezine yakın)
  const siraliEv = evler.slice().sort((a, b) => a.d - b.d);
  for (let i = 0; i < siraliEv.length && avluMerkezleri.length < 6; i += Math.max(1, Math.floor(siraliEv.length / 9))) {
    const e = siraliEv[i];
    const p = yakinBosBul(e.cx, e.cz, e.r + 1.8, e.r + 7.5, 0.75, 0.38, 91 + i, 1.6);
    if (p) avluMerkezleri.push(p);
  }
  if (!avluMerkezleri.length) {
    const fb = yakinBosBul(kx, kz, 8, 55, 0.8, 0.4, 92, 1.5);
    if (fb) avluMerkezleri.push(fb);
  }

  const tavukRenkleri = [0xffffff, 0xd8a870, 0xb87648, 0x8f5b38, 0xefe3c8, 0x625248];
  for (let i = 0; i < tavukHedef && avluMerkezleri.length; i++) {
    const avlu = avluMerkezleri[i % avluMerkezleri.length];
    const p = yakinBosBul(avlu[0], avlu[1], 0.5, 4.8, 0.45, 0.42, 100 + i, 0.6);
    if (!p) continue;
    yerles(p[0], p[1]);
    const horoz = i === 0 || (!mobil && i === Math.floor(tavukHedef / 2));
    tavuklar.push({
      ox: p[0], oz: p[1], x: p[0], z: p[1], y: yer(p[0], p[1]),
      yon: H(p[0], p[1], 101) * 6.28,
      horoz,
      olcek: horoz ? 1.28 : (0.88 + H(p[0], p[1], 102) * 0.20),
      renk: horoz ? 0xd96636 : tavukRenkleri[Math.floor(H(p[0], p[1], 103) * tavukRenkleri.length)],
      faz: H(p[0], p[1], 104) * 6.28,
      sekmeFaz: H(p[0], p[1], 105) * 6.28,
      gagalama: H(p[0], p[1], 106) < 0.45,
      durumSure: 1.0 + H(p[0], p[1], 107) * 2.5,
    });
  }

  for (let i = 0; i < kazHedef && avluMerkezleri.length; i++) {
    const avlu = avluMerkezleri[(i + 1) % avluMerkezleri.length];
    const p = yakinBosBul(avlu[0], avlu[1], 0.8, 5.5, 0.5, 0.4, 110 + i, 0.75);
    if (!p) continue;
    yerles(p[0], p[1]);
    kazlar.push({
      ox: p[0], oz: p[1], x: p[0], z: p[1], y: yer(p[0], p[1]),
      yon: H(p[0], p[1], 111) * 6.28,
      olcek: 0.94 + H(p[0], p[1], 112) * 0.14,
      renk: H(p[0], p[1], 113) < 0.7 ? 0xffffff : 0xd6d2ca,
      faz: H(p[0], p[1], 114) * 6.28,
    });
  }

  // ---------------- 4) YÜKLÜ / BAĞLI EŞEKLER ----------------
  const esekHedef = mobil ? 1 : Math.min(3, Math.max(2, Math.floor(binalar.length / 80) + 1));
  const esekler = [];
  const esekAday = [...ahirlar, ...siraliEv].slice(0, 30);
  for (let i = 0; i < esekAday.length && esekler.length < esekHedef; i++) {
    const e = esekAday[(i * 5 + 2) % esekAday.length];
    const p = yakinBosBul(e.cx, e.cz, e.r + 2.0, e.r + 8.5, 1.1, 0.36, 120 + i, 2.0);
    if (!p) continue;
    yerles(p[0], p[1]);
    esekler.push({
      x: p[0], z: p[1], y: yer(p[0], p[1]),
      yon: H(p[0], p[1], 121) * 6.28,
      olcek: 0.92 + H(p[0], p[1], 122) * 0.12,
      renk: H(p[0], p[1], 123) < 0.55 ? 0xffffff : 0xe5d8c8,
      faz: H(p[0], p[1], 124) * 6.28,
    });
  }

  // ---------------- 5) KÖYLÜLER (ÇEŞME, TEZEK, YAŞLILAR, ÇOCUKLAR) ----------------
  const kadinlar = []; // çeşme başında su dolduran & avluda tezek kalıplayan
  const bidonlar = [];
  const tezekler = [];
  const yaslilar = [];
  const cocuklar = [];
  let futbolTopu = null;

  // 5a) Çeşme başında su dolduran köylüler + su bidonu/testi
  if (cesmeler.length) {
    const [cx, cz] = cesmeler[0];
    const kadinSay = mobil ? 1 : 2;
    for (let i = 0; i < kadinSay; i++) {
      const p = yakinBosBul(cx, cz, 1.8, 4.4, 0.7, 0.42, 130 + i, 1.1);
      if (!p) continue;
      yerles(p[0], p[1]);
      const yon = Math.atan2(cx - p[0], cz - p[1]);
      kadinlar.push({
        rol: 'cesme',
        x: p[0], z: p[1], y: yer(p[0], p[1]), yon,
        olcek: 0.94 + H(p[0], p[1], 131) * 0.08,
        renk: i === 0 ? 0xffffff : 0xf4e4d6,
        faz: H(p[0], p[1], 132) * 6.28,
      });
      if (i === 0) {
        const bx = p[0] + Math.sin(yon) * 0.55 + Math.cos(yon) * 0.35;
        const bz = p[1] + Math.cos(yon) * 0.55 - Math.sin(yon) * 0.35;
        if (!yolMu(bx, bz) && !binaMi(bx, bz)) {
          bidonlar.push({ x: bx, z: bz, y: yer(bx, bz), yon: yon + 0.4 });
        }
      }
    }
  }

  // 5b) Avluda tezek kalıplayan / istifleyen köylüler
  const tezekSay = mobil ? 1 : 2;
  for (let i = 0; i < siraliEv.length && tezekler.length < tezekSay; i++) {
    const e = siraliEv[(i * 4 + 1) % siraliEv.length];
    const p = yakinBosBul(e.cx, e.cz, e.r + 2.0, e.r + 7.5, 0.85, 0.36, 140 + i, 1.8);
    if (!p) continue;
    const yon = H(p[0], p[1], 141) * 6.28;
    const tx = p[0] + Math.sin(yon) * 0.85, tz = p[1] + Math.cos(yon) * 0.85;
    if (!uygunMu(tx, tz, 0.6, 0.38)) continue;
    yerles(p[0], p[1]); yerles(tx, tz);
    kadinlar.push({
      rol: 'tezek',
      x: p[0], z: p[1], y: yer(p[0], p[1]), yon,
      olcek: 0.96, renk: 0xf0e8dc,
      faz: H(p[0], p[1], 142) * 6.28,
    });
    tezekler.push({ x: tx, z: tz, y: yer(tx, tz), yon });
  }

  // 5c) Yol kenarında oturan yaşlılar (yoldan 2.4–4.5 m dışarıda, yola bakarak)
  const yasliHedef = mobil ? 2 : 4;
  for (let i = 0; i < yolNoktalari.length && yaslilar.length < yasliHedef; i += Math.max(1, Math.floor(yolNoktalari.length / 10))) {
    const yn = yolNoktalari[i];
    const nx = -yn.tz, nz = yn.tx;
    for (const taraf of [1, -1]) {
      const dist = 3.2 + H(yn.x, yn.z, 150 + i) * 1.6;
      const x = yn.x + nx * dist * taraf, z = yn.z + nz * dist * taraf;
      if (!uygunMu(x, z, 0.95, 0.36) || !bosMu(x, z, 2.2)) continue;
      yerles(x, z);
      const yon = Math.atan2(yn.x - x, yn.z - z);
      yaslilar.push({
        x, z, y: yer(x, z), yon,
        olcek: 0.96 + H(x, z, 151) * 0.08,
        renk: H(x, z, 152) < 0.5 ? 0xffffff : 0xeae2d6,
        faz: H(x, z, 153) * 6.28,
      });
      // Yanına bir yaşlı sohbet arkadaşı daha koy
      if (yaslilar.length < yasliHedef) {
        const x2 = x + yn.tx * 1.15, z2 = z + yn.tz * 1.15;
        if (uygunMu(x2, z2, 0.85, 0.38) && bosMu(x2, z2, 0.9)) {
          yerles(x2, z2);
          yaslilar.push({
            x: x2, z: z2, y: yer(x2, z2), yon: yon - 0.22 * taraf,
            olcek: 0.94, renk: 0xe6dfd2,
            faz: H(x2, z2, 154) * 6.28,
          });
        }
      }
      break;
    }
  }

  // 5d) Top oynayan çocuklar (köyde saha varsa orada, yoksa düz bir açık alanda)
  let sahaMerkez = null, sahaR = 6.5;
  if (sahalar.length && sahalar[0].length >= 3) {
    const q = sahalar[0];
    let sx = 0, sz = 0;
    for (const pt of q) { sx += pt[0]; sz += pt[1]; }
    sx /= q.length; sz /= q.length;
    if (uygunMu(sx, sz, 1.5, 0.35)) { sahaMerkez = [sx, sz]; sahaR = 9.0; }
  }
  if (!sahaMerkez) {
    // Köy merkezine yakın düz, yol/bina/çamursuz bir oyun açıklığı bul
    for (let r = 16; r <= 120 && !sahaMerkez; r += 10) {
      for (let i = 0; i < 12; i++) {
        const a = H(kx, kz, 160) * 6.28 + (i / 12) * Math.PI * 2;
        const cx = kx + Math.cos(a) * r, cz = kz + Math.sin(a) * r;
        if (uygunMu(cx, cz, 4.5, 0.25) && bosMu(cx, cz, 5.5)) {
          sahaMerkez = [cx, cz]; sahaR = 5.5; break;
        }
      }
    }
  }
  if (sahaMerkez) {
    const [ox, oz] = sahaMerkez;
    const cocukSay = mobil ? 2 : 4;
    // Ten rengini bozmadan sıcak tonlarda hafif kazak çeşitlemesi
    const kazakTint = [0xffffff, 0xf6dfd2, 0xfaeac8, 0xe6cec2];
    for (let i = 0; i < cocukSay; i++) {
      const a = (i / cocukSay) * Math.PI * 2 + 0.4;
      const x = ox + Math.cos(a) * (sahaR * 0.55), z = oz + Math.sin(a) * (sahaR * 0.55);
      if (!uygunMu(x, z, 0.65, 0.35)) continue;
      yerles(x, z);
      cocuklar.push({
        ox, oz, r: sahaR * 0.58, aci0: a,
        x, z, y: yer(x, z),
        yon: Math.atan2(ox - x, oz - z),
        olcek: 0.92 + H(x, z, 161) * 0.14,
        renk: kazakTint[i % kazakTint.length],
        faz: H(x, z, 162) * 6.28,
      });
    }
    if (cocuklar.length >= 2) {
      futbolTopu = {
        ox, oz, x: ox, z: oz, y: yer(ox, oz),
        hedefI: 0, kaynakI: 1, t: 0, sure: 1.4,
      };
    }
  }

  // ---------------- 3B GRUP VE EN ÇOK 6 ÇİZİM ÇAĞRISI ----------------
  // 1: koyunIM | 2: inekIM | 3: tavukIM | 4: esekIM | 5: koyluBM | 6: detayBM
  const grup = new THREE.Group();
  grup.name = 'koy_hayati_' + (koy.ad ?? 'koy');
  grup.position.set(kx, 0, kz);

  const dummy = new THREE.Object3D();
  const renkObj = new THREE.Color();
  const mat4 = new THREE.Matrix4();
  let cizimSayisi = 0;
  const kumeMerkezleri = []; // 150 m / 400 m uzaklık elemesi için gerçek dünya konumları
  const kumeEkle = (x, z) => {
    for (const k of kumeMerkezleri) if (Math.hypot(k[0] - x, k[1] - z) < 18) return;
    kumeMerkezleri.push([x, z]);
  };
  for (const s of suruler) kumeEkle(s.x, s.z);
  for (const q of inekler) kumeEkle(q.x, q.z);
  for (const q of avluMerkezleri) kumeEkle(q[0], q[1]);
  for (const q of esekler) kumeEkle(q.x, q.z);
  for (const q of kadinlar) kumeEkle(q.x, q.z);
  for (const q of yaslilar) kumeEkle(q.x, q.z);
  if (sahaMerkez) kumeEkle(sahaMerkez[0], sahaMerkez[1]);
  if (!kumeMerkezleri.length) kumeMerkezleri.push([kx, kz]);

  // Paylaşılan geometriyi bozmadan güvenli sınır küresi ve gölge ayarı
  function imHazirla(geo, sayi, ad) {
    if (sayi <= 0) return null;
    const im = new THREE.InstancedMesh(geo, K.malzeme, sayi);
    im.name = ad;
    im.castShadow = !mobil;
    im.receiveShadow = true;
    im.frustumCulled = false; // 400 m elemesini grup düzeyinde yapıyoruz (float32 güvenli)
    grup.add(im);
    cizimSayisi++;
    return im;
  }

  const koyunIM = imHazirla(K.koyunGeo, koyunlar.length, 'kh_koyun');
  const inekIM = imHazirla(K.inekGeo, inekler.length, 'kh_inek');
  const tavukIM = imHazirla(K.tavukGeo, tavuklar.length, 'kh_tavuk');
  const esekIM = imHazirla(K.esekGeo, esekler.length, 'kh_esek');

  // Başlangıç renkleri ve matrisleri yaz
  function yazIM(im, liste, i, x, y, z, yon, egim, yatis, olcek) {
    dummy.position.set(x - kx, y, z - kz);
    dummy.rotation.set(egim, yon, yatis, 'YXZ');
    dummy.scale.setScalar(olcek);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }

  if (koyunIM) {
    for (let i = 0; i < koyunlar.length; i++) {
      const a = koyunlar[i];
      yazIM(koyunIM, koyunlar, i, a.x, a.y - 0.02, a.z, a.yon, a.otlama ? 0.08 : 0, 0, a.olcek);
      koyunIM.setColorAt(i, renkObj.setHex(a.renk));
    }
    koyunIM.instanceMatrix.needsUpdate = true;
    if (koyunIM.instanceColor) koyunIM.instanceColor.needsUpdate = true;
  }
  if (inekIM) {
    for (let i = 0; i < inekler.length; i++) {
      const a = inekler[i];
      yazIM(inekIM, inekler, i, a.x, a.y - 0.02, a.z, a.yon, a.otlama ? 0.06 : 0, 0, a.olcek);
      inekIM.setColorAt(i, renkObj.setHex(a.renk));
    }
    inekIM.instanceMatrix.needsUpdate = true;
    if (inekIM.instanceColor) inekIM.instanceColor.needsUpdate = true;
  }
  if (tavukIM) {
    for (let i = 0; i < tavuklar.length; i++) {
      const a = tavuklar[i];
      yazIM(tavukIM, tavuklar, i, a.x, a.y, a.z, a.yon, 0, 0, a.olcek);
      tavukIM.setColorAt(i, renkObj.setHex(a.renk));
    }
    tavukIM.instanceMatrix.needsUpdate = true;
    if (tavukIM.instanceColor) tavukIM.instanceColor.needsUpdate = true;
  }
  if (esekIM) {
    for (let i = 0; i < esekler.length; i++) {
      const a = esekler[i];
      yazIM(esekIM, esekler, i, a.x, a.y, a.z, a.yon, 0, 0, a.olcek);
      esekIM.setColorAt(i, renkObj.setHex(a.renk));
    }
    esekIM.instanceMatrix.needsUpdate = true;
    if (esekIM.instanceColor) esekIM.instanceColor.needsUpdate = true;
  }

  // BatchedMesh yardımcısı (farklı geometrileri tek çizim çağrısında toplar)
  function bmKur(ad, geolar, toplamOrnek) {
    if (toplamOrnek <= 0) return null;
    let maxV = 0, maxI = 0;
    for (const g of geolar) {
      maxV += g.attributes.position.count;
      maxI += g.index ? g.index.count : g.attributes.position.count;
    }
    const bm = new THREE.BatchedMesh(toplamOrnek, Math.max(64, maxV + 16), Math.max(64, maxI + 16), K.malzeme);
    bm.name = ad;
    bm.castShadow = !mobil;
    bm.receiveShadow = true;
    bm.frustumCulled = false;
    grup.add(bm);
    cizimSayisi++;
    return bm;
  }

  // 5) KÖYLÜLER BatchedMesh (çoban + kadınlar + oturan yaşlılar + top oynayan çocuklar)
  const koyluSay = cobanlar.length + kadinlar.length + yaslilar.length + cocuklar.length;
  const koyluBM = bmKur('kh_koylu', [K.cobanGeo, K.kadinGeo, K.yasliGeo, K.cocukGeo], koyluSay);
  if (koyluBM) {
    const gCoban = koyluBM.addGeometry(K.cobanGeo);
    const gKadin = koyluBM.addGeometry(K.kadinGeo);
    const gYasli = koyluBM.addGeometry(K.yasliGeo);
    const gCocuk = koyluBM.addGeometry(K.cocukGeo);
    const ekleK = (gid, o, renkHex) => {
      const id = koyluBM.addInstance(gid);
      dummy.position.set(o.x - kx, o.y, o.z - kz);
      dummy.rotation.set(0, o.yon, 0, 'YXZ');
      dummy.scale.setScalar(o.olcek ?? 1);
      dummy.updateMatrix();
      koyluBM.setMatrixAt(id, dummy.matrix);
      koyluBM.setColorAt(id, renkObj.setHex(renkHex ?? 0xffffff));
      o.id = id;
    };
    for (const o of cobanlar) ekleK(gCoban, o, 0xffffff);
    for (const o of kadinlar) ekleK(gKadin, o, o.renk);
    for (const o of yaslilar) ekleK(gYasli, o, o.renk);
    for (const o of cocuklar) ekleK(gCocuk, o, o.renk);
  }

  // 6) DETAYLAR BatchedMesh (Kangal köpekleri + kazlar + bidon + tezek + futbol topu)
  const detaySay = kopekler.length + kazlar.length + bidonlar.length + tezekler.length + (futbolTopu ? 1 : 0);
  const detayBM = bmKur('kh_detay', [K.kopekGeo, K.kazGeo, K.bidonGeo, K.tezekGeo, K.topGeo], detaySay);
  if (detayBM) {
    const gKopek = detayBM.addGeometry(K.kopekGeo);
    const gKaz = detayBM.addGeometry(K.kazGeo);
    const gBidon = detayBM.addGeometry(K.bidonGeo);
    const gTezek = detayBM.addGeometry(K.tezekGeo);
    const gTop = detayBM.addGeometry(K.topGeo);
    const ekleD = (gid, o, renkHex = 0xffffff) => {
      const id = detayBM.addInstance(gid);
      dummy.position.set(o.x - kx, o.y, o.z - kz);
      dummy.rotation.set(0, o.yon ?? 0, 0, 'YXZ');
      dummy.scale.setScalar(o.olcek ?? 1);
      dummy.updateMatrix();
      detayBM.setMatrixAt(id, dummy.matrix);
      detayBM.setColorAt(id, renkObj.setHex(renkHex));
      o.id = id;
    };
    for (const o of kopekler) ekleD(gKopek, o, 0xffffff);
    for (const o of kazlar) ekleD(gKaz, o, o.renk);
    for (const o of bidonlar) ekleD(gBidon, o, 0xffffff);
    for (const o of tezekler) ekleD(gTezek, o, 0xffffff);
    if (futbolTopu) ekleD(gTop, futbolTopu, 0xffffff);
  }

  // ---------------- GÜNCELLEME & CANLANDIRMA & SES ----------------
  let zaman = 0;
  let saatSayac = 0;
  let saat = saatOku(saatAl);
  let sonGeceMi = null;
  let inekSesSayac = 7 + H(kx, kz, 201) * 7;
  let tavukSesSayac = 3.5 + H(kx, kz, 202) * 4;
  let horozSesSayac = 4 + H(kx, kz, 203) * 6;
  let esekSesSayac = 14 + H(kx, kz, 204) * 12;

  function geceDurumUygula(geceMi) {
    if (sonGeceMi === geceMi) return;
    sonGeceMi = geceMi;
    // Gece köylülerin çoğu (kadınlar, yaşlılar, çocuklar) ve oyun topu içeri gider; çoban yalnız sürü nöbetinde kalabilir
    if (koyluBM) {
      for (const o of kadinlar) koyluBM.setVisibleAt(o.id, !geceMi);
      for (const o of yaslilar) koyluBM.setVisibleAt(o.id, !geceMi);
      for (const o of cocuklar) koyluBM.setVisibleAt(o.id, !geceMi);
      // İkinci çoban varsa o da gece içeride olsun (en fazla 1 nöbetçi çoban veya hiç)
      for (let i = 0; i < cobanlar.length; i++) koyluBM.setVisibleAt(cobanlar[i].id, !geceMi || i === 0);
    }
    if (detayBM && futbolTopu) {
      detayBM.setVisibleAt(futbolTopu.id, !geceMi);
    }
  }
  geceDurumUygula((_hariciGece !== null && _hariciGece > 0.35) || saat >= 20.5 || saat < 6.0);

  function guncelle(dt = 0.016, kamera = null, geceArg = null) {
    const adim = Math.min(Math.max(dt || 0, 0), 0.1);
    const camX = kamera?.position?.x ?? kx;
    const camZ = kamera?.position?.z ?? kz;

    // En yakın köy yaşamı kümesine uzaklık
    let enYakinD = Infinity;
    for (let i = 0; i < kumeMerkezleri.length; i++) {
      const d = Math.hypot(camX - kumeMerkezleri[i][0], camZ - kumeMerkezleri[i][1]);
      if (d < enYakinD) enYakinD = d;
    }

    // 400 m dışında çizilmez
    if (enYakinD > 400) {
      grup.visible = false;
      return;
    }
    grup.visible = true;

    // Gece/gündüz ve sabah saati denetimi (0.5 sn'de bir)
    saatSayac -= adim;
    if (saatSayac <= 0 || geceArg !== null) {
      saatSayac = 0.5;
      saat = saatOku(saatAl);
      const gVal = geceArg !== null ? geceArg : _hariciGece;
      const geceMi = gVal !== null ? gVal > 0.35 : (saat >= 20.5 || saat < 6.0);
      geceDurumUygula(geceMi);
    }

    // 150 m dışında canlandırma tamamen durur
    if (enYakinD > 150) return;

    zaman += adim;
    const geceMi = !!sonGeceMi;
    const sabahMi = saat >= 5.0 && saat <= 9.0;
    const ses = sesAl(sec.ses);

    // ---- 1) Koyun sürüsü (yavaş yamaçta gezinme + otlama salınımı + bacak titreşimi) ----
    if (koyunIM && koyunlar.length) {
      let degisti = false;
      for (const s of suruler) {
        const ds = Math.hypot(camX - s.x, camZ - s.z);
        if (ds > 155) continue;
        // Sürü merkezi gündüz yamaçta ağır ağır dolaşır (meradan sapmadan)
        if (!geceMi) {
          s.faz += adim * 0.14;
          const hdx = Math.cos(s.faz) * 8.5, hdz = Math.sin(s.faz * 0.73) * 8.5;
          const nx = s.ox + hdx, nz = s.oz + hdz;
          const gx = s.x + (nx - s.x) * Math.min(1, adim * 0.18);
          const gz = s.z + (nz - s.z) * Math.min(1, adim * 0.18);
          if (!yolMu(gx, gz) && !binaMi(gx, gz) && !camurMu(gx, gz)) { s.x = gx; s.z = gz; }
        }
        // Sürü sesleri: koyun meleme ve koyun çanı
        if (ses && ds < 98) {
          s.sesSayac -= adim;
          if (s.sesSayac <= 0) {
            ses.koyunMeleme?.(ds);
            s.sesSayac = (geceMi ? 18 : 5.5) + Math.random() * 6.5;
          }
          s.canSayac -= adim;
          if (s.canSayac <= 0) {
            if (!geceMi || Math.random() < 0.25) ses.koyunCani?.(ds);
            s.canSayac = (geceMi ? 16 : 3.8) + Math.random() * 5.0;
          }
        }
      }
      for (let i = 0; i < koyunlar.length; i++) {
        const a = koyunlar[i];
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da > 150) continue;
        degisti = true;
        a.durumSure -= adim;
        if (a.durumSure <= 0) {
          a.otlama = geceMi ? true : (Math.random() < 0.62);
          a.durumSure = 2.5 + Math.random() * 5.5;
          if (!a.otlama) {
            const hx = a.suru.x + a.offX - a.x, hz = a.suru.z + a.offZ - a.z;
            const cekim = Math.hypot(hx, hz) > 4.5 ? Math.atan2(hx, hz) : a.yon + (Math.random() - 0.5) * 1.8;
            a.hedefYon = cekim;
          }
        }
        let egim = 0, yatis = 0, dy = 0;
        if (!a.otlama && !geceMi) {
          // Yumuşak dönüş ve yavaş yürüyüş (yol/bina/çamur kontrolü)
          let fark = a.hedefYon - a.yon;
          while (fark > Math.PI) fark -= Math.PI * 2;
          while (fark < -Math.PI) fark += Math.PI * 2;
          a.yon += fark * Math.min(1, adim * 2.2);
          const nx = a.x + Math.sin(a.yon) * a.hiz * adim;
          const nz = a.z + Math.cos(a.yon) * a.hiz * adim;
          if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz) && !mezarliktaMi(nx, nz)) {
            a.x = nx; a.z = nz; a.y = yer(nx, nz);
          } else {
            a.hedefYon = Math.atan2(a.suru.x - a.x, a.suru.z - a.z);
          }
          const sal = zaman * 7.5 + a.faz;
          dy = Math.abs(Math.sin(sal)) * 0.032; // bacak adımı sekmesi
          yatis = Math.sin(sal) * 0.075;        // bacak titreşimi / yan salınım
          egim = 0.04 + Math.cos(sal * 2) * 0.025;
        } else {
          // Otlama: 4 ayak yere sağlam basarken yumuşak çiğneme salınımı
          const ot = zaman * (geceMi ? 1.4 : 3.4) + a.faz;
          egim = geceMi ? 0.04 + Math.sin(ot) * 0.015 : 0.09 + Math.sin(ot) * 0.032;
          yatis = Math.sin(ot * 0.6) * 0.02;
          dy = -0.02;
        }
        yazIM(koyunIM, koyunlar, i, a.x, a.y + dy, a.z, a.yon, egim, yatis, a.olcek);
      }
      if (degisti) koyunIM.instanceMatrix.needsUpdate = true;
    }

    // ---- 2) İnekler ve buzağılar ----
    if (inekIM && inekler.length) {
      let degisti = false, enYakinInek = Infinity;
      for (let i = 0; i < inekler.length; i++) {
        const a = inekler[i];
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da < enYakinInek) enYakinInek = da;
        if (da > 150) continue;
        degisti = true;
        a.durumSure -= adim;
        if (a.durumSure <= 0) {
          a.otlama = geceMi ? true : (Math.random() < 0.68);
          a.durumSure = 3.5 + Math.random() * 6.5;
        }
        const f = zaman * (geceMi ? 1.1 : 2.1) + a.faz;
        let egim = a.otlama ? (0.065 + Math.sin(f) * 0.022) : (Math.sin(f * 0.7) * 0.02);
        let yatis = Math.sin(f * 0.5) * 0.018;
        if (!a.otlama && !geceMi && !a.buzagi) {
          a.yon += Math.sin(f * 0.35) * 0.12 * adim;
        }
        yazIM(inekIM, inekler, i, a.x, a.y - 0.02, a.z, a.yon, egim, yatis, a.olcek);
      }
      if (degisti) inekIM.instanceMatrix.needsUpdate = true;
      if (ses && enYakinInek < 105) {
        inekSesSayac -= adim;
        if (inekSesSayac <= 0) {
          ses.inekBogurme?.(enYakinInek);
          inekSesSayac = (geceMi ? 24 : 11) + Math.random() * 11;
        }
      }
    }

    // ---- 3) Tavuklar ve horoz (sekerler ve yemlenirler) ----
    if (tavukIM && tavuklar.length) {
      let degisti = false, enYakinTavuk = Infinity, enYakinHoroz = Infinity;
      for (let i = 0; i < tavuklar.length; i++) {
        const a = tavuklar[i];
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da < enYakinTavuk) enYakinTavuk = da;
        if (a.horoz && da < enYakinHoroz) enYakinHoroz = da;
        if (da > 150) continue;
        degisti = true;
        if (geceMi) {
          yazIM(tavukIM, tavuklar, i, a.x, a.y - 0.04, a.z, a.yon, 0.05, 0, a.olcek);
          continue;
        }
        a.durumSure -= adim;
        if (a.durumSure <= 0) {
          a.gagalama = Math.random() < 0.45;
          a.durumSure = 0.9 + Math.random() * 2.2;
          if (!a.gagalama) {
            const dx = a.ox - a.x, dz = a.oz - a.z;
            a.yon = Math.hypot(dx, dz) > 3.2 ? Math.atan2(dx, dz) : a.yon + (Math.random() - 0.5) * 2.2;
          }
        }
        let dy = 0, egim = 0, yatis = 0;
        if (a.gagalama) {
          const g = Math.max(0, Math.sin(zaman * 9.5 + a.faz));
          egim = g * 0.52;
        } else {
          // Tavuk sekmesi: kısa seri sıçramalar + yalpalama
          const s = zaman * 11.5 + a.sekmeFaz;
          const hop = Math.max(0, Math.sin(s));
          dy = hop * 0.085;
          yatis = Math.cos(s) * 0.14;
          egim = -hop * 0.12;
          const v = (a.horoz ? 0.45 : 0.62) * (0.4 + hop * 0.9);
          const nx = a.x + Math.sin(a.yon) * v * adim;
          const nz = a.z + Math.cos(a.yon) * v * adim;
          if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz)) {
            a.x = nx; a.z = nz; a.y = yer(nx, nz);
          } else {
            a.yon += 2.1;
          }
        }
        yazIM(tavukIM, tavuklar, i, a.x, a.y + dy, a.z, a.yon, egim, yatis, a.olcek);
      }
      if (degisti) tavukIM.instanceMatrix.needsUpdate = true;
      if (ses && !geceMi && enYakinTavuk < 65) {
        tavukSesSayac -= adim;
        if (tavukSesSayac <= 0) {
          ses.tavukGidaklama?.(enYakinTavuk);
          tavukSesSayac = 4.5 + Math.random() * 6.0;
        }
      }
      if (ses && sabahMi && enYakinHoroz < 118) {
        horozSesSayac -= adim;
        if (horozSesSayac <= 0) {
          ses.horozOtusu?.(enYakinHoroz);
          horozSesSayac = 11 + Math.random() * 11;
        }
      }
    }

    // ---- 4) Eşekler (hafif nefes ve baş/gövde salınımı) ----
    if (esekIM && esekler.length) {
      let degisti = false, enYakinEsek = Infinity;
      for (let i = 0; i < esekler.length; i++) {
        const a = esekler[i];
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da < enYakinEsek) enYakinEsek = da;
        if (da > 150) continue;
        degisti = true;
        const f = zaman * 1.9 + a.faz;
        yazIM(esekIM, esekler, i, a.x, a.y, a.z, a.yon + Math.sin(f * 0.35) * 0.06, Math.sin(f) * 0.04, Math.sin(f * 0.7) * 0.02, a.olcek);
      }
      if (degisti) esekIM.instanceMatrix.needsUpdate = true;
      if (ses && !geceMi && enYakinEsek < 82) {
        esekSesSayac -= adim;
        if (esekSesSayac <= 0) {
          ses.anirma?.(enYakinEsek);
          esekSesSayac = 18 + Math.random() * 18;
        }
      }
    }

    // ---- 5) Köylüler BatchedMesh (çoban, çeşme, tezek, yaşlılar, top oynayan çocuklar) ----
    if (koyluBM) {
      for (let i = 0; i < cobanlar.length; i++) {
        const c = cobanlar[i];
        if (geceMi && i > 0) continue;
        if (Math.hypot(camX - c.x, camZ - c.z) > 150) continue;
        const f = zaman * 1.8 + c.faz;
        const yon = Math.atan2(c.suru.x - c.x, c.suru.z - c.z) + Math.sin(f * 0.4) * 0.25;
        dummy.position.set(c.x - kx, c.y, c.z - kz);
        dummy.rotation.set(Math.sin(f) * 0.03, yon, Math.cos(f * 0.7) * 0.025, 'YXZ');
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        koyluBM.setMatrixAt(c.id, dummy.matrix);
      }
      if (!geceMi) {
        for (const k of kadinlar) {
          if (Math.hypot(camX - k.x, camZ - k.z) > 150) continue;
          const f = zaman * (k.rol === 'tezek' ? 3.2 : 2.1) + k.faz;
          const egim = k.rol === 'tezek' ? (0.34 + Math.sin(f) * 0.14) : (0.14 + Math.sin(f) * 0.08);
          dummy.position.set(k.x - kx, k.y, k.z - kz);
          dummy.rotation.set(egim, k.yon + Math.sin(f * 0.5) * 0.12, Math.cos(f) * 0.04, 'YXZ');
          dummy.scale.setScalar(k.olcek);
          dummy.updateMatrix();
          koyluBM.setMatrixAt(k.id, dummy.matrix);
        }
        for (const y of yaslilar) {
          if (Math.hypot(camX - y.x, camZ - y.z) > 150) continue;
          const f = zaman * 1.4 + y.faz;
          dummy.position.set(y.x - kx, y.y, y.z - kz);
          dummy.rotation.set(Math.sin(f) * 0.03, y.yon + Math.sin(f * 0.5) * 0.08, 0, 'YXZ');
          dummy.scale.setScalar(y.olcek);
          dummy.updateMatrix();
          koyluBM.setMatrixAt(y.id, dummy.matrix);
        }
        for (let i = 0; i < cocuklar.length; i++) {
          const ch = cocuklar[i];
          if (Math.hypot(camX - ch.x, camZ - ch.z) > 150) continue;
          const f = zaman * 2.2 + ch.faz;
          const a = ch.aci0 + Math.sin(f * 0.45) * 0.45;
          const r = ch.r * (0.82 + Math.sin(f * 0.7) * 0.18);
          const nx = ch.ox + Math.cos(a) * r, nz = ch.oz + Math.sin(a) * r;
          if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz)) {
            ch.x = nx; ch.z = nz; ch.y = yer(nx, nz);
          }
          const topX = futbolTopu ? futbolTopu.x : ch.ox;
          const topZ = futbolTopu ? futbolTopu.z : ch.oz;
          ch.yon = Math.atan2(topX - ch.x, topZ - ch.z);
          const kos = zaman * 9.0 + ch.faz;
          dummy.position.set(ch.x - kx, ch.y + Math.abs(Math.sin(kos)) * 0.07, ch.z - kz);
          dummy.rotation.set(0.08, ch.yon, Math.sin(kos) * 0.09, 'YXZ');
          dummy.scale.setScalar(ch.olcek);
          dummy.updateMatrix();
          koyluBM.setMatrixAt(ch.id, dummy.matrix);
        }
      }
    }

    // ---- 6) Detaylar BatchedMesh (Kangal köpekleri + kazlar + futbol topu) ----
    if (detayBM) {
      // Kangal köpekleri: sürü başında nöbet; oyuncu < 36 m yaklaşınca dönüp havlar ve öne atılır
      for (const kp of kopekler) {
        const dk = Math.hypot(camX - kp.x, camZ - kp.z);
        if (dk > 150) continue;
        kp.havlaBekle = Math.max(0, kp.havlaBekle - adim);
        kp.havlaAn = Math.max(0, kp.havlaAn - adim);
        let egim = 0, yatis = 0, dy = 0;

        if (dk < 36) {
          // Oyuncuya dön ve havla
          kp.yon = Math.atan2(camX - kp.x, camZ - kp.z);
          if (kp.havlaBekle <= 0) {
            ses?.kopekHavlama?.(dk);
            kp.havlaBekle = 4.2 + Math.random() * 3.8;
            kp.havlaAn = 0.65;
          }
          // Oyuncuya doğru 4 m kadar tetikte yaklaş (sürüden kopmadan)
          if (dk > 7.5 && Math.hypot(kp.x - kp.ox, kp.z - kp.oz) < 6.5) {
            const nx = kp.x + Math.sin(kp.yon) * 1.9 * adim;
            const nz = kp.z + Math.cos(kp.yon) * 1.9 * adim;
            if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz)) {
              kp.x = nx; kp.z = nz; kp.y = yer(nx, nz);
            }
            const t = zaman * 10 + kp.faz;
            dy = Math.abs(Math.sin(t)) * 0.06;
            yatis = Math.sin(t) * 0.08;
          }
          if (kp.havlaAn > 0) {
            const hv = Math.sin(zaman * 24) * 0.14;
            egim = -0.14 + hv;
            dy = Math.max(dy, Math.abs(hv) * 0.35);
          }
        } else {
          // Sürü çevresinde sakin devriye
          const pA = zaman * 0.35 + kp.faz;
          const hx = kp.ox + Math.cos(pA) * 3.2, hz = kp.oz + Math.sin(pA) * 3.2;
          const dx = hx - kp.x, dz = hz - kp.z, d = Math.hypot(dx, dz);
          if (d > 0.25) {
            kp.yon = Math.atan2(dx, dz);
            const nx = kp.x + (dx / d) * 0.65 * adim, nz = kp.z + (dz / d) * 0.65 * adim;
            if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz)) {
              kp.x = nx; kp.z = nz; kp.y = yer(nx, nz);
            }
            const t = zaman * 6.5 + kp.faz;
            dy = Math.abs(Math.sin(t)) * 0.03;
            yatis = Math.sin(t) * 0.06;
          }
        }
        dummy.position.set(kp.x - kx, kp.y + dy, kp.z - kz);
        dummy.rotation.set(egim, kp.yon, yatis, 'YXZ');
        dummy.scale.setScalar(kp.olcek);
        dummy.updateMatrix();
        detayBM.setMatrixAt(kp.id, dummy.matrix);
      }

      // Kazlar (paytak paytak salınarak yürür)
      for (const kzA of kazlar) {
        if (Math.hypot(camX - kzA.x, camZ - kzA.z) > 150) continue;
        if (!geceMi) {
          const pA = zaman * 0.55 + kzA.faz;
          const hx = kzA.ox + Math.cos(pA) * 2.2, hz = kzA.oz + Math.sin(pA * 0.8) * 2.2;
          const dx = hx - kzA.x, dz = hz - kzA.z, d = Math.hypot(dx, dz);
          if (d > 0.15) {
            kzA.yon = Math.atan2(dx, dz);
            const nx = kzA.x + (dx / d) * 0.45 * adim, nz = kzA.z + (dz / d) * 0.45 * adim;
            if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz)) {
              kzA.x = nx; kzA.z = nz; kzA.y = yer(nx, nz);
            }
          }
        }
        const w = zaman * (geceMi ? 1.0 : 6.2) + kzA.faz;
        dummy.position.set(kzA.x - kx, kzA.y + (geceMi ? -0.04 : Math.abs(Math.sin(w)) * 0.025), kzA.z - kz);
        dummy.rotation.set(0, kzA.yon, geceMi ? 0 : Math.sin(w) * 0.12, 'YXZ');
        dummy.scale.setScalar(kzA.olcek);
        dummy.updateMatrix();
        detayBM.setMatrixAt(kzA.id, dummy.matrix);
      }

      // Futbol topu (çocuklar arasında paslaşır ve seker)
      if (futbolTopu && !geceMi && cocuklar.length >= 2) {
        const dtTop = Math.hypot(camX - futbolTopu.ox, camZ - futbolTopu.oz);
        if (dtTop <= 150) {
          futbolTopu.t += adim / futbolTopu.sure;
          if (futbolTopu.t >= 1) {
            futbolTopu.t = 0;
            futbolTopu.kaynakI = futbolTopu.hedefI;
            futbolTopu.hedefI = (futbolTopu.hedefI + 1 + Math.floor(Math.random() * (cocuklar.length - 1))) % cocuklar.length;
            futbolTopu.sure = 1.0 + Math.random() * 0.7;
          }
          const a = cocuklar[futbolTopu.kaynakI], b = cocuklar[futbolTopu.hedefI];
          const u = futbolTopu.t;
          futbolTopu.x = a.x + (b.x - a.x) * u;
          futbolTopu.z = a.z + (b.z - a.z) * u;
          futbolTopu.y = yer(futbolTopu.x, futbolTopu.z) + Math.sin(u * Math.PI) * 0.75;
          dummy.position.set(futbolTopu.x - kx, futbolTopu.y, futbolTopu.z - kz);
          dummy.rotation.set(zaman * 5, zaman * 3, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          detayBM.setMatrixAt(futbolTopu.id, dummy.matrix);
        }
      }
    }
  }

  function dispose() {
    if (grup.parent) grup.parent.remove(grup);
    // Paylaşılan tür geometrileri ve malzeme önbellekte kalır; yalnız bu köyün örnek/yığın tamponları bırakılır
    koyunIM?.dispose();
    inekIM?.dispose();
    tavukIM?.dispose();
    esekIM?.dispose();
    koyluBM?.dispose();
    detayBM?.dispose();
  }

  const sureMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 10) / 10;
  const bilgi = {
    ad: koy.ad ?? '',
    mobil,
    cizim: cizimSayisi,
    sureMs,
    koyun: koyunlar.length,
    inek: inekler.length,
    tavuk: tavuklar.length,
    kaz: kazlar.length,
    esek: esekler.length,
    kopek: kopekler.length,
    koylu: koyluSay,
    kumeler: kumeMerkezleri.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]),
    suruMerkez: suruler[0] ? [Math.round(suruler[0].x * 10) / 10, Math.round(suruler[0].z * 10) / 10] : null,
    cesmeMerkez: cesmeler[0] ? [Math.round(cesmeler[0][0] * 10) / 10, Math.round(cesmeler[0][1] * 10) / 10] : null,
    sahaMerkez: sahaMerkez ? [Math.round(sahaMerkez[0] * 10) / 10, Math.round(sahaMerkez[1] * 10) / 10] : null,
    kopekKonum: kopekler[0] ? [Math.round(kopekler[0].x * 10) / 10, Math.round(kopekler[0].z * 10) / 10] : null,
    inekKonum: inekler[0] ? [Math.round(inekler[0].x * 10) / 10, Math.round(inekler[0].z * 10) / 10] : null,
    avluKonum: avluMerkezleri[0] ? [Math.round(avluMerkezleri[0][0] * 10) / 10, Math.round(avluMerkezleri[0][1] * 10) / 10] : null,
    esekKonum: esekler[0] ? [Math.round(esekler[0].x * 10) / 10, Math.round(esekler[0].z * 10) / 10] : null,
    yasliKonum: yaslilar[0] ? [Math.round(yaslilar[0].x * 10) / 10, Math.round(yaslilar[0].z * 10) / 10] : null,
  };
  grup.userData.bilgi = bilgi;

  return { grup, guncelle, dispose, bilgi };
}
