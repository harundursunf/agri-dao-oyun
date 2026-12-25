// Boks köşesinin sesleri (kodla üretilir, dosya yok). ses.js'in açık bağlamını kullanır (ctx.ses.baglam); ses kapalıyken susar.
//   boksSesKur(ctx) → { torba(g), eldiven(g, blok), savur(g), zincir(g), zil(adet), tik(), kapan() }   g: 0…1 güç
export function boksSesKur(ctx) {
  const hazir = () => { const s = ctx.ses; return !s || s.sessiz ? null : s.baglam ?? null; };
  const zarf = (B, t, tepe, sure, ek = 0.004) => { const g = B.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(tepe, t + ek); g.gain.exponentialRampToValueAtTime(0.0001, t + sure); g.connect(B.ana); return g; };
  function ton(B, t, f0, f1, sure, tepe, tur = 'sine', ek) {
    const o = B.ctx.createOscillator(); o.type = tur; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + sure * 0.7);
    o.connect(zarf(B, t, tepe, sure, ek)); o.start(t); o.stop(t + sure + 0.02);
  }
  function hisirti(B, t, tip, f0, f1, q, sure, tepe, ek) {
    if (!B.gurultu) return; const n = B.ctx.createBufferSource(), f = B.ctx.createBiquadFilter(); n.buffer = B.gurultu;
    f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + sure);
    n.connect(f); f.connect(zarf(B, t, tepe, sure, ek)); n.start(t, Math.random() * 0.8); n.stop(t + sure + 0.02);
  }
  const cal = (f) => (...a) => { const B = hazir(); if (B) f(B, B.ctx.currentTime + 0.002, ...a); };
  let sonZincir = 0;
  return {
    torba: cal((B, t, g = 0.6) => { ton(B, t, 105 + 25 * g, 46, 0.2 + 0.08 * g, 0.5 * g + 0.12); hisirti(B, t, 'lowpass', 1300, 380, 0.8, 0.085, 0.34 * g + 0.08); hisirti(B, t + 0.004, 'bandpass', 2300, 1500, 1.2, 0.03, 0.09 * g); }),
    eldiven: cal((B, t, g = 0.6, blok = false) => { ton(B, t, blok ? 190 : 150, 70, 0.11, 0.26 * g + 0.05); hisirti(B, t, 'bandpass', blok ? 1500 : 950, 500, 0.9, 0.065, 0.42 * g + 0.06); }),
    savur: cal((B, t, g = 0.5) => hisirti(B, t, 'bandpass', 420, 1250, 1.6, 0.15, 0.05 + 0.06 * g, 0.05)),
    zincir: cal((B, t, g = 0.5) => { if (t - sonZincir < 0.16) return; sonZincir = t; for (let i = 0; i < 3; i++) ton(B, t + 0.03 + i * 0.045 + Math.random() * 0.02, 2300 + Math.random() * 2100, 2200, 0.07, 0.014 * g + 0.004, 'triangle', 0.002); }),
    zil: cal((B, t, adet = 1) => { for (let i = 0; i < adet; i++) for (const [k, s, v] of [[1, 1.7, 0.17], [2.76, 1.1, 0.09], [5.4, 0.6, 0.05], [8.93, 0.25, 0.03]]) ton(B, t + i * 0.36, 587 * k, 587 * k, s, v, 'sine', 0.002); }),
    tik: cal((B, t) => { ton(B, t, 1150, 900, 0.05, 0.09, 'triangle', 0.001); }),
  };
}
