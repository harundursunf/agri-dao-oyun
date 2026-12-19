// Gece sürüşü hikâye videosu (yazısız, ~28 sn, 1080x1920): tanitim dalında çekilen gece klipleri yumuşak geçişlerle birleşir.
// Müziği kullanıcı Instagram'da ekler; iki sürüm çıkar: sessiz (müzik için) ve hafif yağmur + motor sesli.
// Klipleri çekmek: (C:\agridaoyun-tanitim) YEREL=1 node araclar/tanitim-cek.mjs --video --sahne hIc,hFren,hOn,hIc2,hUst
// Kullanım: node tanitim/video/hikaye-gece.mjs → cikti/gece-hikaye-sessiz.mp4, cikti/gece-hikaye-sesli.mp4
//           tek çekim: node tanitim/video/hikaye-gece.mjs --sahneler hTek --ad tek → cikti/gece-hikaye-tek-{sessiz,sesli}.mp4
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname, CIKTI = path.join(DIR, 'cikti');
const KLIP = process.env.TANITIM_KLIP ?? 'C:/agridaoyun-tanitim/ciktilar/tanitim/video';
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
// --sahneler a,b (varsayılan: beş sahnelik kurgu; hYan gece çok karanlık kaldı, çıkarıldı) · --ad çıktı adı (gece-hikaye[-ad]-…)
const SIRA = arg('--sahneler', 'hIc,hFren,hOn,hIc2,hUst').split(','), AD = arg('--ad', '');
const GECIS = 0.35; // klipler arası yumuşak geçiş (sn)

const sure = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
const dosyalar = SIRA.map((id) => path.join(KLIP, `${id}.mp4`));
for (const f of dosyalar) if (!fs.existsSync(f)) throw new Error(`klip yok: ${f}`);
const sureler = dosyalar.map(sure);
const TOPLAM = sureler.reduce((a, b) => a + b, 0) - GECIS * (SIRA.length - 1);

// görüntü: xfade zinciri, başta karadan açılış, sonda karaya kararış
const vf = []; let onceki = '0:v', bitis = sureler[0];
for (let i = 1; i < SIRA.length; i++) {
  const ad = `v${i}`, ofset = (bitis - GECIS).toFixed(3);
  vf.push(`[${onceki}][${i}:v]xfade=transition=fade:duration=${GECIS}:offset=${ofset}[${ad}]`);
  onceki = ad; bitis = bitis - GECIS + sureler[i];
}
vf.push(`[${onceki}]fade=in:d=0.6,fade=out:st=${(TOPLAM - 0.9).toFixed(2)}:d=0.9,format=yuv420p[v]`);

function yap(ad, ses) {
  const girdi = dosyalar.flatMap((f) => ['-i', f]);
  const af = [];
  if (ses) { // yağmur (pembe gürültü, sürekli) + alçak, yavaşça dalgalanan motor uğultusu; müziğin altında kalacak kadar kısık
    girdi.push('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anoisesrc=color=pink:amplitude=0.5:sample_rate=44100');
    girdi.push('-f', 'lavfi', '-i', `aevalsrc=exprs='0.5*sin(2*PI*(46*t+0.6*sin(0.35*t)))+0.3*sin(4*PI*(46*t+0.6*sin(0.35*t)))+0.15*sin(6*PI*(46*t))+0.1*(random(0)-0.5)':s=44100:d=${TOPLAM}`);
    const y = SIRA.length, m = SIRA.length + 1;
    af.push(`[${y}:a]highpass=f=600,lowpass=f=7000,volume=0.28[yag]`);
    af.push(`[${m}:a]lowpass=f=900,volume=0.12[mot]`);
    af.push(`[yag][mot]amix=inputs=2:normalize=0,afade=in:d=0.8,afade=out:st=${(TOPLAM - 1.2).toFixed(2)}:d=1.2,loudnorm=I=-20:TP=-2:LRA=7[a]`);
  } else {
    girdi.push('-f', 'lavfi', '-t', String(TOPLAM), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100'); // sessiz ses izi (bazı uygulamalar ister)
    af.push(`[${SIRA.length}:a]anull[a]`);
  }
  const cik = path.join(CIKTI, `gece-hikaye${AD ? '-' + AD : ''}-${ad}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...girdi, '-filter_complex', [...vf, ...af].join(';'), '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-t', TOPLAM.toFixed(3), '-movflags', '+faststart', cik], { stdio: 'inherit' });
  console.log('✓', path.relative(process.cwd(), cik), `(${TOPLAM.toFixed(1)} sn)`);
}
fs.mkdirSync(CIKTI, { recursive: true });
yap('sessiz', false);
yap('sesli', true);
