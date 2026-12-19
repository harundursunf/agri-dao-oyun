// İlk gönderilerin görselleri: oyundan çekilmiş kliplerin karelerine yazı ve logo basılır (Edge, HTML/CSS).
// Kaynak klipler tanitim dalının çıktısında: C:/agridaoyun-tanitim/ciktilar/tanitim/video/<sahne>.mp4 (1080x1920)
// Kullanım: node tanitim/gonderi/uret.mjs
// Çıktı: cikti/1-reels-kapak.png (1080x1920), cikti/2-ilk-kareler-01..10.png (1080x1350), cikti/3-koyun-hangisi.png (1080x1350)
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

// klipten tek kare (PNG, kayıpsız)
function kare(sahne, t) {
  const png = path.join(KARE, `${sahne}-${t}.png`);
  if (!fs.existsSync(png)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', path.join(KLIP, `${sahne}.mp4`), '-frames:v', '1', png]);
  return url(png);
}

const igne = `<svg viewBox="0 0 100 132" style="height:1em;width:auto;display:block"><path d="M50 2 C23 2 2 23 2 50 C2 84 50 130 50 130 C50 130 98 84 98 50 C98 23 77 2 50 2 Z" fill="#f5b041"/><path d="M22 66 L42 40 L50 50 L60 34 L80 66 Z" fill="#141a33"/></svg>`;

const CSS = `@font-face{font-family:RotaYazi;src:url(data:font/ttf;base64,${YAZI_TIPI}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
*{box-sizing:border-box}
html,body{margin:0;overflow:hidden;position:relative;font-family:RotaYazi;color:#f4f1ea;background:#0b0f22}
.foto{position:absolute;left:0;width:1080px;height:1920px;object-fit:cover}
.alt-golge{position:absolute;inset:0;background:linear-gradient(rgba(5,8,20,.45),rgba(5,8,20,0) 22%,rgba(5,8,20,0) 52%,rgba(5,8,20,.88) 100%)}
.dar{font-weight:700;font-stretch:75%;font-variation-settings:'wght' 700,'wdth' 75;line-height:.95}
.orta-kalin{font-weight:600;font-stretch:75%;font-variation-settings:'wght' 600,'wdth' 75}
.golgeli{text-shadow:0 4px 18px rgba(0,0,0,.65),0 1px 3px rgba(0,0,0,.5)}
.logo-kucuk{position:absolute;left:56px;top:52px;width:300px;filter:drop-shadow(0 3px 10px rgba(0,0,0,.55))}
.rozet{position:absolute;right:56px;top:62px;font-size:24px;letter-spacing:.14em;padding:10px 16px 9px 18px;border-radius:40px;background:rgba(10,14,32,.62);border:1.5px solid rgba(245,176,65,.7);display:flex;align-items:center;gap:10px}
.rozet i{width:10px;height:10px;border-radius:50%;background:#ff5a4a;box-shadow:0 0 8px #ff5a4a}
.etiket{position:absolute;left:64px;right:64px;bottom:78px}
.rota{display:flex;align-items:center;gap:14px;font-size:40px;letter-spacing:.2em;color:#f5b041}
.yer{font-size:118px;margin-top:10px}
.aciklama{font-size:44px;margin-top:16px;opacity:.92}
.sayfa{position:absolute;right:64px;bottom:86px;font-size:30px;opacity:.75;letter-spacing:.08em}`;

function sayfa(w, h, govde, ek = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{width:${w}px;height:${h}px}${CSS}${ek}</style></head><body>${govde}</body></html>`;
}
const foto = (sahne, t, y0, filtre = '') => `<img class="foto" src="${kare(sahne, t)}" style="top:${-y0}px${filtre ? `;filter:${filtre}` : ''}">`;
const logoKucuk = `<img class="logo-kucuk" src="${url(path.join(LOGO, 'logo-seffaf.png'))}">`;
const rozet = `<div class="rozet orta-kalin"><i></i>OYUNDAN GÖRÜNTÜ</div>`;

// galeri: [sahne, saniye, kırpma (1920'lik karede 1350'lik pencerenin üstü), yer adı, açıklama]
const GALERI = [
  ['acilis', 1.1, 430, 'Ağrı Dağı yolu', 'Gün doğarken, dağa doğru'],
  ['cadde', 2.75, 380, 'Doğubayazıt', 'Her sokak, her cadde oyunda'],
  ['saray', 0.2, 330, 'İshak Paşa Sarayı', 'Bayazıt\'ın simgesi, tepeden'],
  ['bardakli', 3.5, 430, 'Bardaklı', 'Kendi köyüne, hatta kendi evine git'],
  ['minibus', 1.6, 380, 'Köy minibüsü', 'Doldur, yolcuları taşı'],
  ['santiye', 1.26, 150, 'Şantiye', 'Ağrı Dağı\'nın eteğinde dozerle toprak it'],
  ['balon', 0.2, 420, 'Balon turu', 'Gün doğarken Ağrı\'yı tepeden izle'],
  ['gece', 1.38, 300, 'Gece', 'Yağmurda, farlar açık'],
];
const N = GALERI.length + 2;

const isler = [];
// 1) Reels kapağı: profil ızgarasında ortadaki 3:4 alan (y 240–1680) görünür; yazı o alanın içinde
isler.push(['1-reels-kapak', 1080, 1920, sayfa(1080, 1920, `${foto('acilis', 1.1, 0)}
  <div style="position:absolute;inset:0;background:linear-gradient(rgba(5,8,20,.7),rgba(5,8,20,.15) 34%,rgba(5,8,20,0) 50%,rgba(5,8,20,.35))"></div>
  <img src="${url(path.join(LOGO, 'logo-seffaf.png'))}" style="position:absolute;left:50%;top:282px;width:400px;margin-left:-200px;filter:drop-shadow(0 3px 10px rgba(0,0,0,.6))">
  <div class="dar golgeli" style="position:absolute;left:0;right:0;top:420px;text-align:center;font-size:150px">AĞRI'DA OYUN<br>MU <span style="color:#f5b041">OLUR?</span></div>`)]);

// 2) galeri: kapak + 8 yer + kapanış
isler.push(['2-ilk-kareler-01', 1080, 1350, sayfa(1080, 1350, `${foto('sehir', 1.9, 300)}
  <div style="position:absolute;inset:0;background:linear-gradient(rgba(5,8,20,.72),rgba(5,8,20,.2) 30%,rgba(5,8,20,0) 46%,rgba(5,8,20,.9) 100%)"></div>
  <img src="${url(path.join(LOGO, 'logo-tam-seffaf.png'))}" style="position:absolute;left:50%;top:40px;width:760px;margin-left:-380px;filter:drop-shadow(0 3px 12px rgba(0,0,0,.6))">
  <div class="etiket"><div class="dar golgeli" style="font-size:132px">OYUNDAN<br><span style="color:#f5b041">İLK KARELER</span></div>
  <div class="aciklama orta-kalin golgeli">Doğubayazıt, gerçek haritasıyla · kaydır →</div></div>`)]);
GALERI.forEach(([sahne, t, y0, yer, aciklama], k) => {
  isler.push([`2-ilk-kareler-${String(k + 2).padStart(2, '0')}`, 1080, 1350, sayfa(1080, 1350, `${foto(sahne, t, y0)}<div class="alt-golge"></div>${logoKucuk}${rozet}
    <div class="etiket"><div class="rota orta-kalin">${igne}ROTA</div><div class="yer dar golgeli">${yer.toLocaleUpperCase('tr')}</div><div class="aciklama orta-kalin golgeli">${aciklama}</div></div>
    <div class="sayfa orta-kalin">${k + 2}/${N}</div>`)]);
});
isler.push([`2-ilk-kareler-${String(N).padStart(2, '0')}`, 1080, 1350, sayfa(1080, 1350, `${foto('son', 2.6, 300, 'blur(9px) brightness(.55) saturate(1.1)')}
  <div style="position:absolute;left:0;right:0;top:300px;display:flex;flex-direction:column;align-items:center;text-align:center">
    <img src="${url(path.join(LOGO, 'logo-tam-seffaf.png'))}" style="width:820px;filter:drop-shadow(0 3px 12px rgba(0,0,0,.6))">
    <div class="dar golgeli" style="font-size:120px;margin-top:70px;color:#f5b041">ÇOK YAKINDA</div>
    <div class="orta-kalin golgeli" style="font-size:50px;margin-top:34px">Takip et, ilk oynayanlardan ol</div>
    <div class="orta-kalin" style="font-size:40px;margin-top:22px;opacity:.8;letter-spacing:.06em">@rotaagri</div></div>`)]);

// 3) etkileşim gönderisi: köyünü yaz
isler.push(['3-koyun-hangisi', 1080, 1350, sayfa(1080, 1350, `${foto('bardakli', 3.6, 430)}
  <div style="position:absolute;inset:0;background:linear-gradient(rgba(5,8,20,.78),rgba(5,8,20,.25) 34%,rgba(5,8,20,0) 50%,rgba(5,8,20,.85) 100%)"></div>${rozet}
  <div class="dar golgeli" style="position:absolute;left:64px;right:64px;top:150px;font-size:150px">SENİN KÖYÜN<br><span style="color:#f5b041">HANGİSİ?</span></div>
  <div class="etiket"><div class="aciklama orta-kalin golgeli" style="font-size:50px;margin:0">Doğubayazıt'ın 84 köyü oyunda.</div>
  <div class="aciklama orta-kalin golgeli" style="font-size:44px">Köyünü yorumlara yaz. En çok beğenilen köye<br>sıradaki videoda gidiyoruz 👇</div></div>`)]);

for (const [ad, w, h, html] of isler) {
  const htmlYol = path.join(CIKTI, `${ad}.html`), png = path.join(CIKTI, `${ad}.png`);
  fs.writeFileSync(htmlYol, html);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`,
    '--allow-file-access-from-files', '--virtual-time-budget=2500', `--screenshot=${png}`, url(htmlYol)], { stdio: 'ignore' });
  fs.rmSync(htmlYol);
  console.log('✓', path.relative(process.cwd(), png));
}
