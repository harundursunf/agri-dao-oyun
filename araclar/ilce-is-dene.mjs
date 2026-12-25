// Öbür ilçelerde işler çalışıyor mu (oyunu gerçekten oynar). node araclar/ilce-is-dene.mjs <ilçe> [tahta taksi tasima dolmus]   (boşsa hepsi; ~1 dk) MOBIL=1, FOTO=1
//   tahta: iş noktaları ilçenin kent içinde, yolun kıyısında mı.  taksi: müşteri al, hedefe götür, ücret.  tasima: köyden yükle, teslim et.  dolmus: minibüsler hatta ilerliyor mu.
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs';
const [ilce = 'merkez', ...K] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8264), MOBIL = !!process.env.MOBIL, ister = (a) => !K.length || K.includes(a), CIK = path.join(KOK, 'ciktilar/ilce-oyun', ilce); fs.mkdirSync(CIK, { recursive: true });
const YAVAS = process.env.UZAK ? 9 : 1; // GitHub sunucusunda ekran kartı yok (1–2 FPS): bütün beklemeler uzar
const bekle = (ms) => new Promise((r) => setTimeout(r, ms > 1000 ? ms * YAVAS : ms)), { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
await siraAl(2); const su = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] });
let kotu = 0, t; const ol = (ad, ok, ek = '') => { console.log(ok ? 'TAMAM' : 'HATA ', ad, ek); if (!ok) kotu++; };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist'] }); const s = await (await t.newContext({ viewport: MOBIL ? { width: 860, height: 400 } : { width: 820, height: 460 } })).newPage();
  s.on('pageerror', (e) => ol('sayfa hatası', false, (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ').slice(0, 300))); s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load/.test(m.text())) ol('konsol', false, m.text().slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&saat=12&hava=acik&mevsim=yaz${MOBIL ? '&mobil' : '&kalite=dusuk'}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') && window.__meslek, null, { timeout: 90000 * YAVAS, polling: 250 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await s.evaluate(() => window.__oyun.koyYukle?.()); await s.waitForFunction(() => window.__koyler?.liste?.length > 0, null, { timeout: 60000 * YAVAS, polling: 250 });
  const cek = (ad) => process.env.FOTO ? s.screenshot({ path: path.join(CIK, `is-${ad}.jpg`), type: 'jpeg', quality: 82 }) : null, git = (p) => s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'arac', p.yon ?? 0), p);
  const bit = async (f, sure, a) => { try { await s.waitForFunction(f, a, { timeout: sure * YAVAS, polling: 200 }); return true; } catch { return false; } }, para = () => s.evaluate(() => window.__meslek.ekonomi.para());
  await s.evaluate(() => { window.__meslek.ekonomi.kazan(60000, 'deneme'); });
  if (ister('tahta')) {
    await bekle(2500); const L = await s.evaluate(() => window.__isNoktalari.noktalar().map((n) => ({ tur: n.tur, ad: n.ad, x: Math.round(n.x), z: Math.round(n.z), yol: +window.__sahneYol?.(n.x, n.z) || null, y: +(window.__zemin.yuzeyY(n.x, n.z) - window.__zemin.y(n.x, n.z)).toFixed(2) })));
    const kent = L.filter((n) => n.tur !== 'koy'); console.log(kent.map((n) => `${n.ad} (${n.x}, ${n.z})`).join(' · ')); ol('kentteki iş noktaları', kent.length >= 6 && kent.every((n) => (Math.abs(n.x) < 9000 && Math.abs(n.z) < 9000) || (ilce === 'dogubayazit' && n.ad === 'Çay ocağı')), `${kent.length} tahta`); ol('köy tahtaları', L.length - kent.length > 20, `${L.length - kent.length} köy`);
  }
  if (ister('taksi')) {
    const bas = await s.evaluate(() => ({ x: window.__surus.bas.x, z: window.__surus.bas.z, yon: window.__surus.bas.yon })); ol('taksi alındı', await s.evaluate(() => window.__meslek.ekonomi.sahipMi('taksi') || window.__meslek.ekonomi.satinAl('taksi')));
    await s.evaluate(() => { window.__garaj.aracUygula('taksi'); window.__meslek.taksi.vardiyaAc(); }); await git(bas); await bekle(1200); await s.evaluate(() => window.__meslek.taksi.musteriYanina());
    const bindi = await bit(() => !!window.__meslek.taksi.durum().sefer, 25000), d = await s.evaluate(() => window.__meslek.taksi.durum()); ol('müşteri bindi', bindi, d.sefer ? `${d.sefer.hedef.ad} (${Math.round(d.sefer.hedef.x)}, ${Math.round(d.sefer.hedef.z)})` : JSON.stringify(d.musteri).slice(0, 200)); await cek('taksi');
    if (bindi) { const p0 = await para(); await git(d.sefer.hedef); ol('hedefte indi, ücret ödendi', await bit((p) => !window.__meslek.taksi.durum().sefer && window.__meslek.ekonomi.para() > p, 15000, p0), `+${(await para()) - p0} ₺`); }
    await s.evaluate(() => window.__meslek.taksi.vardiyaKapat?.());
  }
  if (ister('tasima')) {
    ol('kamyonet alındı', await s.evaluate(() => window.__meslek.ekonomi.sahipMi('kamyonet') || window.__meslek.ekonomi.satinAl('kamyonet'))); await s.evaluate(() => { window.__garaj.aracUygula('kamyonet'); window.__meslek.tasima.isAc(); });
    await git(await s.evaluate(() => ({ x: window.__surus.bas.x, z: window.__surus.bas.z, yon: window.__surus.bas.yon }))); const var_ = await bit(() => window.__meslek.tasima.durum().teklif?.length > 0, 12000), q = await s.evaluate(() => window.__meslek.tasima.durum()); ol('taşıma teklifleri', var_, (q.teklif ?? []).map((x) => `${x.koy}: ${x.say} ${x.urun} → ${x.teslim} ~${x.ucret} ₺`).join(' | '));
    if (var_) {
      let sira = 0; if (process.env.TESLIM) for (let k = 0; k < 40; k++) { sira = await s.evaluate((ad) => (window.__meslek.tasima.durum().teklif ?? []).findIndex((x) => x.teslim === ad), process.env.TESLIM); if (sira >= 0) break; await s.evaluate(() => document.querySelector('[data-is="yenile"]')?.click()); await bekle(900); }
      await s.evaluate((i) => window.__meslek.tasima.teklifSec(i), Math.max(0, sira)); await bekle(300); const i = (await s.evaluate(() => window.__meslek.tasima.durum())).is; await git(i.ev.dur); const yuklu = await bit(() => window.__meslek.tasima.durum().is?.asama === 'teslim', 20000); ol('köyde yüklendi', yuklu); await cek('tasima');
      if (yuklu) { const p0 = await para(), r = (await s.evaluate(() => window.__meslek.tasima.durum())).is.teslim; await git(r); const bitti = await bit((p) => !window.__meslek.tasima.durum().is && window.__meslek.ekonomi.para() > p, 45000, p0); // çarşının ortasında sunucu 0,3 FPS'e iner
        if (!bitti) console.log('  araba', await s.evaluate((r) => JSON.stringify({ x: +window.__surus.x.toFixed(1), z: +window.__surus.z.toFixed(1), uzak: +Math.hypot(window.__surus.x - r.x, window.__surus.z - r.z).toFixed(1), hiz: +window.__surus.hiz.toFixed(2), olcum: document.getElementById('olcum')?.textContent }), r));
        ol('teslim edildi, ücret ödendi', bitti, `+${(await para()) - p0} ₺ · (${Math.round(r.x)}, ${Math.round(r.z)})`); }
    }
  }
  if (ister('dolmus')) {
    const yer = () => s.evaluate(() => { let ag = null; window.__sahne.traverse((o) => { if (!ag && o.isInstancedMesh && (/dolmus/.test(o.name) || /dolmus/.test(o.parent?.name ?? ''))) ag = o; }); if (!ag) return null; const M = ag.instanceMatrix.array, L = []; for (let i = 0; i < ag.count; i++) L.push([+M[i * 16 + 12].toFixed(1), +M[i * 16 + 13].toFixed(1), +M[i * 16 + 14].toFixed(1)]); return { L, gor: ag.parent.visible }; });
    await git({ x: 128, z: 200, yon: 0 }); await bekle(3000); const a = await yer(); await bekle(5000); const b = await yer(); ol('dolmuşlar hatta ilerliyor', !!a && !!b && a.L.length === b.L.length && a.L.some((p, i) => Math.hypot(p[0] - b.L[i][0], p[2] - b.L[i][2]) > 3), JSON.stringify([a, b]).slice(0, 300));
  }
} catch (e) { ol('deneme', false, e.message.slice(0, 300)); } finally { await t?.close().catch(() => {}); su.kill(); }
console.log(kotu ? `${kotu} sorun` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
