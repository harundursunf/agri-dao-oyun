// Harita teması denemesi (Edge): büyük harita üç yakınlıkta, küçük harita, mahalle adı ve giriş yazısı.
// Kullanım: node araclar/harita-tema-dene.mjs [--mobil] · iki tema tek açılışta · çıktı: ciktilar/harita/tema-<tema>[-mobil]-*.png
// İki kopyasını aynı anda çalıştırma: oyun bellek yer, 8 GB'lık bilgisayarda sayfa çöker.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MOBIL = process.argv.includes('--mobil');
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8271 + (MOBIL ? 2 : 0)), CIK = path.join(KOK, 'ciktilar', 'harita');
fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms)), on = (t) => `tema-${t}${MOBIL ? '-mobil' : ''}-`;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tar; const adim = (ok, ad, ek = '') => { console.log(`${ok ? 'tamam' : 'HATA '} ${ad} ${ek}`); if (!ok) hata++; };
{ // mahalle adları tarayıcısız: her mahallenin içinden bilinen bir nokta
  const { mahalleBul, mahalleSurdur } = await import(new URL('../ornek/harita-tema.js', import.meta.url).href);
  const sehir = { mahalleSinirlari: JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle/sinirlar.json'), 'utf8')).sinirlar };
  for (const [x, z, bek] of [[-4060, -2900, 'Çiftepınar Mahallesi'], [-4990, -2660, 'Uluyol Mahallesi'], [-4800, -3400, 'İshakpaşa Mahallesi'], [-3500, -3600, 'Ahmedi Hani Mahallesi'], [-4000, -5500, 'Yeni Mahalle'], [-5900, -3000, 'Vatan Mahallesi'], [-6500, -2200, 'Barış Mahallesi'], [-5000, -1700, 'Koçkıran Mahallesi'], [-2000, -5000, 'Hasankeyf Mahallesi'], [20000, 9000, undefined]]) { const ad = mahalleBul(sehir, x, z)?.tam; adim(ad === bek, 'mahalle', `${x},${z} → ${ad}`); }
  // sınır caddesi: Ağrı Cd. boyunca gidiş ve dönüş; ad kaç kez değişiyor
  const yol = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/sehir.json'), 'utf8')).yollar.filter((y) => y.ad === 'Ağrı Cd.' && y.p[0] > -5400 && y.p.at(-2) > -5400);
  let ham = 0, yeni = 0; const adlar = [];
  for (const y of yol.slice(0, 2)) { let h = null, e = null; for (let i = 2; i < y.p.length; i += 2) { const L = Math.hypot(y.p[i] - y.p[i - 2], y.p[i + 1] - y.p[i - 1]); for (let s = 0; s < L; s += 5) { const x = y.p[i - 2] + ((y.p[i] - y.p[i - 2]) * s) / L, z = y.p[i - 1] + ((y.p[i + 1] - y.p[i - 1]) * s) / L, a = mahalleBul(sehir, x, z), b = mahalleSurdur(sehir, x, z, e); if (a !== h) ham++; if (b !== e) { yeni++; adlar.push(b?.ad); } h = a; e = b; } } }
  adim(yeni <= 4 && yeni <= ham, 'sınır caddesinde ad değişimi', `${ham} → ${yeni} (${adlar.join(', ')})`);
}
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const c = await tar.newContext(MOBIL ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 768 } }), s = await c.newPage();
  s.on('pageerror', (e) => adim(false, 'sayfa hatası', e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) adim(false, 'konsol', m.text().slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?saat=11&hava=acik&mevsim=yaz&hayatsiz&haritatema=gunduz${MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') && window.__yerAdi, null, { timeout: 90000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await s.evaluate(() => window.__oyun.testGit(-4800, -3400, 'yaya', 0)); 
  const ad = await s.waitForFunction(() => window.__yerAdi.ad() === 'İshakpaşa Mahallesi' && window.__yerAdi.ad(), null, { timeout: 5000 }).then((h) => h.jsonValue()).catch(() => null);
  adim(ad === 'İshakpaşa Mahallesi', 'ekrandaki mahalle adı', ad);
  console.log('küçük harita karesi', (await s.evaluate(() => { const t = performance.now(); for (let i = 0; i < 3; i++) window.__miniHarita.kareCiz(-4060, -2900); const c = document.createElement('canvas'); return (performance.now() - t) / 3; })).toFixed(1), 'ms');
  for (const tema of ['gunduz', 'gece']) {
    if (tema === 'gece') { await s.evaluate(() => { document.querySelector('[data-h="tema"]').click(); window.__ctxHarita?.kapat?.(); }); await s.keyboard.press('KeyH'); await bekle(500); }
    await s.screenshot({ path: path.join(CIK, on(tema) + 'ekran.png') });
    await s.keyboard.press('KeyH'); await bekle(300);
    adim(await s.evaluate(() => document.getElementById('haritaModal').style.display === 'flex'), 'büyük harita açıldı', tema);
    for (const [ad, mpp] of MOBIL ? [['yakin', 1.4], ['mahalleler', 7]] : tema === 'gece' ? [['mahalleler', 5]] : [['yakin', 1.1], ['mahalleler', 5], ['ilce', 30]]) {
      await s.evaluate((h) => { const g = window.__harita.gorunum(); window.__harita.yakinlas(g.mpp / h); }, mpp);
      await s.waitForFunction((u) => u || window.__harita.ayrintiHazir(), mpp > 25, { timeout: 5000 }).catch(() => {});
      const ms = await s.evaluate(() => { const t = performance.now(); for (let i = 0; i < 5; i++) window.__harita.kaydir(0, 0); return (performance.now() - t) / 5; });
      await bekle(600); console.log(`${tema} ${ad}: çizim ${ms.toFixed(1)} ms`);
      await s.screenshot({ path: path.join(CIK, on(tema) + ad + '.png') });
    }
  }
} catch (e) { adim(false, 'betik', e.message); } finally { await tar?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
