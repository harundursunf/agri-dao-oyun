// Verilen noktaların 50 × 50 m'lik uydu kırpmalarını tek resimde dizer (cami, okul adaylarına toplu bakmak için).
// node araclar/ilce-koy-kirp.mjs <ilçe> <çıktı.jpg> <liste.json: [{ad,x,z,p?}]> [sütun=5] [kenar=60 m]
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { KOK, ilceAc } from './ilce-ortak.mjs'; import { sharp } from './uydu-ortak.mjs';
const [kod, cik, liste, SU = '5', KE = '60'] = process.argv.slice(2), { latlon } = await ilceAc(kod), L = JSON.parse(fs.readFileSync(liste, 'utf8')), Z = 19, E = +KE, P = 300, N = +SU; os.setPriority(os.constants.priority.PRIORITY_LOW); sharp.cache(false); sharp.concurrency(1);
const M = (x, z) => { const [lat, lon] = latlon(x, z), n = 256 * 2 ** Z, s = Math.sin((lat * Math.PI) / 180); return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; }, KARO = path.join(KOK, 'ciktilar/mahalle/karo/bing');
const par = []; for (const [i, q] of L.entries()) {
  const x0 = q.x - E / 2, z0 = q.z - E / 2, [ax, ay] = M(x0, z0), [bx, by] = M(x0 + E, z0 + E), kx = Math.floor(ax / 256), ky = Math.floor(ay / 256), sx = Math.floor(bx / 256), sy = Math.floor(by / 256), K = [];
  for (let y = ky; y <= sy; y++) for (let x = kx; x <= sx; x++) { const f = path.join(KARO, `${Z}-${x}-${y}.jpg`); if (fs.existsSync(f)) K.push({ input: f, left: (x - kx) * 256, top: (y - ky) * 256 }); }
  const W = (sx - kx + 1) * 256, H = (sy - ky + 1) * 256, t = await sharp({ create: { width: W, height: H, channels: 3, background: '#202020' } }).composite(K).raw().toBuffer({ resolveWithObject: true });
  const yol = q.p ? `<path d="${q.p.map(([x, z], j) => (j ? 'L' : 'M') + (((x - x0) / E) * P).toFixed(1) + ' ' + (((z - z0) / E) * P).toFixed(1)).join('')}Z" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="1"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${P}" height="${P}">${yol}<rect width="${P}" height="${P}" fill="none" stroke="#000" stroke-width="2"/><text x="5" y="16" font-size="14" font-weight="bold" fill="#ff0" stroke="#000" stroke-width="0.5" font-family="Arial">${q.ad}</text></svg>`;
  const k = await sharp(t.data, { raw: { width: W, height: H, channels: t.info.channels } }).removeAlpha().extract({ left: Math.round(ax - kx * 256), top: Math.round(ay - ky * 256), width: Math.round(bx - ax), height: Math.round(by - ay) }).resize(P, P, { fit: 'fill', kernel: 'cubic' }).png().toBuffer();
  par.push({ input: await sharp(k).composite([{ input: Buffer.from(svg) }]).png().toBuffer(), left: (i % N) * P, top: Math.floor(i / N) * P });
}
await sharp({ create: { width: N * P, height: Math.ceil(L.length / N) * P, channels: 3, background: '#000' } }).composite(par).jpeg({ quality: 88 }).toFile(cik); console.log(cik, L.length);
