// ROTA AĞRI profil resmi adayları (1080x1080, Instagram/TikTok/YouTube daireye kırpar) ve gerçek boyutlarda karşılaştırma sayfası.
// Kullanım: node tanitim/logo/profil.mjs → cikti/profil-aday-{rozet,yazi,manzara}.png, cikti/profil-karsilastirma.png
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = (p) => 'file:///' + p.replace(/\\/g, '/');
const YAZI_TIPI = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf').toString('base64');

// Ağrı Dağı: solda geniş Büyük Ağrı, sağda sivri Küçük Ağrı (Doğubayazıt'tan görünüşü), kar başlıklı
const dag = (gece, kar) => `
  <path d="M8 84 L24 66 L33 55 L39 47 L44 44.5 L48 45.5 L53 50 L60 57 L64 60 L69 55.5 L72.5 52.5 L76 55.5 L84 64 L94 76 L94 96 L8 96 Z" fill="${gece}"/>
  <path d="M33.5 54.5 L39 47 L44 44.5 L48 45.5 L53 50 L56.5 53.5 L53 52.8 L50 54.6 L47 52.4 L44 55 L41 52.6 L37.5 55.6 Z" fill="${kar}"/>
  <path d="M69.3 55.2 L72.5 52.5 L75.7 55.3 L74 56.4 L72.4 55.2 L70.8 56.6 Z" fill="${kar}"/>`;

// konum iğnesi; içinde gün doğumu gökyüzü ve dağ (iç: 'dag') ya da plaka kodu (iç: '04')
function igne({ ic = 'dag', id = 'i' } = {}) {
  const icerik = ic === 'dag'
    ? `<circle cx="50" cy="49" r="37" fill="url(#${id}gok)"/>
       <circle cx="58.5" cy="50" r="5.5" fill="#fff1c9" filter="url(#${id}bulanik)"/><circle cx="58.5" cy="50" r="3.2" fill="#fff6dc"/>
       <g clip-path="url(#${id}disk)">${dag('#141a33', '#f4f1ea')}</g>`
    : `<circle cx="50" cy="49" r="36" fill="#141a33"/>
       <text x="50" y="62.5" text-anchor="middle" font-family="RotaYazi" font-weight="700" font-size="37" fill="#f4f1ea" style="font-variation-settings:'wght' 700,'wdth' 75;font-stretch:75%">04</text>`;
  return `<svg viewBox="0 0 100 132" class="igne"><defs>
      <linearGradient id="${id}govde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".55" stop-color="#f5b041"/><stop offset="1" stop-color="#e07a34"/></linearGradient>
      <linearGradient id="${id}gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a33"/><stop offset=".45" stop-color="#3b3560"/><stop offset=".72" stop-color="#d9774a"/><stop offset="1" stop-color="#f6b453"/></linearGradient>
      <clipPath id="${id}disk"><circle cx="50" cy="49" r="37"/></clipPath>
      <filter id="${id}bulanik" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.2"/></filter></defs>
    <path d="M50 2 C23 2 2 23 2 50 C2 84 50 130 50 130 C50 130 98 84 98 50 C98 23 77 2 50 2 Z" fill="url(#${id}govde)"/>${icerik}</svg>`;
}
const plaka = `<div class="plaka"><span class="tr"><b>TR</b></span><span class="no">04</span></div>`;
// iğnenin ucundan yayılan sinyal halkaları (logo animasyonundaki gibi, donmuş an)
const halkalar = (y, g) => [1, 1.75, 2.5].map((s, k) => `<i class="halka" style="top:${y}px;width:${g}px;height:${g * 0.3}px;margin-left:${-g / 2}px;margin-top:${-g * 0.15}px;transform:scale(${s});opacity:${0.85 - k * 0.28}"></i>`).join('');

const CSS = `@font-face{font-family:RotaYazi;src:url(data:font/ttf;base64,${YAZI_TIPI}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
html,body{margin:0;width:1080px;height:1080px;overflow:hidden;position:relative;font-family:RotaYazi}
.igne{display:block;width:auto}
.halka{position:absolute;left:50%;border:5px solid #f5b041;border-radius:50%;box-shadow:0 0 14px #f5b041;box-sizing:border-box}
.plaka{display:flex;height:.6em;background:#fff;border:.022em solid #111;border-radius:.07em;overflow:hidden;font-weight:700;font-stretch:75%;font-variation-settings:'wght' 700,'wdth' 75;line-height:1;box-shadow:0 .04em .14em rgba(0,0,0,.55)}
.plaka .tr{width:.19em;background:#1f4fa8;display:flex;align-items:flex-end;justify-content:center;padding-bottom:.05em;box-sizing:border-box}
.plaka .tr b{color:#fff;font-size:.13em;font-weight:600}
.plaka .no{color:#111;font-size:.5em;padding:0 .2em;display:flex;align-items:center}
.ortala{position:absolute;left:0;right:0;display:flex;justify-content:center}`;

