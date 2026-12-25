// Kasaba haritasını uzatır (iki kez çalıştı, sonucu ornek/veri'de). ADIM=1|2 node araclar/harita-uzat.mjs [--yaz]
// ADIM 2 (2026-12-23): 96 sütun batıya, x −10334: Devlet Hastanesi, TOKİ ve Ağrı yolunun karşısı. Kuzeydeki köyler (z < −3850) köy olarak kalır.
// ADIM 1 (2026-12-23), aşağıdaki açıklama onun:
// Eski kutu x −6300 … 2600, z −3900 … 2200. Yeni kutu 156 sütun batıya, 200 satır kuzeye: x −8797, z −7102. Eski düğümlerin yeri aynı kalır;
// eski yollar ve binalar sehir.json'da sırasıyla durur, yeniler SONA eklenir (mahalle düzeltmeleri eski kayıtlara uçlarından bağlı).
// Girdi (hepsi bu bilgisayarda): Copernicus GLO-30 (C:/agrioyun önbelleği), ESA WorldCover, Microsoft bina tabanları, güncel OSM yolları
//   (ciktilar/harita/osm-guncel.json; sorgusu yanında). Çıktı: meta.json, yakin-ortu.bin, sehir.json, koyler.json/.bin/-ortu.bin,
//   ciktilar/harita/yakin-ham.bin (yapı kabarıkları alınmamış yükselti; ardından node araclar/zemin-duzelt.mjs --yaz).
// Köyler: Yanoba ile kuzeybatıdaki mezra yeni kutunun içinde ama köy olarak kalır (KOY_KAL); kutudaki öbür köy binaları ve yolları kasabaya geçer.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const KOK = path.join(import.meta.dirname, '..'), VERI = path.join(KOK, 'ornek/veri'), ARA = path.join(KOK, 'ciktilar/harita'), ESKI = process.env.AGRI_ESKI ?? 'C:/agrioyun', ONB = path.join(ESKI, 'araclar/onbellek');
const GT = await import(pathToFileURL(path.join(ESKI, 'node_modules/geotiff/dist-module/geotiff.js')).href);
const ADIM = { 1: { temel: '818ffd8', sol: 156, ust: 200 }, 2: { temel: '9c600a3', sol: 96, ust: 0 } }[process.env.ADIM ?? 2];
const TEMEL = ADIM.temel, gitten = (f) => execFileSync('git', ['show', `${TEMEL}:ornek/veri/${f}`], { cwd: KOK, maxBuffer: 1 << 28 }); // hep uzatmadan önceki veriden: kaç kez çalışırsa çalışsın sonuç aynı
const meta = JSON.parse(gitten('meta.json')), E = meta.yakin, SOL = ADIM.sol, UST = ADIM.ust, r1 = (v) => Math.round(v * 10) / 10;
const Y = { x0: E.x0 - SOL * E.dx, z0: E.z0 - UST * E.dz, dx: E.dx, dz: E.dz, nx: E.nx + SOL, nz: E.nz + UST };
const kutu = (b) => ({ x0: b.x0, z0: b.z0, x1: b.x0 + (b.nx - 1) * b.dx, z1: b.z0 + (b.nz - 1) * b.dz }), KE = kutu(E), KY = kutu(Y), ic = (k, x, z, pay = 0) => x > k.x0 + pay && x < k.x1 - pay && z > k.z0 + pay && z < k.z1 - pay;
const xz = (lat, lon) => [(lon - meta.lon0) * meta.mlon, -(lat - meta.lat0) * meta.mlat], latlon = (x, z) => [meta.lat0 - z / meta.mlat, meta.lon0 + x / meta.mlon];
const YENI_MAHALLE = new Set(process.env.YENI_MAHALLE?.split(',') ?? []); // uzatmadan sonra yapılan mahalleler dikişte sayılmaz
const KOY_KAL = (x, z) => (x < -8120 && z < -4110) || (x < -7150 && z < -6750) || (x < -8797 && z < -3850); // Yanoba; adsız mezra; ADIM 2'de Yanoba'nın batısı, Akçukur, Kazan
console.log('yeni kutu', JSON.stringify(Y), KY);

