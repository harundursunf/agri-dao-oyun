// Doğubayazıt köyleri için veri hazırlayıcı (bir kez çalışır).
// Girdi: OSM (Overpass; ciktilar/onbellek/osm/koy-*.json), Microsoft bina tabanları (ciktilar/onbellek/ms-binalar),
//        Copernicus GLO-30 yükseklik (eski projenin önbelleği, E043/E044).
// Çıktı: ornek/veri/koyler.json  { karo, koyler, yollar, camurlar, tabelalar, dereler, sular, elektrik }
//        ornek/veri/koyler.bin   2 km'lik köy karolarının 20 m yükseklik ızgaraları (101×101) (Uint16 desimetre, 1000 m tabanlı, art arda)
//        ornek/veri/koyler-ortu.bin  aynı ızgaraların ESA WorldCover sınıfları (Uint8)
// Köy adları OSM'deki 'name' etiketinden; uydurma ad yok. Adsız mezralar listede, adsız gösterilir.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const KOK = path.join(import.meta.dirname, '..'), CIKTI = path.join(import.meta.dirname, 'veri');
const ESKI = process.env.AGRI_ESKI ?? 'C:/agrioyun', ONB_ESKI = path.join(ESKI, 'araclar/onbellek'), ONB = path.join(KOK, 'ciktilar/onbellek');
const GT = await import(pathToFileURL(path.join(ESKI, 'node_modules/geotiff/dist-module/geotiff.js')).href);
const LAT0 = 39.52038, LON0 = 44.12910, MLAT = 111025, MLON = 86011;
const xz = (lat, lon) => [(lon - LON0) * MLON, -(lat - LAT0) * MLAT];
const latlon = (x, z) => [LAT0 - z / MLAT, LON0 + x / MLON];
const meta = JSON.parse(fs.readFileSync(path.join(CIKTI, 'meta.json'), 'utf8'));
const kutuOf = (b) => ({ x0: b.x0, z0: b.z0, x1: b.x0 + (b.nx - 1) * b.dx, z1: b.z0 + (b.nz - 1) * b.dz });
const VAR_IZGARA = [kutuOf(meta.yakin), ...Object.values(meta.ekler ?? {}).map(kutuOf)]; // mevcut ayrıntılı ızgaralar
const UZAK = kutuOf(meta.uzak);
const icinde = (k, x, z, pay = 0) => x >= k.x0 - pay && x <= k.x1 + pay && z >= k.z0 - pay && z <= k.z1 + pay;
const H = (a, b) => { let h = Math.imul(Math.round(a * 7) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 13) + 0x165667b1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// ---- OSM ----
const osmOku = (ad) => { const y = path.join(ONB, 'osm', ad); return fs.existsSync(y) ? JSON.parse(fs.readFileSync(y, 'utf8')).elements : []; };
const ham = osmOku('koy-yerler.json');
const yolOge = ['koy-yol0.json', 'koy-yol1.json', 'koy-yol2.json', 'koy-yol3.json'].flatMap(osmOku);
const binaOge = ['koy-bina0.json', 'koy-bina1.json'].flatMap(osmOku);
if (!ham.length) { console.error('koy-yerler.json yok (ciktilar/onbellek/osm)'); process.exit(1); }
const koyler = [];
for (const e of ham) {
  const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
  if (lat == null) continue;
  const [x, z] = xz(lat, lon);
  if (!icinde(UZAK, x, z, -500)) continue; // kaba arazinin dışında (çok uzak) köy alınmaz
  koyler.push({ id: 'k' + e.id, ad: t.name ?? null, adKu: t['name:ku'] ?? null, tur: t.place, x: Math.round(x), z: Math.round(z), wikidata: t.wikidata ?? null, binalar: [], cami: [], okul: [], cesme: [], mezarlik: [], duvar: [], saha: [] });
}
console.log(`köy ${koyler.filter((k) => k.tur === 'village').length}, mezra ${koyler.filter((k) => k.tur === 'hamlet').length}`);

async function pencere(dosya, kutu) {
  if (!fs.existsSync(dosya)) return null;
  const img = await (await GT.fromFile(dosya)).getImage();
  const [ox, oy] = img.getOrigin(), [rx, ry] = img.getResolution(), W = img.getWidth(), Hh = img.getHeight();
  const c0 = Math.max(0, Math.floor((kutu.lonA - ox) / rx) - 2), c1 = Math.min(W, Math.ceil((kutu.lonB - ox) / rx) + 2);
  const r0 = Math.max(0, Math.floor((kutu.latB - oy) / ry) - 2), r1 = Math.min(Hh, Math.ceil((kutu.latA - oy) / ry) + 2);
  if (c1 <= c0 || r1 <= r0) return null;
  const [veri] = await img.readRasters({ window: [c0, r0, c1, r1] });
  return { veri, w: c1 - c0, h: r1 - r0, ox: ox + c0 * rx, oy: oy + r0 * ry, rx, ry };
}
function ornekle(p, lat, lon) {
  const fx = (lon - p.ox) / p.rx - 0.5, fy = (lat - p.oy) / p.ry - 0.5;
  if (!(fx >= 0 && fy >= 0 && fx <= p.w - 1 && fy <= p.h - 1)) return NaN;
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, x1 = Math.min(x0 + 1, p.w - 1), y1 = Math.min(y0 + 1, p.h - 1), v = (x, y) => p.veri[y * p.w + x];
  return (v(x0, y0) * (1 - tx) + v(x1, y0) * tx) * (1 - ty) + (v(x0, y1) * (1 - tx) + v(x1, y1) * tx) * ty;
}
const [latA] = latlon(0, UZAK.z1), [latB] = latlon(0, UZAK.z0), [, lonA] = latlon(UZAK.x0, 0), [, lonB] = latlon(UZAK.x1, 0);
const paftalar = (await Promise.all([
  pencere(path.join(ONB_ESKI, 'dem/glo30-opentopo/Copernicus_DSM_10_N39_00_E044_00_DEM.tif'), { latA, latB, lonA: Math.max(lonA, 44), lonB }),
  pencere(path.join(ONB_ESKI, 'dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif'), { latA, latB, lonA, lonB: Math.min(lonB, 44) }),
])).filter(Boolean);
const yukseklik = (lat, lon) => { for (const p of paftalar) { const h = ornekle(p, lat, lon); if (Number.isFinite(h)) return h; } return NaN; };
const wcTiff = await GT.fromFile(path.join(ONB_ESKI, 'worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif'));
const wcImg0 = await wcTiff.getImage(0);
async function ortuIzgarasi(b) {
  const [la1, lo0] = latlon(b.x0 - ADIM, b.z0 - ADIM), [la0, lo1] = latlon(b.x0 + b.nx * ADIM, b.z0 + b.nz * ADIM);
  const [ox, oy] = wcImg0.getOrigin(), [rx, ry] = wcImg0.getResolution();
  const c0 = Math.floor((lo0 - ox) / rx), c1 = Math.ceil((lo1 - ox) / rx), r0 = Math.floor((la1 - oy) / ry), r1 = Math.ceil((la0 - oy) / ry);
  const [veri] = await wcImg0.readRasters({ window: [c0, r0, c1, r1] });
  const w = c1 - c0, hh = r1 - r0, pox = ox + c0 * rx, poy = oy + r0 * ry, out = new Uint8Array(b.nx * b.nz), say = new Uint16Array(101);
  for (let j = 0; j < b.nz; j++) for (let i = 0; i < b.nx; i++) {
    const x = b.x0 + i * ADIM, z = b.z0 + j * ADIM, [laU, loS] = latlon(x - ADIM / 2, z - ADIM / 2), [laA, loG] = latlon(x + ADIM / 2, z + ADIM / 2);
    const cc0 = Math.max(0, Math.floor((loS - pox) / rx)), cc1 = Math.min(w - 1, Math.floor((loG - pox) / rx)), rr0 = Math.max(0, Math.floor((laU - poy) / ry)), rr1 = Math.min(hh - 1, Math.floor((laA - poy) / ry));
    let en = 0, enS = 0; const gor = [];
    for (let r = rr0; r <= rr1; r++) for (let c = cc0; c <= cc1; c++) { const v = veri[r * w + c]; if (!v || v > 100) continue; if (!say[v]) gor.push(v); if (++say[v] > enS) { enS = say[v]; en = v; } }
    for (const v of gor) say[v] = 0;
    out[j * b.nx + i] = en;
  }
  return out;
}

// ---- binalar: OSM (öncelikli) + Microsoft; köy merkezine 1,1 km içinde ----
const enYakinKoy = (x, z, sinir = 1100) => { let en = null, d = sinir; for (const k of koyler) { const dd = Math.hypot(k.x - x, k.z - z); if (dd < d) { d = dd; en = k; } } return en; };
const alan = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return Math.abs(a) / 2; };
const merkez = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const kasabaIci = (x, z) => icinde(kutuOf(meta.yakin), x, z, -50); // kasaba binaları zaten sehir.json'da
const gorulen = new Set();
let osmB = 0, msB = 0;
for (const e of binaOge) {
  if (gorulen.has(e.type + e.id)) continue; gorulen.add(e.type + e.id);
  const t = e.tags ?? {};
  if (e.type === 'node') {
    const [x, z] = xz(e.lat, e.lon), k = enYakinKoy(x, z); if (!k) continue;
    if (t.amenity === 'place_of_worship') k.cami.push([Math.round(x), Math.round(z)]);
    else if (t.amenity === 'school') k.okul.push([Math.round(x), Math.round(z)]);
    else k.cesme.push([Math.round(x), Math.round(z)]);
    continue;
  }
  if (!e.geometry || e.geometry.length < 4) continue;
  const p = e.geometry.slice(0, -1).map((g) => xz(g.lat, g.lon).map((v) => Math.round(v * 10) / 10));
  const [cx, cz] = merkez(p);
  if (kasabaIci(cx, cz)) continue;
  const k = enYakinKoy(cx, cz); if (!k) continue;
  if (t.landuse) continue; // yerleşim alanı sınırı yalnız bilgi
  const tur = t.amenity === 'place_of_worship' || t.building === 'mosque' ? 'cami' : t.amenity === 'school' || t.building === 'school' ? 'okul' : t.building === 'barn' || t.building === 'farm_auxiliary' || t.building === 'cowshed' || t.building === 'stable' ? 'ahir' : 'ev';
  if (tur === 'cami') k.cami.push([Math.round(cx), Math.round(cz)]);
  if (tur === 'okul') k.okul.push([Math.round(cx), Math.round(cz)]);
  const ek = {}; // OSM'de varsa kat sayısı ve çatı biçimi/rengi (çok az binada var)
  if (Number(t['building:levels']) > 0) ek.kat = Math.round(Number(t['building:levels']));
  if (t['roof:shape']) ek.cati = t['roof:shape'];
  if (t['roof:colour']) ek.catiRenk = t['roof:colour'];
  k.binalar.push({ p, tur, kaynak: 'o', ...ek }); osmB++;
}
for (const dosya of fs.readdirSync(path.join(ONB, 'ms-binalar'))) {
  const satirlar = zlib.gunzipSync(fs.readFileSync(path.join(ONB, 'ms-binalar', dosya))).toString('utf8').split('\n');
  for (const s of satirlar) {
    if (!s.includes('"Polygon"')) continue;
    const f = JSON.parse(s), halka = f.geometry.coordinates[0];
    const [lon, lat] = halka[0], [x0, z0] = xz(lat, lon);
    const k = enYakinKoy(x0, z0); if (!k || kasabaIci(x0, z0)) continue;
    const p = halka.slice(0, -1).map(([lo, la]) => xz(la, lo).map((v) => Math.round(v * 10) / 10));
    const [cx, cz] = merkez(p);
    if (k.binalar.some((b) => b.kaynak === 'o' && icindeMi(cx, cz, b.p))) continue;
    const a = alan(p);
    if (a < 12) continue;
    // uzun, büyük ve alçak yapılar çoğunlukla ahır (yalnız görünüm sınıfı; veride tür yok)
    const tur = a > 160 && H(cx, cz) < 0.7 ? 'ahir' : 'ev';
    k.binalar.push({ p, tur, kaynak: 'm' }); msB++;
  }
}
console.log(`köy binası: OSM ${osmB}, Microsoft ${msB}`);

