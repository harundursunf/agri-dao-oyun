// Keşif 4x4 oyun içi görüntüleri (bu bilgisayardaki Edge): köye 4x4 ile ışınlanır, aracı ve kamerayı konumlar, görüntü alır.
// Önce/sonra karşılaştırmaları için: çıktı ciktilar/kis-4x4/<ON>-<ad>.png
// Kullanım: [MEVSIM=kis] [SAAT=13] [HAVA=kar] [ON=sonra] [EK=mobil] node araclar/kis-4x4-goruntu.mjs [sahne adları…]
//   sahne adı verilmezse hepsi çekilir. Sahne listesi aşağıda (SAHNELER).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = Number(process.env.PORT_G ?? 8131);
const MEVSIM = process.env.MEVSIM ?? 'kis', SAAT = process.env.SAAT ?? '13', HAVA = process.env.HAVA ?? '', ON = process.env.ON ?? 'sonra', EK = process.env.EK ?? '';
const KOY = process.env.KOY ?? 'Karabulak';
const CIKTI = path.join(KOK, 'ciktilar', 'kis-4x4');
fs.mkdirSync(CIKTI, { recursive: true });
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

// kam: araca göre kamera [sağ(+x sol), yukarı, ileri] ve bakış noktası [x, y, z] (araç yerel eksenleri, m)
// konum: [x, z, yon] (yoksa köy durağı); sur: önce bu kadar ms gaz (W); durum: { kir, toz, kar, karSurus: [teker, sicrama] }
const DENEME = [-5876, -16974, 0], CAMUR = [-6931, -16871, 0];
const SAHNELER = {
  'on-34': { konum: DENEME, kam: [3.6, 1.7, 5.4, 0, 0.95, 0.2] },
  'yakin': { konum: DENEME, kam: [2.5, 1.55, 3.7, 0.2, 1.0, 0.9] },
  'yakin-arka': { konum: DENEME, kam: [-2.6, 1.6, -4.0, -0.1, 1.05, -1.0] },
  'kaput': { konum: DENEME, kam: [1.3, 2.3, 4.6, 0, 1.2, 1.4] },
  'yakin-kirli': { konum: DENEME, kam: [2.5, 1.55, 3.7, 0.2, 1.0, 0.9], durum: { kir: 0.7, toz: 0.5 } },
  'yakin-karli': { konum: DENEME, kam: [2.5, 1.55, 3.7, 0.2, 1.0, 0.9], durum: { kar: 0.6, karSurus: [0.6, 0.6] } },
  'arka-34': { konum: DENEME, kam: [-3.8, 1.9, -5.6, 0, 1.0, -0.2] },
  'yan': { konum: DENEME, kam: [6.4, 1.2, 0.2, 0, 1.0, 0] },
  'teker': { konum: DENEME, kam: [2.3, 0.75, 3.1, 0.8, 0.5, 1.5], durum: { karSurus: [0.8, 0.6] } },
  'teker-uzak': { konum: DENEME, kam: [5.5, 1.6, 7.5, 0, 0.8, 0], durum: { karSurus: [0.8, 0.6] } },
  'kar-ust': { konum: DENEME, kam: [3.4, 2.6, 4.6, 0, 1.2, 0], durum: { kar: 0.8, karSurus: [0.7, 0.7] } },
  'kar-arka': { konum: DENEME, kam: [-3.2, 1.9, -5.0, 0, 1.1, -0.4], durum: { kar: 0.8, karSurus: [0.9, 0.9] } },
  'camurlu': { konum: DENEME, kam: [3.6, 1.5, 5.2, 0, 0.85, 0.1], durum: { kir: 0.9, toz: 0.1 } },
  'surus': { konum: DENEME, sur: 3500, takip: true },
  'takip-duran': { konum: DENEME, takip: true },
  'takip-hizli': { konum: DENEME, sur: 9000, takip: true },
  'surus-yan': { konum: DENEME, sur: 3500, kam: [5.5, 1.3, -1.5, 0, 0.9, 0.5] },
  'toz-yan': { konum: DENEME, sur: 5000, kam: [7.5, 1.6, -3.5, 0, 0.8, -3] },
  'toz-arka': { konum: DENEME, sur: 5000, kam: [-3.5, 2.0, -10, 0, 0.9, 0] },
  'koy-yol': { sur: 2500, takip: true },
  'koy-on': { kam: [3.4, 1.6, 6.5, 0, 0.9, 0] },
  'asfalt': { koy: 'Dostali', kam: [-2.5, 2.6, -9, 0, 0.8, 8] },   // Dostali durağı asfalt erişim yolunda
  'asfalt-on': { koy: 'Dostali', kam: [3.2, 1.5, 7, 0, 0.9, 0] },
  'kasaba': { konum: [-4061, -3051, 0], kam: [-2.5, 3.2, -10, 0, 1.0, 10] },   // kasaba içi (başlangıç park yeri)
  'kasaba-yuksek': { konum: [-4061, -3051, 0], kam: [-6, 14, -22, 0, 1.0, 14] },
  'kabin': { konum: DENEME, kabin: true, bekle: 3500 },
  'kabin-asagi': { konum: DENEME, kabin: true, bekle: 1500, bak: [0, 150] },        // ayak boşluğu (sürücü)
  'kabin-sag-asagi': { konum: DENEME, kabin: true, bekle: 1500, bak: [170, 150] },  // yolcu ayak boşluğu
  'kabin-sol-asagi': { konum: DENEME, kabin: true, bekle: 1500, bak: [-150, 150] }, // ilk sahneyse gölgelendiriciler derlenirken dış dünya birkaç kare çizilmeyebilir: bekle
  'kabin-surus-asagi': { konum: DENEME, kabin: true, sur: 4000, bak: [0, 150] },   // sürerken ayak boşluğu
  'kabin-surus-sag': { konum: DENEME, kabin: true, sur: 4000, tut: 'KeyD', bak: [170, 150] },
  'kabin-surus-sol': { konum: DENEME, kabin: true, sur: 4000, tut: 'KeyA', bak: [-150, 150] },
  // orman (av sahası, Yiğityatağı; saha "Ava çık" ile kurulur: av: true): çamlar, orman yolu
  'orman': { av: true, konum: [10735, 11290, 0.6], takip: true, bekle: 5000 },
  'orman-yan': { av: true, konum: [10735, 11290, 0.6], kam: [6.5, 1.5, 1.0, 0, 1.1, 0], bekle: 1500 },
  'orman-agac': { av: true, konum: [10735, 11290, 0.6], kam: [-3.5, 1.7, -7, 0, 3.5, 12], bekle: 1500 },
  'orman-genis': { av: true, konum: [10735, 11290, 0.6], kam: [-8, 5, -16, 0, 2.5, 10], bekle: 1500 },
  'orman-ic': { av: true, konum: [12025, 11130, 0.3], takip: true, bekle: 5000 },          // orman içi (eğimli, ağaçlı)
  'orman-ic-yan': { av: true, konum: [12025, 11130, 0.3], kam: [6.5, 1.6, -2.0, 0, 1.2, 1.5], bekle: 1500 },
  'orman-ic2': { av: true, konum: [11265, 11320, 1.2], kam: [-3.0, 2.2, -8.5, 0, 1.6, 6], bekle: 5000 },
  'orman-dal': { av: true, konum: [10735, 11290, 0.6], kam: [-9, 2.4, 13, -14, 5.5, 25], bekle: 1500 }, // açıklığın kenarındaki çam, yakından
  'orman-yol': { av: true, konum: [10617.7, 11112.6, -0.33], kam: [-4.6, 3.1, -6.8, 0.3, 0.9, 2.0], bekle: 5000 },  // orman içi toprak yol (2157 m), örnekteki kadraj
  'orman-yol-takip': { av: true, konum: [10617.7, 11112.6, -0.33], takip: true, bekle: 1500 },
  'orman-yol-surus': { av: true, konum: [10617.7, 11112.6, -0.33], sur: 3500, kam: [-4.6, 3.1, -6.8, 0.3, 0.9, 2.0] },
  'orman-yol2': { av: true, konum: [10591.5, 12355.0, 1.05], kam: [-4.6, 3.1, -6.8, 0.3, 0.9, 2.0], bekle: 5000 },
  // yol kenarındaki kar yığınına çıkmış araç (yığın yalnız görüntü: araç içine gömülmüş görünmemeli)
  'set-a': { av: true, konum: [10592.9, 12352.6, 0.85], kam: [3.6, 1.7, -6.5, 0, 0.8, 1.0], bekle: 2500 },
  'set-b': { av: true, konum: [10590.1, 12357.4, 1.25], kam: [-3.6, 1.7, -6.5, 0, 0.8, 1.0], bekle: 2500 },
  'genis': { konum: DENEME, kam: [-9, 4.5, -16, 0, 1.5, 6] },
  'gece-arka': { konum: DENEME, takip: true },                                   // gece: MEVSIM= HAVA=kar SAAT=22
  'gece-on': { konum: DENEME, kam: [3.6, 1.6, 7.5, 0, 0.9, 0.5] },
  'gece-led': { konum: DENEME, takip: true, tus: 'KeyN' },
  'gece-led-yan': { konum: DENEME, kam: [8, 2.4, 2, 0, 0.6, 8], tus: 'KeyN' },
  'gece-koy': { takip: true, tus: 'KeyN' },
  'gok': { konum: DENEME, kam: [-4, 1.4, -9, 0, 4.2, 6] },
  'agac': { agac: true, kam: [-3.5, 2.0, -8, 0, 4.0, 14] },
  'agac-uzak': { agac: true, kam: [-12, 9, -45, 0, 4, 20] },
  'gok-dag': { konum: [-5876, -16974, 1.72], kam: [-3.5, 1.6, -8, 0, 3.0, 6] }, // Ağrı Dağı'na doğru (zirve 20,7 km)
};

