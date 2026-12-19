// 4x4 kayıtlı sesleri (CC0, ornek/varlik/ses/; Gemini topladı): dizel rölanti ve yüksek devir döngüleri devire göre birbirine
// geçer (oynatma hızı devirle), çakıl döngüsü toprakta hızla, çamur vıcıklaması çamurda (patinajda sık), su sıçraması, kapı.
// Kendi ses bağlamı; ana sesin sessiz ayarına uyar. Kayıtlar yüklenince (hazir) kipler/arazi.js kodla üretilen motoru susturur.
import { ses as sesDosyasi } from './varlik.js';

const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const ADLAR = ['dizel_rolanti', 'dizel_yuksek', 'cakil_teker', 'vinc_motor', 'camur_vicik_1', 'camur_vicik_2', 'camur_vicik_3', 'su_sicrama_1', 'su_sicrama_2', 'kapi_ac', 'kapi_kapa', 'vinc_halat_gerilme'];

export function araziSesKur(anaSes = null) {
  let ac = null, ana = null, hazir = false, vicikB = 0;
  const b = {}, dongu = {};
  function baslat() {
    if (ac || typeof window === 'undefined') return ac;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ac = new AC(); } catch { return null; }
    ana = ac.createGain(); ana.gain.value = 0.85; ana.connect(ac.destination);
    Promise.all(ADLAR.map(async (ad) => { const x = await sesDosyasi(ac, ad); if (x) b[ad] = x; })).then(() => { hazir = !!(b.dizel_rolanti && b.dizel_yuksek); });
    return ac;
  }
  const donguAl = (ad) => {
    if (dongu[ad] || !b[ad]) return dongu[ad] ?? null;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b[ad]; s.loop = true; g.gain.value = 0;
    s.connect(g); g.connect(ana); s.start(); return (dongu[ad] = { s, g });
  };
  function tek(ad, g = 1, hiz = 1) {
    if (!ac || !b[ad] || anaSes?.sessiz) return;
    const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = b[ad]; s.playbackRate.value = hiz * (0.93 + Math.random() * 0.14); gn.gain.value = g;
    s.connect(gn); gn.connect(ana); s.start();
  }
  const rastgele = (ad, n) => `${ad}_${1 + Math.floor(Math.random() * n)}`;
  return {
    get hazir() { return hazir; },
    baslat,
    // rpm, gaz 0..1, etkin (sürülüyor mu), camur 0..1, patinaj 0..1, hiz (m/sn), toprak 0..1 (çakıllı/toprak zemin payı)
    guncelle(dt, { rpm = 800, gaz = 0, etkin = false, camur = 0, patinaj = 0, hiz = 0, toprak = 0 } = {}) {
      if (!ac) baslat(); if (!ac || !hazir) return;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const t = ac.currentTime, a = etkin && !anaSes?.sessiz ? 1 : 0, r = Math.max(0, Math.min(1, (rpm - 800) / 3200)), v = Math.abs(hiz);
      const rl = donguAl('dizel_rolanti'), yk = donguAl('dizel_yuksek');
      rl.g.gain.setTargetAtTime(a * (1 - smo(0.3, 0.75, r)) * (0.55 + gaz * 0.3), t, 0.08);
      yk.g.gain.setTargetAtTime(a * smo(0.12, 0.7, r) * (0.4 + gaz * 0.45), t, 0.08);
      rl.s.playbackRate.setTargetAtTime(0.85 + r * 0.8, t, 0.08); yk.s.playbackRate.setTargetAtTime(0.72 + r * 0.55, t, 0.08);
      const ck = donguAl('cakil_teker');
      if (ck) { ck.g.gain.setTargetAtTime(a * toprak * (1 - camur) * Math.min(1, v / 9) * 0.55, t, 0.12); ck.s.playbackRate.setTargetAtTime(0.75 + Math.min(1, v / 20) * 0.5, t, 0.12); }
      if (a && camur > 0.15 && (v > 0.4 || patinaj > 0.2)) { // çamur vıcıklaması: hız ve patinajla sıklaşır
        vicikB += dt * camur * (v * 0.5 + patinaj * 3.5);
        if (vicikB > 1) { vicikB = Math.random() * 0.3; tek(rastgele('camur_vicik', 3), 0.35 + camur * 0.45, 0.85 + Math.random() * 0.3); }
      }
    },
    kapi(acilma) { if (!ac) baslat(); tek(acilma ? 'kapi_ac' : 'kapi_kapa', 0.8); },
    su(g = 0.8) { tek(rastgele('su_sicrama', 2), g); },
    durdur() { if (!ac) return; const t = ac.currentTime; for (const d of Object.values(dongu)) d.g.gain.setTargetAtTime(0, t, 0.1); },
  };
}
