// İpuçları: ilk oyunda sırayla (sür → kamera → yol okları → harita → iş → telefon), sonra duruma göre tek seferlik (yakıt, gece farı,
// yürüme, uzakta kalan araba, köy, takılma, ilçe kapısı). Bir anda tek ipucu; oyuncu o işi yapınca hemen kaybolur, bir daha çıkmaz (localStorage).
// Oyuncu işi ipucu çıkmadan yaparsa o ipucu hiç gösterilmez. Görünüş: ekran-menu.css (#ipucu).
//   const ipucu = ipucuKur(ctx, { bildir, telAcik: () => oyunUi.telAcik });  her karede: ipucu.guncelle(dt, k)
//   goster(id): sırayı beklemeden göster (görülmüş olsa da) · sifirla(): hepsi baştan · durum(): deneme
// Susar: menü, harita, telefon, garaj, bilgi kartı, fiş, iş tahtası, konuşma, fotoğraf modu, av ve hikâye görevi sürerken.
//   hikayedeTemel: true verilirse hikâye görevinde yalnız "sür" ve "yürü" çıkar (konuşma sürerken yine susar).
import { ILCE_KAPI_DURAK, ilceAdi } from './ilce.js';
import { ilceAcikMi } from './ilce-kilit.js';
import { ekranAl } from './telefon-ekran.js'; // "Boş ekran"da kamera ve telefon üç çizginin içindedir

const ANAHTAR = 'agrida_ipucu_v1';
const ARALIK = 5;      // iki ipucu arasında en az (sn)
const ILK_BEKLE = 2.5; // menü, harita, konuşma kapandıktan sonra beklenen süre (sn)
const ADIM = 0.25;     // durum denetimi aralığı (sn): kare başına yalnız toplama ve tuş bakışı kalır
export const ENCOK_HARF = 55;

const ARABADA = new Set(['arac', 'arazi', 'minibus']);
const TEMEL = new Set(['sur', 'yuru', 'takildi']);

