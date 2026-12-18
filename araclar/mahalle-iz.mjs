// Mahalle çizimi için döndürülmüş uydu görünümü (caddeye hizalı) ve çizim denetimi.
// Kullanım: node araclar/mahalle-iz.mjs <mahalle> <parça-id> [--eski] [--yol] [--parsel] [--ham] [--olcek 8] [--pay 8] [--kutu u0,v0,u1,v1]
//   ornek/veri/mahalle/<mahalle>.json içindeki parçanın alanını (merkez, açı) çizer:
//   ızgara 5 m'de bir (10 m'de bir yazılı, yerel u/v metre), beyaz = parça alanı, yeşil = çizilmiş binalar (sıra no, kat),
//   --eski: oyundaki eski binalar (kırmızı üretilmiş dolgu, mavi Microsoft, sarı OSM), --ham: çizimleri gösterme,
//   --yol: yol eksenleri (sarı; "yollar" düzeltmesi uygulanmış), genişliği (turuncu şerit), düzeltme öncesi OSM ekseni (kırmızı kesik),
//   düzeltme noktaları (pembe artı), --kutu: alanın yalnız bir bölümü (yakından bakmak için).
//   Öbür parçaların alanları ince mavi çerçeveyle görünür (üst üste binmesin).
// Çıktı: ciktilar/mahalle/<mahalle>/parca-<id>[-eski|-ham].png
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, donukGoruntu } from './uydu-ortak.mjs';
import { xz as enlemdenOyuna } from './uydu-ortak.mjs';
import { binaTabani, binaZemini, yollariDuzelt, alanHalka } from '../ornek/mahalle.js';
import { AVM } from '../ornek/avm.js';

const arg = process.argv.slice(2), bayrak = (b) => arg.includes(b), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const [MAH, PID] = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--olcek', '--pay', '--kutu'].includes(arg[i - 1])));
if (!MAH || !PID) { console.error('kullanım: node araclar/mahalle-iz.mjs <mahalle> <parça-id> [--eski] [--ham] [--olcek 8] [--pay 8] [--kutu u0,v0,u1,v1]'); process.exit(1); }
const dosya = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle', MAH + '.json'), 'utf8'));
const parca = dosya.parcalar.find((p) => p.id === PID);
if (!parca) { console.error('parça yok: ' + PID + ' (var olanlar: ' + dosya.parcalar.map((p) => p.id).join(', ') + ')'); process.exit(1); }
const S = +(deger('--olcek') ?? 8), PAY = +(deger('--pay') ?? 8);
const kutu = deger('--kutu') ? deger('--kutu').split(',').map(Number) : [parca.alan[0] - PAY, parca.alan[1] - PAY, parca.alan[2] + PAY, parca.alan[3] + PAY];
const { goruntu, W, H, D, pik } = await donukGoruntu(parca.merkez[0], parca.merkez[1], parca.aci, kutu, S);

