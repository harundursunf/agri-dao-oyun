// Köy ayrıntı dosyasına koy-iz.mjs görünümünden elle bina ekler / siler. Köşeler görüntü pikseli olarak verilir.
// Kullanım: node araclar/koy-ekle.mjs <dosya-adı> <x0> <z0> <s> '<json>'
//   x0, z0: görünümün sol üst köşesi (oyun koordinatı), s: piksel/m (koy-iz çıktısındaki değerler)
//   json: { "ekle": [[[u,v],[u,v],[u,v],[u,v]], ...] , "sil": [sıra, ...], "tur": { "<ekleme sırası>": "ahir" } }
//   Eklenenler k: 'c' olur; çatısı sonra koy-cati.mjs ile uydudan okunur.
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..');
const [AD, X0, Z0, S, JS] = process.argv.slice(2);
const DOSYA = path.join(KOK, 'ornek/veri/koy', AD + '.json');
const a = JSON.parse(fs.readFileSync(DOSYA, 'utf8')), is = JSON.parse(JS);
const yuv = (v) => Math.round(v * 10) / 10;
const silinecek = new Set(is.sil ?? []);
const kalan = a.binalar.filter((_, i) => !silinecek.has(i));
const yeni = (is.ekle ?? []).map((p, i) => ({ p: p.map(([u, v]) => [yuv(+X0 + u / +S), yuv(+Z0 + v / +S)]), tur: is.tur?.[i] ?? 'ev', k: 'c' }));
a.binalar = [...kalan, ...yeni];
fs.writeFileSync(DOSYA, JSON.stringify(a));
console.log(`${a.ad}: ${silinecek.size} silindi, ${yeni.length} eklendi → ${a.binalar.length} bina`);
