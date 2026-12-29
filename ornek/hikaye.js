// Hikâyeyi oyuna bağlar: "Dayının Defteri" (plan: iletisim/hikaye-plan.md). Kurallar hikaye-motor.js'te, ekran hikaye-defter.js'te, kişiler hikaye-kisi.js'te;
// ilçenin içeriği hikaye-<ilçe>.js (yalnız açık ilçe indirilir; yoksa ya da bozuksa hazır önsöz, hikaye-onsoz.js). İlçenin telefondaki görevleri
// gorev-<ilçe>.js'te, aynı motorla oynar (Doğubayazıt'ınkiler gorevler.js'te); oyun-ui.js'in Görevler sekmesi api.gorevler() ile listeler.
//   ornek.js: const hikaye = hikayeKur(ctx, { mobil, bildir }); menü kapanınca hikaye.basla(secim) → true: hikâye açıldı (ilk iş yönlendirmesi gerekmez)
//   ctx.hikaye.durum() → { ad, adim, adimSayisi, yazi, hedef: { x, z, ad } | null, ilce, kalanSure, oran, kaldi } ya da null. Ucuz: hazır nesne döner.
//   ctx.ekranHikaye = true: hedef kartını, geri sayımı ve yol çizgisini sürüş ekranı gösterir; buradaki yedek kart ve yol tarifi susar (her karede bakılır).
//   Hedefteki halka hep buradan. Hikâye kapalı: deneme tarayıcısında (?hikaye yoksa), ?hikaye=0, menüden "Ava çık".
//   Deneme: window.__hikaye = { durum, atla, isinlan, kabul, motor, defter, kisiler } (araclar/hikaye-dene.mjs)
import * as THREE from './lib/three.module.js';
import { DOGU, ILCE, ILCE_GECIS, ILCE_KAPI_DURAK, ilceAdi } from './ilce.js';
import { ilceAcikMi } from './ilce-kilit.js';
import { konusmaSistemi } from './konusma.js';
import { KAYIT_ANAHTARI, TASIT, kayitCoz, konusmaYuru, motorKur } from './hikaye-motor.js';
import { YER, onsozKur } from './hikaye-onsoz.js';
import { kenarBul, yayaBasla } from './hikaye-yer.js';
import { kisilerKur } from './hikaye-kisi.js';
import { esyaKur } from './hikaye-esya.js';
import { yerBul } from './yola-don.js';
import { defterKur } from './hikaye-defter.js';
import { aracBilgiAl } from './araclar-modeller.js';
import { garajKayitOku } from './garaj.js';
import { GIRIS } from './giris.js';
import { girisKartlari } from './hikaye-giris.js';

const KOMSU = { eleskirt: ['merkez'], merkez: ['eleskirt', 'taslicay', 'hamur'], taslicay: ['merkez', 'diyadin'], diyadin: ['taslicay', 'dogubayazit'], dogubayazit: ['diyadin'], hamur: ['merkez', 'tutak'], tutak: ['hamur', 'patnos'], patnos: ['tutak'] };
const ilkKomsu = (hedef) => { const once = { [ILCE]: null }, S = [ILCE]; while (S.length) { const a = S.shift(); if (a === hedef) { let b = a; while (once[b] !== ILCE && once[b]) b = once[b]; return b === ILCE ? null : b; } for (const k of KOMSU[a] ?? []) if (!(k in once) && ilceAcikMi(k)) { once[k] = a; S.push(k); } } return null; }; // kilitli ilçenin içinden geçilmez
// konuşma kutusundaki küçük resim: kişinin gövdesine ve giysi rengine göre
const PORTRE = (b) => { const [u, , o] = b?.boya ?? [], kadin = b?.govde >= 6, yasli = [1, 2, 4].includes(b?.govde), ten = '#d9a97f', ust = u ?? '#55606e', sac = yasli ? '#8b8a86' : '#2c2320';
  return `<svg viewBox="0 0 100 100"><path d="M12 100C15 78 32 70 50 70s35 8 38 30Z" fill="${ust}"/><rect x="42" y="58" width="16" height="16" fill="${ten}"/>${b?.govde === 6 ? `<path d="M22 78C18 40 28 14 50 14s32 26 28 64C68 86 32 86 22 78Z" fill="${o ?? '#d8d2c6'}"/>` : kadin ? `<path d="M26 66C22 34 32 16 50 16s28 18 24 50Z" fill="${sac}"/>` : ''}<ellipse cx="50" cy="43" rx="17" ry="21" fill="${ten}"/>${kadin ? '' : `<path d="M32 40c-1-16 8-22 18-22s19 6 18 22c-4-8-8-10-18-10s-14 2-18 10Z" fill="${sac}"/>${yasli ? `<path d="M40 53q10-6 20 0q-10 4-20 0Z" fill="${sac}"/>` : ''}`}<path d="M42 44h3M55 44h3" stroke="#2a201a" stroke-width="3" stroke-linecap="round"/></svg>`; };

