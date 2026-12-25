// Berfin'in kaseti (ornek/berfin-ses.js) tarayıcısız: sahte WebAudio, fetch, document ve sanal saat ile, bir iki saniyede biter.
// Sahte düğümler gerçek kuralları uygular: ikinci start, sıfıra üstel iniş, sayı olmayan değer hata verir; bant duyulurken kesilirse "tık" sayılır.
// Kullanım: node araclar/berfin-ses-dene.mjs            (MODUL=<yol> başka bir kopyayı dener; AYRINTI=1 her adımı yazar)
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MODUL = path.resolve(process.env.MODUL ?? path.join(import.meta.dirname, '..', 'ornek', 'berfin-ses.js'));
const gercekBekle = setImmediate;
let simdi = 0; // sanal saat, ms
const isler = new Map(); let isNo = 1;
Object.defineProperty(globalThis, 'performance', { value: { now: () => simdi }, configurable: true });
globalThis.setTimeout = (f, ms = 0) => { const n = isNo++; isler.set(n, { f, t: simdi + ms }); return n; };
globalThis.setInterval = (f, ms) => { const n = isNo++; isler.set(n, { f, t: simdi + ms, ara: ms }); return n; };
globalThis.clearTimeout = globalThis.clearInterval = (n) => { isler.delete(n); };

