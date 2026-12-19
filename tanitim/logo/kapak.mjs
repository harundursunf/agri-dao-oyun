// Geniş afiş (yapay zekâ görseli, logo içinde) → temiz afiş + YouTube kanal kapağı.
// Kullanım: node tanitim/logo/kapak.mjs
// Çıktı: cikti/afis-genis.png (filigran silinmiş; video küçük resmi, gönderi),
//        cikti/youtube-kapak.png (2560x1440), cikti/youtube-kapak-alanlar.png (görünen alanların çizili hali, kontrol için)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const KAYNAK = path.join(DIR, 'kaynak', 'afis-genis.png'); // 1672x941
const TEMIZ = path.join(CIKTI, 'afis-genis.png');

// 1) sol alttaki yapay zekâ filigranını sil: hemen sağındaki kaya dokusundan bir parça kopyalanıp üstüne konur
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', KAYNAK, '-filter_complex',
  // yamanın kenarları 12 piksel boyunca saydamlaşır, dikiş görünmez
  "[0]split[a][b];[b]crop=84:70:100:854,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,min(min(X,W-1-X),min(Y,H-1-Y))/12)'[yama];[a][yama]overlay=10:854", TEMIZ]);
console.log('✓ afis-genis.png');

// 2) YouTube kapağı: bilgisayarda yalnız ortadaki 2560x423 şerit (y 508–931), telefonda ortadaki 1546x423 kutu görünür.
//    Logo (kaynakta y ≈ 85–285) bu şeride gelsin diye görsel aşağı kaydırılır; üstte açıkta kalan yer aynı görselin bulanık hali.
const W = 2560, H = 1440, OLCEK = W / 1672, KAYMA = Math.round(720 - 185 * OLCEK);
const veri = `data:image/png;base64,${fs.readFileSync(TEMIZ).toString('base64')}`;
const sayfa = (alanlar) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#0b0f1e;position:relative}
.bulanik{position:absolute;inset:-80px;background:url(${veri}) 100% 0/480% auto no-repeat;filter:blur(50px) brightness(.8) saturate(1.15)} /* sağ üstteki logosuz gök */
.ana{position:absolute;left:0;top:${KAYMA}px;width:${W}px;-webkit-mask-image:linear-gradient(transparent 0,#000 100px);mask-image:linear-gradient(transparent 0,#000 100px)}
.alan{position:absolute;box-sizing:border-box;border:6px dashed;font:600 34px system-ui;padding:8px 14px}
</style></head><body><div class="bulanik"></div><img class="ana" src="${veri}">
${alanlar ? `<div class="alan" style="left:0;top:508px;width:2560px;height:423px;border-color:#4fc3f7;color:#4fc3f7">Bilgisayar</div>
<div class="alan" style="left:507px;top:508px;width:1546px;height:423px;border-color:#ffd54f;color:#ffd54f;text-align:right">Telefon (her cihazda görünen)</div>` : ''}
</body></html>`;

for (const [ad, alanlar] of [['youtube-kapak', false], ['youtube-kapak-alanlar', true]]) {
  const html = path.join(CIKTI, `${ad}.html`), png = path.join(CIKTI, `${ad}.png`);
  fs.writeFileSync(html, sayfa(alanlar));
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${W},${H}`,
    '--virtual-time-budget=2000', `--screenshot=${png}`, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(html);
  console.log('✓', `${ad}.png`);
}
