// Hikâye motoru: "Dayının Defteri" görevlerini oynatan saf durum makinesi. DOM ve three yok; dünyayla `dunya` nesnesi üzerinden konuşur
// (oyunda hikaye.js, denetimde araclar/hikaye-denetle.mjs içindeki sahte dünya). Bu dosyanın başı içerik yazanlar için kılavuzdur.
//
// ───────────────────────── İÇERİK KILAVUZU ─────────────────────────
// Her ilçenin içeriği ornek/hikaye-<ilçe>.js içindedir (dogubayazit, merkez, diyadin, taslicay, eleskirt, hamur, tutak, patnos).
// Ayrıca ornek/hikaye-ana.js: ilçeler arası zincir ve Dayı'nın telefonları (ilce: null). Dosya HIKAYE adında tek nesne verir:
//
//   export const HIKAYE = {
//     ilce: 'hamur',                       // ana dosyada null
//     kisi: 'bese',                        // ilçenin ana kişisi: görev yokken de yerinde durur
//     kisiler: {
//       bese: { ad: 'Bese Nine', is: 'Kilimci', yer: { x, z, yon }, govde: 6, boya: ['#7a2f3a', null, '#e8e0d0'], renk: '#e2a24a' },
//     },                                   // govde 0–7 (aşağıda), boya: üst, alt, başörtüsü (null: kendi rengi), renk: konuşmadaki ad rengi
//     yerler: { kumbet: { x, z, ad: 'Hamur Kümbeti', r: 25 } },   // r: varınca sayılan yarıçap (metre)
//     konusmalar: { 'bese-tanis': [ …satırlar… ] },
//     onsoz: { … },                        // isteğe bağlı: { kisiler, yerler, konusmalar, gorevler: [onsoz-1, onsoz-2, onsoz-3] }
//     gorevler: [ { id: 'hamur-1', … } ],
//   };
//
// GÖVDELER (yaya modelleri): 0–5 erkek (0 genç, kazak · 1 kır saçlı, ceket · 2 kır sakallı, yelek · 3 orta yaş, ceket · 4 saçı dökülmüş, gömlek · 5 genç, kapüşonlu; oyun görüntüsünden), 6 başörtülü kadın, 7 başı açık kadın.
//   null: gövdesi oyunda zaten var (Apo gibi), motor yeniden çizmez; yer yine yazılır (hedef ve konuşma için).
// yon: baktığı yön (radyan; 0 = +z, π/2 = +x). Kişi oyuncu yaklaşınca zaten oyuncuya döner.
//
// GÖREV
//   { id, ad, veren, ozet, odul, adimlar, … }
//   id        tek olmalı; ilçe adıyla başlar ('hamur-1'). Yayımlandıktan sonra değiştirme (kayıtta bununla durur).
//   ad        defterde ve kartta görünen kısa ad (≤ 32 harf)
//   veren     görevi veren kişi (kisiler anahtarı). Oyuncu ona gidip F'ye basınca görev başlar. Telefonla gelen görevde 'dayi'.
//   ozet      defterdeki tek cümle (≤ 110 harf)
//   odul      ₺, görev başına bir kez verilir. Ölçü: kısa kasaba işi 100–400, köy seferi 500–1.500. İlçenin bütün görevleri toplam
//             3.000–3.500 ₺ etsin: önsöz (770 ₺) ve ilk ilçe bitince ilk araba (4.500 ₺) alınabilsin (denetim toplamı yazar)
//   odulSec   [{ bayrakVarsa: { … }, odul: 0, neden: '…' }]  ilk uyan satır odul'un yerine geçer
//   sart      { bitti: ['hamur-1'], bayrak: { … }, imza: 8, ilce: ['hamur', 'tutak'] }   hepsi sağlanınca görev görünür (imza: toplanan imza
//             sayısı; ilce: bu ilçeler oyuncuya açık olmalı, ilce-kilit.js)
//   imza      true: bu görev bitince ilçenin sözü tutulmuş sayılır, defteri imzalar (ilçe başına bir görev)
//   arac      görev boyunca gereken araç: 'kamyonet', ['kamyonet', 'panelvan'], 'kamyon', 'kesif' (4x4) … Oyuncuda yoksa emanet verilir,
//             görev bitince geri alınır; sahiplik ve garaj kaydı değişmez. Sırayla ilk bulunan verilir ('kamyon' yoksa 'kamyonet').
//   aracYazi  başka araçtayken çıkan yazı ('Dayının arabasına geç')
//   hava, mevsim   görev boyunca hava ('acik' | 'bulutlu' | 'yagmur' | 'kar' | 'sis') ve mevsim ('kis' | 'yaz' …); bitince eskisi döner
//   otomatik  true: şartı sağlanınca F beklemeden kendisi başlar (telefonla başlayan görevlerde)
//
// ADIMLAR (sırayla oynanır). Her adımda: tur, yazi (ekrandaki tek cümle, ≤ 56 harf; yazılmazsa motor yazar)
//   konus     { tur: 'konus', kisi: 'bese', konusma: 'bese-tanis' }                    kişinin yanına git, F ile konuş (yürürken 3,4 m, arabada 9 m)
//   telefon   { tur: 'telefon', kisi: 'dayi', konusma: 'dayi-1' }                       telefon çalar; F ya da düğme açar, 9 sn sonra kendisi açılır
//   git       { tur: 'git', yer: 'kumbet', dur: true, kip: 'arac', r: 14 }              dur: durması gerekir · kip: 'arac' (taşıtla) | 'yaya' (yürüyerek)
//   yolcu     { tur: 'yolcu', kisi: 'bese', yer: 'kumbet', sohbet: [ …satırlar… ] }     kişi arabaya biner, yolda konuşur, varınca iner.
//             kisi dizi olabilir. yer yazılmazsa yalnız biner (arada başka adımlar olabilir). memnuniyet: true → sert sürüşte
//             bayrak '<görev id>-memnun' false olur, sakin sürüşte true. Yük için git adımında yazılır (kırılacak yük: sonra bosalt).
//             sarsinti: kaç sarsıntıda bozulur (yazılmazsa 4)
//             sohbet git adımında da olur. Satırda ara: 40 → önceki sözden sonra 40 sn daha beklenir (uzun yolda sözler yola yayılsın)
//   indir     { tur: 'indir', kisi: 'bese', yer: 'kumbet', sohbet: [ … ] }              önceki adımda binen kişi burada iner
//   yukle     { tur: 'yukle', yer: 'depo', yuk: { tur: 'un', adet: 6, ad: '6 çuval un' } }  arabayla yanaş, dur, F; 2–8 sn sürer
//   bosalt    { tur: 'bosalt', yer: 'koy' }                                              yük aynı yolla iner
//   topla     { tur: 'topla', yerler: [ 'a', 'b', { x, z } ], ad: 'odun', eylem: 'Odunu al' }   yürüyerek her noktada F (en çok 12 nokta)
//             nesne: 'dal' → halkanın içinde o eşya durur, alınınca kalkar (noktada da yazılabilir: { x, z, nesne: 'simit' }) · sonra: 'fidan' → alınan
//             noktada bundan sonra o durur, görev bitince kalkar. Türler hikaye-esya.js'te (ESYA_TURLERI)
//   islem     { tur: 'islem', yer: 'araba', eylem: 'Takviye kablosunu bağla', sn: 7 }    F'ye bir kez basılır, çubuk dolar; uzaklaşınca kesilir
//             yigin: 'kar' → o yerde kar yığını durur (önceki adımlarda, yaklaşırken de), çubuk doldukça alçalıp kaybolur. Yeri ve boyu başkaysa
//             yigin: { tur: 'kar', yer: 'kar-1', r: 3 }  (r: yarıçap, metre). Arabanın duracağı noktaya koyma, içinde kalır
//   bekle     { tur: 'bekle', sn: 10, yer: 'kumbet' }                                    yer varsa orada durulur (yol üstü; yürünen yerse kip: 'yaya')
//   gez       { tur: 'gez', yerler: [ 'a', { yer: 'b', soz: { kim: 'bese', yazi: '…' } } ], sirali: false, dur: false }   hepsine uğra
//   sefer     { tur: 'sefer', yerler: [ … ], arac: 'otobus' }                            sırayla her durakta dur; oyunda otobüs yoksa adım atlanır
//   sart      { tur: 'sart', bayrakVarsa: { kilim: 'mavi' }, git: 'adimAdi', degilse: 'obur' }   yalnız İLERİ atlar (adım adı: id alanı)
//   ver       { tur: 'ver', bayrak: { … }, bildir: '…' }                                 ekrana görev yazmadan bayrak kurar
// Her adıma eklenebilenler
//   id            adımın adı (sart ve nokta için)
//   bayrakVarsa   { ad: değer } sağlanmazsa adım atlanır. Değer true: kurulmuş, false: kurulmamış, dizi: içlerinden biri
//   sure          'oto' ya da saniye. 'oto': yolun uzunluğundan hesaplanır (normal sürenin 2 katı + 45 sn). Süre dolunca azar yok:
//                 "Yeniden dene" çıkar. bolluk: 'oto' süreyi çarpar (en az 1)
//   nokta         süre dolunca dönülecek adımın id'si (yazılmazsa aynı adım yeni süreyle sürer; yük ve yolcu arabada kalır)
//   arac, hava, mevsim   görevdeki gibi, yalnız bu adım boyunca
//   ilce          'hamur': bu adım o ilçede oynanır (ana dosya). Oyuncu başka ilçedeyse motor ona geçiş yolunu gösterir
//   kisiler       { bese: 'kumbet', apo: null }  bu adımdan sonra kişi orada durur (null: ortada yok). İnen yolcu zaten indiği
//                 yerde kalır (önsözde sonraki görevde de). Değer yer anahtarı ya da başka bir kişidir; kişinin kendisi yazılmaz.
//                 sart ile atlanan adımdaki kisiler de geçerli sayılır: böyle adıma kisiler yazma
//   bozukAraba    { x, z, yon, arac: 'hatchback', renk: '#8a2f2b' } ya da yerler anahtarı (arac ve renk orada da yazılabilir): bu adımdan sonra
//                 orada kaputu açılmayan, duran bir araba görünür (null: kalkar). arac: sedan, hatchback, sportif, suv, kamyonet, panelvan, minibus, taksi
//   esya          [{ tur: 'sandalye', x, z, yon }, …] bu adımdan sonra yerde duran eşya (türler: hikaye-esya.js; en çok 12, tek çizim, çarpması yok). Liste
//                 bir önceki listenin yerine geçer: eklemek için eskileri de yaz. null: kalkar. tabure'de kapali: true → katlanmış, yerde yatar.
//                 yon: oturanın baktığı yön (kişilerdeki gibi)
//   depo          true: adım başlarken arabanın deposu dolar (kişi doldurur; bitince.soz ile söylet). Dolu depo 56–86 km gider. Görev
//                 başlarken ve emanet araç verilince depo zaten dolar; iki dolum arası yol 13 km'yi geçmesin (denetim uyarır)
//   bitince       { bayrak: { … }, bildir: '…', soz: { kim, yazi } }  adım bitince (soz: alt yazı olarak geçer)
//
// YER yazma biçimleri: 'yerler anahtarı' · 'kişi anahtarı' (durduğu yer) · { x, z, ad, r } · { koy: 'Köy adı' } (köyün girişindeki yol)
//   (ana dosyada kişinin durduğu ilçe: kisiler.x.ilce; ilçenin kendi kişisi için gerekmez, adı yazılması yeter)
//   kenar: true eklenirse motor noktayı en yakın yolun boş kenarına alır (kişi yolda ya da duvarda kalmasın).
//   Arabayla gidilen hedef yolun ÜSTÜNDE ya da en çok 6 m kenarında olmalı; denetim bakar.
//
// KONUŞMA (konusmalar[ad]): satır dizisi, yukarıdan aşağı akar. En çok 8 satır ve 1 seçim; satır ≤ 110 harf, seçenek ≤ 60 harf.
//   { kim: 'bese', yazi: '…' }                       söz. Konuşan oyuncuysa kim: 'sen'
//   { sec: [ { yazi: 'Kırmızı.', bayrak: { kilim: 'kirmizi' }, git: 'a' }, { yazi: 'Mavi.', bayrak: { kilim: 'mavi' }, git: 'b' } ] }
//   etiket: 'a'   bu satıra dönülebilir yer adı · git: 'c' satırdan sonra oraya geç · git: 'son' konuşmayı bitir
//   bayrakVarsa   satır (ya da seçenek) yalnız sağlanınca çıkar: önceki seçimi böyle an
//   bayrak        satır söylenince kurulur
//   Oyuncu konuşmayı "Geç" ile atlayabilir: söylenmemiş seçimde İLK seçenek seçilmiş sayılır. İlk seçenek hep güvenli olmalı.
//   Seçimin iki kolu da aynı göreve sürmeli. Yalnız ileri git; geriye giden etiket yok.
//   Kişinin adı konuşma dışında gerekmez: motor kisiler'den alır. 'dayi' (Rıza Dayı) her dosyada hazırdır.
//
//   Uzun yol: 6 km'den uzun, süresiz bir ayakta oyuncu 1 km sürünce "Yolu kısalt" düğmesi çıkar, araba hedefe 700 m kala belirir. sohbet'in
//   söylenmemiş son iki satırı orada söylenir: önemli sözü sona koy, asıl bilgiyi varınca (konus) ver.
//   Tuş adı yazma ("F'ye bas", "(F)"): telefonda tuş yok. Klavyede motor kendisi " (F)" ekler.
// METİN: hitap "yeğenim", "evlat", "kardeşim". "abi", "oğlum", "kızım" ve oyuncunun adı yok. Aynı kişi üst üste üç satır söylemez.
//
// BAYRAK: bütün ilçelerde ortaktır; adı ilçeyle başlat ('hamurKilim'). Harf ve rakam; değer true ya da kısa yazı.
//   onsoz1Burada, onsoz2Burada: motor kurar. Önsözün o görevi bu ilçede oynandıysa true; başka ilçeden önsözün ortasında gelen oyuncuda false:
//   orada tanışılan kişinin adını anan sözü bununla şarta bağla, yanına { … false } ile adsız karşılığını yaz.
//
// KAYIT: localStorage 'agrida_hikaye_v1'. Her adımda yazılır. Sayfa kapanınca görev aynı adımdan sürer; oyuncu ilçenin başlangıç yerinde
//   açılır, süre yeniden hesaplanır, yük ve yolcu arabada sayılır. İlçe değişince ilçenin görevi bekler, geri gelince sürer;
//   önsöz (onsoz-1…3) bulunduğu görevin başından yeni ilçede sürer.
//
// İLÇE GÖREVLERİ: ornek/gorev-<ilçe>.js, GOREV adında tek nesne. Telefondaki Görevler sekmesinden başlar; her ilçenin listesi ayrıdır, aynı iş iki ilçede olmaz.
//   Biçim aynı: { ilce, kisiler, yerler, konusmalar, gorevler }. İlçenin hikâyesindeki kişi ve yerler adıyla kullanılabilir. Farkları:
//   · kimlik '<ilçe>-is-1'; sart, imza ve otomatik yok; hep açıktır, yeniden yapılabilir, ödül her seferinde verilir
//   · süren hikâye görevi kenarda bekler (kayıtta park), bu bitince ya da ✕ ile bırakılınca kaldığı adımdan sürer; arabada yolcu ya da yük varken başlamaz
//   · başlarken depo dolmaz (uzun yolda depo: true yaz), kurduğu bayraklar her başlayışta silinir, ilçe değişince bırakılmış sayılır
//
// SINIRLAR: aynı anda tek görev. Etkin görev bırakılabilir (baştan alınır), ara verilebilir (kaldığı yerde durur). Paraya bağlı adım yoktur.
//   Konuşma anında kişinin yanında olmak gerekir; oyuncu uzaktaysa motor yalnız hedefi gösterir. Balon, kayak, av ve şantiye kiplerinde
//   adımlar ilerlemez. Kişi en çok 6 (aynı anda görünen), topla noktası en çok 12.
//
// ÖRNEK: ornek/hikaye-dogubayazit.js (önsöz) · araclar/hikaye-ornek-icerik.mjs (bütün adım türleri).
// DENETİM: node araclar/hikaye-denetle.mjs hamur   (tarayıcısız; metin, bağlantı, yer, süre, oynatma, kaydet-aç). KIRMIZI kalmamalı.
//          node araclar/hikaye-oyna.mjs hamur -v   (oyunun gerçek bağlantı koduyla baştan sona oynar, her adımı yazar; ilçenin kendi görevleri de)
// ────────────────────────────────────────────────────────────────────