// ---- yükselti (hazirla.mjs ile aynı örnekleme) ----
const [latA] = latlon(0, KY.z1), [latB] = latlon(0, KY.z0), [, lonA] = latlon(KY.x0, 0), [, lonB] = latlon(KY.x1, 0);
async function pencere(tiff, img0, katman, k) {
  const img = await tiff.getImage(katman), [ox, oy] = img0.getOrigin(), [rx0, ry0] = img0.getResolution(), W = img.getWidth(), H = img.getHeight(), rx = rx0 * (img0.getWidth() / W), ry = ry0 * (img0.getHeight() / H);
  const c0 = Math.max(0, Math.floor((k.lonA - ox) / rx) - 2), c1 = Math.min(W, Math.ceil((k.lonB - ox) / rx) + 2), a0 = Math.max(0, Math.floor((k.latB - oy) / ry) - 2), a1 = Math.min(H, Math.ceil((k.latA - oy) / ry) + 2);
  if (c1 <= c0 || a1 <= a0) return null; const [veri] = await img.readRasters({ window: [c0, a0, c1, a1] }); return { veri, w: c1 - c0, h: a1 - a0, ox: ox + c0 * rx, oy: oy + a0 * ry, rx, ry };
}
const dem = []; for (const [f, k] of [['dem/glo30-opentopo/Copernicus_DSM_10_N39_00_E044_00_DEM.tif', { latA, latB, lonA: Math.max(lonA, 44), lonB }], ['dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', { latA, latB, lonA, lonB: Math.min(lonB, 44) }]]) { const t = await GT.fromFile(path.join(ONB, f)), p = await pencere(t, await t.getImage(0), 0, k); if (p) dem.push(p); }
const ornekle = (p, lat, lon) => { const fx = (lon - p.ox) / p.rx - 0.5, fy = (lat - p.oy) / p.ry - 0.5; if (!(fx >= 0 && fy >= 0 && fx <= p.w - 1 && fy <= p.h - 1)) return NaN; const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, x1 = Math.min(x0 + 1, p.w - 1), y1 = Math.min(y0 + 1, p.h - 1), v = (x, y) => p.veri[y * p.w + x]; return (v(x0, y0) * (1 - tx) + v(x1, y0) * tx) * (1 - ty) + (v(x0, y1) * (1 - tx) + v(x1, y1) * tx) * ty; };
const ham = new Float32Array(Y.nx * Y.nz); let eksik = 0;
for (let j = 0; j < Y.nz; j++) for (let i = 0; i < Y.nx; i++) { const [la, lo] = latlon(Y.x0 + i * Y.dx, Y.z0 + j * Y.dz); let v = NaN; for (const p of dem) { v = ornekle(p, la, lo); if (Number.isFinite(v)) break; } if (!Number.isFinite(v)) { eksik++; v = 1600; } ham[j * Y.nx + i] = v; }
{ const b = UST ? execFileSync('git', ['show', 'd657aba:ornek/veri/yakin.bin'], { cwd: KOK, maxBuffer: 1 << 26 }) : fs.readFileSync(path.join(ARA, 'yakin-ham-1.bin')), o = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let en = 0; for (let j = 0; j < E.nz; j++) for (let i = 0; i < E.nx; i++) { const k = (j + UST) * Y.nx + i + SOL, q = o[j * E.nx + i]; en = Math.max(en, Math.abs(ham[k] - q)); ham[k] = q; } console.log('yükselti: eksik', eksik, '· eski ham veriyle en büyük fark', en.toFixed(4), 'm'); if (en > 0.05) throw new Error('eski yükselti tutmuyor'); }

