// Tutak'ın ham OSM verisini oyuna hazırlar: *-ham.json → *.json (OSM yeniden indirilirse indirilen dört dosyanın adı <ad>-ham.json olmalı).
//   node araclar/tutak-osm.mjs     sonra: ilce-hazirla → ilce-koy → tutak-arazi
// - Adı yalnız 'mezra' olan noktaların adı silinir: bu bir ad değil, tür; oyunda tabela yazılmasın.
// - Kasabada OSM uyduya göre kayık: 1 m adımla ölçüldü (yolun binaya girdiği örnek 987 → 463), 3 m doğuya, 2 m kuzeye alınır; kasaba ağının dışında 1500 m'de sıfırlanır. Köylerinki ayar dosyasındaki yolKay'da.
import fs from 'node:fs'; import path from 'node:path'; import I from './ilce/tutak.mjs';
const O = path.join(import.meta.dirname, '../ciktilar/onbellek/tutak'), KAY = [3, -2], PAY = 1500, Y = I.yakin; let adsiz = 0, kayan = 0;
for (const a of ['koy-yol', 'koy-ek']) if (!fs.existsSync(path.join(O, a + '-ham.json'))) fs.copyFileSync(path.join(O, a + '.json'), path.join(O, a + '-ham.json'));
const kay = (n) => { if (n?.lat === undefined) return; const x = (n.lon - I.lon0) * I.mlon, z = -(n.lat - I.lat0) * I.mlat, d = Math.hypot(Math.max(Y.x0 - x, 0, x - Y.x1), Math.max(Y.z0 - z, 0, z - Y.z1)); if (d >= PAY) return; const t = 1 - d / PAY, w = t * t * (3 - 2 * t); n.lon += (KAY[0] * w) / I.mlon; n.lat -= (KAY[1] * w) / I.mlat; kayan++; };
for (const a of ['sehir', 'koy', 'koy-yol', 'koy-ek']) {
  const D = JSON.parse(fs.readFileSync(path.join(O, a + '-ham.json'), 'utf8'));
  for (const e of D.elements) { if (e.tags?.boundary) continue; if (e.type === 'node' && /^(village|hamlet)$/.test(e.tags?.place ?? '') && /^(mezra|köy|mahalle)(sı)?$/i.test(e.tags.name ?? '')) { delete e.tags.name; adsiz++; } kay(e); e.geometry?.forEach(kay); e.members?.forEach((m) => { kay(m); m.geometry?.forEach(kay); }); }
  fs.writeFileSync(path.join(O, a + '.json'), JSON.stringify(D));
}
console.log(`adı silinen ${adsiz}, kaydırılan nokta ${kayan}`);
