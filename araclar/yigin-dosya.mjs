// JS belleğini kim tutuyor: telefon profilinde oyunu açar, yaşayan nesneleri onları ayıran dosyaya ve işleve göre toplar (örneklemeli yığın ölçümü, ~1 dk).
//   node araclar/yigin-dosya.mjs [oyun klasörünün kökü, varsayılan bu depo]     X, Z: arabanın konacağı yer (varsayılan Doğubayazıt çarşısının yanı) · N: yazılacak satır · PORT · SORGU: adrese eklenen
// İki sürümü kıyaslamak için iki kökle ayrı ayrı koş (JSON=<dosya>: dosya ve işlev başına MB'yi yazar).
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const KOK = process.argv[2] ?? path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8274), N = +(process.env.N ?? 28), bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); let tarayici;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const b = await tarayici.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const s = await b.newPage(), c = await b.newCDPSession(s); await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.startSampling', { samplingInterval: 32768 });
  await s.goto(`http://localhost:${PORT}/?${process.env.SORGU ?? ''}`); await s.waitForSelector('#menuBasla', { timeout: 180000 }); await s.click('#menuBasla'); await bekle(12000);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'arac'), [+(process.env.X ?? -4000), +(process.env.Z ?? -2950)]); await bekle(9000); await c.send('HeapProfiler.collectGarbage'); await bekle(500); await c.send('HeapProfiler.collectGarbage');
  const { profile } = await c.send('HeapProfiler.stopSampling'), u = await c.send('Runtime.getHeapUsage'), D = new Map(), F = new Map(); let top = 0;
  (function gez(n, ust) { const m = n.selfSize ?? 0, f = n.callFrame, benim = f.url ? f : ust; if (m) { top += m; const d = (benim?.url || '(yerleşik)').replace(/^.*?localhost:\d+\//, '').replace(/\?.*$/, ''), k = d + ' ' + (benim?.functionName || '(adsız)') + ':' + ((benim?.lineNumber ?? -1) + 1) + (benim === f ? '' : ' · ' + f.functionName); D.set(d, (D.get(d) ?? 0) + m); F.set(k, (F.get(k) ?? 0) + m); } for (const q of n.children ?? []) gez(q, benim); })(profile.head, null); // push, set gibi yerleşik işlev onu çağıranın hesabına
  const mb = (v) => (v / 1048576).toFixed(1).padStart(6), yaz = (M, n) => [...M].sort((p, q) => q[1] - p[1]).slice(0, n).map(([k, v]) => mb(v) + '  ' + k).join('\n');
  console.log(`JS ${mb(u.usedSize)} MB (örneklenen ${mb(top)}) + dizi ${mb(u.backingStorageSize ?? 0)}\n-- dosya\n${yaz(D, N)}\n-- işlev\n${yaz(F, N)}`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(Object.fromEntries([['dosya', D], ['islev', F]].map(([ad, M]) => [ad, Object.fromEntries([...M].map(([k, v]) => [k, +(v / 1048576).toFixed(2)]))]))));
} finally { await tarayici?.close().catch(() => {}); sunucu.kill(); }
