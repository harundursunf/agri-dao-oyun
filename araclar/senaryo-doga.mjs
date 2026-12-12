// Senaryo 2, 3, 4 (Görev Y): Balon (bin/yüksel/in), At/Katır/Eşek (bin/dörtnala/in), Kayak & Slalom.
import { senaryoCalistir } from './senaryo-ortak.mjs';

await senaryoCalistir('doga', { port: 8097 }, async ({ sayfa, ac, adim, tusBas, bekle }) => {
  await ac();

  // (2) BALON: H → Balon Alanı → F bin → Space yüksel → S in → F çık
  await adim('Balon: H → bin (F) → yüksel (Space) → in (S)', async () => {
    await sayfa.keyboard.press('KeyH');
    await sayfa.waitForSelector('#haritaModal[style*="flex"]', { timeout: 8000 });
    await sayfa.locator('#haritaListe .durakBtn', { hasText: 'Balon Alanı' }).click();
    await bekle(600);
    await sayfa.evaluate(() => window.__oyun.testGit(-2400 + 2, -2200 + 2, 'yaya'));
    await bekle(300);
    const ip = await sayfa.evaluate(() => window.__oyun.etkilesim);
    if (!/Balon/.test(ip)) throw new Error(`balon ipucu yok: "${ip}"`);
    await sayfa.keyboard.press('KeyF');
    await bekle(250);
    const y0 = (await sayfa.evaluate(() => window.__oyun)).y;
    await tusBas('Space', 3200);
    const yTepe = (await sayfa.evaluate(() => window.__oyun)).y;
    if (yTepe < y0 + 5) throw new Error(`balon yükselmedi (${y0} → ${yTepe})`);
    await tusBas('KeyS', 3500);
    await bekle(600);
    const ySon = (await sayfa.evaluate(() => window.__oyun)).y;
    if (ySon >= yTepe) throw new Error(`balon alçalmadı (${yTepe} → ${ySon})`);
    return `y: ${y0.toFixed(1)} → ${yTepe.toFixed(1)} → ${ySon.toFixed(1)} m`;
  });

  // (3) AT / KATIR / EŞEK: H → Eli → bin (F) → dörtnala (Shift+W) → in (F)
  await adim('At: H → Eli → bin (F) → dörtnala → in (F)', async () => {
    await sayfa.keyboard.press('KeyH');
    await sayfa.waitForSelector('#haritaModal[style*="flex"]', { timeout: 8000 });
    await sayfa.locator('#haritaListe .durakBtn', { hasText: 'Eli Köyü' }).click();
    await bekle(500);
    await sayfa.evaluate(() => window.__oyun.testGit(11183 + 5.5, -11810 + 6.5, 'yaya'));
    await bekle(250);
    const ip = await sayfa.evaluate(() => window.__oyun.etkilesim);
    if (!/Ata|Katıra|Eşeğe/.test(ip)) throw new Error(`binek ipucu yok: "${ip}"`);
    await sayfa.keyboard.press('KeyF');
    await bekle(250);
    if ((await sayfa.evaluate(() => window.__oyun.kip)) !== 'binek') throw new Error('binek kipine geçmedi');
    await sayfa.keyboard.down('ShiftLeft');
    await tusBas('KeyW', 2200);
    await sayfa.keyboard.up('ShiftLeft');
    const hiz = (await sayfa.evaluate(() => window.__oyun)).hiz;
    if (hiz < 18) throw new Error(`dörtnala hızı düşük (${hiz.toFixed(1)} km/sa)`);
    await sayfa.keyboard.press('KeyF');
    await bekle(250);
    if ((await sayfa.evaluate(() => window.__oyun.kip)) !== 'yaya') throw new Error('binekten inmedi');
    return `dörtnala=${hiz.toFixed(1)} km/sa · indi=yaya`;
  });

  // (4) KAYAK & SLALOM: Telefon → Görev → Kayak Slalom → kay & kapı kontrolü
  await adim('Kayak Slalom: başlat → kay (W) → hız & kapı', async () => {
    await sayfa.keyboard.press('KeyT');
    await sayfa.click('#telSekmeler button[data-sekme="gorev"]');
    await sayfa.click('[data-gor="slalom"]');
    await bekle(500);
    const o0 = await sayfa.evaluate(() => window.__oyun);
    if (o0.kip !== 'kayak') throw new Error(`kayak kipine geçmedi (${o0.kip})`);
    await tusBas('KeyW', 3200);
    const o1 = await sayfa.evaluate(() => window.__oyun);
    if (o1.hiz < 15) throw new Error(`kayak hızlanmadı (${o1.hiz.toFixed(1)} km/sa)`);
    return `hız=${o1.hiz.toFixed(1)} km/sa · kapı=${o1.gorev?.idx ?? 0}/10`;
  });
});
