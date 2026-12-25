// 5. Reels'in sahneleri (reels5-cek.mjs çalıştırır). Süreler onaylanan sesin zamanlarına göre (tanitim/video/reels5.mjs SAHNE
// listesi); her çekim birkaç kare uzun alınır. Noktalar araca göre [sol, yukarı, ileri] metre.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const GUMUS = '#b6bcc4', CADDE = { x: -4592.17, z: -3060.82, yon: -1.36 }, KOY = { x: -19240.4, z: 6152.9, yon: 2.9425 }, DAG = { x: 5635, z: -13007.3, yon: 2.165612 };
const ileri = (P, m) => ({ ...P, x: P.x + Math.sin(P.yon) * m, z: P.z + Math.cos(P.yon) * m });
const K = (s, k) => s.evaluate((k) => { window.__K = k; window.__hu = 0; }, k);
const hava = (s, tur, mevsim, saat) => s.evaluate(([t, m, h]) => { window.__temiz(); window.__hava.ayarla(t, { aninda: true, ...(m ? { mevsim: m } : {}) }); window.__saat(h); }, [tur, mevsim, saat]);
const git = async ({ s, kare, bekle, birak }, P, tur, renk) => {
  await birak(); await s.evaluate(([P, tur, renk]) => { if (tur) window.__garaj.aracUygula(tur, renk); window.__oyun.testGit(P.x, P.z, 'arac', P.yon); }, [P, tur, renk]);
  await kare(16); await bekle(900); await kare(16); await bekle(300); await kare(4);
};
const kamera = async ({ s, kare }, ad) => { for (let i = 0; i < 9; i++) { if (await s.evaluate(() => window.__kameraAd()) === ad) return; await s.keyboard.press('KeyC'); await kare(4); } throw new Error('kamera bulunamadı: ' + ad); };
const onSur = async (c, P, hiz, n) => { let k; for (let i = 0; i < n; i++) { k = await c.sur({ ...P, hiz }); await c.kare(); } return k; };
const yayaTeras = async ({ s, kare, bekle }) => {
  const p = await s.evaluate(async () => { const Y = await import('/saray-yer.js'); return Y.kafeDunya(-3.2, 9.9); }), L = Math.hypot(p[0] - 8, p[1] - 4), fx = (p[0] - 8) / L, fz = (p[1] - 4) / L;
  await s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'yaya', y), [...p, Math.atan2(fx, fz)]); await kare(24); await bekle(700); await kare(12);
  const y = await s.evaluate(() => { const G = window.__oyuncuKarakter.grup; const T = window.__T; let kilit = null; // baş ve boyun kameraya bakarken kilitlenir: bekleme klibi bir süre sonra başı yana çeviriyordu
    window.__once.push(() => { if (!kilit) { window.__basDon(G, G.rotation.y, 0, -0.17); if (window.__kilitle) { kilit = []; G.traverse((k) => { if (k.isBone && /^(neck_01|head)$/.test(k.name)) kilit.push([k, k.getWorldQuaternion(new T.Quaternion())]); }); } return; }
      for (const [k, w] of kilit) { k.parent.updateWorldMatrix(true, false); k.quaternion.copy(k.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(w)); k.updateMatrixWorld(true); } });
    window.__kilitle = false; return G.position.toArray(); });
  return { P: y, fx, fz };
};
const hizVer = (s, v) => s.evaluate((v) => { window.__surus.hiz = v; }, v);
// verilen noktada durur: kalan yola göre fren
const durdur = (c, P, hiz) => { let dur = false; return async () => { const k = await c.sur({ ...P, hiz: dur ? 0 : hiz }), kalan = (P.x - k.x) * Math.sin(P.yon) + (P.z - k.z) * Math.cos(P.yon); if (kalan < (k.hiz * k.hiz) / 15 + 0.2) dur = true; }; };
const caliGizle = (s) => s.evaluate(() => { window.__once.push(() => { const g = window.__sahne.getObjectByName('dag_hatti_yol_kenari'); if (g) g.visible = false; }); }); // yol kenarı çalıları yakından simsiyah
// Apo'nun arabanın camına geldiği sahne: araba çay ocağının önünde durur
const APO = {};
const apoKur = async (c) => {
  const { s, kare, bekle } = c; await hava(s, 'acik', 'yaz', APO_SAAT);
  const d = await s.evaluate(async () => { const { CAY_OCAGI: C } = await import('/cay-ocagi.js'); return { x: C.durak.x, z: C.durak.z, yon: C.durak.yon }; });
  await git(c, d, 'sedan'); await git(c, d, 'luks', GUMUS); await kamera(c, 'Yakın'); await kare(10); await bekle(500); await kare(10); APO.yer = d;
  await s.evaluate(async () => { await window.__apoGetir(); window.__ikizApo(true); const u = window.__surus, A = window.__apo2;
    const f = [Math.sin(u.yon), Math.cos(u.yon)], N = (sol, il) => [u.x + f[1] * sol + f[0] * il, u.z - f[0] * sol + f[1] * il], p = N(1.6, -0.22), yon = Math.atan2(-Math.cos(u.yon), Math.sin(u.yon));
    window.__A = { goster: true, egil: 0.52, vur: 0.6, cene: 0, bas: 0, egim: 0 }; let son = -1;
    window.__once.push(() => { const Y = window.__A, G = A.grup; window.__ikizApo(true); G.visible = Y.goster; const t = performance.now(); if (t !== son) { son = t;
      if (Y.goster) { G.position.set(p[0], window.__yy(p[0], p[1]), p[1]); G.rotation.y = yon; A.animasyon(1 / 60, { hiz: 0 }); G.updateMatrixWorld(true); const y = (...q) => window.__yerel(yon, ...q), e = Y.egil;
        window.__yonelt(G, 'spine_01', 'spine_02', y(0, 1, e * 0.7)); window.__yonelt(G, 'spine_02', 'spine_03', y(0, 1, e * 1.1)); window.__yonelt(G, 'spine_03', 'neck_01', y(0, 1, e * 1.35)); window.__yonelt(G, 'neck_01', 'head', y(0, 1, e * 1.2 + (Y.basEgim ?? 0)));
        if (!Y.kolSerbest) window.__camaVur(G, yon, Y.vur, Y.cam); window.__cene(G, Y.cene); }
      window.__basDon(window.__surucuKok(), window.__surus.yon, Y.bas, Y.egim); } }); });
  await kare(4);
};
const APO_SAAT = 18.1, KAR_YAN = 16; // KAR_YAN: ezilen kar kalıcı; yeniden çekerken yana kay (m)
const apoHazir = async (c) => { if (!(await c.s.evaluate(() => !!window.__A && window.__once.length > 0 && window.__oyun.kip === 'arac'))) await apoKur(c); };
const A = (s, o) => s.evaluate((o) => Object.assign(window.__A, o), o);
const zarf = (wav, fps) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-ac', '1', '-ar', '12000', '-f', 'f32le', '-']), v = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = 12000 / fps, L = []; for (let i = 0; i < v.length; i += n) { let t = 0; const S = v.subarray(i, i + n); for (const x of S) t += x * x; L.push(Math.sqrt(t / S.length)); } const m = Math.max(...L); return L.map((x) => Math.min(1, (x / m) * 1.25)); };
const yum = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gece = async (c, m) => { await hava(c.s, 'yagmur', null, 20); const P = ileri(CADDE, m); await git(c, P, 'luks', GUMUS); return P; };

