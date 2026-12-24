// Eleşkirt'i oyuna GEÇİCİ bağlar: yalnız GitHub'daki deneme makinesinin kopyasında (GITHUB_ACTIONS) çalışır, bu bilgisayarda reddeder. Kayıt: araclar/ilce/eleskirt/ilce-kaydi.mjs
//   node araclar/eleskirt-bagla.mjs && node araclar/ilce-goruntu.mjs eleskirt …      BAK=1: yazmadan sınar (bu bilgisayarda da olur)
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), bak = !!process.env.BAK; if (!process.env.GITHUB_ACTIONS && !bak) { console.error('yalnız deneme makinesinde çalışır (BAK=1 ile yazmadan sınanır)'); process.exit(1); }
const f = path.join(KOK, 'araclar/ilce/eleskirt/ilce-kaydi.mjs'), { KAYIT, MERKEZ_KAPISI } = await import('./ilce/eleskirt/ilce-kaydi.mjs'), T = fs.readFileSync(f, 'utf8'), yapi = T.slice(T.indexOf('  eleskirt: { zemin: true'), T.indexOf('giris.js: eleskirt'));
const isle = (ad, D) => { const p = path.join(KOK, 'ornek', ad); let t = fs.readFileSync(p, 'utf8'); for (const [a, b] of D) { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${ad}: ${n} kez bulundu: ${a}`); t = t.replace(a, () => b); } if (!bak) fs.writeFileSync(p, t); else fs.writeFileSync(path.join(process.env.TMP ?? '/tmp', 'bagla-' + ad.replace('.js', '.mjs')), t); console.log(ad, 'tamam'); };
if (/^\s+eleskirt: \{/m.test(fs.readFileSync(path.join(KOK, 'ornek/ilce.js'), 'utf8'))) { console.log('zaten bağlı'); process.exit(0); }
isle('ilce.js', [
  ["  dogubayazit: {\n    ad: 'Doğubayazıt', veri:", `  eleskirt: ${JSON.stringify(KAYIT)},\n  dogubayazit: {\n    ad: 'Doğubayazıt', veri:`],
  ["kapilar: [{ hedef: 'taslicay', x: 22600,", `kapilar: [${JSON.stringify(MERKEZ_KAPISI)}, { hedef: 'taslicay', x: 22600,`],
  ['  diyadin: { zemin: true, grup:', yapi.trimEnd() + '\n  diyadin: { zemin: true, grup:'],
]);
isle('giris.js', [["{ id: 'eleskirt', ad: 'Eleşkirt', e: 39.80, b: 42.67, not: '' }", "{ id: 'eleskirt', ad: 'Eleşkirt', e: 39.80, b: 42.67, acik: true, not: '' }"]]);
isle('isik-havuzu.js', [["'diyadin_kanyon', 'diyadin_kaplica']", "'diyadin_kanyon', 'diyadin_kaplica', 'eleskirt_giris', 'eleskirt_kanal', 'eleskirt_cami', 'eleskirt_stat', 'eleskirt_kamu', 'eleskirt_carsi']"]]);