// ---- arazi örtüsü (WorldCover, hücre içinde en çok görülen sınıf; hazirla.mjs ortuIzgara) ----
const wt = await GT.fromFile(path.join(ONB, 'worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif')), wp = await pencere(wt, await wt.getImage(0), 0, { latA, latB, lonA, lonB }), ortu = new Uint8Array(Y.nx * Y.nz);
for (let j = 0; j < Y.nz; j++) for (let i = 0; i < Y.nx; i++) { const x = Y.x0 + i * Y.dx, z = Y.z0 + j * Y.dz, [lu, ls] = latlon(x - Y.dx / 2, z - Y.dz / 2), [la, lg] = latlon(x + Y.dx / 2, z + Y.dz / 2), c0 = Math.max(0, Math.floor((ls - wp.ox) / wp.rx)), c1 = Math.min(wp.w - 1, Math.floor((lg - wp.ox) / wp.rx)), a0 = Math.max(0, Math.floor((lu - wp.oy) / wp.ry)), a1 = Math.min(wp.h - 1, Math.floor((la - wp.oy) / wp.ry)), say = new Map(); let en = 0, enS = 0;
  for (let r = a0; r <= a1; r++) for (let c = c0; c <= c1; c++) { const v = wp.veri[r * wp.w + c]; if (!v || v > 100) continue; const s = (say.get(v) ?? 0) + 1; say.set(v, s); if (s > enS) { enS = s; en = v; } } ortu[j * Y.nx + i] = en; }
{ const o = gitten('yakin-ortu.bin'); let f = 0; for (let j = 0; j < E.nz; j++) for (let i = 0; i < E.nx; i++) { const k = (j + UST) * Y.nx + i + SOL; if (ortu[k] !== o[j * E.nx + i]) f++; ortu[k] = o[j * E.nx + i]; } console.log('örtü: eskisinden farklı', f, '/', o.length); }

// ---- yollar ----
const sehir = JSON.parse(gitten('sehir.json')), osm = JSON.parse(fs.readFileSync(path.join(ARA, 'osm-guncel.json'), 'utf8')).elements;
const SINIF = { trunk: ['ana', 11], primary: ['ana', 10], secondary: ['ana', 8], tertiary: ['ara', 7], trunk_link: ['ana', 7], primary_link: ['ana', 7], secondary_link: ['ana', 6], tertiary_link: ['ara', 6], unclassified: ['sokak', 6], residential: ['sokak', 6], living_street: ['sokak', 5], pedestrian: ['yaya', 9], service: ['servis', 4], track: ['toprak', 3.5] };
const TOPRAK = new Set(['unpaved', 'gravel', 'dirt', 'ground', 'earth', 'compacted', 'fine_gravel', 'sand']);
const eskiKose = new Set(); for (const y of sehir.yollar) for (let i = 0; i < y.p.length; i += 2) eskiKose.add(y.p[i] + ',' + y.p[i + 1]);
const dikis = []; // [yol, 0 baş | 1 son]: ucu eski ağda olan yeni yollar
const nEski = sehir.yollar.length, bEski = sehir.binalar.length; let bagli = 0, kopuk = [], km = 0;
for (const e of osm) {
  const t = e.tags ?? {}; if (e.type !== 'way' || !SINIF[t.highway] || !e.geometry) continue;
  let [s, g] = SINIF[t.highway]; if (TOPRAK.has(t.surface)) s = 'toprak'; if (['sett', 'cobblestone', 'paving_stones'].includes(t.surface)) s = 'tas';
  const P = e.geometry.map((n) => xz(n.lat, n.lon).map(r1)), yeniMi = ([x, z]) => ic(KY, x, z, 30) && !ic(KE, x, z, 30) && !KOY_KAL(x, z); let k = [];
  let bas = 0, son = 0; const bit = () => { if (k.length > 1) { const y = { s, g, k: t.bridge === 'yes' ? 1 : 0, p: k.flat(), ad: t.name ?? '' }; sehir.yollar.push(y); if (bas) dikis.push([y, 0]); if (son) dikis.push([y, 1]); for (let i = 1; i < k.length; i++) km += Math.hypot(k[i][0] - k[i - 1][0], k[i][1] - k[i - 1][1]) / 1000; } k = []; bas = son = 0; };
  // eski yolun kutu kenarındaki son köşesi yeni kesimin ilk köşesi olur: ağ kopmaz
  const ortak = (p) => { if (KOY_KAL(...p)) return p; if (!ic(KE, ...p, 30)) return null; if (eskiKose.has(p[0] + ',' + p[1])) { bagli++; return p; } let en = null, d = 6; for (const q of eskiKose) { const [x, z] = q.split(',').map(Number), m = Math.hypot(x - p[0], z - p[1]); if (m < d) { d = m; en = [x, z]; } } if (en) { bagli++; return en; } kopuk.push(p.join(',')); return p; };
  for (let i = 0; i < P.length; i++) { if (yeniMi(P[i])) { if (!k.length && i > 0) { const o = ortak(P[i - 1]); if (o) { k.push(o); bas = !KOY_KAL(...P[i - 1]); } } k.push(P[i]); } else if (k.length) { const o = ortak(P[i]); if (o) { k.push(o); son = !KOY_KAL(...P[i]); } bit(); } } bit();
}
// dikiş: yapılmış mahalleler kenardaki uçları uyduya göre taşıdı ya da kutunun sonuna dek uzattı. Yeni yol, çizgisine en çok 9 m uzaktaki
// düzeltilmiş köşelerin en ilerisinden başlar; böylece iki kesim üst üste binmez, ağ düzeltmeden sonra bağlıdır.
{ const M = await import('../ornek/mahalle.js'), S = { yollar: structuredClone(sehir.yollar.slice(0, nEski)) }; const ma = (a) => JSON.parse(gitten(`mahalle/${a}.json`)); M.yollariDuzelt(S, [...M.MAHALLELER.filter((a) => fs.existsSync(path.join(VERI, `mahalle/${a}.json`)) && !YENI_MAHALLE.has(a)).map(ma)]);
  const Q = []; for (const y of S.yollar) for (let i = 0; i < y.p.length; i += 2) { const x = y.p[i], z = y.p[i + 1]; if (x < KE.x0 + 260 || z < KE.z0 + 260) Q.push([x, z, i === 0 || i === y.p.length - 2]); }
  let ilk = 0, yakin = 0; const bos = [];
  for (const [y, son] of dikis) { let P = []; for (let i = 0; i < y.p.length; i += 2) P.push([y.p[i], y.p[i + 1]]); if (son) P.reverse(); let en = null, t0 = 0;
    for (let i = 1; i < P.length && t0 < 60; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, L = Math.hypot(dx, dz) || 1; for (const [x, z, uc] of Q) { const t = ((x - ax) * dx + (z - az) * dz) / (L * L); if (t < 0 || t > 1 || t0 + t * L > 60) continue; if (Math.hypot(x - ax - t * dx, z - az - t * dz) > (uc ? 9 : 4)) continue; if (!en || t0 + t * L > en.t) en = { t: t0 + t * L, i, x, z }; } t0 += L; }
    if (en) ilk++; else { let d = 22; for (const [x, z] of Q) { const m = Math.hypot(x - P[0][0], z - P[0][1]); if (m < d) { d = m; en = { t: 0, i: 1, x, z }; } } if (en) yakin++; else { bos.push(P[0].join(',')); continue; } }
    let R = P.slice(en.i); while (R.length > 1 && Math.hypot(R[0][0] - en.x, R[0][1] - en.z) < 4) R.shift(); R = [[en.x, en.z], ...R]; if (son) R.reverse(); y.p = R.flat(); }
  console.log(`dikiş: ${dikis.length} uç, çizgi üstünde ${ilk}, yakın köşeye ${yakin}, bulunamayan ${bos.length} ${bos.join(' | ')}`); }
