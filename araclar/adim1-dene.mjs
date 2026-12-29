// Telefon şikâyetlerinin oyun içi denemesi (telefon ekranı 844×390, ?mobil). Sahneler ayrı ayrı koşar:
//   node araclar/adim1-dene.mjs akis       ilk açılış: Başla → ilçe → saat, mevsim, akış → oyun; Daha → "Ava çık" → Geri; yenileyince "Devam et"
//   node araclar/adim1-dene.mjs karakter   arabadan in, bin, mevsim değiştir: her karede hangi adam görünüyor (eski çizim adam hiç görünmemeli)
//   node araclar/adim1-dene.mjs gorev      Diyadin görevinde yolcu arabadayken ✕: kart, hedef ve yol çizgisi kalkar, geri gelmez; defterden sürer
//   node araclar/adim1-dene.mjs bina       Merkez: oyuncu 10 km ötedeyken kurulan bina kümeleri yaklaşınca görünüyor mu (Millet Bahçesi)
//   node araclar/adim1-dene.mjs gok        gök açıktan buluta dönerken karelerde sıçrama var mı
// Ortam: PORT, TARAYICI. Çıktı: ciktilar/adim1/<sahne>-*.jpg. Ekran kartı ister (Colab); GitHub sunucusunda bitmez.
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const KIP = process.argv[2], E = process.env, KOK = path.join(import.meta.dirname, '..'), PORT = +(E.PORT ?? 8391), CIK = path.join(KOK, 'ciktilar/adim1'), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
if (!['akis', 'karakter', 'gorev', 'bina', 'gok'].includes(KIP)) { console.error('kullanım: node araclar/adim1-dene.mjs akis|karakter|gorev|bina|gok'); process.exit(2); }
const { chromium } = await import(E.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...E, PORT: String(PORT) }, stdio: 'ignore' });
let t, kotu = 0; const kon = new Map(), satir = [];
const ol = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? 'TAMAM' : 'HATA ', ad, ek === '' ? '' : `(${ek})`); };
try {
  await bekle(1200); t = await chromium.launch({ channel: E.TARAYICI ?? 'msedge', args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
  const bag = await t.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), s = await bag.newPage();
  s.on('console', (m) => { satir.push(m.text()); if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) kon.set(m.text().slice(0, 300), 1); }); s.on('pageerror', (h) => kon.set('SAYFA ' + (h.stack ?? h.message).slice(0, 400), 1));
  const cek = async (ad) => { await s.evaluate(() => new Promise((r) => requestAnimationFrame(() => { const g = window.__ctx?.renderer?.getContext?.(); g?.getError(); requestAnimationFrame(r); }))).catch(() => {}); await s.screenshot({ path: path.join(CIK, `${KIP}-${ad}.jpg`), type: 'jpeg', quality: 84, timeout: 120000 }); };
  const oldu = (f, a = null, sn = 60) => s.waitForFunction(f, a, { timeout: sn * 1000, polling: 100 }).then(() => true, () => false);
  const dokun = async (q) => { await s.waitForSelector(q, { state: 'visible', timeout: 60000 }); const y = await s.evaluate((k) => { const e = document.querySelector(k); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y2 = r.y + r.height / 2, u = document.elementFromPoint(x, y2); return { x, y: y2, ustte: !!u && (u === e || e.contains(u)), ne: u?.id || u?.className }; }, q); if (!y.ustte) ol(`${q} üstünü başka şey örtüyor`, false, y.ne); await s.touchscreen.tap(y.x, y.y); };
  const git = async (ek) => { await s.goto(`http://localhost:${PORT}/?mobil&fps${ek}`, { timeout: 180000 }); await s.waitForSelector('#menuBasla', { state: 'visible', timeout: 180000 }); };
  const hizli = async () => { await s.waitForFunction(() => { if (document.documentElement.classList.contains('menu-acik')) document.getElementById('menuBasla')?.click(); return window.__oyun?.testGit && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }); };

  if (KIP === 'akis') {
    await bag.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); await bag.addInitScript((await import('./ilce-acik.mjs')).hepsiAcik); // gerçek menü, ilçeler açık
    await git(''); await bekle(800); await cek('1-basla'); ol('ilk açılışta "Devam et" ve "Ava çık" yok', !(await s.locator('#menuDevam, #menuAv').count()));
    await dokun('#menuBasla'); await bekle(300); await cek('2-ilce'); await dokun('#ilceDevam'); await bekle(300); await cek('3-saat');
    const akis = await s.evaluate(() => document.querySelector('.basSecim[data-grup="hiz"] .etkin')?.dataset.k); ol('akış baştan "Gerçek"', akis === '0.0166667', akis);
    await dokun('.basSecim[data-grup="saat"] button[data-k="7"]'); await dokun('.basSecim[data-grup="mevsim"] button[data-k="yaz"]'); await bekle(500);
    const oku = () => s.evaluate(() => { const h = window.__hava.durum(); return { saat: window.__oyun.zaman?.saat, mevsim: h.mevsim, hedef: h.hedefTur, kar: h.karKalinlik, bulut: h.bulutluluk }; });
    const once = await oku(); ol('seçim menünün arkasında uygulandı', Math.abs(once.saat - 7) < 0.05 && once.mevsim === 'yaz' && once.kar === 0, JSON.stringify(once));
    await dokun('#basBasla'); ol('giriş kartları geldi', await oldu(() => !!document.querySelector('#girisPerde'), null, 20)); await cek('4-giris'); await dokun('#girisGec');
    ol('oyun başladı', await oldu(() => !document.documentElement.classList.contains('menu-acik'), null, 60)); await bekle(8000); const b1 = await oku(); await cek('5-oyun'); await bekle(40000); const b2 = await oku();
    ol('48 saniyede saat en çok 1,5 dakika ilerledi, hava aynı', b2.saat - 7 < 0.03 && b2.saat > 7 && b2.mevsim === 'yaz' && Math.abs(b2.bulut - b1.bulut) < 0.02, JSON.stringify([b1, b2]));
    await dokun('#ayarBtn'); await bekle(300); await cek('6-daha'); await dokun('#avBtn'); await bekle(400); await cek('7-av'); ol('av bölümü açıldı', await s.locator('#avBasla').count() === 1, await s.locator('#avBasla').textContent());
    await dokun('#menuGeri'); await bekle(500); ol('Geri oyuna döndü', !(await s.evaluate(() => document.documentElement.classList.contains('menu-acik'))));
    await s.reload(); await s.waitForSelector('#menuDevam', { state: 'visible', timeout: 180000 }); await bekle(600); await cek('8-devam'); ol('yenileyince "Başla" ve "Devam et"', (await s.locator('#menuBasla span').textContent()) === 'Başla', await s.locator('#menuDevam').textContent());
    await dokun('#menuDevam'); ol('Devam et tek dokunuşta sürdürüyor', await oldu(() => !document.documentElement.classList.contains('menu-acik'), null, 30));
  } else if (KIP === 'karakter') {
    await s.addInitScript(() => { if (!localStorage.getItem('agrida_baslangic_v1')) localStorage.setItem('agrida_baslangic_v1', JSON.stringify({ saat: '13', mevsim: 'yaz', hiz: '0.0166667', basladi: true })); });
    await git('&ilce=diyadin&hikaye=0'); await hizli();
    await s.evaluate(() => { const O = window.__olc = { cizim: 0, bos: 0, glb: 0, kod: {}, bosUzun: 0, _b: 0 }; const f = () => { const k = window.__oyuncuKarakter; if (k?.grup.visible && window.__ctx.kip.aktifAd === 'yaya') { const L = k.grup.children, g = L.some((c) => /^oyuncu_glb_/.test(c.name) && c.visible), c = L.some((x) => !/^oyuncu_glb_/.test(x.name) && x.visible); if (c) O.cizim++; if (g) { O.glb++; const ad = k.ozellikler?.glb; O.kod[ad] = (O.kod[ad] ?? 0) + 1; } if (!c && !g) { O.bos++; O._b++; O.bosUzun = Math.max(O.bosUzun, O._b); } else O._b = 0; } requestAnimationFrame(f); }; f(); });
    const kip = () => s.evaluate(() => window.__ctx.kip.aktifAd); if ((await kip()) !== 'arac') { await s.evaluate(() => window.__ctx.kip.gec('arac')); }
    const in_ = async (ad) => { await s.keyboard.press('KeyF'); const ok = await oldu(() => window.__ctx.kip.aktifAd === 'yaya', null, 10); await bekle(150); await cek(ad + '-hemen'); await bekle(1500); await cek(ad); return ok; }, bin = async () => { await s.keyboard.press('KeyF'); return oldu(() => window.__ctx.kip.aktifAd === 'arac', null, 10); };
    await bekle(2500); ol('açılıştan hemen sonra indi', await in_('1-yaz')); ol('bindi', await bin()); await bekle(1200);
    await s.evaluate(() => window.__hava.mevsimAyarla('kis', { aninda: true })); await bekle(300); ol('mevsim kışa döndü, hemen indi', await in_('2-kis')); await bekle(6000); await cek('3-kis-sonra'); ol('bindi', await bin()); await bekle(800);
    await s.evaluate(() => window.__hava.mevsimAyarla('yaz', { aninda: true })); await bekle(200); ol('yaza döndü, hemen indi', await in_('4-yaz')); await bekle(5000);
    const O = await s.evaluate(() => window.__olc); ol('eski çizim adam hiçbir karede görünmedi', O.cizim === 0 && O.glb > 50, JSON.stringify(O)); ol('kimsenin görünmediği an yok', O.bosUzun < 3, `${O.bos} kare, art arda en çok ${O.bosUzun}`);
  } else if (KIP === 'gorev') {
    await git('&ilce=diyadin&hikaye&saat=12&hava=acik&mevsim=yaz'); await hizli(); ol('hikâye hazır', await oldu(() => !!window.__hikaye?.motor, null, 60)); await bekle(3000);
    const oku = () => s.evaluate(() => { const d = window.__hikaye.durum(), g = (q) => { const e = document.querySelector(q); return !!e && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0 && +getComputedStyle(e).opacity > 0.5; }; return { gorev: d && !d.oneri ? d.ad : null, nav: window.__ctx.nav.aktif(), kart: g('#seKart') ? document.querySelector('#seKart').innerText.replace(/\s+/g, ' ').slice(0, 90) : null, carpi: g('#seKart .seBitir') }; });
    await s.evaluate(() => { const m = window.__hikaye.motor; const e = m.kayit().etkin; if (e) m.araVer?.(true); m.birak?.(); m.baslat('diyadin-1'); for (let i = 0; i < 3; i++) m.atla(); }); await s.evaluate(() => { if (window.__ctx.kip.aktifAd !== 'arac') window.__ctx.kip.gec('arac'); }); await oldu(() => window.__ctx.nav.aktif(), null, 60); await bekle(1500); // köy yerleri yüklenince yol çizgisi gelir
    const a = await oku(); await cek('1-once'); ol('görev sürüyor: kart, ✕ ve yol çizgisi var', !!a.gorev && a.nav && a.carpi, JSON.stringify(a)); const adim = await s.evaluate(() => window.__hikaye.motor.kayit().etkin?.adim);
    await dokun('#seKart .seBitir'); await bekle(1200); const c = await oku(); await cek('2-sonra'); ol('✕: görev kartı ve yol çizgisi kalktı', !c.gorev && !c.nav, JSON.stringify(c)); await bekle(20000); const e = await oku(); ol('20 sn sonra da geri gelmedi', !e.gorev && !e.nav, JSON.stringify(e));
    await s.evaluate(() => window.__hikaye.motor.araVer(false)); await bekle(2500); const g = await oku(); ol('sürdürünce aynı adımdan', !!g.gorev && (await s.evaluate(() => window.__hikaye.motor.kayit().etkin?.adim)) === adim, JSON.stringify(g));
  } else if (KIP === 'bina') {
    await git('&ilce=merkez&hikaye=0&saat=12&hava=acik&mevsim=yaz'); await hizli(); await s.evaluate(() => window.__oyun.testGit(-11135, -2191, 'yaya', 0)); // yakınlaşınca görünecek binalardan 10 km ötede
    const kume = async () => { for (let i = 0; i < 240; i++) { if (satir.some((q) => /bina kümeleri tamam/.test(q))) return true; await bekle(500); } return false; }; ol('kümeler oyuncu uzaktayken kuruldu', await kume()); await bekle(1500);
    for (const [ad, x, z, yon] of [['millet-bahcesi', -1289.2, 177, 1.6], ['carsi', 166.9, 106.2, 0], ['yeni-merkez', 111, -31, 3.1]]) {
      await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x, z, 'yaya', yon), [x, z, yon]); await bekle(7000); const r = await s.evaluate(([x, z]) => { let n = 0, gizli = 0, yakin = 0; window.__sahne.traverse((o) => { if (!o.isLOD || !o.parent?.parent?.isLOD) return; n++; if (!o.visible) gizli++; if (Math.hypot(o.position.x - x, o.position.z - z) < 900) yakin++; }); return { parca: n, gizli, yakin }; }, [x, z]); await cek(ad); ol(`${ad}: kümedeki bina parçaları görünüyor`, r.parca > 0 && r.gizli === 0, JSON.stringify(r)); }
  } else if (KIP === 'gok') {
    await git('&ilce=diyadin&hikaye=0'); await s.evaluate(() => localStorage.setItem('agrida_baslangic_v1', JSON.stringify({ saat: '13', mevsim: 'yaz', hiz: '0.0166667', basladi: true }))); await git('&ilce=diyadin&hikaye=0'); await hizli(); await bekle(4000); await cek('1-acik');
    await s.evaluate(() => { const b = window.__sahne.getObjectByName('bulut_gok'), O = window.__ort = { en: 0, kare: 0, son: 0 }; const f = () => { const v = b.visible ? b.material.uniforms.uOrt.value : 0; O.en = Math.max(O.en, Math.abs(v - O.son)); O.son = v; O.kare++; requestAnimationFrame(f); }; f(); window.__hava.ayarla('bulutlu', { sure: 40, otomatik: false }); });
    for (const [ad, v] of [['2-basliyor', 0.25], ['3-yari', 0.6], ['4-kapali', 0.999]]) { ol(`örtü ${v}`, await oldu((q) => window.__ort.son >= q, v, 90)); await cek(ad); } const O = await s.evaluate(() => window.__ort); ol('gök hiçbir karede atlamadı', O.en < 0.06, `kare başına en çok %${(O.en * 100).toFixed(1)}, ${O.kare} kare`);
  }
  if (kon.size) ol('konsol temiz', false, [...kon.keys()].join(' | ').slice(0, 900));
} catch (h) { kotu++; console.log('HATA ', h.message.slice(0, 600)); try { await t?.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(CIK, `${KIP}-hata.jpg`), type: 'jpeg', quality: 80 }); } catch {} } finally { await t?.close(); sunucu.kill(); console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0); }
