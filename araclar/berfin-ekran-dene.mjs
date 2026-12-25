// ornek/berfin-ekran.js denemesi (tarayıcısız, sahte DOM, ~1 sn): sözlerin çözülmesi, süre, art arda çağrı, seçenek tuşlarının yutulması, kapat, gizliyken bekleme,
// değişmeyen değerde DOM'a yazmama, telefonda yer hesabı. Görünüş: araclar/berfin-ekran-onizleme.html
//   node araclar/berfin-ekran-dene.mjs
let yazma = 0;
const olayli = (o) => { o.din = []; o.addEventListener = (t, f, s) => { o.din.push({ t, f, y: s === true || !!s?.capture }); }; o.removeEventListener = (t, f, s) => { const y = s === true || !!s?.capture; o.din = o.din.filter((d) => !(d.t === t && d.f === f && d.y === y)); }; return o; };
class Oge {
  constructor(tur) {
    olayli(this); this.tagName = tur.toUpperCase(); this.id = ''; this.cocuk = []; this.parentElement = null; this.oz = {}; this.metin = ''; this.kutu = null; const sinif = new Set(), s0 = {}; this.sinif = sinif;
    this.style = new Proxy({ setProperty(a, v) { yazma++; s0[a] = v; } }, { get: (t, a) => t[a] ?? s0[a] ?? '', set: (t, a, v) => { yazma++; s0[a] = v; return true; } });
    this.classList = { add: (...c) => { yazma++; c.forEach((q) => sinif.add(q)); }, remove: (...c) => { yazma++; c.forEach((q) => sinif.delete(q)); }, toggle: (q, v = !sinif.has(q)) => { yazma++; v ? sinif.add(q) : sinif.delete(q); return v; }, contains: (q) => sinif.has(q) };
  }
  set className(v) { this.sinif.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => this.sinif.add(c)); } get className() { return [...this.sinif].join(' '); }
  get textContent() { return this.metin + this.cocuk.map((c) => c.textContent).join(''); } set textContent(v) { yazma++; for (const c of this.cocuk) c.parentElement = null; this.cocuk = []; this.metin = String(v); }
  set innerHTML(v) { yazma++; this.textContent = ''; if (v) { const e = new Oge('svg'); this.appendChild(e); } }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, once) { c.parentElement?.cocuk.splice(c.parentElement.cocuk.indexOf(c), 1); const i = once ? this.cocuk.indexOf(once) : -1; i < 0 ? this.cocuk.push(c) : this.cocuk.splice(i, 0, c); c.parentElement = this; return c; }
  get firstChild() { return this.cocuk[0] ?? null; } get nextSibling() { const k = this.parentElement?.cocuk ?? []; return k[k.indexOf(this) + 1] ?? null; }
  setAttribute(a, v) { yazma++; this.oz[a] = v; } get offsetWidth() { return 200; } get offsetHeight() { return 110; }
  getBoundingClientRect() { const [l, t, w, h] = this.kutu ?? [0, 0, 0, 0]; return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h }; }
  *hepsi() { yield this; for (const c of this.cocuk) yield* c.hepsi(); }
}
const kok = new Oge('html'), bas = new Oge('head'), govde = new Oge('body'); kok.appendChild(bas); kok.appendChild(govde);
const kimlik = (id) => [...kok.hepsi()].find((e) => e.id === id) ?? null, W = olayli(globalThis), belge = { documentElement: kok, head: bas, body: govde, activeElement: null, createElement: (t) => new Oge(t), createTextNode: (v) => { const e = new Oge('#text'); e.metin = v; return e; }, getElementById: kimlik,
  querySelectorAll: (s) => s.split(',').flatMap((q) => { const [ana, alt] = q.split('>'), e = kimlik(ana.replace('#', '')); return !e ? [] : alt ? e.cocuk.filter((c) => c.tagName === alt.toUpperCase()) : [e]; }) };
