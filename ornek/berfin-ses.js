// Berfin'in pilli teybi: kaset yüzleri (ornek/ses/berfin/a.mp3, b.mp3, son.mp3) ve kodla üretilen teyp sesleri.
//   kasetKur(ctx, { mobil }) → { yukle(), cal(parca, { bastan, dongu }), dur(sn), kis(oran), efekt(ad), guncelle(dt, { kabin, uzak }), birak(), calan, sn, sure }
//     cal: bastan=false kaldığı yerden sürer; dongu verilmezse parça bir kez çalar, bitince calan null olur (sn = sure kalır)
//     kis(0) açık, kis(1) en kısık: konuşma satırı gelirken kis(1), bitince kis(0)
//     efekt: sesin süresini (sn) döndürür; ses kapalıyken de döndürür ki akış aynı hızda sürsün. 'bitti' kendiliğinden çalmaz, akış ister
//     guncelle: uzak = dinleyenin arabaya uzaklığı (m); kabin true ise sayılmaz. Her karede çağrılır; çağrı kesilirse (duraklatma, harita,
//     telefon ekranı) bant da durur, oyun sürünce kaldığı yerden çalar.
// Ses ses.js'in açık bağlamına ve ana kazancına bağlanır: M tuşu, duraklatma ve büyük harita oradan susturur. ses.js sayfa arka plana
// geçince susmaz (bağlamı askıya almaz); bant bunu kendi izler.
// Neden AudioBuffer, <audio> değil: iPhone'da <audio> parça isteği (Range) bilmeyen sunucumuzdan çalmaz, dokunuş olmadan başlamaz (hikâye araba
// durunca başlar) ve sessiz tuşunu dinlemez. Bellek için telefonda 24 kHz tek kanal çözülür (dakikası 5,8 MB) ve tek yüz tutulur (yalnız geçişte iki).
const KOK = new URL('./ses/berfin/', import.meta.url).href;
const PARCA = { a: 150, b: 132, son: 71.5 };         // dosya açılana dek (ya da hiç yoksa) varsayılan süre, sn
const SIRA = { a: 'b', b: 'son' };                     // bitmesine 10 sn kala sıradaki çözülür, geçişte beklenmez
const KABIN = { kesim: 7600, raf: 3, seviye: 0.9 }; // içeride dolgun ve yakın
const DIS = { kesim: 950, raf: 4.5, seviye: 0.42 };  // kapalı arabanın dışından: tizler gövdede kalır
const EK = 0.01;                                     // döngü ekindeki çapraz geçiş, sn: a ve b döngüye göre bestelendi (berfin-muzik.py), uzunu vuruşu kaydırır
const HEDEF_GUC = 0.13;                              // kayıtların ortak gücü (RMS); dosya çok kısık ya da çok yüksekse düzeltilir
const BEKLE = 4;                                     // dosya açılırken bant en çok bu kadar bekler, sonra zaman akar
const KARE_YOK = 1500;                               // ms: guncelle bu kadar gelmezse oyun durmuş demektir
const EFEKT_SURE = { tus: 0.16, cevir: 1.75, bitti: 0.3, kapi: 0.25 };
const sinir = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sayi = (v, y = 0) => (Number.isFinite(v) ? v : y);
const nefes = () => new Promise((c) => setTimeout(c, 0));
const sonum = (u) => (u <= 6 ? 1 : 1 / (1 + ((u - 6) / 7) ** 2)) * sinir((70 - u) / 20); // 6 m'ye dek tam, 13 m'de yarı, 70 m'de yok

