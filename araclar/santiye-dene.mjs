// node araclar/santiye-dene.mjs <etiket> [--mobil] — şantiye makineleri oyunun içinde: kepçeyle kaz, kamyona yükle, kabinden bak,
// kamyonla dök ve para al, dozerle it. Süreyle değil kare sayısıyla ölçer; ekran kartsız (yavaş) sunucuda da aynı sonucu verir.
// Bilgisayarı yormadan: node araclar/uzak.mjs "npm i --no-save playwright-core >/dev/null && PLAYWRIGHT=playwright-core TARAYICI=chrome node araclar/santiye-dene.mjs sm" --dal deneme-arac
// Çıktı: ciktilar/dag/<etiket>-santiye-<adım>.jpg
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8263), mobil = process.argv.includes('--mobil'), ET = process.argv[2] ?? 'sm', CIK = path.join(KOK, 'ciktilar/dag'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici;
const kontrol = (k, m) => { if (!k) hata++; console.log(k ? '  tamam' : '  HATA ', m); };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const s = await (await tarayici.newContext({ viewport: { width: 960, height: 540 } })).newPage(); s.setDefaultTimeout(240000);
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 300)); } });
  await s.addInitScript(() => { try { localStorage.setItem('agrida_araclar_v1', JSON.stringify({ sahip: ['sedan', 'santiye'], kazanc: {}, surum: 2 })); } catch {} }); // şantiye ehliyeti olmadan makineye binilmez
  const t0 = Date.now(); await s.goto(`http://localhost:${PORT}/?saat=10&hava=acik&mevsim=yaz&ao=0${mobil ? '&mobil' : ''}`, { timeout: 240000 });
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 600000 });
  await s.evaluate(() => document.getElementById('menuBasla')?.click()); await bekle(1500);
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true, timeout: 20000 }).catch(() => {});
  console.log('açıldı', ((Date.now() - t0) / 1000).toFixed(0), 'sn');
  const kare = (n) => s.evaluate((n) => new Promise((c) => { let k = 0; const f = () => (++k >= n ? c() : requestAnimationFrame(f)); f(); }), n);
  // tuşu koşul doğana ya da n kare geçene kadar basılı tut; kaç kare sürdüğünü döndürür (−1: koşul doğmadı)
  const tut = async (tuslar, kosul, n) => { const T = [].concat(tuslar); for (const t of T) await s.keyboard.down(t); const k = await s.evaluate(([q, n]) => new Promise((c) => { const f = new Function('S', 'return ' + q); let k = 0; const d = () => { if (f(window.__oyun.santiye)) return c(k); if (++k >= n) return c(-1); requestAnimationFrame(d); }; d(); }), [kosul, n]); for (const t of T) await s.keyboard.up(t); return k; };
  const S = () => s.evaluate(() => { const q = window.__oyun; return { ...JSON.parse(JSON.stringify(q.santiye)), kip: q.kip, para: q.para, x: q.x, z: q.z }; });
  const cek = async (ad) => { await s.evaluate(() => document.body.classList.add('cek')); await kare(3); fs.writeFileSync(path.join(CIK, `${ET}-santiye-${ad}.jpg`), await s.screenshot({ type: 'jpeg', quality: 88 })); };
  const bin = async (id) => { await s.evaluate((id) => { const m = window.__oyun.santiye.makineler[id]; window.__oyun.testGit(m.x + 1.5, m.z + 1.5, 'yaya'); }, id); await kare(12); for (let i = 0; i < 4; i++) { await s.keyboard.press('KeyF'); await kare(8); if ((await S()).kip === 'santiye') return true; } return false; };
  await s.evaluate(() => window.__oyun.testGit(7900, -13000, 'yaya')); await bekle(3000); await kare(30);
  await s.waitForFunction(() => window.__oyun.santiye, null, { timeout: 240000 });

  // 1) kepçe: kaz
  kontrol(await bin('kepce'), 'kepçeye binildi'); await kare(20); await cek('kepce');
  await tut('KeyK', 'S.kovaYuk > 0.4', 60); await tut(['KeyK', 'KeyN'], 'S.kovaYuk > 1.2', 60); if ((await S()).kovaYuk < 1.2) await tut('KeyO', 'S.kovaYuk > 1.2', 60);
  let q = await S(); kontrol(q.kovaYuk > 0.5, 'kepçe kazdı: ' + q.kovaYuk + ' m³'); await cek('kazma');
  // 2) kabin kamerası
  await s.keyboard.press('KeyC'); await kare(4); await s.keyboard.press('KeyC'); await kare(6); await cek('kabin'); await s.keyboard.press('KeyC'); await kare(4);
  // 3) kamyona dök: kabini çevirerek kasanın üstünü ara
  await tut('KeyI', 'false', 26); let k = 0; for (; k < 26; k++) { await tut('KeyJ', 'false', 4); const once = (await S()).kamyonYuk; await tut('KeyM', 'false', 5); q = await S(); if (q.kamyonYuk > once) break; await tut('KeyN', 'false', 4); if (q.kovaYuk < 0.1) break; }
  await cek('dokme'); await tut('KeyM', 'S.kovaYuk < 0.06', 60); q = await S(); kontrol(q.kamyonYuk > 0.4, 'kasaya döküldü: ' + q.kamyonYuk + ' m³');
  await s.keyboard.press('KeyF'); await kare(8);
  // 4) kamyon: döküm alanında damper ve ödeme
  kontrol(await bin('kamyon'), 'kamyona binildi'); await kare(10); await cek('kamyon'); const para0 = (await S()).para;
  await s.evaluate(() => { const S = window.__oyun.santiye; S.kamyonYaklastir(S.dokum.x - 5, S.dokum.z, Math.PI / 2); }); await tut('KeyW', 'false', 12); await tut('Space', 'false', 12);
  await s.keyboard.press('KeyB'); await s.evaluate((n) => new Promise((c) => { let k = 0; const f = () => (window.__oyun.santiye.damper > 0.7 || ++k > n ? c() : requestAnimationFrame(f)); f(); }), 160); await cek('damper'); await kare(80);
  q = await S(); kontrol(q.damper > 0.6, 'damper kalktı: ' + q.damper); kontrol(q.para > para0, 'ödeme: +' + (q.para - para0) + ' ₺, kasada ' + q.kamyonYuk + ' m³'); await s.keyboard.press('KeyB'); await kare(6); await s.keyboard.press('KeyF'); await kare(8);
  // 5) dozer: bıçağı indir, it
  kontrol(await bin('dozer'), 'dozere binildi'); await kare(10); await cek('dozer'); await tut('KeyG', 'S.bicakYuk < 0', 90); await tut('KeyW', 'S.bicakToprak > 0.6', 160); q = await S(); kontrol(q.bicakYuk < 0.05, 'bıçak indi: ' + q.bicakYuk); kontrol(q.bicakToprak > 0.2, 'toprak itti: ' + q.bicakToprak); await cek('itme');
  const kabin = async (ad) => { await s.keyboard.press('KeyC'); await kare(3); await s.keyboard.press('KeyC'); await kare(10); await cek(ad); await s.keyboard.press('KeyC'); await kare(3); };
  await kabin('dozer-kabin'); await s.keyboard.press('KeyF'); await kare(20); await cek('dozer-bos'); // inince kabin boş
  // 6) yükleyici ve silindir: sür, dön, kabinden bak
  for (const id of ['yukleyici', 'silindir']) {
    kontrol(await bin(id), id + ' binildi'); await kare(20); await cek(id); const m0 = await s.evaluate((id) => { const m = window.__oyun.santiye.makineler[id]; return [m.x, m.z]; }, id);
    await tut(['KeyW', 'KeyA'], 'false', 40); await cek(id + '-surus'); const yol = await s.evaluate(([id, a]) => { const m = window.__oyun.santiye.makineler[id]; return Math.hypot(m.x - a[0], m.z - a[1]); }, [id, m0]); kontrol(yol > 0.3, id + ' yürüdü: ' + yol.toFixed(1) + ' m');
    await kabin(id + '-kabin'); await s.keyboard.press('KeyF'); await kare(10);
  }
  const R = await s.evaluate(() => { let c = 0, u = 0; const D = []; for (const ad of ['kepce', 'dozer', 'damperli_kamyon', 'yukleyici', 'silindir']) { const g = window.__sahne.getObjectByName(ad); let n = 0; g?.traverseVisible((o) => { if (o.isMesh) { n++; u += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); c += n; D.push(ad + ' ' + n); } return D.join(', ') + ' çizim; toplam ' + c + ' çizim, ' + Math.round(u / 1000) + ' bin üçgen'; });
  console.log(R);
} catch (e) { hata++; console.log('HATA', e.message.split('\n')[0]); } finally { await tarayici?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} HATA` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