// ---- sahte WebAudio ----
const sayiMi = (...L) => { for (const v of L) if (!Number.isFinite(v)) throw new TypeError(`ses değeri sayı değil: ${v}`); };
class Param {
  constructor(ac, v) { this.ac = ac; this.v0 = v; this.olay = []; }
  ekle(tip, v, t, tau) { sayiMi(v, t); if (t < 0) throw new RangeError('geçmiş zaman'); this.olay.push({ tip, v, t, tau, sira: this.olay.length }); this.olay.sort((a, b) => a.t - b.t || a.sira - b.sira); }
  setValueAtTime(v, t) { this.ekle('deger', v, t); return this; }
  linearRampToValueAtTime(v, t) { this.ekle('dogru', v, t); return this; }
  exponentialRampToValueAtTime(v, t) { if (!(v > 0)) throw new RangeError('üstel iniş sıfıra gidemez'); this.ekle('ustel', v, t); return this; }
  setTargetAtTime(v, t, tau) { sayiMi(tau); this.ekle('hedef', v, t, tau); return this; }
  cancelScheduledValues(t) { this.olay = this.olay.filter((o) => o.t < t); return this; }
  de(t) {
    let v = this.v0, tb = 0, etkin = null; const L = this.olay;
    const ilerlet = (s) => { if (etkin?.tip === 'hedef') v = etkin.v + (v - etkin.v) * Math.exp(-(s - tb) / Math.max(1e-6, etkin.tau)); tb = s; };
    for (let i = 0; i < L.length; i++) {
      const o = L[i];
      if (o.tip === 'dogru' || o.tip === 'ustel') { if (t >= o.t) { v = o.v; tb = o.t; etkin = null; continue; } const k = (t - tb) / Math.max(1e-9, o.t - tb); return o.tip === 'dogru' ? v + (o.v - v) * k : v * (o.v / v) ** k; }
      if (o.t > t) break; ilerlet(o.t); if (o.tip === 'deger') { v = o.v; etkin = null; } else etkin = o;
    }
    ilerlet(t); return v;
  }
  get value() { return this.de(this.ac.currentTime); }
  set value(v) { sayiMi(v); if (this.ac.basladi) this.setValueAtTime(v, this.ac.currentTime); else this.v0 = v; }
}
const tiklar = [];
class Dugum {
  constructor(ac, tur) { this.ac = ac; this.tur = tur; this.cikis = new Set(); ac.dugumler.add(this); }
  connect(d) { if (!(d instanceof Dugum)) throw new TypeError('bağlanacak düğüm değil'); this.cikis.add(d); return d; }
  disconnect() { this.cikis.clear(); }
}
class Kaynak extends Dugum {
  start(t = 0, bas = 0, sure = Infinity) {
    sayiMi(t, bas); if (this.basla !== undefined) throw new Error('InvalidStateError: ikinci start'); if (bas < 0 || sure < 0) throw new RangeError('start sınır dışı');
    this.basla = Math.max(t, this.ac.currentTime); this.bas = bas; if (this.buffer && !this.loop) this.dogal = this.basla + Math.min(sure, this.buffer.duration - bas); this.ac.calan.add(this);
  }
  stop(t = 0) { sayiMi(t); if (this.basla === undefined) throw new Error('InvalidStateError: start yok'); this.dur = Math.max(t, this.ac.currentTime); }
  yer(t) { let k = this.bas + (t - this.basla); if (this.loop && k > this.loopEnd) k = this.loopStart + ((k - this.loopStart) % (this.loopEnd - this.loopStart)); return k; }
}
class Tampon { constructor(k, n, hz) { this.numberOfChannels = k; this.length = n; this.sampleRate = hz; this.duration = n / hz; this.d = Array.from({ length: k }, () => new Float32Array(n)); } getChannelData(i) { return this.d[i]; } }
class Baglam {
  constructor() { this.dugumler = new Set(); this.calan = new Set(); this.currentTime = 0; this.state = 'running'; this.basladi = true; this.destination = new Dugum(this, 'cikis'); }
  createGain() { const d = new Dugum(this, 'kazanc'); d.gain = new Param(this, 1); return d; }
  createBiquadFilter() { const d = new Dugum(this, 'suzgec'); d.frequency = new Param(this, 350); d.Q = new Param(this, 1); d.gain = new Param(this, 0); return d; }
  createOscillator() { const d = new Kaynak(this, 'osc'); d.frequency = new Param(this, 440); return d; }
  createBufferSource() { const d = new Kaynak(this, 'tampon'); d.playbackRate = new Param(this, 1); return d; }
  createBuffer(k, n, hz) { return new Tampon(k, n, hz); }
  ilerle(dt) {
    if (this.state !== 'running') return; this.currentTime += dt;
    for (const s of [...this.calan]) {
      const son = Math.min(s.dur ?? Infinity, s.dogal ?? Infinity); if (this.currentTime < son) continue; this.calan.delete(s);
      if (s.tur === 'tampon' && s.buffer !== GURULTU && (s.dur ?? Infinity) < (s.dogal ?? Infinity) && s.cikis.size) { const g = [...s.cikis][0].gain.de(son); if (g > 0.01) tiklar.push(`${son.toFixed(2)} sn: kazanç ${g.toFixed(3)} iken kesildi`); }
      s.onended?.();
    }
  }
}
const GURULTU = new Tampon(1, 48000, 24000);
// sahte kayıt: 0,05 sn boş dolgu + sure sn ses + 0,08 sn boş dolgu
const KAYIT = { a: { sure: 20, kanal: 1 }, b: { sure: 9, kanal: 2 }, son: { sure: 3, kanal: 1 } };
let cozulen = [];
globalThis.OfflineAudioContext = class {
  constructor(k, n, hz) { this.hz = hz; }
  createBuffer(k, n, hz) { return new Tampon(k, n, hz); }
  decodeAudioData(veri, ok, red) {
    const ad = new TextDecoder().decode(veri), k = KAYIT[ad]; if (!k) { const h = new Error('EncodingError'); red?.(h); return Promise.reject(h); }
    cozulen.push(`${ad}@${this.hz}`); const bas = Math.round(0.05 * this.hz), n = Math.round(k.sure * this.hz), t = new Tampon(k.kanal, bas + n + Math.round(0.08 * this.hz), this.hz);
    for (const d of t.d) for (let i = 0; i < n; i++) d[bas + i] = 0.2 * Math.cos((i / this.hz) * 2 * Math.PI * 110);
    ok?.(t); return Promise.resolve(t);
  }
};
let ag = { yok: false, gecikme: 0, sayi: 0 };
globalThis.fetch = async (u) => { ag.sayi++; const ad = /\/(\w+)\.mp3$/.exec(String(u))[1]; if (ag.gecikme) await new Promise((c) => setTimeout(c, ag.gecikme)); const yok = ag.yok === true || ag.yok === ad; return { ok: !yok, status: yok ? 404 : 200, blob: async () => new Blob([ad]) }; };
const dinleyen = new Set(); globalThis.document = { hidden: false, addEventListener: (a, f) => dinleyen.add(f), removeEventListener: (a, f) => dinleyen.delete(f) };
const gizle = (a) => { document.hidden = a; for (const f of dinleyen) f(); };
const uyarilar = []; console.warn = (...a) => uyarilar.push(a.join(' '));
process.on('unhandledRejection', (h) => { console.log('  ✗ yakalanmamış söz hatası:', h?.message ?? h); process.exitCode = 1; });

