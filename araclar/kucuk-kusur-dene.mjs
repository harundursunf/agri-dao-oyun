// Denetimlerde bulunan küçük kusurların denemesi (tarayıcısız; bölüm başına birkaç saniye):
//   node araclar/kucuk-kusur-dene.mjs [yakit] [depo] [nefes] [yuk] [kalkis] [garaj]     (yazılmazsa hepsi, sırayla)
//   ESKI=<commit> node araclar/kucuk-kusur-dene.mjs    sınanan dosyalar o kayıttan okunur (kusur görünür)
// yakit: firma otobüsündeyken kayda kendi arabanın deposu yazılır · depo: site verisi kapalı tarayıcı · nefes: çubuk yalnız değişince yazılır · yuk: hikâyenin yükü taşıma işininkinin üstüne yazmaz
// kalkis: otobüs seferinin yol tarifi peronda arkayı göstermez, sokakları dolanır (KALKIS=ilçe,… başka ilçeler) · garaj: kapanınca vitrin modeli bırakılır
// Kısa telefon ekranı: ekran-yerlesim.mjs 667x331 ve 844x342,47,47,21.
import { registerHooks } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const KOK = new URL('..', import.meta.url), ORNEK = new URL('ornek/', KOK).href, ESKI = process.env.ESKI, BOLUM = ['yakit', 'depo', 'nefes', 'yuk', 'kalkis', 'garaj'], istenen = process.argv.slice(2);
if (istenen[0] !== '--tek') {
  let hata = 0; const L = (istenen.length ? istenen : BOLUM).flatMap((b) => (b === 'kalkis' ? (process.env.KALKIS ?? 'taslicay,tutak').split(',').map((i) => [b, i]) : [[b]]));
  for (const b of L) if (spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--tek', ...b], { stdio: 'inherit' }).status) hata++;
  console.log(hata ? `\n${hata} bölümde KUSUR` : '\nhepsi tamam'); process.exit(hata ? 1 : 0);
}
const bolum = istenen[1]; let kusur = 0;
const bak = (ad, tamam, ek = '') => { if (!tamam) kusur++; console.log(`  ${tamam ? 'tamam' : 'KUSUR'}  ${ad}${ek !== '' ? `  (${ek})` : ''}`); };
const SINANAN = ['garaj.js', 'otobus-sefer.js', 'navigasyon.js', 'kipler/binek.js', 'ornek.js', 'hikaye.js', 'tasima.js'];
const metin = (ad) => (ESKI && SINANAN.includes(ad) ? execFileSync('git', ['show', `${ESKI}:ornek/${ad}`], { cwd: fileURLToPath(KOK), encoding: 'utf8', maxBuffer: 1 << 25 }) : readFileSync(new URL('ornek/' + ad, KOK), 'utf8'));
const parca = (ad, bas, son) => { const S = metin(ad), a = S.indexOf(bas), b = S.indexOf(son, a + bas.length); if (a < 0 || b < 0) throw new Error(`${ad} değişmiş: "${bas}" bulunamadı`); return S.slice(a, b); };
registerHooks({
  resolve: (s, c, n) => (s === 'three' ? { url: ORNEK + 'lib/three.module.js', shortCircuit: true } : s.startsWith('three/addons/') ? { url: ORNEK + 'lib/jsm/' + s.slice(13), shortCircuit: true } : n(s, c)),
  load(u, c, n) {
    const [yol, soru] = u.split('?'), ad = yol.startsWith(ORNEK) ? yol.slice(ORNEK.length) : null;
    if (soru === 'gl') { const k = readFileSync(new URL('araclar/arac-birak-dene.mjs', KOK), 'utf8'), i = k.indexOf("\nif (arg.includes('--ikiz'))"); if (i < 0) throw new Error('arac-birak-dene.mjs değişmiş'); return { format: 'module', source: k.slice(0, i) + '\nexport { sahteGL, vekil };', shortCircuit: true }; }
    if (soru === 'ac') { const k = readFileSync(new URL('araclar/hikaye-kusur.mjs', KOK), 'utf8'), i = k.indexOf('\nconst dugme = (yazi)'); if (i < 0) throw new Error('hikaye-kusur.mjs değişmiş'); return { format: 'module', source: k.slice(0, i) + '\nexport { ac };', shortCircuit: true }; }
    if (ad === 'arac-birak.js') return { format: 'module', source: metin(ad).replace('export function aracKaydet(model) {', '$& if (model?.grup) globalThis.__vitrin?.push(new WeakRef(model.grup));'), shortCircuit: true };
    if (ESKI && SINANAN.includes(ad)) return { format: 'module', source: metin(ad), shortCircuit: true };
    return n(u, c);
  },
});

// ---- sahte sayfa: her öğe her soruya boş yanıt verir ----
const bos = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : bos()), set: () => true, apply: () => bos() });
const oge = (ad = 'div') => { const alt = new Map(), sinif = new Set(); return { tagName: ad.toUpperCase(), width: 1, height: 1, clientWidth: 900, clientHeight: 420, style: { setProperty() {} }, dataset: {}, innerHTML: '', value: '', classList: { add: (...a) => a.forEach((q) => sinif.add(q)), remove: (...a) => a.forEach((q) => sinif.delete(q)), contains: (q) => sinif.has(q), toggle: (q, v = !sinif.has(q)) => { v ? sinif.add(q) : sinif.delete(q); return v; } },
  querySelector(s) { if (!alt.has(s)) alt.set(s, oge()); return alt.get(s); }, querySelectorAll: () => [], getContext: () => bos(), toDataURL: () => 'data:,', contains: () => false, appendChild() {}, append() {}, remove() {}, setAttribute() {}, addEventListener() {}, removeEventListener() {} }; };
