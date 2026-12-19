// Rota Ağrı tanıtım Reels'i: oyun klipleri + kapanış logosu + ekran yazıları + anlatım + efektler (+ isteğe bağlı müzik) → tek MP4.
// Önce: araclar/tanitim-cek.mjs --video (tanitim dalı, C:\agridaoyun-tanitim), tanitim/video/ses.mjs (anlatım, cümlelere bölünmüş),
//       tanitim/logo/animasyon.mjs kaynak/arka-sehir.png (kapanış). Müzik yok: Kürtçe şarkı paylaşırken uygulamanın kitaplığından eklenir.
// Kullanım: node tanitim/video/kurgu.mjs [--muzik dosya.wav]   → tanitim/video/cikti/rota-agri-reels-45.mp4 (1080x1920, 30 kare/sn)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti'), YAZI = path.join(CIKTI, 'yazilar');
const KLIP = 'C:/agridaoyun-tanitim/ciktilar/tanitim/video', EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const MUZIK = arg('--muzik', null), CIK = path.join(CIKTI, arg('--ad', 'rota-agri-reels-45') + '.mp4');
fs.rmSync(YAZI, { recursive: true, force: true }); fs.mkdirSync(YAZI, { recursive: true });

// ---- sahneler (sn) ----
const SAHNE = [
  ['acilis', 2.0], ['saray', 2.5], ['sehir', 3.4], ['cadde', 4.5], ['d100', 2.5], ['koy', 2.3], ['koyUst', 1.5], ['bardakli', 3.8],
  ['minibus', 3.5], ['santiye', 2.3], ['santiye2', 2.0], ['balon', 2.0], ['balonAlt', 3.0], ['gece', 1.5], ['geceUst', 1.5],
  ['son', 5.2], ['kapanis', 5.5, path.join(DIR, '..', 'logo', 'cikti', 'acilis-dikey-sehir.mp4')],
];
let t = 0; const BAS = {}; for (const [id, s] of SAHNE) { BAS[id] = +t.toFixed(2); t += s; }
const TOPLAM = +t.toFixed(2);
const SURE = JSON.parse(fs.readFileSync(path.join(DIR, 'ses', 'sureler.json'), 'utf8'));
// anlatım: her cümle hangi sahnede, sahne başından kaç sn sonra başlar. "Olur!" beklemeden, saraya kesilen anda;
// son cümle: "Rota Ağrı" logo otururken, "Çok yakında" YAKINDA çıkarken
const ANLATIM = [['acilis', 0.05], ['saray', 0.0], ['saray', 0.55], ['sehir', 0.15], ['cadde', 0.3], ['d100', 0.1], ['koy', 0.1], ['bardakli', 0.1],
  ['minibus', 0.2], ['santiye', 0.2], ['balon', 0.2], ['gece', 0.2], ['son', 0.1], ['kapanis', 1.5]].map(([id, d]) => +(BAS[id] + d).toFixed(2));
ANLATIM.forEach((a, i) => { if (i && a < ANLATIM[i - 1] + SURE[i - 1].sure) console.log(`! ${i + 1}. cümle öncekinin üstüne biniyor`); });