export const KAYIT_ANAHTARI = 'agrida_hikaye_v1';
export const SINIR = { yazi: 56, ad: 32, satir: 110, secenek: 60, konusma: 8, kisi: 6, topla: 12, esya: 12, odul: 1500 };
const ILCELER = ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos']; // imza ve bekleyen görev yalnız bunlarda sayılır
export const TASIT = ['arac', 'arazi', 'minibus'];          // arabayla sayılan kipler
const YURUR = ['yaya'];
export const ADIM_TURLERI = ['konus', 'telefon', 'git', 'yolcu', 'indir', 'yukle', 'bosalt', 'topla', 'islem', 'bekle', 'gez', 'sefer', 'sart', 'ver'];
const GIZLI_ADIM = new Set(['sart', 'ver']);               // sayılmaz, ekranda görünmez
export const R = { git: 14, kisiYaya: 3.4, kisiAraba: 9, binme: 13, yuk: 12, islem: 7, topla: 2.8, gez: 16 };
const KISA = { tur: ['git', 'yolcu', 'indir', 'yukle', 'bosalt', 'konus', 'islem'], yol: 6000, sur: 1000, kala: 700 }; // "Yolu kısalt" (metre)
export const HIZ = 13;                                       // m/sn: süre hesabında "normal" sürüş (47 km/sa)
export const sureHesap = (uzunluk, bolluk = 1) => Math.round(45 + (uzunluk / HIZ) * 2 * Math.max(1, bolluk));
export const ORTAK_KISILER = { dayi: { ad: 'Rıza Dayı', is: 'Eski taksici', renk: '#f2c14e', telefon: true }, sen: { ad: 'Sen', renk: '#e9e4d8' } };

const liste = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
const uzak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const kopya = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

// bayrak şartı: { ad: değer } hepsi sağlanmalı
export function bayrakUyar(sart, bayrak) {
  if (!sart) return true;
  return Object.entries(sart).every(([ad, d]) => { const v = bayrak[ad]; return d === true ? !!v : d === false ? !v : Array.isArray(d) ? d.includes(v) : v === d; });
}

// Konuşmayı satır satır yürütür. simdi: { tur: 'satir', kim, yazi } | { tur: 'sec', secenekler: [yazi…] } | null (bitti)
export function konusmaYuru(satirlar, bayrak0 = {}) {
  const yeni = {}, bayrak = { ...bayrak0 }, etiket = new Map(), secimler = []; let i = -1, simdi = null, adim = 0;
  satirlar.forEach((s, k) => { if (s.etiket) etiket.set(s.etiket, k); });
  const kur = (b) => { if (b) { Object.assign(yeni, b); Object.assign(bayrak, b); } };
  const atla = (git, varsayilan) => (git === undefined ? varsayilan : git === 'son' ? satirlar.length : etiket.get(git) ?? satirlar.length);
  function dur(k) { // k. satırdan başlayıp gösterilecek ilk satırı bul
    simdi = null;
    while (k < satirlar.length && adim++ < 200) {
      const s = satirlar[k];
      if (!bayrakUyar(s.bayrakVarsa, bayrak)) { k++; continue; }
      if (s.sec) { const L = s.sec.filter((q) => bayrakUyar(q.bayrakVarsa, bayrak)); if (!L.length) { k++; continue; } i = k; simdi = { tur: 'sec', secenekler: L.map((q) => q.yazi), L, satir: k }; return; }
      if (!s.yazi) { kur(s.bayrak); k = atla(s.git, k + 1); continue; }
      i = k; simdi = { tur: 'satir', kim: s.kim, yazi: s.yazi, satir: k }; return;
    }
  }
  dur(0);
  return {
    get simdi() { return simdi; }, bayraklar: yeni, secimler,
    ilerle() { if (simdi?.tur !== 'satir') return; const s = satirlar[i]; kur(s.bayrak); dur(atla(s.git, i + 1)); },
    sec(k) { if (simdi?.tur !== 'sec') return null; const q = simdi.L[k] ?? simdi.L[0]; secimler.push(simdi.L.indexOf(q)); kur(q.bayrak); dur(atla(q.git, i + 1)); return q; },
  };
}
// verilen seçimlerle sonuna kadar oynat (eksik seçimde ilk seçenek): kurulan bayraklar
export function konusmaSonucu(satirlar, bayrak, secimler = []) {
  const y = konusmaYuru(satirlar, bayrak); let k = 0, n = 0;
  while (y.simdi && n++ < 400) { if (y.simdi.tur === 'sec') y.sec(secimler[k++] ?? 0); else y.ilerle(); }
  return y.bayraklar;
}