// k: klavye yazısı, d: dokunma yazısı (metin ya da (D) => metin). tus: klavyede simge. uygun/bitti(D): D alttaki durum nesnesi.
// sure: yapılmazsa en çok bu kadar durur (sn). bekletir: uygun an gelene kadar sıradakini en çok bu kadar bekletir (sn).
export const SIRA = [
  { id: 'sur', tus: 'W', sure: 45, bekletir: Infinity,
    k: 'W ile gaz ver, A ve D ile dön', d: 'Sağdaki pedala bas, direksiyonu çevir',
    uygun: (D) => D.arabada && D.durgun > 1, bitti: (D) => D.arabaYol > 15 },
  { id: 'kamera', tus: 'C', sure: 12, bekletir: 20,
    k: 'C ile kamerayı değiştir', d: () => (ekranAl() === 'sade' ? 'Üç çizgiye dokun, kamerayla görüşü değiştir' : 'Kamera simgesine dokun, görüşü değiştir'),
    uygun: (D) => D.arabada && D.hiz > 2, bitti: (D) => D.kamera },
  { id: 'yol', tus: '▲', sure: 14, bekletir: 20,
    k: 'Yoldaki okları izle, seni hedefe götürür', d: 'Yoldaki okları izle, seni hedefe götürür',
    uygun: (D) => D.arabada && D.navKalan > 150, bitti: (D) => D.navBas !== null && (D.navKalan === null || D.navKalan < D.navBas - 80) },
  { id: 'harita', tus: 'H', sure: 14, bekletir: 20,
    k: 'H ile haritayı aç, gideceğin yeri seç', d: 'Haritaya dokun, gideceğin yeri seç',
    uygun: () => true, bitti: (D) => D.harita },
  { id: 'is', tus: 'F', sure: 25, bekletir: 60,
    k: (D) => (D.arabada ? 'Dur, F ile in ve iş tahtasına yürü' : 'İş tahtasında F ile işleri aç, birini seç'),
    d: (D) => (D.arabada ? 'Dur, araçtan in ve iş tahtasına yürü' : 'Tahtanın yanında eylem düğmesine bas, iş seç'),
    uygun: (D) => D.tahta !== null && D.tahta < 60 && !D.isVar, bitti: (D) => D.pano || D.isVar },
  { id: 'telefon', tus: 'T', sure: 14, bekletir: 0,
    k: 'T ile telefonu aç: işler, para, ayarlar', d: () => (ekranAl() === 'sade' ? 'Üç çizgide telefon var: işler, para, ayarlar' : 'Telefon simgesine dokun: işler, para, ayarlar'),
    uygun: () => true, bitti: (D) => D.telefon },
];
// Duruma göre, sıradan önce gelir. acele: aralık kısalır (yine de başka ipucunun üstüne çıkmaz)
export const DURUMA = [
  { id: 'takildi', tus: 'R', sure: 20, acele: true, tekrar: true, dugme: 'Yola dön', // her takılmada yeniden çıkar, ekrandaki başka ipucunun yerini alır
    k: 'Takıldın mı? R ile yola dön', d: 'Takıldın mı? "Yola dön" düğmesine dokun', // telefonda düğme zaten ekranda (#dokYola)
    uygun: (D) => D.takili, bitti: (D) => !D.takili },
  { id: 'yuru', tus: 'W', sure: 20, acele: true,
    k: 'W A S D ile yürü, Shift ile koş', d: 'Ekranın solunda parmağını sürükle, yürü',
    uygun: (D) => D.yaya, bitti: (D) => D.yayaYol > 5 },
  { id: 'araba', tus: 'R', sure: 14, dugme: 'Arabana dön',
    k: 'Araban uzakta kaldı, R ile yanına dön', d: 'Araban uzakta kaldı, istersen yanına dön',
    uygun: (D) => D.yaya && D.arabaUzak > 200, bitti: (D) => !D.yaya || D.arabaUzak < 30 },
  { id: 'yakit', tus: 'H', sure: 16, acele: true,
    k: 'Yakıt azaldı, haritadan benzinliğe yol tarifi al', d: 'Yakıt azaldı, haritadan benzinliğe yol tarifi al',
    uygun: (D) => D.kip === 'arac' && D.yakit < 22 && !D.yakitOneri, bitti: (D) => D.harita || D.yakit > 40 },
  { id: 'gece', tus: 'J', sure: 12,
    k: (D) => (D.far === 'kapali' ? 'Hava karardı, J ile farları yak' : 'Farlar kendiliğinden yandı, J ile değiştir'),
    d: (D) => (D.far === 'kapali' ? 'Hava karardı, üç çizgiye dokun, farı aç' : 'Farlar yandı, üç çizgiye dokunup değiştir'),
    uygun: (D) => D.arabada && D.gece > 0.5, bitti: (D) => D.farDegisti },
  { id: 'koy', tus: 'F', sure: 14,
    k: 'Köyde de iş var, tahtada F ile bak', d: 'Köyde de iş var, tahtanın yanına git',
    uygun: (D) => D.koyTahta !== null && D.koyTahta < 60 && !D.isVar, bitti: (D) => D.pano },
  { id: 'kapi', tus: '➜', sure: 12,
    k: (D) => `Yolun sonu ${D.kapi}${D.kapiKilitli ? ', kilitli. Sınırda para ödeyip açarsın' : ', geçince yeni ilçe açılır'}`, d: (D) => `Yolun sonu ${D.kapi}${D.kapiKilitli ? ', kilitli. Sınırda para ödeyip açarsın' : ', geçince yeni ilçe açılır'}`,
    uygun: (D) => D.arabada && D.kapi !== null, bitti: () => false },
];
const HEPSI = [...DURUMA, ...SIRA], TAKILDI = DURUMA[0];
export const ipucuYazi = (q, D, dokunma) => { const y = dokunma ? q.d : q.k; return typeof y === 'function' ? y(D) : y; };

