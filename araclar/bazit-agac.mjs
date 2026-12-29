// Doğubayazıt mahalle ağaçlarının listesi (bazit-agac.py okur): node araclar/bazit-agac.mjs && python araclar/bazit-agac.py --yaz
import fs from 'node:fs';
import { MAHALLELER, mahalleVeriHazirla } from '../ornek/mahalle.js';
const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + f, import.meta.url), 'utf8')), s = oku('sehir.json'), CIK = new URL('../ciktilar/bazit/', import.meta.url);
mahalleVeriHazirla(s, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
fs.mkdirSync(CIK, { recursive: true }); fs.writeFileSync(new URL('agac.json', CIK), JSON.stringify(s.mahalleAgac.filter((a) => !a[4]).map((a) => a.slice(0, 4)))); console.log(s.mahalleAgac.length, 'ağaç');
