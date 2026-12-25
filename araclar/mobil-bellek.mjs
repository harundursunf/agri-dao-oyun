// Telefon profilinde bellek: şehirde 12 noktayı gezer, her durakta canlı JS belleğini, dizi belleğini ve ekran kartına yüklenen tamponları (MB) yazar.
// Sayılar gezdikçe büyüyorsa bir şey birikiyor demektir (2026-12-23: ev ayrıntısı hiç silinmiyordu, telefonda sayfa kapanıyordu).
// Kullanım: node araclar/mobil-bellek.mjs [oyun klasörünün kökü, varsayılan bu depo]    DUR=7000: durak başına ms    DURAK="x,z;x,z": yalnız bu duraklar    ~100 sn sürer
import { spawn } from 'node:child_process';
import path from 'node:path';
const KOK = process.argv[2] ?? path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8272), DUR = +(process.env.DUR ?? 7000), bekle = (ms) => new Promise((c) => setTimeout(c, ms)), MB = (v) => ((v ?? 0) / 1048576).toFixed(0);
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); let tarayici;
const GEZ = process.env.DURAK?.split(';').map((q) => q.split(',').map(Number)) ?? [[-3710, -2663], [-4000, -2950], [-4300, -3500], [-4900, -3600], [-5600, -4300], [-4300, -5000], [-3000, -4600], [-1900, -5200], [-5900, -3200], [-6900, -3700], [-5400, -2300], [-3710, -2663]];
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const b = await tarayici.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const s = await b.newPage(), hata = []; s.on('pageerror', (e) => hata.push(e.message)); const c = await b.newCDPSession(s); await c.send('HeapProfiler.enable');
  await s.addInitScript(() => { // ekran kartı tamponlarının toplamı
    const p = WebGL2RenderingContext.prototype, B = new Map(), bag = new Map(); let top = 0; const d = p.bufferData, sil = p.deleteBuffer, bb = p.bindBuffer;
    p.bindBuffer = function (t, x) { bag.set(t, x); return bb.call(this, t, x); };
    p.bufferData = function (t, a, ...r) { const x = bag.get(t), n = typeof a === 'number' ? a : (a?.byteLength ?? 0); top += n - (B.get(x) ?? 0); B.set(x, n); return d.call(this, t, a, ...r); };
    p.deleteBuffer = function (x) { top -= B.get(x) ?? 0; B.delete(x); return sil.call(this, x); }; window.__tampon = () => top;
  });
  await s.goto(`http://localhost:${PORT}/`); await s.waitForSelector('#menuBasla', { timeout: 180000 }); await s.click('#menuBasla'); await bekle(12000);
  for (const [x, z] of GEZ) {
    await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'arac'), [x, z]); await bekle(DUR); await c.send('HeapProfiler.collectGarbage');
    const u = await c.send('Runtime.getHeapUsage'), g = await s.evaluate(() => window.__tampon());
    console.log(`${x},${z}`.padEnd(13), `JS ${MB(u.usedSize)} + dizi ${MB(u.backingStorageSize)} + ekran kartı ${MB(g)} = ${MB(u.usedSize + (u.backingStorageSize ?? 0) + g)} MB ·`, await s.evaluate(() => document.getElementById('olcum')?.textContent));
  }
  console.log(hata.length ? `HATA: ${hata.slice(0, 3).join(' | ')}` : 'hata yok'); process.exitCode = hata.length ? 1 : 0;
} finally { await tarayici?.close().catch(() => {}); sunucu.kill(); }
