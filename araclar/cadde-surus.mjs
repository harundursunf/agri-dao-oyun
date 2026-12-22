// Refüjlü cadde (veri/mahalle/agri-caddesi.json) tarayıcı denemesi.
// node araclar/cadde-surus.mjs surus        : arabayla iki kolda baştan sona gider: takılma, çarpma, yükseklik sıçraması; aynı anda trafiği izler
//                                             (park eden araca ya da refüje giren, ters yöne giden var mı)
// node araclar/cadde-surus.mjs trafik       : tarayıcısız, 22 araçla 20 oyun dakikası trafik (saniyeler): aynı üç denetim, çok daha fazla örnekle
// node araclar/cadde-surus.mjs yuk [ek …]   : telefon benzetiminde (844×390 @3×, 4× yavaş işlemci) caddede FPS, çizim, üçgen; her ek ayrı açılış,
//                                             ör. yuk "" "mahalle=0" (mahalle düzenlemeleri kapalı = önceki hâl). MASAUSTU=1: masaüstü.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8254), [NE = 'surus', ...EKLER] = process.argv.slice(2);
const c = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle/agri-caddesi.json'), 'utf8')).caddeler[0], E = c.eksen, SERIT = c.refuj / 2 + 2.1;
// eksen boyunca 4 m'de bir nokta; sağdan giden kolun ortası
const orta = []; for (let i = 2, art = 0; i < E.length; i += 2) { const dx = E[i] - E[i - 2], dz = E[i + 1] - E[i - 1], L = Math.hypot(dx, dz); for (; art < L; art += 4) orta.push([E[i - 2] + (dx * art) / L, E[i - 1] + (dz * art) / L, dx / L, dz / L]); art -= L; }
const kol = (yon) => { const P = orta.map(([x, z, tx, tz]) => [x - tz * SERIT * yon, z + tx * SERIT * yon]); return yon > 0 ? P : P.reverse(); };
if (NE === 'trafik') {
  const lib = new URL('../ornek/lib/', import.meta.url).href; // 'three' adı tarayıcıda importmap ile çözülür; burada kanca
  registerHooks({ resolve: (ad, b, devam) => devam(ad === 'three' ? lib + 'three.module.js' : ad.startsWith('three/addons/') ? lib + 'jsm/' + ad.slice(13) : ad, b) });
  const THREE = await import('../ornek/lib/three.module.js'), { mahalleVeriHazirla, MAHALLELER } = await import('../ornek/mahalle.js'), { varsayilanTanim } = await import('../ornek/bina.js'), { binaDizini, yolDizini } = await import('../ornek/sahne.js');
  const { sokakKur } = await import('../ornek/sokak.js'), { YolAgi } = await import('../ornek/yolbul.js'), { trafikKur } = await import('../ornek/trafik.js');
  const oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri', f), 'utf8')), sehir = oku('sehir.json'), zemin = { y: () => 0, yolY: () => 0, yakin: { icinde: () => true } };
  mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
  const tanim = new Map(sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)])), malzeme = (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors });
  const pg = sokakKur(sehir, zemin, oku('bolgeler.json'), malzeme, {}, binaDizini(sehir.binalar), tanim, yolDizini(sehir.yollar)).getObjectByName('park_govde'), park = [], m = new THREE.Matrix4();
  const yakin = (x, z) => { let en = 1e9, b = 0; for (let k = 0; k < orta.length; k++) { const d = (orta[k][0] - x) ** 2 + (orta[k][1] - z) ** 2; if (d < en) { en = d; b = k; } } return [orta[b], en]; };
  for (let k = 0; k < pg.count; k++) { pg.getMatrixAt(k, m); if (yakin(m.elements[12], m.elements[14])[1] < 400) park.push([m.elements[12], m.elements[14]]); }
  const T = trafikKur(new THREE.Scene(), new YolAgi(sehir.yollar), zemin, { adet: 22, mobil: false, kademeli: true }); // yalnız ilk araç modelli: öbürleri boş grup, yeri ve yönü aynı hesaplanır
  for (const a of T.araclar) { a.hazir = true; a.model ??= { lambalar() {} }; }
  const o = orta[orta.length >> 1], oyuncu = { x: o[0], z: o[1] + 60 }, R = { ornek: 0, park: 0, refuj: 0, ters: 0 }, yer = new Map(), yR = c.refuj / 2;
  const yaz = (ne, a, y) => { R[ne]++; const k = `${ne} ${Math.round(a.x / 4) * 4},${Math.round(a.z / 4) * 4}`; yer.set(k, (yer.get(k) ?? 0) + 1); };
  for (let i = 0; i < 20 * 60 * 25; i++) {
    T.guncelle(0.04, oyuncu, null, false); if (i % 5) continue;
    for (const a of T.araclar) { if (!a.aktif) continue; const [q, u2] = yakin(a.x, a.z); if (u2 > 100) continue;
      const bo = (a.x - q[0]) * q[2] + (a.z - q[1]) * q[3], y = (a.x - q[0]) * -q[3] + (a.z - q[1]) * q[2]; if (Math.abs(bo) > 3 || Math.abs(y) > yR + 5.5) continue;
      const dx = Math.sin(a.yon), dz = Math.cos(a.yon), il = dx * q[2] + dz * q[3]; if (Math.abs(il) < 0.94) continue; R.ornek++;
      if (Math.abs(y) < yR + 0.7) yaz('refuj', a); if (il * y < 0) yaz('ters', a);
      if (park.some((p) => { const ex = p[0] - a.x, ez = p[1] - a.z; return Math.abs(ex * dx + ez * dz) < 3.9 && Math.abs(ex * -dz + ez * dx) < 1.6; })) yaz('park', a);
    }
  }
  console.log(`caddede park ${park.length} · ${JSON.stringify(R)}`); console.log([...yer].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ×${n}`).join(' · ')); process.exit(R.refuj + R.ters || R.park > R.ornek * 0.001 ? 1 : 0);
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tar;
const ac = async (ek, telefon) => {
  const b = await tar.newContext(telefon ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: 1280, height: 720 } });
  const s = await b.newPage(); s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  if (telefon) await (await b.newCDPSession(s)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await s.addInitScript(() => { const k = (window.__kare = { n: 0, enUzun: 0, son: 0 }), d = (t) => { if (k.son) k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; k.n++; requestAnimationFrame(d); }; requestAnimationFrame(d); });
  await s.goto(`http://localhost:${PORT}/?saat=11&hava=acik&mevsim=yaz&${ek}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('#menuBasla, button:has-text("Başla"), button:has-text("Devam")').first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  return { s, b };
};
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tar = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist'] });
  if (NE === 'surus') {
    const { s } = await ac(process.env.EK ?? '', false);
    for (const [ad, yon] of [['doğuya', 1], ['batıya', -1]]) {
      const P = kol(yon);
      const r = await s.evaluate(async ([P, orta, yariRefuj]) => {
        const S = window.__surus, git = window.__oyun, tus = (k, ac) => window.dispatchEvent(new KeyboardEvent(ac ? 'keydown' : 'keyup', { code: k, bubbles: true }));
        git.testGit(P[2][0], P[2][1], 'arac', Math.atan2(P[4][0] - P[2][0], P[4][1] - P[2][1]));
        await new Promise((q) => setTimeout(q, 3500));
        const t0 = performance.now(), park = [], v = { x: 0, z: 0 }; let i = 2, darbe = 0, darbeYer = [], sapma = 0, sicrama = 0, ySon = S.y, durdu = 0, enHiz = 0, kare = 0; const basili = {};
        const pg = window.__sahne.getObjectByName('park_govde'), m = pg.matrix.clone(); for (let k = 0; k < pg.instanceMatrix.count; k++) { m.fromArray(pg.instanceMatrix.array, k * 16); park.push([m.elements[12], m.elements[14], m.elements[8], m.elements[10]]); }
        const trafik = window.__sahne.getObjectByName('trafik_araclari'), T = { ornek: 0, park: 0, refuj: 0, ters: 0, yer: [] };
        const bas = (k, a) => { if (!!basili[k] !== a) { basili[k] = a; tus(k, a); } };
        const yakin = (x, z) => { let en = 1e9, b = 0; for (let k = 0; k < orta.length; k++) { const d = (orta[k][0] - x) ** 2 + (orta[k][1] - z) ** 2; if (d < en) { en = d; b = k; } } return b; };
        await new Promise((bitti) => { const adim = () => {
          kare++; while (i < P.length - 1 && Math.hypot(P[i][0] - S.x, P[i][1] - S.z) < 9) i++;
          const uc = P[P.length - 3], h = Math.atan2(P[i][0] - S.x, P[i][1] - S.z), f = Math.atan2(Math.sin(h - S.yon), Math.cos(h - S.yon)), kmh = S.hiz * 3.6;
          bas('KeyA', f > 0.035); bas('KeyD', f < -0.035); bas('KeyW', kmh < 72); enHiz = Math.max(enHiz, kmh);
          if (S.sonDarbe > 0) { darbe++; darbeYer.push([Math.round(S.x), Math.round(S.z)]); }
          const o = orta[yakin(S.x, S.z)], d = Math.abs((S.x - o[0]) * -o[3] + (S.z - o[1]) * o[2]); sapma = Math.max(sapma, Math.abs(d - yariRefuj - 2.1));
          sicrama = Math.max(sicrama, Math.abs(S.y - ySon)); ySon = S.y; durdu = kmh < 2 && performance.now() - t0 > 4000 ? durdu + 1 : 0;
          if (kare % 6 === 0) for (const a of trafik.children) { if (!a.visible) continue; const { x, z } = a.position, q = orta[yakin(x, z)], bo = (x - q[0]) * q[2] + (z - q[1]) * q[3], y = (x - q[0]) * -q[3] + (z - q[1]) * q[2]; if (Math.abs(bo) > 3 || Math.abs(y) > yariRefuj + 5.5) continue;
            const dx = Math.sin(a.rotation.y), dz = Math.cos(a.rotation.y), il = dx * q[2] + dz * q[3]; if (Math.abs(il) < 0.94) continue; T.ornek++; // yan sokaktan geçen değil
            if (Math.abs(y) < yariRefuj + 0.7) { T.refuj++; T.yer.push(['refüj', Math.round(x), Math.round(z), +y.toFixed(1)]); }
            if (il * y < 0) { T.ters++; T.yer.push(['ters', Math.round(x), Math.round(z), +y.toFixed(1)]); }
            for (const p of park) { const ex = p[0] - x, ez = p[1] - z; if (Math.abs(ex) + Math.abs(ez) < 7 && Math.abs(ex * dx + ez * dz) < 3.9 && Math.abs(ex * -dz + ez * dx) < 1.6) { T.park++; T.yer.push(['park', Math.round(x), Math.round(z), +y.toFixed(1)]); break; } } }
          const sure = performance.now() - t0;
          if (Math.hypot(uc[0] - S.x, uc[1] - S.z) < 12 || durdu > 90 || sure > 100000) { for (const k of ['KeyW', 'KeyA', 'KeyD']) bas(k, false); bitti(); } else requestAnimationFrame(adim);
        }; requestAnimationFrame(adim); });
        const uc = P[P.length - 3]; T.yer = [...new Map(T.yer.map((q) => [q.join(), q])).values()].slice(0, 8);
        return { sure: ((performance.now() - t0) / 1000).toFixed(1), fps: Math.round((kare * 1000) / (performance.now() - t0)), vardi: Math.hypot(uc[0] - S.x, uc[1] - S.z) < 12, son: [Math.round(S.x), Math.round(S.z)], enHiz: Math.round(enHiz), darbe, darbeYer: darbeYer.slice(0, 5), sapma: +sapma.toFixed(2), sicrama: +sicrama.toFixed(3), trafik: T };
      }, [P, orta, c.refuj / 2]);
      if (!r.vardi || r.trafik.ters || r.trafik.park || r.trafik.refuj || r.sicrama > 0.12) hata++;
      console.log(ad, JSON.stringify(r));
    }
  } else for (const ek of EKLER.length ? EKLER : ['']) {
    const { s, b } = await ac(ek, !process.env.MASAUSTU), P = kol(1);
    console.log(`— ${ek || 'şimdiki hâl'}`);
    for (const m of [120, 420, 700]) {
      const a = P[Math.round(m / 4)], h = P[Math.round(m / 4) + 2];
      await s.evaluate(([a, h]) => window.__oyun.testGit(a[0], a[1], 'arac', Math.atan2(h[0] - a[0], h[1] - a[1])), [a, h]); await bekle(m === 120 ? 9000 : 4000);
      await s.evaluate(() => { const k = window.__kare; k.n = 0; k.enUzun = 0; k.t = performance.now(); }); await bekle(4000);
      console.log(`${m} m`, await s.evaluate(() => { const k = window.__kare; return `${((k.n * 1000) / (performance.now() - k.t)).toFixed(1)} FPS · en uzun ${Math.round(k.enUzun)} ms · ${document.getElementById('olcum')?.textContent ?? ''}`; }));
    }
    console.log(await s.evaluate(() => window.__cizimRaporu())); await b.close();
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 600)); } finally { await tar?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} sorun` : 'bitti, sorun yok'); process.exit(hata ? 1 : 0);
