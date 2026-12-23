// Cadde şeridi: uydu görüntüsünü parçanın çerçevesinde büyütür ve gölgeleri açar (yol kenarı, refüj, ağaç, park eden araç okumak için).
// Kullanım: node araclar/cadde-serit.mjs <mahalle> <parça-id> [--v -18,22] [--olcek 15] [--gama 2.2]
//   Parça iki yarıya bölünür, alt alta tek resim. Izgara 5 m, yazılar parçanın yerel u / v metresi. İki sarı çizgi: OSM yol eksenleri.
// Çıktı: ciktilar/mahalle/<mahalle>/serit-<id>.jpg
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, donukGoruntu } from './uydu-ortak.mjs';
import { yollariDuzelt } from '../ornek/mahalle.js';

const arg = process.argv.slice(2), deger = (b, v) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : v);
const [MAH, PID] = arg, oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri', f), 'utf8'));
const dosya = oku(`mahalle/${MAH}.json`), parca = dosya.parcalar.find((p) => p.id === PID);
if (!parca) { console.error('parça yok: ' + PID); process.exit(1); }
const [V0, V1] = deger('--v', '-18,22').split(',').map(Number), S = +deger('--olcek', 15), GAMA = +deger('--gama', 2.2);
const sehir = oku('sehir.json'); yollariDuzelt(sehir, [dosya, oku('mahalle/yollar.json')]);
const orta = (parca.alan[0] + parca.alan[2]) / 2, resimler = [];
for (const [u0, u1] of [[parca.alan[0] - 2, orta + 2], [orta - 2, parca.alan[2] + 2]]) {
  const { goruntu, W, H, D, pik } = await donukGoruntu(parca.merkez[0], parca.merkez[1], parca.aci, [u0, V0, u1, V1], S);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
  const yazi = (x, y, t) => `<text x="${x}" y="${y}" font-size="15" fill="#fff" font-family="Arial" font-weight="bold" stroke="#000" stroke-width="0.8">${t}</text>`;
  for (let g = Math.ceil(u0 / 5) * 5; g <= u1; g += 5) { const [x] = pik(g, 0); svg += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#fff" stroke-opacity="0.28"/>` + (g % 10 ? '' : yazi(x + 2, 14, g)); }
  for (let g = Math.ceil(V0 / 5) * 5; g <= V1; g += 5) { const [, y] = pik(0, g); svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#fff" stroke-opacity="${g ? 0.28 : 0.6}"/>` + yazi(2, y - 2, g); }
  for (const y of sehir.yollar) { let d = '', ic = false; for (let i = 0; i < y.p.length; i += 2) { const [u, v] = D.yerel(y.p[i], y.p[i + 1]), [a, b] = pik(u, v); if (u > u0 - 60 && u < u1 + 60 && v > V0 - 40 && v < V1 + 40) ic = true; d += (i ? 'L' : 'M') + a.toFixed(1) + ' ' + b.toFixed(1); } if (ic) svg += `<path d="${d}" fill="none" stroke="#ffe14a" stroke-width="1.5" stroke-dasharray="6 5"/>`; }
  resimler.push({ input: await sharp(await sharp(goruntu).gamma(1, GAMA).toBuffer()).composite([{ input: Buffer.from(svg + '</svg>') }]).toBuffer(), W, H });
}
const W = Math.max(...resimler.map((r) => r.W)), H = resimler[0].H, cikti = path.join(KOK, 'ciktilar/mahalle', MAH, `serit-${PID}.jpg`);
await sharp({ create: { width: W, height: H * 2 + 10, channels: 3, background: '#000' } }).composite(resimler.map((r, i) => ({ input: r.input, left: 0, top: i * (H + 10) }))).jpeg({ quality: 88 }).toFile(cikti);
console.log(`${W}×${H * 2 + 10} → ${path.relative(KOK, cikti)}`);