console.log(`yol: ${nEski} + ${sehir.yollar.length - nEski} (${km.toFixed(1)} km), eski ağa bağlanan uç ${bagli}, karşılığı bulunmayan ${kopuk.length} ${kopuk.slice(0, 12).join(' | ')}`);

// ---- binalar: OSM'nin yeni kuşaktakileri + Microsoft tabanları; yola taşan Microsoft tabanı atılır ----
const icindeMi = (x, z, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const a = p[i * 2], b = p[i * 2 + 1], d = p[j * 2], q = p[j * 2 + 1]; if ((b > z) !== (q > z) && x < ((d - a) * (z - b)) / (q - b) + a) c = !c; } return c; };
const kusak = (x, z) => ic(KY, x, z, 25) && !ic(KE, x, z, 20) && !KOY_KAL(x, z), yeniB = [], kimlik = new Set(sehir.binalar.map((b) => b.id));
for (const e of osm) if (e.type === 'way' && e.tags?.building && e.geometry?.length > 3) { const n = e.geometry.slice(0, -1).map((q) => xz(q.lat, q.lon)), [x, z] = n[0]; if (!kusak(x, z) || kimlik.has('o' + e.id)) continue; kimlik.add('o' + e.id); yeniB.push({ id: 'o' + e.id, p: n.flat().map(r1), kat: Number(e.tags['building:levels']) || 0, tarihi: 0, osm: 1 }); }
const nOsm = yeniB.length, osmB = yeniB.slice(); // tabanın ilk köşesi hangi kuşaktaysa bina oranın (hazirla.mjs de ilk köşeye bakar)
for (const f of fs.readdirSync(path.join(ONB, 'ms-binalar'))) for (const s of zlib.gunzipSync(fs.readFileSync(path.join(ONB, 'ms-binalar', f))).toString('utf8').split('\n')) {
  const m = s.match(/\[(4[34]\.\d+), ?(39\.\d+)\]/); if (!m || !s.includes('"Polygon"')) continue; const [x, z] = xz(+m[2], +m[1]); if (!kusak(x, z)) continue;
  const n = JSON.parse(s).geometry.coordinates[0].slice(0, -1).map(([lo, la]) => xz(la, lo)), cx = n.reduce((a, b) => a + b[0], 0) / n.length, cz = n.reduce((a, b) => a + b[1], 0) / n.length; if (osmB.some((b) => icindeMi(cx, cz, b.p))) continue;
  let id = 'm' + Math.round(cx) + '_' + Math.round(cz); while (kimlik.has(id)) id += 'b'; kimlik.add(id); yeniB.push({ id, p: n.flat().map(r1), kat: 0, tarihi: 0, osm: 0 });
}
{ const H = 32, kova = new Map(); yeniB.forEach((b, k) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) { const q = a + ',' + c; if (!kova.has(q)) kova.set(q, []); kova.get(q).push(k); } });
  const at = new Set(); for (const y of sehir.yollar) { if (y.s === 'toprak') continue; for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], L = Math.hypot(y.p[i] - ax, y.p[i + 1] - az) || 1, tx = (y.p[i] - ax) / L, tz = (y.p[i + 1] - az) / L, w = y.g / 2; for (let s = 0; s <= L; s += 2) for (const o of [0, w * 0.6, -w * 0.6]) { const x = ax + tx * s - tz * o, z = az + tz * s + tx * o; for (const k of kova.get(Math.floor(x / H) + ',' + Math.floor(z / H)) ?? []) if (!yeniB[k].osm && icindeMi(x, z, yeniB[k].p)) at.add(k); } } }
  const kal = yeniB.filter((_, k) => !at.has(k)); sehir.binalar.push(...kal); console.log(`bina: ${bEski} + ${kal.length} (OSM ${nOsm}; yola taşan ${at.size} taban atıldı)`); }