const saglamYer = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, y]) => Number.isFinite(y?.x) && Number.isFinite(y?.z))); // kişi → indiği yer
export const bosKayit = () => ({ v: 1, bayrak: {}, bitti: {}, imza: {}, etkin: null, bekleyen: {}, ertele: false, secili: null, odenecek: null, onsozYer: null, yan: {}, park: null }); // yan: ilçe görevi → kaç kez yapıldı · park: o sürerken bekleyen hikâye
export function kayitCoz(yazi) { // bozuk ya da eski kayıt oyunu durdurmaz
  let k = null; try { k = typeof yazi === 'string' ? JSON.parse(yazi) : yazi; } catch {}
  const b = bosKayit(); if (!k || typeof k !== 'object' || Array.isArray(k) || k.v !== 1) return b;
  for (const ad of ['bayrak', 'bitti', 'imza', 'bekleyen']) if (k[ad] && typeof k[ad] === 'object' && !Array.isArray(k[ad])) b[ad] = k[ad];
  b.imza = Object.fromEntries(ILCELER.filter((i) => b.imza[i]).map((i) => [i, true])); // final sekiz gerçek imza ister: boş ya da tanınmayan satır sayılmaz
  b.bekleyen = Object.fromEntries(ILCELER.filter((i) => typeof b.bekleyen[i]?.id === 'string').map((i) => [i, b.bekleyen[i]]));
  if (k.etkin && typeof k.etkin.id === 'string') b.etkin = k.etkin;
  b.ertele = !!k.ertele; b.secili = typeof k.secili === 'string' ? k.secili : null;
  if (k.odenecek && Number.isFinite(k.odenecek.tl)) b.odenecek = k.odenecek;
  if (k.yan && typeof k.yan === 'object' && !Array.isArray(k.yan)) b.yan = Object.fromEntries(Object.entries(k.yan).filter(([, n]) => Number.isInteger(n) && n > 0));
  if (k.park && typeof k.park === 'object') b.park = { etkin: typeof k.park.etkin?.id === 'string' ? k.park.etkin : null, ertele: !!k.park.ertele, secili: typeof k.park.secili === 'string' ? k.park.secili : null };
  if (k.onsozYer && typeof k.onsozYer.ilce === 'string' && k.onsozYer.yer && typeof k.onsozYer.yer === 'object') b.onsozYer = { ilce: k.onsozYer.ilce, yer: saglamYer(k.onsozYer.yer) };
  return b;
}

