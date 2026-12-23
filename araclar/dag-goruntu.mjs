// node araclar/dag-goruntu.mjs <etiket> <sahne> [sahne …] — Ağrı Dağı'nın gezi yerlerinden oyun içi görüntü (balon alanı, Eli at çiftliği, kamplar, zirve, kayak).
//   Sahneler aşağıda (SAHNE). Ortam: MEVSIM=yaz|kis…, SAAT=10, EK="mobil", PORT; PLAYWRIGHT ve TARAYICI GitHub'da koşmak için (araclar/uzak.mjs).
// Çıktı: ciktilar/dag/<etiket>-<sahne>.jpg, çizim ve üçgen sayısı. Sahne adı şart: hepsini birden çekmek dakikalar sürer.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8261), [ETIKET, ...ISTEK] = process.argv.slice(2);
const BAL = [-2400, -2200], ELI = [11183, -11810], K1 = [13083, -16435], K2 = [14033, -18748], KAY = [14223, -19210], ZIR = [14603, -20135];
// yer: ışınlanılan nokta; kam ve bak: yere göre [x, zeminden yükseklik, z]
const SAHNE = {
  'balon': { yer: BAL, git: [6, 14], kam: [-19, 3.2, 27], bak: [0, 10, 0] },
  'balon-yakin': { yer: BAL, git: [6, 6], kam: [3.4, 2.1, 4.6], bak: [0, 2.0, 0] },
  'balon-ic': { yer: BAL, git: [6, 6], kam: [0.9, 1.6, 1.3], bak: [0, 9, 0] },
  'balon-gok': { yer: BAL, git: [6, 14], kam: [-40, 34, 60], bak: [420, 180, -420] },
  'eli': { yer: ELI, git: [4, 16], kam: [-3, 4.2, 25], bak: [9, 0.8, 2] },
  'eli-at': { yer: ELI, git: [4, 16], kam: [2.4, 1.9, 9.2], bak: [6.2, 1.1, 6.3] },
  'eli-kir': { yer: ELI, git: [4, 16], kam: [9.6, 1.8, 10.6], bak: [12.6, 1.1, 7] },
  'eli-esek': { yer: ELI, git: [4, 16], kam: [18.4, 1.7, 12], bak: [15.2, 0.8, 9.2] },
  'eli-katir': { yer: ELI, git: [4, 16], kam: [5.2, 1.8, 1], bak: [8.6, 1, 3.4] },
  'eli-dag': { yer: ELI, git: [4, 16], kam: [-14, 3.2, 21], bak: [20, 14, -40] },
  'kamp1': { yer: K1, git: [2, 14], kam: [-4, 5, 24], bak: [0, 0.8, -3] },
  'kamp1-yakin': { yer: K1, git: [2, 14], kam: [3.6, 2.2, 8], bak: [-2.6, 0.7, -3] },
  'kamp2': { yer: K2, git: [2, 12], kam: [-5, 4.4, 19], bak: [0, 0.8, -2] },
  'zirve': { yer: ZIR, git: [3, 7], kam: [5.4, 2.6, 8.6], bak: [0, 1.4, 0] },
  'kayak': { yer: KAY, git: [2, 5], kam: [7, 4.4, -9], bak: [-4, -6, 40] },
  'slalom': { yer: KAY, git: [2, 5], slalom: true },
  'kayma': { yer: KAY, git: [2, 5], sur: 'F', al: 'kayak', tus: ['KeyW'], kare: 70 }, // oyunun kendi kamerası: F ile kayak takılır, yokuş aşağı
  'at-sur': { yer: ELI, git: [6.2, 9.0], sur: 'F', al: 'at', tus: ['KeyW'], kare: 60 }, // F ile ata binilir, yürünür
  'at-dortnala': { yer: ELI, git: [6.2, 9.0], sur: 'F', al: 'at', tus: ['KeyW', 'ShiftLeft'], kare: 110 },
  // köy tarlaları (tarla.js, tarla-ortu.js, ekin.js): yer oyunda bulunur (iş parselinin ortası)
  'tarla': { koy: 'Karabulak', kam: [-70, 26, 75], bak: [10, 0, 0] }, 'tarla-ici': { koy: 'Karabulak', kam: [-14, 1.8, 6], bak: [20, 0.5, -4] }, 'tarla-ova': { koy: 'Karabulak', kam: [-240, 90, 260], bak: [120, 0, -120] },
  // kasaba eşyaları (hayat.js, sokak.js, sokak-esya.js): 'ag' adlı ağın ya da 'onu' türündeki dükkân önünün yeri; kam ve bak eşyanın kendi yönüne göre
  'manav': { ag: 'manav', kam: [3.2, 2.2, 5.6], bak: [0, 0.9, 0] }, 'benzinlik': { ag: 'benzinlik', kam: [11, 4, 15], bak: [0, 2, 0] }, 'durak': { ag: 'durak', kam: [4.4, 2, 6.4], bak: [0, 1.1, 0] },
  'cayocagi': { ag: 'cay_ocagi', kam: [3.4, 2.1, 5], bak: [0, 0.8, 0.6] }, 'simit': { ag: 'simit_arabasi', kam: [2.2, 1.8, 3.4], bak: [0, 1, 0] }, 'trafik': { ag: 'trafik_isigi', kam: [5, 2, 9], bak: [0, 3, 0] },
  'onu-manav': { onu: 'manav', kam: [3, 2, 6.5], bak: [0, 1.4, 0] }, 'onu-cay': { onu: 'cay', kam: [3, 2, 6.5], bak: [0, 1.4, 0] }, 'onu-hirdavat': { onu: 'hirdavat', kam: [3, 2, 6.5], bak: [0, 1.4, 0] }, 'onu-cicek': { onu: 'cicek', kam: [3, 2, 6.5], bak: [0, 1.4, 0] }, 'onu-sokak': { onu: 'ekmek', kam: [-14, 2.6, 7], bak: [6, 1.6, 0] },
  'sokak-hayvan': { hayvan: true, kam: [2.2, 1, 2.8], bak: [0, 0.25, 0] },
  // köy hayvanları (koy-hayati.js, koy-hayvan.js): nokta, köyün kendi kaydından okunur
  'koy-suru': { koy: 'Karabulak', nokta: 'suruMerkez', kam: [-7, 2.6, 11], bak: [0, 0.4, 0] }, 'koy-kopek': { koy: 'Karabulak', nokta: 'kopekKonum', kam: [-2.2, 1.3, 3.2], bak: [0, 0.5, 0] },
  'koy-inek': { koy: 'Karabulak', nokta: 'inekKonum', kam: [-4.2, 1.9, 4.6], bak: [0, 0.8, 0] }, 'koy-avlu': { koy: 'Karabulak', nokta: 'avluKonum', kam: [-2.6, 1.4, 3.4], bak: [0, 0.2, 0] }, 'koy-esek': { koy: 'Karabulak', nokta: 'esekKonum', kam: [-2.6, 1.6, 2.8], bak: [0, 0.7, 0] },
};
if (!ISTEK.length || ISTEK.some((s) => !SAHNE[s])) { console.error('sahneler:', Object.keys(SAHNE).join(' ')); process.exit(1); }
const CIK = path.join(KOK, 'ciktilar/dag'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); s.setDefaultTimeout(240000);
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 300)); } });
  const M = process.env.MEVSIM ?? 'yaz', t0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?saat=${process.env.SAAT ?? 10}&hava=${M === 'kis' ? 'kar' : 'acik'}&mevsim=${M}&${process.env.EK ?? ''}`, { timeout: 240000 });
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 600000 });
  await s.evaluate(() => document.getElementById('menuBasla')?.click()); await bekle(1500);
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true, timeout: 20000 }).catch(() => {});
  await s.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { display: none !important } #olcum { display: none !important }' }).catch(() => {});
  console.log('açıldı', ((Date.now() - t0) / 1000).toFixed(0), 'sn');
  const kare = (n) => s.evaluate((n) => new Promise((c) => { let k = 0; const f = () => (++k >= n ? c() : requestAnimationFrame(f)); f(); }), n); // yavaş sunucuda süre değil kare say
  let son = null, fotoda = false; const fotoCik = async () => { if (!fotoda) return; await s.keyboard.press('Escape'); await kare(4); fotoda = false; }; // fotoğraf kipi açık kalırsa kamera eski yerde kalır, köy kurulmaz
  for (const ad of ISTEK) {
    const S = SAHNE[ad]; if (S.koy) { if (son !== S.koy) { await fotoCik(); await s.evaluate((k) => window.__oyun.koyYukle().then(() => window.__oyun.koyGit(k, 'arac')), S.koy); son = S.koy; await bekle(6000); await kare(40); } const p = S.nokta ? await s.evaluate(([k, n]) => { const q = window.__sahne.getObjectByName('koy_hayati_' + k)?.userData.bilgi, r = q?.[n]; if (q) console.log('köy hayatı ' + JSON.stringify(q)); return r ? { x: r[0], z: r[1] } : null; }, [S.koy, S.nokta]) : await s.evaluate(() => { const L = window.__tarla.isler(); return L[1] ?? L[0]; }); if (!p) { hata++; console.log('tarla yok'); continue; } S.yer = [p.x, p.z]; }
    let KAM = S.kam, BAK = S.bak; // eşyanın yönüne çevrilmiş hâli
    if (S.ag || S.onu || S.hayvan) {
      const p = await s.evaluate(([ag, onu]) => {
        const O = window.__sahne; let r = null;
        if (onu) { O.traverse((o) => { for (const q of (r ? [] : o.userData?.dukkanOnu?.yer ?? [])) if (q.tur === onu && (!r || Math.hypot(q.x + 3950, q.z + 2860) < Math.hypot(r.x + 3950, r.z + 2860))) r = { x: q.x, z: q.z, yon: q.yon }; }); }
        else if (ag) { const m = O.getObjectByName(ag); if (m) { m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements; r = { x: e[12], z: e[14], yon: Math.atan2(e[8], e[10]) }; } }
        else { const m = O.getObjectByName('sokak_hayvanlari'), e = m?._matricesTexture?.image.data; if (e) r = { x: e[12], z: e[14], yon: 0 }; }
        return r;
      }, [S.ag, S.onu]);
      if (!p) { hata++; console.log(ad, 'bulunamadı'); continue; }
      S.yer = [p.x, p.z]; const c = Math.cos(p.yon), q = Math.sin(p.yon), cev = ([a, y, b]) => [a * c + b * q, y, -a * q + b * c]; KAM = cev(S.kam); BAK = cev(S.bak); S.git ??= [KAM[0] * 1.6, KAM[2] * 1.6];
    }
    const [x, z] = S.yer;
    if (!S.koy && (son !== S.yer || S.sur)) { await fotoCik(); await s.evaluate(([a, b]) => { window.__oyun.testGit(a, b, 'yaya'); }, [x + S.git[0], z + S.git[1]]); son = S.yer; await bekle(4000); await kare(30); }
    if (S.slalom) { await s.keyboard.press('KeyT'); await kare(8); const ok = await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(90000, 'deneme'); E.satinAl('kayak'); document.querySelector('#telSekmeler button[data-sekme="gorev"]')?.click(); const d = document.querySelector('[data-gor="slalom"]'); d?.click(); return !!d; }); if (!ok) { hata++; console.log('slalom düğmesi yok'); } await bekle(1500); await kare(12); son = null; }
    else if (S.sur) { await s.evaluate((a) => { const E = window.__meslek.ekonomi; E.kazan(90000, 'deneme'); try { E.satinAl(a); } catch {} }, S.al); await kare(10); const yazi = await s.evaluate(() => window.__oyun.etkilesim); await s.keyboard.press('KeyF'); await bekle(2500); await kare(30); for (const t of S.tus) await s.keyboard.down(t); await kare(S.kare); console.log(ad, '·', yazi, '→', JSON.stringify(await s.evaluate(() => ({ kip: window.__oyun.kip, hiz: Math.round(window.__oyun.hiz) }))));
      await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.jpg`), type: 'jpeg', quality: 86, timeout: 240000 }); for (const t of S.tus) await s.keyboard.up(t); son = null; continue; }
    else {
      await s.evaluate(([x, z, k, b]) => {
        const Z = window.__zemin, y = (Z.yuzeyY ?? Z.y)(x, z), kx = x + k[0], kz = z + k[2], ky = Math.max(y + k[1], Z.y(kx, kz) + 0.5), dx = x + b[0] - kx, dy = y + b[1] - ky, dz = z + b[2] - kz;
        window.__oyun.fotoKamera(kx, ky, kz, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)));
      }, [x, z, KAM, BAK]); fotoda = true;
      await kare(14);
    }
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.jpg`), type: 'jpeg', quality: 86, timeout: 240000 });
    console.log(`${ETIKET}-${ad}.jpg`, (await s.evaluate(() => (window.__cizimRaporu?.() ?? '').split(' · ').filter((t) => /^(dag|bitki|koy|Group|tarla)/.test(t)).join(' · ') + ' | dağ yerleri: ' + (window.__sahne.getObjectByName('dag_yerleri')?.children.filter((c) => c.visible).map((c) => c.name).join(', ') ?? 'yok'))).slice(0, 400));
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 500)); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
