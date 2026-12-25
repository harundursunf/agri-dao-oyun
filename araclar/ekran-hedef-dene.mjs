// Sürüş ekranının hedef kartı (ornek/surus-ekran.js): tarayıcısız deneme, küçük sahte DOM ve sahte yol tarifi ile (1–2 sn).
//   node araclar/ekran-hedef-dene.mjs
// Her durumda 1000 kare (60 FPS, araba 15 m/sn) koşar; kartta ne yazdığını, kaç DOM yazması yapıldığını ve kare başına süreyi yazar.
import { performance } from 'node:perf_hooks';

// ---- sahte DOM: yalnız surus-ekran.js'in kullandığı kadarı; her yazma sayılır ----
let yazma = 0;
class Oge {
  constructor(tur) {
    this.tur = tur; this.cocuk = []; this.ust = null; this._id = ''; this._yazi = ''; this.oz = {}; this.dinle = {}; this.dataset = {};
    const s = new Set(); this.sinif = s;
    this.classList = { add: (...a) => { yazma++; a.forEach((x) => s.add(x)); }, remove: (...a) => { yazma++; a.forEach((x) => s.delete(x)); }, toggle: (a, v) => { yazma++; (v ?? !s.has(a)) ? s.add(a) : s.delete(a); }, contains: (a) => s.has(a) };
    this.style = new Proxy({}, { set: (o, k, v) => { yazma++; o[k] = v; return true; } });
  }
  set id(v) { this._id = v; } get id() { return this._id; }
  set className(v) { this.sinif.clear(); v.split(' ').forEach((x) => x && this.sinif.add(x)); }
  get textContent() { return this._yazi + this.cocuk.map((c) => c.textContent).join(''); }
  set textContent(v) { yazma++; this._yazi = String(v); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] ?? null; }
  setAttribute(a, v) { yazma++; this.oz[a] = v; if (a === 'class') this.className = v; }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, once) { yazma++; if (c.ust) c.ust.cocuk.splice(c.ust.cocuk.indexOf(c), 1); c.ust = this; const i = once ? this.cocuk.indexOf(once) : -1; if (i < 0) this.cocuk.push(c); else this.cocuk.splice(i, 0, c); return c; }
  addEventListener(o, f) { (this.dinle[o] ??= []).push(f); }
  click() { for (let e = this; e; e = e.ust) for (const f of e.dinle.click ?? []) f({ target: this }); }
  bul(f) { if (f(this)) return this; for (const c of this.cocuk) { const q = c.bul(f); if (q) return q; } return null; }
  querySelector(s) { const p = [...s.matchAll(/\[([\w-]+)="([\w-]+)"\]/g)].map((m) => [m[1], m[2]]); return this.bul((e) => p.some(([a, v]) => e.oz[a] === v)); }
}
function sayfa() {
  const kok = new Oge('html'), body = new Oge('body'); kok.appendChild(body);
  const ekle = (id, ust = body) => { const e = new Oge('div'); e.id = id; ust.appendChild(e); return e; };
  for (const id of ['ust', 'rotaBilgi', 'santiyeHud', 'bildirim', 'etkilesim', 'gosterge', 'taksiKart', 'soforKart', 'otobusKart']) ekle(id);
  globalThis.document = { documentElement: kok, body, createElement: (t) => new Oge(t), createElementNS: (n, t) => new Oge(t), getElementById: (id) => kok.bul((e) => e.id === id) };
  return { kok, body, ekle };
}
const { surusEkranKur, uzakYazi, sureYazi, donusCoz, rotaOlc } = await import('../ornek/surus-ekran.js');
const { ILCE, ILCE_KAPI_DURAK, ilceAdi } = await import('../ornek/ilce.js');

// ---- sahte yol tarifi: önce doğuya, sonra hedefe dönen iki kollu yol (navigasyon.js arayüzü) ----
function navYap(konum) {
  let h = null, kurulan = 0;
  const kalan = () => { const k = konum(); return Math.abs(h.x - k.x) + Math.abs(h.z - k.z); };
  return {
    kurulan: () => kurulan, hedefAyarla(q) { h = { ...q }; kurulan++; }, iptal(oyuncu) { const e = h; h = null; if (oyuncu) e?.iptalde?.(); }, aktif: () => !!h, kartGizle() {}, erken: 0, // erken: yol hedefe bu kadar kala bitiyor (yoldan uzak yer)
    durum() { if (!h) return null; const k = konum(), m = Math.abs(h.x - k.x); return { hedef: { ...h }, kalan: kalan(), nokta: 20, sapti: false, donus: m > 10 ? { ok: '↱', ne: 'sağa dön', mesafe: m, yazi: '', aci: 1.5, tip: 'kavsak' } : { ok: '↑', yazi: 'Yolu izle', aci: 0, tip: 'duz' } }; },
    adim() { if (h) { const k = konum(); if (Math.hypot(h.x - k.x, h.z - k.z) < Math.max(22, this.erken)) h = null; } },
  };
}

