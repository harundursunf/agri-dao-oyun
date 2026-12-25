// Hamur'un ham OSM verisini oyuna hazırlar: *-ham.json → *.json (OSM yeniden indirilirse indirilen dosyaların adı koy-ham.json ve sehir-ham.json olmalı).
//   node araclar/hamur-osm.mjs
// - Haritada 'neighbourhood' diye geçen üç kır yerleşimi mezra sayılır: yoksa evleri hiçbir köye girmez (ilce-koy.mjs yalnız village|hamlet okur).
// - Adı yalnız 'mezra' olan noktaların adı silinir: bu bir ad değil, tür; oyunda tabela yazılmasın.
import fs from 'node:fs'; import path from 'node:path';
const O = path.join(import.meta.dirname, '../ciktilar/onbellek/hamur'), oku = (f) => JSON.parse(fs.readFileSync(path.join(O, f), 'utf8')), yaz = (f, d) => fs.writeFileSync(path.join(O, f), JSON.stringify(d));
for (const a of ['koy', 'sehir']) if (!fs.existsSync(path.join(O, a + '-ham.json'))) fs.copyFileSync(path.join(O, a + '.json'), path.join(O, a + '-ham.json'));
const S = oku('sehir-ham.json'), K = oku('koy-ham.json'), KIR = new Set(['Buzhane', 'Tazeköy Mahallesi', 'Tatlısu Mahallesi']); let mezra = 0, adsiz = 0;
for (const e of S.elements) if (e.type === 'node' && KIR.has(e.tags?.name)) { e.tags = { ...e.tags, name: e.tags.name.replace(' Mahallesi', ''), place: 'hamlet' }; if (!K.elements.some((q) => q.type === 'node' && q.id === e.id)) K.elements.push(e); mezra++; }
for (const e of [...K.elements, ...S.elements]) if (e.type === 'node' && /^(village|hamlet)$/.test(e.tags?.place ?? '') && /^(mezra|köy|mahalle)(sı)?$/i.test(e.tags.name ?? '')) { delete e.tags.name; adsiz++; }
yaz('koy.json', K); yaz('sehir.json', S); console.log(`mezra sayılan ${mezra}, adı silinen ${adsiz}`);
