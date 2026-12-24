// Elle verilen alanlarda (havalimanı, büyük otopark) araziyi verilen kota düzler. node araclar/ilce-duzle.mjs <ilçe>   Alanlar: araclar/ilce/<ilçe>/duz.mjs (yoksa bir şey yapmaz)
//   Her alan: { p: [[x, z], …], kot(x, z), omuz: bu uzaklığa kadar aynı kot (m), solma: sonra bu uzunlukta araziye döner }. Kaç kez koşulursa koşulsun ilk hâlden (önbellekteki kopya) başlar.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), uz = (x, z, p) => { let c = false, e = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(ax + dx * t - x, az + dz * t - z)); if ((bz > z) !== (az > z) && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) c = !c; } return c ? 0 : e; };
export async function duzle(kod, zemin, ortu, m) { // zemin (Float32Array) ve ortu (Uint8Array) yerinde değişir
  const f = path.join(KOK, 'araclar/ilce', kod, 'duz.mjs'); if (!fs.existsSync(f)) return null; const D = await import(pathToFileURL(f).href); let n = 0, en = 0, or = 0;
  const K = D.alanlar.map((a) => { const x = a.p.map((q) => q[0]), z = a.p.map((q) => q[1]), y = a.omuz + a.solma; return { ...a, k: [Math.min(...x) - y, Math.min(...z) - y, Math.max(...x) + y, Math.max(...z) + y] }; });
  for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
    const x = m.x0 + i * m.dx, z = m.z0 + j * m.dz, k = j * m.nx + i; let w = 0, t = 0, enW = 0;
    for (const a of K) { if (x < a.k[0] || x > a.k[2] || z < a.k[1] || z > a.k[3]) continue; const d = uz(x, z, a.p), q = Math.max(0, Math.min(1, 1 - (d - a.omuz) / a.solma)), s = q * q * (3 - 2 * q); if (!s) continue; const g = s / (0.5 + d) ** 2; w += g; t += g * a.kot(x, z); enW = Math.max(enW, s); }
    if (w) { const y = zemin[k] + (t / w - zemin[k]) * enW; en = Math.max(en, Math.abs(y - zemin[k])); zemin[k] = y; n++; }
    if (ortu && D.ortu) { const s = D.ortu(x, z, ortu[k]); if (s !== ortu[k]) { ortu[k] = s; or++; } }
  }
  const yol = D.sonra ? await D.sonra(zemin, m) : undefined; // ilçenin son dokunuşu (yollar)
  return { hucre: n, enCok: +en.toFixed(1), ortu: or, yol };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const kod = process.argv[2], V = path.join(KOK, 'ornek/veri', kod ?? '?'), O = path.join(KOK, 'ciktilar/onbellek', kod ?? '?'); if (!kod || !fs.existsSync(V)) { console.error('kullanım: node araclar/ilce-duzle.mjs <ilçe>'); process.exit(1); }
  const ham = (f) => { const y = path.join(O, 'duz-oncesi-' + f); if (!fs.existsSync(y)) fs.copyFileSync(path.join(V, f), y); return fs.readFileSync(y); }, m = JSON.parse(fs.readFileSync(path.join(V, 'meta.json'), 'utf8')).yakin;
  const b = ham('yakin.bin'), z = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), o = new Uint8Array(ham('yakin-ortu.bin')); if (z.length !== m.nx * m.nz) throw new Error('yakin.bin boyu uymuyor');
  console.log(JSON.stringify(await duzle(kod, z, o.length === z.length ? o : null, m)), 'örtü boyu', o.length === z.length); fs.writeFileSync(path.join(V, 'yakin.bin'), Buffer.from(z.buffer)); if (o.length === z.length) fs.writeFileSync(path.join(V, 'yakin-ortu.bin'), o);
}
