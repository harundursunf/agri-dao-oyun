// Motosiklet motor sesi (kodla, hazır ses dosyası yok). Her motor yapısı için gerçek ateşleme sırasından üretilmiş
// döngü tamponları: bir çevrim (720°) içinde her silindirin egzoz darbesi (borunun rezonansları + yanma gürültüsü),
// küçük rastgele farklarla birkaç çevrim. Düşük / orta / yüksek devir için üç katman; çalma hızı devirle değişir ve
// katmanlar devire göre eşit güçle karışır. Ardından gaza bağlı sertlik (yumuşak kırpma), gövde rezonansı, gaza ve
// devire bağlı parlaklık (alçak geçiren), emme uğultusu. Sanal şanzıman (6 vites, motora göre vites hızları), kalkışta
// debriyaj, vites geçişinde kısa kesinti, devir kesicide titreme, gaz kesince egzoz patlamaları ve gürlemesi.
//   motosikletSesiKur(ctx, hedef, profilAdi) → { ad, guncelle(dt, s, t?), dur(), kapat(), rpm, vites }
//   s: { hiz (m/s), gazOrani (0..1) }; t: zamanlama (çevrimdışı çizimde; yoksa ctx.currentTime)
//   Profiller: 'hiper' (V4 düzensiz ateşleme, en güçlü; temel ses), 'sport', 'naked' ve 'enduro' (aynı karakterin hafif sürümleri).

// Temel ses: Hiper Sport (düzensiz ateşlemeli V4; kullanıcı en iyi bunu buldu). Diğer motosikletler bu karakterin
// daha hafif sürümlerini kullanır (güç: sertlik, ses düzeyi, patlama azalır; motor küçüldükçe rezonanslar biraz incelir),
// kendi devir aralıkları ve vites hızlarıyla.
import { sesAyarKur } from './ses-ayar.js';
const HIPER = {
  ates: [0, 90, 290, 380], silAmp: [1.06, 0.94, 1.02, 0.98], cevrim: 10,
  rolanti: 1250, kesici: 14500, kalkis: 6000, vites: [140, 185, 222, 255, 280, 299],
  katman: [2400, 6200, 11800],
  rez: [[175, 0.0065, 1.0], [520, 0.003, 0.42], [1250, 0.0015, 0.2]], gurultu: [0.42, 0.0021],
  govde: 105, sert: 1.6, patlama: 1.0, ses: 1.25, emme: 1.0, parlak: [750, 6800],
};
// guc: 1 = Hiper; incelik: rezonans frekans çarpanı (küçük motor → biraz daha ince)
function hiperTuret(guc, incelik, ek) {
  return {
    ...HIPER,
    rez: HIPER.rez.map(([f, tau, a]) => [f * incelik, tau / Math.sqrt(incelik), a]),
    gurultu: [HIPER.gurultu[0] * (0.85 + 0.15 * guc), HIPER.gurultu[1]],
    govde: HIPER.govde * incelik,
    sert: HIPER.sert * guc, patlama: HIPER.patlama * guc * guc, ses: HIPER.ses * (0.55 + 0.45 * guc),
    emme: HIPER.emme * (0.7 + 0.3 * guc), parlak: [HIPER.parlak[0] * incelik, HIPER.parlak[1]],
    ...ek,
  };
}
export const MOTOR_SES = {
  hiper: HIPER,
  // Süper Sport: aynı karakter, biraz daha hafif ve ince; 14.000 d/d
  sport: hiperTuret(0.86, 1.08, { rolanti: 1300, kesici: 14000, kalkis: 6400, vites: [135, 175, 210, 240, 270, 299], katman: [2500, 6400, 11600] }),
  // Çıplak: orta güç, alçak devirde dolgun; 11.200 d/d
  naked: hiperTuret(0.8, 1.04, { rolanti: 1250, kesici: 11200, kalkis: 5000, vites: [90, 125, 155, 185, 212, 238], katman: [2200, 5400, 9600] }),
  // Enduro: en hafif sürüm; 11.500 d/d, kısa vitesler
  enduro: hiperTuret(0.72, 1.16, { rolanti: 1500, kesici: 11500, kalkis: 5200, vites: [55, 80, 100, 120, 140, 160], katman: [2200, 5200, 9800] }),
};

