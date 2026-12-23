// Kasaba zemini düzeltmesi: Copernicus GLO-30 bir YÜZEY modelidir (dam ve ağaç yükseklikleri dahil); yollar bu yüzden sahte tümseklerden
// geçiyordu (Ağrı Cd. 975 m'de uçtan uca 4 m iniyor, oyunda toplam 40 m inip çıkıyordu). Bu betik yalnız bina bulunan yerde yüzeyin alt
// zarfını (sokak düzeyi) bulur: asimetrik en küçük kareler + eğrilik cezası, yani düz yokuş bozulmaz, 200 m'den kısa kabarıklık söner.
// Binadan uzakta (kırsal, dağ, saray) yükselti bayt bayt aynı kalır; veri kutusunun kenarında düzeltme sıfıra iner (uzak araziyle dikiş).
// Gerçek yokuşta (±96 m'lik eğim %5–9'dan sonrası: Koçkıran, Abdigör, Çiftepınar'ın güneyi) evler alçaktır; orada yalnız kısa
// pürüz alınır ve değişim 2,5 m'yi geçmez, tepeler tıraşlanmaz.
// Kaynak hep git'teki ham dosyadır (HAM), betik kaç kez çalışırsa çalışsın sonuç aynıdır.
// Kullanım: node araclar/zemin-duzelt.mjs [--yaz] [--lambda 30] [--p 0.12]   (--yaz yoksa yalnız ölçer)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const KOK = path.join(import.meta.dirname, '..'), VERI = path.join(KOK, 'ornek', 'veri');
const HAM = path.join(KOK, 'ciktilar/harita/yakin-ham.bin'); // araclar/harita-uzat.mjs yazar (2026-12-23'te kutu batıya ve kuzeye uzadı; önce git'teki d657aba:yakin.bin idi)
const ESKI = '818ffd8:ornek/veri/yakin.bin', EK = { sol: 252, ust: 200, nx: 557, nz: 382 }; // (sol: iki uzatmanın sütunları, 156 + 96) uzatmadan önceki düzeltilmiş yükselti: kutunun içinde aynen kalır, yalnız eski kenarda yenisine karışır
const arg = (ad, v) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? Number(process.argv[i + 1]) : v; };
const LAMBDA = arg('lambda', 30), PUST = arg('p', 0.12);
const m = JSON.parse(fs.readFileSync(path.join(VERI, 'meta.json'), 'utf8')).yakin, { nx, nz } = m;
const sehir = JSON.parse(fs.readFileSync(path.join(VERI, 'sehir.json'), 'utf8'));
const tampon = fs.readFileSync(HAM);
const ham = new Float32Array(tampon.buffer.slice(tampon.byteOffset, tampon.byteOffset + tampon.length));
if (ham.length !== nx * nz) throw new Error('ham dosya boyu meta.json ile uyuşmuyor');

// ---- düzeltme maskesi: 70 m çevresindeki bina sayısı (tek ev zemini değiştirmesin; sık doku 1) ----
const say = new Float32Array(nx * nz), R = 70, rx = Math.ceil(R / m.dx), rz = Math.ceil(R / m.dz);
for (const b of sehir.binalar) {
  if (b.tarihi || (b.p[0] > -2300 && b.p[1] > -3900)) continue; // saray ve çevresi hariç
  const i0 = Math.round((b.p[0] - m.x0) / m.dx), j0 = Math.round((b.p[1] - m.z0) / m.dz);
  for (let j = Math.max(0, j0 - rz); j <= Math.min(nz - 1, j0 + rz); j++) for (let i = Math.max(0, i0 - rx); i <= Math.min(nx - 1, i0 + rx); i++)
    if (Math.hypot((i - i0) * m.dx, (j - j0) * m.dz) <= R) say[j * nx + i]++;
}
// Tek başına duran büyük çatı (tesis, depo, okul; 500 m² üstü) çevresinde ev olmasa da kabarıklık yapar (Hürriyet'in kuzeyinde 6 m): tabanının 40 m çevresi sık doku sayılır.
// Uydudan eklenen yapılar mahalle dosyalarında durur; onlar da sayılır (döndürülmüş parçalar eski kutuda, orası zaten değişmez).
const alanH = (p) => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a / 2); };
const ekBina = fs.readdirSync(path.join(VERI, 'mahalle')).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(path.join(VERI, 'mahalle', f), 'utf8')).parcalar ?? []).filter((q) => q.aci === 0 && !q.merkez?.[0]).flatMap((q) => q.binalar ?? []).filter((b) => b.p);
for (const { p } of [...sehir.binalar.filter((b) => !b.tarihi), ...ekBina]) {
  if ((p[0] > -2300 && p[1] > -3900) || alanH(p) < 500) continue;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const L = Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]), n = Math.ceil(L / 8) || 1;
    for (let k = 0; k < n; k++) { const x = p[j] + ((p[i] - p[j]) * k) / n, z = p[j + 1] + ((p[i + 1] - p[j + 1]) * k) / n, ci = (x - m.x0) / m.dx, cj = (z - m.z0) / m.dz;
      for (let v = Math.max(0, Math.floor(cj - 2.5)); v <= Math.min(nz - 1, cj + 2.5); v++) for (let u = Math.max(0, Math.floor(ci - 2.5)); u <= Math.min(nx - 1, ci + 2.5); u++) if (Math.hypot(u - ci, v - cj) * 16 <= 40) say[v * nx + u] = Math.max(say[v * nx + u], 6); } }
}
const yum = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let maske = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const kenar = Math.min(i * m.dx, j * m.dz, (nx - 1 - i) * m.dx, (nz - 1 - j) * m.dz);
  maske[j * nx + i] = yum(1, 6, say[j * nx + i]) * yum(10, 110, kenar);
}
for (let t = 0; t < 3; t++) { // geçişi yumuşat
  const Y = maske.slice();
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { let s = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) s += maske[(j + a) * nx + i + c]; Y[j * nx + i] = s / 9; }
  for (let j = 0; j < nz; j++) { Y[j * nx] = Y[j * nx + nx - 1] = 0; } for (let i = 0; i < nx; i++) { Y[i] = Y[(nz - 1) * nx + i] = 0; }
  maske = Y;
}

