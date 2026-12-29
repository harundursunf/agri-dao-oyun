// Doğubayazıt'ın oyun içi görüntüleri (Colab'da: calistir('node araclar/bazit-goruntu.mjs <etiket> …', dal='deneme-gece')).
//   node araclar/bazit-goruntu.mjs <etiket> [sahne adının başı …]      sahneler: araclar/bazit-sahne.json (SAHNE=<dosya> ile başkası)
//   sahne: { ad, k: [x, z, yerden yükseklik], h: [x, z, yerden yükseklik], git?: [x, z], en?, boy?, mevsim?, saat?, hava?, bekle? }
//   Ortam: USLUP=1 (hava ve mevsim adresten, durgun üslup), MOBIL=1 (telefon görünümü), MEVSIM, SAAT, HAVA (sahnede yazmıyorsa), EK, RAPOR=1 (grup başına çizim/üçgen), SURUCU=1 (araba k'da, burnu h'ye: oyuncunun gördüğü), YAYA=1, YAYADOK=1 (ayağı yere oturmayan yayalar), PORT. Çıktı: ciktilar/bazit/<etiket>-<ad>.jpg
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8271), [ETIKET, ...SEC] = process.argv.slice(2), CIK = path.join(KOK, 'ciktilar/bazit'), O = process.env;
if (!ETIKET) { console.error('kullanım: node araclar/bazit-goruntu.mjs <etiket> [sahne …]'); process.exit(2); }
const MOBIL = !!O.MOBIL, bekle = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(), sn = () => ((Date.now() - t0) / 1000).toFixed(0) + ' sn'; fs.mkdirSync(CIK, { recursive: true });
let S = JSON.parse(fs.readFileSync(path.resolve(KOK, O.SAHNE ?? 'araclar/bazit-sahne.json'), 'utf8')); if (SEC.length) S = S.filter((s) => SEC.some((q) => s.ad.startsWith(q)));
const kume = new Map(); for (const s of S) { const m = s.mevsim ?? O.MEVSIM ?? 'yaz', k = JSON.stringify({ mevsim: m, saat: s.saat ?? O.SAAT ?? 11, hava: s.hava ?? O.HAVA ?? (m === 'kis' ? 'kar' : 'acik') }); if (!kume.has(k)) kume.set(k, []); kume.get(k).push(s); }
const { chromium } = await import(O.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...O, PORT: String(PORT) }, stdio: 'ignore' }); let hata = 0, tarayici;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: O.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  for (const [k, L] of kume) {
    const { mevsim, saat, hava } = JSON.parse(k), t1 = Date.now(), gor = new Set();
    const B = await tarayici.newContext({ viewport: MOBIL ? { width: 915, height: 412 } : { width: 1280, height: 720 }, ...(MOBIL ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), s = await B.newPage();
    const yaz = (m) => { if (gor.has(m)) return; gor.add(m); hata++; console.log(m); };
    s.on('pageerror', (e) => yaz('SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ').slice(0, 500)));
    s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) yaz('KONSOL ' + t.slice(0, 900)); else if (/ilçe yapısı|hazırlanamadı|kurulamadı|yüklenemedi/.test(t)) yaz('YAPI ' + t.slice(0, 400)); else if (/kurulum süreleri/.test(t)) console.log(t.slice(0, 600)); });
    // hava ve mevsim oyundaki yoldan (hava.js); adresteki ?hava=yagmur ve ?mevsim=kis durgun üsluptur, ortam ışığı oyundakinden başkadır (USLUP=1 onu açar)
    await s.goto(`http://localhost:${PORT}/?${MOBIL ? 'mobil&' : ''}saat=${saat}&${O.USLUP ? `hava=${hava}&mevsim=${mevsim}` : 'hava=acik&mevsim=yaz'}&${O.EK ?? ''}`);
    await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.body.innerText), null, { timeout: 240000 });
    const h = await s.evaluate(() => document.body.innerText.match(/Hata:.*/)?.[0]); if (h) throw new Error('oyun açılmadı: ' + h);
    console.log(`== ${k} açılış ${((Date.now() - t1) / 1000).toFixed(1)} sn`);
    await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return !b || !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 60000, polling: 300 }).catch(() => {});
    if (!O.USLUP) await s.evaluate(([m, h]) => { window.__hava?.mevsimAyarla(m, { aninda: true }); window.__hava?.ayarla(h, { aninda: true, otomatik: false }); }, [mevsim, hava]);
    let ilk = true;
    for (const q of L) {
      if (!MOBIL) await s.setViewportSize({ width: q.en ?? 1280, height: q.boy ?? 720 });
      await s.evaluate(([a, b]) => window.__oyun.testGit(a, b, 'yaya', 0), q.git ?? [q.k[0], q.k[1]]); await bekle(q.bekle ?? (ilk ? 9000 : 4500)); ilk = false; // ilkinde gölgelendiriciler derlenir
      if (O.SURUCU) { // oyuncunun gördüğü: araba k'da, burnu h'ye dönük; 2,5 sn gaz, sonra olduğu gibi görüntü
        await s.evaluate(([k, h]) => window.__oyun.testGit(k[0], k[1], 'arac', Math.atan2(h[0] - k[0], h[1] - k[1])), [q.k, q.h]); await bekle(2500); await s.keyboard.down('KeyW'); await bekle(q.gaz ?? 2500); const ad = `${ETIKET}-${q.ad}.jpg`; await s.screenshot({ path: path.join(CIK, ad), type: 'jpeg', quality: 86, timeout: 120000 }); await s.keyboard.up('KeyW');
        console.log(ad, (await s.evaluate(() => `${document.getElementById('olcum')?.textContent ?? ''} · JS ${Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)} MB`)).replace(/\s+/g, ' ').slice(0, 170), '·', sn()); continue;
      }
      if (O.YAYA) { await s.waitForFunction(() => window.__yayalar?.grup.children[0]?.children.length, null, { timeout: 40000 }).catch(() => {}); await s.evaluate(() => window.__yayalar?.sinirla(1)); await bekle(1500); }
      await s.evaluate(([k, h, f]) => { const Z = window.__zemin, y0 = (Z.yuzeyY ? Z.yuzeyY(k[0], k[1]) : Z.y(k[0], k[1])) + k[2], hY = Z.y(h[0], h[1]) + (h[2] ?? 2), dx = h[0] - k[0], dy = hY - y0, dz = h[1] - k[1], L = Math.hypot(dx, dy, dz); window.__oyun.fotoKamera(k[0], y0, k[1], Math.atan2(dx, dz), Math.asin(dy / L), f); }, [q.k, q.h, q.f ?? null]);
      await bekle(q.son ?? 2500); const gl = await s.evaluate(() => { const c = document.querySelector('canvas'), g = c?.getContext('webgl2'); return g ? g.getError() : -1; }).catch(() => -1); if (gl > 0) yaz(`GL HATASI ${gl} (${q.ad})`);
      const ad = `${ETIKET}-${q.ad}.jpg`; await s.screenshot({ path: path.join(CIK, ad), type: 'jpeg', quality: 86, timeout: 120000 });
      console.log(ad, (await s.evaluate(() => `${document.getElementById('olcum')?.textContent ?? ''} · JS ${Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)} MB`)).replace(/\s+/g, ' ').slice(0, 170), '·', sn());
      if (O.YAYADOK) console.log('   ', await s.evaluate(async () => { // görünen her yayanın ayağı ile altında çizilen en üst yüzey (yol, çakıl kenar, kaldırım, döşeme) arasındaki fark
        const T = await import('./lib/three.module.js'), S = window.__sahne, W = (window.__yayalar?.yayalar ?? []).filter((w) => !w.gizli), A = [], R = new T.Raycaster(), as = new T.Vector3(0, -1, 0), o = new T.Vector3(), c = new T.Vector3(); R.near = 0; R.far = 7;
        S.traverseVisible((m) => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.isBatchedMesh || !m.geometry?.attributes?.position?.array || (m.geometry.index && !m.geometry.index.array) /* dizisi karta yüklenince bırakılmış ağ */ || /arazi|bina|cati|agac|yaprak|bitki|cim|araba|park|yaya_npc|kalabalik|gok|bulut|golge|tabela|tel|direk|lamba|duvar/i.test(m.name + m.parent?.name)) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); A.push([m, c.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld).clone(), m.geometry.boundingSphere.radius + 1]); });
        const K = []; let n = 0; for (const w of W) { const x = w.x + (w.kx ?? 0), z = w.z + (w.kz ?? 0); o.set(x, w.y + 3, z); R.set(o, as); let ust = -1e9, ad = ''; for (const [m, q, r] of A) { if (Math.hypot(q.x - x, q.z - z) > r) continue; for (const h of R.intersectObject(m, false)) if (h.face && h.face.normal.y > 0.5 && h.point.y < w.y + 1.3 && h.point.y > ust) { ust = h.point.y; ad = m.name || m.parent?.name || '?'; } } n++; const f = (ust - w.y) * 100; if (ust > -1e8 && Math.abs(f) > 8) K.push(`${w.tur} (${x.toFixed(1)}, ${z.toFixed(1)}) ${f > 0 ? 'gömülü' : 'havada'} ${Math.abs(f).toFixed(0)} cm · ${ad}`); }
        return `yaya ${n}, ayağı yere oturmayan ${K.length}` + K.slice(0, 14).map((q) => '\n      ' + q).join(''); }));
      if (O.RAPOR) console.log('   ', (await s.evaluate(() => window.__cizimRaporu?.() ?? '')).slice(0, 1500));
    }
    await B.close();
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 600)); } finally { await tarayici?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok', sn()); process.exit(hata ? 1 : 0);
