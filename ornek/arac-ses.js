// Kasaba araçlarının sesi: türe göre motor (kodla üretilen silindir döngüleri; ticari araçta CC0 dizel kaydı), lastik ve yol
// (kuru asfalt, ıslak yol, çakıl/toprak, kar, çok kısık çamur), rüzgâr, kaldırıma çıkış ve iniş, yay vuruşu, taş sıçraması.
// Kabin kamerasında dış sesler gövdenin arkasından gelir: tizler kısılır, alçak uğultu kalır, döşeme hafif tıkırdar.
// ses.js'in ses bağlamını ve ana kazancını kullanır (M tuşu ve ses düzeyi ortak); tür tanınmıyorsa ses.js'in eski sesi sürer.
import { ses as sesDosyasi } from './varlik.js';
import { sesAyarKur } from './ses-ayar.js';

// sira: bir çevrimde (720°) ateşleme anları ve güçleri; rez: egzoz tınıları [Hz, güç, sönme sn]; parlak: süzgeç [boşta, yükte] Hz
const DORT = [[0, 1], [0.25, 0.92], [0.5, 1.03], [0.75, 0.95]], ALTI = [0, 1, 2, 3, 4, 5].map((i) => [i / 6, [1, 0.94, 1.02, 0.96, 1.03, 0.93][i]]);
const V8 = [[0, 1], [0.125, 0.72], [0.25, 0.95], [0.375, 1.08], [0.5, 0.74], [0.625, 1.02], [0.75, 0.8], [0.875, 0.93]];
const MOTOR = {
  sedan:     { sira: DORT, rol: 820, max: 5600, rez: [[104, 1, 0.022], [265, 0.42, 0.012], [610, 0.16, 0.006]], sert: 1.0, parlak: [380, 2100], emme: 0.5, ses: 0.92 },
  station:   { sira: DORT, rol: 840, max: 5400, rez: [[112, 1, 0.026], [240, 0.55, 0.014], [520, 0.22, 0.007]], sert: 1.35, parlak: [420, 1900], emme: 0.85, ses: 1.0 },
  hatchback: { sira: DORT, rol: 860, max: 6300, rez: [[122, 1, 0.019], [330, 0.5, 0.010], [780, 0.2, 0.005]], sert: 1.15, parlak: [430, 2700], emme: 0.65, ses: 0.95 },
  sportif:   { sira: DORT, rol: 880, max: 6800, rez: [[96, 1, 0.024], [290, 0.62, 0.012], [900, 0.24, 0.005]], sert: 1.55, parlak: [460, 3600], emme: 0.8, ses: 1.05, turbo: 1, pat: 0.7 },
  makam:     { sira: DORT, rol: 760, max: 6400, rez: [[90, 1, 0.024], [250, 0.40, 0.012], [640, 0.13, 0.006]], sert: 0.95, parlak: [340, 2300], emme: 0.5, ses: 0.84, turbo: 0.5 },
  suv:       { sira: ALTI, rol: 720, max: 5900, rez: [[88, 1, 0.026], [230, 0.4, 0.012], [560, 0.14, 0.006]], sert: 1.0, parlak: [340, 2200], emme: 0.5, ses: 0.88, turbo: 0.35 },
  luks:      { sira: V8, rol: 640, max: 6400, rez: [[74, 1, 0.034], [168, 0.62, 0.018], [430, 0.24, 0.008]], sert: 1.6, parlak: [400, 3200], emme: 0.6, ses: 1.1, pat: 0.45 },
  buyuksuv:  { sira: V8, rol: 620, max: 6300, rez: [[66, 1, 0.038], [150, 0.66, 0.020], [390, 0.26, 0.009]], sert: 1.5, parlak: [360, 2900], emme: 0.55, ses: 1.08, turbo: 0.55, pat: 0.35 },
  spor:      { sira: ALTI, rol: 900, max: 7900, rez: [[118, 1, 0.020], [372, 0.72, 0.010], [1080, 0.34, 0.005]], sert: 1.9, parlak: [560, 5200], emme: 1.0, ses: 1.12, pat: 1 },
  pikap:     { dizel: 1.04, rol: 760, max: 4200, ses: 0.86, turbo: 0.6 },
  kamyon:    { dizel: 0.80, rol: 620, max: 2900, ses: 1.0, turbo: 0.8 }, otobus: { dizel: 0.72, rol: 580, max: 2500, ses: 0.92, turbo: 0.9 },
  kamyonet:  { dizel: 1.0, rol: 780, max: 3900, ses: 0.9, turbo: 0.3 }, panelvan: { dizel: 1.06, rol: 800, max: 4100, ses: 0.8, turbo: 0.5 }, minibus: { dizel: 0.92, rol: 740, max: 3700, ses: 0.92, turbo: 0.35 },
};
MOTOR.taksi = MOTOR.sedan;
const KATMAN = [1000, 2300, 4900], KAYIT = ['dizel_rolanti', 'dizel_yuksek', 'cakil_teker', 'adim_kar_1', 'adim_kar_2', 'adim_kar_3', 'adim_kar_4', 'camur_vicik_1', 'camur_vicik_2', 'camur_vicik_3'];
const sinir = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// rpm devrinde dikişsiz motor döngüsü: her ateşleme bir basınç darbesi + egzoz tınısı + kısa hışırtı (ateşlemeler birbirinden az farklı)
export function motorDongusu(p, rpm, hz) {
  const cevrim = 120 / rpm, adet = Math.max(6, Math.round(1.25 / cevrim)), n = Math.round(hz * cevrim * adet), d = new Float32Array(n);
  let t0 = 1234567; const rs = () => { t0 = (t0 * 1103515245 + 12345) & 0x7fffffff; return t0 / 0x7fffffff; };
  // tek ateşlemenin biçimi bir kez hesaplanır, sonra çevrime eklenir (ana iş parçacığını oyalamaz)
  const tau = 0.0016 + 0.9 / rpm, son = Math.min(n, Math.ceil(hz * 0.09)), D = new Float32Array(son);
  for (let i = 0; i < son; i++) { const t = i / hz; let v = (t / tau) * Math.exp(1 - t / tau) * 0.9 - 0.42 * (t / (tau * 3.2)) * Math.exp(1 - t / (tau * 3.2)); for (const [fr, a, sn] of p.rez) v += a * Math.exp(-t / sn) * Math.sin(2 * Math.PI * fr * t); D[i] = v; }
  for (let c = 0; c < adet; c++) for (const [f, g] of p.sira) {
    const k0 = ((Math.round(((c + f + (rs() - 0.5) * 0.006) / adet) * n) % n) + n) % n, guc = g * (0.93 + rs() * 0.14), h = Math.ceil(hz * 0.006);
    for (let i = 0, k = k0; i < son; i++) { d[k] += D[i] * guc; if (++k === n) k = 0; }
    for (let i = 0; i < h; i++) d[(k0 + i) % n] += (rs() - 0.5) * 0.55 * Math.exp(-i / hz / 0.0016) * guc;
  }
  let ort = 0, kare = 0; for (let i = 0; i < n; i++) ort += d[i]; ort /= n; for (let i = 0; i < n; i++) { d[i] -= ort; kare += d[i] * d[i]; }
  const k = 0.25 / Math.max(1e-6, Math.sqrt(kare / n)); for (let i = 0; i < n; i++) d[i] *= k;
  return d;
}
const egri = (k) => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; };

