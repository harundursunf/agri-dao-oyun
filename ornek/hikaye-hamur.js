// Hikâye içeriği: Hamur (ilçenin kişisi: Bese Nine). Biçim hikaye-motor.js'in başında; denetim: node araclar/hikaye-denetle.mjs hamur
// Önsöz: Bir bardak çay (dökmeden götür) · Kraliçe nerede? (kovan dinle) · Koçun çanı (Sarıbuğday, süreli). Kimlikler, bayraklar ve 770 ₺ her ilçede aynı.
// İlçe: Yedi renk (ip toplama) · Kilimdeki yerler (misafir gezdirme) · Boş düğüm (imza). Bilmece Bese Nine'nin kendi sözüdür, yöreden derlenmedi; cevabı "yol".
// Şoşik Kalesi'ne arabayla gidilmez: kasabadan 27,8 km, tek yönlü yol yüzünden dönüş 39,5 km. Kaleyi misafir anlatır.
// Köyler: Buzhane 6,4 km ve Hatun Komu 5,4 km, gidiş dönüş aynı yol. Adımova ve Yoğunhisar seçilmedi (tek yön yüzünden bir yanı 18–20 km).
import { YER, KOY_YOLU } from './hikaye-onsoz.js';
const Y = YER.hamur;

const BESE = { ad: 'Bese Nine', is: 'Kilimci', govde: 6, boya: ['#7a2f3a', '#40343a', '#e8dfcf'], renk: '#e2a24a' };
const EV = { ...Y.inisKisi, ad: 'Bese Nine\'nin evi' }, EV_YOLU = { x: Y.inis.x, z: Y.inis.z, ad: 'Bese Nine\'nin evi', r: 15 }; // önsözde indiği yer: sonra da hep orada durur
const ARI_ARABASI = { ...Y.araba, arac: 'panelvan' };
const KOVANLAR = [[-153.2, 82.4], [-159.7, 86.7], [-149.5, 86.7], [-145.3, 80.5], [-151.6, 80.4], [-150.6, 81.4], [-149.6, 82.4], [-148.6, 83.4], [-147.6, 84.4], [-146.6, 85.4]].map(([x, z], i) => ({ tur: 'kovan', x, z, yon: 2.4 + ((i * 7) % 5) * 0.12 })); // ilk dördü dinlenecek kovanlar (onsoz-2 topla noktaları)

