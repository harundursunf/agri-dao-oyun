// Mahalle betiklerini (araclar/mahalle-*.mjs, bina-cakisma, yol-egim…) başka bir ilçenin verisiyle koşturan ön yükleme; araclar/ilce-kipi.mjs kullanır.
// Betikler Doğubayazıt'a göre yazıldı ve değiştirilmez; yalnız okudukları yerler ilçeye çevrilir (ortam değişkeni ILCE):
//   ornek/veri/… → ornek/veri/<ilçe>/…    araclar/mahalle-el/… → araclar/ilce/<ilçe>/…    ciktilar/mahalle/<ad>/… → ciktilar/mahalle/<ilçe>/<ad>/… (uydu karoları ortak)
//   ornek/mahalle.js içindeki MAHALLELER → ornek/veri/<ilçe>/mahalle/liste.json
//   mahalle-kur'daki uydu eğikliği ve dükkânlı caddeler (carsiCadde) → araclar/ilce/<ilçe>.mjs'deki egiklik;  mahalle-bina-dok kaydırılmamış ham tabanları okur (ciktilar/onbellek/<ilçe>/bina-ham.json)
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks, syncBuiltinESMExports } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ILCE = process.env.ILCE, KOK = path.join(import.meta.dirname, '..');
if (!/^[a-z-]+$/.test(ILCE ?? '')) throw new Error('ILCE ortam değişkeni yok');
const { default: AYAR } = await import(`./ilce/${ILCE}.mjs`);
const DEGIS = [['ornek/veri', `ornek/veri/${ILCE}`, []], ['araclar/mahalle-el', `araclar/ilce/${ILCE}`, []], ['ciktilar/mahalle', `ciktilar/mahalle/${ILCE}`, ['karo']]].map(([a, b, haric]) => [path.join(KOK, a) + path.sep, path.join(KOK, b) + path.sep, haric]);
export function cevir(f) {
  const s = f instanceof URL ? fileURLToPath(f) : typeof f === 'string' ? path.resolve(f) : null; if (s === null) return f;
  for (const [a, b, haric] of DEGIS) if ((s + path.sep).toLowerCase().startsWith(a.toLowerCase())) {
    const k = s.slice(a.length); return (s + path.sep).toLowerCase().startsWith(b.toLowerCase()) || haric.includes(k.split(path.sep)[0]) ? s : b + k;
  }
  return f;
}
for (const ad of ['readFileSync', 'writeFileSync', 'appendFileSync', 'existsSync', 'readdirSync', 'mkdirSync', 'statSync', 'createReadStream', 'createWriteStream']) { const eski = fs[ad]; fs[ad] = (f, ...a) => eski(cevir(f), ...a); }
if (/mahalle-bina-dok/.test(process.argv[1] ?? '')) { // çizilecek mahallede dam çizgisi gerekir: Microsoft tabanları + onlarda olmayan OSM + camiler (OSM)
  const oku = fs.readFileSync, orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / (p.length / 2), z / (p.length / 2)]; };
  const ic = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  fs.readFileSync = (f, ...a) => { const v = oku(f, ...a); if (!/[\\/]veri[\\/]sehir\.json$/.test(f instanceof URL ? fileURLToPath(f) : String(f))) return v;
    const S = JSON.parse(v), H = JSON.parse(oku(path.join(KOK, 'ciktilar/onbellek', ILCE, 'bina-ham.json'), 'utf8')), K = 60, kova = (L) => { const m = new Map(); for (const b of L) { const [x, z] = (b.c = orta(b.p)), k = Math.floor(x / K) + ',' + Math.floor(z / K); m.has(k) ? m.get(k).push(b) : m.set(k, [b]); } return ([x, z]) => { const o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) o.push(...(m.get(Math.floor(x / K) + i + ',' + (Math.floor(z / K) + j)) ?? [])); return o; }; };
    const cami = H.filter((b) => b.osm && b.tarihi), ck = kova(cami), ms = H.filter((b) => !b.osm && !ck((b.c = orta(b.p))).some((q) => ic(...b.c, q.p))), mk = kova(ms);
    S.binalar = [...ms, ...cami, ...H.filter((b) => b.osm && !b.tarihi && !mk((b.c = orta(b.p))).some((q) => ic(...b.c, q.p) || ic(...q.c, b.p)))].map(({ c, ...b }) => b); return JSON.stringify(S); };
}
{ const eski = fs.copyFileSync; fs.copyFileSync = (a, b, ...c) => eski(cevir(a), cevir(b), ...c); }
syncBuiltinESMExports();
const LISTE = () => fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle/liste.json'), 'utf8');
registerHooks({
  resolve(ad, baglam, sonraki) { // el düzeltmeleri ilçenin klasöründen
    if (/^\.{1,2}\//.test(ad) && baglam.parentURL?.startsWith('file:') && ad.includes('mahalle-el/')) ad = pathToFileURL(cevir(fileURLToPath(new URL(ad, baglam.parentURL)))).href;
    return sonraki(ad, baglam);
  },
  load(url, baglam, sonraki) {
    const r = sonraki(url, baglam);
    if (/\/mahalle-kur\.mjs$/.test(url)) { const e = 'egiklik: { aci: 0, k: 0.26 }', k = String(r.source); if (!k.includes(e)) throw new Error('mahalle-kur.mjs içinde eğiklik bulunamadı'); const cd = "y.ad === 'Ağrı Cd.'", yf = "y.s !== 'yaya' &&"; const dkk = 'kat >= 2 && ek.dukkan'; if (!k.includes(cd) || !k.includes(yf) || !k.includes(dkk)) throw new Error('mahalle-kur.mjs içinde cadde kuralı bulunamadı');
      return { ...r, source: k.replace(e, 'egiklik: ' + JSON.stringify(AYAR.egiklik)).replace(yf, "(y.s !== 'yaya' || CARSI_CD.has(y.ad)) &&").replaceAll(cd, 'CARSI_CD.has(y.ad)').replace(dkk, `kat >= ${AYAR.carsiKat ?? 2} && ek.dukkan`).replace('const yakin =', `const CARSI_CD = new Set(${JSON.stringify(AYAR.carsiCadde ?? [])});\nconst yakin =`) }; }
    if (!/\/ornek\/mahalle\.js$/.test(url)) return r;
    const s = String(r.source), y = s.replace(/export const MAHALLELER = \[[^\]]*\]/, () => `export const MAHALLELER = ${JSON.stringify(JSON.parse(LISTE()))}`);
    if (y === s) throw new Error('mahalle.js içinde MAHALLELER bulunamadı'); return { ...r, source: y };
  },
});