const sayfa = (soru = '') => { globalThis.document = { createElement: oge, createElementNS: (_, a) => oge(a), body: oge('body'), head: oge('head'), documentElement: oge('html'), activeElement: null, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} }; globalThis.location = { search: soru, hostname: 'deneme', href: 'http://deneme/' + soru }; globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.Path2D ??= class {}; };
const depoYap = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const oku = (f) => readFileSync(new URL(f, ORNEK)), dosyadan = async (u) => { let b; try { b = readFileSync(new URL(String(u), ORNEK)); } catch { return { ok: false, json: async () => { throw new Error('yok'); }, arrayBuffer: async () => null }; } return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const al = (f) => import(ORNEK + f);

// perondaki otobüs: gerçek otobus-sefer.js, gerekirse gerçek yol ağıyla
async function seferKur(ilce, { sehir, dizin = { icinde: () => false }, zemin = {}, sahip = true, yakit = 37 }) {
  const THREE = await al('lib/three.module.js'), O = await al('otobus-sefer.js'), s = { x: 0, z: 0, y: 0, yon: 0, hiz: 0, yanalHiz: 0, yawHiz: 0, sonDarbe: 0, yakit }, araba = { tur: 'sedan', model: {}, grup: new THREE.Group() }, para = [];
  const uygula = (tur) => { araba.tur = tur; araba.model = { tur }; return true; }, ctx = { sahne: new THREE.Scene(), kamera: { position: new THREE.Vector3() }, zemin: { y: () => 0, yuzeyY: () => 0, yayaMi: () => false, ...zemin }, d: { surus: s, araba, dizin }, girdi: { tusuAldi: () => false }, etkilesim: { ekle() {} }, kip: { aktifAd: 'arac', gec(a) { this.aktifAd = a; }, konum: () => s }, ekonomi: { sahipMi: () => sahip } };
  const agKur = async () => { ctx.yolAgi = (await al('yol-agi.js')).yolAgiKur(ctx, { sehir }); await ctx.yolAgi.ilceYukle(); return ctx.yolAgi; }, ag = sehir.gercek ? await agKur() : null;
  const q = O.otobusSeferKur(ctx, { sehir, aracUygula: uygula, seciliArac: () => ({ tur: sahip ? 'otobus' : 'sedan' }), paraEkle: (t) => para.push(t) }), kare = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) { ctx.kamera.position.set(s.x, 3, s.z); q.guncelle(dt); } };
  kare(); const y = O.peronYeri(ilce); Object.assign(s, { x: y.x + 60, z: y.z }); kare(3); const p = q.peron(); return { O, s, araba, ctx, q, kare, p, ag, uygula, para };
}

