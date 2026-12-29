// Tarayıcı tarafı: çizici, kipler (arac/yaya), ses, gösterge ve mini harita. Dünyanın kendisi sahne.js'te.
import { ilceAcikMi } from './ilce-kilit.js';
import { DOGU, ILCE as ILCE_KOD, ILCE_AD, ILCE_GECIS, ILCE_MERKEZ, VERI, ilceKapisi, ILCE_YAPI_GRUP, ilceVaris, ilceYapiGece, ilceYapiKur, ilceYapiVeri, ilceYer, ilceyeGit } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { dunyaKur, dunyaKurIsciyle, araziIsciHazirla, gokOlustur, yenidenOrnekle, AYAR, binaKumeGrupla, binaKumesiOlustur } from './sahne.js';
import { surusAyarindan } from './surus.js';
import { aracIsiklariKur } from './arac-isiklari.js';
import { isikHavuzuKur } from './isik-havuzu.js';
import { ornekYakinKur } from './ornek-yakin.js';
import { araziLodKur } from './arazi-lod.js';
import { PROFIL } from './stiller/ortak.js';
import { onDerleKur } from './on-derle.js'; // telefonda parçalı gölgelendirici derlemesi
import { kirHazirla } from './yol-temasi.js';
import { gunlukBaslat } from './gunluk.js';
import { dokunmatikKur } from './dokunmatik.js';
import { STILLER, TUM_STILLER } from './stiller/index.js';
import { tabelaGrupKur } from './tabela.js';
import { karakterOlustur } from './karakter.js';
import { sesSistemiKur } from './ses.js';
import { etkilesimSistemiKur, girdiKur, kipYoneticisiKur } from './kip.js';
import { canliArabaCoz } from './canli-engel.js';
import { aracKipiKur } from './kipler/arac.js';
import { yayaKipiKur } from './kipler/yaya.js';
import { karakterMevsimi } from './glb-karakter.js';
import { binekKipiKur } from './kipler/binek.js';
import { kayakKipiKur, kayakTakimiOlustur, karTozuOlustur } from './kipler/kayak.js';
import { balonKipiKur } from './kipler/balon.js';
import { santiyeKipiKur } from './kipler/santiye.js';
import { araziKipiKur } from './kipler/arazi.js';
import { balonOlustur, BALON_ALANI } from './balon.js';
import { KaziAlani } from './kazi.js';
import { kepceOlustur, dozerOlustur, kamyonOlustur, santiyeDonatiKur, SANTIYE_MERKEZ } from './santiye.js';
import { dogalYerlerKur, DOGAL_NOKTALAR } from './dogal.js';
import { TENDUREK } from './tendurek-yer.js';
import { hayatKur, AKARYAKIT_YER } from './hayat.js';
import { surusEkranKur } from './surus-ekran.js'; // hedef kartı, yakıt önerisi, üst orta sıra
import { binekOlustur } from './binek.js';
import { haritaSistemiKur } from './harita.js';
import { miniHaritaKur, yerAdiKur, miniDokunKur } from './harita-tema.js';
import { ilYolculukSurdur } from './harita-il.js'; // ilçeler arası yolculuk
import { hikayeKur } from './hikaye.js'; // hikâye: Dayının Defteri
import { yolaDonKur } from './yola-don.js';
import { duranArabaKur } from './teker-temas.js';
import { baglamKoruKur, baglamYeri, baglamDon } from './baglam-koru.js';
import { temaRenk } from './tema-renk.js';
import { pasajSistemiKur, IC_Y } from './pasaj.js';
import { zindanSistemiKur } from './zindan.js';
import { boksKoseKur } from './boks-kose.js'; // çarşıdaki boks salonu
import { DAG_NOKTALAR } from './dag.js';
import { AGRIDAGI, kutuUzak as agridagiUzaklik } from './agridagi-yer.js';
import { IsYoneticisi } from './is.js';
import { yayaNpcKur } from './yaya-npc.js';
import { trafikKur } from './trafik.js';
import { baslangicOku, oyunUiKur, kayitOku } from './oyun-ui.js';
import { ipucuKur } from './ipucu.js'; // ilk oyunda ve gerektiğinde kısa ipuçları
import { gorevYoneticisiKur } from './gorevler.js';
import { zamanKur } from './zaman.js';
import { koylerKur } from './koyler.js';
import { yolKenariGuncelle } from './yol-kenari.js';
import { cayOcagiKur, cayOcagiGorevKur, CAY_OCAGI, CAY_ISTAHTASI } from './cay-ocagi.js';
import { avmVeriHazirla, avmKur, AVM } from './avm.js';
import { stadyumZeminDuzle, stadyumVeriHazirla, stadyumKur, STADYUM } from './stadyum.js';
import { hastaneCevreKur, HASTANE } from './hastane-cevre.js';
import { mahalleleriYukle, mahalleVeriHazirla } from './mahalle.js';
import { sarayCevreVeriHazirla, sarayCevreKur, SARAY_CEVRE } from './saray-cevre.js';
import { yolAgiKur } from './yol-agi.js';
import { navigasyonKur } from './navigasyon.js';
import { aracEkranBagla } from './arac-ekran.js';
import { soforKur } from './sofor.js';
import { evDuzenleKur } from './ev-duzenle.js';
import { garajKur, garajKayitOku } from './garaj.js';
import { ekonomiKur } from './ekonomi.js';
import { taksiKur } from './taksi.js';
import { tasimaKur } from './tasima.js';
import { otobusSeferKur } from './otobus-sefer.js';
import { erzakKur } from './erzak.js';
import { kurtarmaKur } from './kurtarma.js';
import { isNoktalariKur, bosNokta } from './is-noktasi.js';
import { aracModeliOlustur, aracBilgiAl } from './araclar-modeller.js';
import { aracKaydet, aracBirak } from './arac-birak.js';
import { galeriKur, TAKSI_DURAGI } from './galeri.js';
import { tarlaKur } from './tarla.js';
import { kirTrafikKur } from './kir-trafik.js';
import { havaKur, varsayilanMevsim } from './hava.js';
import { kivilcimKur } from './kivilcim.js';

const P = new URLSearchParams(location.search);
if (P.has('olcum')) document.documentElement.classList.add('olcum-acik'); // FPS/çizim sayacını göster (tema gereği gizli)
// açılış süreleri (ms, sayfanın açılışından): telefon günlüğüne 'yukleme' olayı olarak gider
const ACILIS = {}, acilisIsaret = (ad) => { ACILIS[ad] = Math.round(performance.now()); };
const FOTO = P.has('foto'), GORUS = P.get('gorus') ?? 'yol';
const MEVSIM = P.get('mevsim') ?? 'yaz';
const HAVA = P.get('hava') === 'yagmur' ? 'yagmur' : (MEVSIM === 'kis' ? 'kar' : 'acik');
// Telefon/tablet: dokunmatik iOS/Android (iPadOS masaüstü kimliğiyle de) → mobil profil; ?mobil zorlar, ?masaustu kapatır
const MOBIL = P.has('mobil') || (!P.has('masaustu') && (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)));
const KALITE = P.get('kalite') ?? 'oto';
// telefonda grafik kalitesi: düşük / orta (varsayılan) / yüksek; üstteki "Grafik" düğmesiyle seçilir, telefonda saklanır
const MOBIL_KALITE = MOBIL ? (['dusuk', 'orta', 'yuksek'].find((k) => k === (P.get('mkalite') ?? (() => { try { return localStorage.getItem('agri_mkalite'); } catch { return null; } })())) ?? 'orta') : null;
if (MOBIL) {
  PROFIL.mobil = true; PROFIL.kalite = MOBIL_KALITE;
  Object.assign(AYAR, { mobil: true, binaLod: MOBIL_KALITE === 'yuksek' ? 220 : 150, binaYakin: 90, bitkiOran: { dusuk: 0.4, orta: 0.55, yuksek: 0.75 }[MOBIL_KALITE] });
} // dünya kurulmadan önce
// Telefon: uygulama arka plana geçince ses bağlamlarının hepsi uyur (kare döngüsü duruyor ama ses işi, motor sesi ve ses çıkışı
// ekran kapalıyken de sürüp pili yiyordu); öne gelince yalnız burada uyutulanlar uyanır
if (MOBIL && globalThis.AudioContext) {
  const baglamlar = new Set(), uyuyan = new Set();
  globalThis.AudioContext = class extends globalThis.AudioContext { constructor(...a) { super(...a); baglamlar.add(this); } };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { for (const c of baglamlar) if (c.state === 'running') { uyuyan.add(c); c.suspend().catch(() => {}); } }
    else { for (const c of uyuyan) if (c.state !== 'closed') c.resume().catch(() => {}); uyuyan.clear(); }
  });
  // sesi kesilip kendiliğinden dönmeyen bağlam (iPhone'da arama, Siri, uygulama değiştirme) ilk dokunuşta uyanır
  addEventListener('pointerup', () => { for (const c of baglamlar) if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); }, true);
}
// Telefonda kare sınırı: varsayılan 30 FPS. Ekran 60/90/120 Hz olsa da telefon gereğinden fazla kare çizip ısınmaz,
// artan pay keskin görüntüye (yüksek çözünürlük) kalır. ?fps=60 başka sınır, ?fps=0 sınırsız. Bilgisayarda sınır yok.
const KARE_SINIR = P.has('fps') ? Math.max(0, Number(P.get('fps')) || 0) : MOBIL ? 30 : 0;
PROFIL.kareSinir = KARE_SINIR;
// iPhone/iPad (Apple GPU): kenar yumuşatma (MSAA) karo belleğinde neredeyse bedava → telefonda yalnız orada açık
const IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!FOTO && !P.has('ertelesiz')) AYAR.binaErtele = 1000; // açılışta yalnız başlangıcın 1 km çevresindeki binalar; kalanı ilk kareden sonra (sahne.js binalarOlustur)
if (!FOTO && MOBIL && !P.has('ertelesiz')) AYAR.dagErtele = true; // Ağrı Dağı donatısı (dag.js) menüden sonra kurulur
const STIL = TUM_STILLER.find((x) => x.kod === P.get('stil')) ?? STILLER.find((x) => x.kod === 'canli') ?? STILLER[0];
if (FOTO) document.documentElement.classList.add('foto');

