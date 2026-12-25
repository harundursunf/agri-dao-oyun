// İlçe uydu karoları (Bing). node araclar/ilce-uydu.mjs <ilçe> <Z> x0 z0 x1 z1 : eksik karoları ciktilar/mahalle/karo/bing/ önbelleğine indirir.
// Mozaik: python araclar/ilce-mozaik.py <ilçe> <Z> x0 z0 x1 z1 <piksel/m> <çıktı.jpg|.npy>
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), [ad, zz, ...k] = process.argv.slice(2), Z = +zz, [x0, z0, x1, z1] = k.map(Number);
const { default: I } = await import(`./ilce/${ad}.mjs`), n = 256 * 2 ** Z;
const mer = (x, z) => { const la = I.lat0 - z / I.mlat, lo = I.lon0 + x / I.mlon, s = Math.sin((la * Math.PI) / 180); return [((lo + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
const qk = (x, y) => { let q = ''; for (let i = Z; i > 0; i--) { const m = 1 << (i - 1); q += (x & m ? 1 : 0) + (y & m ? 2 : 0); } return q; };
const [ax, ay] = mer(x0, z0), [bx, by] = mer(x1, z1), K = path.join(KOK, 'ciktilar/mahalle/karo/bing'), L = []; let top = 0, bozuk = 0;
fs.mkdirSync(K, { recursive: true });
for (let y = Math.floor(ay / 256); y <= Math.floor(by / 256); y++) for (let x = Math.floor(ax / 256); x <= Math.floor(bx / 256); x++) { top++; const f = path.join(K, `${Z}-${x}-${y}.jpg`); if (!fs.existsSync(f)) L.push([x, y, f]); }
console.log(`karo ${top}, eksik ${L.length}`);
await Promise.all(Array.from({ length: 10 }, async () => {
  for (let q; (q = L.pop());) { let ok = false; for (let d = 0; d < 3 && !ok; d++) try { const r = await fetch(`https://ecn.t${(q[0] + q[1]) % 4}.tiles.virtualearth.net/tiles/a${qk(q[0], q[1])}.jpeg?g=14000`, { signal: AbortSignal.timeout(20000) }); if (r.ok) { fs.writeFileSync(q[2], Buffer.from(await r.arrayBuffer())); ok = true; } } catch { await new Promise((c) => setTimeout(c, 800 * (d + 1))); } if (!ok) bozuk++; }
}));
console.log('inmeyen', bozuk);