if (bolum === 'yakit') {
  console.log('\nYAKIT: firma otobüsündeyken kaydedilince "Devam et" kendi arabaya otobüsün deposunu vermiyor'); sayfa('?ilce=merkez'); globalThis.localStorage = depoYap(); globalThis.sessionStorage = depoYap();
  const { peronYeri } = await al('otobus-sefer.js'), y = peronYeri('merkez'), T = await seferKur('merkez', { sehir: { yollar: [{ s: 'ana', g: 9, p: [y.x - 300, y.z, y.x + 300, y.z] }] }, sahip: false }), { s, ctx, q, kare, p } = T; ctx.otobus = q;
  const surus = s, yer = new Function('yerHazir', 'pasaj', 'zindan', 'ctx', 'surus', 'return (' + parca('ornek.js', 'yerAl: () => {', ' }, // Devam et').slice(7) + ' })')(true, {}, null, ctx, surus), kayitta = () => yer().yakit;
  bak('kendi arabasında: deposu yazılır', kayitta() === 37, kayitta());
  Object.assign(s, { x: p.x + 5, z: p.z }); ctx.kip.aktifAd = 'yaya'; kare(4); bak('firma otobüsüne bindi, otobüsün deposu dolu', q._dene.firmaBin() && s.yakit === 100); kare(3); bak('peronda, sefer yokken: kendi deposu yazılır', kayitta() === 37, kayitta());
  q.seferBasla(); kare(3); bak('yolcu binerken: kendi deposu yazılır', q.durum()?.asama === 'binis' && kayitta() === 37, kayitta());
  const S = q._dene.sefer(); Object.assign(S, { asama: 'yolda', binen: S.yolcu }); s.yakit = 81.5; kare(3); bak('yolda: kendi deposu yazılır', kayitta() === 37, kayitta());
  S.asama = 'inis'; kare(1); bak('yolcu inerken: kendi deposu yazılır', kayitta() === 37, kayitta()); q.birak(null); kare(3); bak('sefer bitince kendi arabası, kendi deposu', s.yakit === 37 && kayitta() === 37 && T.araba.tur === 'sedan', kayitta());
  { ctx.ekonomi.sahipMi = () => true; T.uygula('otobus'); s.yakit = 44; Object.assign(s, { x: p.x, z: p.z, hiz: 0 }); kare(3); q.seferBasla(); kare(2); bak('kendi otobüsü, yolcu binerken: seferin doldurduğu depo değil, kendisininki yazılır', q.durum()?.asama === 'binis' && s.yakit === 100 && kayitta() === 44, kayitta()); const k = q._dene.sefer(); Object.assign(k, { asama: 'yolda', binen: k.yolcu }); s.yakit = 92; kare(2); bak('kendi otobüsü yolda: otobüsün deposu yazılır', kayitta() === 92, kayitta()); q.birak(null); }
  ctx.otobus = undefined; bak('otobüs seferi kurulmamışken de çalışır', kayitta() === s.yakit);
}

