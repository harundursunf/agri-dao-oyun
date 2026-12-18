// Köy çalışması için uydu karşılaştırması: köyün uydu görüntüsü + üstünde oyundaki köy binaları (Microsoft tabanları / OSM).
// Kullanım: node araclar/koy-uydu.mjs <köy adı> [yarıçap=300] [bing|esri] [--yalin] [--izgara 50]
// Çıktı: ciktilar/koy-uydu/<köy>/{uydu-<kaynak>.png, oyun-<kaynak>.png}
//   mavi = ev, turuncu = ahır, yeşil = cami, mor = okul, beyaz nokta = köy merkezi (OSM), açık mavi çizgi = yol.
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), bayrak = (b) => arg.includes(b), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const duz = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const [AD, RS = '300', KAYNAK = 'bing'] = duz;
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.json'), 'utf8'));
const koy = veri.koyler.find((k) => k.ad === AD || k.adKu === AD || k.id === AD);
if (!koy) { console.error('köy yok: ' + AD); process.exit(1); }
const R = +RS;
// merkez: binaların ağırlık merkezi (OSM noktası bazen köyün kenarında)
let sx = 0, sz = 0, n = 0;
for (const b of koy.binalar) for (const [x, z] of b.p) { sx += x; sz += z; n++; }
const CX = deger('--x') ? +deger('--x') : n ? sx / n : koy.x, CZ = deger('--z') ? +deger('--z') : n ? sz / n : koy.z;
const M = await mozaik(CX - R, CZ - R, CX + R, CZ + R, { kaynak: KAYNAK }), { W, H, px } = M;
const uydu = await sharp(M.veri, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
const m2px = W / (2 * R);
const yolS = (p) => p.map(([x, z], i) => { const [u, v] = px(x, z); return (i ? 'L' : 'M') + u.toFixed(1) + ' ' + v.toFixed(1); }).join('');
const kutuda = (p, pay = 40) => p.some(([x, z]) => Math.abs(x - CX) < R + pay && Math.abs(z - CZ) < R + pay);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
if (!bayrak('--yalin')) {
  for (const y of veri.yollar) if (kutuda(y.n)) svg += `<path d="${yolS(y.n)}" fill="none" stroke="#7fe0ff" stroke-width="1.6"/>`;
  const renk = { ev: '#41a6ff', ahir: '#ff9a2e', cami: '#3dff6e', okul: '#c77dff' };
  for (const b of koy.binalar) svg += `<path d="${yolS(b.p)}Z" fill="none" stroke="${renk[b.tur] ?? '#fff'}" stroke-width="1.8"/>`;
  const [ku, kv] = px(koy.x, koy.z);
  svg += `<circle cx="${ku}" cy="${kv}" r="6" fill="#fff" stroke="#000"/>`;
}
const IZ = +(deger('--izgara') ?? 50);
for (let g = Math.ceil((CX - R) / IZ) * IZ; g <= CX + R; g += IZ) { const [u] = px(g, CZ); svg += `<line x1="${u}" y1="0" x2="${u}" y2="${H}" stroke="#fff" stroke-opacity="0.3" stroke-dasharray="4 6"/><text x="${u + 3}" y="14" font-size="13" fill="#fff" font-family="Arial" stroke="#000" stroke-width="0.6">${Math.round(g)}</text>`; }
for (let g = Math.ceil((CZ - R) / IZ) * IZ; g <= CZ + R; g += IZ) { const [, v] = px(CX, g); svg += `<line x1="0" y1="${v}" x2="${W}" y2="${v}" stroke="#fff" stroke-opacity="0.3" stroke-dasharray="4 6"/><text x="3" y="${v - 3}" font-size="13" fill="#fff" font-family="Arial" stroke="#000" stroke-width="0.6">${Math.round(g)}</text>`; }
svg += '</svg>';
const CIK = path.join(KOK, 'ciktilar/koy-uydu', koy.ad ?? koy.id); fs.mkdirSync(CIK, { recursive: true });
await sharp(uydu).toFile(path.join(CIK, `uydu-${KAYNAK}.png`));
await sharp(uydu).composite([{ input: Buffer.from(svg) }]).toFile(path.join(CIK, `oyun-${KAYNAK}.png`));
console.log(`${koy.ad} (${koy.binalar.length} bina) merkez ${CX.toFixed(0)},${CZ.toFixed(0)} · ${W}×${H} px (${m2px.toFixed(2)} px/m) → ${CIK}`);