let kusur = 0;
const bak = (ad, kosul, ek = '') => { if (!kosul) { kusur++; console.log(`   KUSUR: ${ad} ${ek}`); } };
const gor = (e) => { for (let q = e; q; q = q.ust) if (q.style.display === 'none') return false; return true; };
function kartYazi() {
  const kart = document.getElementById('seKart'); if (!kart || !gor(kart)) return '(kart yok, yalnız saat)';
  const al = (c) => { const e = kart.bul((q) => q.sinif.has(c)); return e && gor(e) ? e.textContent : ''; }, ok = kart.bul((q) => q.sinif.has('seOk'));
  const o = al('seUzak') ? `ok ${ok.style.transform && ok.style.transform !== 'none' ? ok.style.transform : 'simge'}` : 'ok yok';
  return [`[${kart.oz['data-kaynak']}]`, al('seAd'), al('seSira'), al('seSure') && `süre ${al('seSure')}`, '|', al('seUzak'), al('seDonus') && `(${al('seDonus')})`, `{${o}}`, '|', al('seYazi'), al('seDetay') && `| ${al('seDetay')}`, al('seIki') && `| 2. satır: ${al('seIki')}`].filter(Boolean).join(' ');
}

// durum(ad, kur, { kare, sonra }): kur(D) kaynakları koyar; kare(i, D) her karede (adım değiştirme); sonra(D) denetler
function durum(ad, kur, { kare = null, sonra = null, n = 1000, hiz = 15 } = {}) {
  const S = sayfa(), k = { x: 0, y: 1900, z: 0, yon: Math.PI / 2, hiz }; // doğuya (+x) gider
  const D = { S, k, ctx: { kip: { aktifAd: 'arac', konum: () => k }, d: { surus: { yakit: 80 } }, girdi: { tuslar: new Set(), tusuAldi(t) { return this.tuslar.has(t); } }, kamera: null }, isler: { etkin: null, hedef: () => null }, gorev: null, rota: null };
  D.ctx.nav = navYap(() => k); kur(D);
  const E = surusEkranKur(D.ctx, { isler: D.isler, gorevler: () => D.gorev, oyunUi: { etkinRota: () => D.rota }, sehirHedef: { x: 0, z: 0, ad: 'İshak Paşa Sarayı' }, akaryakit: { x: 900, z: 300 } });
  D.E = E; bak('ctx.ekranHikaye ve ctx.surusEkran kuruldu', D.ctx.ekranHikaye === true && D.ctx.surusEkran === E);
  E.guncelle(0.3, k); const ilk = kartYazi(), once = yazma; let sure = 0, enUzun = 0;
  for (let i = 0; i < n; i++) {
    k.x += (D.dur ? 0 : hiz) / 60; D.ctx.nav?.adim?.(); kare?.(i, D);
    const t = performance.now(); E.guncelle(1 / 60, k); const s = performance.now() - t; sure += s; if (i > 50 && s > enUzun) enUzun = s;
    D.ctx.girdi.tuslar.clear();
  }
  const say = yazma - once, ort = sure / n;
  console.log(`\n${ad}\n   ilk: ${ilk}\n   son: ${kartYazi()}\n   ${n} karede ${say} DOM yazması · kare başına ${ort.toFixed(4)} ms (en uzun ${enUzun.toFixed(2)})`);
  bak('kare başına ≤ 0,1 ms', ort <= 0.1, ort.toFixed(3)); bak('1000 karede ≤ 700 yazma', say <= 700 * (n / 1000), String(say));
  D.ilk = ilk; D.son = kartYazi(); sonra?.(D); return D;
}
const icerir = (D, ne, y) => bak(`"${y}" yazmalı`, D[ne].includes(y), `→ ${D[ne]}`);
const hikaye = (d) => ({ durum: () => (typeof d === 'function' ? d() : d) });
const G = { ad: 'Kayıp mektup', adim: 1, adimSayisi: 5, yazi: 'Çay ocağına git', hedef: { x: 600, z: 400, ad: 'Çay ocağı' }, ilce: ILCE, kalanSure: null };

