// Av yön ipucu şeridi denemesi: ava gir, şeridi ve noktaları oku, görüntü al → ciktilar/av/ipucu-*.png
import { spawn } from 'node:child_process';
const PORT = +(process.env.PORT ?? 8263), bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, ['C:/agridaoyun/ornek/sunucu.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.text().slice(0, 300)); });
  s.on('pageerror', (e) => console.log('pageerror', e.message));
  await s.goto(`http://localhost:${PORT}/?hayatsiz&hepsiacik&mevsim=kis`);
  await s.waitForFunction(() => !!document.getElementById('avBtn') && !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.evaluate(() => document.getElementById('menuBasla').click()); await s.waitForFunction(() => !document.documentElement.classList.contains('menu-acik'), null, { timeout: 120000 }); await s.evaluate(() => document.getElementById('avBtn').click()); await bekle(500); await s.evaluate(() => { document.getElementById('avBasla').click(); });
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip'), null, { timeout: 180000 });
  await bekle(4000);
  console.log('dbg2', JSON.stringify(await s.evaluate(async () => {
    const h = window.__av.hayvanlar.liste, a = h.map((q) => q.x + q.z).join();
    await new Promise((r) => setTimeout(r, 2500));
    const b = h.map((q) => q.x + q.z).join();
    let fr = 0; await new Promise((r) => { const t0 = performance.now(); const f = () => { fr++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(); }; f(); });
    return { hareket: a !== b, fps: fr, kapali: localStorage.getItem('agrida_av_ipucu_v1') };
  })));
  const oku = () => s.evaluate(() => ({ yz: document.querySelector('#avPusula .yz').textContent, nokta: document.querySelectorAll('#avPusula .nk').length, gorunen: [...document.querySelectorAll('#avPusula .nk')].filter((n) => n.style.display === 'block').length, disp: getComputedStyle(document.getElementById('avPusula')).display }));
  console.log('ilk', JSON.stringify(await oku()));
  console.log('dbg', JSON.stringify(await s.evaluate(() => ({ h: window.__av?.hayvanlar?.liste?.length, k: window.__av?.kuslar?.liste?.length, kip: window.__oyun?.kip?.ad ?? null, durum: document.getElementById('durum')?.style.display }))));
  await s.screenshot({ path: 'C:/agridaoyun/ciktilar/av/ipucu-1.png' });
  for (let k = 1; k <= 4; k++) { await s.keyboard.press('KeyB', { delay: 150 }); await bekle(1200); console.log('T' + k, JSON.stringify(await oku())); }
} finally { sunucu.kill(); }
process.exit(0);
