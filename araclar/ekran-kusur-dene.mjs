// Harita, sürüş ekranı, menü ve kayıt: kapatılan kusurların denemesi (tarayıcısız; öbür betiklerin sahte sayfasını kullanır, birkaç saniye).
//   node araclar/ekran-kusur-dene.mjs [sure] [kayit] [odak] [duraklat] [yol] [kapali] [vur]     (yazılmazsa hepsi, sırayla)
//   ESKI=<commit> node araclar/ekran-kusur-dene.mjs    oyun-ui.js, surus-ekran.js, harita.js ve ekran-surus.css o kayıttan okunur (kusur görünür)
import { registerHooks } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const KOK = new URL('..', import.meta.url), ESKI = process.env.ESKI, BOLUM = ['sure', 'kayit', 'odak', 'duraklat', 'yol', 'kapali', 'vur'], istenen = process.argv.slice(2);
if (istenen[0] !== '--tek') {
  let hata = 0; for (const b of istenen.length ? istenen : BOLUM) { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--tek', b], { stdio: 'inherit' }); if (r.status) hata++; }
  console.log(hata ? `\n${hata} bölümde KUSUR` : '\nhepsi tamam'); process.exit(hata ? 1 : 0);
}
const bolum = istenen[1]; let kusur = 0;
const bak = (ad, tamam, ek = '') => { if (!tamam) kusur++; console.log(`  ${tamam ? 'tamam' : 'KUSUR'}  ${ad}${ek !== '' ? `  (${ek})` : ''}`); };

// ---- öbür betiklerin sahte sayfası: dosyanın denemelerden önceki kısmı modül olarak yüklenir ----
const ALET = { 'ipucu-dene.mjs': ['\n// ================= 1) AKIŞ', 'Oge, sayfa, oyun, el, dokun, tus, olay, basla, yeniDepo, ilerlet, G'], 'ekran-hedef-dene.mjs': ['\nconsole.log(`ilçe:', 'navYap'], 'harita-yazi-dene.mjs': ['\n// ---- 1) simgeler', 'Oge, ctx, harita, H, kare, bekle, liste, kokOge, oyuncu, pencereOlay, bildirimler'] };
registerHooks({ load(u, c, n) {
  const [yol, soru] = u.split('?'), ad = yol.split('/').at(-1);
  if (soru === 'vur') { // ekran-yerlesim.mjs + "Vur" düğmesi (yaya-yumruk.js'in kendi satır içi üslubuyla; hesap margin-bottom bilmez, bottom'a eklenir)
    let k = readFileSync(new URL('araclar/' + ad, KOK), 'utf8'); k = k.slice(0, k.search(/\nif \(ARG/)); const yer = "D('#dokKamera', SVG())"; if (k.split(yer).length !== 2) throw new Error('ekran-yerlesim.mjs değişmiş');
    k = k.replace(yer, "(o.vur ? E('button#dokVur', { tur: 'dok', satirIci: { gridArea: 'auto', position: 'absolute', right: '0', bottom: 'calc(100% + 10px)', display: 'flex' } }, SVG(), YZ('Vur')) : E('i', { kosul: false })), " + yer);
    if (ESKI) k = k.replaceAll("oku('ekran-surus.css')", 'ESKICSS').replace('const EKRANLAR', () => 'const ESKICSS = ' + JSON.stringify(execFileSync('git', ['show', ESKI + ':ornek/ekran-surus.css'], { cwd: fileURLToPath(KOK), encoding: 'utf8' })) + ';\nconst EKRANLAR');
    return { format: 'module', source: k + '\nexport { denetle };', shortCircuit: true };
  }
  if (soru === 'alet') { const k = readFileSync(new URL('araclar/' + ad, KOK), 'utf8'), [son, ver] = ALET[ad], i = k.indexOf(son); if (i < 0) throw new Error(ad + ' değişmiş: kesme yeri yok'); return { format: 'module', source: `${k.slice(0, i)}\nexport { ${ver} };`, shortCircuit: true }; }
  if (ESKI && yol.includes('/ornek/') && ['oyun-ui.js', 'surus-ekran.js', 'harita.js'].includes(ad)) return { format: 'module', source: execFileSync('git', ['show', `${ESKI}:ornek/${ad}`], { cwd: fileURLToPath(KOK), encoding: 'utf8', maxBuffer: 1 << 24 }), shortCircuit: true };
  return n(u, c);
} });
const odakTak = (Oge) => { // sahte sayfada odak: tarayıcıdaki gibi document.activeElement'i değiştirir
  Oge.prototype.focus = function () { document.activeElement = this; }; Oge.prototype.blur = function () { if (document.activeElement === this) document.activeElement = document.body; };
  Oge.prototype.matches = function (s) { return s === ':focus-visible' ? !!this.klavyeyle : this.uyar(s); };
};
const ayarla = async () => { process.argv.length = 2; const A = await import('./ipucu-dene.mjs?alet'); odakTak(A.Oge); return A; };
// gerçek oyun-ui.js + gerçek surus-ekran.js, ornek.js döngüsündeki sırayla
async function ikili(A, S = {}) {
  const s = A.sayfa(); Object.assign(s, S); const O = await A.oyun('kusur', s), P = A.Oge.prototype;
  P.insertBefore ??= function (e, once) { this._al(e); e.ust = this; const i = once ? this.dugumler.indexOf(once) : -1; if (i < 0) this.dugumler.push(e); else this.dugumler.splice(i, 0, e); return e; };
  if (!('firstChild' in P)) Object.defineProperty(P, 'firstChild', { get() { return this.dugumler[0] ?? null; } });
  document.createElementNS = (_, t) => document.createElement(t); for (const id of ['ust', 'gosterge', 'etkilesim']) { const e = document.createElement('div'); e.id = id; s.body.appendChild(e); }
  const { surusEkranKur } = await import('../ornek/surus-ekran.js'), tuslar = new Set(); let harita = false; O.ctx.harita = { acikMi: () => harita }; O.ctx.girdi.tusuAldi = (t) => tuslar.delete(t); O.ctx.d = { surus: { yakit: O.yakit ?? 80 } };
  const E = surusEkranKur(O.ctx, { isler: O.isler, gorevler: () => null, oyunUi: O.ui, sehirHedef: null, akaryakit: { x: 900, z: 300 } });
  const sur = (sn) => { for (let i = 0; i < sn * 30; i++) { O.ui.guncelle(1 / 30, O.k); E.guncelle(1 / 30, O.k); } };
  return { ...O, S: s, E, sur, harita: (v) => { harita = v; }, yazi: (c) => document.querySelector(`#seKart .${c}`)?.textContent ?? '' };
}
const sn = (y) => { const m = /(\d+):(\d+)/.exec(y); return m ? m[1] * 60 + +m[2] : null; };

if (bolum === 'sure') {
  console.log('\nSÜRE: duraklatınca ve haritada süren sayaç'); const A = await ayarla(), T = await ikili(A); A.basla();
  T.isler.etkin = { asama: 'teslim', yuk: { ad: 'Ekmek' }, alis: { ad: 'Fırın' }, sure: 200, baslangic: 0 }; T.isler.hedef = () => ({ x: 900, z: 1400, ad: 'Ev' });
  const ayni = (ad) => { T.sur(0.5); const k = sn(T.yazi('seSure')), g = T.ui.etkinBilgi().sure; bak(ad, k !== null && Math.abs(k - g) <= 1, `kartta ${k} sn, gerçekte ${g} sn`); };
  T.sur(10); ayni('10 sn sürüş: karttaki süre işin süresiyle aynı'); A.tus('Escape'); if (!T.ui.duraklatAcik) bak('duraklatılamadı', false); T.sur(30); A.tus('Escape'); ayni('30 sn duraklatma süreden yemiyor');
  T.harita(true); T.sur(40); T.harita(false); ayni('40 sn harita süreden yemiyor');
  T.isler.etkin = null; T.isler.hedef = () => null; T.sur(1); T.ctx.d.surus.yakit = 12; T.sur(1); const g = () => { const e = A.el('#seYakit'); return !!e && e.style.display !== 'none'; }; const once = g(); A.tus('Escape'); T.sur(20); A.tus('Escape'); T.sur(1); bak('14 sn duran benzinlik önerisi duraklatmada bitmiyor', once && g(), `önce ${once ? 'var' : 'yok'}, sonra ${g() ? 'var' : 'yok'}`); T.sur(16); bak('öneri sürüşte süresi dolunca kalkıyor', !g());
}

const bolumSaat = true;
if (bolum === 'kayit') {
  console.log('\nKAYIT: eski ya da bozuk kayıtla açılış, telefonun bütün sekmeleri'); const A = await ayarla(), IYI = { para: 1200, gecmis: [{ is: { alis: { ad: 'Fırın' }, yuk: { ad: 'Ekmek' } }, gecen: 60, zamaninda: true, prim: 10, kesinti: 0, toplam: 90, yildiz: 3 }], damgalar: ['nuh'], basarimlar: [], gorevler: ['a'], saat: 9.5, yer: { ilce: 'dogubayazit', kip: 'arac', x: 5, z: 6, yon: 1, araba: { x: 5, z: 6, yon: 1 }, yakit: 40 }, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } };
  const dene = async (ad, ham) => { A.yeniDepo(); localStorage.setItem('agrida_kayit_v1', typeof ham === 'string' ? ham : JSON.stringify(ham)); const hata = []; let O; if (bolumSaat) { const { kayitOku } = await import('../ornek/oyun-ui.js?s=okuma'), s = kayitOku().saat; if (!(s >= 0 && s < 24)) hata.push('saat ' + s); }
    try { O = await A.oyun('kayit', A.sayfa()); A.basla(); for (let i = 0; i < 40; i++) O.ui.guncelle(0.5, O.k); } catch (h) { hata.push('açılış: ' + h.message); }
    if (O) { for (const s of ['isler', 'gorev', 'cuzdan', 'damga', 'ayarlar']) { try { A.dokun('#telBtn'); A.dokun(`#telSekmeler button[data-sekme="${s}"]`); const y = A.el('#telIcerik').textContent; if (/NaN|undefined|∞/.test(y)) hata.push(`${s}: "${/.{0,12}(NaN|undefined|∞)/.exec(y)[0]}"`); } catch (h) { hata.push(`${s}: ${h.message}`); } try { O.ui.telefonKapat(); } catch {} }
      if (!Number.isFinite(O.isler.para)) hata.push('para ' + O.isler.para); }
    bak(ad, !hata.length, hata.join(' · ')); return O; };
  const O = await dene('sağlam kayıt', IYI); bak('sağlam kayıt değişmeden okundu', O.isler.para === 1200 && O.isler.gecmis.length === 1 && O.isler.gecmis[0].yildiz === 3 && O.isler.gecmis[0].toplam === 90 && O.M.kayitOku().garaj.renk === '#d9842b' && O.M.kayitOku().gorevler[0] === 'a' && O.M.kayitOku().yer.x === 5, JSON.stringify(O.M.kayitOku()).slice(0, 160));
  await dene('yarım kalmış yazı', '{"para":12'); await dene('null', 'null'); await dene('dizi', '[]'); await dene('sayı', '7'); await dene('boş nesne', {}); await dene('ilk sürüm (yalnız para)', { para: 300 });
  for (const [ad, d] of [['geçmişte boş öğe', { gecmis: [null, 5, IYI.gecmis[0]] }], ['geçmişte yıldızsız fiş', { gecmis: [{ toplam: 90 }] }], ['yıldız 9', { gecmis: [{ ...IYI.gecmis[0], yildiz: 9 }] }], ['yıldız -1', { gecmis: [{ ...IYI.gecmis[0], yildiz: -1 }] }], ['renk sayı', { garaj: { renk: 5, plaka: 7 } }], ['garaj boş', { garaj: {} }], ['para yazı', { para: 'çok' }], ['saat 99', { saat: 99 }], ['saat -4', { saat: -4 }], ['yer bozuk', { yer: { kip: 'arac', x: 'a' } }], ['yer dizisi', { yer: [] }], ['listeler nesne', { gecmis: {}, damgalar: {}, basarimlar: 'x', gorevler: 3 }], ['ayarlar yazı', { ayarlar: 'x' }]]) await dene(ad, { ...IYI, ...d });
  await dene('para sonsuz', JSON.stringify(IYI).replace('"para":1200', '"para":1e999'));
}

if (bolum === 'odak') {
  console.log('\nODAK: ayar değişince Esc, H ve T çalışmaya devam ediyor'); const A = await ayarla(); A.yeniDepo(); const S = A.sayfa(), belge = {}, eski = document.addEventListener; document.addEventListener = (o, f, c) => { (belge[o] ??= []).push(f); eski(o, f, c); };
  const O = await A.oyun('kusur', S); A.basla(); const { girdiKur } = await import('../ornek/kip.js'), g = girdiKur({ addEventListener() {}, style: {} }, {}), bas = (kod) => { g.basildi.clear(); A.tus(kod); return g.basildi.has(kod); };
  const degis = (e, klavyeyle = false) => { e.klavyeyle = klavyeyle; e.focus(); const d = { target: e }; e.olay('change', d); for (const f of belge.change ?? []) f(d); };
  bak('odak yokken T, H, Esc oyuna ulaşıyor', ['KeyT', 'KeyH', 'Escape'].every(bas)); if (O.ui.menuAcik) A.tus('Escape'); // Esc duraklattı
  // telefon panelindeki seçimler ve sürgü
  A.dokun('#telBtn'); A.dokun('#telSekmeler button[data-sekme="ayarlar"]');
  for (const id of ['ayHiz', 'aySaat']) { const e = A.el('#' + id); e.type = e.oz.type ?? 'select-one'; e.value = id === 'ayHiz' ? '1' : '9'; degis(e); bak(`${id} değişince T telefonu kapatabiliyor`, bas('KeyT')); }
  { const e = A.el('#aySaat'); degis(e, true); bak('klavyeyle gezen sürgüde odak kalıyor', document.activeElement === e); bak('odak sürgüdeyken Esc oyuna ulaşıyor', bas('Escape')); }
  { const e = A.el('#garajPlakaGirdi'); e.type = 'text'; e.focus(); bak('plaka yazarken T harfi telefonu kapatmıyor', !bas('KeyT') && document.activeElement === e); bak('plaka alanında Esc oyuna ulaşıyor', bas('Escape')); }
  O.ui.telefonKapat();
  // haritanın katman kutusu, ışınlanma kipi, fotoğraf sürgüsü; arama kutusunun Esc'i kendisinin
  O.ctx.harita = { acikMi: () => true };
  const koy = (tur, tip, id) => { const e = document.createElement(tur); e.type = tip; e.id = id; S.body.appendChild(e); return e; };
  for (const [ad, tur, tip] of [['harita katmanı', 'input', 'checkbox'], ['ışınlanma kipi', 'select', 'select-one'], ['fotoğraf sürgüsü', 'input', 'range']]) { degis(koy(tur, tip, 'x' + tip)); bak(`${ad} değişince H ve Esc oyuna ulaşıyor`, bas('KeyH') && bas('Escape')); document.activeElement.blur(); }
  { const e = koy('input', 'search', 'haritaAra'); e.focus(); A.tus('Escape'); bak('harita aramasının odağına dokunulmuyor', document.activeElement === e); e.blur(); }
}

if (bolum === 'duraklat') {
  console.log('\nDURAKLAT: seçilen mevsim Esc ile dönünce de uygulanıyor'); const A = await ayarla(); A.yeniDepo(); const O = await A.oyun('kusur', A.sayfa()); A.basla();
  A.tus('Escape'); A.dokun('#menuSaat'); A.dokun('.basSecim[data-grup="mevsim"] button[data-k="kis"]'); A.tus('Escape'); const yazi = A.el('#menuBasla').textContent; A.tus('Escape');
  bak('Esc oyunu sürdürdü', !O.ui.menuAcik && !O.ui.duraklatAcik); bak('mevsim uygulandı', O.uygulanan.length === 1 && O.uygulanan[0].mevsim === 'kis' && O.uygulanan[0].saat === 'kayit', `düğmede "${yazi}", kayıtta ${O.M.baslangicOku().mevsim}, uygulanan ${JSON.stringify(O.uygulanan[0]?.mevsim ?? null)}`);
  A.tus('Escape'); A.tus('Escape'); bak('seçim yoksa bir şey uygulanmıyor', O.uygulanan.length === 1);
}

if (bolum === 'yol') {
  console.log('\nYOL: haritada yer seçmek hikâyenin yol çizgisini bozmuyor (gerçek harita.js, navigasyon.js, surus-ekran.js)'); process.argv = [process.argv[0], process.argv[1], '--tek', 'dogubayazit'];
  const { Oge, ctx, harita, H, kare, bekle, liste, kokOge, oyuncu } = await import('./harita-yazi-dene.mjs?alet'), { ILCE } = await import('../ornek/ilce.js'), { surusEkranKur } = await import('../ornek/surus-ekran.js');
  Object.defineProperty(Oge.prototype, 'firstChild', { get() { return this.children[0] ?? null; } }); for (const id of ['ust', 'gosterge', 'etkilesim']) { const e = new Oge('div'); e.id = id; document.body.appendChild(e); }
  const yer = (i) => { const k = liste.filter((q) => Math.hypot(q.x - oyuncu.x, q.z - oyuncu.z) > 4000)[i]; return { x: k.x, z: k.z, ad: k.ad }; }, T1 = yer(0), T2 = yer(6), secilen = yer(3), gorev = { ad: 'Emanet', adim: 1, adimSayisi: 4, yazi: 'Zarfı götür', hedef: T1, ilce: ILCE, kalanSure: null };
  let G = null; ctx.hikaye = { durum: () => G }; ctx.kip.aktifAd = 'arac'; ctx.harita = harita; ctx.girdi = { tusuAldi: () => false };
  const E = surusEkranKur(ctx, { isler: { etkin: null, hedef: () => null }, gorevler: () => null, oyunUi: null, sehirHedef: null, akaryakit: null }), oku = () => E.guncelle(0.3, oyuncu), ad = () => { const h = ctx.nav.durum()?.hedef; return h ? [T1, T2, secilen].find((t) => Math.hypot(t.x - h.x, t.z - h.z) < 30)?.ad ?? h.ad : 'yok'; }, dur = async () => { for (let i = 0; i < 4; i++) { await kare(); await bekle(5); } };
  const dugme = (y) => kokOge.querySelectorAll('#haritaSecim .hrEylem button').find((b) => b.textContent === y)?.click(), sec = async () => { if (!harita.acikMi()) harita.ac(); await dur(); oku(); H.sigdir([oyuncu, secilen]); H.tikla(secilen.x, secilen.z); await dur(); oku(); };
  const sifir = () => { ctx.nav.iptal(); G = null; oku(); oku(); G = { ...gorev }; oku(); };
  sifir(); bak('görevin yolu kuruldu', ad() === T1.ad, ad());
  await sec(); bak('haritada seçilen yerin yolu göründü', ad() === secilen.ad, ad()); harita.kapat(); oku(); /* kapanan haritadan sonraki ilk kare: önceki yol daha geri gelmedi */ await dur(); oku(); bak('seçim kesinleşmeden kapanınca görevin yolu geri geldi', ad() === T1.ad, ad());
  G = { ...gorev, adim: 2, hedef: T2 }; for (let i = 0; i < 10; i++) oku(); bak('görev ilerleyince yol yeni hedefe gidiyor', ad() === T2.ad, `görev ${T2.ad}, yol ${ad()}`);
  sifir(); await sec(); dugme('Yola çık'); await dur(); for (let i = 0; i < 20; i++) oku(); bak('"Yola çık" denen yerin yolu silinmiyor', ad() === secilen.ad, ad()); ctx.nav.iptal(); /* vardı */ for (let i = 0; i < 20; i++) oku(); bak('oraya varınca görevin yolu geri geliyor', ad() === T1.ad, ad());
  sifir(); { let n = 0; G = null; ctx.nav.hedefAyarla({ ...T2, ad: 'Ağrı yolu', iptalde: () => n++ }); await sec(); dugme('Yola çık'); await dur(); bak('yeni yer seçilince ilçeler arası yolculuk yine bitiyor', n === 1 && ad() === secilen.ad, `${n} kez, yol ${ad()}`); }
  sifir(); ctx.nav.iptal(true); for (let i = 0; i < 20; i++) oku(); bak('✕ ile kapatılan görev yolu geri kurulmuyor', ad() === 'yok', ad());
}

if (bolum === 'kapali') {
  console.log('\nKAPALI: tarayıcı site verisine izin vermiyor (localStorage okununca hata)'); const A = await ayarla(), kapat = () => { for (const ad of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, ad, { configurable: true, get() { throw new Error('SecurityError: ' + ad); } }); };
  kapat(); let O = null, hata = ''; try { O = await A.oyun('kapali', A.sayfa()); A.basla(); for (let i = 0; i < 40; i++) O.ui.guncelle(0.5, O.k); for (const s of ['isler', 'gorev', 'cuzdan', 'damga', 'ayarlar']) { A.dokun('#telBtn'); A.dokun(`#telSekmeler button[data-sekme="${s}"]`); O.ui.telefonKapat(); } A.tus('Escape'); A.dokun('#menuSaat'); A.tus('Escape'); A.tus('Escape'); } catch (h) { hata = h.stack.split('\n').slice(0, 2).join(' '); }
  bak('menü, giriş, oyun, telefon ve duraklatma çalışıyor', !hata && O.basla.length === 1, hata);
  for (const [dosya, f] of [['ipucu.js', (M, c) => M.ipucuKur(c, { bildir() {}, telAcik: () => false })], ['surus-ekran.js', (M, c) => M.surusEkranKur(c, {})]]) { try { const M = await import('../ornek/' + dosya + '?s=kapali'); f(M, { ...O.ctx, girdi: { ...O.ctx.girdi, tusuAldi: () => false } }); bak(dosya + ' kuruluyor', true); } catch (h) { bak(dosya + ' kuruluyor', false, h.message); } }
}

if (bolum === 'vur') {
  console.log('\nVUR: telefondaki "Vur" düğmesi hiçbir düğmeye binmiyor (gerçek CSS, hesapla)'); process.argv.length = 2; const { denetle } = await import('./ekran-yerlesim.mjs?vur');
  for (const [olc, sol, sag, alt] of [['640x360', 0, 0, 0], ['667x331', 0, 0, 0], ['667x375', 0, 0, 0], ['740x360', 0, 0, 0], ['750x340', 0, 0, 0], ['812x375', 44, 44, 21], ['844x342', 47, 47, 21], ['844x390', 47, 47, 21], ['915x412', 0, 0, 0], ['932x430', 59, 59, 21]]) {
    const L = new Set(); let yer = ''; for (const o of [{}, { eylem: 'Bakkaldan su & atıştırmalık (25 ₺)' }, { menu: true }]) { const { s, l, K } = denetle([olc, sol, sag, alt], ['yaya+vur', 'yaya', { ...o, vur: true }]), v = l.find((e) => e.id === 'dokVur'); if (!v) throw new Error('Vur çizilmedi'); const k = K(v); yer = `x ${k.x.toFixed(0)}–${(k.x + k.w).toFixed(0)}, y ${k.y.toFixed(0)}–${(k.y + k.h).toFixed(0)}`; for (const a in s) for (const y of s[a]) if (y.includes('#dokVur')) L.add(`${a}: ${y}`); }
    bak(olc.padEnd(8) + yer, !L.size, [...L].join(' · ')); }
}

process.exitCode = kusur ? 1 : 0;
