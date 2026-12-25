// Ayak izi denemesi (Edge): karda yürü ve arkana bak; geyik ve tavşan kaçınca bıraktığı izler.
// Kullanım: node araclar/av-ayakizi-dene.mjs [mevsim=kis] [saat=11]  → ciktilar/av/ayakizi-*.png
import { spawn } from 'node:child_process';
import path from 'node:path';
const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8271), MEVSIM = process.argv[2] ?? 'kis', SAAT = process.argv[3] ?? '13';
const CIK = path.join(KOK, 'ciktilar', 'av');
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await t.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) { hata++; console.log('console', m.text().slice(0, 300)); } });
  await s.goto(`http://localhost:${PORT}/?hayatsiz&hepsiacik&hava=acik`);
  await s.waitForFunction(() => !!document.getElementById('avBtn') && !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.evaluate(() => document.getElementById('menuBasla').click()); await s.waitForFunction(() => !document.documentElement.classList.contains('menu-acik'), null, { timeout: 120000 }); await s.evaluate(() => document.getElementById('avBtn').click());
  await s.evaluate(([m, h]) => { for (const b of document.querySelectorAll('#menuAltPanel .basSecim button')) if (b.dataset.k === m || b.dataset.k === h) b.click(); }, [MEVSIM, SAAT]);
  await s.click('#avBasla');
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 120000 });
  await bekle(1200);
  await s.evaluate(() => document.getElementById('avYardim')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  // 1) açıklıkta 5 sn yürü, dön ve aşağı bak
  await s.keyboard.down('KeyW'); await bekle(5000); await s.keyboard.up('KeyW'); await bekle(300);
  const d = await s.evaluate(() => window.__avKip.durum());
  console.log('yürüdü, zemin:', d.zemin, 'bot izi:', await s.evaluate(() => window.__av.ayakIzi.grup.getObjectByName('av_iz_bot').count));
  await s.evaluate(([x, z, y]) => { window.__oyun.fotoKamera(x + Math.sin(y) * 1.2, window.__zemin.y(x, z) + 1.7, z + Math.cos(y) * 1.2, y + Math.PI, -0.55); }, [d.x, d.z, d.yaw]);
  await bekle(800); await s.screenshot({ path: `${CIK}/ayakizi-${MEVSIM}-oyuncu.png` });
  await s.keyboard.press('Escape'); await bekle(200);
  // 2) bir geyiği ve bir tavşanı ürküt: yanına ışınlan, ateş et (kaçsınlar), 4 sn bekle, izlere tepeden bak
  for (const tur of ['geyik', 'tavsan']) {
    const h = await s.evaluate((tur) => { const l = window.__av.hayvanlar.liste.find((q) => !q.olu && q.tur === tur); return l ? { x: l.x, z: l.z } : null; }, tur);
    if (!h) { console.log(tur, 'yok'); continue; }
    await s.evaluate(([x, z]) => { window.__avKip.konumla(x - 12, z - 12, 0.8, 0.5); window.__avKip.ates(); }, [h.x, h.z]);
    await bekle(tur === 'geyik' ? 2500 : 1800);
    const k = await s.evaluate(([x, z]) => { const L = window.__av.hayvanlar.liste; return { n: window.__av.ayakIzi.grup.getObjectByName(L.find(() => true) ? 'av_iz_toynak' : '').count, p: window.__av.ayakIzi.grup.getObjectByName('av_iz_pati').count }; }, [h.x, h.z]);
    console.log(tur, 'kaçtı; toynak izi', k.n, 'pati izi', k.p);
    await s.evaluate(([x, z, tur]) => { // en yakın izin üstünden bak
      const im = window.__av.ayakIzi.grup.getObjectByName(tur === 'geyik' ? 'av_iz_toynak' : 'av_iz_pati'), m = new (window.__sahne.matrixWorld.constructor)();
      // en son bırakılan izlerden birine bak (yeni izler belirgin): halkada sonuncu
      let en = null; { const al = im.geometry.attributes.iAlfa.array; let eb = -1; for (let i = 0; i < im.count; i++) if (al[i] > eb) { eb = al[i]; im.getMatrixAt(i, m); const e = m.elements; en = [e[12], e[13], e[14]]; } }
      if (en) window.__oyun.fotoKamera(en[0] - 1.6, en[1] + (tur === 'geyik' ? 2.6 : 1.4), en[2] - 1.6, Math.PI / 4, -0.95);
    }, [h.x, h.z, tur]);
    await bekle(900); await s.screenshot({ path: `${CIK}/ayakizi-${MEVSIM}-${tur}.png` });
    await s.keyboard.press('Escape'); await bekle(200);
  }
  await t.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
