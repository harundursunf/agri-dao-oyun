// 6. Reels "Hepsini yaptık!" çekimi (2026-12-25): seçilen ilçeyi oyunda açar, sahte saatle kare kare ilerletir. Oyun dosyası değişmez.
//   node araclar/reels6-cek.mjs <ilçe> <sahne,sahne|hepsi> [--dene | --video] [--ek "mevsim=kis&hava=kar"]
//     (seçeneksiz) kareler: sahne başına ilk, orta, son kare 540x960 → ciktilar/reels6/kare/<sahne>-1..3.jpg ve <sahne>.jpg (üçü yan yana)
//     --dene  540x960 küçük video → ciktilar/reels6/klip/dene-<sahne>.mp4        --video 1080x1920 → ciktilar/reels6/klip/<sahne>.mp4
//   Sahneler: araclar/reels6-sahne-*.mjs, dışa aktarılan SAHNELER = { <ilçe>: { <ad>: async (c) => … } } (yardımcılar reels6-ortak.mjs)
//   Colab'da koşmak için: node araclar/reels6-paket.mjs (dosyalar depoya gönderilmeden hücreyle taşınır).
//   Bu bilgisayarda aynı anda tek oyun açılır: sıra ve boş bellek ilce-sira.mjs ile beklenir. Sıradayken öldürme.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { siraAl } from './ilce-sira.mjs';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8166), FPS = 30, CIK = path.join(KOK, 'ciktilar', 'reels6');
const [ilce, istenen = 'hepsi'] = process.argv.slice(2), KIP = process.argv.includes('--video') ? 'video' : process.argv.includes('--dene') ? 'dene' : 'kare';
const ek = process.argv.includes('--ek') ? process.argv[process.argv.indexOf('--ek') + 1] : '', bekle = (ms) => new Promise((c) => setTimeout(c, ms));
for (const d of ['kare', 'klip']) fs.mkdirSync(path.join(CIK, d), { recursive: true });
const SAHNE = {}; for (const f of fs.readdirSync(import.meta.dirname).filter((x) => /^reels6-sahne-.*\.mjs$/.test(x))) try { Object.assign(SAHNE, (await import('./' + f)).SAHNELER?.[ilce] ?? {}); } catch (e) { console.log(`${f} okunamadı: ${e.message.slice(0, 200)}`); }
const L = istenen === 'hepsi' ? Object.keys(SAHNE) : istenen.split(','), yok = L.filter((x) => !SAHNE[x]);
if (!ilce || !L.length || yok.length) { console.error(`kullanım: node araclar/reels6-cek.mjs <ilçe> <sahneler>; bulunamayan: ${yok.join(', ') || 'bu ilçede sahne yok'}`); process.exit(2); }

