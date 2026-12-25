// 5. Reels "Ağrı'da oyun yaptık!" çekimi (2026-12-22): oyunu tek pencerede açar, sahte saatle kare kare ilerletir, çekimleri
// 1080x1920 mp4 yazar. Sahneler araclar/reels5-sahne.mjs içinde; kareler ciktilar/reels5/senaryo.jpg'de onaylandı.
// Oyun dosyası değişmez: kamera ve duruşlar scene.onBeforeRender kancasıyla verilir (yöntem reels-mevsim-cek.mjs'teki gibi).
//   node araclar/reels5-cek.mjs --cekim hepsi            bütün çekimler → ciktilar/reels5/klip/<ad>.mp4, sonra kapanır
//   node araclar/reels5-cek.mjs --acik                   pencere açık kalır, komut beklenir (3 saat sonra kendi kapanır):
//     curl -s --data-binary 'cek k05,k06' localhost:8148      sahne dosyası yeniden okunur, yalnız bunlar çekilir
//     curl -s --data-binary 'dene k05'    localhost:8148      540x960 deneme + 6 karelik şerit (klip/dene-<ad>.jpg)
//     curl -s --data-binary 'KAPAT'       localhost:8148
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8147, KOMUT = 8148, FPS = 30, CIK = path.join(KOK, 'ciktilar', 'reels5', 'klip');
const bekle = (ms) => new Promise((c) => setTimeout(c, ms)), arg = (ad) => { const i = process.argv.indexOf(ad); return i < 0 ? null : process.argv[i + 1]; };
fs.mkdirSync(CIK, { recursive: true });
// başka oturumun deneme tarayıcısı açıkken başlama (bellek yetmez, kare hızı düşer)
const baska = () => Number(execFileSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"name='msedge.exe'\" | Where-Object { $_.CommandLine -match 'playwright_chromiumdev_profile' -and $_.CommandLine -notmatch '--type=' }).Count"], { encoding: 'utf8' }).trim());
for (let i = 0; baska() > 0; i++) { if (!i) console.log('başka oturumun tarayıcısı açık, bekleniyor'); await bekle(10000); }

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici; const kapat = async (kod = 0) => { await tarayici?.close().catch(() => {}); sunucu.kill(); process.exit(kod); };
process.on('uncaughtException', (e) => { console.log('HATA', e.message); kapat(1); });
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
const t0 = Date.now(), gunluk = [];
tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
const s = await tarayici.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
s.on('pageerror', (e) => gunluk.push('sayfa hatası ' + e.message.slice(0, 200))); s.on('crash', () => { console.log('sekme çöktü'); kapat(1); });
await s.clock.install({ time: new Date() });
await s.goto(`http://localhost:${PORT}/?mevsim=yaz&hava=acik&saat=11&kalite=yuksek&ertelesiz`);
await s.waitForFunction(() => window.__oyun && window.__arazi && window.__garaj, null, { timeout: 200000 }); await bekle(800);
const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await b.count()) await b.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter'));
await bekle(1500); await s.evaluate(() => window.__oyun.koyYukle?.()); await bekle(1500);
await s.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important} canvas.gizli{visibility:hidden!important}' });
await s.evaluate(`(async () => { ${fs.readFileSync(path.join(KOK, 'araclar', 'reels5-sayfa.js'), 'utf8')} })()`);
await s.clock.pauseAt(new Date((await s.evaluate(() => Date.now())) + 5000));

