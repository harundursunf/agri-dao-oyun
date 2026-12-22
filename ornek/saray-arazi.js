// İshak Paşa Sarayı bölgesinin ince arazisi (≈2 m): saray sırtı, meydan, beyaz çakıl yolların yarmaları, kale sırtındaki kaya
// kuleleri. Veri: veri/saray-arazi.bin (araclar/saray-arazi-uret.mjs üretir). Kasaba ağı (16 m) bu kutuda 30 m alçaltılır
// (sahne.js araziIsi alcalt), üstünü bu ağ örter; zemin.y kutu içinde buradaki üçgenlerden okunur (araç, yol, bina, ağaç).
// Karo = 32 m. Her karo, 2/4/8 m'lik hücrelerden hatayı eşiğin altında tutan en iri olanıyla çizilir; komşu karoların ortak
// kenarı iri olana uydurulur (yarık açılmaz). Uzaktan (1,4 km+) bütün bölge 8 m'lik tek sade ağla çizilir.
import * as THREE from './lib/three.module.js';
import { ARAZI, KOT } from './saray-yer.js';
import { doku } from './varlik.js';

const KARO = 16; // hücre/karo (ince ızgara)

export class SarayArazi {
  constructor(yakin, veri, { mobil = false } = {}) {
    const A = ARAZI, B = A.bol;
    this.nx = (A.i1 - A.i0) * B + 1; this.nz = (A.j1 - A.j0) * B + 1; this.dx = yakin.dx / B; this.dz = yakin.dz / B;
    this.x0 = yakin.x0 + A.i0 * yakin.dx; this.z0 = yakin.z0 + A.j0 * yakin.dz;
    this.x1 = this.x0 + (this.nx - 1) * this.dx; this.z1 = this.z0 + (this.nz - 1) * this.dz;
    const N = this.nx * this.nz; this.N = N; this.mobil = mobil; this.yakin = yakin;
    const cm = new Int16Array(veri, 0, N); this.renk = new Uint8Array(veri, N * 2, N * 4);
    const h = (this.h = new Float32Array(N)); for (let k = 0; k < N; k++) h[k] = cm[k] / 100 + KOT;
    // kutunun kenarı kasaba ağıyla birebir (veri cm'ye yuvarlı)
    for (let i = 0; i < this.nx; i++) for (const j of [0, this.nz - 1]) h[j * this.nx + i] = yakin.yukseklik(this.x0 + i * this.dx, this.z0 + j * this.dz);
    for (let j = 0; j < this.nz; j++) for (const i of [0, this.nx - 1]) h[j * this.nx + i] = yakin.yukseklik(this.x0 + i * this.dx, this.z0 + j * this.dz);
    this.karolar(mobil ? 0.85 : 0.42);
  }
  static gecerli(veri) { const A = ARAZI, N = ((A.i1 - A.i0) * A.bol + 1) * ((A.j1 - A.j0) * A.bol + 1); return veri?.byteLength === N * 6; }
  karolar(esik) {
    const { nx, nz, h } = this, kx = (this.kx = (nx - 1) / KARO), kz = (this.kz = (nz - 1) / KARO), S = (this.S = new Uint8Array(kx * kz));
    const hata = (ci, cj, s) => { // s adımlı iri hücrelerin en büyük yükseklik farkı
      let en = 0;
      for (let j = 0; j < KARO; j += s) for (let i = 0; i < KARO; i += s) {
        const o = (cj * KARO + j) * nx + ci * KARO + i, a = h[o], b = h[o + s], c = h[o + s * nx], d = h[o + s * nx + s];
        for (let q = 0; q <= s; q++) for (let p = 0; p <= s; p++) { const u = p / s, v = q / s, y = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v), f = Math.abs(h[o + q * nx + p] - y); if (f > en) en = f; }
      }
      return en;
    };
    for (let cj = 0; cj < kz; cj++) for (let ci = 0; ci < kx; ci++) { const kenar = !ci || !cj || ci === kx - 1 || cj === kz - 1; S[cj * kx + ci] = !kenar && hata(ci, cj, 4) < esik ? 4 : hata(ci, cj, 2) < esik ? 2 : 1; }
    // ortak kenarlar: ince tarafın köşeleri iri tarafın doğrusuna oturur
    const uydur = (o, adim, s) => { for (let k = 0; k < KARO; k++) { const r = k % s; if (!r) continue; const a = h[o + (k - r) * adim], b = h[o + (k - r + s) * adim]; h[o + k * adim] = a + ((b - a) * r) / s; } };
    for (let cj = 0; cj < kz; cj++) for (let ci = 0; ci < kx; ci++) {
      const s = S[cj * kx + ci];
      if (ci) uydur(cj * KARO * nx + ci * KARO, nx, Math.max(s, S[cj * kx + ci - 1]));
      if (cj) uydur(cj * KARO * nx + ci * KARO, 1, Math.max(s, S[(cj - 1) * kx + ci]));
    }
  }
  icinde(x, z) { return x > this.x0 && x < this.x1 && z > this.z0 && z < this.z1; }
  y(x, z) {
    const fx = (x - this.x0) / this.dx, fz = (z - this.z0) / this.dz, nx = this.nx, h = this.h;
    const ci = Math.min(this.kx - 1, Math.floor(fx / KARO)), cj = Math.min(this.kz - 1, Math.floor(fz / KARO)), s = this.S[cj * this.kx + ci];
    const i = Math.min(nx - 1 - s, Math.floor(fx / s) * s), j = Math.min(this.nz - 1 - s, Math.floor(fz / s) * s), u = (fx - i) / s, v = (fz - j) / s, o = j * nx + i;
    const a = h[o], b = h[o + s], c = h[o + s * nx], d = h[o + s * nx + s];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  // karo aralığından ağ; adimF(karo) → hücre adımı
  geometri(ci0, ci1, cj0, cj1, renkF, tekAdim = 0) {
    const { nx, nz, h, dx, dz, x0, z0, kx, S, renk } = this, P = [], C = [], Yz = [], Nn = [], I = [], c = new THREE.Color(), d = new THREE.Color(), no = new Map(), srgb = THREE.SRGBColorSpace;
    const nokta = (i, j) => {
      const k = j * nx + i; let v = no.get(k); if (v !== undefined) return v;
      v = no.size; no.set(k, v);
      const e = tekAdim || 1, x = x0 + i * dx, z = z0 + j * dz, iA = Math.max(0, i - e), iB = Math.min(nx - 1, i + e), jA = Math.max(0, j - e), jB = Math.min(nz - 1, j + e);
      const gx = (h[j * nx + iB] - h[j * nx + iA]) / ((iB - iA) * dx), gz = (h[jB * nx + i] - h[jA * nx + i]) / ((jB - jA) * dz), L = Math.hypot(gx, gz, 1);
      P.push(x, h[k], z); Nn.push(-gx / L, 1 / L, -gz / L);
      c.setRGB(renk[k * 4] / 255, renk[k * 4 + 1] / 255, renk[k * 4 + 2] / 255, srgb);
      const t = renk[k * 4 + 3], kenar = Math.min(i * dx, j * dz, (nx - 1 - i) * dx, (nz - 1 - j) * dz), w = Math.max(0, 1 - kenar / 70); // kenarda kasabanın arazi rengine karışır
      if (w > 0 && renkF) { renkF(x, z, h[k], Math.hypot(gx, gz), d); c.lerp(d, w * w * (3 - 2 * w)); }
      C.push(c.r, c.g, c.b); Yz.push(t >= 100 && t < 200 ? (t - 100) / 99 : 0, t >= 200 ? ((t - 200) / 55) * (1 - w) : 0, t < 100 ? t / 99 : 0.15);
      return v;
    };
    for (let cj = cj0; cj < cj1; cj++) for (let ci = ci0; ci < ci1; ci++) {
      const s = tekAdim || S[cj * kx + ci];
      for (let j = cj * KARO; j < (cj + 1) * KARO; j += s) for (let i = ci * KARO; i < (ci + 1) * KARO; i += s) { const a = nokta(i, j), b = nokta(i + s, j), e = nokta(i, j + s), f = nokta(i + s, j + s); I.push(a, e, b, b, e, f); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aYuzey', new THREE.Float32BufferAttribute(Yz, 3));
    g.setIndex(no.size > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere();
    return g;
  }
  // LOD: yakında karo ağları, uzakta tek sade ağ
  kur(malz, renkF) {
    this.malz = malz; // istinat duvarlarının arkasındaki dolgu aynı malzemeyi kullanır (saray-cevre.js)
    const lod = new THREE.LOD(), yakinG = new THREE.Group(), px = this.mobil ? 2 : 5, pz = this.mobil ? 2 : 4; let uc = 0;
    for (let b = 0; b < pz; b++) for (let a = 0; a < px; a++) {
      const g = this.geometri(Math.round((a * this.kx) / px), Math.round(((a + 1) * this.kx) / px), Math.round((b * this.kz) / pz), Math.round(((b + 1) * this.kz) / pz), renkF); uc += g.index.count / 3;
      yakinG.add(Object.assign(new THREE.Mesh(g, malz), { name: 'saray_arazi', receiveShadow: true, castShadow: false }));
    }
    const uzak = Object.assign(new THREE.Mesh(this.geometri(0, this.kx, 0, this.kz, renkF, this.mobil ? 8 : 4), malz), { name: 'saray_arazi_uzak' });
    lod.name = 'saray_arazi_lod'; lod.position.set((this.x0 + this.x1) / 2, KOT, (this.z0 + this.z1) / 2);
    for (const m of [yakinG, uzak]) m.position.copy(lod.position).negate();
    lod.addLevel(yakinG, 0); lod.addLevel(uzak, this.mobil ? 1500 : 2100, 0.03);
    lod.userData.ucgen = uc;
    return lod;
  }
}

// Arazi malzemesi: köşe rengi + fotoğraf kaya (üç eksenli izdüşüm), toprak/ot ayrıntısı, teraslı tarla çizgileri. Mevsim, ıslaklık ve
// kar stiller/ortak.js dokuEkle'den gelir (m: malzeme('arazi', …)).
const FOTO = { kaya: { value: null }, kayaN: { value: null }, toprak: { value: null }, var: { value: 0 } };
export function sarayAraziMalzemesi(m, { mobil = false } = {}) {
  if (typeof document === 'undefined' || !m.onBeforeCompile) return m;
  Promise.all([doku('saray_kaya_renk'), mobil ? null : doku('saray_kaya_normal', { renk: false }), doku('toprak_yol_renk')]).then(([a, b, c]) => { if (!a || !c) return; FOTO.kaya.value = a; FOTO.kayaN.value = b; FOTO.toprak.value = c; FOTO.var.value = 1; });
  const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    eski.call(m, s, r);
    if (!s.fragmentShader.includes('varying vec3 vDk;')) return;
    Object.assign(s.uniforms, { tSKaya: FOTO.kaya, tSKayaN: FOTO.kayaN, tSToprak: FOTO.toprak, uSFoto: FOTO.var });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYuzey; varying vec3 vYuzey;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYuzey = aYuzey;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vYuzey; uniform sampler2D tSKaya, tSToprak; uniform float uSFoto; ${mobil ? '' : 'uniform sampler2D tSKayaN;'}
      float sKayaM = 0.0; vec3 sAg = vec3(0.0, 1.0, 0.0);`)
      .replace('float dkT = 1.0;', 'vec3 sTaban = diffuseColor.rgb;\nfloat dkT = 1.0;')
      .replace('// Dinamik hava:', `{ // saray bölgesi yüzeyi
          float uz = distance(cameraPosition, vDk), yk = 1.0 - smoothstep(60.0, 260.0, uz), dikS = 1.0 - clamp(vDkN.y, 0.0, 1.0);
          float g1 = dkF(vDk.xz / 9.0), g2 = dkF(vDk.xz / 2.1 + 3.7), g3 = dkF(vDk.xz / 47.0 + 1.9);
          vec3 zemin = sTaban * (0.8 + 0.42 * g3) * (0.86 + 0.3 * g1);
          float ot = vYuzey.z;
          vec3 tp = mix(vec3(0.5), texture2D(tSToprak, vDk.xz / 3.1).rgb, uSFoto); float tl = dot(tp, vec3(0.33, 0.5, 0.17)) * 2.4;
          zemin *= mix(1.0, clamp(tl, 0.45, 1.7), 0.75 * yk);
          // ot kümeleri: açık toprak üstünde koyu yeşil-sarı öbekler
          float obek = smoothstep(0.62 - 0.34 * ot, 0.74 - 0.3 * ot, g2 * 0.62 + g1 * 0.42);
          zemin = mix(zemin, mix(vec3(0.215, 0.190, 0.072), vec3(0.37, 0.30, 0.135), dkN(vDk.xz / 5.3 + 9.0)) * (0.7 + 0.6 * dkN(vDk.xz * 3.1)), obek * (0.3 + 0.4 * ot) * (1.0 - smoothstep(0.25, 0.5, dikS)));
          // teraslı tarla: eş yükselti boyunca dar basamaklar (uydudaki halkalar)
          if (vYuzey.y > 0.02) {
            float ty = vDk.y / 1.55 + (dkN(vDk.xz / 17.0) - 0.5) * 0.9, tf = fract(ty), tw = fwidth(ty);
            float kenar = smoothstep(0.0, 0.08 + tw, tf) * (1.0 - smoothstep(0.7, 0.8 + tw, tf)), gor = vYuzey.y * (1.0 - smoothstep(0.35, 0.9, tw));
            zemin *= mix(1.0, mix(0.66, 1.1, kenar), gor * 0.5);
          }
          // kaya: üç eksenli fotoğraf (dik yüzde düşey damar), çatlak gölgesi
          float kM = clamp(vYuzey.x * 1.25 - 0.1 + smoothstep(0.24, 0.42, dikS + (g1 - 0.5) * 0.3) * 0.9, 0.0, 1.0); kM = smoothstep(0.35, 0.62, kM + (g2 - 0.5) * 0.5);
          if (kM > 0.01) {
            vec3 an = pow(abs(vDkN), vec3(4.0)); an /= an.x + an.y + an.z; sAg = an;
            vec3 kx = texture2D(tSKaya, vDk.zy / vec2(6.5, 8.5)).rgb, kz = texture2D(tSKaya, vDk.xy / vec2(6.5, 8.5)).rgb, ky = texture2D(tSKaya, vDk.xz / 6.5).rgb;
            vec3 kr = mix(vec3(0.21, 0.13, 0.076), kx * an.x + ky * an.y + kz * an.z, uSFoto);
            float kl = dot(kr, vec3(0.33, 0.5, 0.17)) / 0.142, damar = dkN(vec2((vDk.x + vDk.z) / 1.7, vDk.y / 11.0)) * 0.6 + dkN(vec2((vDk.x - vDk.z) / 4.6, vDk.y / 26.0)) * 0.4;
            vec3 kaya = mix(sTaban, vec3(0.39, 0.27, 0.155), 0.35) * clamp(kl, 0.35, 1.9) * (0.62 + 0.72 * damar) * (0.82 + 0.36 * g3);
            zemin = mix(zemin, kaya, kM);
          }
          sKayaM = kM * yk;
          dkYuk = (g2 - 0.5) * 0.35 * yk * (1.0 - kM); dkTumsekK *= 0.7;
          diffuseColor.rgb = zemin;
        }
        // Dinamik hava:`);
    if (!s.fragmentShader.includes('dkTumsek(vec3 p')) s.fragmentShader = s.fragmentShader.replace('dkYuk = (g2 - 0.5) * 0.35 * yk * (1.0 - kM); dkTumsekK *= 0.7;', '');
    if (!mobil) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (sKayaM > 0.01 && uSFoto > 0.5) {
        vec3 nx = texture2D(tSKayaN, vDk.zy / vec2(6.5, 8.5)).xyz * 2.0 - 1.0, nz = texture2D(tSKayaN, vDk.xy / vec2(6.5, 8.5)).xyz * 2.0 - 1.0, ny = texture2D(tSKayaN, vDk.xz / 6.5).xyz * 2.0 - 1.0;
        vec3 bw = vec3(0.0, nx.y, nx.x) * sAg.x + vec3(nz.x, nz.y, 0.0) * sAg.z + vec3(ny.x, 0.0, ny.y) * sAg.y;
        normal = normalize(normal + (viewMatrix * vec4(bw, 0.0)).xyz * 1.1 * sKayaM);
      }`);
  };
  m.customProgramCacheKey = () => (eskiK ? eskiK.call(m) : '') + '|sarayArazi3' + (mobil ? 'm' : '');
  return m;
}
