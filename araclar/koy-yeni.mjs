// En yeni uydu görüntüsünde (Esri World Imagery; Esnemez'de Vantor Vivid 2025-06-19, 0,34 m) olup ayrıntı dosyasında
// olmayan renkli saç çatılı binaları bulur: doygun kırmızı / mavi / yeşil lekeler → en küçük dikdörtgen → yeni bina (k: 'y').
// Microsoft tabanları ve Bing görüntüsü daha eski: köyde sonradan yapılan evler (çoğu kırmızı kırma çatılı) onlarda yok.
// Kullanım: node araclar/koy-yeni.mjs <dosya-adı> [--kuru] [--kaynak esri]
// Görsel denetim: ciktilar/koy-uydu/<köy>/yeni.png (sarı = yeni bulunan, beyaz = dosyadakiler)
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const AD = arg.find((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const DOSYA = path.join(KOK, 'ornek/veri/koy', AD + '.json');
const a = JSON.parse(fs.readFileSync(DOSYA, 'utf8'));
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const b of a.binalar) for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
x0 -= 80; x1 += 80; z0 -= 80; z1 += 80;
const M = await mozaik(x0, z0, x1, z1, { kaynak: deger('--kaynak') ?? 'esri' });
const A = 0.4, NX = Math.ceil((x1 - x0) / A), NZ = Math.ceil((z1 - z0) / A);
const renk = (x, z) => { const [u, v] = M.px(x, z), i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= M.W || j >= M.H) return [0, 0, 0]; const o = (j * M.W + i) * 3; return [M.veri[o], M.veri[o + 1], M.veri[o + 2]]; };
function hsv([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 1e-6) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx]; }
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
// mevcut binalar (2 m pay: görüntüler arası kayma)
const bina = new Int32Array(NX * NZ); // 0 boş, i+1 = binalar[i]
const binaAlan = a.binalar.map((b) => { let s = 0; for (let i = 0; i < b.p.length; i++) { const [x1, z1] = b.p[i], [x2, z2] = b.p[(i + 1) % b.p.length]; s += x1 * z2 - x2 * z1; } return Math.abs(s) / 2; });
for (const [bi, b] of a.binalar.entries()) {
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity; for (const [x, z] of b.p) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
  for (let j = Math.floor((bz0 - z0) / A); j <= Math.ceil((bz1 - z0) / A); j++) for (let i = Math.floor((bx0 - x0) / A); i <= Math.ceil((bx1 - x0) / A); i++) {
    if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
    if (icinde(x0 + (i + 0.5) * A, z0 + (j + 0.5) * A, b.p)) bina[j * NX + i] = bi + 1;
  }
}
// renkli çatı pikselleri: 1 kırmızı, 2 mavi
const sinif = new Uint8Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const [h, s, v] = hsv(renk(x0 + (i + 0.5) * A, z0 + (j + 0.5) * A));
  if (s > 0.38 && (h < 16 || h > 338) && v > 0.32) sinif[j * NX + i] = 1;
  else if (s > 0.35 && h >= 195 && h <= 240 && v > 0.35) sinif[j * NX + i] = 2;
}
// bağlı bileşenler (8 komşu)
const gor = new Uint8Array(NX * NZ), yeni = [], degisen = new Set();
for (let k = 0; k < NX * NZ; k++) {
  if (!sinif[k] || gor[k]) continue;
  const tur = sinif[k], yig = [k], hucre = []; gor[k] = 1;
  while (yig.length) { const q = yig.pop(); hucre.push(q); const i = q % NX, j = (q - i) / NX; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue; const r = jj * NX + ii; if (sinif[r] === tur && !gor[r]) { gor[r] = 1; yig.push(r); } } }
  const alan = hucre.length * A * A; if (alan < 22 || alan > 700) continue;
  // eski binayla örtüşme: az örtüşen yeni binadır; çok örtüşen ama eskisinden çok büyük (≥ 1,6 kat) olan, yerine yapılmış
  // yeni binadır (eskiler silinir); ötekiler eski binanın yenilenmiş çatısıdır (koy-cati --ikinci okur)
  const ortusen = new Set(hucre.filter((q) => bina[q]).map((q) => bina[q] - 1));
  const icerde = hucre.filter((q) => bina[q]).length / hucre.length;
  const eskiAlan = [...ortusen].reduce((t, i) => t + binaAlan[i], 0);
  const yerine = icerde > 0.25 && alan >= 1.6 * eskiAlan && ![...ortusen].some((i) => a.binalar[i].elle || a.binalar[i].tur === 'cami' || a.binalar[i].tur === 'okul');
  if (icerde > 0.25 && !yerine) continue;
  // en küçük dikdörtgen (yön: 2°'lik taramayla)
  const pts = hucre.map((q) => [x0 + ((q % NX) + 0.5) * A, z0 + (Math.floor(q / NX) + 0.5) * A]);
  let en = null;
  for (let d = 0; d < 90; d += 2) {
    const t = (d * Math.PI) / 180, ux = Math.cos(t), uz = Math.sin(t);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of pts) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const S = (u1 - u0 + A) * (v1 - v0 + A); if (!en || S < en.S) en = { S, ux, uz, u0: u0 - A / 2, u1: u1 + A / 2, v0: v0 - A / 2, v1: v1 + A / 2 };
  }
  const doluluk = alan / en.S; if (doluluk < 0.55) continue; // dikdörtgen değil (tarla, branda yığını kümesi)
  const kisa = Math.min(en.u1 - en.u0, en.v1 - en.v0), uzun = Math.max(en.u1 - en.u0, en.v1 - en.v0); if (kisa < 4 || uzun / kisa > 4) continue;
  const P = (u, v) => [Math.round((u * en.ux - v * en.uz) * 10) / 10, Math.round((u * en.uz + v * en.ux) * 10) / 10];
  const p = [P(en.u0, en.v0), P(en.u1, en.v0), P(en.u1, en.v1), P(en.u0, en.v1)];
  const c = [0, 1, 2].map((ch) => { const L = pts.map(([x, z]) => renk(x, z)[ch]).sort((m, n) => m - n); return L[Math.floor(L.length / 2)]; });
  const ort = (c[0] + c[1] + c[2]) / 3, oyun = c.map((v) => Math.round(Math.max(0, Math.min(255, (ort + (v - ort) * 1.12) * 0.72))));
  if (yerine) for (const i of ortusen) degisen.add(i);
  yeni.push({ p, tur: 'ev', cati: uzun / kisa < 1.5 ? 'hipped' : 'gabled', catiRenk: '#' + oyun.map((v) => v.toString(16).padStart(2, '0')).join(''), catiMalzeme: tur === 1 ? 'kirmizi' : 'mavi', k: 'y', alan: Math.round(alan) });
}
console.log(`${a.ad}: ${yeni.length} yeni renkli çatı (${degisen.size} eski binanın yerine)`, yeni.map((b) => b.alan).join(' '));
// görsel denetim
const yolS = (p) => p.map(([x, z], i) => { const [u, v] = M.px(x, z); return (i ? 'L' : 'M') + u.toFixed(1) + ' ' + v.toFixed(1); }).join('') + 'Z';
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${M.W}" height="${M.H}">`;
for (const b of a.binalar) svg += `<path d="${yolS(b.p)}" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="1"/>`;
for (const b of yeni) svg += `<path d="${yolS(b.p)}" fill="none" stroke="#ff0" stroke-width="2"/>`;
svg += '</svg>';
const CIK = path.join(KOK, 'ciktilar/koy-uydu', a.ad); fs.mkdirSync(CIK, { recursive: true });
await sharp(M.veri, { raw: { width: M.W, height: M.H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(path.join(CIK, 'yeni.png'));
if (!arg.includes('--kuru')) {
  a.binalar = [...a.binalar.filter((b, i) => b.k !== 'y' && !degisen.has(i)), ...yeni.map(({ alan, ...b }) => b)];
  fs.writeFileSync(DOSYA, JSON.stringify(a));
  console.log('yazıldı → ' + DOSYA);
}
