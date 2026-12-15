// Örnek sahneler (ornek-sahne.html) için kodla üretilen dokular: asfalt (agrega, bağlayıcı), çakıl banket, bozkır,
// sıva, kilit taşı, mermer. Hazır resim yok: değer gürültüsü + yerleştirilen taneler → renk, pürüzlülük ve normal.
// Hepsi döşenebilir (kenarlar sarılır). Normal harita yükseklikten (Sobel).
import * as THREE from 'three';

// --- karma ve gürültü ---
export function karma(i, j, t = 0) {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x165667b1 + t * 0x27d4eb2f, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; h = Math.imul(h, 0x165667b1); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function rastgele(tohum = 1) { let s = tohum >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// döşenebilir değer gürültüsü: n×n, periyot p hücre
function degerGurultu(n, p, tohum) {
  const o = new Float32Array(n * n), s = n / p;
  for (let y = 0; y < n; y++) {
    const fy = y / s, j = Math.floor(fy), ty = fy - j, uy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < n; x++) {
      const fx = x / s, i = Math.floor(fx), tx = fx - i, ux = tx * tx * (3 - 2 * tx);
      const a = karma(i % p, j % p, tohum), b = karma((i + 1) % p, j % p, tohum), c = karma(i % p, (j + 1) % p, tohum), d = karma((i + 1) % p, (j + 1) % p, tohum);
      o[y * n + x] = a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
  }
  return o;
}
// fbm: [[periyot, genlik], ...]
export function fbm(n, katlar, tohum = 1) {
  const o = new Float32Array(n * n);
  katlar.forEach(([p, g], k) => { const d = degerGurultu(n, p, tohum * 31 + k); for (let i = 0; i < o.length; i++) o[i] += d[i] * g; });
  return o;
}

// yükseklik → normal harita (RGBA, döşenebilir)
export function normalDoku(h, n, guc = 1, tekrar = [1, 1]) {
  const v = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const H = (xx, yy) => h[((yy + n) % n) * n + ((xx + n) % n)];
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * guc;
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * guc;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    v[i] = (-dx / l * 0.5 + 0.5) * 255; v[i + 1] = (dy / l * 0.5 + 0.5) * 255; v[i + 2] = (1 / l * 0.5 + 0.5) * 255; v[i + 3] = 255;
  }
  return dataDoku(v, n, n, false, tekrar);
}
export function dataDoku(v, w, h, srgb, tekrar = [1, 1]) {
  const t = new THREE.DataTexture(v, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...tekrar);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
const doldur = (n, f) => { const v = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const [r, g, b] = f(i); v[i * 4] = r; v[i * 4 + 1] = g; v[i * 4 + 2] = b; v[i * 4 + 3] = 255; } return v; };
const k8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));

// taneler: dairesel/elips taşlar (yükseklik ve renk dizine yazılır, sarmalı)
function taneler(n, adet, rMin, rMax, rnd, yaz) {
  for (let k = 0; k < adet; k++) {
    const cx = rnd() * n, cy = rnd() * n, r = rMin + (rMax - rMin) * Math.pow(rnd(), 1.6), e = 0.65 + rnd() * 0.5, a = rnd() * Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(r * 1.3), renk = rnd(), yuk = 0.6 + rnd() * 0.4;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const u = (dx * ca + dy * sa) / r, w = (-dx * sa + dy * ca) / (r * e), d = u * u + w * w;
      if (d > 1) continue;
      const x = (Math.floor(cx) + dx + n) % n, y = (Math.floor(cy) + dy + n) % n;
      yaz(y * n + x, Math.sqrt(1 - d) * yuk, renk);
    }
  }
}