// ---- alt zarf: Σ w (z − h)² + λ Σ (∂xx² + 2∂xy² + ∂zz²), w = p (h > z) ya da 1 − p ----
// Çözüm penceresi: maskenin kutusu + 20 hücre
let i0 = nx, i1 = 0, j0 = nz, j1 = 0;
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (maske[j * nx + i] > 0) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
i0 = Math.max(0, i0 - 20); i1 = Math.min(nx - 1, i1 + 20); j0 = Math.max(0, j0 - 20); j1 = Math.min(nz - 1, j1 + 20);
const W = i1 - i0 + 1, H = j1 - j0 + 1, N = W * H, h = new Float64Array(N), mk = new Float64Array(N);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { h[j * W + i] = ham[(j + j0) * nx + i + i0]; mk[j * W + i] = maske[(j + j0) * nx + i + i0]; }
const w = new Float64Array(N);
function A(v, o, LAMBDA) { // o = W v + λ DᵀD v
  for (let k = 0; k < N; k++) o[k] = w[k] * v[k];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (i > 0 && i < W - 1) { const d = LAMBDA * (v[k - 1] - 2 * v[k] + v[k + 1]); o[k - 1] += d; o[k] -= 2 * d; o[k + 1] += d; }
    if (j > 0 && j < H - 1) { const d = LAMBDA * (v[k - W] - 2 * v[k] + v[k + W]); o[k - W] += d; o[k] -= 2 * d; o[k + W] += d; }
    if (i < W - 1 && j < H - 1) { const d = 2 * LAMBDA * (v[k] - v[k + 1] - v[k + W] + v[k + W + 1]); o[k] += d; o[k + 1] -= d; o[k + W] -= d; o[k + W + 1] += d; }
  }
}
function altZarf(LAMBDA, PUST) {
const z = h.slice(), r = new Float64Array(N), p = new Float64Array(N), Ap = new Float64Array(N);
for (let tur = 0; tur < 14; tur++) {
  for (let k = 0; k < N; k++) { // binasız yerde veri olduğu gibi (iki yönlü), binalı yerde alt zarf
    const alt = h[k] > z[k] ? PUST : 1 - PUST;
    w[k] = mk[k] * alt + (1 - mk[k]) * 3;
  }
  A(z, Ap, LAMBDA); let rr = 0;
  for (let k = 0; k < N; k++) { r[k] = w[k] * h[k] - Ap[k]; p[k] = r[k]; rr += r[k] * r[k]; }
  for (let it = 0; it < 400 && rr > N * 1e-7; it++) {
    A(p, Ap, LAMBDA); let pa = 0; for (let k = 0; k < N; k++) pa += p[k] * Ap[k];
    const al = rr / pa; let r2 = 0;
    for (let k = 0; k < N; k++) { z[k] += al * p[k]; r[k] -= al * Ap[k]; r2 += r[k] * r[k]; }
    const be = r2 / rr; rr = r2; for (let k = 0; k < N; k++) p[k] = r[k] + be * p[k];
  }
}
return z;
}
const duz = altZarf(LAMBDA, PUST), dik = altZarf(1.5, 0.3), SINIR = 2.5;
const ort = (i, j) => { let t = 0, n = 0; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const u = i + c, v = j + a; if (u >= 0 && v >= 0 && u < nx && v < nz) { t += ham[v * nx + u]; n++; } } return t / n; };
const yeni = ham.slice();
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, q = (j + j0) * nx + i + i0; if (!(mk[k] > 0)) continue;
  const I = i + i0, J = j + j0, i6 = Math.min(nx - 1, I + 6), j6 = Math.min(nz - 1, J + 6), i_ = Math.max(0, I - 6), j_ = Math.max(0, J - 6);
  const egim = 100 * Math.hypot((ort(i6, J) - ort(i_, J)) / ((i6 - i_) * m.dx), (ort(I, j6) - ort(I, j_)) / ((j6 - j_) * m.dz)), s = yum(5, 9, egim);
  const dDik = SINIR * Math.tanh((dik[k] - ham[q]) / SINIR);
  yeni[q] = ham[q] + ((duz[k] - ham[q]) * (1 - s) + dDik * s) * mk[k];
}