const ONBELLEK = new WeakMap(); // ctx → { profil → tamponlar }

function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Bir devirde N çevrimlik, dikişsiz dönen egzoz darbe dizisi
function donguTamponu(ctx, p, ref, tohum) {
  const sr = ctx.sampleRate, T = 120 / ref, N = p.cevrim;
  const n = Math.round(sr * T * N), d = new Float32Array(n);
  const r = rastgele(tohum);
  const tMax = Math.max(...p.rez.map((q) => q[1]), p.gurultu[1]) * 6;
  const L = Math.min(n, Math.ceil(tMax * sr));
  for (let c = 0; c < N; c++) {
    for (let k = 0; k < p.ates.length; k++) {
      const t0 = (c + p.ates[k] / 720) * T + (r() - 0.5) * T * 0.006;
      const amp = p.silAmp[k] * (1 + (r() - 0.5) * 0.14);
      const faz = r() * 0.6, bas = Math.round(t0 * sr);
      for (let i = 0; i < L; i++) {
        const t = i / sr;
        let v = 0;
        for (const [f, tau, a] of p.rez) v += a * Math.exp(-t / tau) * Math.sin(2 * Math.PI * f * t + faz * a);
        v += p.gurultu[0] * (r() * 2 - 1) * Math.exp(-t / p.gurultu[1]);
        // darbenin ilk ~0,4 ms'si yumuşak yükselir (tıkırtı olmasın)
        v *= Math.min(1, t / 0.0004);
        const j = (bas + i) % n;
        d[j < 0 ? j + n : j] += amp * v;
      }
    }
  }
  let ort = 0; for (let i = 0; i < n; i++) ort += d[i]; ort /= n;
  let tepe = 1e-6; for (let i = 0; i < n; i++) { d[i] -= ort; tepe = Math.max(tepe, Math.abs(d[i])); }
  const b = ctx.createBuffer(1, n, sr), c = b.getChannelData(0);
  for (let i = 0; i < n; i++) c[i] = (d[i] / tepe) * 0.9;
  return b;
}

function tamponlar(ctx, ad) {
  let m = ONBELLEK.get(ctx);
  if (!m) { m = {}; ONBELLEK.set(ctx, m); }
  if (!m[ad]) {
    const p = MOTOR_SES[ad];
    const gb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), g = gb.getChannelData(0), r = rastgele(99);
    for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    m[ad] = { katman: p.katman.map((ref, i) => donguTamponu(ctx, p, ref, 17 + i * 31)), gurultu: gb };
  }
  return m[ad];
}

function kirpmaEgrisi(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}

