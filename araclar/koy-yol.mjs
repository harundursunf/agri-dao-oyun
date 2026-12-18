// Köy sokaklarının yüzeyi en yeni uydu görüntüsünden (Esri 2025): OSM'de "toprak" olan köy yolları boyunca 2 m arayla ortadaki
// pikseller okunur; çoğu gri ve doygunluğu düşükse (asfalt / sathi kaplama) yol ayrıntı dosyasına "asfalt sokak" olarak kopyalanır,
// OSM'deki karşılığı osmYolSil'e yazılır. Elle çizilen yollara (k: 'c') dokunmaz.
// Kullanım: node araclar/koy-yol.mjs <dosya-adı> [--kuru] [--pay 120]
import fs from 'node:fs';
import path from 'node:path';
import { KOK, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const AD = arg.find((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const DOSYA = path.join(KOK, 'ornek/veri/koy', AD + '.json');
const a = JSON.parse(fs.readFileSync(DOSYA, 'utf8'));
const osm = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.json'), 'utf8')).yollar;
const PAY = +(deger('--pay') ?? 120);
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const b of a.binalar) for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
x0 -= PAY; x1 += PAY; z0 -= PAY; z1 += PAY;
const icerde = (y) => y.n.every(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
const adaylar = osm.filter((y) => y.yuzey === 'toprak' && icerde(y));
const M = await mozaik(x0, z0, x1, z1, { kaynak: 'esri' });
const renk = (x, z) => { const [u, v] = M.px(x, z), i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= M.W || j >= M.H) return null; const o = (j * M.W + i) * 3; return [M.veri[o], M.veri[o + 1], M.veri[o + 2]]; };
function hsv([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 1e-6) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx]; }
const kaplamali = [], sil = [];
for (const y of adaylar) {
  let n = 0, gri = 0;
  for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += 2) {
      const x = ax + ((bx - ax) * s) / L, z = az + ((bz - az) * s) / L;
      // eksenden ±1 m: en gri olanı (OSM ekseni 1–2 m kayık olabilir)
      let enGri = false;
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = renk(x + dx, z + dz); if (!c) continue; const [, sat, v] = hsv(c); if (sat < 0.13 && v > 0.42 && v < 0.85) enGri = true; }
      n++; if (enGri) gri++;
    }
  }
  const oran = n ? gri / n : 0;
  console.log(`${y.n[0].join(',')}  ${n * 2} m  gri %${Math.round(oran * 100)}`);
  if (oran >= 0.55) { kaplamali.push({ ...y, tur: 'sokak', yuzey: 'asfalt', gen: 5.5, k: 'osm' }); sil.push(y.n[0]); }
}
console.log(`${a.ad}: ${adaylar.length} OSM toprak yolundan ${kaplamali.length} tanesi 2025'te kaplamalı`);
if (!arg.includes('--kuru')) {
  a.yollar = [...(a.yollar ?? []).filter((y) => y.k === 'c'), ...kaplamali];
  a.osmYolSil = sil;
  fs.writeFileSync(DOSYA, JSON.stringify(a));
  console.log('yazıldı → ' + DOSYA);
}
