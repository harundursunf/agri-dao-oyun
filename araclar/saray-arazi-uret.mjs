// İshak Paşa Sarayı bölgesinin ince arazisini (≈2 m) üretir: kasaba ızgarası (16 m, GLO-30) + yerleşim verisi (ornek/saray-yer.js).
//   node araclar/saray-arazi-uret.mjs [önizleme.jpg]
// Çıktı: ornek/veri/saray-arazi.bin (yükseklik Int16 cm, KOT'a göre; ardından köşe başına RGBA: renk + yüzey türü) ve
//        ornek/veri/saray-bolge.json (istinat duvarlarının alt/üst kotları, düzeltilmiş yol eksenleri).
// Yüzey türü (A): 0–99 toprak/ot (değer: ot), 100–199 kaya (değer − 100), 200–255 teraslı tarla.
import fs from 'node:fs';
import * as Y from '../ornek/saray-yer.js';
const { yum, gur, fbm, sirtli, KOT, PAYE } = Y;
const V = new URL('../ornek/veri/', import.meta.url);
const m = JSON.parse(fs.readFileSync(new URL('meta.json', V), 'utf8')).yakin, bin = fs.readFileSync(new URL('yakin.bin', V));
const h16 = new Float32Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const sehir = JSON.parse(fs.readFileSync(new URL('sehir.json', V), 'utf8'));
const A = Y.ARAZI, NX = (A.i1 - A.i0) * A.bol + 1, NZ = (A.j1 - A.j0) * A.bol + 1, DX = m.dx / A.bol, DZ = m.dz / A.bol;
const X0 = m.x0 + A.i0 * m.dx, Z0 = m.z0 + A.j0 * m.dz, N = NX * NZ;
const kis = (a, b, v) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

// ---- 1) kaba yükseklik: Catmull–Rom (yumuşak) ve kenar için üçgen (oyundaki ağla aynı) ----
const H = (i, j) => h16[kis(0, m.nz - 1, j) * m.nx + kis(0, m.nx - 1, i)] - KOT;
const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const kaba = (x, z) => { const fx = (x - m.x0) / m.dx, fz = (z - m.z0) / m.dz, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; const s = [-1, 0, 1, 2].map((q) => cr(H(i - 1, j + q), H(i, j + q), H(i + 1, j + q), H(i + 2, j + q), u)); return cr(...s, v); };
const ucgen = (x, z) => { const fx = (x - m.x0) / m.dx, fz = (z - m.z0) / m.dz, i = Math.floor(fx + 1e-6), j = Math.floor(fz + 1e-6), u = fx - i, v = fz - j, a = H(i, j), b = H(i + 1, j), c = H(i, j + 1), d = H(i + 1, j + 1); return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };

// ---- 2) kale sırtı: doruk çizgisi, doğuda çakıllı yamaca, batıda uçuruma inen dişli kaya ----
const sirtC = Y.yumusat(Y.SIRT, 2), sirtS = Y.cizgiBoy(sirtC);
const sirt = (x, z, b) => { // { y, kaya }
  if (x < 200 || x > 500) return { y: b, k: 0 };
  const e = Y.cizgiYakin(x, z, sirtC); if (e.d > 75) return { y: b, k: 0 };
  const s = mix(sirtS[e.i], sirtS[e.i + 1], e.t), dorukT = mix(sirtC[e.i][2], sirtC[e.i + 1][2], e.t), dogu = e.sag > 0; // çizgi güneyden kuzeye: sağ taraf doğu
  const uc = yum(0, 10, s) * yum(0, 24, sirtS[sirtS.length - 1] - s);
  // dişler: iri kuleler + ince yivler (dik damarlı kaya)
  const dis = 11.5 * Math.pow(sirtli(s / 19 + 0.3, 1.7, 3), 1.6) + 7.5 * Math.pow(sirtli(s / 7.3, 4.1, 5), 1.4) - 6;
  const yiv = (sirtli(s / 5.2 + 0.6 * gur(x / 9, z / 9, 8), 9.2, 7) - 0.5) * 7 + (gur(s / 2.4, e.d / 5, 11) - 0.5) * 3.4;
  const doruk = Math.max(b, dorukT) + dis * uc;
  let t = Math.max(0, e.d - 1.6 + yiv * yum(0, 7, e.d));
  const en = dogu ? 17 + 10 * gur(s / 31, 2.2, 13) : 30 + 12 * gur(s / 27, 6.1, 15);
  let w = dogu ? Math.pow(1 - yum(0, en, t), 1.25) : 1 - yum(0, en, t);
  if (!dogu) { // batı yüzü: basamaklı uçurum
    const basamak = 0.5 + 0.5 * Math.sin((w * 3.2 + gur(s / 13, 3.3, 19) * 1.3) * Math.PI * 2); w = kis(0, 1, w + (basamak - 0.5) * 0.09 * Math.sin(w * Math.PI));
  }
  w *= uc;
  return { y: mix(b, doruk, w), k: yum(0.05, 0.3, w) };
};

