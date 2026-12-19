// 3. Reels (2026-12-18, ~50 sn, 1080x1920). Kullanıcının kare kare onayladığı senaryo (cikti/reels3/senaryo-kareler.png):
//   "Bu oyunda sadece araba sürmüyorsun…" (büfe, sessiz) → "Xwedê ji te razî be, apo. Ez ê ji bîr nekim." (r3Tesekkur: aynı sohbet, yeni oturuş)
//   → Doğubayazıt ve Ağrı Dağı, ilçe adları → mahalle / köy / ev (kelimelere göre kesme) → köy yolunda Lüks SUV → Apo'nun üç öğüdü
//   (anlatım yok, öğütler arası duraksama: a31c) → AVM önünde Lüks GT → av (tavşan, keklik) → Av Bayii "+470 ₺" → yeni Oto Galeri
//   vitrini → logo. Ton ve yazılar ilk Reels'teki gibi (Orus, reklam dili, Bahnschrift, amber). Müziği kullanıcı Instagram'da ekler.
// Klipler (C:\agridaoyun-tanitim): YEREL=1 node araclar/tanitim-cek.mjs --video --sahne r3Kanca,r3Dag,r3Mahalle,r3Koy,r3Ev,r3KoyYol,
//   r3Tesekkur,r3Ogut,r3Avm,r3AvTavsan,r3AvKeklik,r3Bayi,r3Galeri
// Anlatım: node tanitim/video/ses.mjs --liste reels3 --stil reels3 --ses Orus --anahtar .gemini-key-4, sonra
//   --yalniz-bol --kesim 2.03,3.73,7.74,11.37,13.49,15.30,18.93,21.46,23.29,25.50
// Kullanım: node tanitim/video/reels3.mjs → cikti/reels3/rota-agri-reels3.mp4, kapak.jpg, zaman.txt
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti', 'reels3'), YAZI = path.join(CIKTI, 'yazilar');
const KLIP = process.env.TANITIM_KLIP ?? 'C:/agridaoyun-tanitim/ciktilar/tanitim/video';
const SES = 'C:/agridaoyun-tanitim/ornek/ses/konusma/cay-ocagi';
const ANLATIM = path.join(DIR, 'ses-reels3');
const EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt';
const LOGO = path.join(DIR, '..', 'logo', 'cikti', 'acilis-dikey-sehir.mp4');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FONT = path.join(DIR, '..', '..', 'ornek', 'yazi');
fs.rmSync(YAZI, { recursive: true, force: true }); fs.mkdirSync(YAZI, { recursive: true });
const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
const SURE = JSON.parse(fs.readFileSync(path.join(ANLATIM, 'sureler.json'), 'utf8'));
const N = (n) => SURE[n - 1].sure;

// ---- sohbet zamanları (tanitim-cek.mjs <id>-zaman.json: kare kare konuşulan satır; atla = klibin sohbetteki başı) ----
const zaman = (id) => JSON.parse(fs.readFileSync(path.join(KLIP, `${id}-zaman.json`), 'utf8'));
const satirBas = (z, satir) => { const i = z.satir.indexOf(satir); if (i < 0) throw new Error(`satır yok: ${satir}`); return i / z.fps; }; // klip içinde
const zTes = zaman('r3Tesekkur'), zOgut = zaman('r3Ogut');
const O14 = satirBas(zTes, 'o14'), O14S = sure(path.join(SES, 'o14.mp3'));
const A31 = satirBas(zOgut, 'a31c'), A31S = sure(path.join(SES, 'a31c.mp3'));
const OGUT_BAS = [0.09, 2.03, 4.58]; // a31c içinde öğütlerin başı (a31b'nin iki duraklamasına 0,6'şar sn eklendi)

// ---- sahneler: [id, klipte başlangıç, süre, dosya?] ----
const MAH = 0.15 + 1.15, KOY = 0.93, EV = N(4) - 2.08 + 0.45;            // "mahalle mahalle," | "köy köy," | "ev ev oyuna koyduk."
const SAHNE = [
  ['r3Kanca', 0, 3.4],
  ['r3Tesekkur', Math.max(0, O14 - 0.3), O14S + 0.75],
  ['r3Dag', 0, 4.95],
  ['r3Mahalle', 0.2, MAH], ['r3Koy', 0.3, KOY], ['r3Ev', 0.1, EV],
  ['r3KoyYol', 0.2, 2.6],
  ['r3Ogut', Math.max(0, A31 - 2.45), 2.45 + A31S + 0.55],
  ['r3Avm', 0.4, 4.0],
  ['r3AvTavsan', 0, 3.05], ['r3AvKeklik', 0.45, 2.85],
  ['r3Bayi', 0, 2.9],
  ['r3Galeri', 0, 4.6],
  ['kapanis', 0, 5.0, LOGO],
];
let t = 0; const BAS = {}, KB = {};
for (const [id, b, s] of SAHNE) { BAS[id] = +t.toFixed(3); KB[id] = b; t += s; }
const TOPLAM = +t.toFixed(3);
const KLIP_T = (id, klipZamani) => BAS[id] + klipZamani - KB[id]; // klip içi zaman → video zamanı