console.log(`ilçe: ${ILCE}`);
durum('1. hikâye yok, iş yok', () => {}, { sonra: (D) => { icerir(D, 'son', 'kart yok'); bak('sabit hedef adı yok', !document.getElementById('seKart').textContent.includes('İshak')); } });
durum('2. durum() null', (D) => { D.ctx.hikaye = hikaye(null); }, { sonra: (D) => icerir(D, 'son', 'kart yok') });
const uyari = console.warn; let uyariSay = 0; console.warn = () => { uyariSay++; };
durum('3. durum() hata fırlatıyor', (D) => { D.ctx.hikaye = hikaye(() => { throw new Error('deneme'); }); }, { sonra: (D) => { icerir(D, 'son', 'kart yok'); bak('uyarı bir kez', uyariSay === 1, String(uyariSay)); } });
durum('4. durum işlev değil', (D) => { D.ctx.hikaye = { durum: 5 }; }, { sonra: (D) => icerir(D, 'son', 'kart yok') });
console.warn = uyari;
for (const [ad, d, bekle] of [['boş nesne', {}, 'kart yok'], ['yalnız ad', { ad: 'Kayıp mektup' }, 'Kayıp mektup'], ['yalnız yazı', { yazi: 'Bekle' }, 'Görev'], ['bozuk hedef', { ad: 'Kayıp mektup', yazi: 'Bak', hedef: { x: 'a' }, adim: NaN, adimSayisi: null, ilce: 42, kalanSure: 'x' }, 'ok yok'], ['yalnız hedef', { hedef: { x: 500, z: 0 } }, '500 m']])
  durum(`5. eksik alan: ${ad}`, (D) => { D.ctx.hikaye = hikaye(d); }, { n: 60, sonra: (D) => { icerir(D, 'ilk', bekle); bak('undefined / NaN yazmaz', !/undefined|NaN|null/.test(D.ilk + D.son)); } });
{ // araba 1000 karede 250 m gider; adım her 200 karede bir ilerler
  const adimlar = [G, { ...G, adim: 2, yazi: 'Mektubu al', hedef: { x: 900, z: -300, ad: 'Postane' } }, { ...G, adim: 3, yazi: 'Eve dön', hedef: { x: -500, z: 0, ad: 'Ev' } }, { ...G, adim: 4, yazi: 'Komşuyla konuş', hedef: null }, { ...G, adim: 5, yazi: 'Tepeye çık', hedef: { x: 250, z: 5, ad: 'Tepe' } }];
  let i5 = 0; const gorulen = [];
  durum('6. 5 adımlı görev', (D) => { D.ctx.hikaye = hikaye(() => adimlar[i5]); }, { kare: (i, D) => { if (i % 200 === 199) { gorulen.push(`${kartYazi()} · yol çizgisi ${D.ctx.nav.durum()?.hedef.ad ?? 'yok'}`); i5 = Math.min(4, i5 + 1); } }, sonra: (D) => {
    gorulen.forEach((g) => console.log(`   adım → ${g}`));
    bak('her adım göründü', gorulen.every((g, j) => g.includes(`${j + 1}/5`))); bak('hedefsiz adımda çizgi yok', gorulen[3].includes('yol çizgisi yok'));
    bak('yol en çok adım başına bir kez kurulur', D.ctx.nav.kurulan() === 4, String(D.ctx.nav.kurulan())); bak('hedefe 100 m kala vurgu', document.getElementById('seKart').sinif.has('yakin'));
  } });
}
{ let kal = 20; durum('7. süreli adım (kalanSure 20 sn)', (D) => { D.ctx.hikaye = hikaye(() => ({ ...G, kalanSure: kal })); }, { kare: () => { kal -= 1 / 60; }, sonra: (D) => { icerir(D, 'ilk', 'süre 0:20'); icerir(D, 'son', 'süre 0:04'); bak('son 15 sn kırmızı', document.getElementById('seKart').bul((q) => q.sinif.has('seSure')).sinif.has('az')); } }); }
{ const komsu = ILCE_KAPI_DURAK[0];
  durum(`8. hedef başka ilçede (${komsu.ilce})`, (D) => { D.k.x = komsu.x - 3000; D.k.z = komsu.z - 500; D.ctx.hikaye = hikaye({ ...G, ilce: komsu.ilce }); }, { sonra: (D) => { icerir(D, 'son', `${ilceAdi(komsu.ilce)} yoluna git`); bak('yol çizgisi kapıya', D.ctx.nav.durum()?.hedef.x === komsu.x); } });
  durum('8b. hedef uzak ilçede (merkez)', (D) => { D.ctx.hikaye = hikaye({ ...G, ilce: 'merkez' }); }, { sonra: (D) => { icerir(D, 'son', 'git'); bak('undefined yazmaz', !D.son.includes('undefined')); } }); }
