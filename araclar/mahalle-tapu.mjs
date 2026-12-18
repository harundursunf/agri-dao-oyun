// Parçadaki her binanın kat sayısını ve dükkânını tapu kaydından (TKGM parsel niteliği) doldurur.
// Kullanım: node araclar/mahalle-tapu.mjs <mahalle> <parça-id> [--dosya yol.json] [--kuru]
//   Her binanın ortasındaki parsel: önce ciktilar/mahalle/parsel/ önbelleğinde aranır, yoksa TKGM'den 1,5 sn arayla çekilir.
//   Nitelikte "N Katlı" / "Beş Katlı" varsa kat = N; "Dükkan / İşyeri / Mağaza" varsa dukkan; cami / okul / lise / resmî
//   yapı varsa tur. Binaya "tapu": nitelik yazılır (kaynak izi). Katı bulunamayan binanın tahmini kalır.
//   --kuru: dosyaya yazmaz, yalnız listeler.
import fs from 'node:fs';
import path from 'node:path';
import { KOK, latlon, xz } from './uydu-ortak.mjs';
import { parcaDonusum, binaZemini } from '../ornek/mahalle.js';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const [MAH, PID] = arg.filter((a, i) => !a.startsWith('--') && arg[i - 1] !== '--dosya');
const DOSYA = deger('--dosya') ?? path.join(KOK, 'ornek/veri/mahalle', MAH + '.json');
const veri = JSON.parse(fs.readFileSync(DOSYA, 'utf8')), parca = veri.parcalar.find((p) => p.id === PID);
if (!parca) { console.error('kullanım: node araclar/mahalle-tapu.mjs <mahalle> <parça-id> [--dosya yol] [--kuru]'); process.exit(1); }
const KLAS = path.join(KOK, 'ciktilar/mahalle/parsel'); fs.mkdirSync(KLAS, { recursive: true });

const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const onbellek = fs.readdirSync(KLAS).map((f) => { const j = JSON.parse(fs.readFileSync(path.join(KLAS, f), 'utf8')), g = j.geometry; const h = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]; return { j, p: h.flatMap(([lon, lat]) => xz(lat, lon)) }; });
async function parsel(x, z) {
  const var_ = onbellek.find((o) => icindeMi(x, z, o.p)); if (var_) return var_.j;
  const [lat, lon] = latlon(x, z);
  await new Promise((c) => setTimeout(c, 1500));
  try {
    const r = await fetch(`https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api/parsel/${lat.toFixed(6)}/${lon.toFixed(6)}/`, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) return null;
    const j = await r.json(); if (!j.geometry) return null;
    const p = j.properties, g = j.geometry, h = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
    fs.writeFileSync(path.join(KLAS, `${p.mahalleId}-${p.adaNo}-${p.parselNo}.json`), JSON.stringify(j));
    onbellek.push({ j, p: h.flatMap(([lon, lat]) => xz(lat, lon)) });
    return j;
  } catch { return null; }
}
const SAYI = { tek: 1, bir: 1, iki: 2, 'üç': 3, 'dört': 4, 'beş': 5, 'altı': 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, 'on bir': 11, 'on iki': 12 };
function coz(nitelik) {
  // TKGM büyük harfi çoğu zaman noktasız yazar ("Iki Katlı" = İki): kelime başındaki ı → i
  const t = nitelik.toLocaleLowerCase('tr').replace(/(^|[\s,.(])ı/g, '$1i'), o = {};
  const m = t.match(/(\d+|on bir|on iki|tek|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on)\s*kat(?:lı|li)?(?=[\s,.]|$)/); // "7 Katlı", "Beş Katlı", "2 Kat Betonarme"; "zemin katı" değil
  if (m) o.kat = /^\d+$/.test(m[1]) ? +m[1] : SAYI[m[1]];
  if (/dükkan|dükkân|işyeri|iş yeri|mağaza|market/.test(t)) o.dukkan = true;
  if (/cami|mescit/.test(t)) o.tur = 'cami';
  else if (/okul|lise|hastane|hükümet|belediye|adliye|karakol|lojman/.test(t)) o.tur = 'resmi';
  return o;
}
const D = parcaDonusum(parca);
let degisen = 0;
for (const [i, b] of (parca.binalar ?? []).entries()) {
  const p = binaZemini(veri, parca, b, D); let cx = 0, cz = 0; for (let k = 0; k < p.length; k += 2) { cx += p[k]; cz += p[k + 1]; } cx /= p.length / 2; cz /= p.length / 2;
  const j = await parsel(cx, cz);
  if (!j) { console.log(`${i}: parsel yok (kat ${b.kat} tahmin kalır)`); continue; }
  const pr = j.properties, o = coz(pr.nitelik ?? '');
  const once = `kat ${b.kat}${b.dukkan ? ' dükkân' : ''}${b.tur ? ' ' + b.tur : ''}`;
  if (o.kat && o.kat <= 15) b.kat = o.kat;
  if (o.dukkan) b.dukkan = true;
  if (o.tur) b.tur = o.tur;
  b.tapu = pr.nitelik;
  const sonra = `kat ${b.kat}${b.dukkan ? ' dükkân' : ''}${b.tur ? ' ' + b.tur : ''}`;
  if (once !== sonra) degisen++;
  console.log(`${i}: ${pr.adaNo}/${pr.parselNo} "${pr.nitelik}" → ${once === sonra ? sonra : once + ' ⇒ ' + sonra}`);
}
if (!arg.includes('--kuru')) { fs.writeFileSync(DOSYA, JSON.stringify(veri, null, 1)); console.log(`${degisen} bina değişti → ${DOSYA}`); }
