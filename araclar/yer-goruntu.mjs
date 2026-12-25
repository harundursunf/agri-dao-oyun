// Verilen yerlerden oyun içi kare alır (önce/sonra kıyası, ilçe evleri, gece farı): oyunu bir kez açar, her yere ışınlanır.
//   node araclar/yer-goruntu.mjs <etiket> <ilçe> "ad:x,z,yon[,kip[,araç]]" …      kip: yaya | arac (kabin değil, arkadan) | hava (yon yerine bakılan x,z: "ad:x,z,h>bx,bz,bh")
//   Ortam: PORT, MOBIL=1, SAAT (11), MEVSIM (yaz), HAVA (acik; verilince mevsim yazılmaz: mevsim üslubunda saat akmaz), UZUN=1 (uzun far), BEKLE (sn, varsayılan 5) · Çıktı: ciktilar/yer-goruntu/<etiket>-<ilçe>[-mobil]-<ad>.jpg
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [et, ilce, ...yerler] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), E = process.env, PORT = +(E.PORT ?? 8313), MOBIL = !!E.MOBIL, CIK = path.join(KOK, 'ciktilar/yer-goruntu'), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
if (!yerler.length) { console.error('kullanım: node araclar/yer-goruntu.mjs <etiket> <ilçe> "ad:x,z,yon[,kip[,araç]]" …'); process.exit(2); }
const { chromium } = await import(E.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...E, PORT: String(PORT) }, stdio: 'ignore' }); let t, kotu = 0;
try {
  await bekle(1200); t = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--mute-audio'] }); const bag = await t.newContext(MOBIL ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }), s = await bag.newPage(), kon = new Map();
  s.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) kon.set(m.text().slice(0, 300), 1); }); s.on('pageerror', (h) => kon.set('SAYFA ' + h.message.slice(0, 300), 1));
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&hikaye=0&hepsiacik${E.MEVSIM || !E.HAVA ? '&mevsim=' + (E.MEVSIM ?? 'yaz') : ''}&hava=${E.HAVA ?? 'acik'}&saat=${E.SAAT ?? 11}${MOBIL ? '&mobil' : ''}`, { timeout: 180000 });
  await s.waitForFunction(() => { if (document.documentElement.classList.contains('menu-acik')) document.getElementById('menuBasla')?.click(); return window.__oyun?.testGit && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 240000, polling: 500 });
  await s.evaluate(async () => { document.querySelector('#girisGec')?.click(); await window.__oyun.koyYukle?.(); const q = window.__sahne.getObjectByName?.('isik'); if (q?.material) q.material.visible = false; }); await bekle(1500);
  for (const y of yerler) {
    const [ad, u] = [y.slice(0, y.indexOf(':')), y.slice(y.indexOf(':') + 1)];
    if (u.includes('>')) { // havadan: kamera tek kare için elle konur
      const [a, b] = u.split('>').map((q) => q.split(',').map(Number)); await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), b); await bekle(1000 * +(E.BEKLE ?? 5));
      await s.evaluate(([a, b]) => { const Z = window.__zemin, c = window.__ctx?.kamera; if (!c) return; window.__kamTut = () => { c.position.set(a[0], Z.y(a[0], a[1]) + a[2], a[1]); c.lookAt(b[0], Z.y(b[0], b[1]) + (b[2] ?? 1), b[1]); c.updateMatrixWorld(); }; const R = window.__renderer ?? window.__ctx.renderer; if (!R.__sar) { const eski = R.render.bind(R); R.render = (S, K) => { if (K === c) window.__kamTut?.(); eski(S, K); }; R.__sar = 1; } }, [a, b]); await bekle(600);
    } else { const [x, z, yon = 0, kip = 'yaya', arac] = u.split(',').map((q, i) => (i < 3 ? +q : q)); await s.evaluate(async ([x, z, yon, kip, arac, uzun]) => { window.__kamTut = null; if (arac) await window.__garaj?.aracUygula?.(arac); window.__oyun.testGit(x, z, kip, yon); }, [x, z, yon, kip, arac]).catch((h) => { console.log('HATA ', ad, h.message.slice(0, 200)); kotu++; }); for (let i = 0; E.UZUN && kip === 'arac' && i < 4 && (await s.evaluate(() => window.__ctx.isiklar?.farKip)) !== 'uzun'; i++) { await s.keyboard.press('KeyJ'); await bekle(250); } await bekle(1000 * +(E.BEKLE ?? 5)); }
    const f = `${et}-${ilce}${MOBIL ? '-mobil' : ''}-${ad}.jpg`; await s.screenshot({ path: path.join(CIK, f), type: 'jpeg', quality: 86 }); console.log('→', f, await s.evaluate(() => { const m = window.__ctx?.renderer?.info.memory; return (document.getElementById('olcum')?.textContent ?? '').slice(0, 60) + (m ? ` · geometri ${m.geometries}, doku ${m.textures}` : ''); }));
  }
  if (kon.size) { kotu++; console.log('HATA  konsol', [...kon.keys()].join(' | ')); }
} catch (h) { kotu++; console.log('HATA ', h.message.slice(0, 600)); } finally { await t?.close(); sunucu.kill(); console.log(kotu ? `${kotu} HATA` : 'tamam'); process.exit(kotu ? 1 : 0); }
