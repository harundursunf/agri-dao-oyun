// Millet Bahçesi'nin yerlerini (yollar, halkalar, ağaçlar) ölçü karesi için JSON'a döker: node araclar/millet-yer.mjs <çıktı.json>
import fs from 'node:fs';
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => null, style: {} }) };
const { MILLET_YER: Y, MILLET_AGAC: A } = await import('../ornek/millet-bahcesi.js');
const agac = { fidan: [], yaprak: [], cam: [] }; for (const [x, z, , boy] of A?.agac ?? []) agac[boy < 4 ? 'fidan' : 'yaprak'].push(x, z); for (const [x, z] of A?.cam ?? []) agac.cam.push(x, z);
fs.writeFileSync(process.argv[2], JSON.stringify({ yol: Y.HATLAR.map((h) => ({ g: h.g, p: h.n.flat() })), alan: [Y.PARK, Y.MEY_HALKA, Y.GEZ_HALKA, Y.HAVUZ, ...Y.KAMELYA.map(([x, z]) => [[x - 2, z - 2], [x + 2, z - 2], [x + 2, z + 2], [x - 2, z + 2]])].map((p) => ({ p: p.flat() })), sert: Y.SERT, park: Y.PARK, kamelya: Y.KAMELYA, kulube: Y.KULUBE, tak: Y.TAK, agac }));
