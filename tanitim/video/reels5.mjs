// 5. Reels (2026-12-22, ~33 sn, 1080x1920): "Ağrı'da oyun yaptık!" Kullanıcının onayladığı ses (Orus genç) ve kareler
// (ciktilar/reels5/senaryo.jpg). Hızlı pazarlamacı dili; ortada müzik kesilir, Apo cama vurur ("Lawo, hêdî bajo!"), adam
// "Temam, apo!" deyip gazı kökler, gece caddesi. Müziği kullanıcı Instagram'da ekler (kesileceği yer zaman.txt'de).
// Klipler: node araclar/reels5-cek.mjs --cekim hepsi → ciktilar/reels5/klip/<ad>.mp4
// Ses: node tanitim/video/reels5-ses.mjs tanitim/video/ses-reels5 tanitim/video/cikti/reels5/anlatim.wav tanitim/video/ses-reels5-adam/temam-Orus.wav
// Kullanım: node tanitim/video/reels5.mjs → cikti/reels5/rota-agri-reels5.mp4, kapak.jpg, zaman.txt
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti', 'reels5'), YAZI = path.join(CIKTI, 'yazilar'), KLIP = path.join(DIR, '..', '..', 'ciktilar', 'reels5', 'klip');
const EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt', LOGO = path.join(DIR, '..', 'logo', 'cikti', 'acilis-dikey-sehir.mp4');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', FONT = path.join(DIR, '..', '..', 'ornek', 'yazi');
fs.rmSync(YAZI, { recursive: true, force: true }); fs.mkdirSync(YAZI, { recursive: true });

// anlatımın onaylanan zamanları (sn): reels5-ses.mjs çıktısı
const A = { 1: [0.25, 1.45], 2: [1.77, 4.28], 3: [4.60, 6.76], 4: [7.08, 9.06], 5: [9.38, 10.97], 6: [11.29, 13.50], 7: [13.82, 15.97], tik: [17.59, 18.09], apo: [18.04, 19.52], adam: [19.80, 20.75], 8: [22.15, 24.08], 9: [24.53, 26.55], 10: [27.00, 29.01], 11: [29.56, 31.22] };
// sahneler: [klip, klipte başlangıç, videoda bitiş, süzgeç]; akşam: güneş alçalmış gibi sıcak renk
const AKSAM = 'colorbalance=rs=.07:gs=.0:bs=-.10:rm=.08:gm=.01:bm=-.09:rh=.05:gh=.0:bh=-.10,eq=saturation=1.06', GECE = 'eq=gamma=1.12:saturation=1.08';
const SAHNE = [
  ['k01', 0, 2.75], ['k02b', 0, 3.52], ['k02c', 0, 4.48], ['k03a', 0, 5.72], ['k03b', 0, 6.98], ['k04a', 0, 8.15], ['k04b', 0.1, 9.26], ['k05', 0, 11.17],
  ['k06', 0, 12.55], ['k06b', 0, 13.70], ['k07a', 0.05, 15.05], ['k07b', 0, 16.29, 'yaklas'], ['k08', 0, 17.25, AKSAM], ['k09a', 0, 18.00, AKSAM], ['k09b', 0, 19.62, AKSAM], ['k10', 0, 20.42, AKSAM], ['k10b', 0, 21.98, AKSAM],
  ['k11a', 0, 22.98, GECE], ['k11b', 0.1, 23.78, GECE], ['k11c', 0.1, 24.48, 'eq=gamma=1.4:saturation=1.05'], ['k12', 0, 26.82, GECE], ['k13', 0, 29.15], ['logo', 0.35, 33.3],
]; // bitişler tam kareye oturur (yoksa birikip ses kayar)
for (const s of SAHNE) s[2] = Math.round(s[2] * 30) / 30;
const BAS = {}; { let t = 0; for (const s of SAHNE) { BAS[s[0]] = t; t = s[2]; } } const SON = Object.fromEntries(SAHNE.map((s) => [s[0], s[2]])), TOPLAM = SAHNE.at(-1)[2];

