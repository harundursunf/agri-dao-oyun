// Av sesleri (WebAudio, kodla; dosya yok): tüfek atışı (keskin çatlama + gövde gümbürtüsü + orman ve tepe yankısı),
// sürgü açma/kapama, fişek sürme, boş tetik, isabet (uzaklığa göre ses hızıyla gecikir), ağaç/zemin isabeti, geyik alarm
// havlaması, dörtnala toynak, kar ya da kuru yaprak üstünde ayak sesi, kuş cıvıltısı (yaz) ve karga (kış), hafif orman rüzgârı.
// Ana sesin sessiz durumuna uyar (M). Kendi AudioContext'i (ses-hayvan.js gibi): ana sese dokunmaz.
// ---- ayak sesi bankası: zemin başına 6 çeşit, ilk gerekince üretilir (örnek örnek, kodla) ----
// topuk (alçak, tok) + parmak; arada zemine göre tanecikler: kar kıtırtısı, çakıl tıkırtısı, kuru yaprak çıtırtısı, çim hışırtısı,
// çamurda vıcık; yaprak döküntüsünde yumuşak hışırtı. Tepe 0,85'e oturtulur.
function rastgeleT(t) { let s = t >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q ^= q + Math.imul(q ^ (q >>> 7), 61 | q); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
function bantGecir(x, sr, f, q, a0 = 0, a1 = x.length) { // RBJ bant geçiren (yerinde)
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), b0 = al, b2 = -al, A0 = 1 + al, A1 = -2 * Math.cos(w), A2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = a0; i < a1; i++) { const xi = x[i], y = (b0 * xi + b2 * x2 - A1 * y1 - A2 * y2) / A0; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y; }
}
function alcakGecir(x, sr, f) { const a = 1 - Math.exp(-2 * Math.PI * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } }
function adimOrnegiUret(sr, tur, tohum) {
  const r = rastgeleT(tohum * 7919 + tur.length * 131), N = Math.floor(sr * (tur === 'camur' ? 0.42 : 0.36)), out = new Float32Array(N);
  const gur = () => r() * 2 - 1;
  const topuk = (t0, guc, f = 85) => { const n0 = Math.floor(t0 * sr), L = Math.floor(0.07 * sr); let lp = 0; for (let n = 0; n < L && n0 + n < N; n++) { lp += 0.08 * (gur() - lp); const e = Math.exp(-n / (0.011 * sr)) * Math.min(1, n / (0.0015 * sr)); out[n0 + n] += guc * e * (Math.sin(2 * Math.PI * f * n / sr) * 0.55 + lp * 2.2); } };
  const tanecik = (t0, g, f, tau, ton) => { const n0 = Math.floor(t0 * sr), L = Math.floor(tau * 6 * sr), ph = r() * 6.28; for (let n = 0; n < L && n0 + n < N; n++) { const e = Math.exp(-n / (tau * sr)); out[n0 + n] += g * e * (Math.sin(ph + 2 * Math.PI * f * n / sr) * ton + gur() * (1 - ton)); } };
  const bulut = (adet, ust, f0, f1, tau0, tau1, ton, g0) => { // iki loblu (topuk ve parmak) zamanlama
    for (let k = 0; k < adet; k++) {
      const lob = r() < 0.55 ? 0 : 1, t = lob ? 0.11 + Math.pow(r(), 0.8) * 0.12 : 0.012 + Math.pow(r(), 1.3) * 0.09;
      const g = g0 * Math.pow(r(), 2.2) * (lob ? 0.8 : 1);
      tanecik(Math.min(ust, t) + 0.004, g, f0 + r() * (f1 - f0), tau0 + r() * (tau1 - tau0), ton);
    }
  };
  const hisirti = (f, q, g, sald, son) => { const b = new Float32Array(N); for (let n = 0; n < N; n++) { const t = n / sr; b[n] = gur() * Math.min(1, t / sald) * Math.exp(-Math.max(0, t - sald) / son); } bantGecir(b, sr, f, q); for (let n = 0; n < N; n++) out[n] += b[n] * g; };
  if (tur === 'kar') { // soğuk kar: topukta sıkışma, sonra yoğun kıtır kıtır
    topuk(0.008, 0.35, 70);
    const b = new Float32Array(N); for (let n = 0; n < N; n++) { const t = n / sr; b[n] = gur() * (t < 0.2 ? Math.sin(Math.PI * t / 0.2) : 0); } alcakGecir(b, sr, 420); for (let n = 0; n < N; n++) out[n] += b[n] * 0.9;
    bulut(150, 0.25, 900, 4200, 0.0003, 0.0011, 0.15, 0.55);
  } else if (tur === 'cakil') { // orman yolu: tok basış + taşların tıkırdaması
    topuk(0.006, 0.55, 95); hisirti(1400, 0.7, 0.25, 0.01, 0.09);
    bulut(38, 0.24, 1800, 6500, 0.0008, 0.0035, 0.7, 0.5);
  } else if (tur === 'kuru') { // güz: kuru yaprak çıtırtısı + hışırtı
    topuk(0.008, 0.3, 80); hisirti(2600, 0.6, 0.35, 0.02, 0.16);
    bulut(90, 0.27, 2500, 8500, 0.0002, 0.0007, 0.1, 0.55);
  } else if (tur === 'yaprak') { // iğne ve nemli yaprak döküntüsü: yumuşak hışırtı, az çıtırtı
    topuk(0.008, 0.42, 75); hisirti(1100, 0.8, 0.4, 0.015, 0.12);
    bulut(18, 0.25, 1500, 4500, 0.0003, 0.0009, 0.2, 0.25);
  } else if (tur === 'cim') { // çim: hafif tok basış, otların sürtünmesi
    topuk(0.01, 0.3, 80); hisirti(3600, 0.7, 0.45, 0.03, 0.12);
    bulut(12, 0.2, 3000, 7000, 0.0003, 0.0008, 0.1, 0.18);
  } else { // çamur: vıcık (rezonanslı süzgeç kayar) + küçük kabarcık patlamaları
    topuk(0.006, 0.5, 65);
    const b = new Float32Array(N); for (let n = 0; n < N; n++) { const t = n / sr; b[n] = gur() * Math.exp(-t / 0.12) * Math.min(1, t / 0.01); }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let n = 0; n < N; n++) { const t = n / sr, f = 1300 * Math.exp(-t / 0.09) + 220, w = 2 * Math.PI * f / sr, al = Math.sin(w) / 12, A0 = 1 + al, c = Math.cos(w); const y = (((1 - c) / 2) * b[n] + (1 - c) * x1 + ((1 - c) / 2) * x2 + 2 * c * y1 - (1 - al) * y2) / A0; x2 = x1; x1 = b[n]; y2 = y1; y1 = y; out[n] += y * 0.9; }
    for (let k = 0; k < 3; k++) { const t0 = 0.12 + r() * 0.2, n0 = Math.floor(t0 * sr), L = Math.floor(0.025 * sr), f0 = 280 + r() * 200; for (let n = 0; n < L && n0 + n < N; n++) out[n0 + n] += 0.25 * Math.exp(-n / (0.006 * sr)) * Math.sin(2 * Math.PI * (f0 + n * 6000 / sr) * n / sr); }
  }
  let tepe = 0; for (let n = 0; n < N; n++) tepe = Math.max(tepe, Math.abs(out[n]));
  const k = tepe > 0 ? 0.85 / tepe : 1, sonu = Math.floor(0.02 * sr);
  for (let n = 0; n < N; n++) out[n] *= k * (n > N - sonu ? (N - n) / sonu : 1);
  return out;
}
const ZEMIN_SES = { kar: 1.0, cakil: 0.9, kuru: 0.85, yaprak: 0.7, cim: 0.6, camur: 0.85 }; // zemin başına ses düzeyi

