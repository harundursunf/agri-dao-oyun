// 6. Reels (2026-12-25, ~39 sn, 1080x1920): "Hepsini yaptık!" Sekiz ilçe tek solukta, sonra Dayının Defteri. Plan: iletisim/reels6-plan.md
// Müzik yok (Harun şarkıyı Instagram'da ekler). Sahne kesimleri cümle başlangıçlarına kendiliğinden oturur: ses değişince yeniden koşmak yeter.
//   node tanitim/video/reels6.mjs <cümle klasörü> --plan      yalnız zaman çizelgesi: hangi klip kaç sn gerek (klip istemez, bir şey yazmaz)
//   node tanitim/video/reels6.mjs <cümle klasörü>             → cikti/reels6/rota-agri-reels6.mp4, kapak.jpg, zaman.txt, anlatim.wav
//   … --ses      yalnız anlatım, yeni aralarla (anlatim-deneme.mp3)
//     --klip <klasör>   klipler (varsayılan ciktilar/reels6/klip/<ad>.mp4)      --cikti <klasör>   --bosluk 0.5   bütün cümle araları (sn; verilmezse ARA tablosu)
// Cümle klasörü: ses-reels6b, cumle-1.wav … cumle-13.wav: 1 yeni açılış (REELS6_GIRIS, 2. okuma), 2–13 onaylanan okuma (ses-reels6, REELS6 listesi); 9 yeniden okundu ("merkeze in", ses-reels6-merkez 2. okuma).
// Harita bölümü (harita-a, harita-b) ayrı çizilir: ciktilar/reels6/harita/kod/oynayan.py <klasör> <2. cümle sahnesinin süresi> <3. cümle sahnesinin süresi>; süreler --plan çıktısında.
// Bellek az olduğu için reels5.mjs'ten farkı: her sahne ayrı işlenir, sonra birleştirilir; yazılar tarayıcısız çizilir (python, PIL).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const DIR = import.meta.dirname, KLASOR = process.argv[2], PLAN = process.argv.includes('--plan');
const KLIP = arg('--klip', path.join(DIR, '..', '..', 'ciktilar', 'reels6', 'klip')), CIKTI = arg('--cikti', path.join(DIR, 'cikti', 'reels6'));
const EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt', LOGO = path.join(DIR, '..', 'logo', 'cikti', 'acilis-dikey-sehir.mp4');
if (!KLASOR || KLASOR.startsWith('--')) { console.error('kullanım: node tanitim/video/reels6.mjs <cümle klasörü> [--plan] [--klip <klasör>] [--cikti <klasör>]'); process.exit(2); }