// ---- köy verisi: kutunun içinde kalan karolar çıkar, kenardakiler kaba araziye iner; kasabaya geçen bina ve yollar çıkar ----
const koy = JSON.parse(gitten('koyler.json')), K = koy.karo, NN = K.n * K.n, hb = gitten('koyler.bin'), H16 = new Uint16Array(hb.buffer.slice(hb.byteOffset, hb.byteOffset + hb.length)), O8 = gitten('koyler-ortu.bin');
const ub = gitten('uzak.bin'), UH = new Float32Array(ub.buffer.slice(ub.byteOffset, ub.byteOffset + ub.length)), U = meta.uzak, uy = (x, z) => { const fx = (x - U.x0) / U.dx, fz = (z - U.z0) / U.dz, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, a = UH[j * U.nx + i], b = UH[j * U.nx + i + 1], c = UH[(j + 1) * U.nx + i], d = UH[(j + 1) * U.nx + i + 1]; return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz); };
{ const liste = [], hP = [], oP = []; let cik = 0, kes = 0;
  K.liste.forEach(([a, b], n) => { const x0 = K.x0 + a * K.boy, z0 = K.z0 + b * K.boy, x1 = x0 + K.boy, z1 = z0 + K.boy, h = H16.slice(n * NN, (n + 1) * NN); if (x0 >= KY.x0 && x1 <= KY.x1 && z0 >= KY.z0 && z1 <= KY.z1) { cik++; return; }
    if (x1 > KY.x0 && x0 < (UST ? KY.x1 : KE.x0) && z1 > KY.z0 && z0 < KY.z1) { kes++; for (let j = 0; j < K.n; j++) for (let i = 0; i < K.n; i++) { const x = x0 + i * K.adim, z = z0 + j * K.adim, dis = Math.hypot(Math.max(0, KY.x0 - x, x - KY.x1), Math.max(0, KY.z0 - z, z - KY.z1)), k = j * K.n + i, kaba = uy(x, z) + 0.3; if (dis > 200 || (!UST && x >= KE.x0)) continue; /* 200 m'den ötesi olduğu gibi kalır (yoksa komşu karoyla dikiş tutmaz); ilk uzatmada kesildi */ let y = 1000 + h[k] / 10;
      if (dis > 0) { const t = Math.min(1, dis / 200), w = t * t * (3 - 2 * t); y = kaba + w * (Math.max(y, kaba) - kaba); } else { const der = Math.min(x - KY.x0, KY.x1 - x, z - KY.z0, KY.z1 - z); y = kaba - 0.3 - Math.min(40, der * 0.8); } h[k] = Math.max(0, Math.round((y - 1000) * 10)); } }
    liste.push([a, b]); hP.push(h); oP.push(O8.subarray(n * NN, (n + 1) * NN)); });
  K.liste = liste; console.log(`köy karosu: ${liste.length} kaldı, ${cik} çıktı, ${kes} kenarda kesildi`);
  const kalB = (p) => { const x = p.reduce((t, q) => t + q[0], 0) / p.length, z = p.reduce((t, q) => t + q[1], 0) / p.length; return !ic(KY, x, z, 25) || KOY_KAL(x, z); };
  for (const k of koy.koyler) { const n = k.binalar.length; k.binalar = k.binalar.filter((b) => kalB(b.p)); for (const a of ['cami', 'okul', 'cesme', 'mezarlik', 'duvar', 'saha']) if (Array.isArray(k[a])) k[a] = k[a].filter((q) => { const [x, z] = Array.isArray(q[0]) ? q[0] : typeof q[0] === 'number' ? q : [q.x ?? q.p?.[0]?.[0], q.z ?? q.p?.[0]?.[1]]; return !Number.isFinite(x) || !ic(KY, x, z, 25) || KOY_KAL(x, z); }); if (n !== k.binalar.length) console.log(`  ${k.ad ?? 'adsız ' + k.tur} (${k.x}, ${k.z}): ${n} → ${k.binalar.length} bina`); }
  const dis = ([x, z]) => !ic(KY, x, z, 20) || KOY_KAL(x, z), yeni = []; let kisalan = 0, silinen = 0;
  for (const y of koy.yollar) { if (y.n.every(dis) || y.n.every(([x, z]) => ic(KE, x, z, 0))) { yeni.push(y); continue; } if (!y.n.some(dis)) { silinen++; continue; } kisalan++; let k = []; const bit = () => { if (k.length > 1) yeni.push({ ...y, n: k }); k = []; }; y.n.forEach((p, i) => { if (dis(p)) { if (!k.length && i) k.push(y.n[i - 1]); k.push(p); } else if (k.length) { k.push(p); bit(); } }); bit(); }
  koy.yollar = yeni; console.log(`köy yolu: ${silinen} kasabaya geçti, ${kisalan} kenarda kısaldı`);
  koy.camurlar = koy.camurlar.filter(([x, z]) => !ic(KY, x, z, -30) || KOY_KAL(x, z)); const tb = koy.tabelalar.length; koy.tabelalar = koy.tabelalar.filter((t) => { const x = t.x ?? t[0], z = t.z ?? t[1]; return !Number.isFinite(x) || !ic(KY, x, z) || KOY_KAL(x, z) || ic(KE, x, z); }); console.log('köy tabelası', tb, '→', koy.tabelalar.length);
  if (process.argv.includes('--yaz')) { fs.writeFileSync(path.join(VERI, 'koyler.bin'), Buffer.concat(hP.map((h) => Buffer.from(h.buffer, h.byteOffset, h.byteLength)))); fs.writeFileSync(path.join(VERI, 'koyler-ortu.bin'), Buffer.concat(oP)); fs.writeFileSync(path.join(VERI, 'koyler.json'), JSON.stringify(koy)); }
}
fs.mkdirSync(ARA, { recursive: true }); fs.writeFileSync(path.join(ARA, 'yakin-ham.bin'), Buffer.from(ham.buffer));
if (process.argv.includes('--yaz')) { meta.yakin = Y; fs.writeFileSync(path.join(VERI, 'meta.json'), JSON.stringify(meta, null, 1)); fs.writeFileSync(path.join(VERI, 'yakin-ortu.bin'), ortu); fs.writeFileSync(path.join(VERI, 'sehir.json'), JSON.stringify(sehir)); console.log('yazıldı; sırada: node araclar/zemin-duzelt.mjs --yaz'); }
