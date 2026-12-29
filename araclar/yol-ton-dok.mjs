// Doğubayazıt'ın mahalle düzeltmelerinden sonraki son yol ağını döker (yol-ton-olc.py okur): node araclar/yol-ton-dok.mjs <çıktı.json>
import fs from 'node:fs';
import { MAHALLELER, mahalleVeriHazirla } from '../ornek/mahalle.js';
const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + f, import.meta.url), 'utf8')), s = oku('sehir.json');
mahalleVeriHazirla(s, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
fs.writeFileSync(process.argv[2], JSON.stringify({ yollar: s.yollar.map(({ s, g, k, ty, ad, p }) => ({ s, g, k, ty, ad, p })) })); console.log(s.yollar.length, 'yol');
