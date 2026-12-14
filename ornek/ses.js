// Kodla üretilen WebAudio ses sistemi (hazır ses dosyası yok).
// Motor (devire bağlı frekans + gaza bağlı hacim/filtre), kayma/lastik sesi, kapı sesi (in/bin), hafif adım sesi.
// Tarayıcı kuralı gereği ilk kullanıcı tuşu/tıklamasından sonra başlar. M ile sessiz aç/kapa.

export function sesSistemiKur() {
  let ctx = null, ana = null;
  let motorOsc1 = null, motorOsc2 = null, motorFiltre = null, motorKazanc = null;
  let kaymaFiltre = null, kaymaKazanc = null, ruzgarFiltre = null, ruzgarKazanc = null;
  let brulorFiltre = null, brulorKazanc = null, ugultuFiltre = null, ugultuKazanc = null, gurultuBuf = null;
  let dizelOsc = null, dizelFiltre = null, dizelKazanc = null, hidroOsc = null, hidroKazanc = null;
  let sessiz = false, hazir = false;

  function baslat() {
    if (hazir) {
      if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      ana = ctx.createGain();
      ana.gain.value = sessiz ? 0 : 0.45;
      ana.connect(ctx.destination);

      // 1) Motor sentezi: iki hafif detune osilatör (testere + üçgen) → dinamik alçak geçiren filtre
      motorFiltre = ctx.createBiquadFilter();
      motorFiltre.type = 'lowpass';
      motorFiltre.frequency.value = 180;
      motorFiltre.Q.value = 2.4;

      motorKazanc = ctx.createGain();
      motorKazanc.gain.value = 0.0001;

      motorOsc1 = ctx.createOscillator();
      motorOsc1.type = 'sawtooth';
      motorOsc1.frequency.value = 46;

      motorOsc2 = ctx.createOscillator();
      motorOsc2.type = 'triangle';
      motorOsc2.frequency.value = 23.2;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.7;

      motorOsc1.connect(motorFiltre);
      motorOsc2.connect(subGain);
      subGain.connect(motorFiltre);
      motorFiltre.connect(motorKazanc);
      motorKazanc.connect(ana);
      motorOsc1.start();
      motorOsc2.start();

      // 2) Beyaz gürültü tamponu (lastik kayması ve adım sesi için)
      const len = ctx.sampleRate * 2;
      gurultuBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = gurultuBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const kaymaSrc = ctx.createBufferSource();
      kaymaSrc.buffer = gurultuBuf;
      kaymaSrc.loop = true;

      kaymaFiltre = ctx.createBiquadFilter();
      kaymaFiltre.type = 'bandpass';
      kaymaFiltre.frequency.value = 1320;
      kaymaFiltre.Q.value = 5.2;

      kaymaKazanc = ctx.createGain();
      kaymaKazanc.gain.value = 0.0001;

      kaymaSrc.connect(kaymaFiltre);
      kaymaFiltre.connect(kaymaKazanc);
      kaymaKazanc.connect(ana);
      kaymaSrc.start();

      // 3) Yüksek irtifa / zirve rüzgâr uğultusu (yumuşak bant geçiren gürültü)
      const ruzgarSrc = ctx.createBufferSource();
      ruzgarSrc.buffer = gurultuBuf;
      ruzgarSrc.loop = true;

      ruzgarFiltre = ctx.createBiquadFilter();
      ruzgarFiltre.type = 'bandpass';
      ruzgarFiltre.frequency.value = 420;
      ruzgarFiltre.Q.value = 1.6;

      ruzgarKazanc = ctx.createGain();
      ruzgarKazanc.gain.value = 0.0001;

      ruzgarSrc.connect(ruzgarFiltre);
      ruzgarFiltre.connect(ruzgarKazanc);
      ruzgarKazanc.connect(ana);
      ruzgarSrc.start();

      // 4) Balon brülör gürlemesi (alçak-orta gürül gürül gaz alevi)
      const brulorSrc = ctx.createBufferSource();
      brulorSrc.buffer = gurultuBuf;
      brulorSrc.loop = true;

      brulorFiltre = ctx.createBiquadFilter();
      brulorFiltre.type = 'lowpass';
      brulorFiltre.frequency.value = 340;
      brulorFiltre.Q.value = 1.4;

      brulorKazanc = ctx.createGain();
      brulorKazanc.gain.value = 0.0001;

      brulorSrc.connect(brulorFiltre);
      brulorFiltre.connect(brulorKazanc);
      brulorKazanc.connect(ana);
      brulorSrc.start();

      // 5) Pasaj içi hafif kalabalık uğultusu (sıcak orta-alçak bant)
      const ugultuSrc = ctx.createBufferSource();
      ugultuSrc.buffer = gurultuBuf;
      ugultuSrc.loop = true;

      ugultuFiltre = ctx.createBiquadFilter();
      ugultuFiltre.type = 'bandpass';
      ugultuFiltre.frequency.value = 520;
      ugultuFiltre.Q.value = 1.1;

      ugultuKazanc = ctx.createGain();
      ugultuKazanc.gain.value = 0.0001;

      ugultuSrc.connect(ugultuFiltre);
      ugultuFiltre.connect(ugultuKazanc);
      ugultuKazanc.connect(ana);
      ugultuSrc.start();

      // 6) İş makinesi dizel motoru + hidrolik pompası
      dizelOsc = ctx.createOscillator();
      dizelOsc.type = 'sawtooth';
      dizelOsc.frequency.value = 32;
      dizelFiltre = ctx.createBiquadFilter();
      dizelFiltre.type = 'lowpass';
      dizelFiltre.frequency.value = 135;
      dizelFiltre.Q.value = 2.6;
      dizelKazanc = ctx.createGain();
      dizelKazanc.gain.value = 0.0001;
      dizelOsc.connect(dizelFiltre);
      dizelFiltre.connect(dizelKazanc);
      dizelKazanc.connect(ana);
      dizelOsc.start();

      hidroOsc = ctx.createOscillator();
      hidroOsc.type = 'sine';
      hidroOsc.frequency.value = 640;
      hidroKazanc = ctx.createGain();
      hidroKazanc.gain.value = 0.0001;
      hidroOsc.connect(hidroKazanc);
      hidroKazanc.connect(ana);
      hidroOsc.start();

      hazir = true;
    } catch {
      hazir = false;
    }
  }

  function motorGuncelle(rpm, gazOrani, etkin) {
    if (!hazir || !ctx) return;
    const t = ctx.currentTime;
    const temel = 28 + (Math.max(700, rpm) / 60) * 1.12;
    motorOsc1.frequency.setTargetAtTime(temel, t, 0.05);
    motorOsc2.frequency.setTargetAtTime(temel * 0.503, t, 0.05);
    const kesim = 150 + (rpm / 6800) * 620 + gazOrani * 280;
    motorFiltre.frequency.setTargetAtTime(kesim, t, 0.06);
    const seviye = etkin ? 0.09 + gazOrani * 0.13 + (rpm / 6800) * 0.07 : 0.0001;
    motorKazanc.gain.setTargetAtTime(seviye, t, 0.08);
  }

  function kaymaGuncelle(siddet) {
    if (!hazir || !ctx) return;
    const t = ctx.currentTime;
    const s = Math.max(0, Math.min(1, siddet));
    kaymaFiltre.frequency.setTargetAtTime(1150 + s * 420, t, 0.05);
    kaymaKazanc.gain.setTargetAtTime(s > 0.03 ? s * 0.22 : 0.0001, t, 0.05);
  }

  function kapiSesi(inis = false) {
    if (!hazir || !ctx || sessiz) return;
    const t = ctx.currentTime;
    // Mekanik tokmak + alçak tok kapanış
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(inis ? 145 : 115, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g); g.connect(ana);
    osc.start(t); osc.stop(t + 0.16);
  }

  function adimSesi(kosuyor = false) {
    if (!hazir || !ctx || sessiz || !gurultuBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = gurultuBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = kosuyor ? 520 : 380;
    const g = ctx.createGain();
    g.gain.setValueAtTime(kosuyor ? 0.08 : 0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    src.connect(flt); flt.connect(g); g.connect(ana);
    src.start(t, Math.random() * 1.5, 0.07);
  }

  function ruzgarGuncelle(rakim, ek = 0) {
    if (!hazir || !ctx || !ruzgarKazanc) return;
    const t = ctx.currentTime;
    const oran = Math.max(ek, Math.max(0, Math.min(1, (rakim - 2900) / 2100)));
    const dalga = 0.85 + 0.15 * Math.sin(t * 0.9);
    ruzgarFiltre.frequency.setTargetAtTime(280 + oran * 390 * dalga, t, 0.25);
    ruzgarKazanc.gain.setTargetAtTime(oran > 0.02 ? oran * oran * 0.26 * dalga : 0.0001, t, 0.25);
  }

  function brulorGuncelle(siddet) {
    if (!hazir || !ctx || !brulorKazanc) return;
    const t = ctx.currentTime;
    const s = Math.max(0, Math.min(1, siddet));
    const tit = 0.9 + 0.1 * Math.sin(t * 28);
    brulorFiltre.frequency.setTargetAtTime(220 + s * 320 * tit, t, 0.05);
    brulorKazanc.gain.setTargetAtTime(s > 0.02 ? s * 0.38 * tit : 0.0001, t, 0.06);
  }

  function ugultuGuncelle(etkin) {
    if (!hazir || !ctx || !ugultuKazanc) return;
    const t = ctx.currentTime;
    const dalga = 0.88 + 0.12 * Math.sin(t * 1.3);
    ugultuFiltre.frequency.setTargetAtTime(480 + 90 * Math.sin(t * 0.7), t, 0.25);
    ugultuKazanc.gain.setTargetAtTime(etkin ? 0.075 * dalga : 0.0001, t, 0.2);
  }

  function dizelGuncelle(yuk, etkin) {
    if (!hazir || !ctx || !dizelKazanc) return;
    const t = ctx.currentTime;
    const y = Math.max(0, Math.min(1, yuk));
    dizelOsc.frequency.setTargetAtTime(26 + y * 30, t, 0.08);
    dizelFiltre.frequency.setTargetAtTime(110 + y * 240, t, 0.08);
    dizelKazanc.gain.setTargetAtTime(etkin ? 0.14 + y * 0.15 : 0.0001, t, 0.1);
  }

  function hidrolikGuncelle(etkin) {
    if (!hazir || !ctx || !hidroKazanc) return;
    const t = ctx.currentTime;
    hidroOsc.frequency.setTargetAtTime(etkin ? 660 + Math.sin(t * 14) * 35 : 580, t, 0.06);
    hidroKazanc.gain.setTargetAtTime(etkin ? 0.055 : 0.0001, t, 0.06);
  }

  // 7) Kodla ortam sesleri: gündüz kuş cıvıltısı, çarşı uğultusu + uzak korna, gece cırcır böceği
  let kusBekle = 2.5, kornaBekle = 9.0, circirBekle = 1.6;
  function kusCivilti() {
    if (!hazir || !ctx || sessiz) return;
    const t = ctx.currentTime, baz = 2300 + Math.random() * 1100;
    for (let i = 0; i < 2; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      const ts = t + i * 0.14;
      o.frequency.setValueAtTime(baz, ts);
      o.frequency.exponentialRampToValueAtTime(baz * 1.42, ts + 0.055);
      o.frequency.exponentialRampToValueAtTime(baz * 0.92, ts + 0.11);
      g.gain.setValueAtTime(0.0001, ts);
      g.gain.linearRampToValueAtTime(0.022, ts + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.12);
      o.connect(g); g.connect(ana);
      o.start(ts); o.stop(ts + 0.13);
    }
  }
  function uzakKorna() {
    if (!hazir || !ctx || sessiz) return;
    const t = ctx.currentTime;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass'; flt.frequency.value = 620; flt.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.024, t + 0.03);
    g.gain.setValueAtTime(0.024, t + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    flt.connect(g); g.connect(ana);
    for (const f of [415, 520]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = f;
      o.connect(flt); o.start(t); o.stop(t + 0.36);
    }
  }
  function circirSesi() {
    if (!hazir || !ctx || sessiz) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const ts = t + i * 0.075;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 4250 + Math.random() * 180;
      g.gain.setValueAtTime(0.0001, ts);
      g.gain.linearRampToValueAtTime(0.012, ts + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.05);
      o.connect(g); g.connect(ana);
      o.start(ts); o.stop(ts + 0.055);
    }
  }
  function ortamGuncelle(dt, { saat = 15, carsida = false, pasajda = false, rakim = 1600 } = {}) {
    if (!hazir || !ctx || sessiz) return;
    if (!pasajda && ugultuKazanc) {
      const t = ctx.currentTime;
      const gunduz = saat >= 7 && saat <= 21;
      ugultuKazanc.gain.setTargetAtTime(carsida && gunduz ? 0.032 : 0.0001, t, 0.35);
    }
    if (pasajda) return;
    const gunduz = saat >= 6 && saat <= 19.2;
    const gece = saat < 5.5 || saat >= 20.0;
    if (gunduz && rakim < 3200) {
      kusBekle -= dt;
      if (kusBekle <= 0) { kusCivilti(); kusBekle = 3.5 + Math.random() * 5.5; }
    }
    if (carsida && gunduz) {
      kornaBekle -= dt;
      if (kornaBekle <= 0) { uzakKorna(); kornaBekle = 14 + Math.random() * 18; }
    }
    if (gece && rakim < 2600) {
      circirBekle -= dt;
      if (circirBekle <= 0) { circirSesi(); circirBekle = 1.4 + Math.random() * 2.2; }
    }
  }

  // 8) 4x4 arazi aracı: kalın dizel gürlemesi (ateşleme frekansında kare dalga), çakıl/toprak hışırtısı,
  //    çamur vıcıklaması (alçak gürültü + rastgele "vıcık" patlamaları) ve çamurda boşa dönen tekerin fışırtısı
  let az = null, vicikBekle = 0;
  function araziHazirla() {
    const gurultuZinciri = (tip, f, q) => {
      const src = ctx.createBufferSource(); src.buffer = gurultuBuf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = tip; flt.frequency.value = f; flt.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      src.connect(flt); flt.connect(g); g.connect(ana); src.start(0, Math.random() * 1.5);
      return { flt, g };
    };
    const osc = ctx.createOscillator(); osc.type = 'square'; osc.frequency.value = 28;
    const oFlt = ctx.createBiquadFilter(); oFlt.type = 'lowpass'; oFlt.frequency.value = 110; oFlt.Q.value = 3.2;
    const oG = ctx.createGain(); oG.gain.value = 0.0001;
    osc.connect(oFlt); oFlt.connect(oG); oG.connect(ana); osc.start();
    az = { osc, oFlt, oG, cakil: gurultuZinciri('bandpass', 2100, 0.7), camur: gurultuZinciri('lowpass', 360, 1.2), fis: gurultuZinciri('bandpass', 820, 1.4) };
  }
  function vicik(siddet) {
    if (!hazir || !ctx || sessiz) return;
    const t = ctx.currentTime, f0 = 120 + Math.random() * 110;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.35, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * siddet, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g); g.connect(ana); o.start(t); o.stop(t + 0.12);
    const src = ctx.createBufferSource(); src.buffer = gurultuBuf;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 700 + Math.random() * 500;
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.07 * siddet, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(flt); flt.connect(g2); g2.connect(ana); src.start(t, Math.random() * 1.5, 0.08);
  }
  function araziGuncelle(dt, { rpm = 850, gaz = 0, etkin = false, camur = 0, patinaj = 0, hiz = 0, toprak = 0 } = {}) {
    if (!hazir || !ctx || !gurultuBuf) return;
    if (!az) { if (!etkin) return; araziHazirla(); }
    const t = ctx.currentTime, v = Math.abs(hiz);
    az.osc.frequency.setTargetAtTime(Math.max(14, (rpm / 60) * 2 * 0.5), t, 0.05); // 4 silindir: ateşleme = devir/30 (yarısı: kalın)
    az.oFlt.frequency.setTargetAtTime(85 + gaz * 170 + (rpm / 7000) * 120, t, 0.06);
    az.oG.gain.setTargetAtTime(etkin ? 0.05 + gaz * 0.075 : 0.0001, t, 0.08);
    const cakil = etkin ? toprak * Math.min(1, v / 10) * (1 - camur) : 0;
    az.cakil.flt.frequency.setTargetAtTime(1600 + v * 45, t, 0.1);
    az.cakil.g.gain.setTargetAtTime(cakil > 0.02 ? cakil * 0.06 : 0.0001, t, 0.1);
    const cam = etkin ? camur * Math.min(1, (v + patinaj * 5) / 6) : 0;
    az.camur.g.gain.setTargetAtTime(cam > 0.02 ? cam * (0.11 + 0.05 * Math.sin(t * 9)) : 0.0001, t, 0.06);
    const fis = etkin ? patinaj * (0.35 + camur * 0.65) : 0;
    az.fis.flt.frequency.setTargetAtTime(650 + patinaj * 500, t, 0.08);
    az.fis.g.gain.setTargetAtTime(fis > 0.03 ? fis * 0.11 : 0.0001, t, 0.06);
    if (cam > 0.05) {
      vicikBekle -= dt * (0.6 + cam * (v * 0.5 + patinaj * 6));
      if (vicikBekle <= 0) { vicik(0.5 + Math.random() * 0.5 * cam); vicikBekle = 0.35 + Math.random() * 0.8; }
    }
  }
  // süspansiyon tampona vurunca: tok gümleme + kısa metal tıkırtısı
  function suspansiyonDarbe(siddet) {
    if (!hazir || !ctx || sessiz || !gurultuBuf) return;
    const t = ctx.currentTime, s = Math.max(0.1, Math.min(1, siddet));
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.18);
    g.gain.setValueAtTime(0.32 * s, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(ana); o.start(t); o.stop(t + 0.21);
    const src = ctx.createBufferSource(); src.buffer = gurultuBuf;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1500; flt.Q.value = 3;
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.08 * s, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(flt); flt.connect(g2); g2.connect(ana); src.start(t, Math.random(), 0.07);
  }

  function sessizDegistir() {
    sessiz = !sessiz;
    if (hazir && ana && ctx) ana.gain.setTargetAtTime(sessiz ? 0 : 0.45, ctx.currentTime, 0.04);
    return sessiz;
  }

  return {
    baslat,
    motorGuncelle,
    kaymaGuncelle,
    kapiSesi,
    adimSesi,
    ruzgarGuncelle,
    brulorGuncelle,
    ugultuGuncelle,
    dizelGuncelle,
    hidrolikGuncelle,
    ortamGuncelle,
    araziGuncelle,
    suspansiyonDarbe,
    sessizDegistir,
    get sessiz() { return sessiz; },
  };
}