let titresim = 0;
for (const [a, v] of Object.entries({ document: belge, innerWidth: 1366, innerHeight: 768, navigator: { vibrate: () => titresim++ } })) Object.defineProperty(globalThis, a, { value: v, configurable: true, writable: true });
const zamanla = globalThis.setTimeout; globalThis.setTimeout = (f, ms) => { const n = zamanla(f, ms); n.unref?.(); return n; };
const kur = (id, tur, kutu, ust = govde) => { const e = new Oge(tur); e.id = id; e.kutu = kutu; ust.appendChild(e); return e; };
// tuş: önce pencerenin yakalama dinleyicileri, sonra kabarma evresi (kip.js ve öbürleri orada)
const tus = (code, ek = {}) => { let durdu = false; const e = { type: 'keydown', code, repeat: false, onlendi: false, preventDefault() { this.onlendi = true; }, stopImmediatePropagation() { durdu = true; }, ...ek }; for (const y of [true, false]) for (const d of [...W.din]) if (!durdu && d.t === 'keydown' && d.y === y) d.f(e); return e; };
const bas_ = (el, tur = 'pointerdown', ek = {}) => { const e = { type: tur, detail: 1, preventDefault() {}, stopPropagation() {}, ...ek }; for (const d of [...el.din]) if (d.t === tur) d.f(e); };
const oyun = []; addEventListener('keydown', (e) => oyun.push(e.code)); // kip.js'in yerine

const { ekranKur, okumaSuresi, sozYer, secYer } = await import('../ornek/berfin-ekran.js');
let harita = false; const ctx = { harita: { acikMi: () => harita } }, E = ekranKur(ctx, { mobil: false });
let iyi = 0, kotu = 0; const bak = (ad, v, ek = '') => { v ? iyi++ : kotu++; console.log(`${v ? 'TAMAM' : 'HATA '} ${ad}${ek !== '' ? ` (${ek})` : ''}`); };
const bekle = () => new Promise((r) => setImmediate(r)), izle = (s) => { const o = { bitti: false, v: undefined }; s.then((v) => { o.bitti = true; o.v = v; }); return o; };
const akit = async (sn, dt = 0.05) => { for (let t = 0; t < sn - 1e-9; t += dt) E.guncelle(dt); await bekle(); };
const metinler = () => kimlik('bfSoz').cocuk.filter((e) => e.sinif.has('gor')).map((e) => e.textContent);

