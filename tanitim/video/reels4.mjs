// 4. Reels (2026-12-21, ~46 sn, 1080x1920): "Ağrı'nın kışında köye çıkabilir misin? Bir de oyunda dene!" Kullanıcının anlattığı ve
// kare kare onayladığı senaryo (ciktilar/reels-mevsim/senaryo.jpg): kışın köy yolunda 4x4 çamura saplanır (oyunun arka kamerası,
// tekerden çamur, merceğe çamur), 4L ile çıkar, ön cama çamur ve silecek → aynı orman yolunda kıştan yaza geçiş → orman, Esnemez
// köy yolu, Ağrı Dağı eteğinde çimen → sonbaharda dağ yolunda traktör, çamura saplanıp tekerini boşa döndürür ("Çıkacak mı?") → logo.
// Ton ve yazılar önceki Reels'lerdeki gibi (Orus, reklam dili, Bahnschrift, amber). Müziği kullanıcı Instagram'da ekler.
// Klipler (ana dal): node araclar/reels-mevsim-cek.mjs --video → ciktilar/reels-mevsim/<çekim>.mp4
// Anlatım (kullanıcı ilk okumayı "çok kötü, daha heyecanlı ve hızlı" buldu; ses yine ilk Reels'teki Orus): node tanitim/video/ses.mjs
//   --liste reels4 --stil reels4hizli --ses Orus --anahtar .gemini-key-3 --ornek --duraklama kisa (iki okumadan hızlısı: ses-reels4/orus-hizli-2.wav,
//   6,7 hece/sn; eskisi 5,4) → anlatim-ham.wav, sonra --yalniz-bol --kesim 1.53,2.57,5.60,8.11,10.54,12.59,13.95,14.90,16.28,17.62,19.15,20.00
// Kullanım: node tanitim/video/reels4.mjs → cikti/reels4/rota-agri-reels4.mp4, kapak.jpg, zaman.txt
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti', 'reels4'), YAZI = path.join(CIKTI, 'yazilar');
const KLIP = process.env.REELS4_KLIP ?? path.join(DIR, '..', '..', 'ciktilar', 'reels-mevsim');
const ANLATIM = path.join(DIR, 'ses-reels4');
const EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt';
const LOGO = path.join(DIR, '..', 'logo', 'cikti', 'acilis-dikey-sehir.mp4');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FONT = path.join(DIR, '..', '..', 'ornek', 'yazi');
fs.rmSync(YAZI, { recursive: true, force: true }); fs.mkdirSync(YAZI, { recursive: true });
const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
const SURE = JSON.parse(fs.readFileSync(path.join(ANLATIM, 'sureler.json'), 'utf8'));
const N = (n) => SURE[n - 1].sure;

// ---- sahneler: [id, klipte başlangıç, süre, dosya?]; 'gecis' kış ve yaz klibinin çapraz geçişi (aynı yol, aynı kamera) ----
const GECIS = { kis: 'gKis', yaz: 'gYaz', ofset: 1.8, sure: 1.2 }; // kış klibinin 1,8. sn'sinde başlar, 1,2 sn sürer
const GECIS_SURE = GECIS.ofset + 3.0;                                 // yaz klibi (3 sn) geçişin başından sonuna kadar
const SAHNE = [
  ['kArka', 0, 3.0], ['kTeker', 0, 3.0], ['kSaplan', 0, 3.5], ['k4L', 0, 4.5], ['kCam', 0, 3.4],
  ['gecis', 0, GECIS_SURE],
  ['yOrman', 0.4, 2.6], ['yEsnemez', 0.8, 2.6], ['yCimen', 0.2, 3.6],
  ['sDag', 0, 3.0], ['sTeker', 0, 3.0], ['sArka', 0, 4.0],
  ['kapanis', 0, 5.0, LOGO],
];
let t = 0; const BAS = {}, SN = {};
for (const [id, , s] of SAHNE) { BAS[id] = +t.toFixed(3); SN[id] = s; t += s; }
const TOPLAM = +t.toFixed(3);