// ---- 3) doğal yüzey ----
const nat = new Float32Array(N), kayaM = new Float32Array(N), B0 = new Float32Array(N);
const xy = (k) => [X0 + (k % NX) * DX, Z0 + Math.floor(k / NX) * DZ];
for (let k = 0; k < N; k++) {
  const [x, z] = xy(k), b = kaba(x, z); B0[k] = b;
  const gx = (kaba(x + 6, z) - kaba(x - 6, z)) / 12, gz = (kaba(x, z + 6) - kaba(x, z - 6)) / 12, eg = Math.hypot(gx, gz);
  const r = sirt(x, z, b);
  // yamaç pürüzü: geniş sırt/oluk (eğimle büyür), ince tümsek
  const oluk = (fbm(x / 34, z / 34, 21, 4) - 0.5) * 5.5 * yum(0.08, 0.5, eg) + (fbm(x / 11, z / 11, 41, 3) - 0.5) * 1.5 * yum(0.02, 0.3, eg) + (gur(x / 4.4, z / 4.4, 61) - 0.5) * 0.35;
  // kale duvarlarının altı: basamaklı kayalık
  let ky = r.k, kr = 0; if (x > 285 && x < 400 && z > -230 && z < -95) { const d = Math.min(Y.cizgiYakin(x, z, Y.KALE.duvar).d, Y.cizgiYakin(x, z, Y.KALE.ustDuvar).d), w = (1 - yum(5, 24, d)) * (1 - r.k); kr = w * ((sirtli(x / 8.5 + z / 21, z / 8.5, 23) - 0.35) * 5 + (sirtli(x / 3.7, z / 3.7, 29) - 0.5) * 2.2 - 2.4 * yum(2, 9, d)); ky = Math.max(ky, w * (0.55 + 0.75 * gur(x / 6, z / 6, 33))); }
  nat[k] = r.y + oluk + kr; kayaM[k] = Math.min(1, ky);
}
// ---- 4) damla aşınması (oluklar, birikinti); etkisi ±2 m ile sınırlı ----
{
  const h = Float32Array.from(nat); let t = 12345; const R = () => ((t = (Math.imul(t, 1664525) + 1013904223) >>> 0) / 4294967296);
  const ornek = (px, pz) => { const i = Math.floor(px), j = Math.floor(pz), u = px - i, v = pz - j, k = j * NX + i, a = h[k], b = h[k + 1], c = h[k + NX], d = h[k + NX + 1]; return [a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v, (b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u, k, u, v]; };
  const ekle = (k, u, v, q) => { h[k] += q * (1 - u) * (1 - v); h[k + 1] += q * u * (1 - v); h[k + NX] += q * (1 - u) * v; h[k + NX + 1] += q * u * v; };
  for (let n = 0; n < 60000; n++) {
    let px = 1 + R() * (NX - 3), pz = 1 + R() * (NZ - 3), dx = 0, dz = 0, hiz = 1, su = 1, yuk = 0;
    for (let a = 0; a < 42; a++) {
      const [y, gx, gz, k, u, v] = ornek(px, pz); dx = dx * 0.25 - gx * 0.75; dz = dz * 0.25 - gz * 0.75; const L = Math.hypot(dx, dz); if (L < 1e-4) break; dx /= L; dz /= L;
      const qx = px + dx, qz = pz + dz; if (qx < 1 || qz < 1 || qx > NX - 3 || qz > NZ - 3) break;
      const dy = ornek(qx, qz)[0] - y, kap = Math.max(-dy, 0.02) * hiz * su * 1.6;
      if (dy > 0 || yuk > kap) { const q = dy > 0 ? Math.min(dy, yuk) : (yuk - kap) * 0.25; yuk -= q; ekle(k, u, v, q); } else { const q = Math.min((kap - yuk) * 0.1, -dy * 0.35); yuk += q; ekle(k, u, v, -q); }
      hiz = Math.sqrt(Math.max(0.05, hiz * hiz - dy * 0.6)); su *= 0.965; px = qx; pz = qz;
    }
  }
  for (let k = 0; k < N; k++) { const [x, z] = xy(k); nat[k] += kis(-1.8, 1, h[k] - nat[k]) * (1 - 0.6 * kayaM[k]) * (0.25 + 0.75 * yum(0.38, 0.62, fbm(x / 70, z / 70, 131, 2))); }
}
const alan = (F) => (x, z) => { const fx = kis(0, NX - 1.001, (x - X0) / DX), fz = kis(0, NZ - 1.001, (z - Z0) / DZ), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + NX] * (1 - u) + F[k + NX + 1] * u) * v; };
const natY = alan(nat);