// ==================== ELLE AYARLANAN TABLOLAR ====================
// Cümle → sahneler. [klip, ekranda ilçe adı, klipte başlangıç sn, süzgeç]. Hikâye bölümünde (r08, r09) ilçe yazısı yok.
const CEKIM = {
  1: [['r00', 'acilis']], // İshak Paşa Sarayı havadan
  2: [['harita-a', 'soru']],
  3: [['harita-b', 'cevap']], // sonunda Doğubayazıt'a dalar: son karesi r02'nin ilk karesidir
  4: [['r02', 'DOĞUBAYAZIT']],
  5: [['r03', 'DİYADİN']],
  6: [['r04', 'TAŞLIÇAY']],
  7: [['r05a', 'AĞRI MERKEZ'], ['r05b', 'AĞRI MERKEZ']],
  8: [['r06a', 'ELEŞKİRT'], ['r06b', 'ELEŞKİRT']],
  9: [['r07h', 'HAMUR'], ['r07t', 'TUTAK'], ['r07p', 'PATNOS']],
  10: [['r08']], // sabah 8.36'da çekildi, renk düzeltmesi yok (r09 aynı yerde sürer)
  11: [['r09']],
  12: [['r01a', 'DOĞUBAYAZIT', 0.5], ['r10-diyadin', 'DİYADİN'], ['r10-taslicay', 'TAŞLIÇAY'], ['r10-merkez', 'AĞRI MERKEZ'], ['r10-eleskirt', 'ELEŞKİRT'], ['r10-hamur', 'HAMUR'], ['r10-tutak', 'TUTAK'], ['r10-patnos', 'PATNOS']], // eşit süreyle, hızlı kesme; saray açılışta olduğu için Doğubayazıt burada Ağrı Dağı
  13: [['logo', '', 0.7]],
};
// ilçe adı dışındaki yazılar: satırlar [[metin, renk], …]; vurgu rengi ve boy eski Reels'lerdeki "kanca" yazısının (reels5.mjs); haritada yazı ilçelerin üstünde kalan boşluktadır
const VURGU = '#f5b041', BEYAZ = '#ffffff';
const OZEL = {
  acilis: { ust: 225, satir: [[["AĞRI'DA ", BEYAZ], ['OYUN YAPTIK!', VURGU]]] }, // tek satır: gökyüzünde kalsın, tepelerin üstünde turuncu okunmuyor
  soru: { ust: 290, satir: [[['SENİN İLÇEN', VURGU]], [['HANGİSİ DEMİŞTİK?', BEYAZ]]] },
  cevap: { ust: 290, satir: [[['HEPSİNİ ', BEYAZ], ['YAPTIK!', VURGU]]] },
};
// Cümle içindeki kesim anları: cümlenin ilk sesinden sn. null: kendiliğinden (virgüldeki sessizlik; bulunamazsa hece sayısından tahmin).
// Kesim erken ya da geç düşerse null yerine sayı yaz; --plan bulunan değeri gösterir.
const KESIM = {
  7: [1.25],        // "Merkez'de Murat'ı aş," | "şehre gir!"
  8: [null],        // "Eleşkirt'te kar bastırsın," | "sen durma!"
  9: [null, null],  // "Hamur'da kümbeti gör," | "Tutak'ta köprüyü geç," | "Patnos'ta merkeze in!"
};
const PARCA = { 7: ["Merkez'de Murat'ı aş,", 'şehre gir!'], 8: ["Eleşkirt'te kar bastırsın,", 'sen durma!'], 9: ["Hamur'da kümbeti gör,", "Tutak'ta köprüyü geç,", "Patnos'ta merkeze in!"] };
const BAS_SES = 0.25;                         // ilk sözden önce
// n. cümleden sonraki sessizlik (sn). Harun 36–37 sn istedi (0,16 sn'lik aralarla 29 sn'ydi, hızlı geldi); 3'ten sonra harita dolu durur ve dalış olur, 12'den sonra yalnız ilçeler ve adları geçer
const ARA = { 1: 0.4, 2: 0.45, 3: 1.05, 4: 0.5, 5: 0.5, 6: 0.55, 7: 0.65, 8: 0.65, 9: 0.7, 10: 0.5, 11: 0.7, 12: 2.2 }, BOSLUK = (n) => Number(arg('--bosluk', ARA[n] ?? 0));
const IC_EK = 0.28;                           // cümle içi kesimlerde (virgülde) eklenen nefes
const IC_EN = 0.20;                           // cümle içindeki duraklama bundan uzunsa buna kısalır
const LOGO_SON = 1.6, LOGO_EN_AZ = 2.9;      // son sözden sonra logo; "YAKINDA" yazısı sahnenin 2. saniyesinde tamamlanır
// planda çekilecek klip süreleri (iletisim/reels6-plan.md): --plan klip yokken bunlarla kıyaslar
const PLAN_SURE = { r00: 2.6, 'harita-a': 9, 'harita-b': 9, r01a: 2.4, r02: 2.6, r03: 2.4, r04: 3.3, r05a: 1.9, r05b: 1.8, r06a: 2.4, r06b: 1.8, r07h: 2, r07t: 2, r07p: 2.1, r08: 2.6, r09: 4.8 }, PLAN_R10 = 0.6; // r08 ve r09: reels6-sahne-5.mjs'teki süreler
// ortam sesleri: [efekt, ilk sahne, son sahne, düzey] (reels5.mjs düzeyleri)
const ORTAM = [['ruzgar.wav', 'r00', 'r03', 0.10], ['su.wav', 'r04', 'r04', 0.08], ['irmak.wav', 'r05a', 'r05a', 0.08], ['tipi.wav', 'r06a', 'r06b', 0.20], ['ruzgar.wav', 'r07h', 'r08', 0.08], ['ruzgar.wav', 'r01a', 'r10-patnos', 0.08]];
// =================================================================

