// Hamur'u oyuna GEÇİCİ bağlar: yalnız GitHub'daki deneme makinesinin kopyasında (GITHUB_ACTIONS) çalışır, bu bilgisayarda reddeder. Kayıt: araclar/ilce/hamur/ilce-kaydi.mjs
//   node araclar/hamur-bagla.mjs && node araclar/ilce-goruntu.mjs hamur …      BAK=1: yazmadan sınar (bu bilgisayarda da olur)
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), bak = !!process.env.BAK; if (!process.env.GITHUB_ACTIONS && !bak) { console.error('yalnız deneme makinesinde çalışır (BAK=1 ile yazmadan sınanır)'); process.exit(1); }
const { KAYIT, MERKEZ_KAPISI, YAPILAR, GRUP } = await import('./ilce/hamur/ilce-kaydi.mjs'); if (/^\s+hamur: \{/m.test(fs.readFileSync(path.join(KOK, 'ornek/ilce.js'), 'utf8'))) { console.log('zaten bağlı'); process.exit(0); }
const isle = (ad, D) => { const p = path.join(KOK, 'ornek', ad); let t = fs.readFileSync(p, 'utf8'); for (const [a, b] of D) { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${ad}: ${n} kez bulundu: ${a}`); t = t.replace(a, () => b); } if (!bak) fs.writeFileSync(p, t); else fs.writeFileSync(path.join(process.env.TEMP ?? '/tmp', 'bagla-' + ad.replace('.js', '.mjs')), t); console.log(ad, 'tamam'); };
const yapi = `  hamur: { zemin: true, grup: ${JSON.stringify(GRUP).replaceAll('"', "'")}, indir: () => [\n${YAPILAR.map((s) => '    ' + s + ',').join('\n')}\n  ] },\n`;
isle('ilce.js', [
  ["  dogubayazit: {\n    ad: 'Doğubayazıt', veri:", `  hamur: ${JSON.stringify(KAYIT)},\n  dogubayazit: {\n    ad: 'Doğubayazıt', veri:`],
  ["kapilar: [{ hedef: 'eleskirt', x: -11735,", `kapilar: [${JSON.stringify(MERKEZ_KAPISI)}, { hedef: 'eleskirt', x: -11735,`],
  ['  eleskirt: { zemin: true, grup:', yapi + '  eleskirt: { zemin: true, grup:'],
]);
isle('giris.js', [["{ id: 'hamur', ad: 'Hamur', e: 39.61, b: 42.99, not: '' }", "{ id: 'hamur', ad: 'Hamur', e: 39.61, b: 42.99, acik: true, not: '' }"]]);
isle('isik-havuzu.js', [["'eleskirt_kamu', 'eleskirt_carsi']", `'eleskirt_kamu', 'eleskirt_carsi', ${GRUP.map((g) => `'${g}'`).join(', ')}]`]]);