// ---- 5) yollar: eksen, düzgün boy kesit ----
const kutuda = (x, z, p = 0) => x > X0 + p && x < X0 + (NX - 1) * DX - p && z > Z0 + p && z < Z0 + (NZ - 1) * DZ - p;
const cift = (p) => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]); return r; };
const yollar = [];
for (const y of sehir.yollar) {
  const p = cift(y.p); if (!p.some(([x, z]) => kutuda(x, z))) continue;
  if (y.s === 'servis' && Math.hypot(p[0][0] - 134, p[0][1] - 256) < 4) { // kafe yolu: toprak üst kısım + beyaz batı kolu
    const i = p.findIndex(([x, z]) => Math.hypot(x - 155, z - 152) < 3); yollar.push({ s: 'toprak', g: 4, p: [...p.slice(0, i), ...Y.TOPRAK_UC, Y.BEYAZ_YOL.bati[0]] }, { s: 'servis', g: Y.BEYAZ_GEN, p: Y.BEYAZ_YOL.bati, beyaz: 1 }); continue;
  }
  if (y.s === 'servis' && Math.hypot(p[0][0] - 66, p[0][1] - 80) < 4) { yollar.push({ s: 'servis', g: Y.BEYAZ_GEN, p: Y.BEYAZ_YOL.dogu, beyaz: 1 }); continue; }
  if (y.s === 'servis' && Math.hypot(p[0][0] - 132, p[0][1] - 87) < 4) { yollar.push({ s: 'servis', g: Y.BEYAZ_GEN, p: Y.BEYAZ_YOL.muze, beyaz: 1 }); continue; }
  yollar.push({ s: y.s, g: y.g, p });
}
yollar.push({ s: 'taspatika', g: 5, p: Y.CAMI2_YOL.map(([x, z]) => [x, z]) });
const kafePoli = Y.KAFE_PAD.map(([u, v]) => Y.kafeDunya(u, v));
const cam = Y.CAMI2, camiPoli = [[cam.x0 + 1.5, cam.z0 + 1.5], [cam.x0 + 1.5, cam.z1 - 1.2], [cam.x1, cam.z1 - 1], [cam.x1 + 0.5, -81], [295, -81], [295.5, -88.5], [290.5, -97.5], [cam.x1 - 1, cam.z0 + 0.5]];
const camiDis = [[cam.x0, cam.z0], [cam.x0, cam.z1], [cam.x1, cam.z1], [cam.x1, -80.2], [295.5, -80.4], [295.8, -88.5], [cam.x1, cam.z0]];
const PADLER = [
  { p: Y.MEYDAN, y: -PAYE, ic: 0.5, dis: 7 }, { p: Y.BEYAZ_TERAS, y: Y.BEYAZ_TERAS_KOT - PAYE, ic: 1.5, dis: 9 },
  { p: kafePoli, y: Y.KAFE_KOT - PAYE, ic: 1, dis: 7 }, { p: camiPoli, y: cam.kot - 0.5, ic: 0.3, dis: 3 },
  { p: Y.TURBE_BAHCE, y: null, ic: 0, dis: 6 }, // eğimli bahçe: yalnız yumuşatılır
];
const sabitKot = (x, z) => { for (const q of PADLER) if (q.y !== null && Y.poliUzak(x, z, q.p) < -1.5) return q.y; return null; };
for (const y of yollar) {
  y.o = Y.ornekle(Y.yumusat(y.p, y.beyaz ? 2 : 1), 2); const n = y.o.length, yum0 = y.s === 'toprak' ? 300 : 4000, cek = y.s === 'toprak' ? 0.03 : y.s === 'servis' ? 0.004 : 0.0015;
  const raw = y.o.map(([x, z]) => (kutuda(x, z, 1) ? alan(B0)(x, z) : kaba(x, z))), sbt = y.o.map(([x, z]) => sabitKot(x, z)); if (y.beyaz && y.o.length > 60) { let en = 3, q = -1; y.o.forEach(([x, z], i) => { const d = Math.hypot(x - 131, z - 87.2); if (d < en) { en = d; q = i; } }); if (q > 0) sbt[q] = Y.BEYAZ_TERAS_KOT - PAYE; } // doğu kolu, Müze Cafe çatalında terasla aynı kotta
  let v = raw.map((r, i) => sbt[i] ?? r);
  for (let k = 0; k < yum0; k++) { const w = v.slice(); for (let i = 1; i < n - 1; i++) if (sbt[i] === null) w[i] = mix((v[i - 1] + v[i + 1]) / 2, raw[i], cek); v = w; }
  if (y.s === 'taspatika') { const s = Y.cizgiBoy(y.o), L = s[n - 1]; v = v.map((_, i) => mix(raw[0], cam.kot - 0.5, s[i] / L)); }
  y.v = v; y.sbt = sbt;
}
const egimSinir = (y) => { const mx = y.s === 'toprak' ? 0.3 : y.beyaz ? 0.128 : y.s === 'servis' ? 0.17 : 0.115; for (let k = 0; k < 1500; k++) { let var1 = false; for (let i = 1; i < y.v.length; i++) { const L = Math.max(0.3, Math.hypot(y.o[i][0] - y.o[i - 1][0], y.o[i][1] - y.o[i - 1][1])), d = y.v[i] - y.v[i - 1], f = Math.abs(d) - mx * L; if (f <= 0.002) continue; var1 = true; const a = y.sbt[i - 1] === null, b = y.sbt[i] === null, q = (Math.sign(d) * f) / ((a ? 1 : 0) + (b ? 1 : 0) || 1); if (a) y.v[i - 1] += q; if (b) y.v[i] -= q; } if (!var1) break; } };
yollar.forEach(egimSinir);
// kavşaklar: başka yolun yakınından geçen uç ortak kota çekilir (düzeltme 40 m'de söner)
for (let tur = 0; tur < 4; tur++) for (const y of yollar) for (const uc of [0, y.o.length - 1]) {
  const [x, z] = y.o[uc]; let en = 4, kot = null;
  for (const b of yollar) if (b !== y) for (let i = 0; i < b.o.length; i++) { const d = Math.hypot(b.o[i][0] - x, b.o[i][1] - z); if (d < en) { en = d; kot = b.v[i]; } }
  if (kot === null || y.sbt[uc] !== null) continue;
  const f = kot - y.v[uc]; for (let i = 0; i < y.o.length; i++) if (y.sbt[i] === null) y.v[i] += f * (1 - yum(0, 40, Math.abs(i - uc) * 2));
}
yollar.forEach(egimSinir);
// kavşakta kalan fark: uç, bağlandığı yolun son kotuna çivilenir; eğim sınırı yolun geri kalanına yayılır
for (let tur = 0; tur < 2; tur++) { for (const y of yollar) for (const uc of [0, y.o.length - 1]) { if (y.sbt[uc] !== null && !y.civi?.includes(uc)) continue; const [x, z] = y.o[uc]; let en = 4, kot = null; for (const b of yollar) if (b !== y) for (let i = 1; i < b.o.length - 1; i++) { const d = Math.hypot(b.o[i][0] - x, b.o[i][1] - z); if (d < en) { en = d; kot = b.v[i]; } } if (kot !== null) { y.v[uc] = kot; y.sbt[uc] = kot; (y.civi ??= []).push(uc); } } yollar.forEach(egimSinir); }
const YH = 16, kova = new Map(), KA = (a, b) => a * 1000 + b;
yollar.forEach((y, q) => y.o.forEach(([x, z], i) => { const a = KA(Math.floor((x - X0) / YH) + 5, Math.floor((z - Z0) / YH) + 5); let l = kova.get(a); if (!l) kova.set(a, (l = [])); l.push([q, i]); }));
const yolYakin = (x, z, uz = 26) => { // en yakın iki farklı yol: [{ q, d, y }]
  const en = new Map(), a0 = Math.floor((x - X0) / YH) + 5, b0 = Math.floor((z - Z0) / YH) + 5;
  for (let a = a0 - 2; a <= a0 + 2; a++) for (let b = b0 - 2; b <= b0 + 2; b++) for (const [q, i] of kova.get(KA(a, b)) ?? []) {
    const o = yollar[q].o, v = yollar[q].v;
    for (const j of [i - 1, i]) { if (j < 0 || j + 1 >= o.length) continue; const A1 = o[j], B1 = o[j + 1], ex = B1[0] - A1[0], ez = B1[1] - A1[1], t = kis(0, 1, ((x - A1[0]) * ex + (z - A1[1]) * ez) / (ex * ex + ez * ez || 1)), d = Math.hypot(x - A1[0] - ex * t, z - A1[1] - ez * t); const e = en.get(q); if (d < uz && (!e || d < e.d)) en.set(q, { q, d, y: mix(v[j], v[j + 1], t) }); }
  }
  return [...en.values()].sort((a, b) => a.d - yollar[a.q].g / 2 - (b.d - yollar[b.q].g / 2));
};