durum('9. oyuncunun hedefi varken görev geliyor', (D) => { D.gelen = null; D.ctx.hikaye = hikaye(() => D.gelen); D.ctx.nav.hedefAyarla({ x: 200, z: 0, ad: 'Eczane' }); }, { kare: (i, D) => {
  if (i === 100) { icerir({ ilk: kartYazi() }, 'ilk', 'Eczane'); D.gelen = G; }
  if (i === 200) { D.orta = kartYazi(); bak('oyuncunun hedefi ezilmedi', D.ctx.nav.durum()?.hedef.ad === 'Eczane'); }
}, sonra: (D) => { console.log(`   arada: ${D.orta}`); icerir({ orta: D.orta }, 'orta', 'Kayıp mektup'); icerir({ orta: D.orta }, 'orta', '2. satır: Eczane'); bak('Eczane bitince görevin yolu kuruldu', D.ctx.nav.durum()?.hedef.ad === 'Çay ocağı', String(D.ctx.nav.durum()?.hedef.ad)); } });
{ const etkin = { asama: 'teslim', alis: { ad: 'Fırın' }, teslim: { ad: '', x: 500, z: 300 }, yuk: { ad: 'Ekmek' }, sure: 90 };
  const isKoy = (D) => { D.isler.etkin = etkin; D.isler.hedef = () => etkin.teslim; D.rota = [[0, 0], [200, 0], [400, 0], [500, 0], [500, 150], [500, 300]]; };
  durum('10. yalnız iş (kurye, dönüşlü rota)', isKoy, { sonra: (D) => { icerir(D, 'ilk', 'sonra sağa'); icerir(D, 'ilk', '800 m'); icerir(D, 'son', 'süre 1:14'); } });
  durum('11. iş + görev birlikte', (D) => { isKoy(D); D.ctx.hikaye = hikaye(G); }, { sonra: (D) => { icerir(D, 'son', 'Kayıp mektup'); icerir(D, 'son', '2. satır: Kurye · teslim'); } }); }
{ let birakildi = 0; const taksiKoy = (D) => { const kart = document.getElementById('taksiKart'), b = new Oge('button'); b.oz['data-is'] = 'birak'; kart.appendChild(b); kart.addEventListener('click', () => { birakildi++; }); D.ctx.taksi = { durum: () => ({ aktif: true, musteri: [], sefer: { hedef: { ad: 'Otogar', x: 260, z: 0 }, taksimetre: 45, memnuniyet: 92 } }), rota: () => [[D.k.x, 0], [260, 0]] }; };
  durum('12. taksi seferi (iş kartı uzaktayken gizli, yaklaşınca görünür)', taksiKoy, { kare: (i) => { if (i === 300) bak('uzakta taksi kartı gizli', document.getElementById('taksiKart').sinif.has('seGizli')); }, sonra: (D) => { icerir(D, 'ilk', 'Yolcu → Otogar'); bak('yakında taksi kartı görünür', !document.getElementById('taksiKart').sinif.has('seGizli')); document.getElementById('seKart').bul((q) => q.sinif.has('seBitir')).click(); bak('Bırak düğmesi işe gider', birakildi === 1, String(birakildi)); } }); }