const istenen = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const liste = (istenen.length ? istenen : Object.keys(SAHNELER)).filter((a) => SAHNELER[a] || console.log('bilinmeyen sahne:', a));
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const mobil = /mobil/.test(EK);
  const s = await tarayici.newPage({ viewport: mobil ? { width: 915, height: 412 } : { width: 1280, height: 720 } });
  s.on('pageerror', (e) => { hata++; console.log('pageerror:', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { hata++; console.log('console:', m.text().slice(0, 300)); } });
  const t0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?${MEVSIM ? 'mevsim=' + MEVSIM + '&' : ''}saat=${SAAT}${HAVA ? '&hava=' + HAVA : ''}${EK ? '&' + EK.replace(/^\?/, '') : ''}`);
  await s.waitForFunction(() => window.__oyun && window.__arazi, null, { timeout: 180000 });
  await bekle(800);
  const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await b.count()) await b.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter')); else await s.keyboard.press('Enter');
  await bekle(1000);
  await s.evaluate(() => window.__oyun.koyYukle?.());
  const koy = await s.evaluate((ad) => window.__oyun.koyGit(ad, 'arazi'), KOY);
  await bekle(3500);
  console.log(`yüklendi ${((Date.now() - t0) / 1000).toFixed(1)} sn · köy ${KOY} ${koy ? `(${koy.x.toFixed(0)}, ${koy.z.toFixed(0)})` : 'YOK'}`);
  if (liste.some((ad) => SAHNELER[ad].av)) { // av sahası ilk "Ava çık"ta kurulur; sonra 4x4'e (arazi kipine) dönülür
    await s.evaluate(() => window.__avaCik());
    await bekle(6000);
    await s.evaluate((ad) => window.__oyun.koyGit(ad, 'arazi'), KOY);
    await bekle(2500);
    console.log('av sahası kuruldu:', await s.evaluate(() => `${window.__av?.agacSayisi} ağaç, ${window.__av?.caliSayisi} çalı`));
  }
  await s.evaluate(() => { window.__takip = window.__arazi.kamera; });
  if (!process.env.HUD) await s.addStyleTag({ content: '.panel, #harita, #sagDugmeler, #etiket, #telefon, #dokunmatik, #etkilesim, #olcum { visibility: hidden !important; }' });

  for (const ad of liste) {
    const S = SAHNELER[ad];
    await s.evaluate(({ S, koy }) => {
      const a = window.__arazi;
      a.kirAyarla(S.durum?.kir ?? 0, S.durum?.toz ?? 0);
      a.karAyarla(S.durum?.kar ?? 0);
      let k = S.konum ?? [koy.x, koy.z, koy.yon ?? a.surus.yon];
      if (S.koy) { const p = window.__oyun.koyGit(S.koy, 'arazi'); if (p) k = [p.x, p.z, p.yon ?? 0]; }
      if (S.agac) { // en yakın söğüde (yoksa herhangi bir kartlı ağaca) 16 m kala, ona dönük
        let en = null, enD = 1e9;
        window.__arazi.model.grup.parent.traverse((o) => {
          if (o.name !== 'koy_agac_kart') return;
          const m = new o.instanceMatrix.constructor(new Float32Array(16), 16), e = o.instanceMatrix.array, ek = o.geometry.attributes.aHucre.array; // söğüdün hücresi (agac-bicim.js UZAK)
          for (let i = 0; i < o.count; i++) { const x = e[i * 16 + 12], z = e[i * 16 + 14], d = Math.hypot(x - koy.x, z - koy.z) + (ek[i * 4] >= 0.25 && ek[i * 4 + 1] === 0.25 ? 0 : 400); if (d < enD) { enD = d; en = [x, z]; } }
        });
        window.__agacSay = [en, enD];
        if (en) { const dx = en[0] - koy.x, dz = en[1] - koy.z, L = Math.hypot(dx, dz) || 1; k = [en[0] + (dx / L) * 20, en[1] + (dz / L) * 20, Math.atan2(-dx, -dz)]; } // ağacın köy dışı yanından, köye doğru
      }
      a.konumla(k[0], k[1], k[2]);
      a.kamera = window.__takip;
    }, { S, koy });
    await bekle(400);
    if (S.av) { // ışınlanınca köy yolu verisi kar katmanından sonra gelebilir (katman yolu karla örter): yol verisi gelince
      // biraz öteye gidip dönülür, katman yeniden doldurulur
      await bekle(3500);
      await s.evaluate(({ S }) => { const a = window.__arazi, k = S.konum; a.konumla(k[0] + 300, k[1] + 300, k[2]); }, { S });
      await bekle(700);
      await s.evaluate(({ S }) => { const a = window.__arazi, k = S.konum; a.konumla(k[0], k[1], k[2]); }, { S });
      await bekle(900);
    }
    if (S.kabin) for (let i = 0; i < 4; i++) { await s.keyboard.press('KeyC'); await bekle(120); } // Arka → Yakın → Geniş → Yüksek → Kabin
    if (S.tus) { await s.keyboard.press(S.tus); await bekle(300); }
    if (S.sur) { await s.keyboard.down('KeyW'); await bekle(S.sur); }
    if (S.tut) { await s.keyboard.down(S.tut); await bekle(900); }
    await s.evaluate(({ S }) => {
      const a = window.__arazi;
      if (S.durum?.karSurus) { window.__ks = S.durum.karSurus; a.model.karSurusAyarla(...S.durum.karSurus); }
      else window.__ks = null;
      if (S.kam && !S.takip) {
        const [dx, dy, dz, bx, by, bz] = S.kam;
        a.kamera = (c) => {
          if (window.__ks) a.model.karSurusAyarla(...window.__ks);
          a.model.icGorunum(false);
          const g = a.model.grup; g.updateMatrixWorld();
          const p = g.localToWorld(c.kamera.position.set(dx, dy, dz));
          const h = g.localToWorld(new p.constructor(bx, by, bz));
          c.kamera.position.copy(p); c.kamera.lookAt(h);
        };
      }
    }, { S });
    if (S.bak) { // fareyle bakış (basılı tutulur: bırakınca kamera öne döner)
      await s.mouse.move(640, 300); await s.mouse.down();
      for (let i = 1; i <= 12; i++) { await s.mouse.move(640 + (S.bak[0] * i) / 12, 300 + (S.bak[1] * i) / 12); await bekle(20); }
    }
    await bekle(S.sur ? 250 : S.bekle ?? 900);
    await s.screenshot({ path: path.join(CIKTI, `${ON}-${ad}.png`) });
    if (S.bak) await s.mouse.up();
    if (S.tut) await s.keyboard.up(S.tut);
    if (S.sur) { await s.keyboard.up('KeyW'); await s.keyboard.down('KeyS'); await bekle(1500); await s.keyboard.up('KeyS'); }
    if (S.kabin) await s.keyboard.press('KeyC');
    if (S.tus) { await s.keyboard.press(S.tus); await bekle(150); }
    const olcum = await s.evaluate(() => `${document.getElementById('olcum')?.textContent ?? ''} · ${window.__cizimRaporu?.().split(' · ').filter((p) => /kesif|arazi/.test(p)).join(' · ') ?? ''}`);
    console.log(`${ad.padEnd(12)} ${olcum}`);
  }
  await tarayici.close();
} catch (e) {
  console.log('HATA', e.message); hata++;
} finally {
  sunucu.kill();
}
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
