// Görev Y senaryo testleri için ortak yardımcı (Edge + sunucu + adım kaydı + hata/takılma kontrolü).
import { spawn } from 'node:child_process';
import path from 'node:path';

export const KOK = path.join(import.meta.dirname, '..');
export const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

export async function senaryoCalistir(ad, { port = 8096, ek = 'ao=0' } = {}, islev) {
  const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
  const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  const hatalar = [];
  let tarayici = null;
  try {
    for (let i = 0; i < 50; i++) {
      try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch {}
      await bekle(150);
    }
    tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
    const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    sayfa.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
    sayfa.on('console', (m) => {
      if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 180)}`);
    });

    const ac = async (sorgu = ek) => {
      const t0 = Date.now();
      await sayfa.goto(`http://localhost:${port}/?${sorgu}`);
      await sayfa.waitForSelector('#menuBasla', { timeout: 90000 });
      await sayfa.click('#menuBasla');
      await bekle(450);
      const o = await sayfa.evaluate(() => window.__oyun);
      if (!o || o.menu !== 'kapali') throw new Error(`menü kapanmadı (${o?.menu})`);
      console.log(`[${ad}] açılış ${((Date.now() - t0) / 1000).toFixed(1)} sn · kip=${o.kip} · fps=${o.fps}`);
      return o;
    };

    const tusBas = async (kod, ms) => {
      await sayfa.keyboard.down(kod);
      await bekle(ms);
      await sayfa.keyboard.up(kod);
    };

    const adim = async (baslik, fn) => {
      const once = hatalar.length;
      try {
        const not = await fn();
        const o = await sayfa.evaluate(() => window.__oyun);
        console.log(`  ${hatalar.length > once ? 'HATA ' : 'tamam'} ${baslik.padEnd(36)} ${not ?? ''} (kip=${o?.kip} fps=${o?.fps} uzunKare=${o?.uzunKare})`);
      } catch (h) {
        hatalar.push(`${baslik}: ${h.message.split('\n')[0]}`);
        console.log(`  HATA  ${baslik.padEnd(36)} ${h.message.split('\n')[0]}`);
      }
    };

    await islev({ sayfa, ac, adim, tusBas, bekle });
    console.log(`[${ad}] ${hatalar.length ? `TOPLAM ${hatalar.length} HATA` : 'TOPLAM: hata yok'}`);
    for (const h of hatalar) console.log('   !', h);
    await tarayici.close();
    process.exitCode = hatalar.length ? 1 : 0;
  } finally {
    if (tarayici) await tarayici.close().catch(() => {});
    sunucu.kill();
  }
}
