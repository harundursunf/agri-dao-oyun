// Meslek denemesi (ekonomi.js, taksi.js, tasima.js): para kazan → taksi satın al → müşteri al → hedefe götür → ücret;
// kamyonet satın al → köyden yük al (kasada görünür, araç ağırlaşır) → sarsıntıda bir parça düşer → kasabaya teslim → ücret.
// Kullanım: node araclar/meslek-dene.mjs   → ciktilar/meslek/*.png
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8086, CIK = path.join(KOK, 'ciktilar', 'meslek');
fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tar, hataSay = 0;
const adim = (ok, ad, bilgi = '') => { if (!ok) hataSay++; console.log(`${ok ? 'tamam' : 'HATA '} ${ad.padEnd(40)} ${bilgi}`); };
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tar.newPage({ viewport: { width: 1280, height: 720 } });
  const hatalar = [];
  s.on('pageerror', (e) => hatalar.push('pageerror: ' + e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push('console: ' + m.text().slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?saat=12`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1000);
  await s.evaluate(() => window.__oyun.koyYukle());
  const bas = await s.evaluate(() => ({ x: window.__surus.bas.x, z: window.__surus.bas.z, yon: window.__surus.bas.yon }));

  // ---- ekonomi ----
  const e0 = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { para: E.para(), sedan: E.sahipMi('sedan'), taksi: E.sahipMi('taksi'), liste: E.aracListesi().map((a) => `${a.tur}:${a.fiyat}`).join(' ') }; });
  adim(e0.sedan && !e0.taksi, 'başlangıç: sedan var, taksi yok', `para ${e0.para} · ${e0.liste}`);
  const yetmez = await s.evaluate(() => window.__meslek.ekonomi.satinAl('taksi'));
  adim(!yetmez, 'bakiye yetmezken satın alma reddedilir');
  const e1 = await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(30000, 'deneme'); const once = E.para(); const ok = E.satinAl('taksi'); return { once, ok, sonra: E.para(), sahip: E.sahipMi('taksi') }; });
  adim(e1.ok && e1.sahip && e1.once - e1.sonra === 12000, 'taksi satın alındı (12.000 ₺)', `${e1.once} → ${e1.sonra}`);
  const kayit = await s.evaluate(() => localStorage.getItem('agrida_araclar_v1'));
  adim(/taksi/.test(kayit ?? ''), 'sahiplik kaydı (localStorage)', kayit ?? '');

  // ---- taksi ----
  await s.evaluate(() => window.__garaj.aracUygula('taksi'));
  await s.evaluate(() => window.__meslek.taksi.vardiyaAc()); // taksi durağındaki iş tahtasından Başla (is-noktasi.js)
  await s.evaluate((b) => window.__oyun.testGit(b.x, b.z, 'arac', b.yon), bas); await bekle(1500);
  let t = await s.evaluate(() => window.__meslek.taksi.durum());
  adim(t.aktif, 'taksi kipi açık (SERBEST)', `müşteri ${t.musteri.length}`);
  await s.screenshot({ path: path.join(CIK, '1-taksi-serbest.png') });
  await s.evaluate(() => window.__meslek.taksi.musteriYanina()); await bekle(7000);
  t = await s.evaluate(() => window.__meslek.taksi.durum());
  adim(!!t.sefer, 'müşteri yürüyüp bindi', t.sefer ? `hedef ${t.sefer.hedef.ad} (${Math.round(t.sefer.hedef.x)}, ${Math.round(t.sefer.hedef.z)})` : JSON.stringify(t.musteri));
  if (t.sefer) {
    await s.keyboard.down('KeyW'); await bekle(3500); await s.keyboard.up('KeyW'); await bekle(1500);
    const t2 = await s.evaluate(() => window.__meslek.taksi.durum());
    adim(t2.sefer?.mesafe > 15 && t2.sefer?.taksimetre > 45, 'taksimetre işliyor', `${t2.sefer?.mesafe} m · ${t2.sefer?.taksimetre} ₺`);
    await s.screenshot({ path: path.join(CIK, '2-taksi-yolcu.png') });
    const p0 = await s.evaluate(() => window.__meslek.ekonomi.para());
    const h = t.sefer.hedef;
    await s.evaluate((h) => window.__oyun.testGit(h.x, h.z, 'arac', 0), h); await bekle(2500);
    const t3 = await s.evaluate(() => window.__meslek.taksi.durum()), p1 = await s.evaluate(() => window.__meslek.ekonomi.para());
    adim(!t3.sefer && p1 > p0, 'hedefte yolcu indi, ücret ödendi', `+${p1 - p0} ₺ · ${JSON.stringify(t3.ozet)}`);
    await s.screenshot({ path: path.join(CIK, '3-taksi-varis.png') });
  }

  // ---- kamyonet ile taşıma ----
  const k0 = await s.evaluate(() => { const E = window.__meslek.ekonomi; const ok = E.satinAl('kamyonet'); return { ok, para: E.para() }; });
  adim(k0.ok, 'kamyonet satın alındı (9.000 ₺)', `bakiye ${k0.para}`);
  await s.evaluate(() => window.__garaj.aracUygula('kamyonet'));
  await s.evaluate(() => window.__meslek.tasima.isAc()); // hal / köy iş tahtasından Başla (is-noktasi.js)
  await s.evaluate((b) => window.__oyun.testGit(b.x, b.z, 'arac', b.yon), bas); await bekle(2000);
  let q = await s.evaluate(() => window.__meslek.tasima.durum());
  adim(q.aktif && q.teklif?.length > 0, 'taşıma teklifleri', (q.teklif ?? []).map((x) => `${x.koy}: ${x.say} ${x.urun} → ${x.teslim} ~${x.ucret}`).join(' | '));
  await s.screenshot({ path: path.join(CIK, '4-tasima-teklif.png') });
  if (q.teklif?.length) {
    await s.evaluate(() => window.__meslek.tasima.teklifSec(0)); await bekle(300);
    q = await s.evaluate(() => window.__meslek.tasima.durum());
    const ev = q.is.ev, m0 = await s.evaluate(() => window.__surus.oz.agirlik);
    await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'arac', 0), ev.dur); await bekle(5000);
    q = await s.evaluate(() => window.__meslek.tasima.durum());
    adim(q.is?.asama === 'teslim' && q.is.agirlik > m0, 'köyde yüklendi, araç ağırlaştı', `${m0} → ${q.is?.agirlik} kg · yük ${q.is?.kalan}/${q.is?.say}`);
    await s.evaluate(() => { const s = window.__surus; window.__oyun.fotoKamera(s.x + Math.sin(s.yon) * -7 + Math.cos(s.yon) * 4, s.y + 4.5, s.z + Math.cos(s.yon) * -7 - Math.sin(s.yon) * 4, s.yon - 0.5, -0.45); });
    await bekle(900);
    await s.screenshot({ path: path.join(CIK, '5-tasima-kasa.png') });
    await s.keyboard.press('KeyP'); await bekle(400);
    await s.evaluate(() => window.__meslek.tasima.sarsinti()); await bekle(300);
    const q2 = await s.evaluate(() => window.__meslek.tasima.durum());
    adim(q2.is?.kalan === q.is.kalan - 1, 'sert sarsıntıda bir parça düştü', `${q.is.kalan} → ${q2.is?.kalan}`);
    const p0 = await s.evaluate(() => window.__meslek.ekonomi.para());
    await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'arac', 0), q.is.teslim); await bekle(5500);
    const q3 = await s.evaluate(() => window.__meslek.tasima.durum()), p1 = await s.evaluate(() => window.__meslek.ekonomi.para()), m1 = await s.evaluate(() => window.__surus.oz.agirlik);
    adim(!q3.is && p1 > p0 && Math.abs(m1 - m0) < 1, 'teslim edildi, ücret ödendi, ağırlık geri döndü', `+${p1 - p0} ₺ · ${JSON.stringify(q3.ozet)} · ${m1} kg`);
    await s.screenshot({ path: path.join(CIK, '6-tasima-teslim.png') });
  }
  const rapor = await s.evaluate(() => window.__cizimRaporu?.());
  console.log('çizim:', rapor);
  for (const h of hatalar) { console.log('   ', h); hataSay++; }
  console.log(hataSay ? `TOPLAM: ${hataSay} hata` : 'TOPLAM: hata yok');
} finally { await tar?.close(); sunucu.kill(); }