// ---- anlatım: [cümle, video zamanı] ----
const ANL = [[1, BAS.r3Kanca + 0.35], [2, BAS.r3Dag + 0.15], [3, BAS.r3Dag + 0.15 + N(2) + 0.02], [4, BAS.r3Mahalle + 0.1], [5, BAS.r3KoyYol + 0.15],
  [6, BAS.r3Ogut + 0.2], [7, BAS.r3Avm + 0.25], [8, BAS.r3AvTavsan + 0.05], [9, BAS.r3Bayi + 0.15], [10, BAS.r3Galeri + 0.3], [11, BAS.kapanis + 1.3]]
  .map(([n, bas]) => ({ n, bas: +bas.toFixed(3), sure: N(n) }));
ANL.forEach((a, i) => { if (i && a.bas < ANL[i - 1].bas + ANL[i - 1].sure - 0.02) console.log(`! anlatım ${a.n} öncekinin üstüne biniyor (${(ANL[i - 1].bas + ANL[i - 1].sure - a.bas).toFixed(2)} sn)`); });
const A = Object.fromEntries(ANL.map((a) => [a.n, a]));
const OGUT0 = KLIP_T('r3Ogut', A31); // ilk öğüdün sesi
const ATES1 = KLIP_T('r3AvTavsan', 3.4 * 0.6), ATES2 = KLIP_T('r3AvKeklik', 3.4 * 0.45); // tanitim-cek.mjs: tavşan u = 0,6, keklik 0,45'te ateş

