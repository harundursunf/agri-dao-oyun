// Gerçekçi yol (yol-malzeme.js, yol-yansima.js) deneme betiği: görüntüler ve telefon ölçümü (bu bilgisayardaki Edge).
// Kullanım: node araclar/yol-dene.mjs <goruntu|mobil> [etiket] [kok]
//   kok: sunulacak ornek klasörü (önce/sonra karşılaştırması için eski sürümün dışa aktarılmış kopyası); varsayılan ornek/
//   yol-yansima.js bağlantısı ornek.js'te yoksa tarayıcıda bellekte eklenir (diske yazılmaz).
//   goruntu: kasaba gündüz, kasaba yağmur (gündüz ve gece, frenle stop yansıması, karşıdan far), köy toprak ve stabilize yol,
//            D100 kuru ve yağmurda (bariyer, dikmeler) → ciktilar/yol/<etiket>-<ad>.png
//   mobil:   telefon benzetimi (844×390 @3×, 4× yavaş işlemci): kasaba boşta/sürüş, D100 yağmurda sürüş → FPS, çizim, üçgen
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KIP = process.argv[2] ?? 'goruntu', ETIKET = process.argv[3] ?? 'sonra';
const KOK = 'C:/agridaoyun', ORNEK = process.argv[4] ?? path.join(KOK, 'ornek'), PORT = 8210 + (process.argv[4] ? 1 : 0);
const CIK = path.join(KOK, 'ciktilar', 'yol'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///C:/agrioyun/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(ORNEK, 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tar, hata = 0;

const BAGLA = fs.existsSync(path.join(ORNEK, 'yol-yansima.js'));
async function sayfaKur(b) {
  const s = await b.newPage(); const hatalar = [];
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(m.text().slice(0, 200)); });
  if (BAGLA) await s.route(`http://localhost:${PORT}/ornek.js`, async (r) => {
    const yan = await r.fetch(); let t = await yan.text();
    if (!/yolYansimaKur/.test(t)) {
      const a = "window.__kirTrafik = ctx.kirTrafik; } catch (h) { console.warn('kır trafiği kurulamadı', h); }";
      const b2 = 'if (ctx.hava) { ctx.hava.guncelle(dt, kamera);';
      if (!t.includes(a) || !t.includes(b2)) throw new Error('ornek.js bağlantı yeri bulunamadı');
      t = t.replace(a, a + "\n    import('./yol-yansima.js').then(({ yolYansimaKur }) => { ctx.yolYansima = yolYansimaKur(ctx, { mobil: MOBIL, araclar: () => [...(trafik?.araclar ?? []), ...(ctx.kirTrafik?.araclar ?? [])] }); window.__yolYansima = ctx.yolYansima; }).catch((h) => console.warn('yol yansıması kurulamadı', h));")
        .replace(b2, 'ctx.yolYansima?.guncelle(dt); ' + b2);
    }
    r.fulfill({ response: yan, body: t, headers: { ...yan.headers(), 'content-type': 'text/javascript; charset=utf-8' } });
  });
  return { s, hatalar };
}
async function ac(s, ek) {
  await s.goto(`http://localhost:${PORT}/?hepsiacik&hayatsiz&mevsim=yaz&${ek}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(800);
}
// D100 üzerinde bir nokta: köy verisindeki 'ana' asfalt yollarda Gürbulak'a en yakın, düzce, kasaba dışı nokta ve yol yönü
async function d100(s) {
  return s.evaluate(async () => {
    const v = await (await fetch('/veri/koyler.json')).json(), g = v.koyler.find((k) => k.ad === 'Gürbulak');
    let en = null;
    for (const y of v.yollar) if (y.tur === 'ana' && y.yuzey === 'asfalt') for (let i = 1; i < y.n.length; i++) {
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); if (L < 30) continue;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, d = Math.abs(Math.hypot(mx - g.x, mz - g.z) - 1500);
      if (!en || d < en.d) en = { d, x: mx, z: mz, yon: Math.atan2(bx - ax, bz - az) };
    }
    return en;
  });
}
const surCek = async (s, ms, tus = 'KeyW') => { await s.keyboard.down(tus); await bekle(ms); await s.keyboard.up(tus); };
const foto = async (s, dosya, kamera) => {
  await s.evaluate((k) => {
    const r = window.__surus, fx = Math.sin(r.yon), fz = Math.cos(r.yon), lx = fz, lz = -fx;
    const x = r.x + fx * k.ileri + lx * k.yan, z = r.z + fz * k.ileri + lz * k.yan, y = window.__zemin.yuzeyY(x, z) + k.yuk;
    const hx = r.x + fx * k.bakIleri, hz = r.z + fz * k.bakIleri;
    window.__oyun.fotoKamera(x, y, z, Math.atan2(hx - x, hz - z), k.egim ?? -0.08);
  }, kamera);
  await bekle(350);
  await s.screenshot({ path: path.join(CIK, `${ETIKET}-${dosya}.png`) });
  await s.evaluate(() => document.getElementById('fotoCik')?.click());
};

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });

  if (KIP === 'goruntu') {
    const b = await tar.newContext({ viewport: { width: 1280, height: 720 } });
    // 1) kasaba gündüz (kuru) ve yağmur (gündüz)
    {
      const { s, hatalar } = await sayfaKur(b);
      await ac(s, 'saat=12&hava=acik&yoldoku');
      await surCek(s, 1800); await bekle(1200);
      await s.screenshot({ path: path.join(CIK, `${ETIKET}-kasaba-gunduz-takip.png`) });
      await foto(s, 'kasaba-gunduz-yakin', { ileri: -5, yan: 1.2, yuk: 1.25, bakIleri: 8, egim: -0.2 });
      await s.evaluate(() => window.__hava?.ayarla('yagmur', { aninda: true, otomatik: false })); await bekle(1500);
      await surCek(s, 1500); await s.keyboard.down('KeyS'); await bekle(500);
      await s.screenshot({ path: path.join(CIK, `${ETIKET}-kasaba-yagmur-gunduz-takip.png`) });
      await s.keyboard.up('KeyS'); await bekle(1500);
      await foto(s, 'kasaba-yagmur-gunduz-yakin', { ileri: -5, yan: 1.2, yuk: 1.25, bakIleri: 8, egim: -0.2 });
      console.log('kasaba:', await s.evaluate(() => ({ olcum: document.getElementById('olcum')?.textContent, yansima: window.__yolYansima?.durum?.() })));
      if (hatalar.length) { hata += hatalar.length; console.log('HATALAR:', hatalar.join(' | ')); }
      await s.close();
    }
    // 2) kasaba gece yağmur: fren (stop yansıması) ve karşıdan far
    {
      const { s, hatalar } = await sayfaKur(b);
      await ac(s, 'saat=22.5&yoldoku');
      await s.evaluate(() => window.__hava?.ayarla('yagmur', { aninda: true, otomatik: false })); await bekle(1500);
      await surCek(s, 2200); await s.keyboard.down('KeyS'); await bekle(450);
      await s.screenshot({ path: path.join(CIK, `${ETIKET}-kasaba-yagmur-gece-fren.png`) });
      await s.keyboard.up('KeyS'); await bekle(2500);
      await foto(s, 'kasaba-yagmur-gece-far', { ileri: 16, yan: 0.6, yuk: 1.3, bakIleri: 0, egim: -0.05 });
      await foto(s, 'kasaba-yagmur-gece-arka', { ileri: -9, yan: 0.5, yuk: 1.2, bakIleri: 0, egim: -0.04 });
      console.log('gece:', await s.evaluate(() => ({ olcum: document.getElementById('olcum')?.textContent, yansima: window.__yolYansima?.durum?.() })));
      if (hatalar.length) { hata += hatalar.length; console.log('HATALAR:', hatalar.join(' | ')); }
      await s.close();
    }
    // 3) köy yolları (toprak, stabilize) ve D100 kuru / yağmur (gündüz, gece)
    {
      const { s, hatalar } = await sayfaKur(b);
      await ac(s, 'saat=12&hava=acik&yoldoku');
      await s.evaluate(() => window.__oyun.koyYukle());
      for (const [koy, ad] of [['Bozkurt', 'koy-toprak'], ['Karabulak', 'koy-stabilize']]) {
        await s.evaluate((k) => window.__oyun.koyGit(k, 'arac'), koy); await bekle(3500);
        await surCek(s, 1200); await bekle(1500);
        await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}-takip.png`) });
        await foto(s, `${ad}-yakin`, { ileri: -5, yan: 1.0, yuk: 1.3, bakIleri: 8, egim: -0.2 });
      }
      const p = await d100(s); console.log('D100 noktası:', p && { x: Math.round(p.x), z: Math.round(p.z) });
      if (p) {
        await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'arac', p.yon), p); await bekle(4000);
        await surCek(s, 2500); await bekle(1200);
        await s.screenshot({ path: path.join(CIK, `${ETIKET}-d100-kuru-takip.png`) });
        await foto(s, 'd100-kuru-yan', { ileri: 6, yan: -7.5, yuk: 1.6, bakIleri: 18, egim: -0.06 });
        await s.evaluate(() => window.__hava?.ayarla('yagmur', { aninda: true, otomatik: false })); await bekle(1500);
        await surCek(s, 1500); await s.keyboard.down('KeyS'); await bekle(500);
        await s.screenshot({ path: path.join(CIK, `${ETIKET}-d100-yagmur-takip.png`) });
        await s.keyboard.up('KeyS'); await bekle(1500);
        await foto(s, 'd100-yagmur-yakin', { ileri: -6, yan: 1.0, yuk: 1.3, bakIleri: 10, egim: -0.12 });
        // bariyer: yüklü köy yol ağlarında tür 7 (bariyer) köşesi en yakın olan yere git, yanından bak
        await s.evaluate(() => window.__hava?.ayarla('acik', { aninda: true, otomatik: false }));
        const b = await s.evaluate(() => {
          const r = window.__surus; let en = null;
          window.__sahne.traverse((o) => {
            const a = o.geometry?.attributes?.yolB, p = o.geometry?.attributes?.position; if (!a || o.name !== 'koy_yol') return;
            for (let i = 0; i < a.count; i += 7) if (Math.round(a.getZ(i)) === 7) { const d = Math.hypot(p.getX(i) - r.x, p.getZ(i) - r.z); if (!en || d < en.d) en = { d, x: p.getX(i), z: p.getZ(i) }; }
          });
          return en;
        });
        console.log('en yakın bariyer:', b && Math.round(b.d) + ' m');
        if (b) {
          // bariyere en yakın yol noktası ve yönü: yol üstünde bariyerin hizası
          const q = await s.evaluate((b) => { const z = window.__zemin; let en = null; for (let a = 0; a < 6.283; a += 0.05) for (let r = 2; r < 12; r += 0.5) { const x = b.x + Math.cos(a) * r, w = b.z + Math.sin(a) * r; if (z.zeminTuru(x, w) === 'asfalt' && (!en || r < en.r)) en = { r, x, z: w }; } return en; }, b);
          if (q) {
            const yon = await s.evaluate((q) => { const z = window.__zemin; let en = 0, enN = -1; for (let a = 0; a < 3.1416; a += 0.04) { let n = 0; for (let t = -20; t <= 20; t += 2) if (z.zeminTuru(q.x + Math.sin(a) * t, q.z + Math.cos(a) * t) === 'asfalt') n++; if (n > enN) { enN = n; en = a; } } return en; }, q);
            await s.evaluate(([q, yon]) => window.__oyun.testGit(q.x, q.z, 'arac', yon), [q, yon]); await bekle(3000);
            await s.evaluate((b) => { const r = window.__surus; const dx = b.x - r.x, dz = b.z - r.z, L = Math.hypot(dx, dz) || 1; const x = r.x - (dx / L) * 2 + Math.sin(r.yon) * -9, z = r.z - (dz / L) * 2 + Math.cos(r.yon) * -9; window.__oyun.fotoKamera(x, window.__zemin.yuzeyY(x, z) + 1.4, z, Math.atan2(b.x + Math.sin(r.yon) * 6 - x, b.z + Math.cos(r.yon) * 6 - z), -0.08); }, b);
            await bekle(400); await s.screenshot({ path: path.join(CIK, `${ETIKET}-d100-bariyer.png`) });
            await s.evaluate(() => document.getElementById('fotoCik')?.click());
          }
        }
      }
      if (hatalar.length) { hata += hatalar.length; console.log('HATALAR:', hatalar.join(' | ')); }
      await s.close();
    }
    // 4) D100 gece yağmur: fren (stop yansıması) ve önden far yansıması
    {
      const { s, hatalar } = await sayfaKur(b);
      await ac(s, 'saat=22.5&yoldoku');
      await s.evaluate(() => window.__oyun.koyYukle());
      const p = await d100(s);
      if (p) {
        await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'arac', p.yon), p); await bekle(4000);
        await s.evaluate(() => window.__hava?.ayarla('yagmur', { aninda: true, otomatik: false })); await bekle(1500);
        await surCek(s, 2500); await s.keyboard.down('KeyS'); await bekle(450);
        await s.screenshot({ path: path.join(CIK, `${ETIKET}-d100-yagmur-gece-fren.png`) });
        await s.keyboard.up('KeyS'); await bekle(2500);
        await foto(s, 'd100-yagmur-gece-far', { ileri: 18, yan: 0.8, yuk: 1.3, bakIleri: 0, egim: -0.04 });
        await foto(s, 'd100-yagmur-gece-yan', { ileri: 2, yan: -6, yuk: 1.2, bakIleri: 2, egim: -0.06 });
        console.log('D100 gece:', await s.evaluate(() => ({ olcum: document.getElementById('olcum')?.textContent, yansima: window.__yolYansima?.durum?.() })));
      }
      if (hatalar.length) { hata += hatalar.length; console.log('HATALAR:', hatalar.join(' | ')); }
      await s.close();
    }
  }

  if (KIP === 'mobil') {
    const b = await tar.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    const { s, hatalar } = await sayfaKur(b);
    const cdp = await b.newCDPSession(s); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await s.addInitScript(() => { const k = (window.__kare = { n: 0, enUzun: 0, son: 0 }); const d = (t) => { if (k.son) k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; k.n++; requestAnimationFrame(d); }; requestAnimationFrame(d); });
    await ac(s, 'saat=12&hava=acik');
    const olc = async (ad, ms) => { await s.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; }); const t = Date.now(); await bekle(ms); const k = await s.evaluate(() => ({ ...window.__kare, o: document.getElementById('olcum')?.textContent })); console.log(`  ${ad.padEnd(16)} ${(k.n / ((Date.now() - t) / 1000)).toFixed(1)} FPS · en uzun ${Math.round(k.enUzun)} ms · ${k.o}`); };
    await bekle(4000); await olc('kasaba boşta', 5000);
    await s.keyboard.down('KeyW'); await olc('kasaba sürüş', 5000); await s.keyboard.up('KeyW');
    await s.evaluate(() => window.__hava?.ayarla('yagmur', { aninda: true, otomatik: false })); await bekle(1500);
    await s.keyboard.down('KeyW'); await olc('kasaba yağmur', 5000); await s.keyboard.up('KeyW');
    await s.evaluate(() => window.__oyun.koyYukle());
    const p = await d100(s);
    if (p) { await s.evaluate((p) => window.__oyun.testGit(p.x, p.z, 'arac', p.yon), p); await bekle(5000); await s.keyboard.down('KeyW'); await olc('D100 yağmur', 6000); await s.keyboard.up('KeyW'); }
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-mobil-d100.png`) });
    if (hatalar.length) { hata += hatalar.length; console.log('HATALAR:', hatalar.join(' | ')); }
  }
  console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
} finally { await tar?.close(); sunucu.kill(); }
