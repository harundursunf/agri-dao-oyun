// ROTA AĞRI logo açılışı: HTML/CSS animasyonu kare kare çekilir, ffmpeg ile videoya çevrilir.
// Profil resmi de aynı animasyonun bir anıdır (ışık harflerin üstünden geçerken, iğne sinyal yayarken).
// Arka plan yapay zekâ ile yapılmış bir afiştir; oyun görüntüsü sanılmasın diye logonun altında "AÇIK DÜNYA SÜRÜŞ OYUNU" yazar.
// Kullanım: node tanitim/logo/animasyon.mjs [kaynak/arka-<ad>.png] [--kontrol]   (varsayılan: kaynak/arka-cizgi.png)
// Çıktı (ad = arka planın adı): cikti/acilis-dikey-<ad>.mp4 (1080x1920; Reels, TikTok, Shorts), cikti/acilis-kare-<ad>.mp4 (1080x1080),
//        cikti/profil-<ad>.png (1080x1080), cikti/onizleme-daire-<ad>.png
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti'), KARELER = path.join(DIR, 'kareler');
const ARG = process.argv.slice(2), KONTROL = ARG.includes('--kontrol'); // --kontrol: video yerine birkaç ara kare
const ARKA = path.resolve(ARG.find((a) => !a.startsWith('--')) ?? path.join(DIR, 'kaynak', 'arka-cizgi.png'));
const AD = path.basename(ARKA, path.extname(ARKA)).replace(/^arka-/, '');
const FPS = 30, SURE = 6, PROFIL_AN = 2.5; // saniye
fs.mkdirSync(CIKTI, { recursive: true });

// Her arka plan için yerleşim: güneşin resimdeki yeri (parlama ve yakınlaşma oraya doğru), logo ve yazıların yeri
const AYARLAR = {
  gemini: { gunes: ['50.5%', '52.8%'], kare: { logoY: 196, boyut: 140, yakinda: { y: 425, boyut: 40 } }, dikey: { sahneY: 400, logoY: 560, yakinda: { y: 810, boyut: 54 } } },
  cizgi: { gunes: ['54.2%', '41.5%'], kare: { logoY: 104, boyut: 128, yakinda: { y: 952, boyut: 40 } }, dikey: { sahneY: 300, logoY: 330, yakinda: { y: 598, boyut: 50 } } },
  oyun: { gunes: ['36.6%', '36.3%'], kare: { logoY: 108, boyut: 128, yakinda: { y: 948, boyut: 40 } }, dikey: { sahneY: 300, logoY: 330, yakinda: { y: 598, boyut: 50 } } },
  // oyunun kendi görüntüsü (tanıtım videosunun kapanışı): dikey, tam ekran, bulanık ve karartılmış; logo ortada
  sehir: { gunes: ['60%', '27%'], tam: true, bulanik: true, kare: { logoY: 380, boyut: 128, yakinda: { y: 640, boyut: 40 } }, dikey: { logoY: 720, yakinda: { y: 1010, boyut: 54 } } },
  araba: { gunes: ['32.9%', '37.3%'], kare: { logoY: 118, boyut: 128, yakinda: { y: 948, boyut: 40 } }, dikey: { sahneY: 330, logoY: 400, yakinda: { y: 1412, boyut: 54 } } },
};
const AYAR = AYARLAR[AD] ?? AYARLAR.gemini;
const KIPLER = {
  kare: { w: 1080, h: 1080, sahneY: 0, sahneB: 1080, ...AYAR.kare },
  // dikey: Reels/TikTok arayüzü üstte ~220, altta ~420 pikseli kapatır; yazılar bu güvenli alanın içinde
  dikey: AYAR.tam ? { w: 1080, h: 1920, tam: true, boyut: 150, ...AYAR.dikey }
    : { w: 1080, h: 1920, sahneB: 1320, boyut: 150, maske: 'linear-gradient(transparent 0,#000 26%,#000 78%,transparent 100%)', ...AYAR.dikey },
};

const yaziTipi = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf').toString('base64');
const resim = `data:image/png;base64,${fs.readFileSync(ARKA).toString('base64')}`;