// ---- anlatım: [cümle, video zamanı] ----
const ANL = [[1, BAS.kArka + 0.3], [2, BAS.kTeker + 0.25], [3, BAS.kSaplan + 0.05], [4, BAS.k4L + 0.3], [5, BAS.kCam + 0.2],
  [6, BAS.gecis + 1.3], [7, BAS.yOrman + 0.2], [8, BAS.yEsnemez + 0.2], [9, BAS.yCimen + 0.25],
  [10, BAS.sDag + 0.4], [11, BAS.sTeker + 0.3], [12, BAS.sArka + 1.6], [13, BAS.kapanis + 1.3]]
  .map(([n, bas]) => ({ n, bas: +bas.toFixed(3), sure: N(n) }));
ANL.forEach((a, i) => { if (i && a.bas < ANL[i - 1].bas + ANL[i - 1].sure - 0.02) console.log(`! anlatım ${a.n} öncekinin üstüne biniyor (${(ANL[i - 1].bas + ANL[i - 1].sure - a.bas).toFixed(2)} sn)`); });
const A = Object.fromEntries(ANL.map((a) => [a.n, a]));
const LENS = BAS.kTeker + 3.0 * 0.5;  // reels-mevsim-cek.mjs: kTeker lens 0,5
const SILECEK = BAS.kCam + 3.4 * 0.72; // kCam V tuşu 0,72

// ---- ekran yazıları ----
const EKRAN = { 4: "Saplandın mı? 4L'ye al, yüklen!" }; // TTS okunuşla yazıldı ("dört el'e"), ekranda 4L
const alt = (n, bit = null) => ({ ad: `alt${n}`, bas: A[n].bas, bit: +(bit ?? A[n].bas + A[n].sure + 0.25).toFixed(2), html: `<div class="alt">${EKRAN[n] ?? SURE[n - 1].metin}</div>` });
const etiket = (ad, bas, bit, yazi) => ({ ad, bas: +bas.toFixed(2), bit: +bit.toFixed(2), html: `<div class="etiket">${yazi}</div>` });
const son = (id) => BAS[id] + SN[id] - 0.05;
const YAZILAR = [
  { ad: 'kanca', bas: 0, bit: BAS.kTeker - 0.05, html: "<div class=\"kanca orta\">AĞRI'NIN KIŞINDA<br><span>KÖYE ÇIKABİLİR<br>MİSİN?</span></div>" },
  etiket('e1', BAS.kTeker + 0.12, son('kSaplan'), 'Kış · köy yolu'), // açılış yazısı bitince (ikisi aynı yükseklikte)
  alt(2), alt(3), alt(4), alt(5),
  { ad: 'dortL', bas: +(A[4].bas + 1.25).toFixed(2), bit: +(BAS.k4L + 4.1).toFixed(2), html: '<div class="kanca buyuk"><span>4L</span></div>' },
  alt(6),
  etiket('e2', BAS.gecis + GECIS.ofset + GECIS.sure, son('yOrman'), 'Yaz · Yiğityatağı dağı'),
  alt(7, BAS.yEsnemez - 0.05), alt(8, BAS.yCimen - 0.05), alt(9),
  etiket('e3', BAS.yEsnemez + 0.12, son('yEsnemez'), 'Esnemez köyü'),
  etiket('e4', BAS.yCimen + 0.12, son('yCimen'), "Ağrı Dağı eteği"),
  etiket('e5', BAS.sDag + 0.12, son('sArka'), 'Sonbahar'),
  alt(10), alt(11),
  { ad: 'cikacak', bas: A[12].bas, bit: son('sArka'), html: '<div class="kanca ust"><span>ÇIKACAK MI?</span></div>' },
  { ad: 'platform', bas: BAS.kapanis + 2.9, bit: TOPLAM, html: '<div class="platform">Web · Android · iPhone</div>' },
];
const b64 = (f) => fs.readFileSync(f).toString('base64');
const CSS = `@font-face{font-family:Y;src:url(data:font/ttf;base64,${b64('C:/Windows/Fonts/bahnschrift.ttf')}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64(path.join(FONT, 'BarlowSemiCondensed-SemiBold.ttf'))}) format('truetype');font-weight:600}
html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Y,'Segoe UI Emoji';font-stretch:75%}
.kanca{position:absolute;left:0;right:0;top:430px;text-align:center;color:#fff;font-weight:700;font-size:118px;line-height:1.0;
  text-shadow:0 6px 0 rgba(0,0,0,.55),0 0 40px rgba(0,0,0,.7)}
.kanca.orta{font-size:104px;top:300px}.kanca.ust{top:380px;font-size:112px}.kanca.buyuk{font-size:220px;top:440px}
.kanca span{color:#f5b041}
.alt{position:absolute;left:70px;right:70px;top:1250px;text-align:center;color:#fff;font-weight:600;font-size:58px;line-height:1.18;
  text-shadow:0 0 6px #000,0 0 3px #000,0 3px 14px rgba(0,0,0,.9)}
.etiket{position:absolute;left:60px;top:290px;color:#fff;font-weight:600;font-size:46px;letter-spacing:.03em;padding:10px 26px 10px 22px;
  background:rgba(10,12,20,.58);border-left:9px solid #f5b041;border-radius:3px}
.platform{position:absolute;left:0;right:0;top:1200px;text-align:center;font-family:BS;font-weight:600;font-size:52px;color:#fff;letter-spacing:.04em;
  text-shadow:0 0 12px rgba(0,0,0,.8),0 2px 4px #000}`;
