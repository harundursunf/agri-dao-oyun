// 2. Reels "Rota: Starbucks Doğubayazıt ☕" (2026-12-17, ~57 sn, 1080x1920). Kullanıcının onayladığı senaryo:
//   müzik bölümü (0 → varış): anlatıcı (ilk Reels'teki Orus, reklam tonu) + yenilikler: siyah Hiper Sport, Sportif Hatch kokpiti
//   (oyunun kabin kamerası), saray dışı/içi, zindan, Iğdır yolu. Müziği kullanıcı Instagram'da ekler, varışta biter.
//   Apo bölümü (anlatım yok): motor durur, adam Apo'ya yürür (Apo seslenir), karşılıklı oturup susarlar, adam öğüt ister, Apo
//   "Baş e, lawo. Guh bide." deyip üç öğüdü verir (ekranda birikir), adam teşekkür eder, Apo "Û li rê hêdî bajo, lawo!", motor
//   gazı kökler (yazı yok), logo + anlatıcı "Rota Ağrı. Çok yakında."
// Klipler (C:\agridaoyun-tanitim): YEREL=1 node araclar/tanitim-cek.mjs --video --sahne sKanca,sMotor,sKokpit,sSaray,sSarayIc,sZindan,
//   sYol,sVaris,sYuru,sSohbetC1,sSohbetB1,sSohbetA,sSohbetB2,sSohbetC2,sKalkis
// Anlatım: node tanitim/video/ses.mjs --liste starbucks --stil starbucks --ses Orus --anahtar .gemini-key-4 (sonra --yalniz-bol --kesim …)
// Kullanım: node tanitim/video/starbucks.mjs → cikti/starbucks/starbucks-reels.mp4, kapak.jpg, zaman.txt
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti', 'starbucks'), YAZI = path.join(CIKTI, 'yazilar');
const KLIP = process.env.TANITIM_KLIP ?? 'C:/agridaoyun-tanitim/ciktilar/tanitim/video';
const SES = 'C:/agridaoyun-tanitim/ornek/ses/konusma/cay-ocagi'; // sus.mp3 ve a31b.mp3 (öğütler) yalnız tanıtım kopyasında
const ANLATIM = path.join(DIR, 'ses-starbucks');
const EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt';
const LOGO = path.join(DIR, '..', 'logo', 'cikti', 'acilis-dikey-sehir.mp4');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FONT = path.join(DIR, '..', '..', 'ornek', 'yazi');
fs.rmSync(YAZI, { recursive: true, force: true }); fs.mkdirSync(YAZI, { recursive: true });
const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));

// ---- sohbetin zaman çizelgesi (tanitim-cek.mjs <id>-zaman.json; 'sus' başı = 0) ----
const zaman = (id) => JSON.parse(fs.readFileSync(path.join(KLIP, `${id}-zaman.json`), 'utf8'));
const Z = ['sSohbetC1', 'sSohbetB1', 'sSohbetA', 'sSohbetB2', 'sSohbetC2'].map(zaman);
const ilk = (satir) => { for (const z of Z) { const i = z.satir.indexOf(satir); if (i >= 0) return z.atla + i / z.fps; } throw new Error(`satır yok: ${satir}`); };
const T = Object.fromEntries(['o15', 'a23', 'a31b', 'o14', 'a32'].map((id) => [id, ilk(id)]));
const zC2 = Z[4], BITIS = (() => { const i = zC2.satir.findIndex((s, k) => k > 0 && s === null && zC2.satir[k - 1] === 'a32'); return i < 0 ? T.a32 + 2.5 : zC2.atla + i / zC2.fps; })();
const KES = 0.1; // konuşan değişmeden biraz önce kes
const klipSonu = (id, atla) => atla + sure(path.join(KLIP, `${id}.mp4`)) - 0.05;
// sohbet kesimleri (sohbet zamanında): C1 sus → B1 öğüt ister → A Apo → B2 teşekkür → C2 yavaş sür
const K1 = T.o15 - KES, K2 = T.a23 - KES, K3 = Math.min(T.o14 - KES, klipSonu('sSohbetA', 4.0)), K4 = T.a32 - KES, K5 = Math.min(BITIS - 0.15, T.a32 + sure(path.join(SES, 'a32.mp3')) + 0.4);
if (K3 < 12.6) throw new Error(`A açısı B2'ye yetişmiyor (${K3.toFixed(2)})`);