// dunya arayüzü (hikaye.js ve sahte dünya aynı şeyleri verir):
//   konum() → { x, z, hiz (m/sn), kip, tur (sürülen aracın türü | null), darbe (toplam darbe sayacı) }
//   tasitYeri(kip) → { x, z } | null      o kipin park ettiği/sürdüğü araç
//   yer(y, neSorulur) → { x, z, yon, ad, r } | null   koy ve kenar çözümü ('kisi' | 'arac'); null: henüz hazır değil
//   yol(a, b) → metre | null              yol ağıyla uzunluk (null: hesaplanamadı)
//   yolaUzak(yer) → arabanın çıkabildiği en yakın yola metre (araca kapalı çarşıdaki kişi için "Arabadan in" daha uzakta çıkar)
//   ilceYolu(ilce) → { x, z, ad, ilceAd, kilitli, harita } | null  öbür ilçeye geçiş yeri (kilitli: ilçe daha açılmadı · harita: açık yol yok, haritadan geçilir)
//   ilceAcik(ilce) → ilçe oyuncuya açık mı (yoksa hepsi açık sayılır)
//   depoDoldur() · klavye() → tuş adı yazılsın mı (telefonda hayır)
//   konusma({ tur: 'yuz' | 'telefon', id, kisi, kisiler, satirlar, bayrak }, bitti(secimler)) → true: başladı
//   konusuyorMu() → konuşma ekranda mı (motorun kilitlenmemesi için)
//   altyazi({ kim, ad, renk, yazi }) · bildir(yazi) · odul(tl, gorev) · ses(ad)
//   yaziVar() → alt yazı ya da görev kartı hâlâ ekranda mı (telefon onu bekler)
//   kisaltir → true: dünya "Yolu kısalt"ı yapabiliyor (motor.kisalt() yeri verir, iş bitince motor.kisaldi())
//   vardiyaKapat() → [kapanan işlerin adı] · mesgul() → başka bir iş açık mı (öneri gösterilmez)
//   aracVar(tur) → bu araç türü oyunda var mı · emanetYenile(tur) → emaneti yeniden ver
//   sahne(s)  bildirimsel sahne: { kisiler: [{ id, kisi, x, z, yon, hedefte }], emanet, hava, mevsim, yuk, telefon, noktalar, yigin, esya, binen }
//   kaydet(kayit) · bitti({ gorev, odul, imza, neden })
export function motorKur({ dunya, ilce, icerik = null, ana = null, onsoz = null, yan = null, kayit = null }) {
  const S = kayitCoz(kayit), G = new Map(), ONSOZ = [];
  let mesgul = 0, mesgulSn = 0, sira = 0, durumNesne = null, durumT = 0, bosSn = 0, sonSahne = '', eylemNesne = null, kapandi = false, yerler = new Map(), sohbetT = 0, uyariT = 0;

  // ---- görevler ----
  const ekle = (g, ic, kaynak) => { if (g?.id && !G.has(g.id)) G.set(g.id, { ...g, ic, kaynak }); };
  const O = icerik?.onsoz?.gorevler?.length ? { ...icerik, ...icerik.onsoz, kisiler: { ...icerik.kisiler, ...icerik.onsoz.kisiler }, yerler: { ...icerik.yerler, ...icerik.onsoz.yerler }, konusmalar: { ...icerik.konusmalar, ...icerik.onsoz.konusmalar } } : onsoz;
  for (const g of O?.gorevler ?? []) { ekle(g, O, 'onsoz'); ONSOZ.push(g.id); }
  for (const g of icerik?.gorevler ?? []) ekle(g, icerik, 'ilce');
  for (const g of ana?.gorevler ?? []) ekle(g, ana, 'ana');
  for (const g of yan?.gorevler ?? []) ekle(g, yan, 'yan'); // telefondaki ilçe görevleri
  const kisiBilgi = (g, id) => g?.ic.kisiler?.[id] ?? icerik?.kisiler?.[id] ?? O?.kisiler?.[id] ?? ana?.kisiler?.[id] ?? ORTAK_KISILER[id] ?? null;
  const onsozBitti = () => ONSOZ.every((id) => S.bitti[id]);
  const onsozYeri = () => { for (const n of [1, 2]) S.bayrak[`onsoz${n}Burada`] = S.bitti[`onsoz-${n}`]?.ilce === ilce; }; // önsözün ortasında ilçe değişince: orada tanışılan kişi burada anılmaz
  const sartUyar = (s) => !s || (liste(s.bitti).every((id) => S.bitti[id]) && bayrakUyar(s.bayrak, S.bayrak) && Object.keys(S.imza).length >= (s.imza ?? 0) && liste(s.ilce).every((i) => dunya.ilceAcik?.(i) !== false));
  function adaylar() { // başlatılabilecek görevler
    if (!onsozBitti()) { const id = ONSOZ.find((q) => !S.bitti[q]); return id ? [G.get(id)] : []; }
    return [...G.values()].filter((g) => g.kaynak !== 'onsoz' && g.kaynak !== 'yan' && !S.bitti[g.id] && sartUyar(g.sart));
  }

  // ---- yerler ----
  function yerCoz(g, ref, tur = 'arac') { // dünyadaki kesin yer (bir kez çözülür)
    if (!ref) return null;
    let y = ref;
    if (typeof ref === 'string') {
      y = g.ic.yerler?.[ref] ?? icerik?.yerler?.[ref];
      if (!y) return kisiBilgi(g, ref) ? kisiYeri(g, ref) : null;
    } else if (ref.yer) { const b = yerCoz(g, ref.yer, tur); return b && { ...b, ad: ref.ad ?? b.ad, r: ref.r ?? b.r }; }
    const a = `${tur}|${y.koy ?? ''}|${y.x ?? ''}|${y.z ?? ''}|${y.kenar ? 1 : 0}`;
    let c = yerler.get(a);
    if (!c) { c = dunya.yer ? dunya.yer(y, tur) : Number.isFinite(y.x) ? y : null; if (!c) return null; yerler.set(a, c); }
    return { x: c.x, z: c.z, yon: c.yon ?? y.yon ?? 0, ad: y.ad ?? c.ad, r: y.r ?? c.r };
  }
  let yerDerin = 0;
  function kisiYeri(g, id) { // kişinin şimdi durduğu yer (null: ortada yok)
    if (yerDerin > 4) return null; yerDerin++; try { return kisiYeri2(g, id); } finally { yerDerin--; } // yeri birbirine bağlı kişiler (a: 'b', b: 'a') oyunu kilitlemesin
  }
  function kisiYeri2(g, id) {
    const E = S.etkin, benim = E && E.id === g.id && yerDerin < 4;
    if (benim) {
      if (E.yerlesim?.[id]) return E.yerlesim[id];
      for (let i = Math.min(E.adim, g.adimlar.length - 1); i >= 0; i--) { const k = g.adimlar[i].kisiler; if (k && id in k && bayrakUyar(g.adimlar[i].bayrakVarsa, S.bayrak)) return k[id] === null ? null : yerCoz(g, k[id], 'kisi'); }
    }
    const b = kisiBilgi(g, id); return b?.yer && (!b.ilce || b.ilce === ilce) ? yerCoz(g, b.yer, 'kisi') : null;
  }
  const gorevKisileri = (g) => { const K = new Set(); if (g.veren) K.add(g.veren); for (const a of g.adimlar) { for (const k of liste(a.kisi)) K.add(k); for (const k of Object.keys(a.kisiler ?? {})) K.add(k); } return [...K].filter((k) => !kisiBilgi(g, k)?.telefon && k !== 'sen'); };

  // ---- etkin görev ----
  const gorev = () => (S.etkin ? G.get(S.etkin.id) ?? null : null);
  const adimAl = () => { const g = gorev(); return g ? g.adimlar[S.etkin.adim] ?? null : null; };
  const kaydet = () => { try { dunya.kaydet?.(S); } catch {} };
  // karttaki "3/9": yapılanlar (E.gecti) + bugünkü bayraklarla buradan sona kalanlar. Seçilmeyen kolun adımları sayılmaz; henüz yapılmamış seçimde ilk seçenek sayılır
  const atlaNereye = (g, i, b) => { const a = g.adimlar[i], h = bayrakUyar(a.bayrakVarsa, b) ? a.git : a.degilse, k = h === undefined ? -1 : g.adimlar.findIndex((q) => q.id === h); return k > i ? k : i + 1; };
  const seferYok = (a) => a.tur === 'sefer' && !dunya.aracVar?.('otobus'); // oyunda otobüs yok
  let sayAd = '', sayi = { adim: 0, adimSayisi: 0 };
  function adimSay(g) {
    const E = S.etkin, ad = `${E.id}/${E.adim}/${Object.keys(S.bayrak).length}`; if (ad === sayAd) return sayi; sayAd = ad;
    if (E.gecti?.at(-1) !== E.adim) E.gecti = g.adimlar.map((_, i) => i).filter((i) => i <= E.adim && !GIZLI_ADIM.has(g.adimlar[i].tur)); // eski kayıt
    const b = { ...S.bayrak }; let n = 0;
    for (let i = E.adim, k = 0; i < g.adimlar.length && k < 300; k++) {
      const a = g.adimlar[i]; if (a.tur === 'sart') { i = atlaNereye(g, i, b); continue; }
      if (i++ !== E.adim && (!bayrakUyar(a.bayrakVarsa, b) || seferYok(a))) continue; if (a.tur === 'ver') { Object.assign(b, a.bayrak); continue; }
      n++; if (a.konusma) Object.assign(b, konusmaSonucu(g.ic.konusmalar?.[a.konusma] ?? [], b)); if (a.memnuniyet) b[`${g.id}-memnun`] = true; Object.assign(b, a.bitince?.bayrak);
    }
    return (sayi = { adim: E.gecti.length, adimSayisi: E.gecti.length + Math.max(0, n - 1) });
  }
  const burada = (a) => !a?.ilce || a.ilce === ilce;
  const oku = (a, ad) => a?.[ad] ?? gorev()?.[ad];

  function baslat(id) {
    const g = G.get(id); if (!g || S.bitti[id] || S.etkin) return false;
    S.ertele = false; S.secili = null; bosSn = 0;
    S.etkin = { id, kaynak: g.kaynak, ilce, adim: 0, say: g.adimlar.length, evre: 0, sayac: 0, ilerleme: [], binen: [], yuk: null, yerlesim: g.kaynak === 'onsoz' && S.onsozYer?.ilce === ilce ? kopya(S.onsozYer.yer) : {}, kalan: null, sure: 0, kaldi: false, tasit: null, sohbet: 0, darbe: 0, gecti: [] };
    adimGir(0); return true;
  }
  function adimGir(i) {
    const g = gorev(), E = S.etkin; if (!g) return;
    for (let n = 0; n < 200; n++) {
      if (i >= g.adimlar.length) { E.adim = g.adimlar.length; gorevBitir(g); return; }
      const a = g.adimlar[i];
      if (!bayrakUyar(a.tur === 'sart' ? null : a.bayrakVarsa, S.bayrak)) { i++; continue; }
      if (a.tur === 'sart') { i = atlaNereye(g, i, S.bayrak); continue; }
      if (a.tur === 'ver') { Object.assign(S.bayrak, a.bayrak ?? {}); if (a.bildir) dunya.bildir?.(a.bildir); i++; continue; }
      if (seferYok(a)) { i++; continue; }
      break;
    }
    const a = g.adimlar[i];
    Object.assign(E, { adim: i, evre: 0, sayac: 0, ilerleme: [], kaldi: false, sohbet: 0, _soz: 0, gecti: [...(E.gecti ?? []).filter((q) => q < i), i] }); sayAd = ''; sureKur(a); sohbetT = 0; uyariT = 0;
    for (const k in a.kisiler ?? {}) delete E.yerlesim[k]; // inen yolcunun yeri: yeni adım başka yer söylüyorsa o geçer
    if (burada(a) && ['yolcu', 'indir', 'yukle', 'bosalt', 'sefer'].includes(a.tur)) vardiya();
    if (a.depo || (i === 0 && burada(a) && g.kaynak !== 'yan')) { E.bidon = 0; dunya.depoDoldur?.(); }
    kaydet(); tazele();
  }
  function vardiya() { const L = dunya.vardiyaKapat?.() ?? []; if (L.length) dunya.bildir?.(`${L.join(' ve ')} kapandı: önce ${gorev()?.kaynak === 'yan' ? 'bu görev' : 'hikâye işi'}`); }
  function sureKur(a) { const E = S.etkin; E.kalan = null; E.sure = 0; if (Number.isFinite(a?.sure)) E.kalan = E.sure = a.sure; }
  function adimBitir() {
    const g = gorev(), a = adimAl(); if (!a) return;
    if (a.bitince?.bayrak) Object.assign(S.bayrak, a.bitince.bayrak);
    if (a.bitince?.bildir) dunya.bildir?.(a.bitince.bildir);
    if (a.bitince?.soz) soz(g, a.bitince.soz);
    adimGir(S.etkin.adim + 1);
  }
  function odulBul(g) { const s = (g.odulSec ?? []).find((q) => bayrakUyar(q.bayrakVarsa, S.bayrak)); return { tl: Math.max(0, Math.round((s ? s.odul : g.odul) ?? 0)), neden: s?.neden ?? null }; }
  // ilçe görevi (telefondan, kaynak 'yan'): süren hikâye görevi kenara konur, sonra kaldığı adımdan sürer
  const yanMi = () => gorev()?.kaynak === 'yan';
  const yanEngel = () => { const E = S.etkin; return mesgul ? 'Önce konuşmayı bitir' : E && !yanMi() && E.binen.length ? 'Önce arabandaki yolcuyu bırak' : E && !yanMi() && E.yuk ? 'Önce arabandaki yükü bırak' : null; };
  function yanBaslat(id) {
    const g = G.get(id); if (g?.kaynak !== 'yan' || yanEngel()) return false;
    if (!yanMi()) S.park = { etkin: S.etkin, ertele: S.ertele, secili: S.secili };
    for (const a of g.adimlar) for (const b of [a.bayrak, a.bitince?.bayrak, ...(g.ic.konusmalar?.[a.konusma] ?? []).flatMap((s) => [s.bayrak, ...(s.sec ?? []).map((q) => q.bayrak)]), { [`${id}-memnun`]: 1 }]) for (const k in b ?? {}) delete S.bayrak[k]; // önceki seferin seçimleri
    S.etkin = null; const oldu = baslat(id); if (oldu) vardiya(); return oldu;
  }
  function parktanAl() { const p = S.park; S.park = null; S.etkin = p?.etkin ?? null; S.ertele = !!p?.ertele; S.secili = p?.secili ?? null; bosSn = 0; durumNesne = null; }
  function yanBitir(g) { // ödül sırası gorevBitir'deki gibi: önce yazılır, sonra ödenir, sonra silinir
    const { tl, neden } = odulBul(g); S.yan[g.id] = (S.yan[g.id] ?? 0) + 1; S.odenecek = tl > 0 ? { id: g.id, ad: g.ad, tl } : null; parktanAl(); kaydet();
    odemeYap(); dunya.bitti?.({ gorev: g, odul: tl, imza: false, neden }); etkinAl(); kaydet(); tazele();
  }
  function gorevBitir(g) {
    if (g.kaynak === 'yan') { yanBitir(g); return; }
    const { tl, neden } = odulBul(g), yeniImza = !!g.imza && !S.imza[ilce];
    // önce "bitti ve ödenecek" yazılır, sonra ödenir, sonra silinir: sayfa tam bu anda kapansa ödül ne yok olur ne iki kez verilir
    S.bitti[g.id] = { t: Date.now(), ilce, odul: tl }; if (g.imza) S.imza[g.kaynak === 'ana' ? g.imzaIlce ?? ilce : ilce] = true;
    if (g.kaynak === 'onsoz') onsozYeri();
    S.onsozYer = g.kaynak === 'onsoz' && !onsozBitti() ? { ilce, yer: kopya(S.etkin.yerlesim ?? {}) } : null; // önsözde inen kişi sonraki görevde de indiği yerdedir
    S.etkin = null; S.odenecek = tl > 0 ? { id: g.id, ad: g.ad, tl } : null; kaydet();
    odemeYap(); dunya.bitti?.({ gorev: g, odul: tl, imza: yeniImza, neden });
    bosSn = 0; const s = G.get(ONSOZ.find((id) => !S.bitti[id])); if (g.kaynak === 'onsoz' && s) { baslat(s.id); return; } // önsözde ara yok (emanet araba da geri alınıp yeniden verilmez)
    bekleyenAl(); tazele(); if (g.kaynak === 'onsoz') dunya.onsozBitti?.();
  }
  function odemeYap() { const o = S.odenecek; if (!o) return; try { dunya.odul?.(o.tl, { id: o.id, ad: o.ad }); } catch {} S.odenecek = null; kaydet(); }

  // ---- konuşma ----
  const soz = (g, s) => { const b = kisiBilgi(g, s.kim); dunya.altyazi?.({ kim: s.kim, ad: b?.ad ?? '', renk: b?.renk ?? '#f2c14e', yazi: s.yazi }); };
  function konusmaAc(g, a, tur, sonra) {
    const satirlar = g.ic.konusmalar?.[a.konusma];
    if (!satirlar?.length) { sonra(); return true; } // metin yoksa oyun durmaz (denetim yakalar)
    const no = ++sira, kisiler = {}; for (const s of satirlar) if (s.kim) kisiler[s.kim] = kisiBilgi(g, s.kim) ?? { ad: s.kim }; kisiler.sen = ORTAK_KISILER.sen;
    const bayrak = { ...S.bayrak }; mesgul = no; mesgulSn = 0;
    const basladi = dunya.konusma({ tur, id: a.konusma, kisi: liste(a.kisi)[0], kisiler, satirlar, bayrak, yer: tur === 'yuz' ? kisiYeri(g, liste(a.kisi)[0]) : null, arabada: S.etkin?.binen.includes(liste(a.kisi)[0]) ? S.etkin.tasit ?? 'arac' : null }, (secimler = []) => {
      if (mesgul !== no) return; mesgul = 0; // eski ya da ikinci kez gelen yanıt sayılmaz
      Object.assign(S.bayrak, konusmaSonucu(satirlar, bayrak, secimler)); sonra();
    });
    if (basladi === false && mesgul === no) { mesgul = 0; return false; }
    return true;
  }
  function yolSohbeti(g, a, dt, hareketli) { // yolda alt yazı: ilk söz 3 sn sonra, sonrakiler satırın okunma süresi kadar arayla; önceki adımın sözü ekrandaysa bitmesini bekler
    const E = S.etkin, L = a.sohbet; if (!L?.length || E.sohbet >= L.length || !hareketli) return;
    sohbetT -= dt; if (E.sohbet === 0 && !E._soz) { E._soz = 1; sohbetT = 3; }
    if (sohbetT > 0 || dunya.yaziVar?.()) return;
    while (E.sohbet < L.length && !bayrakUyar(L[E.sohbet].bayrakVarsa, S.bayrak)) E.sohbet++;
    const s = L[E.sohbet++]; if (!s) return; soz(g, s); sohbetT = 2.6 + s.yazi.length * 0.075 + (L[E.sohbet]?.ara ?? 0);
  }

  // ---- F eylemi: { yazi, x, z, r, yap } | null. hikaye.js tek bir etkileşim kaydıyla gösterir ----
  const eylemKur = (yazi, yer, r, yap) => { eylemNesne = { yazi, x: yer.x, z: yer.z, r, yap }; };

  // ---- adım mantığı: { yazi, hedef, oran } döner ----
  function adimYurut(g, a, K, dt) {
    const E = S.etkin, tasitta = TASIT.includes(K.kip), yaya = YURUR.includes(K.kip), dur = K.hiz < 1.6;
    if (!burada(a)) { const y = dunya.ilceYolu?.(a.ilce) ?? null; return { yazi: !y?.ilceAd ? 'Öbür ilçeye geç' : y.kilitli ? `${y.ilceAd} kilitli: haritadan açabilirsin` : y.harita ? `${y.ilceAd} ilçesine haritadan geç` : `${y.ilceAd} ilçesine geç`, hedef: y?.kilitli || y?.harita ? null : y }; }
    // gereken araç
    const gerek = liste(oku(a, 'arac')).filter((t) => dunya.aracVar?.(t) !== false), yanlis = gerek.length && tasitta && K.tur && !gerek.includes(K.tur);
    if (yanlis && !['konus', 'telefon', 'topla'].includes(a.tur)) {
      if (dur) eylemKur(oku(a, 'aracYazi') ?? 'Emanet araca geç', K, 4, () => dunya.emanetYenile?.(gerek[0]));
      return { yazi: oku(a, 'aracYazi') ?? 'Bu iş için emanet aracı al', hedef: { x: K.x, z: K.z, ad: 'Emanet araç' } };
    }
    const arabaya = (yer) => { const t = dunya.tasitYeri?.(E.tasit ?? (gerek.includes('kesif') ? 'arazi' : 'arac')); return t ? { ...t, ad: 'Araba' } : yer; };
    if (E.kaldi) { eylemKur('Yeniden dene', K, 4, yenidenDene); return { yazi: 'Süre doldu. Yeniden dene', hedef: yerCoz(g, liste(a.yer)[0]) }; }

    const inilir = (y, d) => tasitta && d <= Math.max(30, (dunya.yolaUzak?.(y) ?? 0) + 14); // yürünecek yere arabayla gelindi: buradan sonrası yaya
    switch (a.tur) {
      case 'konus': {
        const id = liste(a.kisi)[0], b = kisiBilgi(g, id), ad = b?.ad ?? '', yolcu = E.binen.includes(id);
        if (yolcu) { // arabada oturuyor: durunca ya da arabanın yanındayken konuşulur
          const t = tasitta ? K : arabaya(null), yan = !t || uzak(K, t) <= 9; if (!yan) return { yazi: `Arabaya dön: ${ad} bekliyor`, hedef: t };
          if ((tasitta && dur) || yaya) eylemKur(`${ad} ile konuş`, K, R.kisiAraba, () => konusmaAc(g, a, 'yuz', adimBitir)); return { yazi: a.yazi ?? `${ad} ile konuş`, hedef: null };
        }
        const y = kisiYeri(g, id); if (!y) return { yazi: a.yazi ?? `${ad} ile konuş`, hedef: null };
        const d = uzak(K, y); if ((yaya && d <= R.kisiYaya) || (tasitta && dur && d <= R.kisiAraba)) eylemKur(`${ad} ile konuş`, y, R.kisiAraba, () => konusmaAc(g, a, 'yuz', adimBitir));
        if (!eylemNesne && inilir(y, d)) return { yazi: `Arabadan in, ${ad} ile konuş`, hedef: { x: y.x, z: y.z, ad, kisi: true } };
        return { yazi: a.yazi ?? `${ad} ile konuş`, hedef: { x: y.x, z: y.z, ad, kisi: true } };
      }
      case 'telefon': {
        const ad = kisiBilgi(g, liste(a.kisi)[0] ?? 'dayi')?.ad ?? 'Telefon', ac = () => { const e = E.evre; E.evre = 1; if (!konusmaAc(g, { ...a, kisi: liste(a.kisi)[0] ?? 'dayi' }, 'telefon', adimBitir)) { E.evre = e; E.sayac = 4; } };
        if (E.sayac <= 1.2 && dunya.yaziVar?.()) return { yazi: 'Telefon birazdan çalacak', hedef: null }; // önceki söz ve "Görev tamam" kartı ekrandan kalkmadan çalmaz
        if (tasitta || yaya) { E.sayac += dt; if (E.sayac > 1.2) { eylemKur('Telefonu aç', K, 4, ac); if (E.sayac > 9) ac(); } }
        return { yazi: a.yazi ?? `${ad} arıyor. Telefonu aç`, hedef: null, telefon: E.sayac > 1.2 ? { kisi: ad, ac } : null };
      }
      case 'git': case 'indir': case 'yolcu': {
        const kimler = a.tur === 'git' ? [] : liste(a.kisi), ilk = kimler[0], ad = ilk ? kisiBilgi(g, ilk)?.ad ?? '' : '';
        if (a.tur === 'yolcu' && !kimler.every((k) => E.binen.includes(k))) { // bindir
          const k = kimler.find((q) => !E.binen.includes(q)), y = kisiYeri(g, k), kad = kisiBilgi(g, k)?.ad ?? '';
          if (!y) { E.binen.push(k); return { yazi: a.yazi ?? `${kad} yolcun`, hedef: null }; }
          if (tasitta && dur && uzak(K, y) <= R.binme) { E.binen.push(k); E.tasit = K.kip; E.darbe = K.darbe ?? 0; E._soz = 0; dunya.ses?.('kapi'); kaydet(); tazele(); return { yazi: a.yazi ?? `${kad} bindi`, hedef: yerCoz(g, a.yer) }; }
          const t = arabaya(null);
          if (!tasitta) return { yazi: t && uzak(t, y) <= R.binme ? 'Arabaya bin' : `Arabayı getir: ${kad} bekliyor`, hedef: t ?? y };
          return { yazi: `${kad} binecek: yanında dur`, hedef: { x: y.x, z: y.z, ad: kad, kisi: true } };
        }
        if (!a.yer) { adimBitir(); return null; } // yalnız binmek ya da yalnız öbür ilçeye geçmek
        const y = yerCoz(g, a.yer); if (!y) return { yazi: a.yazi ?? 'Yol tarifi hazırlanıyor', hedef: null };
        if (kimler.length || E.binen.length || E.yuk) { // yolcu ve yük hangi arabadaysa o
          if (tasitta && !E.tasit) E.tasit = K.kip;
          if (!tasitta && a.kip !== 'yaya') { return { yazi: `Arabaya dön${ad ? `: ${ad} bekliyor` : ''}`, hedef: arabaya(y) }; }
          if (tasitta && E.tasit && K.kip !== E.tasit) return { yazi: `Öbür arabaya geç${ad ? `: ${ad} orada` : ''}`, hedef: arabaya(y) };
          if (a.memnuniyet && (K.darbe ?? 0) > E.darbe) { E.sars = (E.sars ?? 0) + (K.darbe - E.darbe); E.darbe = K.darbe; }
        }
        yolSohbeti(g, a, dt, tasitta || yaya);
        const r = a.r ?? y.r ?? R.git, d = uzak(K, y), icte = d <= r, tasitGerek = kimler.length || a.kip === 'arac', durGerek = a.dur || kimler.length;
        const hedef = { x: y.x, z: y.z, ad: y.ad ?? a.ad ?? 'Hedef' }, yazi = a.yazi ?? (kimler.length ? `${ad} yolcun: ${hedef.ad}` : `${hedef.ad} yerine git`);
        if (a.kip === 'yaya' && inilir(y, d)) return { yazi: 'Arabadan in', hedef };
        if (!icte) return { yazi, hedef };
        if (!tasitta && !yaya && K.kip !== 'binek') return { yazi, hedef };
        if (tasitGerek && !tasitta) return { yazi: 'Buraya arabayla gel', hedef };
        if (a.kip === 'yaya' && !yaya) return { yazi: 'Arabadan in', hedef };
        if (durGerek && !dur) return { yazi: 'Burada dur', hedef };
        if (kimler.length) {
          E.binen = E.binen.filter((k) => !kimler.includes(k)); if (!E.binen.length) E.tasit = null;
          kimler.forEach((k, i) => { const in0 = yerCoz(g, a.inis ?? { ...y, kenar: true }, 'kisi') ?? y; E.yerlesim[k] = { x: in0.x + i * 0.9, z: in0.z + i * 0.5, yon: in0.yon ?? 0 }; });
          if (a.memnuniyet) S.bayrak[`${g.id}-memnun`] = (E.sars ?? 0) < (a.sarsinti ?? 4); E.sars = 0;
          dunya.ses?.('kapi');
        } else if (a.memnuniyet) { S.bayrak[`${g.id}-memnun`] = (E.sars ?? 0) < (a.sarsinti ?? 4); E.sars = 0; }
        adimBitir(); return null;
      }
      case 'yukle': case 'bosalt': {
        const y = yerCoz(g, a.yer), yuk = a.tur === 'yukle' ? a.yuk : E.yuk ?? a.yuk, n = yuk?.adet ?? 1, sn = a.sn ?? Math.min(8, 2 + n * 0.6), ne = yuk?.ad ?? 'yük';
        if (!y) return { yazi: a.yazi ?? 'Yol tarifi hazırlanıyor', hedef: null };
        const t = tasitta && (!E.tasit || a.tur === 'yukle' || K.kip === E.tasit) ? K : arabaya(null), hedef = { x: y.x, z: y.z, ad: y.ad ?? 'Yük yeri' }, r = a.r ?? R.yuk, yakin = uzak(K, y) <= r + (yaya ? 4 : 0), aracYakin = t && uzak(t, y) <= r + 3, fiil = a.tur === 'yukle' ? 'yükle' : 'indir';
        if (E.evre === 1) {
          if (!yakin || !aracYakin || (tasitta && !dur)) { E.evre = 0; E.sayac = 0; return { yazi: `Yarım kaldı: ${hedef.ad} yanında dur`, hedef }; }
          E.sayac += dt; if (E.sayac < sn) return { yazi: a.tur === 'yukle' ? `Yükleniyor: ${ne}` : `İndiriliyor: ${ne}`, hedef, oran: E.sayac / sn };
          E.yuk = a.tur === 'yukle' ? kopya(yuk) : null; if (a.tur === 'yukle') { E.tasit = tasitta ? K.kip : E.tasit ?? 'arac'; E.darbe = K.darbe ?? 0; } else if (!E.binen.length) E.tasit = null; dunya.ses?.('yuk'); adimBitir(); return null;
        }
        if (a.tur === 'bosalt' && tasitta && E.tasit && K.kip !== E.tasit) return { yazi: 'Yük öbür arabada', hedef: t ? { x: t.x, z: t.z, ad: 'Araba' } : hedef };
        if (!aracYakin && !tasitta) return { yazi: uzak(K, y) > 40 && t ? 'Arabaya dön' : 'Arabayı yanaştır', hedef: t ? { x: t.x, z: t.z, ad: 'Araba' } : hedef };
        if (yakin && aracYakin && (yaya || dur)) eylemKur(a.eylem ?? `${ne.charAt(0).toLocaleUpperCase('tr-TR') + ne.slice(1)}: ${fiil}`, y, r + 6, () => { E.evre = 1; E.sayac = 0; });
        return { yazi: yakin && !dur ? 'Burada dur' : (yakin ? a.eylem : null) ?? a.yazi ?? (yakin ? `${ne.charAt(0).toLocaleUpperCase('tr-TR') + ne.slice(1)}: ${fiil}` : `${hedef.ad}: ${ne} ${fiil}`), hedef };
      }
      case 'islem': {
        const y = yerCoz(g, a.yer), sn = a.sn ?? 6, r = a.r ?? R.islem; if (!y) return { yazi: a.yazi ?? 'Yol tarifi hazırlanıyor', hedef: null };
        const hedef = { x: y.x, z: y.z, ad: y.ad ?? 'Hedef' }, d = uzak(K, y), yazi = a.yazi ?? a.eylem, uygun = a.kip === 'yaya' ? yaya : yaya || (tasitta && dur), rr = tasitta ? r + 5 : r;
        if (E.evre === 1) {
          if (d > rr + 5 || !(yaya || tasitta)) { E.evre = 0; E.sayac = 0; return { yazi: `Yarım kaldı. ${a.eylem}`.slice(0, SINIR.yazi), hedef }; }
          E.sayac += dt; if (E.sayac < sn) return { yazi: a.surerken ?? 'Bekle, sürüyor', hedef, oran: E.sayac / sn };
          dunya.ses?.('islem'); adimBitir(); return null;
        }
        if (a.kip === 'yaya' && inilir(y, d)) return { yazi: 'Arabadan in', hedef };
        if (d <= rr && uygun) eylemKur(a.eylem, y, rr + 2, () => { E.evre = 1; E.sayac = 0; });
        return { yazi: d <= rr && !uygun ? (a.kip === 'yaya' ? 'Arabadan in' : 'Burada dur') : yazi, hedef };
      }
      case 'topla': case 'gez': case 'sefer': {
        const L = a.yerler ?? [], topla = a.tur === 'topla', sirali = a.sirali || a.tur === 'sefer', durGerek = a.dur || a.tur === 'sefer', r0 = topla ? R.topla : R.gez; let en = null;
        for (let i = 0; i < L.length; i++) { if (E.ilerleme.includes(i)) continue; const y = yerCoz(g, L[i], topla ? 'kisi' : 'arac'); if (!y) continue; const d = uzak(K, y); if (!en || d < en.d) en = { i, y, d }; if (sirali) break; }
        const say = `${E.ilerleme.length}/${L.length}`;
        if (!en) { if (E.ilerleme.length >= L.length) { adimBitir(); return null; } return { yazi: a.yazi ?? 'Yol tarifi hazırlanıyor', hedef: null }; }
        const al = () => { if (E.ilerleme.includes(en.i)) return; E.ilerleme.push(en.i); dunya.ses?.(topla ? 'al' : 'varis'); if (L[en.i].soz) soz(g, L[en.i].soz); if (E.ilerleme.length >= L.length) adimBitir(); else { kaydet(); tazele(); } };
        const hedef = { x: en.y.x, z: en.y.z, ad: en.y.ad ?? a.ad ?? 'Hedef' }, yazi = `${a.yazi ?? (topla ? `${a.ad ?? 'Eşya'} topla` : 'Yerlere uğra')} (${say})`;
        if ((topla || a.kip === 'yaya') && inilir(en.y, en.d)) return { yazi: 'Arabadan in', hedef, oran: E.ilerleme.length / L.length };
        if (en.d > (L[en.i].r ?? a.r ?? (topla ? r0 : en.y.r ?? r0))) return { yazi, hedef, oran: E.ilerleme.length / L.length };
        if (topla) { if (!yaya) return { yazi: 'Arabadan in', hedef }; eylemKur(a.eylem ?? `${a.ad ?? 'Eşya'} al`, en.y, R.topla + 1, al); return { yazi, hedef }; }
        if (!(tasitta || yaya || K.kip === 'binek') || (a.kip === 'yaya' && !yaya)) return { yazi: a.kip === 'yaya' ? 'Buraya yürüyerek gel' : yazi, hedef };
        if (durGerek && !dur) return { yazi: 'Burada dur', hedef };
        al(); return null;
      }
      case 'bekle': {
        const y = a.yer ? yerCoz(g, a.yer) : null, sn = a.sn ?? 5, hedef = y && { x: y.x, z: y.z, ad: y.ad ?? 'Hedef' };
        if (y && a.kip === 'yaya' && inilir(y, uzak(K, y))) return { yazi: 'Arabadan in', hedef };
        if (y && uzak(K, y) > (a.r ?? y.r ?? R.git)) return { yazi: a.yazi && (!y.ad || uzak(K, y) < 80) ? a.yazi : `${hedef.ad} yanında bekle`, hedef }; // sayfa yeniden açıldıysa uzaktadır
        if (a.kip === 'yaya' && !yaya) return { yazi: tasitta ? 'Arabadan in' : a.yazi ?? 'Biraz bekle', hedef };
        E.sayac += dt; if (E.sayac >= sn) { adimBitir(); return null; }
        return { yazi: a.yazi ?? 'Biraz bekle', hedef, oran: E.sayac / sn };
      }
      default: adimBitir(); return null; // bilinmeyen tür oyunu durdurmaz (denetim yakalar)
    }
  }

  // ---- öneri: etkin görev yokken sıradaki kişi ----
  function oneri(K, dt) {
    const L = adaylar(); if (!L.length) return null;
    const tasitta = TASIT.includes(K.kip), yaya = YURUR.includes(K.kip); bosSn += dt;
    for (const g of L) { // yanındaki kişiden görev al (ertelenmiş olsa da)
      const y = g.veren && !kisiBilgi(g, g.veren)?.telefon ? kisiYeri(g, g.veren) : null; if (!y) continue; const d = uzak(K, y);
      if ((yaya && d <= R.kisiYaya) || (tasitta && K.hiz < 1.6 && d <= R.kisiAraba)) { eylemKur(`${kisiBilgi(g, g.veren).ad} ile konuş`, y, R.kisiAraba, () => { if (!baslat(g.id)) return; const a = adimAl(); if (a?.tur === 'konus' && liste(a.kisi)[0] === g.veren) konusmaAc(gorev(), a, 'yuz', adimBitir); }); break; }
    }
    if (S.ertele) return null;
    const oto = L.find((g) => g.kaynak === 'onsoz' || g.otomatik || kisiBilgi(g, g.veren)?.telefon);
    if (oto && (tasitta || yaya) && (oto.kaynak === 'onsoz' || (bosSn > 12 && !dunya.mesgul?.()))) { baslat(oto.id); return null; }
    if (dunya.mesgul?.()) return null;
    const g = L.find((q) => q.id === S.secili) ?? L.find((q) => q !== oto) ?? null; if (!g) return null;
    const b = kisiBilgi(g, g.veren), y = kisiYeri(g, g.veren); if (!b || !y) return null;
    return { ad: 'Dayının Defteri', yazi: `${b.ad} seni bekliyor`, hedef: { x: y.x, z: y.z, ad: b.ad, kisi: true }, oneri: true };
  }

  // ---- bildirimsel sahne: dünya farkı kendisi uygular; kayıttan açılınca da aynı sahne kurulur ----
  const bozukYer = (g, E) => { const b = g.adimlar.slice(0, E.adim + 1).reverse().find((q) => q.bozukAraba !== undefined && bayrakUyar(q.bayrakVarsa, S.bayrak))?.bozukAraba, y = b && yerCoz(g, b), kay = b && (typeof b === 'string' ? b : b.yer) ? g.ic.yerler?.[b.yer ?? b] ?? icerik?.yerler?.[b.yer ?? b] : null; return y ? { ...y, arac: b.arac ?? kay?.arac ?? null, renk: b.renk ?? kay?.renk ?? null } : null; };
  const esyalar = (g, E) => (g.adimlar.slice(0, E.adim + 1).reverse().find((q) => q.esya !== undefined && bayrakUyar(q.bayrakVarsa, S.bayrak))?.esya ?? []).slice(0, SINIR.esya);
  // önündeki kar yığınları (islem adımında yigin: 'kar'): ilki sıradaki. Şartı daha belli olmayan (seçimi yapılmamış) adımınki de görünür; biten adımınki kalkar
  function yiginlar(g, E) {
    const L = []; for (let i = E.adim; i < g.adimlar.length && L.length < 4; i++) { const q = g.adimlar[i]; if (!q.yigin || Object.entries(q.bayrakVarsa ?? {}).some(([k, d]) => k in S.bayrak && !bayrakUyar({ [k]: d }, S.bayrak))) continue; const y = yerCoz(g, q.yigin.yer ?? q.yer, 'kisi'); if (y && !L.some((o) => uzak(o, y) < 1)) L.push({ x: y.x, z: y.z, r: q.yigin.r ?? 3, tur: q.yigin.tur ?? q.yigin, simdi: i === E.adim }); }
    return L;
  }
  // toplanacak noktalar: { x, z, nesne } (halkanın içindeki eşya) · bitti: alındı, halkası yok, yerinde `sonra` eşyası durur (dikilen fidan görev bitene dek kalır)
  function noktalar(g, E, a) {
    const L = [], koy = (y, nesne, bitti) => { const p = !bitti || nesne ? yerCoz(g, y, 'kisi') : null; if (p) L.push({ x: p.x, z: p.z, ...(nesne && { nesne }), ...(bitti && { bitti }) }); };
    for (const q of g.adimlar.slice(0, E.adim)) if (q.tur === 'topla' && q.sonra && bayrakUyar(q.bayrakVarsa, S.bayrak)) for (const y of q.yerler) koy(y, q.sonra, true);
    if (a.tur === 'topla') a.yerler.forEach((y, i) => { const al = E.ilerleme.includes(i); koy(y, al ? a.sonra : y?.nesne ?? a.nesne, al); });
    return L;
  }
  function tazele() {
    const E = S.etkin, g = gorev(), a = adimAl(), K = new Map(), hedefKisi = a && ['konus', 'yolcu'].includes(a.tur) ? liste(a.kisi) : [];
    const koy = (gg, id) => { if (K.size >= SINIR.kisi || K.has(id) || E?.binen?.includes(id)) return; const y = kisiYeri(gg, id), b = kisiBilgi(gg, id); if (y && b) K.set(id, { id, ad: b.ad, govde: b.govde === undefined ? 0 : b.govde, boya: b.boya ?? null, x: y.x, z: y.z, yon: y.yon ?? 0, hedefte: hedefKisi.includes(id) }); };
    if (!S.ertele || !E) { if (g && burada(a)) for (const id of [...hedefKisi, ...gorevKisileri(g)]) koy(g, id); if (!g) for (const q of adaylar()) if (q.veren && !kisiBilgi(q, q.veren)?.telefon) koy(q, q.veren); }
    if (icerik?.kisi && onsozBitti() && !K.has(icerik.kisi)) { const q = [...G.values()].find((x) => x.kaynak === 'ilce'); if (q) koy(q, icerik.kisi); }
    const acik = !!E && !S.ertele && burada(a), gerek = acik ? liste(oku(a, 'arac')).filter((t) => dunya.aracVar?.(t) !== false) : [];
    const s = {
      kisiler: [...K.values()], emanet: gerek.length ? gerek : null, hava: acik ? oku(a, 'hava') ?? null : null, mevsim: acik ? oku(a, 'mevsim') ?? null : null,
      yuk: acik ? E.yuk : null, binen: acik ? E.binen : [], bozukAraba: acik ? bozukYer(g, E) : null,
      yigin: acik ? yiginlar(g, E) : [], esya: acik ? esyalar(g, E) : [],
      noktalar: acik ? noktalar(g, E, a) : [],
    };
    const y = JSON.stringify(s); if (y !== sonSahne) { sonSahne = y; try { dunya.sahne?.(s); } catch (h) { dunya.uyari?.('sahne', h); } }
    durumT = 0;
  }

  function adimYolu(g, a, K) { // oyuncudan adımın bütün yerlerine yol (m); yer ya da yol daha hazır değilse null
    let o = K, t = 0; for (const q of a.yerler ?? [a.yer]) { const y = yerCoz(g, q); if (!y) return null; const u = dunya.yol?.(o, y); if (u === null || u === undefined) return null; t += u; o = y; } return t;
  }

  // ---- uzun yol: KISA.yol'dan uzun bir ayakta oyuncu KISA.sur kadar sürünce "Yolu kısalt" çıkar (süreli adımda çıkmaz). Işınlamayı hikaye.js yapar ----
  let ayak = { a: '', m: 0, bak: 0, uzun: false, x: 0, z: 0, acik: false };
  function ayakBak(a, K, h) {
    const E = S.etkin; ayak.acik = false; if (!h || !dunya.kisaltir || !KISA.tur.includes(a.tur) || a.sure || E.kaldi || !burada(a) || !['arac', 'arazi'].includes(K.kip) || (E.tasit && K.kip !== E.tasit) || uzak(K, h) < 1) return;
    const ad = `${E.id}/${E.adim}/${Math.round(h.x)},${Math.round(h.z)}`; if (ad !== ayak.a) ayak = { a: ad, m: 0, bak: KISA.sur, uzun: false, x: K.x, z: K.z, acik: false };
    const d = uzak(K, ayak); ayak.x = K.x; ayak.z = K.z; if (d < 40) ayak.m += d; // sıçrama (ışınlanma) sürüş sayılmaz
    if (!ayak.uzun && ayak.m >= ayak.bak) { const u = dunya.yol?.(K, h) ?? null; ayak.bak = ayak.m + (u === null ? 200 : 2500); ayak.uzun = u !== null && ayak.m + u >= KISA.yol; }
    ayak.acik = ayak.uzun && uzak(K, h) > KISA.kala * 2;
  }
  function kisaldi() { // araba hedefin yakınına geldi: yoldaki sohbetin söylenmemiş son iki satırı orada söylenir
    const E = S.etkin, a = adimAl(); ayak.acik = false; if (!a) return; const L = a.sohbet ?? [], k = L.map((_, i) => i).filter((i) => i >= E.sohbet && bayrakUyar(L[i].bayrakVarsa, S.bayrak));
    if (k.length > 2 && (a.tur !== 'yolcu' || liste(a.kisi).every((q) => E.binen.includes(q)))) E.sohbet = k.at(-2); sohbetT = Math.max(sohbetT, 2); durumT = 0; kaydet();
  }

  // ---- dışarıya ----
  function guncelle(dt) {
    if (kapandi) return; dt = Math.min(Math.max(dt || 0, 0), 0.25);
    if (mesgul) { // konuşma sürerken oyun işi durur; ekran bir sebeple kapandıysa kilit çözülür
      eylemNesne = null; if (durumNesne?.telefon) durumNesne = { ...durumNesne, yazi: 'Telefonla konuşuyorsun', ham: 'Telefonla konuşuyorsun', telefon: null }; mesgulSn = dunya.konusuyorMu?.() === false ? mesgulSn + dt : 0; if (mesgulSn > 2.5) { mesgul = 0; mesgulSn = 0; const E = S.etkin; if (E && adimAl()?.tur === 'telefon') { E.evre = 0; E.sayac = 0; } } return;
    }
    const K = dunya.konum(); if (!K || !Number.isFinite(K.x)) return;
    eylemNesne = null; let s = null; const E = S.etkin, g = gorev();
    if (E && !g) { S.etkin = null; kaydet(); tazele(); return; }
    if (E && !S.ertele) {
      const a = adimAl(); if (!a) { adimGir(E.adim); return; }
      // süre: hedefin yolu bilinince bir kez kurulur; yalnız o ilçede işler
      if (a.sure === 'oto' && E.kalan === null && !E.kaldi && burada(a)) { const u = adimYolu(g, a, K); if (u !== null) { E.kalan = E.sure = sureHesap(u, a.bolluk) + (a.yerler?.length ?? 0) * 12; kaydet(); } }
      if (E.kalan !== null && !E.kaldi && burada(a)) { const once = Math.ceil(E.kalan / 10); E.kalan -= dt; if (E.kalan <= 0) { E.kalan = 0; E.kaldi = true; kaydet(); dunya.sureDoldu?.(); } else if (Math.ceil(E.kalan / 10) !== once) kaydet(); }
      s = adimYurut(g, a, K, dt); if (s && S.etkin === E && adimAl() === a) ayakBak(a, K, s.hedef); else ayak.acik = false; if (!s || S.etkin !== E) { durumT = 0; if (s === null) return; }
      uyariT += dt; if (uyariT > 1) { uyariT = 0; tazele(); } // yerler geç gelirse (köyler) sahne tamamlansın
      if (s) s = { ...s, ad: g.ad, ...adimSay(g), kisalt: ayak.acik, kalanSure: E.kalan === null ? null : Math.ceil(E.kalan), kaldi: E.kaldi, id: g.id };
    } else { ayak.acik = false; s = E ? null : oneri(K, dt); if (s) s = { ...s, kisalt: false, adim: 0, adimSayisi: 0, kalanSure: null, kaldi: false, id: null }; }
    durumT -= dt; const y = durumNesne; // ekranda saniyede en çok 5 kez değişir
    if (durumT <= 0 || y?.ham !== s?.yazi) { durumT = 0.2; durumNesne = s ? { ...s, ham: s.yazi, yazi: s.yazi.slice(0, SINIR.yazi) + (eylemNesne && dunya.klavye?.() ? ' (F)' : ''), hedef: s.hedef ?? null, oran: s.oran ?? null, telefon: s.telefon ?? null, ilce: adimAl()?.ilce ?? ilce } : null; }
  }
  function yenidenDene() {
    const g = gorev(), E = S.etkin; if (!g) return false; const a = adimAl();
    const k = a?.nokta ? g.adimlar.findIndex((q) => q.id === a.nokta) : -1;
    if (k >= 0 && k < E.adim) { E.binen = []; E.yuk = null; E.tasit = null; adimGir(k); return true; }
    E.kaldi = false; E.evre = 0; E.sayac = 0; sureKur(a); kaydet(); tazele(); return true;
  }
  function birak() {
    if (!S.etkin) return false; mesgul = 0; if (yanMi()) { eylemNesne = null; parktanAl(); etkinAl(); kaydet(); tazele(); return true; } // ilçe görevi: hikâye kaldığı yerden
    S.etkin = null; S.ertele = true; bosSn = 0; durumNesne = null; bekleyenAl(); kaydet(); tazele(); return true;
  }
  function kapatGorev() { // hedef kartındaki ✕: görev, kartı ve yol çizgisi kalkar; adım kaybolmaz, defterden sürer. Süren konuşma sayılmaz, sonra baştan açılır
    const E = S.etkin; if (!E) return false; if (yanMi()) return birak(); if (mesgul) { mesgul = 0; mesgulSn = 0; E.evre = 0; E.sayac = 0; } eylemNesne = null; araVer(true); return true;
  }
  function araVer(v = true) { S.ertele = !!v; bosSn = 0; durumNesne = null; kaydet(); tazele(); }

  // ---- kayıttan açılış ----
  function onar(E, g) { // kayıttaki görevin bozuk ya da eksik alanı oyunu durdurmasın. false: adımı okunmuyor ya da içerik değişmiş, görev baştan başlar
    if (E.say !== g.adimlar.length || !Number.isInteger(E.adim) || E.adim < 0 || E.adim > g.adimlar.length) return false;
    const dizi = (v, uygun) => (Array.isArray(v) ? v.filter(uygun) : []), no = (i) => Number.isInteger(i) && i >= 0;
    Object.assign(E, { binen: dizi(E.binen, (k) => !!kisiBilgi(g, k)), ilerleme: dizi(E.ilerleme, no), gecti: dizi(E.gecti, no), yerlesim: saglamYer(E.yerlesim), yuk: E.yuk && typeof E.yuk === 'object' ? E.yuk : null, sohbet: no(E.sohbet) ? E.sohbet : 0, kalan: Number.isFinite(E.kalan) ? E.kalan : null, sars: Number.isFinite(E.sars) ? E.sars : 0 });
    return true;
  }
  function acilis() { // yeni açılış: süre yeniden hesaplanır, yarım çubuk baştan; yük ve yolcu oyuncunun arabasında
    const Y = S.etkin; Object.assign(Y, { evre: 0, sayac: 0, tasit: null, darbe: 0 }); delete Y._soz; const a = adimAl();
    if (!a) adimGir(Y.adim); else if (!Y.kaldi) sureKur(a);
  }
  function bekleyenAl() { // bu ilçede yarım kalan görev kaldığı adımdan sürer. İlçeler arası görev sürerken bekler: o bitince ya da bırakılınca sıra buna gelir
    const B = S.bekleyen[ilce]; if (!B || S.etkin) return; delete S.bekleyen[ilce];
    const g = G.get(B.id); if (g && !S.bitti[B.id] && onar(B, g)) { S.etkin = B; acilis(); } kaydet();
  }
  function etkinAl() { // açılışta ve ilçe görevinden dönüşte: S.etkin bu ilçede sürebiliyorsa sürer
    if (S.etkin?.kaynak === 'yan' && !(S.etkin.ilce === ilce && G.has(S.etkin.id) && onar(S.etkin, G.get(S.etkin.id)))) parktanAl(); // ilçe değişti ya da içerik yenilendi: bırakılmış sayılır
    const E = S.etkin;
    if (E && E.kaynak !== 'yan') {
      const g = G.get(E.id), bastan = () => { S.etkin = null; const er = S.ertele; baslat(E.id); S.ertele = er; };
      if (E.kaynak === 'onsoz' && !S.bitti[E.id]) { if (!g) S.etkin = null; else if (E.ilce !== ilce || !onar(E, g)) bastan(); }
      else if (S.bitti[E.id]) S.etkin = null;
      else if (E.kaynak === 'ilce' && E.ilce !== ilce) { if (ILCELER.includes(E.ilce)) S.bekleyen[E.ilce] = E; S.etkin = null; }
      else if (!g) S.etkin = null;
      else if (!onar(E, g)) bastan();
    }
    if (S.etkin) acilis(); else bekleyenAl();
  }
  onsozYeri(); if (S.etkin?.kaynak !== 'yan') S.park = null; etkinAl(); odemeYap(); kaydet(); tazele();

  return {
    ilce, gorevler: G, onsozSirasi: ONSOZ,
    guncelle, yenidenDene, birak, araVer, kapatGorev, tazele,
    baslat: (id) => (G.get(id)?.kaynak === 'yan' ? yanBaslat(id) : baslat(id)),
    yanEngel, // ilçe görevi şimdi başlayamıyorsa nedeni
    yanListe: () => [...G.values()].filter((g) => g.kaynak === 'yan').map((g) => ({ id: g.id, ad: g.ad, ozet: g.ozet ?? '', odul: Math.max(g.odul ?? 0, ...(g.odulSec ?? []).map((q) => q.odul)), say: S.yan[g.id] ?? 0, etkin: S.etkin?.id === g.id })), // odul: en çok alınabilecek
    parkta: () => (S.park?.etkin ? G.get(S.park.etkin.id)?.ad ?? null : null), // ilçe görevi sürerken bekleyen hikâye görevi
    durum: () => durumNesne,
    eylem: () => eylemNesne,
    konusuyor: () => !!mesgul,
    kisalt: (zorla = false) => { const h = durumNesne?.hedef, a = adimAl(); return h && a && !mesgul && (ayak.acik || (zorla && burada(a))) ? { x: h.x, z: h.z, ad: h.ad, kala: KISA.kala } : null; }, kisaldi, // zorla: deneme
    kayit: () => S,
    bidon(v) { if (S.etkin) { S.etkin.bidon = v ? 1 : 0; kaydet(); } }, // dayının yedek bidonu (hikaye.js): 1 kullanıldı; görev başında ve her depo doldurmada 0
    adim: adimAl, gorev,
    kisiBilgi: (id) => kisiBilgi(gorev() ?? [...G.values()][0], id),
    sec(id) { if (!G.has(id) || S.bitti[id]) return false; S.secili = id; S.ertele = false; durumT = 0; kaydet(); tazele(); return true; },
    atla() { if (!S.etkin) return false; mesgul = 0; sira++; const a = adimAl(), g = gorev(); if (!a) return false; // deneme: adımı yapılmış say
      if (a.konusma) Object.assign(S.bayrak, konusmaSonucu(g.ic.konusmalar?.[a.konusma] ?? [], S.bayrak)); const E = S.etkin;
      if (a.tur === 'yolcu' && !a.yer) for (const k of liste(a.kisi)) if (!E.binen.includes(k)) E.binen.push(k);
      if (a.yer && ['yolcu', 'indir'].includes(a.tur)) for (const k of liste(a.kisi)) { E.binen = E.binen.filter((q) => q !== k); const y = yerCoz(g, a.yer, 'kisi'); if (y) E.yerlesim[k] = y; }
      if (a.tur === 'yukle') E.yuk = kopya(a.yuk); if (a.tur === 'bosalt') E.yuk = null; adimBitir(); return true; },
    kapat() { kapandi = true; mesgul = 0; sira++; eylemNesne = null; durumNesne = null; },
    // defter paneli: ilçedeki görevler, imzalar, etkin görev
    defter() {
      const E = S.etkin, g = gorev(), A = new Set(adaylar().map((q) => q.id));
      return {
        ilce, imza: { ...S.imza }, onsozBitti: onsozBitti(), ertele: S.ertele, bitenSayi: Object.keys(S.bitti).length,
        etkin: g ? { id: g.id, ad: g.ad, ozet: g.ozet ?? '', kaynak: g.kaynak, ...adimSay(g), kaldi: !!E.kaldi } : null,
        gorevler: [...G.values()].filter((q) => q.kaynak !== 'yan').map((q) => ({ id: q.id, ad: q.ad, ozet: q.ozet ?? '', veren: kisiBilgi(q, q.veren)?.ad ?? '', odul: odulBul(q).tl, kaynak: q.kaynak, imza: !!q.imza, durum: S.bitti[q.id] ? 'bitti' : E?.id === q.id ? 'etkin' : A.has(q.id) ? 'acik' : 'kapali' })),
        bekleyen: Object.keys(S.bekleyen),
      };
    },
  };
}