// ---- ek OSM: cami ve okul alanları, çeşme ve pınarlar, mezarlıklar, taş duvarlar, sahalar (köye); dereler, göletler, elektrik hatları (ilçe) ----
const ekOge = ['koy-ek0.json', 'koy-ek1.json', 'koy-ek2.json', 'koy-ek3.json'].flatMap(osmOku);
const gorulenEk = new Set(), dereler = [], sular = [], elektrik = [], ekSay = { cami: 0, okul: 0, cesme: 0, mezarlik: 0, duvar: 0, saha: 0 };
const kasabaDisi = (n) => { const r = []; let q = []; for (const v of n) { if (kasabaIci(v[0], v[1])) { if (q.length > 1) r.push(q); q = []; } else q.push(v); } if (q.length > 1) r.push(q); return r; };
const alanaAta = (k, p, tur, avluEsik) => { // alanın içindeki en büyük binayı o türe çevir; içinde bina yoksa alanın kendisi bina olur (küçükse)
  const icteki = k.binalar.filter((b) => { const [x, z] = merkez(b.p); return icindeMi(x, z, p); }).sort((a, b) => alan(b.p) - alan(a.p));
  if (icteki.length) { icteki[0].tur = tur; return true; }
  if (alan(p) < avluEsik) { k.binalar.push({ p, tur, kaynak: 'o' }); return true; }
  return false;
};
for (const e of ekOge) {
  if (gorulenEk.has(e.type + e.id)) continue; gorulenEk.add(e.type + e.id);
  const t = e.tags ?? {};
  if (e.type === 'node') {
    const [x, z] = xz(e.lat, e.lon); if (kasabaIci(x, z)) continue;
    const yer = [Math.round(x), Math.round(z)];
    if (/^(drinking_water|fountain|water_point)$/.test(t.amenity ?? '') || t.natural === 'spring') { const k = enYakinKoy(x, z, 1500); if (k) { k.cesme.push(yer); ekSay.cesme++; } }
    else if (t.amenity === 'place_of_worship') { const k = enYakinKoy(x, z, 1300); if (k && !k.cami.some(([a, b]) => Math.hypot(a - x, b - z) < 30)) k.cami.push(yer); }
    else if (t.amenity === 'school') { const k = enYakinKoy(x, z, 1300); if (k && !k.okul.some(([a, b]) => Math.hypot(a - x, b - z) < 30)) k.okul.push(yer); }
    continue;
  }
  if (!e.geometry || e.geometry.length < 2) continue;
  const n = e.geometry.map((g) => xz(g.lat, g.lon).map((v) => Math.round(v * 10) / 10));
  const kapali = n.length > 3 && n[0][0] === n[n.length - 1][0] && n[0][1] === n[n.length - 1][1], p = kapali ? n.slice(0, -1) : n;
  if (t.waterway) { for (const q of kasabaDisi(n)) dereler.push({ tur: t.waterway, ad: t.name ?? null, n: q }); continue; }
  if (t.power) { for (const q of kasabaDisi(n)) elektrik.push({ tur: t.power, n: q }); continue; }
  const [cx, cz] = merkez(p);
  if (kasabaIci(cx, cz)) continue;
  if (kapali && (t.natural === 'water' || t.landuse === 'reservoir' || t.landuse === 'basin')) { if (alan(p) < 4e6) sular.push({ p }); continue; }
  if (kapali && t.amenity === 'place_of_worship') { const k = enYakinKoy(cx, cz, 1300); if (k && alanaAta(k, p, 'cami', 2500)) { ekSay.cami++; if (!k.cami.some(([a, b]) => Math.hypot(a - cx, b - cz) < 30)) k.cami.push([Math.round(cx), Math.round(cz)]); } continue; }
  if (kapali && t.amenity === 'school') { const k = enYakinKoy(cx, cz, 1300); if (k && alanaAta(k, p, 'okul', 1500)) { ekSay.okul++; if (!k.okul.some(([a, b]) => Math.hypot(a - cx, b - cz) < 30)) k.okul.push([Math.round(cx), Math.round(cz)]); } continue; }
  if (kapali && (t.landuse === 'cemetery' || t.amenity === 'grave_yard')) { const k = enYakinKoy(cx, cz, 2000); if (k) { k.mezarlik.push(p); ekSay.mezarlik++; } continue; }
  if (kapali && t.leisure === 'pitch') { const k = enYakinKoy(cx, cz, 1500); if (k) { k.saha.push(p); ekSay.saha++; } continue; }
  if (t.barrier === 'wall' || t.barrier === 'retaining_wall') { const k = enYakinKoy(cx, cz, 1300); if (k) { k.duvar.push(n); ekSay.duvar++; } continue; }
}
console.log(`ek OSM: köylere ${JSON.stringify(ekSay)}; ilçede dere ${dereler.length}, gölet ${sular.length}, elektrik hattı ${elektrik.length}`);

