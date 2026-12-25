// Patnos'un asıl uydu kaynağı Esri World Imagery (2025-04-26, 0,34 m; batı kenarı 2023-05-05): eksik karoları indirir. Karolar ciktilar/mahalle/karo/esri/ altında; git'e girmez, oyuna konmaz.
//   node araclar/patnos-karo.mjs <Z> x0 z0 x1 z1 [say]     'say': indirmez, eksik karoyu sayar
// Sunucu reddederse (429, 403 …) hemen durur; dolanma.
import fs from 'node:fs'; import path from 'node:path'; import I from './ilce/patnos.mjs';
const K = path.join(import.meta.dirname, '../ciktilar/mahalle/karo/esri'), [zz, ...k] = process.argv.slice(2), Z = +zz, [x0, z0, x1, z1] = k.map(Number), n = 256 * 2 ** Z, L = []; fs.mkdirSync(K, { recursive: true });
const mer = (x, z) => { const s = Math.sin(((I.lat0 - z / I.mlat) * Math.PI) / 180); return [((I.lon0 + x / I.mlon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
const [ax, ay] = mer(x0, z0), [bx, by] = mer(x1, z1); let top = 0; const var_ = new Set(fs.readdirSync(K)); // tek liste: karo başına dosya sorgusu yok
for (let y = Math.floor(ay / 256); y <= Math.floor(by / 256); y++) for (let x = Math.floor(ax / 256); x <= Math.floor(bx / 256); x++) { top++; const f = `${Z}-${x}-${y}.jpg`; if (!var_.has(f)) L.push([x, y, path.join(K, f)]); }
console.log(`karo ${top}, eksik ${L.length}`); if (k[4] === 'say') process.exit(0);
let bozuk = 0, dur = null, inen = 0, bayt = 0;
await Promise.all(Array.from({ length: 8 }, async () => { for (let q; !dur && (q = L.pop());) { let ok = false; for (let d = 0; d < 3 && !ok && !dur; d++) try {
  const r = await fetch(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${Z}/${q[1]}/${q[0]}`, { headers: { 'user-agent': 'osm-extract/1.0' }, signal: AbortSignal.timeout(20000) });
  if (r.status === 429 || r.status === 403 || r.status === 401) { dur = r.status; break; } if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(q[2], b); ok = true; inen++; bayt += b.length; } } catch { await new Promise((c) => setTimeout(c, 800 * (d + 1))); } if (!ok) bozuk++; } }));
console.log(dur ? `SUNUCU REDDETTİ (${dur}): dur, Harun'a haber ver` : `inen ${inen} (${(bayt / 1e6).toFixed(1)} MB), inmeyen ${bozuk}`); process.exit(dur ? 1 : 0);