// ---- ses: cümleler okunur, baş ve son sessizliği atılır, uzun iç duraklama kısalır ----
const SR = 44100, PEN = SR / 100, ESIK = 0.007; // 10 ms pencere
const oku = (yol) => {
  if (!fs.existsSync(yol)) throw new Error(`cümle sesi yok: ${yol}`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', yol, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 27 }); if (r.status) throw new Error(`${yol}: ${r.stderr}`);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
};
const esitle = (s, hedefDb) => { let t = 0, tepe = 0; for (const v of s) { t += v * v; tepe = Math.max(tepe, Math.abs(v)); } const k = Math.min(10 ** (hedefDb / 20) / Math.sqrt(t / s.length), 0.89 / tepe); return s.map((v) => v * k); }; // reels5-ses.mjs ile aynı kural
const sesli = (s) => { const L = []; for (let i = 0; i + PEN <= s.length; i += PEN) { let t = 0; for (let j = i; j < i + PEN; j++) t += s[j] * s[j]; L.push(Math.sqrt(t / PEN) > ESIK); } return L; };
const sessizlikler = (L, ilk, son) => { const B = []; let k = null; for (let w = ilk; w <= son; w++) if (!L[w]) k ??= w; else if (k !== null) { B.push([k, w]); k = null; } return B; };
function cumleAl(n) { // { s: kırpılmış örnekler, on: ilk sese kadar pay (sn), sure: ilk sesten son sese, bosluk: iç sessizlikler (ilk sesten sn) }
  let s = esitle(oku(path.join(KLASOR, `cumle-${n}.wav`)), -14.5), L = sesli(s); if (!L.includes(true)) throw new Error(`cumle-${n}.wav sessiz`);
  const uzun = sessizlikler(L, L.indexOf(true), L.lastIndexOf(true)).filter(([a, b]) => (b - a) / 100 > IC_EN + 0.02);
  for (const [a, b] of uzun.reverse()) { // ortası çıkar, 8 ms geçişle
    const kes = Math.round(((b - a) / 100 - IC_EN) * SR), i0 = Math.round(((a + b) / 2) * PEN - kes / 2), g = Math.round(0.008 * SR), y = new Float32Array(s.length - kes);
    y.set(s.subarray(0, i0)); y.set(s.subarray(i0 + kes), i0); for (let i = 0; i < g; i++) { const u = i / g; y[i0 - g + i] = s[i0 - g + i] * (1 - u) + s[i0 + kes - g + i] * u; } s = y;
  }
  L = sesli(s); const ilk = L.indexOf(true), son = L.lastIndexOf(true) + 1, a = Math.max(0, ilk - 3), b = Math.min(L.length, son + 8), k = s.slice(a * PEN, b * PEN), n1 = Math.round(0.01 * SR);
  for (let i = 0; i < n1; i++) { k[i] *= i / n1; k[k.length - 1 - i] *= i / n1; }
  return { n, s: k, on: (ilk - a) / 100, sure: (son - ilk) / 100, bosluk: sessizlikler(L, ilk, son - 1).map(([p, q]) => [(p - ilk) / 100, (q - ilk) / 100]) };
}
const hece = (y) => (y.match(/[aeıioöuüâî]/gi) ?? []).length;
function kesimBul(C) { // cümle içi kesimler: elle verilen, yoksa beklenen yere en yakın belirgin sessizliğin sonu
  const L = KESIM[C.n]; if (!L) return []; const H = PARCA[C.n].map(hece), T = H.reduce((a, b) => a + b, 0); let t = 0, once = 0.3;
  return L.map((v, i) => { t += H[i]; const bek = (t / T) * C.sure; let sn = v, nasil = 'elle';
    if (v === null) { const A = C.bosluk.filter(([a, b]) => b > once + 0.25 && b < C.sure - 0.2 && Math.abs(b - bek) < 0.6 && b - a >= 0.055).map(([a, b]) => ({ b, puan: Math.min(0.2, b - a) * 3 - Math.abs(b - bek) })).sort((a, b) => b.puan - a.puan)[0]; sn = A?.b ?? bek; nasil = A ? 'virgülde' : 'heceden tahmin; erken ya da geçse KESIM tablosuna yaz'; }
    once = sn; return { sn, nasil }; });
}

function nefes(C) { // kesim anlarına IC_EK kadar sessizlik ekler; sonraki kesimler ve cümle sonu kayar
  C.kesim.forEach((k, i) => { const n = Math.round(IC_EK * SR), g = Math.round(0.006 * SR), j = Math.round((C.on + k.sn - 0.015) * SR), y = new Float32Array(C.s.length + n); // sessizliğin sonuna doğru: sonraki söz başı kesilmez
    y.set(C.s.subarray(0, j)); y.set(C.s.subarray(j), j + n); for (let q = 0; q < g; q++) { y[j - 1 - q] *= q / g; y[j + n + q] *= q / g; }
    C.s = y; C.sure += IC_EK; for (let q = i; q < C.kesim.length; q++) C.kesim[q].sn += IC_EK; });
}

const CUMLE = Array.from({ length: 13 }, (_, i) => cumleAl(i + 1)), kareye = (t) => Math.round(t * 30) / 30;
{ let t = BAS_SES; for (const c of CUMLE) { c.bas = t; c.bit = t + c.sure; c.kesim = kesimBul(c); nefes(c); c.bit = t + c.sure; t = c.bit + BOSLUK(c.n); } } // bas, bit: videoda ilk ve son ses

// ---- sahneler: { id, yazi, klipBas, suz, bas, son }; kesimler tam kareye oturur ----
const SAHNE = [];
for (const c of CUMLE) {
  const L = CEKIM[c.n], bas = c.n === 1 ? 0 : c.bas, son = CUMLE[c.n]?.bas ?? Math.max(c.bit + LOGO_SON, c.bas + LOGO_EN_AZ);
  if (c.kesim.length && c.kesim.length !== L.length - 1) throw new Error(`cümle ${c.n}: ${L.length} çekim için ${L.length - 1} kesim gerek, KESIM tablosunda ${c.kesim.length} var`);
  L.forEach(([id, yazi = '', klipBas = 0, suz = ''], i) => { const an = (j) => (j === 0 ? bas : j === L.length ? son : c.kesim.length ? c.bas + c.kesim[j - 1].sn : bas + ((son - bas) * j) / L.length); SAHNE.push({ id, yazi, klipBas, suz, n: c.n, bas: kareye(an(i)), son: kareye(an(i + 1)) }); });
}
const TOPLAM = SAHNE.at(-1).son, S = Object.fromEntries(SAHNE.map((s) => [s.id, s]));

// ---- klip denetimi: hepsi birden bildirilir ----
const sureAl = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim().split(',')[0]);
const KUSUR = [];
for (const s of SAHNE) {
  s.sure = +(s.son - s.bas).toFixed(3); s.dosya = s.id === 'logo' ? LOGO : path.join(KLIP, `${s.id}.mp4`); s.var = fs.existsSync(s.dosya); s.klip = s.var ? sureAl(s.dosya) : null; if (s.klipBas === 'son') s.klipBas = Math.max(0, Math.round(((s.klip ?? PLAN_SURE[s.id]) - s.sure) * 30) / 30); const gerek = s.klipBas + s.sure, eldeki = s.klip ?? PLAN_SURE[s.id] ?? PLAN_R10;
  if (s.sure < 0.1) KUSUR.push(`${s.id}: sahne ${s.sure.toFixed(2)} sn, kesim anları sırasız`);
  if (!s.var) { if (!PLAN) KUSUR.push(`${s.id}: klip yok (${s.dosya})`); } if (gerek > eldeki + 0.034 && (s.var || PLAN)) { s.kisa = gerek - eldeki; KUSUR.push(`${s.id}: ${gerek.toFixed(2)} sn gerek, ${s.var ? 'klip' : 'planda'} ${eldeki.toFixed(2)} sn (${s.kisa.toFixed(2)} sn kısa)`); }
}
const cizelge = () => [`Toplam ${TOPLAM.toFixed(2)} sn · cümle araları ${CUMLE.slice(0, -1).map((c) => BOSLUK(c.n)).join(' ')} sn`, '', 'Sözler', ...CUMLE.map((c) => `${c.bas.toFixed(2).padStart(6)}–${c.bit.toFixed(2).padStart(5)}  cümle ${c.n}${c.kesim.map((k) => `  | kesim ${k.sn.toFixed(2)} (${k.nasil})`).join('')}`), '', 'Sahneler',
  ...SAHNE.map((s) => `${s.bas.toFixed(2).padStart(6)}–${s.son.toFixed(2).padStart(5)}  ${s.sure.toFixed(2)} sn  ${s.id.padEnd(16)} ${s.yazi.padEnd(12)} ${s.var ? `klip ${s.klip.toFixed(2)}` : `klip yok, planda ${(PLAN_SURE[s.id] ?? PLAN_R10).toFixed(2)}`}${s.kisa ? '  KISA' : ''}`)].join('\n');