// ---- 20 m köy karoları: ilçe 1 km'lik kafese bölünür; köyün evlerini (ve merkezin ±500 m'sini) 150 m payla örten karolar ayrıntılı olur ----
// Komşu karolar ortak kenarlarda aynı örnekleri taşır (dikiş yok). Mevcut ayrıntılı ızgaralara (kasaba, dağ, meteor, Nuh)
// değen karo alınmaz: orada zaten ayrıntılı arazi var.
const ADIM = 20, KARO = 1000, KN = KARO / ADIM + 1, KX0 = -50000, KZ0 = -40000;
const karoMap = new Map();
const cakisir = (a, b) => !(a.x1 <= b.x0 || a.x0 >= b.x1 || a.z1 <= b.z0 || a.z0 >= b.z1);
for (const k of koyler) {
  if (VAR_IZGARA.some((b) => icinde(b, k.x, k.z, 300))) continue; // kasaba, dağ, meteor, Nuh içinde
  const kk = { x0: k.x - 500, z0: k.z - 500, x1: k.x + 500, z1: k.z + 500 };
  for (const b of k.binalar) for (const [x, z] of b.p) { kk.x0 = Math.min(kk.x0, x - 150); kk.x1 = Math.max(kk.x1, x + 150); kk.z0 = Math.min(kk.z0, z - 150); kk.z1 = Math.max(kk.z1, z + 150); }
  for (let ti = Math.floor((kk.x0 - KX0) / KARO); ti <= Math.floor((kk.x1 - KX0) / KARO); ti++)
    for (let tj = Math.floor((kk.z0 - KZ0) / KARO); tj <= Math.floor((kk.z1 - KZ0) / KARO); tj++) {
      const kutu = { x0: KX0 + ti * KARO, z0: KZ0 + tj * KARO, x1: KX0 + (ti + 1) * KARO, z1: KZ0 + (tj + 1) * KARO };
      if (VAR_IZGARA.some((b) => cakisir(kutu, b))) continue;
      if (kutu.x0 < UZAK.x0 + 400 || kutu.x1 > UZAK.x1 - 400 || kutu.z0 < UZAK.z0 + 400 || kutu.z1 > UZAK.z1 - 400) continue;
      karoMap.set(ti + ',' + tj, { ti, tj, ...kutu });
    }
}

