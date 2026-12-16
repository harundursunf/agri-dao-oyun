// three.js BufferGeometry hesaplarının hızlı ve bit bit aynı karşılıkları (Vector3 ve özellik erişimcileri yok, doğrudan diziler).
// Hiçbir şey içe aktarmaz: sahne.js bunları yazıya çevirip arazi işçisine (Web Worker) de gönderir.

// three.js computeVertexNormals ile aynı hesap: aynı sıra, aynı float32 yuvarlama (sonuç bit bit aynı), doğrudan dizilerle
export function normalHesap(P, I, m) {
  const n = new Float32Array(P.length);
  for (let q = 0; q < m; q += 3) {
    const a = I[q] * 3, b = I[q + 1] * 3, c = I[q + 2] * 3;
    const cbx = P[c] - P[b], cby = P[c + 1] - P[b + 1], cbz = P[c + 2] - P[b + 2], abx = P[a] - P[b], aby = P[a + 1] - P[b + 1], abz = P[a + 2] - P[b + 2];
    const x = cby * abz - cbz * aby, y = cbz * abx - cbx * abz, z = cbx * aby - cby * abx;
    // three gibi: üç köşenin normali önce okunur, sonra yazılır
    const ax = n[a] + x, ay = n[a + 1] + y, az = n[a + 2] + z, bx = n[b] + x, by = n[b + 1] + y, bz = n[b + 2] + z, cx = n[c] + x, cy = n[c + 1] + y, cz = n[c + 2] + z;
    n[a] = ax; n[a + 1] = ay; n[a + 2] = az; n[b] = bx; n[b + 1] = by; n[b + 2] = bz; n[c] = cx; n[c + 1] = cy; n[c + 2] = cz;
  }
  for (let o = 0; o < n.length; o += 3) {
    const x = n[o], y = n[o + 1], z = n[o + 2], s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[o] = x * s; n[o + 1] = y * s; n[o + 2] = z * s;
  }
  return n;
}
// three.js computeBoundingSphere ile aynı: [merkez x, y, z, yarıçap]
export function kureHesap(P) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let o = 0; o < P.length; o += 3) {
    x0 = Math.min(x0, P[o]); y0 = Math.min(y0, P[o + 1]); z0 = Math.min(z0, P[o + 2]);
    x1 = Math.max(x1, P[o]); y1 = Math.max(y1, P[o + 1]); z1 = Math.max(z1, P[o + 2]);
  }
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  let r2 = 0;
  for (let o = 0; o < P.length; o += 3) { const dx = cx - P[o], dy = cy - P[o + 1], dz = cz - P[o + 2]; r2 = Math.max(r2, dx * dx + dy * dy + dz * dz); }
  return [cx, cy, cz, Math.sqrt(r2)];
}
// three.js translate(x, y, z) sonrası: konum (x + tx), normaller birim matrisle çarpılıp yeniden birime indirilir (applyNormalMatrix).
// Aynı işlem sırası (1·x + 0·y + 0·z …) ve float32 yuvarlamasıyla.
export function kaydirHesap(P, N, tx, ty, tz) {
  for (let o = 0; o < P.length; o += 3) {
    const x = P[o], y = P[o + 1], z = P[o + 2];
    P[o] = 1 * x + 0 * y + 0 * z + tx; P[o + 1] = 0 * x + 1 * y + 0 * z + ty; P[o + 2] = 0 * x + 0 * y + 1 * z + tz;
  }
  if (!N) return;
  for (let o = 0; o < N.length; o += 3) {
    const x0 = N[o], y0 = N[o + 1], z0 = N[o + 2];
    const x = 1 * x0 + 0 * y0 + 0 * z0, y = 0 * x0 + 1 * y0 + 0 * z0, z = 0 * x0 + 0 * y0 + 1 * z0, s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[o] = x * s; N[o + 1] = y * s; N[o + 2] = z * s;
  }
}