// ekran yazıları
const alt = (ad, bas, bit, yazi, tr = '') => ({ ad, bas, bit, html: `<div class="alt">${yazi}${tr ? `<i>${tr}</i>` : ''}</div>` }), kanca = (ad, bas, bit, yazi, sinif = '') => ({ ad, bas, bit, html: `<div class="kanca ${sinif}">${yazi}</div>` });
const YAZILAR = [
  kanca('k1', 0, 1.7, "AĞRI'DA<br><span>OYUN YAPTIK!</span>", 'ust'),
  alt('a2', A[2][0], SON.k02c - 0.017, 'Hem de dağıyla, sarayıyla, köyüyle!'),
  alt('a3', A[3][0], SON.k03b - 0.017, "İn Doğubayazıt'ın caddelerine, bas gaza!"),
  alt('a4', A[4][0], SON.k04b - 0.017, 'Sür köyüne, kendi evinin önünde dur!'),
  alt('a5', A[5][0], SON.k05 - 0.017, "Atla motora, Ağrı Dağı'na sür!"),
  alt('a6', A[6][0], SON.k06b - 0.017, "Kar mı yağdı? 4x4'e geç, yola devam!"),
  alt('a7', A[7][0], SON.k07b - 0.017, 'Çalış, kazan, hayalindeki arabayı al!'),
  kanca('para', 14.3, SON.k07a - 0.017, '<span>+245 ₺</span>', 'para'), // taksi: açılış 45 + 4 km × 40 + bahşiş 40 (ornek/taksi.js, meslek-ortak.js)
  kanca('fiyat', BAS.k07b + 0.2, SON.k07b - 0.017, '<span>60.000 ₺</span>', 'para'),
  alt('apo', A.apo[0], SON.k09b - 0.017, 'Lawo, hêdî bajo!', 'Oğlum, yavaş sür!'),
  alt('adam', A.adam[0], 21.1, 'Temam, apo!', 'Tamam amca!'),
  alt('a8', A[8][0], SON.k11c - 0.017, 'Gece oldu mu yak farları, şehir senin!'),
  alt('a9', A[9][0], SON.k12 - 0.017, 'Daha bitmedi, gece gündüz çalışıyoruz!'),
  kanca('k10', A[10][0], SON.k13 - 0.017, 'SEN HANGİ<br><span>KÖYDENSİN?</span><small>Yorumlara yaz</small>', 'ust'),
];
const b64 = (f) => fs.readFileSync(f).toString('base64');
const CSS = `@font-face{font-family:Y;src:url(data:font/ttf;base64,${b64('C:/Windows/Fonts/bahnschrift.ttf')}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64(path.join(FONT, 'BarlowSemiCondensed-SemiBold.ttf'))}) format('truetype');font-weight:600}
html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Y,'Segoe UI Emoji';font-stretch:75%}
.kanca{position:absolute;left:0;right:0;top:330px;text-align:center;color:#fff;font-weight:700;font-size:128px;line-height:1.0;text-shadow:0 6px 0 rgba(0,0,0,.55),0 0 40px rgba(0,0,0,.7)}
.kanca.ust{top:290px}.kanca.para{font-size:150px;top:470px}.kanca span{color:#f5b041}.kanca small{display:block;font-size:62px;font-weight:600;margin-top:22px}
.alt{position:absolute;left:80px;right:80px;top:1270px;text-align:center;color:#fff;font-weight:600;font-size:62px;line-height:1.16;text-shadow:0 0 6px #000,0 0 3px #000,0 3px 14px rgba(0,0,0,.9)}
.alt i{display:block;font-style:normal;font-family:BS;font-size:46px;color:#f5b041;margin-top:10px}`;
for (const y of YAZILAR) {
  const html = path.join(YAZI, `${y.ad}.html`), png = path.join(YAZI, `${y.ad}.png`);
  fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${y.html}</body></html>`);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1920', '--default-background-color=00000000', '--virtual-time-budget=1500', `--screenshot=${png}`, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(html);
}

// görüntü
const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
const girdi = [], vf = [], af = []; let say = 0; const ekle = (...a) => { girdi.push(...a); return say++; };
SAHNE.forEach(([id, b, , suz], i) => {
  const s = +(SON[id] - BAS[id]).toFixed(3), f = id === 'logo' ? LOGO : path.join(KLIP, `${id}.mp4`), v = sure(f); if (b + s > v + 0.034) throw new Error(`${id}: ${(b + s).toFixed(2)} sn gerek, klip ${v.toFixed(2)} sn`);
  const j = ekle('-i', f), ek = suz === 'yaklas' ? `zoompan=z='1.03+0.17*on/${Math.round(s * 30)}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s=1080x1920:fps=30` : `scale=1080:1920${suz ? ',' + suz : ''}`;
  vf.push(`[${j}:v]fps=30,trim=start_frame=${Math.round(b * 30)}:end_frame=${Math.round(b * 30) + Math.round(s * 30)},setpts=PTS-STARTPTS,${ek},setsar=1,format=yuv420p[k${i}]`);
});
vf.push(`${SAHNE.map((_, i) => `[k${i}]`).join('')}concat=n=${SAHNE.length}:v=1:a=0[g0]`); let son = 'g0';
YAZILAR.forEach((y, i) => { const j = ekle('-loop', '1', '-framerate', '30', '-t', String(TOPLAM), '-i', path.join(YAZI, `${y.ad}.png`)), g = y.bas <= 0 ? '' : `fade=in:st=${y.bas.toFixed(2)}:d=0.1:alpha=1,`;
  vf.push(`[${j}:v]format=rgba,${g}null[y${i}]`, `[${son}][y${i}]overlay=0:0:enable='between(t,${y.bas.toFixed(2)},${y.bit.toFixed(2)})'[g${i + 1}]`); son = `g${i + 1}`; });