durum('13. hedefsiz adım', (D) => { D.ctx.hikaye = hikaye({ ...G, hedef: null, yazi: 'Akşamı bekle' }); }, { sonra: (D) => { icerir(D, 'son', 'Akşamı bekle'); icerir(D, 'son', 'ok yok'); bak('yol çizgisi kurulmaz', D.ctx.nav.kurulan() === 0); } });
durum('14. hedefte bekleme: yol tekrar tekrar kurulmaz', (D) => { D.k.x = 560; D.k.z = 400; D.ctx.hikaye = hikaye(G); }, { kare: (i, D) => { if (D.k.x > 598) D.dur = true; }, sonra: (D) => { icerir(D, 'son', 'Burada'); bak('en çok 1 kez kuruldu', D.ctx.nav.kurulan() <= 1, String(D.ctx.nav.kurulan())); } });
durum('15. oyuncu görevin yolunu kapatıyor', (D) => { D.ctx.hikaye = hikaye(G); }, { kare: (i, D) => { if (i === 100) D.ctx.nav.iptal(true); }, sonra: (D) => { bak('kapatılan yol geri kurulmaz', D.ctx.nav.kurulan() === 1 && !D.ctx.nav.durum()); icerir(D, 'son', 'rotate('); } });
durum('15b. yol hedefe 420 m kala bitiyor: tekrar tekrar kurulmaz', (D) => { D.ctx.nav.erken = 420; D.k.x = 300; D.ctx.hikaye = hikaye(G); }, { sonra: (D) => { bak('bir kez kuruldu', D.ctx.nav.kurulan() === 1, String(D.ctx.nav.kurulan())); icerir(D, 'son', 'rotate('); } });
durum('15c. gezen hedef (yolcu yürüyor)', (D) => { D.h = { x: 2000, z: 0, ad: 'Yolcu' }; D.ctx.hikaye = hikaye(() => ({ ...G, hedef: D.h })); }, { kare: (i, D) => { D.h = { ...D.h, x: D.h.x + 1.4 / 60 }; }, sonra: (D) => bak('yol en çok 2 kez arandı', D.ctx.nav.kurulan() <= 2, String(D.ctx.nav.kurulan())) });
{ const ONERI = { ad: 'Dayının Defteri', yazi: 'Bese Nine seni bekliyor', hedef: { x: 600, z: 400, ad: 'Bese Nine', kisi: true }, oneri: true, adim: 0, adimSayisi: 0, kalanSure: null, ilce: ILCE }, etkin = { asama: 'teslim', alis: { ad: 'Fırın' }, teslim: { ad: 'Otel', x: 500, z: 300 }, yuk: { ad: 'Ekmek' }, sure: 900 };
  durum('15d. öneri (görev değil): yolu ✕ ile kapanır, iş gelince çekilir', (D) => { D.ctx.hikaye = hikaye(ONERI); }, { kare: (i, D) => {
    if (i === 100) { D.a = kartYazi(); const b = document.getElementById('seKart').bul((q) => q.sinif.has('seBitir')); bak('✕ görünür', gor(b)); b.click(); }
    if (i === 300) { bak('kapanan yol geri kurulmaz', !D.ctx.nav.durum() && D.ctx.nav.kurulan() === 1); D.isler.etkin = etkin; D.isler.hedef = () => etkin.teslim; }
  }, sonra: (D) => { bak('sıra yazmaz', !/0\/0/.test(D.a)); icerir(D, 'a', 'Bese Nine seni bekliyor'); icerir(D, 'son', 'Kurye'); } }); }
{ let o = 0; durum('15e. yükleme çubuğu (oran)', (D) => { D.dur = true; D.ctx.hikaye = hikaye(() => ({ ...G, yazi: 'Yükleniyor: un', oran: o })); }, { kare: () => { o = Math.min(1, o + 1 / 600); }, sonra: () => { const e = document.getElementById('seKart').bul((q) => q.sinif.has('seOran')); bak('çubuk doldu', gor(e) && e.cocuk[0].style.transform === 'scaleX(1)', e.cocuk[0].style.transform); } }); }
{ const T = { id: 'kasaba:taksi', ad: 'Taksi durağı', x: 212, z: 10, isler: ['taksi'] }, kur = (sonVaris) => (D) => { D.pano = false; D.ctx.isNoktalari = { noktalar: () => [T], bul: () => null, acikMi: () => true, panoAcikMi: () => D.pano }; D.ctx.nav.hedefAyarla({ x: 212, z: 0, ad: 'Taksi durağı' }); if (sonVaris) { const n = D.ctx.nav, iptal = n.iptal; let v = null; n.iptal = (o) => { iptal(o); v = null; }; const adim = n.adim; n.adim = function () { const h = n.durum()?.hedef; adim.call(n); if (h && !n.aktif()) v = { ad: h.ad, x: h.x, z: h.z, sure: 0 }; }; n.sonVaris = () => v; } };
  for (const sv of [false, true]) durum(`15f. iş tahtasına varış (nav.sonVaris ${sv ? 'var' : 'yok'})`, kur(sv), { n: 3000, kare: (i, D) => { if (D.k.x > 205) D.dur = true; if (i === 1100) { D.a = kartYazi(); D.ctx.kip.aktifAd = 'yaya'; } if (i === 1200) D.b = kartYazi(); if (i === 1300) D.pano = true; if (i === 1400) { D.c = kartYazi(); D.pano = false; } }, sonra: (D) => { console.log(`   varınca: ${D.a}\n   inince: ${D.b}`); icerir(D, 'a', 'Arabadan in, tahtaya yürü'); icerir(D, 'b', 'İş tahtasına yürü'); icerir(D, 'c', 'kart yok'); icerir(D, 'son', 'kart yok'); } });
  durum('15g. varış yazısı 30 sn sonra kalkar', kur(false), { n: 3000, kare: (i, D) => { if (D.k.x > 205) D.dur = true; if (i === 1100) D.a = kartYazi(); }, sonra: (D) => { icerir(D, 'a', 'Arabadan in'); icerir(D, 'son', 'kart yok'); } });
  durum('15h. ✕ ile kapatılan tarif varış sayılmaz', kur(true), { kare: (i, D) => { if (i === 700) document.getElementById('seKart').bul((q) => q.sinif.has('seBitir')).click(); }, sonra: (D) => icerir(D, 'son', 'kart yok') }); }
