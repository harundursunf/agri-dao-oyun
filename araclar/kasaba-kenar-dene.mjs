// node araclar/kasaba-kenar-dene.mjs — kasaba haritası ve ek arazilerin (Ağrı Dağı, Tendürek…) kenar kuşağında yapay basamak var mı, kaba arazi üste çıkıyor mu. Dört ilçe, tarayıcısız, saniyeler.
// ornek/sahne.js'teki "Sınır kuşağı" kodunun kendisi koşturulur.
import fs from 'node:fs'; import path from 'node:path'; import { Izgara } from '../ornek/sahne.js';
const KOK = path.join(import.meta.dirname, '../ornek'), s = fs.readFileSync(process.argv[2] ?? path.join(KOK, 'sahne.js'), 'utf8').replaceAll('\r\n', '\n'), a = s.indexOf('    const KUSAK = 2 * uzak.dx;'), b = s.indexOf('  // Tendürek (28 km ötede)'); if (a < 0 || b < a) throw new Error('kuşak kodu bulunamadı');
const kos = new Function('uzak', 'yakin', 'ekIzgaralar', s.slice(a, s.lastIndexOf('  }', b)));
for (const ilce of ['', 'merkez/', 'taslicay/', 'diyadin/']) {
  const V = path.join(KOK, 'veri', ilce), M = JSON.parse(fs.readFileSync(path.join(V, 'meta.json'))), oku = (f) => { const q = fs.readFileSync(path.join(V, f)); return new Float32Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)); };
  const uzak = new Izgara(M.uzak, oku('uzak.bin')), L = [['yakin', M.yakin], ...Object.entries(M.ekler ?? {})].filter(([ad]) => fs.existsSync(path.join(V, ad + '.bin'))).map(([ad, q]) => Object.assign(new Izgara(q, oku(ad + '.bin')), { ad })), ham = L.map((q) => q.h.slice()); kos(uzak, L[0], L.slice(1));
  L.forEach((iz, t) => { const { nx, nz, h, x0, z0, dx, dz } = iz, H = ham[t], D = uzak.dx; let n = 0, en = 0, yer = '', alt = 0, altEn = 0;
    for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) { const k = j * nx + i; for (const m of [k - 1, k - nx]) { const e = Math.abs(h[k] - h[m]) - Math.abs(H[k] - H[m]); if (e > 6) n++; if (e > en) { en = e; yer = `${Math.round(x0 + i * dx)},${Math.round(z0 + j * dz)}`; } }
      const x = x0 + i * dx, z = z0 + j * dz, g = uzak.yukseklik(x, z) - iz.inis(x, z) - h[k]; if (g > 0.05) { alt++; altEn = Math.max(altEn, g); } }
    console.log(`${ilce || 'dogubayazit/'} ${iz.ad}: eklenen basamak >6 m ${n}, en çok ${en.toFixed(1)} m (${yer}) · kaba arazinin altında ${alt} köşe (en çok ${altEn.toFixed(1)} m)`); });
}
