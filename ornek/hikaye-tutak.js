// Hikâye içeriği: Tutak (ilçenin kişisi: Sait Usta). Biçim hikaye-motor.js'in başında; denetim: node araclar/hikaye-denetle.mjs tutak
// Önsöz: Tokmak çarşıda kaldı (yarı yoldan dön) · Anahtar içeride (yedeği fırından al) · Sofrada tuz yok (Aşağı Külecik, süreli). Kimlikler, bayraklar ve 770 ₺ her ilçede aynı.
// İlçe: Davul nerede? (arama) · Gelin konvoyu (yolcular, duraklar) · Vaktinde (süreli, imza). Sait Usta'nın bahaneleri: gecikmesinin asıl nedeni yolda kimi görse
// durup yardım etmesi; ilk iki görevde yalnız izi görünür (dana, çamurlu paça), üçüncüde öğrenilir. Düğün anlatımı kurgudur, "yörede böyledir" denmez.
// Köyler: Gültepe 4,3 · Sincan 5,6 · Daldalık 5,7 km; hiçbirinin yolunda dik yer yok. Aşağı Külecik'e gelen yol, köyün 300 m batısındaki dik yerden geçmez (DEVAM.md).
import { YER, KOY_YOLU } from './hikaye-onsoz.js';
const Y = YER.tutak;

const SAIT = { ad: 'Sait Usta', is: 'Davulcu', govde: 1, boya: ['#7c3b2e', '#33363d', null], renk: '#e07f5f' };
const DURDUGU = { ...Y.inisKisi, ad: 'Sait Usta' }, KOPRU_BASI = { x: Y.inis.x, z: Y.inis.z, ad: 'Köprü başı', r: 15 }; // önsözde indiği yer: sonra da hep orada durur
const SELMA_ARABA = { ...Y.araba, arac: 'hatchback' }, IHSAN_ARABA = { x: 582.4, z: 2370.3, yon: 0.09, arac: 'sedan' }; // Daldalık yolunun sağı, asfaltın dışı
const DAVUL = { tur: 'davul', adet: 1, ad: 'davul' };

