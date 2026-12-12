// Senaryo 5 & 6 (Görev Y): Pasaj (gir, yürü, çık) + Meslek Görevleri (başlat, çay tepsisi dökülme + görev tamamlama).
import { senaryoCalistir } from './senaryo-ortak.mjs';

await senaryoCalistir('sehir', { port: 8098 }, async ({ sayfa, ac, adim, tusBas, bekle }) => {
  await ac();

  // (5) PASAJ: Çarşı Pasajı kapısına git → F gir → içeride yürü → kapıya dön → F çık
  await adim('Pasaj: gir (F) → içeride yürü → çık (F)', async () => {
    await sayfa.evaluate(() => window.__oyun.testGit(-3964.5, -2863.3, 'yaya'));
    await bekle(300);
    const ip = await sayfa.evaluate(() => window.__oyun.etkilesim);
    if (!/Pasaja gir/.test(ip)) throw new Error(`pasaj giriş ipucu yok: "${ip}"`);
    await sayfa.keyboard.press('KeyF');
    await bekle(450);
    const ic = await sayfa.evaluate(() => window.__oyun);
    if (!ic.pasaj) throw new Error('pasaja girmedi');
    const z0 = ic.z;
    await tusBas('KeyW', 1100);
    const z1 = (await sayfa.evaluate(() => window.__oyun)).z;
    if (Math.abs(z1 - z0) < 0.8) throw new Error(`pasaj içinde yürümedi (${z0} → ${z1})`);
    // Kapıya geri yürüyüp çık
    await tusBas('KeyS', 1400);
    await bekle(200);
    const cikIp = await sayfa.evaluate(() => window.__oyun.etkilesim);
    if (!/Çık/.test(cikIp)) throw new Error(`pasaj çıkış ipucu yok: "${cikIp}"`);
    await sayfa.keyboard.press('KeyF');
    await bekle(350);
    if ((await sayfa.evaluate(() => window.__oyun)).pasaj) throw new Error('pasajdan çıkmadı');
    return `içerde yürüme=${Math.abs(z1 - z0).toFixed(1)} m · temiz çıkış`;
  });

  // (6) MESLEK GÖREVLERİ: Çay Ocağı servisinde koşunca dökülme → tazele → 3 teslimatla bitir → ₺!
  await adim('Görev: Çay Ocağı (dökülme + 3 teslimat → ₺)', async () => {
    const paraOnce = await sayfa.evaluate(() => window.__oyun.para);
    await sayfa.keyboard.press('KeyT');
    await sayfa.click('#telSekmeler button[data-sekme="gorev"]');
    await sayfa.click('[data-gor="cay"]');
    await bekle(350);
    const g0 = (await sayfa.evaluate(() => window.__oyun)).gorev;
    if (g0?.id !== 'cay') throw new Error('çay görevi başlamadı');
    // Shift+W ile koş → çay dökülmeli!
    await sayfa.keyboard.down('ShiftLeft');
    await tusBas('KeyW', 1200);
    await sayfa.keyboard.up('ShiftLeft');
    const g1 = (await sayfa.evaluate(() => window.__oyun)).gorev;
    if (!g1?.dokuldu) throw new Error('koşunca çay dökülmedi');
    // Çay ocağına dönüp tazele, sonra 3 dükkâna yürüyerek teslim et
    await sayfa.evaluate(() => window.__oyun.testGit(-3930, -2840, 'yaya'));
    await bekle(300);
    for (let i = 0; i < 3; i++) {
      await sayfa.evaluate(() => {
        const h = window.__oyun.gorev?.hedef;
        if (h) window.__oyun.testGit(h.x, h.z, 'yaya');
      });
      await bekle(250);
    }
    const son = await sayfa.evaluate(() => ({ para: window.__oyun.para, gorev: window.__oyun.gorev }));
    if (son.gorev !== null) throw new Error(`çay görevi bitmedi (${son.gorev.bilgi})`);
    if (son.para <= paraOnce) throw new Error(`çay görevi ödülü gelmedi (${son.para})`);
    return `dökülme=evet · tamamlandı (+${son.para - paraOnce} ₺)`;
  });

  for (const [id, ad] of [['taksi', 'Taksi Şoförü'], ['rehber', 'Turist Rehberi'], ['ekmek', 'Sabah Ekmeği'], ['balonTur', 'Balon Turist Turu'], ['zirveGorev', 'Zirve Görevi']]) {
    await adim(`Görev başlat: ${ad}`, async () => {
      await sayfa.keyboard.press('KeyT');
      await sayfa.click('#telSekmeler button[data-sekme="gorev"]');
      const sabahBtn = sayfa.locator('[data-gor-sabah]');
      if (id === 'ekmek' && (await sabahBtn.count())) await sabahBtn.click();
      else await sayfa.click(`[data-gor="${id}"]`);
      await bekle(450);
      const o = await sayfa.evaluate(() => window.__oyun);
      if (o.gorev?.id !== id) throw new Error(`${id} başlamadı (aktif=${o.gorev?.id})`);
      return `asama=${o.gorev.asama}`;
    });
  }
});