// ---- 6) istinat duvarları ve setler: örnek nokta başına alt/üst kot ----
const GERI = 2.95, SERIT = 6.2;
const duvarlar = [...Y.DUVARLAR, ...Y.SETLER].map((d) => {
  const o = Y.ornekle(Y.yumusat(d.p, 2), 2), n = o.length, yon = d.sag ? 1 : -1;
  const s = o.map(([x, z], i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, nx: (-(b[1] - a[1]) / L) * yon, nz: ((b[0] - a[0]) / L) * yon }; }); // n: yamaca doğru
  for (const q of s) {
    if (d.boy) { q.alt = natY(q.x - q.nx * 1.5, q.z - q.nz * 1.5); q.ust = q.alt + d.boy; } else {
      const y = yolYakin(q.x - q.nx * 1.5, q.z - q.nz * 1.5, 14)[0]; let alt = y ? y.y : natY(q.x, q.z); if (d.ad === 'muze') alt = Y.BEYAZ_TERAS_KOT - PAYE; if (d.ad === 'meydan') alt = Math.max(alt, -PAYE);
      q.alt = alt; q.ust = alt + kis(d.enAz, d.enCok, natY(q.x + q.nx * 4.5, q.z + q.nz * 4.5) - alt + 0.3);
    }
  }
  for (let k = 0; k < 6; k++) for (let i = 1; i < n - 1; i++) { s[i].ust = (s[i - 1].ust + 2 * s[i].ust + s[i + 1].ust) / 4; s[i].alt = (s[i - 1].alt + 2 * s[i].alt + s[i + 1].alt) / 4; }
  for (let i = 0; i < n; i++) { const u = Math.min(i, n - 1 - i) * 2; s[i].ust = s[i].alt + (s[i].ust - s[i].alt) * mix(0.32, 1, yum(0, 9, u)); }
  return { ad: d.ad ?? 'set', set: !!d.boy, s, p: s.map((q) => [q.x, q.z]), yon };
});

