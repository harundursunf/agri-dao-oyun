// Apo ile sohbet (ornek/konusma.js + cay-ocagi.js) uçtan uca deneme (bu bilgisayardaki Edge).
// Büfeye yürü → Apo seslenir → F → bütün konular → şeker görevi → bakkaldan şeker → ikinci sohbette teslim.
// Kullanım: node araclar/konusma-dene.mjs [etiket] [mobil]   → ciktilar/konusma/<etiket>-*.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8253), ETIKET = process.argv[2] ?? 'ilk', MOBIL = process.argv[3] === 'mobil';
const CIK = path.join(KOK, 'ciktilar', 'konusma'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const hatalar = [];
const sorun = (m) => { hatalar.push(m); console.log('  SORUN:', m); };

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const baglam = await tarayici.newContext(MOBIL ? {
    viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  } : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => sorun('pageerror ' + e.message));
  s.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/favicon|404/.test(t)) || /\[konuşma\]|\[oturan oyuncu\]/.test(t)) sorun('console ' + t.slice(0, 220)); });
  await s.addInitScript(() => { try { localStorage.removeItem('agri.cayOcagi'); } catch {} });
  await s.goto(`http://localhost:${PORT}/?saat=16&hava=acik&mevsim=yaz&hayatsiz${MOBIL ? '&mobil' : ''}`);
  await s.waitForSelector('#menuBasla', { timeout: 240000 });
  await s.click('#menuBasla', { force: true });
  await bekle(2500);
  await s.evaluate(() => window.__oyun.koyYukle());
  const foto = (ad) => s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
  const ekran = () => s.evaluate(() => window.__konusma?.ekran ?? null);
  const kayit = () => s.evaluate(() => JSON.parse(localStorage.getItem('agri.cayOcagi') ?? 'null'));
  const C = await s.evaluate(async () => (await import('/cay-ocagi.js')).CAY_OCAGI);
  const yerel = (lx, lz) => [C.x + lx * Math.cos(C.yon) + lz * Math.sin(C.yon), C.z - lx * Math.sin(C.yon) + lz * Math.cos(C.yon)];
  const ilerle = async () => { if (MOBIL) { await s.touchscreen.tap(422, 120); await bekle(120); await s.touchscreen.tap(422, 120); } else { await s.keyboard.press('Space'); await bekle(120); await s.keyboard.press('Space'); } };
  const sec = async (ku) => {
    const e = await ekran(); const i = e?.secenek.findIndex((x) => x.startsWith(ku)) ?? -1;
    if (i < 0) { sorun(`seçenek yok: ${ku} · ekranda: ${JSON.stringify(e?.secenek)}`); return; }
    if (MOBIL) await s.locator('#konusmaKatman .kz-sec button').nth(i).tap(); else await s.keyboard.press(`Digit${i + 1}`);
  };
  // konuşmayı yürüt: beklenen seçimler sırayla; çekim anlarında görüntü
  async function yurut(secimler, goruntu = {}) {
    const gorulen = [];
    for (let adim = 0; adim < 120; adim++) {
      const e = await ekran();
      if (!e) return gorulen;
      if (e.secenek.length) {
        await bekle(400);
        if (goruntu.secim && !gorulen.includes('secim')) { await foto(goruntu.secim); gorulen.push('secim'); }
        const ku = secimler.shift(); if (!ku) { sorun('beklenmeyen seçim ' + JSON.stringify(e.secenek)); return gorulen; }
        await sec(ku); await bekle(350); continue;
      }
      if (e.satir && !gorulen.includes(e.satir)) {
        gorulen.push(e.satir);
        if (goruntu[e.satir]) { await bekle(e.satir === 'a1' ? 1300 : 900); await foto(goruntu[e.satir]); }
        else await bekle(250);
      }
      await ilerle(); await bekle(260);
    }
    sorun('konuşma bitmedi');
    return gorulen;
  }

  // 1) büfeye yürü: Apo seslenir (balon)
  const [yx, yz] = yerel(1.5, 9);
  await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [yx, yz, C.yon + Math.PI]);
  await bekle(2600);
  const balon = await s.evaluate(() => document.querySelector('.kz-balon')?.textContent ?? '');
  console.log('seslenme balonu:', JSON.stringify(balon));
  if (!/Lawo, were/.test(balon)) sorun('Apo seslenmedi');
  await foto('1-seslenme');
  // 2) masanın yanına, F
  const [mx, mz] = yerel(2.7, 2.6);
  await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [mx, mz, C.yon + Math.PI]);
  await bekle(1200);
  const etk = await s.evaluate(() => window.__oyun.etkilesim);
  console.log('etkileşim:', etk);
  if (!/Apo ile sohbet/.test(etk)) sorun('etkileşim yok: ' + etk);
  if (MOBIL) { const b = s.locator('#etkilesim'); if (await b.count()) await b.tap().catch(() => {}); await s.keyboard.press('KeyF'); } else await s.keyboard.press('KeyF');
  await s.waitForFunction(() => window.__konusma?.aktif, null, { timeout: 15000 });
  console.log('sohbet başladı, kip:', await s.evaluate(() => window.__oyun.kip));
  const g1 = await yurut(['Ez ji Bazîdê', 'Apo, ev nivîsa', 'Çiyayê Agirî', 'Ez dixwazim', 'Divê ez herim', 'Baş e, apo'], {
    a1: '2-genis', a2: '3-apo', secim: '4-secim', o2: '5-oyuncu', a5: '6-masa', a6: '7-cephe', a8: '8-apo-yazi', a10: '9-dag', a16: '10-rica', a19: '11-veda',
  });
  console.log('1. sohbet satırları:', g1.join(' '));
  await bekle(1500);
  console.log('bitti, kip:', await s.evaluate(() => window.__oyun.kip), '· kayıt:', JSON.stringify(await kayit()), '· yol tarifi:', await s.evaluate(() => document.getElementById('rotaBilgi')?.textContent?.slice(0, 80) ?? ''));
  await foto('12-sonra');
  const k1 = await kayit(); if (k1?.seker !== 'istendi' || k1?.ziyaret !== 1) sorun('kayıt beklenmedik: ' + JSON.stringify(k1));

  // 3) bakkal: şeker al
  const B = await s.evaluate(async () => (await import('/cay-ocagi.js')).BAKKAL);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z + 9, 'yaya', 0), [B.x, B.z]);
  await bekle(2500);
  const etkB = await s.evaluate(() => window.__oyun.etkilesim);
  console.log('bakkal etkileşimi:', etkB);
  if (!/şeker al/.test(etkB)) sorun('bakkalda etkileşim yok');
  await s.keyboard.press('KeyF'); await bekle(600);
  await foto('13-bakkal');
  console.log('kayıt:', JSON.stringify(await kayit()));

  // 4) geri dön, ikinci sohbet: şeker teslimi
  await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [mx, mz, C.yon + Math.PI]);
  await bekle(3000);
  await s.keyboard.press('KeyF');
  await s.waitForFunction(() => window.__konusma?.aktif, null, { timeout: 15000 });
  const g2 = await yurut(['Divê ez herim'], { a21: '14-teslim' });
  console.log('2. sohbet satırları:', g2.join(' '));
  await bekle(1200);
  const k2 = await kayit();
  console.log('kayıt:', JSON.stringify(k2), '· bildirim:', await s.evaluate(() => document.getElementById('bildirim')?.textContent ?? ''));
  if (k2?.seker !== 'verildi' || k2?.ziyaret !== 2) sorun('teslim kaydı beklenmedik');
  const olc = await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '');
  console.log('ölçüm:', olc.slice(0, 90));
  await baglam.close(); await tarayici.close();
} catch (e) { sorun('HATA ' + e.message); }
finally { sunucu.kill(); }
console.log(hatalar.length ? `bitti, ${hatalar.length} sorun` : 'bitti, sorun yok');
process.exit(hatalar.length ? 1 : 0);
