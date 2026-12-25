// Oyunda bir doğru boyunca arazi ağlarının yüksekliğini yazar (yarık, basamak, üst üste binme ararken): node araclar/ilce-kesit-dene.mjs <ilçe> <kamera x,z,y,hx,hz> <ax,az,bx,bz[,adım]> …
//   Ortam: ilce-goruntu.mjs ile aynı (SAAT, MEVSIM, EK, BEKLE). Yalnız adında 'arazi' ya da 'balik' geçen ağlara bakar. Görüntü de alır: ciktilar/ilce-oyun/<ilçe>/kesit.jpg
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs';
const [ilce, kam, ...K] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8261), CIK = path.join(KOK, 'ciktilar/ilce-oyun', ilce), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); await siraAl(2); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] }); let t, kod = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist'] });
  const s = await (await t.newContext({ viewport: { width: 1024, height: 576 } })).newPage(); s.on('pageerror', (e) => console.log('SAYFA HATASI', e.message.slice(0, 300)));
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&saat=${process.env.SAAT ?? 11}&hava=acik&mevsim=${process.env.MEVSIM ?? 'yaz'}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 600000 });
  await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return b && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }).catch(() => {});
  const [x, z, y, hx, hz] = kam.split(',').map(Number); await s.evaluate(async () => { await window.__oyun.koyYukle?.(); }); await s.evaluate(([a, b]) => window.__oyun.testGit?.(a, b), [x, z]); await s.evaluate(([a, b]) => window.__koyler?.hazirla?.(a, b), [x, z]);
  await s.evaluate(([x, y, z, hx, hz]) => { const Z = window.__zemin, y0 = Z.y(x, z) + y, dy = Z.y(hx, hz) + 2.5 - y0, dx = hx - x, dz = hz - z; window.__oyun.fotoKamera(x, y0, z, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))); }, [x, y, z, hx, hz]);
  await bekle(+(process.env.BEKLE ?? 30000)); await s.screenshot({ path: path.join(CIK, 'kesit.jpg'), type: 'jpeg', quality: 84, timeout: 180000 });
  for (const k of K) {
    const [ax, az, bx, bz, ad = 25] = k.split(',').map(Number);
    console.log(`\nkesit ${k}`); console.log(await s.evaluate(([ax, az, bx, bz, ad]) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / ad), N = Array.from({ length: n + 1 }, (_, i) => [ax + (bx - ax) * i / n, az + (bz - az) * i / n]), sat = N.map(() => []), x0 = Math.min(ax, bx) - 1, x1 = Math.max(ax, bx) + 1, z0 = Math.min(az, bz) - 1, z1 = Math.max(az, bz) + 1, ozet = [];
      window.__sahne.traverse((o) => {
        if (!o.isMesh || !/arazi|balik|gol/i.test(o.name + '|' + (o.parent?.name ?? ''))) return; const P = o.geometry.attributes.position, I = o.geometry.index; if (!P || !I || P.count < 4) return; let d = 0, gor = true; for (let q = o; q; q = q.parent) if (!q.visible) gor = false; o.updateWorldMatrix(true, false); const m = o.matrixWorld.elements;
        const A = P.array, X = P.itemSize; for (let t = 0; t < I.count; t += 3) { const a = I.array[t] * X, b = I.array[t + 1] * X, c = I.array[t + 2] * X, xa = A[a] + m[12], xb = A[b] + m[12], xc = A[c] + m[12]; if (Math.max(xa, xb, xc) < x0 || Math.min(xa, xb, xc) > x1) continue; const za = A[a + 2] + m[14], zb = A[b + 2] + m[14], zc = A[c + 2] + m[14]; if (Math.max(za, zb, zc) < z0 || Math.min(za, zb, zc) > z1) continue;
          const D = (zb - zc) * (xa - xc) + (xc - xb) * (za - zc); if (Math.abs(D) < 1e-6) continue; for (let i = 0; i <= n; i++) { const [px, pz] = N[i], u = ((zb - zc) * (px - xc) + (xc - xb) * (pz - zc)) / D, v = ((zc - za) * (px - xc) + (xa - xc) * (pz - zc)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; sat[i].push((gor ? '' : '(gizli)') + (o.name || o.parent?.name) + ' ' + (A[a + 1] * u + A[b + 1] * v + A[c + 1] * (1 - u - v) + m[13]).toFixed(1)); d++; } }
        if (d) ozet.push(o.name + '#' + o.id);
      });
      return 'ağlar: ' + ozet.join(' ') + '\n' + N.map(([x, z], i) => `${x.toFixed(0)},${z.toFixed(0)}  ${window.__zemin.y(x, z).toFixed(1)} | ${[...new Set(sat[i])].join(' · ')}`).join('\n'); }, [ax, az, bx, bz, ad]));
  }
} catch (e) { kod = 1; console.log('HATA', e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
process.exit(kod);