// ---- sahneler: [klip, klipte başlangıç, süre] ----
const SAHNE = [
  ['sKanca', 0, 3.5], ['sMotor', 0, 3.5], ['sKokpit', 0.1, 3.3], ['sSaray', 0.3, 3.4], ['sSarayIc', 0.2, 3.3], ['sZindan', 0.2, 2.6], ['sYol', 0.4, 3.4],
  ['sVaris', 0, 4.0], ['sYuru', 0, 3.2],
  ['sSohbetC1', 0, K1], ['sSohbetB1', K1 - 1.4, K2 - K1], ['sSohbetA', K2 - 4.0, K3 - K2], ['sSohbetB2', K3 - 12.6, K4 - K3], ['sSohbetC2', K4 - 16.4, K5 - K4],
  ['sKalkis', 0, 2.8],
  ['kapanis', 0, 5.0, LOGO],
];
let t = 0; const BAS = {};
for (const [id, , s] of SAHNE) { BAS[id] = +t.toFixed(3); t += s; }
const TOPLAM = +t.toFixed(3), S0 = BAS.sSohbetC1; // videoda sohbetin başı
const MUZIK_SON = BAS.sVaris;
console.log(`sohbet: o15 ${T.o15.toFixed(2)} a23 ${T.a23.toFixed(2)} a31b ${T.a31b.toFixed(2)} o14 ${T.o14.toFixed(2)} a32 ${T.a32.toFixed(2)} son ${BITIS.toFixed(2)} · müzik ${MUZIK_SON.toFixed(1)} sn'de biter · toplam ${TOPLAM.toFixed(1)} sn`);

// ---- anlatım (Orus): [cümle no, sahne, sahne başından] ----
const ANL = [[1, 'sKanca', 0.25], [2, 'sMotor', 0.15], [3, 'sKokpit', 0.15], [4, 'sSaray', 0.3], [5, 'sSarayIc', 0.3], [6, 'sZindan', 0.25], [7, 'sYol', 0.2], [8, 'kapanis', 1.3]]
  .map(([n, id, d]) => ({ n, bas: +(BAS[id] + d).toFixed(3), sure: sure(path.join(ANLATIM, `cumle-${n}.wav`)) }));
ANL.forEach((a, i) => { if (i && a.bas < ANL[i - 1].bas + ANL[i - 1].sure && a.n !== 8) console.log(`! anlatım ${a.n} öncekinin üstüne biniyor`); });

// ---- ekran yazıları ----
const SR = Object.fromEntries(['a0', 'o15', 'a23', 'a31b', 'o14', 'a32'].map((id) => [id, sure(path.join(SES, `${id}.mp3`))]));
const A0 = BAS.sYuru + 0.3; // Apo seslenir: adam ona doğru yürürken
const etiket = (ad, id, ust, alt) => ({ ad, bas: BAS[id] + 0.12, bit: BAS[id] + SAHNE.find((s) => s[0] === id)[2] - 0.05, html: `<div class="etiket">${ust ? `<div class="k">${ust}</div>` : ''}<div class="b">${alt}</div></div>` });
const altyazi = (ad, bas, bit, kim, ku, tr, sinif = '') => ({ ad, bas: +bas.toFixed(3), bit: +bit.toFixed(3),
  html: `<div class="alt ${sinif}"><div class="ad ${kim}">${kim === 'apo' ? 'APO' : 'TU'}</div><div class="ku">${ku}</div><div class="tr">${tr}</div></div>` });