// Kutunun yeri: { alt: alttan px, kay: ortadan yana px }. Parmakla kullanılan ya da yazı taşıyan parçalara (engeller, {l,t,r,b}) binmeyen en alttaki
// yer; dar telefonda direksiyonla pedalın arasına sığmak için en çok 90 px yana kayar. Sığmıyorsa null. Saf; node'da denenir.
export function ipucuYeri({ W, H, w, h, alt, kayma = 90 }, engeller, pay = 8) {
  const enUst = Math.round(H * 0.55), adaylar = [alt, ...engeller.map((e) => Math.ceil(H - e.t + pay + 0.5))].filter((b) => b >= alt && b <= enUst).sort((a, b) => a - b); // ekranın ortasından yukarı çıkmaz (yol görünsün)
  for (const b of adaylar) {
    const ust = H - b - h - pay, taban = H - b + pay, sira = engeller.filter((e) => e.t < taban && e.b > ust).sort((x, y) => x.l - y.l);
    let sol = 0, kay = null;
    for (const e of [...sira, { l: W, r: W }]) { // iki engel arasındaki boşluklar
      const enSol = sol + pay + w / 2, enSag = e.l - pay - w / 2; sol = Math.max(sol, e.r);
      if (enSol > enSag) continue;
      const k = Math.max(enSol, Math.min(enSag, W / 2)) - W / 2;
      if (Math.abs(k) <= kayma && (kay === null || Math.abs(k) < Math.abs(kay))) kay = k;
    }
    if (kay !== null) return { alt: b, kay: Math.round(kay) };
  }
  return null; // yer yok (iş seçme kartı açık, küçük ekran): ipucu bekler
}

