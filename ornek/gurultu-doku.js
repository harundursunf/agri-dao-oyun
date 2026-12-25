// Yüzey pürüzünün (stiller/ortak.js: dkN, dkF) telefon için hazır resimleri. Aynı pürüz telefonda her noktada yüzlerce işlemle
// hesaplanıyordu: Redmi Note 9S'te çarşıda bir kare 108 ms, resimden okununca 61 ms (25 Aralık 2026, araclar/telefon-olc.mjs).
// uDkN: 256×256 kafes, değerleri dkH ile aynı; yumuşatma eğrisi uv'ye uygulanır, aradaki geçişi ekran kartı yapar (tek okuma).
// uDkF: dört katlı toplam (dkF) 32 birimde bir yinelenen tek resim. Uzakta küçültülmüş boyu okunur: titremez.
import * as THREE from './lib/three.module.js';

const kesir = (v) => v - Math.floor(v);
function dkH(x, y) { let a = kesir(x * 0.1031), b = kesir(y * 0.1031), c = a; const k = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += k; b += k; c += k; return kesir((a + b) * c); }
const K = 256, N = 512, F = 32;
const resim = (v, n, ayar) => { const t = new THREE.DataTexture(v, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; Object.assign(t, ayar); t.needsUpdate = true; return t; };
let U = null;
export function gurultuU() {
  if (U) return U;
  const L = new Float32Array(K * K), g = new Uint8Array(K * K); for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) g[y * K + x] = Math.round((L[y * K + x] = dkH(x, y)) * 255);
  const v = new Uint8Array(N * N), T = new Float32Array(N * N);
  for (let o = 0, a = 0.5; o < 4; o++, a *= 0.5) { // her kat kendi periyodunda döner, kafesin ayrı bir köşesinden okunur
    const P = F << o, ox = o * 53, oy = o * 91, al = (i, j) => L[(((j % P) + oy) & 255) * K + (((i % P) + ox) & 255)];
    for (let y = 0; y < N; y++) { const py = (y + 0.5) / N * P, j = Math.floor(py), w = py - j, s = w * w * (3 - 2 * w);
      for (let x = 0; x < N; x++) { const px = (x + 0.5) / N * P, i = Math.floor(px), u = px - i, r = u * u * (3 - 2 * u), p = al(i, j), q = al(i, j + 1); T[y * N + x] += a * ((p + (al(i + 1, j) - p) * r) * (1 - s) + (q + (al(i + 1, j + 1) - q) * r) * s); } }
  }
  for (let i = 0; i < N * N; i++) v[i] = Math.round(T[i] * 255);
  U = { uDkN: { value: resim(g, K, { minFilter: THREE.LinearFilter, generateMipmaps: false }) }, uDkF: { value: resim(v, N, { minFilter: THREE.LinearMipmapNearestFilter, generateMipmaps: true }) } };
  return U;
}
// dkNh / dkFh: hesapla (tümsek yüksekliği gibi türevi alınan yerler: 8 bitlik resim yakında basamak basamak görünür)
export const GURULTU_GLSL = `uniform sampler2D uDkN; uniform sampler2D uDkF;
        float dkNh(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
          return mix(mix(dkH(i), dkH(i + vec2(1.0, 0.0)), u.x), mix(dkH(i + vec2(0.0, 1.0)), dkH(i + vec2(1.0, 1.0)), u.x), u.y); }
        float dkFh(vec2 p) { float t = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { t += a * dkNh(p); p = p * 2.03 + 7.1; a *= 0.5; } return t; }
        float dkN(vec2 p) { vec2 i = floor(p), u = fract(p); return texture2D(uDkN, (i + u * u * (3.0 - 2.0 * u) + 0.5) / ${K}.0).r; }
        float dkF(vec2 p) { return texture2D(uDkF, p / ${F}.0).r; }`;
