// Şehrin tamamını kaplayan tek ağı (kaldırım gibi) karolara böler: görünmeyen karo çizilmez. Köşe verisi kopyalanmaz, bütün karolar aynı
// öznitelikleri kullanır; yalnız dizin karoya göre sıralanır ve her karo kendi aralığını (drawRange) çizer.
// Dönen geometriler tek tek dispose edilmez (öznitelikler ortak).
import * as THREE from './lib/three.module.js';

export function agParcala(g, boyut = 512) {
  const P = g.attributes.position.array, I = g.index?.array; if (!I) return [g];
  const m = new Map(), n = I.length / 3, no = new Uint16Array(n), say = [];
  for (let t = 0; t < n; t++) {
    const k = I[t * 3] * 3, a = Math.floor(P[k] / boyut) * 65536 + Math.floor(P[k + 2] / boyut); let q = m.get(a);
    if (q === undefined) { m.set(a, (q = say.length)); say.push(0); } no[t] = q; say[q]++;
  }
  if (say.length < 2) return [g];
  const bas = [0]; for (const s of say) bas.push(bas.at(-1) + s);
  const D = new I.constructor(I.length), yer = bas.slice(0, -1); // karo içinde özgün üçgen sırası korunur
  for (let t = 0; t < n; t++) { const h = yer[no[t]]++ * 3; D[h] = I[t * 3]; D[h + 1] = I[t * 3 + 1]; D[h + 2] = I[t * 3 + 2]; }
  const dizin = new THREE.BufferAttribute(D, 1);
  return say.map((s, q) => {
    const y = new THREE.BufferGeometry(), a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (const [ad, o] of Object.entries(g.attributes)) y.setAttribute(ad, o);
    y.setIndex(dizin); y.setDrawRange(bas[q] * 3, s * 3);
    for (let h = bas[q] * 3; h < bas[q + 1] * 3; h++) for (let e = 0; e < 3; e++) { const v = P[D[h] * 3 + e]; if (v < a[e]) a[e] = v; if (v > b[e]) b[e] = v; }
    y.boundingSphere = new THREE.Sphere(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2);
    return y;
  });
}
