// Apo ile sohbet (ornek/konusma.js + cay-ocagi.js) uçtan uca deneme (bu bilgisayardaki Edge).
// Büfeye yürü → Apo seslenir → F → bütün konular → şeker görevi → bakkaldan şeker → ikinci sohbette teslim.
// APO=1: yalnız kısa bir ilk sohbet, Apo'nun satırları atlanmadan ~2,5 sn oynar (ağız ve el ölçümü; bir dakikadan kısa).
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
  await s.waitForFunction(() => { if (window.__oyun?.menu === 'kapali') return true; document.getElementById('menuBasla')?.click(); return false; }, null, { timeout: 90000, polling: 250 });
  await bekle(1500);
  await s.evaluate(() => window.__oyun.koyYukle());
  const foto = (ad) => s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
  const ekran = () => s.evaluate(() => window.__konusma?.ekran ?? null);
  const kayit = () => s.evaluate(() => JSON.parse(localStorage.getItem('agri.cayOcagi') ?? 'null'));
  const C = await s.evaluate(async () => (await import('/cay-ocagi.js')).CAY_OCAGI);
  const yerel = (lx, lz) => [C.x + lx * Math.cos(C.yon) + lz * Math.sin(C.yon), C.z - lx * Math.sin(C.yon) + lz * Math.cos(C.yon)];
  const ilerle = async () => { if (MOBIL) await s.touchscreen.tap(422, 120); else await s.keyboard.press('Space'); }; // tek dokunuş: sıradaki satır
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
        else await bekle(process.env.APO && e.satir[0] === 'a' ? 2300 : 250);
      }
      await ilerle(); await bekle(260);
    }
    sorun('konuşma bitmedi');
    return gorulen;
  }

  // Apo'nun canlılığı (oturan-canli.js): sohbet boyunca satır başına çene açısı, el yolu, elin masa tablasına girmesi
  await s.evaluate((C) => {
    const R = window.__apoOlcum = { satir: {}, masa: 0, enSicrama: 0 }; let K = null, once = null, t0 = 0;
    const bul = () => { window.__sahne?.traverse((o) => { if (o.name === 'oturan_oyuncu' && o.userData.canli) { K = { canli: o.userData.canli }; o.traverse((b) => { if (/^(hand|middle_03|index_03)_[lr]$|^head$/.test(b.name)) K[b.name] = b; }); } }); };
    const olc = (t) => {
      requestAnimationFrame(olc); if (!K) { if (t - t0 > 1000) { t0 = t; bul(); } return; }
      const y = (b) => { const e = b.matrixWorld.elements, dx = e[12] - C.x, dz = e[14] - C.z; return [dx * Math.cos(C.yon) - dz * Math.sin(C.yon), e[13], dx * Math.sin(C.yon) + dz * Math.cos(C.yon)]; };
      const kim = window.__konusma?.aktif ? (window.__konusma.ekran?.satir ?? 'ara') : 'boş', r = R.satir[kim] ??= { n: 0, agizEn: 0, agizTop: 0, acilis: 0, yol: 0, sure: 0, son: 0 };
      const a = K.canli.durum.agiz * 7.5; // derece (oturan-canli.js CENE_ACI)
      const eller = [y(K.hand_l), y(K.hand_r)];
      if (once && t - once.t < 200) { eller.forEach((e, i) => { const d = Math.hypot(...e.map((v, k) => v - once.eller[i][k])); r.yol += d; }); r.sure += (t - once.t) / 1000; }
      if (r.son < 2.2 && a >= 2.2) r.acilis++; r.son = a; r.n++; r.agizTop += a; r.agizEn = Math.max(r.agizEn, a);
      if (window.__konusma?.aktif) for (const ad of ['hand_l', 'hand_r', 'middle_03_l', 'middle_03_r', 'index_03_l', 'index_03_r']) { // sohbet düzeninde masa (2.8, 1.2), dönüş 0.3, tabla ±0.32, üstü 0.73
        const [px, py, pz] = y(K[ad]), dx = px - 2.8, dz = pz - 1.2, u = dx * Math.cos(0.3) - dz * Math.sin(0.3), w = dx * Math.sin(0.3) + dz * Math.cos(0.3), h = py - y(K.head)[1];
        if (Math.abs(u) < 0.33 && Math.abs(w) < 0.33) { R.masa++; R.masaNerede = [ad, kim, +u.toFixed(2), +w.toFixed(2), +h.toFixed(2)].join(' '); }
      }
      once = { eller, t };
    };
    requestAnimationFrame(olc);
  }, C);
  // 1) büfeye yürü: Apo seslenir (balon)
  const [yx, yz] = yerel(1.5, 9);
  await s.evaluate(() => { window.__balon = ''; new MutationObserver(() => { window.__balon ||= document.querySelector('.kz-balon')?.textContent ?? ''; }).observe(document.body, { childList: true }); }); // balon birkaç saniye durur: yavaş makinede kaçmasın
  await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [yx, yz, C.yon + Math.PI]);
  await bekle(2600);
  const balon = await s.evaluate(() => window.__balon);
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
  const g1 = await yurut(process.env.APO ? ['Ez ji Bazîdê', 'Divê ez herim', 'Baş e, apo'] : ['Ez ji Bazîdê', 'Apo, ev nivîsa', 'Grîdax', 'Ez dixwazim', 'Divê ez herim', 'Baş e, apo'], {
    a1: '2-genis', a2: '3-apo', secim: '4-secim', o2: '5-oyuncu', a5: '6-masa', a6: '7-cephe', a8: '8-apo-yazi', a10: '9-dag', a16: '10-rica', a19: '11-veda',
  });
  console.log('1. sohbet satırları:', g1.join(' '));
  await bekle(1500);
  console.log('bitti, kip:', await s.evaluate(() => window.__oyun.kip), '· kayıt:', JSON.stringify(await kayit()), '· yol tarifi:', await s.evaluate(() => document.getElementById('rotaBilgi')?.textContent?.slice(0, 80) ?? ''));
  await foto('12-sonra');
  const k1 = await kayit(); if (k1?.seker !== 'istendi' || k1?.ziyaret !== 1) sorun('kayıt beklenmedik: ' + JSON.stringify(k1));

  if (!process.env.APO) {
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
  }
  const olc = await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '');
  console.log('ölçüm:', olc.slice(0, 90));
  const A = await s.evaluate(() => window.__apoOlcum), sat = Object.entries(A.satir);
  if (!sat.length) sorun('Apo ölçülemedi (canlı hareketler yok)');
  for (const [k, r] of sat.filter(([, r]) => r.sure > 0.4)) console.log(`  Apo ${k.padEnd(4)} ${r.sure.toFixed(1).padStart(5)} sn · ağız ort ${(r.agizTop / r.n).toFixed(1)}° en çok ${r.agizEn.toFixed(1)}° · ${r.acilis} açılış · el yolu ${(r.yol / r.sure).toFixed(2)} m/sn`);
  console.log(`  masanın üstünde el: ${A.masa} kare${A.masaNerede ? ` (${A.masaNerede})` : ''}`);
  const apoSatir = sat.filter(([k, r]) => /^a\d/.test(k) && r.sure > 0.6), konustu = apoSatir.filter(([, r]) => r.agizEn > 2.5);
  if (konustu.length < apoSatir.length * 0.7) sorun(`Apo konuşurken ağzı oynamıyor (${konustu.length}/${apoSatir.length} satır)`);
  const acikKalan = sat.filter(([k, r]) => /^o\d/.test(k) && r.sure > 0.4 && r.agizTop / r.n > 1.5); if (acikKalan.length) sorun(`oyuncu konuşurken Apo'nun ağzı açık: ${acikKalan.map(([k]) => k).join(' ')}`);
  await baglam.close(); await tarayici.close();
} catch (e) { sorun('HATA ' + e.message); }
finally { sunucu.kill(); }
console.log(hatalar.length ? `bitti, ${hatalar.length} sorun` : 'bitti, sorun yok');
process.exit(hatalar.length ? 1 : 0);