const karolar = [], parcalar = [], ortuParcalar = [];
for (const K of [...karoMap.values()].sort((a, b) => a.tj - b.tj || a.ti - b.ti)) {
  const h = new Float32Array(KN * KN);
  for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) { const [la, lo] = latlon(K.x0 + i * ADIM, K.z0 + j * ADIM); let v = yukseklik(la, lo); if (!Number.isFinite(v)) { const [a, b] = [-ADIM, ADIM].map((d) => yukseklik(...latlon(K.x0 + i * ADIM + d, K.z0 + j * ADIM))).filter(Number.isFinite); v = b === undefined ? a : (a + b) / 2; } h[j * KN + i] = Number.isFinite(v) ? v : 1700; } // iki yükselti karosunun dikişinde değer yok: yanındakilerin ortalaması (yoksa 900 m'lik yarık)
  karolar.push([K.ti, K.tj]); parcalar.push(h); ortuParcalar.push(await ortuIzgarasi({ x0: K.x0, z0: K.z0, nx: KN, nz: KN }));
}
for (const k of koyler) { const ti = Math.floor((k.x - KX0) / KARO), tj = Math.floor((k.z - KZ0) / KARO); k.ayrintili = karoMap.has(ti + ',' + tj); }
console.log(`köy karosu ${karolar.length} (${KARO} m, ${ADIM} m; toplam ${karolar.length * KN * KN} örnek, ${(karolar.length * KN * KN * 2 / 1048576).toFixed(1)} MB)`);

