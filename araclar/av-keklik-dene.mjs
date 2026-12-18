// Keklik, çifte, vuruş raporu ve Av Bayii denemesi (Edge). Kullanım: node araclar/av-keklik-dene.mjs [mevsim] (MOBIL=1: telefon)
//  1) açılıştan sonra Av Bayii kasabada kurulu mu  2) Ava çık: keklik sürüleri  3) çifteye geç (görüntü: bel, nişan)
//  4) yerdeki kekliğe 18 m'den ateş, sonra havalanan sürüye ikinci namlu  5) düşen kekliği torbaya koy: rapor kartı
//  6) tüfeğe geç, geyiği göğsünden vur, torbaya koy (rapor)  7) kasabada Av Bayii: panel, hepsini sat
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8271), MOBIL = process.env.MOBIL === '1', MEVSIM = process.argv[2] ?? 'sonbahar';
const CIK = path.join(KOK, 'ciktilar', 'av'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const yaz = (...a) => console.log(...a);
const ek = MOBIL ? '-mobil' : '';
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext(MOBIL ? { viewport: { width: 860, height: 400 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' } : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => { hata++; yaz('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; yaz('console', t.slice(0, 300)); } });
  await s.goto(`http://localhost:${PORT}/?hayatsiz&saat=11&mevsim=${MEVSIM}&hava=acik`);
  await s.waitForFunction(() => !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.evaluate(() => localStorage.removeItem('agrida_av_torba_v1'));
  await s.click('#menuBasla');
  await bekle(4500);
  yaz('1) Av Bayii kurulu:', await s.evaluate(() => !!window.__sahne.getObjectByName('av_bayii')));

  await s.evaluate(() => window.__avaCik());
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 180000 });
  await bekle(1500);
  await s.evaluate(() => { document.getElementById('avYardim').style.display = 'none'; });
  const kl = await s.evaluate(() => window.__avKip.keklikler());
  const suruler = {}; for (const k of kl) { const a = `${Math.round(k.x / 40)},${Math.round(k.z / 40)}`; suruler[a] = (suruler[a] ?? 0) + 1; }
  yaz('2) keklik:', kl.length, '· sürüler (40 m kümeler):', JSON.stringify(suruler));

  // 3) çifte
  await s.evaluate(() => window.__avKip.silah('cifte')); await bekle(1000);
  let d = await s.evaluate(() => window.__avKip.durum());
  yaz('3) silah:', d.silah, '· namlu', d.sarjor, '/', d.yedek, '· panel:', await s.evaluate(() => document.getElementById('avPanel').innerText.replace(/\n/g, ' ')));
  await s.screenshot({ path: path.join(CIK, `keklik-cifte-bel${ek}.png`) });
  await s.evaluate(() => window.__avKip.nisan(true)); await bekle(900);
  await s.screenshot({ path: path.join(CIK, `keklik-cifte-nisan${ek}.png`) });
  await s.evaluate(() => window.__avKip.nisan(false)); await bekle(500);

  // 4) yerdeki bir kekliğe görüş hattı olan 18 m'lik nokta bul, ateş
  const hedef = await s.evaluate(() => {
    const av = window.__av, S = av.saha;
    for (const k of av.kuslar.liste) {
      if (k.olu || k.durum !== 'yer') continue;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283, px = k.x + Math.sin(a) * 18, pz = k.z + Math.cos(a) * 18;
        if (!S.icinde(px, pz) || S.engelVar(px, pz, 0.6)) continue;
        const oy = S.zeminY(px, pz) + 1.62, ty = k.y + 0.14, dx = k.x - px, dy = ty - oy, dz = k.z - pz, L = Math.hypot(dx, dy, dz);
        const e = S.engelKesisim(px, oy, pz, dx / L, dy / L, dz / L, L), tz = S.zeminKesisim(px, oy, pz, dx / L, dy / L, dz / L, L);
        if (e || tz < L - 0.6) continue;
        return { px, pz, yaw: Math.atan2(dx, dz), pitch: Math.asin(dy / L), id: k.id, L };
      }
    }
    return null;
  });
  if (!hedef) { yaz('4) görüş hattı olan keklik bulunamadı'); hata++; }
  else {
    await s.evaluate((h) => { window.__avKip.konumla(h.px, h.pz, h.yaw, h.pitch); }, hedef); await bekle(400);
    const tani = await s.evaluate((h) => { // atış anı: kuşun yeri ve bakış
      const k = window.__av.kuslar.liste.find((q) => q.id === h.id), st = window.__avKip.durum(), is = window.__avKip.isin();
      const dx = k.x - st.x, dy = k.y + 0.14 - is.o.y, dz = k.z - st.z, L = Math.hypot(dx, dy, dz);
      window.__avKip.bak(Math.atan2(dx, dz), Math.asin(dy / L)); window.__avKip.atesHemen();
      return { durum: k.durum, uyari: k.suru.uyari.toFixed(2), kayma: Math.hypot(k.x - h.px - Math.sin(h.yaw) * h.L, 0).toFixed(2), gozY: is.o.y.toFixed(2), zeminY: (window.__av.saha.zeminY(st.x, st.z) + 1.62).toFixed(2) };
    }, hedef); await bekle(350);
    yaz('   atış anı:', JSON.stringify(tani));
    d = await s.evaluate(() => window.__avKip.durum());
    yaz('4) yerdeki kekliğe ateş (', hedef.L.toFixed(1), 'm):', JSON.stringify(d.sonAtis), '· bildirim:', await s.evaluate(() => document.getElementById('bildirim').innerText));
    await bekle(700);
    await s.screenshot({ path: path.join(CIK, `keklik-havalandi${ek}.png`) });
    // ikinci namlu: havadaki en yakın kekliğe
    const ucan = await s.evaluate(() => {
      const st = window.__avKip.durum(), o = { x: st.x, y: st.y + 1.62, z: st.z };
      let en = null, ed = 45; for (const k of window.__av.kuslar.liste) if (!k.olu && k.durum !== 'yer' && k.durum !== 'dus') { const dd = Math.hypot(k.x - o.x, k.y - o.y, k.z - o.z); if (dd < ed) { ed = dd; en = k; } }
      if (!en) return null;
      const dx = en.x - o.x, dy = en.y + 0.14 - o.y, dz = en.z - o.z, L = Math.hypot(dx, dy, dz);
      window.__avKip.bak(Math.atan2(dx, dz), Math.asin(dy / L)); window.__avKip.atesHemen();
      return { L, durum: en.durum, y: en.y - window.__av.saha.zeminY(en.x, en.z) };
    });
    await bekle(400);
    d = await s.evaluate(() => window.__avKip.durum());
    yaz('   havadaki kekliğe ikinci namlu:', ucan ? `${ucan.L.toFixed(1)} m, ${ucan.durum}, yerden ${ucan.y.toFixed(1)} m` : 'yakında uçan yok', JSON.stringify(d.sonAtis), '· namlu', d.sarjor);
    await bekle(2500);
    const olu = await s.evaluate(() => window.__avKip.keklikler().filter((k) => k.olu));
    yaz('   düşen keklik:', olu.length);
    // 5) torbaya koy
    if (olu.length) {
      const k = olu[0];
      await s.evaluate((k) => window.__avKip.konumla(k.x + 1.2, k.z + 0.4, -1.9, -0.5), k); await bekle(500);
      yaz('5) etkileşim:', await s.evaluate(() => window.__oyun.etkilesim));
      await s.keyboard.press('KeyF'); await bekle(600);
      d = await s.evaluate(() => window.__avKip.durum());
      yaz('   torba:', JSON.stringify(d.torbaListe.map((t) => [t.tur, t.kg, t.bolge, t.sacma, t.mesafe, t.kalite, t.fiyat])), '· rapor görünür:', d.rapor);
      await s.screenshot({ path: path.join(CIK, `keklik-rapor${ek}.png`) });
    }
    // doldur
    await s.keyboard.press('KeyR'); await bekle(500);
    await s.screenshot({ path: path.join(CIK, `keklik-cifte-kirma${ek}.png`) });
    await bekle(1500);
    d = await s.evaluate(() => window.__avKip.durum());
    yaz('   doldurdu: namlu', d.sarjor, '/', d.yedek);
  }

  // 6) tüfek, geyik göğüs
  await s.evaluate(() => window.__avKip.silah('tufek')); await bekle(1000);
  const gy = await s.evaluate(() => {
    const av = window.__av, S = av.saha;
    for (const h of av.hayvanlar.liste) {
      if (h.olu || h.tur !== 'geyik') continue;
      const ol = h.erkek ? 1.06 : 0.95, cx = h.x + Math.sin(h.yon) * 0.32 * ol, cz = h.z + Math.cos(h.yon) * 0.32 * ol, cy = h.y + 1.0 * ol;
      for (let i = 0; i < 16; i++) {
        const a = h.yon + Math.PI / 2 + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * 0.12 * (i % 4 < 2 ? 1 : -1), px = cx + Math.sin(a) * 70, pz = cz + Math.cos(a) * 70;
        if (!S.icinde(px, pz) || S.engelVar(px, pz, 0.6)) continue;
        const oy = S.zeminY(px, pz) + 1.62, dx = cx - px, dy = cy - oy, dz = cz - pz, L = Math.hypot(dx, dy, dz);
        if (S.engelKesisim(px, oy, pz, dx / L, dy / L, dz / L, L) || S.zeminKesisim(px, oy, pz, dx / L, dy / L, dz / L, L) < L - 1) continue;
        window.__hedefGeyik = h;
        return { px, pz, yaw: Math.atan2(dx, dz), pitch: Math.asin(dy / L), L };
      }
    }
    return null;
  });
  if (!gy) yaz('6) görüş hattı olan geyik bulunamadı');
  else {
    await s.evaluate((h) => { window.__avKip.konumla(h.px, h.pz, h.yaw, h.pitch); }, gy); await bekle(600);
    await s.evaluate(() => { // geyiğin şimdiki yerine: göğüs (kalp-akciğer)
      const h = window.__hedefGeyik, st = window.__avKip.durum(), ol = h.erkek ? 1.06 : 0.95, oy = window.__avKip.isin().o.y;
      const cx = h.x + Math.sin(h.yon) * 0.32 * ol, cz = h.z + Math.cos(h.yon) * 0.32 * ol, cy = h.y + 1.0 * ol, dx = cx - st.x, dy = cy - oy, dz = cz - st.z, L = Math.hypot(dx, dy, dz);
      window.__avKip.bak(Math.atan2(dx, dz), Math.asin(dy / L)); window.__avKip.atesHemen();
    }); await bekle(400);
    d = await s.evaluate(() => window.__avKip.durum());
    yaz('6) geyiğe tüfek (', gy.L.toFixed(1), 'm):', JSON.stringify(d.sonAtis), '·', await s.evaluate(() => document.getElementById('bildirim').innerText));
    await bekle(4000);
    const g = await s.evaluate(() => { const st = window.__avKip.durum(); let en = null, ed = 1e9; for (const h of window.__av.hayvanlar.liste) if (h.olu) { const dd = Math.hypot(h.x - st.x, h.z - st.z); if (dd < ed) { ed = dd; en = { x: h.x, z: h.z }; } } return en; });
    if (g) {
      await s.evaluate((k) => window.__avKip.konumla(k.x + 1.6, k.z + 0.6, -1.9, -0.4), g); await bekle(500);
      await s.keyboard.press('KeyF'); await bekle(600);
      d = await s.evaluate(() => window.__avKip.durum());
      yaz('   torba:', JSON.stringify(d.torbaListe.map((t) => [t.tur, t.erkek, t.kg, t.bolge, t.mesafe, t.kalite, t.fiyat])));
      await s.screenshot({ path: path.join(CIK, `geyik-rapor${ek}.png`) });
    }
  }

  // 7) kasabada Av Bayii
  const kapi = await s.evaluate(() => window.__avBayiKapi ?? null);
  await s.evaluate(() => { const b = window.__sahne.getObjectByName('av_bayii'); window.__oyun.testGit(window.__avBayiTest.kapi.x, window.__avBayiTest.kapi.z, 'yaya', window.__avBayiTest.yon + Math.PI); void b; });
  await bekle(3000);
  yaz('7) bayi önünde etkileşim:', await s.evaluate(() => window.__oyun.etkilesim), '· kip:', await s.evaluate(() => window.__oyun.kip));
  await s.evaluate(() => window.__oyun.testGit(window.__avBayiTest.kapi.x + Math.sin(window.__avBayiTest.yon) * 7, window.__avBayiTest.kapi.z + Math.cos(window.__avBayiTest.yon) * 7, 'yaya', window.__avBayiTest.yon + Math.PI)); await bekle(1500);
  await s.screenshot({ path: path.join(CIK, `bayi-dis${ek}.png`) });
  await s.evaluate(() => window.__oyun.testGit(window.__avBayiTest.kapi.x, window.__avBayiTest.kapi.z, 'yaya', window.__avBayiTest.yon + Math.PI)); await bekle(800);
  await s.keyboard.press('KeyF'); await bekle(600);
  yaz('   panel:', await s.evaluate(() => document.getElementById('avBayi')?.innerText.replace(/\n+/g, ' | ').slice(0, 400)));
  await s.screenshot({ path: path.join(CIK, `bayi-panel${ek}.png`) });
  await s.click('#avBayi button.ana'); await bekle(600);
  yaz('   satış:', await s.evaluate(() => document.getElementById('bildirim').innerText), '· torba:', await s.evaluate(() => localStorage.getItem('agrida_av_torba_v1')));
  void kapi;
  yaz(hata ? `HATA SAYISI ${hata}` : 'hata yok');
  await tarayici.close();
} catch (e) { hata++; yaz('HATA', e.message); }
finally { sunucu.kill(); }
