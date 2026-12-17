// Konuşma sesi denemesi: bir karakterin seçilen cümlelerini başka bir Gemini sesi/tarifiyle TEK kayıtta okutur (1 istek).
// Cümleler arasında uzun duraklama yok (doğal nokta duraklaması). Oyuna dokunmaz; yalnız dinlemek için.
// Kullanım: node araclar/ses-ornek.mjs <konusma> <Ses> "<tarif>" id1,id2,… [ad]
//   → ciktilar/ses-ornek/<konusma>-<ad|Ses>.mp3 (+ .wav)
// Anahtar ve model: araclar/konusma-ses.mjs ile aynı (C:\KürtçeReels\.gemini-key*, ses-ayar.json). Anahtar ekrana yazılmaz.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

process.on('uncaughtException', (e) => { console.error(`HATA: ${e.message}`); process.exit(1); });
const KOK = join(import.meta.dirname, '..'), REELS = 'C:/KürtçeReels';
const ayar = JSON.parse(readFileSync(join(REELS, 'araclar', 'ses-ayar.json'), 'utf8'));
const [konusma, ses, tarif, idler, ad] = process.argv.slice(2);
if (!idler) throw new Error('Kullanım: node araclar/ses-ornek.mjs <konusma> <Ses> "<tarif>" id1,id2,… [ad]');
const anahtarlar = process.env.GEMINI_API_KEY ? [process.env.GEMINI_API_KEY]
  : ['.gemini-key', '.gemini-key-3', '.gemini-key-4'].map((f) => join(REELS, f)).filter(existsSync).map((f) => readFileSync(f, 'utf8').trim());
const { CUMLELER, okunus } = await import(pathToFileURL(join(KOK, 'ornek', 'konusmalar', `${konusma}.js`)).href);
const metin = idler.split(',').map((id) => { const c = CUMLELER[id]; if (!c) throw new Error(`cümle yok: ${id}`); return c.soz ?? okunus(c.ku); }).join(' ');
console.log(`${ses}: ${idler.split(',').length} cümle, ${metin.length} harf`);

const sesBul = (o) => { if (!o || typeof o !== 'object') return null; if (o.type === 'audio' && typeof o.data === 'string') return o.data; if (o.inlineData?.data) return o.inlineData.data; for (const v of Object.values(o)) { const s = sesBul(v); if (s) return s; } return null; };
let pcm = null;
for (let ak = 0, deneme = 0; deneme < 8 && !pcm; deneme++) {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST', headers: { 'x-goog-api-key': anahtarlar[ak], 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: ayar.model, input: [{ type: 'user_input', content: [{ type: 'text', text: metin, annotations: [{ type: 'speech_metadata', style: tarif }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: ses }] } }),
  });
  const govde = await r.text();
  if (r.ok) { const d = sesBul(JSON.parse(govde)); if (!d) throw new Error('cevapta ses yok'); pcm = Buffer.from(d, 'base64'); break; }
  if (r.status === 429 && /per ?day|PerDay|daily/i.test(govde) && ak + 1 < anahtarlar.length) { ak++; console.log(`  günlük kota doldu, ${ak + 1}. anahtar`); continue; }
  if (r.status === 429 || r.status >= 500) { const m = govde.match(/retry in (\d+)/i); const sn = m ? Number(m[1]) + 2 : 30; console.log(`  bekle ${sn} sn (${r.status})`); await new Promise((c) => setTimeout(c, sn * 1000)); continue; }
  throw new Error(`${r.status}: ${govde.slice(0, 300)}`);
}
if (!pcm) throw new Error('ses alınamadı');
let data = pcm, sr = 24000;
if (pcm.toString('ascii', 0, 4) === 'RIFF') { let i = 12; while (i + 8 <= pcm.length) { const id = pcm.toString('ascii', i, i + 4), n = pcm.readUInt32LE(i + 4); if (id === 'fmt ') sr = pcm.readUInt32LE(i + 12); if (id === 'data') { data = pcm.subarray(i + 8, i + 8 + n); break; } i += 8 + n + (n % 2); } }
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
const CIK = join(KOK, 'ciktilar', 'ses-ornek'); mkdirSync(CIK, { recursive: true });
const dosya = join(CIK, `${konusma}-${ad ?? ses}`);
writeFileSync(`${dosya}.wav`, Buffer.concat([h, data]));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dosya}.wav`, '-ac', '1', '-codec:a', 'libmp3lame', '-q:a', '4', `${dosya}.mp3`]);
console.log(`hazır: ${(data.length / 2 / sr).toFixed(1)} sn → ${dosya}.mp3`);
