// Senaryo 7 (Görev Y): Gece (?saat=21), Kış (?mevsim=kis), Yağmur (?hava=yagmur) ve Düşük Kalite (?kalite=dusuk).
// Her ortamda sayfa hatası, araç yer teması (havada/gömülü değil) ve sürüş FPS kontrolü yapar.
import { senaryoCalistir } from './senaryo-ortak.mjs';

await senaryoCalistir('ortam', { port: 8099 }, async ({ sayfa, ac, adim, tusBas }) => {
  for (const [ad, sorgu] of [
    ['Gece (21:00 + farlar)', 'saat=21&ao=0'],
    ['Kış (karlı)',           'mevsim=kis&ao=0'],
    ['Yağmur',                'hava=yagmur&ao=0'],
    ['Düşük kalite',          'kalite=dusuk'],
  ]) {
    await adim(ad, async () => {
      await ac(sorgu);
      await tusBas('KeyW', 1800);
      const o = await sayfa.evaluate(() => window.__oyun);
      if (o.hiz < 15) throw new Error(`araç hızlanmadı (${o.hiz.toFixed(1)} km/sa)`);
      const dy = Math.abs(o.y - o.zeminY);
      if (dy > 1.2) throw new Error(`araç zemin sapması büyük: y=${o.y} zeminY=${o.zeminY} (fark ${dy.toFixed(2)} m)`);
      return `hız=${Math.round(o.hiz)} km/sa · Δy=${dy.toFixed(2)} m`;
    });
  }
});
