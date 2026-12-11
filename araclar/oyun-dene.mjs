// Uçtan uca oyun testi (bu bilgisayardaki Edge): menü → sür → in/yürü/bin → harita → telefon → kamera.
// Sayfa hatalarını ve konsol hatalarını toplar; her adımdan sonra kare hızını yazar. Kullanım: node araclar/oyun-dene.mjs [ek]
import { spawn } from 'node:child_process';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8093, EK = process.argv[2] ?? '';
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let hataSayisi = 0;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const hatalar = [];
  s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
  const adim = async (ad, f, sure = 1500) => {
    const once = hatalar.length;
    try { await f(); } catch (h) { hatalar.push(`${ad}: ${h.message.split('\n')[0]}`); }
    await bekle(sure);
    const fps = await s.evaluate(() => document.getElementById('olcum')?.textContent ?? '').catch(() => '');
    const hiz = await s.evaluate(() => (window.__oyun ? Math.round(window.__oyun.hiz) : document.querySelector('#hiz, [data-hiz]')?.textContent ?? '?')).catch(() => '?');
    console.log(`${hatalar.length > once ? 'HATA ' : 'tamam'} ${ad.padEnd(28)} hız ${String(hiz).padStart(3)} · ${fps}`);
    for (const h of hatalar.slice(once)) console.log('   ', h);
  };
  const t0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?${EK}`);
  await adim('açılış', () => s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || document.querySelector('#acilisMenu, [data-menu]'), null, { timeout: 120000 }), 500);
  console.log(`   açılış ${((Date.now() - t0) / 1000).toFixed(1)} sn`);
  await adim('menüden başla', async () => {
    const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
    if (await b.count()) await b.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter')); else await s.keyboard.press('Enter');
    await bekle(800);
    const acik = await s.evaluate(() => (window.__oyun ? window.__oyun.menu === 'acik' : [...document.querySelectorAll('button')].some((b) => /^Başla$/.test(b.textContent.trim()) && b.offsetParent !== null)));
    if (acik) throw new Error('menü kapanmadı');
  });
  await adim('sür (W 3 sn)', async () => { await s.keyboard.down('KeyW'); await bekle(3000); await s.keyboard.up('KeyW'); });
  await adim('sağa dön + el freni', async () => { await s.keyboard.down('KeyW'); await s.keyboard.down('KeyD'); await s.keyboard.down('Space'); await bekle(1200); for (const k of ['Space', 'KeyD', 'KeyW']) await s.keyboard.up(k); });
  await adim('kamera değiştir (C)', () => s.keyboard.press('KeyC'));
  await adim('arabadan in (F)', () => s.keyboard.press('KeyF'), 2000);
  await adim('yürü + koş', async () => { await s.keyboard.down('ShiftLeft'); await s.keyboard.down('KeyW'); await bekle(2000); await s.keyboard.up('KeyW'); await s.keyboard.up('ShiftLeft'); });
  await adim('zıpla (Space)', () => s.keyboard.press('Space'));
  await adim('arabaya bin (F)', async () => { await s.keyboard.down('KeyS'); await bekle(1800); await s.keyboard.up('KeyS'); await s.keyboard.press('KeyF'); }, 2000);
  await adim('harita aç/kapat (H)', async () => { await s.keyboard.press('KeyH'); await bekle(1200); await s.keyboard.press('Escape'); });
  await adim('telefon aç/kapat (T)', async () => { await s.keyboard.press('KeyT'); await bekle(1200); await s.keyboard.press('Escape'); });
  await adim('ses aç/kapat (M)', async () => { await s.keyboard.press('KeyM'); await s.keyboard.press('KeyM'); });
  await adim('uzun sürüş (W 6 sn)', async () => { await s.keyboard.down('KeyW'); await bekle(6000); await s.keyboard.up('KeyW'); }, 1000);
  await s.screenshot({ path: path.join(KOK, 'ciktilar', 'oyun-dene.png') });
  hataSayisi = hatalar.length;
  console.log(hatalar.length ? `TOPLAM ${hatalar.length} hata` : 'TOPLAM: hata yok');
  await tarayici.close();
} finally { sunucu.kill(); }
process.exit(hataSayisi ? 1 : 0);