export const HIKAYE = {
  ilce: 'tutak',
  kisi: 'sait',
  kisiler: {
    sait: { ...SAIT, yer: DURDUGU },
    remzi: { ad: 'Çaycı Remzi', is: 'Çaycı', govde: 0, boya: ['#e4e0d6', '#2f3338', null], renk: '#9ec7a4', yer: { x: -74, z: -92, kenar: true } }, // çarşı caddesi, ilce.js "cay" yerinin yanı
    nazife: { ad: 'Nazife Yenge', is: 'Tavuk besler', govde: 6, boya: ['#7a5a2f', '#3a3a40', '#e6d9e4'], renk: '#e8c06a', yer: { x: -2840, z: 2196, kenar: true } },
    berfin: { ad: 'Berfin', is: 'Gelin', govde: 7, boya: ['#f6f3ec', '#f6f3ec', null], renk: '#f3d9e2', yer: { x: 2300, z: 3358, kenar: true } },
    safiye: { ad: 'Safiye Nine', is: 'Gelinin ninesi', govde: 6, boya: ['#46506e', '#343238', '#f0ead8'], renk: '#a9b8ea', yer: { x: 2296, z: 3352, kenar: true } },
    serhat: { ad: 'Kerem', is: 'Damat', govde: 3, boya: ['#23262e', '#23262e', null], renk: '#b4c0cc', yer: 'damat-yeri' },
    ihsan: { ad: 'İhsan Emmi', is: 'Yolda kalan', govde: 4, boya: ['#5d6b52', '#3d3a36', null], renk: '#c4b98a', yer: { x: 580.8, z: 2374.2, yon: 0.9 } },
    selim: { ad: 'Selim', is: 'Damat, Sait Usta\'nın kardeşi', govde: 3, boya: ['#2b2f3a', '#2b2f3a', null], renk: '#8ec5d8', yer: { x: -799, z: 4703, kenar: true } },
  },
  yerler: {
    'sait-yolu': KOPRU_BASI,
    'sait-yeri': DURDUGU,
    gultepe: { x: -2837.4, z: 2196.3, ad: 'Gültepe', r: 18 },
    kumes: { x: -2846, z: 2204, kenar: true, ad: 'Kümes' },
    sincan: { x: 2305, z: 3360.1, ad: 'Sincan', r: 18 },
    'sait-yolda': { x: 877.6, z: 2694.5, yon: -0.67 }, // Sincan'dan dönerken yolun sağı
    'yol-ustu': { x: 874.5, z: 2698.4, ad: 'Kasaba yolu', r: 16 },
    kopru: { x: 69.2, z: 300.2, ad: 'Murat köprüsü', r: 14 }, // ilce.js: hızlı durak "kopru"
    park: { x: 104.9, z: -403.5, ad: 'Tepe parkı', r: 14 }, // ilce.js: hızlı durak "park"
    'park-kenar': { x: 112, z: -398, kenar: true },
    meydan: { x: -112.1, z: -47.4, ad: 'Çarşı meydanı', r: 14 }, // tutak-meydan.js: meydanın güney kenarı
    'damat-yeri': { x: -115.4, z: -51.6, yon: 0.6 },
    'meydan-kenar': { x: -112.1, z: -52.2, yon: 0 },
    'ihsan-yolu': { x: 587.3, z: 2369.9, ad: 'Daldalık yolu', r: 45 },
    'ihsan-araba': { ...IHSAN_ARABA, ad: 'İhsan Emmi\'nin arabası' },
    daldalik: { x: -786, z: 4723.1, ad: 'Daldalık', r: 18 },
    'dugun-sait': { x: -790, z: 4712, kenar: true },
    'dugun-ihsan': { x: -784, z: 4726, kenar: true },
  },
  gorevler: [
    {
      id: 'tutak-1', ad: 'Davul nerede?', veren: 'sait', ozet: 'Sait Usta davulunu bir yerde unutmuş. Nerede unuttuğunu da unutmuş.', odul: 800,
      adimlar: [
        { tur: 'konus', kisi: 'sait', konusma: 'sait-davul' },
        { tur: 'konus', kisi: 'remzi', konusma: 'remzi-cay', yazi: 'Çarşıda Çaycı Remzi\'ye davulu sor' },
        { tur: 'git', yer: 'park', dur: true, kip: 'arac', yazi: 'Sait Usta parka gitmiş: tepe parkına bak' },
        {
          tur: 'topla', ad: 'eşya', eylem: 'Yerdekini al', yazi: 'Usta burada ne unutmuş, topla',
          yerler: [
            { x: 112, z: -398, kenar: true, nesne: 'cubuk', soz: { kim: 'sen', yazi: 'Davulun ince çubuğu. Davul yok ama iz doğru.' } },
            { x: 100, z: -412, kenar: true, nesne: 'kayis', soz: { kim: 'sen', yazi: 'Omuz kayışı. Usta parça parça dökülmüş.' } },
            { x: 128, z: -410, kenar: true, nesne: 'simit', soz: { kim: 'sen', yazi: 'Bu da yarım simit. Bunu almasam da olur.' } },
          ],
        },
        { tur: 'telefon', kisi: 'sait', konusma: 'sait-telefon' },
        {
          tur: 'git', yer: 'gultepe', dur: true, kip: 'arac', yazi: 'Davulun son görüldüğü köye git: Gültepe',
          sohbet: [{ kim: 'sen', yazi: 'Tokmak var, çubuk var, kayış var. Bir davulu eksik bu davulun.' }],
        },
        { tur: 'konus', kisi: 'nazife', konusma: 'nazife-davul' },
        { tur: 'islem', bayrakVarsa: { tutakTavuk: 'kaldir' }, yer: 'kumes', kip: 'yaya', eylem: 'Tavuğu usulca kaldır', surerken: 'Pamuk bir gözünü açtı, yavaş', sn: 6, bitince: { soz: { kim: 'nazife', yazi: 'Bir kere gagaladı yalnız. Sevdi seni.' } } },
        { tur: 'bekle', bayrakVarsa: { tutakTavuk: 'bekle' }, yer: 'gultepe', sn: 10, yazi: 'Pamuk uyanana kadar bekle', bitince: { soz: { kim: 'nazife', yazi: 'Kalktı! Bak, davulun üstüne yumurta da bırakmış.' } } },
        { tur: 'yukle', yer: 'gultepe', yuk: DAVUL, eylem: 'Davulu arabaya koy', sn: 3, bitince: { soz: { kim: 'nazife', yazi: 'Bizim oğlan depona yakıt koydu. Ustaya söyle, ayranı yarım kaldı.' } } },
        {
          tur: 'git', yer: 'sait-yolu', dur: true, kip: 'arac', depo: true, yazi: 'Davulu Sait Usta\'ya götür',
          sohbet: [{ kim: 'sen', yazi: 'Her çukurda arkadan bir "güm" geliyor. Sait Usta arabada sanki.' }],
        },
        { tur: 'bosalt', yer: 'sait-yolu', eylem: 'Davulu indir', sn: 3 },
        { tur: 'konus', kisi: 'sait', konusma: 'davul-geldi' },
      ],
    },
    {
      id: 'tutak-2', ad: 'Gelin konvoyu', veren: 'sait', ozet: 'Gelini Sincan\'dan al, sarsmadan durakları geç, meydana getir.', odul: 1000, sart: { bitti: ['tutak-1'] },
      adimlar: [
        { tur: 'konus', kisi: 'sait', konusma: 'sait-dugun' },
        { tur: 'git', yer: 'sincan', dur: true, kip: 'arac', yazi: 'Gelini almaya git: Sincan', kisiler: { sait: 'sait-yolda', serhat: 'damat-yeri' }, sohbet: [{ kim: 'sen', yazi: 'Dayımın taksisi gelin arabası oldu. Bir kurdele taksaydım bari.' }] },
        { tur: 'konus', kisi: 'berfin', konusma: 'gelin-evi' },
        { tur: 'yolcu', kisi: ['berfin', 'safiye'], depo: true },
        {
          tur: 'git', yer: 'yol-ustu', dur: true, kip: 'arac', memnuniyet: true, yazi: 'Kasabaya dön, gözün Sait Usta\'yı arasın',
          sohbet: [
            { kim: 'safiye', yazi: 'Ağır git evlat. Ben kendi düğünümde traktörden düştüm.' },
            { kim: 'sen', yazi: 'Sonra ne oldu nine?' },
            { kim: 'safiye', yazi: 'Kalktım, evlendim.' },
            { kim: 'berfin', yazi: 'Güldürme nine, rimelim akacak!' },
          ],
          bitince: { soz: { kim: 'safiye', yazi: 'Dur evlat! Şu davullu adam bizimki değil mi?' } },
        },
        { tur: 'konus', kisi: 'sait', konusma: 'sait-yolda' },
        { tur: 'yolcu', kisi: 'sait' },
        {
          tur: 'git', yer: 'kopru', dur: true, kip: 'arac', memnuniyet: true, yazi: 'İlk durak: Murat köprüsü',
          sohbet: [
            { kim: 'sait', yazi: 'Gelin arabasına ilk kez biniyorum. Rahatmış.' },
            { kim: 'safiye', yazi: 'Davulu dizime dayama usta.' },
            { kim: 'sait', yazi: 'Ben dayamadım, davul kendi yaslandı. Alışkanlık.' },
          ],
          bitince: { soz: { kim: 'berfin', yazi: 'Kerem burada sordu, ben burada "olur" dedim. Biraz bakayım.' } },
        },
        { tur: 'bekle', sn: 7, yer: 'kopru', yazi: 'Berfin köprüye bakıyor, biraz bekle' },
        { tur: 'indir', kisi: ['berfin', 'safiye', 'sait'], yer: 'park', inis: 'park-kenar', memnuniyet: true, yazi: 'İkinci durak: tepe parkı' },
        { tur: 'konus', kisi: 'berfin', konusma: 'fotograf' },
        {
          tur: 'yolcu', kisi: ['berfin', 'safiye', 'sait'], yer: 'meydan', inis: 'meydan-kenar', yazi: 'Gelini çarşı meydanına getir',
          sohbet: [
            { kim: 'sait', yazi: 'Meydana girer girmez çalacağım. Tokmağım… Tokmağım nerede?' },
            { kim: 'safiye', yazi: 'Elinde usta.' },
          ],
        },
        { tur: 'konus', kisi: 'berfin', konusma: 'meydan-son' },
      ],
    },
    {
      id: 'tutak-3', ad: 'Vaktinde', veren: 'sait', ozet: 'Sait Usta\'yı bir kez olsun düğüne vaktinde yetiştir: Daldalık, kardeşinin düğünü.', odul: 1400, imza: true, sart: { bitti: ['tutak-2'] },
      adimlar: [
        { tur: 'konus', kisi: 'sait', konusma: 'sait-vakit' },
        { tur: 'yukle', yer: 'sait-yolu', yuk: DAVUL, eylem: 'Davulu arabaya koy', sn: 3, yazi: 'Unutulmadan davulu yükle' },
        { tur: 'yolcu', kisi: 'sait' },
        {
          tur: 'git', yer: 'ihsan-yolu', kip: 'arac', sure: 'oto', yazi: 'Sait Usta\'yı düğüne yetiştir: Daldalık', bozukAraba: IHSAN_ARABA,
          sohbet: [
            { kim: 'sait', yazi: 'Vaktimiz var mı?' },
            { kim: 'sen', yazi: 'Bol bol var usta.' },
            { kim: 'sait', yazi: 'Bol olunca korkuyorum. Ben hep bol vakitte geç kaldım.' },
          ],
          bitince: { soz: { kim: 'sait', yazi: 'Dur! İhsan Emmi bu. Lastiği patlamış adamın.' } },
        },
        { tur: 'konus', kisi: 'ihsan', konusma: 'ihsan-lastik', yazi: 'Yolda kalan İhsan Emmi\'nin yanında dur' },
        { tur: 'islem', bayrakVarsa: { tutakYardim: 'durdu' }, yer: 'ihsan-araba', kip: 'yaya', eylem: 'Yedek lastiği tak', surerken: 'Bijonlar sıkılıyor, az kaldı', sn: 8, bitince: { soz: { kim: 'ihsan', yazi: 'Tamamdır! Siz basın gidin, ben arkanızdayım.' } } },
        {
          tur: 'indir', kisi: 'sait', yer: 'daldalik', inis: 'dugun-sait', sure: 'oto', yazi: 'Düğüne vaktinde yetiş: Daldalık',
          sohbet: [
            { kim: 'sen', yazi: 'Usta, dana, çamurlu paçalar, şimdi de lastik. Hep bundan mı geç kalıyorsun?' },
            { kim: 'sait', yazi: 'Yolda duranı görünce ayağım kendi basıyor frene.' },
            { kim: 'sen', yazi: 'Niye söylemiyorsun peki?' },
            { kim: 'sait', yazi: 'Söylersem övünmek olur. Bahane uydurmak daha kolay.' },
          ],
        },
        { tur: 'bosalt', yer: 'daldalik', eylem: 'Davulu indir', sn: 3, bozukAraba: null, kisiler: { ihsan: 'dugun-ihsan' } },
        { tur: 'konus', kisi: 'selim', konusma: 'selim' },
        { tur: 'konus', kisi: 'sait', konusma: 'sait-imza' },
      ],
    },
  ],
  konusmalar: {
    // ---- 1. Davul nerede? ----
    'sait-davul': [
      { kim: 'sait', yazi: 'Yetiş yeğenim, davulum yok! Dün vardı, bugün yok.' },
      { kim: 'sen', yazi: 'En son nerede gördün?' },
      { kim: 'sait', yazi: 'Sırtımda. Sonra bir hafifledim, iyi geldi, sormadım.' },
      { sec: [{ yazi: 'Dün nerelere uğradın?', bayrak: { tutakArama: 'sordu' }, git: 'a' }, { yazi: 'Bin arabaya, beraber arayalım.', bayrak: { tutakArama: 'davet' }, git: 'b' }] },
      { etiket: 'a', kim: 'sait', yazi: 'Çay içtim, parkta oturdum, bir de köy vardı. Sırası karışık.', git: 'c' },
      { etiket: 'b', kim: 'sait', yazi: 'Olmaz, ben burada durayım. Belki davul beni arar.' },
      { etiket: 'c', kim: 'sait', yazi: 'Sen çarşıdan başla. Çaycı Remzi unutmaz, bardakları bile sayar.' },
    ],
    'remzi-cay': [
      { kim: 'remzi', yazi: 'Sait Usta mı? Dün on dört çay içti. On ikisi açık, ikisi demli.' },
      { kim: 'sen', yazi: 'Davulu burada mı bıraktı?' },
      { kim: 'remzi', yazi: 'Yok. On beşinciyi söyledi, gelmeden kalktı. Tepe parkına doğru gitti.' },
      { kim: 'remzi', yazi: 'Şu tokmak masada kaldı, al götür. Çaylar defterde dursun.' },
      { kim: 'sen', yazi: 'Senin de mi defterin var?' },
      { kim: 'remzi', yazi: 'Dayınınkinden kalın. Yarısı Sait.' },
    ],
    'sait-telefon': [
      { kim: 'sait', yazi: 'Yeğenim, hatırladım! Köyün adı Gültepe.' },
      { kim: 'sen', yazi: 'Emin misin usta?' },
      { kim: 'sait', yazi: 'Eminim. Gültepe değilse başka köydür.' },
      { kim: 'sen', yazi: 'Orada kime sorayım?' },
      { kim: 'sait', yazi: 'Nazife Yenge\'ye. Bana ayran verdi, ayranı unutmam.' },
    ],
    'nazife-davul': [
      { kim: 'nazife', yazi: 'Davul mu? Kümesin yanında duruyor. Usta bıraktı, komşunun danasının peşine düştü.' },
      { kim: 'sen', yazi: 'Tutabildi mi?' },
      { kim: 'nazife', yazi: 'Tuttu, getirdi. Sonra davulu unutup gitti. Ayranı da yarım kaldı.' },
      { kim: 'sen', yazi: 'Ben davulu alayım o zaman.' },
      { kim: 'nazife', yazi: 'Al da, üstünde bizim Pamuk uyuyor. Tavuktur ama huysuzdur.' },
      { sec: [{ yazi: 'Usulca kaldırırım.', bayrak: { tutakTavuk: 'kaldir' }, git: 'a' }, { yazi: 'Uyansın, beklerim.', bayrak: { tutakTavuk: 'bekle' }, git: 'b' }] },
      { etiket: 'a', kim: 'nazife', yazi: 'Arkadan yaklaş. Göz göze gelme.', git: 'son' },
      { etiket: 'b', kim: 'nazife', yazi: 'Hele şükür, sabırlı biri. Birazdan kalkar, öğle uykusudur o.' },
    ],
    'davul-geldi': [
      { kim: 'sait', yazi: 'Ver bakayım sesine. Güm! Tamam, bu benim.' },
      { kim: 'sait', yazi: 'Üstü tüy olmuş. Davul mu bu, yastık mı?', bayrakVarsa: { tutakTavuk: 'kaldir' } },
      { kim: 'sait', yazi: 'Üstünde yumurta var! Ben gideli davul mu yumurtladı?', bayrakVarsa: { tutakTavuk: 'bekle' } },
      { kim: 'sen', yazi: 'Nazife Yenge anlattı. Dananın peşine düşmüşsün.' },
      { kim: 'sait', yazi: 'Ne danası? Rüzgâr karşıdan esiyordu, ondan geciktim.' },
      { kim: 'sait', yazi: 'Burada bekledim, davul da beni aramadı. İnsan alınıyor.', bayrakVarsa: { tutakArama: 'davet' } },
      { kim: 'sen', yazi: 'Tokmak, çubuk, kayış da burada. Yarım simidi parkta bıraktım.' },
      { kim: 'sait', yazi: 'Simit mi? Ben onu dünden beri arıyorum!' },
    ],
    // ---- 2. Gelin konvoyu ----
    'sait-dugun': [
      { kim: 'sait', yazi: 'Bugün Berfin\'in düğünü var. Gelin arabası bozulmuş, akla sen geldin.' },
      { kim: 'sen', yazi: 'Gelini ben mi alacağım?' },
      { kim: 'sait', yazi: 'Sincan\'dan alacaksın, konvoyun başında sen varsın. Ağır git, acelemiz yok.' },
      { sec: [{ yazi: 'Sen de benimle gel usta.', bayrak: { tutakKonvoy: 'davet' }, git: 'a' }, { yazi: 'Davulla orada ol, geç kalma.', bayrak: { tutakKonvoy: 'tembih' }, git: 'b' }] },
      { etiket: 'a', kim: 'sait', yazi: 'Yok, ben hemen önden çıkıyorum. Bu sefer herkesten önce oradayım.', git: 'son' },
      { etiket: 'b', kim: 'sait', yazi: 'Ben mi geç kalacağım? Sen vardığında ben çalıyor olurum.' },
    ],
    'gelin-evi': [
      { kim: 'berfin', yazi: 'Geldin! Sait Usta nerede? Ninem "davulsuz çıkmam" diyor.' },
      { kim: 'safiye', yazi: 'Çıkmam. Öbür arabalar da önden gitti, konvoy dediğin bir sen kaldın.' },
      { kim: 'sen', yazi: 'Usta burada değil mi? "Herkesten önce oradayım" demişti.', bayrakVarsa: { tutakKonvoy: 'davet' } },
      { kim: 'sen', yazi: 'Usta burada değil mi? "Sen vardığında çalıyor olurum" demişti.', bayrakVarsa: { tutakKonvoy: 'tembih' } },
      { kim: 'safiye', yazi: 'O hep önden çıkar, arkadan gelir.' },
      { kim: 'berfin', yazi: 'Yolda buluruz nine, nasılsa bir yerde duruyordur. Hadi binelim.' },
      { kim: 'safiye', yazi: 'Binelim. Deponu babası doldurttu evlat, sen yalnız çukurlara bak.' },
    ],
    'sait-yolda': [
      { kim: 'sait', yazi: 'Tam vaktinde! Ben de sizi bekliyordum.' },
      { kim: 'safiye', yazi: 'Yolun kenarında mı?' },
      { kim: 'sait', yazi: 'Davulun derisi üşümüş, güneşte ısıtıyordum. Yoksa çoktan oradaydım.' },
      { kim: 'safiye', yazi: 'Paçaların niye çamur peki?' },
      { kim: 'sait', yazi: 'Hangi paçalarım?' },
      { kim: 'berfin', yazi: 'Nine, bırak binsin! Davulumuz oldu işte.' },
    ],
    fotograf: [
      { kim: 'berfin', yazi: 'Burada bir fotoğraf çekelim. Arkamızda bütün Tutak var.' }, // Kaynak: ilce.js hızlı durak notu: tepe, kasabaya bakar
      { kim: 'safiye', yazi: 'Çabuk olun, rüzgâr çıktı.' },
      { sec: [{ yazi: 'Siz geçin, ben çekerim.', bayrak: { tutakFoto: 'cekti' }, git: 'a' }, { yazi: 'Ben de gireyim, Sait Usta çeksin.', bayrak: { tutakFoto: 'girdi' }, git: 'b' }] },
      { etiket: 'a', kim: 'berfin', yazi: 'Nine gözünü kapattı! Bir daha. Yine kapattı! Neyse, olsun.', git: 'son' },
      { etiket: 'b', kim: 'sait', yazi: 'Gülün! Çektim. Çektim herhâlde. Hangi düğmeydi bu?' },
    ],
    'meydan-son': [
      { kim: 'berfin', yazi: 'Geldik! Kerem, yüzün gelinlikten beyaz.' },
      { kim: 'serhat', yazi: 'İyiyim ben. Yalnız yüzüğü evde unutmuşum.' },
      { kim: 'sait', yazi: 'Hah! Demek bir ben değilmişim.' },
      { kim: 'safiye', yazi: 'Duvağı bile kaymadı. Eline sağlık evlat.', bayrakVarsa: { 'tutak-2-memnun': true } },
      { kim: 'safiye', yazi: 'Duvak bir yana gitti, ben bir yana. Ama düşen olmadı, bana göre iyi.', bayrakVarsa: { 'tutak-2-memnun': false } },
      { kim: 'berfin', yazi: 'Çektiğin fotoğrafa baktım. Hepimiz varız, bir de senin parmağın.', bayrakVarsa: { tutakFoto: 'cekti' } },
      { kim: 'berfin', yazi: 'Sait Usta\'nın çektiği fotoğrafta hiçbirimiz yokuz. Ayakkabısı var.', bayrakVarsa: { tutakFoto: 'girdi' } },
      { kim: 'sen', yazi: 'Usta, o çamur neyin nesiydi?' },
      { kim: 'sait', yazi: 'Duyamıyorum yeğenim, davul çalıyorum!' },
    ],
    // ---- 3. Vaktinde ----
    'sait-vakit': [
      { kim: 'sait', yazi: 'Bu sefer şaka yok yeğenim. Küçük kardeşim Selim evleniyor, Daldalık\'ta.' },
      { kim: 'sen', yazi: 'Defterde yazıyor: "Sait\'i bir düğüne vaktinde yetiştireceğim."' },
      { kim: 'sait', yazi: 'Dayın üç kere denedi. Üçünde de vardık, sandalyeleri topluyorlardı.' },
      { sec: [{ yazi: 'Dördüncüde olacak.', bayrak: { tutakSoz: 'soz' }, git: 'a' }, { yazi: 'Saatini yarım saat ileri alalım.', bayrak: { tutakSoz: 'saat' }, git: 'b' }] },
      { etiket: 'a', kim: 'sait', yazi: 'Ağzından çıktı, geri alamazsın. Önce davulu koy, unutmayalım.', git: 'son' },
      { etiket: 'b', kim: 'sait', yazi: 'Dün ben de aldım. Sonra şaşırıp geri aldım. Sen davulu koy, unutmayalım.' },
    ],
    'ihsan-lastik': [
      { kim: 'ihsan', yazi: 'Sait! Düğüne mi? Git git, ben yürürüm.' },
      { kim: 'sait', yazi: 'Ne yürümesi emmi, dört tekerin var. Üçü sağlam.' },
      { kim: 'sen', yazi: 'Usta, düğün…' },
      { kim: 'sait', yazi: 'Biliyorum. Ama böyle bırakırsam bütün gece aklım burada kalır.' },
      { sec: [{ yazi: 'İki dakikalık iş, lastiği ben takarım.', bayrak: { tutakYardim: 'durdu' }, git: 'a' }, { yazi: 'Birini arayalım, o gelsin.', bayrak: { tutakYardim: 'aradi' }, git: 'b' }] },
      { etiket: 'a', kim: 'ihsan', yazi: 'Kriko yerde, yedek bagajda. Sait, sen elleme, sen düğünlüksün.', git: 'son' },
      { etiket: 'b', kim: 'sait', yazi: 'Aradım. Veteriner Selma yakındaymış, on dakikaya burada. Emmi, kımıldama!' },
    ],
    selim: [
      { kim: 'selim', yazi: 'Sait? Saat kaç? Daha sandalyeleri açmadık!' },
      { kim: 'sait', yazi: 'Vaktinde geldim işte.' },
      { kim: 'selim', yazi: 'Sen mi? Bahanen ne bu sefer?' },
      { kim: 'sait', yazi: 'Bahanem yok. Erken gelen insan ne yapar, onu da bilmiyorum.' },
      { kim: 'ihsan', yazi: 'Ben söyleyeyim: yolda lastiğimi taktılar, yine de benden önce vardılar.', bayrakVarsa: { tutakYardim: 'durdu' } },
      { kim: 'ihsan', yazi: 'Ben söyleyeyim: beni yolda bırakmadı, Selma\'yı çağırdı. Buzağıdan kolaymış lastik.', bayrakVarsa: { tutakYardim: 'aradi' } },
      { kim: 'selim', yazi: 'Demek hep bundan geç kalıyordun. İnsan söylemez mi?' },
      { kim: 'sait', yazi: 'Sormadınız ki. Hep "bahanen ne" dediniz.' },
    ],
    'sait-imza': [
      { kim: 'sait', yazi: 'Sandalyeleri ben açtım yeğenim. Meğer açılıyormuş onlar, ben hep kapanırken gördüm.' },
      { kim: 'sen', yazi: 'Dayım duyunca inanmayacak.' },
      { kim: 'sait', yazi: 'Dördüncüde olacak demiştin, oldu.', bayrakVarsa: { tutakSoz: 'soz' } },
      { kim: 'sait', yazi: 'Saate de dokunmadık. Kendi vaktinde geldim, hilesiz.', bayrakVarsa: { tutakSoz: 'saat' } },
      { kim: 'sait', yazi: 'Yirmi yıl önce Rıza bizi bir masaya topladı. En son ben oturdum, çayım soğumuştu.' },
      { kim: 'sen', yazi: 'Burada çay daha kaynamamış bile usta.' },
      { kim: 'sait', yazi: 'Ver defteri. İmzanın yanına saati de yazacağım, belge olsun.' },
    ],
  },

  onsoz: {
    kisiler: {
      sait: { ...SAIT, yer: Y.kisi },
      selma: { ad: 'Veteriner Selma', is: 'Köy köy dolaşır', govde: 7, boya: ['#3f6f6a', '#38404a', null], renk: '#86d0b8', yer: Y.kalanKisi },
      kadriye: { ad: 'Kadriye Teyze', is: 'Sofrası hep kurulu', govde: 6, boya: ['#8a5a3c', '#3d3a40', '#dfe6ea'], renk: '#f0b48a', yer: Y.koyKisi },
    },
    yerler: {
      durak: { ...KOPRU_BASI, ad: 'Köprü Başı Durağı' },
      'yari-yol': { x: 22, z: 107.4, ad: 'Köprü yolu', r: 14 }, // dört yol ağzı: geri dönmek kolay, az ilerisi köprünün duvarlı dolgusu
      'carsi-don': { x: -3.2, z: 0.7, ad: 'Çarşı', r: 14 }, // oyunun başladığı yer: tokmak burada kaldı
      kalan: { ...Y.kalan, ad: 'Yolda kalan araba', r: 16 },
      'selma-araba': { ...Y.araba, ad: 'Selma\'nın arabası' },
      firin: { x: -251.4, z: -198.9, ad: 'Fırın', r: 14 },
      bakkal: { x: 26.1, z: -53, ad: 'Bakkal', r: 14 },
      kulecik: { ...Y.koy, ad: 'Aşağı Külecik köyü', r: 18 },
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Tokmak çarşıda kaldı', veren: 'sait', ozet: 'Arabayı Sait Usta\'dan teslim al, onu köprü başına bırak. Usta yolda bir şey hatırlayabilir.', odul: 120,
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'sait', konusma: 'tanis', yazi: 'Arabanın yanındaki Sait Usta ile konuş' },
          { tur: 'yolcu', kisi: 'sait' },
          {
            tur: 'git', yer: 'yari-yol', kip: 'arac', yazi: 'Sait Usta\'yı köprü başına götür',
            sohbet: [
              { kim: 'sen', yazi: 'Geç kaldıysan gaza basayım mı usta?' },
              { kim: 'sait', yazi: 'Basma. Erken gidersem başıma bir şey geldi sanırlar.' },
            ],
            bitince: { soz: { kim: 'sait', yazi: 'Dur yeğenim, geri dön! Tokmağım çarşıda kaldı.' } },
          },
          {
            tur: 'git', yer: 'carsi-don', dur: true, kip: 'arac', yazi: 'Geri dön: Usta\'nın tokmağı çarşıda kaldı',
            sohbet: [
              { kim: 'sen', yazi: 'Davulu elinle çalsan olmaz mı?' },
              { kim: 'sait', yazi: 'Olur da davul "güm" demez, "pat" der. Düğün sahibi parasını geri ister.' },
            ],
          },
          { tur: 'topla', ad: 'tokmak', nesne: 'tokmak', eylem: 'Tokmağı al', yazi: 'Arabadan in, tokmağı al', yerler: [{ x: 0.9, z: -6.4 }], bitince: { soz: { kim: 'sait', yazi: 'Hah, odur! Hep yerinde durur, bir tek ben kalkıp giderim.' } } },
          {
            tur: 'indir', kisi: 'sait', yer: 'durak', inis: 'sait-yeri', yazi: 'Tokmak tamam: Sait Usta\'yı köprü başına bırak',
            sohbet: [
              { kim: 'sen', yazi: 'Kim bekliyor seni orada?' },
              { kim: 'sait', yazi: 'Bilmem. Nereye gitsem biri bekliyor oluyor.' },
            ],
            bitince: { soz: { kim: 'sait', yazi: 'Sağ ol yeğenim. Tokmak tamam, gözlük tamam. Davulum… Davulum neredeydi benim?' } },
          },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Anahtar içeride', veren: 'sait', ozet: 'Veteriner Selma anahtarı arabada unutmuş, koyunlar aşı bekliyor. Yedeğini fırından al.', odul: 200,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Veteriner Selma bunu unutmaz.' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: SELMA_ARABA, kisiler: { sait: 'sait-yeri' } }, // Sait Usta indiği yerde kalır
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Veteriner Selma\'ya git' },
          { tur: 'konus', kisi: 'selma', konusma: 'anahtar' },
          { tur: 'yukle', yer: 'firin', yuk: { tur: 'koli', adet: 1, ad: 'yedek anahtar' }, eylem: 'Yedek anahtarı al', sn: 2, yazi: 'Fırından yedek anahtarı al', bitince: { soz: { kim: 'sen', yazi: 'Fırıncı anahtarın yanına bir de simit koydu. "O hep ikisini birden alır" dedi.' } } },
          { tur: 'islem', yer: 'selma-araba', kip: 'yaya', eylem: 'Arabanın kapısını aç', surerken: 'Anahtar dönüyor, kapı nazlanıyor', sn: 4, yazi: 'Yedek anahtarı Selma\'ya götür, kapıyı aç' },
          { tur: 'konus', kisi: 'selma', konusma: 'borc' },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Sofrada tuz yok', veren: 'sait', ozet: 'Kadriye Teyze sofrayı kurmuş, tuzu bitmiş. Bakkaldan al, Aşağı Külecik\'e yetiştir.', odul: 450,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true }, odul: 650, neden: 'Veteriner Selma borcunu ödedi: +200 ₺' }, { bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'tuz', bozukAraba: SELMA_ARABA, kisiler: { sait: 'sait-yeri' } },
          { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'koli', adet: 1, ad: 'iki paket tuz' }, eylem: 'Tuzu al', sn: 2, yazi: 'Çarşıdaki bakkaldan iki paket tuz al' },
          { tur: 'git', yer: 'kulecik', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'Tuzu yetiştir: Aşağı Külecik köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Dayım "tok gitme" dedi. Sabahtan beri bir çayla duruyorum zaten.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'kadriye', konusma: 'tuz-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'sait', yazi: 'Beklettim mi yeğenim? Ben de şimdi geldim. Sabah gelecektim aslında.' },
        { kim: 'sait', yazi: 'Dayın dizinden ameliyat oldu, Ağrı\'da kızının yanında. Araba sana kaldı.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'soz' }, { yazi: 'Dayım nasıl, sesi iyi mi?', bayrak: { arabaSozu: 'dayim' }, git: 'dayi' }] },
        { etiket: 'soz', kim: 'sait', yazi: 'Bak yeğenim. Beni çok düğüne taşıdı bu, hiçbirinde kabahat onda değildi.', git: 'defter' },
        { etiket: 'dayi', kim: 'sait', yazi: 'İyi. Telefonda bana yarım saat kızdı, keyfi yerinde.' },
        { etiket: 'defter', kim: 'sen', yazi: 'Torpidoda bir defter duruyor usta.' },
        { kim: 'sait', yazi: 'Dayının defteri. Verdiği sözler orada. Biri de benim, sonra anlatırım.' },
        { kim: 'sait', yazi: 'Al anahtarı, beni de köprü başına bırak. Yarım saat önce orada olacaktım.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Sait Usta geldi mi, yoksa hâlâ bekliyor musun?', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabaya bindin mi, ısındınız mı birbirinize?', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Geldi dayı. Köprü başına bıraktım, iki kere.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'sen', yazi: 'Bindim dayı. Sesin iyi geliyor.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Aferin, günün zor işi oydu. Şimdi kolayını söyleyeyim.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Ses iyi, diz kötü. Şimdi beni dinle.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Veteriner Selma yolda kalmış. Arabası sağlam, anahtarı da sağlam.' },
        { kim: 'sen', yazi: 'O zaman derdi ne?' },
        { kim: 'dayi', yazi: 'Anahtar arabanın içinde, Selma dışında. İki yüz koyun da sıraya girmiş, aşı bekliyor.' },
      ],
      anahtar: [
        { kim: 'selma', yazi: 'Bakma öyle. Ben anahtarı görüyorum, o da beni görüyor. Arada kapı var.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Yedeği yok mu bunun?' },
        { kim: 'selma', yazi: 'Fırında var. Her hafta unutuyorum diye oraya bıraktım, simitlerin yanına.' },
        { kim: 'selma', yazi: 'Sen getir, ben de telefonda koyunları oyalayayım.' },
      ],
      borc: [
        { kim: 'selma', yazi: 'Açıldı! Haber verin koyunlara, geliyorum. Borcum ne kadar?' },
        { sec: [{ yazi: 'İki yüz lira yeter.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Koyunlara hediyem olsun, para istemem.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'selma', yazi: 'Al, hakkın. Bu sefer anahtarı boynuma asıyorum, çan gibi.', git: 'son' },
        { etiket: 'yoldas', kim: 'selma', yazi: 'Olmaz öyle ama şimdi tartışamam. Ben kimseye borçlu kalmam, bilmiş ol.' },
      ],
      tuz: [
        { kim: 'dayi', yazi: 'Selma aradı. Aşılar bitmiş, koyunun biri iki kere sıraya girmiş. Eline sağlık.', bayrakVarsa: { onsoz2Burada: true } },
        { kim: 'dayi', yazi: 'Yolda kalan yoluna gitmiş, eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: false } },
        { kim: 'dayi', yazi: 'Bir iş daha var, bu acele: Kadriye Teyze sofrayı kurmuş, tuzu bitmiş.' },
        { kim: 'sen', yazi: 'Tuz için mi acele?' },
        { kim: 'dayi', yazi: 'Kırk kişi oturmuş, kaşıklar havada bekliyor. Bakkaldan iki paket al, koş.' },
        { kim: 'sen', yazi: 'Köyü neresi?' },
        { kim: 'dayi', yazi: 'Aşağı Külecik. Tok gitme sakın, seni sofraya oturtmadan bırakmaz.' },
      ],
      'tuz-teslim': [
        { kim: 'kadriye', yazi: 'Rıza\'nın arabası bu! İçinden sen çıktın ama olsun, sofra hazır.' },
        { kim: 'sen', yazi: 'Tuzu getirdim Kadriye Teyze. Kırk kişi nerede?' },
        { kim: 'kadriye', yazi: 'Kırk mı? Üç kişiyiz. Rıza\'ya öyle demesem yarın gelirdin.' },
        { kim: 'sen', yazi: 'Haklısın. Ben yemeyeyim ama, tokum.' },
        { kim: 'kadriye', yazi: 'Dayın da öyle derdi, sonra üç tabak yerdi.' },
        { kim: 'kadriye', yazi: 'Veteriner Selma uğradı, sana iki yüz lira bıraktı. "Borcum" dedi.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } },
        { kim: 'kadriye', yazi: 'Yolda yardım ettiğin biri aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: false } },
        { kim: 'sen', yazi: 'Peki, bir tabak o zaman.' },
        { kim: 'kadriye', yazi: 'Bir tabakla kalkan görülmedi bu evden. Otur evlat.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Kadriye aradı. Tuz yetişmiş, sen de iki tabak yemişsin. Doğru mu?' },
        { kim: 'sen', yazi: 'Üç. Dayı, defteri açtım. Sekiz ilçe, sekiz söz var.' },
        { kim: 'dayi', yazi: 'Söz verirken yol kısa görünüyor yeğenim. Hepsi yarım kaldı.' },
        { kim: 'dayi', yazi: 'Sait söyledi, arabaya gözün gibi bakacakmışsın. Geç söyledi ama söyledi.', bayrakVarsa: { arabaSozu: 'bakarim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın, duydum. Sözlere de öyle bak.', bayrakVarsa: { arabaSozu: 'bakarim', onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Sait söyledi, gelir gelmez beni sormuşsun. İyiyim ben, şimdi daha iyiyim.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Gelir gelmez beni sormuşsun. İyiyim ben, şimdi daha iyiyim.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Hangisinden başlayayım?' },
        { kim: 'dayi', yazi: 'Sana en yakın olandan. Tuttuğun her söz için sahibinden bir imza al, yeter.' },
      ],
    },
  },
};
