// node --cpu-prof araclar/hazirlik-sure.mjs — mahalle verisi hazırlığının (mahalle.js mahalleVeriHazirla) süresi; açılışta telefonda bunun ~8 katı
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { mahalleVeriHazirla, MAHALLELER } from '../ornek/mahalle.js';
const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + f, import.meta.url)));
const S = []; for (let k = 0; k < 3; k++) { const s = oku('sehir.json'), v = [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)), t = performance.now(), r = mahalleVeriHazirla(s, {}, v); S.push(performance.now() - t); if (!k) console.log(JSON.stringify(r), 'özet', createHash('sha1').update(JSON.stringify(s)).digest('hex').slice(0, 12), 'bina', s.binalar.length, 'yol', s.yollar.length); }
console.log('süre (ms)', S.map((v) => v.toFixed(0)).join(' '));