durum('15i. yol yok (nav.durum().yolYok)', (D) => { const n = D.ctx.nav, eski = n.durum; n.durum = () => { const d = eski.call(n); return d && { ...d, yolYok: true, nokta: 2 }; }; n.hedefAyarla({ x: 3000, z: 0, ad: 'Yayla' }); }, { sonra: (D) => { icerir(D, 'son', 'Yol yok, oku izle'); icerir(D, 'son', 'rotate(0deg)'); } });
durum('15i2. yol hedeften uzakta bitti', (D) => { const n = D.ctx.nav, eski = n.durum; n.durum = () => { const d = eski.call(n); return d && { ...d, donus: { ok: '↑', yazi: 'Yol bitti, hedef 600 m', aci: 0, tip: 'duz' } }; }; n.hedefAyarla({ x: 0, z: 600, ad: 'Yayla' }); D.dur = true; }, { sonra: (D) => { icerir(D, 'son', '600 m (Yol bitti)'); icerir(D, 'son', 'rotate(90deg)'); } });
durum('15j. otobüs seferi', (D) => { D.ctx.otobus = { durum: () => ({ asama: 'yolda', hedefAd: 'Ağrı otogarı', sonraki: 'Diyadin sınırı', yolcu: 22, kalan: 96000, memnuniyet: 88, ucret: 1850, hedefYer: { x: 900, z: 0 }, atlanabilir: D.k.x > 200 }), rota: () => [[D.k.x, 0], [400, 0], [900, 0]] }; }, { kare: (i) => { if (i === 300) bak('sefer kartı gizli', document.getElementById('otobusKart').sinif.has('seGizli')); }, sonra: (D) => { icerir(D, 'ilk', 'Diyadin sınırı'); icerir(D, 'ilk', '22 yolcu · memnuniyet %88 · ~1.850 ₺'); bak('"yolu geç" çıkınca sefer kartı görünür', !document.getElementById('otobusKart').sinif.has('seGizli')); } });
console.warn = () => { uyariSay++; }; uyariSay = 0;
durum('15k. otobüs durum() hata veriyor ya da boş', (D) => { D.ctx.otobus = { durum: () => { if (D.k.x < 100) throw new Error('deneme'); return null; } }; }, { sonra: (D) => { icerir(D, 'ilk', 'kart yok'); icerir(D, 'son', 'kart yok'); bak('uyarı bir kez', uyariSay === 1, String(uyariSay)); } });
console.warn = uyari;
durum('15l. görev sürerken iş tahtasına varış: görevin yazısı kalır', (D) => { D.ctx.isNoktalari = { noktalar: () => [{ id: 't', ad: 'Taksi durağı', x: 212, z: 10, isler: ['taksi'] }], bul: () => null, acikMi: () => true, panoAcikMi: () => false }; D.ctx.hikaye = hikaye({ ...G, yazi: 'Taksi durağında Rıza Dayıyı bul', hedef: { x: 230, z: 10, ad: 'Durak' } }); D.ctx.nav.hedefAyarla({ x: 212, z: 0, ad: 'Taksi durağı' }); D.gor = new Set(); }, { kare: (i, D) => { if (D.k.x > 205) D.dur = true; D.gor.add(kartYazi().includes('Arabadan in')); }, sonra: (D) => { bak('"Arabadan in" hiç çıkmadı', !D.gor.has(true)); icerir(D, 'son', 'Rıza Dayıyı bul'); } });
durum('16. yakıt %12: öneri bir kez, Y ile yol tarifi', (D) => { D.ctx.d.surus.yakit = 12; }, { kare: (i, D) => { if (i === 60) { const b = document.getElementById('seYakit'); D.oneri = gor(b) ? b.textContent : '(yok)'; D.ctx.girdi.tuslar.add('KeyY'); } }, sonra: (D) => { console.log(`   öneri: ${D.oneri}`); bak('öneri göründü', D.oneri.includes('En yakın akaryakıt')); icerir(D, 'son', 'Akaryakıt istasyonu'); bak('gösterge uyarı renginde', document.getElementById('gosterge').sinif.has('yakitAz')); bak('öneri kapandı', !gor(document.getElementById('seYakit'))); } });
durum('17. menü açıkken', (D) => { D.S.kok.classList.add('menu-acik'); D.ctx.hikaye = hikaye(G); }, { sonra: (D) => { bak('iş yapılmaz, yol kurulmaz', D.ctx.nav.kurulan() === 0); } });
durum('18. harita açılıp kapanıyor', (D) => { D.ctx.harita = { acikMi: () => D.acik }; D.ctx.hikaye = hikaye(G); }, { kare: (i, D) => { D.acik = i > 200 && i < 600; if (i === 400) bak('harita açıkken gizli', D.S.kok.sinif.has('ekran-ortulu')); }, sonra: (D) => bak('kapanınca geri gelir', !D.S.kok.sinif.has('ekran-ortulu')) });
durum('19. yürürken kamera yönüne göre ok', (D) => { D.ctx.kip.aktifAd = 'yaya'; D.ctx.kamera = { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } }; D.ctx.nav = null; D.ctx.hikaye = hikaye({ ...G, hedef: { x: 5000, z: 0, ad: 'Doğu' } }); }, { hiz: 1.5, sonra: (D) => icerir(D, 'son', 'rotate(90deg)') }); // kamera kuzeye bakar, hedef doğuda: ok sağa