const kutula = (o, p, pay) => { o.k = [Math.min(...p.map((q) => q[0])) - pay, Math.min(...p.map((q) => q[1])) - pay, Math.max(...p.map((q) => q[0])) + pay, Math.max(...p.map((q) => q[1])) + pay]; return o; }, disinda = (o, x, z) => x < o.k[0] || x > o.k[2] || z < o.k[1] || z > o.k[3];
PADLER.forEach((p) => kutula(p, p.p, 24)); duvarlar.forEach((d) => kutula(d, d.p, 20));

// ---- 7) birleştirme ----
const son = Float32Array.from(nat), yolM = new Float32Array(N), padM = new Float32Array(N);
const DIS = Y.SARAY_DIS.map((q) => Y.dunyaya(...q.p)), DISY = Y.SARAY_DIS.map((q) => q.y), DISK = kutula({}, DIS, 40);
const bahceY = (x, z) => { let s = 0, w = 0; for (let a = -12; a <= 12; a += 6) for (let b = -12; b <= 12; b += 6) { s += natY(x + a, z + b); w++; } return s / w; };
for (let k = 0; k < N; k++) {
  const [x, z] = xy(k); let y = nat[k];
  // saray çevresi: sur dibinde istenen kot, 34 m'de doğal yamaca karışır
  const sd = disinda(DISK, x, z) ? 99 : Y.poliUzak(x, z, DIS);
  if (sd < 40) {
    const e = Y.cizgiYakin(x, z, DIS, true), dip = mix(DISY[e.i], DISY[(e.i + 1) % DISY.length], e.t);
    if (sd > 0) { const c = dip - natY(e.x, e.z); y = y + c * (1 - yum(0, c > 0 ? 38 : 26, sd)); if (sd < 3) y = Math.min(y, dip + 0.25); }
    else y = Math.min(dip - 1.3 * yum(0, 2.6, -sd), -1.4);
  }
  // düz alanlar
  for (const p of PADLER) {
    if (disinda(p, x, z)) continue;
    const d = Y.poliUzak(x, z, p.p); if (d > p.dis + 6) continue;
    if (sd <= 0) continue;
    const hedef = p.y ?? bahceY(x, z), L = Math.max(p.dis, Math.abs(hedef - y) * 1.5), w = 1 - yum(p.ic, L, d);
    y = mix(y, hedef, w * (p.y === null ? 0.85 : 1)); if (p.y !== null) padM[k] = Math.max(padM[k], 1 - yum(0, 2, d));
  }
  // Eski Bayezıd Camii'nin vadiye bakan iki yanı: yüksek kaide görünsün diye yamaç aşağı alınır
  if (x > 252 && x < 308 && z > -116 && z < -60) { const d = Y.poliUzak(x, z, camiDis); if (d > 0 && (z > -82 || x < cam.x0)) y -= 5.2 * (1 - yum(2.5, 17, d)) * (1 - yum(287, 305, x)) * yum(-0.3, 1.2, d); }
  // yollar
  const yl = sd <= 0 ? [] : yolYakin(x, z); let once = null, yolK = null, yolE = 0;
  if (yl.length) {
    let tw = 0, ty = 0, en = 0;
    for (const e of yl) { const r = yollar[e.q], b = r.g / 2 + (r.s === 'toprak' ? 0.9 : 1.9), L = b + kis(2.5, 16, Math.abs(e.y - y) * 1.55), w = 1 - yum(b, L, e.d); if (w <= 0) continue; const g = Math.pow(w, 3) / (0.3 + Math.max(0, e.d - r.g / 2 + 2)); tw += g; ty += g * e.y; en = Math.max(en, w); }
    if (tw > 0) { yolK = ty / tw; yolE = en; once = y; y = mix(y, ty / tw, en); yolM[k] = en; }
  }
  // istinat duvarları
  for (const d of duvarlar) {
    if (disinda(d, x, z)) continue;
    const e = Y.cizgiYakin(x, z, d.p); if (e.d > 20) continue;
    const a = d.s[e.i], b = d.s[Math.min(d.s.length - 1, e.i + 1)], alt = mix(a.alt, b.alt, e.t), ust = mix(a.ust, b.ust, e.t), arka = e.sag * d.yon > 0;
    const ucta = (e.i === 0 && e.t === 0) || (e.i === d.s.length - 2 && e.t === 1);
    if (ucta && e.d > 3) continue;
    if (!arka) { if (d.set) { if (e.d < 5) y = Math.min(y, mix(alt, y, yum(1.5, 5, e.d))); } else if (e.d < 5) y = mix(alt, y, yum(3, 5, e.d)); }
    else if (e.d < GERI) y = alt - 0.1;
    else { const dogal = once ?? y; y = mix(ust - 0.12, d.set ? nat[k] : Math.max(dogal, nat[k] * 0.5 + dogal * 0.5), yum(SERIT, 17, e.d)); if (yolK !== null) y = mix(y, yolK, yum(0.75, 1, yolE)); } // duvarın üstünden geçen yol çökmesin
  }
  // meydan döşemesinin içine hiçbir şev taşmaz
  if (sd > 0 && x < 135 && z < 115 && z > 0) { const d = Y.poliUzak(x, z, Y.MEYDAN); if (d < 1.4) y = Math.min(y, mix(-PAYE, Math.max(y, -PAYE), yum(0.2, 1.4, d))); }
  // kutu kenarı: kasaba ağıyla birebir
  const kd = Math.min(x - X0, z - Z0, X0 + (NX - 1) * DX - x, Z0 + (NZ - 1) * DZ - z);
  son[k] = mix(ucgen(x, z), y, yum(0.5, 30, kd));
}
// duvar arkasındaki dolgu şeridinin dış kenarı arazi kotunda
const sonY = alan(son);
for (const d of duvarlar) for (const q of d.s) q.dis = sonY(q.x + q.nx * SERIT, q.z + q.nz * SERIT) + 0.06;

