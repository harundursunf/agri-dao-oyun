// Hızlı örnek için veri hazırlayıcı. Bir kez çalışır, birkaç saniye sürer.
// Girdi: eski projenin önbelleği (C:/agrioyun/araclar/onbellek): OSM (Overpass), Microsoft bina tabanları,
//        Copernicus GLO-30 yükseklik (E043, E044 paftaları).
// Çıktı: ornek/veri/  meta.json, yakin.bin (saray çevresi ~16 m ızgara), uzak.bin (Ağrı Dağı dahil ~200 m ızgara),
//        yakin-ortu.bin, uzak-ortu.bin (ESA WorldCover 10 m arazi örtüsü sınıfı, Uint8),
//        sehir.json (yollar, dereler, binalar, saray; yerel metre koordinatında).
//
// Koordinat: başlangıç noktası saray. x = doğu (m), z = güney (m), y = deniz seviyesinden yükseklik (m).
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { merkeziDoldur } from './doldur.mjs';

const ESKI = process.env.AGRI_ESKI ?? 'C:/agrioyun';
const ONB = path.join(ESKI, 'araclar/onbellek');
const CIKTI = path.join(import.meta.dirname, 'veri');
const GT = await import(pathToFileURL(path.join(ESKI, 'node_modules/geotiff/dist-module/geotiff.js')).href);

// --- projeksiyon (yerel, saray merkezli; 80 km içinde hata ihmal edilir) ---
const LAT0 = 39.52038, LON0 = 44.12910;
const MLAT = 111025, MLON = 86011; // 39.52° enlemde 1° = metre
const xz = (lat, lon) => [(lon - LON0) * MLON, -(lat - LAT0) * MLAT];
const latlon = (x, z) => [LAT0 - z / MLAT, LON0 + x / MLON];

// --- alanlar ---
const YAKIN = { x0: -6300, x1: 2600, z0: -3900, z1: 2200, adim: 16 }; // batı: OSM önbelleğinin sınırına (44,053 D) kadar kasaba
const UZAK = { x0: -40000, x1: 45000, z0: -38000, z1: 25000, adim: 200 };