// ---- ekran yazıları (ilk Reels'in dili: Bahnschrift, amber; konuşma altyazıları 2. Reels'teki gibi) ----
const alt = (n, bit = null) => ({ ad: `alt${n}`, bas: A[n].bas, bit: +(bit ?? A[n].bas + A[n].sure + 0.25).toFixed(2), html: `<div class="alt">${SURE[n - 1].metin}</div>` });
const etiket = (ad, id, yazi, bitId = null) => ({ ad, bas: +(BAS[id] + 0.12).toFixed(2), bit: +((bitId ? BAS[bitId] + SAHNE.find((s) => s[0] === bitId)[2] : BAS[id] + SAHNE.find((s) => s[0] === id)[2]) - 0.05).toFixed(2), html: `<div class="etiket">${yazi}</div>` });
const dlg = (ad, bas, bit, kim, ku, tr) => ({ ad, bas: +bas.toFixed(3), bit: +bit.toFixed(3), html: `<div class="dlg"><div class="ad ${kim}">${kim === 'apo' ? 'APO' : 'TU'}</div><div class="ku">${ku}</div><div class="tr">${tr}</div></div>` });
const OGUT = [['Rêya mezin bernede,', 'Ana yoldan ayrılma,'], ['ya ku ne karê te be pirs neke,', 'seni ilgilendirmeyeni sorma,'], ['û hêrsa xwe heta sibê bihêle.', 'öfkeni sabaha bırak.']];
const ogutListe = (n) => `<div class="dlg liste"><div class="ad apo">APO · SÊ ŞÎRET</div>${OGUT.slice(0, n).map(([ku, tr], i) => `<div class="og"><span class="no">${i + 1}</span><div><div class="ku">${ku}</div><div class="tr">${tr}</div></div></div>`).join('')}</div>`;
const ILCE = [['ilce1', 0, 'DOĞUBAYAZIT'], ['ilce2', 0.78, 'AĞRI MERKEZ'], ['ilce3', 1.82, 'PATNOS'], ['ilce4', 2.35, '<span class="ince">VE DAHA NİCELERİ…</span>']];
const YAZILAR = [
  { ad: 'kanca', bas: 0, bit: BAS.r3Tesekkur - 0.05, html: '<div class="kanca orta"><span>BU OYUNDA SADECE</span><br>ARABA SÜRMÜYORSUN…</div>' },
  dlg('o14', KLIP_T('r3Tesekkur', O14), KLIP_T('r3Tesekkur', O14) + O14S + 0.35, 'tu', 'Xwedê ji te razî be, apo. Ez ê ji bîr nekim.', 'Allah senden razı olsun amca. Unutmayacağım.'),
  alt(2), ...ILCE.map(([ad, d, y], i) => ({ ad, bas: +(A[3].bas + d).toFixed(2), bit: +(BAS.r3Mahalle - 0.05).toFixed(2), html: `<div class="ilce" style="top:${560 + i * 128}px">${y}</div>` })),
  alt(4), alt(5), etiket('e1', 'r3KoyYol', 'Esnemez köyü'),
  alt(6),
  ...OGUT.map((_, i) => ({ ad: `og${i + 1}`, bas: +(OGUT0 + OGUT_BAS[i]).toFixed(3), bit: +(i < 2 ? OGUT0 + OGUT_BAS[i + 1] : BAS.r3Avm - 0.05).toFixed(3), html: ogutListe(i + 1) })),
  { ad: 'piyasa', bas: BAS.r3Avm + 0.2, bit: BAS.r3AvTavsan - 0.05, html: '<div class="kanca ust"><span>AVM ÖNÜNDE</span><br>PİYASA 😎</div>' },
  alt(7), etiket('e2', 'r3Avm', 'Doğubayazıt AVM'),
  alt(8), etiket('e3', 'r3AvTavsan', 'Av · Yiğityatağı dağı', 'r3AvKeklik'),
  { ad: 'para', bas: BAS.r3Bayi + 1.25, bit: BAS.r3Galeri - 0.05, html: '<div class="kanca buyuk"><span>+470 ₺</span></div>' },
  alt(9), etiket('e4', 'r3Bayi', 'Av Bayii · çarşı'),
  { ad: 'galeri', bas: BAS.r3Galeri + 0.2, bit: BAS.kapanis - 0.05, html: '<div class="kanca ust"><span>OTO GALERİ</span><br>SON MODEL ARABALAR</div>' },
  alt(10),
  { ad: 'platform', bas: BAS.kapanis + 2.9, bit: TOPLAM, html: '<div class="platform">Web · Android · iPhone</div>' },
];
const b64 = (f) => fs.readFileSync(f).toString('base64');
const CSS = `@font-face{font-family:Y;src:url(data:font/ttf;base64,${b64('C:/Windows/Fonts/bahnschrift.ttf')}) format('truetype');font-weight:300 700;font-stretch:75% 100%}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64(path.join(FONT, 'BarlowSemiCondensed-Bold.ttf'))}) format('truetype');font-weight:700}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64(path.join(FONT, 'BarlowSemiCondensed-SemiBold.ttf'))}) format('truetype');font-weight:600}
@font-face{font-family:BC;src:url(data:font/ttf;base64,${b64(path.join(FONT, 'BarlowCondensed-Bold.ttf'))}) format('truetype');font-weight:700}
html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Y,'Segoe UI Emoji';font-stretch:75%}
.kanca{position:absolute;left:0;right:0;top:430px;text-align:center;color:#fff;font-weight:700;font-size:118px;line-height:1.0;
  text-shadow:0 6px 0 rgba(0,0,0,.55),0 0 40px rgba(0,0,0,.7)}
.kanca.orta{font-size:104px;top:330px}.kanca.ust{top:410px;font-size:100px}.kanca.buyuk{font-size:190px;top:470px}
.kanca span{color:#f5b041}
.ilce{position:absolute;left:0;right:0;text-align:center;color:#fff;font-weight:700;font-size:112px;letter-spacing:.06em;line-height:1;
  text-shadow:0 6px 0 rgba(0,0,0,.5),0 0 36px rgba(0,0,0,.75)}
.ilce .ince{font-size:60px;letter-spacing:.16em;color:#f5b041}
.alt{position:absolute;left:70px;right:70px;top:1250px;text-align:center;color:#fff;font-weight:600;font-size:58px;line-height:1.18;
  text-shadow:0 0 6px #000,0 0 3px #000,0 3px 14px rgba(0,0,0,.9)}
.etiket{position:absolute;left:60px;top:290px;color:#fff;font-weight:600;font-size:46px;letter-spacing:.03em;padding:10px 26px 10px 22px;
  background:rgba(10,12,20,.58);border-left:9px solid #f5b041;border-radius:3px}
.platform{position:absolute;left:0;right:0;top:1200px;text-align:center;font-family:BS;font-weight:600;font-size:52px;color:#fff;letter-spacing:.04em;
  text-shadow:0 0 12px rgba(0,0,0,.8),0 2px 4px #000}
.dlg{position:absolute;left:70px;right:70px;bottom:370px;text-align:center;font-family:BS}
.dlg .ad{font-weight:700;font-size:30px;letter-spacing:.28em;margin-bottom:10px;text-shadow:0 0 4px #000,0 1px 4px #000}
.dlg .ad.apo{color:#f0b64a}.dlg .ad.tu{color:#7cc8ff}
.dlg .ku{color:#fff;font-weight:700;font-size:56px;line-height:1.18;text-shadow:0 2px 5px #000,0 0 3px #000,0 0 14px rgba(0,0,0,.7)}
.dlg .tr{color:#ffe08a;font-weight:600;font-size:42px;line-height:1.2;margin-top:6px;text-shadow:0 2px 5px #000,0 0 3px #000,0 0 12px rgba(0,0,0,.7)}
.dlg.liste{text-align:left;left:110px;right:80px}.dlg.liste .ad{text-align:left}
.og{display:flex;align-items:flex-start;gap:24px;margin-top:18px}
.og .no{font-family:BC;font-weight:700;font-size:84px;line-height:.9;color:#f0b64a;min-width:44px;text-align:center;text-shadow:0 2px 6px #000}
.og .ku{font-size:52px}.og .tr{font-size:40px}`;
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
SAHNE.forEach(([id, b, s, dosya], i) => {
  const f = dosya ?? path.join(KLIP, `${id}.mp4`);
  if (!fs.existsSync(f)) throw new Error(`klip yok: ${id}`);
  if (b < -0.001 || b + s > sure(f) + 0.04) throw new Error(`${id}: klipte ${b.toFixed(2)}–${(b + s).toFixed(2)} yok (klip ${sure(f).toFixed(2)} sn)`);
  const j = ekle('-i', f);
  vf.push(`[${j}:v]trim=start=${Math.max(0, b).toFixed(3)}:duration=${s.toFixed(3)},setpts=PTS-STARTPTS,scale=1080:1920,setsar=1,fps=30[k${i}]`);
});
vf.push(`${SAHNE.map((_, i) => `[k${i}]`).join('')}concat=n=${SAHNE.length}:v=1:a=0[g0]`);
let son = 'g0';
YAZILAR.forEach((y, i) => {
  const j = ekle('-loop', '1', '-t', String(TOPLAM), '-i', path.join(YAZI, `${y.ad}.png`));
  const giris = y.bas <= 0 ? '' : `fade=in:st=${y.bas}:d=0.15:alpha=1,`;
  const cikis = y.bit >= TOPLAM - 0.01 ? '' : `fade=out:st=${(y.bit - 0.15).toFixed(3)}:d=0.15:alpha=1,`;
  vf.push(`[${j}:v]format=rgba,${giris}${cikis}null[y${i}]`);
  vf.push(`[${son}][y${i}]overlay=0:0:enable='between(t,${y.bas},${y.bit})'[g${i + 1}]`); son = `g${i + 1}`;
});
vf.push(`[${son}]fade=out:st=${(TOPLAM - 0.6).toFixed(2)}:d=0.6[vson]`);