export const SAHNELER = {
  // 1. adam: kollar iki yanda, hep kameraya bakar; kamera yavaşça yaklaşır
  // ve hiç kesmeden önünden yükselir (2. sahnenin başı): 0–1,6 yaklaşma, 1,6–2,8 yükselme
  k01: async (c) => { await hava(c.s, 'acik', 'yaz', 10.2); const { P: p, fx, fz } = await yayaTeras(c), N = (m, y) => [p[0] + fx * m, p[1] + y, p[2] + fz * m];
    const K1 = { dunya: true, bas: N(2.25, 2.06), son: N(1.85, 1.96), bak: N(-0.5, 1.6), bakSon: N(-0.5, 1.64), fov: 52 }, K2 = { dunya: true, bas: N(1.85, 1.96), son: [150, 2010, 190], bak: N(-140, -17), bakSon: [20, 1945, 10], fov: 52 }, D = 1.6;
    await K(c.s, K1); await c.kare(4); await c.s.evaluate(() => { window.__kilitle = true; }); await c.kare(2);
    return c.kayit('k01', 2.9, (f, u, t) => c.s.evaluate(([k, u]) => { if (k) window.__K = k; window.__hu = u; }, [f === Math.round(D * c.FPS) ? K2 : null, t < D ? t / D : Math.min(1, (t - D) / 1.2)])); },
  k02b: async (c) => { await hava(c.s, 'acik', 'yaz', 10.2); await K(c.s, { dunya: true, dogrusal: true, bas: [-222, 1994, 292], son: [-206, 2016, 270], bak: [6000, 3110, -7900], bakSon: [6000, 3150, -7900], fov: 46 }); await c.kare(6); await c.bekle(500); await c.kare(4); return c.kayit('k02b', 1.2); },
  k02c: async (c) => { await hava(c.s, 'acik', 'yaz', 10.2); await K(c.s, { dunya: true, dogrusal: true, bas: [-5960, 2362, -1036], son: [-5850, 2338, -1134], bak: [-1500, 2030, -5000], bakSon: [-1500, 2012, -5000], fov: 46 }); await c.kare(6); await c.bekle(700); await c.kare(6); return c.kayit('k02c', 1.3); },
  // 3. gündüz Ağrı Caddesi: arkadan, sonra kabin (şerit değiştirir, eller direksiyonu çevirir)
  k03a: async (c) => { await hava(c.s, 'acik', 'yaz', 11); await git(c, CADDE, 'sportif', '#f0eee6'); await kamera(c, 'Yakın'); await onSur(c, CADDE, 15, 40);
    await K(c.s, { bas: [-1.5, 1.35, -5.6], son: [-0.6, 2.1, -8.6], bak: [-0.4, 1.0, 5], bakSon: [0, 1.4, 12], fov: 54, yay: 5 }); await onSur(c, CADDE, 15, 3); return c.kayit('k03a', 1.4, () => c.sur({ ...CADDE, hiz: 16 })); },
  k03b: async (c) => { await hava(c.s, 'acik', 'yaz', 11); await git(c, CADDE, 'sportif', '#f0eee6'); await kamera(c, 'Kabin'); await K(c.s, { fov: 88 }); await onSur(c, CADDE, 12, 45);
    const r = await c.kayit('k03b', 1.6, (f, u) => c.sur({ ...CADDE, hiz: 14, yana: u < 0.5 ? 0.55 : -0.2, bak: 13 })); await kamera(c, 'Yakın'); return r; },
  // 4. köy yolu, evin önünde durur
  k04a: async (c) => { await hava(c.s, 'acik', 'yaz', 11); await git(c, KOY, 'suv', '#1e3a5f'); await kamera(c, 'Yakın'); await hizVer(c.s, 4.5);
    await K(c.s, { bas: [-0.9, 2.05, -7.0], son: [-0.7, 2.0, -7.6], bak: [0.7, 1.35, 14], fov: 52, yay: 2 }); await c.kare(1); return c.kayit('k04a', 1.4, () => c.sur({ ...KOY, hiz: 5.5 })); },
  k04b: async (c) => { const g = 3.2, P = ileri(KOY, -g); await hava(c.s, 'acik', 'yaz', 11); await git(c, P, 'suv', '#1e3a5f'); await kamera(c, 'Yakın'); await hizVer(c.s, 4.6);
    await K(c.s, { sabit: true, bas: [-2.6, 1.6, 7.6 + g], son: [-2.3, 1.6, 7.0 + g], bak: [2.3, 1.55, -5 + g], fov: 52 }); return c.kayit('k04b', 1.5, durdur(c, KOY, 4.6)); },
  // 5. motor, karşıda Ağrı Dağı
  k05: async (c) => { await hava(c.s, 'acik', 'yaz', 11); const P = ileri(DAG, 30); await caliGizle(c.s); await git(c, P, 'enduro', '#c44d2d'); await kamera(c, 'Yakın'); await onSur(c, DAG, 17, 60);
    await K(c.s, { bas: [-0.75, 1.15, -3.6], son: [-0.7, 1.9, -6.6], bak: [-0.1, 2.0, 12], bakSon: [0, 3.0, 14], fov: 47, yay: 5 }); await onSur(c, DAG, 17, 3); return c.kayit('k05', 2.1, () => c.sur({ ...DAG, hiz: 19 })); },
  // 7. taksi durur (kazanç yazısı kurguda), sonra galeride yeni araba
  k07a: async (c) => { const g = 8.5, P = ileri(CADDE, -g); await hava(c.s, 'acik', 'yaz', 14); await git(c, P, 'taksi', '#f2b705'); await kamera(c, 'Yakın'); await hizVer(c.s, 10);
    await K(c.s, { sabit: true, bas: [2.7, 1.4, 7.2 + g], son: [2.4, 1.4, 6.6 + g], bak: [-0.2, 1.15, g], fov: 47 }); return c.kayit('k07a', 1.5, durdur(c, CADDE, 10)); },
  k07b: async (c) => { const { s, kare, bekle } = c; await s.evaluate(() => { window.__temiz(); window.__garaj.garaj.ac({ kip: 'galeri', tur: 'luks' }); }); await kare(30); await bekle(1500); await kare(30);
    await s.evaluate((r) => { const i = document.querySelector('.ag-g-rk.ozel input'); i.value = r; i.dispatchEvent(new Event('input', { bubbles: true })); window.__sahneTuval.classList.add('gizli'); document.body.style.background = '#0b0c0e'; }, GUMUS); const V = s.viewportSize(); await s.setViewportSize({ width: Math.round(V.width * 0.7) * 2, height: Math.round(V.height * 0.7) * 2 }); await kare(8); await bekle(500); await kare(4); // kurguda yaklaşma payı: 1,4 kat büyük alınır
    const r = await c.kayit('k07b', 1.8); await s.setViewportSize(V); await s.evaluate(() => { window.__garaj.garaj.kapat(); window.__sahneTuval.classList.remove('gizli'); }); await kare(6); return r; },
  // 8–10. Apo cama vurur
  k08: async (c) => { await apoHazir(c); await A(c.s, { goster: false, bas: 0, egim: 0 }); await K(c.s, { bas: [0.0, 1.17, 1.45], son: [0.05, 1.16, 1.2], bak: [0.42, 0.99, -0.5], fov: 46 }); await c.kare(4); return c.kayit('k08', 1.3); },
  k09a: async (c) => { await apoHazir(c); await A(c.s, { kolSerbest: false, goster: true, cam: true, vur: 0, bas: 0, egim: 0, egil: 0.5, cene: 0 }); await K(c.s, { bas: [4.1, 1.6, 1.85], son: [3.8, 1.58, 1.65], bak: [0.45, 1.2, -0.02], fov: 54 }); await c.kare(6);
    // vuruşlar sesle aynı anda: çekimin 0,34 ve 0,53. saniyesi
    return c.kayit('k09a', 1.0, (f, u, t) => A(c.s, { vur: Math.max(yum(t, 0.22, 0.34) * (1 - yum(t, 0.36, 0.44)), yum(t, 0.45, 0.53) * (1 - yum(t, 0.6, 0.85))), bas: 0.9 * yum(t, 0.42, 0.75) })); },
  k09b: async (c) => { await apoHazir(c); await A(c.s, { goster: true, cam: false, vur: 0.35, bas: 0.9, egim: 0, egil: 0.52 }); const Z = zarf(path.join(c.KOK, 'tanitim', 'video', 'ses-reels5-apo', 'cumle-1.wav'), c.FPS); let h = 0;
    await K(c.s, { bas: [-0.66, 1.12, 0.30], son: [-0.64, 1.13, 0.30], bak: [1.35, 1.12, -0.42], bakSon: [1.35, 1.14, -0.36], fov: 62, fovSon: 57 }); await c.s.evaluate(() => { window.__poz = 1.3; }); await c.kare(6);
    const r = await c.kayit('k09b', 1.8, (f, u, t) => { const z = Z[f - 1] ?? 0; h += (z - h) * 0.65; return A(c.s, { cene: h, basEgim: 0.10 * Math.sin(t * 7.5) * (t < 1.55 ? 1 : 0), vur: 0.35 + 0.18 * Math.sin(t * 6), egil: 0.52 + 0.03 * Math.sin(t * 3) }); }); await c.s.evaluate(() => { window.__poz = 1; }); return r; },
  k10: async (c) => { await apoHazir(c); await A(c.s, { goster: false, bas: 0.8, egim: 0 }); await K(c.s, { bas: [1.35, 1.18, 0.42], son: [1.27, 1.17, 0.38], bak: [0.38, 1.02, -0.42], fov: 40 }); await c.kare(4);
    return c.kayit('k10', 1.1, (f, u, t) => A(c.s, { egim: 0.26 * Math.sin(Math.min(1, t / 0.62) * Math.PI * 2) * (t < 0.62 ? 1 : 0) * (t < 0.31 ? 1 : 0.35), bas: 0.8 * (1 - yum(t, 0.66, 0.95)) })); },
  k10b: async (c) => { await apoKur(c); await A(c.s, { goster: true, kolSerbest: true, vur: 0, bas: 0, egim: 0, egil: 0.06, cene: 0 }); const d = APO.yer; await K(c.s, { sabit: true, bas: [1.0, 0.62, -5.2], son: [0.8, 0.8, -5.6], bak: [0.35, 0.85, 2], bakSon: [0.1, 0.95, 8], fov: 58 }); await c.kare(6);
    const r = await c.kayit('k10b', 1.8, async (f, u, t) => { if (t > 0.72) await c.tus('KeyW', true); }); await c.s.evaluate(() => { window.__A = null; }); return r; },
  // 13. gün doğumu, araba dağa uzaklaşır
  k13: async (c) => { await hava(c.s, 'acik', 'yaz', 5.9); await caliGizle(c.s); const P = ileri(DAG, 40); await git(c, P, 'luks', GUMUS); await kamera(c, 'Yakın'); await onSur(c, DAG, 13, 45);
    await c.s.evaluate(() => { window.__poz = 1.15; }); await K(c.s, { bas: [-0.4, 1.9, -6.8], son: [-0.2, 3.6, -15], bak: [-0.2, 2.6, 20], bakSon: [0, 5.2, 24], fov: 44, yay: 4 }); await onSur(c, DAG, 13, 3); return c.kayit('k13', 2.6, () => c.sur({ ...DAG, hiz: 17 })); },
  // 6. karda 4x4: kameraya doğru gelir, sonra yandan kar savurur
  k06: async (c) => { const { s, kare, bekle } = c; await hava(s, 'acik', 'kis', 13); await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'arazi')); await kare(20); await bekle(1500);
    const yon = Math.atan2(-5688 - 14900, -17002 + 19600), P = ileri({ x: -5688 + Math.cos(yon) * KAR_YAN, z: -17002 - Math.sin(yon) * KAR_YAN, yon }, -60); await s.evaluate((P) => window.__arazi.konumla(P.x, P.z, P.yon), P); await kare(30); await bekle(1200); await kare(20); await onSur(c, P, 13, 90);
    await K(s, { bas: [-1.9, 1.25, 11], son: [-1.3, 1.0, 7.4], bak: [0, 1.45, 0], fov: 40, yay: 3 }); await onSur(c, P, 13, 3); const r1 = await c.kayit('k06', 1.7, () => c.sur({ ...P, hiz: 14 }));
    await K(s, { bas: [-3.0, 0.9, -5.0], son: [-3.6, 1.3, -6.6], bak: [0, 0.9, 1.5], fov: 52, yay: 4 }); await onSur(c, P, 14, 3); const r2 = await c.kayit('k06b', 1.5, () => c.sur({ ...P, hiz: 16 })); await c.birak(); await s.evaluate(() => window.__temiz()); return [r1, r2]; },
  // 11–12. yağmurlu gece caddesi
  k11a: async (c) => { const P = await gece(c, 6); await kamera(c, 'Yakın'); await c.s.evaluate(() => { window.__poz = 1.1; }); await onSur(c, CADDE, 11, 40);
    await K(c.s, { bas: [2.6, 1.7, 10.5], son: [1.5, 0.95, 6.6], bak: [0.1, 0.9, 0], fov: 45, yay: 5 }); await onSur(c, CADDE, 11, 3); void P; return c.kayit('k11a', 1.3, () => c.sur({ ...CADDE, hiz: 12 })); },
  k11b: async (c) => { await gece(c, 6); await kamera(c, 'Yakın'); await c.s.evaluate(() => { window.__poz = 1.7; }); await onSur(c, CADDE, 13, 50);
    await K(c.s, { bas: [0.9, 1.2, -6.2], son: [0.6, 1.45, -7.4], bak: [-0.1, 1.4, 8], fov: 54, yay: 5 }); await onSur(c, CADDE, 13, 3); return c.kayit('k11b', 1.3, (f, u, t) => c.sur({ ...CADDE, hiz: t > 0.35 && t < 0.95 ? 0 : 16 })); },
  k11c: async (c) => { await gece(c, 6); await kamera(c, 'Kabin'); await c.s.evaluate(() => { window.__poz = 2.6; }); await K(c.s, { fov: 84 }); await onSur(c, CADDE, 13, 50); const r = await c.kayit('k11c', 1.3, (f, u) => c.sur({ ...CADDE, hiz: 15, yana: u < 0.5 ? 0.4 : -0.1, bak: 13 })); await kamera(c, 'Yakın'); return r; },
  k12: async (c) => { await gece(c, 6); await kamera(c, 'Yakın'); await c.s.evaluate(() => { window.__poz = 1.8; }); await onSur(c, CADDE, 11, 40);
    await K(c.s, { bas: [1.6, 13, -11], son: [2.4, 30, -24], bak: [0, 0, 6], bakSon: [0, 0, 14], fov: 52, yay: 3 }); await onSur(c, CADDE, 11, 3); return c.kayit('k12', 2.6, () => c.sur({ ...CADDE, hiz: 13 })); },
};