// ---- ekran yazıları ----
const alt = (n) => ({ ad: `alt${n}`, bas: ANLATIM[n - 1], bit: +(ANLATIM[n - 1] + SURE[n - 1].sure + 0.2).toFixed(2), html: `<div class="alt">${SURE[n - 1].metin}</div>` });
const etiket = (ad, bas, bit, yazi) => ({ ad, bas: +(bas + 0.1).toFixed(2), bit, html: `<div class="etiket">${yazi}</div>` });
const YAZILAR = [
  { ad: 'kanca1', bas: 0, bit: BAS.saray, html: '<div class="kanca"><span>AĞRI\'DA</span><br>OYUN MU OLUR?</div>' },
  { ad: 'kanca2', bas: ANLATIM[1], bit: ANLATIM[2], html: '<div class="kanca buyuk"><span>OLUR!</span></div>' },
  ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(alt),
  etiket('e1', BAS.sehir, BAS.d100, 'Doğubayazıt'),
  etiket('e2', BAS.d100, BAS.koy, 'D100 · Gürbulak yolu'),
  etiket('e3', BAS.koy, BAS.bardakli, 'Dostali köyü'),
  etiket('e4', BAS.minibus, BAS.santiye, 'Köy minibüsü'),
  etiket('e5', BAS.santiye, BAS.balon, 'Şantiye · Ağrı Dağı eteği'),
  etiket('e6', BAS.balon, BAS.gece, 'Balon turu'),
  { ad: 'cagri', bas: BAS.son + 0.1, bit: BAS.kapanis, html: '<div class="kanca"><span>SENİN İLÇEN</span><br>HANGİSİ?<div class="yorum">Yorumlara yaz 💬</div></div>' },
];
const yaziTipi = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf').toString('base64');
const CSS = `@font-face{font-family:Y;src:url(data:font/ttf;base64,${yaziTipi}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Y,'Segoe UI Emoji';font-stretch:75%}
.kanca{position:absolute;left:0;right:0;top:430px;text-align:center;color:#fff;font-weight:700;font-size:118px;line-height:1.0;
  text-shadow:0 6px 0 rgba(0,0,0,.55),0 0 40px rgba(0,0,0,.7)}
.kanca.buyuk{font-size:190px;top:470px}
.kanca span{color:#f5b041}
.yorum{margin-top:34px;font-size:58px;font-weight:600;color:#fff}
.alt{position:absolute;left:70px;right:70px;top:1250px;text-align:center;color:#fff;font-weight:600;font-size:58px;line-height:1.18;
  text-shadow:0 0 6px #000,0 0 3px #000,0 3px 14px rgba(0,0,0,.9)}
.etiket{position:absolute;left:60px;top:290px;color:#fff;font-weight:600;font-size:46px;letter-spacing:.03em;padding:10px 26px 10px 22px;
  background:rgba(10,12,20,.58);border-left:9px solid #f5b041;border-radius:3px}`;
