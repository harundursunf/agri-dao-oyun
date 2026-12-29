// Doğubayazıt'ın gerçek yer rengi, 1. adım: Sentinel-2 L2A'nın kırmızı, yeşil, mavi bantlarından yalnız ilçe kutusu → ciktilar/bazit/s2/*.bin
//   node araclar/bazit-yer-renk.mjs && python -I araclar/bazit-yer-renk.py --yaz     İndirme ~40 MB; dosya varsa yeniden inmez. 2. adım (ortanca, eğim düzeltmesi, paket) .py içinde
// Kaynak: Copernicus Sentinel-2 (ESA), Element 84 Earth Search / AWS açık verisi; COG olduğu için HTTP aralık isteğiyle okunur, sahnenin tamamı inmez.
// İki kademe: yakin (kasaba ve çevresi, 13 × 9,3 km, 10 m piksel) ve uzak (ilçenin tamamı, 85 × 63 km, COG'un hazır 80 m özeti).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), CIK = path.join(KOK, 'ciktilar/bazit/s2'); fs.mkdirSync(CIK, { recursive: true });
const GT = await import(pathToFileURL(path.join(process.env.AGRI_ESKI ?? 'C:/agrioyun', 'node_modules/geotiff/dist-module/geotiff.js')).href);
export const GECIS = ['S2B_20240828', 'S2A_20240902', 'S2C_20250818', 'S2C_20250828', 'S2A_20250830', 'S2C_20260823', 'S2B_20260917']; // dört karoyu birden gören bulutsuz yaz sonu geçişleri (aynı yörünge)
const BANT = ['B02', 'B03', 'B04'];
// UTM 38K kutuları (oyun metresinden, payla): [karo, E0, E1, N0, N1, özet kademesi]
const PENCERE = { yakin: [['SMJ', 414000, 428200, 4371200, 4382600, 0]], uzak: [['SMJ', 399960, 472000, 4347000, 4400040, 3], ['SLJ', 383000, 409800, 4347000, 4400040, 3], ['TMK', 399960, 472000, 4390200, 4416000, 3], ['TLK', 383000, 409800, 4390200, 4416000, 3]] };
const IS = GECIS.flatMap((g) => Object.entries(PENCERE).flatMap(([ad, L]) => L.flatMap((p) => BANT.map((B) => [g, ad, p, B]))));
let bayt = 0, sira = 0;
async function cek([g, ad, [karo, E0, E1, N0, N1, kademe], B]) {
  const dos = path.join(CIK, `${ad}_${g}_${karo}_${B}`); if (fs.existsSync(dos + '.json')) return;
  const [uydu, t] = g.split('_'), sahne = `${uydu}_38${karo}_${t}_0_L2A`;
  const tif = await GT.fromUrl(`https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/${karo[0]}/${karo.slice(1)}/${t.slice(0, 4)}/${+t.slice(4, 6)}/${sahne}/${B}.tif`);
  const ana = await tif.getImage(0), [ox, oy] = ana.getOrigin(), im = kademe ? await tif.getImage(kademe) : ana, r = (ana.getWidth() * ana.getResolution()[0]) / im.getWidth();
  const c0 = Math.max(0, Math.floor((E0 - ox) / r)), c1 = Math.min(im.getWidth(), Math.ceil((E1 - ox) / r)), r0 = Math.max(0, Math.floor((oy - N1) / r)), r1 = Math.min(im.getHeight(), Math.ceil((oy - N0) / r));
  const [v] = await im.readRasters({ window: [c0, r0, c1, r1] }); fs.writeFileSync(dos + '.bin', Buffer.from(v.buffer, v.byteOffset, v.byteLength)); bayt += v.byteLength;
  fs.writeFileSync(dos + '.json', JSON.stringify({ w: c1 - c0, h: r1 - r0, ox: ox + c0 * r, oy: oy - r0 * r, r }));
}
await Promise.all(Array.from({ length: 8 }, async () => { while (sira < IS.length) { const i = IS[sira++]; await cek(i).catch(async () => { await new Promise((c) => setTimeout(c, 1500)); await cek(i); }); } }));
console.log(`${IS.length} pencere, ${(bayt / 1e6).toFixed(0)} MB (açılmış) → ${path.relative(KOK, CIK)}`);
