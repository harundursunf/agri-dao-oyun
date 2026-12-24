// Tutak'ı oyuna GEÇİCİ bağlar: yalnız GitHub'daki deneme makinesinin kopyasında (GITHUB_ACTIONS) çalışır, bu bilgisayarda reddeder. Kayıt: araclar/ilce/tutak/ilce-kaydi.mjs
//   node araclar/tutak-bagla.mjs && node araclar/ilce-goruntu.mjs tutak …      BAK=1: yazmadan sınar (bu bilgisayarda da olur)
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), bak = !!process.env.BAK; if (!process.env.GITHUB_ACTIONS && !bak) { console.error('yalnız deneme makinesinde çalışır (BAK=1 ile yazmadan sınanır)'); process.exit(1); }
const { KAYIT, HAMUR_KAPISI, YAPILAR, GRUP } = await import('./ilce/tutak/ilce-kaydi.mjs'); if (/^\s+tutak: \{/m.test(fs.readFileSync(path.join(KOK, 'ornek/ilce.js'), 'utf8'))) { console.log('zaten bağlı'); process.exit(0); }
const isle = (ad, D) => { const p = path.join(KOK, 'ornek', ad); let t = fs.readFileSync(p, 'utf8'); for (const [a, b] of D) { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${ad}: ${n} kez bulundu: ${a}`); t = t.replace(a, () => b); } if (!bak) fs.writeFileSync(p, t); else fs.writeFileSync(path.join(process.env.TEMP ?? '/tmp', 'bagla-' + ad.replace('.js', '.mjs')), t); console.log(ad, 'tamam'); };
const yapi = `  tutak: { zemin: true, grup: ${JSON.stringify(GRUP).replaceAll('"', "'")}, indir: () => [\n${YAPILAR.map((s) => '    ' + s + ',').join('\n')}\n  ] },\n`;
isle('ilce.js', [
  ["  dogubayazit: {\n    ad: 'Doğubayazıt', veri:", `  tutak: ${JSON.stringify(KAYIT)},\n  dogubayazit: {\n    ad: 'Doğubayazıt', veri:`],
  ['"varis":{"x":2127,"z":-4596.4,"yon":-0.465}}]', `"varis":{"x":2127,"z":-4596.4,"yon":-0.465}},${JSON.stringify(HAMUR_KAPISI)}]`], // Hamur'un kapı listesi
  ['  eleskirt: { zemin: true, grup:', yapi + '  eleskirt: { zemin: true, grup:'],
]);
isle('giris.js', [["{ id: 'tutak', ad: 'Tutak', e: 39.54, b: 42.78, not: 'Murat Nehri kıyısı' }", "{ id: 'tutak', ad: 'Tutak', e: 39.54, b: 42.78, acik: true, not: 'Murat Nehri kıyısı' }"]]);
isle('isik-havuzu.js', [["'hamur_kamu', 'hamur_sosik']", `'hamur_kamu', 'hamur_sosik', ${GRUP.map((g) => `'${g}'`).join(', ')}]`]]);