for (const y of YAZILAR) {
  const html = path.join(YAZI, `${y.ad}.html`), png = path.join(YAZI, `${y.ad}.png`);
  fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${y.html}</body></html>`);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1920',
    '--default-background-color=00000000', '--virtual-time-budget=1500', `--screenshot=${png}`, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(html);
}
console.log(`✓ ${YAZILAR.length} ekran yazısı`);

// ---- ffmpeg ----
const girdi = [], vf = [], af = [];
const ekle = (...a) => { girdi.push(...a); return girdi.filter((x) => x === '-i').length - 1; };
const vIdx = SAHNE.map(([id, s, dosya]) => ekle('-i', dosya ?? path.join(KLIP, `${id}.mp4`)));
SAHNE.forEach(([id, s], i) => vf.push(`[${vIdx[i]}:v]trim=0:${s},setpts=PTS-STARTPTS,scale=1080:1920,setsar=1,fps=30[k${i}]`));
vf.push(`${SAHNE.map((_, i) => `[k${i}]`).join('')}concat=n=${SAHNE.length}:v=1:a=0[g0]`);
let son = 'g0';
YAZILAR.forEach((y, i) => {
  const j = ekle('-loop', '1', '-t', String(TOPLAM), '-i', path.join(YAZI, `${y.ad}.png`));
  const giris = y.bas === 0 ? '' : `fade=in:st=${y.bas}:d=0.15:alpha=1,`;
  vf.push(`[${j}:v]format=rgba,${giris}fade=out:st=${(y.bit - 0.2).toFixed(2)}:d=0.2:alpha=1[y${i}]`);
  vf.push(`[${son}][y${i}]overlay=0:0:enable='between(t,${y.bas},${y.bit})'[g${i + 1}]`); son = `g${i + 1}`;
});
// anlatım
const vo = ANLATIM.map((a, i) => { const j = ekle('-i', path.join(DIR, 'ses', `cumle-${i + 1}.wav`));
  af.push(`[${j}:a]aresample=44100,aformat=channel_layouts=mono,adelay=${Math.round(a * 1000)},apad=whole_dur=${TOPLAM}[vo${i}]`); return `[vo${i}]`; });
af.push(`${vo.join('')}amix=inputs=${vo.length}:normalize=0,volume=1.6,asplit=2[anlatim][yan]`);
const karisim = ['[anlatim]'];
if (MUZIK) { // isteğe bağlı müzik: anlatım konuşurken kısılır
  const m = ekle('-i', MUZIK);
  af.push(`[${m}:a]aresample=44100,aformat=channel_layouts=mono,atrim=0:${TOPLAM},volume=0.75[m0]`);
  af.push(`[m0][yan]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350:makeup=1[muzik]`); karisim.push('[muzik]');
} else af.push('[yan]anullsink');
// efektler
let e = 0; const ef = (zincir) => { af.push(`${zincir}[e${e}]`); karisim.push(`[e${e}]`); e++; };
const dosya = (ad, bas, z) => { const j = ekle('-i', path.join(EFEKT, ad)); ef(`[${j}:a]aresample=44100,aformat=channel_layouts=mono,${z},asetpts=PTS-STARTPTS,adelay=${Math.round(bas * 1000)}`); }; // atrim ortadan kesince zaman damgası sıfırlanmalı
const gurultu = (renk, bas, sure, z) => { const j = ekle('-f', 'lavfi', '-t', String(sure), '-i', `anoisesrc=color=${renk}:amplitude=0.5:sample_rate=44100`);
  ef(`[${j}:a]${z},afade=in:d=0.2,afade=out:st=${(sure - 0.3).toFixed(2)}:d=0.3,adelay=${Math.round(bas * 1000)}`); };
const motor = (bas, sure, f0, ivme, ses, kes = 1600) => { const j = ekle('-f', 'lavfi', '-i',
  `aevalsrc=exprs='0.5*sin(2*PI*(${f0}*t+${ivme}*t*t))+0.3*sin(4*PI*(${f0}*t+${ivme}*t*t))+0.18*sin(6*PI*(${f0}*t+${ivme}*t*t))+0.12*(random(0)-0.5)':s=44100:d=${sure}`);
  ef(`[${j}:a]lowpass=f=${kes},afade=in:d=0.15,afade=out:st=${(sure - 0.3).toFixed(2)}:d=0.3,volume=${ses},adelay=${Math.round(bas * 1000)}`); };
dosya('ruzgar.wav', BAS.saray, 'atrim=0:2.5,afade=in:d=0.3,afade=out:st=1.9:d=0.6,volume=0.35');
motor(BAS.acilis, 1.9, 95, 4, 0.16); motor(BAS.cadde, 3.0, 42, 14, 0.22); motor(BAS.d100, 2.5, 118, 2, 0.16);
gurultu('pink', BAS.koy, 3.8, 'highpass=f=700,lowpass=f=7500,volume=0.22');                    // yağmur
motor(BAS.bardakli, 3.8, 40, 12, 0.2);                                                          // köye giren araba
motor(BAS.minibus, 3.5, 38, 4, 0.18, 1200);                                                     // minibüs
motor(BAS.santiye, 4.5, 31, 0.5, 0.28, 900);                                                    // dozer dizeli
dosya('ates.wav', BAS.balon, 'atrim=0:2.2,afade=out:st=1.6:d=0.6,volume=0.55');                // balon brülörü
dosya('ruzgar.wav', BAS.balon + 1.5, 'atrim=30:33.5,afade=in:d=0.5,afade=out:st=2.8:d=0.7,volume=0.3');
motor(BAS.gece, 1.5, 55, 18, 0.2);
gurultu('pink', BAS.gece, 3.0, 'highpass=f=700,lowpass=f=7500,volume=0.25');                   // gece yağmuru
dosya('darbe.wav', BAS.kapanis + 0.45, 'volume=0.8');                                           // logo vuruşu
af.push(`${karisim.join('')}amix=inputs=${karisim.length}:normalize=0:duration=first,atrim=0:${TOPLAM},loudnorm=I=-14:TP=-1.5:LRA=11[ses]`);

execFileSync('ffmpeg', ['-v', 'error', '-y', ...girdi, '-filter_complex', [...vf, ...af].join(';'), '-map', `[${son}]`, '-map', '[ses]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100',
  '-t', String(TOPLAM), '-movflags', '+faststart', CIK], { stdio: 'inherit' });
// ikinci geçiş: kısa videoda tek geçişli loudnorm hedefin altında kalıyor; ölçülen farkı ekle, tepeyi sınırla (-14 LUFS)
const r = spawnSync('ffmpeg', ['-hide_banner', '-i', CIK, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' });
const I = Number(/Integrated loudness:\s+I:\s+(-?[\d.]+)/.exec(r.stderr)?.[1]);
if (Number.isFinite(I) && Math.abs(I + 14) > 0.5) {
  const gecici = CIK.replace('.mp4', '-ses.mp4');
  fs.renameSync(CIK, gecici);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', gecici, '-c:v', 'copy', '-af', `volume=${(-14 - I).toFixed(1)}dB,alimiter=limit=0.89:level=false`,
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', CIK], { stdio: 'inherit' });
  fs.rmSync(gecici);
  console.log(`  ses: ${I} LUFS → ${(-14 - I).toFixed(1)} dB eklendi`);
}
console.log(`✓ ${CIK} (${TOPLAM} sn)`);
