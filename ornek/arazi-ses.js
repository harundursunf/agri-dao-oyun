// 4x4 kayıtlı sesleri (CC0, ornek/varlik/ses/; Gemini topladı): dizel rölanti ve yüksek devir döngüleri devire göre birbirine
// geçer (oynatma hızı devirle), çakıl döngüsü toprakta hızla, çamur vıcıklaması çamurda (patinajda sık), su sıçraması, kapı.
// Karda lastik gıcırtısı: kayıtlı kar adımı sesleri (adim_kar_1..4) taneli çalınır; hızla sıklaşır, patinajda incelir.
// Fren ve ABS (kodla: süzülmüş gürültü; karda boğuk ezilme, sert zeminde sürtünme; ABS'de 13 Hz darbe + pompa tıkırtısı),
// egzoz patlaması (kodla: gazı yüksek devirde bırakınca ve vites büyütürken bir-üç "pat").
// Kendi ses bağlamı; ana sesin sessiz ayarına uyar. Kayıtlar yüklenince (hazir) kipler/arazi.js kodla üretilen motoru susturur.
import { ses as sesDosyasi } from './varlik.js';

const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const ADLAR = ['dizel_rolanti', 'dizel_yuksek', 'cakil_teker', 'vinc_motor', 'camur_vicik_1', 'camur_vicik_2', 'camur_vicik_3', 'su_sicrama_1', 'su_sicrama_2', 'kapi_ac', 'kapi_kapa', 'vinc_halat_gerilme', 'adim_kar_1', 'adim_kar_2', 'adim_kar_3', 'adim_kar_4'];