export function kasetKur(ctx, { mobil = false } = {}) {
  const P = {}; for (const ad of Object.keys(PARCA)) P[ad] = { ad, sure: PARCA[ad], yer: 0, tampon: null, bas: 0, guc: 1, blob: null, inis: null, soz: null, uc: null, sonraki: false };
  let Z = null, ses = null, calan = null, sonParca = 'a', dongu = false, konum = 0, bekle = 0, kalkis = false;
  let kabinde = false, uzaklik = 0, kisO = 0, gizli = false, kisikT = 0, sonKare = 0, gozcu = null, bosZ = null, surum = 0, uyardi = false, dinliyor = false;
  const acik = new Set(), tekler = new Set(); // çalan ya da sönen bant düğümleri; teyp seslerinin düğümleri
  const saat = () => performance.now();
  const uyar = (h) => { if (!uyardi) { uyardi = true; console.warn('Berfin kaseti çalınamadı, hikâye sessiz sürer:', h?.message ?? h); } };
  const baglam = () => { const b = ctx.ses?.baglam; return b?.ctx && b.ana && b.ctx.state !== 'closed' ? b : null; };

  // ---- dosyalar ----
  async function coz(blob) {
    const veri = await blob.arrayBuffer(), OAC = globalThis.OfflineAudioContext ?? globalThis.webkitOfflineAudioContext; let c = null;
    try { c = new OAC(1, 1, mobil ? 24000 : 44100); } catch { c = baglam()?.ctx ?? null; } // eski tarayıcı düşük hızı kabul etmez
    if (!c) throw new Error('ses çözücü yok');
    const b = await new Promise((ok, red) => { const s = c.decodeAudioData(veri, ok, red); if (s?.then) s.then(ok, red); });
    if (b.numberOfChannels < 2) return b;
    const n = b.length, tek = c.createBuffer(1, n, b.sampleRate), d = tek.getChannelData(0), l = b.getChannelData(0), r = b.getChannelData(1); // teybin tek hoparlörü var
    for (let i = 0; i < n;) { const son = Math.min(n, i + 400000); for (; i < son; i++) d[i] = (l[i] + r[i]) * 0.5; if (i < n) await nefes(); }
    return tek;
  }
  function indir(ad) { // sıkıştırılmış dosya elde durur (toplam birkaç MB); çözülmüş hâli bırakılıp yeniden çözülebilir
    const p = P[ad], nesil = surum; if (p.blob) return Promise.resolve(p.blob); if (p.inis) return p.inis;
    const inis = (async () => { await null; try { const y = await fetch(KOK + ad + '.mp3'); if (!y.ok) throw new Error(`${ad}.mp3 yok (${y.status})`); const b = await y.blob(); if (nesil === surum) p.blob = b; return b; } finally { if (p.inis === inis) p.inis = null; } })();
    return p.inis = inis;
  }
  function hazirla(ad) {
    const p = P[ad]; if (p.tampon) return Promise.resolve(true); if (p.soz) return p.soz;
    const nesil = surum;
    const soz = (async () => {
      await null;
      try {
        const b = await coz(await indir(ad)); if (nesil !== surum) return false;
        // baştaki ve sondaki boş mp3 dolgusu atılır (döngüde ve bitişte boşluk duyulmasın), güç ölçülür
        const d = b.getChannelData(0), hz = b.sampleRate, n = d.length; let i = 0, j = n - 1, kare = 0, m = 0;
        while (i < Math.min(n, hz * 0.6) && Math.abs(d[i]) < 0.0015) i++; while (j > n - hz * 3 && j > i && Math.abs(d[j]) < 0.0015) j--;
        if (j - i < hz * 0.5) { i = 0; j = n - 1; } // neredeyse boş kayıt: dokunma
        for (let k = i; k <= j; k += 16) { kare += d[k] * d[k]; m++; }
        p.bas = i / hz; p.sure = (j - i + 1) / hz; p.guc = sinir(HEDEF_GUC / Math.max(1e-4, Math.sqrt(kare / Math.max(1, m))), 0.6, 2); p.uc = null; p.tampon = b;
        return true;
      } catch (h) { if (nesil === surum) uyar(h); return false; } finally { if (p.soz === soz) p.soz = null; }
    })();
    return p.soz = soz;
  }
  function bosalt(tut = []) { for (const p of Object.values(P)) if (!tut.includes(p.ad)) { p.tampon = null; p.uc = null; } }
  function bosaltSonra(ms) { clearTimeout(bosZ); bosZ = setTimeout(() => { bosZ = null; if (!calan) bosalt(); }, ms); bosZ?.unref?.(); }
  // Döngü eki tampona işlenir: son EK sn sönerken başın ilk EK sn'si yükselir, sonra bant EK'ten sürer. Ek, tarayıcının kendi döngüsüyle örneği örneğine tutar.
  function ekle(p, istenen) {
    if (!!p.uc === istenen || p.sure < EK * 4) return; const d = p.tampon.getChannelData(0), hz = p.tampon.sampleRate, n = Math.round(EK * hz), i0 = Math.round(p.bas * hz), j0 = i0 + Math.round(p.sure * hz) - n;
    if (!istenen) { d.set(p.uc, j0); p.uc = null; return; }
    p.uc = d.slice(j0, j0 + n); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI / 2; d[j0 + i] = d[j0 + i] * Math.cos(a) + d[i0 + i] * Math.sin(a); }
  }

  // ---- düğümler: bant → alt kesim → sıcaklık → hoparlör tınısı → kısma → tiz kesim → uzaklık → ana ----
  const git = (ad, p, v, t) => { if (Math.abs(Z.h[ad] - v) <= Math.abs(v) * 0.01) return; Z.h[ad] = v; p.setTargetAtTime(v, Z.ac.currentTime, t); }; // yalnız değişince: zaman çizelgesi dolmaz
  const renk = () => { const r = kabinde ? KABIN : DIS; return [r.kesim, r.raf, r.seviye * (kabinde ? 1 : sonum(uzaklik))]; };
  const kisma = () => 1 - 0.65 * kisO;
  function zincir(b) {
    if (Z && Z.ac === b.ctx) return Z; if (Z) sok();
    const ac = b.ctx, suz = (tip, f, q = 0.7, g = 0) => { const s = ac.createBiquadFilter(); s.type = tip; s.frequency.value = f; s.Q.value = q; s.gain.value = g; return s; }, [kesim, raf, seviye] = renk();
    const z = { ac, gir: suz('highpass', 85), raf: suz('lowshelf', 230, 0.7, raf), orta: suz('peaking', 1500, 0.8, 2.5), kis: ac.createGain(), kes: suz('lowpass', kesim, 0.6), uzak: ac.createGain(), h: { raf, kesim, kis: kisma(), seviye } };
    z.kis.gain.value = z.h.kis; z.uzak.gain.value = seviye;
    z.gir.connect(z.raf); z.raf.connect(z.orta); z.orta.connect(z.kis); z.kis.connect(z.kes); z.kes.connect(z.uzak); z.uzak.connect(b.ana);
    return Z = z;
  }
  const kopar = (...L) => { for (const d of L) try { d.disconnect(); } catch { /* kopmuş */ } };
  function sok() {
    for (const s of [...acik, ...tekler]) { s.src.onended = null; try { s.src.stop(); } catch { /* durmuş */ } kopar(...s.dugum); }
    acik.clear(); tekler.clear(); ses = null; if (Z) kopar(Z.gir, Z.raf, Z.orta, Z.kis, Z.kes, Z.uzak); Z = null;
  }

  // ---- bant ----
  const sar = (k, p) => { const n = p.sure < EK * 4 ? 0 : EK, L = p.sure - n; return k < p.sure ? k : n + ((k - n) % L); };
  const yerOku = () => { if (!ses) return konum; const k = ses.k0 + Math.max(0, Z.ac.currentTime - ses.t0), p = P[ses.ad]; return ses.dongu ? sar(k, p) : Math.min(k, p.sure); };
  function sesAc(b) {
    const p = P[calan], { ac, gir } = zincir(b); ekle(p, dongu);
    const src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + 0.02, n = p.sure < EK * 4 ? 0 : EK, bas = p.bas + sinir(konum, 0, p.sure);
    src.buffer = p.tampon; g.gain.value = 0; g.gain.setTargetAtTime(p.guc, t, 0.012); src.connect(g); g.connect(gir);
    if (kalkis) { src.playbackRate.setValueAtTime(0.8, t); src.playbackRate.setTargetAtTime(1, t, 0.06); kalkis = false; } // motor yolunu alırken bant hafifçe kayar
    const s = { ad: calan, src, g, dugum: [src, g], t0: t, k0: konum, dongu, bit: Infinity };
    if (dongu) { src.loop = true; src.loopStart = p.bas + n; src.loopEnd = p.bas + p.sure; src.start(t, bas); } else src.start(t, bas, Math.max(0.01, p.sure - konum));
    src.onended = () => { acik.delete(s); kopar(src, g); }; acik.add(s); ses = s;
    gozcu ??= setInterval(() => { if (ses && saat() - sonKare > KARE_YOK) sesKes(0.15); if (!ses) { clearInterval(gozcu); gozcu = null; } }, 500); gozcu?.unref?.();
  }
  // tıksız: üstel sönüş, ancak duyulmaz olunca düğüm durur
  function sondur(s, sn) {
    const t = Math.max(Z.ac.currentTime, s.t0) + 0.001, tau = Math.max(0.005, sn / 4), bit = t + tau * 6.5; if (bit >= s.bit) return; s.bit = bit; // t0'dan önceki sönüşü açılış geri açardı
    s.g.gain.setTargetAtTime(0, t, tau); try { s.src.stop(bit); } catch { /* durmuş */ }
  }
  function sesKes(sn = 0.08) { if (!ses) return; konum = yerOku(); const s = ses; ses = null; sondur(s, sn); }
  const gorunurluk = () => { gizli = !!document.hidden; if (gizli) sesKes(0.03); };
  function dinle(a) { if (a === dinliyor || typeof document === 'undefined' || !document.addEventListener) return; dinliyor = a; document[a ? 'addEventListener' : 'removeEventListener']('visibilitychange', gorunurluk); gizli = a && !!document.hidden; }

  function cal(parca, { bastan = true, dongu: d = false } = {}) {
    const p = P[parca]; if (!p) return; d = !!d; clearTimeout(bosZ); bosZ = null; dinle(true);
    if (calan === parca && !bastan) { if (d !== dongu) { sesKes(0.03); dongu = d; } return; }
    sesKes(0.08); if (calan) P[calan].yer = konum;
    calan = sonParca = parca; dongu = d; bekle = 0; konum = bastan || p.yer >= p.sure - 0.5 ? 0 : p.yer; kalkis = true;
    bosalt([parca]); hazirla(parca);
  }
  function bitir() { const p = P[calan]; konum = p.sure; p.yer = 0; ses = null; calan = null; bosaltSonra(20000); }
  function dur(sn = 1.2) {
    sn = Math.max(0, sayi(sn, 1.2)); if (calan) { sesKes(sn); P[calan].yer = konum; if (calan === 'b') hazirla('son'); calan = null; bosaltSonra(20000); } // b çoğu zaman döngüde durdurulur
    if (Z) for (const s of acik) sondur(s, sn);
  }
  function kis(oran) { const o = sinir(sayi(oran)), t = o > kisO ? 0.11 : 0.4; kisO = o; if (Z) git('kis', Z.kis.gain, kisma(), t); }

  function guncelle(dt, { kabin = false, uzak = 0 } = {}) {
    dt = sinir(sayi(dt), 0, 0.5); sonKare = saat(); kabinde = !!kabin; uzaklik = Math.max(0, sayi(uzak)); const b = baglam();
    if (Z && b && Z.ac === b.ctx) { const [kesim, raf, seviye] = renk(); git('kesim', Z.kes.frequency, kesim, 0.12); git('raf', Z.raf.gain, raf, 0.15); git('seviye', Z.uzak.gain, seviye, 0.15); }
    if (!calan) return; const p = P[calan];
    kisikT = b && !ctx.ses.sessiz && b.ana.gain.value < 0.01 ? kisikT + dt : 0; // duraklatma/harita ana sesi kıstı: bant boşa akmasın (0,4 sn: M açılırken yanılmasın)
    if (gizli || kisikT > 0.4) { sesKes(); return; }
    if (!p.tampon && p.soz && bekle < BEKLE) { bekle += dt; return; }
    if (p.tampon && b && (b.ctx.state ?? 'running') === 'running') { // bağlam uyuyorsa (iPhone'da arama, ilk dokunuştan önce) zaman yine akar
      if (ses && Z?.ac !== b.ctx) sesKes(0);
      try { if (!ses) sesAc(b); konum = yerOku(); } catch (h) { uyar(h); p.tampon = null; ses = null; }
    } else { sesKes(0.03); konum += dt; if (dongu) konum = sar(konum, p); }
    if (dongu) return;
    if (konum >= p.sure - 0.005) { bitir(); return; }
    if (p.sure - konum > 10) p.sonraki = false; else if (SIRA[calan] && !p.sonraki) { p.sonraki = true; hazirla(SIRA[calan]); }
  }

  // ---- teyp sesleri (kodla): plastik tıkırtı = kısa bant geçiren hışırtı + sönen iki küçük tını + tok gövde ----
  function efekt(ad) {
    const sure = EFEKT_SURE[ad] ?? 0, b = baglam(); if (!sure || !b || ctx.ses.sessiz || gizli) return sure;
    try {
      if (ad === 'kapi' && ctx.ses.kapiSesi) { ctx.ses.kapiSesi(); return sure; }
      const { ac, kes } = zincir(b), t0 = ac.currentTime + 0.005, r = (a) => a * (0.94 + Math.random() * 0.12);
      const tek = (src, t, son, tepe, ...ara) => { // zarf: 1 ms'de açılır, üstel söner; bitince kendini söker
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(tepe, t + 0.0012); g.gain.exponentialRampToValueAtTime(0.0001, t + son);
        const z = [src, ...ara, g]; for (let i = 1; i < z.length; i++) z[i - 1].connect(z[i]); g.connect(kes);
        const s = { src, dugum: z }; tekler.add(s); src.onended = () => { tekler.delete(s); kopar(...z); };
      };
      const ton = (t, f0, f1, son, tepe, tip = 'sine') => { const o = ac.createOscillator(); o.type = tip; o.frequency.setValueAtTime(r(f0), t); o.frequency.exponentialRampToValueAtTime(f1, t + son); tek(o, t, son, tepe); o.start(t); o.stop(t + son + 0.02); };
      const hisir = (t, f, q, son, tepe) => { if (!b.gurultu) return; const n = ac.createBufferSource(), s = ac.createBiquadFilter(); n.buffer = b.gurultu; s.type = 'bandpass'; s.frequency.value = r(f); s.Q.value = q; tek(n, t, son, tepe, s); n.start(t, Math.random() * 1.5, son + 0.03); };
      const tik = (t, g = 1, f = 1) => { hisir(t, 3000 * f, 1.4, 0.016, 0.5 * g); ton(t, 1750 * f, 1500 * f, 0.03, 0.1 * g, 'triangle'); ton(t, 860 * f, 760 * f, 0.045, 0.11 * g, 'triangle'); };
      const tok = (t, g = 1) => { ton(t, 190, 95, 0.075, 0.42 * g); hisir(t, 1250, 1.1, 0.03, 0.34 * g); };
      if (ad === 'tus') { tik(t0, 0.7, 1.1); tok(t0 + 0.035, 1); tik(t0 + 0.038, 0.8, 0.85); }                       // tuş iner, kilitlenir: "tak"
      else if (ad === 'bitti') { tik(t0, 1, 1.25); tok(t0 + 0.022, 0.6); hisir(t0 + 0.03, 5200, 2.5, 0.12, 0.05); tik(t0 + 0.11, 0.3, 1.5); } // bant biter, tuş atar: "çıt"
      else if (ad === 'cevir') {
        tik(t0, 0.9, 0.9); tok(t0 + 0.02, 0.6);                                                                      // kapak açılır
        tik(t0 + 0.36, 0.6, 1.3); tik(t0 + 0.43, 0.45, 1.15);                                                        // kaset çıkar
        tik(t0 + 0.82, 0.55, 1.4); hisir(t0 + 0.86, 2100, 1.2, 0.09, 0.07); tik(t0 + 0.95, 0.4, 1.2);                // elde döner
        tik(t0 + 1.27, 0.7, 1); tok(t0 + 1.3, 0.7);                                                                  // yuvaya oturur
        tok(t0 + 1.6, 1); tik(t0 + 1.61, 0.9, 0.85);                                                                 // kapak kapanır
      } else { ton(t0, 120, 44, 0.2, 0.6); hisir(t0, 420, 0.8, 0.09, 0.5); tik(t0 + 0.05, 0.5, 0.7); }                // kapi: ses.js'te yoksa
    } catch (h) { uyar(h); }
    return sure;
  }

  return {
    yukle() { if (!calan) bosaltSonra(90000); return Promise.all(Object.keys(P).map(async (ad) => (ad === 'a' ? hazirla(ad) : indir(ad).catch(uyar)))).then(() => {}); },
    cal, dur, kis, efekt, guncelle,
    birak() { surum++; clearTimeout(bosZ); clearInterval(gozcu); bosZ = gozcu = null; sok(); dinle(false); calan = null; konum = 0; kisO = 0; bosalt(); for (const p of Object.values(P)) { p.blob = p.inis = p.soz = null; p.yer = 0; } },
    get calan() { return calan; }, get sn() { return sinir(yerOku(), 0, P[sonParca].sure); }, get sure() { return P[sonParca].sure; },
    get sayac() { return { bant: acik.size, tek: tekler.size, tampon: Object.values(P).filter((p) => p.tampon).map((p) => p.ad), zincir: !!Z, gozcu: !!gozcu, ses: !!ses }; }, // deneme
  };
}
