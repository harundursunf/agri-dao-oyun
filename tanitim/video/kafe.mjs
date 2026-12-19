// Kafe Reels'i (yazısız, ~26 sn, 1080x1920): Seyir Teras Kafe'de gün batımı. Adam kollarını bağlamış saraya bakar, döner,
// arabasına yürür (dönüş ve biniş anları kesilir); araba yokuştan iner, kamera yükselip sarayın geniş planında biter. Müziği kullanıcı Instagram'da ekler.
// Klipleri çekmek: (C:\agridaoyun-tanitim) KAFE_SAAT=19.0 YEREL=1 node araclar/tanitim-cek.mjs --video --sahne kAcilis,kKus,kDon,kKapi,kKalk,kSon
// Kullanım: node tanitim/video/kafe.mjs → cikti/kafe/kafe-reels.mp4 (sessiz ses izli) ve kapak.jpg
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti', 'kafe');
const KLIP = process.env.TANITIM_KLIP ?? 'C:/agridaoyun-tanitim/ciktilar/tanitim/video';
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const SIRA = arg('--sahneler', 'kAcilis,kKus,kDon,kKapi,kKalk,kSon').split(',');
// kırpma (sn): [baştan, sondan]
// kDon: dönerken bacaklar çarpılıyor → dönmeden (1,25. sn) biter; kKapi: arabanın köşesinde ve kapıya dönerken ayak kayıyor → köşeye
// varmadan (4,5. sn) biter; kKalk: son anda kamera viraj duvarına giriyor (kullanıcı: 'düzeltmek uzun sürecekse kes')
const KIRP = { kDon: [0, 2.75], kKapi: [0, 1.0], kKalk: [0, 0.6] };
const GECIS = 0.35; // klipler arası yumuşak geçiş (sn)

const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
const dosyalar = SIRA.map((id) => path.join(KLIP, `${id}.mp4`));
for (const f of dosyalar) if (!fs.existsSync(f)) throw new Error(`klip yok: ${f}`);
const sureler = dosyalar.map((f, i) => { const [a, b] = KIRP[SIRA[i]] ?? [0, 0]; return sure(f) - a - b; });
const TOPLAM = sureler.reduce((a, b) => a + b, 0) - GECIS * (SIRA.length - 1);

// her klip kırpılır, sonra xfade zinciri; başta karadan açılış, sonda karaya kararış
const vf = SIRA.map((id, i) => { const [a] = KIRP[id] ?? [0, 0]; return `[${i}:v]trim=start=${a}:duration=${sureler[i].toFixed(3)},setpts=PTS-STARTPTS,fps=30[k${i}]`; });
let onceki = 'k0', bitis = sureler[0];
for (let i = 1; i < SIRA.length; i++) {
  const ad = `v${i}`, ofset = (bitis - GECIS).toFixed(3);
  vf.push(`[${onceki}][k${i}]xfade=transition=fade:duration=${GECIS}:offset=${ofset}[${ad}]`);
  onceki = ad; bitis = bitis - GECIS + sureler[i];
}
vf.push(`[${onceki}]fade=in:d=0.5,fade=out:st=${(TOPLAM - 1.0).toFixed(2)}:d=1.0,format=yuv420p[v]`);

fs.mkdirSync(CIKTI, { recursive: true });
const girdi = dosyalar.flatMap((f) => ['-i', f]);
girdi.push('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100'); // sessiz ses izi (bazı uygulamalar ister)
const cik = path.join(CIKTI, 'kafe-reels.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...girdi, '-filter_complex', [...vf, `[${SIRA.length}:a]anull[a]`].join(';'), '-map', '[v]', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-r', '30', '-c:a', 'aac', '-b:a', '128k', '-t', TOPLAM.toFixed(3), '-movflags', '+faststart', cik], { stdio: 'inherit' });
// kapak: açılışın son anı (kollar bağlı adam, ileride saray)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-sseof', '-0.1', '-i', dosyalar[0], '-frames:v', '1', '-q:v', '2', path.join(CIKTI, 'kapak.jpg')]);
console.log('✓', path.relative(process.cwd(), cik), `(${TOPLAM.toFixed(1)} sn)`);
