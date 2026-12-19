// Senaryo önizlemesi: oyundan çekilen sahne karelerinin üstüne ekran yazılarını basar, hepsini tek sayfada gösterir.
// Kullanım: node tanitim/video/senaryo-kareler.mjs <kareler klasörü>   (araclar/tanitim-cek.mjs --kareler çıktısı)
// Çıktı: tanitim/video/cikti/senaryo.png (hepsi bir arada) ve senaryo-<sahne>.png (tek tek, 540x960)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const KAYNAK = path.resolve(process.argv[2] ?? '');
fs.mkdirSync(CIKTI, { recursive: true });

// zaman · sahne · anlatıcı · ekran yazısı (büyük: açılış kancası, küçük: yer adı)
export const SENARYO = [
  { id: 'plaka', zaman: '0–2,2', ses: 'Ağrı için…', buyuk: 'AĞRI İÇİN<br>BİR OYUN YAPTIK' },
  { id: 'saray', zaman: '2,2–4,8', ses: '…bir oyun yaptık.', buyuk: 'AĞRI İÇİN<br>BİR OYUN YAPTIK' },
  { id: 'sehir', zaman: '4,8–7', ses: 'Evet… çok uğraştık.' },
  { id: 'cadde', zaman: '7–10,5', ses: "Doğubayazıt'tan başladık: caddeleri, sokakları…", kucuk: 'Doğubayazıt' },
  { id: 'd100', zaman: '10,5–13,5', ses: 'Gürbulak yolu…', kucuk: 'D100 · Gürbulak yolu' },
  { id: 'koy', zaman: '13,5–17,5', ses: '…köyleri, toprak yolları.', kucuk: 'Dostali köyü' },
  { id: 'koyUst', zaman: '17,5–19,5', ses: 'Hepsi gerçek haritadan.', kucuk: '84 köy · gerçek harita' },
  { id: 'gece', zaman: '19,5–22,5', ses: 'İster şehirde gaza bas, ister köye çık.' },
];

const yaziTipi = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf').toString('base64');
const veri = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
const CSS = `@font-face{font-family:Y;src:url(data:font/ttf;base64,${yaziTipi}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
*{box-sizing:border-box}body{margin:0;font-family:Y;font-stretch:75%}
.kare{position:relative;width:540px;height:960px;overflow:hidden;background:#111}
.kare img{width:100%;height:100%;display:block;object-fit:cover}
.buyuk{position:absolute;left:0;right:0;top:250px;text-align:center;color:#fff;font-weight:700;font-size:58px;line-height:1.02;letter-spacing:.01em;
  text-shadow:0 3px 0 rgba(0,0,0,.55),0 0 28px rgba(0,0,0,.65)}
.buyuk span{color:#f5b041}
.kucuk{position:absolute;left:28px;top:150px;color:#fff;font-weight:600;font-size:26px;letter-spacing:.04em;padding:6px 14px 6px 12px;
  background:rgba(10,12,20,.55);border-left:5px solid #f5b041;border-radius:2px}
.alt{position:absolute;left:30px;right:30px;bottom:230px;text-align:center;color:#fff;font-weight:600;font-size:30px;line-height:1.2;
  text-shadow:0 2px 10px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.9)}`;
const kare = (s) => {
  const f = path.join(KAYNAK, `${s.id}.png`);
  return `<div class="kare">${fs.existsSync(f) ? `<img src="${veri(f)}">` : '<div style="color:#888;padding:40px">çekilemedi</div>'}
    ${s.kucuk ? `<div class="kucuk">${s.kucuk}</div>` : ''}${s.buyuk ? `<div class="buyuk">${s.buyuk.replace('AĞRI', '<span>AĞRI</span>')}</div>` : ''}
    ${s.buyuk ? '' : `<div class="alt">${s.ses}</div>`}</div>`;
};
const bas = (ad, w, h, govde) => {
  const html = path.join(CIKTI, `${ad}.html`), png = path.join(CIKTI, `${ad}.png`);
  fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body style="width:${w}px;height:${h}px">${govde}</body></html>`);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`,
    '--virtual-time-budget=2000', `--screenshot=${png}`, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(html);
};

const VAR = SENARYO.filter((s) => fs.existsSync(path.join(KAYNAK, `${s.id}.png`))); // çekilemeyen sahne sayfaya konmaz
for (const s of VAR) bas(`senaryo-${s.id}`, 540, 960, kare(s));
// hepsi bir arada: 4 sütun, her karenin altında zaman ve sahne
const hucre = (s, i) => `<div style="width:270px"><div style="transform:scale(.5);transform-origin:0 0;width:540px;height:960px">${kare(s)}</div>
  <div style="margin-top:-480px;height:480px"></div><div style="font:600 15px system-ui;color:#ddd;padding:6px 2px">${i + 1}. ${s.zaman} sn · ${s.id}</div></div>`;
bas('senaryo', 4 * 270 + 5 * 14, 2 * 512 + 3 * 14, `<div style="background:#16181d;padding:14px;display:grid;grid-template-columns:repeat(4,270px);gap:14px">${VAR.map(hucre).join('')}</div>`);
console.log('✓', path.join(CIKTI, 'senaryo.png'));
