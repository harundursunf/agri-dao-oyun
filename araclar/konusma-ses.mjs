// Oyun içi konuşmaların seslendirmesi (Gemini TTS, ücretsiz katman). C:\KürtçeReels\araclar\ses-gemini-coklu.mjs ile aynı yöntem:
// her karakterin bütün cümleleri TEK istekte (<long pause> ile), sessizliklerden bölünür, kırpılır; telefon için mono MP3'e çevrilir.
// Kullanım: node araclar/konusma-ses.mjs <konusma> [--sadece apo] [--eksik] [--bol] [--kesim apo=1.2,3.4,...]
//   Cümleler kişi ve 'grup'a göre ayrı istekte okunur (KISILER[kim].grupStil[grup] tarife eklenir); --kesim/--sadece anahtarı
//   'apo' ya da 'apo-hikaye'. --eksik: yalnız ses dosyası henüz olmayan cümleler (eski kayıtlar korunur).
//   <konusma>: ornek/konusmalar/<konusma>.js (KISILER, CUMLELER, okunus)
//   Çıktı: ornek/ses/konusma/<konusma>/<id>.mp3 + ornek/ses/konusma/<konusma>.json (süreler); ham kayıt ciktilar/konusma/<konusma>/
//   --bol: istek atmadan saklı ham kaydı yeniden böler. --kesim: o karakterin ham kaydını verilen saniyelerden böler.
// Anahtar: C:\KürtçeReels\.gemini-key, günlük kota dolarsa -3, -4 (ya da GEMINI_API_KEY). Anahtar ekrana yazılmaz.
// Model ve kota: C:\KürtçeReels\araclar\ses-ayar.json; dakikada 3 istek, karakterler arasında 25 sn beklenir.
// Kesimi doğrulamak: node C:/KürtçeReels/araclar/ses-dinle.mjs <ham wav> "cümle1|cümle2|…" (TTS kotası harcamaz).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

process.on('uncaughtException', (e) => { console.error(`HATA: ${e.message}`); process.exit(1); });
const KOK = join(import.meta.dirname, '..'), REELS = 'C:/KürtçeReels';
const ayar = JSON.parse(readFileSync(join(REELS, 'araclar', 'ses-ayar.json'), 'utf8'));
const API = 'https://generativelanguage.googleapis.com/v1beta';
const argv = process.argv.slice(2);
const deger = (ad) => { const i = argv.indexOf(ad); return i >= 0 ? argv[i + 1] : null; };
const ad = argv.find((a, i) => !a.startsWith('--') && !['--sadece', '--kesim'].includes(argv[i - 1]));
if (!ad) throw new Error('Kullanım: node araclar/konusma-ses.mjs <konusma> [--sadece kim] [--bol] [--kesim kim=s1,s2,…]');
const yenidenBol = argv.includes('--bol'), eksik = argv.includes('--eksik');
const sadece = deger('--sadece');
const elleKesim = {};
if (deger('--kesim')) for (const p of deger('--kesim').split(';')) { const [kim, s] = p.split('='); elleKesim[kim] = s.split(',').map(Number); }
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const anahtarlar = process.env.GEMINI_API_KEY ? [process.env.GEMINI_API_KEY]
  : ['.gemini-key', '.gemini-key-3', '.gemini-key-4'].map((f) => join(REELS, f)).filter(existsSync).map((f) => readFileSync(f, 'utf8').trim());
let ak = 0;

