// "Berfin: B Yüzü" yol hikâyesinin akışı: evreler, oyuna bağlantı, iptal ve kayıt (plan ve sözleşme: iletisim/berfin-plan.md). Yalnız Doğubayazıt.
// Söz berfin-metin.js'te, yerler berfin-yer.js'te, ses berfin-ses.js'te, gövde berfin-govde.js'te, koltuk berfin-koltuk.js'te, eşya berfin-esya.js'te,
// ekran berfin-ekran.js'te. Hiçbiri açılışta yüklenmez: oyuncu bekleme yerine 450 m'den çok yaklaşınca boşta gelir. Biri yüklenemezse oyun bozulmaz.
//
// ornek.js bağlantısı: dinamik import; ctx.berfin = berfinKur(…); etkinRota zincirine rota(), kip.guncelle'nin ardına guncelle(dt), küçük haritaya
// isaret() (bekleme yeri ya da null). Sürüş kartı, ok şeridi ve harita hedefi ctx.hikaye.durum üstünden gelir: hikâye sürerken burada sarılır.
//
// Evreler: bekliyor → karsilama → biniyor → yol → vardi → son → bitti. Kesilen hikâye 'bekliyor'a döner, Berfin yol kenarına geçer.
// Akış bir jetonla (J) yürüyen async işlevdir; bekleyişler guncelle(dt) ile ilerler, oyun durunca (menü, harita, telefon) onlar da durur.
// Araç: kasaba arabası da 4x4 de olur; sürülen araç her karede aracSec ile seçilir (surus, surKip), yolda birinden öbürüne geçilebilir.
// Tuş: O (arabada kaseti çal / kapat; hikâye bitince). Adres: ?berfin=0 kapatır; deneme tarayıcısında yalnız ?berfin ile açılır.
import * as THREE from './lib/three.module.js';
import { DOGU } from './ilce.js';
import { konusmaSistemi } from './konusma.js';

const ANAHTAR = 'agri.berfin', TUS = 'KeyO', TUS_AD = 'O';
const YAKIN_YUKLE = 450, GOVDE_GOR = 170, GOVDE_GIZLE = 230; // m
const KESILDI = Symbol('kesildi');
const sinir = (v, a, b) => Math.max(a, Math.min(b, v)), acik = (a) => Math.atan2(Math.sin(a), Math.cos(a)), nokta = (x, z) => Object.assign([x, z], { x, z });
const sec1 = (L) => (Array.isArray(L) ? L[Math.floor(Math.random() * L.length)] : L) ?? '';
const SESSIZ = { yukle: async () => {}, cal() {}, dur() {}, kis() {}, efekt: () => 0.2, guncelle() {}, birak() {}, calan: null, sn: 0, sure: 0 };
const ESYASIZ = { grup: null, guncelle() {} };

