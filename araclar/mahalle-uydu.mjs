// Mahalle çalışması için uydu karşılaştırması: uydu görüntüsünün üstüne oyundaki binaları ve yolları çizer.
// Kullanım: node araclar/mahalle-uydu.mjs <ad> <x> <z> [yarıçap=250] [kaynak=bing|esri] [--yalin] [--izgara 50] [--cikti ad]
//          [--duzen ornek/veri/duzen/<bölge>.json]
//   x, z: oyun koordinatı (saray merkezli metre; x doğu, z güney). Çıktı: ciktilar/mahalle/<ad>/{uydu,oyun}.png
//   Renkler: kırmızı = üretilmiş dolgu (u-), mavi = Microsoft tabanı (m-), sarı dolu = OSM binası (o-),
//   yeşil = düzen dosyasındaki el çizimi bina, sarı çizgi = yol ekseni, turuncu = yol kenarı (genişliğe göre).
//   Izgara çizgileri 50 m'de bir, köşelerde oyun koordinatı yazar (el çiziminde konum okumak için).
// Karolar araclar/uydu-ortak.mjs'te (ciktilar/mahalle/karo/ altında saklanır). Caddeye hizalı çizim görünümü: mahalle-iz.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), bayrak = (b) => arg.includes(b), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const duz = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const [AD, XS, ZS, RS = '250', KAYNAK = 'bing'] = duz;
if (!AD || XS == null || ZS == null) { console.error('kullanım: node araclar/mahalle-uydu.mjs <ad> <x> <z> [yarıçap] [bing|esri] [--yalin] [--izgara 50] [--cikti ad] [--duzen dosya]'); process.exit(1); }
const CX = +XS, CZ = +ZS, R = +RS;
const M = await mozaik(CX - R, CZ - R, CX + R, CZ + R, { kaynak: KAYNAK }), { W, H, px } = M;
const uydu = await sharp(M.veri, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();

// --- oyun verisi ---
const sehir = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/sehir.json'), 'utf8'));
const duzenYolu = deger('--duzen');
const duzen = duzenYolu ? JSON.parse(fs.readFileSync(duzenYolu, 'utf8')) : null;
const silinen = new Set(duzen?.silinen ?? []);
const kutuda = (p, pay = 40) => { for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - CX) < R + pay && Math.abs(p[i + 1] - CZ) < R + pay) return true; return false; };
const yol = (p) => { let d = ''; for (let i = 0; i < p.length; i += 2) { const [u, v] = px(p[i], p[i + 1]); d += (i ? 'L' : 'M') + u.toFixed(1) + ' ' + v.toFixed(1); } return d; };
const m2px = W / (2 * R);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
if (!bayrak('--yalin')) {
  for (const y of sehir.yollar) if (kutuda(y.p)) svg += `<path d="${yol(y.p)}" fill="none" stroke="#ff9a2e" stroke-opacity="0.28" stroke-width="${(y.g * m2px).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const y of sehir.yollar) if (kutuda(y.p)) svg += `<path d="${yol(y.p)}" fill="none" stroke="#ffe14a" stroke-width="1.6"/>`;
  for (const b of sehir.binalar) {
    if (!kutuda(b.p) || silinen.has(b.id)) continue;
    const c = b.ozel ? '#ff4df0' : b.id[0] === 'u' ? '#ff3b3b' : b.id[0] === 'm' ? '#41a6ff' : '#ffd400';
    svg += `<path d="${yol(b.p)}Z" fill="${b.id[0] === 'o' ? c : 'none'}" fill-opacity="0.25" stroke="${c}" stroke-width="2"/>`;
  }
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (b.taban?.length >= 6 && kutuda(b.taban))
    svg += `<path d="${yol(b.taban)}Z" fill="#3dff6e" fill-opacity="0.18" stroke="#3dff6e" stroke-width="2"/><text x="${px(b.taban[0], b.taban[1])[0]}" y="${px(b.taban[0], b.taban[1])[1]}" font-size="13" fill="#3dff6e" font-family="Arial">${b.kat ?? ''}</text>`;
}
// ızgara (varsayılan 50 m)
const IZ = +(deger('--izgara') ?? 50);
for (let g = Math.ceil((CX - R) / IZ) * IZ; g <= CX + R; g += IZ) { const [u] = px(g, CZ); svg += `<line x1="${u}" y1="0" x2="${u}" y2="${H}" stroke="#fff" stroke-opacity="0.35" stroke-dasharray="4 6"/><text x="${u + 3}" y="14" font-size="13" fill="#fff" font-family="Arial" stroke="#000" stroke-width="0.6">${g}</text>`; }
for (let g = Math.ceil((CZ - R) / IZ) * IZ; g <= CZ + R; g += IZ) { const [, v] = px(CX, g); svg += `<line x1="0" y1="${v}" x2="${W}" y2="${v}" stroke="#fff" stroke-opacity="0.35" stroke-dasharray="4 6"/><text x="3" y="${v - 3}" font-size="13" fill="#fff" font-family="Arial" stroke="#000" stroke-width="0.6">${g}</text>`; }
svg += '</svg>';

const CIK = path.join(KOK, 'ciktilar/mahalle', AD); fs.mkdirSync(CIK, { recursive: true });
const ADI = deger('--cikti') ?? `oyun-${KAYNAK}`;
if (!deger('--cikti')) await sharp(uydu).toFile(path.join(CIK, `uydu-${KAYNAK}.png`));
await sharp(uydu).composite([{ input: Buffer.from(svg) }]).toFile(path.join(CIK, `${ADI}.png`));
console.log(`${W}×${H} px (${(m2px).toFixed(2)} px/m) → ${CIK}`);