// ---- yollar: kasaba verisinin dışındaki ana yollar + köylere 1,5 km içindeki köy yolları ve toprak yollar ----
const ASFALT = new Set(['asphalt', 'paved', 'concrete', 'paving_stones', 'sett']);
const TOPRAK = new Set(['unpaved', 'gravel', 'fine_gravel', 'dirt', 'ground', 'compacted', 'sand', 'earth', 'mud', 'grass']);
const yollar = [];
const gorulenYol = new Set();
for (const e of yolOge) {
  if (e.type !== 'way' || !e.geometry || gorulenYol.has(e.id)) continue; gorulenYol.add(e.id);
  const t = e.tags ?? {}, hw = t.highway;
  let n = e.geometry.map((g) => xz(g.lat, g.lon).map((v) => Math.round(v * 10) / 10));
  const anaYol = ['trunk', 'primary', 'secondary', 'tertiary'].includes(hw);
  const koyeYakin = n.some(([x, z]) => koyler.some((k) => Math.hypot(k.x - x, k.z - z) < 1500));
  if (!anaYol && !(hw === 'unclassified' || koyeYakin)) continue;
  if (hw === 'service' && !koyeYakin) continue;
  // kasaba içindeki kısım (sehir.json zaten çiziyor) atılır; parçalar ayrı yollar olur
  const parcalar2 = []; let p = [];
  for (const q of n) { if (kasabaIci(q[0], q[1])) { if (p.length > 1) parcalar2.push(p); p = []; } else p.push(q); }
  if (p.length > 1) parcalar2.push(p);
  const yuzey = ASFALT.has(t.surface) ? 'asfalt' : TOPRAK.has(t.surface) ? 'toprak' : anaYol ? 'asfalt' : hw === 'track' ? 'toprak' : hw === 'unclassified' ? 'stabilize' : 'toprak';
  const tur = hw === 'trunk' || hw === 'primary' ? 'ana' : hw === 'secondary' || hw === 'tertiary' ? 'ara' : yuzey === 'asfalt' ? 'sokak' : 'toprak';
  for (const q of parcalar2) yollar.push({ tur, yuzey, ad: t.name ?? null, n: q });
}
console.log(`ilçe yolu ${yollar.length} (asfalt ${yollar.filter((y) => y.yuzey === 'asfalt').length}, stabilize ${yollar.filter((y) => y.yuzey === 'stabilize').length}, toprak ${yollar.filter((y) => y.yuzey === 'toprak').length})`);