// --- yükseklik ---
async function pencere(dosya, kutu) {
  const img = await (await GT.fromFile(dosya)).getImage();
  const [ox, oy] = img.getOrigin(), [rx, ry] = img.getResolution();
  const W = img.getWidth(), H = img.getHeight();
  const c0 = Math.max(0, Math.floor((kutu.lonA - ox) / rx) - 2), c1 = Math.min(W, Math.ceil((kutu.lonB - ox) / rx) + 2);
  const r0 = Math.max(0, Math.floor((kutu.latB - oy) / ry) - 2), r1 = Math.min(H, Math.ceil((kutu.latA - oy) / ry) + 2);
  if (c1 <= c0 || r1 <= r0) return null;
  const [veri] = await img.readRasters({ window: [c0, r0, c1, r1] });
  return { veri, w: c1 - c0, h: r1 - r0, ox: ox + c0 * rx, oy: oy + r0 * ry, rx, ry };
}
function ornekle(p, lat, lon) {
  const fx = (lon - p.ox) / p.rx - 0.5, fy = (lat - p.oy) / p.ry - 0.5;
  if (!(fx >= 0 && fy >= 0 && fx <= p.w - 1 && fy <= p.h - 1)) return NaN;
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const x1 = Math.min(x0 + 1, p.w - 1), y1 = Math.min(y0 + 1, p.h - 1), v = (x, y) => p.veri[y * p.w + x];
  return (v(x0, y0) * (1 - tx) + v(x1, y0) * tx) * (1 - ty) + (v(x0, y1) * (1 - tx) + v(x1, y1) * tx) * ty;
}
const [latA] = latlon(0, UZAK.z1), [latB] = latlon(0, UZAK.z0);
const [, lonA] = latlon(UZAK.x0, 0), [, lonB] = latlon(UZAK.x1, 0);
const paftalar = (await Promise.all([
  pencere(path.join(ONB, 'dem/glo30-opentopo/Copernicus_DSM_10_N39_00_E044_00_DEM.tif'), { latA, latB, lonA: Math.max(lonA, 44), lonB }),
  pencere(path.join(ONB, 'dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif'), { latA, latB, lonA, lonB: Math.min(lonB, 44) }),
])).filter(Boolean);
const yukseklik = (lat, lon) => {
  for (const p of paftalar) { const h = ornekle(p, lat, lon); if (Number.isFinite(h)) return h; }
  return NaN;
};
function izgara(a) {
  const nx = Math.round((a.x1 - a.x0) / a.adim) + 1, nz = Math.round((a.z1 - a.z0) / a.adim) + 1;
  const dx = (a.x1 - a.x0) / (nx - 1), dz = (a.z1 - a.z0) / (nz - 1), h = new Float32Array(nx * nz);
  let eksik = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [lat, lon] = latlon(a.x0 + i * dx, a.z0 + j * dz);
    let v = yukseklik(lat, lon);
    if (!Number.isFinite(v)) { v = 1600; eksik++; }
    h[j * nx + i] = v;
  }
  if (eksik) console.warn(`uyarı: ${eksik} örnek yükseklik dışında kaldı`);
  return { bilgi: { x0: a.x0, z0: a.z0, dx, dz, nx, nz }, h };
}
const yakin = izgara(YAKIN), uzak = izgara(UZAK);
// Ağrı Dağı bölgesi (Büyük Ağrı zirvesi ~39,702 K 44,298 D; Küçük Ağrı ~39,650 K 44,406 D): tırmanış ve kayak için 45 m ızgara
const DAG = { x0: 6100, x1: 28460, z0: -25490, z1: -8840, adim: 45 };
const dag = izgara(DAG);
// Meteor Çukuru (OSM, 39,4207 K 44,4020 D) ve Durupınar / Nuh'un Gemisi alanı (~39,4406 K 44,2344 D): gezilecek ek bölgeler
const [mX, mZ] = xz(39.420705, 44.402006), [nX, nZ] = xz(39.4406, 44.2344);
const METEOR = { x0: Math.round(mX - 1000), x1: Math.round(mX + 1000), z0: Math.round(mZ - 1000), z1: Math.round(mZ + 1000), adim: 15 };
const NUH = { x0: Math.round(nX - 1500), x1: Math.round(nX + 1500), z0: Math.round(nZ - 1500), z1: Math.round(nZ + 1500), adim: 20 };
const meteor = izgara(METEOR), nuh = izgara(NUH);