import { ses as sesDosyasi } from './varlik.js';
import { sesAyarKur } from './ses-ayar.js';
// kayıtlı CC0 sesler (ornek/varlik/ses/): varsa kodla üretilenin yerine çalınır; adım sesleri 4 çeşit
const ORNEK_TEK = ['tufek_atis', 'cifte_atis', 'surgu_ac', 'surgu_kapa', 'kovan_dus', 'cifte_kir', 'cifte_kapa', 'orman_ruzgar', 'karga', 'keklik_otus', 'kanat_pirpir', 'geyik_havla', 'domuz_homur', 'kurt_ulu', 'isabet_agac', 'isabet_toprak'];
const ORNEK_COK = { adim_kar: 4, adim_cakil: 4, adim_yaprak: 4, adim_cim: 4, adim_camur: 4, kus_civilti: 3 };
const ADIM_ORNEK = { kar: 'adim_kar', cakil: 'adim_cakil', kuru: 'adim_yaprak', yaprak: 'adim_yaprak', cim: 'adim_cim', camur: 'adim_camur' };

export function avSesiKur(anaSes = null) {
  let c = null, ana = null, gurultu = null, yanki = null, yankiG = null, ruzgarG = null, ruzgarF = null, ruzgarKaynak = null, ruzgarOrnekte = false; const ayarla = sesAyarKur(() => c);
  const banka = {}; let adimSira = 0;
  const ornek = {}; let ornekIstendi = false; // ad → [AudioBuffer…]
  function ornekleriYukle() {
    if (ornekIstendi || !c) return; ornekIstendi = true;
    for (const ad of ORNEK_TEK) sesDosyasi(c, ad).then((b) => { if (b) ornek[ad] = [b]; });
    for (const [ad, n] of Object.entries(ORNEK_COK)) Promise.all(Array.from({ length: n }, (_, i) => sesDosyasi(c, `${ad}_${i + 1}`))).then((l) => { const v = l.filter(Boolean); if (v.length) ornek[ad] = v; });
  }
  // kayıtlı sesi çal (yoksa false: çağıran kodla üretir). g kazanç, hiz oynatma hızı (±%6 rastgele), pan, gecik sn, yanki: yankıya giden pay
  function cal(ad, { g = 1, hiz = 1, pan = 0, gecik = 0, yanki: yk = 0 } = {}) {
    const l = ornek[ad]; if (!l || !c) return false;
    const t = c.currentTime + gecik, s = c.createBufferSource(), gn = c.createGain();
    s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = hiz * (0.94 + Math.random() * 0.12); gn.gain.value = g;
    s.connect(gn);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; gn.connect(p); p.connect(ana); } else gn.connect(ana);
    if (yk) { const gy = c.createGain(); gy.gain.value = yk; gn.connect(gy); gy.connect(yanki); }
    s.start(t); return true;
  }
  const adimTamponu = (tur) => {
    if (!banka[tur]) banka[tur] = Array.from({ length: 6 }, (_, i) => { const d = adimOrnegiUret(c.sampleRate, tur, i + 1), b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); return b; });
    return banka[tur][Math.floor(Math.random() * 6)];
  };
  const adimCal = (tur, g, hiz = 1, pan = 0, gecik = 0) => {
    if (!ac()) return; tur = ZEMIN_SES[tur] !== undefined ? tur : 'cim';
    if (cal(ADIM_ORNEK[tur], { g: g * 1.6, hiz, pan, gecik })) return;
    const t = c.currentTime + gecik, s = c.createBufferSource(), gn = c.createGain();
    s.buffer = adimTamponu(tur); s.playbackRate.value = hiz * (0.92 + Math.random() * 0.16);
    gn.gain.value = g * ZEMIN_SES[tur] * (0.8 + Math.random() * 0.35);
    s.connect(gn);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; gn.connect(p); p.connect(ana); } else gn.connect(ana);
    s.start(t);
  };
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
      ornekleriYukle();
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
    get ornekler() { return Object.entries(ornek).map(([k, l]) => `${k}${l.length > 1 ? '×' + l.length : ''}`); }, // yüklenen kayıtlı sesler (deneme)
    hazirla() { ac(); },
    adimHazirla(turler) { // ayak sesi bankalarını boşta, birer birer üret (telefonda ilk adım takılmasın)
      if (!ac()) return; let i = 0;
      const sonraki = () => { if (i >= turler.length) return; adimTamponu(turler[i++]); setTimeout(sonraki, 80); };
      setTimeout(sonraki, 300);
    },
    atis() {
      if (!ac()) return; if (cal('tufek_atis', { g: 1.0, yanki: 0.35 })) return; const t = c.currentTime;
      gurultuPatla(t, { tip: 'highpass', f: 2200, tepe: 0.9, sure: 0.05, yankiyaGit: 0.4 });       // namlu çatlaması
      gurultuPatla(t, { tip: 'lowpass', f: 2400, f2: 300, tepe: 1.0, sure: 0.32, yankiyaGit: 0.9 }); // patlama gövdesi
      ton(t, { f: 95, f2: 38, tepe: 0.9, sure: 0.22 });                                               // göğüse vuran gümbürtü
      for (const [gec, g, f] of [[0.42, 0.22, 900], [0.95, 0.13, 650], [1.6, 0.07, 450]]) {          // ova ve tepelerden geri dönen yankılar
        gurultuPatla(t + gec, { tip: 'lowpass', f, f2: f * 0.4, tepe: g, sure: 0.45, yankiyaGit: 0.3 });
      }
    },
    atisCifte() { // çifte (12 kalibre): daha geniş, boğuk patlama; ince çatlama yok, uzun gümbürtü
      if (!ac()) return; if (cal('cifte_atis', { g: 1.0, yanki: 0.35 })) return; const t = c.currentTime;
      gurultuPatla(t, { tip: 'bandpass', f: 1300, q: 0.6, tepe: 0.8, sure: 0.06, yankiyaGit: 0.4 });
      gurultuPatla(t, { tip: 'lowpass', f: 1500, f2: 180, tepe: 1.0, sure: 0.45, yankiyaGit: 1.0 });
      ton(t, { f: 72, f2: 30, tepe: 1.0, sure: 0.3 });
      for (const [gec, g, f] of [[0.38, 0.26, 700], [0.9, 0.15, 520], [1.5, 0.08, 380]]) gurultuPatla(t + gec, { tip: 'lowpass', f, f2: f * 0.4, tepe: g, sure: 0.55, yankiyaGit: 0.3 });
    },
    kir() { // çifteyi kırma: kilit "klak" + çıkarıcı boş kovanları iter
      if (!ac()) return; if (cal('cifte_kir', { g: 0.8, gecik: 0.1 })) return; const t = c.currentTime + 0.12;
      gurultuPatla(t, { tip: 'bandpass', f: 2300, q: 2.2, tepe: 0.3, sure: 0.035 }); ton(t, { f: 620, f2: 420, tepe: 0.08, sure: 0.05, tip: 'square' });
      for (const d of [0.32, 0.36]) gurultuPatla(t + d, { tip: 'bandpass', f: 1500, q: 1.5, tepe: 0.12, sure: 0.04 });
      for (const d of [0.75, 0.86]) gurultuPatla(t + d, { tip: 'bandpass', f: 900, q: 1.2, tepe: 0.08, sure: 0.05 }); // kovanlar yere düşer
    },
    fisekCifte(gecik = 0) { if (!ac()) return; const t = c.currentTime + gecik; gurultuPatla(t, { tip: 'bandpass', f: 1100, f2: 1700, q: 1.4, tepe: 0.12, sure: 0.07 }); gurultuPatla(t + 0.07, { tip: 'lowpass', f: 900, tepe: 0.16, sure: 0.03 }); },
    kapa(gecik = 0) { if (!ac()) return; if (cal('cifte_kapa', { g: 0.8, gecik })) return; const t = c.currentTime + gecik; gurultuPatla(t, { tip: 'bandpass', f: 1900, q: 1.8, tepe: 0.4, sure: 0.04 }); ton(t, { f: 260, f2: 150, tepe: 0.18, sure: 0.06 }); },
    keklikKalkis(mesafe, n = 6) { // sürü birden havalanır: kanat pırpırı (her kuş ayrı vuruş hızı)
      if (!ac()) return; const g = kazanc(mesafe, 0.4, 160); if (g < 0.004) return; if (cal('kanat_pirpir', { g: g * 2, yanki: 0.2 })) return; const t0 = c.currentTime;
      for (let k = 0; k < Math.min(n, 7); k++) {
        const t = t0 + k * (0.04 + Math.random() * 0.12), sure = 0.7 + Math.random() * 0.5, hz = 17 + Math.random() * 6;
        const [s, b] = kaynak(), bp = c.createBiquadFilter(), gg = c.createGain(), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 650 + Math.random() * 500; bp.Q.value = 0.9;
        lfo.type = 'triangle'; lfo.frequency.value = hz; lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
        zarf(gg, t, g * (0.6 + Math.random() * 0.4), sure, 0.01);
        s.connect(bp); bp.connect(am); am.connect(gg); gg.connect(ana);
        const gy = c.createGain(); gy.gain.value = 0.25; gg.connect(gy); gy.connect(yanki);
        s.start(t, b); lfo.start(t); s.stop(t + sure + 0.05); lfo.stop(t + sure + 0.05);
      }
    },
    keklikOt(mesafe) { // kınalı keklik ötüşü: "çak çak çakır-çakır" (giderek hızlanan, yükselen heceler)
      if (!ac()) return; const g = kazanc(mesafe, 0.12, 320); if (g < 0.003) return; if (cal('keklik_otus', { g: g * 3, yanki: 0.4 })) return; const t0 = c.currentTime;
      const n = 4 + Math.floor(Math.random() * 5); let t = t0;
      for (let i = 0; i < n; i++) {
        const iki = i >= 2, f = 1050 + i * 35 + Math.random() * 40;
        for (const [d, k] of iki ? [[0, 1], [0.075, 0.8]] : [[0, 1]]) {
          const o = c.createOscillator(), bp = c.createBiquadFilter(), gg = c.createGain();
          o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (k < 1 ? 0.86 : 1), t + d); o.frequency.exponentialRampToValueAtTime(f * 1.25, t + d + 0.05);
          bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 2.5;
          zarf(gg, t + d, g * k, 0.065, 0.006); o.connect(bp); bp.connect(gg); gg.connect(ana);
          const gy = c.createGain(); gy.gain.value = 0.45; gg.connect(gy); gy.connect(yanki);
          o.start(t + d); o.stop(t + d + 0.09);
        }
        t += iki ? 0.24 - Math.min(0.06, i * 0.01) : 0.3;
      }
    },
    satis() { if (!ac()) return; const t = c.currentTime; for (const [d, f] of [[0, 1320], [0.09, 1760]]) ton(t + d, { f, tepe: 0.06, sure: 0.16, tip: 'triangle' }); },
    surgu(acilis = true) { // sürgü: kalkma tıkı + kayma + oturma
      if (!ac()) return; if (cal(acilis ? 'surgu_ac' : 'surgu_kapa', { g: 0.8 })) return; const t = c.currentTime;
      if (acilis) { gurultuPatla(t, { tip: 'bandpass', f: 3200, q: 3, tepe: 0.22, sure: 0.025 }); gurultuPatla(t + 0.07, { tip: 'bandpass', f: 1500, f2: 2200, q: 1.5, tepe: 0.12, sure: 0.12 }); }
      else { gurultuPatla(t, { tip: 'bandpass', f: 1800, f2: 1300, q: 1.5, tepe: 0.12, sure: 0.1 }); gurultuPatla(t + 0.11, { tip: 'bandpass', f: 2800, q: 3, tepe: 0.25, sure: 0.03 }); }
    },
    kovan() { if (!ac()) return; if (cal('kovan_dus', { g: 0.5, gecik: 0.35 })) return; const t = c.currentTime + 0.35; for (const [d, f] of [[0, 4200], [0.09, 3600], [0.16, 3900]]) ton(t + d, { f, tepe: 0.04, sure: 0.05, tip: 'triangle' }); },
    fisek() { if (!ac()) return; const t = c.currentTime; gurultuPatla(t, { tip: 'bandpass', f: 2600, q: 2.5, tepe: 0.2, sure: 0.03 }); ton(t, { f: 1900, tepe: 0.03, sure: 0.04, tip: 'triangle' }); },
    bos() { if (!ac()) return; const t = c.currentTime; gurultuPatla(t, { tip: 'bandpass', f: 3800, q: 4, tepe: 0.2, sure: 0.02 }); },
    // isabet sesi; ~340 m/sn ile geri gelir. tur: agac (tok "tak" + odun çatırtısı), tas (çatlama + bazen sekme vızıltısı),
    // toprak (boğuk "tup"), kar (yumuşak "pff"), metal (çınlama + sekme), hayvan (tok)
    isabet(mesafe, tur = 'hayvan') {
      if (!ac()) return; const t = c.currentTime + Math.min(1.2, mesafe / 340), g = kazanc(mesafe, 0.55, 420);
      if (g < 0.005) return;
      if (tur === 'agac' && cal('isabet_agac', { g: g * 1.6, gecik: t - c.currentTime, yanki: 0.2 })) return;
      if ((tur === 'toprak' || tur === 'kar') && cal('isabet_toprak', { g: g * 1.4, gecik: t - c.currentTime, hiz: tur === 'kar' ? 0.85 : 1 })) return;
      if (tur === 'agac') {
        gurultuPatla(t, { tip: 'bandpass', f: 1500, q: 1.4, tepe: g * 0.9, sure: 0.05, yankiyaGit: 0.3 });
        ton(t, { f: 380, f2: 210, tepe: g * 0.5, sure: 0.09, tip: 'triangle' });
        for (let k = 0; k < 3; k++) gurultuPatla(t + 0.02 + k * 0.025, { tip: 'bandpass', f: 3200 + Math.random() * 2000, q: 3, tepe: g * 0.25, sure: 0.02 });
      } else if (tur === 'tas' || tur === 'metal') {
        if (tur === 'tas') { gurultuPatla(t, { tip: 'highpass', f: 2500, tepe: g * 0.9, sure: 0.04, yankiyaGit: 0.3 }); ton(t, { f: 900, f2: 500, tepe: g * 0.25, sure: 0.05, tip: 'square' }); }
        else for (const [f, k, sure] of [[1870, 0.3, 0.7], [2710, 0.22, 0.5], [4320, 0.15, 0.32], [6100, 0.08, 0.2]]) ton(t, { f, f2: f * 0.99, tepe: g * k, sure, atak: 0.001 });
        if (Math.random() < (tur === 'metal' ? 0.4 : 0.55)) { // sekme: uzaklaşan mermi vızıltısı
          const o = c.createOscillator(), gg = c.createGain(), f0 = 2400 + Math.random() * 1600, sure = 0.3 + Math.random() * 0.25;
          o.type = 'sine'; o.frequency.setValueAtTime(f0, t + 0.01); o.frequency.exponentialRampToValueAtTime(f0 * 0.35, t + 0.01 + sure);
          zarf(gg, t + 0.01, g * 0.16, sure, 0.004); o.connect(gg);
          if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.setValueAtTime(0, t); p.pan.linearRampToValueAtTime(Math.random() < 0.5 ? -0.8 : 0.8, t + sure); gg.connect(p); p.connect(ana); } else gg.connect(ana);
          o.start(t + 0.01); o.stop(t + 0.05 + sure);
        }
      } else if (tur === 'kar') gurultuPatla(t, { tip: 'lowpass', f: 1100, tepe: g * 0.45, sure: 0.1 });
      else if (tur === 'toprak') { gurultuPatla(t, { tip: 'lowpass', f: 700, tepe: g * 0.7, sure: 0.09 }); ton(t, { f: 110, f2: 60, tepe: g * 0.35, sure: 0.07 }); gurultuPatla(t + 0.05, { tip: 'bandpass', f: 2000, q: 1, tepe: g * 0.15, sure: 0.12 }); }
      else { gurultuPatla(t, { tip: 'lowpass', f: 420, tepe: g, sure: 0.09 }); ton(t, { f: 120, f2: 70, tepe: g * 0.7, sure: 0.08 }); }
    },
    geyikHavla(mesafe) { // kızıl geyik alarmı: kısa, sert "böh!" (iki kez)
      if (!ac()) return; const g = kazanc(mesafe, 0.32, 260); if (g < 0.005) return; if (cal('geyik_havla', { g: g * 2, yanki: 0.5 })) return; const t = c.currentTime;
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
    // yaban domuzu: alçak, hırıltılı homurtu (alarmda kısa sert "öff" ve hırlama)
    domuzHomur(mesafe, alarm = false) {
      if (!ac()) return; const g = kazanc(mesafe, alarm ? 0.35 : 0.18, alarm ? 220 : 120); if (g < 0.004) return; if (cal('domuz_homur', { g: g * 2.5, hiz: alarm ? 1.12 : 1, yanki: 0.3 })) return; const t0 = c.currentTime;
      const n = alarm ? 2 : 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const t = t0 + i * (alarm ? 0.22 : 0.28 + Math.random() * 0.12), sure = alarm ? 0.2 : 0.16 + Math.random() * 0.1;
        const o = c.createOscillator(), bp = c.createBiquadFilter(), gg = c.createGain(), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(alarm ? 140 : 95 + Math.random() * 25, t); o.frequency.exponentialRampToValueAtTime(alarm ? 90 : 70, t + sure);
        lfo.frequency.value = 38; lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); // hırıltı
        bp.type = 'bandpass'; bp.frequency.value = alarm ? 520 : 380; bp.Q.value = 1.2;
        zarf(gg, t, g, sure, 0.015); o.connect(am); am.connect(bp); bp.connect(gg); gg.connect(ana);
        const gy = c.createGain(); gy.gain.value = 0.3; gg.connect(gy); gy.connect(yanki);
        o.start(t); lfo.start(t); o.stop(t + sure + 0.05); lfo.stop(t + sure + 0.05);
        gurultuPatla(t, { tip: 'lowpass', f: 600, tepe: g * 0.35, sure: sure * 0.8 });
      }
    },
    // tilki: tiz, kısa, çatlak "kaav" (iki üç kez)
    tilkiHavla(mesafe) {
      if (!ac()) return; const g = kazanc(mesafe, 0.16, 300); if (g < 0.003) return; const t0 = c.currentTime;
      for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) {
        const t = t0 + i * (0.5 + Math.random() * 0.3), o = c.createOscillator(), bp = c.createBiquadFilter(), gg = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(980, t + 0.06); o.frequency.exponentialRampToValueAtTime(520, t + 0.22);
        bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.8;
        zarf(gg, t, g, 0.24, 0.01); o.connect(bp); bp.connect(gg); gg.connect(ana);
        const gy = c.createGain(); gy.gain.value = 0.6; gg.connect(gy); gy.connect(yanki);
        o.start(t); o.stop(t + 0.3);
      }
    },
    // kurt uluması: uzun, yükselip alçalan, titrek ezgi; sürüden ikinci ses bindirmeli (uzakta yankılı)
    kurtUlu(mesafe) {
      if (!ac()) return; const g = kazanc(mesafe, 0.14, 1400); if (g < 0.002) return; if (cal('kurt_ulu', { g: g * 3, yanki: 1.0 })) return; const t0 = c.currentTime;
      for (const [gec, f0, tepe] of [[0, 1, 1], [0.9 + Math.random() * 0.8, 1.12, 0.6]]) {
        const t = t0 + gec, sure = 2.6 + Math.random() * 1.2, o = c.createOscillator(), o2 = c.createOscillator(), gg = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), lp = c.createBiquadFilter();
        const f = 380 * f0 + Math.random() * 40;
        o.type = 'sine'; o2.type = 'triangle';
        for (const os of [o, o2]) { os.frequency.setValueAtTime(f * 0.75, t); os.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.7); os.frequency.setValueAtTime(f * 1.25, t + sure * 0.6); os.frequency.exponentialRampToValueAtTime(f * 0.8, t + sure); }
        o2.detune.value = 1200;
        vib.frequency.value = 5.5; vg.gain.value = 6; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
        lp.type = 'lowpass'; lp.frequency.value = 1800;
        gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(g * tepe, t + 0.5); gg.gain.setValueAtTime(g * tepe, t + sure * 0.7); gg.gain.exponentialRampToValueAtTime(0.0001, t + sure);
        const g2 = c.createGain(); g2.gain.value = 0.12; o2.connect(g2); g2.connect(lp); o.connect(lp); lp.connect(gg); gg.connect(ana);
        const gy = c.createGain(); gy.gain.value = 1.2; gg.connect(gy); gy.connect(yanki);
        for (const os of [o, o2, vib]) { os.start(t); os.stop(t + sure + 0.05); }
      }
    },
    // boz ayı: derin, gürleyen kükreme ve hırıltı
    ayiKukre(mesafe) {
      if (!ac()) return; const g = kazanc(mesafe, 0.5, 260); if (g < 0.004) return; const t = c.currentTime;
      const o = c.createOscillator(), lp = c.createBiquadFilter(), gg = c.createGain(), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(115, t + 0.3); o.frequency.exponentialRampToValueAtTime(55, t + 1.3);
      lfo.frequency.value = 26; lg.gain.value = 0.6; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      lp.type = 'lowpass'; lp.frequency.value = 700;
      gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(g, t + 0.12); gg.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(am); am.connect(lp); lp.connect(gg); gg.connect(ana);
      const gy = c.createGain(); gy.gain.value = 0.6; gg.connect(gy); gy.connect(yanki);
      o.start(t); lfo.start(t); o.stop(t + 1.5); lfo.stop(t + 1.5);
      gurultuPatla(t, { tip: 'bandpass', f: 400, q: 0.8, tepe: g * 0.6, sure: 1.2 });
    },
    // dağ keçisi alarmı: burundan sert, ıslığa benzer "fısss"
    keciIslik(mesafe) {
      if (!ac()) return; const g = kazanc(mesafe, 0.2, 320); if (g < 0.003) return; const t = c.currentTime;
      gurultuPatla(t, { tip: 'bandpass', f: 3200, f2: 2400, q: 2.5, tepe: g, sure: 0.35, yankiyaGit: 0.5 });
      ton(t, { f: 2600, f2: 2000, tepe: g * 0.25, sure: 0.3 });
    },
    toynak(mesafe) { if (!ac()) return; const g = kazanc(mesafe, 0.22, 90); if (g < 0.004) return; const t = c.currentTime; for (const d of [0, 0.08, 0.17]) gurultuPatla(t + d, { tip: 'lowpass', f: 260, tepe: g * (0.7 + Math.random() * 0.3), sure: 0.06 }); },
    // ayak sesi: zemin (kar, cakil, kuru, yaprak, cim, camur); koşarken güçlü ve kısa, çömelikken kısık ve yavaş; sol/sağ ayak
    adim(zemin, { kosuyor = false, comel = false } = {}) {
      adimSira++;
      const g = kosuyor ? 0.5 : comel ? 0.14 : 0.3, hiz = kosuyor ? 1.12 : comel ? 0.86 : 1;
      adimCal(zemin, g, hiz, adimSira % 2 ? -0.12 : 0.12);
    },
    dusus(zemin) { adimCal(zemin, 0.55, 0.82, -0.08); adimCal(zemin, 0.45, 0.9, 0.1, 0.035); }, // zıplayıp yere iniş: iki ayak birden
    kus() { // ötleğen benzeri iki üç notalık cıvıltı
      if (!ac()) return; if (cal('kus_civilti', { g: 0.25, pan: (Math.random() - 0.5) * 1.4, yanki: 0.3 })) return; const t = c.currentTime, n = 2 + Math.floor(Math.random() * 3), f0 = 2800 + Math.random() * 1600;
      for (let i = 0; i < n; i++) ton(t + i * (0.09 + Math.random() * 0.05), { f: f0 * (1 + (Math.random() - 0.3) * 0.25), f2: f0 * (0.8 + Math.random() * 0.5), tepe: 0.025 + Math.random() * 0.02, sure: 0.07 + Math.random() * 0.05, atak: 0.01 });
    },
    karga() {
      if (!ac()) return; if (cal('karga', { g: 0.35, pan: (Math.random() - 0.5) * 1.2, yanki: 0.5 })) return; const t = c.currentTime, n = 1 + Math.floor(Math.random() * 3);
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
        ruzgarG = c.createGain(); ruzgarG.gain.value = 0.0001; s.connect(ruzgarF); ruzgarF.connect(ruzgarG); ruzgarG.connect(ana); s.start(); ruzgarKaynak = s;
      }
      if (!ruzgarOrnekte && ornek.orman_ruzgar) { // kayıtlı orman rüzgârı geldi: gürültünün yerine döngü
        try { ruzgarKaynak?.stop(); } catch {}
        const s = c.createBufferSource(); s.buffer = ornek.orman_ruzgar[0]; s.loop = true; s.connect(ruzgarF); s.start(); ruzgarKaynak = s; ruzgarOrnekte = true;
      }
      const t = c.currentTime, dal = 0.75 + 0.25 * Math.sin(t * 0.37) * Math.sin(t * 0.13);
      ayarla(ruzgarG.gain, acik ? (0.02 + siddet * 0.05 * dal) * (ruzgarOrnekte ? 5 : 1) : 0.0001, t, 0.6);
      ayarla(ruzgarF.frequency, ruzgarOrnekte ? 2500 + siddet * 3000 * dal : 300 + siddet * 400 * dal, t, 0.6);
    },
  };
}