export const HIKAYE = {
  ilce: 'hamur',
  kisi: 'bese',
  kisiler: {
    bese: { ...BESE, yer: EV },
    rasim: { ad: 'Terzi Rasim', is: 'Terzi', govde: 4, boya: ['#4a5a6b', '#2f3136', null], renk: '#8fb7d9', yer: { x: 77.6, z: -83.7, kenar: true } }, // ilce.js: Çarşı Dükkânı 1
    yakup: { ad: 'Berber Yakup', is: 'Berber', govde: 3, boya: ['#dfe3e6', '#39404d', null], renk: '#9fd6b0', yer: { x: -257.5, z: 221.5, kenar: true } }, // ilce.js: Yeni Mahalle
    sultan: { ad: 'Sultan Hala', is: 'Yün eğirir', govde: 6, boya: ['#3f5e6e', '#35373f', '#d9c7a8'], renk: '#7fc3cf', yer: { x: -2137, z: 2882, kenar: true } },
    suna: { ad: 'Suna Hanım', is: 'Desen çizer', govde: 7, boya: ['#5b6f4a', '#3b3f52', null], renk: '#c9d27a', yer: { x: 598.1, z: -472.2, yon: 0.79 } }, // kasabanın kuzey girişi (ilce.js: giris)
    hazal: { ad: 'Hazal Nine', is: 'Bese\'nin tezgâh arkadaşı', govde: 6, boya: ['#5a4a72', '#3a3440', '#cfe0d6'], renk: '#c3a6e6', yer: { x: 535.3, z: 3754, kenar: true } },
  },
  yerler: {
    'nine-yolu': EV_YOLU,
    'nine-evi': EV,
    buzhane: { x: -2143.1, z: 2890.8, ad: 'Buzhane', r: 18 },
    'kumbet-yolu': { x: 310.7, z: -262.4, ad: 'Hamur Kümbeti yolu', r: 14 }, // kümbete giden yürüyüş yolunun başı (hamur-kumbet.js YOL_B); arada bina yok
    'kumbet-basi': { x: 314, z: -258.1, yon: 0.93 },
    kanyon: { x: -59.5, z: -362.4, ad: 'Mandalık Çayı kanyonu', r: 14 }, // ilce.js: hızlı durak "kanyon"
    'kanyon-basi': { x: -63.7, z: -369.4, yon: 2.9 },
    kopru: { x: 948.4, z: -815.8, ad: 'Kanyonun öbür ucu', r: 14 }, // eski ana caddenin çay köprüsünden önce
    'kopru-basi': { x: 954.1, z: -810.1, yon: 2.6 },
    'hatun-komu': { x: 533.1, z: 3756.1, ad: 'Hatun Komu', r: 18 },
    'hatun-inis': { x: 532.5, z: 3752, kenar: true },
  },
  gorevler: [
    {
      id: 'hamur-1', ad: 'Yedi renk', veren: 'bese', ozet: 'Bese Nine\'nin iplerini üç kişiden topla. Her ipin yanında bilmecenin bir parçası var.', odul: 1100,
      adimlar: [
        { tur: 'konus', kisi: 'bese', konusma: 'bese-tanis' },
        { tur: 'konus', kisi: 'rasim', konusma: 'rasim-ip', yazi: 'Çarşıda Terzi Rasim\'den ipleri al' },
        { tur: 'konus', kisi: 'yakup', konusma: 'yakup-ip', yazi: 'Yeni Mahalle\'de Berber Yakup\'u bul' },
        {
          tur: 'git', yer: 'buzhane', dur: true, kip: 'arac', yazi: 'Son iki renk için Buzhane\'ye git',
          sohbet: [
            { kim: 'sen', yazi: 'Evden çıkar, evden ayrılmaz. Köyü köye bağlar, düğüm bilmez.' },
            { kim: 'sen', yazi: 'Kedi desem köy bağlamaz. Muhtar desem, o zaten kendisi sanıyor.' },
          ],
        },
        { tur: 'konus', kisi: 'sultan', konusma: 'sultan-ip' },
        { tur: 'topla', yerler: [{ x: -2139, z: 2868, kenar: true }, { x: -2152, z: 2880, kenar: true }, { x: -2152, z: 2897, kenar: true }, { x: -2157, z: 2912, kenar: true }], ad: 'yumak', nesne: 'yumak', eylem: 'Yumağı al', yazi: 'Rüzgârın aldığı yumakları topla' },
        { tur: 'konus', kisi: 'sultan', konusma: 'sultan-bilmece', yazi: 'Yumakları Sultan Hala\'ya göster' },
        {
          tur: 'git', yer: 'nine-yolu', dur: true, kip: 'arac', depo: true, yazi: 'İpleri Bese Nine\'ye götür',
          sohbet: [
            { kim: 'sen', yazi: 'Kilime sığar, heybeye sığmaz.' },
            { kim: 'sen', yazi: 'Üç parça da tamam, cevap hâlâ yok. Nine beni bilerek dolaştırıyor.' },
          ],
        },
        { tur: 'konus', kisi: 'bese', konusma: 'bese-yedinci' },
      ],
    },
    {
      id: 'hamur-2', ad: 'Kilimdeki yerler', veren: 'bese', ozet: 'Misafire kilimdeki kara şeridi, dik çizgileri ve kaleyi buldur.', odul: 600, sart: { bitti: ['hamur-1'] },
      adimlar: [
        { tur: 'konus', kisi: 'bese', konusma: 'bese-misafir' },
        {
          tur: 'yolcu', kisi: 'suna', yer: 'kumbet-yolu', inis: 'kumbet-basi', yazi: 'Suna Hanım\'ı kümbetin yoluna götür',
          sohbet: [
            { kim: 'suna', yazi: 'Suna ben. Kalemim… bir dakika, kalemim nerede?' },
            { kim: 'sen', yazi: 'Kulağınızın arkasında.' },
            { kim: 'suna', yazi: 'Hah. Günde on kere ararım onu.' },
          ],
        },
        { tur: 'konus', kisi: 'suna', konusma: 'kumbet' },
        { tur: 'bekle', sn: 8, yer: 'kumbet-yolu', yazi: 'Suna Hanım kuşağı çiziyor, biraz bekle' },
        {
          tur: 'yolcu', kisi: 'suna', yer: 'kanyon', inis: 'kanyon-basi', yazi: 'Sırada dik çizgiler var: kanyona git',
          sohbet: [
            { kim: 'suna', yazi: 'Nine kaleyi hiç görmemiş, doğru mu?' },
            { kim: 'sen', yazi: 'Doğru. Anlatanı dinlemiş, dokumuş.' },
            { kim: 'suna', yazi: 'Ben baktığım çaydanlığı çizemiyorum, kadın dinleyip kale dokumuş.' },
          ],
        },
        { tur: 'konus', kisi: 'suna', konusma: 'kanyon' },
        { tur: 'islem', yer: 'kanyon-basi', kip: 'yaya', eylem: 'Yere bir göz at', surerken: 'Otların arasında kalem arıyorsun', sn: 5, yazi: 'Düşen kalemi ara', bitince: { soz: { kim: 'suna', yazi: 'Dur, dur! Yine kulağımın arkasındaymış.' } } },
        {
          tur: 'yolcu', kisi: 'suna', yer: 'kopru', inis: 'kopru-basi', yazi: 'Kanyonun öbür ucuna git',
          sohbet: [
            { kim: 'suna', yazi: 'Üçüncü nakış Şoşik Kalesi. Dün oradaydım, Karlıca köyünde.' }, // Kaynak: KAYNAKLAR.md, Şoşik Kalesi (Karlıca köyü)
            { kim: 'sen', yazi: 'Orası epey yol.' },
            { kim: 'suna', yazi: 'Değdi ama. Durunca anlatayım, ben elimle kolumla anlatırım.' },
          ],
        },
        { tur: 'konus', kisi: 'suna', konusma: 'kale' },
        { tur: 'yolcu', kisi: 'suna', yer: 'nine-yolu', yazi: 'Suna Hanım\'ı Bese Nine\'ye götür' },
        { tur: 'konus', kisi: 'bese', konusma: 'kilim-son' },
      ],
    },
    {
      id: 'hamur-3', ad: 'Boş düğüm', veren: 'bese', ozet: 'Bese Nine\'yi kilimiyle Hatun Komu\'na götür, sarsmadan. Orada bekleyen biri var.', odul: 1500, imza: true, sart: { bitti: ['hamur-2'] },
      adimlar: [
        { tur: 'konus', kisi: 'bese', konusma: 'bese-yola' },
        {
          tur: 'yolcu', kisi: 'bese', yer: 'hatun-komu', inis: 'hatun-inis', memnuniyet: true, yazi: 'Sarsmadan Hatun Komu\'na git',
          sohbet: [
            { kim: 'bese', yazi: 'Şu viraja bak! Ben onu sağa dokudum, yol sola dönüyormuş.' },
            { kim: 'sen', yazi: 'Sökecek misin?' },
            { kim: 'bese', yazi: 'Yok. Kilimi ters çevirince doğru oluyor.' },
            { kim: 'sen', yazi: 'Hızım iyi mi nine?' },
            { kim: 'bese', yazi: 'Yavaş git. Kırk yıl geç kaldık, on dakika daha kimseyi üzmez.' },
          ],
        },
        { tur: 'konus', kisi: 'hazal', konusma: 'kavusma' },
        { tur: 'islem', yer: 'hazal', kip: 'yaya', eylem: 'İpin ucunu gergin tut', surerken: 'Son düğüm atılıyor, ipi bırakma', sn: 7, bitince: { soz: { kim: 'hazal', yazi: 'Oldu! Kırk yıllık iş, çay demlenmeden bitti.' } } },
        {
          tur: 'yolcu', kisi: 'bese', yer: 'nine-yolu', inis: 'nine-evi', depo: true, yazi: 'Bese Nine\'yi evine götür',
          sohbet: [
            { kim: 'bese', yazi: 'Hazal\'ın torunu deponu doldurmuş. Para sorma, küser.' },
            { kim: 'sen', yazi: 'Nine, bilmece ne oldu?' },
            { kim: 'bese', yazi: 'Söyle bakalım baştan.' },
            { kim: 'sen', yazi: 'Evden çıkar, evden ayrılmaz. Köyü köye bağlar, düğüm bilmez.' },
            { kim: 'sen', yazi: 'Kilime sığar, heybeye sığmaz.' },
            { kim: 'bese', yazi: 'Aferin, eksiksiz. Cevabını eve varınca konuşuruz, şimdi önüne bak.' },
          ],
        },
        { tur: 'konus', kisi: 'bese', konusma: 'bese-imza' },
      ],
    },
  ],
  konusmalar: {
    // ---- 1. Yedi renk ----
    'bese-tanis': [
      { kim: 'bese', yazi: 'Geldin mi evlat? Otur diyecektim ama kilimin ipi bitti, sana iş çıktı.' },
      { kim: 'sen', yazi: 'Ne ipi lazım nine?' },
      { kim: 'bese', yazi: 'Yedi renk. İkisi Terzi Rasim\'de, ikisi Berber Yakup\'ta, ikisi de Buzhane\'de.' },
      { kim: 'sen', yazi: 'Altı etti. Defterde bir de "yarım bilmece" yazıyor.' },
      { sec: [{ yazi: 'Önce bilmeceyi bitirsen?', bayrak: { hamurBilmece: 'acele' }, git: 'a' }, { yazi: 'Önce ipler, bilmece bekler.', bayrak: { hamurBilmece: 'sabir' }, git: 'b' }] },
      { etiket: 'a', kim: 'bese', yazi: 'Olmaz. Parçalarını iplere sardım, ipi kim verirse o söyleyecek.', git: 'son' },
      { etiket: 'b', kim: 'bese', yazi: 'İyi. Zaten parçalarını iplere sardım, ipi kim verirse o söyleyecek.' },
    ],
    'rasim-ip': [
      { kim: 'rasim', yazi: 'Bese Nine\'nin ipi mi? Hazır. On iki metre kırmızı, on iki metre mavi.' },
      { kim: 'sen', yazi: 'Tam on iki mi?' },
      { kim: 'rasim', yazi: 'Ben ölçmeden uyuyamam. Dün gece kediyi ölçtüm, kırk altı santim.' },
      { kim: 'sen', yazi: 'Nine sana bir de söz bırakmış.' },
      { kim: 'rasim', yazi: '"Evden çıkar, evden ayrılmaz." Kapıdır dedim, kapıyı da ölçtüm. Değilmiş.' },
      { kim: 'rasim', yazi: 'Gerisi Berber Yakup\'ta. Dikkat et, lafa tutar.' },
    ],
    'yakup-ip': [
      { kim: 'yakup', yazi: 'Hoş geldin, otur! Tıraş on dakika, haberler yarım saat.' },
      { kim: 'sen', yazi: 'Bese Nine\'nin ipleri için geldim.' },
      { kim: 'yakup', yazi: 'Haa, sarıyla yeşil. Perdeyi onlarla bağlamıştım, dur çözeyim.' },
      { kim: 'sen', yazi: 'Bilmecenin bir parçası da sendeymiş.' },
      { kim: 'yakup', yazi: '"Köyü köye bağlar, düğüm bilmez." Bir haftadır dükkân bunu konuşuyor.' },
      { kim: 'sen', yazi: 'Bilen çıktı mı?' },
      { kim: 'yakup', yazi: 'Biri minibüs dedi. Muhtar "o benim" dedi. İkisi de değilmiş.' },
    ],
    'sultan-ip': [
      { kim: 'sultan', yazi: 'Yetiş! Yumakları yıkayıp duvara dizmiştim, rüzgâr aldı götürdü!' },
      { kim: 'sen', yazi: 'Kaç taneydi?' },
      { kim: 'sultan', yazi: 'Dört. Yol kenarında bir yerdedirler. Tavuklar da peşinde, yem sanıyorlar.' },
      { kim: 'sen', yazi: 'Sen tavukları tut, ben yumakları.' },
    ],
    'sultan-bilmece': [
      { kim: 'sultan', yazi: 'Dördü de tamam! İki beyaz, iki siyah. Boya yok bunda, koyun nasılsa öyle.' },
      { kim: 'sen', yazi: 'Bilmecenin sonu da sendeymiş Sultan Hala.' },
      { kim: 'sultan', yazi: '"Kilime sığar, heybeye sığmaz." Bizim bey fil dedi.' },
      { kim: 'sen', yazi: 'Sen ne dedin?' },
      { kim: 'sultan', yazi: 'Ben bildim. Ama söylersem Bese bir ay benimle konuşmaz.' },
      { kim: 'sultan', yazi: 'Hadi git, akşama kalma. Deponu doldurttum, yolda kalıp beni utandırma.' },
    ],
    'bese-yedinci': [
      { kim: 'bese', yazi: 'Dur, sayayım. Kırmızı, mavi, sarı, yeşil, beyaz, siyah. Altısı tamam.' },
      { kim: 'sen', yazi: 'Yedinci hangisi?' },
      { kim: 'bese', yazi: 'Onu sana bıraktım. Sandıkta üç yumak var, birini seç. Son düğüm ondan olacak.' },
      { sec: [{ yazi: 'Turuncu olsun.', bayrak: { hamurRenk: 'turuncu' }, git: 'a' }, { yazi: 'Mor olsun.', bayrak: { hamurRenk: 'mor' }, git: 'b' }, { yazi: 'Kahverengi olsun.', bayrak: { hamurRenk: 'toprak' }, git: 'c' }] },
      { etiket: 'a', kim: 'bese', yazi: 'Turuncu ha? Kedi de hep onunla oynuyordu, kıskanacak.', git: 'd' },
      { etiket: 'b', kim: 'bese', yazi: 'Mor ha? Akşam olunca dağlar da o renk, yakışır.', git: 'd' },
      { etiket: 'c', kim: 'bese', yazi: 'Kahverengi ha? Bilmeceye en çok sen yaklaştın, haberin yok.' },
      { etiket: 'd', kim: 'sen', yazi: 'Peki cevabı ne nine?' },
      { kim: 'bese', yazi: 'Kilim bitince. Uğra yine, sana bir misafirim var.' },
    ],
    // ---- 2. Kilimdeki yerler ----
    'bese-misafir': [
      { kim: 'bese', yazi: 'Dayın bana söz vermişti: kilimdeki yerleri bir misafire gösterecekti.' },
      { kim: 'sen', yazi: 'Defterde yazıyor. Misafir geldi mi?' },
      { kim: 'bese', yazi: 'Suna Hanım, desen çizer. Kasabanın kuzey girişinde indi, seni bekliyor.' },
      { kim: 'sen', yazi: 'Nereleri göstereyim?' },
      { kim: 'bese', yazi: 'Kilimde üç nakış var: kara şerit, dik çizgiler, bir de hiç görmediğim bir kale. Bulun bakalım.' },
    ],
    kumbet: [
      { kim: 'suna', yazi: 'Türbe orası, değil mi? Sesimi kısayım.' },
      { kim: 'sen', yazi: 'Hamur Kümbeti. Buradan bakalım, rahatsız etmeyelim.' },
      { kim: 'suna', yazi: 'Dürbünüm var. Taşı açık renk, ortasından simsiyah bir kuşak dolanıyor.' }, // Kaynak: KAYNAKLAR.md [ÇD] açık renk tüf, siyah bazalt kuşaklar
      { kim: 'sen', yazi: 'Kilimdeki kara şerit!' },
      { kim: 'suna', yazi: 'Ta kendisi. Kitabesine göre 1812 ya da 1813\'te yapılmış, okumuştum.' }, // Kaynak: KAYNAKLAR.md [ÇD, T] H. 1227
      { kim: 'suna', yazi: 'Bir dakika ver, şunu çizeyim. Kalem… kulağımda, tamam.' },
    ],
    kanyon: [
      { kim: 'suna', yazi: 'Şu taşlara bak, yan yana dizilmişler. Kalem kutusu gibi.' }, // Kaynak: hamur-kanyon.js başı: düzgün düşey bazalt sütunlar
      { kim: 'sen', yazi: 'Kilimdeki dik çizgiler bunlar olmalı.' },
      { kim: 'suna', yazi: 'Altından geçen de Mandalık Çayı. Kilimde mavi bir ip vardı, demek oymuş.' },
      { kim: 'suna', yazi: 'Kalem kutusu dedim de… Kalemim! Düştü galiba.' },
      { kim: 'sen', yazi: 'Durun, bir bakayım.' },
    ],
    kale: [
      { kim: 'suna', yazi: 'Şoşik Kalesi bir kayanın başında, üç yanı uçurum. Bir duvarı hâlâ ayakta.' }, // Kaynak: KAYNAKLAR.md [Ç] Şoşik Kalesi
      { kim: 'sen', yazi: 'Kilimdeki kalenin dört duvarı da sapasağlam.' },
      { kim: 'suna', yazi: 'Ona öyle anlatmışlar. Söyleyelim mi, ne dersin?' },
      { sec: [{ yazi: 'Söyleyelim, kızmaz.', bayrak: { hamurKale: 'soyle' }, git: 'a' }, { yazi: 'Kalsın, onun kalesi sağlam dursun.', bayrak: { hamurKale: 'sus' }, git: 'b' }] },
      { etiket: 'a', kim: 'suna', yazi: 'Sen söyle ama. Ben misafirim, çayımı içmeden kovulmayayım.', git: 'son' },
      { etiket: 'b', kim: 'suna', yazi: 'Anlaştık. Sorarsa öksürürüm.' },
    ],
    'kilim-son': [
      { kim: 'bese', yazi: 'Geldiniz. Kilimim doğru mu söylemiş, yalan mı?' },
      { kim: 'suna', yazi: 'Kara şerit kümbetin kuşağıymış, dik çizgiler kanyonun taşları.' },
      { kim: 'sen', yazi: 'Yalnız kalenin tek duvarı ayaktaymış nine. Sen dördünü dokumuşsun.', bayrakVarsa: { hamurKale: 'soyle' } },
      { kim: 'bese', yazi: 'Bana dört diye anlattılar. Sökmem, dibine birkaç yıkık taş dokurum, olur biter.', bayrakVarsa: { hamurKale: 'soyle' } },
      { kim: 'bese', yazi: 'Kaleye gelince öksürük tuttu seni. Yanlış dokumuşum, belli.', bayrakVarsa: { hamurKale: 'sus' } },
      { kim: 'sen', yazi: 'Böylesi daha güzel nine, ondan sustuk.', bayrakVarsa: { hamurKale: 'sus' } },
      { kim: 'suna', yazi: 'Bir de şu var: Hatun Komu\'nda bir evde bu kilimin eşini gördüm. Son düğümü boştu.' },
      { kim: 'bese', yazi: 'Hazal\'ın evidir o. Demek o da atmamış son düğümü.' },
    ],
    // ---- 3. Boş düğüm ----
    'bese-yola': [
      { kim: 'bese', yazi: 'Bugün ben de biniyorum evlat. Kilim de biniyor.' },
      { kim: 'sen', yazi: 'Hazal Nine\'ye mi?' },
      { kim: 'bese', yazi: 'Ona. Genç kızken aynı tezgâhta otururduk. Kilimi ikiye böldük, son düğüm kaldı.' },
      { kim: 'sen', yazi: 'Hiç mi görüşmediniz?' },
      { kim: 'bese', yazi: 'Görüşürüz. Her seferinde biri kilimi evde unutur, "bir dahakine" deriz.' },
      { sec: [{ yazi: 'Kilimi bagaja koyayım.', bayrak: { hamurKilim: 'bagaj' }, git: 'a' }, { yazi: 'Kilim kucağında dursun.', bayrak: { hamurKilim: 'kucak' }, git: 'b' }] },
      { etiket: 'a', kim: 'bese', yazi: 'Koy ama takım çantasını uzağa it. Yağ lekesi çıkmaz.', git: 'son' },
      { etiket: 'b', kim: 'bese', yazi: 'Dursun. Ağır ama alıştım, kırk yıldır dizimde.' },
    ],
    kavusma: [
      { kim: 'hazal', yazi: 'Bese! Haber verseydin hamur yoğururdum.' },
      { kim: 'bese', yazi: 'Hamur\'dan geliyorum zaten, yoğrula yoğrula.', bayrakVarsa: { 'hamur-3-memnun': false } },
      { kim: 'bese', yazi: 'Hamur\'dan geliyorum zaten. Ama bu evlat beni hiç yoğurmadan getirdi.', bayrakVarsa: { 'hamur-3-memnun': true } },
      { kim: 'hazal', yazi: 'Kilim biraz benzin kokuyor. Olsun, yoldan geldiği belli.', bayrakVarsa: { hamurKilim: 'bagaj' } },
      { kim: 'hazal', yazi: 'Kilimi kucağında getirmiş, bebek gibi. Ver şu ucunu.', bayrakVarsa: { hamurKilim: 'kucak' } },
      { kim: 'sen', yazi: 'Son düğümün ipi de burada.' },
      { kim: 'hazal', yazi: 'Turuncu! Bunu Bese seçmemiştir, o hep kırmızı derdi.', bayrakVarsa: { hamurRenk: 'turuncu' } },
      { kim: 'hazal', yazi: 'Mor! Benim yarımda da mor vardı, tutar bunlar.', bayrakVarsa: { hamurRenk: 'mor' } },
      { kim: 'hazal', yazi: 'Kahverengi. Yola serersen kaybolur bu, ama güzel.', bayrakVarsa: { hamurRenk: 'toprak' } },
      { kim: 'hazal', yazi: 'Biz çekeriz, sen ucunu gergin tut.' },
    ],
    'bese-imza': [
      { kim: 'bese', yazi: 'Geldik. Bildin mi cevabı?' },
      { sec: [{ yazi: 'Yol.', bayrak: { hamurCevap: 'bildi' }, git: 'a' }, { yazi: 'Bilemedim, sen söyle.', bayrak: { hamurCevap: 'bilemedi' }, git: 'b' }] },
      { etiket: 'a', kim: 'bese', yazi: 'Yol ya! Hazal da bir haftada bilmişti, sen ondan hızlısın.', git: 'c' },
      { etiket: 'b', kim: 'bese', yazi: 'Yol, evlat. Günlerdir üstünde gidip geliyorsun.' },
      { etiket: 'c', kim: 'bese', yazi: 'Baştan söyleseydim ipleri kim toplayacaktı?', bayrakVarsa: { hamurBilmece: 'acele' } },
      { kim: 'bese', yazi: '"Bilmece bekler" demiştin. Bekledi işte.', bayrakVarsa: { hamurBilmece: 'sabir' } },
      { kim: 'sen', yazi: 'Kilimin ortasında bir yer hâlâ boş ama.' },
      { kim: 'bese', yazi: 'O başka. O günü dokudum: sekiz düğüm var, dokuzuncunun yeri boş.' },
      { kim: 'sen', yazi: 'Kimin yeri?' },
      { kim: 'bese', yazi: 'Onu dayına sor. Ver defteri, imza diye bir düğüm çizeyim.' },
    ],
  },

  onsoz: {
    kisiler: {
      bese: { ...BESE, yer: Y.kisi },
      bekir: { ad: 'Arıcı Bekir', is: 'Arıcı', govde: 2, boya: ['#d9cda6', '#4a4d55', null], renk: '#f0c890', yer: Y.kalanKisi },
      musa: { ad: 'Musa Dede', is: 'Çoban', govde: 1, boya: ['#5c5140', '#3b3a36', null], renk: '#b7c79a', yer: Y.koyKisi },
    },
    yerler: {
      durak: { ...EV_YOLU },
      kalan: { ...Y.kalan, ad: 'Yolda kalan araba', r: 16 },
      'bekir-araba': { ...Y.araba, ad: 'Bekir\'in arabası' },
      demirci: { x: 54.7, z: -30.1, ad: 'Demirci', r: 14 },
      saribugday: { ...Y.koy, ad: 'Sarıbuğday köyü', r: 18 },
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Bir bardak çay', veren: 'bese', ozet: 'Arabayı Bese Nine\'den teslim al, onu elindeki çayı dökmeden evine bırak.', odul: 120,
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'bese', konusma: 'tanis', yazi: 'Arabanın yanındaki Bese Nine ile konuş' },
          {
            tur: 'yolcu', kisi: 'bese', yer: 'durak', inis: 'nine-evi', memnuniyet: true, sarsinti: 3, yazi: 'Çayı dökmeden Bese Nine\'yi evine bırak',
            sohbet: [
              { kim: 'bese', yazi: 'Ağır git evlat. Ben bu yolu kilime dokudum, sarsıp sökme.' },
              { kim: 'sen', yazi: 'Kilimde yol mu var?' },
              { kim: 'bese', yazi: 'Bütün Hamur var. Bir de bilmecem var ama yarısını söylerim.' },
              { kim: 'sen', yazi: 'Öbür yarısı?' },
              { kim: 'bese', yazi: 'O da başka güne. Sen bana değil, bardağa bak.' },
            ],
          },
          { tur: 'konus', kisi: 'bese', konusma: 'cay-son' },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Kraliçe nerede?', veren: 'bese', ozet: 'Arıcı Bekir yolda kaldı: kraliçe arı kovanını şaşırmış. Kovanları dinle, onu bul.', odul: 200,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Arıcı Bekir bunu unutmaz.' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: ARI_ARABASI, esya: KOVANLAR, kisiler: { bese: 'nine-evi' } }, // Bese Nine indiği yerde kalır
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Arıcı Bekir\'e git' },
          { tur: 'konus', kisi: 'bekir', konusma: 'kralice' },
          {
            tur: 'topla', sirali: true, ad: 'kovan', eylem: 'Kovanı dinle', yazi: 'Kovanlara kulağını daya, sessizini bul',
            yerler: [
              { x: -153.2, z: 82.4, soz: { kim: 'bekir', yazi: 'Vızıltı normal. Onlar çay molasında.' } }, { x: -159.7, z: 86.7, soz: { kim: 'sen', yazi: 'Bunun içinde biri horluyor Bekir Usta.' } },
              { x: -149.5, z: 86.7, soz: { kim: 'bekir', yazi: 'O kovan hep küstür, üstüne alınma.' } }, { x: -145.3, z: 80.5 },
            ],
            bitince: { soz: { kim: 'bekir', yazi: 'Orası sustu mu? Kraliçe oradadır, emir veriyordur! Sende arıcı kulağı varmış.' } },
          },
          { tur: 'islem', yer: 'bekir-araba', kip: 'yaya', eylem: 'Kovanları arabaya diz', surerken: 'On kovan, sıfır sokma. Şimdilik.', sn: 8 },
          { tur: 'konus', kisi: 'bekir', konusma: 'borc', esya: null },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Koçun çanı', veren: 'bese', ozet: 'Musa Dede\'nin koçu çansız yola çıkmıyor. Çanı demirciden al, Sarıbuğday\'a yetiştir.', odul: 450,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true }, odul: 650, neden: 'Arıcı Bekir borcunu ödedi: +200 ₺' }, { bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'can', bozukAraba: ARI_ARABASI, kisiler: { bese: 'nine-evi' } },
          { tur: 'yukle', yer: 'demirci', yuk: { tur: 'koli', adet: 1, ad: 'koç çanı' }, eylem: 'Koç çanını al', sn: 2, yazi: 'Demirciden koçun çanını al' },
          { tur: 'git', yer: 'saribugday', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'Çanı yetiştir: Sarıbuğday köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Çan her tümsekte çalıyor. Arkamda bir sürü var sanki.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'musa', konusma: 'can-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'bese', yazi: 'Gel evlat, gel. Sabahtan beri bu arabaya bekçilik ediyorum.' },
        { kim: 'bese', yazi: 'Rıza dizinden ameliyat oldu, Ağrı\'da kızının yanında. Araba artık sende.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'soz' }, { yazi: 'Dayım nasıl, ağrısı var mı?', bayrak: { arabaSozu: 'dayim' }, git: 'dayi' }] },
        { etiket: 'soz', kim: 'bese', yazi: 'Bak evlat. Dayın her sabah önce onu silerdi, sonra yüzünü yıkardı.', git: 'defter' },
        { etiket: 'dayi', kim: 'bese', yazi: 'İyiymiş. Bütün gün camdan yola bakıyormuş, kızı perdeyi çekiyormuş.' },
        { etiket: 'defter', kim: 'sen', yazi: 'Torpidoda bir defter görünüyor.' },
        { kim: 'bese', yazi: 'Dayının defteri. Kime ne söz verdiyse orada. Benimki de var, acelesi yok.' },
        { kim: 'bese', yazi: 'Al anahtarı, beni Kümbet Mahallesi\'ne götür. Çayım elimde, dökersen dayına söylerim.' },
      ],
      'cay-son': [
        { kim: 'bese', yazi: 'Bardak dolu, tabak kuru! Rıza bunu ancak üçüncü yılda becerdi.', bayrakVarsa: { 'onsoz-1-memnun': true } },
        { kim: 'sen', yazi: 'Yol düzgündü nine, ben bir şey yapmadım.', bayrakVarsa: { 'onsoz-1-memnun': true } },
        { kim: 'bese', yazi: 'Yarısı bardakta, yarısı eteğimde. Rıza ilk gün bardağı da kırmıştı, sen iyisin.', bayrakVarsa: { 'onsoz-1-memnun': false } },
        { kim: 'sen', yazi: 'Çukur birden karşıma çıktı nine.', bayrakVarsa: { 'onsoz-1-memnun': false } },
        { kim: 'bese', yazi: 'O yol kırk yıldır orada evlat, sen yeni geldin. Alışırsınız birbirinize.' },
        { kim: 'bese', yazi: 'Evim burası, kapım açık. Defter torpidoda, üstüne çay dökme.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Bese Nine\'yi evine bıraktın mı?', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabaya bindin mi, ısındınız mı birbirinize?', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Bıraktım dayı. Bilmece soracaktı, yarıda kaldı.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'sen', yazi: 'Bindim dayı. Sesin iyi geliyor.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Bana da on yıl önce yarısını sordu, hâlâ bekliyorum. Şimdi beni dinle.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Ses iyi, diz kötü. Şimdi beni dinle.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Arıcı Bekir yolda kalmış. Araba sağlam, arılar yola çıkmıyor.' },
        { kim: 'sen', yazi: 'Arının yolda ne işi var?' },
        { kim: 'dayi', yazi: 'Kovan taşıyor. Kraliçe kovanını şaşırmış, o bulunmadan öbürleri kımıldamıyor. Git, bir bak.' },
      ],
      kralice: [
        { kim: 'bekir', yazi: 'Hah, geldin! On kovanı yere indirdim, kraliçe hangisinde bilmiyorum.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Nasıl anlayacağız?' },
        { kim: 'bekir', yazi: 'Kulağını daya. Öbür kovanlar dedikodu yapar, onunkinde çıt çıkmaz.' },
        { kim: 'bekir', yazi: 'Altısını ben dinledim, dördü sende. Burnunu fazla yaklaştırma.' },
      ],
      borc: [
        { kim: 'bekir', yazi: 'Tamamdır! Herkes evinde, kraliçe yerinde. Borcum ne?' },
        { sec: [{ yazi: 'İki yüz lira yeter Bekir Usta.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Yolda kalandan para alınmaz.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'bekir', yazi: 'Al, hakkın. Ön koltuğa bir kavanoz da bal koydum, kapağını sıkı tut.', git: 'son' },
        { etiket: 'yoldas', kim: 'bekir', yazi: 'Olmaz öyle. Ben arının hakkını yemem, seninkini hiç yemem. Görürsün.' },
      ],
      can: [
        { kim: 'dayi', yazi: 'Bekir aradı, kovanlar yerine varmış. Burnundan arı sokmuş ama neşesi yerinde.', bayrakVarsa: { onsoz2Burada: true } },
        { kim: 'dayi', yazi: 'Yolda kalan yoluna gitmiş, eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: false } },
        { kim: 'dayi', yazi: 'Şimdi acelesi olan bir iş: Musa Dede\'nin koçunun çanı demircide hazır.' },
        { kim: 'sen', yazi: 'Çanın acelesi mi olur?' },
        { kim: 'dayi', yazi: 'Koç çansız yola çıkmıyor, koyunlar koçsuz çıkmıyor. Bütün sürü kapıda bekliyor.' },
        { kim: 'sen', yazi: 'Nereye götüreyim?' },
        { kim: 'dayi', yazi: 'Sarıbuğday\'a. Musa Dede saat takmaz ama geç kaldığını hemen anlar.' },
      ],
      'can-teslim': [
        { kim: 'musa', yazi: 'Geldin. Gölgem şu taşa değmeden gelir demiştim.' },
        { kim: 'sen', yazi: 'Saatin yok mu dede?' },
        { kim: 'musa', yazi: 'Ömrüm koyun ardında geçti. Güneş varken saate para verilmez.' },
        { kim: 'sen', yazi: 'Ya hava kapalıysa?' },
        { kim: 'musa', yazi: 'O zaman komşuya soruyorum.' },
        { kim: 'sen', yazi: 'Çanın burada. Dayımın da selamı var.' },
        { kim: 'musa', yazi: 'Bekir kovanlarla buradan geçti, sana borcu varmış. Al şu iki yüz lirayı.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } },
        { kim: 'musa', yazi: 'Yolda yardım ettiğin biri aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: false } },
        { kim: 'musa', yazi: 'Sağ ol evlat. Rıza\'ya söyle, emaneti yine gölgeden önce geldi.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Musa Dede komşunun telefonundan aradı, arkada çan çalıyordu. "Yeğenin gölgeden hızlı" dedi.' },
        { kim: 'sen', yazi: 'Dayı, defteri açtım. Sekiz ilçe, sekiz söz var içinde.' },
        { kim: 'dayi', yazi: 'Sekizi de yarım. Suçu dizime atıyorum ama biraz da ben oyalandım.' },
        { kim: 'dayi', yazi: 'Bese Nine söyledi, arabaya gözün gibi bakacakmışsın. Deftere de öyle bak.', bayrakVarsa: { arabaSozu: 'bakarim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın. Deftere de öyle bak.', bayrakVarsa: { arabaSozu: 'bakarim', onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Bese Nine söyledi, arabadan önce beni sormuşsun. Bunu bir yere yazdım.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun. Bunu bir yere yazdım.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Hangisinden başlayayım?' },
        { kim: 'dayi', yazi: 'En yakınından. Tutulan sözü sahibine imzalat. Acelesi yok, ben buradayım.' },
      ],
    },
  },
};
