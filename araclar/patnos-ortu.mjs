// Patnos iki WorldCover paftasına düşer (N39E042 ve N36E042); ilce-ortak.mjs tek dosya okur. İki paftadan yalnız gereken pencereyi alıp tek GeoTIFF yazar.
//   node araclar/patnos-ortu.mjs     → ciktilar/onbellek/patnos/ortu/patnos-ortu.tif (sıkıştırmasız, 5 katman: ilce-ortak 0. ve 4. katmanı okur)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const GT = await import(pathToFileURL('C:/agrioyun/node_modules/geotiff/dist-module/geotiff.js').href), O = path.join(import.meta.dirname, '../ciktilar/onbellek/patnos/ortu');
const [LA0, LA1, LO0, LO1] = [38.78, 39.56, 42.40, 43.40], KUZEY = 'C:/agrioyun/araclar/onbellek/worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif', GUNEY = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E042_Map.tif';
const Q = 12000, W = Math.round((LO1 - LO0) * Q), kes = async (t, u, d) => { const im = await t.getImage(0), [ox, oy] = im.getOrigin(), [rx, ry] = im.getResolution(), c0 = Math.round((LO0 - ox) / rx), r0 = Math.round((u - oy) / ry), r1 = Math.round((d - oy) / ry); console.log(im.getWidth(), im.getHeight(), ox, oy, rx, 'satır', r0, r1); const [v] = await im.readRasters({ window: [c0, r0, c0 + W, r1] }); return v; };
const [a, b] = await Promise.all([kes(await GT.fromFile(KUZEY), LA1, 39), kes(await GT.fromUrl(GUNEY), 39, LA0)]);
const V = new Uint8Array(a.length + b.length); V.set(a); V.set(b, a.length); const H = V.length / W; console.log('pencere', W, H);
// katmanlar: 0 tam, 1–4 yarıya iner (en yakın piksel)
const K = [{ w: W, h: H, v: V }]; for (let i = 0; i < 4; i++) { const p = K.at(-1), w = p.w >> 1, h = p.h >> 1, v = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[y * w + x] = p.v[2 * y * p.w + 2 * x]; K.push({ w, h, v }); }
const parca = [], yer = () => parca.reduce((s, x) => s + x.length, 0); const bas = Buffer.alloc(8); bas.write('II', 0); bas.writeUInt16LE(42, 2); parca.push(bas); let oncekiIFD = [bas, 4];
for (const [i, k] of K.entries()) {
  const veriYer = yer(); parca.push(Buffer.from(k.v.buffer, k.v.byteOffset, k.v.length)); if (k.v.length % 2) parca.push(Buffer.alloc(1));
  const olcek = Buffer.alloc(24), bag = Buffer.alloc(48), olcekYer = yer(); olcek.writeDoubleLE((LO1 - LO0) / k.w, 0); olcek.writeDoubleLE((H / Q) / k.h, 8); parca.push(olcek); const bagYer = yer(); bag.writeDoubleLE(LO0, 24); bag.writeDoubleLE(39 + a.length / W / Q, 32); parca.push(bag);
  const E = [[256, 4, 1, k.w], [257, 4, 1, k.h], [258, 3, 1, 8], [259, 3, 1, 1], [262, 3, 1, 1], [273, 4, 1, veriYer], [277, 3, 1, 1], [278, 4, 1, k.h], [279, 4, 1, k.v.length], [339, 3, 1, 1], ...(i ? [] : [[33550, 12, 3, olcekYer], [33922, 12, 6, bagYer]])];
  if (i) E.unshift([254, 4, 1, 1]); const ifd = Buffer.alloc(2 + E.length * 12 + 4), ifdYer = yer(); ifd.writeUInt16LE(E.length, 0); E.forEach(([t, tip, n, d], j) => { const o = 2 + j * 12; ifd.writeUInt16LE(t, o); ifd.writeUInt16LE(tip, o + 2); ifd.writeUInt32LE(n, o + 4); if (tip === 3) ifd.writeUInt16LE(d, o + 8); else ifd.writeUInt32LE(d, o + 8); });
  oncekiIFD[0].writeUInt32LE(ifdYer, oncekiIFD[1]); oncekiIFD = [ifd, 2 + E.length * 12]; parca.push(ifd);
}
fs.mkdirSync(O, { recursive: true }); fs.writeFileSync(path.join(O, 'patnos-ortu.tif'), Buffer.concat(parca));
// denetim: 0. ve 4. katman kaynakla aynı mı
const t = await GT.fromFile(path.join(O, 'patnos-ortu.tif')), im = await t.getImage(0), k4 = await t.getImage(4), [v] = await im.readRasters(); let fark = 0; for (let i = 0; i < V.length; i++) if (v[i] !== V[i]) fark++; const say = {}; for (let i = 0; i < V.length; i += 97) say[V[i]] = (say[V[i]] ?? 0) + 1;
console.log('köken', im.getOrigin(), 'adım', im.getResolution(), 'fark', fark, '4. katman', k4.getWidth(), k4.getHeight(), 'sınıflar', JSON.stringify(say));