// --- ASFALT (n px = 'metre' m): agrega taneleri bağlayıcı içinde; renk, pürüzlülük, normal ---
export function asfaltDokulari(n = 1024, metre = 3, tekrar = [1, 1]) {
  const rnd = rastgele(7), H = new Float32Array(n * n), C = new Float32Array(n * n).fill(-1);
  const px = n / metre / 1000; // mm başına piksel
  const ince = fbm(n, [[256, 0.5], [128, 0.3], [64, 0.2]], 3), buyuk = fbm(n, [[4, 0.6], [8, 0.4]], 5);
  // büyük taneler (8–16 mm), orta (4–8), ince kum
  taneler(n, Math.round(n * n / (px * px) / 260), 4 * px, 8 * px, rnd, (i, h, r) => { if (h > H[i]) { H[i] = h; C[i] = r; } });
  taneler(n, Math.round(n * n / (px * px) / 90), 1.5 * px, 3.5 * px, rnd, (i, h, r) => { const hh = h * 0.7; if (hh > H[i]) { H[i] = hh; C[i] = r; } });
  const harita = doldur(n, (i) => {
    const b = 0.22 + 0.025 * ince[i] + 0.02 * buyuk[i]; // bağlayıcı (bitüm + ince; eskimiş, gri)
    if (C[i] < 0 || H[i] < 0.18) return [k8(b), k8(b * 1.0), k8(b * 1.02)];
    const t = C[i], g = 0.29 + 0.15 * t + 0.03 * buyuk[i]; // taş: gri tonlar, birkaçı sıcak/kahve (düşük karşıtlık)
    const sic = t > 0.85 ? 0.035 : t < 0.1 ? -0.02 : 0;
    const kenar = Math.min(1, H[i] * 2.2); // tane kenarı bağlayıcıya karışır
    const m = (a, c) => a + (c - a) * kenar;
    return [k8(m(b, g + sic)), k8(m(b, g + sic * 0.4)), k8(m(b, g - sic * 0.5 + 0.01))];
  });
  const puruz = doldur(n, (i) => { const r = C[i] < 0 || H[i] < 0.18 ? 0.93 : 0.72 - 0.1 * H[i]; return [0, k8(r + 0.04 * ince[i]), 0]; });
  for (let i = 0; i < H.length; i++) H[i] = H[i] * 0.9 + ince[i] * 0.12 - (C[i] < 0 ? 0.08 : 0);
  return {
    map: dataDoku(harita, n, n, true, tekrar),
    roughnessMap: dataDoku(puruz, n, n, false, tekrar),
    normalMap: normalDoku(H, n, 1.5, tekrar),
  };
}

// --- ÇAKIL (banket) ---
export function cakilDokulari(n = 512, tekrar = [1, 1]) {
  const rnd = rastgele(11), H = new Float32Array(n * n), C = new Float32Array(n * n).fill(-1), ince = fbm(n, [[64, 0.6], [16, 0.4]], 9);
  taneler(n, 2600, 3, 9, rnd, (i, h, r) => { if (h > H[i]) { H[i] = h; C[i] = r; } });
  taneler(n, 9000, 1, 3, rnd, (i, h, r) => { if (h * 0.6 > H[i]) { H[i] = h * 0.6; C[i] = r; } });
  const harita = doldur(n, (i) => {
    if (C[i] < 0) { const t = 0.34 + 0.08 * ince[i]; return [k8(t * 1.05), k8(t * 0.97), k8(t * 0.86)]; } // toprak/toz
    const t = C[i], g = 0.38 + 0.32 * t; const sic = t > 0.6 ? 0.05 : 0;
    const k = Math.min(1, H[i] * 1.8) * (0.75 + 0.25 * ince[i]);
    return [k8(g * k + sic), k8(g * k + sic * 0.5), k8(g * k * 0.95)];
  });
  const puruz = doldur(n, (i) => [0, k8(0.88 - 0.12 * H[i]), 0]);
  return { map: dataDoku(harita, n, n, true, tekrar), roughnessMap: dataDoku(puruz, n, n, false, tekrar), normalMap: normalDoku(H, n, 3.5, tekrar) };
}

// --- BOZKIR (Doğubayazıt ovası: kuru ot, toprak, taşlar) ---
export function bozkirDokulari(n = 1024, tekrar = [1, 1], kuru = 0) {
  const rnd = rastgele(21), H = new Float32Array(n * n), ot = new Float32Array(n * n);
  const leke = fbm(n, [[4, 0.5], [8, 0.3], [16, 0.2]], 13), ince = fbm(n, [[128, 0.6], [64, 0.4]], 17), tas = new Float32Array(n * n).fill(-1);
  // ot öbekleri: ince çizgisel yapraklar (yukarıdan bakış: ışınsal kısa çizgiler)
  for (let k = 0; k < 2600; k++) {
    const cx = rnd() * n, cy = rnd() * n, yap = 6 + Math.floor(rnd() * 10), boy = 6 + rnd() * 10;
    for (let y = 0; y < yap; y++) {
      const a = rnd() * Math.PI * 2, L = boy * (0.5 + rnd() * 0.5);
      for (let t = 0; t < L; t += 0.7) {
        const x = Math.floor(cx + Math.cos(a) * t + n) % n, yy = Math.floor(cy + Math.sin(a) * t + n) % n, i = yy * n + x;
        ot[i] = Math.max(ot[i], 1 - t / L * 0.6); H[i] = Math.max(H[i], 0.5 * (1 - t / L));
      }
    }
  }
  taneler(n, 500, 2, 6, rnd, (i, h, r) => { if (h > H[i]) { H[i] = h; tas[i] = r; } });
  const harita = doldur(n, (i) => {
    const l = leke[i], t0 = [0.52, 0.45, 0.33], t1 = [0.42, 0.40, 0.27]; // toprak tonları (kuru bozkır)
    let c = t0.map((a, k) => a + (t1[k] - a) * l + (ince[i] - 0.5) * 0.06);
    if (ot[i] > 0) { const g = [0.58 - 0.12 * kuru, 0.53 - 0.05 * kuru, 0.30 - 0.04 * kuru].map((a) => a * (0.7 + 0.3 * ot[i])); const y = 0.45 + 0.4 * leke[i] * (1 - kuru); c = c.map((a, k) => a + (g[k] * (k === 1 ? 1 + 0.12 * y : 1) - a) * ot[i] * 0.85); }
    if (tas[i] >= 0) { const g = 0.45 + 0.25 * tas[i]; c = [g, g * 0.97, g * 0.92]; }
    return c.map(k8);
  });
  const puruz = doldur(n, () => [0, 240, 0]);
  return { map: dataDoku(harita, n, n, true, tekrar), roughnessMap: dataDoku(puruz, n, n, false, tekrar), normalMap: normalDoku(H, n, 2.5, tekrar) };
}

