// İlçe yapılarının veri hazırlığı (ilce.js ilceYapiVeri) kaç saniye sürüyor ve sonucu ne: tarayıcısız. Açılışta yükleme ekranı bu süre boyunca bekler.
//   node araclar/ilce-veri-olc.mjs <dogubayazit | merkez | patnos | …>      en ağır yapılar ve sonucun özeti (sha1)
// Hız işinde özet önce ve sonra aynı kalmalı: duvar, ağaç, bina ve yol verisinin tamamından alınır. Okul, yapı ekleyince de bak: tek yapı 100 ms'yi geçmesin.
import './ilce-uc.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url';
const ORNEK = path.join(import.meta.dirname, '../ornek/'), ilce = process.argv[2] ?? 'dogubayazit';
const bos = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : bos()), set: () => true, apply: () => bos() }), oge = () => ({ width: 1, height: 1, style: {}, innerHTML: '', getContext: () => bos(), appendChild() {}, addEventListener() {} }), depo = () => ({ getItem: () => null, setItem() {}, removeItem() {} });
globalThis.document = { createElement: oge, body: oge(), getElementById: () => null }; globalThis.sessionStorage = depo(); globalThis.localStorage = depo(); globalThis.location = { search: '?ilce=' + ilce, href: 'http://localhost/?ilce=' + ilce }; globalThis.addEventListener = () => {}; globalThis.window = globalThis;
const oku = (f) => fs.readFileSync(String(f).startsWith('file:') ? new URL(f) : path.join(ORNEK, String(f)));
globalThis.fetch = async (f) => { let b; try { b = oku(f); } catch { return { ok: false, json: async () => { throw new Error('yok ' + f); }, arrayBuffer: async () => null }; } return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const al = (f) => import(pathToFileURL(path.join(ORNEK, f))), I = await al('ilce.js'), M = await al('mahalle.js');
if (I.ILCE !== ilce) { console.error(`ilçe açılamadı: ${ilce} (açılan ${I.ILCE})`); process.exit(1); }
const sehir = JSON.parse(oku(I.VERI + 'sehir.json')), meta = JSON.parse(oku(I.VERI + 'meta.json')); let ortu = null; try { ortu = new Uint8Array(oku(I.VERI + 'yakin-ortu.bin')); } catch { /* yoksa oyun da onsuz kurar */ }
M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => { try { return JSON.parse(oku(y)); } catch { return null; } }));
const uyari = []; console.warn = (...a) => uyari.push(a.map(String).join(' ').slice(0, 160));
const t0 = performance.now(); await I.ilceYapiVeri(sehir, meta.yakin, ortu); const sure = performance.now() - t0;
const ozet = (v) => createHash('sha1').update(JSON.stringify(v, (k, d) => (k === 'yapiYeri' ? undefined : d instanceof Uint8Array ? createHash('sha1').update(d).digest('hex') : d)) ?? '').digest('hex').slice(0, 12);
console.log(`${ilce}: ${(sure / 1000).toFixed(2)} sn · tümü ${ozet(sehir)} · duvar ${sehir.mahalleDuvar?.length ?? 0} ${ozet(sehir.mahalleDuvar)} · ağaç ${sehir.mahalleAgac?.length ?? 0} ${ozet(sehir.mahalleAgac)} · bina ${sehir.binalar.length} ${ozet(sehir.binalar)} · yol ${sehir.yollar.length} ${ozet(sehir.yollar)}`);
for (const u of uyari) console.log('  UYARI', u);