const $ = (id) => document.getElementById(id);
const durum = $('durum');
const yukle = (oran, metin) => {
  const dEl = $('yukleDolgu'), mEl = $('yukleMetin');
  if (dEl) dEl.style.width = `${oran}%`;
  if (mEl) mEl.textContent = metin;
};
const hataGoster = (h) => { durum.style.display = 'flex'; yukle(100, 'Hata: ' + (h?.message ?? h)); console.error(h); };
addEventListener('error', (e) => hataGoster(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => hataGoster(e.reason));

const getir = async (yol, json) => {
  const r = await fetch(yol);
  if (!r.ok) throw new Error(`${yol} yüklenemedi (${r.status})`);
  return json ? r.json() : r.arrayBuffer();
};
const getirIstegeBagli = async (yol, json = false) => {
  try {
    const r = await fetch(yol);
    if (!r.ok) return null;
    return json ? r.json() : new Uint8Array(await r.arrayBuffer());
  } catch {
    return null;
  }
};

async function bolgeVeDuzenYukle() {
  const bolgeler = await getirIstegeBagli(`${VERI}bolgeler.json`, true);
  if (!bolgeler || typeof bolgeler !== 'object') return { bolgeler: null, duzen: null };
  const kodlar = Object.keys(bolgeler).filter((k) => /^[a-z0-9-]+$/.test(k));
  if (!kodlar.length) return { bolgeler, duzen: null };
  const dosyalar = await Promise.all(kodlar.map((k) => getirIstegeBagli(`${VERI}duzen/${k}.json`, true)));
  const binalar = {}, silinen = new Set();
  for (const d of dosyalar) {
    if (!d || typeof d !== 'object') continue;
    if (d.binalar && typeof d.binalar === 'object') Object.assign(binalar, d.binalar);
    if (Array.isArray(d.silinen)) for (const id of d.silinen) silinen.add(id);
  }
  const duzen = Object.keys(binalar).length || silinen.size ? { binalar, silinen: [...silinen] } : null;
  return { bolgeler, duzen };
}

function pencereDokusuYap(renderer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#e2ddd3'; x.fillRect(0, 122, 128, 6);
  x.fillStyle = '#d4cec2'; x.fillRect(30, 96, 68, 7);
  x.fillStyle = '#34414b'; x.fillRect(36, 30, 56, 66);
  x.fillStyle = '#4d5f6c'; x.fillRect(36, 30, 56, 20);
  x.fillStyle = '#efebe3'; x.fillRect(62, 30, 4, 66);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

async function basla() {
  acilisIsaret('betik');
  if (P.get('arazisci') !== '0') araziIsciHazirla(); // arazi işçisi veri inerken başlasın (dunyaKurIsciyle)
  console.time('veriler');
  yukle(12, 'Üslup ve harita verileri indiriliyor…');
  const stil = (await STIL.yukle()).default ?? {};
  $('stil').textContent = `${STILLER.indexOf(STIL) + 1}. ${STIL.ad}`;
  // telefon: keskin başlar (3× ekranda 1,75 → her çizilen nokta ~1,7 ekran noktası); kare sınırı tutmazsa stiller/canli.js indirir
  let mevcutPR = MOBIL ? Math.min(devicePixelRatio, { dusuk: 1.25, orta: 1.75, yuksek: 2.0 }[MOBIL_KALITE]) : KALITE === 'dusuk' ? 0.85 : Math.min(devicePixelRatio, 1.5);
  let maxPR = KALITE === 'dusuk' ? 1.0 : Math.min(devicePixelRatio, 1.5);
  const renderer = new THREE.WebGLRenderer({ antialias: MOBIL ? IOS && MOBIL_KALITE !== 'dusuk' : KALITE !== 'dusuk', powerPreference: 'high-performance' });
  renderer.setPixelRatio(mevcutPR);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = !MOBIL || MOBIL_KALITE === 'yuksek'; // telefonda yalnız yüksek kalitede gölge
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  document.body.prepend(renderer.domElement);
  // telefon: derleme parça parça, donmadan (on-derle.js); renderer.compileAsync de bunun üstünden çalışır. ?parcali=0 kapatır
  let ilkCizildi = false;
  const onDerle = MOBIL && !FOTO && P.get('parcali') !== '0' ? onDerleKur(renderer, { durum: () => (!ilkCizildi ? 'yukleme' : !AYAR.arkaBekle ? 'menu' : performance.now() < AYAR.arkaBekle ? 'bekle' : 'oyun') }) : null;
  // telefon çizim bağlamını geri alırsa (arka plan, bellek): kaydet, sayfayı bir kez yenile, aynı yere dön
  if (!FOTO) baglamKoruKur({
    renderer, kaydet: () => oyunUi.kaydet(), yukleniyor: () => ilkKare,
    geldi: () => { const s = zaman.saat; for (const e of [5, 11, 0]) zaman.ayarla(s + e); }, // ortam ışığı yeniden üretilsin
    konum: () => {
      if (oyunUi.menuAcik) return null;
      const k = ctx.kip.konum(), g = pasaj.icerde ? pasaj.giris : zindan?.icerde ? zindan.giris : ctx.boks?.icerde ? ctx.boks.giris : k;
      return { kip: ctx.kip.aktifAd, x: g.x, z: g.z, yon: k.yon ?? 0, araba: { x: surus.x, z: surus.z, yon: surus.yon } };
    },
  });

  const sahne = new THREE.Scene();
  const UFUK = new THREE.Color('#e3dfd2');
  sahne.fog = new THREE.FogExp2(UFUK, 3.1e-5);
  const gok = gokOlustur(UFUK);
  sahne.add(gok);
  const kamera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.25, 160000);

  const hemi = new THREE.HemisphereLight('#dce9f2', '#9a8564', 1.5);
  sahne.add(hemi);
  const gunes = new THREE.DirectionalLight('#fff1dc', 2.8);
  const GUNES = new THREE.Vector3(-0.45, 0.75, 0.5).normalize();
  gunes.castShadow = true;
  const golgeBoy = KALITE === 'dusuk' || MOBIL ? 1024 : 2048;
  const golgeYay = MOBIL ? 55 : KALITE === 'dusuk' ? 75 : 140;
  gunes.shadow.mapSize.set(golgeBoy, golgeBoy);
  Object.assign(gunes.shadow.camera, { left: -golgeYay, right: golgeYay, top: golgeYay, bottom: -golgeYay, near: 1, far: 1500 });
  gunes.shadow.camera.updateProjectionMatrix();
  gunes.shadow.bias = -0.0004;
  gunes.shadow.normalBias = 0.6;
  sahne.add(gunes, gunes.target);

  const mahalleSoz = mahalleleriYukle(getirIstegeBagli); // gerçek mahalle çizimleri (veri/mahalle/*.json)
  const yolTonSoz = DOGU ? getirIstegeBagli('veri/yol-ton.json', true) : null; // yolların uydudan ölçülmüş rengi (bazit-yol.js)
  const agacSoz = DOGU && P.get('agacele') !== '0' ? getirIstegeBagli('veri/bazit-agac.bin') : null; // ağaç sanılmış gölge ve otlar (bazit-agac.js)
  const yerRenkSoz = stil.yerRengi ? getirIstegeBagli('veri/yer-renk.bin') : null; // arazinin uydudan ölçülmüş rengi (yer-renk.js)
  const sarayAraziSoz = !DOGU || P.get('sarayarazi') === '0' ? null : getirIstegeBagli('veri/saray-arazi.bin'); // saray bölgesinin ince arazisi (saray-arazi.js)
  const [meta, yakinB, uzakB, sehir, yakinOrtu, uzakOrtu, { bolgeler, duzen }, yerler, bilgiler, yolDuzen] = await Promise.all([
    getir(`${VERI}meta.json`, true), getir(`${VERI}yakin.bin`), getir(`${VERI}uzak.bin`), getir(`${VERI}sehir.json`, true),
    getirIstegeBagli(`${VERI}yakin-ortu.bin`), getirIstegeBagli(`${VERI}uzak-ortu.bin`), bolgeVeDuzenYukle(),
    getirIstegeBagli(`${VERI}yerler.json`, true), DOGU ? getirIstegeBagli('veri/bilgiler.json', true) : null,
    DOGU ? getirIstegeBagli('veri/duzen/yollar.json', true) : null,
  ]);
  if (yolDuzen?.adlar && sehir?.yollar) {
    for (const r of sehir.yollar) {
      if (!r.p?.length) continue;
      const k = r.id ?? `${Math.round(r.p[0])}_${Math.round(r.p[1])}_${Math.round(r.p[r.p.length - 2])}_${Math.round(r.p[r.p.length - 1])}`;
      if (yolDuzen.adlar[k]) r.ad = yolDuzen.adlar[k];
    }
  }
  // mahalle.js: uydudan çizilmiş alanlarda eski binalar (dolgu, Microsoft, OSM) yerine gerçek binalar; AVM'den önce (?mahalle=0 kapatır)
  if (sehir && P.get('mahalle') !== '0') { const m = mahalleVeriHazirla(sehir, duzen, await mahalleSoz); if (m.eklenen) console.log('mahalle çizimi', m); }
  if (DOGU && sehir) (await import('./bazit-agac.js')).agacEle(sehir, await agacSoz);
  if (DOGU && sehir) { const m = await import('./bazit-yol.js'); m.bazitYolVeri(sehir, await yolTonSoz); m.bazitCatiVeri(sehir); } // yolların rengi, tek yönlü kolları, çizgi düzeni
  // Doğubayazıt AVM (avm.js): yerindeki dolgu binalar silinir, tabanı çarpışma dizinine ve haritaya girer; yapı yaklaşınca kurulur
  if (DOGU && sehir) avmVeriHazirla(sehir, duzen);
  // ilçe stadı (stadyum.js): sahanın altı düzleştirilir, tribün tabanı çarpışma dizinine girer; yapı yaklaşınca kurulur
  const yakinH = new Float32Array(yakinB); if (DOGU && sehir) { stadyumVeriHazirla(sehir); stadyumZeminDuzle(meta.yakin, yakinH); }
  // İshak Paşa Sarayı çevresi (saray-cevre.js): kafenin yerindeki dolgu binalar silinir; köşk, büfe ve gişe tabanları dizine girer
  if (DOGU && sehir) sarayCevreVeriHazirla(sehir, duzen);
  if (sehir) await ilceYapiVeri(sehir, meta.yakin, yakinOrtu); // açık ilçenin kendi büyük yapıları (ilce.js)
  { const b = await sarayAraziSoz; if (sehir && b) sehir.sarayArazi = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
  { const b = await yerRenkSoz; if (b) AYAR.yerRengi = (await import('./yer-renk.js')).yerRenkKur(b); }
  if (DOGU) meta.baslangic = { ...AVM.baslangic }; // oyun AVM'nin önünde başlar (kullanıcı isteği; veri hazırlığının başlangıcı İshak Paşa yolundaydı)
  { const v = ilceVaris() ?? baglamYeri(ILCE_GECIS); if (v) meta.baslangic = { ...meta.baslangic, ...v }; document.title = `ROTA AĞRI · ${ILCE_AD}`; const hb = document.querySelector('#haritaBaslik b'); if (hb) hb.textContent = `${ILCE_AD} Haritası`;
    const h = ilceYer('hedef'); if (h) { meta.hedef = { x: h.x, z: h.z }; for (const q of ['#ust small', '#etiket']) { const e = document.querySelector(q); if (e) e.textContent = h.ad ?? ILCE_AD; } } } // başka ilçeden arabayla gelindiyse (ilce.js) yolun başında
  const ekler = Object.fromEntries((await Promise.all(
    Object.entries(meta.ekler ?? {}).map(async ([k, b]) => {
      const buf = await getirIstegeBagli(VERI + b.dosya);
      return buf ? [k, new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)] : null;
    }),
  )).filter(Boolean));
  console.timeEnd('veriler');
  acilisIsaret('veriler');

  console.time('dunyaKur');
  yukle(45, `${ILCE_AD} arazisi ve yapılar kuruluyor…`);
  // tema yazı tipleri hazır olsun: plaka ve gösterge dokuları kanvasa Barlow ile çizilir (yüklenmeden çizilen sistem yazısında kalır)
  await Promise.race([Promise.all(['500 20px "Barlow SC"', '600 20px "Barlow SC"', '700 20px "Barlow SC"', '700 20px "Barlow C"'].map((f) => document.fonts?.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  const ortu = yakinOrtu || uzakOrtu ? { yakin: yakinOrtu, uzak: uzakOrtu } : null;
  // arazi ağlarının hesabı Web Worker'da, yollar ve binalar kurulurken (sonuç aynı; ?arazisci=0 eski sıralı kurulum)
  const dunyaGirdi = [meta, yakinH, new Float32Array(uzakB), sehir, { pencereDokusu: pencereDokusuYap(renderer), stil, ortu, duzen, bolgeler, ekler, yerler, ilerle: (oran) => yukle((45 + 31 * oran).toFixed(1), `${ILCE_AD} arazisi ve yapılar kuruluyor…`) }]; // ilerle: kurulum ara ara ekrana nefes verir, çubuk yürür
  const d = P.get('arazisci') === '0' ? dunyaKur(...dunyaGirdi) : await dunyaKurIsciyle(...dunyaGirdi);
  for (const n of d.nesneler) sahne.add(n);
  // Hiç kıpırdamayan dünya (arazi, yol, bina, ağaç, elektrik, kaya, sokak donatısı, saray, yerler, tabelalar): matrisleri bir kez
  // hesaplanır. three.js her karede sahnedeki ~2.800 nesnenin matrisini baştan kuruyordu (telefonda kare başına birkaç ms).
  // Sahnenin kendisi de hiç taşınmaz: her karede kendi matrisini yenileyip bütün nesnelere dünya matrisi hesabı dayatmasın.
  // Hareketliler (araç, dağ donatısı: ateş ve duman, bitki örtüsü, hedef ışığı) ve sonradan eklenen her şey eskisi gibi güncellenir.
  // ?dondurma: kapalı (karşılaştırma için)
  const dondur = P.has('dondurma') ? (kok) => kok : (kok) => { kok.updateMatrixWorld(true); kok.traverse((o) => { o.matrixAutoUpdate = false; }); return kok; };
  const HAREKETLI = new Set([d.gruplar.araba, d.gruplar.dag, d.gruplar.isik, d.nesneler.find((n) => n.name === 'bitki')]);
  for (const n of d.nesneler) if (!HAREKETLI.has(n)) dondur(n);
  if (!P.has('dondurma')) sahne.matrixAutoUpdate = false;
  if (FOTO && d.tabelalar?.length) sahne.add(dondur(tabelaGrupKur(d.tabelalar, renderer.capabilities.getMaxAnisotropy())));
  const { surus, araba, zemin, hedef } = d;
  console.timeEnd('dunyaKur');
  acilisIsaret('dunya');

  console.time('ortam');
  yukle(76, 'Işıklar ve gölgelendiriciler hazırlanıyor…');
  const o = { THREE, renderer, onDerle, sahne, kamera, gunes, hemi, gok, GUNES, ufuk: UFUK, dunya: d, ciz: (s, k) => renderer.render(s, k), yerYansi: +(P.get('yeryansi') ?? (DOGU ? 1.25 : 0)) }; // yerYansi: gölgeye yerden yansıyan ışık (zaman.js)
  await stil.ortam?.(o);
  if (KALITE === 'dusuk') {
    o.ciz = (s, k) => renderer.render(s, k);
    o.boyut = null;
  }
  console.timeEnd('ortam');
  acilisIsaret('ortam');

  // ---- görüntü kipi (?foto&gorus=saray|yol|sokak|araba|carsi|mahalle|karakter): arayüzsüz, sabit kamera ----
  if (FOTO) {
    if (d.gruplar.isik) d.gruplar.isik.visible = false;
    const fx = () => Math.sin(surus.yon), fz = () => Math.cos(surus.yon);
    let golgeMerkez = null;

    if (GORUS === 'karakter') { // yürüyen karakter yaya çarşısında, yakından
      araba.grup.visible = false;
      const r = sehir.yollar.find((y) => y.s === 'yaya');
      const n = r ? yenidenOrnekle(r.p, 3) : [[surus.x, surus.z, 0], [surus.x + 1, surus.z, 1]];
      const i = Math.floor(n.length * 0.25), a = n[i], b = n[Math.min(n.length - 1, i + 4)];
      const y = zemin.yuzeyY(a[0], a[1]);
      const yolYon = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const kar = karakterOlustur(99); // sabit tohum: kasket/bıyık/yelek/oranlar kararlı denetlensin
      kar.grup.position.set(a[0], y, a[1]);
      kar.grup.rotation.y = yolYon - 0.32; // kameraya 3/4 önden dönük
      kar.animasyon(0.18, { hiz: 2.2, kosuyor: false }); // doğal adım pozunda
      sahne.add(kar.grup);
      const kamYon = yolYon;
      kamera.fov = 46;
      kamera.position.set(a[0] + Math.sin(kamYon) * 2.9 + Math.cos(kamYon) * 0.75, y + 1.48, a[1] + Math.cos(kamYon) * 2.9 - Math.sin(kamYon) * 0.75);
      kamera.lookAt(a[0], y + 1.06, a[1]);
      golgeMerkez = new THREE.Vector3(a[0], y, a[1]);
    } else if (GORUS === 'carsi') {
      araba.grup.visible = false;
      const r = sehir.yollar.find((y) => y.s === 'yaya');
      const n = r ? yenidenOrnekle(r.p, 3) : [[surus.x, surus.z, 0], [surus.x + 1, surus.z, 1]];
      const i = Math.floor(n.length * 0.2), a = n[i], b = n[Math.min(n.length - 1, i + 8)], y = zemin.yuzeyY(a[0], a[1]);
      kamera.fov = 62;
      kamera.position.set(a[0], y + 2.4, a[1]);
      kamera.lookAt(b[0], zemin.yuzeyY(b[0], b[1]) + 2.6, b[1]);
      golgeMerkez = new THREE.Vector3(b[0], y, b[1]);
    } else if (GORUS === 'meteor') { // Meteor Çukuru: dairesel çöküntü, korkuluk, seyir iskelesi ve tabela
      araba.grup.visible = false;
      const dog = dogalYerlerKur(zemin, renderer.capabilities.getMaxAnisotropy());
      dog.meteor.visible = true; dog.nuh.visible = false;
      sahne.add(dog.grup);
      const { x: mx, z: mz } = DOGAL_NOKTALAR.meteor;
      const cx = mx - 42, cz = mz + 24, cy = zemin.y(cx, cz) + 22;
      kamera.fov = 56;
      kamera.position.set(cx, cy, cz);
      kamera.lookAt(mx + 2, zemin.y(mx, mz) - 1, mz);
      golgeMerkez = new THREE.Vector3(mx, zemin.y(mx, mz), mz);
    } else if (GORUS === 'nuh') { // Durupınar / Nuh'un Gemisi izi + ziyaretçi merkezi
      araba.grup.visible = false;
      const dog = dogalYerlerKur(zemin, renderer.capabilities.getMaxAnisotropy());
      dog.nuh.visible = true; dog.meteor.visible = false;
      sahne.add(dog.grup);
      const { x: nx, z: nz } = DOGAL_NOKTALAR.nuh;
      const cx = nx + 98, cz = nz - 62, cy = zemin.y(cx, cz) + 46;
      kamera.fov = 56;
      kamera.position.set(cx, cy, cz);
      kamera.lookAt(nx, zemin.y(nx, nz), nz);
      golgeMerkez = new THREE.Vector3(nx, zemin.y(nx, nz), nz);
    } else if (GORUS === 'santiye') { // Ağrı Dağı eteği şantiye: kepçe, dozer, damperli kamyon, kazı çukuru, işçiler ve ofis
      araba.grup.visible = false;
      if (d.gruplar.araziDag) d.gruplar.araziDag.visible = true;
      if (d.gruplar.dag) d.gruplar.dag.visible = true;
      const kazi = d.kazi ?? (() => {
        const k = new KaziAlani((x, z) => zemin.y(x, z), [SANTIYE_MERKEZ.x - 90, SANTIYE_MERKEZ.z - 90, SANTIYE_MERKEZ.x + 90, SANTIYE_MERKEZ.z + 90]);
        k.mesh.position.y = 0.08;
        sahne.add(k.mesh);
        return k;
      })();
      const mx = (kazi.x0 + kazi.x1) / 2, mz = (kazi.z0 + kazi.z1) / 2;
      // Fotoğrafta gerçek kazılmış çukur, yığın ve palet/lastik izleri görünsün
      kazi.kaz(mx - 2, mz - 2, 4.5, 24);
      kazi.dok(mx + 6, mz - 6, 4.0, 16);
      for (let t = -8; t <= 4; t += 0.8) {
        kazi.iz(mx - 6 + t * 0.6, mz - 4 + t * 0.7, 0.62, 0.65, 0.76, 'palet');
        kazi.iz(mx + 1 + t * 0.8, mz + 5 + t * 0.5, 0.48, 0.85, 0.52, 'lastik');
      }
      kazi.guncelle();
      const zy = (x, z) => (kazi.icinde(x, z) ? kazi.y(x, z) : zemin.y(x, z));
      const don = santiyeDonatiKur({ x: mx, z: mz }, { y: zy, yiginKur: (x, z, r, h, t) => kazi.yiginKur(x, z, r, h, t) }, renderer.capabilities.getMaxAnisotropy());
      const kep = kepceOlustur();
      kep.grup.position.set(mx - 6, zy(mx - 6, mz - 4), mz - 4);
      kep.grup.rotation.y = 0.7;
      kep.acilar.kabin = 0.35; kep.acilar.bom = 0.12; kep.acilar.arm = -0.42; kep.acilar.kova = 0.45;
      kep.eklemleriUygula();
      kep.toprakOran(0.9);
      const doz = dozerOlustur();
      doz.grup.position.set(mx + 11, zy(mx + 11, mz - 7), mz - 7);
      doz.grup.rotation.y = -0.6;
      doz.bicakAyarla(0.06);
      doz.toprakYiginOran(0.85);
      const kam = kamyonOlustur();
      kam.grup.position.set(mx + 1, zy(mx + 1, mz + 5), mz + 5);
      kam.grup.rotation.y = 0.9;
      kam.yukOran(0.82);
      sahne.add(don.grup, kep.grup, doz.grup, kam.grup);
      const cx = mx - 14.5, cz = mz + 16.5, cy = zy(cx, cz) + 7.2;
      kamera.fov = 54;
      kamera.position.set(cx, cy, cz);
      kamera.lookAt(mx + 1.5, zy(mx, mz) + 2.2, mz - 3.5);
      golgeMerkez = new THREE.Vector3(mx, zy(mx, mz), mz);
    } else if (GORUS === 'pasaj') { // Doğubayazıt pasajı iç mekânı: karo zemin, vitrinler, tabelalar, 2. kat galerisi ve dükkân sahipleri
      for (const ch of sahne.children) ch.visible = false;
      sahne.fog = null;
      const tmpCtx = { sahne, zemin, etkilesim: { ekle() {} }, d };
      const pasaj = pasajSistemiKur(tmpCtx, { maxAniso: renderer.capabilities.getMaxAnisotropy() });
      pasaj.disGrup.visible = false;
      pasaj.icGrup.visible = true;
      kamera.fov = 62;
      kamera.position.set(0.3, IC_Y + 2.35, 13.8);
      kamera.lookAt(0, IC_Y + 2.45, -8.5);
      golgeMerkez = new THREE.Vector3(0, IC_Y, 0);
    } else if (GORUS === 'balon') { // Balon turu: ateşlenmiş sıcak hava balonu, gökte süs balonları ve Ağrı Dağı
      araba.grup.visible = false;
      const bx = BALON_ALANI.x + 280, bz = BALON_ALANI.z - 220;
      const by = zemin.y(bx, bz) + 125;
      const b0 = balonOlustur({ paletIdx: 0, sade: false, olcek: 1 });
      b0.grup.position.set(bx, by, bz);
      b0.alevGuncelle(1.0, 0.05);
      const kar = karakterOlustur(42);
      kar.grup.position.set(bx, by + 0.14, bz);
      kar.grup.rotation.y = 0.7;
      sahne.add(b0.grup, kar.grup);
      // Gökte süzülen sabah süs balonları (Ağrı Dağı yönünde)
      for (const [dx, dy, dz, p] of [[140, 28, -160, 1], [-110, 42, -230, 2], [290, 58, -320, 3], [55, 78, -420, 4]]) {
        const sb = balonOlustur({ paletIdx: p, sade: true, olcek: 0.95 });
        sb.grup.position.set(bx + dx, by + dy, bz + dz);
        sb.alevGuncelle(p % 2 ? 0.9 : 0, 0.05);
        sahne.add(sb.grup);
      }
      // Kamera balonun GB yanından doğu-kuzeydoğuya (Ağrı Dağı'na) bakar
      const zrv = DAG_NOKTALAR.zirve;
      const vx = zrv.x - bx, vz = zrv.z - bz, L = Math.hypot(vx, vz) || 1;
      const ux = vx / L, uz = vz / L;
      const rx = -uz, rz = ux;
      kamera.fov = 58;
      kamera.position.set(bx - ux * 34 + rx * 14, by + 13, bz - uz * 34 + rz * 14);
      kamera.lookAt(bx + ux * 18, by + 15, bz + uz * 18);
      golgeMerkez = new THREE.Vector3(bx, by, bz);
    } else if (GORUS === 'uzakdag') { // Doğubayazıt ovasından kuzeydoğuya: Büyük Ağrı ve sağında Küçük Ağrı (uzak görünüş denetimi)
      araba.grup.visible = false;
      const zrv = DAG_NOKTALAR.zirve, ka = DAG_NOKTALAR.kucukAgriZirve;
      const kp = (P.get('kam') ?? '-3950,-2860,80').split(',').map(Number), cx = kp[0], cz = kp[1], y = zemin.y(cx, cz) + kp[2];
      const hx = (zrv.x + ka.x) / 2, hz = (zrv.z + ka.z) / 2;
      kamera.fov = 50; kamera.far = Math.max(kamera.far, 90000); kamera.updateProjectionMatrix();
      kamera.position.set(cx, y, cz);
      kamera.lookAt(hx, 3300, hz);
      golgeMerkez = new THREE.Vector3(cx, y - 60, cz);
    } else if (GORUS === 'dag') { // Ağrı Dağı 1. Kamp'tan (~3.200 m) zirveye bakış (çadırlar, rüzgârlık, at/eşek, kayalar)
      araba.grup.visible = false;
      if (d.gruplar.araziDag) d.gruplar.araziDag.visible = true;
      if (d.gruplar.dag) d.gruplar.dag.visible = true;
      const k1 = DAG_NOKTALAR.kamp1, zrv = DAG_NOKTALAR.zirve;
      // Kampta duran at, katır ve eşek
      const at = binekOlustur('at', '#6b3820');
      at.grup.position.set(k1.x + 6, zemin.y(k1.x + 6, k1.z - 1.5), k1.z - 1.5);
      at.grup.rotation.y = -0.6;
      const katir = binekOlustur('katir', '#5c4130');
      katir.grup.position.set(k1.x + 8.8, zemin.y(k1.x + 8.8, k1.z - 3), k1.z - 3);
      katir.grup.rotation.y = -0.4;
      const esek = binekOlustur('esek', '#7e7a74');
      esek.grup.position.set(k1.x + 11.4, zemin.y(k1.x + 11.4, k1.z - 4.5), k1.z - 4.5);
      esek.grup.rotation.y = -0.2;
      sahne.add(at.grup, katir.grup, esek.grup);
      const cx = k1.x - 10, cz = k1.z + 26, y = zemin.y(cx, cz) + 8.5;
      kamera.fov = 58;
      kamera.position.set(cx, y, cz);
      kamera.lookAt(k1.x + (zrv.x - k1.x) * 0.25, zemin.y(k1.x, k1.z) + 185, k1.z + (zrv.z - k1.z) * 0.25);
      golgeMerkez = new THREE.Vector3(k1.x, zemin.y(k1.x, k1.z), k1.z);
    } else if (GORUS === 'kayak') { // 4.450 m karlı yamaçtan aşağıya (ova ve ufka doğru) kayakçı aksiyon karesi
      araba.grup.visible = false;
      if (d.gruplar.araziDag) d.gruplar.araziDag.visible = true;
      if (d.gruplar.dag) d.gruplar.dag.visible = true;
      const p = DAG_NOKTALAR.kayak;
      const y = zemin.y(p.x, p.z);
      const gx = (zemin.y(p.x + 4, p.z) - zemin.y(p.x - 4, p.z)) / 8;
      const gz = (zemin.y(p.x, p.z + 4) - zemin.y(p.x, p.z - 4)) / 8;
      const yon = Math.atan2(-gx, -gz) + 0.18; // yokuş aşağı hafif dönüş
      const fx = Math.sin(yon), fz = Math.cos(yon), rx = fz, rz = -fx;
      const ileriEgim = Math.atan2(zemin.y(p.x + fx * 1.2, p.z + fz * 1.2) - zemin.y(p.x - fx * 1.2, p.z - fz * 1.2), 2.4);
      const kar = karakterOlustur(77);
      kar.grup.position.set(p.x, y + 0.04, p.z);
      kar.grup.rotation.set(0.15 - ileriEgim * 0.5, yon, -0.22);
      const takim = kayakTakimiOlustur();
      takim.grup.position.set(p.x, y, p.z);
      takim.grup.rotation.set(-ileriEgim, yon, -0.18);
      const toz = karTozuOlustur(120);
      for (let i = 0; i < 32; i++) {
        const s = i * 0.11;
        toz.yay(p.x - fx * (0.5 + s * 1.5) - rx * (s * 0.45), y + 0.25 + s * 0.55, p.z - fz * (0.5 + s * 1.5) - rz * (s * 0.45), 0, 0.35, 0, 3);
      }
      toz.guncelle(0.06);
      sahne.add(kar.grup, takim.grup, toz.points);
      // Kamera kayakçının hafif arka-yan yukarısından yokuş aşağı vadiye ve ufka bakar
      const kx = p.x - fx * 4.4 - rx * 2.6;
      const kz = p.z - fz * 4.4 - rz * 2.6;
      const ky = Math.max(zemin.y(kx, kz) + 1.4, y + 3.1);
      kamera.fov = 58;
      kamera.position.set(kx, ky, kz);
      kamera.lookAt(p.x + fx * 6.0, y - 0.6, p.z + fz * 6.0);
      golgeMerkez = new THREE.Vector3(p.x, y, p.z);
    } else if (GORUS === 'kale') { // Doğubayazıt Kalesi, Urartu kaya mezarı ve Eski Bayezıd Camii
      araba.grup.visible = false;
      const cx = 212, cz = -42, y = zemin.y(cx, cz) + 46;
      kamera.fov = 56;
      kamera.position.set(cx, y, cz);
      kamera.lookAt(306, zemin.y(306, -104) + 7, -104);
      golgeMerkez = new THREE.Vector3(295, zemin.y(295, -102), -102);
    } else if (GORUS === 'saray') {
      araba.grup.visible = false;
      const cx = 40, cz = 230, sarayY = zemin.y(0, 0), y = Math.max(zemin.y(cx, cz) + 25, sarayY + 75);
      kamera.fov = 65;
      const b = THREE.MathUtils.degToRad(5), aP = Math.atan2(sarayY + 10 - y, Math.hypot(cx, cz)), aA = Math.atan2(5100 - y, 25000), e = (aP + aA) / 2;
      kamera.position.set(cx, y, cz);
      kamera.lookAt(cx + Math.sin(b) * Math.cos(e) * 1000, y + Math.sin(e) * 1000, cz - Math.cos(b) * Math.cos(e) * 1000);
    } else {
      if (GORUS === 'mahalle') {
        let en = null;
        for (const r of sehir.yollar) if (r.s === 'sokak') {
          const n = yenidenOrnekle(r.p, 3);
          if (n.length < 30) continue;
          const m = n[Math.floor(n.length / 2)], dist = Math.hypot(m[0] + 3900, m[1] + 3050);
          if (!en || dist < en.d) en = { d: dist, n };
        }
        if (en) { const { n } = en, i = Math.floor(n.length / 2) - 8; Object.assign(surus, { x: n[i][0], z: n[i][1], yon: Math.atan2(n[i + 2][0] - n[i][0], n[i + 2][1] - n[i][1]) }); }
      }
      if (GORUS === 'yol') {
        let en = null;
        for (const r of sehir.yollar) if (r.ad === 'İshak Paşa Sarayı yolu') {
          const n = yenidenOrnekle(r.p, 3);
          for (let i = 1; i < n.length - 1; i++) { const dd = Math.abs(Math.hypot(n[i][0] - hedef.x, n[i][1] - hedef.z) - 550); if (!en || dd < en.dd) en = { dd, n, i }; }
        }
        if (en) {
          const { n, i } = en, uz = (q) => Math.hypot(q[0] - hedef.x, q[1] - hedef.z), ileri = uz(n[i + 1]) < uz(n[i - 1]) ? n[i + 1] : n[i - 1];
          Object.assign(surus, { x: n[i][0], z: n[i][1], yon: Math.atan2(ileri[0] - n[i][0], ileri[1] - n[i][1]) });
        }
      }
      for (let i = 0; i < 120; i++) surus.guncelle(1 / 60, {});
      araba.grup.position.set(surus.x, surus.y, surus.z);
      araba.grup.rotation.set(-surus.egim, surus.yon, surus.yatis);
      kamera.fov = 55;
      if (GORUS === 'yol') {
        const dx = surus.x - hedef.x, dz = surus.z - hedef.z, L = Math.hypot(dx, dz);
        kamera.position.set(surus.x + (dx / L) * 12, surus.y + 5, surus.z + (dz / L) * 12);
        kamera.lookAt(hedef.x, hedef.y + 5, hedef.z);
      } else if (GORUS === 'araba') {
        const rx = -fz(), rz = fx();
        kamera.fov = 50;
        kamera.position.set(surus.x - fx() * 5.5 + rx * 3.2, surus.y + 1.9, surus.z - fz() * 5.5 + rz * 3.2);
        kamera.lookAt(surus.x + fx() * 0.5, surus.y + 0.7, surus.z + fz() * 0.5);
      } else {
        kamera.position.set(surus.x - fx() * 10, surus.y + 3.6, surus.z - fz() * 10);
        kamera.lookAt(surus.x + fx() * 6, surus.y + 1.3, surus.z + fz() * 6);
      }
    }
    // Uzaktayken ayrıntılı dağ ağını gizle (uzak arazi zaten var)
    if (GORUS !== 'dag' && GORUS !== 'kayak' && GORUS !== 'santiye') {
      if (d.gruplar.araziDag) d.gruplar.araziDag.visible = false;
      if (d.gruplar.dag) d.gruplar.dag.visible = false;
    }
    kamera.updateProjectionMatrix();
    gok.position.copy(kamera.position);
    const t = golgeMerkez ?? (araba.grup.visible ? araba.grup.position : new THREE.Vector3(0, zemin.y(0, 0), 0));
    gunes.position.set(t.x + GUNES.x * 500, t.y + GUNES.y * 500, t.z + GUNES.z * 500);
    gunes.target.position.copy(t);
    durum.style.display = 'none';
    let kare = 0;
    window.__fotoKam = (x, y, z, bx, by, bz, fov = 46) => {
      kamera.fov = fov;
      kamera.updateProjectionMatrix();
      kamera.position.set(x, y, z);
      kamera.lookAt(bx, by, bz);
      gok.position.copy(kamera.position);
      gunes.position.set(bx + GUNES.x * 500, by + GUNES.y * 500, bz + GUNES.z * 500);
      gunes.target.position.set(bx, by, bz);
      o.ciz(sahne, kamera);
      o.ciz(sahne, kamera);
    };
    renderer.setAnimationLoop(() => {
      o.ciz(sahne, kamera);
      if (++kare === 2) {
        const i = renderer.info.render;
        window.__bilgi = { stil: STIL.kod, gorus: GORUS, cizim: i.calls, ucgen: i.triangles, merkez: { x: t.x, y: t.y, z: t.z } };
        document.documentElement.dataset.hazir = '1';
        renderer.setAnimationLoop(null);
      }
    });
    return;
  }

  $('atif').textContent = meta.atif;

  // ---- Ses, girdi, etkileşim ve kipler ----
  const ses = sesSistemiKur();
  const girdi = girdiKur(renderer.domElement, {
    sesBaslat: () => ses.baslat(),
    stilSec: (idx) => {
      if (!STILLER[idx]) return false;
      location.search = '?stil=' + STILLER[idx].kod;
      return true;
    },
  });

  let varildi = false, baslangicZamani = performance.now();
  const hud = {
    ipucuAyarla(html) { const e = $('tuslar'); if (MOBIL) e.style.display = 'none'; else e.innerHTML = html; }, // telefonda klavye yok: tuş listesi hiç yazılmaz
    varisSifirla() { varildi = false; $('varis').style.display = 'none'; baslangicZamani = performance.now(); },
  };
  const etkilesim = etkilesimSistemiKur();

  console.time('arayuz');
  yukle(92, 'Sahne hazırlanıyor…');
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const ctx = { THREE, renderer, sahne, kamera, d, zemin, girdi, hud, ses, etkilesim, o, kip: null, yaya: null, pasaj: null, zindan: null };
  ctx.isNoktalari = isNoktalariKur(ctx, { sahne, zemin, mobil: MOBIL, bildir: (y) => oyunUi.bildir(y, true) }); // iş tahtaları: kasabada dört nokta, her köyde bir tahta (köyler.js ve aşağıdaki kasaba noktaları ekler)
  ctx.kip = kipYoneticisiKur(ctx);
  ctx.yolAgi = yolAgiKur(ctx, { sehir }); // ortak yol ağı + A* (yol tarifi, harita, şoförlük, taksi)
  window.__yolAgi = ctx.yolAgi; // deneme
  // ilçenin girişi (giris.js) bitince: ilk iş için taksi durağına yol tarifi
  const ilkIsYonlendir = () => {
    const n = ctx.isNoktalari?.noktalar().find((q) => q.tur === 'kasaba' && q.isler.includes('taksi'));
    if (n) ctx.nav?.hedefAyarla({ x: n.x, z: n.z, ad: n.ad, varisYazi: 'Arabadan in, iş tahtasına yürü' });
    oyunUi.bildir('İlk iş: taksi durağı. Yol tarifini izle; öbür işler telefonda (İşler).');
  };
  ctx.nav = navigasyonKur(ctx, { bildir: (y) => oyunUi.bildir(y) }); // yol tarifi: haritadan hedef, rota, yön kartı, 3B ok şeridi
  window.__nav = ctx.nav;
  aracEkranBagla(ctx, { sehir, rota: () => oyunUi.etkinRota?.() }); // araç içi orta ekran: gerçek konum, harita ve etkin rota
  // telefon günlüğü (bilgisayardaki sunucuya ölçüm/donma/hata) ve ?canli ile kod değişince kendiliğinden yenileme
  // disKare: günlük kendi kare döngüsünü kurmaz, ana döngü çizilen her karede çağırır (kare sınırında doğru FPS)
  // kare içi iş dağılımı (ms/kare, ~5 sn ortalaması) günlüğün 'is' alanında: gerçek telefonda hangi işin yorduğu görülür
  const IS = {}, isOrt = {}; let isKare = 0;
  const isOlc = (ad, t0) => { const t = performance.now(); IS[ad] = (IS[ad] ?? 0) + (t - t0); return t; };
  const gunlukKare = FOTO ? null : gunlukBaslat({ renderer, etkin: MOBIL || P.has('gunluk'), canli: P.has('canli'), disKare: true, ekBilgi: () => ({ is: isOrt }) });
  const yayaKip = yayaKipiKur(ctx);
  const kayakKip = kayakKipiKur(ctx);
  const pasaj = pasajSistemiKur(ctx, { maxAniso }); // iç mekân ilk girişte tembel kurulur
  const zindan = !DOGU ? null : zindanSistemiKur(ctx, { saray: d.gruplar.saray, mobil: MOBIL }); // İshak Paşa zindanı (zindan.js; ayrı kat, ilk girişte kurulur)
  ctx.zindan = zindan;
  const boksKose = boksKoseKur(ctx, { bildir: (y) => oyunUi.bildir(y), paraEkle: (tl, neden) => ctx.ekonomi?.kazan(tl, neden) }); window.__boks = ctx.boks; // çarşıdaki boks salonu (boks-kose.js); ctx.boks olur, __boks deneme
  ctx.yaya = yayaKip;
  ctx.pasaj = pasaj;
  ctx.kip.kaydet('arac', aracKipiKur());
  ctx.kip.kaydet('yaya', yayaKip);
  ctx.kip.kaydet('kayak', kayakKip);
  ctx.kip.gec('arac');

  // Tembel (lazy) alt sistemler: açılış süresini <7 sn tutmak için bölgeye yaklaşınca / ilk kareden sonra kurulur
  let binekKip = null, balonKip = null, santiyeKip = null, dogalYerler = null, cayOcagi = null, cayOcagiGorev = null, avm = null, stadyum = null, hastaneCevre = null, sarayCevre = null, bazitPark = null;
  const cayUi = { bildir: (y) => oyunUi.bildir(y), basarimAc: (id) => oyunUi.basarimAc(id) }; // oyunUi aşağıda kurulur: yalnız çağrılınca okunur
  let yayalar = null, trafik = null, hayat = null;
  let tendurek = null; // Tendürek Dağı bölgesi (tendurek.js): yaklaşınca yüklenir, uzaklaşınca silinir
  // Köyler (koyler.js): açılıştan sonra arka planda yüklenir; ızgara, yol, çamur, tabela ve yapılar kameraya göre gelir/gider
  let koyDunya = null, koyZaman = 0, koyYukleniyor = null;
  const koyleriYukle = () => (koyYukleniyor ??= koylerKur({ d, sahne, renderer, kamera, mobil: MOBIL, ctx })
    .then((k) => { koyDunya = k; ctx.koyler = k; window.__koyEngel = k.engelBul; window.__koyler = k; /* deneme betikleri: yolBul */ k.guncelle(kamera.position.x, kamera.position.z); setTimeout(() => tersIsikDerle(sahne), 300); return k; }) // köy malzemelerinin far açık/kapalı öbür türevleri
    .catch((h) => { console.error('köyler yüklenemedi', h); koyYukleniyor = null; return null; }));
  // Uzaklık sınırı: dağ donatısı ve binekler (yüzlerce küçük parça) uzaktayken çizilmez; saniyede iki kez denetlenir.
  // Durağan parçalarda sınır küresi bir kez hesaplanır; hareketlilerde (binekler) anlık konum kullanılır.
  const UZAK_MENZIL = MOBIL ? 700 : 1500, _uzKure = new WeakMap(), _uzKutu = new THREE.Box3(), _uzS = new THREE.Sphere(), _uzV = new THREE.Vector3();
  const BINA_UZAK = MOBIL ? 3200 : 9000;
  const KOK_UZAK = MOBIL ? 3500 : 9000;
  const YOL_AYRINTI_UZAK = MOBIL ? 1000 : 3000; // çatlak, yama, rögar, kasis, tekerlek izi (yolayrinti.js): daha uzakta bir pikselden küçük
  const KASABA_GRUP = new Set(['sokak', 'yerler', 'pasaj_girisleri', 'balon_alani', 'elektrik', 'gundelik_hayat', 'saray', 'avm', 'stadyum', 'hastane_cevre', 'saray_cevre', 'bazit_park', ...ILCE_YAPI_GRUP]); // kökteki durağan ağlar bu uzaklıktan (küre yüzeyinden) sonra çizilmez // bina parçaları (LOD) bu uzaklıktan sonra çizilmez (ekranda nokta kadar, her biri bir çizim)
  const uzakGizleGuncelle = () => {
    const kx = kamera.position.x, kz = kamera.position.z;
    for (const c of sahne.children) if (c.isLOD) c.visible = Math.hypot(c.position.x - kx, c.position.z - kz) - (c.userData.yaricap ?? 0) < BINA_UZAK; // yaricap: bina kümesi (sahne.js)
    // kökteki durağan ağlar (yol, ağaç, direk, kaya, kasaba parçaları): sınır küresi menzilin dışındaysa çizilmez
    // (arazi gibi büyük parçalar kalır; kamerayı izleyen ya da hareketli nesneler: frustumCulled=false / Group, dokunulmaz)
    for (const c of sahne.children) {
      if (c.isLOD || !(c.isMesh || c.isPoints || c.isLine) || c.frustumCulled === false) continue;
      let k = _uzKure.get(c);
      if (!k) {
        const g = c.geometry; if (!g) continue;
        if (c.isInstancedMesh) { if (!c.boundingSphere) c.computeBoundingSphere(); _uzS.copy(c.boundingSphere); } else { if (!g.boundingSphere) g.computeBoundingSphere(); _uzS.copy(g.boundingSphere); }
        c.updateMatrixWorld(); _uzS.applyMatrix4(c.matrixWorld);
        k = { x: _uzS.center.x, z: _uzS.center.z, r: Number.isFinite(_uzS.radius) ? _uzS.radius : 1e9 };
        _uzKure.set(c, k);
      }
      c.visible = Math.hypot(k.x - kx, k.z - kz) - k.r < (c.name === 'yol_ayrinti' ? YOL_AYRINTI_UZAK : KOK_UZAK);
    }
    // kasabanın durağan grupları (adla): sınır küresi bir kez hesaplanır; binilen balon gibi hareketliler listede yok
    for (const c of sahne.children) {
      if (!c.isGroup || !KASABA_GRUP.has(c.name)) continue;
      let k = _uzKure.get(c);
      if (!k) { _uzKutu.setFromObject(c); _uzKutu.getBoundingSphere(_uzS); k = { x: _uzS.center.x, z: _uzS.center.z, r: Number.isFinite(_uzS.radius) ? _uzS.radius : 1e9 }; _uzKure.set(c, k); }
      c.visible = Math.hypot(k.x - kx, k.z - kz) - k.r < KOK_UZAK;
    }
    for (const [grup, hareketli] of [[d.gruplar.dag, false], [binekKip?.grup, true]]) {
      if (!grup || !grup.visible) continue;
      for (const c of grup.children) {
        let x, z, r;
        if (hareketli) { c.getWorldPosition(_uzV); x = _uzV.x; z = _uzV.z; r = 6; }
        else {
          let k = _uzKure.get(c);
          if (!k) { _uzKutu.setFromObject(c); _uzKutu.getBoundingSphere(_uzS); k = { x: _uzS.center.x, z: _uzS.center.z, r: Number.isFinite(_uzS.radius) ? _uzS.radius : 0 }; _uzKure.set(c, k); }
          ({ x, z, r } = k);
        }
        c.visible = Math.hypot(x - kx, z - kz) - r < UZAK_MENZIL && !c.userData.agridagiGizli; // agridagi: yenisi kurulan eski ağ gizli kalır
      }
    }
  };

  // hata ayıklama: görünen çizilebilir nesneleri sahnenin üst gruplarına göre say (performans incelemesi)
  window.__sahne = sahne; window.__zemin = zemin; // deneme betikleri (sahne ve zemin sorgusu)
  // fotoğraf dokulu asfalt ve kaldırım (foto-zemin.js, CC0): yol dokuları üretilince asfalt, kaldırım kilit taşı + bordür
  import('./foto-zemin.js').then(async (fz) => { await fz.yolAsfaltFoto({ mobil: AYAR.mobil }); await fz.kaldirimFoto(sahne); }).catch((h) => console.warn('fotoğraf dokulu yol kurulamadı', h));
  // Ağrı Dağı'nın uzaktan görünüşü (uydudaki gerçek renk, zirve bulutu): açılıştan sonra bir kez; yakın ayrıntı bolgeHazirla'da
  let agridagi = null, agridagiUzak = null; // agridagi.js
  if (DOGU) setTimeout(() => import('./agridagi.js').then((m) => m.agridagiUzakKur({ ctx, sahne, zemin, mobil: MOBIL, araziDag: d.gruplar.araziDag, dagUzak: d.gruplar.arazi.find((q) => q.name === 'arazi_dag_uzak') ?? null })).then((u) => { agridagiUzak = window.__agridagiUzak = u; }).catch((h) => console.warn('agridagi uzak görünüş kurulamadı', h)), 1500);
  window.__cizimRaporu = () => {
    const r = {};
    for (const ust of sahne.children) {
      if (!ust.visible) continue;
      let n = 0, t = 0;
      ust.traverseVisible((o) => { if ((o.isMesh || o.isPoints || o.isLine) && !(o.isInstancedMesh && o.count === 0)) { n++; const g = o.geometry; t += ((g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1); } });
      if (n) { const ad = ust.name || ust.type; r[ad] = r[ad] ? { n: r[ad].n + n, t: r[ad].t + t } : { n, t }; }
    }
    return Object.entries(r).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k}:${v.n}/${Math.round(v.t / 1000)}k`).join(' · ');
  };

  const bolgeHazirla = (px, pz) => {
    if (pasaj.icerde || zindan?.icerde || ctx.boks?.icerde) return;
    const dagda = DOGU && (px > 3500 || pz < -6000);
    if (dagda) d.gruplar.dag?.userData.adim?.(); // menüden sonraki dilimler bitmeden dağa gelindiyse kalanı şimdi
    if (d.gruplar.araziDag) d.gruplar.araziDag.visible = dagda;
    if (d.gruplar.dag) d.gruplar.dag.visible = dagda;
    if (dagda && !binekKip) {
      binekKip = binekKipiKur(ctx);
      ctx.kip.kaydet('binek', binekKip);
    }
    if (binekKip) binekKip.grup.visible = dagda;
    if (agridagi?.silindi) agridagi = window.__agridagi = null;
    if (DOGU && !agridagi && agridagiUzaklik(px, pz) < AGRIDAGI.yukle) {
      agridagi = {}; // yüklenirken ikinci kez istenmesin
      d.gruplar.dag?.userData.adim?.(); // agridagi-kamp.js eski kampların izlerini ve taş babaları buradan alır
      import('./agridagi.js').then((m) => m.agridagiKur(ctx, { sahne, zemin, mobil: MOBIL, maxAniso, uzakAg: d.gruplar.araziDag ?? null }))
        .then((t) => { agridagi = window.__agridagi = t; }).catch((h) => { console.error('agridagi yüklenemedi', h); setTimeout(() => { agridagi = null; }, 15000); });
    }
    if (DOGU && !santiyeKip && Math.hypot(px - SANTIYE_MERKEZ.x, pz - SANTIYE_MERKEZ.z) < 2200) {
      santiyeKip = santiyeKipiKur(ctx, {
        maxAniso,
        paraEkle: (tl) => { isler.para += tl; },
        bildir: oyunUi.bildir,
      });
      ctx.kip.kaydet('santiye', santiyeKip);
      ctx.santiye = santiyeKip;
    }
    if (tendurek?.silindi) tendurek = window.__tendurek = null;
    if (DOGU && !tendurek && Math.hypot(px - TENDUREK.x, pz - TENDUREK.z) < TENDUREK.yukle) {
      tendurek = {}; // yüklenirken ikinci kez istenmesin
      import('./tendurek.js').then((m) => m.tendurekKur(ctx, { sahne, zemin, mobil: MOBIL, maxAniso, uzakAg: d.gruplar.arazi.find((q) => q.name === 'arazi_tendurek') ?? null }))
        .then((t) => { tendurek = window.__tendurek = t; }).catch((h) => { console.error('Tendürek yüklenemedi', h); setTimeout(() => { tendurek = null; }, 15000); });
    }
    if (DOGU && !dogalYerler && (Math.hypot(px - DOGAL_NOKTALAR.meteor.x, pz - DOGAL_NOKTALAR.meteor.z) < 3200 || Math.hypot(px - DOGAL_NOKTALAR.nuh.x, pz - DOGAL_NOKTALAR.nuh.z) < 3200)) {
      dogalYerler = dogalYerlerKur(zemin, maxAniso);
      sahne.add(dogalYerler.grup);
    }
    if (DOGU && !cayOcagi && Math.hypot(px - CAY_OCAGI.x, pz - CAY_OCAGI.z) < 3000) { // Iğdır yolundaki "Starbucks Doğubayazıt" çay ocağı
      cayOcagi = cayOcagiKur(zemin, { maxAniso, ctx, oyunUi: cayUi }); // Apo ile Kurmancî sohbet (konusma.js)
      sahne.add(cayOcagi.grup);
    }
    cayOcagi?.guncelle(px, pz);
    if (DOGU && !avm && Math.hypot(px - AVM.x, pz - AVM.z) < (MOBIL ? 2000 : 3500)) { // Rıfkı Başkaya Cd.'deki Doğubayazıt AVM
      avm = avmKur(zemin, { maxAniso, mobil: MOBIL }); // gece ışıkları aşağıda, gün saatiyle
      sahne.add(avm.grup);
    }
    if (DOGU && !stadyum && sehir && Math.hypot(px - STADYUM.x, pz - STADYUM.z) < (MOBIL ? 900 : 1800)) { // Ahmedi Hani'deki ilçe stadı ve kortlar
      stadyum = stadyumKur(zemin, { mobil: MOBIL }); sahne.add(stadyum.grup);
    }
    if (DOGU && !hastaneCevre && sehir && Math.hypot(px - HASTANE.x, pz - HASTANE.z) < (MOBIL ? 900 : 1800)) { // hastanenin çiti, takı, otoparkı; TOKİ parkı, akaryakıt istasyonu
      hastaneCevre = hastaneCevreKur(zemin, { mobil: MOBIL }); sahne.add(hastaneCevre.grup);
    }
    if (DOGU && !sarayCevre && Math.hypot(px - SARAY_CEVRE.x, pz - SARAY_CEVRE.z) < (MOBIL ? 1500 : 2500)) { // saray meydanı, yollar, Seyir Teras Kafe
      sarayCevre = sarayCevreKur(zemin, { maxAniso, mobil: MOBIL, yollar: sehir?.yollar ?? [] });
      sahne.add(sarayCevre.grup);
    }
    if (DOGU && !bazitPark && sehir && Math.hypot(px + 3789, pz + 2689) < (MOBIL ? 800 : 1600)) { bazitPark = {}; import('./bazit-park.js').then((m) => { bazitPark = m.bazitParkKur(zemin, { mobil: MOBIL }); sahne.add(bazitPark.grup); }).catch((h) => console.warn('çarşı parkı kurulamadı', h)); } // eski belediyenin yerindeki park
    ilceYapiKur(px, pz, zemin, sahne, MOBIL, d.dizin);
    if (DOGU) cayOcagiGorev ??= cayOcagiGorevKur(ctx, cayUi); // şeker görevi: çarşıdaki bakkal
    const kt = performance.now();
    if (koyDunya && kt - koyZaman > 250) { koyZaman = kt; koyDunya.guncelle(px, pz); }
  };
  bolgeHazirla(surus.x, surus.z);

  // ---- Hızlı yolculuk haritası (H tuşu ve köşe düğmesi) ----
  const evDuzen = evDuzenleKur(ctx, { bildir: (y) => oyunUi.bildir(y) }); // köyde G: evini düzenle (koyler.js)
  const harita = ctx.harita = haritaSistemiKur(ctx, {
    yerler, sehir,
    isinlan(durak, hedefKip) {
      if (durak.ilce) { // haritadan öbür ilçeye
        const gecis = { tur: 'yol', kapi: ILCE_KOD, kip: hedefKip === 'arazi' ? 'arazi' : 'arac' };
        if (!ilceAcikMi(durak.ilce)) { harita.kapat(); oyunUi.ilceKilitAc(durak.ilce, gecis); return; }
        ilceGecisPerdesi(); oyunUi.kaydet(); setTimeout(() => ilceyeGit(durak.ilce, gecis), 60); return;
      }
      if (hedefKip === 'av') { avaCikKontrollu(); return; } // av sahası: ilk seferde kurulur (kendi yükleme ekranı)
      // ağır kurulum (bölge, kip) öncesi "yükleniyor" ekranı bir kez çizilsin: donmuş gibi görünmesin
      durum.style.display = 'flex'; yukle(100, `${durak.ad ?? 'Hedef'} yükleniyor…`);
      requestAnimationFrame(() => setTimeout(() => { try { isinlanHemen(durak, hedefKip); } finally { durum.style.display = 'none'; } }, 0));
    },
  });
  const ilceGecisPerdesi = (ad) => { durum.style.display = 'flex'; yukle(100, ad ? `${ad} yükleniyor…` : 'İlçe yükleniyor…'); };
  // başka ilçeden arabayla varış: kasaba dışındaki yol ve arazi köy karolarında; onlar gelene kadar perde açık kalır (araba boş arazide görünmesin)
  const ilceVarisHazirla = async () => {
    const b = meta.baslangic; AYAR.arkaBekle = 0; durum.style.display = 'flex'; yukle(100, `${ILCE_AD} yolu hazırlanıyor…`);
    try {
      await koyleriYukle(); koyDunya?.hazirla(b.x, b.z);
      if (ILCE_GECIS.kip === 'arazi' && ctx.arazi) { ctx.arazi.konumla(b.x, b.z, b.yon); ctx.kip.gec('arazi'); }
      else { Object.assign(surus, { x: b.x, z: b.z, yon: b.yon, hiz: 0, yanalHiz: 0, dir: 0 }); surus.y = zemin.yuzeyY(b.x, b.z); araba.grup.position.set(surus.x, surus.y, surus.z); araba.grup.rotation.set(0, surus.yon, 0); }
      baglamDon(ILCE_GECIS, { surus, araba, zemin, kip: ctx.kip });
    } finally { durum.style.display = 'none'; ilceVardi = true; oyunUi.bildir(ILCE_GECIS.baglam ? 'Kaldığın yerden sürüyor' : `${ILCE_AD} ilçesindesin`); window.__ilceVardi = true; /* deneme */ }
  };
  let ilceVardi = ILCE_GECIS?.tur !== 'yol';
  // menüde "Devam et": kayıttaki yere, aynı araçla ve aynı yakıtla (oyun-ui.js kayit.yer)
  const kaldigiYer = async (y) => {
    if (![y.x, y.z].every(Number.isFinite)) return;
    AYAR.arkaBekle = 0; durum.style.display = 'flex'; yukle(100, 'Kaldığın yere dönülüyor…');
    try {
      if (Math.hypot(y.x - ILCE_MERKEZ[0], y.z - ILCE_MERKEZ[1]) > 2000) await koyleriYukle(); // kasaba dışındaki yol ve arazi köy karolarında
      const a = y.kip === 'arac' ? y : y.araba; // yayayken araba bırakıldığı yerde
      if (a && [a.x, a.z].every(Number.isFinite)) { Object.assign(surus, { x: a.x, z: a.z, yon: a.yon ?? 0, hiz: 0, yanalHiz: 0, dir: 0 }); surus.y = zemin.yuzeyY(a.x, a.z); araba.grup.position.set(surus.x, surus.y, surus.z); araba.grup.rotation.set(0, surus.yon, 0); }
      if (Number.isFinite(y.yakit)) surus.yakit = Math.max(5, Math.min(100, y.yakit));
      isinlanHemen({ x: y.x, z: y.z, yon: y.yon ?? 0, arac: true }, y.kip === 'arazi' ? 'arazi' : y.kip === 'arac' ? 'arac' : 'yaya');
    } catch (h) { console.warn('kaldığı yere dönülemedi', h); } finally { durum.style.display = 'none'; }
  };
  // telefon: menüde derlenemeden kalan gölgelendiriciler oyuna girmeden biter (on-derle.js bitir); bu sırada sahne çizilmez
  let derlemePerde = false;
  const derlemeBitir = async () => {
    if (!onDerle?.mesgul) return; let son = -1; derlemePerde = true; durum.style.display = 'flex'; yukle(0, 'Oyun hazırlanıyor…');
    try { await onDerle.bitir((n, t) => { const y = Math.round((100 * n) / t); if (y !== son) { son = y; yukle(y, `Oyun hazırlanıyor… %${y}`); } }); } catch (h) { console.warn('derleme bitirilemedi', h); } finally { derlemePerde = false; durum.style.display = 'none'; }
  };
  function isinlanHemen(durak, hedefKip) {
      if (pasaj.icerde) pasaj.cik();
      if (zindan?.icerde) zindan.cik();
      ctx.boks?.kapat?.();
      if (durak.id === 'balon' && !balonKip) {
        balonKip = balonKipiKur(ctx);
        ctx.kip.kaydet('balon', balonKip);
      }
      bolgeHazirla(durak.x, durak.z);
      koyDunya?.hazirla(durak.x, durak.z); // köy arazisi, yolları ve yapıları hemen (yükleniyor ekranı açıkken)
      if (hedefKip === 'arazi' && ctx.arazi && durak.arac) { // köylere 4x4 ile
        ctx.arazi.konumla(durak.x, durak.z, durak.yon ?? 0);
        ctx.kip.gec('arazi');
      } else if (hedefKip === 'arac' && durak.arac) {
        surus.x = durak.x;
        surus.z = durak.z;
        surus.yon = durak.yon ?? 0;
        surus.hiz = 0; surus.yanalHiz = 0; surus.dir = 0;
        surus.y = zemin.yuzeyY(surus.x, surus.z);
        araba.grup.position.set(surus.x, surus.y, surus.z);
        araba.grup.rotation.set(0, surus.yon, 0);
        ctx.kip.gec('arac');
      } else {
        ctx.kip.gec('yaya', { x: durak.x, z: durak.z, yon: durak.yon ?? 0 });
      }
  }
  ctx.yolaDon = yolaDonKur(ctx, { isinlan: isinlanHemen, bildir: (y) => oyunUi.bildir(y), sehir }); // R ve telefondaki "Yola dön"
  // ---- Av (av-saha.js, kipler/av.js): haritadan ya da açılış menüsünden "Ava çık". Yiğityatağı dağındaki saha ilk seferde kurulur
  //      (modüller de o zaman yüklenir: açılışa yük yok). Araba açıklığa park edilir; av kipinde F ile binilir.
  let avKurulum = null;
  ctx.ustCiz = null; // dünyadan sonra çizilecek katman (av kipinde tüfek)
  const avHazirla = () => (avKurulum ??= (async () => {
    const [{ avSahasiKur }, { avKipiKur }] = await Promise.all([import('./av-saha.js'), import('./kipler/av.js')]);
    await koyleriYukle(); // sahanın 20 m'lik arazisi, köy yolları ve evleri köy karolarında
    const s = await avSahasiKur(ctx, { mobil: MOBIL, durumYaz: (m) => yukle(100, m) });
    ctx.kip.kaydet('av', avKipiKur(ctx, s, { bildir: (y) => oyunUi.bildir(y), basarimAc: (id) => oyunUi.basarimAc(id), ekonomi: ctx.ekonomi, mobil: MOBIL }));
    ctx.av = s; window.__av = s; // deneme
    return s;
  })().catch((h) => { avKurulum = null; throw h; }));
  async function avaCik() {
    durum.style.display = 'flex'; yukle(100, 'Av sahasına gidiliyor…');
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    try {
      const s = await avHazirla();
      if (pasaj.icerde) pasaj.cik();
      if (zindan?.icerde) zindan.cik();
      ctx.boks?.kapat?.();
      bolgeHazirla(s.baslangic.x, s.baslangic.z);
      koyDunya?.hazirla(s.baslangic.x, s.baslangic.z);
      Object.assign(surus, { x: s.park.x, z: s.park.z, yon: s.park.yon, hiz: 0, yanalHiz: 0, dir: 0 });
      surus.y = zemin.yuzeyY(surus.x, surus.z);
      araba.grup.position.set(surus.x, surus.y, surus.z); araba.grup.rotation.set(0, surus.yon, 0);
      ctx.kip.gec('av', { x: s.baslangic.x, z: s.baslangic.z, yon: s.baslangic.yon });
      s.lodYenile();
      yukle(100, 'Hazırlanıyor…');
      await Promise.race([renderer.compileAsync?.(sahne, kamera), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
      oyunUi.bildir(document.documentElement.classList.contains('dok-acik') ? 'Yiğityatağı dağı · sessiz yürü, ÇÖMEL ile eğil · keklik için ÇİFTE' : 'Yiğityatağı dağı · sessiz yürü, çömel (C), sağ tık nişan · keklik için Q ile çifte');
    } catch (h) { console.error('av sahası kurulamadı', h); oyunUi.bildir('Av sahası yüklenemedi'); }
    finally { durum.style.display = 'none'; }
  }
  // kullanıcı yolu (menü, harita): av tüfeği satın alınmadan saha açılmaz; fiyat ve eksik para söylenir. __avaCik (deneme) denetimsiz
  function avaCikKontrollu() { if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('av')) return false; if (!DOGU) { if (!ilceAcikMi('dogubayazit')) { oyunUi.bildir('Av sahası Doğubayazıt\'ta, ilçe daha kilitli'); return false; } ilceGecisPerdesi('Doğubayazıt'); oyunUi.kaydet(); setTimeout(() => ilceyeGit('dogubayazit', { tur: 'av' }), 60); return true; } avaCik(); return true; }
  window.__avaCik = avaCik; // deneme
  ctx.avaCik = avaCikKontrollu; // iş tahtası (köy av işi)
  window.__avaCikKontrollu = avaCikKontrollu; // deneme (araclar/para-dene.mjs)
  $('haritaBtn')?.addEventListener('click', () => {
    if (acikBilgiId) bilgiKapat();
    if (oyunUi.telAcik) oyunUi.telefonKapat();
    harita.acKapa();
  });

  // ---- Akan gün saati ve kayıtlı garaj (boya + plaka) ----
  const kayit = kayitOku();
  if (kayit.garaj?.renk) araba.renkAyarla?.(kayit.garaj.renk);
  if (kayit.garaj?.plaka) araba.plakaAyarla?.(kayit.garaj.plaka);
  let zaman = o.zaman ?? null;
  if (!zaman && STIL.kod === 'canli' && MEVSIM !== 'kis' && o.gokMesh) {
    zaman = zamanKur(o, { saat: Number.isFinite(+ILCE_GECIS?.saat) ? +ILCE_GECIS.saat : kayit.saat ?? 16.0, hiz: Number(baslangicOku().hiz), yer: o.yerYansi }); // seçilen saat ve akışla kurulur: menüden oyuna geçerken ışık değişmez
    o.zaman = zaman;
  }

  // ---- Hava ve mevsim (Gemini: hava.js): açık, bulutlu, yağmur, kar, sis; yumuşak geçiş; mevsim gerçek tarihten.
  //      Fizik: zemin.hava = { islaklik, kar } → surus.js tutunma ve çamur. Sağ üstte "Hava" düğmesi: Oto → Açık → … → Sis
  try {
    const m = ILCE_GECIS?.mevsim ?? baslangicOku().mevsim; // son seçilen mevsimle kurulur: menüden oyuna geçerken bir anda değişmesin
    ctx.hava = havaKur(ctx, { mobil: MOBIL, ...(P.has('mevsim') || P.has('hava') ? {} : { mevsim: m === 'takvim' ? varsayilanMevsim() : m }) });
    karakterMevsimi(ctx.hava.durum().mevsim);
    zemin.hava = { islaklik: 0, kar: 0 };
    window.__hava = ctx.hava;
  } catch (h) { console.warn('hava kurulamadı', h); }
  // Başlangıç seçimi (Başla → ilçe → saat ve mevsim, oyun-ui.js): gün saati, mevsim, zaman akışı. Adreste ?saat= / ?mevsim= / ?hava= varsa onlar geçer.
  const baslangicUygula = (sec) => {
    if (!sec) return;
    if (zaman && !P.has('saat')) {
      zaman.hiz = Number(sec.hiz);
      if (sec.saat === 'simdi') { const t = new Date(); zaman.ayarla(t.getHours() + t.getMinutes() / 60); }
      else if (sec.saat !== 'kayit') zaman.ayarla(Number(sec.saat));
    }
    if (ctx.hava && !P.has('mevsim') && !P.has('hava')) {
      const m = sec.mevsim === 'takvim' ? varsayilanMevsim() : sec.mevsim, d0 = ctx.hava.durum();
      if (m === d0.mevsim) return; // mevsim aynı: süren hava olduğu gibi sürer
      ctx.hava.mevsimAyarla(m, { aninda: true });
      karakterMevsimi(m);
      if (m !== 'kis') ctx.hava.ayarla(d0.hedefTur === 'kar' ? 'acik' : d0.hedefTur, { aninda: true, mevsim: m }); // kış dışında kar örtüsü kalkar
    }
  };
  // ---- Gece oyuncu aracı farları (iki SpotLight; gündüz gizli ki compileAsync gölgelendiricileri bozulmasın) ----
  const farIsiklari = [];
  for (const fx of [-0.56, 0.56]) {
    const spot = new THREE.SpotLight('#fff0c8', 0, 58, Math.PI / 4.8, 0.45, 1.3);
    spot.visible = false;
    spot.position.set(fx, 0.74, 2.15);
    const hedefN = new THREE.Object3D();
    hedefN.position.set(fx * 0.7, 0.2, 22);
    araba.grup.add(spot, hedefN);
    spot.target = hedefN;
    farIsiklari.push(spot);
  }
  if (onDerle) onDerle.farlar = farIsiklari;
  // lambalar (arac-isiklari.js): J far kipi, Q/E sinyal, stop, geri, gösterge; iki spot sürülen araca taşınır
  ctx.isiklar = aracIsiklariKur(ctx, { farlar: farIsiklari, bildir: (y) => oyunUi.bildir(y) });
  // Far spotları görünür olunca (akşam ya da J) sahnedeki ışık sayısı değişir; three.js ışık alan BÜTÜN malzemelerin
  // gölgelendiricilerini yeniden derler (telefon benzetiminde tek kare 6,7 sn; iPhone'da Yüksek ayarda 18 sn donma). Öbür ışık
  // durumunun türevleri arka planda önceden derlenir: spotlar yalnız derleme çağrısı süresince ters çevrilir (ışıklar o an
  // toplanır) ve hemen geri alınır, çizim etkilenmez. Malzeme iki programı da saklar: far açılıp kapanınca derleme olmaz.
  const tersIsikDerle = (o) => {
    if (onDerle) return onDerle.farIcin(o, sahne, kamera); // telefon: en son sırada, teker teker; ışığın görünürlüğüne dokunmadan
    if (!renderer.compileAsync || !farIsiklari.length) return Promise.resolve();
    const eski = farIsiklari.map((f) => f.visible);
    for (const f of farIsiklari) f.visible = !eski[0];
    let p = null;
    try { p = renderer.compileAsync(o, kamera, sahne); } catch { /* eski tarayıcı */ } finally { farIsiklari.forEach((f, i) => { f.visible = eski[i]; }); }
    return p ? p.catch(() => {}) : Promise.resolve();
  };
  const isikHavuzu = isikHavuzuKur(sahne, zemin, { mobil: MOBIL }); // gece sokak ve köy lambalarının altında ışık havuzu + hale
  // Telefon: sokak donatısı ve elektrik direkleri yalnız kameranın çevresinde çizilir (ornek-yakin.js; kasabada ~430 bin üçgen →
  // ~100 bin). Mesafe nesne boyuna göre (yarıçap × 250, 250–1500 m; ağaç ~1 km): kesilen örnek ekranda birkaç noktadan küçük. Lamba başı
  // direğiyle aynı mesafede (aynı konum listesi). Elektrik direkleri 250 m içinde tam, ötesinde izolatörsüz sade (hiç kaybolmaz).
  // Işık havuzu lamba konumlarını yukarıda (süzgeçten önce) okudu. ?yakin=0 kapatır, ?yakin=1 bilgisayarda açar.
  let ornekYakin = null;
  if (P.has('yakin') ? P.get('yakin') !== '0' : MOBIL) {
    const imler = [];
    d.gruplar.sokak?.traverse((o) => { if (o.isInstancedMesh) imler.push(o); });
    const R = (o) => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return Math.min(1500, Math.max(250, o.geometry.boundingSphere.radius * 250)); };
    const direk = imler.find((o) => o.name === 'direkler');
    const girdi = imler.map((o) => ({ im: o, R: o.name === 'lamba_basi' && direk ? R(direk) : R(o) }));
    const ed = sahne.getObjectByName('elektrik_direkleri');
    if (ed) girdi.push({ im: ed, R: 250, sade: ed.userData.sadeGeo });
    ornekYakin = ornekYakinKur(girdi);
    window.__ornekYakin = ornekYakin; // deneme
  }
  // Telefon: kasaba arazisi (16 m, ~431 bin üçgen) ve kaba arazi (200 m, ~268 bin) 256 m / 3,2 km'lik karelere bölünür; her kare
  // uzaklığına göre seyreltilir, seyreltmenin yarattığı yükseklik farkı ekranda en çok ~1 piksel (arazi-lod.js). Kameranın 300 m
  // yakını hep tam ayrıntı; tek çizim çağrısı kalır. Kasabada ~700 bin → ~245 bin üçgen. ?arazilod=0 kapatır, =1 bilgisayarda açar.
  const araziLod = (P.has('arazilod') ? P.get('arazilod') !== '0' : MOBIL) ? [
    araziLodKur(d.gruplar.arazi[0], { nx: meta.yakin.nx, nz: meta.yakin.nz, kare: 16 }),
    araziLodKur(d.gruplar.arazi[1], { nx: meta.uzak.nx, nz: meta.uzak.nz, kare: 16, etek: true }),
  ].filter(Boolean) : [];
  window.__araziLod = araziLod; // deneme

  // ---- Kurye işleri, meslek görevleri ve oyun arayüzü ----
  const isler = new IsYoneticisi(d, { yollar: [...sehir.yollar, ...(sehir.altYollar ?? [])] });
  let yerHazir = false; // kaldığı yere konmadan önce yer yazılmaz (kaldigiYer sürerken kayıt bozulmasın)
  const oyunUi = oyunUiKur(ctx, {
    uygula: baslangicUygula, gecisPerdesi: ilceGecisPerdesi,
    yerAl: () => { if (!yerHazir || pasaj.icerde || zindan?.icerde || ctx.boks?.icerde) return null; const k = ctx.kip.konum(); return { kip: ctx.kip.aktifAd, x: k.x, z: k.z, yon: k.yon ?? 0, araba: { x: surus.x, z: surus.z, yon: surus.yon }, yakit: ctx.otobus?.kendiYakit?.() ?? surus.yakit }; }, // Devam et buradan sürer; firma otobüsünün deposu yazılmaz
    isler, stiller: STILLER, aktifStil: STIL, zaman, mevsim: MEVSIM, hava: HAVA, kalite: KALITE, meta, ses, kayit, yollar: sehir.yollar,
    onBasla: (secim) => { baslangicUygula(secim); ses.baslat(); AYAR.arkaBekle = performance.now() + 1500; if (secim?.av) avaCikKontrollu(); const hikayede = ctx.hikaye?.basla?.(secim); if (secim?.ilkGiris && !hikayede) ilkIsYonlendir(); const surdur = () => { yerHazir = true; return ilYolculukSurdur(ctx, { bildir: (y) => oyunUi.bildir(y) }); }; if (ILCE_GECIS?.tur === 'yol') ilceVarisHazirla().finally(surdur).finally(derlemeBitir); else if (secim?.yer) kaldigiYer(secim.yer).finally(surdur).finally(derlemeBitir); else { surdur(); derlemeBitir(); } }, // Başla'dan sonraki 1,5 sn arka plan işleri bekler (geçiş akıcı); menüde "Ava çık" seçildiyse av sahası
  });
  const gorevler = gorevYoneticisiKur(ctx, {
    isler, zaman,
    tamamlananlar: kayit.gorevler,
    onOdul: (tl) => { isler.para += tl; oyunUi.kaydet(); },
    onBasarim: (id) => oyunUi.basarimAc(id),
    bildir: oyunUi.bildir,
    bolgeHazirla,
    balonHazirla: () => {
      if (!balonKip) { balonKip = balonKipiKur(ctx); ctx.kip.kaydet('balon', balonKip); }
      return balonKip;
    },
  });
  oyunUi.baglaGorevler(gorevler);
  window.__ctx = ctx; // deneme (ekran-dene.mjs)
  ctx.oyunUi = { duraklat: () => oyunUi.duraklat?.(), bildir: (y) => oyunUi.bildir(y), paraEkle: (tl, acik) => { isler.para += tl; oyunUi.kaydet(); oyunUi.bildir(`${acik} (+${tl} ₺)`); } }; // agridagi: at yarışı ve katır ikmali (binek.js) ödülü ve iletisi buradan gider
  ctx.gorevler = gorevler; // iş noktaları çay servisini buradan başlatır
  ctx.etkinRota = () => oyunUi.etkinRota?.() ?? null; // büyük harita: etkin iş rotası
  ctx.ipucu = ipucuKur(ctx, { bildir: (y) => oyunUi.bildir(y), telAcik: () => oyunUi.telAcik, hikayedeTemel: true });
  window.__isNoktalari = ctx.isNoktalari; // deneme (araclar/is-noktasi-dene.mjs)
  // ---- 4x4 arazi aracı (kipler/arazi.js): başlangıç arabasının arkasında park, F ile bin; gece farları 4x4'e taşınır;
  //      kasaba arabasıyla çarpışma (iki araç birbirinin içinden geçmez). Işınlanma: ctx.arazi.konumla(x, z, yon) + kip.gec('arazi')
  // Garajda 4x4 seçilince renk ve plaka burada saklanır (kasaba arabasının kaydı ayrı: son seçilen otomobil açılışta ona döner)
  const KESIF_ANAHTAR = 'agrida_kesif_v1', SEHIR_ANAHTAR = 'agrida_sehir_araci_v1';
  const yerelOku = (k) => { try { const v = JSON.parse(localStorage.getItem(k) ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
  const yerelYaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  {
    const kk = yerelOku(KESIF_ANAHTAR);
    const araziKip = araziKipiKur(ctx, { bildir: oyunUi.bildir, renk: kk?.renk, plaka: kk?.plaka });
    araziKip.farlariAl(farIsiklari);
    ctx.kip.kaydet('arazi', araziKip);
    ctx.arazi = araziKip;
    window.__arazi = araziKip; // deneme betikleri (araclar/arazi-dene.mjs)
    const kipGuncelle = ctx.kip.guncelle.bind(ctx.kip);
    ctx.kip.guncelle = (dt) => { kipGuncelle(dt); if (ctx.kip.aktifAd === 'arac' || ctx.kip.aktifAd === 'arazi') araziKip.engelCoz(surus); };
  }
  // ---- Garaj (Gemini: garaj.js, araclar-modeller.js): araç seçimi (K ya da sağ üstteki düğme). Seçilen aracın modeli kasaba
  //      arabasının yerine geçer (aynı araba nesnesi: farlar, kipler, çarpışma bozulmaz); sürüş ayarları surus.oz'a işlenir.
  let garaj = null;
  // ---- Ekonomi (ekonomi.js): para (isler.para), araç sahipliği ve fiyatlar; garaj, taksi ve taşıma kullanır ----
  ctx.ekonomi = ekonomiKur({ isler, kaydet: () => oyunUi.kaydet(), bildir: (y) => oyunUi.bildir(y, true), mevcutTur: garajKayitOku()?.tur });
  // GEÇİCİ DENEME PARASI (2026-12-20, kullanıcı istedi; sonra kaldırılacak: bellek notu "gecici-deneme-parasi").
  // Yalnız bu bilgisayarda ve ev ağında (localhost, 192.168.*, 10.*, 172.16–31.*): her açılışta bakiye 1.000.000 ₺'ye tamamlanır
  // (kazanç türü 'deneme'; kaldırırken kayıttan bu kadar düşülebilir). ?denemeparasiz ile kapalı açılır (denemeler 0 ₺ ister).
  {
    const h = location.hostname, yerel = h === 'localhost' || h === '127.0.0.1' || /^(192\.168|10)\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
    const DENEME_PARA = 1_000_000, eksik = DENEME_PARA - ctx.ekonomi.para();
    if (yerel && !P.has('denemeparasiz') && !navigator.webdriver && eksik > 0) ctx.ekonomi.kazan(eksik, 'deneme');
  }
  {
    const farHedef = new Set(farIsiklari.map((f) => f.target));
    const aracUygula = (tur, renk, plaka, ek = {}) => {
      let m; const eskiModel = araba.model;
      try { m = aracKaydet(aracModeliOlustur(tur, { mobil: MOBIL, renk, romork: !!ek.romork })); } catch (h) { console.warn('araç kurulamadı', tur, h); return false; }
      for (const c of [...araba.grup.children]) if (!c.isLight && !farHedef.has(c)) araba.grup.remove(c); // eski görünüş (farlar kalır)
      araba.grup.add(m.grup); delete araba.grup.userData._yayaKutu; // yürüyenin çarptığı kutu yeni araca göre yeniden ölçülsün (arac-engel.js)
      araba.tekerler.length = 0; araba.tekerler.push(...(m.tekerler ?? []));
      araba.onlar.length = 0; araba.onlar.push(...(m.onlar ?? []));
      araba.renkAyarla = m.renkAyarla?.bind(m) ?? (() => {}); araba.plakaAyarla = m.plakaAyarla?.bind(m) ?? (() => {});
      if (renk) araba.renkAyarla(renk);
      if (plaka) araba.plakaAyarla(plaka);
      const a = m.surusAyar ?? {}, aks = a.aks ?? 2.6, olcek = (a.ivme ?? 8.6) / 8.6;
      araba.tekerYaricap = a.tekerYaricap ?? 0.34; araba.tur = tur;
      Object.assign(surus.oz, { torkTaban: 5.4 * olcek, torkEk: 4.0 * olcek }, surusAyarindan(a, tur), a.oz); // a.oz: kamyon ve otobüsün kendi tutunma ve yatış değerleri; güç, ilk ivme, fren, tutunma, ağırlık (surus.js)
      araba.model = m; // kabin kamerası, direksiyon, ibreler, lambalar (araclar-modeller.js arayüzü)
      ctx.isiklar?.aracDegisti(); // farlar yeni aracın far noktalarına (arac-isiklari.js)
      aracBirak(eskiModel, { sahne, renderer }); // eski aracın ekran kartı belleği geri verilir; ortak olanlar kalır (arac-birak.js)
      return true;
    };
    // garajda seçilen araç oyuncunun yanına gelir ve sürülür: köyde 4x4'teyken (4x4 olduğu yerde park kalır) ya da yürürken.
    // Zaten araçtaysa yerinde değişir; minibüs, at, balon, şantiye gibi işlerde araç kasabadaki yerinde değişir.
    const icMekanda = () => !!(pasaj.icerde || zindan?.icerde || ctx.boks?.icerde); // çarşı içi, zindan, boks salonu: araç içeri gelmesin, park yerinde değişsin
    const aracYanaGetir = () => {
      const kip = ctx.kip.aktifAd;
      if ((kip !== 'arazi' && kip !== 'yaya') || icMekanda()) return;
      const k = ctx.kip.konum(), yon = k.yon ?? 0, fx = Math.sin(yon), fz = Math.cos(yon), sx = -fz, sz = fx; // sağ yön
      const uB = surus.oz.burun > 3 ? surus.oz.burun + 0.3 : 2.3, uE = surus.oz.burun > 3 ? surus.oz.yariEn + 0.15 : 1.0, uz = uB > 3; // kamyon ve otobüs uzun: boyu boş yer aranır
      const bos = (x, z) => [[uB, uE], [uB, -uE], [-uB, uE], [-uB, -uE], [0, 0], ...(uz ? [[uB / 2, uE], [uB / 2, -uE], [-uB / 2, uE], [-uB / 2, -uE]] : [])].every(([u, w]) => {
        const px = x + fx * u + sx * w, pz = z + fz * u + sz * w;
        return !d.dizin.icinde(px, pz) && !zemin.engelMi?.(px, pz);
      });
      const adaylar = kip === 'arazi' ? [[0, 3.6], [0, -3.6], [-7, 0], [7, 0], [-7, 3.6]] : [[0, 2.6], [0, -2.6], [3.5, 0], [-4, 0], [0, 4.5]];
      if (uz) adaylar.push([0, 6], [0, -6], [10, 3], [-10, 3], [10, -3], [-10, -3], [16, 4], [-16, 4], [0, 10], [0, -10]);
      let yer = null;
      for (const [u, w] of adaylar) { const x = k.x + fx * u + sx * w, z = k.z + fz * u + sz * w; if (bos(x, z)) { yer = [x, z]; break; } }
      if (!yer) { const [u, w] = adaylar[0]; yer = [k.x + fx * u + sx * w, k.z + fz * u + sz * w]; }
      Object.assign(surus, { x: yer[0], z: yer[1], yon, hiz: 0, yanalHiz: 0, dir: 0 });
      surus.y = zemin.yuzeyY(surus.x, surus.z);
      araba.grup.position.set(surus.x, surus.y, surus.z);
      araba.grup.rotation.set(0, surus.yon, 0);
      ctx.kip.gec('arac');
    };
    // garajda 4x4 seçilince: 4x4 oyuncunun (ya da kasaba arabasının) yanına gelir ve binilir; kasaba arabası olduğu yerde park kalır.
    // Minibüs, at, balon, şantiye gibi işlerdeyken yalnız rengi/plakası değişir (4x4 park yerinde bekler).
    const araziYanaGetir = () => {
      const kip = ctx.kip.aktifAd;
      if (kip === 'arazi' || !ctx.arazi) return true;
      if ((kip !== 'arac' && kip !== 'yaya') || icMekanda()) return false;
      const k = ctx.kip.konum(), yon = k.yon ?? 0, fx = Math.sin(yon), fz = Math.cos(yon), sx = -fz, sz = fx; // sağ yön
      const bos = (x, z) => [[2.5, 1.1], [2.5, -1.1], [-2.5, 1.1], [-2.5, -1.1], [0, 1.1], [0, -1.1], [0, 0]].every(([u, w]) => {
        const px = x + fx * u + sx * w, pz = z + fz * u + sz * w;
        return !d.dizin.icinde(px, pz) && !zemin.engelMi?.(px, pz);
      });
      const adaylar = kip === 'arac' ? [[0, 3.4], [0, -3.4], [-7.5, 0], [7.5, 0], [-7.5, 3.4]] : [[0, 2.8], [0, -2.8], [3.8, 0], [-4.8, 0], [0, 5]];
      let yer = null;
      for (const [u, w] of adaylar) { const x = k.x + fx * u + sx * w, z = k.z + fz * u + sz * w; if (bos(x, z)) { yer = [x, z]; break; } }
      if (!yer) { const [u, w] = adaylar[0]; yer = [k.x + fx * u + sx * w, k.z + fz * u + sz * w]; }
      if (kip === 'arac') Object.assign(surus, { hiz: 0, yanalHiz: 0, kayma: 0, yawHiz: 0 }); // kasaba arabası olduğu yerde kalır
      ctx.kip.gec('arazi', { x: yer[0], z: yer[1], yon });
      return true;
    };
    const kayitli = garajKayitOku();
    // 4x4 son seçimse kasaba arabası, son seçilen otomobil olur (ayrı kayıt); yoksa sedan
    const sehirKayit = kayitli?.tur === 'kesif' ? (yerelOku(SEHIR_ANAHTAR) ?? { tur: 'sedan' }) : kayitli;
    const ilkTur = sehirKayit?.tur !== 'kesif' && ctx.ekonomi.sahipMi(sehirKayit?.tur) ? sehirKayit.tur : 'sedan'; // sahip olunmayan araçla açılmaz
    aracUygula(ilkTur ?? 'sedan', sehirKayit?.renk, sehirKayit?.plaka); // garajda seçim yoksa varsayılan: iç mekânlı sedan (garajKayitOku)
    if (kayitli?.tur === 'kesif' && ctx.arazi && ctx.ekonomi.sahipMi('kesif')) ctx.kip.gec('arazi'); // son seçilen 4x4: oyun onun içinde açılır (başlangıç arabasının arkasındaki park yeri)
    garaj = garajKur(ctx, {
      // sahip olunmayan araç: seçilince satın alınır (bakiye yetmezse seçilmez; garajın kendi "Satın al" düğmesi de ctx.ekonomi'yi kullanır)
      sec: (tur, renk, plaka, ek) => {
        if (!ctx.ekonomi.sahipMi(tur) && !ctx.ekonomi.satinAl(tur)) return;
        if (tur === 'kesif') {
          const m = ctx.arazi?.model;
          if (!m) return;
          if (renk) m.renkAyarla?.(renk);
          if (plaka) m.plakaAyarla?.(plaka);
          yerelYaz(KESIF_ANAHTAR, { renk, plaka });
          oyunUi.bildir(araziYanaGetir() ? 'Garaj: Keşif 4x4 yanında, sürüyorsun' : 'Garaj: Keşif 4x4 seçildi (işin bitince 4x4 park yerinde)');
          return;
        }
        if (!aracUygula(tur, renk, plaka, ek)) return;
        yerelYaz(SEHIR_ANAHTAR, { tur, renk, plaka });
        oyunUi.bildir(`Garaj: ${aracBilgiAl(tur)?.ad ?? tur} seçildi`);
        aracYanaGetir();
      },
      onKapat: () => {},
    });
    const dugmeler = $('sagDugmeler');
    if (dugmeler) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'garajBtn'; b.innerHTML = 'Garaj <kbd>K</kbd>';
      b.style.flexBasis = '100%';
      dugmeler.style.flexWrap = 'wrap';
      b.addEventListener('click', () => { if (harita.acikMi()) harita.kapat(); garaj.acikMi() ? garaj.kapat() : garaj.ac(); });
      dugmeler.appendChild(b);
      const av = document.createElement('button'); av.type = 'button'; av.id = 'avBtn'; av.textContent = 'Ava çık'; av.style.flexBasis = '100%';
      av.addEventListener('click', () => { if (harita.acikMi()) harita.kapat(); if (garaj.acikMi()) garaj.kapat(); oyunUi.avAc(); }); // av paneli duraklatma ekranında açılır (oyun-ui.js avCiz)
      dugmeler.appendChild(av);
      // hava düğmesi: Oto (mevsime göre kendiliğinden) → Açık → Bulutlu → Yağmur → Kar → Sis
      const HAVA_SIRA = [['oto', 'Oto'], ['acik', 'Açık'], ['bulutlu', 'Bulutlu'], ['yagmur', 'Yağmur'], ['kar', 'Kar'], ['sis', 'Sis']];
      let havaI = 0;
      const hb = document.createElement('button'); hb.type = 'button'; hb.id = 'havaBtn'; hb.style.flexBasis = '100%'; hb.textContent = 'Hava: Oto';
      const havaUygula = (bildirsin) => {
        if (!ctx.hava) return;
        const [tur, ad] = HAVA_SIRA[havaI];
        if (tur === 'oto') ctx.hava.otomatikAyarla(true); else ctx.hava.ayarla(tur, { otomatik: false, aninda: true }); // düğmeyle seçilen hava hemen gelir (kendiliğinden geçişler yumuşak)
        hb.textContent = 'Hava: ' + ad; if (bildirsin) oyunUi.bildir(`Hava: ${ad}${tur === 'oto' ? ' (mevsime göre)' : ''}`);
        try { localStorage.setItem('agrida_hava_v1', tur); } catch {}
      };
      hb.addEventListener('click', () => { havaI = (havaI + 1) % HAVA_SIRA.length; havaUygula(true); });
      { // kayıtlı seçim (yoksa Oto: mevsim gerçek tarihten); adres satırında ?hava= / ?mevsim= varsa o geçer
        let k = null; try { k = localStorage.getItem('agrida_hava_v1'); } catch {}
        const i = HAVA_SIRA.findIndex(([t]) => t === k);
        if (i > 0 && !P.has('hava') && !P.has('mevsim')) { havaI = i; havaUygula(false); }
      }
      dugmeler.appendChild(hb);
    }
    ctx.garaj = garaj;
    // oto galeri ve taksi durağı (Gemini: galeri.js): F · Galeriye gir → garaj satın alma kipinde; 600 m dışında gizli
    try { ctx.galeri = galeriKur(ctx, { sahne, zemin, dizin: d.dizin, mobil: MOBIL, garaj }); } catch (h) { console.warn('galeri kurulamadı', h); }
    // Av Bayii (av-bayii.js): kasabada torbadaki avı sat (Rıfkı Başkaya Cd.); açılıştan 3 sn sonra yüklenir
    if (DOGU) setTimeout(() => import('./av-bayii.js').then(({ avBayiKur }) => { ctx.avBayi = avBayiKur(ctx, { sahne, zemin, mobil: MOBIL, bildir: (y) => oyunUi.bildir(y, true) }); }).catch((h) => console.warn('av bayii kurulamadı', h)), 3000);
    // köyde traktörle tarla (Gemini: tarla.js, tarim-aletleri.js): uydu örtüsünün ekili alanlarından parseller; F alet tak, V indir/kaldır
    try { ctx.tarla = tarlaKur(ctx, { mobil: MOBIL, sahne, bildir: (y) => oyunUi.bildir(y), paraEkle: (tl) => { isler.para += tl; } }); window.__tarla = ctx.tarla; } catch (h) { console.warn('tarla kurulamadı', h); }
    window.__garaj = { garaj, aracUygula }; // deneme
    window.__surus = surus; window.__araba = araba; // deneme (araclar/surus-dene.mjs)
  }
  // ---- Köy şoförlüğü (sofor.js): kasabadaki minibüs durağından köylere yolcu; kip 'minibus'. Rota mini haritada (etkinRota) ----
  {
    const sofor = soforKur(ctx, { sehir, yerler, bildir: oyunUi.bildir, paraEkle: (tl) => { isler.para += tl; } });
    if (sofor) {
      ctx.sofor = sofor;
      window.__sofor = sofor; // deneme betikleri (araclar/sofor-dene.mjs)
      const eskiRota = oyunUi.etkinRota;
      oyunUi.etkinRota = () => sofor.rota() ?? eskiRota();
      const kipGuncelleS = ctx.kip.guncelle.bind(ctx.kip);
      ctx.kip.guncelle = (dt) => { kipGuncelleS(dt); sofor.guncelle(dt); };
    }
  }
  // ---- Meslekler: taksicilik (taksi.js; garajdaki taksiyle) ve ürün taşıma (tasima.js; kamyonet/panelvan); rota mini haritada ----
  {
    const taksi = taksiKur(ctx, { sehir, yerler, bildir: (y) => oyunUi.bildir(y) });
    const tasima = tasimaKur(ctx, { yerler, bildir: (y) => oyunUi.bildir(y) });
    ctx.taksi = taksi; ctx.tasima = tasima;
    window.__meslek = { ekonomi: ctx.ekonomi, taksi, tasima };
    // ---- kasabada dört iş noktası: taksi durağı, çay ocağı, minibüs garajı, hal (bina ve yol dışında boş nokta; tahtalar hemen kurulur) ----
    {
      const IN = ctx.isNoktalari, boz = { dizin: d.dizin, zemin };
      const kas = (id, ad, alt, yer, isler, yonHedef) => {
        const p = yer.kesin ? yer : bosNokta(yer.x, yer.z, { ...boz, uzak: yer.uzak ?? 5, enCok: yer.enCok ?? 40, yolaYakin: yer.yolaYakin ?? 0 });
        IN.ekle({ id: 'kasaba:' + id, tur: 'kasaba', ad, alt, x: p.x, z: p.z, yon: yer.kesin ? yer.yon : Math.atan2((yonHedef?.x ?? yer.x) - p.x, (yonHedef?.z ?? yer.z) - p.z), isler });
        IN.yapiKur('kasaba:' + id);
      };
      kas('taksi', 'Taksi durağı', 'Kasaba · taksi işi', TAKSI_DURAGI, ['taksi'], TAKSI_DURAGI);
      if (DOGU) kas('cay', 'Çay ocağı', 'Iğdır yolu · çay servisi', CAY_ISTAHTASI, ['cay']); else kas('cay', 'Çay ocağı', 'Çarşı · çay servisi', { ...ilceYer('cay'), uzak: 8 }, ['cay'], ilceYer('cay'));
      const md = ctx.sofor?.durak?.(); if (md) kas('minibus', 'Minibüs garajı', 'Kasaba · yolcu seferi', { ...md, uzak: 11 }, ['yolcu'], md);
      const HAL = ilceYer('hal') ?? { x: -3950, z: -2880 }, KURTARMA = ilceYer('kurtarma') ?? { x: -5785, z: -3694 }, ALT = ilceYer('isAltYazi') ?? {};
      kas('hal', 'Hal', ALT.hal ?? 'Çarşı · ürün taşıma', { x: HAL.x, z: HAL.z, uzak: 12 }, ['tasima'], HAL);
      kas('kis', 'Kış deposu', ALT.kis ?? 'Çarşı · kış erzağı (4x4, yalnız kışın)', { x: HAL.x, z: HAL.z, uzak: 24, enCok: 90, yolaYakin: 7 }, ['kis'], HAL); // erzak.js: 4x4 tahtanın yanında durabilsin diye yola en çok 7 m
      kas('kurtarma', 'Oto kurtarma', ALT.kurtarma ?? 'Batı çıkışı · araç kurtarma (4x4 + vinç)', { x: KURTARMA.x, z: KURTARMA.z, uzak: 14, enCok: 90, yolaYakin: 7 }, ['cekme'], KURTARMA); // kurtarma.js: benzinliğin yanı
    } // deneme (araclar/meslek-dene.mjs)
    // kış erzağı (erzak.js, 4x4): depodan dağ köyüne erzak, odun, ilaç
    const erzak = erzakKur(ctx, { bildir: (y) => oyunUi.bildir(y) });
    ctx.erzak = erzak; erzak.depoKur();
    window.__erzak = erzak; // deneme (araclar/erzak-dene.mjs)
    // araç kurtarma (kurtarma.js, 4x4 + vinç): toprak yolda saplanan arabayı vinçle çıkar, arızalıysa Oto kurtarmaya çek
    const kurtarma = kurtarmaKur(ctx, { bildir: (y) => oyunUi.bildir(y) });
    ctx.kurtarma = kurtarma;
    window.__kurtarma = kurtarma; // deneme (araclar/kurtarma-dene.mjs)
    const eskiRotaM = oyunUi.etkinRota;
    oyunUi.etkinRota = () => taksi.rota() ?? tasima.rota() ?? erzak.rota() ?? kurtarma.rota() ?? eskiRotaM();
    const kipGuncelleM = ctx.kip.guncelle.bind(ctx.kip);
    ctx.kip.guncelle = (dt) => { kipGuncelleM(dt); taksi.guncelle(dt); tasima.guncelle(dt); erzak.guncelle(dt); kurtarma.guncelle(dt); };
  }
  try { surusEkranKur(ctx, { isler, gorevler: () => gorevler, oyunUi, sehirHedef: hedef, akaryakit: AKARYAKIT_YER }); } catch (h) { console.warn('sürüş ekranı kurulamadı', h); } // ctx.surusEkran
  try { hikayeKur(ctx, { mobil: MOBIL, bildir: (y) => oyunUi.bildir(y), isinlan: isinlanHemen }); } catch (h) { console.warn('hikâye kurulamadı', h); } // ctx.hikaye (deneme tarayıcısında yalnız ?hikaye ile; yoksa hiçbir şey kurulmaz)
  // ---- Otobüs seferi (otobus-sefer.js): ilçeler arası yolcu; kip 'arac', araç 'otobus' ----
  try {
    ctx.otobus = otobusSeferKur(ctx, { sehir, yerler, bildir: (y) => oyunUi.bildir(y), paraEkle: (tl) => ctx.ekonomi.kazan(tl, 'otobus'),
      seciliArac: () => { let k = garajKayitOku(); if (k?.tur === 'kesif') k = yerelOku(SEHIR_ANAHTAR); return k && ctx.ekonomi.sahipMi(k.tur) ? k : { tur: 'sedan' }; } });
    window.__otobus = ctx.otobus; // deneme (araclar/agir-oyun-dene.mjs)
    const eskiRotaO = oyunUi.etkinRota; oyunUi.etkinRota = () => ctx.otobus.rota() ?? eskiRotaO();
    const kipGuncelleO = ctx.kip.guncelle.bind(ctx.kip); ctx.kip.guncelle = (dt) => { kipGuncelleO(dt); ctx.otobus.guncelle(dt); };
  } catch (h) { console.warn('otobüs seferi kurulamadı', h); }
  // ---- Berfin: B Yüzü (berfin.js): saray yolunda müzikli yol hikâyesi, yalnız Doğubayazıt. Ayrı yüklenir: açılmazsa oyun etkilenmez ----
  if (DOGU) import('./berfin.js').then(({ berfinKur }) => {
    const b = berfinKur(ctx, { mobil: MOBIL, bildir: (y) => oyunUi.bildir(y) }); if (!b) return; ctx.berfin = b;
    const eskiRotaB = oyunUi.etkinRota; oyunUi.etkinRota = () => b.rota() ?? eskiRotaB();
    const kipGuncelleB = ctx.kip.guncelle.bind(ctx.kip); ctx.kip.guncelle = (dt) => { kipGuncelleB(dt); b.guncelle(dt); };
  }).catch((h) => console.warn('Berfin hikâyesi kurulamadı', h));
  console.timeEnd('arayuz');
  acilisIsaret('arayuz');

  // ---- Tarihi yer bilgi kartları (yaya kipinde F · Bilgi) ----
  const bilgiKart = $('bilgiKart');
  let acikBilgiId = null, bilgiYer = null; // bilgiYer: kart nerede açıldı (oyuncu uzaklaşınca kapanır)
  const bilgiKapat = () => { acikBilgiId = null; bilgiKart.style.display = 'none'; };
  const bilgiAc = (id, b) => {
    if (acikBilgiId === id) { bilgiKapat(); return; }
    acikBilgiId = id; { const k = ctx.kip.konum(); bilgiYer = [k.x, k.z]; }
    $('bilgiBaslik').textContent = b.baslik;
    $('bilgiMetin').textContent = b.metin;
    $('bilgiKaynak').textContent = b.kaynak ?? '';
    const link = $('bilgiAdres');
    if (b.adres) { link.href = b.adres; link.style.display = 'inline'; }
    else { link.style.display = 'none'; }
    bilgiKart.style.display = 'block';
    gorevler.bilgiOkundu(id);
  };
  ctx.tendurekUi = { bildir: (y) => oyunUi.bildir(y), basarimAc: (id) => oyunUi.basarimAc(id), bilgiAc: (id) => { if (bilgiler?.[id]) bilgiAc(id, bilgiler[id]); }, kurye: () => !!isler.etkin }; // Tendürek görevi (tendurek-gorev.js)
  if (bilgiler && Array.isArray(yerler)) {
    const yerHarita = new Map(yerler.map((y) => [y.id, y]));
    const yaricaplar = { r1382693: 24, w304043708: 24, w361317175: 26, n1502162942: 38, n12862758801: 20, w95822701: 48 };
    for (const [id, b] of Object.entries(bilgiler)) {
      const y = yerHarita.get(id);
      if (!y) continue;
      if (id === 'r1382693') {
        // Saray için hem doğu giriş / bilgi tabelası yanında hem avlularda tetiklensin
        for (const [idx, [px, pz, r]] of [[1, [56, 42, 18]], [2, [4, 20, 26]]]) {
          etkilesim.ekle({
            id: `bilgi-${id}-${idx}`, x: px, z: pz, r,
            yazi: `F · Bilgi: ${b.baslik}`,
            kosul: (c) => c.kip.aktifAd === 'yaya',
            eylem: () => bilgiAc(id, b),
          });
        }
      } else {
        etkilesim.ekle({
          id: `bilgi-${id}`, x: y.x, z: y.z, r: yaricaplar[id] ?? 20,
          yazi: `F · Bilgi: ${b.baslik}`,
          kosul: (c) => c.kip.aktifAd === 'yaya',
          eylem: () => bilgiAc(id, b),
        });
      }
    }
    // Meteor Çukuru ve Durupınar bilgi kartları
    for (const [id, p, r] of [['meteor', DOGAL_NOKTALAR.meteor, 42], ['nuh', DOGAL_NOKTALAR.nuh, 105]]) {
      const b = bilgiler[id];
      if (!b) continue;
      etkilesim.ekle({
        id: `bilgi-${id}`, x: p.x, z: p.z, r,
        yazi: `F · Bilgi: ${b.baslik}`,
        kosul: (c) => c.kip.aktifAd === 'yaya',
        eylem: () => bilgiAc(id, b),
      });
    }
  }

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    kamera.aspect = innerWidth / innerHeight;
    kamera.updateProjectionMatrix();
    o.boyut?.(innerWidth, innerHeight);
  });

  // ---- küçük harita ve bulunulan mahallenin adı: harita-tema.js (ilk kareden sonra kurulur, açılış donmaz) ----
  let miniHarita = null, yerAdi = null;
  const miniHaritaHazirla = () => { miniHarita = miniHaritaKur(ctx, { canvas: $('harita'), sehir, mobil: MOBIL, yerler }); yerAdi = ctx.yerAdi = yerAdiKur(ctx, { sehir }); window.__yerAdi = yerAdi; };

  // ertelenen uzak bina parçaları: ilk kareden sonra her adımda birkaç ms (kameraya en yakından), kare hızını bozmadan
  // Telefonda bütün bina parçaları kurulunca uzak binalar 1 km'lik kümelerde tek çizime toplanır (sahne.js binaKumesiOlustur;
  // ~100 bina çizimi → ~30). Her adımda en çok ~8 ms, kare hızını bozmadan. ?kume=0 kapatır, ?kume=1 bilgisayarda açar.
  const KUME = P.has('kume') ? P.get('kume') !== '0' : MOBIL;
  const binaKumele = () => {
    if (!KUME) return;
    const gruplar = binaKumeGrupla(d.gruplar.bina ?? []);
    const adim = () => {
      const t0 = performance.now();
      while (gruplar.length && performance.now() - t0 < 8) { const k = binaKumesiOlustur(gruplar.pop()); sahne.add(k); dondur(k); }
      if (gruplar.length) setTimeout(adim, 50); else console.info('bina kümeleri tamam');
    };
    adim();
  };
  const binaDevam = () => {
    if (performance.now() < (AYAR.arkaBekle ?? 0)) { setTimeout(binaDevam, 100); return; } // Başla geçişi
    if (!d.binaSonraki) { binaKumele(); return; }
    const t0 = performance.now(); let m;
    while (performance.now() - t0 < (MOBIL ? 10 : 14) && (m = d.binaSonraki(kamera.position.x, kamera.position.z))) { sahne.add(m); dondur(m); d.gruplar.bina?.push(m); }
    if (d.binaKalan() > 0) setTimeout(binaDevam, MOBIL ? 60 : 30);
    else { console.info('ertelenen binalar tamam'); binaKumele(); }
  };
  // ---- Menüden sonraki kurulum işleri: sırayla, aralarında en az bir çizilmiş kare ve ~150 ms ----
  // Eskiden sabit zamanlayıcılarla (60, 180, 420, 700, 1500, 2000 ms) başlıyordu; telefonda her biri yüzlerce ms sürdüğünden
  // üst üste biniyordu (trafik + kır trafiği + gündelik hayat tek görevdeydi). Her işin sahneye eklediği nesnelerin
  // gölgelendiricileri hemen arka planda derlenmeye başlar (ilk çizimde tek tek, sırayla beklenmesin). Süreler telefon
  // günlüğüne 'acilisSonrasi' olayıyla gider (menüden 25 sn sonra).
  const SONRA = { isler: {}, uzunKare: 0, enUzunMs: 0 }, sonraKuyruk = [];
  let sonraSon = 0, sonraCalisiyor = false;
  const sonra = (ad, fn) => sonraKuyruk.push({ ad, fn });
  // nesneyi (gerekirse sahneden alıp) arka planda derler, derlenince ekler; derleme 4 sn'de bitmezse yine ekler
  const derle = (o) => { // şimdiki ışık durumu (söz bunu bekler) + far açık/kapalı öbür durum (arka planda)
    if (!renderer.compileAsync) return Promise.resolve();
    tersIsikDerle(o);
    return renderer.compileAsync(o, kamera, sahne).catch(() => {});
  };
  const sahneyeDerleyerekEkle = (c, sahnedenAl = false) => {
    if (sahnedenAl) sahne.remove(c);
    let eklendi = false;
    const ekle = () => { if (!eklendi && !c.parent) sahne.add(c); eklendi = true; };
    derle(c).then(ekle); setTimeout(ekle, onDerle ? 30000 : 4000); // parçalı derleme gerçekten bitince ekler
  };
  const sonraAdim = () => { // ana döngü her kareden sonra çağırır. Menüdeyken 60 ms arayla (iş menüdeyken bitsin), oyunda 250 ms;
    // Başla'dan sonraki 1,5 sn hiç (AYAR.arkaBekle: bina ayrıntısı, ertelenen binalar ve köy kurulumu da bekler)
    const simdi = performance.now();
    if (!sonraKuyruk.length || sonraCalisiyor || simdi < (AYAR.arkaBekle ?? 0) || simdi - sonraSon < (AYAR.arkaBekle ? 250 : 60)) return; // arkaBekle yoksa henüz menüde
    const is = sonraKuyruk.shift();
    sonraCalisiyor = true;
    setTimeout(() => {
      const once = new Set(sahne.children), t0 = performance.now();
      try { is.fn(); } catch (h) { console.warn('açılış işi', is.ad, h); }
      SONRA.isler[is.ad] = (SONRA.isler[is.ad] ?? 0) + Math.round(performance.now() - t0);
      // yeni nesneler gölgelendiricileri derlenene dek sahneye konmaz (telefon arka planda derler: ilk çizimde derleme beklenmez)
      for (const c of sahne.children) if (!once.has(c)) sahneyeDerleyerekEkle(c, true);
      sonraSon = performance.now(); sonraCalisiyor = false;
    }, 0);
  };
  // İlk kareden sonra kademeli olarak mini haritayı, tabelaları ve şehir canlılığını kur (açılış donmaz)
  sonra('harita', () => {
    miniHaritaHazirla();
    if (d.tabelalar?.length) { const tg = tabelaGrupKur(d.tabelalar, maxAniso); sahne.add(tg); dondur(tg); }
  });
  sonra('farDerleme', () => tersIsikDerle(sahne)); // far açık/kapalı öbür ışık durumunun türevleri, menüdeyken arka planda
  // ses bağlamı menüdeyken kurulur (askıda başlar); Başla dokunuşunda yalnız sürdürülür (iOS'ta dokunuşla açılır). Eskiden
  // kurulum dokunuşun içindeydi: telefonda Başla'da ~0,15 sn takılma.
  sonra('ses', () => ses.baslat());
  sonra('trafik', () => {
    trafik = trafikKur(sahne, isler.ag, zemin, { adet: MOBIL ? 8 : KALITE === 'dusuk' ? 14 : 22, darbeCb: (s) => { isler.darbe(s); kivilcim?.aracDarbe(s); }, geceAl: () => zaman?.gece ?? 0, kademeli: MOBIL, derle }); ctx.trafik = trafik;
    if (kalabalikOran < 1) trafik.sinirla(kalabalikOran);
    const aracHazirla = () => { if (trafik?.hazirla?.()) sonra('trafikArac', aracHazirla); }; // telefonda kalan araç modelleri birer birer
    if (MOBIL) sonra('trafikArac', aracHazirla);
  });
  // çarpışma kıvılcımları (kivilcim.js): duvara, engele ya da araca vurunca; duvar boyunca sürtünürken
  let kivilcim = null;
  if (d.gruplar.dag?.userData.adim) { // Ağrı Dağı donatısı: parça parça, bitince gölgelendiricileri arka planda (grup gizliyken)
    const dagAdim = () => { const adim = d.gruplar.dag.userData.adim; if (!adim || adim(8)) derle(d.gruplar.dag); else sonra('dagDonati', dagAdim); };
    sonra('dagDonati', dagAdim);
  }
  sonra('kivilcim', () => { kivilcim = kivilcimKur({ sahne, zemin, mobil: MOBIL, derle, aktif: () => ctx.kip.konum(), ses }); window.__kivilcim = kivilcim; });
  sonra('kirTrafik', () => {
    // kasaba dışı trafik (Gemini: kir-trafik.js): Gürbulak yolunda tırlar ve otobüsler, köy yollarında traktör, kamyonet, minibüs
    try { ctx.kirTrafik = kirTrafikKur(ctx, { mobil: MOBIL, sahne, zemin, darbeCb: (s) => { isler.darbe(s); kivilcim?.aracDarbe(s); }, geceAl: () => zaman?.gece ?? 0 }); window.__kirTrafik = ctx.kirTrafik; } catch (h) { console.warn('kır trafiği kurulamadı', h); }
    // ıslak yolda far ve stop yansımaları, oyuncu aracında su sisi (yol-yansima.js; kuru havada çizilmez)
    import('./yol-yansima.js').then(({ yolYansimaKur }) => { ctx.yolYansima = yolYansimaKur(ctx, { mobil: MOBIL, araclar: () => [...(trafik?.araclar ?? []), ...(ctx.kirTrafik?.araclar ?? [])] }); }).catch((h) => console.warn('yol yansıması kurulamadı', h));
  });
  sonra('hayat', () => {
    ctx.hayat = hayat = hayatKur(ctx, {
      sehir, maxAniso,
      paraHarca: (tl) => { const ode = Math.min(isler.para, tl); isler.para -= ode; return ode; },
      bildir: oyunUi.bildir,
    });
  });
  // kasabada evin çevresi (ilce-hayat.js): ot, avlu, bahçe, odun, çamaşır, park etmiş araç (?avlu=0 kapatır)
  sonra('ilceHayat', () => { if (sehir && P.get('avlu') !== '0') import('./ilce-hayat.js').then((m) => { ctx.ilceHayat = window.__ilceHayat = m.ilceHayatKur(ctx, { d, sehir, sahne, zemin, bolgeler, mobil: MOBIL, derle: sahneyeDerleyerekEkle }); }).catch((h) => console.warn('ev çevresi kurulamadı', h)); });
  sonra('yayalar', () => {
    yayalar = yayaNpcKur(sahne, sehir, zemin, bolgeler, MOBIL ? 40 : KALITE === 'dusuk' ? 56 : 96, { mobil: MOBIL, derle, dizin: d.dizin, geceAl: () => zaman?.gece ?? 0, araclar: () => trafik?.araclar ?? [] });
    window.__yayalar = yayalar; // deneme
    if (kalabalikOran < 1) yayalar.sinirla(kalabalikOran);
    import('./yaya-yumruk.js').then(({ yayaYumrukKur }) => { ctx.yayaYumruk = window.__yayaYumruk = yayaYumrukKur(yayalar, ctx); }).catch((h) => console.warn('yaya yumruğu kurulamadı', h)); // sokakta yumruk: Q ya da "Vur"
    import('./yaya-sohbet.js').then(({ yayaSohbetKur }) => yayaSohbetKur(yayalar, { ctx, zemin, dizin: d.dizin, mobil: MOBIL, saat: () => zaman?.saat ?? 12 })).catch((h) => console.warn('yaya sohbeti kurulamadı', h)); // yayalar kendi aralarında konuşur
    import('./yaya-is.js').then(({ yayaIsKur }) => { window.__yayaIs = yayaIsKur(yayalar, { dukkanlar: isler.dukkanlar, zemin, dizin: d.dizin, mobil: MOBIL, derle, hava: () => ctx.hava?.durum(), geceAl: () => zaman?.gece ?? 0 }); }).catch((h) => console.warn('çalışan yayalar kurulamadı', h)); // dükkân önünde süpüren, koli taşıyan, tezgâh düzelten, çay götüren
  });
  sonra('balon', () => {
    if (DOGU && !balonKip) {
      balonKip = balonKipiKur(ctx);
      ctx.kip.kaydet('balon', balonKip);
    }
  });
  sonra('koyler', () => { if (!FOTO && !P.has('koysuz')) koyleriYukle(); }); // ?koysuz: köyler yüklenmez (ölçüm için)
  sonra('binalar', binaDevam); // ertelenen uzak binalar (kendi zamanlayıcısıyla dilim dilim), sonra bina kümeleri

  const mc = $('harita');
  // mini harita: dokununca büyük harita; basılı tutunca araç yönü ↔ kuzey yukarı (kayıtlı)
  let miniKuzey = false; try { miniKuzey = localStorage.getItem('agrida_mini_kuzey') === '1'; } catch { /* site verisi kapalı */ }
  mc.style.cursor = 'pointer'; mc.title = 'Dokun: harita · basılı tut: kuzey yukarı / araç yönü';
  miniDokunKur(mc, {
    dokun: () => $('haritaBtn').click(),
    tut: () => { miniKuzey = !miniKuzey; try { localStorage.setItem('agrida_mini_kuzey', miniKuzey ? '1' : '0'); } catch {} oyunUi.bildir(miniKuzey ? 'Küçük harita: kuzey yukarı' : 'Küçük harita: araç yönü'); },
  });
  function haritaCiz(k) {
    if (!miniHarita) return;
    const sh = ctx.surusEkran?.hedefBilgi().hedef, isaretler = sh ? [{ x: sh.x, z: sh.z, renk: temaRenk('--hedef'), kenarda: true }] : []; // hedef kartındaki yer
    if (ctx.kip.aktifAd !== 'arac') isaretler.push({ x: surus.x, z: surus.z, renk: '#2458a6', r: 4.5 }); // yayayken arabanın yeri
    const nd = ctx.nav.durum(); if (nd && !(sh && Math.hypot(sh.x - nd.hedef.x, sh.z - nd.hedef.z) < 8)) isaretler.push({ x: nd.hedef.x, z: nd.hedef.z, renk: temaRenk('--rota'), kenarda: true }); // yol tarifi hedefi
    const bf = ctx.berfin?.isaret?.(); if (bf) isaretler.push({ x: bf.x, z: bf.z, renk: '#e2617a', r: 5 }); // yol kenarında bekleyen Berfin
    miniHarita.ciz(k, { kuzey: miniKuzey, rota: oyunUi.etkinRota(), isaretler }); // rota: etkin kurye işi (turuncu)
    yerAdi.guncelle(k);
  }

  // ---- Düşük donanım koruması: 3 sn otomatik kalite önayarı + FPS'e göre yaya/trafik azaltma ----
  // (Dinamik çözünürlük ve uyarlamalı köşe gölgesi stiller/canli.js içindedir; burada çakıştırılmaz.)
  let otoOlcumSure = 0, otoOlcumKare = 0, otoOlcumBitti = KALITE !== 'oto';
  let kalabalikOran = MOBIL ? 0.5 : KALITE === 'dusuk' ? 0.65 : 1.0, kalabalikSure = 0, kalabalikKare = 0;
  const KALABALIK_BAS = kalabalikOran;
  const kalabalikUygula = (oran) => {
    kalabalikOran = Math.max(0.25, Math.min(1.0, +oran.toFixed(2)));
    yayalar?.sinirla?.(kalabalikOran);
    trafik?.sinirla?.(kalabalikOran);
  };
  const dusukKaliteUygula = (cokYavas = false) => {
    Object.assign(gunes.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75 });
    gunes.shadow.camera.updateProjectionMatrix();
    if (cokYavas) {
      o.ciz = (s, k) => renderer.render(s, k);
      o.boyut = null;
      gunes.castShadow = false;
    }
    kalabalikUygula(cokYavas ? 0.35 : 0.6);
    sahne.getObjectByName('bitki')?.oran?.(cokYavas ? 0.45 : 0.7); // bitki alanı küçülür
    console.info(`otomatik kalite: ${cokYavas ? 'çok düşük' : 'düşük'} · kalabalık %${Math.round(kalabalikOran * 100)}`);
  };

  // ---- Fotoğraf Modu (P tuşu: HUD gizli, serbest uçan kamera, saat kaydırıcı, PNG indir) ----
  let fotoMod = false, fotoYon = 0, fotoEgim = 0;
  const fotoPos = new THREE.Vector3();
  const fotoSaatEl = $('fotoSaat');
  function fotoModAyarla(acik) {
    fotoMod = acik;
    document.documentElement.classList.toggle('foto-mod', acik);
    if (acik) {
      if (oyunUi.telAcik) oyunUi.telefonKapat();
      if (harita.acikMi()) harita.kapat();
      fotoPos.copy(kamera.position);
      const dir = new THREE.Vector3();
      kamera.getWorldDirection(dir);
      fotoYon = Math.atan2(dir.x, dir.z);
      fotoEgim = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));
      if (fotoSaatEl && zaman) { fotoSaatEl.value = zaman.saat.toFixed(1); fotoSaatEl.disabled = false; }
      else if (fotoSaatEl) fotoSaatEl.disabled = true;
    }
  }
  fotoSaatEl?.addEventListener('input', (e) => { if (zaman) zaman.ayarla(Number(e.target.value)); });
  $('fotoCik')?.addEventListener('click', () => fotoModAyarla(false));
  $('fotoKaydet')?.addEventListener('click', () => {
    o.ciz(sahne, kamera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `dogubayazit-${Date.now()}.png`;
    a.click();
  });

  // ---- Dokunmatik Kontroller (mobil / APK algılanınca veya ?dokunmatik) ----
  const dokunmatikMi = ('ontouchstart' in window && navigator.maxTouchPoints > 0) || P.has('dokunmatik');
  if (dokunmatikMi && $('dokunmatik')) dokunmatikKur({ girdi, ctx, ses, $ }); // direksiyon, pedallar, joystick, eylem düğmeleri (dokunmatik.js)

  // ---- ana döngü ----
  const saat = new THREE.Clock(), v = new THREE.Vector3();
  const etkilesimEl = $('etkilesim'), nefesKutu = $('nefesKutu'), nefesDolgu = $('nefesDolgu');
  let kareSay = 0, olcumZamani = performance.now(), haritaZamani = 0, sonFps = 0, ilkKare = true, uzunKareSay = 0;
  const _hudSon = Object.create(null);
  const hudYazi = (id, deger) => { const s = String(deger); if (_hudSon[id] !== s) { _hudSon[id] = s; const el = $(id); if (el) el.textContent = s; } };
  yukle(96, 'İlk kare hazırlanıyor…');

  // deneme betikleri için oyun durumu (window.__oyun, araclar/*.mjs): bir kez kurulur, değerler okunduğu an hesaplanır
  // (önceden her karede ~25 işlevli yeni bir nesne kuruluyordu: telefonda çöp toplama takılması)
  let sonKareMs = 0;
  const konumu = () => ctx.kip.konum();
  const oyunDurum = {
    get is() { return isOrt; }, // kare içi iş süreleri (ms; ekran-yuk.mjs)
    get menu() { return oyunUi.menuAcik ? 'acik' : 'kapali'; },
    get kip() { return ctx.kip.aktifAd; },
    get zaman() { return zaman ? { saat: zaman.saat, hiz: zaman.hiz, gece: zaman.gece } : null; }, // deneme: gün saati ve akış hızı
    koyYukle: () => koyleriYukle().then((q) => !!q),
    koySayac: () => koyDunya?.sayac() ?? null,
    koyGit: (ad, kip = 'arazi') => { const q = koyDunya?.liste.find((v) => v.ad === ad); if (!q) return false; const p = q.durak(); isinlanHemen({ id: 'koy:' + q.id, ad: q.ad, arac: true, ...p }, kip); return p; },
    zeminTuru: (x, z) => zemin.zeminTuru?.(x, z) ?? null,
    fotoKamera: (x, y, z, yon, egim) => { fotoModAyarla(true); fotoPos.set(x, y, z); fotoYon = yon; fotoEgim = egim; }, // deneme: serbest kamerayı konumla (fotoğraf modu)
    get hiz() { return Math.abs(konumu().hiz * 3.6); },
    get x() { return Math.round(konumu().x * 10) / 10; },
    get y() { return Math.round(konumu().y * 100) / 100; },
    get z() { return Math.round(konumu().z * 10) / 10; },
    get zeminY() { const k = konumu(); return Math.round((zindan?.icerde ? zindan.yuzeyY(k.x, k.z) : pasaj.icerde ? pasaj.yuzeyY(k.x, k.z, k.y) : (zemin.yuzeyY ? zemin.yuzeyY(k.x, k.z) : zemin.y(k.x, k.z))) * 100) / 100; },
    get fps() { return sonFps; },
    get para() { return isler.para; },
    get pasaj() { return pasaj.icerde; },
    get zindan() { return zindan?.icerde ?? false; }, // deneme: zindanda mı
    zindanGir: () => zindan?.gir(), zindanCik: () => zindan?.cik(),
    get etkilesim() { return etkilesimEl.style.display !== 'none' ? etkilesimEl.textContent : ''; },
    get gorev() { return gorevler.aktif ? { id: gorevler.aktif.id, asama: gorevler.aktif.asama, idx: gorevler.aktif.idx ?? 0, dokuldu: !!gorevler.aktif.dokuldu, bilgi: gorevler.bilgi(), hedef: gorevler.hedef() } : null; },
    get santiye() {
      return santiyeKip ? {
        kovaYuk: Math.round(santiyeKip.makineler.kepce.kovaYuk * 100) / 100,
        yukleyiciYuk: Math.round((santiyeKip.makineler.yukleyici?.kovaYuk ?? 0) * 100) / 100,
        yukleyiciKol: Math.round((santiyeKip.makineler.yukleyici?.model.acilar.kol ?? 0) * 100) / 100,
        kamyonYuk: Math.round(santiyeKip.makineler.kamyon.yuk * 100) / 100,
        damper: Math.round(santiyeKip.makineler.kamyon.model.damperAci * 100) / 100,
        bicakYuk: Math.round(santiyeKip.makineler.dozer.model.bicakYuk * 100) / 100,
        bicakToprak: Math.round(santiyeKip.makineler.dozer.bicakToprak * 100) / 100,
        makineler: Object.fromEntries(Object.entries(santiyeKip.makineler).map(([id, m]) => [id, { x: m.x, z: m.z, yon: m.yon }])),
        dokum: santiyeKip.dokumAlani,
        kamyonYaklastir(x, z, yon) {
          const km = santiyeKip.makineler.kamyon;
          km.x = x; km.z = z; km.yon = yon; km.hiz = 0;
        },
      } : null;
    },
    get kareMs() { return sonKareMs; },
    get uzunKare() { return uzunKareSay; },
    testGit(x, z, kip = 'yaya', yon = 0) {
      if (pasaj.icerde) pasaj.cik();
      if (zindan?.icerde) zindan.cik();
      ctx.boks?.kapat?.();
      bolgeHazirla(x, z);
      koyDunya?.hazirla(x, z);
      if (kip === 'arac') {
        surus.x = x; surus.z = z; surus.yon = yon; surus.hiz = 0; surus.y = zemin.yuzeyY(x, z);
        araba.grup.position.set(surus.x, surus.y, surus.z);
        araba.grup.rotation.set(0, surus.yon, 0);
        ctx.kip.gec('arac');
      } else ctx.kip.gec('yaya', { x, z, yon });
    },
  };

  // ?git=x,z[,yön]: açılış menüsü kapanınca oyuncu doğrudan oraya konur, arabası 9 m arkasında bekler (bakılacak yere link vermek için)
  if (P.has('git')) (async () => {
    const [gx, gz, gy = 0] = P.get('git').split(',').map(Number), bekle = (ms) => new Promise((c) => setTimeout(c, ms));
    if (!Number.isFinite(gx + gz + gy)) return;
    await bekle(1000); await koyleriYukle();
    while (oyunUi.menuAcik) await bekle(200);
    oyunDurum.testGit(gx - Math.sin(gy) * 9, gz - Math.cos(gy) * 9, 'arac', gy); oyunDurum.testGit(gx, gz, 'yaya', gy);
  })();

  // kare sınırı: ekranın yenileme anlarından yalnız sınırın gerektirdikleri işlenir (60 Hz'de her ikinci, 120 Hz'de her dördüncü;
  // 4 ms pay titreşimi yutar). Atlanan anlarda hiçbir iş yapılmaz; girdi ve süre (dt) sonraki işlenen karede toplanır.
  const KARE_ARALIK = KARE_SINIR > 0 ? 1000 / KARE_SINIR : 0;
  let sonIslenen = -1e9;
  // Telefonda sahne görünmezken (büyük harita, garaj) ya da dururken (duraklatma) saniyede 12 tur yeter, duraklatınca resim de
  // yerinde kalır (2,5 sn'de bir tazelenir). Ekran kapanınca aynı anda tam hıza dönülür. durgunKare: duraklatmadan beri çizilen kare
  let seyrek = false, durgunKare = 0;
  for (const [h, ad] of [[globalThis, 'resize'], [document, 'visibilitychange']]) h.addEventListener(ad, () => { durgunKare = 0; }); // tuval boşalmış olabilir: hemen çiz
  // Ön derlemeden (stiller/canli.js) sonra eklenen gölgelendiriciler (araçlar, karakter, galeri…) ilk karede tek tek, sırayla
  // derlenip bekleniyordu. Burada hepsinin derlemesi birlikte başlatılır (beklenmez): sürücü paralel derler, ilk kare kısalır.
  // Gece başlıyorsa ilk karede farlar yanar: önce farlı türevler derlensin (gündüzküler menüde, farDerleme ile)
  const farIlkKare = ctx.isiklar?.farKip === 'kisa' || ctx.isiklar?.farKip === 'uzun' || (ctx.isiklar?.farKip === 'oto' && (zaman?.gece ?? 0) > 0.2); // arac-isiklari.js ile aynı koşul
  if (farIlkKare) tersIsikDerle(sahne);
  else if (!onDerle) renderer.compileAsync?.(sahne, kamera).catch(() => {}); // telefonda ilk karede görünenler aşağıda, ilk çizimden önce
  acilisIsaret('dongu');
  let ilkHazir = onDerle ? 0 : 2; // telefon: 0 istenmedi, 1 ilk karenin gölgelendiricileri derleniyor (döngü bekler), 2 çizilebilir
  const duranAraba = duranArabaKur(araba, surus, zemin);
  renderer.setAnimationLoop((zamanDamgasi) => {
    if (KARE_ARALIK) {
      seyrek = MOBIL && !ilkKare && ((oyunUi.duraklatAcik && durgunKare > 5) || harita.acikMi() || !!garaj?.acikMi?.());
      if (zamanDamgasi - sonIslenen < KARE_ARALIK * (seyrek ? 2.5 : 1) - 4) return;
      sonIslenen = zamanDamgasi;
    }
    if (ilkHazir === 1 || derlemePerde) return; // ilk karenin ya da menüden kalanların gölgelendiricileri derleniyor
    AYAR.kare = (AYAR.kare ?? 0) + 1; // kare sayacı (sahne.js: bina ayrıntısı üretiminin kare bütçesi)
    gunlukKare?.(zamanDamgasi);
    const kareBas = performance.now();
    const dt = Math.min(saat.getDelta(), 0.05);
    let it = kareBas; // kare içi iş ölçümü (isOlc)

    const makinede = ctx.kip.aktifAd === 'santiye'; // kepçede K bom, M kova: garaj ve ses kısayolu orada çalışmaz
    if (!makinede && girdi.tusuAldi('KeyM')) {
      const kapali = ses.sessizDegistir();
      $('sesDurum').textContent = kapali ? 'Sessiz' : 'Ses';
    }
    if (!oyunUi.menuAcik) {
      const girisAktif = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (!girisAktif && girdi.tusuAldi('KeyP')) {
        fotoModAyarla(!fotoMod);
      } else if (fotoMod && girdi.tusuAldi('Escape')) {
        fotoModAyarla(false);
      } else if (!fotoMod && !girisAktif) {
        if (girdi.tusuAldi('KeyT')) {
          if (acikBilgiId) bilgiKapat();
          if (harita.acikMi()) harita.kapat();
          oyunUi.telefonAcKapa();
        } else if (oyunUi.telAcik && girdi.tusuAldi('Escape')) {
          oyunUi.telefonKapat();
        } else if (girdi.tusuAldi('KeyH')) {
          if (acikBilgiId) bilgiKapat();
          if (oyunUi.telAcik) oyunUi.telefonKapat();
          harita.acKapa();
        } else if (harita.acikMi() && girdi.tusuAldi('Escape')) {
          harita.kapat();
        } else if (!makinede && girdi.tusuAldi('KeyK') && garaj) { // garaj: araç seçimi
          if (harita.acikMi()) harita.kapat();
          if (oyunUi.telAcik) oyunUi.telefonKapat();
          garaj.acikMi() ? garaj.kapat() : garaj.ac();
        }
      }
    }

    // Akan gün saati ve gece araç farları
    if (zaman && !pasaj.icerde) {
      if (!fotoMod && !oyunUi.menuAcik) zaman.guncelle(dt); // menüde ve duraklatmada saat durur
      ctx.isiklar.kare(); // sürülmeyen araçta farlar gece otomatik (arac-isiklari.js)
      isikHavuzu.guncelle(dt, kamera, zaman.gece);
      stadyum?.guncelle(zaman.gece); hastaneCevre?.guncelle(zaman.gece); bazitPark?.guncelle?.(zaman.gece); avm?.guncelle(zaman.gece); // tabela, vitrin ve kule pencereleri (yalnız değişince)
      sarayCevre?.guncelle(zaman.gece); ilceYapiGece(zaman.gece); // fenerler ve kafe pencereleri
      d.gruplar.saray?.userData.guncelle?.(zaman.gece); // saray gece projektörü (saray.js)
    }

    it = isOlc('zaman', it); // girdi, gün saati, araç farları, ışık havuzları
    // Fotoğraf modu: serbest uçan kamera (WASD + Q/E + Shift + fare)
    if (fotoMod) {
      if (girdi.fare.surukle) {
        fotoYon -= girdi.fare.dx * 0.0055;
        fotoEgim = Math.max(-1.45, Math.min(1.45, fotoEgim - girdi.fare.dy * 0.005));
      }
      const hiz = (girdi.basili.kos ? 48 : 14) * dt;
      const il = (girdi.basili.gaz ? 1 : 0) - (girdi.basili.fren ? 1 : 0);
      const yn = (girdi.basili.sag ? 1 : 0) - (girdi.basili.sol ? 1 : 0);
      const yk = (girdi.basili.KeyE ? 1 : 0) - (girdi.basili.KeyQ ? 1 : 0);
      const fx = Math.sin(fotoYon) * Math.cos(fotoEgim), fy = Math.sin(fotoEgim), fz = Math.cos(fotoYon) * Math.cos(fotoEgim);
      const rx = -Math.cos(fotoYon), rz = Math.sin(fotoYon);
      fotoPos.x += (fx * il + rx * yn) * hiz;
      fotoPos.y += (fy * il + yk) * hiz;
      fotoPos.z += (fz * il + rz * yn) * hiz;
      if (!pasaj.icerde && !zindan?.icerde && !ctx.boks?.icerde) fotoPos.y = Math.max(fotoPos.y, zemin.y(fotoPos.x, fotoPos.z) + 0.8); // iç mekânda arazi yok
      kamera.position.copy(fotoPos);
      kamera.lookAt(fotoPos.x + fx * 10, fotoPos.y + fy * 10, fotoPos.z + fz * 10);
    } else if (!harita.acikMi() && !oyunUi.menuAcik && !garaj?.acikMi()) {
      if (ctx.kip.aktifAd !== 'arac') duranAraba(dt); // bırakılan araba dört tekeriyle yere oturur (teker-temas.js)
      if (ctx.kip.aktifAd !== 'arazi') ctx.arazi?.durus?.(dt);
      if (!oyunUi.telAcik) ctx.kip.guncelle(dt);
      else ctx.kip.aktif?.kamera?.(ctx, dt);
      if (surus.sonDarbe > 0) isler.darbe(surus.sonDarbe);
      if (!pasaj.icerde) balonKip?.susGuncelle(dt, zaman?.saat ?? null);
      pasaj.guncelle(dt);
      kivilcim?.guncelle(dt);
    } else if (oyunUi.menuAcik) {
      ctx.kip.aktif?.kamera?.(ctx, dt);
      balonKip?.susGuncelle(dt, zaman?.saat ?? null);
    }
    it = isOlc('kip', it); // etkin kip: sürüş fiziği, yürüme, kamera
    const k = ctx.kip.konum();
    if (!pasaj.icerde && !oyunUi.duraklatAcik) { // duraklatınca trafik ve yayalar da durur
      yayalar?.guncelle(dt, k, surus, ctx.kip.aktifAd === 'arac');
      const ar = ctx.kip.aktifAd === 'arazi' ? ctx.arazi?.surus : null; trafik?.guncelle(dt, k, ar ?? surus, !!ar || ctx.kip.aktifAd === 'arac'); // 4x4 de trafiğe çarpar
      ctx.kirTrafik?.guncelle(dt, kamera);
      hayat?.guncelle(dt, k, surus, ctx.kip.aktifAd === 'arac', ar);
      santiyeKip?.guncelleArkaPlan(dt, k.x, k.z);
      if (ctx.kip.aktifAd === 'arac') santiyeKip?.arabaCarpismaCoz?.(surus);
      const canliArac = ctx.kip.aktifAd === 'arac' ? surus : ctx.kip.aktifAd === 'arazi' ? ctx.arazi?.surus : null; // insan ve hayvan: içlerinden geçilmez (canli-engel.js)
      if (canliArac) canliArabaCoz(canliArac, dt, (v) => { isler.darbe(Math.min(2, v / 6)); oyunUi.bildir('Dikkat, yavaşla! Önünde can var'); });
      dogalYerler?.guncelle(k.x, k.z);
      tendurek?.guncelle?.(dt, k, kamera, zaman?.gece ?? 0, zaman?.saat ?? 12);
      if (d.gruplar.dag?.visible) d.gruplar.dag.userData.guncelle?.(dt, kamera);
      agridagi?.guncelle?.(dt, k, kamera, zaman?.gece ?? 0, zaman?.saat ?? 12); agridagiUzak?.guncelle(dt, kamera, zaman?.gece ?? 0, zaman?.saat ?? 12);
    }
    it = isOlc('kalabalik', it); // yaya, trafik, kır trafiği, gündelik hayat, şantiye arka planı, doğal yerler, dağ
    oyunUi.guncelle(dt, k);
    ses.kis?.(oyunUi.duraklatAcik || harita.acikMi());
    if (!oyunUi.duraklatAcik) gorevler.guncelle(dt, k);
    evDuzen.guncelle(dt);
    ctx.nav.guncelle(dt);
    ctx.surusEkran?.guncelle(dt, k);
    if (!oyunUi.duraklatAcik) { ctx.yolaDon?.guncelle(dt, k); ctx.ipucu?.guncelle(dt, k); }
    it = isOlc('ui', it); // arayüz, görevler, ev düzeni, yol tarifi
    koyDunya?.kare(dt, kamera, zaman?.gece ?? 0);
    if (koyDunya) yolKenariGuncelle(ctx, k.x, k.z, MOBIL);
    ctx.av?.kare(dt, kamera, k, ctx.kip.aktifAd); // av sahası (kurulduysa): ağaç ayrıntı düzeyi, hayvanlar, ortam sesi
    ctx.galeri?.guncelle?.(dt, kamera);
    ctx.avBayi?.guncelle?.(dt, kamera);
    ctx.tarla?.guncelle?.(dt, kamera);
    ctx.ilceHayat?.guncelle(kamera);
    ctx.yolYansima?.guncelle(dt);
    it = isOlc('koy', it); // köyler, galeri, tarla
    if (ctx.hava) { ctx.hava.guncelle(dt, kamera); const hd = ctx.hava.durum(); karakterMevsimi(hd.mevsim); zemin.hava.islaklik = hd.islaklik ?? 0; zemin.hava.kar = hd.karKalinlik ?? 0; }
    zindan?.guncelle(dt); // zindandayken dış ışıkları kısar (hava ve zamandan sonra)
    boksKose.guncelle(dt);
    it = isOlc('hava', it);
    bolgeHazirla(k.x, k.z);
    if (ilceVardi && !oyunUi.menuAcik && !pasaj.icerde && !zindan?.icerde && !ctx.boks?.icerde) ilceKapisi(k, ctx.kip.aktifAd, { bildir: oyunUi.bildir, kaydet: oyunUi.kaydet, isVar: () => !ctx.otobus?.durum() && !!oyunUi.etkinRota?.(), kapanis: ilceGecisPerdesi, kilit: (q, kip) => oyunUi.ilceKilitAc(q.hedef, { tur: 'yol', kapi: ILCE_KOD, kip }, () => isinlanHemen({ ...q.varis, arac: true }, kip)) }); // ana yolun ucunda öbür ilçe
    if (ctx.kip.aktifAd !== 'balon') ses.ruzgarGuncelle(pasaj.icerde ? 1600 : k.y);
    ses.ortamGuncelle(dt, {
      saat: zaman?.saat ?? 15,
      carsida: (DOGU ? Math.hypot(k.x + 3980, k.z + 2920) : Math.hypot(k.x - ILCE_MERKEZ[0], k.z - ILCE_MERKEZ[1])) < 900,
      pasajda: pasaj.icerde,
      rakim: k.y,
    });

    it = isOlc('bolge', it); // bölge hazırlığı ve ortam sesi
    // Nefes / dayanıklılık çubuğu (yaya kipinde tırmanışta veya nefes azalınca)
    const nefesDisp = ctx.kip.aktifAd === 'yaya' && k.nefes !== undefined && (k.nefes < 99 || k.y > 2300) ? 'flex' : 'none';
    if (_hudSon.nefesDisp !== nefesDisp) { _hudSon.nefesDisp = nefesDisp; nefesKutu.style.display = nefesDisp; } // yalnız değişince
    if (nefesDisp === 'flex') {
      nefesDolgu.style.width = `${Math.round(k.nefes)}%`;
      nefesDolgu.style.background = k.nefes < 25 ? 'var(--kotu)' : k.nefes < 55 ? 'var(--hedef)' : 'var(--iyi)';
    }

    // Açık bilgi kartını Esc veya F ile kapat; yaya kipinden çıkılırsa otomatik kapat
    if (acikBilgiId && (ctx.kip.aktifAd !== 'yaya' || Math.hypot(k.x - bilgiYer[0], k.z - bilgiYer[1]) > 15)) bilgiKapat();
    if (acikBilgiId && (girdi.tusuAldi('Escape') || girdi.tusuAldi('KeyF'))) {
      bilgiKapat();
      if (_hudSon.etkDisp !== 'none') { _hudSon.etkDisp = 'none'; etkilesimEl.style.display = 'none'; }
    } else {
      // Etkileşim ipucu ve F tuşu
      const yakinEtk = etkilesim.enYakin(ctx, k.x, k.z);
      if (yakinEtk) {
        const etkYazi = typeof yakinEtk.yazi === 'function' ? yakinEtk.yazi(ctx) : yakinEtk.yazi; // yazı durumdan gelebilir (kilitli araç: fiyat)
        if (_hudSon.etkYazi !== etkYazi) { _hudSon.etkYazi = etkYazi; etkilesimEl.textContent = etkYazi; }
        if (_hudSon.etkDisp !== 'block') { _hudSon.etkDisp = 'block'; etkilesimEl.style.display = 'block'; }
        if (girdi.tusuAldi('KeyF') && !(harita.acikMi() || oyunUi.telAcik || oyunUi.menuAcik || garaj?.acikMi?.())) yakinEtk.eylem(ctx); // açık ekranın arkasında arabadan inilmez
      } else if (_hudSon.etkDisp !== 'none') {
        _hudSon.etkDisp = 'none';
        etkilesimEl.style.display = 'none';
      }
    }

    gok.position.copy(kamera.position);
    gunes.position.set(k.x + GUNES.x * 500, k.y + GUNES.y * 500, k.z + GUNES.z * 500);
    gunes.target.position.set(k.x, k.y, k.z);

    ornekYakin?.guncelle(kamera.position.x, kamera.position.z); // telefonda yakındaki sokak donatısı ve direkler (20 m'de bir)
    it = isOlc('etkilesim', it);
    if (araziLod.length) { // 1 CSS pikseli / odak uzaklığı: ekran döndürülünce (dikey) eşik kendiliğinden incelir
      const oran = (2 * Math.tan((kamera.fov * Math.PI) / 360)) / Math.max(1, innerHeight);
      for (const a of araziLod) if (a.guncelle(kamera.position, oran)) break; // biri dizin yazdıysa öteki sonraki karede
      it = isOlc('arazi', it);
    }
    if (ilkHazir === 0) { // kamera yerinde, görünecekler belli: çizmeden önce programları ve dokuları donmadan hazırla
      ilkHazir = 1; let son = -1; kirHazirla(araba.tur, araba.model, true);
      onDerle.ilkKare(sahne, kamera, (n, t) => { const y = Math.round((100 * n) / t); if (y !== son) { son = y; yukle(96 + y * 0.04, `Görüntü hazırlanıyor… %${y}`); } })
        .catch((h) => console.warn('ilk kare hazırlığı', h)).then(() => { ilkHazir = 2; o.onDerlemeMs ??= onDerle.olcum.ilkMs; acilisIsaret('derleme'); });
      return;
    }
    // garaj açıkken (opak, tam ekran, kendi çizicisi var) arkadaki şehir görünmez: çizilmez, telefon iki sahneyi birden çizmez
    durgunKare = MOBIL && KARE_ARALIK && oyunUi.duraklatAcik ? durgunKare + 1 : 0; // ilk 6 kare tam hızda: uyarlamalı çözünürlük seyrek kareyi yavaşlık sanmasın
    const cizilsin = ilkKare || !(garaj?.acikMi?.() || ((harita.acikMi() || durgunKare > 6) && AYAR.kare % 30));
    if (cizilsin) o.ciz(sahne, kamera); // büyük harita açıkken arka seyrek çizilir
    if (cizilsin && ctx.ustCiz && !fotoMod && !garaj?.acikMi?.()) ctx.ustCiz(); // av kipinde tüfek (ayrı derinlik); alttaki sahne çizilmediyse o da çizilmez
    it = isOlc('ciz', it); // çizime hazırlık ve gönderim (işlemci tarafı; içinde bina ayrıntısı üretimi, bitki/kaya dizme)
    if (ilkKare) {
      ilkKare = false;
      acilisIsaret('ilkKare');
      ilkCizildi = true; if (onDerle) renderer.compileAsync(sahne, kamera); // kalanlar menüdeyken, kare aralarında
      yukle(100, 'Hazır');
      // açılış introsu bitmeden menüye geçme (index.html; dokununca geçilir). Deneme tarayıcısında intro kapalı: hemen
      const menuyeGec = () => { durum.style.display = 'none'; oyunUi.menuGoster(); };
      if (window.__introBitti && !window.__introBittiMi) window.__introBitti.then(menuyeGec); else menuyeGec();
      requestAnimationFrame(() => { // menü ekrana geldi: açılış süreleri günlüğe (telefon) ve konsola
        acilisIsaret('menu');
        const paralel = !!renderer.extensions?.has?.('KHR_parallel_shader_compile');
        const v = { ...ACILIS, programlar: renderer.info.programs?.length ?? 0, onDerleme: o.onDerlemeMs ?? null, paralel, ...(onDerle ? { parcali: { ...onDerle.olcum } } : {}), kurulum: d.kurulumSureleri };
        console.info('açılış süreleri (ms)', JSON.stringify(v));
        gunlukKare?.olay?.('yukleme', v);
        SONRA.izleBas = performance.now(); SONRA.programMenu = v.programlar;
        setTimeout(() => { // menüden sonraki 25 sn: kurulum işleri, yeni gölgelendirici sayısı, uzun kareler
          const w = { isler: SONRA.isler, kalan: sonraKuyruk.map((q) => q.ad), programMenu: SONRA.programMenu, program: renderer.info.programs?.length ?? 0, uzunKare: SONRA.uzunKare, enUzunMs: SONRA.enUzunMs, paralel, ...(onDerle ? { parcali: { ...onDerle.olcum, bekleyen: onDerle.bekleyen } } : {}) };
          console.info('açılış sonrası (ms)', JSON.stringify(w));
          gunlukKare?.olay?.('acilisSonrasi', w);
        }, 25000);
      });
    }
    girdi.kareSonu();
    sonraAdim();
    if (SONRA.izleBas && zamanDamgasi - SONRA.izleBas < 25000) { // menüden sonraki 25 sn: uzun kareler
      const dt = zamanDamgasi - (SONRA.onceki ?? zamanDamgasi);
      if (dt > 100) SONRA.uzunKare++;
      if (dt > SONRA.enUzunMs) SONRA.enUzunMs = Math.round(dt);
    }
    SONRA.onceki = zamanDamgasi;

    // Gösterge
    // pasaj ve zindan dünyanın başka yerinde durur: harita, uzaklık ve rakım girilen kapıya göre
    const kapi = pasaj.icerde ? pasaj.giris : zindan?.icerde ? zindan.giris : ctx.boks?.icerde ? ctx.boks.giris : null, kd = kapi ? { ...k, x: kapi.x, z: kapi.z, y: zemin.y(kapi.x, kapi.z) } : k;
    const mesafe = Math.hypot(hedef.x - kd.x, hedef.z - kd.z), simdi = performance.now();
    // hedefin dünyada her yerden görünen yüzen adı (#etiket) kaldırıldı (kullanıcı isteği, 2026-12-18); hedef sol üstte yazar

    if (!varildi && mesafe < 35) varildi = true; // eski prototipin "saraya ulaştın" kutusu kaldırıldı (kullanıcı isteği)
    if (simdi - haritaZamani > (MOBIL ? 100 : 33) && !oyunUi.menuAcik && !fotoMod && !garaj?.acikMi?.() && !harita.acikMi()) { haritaZamani = simdi; haritaCiz(kd); }
    kareSay++;
    // 3 sn açılış FPS ölçümü + FPS'e göre yaya/trafik kalabalık ölçeği
    if (seyrek) { /* bilerek seyrek: hız ölçülmez, kalabalık azaltılmaz */ } else if (!otoOlcumBitti) {
      otoOlcumSure += dt; otoOlcumKare++;
      if (otoOlcumSure >= 3.0) {
        const ort = otoOlcumKare / otoOlcumSure;
        otoOlcumBitti = true;
        const H = KARE_SINIR || 60; // kare sınırında eşikler sınıra göre (60'ta eskisi gibi 28 / 18)
        if (ort < H * 0.47) dusukKaliteUygula(ort < H * 0.3);
      }
    } else {
      kalabalikSure += dt; kalabalikKare++;
      if (kalabalikSure >= 2.0) {
        const anlik = kalabalikKare / kalabalikSure;
        if (KARE_SINIR) {
          // kare sınırında FPS payı görünmez: sınırı tutamazsa azalır, tutunca en çok başlangıç düzeyine geri çıkar
          if (anlik < KARE_SINIR * 0.85 && kalabalikOran > 0.25) kalabalikUygula(kalabalikOran - 0.15);
          else if (anlik > KARE_SINIR * 0.95 && kalabalikOran < KALABALIK_BAS) kalabalikUygula(Math.min(KALABALIK_BAS, kalabalikOran + 0.15));
        } else if (anlik < 30 && kalabalikOran > 0.25) kalabalikUygula(kalabalikOran - 0.15);
        else if (anlik > 48 && kalabalikOran < 1.0) kalabalikUygula(kalabalikOran + 0.15);
        kalabalikSure = 0; kalabalikKare = 0;
      }
    }
    if (simdi - olcumZamani > 500) {
      const i = renderer.info.render;
      const fps = Math.round((kareSay * 1000) / (simdi - olcumZamani));
      sonFps = fps;
      hudYazi('vites', k.vites ?? '');
      hudYazi('hiz', Math.round(k.hiz * 3.6));
      hudYazi('rakim', Math.round(kd.y).toLocaleString('tr-TR'));
      if ($('yakitSpan')) {
        const yDisp = ctx.kip.aktifAd === 'arac' ? 'inline' : 'none';
        if (_hudSon.yakitDisp !== yDisp) { _hudSon.yakitDisp = yDisp; $('yakitSpan').style.display = yDisp; }
        hudYazi('yakit', Math.round(surus.yakit));
      }
      if (zaman && $('saatGosterge')) {
        hudYazi('saatGosterge', `${String(Math.floor(zaman.saat)).padStart(2, '0')}:${String(Math.floor((zaman.saat % 1) * 60)).padStart(2, '0')}`);
      }
      uzakGizleGuncelle();
      if (!ctx.surusEkran) hudYazi('mesafe', mesafe > 1000 ? (mesafe / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(mesafe) + ' m');
      const pr = renderer.getPixelRatio();
      const prYazi = pr < 0.99 || MOBIL ? ` · PR ${pr.toFixed(2)}` : '';
      hudYazi('olcum', `${fps} FPS · ${i.calls} çizim · ${(i.triangles / 1e6).toFixed(2)} M üçgen${prYazi}`);
      kareSay = 0; olcumZamani = simdi;
    } else if (kareSay % 6 === 0) {
      hudYazi('vites', k.vites ?? '');
      hudYazi('hiz', Math.round(k.hiz * 3.6));
    }
    it = isOlc('hud', it); // gösterge, mini harita, uzak nesne gizleme, otomatik kalite
    if (++isKare >= 150) { // ~5 sn (30 FPS): kare başına ortalama ms → telefon günlüğü 'is'
      for (const ad in IS) { isOrt[ad] = +(IS[ad] / isKare).toFixed(2); IS[ad] = 0; }
      isOrt.binaUret = +((AYAR.uretMs ?? 0) / isKare).toFixed(2); isOrt.binaUretSay = AYAR.uretSay ?? 0; AYAR.uretMs = 0; AYAR.uretSay = 0;
      isKare = 0;
    }
    const kareMs = Math.round(performance.now() - kareBas);
    if (!ilkKare && kareMs > 200) uzunKareSay++;
    sonKareMs = kareMs;
    if (window.__oyun !== oyunDurum) window.__oyun = oyunDurum;
  });
}

basla().catch(hataGoster);
