// Köy ayrıntı dosyasına uydudan kendiliğinden bulunanlar: ağaçlar (koyu yeşil, dokulu taç) ve brandalı ot/tezek yığınları
// (bina dışındaki doygun mavi lekeler). Elle çizilenlere dokunmaz; her çalıştırmada "oto" kaynaklıları yeniden yazar.
// Kullanım: node araclar/koy-oto.mjs <dosya-adı> [--kaynak bing] [--kuru]
// Görsel denetim: ciktilar/koy-uydu/<köy>/oto.png
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const AD = arg.find((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const DOSYA = path.join(KOK, 'ornek/veri/koy', AD + '.json');
const a = JSON.parse(fs.readFileSync(DOSYA, 'utf8'));
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const b of a.binalar) for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
x0 -= 60; x1 += 60; z0 -= 60; z1 += 60;
const M = await mozaik(x0, z0, x1, z1, { kaynak: deger('--kaynak') ?? 'bing' });
// 0,5 m'lik ızgarada örnekle
const A = 0.5, NX = Math.ceil((x1 - x0) / A), NZ = Math.ceil((z1 - z0) / A);
const renk = (x, z) => { const [u, v] = M.px(x, z), i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= M.W || j >= M.H) return [0, 0, 0]; const o = (j * M.W + i) * 3; return [M.veri[o], M.veri[o + 1], M.veri[o + 2]]; };
function hsv([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 1e-6) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx]; }
// bina içi maskesi (bina + 0,8 m)
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const bina = new Uint8Array(NX * NZ);
for (const b of a.binalar) {
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity; for (const [x, z] of b.p) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
  for (let j = Math.floor((bz0 - 1 - z0) / A); j <= Math.ceil((bz1 + 1 - z0) / A); j++) for (let i = Math.floor((bx0 - 1 - x0) / A); i <= Math.ceil((bx1 + 1 - x0) / A); i++) {
    if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
    const x = x0 + (i + 0.5) * A, z = z0 + (j + 0.5) * A;
    if (icinde(x, z, b.p) || icinde(x + 0.8, z, b.p) || icinde(x - 0.8, z, b.p) || icinde(x, z + 0.8, b.p) || icinde(x, z - 0.8, b.p)) bina[j * NX + i] = 1;
  }
}
const parlak = new Float32Array(NX * NZ), sinif = new Uint8Array(NX * NZ); // 1 ağaç adayı, 2 mavi branda
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const c = renk(x0 + (i + 0.5) * A, z0 + (j + 0.5) * A), [h, s, v] = hsv(c), k = j * NX + i;
  parlak[k] = v;
  if (bina[k]) continue;
  if (s > 0.35 && h >= 195 && h <= 245 && v > 0.3) sinif[k] = 2;
  else if (h >= 60 && h <= 170 && s > 0.2 && v < 0.42) sinif[k] = 1;
}
// ağaç: taç dokulu ve koyu; çayır düz ve açık. 2 m pencerede parlaklık sapması ve koyuluk
const agacMi = new Uint8Array(NX * NZ);
for (let j = 2; j < NZ - 2; j++) for (let i = 2; i < NX - 2; i++) {
  const k = j * NX + i; if (sinif[k] !== 1) continue;
  // çayır koyu yeşil ama pürüzsüzdür (4 m pencerede parlaklık sapması ~0,01); ağaç tacı gölgeli, sapma 0,04–0,05 (Esnemez ölçümü)
  let n = 0, s1 = 0, s2 = 0, yesil = 0;
  for (let b = -4; b <= 4; b++) for (let c = -4; c <= 4; c++) { const jj = j + b, ii = i + c; if (jj < 0 || ii < 0 || jj >= NZ || ii >= NX) continue; const q = jj * NX + ii, v = parlak[q]; n++; s1 += v; s2 += v * v; if (sinif[q] === 1) yesil++; }
  const ort = s1 / n, sap = Math.sqrt(Math.max(0, s2 / n - ort * ort));
  if (yesil >= n * 0.6 && sap > 0.03 && ort < 0.42) agacMi[k] = 1;
}
// bağlı bileşenler
function bilesenler(maske, deger) {
  const gor = new Uint8Array(NX * NZ), sonuc = [];
  for (let k = 0; k < NX * NZ; k++) {
    if (maske[k] !== deger || gor[k]) continue;
    const yigin = [k], hucre = []; gor[k] = 1;
    while (yigin.length) { const q = yigin.pop(); hucre.push(q); const i = q % NX, j = (q - i) / NX; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue; const r = jj * NX + ii; if (maske[r] === deger && !gor[r]) { gor[r] = 1; yigin.push(r); } } }
    sonuc.push(hucre);
  }
  return sonuc;
}
const yiginlar = [];
for (const h of bilesenler(sinif, 2)) {
  const alan = h.length * A * A; if (alan < 2 || alan > 60) continue;
  let sx = 0, sz = 0; for (const q of h) { sx += q % NX; sz += Math.floor(q / NX); }
  const x = x0 + (sx / h.length + 0.5) * A, z = z0 + (sz / h.length + 0.5) * A;
  yiginlar.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(Math.min(3.5, Math.max(1.0, Math.sqrt(alan / Math.PI))) * 10) / 10, 2]);
}
// ağaçlar: bileşen başına; büyük bileşenler (koru, sıra) 4,5 m'lik ızgarayla birden çok ağaç
const agaclar = [];
for (const h of bilesenler(agacMi, 1)) {
  const alan = h.length * A * A; if (alan < 6) continue;
  if (alan < 40) { let sx = 0, sz = 0; for (const q of h) { sx += q % NX; sz += Math.floor(q / NX); } agaclar.push([x0 + (sx / h.length + 0.5) * A, z0 + (sz / h.length + 0.5) * A, Math.sqrt(alan / Math.PI)]); continue; }
  const set = new Set(h), G = 9; // 4,5 m
  const kova = new Map();
  for (const q of h) { const i = q % NX, j = Math.floor(q / NX), an = Math.floor(i / G) + ',' + Math.floor(j / G); let L = kova.get(an); if (!L) kova.set(an, (L = [])); L.push(q); }
  for (const L of kova.values()) { if (L.length < 30) continue; let sx = 0, sz = 0; for (const q of L) { sx += q % NX; sz += Math.floor(q / NX); } agaclar.push([x0 + (sx / L.length + 0.5) * A, z0 + (sz / L.length + 0.5) * A, 2.6]); }
}
const yuv = (v) => Math.round(v * 10) / 10;
const agacY = agaclar.map(([x, z, r]) => [yuv(x), yuv(z), yuv(Math.min(4, Math.max(1.5, r)))]);
console.log(`${a.ad}: ${agacY.length} ağaç, ${yiginlar.length} brandalı yığın`);
// görsel denetim
const S = M.W / (x1 - x0), P = (x, z) => M.px(x, z);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${M.W}" height="${M.H}">`;
for (const [x, z, r] of agacY) { const [u, v] = P(x, z); svg += `<circle cx="${u}" cy="${v}" r="${r * S}" fill="none" stroke="#ff0" stroke-width="1.5"/>`; }
for (const [x, z, r] of yiginlar) { const [u, v] = P(x, z); svg += `<circle cx="${u}" cy="${v}" r="${r * S + 3}" fill="none" stroke="#f0f" stroke-width="2"/>`; }
svg += '</svg>';
const CIK = path.join(KOK, 'ciktilar/koy-uydu', a.ad); fs.mkdirSync(CIK, { recursive: true });
await sharp(M.veri, { raw: { width: M.W, height: M.H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(path.join(CIK, 'oto.png'));
if (!arg.includes('--kuru')) {
  // ağaçlar yalnız --agac ile yazılır: Esnemez'de çayır kenarlarını da ağaç sandı (kenar dokusu); ağaçlar elle işaretleniyor
  if (arg.includes('--agac')) a.agaclar = [...(a.agaclar ?? []).filter((t) => t[3] !== 'oto'), ...agacY.map((t) => [...t, 'oto'])];
  a.yiginlar = [...(a.yiginlar ?? []).filter((t) => t[4] !== 'oto'), ...yiginlar.map((t) => [...t, 'oto'])];
  fs.writeFileSync(DOSYA, JSON.stringify(a));
  console.log('yazıldı → ' + DOSYA);
}
