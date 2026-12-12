// Senaryo 1 (Görev Y): Şantiye tam iş akışı — H → Şantiye, kepçeye bin, kaz, kamyona dök,
// kamyona geç, döküm alanına sür, damperi kaldır (B), ₺ kazan; dozerle bıçak indir (G) ve toprak it.
import { senaryoCalistir } from './senaryo-ortak.mjs';

await senaryoCalistir('santiye', { port: 8096 }, async ({ sayfa, ac, adim, tusBas, bekle }) => {
  await ac();

  await adim('H haritası → Şantiye ışınlan', async () => {
    await sayfa.keyboard.press('KeyH');
    await sayfa.waitForSelector('#haritaModal[style*="flex"]', { timeout: 8000 });
    await sayfa.locator('#haritaListe .durakBtn', { hasText: 'Şantiye' }).click();
    await bekle(600);
    const o = await sayfa.evaluate(() => window.__oyun);
    if (!o.santiye) throw new Error('santiye alt sistemi kurulmadı');
    return `konum=(${o.x},${o.z})`;
  });

  await adim('Kepçeye bin (F) ve yere indirip kaz', async () => {
    await sayfa.evaluate(() => {
      const m = window.__oyun.santiye.makineler.kepce;
      window.__oyun.testGit(m.x + 1.5, m.z + 1.5, 'yaya');
    });
    await bekle(250);
    const ip = await sayfa.evaluate(() => window.__oyun.etkilesim);
    if (!/Kepçe/.test(ip)) throw new Error(`kepçe ipucu yok: "${ip}"`);
    await sayfa.keyboard.press('KeyF');
    await bekle(300);
    if ((await sayfa.evaluate(() => window.__oyun.kip)) !== 'santiye') throw new Error('santiye kipine geçmedi');
    // Bomu indir (K) + armı indir/kapat (O) + kovayı kürekle (N) → kazı başlasın!
    await tusBas('KeyK', 900);
    await tusBas('KeyO', 700);
    await tusBas('KeyN', 1200);
    await bekle(250);
    const kova = await sayfa.evaluate(() => window.__oyun.santiye.kovaYuk);
    if (kova <= 0.1) throw new Error(`kepçe kazmadı (kovaYuk=${kova})`);
    return `kovaYuk=${kova} m³`;
  });

  await adim('Kabini kamyona çevirip kasaya dök', async () => {
    // Bomu biraz kaldır (I), kabini kamyon yönüne (sola J) çevir ve kova üstüne gelince M ile boşalt!
    await tusBas('KeyI', 550);
    await tusBas('KeyJ', 380);
    await tusBas('KeyM', 1200);
    let dokuldu = await sayfa.evaluate(() => window.__oyun.santiye.kamyonYuk);
    if (dokuldu <= 0.5) {
      // Kova biraz daha yana kaymalıysa kısa ince ayar
      for (const tus of ['KeyL', 'KeyJ', 'KeyJ']) {
        await tusBas(tus, 220);
        await tusBas('KeyM', 700);
        dokuldu = await sayfa.evaluate(() => window.__oyun.santiye.kamyonYuk);
        if (dokuldu > 1.5) break;
      }
    }
    if (dokuldu <= 1.0) throw new Error(`kamyon kasasına yeterli toprak dökülmedi (kamyonYuk=${dokuldu})`);
    return `kamyonYuk=${dokuldu} m³`;
  });

  await adim('Kamyona geç, döküm alanına sür, B dök → ₺', async () => {
    await sayfa.keyboard.press('KeyF'); // kepçeden in
    await bekle(250);
    const paraOnce = await sayfa.evaluate(() => window.__oyun.para);
    await sayfa.evaluate(() => {
      const m = window.__oyun.santiye.makineler.kamyon;
      window.__oyun.testGit(m.x + 1.5, m.z + 1.5, 'yaya');
    });
    await bekle(200);
    await sayfa.keyboard.press('KeyF');
    await bekle(250);
    // Döküm alanının 10 m önüne yöneltip W ile gerçek sürüş yaparak içine gir, sonra B ile boşalt!
    await sayfa.evaluate(() => {
      const d = window.__oyun.santiye.dokum;
      window.__oyun.santiye.kamyonYaklastir(d.x - 12, d.z, Math.PI / 2);
    });
    await tusBas('KeyW', 1600);
    const hizTest = await sayfa.evaluate(() => window.__oyun.hiz);
    if (hizTest < 5) throw new Error(`kamyon hızlanmadı (${hizTest})`);
    await tusBas('KeyS', 500);
    await sayfa.keyboard.press('KeyB');
    await bekle(1800);
    const son = await sayfa.evaluate(() => ({ para: window.__oyun.para, s: window.__oyun.santiye }));
    if (son.s.damper < 0.4) throw new Error(`damper kalkmadı (${son.s.damper})`);
    if (son.para <= paraOnce) throw new Error(`döküm ödülü gelmedi (para=${son.para})`);
    return `hız=${Math.round(hizTest)} km/sa · damper=${son.s.damper} · +${son.para - paraOnce} ₺`;
  });

  await adim('Dozerle bıçak indir (G) ve toprak it (W)', async () => {
    await sayfa.keyboard.press('KeyF');
    await bekle(250);
    await sayfa.evaluate(() => {
      const m = window.__oyun.santiye.makineler.dozer;
      window.__oyun.testGit(m.x + 1.8, m.z + 1.8, 'yaya');
    });
    await bekle(250);
    const ip = await sayfa.evaluate(() => window.__oyun.etkilesim);
    if (!/Dozer/.test(ip)) throw new Error(`dozer ipucu yok: "${ip}"`);
    await sayfa.keyboard.press('KeyF');
    await bekle(200);
    await tusBas('KeyG', 850);
    await tusBas('KeyW', 1600);
    const s = await sayfa.evaluate(() => window.__oyun.santiye);
    if (s.bicakYuk > 0.16) throw new Error(`dozer bıçağı inmedi (${s.bicakYuk})`);
    return `bicakYuk=${s.bicakYuk} · bicakToprak=${s.bicakToprak}`;
  });

  await adim('OBB çarpışma: kamyon → kepçe (içinden geçmez/itmez)', async () => {
    await sayfa.keyboard.press('KeyF'); // dozerden in
    await bekle(200);
    // Kamyona binip kepçeye doğru yönelt ve W ile tam gaz sür
    const kepOnce = await sayfa.evaluate(() => {
      const kp = window.__oyun.santiye.makineler.kepce;
      const km = window.__oyun.santiye.makineler.kamyon;
      const yon = Math.atan2(kp.x - (kp.x + 8), kp.z - kp.z); // -X kepçeye dönük
      window.__oyun.santiye.kamyonYaklastir(kp.x + 8, kp.z, yon);
      window.__oyun.testGit(kp.x + 8, kp.z + 2, 'yaya');
      return { x: kp.x, z: kp.z };
    });
    await bekle(200);
    await sayfa.keyboard.press('KeyF');
    await bekle(200);
    await tusBas('KeyW', 1800);
    const son = await sayfa.evaluate(() => ({
      kp: window.__oyun.santiye.makineler.kepce,
      km: window.__oyun.santiye.makineler.kamyon,
      y: window.__oyun.y,
      zy: window.__oyun.zeminY,
    }));
    const kpKayma = Math.hypot(son.kp.x - kepOnce.x, son.kp.z - kepOnce.z);
    const araMes = Math.hypot(son.km.x - son.kp.x, son.km.z - son.kp.z);
    if (kpKayma > 0.05) throw new Error(`hareketsiz kepçe itildi (${kpKayma.toFixed(2)} m)`);
    if (araMes < 4.5) throw new Error(`kamyon kepçenin içine girdi (mesafe=${araMes.toFixed(2)} m)`);
    if (son.y < son.zy - 0.15) throw new Error(`gövde toprağa gömüldü (y=${son.y} zy=${son.zy})`);
    return `mesafe=${araMes.toFixed(2)} m · kepçeKayma=${kpKayma.toFixed(2)} m · Δy=${(son.y - son.zy).toFixed(2)} m`;
  });
});