export function aracSesKur(anaSes) {
  let ac = null, hedef = null, gurultu = null, dis = null, disG = null, yol = null, motor = null, kabinP = 0, zamanK = 0;
  const kayit = {}, sayac = { kaldirim: 0, tas: 0, kar: 0, pat: 0 };
  let karB = 0, vicikB = 0, gazTepe = 0, patB = 0, tasB = 0.5, gazOnce = 0;

  function ac_() {
    const b = anaSes?.baglam; if (!b) return false;
    if (ac === b.ctx) return true;
    ac = b.ctx; hedef = b.ana; gurultu = b.gurultu;
    // dış ses yolu: kabinde alçak geçiren süzgeç kapanır
    dis = ac.createBiquadFilter(); dis.type = 'lowpass'; dis.frequency.value = 16000; dis.Q.value = 0.4; disG = ac.createGain(); disG.gain.value = 1; dis.connect(disG); disG.connect(hedef);
    const bant = (tip, f, q, cik = dis, hiz = 1) => { const s = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = gurultu; s.loop = true; s.playbackRate.value = hiz; flt.type = tip; flt.frequency.value = f; flt.Q.value = q; g.gain.value = 0; s.connect(flt); flt.connect(g); g.connect(cik); s.start(0, Math.random() * 1.8); return { f: flt, g }; };
    yol = { ugultu: bant('lowpass', 150, 0.8, dis, 0.7), hisir: bant('bandpass', 1100, 0.7, dis, 0.93), islak: bant('highpass', 2600, 0.5), kar: bant('lowpass', 420, 0.6, dis, 0.61), ruzgar: bant('bandpass', 520, 0.6, hedef, 0.81), ic: bant('lowpass', 95, 0.9, hedef, 0.5), fren: bant('bandpass', 1500, 1.4) };
    Promise.all(KAYIT.map(async (ad) => { const x = await sesDosyasi(ac, ad); if (x) kayit[ad] = x; })).catch(() => {});
    return true;
  }
  const ayarla = sesAyarKur(() => ac), ayar = (p, v, t = 0.08) => ayarla(p, v, ac.currentTime, t);
  const kaynak = (buf, cik, hiz = 1) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = hiz; g.gain.value = 0; s.connect(g); g.connect(cik); s.start(0, Math.random() * buf.duration); return { s, g }; };

  // ---- motor ----
  function motorKur(tur) {
    motorSok(); const p = MOTOR[tur], m = { tur, p, k: [], dugum: [], rpm: p.rol };
    const topla = ac.createGain(), on = ac.createGain(), kirp = ac.createWaveShaper(), parlak = ac.createBiquadFilter(), cik = ac.createGain(); topla.gain.value = 1; on.gain.value = 0.7; kirp.curve = egri(1.1 + (p.sert ?? 0.8)); kirp.oversample = '2x'; parlak.type = 'lowpass'; parlak.frequency.value = 500; parlak.Q.value = 0.6; cik.gain.value = 0;
    topla.connect(on); on.connect(kirp); kirp.connect(parlak); parlak.connect(cik); cik.connect(dis); Object.assign(m, { on, parlak, cik });
    if (p.dizel) {
      if (!kayit.dizel_rolanti || !kayit.dizel_yuksek) return false;
      m.k = [kaynak(kayit.dizel_rolanti, topla, p.dizel), kaynak(kayit.dizel_yuksek, topla, p.dizel)];
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 26; f.type = 'lowpass'; f.frequency.value = 80; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(dis); o.start(); m.alt = { o, f, g }; m.dugum.push(o);
    } else for (const r of KATMAN) { const d = motorDongusu(p, r, ac.sampleRate), b = ac.createBuffer(1, d.length, ac.sampleRate); b.copyToChannel(d, 0); m.k.push(kaynak(b, topla, p.rol / r)); }
    { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = gurultu; s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.9; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(dis); s.start(); m.emme = { f, g }; m.dugum.push(s); }
    if (p.turbo) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = 3000; g.gain.value = 0; o.connect(g); g.connect(dis); o.start(); m.turbo = { o, g, b: 0 }; m.dugum.push(o); }
    for (const k of m.k) m.dugum.push(k.s);
    motor = m; return true;
  }
  function motorSok() {
    if (!motor) return; const m = motor; motor = null; ayar(m.cik.gain, 0, 0.05); ayar(m.emme.g.gain, 0, 0.05); if (m.turbo) ayar(m.turbo.g.gain, 0, 0.05); if (m.alt) ayar(m.alt.g.gain, 0, 0.05);
    setTimeout(() => { for (const d of m.dugum) { try { d.stop(); } catch { /* durmuş */ } } try { m.cik.disconnect(); } catch { /* */ } }, 400);
  }
  function motorCal(dt, s) {
    const { p } = motor, t = ac.currentTime, gaz = sinir(s.gazOrani), oran = sinir((s.rpm - 850) / 5450);
    const hedefR = p.rol + (p.max - p.rol) * oran + (oran < 0.02 ? Math.sin(t * 2.1) * 9 + Math.sin(t * 5.3) * 5 : 0); motor.rpm += (hedefR - motor.rpm) * (1 - Math.exp(-dt / (hedefR > motor.rpm ? 0.05 : 0.10)));
    const r = motor.rpm, rn = (r - p.rol) / (p.max - p.rol), z = 0.035;
    if (p.dizel) {
      const g = sinir((rn - 0.12) / 0.55), a = g * g * (3 - 2 * g) * Math.PI / 2; ayar(motor.k[0].g.gain, Math.cos(a) * 0.95, z); ayar(motor.k[1].g.gain, Math.sin(a) * 0.95, z); ayar(motor.k[0].s.playbackRate, p.dizel * (0.92 + rn * 0.55), z); ayar(motor.k[1].s.playbackRate, p.dizel * (0.76 + rn * 0.5), z);
      ayar(motor.parlak.frequency, 850 + 1300 * rn + 3600 * gaz * (0.4 + 0.6 * rn), 0.08); ayar(motor.on.gain, 0.8 + 0.35 * gaz, z); ayar(motor.cik.gain, p.ses * (0.42 + 0.30 * gaz + 0.14 * rn), 0.06);
      const f0 = r / 30; ayar(motor.alt.o.frequency, f0, 0.04); ayar(motor.alt.f.frequency, f0 * 2.6); ayar(motor.alt.g.gain, (0.09 + 0.13 * gaz) * (1 - 0.45 * rn));
    } else {
      const lr = Math.log(r), K = KATMAN.map(Math.log); motor.k.forEach((k, i) => { let w = 0; if (lr <= K[0]) w = i === 0 ? 1 : 0; else if (lr >= K[2]) w = i === 2 ? 1 : 0; else for (let q = 0; q < 2; q++) if (lr >= K[q] && lr <= K[q + 1]) { const a = (lr - K[q]) / (K[q + 1] - K[q]) * Math.PI / 2; if (i === q) w = Math.cos(a); if (i === q + 1) w = Math.sin(a); } ayar(k.g.gain, w, 0.03); ayar(k.s.playbackRate, r / KATMAN[i], 0.015); });
      ayar(motor.on.gain, 0.5 + 0.75 * gaz * p.sert, z); ayar(motor.parlak.frequency, p.parlak[0] + (p.parlak[1] - p.parlak[0]) * Math.min(1, 0.22 * rn + 0.8 * gaz * Math.sqrt(rn + 0.06)), 0.04); ayar(motor.cik.gain, p.ses * (0.17 + 0.20 * gaz + 0.17 * rn), 0.03);
    }
    ayar(motor.emme.f.frequency, 280 + rn * 2200); ayar(motor.emme.g.gain, (p.emme ?? 0.4) * gaz * (0.010 + 0.075 * rn), 0.04);
    if (motor.turbo) { const T = motor.turbo; T.b += ((gaz > 0.5 ? gaz * Math.min(1, rn * 1.9) : 0) - T.b) * Math.min(1, dt * (gaz > 0.5 ? 2.6 : 6)); ayar(T.o.frequency, 2600 + 5200 * T.b, 0.05); ayar(T.g.gain, p.turbo * 0.011 * T.b * T.b, 0.05); if (gazOnce > 0.6 && gaz < 0.4 && T.b > 0.45) { patla('sis', T.b * p.turbo); T.b *= 0.3; } }
    // yüksek devirde gaz kesilince egzoz patlaması (spor motorlar)
    gazTepe = gaz > 0.7 && rn > 0.42 ? 1.3 : Math.max(0, gazTepe - dt); patB -= dt;
    if (p.pat && gaz < 0.15 && gazTepe > 0 && rn > 0.28 && patB <= 0) { patla('pat', p.pat * (0.4 + Math.random() * 0.6)); patB = 0.05 + Math.random() * 0.2; }
    gazOnce = gaz;
  }

  // ---- tek sesler ----
  function gurz(t, f0, f1, sure, g, cik = dis) { const o = ac.createOscillator(), k = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sure * 0.8); k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + 0.005); k.gain.exponentialRampToValueAtTime(0.0001, t + sure); o.connect(k); k.connect(cik); o.start(t); o.stop(t + sure + 0.02); }
  function hisirti(t, tip, f, q, sure, g, cik = dis) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), k = ac.createGain(); s.buffer = gurultu; b.type = tip; b.frequency.value = f; b.Q.value = q; k.gain.setValueAtTime(Math.max(0.0002, g), t); k.gain.exponentialRampToValueAtTime(0.0001, t + sure); s.connect(b); b.connect(k); k.connect(cik); s.start(t, Math.random() * 1.6, sure + 0.03); }
  function kayitCal(ad, g, hiz = 1) { if (!kayit[ad]) return; const s = ac.createBufferSource(), k = ac.createGain(); s.buffer = kayit[ad]; s.playbackRate.value = hiz; k.gain.value = g; s.connect(k); k.connect(dis); s.start(); }
  function patla(tur, g) {
    const t = ac.currentTime + 0.004;
    if (tur === 'sis') { hisirti(t, 'bandpass', 3200, 0.8, 0.22, 0.05 * g); return; }
    sayac.pat++; hisirti(t, 'bandpass', 700 + Math.random() * 1300, 1.2, 0.05 + Math.random() * 0.05, 0.24 * g); gurz(t, 110 + Math.random() * 40, 48, 0.09, 0.26 * g);
  }
  // kaldırıma çıkış / iniş: lastiğin kenara vuruşu (tok), arkasından yayın ve gövdenin alçak sesi; kabinde döşeme tıkırtısı
  function kaldirim(olay) {
    if (!ac || anaSes.sessiz) return; const t = ac.currentTime + (olay.teker ? (olay.teker & 1) * 0.012 : 0), g = sinir(olay.siddet); sayac.kaldirim++;
    if (olay.tur === 'vur') { gurz(t, 74, 33, 0.24, 0.55 * g, hedef); hisirti(t, 'bandpass', 1500, 2.4, 0.06, 0.09 * g); return; }
    const cik = olay.tur === 'cik'; gurz(t, cik ? 104 : 82, cik ? 50 : 40, cik ? 0.13 : 0.19, (cik ? 0.42 : 0.36) * g, hedef); hisirti(t, 'lowpass', cik ? 620 : 380, 0.7, cik ? 0.075 : 0.11, (cik ? 0.34 : 0.22) * g);
    if (cik) hisirti(t + 0.006, 'bandpass', 1900, 1.1, 0.03, 0.07 * g);
    if (kabinP > 0.5) for (let i = 0; i < 2 + 3 * g; i++) hisirti(t + 0.03 + Math.random() * 0.14, 'bandpass', 2200 + Math.random() * 2600, 5, 0.014, 0.035 * g, hedef);
  }

  return {
    get sayac() { return sayac; }, get hazir() { return !!motor; }, get motor() { return motor; }, kaldirim,
    // s: sürüş; kabin: kabin kamerası mı; zemin: { toprak, kar, islak, camur } 0..1. Ses bu modülden geliyorsa true döner
    guncelle(dt, s, tur, { kabin = false, toprak = 0, kar = 0, islak = 0, camur = 0 } = {}) {
      if (!MOTOR[tur] || !ac_()) { if (motor) this.dur(); return false; }
      if ((!motor || motor.p !== MOTOR[tur]) && !motorKur(tur)) return false;
      const v = Math.abs(s.hiz), n = sinir(v / 28), yerde = s.temas ?? 1; dt = Math.min(0.1, Math.max(0.001, dt));
      if ((kabin ? 1 : 0) !== kabinP || zamanK === 0) { kabinP = kabin ? 1 : 0; zamanK = 1; ayar(dis.frequency, kabin ? 1050 : 16000, 0.06); ayar(disG.gain, kabin ? 0.92 : 1, 0.06); }
      motorCal(dt, s);
      const asfalt = sinir(1 - toprak - kar - camur), v1 = sinir(v / 14);
      ayar(yol.ugultu.g.gain, yerde * (0.30 * asfalt + 0.34 * toprak + 0.16 * kar) * Math.pow(n, 0.8) * (v > 0.4 ? 1 : 0), 0.1); ayar(yol.ugultu.f.frequency, 95 + v * 9 + toprak * 90);
      ayar(yol.hisir.g.gain, yerde * (0.045 * asfalt + 0.10 * toprak) * Math.pow(n, 1.1), 0.1); ayar(yol.hisir.f.frequency, 750 + v * 34);
      ayar(yol.islak.g.gain, yerde * islak * asfalt * 0.10 * Math.pow(sinir(v / 24), 1.2), 0.12); ayar(yol.islak.f.frequency, 2900 - v * 30);
      ayar(yol.kar.g.gain, yerde * kar * 0.26 * v1, 0.12); ayar(yol.kar.f.frequency, 340 + v * 16);
      ayar(yol.ruzgar.g.gain, 0.12 * Math.pow(sinir(v / 45), 2) * (kabin ? 0.55 : 1), 0.2); ayar(yol.ruzgar.f.frequency, 380 + v * 12);
      ayar(yol.ic.g.gain, kabin ? 0.34 * Math.pow(n, 0.7) * (v > 0.4 ? 1 : 0.0) : 0, 0.12); // gövdenin içerideki alçak uğultusu
      const fr = s.stop && v > 0.6 ? sinir(v / 9) : 0; ayar(yol.fren.g.gain, fr * (kar > 0.3 || toprak > 0.4 ? 0.11 : 0.035) * (s.abs ? 0.7 + 0.5 * Math.sign(Math.sin(ac.currentTime * 82)) : 1), 0.03); ayar(yol.fren.f.frequency, kar > 0.3 ? 420 : toprak > 0.4 ? 680 : 1300 + v * 40);
      if (kayit.cakil_teker) { yol.cakil ??= kaynak(kayit.cakil_teker, dis); ayar(yol.cakil.g.gain, yerde * toprak * (1 - camur) * (1 - islak * 0.5) * sinir(v / 9) * 0.62, 0.1); ayar(yol.cakil.s.playbackRate, 0.76 + sinir(v / 20) * 0.5); }
      if (!anaSes.sessiz) {
        const pat = s.patinaj ?? 0;
        if (kar > 0.08 && (v > 0.25 || pat > 0.15)) { karB += dt * kar * (1.6 + v * 0.8 + pat * 4); if (karB > 1) { karB = Math.random() * 0.35; sayac.kar++; kayitCal('adim_kar_' + (1 + Math.floor(Math.random() * 4)), (0.16 + Math.min(0.28, v * 0.018)) * kar, 0.6 + Math.random() * 0.3 + pat * 0.25); } }
        // çamur vıcıklaması: kullanıcı neredeyse hiç istemiyor (çok kısık ve seyrek)
        if (camur > 0.2 && (v > 0.4 || pat > 0.2)) { vicikB += dt * camur * (v * 0.1 + pat * 0.6); if (vicikB > 1) { vicikB = Math.random() * 0.3; kayitCal('camur_vicik_' + (1 + Math.floor(Math.random() * 3)), 0.05 + camur * 0.03, 0.8 + Math.random() * 0.2); } }
        // toprak yolda alta çarpan küçük taşlar
        if (toprak > 0.4 && kar < 0.2 && camur < 0.3 && v > 5) { tasB -= dt * (v / 12); if (tasB <= 0) { tasB = 0.25 + Math.random() * 1.1; sayac.tas++; const t = ac.currentTime; hisirti(t, 'bandpass', 1700 + Math.random() * 2600, 7, 0.02, 0.10 + Math.random() * 0.12); gurz(t, 240 + Math.random() * 160, 150, 0.04, 0.05, dis); } }
      }
      return true;
    },
    dur() {
      motorSok(); zamanK = 0; if (!yol) return;
      for (const k of Object.values(yol)) if (k) ayar(k.g.gain, 0, 0.06);
    },
  };
}
