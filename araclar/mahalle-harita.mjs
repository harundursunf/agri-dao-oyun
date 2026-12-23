// Mahalle sınırları haritası: ciktilar/referans/mahalle/sinirlar/sinirlar.md (Gemini, Google Haritalar çokgenleri) →
// ornek/veri/mahalle/sinirlar.json (oyun koordinatı) ve uydu üstünde genel görüntü ciktilar/mahalle/mahalleler.png.
// Uydurma çokgen değil: her köşe kaynaktaki (enlem, boylam) listesinden. Tapu sınırları (Sarıgül, Uluyol, Koçkıran) ayrıca var. Yeniden koşulursa Abdigör sınırı eskiye döner: mahalle-el/abdigor.mjs SINIR.
// Kullanım: node araclar/mahalle-harita.mjs
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik, xz } from './uydu-ortak.mjs';

const md = fs.readFileSync(path.join(KOK, 'ciktilar/referans/mahalle/sinirlar/sinirlar.md'), 'utf8').split('\n');
const sinirlar = []; let baslik = null;
for (let i = 0; i < md.length; i++) {
  const b = md[i].match(/^#{3,4}\s+(.+)$/); if (b) { const h = b[1]; baslik = /^4A\)/.test(h) ? 'İshakpaşa (G. Haritalar)' : /^4B\)/.test(h) ? 'İshakpaşa (resmî adres)' : h.replace(/\(.*$/, '').replace(/`/g, '').replace(/^\d+\.\s*/, '').trim(); continue; }
  if (md[i].trim() === '```json' && baslik) {
    let j = i + 1, t = ''; while (j < md.length && md[j].trim() !== '```') t += md[j++] + '\n';
    try { const k = JSON.parse(t); if (Array.isArray(k) && k.length >= 3) sinirlar.push({ ad: baslik, p: k.flatMap(([la, lo]) => xz(la, lo).map((v) => Math.round(v))) }); } catch {}
    i = j;
  }
}
fs.writeFileSync(path.join(KOK, 'ornek/veri/mahalle/sinirlar.json'), JSON.stringify({ kaynak: 'Google Haritalar mahalle sınırları (Gemini, 2026-12-18); Hasankeyf ve İshakpaşa 4B resmî adres kayıtlarından', sinirlar }, null, 1));
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const s of sinirlar) for (let i = 0; i < s.p.length; i += 2) { x0 = Math.min(x0, s.p[i]); x1 = Math.max(x1, s.p[i]); z0 = Math.min(z0, s.p[i + 1]); z1 = Math.max(z1, s.p[i + 1]); }
// kasaba yakını: çok büyük kır mahallelerini (Koçkıran, Sarıgül) kırp
x0 = Math.max(x0, -8500); x1 = Math.min(x1, -1500); z0 = Math.max(z0, -7000); z1 = Math.min(z1, -500);
const M = await mozaik(x0, z0, x1, z1, { Z: 16 });
const RENK = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ff9100', '#b2ff59', '#18ffff', '#ff4081', '#ffff00', '#7c4dff', '#64ffda', '#ffab40', '#eeff41', '#ea80fc'];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${M.W}" height="${M.H}">`;
sinirlar.forEach((s, k) => {
  let d = '', cx = 0, cz = 0; for (let i = 0; i < s.p.length; i += 2) { const [a, b] = M.px(s.p[i], s.p[i + 1]); d += (i ? 'L' : 'M') + a.toFixed(1) + ' ' + b.toFixed(1); cx += s.p[i]; cz += s.p[i + 1]; }
  const [tx, ty] = M.px(cx / (s.p.length / 2), cz / (s.p.length / 2)), c = RENK[k % RENK.length], kesik = /4A/.test(s.ad) ? ' stroke-dasharray="8 6"' : '';
  svg += `<path d="${d}Z" fill="${c}" fill-opacity="0.12" stroke="${c}" stroke-width="6"${kesik}/><text x="${tx}" y="${ty}" font-size="64" font-family="Arial" font-weight="bold" fill="${c}" stroke="#000" stroke-width="3" text-anchor="middle">${s.ad}</text>`;
});
const [ax, ay] = M.px(-4024, -2993); svg += `<circle cx="${ax}" cy="${ay}" r="18" fill="#fff" stroke="#000" stroke-width="4"/><text x="${ax + 26}" y="${ay + 18}" font-size="52" font-family="Arial" fill="#fff" stroke="#000" stroke-width="0.8">AVM</text>`;
svg += '</svg>';
const cik = path.join(KOK, 'ciktilar/mahalle/mahalleler.png');
await sharp(await sharp(M.veri, { raw: { width: M.W, height: M.H, channels: 3 } }).png().toBuffer()).composite([{ input: Buffer.from(svg) }]).toFile(cik);
console.log(`${sinirlar.length} çokgen (${sinirlar.map((s) => s.ad).join(', ')}) → ${cik} ${M.W}×${M.H}`);
