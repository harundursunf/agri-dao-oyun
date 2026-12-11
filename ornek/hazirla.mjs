// Hızlı örnek için veri hazırlayıcı. Bir kez çalışır, birkaç saniye sürer.
// Girdi: eski projenin önbelleği (C:/agrioyun/araclar/onbellek): OSM (Overpass), Microsoft bina tabanları,
//        Copernicus GLO-30 yükseklik (E043, E044 paftaları).
// Çıktı: ornek/veri/  meta.json, yakin.bin (saray çevresi ~16 m ızgara), uzak.bin (Ağrı Dağı dahil ~200 m ızgara),
//        sehir.json (yollar, dereler, binalar, saray; yerel metre koordinatında).
//
// Koordinat: başlangıç noktası saray. x = doğu (m), z = güney (m), y = deniz seviyesinden yükseklik (m).
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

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
const YAKIN = { x0: -5500, x1: 2600, z0: -3900, z1: 2200, adim: 16 };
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
  unclassified: ['sokak', 6], residential: ['sokak', 6], living_street: ['sokak', 5], pedestrian: ['sokak', 5],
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
    binalar.push({ p: n.slice(0, -1).flat().map(yuvarla), kat: Number(t['building:levels']) || 0, tarihi: tarihi ? 1 : 0, osm: 1 });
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
    binalar.push({ p: n.flat().map(yuvarla), kat: 0, tarihi: 0, osm: 0 });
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
fs.writeFileSync(path.join(CIKTI, 'meta.json'), JSON.stringify({
  lat0: LAT0, lon0: LON0, mlat: MLAT, mlon: MLON, yakin: yakin.bilgi, uzak: uzak.bilgi, baslangic, hedef,
  atif: 'Harita © OpenStreetMap katkıda bulunanları (ODbL) · Bina tabanları: Microsoft (ODbL) · Yükselti: Copernicus GLO-30 © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, AB ve ESA tarafından Copernicus kapsamında sağlanmıştır',
}, null, 1));
fs.writeFileSync(path.join(CIKTI, 'sehir.json'), JSON.stringify({ yollar, dereler, binalar, saray }));

const mb = (f) => (fs.statSync(path.join(CIKTI, f)).size / 1048576).toFixed(2) + ' MB';
const hs = (g) => { let a = Infinity, b = -Infinity; for (const v of g.h) { a = Math.min(a, v); b = Math.max(b, v); } return `${a.toFixed(0)}–${b.toFixed(0)} m`; };
console.log(`yakın ızgara ${yakin.bilgi.nx}×${yakin.bilgi.nz} (${hs(yakin)}), uzak ${uzak.bilgi.nx}×${uzak.bilgi.nz} (${hs(uzak)})`);
console.log(`yol ${yollar.length}, dere ${dereler.length}, bina ${binalar.length} (OSM ${osmBinalar.length}, Microsoft ${ms}), saray ${saray ? saray.dis.length + ' dış/' + saray.ic.length + ' iç halka' : 'YOK'}`);
console.log(`başlangıç ${JSON.stringify(baslangic)}, hedef ${JSON.stringify(hedef)}`);
console.log(`dosyalar: yakin.bin ${mb('yakin.bin')}, uzak.bin ${mb('uzak.bin')}, sehir.json ${mb('sehir.json')}`);
