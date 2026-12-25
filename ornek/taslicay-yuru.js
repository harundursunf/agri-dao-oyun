// Taşlıçay yapılarının önündeki basamak, sahanlık ve döşemeler: çizilen üst yüzün tam üstünde yürünür (ayak taşa gömülmez).
// cizilendeYuru(zemin, grup, [[x0, z0, x1, z1], …]): kutuların içindeki yatık üçgenleri yüzey sayar.
// azami: araziden bundan yüksek yüz (saçak, çatı, duvar üstü) sayılmaz. Çatı ve bank gibi yüzler kutunun dışında bırakılır.
import * as THREE from './lib/three.module.js';

const H = 2, no = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H);

export function cizilendeYuru(zemin, grup, kutular, { azami = 1.35 } = {}) {
  if (!kutular.length || !zemin.yuzeyY) return 0;
  const kova = new Map(), sinir = kutular.reduce((s, k) => [Math.min(s[0], k[0]), Math.min(s[1], k[1]), Math.max(s[2], k[2]), Math.max(s[3], k[3])], [Infinity, Infinity, -Infinity, -Infinity]); let n = 0;
  grup.updateMatrixWorld(true); const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  grup.traverse((o) => {
    const p = o.isMesh && !o.isInstancedMesh ? o.geometry.attributes.position : null; if (!p?.array) return; const ix = o.geometry.index?.array, say = ix ? ix.length : p.count;
    for (let i = 0; i + 2 < say; i += 3) {
      for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(p, ix ? ix[i + j] : i + j).applyMatrix4(o.matrixWorld); const [a, b, c] = v, x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
      if (x1 < sinir[0] || x0 > sinir[2] || z1 < sinir[1] || z0 > sinir[3]) continue; const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z, ny = uz * wx - ux * wz, L = Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx); if (L < 1e-6 || Math.abs(ny) < 0.75 * L || L < 0.06 * Math.max(Math.hypot(ux, uz), Math.hypot(wx, wz), Math.hypot(ux - wx, uz - wz))) continue; // 6 cm'den dar yüz (boru, çıta) basılacak yer değil
     
      const mx = (a.x + b.x + c.x) / 3, mz = (a.z + b.z + c.z) / 3, h = (a.y + b.y + c.y) / 3 - zemin.y(mx, mz); if (h < -0.2 || h > azami || !kutular.some((k) => mx > k[0] && mx < k[2] && mz > k[1] && mz < k[3])) continue;
      const u = [a.x, a.y, a.z, ux, uy, uz, wx, wy, wz, ux * wz - wx * uz]; n++; for (let p = Math.floor(x0 / H); p <= Math.floor(x1 / H); p++) for (let q = Math.floor(z0 / H); q <= Math.floor(z1 / H); q++) { const k = p * 65536 + q, l = kova.get(k); if (l) l.push(u); else kova.set(k, [u]); }
    }
  });
  if (!n) return 0; const eski = zemin.yuzeyY;
  zemin.yuzeyY = (x, z, ...k) => {
    let y = eski.call(zemin, x, z, ...k); const l = kova.get(no(x, z)); if (!l) return y;
    for (const u of l) { const dx = x - u[0], dz = z - u[2], s = (dx * u[8] - u[6] * dz) / u[9], t = (u[3] * dz - dx * u[5]) / u[9]; if (s < -1e-3 || t < -1e-3 || s + t > 1.001) continue; const h = u[1] + s * u[4] + t * u[7]; if (h > y) y = h; }
    return y;
  };
  return n;
}

// parca: [ax, az, bx, bz, yarıçap] doğru parçaları; araba da yaya da içinden geçmez
export function katiEkle(zemin, parca) {
  if (!parca.length) return 0; const G = 8, kova = new Map(), k1 = (x, z) => Math.floor(x / G) * 65536 + Math.floor(z / G), eski = zemin.engelMi;
  for (const e of parca) { const [a, b, c, d, r] = e; for (let p = Math.floor((Math.min(a, c) - r) / G); p <= Math.floor((Math.max(a, c) + r) / G); p++) for (let q = Math.floor((Math.min(b, d) - r) / G); q <= Math.floor((Math.max(b, d) + r) / G); q++) { const k = p * 65536 + q, l = kova.get(k); if (l) l.push(e); else kova.set(k, [e]); } }
  zemin.engelMi = (x, z, ...k) => { const l = kova.get(k1(x, z)); if (l) for (const [a, b, c, d, r] of l) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), ex = a + dx * t - x, ez = b + dz * t - z; if (ex * ex + ez * ez < r * r) return true; } return eski ? eski.call(zemin, x, z, ...k) : false; };
  return parca.length;
}