// ---- 8) renk ve yüzey türü ----
const RENK = Object.fromEntries(Object.entries({ toprak: '#a48c66', ot: '#8a864f', otYesil: '#788146', kirmizi: '#95604a', cakil: '#bba985', kaya: '#b89c70', kayaBati: '#927a64', marn: '#989a88', marnAcik: '#b9b7a4', tarla: '#8d834e', patika: '#b59d78', kayrak: '#8b8478' }).map(([a, c]) => [a, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))]));
const karis = (c, r, t) => { for (let i = 0; i < 3; i++) c[i] = mix(c[i], RENK[r][i], kis(0, 1, t)); };
const oval = (x, z, cx, cz, rx, rz) => 1 - yum(0.55, 1.15, Math.hypot((x - cx) / rx, (z - cz) / rz) + (fbm(x / 26, z / 26, 91, 3) - 0.5) * 0.7);
const rgba = new Uint8Array(N * 4);
for (let k = 0; k < N; k++) {
  const [x, z] = xy(k), i = k % NX, j = Math.floor(k / NX), g = (a, b) => son[kis(0, NZ - 1, j + b) * NX + kis(0, NX - 1, i + a)];
  const gx = (g(1, 0) - g(-1, 0)) / (2 * DX), gz = (g(0, 1) - g(0, -1)) / (2 * DZ), eg = Math.hypot(gx, gz), cuk = (g(2, 0) + g(-2, 0) + g(0, 2) + g(0, -2)) / 4 - son[k];
  const n1 = fbm(x / 42, z / 42, 71, 4), n2 = fbm(x / 9, z / 9, 81, 3), n3 = gur(x / 3, z / 3, 85);
  const c = RENK.toprak.slice();
  const kuzey = kis(0, 1, gz * 2.2); // yamaç kuzeye bakar: nemli, yeşil
  let ot = kis(0, 1, 0.42 + (n1 - 0.5) * 1.5 + (n2 - 0.5) * 0.9 + cuk * 0.5 + kuzey * 0.15 - yum(0.5, 0.9, eg) * 0.5);
  karis(c, 'kirmizi', 0.75 * Math.max(oval(x, z, 215, 285, 150, 75), oval(x, z, 170, 180, 60, 26), oval(x, z, 185, 52, 85, 17), oval(x, z, -40, 40, 60, 40) * 0.5, oval(x, z, 420, 30, 70, 24) * 0.4) + 0.25 * yum(0.55, 0.75, n1));
  const marn = Math.max(oval(x, z, 105, -265, 125, 62), oval(x, z, 95, -170, 62, 46), oval(x, z, 560, -330, 150, 110) * 0.5, oval(x, z, 0, -330, 90, 60)); karis(c, 'marn', marn * 0.95); karis(c, 'marnAcik', marn * yum(0.5, 0.7, n2) * 0.6); ot *= 1 - marn * 0.8;
  const dogu = yum(395, 440, x) * yum(-20, -70, z) * (1 - yum(600, 660, x) * 0.6); karis(c, 'cakil', dogu * 0.85); ot *= 1 - dogu * 0.7;
  const tarla = Math.max(oval(x, z, 520, 190, 330, 135), oval(x, z, 40, 330, 110, 60)) * yum(0, 0.4, 1 - kayaM[k]); if (tarla > 0.3) { karis(c, 'tarla', 0.7 * yum(0.3, 0.7, tarla)); }
  karis(c, 'ot', ot * 0.85); karis(c, 'otYesil', yum(0.62, 0.95, ot) * 0.55 + yum(0.1, 0.5, cuk) * 0.25);
  let ky = Math.max(kayaM[k], yum(0.72, 1.05, eg + (n2 - 0.5) * 0.5) * (1 - marn * 0.5) * (1 - padM[k])); if (yolM[k] > 0.6) ky *= 0.3;
  const batiYuz = kayaM[k] * yum(0.2, -0.6, gx); // batıya bakan yüz koyu, kızıl
  karis(c, 'kaya', ky); karis(c, 'kayaBati', ky * (0.25 + 0.75 * batiYuz) * 0.8);
  karis(c, 'patika', yolM[k] > 0.85 ? 0.55 : 0);
  const f = 0.9 + 0.2 * n3 * 0.6 + (n2 - 0.5) * 0.16 - kis(-0.12, 0.1, -cuk * 0.12);
  for (let q = 0; q < 3; q++) rgba[k * 4 + q] = kis(0, 255, Math.round(c[q] * f));
  rgba[k * 4 + 3] = ky > 0.45 ? 100 + Math.round(99 * ky) : tarla > 0.45 && yolM[k] < 0.4 && eg < 0.55 ? 200 + Math.round(55 * kis(0, 1, (tarla - 0.45) * 2.4)) : Math.round(99 * ot);
}