// ---- çamur: toprak ve stabilize yollarda yer yer, köy içinde daha sık (konuma bağlı, her derlemede aynı) ----
const camurlar = [];
for (const y of yollar) {
  if (y.yuzey === 'asfalt') continue;
  let iz = 0;
  for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += 10) {
      iz += 10;
      const x = ax + ((bx - ax) * s) / L, z = az + ((bz - az) * s) / L, k = enYakinKoy(x, z, 700);
      const aralik = k ? 110 : y.yuzey === 'toprak' ? 260 : 600;
      if (iz < aralik) continue;
      iz = 0;
      if (H(x, z) < (k ? 0.5 : 0.35)) camurlar.push([Math.round(x), Math.round(z), Math.round(k ? 4 + H(z, x) * 5 : 5 + H(z, x) * 7)]);
    }
  }
}
console.log(`çamur noktası ${camurlar.length}`);

// ---- köy tabelaları: köy merkezinden ~R yarıçapı kesen yolların girişinde, yolun sağında, dışa bakan ----
const tabelalar = [];
for (const k of koyler) {
  if (!k.ad || k.tur !== 'village') continue;
  // yarıçap: evlerin %90'ının içinde kaldığı uzaklık + 50 m (tabela yerleşimin bittiği yerde)
  const uz = k.binalar.map((b) => { const [x, z] = merkez(b.p); return Math.hypot(x - k.x, z - k.z); }).sort((a, b) => a - b);
  const R = uz.length >= 3 ? Math.min(1100, Math.max(220, uz[Math.floor(uz.length * 0.9)] + 50)) : 320;
  const konan = [];
  for (const y of yollar) for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], da = Math.hypot(ax - k.x, az - k.z), db = Math.hypot(bx - k.x, bz - k.z);
    if ((da - R) * (db - R) > 0) continue;
    const t = (R - da) / (db - da), x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    if (konan.some(([px, pz]) => Math.hypot(px - x, pz - z) < 120) || konan.length >= 4) continue;
    const disX = (da > db ? ax - bx : bx - ax), disZ = (da > db ? az - bz : bz - az), L = Math.hypot(disX, disZ) || 1; // köyden dışa
    const fx = -disX / L, fz = -disZ / L, sagX = -fz, sagZ = fx; // köye giren sürücünün sağı
    tabelalar.push({ ad: k.ad, koy: k.id, x: Math.round(x + sagX * 5), z: Math.round(z + sagZ * 5), yon: +Math.atan2(disX, disZ).toFixed(3) });
    konan.push([x, z]);
  }
}
console.log(`köy tabelası ${tabelalar.length}`);