// ---- ses: anlatım, konuşmalar (oyunun kayıtları), silah sesleri, para, rüzgâr; kapanışta logo vuruşu ----
fs.mkdirSync(CIKTI, { recursive: true });
const wav = (ad, sn, f) => { // f(t, i) → örnek (−1..1); 44,1 kHz mono
  const sr = 44100, n = Math.round(sn * sr), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(f(i / sr, i) * 32767))), 44 + i * 2);
  const yol = path.join(CIKTI, `${ad}.wav`); fs.writeFileSync(yol, b); return yol;
};
// silah: keskin çatlama + gövde (süzülmüş gürültü) + alçak vuruş + dağda yankılar (gecikmeli, boğuk); çifte daha boğuk ve dolgun
const silah = (ad, { catla = 1, govdeTau = 0.12, kesim = 0.18, yanki = [[0.34, 0.32], [0.74, 0.17], [1.25, 0.08]] }) => {
  let tohum = 11, lp = 0, lp2 = 0;
  const rnd = () => ((tohum = (tohum * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  const kaynak = new Float32Array(Math.round(2.4 * 44100));
  for (let i = 0; i < kaynak.length; i++) {
    const tt = i / 44100, g = rnd();
    lp += (g - lp) * kesim; lp2 += (lp - lp2) * 0.05;
    kaynak[i] = catla * g * Math.exp(-tt / 0.004) * 0.9 + lp * 2.2 * Math.exp(-tt / govdeTau) + Math.sin(2 * Math.PI * 52 * tt) * Math.exp(-tt / 0.09) * 0.7 + lp2 * 3 * Math.exp(-tt / 0.7) * 0.25;
  }
  return wav(ad, 2.4, (tt, i) => { let v = kaynak[i]; for (const [d, a] of yanki) { const j = i - Math.round(d * 44100); if (j >= 0) v += kaynak[j] * a * (j > 2000 ? 0.7 : 0.25); } return Math.tanh(v * 0.9) * 0.95; });
};
const para = wav('para', 0.9, (tt) => { const a = (f, b0) => (tt < b0 ? 0 : Math.sin(2 * Math.PI * f * (tt - b0)) * Math.exp(-(tt - b0) / 0.22)); return 0.32 * (a(1568, 0) + 0.6 * a(3136, 0) + a(2093, 0.085) + 0.5 * a(4186, 0.085)); });

const karisim = [];
const z0 = ekle('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anullsrc=channel_layout=mono:sample_rate=44100');
af.push(`[${z0}:a]anull[taban]`); karisim.push('[taban]');
let e = 0; const ef = (zincir) => { af.push(`${zincir}[e${e}]`); karisim.push(`[e${e}]`); e++; };
const sesDosya = (yol, bas, zz = 'anull') => { const j = ekle('-i', yol); ef(`[${j}:a]aresample=44100,aformat=channel_layouts=mono,${zz},adelay=${Math.round(bas * 1000)}`); };
const kazanc = (yol, hedef = -15.5) => {
  const o = spawnSync('ffmpeg', ['-hide_banner', '-i', yol, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const ort = Number(/mean_volume: (-?[\d.]+) dB/.exec(o)?.[1]), tepe = Number(/max_volume: (-?[\d.]+) dB/.exec(o)?.[1]);
  return Number.isFinite(ort) ? Math.min(hedef - ort, -1 - tepe).toFixed(1) : '0';
};
for (const a of ANL) { const y = path.join(ANLATIM, `cumle-${a.n}.wav`); sesDosya(y, a.bas, `volume=${kazanc(y, -14.5)}dB`); }
{ const y = path.join(SES, 'o14.mp3'); sesDosya(y, KLIP_T('r3Tesekkur', O14), `volume=${kazanc(y)}dB`); }
{ const y = path.join(SES, 'a31c.mp3'); sesDosya(y, OGUT0, `volume=${kazanc(y)}dB`); }
sesDosya(silah('tufek', { catla: 1.1, govdeTau: 0.1, kesim: 0.22 }), ATES1, 'volume=0.85');
sesDosya(silah('cifte', { catla: 0.7, govdeTau: 0.17, kesim: 0.12, yanki: [[0.3, 0.3], [0.68, 0.16], [1.15, 0.08]] }), ATES2, 'volume=0.9');
sesDosya(para, BAS.r3Bayi + 1.25, 'volume=0.7');
const ruzgar = (bas, sn, v) => sesDosya(path.join(EFEKT, 'ruzgar.wav'), bas, `atrim=0:${sn.toFixed(2)},asetpts=PTS-STARTPTS,afade=in:d=0.4,afade=out:st=${(sn - 0.5).toFixed(2)}:d=0.5,volume=${v}`);
ruzgar(BAS.r3Tesekkur, BAS.r3Dag - BAS.r3Tesekkur + 0.3, 0.12);                       // büfede yol kenarı
ruzgar(BAS.r3Koy, BAS.r3Ogut - BAS.r3Koy + 0.3, 0.1);                               // köy
ruzgar(BAS.r3Ogut, BAS.r3Avm - BAS.r3Ogut + 0.2, 0.12);                              // Apo
ruzgar(BAS.r3AvTavsan, BAS.r3Bayi - BAS.r3AvTavsan + 0.2, 0.16);                     // dağ
sesDosya(path.join(EFEKT, 'darbe.wav'), BAS.kapanis + 0.45, 'volume=0.8');
af.push(`${karisim.join('')}amix=inputs=${karisim.length}:normalize=0:duration=first,atrim=0:${TOPLAM},alimiter=limit=0.89:level=false[ses]`);

const CIK = path.join(CIKTI, 'rota-agri-reels3.mp4');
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
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(BAS.r3Galeri + 1.0), '-i', CIK, '-frames:v', '1', '-q:v', '2', path.join(CIKTI, 'kapak.jpg')]);
const dk = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
fs.writeFileSync(path.join(CIKTI, 'zaman.txt'), [`Toplam: ${dk(TOPLAM)}`, ...SAHNE.map(([id]) => `${dk(BAS[id])}  ${id}`)].join('\n') + '\n');
console.log(`✓ ${CIK} (${TOPLAM.toFixed(1)} sn)`);
