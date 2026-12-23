// 5. Reels'in ses önizlemesi: anlatım (Orus) + cama vurma + Apo ve adamın Kurmancî cümleleri + motor. Müzik ve görüntü yok.
// Kullanım: node tanitim/video/reels5-ses.mjs <okuma klasörü (cumle-1…11.wav)> <çıktı.mp3> [adam.wav]
// Klasör: tanitim/video/ses-reels5 (node tanitim/video/ses.mjs --liste reels5 --stil reels5genc --ses Orus --anahtar .gemini-key-4)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const [KLASOR, CIKTI, ADAM] = process.argv.slice(2), DIR = import.meta.dirname, SR = 44100;
if (!CIKTI) throw new Error('Kullanım: node tanitim/video/reels5-ses.mjs <okuma klasörü> <çıktı.mp3>');
const EFEKT = 'C:/KürtçeReels/out/bundle/public/efekt';
const oku = (yol) => { // herhangi bir ses → 44,1 kHz mono Float32
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', yol, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  if (r.status) throw new Error(`${yol}: ${r.stderr}`);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
};
const esitle = (s, hedefDb) => { // ortalama düzey hedefe, tepe -1 dB'i aşmadan (starbucks.mjs kazanc ile aynı kural)
  let t = 0, tepe = 0; for (const v of s) { t += v * v; tepe = Math.max(tepe, Math.abs(v)); }
  const k = Math.min(10 ** (hedefDb / 20) / Math.sqrt(t / s.length), 0.89 / tepe); return s.map((v) => v * k);
};
const uret = (sn, f) => { const s = new Float32Array(Math.round(sn * SR)); for (let i = 0; i < s.length; i++) s[i] = f(i / SR); return s; };
let tohum = 7; const rnd = () => ((tohum = (tohum * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) - 0.5;
const vurus = (x) => (x < 0 ? 0 : 0.5 * Math.sin(2 * Math.PI * 210 * x) * Math.exp(-x / 0.022) + 0.42 * Math.sin(2 * Math.PI * 980 * x) * Math.exp(-x / 0.016)
  + 0.26 * Math.sin(2 * Math.PI * 2150 * x) * Math.exp(-x / 0.010) + 0.5 * rnd() * Math.exp(-x / 0.003));
const cam = uret(0.5, (x) => 0.75 * (vurus(x) + 0.92 * vurus(x - 0.19))); // tık tık
const egri = (nk) => (x) => { let i = 0; while (i < nk.length - 2 && x > nk[i + 1][0]) i++; const [a0, a] = nk[i], [b0, b] = nk[i + 1]; return a + (b - a) * Math.max(0, Math.min(1, (x - a0) / (b0 - a0))); };
const motor = (sn, f, g) => { let faz = 0, gur = 0; return uret(sn, (x) => { // V8: ateşleme frekansı + yarım mertebeler
  const fr = f(x); faz += (2 * Math.PI * fr) / SR;
  const v = Math.tanh(1.6 * (0.5 * Math.sin(faz) + 0.3 * Math.sin(faz / 2 + 0.7) + 0.26 * Math.sin(2 * faz + 0.4) + 0.14 * Math.sin(3 * faz + 1.1) + 0.08 * Math.sin(1.5 * faz)));
  gur += (rnd() - gur) * Math.min(1, fr / 1100); return (v * 0.7 + gur * 0.4) * g(x); }); };

const cumle = Array.from({ length: 11 }, (_, i) => esitle(oku(path.join(KLASOR, `cumle-${i + 1}.wav`)), -14.5));
const apo = esitle(oku(path.join(DIR, 'ses-reels5-apo', 'cumle-1.wav')), -15.5), adam = esitle(oku(ADAM ?? path.join(DIR, 'ses-reels5-adam', 'cumle-1.wav')), -15.5);
const parca = [], koy = (ad, s, bas, k = 1) => { parca.push({ ad, s, bas, k }); return bas + s.length / SR; };
let t = 0.25;
for (let i = 0; i < 7; i++) t = koy(`${i + 1}`, cumle[i], t) + 0.32;
const bos = t; // müzik burada kesilir: rölanti, tık tık, Apo, adam
t = koy('tık tık', cam, bos + 1.3) - 0.05;
t = koy('Apo', apo, t) + 0.28;
t = koy('adam', adam, t) + 0.45;
koy('rölanti', motor(t - bos + 0.05, (x) => 46 + 1.5 * Math.sin(x * 7), egri([[0, 0], [0.25, 1], [t - bos - 0.05, 1], [t - bos + 0.05, 0.6]])), bos, 0.16);
const gaz = t; // müzik burada geri gelir
koy('gaz', motor(3.4, egri([[0, 48], [0.9, 290], [1.0, 190], [2.1, 330], [2.2, 230], [3.4, 300]]), egri([[0, 0.7], [0.25, 1], [0.95, 1], [1.4, 0.45], [3.4, 0]])), gaz, 0.42);
t = koy('8', cumle[7], gaz + 0.95) + 0.45;
t = koy('9', cumle[8], t) + 0.45;
t = koy('10', cumle[9], t) + 0.55;
if (fs.existsSync(path.join(EFEKT, 'darbe.wav'))) koy('darbe', oku(path.join(EFEKT, 'darbe.wav')), t - 0.1, 0.6);
t = koy('11', cumle[10], t) + 0.8;

const cik = new Float32Array(Math.round(t * SR));
for (const p of parca) { const b = Math.round(p.bas * SR); for (let i = 0; i < p.s.length && b + i < cik.length; i++) cik[b + i] += p.s[i] * p.k; }
fs.mkdirSync(path.dirname(CIKTI), { recursive: true });
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.89:level=false', ...(CIKTI.endsWith('.wav') ? ['-c:a', 'pcm_s16le'] : ['-c:a', 'libmp3lame', '-b:a', '192k']), CIKTI], { input: Buffer.from(cik.buffer) });
console.log(`${CIKTI}: ${t.toFixed(1)} sn; müziksiz ${bos.toFixed(1)}–${gaz.toFixed(1)}`);
console.log(parca.filter((p) => !['rölanti', 'gaz', 'darbe'].includes(p.ad)).map((p) => `${p.ad} ${p.bas.toFixed(2)}–${(p.bas + p.s.length / SR).toFixed(2)}`).join(' | '));
