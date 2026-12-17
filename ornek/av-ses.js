// Av sesleri (WebAudio, kodla; dosya yok): tüfek atışı (keskin çatlama + gövde gümbürtüsü + orman ve tepe yankısı),
// sürgü açma/kapama, fişek sürme, boş tetik, isabet (uzaklığa göre ses hızıyla gecikir), ağaç/zemin isabeti, geyik alarm
// havlaması, dörtnala toynak, kar ya da kuru yaprak üstünde ayak sesi, kuş cıvıltısı (yaz) ve karga (kış), hafif orman rüzgârı.
// Ana sesin sessiz durumuna uyar (M). Kendi AudioContext'i (ses-hayvan.js gibi): ana sese dokunmaz.
export function avSesiKur(anaSes = null) {
  let c = null, ana = null, gurultu = null, yanki = null, yankiG = null, ruzgarG = null, ruzgarF = null;
  function ac() {
    if (anaSes?.sessiz) { if (ana) ana.gain.value = 0; return null; }
    if (typeof window === 'undefined') return null;
    if (!c) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { c = new AC(); } catch { return null; }
      ana = c.createGain(); ana.gain.value = 0.55; ana.connect(c.destination);
      const n = Math.floor(c.sampleRate * 2); gurultu = c.createBuffer(1, n, c.sampleRate);
      const d = gurultu.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      // orman yankısı: üstel sönen gürültü dürtüsü (2,6 sn), alçak geçiren
      const yn = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, yn, c.sampleRate);
      for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); for (let i = 0; i < yn; i++) { const t = i / yn; a[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < c.sampleRate * 0.03 ? i / (c.sampleRate * 0.03) : 1); } }
      yanki = c.createConvolver(); yanki.buffer = ir;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      yankiG = c.createGain(); yankiG.gain.value = 0.55;
      yanki.connect(lp); lp.connect(yankiG); yankiG.connect(ana);
    }
    if (c.state === 'suspended') c.resume().catch(() => {});
    ana.gain.value = 0.55;
    return c;
  }
  const kaynak = (bas = Math.random() * 1.5) => { const s = c.createBufferSource(); s.buffer = gurultu; s.loop = true; s.loopStart = 0; s.loopEnd = 2; return [s, bas]; };
  function zarf(g, t, tepe, sure, atak = 0.002) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(tepe, t + atak); g.gain.exponentialRampToValueAtTime(0.0001, t + sure); }
  function gurultuPatla(t, { tip = 'lowpass', f = 1000, f2 = null, q = 0.7, tepe = 0.5, sure = 0.1, hedef = ana, yankiyaGit = 0 }) {
    const [s, b] = kaynak(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = tip; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + sure); fl.Q.value = q;
    zarf(g, t, tepe, sure); s.connect(fl); fl.connect(g); g.connect(hedef);
    if (yankiyaGit) { const gy = c.createGain(); gy.gain.value = yankiyaGit; g.connect(gy); gy.connect(yanki); }
    s.start(t, b); s.stop(t + sure + 0.05);
  }
  function ton(t, { tip = 'sine', f = 200, f2 = null, tepe = 0.3, sure = 0.1, hedef = ana, atak = 0.003 }) {
    const o = c.createOscillator(), g = c.createGain(); o.type = tip;
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    zarf(g, t, tepe, sure, atak); o.connect(g); g.connect(hedef); o.start(t); o.stop(t + sure + 0.05);
  }
  const kazanc = (m, taban, max) => (m > max ? 0 : taban / (1 + (m * m) / (max * max * 0.08)));

  return {
    hazirla() { ac(); },
    atis() {
      if (!ac()) return; const t = c.currentTime;
      gurultuPatla(t, { tip: 'highpass', f: 2200, tepe: 0.9, sure: 0.05, yankiyaGit: 0.4 });       // namlu çatlaması
      gurultuPatla(t, { tip: 'lowpass', f: 2400, f2: 300, tepe: 1.0, sure: 0.32, yankiyaGit: 0.9 }); // patlama gövdesi
      ton(t, { f: 95, f2: 38, tepe: 0.9, sure: 0.22 });                                               // göğüse vuran gümbürtü
      for (const [gec, g, f] of [[0.42, 0.22, 900], [0.95, 0.13, 650], [1.6, 0.07, 450]]) {          // ova ve tepelerden geri dönen yankılar
        gurultuPatla(t + gec, { tip: 'lowpass', f, f2: f * 0.4, tepe: g, sure: 0.45, yankiyaGit: 0.3 });
      }
    },
    surgu(acilis = true) { // sürgü: kalkma tıkı + kayma + oturma
      if (!ac()) return; const t = c.currentTime;
      if (acilis) { gurultuPatla(t, { tip: 'bandpass', f: 3200, q: 3, tepe: 0.22, sure: 0.025 }); gurultuPatla(t + 0.07, { tip: 'bandpass', f: 1500, f2: 2200, q: 1.5, tepe: 0.12, sure: 0.12 }); }
      else { gurultuPatla(t, { tip: 'bandpass', f: 1800, f2: 1300, q: 1.5, tepe: 0.12, sure: 0.1 }); gurultuPatla(t + 0.11, { tip: 'bandpass', f: 2800, q: 3, tepe: 0.25, sure: 0.03 }); }
    },
    kovan() { if (!ac()) return; const t = c.currentTime + 0.35; for (const [d, f] of [[0, 4200], [0.09, 3600], [0.16, 3900]]) ton(t + d, { f, tepe: 0.04, sure: 0.05, tip: 'triangle' }); },
    fisek() { if (!ac()) return; const t = c.currentTime; gurultuPatla(t, { tip: 'bandpass', f: 2600, q: 2.5, tepe: 0.2, sure: 0.03 }); ton(t, { f: 1900, tepe: 0.03, sure: 0.04, tip: 'triangle' }); },
    bos() { if (!ac()) return; const t = c.currentTime; gurultuPatla(t, { tip: 'bandpass', f: 3800, q: 4, tepe: 0.2, sure: 0.02 }); },
    isabet(mesafe, tur = 'hayvan') { // et isabeti "tok"; ses ~340 m/sn ile geri gelir
      if (!ac()) return; const t = c.currentTime + Math.min(1.2, mesafe / 340), g = kazanc(mesafe, 0.5, 420);
      if (g < 0.005) return;
      if (tur === 'agac') { gurultuPatla(t, { tip: 'bandpass', f: 1200, q: 1.2, tepe: g * 0.8, sure: 0.06 }); ton(t, { f: 320, f2: 180, tepe: g * 0.4, sure: 0.07, tip: 'triangle' }); }
      else if (tur === 'zemin') gurultuPatla(t, { tip: 'lowpass', f: 900, tepe: g * 0.5, sure: 0.08 });
      else { gurultuPatla(t, { tip: 'lowpass', f: 420, tepe: g, sure: 0.09 }); ton(t, { f: 120, f2: 70, tepe: g * 0.7, sure: 0.08 }); }
    },
    geyikHavla(mesafe) { // kızıl geyik alarmı: kısa, sert "böh!" (iki kez)
      if (!ac()) return; const g = kazanc(mesafe, 0.32, 260); if (g < 0.005) return; const t = c.currentTime;
      for (const d of [0, 0.55 + Math.random() * 0.3]) {
        const o = c.createOscillator(), bp = c.createBiquadFilter(), gg = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t + d); o.frequency.exponentialRampToValueAtTime(190, t + d + 0.22);
        bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 1.6;
        zarf(gg, t + d, g, 0.26, 0.01); o.connect(bp); bp.connect(gg); gg.connect(ana);
        const gy = c.createGain(); gy.gain.value = 0.5; gg.connect(gy); gy.connect(yanki);
        o.start(t + d); o.stop(t + d + 0.3);
        gurultuPatla(t + d, { tip: 'bandpass', f: 1400, q: 1, tepe: g * 0.35, sure: 0.18 });
      }
    },
    toynak(mesafe) { if (!ac()) return; const g = kazanc(mesafe, 0.22, 90); if (g < 0.004) return; const t = c.currentTime; for (const d of [0, 0.08, 0.17]) gurultuPatla(t + d, { tip: 'lowpass', f: 260, tepe: g * (0.7 + Math.random() * 0.3), sure: 0.06 }); },
    adim(kar, kosuyor) { // kar: kıtır kıtır (geniş bant, tanecikli), yaz: hışırtı
      if (!ac()) return; const t = c.currentTime;
      if (kar) { for (let k = 0; k < 4; k++) gurultuPatla(t + k * 0.018 + Math.random() * 0.01, { tip: 'bandpass', f: 2400 + Math.random() * 1800, q: 1.4, tepe: (kosuyor ? 0.09 : 0.055) * (0.6 + Math.random() * 0.5), sure: 0.035 }); }
      else gurultuPatla(t, { tip: 'bandpass', f: 1500 + Math.random() * 900, f2: 700, q: 0.9, tepe: kosuyor ? 0.08 : 0.045, sure: 0.12 });
    },
    kus() { // ötleğen benzeri iki üç notalık cıvıltı
      if (!ac()) return; const t = c.currentTime, n = 2 + Math.floor(Math.random() * 3), f0 = 2800 + Math.random() * 1600;
      for (let i = 0; i < n; i++) ton(t + i * (0.09 + Math.random() * 0.05), { f: f0 * (1 + (Math.random() - 0.3) * 0.25), f2: f0 * (0.8 + Math.random() * 0.5), tepe: 0.025 + Math.random() * 0.02, sure: 0.07 + Math.random() * 0.05, atak: 0.01 });
    },
    karga() {
      if (!ac()) return; const t = c.currentTime, n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const d = i * (0.42 + Math.random() * 0.1), o = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t + d); o.frequency.exponentialRampToValueAtTime(480, t + d + 0.28);
        bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 2.2;
        zarf(g, t + d, 0.05, 0.3, 0.02); o.connect(bp); bp.connect(g); g.connect(ana);
        const gy = c.createGain(); gy.gain.value = 0.6; g.connect(gy); gy.connect(yanki);
        o.start(t + d); o.stop(t + d + 0.34);
      }
    },
    ortam(acik, siddet = 0.4) { // ağaçların arasında hafif rüzgâr uğultusu
      if (!acik && !ruzgarG) return;
      if (!ac()) return;
      if (!ruzgarG) {
        const [s] = kaynak(0); ruzgarF = c.createBiquadFilter(); ruzgarF.type = 'lowpass'; ruzgarF.frequency.value = 420;
        ruzgarG = c.createGain(); ruzgarG.gain.value = 0.0001; s.connect(ruzgarF); ruzgarF.connect(ruzgarG); ruzgarG.connect(ana); s.start();
      }
      const t = c.currentTime, dal = 0.75 + 0.25 * Math.sin(t * 0.37) * Math.sin(t * 0.13);
      ruzgarG.gain.setTargetAtTime(acik ? 0.02 + siddet * 0.05 * dal : 0.0001, t, 0.6);
      ruzgarF.frequency.setTargetAtTime(300 + siddet * 400 * dal, t, 0.6);
    },
  };
}
