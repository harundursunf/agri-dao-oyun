// Kodla üretilen at, katır ve eşek sesleri (WebAudio, harici ses dosyası yok):
// kişneme, burun çekme (horlama), eşek anırması, yürüyüş/tırıs/dörtnala ritminde toprak/taş nal sesleri,
// eyer gıcırtısı, tımar fırçası ve yem/su sesi. Uzaklığa göre kısılır; ses.sessiz durumuna uyar.

export function hayvanSesiKur(anaSes = null) {
  let ctx = null;
  let gurultuTampon = null;

  function ac() {
    if (anaSes?.sessiz) return null;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!gurultuTampon && ctx) {
      const len = Math.floor(ctx.sampleRate * 0.6);
      gurultuTampon = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = gurultuTampon.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  // Uzaklık sönümü (0 m → 1.0, 20 m → 0.45, > 85 m → 0)
  function kazanc(mesafe = 0, taban = 0.28) {
    if (mesafe > 85) return 0;
    return taban / (1 + (mesafe * mesafe) / 260);
  }

  // 1) At kişnemesi (vibratolu yüksekten alçağa formant kayması + nefes)
  function kisneme(mesafe = 0) {
    const vol = kazanc(mesafe, 0.20);
    if (vol < 0.004) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(1260, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.42);
    osc.frequency.exponentialRampToValueAtTime(460, t + 0.88);

    // Hızlı kişneme titremesi (vibrato ~10 Hz)
    const lfo = c.createOscillator();
    const lfoG = c.createGain();
    lfo.frequency.setValueAtTime(10.5, t);
    lfoG.gain.setValueAtTime(55, t);
    lfo.connect(lfoG).connect(osc.frequency);

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, t);
    bp.frequency.exponentialRampToValueAtTime(780, t + 0.85);
    bp.Q.value = 3.2;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.setValueAtTime(vol * 0.85, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.92);

    osc.connect(bp).connect(g).connect(c.destination);
    osc.start(t); lfo.start(t);
    osc.stop(t + 0.95); lfo.stop(t + 0.95);
  }

  // 2) At burun çekme / horlama (kısa titreşimli hava üflemesi)
  function horlama(mesafe = 0) {
    const vol = kazanc(mesafe, 0.18);
    if (vol < 0.004) return;
    const c = ac();
    if (!c || !gurultuTampon) return;
    const t = c.currentTime;

    const src = c.createBufferSource();
    src.buffer = gurultuTampon;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, t);
    bp.Q.value = 1.8;

    const am = c.createOscillator();
    const amG = c.createGain();
    am.frequency.setValueAtTime(18, t);
    amG.gain.value = vol * 0.45;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol * 0.85, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    am.connect(amG).connect(g.gain);

    src.connect(bp).connect(g).connect(c.destination);
    src.start(t); am.start(t);
    src.stop(t + 0.40); am.stop(t + 0.40);
  }

  // 3) Eşek anırması ("A-İİİ / A-OOO" ikili nefes döngüsü)
  function anirma(mesafe = 0) {
    const vol = kazanc(mesafe, 0.19);
    if (vol < 0.004) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime;

    for (let k = 0; k < 2; k++) {
      const t = t0 + k * 0.62;
      // İnce "İİİ" nefes çekişi
      const o1 = c.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(520, t);
      o1.frequency.exponentialRampToValueAtTime(760, t + 0.22);
      const f1 = c.createBiquadFilter();
      f1.type = 'bandpass'; f1.frequency.value = 1150; f1.Q.value = 3.5;
      const g1 = c.createGain();
      g1.gain.setValueAtTime(0.001, t);
      g1.gain.linearRampToValueAtTime(vol * 0.8, t + 0.04);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o1.connect(f1).connect(g1).connect(c.destination);
      o1.start(t); o1.stop(t + 0.26);

      // Kalın "OOO" verişi
      const o2 = c.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(340, t + 0.26);
      o2.frequency.exponentialRampToValueAtTime(220, t + 0.56);
      const f2 = c.createBiquadFilter();
      f2.type = 'bandpass'; f2.frequency.value = 540; f2.Q.value = 2.6;
      const g2 = c.createGain();
      g2.gain.setValueAtTime(0.001, t + 0.26);
      g2.gain.linearRampToValueAtTime(vol, t + 0.30);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      o2.connect(f2).connect(g2).connect(c.destination);
      o2.start(t + 0.26); o2.stop(t + 0.59);
    }
  }

  // 4) Nal sesi: yürüyüş / tırıs / dörtnala ritminde, toprak ve taş için ayrı tını!
  function tekNal(c, t, vol, tas) {
    if (!gurultuTampon) return;
    const src = c.createBufferSource();
    src.buffer = gurultuTampon;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(tas ? 1150 + Math.random() * 350 : 180 + Math.random() * 70, t);
    bp.Q.value = tas ? 3.8 : 1.1;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + (tas ? 0.055 : 0.085));
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t, Math.random() * 0.2, 0.1);

    // Taş/kaya/asfaltta metal nal tıklaması
    if (tas) {
      const cl = c.createOscillator();
      cl.type = 'triangle';
      cl.frequency.setValueAtTime(620 + Math.random() * 180, t);
      cl.frequency.exponentialRampToValueAtTime(260, t + 0.04);
      const cg = c.createGain();
      cg.gain.setValueAtTime(vol * 0.42, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      cl.connect(cg).connect(c.destination);
      cl.start(t); cl.stop(t + 0.045);
    }
  }

  function nalSesi(yuruyus = 'yuru', zeminTur = 'toprak', mesafe = 0) {
    const tas = zeminTur === 'tas' || zeminTur === 'kaya' || zeminTur === 'asfalt';
    const taban = yuruyus === 'dortnala' ? 0.22 : yuruyus === 'tiris' ? 0.16 : 0.11;
    const vol = kazanc(mesafe, taban);
    if (vol < 0.004) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;

    if (yuruyus === 'dortnala') {
      // 3 vuruşlu dörtnala kadansı (ta-da-DUM)
      tekNal(c, t, vol * 0.72, tas);
      tekNal(c, t + 0.075, vol * 0.88, tas);
      tekNal(c, t + 0.145, vol * 1.05, tas);
    } else if (yuruyus === 'tiris') {
      // İkili tırıs (tık-tık)
      tekNal(c, t, vol * 0.9, tas);
      tekNal(c, t + 0.06, vol * 0.75, tas);
    } else {
      tekNal(c, t, vol, tas);
    }
  }

  // 5) Deri eyer gıcırtısı
  function eyerGicirtisi(mesafe = 0) {
    const vol = kazanc(mesafe, 0.08);
    if (vol < 0.003) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(290, t);
    o.frequency.linearRampToValueAtTime(420, t + 0.08);
    o.frequency.linearRampToValueAtTime(260, t + 0.17);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 640; bp.Q.value = 5.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(bp).connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.19);
  }

  // 6) Tımar fırçalama ve yem/su sesi
  function timarSesi() {
    const c = ac();
    if (!c || !gurultuTampon) return;
    const t = c.currentTime;
    for (let i = 0; i < 3; i++) {
      const s = c.createBufferSource(); s.buffer = gurultuTampon;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1600; bp.Q.value = 1.4;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.16);
      g.gain.linearRampToValueAtTime(0.07, t + i * 0.16 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.16 + 0.14);
      s.connect(bp).connect(g).connect(c.destination);
      s.start(t + i * 0.16, 0, 0.15);
    }
  }

  function yemeSesi() {
    const c = ac();
    if (!c || !gurultuTampon) return;
    const t = c.currentTime;
    for (let i = 0; i < 4; i++) {
      const s = c.createBufferSource(); s.buffer = gurultuTampon;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 720 + i * 90; bp.Q.value = 2.0;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.14);
      g.gain.linearRampToValueAtTime(0.08, t + i * 0.14 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.11);
      s.connect(bp).connect(g).connect(c.destination);
      s.start(t + i * 0.14, Math.random() * 0.2, 0.12);
    }
  }

  return { kisneme, horlama, anirma, nalSesi, eyerGicirtisi, timarSesi, yemeSesi };
}
