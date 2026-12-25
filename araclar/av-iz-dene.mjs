// Mermi izi denemesi (Edge): ağaca, toprağa/kara, taşa ve traktöre ateş; izleri yakından çek. Ayrıca ayak sesi zemini.
// Kullanım: node araclar/av-iz-dene.mjs [mevsim=yaz|kis] [saat=13]  → ciktilar/av/iz-<mevsim>-*.png
import { spawn } from 'node:child_process';
import path from 'node:path';
const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8270), MEVSIM = process.argv[2] ?? 'yaz', SAAT = process.argv[3] ?? '13';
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
  await s.goto(`http://localhost:${PORT}/?hayatsiz&hepsiacik`);
  await s.waitForFunction(() => !!document.getElementById('avBtn') && !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.evaluate(() => document.getElementById('menuBasla').click()); await s.waitForFunction(() => !document.documentElement.classList.contains('menu-acik'), null, { timeout: 120000 }); await s.evaluate(() => document.getElementById('avBtn').click());
  await s.evaluate(([m, h]) => { for (const b of document.querySelectorAll('#menuAltPanel .basSecim button')) if (b.dataset.k === m || b.dataset.k === h) b.click(); }, [MEVSIM, SAAT]);
  await s.click('#avBasla');
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 120000 });
  await bekle(1500);
  await s.screenshot({ path: `${CIK}/iz-${MEVSIM}-yardim.png` });
  await s.evaluate(() => document.getElementById('avYardim')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  const L = await s.evaluate(() => window.__av.saha.engelListe());
  const d0 = await s.evaluate(() => window.__avKip.durum());
  const yakin = (tur) => L.filter((e) => e.tur === tur).sort((p, q) => Math.hypot(p.x - d0.x, p.z - d0.z) - Math.hypot(q.x - d0.x, q.z - d0.z))[0];
  // hedefe göre: oyuncuyu hedefin 6 m güneybatısına koy, hedef yüksekliğine nişan al, iki kez ateş et
  async function atesEt(ad, hx, hz, hy, uzak = 6, tekrar = 2) {
    await s.evaluate(() => { const d = window.__avKip.durum(); if (d.sarjor < 3) window.__avKip.doldurHemen?.(); });
    await s.evaluate(([hx, hz, hy, u]) => {
      const x = hx - u * 0.8, z = hz - u * 0.6; window.__avKip.konumla(x, z, Math.atan2(hx - x, hz - z), 0);
      const d = window.__avKip.durum(), gy = d.y + 1.62; window.__avKip.bak(Math.atan2(hx - x, hz - z), Math.atan2(hy - gy, Math.hypot(hx - x, hz - z)));
    }, [hx, hz, hy, uzak]);
    await bekle(400);
    for (let k = 0; k < tekrar; k++) {
      await s.evaluate((k) => { const d = window.__avKip.durum(); window.__avKip.bak(d.yaw + (k ? 0.012 : 0), d.pitch + (k ? 0.01 : 0)); window.__avKip.ates(); }, k);
      if (!k) { await bekle(90); await s.screenshot({ path: `${CIK}/iz-${MEVSIM}-${ad}-an.png` }); await bekle(1200); } else await bekle(120);
    }
    await bekle(1500);
    const r = await s.evaluate(() => window.__avKip.durum());
    console.log(`${ad}: ${JSON.stringify(r.sonAtis)} iz ${JSON.stringify(r.sonIz && { tur: r.sonIz.tur })}`);
    if (r.sonIz) { // izi yakından çek: yüzeyin önünden
      await s.evaluate(([x, y, z, n]) => { // yüzey normali boyunca 0,8 m geriden ize bak
        const k = n[1] > 0.8 ? 1.0 : 0.8, cx = x + n[0] * k + (n[1] > 0.8 ? 0.5 : 0), cy = y + n[1] * k + 0.15, cz = z + n[2] * k;
        const dx = x - cx, dy = y - cy, dz = z - cz; window.__oyun.fotoKamera(cx, cy, cz, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)));
      }, [r.sonIz.x, r.sonIz.y, r.sonIz.z, r.sonIz.n]);
      await bekle(900); await s.screenshot({ path: `${CIK}/iz-${MEVSIM}-${ad}.png` });
      await s.keyboard.press('Escape'); await bekle(300);
    }
  }
  const ag = yakin('agac'), ka = yakin('kaya');
  if (ag) await atesEt('agac', ag.x, ag.z, (await s.evaluate(([x, z]) => window.__av.saha.zeminY(x, z), [ag.x, ag.z])) + 1.4, 6);
  const zx = d0.x + 3, zz = d0.z + 14; await atesEt('zemin', zx, zz, await s.evaluate(([x, z]) => window.__av.saha.zeminY(x, z), [zx, zz]), 8);
  if (ka) await atesEt('kaya', ka.x, ka.z, (await s.evaluate(([x, z]) => window.__av.saha.zeminY(x, z), [ka.x, ka.z])) + 0.2, 6);
  const tr = await s.evaluate(() => window.__av.traktorYer);
  await atesEt('traktor', tr.x, tr.z, (await s.evaluate(([x, z]) => window.__av.saha.zeminY(x, z), [tr.x, tr.z])) + 1.4, 7, 1);
  console.log('ayak zemini (açıklık / sırt yolu / aşağı orman):', await s.evaluate(() => [window.__av.saha.zeminSesi(window.__av.baslangic.x, window.__av.baslangic.z), window.__av.saha.zeminSesi(11228, 11694), window.__av.saha.zeminSesi(11990, 11330)].join(' / ')));
  await t.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