if (!process.env.YEREL) await siraAl(2, 60); // YEREL: Colab (colab.py verir); orada bellek boldur, işler yan yana koşar
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let t, hata = 0; const gunluk = [], bas = Date.now(), gecen = () => ((Date.now() - bas) / 1000).toFixed(0);
const sonlandir = async (kod) => { await t?.close().catch(() => {}); sunucu.kill(); process.exit(kod); };
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => sonlandir(1));
setTimeout(() => { console.log('SÜRE DOLDU'); sonlandir(1); }, (KIP === 'video' ? 25 : 10) * 60e3).unref();
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const [W, H] = KIP === 'video' ? [1080, 1920] : [540, 960], s = await t.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  s.on('pageerror', (e) => gunluk.push('sayfa hatası ' + e.message.slice(0, 200))); s.on('crash', () => { console.log('sekme çöktü'); sonlandir(1); });
  await s.clock.install({ time: new Date('2026-07-10T11:00:00') });
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&mevsim=yaz&hava=acik&saat=11&kalite=yuksek&ertelesiz&${ek}`);
  await s.waitForFunction(() => window.__oyun && window.__arazi && window.__garaj, null, { timeout: 240000 }); await bekle(800);
  await s.waitForFunction(() => { document.getElementById('menuBasla')?.click(); return !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 60000, polling: 500 });
  await bekle(1200); await s.evaluate(() => window.__oyun.koyYukle?.()); await bekle(1200);
  await s.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important} canvas.gizli{visibility:hidden!important} .reelsAcik,.reelsAcik *{visibility:visible!important}' });
  await s.evaluate(`(async () => { ${fs.readFileSync(path.join(KOK, 'araclar', 'reels5-sayfa.js'), 'utf8')} })()`); // kamera kancası (window.__K), __saat, __yy, __temiz
  await s.clock.pauseAt(new Date((await s.evaluate(() => Date.now())) + 3000));
  console.log(`oyun hazır (${gecen()} sn) · ${await (await import('./reels6-ortak.mjs')).golge({ s })}`); await (await import('./reels6-ortak.mjs')).parkDuzelt({ s });
  // açılış hedefinin sarı ışık sütunu çekimde hiç görünmez (Harun, 2026-12-25)
  console.log(await s.evaluate(() => { const g = (window.__ctx.d ?? window.__ctx.dunya)?.gruplar?.isik; g?.removeFromParent(); return g ? 'hedef ışığı kaldırıldı' : 'UYARI: hedef ışığı bulunamadı'; }));
  // her çizimden sonra ekran kartı beklenir: bulutta kare bitmeden alınınca göl, dağ ya da kar bir kare kayboluyordu (Colab ölçümü: beklemeden 30 çekimin 23'ünde kayıp, bekleyince 8'de 0)
  await s.evaluate(() => { const S = window.__sahne, o = S.onAfterRender; S.onAfterRender = function (r, ...a) { o?.call(this, r, ...a); r.getContext().getError(); }; });

  const kare = async (n = 1) => { for (let i = 0; i < n; i++) await s.clock.runFor(1000 / FPS); };
  const basili = new Set(), tus = async (kod, ac) => { if (ac && !basili.has(kod)) { basili.add(kod); await s.keyboard.down(kod); } else if (!ac && basili.has(kod)) { basili.delete(kod); await s.keyboard.up(kod); } };
  const birak = async () => { for (const k of [...basili]) await tus(k, false); };
  const foto = (y, q = 92) => s.screenshot({ path: y, type: 'jpeg', quality: q, timeout: 60000 });
  // çekim: her(f, u, sn) her karede çağrılır (araç sürmek için); kareler kipinde yalnız ilk, orta, son kare kaydedilir
  const kayit = async (ad, sn, her) => {
    const N = Math.round(sn * FPS), t1 = Date.now(), adim = async (f) => { const u = f / (N - 1); await s.evaluate(([u, t]) => { window.__hu = u; window.__ht = t; }, [u, f / FPS]); await her?.(f, u, f / FPS); await kare(); };
    if (KIP === 'kare') { const G = [1, N >> 1, N - 1], y = (i) => path.join(CIK, 'kare', `${ad}-${i + 1}.jpg`); for (let f = 0; f < N; f++) { await adim(f); const i = G.indexOf(f); if (i >= 0) await foto(y(i)); }
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', y(0), '-i', y(1), '-i', y(2), '-filter_complex', 'hstack=3,scale=1200:-1', path.join(CIK, 'kare', `${ad}.jpg`)]); return `${ad}: 3 kare (${((Date.now() - t1) / 1000).toFixed(0)} sn)`; }
    const mp4 = path.join(CIK, 'klip', `${KIP === 'dene' ? 'dene-' : ''}${ad}.mp4`), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', KIP === 'dene' ? '22' : '13', '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] }), bitti = new Promise((c) => ff.on('close', c));
    for (let f = 0; f < N; f++) { await adim(f); const d = await s.screenshot({ type: 'jpeg', quality: KIP === 'dene' ? 80 : 95, timeout: 60000 }); if (!ff.stdin.write(d)) await new Promise((c) => ff.stdin.once('drain', c)); }
    ff.stdin.end(); await bitti; return `${ad}: ${sn} sn video (${((Date.now() - t1) / 1000).toFixed(0)} sn)`;
  };
  // düz çizgi sürücüsü: (x, z) noktasından yon doğrultusundaki çizgiyi izler; hız m/sn, 0 → fren
  const sur = async ({ x, z, yon, hiz, yana = 0, bak = 9 }) => {
    const k = await s.evaluate(() => { const r = window.__oyun.kip === 'arazi' ? window.__arazi.surus : window.__surus; return { x: r.x, z: r.z, yon: r.yon, hiz: r.hiz }; });
    const fx = Math.sin(yon), fz = Math.cos(yon), il = (k.x - x) * fx + (k.z - z) * fz + bak, hx = x + fx * il + fz * yana, hz = z + fz * il - fx * yana, a = Math.atan2(hx - k.x, hz - k.z) - k.yon, fark = Math.atan2(Math.sin(a), Math.cos(a)), dur = hiz <= 0;
    await tus('KeyA', !dur && fark > 0.02); await tus('KeyD', !dur && fark < -0.02); await tus('KeyW', !dur && k.hiz < hiz); await tus('Space', dur && k.hiz > 0.15); return k;
  };
  const c = { s, kare, bekle, tus, birak, sur, kayit, foto, FPS, KOK, KIP, ilce };
  for (const ad of L) {
    try { console.log([].concat(await SAHNE[ad](c) ?? ad).join(' | '), '·', await s.evaluate(() => { const y = window.__parkBilgi(); window.__parkAtlama = 0; return y; })); } catch (e) { hata++; console.log(`${ad} HATA ${e.message.slice(0, 500)}`); }
    await birak(); await s.evaluate(() => window.__temiz()); for (const x of gunluk.splice(0).slice(0, 4)) console.log('! ' + x);
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 500), gunluk.slice(0, 4).join(' | ')); }
console.log(`${hata ? hata + ' hata' : 'bitti, hata yok'} (${gecen()} sn)`); await sonlandir(hata ? 1 : 0);