const sesBul = (o) => {
  if (!o || typeof o !== 'object') return null;
  if (o.type === 'audio' && typeof o.data === 'string') return o.data;
  if (o.inlineData?.data) return o.inlineData.data;
  for (const v of Object.values(o)) { const s = sesBul(v); if (s) return s; }
  return null;
};
const pcmAl = (buf) => {
  let sr = 24000;
  if (buf.toString('ascii', 0, 4) === 'RIFF') {
    let i = 12;
    while (i + 8 <= buf.length) {
      const id = buf.toString('ascii', i, i + 4);
      const n = Math.min(buf.readUInt32LE(i + 4), buf.length - i - 8);
      if (id === 'fmt ') sr = buf.readUInt32LE(i + 12);
      if (id === 'data') return { pcm: buf.subarray(i + 8, i + 8 + n), sr };
      i += 8 + n + (n % 2);
    }
  }
  return { pcm: buf, sr };
};
async function sentezle(metin, stil, ses) {
  if (!anahtarlar.length) throw new Error('Gemini anahtarı yok (C:\\KürtçeReels\\.gemini-key)');
  for (let deneme = 0; deneme < 8; deneme++) {
    const r = await fetch(`${API}/interactions`, {
      method: 'POST', headers: { 'x-goog-api-key': anahtarlar[ak], 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: ayar.model, input: [{ type: 'user_input', content: [{ type: 'text', text: metin, annotations: [{ type: 'speech_metadata', style: stil }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: ses }] } }),
    });
    const govde = await r.text();
    if (r.ok) { const d = sesBul(JSON.parse(govde)); if (!d) throw new Error('cevapta ses yok'); return pcmAl(Buffer.from(d, 'base64')); }
    if (r.status === 429 && /per ?day|PerDay|daily/i.test(govde)) {
      if (ak + 1 < anahtarlar.length) { ak++; console.log(`  günlük kota doldu, ${ak + 1}. anahtara geçiliyor`); continue; }
      throw new Error('Bütün anahtarların günlük kotası doldu (Türkiye saatiyle 11:00\'de yenilenir).');
    }
    if (r.status === 429 || r.status >= 500) { const m = govde.match(/retry in (\d+)/i); const sn = m ? Number(m[1]) + 2 : 30; console.log(`  bekle ${sn} sn (${r.status})`); await bekle(sn * 1000); continue; }
    throw new Error(`${r.status}: ${govde.slice(0, 400)}`);
  }
  throw new Error('çok fazla deneme');
}
const ornekle = (pcm) => { const n = Math.floor(pcm.length / 2); const o = new Int16Array(n); for (let i = 0; i < n; i++) o[i] = pcm.readInt16LE(i * 2); return o; };
const sesliPencereler = (ornek, sr) => { const p = Math.round(sr * 0.01), s = []; for (let i = 0; i + p <= ornek.length; i += p) { let t = 0; for (let j = i; j < i + p; j++) t += ornek[j] * ornek[j]; s.push(Math.sqrt(t / p) / 32768 > 0.015); } return s; };
const yumusat = (sesli, enKisa) => { const s = sesli.slice(); for (let i = 0; i < s.length;) { if (!s[i]) { i++; continue; } let j = i; while (j < s.length && s[j]) j++; if (j - i < enKisa) s.fill(false, i, j); i = j; } return s; };
const bosluklariBul = (sesli, enAz) => { const ilk = sesli.indexOf(true), son = sesli.lastIndexOf(true), b = []; let k = null; for (let w = ilk; w <= son; w++) { if (!sesli[w]) { if (k === null) k = w; } else if (k !== null) { if (w - k >= enAz) b.push([k, w]); k = null; } } return b; };
// Sessizliklerden N parçaya böl: cümle uzunluklarına (harf sayısı) en uygun N-1 boşluk (dinamik programlama)
function bol(ornek, sr, metinler) {
  const p = Math.round(sr * 0.01);
  const sesli = yumusat(sesliPencereler(ornek, sr), 12);
  const ilk = sesli.indexOf(true), son = sesli.lastIndexOf(true) + 1;
  const adaylar = bosluklariBul(sesli, 30);
  const N = metinler.length, G = adaylar.length;
  if (N === 1) return [ornek];
  if (G < N - 1) return null;
  const harf = metinler.map((m) => m.replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}]/gu, '').length);
  const toplamHarf = harf.reduce((a, b) => a + b, 0);
  const ceza = (j) => 0.3 * Math.max(0, 1 - (adaylar[j][1] - adaylar[j][0]) / 100);
  const coz = (hiz) => {
    const m = (a, b, i) => { const e = harf[i] * hiz; return (((b - a) - e) / e) ** 2; };
    const dp = Array.from({ length: N - 1 }, () => new Array(G).fill(Infinity));
    const geri = Array.from({ length: N - 1 }, () => new Array(G).fill(-1));
    for (let j = 0; j < G; j++) dp[0][j] = m(ilk, adaylar[j][0], 0) + ceza(j);
    for (let i = 1; i < N - 1; i++) for (let j = i; j < G; j++) for (let q = i - 1; q < j; q++) { const c = dp[i - 1][q] + m(adaylar[q][1], adaylar[j][0], i) + ceza(j); if (c < dp[i][j]) { dp[i][j] = c; geri[i][j] = q; } }
    let enIyi = Infinity, j0 = -1;
    for (let j = N - 2; j < G; j++) { const c = dp[N - 2][j] + m(adaylar[j][1], son, N - 1); if (c < enIyi) { enIyi = c; j0 = j; } }
    const secilen = [];
    for (let i = N - 2, j = j0; i >= 0; j = geri[i][j], i--) secilen.unshift(adaylar[j]);
    return { maliyet: enIyi, secilen };
  };
  const enUzun = adaylar.map(([a, b]) => b - a).sort((a, b) => b - a).slice(0, N - 1).reduce((a, b) => a + b, 0);
  let sonuc = coz((son - ilk - enUzun) / toplamHarf);
  const bosluk = sonuc.secilen.reduce((a, [x, y]) => a + y - x, 0);
  sonuc = coz((son - ilk - bosluk) / toplamHarf);
  console.log(`  bölme: ${G} boşluktan ${N - 1} sınır, uyum hatası ${sonuc.maliyet.toFixed(2)}${sonuc.maliyet > 1 ? '  UYARI: ses-dinle ile kontrol edin' : ''}`);
  const kesimler = [0, ...sonuc.secilen.map(([a, b]) => Math.round((a + b) / 2) * p), ornek.length];
  return kesimler.slice(0, -1).map((a, i) => ornek.slice(a, kesimler[i + 1]));
}
function kirp(ornek, sr) { // baştaki/sondaki sessizlik ve kısa tıkırtılar atılır
  const p = Math.round(sr * 0.01);
  const sesli = yumusat(sesliPencereler(ornek, sr), 4);
  const kosu = [];
  for (let i = 0; i < sesli.length;) { if (!sesli[i]) { i++; continue; } let j = i; while (j < sesli.length && sesli[j]) j++; kosu.push([i, j]); i = j; }
  if (!kosu.length) throw new Error('üretilen ses boş');
  while (kosu.length > 1 && kosu[0][1] - kosu[0][0] < 15 && kosu[1][0] - kosu[0][1] >= 30) kosu.shift();
  while (kosu.length > 1 && kosu.at(-1)[1] - kosu.at(-1)[0] < 15 && kosu.at(-1)[0] - kosu.at(-2)[1] >= 30) kosu.pop();
  const bas = Math.max(0, kosu[0][0] - 4), bit = Math.min(sesli.length, kosu.at(-1)[1] + 12);
  return ornek.slice(bas * p, Math.min(ornek.length, bit * p));
}
function wavYaz(dosya, ornek, sr) {
  const veri = Buffer.alloc(ornek.length * 2);
  ornek.forEach((v, i) => veri.writeInt16LE(v, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + veri.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(veri.length, 40);
  writeFileSync(dosya, Buffer.concat([h, veri]));
}
const mp3Yaz = (wav, mp3) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-codec:a', 'libmp3lame', '-q:a', '5', mp3]);

const mod = await import(pathToFileURL(join(KOK, 'ornek', 'konusmalar', `${ad}.js`)).href);
const { KISILER, CUMLELER, okunus } = mod;
const HAM = join(KOK, 'ciktilar', 'konusma', ad), CIK = join(KOK, 'ornek', 'ses', 'konusma', ad);
mkdirSync(HAM, { recursive: true }); mkdirSync(CIK, { recursive: true });
const manYolu = join(KOK, 'ornek', 'ses', 'konusma', `${ad}.json`);
const man = existsSync(manYolu) ? JSON.parse(readFileSync(manYolu, 'utf8')) : { klipler: {} };
man.model = ayar.model;

// kişi + grup başına bir istek
const obekler = new Map();
for (const [id, c] of Object.entries(CUMLELER)) {
  if (eksik && existsSync(join(CIK, `${id}.mp3`))) continue;
  const anahtar = c.grup ? `${c.kim}-${c.grup}` : c.kim;
  if (!obekler.has(anahtar)) obekler.set(anahtar, { kim: c.kim, grup: c.grup ?? null, liste: [] });
  obekler.get(anahtar).liste.push({ id, soz: c.soz ?? okunus(c.ku) });
}
let ilkIstek = true;
for (const [obek, { kim, grup, liste }] of obekler) {
  if (sadece && obek !== sadece && kim !== sadece) continue;
  if (!liste.length) continue;
  const { ses } = KISILER[kim];
  const stil = [KISILER[kim].stil, grup ? KISILER[kim].grupStil?.[grup] : ''].filter(Boolean).join(' ');
  const hamYol = join(HAM, `_tamami-${obek}${eksik ? '-ek' : ''}.wav`);
  let ornek, sr;
  if (yenidenBol || elleKesim[obek]) {
    if (!existsSync(hamYol)) throw new Error(`saklı kayıt yok: ${hamYol}`);
    ({ pcm: ornek, sr } = pcmAl(readFileSync(hamYol))); ornek = ornekle(ornek);
    console.log(`${obek}: saklı kayıt yeniden bölünüyor`);
  } else {
    if (!ilkIstek) { console.log('  dakikalık kota için 25 sn bekleniyor'); await bekle(25000); }
    ilkIstek = false;
    console.log(`${obek} (${ses}): ${liste.length} cümle tek istekte`);
    const r = await sentezle(liste.map((c) => c.soz).join(' <long pause> '), stil, ses);
    ornek = ornekle(r.pcm); sr = r.sr;
    wavYaz(hamYol, ornek, sr);
    console.log(`  ham kayıt ${(ornek.length / sr).toFixed(1)} sn → ${hamYol}`);
  }
  const elle = elleKesim[obek];
  if (elle && elle.length !== liste.length - 1) throw new Error(`${obek}: --kesim ${liste.length - 1} sınır istiyor, ${elle.length} verildi`);
  const parcalar = elle
    ? [0, ...elle.map((s) => Math.round(s * sr)), ornek.length].slice(0, -1).map((a, i, d) => ornek.slice(a, i + 1 < d.length ? d[i + 1] : ornek.length))
    : bol(ornek, sr, liste.map((c) => c.soz));
  if (!parcalar) throw new Error(`${obek}: cümleler ayrılamadı (boşluk sayısı az)`);
  let t = 0;
  liste.forEach((c, i) => {
    const kesit = kirp(parcalar[i], sr), wav = join(HAM, `${c.id}.wav`);
    wavYaz(wav, kesit, sr); mp3Yaz(wav, join(CIK, `${c.id}.mp3`));
    man.klipler[c.id] = { sure: +(kesit.length / sr).toFixed(2), soz: c.soz, kim, kayit: `_tamami-${obek}${eksik ? '-ek' : ''}.wav`, bas: +(t / sr).toFixed(2) };
    t += parcalar[i].length;
    console.log(`  ${c.id}: ${(kesit.length / sr).toFixed(2)} sn  "${CUMLELER[c.id].ku}"`);
  });
  writeFileSync(manYolu, JSON.stringify(man, null, 1));
}
console.log(`hazır: ${Object.keys(man.klipler).length} cümle → ${manYolu}`);