if (PLAN) { console.log(cizelge()); if (KUSUR.length) console.log('\nDİKKAT\n' + KUSUR.map((k) => '  ' + k).join('\n')); process.exit(0); }
if (KUSUR.length && !process.argv.includes('--ses')) { console.error('Kurgu yapılmadı:\n' + KUSUR.map((k) => '  ' + k).join('\n')); process.exit(1); }

if (process.argv.includes('--ses')) { // yalnız anlatım: cümle aralarını dinlemek için, klip istemez
  const y = new Float32Array(Math.round(TOPLAM * SR)); for (const c of CUMLE) { const b = Math.round((c.bas - c.on) * SR); for (let i = 0; i < c.s.length && b + i < y.length; i++) if (b + i >= 0) y[b + i] += c.s[i]; }
  fs.mkdirSync(CIKTI, { recursive: true }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', path.join(CIKTI, 'anlatim-deneme.mp3')], { input: Buffer.from(y.buffer) }); console.log('✓ anlatim-deneme.mp3'); process.exit(0);
}
fs.mkdirSync(CIKTI, { recursive: true });
const GEC = fs.mkdtempSync(path.join(os.tmpdir(), 'reels6-')), ff = (a, ek = {}) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['pipe', 'inherit', 'inherit'], ...ek });
try {
  // ---- ilçe adları: 5. Reels'in üst yazısı (Bahnschrift Condensed kalın, 128 px, üstten 290 px, aynı gölge), beyaz ----
  const ADLAR = [...new Set(SAHNE.map((s) => s.yazi).filter(Boolean))].map((yazi, i) => ({ satir: OZEL[yazi]?.satir ?? [[[yazi, BEYAZ]]], ust: OZEL[yazi]?.ust ?? 290, yazi, png: path.join(GEC, `yazi-${i}.png`) })), PNG = Object.fromEntries(ADLAR.map((a) => [a.yazi, a.png]));
  const PY = `import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
B = 128
f = ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf', B); f.set_variation_by_axes([700, 75]); a, d = f.getmetrics()
renkli = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255,)
for q in json.loads(sys.stdin.buffer.read().decode('utf-8')):
    yer = []
    for n, parcalar in enumerate(q['satir']):
        x, y = (1080 - f.getlength(''.join(m for m, _ in parcalar))) / 2, q['ust'] + n * B + (B - a - d) / 2
        if x < 60: sys.exit('yazı ekrana sığmıyor: ' + q['yazi'])
        for m, r in parcalar: yer.append((x, y, m, renkli(r))); x += f.getlength(m)
    def kat(renk, dy=0, bulanik=0):
        k = Image.new('RGBA', (1080, 1920), ((renk or (255, 255, 255))[:3]) + (0,)); c = ImageDraw.Draw(k)
        for x, y, m, r in yer: c.text((x, y + dy), m, font=f, fill=renk or r)
        return k.filter(ImageFilter.GaussianBlur(bulanik)) if bulanik else k
    r = kat((0, 0, 0, 178), 0, 20); r = Image.alpha_composite(r, kat((0, 0, 0, 140), 6)); r = Image.alpha_composite(r, kat(None)); r.save(q['png'])
`;
  { const r = spawnSync('python', ['-X', 'utf8', '-c', PY], { input: JSON.stringify(ADLAR), encoding: 'utf8' }); if (r.status) throw new Error(`ilçe yazıları çizilemedi (python ve PIL gerek): ${r.error?.message ?? r.stderr.slice(-400)}`); }

  // ---- görüntü: her sahne ayrı, tam kare sayısıyla ----
  let onceki = '';
  SAHNE.forEach((s, i) => {
    const kare = Math.round(s.sure * 30), k0 = Math.round(s.klipBas * 30), gir = s.yazi && s.yazi !== onceki && s.n !== 12 ? ',fade=in:st=0:d=0.1:alpha=1' : '', son = i === SAHNE.length - 1; onceki = s.yazi; s.parca = path.join(GEC, `s-${String(i).padStart(2, '0')}.mp4`); // aynı ilçenin ikinci çekiminde yazı yerinde durur
    const v = `[0:v]fps=30,tpad=stop_mode=clone:stop_duration=0.1,trim=start_frame=${k0}:end_frame=${k0 + kare},setpts=PTS-STARTPTS,scale=1080:1920:out_range=tv:out_color_matrix=bt601${s.suz ? ',' + s.suz : ''},setsar=1[k]`, bit = `${son ? `fade=out:st=${(s.sure - 0.5).toFixed(2)}:d=0.5,` : ''}format=yuv420p,setparams=range=tv:colorspace=bt470bg[c]`; // bütün sahneler aynı renk ayarında: harita JPEG karelerinden geldiği için tam aralıktaydı, videonun ortasında ayar değişiyordu
    ff(['-i', s.dosya, ...(s.yazi ? ['-loop', '1', '-framerate', '30', '-t', s.sure.toFixed(3), '-i', PNG[s.yazi]] : []), '-filter_complex', s.yazi ? `${v};[1:v]format=rgba${gir}[y];[k][y]overlay=0:0:eof_action=repeat,${bit}` : `${v};[k]${bit}`, '-map', '[c]', '-frames:v', String(kare), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', '-video_track_timescale', '15360', s.parca]);
  });
  const liste = path.join(GEC, 'liste.txt'); fs.writeFileSync(liste, SAHNE.map((s) => `file '${s.parca.replace(/\\/g, '/')}'`).join('\n') + '\n');

  // ---- ses: anlatım, ortam, logo vuruşu; sonuç -14 LUFS (reels5.mjs) ----
  const cik = new Float32Array(Math.round(TOPLAM * SR)); for (const c of CUMLE) { const b = Math.round((c.bas - c.on) * SR); for (let i = 0; i < c.s.length && b + i < cik.length; i++) if (b + i >= 0) cik[b + i] += c.s[i]; }
  const anlatim = path.join(CIKTI, 'anlatim.wav'); ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.89:level=false', '-c:a', 'pcm_s16le', anlatim], { input: Buffer.from(cik.buffer) });
  const girdi = ['-i', anlatim], af = ['[0:a]anull[e0]']; let say = 1;
  const ses = (yol, bas, zincir, dongu) => { girdi.push(...(dongu ? ['-stream_loop', '-1'] : []), '-i', yol); af.push(`[${say}:a]aresample=${SR},aformat=channel_layouts=mono,${zincir},adelay=${Math.round(bas * 1000)}[e${say}]`); say++; };
  for (const [ad, a, b, v] of ORTAM) { const s = S[b].son - S[a].bas; ses(path.join(EFEKT, ad), S[a].bas, `atrim=0:${s.toFixed(2)},asetpts=PTS-STARTPTS,afade=in:d=0.12,afade=out:st=${Math.max(0, s - 0.2).toFixed(2)}:d=0.2,volume=${v}`, true); }
  ses(path.join(EFEKT, 'darbe.wav'), Math.max(0, S.logo.bas - 0.05), 'volume=0.5');
  ses(path.join(EFEKT, 'darbe.wav'), S['harita-b'].bas - 0.05, 'volume=0.3'); // ilçeler dolarken vuruş
  af.push(`${Array.from({ length: say }, (_, i) => `[e${i}]`).join('')}amix=inputs=${say}:normalize=0:duration=first,atrim=0:${TOPLAM.toFixed(3)},alimiter=limit=0.89:level=false[ses]`);
  const karisik = path.join(GEC, 'ses.wav'); ff([...girdi, '-filter_complex', af.join(';'), '-map', '[ses]', '-c:a', 'pcm_s16le', karisik]);
  const olc = spawnSync('ffmpeg', ['-hide_banner', '-i', karisik, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, I = Number(/Integrated loudness:\s+I:\s+(-?[\d.]+)/.exec(olc)?.[1]), kaz = Number.isFinite(I) ? -14 - I : 0;

  const CIK = path.join(CIKTI, 'rota-agri-reels6.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', liste, '-i', karisik, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${kaz.toFixed(1)}dB,alimiter=limit=0.89:level=false`, '-c:a', 'aac', '-b:a', '192k', '-ar', String(SR), '-movflags', '+faststart', '-t', TOPLAM.toFixed(3), CIK]);
  ff(['-ss', (S['harita-b'].son - 0.8).toFixed(2), '-i', CIK, '-frames:v', '1', '-q:v', '2', path.join(CIKTI, 'kapak.jpg')]);
  fs.writeFileSync(path.join(CIKTI, 'zaman.txt'), cizelge() + '\n');
  const v = sureAl(CIK); if (Math.abs(v - TOPLAM) > 0.05) throw new Error(`video ${v.toFixed(2)} sn, beklenen ${TOPLAM.toFixed(2)} sn`);
  console.log(`✓ ${CIK} (${v.toFixed(2)} sn, ses ${I} LUFS ${kaz >= 0 ? '+' : ''}${kaz.toFixed(1)} dB)`);
} finally { fs.rmSync(GEC, { recursive: true, force: true }); }
