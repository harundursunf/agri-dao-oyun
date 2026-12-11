// Kurye işleri ve yol bulma duman testi (gerçek veriyle).
import fs from 'node:fs';
import path from 'node:path';
import { dunyaKur } from './sahne.js';
import { IsYoneticisi } from './is.js';

const V = path.join(import.meta.dirname, 'veri'), oku = (f) => fs.readFileSync(path.join(V, f));
const f32 = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const meta = JSON.parse(oku('meta.json')), sehir = JSON.parse(oku('sehir.json'));
const d = dunyaKur(meta, f32(oku('yakin.bin')), f32(oku('uzak.bin')), sehir, {});
let t = performance.now();
const isler = new IsYoneticisi(d, { yollar: sehir.yollar, tohum: 42 });
console.log(`yol ağı ${isler.ag.dugum.length} düğüm · dükkân ${isler.dukkanlar.length} · konut ${isler.konutlar.length} · ${(performance.now() - t).toFixed(0)} ms`);
const { x, z } = meta.baslangic;
t = performance.now();
const tk = isler.teklifler(x, z, 5);
console.log(`5 teklif ${(performance.now() - t).toFixed(0)} ms`);
for (const k of tk) console.log(`  ${k.alis.ad.padEnd(12)} → konut · ${k.yuk.ad.padEnd(15)} ${String(k.mesafe).padStart(5)} m · ${k.ucret} ₺ · ${k.sure} sn · sana ${k.sanaUzaklik} m · ${k.dakikaBasi} ₺/dk`);
if (!tk.length) { console.error('HATA: teklif yok'); process.exit(1); }
const e = isler.kabul(tk[0]);
console.log('rota (alışa):', isler.rota(x, z)?.uzunluk.toFixed(0), 'm');
console.log(isler.guncelle(e.alis.x, e.alis.z, 0)?.olay, '→', JSON.stringify(isler.guncelle(e.teslim.x, e.teslim.z, e.sure - 10)?.fis && { ...isler.gecmis.at(-1), is: undefined }));
console.log('para', isler.para);