// ---- saf işlevler ----
{ const s = sayfa(); s.kok.bul((e) => e.id === 'ust').id = 'yok'; const c = {}, E = surusEkranKur(c, {}); E.guncelle(0.1, null); bak('#ust yoksa kurulmaz, hikâyenin yedek kartı kalır', !c.ekranHikaye); }
bak('uzaklık yazısı', uzakYazi(4) === '10 m' && uzakYazi(996) === '1,0 km' && uzakYazi(12345) === '12 km', [uzakYazi(4), uzakYazi(996), uzakYazi(12345)].join(' ')); bak('süre yazısı', sureYazi(105) === '1:45' && sureYazi(-3) === '0:00');
{ const rota = (z) => [[0, 0], [-60, 0], [-60, z]], kur = (D) => { D.dur = true; D.isler.etkin = { asama: 'teslim', alis: { ad: 'Fırın' }, teslim: { x: -60, z: 500 }, yuk: { ad: 'Ekmek' }, sure: 300 }; D.isler.hedef = () => D.isler.etkin.teslim; D.rota = rota(500); };
  durum('18. iş rotası arkada: önce geri dön', kur, { n: 300, sonra: (D) => icerir(D, 'son', 'Geri dön') });
  durum('18b. dönünce söz normale döner', kur, { n: 600, kare: (i, D) => { if (i === 300) { D.a = kartYazi(); D.k.yon = -Math.PI / 2; } }, sonra: (D) => { icerir(D, 'a', 'Geri dön'); bak('artık geri dön demez', !D.son.includes('Geri dön'), D.son); } }); }
