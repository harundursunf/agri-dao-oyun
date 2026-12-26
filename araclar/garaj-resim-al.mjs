// Garaj şeridindeki küçük araç resimlerini telefonda (ya da ?mobil açık bir sayfada) oyunun kendisine çizdirip ornek/varlik/garaj/<tür>.webp olarak yazar.
// Araç eklenince ya da bir aracın görünüşü değişince koşulur: oyun telefonda açık ve oyuna girilmişken
//   PAKET=com.agridaoyun.canli node araclar/garaj-resim-al.mjs [tür …]      tür verilmezse hepsi (~20 sn). Bağlantı: telefon-olc.mjs
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const D = path.join(import.meta.dirname, '../ornek/varlik/garaj'), ister = process.argv.slice(2); fs.mkdirSync(D, { recursive: true });
const js = (s) => { const r = spawnSync(process.execPath, [path.join(import.meta.dirname, 'telefon-olc.mjs'), 'js', s], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 90000 }); return JSON.parse(r.stdout); };
const R = js(`(async () => { const G = window.__garaj.garaj; if (G.acikMi()) G.kapat(); G.resimCizdir?.(); G.ac(); const n = () => document.querySelectorAll('.ag-g-kart img.var').length, top = document.querySelectorAll('.ag-g-kart').length, t0 = performance.now();
  while ((n() < top || [...document.querySelectorAll('.ag-g-kart img')].some((i) => !/^data:/.test(i.src))) && performance.now() - t0 < 60000) await new Promise((c) => setTimeout(c, 200)); const s = {};
  for (const k of document.querySelectorAll('.ag-g-kart')) { const i = k.querySelector('img'); if (!/^data:/.test(i.src)) continue; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); s[k.dataset.tur] = c.toDataURL('image/webp', 0.92); } G.kapat(); return s; })()`);
let n = 0, b = 0; for (const [t, u] of Object.entries(R)) { if (ister.length && !ister.includes(t)) continue; if (!u.startsWith('data:image/webp')) throw new Error('webp yazılamadı: ' + t); const v = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(D, t + '.webp'), v); n++; b += v.length; }
console.log(`${n} resim, ${(b / 1024).toFixed(0)} KB → ornek/varlik/garaj`); process.exitCode = n ? 0 : 1;
