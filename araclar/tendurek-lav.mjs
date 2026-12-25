// Tendürek lav haritası, 1. adım: Sentinel-2 L2A bantlarının yalnız Tendürek penceresi (12,6 km) → ciktilar/tendurek/s2/*.bin
//   node araclar/tendurek-lav.mjs && python -I araclar/tendurek-lav.py --yaz     İndirme ~30 sn; dosya varsa yeniden inmez. 2. adım (harita) .py içinde
// Kaynak: Copernicus Sentinel-2 (ESA), Element 84 Earth Search / AWS açık verisi; COG olduğu için HTTP aralık isteğiyle okunur, sahnenin tamamı inmez.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), CIK = path.join(KOK, 'ciktilar/tendurek/s2'); fs.mkdirSync(CIK, { recursive: true });
const GT = await import(pathToFileURL(path.join(process.env.AGRI_ESKI ?? 'C:/agrioyun', 'node_modules/geotiff/dist-module/geotiff.js')).href), meta = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/meta.json'), 'utf8'));
// Üç yılın bulutsuz ağustos sonu–eylül başı geçişi (ortancası alınır); haziran sahnesi yalnız yeşil ot rengi için
const SAHNE = { S2B_38SLJ_20230824_0_L2A: ['B02', 'B03', 'B04', 'B08', 'B11', 'B12'], S2A_38SLJ_20240902_0_L2A: ['B02', 'B03', 'B04', 'B08', 'B11', 'B12'], S2C_38SLJ_20250828_0_L2A: ['B02', 'B03', 'B04', 'B08', 'B11', 'B12'], S2B_38SLJ_20230625_0_L2A: ['B02', 'B03', 'B04', 'B08'] };
const b = { x0: -27800, z0: 12200, x1: -15200, z1: 24800 }; // TENDUREK_KUTU + 200 m
const utm = (x, z) => { const la = (meta.lat0 - z / meta.mlat) * Math.PI / 180, lo = (meta.lon0 + x / meta.mlon - 45) * Math.PI / 180, a = 6378137, e2 = 0.00669437999014, ep = e2 / (1 - e2), s = Math.sin(la), c = Math.cos(la), N = a / Math.sqrt(1 - e2 * s * s), T = (s / c) ** 2, C = ep * c * c, A = lo * c, M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * la - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * la) + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * la) - (35 * e2 ** 3 / 3072) * Math.sin(6 * la)); return [500000 + 0.9996 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120), 0.9996 * (M + N * (s / c) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))]; }; // UTM 38K
const K = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map((p) => utm(...p)), E0 = Math.min(...K.map((p) => p[0])), E1 = Math.max(...K.map((p) => p[0])), N0 = Math.min(...K.map((p) => p[1])), N1 = Math.max(...K.map((p) => p[1]));
for (const [sahne, bantlar] of Object.entries(SAHNE)) {
  const m = sahne.match(/_38S(\w)J_(\d{4})(\d\d)/), kok = `https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/S/${m[1]}J/${m[2]}/${+m[3]}/${sahne}/`;
  await Promise.all(bantlar.map(async (B) => {
    const ad = path.join(CIK, `${sahne}_${B}`); if (fs.existsSync(ad + '.json')) return;
    const im = await (await GT.fromUrl(`${kok}${B}.tif`)).getImage(0), [ox, oy] = im.getOrigin(), [rx, ry] = im.getResolution(), c0 = Math.floor((E0 - ox) / rx), c1 = Math.min(im.getWidth(), Math.ceil((E1 - ox) / rx)), r0 = Math.floor((N1 - oy) / ry), r1 = Math.ceil((N0 - oy) / ry), [v] = await im.readRasters({ window: [c0, r0, c1, r1] });
    fs.writeFileSync(ad + '.bin', Buffer.from(v.buffer, v.byteOffset, v.byteLength)); fs.writeFileSync(ad + '.json', JSON.stringify({ w: c1 - c0, h: r1 - r0, ox: ox + c0 * rx, oy: oy + r0 * ry, rx, ry })); console.log(sahne, B, c1 - c0, r1 - r0);
  }));
}
