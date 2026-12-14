// Kodla üretilen at, katır, eşek ve köy hayvanları sesleri (WebAudio, harici ses dosyası yok):
// kişneme, burun çekme (horlama), eşek anırması, yürüyüş/tırıs/dörtnala ritminde toprak/taş nal sesleri,
// eyer gıcırtısı, tımar fırçası, yem/su sesi; köy hayatı için koyun meleme, Kangal havlama,
// sabah horoz ötüşü, inek böğürme, tavuk gıdaklama ve koyun çanı. Uzaklığa göre kısılır; ses.sessiz durumuna uyar.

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

  // Uzaklık sönümü (0 m → taban, 20 m → ~0.4×, > maxMesafe → 0)
  function kazanc(mesafe = 0, taban = 0.28, maxMesafe = 85) {
    if (mesafe > maxMesafe) return 0;
    const payda = maxMesafe > 90 ? 420 : 260;
    return taban / (1 + (mesafe * mesafe) / payda);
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

  // 7) Koyun melemesi ("Meee-eee" — genizsi formant + hızlı 15 Hz titreşim)
  function koyunMeleme(mesafe = 0) {
    const vol = kazanc(mesafe, 0.16, 100);
    if (vol < 0.003) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const kuzu = Math.random() < 0.25;
    const f0 = (kuzu ? 460 : 300) + Math.random() * 65;
    const sure = 0.52 + Math.random() * 0.28;

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0 * 0.94, t);
    osc.frequency.linearRampToValueAtTime(f0 * 1.06, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.86, t + sure);

    const vib = c.createOscillator();
    const vibG = c.createGain();
    vib.frequency.setValueAtTime(14 + Math.random() * 4, t);
    vibG.gain.setValueAtTime(kuzu ? 36 : 26, t);
    vib.connect(vibG).connect(osc.frequency);

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(kuzu ? 1350 : 940, t);
    bp.Q.value = 2.8;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol * 0.85, t + sure * 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, t + sure);

    osc.connect(bp).connect(g).connect(c.destination);
    osc.start(t); vib.start(t);
    osc.stop(t + sure + 0.03); vib.stop(t + sure + 0.03);
  }

  // 8) Kangal çoban köpeği havlaması (kalın, tok 1–2 "HAV!")
  function kopekHavlama(mesafe = 0) {
    const vol = kazanc(mesafe, 0.22, 115);
    if (vol < 0.003) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime;
    const tekrar = Math.random() < 0.65 ? 2 : 1;

    for (let k = 0; k < tekrar; k++) {
      const t = t0 + k * (0.24 + Math.random() * 0.06);
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      const fBas = 230 + Math.random() * 45;
      osc.frequency.setValueAtTime(fBas * 1.15, t);
      osc.frequency.exponentialRampToValueAtTime(fBas * 0.54, t + 0.14);

      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(440 + Math.random() * 80, t);
      bp.Q.value = 2.1;

      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(bp).connect(g).connect(c.destination);
      osc.start(t); osc.stop(t + 0.17);

      // Boğaz hırıltısı (kısa filtreli gürültü)
      if (gurultuTampon) {
        const ns = c.createBufferSource(); ns.buffer = gurultuTampon;
        const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 620; nf.Q.value = 1.6;
        const ng = c.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(vol * 0.45, t + 0.015);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        ns.connect(nf).connect(ng).connect(c.destination);
        ns.start(t, Math.random() * 0.2, 0.13);
      }
    }
  }

  // 9) Sabah horoz ötüşü ("Ü-ürü-üüü!" 4 heceli yükselen-alçalan çağrı)
  function horozOtusu(mesafe = 0) {
    const vol = kazanc(mesafe, 0.18, 120);
    if (vol < 0.003) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(790, t + 0.14);
    osc.frequency.setValueAtTime(640, t + 0.17);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.34);
    osc.frequency.setValueAtTime(1060, t + 0.38);
    osc.frequency.exponentialRampToValueAtTime(1020, t + 0.82);
    osc.frequency.exponentialRampToValueAtTime(740, t + 1.18);

    const vib = c.createOscillator();
    const vibG = c.createGain();
    vib.frequency.setValueAtTime(19, t);
    vibG.gain.setValueAtTime(18, t);
    vib.connect(vibG).connect(osc.frequency);

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, t);
    bp.Q.value = 2.4;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol * 0.72, t + 0.05);
    g.gain.setValueAtTime(vol * 0.35, t + 0.16);
    g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.25);
    g.gain.linearRampToValueAtTime(vol, t + 0.42);
    g.gain.setValueAtTime(vol * 0.85, t + 0.85);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.22);

    osc.connect(bp).connect(g).connect(c.destination);
    osc.start(t); vib.start(t);
    osc.stop(t + 1.25); vib.stop(t + 1.25);
  }

  // 10) İnek böğürmesi ("Mööööö" — derin, sıcak formant kayması)
  function inekBogurme(mesafe = 0) {
    const vol = kazanc(mesafe, 0.17, 110);
    if (vol < 0.003) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const f0 = 118 + Math.random() * 24;
    const sure = 1.15 + Math.random() * 0.35;

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0 * 0.88, t);
    osc.frequency.linearRampToValueAtTime(f0 * 1.18, t + sure * 0.32);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.84, t + sure);

    const lp = c.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(320, t);
    lp.frequency.linearRampToValueAtTime(510, t + sure * 0.35);
    lp.frequency.exponentialRampToValueAtTime(280, t + sure);
    lp.Q.value = 2.3;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.18);
    g.gain.setValueAtTime(vol * 0.88, t + sure * 0.68);
    g.gain.exponentialRampToValueAtTime(0.001, t + sure);

    osc.connect(lp).connect(g).connect(c.destination);
    osc.start(t); osc.stop(t + sure + 0.04);
  }

  // 11) Tavuk gıdaklaması (kısa kesik "gıt-gıt-gıdak")
  function tavukGidaklama(mesafe = 0) {
    const vol = kazanc(mesafe, 0.12, 70);
    if (vol < 0.003) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime;
    const n = 3 + (Math.random() < 0.5 ? 1 : 0);

    for (let i = 0; i < n; i++) {
      const son = i === n - 1;
      const t = t0 + i * 0.115;
      const o = c.createOscillator();
      o.type = 'triangle';
      const f = (son ? 640 : 480) + Math.random() * 60;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.68, t + (son ? 0.11 : 0.055));

      const bp = c.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1120; bp.Q.value = 2.8;

      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * (son ? 1.0 : 0.72), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + (son ? 0.12 : 0.06));

      o.connect(bp).connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.13);
    }
  }

  // 12) Koyun çanı (metalik tınlama — sürü otlarken arada bir)
  function koyunCani(mesafe = 0) {
    const vol = kazanc(mesafe, 0.11, 95);
    if (vol < 0.0025) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const tabanF = 820 + Math.random() * 280;
    const oranlar = [1.0, 1.58, 2.34];

    for (let i = 0; i < oranlar.length; i++) {
      const o = c.createOscillator();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(tabanF * oranlar[i], t);
      const g = c.createGain();
      const k = vol * (i === 0 ? 0.65 : i === 1 ? 0.35 : 0.18);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(k, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (0.38 - i * 0.08));
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.42);
    }
  }

  return {
    kisneme, horlama, anirma, nalSesi, eyerGicirtisi, timarSesi, yemeSesi,
    koyunMeleme, kopekHavlama, horozOtusu, inekBogurme, tavukGidaklama, koyunCani,
  };
}
