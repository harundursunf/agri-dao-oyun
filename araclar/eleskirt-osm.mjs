// Eleşkirt kasabasının OSM bina çizimleri uyduya göre 8 m'ye kadar kayık (24 Aralık 2026'da karede görüldü); hazır (Microsoft) tabanlar uyduya oturuyor.
// Üst üste binen sıradan OSM binası atılır, adlı/türlü olanın (cami, okul, hastane) tabanı hazır tabandan alınır. sehir-ham.json → sehir.json
//   node araclar/eleskirt-osm.mjs     (OSM yeniden indirilirse: indirilen dosyanın adı sehir-ham.json olmalı)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const KOK = path.join(import.meta.dirname, '..'), O = path.join(KOK, 'ciktilar/onbellek/eleskirt'), { default: I } = await import('./ilce/eleskirt.mjs');
const X = (lo, la) => [(lo - I.lon0) * I.mlon, -(la - I.lat0) * I.mlat], B = [], Y = I.yakin;
for (const l of zlib.gunzipSync(fs.readFileSync(path.join(KOK, 'ciktilar/onbellek/merkez/ms/tr-122111120.csv.gz'))).toString().split('\n')) { const i = l.indexOf('[[['); if (i < 0) continue; const g = JSON.parse(l.slice(i, l.indexOf(']]]', i) + 3))[0], p = g.map((c) => X(...c)); if (p[0][0] > Y.x0 && p[0][0] < Y.x1 && p[0][1] > Y.z0 && p[0][1] < Y.z1) { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); B.push({ g, p, k: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }); } }
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const D = JSON.parse(fs.readFileSync(path.join(O, 'sehir-ham.json'), 'utf8')), say = { atilan: 0, tasinan: [], kalan: [] };
D.elements = D.elements.filter((e) => {
  const t = e.tags ?? {}; if (!t.building || e.type !== 'way' || !e.geometry) return true; const p = e.geometry.map((n) => X(n.lon, n.lat)), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), a = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  if (a[2] < Y.x0 || a[0] > Y.x1 || a[3] < Y.z0 || a[1] > Y.z1) return true;
  const n = new Map(); let top = 0; for (let x = a[0] + 0.5; x < a[2]; x += 1) for (let z = a[1] + 0.5; z < a[3]; z += 1) if (icinde(x, z, p)) { top++; for (const b of B) if (x > b.k[0] && x < b.k[2] && z > b.k[1] && z < b.k[3] && icinde(x, z, b.p)) { n.set(b, (n.get(b) ?? 0) + 1); break; } }
  const [b, m] = [...n].sort((u, v) => v[1] - u[1])[0] ?? [null, 0], onemli = t.name || t.amenity || t.office || (t.building !== 'yes' && t.building !== 'residential' && t.building !== 'house'), oz = `${t.name ?? t.amenity ?? t.building} ${Math.round((a[0] + a[2]) / 2)},${Math.round((a[1] + a[3]) / 2)}`;
  if (m < top * 0.1) { say.kalan.push(oz); return true; } if (!onemli) { say.atilan++; return false; }
  e.geometry = b.g.map(([lon, lat]) => ({ lat, lon })); say.tasinan.push(oz); return true;
});
for (const e of D.elements) if (/^(Şeryen Çayı|Eleşkirt Deresi)$/.test(e.tags?.name ?? '')) e.tags.waterway = 'river'; // haritada 'stream'; araç nehir yatağını yalnız 'river' için kurar
// bulvarın güney yarısında batı kolunun adı haritada boş; ikizi 'Yunus Emre Caddesi' (refüjlü cadde düzeni iki kolu adından tanır: araclar/eleskirt-cadde.mjs)
for (const e of D.elements) if (e.tags?.highway && !e.tags.name && e.tags.oneway === 'yes' && e.geometry?.length > 1) { const p = e.geometry.map((n) => X(n.lon, n.lat)); if (p.every(([x, z]) => x > 212 && x < 240 && z > 368 && z < 551)) e.tags.name = 'Yunus Emre Caddesi'; }
fs.writeFileSync(path.join(O, 'sehir.json'), JSON.stringify(D)); console.log(`atılan ${say.atilan}; hazır tabana oturtulan ${say.tasinan.length}: ${say.tasinan.join(' | ')}\nüstünde hazır taban olmayan ${say.kalan.length}: ${say.kalan.join(' | ')}`);