export function hikayeKur(ctx, { mobil = false, bildir = () => {}, isinlan = null } = {}) { // isinlan(durak, kip): ornek.js isinlanHemen ("Yolu kısalt"); verilmezse düğme çıkmaz
  const P = new URLSearchParams(location.search), acik = P.get('hikaye') !== '0' && !(navigator.webdriver && !P.has('hikaye')) && ILCE_GECIS?.tur !== 'av';
  if (!acik) return { acik: false, basla: () => false, durum: () => null };
  const { sahne: S3, zemin, d, girdi } = ctx, surus = d.surus;
  let motor = null, defter = null, kisiler = null, basladi = false, bozuldu = false, eylem = null, darbeSay = 0, darbeBekle = 0, kartT = 0, defterAcT = 0, yuzKonus = false, kisaliyor = false;

  // ---- içerik ----
  const getir = async (ad) => { if (window.__hikayeEk && ad in window.__hikayeEk) return window.__hikayeEk[ad]; try { return (await import(`./hikaye-${ad}.js`)).HIKAYE ?? null; } catch (h) { console.warn(`hikâye: ${ad} içeriği açılmadı, hazır önsözle sürüyor`, h?.message ?? h); return null; } };
  const gorevGetir = async () => { if (window.__gorevEk) return window.__gorevEk; if (DOGU) return null; try { return (await import(`./gorev-${ILCE}.js`)).GOREV ?? null; } catch (h) { console.warn('hikâye: ilçenin görev listesi açılmadı', h?.message ?? h); return null; } };
  const kaydet = (k) => { try { localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(k)); } catch {} };
  const oku = () => { try { return localStorage.getItem(KAYIT_ANAHTARI); } catch { return null; } };

  { const k = kayitCoz(oku()); Object.assign(GIRIS, girisKartlari(!!k.etkin || Object.keys(k.bitti).length > 0)); } // girişin hikâyeli metni

  // ---- yer çözümü (denetim betiği aynı işlevleri gerçek veriyle koşar) ----
  const D = { yolda: (x, z) => !!zemin.yolUstunde?.(x, z), dolu: (x, z) => d.dizin.icinde(x, z) || !!zemin.engelMi?.(x, z), ince: (x, z, r, cb) => zemin.inceYakin?.(x, z, r, cb), yuk: (x, z) => yuzey(x, z) };
  const yuzey = (x, z) => (zemin.ustYuzey ? zemin.ustYuzey(x, z) : zemin.yuzeyY(x, z));
  function yerDunya(y) {
    let q = y;
    if (y.koy) { const ad = y.koy.toLocaleLowerCase('tr-TR'), k = ctx.koyler?.liste?.find((n) => n.ad?.toLocaleLowerCase('tr-TR') === ad), p = k?.durak(); if (!p) return null; q = { x: p.x, z: p.z, yon: p.yon, ad: k.ad, r: 18 }; }
    if (!Number.isFinite(q.x) || !Number.isFinite(q.z)) return null; if (!y.kenar) return q;
    const p = ctx.yolAgi?.enYakinYol(q.x, q.z, 120); return { ...q, ...((p && kenarBul(D, p, { yakin: q })) || q) };
  }
  let ilceIstek = 0;
  function yolUzun(a, b) { // ilçe yolları inmeden uzun yol ölçülmez (en çok 8 sn beklenir)
    const A = ctx.yolAgi, kus = Math.hypot(a.x - b.x, a.z - b.z); if (!A) return kus * 1.4;
    if (!A.ilceVar && kus > 500) { if (!ilceIstek) { ilceIstek = performance.now(); A.ilceYukle(); } if (performance.now() - ilceIstek < 8000) return null; }
    return A.rota(a.x, a.z, b.x, b.z)?.uzunluk ?? kus * 1.4;
  }

  const uzakYol = new Map(); function yolaUzak(y) { const a = `${Math.round(y.x)},${Math.round(y.z)},${ctx.yolAgi?.surum}`; if (!uzakYol.has(a)) uzakYol.set(a, ctx.yolAgi?.enYakinYol(y.x, y.z, 200, true)?.d ?? 0); return uzakYol.get(a); }

  // ---- oyuncu ve araçlar ----
  const icerde = () => !!(ctx.pasaj?.icerde || ctx.zindan?.icerde || ctx.boks?.icerde);
  function konum() { const k = ctx.kip.konum(), kip = icerde() ? 'ic' : ctx.kip.aktifAd; return { x: k.x, y: k.y, z: k.z, yon: k.yon ?? 0, hiz: Math.abs(k.hiz ?? 0), kip, tur: kip === 'arac' ? d.araba.tur ?? 'sedan' : kip === 'arazi' ? 'kesif' : kip === 'minibus' ? 'minibus' : null, darbe: darbeSay }; }
  const arazi = () => ctx.arazi?.surus ?? null;
  const tasitYeri = (kip) => { const s = kip === 'arazi' ? arazi() : surus; return s ? { x: s.x, z: s.z } : null; };
  const aracVar = (tur) => (tur === 'kesif' ? !!ctx.arazi : aracBilgiAl(tur)?.tur === tur);
  const depoDoldur = () => { surus.yakit = 100; const a = arazi(); if (a && Number.isFinite(a.yakit)) a.yakit = 100; };
  function bosYan() { // oyuncunun yanında araba sığan boş yer
    const k = ctx.kip.konum(), yon = k.yon ?? 0, fx = Math.sin(yon), fz = Math.cos(yon), bos = (x, z) => [[0, 0], [2.3, 1], [2.3, -1], [-2.3, 1], [-2.3, -1]].every(([u, w]) => !D.dolu(x + fx * u + fz * w, z + fz * u - fx * w));
    const [u, w] = [[0, -2.8], [0, 2.8], [3.8, 0], [-4.2, 0], [0, 5], [0, -5], [8, 0], [-8, 0]].find(([a, b]) => bos(k.x + fx * a + fz * b, k.z + fz * a - fx * b)) ?? [0, -2.8];
    return { x: k.x + fx * u + fz * w, z: k.z + fz * u - fx * w, yon };
  }
  function yaninaKoy() { // kasaba arabasını oyuncunun yanına getir
    Object.assign(surus, bosYan(), { hiz: 0, yanalHiz: 0, dir: 0 }); surus.y = zemin.yuzeyY(surus.x, surus.z); d.araba.grup.position.set(surus.x, surus.y, surus.z); d.araba.grup.rotation.set(0, surus.yon, 0);
  }
  const aracUygula = (...k) => { const f = ctx.aracUygula ?? window.__garaj?.aracUygula; try { return !!f && f(...k) !== false; } catch (h) { console.warn('hikâye: araç değişmedi', h); return false; } };
  function sehirArac() { // oyuncunun kendi arabası (ornek.js açılıştaki kuralla aynı: 4x4 seçiliyse son otomobil; sahip değilse sedan)
    let k = garajKayitOku(); if (k?.tur === 'kesif') try { k = JSON.parse(localStorage.getItem('agrida_sehir_araci_v1')); } catch { k = null; }
    return k?.tur && k.tur !== 'kesif' && ctx.ekonomi?.sahipMi(k.tur) ? k : { tur: 'sedan' };
  }
  // emanet: yalnız görünen araç değişir; sahiplik ve garaj kaydı aynı kalır, sayfa kapansa da oyuncunun kendi aracı döner
  let emanetTur = null;
  function emanetVer(tur) {
    if (!aracUygula(tur)) return false; emanetTur = tur; depoDoldur(); return true;
  }
  function emanetAyarla(L) {
    const kip = ctx.kip.aktifAd;
    if (!L && emanetTur === 'kesif') { emanetTur = null; const k = ctx.kip.konum(), uzakta = kip === 'yaya' && !icerde() && Math.hypot(surus.x - k.x, surus.z - k.z) > 40; if ((kip === 'arazi' || uzakta) && !ctx.ekonomi?.isAcikMi?.('kis')) { yaninaKoy(); if (kip === 'arazi') ctx.kip.gec('arac'); bildir('Emanet 4x4 geri verildi, kendi araban yanında'); } return; } // yayayken biterse 4x4 kilitlenir: kasabada kalan araba da gelir
    if (!L) { if (emanetTur && d.araba.tur === emanetTur) { const k = sehirArac(); if (k.tur !== emanetTur && aracUygula(k.tur, k.renk, k.plaka)) bildir(`Emanet araç geri verildi, ${aracBilgiAl(k.tur)?.ad ?? 'kendi aracın'} sende`); } emanetTur = null; return; }
    if (L[0] === 'kesif' && emanetTur !== 'kesif') { // 4x4 ayrı araçtır: uzaktaysa oyuncunun yanına gelir, kasaba arabası yerinde kalır
      if (emanetTur && d.araba.tur === emanetTur) { const o = sehirArac(); aracUygula(o.tur, o.renk, o.plaka); } emanetTur = 'kesif'; const s = arazi(), k = ctx.kip.konum(); if (s && kip !== 'arazi' && Math.hypot(s.x - k.x, s.z - k.z) > 40) { const q = bosYan(); ctx.arazi.konumla(q.x, q.z, q.yon); } depoDoldur(); if (kip !== 'arazi') bildir('Emanet araç: Keşif 4x4, yanında'); return;
    }
    if (L.includes('kesif') || L.includes(d.araba.tur)) return; if (emanetVer(L[0])) bildir(`Emanet araç: ${aracBilgiAl(L[0])?.ad ?? L[0]}`);
  }
  function emanetYenile(tur) {
    if (tur === 'kesif') { const s = arazi(), k = ctx.kip.konum(), uzak = !s || Math.hypot(s.x - k.x, s.z - k.z) > 12; surus.hiz = 0; ctx.kip.gec('arazi', uzak ? bosYan() : null); return; }
    if (ctx.kip.aktifAd !== 'arac') yaninaKoy(); if (d.araba.tur !== tur) emanetVer(tur); if (ctx.kip.aktifAd !== 'arac') ctx.kip.gec('arac');
  }

  let yukVar = false, yukSon = null, yukModel = null, yukIs = false; const kasadaIs = () => !!ctx.tasima?.kasada?.(); // kasada taşıma işinin yükü var
  function yukGoster(y) { // kasası olan araçta (kamyon) yük görünür; öbürlerinde yalnız yazıda. Araç garajdan değişip dönünce model yenidir: guncelle yeniden koyar. Taşıma işinin yükü kasadayken kasaya dokunulmaz, iş bitince guncelle hikâyeninkini koyar
    const m = d.araba.model; yukSon = y; yukModel = m; yukIs = kasadaIs(); if (yukIs) yukVar = false; else if (y && m?.yukKoy) { m.yukKoy({ tur: y.tur, adet: y.adet ?? 1 }); yukVar = true; } else if (yukVar) { yukVar = false; m?.yukBosalt?.(); }
  }

  // ---- hava: adım isterse kurar, bitince oyuncununkini geri verir. Oyun açılırken hemen, sürerken yaklaşık bir dakikada yumuşakça değişir ----
  let havaEski = null, havaSimdi = '';
  function havaAyarla(tur, mevsim) {
    const H = ctx.hava, a = `${tur ?? ''}|${mevsim ?? ''}`; if (!H || a === havaSimdi) return;
    const nasil = havaSimdi ? { sure: 60 } : { aninda: true }; havaSimdi = a;
    if (!tur && !mevsim) { if (havaEski) { H.mevsimAyarla(havaEski.mevsim, nasil); H.ayarla(havaEski.tur, { ...nasil, otomatik: havaEski.oto, mevsim: havaEski.mevsim }); havaEski = null; } return; }
    if (!havaEski) { const h = H.durum(); let k = null; try { k = localStorage.getItem('agrida_hava_v1'); } catch {} havaEski = { tur: h.hedefTur, mevsim: h.mevsim, oto: !k || k === 'oto' }; }
    if (mevsim) H.mevsimAyarla(mevsim, nasil); H.ayarla(tur ?? (mevsim === 'kis' ? 'kar' : havaEski.tur), { ...nasil, otomatik: false, ...(mevsim ? { mevsim } : {}) });
  }

  // ---- öbür işler ----
  const ISLER = [['Taksi vardiyası', () => ctx.taksi, (o) => o.vardiya || o.sefer, (i) => { i.birak(); i.vardiyaKapat(); }], ['Taşıma işi', () => ctx.tasima, (o) => o.isAcik || o.is, (i) => { i.birak(); i.isKapat(); }], ['Kış erzağı işi', () => ctx.erzak, (o) => o.isAcik || o.is, (i) => { i.birak(); i.isKapat(); }], ['Kurtarma işi', () => ctx.kurtarma, (o) => o.isAcik || o.is, (i) => { i.birak(); i.isKapat(); }], ['Otobüs seferi', () => ctx.otobus, (o) => !!o.asama, (i) => i.birak()], ['Kurye işi', () => ctx.kurye, (o) => !!o.is, (i) => i.birak()]];
  const isAcik = ([, al, var_]) => { try { const i = al(), o = i?.durum?.(); return !!o && !!var_(o); } catch { return false; } };
  function vardiyaKapat() { const L = []; for (const i of ISLER) if (isAcik(i)) { try { i[3](i[1]()); L.push(i[0]); } catch (h) { console.warn('hikâye: iş kapatılamadı', i[0], h); } } if (ctx.gorevler?.aktif) { ctx.gorevler.iptal(); L.push('Eldeki görev'); } return L; }
  const mesgul = () => ISLER.some(isAcik) || !!ctx.gorevler?.aktif || !!ctx.sofor?.durum?.()?.asama;

  const OTURAN_YUZ = 1.12; // Apo'nun kendi sohbetindeki bakış yüksekliği (cay-ocagi.js onden: baş 1,2 m, bakış az altı)
  // yolcu arabada otururken: kamera camın dışından, oturduğu yana (ön sağ); duvar varsa öbür yan, o da kapalıysa ön cam
  function arabaCekimi(s, kip) {
    const fx = Math.sin(s.yon), fz = Math.cos(s.yon), tur = kip === 'arazi' ? 'kesif' : d.araba.tur, b = /kamyon$|otobus/.test(tur) ? 0.95 : /minibus|panelvan|kesif|kamyonet|suv/.test(tur) ? 0.25 : 0, k = b > 0.5 ? 1.3 : 1 + b * 0.4, y0 = s.y ?? yuzey(s.x, s.z);
    const yer = (sag, ileri, y) => new THREE.Vector3(s.x - fz * sag + fx * ileri, y0 + y, s.z + fx * sag + fz * ileri), bos = (v) => [0.55, 0.8, 1].every((q) => !d.dizin.icinde(s.x + (v.x - s.x) * q, s.z + (v.z - s.z) * q));
    const cek = (sag, ileri, y, bakSag, bakY, fov) => { const L = [[sag * k, ileri * k], [sag * k * 0.8, ileri * k * 1.25], [Math.sign(sag) * 0.7, 4.2 * k], [-sag * k, ileri * k]].map(([a, c]) => yer(a, c, y + b)), poz = L.find(bos) ?? L[2]; poz.y = Math.max(poz.y, yuzey(poz.x, poz.z) + 0.6); return { poz, bak: yer(bakSag, 0.15, bakY + b), fov, kayma: new THREE.Vector3(-fz * 0.02, 0, fx * 0.02) }; };
    return { genis: cek(3.2, 4.4, 1.9, 0, 0.95, 44), kisi: cek(2.5, 1.7, 1.5, 0.35, 1.12, 34), oyuncu: cek(-2.5, 1.7, 1.5, -0.35, 1.12, 34) };
  }

  // ---- yüz yüze konuşma: konusma.js'in kutusu ve kamerası; ses dosyası aranmaz (sessiz) ----
  function yuzyuze(t, bitti) {
    const sis = konusmaSistemi(ctx), kip = ctx.kip.aktifAd; if (sis.aktif || !['yaya', ...TASIT].includes(kip) || icerde()) return false;
    const A = t.arabada ? (t.arabada === 'arazi' ? arazi() : surus) : null, k = ctx.kip.konum(), oy = { x: k.x, y: k.y, z: k.z, yon: k.yon ?? 0 }, p = A ? { x: A.x, z: A.z, y: A.y ?? yuzey(A.x, A.z) } : kisiler.yer(t.kisi) ?? { x: t.yer.x, z: t.yer.z, y: yuzey(t.yer.x, t.yer.z) }; const s = kip === 'arac' ? surus : kip === 'arazi' ? arazi() : null; if (s) { s.hiz = 0; s.yanalHiz = 0; }
    // kamera: kişinin yüzüne, oyuncunun geldiği yandan; araba, duvar ya da eşya varsa çevresinde boş açı aranır
    const yanlar = kisiler.gorunen(), arabada = (x, z) => [surus, arazi()].some((a) => { if (!a) return false; const dx = x - a.x, dz = z - a.z, fx = Math.sin(a.yon), fz = Math.cos(a.yon); return Math.abs(dx * fx + dz * fz) < 2.7 && Math.abs(dx * fz - dz * fx) < 1.25; });
    const kapatan = (x, z, P) => yanlar.some((w) => Math.hypot(w.x - x, w.z - z) < 0.35 && Math.hypot(w.x - P.x, w.z - P.z) > 0.5); // araya giren başka kişi
    const cek = (aci, uz, y, fov, bakY, P = p) => { const yon0 = Math.atan2(oy.x - P.x, oy.z - P.z); for (const e of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2]) { const a = yon0 + aci + e, x = P.x + Math.sin(a) * uz, z = P.z + Math.cos(a) * uz; let bos = true; for (let q = 0.35; q <= 1.01 && bos; q += 0.16) { const px = P.x + (x - P.x) * q, pz = P.z + (z - P.z) * q; if (d.dizin.icinde(px, pz) || arabada(px, pz) || kapatan(px, pz, P)) bos = false; } if (bos || e === -2) return { poz: new THREE.Vector3(x, Math.max(P.y + (bos ? y : 2.5), yuzey(x, z) + 0.5), z), bak: new THREE.Vector3(P.x, P.y + bakY, P.z), fov, kayma: new THREE.Vector3(Math.cos(a) * 0.02, 0, -Math.sin(a) * 0.02) }; } return null; };
    const yuzY = t.kisiler[t.kisi]?.govde === null ? OTURAN_YUZ : 1.52; // gövdesi oyunda olan kişi (Apo) sandalyesinde oturur
    const CEKIM = A ? arabaCekimi(A, t.arabada) : { genis: cek(0.55, 3.4, 1.9, 42, Math.min(1.3, yuzY + 0.05)), kisi: cek(0.28, yuzY < 1.5 ? 2 : 1.75, yuzY + 0.08, 40, yuzY), oyuncu: cek(-0.5, 2.6, 1.7, 40, 1.42) };
    // konuşan başka biriyse kamera ona döner; yanımızda değilse (telefonun ekranından, arabadan sesleniyorsa) geniş çekim. Kişi başına bir kez hesaplanır
    const yakinYer = (id) => { const b = t.kisiler[id], q = kisiler.yer(id) ?? (b?.govde === null && Number.isFinite(b.yer?.x) ? { x: b.yer.x, z: b.yer.z, y: yuzey(b.yer.x, b.yer.z) } : null); return q && Math.min(Math.hypot(q.x - p.x, q.z - p.z), Math.hypot(q.x - oy.x, q.z - oy.z)) < 12 ? q : null; };
    const cekimler = new Map([[t.kisi, CEKIM.kisi]]), kisiCekimi = (id) => { if (!cekimler.has(id)) { const P = yakinYer(id), Y = t.kisiler[id]?.govde === null ? OTURAN_YUZ : 1.52; cekimler.set(id, P ? cek(0.28, Y < 1.5 ? 2 : 1.75, Y + 0.08, 40, Y, P) : CEKIM.genis); } return cekimler.get(id); };
    const KISILER = { oyuncu: { ad: 'Sen', renk: t.kisiler.sen?.renk ?? '#e9e4d8', portre: 'genc' } }, CUMLELER = {}, secimler = [], y = konusmaYuru(t.satirlar, t.bayrak), kim = (q) => (q === 'sen' ? 'oyuncu' : q);
    for (const id in t.kisiler) if (id !== 'sen') KISILER[id] = { ad: t.kisiler[id].ad, renk: t.kisiler[id].renk, svg: PORTRE(t.kisiler[id]) };
    t.satirlar.forEach((q, i) => { if (q.yazi) CUMLELER[`s${i}`] = { kim: kim(q.kim), ku: q.yazi, tr: '' }; });
    const sira = () => (y.simdi ? 'd' : null), AKIS = { giris: sira, get d() { const q = y.simdi; if (!q) return null; if (q.tur === 'satir') return { soyle: [`s${q.satir}`], git: () => { y.ilerle(); return sira(); } }; q.secenekler.forEach((o, n) => { CUMLELER[`o${n}`] = { kim: 'oyuncu', ku: o, tr: '' }; }); return { sec: q.secenekler.map((_, n) => ({ c: `o${n}`, git: () => { secimler.push(n); y.sec(n); return sira(); } })) }; } };
    yuzKonus = true; defter.sustur();
    return sis.baslat({
      ad: 'hikaye', sessiz: true, veri: { KISILER, CUMLELER, AKIS }, durum: {},
      sahne: { konum: oy, cekim: (ad) => (ad === 'genis' ? CEKIM.genis : ad === 'oyuncu' ? CEKIM.oyuncu : kisiCekimi(ad)), konusuyor: (q) => kisiler.konus(q && q !== 'oyuncu' ? q : '-'), basKonum: (q, v) => { const w = q !== 'oyuncu' && (A && q === t.kisi ? p : kisiler.yer(q)); return w ? v.set(w.x, w.y + 1.85, w.z) : null; } },
      bitince: () => { yuzKonus = false; kisiler.konus(null); if (ctx.kip.aktifAd === 'konusma') ctx.kip.gec(kip, kip === 'yaya' ? { x: oy.x, y: oy.y, z: oy.z, yon: Math.atan2(p.x - oy.x, p.z - oy.z) } : null); bitti(secimler); },
    });
  }

  // oyunun açılış hedefindeki 3 m'lik sarı ışık sütunu (sahne.js isik): hikâyenin kendi hedefi varken gizlenir (Eleşkirt'te başlangıcın 6 m yanında, ekranın yarısını kaplıyordu). Ağın değil malzemenin görünürlüğü değişir: ornek.js uzakGizleGuncelle kökteki ağların visible değerini saniyede iki kez yeniden yazar
  let sutunGizli = false; const sutunGizle = (g) => { const q = d.gruplar?.isik; if (q && g !== sutunGizli) { sutunGizli = g; q.material.visible = !g; } };

  // ---- hedef halkası (tek çizim) ve toplanacak nokta halkaları (tek çizim) ----
  const renk = new THREE.Color((getComputedStyle(document.documentElement).getPropertyValue('--alt') || '#f5b041').trim() || '#f5b041');
  const halkaYap = (ic, dis) => new THREE.RingGeometry(ic, dis, 40).rotateX(-Math.PI / 2), mat = new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true /* tek renk: sıra fark etmez */, vertexColors: true });
  const sutunlu = (g, r, h) => { // halka + yukarı doğru sönen sütun, tek ağ
    const s = new THREE.CylinderGeometry(r, r, h, 20, 1, true).translate(0, h / 2, 0), A = g.toNonIndexed(), B = s.toNonIndexed(), P2 = new Float32Array([...A.attributes.position.array, ...B.attributes.position.array]), n = P2.length / 3, C = new Float32Array(n * 4), na = A.attributes.position.count;
    for (let i = 0; i < n; i++) C.set([1, 1, 1, i < na ? 1 : 0.34 * (1 - P2[i * 3 + 1] / h)], i * 4); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P2, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.dispose(); s.dispose(); A.dispose(); B.dispose(); return o; };
  const buyuk = sutunlu(halkaYap(3.1, 3.7), 0.55, 34), kucuk = sutunlu(halkaYap(0.62, 0.82), 0.16, 3.2), isaret = new THREE.Mesh(buyuk, mat); isaret.name = 'hikaye_hedef'; isaret.visible = false; isaret.renderOrder = 2; isaret.frustumCulled = false; isaret.userData.outlineParameters = { visible: false }; S3.add(isaret);
  let noktaAg = null, isaretA = '', isaretT = 0; const _m = new THREE.Matrix4();
  function noktalar(L) { if (!L.length) { if (noktaAg) noktaAg.visible = false; return; } if (!noktaAg) { noktaAg = new THREE.InstancedMesh(kucuk, mat, 12); noktaAg.name = 'hikaye_nokta'; noktaAg.frustumCulled = false; S3.add(noktaAg); } noktaAg.visible = true; noktaAg.count = Math.min(12, L.length); L.slice(0, 12).forEach((q, i) => noktaAg.setMatrixAt(i, _m.makeTranslation(q.x, yuzey(q.x, q.z) + 0.1, q.z))); noktaAg.instanceMatrix.needsUpdate = true; }
  function isaretle(h, dt) {
    if (!h) { isaret.visible = false; isaretA = ''; return; } isaretT += dt; const a = `${h.x.toFixed(1)},${h.z.toFixed(1)},${h.kisi ? 1 : 0}`;
    if (a !== isaretA || isaretT > 1.5) { isaretA = a; isaretT = 0; isaret.geometry = h.kisi ? kucuk : buyuk; isaret.position.set(h.x, yuzey(h.x, h.z) + 0.12, h.z); }
    const s = 1 + Math.sin(performance.now() / 320) * 0.05; isaret.scale.set(s, 1, s); isaret.visible = true;
  }

  // ---- kar yığını (islem adımında yigin: 'kar'): dört yığın tek çizim; ilki sıradaki adımınki, çubuk doldukça alçalır ----
  let yiginAg = null, yiginL = [], yiginOran = 0, yiginT = 0, yiginHazir = false;
  function yiginGeo() { // yarıçapı 1, tepesi 1 olan düzensiz tümsek: 18 dilim × 8 halka, 234 üçgen
    const N = 18, H = 8, P2 = [], C = [], I = [], g = (i, h) => { const a = (i / N) * Math.PI * 2, r = h / (H - 1), y = Math.pow(Math.cos(Math.min(1, r) * Math.PI / 2), 1.25) * (0.86 + 0.2 * Math.sin(a * 3 + h * 1.7) + 0.13 * Math.sin(a * 5 - h * 2.3)), e = 1 + 0.14 * Math.sin(a * 2 + 0.7) + 0.08 * Math.sin(a * 5 + 1.9); return [Math.cos(a) * r * e, h === 0 ? 0.97 : h === H - 1 ? -0.12 : y, Math.sin(a) * r * e]; };
    for (let h = 0; h < H; h++) for (let i = 0; i < N; i++) { const q = g(i, h), t = 0.9 + 0.1 * Math.max(0, q[1]) - 0.05 * ((i * 7 + h * 3) % 4) / 3; P2.push(...q); C.push(t * 0.985, t * 0.99, t); }
    for (let h = 0; h < H - 1; h++) for (let i = 0; i < N; i++) { const a = h * N + i, b = h * N + ((i + 1) % N); if (h) I.push(a, b, a + N); I.push(b, b + N, a + N); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setIndex(I); o.computeVertexNormals(); return o;
  }
  function yiginlar(L) {
    if (L[0]?.x !== yiginL[0]?.x || L[0]?.z !== yiginL[0]?.z) yiginOran = 0; yiginL = L.map((q) => ({ ...q, y: 0, ex: 0, ez: 0 })); if (!L.length) { if (yiginAg) yiginAg.visible = false; return; }
    if (!yiginAg) { yiginAg = new THREE.InstancedMesh(yiginGeo(), new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(0.67, 0.667, 0.66), vertexColors: true }), 4); yiginAg.name = 'hikaye_yigin'; yiginAg.frustumCulled = false; yiginAg.receiveShadow = true; yiginAg.visible = false; S3.add(yiginAg); // renk: kar-renk.js'teki karın biraz açığı
      Promise.resolve(ctx.renderer?.compileAsync?.(yiginAg, ctx.kamera, S3)).catch(() => {}).then(() => { yiginHazir = true; }); } yiginT = 0;
  }
  function yiginYaz(oran, olc) { // olc: yerin yüksekliği ve eğimi yeniden ölçülür (yığın eğime uzanır)
    yiginL.forEach((q, i) => {
      if (olc) { const u = q.r * 0.7; q.y = yuzey(q.x, q.z); q.ex = Math.max(-0.5, Math.min(0.5, (yuzey(q.x + u, q.z) - yuzey(q.x - u, q.z)) / (2 * u))); q.ez = Math.max(-0.5, Math.min(0.5, (yuzey(q.x, q.z + u) - yuzey(q.x, q.z - u)) / (2 * u))); }
      const o = i === 0 && q.simdi ? oran : 0, r = q.r * (1 - 0.3 * o); yiginAg.setMatrixAt(i, _m.set(r, 0, 0, q.x, q.ex * r, Math.max(0.01, 0.36 * q.r * (1 - o)), q.ez * r, q.y - 0.06 * o, 0, 0, r, q.z, 0, 0, 0, 1));
    });
    yiginAg.count = yiginL.length; yiginAg.instanceMatrix.needsUpdate = true;
  }
  function yiginGuncelle(s, dt) {
    if (!yiginL.length) return; const h = motor.adim()?.yigin && s?.oran ? s.oran : 0, f = h - yiginOran; yiginOran += Math.sign(f) * Math.min(Math.abs(f), dt * 0.6); const k = ctx.kip.konum(); yiginAg.visible = yiginHazir && yiginL.some((q) => Math.hypot(q.x - k.x, q.z - k.z) < 450);
    const olc = (yiginT -= dt) < 0; if (olc || Math.abs(f) > 0.002) { if (olc) yiginT = 0.8; yiginYaz(yiginOran, olc); } // yer yüksekliği arazi yüklendikçe tazelenir
  }

  const esya = esyaKur({ sahne: S3, yuzey, golge: !mobil, hazirla: (ag) => ctx.renderer?.compileAsync?.(ag, ctx.kamera, S3) }); // adımda esya, topla adımında nesne

  // ---- "Yolu kısalt": ekran kararır, araba rotanın üstünde hedefe ~700 m kala, sağ şeritte durur hâlde belirir (yer: R'nin yerBul'u, ışınlama: haritanınki) ----
  const DEPO = { kamyon: 3, otobus: 5 }, bekleSn = (sn) => new Promise((r) => setTimeout(r, sn * 1000)); // DEPO: arac-surus.js, otomobilin kaç katı
  const kisaltilir = () => !kisaliyor && !!isinlan && ['arac', 'arazi'].includes(ctx.kip.aktifAd) && !mesgul() && !icerde();
  async function yoluKisalt(zorla = false) {
    const q = kisaltilir() ? motor?.kisalt(zorla) : null; if (!q) return false; const kip = ctx.kip.aktifAd, s = kip === 'arazi' ? arazi() : surus; kisaliyor = true; let oldu = false;
    try {
      s.hiz = 0; s.yanalHiz = 0; defter.perde('Yol uzundu, varmak üzeresin'); await bekleSn(0.45);
      for (let i = 0; i < 40 && !ctx.koyler; i++) await bekleSn(0.2); await ctx.yolAgi.ilceYukle?.();
      const N = ctx.yolAgi.rota(s.x, s.z, q.x, q.z)?.noktalar ?? [], top = N.reduce((t, n, i) => (i ? t + Math.hypot(n[0] - N[i - 1][0], n[1] - N[i - 1][1]) : 0), 0);
      const geri = (m) => { for (let i = N.length - 1; i > 0; i--) { const [ax, az] = N[i - 1], [bx, bz] = N[i], L = Math.hypot(bx - ax, bz - az); if (L > 0.01 && m <= L) return { x: bx - ((bx - ax) * m) / L, z: bz - ((bz - az) * m) / L, yon: Math.atan2(bx - ax, bz - az) }; m -= L; } return null; };
      const yolda = (y) => { let en = 9, c = -1; for (let i = 1; i < N.length; i++) { const [ax, az] = N[i - 1], ex = N[i][0] - ax, ez = N[i][1] - az, l = Math.hypot(ex, ez) || 1, t = Math.min(1, Math.max(0, ((y.x - ax) * ex + (y.z - az) * ez) / (l * l))), u = Math.hypot(ax + ex * t - y.x, az + ez * t - y.z); if (u < en) { en = u; c = (ex * Math.sin(y.yon) + ez * Math.cos(y.yon)) / l; } } return c > 0.85; }; // bulunan yer rotanın üstünde ve gidiş yönünde mi (kavşakta yan yola düşmesin)
      for (const m of [q.kala, q.kala + 60, q.kala - 80, q.kala + 140, q.kala + 240, q.kala - 180, q.kala + 400]) {
        const n = m < top - 300 ? geri(m) : null; if (!n) continue; ctx.koyler?.hazirla?.(n.x, n.z); // yerin arazisi ve engelleri önce gelir
        const y = yerBul(ctx.yolAgi.yollar, n.x, n.z, n.yon, { zemin, dizin: d.dizin, burun: s.oz?.burun ?? 2.2, yariEn: s.oz?.yariEn ?? 0.95 }, 45); if (!y || !yolda(y)) continue;
        const yakit = surus.yakit; isinlan({ x: y.x, z: y.z, yon: y.yon, arac: true, ad: 'Yol' }, kip); if (kip === 'arac' && Number.isFinite(yakit)) surus.yakit = Math.max(Math.min(yakit, 25), yakit - (((top - m) / 2 / 64000) * 100) / (DEPO[d.araba.tur] ?? 1)); // yarı yolun yakıtı; dolu depo ~64 km
        oldu = true; break;
      }
      if (oldu) { motor.kisaldi(); navA = ''; } await bekleSn(oldu ? 1.1 : 0.2); for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));
    } catch (h) { console.warn('hikâye: yol kısaltılamadı', h); } finally { kisaliyor = false; girdi.kareSonu?.(); defter.perde(null); }
    if (!oldu) bildir('Yol burada kısalmıyor, sürmeye devam'); return oldu;
  }

  // ---- dayının yedek bidonu: görev sürerken depo 10'un altına inerse bir kez 80'e çıkar. Hak görev başında ve her depo doldurmada yenilenir, kayıttadır ----
  let bidonArac = null, bidonOnce = 0;
  function bidonBak(konusuyor) {
    const kip = ctx.kip.aktifAd, s = kip === 'arac' ? surus : kip === 'arazi' ? arazi() : null; if (!s || !Number.isFinite(s.yakit)) return;
    if (s !== bidonArac) { bidonArac = s; bidonOnce = s.yakit; } const E = motor.kayit().etkin, once = bidonOnce; bidonOnce = s.yakit; if (!E || E.kaynak === 'yan') return; // telefondaki görevde bedava yakıt yok
    if (E.bidon && once < 90 && s.yakit >= 90) motor.bidon(false); // depo doldu (istasyon, emanet araç, görevin kendisi)
    if (E.bidon || s.yakit >= 10 || konusuyor || motor.kayit().ertele || mesgul()) return;
    s.yakit = bidonOnce = 80; motor.bidon(true); bildir(emanetTur ? 'Bagajda yedek bidon varmış, depoya boşalttın' : 'Bagajda Dayı\'nın yedek bidonu varmış, depoya boşalttın');
  }

  // ---- yedek yol tarifi (sürüş ekranı kendi çizgisini kurmadıysa) ----
  let navA = '', navBenim = false;
  function navGuncelle(s) {
    if (ctx.ekranHikaye) { navBenim = false; navA = ''; return; } const h = s?.hedef, k = ctx.kip.konum(), a = h ? `${Math.round(h.x / 4)},${Math.round(h.z / 4)}` : '';
    if (a === navA) return; navA = a; if (!h || Math.hypot(h.x - k.x, h.z - k.z) < 45) { if (navBenim && ctx.nav?.aktif()) ctx.nav.iptal(); navBenim = false; return; } ctx.nav?.hedefAyarla({ x: h.x, z: h.z, ad: h.ad ?? 'Hedef', varisYazi: '' }); navBenim = true;
  }

  // ---- dünya arayüzü (açıklaması hikaye-motor.js'te) ----
  const dunya = {
    konum, tasitYeri, yer: yerDunya, yol: yolUzun, yolaUzak, aracVar, emanetYenile, vardiyaKapat, mesgul, depoDoldur, kaydet, bildir, kisaltir: !!isinlan,
    ilceAcik: ilceAcikMi, ilceYolu(hedef) { const n = ilkKomsu(hedef), q = n && ILCE_KAPI_DURAK.find((r) => r.ilce === n), ad = ilceAdi(hedef); return q ? { x: q.x, z: q.z, ad: q.ad, ilceAd: ad } : { x: surus.x, z: surus.z, ad, ilceAd: ad, kilitli: !ilceAcikMi(hedef), harita: true }; },
    klavye: () => !document.documentElement.classList.contains('dok-acik'),
    konusma: (t, bitti) => (t.tur === 'telefon' ? defter.telefonBasla(t, bitti) : yuzyuze(t, bitti)), konusuyorMu: () => (yuzKonus && !!ctx.konusma?.aktif) || !!defter?.gorusuyor(),
    altyazi: (s) => defter.altyazi(s), yaziVar: () => !!defter?.yaziVar(), odul: (tl, g) => ctx.ekonomi?.kazan(tl, motor?.gorevler.get(g?.id)?.kaynak === 'yan' ? 'gorev' : 'hikaye'),
    ses(ad) { if (ad === 'kapi') ctx.ses?.kapiSesi?.(false); },
    sahne(s) { kisiler.ayarla(s.kisiler, ctx.kip.konum()); kisiler.bozukAraba(s.bozukAraba); noktalar(s.noktalar.filter((q) => !q.bitti)); yiginlar(s.yigin ?? []); esya.ayarla([...(s.esya ?? []), ...s.noktalar.filter((q) => q.nesne).map((q) => ({ tur: q.nesne, x: q.x, z: q.z, yon: (q.x * 1.7 + q.z * 2.3) % 6.283 }))]); havaAyarla(s.hava, s.mevsim); emanetAyarla(s.emanet); yukGoster(s.yuk); },
    bitti({ gorev, odul, imza, neden }) { defter.bitti({ ad: gorev.ad, odul, imza, neden, kisi: motor?.kisiBilgi(gorev.veren)?.ad }); },
    onsozBitti() { defterAcT = 5; }, sureDoldu() { bildir('Süre doldu. Sorun değil, yeniden deneyebilirsin'); }, uyari: (ad, h) => console.warn('hikâye:', ad, h),
  };

  // ---- F: tek kayıt; motorun eylemi neyse o. Uzaklığa motor bakar, kayıt oyuncunun yerindedir; görev sürerken öbür F işlerinden önce gelir. Yeni görev alırken arabada "in"den önce, yürürken yanı başındaki kapı ve tahtadan sonra ----
  ctx.etkilesim.ekle({
    id: 'hikaye', x: (c) => c.kip.konum().x, z: (c) => c.kip.konum().z, r: 5, one: () => (motor?.kayit().etkin ? 60 : motor?.durum()?.oneri && TASIT.includes(ctx.kip.aktifAd) ? 0.5 : -1.5), yazi: () => `F · ${eylem?.yazi ?? ''}`,
    kosul: () => { eylem = !bozuldu && motor && !defter.acikMi() && !ctx.konusma?.aktif && ctx.kip.aktifAd !== 'konusma' ? motor.eylem() : null; return !!eylem; }, eylem: () => { const e = eylem; try { e?.yap(); } catch (h) { boz(h); } },
  });
  ctx.etkilesim.ekle({ // emanet 4x4: satın alınmamış olsa da görev boyunca binilir
    id: 'hikaye-4x4', x: () => arazi()?.x ?? 1e9, z: () => arazi()?.z ?? 1e9, r: 4.6, one: () => 1, yazi: 'F · Emanet 4x4\'e bin', kosul: (c) => !!motor && c.kip.aktifAd === 'yaya' && !!gerek4x4() && !c.ekonomi?.isAcikMi?.('kis'), eylem: (c) => { c.ses.kapiSesi(false); c.kip.gec('arazi'); },
  });
  const gerek4x4 = () => { const a = motor.adim(), g = motor.gorev(), t = a?.arac ?? g?.arac; return t && [].concat(t).includes('kesif') && !motor.kayit().ertele; };
  function boz(h) { if (!bozuldu) console.error('hikâye durdu, oyun sürüyor', h); bozuldu = true; isaret.visible = false; sutunGizle(false); try { defter?.kart(null); defter?.oran(null); defter?.cal(null); defter?.kisalt(false); noktalar([]); yiginlar([]); esya.ayarla([]); havaAyarla(null, null); emanetAyarla(null); } catch {} } // hikâyedeki hata oyunu durdurmaz

  // ---- her kare (kip güncellemesinden sonra; menü, harita, garaj ve telefon açıkken çağrılmaz: süre ve konuşma da bekler) ----
  function guncelle(dt) {
    if (!motor || bozuldu) return;
    try {
      if ((darbeBekle -= dt) < 0) { const s = ctx.kip.aktifAd === 'arazi' ? arazi() : surus; if (s && TASIT.includes(ctx.kip.aktifAd) && (s.sonDarbe ?? 0) > 0.9) { darbeSay++; darbeBekle = 0.8; } }
      if (girdi.tusuAldi('KeyZ') && !girdi.basili.ControlLeft && !girdi.basili.ControlRight && ['yaya', ...TASIT].includes(ctx.kip.aktifAd)) defter.ac(); // şantiyede Z kepçe, düzenlemede Ctrl+Z geri al
      motor.guncelle(dt); defter.guncelle(dt); const s = motor.durum(), konusuyor = motor.konusuyor(); kisiler.guncelle(dt, ctx.kip.konum()); isaretle(konusuyor ? null : s?.hedef, dt); sutunGizle(konusuyor || !!s?.hedef); bidonBak(konusuyor); yiginGuncelle(s, dt); esya.guncelle(ctx.kip.konum(), dt);
      if (kisaltGor && girdi.tusuAldi('KeyU')) yoluKisalt();
      if ((kartT -= dt) < 0) { kartT = 0.2; if (yukSon && (d.araba.model !== yukModel || kasadaIs() !== yukIs)) yukGoster(yukSon); defter.kart(s, !ctx.ekranHikaye && !konusuyor); defter.oran(s?.oran !== null && s?.oran !== undefined && s.oran > 0 && motor.adim()?.tur !== 'topla' && motor.adim()?.tur !== 'gez' ? s.oran : null); defter.cal(s?.telefon ?? null); if (!konusuyor) navGuncelle(s); defter.dugmeYerlestir(); defter.kisalt(kisaltGor = !!s?.kisalt && !konusuyor && kisaltilir()); }
      if (defterAcT > 0 && !konusuyor && ctx.kip.konum().hiz < 1 && (defterAcT -= dt) <= 0) defter.ac(); // önsöz bitti: sekiz söz (araba dururken açılır)
    } catch (h) { boz(h); }
  }
  let kisaltGor = false; const kipGuncelle = ctx.kip.guncelle.bind(ctx.kip);
  ctx.kip.guncelle = (dt) => { if (defter?.acikMi() || kisaliyor) { ctx.kip.aktif?.kamera?.(ctx, dt); return; } kipGuncelle(dt); guncelle(dt); }; // defter açıkken oyun bekler

  // ---- başlangıç ----
  function yayaBaslat() { // oyuncu arabanın birkaç adım gerisinde, yaya
    const Y = YER[ILCE], h = motor.durum()?.hedef, kisi = h?.kisi ? h : Y?.kisi; if (!kisi || Math.hypot(kisi.x - surus.x, kisi.z - surus.z) > 12) return; // araba başka yerde (başka ilçeden yolla gelindi)
    if (!['arac', 'arazi'].includes(ctx.kip.aktifAd)) return; const p = yayaBasla(D, kisi, surus) ?? Y?.oyuncu; if (p) ctx.kip.gec('yaya', { x: p.x, z: p.z, yon: p.yon });
  }
  async function kur(yerinde) {
    const [icerik, ana, yan] = await Promise.all([getir(ILCE), getir('ana'), gorevGetir()]);
    defter = defterKur({ veri: () => { const v = motor?.defter(); return v && { ...v, acik: ilceAcikMi }; }, klavye: dunya.klavye, komut: (ad, id) => { if (!motor) return; if (ad === 'birak') { motor.birak(); defter.telefonKapat(); } else if (ad === 'dene') motor.yenidenDene(); else if (ad === 'ara') motor.araVer(true); else if (ad === 'surdur') motor.araVer(false); else if (ad === 'sec') motor.sec(id); else if (ad === 'kisalt') yoluKisalt(); } });
    kisiler = kisilerKur(ctx, { mobil }); defter.dugmeYerlestir();
    try { motor = motorKur({ dunya, ilce: ILCE, icerik, ana, onsoz: onsozKur(ILCE), yan, kayit: oku() }); }
    catch (h) { console.warn('hikâye: ilçe içeriği kurulamadı, hazır önsözle sürüyor', h); motor = motorKur({ dunya, ilce: ILCE, onsoz: onsozKur(ILCE), kayit: oku() }); }
    motor.guncelle(0); const E = motor.kayit().etkin; if (E?.id === 'onsoz-1' && E.adim === 0 && yerinde && ILCE_GECIS?.tur !== 'yol') yayaBaslat(); // eski kaydı olan oyuncu da böyle başlar (kaldığı yerden sürüyorsa yerinde kalır, hedef gösterilir)
  }
  const ekraniTopla = () => { defter?.telefonKapat(); defter?.cal(null); };
  const api = {
    acik: true, durum: () => (bozuldu ? null : motor?.durum() ?? null),
    // Apo'nun da bulunduğu görev sürüyor ya da görevin hedefi oyuncunun yanı başında: Apo'nun eski sohbeti (cay-ocagi.js) F'yi kapmasın
    oncelikli() { if (bozuldu || !motor?.kayit().etkin || motor.kayit().ertele) return false; if (motor.gorev()?.adimlar.some((a) => [].concat(a.kisi ?? []).includes('apo'))) return true; const h = motor.durum()?.hedef; if (!h) return false; const k = ctx.kip.konum(); return Math.hypot(h.x - k.x, h.z - k.z) < 60; },
    basla(secim) { if (basladi) return true; if (secim?.av) return false; basladi = true; kur(!secim?.yer).catch(boz); return true; },
    defterAc: () => defter?.ac(),
    bitir() { const g = motor?.gorev(); if (!motor?.kapatGorev()) return; ekraniTopla(); bildir(g?.kaynak === 'yan' ? `Bırakıldı: ${g.ad}. Telefondan yeniden başlatabilirsin` : 'Görev kapandı. Defterden sürdürebilirsin'); }, // hedef kartındaki ✕ (surus-ekran.js)
    // ---- ilçenin telefondaki görevleri (gorev-<ilçe>.js) ----
    gorevler: () => (bozuldu ? [] : motor?.yanListe() ?? []), // [{ id, ad, ozet, odul, say (kaç kez yapıldı), etkin }]
    gorevAdi: () => (!bozuldu && motor?.gorev()?.kaynak === 'yan' ? motor.gorev().ad : null), // süren ilçe görevi
    gorevEngel: () => (defter?.gorusuyor() || ctx.konusma?.aktif ? 'Önce konuşmayı bitir' : motor?.yanEngel() ?? null),
    gorevBasla(id) { if (bozuldu || api.gorevEngel() || !motor?.baslat(id)) return false; ekraniTopla(); const p = motor.parkta(); if (p) bildir(`${p}: bekliyor, bu görev bitince sürer`); return true; },
    gorevBirak() { if (!api.gorevAdi()) return false; motor.birak(); ekraniTopla(); return true; }, // başka işe başlarken (gorevler.js) ve telefondan
  };
  ctx.hikaye = api;

  // ---- deneme ----
  window.__hikaye = {
    durum: api.durum, get motor() { return motor; }, get defter() { return defter; }, get kisiler() { return kisiler; }, get bozuldu() { return bozuldu; }, atla: () => motor?.atla(), kabul: () => { const e = motor?.eylem(); e?.yap(); return e?.yazi ?? null; }, darbe: () => darbeSay, kisalt: () => yoluKisalt(true), // kisalt: 1 km sürmeyi beklemez
    // hedefin yanına koyar: kişiyse 2 m yanına yaya, değilse arabayla üstüne. uzak: hedeften bu kadar metre geride
    isinlan(uzak = 0) {
      const s = motor?.durum(), h = s?.hedef; if (!h) return null; const k = ctx.kip.konum(), L = Math.hypot(k.x - h.x, k.z - h.z) || 1, bx = (k.x - h.x) / L, bz = (k.z - h.z) / L, yon = Math.atan2(-bx, -bz); ctx.koyler?.hazirla?.(h.x, h.z);
      if (ctx.kip.aktifAd === 'arac') { const u = h.kisi ? Math.max(5, uzak) : uzak, p = ctx.yolAgi?.enYakinYol(h.x + bx * u, h.z + bz * u, 60) ?? { x: h.x + bx * u, z: h.z + bz * u }; Object.assign(surus, { x: p.x, z: p.z, yon, hiz: 0, yanalHiz: 0, dir: 0 }); surus.y = zemin.yuzeyY(p.x, p.z); }
      else ctx.kip.gec('yaya', { x: h.x + bx * Math.max(1.8, uzak), z: h.z + bz * Math.max(1.8, uzak), yon }); return { ...h };
    },
  };
  return api;
}