bak('başta hiçbir şey görünmüyor', E.gorunen === null);
// ---- süre ----
bak('okuma süresi: en az 2,2 sn, uzadıkça artar', okumaSuresi('Hah.') === 2.2 && okumaSuresi('x'.repeat(70)) > 4.4 && okumaSuresi('x'.repeat(70)) < 5, okumaSuresi('x'.repeat(70)).toFixed(2));
{ const s = izle(E.soyle({ ad: 'Berfin', renk: '#f3b79c', yazi: 'Bir, iki. Hah.' })); await akit(2.1); const a = s.bitti; await akit(0.2); bak('kısa söz 2,2 sn sonra çözülür', !a && s.bitti && s.v === true); await akit(0.6); bak('söz bitince ekrandan kalkar', E.gorunen === null && !metinler().length); }
{ const s = izle(E.soyle({ yazi: 'Ne kadar', sn: 5 })); await akit(4.8); const a = s.bitti; await akit(0.3); bak('verilen süreye uyar (5 sn)', !a && s.bitti); }
bak('boş söz beklemez', (await E.soyle({ yazi: '' })) === true && E.gorunen === null);
// ---- art arda ----
{ const a = izle(E.soyle({ ad: 'Berfin', yazi: 'Birinci' })); await akit(0.5); const b = izle(E.soyle({ ad: 'Cemal', yazi: 'İkinci' })); await bekle(); bak('yeni söz gelince eskisi askıda kalmaz (false)', a.bitti && a.v === false && !b.bitti && metinler().join() === 'Cemalİkinci', metinler().join(' | '));
  bak('kasetten gelen ses simgeli, Berfin simgesiz', kimlik('bfSoz').cocuk.find((e) => e.sinif.has('gor')).cocuk[0].cocuk[0].tagName === 'SVG'); E.soyle({ ad: 'Berfin', kim: 'berfin', yazi: 'x' }); bak('  Berfin', kimlik('bfSoz').cocuk.find((e) => e.sinif.has('gor')).cocuk[0].cocuk[0].tagName === '#TEXT'); }
{ const L = []; for (let i = 0; i < 40; i++) L.push(izle(E.soyle({ yazi: `söz ${i}` }))); await bekle(); bak('40 söz üst üste: ilk 39 çözüldü, ekranda tek satır', L.slice(0, 39).every((o) => o.bitti) && !L[39].bitti && metinler().join() === 'söz 39'); E.kapat(); await bekle(); bak('kapat: süren söz çözülür, ekran boşalır', L[39].bitti && L[39].v === false && E.gorunen === null); }
// ---- seçenek ----
const secenekli = async (sn) => { oyun.length = 0; const s = izle(E.sec(['Virajdı.', 'Yolun canı sıkılmış.'], sn)); await akit(0.3); return s; };
{ const s = await secenekli(8), e = tus('Digit2'); await bekle(); bak('2 tuşu ikinci seçeneği seçer; oyun tuşu görmez', s.v === 1 && e.onlendi && !oyun.length); tus('Digit2'); bak('seçimden sonra tuş yine oyunun', oyun.join() === 'Digit2'); }
{ const s = await secenekli(8); tus('Numpad1'); await bekle(); bak('sayı takımındaki 1 de seçer', s.v === 0); }
{ const s = await secenekli(8); for (const k of ['KeyW', 'KeyA', 'KeyF', 'Space', 'Digit3', 'KeyH']) tus(k); tus('Digit1', { altKey: true }); await bekle(); bak('sürüş tuşları, 3 ve Alt+1 oyuna geçer, seçim sürer', oyun.length === 7 && !s.bitti, oyun.join(' ')); belge.activeElement = { tagName: 'INPUT' }; tus('Digit1'); belge.activeElement = null; await bekle(); bak('yazı alanında yazılan 1 seçim yapmaz', !s.bitti);
  tus('Digit1', { repeat: true }); await bekle(); bak('basılı kalan tuş (tekrar) seçmez ama yutulur', !s.bitti && oyun.filter((k) => k === 'Digit1').length === 2); E.kapat(); await bekle(); bak('kapat: seçenek 0 ile çözülür, tuş dinleyicisi kalkar', s.v === 0 && !W.din.some((d) => d.t === 'keydown' && d.y)); }
{ oyun.length = 0; const s = izle(E.sec(['a', 'b'], 8)); E.guncelle(0.05); tus('Digit2'); await bekle(); bak('ilk 0,25 sn dokunuş ve tuş sayılmaz', !s.bitti && !oyun.length); await akit(7.8); const a = s.bitti; await akit(0.3); bak('süre dolunca 0', !a && s.v === 0); }
{ const s = await secenekli(8), d = kimlik('bfSec').cocuk.filter((e) => e.tagName === 'BUTTON'); bas_(d[1]); bas_(d[1], 'click'); await bekle(); bak('dokununca seçer, titrer, ikinci olay sayılmaz', s.v === 1 && titresim > 0); }
{ const a = izle(E.sec(['a', 'b'])), b = izle(E.sec(['c', 'd'])); await bekle(); bak('art arda seçenek: ilki 0 ile çözülür, tek dinleyici kalır', a.v === 0 && !b.bitti && W.din.filter((d) => d.t === 'keydown' && d.y).length === 1); E.kapat(); }
{ E.soyle({ ad: 'Berfin', yazi: 'Viraj mıydı sence?', sn: 1 }); await akit(1.1); const s = izle(E.sec(['Evet', 'Hayır'], 8)); await akit(3); bak('soru, seçenekler dururken ekranda kalır', metinler().join() === 'BerfinViraj mıydı sence?'); tus('Digit1'); await akit(0.4); bak('cevap verilince soru da kalkar', s.v === 0 && E.gorunen === null); }
bak('boş seçenek listesi beklemez', (await E.sec([])) === 0); { const s = izle(E.sec(['a', 'b'], 0)); await akit(40, 0.5); bak('süresiz seçenek (0) kendiliğinden kapanmaz', !s.bitti); E.kapat(); }
// ---- gizliyken ----
for (const [ad, ac, kapa] of [['menü', () => kok.classList.add('menu-acik'), () => kok.classList.remove('menu-acik')], ['harita', () => { harita = true; }, () => { harita = false; }], ['konuşma', () => kok.classList.add('konusma-acik'), () => kok.classList.remove('konusma-acik')], ['telefon', () => { (kimlik('telefon') ?? kur('telefon', 'div')).style.display = 'flex'; }, () => { kimlik('telefon').style.display = 'none'; }]]) {
  if (!kimlik('telefon')) { kur('telefon', 'div').style.display = 'none'; } const s = izle(E.soyle({ yazi: 'Bekler', sn: 2 })), q = izle(E.sec(['a', 'b'], 3)); await akit(0.5); ac(); oyun.length = 0; await akit(6); tus('Digit1'); await bekle(); const a = !s.bitti && !q.bitti && oyun.length === 1; kapa(); await akit(3); bak(`${ad} açıkken süre bekler, tuş oyuna geçer; kapanınca sürer`, a && s.bitti && q.bitti); E.kapat();
}
// ---- bölüm, yönerge, kaset ----
{ const s = izle(E.bolum('A yüzü', 'Yol havası')); await akit(2.8); const a = !s.bitti && E.gorunen.bolum === 'Yol havası' && kok.classList.contains('bf-bolum'); await akit(0.4); bak('bölüm adı 3 sn durur, sonra çekilir', a && s.bitti && E.gorunen === null && !kok.classList.contains('bf-bolum')); }
E.ipucu('Arabadan in'); bak('yönerge görünür', E.gorunen.ipucu === 'Arabadan in'); E.ipucu(null); bak('yönerge kalkar', E.gorunen === null);
{ let n = 0; const k = kimlik('bfKaset'), veri = (sn) => ({ yuz: 'a', ad: 'Saray yolu', sn, sure: 96 }); E.kaset(veri(10)); bas_(k); bak('kasetDokun yokken dokunuş geçer', n === 0 && !k.classList.contains('dokunur')); E.kasetDokun = () => n++; bas_(k); bas_(k, 'click'); bak('kasete dokununca olay bir kez', n === 1 && k.classList.contains('dokunur')); E.kasetDokun = null;
  for (let i = 0; i < 20; i++) { E.kaset(veri(10 + i / 60)); E.guncelle(1 / 60); } bak('çalarken makaralar döner', !k.classList.contains('duruk')); for (let i = 0; i < 60; i++) { E.kaset(veri(10.4)); E.guncelle(1 / 60); } bak('sn yerinde sayınca makaralar durur', k.classList.contains('duruk'));
  yazma = 0; for (let i = 0; i < 600; i++) { E.kaset(veri(10.4)); E.guncelle(1 / 60); } bak('değer değişmezken 600 karede DOM\'a yazma yok', yazma === 0, yazma); yazma = 0; for (let i = 0; i < 600; i++) { E.kaset(veri(20 + i / 60)); E.guncelle(1 / 60); } bak('çalan kaset 10 saniyede en çok 30 yazma', yazma <= 30, yazma);
  yazma = 0; const s = izle(E.sec(['a', 'b'], 10)); yazma = 0; for (let i = 0; i < 480; i++) { E.kaset(veri(30 + i / 60)); E.guncelle(1 / 60); } bak('seçenek süresi 8 saniyede en çok 80 yazma', yazma <= 80 && !s.bitti, yazma); E.kapat(); bak('kapat kaseti de kaldırır', E.gorunen === null); E.kaset(veri(1)); bak('kapat sonrası yeniden kullanılır', !!E.gorunen.kaset); E.kaset(null); }
