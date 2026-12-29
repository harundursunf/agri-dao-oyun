// İlçe kilidi denemesi (ornek/ilce-kilit.js ve onu kullanan yerler). Tarayıcısız, saniyeler sürer.
// Kullanım: node araclar/ilce-kilit-dene.mjs   (her sahne ayrı süreçte: ilce.js açık ilçeyi yüklenirken bir kez okur)
//   ekran denemesi: araclar/ilk-soru-dene.mjs (soru), araclar/giris-dene.mjs (oyunun içinde menü, kilit kartı)
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { registerHooks } from 'node:module';
const KOK = path.join(import.meta.dirname, '..'), KOD = 'agrida_ilceler_v1';
registerHooks({ resolve: (s, c, n) => n(s === 'three' ? new URL('../ornek/lib/three.module.js', import.meta.url).href : s, c) }); // tarayıcıda importmap
const depo = (ilk = {}) => { const M = new Map(Object.entries(ilk)); return { getItem: (k) => M.get(k) ?? null, setItem: (k, v) => { M.set(k, String(v)); }, removeItem: (k) => { M.delete(k); }, M }; };
const kayit = (bas, ...acik) => JSON.stringify({ surum: 1, bas, acik: [bas, ...acik] });
let kotu = 0; const ol = (ad, kosul, ek = '') => { if (!kosul) kotu++; console.log(`${kosul ? 'tamam' : 'HATA '} ${ad}${kosul ? '' : `  → ${ek}`}`); };

// yer: sayfa adresi · yerel: localStorage · G: sahnenin gördüğü dünya
function dunya({ sorgu = '', yerel = {}, webdriver = false, depoYok = false } = {}) {
  const git = []; Object.defineProperty(globalThis, 'navigator', { value: { webdriver }, configurable: true });
  globalThis.location = { search: sorgu, href: `http://x/${sorgu}`, reload: () => git.push('yenile'), replace: (u) => git.push(u) };
  if (depoYok) Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('kapalı'); }, configurable: true }); else globalThis.localStorage = depo(yerel);
  globalThis.sessionStorage = depo(); return git;
}
const al = (ad) => import(new URL(`../ornek/${ad}`, import.meta.url).href);

