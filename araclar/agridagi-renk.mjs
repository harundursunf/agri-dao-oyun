// Ağrı Dağı yüzey rengi ve buzul örtüsü, 1. adım: Sentinel-2 L2A bantlarının yalnız dağ kutusu (22,4 × 16,7 km, 20 m piksel) → ciktilar/agridagi/s2/*.bin
//   node araclar/agridagi-renk.mjs && python -I araclar/agridagi-renk.py --yaz     İndirme ~1 dk (~55 MB); dosya varsa yeniden inmez. 2. adım (renk, buzul) .py içinde
// Kaynak: Copernicus Sentinel-2 (ESA), Element 84 Earth Search / AWS açık verisi; COG olduğu için HTTP aralık isteğiyle okunur, sahnenin tamamı inmez.
// Kutunun kuzeydeki 270 m'si 38SMJ karosunun dışında kalır (karo kenarı 4400 km); o şerit aynı geçişin 38TMK karosundan alınır.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), CIK = path.join(KOK, 'ciktilar/agridagi/s2'); fs.mkdirSync(CIK, { recursive: true });
const GT = await import(pathToFileURL(path.join(process.env.AGRI_ESKI ?? 'C:/agrioyun', 'node_modules/geotiff/dist-module/geotiff.js')).href);
export const GECIS = ['S2B_20240828', 'S2A_20240902', 'S2C_20250818', 'S2A_20250830', 'S2C_20260823', 'S2B_20260917']; // kutunun tamamını gören bulutsuz yaz sonu geçişleri (öteki yörünge kutunun yalnız batı kıyısını görür)
const BANT = ['B02', 'B03', 'B04', 'B08', 'B11'];
const E0 = 431200, E1 = 453860, KARO = { SMJ: [4383400, 4400040], TMK: [4399700, 4400440] }; // UTM 38K; agridagi-renk.py kutu köşelerinden (utm) + pay
for (const g of GECIS) await Promise.all(Object.entries(KARO).flatMap(([karo, [N0, N1]]) => BANT.map(async (B) => {
  const [uydu, t] = g.split('_'), sahne = `${uydu}_38${karo}_${t}_0_L2A`, ad = path.join(CIK, `${g}_${karo}_${B}`); if (fs.existsSync(ad + '.json')) return;
  const tif = await GT.fromUrl(`https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/${karo[0]}/${karo.slice(1)}/${t.slice(0, 4)}/${+t.slice(4, 6)}/${sahne}/${B}.tif`), ana = await tif.getImage(0), [ox, oy] = ana.getOrigin(), [r0m] = ana.getResolution();
  const im = r0m < 15 ? await tif.getImage(1) : ana, rx = r0m < 15 ? 20 : r0m, c0 = Math.floor((E0 - ox) / rx), c1 = Math.min(im.getWidth(), Math.ceil((E1 - ox) / rx)), r0 = Math.max(0, Math.floor((oy - N1) / rx)), r1 = Math.min(im.getHeight(), Math.ceil((oy - N0) / rx)); // 10 m bantlarda COG'un hazır 20 m özeti
  const [v] = await im.readRasters({ window: [c0, r0, c1, r1] }); fs.writeFileSync(ad + '.bin', Buffer.from(v.buffer, v.byteOffset, v.byteLength)); fs.writeFileSync(ad + '.json', JSON.stringify({ w: c1 - c0, h: r1 - r0, ox: ox + c0 * rx, oy: oy - r0 * rx, rx, ry: -rx })); console.log(sahne, B, c1 - c0, r1 - r0, im.getWidth());
})));