if (bolum === 'depo') {
  console.log('\nDEPO: tarayıcı site verisini kapatınca (localStorage\'a dokunmak hata verir) hiçbir okuma düşmüyor'); sayfa();
  const kapali = { get() { const h = new Error('The operation is insecure.'); h.name = 'SecurityError'; throw h; }, configurable: true }, dene = (f) => { try { return [true, f()]; } catch (h) { return [false, h.name]; } };
  Object.defineProperty(globalThis, 'localStorage', kapali); Object.defineProperty(globalThis, 'sessionStorage', kapali); bak('sahte kapalı depo: typeof bile hata veriyor', !dene(() => typeof localStorage)[0]);
  const G = await al('garaj.js'), a = dene(() => G.garajKayitOku()), b = dene(() => G.garajKayitYaz({ tur: 'sedan' })); bak('garaj.js garajKayitOku', a[0] && a[1]?.tur === 'sedan', a[0] ? a[1].tur : a[1]); bak('garaj.js garajKayitYaz', b[0], b[1] ?? '');
  const B = new Function(`const KAYIT_AD = 'x'; ${parca('kipler/binek.js', 'function binekKayitOku() {', '\n// ')}; return [binekKayitOku, binekKayitYaz];`)(), c = dene(B[0]), d = dene(() => B[1]({ ad: 'Doru' })); bak('binek.js binekKayitOku', c[0] && c[1] && !Object.keys(c[1]).length, c[0] ? '' : c[1]); bak('binek.js binekKayitYaz', d[0], d[1] ?? '');
  const mini = new Function(parca('ornek.js', 'let miniKuzey = ', '\n') + '; return miniKuzey;'), e = dene(mini); bak('ornek.js küçük haritanın yönü', e[0] && e[1] === false, e[1]);
  const depo = depoYap(); Object.defineProperty(globalThis, 'localStorage', { value: depo, configurable: true, writable: true }); depo.setItem('agrida_mini_kuzey', '1'); G.garajKayitYaz({ tur: 'suv', renk: '#112233', plaka: '04 AB 12' }); B[1]({ ad: 'Doru' }); const g = G.garajKayitOku(); bak('depo açıkken kayıtlar eskisi gibi', mini() === true && g.tur === 'suv' && g.renk === '#112233' && B[0]().ad === 'Doru', JSON.stringify(g));
}

if (bolum === 'nefes') {
  console.log('\nNEFES: çubuğun görünürlüğü yalnız değişince yazılıyor (ornek.js satırlarının kendisi)');
  const yazim = { display: 0 }, stil = (o = {}) => new Proxy(o, { set(t, k, v) { yazim[k] = (yazim[k] ?? 0) + 1; t[k] = v; return true; } }), kutu = { style: stil() }, dolgu = { style: stil() }, ctx = { kip: { aktifAd: 'arac' } };
  const kod = parca('ornek.js', '// Nefes / dayanıklılık çubuğu', '// Açık bilgi kartını'), kare = new Function('ctx', 'nefesKutu', 'nefesDolgu', '_hudSon', `return (k) => { ${kod} };`)(ctx, kutu, dolgu, Object.create(null)), don = (n, k) => { const o = yazim.display; for (let i = 0; i < n; i++) kare(k); return yazim.display - o; };
  const a = don(300, { y: 1600 }); bak('arabada 300 karede en çok 1 yazım, gizli', a <= 1 && kutu.style.display === 'none', a); ctx.kip.aktifAd = 'yaya'; const b = don(300, { y: 1600, nefes: 100 }); bak('yürürken, nefes doluyken yazım yok', b === 0 && kutu.style.display === 'none', b);
  const c = don(300, { y: 1600, nefes: 60 }); bak('koşunca bir kez görünür', c === 1 && kutu.style.display === 'flex' && dolgu.style.width === '60%', c); don(1, { y: 1600, nefes: 20 }); bak('çubuk nefesi izler', dolgu.style.width === '20%' && /kotu/.test(dolgu.style.background)); const d = don(300, { y: 1600, nefes: 100 }); bak('nefes dolunca bir kez gizlenir', d === 1 && kutu.style.display === 'none', d);
  const e = don(1, { y: 2500, nefes: 100 }); bak('2300 m üstünde görünür', e === 1 && kutu.style.display === 'flex');
}