for (const y of YAZILAR) {
  const html = path.join(YAZI, `${y.ad}.html`), png = path.join(YAZI, `${y.ad}.png`);
  fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${y.html}</body></html>`);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1920',
    '--default-background-color=00000000', '--virtual-time-budget=1500', `--screenshot=${png}`, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(html);
}
console.log(`✓ ${YAZILAR.length} ekran yazısı · toplam ${TOPLAM.toFixed(1)} sn`);

// ---- görüntü ----
const girdi = [], vf = [], af = [];
const ekle = (...a) => { girdi.push(...a); return girdi.filter((x) => x === '-i').length - 1; };
const klip = (id) => { const f = path.join(KLIP, `${id}.mp4`); if (!fs.existsSync(f)) throw new Error(`klip yok: ${id}`); return f; };
SAHNE.forEach(([id, b, s, dosya], i) => {
  if (id === 'gecis') { // kış → yaz çapraz geçiş
    const jk = ekle('-i', klip(GECIS.kis)), jy = ekle('-i', klip(GECIS.yaz));
    const kSure = GECIS.ofset + GECIS.sure;
    vf.push(`[${jk}:v]trim=duration=${kSure},setpts=PTS-STARTPTS,scale=1080:1920,setsar=1,fps=30[gk]`);
    vf.push(`[${jy}:v]trim=duration=${(GECIS_SURE - GECIS.ofset).toFixed(3)},setpts=PTS-STARTPTS,scale=1080:1920,setsar=1,fps=30[gy]`);
    vf.push(`[gk][gy]xfade=transition=fade:duration=${GECIS.sure}:offset=${GECIS.ofset}[k${i}]`);
    return;
  }
  const f = dosya ?? klip(id);
  if (b < -0.001 || b + s > sure(f) + 0.04) throw new Error(`${id}: klipte ${b.toFixed(2)}–${(b + s).toFixed(2)} yok (klip ${sure(f).toFixed(2)} sn)`);
  const j = ekle('-i', f);
  vf.push(`[${j}:v]trim=start=${Math.max(0, b).toFixed(3)}:duration=${s.toFixed(3)},setpts=PTS-STARTPTS,scale=1080:1920,setsar=1,fps=30[k${i}]`);
});
vf.push(`${SAHNE.map((_, i) => `[k${i}]`).join('')}concat=n=${SAHNE.length}:v=1:a=0[g0]`);
let sonEt = 'g0';
YAZILAR.forEach((y, i) => {
  const j = ekle('-loop', '1', '-t', String(TOPLAM), '-i', path.join(YAZI, `${y.ad}.png`));
  const giris = y.bas <= 0 ? '' : `fade=in:st=${y.bas}:d=0.15:alpha=1,`;
  const cikis = y.bit >= TOPLAM - 0.01 ? '' : `fade=out:st=${(y.bit - 0.15).toFixed(3)}:d=0.15:alpha=1,`;
  vf.push(`[${j}:v]format=rgba,${giris}${cikis}null[y${i}]`);
  vf.push(`[${sonEt}][y${i}]overlay=0:0:enable='between(t,${y.bas},${y.bit})'[g${i + 1}]`); sonEt = `g${i + 1}`;
});
vf.push(`[${sonEt}]fade=out:st=${(TOPLAM - 0.6).toFixed(2)}:d=0.6[vson]`);

// ---- ses: anlatım, kışta tipi, yazda ve dağda rüzgâr, merceğe çamur, silecek; kapanışta logo vuruşu ----
fs.mkdirSync(CIKTI, { recursive: true });
const karisim = [];
const z0 = ekle('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anullsrc=channel_layout=mono:sample_rate=44100');
af.push(`[${z0}:a]anull[taban]`); karisim.push('[taban]');
let e = 0; const ef = (zincir) => { af.push(`${zincir}[e${e}]`); karisim.push(`[e${e}]`); e++; };
const sesDosya = (yol, bas, zz = 'anull', dongu = false) => { const j = dongu ? ekle('-stream_loop', '-1', '-i', yol) : ekle('-i', yol); ef(`[${j}:a]aresample=44100,aformat=channel_layouts=mono,${zz},adelay=${Math.round(bas * 1000)}`); };
const kazanc = (yol, hedef = -15.5) => {
  const o = spawnSync('ffmpeg', ['-hide_banner', '-i', yol, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const ort = Number(/mean_volume: (-?[\d.]+) dB/.exec(o)?.[1]), tepe = Number(/max_volume: (-?[\d.]+) dB/.exec(o)?.[1]);
  return Number.isFinite(ort) ? Math.min(hedef - ort, -1 - tepe).toFixed(1) : '0';
};
for (const a of ANL) { const y = path.join(ANLATIM, `cumle-${a.n}.wav`); sesDosya(y, a.bas, `volume=${kazanc(y, -14.5)}dB`); }
const ortam = (ad, bas, sn, v) => sesDosya(path.join(EFEKT, ad), bas, `atrim=0:${sn.toFixed(2)},asetpts=PTS-STARTPTS,afade=in:d=0.4,afade=out:st=${(sn - 0.6).toFixed(2)}:d=0.6,volume=${v}`, true);
ortam('tipi.wav', 0, BAS.gecis + GECIS.ofset + 0.6, 0.22);                         // kış: tipi
ortam('ruzgar.wav', BAS.gecis + GECIS.ofset, BAS.sDag - BAS.gecis - GECIS.ofset + 0.3, 0.12); // yaz
ortam('ruzgar.wav', BAS.sDag, BAS.kapanis - BAS.sDag + 0.3, 0.16);                   // sonbahar dağ
sesDosya(path.join(EFEKT, 'pof.wav'), LENS - 0.02, 'volume=0.9');                     // merceğe çamur
sesDosya(path.join(EFEKT, 'su.wav'), LENS - 0.05, 'atrim=0:0.7,afade=out:st=0.4:d=0.3,volume=0.5');
sesDosya(path.join(EFEKT, 'gicirti.wav'), SILECEK, 'atrim=0:0.8,afade=out:st=0.5:d=0.3,volume=0.35'); // silecek
sesDosya(path.join(EFEKT, 'darbe.wav'), BAS.kapanis + 0.45, 'volume=0.8');
af.push(`${karisim.join('')}amix=inputs=${karisim.length}:normalize=0:duration=first,atrim=0:${TOPLAM},alimiter=limit=0.89:level=false[ses]`);

const CIK = path.join(CIKTI, 'rota-agri-reels4.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...girdi, '-filter_complex', [...vf, ...af].join(';'), '-map', '[vson]', '-map', '[ses]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100',
  '-t', String(TOPLAM), '-movflags', '+faststart', CIK], { stdio: 'inherit' });
// ses düzeyi -14 LUFS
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
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(LENS + 0.6), '-i', CIK, '-frames:v', '1', '-q:v', '2', path.join(CIKTI, 'kapak.jpg')]);
const dk = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
fs.writeFileSync(path.join(CIKTI, 'zaman.txt'), [`Toplam: ${dk(TOPLAM)}`, ...SAHNE.map(([id]) => `${dk(BAS[id])}  ${id}`)].join('\n') + '\n');
console.log(`✓ ${CIK} (${TOPLAM.toFixed(1)} sn)`);
