// Hikâye denemelerinin ortak kilidi: hikaye-denetle.mjs ile hikaye-oyna.mjs aynı anda koşmaz (bellek az). Kilidi tutan süreç ölmüşse kilit alınır.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export function hikayeKilidi() {
  const kilit = path.join(os.tmpdir(), 'rota-hikaye-denetle.kilit'), bekle = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), canli = (p) => { try { process.kill(p, 0); return true; } catch (h) { return h.code === 'EPERM'; } }; let yazdi = false;
  for (let t = 0; ; t++) {
    try { fs.writeFileSync(kilit, String(process.pid), { flag: 'wx' }); break; } catch {}
    let p = 0; try { p = Number(fs.readFileSync(kilit, 'utf8')); } catch { continue; } if (!p || !canli(p)) { try { fs.unlinkSync(kilit); } catch {} continue; }
    if (!yazdi) { yazdi = true; console.log(`başka bir hikâye denemesi koşuyor (süreç ${p}), sıra bekleniyor…`); } if (t > 900) { console.error('15 dakikadır sıra gelmedi'); process.exit(3); } bekle(1000);
  }
  process.on('exit', () => { try { if (fs.readFileSync(kilit, 'utf8') === String(process.pid)) fs.unlinkSync(kilit); } catch {} }); process.on('SIGINT', () => process.exit(130));
}