const DY = (d, y, t) => { const q = donusCoz(d); bak(`dönüş "${y}"`, q.yazi === y && q.tur === t, JSON.stringify(q)); };
DY({ ne: 'hafif sola', mesafe: 120 }, '120 m sonra hafif sola', 'hafif'); DY({ aci: 1.4, mesafe: 12 }, 'Şimdi sağa', 'sag'); DY(null, 'Yolu izle', 'duz'); DY({ aci: 0, tip: 'duz', yazi: 'Yolu izle' }, 'Yolu izle', 'duz');
DY({ aci: -1.6, tip: 'kavsak', ne: 'sola dön, hemen sağa', mesafe: 310 }, '300 m sonra sola, hemen sağa', 'sag'); DY({ aci: 1.9, tip: 'viraj', ne: 'keskin sağ viraj', mesafe: 200 }, '200 m sonra keskin sağ viraj', 'sag');
DY({ aci: -2.6, tip: 'viraj', ne: 'keskin sol viraj', mesafe: 10 }, 'Keskin sol viraj', 'sag'); DY({ aci: 2.9, tip: 'geri', ne: 'geri dön', mesafe: 0 }, 'Geri dön', 'geri'); DY({ aci: 2.8, tip: 'kavsak', ne: 'geri dön', mesafe: 80 }, '80 m sonra geri dön', 'geri'); DY({ ne: 'sola dön, hemen sağa', mesafe: 100 }, '100 m sonra sola, hemen sağa', 'sag');
{ const r = rotaOlc([[0, 0], [100, 0], [100, -200], [300, -200]], 40, 3); bak('rota ölçüsü', Math.abs(r.kalan - 460) < 1 && r.donus.aci < 0 && Math.abs(r.donus.mesafe - 60) <= 12, JSON.stringify(r)); }
{ // iş rotası, kavşak bilgisiyle: 0–500 m kıvrılan yol (susmalı), 600 m'de başka yolun kestiği yerden sağa
  const kiv = []; for (let i = 0; i <= 25; i++) kiv.push([i * 20, Math.sin(i) * 22]); const R = [...kiv, [600, kiv.at(-1)[1]], [600, 200], [600, 500]], yollar = [{ n: R.slice(0, -2), tur: 'sokak', yuzey: 'asfalt' }, { n: [[600, -300], ...R.slice(-3)], tur: 'ara', yuzey: 'asfalt' }];
  const duz = rotaOlc(R, 5, 0), kavsak = rotaOlc(R, 5, 0, yollar); console.log(`\niş rotası dönüşü: yalnız kıvrıma bakınca ${duz.donus?.mesafe} m, kavşak kuralıyla ${Math.round(kavsak.donus?.mesafe)} m`);
  bak('kıvrılan yol susar, kavşak söylenir', duz.donus?.mesafe < 300 && kavsak.donus?.aci > 1 && Math.abs(kavsak.kalan - kavsak.donus.mesafe - (500 - R.at(-3)[1])) < 2, JSON.stringify(kavsak));
  const k2 = [[300, kiv[15][1]], ...R.slice(16)], a = rotaOlc(k2, 300, kiv[15][1], yollar); bak('kısalan rotada aynı dönüş', Math.abs(a.kalan - a.donus.mesafe - (kavsak.kalan - kavsak.donus.mesafe)) < 1, JSON.stringify(a));
  bak('kavşağı geçince susar', rotaOlc([[600, 100], [600, 200], [600, 500]], 600, 100, yollar).donus === null); bak('hedef değişince yeni liste', rotaOlc([[600, -200], ...R.slice(0, -2).reverse().slice(0, 9)], 600, -200, yollar).donus?.aci > 1); }
{ const R = [[0, 0], [200, 0], [200, 150], [200, 400]], y = [{ n: [[0, 0], [200, 0], [400, 0]], tur: 'ana', ad: 'İshak Paşa Cd.' }, { n: [[200, -200], ...R.slice(1)], tur: 'ara', ad: 'Ağrı Caddesi' }], r = rotaOlc(R, 20, 0, y);
  bak('dönülen yolun adı', donusCoz(r.donus, r.donus.ad).yazi === '180 m sonra sağa: Ağrı Caddesi', JSON.stringify(r.donus)); }
console.log(`\n${kusur ? `${kusur} KUSUR` : 'hepsi tamam'}`); process.exitCode = kusur ? 1 : 0;