vf.push(`[${son}]fade=out:st=${(TOPLAM - 0.5).toFixed(2)}:d=0.5[vson]`);

// ses: onaylanan anlatım + kısık ortam sesleri
const kar = []; let e = 0; const ses = (yol, bas, zincir, dongu) => { const j = dongu ? ekle('-stream_loop', '-1', '-i', yol) : ekle('-i', yol); af.push(`[${j}:a]aresample=44100,aformat=channel_layouts=mono,${zincir},adelay=${Math.round(bas * 1000)}[e${e}]`); kar.push(`[e${e++}]`); };
{ const j = ekle('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anullsrc=channel_layout=mono:sample_rate=44100'); af.push(`[${j}:a]anull[taban]`); kar.push('[taban]'); }
ses(path.join(CIKTI, 'anlatim.wav'), 0, 'anull');
const ortam = (ad, a, b, v) => { const s = b - a; ses(path.join(EFEKT, ad), a, `atrim=0:${s.toFixed(2)},asetpts=PTS-STARTPTS,afade=in:d=0.12,afade=out:st=${(s - 0.2).toFixed(2)}:d=0.2,volume=${v}`, true); };
ortam('ruzgar.wav', BAS.k01, SON.k02c, 0.10); ortam('tipi.wav', BAS.k06, SON.k06b, 0.20); ortam('ruzgar.wav', BAS.k08, SON.k10b, 0.07); ortam('su.wav', BAS.k11a, SON.k12, 0.06); ortam('ruzgar.wav', BAS.k13, SON.k13, 0.10);
ses(path.join(EFEKT, 'tin.wav'), 14.3, 'atrim=0:0.8,afade=out:st=0.4:d=0.4,volume=0.5'); // para geldi
af.push(`${kar.join('')}amix=inputs=${kar.length}:normalize=0:duration=first,atrim=0:${TOPLAM},alimiter=limit=0.89:level=false[ses]`);

const CIK = path.join(CIKTI, 'rota-agri-reels5.mp4'), ham = path.join(CIKTI, 'ham.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...girdi, '-filter_complex', [...vf, ...af].join(';'), '-map', '[vson]', '-map', '[ses]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', '30', '-c:a', 'pcm_s16le', '-f', 'matroska', '-t', String(TOPLAM), ham], { stdio: 'inherit' });
const olc = spawnSync('ffmpeg', ['-hide_banner', '-i', ham, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, I = Number(/Integrated loudness:\s+I:\s+(-?[\d.]+)/.exec(olc)?.[1]), kaz = Number.isFinite(I) ? -14 - I : 0;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', ham, '-c:v', 'copy', '-af', `volume=${kaz.toFixed(1)}dB,alimiter=limit=0.89:level=false`, '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-movflags', '+faststart', CIK], { stdio: 'inherit' }); fs.rmSync(ham);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '1.0', '-i', CIK, '-frames:v', '1', '-q:v', '2', path.join(CIKTI, 'kapak.jpg')]);
fs.writeFileSync(path.join(CIKTI, 'zaman.txt'), [`Toplam ${TOPLAM.toFixed(1)} sn`, `Müzik kesilir: ${SON.k07b.toFixed(1)} · geri gelir: 21.2`, ...SAHNE.map(([id]) => `${BAS[id].toFixed(2)}  ${id}`)].join('\n') + '\n');
console.log(`✓ ${CIK} (${sure(CIK).toFixed(1)} sn, ses ${I} LUFS ${kaz >= 0 ? '+' : ''}${kaz.toFixed(1)} dB)`);
