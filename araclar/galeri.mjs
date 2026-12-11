// Ayrı koşulardan inen üslup görüntülerini (ciktilar/uzak/<koşu>/stiller/*.png) tek galeride toplar.
// Kullanım: node araclar/galeri.mjs [koşu_id ...]   (id verilmezse ciktilar/uzak altındaki hepsi; yenisi eskisini ezer)
// Çıktı: ciktilar/galeri/index.html
import fs from 'node:fs';
import path from 'node:path';
import { STILLER } from '../ornek/stiller/index.js';

const KOK = path.join(import.meta.dirname, '..'), UZAK = path.join(KOK, 'ciktilar', 'uzak'), HEDEF = path.join(KOK, 'ciktilar', 'galeri');
const kosular = process.argv.slice(2).length ? process.argv.slice(2) : (fs.existsSync(UZAK) ? fs.readdirSync(UZAK).sort() : []);
fs.mkdirSync(HEDEF, { recursive: true });
const rapor = {};
for (const k of kosular) {
  const d = path.join(UZAK, k, 'stiller');
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) if (f.endsWith('.png')) fs.copyFileSync(path.join(d, f), path.join(HEDEF, f));
  const r = path.join(d, 'rapor.json');
  if (fs.existsSync(r)) for (const x of JSON.parse(fs.readFileSync(r, 'utf8'))) rapor[x.dosya] = x;
}
const GORUS = [['carsi', 'Yaya çarşısı'], ['mahalle', 'Mahalle sokağı'], ['sokak', 'Ana yol'], ['araba', 'Araba'], ['yol', 'Saray yolu'], ['saray', 'Saray manzarası']];
const var_ = (f) => fs.existsSync(path.join(HEDEF, f));
const bolumler = STILLER.map((s, i) => {
  const resimler = GORUS.map(([g, ad]) => {
    const f = `${s.kod}-${g}.png`, x = rapor[f], uyari = x?.gunluk?.filter((m) => /error|pageerror|zaman/.test(m)).length;
    return var_(f) ? `<figure><a href="${f}"><img src="${f}" loading="lazy"></a><figcaption>${ad}${uyari ? ` · <b>${uyari} hata</b>` : ''}</figcaption></figure>` : `<figure class="yok"><div>çekilemedi</div><figcaption>${ad}</figcaption></figure>`;
  }).join('');
  return `<section><h2><span>${i + 1}</span> ${s.ad}</h2><p>${s.aciklama}</p><div class="sira">${resimler}</div></section>`;
}).join('\n');
fs.writeFileSync(path.join(HEDEF, 'index.html'), `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Üslup seçimi · Doğubayazıt</title>
<style>body{margin:0;padding:24px;background:#efe6d2;color:#2b211a;font:15px/1.4 system-ui,sans-serif}h1{margin:0 0 4px}
section{margin:28px 0}h2{margin:0 0 2px;font-size:20px}h2 span{display:inline-block;background:#9b2d20;color:#fff;border-radius:4px;padding:0 9px;margin-right:6px}
p{margin:0 0 10px;opacity:.8}.sira{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0}
img{width:100%;display:block;border-radius:4px;border:2px solid #2b211a}figcaption{font-size:13px;opacity:.75;margin-top:3px}
.yok div{aspect-ratio:16/9;display:grid;place-items:center;border:2px dashed #2b211a55;border-radius:4px;opacity:.6}</style>
<h1>Üslup seçimi</h1><p>Aynı yer, aynı veri; yalnız çizim üslubu farklı. Hepsi kodla çiziliyor. Resme tıklayınca tam boy açılır. Beğendiğinin numarasını söylemen yeterli.</p>
${bolumler}</html>`);
console.log(`galeri: ${path.join(HEDEF, 'index.html')} (${fs.readdirSync(HEDEF).filter((f) => f.endsWith('.png')).length} görüntü)`);