export function berfinKur(ctx, { mobil = false, bildir = () => {} } = {}) {
  const sor = new URLSearchParams(globalThis.location?.search ?? '');
  if (!DOGU || sor.get('berfin') === '0' || (globalThis.location && globalThis.navigator?.webdriver && !sor.has('berfin'))) return null; // adres yoksa node denemesidir
  const { d, zemin, kip } = ctx, yuzey = (x, z) => (zemin.ustYuzey ?? zemin.yuzeyY).call(zemin, x, z);

  // ---- sürülen araç: kasaba arabası ('arac') ya da 4x4 ('arazi'). Yayayken son sürülendir; her karede bir kez seçilir ----
  let surus = d.surus, surKip = 'arac';
  const arabada = () => kip.aktifAd === 'arac' || (kip.aktifAd === 'arazi' && !!ctx.arazi?.surus), aracTur = () => (surKip === 'arazi' ? 'kesif' : d.araba?.tur ?? 'sedan');
  const aracSec = (ad = kip.aktifAd) => { if (ad === 'arac') { surKip = ad; surus = d.surus; } else if (ad === 'arazi' && ctx.arazi?.surus) { surKip = ad; surus = ctx.arazi.surus; } };

  // ---- kayıt ----
  const kayit = { surum: 1, kaset: false, bitti: 0, ara: 0 };
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null'); if (k && typeof k === 'object') { kayit.kaset = k.kaset === true; kayit.bitti = Number.isFinite(k.bitti) && k.bitti > 0 ? Math.floor(k.bitti) : 0; kayit.ara = k.ara === 1 ? 1 : 0; } } catch { /* bozuk kayıt: baştan */ }
  const kaydet = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(kayit)); } catch { /* depo dolu ya da kapalı */ } };

  // ---- modüller ----
  let Y = null, M = null, ekran = null, kaset = SESSIZ, koltuk = null, govde = null, esya = ESYASIZ, elTeyp = null, hazir = false, yukleniyor = null, deneme = 0, sonDeneme = -1e9, yerSoz = null, yerSirada = false, yerDeneme = 0;
  const uyar = (h) => { console.warn('Berfin hikâyesinin bir parçası yüklenemedi:', h?.message ?? h); return null; }, al = (soz) => soz.catch(uyar), kurDene = (f) => { try { return f(); } catch (h) { return uyar(h); } };
  const yerAl = () => (yerSoz ??= al(import('./berfin-yer.js')).then((m) => { Y = m?.BEKLEME && m.VARIS && m.SEYIR ? m : null; if (!Y) yerSoz = null; else haritayaKoy(); }));
  let hafifSoz = null;
  const hafifAl = () => (hafifSoz ??= Promise.all([import('./berfin-metin.js'), import('./berfin-ekran.js'), import('./berfin-ses.js')].map(al)).then(([me, ek, se]) => { // söz, ekran, ses: kaset tuşuna bu yeter
    M ??= me?.YOL ? me : null; ekran ??= ek && kurDene(() => ek.ekranKur(ctx, { mobil })); if (kaset === SESSIZ) kaset = (se && kurDene(() => se.kasetKur(ctx, { mobil }))) || SESSIZ;
    if (ekran) ekran.kasetDokun = kasetTus; if (!M || !ekran || kaset === SESSIZ) hafifSoz = null; // eksik kalan sonra yeniden denenir
  }));
  function yukle() {
    if (hazir || yukleniyor || deneme >= 3 || saat - sonDeneme < 60) return yukleniyor; deneme++; sonDeneme = saat;
    return (yukleniyor = (async () => {
      await yerAl();
      await hafifAl(); const [ko, go, es] = await Promise.all([import('./berfin-koltuk.js'), import('./berfin-govde.js'), import('./berfin-esya.js')].map(al));
      koltuk ??= ko && kurDene(() => ko.koltukKur(ctx, { mobil })); govde ??= go && kurDene(() => go.govdeKur(ctx, { mobil })); if (esya === ESYASIZ) esya = (es && kurDene(() => es.esyaKur(ctx, { mobil }))) || ESYASIZ;
      if (!Y || !M || !ekran || !koltuk || !govde) return; // hikâye bu olmadan oynanamaz; kaset ve eşya eksikse sessizce sürer
      await Promise.all([al(Promise.resolve(kurDene(() => govde.hazirla()))), al(Promise.resolve(kurDene(() => koltuk.hazirla())))]);
      elTeyp ??= es && kurDene(() => es.teypModeli({ mobil, kulp: 'dik' })); teypElde(true);
      for (const m of [govde, esya]) if (m.grup && !m.grup.parent) ctx.sahne.add(m.grup);
      al(Promise.resolve(kurDene(() => kaset.yukle()))); hazir = true;
    })().finally(() => { yukleniyor = null; }));
  }
  const teypElde = (a) => { if (elTeyp?.grup) govde?.tasi?.(a ? elTeyp.grup : null); }; // binene dek ve seyir yerinde teyp Berfin'in elinde
  const bosta = (f) => (globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 60));
  function haritayaKoy() { // büyük haritanın durak listesi (harita.js); listeyi her açılışta okur
    import('./harita.js').then((h) => { const L = h.HIZLI_DURAKLAR, b = Y.BEKLEME; if (Array.isArray(L) && !L.some((q) => q.id === 'berfin')) L.push({ id: 'berfin', ad: 'Berfin: B Yüzü', x: b.dur.x, z: b.dur.z, yon: b.dur.yon, arac: true, not: 'Yol hikâyesi: saray yolunda biri bekliyor' }); }).catch(() => {});
  }

  // ---- durum ----
  let evre = 'bekliyor', J = null, saat = 0, sorguT = 0, bekleT = 0, araT = 0, esyaT = 0, tekrar = false, yayaGeldi = 0, uzaklas = false, elEtti = false, uygunsuzN = 0, sonSoz = -1e9, engelT = -1e9, govdede = false;
  let ilerleme = null, oranZor = 0, konusan = null, kapamaT = 0, teyp = null, kartT = 0, kilit = false, bendeKonus = false;
  const son = { x: NaN, z: NaN, arac: null }, izl = { uzakT: 0, disT: 0, durT: 0, hizT: 0, sapT: 0, sapti: false, indi: false, lafT: -1e9, uygunsuzT: -1e9 };
  const lafSira = [];
  const surer = () => evre !== 'bekliyor' && evre !== 'bitti';
  const oyuncu = { x: 0, z: 0, y: 0 }, konumAl = () => { const k = kip.konum?.() ?? surus; oyuncu.x = k.x; oyuncu.z = k.z; oyuncu.y = k.y ?? 0; return oyuncu; };
  const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // ---- bekleyişler ----
  const bekleyen = new Set();
  const bekle = (j, kosul, azami = Infinity) => new Promise((coz, at) => { if (j.kesik) at(KESILDI); else bekleyen.add({ j, kosul, azami, t: 0, coz, at }); });
  const sn = (j, s) => bekle(j, null, s);
  async function yaris(j, soz, azami) { let bitti = false, deger; Promise.resolve(soz).then((v) => { deger = v; bitti = true; }, () => { bitti = true; }); await bekle(j, () => bitti, azami); return deger; }
  function bekleyenYurut(dt) { for (const b of bekleyen) { if (b.j.kesik) { bekleyen.delete(b); b.at(KESILDI); continue; } b.t += dt; let ok = false; try { ok = !!b.kosul?.(dt); } catch { ok = false; } if (ok || b.t >= b.azami) { bekleyen.delete(b); b.coz(ok); } } }

  // ---- kararma ----
  let perdeEl = null;
  function perde(a) {
    if (!perdeEl) { if (!a) return; perdeEl = document.createElement('div'); perdeEl.id = 'berfinPerde'; perdeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .4s;z-index:60'; document.body.appendChild(perdeEl); void perdeEl.offsetWidth; }
    perdeEl.style.opacity = a ? '1' : '0';
  }

  // ---- başka iş sürüyor mu ----
  const HK = ctx.hikaye, eskiDurum = HK?.durum;
  if (HK && typeof eskiDurum === 'function') HK.durum = (...a) => (surer() && Y ? api.durum() : eskiDurum.apply(HK, a)); // sürüş kartı, ok şeridi ve harita hedefi bu kaynaktan okur (surus-ekran.js, harita.js)
  const defterMotor = () => globalThis.window?.__hikaye?.motor ?? null;
  function hikayeEngeli() { // Dayının Defteri: yalnız bekleyen görev engel değil; yolcu, yük, süre, emanet araç, konuşma engel
    const m = defterMotor(); if (!m) return !!ctx.hikaye?.mesgul?.();
    try {
      const S = m.kayit?.(); if (!S?.etkin || S.ertele) return false; const e = S.etkin;
      if (e.binen?.length || e.yuk || (Number.isFinite(e.kalan) && !e.kaldi) || m.konusuyor?.()) return true;
      const D = (ctx.hikaye?.durum === eskiDurum ? eskiDurum : eskiDurum ?? ctx.hikaye?.durum)?.call(ctx.hikaye); return !!D?.telefon || !!m.adim?.()?.arac || !!m.gorev?.()?.arac;
    } catch { return false; }
  }
  const ENGELLER = [ // [ad, sürüyor mu]
    ['görev', () => ctx.gorevler?.aktif],
    ['taksi', () => { const t = ctx.taksi?.durum?.(); return ctx.taksi?.vardiya || ctx.taksi?.sefer || t?.vardiya || t?.sefer; }],
    ['taşıma', () => ctx.tasima?.isAcik || ctx.tasima?.is || ctx.tasima?.durum?.()?.is],
    ...['erzak', 'kurtarma'].map((ad) => [ad, () => { const o = ctx[ad]; return o?.mesgul?.() || o?.isAcik || o?.is || o?.durum?.()?.is; }]),
    ['otobüs', () => ctx.otobus?.durum?.() || ctx.otobus?.asama], ['şoför', () => ctx.sofor?.durum?.()?.asama ?? ctx.sofor?.asama],
    ['konuşma', () => ctx.konusma?.aktif], ['kurye', () => ctx.tendurekUi?.kurye?.()],
    ['rota', () => { const r = ctx.etkinRota?.(); return r && (r.noktalar ?? r).length > 1; }], ['defter', hikayeEngeli],
  ];
  const engel = () => { for (const [ad, f] of ENGELLER) { try { if (f()) return ad; } catch { /* o iş kurulmamış */ } } return ''; };
  const defterAcik = () => { try { return !!window.__hikaye?.defter?.acikMi?.(); } catch { return false; } };
  function defterDurdur(v) { // hikâye sürerken Dayının Defteri araya giremez; sayfa kapanırsa sonraki açılışta geri verilir
    const m = defterMotor(); if (!m?.araVer) { if (!v && kayit.ara) return; return; }
    try { if (v) { if (!m.kayit?.()?.ertele) { m.araVer(true); kayit.ara = 1; kaydet(); } } else if (kayit.ara) { m.araVer(false); kayit.ara = 0; kaydet(); } } catch { /* defter kendi yoluna */ }
  }

  // ---- ses, yüz, kaset ----
  function agiz(dt) { // yazılı söz: yalancı hece ritmi
    const k = konusan, v = !k ? 0 : Math.max(0, Math.sin(k.t * 13.1) * 0.5 + Math.sin(k.t * 7.3 + 1) * 0.35 + 0.25) * sinir((k.sn - k.t) * 3, 0, 1); if (k) { k.t += dt; if (k.t > k.sn) konusan = null; }
    if (koltuk?.oturuyor) koltuk.konus(v, k?.duygu ?? null); else if (!bendeKonus) govde?.konus(v, k?.duygu ?? null);
  }
  function kart() { // kaset kartı; bant sönerken makara döner
    if (!teyp) { ekran?.kaset(null); return; }
    ekran?.kaset({ yuz: teyp.yuz, ad: M?.EKRAN?.kaset?.ad ?? 'Saray yolu', sn: (kaset.sn || 0) + teyp.ek, sure: kaset.sure || 150 });
  }
  const YUZLER = ['a', 'b', 'son']; let kasetSira = -1, dugmeVar = false, ipucuT = 0, kasetDeneme = 0;
  function kasetTus() { // hikâyeden sonra: çal / kapat
    if (surer() || !kayit.kaset || !arabada()) return; ipucuT = 0; ekran?.ipucu(null);
    if (kasetSira >= 0) { kasetSira = -1; kaset.dur(0.6); kaset.efekt('tus'); teyp = null; kart(); return; }
    if (kaset === SESSIZ || !ekran) { if (kasetDeneme++ < 3) hafifAl().then(() => { if (kaset !== SESSIZ && ekran && kasetSira < 0) kasetTus(); }); return; }
    kaset.efekt('tus'); kaset.kis(0); yuzCal(0);
  }
  function yuzCal(i) { kasetSira = i < YUZLER.length ? i : -1; dugmeVar = false; if (kasetSira < 0) teyp = null; else { teyp = { yuz: YUZLER[i], ek: 0, donuyor: true }; kaset.cal(YUZLER[i], { bastan: true }); if (i) kaset.efekt('cevir'); } kart(); }
  function kasetBak() { // saniyede üç kez: yüz bitince sıradaki; telefonda dururken karta dokununca çalar
    if (kasetSira >= 0 && !kaset.calan) yuzCal(kasetSira + 1); if (!mobil || !kayit.kaset) return;
    const v = kasetSira < 0 && arabada() && Math.abs(surus.hiz) < 2; if (v && !ekran) { if (kasetDeneme < 1) { kasetDeneme++; bosta(hafifAl); } return; }
    if (v !== dugmeVar && kasetSira < 0) { dugmeVar = v; ekran?.kaset(v ? { yuz: 'a', ad: M?.EKRAN?.ipucu?.calMobil ?? 'Kaseti çal', sn: 0, sure: 150 } : null); }
  }

  // ---- hikâyeyi kes / temizle ----
  const sutun = (v) => { const m = ctx.d.gruplar?.isik?.material; if (m && sutunVar !== v) { sutunVar = v; m.visible = v; } }; let sutunVar = true;
  function temizle() {
    sutun(true);
    const sis = ctx.konusma; if (bendeKonus && sis?.aktif) { try { sis.gec(); } catch { /* bitmiş */ } } bendeKonus = false; if (kip.aktifAd === 'konusma') kip.gec(surKip);
    kilit = false; konusan = null; lafSira.length = 0; teyp = null; kasetSira = -1; dugmeVar = false; perde(false);
    if (ekran) { ekran.kaset(null); ekran.ipucu(null); ekran.kapat(); } kaset.kis(0); kaset.dur(0.4);
    if (koltuk) { koltuk.konus(0, null); koltuk.teyp(false); if (koltuk.oturuyor) koltuk.kalk(); } if (govde) { govde.dur(); govde.konus(0, null); govde.salla(false); teypElde(true); }
    defterDurdur(false);
  }
  function kes(neden, yazi) {
    const j = J; J = null; if (j) j.kesik = true; for (const b of [...bekleyen]) if (b.j.kesik) { bekleyen.delete(b); b.at(KESILDI); }
    const surdu = surer(); temizle(); evre = 'bekliyor'; tekrar = surdu || tekrar; uzaklas = true; bekleT = 0; govdede = false; govde?.goster(false); sonNeden = neden;
    if (surdu && yazi !== null) { const v = !yazi && ['uzaklasti', 'uzun', 'birakti'].includes(neden) && sec1(M?.LAF?.bozuldu); bildir(v ? `Berfin: ${v}` : yazi ?? M?.EKRAN?.durum?.durdu ?? 'Hikâye durdu.'); }
  }
  let sonNeden = '';
  const guvenli = (j, soz) => soz.catch((h) => { if (h === KESILDI) return; if (!j.kesik) { sonNeden = String(h?.stack ?? h); kes('hata', M?.EKRAN?.durum?.acilamadi); } });

  // ---- konuşma (konusma.js) ----
  const bina = (x, z) => !!d.dizin?.icinde?.(x, z);
  const aracKapatir = (s, x, z) => { if (!s) return false; const a = x - s.x, b = z - s.z, fx = Math.sin(s.yon), fz = Math.cos(s.yon); return Math.abs(a * fx + b * fz) < 2.7 && Math.abs(a * fz - b * fx) < 1.25; };
  const arabaIcinde = (x, z) => aracKapatir(d.surus, x, z) || aracKapatir(ctx.arazi?.surus, x, z);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // P'ye bakan çekim: yon0 yönünde uz metre; araba ya da bina varsa çevresinde boş açı aranır
  function cekim(P, yon0, uzak, y, fov, bakY) {
    for (const e of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6]) {
      const a = yon0 + e, x = P.x + Math.sin(a) * uzak, z = P.z + Math.cos(a) * uzak; let bos = true;
      for (let q = 0.4; q <= 1.05 && bos; q += 0.15) { const px = P.x + (x - P.x) * q, pz = P.z + (z - P.z) * q; if (bina(px, pz) || arabaIcinde(px, pz)) bos = false; }
      if (bos || e === 2.6) return { poz: V3(x, Math.max(P.y + (bos ? y : 2.6), yuzey(x, z) + 0.5), z), bak: V3(P.x, P.y + bakY, P.z), fov, kayma: V3(Math.cos(a) * 0.02, 0, -Math.sin(a) * 0.02) };
    }
  }
  function cekimler(P, O, araba) { // P Berfin, O oyuncu (araba: O arabadır)
    const yon = Math.atan2(O.x - P.x, O.z - P.z), L = Math.max(0.5, uz(P, O)), or = { x: (P.x + O.x) / 2, z: (P.z + O.z) / 2, y: Math.min(P.y, O.y) };
    const yan = [Math.PI / 2, -Math.PI / 2].find((a) => !bina(or.x + Math.sin(yon + a) * 5, or.z + Math.cos(yon + a) * 5)) ?? Math.PI / 2;
    const omuz = (s) => { const ax = Math.sin(yon), az = Math.cos(yon), x = P.x - ax * 0.85 + az * 0.6 * s, z = P.z - az * 0.85 - ax * 0.6 * s; return { x, z, bos: !bina(x, z) }; }, q = [omuz(1), omuz(-1)].find((o) => o.bos) ?? omuz(1);
    return {
      berfin: cekim(P, yon + 0.3, 1.8, 1.6, 38, 1.5), genis: cekim(or, yon + yan, Math.max(3.8, L * 0.6 + 2.8), 2, 44, 1),
      oyuncu: { poz: V3(q.x, Math.max(P.y + 1.66, yuzey(q.x, q.z) + 0.5), q.z), bak: V3(O.x, O.y + (araba ? (/minibus|panelvan|kesif|kamyonet|suv/.test(aracTur()) ? 1.3 : 1.05) : 1.45), O.z), fov: araba ? 36 : 40, kayma: V3(Math.cos(yon) * 0.02, 0, -Math.sin(yon) * 0.02) },
    };
  }
  const fYut = (e) => { if (e.code === 'KeyF' && !ctx.konusma?.aktif) { e.preventDefault(); e.stopImmediatePropagation(); } }, fKoru = () => { addEventListener('keydown', fYut, true); setTimeout(() => removeEventListener('keydown', fYut, true), 700); }; // söz bitince fazladan basılan F arabadan indirmesin
  // kipSonra: bitince geçilecek kip ve verisi (yoksa geldiği kip)
  function konus(j, blok, durum, C, { P, eylemler = {}, kipSonra, oturan = false, bakis } = {}) {
    return new Promise((coz, at) => {
      if (j.kesik) return at(KESILDI);
      const sis = konusmaSistemi(ctx), eski = kip.aktifAd, k = kip.konum?.() ?? surus, oy = { x: k.x, y: k.y, z: k.z, yon: k.yon ?? 0 }; let iz = '', izT = 0;
      surus.hiz = 0; surus.yanalHiz = 0; surus.sonDarbe = 0; ekran.kapat(); const adam = eski === 'yaya' ? ctx.yaya?.karakter : null; let adamYon = Math.atan2(P.x - oy.x, P.z - oy.z); // yaya konuşurken oyuncunun gövdesi de görünür
      const kapat = (kesti) => { bendeKonus = false; fKoru(); govde.konus(0, null); if (adam?.grup) adam.grup.visible = false; if (kip.aktifAd === 'konusma') { const s = kipSonra ?? (eski === 'yaya' ? { ad: 'yaya', veri: { x: oy.x, y: oy.y, z: oy.z, yon: Math.atan2(P.x - oy.x, P.z - oy.z) } } : { ad: eski === 'konusma' ? surKip : eski }); kip.gec(s.ad, s.veri); } if (j.kesik) at(KESILDI); else coz({ durum, gecildi: !!kesti }); };
      const tamam = sis.baslat({
        ad: 'berfin', sessiz: true, veri: { KISILER: M.KISILER, CUMLELER: blok.CUMLELER, AKIS: blok.AKIS }, durum, eylemler,
        sahne: {
          konum: oy, cekim: (ad) => C[ad] ?? (ad === 'baba' || ad === 'cocuk' ? C.genis : C.berfin),
          konusuyor: (kim, seviye, dt) => { if (oturan) (surKip === 'arazi' ? ctx.arazi?.model : d.araba?.model)?.kollariGuncelle?.(); /* araç kipi durunca sürücü sekiz karede gizleniyor (glb-surucu.js): konuşurken koltuğu boş kalmasın */ govde.konus(kim === 'berfin' ? seviye : 0, null); kaset.kis(kim ? 0.85 : 0); const e = sis.ekran, y = e?.satir ?? (e?.secenek?.length ? 'sec' : ''); if (adam?.grup) { adam.grup.rotation.y += acik(adamYon - adam.grup.rotation.y) * Math.min(1, dt * 3); adam.animasyon?.(dt, { hiz: 0, kosuyor: false, havada: false, girdi: false, hedef: 0, fark: 0, kalan: 0, zeminY: yuzey }); }
            if (y !== iz) { iz = y; izT = 0; const b = bakis?.(y); if (b !== undefined) adamYon = b; } else if ((izT += dt) > 25) { izT = 0; if (iz === 'sec') sis.sec(0); else sis.ilerle(); } }, // oyuncu dokunmazsa akış kilitlenmez
          basKonum: (kim, v) => (kim === 'berfin' ? govde.bas(v) ?? v : kim === 'oyuncu' && !oturan ? v.set(oy.x, (oy.y ?? 0) + 1.8, oy.z) : null),
        },
        bitince: (_, iptal) => kapat(iptal),
      });
      if (tamam === false) return at(new Error('konuşma başlayamadı')); bendeKonus = true; if (adam?.grup) { adam.grup.position.set(oy.x, oy.y ?? yuzey(oy.x, oy.z), oy.z); adam.grup.visible = true; }
    });
  }

  // ---- evre: karsilama ----
  async function karsila(j) {
    evre = 'karsilama'; defterDurdur(true); const onceYaya = yayaGeldi > 0; yayaGeldi = 0; const b = Y.BEKLEME, P = { x: b.x, z: b.z, y: yuzey(b.x, b.z) }, araba = arabada(), O = araba ? { x: surus.x, z: surus.z, y: surus.y ?? yuzey(surus.x, surus.z) } : { ...konumAl() };
    govde.salla(false); govde.bak(O.x, O.y + 1.2, O.z); ekran.ipucu(null);
    await konus(j, M.KARSILAMA, { arabasiz: onceYaya, tekrar: tekrar || kayit.bitti > 0 }, cekimler(P, O, araba), { P, oturan: araba });
  }

  // ---- evre: biniyor ----
  function kapiYolu(S, K) { // arabanın çevresinden kapıya: köşelerden dolaşır
    const fx = Math.sin(surus.yon), fz = Math.cos(surus.yon), L = [], yer = (sag, il) => nokta(surus.x - fz * sag + fx * il, surus.z + fx * sag + fz * il), a = S.x - surus.x, b = S.z - surus.z, sag = -a * fz + b * fx, il = a * fx + b * fz, e = il >= 0 ? 3.1 : -3.1;
    if (sag < 1.15) { if (sag < 0 && Math.abs(il) < 3) L.push(yer(Math.min(sag, -1.6), e)); L.push(yer(1.6, e)); } L.push(nokta(K.x, K.z)); return L;
  }
  async function bin(j) {
    evre = 'biniyor'; govde.salla(false); let gecen = 0, sesT = -99;
    for (let tur = 0; tur < 8; tur++) {
      // oyuncu yayaysa arabasına binmesi, araba durup yakında olması beklenir
      const uygunMu = () => arabada() && Math.abs(surus.hiz) < 1 && uz(surus, govde.konum ?? Y.BEKLEME) < 16 && koltuk.uygun().ok;
      if (!(await bekle(j, (dt) => { if (uygunMu()) return true; if ((sesT += dt) > 0 && arabada()) { sesT = -26; bekleSoz(); } return false; }, 180))) { kes('binilmedi'); throw KESILDI; }
      const K = koltuk.kapi(), s = surus, x0 = s.x, z0 = s.z; let vardi = false, kacti = false; Promise.resolve(govde.yuru(kapiYolu(govde.konum ?? Y.BEKLEME, K), 1.45)).then((v) => { vardi = v !== false; }, () => {}); // false: kesildi, on iki saniyede kararma oturtur
      await bekle(j, (dt) => { gecen += dt; kacti = Math.hypot(s.x - x0, s.z - z0) > 1.2 || !arabada() || s !== surus; return vardi || kacti || gecen > 12; }, 14);
      if (kacti) { govde.dur(); gecen = 0; continue; }
      if (!vardi) { perde(true); await sn(j, 0.45); govde.dur(); }
      if (!koltuk.uygun().ok || !arabada()) { perde(false); continue; }
      kaset.efekt('kapi'); await sn(j, 0.25); govde.goster(false); koltuk.otur(); perde(false); await sn(j, 0.5); return;
    }
    kes('binilmedi'); throw KESILDI;
  }
  function bekleSoz() { // araba uygun değil ya da uzaklaştı
    const u = koltuk.uygun(), y = arabada() && !u.ok ? uygunsuzSoz(u.neden) : sec1(M.LAF?.bekliyor); if (y) seslen(y);
  }
  const uygunsuzSoz = (neden) => { const U = M.LAF?.uygunsuz ?? {}; return sec1(U[neden] ?? U.genel); };
  const mesgulSoz = () => { const y = sec1(M.LAF?.mesgul); if (y) seslen(y); else bildir(M.EKRAN?.durum?.mesgul ?? 'Önce elindeki işi bitir, Berfin bekler'); };
  function seslen(yazi) { konusan = { t: 0, sn: 1 + yazi.length * 0.05, duygu: null }; ekran.soyle({ kim: 'berfin', ad: M.KISILER.berfin.ad, renk: M.KISILER.berfin.renk, yazi, sn: sure(yazi) }); sonSoz = saat; }

  // ---- evre: yol ----
  const sure = (y) => sinir(0.9 + Array.from(String(y)).length * 0.06, 2, 6.2), ARA = 0.35, EK_SURE = 0.15, HARF_SN = 17, VARIS_SN = 90; // sn: iki söz arası · bekleyişlerin kare payı · okunabilir en hızlı söz (harf/sn) · varışta sözler için en çok bekleme
  const oranSimdi = () => Math.max(oranZor, ilerleme?.oran(surus.x, surus.z) ?? 0), yolda = () => arabada() && !!koltuk?.oturuyor && !defterAcik();
  const vardiMi = () => { const v = Y.VARIS, u = uz(surus, v); return u <= Math.max(v.r, 14) || (u < 40 && oranSimdi() >= 0.985); };
  let kalanIs = 0, varisT = 0;
  // Sözler sıkışır, atlanmaz: kalan yol süresi kalan sözlere yetmiyorsa her satır kısalır (okunabilir en kısa süreye dek); artan söz varışta, arabada söylenir
  const katsayi = () => { const v = Math.max(9, Math.abs(surus.hiz)), t = (vardiMi() ? 18 - varisT : (ilerleme?.kalan(surus.x, surus.z) ?? 4000) / v + 6); return sinir(t / Math.max(1, kalanIs), 0.48, 1); };
  function eylem(ad, s) {
    if (ad === 'teyp') { koltuk.teyp(true, { donuyor: false }); kaset.efekt('tus'); return 0.2; }
    if (ad === 'cal-a' || ad === 'cal-b') { const yuz = ad.slice(-1); kaset.efekt('tus'); koltuk.teyp(true, { donuyor: true, kapak: 0 }); kaset.cal(yuz, { bastan: true, dongu: true }); teyp = { yuz, ek: 0, donuyor: true }; const b = M.EKRAN?.bolum?.[yuz]; if (b) ekran.bolum(b.ust, b.ad); return 0.2; }
    if (ad === 'cal-son') { kaset.kis(0); kaset.cal('son', { bastan: true }); teyp = null; return 0; }
    if (ad === 'dur') { if (s?.sonme) { kaset.dur(s.sonme); if (teyp) teyp.sustu = true; return 0; } kaset.dur(0.12); if (teyp) teyp.donuyor = false; koltuk.teyp(true, { donuyor: false }); return kaset.efekt('bitti') || 0.3; } // sonme: ses söner, bant döner
    if (ad === 'cevir') { koltuk.teyp(true, { donuyor: false, kapak: 1 }); return kaset.efekt('cevir') || 1.75; }
    return 0;
  }
  async function satir(j, s, laf = false) {
    await bekle(j, yolda); const kis_ = M.KISILER[s.kim] ?? M.KISILER.berfin, kat = laf ? 0.9 : katsayi(), sr = Math.max(sure(s.yazi) * kat, Array.from(s.yazi).length / HARF_SN); kalanIs = Math.max(0, kalanIs - (laf ? 0 : sure(s.yazi) + ARA + EK_SURE));
    const e = s.eylem ? eylem(s.eylem, s) : 0; if (s.eylem === 'cal-b' || s.eylem === 'dur') await sn(j, Math.min(1, e + 0.3) * kat);
    if (varisT > VARIS_SN && !s.eylem && !laf) return; // kalan sözler varışta, arabada söylenir; eylem hiç atlanmaz
    kaset.kis(s.eylem === 'dur' && s.sonme ? 0.3 : 1); koltuk.bak(s.kim === 'berfin' ? 'sofor' : s.kim === 'sen' ? 'sofor' : 'cam'); if (s.kim === 'berfin') konusan = { t: 0, sn: sr * 0.85, duygu: s.duygu ?? null };
    await yaris(j, ekran.soyle({ kim: s.kim, ad: kis_.ad, renk: kis_.renk, yazi: s.yazi, sn: sr }), sr + 1.5);
    if (s.eylem === 'cevir') await sn(j, Math.max(0, e - sr) * kat); if (s.kim === 'berfin') koltuk.bak('yol'); await sn(j, ARA * kat);
  }
  async function yol(j) {
    evre = 'yol'; ilerleme = Y.ilerlemeKur(ctx.yolAgi); oranZor = 0; varisT = 0; Object.assign(izl, { uzakT: 0, disT: 0, durT: 0, hizT: 0, sapT: 0, sapti: false, indi: false, lafT: saat, tur: aracTur() }); defterDurdur(true); cizgi = null; yolT = 0;
    kalanIs = 0; for (const b of M.YOL) { for (const s of b.satirlar) kalanIs += sure(s.yazi) + ARA + EK_SURE; if (b.secenek) kalanIs += 7; }
    const ac = M.EKRAN?.bolum?.acilis; if (ac) ekran.bolum(ac.ust, ac.ad); koltuk.bak('yol');
    for (const b of M.YOL) {
      for (;;) { // durağın yeri gelene dek; boşlukta duruma göre laf
        await bekle(j, () => yolda() && (oranSimdi() >= b.an || lafSira.length || vardiMi())); if (oranSimdi() >= b.an || vardiMi()) { if (lafSira.length && !vardiMi() && oranSimdi() < b.an + 0.02) await lafSoyle(j); break; } await lafSoyle(j);
      }
      for (const s of b.satirlar) await satir(j, s);
      if (b.secenek?.length) {
        await bekle(j, yolda); let i = 0;
        if (varisT <= VARIS_SN) { const E = M.EKRAN?.ipucu; if (E) ekran.ipucu(mobil ? E.secimMobil : E.secim); const c = await yaris(j, ekran.sec(b.secenek.map((o) => o.yazi), 9 * Math.max(0.6, katsayi())), 11); ekran.ipucu(null); i = b.secenek[c] ? c : 0; }
        kalanIs = Math.max(0, kalanIs - 7); for (const s of b.secenek[i].cevap ?? []) await satir(j, s);
      }
      kaset.kis(0);
    }
    lafSira.length = 0; await bekle(j, () => (yolda() || (koltuk.oturuyor && kip.aktifAd === 'yaya' && uz(konumAl(), surus) < 30)) && vardiMi() && Math.abs(surus.hiz) < 0.8);
  }
  async function lafSoyle(j) { const ad = lafSira.shift(), L = ad && (ad === 'hizli' && oranSimdi() > 0.54 && Math.random() < 0.5 ? M.LAF.hizliSonra : M.LAF[ad]); if (!L) return; izl.lafT = saat; await satir(j, { kim: 'berfin', yazi: sec1(L) }, true); kaset.kis(0); }
  const lafEkle = (ad, ara = 25) => { if (saat - izl.lafT < ara || lafSira.length || !M.LAF?.[ad]) return; lafSira.push(ad); };
  let yolT = 0, cizgi = null;
  function yolIzle(dt) { // yolda olan biten: iniş, araç değişimi, sapma, hız, çarpma, yakıt
    const s = surus, ar = arabada(), v = Math.abs(s.hiz); yolT += dt; if (yolT > 2700) return kes('uzun');
    if (aracTur() !== izl.tur) { izl.tur = aracTur(); if (koltuk.oturuyor) koltuk.kalk(); }
    if (!koltuk.oturuyor && ar && v < 40) { const u = koltuk.uygun(); if (u.ok) { koltuk.otur(); koltuk.teyp(!!teyp, { donuyor: !!teyp?.donuyor }); } else if (saat - izl.uygunsuzT > 30) { izl.uygunsuzT = saat; seslen(uygunsuzSoz(u.neden)); } }
    if (!ar && kip.aktifAd !== 'konusma') { if (!izl.indi) { izl.indi = true; if (teyp?.donuyor) kaset.dur(0.4); seslen(sec1(M.LAF.indin)); } const u = uz(konumAl(), s); izl.disT += dt; izl.uzakT = u > 1000 ? izl.uzakT + dt : 0; if (izl.uzakT > 60 || izl.disT > 900) return kes('birakti'); return; }
    if (izl.indi) { izl.indi = false; izl.uzakT = izl.disT = 0; if (teyp?.donuyor && !teyp.sustu) { kaset.efekt('tus'); kaset.cal(teyp.yuz, { bastan: false, dongu: true }); } izl.lafT = -1e9; lafEkle('bindin'); }
    if (vardiMi() && v < 1) varisT += dt; if (!ilerleme) return;
    const yan = ilerleme.uzak(s.x, s.z); if (yan > 1000) { if ((izl.uzakT += dt) > 60) return kes('uzaklasti'); } else izl.uzakT = 0;
    if (yan > 120) { if ((izl.sapT += dt) > 5) { if (!izl.sapti) { izl.sapti = true; izl.lafT = Math.min(izl.lafT, saat - 26); } if (!lafSira.includes('saptin') && (izl.sapT < 6 || izl.sapT % 45 < dt)) { lafSira.length = 0; lafEkle('saptin'); } } } else { if (izl.sapti && yan < 25) { izl.sapti = false; lafEkle('dondun', 12); } izl.sapT = 0; }
    if (s.sonDarbe > 0.9) lafEkle('carpma'); izl.hizT = v > 27 ? izl.hizT + dt : 0; if (izl.hizT > 4) { izl.hizT = 0; lafEkle('hizli'); }
    izl.durT = v < 1.2 && !vardiMi() ? izl.durT + dt : 0; if (izl.durT > 25) { izl.durT = -40; lafEkle('yavas'); }
    if (s.yakit <= 0.05 && v < 0.5 && izl.durT > 2) { s.yakit = 15; bildir('Bagajdaki bidonu depoya boşalttın.'); }
  }

  // ---- evre: vardi, son, bitti ----
  // Oyunun saraydaki sarı hedef sütunu (sahne.js isik): yolda uzaktan yön gösterir, varınca çekime girmesin. hikaye.js gibi ağın değil malzemenin görünürlüğü değişir
  async function var_(j) {
    evre = 'vardi'; kilit = true; sutun(false); ekran.ipucu(null); const S = Y.SEYIR, K = koltuk.kapi(); await sn(j, 0.6);
    kaset.efekt('kapi'); koltuk.teyp(false); teyp = null; koltuk.kalk(); teypElde(true); govde.yerles(K.x, K.z, K.yon); govde.goster(true); govdede = true;
    Promise.resolve(govde.yuru([...cikisYolu(S.berfin, K), nokta(S.berfin.x, S.berfin.z)], 1.5)).catch(() => {}); await sn(j, 4.2); perde(true); await sn(j, 0.45);
    govde.dur(); govde.yerles(S.berfin.x, S.berfin.z, S.berfin.yon);
  }
  const cikisYolu = (H, K) => { const fx = Math.sin(surus.yon), fz = Math.cos(surus.yon), a = H.x - surus.x, b = H.z - surus.z, sag = -a * fz + b * fx, il = a * fx + b * fz, e = il >= 0 ? 3.2 : -3.2; return sag < 1.3 ? [nokta(surus.x - fz * 1.6 + fx * e, surus.z + fx * 1.6 + fz * e)] : []; };
  async function sonu(j) {
    evre = 'son'; const S = Y.SEYIR, b = S.berfin, P = { x: b.x, z: b.z, y: yuzey(b.x, b.z) }, o = S.oyuncu, O = { x: o.x, z: o.z, y: yuzey(o.x, o.z) }, k = S.kamera;
    kip.gec('yaya', { x: o.x, z: o.z, yon: o.yon ?? b.yon }); setTimeout(() => perde(false), 800);
    const C = cekimler(P, O, false); if (k) C.genis = { poz: V3(k.x, Math.max(k.y, yuzey(k.x, k.z) + 0.5), k.z), bak: V3(k.bak.x, k.bak.y, k.bak.z), fov: 46, kayma: V3(0.02, 0, 0.01) };
    // önce ikisi de ovaya bakar; veda sözlerinde birbirlerine dönerler
    const ux = (k?.bak.x ?? P.x) - (k?.x ?? P.x), uzz = (k?.bak.z ?? P.z - 1) - (k?.z ?? P.z), ul = Math.hypot(ux, uzz) || 1, ova = () => govde.bak(P.x + (ux / ul) * 400, P.y - 20, P.z + (uzz / ul) * 400), veda = new Set(M.SON.AKIS.veda?.soyle ?? []); ova();
    const bakis = (id) => { if (!id || id === 'sec') return undefined; if (veda.has(id)) { govde.bak(O.x, O.y + 1.55, O.z); return Math.atan2(P.x - O.x, P.z - O.z); } ova(); return Math.atan2(ux, uzz); };
    await konus(j, M.SON, {}, C, { P, bakis, eylemler: { 'cal-son': () => eylem('cal-son') }, kipSonra: { ad: surKip } });
    kaset.dur(1.5); kaset.kis(0);
  }
  function bitir() {
    J = null; evre = 'bitti'; kilit = false; perde(false); sutun(true); kayit.kaset = true; kayit.bitti++; kaydet(); defterDurdur(false); tekrar = false; yayaGeldi = 0; bekleT = 0; teypElde(false); govde.bak(null); kart(); // teyp ve kaset oyuncuda kaldı
    const o = M.EKRAN?.odul; if (o) { ekran.bolum(o.ust, o.ad, 3.5); bildir(o.yazi); }
    const ip = M.EKRAN?.ipucu?.cal; if (ip && !mobil) { ipucuT = 9; ekran.ipucu(ip.replace('{tus}', TUS_AD)); }
    // "Yürüyerek" demişti: meydandan yola iner, gözden uzaklaşınca kaybolur
    const N = ilerleme?.noktalar ?? [], L = []; let m = 0, p = Y.SEYIR.berfin; for (let i = N.length - 1; i > 0 && m < 160; i--) { const q = nokta(N[i][0], N[i][1]); if (uz(q, Y.VARIS) < 8) { L.push(nokta(q.x - 4, q.z + 4)); continue; } m += Math.hypot(q.x - p.x, q.z - p.z); p = q; L.push(q); }
    if (L.length) Promise.resolve(govde.yuru(L, 1.35)).then((v) => { if (v !== false && evre === 'bitti') { govde.goster(false); govdede = false; } }, () => {});
  }

  const SIRA = { karsilama: karsila, biniyor: bin, yol, vardi: var_, son: sonu }, ADLAR = Object.keys(SIRA);
  function basla(ilk = 'karsilama') {
    const j = (J = { kesik: false }); surus.sonDarbe = 0; son.x = surus.x; son.z = surus.z; son.arac = surus;
    guvenli(j, (async () => { for (const ad of ADLAR.slice(ADLAR.indexOf(ilk))) { await SIRA[ad](j); if (j.kesik) throw KESILDI; } bitir(); })());
  }
  async function arabasiz() { // yaya geldi, araba yanında değil
    const j = (J = { kesik: false }), b = Y.BEKLEME, P = { x: b.x, z: b.z, y: yuzey(b.x, b.z) }; yayaGeldi++; uzaklas = true; govde.salla(false); govde.bak(oyuncu.x, oyuncu.y + 1.5, oyuncu.z);
    await guvenli(j, konus(j, M.ARABASIZ, { yine: yayaGeldi > 1 }, cekimler(P, { ...oyuncu }, false), { P })); if (J === j) J = null;
  }

  // ---- bekleme yeri: saniyede üç kez bakılır ----
  function bekleSorgu() {
    const k = konumAl(), b = Y.BEKLEME, u = Math.hypot(k.x - b.x, k.z - b.z);
    if (!hazir) { if (u < YAKIN_YUKLE && !yukleniyor && deneme < 3 && saat - sonDeneme >= 60) bosta(yukle); return; }
    if (!govdede && u < GOVDE_GOR) { govdede = true; govde.yerles(b.x, b.z, b.yon); govde.goster(true); } else if (govdede && u > GOVDE_GIZLE) { govdede = false; govde.salla(false); govde.goster(false); elEtti = false; }
    if (!govdede || J) return; if (u > 16) { uzaklas = false; uygunsuzN = 0; }
    if (u < 90 && !elEtti && !engel()) { elEtti = true; govde.salla(true); if (!kayit.bitti || tekrar) bildir('Yol kenarında biri el ediyor.'); else bildir('Berfin yine yol kenarında. Bir daha gidelim mi?'); }
    const ar = arabada(); if (u < 16) govde.bak(k.x, (k.y ?? 0) + 1.3, k.z); else govde.bak(null);
    if (defterAcik() || kip.aktifAd === 'konusma') return;
    if (ar && Math.abs(surus.hiz) < 1 && (u < 9 || uz(surus, b.dur ?? b) < 5)) {
      if (engel()) { if (saat - engelT > 45) { engelT = saat; govde.salla(false); mesgulSoz(); } return; }
      const a = koltuk.uygun(); if (!a.ok) { if (saat - sonSoz > 25 + 45 * uygunsuzN) { uygunsuzN++; govde.salla(false); seslen(uygunsuzSoz(a.neden)); } return; }
      if (uzaklas && !yayaGeldi) return; basla(); return;
    }
    if (kip.aktifAd === 'yaya' && u < 3 && !uzaklas) {
      if (engel()) { if (saat - engelT > 45) { engelT = saat; mesgulSoz(); } return; }
      const yanda = uz(d.surus, b) < 15 && koltuk.uygun().ok ? 'arac' : ctx.arazi?.surus && uz(ctx.arazi.surus, b) < 15 && (ctx.ekonomi?.isAcikMi?.('kis') ?? true) ? 'arazi' : ''; // yayayken uygun() kasaba arabasına bakar
      if (yanda) { aracSec(yanda); yayaGeldi = 0; basla(); } else arabasiz();
    }
  }

  const kasetTusuMu = () => kayit.kaset && ctx.girdi?.tusuAldi && arabada() && ctx.girdi.tusuAldi(TUS); // açılışın ilk saniyelerinde basılırsa da boşa gitmez

  // ---- her kare ----
  function guncelle(dt) {
    dt = Math.min(dt, 0.1); saat += dt; aracSec();
    if (!Y) { if (kasetTusuMu()) yerAl().then(() => { if (Y) kasetTus(); }); if (saat > 4 && !yerSoz && !yerSirada && yerDeneme < 3) { yerDeneme++; yerSirada = true; bosta(() => { yerSirada = false; yerAl(); }); } return; } // sırada bekleyen iş her karede yeniden sayılmaz
    if (kayit.ara && !surer() && (araT += dt) > 5) { araT = 0; defterDurdur(false); }
    if (!surer()) {
      if (kasetTusuMu()) kasetTus();
      if ((sorguT += dt) > 0.33) { sorguT = 0; if (evre === 'bekliyor') bekleSorgu(); else bittiSorgu(); kasetBak(); }
      if (ipucuT > 0 && (ipucuT -= dt) <= 0) ekran?.ipucu(null);
    } else if (J && !bendeKonus) { // ışınlanma: hikâye yarıda kalır, kilitlenmez
      if (son.arac !== surus) { son.arac = surus; son.x = surus.x; son.z = surus.z; } if (evre !== 'karsilama' && Math.hypot(surus.x - son.x, surus.z - son.z) > 700) { son.x = surus.x; son.z = surus.z; return kes('isinlandi'); } son.x = surus.x; son.z = surus.z;
      if (kilit) { surus.hiz = 0; surus.yanalHiz = 0; } if (evre === 'yol') { yolIzle(dt); if (!J) return; }
    }
    if (bekleyen.size) bekleyenYurut(dt);
    if (!ekran) return;
    if (surer() || teyp || konusan || kaset.calan) {
      if (teyp?.donuyor && !kaset.calan && arabada()) teyp.ek += dt;
      const k = konumAl(); kaset.guncelle(dt, { kabin: arabada(), uzak: evre === 'son' ? 1 : uz(k, surus) }); agiz(dt); if ((kartT += dt) > 0.2) { kartT = 0; if (teyp) kart(); } if (koltuk?.oturuyor) koltuk.guncelle(dt); kapamaT = 1;
    } else if (kapamaT > 0) { kapamaT -= dt; agiz(dt); kaset.guncelle(dt, KAPALI); }
    ekran.guncelle(dt); if (govdede) { konumAl(); govde.guncelle(dt, oyuncu); } if ((esyaT += dt) > 0.2) { konumAl(); esya.guncelle(esyaT, oyuncu, evre); esyaT = 0; }
  }
  const KAPALI = { kabin: false, uzak: 0 };
  function bittiSorgu() {
    const k = konumAl(); if (govdede && uz(k, govde.konum ?? Y.SEYIR.berfin) > 200) { govdede = false; govde.dur(); govde.goster(false); }
    if ((bekleT += 0.33) > 1200 && !govdede && uz(k, Y.BEKLEME) > 400) { evre = 'bekliyor'; bekleT = 0; elEtti = false; teypElde(true); } // bir oyun günü kadar sonra yeniden bekler
  }

  // ---- dışarıya ----
  const D = { ad: '', yazi: '', hedef: { x: 0, z: 0, ad: '' }, oran: 0 };
  function durum() {
    if (!surer() || !Y || !M) return null; const H = M.EKRAN?.hedefler ?? {}, v = Y.VARIS, b = Y.BEKLEME; D.ad = M.EKRAN?.ad ?? 'Berfin: B Yüzü'; let h = b, ad = 'Berfin', y = H.biniyor;
    if (evre === 'yol') { if (!arabada()) { h = surus; ad = 'Araban'; y = H.geri; } else { h = v; ad = 'İshak Paşa Sarayı'; y = izl.sapti ? H.sapti : vardiMi() || oranSimdi() > 0.96 ? H.park : H.yol; } } else if (evre === 'vardi' || evre === 'son') { h = Y.SEYIR.berfin; y = H.seyir; } else if (evre === 'biniyor' && !arabada()) y = H.araba;
    D.yazi = y ?? ''; if (D.hedef.x !== h.x || D.hedef.z !== h.z || D.hedef.ad !== ad) D.hedef = { x: h.x, z: h.z, ad }; D.oran = evre === 'yol' ? oranSimdi() : evre === 'vardi' || evre === 'son' ? 1 : 0; return D;
  }
  function rota() { // kart kaynağı (ctx.hikaye.durum) çizgiyi ctx.nav ile kurduysa ikinci çizgi verilmez
    if (evre !== 'yol' || !arabada()) return null; const n = ctx.nav?.durum?.(), v = Y.VARIS; if (n && Math.hypot((n.x ?? n.hedef?.x ?? 1e9) - v.x, (n.z ?? n.hedef?.z ?? 1e9) - v.z) < 60) return null;
    return (cizgi ??= ilerleme?.noktalar ?? null);
  }
  const api = {
    guncelle, durum, rota, mesgul: () => surer(), get evre() { return evre; },
    birak() { if (surer() || J) kes('birakildi', null); else { teyp = null; kaset.dur(0.3); ekran?.kapat(); } },
    isaret: () => (evre === 'bekliyor' && Y ? Y.BEKLEME : null),
    kaset: kasetTus,
  };
  ctx.berfin = api;

  // ---- deneme ----
  window.__berfin = {
    get evre() { return evre; }, get durum() { return durum(); }, get neden() { return sonNeden; }, get engel() { return engel(); }, get moduller() { return { Y, M, ekran, kaset, koltuk, govde, esya, hazir, yukleniyor: !!yukleniyor, deneme }; }, api, kayit, kes,
    oran(o) { if (Number.isFinite(o)) oranZor = o; return ilerleme ? oranSimdi() : 0; },
    async atla(hedef = 'karsilama') { // ön koşulları kurar, o evreden başlatır
      await yerAl(); if (!hazir) { deneme = 0; sonDeneme = -1e9; await yukle(); } if (!hazir || (!SIRA[hedef] && hedef !== 'bekliyor' && hedef !== 'bitti')) return false;
      if (surer() || J) kes('atla', null); const y = hedef === 'vardi' || hedef === 'son' ? Y.VARIS : Y.BEKLEME.dur; if (hedef === 'bekliyor') return true; if (hedef === 'bitti') { bitir(); return true; }
      if (!arabada()) kip.gec(surKip); aracSec(); if (surKip === 'arazi' && ctx.arazi.konumla) ctx.arazi.konumla(y.x, y.z, y.yon); else { surus.x = y.x; surus.z = y.z; surus.yon = y.yon; } surus.hiz = 0; await Promise.resolve();
      govdede = true; govde.yerles(Y.BEKLEME.x, Y.BEKLEME.z, Y.BEKLEME.yon); govde.goster(hedef !== 'yol' && hedef !== 'vardi'); ilerleme ??= Y.ilerlemeKur(ctx.yolAgi);
      if (hedef === 'yol' || hedef === 'vardi') koltuk.otur(); if (hedef === 'son') govde.yerles(Y.SEYIR.berfin.x, Y.SEYIR.berfin.z, Y.SEYIR.berfin.yon); basla(hedef); return true;
    },
  };
  return api;
}
