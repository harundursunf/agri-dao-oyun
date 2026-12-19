// Teşekkür hikâyesi (TikTok / Instagram hikâye, 1080x1920): ilgi için teşekkür, çıkış platformları, sıradaki şehir, takip çağrısı.
// Arka plan: Doğubayazıt'ın havadan karesi, arkada Ağrı Dağı (sehir klibi, kareler/sehir-1.9.png).
// Yazılar TikTok'un üst çubuğu (y < 200), sağ düğme sütunu (x > 920) ve alt yazı/yanıt alanının (y > 1660) dışında.
// Kullanım: node tanitim/gonderi/tesekkur.mjs  →  cikti/4-tesekkur-hikaye.png
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti'), KARE = path.join(DIR, 'kareler');
const KLIP = (process.env.TANITIM_KLIP ?? 'C:/agridaoyun-tanitim/ciktilar/tanitim/video');
const LOGO = path.join(DIR, '..', 'logo', 'cikti');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = (p) => 'file:///' + p.replace(/\\/g, '/');
fs.mkdirSync(CIKTI, { recursive: true }); fs.mkdirSync(KARE, { recursive: true });
const YAZI_TIPI = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf').toString('base64');

function kare(sahne, t) {
  const png = path.join(KARE, `${sahne}-${t}.png`);
  if (!fs.existsSync(png)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', path.join(KLIP, `${sahne}.mp4`), '-frames:v', '1', png]);
  return url(png);
}

const ALTIN = '#f5b041';
const CSS = `@font-face{font-family:RotaYazi;src:url(data:font/ttf;base64,${YAZI_TIPI}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
*{box-sizing:border-box}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;position:relative;font-family:RotaYazi,'Segoe UI Emoji';color:#f4f1ea;background:#0b0f22}
.dar{font-weight:700;font-stretch:75%;font-variation-settings:'wght' 700,'wdth' 75;line-height:.95}
.orta{font-weight:600;font-stretch:75%;font-variation-settings:'wght' 600,'wdth' 75}
.duz{font-weight:400;font-stretch:85%;font-variation-settings:'wght' 400,'wdth' 85}
.golgeli{text-shadow:0 4px 18px rgba(0,0,0,.7),0 1px 3px rgba(0,0,0,.55)}
.foto{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover}
.perde{position:absolute;inset:0;background:linear-gradient(rgba(5,8,20,.82),rgba(5,8,20,.5) 26%,rgba(5,8,20,.05) 38%,rgba(5,8,20,0) 46%,rgba(5,8,20,.55) 54%,rgba(5,8,20,.9) 70%,rgba(5,8,20,.95))}
.sutun{position:absolute;left:72px;width:836px}
.kart{border-radius:30px;background:rgba(10,14,32,.66);border:1.5px solid rgba(255,255,255,.12);backdrop-filter:blur(14px);padding:30px 38px 32px}
.baslik{font-size:30px;letter-spacing:.2em;color:${ALTIN}}
.cipler{display:flex;gap:16px;margin-top:20px}
.cip{font-size:42px;padding:10px 26px 8px;border-radius:999px;border:2px solid rgba(245,176,65,.8);background:rgba(245,176,65,.1)}
.adim{display:flex;gap:22px;align-items:flex-start;margin-top:20px;font-size:41px;line-height:1.2}
.adim b{flex:none;width:56px;height:56px;border-radius:50%;background:${ALTIN};color:#141a33;font-size:36px;display:flex;align-items:center;justify-content:center;margin-top:-4px}`;

const govde = `<img class="foto" src="${kare('sehir', 1.9)}" style="top:-90px;height:2010px"><div class="perde"></div>
<img src="${url(path.join(LOGO, 'logo-seffaf.png'))}" style="position:absolute;left:50%;top:172px;width:340px;margin-left:-170px;filter:drop-shadow(0 3px 10px rgba(0,0,0,.6))">
<div class="sutun golgeli" style="top:292px;text-align:center">
  <div class="dar" style="font-size:96px">HEPİNİZE</div>
  <div class="dar" style="font-size:156px;color:${ALTIN}">TEŞEKKÜRLER!</div>
  <div class="orta" style="font-size:44px;margin-top:22px">Gösterdiğiniz ilgi için 🙏</div>
</div>
<div class="sutun" style="top:904px">
  <div class="kart">
    <div class="dar" style="font-size:68px">OYUN <span style="color:${ALTIN}">ÇOK YAKINDA</span></div>
    <div class="cipler orta"><span class="cip">Web</span><span class="cip">Android</span><span class="cip">iPhone</span></div>
  </div>
  <div class="kart" style="margin-top:20px">
    <div class="baslik orta">SIRADA NE VAR?</div>
    <div class="adim duz"><b class="dar">1</b><span>Önce <span class="orta">Ağrı'yı</span> bitiriyoruz.</span></div>
    <div class="adim duz"><b class="dar">2</b><span>Sonra <span class="orta">en çok yorum gelen şehri</span>, ilçeleri ve köyleriyle birlikte oyunda yeniden inşa ediyoruz.</span></div>
    <div class="orta" style="font-size:44px;margin-top:22px;color:${ALTIN}">Senin şehrin hangisi? Yorumlara yaz 👇</div>
  </div>
  <div class="golgeli" style="margin-top:28px;text-align:center">
    <div class="dar" style="font-size:66px">TAKİP EDEREK DESTEK OLUN ❤️</div>
    <div class="orta" style="font-size:38px;margin-top:8px;opacity:.85;letter-spacing:.06em">@rotaagri</div>
  </div>
</div>`;

const ad = '4-tesekkur-hikaye';
const htmlYol = path.join(CIKTI, `${ad}.html`), png = path.join(CIKTI, `${ad}.png`);
fs.writeFileSync(htmlYol, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${govde}</body></html>`);
execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1920',
  '--allow-file-access-from-files', '--virtual-time-budget=2500', `--screenshot=${png}`, url(htmlYol)], { stdio: 'ignore' });
if (!process.env.HTML_KALSIN) fs.rmSync(htmlYol);
console.log('✓', path.relative(process.cwd(), png));
