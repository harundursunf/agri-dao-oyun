// Kasaba zemini düzeltmesinin oyundaki denemesi (araclar/zemin-duzelt.mjs): aynı noktalardan ham ve düzeltilmiş yükseltiyle görüntü,
// çizilen yol yüzeyinin iniş çıkışı, sayfa hataları. Ham dosya git'ten okunup yalnız denemenin tarayıcısına verilir; diske yazılmaz.
// Kullanım: node araclar/zemin-dene.mjs [once|sonra]   (yazılmazsa ikisi) · çıktı: ciktilar/zemin/<etiket>-<ad>.png
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8263), CIK = path.join(KOK, 'ciktilar', 'zemin');
fs.mkdirSync(CIK, { recursive: true });
const ham = execFileSync('git', ['show', 'd657aba:ornek/veri/yakin.bin'], { cwd: KOK, maxBuffer: 1 << 26 });
const sehir = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/sehir.json'), 'utf8'));
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
// yol boyunca s metredeki nokta ve doğrultu
const yolBul = (ad, x, z) => sehir.yollar.filter((y) => y.ad === ad).sort((a, b) => Math.hypot(a.p[0] - x, a.p[1] - z) - Math.hypot(b.p[0] - x, b.p[1] - z))[0].p;
function nokta(p, s) { for (let i = 2; i < p.length; i += 2) { const L = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (s <= L || i === p.length - 2) { const t = Math.min(1, s / L); return [p[i - 2] + (p[i] - p[i - 2]) * t, p[i - 1] + (p[i + 1] - p[i - 1]) * t]; } s -= L; } }
const AGRI = yolBul('Ağrı Cd.', -5245, -2925), BUYUK = yolBul('Büyük Ağrı Cad.', -4100, -2900);
const SAHNE = [['agri-bati', AGRI, 60, 200], ['agri-orta', AGRI, 520, 660], ['buyukagri', BUYUK, 120, 260]];
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tar;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  for (const et of process.argv[2] ? [process.argv[2]] : ['once', 'sonra']) {
    const c = await tar.newContext({ viewport: { width: 1280, height: 720 } }), s = await c.newPage();
    if (et === 'once') await s.route('**/veri/yakin.bin*', (r) => r.fulfill({ status: 200, contentType: 'application/octet-stream', body: ham }));
    s.on('pageerror', (e) => { hata++; console.log(et, 'sayfa hatası:', e.message); });
    s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { hata++; console.log(et, 'konsol:', m.text().slice(0, 240)); } });
    await s.goto(`http://localhost:${PORT}/?saat=11&hava=acik&mevsim=yaz&hayatsiz`);
    await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 90000 });
    const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
    for (const [ad, p] of [['Ağrı Cd.', AGRI], ['Büyük Ağrı Cad.', BUYUK]]) {
      const L = []; let u = 0; for (let i = 2; i < p.length; i += 2) u += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      for (let q = 5; q < u - 5; q += 5) L.push(nokta(p, q));
      const Y = await s.evaluate((L) => L.map(([x, z]) => window.__zemin.yuzeyY(x, z)), L);
      let ic = 0, dik = 0; for (let i = 1; i < Y.length; i++) { ic += Math.abs(Y[i] - Y[i - 1]); dik = Math.max(dik, Math.abs(Y[i] - Y[i - 1]) / 5 * 100); }
      console.log(`${et.padEnd(5)} ${ad.padEnd(16)} ${Math.round(u)} m · çizilen yolda iniş çıkış ${ic.toFixed(1)} m · en dik %${dik.toFixed(1)}`);
    }
    for (const [ad, p, s0, s1] of SAHNE) {
      const [x, z] = nokta(p, s0), [hx, hz] = nokta(p, s1);
      await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [x, z]); await bekle(1800);
      await s.evaluate(([x, z, hx, hz]) => { const y = window.__zemin.yuzeyY(x, z) + 2.2; window.__oyun.fotoKamera(x, y, z, Math.atan2(hx - x, hz - z), -0.03); }, [x, z, hx, hz]);
      await bekle(1300); await s.screenshot({ path: path.join(CIK, `${et}-${ad}.png`) });
    }
    await c.close();
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tar?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