// ---- yaz ----
const cm = new Int16Array(N); let enAz = 1e9, enCok = -1e9; for (let k = 0; k < N; k++) { cm[k] = Math.round(son[k] * 100); enAz = Math.min(enAz, son[k]); enCok = Math.max(enCok, son[k]); }
fs.writeFileSync(new URL('saray-arazi.bin', V), Buffer.concat([Buffer.from(cm.buffer), Buffer.from(rgba.buffer)]));
const r2 = (v) => Math.round(v * 100) / 100;
fs.writeFileSync(new URL('saray-bolge.json', V), JSON.stringify({ kot: KOT, serit: SERIT, duvarlar: duvarlar.map((d) => ({ ad: d.ad, set: d.set ? 1 : 0, s: d.s.map((q) => [q.x, q.z, q.nx, q.nz, q.alt, q.ust, q.dis].map(r2)) })) }));
console.log(`${NX}×${NZ}, adım ${DX.toFixed(2)} m, kot ${enAz.toFixed(1)}..${enCok.toFixed(1)}`);
for (const y of yollar) { let en = 0; for (let i = 1; i < y.v.length; i++) if (kutuda(...y.o[i])) en = Math.max(en, Math.abs(y.v[i] - y.v[i - 1]) / Math.max(0.5, Math.hypot(y.o[i][0] - y.o[i - 1][0], y.o[i][1] - y.o[i - 1][1]))); console.log(y.s, y.beyaz ? 'beyaz' : '', 'en dik %' + (en * 100).toFixed(0), y.v[0].toFixed(1), '→', y.v[y.v.length - 1].toFixed(1)); }
for (const d of duvarlar) console.log(d.ad, 'boy', Math.min(...d.s.map((q) => q.ust - q.alt)).toFixed(1), Math.max(...d.s.map((q) => q.ust - q.alt)).toFixed(1));

// ---- önizleme (gölgeli renk) ----
if (process.argv[2]) {
  const { sharp } = await import('./uydu-ortak.mjs'); const K = 3, W = NX * K, T = NZ * K, b = Buffer.alloc(W * T * 3), cy = alan(son);
  for (let q = 0; q < T; q++) for (let p = 0; p < W; p++) { const x = X0 + (p / K) * DX, z = Z0 + (q / K) * DZ, dx = cy(x + 1.5, z) - cy(x - 1.5, z), dz = cy(x, z + 1.5) - cy(x, z - 1.5), l = Math.max(0, (0.62 * 3 - dx * 0.35 + dz * 0.62) / Math.hypot(3, dx, dz)); const a = (Math.min(NZ - 1, Math.round(q / K)) * NX + Math.min(NX - 1, Math.round(p / K))) * 4; for (let e = 0; e < 3; e++) b[(q * W + p) * 3 + e] = Math.min(255, rgba[a + e] * (0.35 + 1.05 * l)); }
  await sharp(b, { raw: { width: W, height: T, channels: 3 } }).jpeg({ quality: 88 }).toFile(process.argv[2]);
}
