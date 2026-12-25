// İlçe betiklerinin ortak parçası: ayar, izdüşüm, yükselti ve arazi örtüsü okuma.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
export const KOK = path.join(import.meta.dirname, '..');
const ESKI = process.env.AGRI_ESKI ?? 'C:/agrioyun', GT = await import(pathToFileURL(path.join(ESKI, 'node_modules/geotiff/dist-module/geotiff.js')).href);
export const yol = (f) => (path.isAbsolute(f) ? f : path.join(KOK, f));
export const r1 = (v) => Math.round(v * 10) / 10;
export async function ilceAc(kod) {
  if (!/^[a-z-]+$/.test(kod ?? '')) throw new Error('ilçe kodu ver: araclar/ilce/<kod>.mjs');
  const { default: I } = await import(`./ilce/${kod}.mjs`), CIKTI = path.join(KOK, 'ornek/veri', kod);
  return { I, CIKTI, xz: (la, lo) => [(lo - I.lon0) * I.mlon, -(la - I.lat0) * I.mlat], latlon: (x, z) => [I.lat0 - z / I.mlat, I.lon0 + x / I.mlon] };
}
// Bütün paftaları 1/3600° tek ızgarada birleştirir (pafta sınırında dikiş kalmaz); y(enlem, boylam) çift doğrusal
export async function demAc(dosyalar, [laA, laB, loA, loB]) {
  const Q = 3600, R0 = Math.floor((90 - laB) * Q) - 2, R1 = Math.ceil((90 - laA) * Q) + 2, C0 = Math.floor(loA * Q) - 2, C1 = Math.ceil(loB * Q) + 2, W = C1 - C0 + 1, H = R1 - R0 + 1, V = new Float32Array(W * H).fill(NaN);
  for (const f of dosyalar) {
    const img = await (await GT.fromFile(yol(f))).getImage(), [ox, oy] = img.getOrigin(), [rx, ry] = img.getResolution(), w = img.getWidth(), h = img.getHeight();
    const c0 = Math.max(0, Math.floor((C0 / Q - ox) / rx) - 2), c1 = Math.min(w, Math.ceil((C1 / Q - ox) / rx) + 3), a0 = Math.max(0, Math.floor((90 - R0 / Q - oy) / ry) - 2), a1 = Math.min(h, Math.ceil((90 - R1 / Q - oy) / ry) + 3);
    if (c1 - c0 < 2 || a1 - a0 < 2) continue;
    const [v] = await img.readRasters({ window: [c0, a0, c1, a1] }), ww = c1 - c0, hh = a1 - a0;
    for (let r = 0; r < H; r++) { const la = 90 - (R0 + r + 0.5) / Q, fy = (la - oy) / ry - 0.5 - a0; if (fy < -0.6 || fy > h - a0 - 0.4) continue;
      for (let c = 0; c < W; c++) { const k = r * W + c; if (V[k] === V[k]) continue; const fx = ((C0 + c + 0.5) / Q - ox) / rx - 0.5 - c0; if (fx < -0.6 || fx > w - c0 - 0.4) continue;
        const X = Math.min(ww - 1.000001, Math.max(0, fx)), Y = Math.min(hh - 1.000001, Math.max(0, fy)), i = Math.floor(X), j = Math.floor(Y), t = X - i, u = Y - j;
        V[k] = (v[j * ww + i] * (1 - t) + v[j * ww + i + 1] * t) * (1 - u) + (v[(j + 1) * ww + i] * (1 - t) + v[(j + 1) * ww + i + 1] * t) * u; } }
  }
  return (la, lo) => { const fx = lo * Q - C0 - 0.5, fy = (90 - la) * Q - R0 - 0.5, i = Math.floor(fx), j = Math.floor(fy), t = fx - i, u = fy - j; if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return NaN; const k = j * W + i; return (V[k] * (1 - t) + V[k + 1] * t) * (1 - u) + (V[k + W] * (1 - t) + V[k + W + 1] * t) * u; };
}
// WorldCover: ızgara hücresinde en çok görülen sınıf (cogunluk) ya da en yakın piksel; kat: genel bakış katmanı
export async function ortuIzgara(dosya, b, latlon, cogunluk) {
  const t = await GT.fromFile(yol(dosya)), i0 = await t.getImage(0), img = cogunluk ? i0 : await t.getImage(4), [ox, oy] = i0.getOrigin(), [a, c] = i0.getResolution(), rx = (a * i0.getWidth()) / img.getWidth(), ry = (c * i0.getHeight()) / img.getHeight();
  const [laU, loS] = latlon(b.x0 - b.dx, b.z0 - b.dz), [laA, loG] = latlon(b.x0 + b.nx * b.dx, b.z0 + b.nz * b.dz), c0 = Math.floor((loS - ox) / rx), c1 = Math.ceil((loG - ox) / rx), r0 = Math.floor((laU - oy) / ry), r1_ = Math.ceil((laA - oy) / ry);
  const [v] = await img.readRasters({ window: [c0, r0, c1, r1_] }), w = c1 - c0, h = r1_ - r0, o = new Uint8Array(b.nx * b.nz), say = new Uint16Array(256);
  const sut = (lo) => Math.min(w - 1, Math.max(0, Math.floor((lo - ox) / rx) - c0)), sat = (la) => Math.min(h - 1, Math.max(0, Math.floor((la - oy) / ry) - r0));
  for (let j = 0; j < b.nz; j++) for (let i = 0; i < b.nx; i++) {
    const x = b.x0 + i * b.dx, z = b.z0 + j * b.dz; if (!cogunluk) { const [la, lo] = latlon(x, z); o[j * b.nx + i] = v[sat(la) * w + sut(lo)]; continue; }
    const [u, s] = latlon(x - b.dx / 2, z - b.dz / 2), [d, g] = latlon(x + b.dx / 2, z + b.dz / 2); let en = 0, enS = 0; const gor = [];
    for (let r = sat(u); r <= sat(d); r++) for (let q = sut(s); q <= sut(g); q++) { const k = v[r * w + q]; if (!k || k > 100) continue; if (!say[k]) gor.push(k); if (++say[k] > enS) { enS = say[k]; en = k; } }
    for (const k of gor) say[k] = 0; o[j * b.nx + i] = en;
  }
  return o;
}
// Çizgiyi kutunun (pay kadar içerideki) kenarında keser → { ic: [parça…], dis: [parça…] }; iki yanın kesim noktası aynıdır
export function kutuKes(n, K, pay = 30) {
  const x0 = K.x0 + pay, x1 = K.x1 - pay, z0 = K.z0 + pay, z1 = K.z1 - pay, icte = ([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1, o = { ic: [], dis: [] }; let p = [], yer = null;
  const bit = () => { if (p.length > 1) o[yer ? 'ic' : 'dis'].push(p); p = []; };
  for (let i = 0; i < n.length; i++) {
    if (i) { const [ax, az] = n[i - 1], [bx, bz] = n[i], T = []; for (const [v, a, b] of [[x0, ax, bx], [x1, ax, bx], [z0, az, bz], [z1, az, bz]]) if ((a - v) * (b - v) < 0) T.push((v - a) / (b - a)); T.sort((a, b) => a - b);
      for (const t of [...T, 1]) { const q = t === 1 ? n[i] : [r1(ax + (bx - ax) * t), r1(az + (bz - az) * t)], [px, pz] = p.at(-1) ?? n[i - 1], y = icte([(px + q[0]) / 2, (pz + q[1]) / 2]); if (yer === null) yer = y; if (y !== yer) { const son = p.at(-1); bit(); yer = y; p.push(son); } if (q[0] !== px || q[1] !== pz) p.push(q); } }
    else p.push(n[0]);
  }
  bit(); return o;
}

// OSM yolları uyduya göre toptan kayık olan yerler (ayar: yolKay: [{ x, z, r, d: [dx, dz] }]): çember içinde tam, 1,5 katı uzaklıkta sıfır; ana yola (trunk) yaklaşınca azalır, kavşak kopmaz.
// Değer: binalar (uyduyla aynı görüntüden) üstünde yola taşan bina sayısını en aza indiren kayma.
export function yolKaydir(I, osm, xz) {
  const K = I.yolKay ?? []; if (!K.length) return (n) => n; const G = 80, ana = new Map();
  for (const e of osm) if (e.type === 'way' && /^(trunk|primary)$/.test(e.tags?.highway ?? '') && e.geometry) { const p = e.geometry.map((n) => xz(n.lat, n.lon)); for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], s = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 8)); for (let q = 0; q <= s; q++) { const x = a + ((c - a) * q) / s, z = b + ((d - b) * q) / s, k = Math.floor(x / G) + ',' + Math.floor(z / G); (ana.get(k) ?? ana.set(k, []).get(k)).push([x, z]); } } }
  return (n) => n.map(([x, z]) => { let dx = 0, dz = 0, t = 0; for (const k of K) { const w = Math.min(1, Math.max(0, 3 - (2 * Math.hypot(x - k.x, z - k.z)) / k.r)); dx += k.d[0] * w; dz += k.d[1] * w; t += w; } if (!t) return [x, z]; if (t > 1) { dx /= t; dz /= t; }
    let m = 99; const a = Math.floor(x / G), c = Math.floor(z / G); for (let i = a - 1; i <= a + 1; i++) for (let j = c - 1; j <= c + 1; j++) for (const [X, Z] of ana.get(i + ',' + j) ?? []) m = Math.min(m, Math.hypot(X - x, Z - z)); const w = Math.min(1, Math.max(0, (m - 4) / 50)); return [r1(x + dx * w), r1(z + dz * w)]; });
}