// --- SIVA (beyaz; renk malzemede ya da cephe tuvalinde): ince kumlu yüzey, hafif dalga ---
export function sivaDokulari(n = 512, tekrar = [1, 1]) {
  const rnd = rastgele(31), H = fbm(n, [[128, 0.35], [64, 0.25], [16, 0.15], [4, 0.1]], 23);
  for (let k = 0; k < 9000; k++) { const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n); H[y * n + x] -= 0.25 * rnd(); } // kum çukurcukları
  const harita = doldur(n, (i) => { const g = 0.93 + (H[i] - 0.45) * 0.12; return [k8(g), k8(g), k8(g)]; });
  return { map: dataDoku(harita, n, n, true, tekrar), normalMap: normalDoku(H, n, 1.2, tekrar) };
}

// --- KİLİT TAŞI (20×10 cm, şaşırtmalı; derz kumu, taş başına ton farkı, kenar pahı) ---
export function parkeDokulari(n = 1024, metre = 2, tekrar = [1, 1]) {
  const H = new Float32Array(n * n), harita = new Uint8Array(n * n * 4), ince = fbm(n, [[128, 0.6], [32, 0.4]], 41), leke = fbm(n, [[4, 0.6], [8, 0.4]], 43);
  const ppm = n / metre, en = 0.2 * ppm, boy = 0.1 * ppm, derz = 0.006 * ppm, pah = 0.012 * ppm;
  for (let y = 0; y < n; y++) {
    const sira = Math.floor(y / boy), ky = y - sira * boy;
    for (let x = 0; x < n; x++) {
      const kx0 = x + (sira % 2) * en * 0.5, kol = Math.floor(kx0 / en), kx = kx0 - kol * en;
      const d = Math.min(kx, en - kx, ky, boy - ky), i = y * n + x;
      const t = karma(kol, sira, 7), t2 = karma(kol, sira, 9);
      if (d < derz) { H[i] = 0; const g = 0.42 + 0.05 * ince[i]; harita.set([k8(g * 1.05), k8(g * 0.98), k8(g * 0.86), 255], i * 4); continue; }
      H[i] = Math.min(1, (d - derz) / pah) * 0.9 + ince[i] * 0.1;
      const g = (0.62 + 0.12 * t - 0.08 * leke[i]) * (0.94 + 0.06 * ince[i]), kir = 1 - 0.1 * t2;
      harita.set([k8(g * kir * 1.02), k8(g * kir * 0.99), k8(g * kir * 0.95), 255], i * 4);
    }
  }
  const puruz = doldur(n, (i) => [0, k8(0.86 + 0.08 * (1 - H[i])), 0]);
  return { map: dataDoku(harita, n, n, true, tekrar), roughnessMap: dataDoku(puruz, n, n, false, tekrar), normalMap: normalDoku(H, n, 4, tekrar) };
}

// --- MERMER (denizlik, basamak kaplaması): açık bej, ince damar ---
export function mermerDoku(n = 256, tekrar = [1, 1]) {
  const f = fbm(n, [[4, 0.5], [8, 0.3], [32, 0.2]], 51);
  const v = doldur(n, (i) => { const x = i % n, d = Math.abs(Math.sin((x / n) * 6.28 * 2 + f[i] * 9)); const dm = Math.pow(1 - d, 18) * 0.25; const g = 0.86 - dm + (f[i] - 0.5) * 0.04; return [k8(g), k8(g * 0.985), k8(g * 0.955)]; });
  return dataDoku(v, n, n, true, tekrar);
}

// tuval dokusu (yazı, levha)
export function tuvalDoku(w, h, ciz, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