const yol = (uv) => { let d = ''; for (let i = 0; i < uv.length; i += 2) { const [a, b] = pik(uv[i], uv[i + 1]); d += (i ? 'L' : 'M') + a.toFixed(1) + ' ' + b.toFixed(1); } return d + 'Z'; };
const yerele = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push(...D.yerel(p[i], p[i + 1])); return o; };
const gorunur = (uv) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < uv.length; i += 2) { a = Math.min(a, uv[i]); b = Math.max(b, uv[i]); c = Math.min(c, uv[i + 1]); d = Math.max(d, uv[i + 1]); } return b > kutu[0] - 5 && a < kutu[2] + 5 && d > kutu[1] - 5 && c < kutu[3] + 5; }; // sınır kutusu kesişimi (uçları dışarıda kalan yol da çizilir)
const yazi = (x, y, t, renk = '#fff', boy = 13) => `<text x="${x}" y="${y}" font-size="${boy}" fill="${renk}" font-family="Arial" font-weight="bold" stroke="#000" stroke-width="0.7">${t}</text>`;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
for (let g = Math.ceil(kutu[0] / 5) * 5; g <= kutu[2]; g += 5) { const [x] = pik(g, 0); const on = g % 10 === 0; svg += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#fff" stroke-opacity="${on ? 0.45 : 0.2}" stroke-dasharray="3 5"/>` + (on ? yazi(x + 2, 12, g) + yazi(x + 2, H - 3, g) : ''); }
for (let g = Math.ceil(kutu[1] / 5) * 5; g <= kutu[3]; g += 5) { const [, y] = pik(0, g); const on = g % 10 === 0; svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#fff" stroke-opacity="${on ? 0.45 : 0.2}" stroke-dasharray="3 5"/>` + (on ? yazi(2, y - 2, g) + yazi(W - 30, y - 2, g) : ''); }
const sehir = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/sehir.json'), 'utf8'));
const osmYollar = bayrak('--yol') ? sehir.yollar.map((y) => ({ ...y, p: y.p.slice() })) : [];
const yolDosya = path.join(KOK, 'ornek/veri/mahalle/yollar.json');
const yolSonuc = yollariDuzelt(sehir, [dosya, ...(fs.existsSync(yolDosya) ? [JSON.parse(fs.readFileSync(yolDosya, 'utf8'))] : [])]); // "yollar" düzeltmeleri (oyundaki gibi)
for (const y of osmYollar) { const uv = yerele(y.p); if (gorunur(uv)) svg += `<path d="${yol(uv).slice(0, -1)}" fill="none" stroke="#ff5a5a" stroke-width="1" stroke-dasharray="4 3"/>`; } // düzeltme öncesi OSM ekseni
if (bayrak('--yol') || bayrak('--eski')) for (const y of sehir.yollar) { const uv = yerele(y.p); if (!gorunur(uv)) continue; if (bayrak('--yol')) svg += `<path d="${yol(uv).slice(0, -1)}" fill="none" stroke="#ff9a2e" stroke-opacity="0.3" stroke-width="${y.g * S}"/>`; svg += `<path d="${yol(uv).slice(0, -1)}" fill="none" stroke="#ffe14a" stroke-width="1.5"/>`; }
for (const q of dosya.parcalar) if (q !== parca && q.merkez && q.alan && !q.id.startsWith('olc-')) { const uv = yerele(alanHalka(q)); if (gorunur(uv)) svg += `<path d="${yol(uv)}" fill="none" stroke="#5ab4ff" stroke-width="1.5"/>`; }
if (bayrak('--parsel')) { // TKGM parselleri (mahalle-parsel.mjs): gerçek zemin sınırı
  const K = path.join(KOK, 'ciktilar/mahalle/parsel');
  for (const f of fs.existsSync(K) ? fs.readdirSync(K) : []) {
    const g = JSON.parse(fs.readFileSync(path.join(K, f), 'utf8')).geometry, halka = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
    const uv = yerele(halka.flatMap(([lon, lat]) => enlemdenOyuna(lat, lon))); if (gorunur(uv)) svg += `<path d="${yol(uv)}" fill="none" stroke="#00f0ff" stroke-width="2"/>`;
  }
}
if (bayrak('--eski')) {
  for (const b of sehir.binalar) {
    const uv = yerele(b.p); if (!gorunur(uv)) continue;
    const c = b.id[0] === 'u' ? '#ff3b3b' : b.id[0] === 'm' ? '#41a6ff' : '#ffd400';
    svg += `<path d="${yol(uv)}" fill="none" stroke="${c}" stroke-width="1.6"/>`;
  }
}
{ const uv = yerele(AVM.taban.flat()); if (gorunur(uv)) svg += `<path d="${yol(uv)}" fill="#ff4df0" fill-opacity="0.1" stroke="#ff4df0" stroke-width="2" stroke-dasharray="6 4"/>`; } // AVM kendi modülünde (avm.js)
for (const k of dosya.yollar ?? []) if (k.parca === PID || bayrak('--yol')) { const q = dosya.parcalar.find((p) => p.id === k.parca); if (!q) continue; const [x, z] = binaTabani(q, { p: [k.u + (k.du ?? 0), k.v + (k.dv ?? 0)] }); const [u, v] = D.yerel(x, z), [a, b] = pik(u, v); svg += `<path d="M${a - 7} ${b}H${a + 7}M${a} ${b - 7}V${b + 7}" stroke="#ff4df0" stroke-width="2.5"/>`; }
const [a0, b0, a1, b1] = parca.alan;
svg += parca.sinir?.length >= 6 ? `<path d="${yol(parca.sinir)}" fill="none" stroke="#fff" stroke-width="2.5"/><path d="${yol([a0, b0, a1, b0, a1, b1, a0, b1])}" fill="none" stroke="#fff" stroke-opacity="0.4" stroke-dasharray="6 6"/>` : `<path d="${yol([a0, b0, a1, b0, a1, b1, a0, b1])}" fill="none" stroke="#fff" stroke-width="2.5"/>`; // sinir: silme çokgeni
if (!bayrak('--ham')) (parca.binalar ?? []).forEach((b, i) => {
  if (dosya.egiklik) svg += `<path d="${yol(yerele(binaZemini(dosya, parca, b)))}" fill="none" stroke="#b6ffc8" stroke-width="1" stroke-dasharray="3 3"/>`; // zemin tabanı (eğiklik düzeltmesi)
  const uv = yerele(binaTabani(parca, b));
  let mu = 0, mv = 0; for (let k = 0; k < uv.length; k += 2) { mu += uv[k]; mv += uv[k + 1]; } mu /= uv.length / 2; mv /= uv.length / 2;
  const [x, y] = pik(mu, mv);
  svg += `<path d="${yol(uv)}" fill="#3dff6e" fill-opacity="0.12" stroke="#3dff6e" stroke-width="1.8"/>` + yazi(x - 8, y + 4, `${i}${b.kat ? '·' + b.kat : ''}`, '#3dff6e', 12);
});
svg += '</svg>';
const CIK = path.join(KOK, 'ciktilar/mahalle', MAH); fs.mkdirSync(CIK, { recursive: true });
const ad = `parca-${PID}${bayrak('--eski') ? '-eski' : ''}${bayrak('--ham') ? '-ham' : ''}${deger('--kutu') ? '-yakin' : ''}.png`;
await sharp(goruntu).composite([{ input: Buffer.from(svg) }]).toFile(path.join(CIK, ad));
console.log(`${W}×${H} px, ${(parca.binalar ?? []).length} bina → ${path.join(CIK, ad)}`);