const kare = async (n = 1) => { for (let i = 0; i < n; i++) await s.clock.runFor(1000 / FPS); };
const basili = new Set();
const tus = async (kod, ac) => { if (ac && !basili.has(kod)) { basili.add(kod); await s.keyboard.down(kod); } else if (!ac && basili.has(kod)) { basili.delete(kod); await s.keyboard.up(kod); } };
const birak = async () => { for (const k of [...basili]) await tus(k, false); };
// düz çizgi sürücüsü: (x, z) noktasından yon doğrultusundaki çizgiyi izler; hız m/sn; hiz 0 → fren
const sur = async ({ x, z, yon, hiz, yana = 0, bak = 9 }) => {
  const k = await s.evaluate(() => { const r = window.__oyun.kip === 'arazi' ? window.__arazi.surus : window.__surus; return { x: r.x, z: r.z, yon: r.yon, hiz: r.hiz }; });
  const fx = Math.sin(yon), fz = Math.cos(yon), il = (k.x - x) * fx + (k.z - z) * fz + bak, hx = x + fx * il + fz * yana, hz = z + fz * il - fx * yana;
  const f = Math.atan2(hx - k.x, hz - k.z) - k.yon, fark = Math.atan2(Math.sin(f), Math.cos(f)), dur = hiz <= 0;
  await tus('KeyA', !dur && fark > 0.02); await tus('KeyD', !dur && fark < -0.02); await tus('KeyW', !dur && k.hiz < hiz); await tus('Space', dur && k.hiz > 0.15);
  return k;
};
// çekim: her(f, u, sn) her karede çağrılır; dene: küçük boy + şerit
const kayit = (dene) => async (ad, sn, her) => {
  const N = Math.round(sn * FPS), mp4 = path.join(CIK, `${dene ? 'dene-' : ''}${ad}.mp4`), t = Date.now();
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', dene ? '22' : '13', '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const bitti = new Promise((c) => ff.on('close', c));
  for (let f = 0; f < N; f++) {
    const u = f / (N - 1); await s.evaluate(([u, t]) => { window.__hu = u; window.__ht = t; }, [u, f / FPS]); await her?.(f, u, f / FPS); await kare();
    const d = await s.screenshot({ type: 'jpeg', quality: dene ? 80 : 95, timeout: 60000 }); if (!ff.stdin.write(d)) await new Promise((c) => ff.stdin.once('drain', c));
  }
  ff.stdin.end(); await bitti;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', `select='not(mod(n\\,${Math.max(1, Math.floor(N / 6))}))',scale=300:-1,tile=6x1`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(CIK, `serit-${ad}.jpg`)]);
  return `${ad} ${sn} sn (${((Date.now() - t) / 1000).toFixed(0)} sn sürdü)`;
};
const boy = async (dene) => { const w = dene ? 540 : 1080; if (s.viewportSize().width !== w) { await s.setViewportSize({ width: w, height: (w * 16) / 9 }); await kare(4); await bekle(300); await kare(4); } };
const cek = async (adlar, dene) => {
  const { SAHNELER } = await import(new URL(`./reels5-sahne.mjs?v=${Date.now()}`, import.meta.url)), L = adlar === 'hepsi' ? Object.keys(SAHNELER) : adlar.split(','), cikti = [];
  await boy(dene); const ctx = { s, kare, bekle, tus, birak, sur, kayit: kayit(dene), FPS, KOK };
  for (const ad of L) { try { if (!SAHNELER[ad]) throw new Error('böyle bir sahne yok'); const r = await SAHNELER[ad](ctx); cikti.push([].concat(r ?? ad).join(' | ')); } catch (e) { cikti.push(`${ad} HATA ${e.message.slice(0, 500)}`); } await birak(); cikti.push(...gunluk.splice(0).slice(0, 4).map((x) => '! ' + x)); }
  return cikti.join('\n');
};
console.log(`oyun hazır (${((Date.now() - t0) / 1000).toFixed(0)} sn)`);
if (process.argv.includes('--acik')) {
  let sira = Promise.resolve();
  http.createServer((q, y) => { let g = ''; q.on('data', (d) => (g += d)); q.on('end', () => { g = g.trim(); if (g === 'KAPAT') { y.end('kapandı\n'); return kapat(); } if (g === 'hazir') return y.end('evet\n');
    sira = sira.then(async () => { const t = Date.now(), [k, ad] = g.split(/\s+/); let r; try { r = k === 'cek' || k === 'dene' ? await cek(ad, k === 'dene') : JSON.stringify(await s.evaluate(g)); } catch (e) { r = 'HATA ' + e.message.slice(0, 700); } y.end(`${r}\n(${((Date.now() - t) / 1000).toFixed(0)} sn)\n`); }); }); }).listen(KOMUT);
  setTimeout(kapat, 3 * 3600 * 1000).unref?.();
} else { console.log(await cek(arg('--cekim') ?? 'hepsi', process.argv.includes('--dene'))); await kapat(); }