const depoOku = () => { try { const v = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null'); return new Set(Array.isArray(v?.bitti) ? v.bitti : []); } catch { return new Set(); } };
const depoYaz = (s) => { try { localStorage.setItem(ANAHTAR, JSON.stringify({ bitti: [...s] })); } catch { /* depolama kapalı: bu oturumda hatırlanır */ } };
export const ipucuUnut = () => { try { localStorage.removeItem(ANAHTAR); } catch {} }; // ayarlar: oyun kurulmadan da sıfırlanabilsin

const EL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.6V4.7a1.7 1.7 0 0 1 3.4 0v5.5l4.9 1a2.4 2.4 0 0 1 1.9 2.7l-.5 4a3 3 0 0 1-3 2.6h-3.3a3.4 3.4 0 0 1-2.7-1.3l-4-5a1.6 1.6 0 0 1 2.4-2.1z"/></svg>';
const ENGEL_ID = ['dokDireksiyon', 'dokFren', 'dokGaz', 'dokSurus', 'dokJoy', 'dokMakine', 'dokTarlaBtn', 'gosterge', 'evDuzenIpucu', 'nefesKutu', 'binekHud', 'harita', 'sagDugmeler', 'hkAlt'];

export function ipucuKur(ctx, { bildir = () => {}, telAcik = null, hikayedeTemel = false } = {}) {
  const kok = document.documentElement, $ = (id) => document.getElementById(id);
  let gorulen = depoOku();
  let acik = null, acikSure = 0, gorunuyor = false, zorla = null; // acik: ekrandaki ipucu
  let bekle = ILK_BEKLE, adim = 0, yerSure = 0, siraBekle = 0, siraId = null, susuyordu = true;
  let kutu = null, sonAlt = -1, sonKay = 0;
  // durum nesnesi bir kez kurulur, yerinde güncellenir (kare başına nesne üretilmez)
  const D = { kip: '', arabada: false, yaya: false, hiz: 0, durgun: 0, arabaYol: 0, yayaYol: 0, kamera: false, farDegisti: false, far: 'oto', gece: 0, yakit: 100,
    navKalan: null, navBas: null, harita: false, telefon: false, pano: false, isVar: false, tahta: null, koyTahta: null, takili: false, kapi: null, yakitOneri: false, arabaUzak: 0 };
  let oncekiFar = null, yerTur = 0, sonX = null, sonZ = null;
  let tekrarSus = false; // takılma ipucu bir takılmada bir kez
  let haritaAcildi = false, telAcildi = false, panoAcildi = false; // iki denetim arasında açılıp kapanan ekran da sayılır (yoksa aynı ipucu yeniden çıkar)

  const dokunma = () => kok.classList.contains('dok-acik');
  const gorunurMu = (id) => { const e = $(id); return !!e && !!e.style.display && e.style.display !== 'none'; };
  const hikayeVar = () => { try { return !!ctx.hikaye?.durum?.(); } catch { return false; } };
  const telefonAcik = () => (telAcik ? !!telAcik() : gorunurMu('telefon'));
  const panoAcik = () => !!ctx.isNoktalari?.panoAcikMi?.();

  // 'tam': hiçbiri çıkmaz · 'temel': yalnız sür ve yürü · '': serbest
  function susma() {
    const s = kok.classList;
    if (s.contains('menu-acik') || s.contains('foto') || s.contains('foto-mod') || s.contains('konusma-acik') || s.contains('ekran-ortulu')) return 'tam';
    if (D.harita || D.telefon || D.pano || ctx.garaj?.acikMi?.() || gorunurMu('agridaGaraj') || gorunurMu('avBayi') || gorunurMu('evDuzenPanel') || gorunurMu('bilgiKart') || gorunurMu('fisPanel') || gorunurMu('durum')) return 'tam';
    if (D.kip === 'av' || ctx.pasaj?.icerde || ctx.zindan?.icerde || ctx.boks?.icerde) return 'tam'; // av kendi ipucunu gösterir
    if (hikayeVar()) return hikayedeTemel ? 'temel' : 'tam';
    return '';
  }

  // tahtalar ve ilçe kapıları: yavaş değişir, saniyede bir
  function cevre(k) {
    D.tahta = D.koyTahta = null;
    if (!gorulen.has('is') || !gorulen.has('koy')) for (const n of ctx.isNoktalari?.noktalar?.() ?? []) {
      const u = Math.hypot(n.x - k.x, n.z - k.z);
      if (D.tahta === null || u < D.tahta) D.tahta = u;
      if (n.tur === 'koy' && (D.koyTahta === null || u < D.koyTahta)) D.koyTahta = u;
    }
    D.kapi = null;
    if (!gorulen.has('kapi') && D.arabada) for (const q of ILCE_KAPI_DURAK) {
      const dx = q.x - k.x, dz = q.z - k.z, u = Math.hypot(dx, dz);
      if (u > 1250 && u < 2600 && (dx * Math.sin(k.yon ?? 0) + dz * Math.cos(k.yon ?? 0)) / u > 0.5) { D.kapi = ilceAdi(q.ilce); D.kapiKilitli = !ilceAcikMi(q.ilce); } // 1,2 km'den sonra ilce.js kendi bildirimini verir
    }
  }

  function oku(k) {
    D.gece = ctx.o?.zaman?.gece ?? 0;
    D.yakit = ctx.d?.surus?.yakit ?? 100;
    D.yakitOneri = !!ctx.surusEkran; // sürüş ekranı yakıt azalınca istasyonu kendisi önerir
    D.far = ctx.isiklar?.farKip ?? 'oto';
    if (oncekiFar !== null && oncekiFar !== D.far) D.farDegisti = true;
    oncekiFar = D.far;
    D.harita = haritaAcildi || !!ctx.harita?.acikMi?.(); D.telefon = telAcildi || telefonAcik(); D.pano = panoAcildi || panoAcik(); haritaAcildi = telAcildi = panoAcildi = false;
    D.isVar = !!ctx.gorevler?.aktif || !!ctx.tendurekUi?.kurye?.();
    try { D.takili = !!ctx.yolaDon?.onerilir?.(); } catch { D.takili = false; }
    D.arabaUzak = 0;
    if (D.yaya) { const u = (s) => (Number.isFinite(s?.x) ? Math.hypot(s.x - k.x, s.z - k.z) : Infinity), m = Math.min(u(ctx.d?.surus), u(ctx.arazi?.surus)); D.arabaUzak = m === Infinity ? 0 : m; } // 4x4 yakındaysa uzakta sayılmaz
    // yol tarifinin durumu dönüş hesabı da yapar: yalnız o ipucu gerekince sorulur
    if (acik?.id === 'yol' || (siraId === 'yol' && !gorulen.has('yol'))) { const n = ctx.nav?.durum?.(); D.navKalan = n ? n.kalan ?? null : null; } else D.navKalan = null;
    if ((yerTur = (yerTur + 1) % 4) === 0) cevre(k);
  }

  // ---- görünüş ----
  function kutuKur() {
    kutu = document.createElement('div'); kutu.id = 'ipucu'; kutu.setAttribute('role', 'status');
    kutu.innerHTML = '<i class="ipSimge"></i><span class="ipYazi"></span><button type="button" class="ipDugme"></button>';
    document.body.appendChild(kutu);
    kutu.querySelector('.ipDugme').addEventListener('click', () => {
      if (acik?.id === 'takildi') { try { ctx.yolaDon?.don?.(); } catch (h) { console.warn('yola dönülemedi', h); } kapat(true); }
      else if (acik?.id === 'araba') { ctx.girdi?.basildi?.add?.('KeyR'); kapat(true); } // yaya.js: R arabanın yanına koyar; telefonda tuşu yok
    });
  }
  function engeller() {
    const L = [], ekle = (e) => {
      if (!e || e.style.display === 'none' || e.style.visibility === 'hidden' || (e.id === 'hkAlt' && !e.classList.contains('gor'))) return; // alt yazı susunca da yerinde durur, saydamdır
      const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) L.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    };
    for (const id of ENGEL_ID) ekle($(id));
    for (const e of $('dokSag')?.children ?? []) ekle(e);
    for (const e of $('ustOrta')?.children ?? []) ekle(e); // iş kartları ve bildirim (surus-ekran.js)
    for (const e of document.querySelectorAll('[data-ipucu-engel]')) ekle(e); // sonradan eklenen parçalar kendini böyle bildirir
    return L;
  }
  function yerlestir() {
    const r = kutu.getBoundingClientRect(), tel = dokunma();
    const yer = ipucuYeri({ W: innerWidth, H: innerHeight, w: r.width, h: r.height, alt: tel ? 14 : 74 }, engeller()); // bilgisayarda #etkilesim (alttan 26–58 px) hep boş kalır
    if (!yer) return false;
    const { alt, kay } = yer;
    if (alt !== sonAlt) { sonAlt = alt; kutu.style.bottom = `${alt}px`; }
    if (kay !== sonKay) { sonKay = kay; kutu.style.left = `calc(50% + ${kay}px)`; }
    return true;
  }
  function goster_() {
    if (!kutu) kutuKur();
    const tel = dokunma(), [simge, yazi, dugme] = kutu.children;
    simge.className = `ipSimge ${tel ? 'el' : 'tus'}`;
    if (tel) simge.innerHTML = EL; else simge.textContent = acik.tus;
    yazi.textContent = ipucuYazi(acik, D, tel);
    dugme.textContent = acik.dugme ?? ''; dugme.style.display = (acik.id === 'takildi' ? ctx.yolaDon?.don && !(tel && $('dokYola')) : acik.id === 'araba' && tel) ? '' : 'none';
    yerSure = 1; if (yerlestir()) { kutu.classList.add('acik'); gorunuyor = true; }
  }
  function gizle() {
    if (!gorunuyor) return;
    gorunuyor = false; kutu.classList.remove('acik');
    setTimeout(() => { if (!gorunuyor) kutu.children[1].textContent = kutu.children[2].textContent = ''; }, 250); // sönünce yazı silinir: yola-don.js "yola dön" ipucu ekranda mı diye yazıya bakıyor
  }

  function isaretle(id) { if (!gorulen.has(id)) { gorulen.add(id); depoYaz(gorulen); } }
  function ac(q) {
    acik = q; acikSure = 0;
    if (q.id === 'yol') D.navBas = D.navKalan;
    if (q.id === 'yuru') D.yayaYol = 0;
    if (q.id === 'gece') D.farDegisti = false;
    if (q.id === 'kamera') D.kamera = false;
    goster_();
  }
  function kapat(yapildi) { if (!acik) return; if (acik.tekrar) tekrarSus = true; else isaretle(acik.id); acik = null; zorla = null; gizle(); bekle = yapildi ? ARALIK : ARALIK + 2; }

  // çıkmadan yapılan iş: ipucu hiç gösterilmez
  function sessizBitenler() {
    if (D.arabaYol > 60) isaretle('sur'); // 60 m sürdüyse biliyor
    if (D.kamera) isaretle('kamera');
    if (D.harita) isaretle('harita');
    if (D.telefon) isaretle('telefon');
    if (D.pano || D.isVar) isaretle('is');
    if (D.yayaYol > 12) isaretle('yuru');
  }

  function sec(yalnizTemel) {
    for (const q of DURUMA) if (!q.tekrar && !gorulen.has(q.id) && (!yalnizTemel || TEMEL.has(q.id)) && bekle <= (q.acele ? 1.5 : 0) && q.uygun(D)) return q;
    const q = SIRA.find((s) => !gorulen.has(s.id)); if (!q) return null;
    if (yalnizTemel && !TEMEL.has(q.id)) return null;
    if (siraId !== q.id) { siraId = q.id; siraBekle = 0; return null; }
    if (bekle > 0) return null;
    if (q.uygun(D)) return q;
    siraBekle += ADIM;
    // uygun an gelmiyor (yakında tahta yok, yol tarifi kapalı): sıradakine geç, buna sonra yine bak
    if (siraBekle > q.bekletir) { siraBekle = 0; for (const s of SIRA.slice(SIRA.indexOf(q) + 1)) if (!gorulen.has(s.id) && s.uygun(D)) return s; }
    return null;
  }

  function guncelle(dt, k) {
    if (!k) return;
    const kip = ctx.kip?.aktifAd ?? '';
    if (kip !== D.kip) { if (acik) { gizle(); acik = null; zorla = null; bekle = Math.max(bekle, 1.5); } /* araçtan inince sürüş ipucu kalmaz; görülmüş sayılmaz, yeri gelince yeniden çıkar */ D.kip = kip; D.arabada = ARABADA.has(kip); D.yaya = kip === 'yaya'; D.durgun = 0; sonX = null; }
    // yol: adım adım toplanır, ışınlanma sayılmaz
    if (sonX !== null) { const u = Math.hypot(k.x - sonX, k.z - sonZ); if (u < 4) { if (D.arabada) D.arabaYol += u; else if (D.yaya) D.yayaYol += u; } }
    sonX = k.x; sonZ = k.z;
    D.hiz = Math.abs(k.hiz ?? 0); D.durgun = D.hiz < 0.6 ? D.durgun + dt : 0;
    const g = ctx.girdi;
    if (g && (g.tusuAldi?.('KeyC') || (g.fare?.surukle && Math.abs(g.fare.dx) > 3))) D.kamera = true;

    if (acik) { haritaAcildi ||= !!ctx.harita?.acikMi?.(); telAcildi ||= telAcik ? !!telAcik() : false; panoAcildi ||= panoAcik(); }
    if (bekle > 0) bekle -= dt;
    adim += dt; if (adim < ADIM) return;
    const gecen = adim; adim = 0;
    oku(k);
    const sus = susma();
    if (!kok.classList.contains('menu-acik')) sessizBitenler(); // hikâye görevinde de öğrenilir
    if (acik && (acik.bitti(D) || (gorulen.has(acik.id) && acik !== zorla))) { kapat(true); return; }
    if (!D.takili) tekrarSus = false;
    else if (!tekrarSus && sus !== 'tam' && acik?.id !== 'takildi') { if (acik) { gizle(); acik = null; zorla = null; } susuyordu = false; ac(TAKILDI); return; } // sırayı beklemez, hikâye görevinde de çıkar
    if (sus === 'tam' || (sus === 'temel' && acik && !TEMEL.has(acik.id))) { gizle(); susuyordu = true; return; }
    const susmustu = susuyordu;
    if (susuyordu) { susuyordu = false; bekle = Math.max(bekle, ILK_BEKLE); if (!acik) return; }
    if (acik) {
      yerSure -= gecen;
      if (!gorunuyor) { if (susmustu || yerSure <= 0) goster_(); if (!gorunuyor) return; } // yer yoksa saniyede bir yeniden bakılır
      acikSure += gecen;
      if (yerSure <= 0) { yerSure = 1; if (!yerlestir()) gizle(); }
      if (acikSure > acik.sure) kapat(false);
      return;
    }
    const q = sec(sus === 'temel'); if (q) ac(q);
  }

  return {
    guncelle,
    goster(id) { const q = HEPSI.find((s) => s.id === id); if (!q || acik || susma() === 'tam') return false; zorla = q; ac(q); return true; },
    sifirla() {
      gizle(); acik = null; zorla = null; gorulen = new Set(); ipucuUnut(); siraId = null; siraBekle = 0; bekle = ILK_BEKLE;
      Object.assign(D, { arabaYol: 0, yayaYol: 0, kamera: false, farDegisti: false, navBas: null });
      bildir('İpuçları yeniden gösterilecek');
    },
    durum: () => ({ acik: acik?.id ?? null, gorunuyor, yazi: gorunuyor ? kutu.children[1].textContent : '', gorulen: [...gorulen] }),
  };
}