function sayfa({ w, h, sahneY, sahneB, logoY, boyut, maske, yakinda, tam }) {
  const gunes = AYAR.gunes.join(' ');
  const harf = (c, i) => `<span class="h" style="--i:${i}">${c}</span>`;
  const igne = `<span class="igne"><i class="halka" style="--d:1.3s"></i><i class="halka" style="--d:1.85s"></i><i class="halka" style="--d:2.3s"></i>
    <svg viewBox="0 0 100 132"><path d="M50 2 C23 2 2 23 2 50 C2 84 50 130 50 130 C50 130 98 84 98 50 C98 23 77 2 50 2 Z" fill="#f5b041"/>
    <path d="M22 66 L42 40 L50 50 L60 34 L80 66 Z" fill="#141a33"/></svg></span>`;
  const plaka = `<span class="plaka"><span class="tr"><b>TR</b></span><span class="no">04</span></span>`;
  const harfler = (pin, pl) => `${harf('R', 0)}${pin}${harf('T', 2)}${harf('A', 3)}<span class="bos"></span>${['A', 'Ğ', 'R', 'I'].map((c, k) => harf(c, 4 + k)).join('')}${pl}`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:RotaYazi;src:url(data:font/ttf;base64,${yaziTipi}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:linear-gradient(#021c38 0 45%,#16161a 78%,#0b0b0d)}
.sahne{position:absolute;${tam ? `left:0;top:0;width:${w}px;height:${h}px` : `left:${(w - sahneB) / 2}px;top:${sahneY}px;width:${sahneB}px;height:${sahneB}px`};overflow:hidden;${maske ? `-webkit-mask-image:${maske};mask-image:${maske}` : ''}}
.sahne img{width:100%;height:100%;display:block;object-fit:cover;filter:${AYAR.bulanik ? 'blur(7px) brightness(.6) saturate(1.1)' : 'contrast(1.07) saturate(1.15)'};transform-origin:${gunes};animation:yakinlas ${SURE}s cubic-bezier(.15,.6,.2,1) both}
@keyframes yakinlas{from{transform:scale(1.16)}to{transform:scale(1)}}
.parlama{position:absolute;inset:0;background:radial-gradient(circle at ${gunes},rgba(255,222,160,.8) 0,rgba(255,170,90,.28) 9%,rgba(255,150,80,0) 30%);mix-blend-mode:screen;animation:belir 1.8s .1s ease-out both}
.golge{position:absolute;inset:0;background:linear-gradient(rgba(2,10,28,.55),rgba(2,10,28,0) 42%,rgba(0,0,0,0) 70%,rgba(0,0,0,.45))}
@keyframes belir{from{opacity:0}to{opacity:1}}
.logo-kutu{position:absolute;left:0;right:0;top:${logoY}px;display:flex;flex-direction:column;align-items:center}
.logo-ic{position:relative;font-family:RotaYazi;font-weight:700;font-stretch:75%;font-variation-settings:'wght' 700,'wdth' 75;font-size:${boyut}px;line-height:1}
.logo{display:flex;align-items:flex-start;white-space:nowrap}
.taban{filter:drop-shadow(0 0 .2em rgba(255,190,110,.28)) drop-shadow(0 .04em .08em rgba(0,0,0,.6))}
.h{display:block;letter-spacing:.023em;color:transparent;-webkit-background-clip:text;background-clip:text}
.taban .h{background-image:linear-gradient(180deg,#f8f3e8 0%,#ece3d2 55%,#e7b170 100%);animation:harf .65s cubic-bezier(.2,.9,.25,1.12) both;animation-delay:calc(.5s + var(--i) * .07s)}
@keyframes harf{from{opacity:0;transform:translateY(.4em) scale(.86);filter:blur(10px)}to{opacity:1;transform:none;filter:blur(0)}}
.bos{width:.25em}
.igne{position:relative;display:block;height:.86em;margin:.035em .02em 0 .01em}
.igne svg{height:100%;width:auto;display:block;position:relative;filter:drop-shadow(0 0 .1em rgba(245,176,65,.75))}
.taban .igne{animation:dus .85s cubic-bezier(.3,.7,.4,1) .55s both}
@keyframes dus{0%{transform:translateY(-1.5em);opacity:0}50%{transform:translateY(.07em);opacity:1}68%{transform:translateY(-.1em)}84%{transform:translateY(.025em)}100%{transform:none;opacity:1}}
.halka{position:absolute;left:50%;bottom:-.06em;width:.8em;height:.26em;margin-left:-.4em;border:.022em solid #f5b041;border-radius:50%;box-shadow:0 0 .08em #f5b041;opacity:0;animation:halka 1.1s ease-out var(--d) both}
@keyframes halka{0%{transform:scale(.15);opacity:.95}100%{transform:scale(2.4);opacity:0}}
.plaka{position:relative;display:flex;height:.6em;margin:.13em 0 0 .26em;background:#fff;border:.022em solid #111;border-radius:.07em;overflow:hidden;box-shadow:0 .03em .1em rgba(0,0,0,.5)}
.taban .plaka{animation:plaka .75s cubic-bezier(.2,.9,.3,1.25) 1.3s both}
@keyframes plaka{from{opacity:0;transform:translateX(.9em) rotate(9deg);filter:blur(8px)}to{opacity:1;transform:none;filter:blur(0)}}
.plaka::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.9) 50%,transparent 65%);transform:translateX(-130%);animation:plakaIsik .55s ease-in-out 2.75s both}
@keyframes plakaIsik{to{transform:translateX(130%)}}
.tr{width:.19em;background:#1f4fa8;display:flex;align-items:flex-end;justify-content:center;padding-bottom:.05em;box-sizing:border-box}
.tr b{color:#fff;font-size:.13em;font-weight:600}
.no{color:#111;font-size:.5em;padding:0 .2em;display:flex;align-items:center}
/* ışık: harflerin üstünden soldan sağa geçen parlak bant (ayrı, sabit bir kopya katmanda) */
.parilti{position:absolute;left:0;top:0;pointer-events:none;filter:drop-shadow(0 0 .05em rgba(255,236,190,.95)) drop-shadow(0 0 .16em rgba(255,196,110,.75))}
.parilti .igne,.parilti .plaka{visibility:hidden}
.parilti .h{background-image:linear-gradient(100deg,transparent 0 41%,rgba(255,226,160,.6) 46%,#fff 50%,rgba(255,226,160,.6) 54%,transparent 59% 100%);background-size:var(--g) 100%;background-repeat:no-repeat;animation:kay 1s cubic-bezier(.45,0,.3,1) 2.05s both}
@keyframes kay{from{background-position:calc(var(--g) * -1 - var(--x)) 0}to{background-position:calc(var(--g) - var(--x)) 0}}
/* oyun olduğunu söyleyen alt başlık: iki yanında ince altın çizgiler */
.alt{display:flex;align-items:center;gap:.7em;margin-top:${Math.round(boyut * .2)}px;font-family:RotaYazi;font-weight:600;font-stretch:75%;font-variation-settings:'wght' 600,'wdth' 75;font-size:${Math.round(boyut * .2)}px;color:#f4f1ea;letter-spacing:.32em;text-shadow:0 .05em .3em rgba(0,0,0,.8);white-space:nowrap;animation:alt .8s cubic-bezier(.2,.8,.2,1) 1.55s both}
.alt span{margin-right:-.32em}
.alt::before,.alt::after{content:'';width:2.2em;height:.08em;background:linear-gradient(90deg,transparent,#f5b041)}
.alt::after{background:linear-gradient(90deg,#f5b041,transparent)}
@keyframes alt{from{opacity:0;letter-spacing:.7em}to{opacity:1;letter-spacing:.32em}}
.yakinda{position:absolute;left:0;right:0;text-align:center;text-shadow:0 .04em .25em rgba(0,0,0,.85),0 0 .6em rgba(0,0,0,.5);font-family:RotaYazi;font-weight:600;font-stretch:75%;font-variation-settings:'wght' 600,'wdth' 75;animation:yukari .8s cubic-bezier(.2,.8,.2,1) 2.7s both}
.yakinda b{display:block;color:#f5b041;letter-spacing:.5em;margin-right:-.5em}
.yakinda span{display:block;color:rgba(244,241,234,.85);font-weight:400;letter-spacing:.06em}
@keyframes yukari{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
</style></head><body>
<div class="sahne"><img src="${resim}"><div class="parlama"></div><div class="golge"></div></div>
<div class="logo-kutu"><div class="logo-ic">
  <div class="logo taban">${harfler(igne, plaka)}</div>
  <div class="logo parilti">${harfler(igne, plaka)}</div>
</div><div class="alt"><span>AÇIK DÜNYA SÜRÜŞ OYUNU</span></div></div>
${yakinda ? `<div class="yakinda" style="top:${yakinda.y}px"><b style="font-size:${yakinda.boyut}px">YAKINDA</b><span style="font-size:${Math.round(yakinda.boyut * .55)}px;margin-top:${Math.round(yakinda.boyut * .3)}px">@rotaagri</span></div>` : ''}
<script>
  const p = document.querySelector('.parilti');
  p.style.setProperty('--g', p.offsetWidth + 'px');
  for (const s of p.querySelectorAll('.h')) s.style.setProperty('--x', s.offsetLeft + 'px');
</script></body></html>`;
}

const tarayici = await chromium.launch({ channel: 'msedge' });
async function ac(kip, yakindaYok = false) {
  const k = { ...KIPLER[kip] }; if (yakindaYok) delete k.yakinda;
  const s = await tarayici.newPage({ viewport: { width: k.w, height: k.h } });
  const yol = path.join(KARELER, `${kip}.html`);
  fs.mkdirSync(KARELER, { recursive: true });
  fs.writeFileSync(yol, sayfa(k));
  await s.goto('file:///' + yol.replace(/\\/g, '/'));
  await s.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  return s;
}
const an = (s, t) => s.evaluate((ms) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms; }), t * 1000);
const cikti = (ad) => path.join(CIKTI, ad);

// profil resmi: kare, "YAKINDA" yazısı olmadan, animasyonun en canlı anı
{
  const s = await ac('kare', true);
  await an(s, PROFIL_AN);
  await s.screenshot({ path: cikti(`profil-${AD}.png`) });
  await s.close();
  console.log(`✓ profil-${AD}.png`);
}
// --kontrol: iki biçimin son karesi
if (KONTROL) {
  for (const kip of Object.keys(KIPLER)) {
    const s = await ac(kip);
    await an(s, SURE - 0.1); await s.screenshot({ path: cikti(`kontrol-${kip}.png`) });
    await s.close();
  }
  console.log('✓ kontrol kareleri');
}
// videolar
for (const kip of KONTROL ? [] : Object.keys(KIPLER)) {
  const s = await ac(kip), klasor = path.join(KARELER, kip);
  fs.rmSync(klasor, { recursive: true, force: true }); fs.mkdirSync(klasor, { recursive: true });
  for (let f = 0; f < FPS * SURE; f++) {
    await an(s, f / FPS);
    await s.screenshot({ path: path.join(klasor, `${String(f).padStart(4, '0')}.png`) });
  }
  await s.close();
  const mp4 = cikti(`acilis-${kip}-${AD}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(klasor, '%04d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'slow', '-movflags', '+faststart', mp4]);
  console.log('✓', path.basename(mp4));
}
// profil resminin uygulamalarda yuvarlak ve küçük hali (kontrol için)
{
  const s = await tarayici.newPage({ viewport: { width: 900, height: 420 } });
  const profil = `data:image/png;base64,${fs.readFileSync(cikti(`profil-${AD}.png`)).toString('base64')}`;
  await s.setContent(`<body style="margin:0;background:#fff;display:flex;align-items:center;justify-content:center;gap:50px;height:420px">
    ${[320, 110, 40].map((d) => `<img src="${profil}" style="width:${d}px;height:${d}px;border-radius:50%">`).join('')}</body>`);
  await s.screenshot({ path: cikti(`onizleme-daire-${AD}.png`) });
  console.log(`✓ onizleme-daire-${AD}.png`);
}
await tarayici.close();
fs.rmSync(KARELER, { recursive: true, force: true });
