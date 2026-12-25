// Av sahası çarpışma denemesi (Edge): av kipinde ve yaya kipinde arabaya, traktöre, ağaca, kayaya doğru yürü;
// arabayla ağaca ve traktöre doğru sür. İçinden geçilmemeli. Kullanım: node araclar/av-carpisma-dene.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8269);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, kotu = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await t.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) { hata++; console.log('console', m.text().slice(0, 300)); } });
  await s.goto(`http://localhost:${PORT}/?hayatsiz&hepsiacik`);
  await s.waitForFunction(() => !!document.getElementById('avBtn') && !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.evaluate(() => document.getElementById('menuBasla').click()); await s.waitForFunction(() => !document.documentElement.classList.contains('menu-acik'), null, { timeout: 120000 }); await s.evaluate(() => document.getElementById('avBtn').click()); await s.click('#avBasla');
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 120000 });
  await bekle(1200);
  const hedefler = await s.evaluate(() => {
    const a = window.__avKip.araba(), tr = window.__av.traktorYer, d = window.__avKip.durum();
    // en yakın ağaç ve kaya (engel listesinden)
    const L = window.__av.saha.engelListe?.() ?? [];
    const yakin = (tur) => L.filter((e) => e.tur === tur).sort((p, q) => Math.hypot(p.x - d.x, p.z - d.z) - Math.hypot(q.x - d.x, q.z - d.z))[0];
    return { araba: { x: a.x, z: a.z, r: 0.9 }, traktor: { x: tr.x, z: tr.z, r: 1.0 }, agac: yakin('agac'), kaya: yakin('kaya') };
  });
  // her hedefe 8 m'den doğru 4 sn yürü; hedef merkezine en yakın mesafe ölçülür
  const yuru = async (ad, h, kip) => {
    if (!h) { console.log(ad, 'yok'); return; }
    const bas = { x: h.x - 8, z: h.z - 1.5 };
    const yon = Math.atan2(h.x - bas.x, h.z - bas.z);
    if (kip === 'av') await s.evaluate(([x, z, y]) => window.__avKip.konumla(x, z, y, 0), [bas.x, bas.z, yon]);
    else await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [bas.x, bas.z, yon]);
    await bekle(300);
    let en = 1e9;
    await s.keyboard.down('KeyW');
    for (let i = 0; i < 16; i++) { await bekle(250); const k = await s.evaluate(() => ({ x: window.__oyun.x, z: window.__oyun.z })); en = Math.min(en, Math.hypot(k.x - h.x, k.z - h.z)); }
    await s.keyboard.up('KeyW');
    const iyi = en > (h.r ?? 0.3) * 0.9;
    if (!iyi) kotu++;
    console.log(`${kip} → ${ad}: merkeze en yakın ${en.toFixed(2)} m ${iyi ? 'tamam' : 'İÇİNDEN GEÇTİ'}`);
  };
  for (const [ad, h] of Object.entries(hedefler)) await yuru(ad, h, 'av');
  // yaya kipi
  for (const [ad, h] of Object.entries(hedefler)) if (ad !== 'araba') await yuru(ad, h, 'yaya');
  // arabayla: ağaca ve traktöre doğru sür
  const sur = async (ad, h) => {
    if (!h) return;
    await s.evaluate(([x, z]) => window.__oyun.testGit(x - 18, z - 3, 'arac', Math.atan2(18, 3)), [h.x, h.z]);
    await bekle(400);
    let en = 1e9;
    await s.keyboard.down('KeyW');
    for (let i = 0; i < 20; i++) { await bekle(200); const k = await s.evaluate(() => ({ x: window.__oyun.x, z: window.__oyun.z })); en = Math.min(en, Math.hypot(k.x - h.x, k.z - h.z)); }
    await s.keyboard.up('KeyW');
    const iyi = en > 1.6; if (!iyi) kotu++;
    console.log(`araba → ${ad}: merkeze en yakın ${en.toFixed(2)} m ${iyi ? 'tamam' : 'İÇİNDEN GEÇTİ'}`);
  };
  await sur('agac', hedefler.agac); await sur('traktor', hedefler.traktor);
  await t.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata || kotu ? `bitti, ${hata} hata, ${kotu} geçiş` : 'bitti, hata yok');
