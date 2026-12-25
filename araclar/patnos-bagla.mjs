// Patnos'u oyuna bağlar: ornek/ilce.js, giris.js ve isik-havuzu.js'e yalnız Patnos satırlarını ve Tutak'ın kapı listesine Patnos kapısını ekler. Kayıt: araclar/ilce/patnos/ilce-kaydi.mjs
//   BAK=1 node araclar/patnos-bagla.mjs     yazmadan sınar (sonuç TEMP/bagla-*.mjs)      node araclar/patnos-bagla.mjs     yazar
//   Her değişiklik yeri dosyada tam bir kez bulunmalı; biri bile bulunmazsa hiçbir dosya yazılmaz. Öbür ilçelerin satırları değişmez.
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), bak = !!process.env.BAK, { KAYIT, TUTAK_KAPISI, YAPILAR, GRUP } = await import('./ilce/patnos/ilce-kaydi.mjs');
const oku = (ad) => fs.readFileSync(path.join(KOK, 'ornek', ad), 'utf8'); if (/^\s+patnos: \{/m.test(oku('ilce.js'))) { console.log('zaten bağlı'); process.exit(0); }
const isle = (ad, D) => { let t = oku(ad); const sonu = t.includes('\r\n') ? '\r\n' : '\n'; for (let [a, b] of D) { a = a.replaceAll('\n', sonu); b = b.replaceAll('\n', sonu); const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${ad}: ${n} kez bulundu: ${a}`); t = t.replace(a, () => b); } return [ad, t]; };
const tutak = oku('ilce.js').match(/^ {2}tutak: \{.*?"kapilar":\[(.*?)\],"yer"/m); if (!tutak) throw new Error('Tutak kaydı bulunamadı');
const liste = (L) => L.map((g) => `'${g}'`).join(', '), yapi = `  patnos: { zemin: true, grup: [${liste(GRUP)}], indir: () => [\n${YAPILAR.map((s) => '    ' + s + ',').join('\n')}\n  ] },\n`;
const SON = [
  isle('ilce.js', [
    ["  dogubayazit: {\n    ad: 'Doğubayazıt', veri:", `  patnos: ${JSON.stringify(KAYIT)},\n  dogubayazit: {\n    ad: 'Doğubayazıt', veri:`],
    [tutak[1] + '],"yer"', tutak[1] + ',' + JSON.stringify(TUTAK_KAPISI) + '],"yer"'], // Tutak'ın kapı listesi
    ['  eleskirt: { zemin: true, grup:', yapi + '  eleskirt: { zemin: true, grup:'],
  ]),
  isle('giris.js', [["{ id: 'patnos', ad: 'Patnos', e: 39.23, b: 42.87, not:", "{ id: 'patnos', ad: 'Patnos', e: 39.23, b: 42.87, acik: true, not:"]]),
  isle('isik-havuzu.js', [["'tutak_park', 'tutak_viyaduk']", `'tutak_park', 'tutak_viyaduk', ${liste(GRUP.filter((g) => g !== 'bulvar'))}]`]]),
];
for (const [ad, t] of SON) { fs.writeFileSync(bak ? path.join(process.env.TEMP ?? '/tmp', 'bagla-' + ad.replace('.js', '.mjs')) : path.join(KOK, 'ornek', ad), t); console.log(ad, bak ? 'sınandı' : 'yazıldı'); }