// ---- yaz ----
// yükseklik Uint16: h = 1000 + v / 10 (desimetre; köyler 1.500–2.700 m arasında) — dosya yarıya iner
fs.writeFileSync(path.join(CIKTI, 'koyler.bin'), Buffer.concat(parcalar.map((h) => Buffer.from(Uint16Array.from(h, (v) => Math.max(0, Math.min(65535, Math.round((v - 1000) * 10)))).buffer))));
fs.writeFileSync(path.join(CIKTI, 'koyler-ortu.bin'), Buffer.concat(ortuParcalar.map((h) => Buffer.from(h.buffer))));
for (const k of koyler) { if (!k.ad) delete k.ad; if (!k.adKu) delete k.adKu; if (!k.wikidata) delete k.wikidata; for (const b of k.binalar) delete b.kaynak; for (const a of ['mezarlik', 'duvar', 'saha', 'cesme']) if (!k[a].length) delete k[a]; }
fs.writeFileSync(path.join(CIKTI, 'koyler.json'), JSON.stringify({
  kaynak: 'Köy adları ve konumları, yollar, OSM binaları: © OpenStreetMap katkıda bulunanları (ODbL). Bina tabanları: Microsoft (ODbL). Yükselti: Copernicus GLO-30. Arazi örtüsü: ESA WorldCover 2021 (CC BY 4.0).',
  karo: { x0: KX0, z0: KZ0, boy: KARO, adim: ADIM, n: KN, liste: karolar },
  koyler, yollar, camurlar, tabelalar, dereler, sular, elektrik,
}));
const mb = (f) => (fs.statSync(path.join(CIKTI, f)).size / 1048576).toFixed(2) + ' MB';
console.log(`dosyalar: koyler.json ${mb('koyler.json')}, koyler.bin ${mb('koyler.bin')}`);