if (bolum === 'yuk') {
  console.log('\nYÜK: kamyonun kasasında taşıma işinin yükü varken hikâye kasaya dokunmuyor (gerçek hikaye.js ve tasima.js)');
  const { ac } = await import('./hikaye-kusur.mjs?ac'), { tasimaKur } = await al('tasima.js'), ev = (x) => ({ tur: 'ev', p: [[x - 4, -4], [x + 4, -4], [x + 4, 4], [x - 4, 4]] });
  const kur = async () => {
    const T = await ac({ ekonomi: { sahipMi: () => true } }), { ctx, s } = T, dugum = document.createElement; document.createElement = (a) => (a === 'canvas' ? oge(a) : dugum(a)); s.oz = {}; Object.assign(ctx.koyler, { koyler: [{ id: 'k1', ad: 'Deneme köyü', x: 3000, z: 0, binalar: Array.from({ length: 24 }, (_, i) => ev(3000 + i * 30)) }], yolBul: (x) => ({ t: 0.5, d: 8, s: { ax: x - 10, az: -10, bx: x + 10, bz: -10 } }) });
    const t = ctx.tasima = tasimaKur(ctx, {}), kasa = () => ctx.d.araba.model.yuk?.adet ?? 0, don = async (n) => { for (let i = 0; i < n; i++) { t.guncelle(0.1); await T.kare(); } };
    const isAl = async () => { t.isAc(); await don(2); t.teklifSec(0); const i = t.durum().is, x = s.x, z = s.z; if (!i) return 0; Object.assign(s, { x: i.ev.dur.x, z: i.ev.dur.z, hiz: 0 }); await don(40); return t.durum().is?.asama === 'teslim' ? i.say : 0; }; return { ...T, t, kasa, don, isAl };
  };
  { const K = await kur(); K.ctx.aracUygula('kamyon'); K.M.baslat('hamur-yuk'); await K.don(3); K.M.atla(); await K.don(5); bak('hikâyenin yükü kasada', K.kasa() === 8, K.kasa()); const n = await K.isAl(); await K.don(5); bak('üstüne taşıma işi: kasada işin yükü', n > 8 && K.kasa() === n, `${K.kasa()}, beklenen ${n}`);
    K.ctx.aracUygula('kamyon'); await K.don(8); bak('kamyon boyanınca da işin yükü', K.kasa() === n, `${K.kasa()}, beklenen ${n}`); K.t.birak(); await K.don(5); bak('iş bitince hikâyenin yükü geri geliyor', K.kasa() === 8, `${K.kasa()}, beklenen 8`); K.M.atla(); await K.don(5); bak('görev bitince kasa boş', K.kasa() === 0, K.kasa()); }
  { const K = await kur(); K.ctx.aracUygula('kamyon'); K.M.baslat('hamur-yuk'); await K.don(3); K.M.atla(); await K.don(5); const n = await K.isAl(); K.M.atla(); await K.don(5); bak('görev önce biterse sürmekte olan işin yükü silinmiyor', !!K.t.durum().is && K.ctx.d.araba.tur === 'kamyon' && K.kasa() === n, `${K.kasa()}, beklenen ${n}`); K.t.birak(); await K.don(5); bak('iş de bitince kasa boş', K.kasa() === 0, K.kasa()); }
  { const K = await kur(); K.ctx.aracUygula('kamyon'); K.M.baslat('hamur-yuk'); await K.don(3); const n = await K.isAl(); K.M.atla(); await K.don(5); bak('iş yüklüyken hikâye yük alırsa iş kapanır (eskisi gibi), kasada hikâyenin yükü', n > 8 && !K.t.durum().is && K.kasa() === 8, K.kasa()); }
}

