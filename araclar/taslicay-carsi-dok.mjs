// Çarşı binalarını (oyundaki tabanlarıyla) ve arazi kotlarını kamera çözümü için döker: node araclar/taslicay-carsi-dok.mjs → ciktilar/ilce-video/taslicay/carsi-bina.json
import fs from 'node:fs'; import { sehirKur, orta } from './taslicay-carsi-oku.mjs';
const V = 'ornek/veri/taslicay/', m = JSON.parse(fs.readFileSync(V + 'meta.json')).yakin, B = fs.readFileSync(V + 'yakin.bin'), h = new Float32Array(B.buffer, B.byteOffset, B.byteLength / 4);
export const zeminY = (x, z) => { const a = (x - m.x0) / m.dx, c = (z - m.z0) / m.dz, i = Math.floor(a), j = Math.floor(c), u = a - i, v = c - j, k = j * m.nx + i; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + m.nx] * (1 - u) + h[k + m.nx + 1] * u) * v; };
if (process.argv[1]?.endsWith('taslicay-carsi-dok.mjs')) {
  const S = sehirKur(), L = []; for (const b of S.binalar) { const [x, z] = orta(b.p); if (x < -560 || x > 420 || z < -620 || z > 330) continue; const y = []; for (let i = 0; i < b.p.length; i += 2) y.push(+zeminY(b.p[i], b.p[i + 1]).toFixed(2)); L.push({ id: b.id, x: +x.toFixed(1), z: +z.toFixed(1), kat: b.kat, duk: b.dukkan ? 1 : 0, p: b.p, y }); }
  fs.writeFileSync('ciktilar/ilce-video/taslicay/carsi-bina.json', JSON.stringify(L)); console.log(L.length, 'bina', m);
}