export function motosikletSesiKur(ctx, hedef, ad = 'sport') {
  const p = MOTOR_SES[ad] ?? MOTOR_SES.sport;
  const tb = tamponlar(ctx, ad);
  const t0 = ctx.currentTime;
  // katmanlar
  const kaynak = [], kazanc = [];
  const topla = ctx.createGain(); topla.gain.value = 1;
  tb.katman.forEach((buf, i) => {
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    s.playbackRate.value = p.rolanti / p.katman[i];
    const g = ctx.createGain(); g.gain.value = i === 0 ? 1 : 0;
    s.connect(g); g.connect(topla); s.start(t0 + i * 0.013);
    kaynak.push(s); kazanc.push(g);
  });
  // sertlik (ön kazanç → yumuşak kırpma → telafi), gövde rezonansı, parlaklık
  const on = ctx.createGain(); on.gain.value = 0.8;
  const kirp = ctx.createWaveShaper(); kirp.curve = kirpmaEgrisi(1.6 + p.sert); kirp.oversample = '2x';
  const govde = ctx.createBiquadFilter(); govde.type = 'peaking'; govde.frequency.value = p.govde; govde.Q.value = 0.9; govde.gain.value = 6;
  const parlak = ctx.createBiquadFilter(); parlak.type = 'lowpass'; parlak.frequency.value = p.parlak[0]; parlak.Q.value = 0.7;
  const cikis = ctx.createGain(); cikis.gain.value = 0.0001;
  topla.connect(on); on.connect(kirp); kirp.connect(govde); govde.connect(parlak); parlak.connect(cikis); cikis.connect(hedef);
  // emme uğultusu
  const emmeK = ctx.createBufferSource(); emmeK.buffer = tb.gurultu; emmeK.loop = true;
  const emmeF = ctx.createBiquadFilter(); emmeF.type = 'bandpass'; emmeF.frequency.value = 400; emmeF.Q.value = 0.9;
  const emmeG = ctx.createGain(); emmeG.gain.value = 0;
  emmeK.connect(emmeF); emmeF.connect(emmeG); emmeG.connect(hedef); emmeK.start(t0);

  const d = { rpm: p.rolanti, vites: 1, gaz: 0, gazOnce: 0, kesinti: 0, patlamaSure: 0, sonPatlama: 0, kesici: 0, durdu: false, zaman: t0 }, ayarla = sesAyarKur(() => ctx);
  const maxV = p.vites[p.vites.length - 1];

  function patlat(t, guc) {
    // egzoz patlaması: kısa gürültü çatırtısı + alçak gümleme
    const s = ctx.createBufferSource(); s.buffer = tb.gurultu;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 1500; f.Q.value = 1.3;
    const g = ctx.createGain(); const sure = 0.025 + Math.random() * 0.05;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * guc, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    s.connect(f); f.connect(g); g.connect(hedef);
    s.start(t, Math.random() * 1.5, sure + 0.02);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(95 + Math.random() * 50, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.08);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.45 * guc, t + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(og); og.connect(hedef); o.start(t); o.stop(t + 0.1);
  }

  function guncelle(dt, s, tDis) {
    if (d.durdu) return;
    const t = tDis ?? ctx.currentTime;
    dt = Math.min(0.1, Math.max(0.001, dt || 0.016));
    const kmh = Math.abs(s?.hiz ?? 0) * 3.6;
    const gazHam = Math.max(0, Math.min(1, s?.gazOrani ?? 0));
    d.gaz += (gazHam - d.gaz) * (1 - Math.exp(-dt / 0.05));
    if (gazHam > 0.5) d.gazOnce = 1.6; else d.gazOnce = Math.max(0, d.gazOnce - dt);
    // sanal şanzıman
    const tekerRpm = (g) => (kmh / p.vites[g - 1]) * p.kesici;
    // gaz açıkken vites büyür (tam gazda kesiciye yakın); gaz kapalıyken büyümez, orta devirde küçülür (motor freni)
    const yukari = p.kesici * (0.48 + 0.48 * d.gaz) - 250, asagi = d.gaz > 0.25 ? p.kesici * (0.24 + 0.2 * d.gaz) : p.kesici * 0.4;
    let degisti = 0;
    if (d.gaz > 0.25 && d.vites < p.vites.length && tekerRpm(d.vites) > yukari) { d.vites++; degisti = 1; }
    else if (d.vites > 1 && tekerRpm(d.vites) < asagi) { d.vites--; degisti = -1; }
    if (kmh < 2 && d.gaz < 0.05) d.vites = 1;
    let hedefRpm = tekerRpm(d.vites);
    // debriyaj: kalkışta motor gaza göre döner
    if (d.vites === 1) hedefRpm = Math.max(hedefRpm, p.rolanti + d.gaz * (p.kalkis - p.rolanti) * (1 - Math.min(1, kmh / (p.vites[0] * 0.45))));
    hedefRpm = Math.max(p.rolanti + Math.sin(t * 2.3) * 25, Math.min(p.kesici, hedefRpm));
    if (degisti) { d.rpm = hedefRpm; d.kesinti = 0.055; if (degisti > 0 && d.gaz > 0.7 && p.patlama > 0.8) patlat(t + 0.01, 0.6); }
    const tau = hedefRpm > d.rpm ? 0.05 : 0.11;
    d.rpm += (hedefRpm - d.rpm) * (1 - Math.exp(-dt / tau));
    const rn = d.rpm / p.kesici;
    // devir kesici: kesicide gaz açıksa titreme
    const kesicide = d.rpm > p.kesici - 120 && d.gaz > 0.6;
    d.kesici = kesicide ? d.kesici + dt : 0;
    const titreme = kesicide ? 0.55 + 0.45 * (Math.sin(d.kesici * 2 * Math.PI * 16) > 0 ? 1 : 0) : 1;
    d.kesinti = Math.max(0, d.kesinti - dt);
    const kesinti = d.kesinti > 0 ? 0.3 : 1;
    // katman karışımı (log-devirde doğrusal, eşit güç)
    const lr = Math.log(d.rpm), K = p.katman.map(Math.log);
    const w = K.map(() => 0);
    if (lr <= K[0]) w[0] = 1; else if (lr >= K[K.length - 1]) w[K.length - 1] = 1;
    else for (let i = 0; i < K.length - 1; i++) if (lr >= K[i] && lr <= K[i + 1]) { const a = (lr - K[i]) / (K[i + 1] - K[i]); w[i] = Math.cos(a * Math.PI / 2); w[i + 1] = Math.sin(a * Math.PI / 2); }
    const zs = 0.03;
    kaynak.forEach((src, i) => { ayarla(src.playbackRate, d.rpm / p.katman[i], t, 0.012); ayarla(kazanc[i].gain, w[i], t, zs); });
    // gaz: sertlik ve parlaklık; motor freni: koyu ve gürleyen
    const yuk = d.gaz;
    ayarla(on.gain, 0.55 + yuk * 0.9 * p.sert, t, zs);
    ayarla(parlak.frequency, p.parlak[0] + (p.parlak[1] - p.parlak[0]) * Math.min(1, 0.25 * rn + 0.75 * yuk * Math.sqrt(rn + 0.05)), t, zs);
    const seviye = p.ses * (0.09 + 0.2 * yuk + 0.16 * rn) * titreme * kesinti;
    ayarla(cikis.gain, seviye, t, 0.02);
    ayarla(emmeF.frequency, 300 + rn * 2600, t, zs);
    ayarla(emmeG.gain, p.emme * yuk * (0.015 + 0.09 * rn) * kesinti, t, zs);
    // gaz kesince egzoz patlamaları (yüksek devirden motor freni)
    if (yuk < 0.08 && d.gazOnce > 0 && rn > 0.32 && p.patlama > 0) {
      d.patlamaSure -= dt;
      if (d.patlamaSure <= 0) {
        patlat(t + Math.random() * dt, (0.35 + Math.random() * 0.65) * p.patlama * Math.min(1, rn * 1.5));
        d.patlamaSure = (0.04 + Math.random() * 0.16) / (p.patlama * (0.6 + rn));
      }
    }
    d.zaman = t;
  }

  function dur() {
    if (d.durdu) return;
    d.durdu = true;
    const t = ctx.currentTime;
    ayarla(cikis.gain, 0.0001, t, 0.08);
    ayarla(emmeG.gain, 0, t, 0.08);
    setTimeout(kapat, 600);
  }
  function kapat() {
    d.durdu = true;
    for (const s of [...kaynak, emmeK]) { try { s.stop(); } catch { /* zaten durdu */ } }
    for (const n of [topla, on, kirp, govde, parlak, cikis, emmeF, emmeG, ...kazanc]) { try { n.disconnect(); } catch { /* */ } }
  }

  return {
    ad,
    guncelle,
    dur,
    kapat,
    get rpm() { return d.rpm; },
    get vites() { return d.vites; },
    get durdu() { return d.durdu; },
  };
}
