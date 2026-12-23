// Kasaba kutusunun içinde kalan köy dereleri (veri/koyler.json) şehir verisine (sehir.json dereler, k:1) aktarılır: köy sistemi
// kasabanın içine dere çizmez. Yapılaşmış yerde dere çoğunlukla kapalıdır (uyduda üstünde sokak var): ölçülmüş mahallenin
// içinde, yola 9 m'den ve binaya 20 m'den yakında alınmaz; kısa artık parçalar da atılır. Yeniden koşulabilir (k:1 olanlar önce silinir);
// yeni mahalle ölçülünce ve araclar/harita-uzat.mjs'ten sonra koşulur.
//   node araclar/kasaba-dere.mjs [--yaz]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const V = new URL('../ornek/veri/', import.meta.url), oku = (a) => JSON.parse(readFileSync(new URL(a, V), 'utf8'));
const sehir = oku('sehir.json'), koy = oku('koyler.json'), Y = oku('meta.json').yakin;
const B = [Y.x0, Y.z0, Y.x0 + (Y.nx - 1) * Y.dx, Y.z0 + (Y.nz - 1) * Y.dz], ic = (x, z) => x > B[0] && x < B[2] && z > B[1] && z < B[3];
const cok = [];
for (const d of readdirSync(new URL('mahalle/', V))) { if (!d.endsWith('.json') || d === 'sinirlar.json') continue; const m = oku('mahalle/' + d); for (const p of m.parcalar ?? []) if (p.sinir) cok.push(p.sinir.flat()); }
const icinde = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; return s; };
const H = 40, kova = new Map(), koy2 = (x, z, r, v) => { for (let a = Math.floor((x - r) / H); a <= Math.floor((x + r) / H); a++) for (let c = Math.floor((z - r) / H); c <= Math.floor((z + r) / H); c++) { const k = a * 4096 + c; let L = kova.get(k); if (!L) kova.set(k, (L = [])); L.push([x, z, r]); } };
for (const y of sehir.yollar) for (let i = 2; i < y.p.length; i += 2) { const [ax, az, bx, bz] = [y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6)); for (let k = 0; k <= n; k++) koy2(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, y.g / 2 + 7); }
for (const b of sehir.binalar) { const p = (b.p ?? b.k ?? b).flat(); if (typeof p[0] === 'number') koy2(p[0], p[1], 20); }
const engel = (x, z) => (kova.get(Math.floor(x / H) * 4096 + Math.floor(z / H)) ?? []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) || cok.some((p) => icinde(x, z, p));
const eskiler = sehir.dereler.filter((d) => !d.k), yeni = [];
// kutunun eski hâlinde zaten çizili olan dere yeniden alınmaz (ucundaki tek köşeler)
const eskiKova = new Set(); for (const d of eskiler) for (let i = 0; i < d.p.length; i += 2) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) eskiKova.add((Math.round(d.p[i] / 5) + a) + ',' + (Math.round(d.p[i + 1] / 5) + c));
let top = 0;
for (const r of koy.dereler) {
  let par = null, L = 0; const bitir = () => { if (par && L > 150) { yeni.push({ g: 3, k: 1, p: par.flat() }); top += L; } par = null; L = 0; };
  for (let i = 1; i < r.n.length; i++) {
    const [ax, az] = r.n[i - 1], [bx, bz] = r.n[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const x = Math.round((ax + ((bx - ax) * k) / n) * 10) / 10, z = Math.round((az + ((bz - az) * k) / n) * 10) / 10;
      if (!ic(x, z) || engel(x, z) || eskiKova.has(Math.round(x / 5) + ',' + Math.round(z / 5))) { bitir(); continue; }
      if (par) { const s = par[par.length - 1]; L += Math.hypot(x - s[0], z - s[1]); par.push([x, z]); } else par = [[x, z]];
    }
  }
  bitir();
}
const ornek = eskiler[0]; console.log('eski dere', eskiler.length, 'alanlar', Object.keys(ornek).join(), '· alınan parça', yeni.length, 'toplam', Math.round(top), 'm', '· sınır', cok.length);
if (process.argv.includes('--yaz')) { sehir.dereler = [...eskiler, ...yeni]; writeFileSync(new URL('sehir.json', V), JSON.stringify(sehir)); console.log('yazıldı'); }
