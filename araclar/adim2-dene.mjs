// Diyadin düzeltmelerinin oyun içi denemesi (telefon ölçüsü). Colab'da koşulur, bu bilgisayarda koşma.
//   node araclar/adim2-dene.mjs is|ot        Çıktı: ciktilar/adim2/<kip>-*.jpg
//   is: elde görev varken telefondan başka görev ve kurye işi alma (ilk dokunuş uyarır, ikincisi değiştirir) · ot: köyde açılınca otlar yolun üstünde kalıyor mu
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const KIP = process.argv[2], E = process.env, KOK = path.join(import.meta.dirname, '..'), PORT = +(E.PORT ?? 8393), CIK = path.join(KOK, 'ciktilar/adim2'), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
if (!['is', 'ot'].includes(KIP)) { console.error('kullanım: node araclar/adim2-dene.mjs is|ot'); process.exit(2); }
const { chromium } = await import(E.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...E, PORT: String(PORT) }, stdio: 'ignore' });
let t, kotu = 0; const ol = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? 'TAMAM' : 'HATA ', ad, ek === '' ? '' : `(${ek})`); };
try {
  await bekle(1200); t = await chromium.launch({ channel: E.TARAYICI ?? 'msedge', args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
  const s = await (await t.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage();
  s.on('pageerror', (h) => ol('sayfa hatası', false, (h.stack ?? h.message).slice(0, 300)));
  const oldu = (f, a = null, sn = 60) => s.waitForFunction(f, a, { timeout: sn * 1000, polling: 100 }).then(() => true, () => false);
  const cek = (ad) => s.screenshot({ path: path.join(CIK, `${KIP}-${ad}.jpg`), type: 'jpeg', quality: 84, timeout: 120000 });
  const dokun = async (q) => { await s.waitForSelector(q, { state: 'visible', timeout: 30000 }); const y = await s.evaluate((k) => { const e = document.querySelector(k); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, v = r.y + r.height / 2, u = document.elementFromPoint(x, v); return { x, v, ustte: u === e || e.contains(u), yazi: e.textContent.trim() }; }, q); if (!y.ustte) ol('düğmenin üstü kapalı ' + q, false); await s.touchscreen.tap(y.x, y.v); await bekle(350); return y.yazi; };
  await s.goto(`http://localhost:${PORT}/?mobil&ilce=diyadin&hikaye=0&saat=11&mevsim=yaz&hava=acik`, { timeout: 180000 }); await s.waitForSelector('#menuBasla', { state: 'visible', timeout: 180000 });
  await s.waitForFunction(() => { if (document.documentElement.classList.contains('menu-acik')) document.getElementById('menuBasla')?.click(); return window.__oyun?.testGit && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 100 });

  if (KIP === 'is') {
    const etkin = () => s.evaluate(() => ({ gorev: window.__ctx.gorevler?.aktif?.id ?? null, kurye: !!window.__ctx.kurye?.durum().is }));
    const tel = async (sekme) => { if (!(await s.locator('#telSekmeler').isVisible())) { await dokun('#ayarBtn'); await dokun('#telBtn'); } await dokun(`#telSekmeler button[data-sekme="${sekme}"]`); };
    await oldu(() => !!window.__ctx?.gorevler && !!window.__ctx?.kurye); await bekle(3000);
    await tel('gorev'); await dokun('[data-gor="taksi"]'); let e = await etkin(); ol('görev telefondan başladı', e.gorev === 'taksi', JSON.stringify(e));
    await tel('gorev'); const q = await s.evaluate(() => [...document.querySelectorAll('[data-gor]')].map((b) => b.dataset.gor).find((g) => g === 'cay' || (g !== 'taksi' && !/slalom|balon|ekmek/.test(g)))), sec = `[data-gor="${q}"]`;
    await dokun(sec); e = await etkin(); const yazi = await s.evaluate((k) => document.querySelector(k)?.textContent.trim(), sec); await cek('1-uyari'); ol('ilk dokunuş yalnız uyardı', e.gorev === 'taksi' && /bırakılır/.test(yazi ?? ''), yazi);
    await dokun(sec); e = await etkin(); ol('ikinci dokunuş görevi değiştirdi', e.gorev === q, JSON.stringify(e));
    await tel('isler'); if (await s.locator('[data-al]').count()) { await dokun('[data-al]'); e = await etkin(); await cek('2-kurye'); ol('kurye işi de önce uyardı', e.gorev === q && !e.kurye, JSON.stringify(e)); await dokun('[data-al]'); e = await etkin(); ol('ikincide kurye işi başladı, görev kapandı', e.kurye && !e.gorev, JSON.stringify(e)); } else ol('kurye teklifi var', false);
  } else {
    // köyde kaydı olan oyuncu gibi: açılır açılmaz köye, sonra hiç kıpırdamadan bekle
    await s.evaluate(() => window.__oyun.testGit(3115, 9024, 'arac', 0));
    const say = () => s.evaluate(() => { const g = window.__sahne.getObjectByName('bitki'), K = window.__koyler; let n = 0, yolda = 0; for (const m of g.children) for (let i = 0; i < (m.count ?? 0); i++) { const x = m.instanceMatrix.array[i * 16 + 12], z = m.instanceMatrix.array[i * 16 + 14]; n++; if ((K?.yolBul?.(x, z, 0)?.d ?? 1) < -0.3) yolda++; } return { n, yolda, koy: !!K }; });
    await bekle(2500); console.log('  ilk', JSON.stringify(await say())); await bekle(20000); const b = await say(); await cek('koy'); ol('köy yüklenince asfaltta ot kalmadı', b.koy && b.yolda === 0, JSON.stringify(b)); // köyün içinde bitki.js hiç ot dikmez (n 0 olur), oranın otunu koy-zemin.js çizer
  }
} catch (h) { ol('deneme yarıda kaldı', false, (h.stack ?? h.message).slice(0, 500)); } finally { await t?.close(); sunucu.kill(); }
console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