// eski kutunun içi değişmez (yapılmış mahallelerin yolu o yükseltiye göre); batı ve kuzey kenarındaki 110–400 m'de yeniye geçer
{ const b = execFileSync('git', ['show', ESKI], { cwd: KOK, maxBuffer: 1 << 26 }), o = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (let j = 0; j < EK.nz; j++) for (let i = 0; i < EK.nx; i++) { const w = yum(110, 400, Math.min(i * m.dx, j * m.dz)), q = (j + EK.ust) * nx + i + EK.sol; yeni[q] += (o[j * EK.nx + i] - yeni[q]) * w; } }

// ---- ölçüm ----
const y = (B, x, zz) => { // sahne.js Izgara.yukseklik ile aynı
  let fx = (x - m.x0) / m.dx, fz = (zz - m.z0) / m.dz; fx = Math.min(Math.max(fx, 0), nx - 1.000001); fz = Math.min(Math.max(fz, 0), nz - 1.000001);
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, a = B[j * nx + i], b = B[j * nx + i + 1], c = B[(j + 1) * nx + i], d = B[(j + 1) * nx + i + 1];
  return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
};
const orn = (q, ad) => { const o = []; for (let i = 2; i < q.length; i += 2) { const n = Math.max(1, Math.round(Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]) / ad)); for (let k = 0; k < n; k++) o.push([q[i - 2] + ((q[i] - q[i - 2]) * k) / n, q[i - 1] + ((q[i + 1] - q[i - 1]) * k) / n]); } o.push(q.slice(-2)); return o; };
function olc(B) {
  const E = []; let tumsek = 0, say2 = 0; const ad = {};
  for (const yol of sehir.yollar) {
    if (yol.k || yol.p[0] > -2900) continue;
    const P = orn(yol.p, 10); if (P.length < 6) continue;
    const Y = P.map(([a, b]) => y(B, a, b)); let ic = 0, en = 0, sap = 0;
    for (let i = 1; i < Y.length; i++) { const d = Math.abs(Y[i] - Y[i - 1]), L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) || 1; ic += d; en = Math.max(en, (d / L) * 100); E.push((d / L) * 100); }
    for (let i = 0; i < Y.length; i++) { let t = 0, n = 0; for (let k = -6; k <= 6; k++) if (Y[i + k] !== undefined && Y[i - k] !== undefined) { t += Y[i + k]; n++; } sap = Math.max(sap, Math.abs(Y[i] - t / n)); }
    if (sap > 0.8) tumsek++; say2++;
    if (yol.ad) (ad[yol.ad] ??= []).push({ L: Math.round(P.length * 10), fark: Math.abs(Y.at(-1) - Y[0]), ic, en });
  }
  E.sort((a, b) => a - b);
  return { yol: say2, tumsek, p50: E[E.length >> 1], p90: E[Math.floor(E.length * 0.9)], p99: E[Math.floor(E.length * 0.99)], enCok: E.at(-1), ad };
}
const o1 = olc(ham), o2 = olc(yeni), f = (v) => v.toFixed(1);
for (const [ad, o] of [['ham ', o1], ['yeni', o2]]) console.log(`${ad}: tümsekli yol ${o.tumsek}/${o.yol} · eğim % ortanca ${f(o.p50)}, p90 ${f(o.p90)}, p99 ${f(o.p99)}, en çok ${f(o.enCok)}`);
for (const ad of Object.keys(o1.ad)) o1.ad[ad].forEach((a, i) => { if (a.L < 350) return; const b = o2.ad[ad][i]; console.log(`  ${ad.padEnd(24)} ${String(a.L).padStart(5)} m · uç farkı ${f(a.fark)} → ${f(b.fark)} · iniş çıkış ${f(a.ic)} → ${f(b.ic)} · en dik %${f(a.en)} → %${f(b.en)}`); });
let degisen = 0, top = 0, enAz = 0, enCok = 0; for (let k = 0; k < yeni.length; k++) { const d = yeni[k] - ham[k]; if (d !== 0) { degisen++; top += d; enAz = Math.min(enAz, d); enCok = Math.max(enCok, d); } }
console.log(`değişen hücre ${degisen}/${yeni.length} · ortalama ${f(top / degisen)} m, en az ${f(enAz)}, en çok ${f(enCok)} m`);
export const SONUC = { ham, yeni, m };
const saray = [[0, 0], [56, 58], [-300, 200]].map(([a, b]) => y(yeni, a, b) - y(ham, a, b)); console.log('saray çevresi farkı:', saray.join(', '));
if (process.argv.includes('--yaz')) { fs.writeFileSync(path.join(VERI, 'yakin.bin'), Buffer.from(yeni.buffer)); console.log('yazıldı: ornek/veri/yakin.bin'); }
