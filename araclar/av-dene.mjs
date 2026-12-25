// Av sahası ve av kipi denemesi (bu bilgisayardaki Edge): menüden "Ava çık", görüntüler, atış ve toplama.
// Kullanım: node araclar/av-dene.mjs [etiket] [mevsim=kis|yaz|sonbahar|ilkbahar] [saat=7]  → ciktilar/av/<etiket>-*.png
//   MOBIL=1 → ?mobil (telefon profili)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8261), ETIKET = process.argv[2] ?? 'ilk', MEVSIM = process.argv[3] ?? 'kis', SAAT = process.argv[4] ?? '9';
const CIK = path.join(KOK, 'ciktilar', 'av'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({ viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 300)); } if (/av sahası|av-/.test(t)) console.log('  [konsol]', t.slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?hayatsiz&hepsiacik${process.env.MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => !!document.getElementById('menuAv'), null, { timeout: 180000 });
  await s.click('#menuAv');
  await s.evaluate(([m, h]) => { for (const b of document.querySelectorAll('#menuAltPanel .basSecim button')) if (b.dataset.k === m || b.dataset.k === h) b.click(); }, [MEVSIM, SAAT]);
  const t0 = Date.now();
  await s.click('#avBasla');
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 120000 });
  console.log('ava çıkış süresi', ((Date.now() - t0) / 1000).toFixed(1), 'sn');
  await bekle(2500);
  const d0 = await s.evaluate(() => window.__avKip.durum());
  console.log('başlangıç', JSON.stringify(d0), 'mevsim', await s.evaluate(() => window.__av.mevsim), 'ağaç', await s.evaluate(() => window.__av.agacSayisi), 'çalı', await s.evaluate(() => window.__av.caliSayisi));
  const rapor = async () => s.evaluate(() => window.__cizimRaporu?.().split(' · ').filter((x) => /^av_|koy|arazi/.test(x)).join(' · '));
  const foto = async (ad) => { await bekle(900); await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) }); };
  await foto('baslangic');
  console.log('çizim:', await rapor());
  console.log('av ağları:', await s.evaluate(() => { const r = []; window.__sahne.getObjectByName('av_sahasi')?.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); if (t > 3000) r.push(`${o.name}:${o.isInstancedMesh ? o.count + '×' : ''}${Math.round((g.index ? g.index.count : g.attributes.position.count) / 3)}=${Math.round(t / 1000)}k`); }); return r.join(' · '); }));
  console.log('sahne:', await s.evaluate(() => { const r = window.__oyun; return `${r?.kareMs?.toFixed?.(1) ?? '?'} ms/kare`; }));

  // açıklığa geri dönüp traktör, araba ve orman yolu
  await s.evaluate(() => { const d = window.__avKip.durum(); window.__avKip.bak(d.yaw + Math.PI * 0.85, -0.05); });
  await foto('aciklik');
  await s.evaluate(() => { const d = window.__avKip.durum(); window.__avKip.bak(d.yaw + Math.PI * 0.4, -0.02); });
  await foto('aciklik2');

  // hayvanlar: en yakın geyik ve tavşana bak, yakın çekim (fotoğraf kamerası)
  const hay = await s.evaluate(() => window.__av.hayvanlar.liste.filter((h) => !h.olu).map((h) => ({ tur: h.tur, x: h.x, z: h.z, y: h.y, erkek: h.erkek, durum: h.durum })));
  console.log('hayvanlar', hay.length, JSON.stringify(hay.reduce((a, h) => { a[h.tur] = (a[h.tur] ?? 0) + 1; return a; }, {})));
  for (const tur of ['geyik', 'tavsan']) {
    const h = hay.find((q) => q.tur === tur && (tur !== 'geyik' || q.erkek)) ?? hay.find((q) => q.tur === tur); if (!h) continue;
    const r = tur === 'geyik' ? 7 : 2.2, yk = tur === 'geyik' ? 1.4 : 0.45;
    await s.evaluate(([x, y, z, r, yk]) => window.__oyun.fotoKamera(x + r * 0.8, y + yk, z + r * 0.6, Math.atan2(-0.8, -0.6), -0.06), [h.x, h.y, h.z, r, yk]);
    await foto('yakin-' + tur);
  }
  await s.keyboard.press('Escape'); await bekle(300);

  // atış: bir geyiğe 60 m'den bak, dürbün, ateş
  const hedef = hay.find((q) => q.tur === 'geyik');
  if (hedef) {
    const ax = hedef.x - 55, az = hedef.z - 25;
    await s.evaluate(([x, z, hx, hz]) => { window.__avKip.konumla(x, z, Math.atan2(hx - x, hz - z), 0); }, [ax, az, hedef.x, hedef.z]);
    await bekle(400);
    await s.evaluate(() => { window.__avKip.comel(true); window.__avKip.nisan(true); });
    await bekle(1200);
    // hedefe tam bak (hayvan kıpırdamış olabilir)
    const sonuc = await s.evaluate(() => {
      const d = window.__avKip.durum(), l = window.__av.hayvanlar.liste.filter((h) => !h.olu && h.tur === 'geyik').sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
      if (!l) return 'geyik yok';
      const gy = d.y + 1.0, hy = l.y + 1.05, dx = l.x - d.x, dz = l.z - d.z, L = Math.hypot(dx, dz);
      window.__avKip.bak(Math.atan2(dx, dz), Math.atan2(hy - gy, L));
      return `geyik ${L.toFixed(0)} m, durum ${l.durum}`;
    });
    console.log('nişan:', sonuc);
    console.log('doğrudan ışın denemesi:', await s.evaluate(() => { // hayvanın gövdesine giden ışın vurmalı
      const l = window.__av.hayvanlar.liste.find((h) => !h.olu && h.tur === 'geyik'); if (!l) return '-';
      const o = { x: l.x - 30, y: l.y + 1.1, z: l.z - 10 }, dx = l.x - o.x, dy = l.y + 1.07 - o.y, dz = l.z - o.z, L = Math.hypot(dx, dy, dz);
      const r = window.__av.hayvanlar.vur(o, { x: dx / L, y: dy / L, z: dz / L }, 200); return r ? `${r.bolge} ${r.t.toFixed(1)} m` : 'ISKA';
    }));
    console.log('ışın:', await s.evaluate(() => {
      const r = window.__avKip.isin(), l = window.__av.hayvanlar.liste.filter((h) => !h.olu && h.tur === 'geyik').sort((a, b) => Math.hypot(a.x - r.o.x, a.z - r.o.z) - Math.hypot(b.x - r.o.x, b.z - r.o.z))[0];
      const v = window.__av.hayvanlar.vur(r.o, r.d, 500);
      const t = (l.x - r.o.x) * r.d.x + (l.z - r.o.z) * r.d.z, px = r.o.x + r.d.x * t, py = r.o.y + r.d.y * t, pz = r.o.z + r.d.z * t;
      return JSON.stringify({ vur: v ? v.bolge + ' ' + v.t.toFixed(1) : null, geyik: [l.x.toFixed(2), l.y.toFixed(2), l.z.toFixed(2), l.yon.toFixed(2), l.erkek], enYakinNokta: [px.toFixed(2), py.toFixed(2), pz.toFixed(2)], yanSapma: Math.hypot(px - l.x, pz - l.z).toFixed(2), yukseklik: (py - l.y).toFixed(2), sway: [r.swayX, r.swayY, r.tepmeP] });
    }));
    await s.evaluate(() => window.__avKip.ates());
    await bekle(60); await s.screenshot({ path: path.join(CIK, `${ETIKET}-durbun.png`) });
    await bekle(120); await s.screenshot({ path: path.join(CIK, `${ETIKET}-ates.png`) });
    await bekle(1500);
    console.log('atış sonrası:', JSON.stringify(await s.evaluate(() => ({ d: window.__avKip.durum(), olu: window.__av.hayvanlar.liste.filter((h) => h.olu || h.durum === 'yarali').map((h) => `${h.tur} ${h.durum}`), bildirim: document.getElementById('bildirim')?.textContent }))));
    await s.evaluate(() => window.__avKip.nisan(false));
    await bekle(5000);
    // vurulan hayvana yürü ve topla
    const olu = await s.evaluate(() => window.__av.hayvanlar.liste.find((h) => h.olu));
    if (olu) {
      await s.evaluate(([x, z]) => window.__avKip.konumla(x + 1.2, z + 0.8, Math.atan2(-1.2, -0.8), -0.5), [olu.x, olu.z]);
      await foto('vurulan');
      console.log('etkileşim:', await s.evaluate(() => window.__oyun.etkilesim));
      await s.keyboard.press('KeyF'); await bekle(600);
      console.log('toplandı:', JSON.stringify(await s.evaluate(() => ({ torba: window.__avKip.durum().torba, bildirim: document.getElementById('bildirim')?.textContent }))));
    }
  }
  // tavşan: 14 m'den çömelip nişan al, ateş
  const tv = await s.evaluate(() => { const l = window.__av.hayvanlar.liste.find((h) => !h.olu && h.tur === 'tavsan'); return l ? { x: l.x, z: l.z, y: l.y } : null; });
  if (tv) {
    await s.evaluate(([x, z]) => { window.__avKip.konumla(x - 10, z - 10, Math.atan2(10, 10), 0); window.__avKip.comel(true); window.__avKip.nisan(true); }, [tv.x, tv.z]);
    await bekle(1300);
    console.log('tavşan nişan:', await s.evaluate(() => {
      const d = window.__avKip.durum(), l = window.__av.hayvanlar.liste.filter((h) => !h.olu && h.tur === 'tavsan').sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
      const gy = d.y + 1.0, dx = l.x - d.x, dz = l.z - d.z, L = Math.hypot(dx, dz); window.__avKip.bak(Math.atan2(dx, dz), Math.atan2(l.y + 0.2 - gy, L)); window.__avKip.ates();
      return `${L.toFixed(1)} m, ${l.durum}`;
    }));
    await bekle(300); await s.screenshot({ path: path.join(CIK, `${ETIKET}-tavsan-atis.png`) });
    console.log('tavşan atışı:', JSON.stringify(await s.evaluate(() => window.__avKip.durum().sonAtis)));
    await s.evaluate(() => { window.__avKip.nisan(false); window.__avKip.comel(false); });
  }
  // kule
  const k = await s.evaluate(() => window.__av.kuleler[0]);
  await s.evaluate(([x, z, yon]) => window.__avKip.konumla(x, z, yon + Math.PI, 0), [k.merdiven.x, k.merdiven.z, k.yon]);
  await bekle(300);
  console.log('kule etkileşimi:', await s.evaluate(() => window.__oyun.etkilesim));
  await s.keyboard.press('KeyF'); await bekle(500);
  await foto('kule');
  // ormanın içinden ve yolundan genel görünüş
  const kam = async (ad, x, z, yuk, yon, egim) => { await s.evaluate(([x, z, yuk, yon, egim]) => window.__oyun.fotoKamera(x, window.__zemin.y(x, z) + yuk, z, yon, egim), [x, z, yuk, yon, egim]); await foto(ad); };
  await kam('orman-ici', 10520, 11420, 1.7, -1.75, 0.05);           // yukarı ormanda, yamaca doğru
  await kam('orman-alt', 11990, 11330, 1.7, -2.3, 0.02);            // aşağı ormanda
  await kam('dag-yolu', 11300, 11720, 1.8, -2.05, 0.02);            // sırta çıkan toprak yol
  await kam('yayla', 10330, 11150, 1.8, 1.45, -0.06);               // yüksek çayırdan vadiye
  await kam('kus-bakisi', 13050, 11250, 160, -1.62, -0.2);          // vadinin üstünden dağ yamacına
  await kam('vadi', 12950, 11000, 1.8, -1.95, 0.1);                 // vadideki köyün (Kargakonmaz) yanından dağa
  console.log('vadiden çizim:', await rapor());
  await s.keyboard.press('Escape'); await bekle(300);
  console.log('çizim (son):', await rapor());
  await baglam.close(); await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message, e.stack?.split('\n').slice(0, 3).join(' | ')); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
