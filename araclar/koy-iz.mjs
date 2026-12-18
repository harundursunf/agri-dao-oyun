// Köy ayrıntı dosyasını uydudan çizmek için görünüm: kutunun uydu görüntüsü (büyütülmüş), 10 m ızgara ve oyun koordinatları,
// dosyadaki binalar (sıra numarasıyla), duvarlar, ağaçlar, yığınlar, çeşme/cami/okul.
// Kullanım: node araclar/koy-iz.mjs <dosya-adı> <x> <z> [boy=140] [--s 7] [--ham] [--kaynak bing|esri] [--ad cikti-adi]
//   x, z: kutunun merkezi (oyun koordinatı). --ham: çizimsiz yalnız uydu + ızgara. Çıktı: ciktilar/koy-uydu/iz/<dosya>-<ad>.png
//   Renkler: beyaz = Microsoft tabanı (k:'m'), yeşil = uydudan çizilmiş (k:'c'), kırmızı numara = bina sırası,
//   sarı çizgi = duvar, koyu yeşil daire = ağaç, mavi daire = yığın, camgöbeği = çeşme, turuncu = cami, mor = okul.
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const duz = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--') && arg[i - 1] !== '--ham'));
const [AD, XS, ZS, BS = '140'] = duz;
const CX = +XS, CZ = +ZS, B = +BS, S = +(deger('--s') ?? 7), HAM = arg.includes('--ham'), G = +(deger('--izgara') ?? 10);
const a = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koy', AD + '.json'), 'utf8'));
const x0 = CX - B / 2, z0 = CZ - B / 2, x1 = CX + B / 2, z1 = CZ + B / 2;
const M = await mozaik(x0 - 5, z0 - 5, x1 + 5, z1 + 5, { kaynak: deger('--kaynak') ?? 'bing' });
// düz (kuzey yukarı) yeniden örnekleme: piksel (i, j) → oyun (x0 + i/S, z0 + j/S)
const W = Math.round(B * S), H = W, cikti = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const [fu, fv] = M.px(x0 + (i + 0.5) / S, z0 + (j + 0.5) / S);
  const a0 = Math.max(0, Math.min(M.W - 2, Math.floor(fu - 0.5))), b0 = Math.max(0, Math.min(M.H - 2, Math.floor(fv - 0.5)));
  const tu = Math.min(1, Math.max(0, fu - 0.5 - a0)), tv = Math.min(1, Math.max(0, fv - 0.5 - b0));
  for (let c = 0; c < 3; c++) { const p = (q, r) => M.veri[((b0 + r) * M.W + a0 + q) * 3 + c]; cikti[(j * W + i) * 3 + c] = (p(0, 0) * (1 - tu) + p(1, 0) * tu) * (1 - tv) + (p(0, 1) * (1 - tu) + p(1, 1) * tu) * tv; }
}
const P = (x, z) => [((x - x0) * S).toFixed(1), ((z - z0) * S).toFixed(1)];
const yol = (p, kapali) => p.map(([x, z], i) => (i ? 'L' : 'M') + P(x, z).join(' ')).join('') + (kapali ? 'Z' : '');
const icerde = (p, pay = 15) => p.some(([x, z]) => x > x0 - pay && x < x1 + pay && z > z0 - pay && z < z1 + pay);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
for (let g = Math.ceil(x0 / G) * G; g <= x1; g += G) { const [u] = P(g, 0); svg += `<line x1="${u}" y1="0" x2="${u}" y2="${H}" stroke="#fff" stroke-opacity="${g % (5 * G) ? 0.18 : 0.45}"/>`; if (g % (2 * G) === 0) svg += `<text x="${+u + 2}" y="12" font-size="11" fill="#fff" font-family="Arial" stroke="#000" stroke-width="0.4">${g}</text>`; }
for (let g = Math.ceil(z0 / G) * G; g <= z1; g += G) { const [, v] = P(0, g); svg += `<line x1="0" y1="${v}" x2="${W}" y2="${v}" stroke="#fff" stroke-opacity="${g % (5 * G) ? 0.18 : 0.45}"/>`; if (g % (2 * G) === 0) svg += `<text x="2" y="${+v - 2}" font-size="11" fill="#fff" font-family="Arial" stroke="#000" stroke-width="0.4">${g}</text>`; }
if (!HAM) {
  const osm = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.json'), 'utf8')).yollar;
  for (const y of osm) if (icerde(y.n) && !(a.osmYolSil ?? []).some(([x, z]) => Math.abs(y.n[0][0] - x) < 0.05 && Math.abs(y.n[0][1] - z) < 0.05)) { svg += `<path d="${yol(y.n)}" fill="none" stroke="#2ee8ff" stroke-width="1.5" stroke-dasharray="6 4"/>`; const [u, v] = P(...y.n[0]); svg += `<circle cx="${u}" cy="${v}" r="4" fill="#2ee8ff"/>`; }
  for (const y of a.yollar ?? []) if (icerde(y.n)) svg += `<path d="${yol(y.n)}" fill="none" stroke="#ff2bd6" stroke-width="2"/>`;
  for (const d of a.duvarlar ?? []) if (icerde(d)) svg += `<path d="${yol(d)}" fill="none" stroke="#ffe600" stroke-width="2.2"/>`;
  a.binalar.forEach((b, i) => {
    if (!icerde(b.p)) return;
    const c = b.k === 'c' ? '#3dff6e' : '#ffffff';
    svg += `<path d="${yol(b.p, true)}" fill="none" stroke="${c}" stroke-width="1.6" stroke-opacity="0.9"/>`;
    let cx = 0, cz = 0; for (const [x, z] of b.p) { cx += x; cz += z; } const [u, v] = P(cx / b.p.length, cz / b.p.length);
    svg += `<text x="${u}" y="${+v + 4}" font-size="12" font-weight="bold" fill="#ff3030" text-anchor="middle" font-family="Arial" stroke="#000" stroke-width="0.4">${i}</text>`;
  });
  for (const [x, z, r = 3] of a.agaclar ?? []) if (icerde([[x, z]])) { const [u, v] = P(x, z); svg += `<circle cx="${u}" cy="${v}" r="${r * S}" fill="none" stroke="#0f6" stroke-width="1.5"/>`; }
  for (const [x, z, r = 2] of a.yiginlar ?? []) if (icerde([[x, z]])) { const [u, v] = P(x, z); svg += `<circle cx="${u}" cy="${v}" r="${r * S}" fill="none" stroke="#39f" stroke-width="2"/>`; }
  for (const [ad, renk] of [['cesme', '#0ff'], ['cami', '#f90'], ['okul', '#c6f']]) for (const [x, z] of a[ad] ?? []) if (icerde([[x, z]])) { const [u, v] = P(x, z); svg += `<rect x="${u - 6}" y="${v - 6}" width="12" height="12" fill="none" stroke="${renk}" stroke-width="3"/>`; }
}
svg += '</svg>';
const KLAS = path.join(KOK, 'ciktilar/koy-uydu/iz'); fs.mkdirSync(KLAS, { recursive: true });
const dosya = path.join(KLAS, `${AD}-${deger('--ad') ?? `${Math.round(CX)}_${Math.round(CZ)}`}.png`);
await sharp(cikti, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(dosya);
console.log(`${W}×${H} px, ${S} px/m, x ${x0}..${x1}, z ${z0}..${z1} → ${dosya}`);
