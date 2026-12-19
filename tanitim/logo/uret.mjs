// ROTA AĞRI logosu ve profil resmi. Yazı ve plaka kodla çizilir (HTML/SVG), Edge ile PNG'ye basılır.
// Kullanım: node tanitim/logo/uret.mjs → cikti/logo-koyu.png, logo-acik.png, logo-seffaf.png
// Profil resmi ve açılış videoları: animasyon.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync(CIKTI, { recursive: true });

const RENK = { gece: '#141a33', turuncu: '#e8733f', amber: '#f5b041', kar: '#f4f1ea', plakaMavi: '#1f4fa8' };

// "O" harfi: içinde dağ olan konum iğnesi
const igne = (renk, ic) => `<svg class="igne" viewBox="0 0 100 132"><path d="M50 2 C23 2 2 23 2 50 C2 84 50 130 50 130 C50 130 98 84 98 50 C98 23 77 2 50 2 Z" fill="${renk}"/>
  <path d="M22 66 L42 40 L50 50 L60 34 L80 66 Z" fill="${ic}"/></svg>`;
// Türk plakası biçiminde "04" (mavi TR şeridi)
const plaka = () => `<div class="plaka"><span class="tr"><b>TR</b></span><span class="no">04</span></div>`;

function yaziLogo({ yazi, vurgu, igneIc, boyut = 260, golge = false }) {
  return `<div class="logo" style="color:${yazi};font-size:${boyut}px${golge ? ';filter:drop-shadow(0 .03em .08em rgba(0,0,0,.55))' : ''}">R${igne(vurgu, igneIc)}TA&nbsp;AĞRI${plaka()}</div>`;
}

const YAZI_TIPI = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf').toString('base64');
const CSS = `@font-face{font-family:RotaYazi;src:url(data:font/ttf;base64,${YAZI_TIPI}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
.logo{font-family:RotaYazi;font-weight:700;font-stretch:75%;font-variation-settings:'wght' 700,'wdth' 75;line-height:1;letter-spacing:.023em;white-space:nowrap;display:flex;align-items:flex-start}
.igne{height:.86em;width:auto;margin:.035em .02em 0 .01em;display:block}
.plaka{display:flex;height:.6em;margin:.13em 0 0 .26em;background:#fff;border:.022em solid #111;border-radius:.07em;overflow:hidden;letter-spacing:0}
.plaka .tr{width:.19em;background:${RENK.plakaMavi};display:flex;align-items:flex-end;justify-content:center;padding-bottom:.05em;box-sizing:border-box}
.plaka .tr b{color:#fff;font-size:.13em;font-weight:600}
.plaka .no{color:#111;font-size:.5em;padding:0 .2em;display:flex;align-items:center}
.orta{width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.kilit{flex-direction:column}
.alt{display:flex;align-items:center;gap:.7em;margin-top:52px;font-family:RotaYazi;font-weight:600;font-stretch:75%;font-variation-settings:'wght' 600,'wdth' 75;font-size:52px;color:#f4f1ea;letter-spacing:.32em;white-space:nowrap}
.alt span{margin-right:-.32em}
.alt::before,.alt::after{content:'';width:2.2em;height:.08em;background:linear-gradient(90deg,transparent,#f5b041)}
.alt::after{background:linear-gradient(90deg,#f5b041,transparent)}`;

const sayfa = (w, h, govde, arka = 'transparent') => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${arka};position:relative}${CSS}</style></head><body>${govde}</body></html>`;

const isler = [
  ['logo-koyu', 1800, 520, sayfa(1800, 520, `<div class="orta">${yaziLogo({ yazi: RENK.kar, vurgu: RENK.amber, igneIc: RENK.gece })}</div>`, RENK.gece)],
  ['logo-acik', 1800, 520, sayfa(1800, 520, `<div class="orta">${yaziLogo({ yazi: RENK.gece, vurgu: RENK.turuncu, igneIc: RENK.kar })}</div>`, RENK.kar)],
  // logo + alt başlık, saydam: yapay zekâya "bunu olduğu gibi koy" diye eklemek için
  ['logo-tam-seffaf', 1800, 680, sayfa(1800, 680, `<div class="orta kilit">${yaziLogo({ yazi: RENK.kar, vurgu: RENK.amber, igneIc: RENK.gece, golge: true })}<div class="alt"><span>AÇIK DÜNYA SÜRÜŞ OYUNU</span></div></div>`)],
  ['logo-seffaf', 1800, 520, sayfa(1800, 520, `<div class="orta">${yaziLogo({ yazi: RENK.kar, vurgu: RENK.amber, igneIc: RENK.gece, golge: true })}</div>`)],
];


for (const [ad, w, h, html] of isler) {
  const htmlYol = path.join(CIKTI, `${ad}.html`), png = path.join(CIKTI, `${ad}.png`);
  fs.writeFileSync(htmlYol, html);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`,
    '--default-background-color=00000000', '--virtual-time-budget=1500', `--screenshot=${png}`, 'file:///' + htmlYol.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(htmlYol);
  console.log('✓', path.relative(process.cwd(), png));
}