const SAHNE = {
  async 'ilk açılış'() {
    dunya(); const K = await al('ilce-kilit.js'); ol('kayıt yok: soru sorulur', K.basSorulsunMu()); K.basSec('hamur');
    ol('seçince soru biter, bu açılışta seçildi', !K.basSorulsunMu() && K.yeniSecildi() && K.basIlce() === 'hamur'); ol('yalnız seçilen açık', K.ilceAcikMi('hamur') && !K.ilceAcikMi('merkez') && !K.ilceAcikMi('dogubayazit'));
    ol('kayda yazıldı', localStorage.getItem(KOD) === kayit('hamur'), localStorage.getItem(KOD)); const I = await al('ilce.js'); ol('oyun seçilen ilçeyle açılır', I.ILCE === 'hamur', I.ILCE);
  },
  async 'ikinci açılış'() {
    dunya({ yerel: { [KOD]: kayit('hamur', 'tutak'), agrida_ilce_v1: 'tutak' } }); const K = await al('ilce-kilit.js'), I = await al('ilce.js');
    ol('soru yok, son ilçe açılır', !K.basSorulsunMu() && !K.yeniSecildi() && I.ILCE === 'tutak', I.ILCE);
  },
  async 'kilitli ilçenin adresi'() {
    const git = dunya({ sorgu: '?ilce=patnos', yerel: { [KOD]: kayit('hamur'), agrida_ilce_v1: 'patnos' } }), I = await al('ilce.js');
    ol('kilitli ilçe adresle ve eski kayıtla açılmaz, başlangıca döner', I.ILCE === 'hamur', I.ILCE); ol('ilceyeGit kilitliye gitmez', I.ilceyeGit('patnos') === false && !git.length); ol('ilceyeGit açık olana gider', I.ilceyeGit('hamur') === true && git.length === 1, git.join());
  },
  async 'deneme tarayıcısı, ?hepsiacik, depo kapalı'() {
    for (const [ad, o] of [['deneme tarayıcısı', { webdriver: true }], ['?hepsiacik', { sorgu: '?hepsiacik', yerel: { [KOD]: kayit('hamur') } }], ['depo kapalı', { depoYok: true }]]) {
      const r = spawnSync(process.execPath, [import.meta.filename, '--acik', JSON.stringify(o)], { encoding: 'utf8' }); ol(`${ad}: her yer açık, soru yok`, r.stdout.trim() === 'acik', r.stdout + r.stderr.slice(0, 300));
    }
  },
  async 'sınır kapısı'() {
    const git = dunya({ sorgu: '?ilce=hamur', yerel: { [KOD]: kayit('hamur') } }), I = await al('ilce.js'), K = await al('ilce-kilit.js'), q = I.ILCELER.hamur.kapilar.find((k) => k.hedef === 'merkez');
    const yazi = [], kilit = [], ui = { bildir: (y) => yazi.push(y), kaydet() {}, kapanis: () => git.push('perde'), kilit: (k, kip) => kilit.push(`${k.hedef} ${kip}`) };
    I.ilceKapisi({ x: q.x - q.yon * 900, z: q.z }, 'arac', ui); ol('yaklaşınca kilitli olduğu söylenir', /kilitli.*5\.000 ₺/.test(yazi[0] ?? ''), yazi.join(' | '));
    I.ilceKapisi({ x: q.x + q.yon * 5, z: q.z }, 'arac', ui); ol('sınırda kart açılır, sayfa değişmez', kilit.join() === 'merkez arac' && !git.length, `${kilit} · ${git}`);
    ol('geri dönüş yeri kapının içinde', (q.x - q.varis.x) * q.yon > 60, JSON.stringify(q.varis)); ol('kapı durağı kilitli yazar', /kilitli/.test(I.ILCE_KAPI_DURAK.find((d) => d.ilce === 'merkez').not));
    K.ilceAcYaz('merkez'); ol('açılınca kapı durağı değişir', /geçilir/.test(I.ILCE_KAPI_DURAK.find((d) => d.ilce === 'merkez').not));
    I.ilceKapisi({ x: q.x + q.yon * 5, z: q.z }, 'arac', ui); ol('açık ilçede kapıdan geçilir', kilit.length === 1 && git.includes('perde'), git.join());
  },
  async 'bütün kapıların geri dönüş yeri'() {
    dunya(); const I = await al('ilce.js'), eksik = []; for (const a in I.ILCELER) for (const k of I.ILCELER[a].kapilar) if (!k.varis || (k.x - k.varis.x) * k.yon < 60) eksik.push(`${a}-${k.hedef}`); ol('her kapıda var', !eksik.length, eksik.join());
  },
  async 'para'() {
    dunya({ sorgu: '?ilce=hamur', yerel: { [KOD]: kayit('hamur') } }); const { ekonomiKur } = await al('ekonomi.js'), K = await al('ilce-kilit.js'), isler = { para: 4999 }, yazi = [], E = ekonomiKur({ isler, bildir: (y) => yazi.push(y) });
    ol('para yetmezse açılmaz', !E.ilceAl('tutak', 'Tutak') && isler.para === 4999 && !K.ilceAcikMi('tutak') && /Yetersiz/.test(yazi.at(-1)), yazi.at(-1));
    isler.para = 12000; ol('5.000 ₺ düşer, açılır', E.ilceAl('tutak', 'Tutak') && isler.para === 7000 && K.ilceAcikMi('tutak') && yazi.at(-1) === 'Tutak açıldı · −5.000 ₺', `${isler.para} ${yazi.at(-1)}`);
    ol('ikinci kez para alınmaz', E.ilceAl('tutak', 'Tutak') && isler.para === 7000); ol('kayda yazıldı', localStorage.getItem(KOD) === kayit('hamur', 'tutak'), localStorage.getItem(KOD));
  },
  async 'yolculuk ve otobüs'() {
    dunya({ sorgu: '?ilce=merkez', yerel: { [KOD]: kayit('merkez', 'tutak', 'taslicay') } }); globalThis.document = { getElementById: () => null, createElement: () => ({ style: {}, appendChild() {}, append() {}, setAttribute() {} }), head: { appendChild() {} } };
    const H = await al('harita-il.js'), ctx = { nav: { hedefAyarla() {} } }; ol('yolu kilitli ilçeden geçen yolculuk başlamaz', H.ilYolculukBaslat(ctx, 'tutak') === null); ol('yolu açık yolculuk başlar', !!H.ilYolculukBaslat(ctx, 'taslicay'));
    ol('il haritası kilitliyi gösterir', (H.ilHaritaSvg('tutak').match(/class="ilce[^"]* kilitli/g) ?? []).length === 5, H.ilHaritaSvg('tutak').match(/class="ilce[^"]*"/g).join());
    const O = await al('otobus-sefer.js'), L = O.seferListesi('merkez').map((p) => p.hedef); ol('otobüs yalnız açık ilçelere', L.join() === 'taslicay', L.join());
  },
  async 'köy sayıları'() {
    dunya(); const { ILCELER: S } = await al('ilce-sema.js'), { ILCELER: I } = await al('ilce.js'), eksik = [];
    for (const q of S) { const j = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', I[q.id].veri, 'koyler.json'), 'utf8')), n = j.koyler.filter((k) => k.tur === 'village').length; if (n !== q.koy || q.ad !== I[q.id].ad) eksik.push(`${q.id} ${q.koy}≠${n}`); }
    ol('soru ekranındaki sekiz ilçe veriyle aynı', S.length === 8 && !eksik.length, eksik.join());
  },
};

if (process.argv[2] === '--acik') {
  dunya(JSON.parse(process.argv[3])); const K = await al('ilce-kilit.js'); console.log(!K.basSorulsunMu() && ['hamur', 'merkez', 'patnos'].every(K.ilceAcikMi) ? 'acik' : 'kilitli');
} else if (process.argv[2]) { await SAHNE[process.argv[2]](); process.exit(kotu ? 1 : 0); } else {
  const { spawn } = await import('node:child_process');
  const sonuc = await Promise.all(Object.keys(SAHNE).map((ad) => new Promise((c) => { const p = spawn(process.execPath, [import.meta.filename, ad]); let y = ''; p.stdout.on('data', (d) => { y += d; }); p.stderr.on('data', (d) => { y += d; }); p.on('close', (k) => c([ad, y, k])); })));
  for (const [ad, y, k] of sonuc) { console.log(`--- ${ad}`); process.stdout.write(y); if (k) kotu++; }
  console.log(kotu ? `TOPLAM: ${kotu} sahnede hata` : 'TOPLAM: hata yok'); process.exit(kotu ? 1 : 0);
}
