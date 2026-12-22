// uydu + oyundaki yollar (numara, köşeler) + bina zeminleri: node araclar/cadde-ust.mjs <parça> <çıktı> [u0,v0,u1,v1] [ölçek]
import fs from 'node:fs';
const KOK = import.meta.dirname + '/..';
const { sharp, donukGoruntu } = await import('./uydu-ortak.mjs');
const M = await import('../ornek/mahalle.js');
const oku = (f) => JSON.parse(fs.readFileSync(KOK + '/ornek/veri/' + f, 'utf8')), m = oku('mahalle/agri-caddesi.json');
const [pid, cik, kk = '-116,-60,116,60', S = '8'] = process.argv.slice(2), P = m.parcalar.find((q) => q.id === pid), K = kk.split(',').map(Number);
const sehir = oku('sehir.json'); M.yollariDuzelt(sehir, [oku('mahalle/ciftepinar.json'), m, oku('mahalle/yollar.json')]);
const { goruntu, W, H, D, pik } = await donukGoruntu(P.merkez[0], P.merkez[1], P.aci, K, +S);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`; const y = (a, b, t, r = '#fff', f = 13) => `<text x="${a}" y="${b}" font-size="${f}" fill="${r}" font-family="Arial" font-weight="bold" stroke="#000" stroke-width="0.6">${t}</text>`;
for (let g = Math.ceil(K[0] / 10) * 10; g <= K[2]; g += 10) { const [a] = pik(g, 0); svg += `<line x1="${a}" y1="0" x2="${a}" y2="${H}" stroke="#ff0" stroke-opacity="0.22"/>` + y(a + 2, 12, g); }
for (let g = Math.ceil(K[1] / 10) * 10; g <= K[3]; g += 10) { const [, b] = pik(0, g); svg += `<line x1="0" y1="${b}" x2="${W}" y2="${b}" stroke="#ff0" stroke-opacity="0.22"/>` + y(2, b - 2, g); }
for (const b of P.binalar) { const p = M.binaZemini(m, P, b, D); let d = ''; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + pik(...D.yerel(p[i], p[i + 1])).join(','); svg += `<path d="${d}Z" fill="none" stroke="#fff" stroke-width="1.5"/>`; }
sehir.yollar.forEach((r, n) => { let d = '', ic = []; for (let i = 0; i < r.p.length; i += 2) { const [u, v] = D.yerel(r.p[i], r.p[i + 1]), q = pik(u, v); d += (i ? 'L' : 'M') + q.join(','); if (u > K[0] && u < K[2] && v > K[1] && v < K[3]) ic.push([i / 2, u, v, q]); }
  if (!ic.length || r.ty && 0) return; svg += `<path d="${d}" fill="none" stroke="${r.ty ? '#0ff' : '#f0f'}" stroke-opacity="${r.ty ? 0.25 : 0.33}" stroke-width="${r.g * S}"/><path d="${d}" fill="none" stroke="${r.ty ? '#0ff' : '#f0f'}" stroke-width="2"/>`;
  if (!r.ty) { for (const [k, , , q] of ic) svg += `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="#0f0"/>` + y(q[0] + 4, q[1] + 14, n + '.' + k, '#8f8', 12); console.log(n, r.ad || r.s, 'g' + r.g, r.p.length / 2 + ' köşe:', ic.map(([k, u, v]) => `${k}(${u.toFixed(1)},${v.toFixed(1)})`).join(' ')); } });
await sharp(await sharp(goruntu).gamma(1, 1.5).toBuffer()).composite([{ input: Buffer.from(svg + '</svg>') }]).jpeg({ quality: 86 }).toFile(cik); console.log(W, H);
