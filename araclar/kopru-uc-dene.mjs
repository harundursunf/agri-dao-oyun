// node --import ./araclar/ilce-uc.mjs araclar/kopru-uc-dene.mjs — köprülerin iki ucunda araba basamak atlıyor mu: köprünün ortasından yola doğru 0,25 m adımla gidilir, bir adımda 0,2 m'den çok değişen uç yazılır; tablası toprağın altında kalan köprü de. Dört ilçe, tarayıcısız, saniyeler. Ham veriyi okur: yapı modüllerinin yüklerken değiştirdiği köprüyü (ör. havalimani.js) eski hâliyle gösterebilir.
import fs from 'node:fs'; import path from 'node:path'; import { Izgara, Zemin, yollarOlustur, yolDizini } from '../ornek/sahne.js';
const V0 = path.join(import.meta.dirname, '../ornek/veri');
for (const ilce of ['', 'merkez', 'taslicay', 'diyadin']) {
  const V = path.join(V0, ilce), oku = (f) => JSON.parse(fs.readFileSync(path.join(V, f))), ham = (f) => { const q = fs.readFileSync(path.join(V, f)); return new Float32Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)); };
  const M = oku('meta.json'), S = oku('sehir.json'), z = new Zemin(new Izgara(M.yakin, ham('yakin.bin')), new Izgara(M.uzak, ham('uzak.bin'))); yollarOlustur(S.yollar, [], z);
  const yd = yolDizini(S.yollar), PAY = 0.45, Y = (x, zz) => z.kopruY(x, zz) ?? z.yolYuzey.y(x, zz) ?? z.y(x, zz) + (yd.uzerinde(x, zz) ? PAY : 0); let uc = 0; const L = [];
  for (const k of z.kopruler) for (const son of [0, 1]) { if (z.kopruEkli(k, son)) continue; uc++; const n = k.n.length, e = son ? k.n[n - 1] : k.n[0], i = son ? k.n[n - 2] : k.n[1], l = Math.hypot(e.x - i.x, e.z - i.z), ux = (e.x - i.x) / l, uz = (e.z - i.z) / l; let en = 0, yer = 0, o = Y(e.x - ux * 2, e.z - uz * 2);
    for (let s = -1.75; s < k.yg + 2; s += 0.25) { const x = e.x + ux * s, zz = e.z + uz * s; if (s > 0.5 && yd.mesafe(x, zz) > 0) break; const y = Y(x, zz); if (Math.abs(y - o) > en) { en = Math.abs(y - o); yer = s; } o = y; } if (en > 0.2) L.push([en, `${Math.round(e.x)},${Math.round(e.z)} ${en.toFixed(2)} m (uçtan ${yer} m)`]); }
  const G = []; for (const k of z.kopruler) { let en = 0, yer = null; for (const q of k.n) { const f = z.y(q.x, q.z) - q.y; if (f > en) { en = f; yer = q; } } if (en > 0.3) G.push([en, `${Math.round(yer.x)},${Math.round(yer.z)} ${en.toFixed(1)} m`]); }
  if (G.length) console.log(`  ${ilce || 'dogubayazit'}: toprağın altında kalan köprü ${G.length} · ${G.sort((a, b) => b[0] - a[0]).slice(0, 12).map((q) => q[1]).join(' · ')}`);
  console.log(`${ilce || 'dogubayazit'}: ${z.kopruler.length} köprü, ${uc} uç, basamaklı ${L.length} · ${L.sort((a, b) => b[0] - a[0]).slice(0, 8).map((q) => q[1]).join(' · ')}`);
}
