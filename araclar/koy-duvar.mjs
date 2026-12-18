// Avlu ve bahçe duvarlarını uydudan bulur: duvarlar (ve gölgeleri) çevresinden koyu, ince, uzun çizgilerdir.
// Yöntem: 0,25 m ızgarada parlaklık; 2 m kutu ortalamasından belirgin koyu pikseller (bina içleri hariç) → bağlı bileşenler →
// her bileşende RANSAC ile doğru parçaları (en az 4 m, kalınlık ≤ 1,2 m). Sonuç: ayrıntı dosyasında "duvarlar" (oto) yeniden yazılır.
// Kullanım: node araclar/koy-duvar.mjs <dosya-adı> [--kuru] [--kaynak bing] [--kutu x0,z0,x1,z1]
// Görsel denetim: ciktilar/koy-uydu/<köy>/duvar.png
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const AD = arg.find((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const DOSYA = path.join(KOK, 'ornek/veri/koy', AD + '.json');
const a = JSON.parse(fs.readFileSync(DOSYA, 'utf8'));
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const b of a.binalar) for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
x0 -= 30; x1 += 30; z0 -= 30; z1 += 30;
if (deger('--kutu')) [x0, z0, x1, z1] = deger('--kutu').split(',').map(Number);
const M = await mozaik(x0, z0, x1, z1, { kaynak: deger('--kaynak') ?? 'bing' });
const A = 0.25, NX = Math.ceil((x1 - x0) / A), NZ = Math.ceil((z1 - z0) / A);
const L = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const [fu, fv] = M.px(x0 + (i + 0.5) * A, z0 + (j + 0.5) * A), u = Math.min(M.W - 1, Math.max(0, Math.floor(fu))), v = Math.min(M.H - 1, Math.max(0, Math.floor(fv))), o = (v * M.W + u) * 3;
  L[j * NX + i] = 0.299 * M.veri[o] + 0.587 * M.veri[o + 1] + 0.114 * M.veri[o + 2];
}
// 2 m kutu ortalaması (integral görüntü)
const I = new Float64Array((NX + 1) * (NZ + 1));
for (let j = 0; j < NZ; j++) { let s = 0; for (let i = 0; i < NX; i++) { s += L[j * NX + i]; I[(j + 1) * (NX + 1) + i + 1] = I[j * (NX + 1) + i + 1] + s; } }
const R = 8; // 2 m
const ort = (i, j) => { const a0 = Math.max(0, i - R), a1 = Math.min(NX, i + R + 1), b0 = Math.max(0, j - R), b1 = Math.min(NZ, j + R + 1); return (I[b1 * (NX + 1) + a1] - I[b0 * (NX + 1) + a1] - I[b1 * (NX + 1) + a0] + I[b0 * (NX + 1) + a0]) / ((a1 - a0) * (b1 - b0)); };
// bina içi (+0,4 m) maskesi
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const bina = new Uint8Array(NX * NZ);
for (const b of a.binalar) {
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity; for (const [x, z] of b.p) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
  for (let j = Math.floor((bz0 - 1 - z0) / A); j <= Math.ceil((bz1 + 1 - z0) / A); j++) for (let i = Math.floor((bx0 - 1 - x0) / A); i <= Math.ceil((bx1 + 1 - x0) / A); i++) {
    if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
    const x = x0 + (i + 0.5) * A, z = z0 + (j + 0.5) * A;
    if (icinde(x, z, b.p) || icinde(x + 0.4, z, b.p) || icinde(x - 0.4, z, b.p) || icinde(x, z + 0.4, b.p) || icinde(x, z - 0.4, b.p)) bina[j * NX + i] = 1;
  }
}
const ESIK = +(deger('--esik') ?? 22);
const koyu = new Uint8Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (!bina[k] && L[k] < ort(i, j) - ESIK && L[k] < 140) koyu[k] = 1; }
// bileşenler
const gor = new Uint8Array(NX * NZ), parcalar = [];
const rnd = (() => { let s = 12345; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
for (let k = 0; k < NX * NZ; k++) {
  if (!koyu[k] || gor[k]) continue;
  const yig = [k], h = []; gor[k] = 1;
  while (yig.length) { const q = yig.pop(); h.push(q); const i = q % NX, j = (q - i) / NX; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue; const r = jj * NX + ii; if (koyu[r] && !gor[r]) { gor[r] = 1; yig.push(r); } } }
  if (h.length * A * A < 1.2) continue;
  let pts = h.map((q) => [x0 + ((q % NX) + 0.5) * A, z0 + (Math.floor(q / NX) + 0.5) * A]);
  // RANSAC: en çok noktayı 0,45 m içinde toplayan doğru; içindekilerden en uzun sürekli parça (boşluk ≤ 1,2 m)
  for (let tur = 0; tur < 12 && pts.length > 16; tur++) {
    let en = null;
    for (let d = 0; d < 160; d++) {
      const p = pts[Math.floor(rnd() * pts.length)], q = pts[Math.floor(rnd() * pts.length)], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 1.5) continue;
      const tx = dx / l, tz = dz / l; let n = 0;
      for (const r of pts) if (Math.abs((r[0] - p[0]) * -tz + (r[1] - p[1]) * tx) < 0.45) n++;
      if (!en || n > en.n) en = { n, p, tx, tz };
    }
    if (!en || en.n < 16) break;
    const ic = [], dis = [];
    for (const r of pts) (Math.abs((r[0] - en.p[0]) * -en.tz + (r[1] - en.p[1]) * en.tx) < 0.45 ? ic : dis).push(r);
    const t = ic.map((r) => (r[0] - en.p[0]) * en.tx + (r[1] - en.p[1]) * en.tz).sort((m, n) => m - n);
    // en uzun sürekli koşu
    let bas = 0, enB = 0, enS = 0;
    for (let i = 1; i <= t.length; i++) if (i === t.length || t[i] - t[i - 1] > 1.2) { if (t[i - 1] - t[bas] > enS - enB) { enB = t[bas]; enS = t[i - 1]; } bas = i; }
    const uzun = enS - enB, sayi = ic.filter((r) => { const s = (r[0] - en.p[0]) * en.tx + (r[1] - en.p[1]) * en.tz; return s >= enB && s <= enS; }).length;
    const kalin = (sayi * A * A) / Math.max(0.1, uzun);
    if (uzun >= 4 && kalin <= 1.2) parcalar.push([[en.p[0] + en.tx * enB, en.p[1] + en.tz * enB], [en.p[0] + en.tx * enS, en.p[1] + en.tz * enS]]);
    // koşudakileri çıkar, kalanla devam
    pts = [...dis, ...ic.filter((r) => { const s = (r[0] - en.p[0]) * en.tx + (r[1] - en.p[1]) * en.tz; return s < enB - 0.3 || s > enS + 0.3; })];
  }
}
// bina gölgesi ayıklaması: bir bina kenarına paralel (≤ 12°) ve 2 m'den yakın, boyunun yarısından çoğu o kenarın yanında
// uzanan parça binanın kendi gölgesidir (uyduda kuzey/batı kenar boyunca koyu şerit), duvar değil
const kenarlar = [];
for (const b of a.binalar) for (let i = 0; i < b.p.length; i++) { const [ax, az] = b.p[i], [bx, bz] = b.p[(i + 1) % b.p.length], l = Math.hypot(bx - ax, bz - az); if (l > 1.5) kenarlar.push({ ax, az, tx: (bx - ax) / l, tz: (bz - az) / l, l }); }
const golgeMi = ([[ax, az], [bx, bz]]) => {
  const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
  for (const k of kenarlar) {
    if (Math.abs(tx * k.tx + tz * k.tz) < Math.cos((12 * Math.PI) / 180)) continue;
    const mx = (ax + bx) / 2 - k.ax, mz = (az + bz) / 2 - k.az, dik = Math.abs(mx * -k.tz + mz * k.tx); if (dik > 2.0) continue;
    const s0 = (ax - k.ax) * k.tx + (az - k.az) * k.tz, s1 = (bx - k.ax) * k.tx + (bz - k.az) * k.tz;
    const ortak = Math.max(0, Math.min(Math.max(s0, s1), k.l + 0.5) - Math.max(Math.min(s0, s1), -0.5));
    if (ortak > l * 0.5) return true;
  }
  return false;
};
// yalnız yerleşim içi (bir binaya 30 m'den yakın): açık arazideki koyu çizgiler çoğu zaman sel yarığı, ark ya da tarla kenarıdır
const merkezler = a.binalar.map((b) => [b.p.reduce((t, q) => t + q[0], 0) / b.p.length, b.p.reduce((t, q) => t + q[1], 0) / b.p.length]);
const yakinMi = ([[ax, az], [bx, bz]]) => { const mx = (ax + bx) / 2, mz = (az + bz) / 2; return merkezler.some(([x, z]) => Math.abs(x - mx) < 30 && Math.abs(z - mz) < 30 && Math.hypot(x - mx, z - mz) < 30); };
const disari = parcalar.length; parcalar.splice(0, parcalar.length, ...parcalar.filter(yakinMi)); console.log(`yerleşim dışı: ${disari - parcalar.length}`);
const once = parcalar.length;
parcalar.splice(0, parcalar.length, ...parcalar.filter((d) => !golgeMi(d)));
console.log(`bina gölgesi sayılan: ${once - parcalar.length}`);
// aynı doğrultudaki parçaları birleştir (açı ≤ 8°, eksenden ≤ 0,6 m, uç boşluğu ≤ 3 m): duvar gölgesi kapı, ağaç ya da
// yığın yüzünden kesik görünür
for (let degisti = true; degisti; ) {
  degisti = false;
  for (let i = 0; i < parcalar.length && !degisti; i++) for (let j = i + 1; j < parcalar.length && !degisti; j++) {
    const [[ax, az], [bx, bz]] = parcalar[i], [[cx, cz], [dx, dz]] = parcalar[j];
    const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l, l2 = Math.hypot(dx - cx, dz - cz);
    if (Math.abs(tx * (dx - cx) / l2 + tz * (dz - cz) / l2) < Math.cos((8 * Math.PI) / 180)) continue;
    const dik = (x, z) => Math.abs((x - ax) * -tz + (z - az) * tx); if (dik(cx, cz) > 0.6 || dik(dx, dz) > 0.6) continue;
    const s = (x, z) => (x - ax) * tx + (z - az) * tz, sc = s(cx, cz), sd = s(dx, dz);
    const bosluk = Math.max(Math.min(sc, sd) - l, -Math.max(sc, sd), 0); if (bosluk > 3) continue;
    const s0 = Math.min(0, sc, sd), s1 = Math.max(l, sc, sd);
    parcalar[i] = [[ax + tx * s0, az + tz * s0], [ax + tx * s1, az + tz * s1]]; parcalar.splice(j, 1); degisti = true;
  }
}
// birleştirmeden sonra kısa kalanlar (< 8 m) oyunda dağınık taş parçası gibi durur: yalnız uzun, güvenilir duvarlar kalır
const UZUN = +(deger('--enaz') ?? 8);
parcalar.splice(0, parcalar.length, ...parcalar.filter(([[ax, az], [bx, bz]]) => Math.hypot(bx - ax, bz - az) >= UZUN));
const yuv = (v) => Math.round(v * 10) / 10;
const duvarlar = parcalar.map((d) => d.map(([x, z]) => [yuv(x), yuv(z)]));
let top = 0; for (const [[ax, az], [bx, bz]] of duvarlar) top += Math.hypot(bx - ax, bz - az);
console.log(`${a.ad}: ${duvarlar.length} duvar parçası, toplam ${Math.round(top)} m`);
// görsel denetim
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${M.W}" height="${M.H}">`;
const yolS = (p, z) => p.map(([x, zz], i) => { const [u, v] = M.px(x, zz); return (i ? 'L' : 'M') + u.toFixed(1) + ' ' + v.toFixed(1); }).join('') + (z ? 'Z' : '');
for (const b of a.binalar) svg += `<path d="${yolS(b.p, 1)}" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="1"/>`;
for (const d of duvarlar) svg += `<path d="${yolS(d)}" fill="none" stroke="#ffe600" stroke-width="2"/>`;
svg += '</svg>';
const CIK = path.join(KOK, 'ciktilar/koy-uydu', a.ad); fs.mkdirSync(CIK, { recursive: true });
await sharp(M.veri, { raw: { width: M.W, height: M.H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(path.join(CIK, 'duvar.png'));
if (!arg.includes('--kuru')) { a.duvarlar = duvarlar; fs.writeFileSync(DOSYA, JSON.stringify(a)); console.log('yazıldı → ' + DOSYA); }