// ---- sahne ----
const { kasetKur } = await import(pathToFileURL(MODUL).href);
let hata = 0, gecen = 0;
const bak = (ad, kosul, ek = '') => { if (kosul) { gecen++; if (process.env.AYRINTI) console.log('  ✓', ad, ek); } else { hata++; process.exitCode = 1; console.log('  ✗', ad, ek); } };
const yakin = (a, b, t = 0.12) => Math.abs(a - b) <= t;
const bosalt = async () => { for (let i = 0; i < 4; i++) await new Promise((c) => gercekBekle(c)); };
function sesTaklidi(acikMi = true) {
  const s = { sessiz: false, kisik: false, kapi: 0, B: null };
  const uygula = () => { if (s.B) s.B.ana.gain.setTargetAtTime(s.sessiz || s.kisik ? 0 : 0.45, s.B.ctx.currentTime, 0.06); };
  const ses = { get baglam() { return s.B; }, get sessiz() { return s.sessiz; }, kapiSesi() { s.kapi++; } };
  s.ac = () => { const ctx = new Baglam(), ana = ctx.createGain(); ana.gain.value = s.sessiz ? 0 : 0.45; ana.connect(ctx.destination); s.B = { ctx, ana, gurultu: GURULTU }; s.taban = ctx.dugumler.size; };
  s.sus = (a) => { s.sessiz = a; uygula(); }; s.kis = (a) => { s.kisik = a; uygula(); }; if (acikMi) s.ac(); return { s, ctx: { ses } };
}
let D = null; // etkin sahne
async function kur({ acik = true, mobil = true, yukle = true, ...agAyar } = {}) {
  D?.k.birak(); isler.clear(); dinleyen.clear(); document.hidden = false; ag = { yok: false, gecikme: 0, sayi: 0, ...agAyar }; cozulen = []; uyarilar.length = 0; tiklar.length = 0;
  const t = sesTaklidi(acik); D = { ...t, k: kasetKur(t.ctx, { mobil }), dur: { kabin: true, uzak: 0 } };
  if (yukle) { D.k.yukle(); await bosalt(); } return D;
}
// kare: guncelle çağrılsın mı (oyun duraklayınca çağrılmaz)
async function ilerle(sn, { kare = true, dt = 1 / 30, her = null } = {}) {
  for (let t = 0; t < sn - 1e-6; t += dt) {
    simdi += dt * 1000; D.s.B?.ctx.ilerle(dt);
    for (const [n, i] of [...isler]) if (i.t <= simdi && isler.has(n)) { if (i.ara) i.t += i.ara; else isler.delete(n); i.f(); }
    if (kare) D.k.guncelle(dt, D.dur); her?.(); if (Math.round(t / dt) % 5 === 0 || t < 0.3) await bosalt();
  }
  await bosalt();
}
const bant = () => [...(D.s.B?.ctx.calan ?? [])].filter((s) => s.tur === 'tampon' && s.buffer !== GURULTU);
const bantKazanc = () => bant().reduce((m, s) => m + [...s.cikis][0].gain.value, 0);
const bagli = (d, g = new Set()) => { if (d === D.s.B.ctx.destination) return true; if (g.has(d)) return false; g.add(d); return [...d.cikis].some((c) => bagli(c, g)); };
// kaynaktan çıkışa giden yolun çarpılmış kazancı ve en alçak tiz kesimi
const yol = (d) => { let k = 1, kes = Infinity; while (d && d !== D.s.B.ctx.destination) { if (d.tur === 'kazanc') k *= d.gain.value; if (d.type === 'lowpass') kes = Math.min(kes, d.frequency.value); d = [...d.cikis][0]; } return { k, kes, var: !!d }; };
const sizinti = () => [...D.s.B.ctx.dugumler].filter((d) => d.cikis.size && ![D.s.B.ana].includes(d)).length;
const ADIM = [];
const adim = (ad, f) => ADIM.push([ad, f]);