// a31b'de üç öğüt söylendikçe alt alta birikir (sesteki duraklamalar: a31'in 2,84 · 4,18 · 6,13 sn'si; a31b 2,75'ten kesildi)
const OGUT = [['Rêya mezin bernede,', 'Ana yoldan ayrılma,', 0.09], ['ya ku ne karê te be pirs neke,', 'seni ilgilendirmeyeni sorma,', 1.43], ['û hêrsa xwe heta sibê bihêle.', 'öfkeni sabaha bırak.', 3.38]];
const ogutListe = (n) => `<div class="alt liste"><div class="ad apo">APO · SÊ ŞÎRET</div>${OGUT.slice(0, n).map(([ku, tr], i) => `<div class="og"><span class="no">${i + 1}</span><div><div class="ku">${ku}</div><div class="tr">${tr}</div></div></div>`).join('')}</div>`;
const G = (x) => S0 + x; // sohbet zamanı → video zamanı
const YAZILAR = [
  { ad: 'kanca', bas: 0, bit: BAS.sMotor - 0.05, html: '<div class="kanca"><div class="u">DOĞUBAYAZIT\'TA</div><div class="b">STARBUCKS\'A GİTTİK ☕</div></div>' },
  etiket('e1', 'sMotor', 'YENİ', 'MOTOSİKLETLER 🏍️'),
  etiket('e2', 'sKokpit', 'YENİ', 'KOKPİT KAMERASI'),
  etiket('e3', 'sSaray', 'İSHAK PAŞA SARAYI', 'BAŞTAN YAPILDI'),
  etiket('e4', 'sSarayIc', 'ARTIK', 'İÇİNE DE GİREBİLİYORSUN'),
  etiket('e5', 'sZindan', '', 'ZİNDANINA DA… 👀'),
  etiket('e6', 'sYol', 'ROTA', 'IĞDIR YOLU'),
  altyazi('a0', A0, A0 + SR.a0 + 0.35, 'apo', 'Lawo, were çayekê vexwe!', 'Oğlum, gel bir çay iç!'),
  altyazi('o15', G(T.o15), G(T.o15 + SR.o15 + 0.3), 'tu', 'Apo, şîretekê li min bike.', 'Amca, bana bir öğüt ver.'),
  altyazi('a23', G(T.a23), G(T.a31b) - 0.02, 'apo', 'Baş e, lawo. Guh bide.', 'Peki oğlum. Dinle.'),
  ...OGUT.map(([, , d], i) => ({ ad: `og${i + 1}`, bas: +G(T.a31b + d).toFixed(3), bit: +(i < 2 ? G(T.a31b + OGUT[i + 1][2]) : G(T.o14) - 0.05).toFixed(3), html: ogutListe(i + 1) })),
  altyazi('o14', G(T.o14), G(T.o14 + SR.o14 + 0.3), 'tu', 'Xwedê ji te razî be, apo. Ez ê ji bîr nekim.', 'Allah senden razı olsun amca. Unutmayacağım.'),
  altyazi('a32', G(T.a32), BAS.sKalkis + 0.7, 'apo', 'Û li rê hêdî bajo, lawo!', 'Ve yolda yavaş sür oğlum!', 'vurgu'),
  { ad: 'soru', bas: BAS.kapanis + 0.3, bit: TOPLAM, html: '<div class="soru">HERKES SORUYOR: <span>NE ZAMAN?</span></div>' },
  { ad: 'platform', bas: BAS.kapanis + 2.9, bit: TOPLAM, html: '<div class="platform">Web · Android · iPhone</div>' },
];
const b64 = (f) => fs.readFileSync(path.join(FONT, f)).toString('base64');
const CSS = `@font-face{font-family:BC;src:url(data:font/ttf;base64,${b64('BarlowCondensed-Bold.ttf')}) format('truetype');font-weight:700}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64('BarlowSemiCondensed-Bold.ttf')}) format('truetype');font-weight:700}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64('BarlowSemiCondensed-SemiBold.ttf')}) format('truetype');font-weight:600}
@font-face{font-family:BS;src:url(data:font/ttf;base64,${b64('BarlowSemiCondensed-Medium.ttf')}) format('truetype');font-weight:500}
html,body{margin:0;width:1080px;height:1920px;background:transparent}
.kanca,.etiket,.soru{position:absolute;left:40px;right:40px;top:300px;text-align:center;font-family:BC,'Segoe UI Emoji';color:#fff;
  text-shadow:0 5px 0 rgba(0,0,0,.45),0 0 34px rgba(0,0,0,.75),0 0 8px rgba(0,0,0,.6)}
.kanca .u{font-size:86px;color:#f5b041;letter-spacing:.02em;line-height:1}
.kanca .b{font-size:112px;line-height:1.02;margin-top:6px}
.etiket .k{font-family:BS;font-weight:700;font-size:40px;letter-spacing:.26em;color:#f5b041;margin-bottom:8px}
.etiket .b{font-size:100px;line-height:1.0}
.soru{top:420px;font-size:70px}.soru span{color:#f5b041}
.platform{position:absolute;left:0;right:0;top:1200px;text-align:center;font-family:BS;font-weight:600;font-size:52px;color:#fff;letter-spacing:.04em;
  text-shadow:0 0 12px rgba(0,0,0,.8),0 2px 4px #000}
.alt{position:absolute;left:70px;right:70px;bottom:370px;text-align:center;font-family:BS}
.alt .ad{font-weight:700;font-size:30px;letter-spacing:.28em;margin-bottom:10px;text-shadow:0 0 4px #000,0 1px 4px #000}
.alt .ad.apo{color:#f0b64a}.alt .ad.tu{color:#7cc8ff}
.alt .ku{color:#fff;font-weight:700;font-size:56px;line-height:1.18;text-shadow:0 2px 5px #000,0 0 3px #000,0 0 14px rgba(0,0,0,.7)}
.alt .tr{color:#ffe08a;font-weight:600;font-size:42px;line-height:1.2;margin-top:6px;text-shadow:0 2px 5px #000,0 0 3px #000,0 0 12px rgba(0,0,0,.7)}
.alt.vurgu .ku{font-size:74px}.alt.vurgu .tr{font-size:52px}
.alt.liste{text-align:left;left:110px;right:80px}
.alt.liste .ad{text-align:left}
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
console.log(`✓ ${YAZILAR.length} ekran yazısı`);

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

// ---- ses: anlatım (müzik bölümünde ve kapanışta), Apo bölümünde konuşmalar, rüzgâr, motor; kapanışta logo vuruşu ----
const karisim = [];
const z0 = ekle('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anullsrc=channel_layout=mono:sample_rate=44100');
af.push(`[${z0}:a]anull[taban]`); karisim.push('[taban]');
let e = 0; const ef = (zincir) => { af.push(`${zincir}[e${e}]`); karisim.push(`[e${e}]`); e++; };
const sesDosya = (yol, bas, zz = 'anull') => { const j = ekle('-i', yol); ef(`[${j}:a]aresample=44100,aformat=channel_layouts=mono,${zz},adelay=${Math.round(bas * 1000)}`); };
// konuşmaların düzeyi eşitlenir: TTS kayıtları cümleye göre 7 dB'e kadar farklı (o14, a32 kısıktı). Ortalama hedefe, tepe -1 dB'i aşmadan
const kazanc = (yol, hedef = -15.5) => {
  const o = spawnSync('ffmpeg', ['-hide_banner', '-i', yol, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const ort = Number(/mean_volume: (-?[\d.]+) dB/.exec(o)?.[1]), tepe = Number(/max_volume: (-?[\d.]+) dB/.exec(o)?.[1]);
  return Number.isFinite(ort) ? Math.min(hedef - ort, -1 - tepe).toFixed(1) : '0';
};
for (const a of ANL) { const y = path.join(ANLATIM, `cumle-${a.n}.wav`); sesDosya(y, a.bas, `volume=${kazanc(y, -14.5)}dB`); }
sesDosya(path.join(SES, 'a0.mp3'), A0, `volume=${kazanc(path.join(SES, 'a0.mp3'))}dB`);
for (const id of ['o15', 'a23', 'a31b', 'o14', 'a32']) { const y = path.join(SES, `${id}.mp3`); sesDosya(y, G(T[id]), `volume=${kazanc(y)}dB`); }
const ruzgarSure = BAS.kapanis + 0.6 - BAS.sVaris;
sesDosya(path.join(EFEKT, 'ruzgar.wav'), BAS.sVaris, `atrim=0:${ruzgarSure.toFixed(2)},asetpts=PTS-STARTPTS,afade=in:d=0.6,afade=out:st=${(ruzgarSure - 0.9).toFixed(2)}:d=0.9,volume=0.16`);
// motor (V4 süper sport, kodla): ateşleme frekansı f(t), faz toplanır; harmonikler + hafif kırpma + emme gürültüsü
fs.mkdirSync(CIKTI, { recursive: true });
const motorWav = (ad, sn, f, g) => {
  const sr = 44100, n = Math.round(sn * sr), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let faz = 0, gur = 0, tohum = 7;
  const rnd = () => ((tohum = (tohum * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) - 0.5;
  for (let i = 0; i < n; i++) {
    const tt = i / sr, fr = f(tt); faz += (2 * Math.PI * fr) / sr;
    let v = 0.55 * Math.sin(faz) + 0.32 * Math.sin(2 * faz + 0.4) + 0.2 * Math.sin(3 * faz + 1.1) + 0.12 * Math.sin(4 * faz + 0.3) + 0.07 * Math.sin(6 * faz);
    v = Math.tanh(1.7 * v) * 0.8;
    gur += (rnd() - gur) * Math.min(1, fr / 900); v += gur * 0.35;
    b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * g(tt) * 0.6 * 32767))), 44 + i * 2);
  }
  const yol = path.join(CIKTI, `${ad}.wav`); fs.writeFileSync(yol, b); return yol;
};
const egri = (nk) => (x) => { let i = 0; while (i < nk.length - 2 && x > nk[i + 1][0]) i++; const [t0, a] = nk[i], [t1, c] = nk[i + 1], u = Math.max(0, Math.min(1, (x - t0) / (t1 - t0))); return a + (c - a) * u; };
const varisF = egri([[0, 150], [1.2, 120], [2.2, 70], [2.6, 48], [4.0, 46]]), varisG = egri([[0, 0.35], [1.8, 0.9], [2.4, 0.75], [2.8, 0.42], [4.0, 0.0]]);
sesDosya(motorWav('motor-varis', 4.0, (x) => varisF(x) * (1 + 0.02 * Math.sin(x * 9)), varisG), BAS.sVaris, 'lowpass=f=2200,volume=0.45');
const kalkF = egri([[0, 46], [0.12, 60], [1.15, 330], [1.25, 245], [2.3, 360], [3.0, 380]]), kalkG = egri([[0, 0.45], [0.3, 0.8], [1.5, 1.0], [1.7, 0.95], [2.2, 0.55], [3.0, 0.22]]);
const doppler = (x) => (x < 1.5 ? 1.05 : x > 1.75 ? 0.9 : 1.05 - (x - 1.5) * 0.6);
sesDosya(motorWav('motor-kalkis', 3.0, (x) => kalkF(x) * doppler(x), kalkG), BAS.sKalkis, 'lowpass=f=4200,afade=out:st=2.5:d=0.5,volume=0.6');
sesDosya(path.join(EFEKT, 'darbe.wav'), BAS.kapanis + 0.45, 'volume=0.8');
af.push(`${karisim.join('')}amix=inputs=${karisim.length}:normalize=0:duration=first,atrim=0:${TOPLAM},alimiter=limit=0.89:level=false[ses]`);

const CIK = path.join(CIKTI, 'starbucks-reels.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...girdi, '-filter_complex', [...vf, ...af].join(';'), '-map', '[vson]', '-map', '[ses]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100',
  '-t', String(TOPLAM), '-movflags', '+faststart', CIK], { stdio: 'inherit' });
// ses düzeyi -14 LUFS (bütün video: anlatım baştan sona var)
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
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(BAS.sMotor - 0.15), '-i', CIK, '-frames:v', '1', '-q:v', '2', path.join(CIKTI, 'kapak.jpg')]);
const dk = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
fs.writeFileSync(path.join(CIKTI, 'zaman.txt'), [`Toplam: ${dk(TOPLAM)}`, `Müzik biter (Apo'nun bölümü başlar): ${dk(MUZIK_SON)}`,
  ...SAHNE.map(([id]) => `${dk(BAS[id])}  ${id}`)].join('\n') + '\n');
console.log(`✓ ${CIK} (${TOPLAM.toFixed(1)} sn; müzik ${dk(MUZIK_SON)}'da biter)`);