// --- arazi örtüsü (ESA WorldCover 10 m) ---
const ORTU_AD = { 10: 'ağaç', 20: 'çalı', 30: 'çayır', 40: 'tarla', 50: 'yerleşim', 60: 'çıplak', 70: 'kar-buz', 80: 'su', 90: 'sulak', 100: 'yosun' };
async function ortuPencere(tiff, img0, katman, kutu) {
  const img = await tiff.getImage(katman);
  const [ox, oy] = img0.getOrigin(), [rx0, ry0] = img0.getResolution();
  const W = img.getWidth(), H = img.getHeight();
  const rx = rx0 * (img0.getWidth() / W), ry = ry0 * (img0.getHeight() / H);
  const c0 = Math.max(0, Math.floor((kutu.lonA - ox) / rx) - 2), c1 = Math.min(W, Math.ceil((kutu.lonB - ox) / rx) + 2);
  const r0 = Math.max(0, Math.floor((kutu.latB - oy) / ry) - 2), r1 = Math.min(H, Math.ceil((kutu.latA - oy) / ry) + 2);
  if (c1 <= c0 || r1 <= r0) return null;
  const [veri] = await img.readRasters({ window: [c0, r0, c1, r1] });
  return { veri, w: c1 - c0, h: r1 - r0, ox: ox + c0 * rx, oy: oy + r0 * ry, rx, ry };
}
function ortuIzgara(b, p, mod) {
  const out = new Uint8Array(b.nx * b.nz);
  if (!p) return out;
  const say = new Uint16Array(101);
  for (let j = 0; j < b.nz; j++) for (let i = 0; i < b.nx; i++) {
    const x = b.x0 + i * b.dx, z = b.z0 + j * b.dz;
    if (!mod) {
      const [lat, lon] = latlon(x, z);
      const c = Math.floor((lon - p.ox) / p.rx), r = Math.floor((lat - p.oy) / p.ry);
      out[j * b.nx + i] = c >= 0 && c < p.w && r >= 0 && r < p.h ? p.veri[r * p.w + c] : 0;
      continue;
    }
    const [latUst, lonSol] = latlon(x - b.dx / 2, z - b.dz / 2);
    const [latAlt, lonSag] = latlon(x + b.dx / 2, z + b.dz / 2);
    const c0 = Math.max(0, Math.floor((lonSol - p.ox) / p.rx)), c1 = Math.min(p.w - 1, Math.floor((lonSag - p.ox) / p.rx));
    const r0 = Math.max(0, Math.floor((latUst - p.oy) / p.ry)), r1 = Math.min(p.h - 1, Math.floor((latAlt - p.oy) / p.ry));
    if (c1 < c0 || r1 < r0) continue;
    let enSinif = 0, enSay = 0;
    const gorulen = [];
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const v = p.veri[r * p.w + c];
      if (!v || v > 100) continue;
      if (say[v] === 0) gorulen.push(v);
      const s = ++say[v];
      if (s > enSay) { enSay = s; enSinif = v; }
    }
    for (const v of gorulen) say[v] = 0;
    out[j * b.nx + i] = enSinif;
  }
  return out;
}
function ortuDagilim(arr) {
  const m = new Map();
  for (const v of arr) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${k} ${ORTU_AD[k] ?? 'yok'} %${((n * 100) / arr.length).toFixed(1)}`)
    .join(', ');
}
const wcTiff = await GT.fromFile(path.join(ONB, 'worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif'));
const wcImg0 = await wcTiff.getImage(0);
const [yLatA] = latlon(0, YAKIN.z1), [yLatB] = latlon(0, YAKIN.z0);
const [, yLonA] = latlon(YAKIN.x0, 0), [, yLonB] = latlon(YAKIN.x1, 0);
const [wcYakinP, wcUzakP] = await Promise.all([
  ortuPencere(wcTiff, wcImg0, 0, { latA: yLatA, latB: yLatB, lonA: yLonA, lonB: yLonB }),
  ortuPencere(wcTiff, wcImg0, 4, { latA, latB, lonA, lonB }),
]);
const yakinOrtu = ortuIzgara(yakin.bilgi, wcYakinP, true);
const uzakOrtu = ortuIzgara(uzak.bilgi, wcUzakP, false);

// --- OSM ---
const osm = JSON.parse(fs.readFileSync(path.join(ONB, 'osm/dogubayazit-8km.json'), 'utf8')).elements;
const icinde = (x, z, pay = 0) => x > YAKIN.x0 + pay && x < YAKIN.x1 - pay && z > YAKIN.z0 + pay && z < YAKIN.z1 - pay;
const yuvarla = (v) => Math.round(v * 10) / 10;
const cizgi = (geo) => geo.map((n) => xz(n.lat, n.lon));
// kutu içinde kalan parçalara böl
function kirp(noktalar, pay = 30) {
  const parcalar = []; let p = [];
  for (const [x, z] of noktalar) {
    if (icinde(x, z, pay)) p.push(yuvarla(x), yuvarla(z));
    else { if (p.length >= 4) parcalar.push(p); p = []; }
  }
  if (p.length >= 4) parcalar.push(p);
  return parcalar;
}

const SINIF = {
  trunk: ['ana', 11], primary: ['ana', 10], secondary: ['ana', 8], tertiary: ['ara', 7],
  trunk_link: ['ana', 7], primary_link: ['ana', 7], secondary_link: ['ana', 6], tertiary_link: ['ara', 6],
  unclassified: ['sokak', 6], residential: ['sokak', 6], living_street: ['sokak', 5], pedestrian: ['yaya', 9],
  service: ['servis', 4], track: ['toprak', 3.5],
};
const TOPRAK = new Set(['unpaved', 'gravel', 'dirt', 'ground', 'earth', 'compacted', 'fine_gravel', 'sand']);
const yollar = [], dereler = [], binalar = [];
const SARAY_REL = 1382693;
let saray = null, baslangicYolu = null, hedefYolu = null;

for (const e of osm) {
  const t = e.tags ?? {};
  if (e.type === 'way' && t.highway && SINIF[t.highway] && e.geometry) {
    let [sinif, gen] = SINIF[t.highway];
    if (TOPRAK.has(t.surface)) sinif = 'toprak';
    if (t.surface === 'sett' || t.surface === 'cobblestone' || t.surface === 'paving_stones') sinif = 'tas';
    for (const p of kirp(cizgi(e.geometry))) yollar.push({ s: sinif, g: gen, k: t.bridge === 'yes' ? 1 : 0, p, ad: t.name ?? '' });
    if (e.id === 438377106) baslangicYolu = cizgi(e.geometry);
    if (e.id === 989711400) hedefYolu = cizgi(e.geometry);
  } else if (e.type === 'way' && (t.waterway === 'river' || t.waterway === 'stream' || t.waterway === 'canal') && e.geometry) {
    for (const p of kirp(cizgi(e.geometry))) dereler.push({ g: t.waterway === 'river' ? 8 : 3, p });
  } else if (e.type === 'relation' && e.id === SARAY_REL) {
    const halkalar = (rol) => e.members.filter((m) => m.role === rol && m.geometry).map((m) => cizgi(m.geometry).flat().map(yuvarla));
    saray = { dis: halkalar('outer'), ic: halkalar('inner'), ad: t.name };
  } else if (e.type === 'way' && t.building && e.geometry) {
    const n = cizgi(e.geometry);
    if (!n.every(([x, z]) => icinde(x, z, 5))) continue;
    const tarihi = !!t.historic || ['castle', 'mosque', 'ruins'].includes(t.building);
    binalar.push({ id: 'o' + e.id, p: n.slice(0, -1).flat().map(yuvarla), kat: Number(t['building:levels']) || 0, tarihi: tarihi ? 1 : 0, osm: 1 });
  }
}

// --- Microsoft bina tabanları (OSM'de olmayanlar) ---
const icindeMi = (x, z, p) => {
  let ic = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
const osmBinalar = binalar.slice();
const sarayKutu = saray ? (() => {
  const xs = saray.dis.flat().filter((_, i) => i % 2 === 0), zs = saray.dis.flat().filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs) - 15, x1: Math.max(...xs) + 15, z0: Math.min(...zs) - 15, z1: Math.max(...zs) + 15 };
})() : null;
let ms = 0;
const kimlikler = new Set();
for (const dosya of fs.readdirSync(path.join(ONB, 'ms-binalar'))) {
  const satirlar = zlib.gunzipSync(fs.readFileSync(path.join(ONB, 'ms-binalar', dosya))).toString('utf8').split('\n');
  for (const s of satirlar) {
    if (!s.includes('"Polygon"')) continue;
    const f = JSON.parse(s), halka = f.geometry.coordinates[0];
    const [lon, lat] = halka[0];
    const [x, z] = xz(lat, lon);
    if (!icinde(x, z, 20)) continue;
    const n = halka.slice(0, -1).map(([lo, la]) => xz(la, lo));
    const cx = n.reduce((a, b) => a + b[0], 0) / n.length, cz = n.reduce((a, b) => a + b[1], 0) / n.length;
    if (sarayKutu && cx > sarayKutu.x0 && cx < sarayKutu.x1 && cz > sarayKutu.z0 && cz < sarayKutu.z1) continue;
    if (osmBinalar.some((b) => icindeMi(cx, cz, b.p))) continue;
    let id = 'm' + Math.round(cx) + '_' + Math.round(cz);
    while (kimlikler.has(id)) id += 'b';
    kimlikler.add(id);
    binalar.push({ id, p: n.flat().map(yuvarla), kat: 0, tarihi: 0, osm: 0 });
    ms++;
  }
}

// --- yola taşan binaları at (OSM yolu ile Microsoft tabanı her zaman örtüşmüyor) ---
{
  const H = 32, kova = new Map();
  binalar.forEach((b, k) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); }
    for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) {
      const key = a + ',' + c; if (!kova.has(key)) kova.set(key, []); kova.get(key).push(k);
    }
  });
  const atilacak = new Set();
  for (const y of yollar) {
    if (y.s === 'toprak') continue;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az) || 1;
      const tx = (bx - ax) / L, tz = (bz - az) / L, yari = y.g / 2;
      for (let s = 0; s <= L; s += 2) for (const o of [0, yari * 0.6, -yari * 0.6]) {
        const x = ax + tx * s - tz * o, z = az + tz * s + tx * o;
        for (const k of kova.get(Math.floor(x / H) + ',' + Math.floor(z / H)) ?? []) if (!binalar[k].osm && icindeMi(x, z, binalar[k].p)) atilacak.add(k);
      }
    }
  }
  const once = binalar.length;
  binalar.splice(0, binalar.length, ...binalar.filter((_, k) => !atilacak.has(k)));
  console.log(`yola taşan ${once - binalar.length} bina tabanı atıldı`);
}

// --- şehir merkezini sıklaştır (açık veride eksik cephe binaları; bkz. doldur.mjs) ---
{
  const t0 = Date.now();
  const yeni = merkeziDoldur(yollar, binalar, { merkez: [-3950, -2860], yaricap: 1300, sinir: (x, z) => icinde(x, z, 120), yuvarla });
  binalar.push(...yeni);
  console.log(`merkez sıklaştırma: ${yeni.length} bina üretildi (${Date.now() - t0} ms)`);
}

// --- yerler: tarihî/turistik yerler, ibadethaneler, kafeler, parklar, tepeler (OSM; konum ve varsa taban halkası) ---
const yerler = [];
for (const e of osm) {
  const t = e.tags ?? {};
  const tur = t.historic ? 'tarihi:' + t.historic : t.tourism ? 'turizm:' + t.tourism : t.amenity && ['cafe', 'restaurant', 'place_of_worship', 'school', 'hospital', 'townhall', 'bus_station', 'fuel', 'parking', 'pharmacy', 'post_office', 'courthouse', 'university'].includes(t.amenity) ? 'hizmet:' + t.amenity
    : t.leisure ? 'bos:' + t.leisure : t.natural === 'peak' ? 'doga:tepe' : t.shop ? 'dukkan:' + t.shop : null;
  if (!tur) continue;
  let lat = e.lat, lon = e.lon;
  if (e.bounds) { lat = (e.bounds.minlat + e.bounds.maxlat) / 2; lon = (e.bounds.minlon + e.bounds.maxlon) / 2; }
  if (lat == null) continue;
  const [x, z] = xz(lat, lon);
  if (!icinde(x, z, 10)) continue;
  const y = { id: e.type[0] + e.id, tur, ad: t.name ?? '', x: yuvarla(x), z: yuvarla(z) };
  if (t.ele) y.yukseklik = Number(t.ele);
  if (t.wikidata) y.wikidata = t.wikidata;
  if (e.type === 'way' && e.geometry?.length > 3) y.halka = cizgi(e.geometry).slice(0, -1).flat().map(yuvarla);
  yerler.push(y);
}
fs.writeFileSync(path.join(CIKTI, 'yerler.json'), JSON.stringify(yerler));
console.log(`yerler: ${yerler.length} (${[...new Set(yerler.map((y) => y.tur.split(':')[0]))].join(', ')})`);

// --- başlangıç ve hedef ---
const uzaklik = ([x, z]) => Math.hypot(x, z);
let baslangic = { x: -3000, z: -2000, yon: 2.2 };
if (baslangicYolu) {
  const n = baslangicYolu, ters = uzaklik(n[0]) < uzaklik(n[n.length - 1]);
  const s = ters ? n.slice().reverse() : n; // saraydan uzak uçtan başla
  baslangic = { x: s[1][0], z: s[1][1], yon: Math.atan2(s[2][0] - s[1][0], s[2][1] - s[1][1]) };
}
let hedef = { x: 0, z: 40 };
if (hedefYolu) {
  const n = hedefYolu.slice().sort((a, b) => uzaklik(a) - uzaklik(b))[0];
  hedef = { x: yuvarla(n[0]), z: yuvarla(n[1]) };
}

// --- yaz ---
fs.mkdirSync(CIKTI, { recursive: true });
fs.writeFileSync(path.join(CIKTI, 'yakin.bin'), Buffer.from(yakin.h.buffer));
fs.writeFileSync(path.join(CIKTI, 'uzak.bin'), Buffer.from(uzak.h.buffer));
fs.writeFileSync(path.join(CIKTI, 'dag.bin'), Buffer.from(dag.h.buffer));
fs.writeFileSync(path.join(CIKTI, 'meteor.bin'), Buffer.from(meteor.h.buffer));
fs.writeFileSync(path.join(CIKTI, 'nuh.bin'), Buffer.from(nuh.h.buffer));
fs.writeFileSync(path.join(CIKTI, 'yakin-ortu.bin'), Buffer.from(yakinOrtu.buffer));
fs.writeFileSync(path.join(CIKTI, 'uzak-ortu.bin'), Buffer.from(uzakOrtu.buffer));
fs.writeFileSync(path.join(CIKTI, 'meta.json'), JSON.stringify({
  lat0: LAT0, lon0: LON0, mlat: MLAT, mlon: MLON, yakin: yakin.bilgi, uzak: uzak.bilgi, ekler: {
    dag: { ...dag.bilgi, dosya: 'dag.bin', ad: 'Ağrı Dağı' },
    meteor: { ...meteor.bilgi, dosya: 'meteor.bin', ad: 'Meteor Çukuru', merkez: [Math.round(mX), Math.round(mZ)] },
    nuh: { ...nuh.bilgi, dosya: 'nuh.bin', ad: "Durupınar (Nuh'un Gemisi)", merkez: [Math.round(nX), Math.round(nZ)] },
  }, baslangic, hedef,
  atif: 'Harita © OpenStreetMap katkıda bulunanları (ODbL) · Bina tabanları: Microsoft (ODbL) · Yükselti: Copernicus GLO-30 © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, AB ve ESA tarafından Copernicus kapsamında sağlanmıştır · Arazi örtüsü: ESA WorldCover 2021 (CC BY 4.0)',
}, null, 1));
fs.writeFileSync(path.join(CIKTI, 'sehir.json'), JSON.stringify({ yollar, dereler, binalar, saray }));

const mb = (f) => (fs.statSync(path.join(CIKTI, f)).size / 1048576).toFixed(2) + ' MB';
const hs = (g) => { let a = Infinity, b = -Infinity; for (const v of g.h) { a = Math.min(a, v); b = Math.max(b, v); } return `${a.toFixed(0)}–${b.toFixed(0)} m`; };
console.log(`yakın ızgara ${yakin.bilgi.nx}×${yakin.bilgi.nz} (${hs(yakin)}), uzak ${uzak.bilgi.nx}×${uzak.bilgi.nz} (${hs(uzak)})`);
console.log(`yakın örtü: ${ortuDagilim(yakinOrtu)}`);
console.log(`uzak örtü: ${ortuDagilim(uzakOrtu)}`);
console.log(`yol ${yollar.length}, dere ${dereler.length}, bina ${binalar.length} (OSM ${osmBinalar.length}, Microsoft ${ms}), saray ${saray ? saray.dis.length + ' dış/' + saray.ic.length + ' iç halka' : 'YOK'}`);
console.log(`başlangıç ${JSON.stringify(baslangic)}, hedef ${JSON.stringify(hedef)}`);
console.log(`dosyalar: yakin.bin ${mb('yakin.bin')}, uzak.bin ${mb('uzak.bin')}, yakin-ortu.bin ${mb('yakin-ortu.bin')}, uzak-ortu.bin ${mb('uzak-ortu.bin')}, sehir.json ${mb('sehir.json')}`);