const sayfa = (govde, ek = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${ek}</style></head><body>${govde}</body></html>`;

const ADAYLAR = {
  // A: yalnız simge. Küçük boyutta en iyi okunan: gün doğumunda Ağrı Dağı'nı taşıyan konum iğnesi + 04 plaka
  rozet: sayfa(`<div class="arka"></div>
    ${halkalar(812, 210)}
    <div class="ortala" style="top:150px"><div style="height:660px;filter:drop-shadow(0 0 40px rgba(255,180,90,.55)) drop-shadow(0 18px 30px rgba(0,0,0,.5))">${igne({ id: 'a' }).replace('class="igne"', 'class="igne" style="height:660px"')}</div></div>
    <div class="ortala" style="top:868px;font-size:150px">${plaka}</div>`,
    `.arka{position:absolute;inset:0;background:radial-gradient(circle at 50% 74%,#f7b452 0,#e47a3e 14%,#8a4258 32%,#2a2a52 52%,#141a33 72%,#0b0f22 100%)}`),

  // B: iki satır yazı; adı da taşır ama küçükte yazı incelir
  yazi: sayfa(`<div class="arka"></div>
    <svg class="siluet" viewBox="8 40 86 56" preserveAspectRatio="none">${dag('#0d1128', '#c9c3d6')}</svg>
    <div class="kutu"><div class="satir">R<span class="pin">${igne({ id: 'b' })}</span>TA</div><div class="satir">AĞRI</div>
      <div style="font-size:120px;margin-top:22px">${plaka}</div></div>`,
    `.arka{position:absolute;inset:0;background:radial-gradient(circle at 50% 96%,#f7b452 0,#e47a3e 12%,#7b3e5a 30%,#232650 52%,#141a33 70%,#0b0f22 100%)}
     .siluet{position:absolute;left:0;bottom:0;width:1080px;height:250px;opacity:.9}
     .kutu{position:absolute;left:0;right:0;top:96px;display:flex;flex-direction:column;align-items:center}
     .satir{font-weight:700;font-stretch:75%;font-variation-settings:'wght' 700,'wdth' 75;font-size:300px;line-height:.86;letter-spacing:.02em;color:#f4f1ea;display:flex;align-items:flex-start;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}
     .satir+.satir{margin-top:34px;padding-top:60px;background:linear-gradient(180deg,#fff6e2,#f5b041);-webkit-background-clip:text;background-clip:text;color:transparent}
     .pin{display:block;height:.86em;margin:0 .03em}.pin svg{height:100%}`),

  // C: gerçekçi manzara (Gemini afişi), Ağrı Dağı'nın zirvesine düşmüş "04" iğnesi
  manzara: sayfa(`<div class="arka"></div><div class="golge"></div>
    ${halkalar(503, 150)}
    <div style="position:absolute;left:${436 - 113}px;top:${503 - 300}px;height:300px;filter:drop-shadow(0 0 26px rgba(255,190,100,.8)) drop-shadow(0 10px 16px rgba(0,0,0,.55))">${igne({ ic: '04', id: 'c' }).replace('class="igne"', 'class="igne" style="height:300px"')}</div>`,
    `.arka{position:absolute;inset:0;background:url('${url(path.join(DIR, 'kaynak', 'arka-gemini.png'))}') no-repeat;background-size:${2048 * 0.6}px;background-position:${-124 * 0.6}px ${-185 * 0.6}px;filter:contrast(1.08) saturate(1.2)}
     .golge{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,transparent 55%,rgba(5,8,20,.35) 75%)}
     .halka{left:436px}`),
};

function bas(ad, html, w = 1080, h = 1080) {
  const htmlYol = path.join(CIKTI, `${ad}.html`), png = path.join(CIKTI, `${ad}.png`);
  fs.writeFileSync(htmlYol, html);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`,
    '--allow-file-access-from-files', '--virtual-time-budget=2000', `--screenshot=${png}`, url(htmlYol)], { stdio: 'ignore' });
  fs.rmSync(htmlYol);
  console.log('✓', path.relative(process.cwd(), png));
  return png;
}

const pngler = Object.entries(ADAYLAR).map(([ad, html]) => [ad, bas(`profil-aday-${ad}`, html)]);
pngler.push(['cizgi (şimdiki)', path.join(CIKTI, 'profil-cizgi.png')]);

// karşılaştırma: profil sayfası (~150 px), akış (~40 px), yorum (~32 px); açık ve koyu temada
const satir = ([ad, png], k) => `<div class="satir"><div class="etiket">${String.fromCharCode(65 + k)}<small>${ad}</small></div>
  ${[[330, '#fff'], [150, '#fff'], [40, '#fff'], [32, '#fff'], [150, '#000'], [40, '#000'], [32, '#000']].map(([b, z]) =>
    `<div class="hucre${b > 300 ? ' buyuk' : ''}" style="background:${z}"><img src="${url(png)}" style="width:${b}px;height:${b}px"></div>`).join('')}</div>`;
bas('profil-karsilastirma', `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:RotaYazi;src:url(data:font/ttf;base64,${YAZI_TIPI}) format('truetype');font-weight:300 700}
  html,body{margin:0;width:1500px;background:#e9e9ee;font-family:RotaYazi}
  .satir{display:flex;align-items:center;gap:10px;padding:10px 16px}
  .etiket{width:110px;font-size:60px;font-weight:700;color:#141a33;display:flex;flex-direction:column}.etiket small{font-size:17px;font-weight:400}
  .hucre{display:flex;align-items:center;justify-content:center;width:150px;height:150px;border-radius:8px}
  .hucre.buyuk{width:340px;height:340px}
  img{border-radius:50%;display:block}
</style></head><body>${pngler.map(satir).join('')}</body></html>`, 1500, 4 * 360 + 20);