// ---- #ustOrta ve telefon düzeni ----
{ const orta = kur('ustOrta', 'div'), bildirim = kur('bildirim', 'div', null, orta); E.kaset({ yuz: 'a', ad: 'x' }); bak('bilgisayarda kaset sıraya girmez', kimlik('bfKasetKap').parentElement.id === 'bfKat'); E.kaset(null); kok.classList.add('dok-acik'); innerWidth = 844; innerHeight = 390; E.kaset({ yuz: 'a', ad: 'x' }); E.ipucu('y');
  bak('telefonda sıra: kaset, yönerge, bildirim', orta.cocuk.map((e) => e.id).join() === 'bfKasetKap,bfIpucu,bildirim', orta.cocuk.map((e) => e.id).join()); void bildirim; E.kapat(); innerWidth = 390; innerHeight = 844; E.kaset({ yuz: 'a', ad: 'x' }); bak('dik telefonda kaset kendi yerinde', kimlik('bfKasetKap').parentElement.id === 'bfKat'); E.kapat(); }
// ekran-yerlesim.mjs 844x390 arac çıktısındaki kutular (çentikli), 667x375 çentiksiz
const kutu = (l, r, t, b) => ({ l: l - 4, r: r + 4, t: t - 4, b: b + 4 }), carp = (k, e) => k.l < e.r && k.r > e.l && k.t < e.b && k.b > e.t;
const EKR = { '844×390': [844, 390, [[59, 223, 199, 363], [59, 219, 147, 195], [631, 715, 255, 359], [725, 785, 219, 359], [487, 617, 311, 359], [569, 617, 253, 301], [649, 697, 193, 241]], [[571, 675, 4, 126], [685, 789, 6, 110], [685, 789, 132, 180], [59, 312, 6, 93]]], '667×375': [667, 375, [[12, 169, 212, 369], [12, 176, 154, 202], [487, 571, 264, 365], [595, 655, 230, 365], [357, 487, 317, 365], [439, 487, 259, 307], [519, 567, 202, 250]], [[441, 545, 4, 126], [555, 659, 6, 110], [555, 659, 132, 180], [12, 212, 6, 93]]] };
for (const [ad, [w, h, alt, ust]] of Object.entries(EKR)) {
  const A = alt.map((k) => kutu(...k)), U = ust.map((k) => kutu(...k)), y = sozYer(w, h, true, A), s = y && { l: y.orta - y.en / 2, r: y.orta + y.en / 2, b: h - y.alt, t: h - y.alt - 58 };
  bak(`${ad}: altyazı düğmelere binmez`, !!s && !A.some((e) => carp(s, e)) && s.t > h * 0.6, y && `alt ${y.alt}, orta ${y.orta}, en ${y.en}`);
  const z = secYer(w, h, 104, [...A, ...U, s]), q = z && { l: z.orta - z.en / 2, r: z.orta + z.en / 2, b: h - z.alt, t: h - z.alt - 104 }; bak(`${ad}: seçenekler düğmelere, kadrana, altyazıya binmez; sağ başparmağa yakın`, !!q && ![...A, ...U, s].some((e) => carp(q, e)) && q.r > w * 0.72 && q.l > w * 0.45, z && `alt ${z.alt}, sağ kenar ${q.r}`);
}
{ const y = sozYer(1366, 768, false, [kutu(8, 360, 703, 748), kutu(1190, 1358, 687, 752)]); bak('1366×768: altyazı tam ortada, "F" yazısının üstünde', y.orta === 683 && y.alt >= 66 && y.alt < 100, `alt ${y.alt}, orta ${y.orta}, en ${y.en}`); }
console.log(`berfin-ekran: ${iyi} tamam, ${kotu} hata`); process.exit(kotu ? 1 : 0);
