// Motosiklet motor sesleri (ornek/motor-ses.js) çevrimdışı çizilip WAV olarak kaydedilir (bu bilgisayardaki Edge).
// Senaryo (~17 sn): rölanti → boşta iki gaz kökleme → tam gazla kalkış ve vites çıkma → gaz kesme (motor freni,
// patlamalar, vites düşme) → fren ve rölanti.
// Kullanım: node araclar/motor-ses-dene.mjs [profil,...]  → ciktilar/motor/ses-<profil>.wav
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8171;
const PROFILLER = (process.argv[2] ?? 'sport,hiper,naked,enduro').split(',');
const CIK = path.join(KOK, 'ciktilar', 'motor'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });

const SAYFA = `<!doctype html><html><head><meta charset="utf-8"></head><body><script type="module">
import { motosikletSesiKur, MOTOR_SES } from '/motor-ses.js';
window.__ciz = async (ad) => {
  const sr = 44100, sure = 17, off = new OfflineAudioContext(1, sr * sure, sr);
  const ana = off.createGain(); ana.gain.value = 0.9; ana.connect(off.destination);
  const m = motosikletSesiKur(off, ana, ad);
  const p = MOTOR_SES[ad], vmax = p.vites[p.vites.length - 1] / 3.6 * 0.96, amax = ad === 'enduro' ? 6.5 : 9.5;
  const s = { hiz: 0, gazOrani: 0 }, dt = 1 / 60, gunluk = [];
  for (let t = 0; t < sure; t += dt) {
    let gaz = 0, fren = 0;
    if ((t > 2.0 && t < 2.35) || (t > 3.0 && t < 3.45)) gaz = 1;        // boşta kökleme
    else if (t >= 4.5 && t < 12.0) gaz = 1;                              // tam gaz
    else if (t >= 12.0 && t < 14.5) gaz = 0;                             // gaz kesik: motor freni
    else if (t >= 14.5 && t < 16.0) fren = 1;
    if (t < 4.5) s.hiz = 0;
    else s.hiz = Math.max(0, s.hiz + (gaz ? amax * Math.pow(Math.max(0, 1 - s.hiz / vmax), 0.75) : -(fren ? 9 : 2.2)) * dt);
    s.gazOrani = gaz;
    m.guncelle(dt, s, t);
    if (Math.abs(t * 4 - Math.round(t * 4)) < dt * 2) gunluk.push(t.toFixed(2) + 's ' + Math.round(s.hiz * 3.6) + 'kmh v' + m.vites + ' ' + Math.round(m.rpm) + 'rpm');
  }
  const buf = await off.startRendering();
  const x = buf.getChannelData(0); let tepe = 0, rms = 0; for (const v of x) { tepe = Math.max(tepe, Math.abs(v)); rms += v * v; }
  rms = Math.sqrt(rms / x.length);
  const k = 1.05; // ortak seviye: motorlar arasındaki güç farkı dosyada da duyulsun
  const n = x.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b);
  const yaz = (o, s2) => { for (let i = 0; i < s2.length; i++) d.setUint8(o + i, s2.charCodeAt(i)); };
  yaz(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); yaz(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); yaz(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i] * k)) * 32767, true);
  let ikili = ''; const u8 = new Uint8Array(b); for (let i = 0; i < u8.length; i += 0x8000) ikili += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return { wav: btoa(ikili), tepe, rms, gunluk };
};
window.__hazir = true;
</script></body></html>`;

let hata = 0;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge' });
  const s = await tarayici.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  await s.route(`http://localhost:${PORT}/__ses.html`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA }));
  await s.goto(`http://localhost:${PORT}/__ses.html`);
  await s.waitForFunction(() => window.__hazir, null, { timeout: 30000 });
  for (const ad of PROFILLER) {
    const t0 = Date.now();
    const r = await s.evaluate((a) => window.__ciz(a), ad);
    const dosya = path.join(CIK, `ses-${ad}.wav`);
    fs.writeFileSync(dosya, Buffer.from(r.wav, 'base64'));
    console.log(`${ad.padEnd(7)} ${((Date.now() - t0) / 1000).toFixed(1)} sn · tepe ${r.tepe.toFixed(2)} · rms ${r.rms.toFixed(3)} → ${dosya}`);
    console.log('   ', r.gunluk.filter((_, i) => i % 4 === 0).join(' | '));
  }
  await tarayici.close();
} finally { sunucu.kill(); }
process.exit(hata ? 1 : 0);