export function araziSesKur(anaSes = null) {
  let ac = null, ana = null, hazir = false, vicikB = 0, karB = 0, gazYuksek = false, patBekle = 0;
  let gurultu = null, frenD = null;
  const sayac = { karTane: 0, patlama: 0, frenEn: 0, absSure: 0 }; // deneme (araclar/arazi-dene.mjs): sesler tetiklendi mi
  const gurultuAl = () => { // 2 sn beyaz gürültü (fren sürtünmesi, egzoz patlaması)
    if (gurultu) return gurultu;
    const n = ac.sampleRate * 2, bf = ac.createBuffer(1, n, ac.sampleRate), d = bf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (gurultu = bf);
  };
  // fren: gürültü → bant süzgeci → şiddet → ABS darbesi (13 Hz kare LFO kazancı keser) + pompa tıkırtısı (alçak tını, aynı LFO)
  const frenAl = () => {
    if (frenD) return frenD;
    const k = ac.createBufferSource(); k.buffer = gurultuAl(); k.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.9;
    const kz = ac.createGain(); kz.gain.value = 0;
    const absK = ac.createGain(); absK.gain.value = 1;
    const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 13;
    const lfoK = ac.createGain(); lfoK.gain.value = 0; lfo.connect(lfoK); lfoK.connect(absK.gain);
    k.connect(f); f.connect(kz); kz.connect(absK); absK.connect(ana);
    const tik = ac.createOscillator(); tik.type = 'triangle'; tik.frequency.value = 62;
    const tikD = ac.createGain(); tikD.gain.value = 0.5; const lfoT = ac.createGain(); lfoT.gain.value = 0.5; lfo.connect(lfoT); lfoT.connect(tikD.gain);
    const tikK = ac.createGain(); tikK.gain.value = 0; tik.connect(tikD); tikD.connect(tikK); tikK.connect(ana);
    k.start(); lfo.start(); tik.start();
    return (frenD = { f, kz, absK, lfoK, tikK });
  };
  // egzoz patlaması: n kez kısa "pat" (alçak geçiren gürültü + alçalan tını)
  function patla(g = 0.6, n = 1 + Math.floor(Math.random() * 3)) {
    if (!ac || anaSes?.sessiz) return;
    let t = ac.currentTime + 0.05;
    sayac.patlama++;
    for (let i = 0; i < n; i++) {
      const gi = g * (i ? 0.55 + Math.random() * 0.35 : 1);
      const k = ac.createBufferSource(); k.buffer = gurultuAl();
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.07);
      const kz = ac.createGain(); kz.gain.setValueAtTime(0, t); kz.gain.linearRampToValueAtTime(gi * 0.5, t + 0.003); kz.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      k.connect(f); f.connect(kz); kz.connect(ana); k.start(t, Math.random() * 1.5, 0.12);
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.09);
      const ok = ac.createGain(); ok.gain.setValueAtTime(0, t); ok.gain.linearRampToValueAtTime(gi * 0.6, t + 0.004); ok.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(ok); ok.connect(ana); o.start(t); o.stop(t + 0.14);
      t += 0.07 + Math.random() * 0.07;
    }
  }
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
    get sayac() { return sayac; },
    baslat,
    // rpm, gaz 0..1, etkin (sürülüyor mu), camur 0..1, patinaj 0..1, hiz (m/sn), toprak 0..1 (çakıllı/toprak zemin payı),
    // kar 0..1 (kara basan teker oranı), fren 0..1 (fren yapılıyor), abs (ABS devrede)
    guncelle(dt, { rpm = 800, gaz = 0, etkin = false, camur = 0, patinaj = 0, hiz = 0, toprak = 0, kar = 0, fren = 0, abs = false } = {}) {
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
      // karda lastik gıcırtısı: tekerin ezdiği kar (taneli; yavaşken tek tek gıcırtı, hızlanınca sürekli hışırtı, patinajda ince)
      if (a && kar > 0.08 && camur < 0.4 && (v > 0.25 || patinaj > 0.15)) {
        karB += dt * kar * (1.4 + v * 0.75 + patinaj * 4);
        if (karB > 1) { karB = Math.random() * 0.35; sayac.karTane++; tek(rastgele('adim_kar', 4), (0.13 + Math.min(0.25, v * 0.016)) * kar, 0.6 + Math.random() * 0.3 + patinaj * 0.25); }
      }
      // fren ve ABS
      const fr = frenAl(), frenS = a * Math.max(0, Math.min(1, fren)) * Math.min(1, v / 7), karda = kar > 0.3;
      fr.kz.gain.setTargetAtTime(frenS * (karda ? 0.34 : toprak > 0.4 ? 0.26 : 0.13), t, 0.05);
      fr.f.frequency.setTargetAtTime(karda ? 380 + v * 14 : toprak > 0.4 ? 620 + v * 22 : 1250 + v * 45, t, 0.08);
      fr.f.Q.setTargetAtTime(karda || toprak > 0.4 ? 0.6 : 1.6, t, 0.08);
      const absA = a && abs && frenS > 0.05 ? 1 : 0;
      sayac.frenEn = Math.max(sayac.frenEn, frenS); sayac.absSure += absA * dt;
      fr.lfoK.gain.setTargetAtTime(absA * 0.42, t, 0.02); fr.absK.gain.setTargetAtTime(1 - absA * 0.42, t, 0.02); fr.tikK.gain.setTargetAtTime(absA * 0.11, t, 0.03);
      // egzoz patlaması: yüksek devirde gazdan ayak çekilince
      patBekle = Math.max(0, patBekle - dt);
      if (a && gaz > 0.82 && rpm > 2500) gazYuksek = true;
      else if (gazYuksek && gaz < 0.42) { gazYuksek = false; if (a && patBekle === 0 && rpm > 2100 && Math.random() < 0.8) { patla(0.4 + r * 0.4); patBekle = 1.4; } }
    },
    patla, // (şiddet 0..1, kaç kez): vites büyütürken kipler/arazi.js çağırır
    kapi(acilma) { if (!ac) baslat(); tek(acilma ? 'kapi_ac' : 'kapi_kapa', 0.8); },
    su(g = 0.8) { tek(rastgele('su_sicrama', 2), g); },
    durdur() {
      if (!ac) return; const t = ac.currentTime;
      for (const d of Object.values(dongu)) d.g.gain.setTargetAtTime(0, t, 0.1);
      if (frenD) { frenD.kz.gain.setTargetAtTime(0, t, 0.05); frenD.tikK.gain.setTargetAtTime(0, t, 0.05); }
    },
  };
}