if (bolum === 'kalkis') {
  const ilce = istenen[2]; sayfa('?ilce=' + ilce); globalThis.localStorage = depoYap(); globalThis.sessionStorage = depoYap(); globalThis.fetch = dosyadan;
  const I = await al('ilce.js'), M = await al('mahalle.js'), SA = await al('sahne.js'), sehir = JSON.parse(oku(I.VERI + 'sehir.json')), meta = JSON.parse(oku(I.VERI + 'meta.json')); M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => { try { return JSON.parse(oku(y)); } catch { return null; } })); await I.ilceYapiVeri(sehir, meta.yakin, null); sehir.gercek = true;
  const dizin = SA.binaDizini(sehir.binalar.filter((b) => b.p?.length >= 6 && !b.kaldir)), T = await seferKur(ilce, { sehir, dizin, zemin: { yayaMi: SA.yolDizini(sehir.yollar).yaya } }), { s, q, kare, p, ag, uygula } = T;
  console.log(`\nKALKIŞ (${I.ILCE_AD}): yol tarifi otobüsün önünden başlıyor`); const boy = (n) => n.reduce((t, v, i) => (i ? t + Math.hypot(v[0] - n[i - 1][0], v[1] - n[i - 1][1]) : 0), 0);
  const nokta = (n, uz) => { let t = 0; for (let i = 1; i < n.length; i++) { const L = Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); if (t + L >= uz) { const o = (uz - t) / L; return [n[i - 1][0] + (n[i][0] - n[i - 1][0]) * o, n[i - 1][1] + (n[i][1] - n[i - 1][1]) * o]; } t += L; } return n.at(-1); };
  const aci = (n, uz) => { const [x, z] = nokta(n, uz), a = Math.atan2(x - p.x, z - p.z) - p.yon; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 57.3; }, keskin = (n) => { let e = 0, t = 0; for (let i = 1; i < n.length - 1 && t < 900; i++) { const ax = n[i][0] - n[i - 1][0], az = n[i][1] - n[i - 1][1], bx = n[i + 1][0] - n[i][0], bz = n[i + 1][1] - n[i][1]; t += Math.hypot(ax, az); if (Math.hypot(ax, az) > 0.5 && Math.hypot(bx, bz) > 0.5) e = Math.max(e, Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) * 57.3); } return e; };
  for (const K of I.ILCELER[ilce].kapilar) {
    uygula('otobus'); Object.assign(s, { x: p.x, z: p.z, yon: p.yon, hiz: 0, yakit: 90 }); kare(12); const b = q.seferBasla(K.hedef), S = q._dene.sefer(); if (!b || !S) { bak(`${K.hedef}: sefer başladı`, false); continue; }
    Object.assign(S, { asama: 'yolda', binen: S.yolcu }); const t = performance.now(); kare(); const ms = performance.now() - t, n = q.rota().map((v) => [v[0], v[1]]), duz = ag.rota(p.x, p.z, K.x, K.z).noktalar, a = [10, 40].map((u) => aci(n, u)), fazla = boy(n) - boy(duz), k = keskin(n); let bina = 0; for (let u = 0; u < 900; u += 2) if (dizin.icinde(...nokta(n, u))) bina++;
    bak(`${K.hedef}: tarif öne doğru`, a[0] < 100 && a[1] < 120, `10 m'de ${a[0].toFixed(0)}°, 40 m'de ${a[1].toFixed(0)}°; en kısa yoldan ${fazla.toFixed(0)} m uzun; ilk 900 m'de en keskin dönüş ${k.toFixed(0)}°; hesap ${ms.toFixed(0)} ms`); bak(`${K.hedef}: dolanma kısa ve dönülebilir, kapıya varıyor`, (fazla < 20 || (k < 136 && fazla < 520 && !bina)) && Math.hypot(n.at(-1)[0] - K.x, n.at(-1)[1] - K.z) < 1, `ilk 900 m'de binanın içinden geçen nokta ${bina}`);
    q.birak(null); kare(60);
  }
}