adim('çal ve bitir', async () => {
  await kur(); const { k } = D; bak('çalmadan önce değerler mantıklı', k.calan === null && k.sn === 0 && k.sure > 0, `${k.sn}/${k.sure}`);
  bak('telefonda 24 kHz, yalnız ilk yüz çözüldü', cozulen.join() === 'a@24000', cozulen.join());
  k.cal('a'); await ilerle(5); bak('çalıyor', k.calan === 'a' && yakin(k.sn, 5) && yakin(k.sure, 20, 0.01), `${k.calan} ${k.sn.toFixed(2)}/${k.sure.toFixed(2)}`);
  bak('tek bant, ana çıkışa bağlı', bant().length === 1 && bagli(bant()[0])); bak('boş mp3 dolgusu atlandı', yakin(bant()[0].bas, 0.05, 0.002), bant()[0].bas);
  let en = 0, once = 0; await ilerle(14.5, { her: () => { if (k.calan) { if (k.sn < once) en = 1; once = k.sn; } } }); bak('zaman geri gitmedi', !en); bak('bitmeden b hazır', k.sayac.tampon.includes('b'), k.sayac.tampon.join());
  await ilerle(1); bak('bitti: calan null, sn = sure', k.calan === null && k.sn === k.sure, `${k.calan} ${k.sn}`); bak('bitince bant düğümü kalmadı', k.sayac.bant === 0 && bant().length === 0);
  k.cal('b'); await ilerle(1); bak('b çalıyor, a bellekten çıktı', k.calan === 'b' && !k.sayac.tampon.includes('a'), k.sayac.tampon.join()); bak('iki kanallı kayıt tek kanala indi', bant()[0].buffer.numberOfChannels === 1);
  await ilerle(9); await ilerle(25); bak('susunca bellek boşaldı', k.calan === null && k.sayac.tampon.length === 0, k.sayac.tampon.join()); bak('dosyalar bir kez indi', ag.sayi === 3, ag.sayi);
});
adim('döngü', async () => {
  await kur(); const { k } = D; k.cal('b', { dongu: true }); await ilerle(1); const s = bant()[0], b = s.buffer, hz = b.sampleRate, d = b.getChannelData(0);
  await ilerle(30); bak('30 sn sonra aynı bant sürüyor', bant().length === 1 && bant()[0] === s && k.calan === 'b'); bak('sn süreyi aşmadı, banttaki yerle aynı', k.sn >= 0 && k.sn <= k.sure && yakin(k.sn, s.yer(D.s.B.ctx.currentTime) - 0.05, 0.05), `${k.sn.toFixed(2)} / ${(s.yer(D.s.B.ctx.currentTime) - 0.05).toFixed(2)}`);
  const i = Math.round(s.loopEnd * hz) - 1, j = Math.round(s.loopStart * hz), olagan = 0.2 * 2 * Math.PI * 110 / hz * 1.6; bak('ekte sıçrama yok', Math.abs(d[i] - d[j]) < olagan, `${Math.abs(d[i] - d[j]).toFixed(4)} < ${olagan.toFixed(4)}`);
  const kes = Math.round((s.loopEnd - 0.01) * hz); bak('döngü boyu kayıttan en çok 10 ms kısa (vuruş kaymaz)', yakin(s.loopEnd - s.loopStart, 9, 0.0105), (s.loopEnd - s.loopStart).toFixed(4)); bak('ekin başında sıçrama yok', Math.abs(d[kes] - d[kes - 1]) < olagan, Math.abs(d[kes] - d[kes - 1]).toFixed(4));
  k.dur(0.5); await ilerle(1.5); bak('döngüdeki b durunca son hazır', k.sayac.tampon.includes('son')); k.cal('b'); await ilerle(0.2); const c = 0.2 * Math.cos(((b.length / hz - 0.13 - 0.1)) * 2 * Math.PI * 110); bak('döngüsüz çalınca sonu eski hâlinde', Math.abs(d[Math.round((b.length / hz - 0.08 - 0.1) * hz)] - c) < 0.01);
  await ilerle(9.5); bak('döngüsüz b bitti', k.calan === null);
  k.cal('b'); await ilerle(3); k.cal('b', { bastan: false, dongu: true }); await ilerle(0.5); bak('çalarken döngüye geçti, yeri kaymadı', yakin(k.sn, 3.5) && bant().at(-1).loop, k.sn.toFixed(2)); await ilerle(12); bak('döngüyle sürüyor', k.calan === 'b' && bant().length === 1);
});
adim('kısma ve renk', async () => {
  await kur(); const { k } = D; k.cal('a'); await ilerle(1); const s = bant()[0], ic = yol(s); k.kis(1); await ilerle(0.05); const ara = yol(s).k; await ilerle(0.8); const kisik = yol(s).k; bak('kis(1) kısıyor, yumuşak', kisik < ic.k * 0.45 && kisik > ic.k * 0.2 && ara > kisik * 1.3, `${ic.k.toFixed(3)} → ${ara.toFixed(3)} → ${kisik.toFixed(3)}`);
  k.kis(0); await ilerle(2.5); bak('kis(0) geri açıyor', yakin(yol(s).k, ic.k, 0.01), yol(s).k.toFixed(3)); k.kis(NaN); k.kis(5); await ilerle(0.1); k.kis(-2); await ilerle(3);
  D.dur = { kabin: false, uzak: 5 }; await ilerle(1.2); const d = yol(s); bak('dışarıdan boğuk ve kısık', d.k < ic.k * 0.65 && d.kes < 1200 && ic.kes > 6000, `kazanç ${ic.k.toFixed(3)} → ${d.k.toFixed(3)}, kesim ${ic.kes.toFixed(0)} → ${d.kes.toFixed(0)}`);
  D.dur = { kabin: false, uzak: 20 }; await ilerle(1.2); const u = yol(s).k; D.dur = { kabin: false, uzak: 90 }; await ilerle(1.5); bak('uzaklaştıkça sönüyor', u < d.k * 0.5 && yol(s).k < 0.001, `${u.toFixed(3)} → ${yol(s).k.toFixed(4)}`);
  D.dur = undefined; await ilerle(0.3); D.dur = { kabin: false, uzak: NaN }; await ilerle(0.3); D.dur = { kabin: true }; await ilerle(1.5); bak('kabine dönünce eski hâli', yakin(yol(s).k, ic.k, 0.01)); bak('her karede olay yazılmıyor', [...D.s.B.ctx.dugumler].every((n) => (n.gain?.olay.length ?? 0) < 30));
  bak('uyarı yok', uyarilar.length === 0, uyarilar.join());
});
adim('sessiz (M), duraklatma, arka plan, dondurulan kare', async () => {
  await kur(); const { k, s } = D; k.cal('a'); await ilerle(2); s.sus(true); await ilerle(2); bak('sessizde zaman akıyor, çıkış sıfır', yakin(k.sn, 4) && yol(bant()[0]).k < 0.001, k.sn.toFixed(2));
  bak('sessizde tuş sesi yok, süresi dönüyor', k.efekt('tus') > 0 && k.sayac.tek === 0); s.sus(false); const once = bant()[0]; await ilerle(1); bak('ses açılınca aynı bant', bant()[0] === once && yol(once).k > 0.1 && yakin(k.sn, 5));
  s.kis(true); await ilerle(5, { kare: false }); const y = k.sn; bak('oyun durunca bant duruyor', bant().length === 0 && y < 7, y.toFixed(2)); await ilerle(20, { kare: false }); bak('dururken zaman akmıyor', k.sn === y); s.kis(false); await ilerle(1); bak('sürünce kaldığı yerden', yakin(k.sn, y + 1) && bant().length === 1, k.sn.toFixed(2));
  s.kis(true); await ilerle(3); const y2 = k.sn; await ilerle(3); bak('ana ses kısılıyken kare gelse de bant duruyor', k.sn === y2 && bant().length === 0); s.kis(false); await ilerle(1);
  gizle(true); const y3 = k.sn; await ilerle(0.3, { kare: false }); bak('arka planda hemen sustu', bant().length === 0); await ilerle(30, { kare: false }); gizle(false); await ilerle(1); bak('öne gelince kaldığı yerden', yakin(k.sn, y3 + 1) && bant().length === 1, `${y3.toFixed(2)} → ${k.sn.toFixed(2)}`);
  s.B.ctx.state = 'interrupted'; const y4 = k.sn; await ilerle(3); bak('bağlam uyuyunca zaman akıyor', yakin(k.sn, y4 + 3), k.sn.toFixed(2)); s.B.ctx.state = 'running'; await ilerle(1); bak('uyanınca doğru yerden', yakin(k.sn, y4 + 4) && bant().length === 1 && yakin(bant()[0].yer(s.B.ctx.currentTime) - 0.05, k.sn), k.sn.toFixed(2));
});
adim('bağlam geç gelir', async () => {
  await kur({ acik: false }); const { k, s } = D; bak('bağlamsız efekt güvenli', k.efekt('cevir') > 1); k.kis(0.5); k.cal('a'); await ilerle(4); bak('ses yokken zaman akıyor', k.calan === 'a' && yakin(k.sn, 4), k.sn.toFixed(2));
  s.ac(); await ilerle(1); bak('bağlam gelince doğru yerden çalıyor', bant().length === 1 && yakin(bant()[0].bas, 4.05) && yakin(k.sn, 5), `${bant()[0]?.bas} ${k.sn.toFixed(2)}`); await ilerle(16); bak('zamanında bitti', k.calan === null);
});
adim('dosya yok', async () => {
  await kur({ yok: true }); const { k } = D; k.cal('a'); await ilerle(3); bak('dosyasız zaman akıyor', k.calan === 'a' && yakin(k.sn, 3, 0.3), k.sn.toFixed(2)); await ilerle(200); bak('dosyasız da bitiyor', k.calan === null && k.sn === k.sure && k.sure > 60, `${k.sn}/${k.sure}`);
  k.cal('b', { dongu: true }); await ilerle(400, { dt: 0.1 }); bak('dosyasız döngü sürüyor', k.calan === 'b' && k.sn >= 0 && k.sn <= k.sure, k.sn.toFixed(1)); k.dur(); k.cal('son'); await ilerle(80); bak('son da bitiyor', k.calan === null); bak('uyarı bir kez', uyarilar.length === 1, uyarilar.length); bak('istek yağmuru yok', ag.sayi < 12, ag.sayi);
  await kur({ yok: 'b' }); D.k.cal('a'); await ilerle(21); D.k.cal('b'); await ilerle(2); bak('yalnız b eksik: akış sürüyor', D.k.calan === 'b' && D.k.sn > 1.5 && uyarilar.length === 1);
  await kur({ yukle: false }); KAYIT.a.eski = 1; const o = KAYIT.a; delete KAYIT.a; D.k.cal('a'); await ilerle(3); bak('bozuk dosya: akış sürüyor', D.k.calan === 'a' && yakin(D.k.sn, 3, 0.3) && uyarilar.length === 1); KAYIT.a = o;
  await kur(); D.s.B.ctx.createBufferSource = () => { throw new Error('ses kartı yok'); }; D.k.cal('a'); await ilerle(2); D.k.efekt('tus'); bak('düğüm kurulamıyor: akış sürüyor, uyarı bir kez', yakin(D.k.sn, 2, 0.2) && uyarilar.length === 1, `${D.k.sn.toFixed(2)} ${uyarilar.length}`);
});
adim('ağ yavaş', async () => {
  await kur({ gecikme: 1500, yukle: false }); let { k } = D; k.cal('a'); await ilerle(1); bak('dosya beklenirken bant başta duruyor', k.sn === 0 && k.calan === 'a'); await ilerle(2); bak('gelince baştan çalıyor', bant().length === 1 && yakin(bant()[0].bas, 0.05, 0.01) && k.sn > 1 && k.sn < 1.6, k.sn.toFixed(2));
  await kur({ gecikme: 9000, yukle: false }); k = D.k; k.cal('a'); await ilerle(8); bak('çok gecikirse zaman akıyor', yakin(k.sn, 4, 0.2), k.sn.toFixed(2)); await ilerle(3); bak('geç gelen dosya akışa yetişiyor', bant().length === 1 && yakin(k.sn, 7, 0.3), k.sn.toFixed(2));
});
adim('iki kez cal, dur sırasında cal, kaldığı yerden', async () => {
  await kur(); const { k } = D; k.cal('a'); k.cal('a'); await ilerle(3); bak('iki kez cal: tek bant', bant().length === 1 && yakin(k.sn, 3)); k.cal('a'); await ilerle(1); bak('yeniden cal baştan', bant().length === 1 && yakin(k.sn, 1), k.sn.toFixed(2));
  const s = bant()[0]; k.cal('a', { bastan: false }); await ilerle(1); bak('çalarken bastan=false dokunmuyor', bant()[0] === s && yakin(k.sn, 2));
  k.dur(1.2); bak('dur: calan hemen null, sn yerinde', k.calan === null && yakin(k.sn, 2), k.sn.toFixed(2)); await ilerle(0.4); const g = bantKazanc(); bak('dur yumuşak sönüyor', g > 0.05 && g < 0.6, g.toFixed(3)); k.cal('b'); await ilerle(0.5); bak('dur sırasında cal: b çalıyor', k.calan === 'b' && k.sn > 0.2 && bant().some((x) => x !== s)); await ilerle(3); bak('eski bant söküldü', bant().length === 1 && k.sayac.bant === 1);
  k.cal('a', { bastan: false }); await ilerle(1); bak('a kaldığı yerden', yakin(k.sn, 3, 0.2), k.sn.toFixed(2)); k.dur(0); await ilerle(0.2); bak('dur(0) hemen', bant().length === 0); k.cal('a'); await ilerle(1 / 30); k.dur(0.1); await ilerle(0.6); bak('başlar başlamaz dur: ses kalmadı', bant().length === 0 && k.calan === null);
  k.cal('a'); await ilerle(1); k.dur(3); k.dur(0.1); await ilerle(0.5); bak('ikinci dur daha çabuk bitiriyor', bant().length === 0); k.cal('yok'); k.dur(NaN); bak('tanınmayan parça sessiz geçer', k.calan === null); k.cal('a'); await ilerle(21); k.cal('a', { bastan: false }); await ilerle(1); bak('bitmiş yüz bastan=false ile baştan', yakin(k.sn, 1), k.sn.toFixed(2));
});
adim('teyp sesleri', async () => {
  await kur(); const { k, s } = D; for (const ad of ['tus', 'cevir', 'bitti']) { const n = k.efekt(ad), e = k.sayac.tek; bak(`${ad}: ses var, süresi mantıklı`, n > 0.05 && n < 3 && e > 1, `${n} sn, ${e} ses`); await ilerle(n + 0.4); bak(`${ad}: ${n} sn içinde bitti, söküldü`, k.sayac.tek === 0, k.sayac.tek); }
  k.efekt('kapi'); bak('kapı ses.js’ten', s.kapi === 1 && k.sayac.tek === 0); delete D.ctx.ses.kapiSesi; k.efekt('kapi'); bak('kapiSesi yoksa kodla', k.sayac.tek > 0); bak('tanınmayan efekt 0', k.efekt('zil') === 0); await ilerle(1); bak('uyarı yok', uyarilar.length === 0, uyarilar.join());
});
adim('birak', async () => {
  await kur(); const { k, s } = D; for (let i = 0; i < 6; i++) { k.cal(i % 2 ? 'a' : 'b', { dongu: i > 2 }); k.efekt('tus'); await ilerle(0.5); k.dur(0.2); await ilerle(0.6); } bak('altı çalıştan sonra yalnız ortak zincir bağlı', sizinti() === 6, sizinti()); k.cal('a'); await ilerle(2); k.kis(1); k.efekt('cevir'); k.dur(5); k.cal('b', { dongu: true }); await ilerle(1); bak('birak öncesi düğümler bağlı', sizinti() > 5, sizinti()); k.birak();
  bak('bağlı düğüm kalmadı', sizinti() === 0, sizinti()); await ilerle(1, { kare: false }); bak('çalan kaynak kalmadı', s.B.ctx.calan.size === 0, s.B.ctx.calan.size); bak('zamanlayıcı ve dinleyici kalmadı', isler.size === 0 && dinleyen.size === 0, `${isler.size} ${dinleyen.size}`); bak('bellek boş', k.sayac.tampon.length === 0);
  await ilerle(1); bak('birak sonrası guncelle güvenli', k.calan === null && k.sn === 0); k.cal('a'); await ilerle(2); bak('birak sonrası yeniden çalıyor', k.calan === 'a' && bant().length === 1 && yol(bant()[0]).k > 0.1);
  await kur({ gecikme: 500, yukle: false }); D.k.cal('a'); await ilerle(0.2); D.k.birak(); await ilerle(2); bak('yüklenirken birak: geç gelen dosya tutulmuyor', D.k.sayac.tampon.length === 0 && D.k.calan === null && isler.size === 0);
});

for (const [ad, f] of ADIM) { const h0 = hata; try { await f(); } catch (h) { hata++; process.exitCode = 1; console.log('  ✗ HATA', h?.stack?.split('\n').slice(0, 3).join(' | ')); } if (tiklar.length) { hata++; process.exitCode = 1; console.log('  ✗ tık:', tiklar.slice(0, 3).join('; ')); } console.log(hata === h0 ? '✓' : '✗', ad); }
console.log(hata ? `${hata} hata, ${gecen} geçti` : `hepsi geçti (${gecen} denetim)`);
