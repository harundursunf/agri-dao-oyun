// Sokağın gerçek eksenini ve parseller arası genişliğini karşılıklı TKGM parsel cephelerinden ölçer.
// Kullanım: node araclar/mahalle-yololc.mjs <mahalle> <parça-id> <u|v> <sabit> <baş> <son> [adım=40] [--yaz etiket] [--g asfalt]
//   u: sokak parçanın u ekseni boyunca uzanır (v ≈ sabit); v: v ekseni boyunca uzanır (u ≈ sabit).
//   baş..son: sokak boyunca ölçüm aralığı (parça çerçevesinde, metre). Her noktada OSM ekseninin iki yanındaki parsel çekilir
//   (önbellek ciktilar/mahalle/parsel; yoksa TKGM'den 1,5 sn arayla), yola bakan kenarları bulunur.
//   --yaz etiket: ornek/veri/mahalle/yollar.json'a düzeltme noktalarını yazar ("not" etiketle başlayan eskiler silinir).
//   --g: o noktalara asfalt genişliği de yazılır (yoksa yalnız eksen kayması). Parsel arası 15 m'yi aşan ölçüm (meydan,
//   kavşak, boş arsa) atlanır.
import fs from 'node:fs';
import path from 'node:path';
import { KOK, latlon, xz } from './uydu-ortak.mjs';
import { parcaDonusum } from '../ornek/mahalle.js';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const duz = arg.filter((a, i) => !a.startsWith('--') && !['--yaz', '--g'].includes(arg[i - 1]));
const [MAH, PID, YON, ...sayi] = duz, [SABIT, BAS, SON, ADIM = 40] = sayi.map(Number);
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle', MAH + '.json'), 'utf8'));
const parca = veri.parcalar.find((p) => p.id === PID);
if (!parca || !['u', 'v'].includes(YON) || !Number.isFinite(SON)) { console.error('kullanım: node araclar/mahalle-yololc.mjs <mahalle> <parça> <u|v> <sabit> <baş> <son> [adım] [--yaz etiket] [--g m]'); process.exit(1); }
const P = parcaDonusum(parca);
// (s: sokak boyunca, t: sokağa dik) ↔ (u, v)
const uv = (s, t) => (YON === 'u' ? [s, t] : [t, s]), st = (u, v) => (YON === 'u' ? [u, v] : [v, u]);
const sehir = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/sehir.json'), 'utf8'));
// OSM ekseninin s konumundaki t'si: s = sabit doğrusunu kesen yol parçalarından sabite en yakını
function eksen(s) {
  let en = null;
  for (const y of sehir.yollar) for (let i = 2; i < y.p.length; i += 2) {
    const [sa, ta] = st(...P.yerel(y.p[i - 2], y.p[i - 1])), [sb, tb] = st(...P.yerel(y.p[i], y.p[i + 1]));
    if ((sa - s) * (sb - s) > 0 || sa === sb) continue;
    const t = ta + ((s - sa) / (sb - sa)) * (tb - ta);
    if (Math.abs(t - SABIT) < 9 && (en === null || Math.abs(t - SABIT) < Math.abs(en.t - SABIT))) en = { t, ad: y.ad || y.s, g: y.g };
  }
  return en;
}
const KLAS = path.join(KOK, 'ciktilar/mahalle/parsel'); fs.mkdirSync(KLAS, { recursive: true });
const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const halka = (j) => { const g = j.geometry; return (g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]).flatMap(([lo, la]) => xz(la, lo)); };
const onb = fs.readdirSync(KLAS).map((f) => { const j = JSON.parse(fs.readFileSync(path.join(KLAS, f), 'utf8')); return { j, p: halka(j) }; });
async function parsel(s, t) {
  const [x, z] = P.dunya(...uv(s, t)), o = onb.find((q) => icindeMi(x, z, q.p)); if (o) return o;
  await new Promise((c) => setTimeout(c, 1500));
  const [lat, lon] = latlon(x, z);
  const r = await fetch(`https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api/parsel/${lat.toFixed(6)}/${lon.toFixed(6)}/`, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) }).catch(() => null);
  if (!r?.ok) return null; const j = await r.json().catch(() => null); if (!j?.geometry) return null;
  const pr = j.properties; fs.writeFileSync(path.join(KLAS, `${pr.mahalleId}-${pr.adaNo}-${pr.parselNo}.json`), JSON.stringify(j));
  const q = { j, p: halka(j) }; onb.push(q); return q;
}
// parselin s ± 3 m şeridinde sokağa bakan kenarı: sokağın − yanındaki parsel için en büyük t, + yanındaki için en küçük t
function cephe(q, s, eksi) {
  let en = null; const p = q.p;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, [sa, ta] = st(...P.yerel(p[i], p[i + 1])), [sb, tb] = st(...P.yerel(p[j], p[j + 1])), n = Math.max(1, Math.ceil(Math.hypot(sb - sa, tb - ta) / 0.5));
    for (let k = 0; k <= n; k++) { const ss = sa + ((sb - sa) * k) / n, tt = ta + ((tb - ta) * k) / n; if (Math.abs(ss - s) > 3) continue; if (en === null || (eksi ? tt > en : tt < en)) en = tt; }
  }
  return en;
}
const sonuc = [];
for (let s = BAS; s <= SON + 1e-6; s += ADIM) {
  const e = eksen(s); if (!e) { console.log(`s ${s}: OSM ekseni bulunamadı`); continue; }
  let a = null, b = null;
  for (const d of [6, 9, 13]) { if (a === null) { const q = await parsel(s, e.t - d); if (q) a = cephe(q, s, true); } if (b === null) { const q = await parsel(s, e.t + d); if (q) b = cephe(q, s, false); } }
  const r = { s, osm: +e.t.toFixed(1), ad: e.ad, eksi: a === null ? null : +a.toFixed(1), arti: b === null ? null : +b.toFixed(1) };
  if (a !== null && b !== null) { r.orta = +((a + b) / 2).toFixed(1); r.arasi = +(b - a).toFixed(1); r.kayma = +(r.orta - e.t).toFixed(1); }
  sonuc.push(r);
  console.log(`s ${s}: ${e.ad} OSM ${r.osm} · cepheler ${r.eksi} / ${r.arti}` + (r.arasi != null ? ` · parsel arası ${r.arasi} m, eksen kayması ${r.kayma}${r.arasi > 15 ? ' (atlandı: >15 m)' : ''}` : ' · eksik'));
}
const etiket = deger('--yaz');
if (etiket) {
  const f = path.join(KOK, 'ornek/veri/mahalle/yollar.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')), r2 = (v) => Math.round(v * 100) / 100, g = deger('--g');
  d.yollar = d.yollar.filter((k) => !(k.not ?? '').startsWith(etiket));
  for (const r of sonuc) {
    if (r.kayma == null || r.arasi > 15) continue;
    const [x, z] = P.dunya(...uv(r.s, r.osm)), [x2, z2] = P.dunya(...uv(r.s, r.orta));
    const k = { x: r2(x), z: r2(z), dx: r2(x2 - x), dz: r2(z2 - z), not: `${etiket}: parsel arası ${r.arasi} m, eksen ${r.kayma > 0 ? '+' : ''}${r.kayma} m` };
    if (g) k.g = +g; d.yollar.push(k);
  }
  fs.writeFileSync(f, JSON.stringify(d, null, 1)); console.log(`yollar.json: "${etiket}" ${d.yollar.filter((k) => k.not?.startsWith(etiket)).length} nokta`);
}