if (bolum === 'garaj') {
  console.log('\nGARAJ: kapanınca vitrin modeli bırakılıyor, açılınca aynı araç geliyor'); sayfa(); globalThis.localStorage = depoYap(); globalThis.sessionStorage = depoYap(); globalThis.innerWidth = 900; globalThis.innerHeight = 420;
  const { sahteGL } = await import('./arac-birak-dene.mjs?gl'), { gl, ozet } = sahteGL(), v8 = await import('node:v8'), vm = await import('node:vm'); v8.setFlagsFromString('--expose-gc'); const cop = vm.runInNewContext('gc'), kareler = [], bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms)); sayfa();
  const tuval = () => { const o = oge('canvas'); o.getContext = (t) => (/webgl/.test(t) ? gl : bos()); return o; }; document.createElementNS = document.createElement = (a, b) => (/canvas/.test(b ?? a) ? tuval() : oge(b ?? a)); globalThis.requestAnimationFrame = (f) => kareler.push(f); globalThis.cancelAnimationFrame = () => { kareler.length = 0; }; globalThis.__vitrin = [];
  const uy = []; console.warn = (...a) => uy.push(a.map((q) => q?.message ?? q).join(' ')); const kare = async (n) => { for (let i = 0; i < n; i++) { for (const f of kareler.splice(0)) f(performance.now()); await bekle(1); } };
  const { garajKur } = await al('garaj.js'); const g = garajKur({}, { araclar: ['sedan', 'luks', 'kamyon'] }), izle = globalThis.__vitrin, yasayan = () => izle.filter((w) => w.deref()).length, yaz = (o) => `tampon ${o.tampon}, köşe durumu ${o.koseDurumu}, doku ${o.doku}, program ${o.program}, ${o.mb.toFixed(1)} MB`;
  const acKapa = async (tur, kapat = true) => { g.ac(tur ? { tur } : null); for (let i = 0; i < 40 && kareler.length; i++) { await kare(1); if (i > 12 && i % 8 === 0 && ozet().tampon > 40) break; } await kare(12); const a = ozet(); if (kapat) { g.kapat(); await bekle(30); } return a; };
  const acikken = await acKapa('luks'), kapali = ozet(); console.log('  açıkken ', yaz(acikken)); console.log('  kapalı  ', yaz(kapali)); bak('kapanınca aracın tamponları gitti', kapali.tampon < 25 && kapali.tampon < acikken.tampon / 3, `${acikken.tampon} → ${kapali.tampon}`); bak('ekran kartı belleği geri verildi', acikken.mb - kapali.mb > 1, `${(acikken.mb - kapali.mb).toFixed(1)} MB`);
  for (let i = 0; i < 4; i++) { await bekle(20); cop(); } bak('model JavaScript belleğinde de kalmadı', yasayan() === 0, `${izle.length} modelden yaşayan ${yasayan()}`);
  const n1 = izle.length, ikinci = await acKapa('luks', false); bak('yeniden açılınca aynı araç yeniden kurulup çiziliyor', izle.length > n1 && ikinci.tampon === acikken.tampon, `tampon ${acikken.tampon} → ${ikinci.tampon}`); bak('gölgelendiriciler duruyor: yeniden açılışta derleme yok', ikinci.program === acikken.program, `${acikken.program} → ${ikinci.program}`); g.kapat(); await bekle(30);
  const once = ozet(); for (const t of ['kamyon', 'luks', 'sedan', 'luks']) await acKapa(t); for (const t of ['kamyon', 'luks', 'sedan', 'luks']) await acKapa(t); const son = ozet(); bak('sekiz aç-kapadan sonra birikme yok', son.tampon === once.tampon && son.koseDurumu <= once.koseDurumu && son.doku - once.doku < 12, `tampon ${once.tampon} → ${son.tampon}, doku ${once.doku} → ${son.doku}`);
  g.ac({ tur: 'kamyon' }); g.kapat(); await bekle(400); const yarim = ozet(); bak('araç hazırlanırken kapatınca da bırakılıyor', yarim.tampon === son.tampon, `tampon ${son.tampon} → ${yarim.tampon}`);
  await acKapa(null, false); bak('araç seçmeden açınca kayıtlı araç', g.secili().tur === 'sedan' && g.acikMi()); g.kapat(); { const L = [...new Set(uy)].filter((q) => !/KHR_parallel|GLB yüklenemedi/.test(q)); bak('uyarı yok', !L.length, L.slice(0, 3).join(' | ')); } // elenen ikisi: sahte ekran kartı, sunucusuz dosya
}

console.log(kusur ? `  ${bolum}: ${kusur} KUSUR` : `  ${bolum}: tamam`); process.exit(kusur ? 1 : 0);
