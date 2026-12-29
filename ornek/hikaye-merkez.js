// Hikâye içeriği: Ağrı Merkez (ilçenin kişisi: Gülizar Abla, otogar emanetçisi). Biçim hikaye-motor.js'in başında, denetim: node araclar/hikaye-denetle.mjs merkez
// Kişiler ve olaylar kurgudur. Gerçek olan yalnız yerler: otogar, hastane, havalimanı, Millet Bahçesi, Cumhuriyet Caddesi, üniversite; köy adları resmî listeden (veri/merkez/koyler.json).
// Sır: raftaki bavulun sahibi Rıza Dayı'dır, Gülizar bunu baştan beri bilir. Oyuncunun son cevabı 'merkezBavul' bayrağında ('soyledi' | 'sustu'); finalde (hikaye-ana.js) anılır.
// Dayı bu ilçede kızının yanında kalır ama yüz yüze görünmez, yalnız telefondadır (nedeni 'tanis' konuşmasında: "Önce defter, sonra çay").
// Öbür bayraklar: merkezTanis (Gülizar'la önsözde tanışıldı) · merkezFidan 'ikisi' | 'raf' · merkezBebek 'umut' | 'bahar' · 'merkez-2-memnun'.
// Yakıt: havalimanı otogara gidiş 9,9 + dönüş 9,7 km; bu yüzden yol üstündeki benzinlikte dolum var (sonrası 12,7 km).
import { YER, KOY_YOLU } from './hikaye-onsoz.js';

const Y = YER.merkez;

export const HIKAYE = {
  ilce: 'merkez',
  kisi: 'gulizar',
  kisiler: {
    gulizar: { ad: 'Gülizar Abla', is: 'Otogar emanetçisi', govde: 6, boya: ['#5d4468', '#3c3a40', '#d8cfe0'], renk: '#c79bdc', yer: { x: -4006, z: 672.6, yon: 3.14 } }, // otogar binasının önü (merkez-bati.js OTOGAR)
    pompaci: { ad: 'Pompacı', is: 'Benzinlik', govde: 5, boya: ['#2f6b4f', '#2f3238', null], renk: '#8fd18a', yer: 'benzinlik' },
    cemil: { ad: 'Cemil Amca', is: 'Uçak yolcusu', govde: 4, boya: ['#6b5a45', '#40403c', null], renk: '#b7c98a', yer: { x: -2497.7, z: 7244.6, yon: -1.31 } }, // terminalin önü (havalimani.js)
    zelal: { ad: 'Zelal', is: 'Yeni anne', govde: 7, boya: ['#8fa9b8', '#4a4550', null], renk: '#a9cfe6', yer: { x: -4059.9, z: 350, yon: 3.14 } }, // hastanenin ön yolu (merkez-bati.js HASTANE)
    halil: { ad: 'Halil', is: 'Yeni baba', govde: 5, boya: ['#58724f', '#3b3f4a', null], renk: '#9fd0a0', yer: { x: -6115, z: -1293.6, yon: -2.09 } },
    nuri: { ad: 'Nuri Bey', is: 'Emekli biletçi', govde: 1, boya: ['#5a5f6e', '#3a3a3c', null], renk: '#e0c27a', yer: { x: -1396.9, z: 57.4, yon: -1.57 } }, // Millet Bahçesi'nin otoparkı (millet-bahcesi.js)
    perihan: { ad: 'Perihan Usta', is: 'Valizci', govde: 7, boya: ['#9a4a3c', '#33363d', null], renk: '#f0a27a', yer: { x: 156.7, z: 39.2, yon: 1.28 } }, // Cumhuriyet Caddesi'nde dükkân önündeki valizlerin yanı (merkez-carsi.js carsiYer(62, -4.4))
    nevin: { ad: 'Nevin Hanım', is: 'Kütüphaneci', govde: 7, boya: ['#3f5f7f', '#2f3238', null], renk: '#8fb8ea', yer: { x: -4840.8, z: -311.9, yon: -0.52 } }, // üniversitenin haritadaki yeri (yerler.json)
  },
  yerler: {
    otogar: { x: -4003, z: 667.5, ad: 'Otogar', r: 15 },
    'otogar-kaldirim': { x: -4000, z: 672.4, yon: 3.14 },
    benzinlik: { x: -2345.2, z: 4567.7, yon: 1.05, ad: 'Benzinlik' }, // haritadaki gerçek benzinlik, havalimanı yolunun üstünde
    hastane: { x: -4059.9, z: 346.5, ad: 'Hastane', r: 15 },
    yoluguzel: { x: -6117.6, z: -1295.1, ad: 'Yolugüzel köyü', r: 16 },
    'yoluguzel-kapi': { x: -6112.6, z: -1295.4, yon: -1.6 },
    'carsi-agzi': { x: 135.6, z: 97.3, ad: 'Cumhuriyet Caddesi', r: 16 },
    kampus: { x: -4842, z: -309.7, ad: 'Üniversite', r: 16 },
    'kampus-kenar': { x: -4843.5, z: -307, ad: 'Arabanın yanı' },
  },

  gorevler: [
    {
      id: 'merkez-1', ad: 'Bir saat arayla', veren: 'gulizar', ozet: 'Uçaktan inen Cemil Amca\'yı otogardaki otobüsüne yetiştir.', odul: 1000,
      adimlar: [
        { tur: 'konus', kisi: 'gulizar', konusma: 'bir-saat', kisiler: { pompaci: 'benzinlik' } },
        { tur: 'islem', yer: 'benzinlik', eylem: 'Depoyu doldurt', surerken: 'Depo doluyor', sn: 4, yazi: 'Havalimanı yolundaki benzinlikte dur', bitince: { soz: { kim: 'pompaci', yazi: 'Rıza Dayı\'nın hesabına yazdım. Kendisine de haber verdim, sevinir.' } } },
        { tur: 'telefon', kisi: 'dayi', konusma: 'hesap', depo: true },
        { tur: 'konus', kisi: 'cemil', konusma: 'fidan', yazi: 'Havalimanından Cemil Amca\'yı al' },
        {
          tur: 'yolcu', kisi: 'cemil', yer: 'otogar', inis: 'otogar-kaldirim', sure: 'oto', yazi: 'Cemil Amca\'yı otobüsüne yetiştir: Otogar',
          sohbet: [
            { kim: 'cemil', yazi: 'Eskiden bu yolu kamyon kasasında giderdik. Rüzgâr bedavaydı.' },
            { kim: 'sen', yazi: 'Şimdi cam var amca.' },
            { kim: 'cemil', yazi: 'Cam var, sohbet yok. Kasada herkes birbirine tutunurdu, mecburen konuşurdu.' },
            { kim: 'cemil', yazi: 'Yetişelim ama acele de etme. Dördümüz de sağlam varalım.' },
            { kim: 'sen', yazi: 'Dördümüz mü?' },
            { kim: 'cemil', yazi: 'Fidanları saymadın mı?' },
          ],
        },
        { tur: 'konus', kisi: 'gulizar', konusma: 'yetisti' },
      ],
    },
    {
      id: 'merkez-2', ad: 'Sessiz sürüş', veren: 'gulizar', ozet: 'Zelal ile yeni uyuyan bebeğini hastaneden evlerine, sarsmadan götür.', odul: 750, sart: { bitti: ['merkez-1'] },
      odulSec: [{ bayrakVarsa: { 'merkez-2-memnun': true }, odul: 850, neden: 'Bebek hiç uyanmadı: +100 ₺' }],
      adimlar: [
        { tur: 'konus', kisi: 'gulizar', konusma: 'en-kucuk-emanet' },
        { tur: 'konus', kisi: 'zelal', konusma: 'yeni-uyudu', yazi: 'Hastanenin önünden Zelal\'i al' },
        {
          tur: 'yolcu', kisi: 'zelal', yer: 'yoluguzel', inis: 'yoluguzel-kapi', memnuniyet: true, yazi: 'Bebeği uyandırmadan götür: Yolugüzel',
          sohbet: [
            { kim: 'zelal', yazi: 'Tümsek görürsen haber ver, nefesimi tutayım.' },
            { kim: 'sen', yazi: 'Haber verirsem uyanır.' },
            { kim: 'zelal', yazi: 'Doğru. O zaman sen de nefesini tut.' },
            { kim: 'zelal', yazi: 'Köyümüzün adı Yolugüzel ya, ilk kez bu ada güveniyorum.' },
          ],
        },
        { tur: 'konus', kisi: 'halil', konusma: 'oylama' },
      ],
    },
    {
      id: 'merkez-3', ad: 'Raftaki bavul', veren: 'gulizar', ozet: 'Yirmi yıldır rafta duran bavulun sahibini üç kişiye sor.', odul: 1400, imza: true, sart: { bitti: ['merkez-2'] },
      arac: 'sedan', aracYazi: 'Dayının arabasına geç', // arka koltuktaki yeni kemer bu arabada: ipucu
      adimlar: [
        { tur: 'konus', kisi: 'gulizar', konusma: 'raftaki-bavul' },
        { tur: 'konus', kisi: 'nuri', konusma: 'biletci', yazi: 'Millet Bahçesi\'nde biletçi Nuri Bey\'i bul' },
        { tur: 'git', yer: 'carsi-agzi', dur: true, kip: 'arac', yazi: 'Arabayı Cumhuriyet Caddesi\'nin ağzında bırak', bitince: { bildir: 'Cadde yayalara ayrılmış. Valizci biraz içeride, yürü' } },
        { tur: 'konus', kisi: 'perihan', konusma: 'kayis', yazi: 'Caddede valizci Perihan Usta\'yı bul' },
        {
          tur: 'git', yer: 'kampus', dur: true, kip: 'arac', yazi: 'Üniversiteye git',
          sohbet: [
            { kim: 'sen', yazi: 'Arkadaki kemerlerden biri öbürlerinden yeni. Kaç gündür biniyorum, yeni gördüm.' },
            { kim: 'sen', yazi: 'Taksi. Kemer. Tek gidiş bilet. Yok canım.' },
            { kim: 'sen', yazi: 'Dayım olsa söylerdi. Söylemez miydi?' },
          ],
        },
        { tur: 'konus', kisi: 'nevin', konusma: 'sinav' },
        { tur: 'islem', yer: 'kampus-kenar', eylem: 'Defteri aç, o günü bul', surerken: 'Sayfalar çevriliyor', sn: 5, yazi: 'Dayının defterinde o günü bul', bitince: { soz: { kim: 'sen', yazi: 'Dayımın yazısı: "Nevin yetişti. Ben yetişemedim. Değdi."' } } },
        { tur: 'telefon', kisi: 'dayi', konusma: 'tunel' },
        { tur: 'konus', kisi: 'gulizar', konusma: 'sahibi', yazi: 'Otogara dön, Gülizar Abla ile konuş' },
      ],
    },
  ],

  konusmalar: {
    // ---- 1. Bir saat arayla ----
    'bir-saat': [
      { kim: 'gulizar', yazi: 'Dur, söyleme. Çantanın sapı bantlı, fermuarı yarım. Sen Rıza\'nın yeğenisin.', bayrakVarsa: { merkezTanis: false } },
      { kim: 'gulizar', yazi: 'Geldin mi yeğenim? Otur diyeceğim ama sandalyede üç bavul oturuyor.', bayrakVarsa: { merkezTanis: true } },
      { kim: 'sen', yazi: 'Dayımın defterinde adın var Gülizar Abla. Bir bavul meselesi.' },
      { kim: 'gulizar', yazi: 'O bavul yirmi yıl bekledi, bir gün daha bekler. Bu iş beklemez.' },
      { kim: 'gulizar', yazi: 'Cemil Amca uçaktan indi. Bavulunu giderken bana bırakmıştı, otobüsü bir saate kalkıyor.' },
      { kim: 'sen', yazi: 'Yetişir miyim?' },
      { kim: 'gulizar', yazi: 'Şimdi çıkarsan yetişirsin. Yol üstünde depoyu doldurt, dayının hesabına yazsınlar.' },
    ],
    hesap: [
      { kim: 'dayi', yazi: 'Yeğenim, benzinlikten aradılar. Depoyu ağzına kadar doldurtmuşsun.' },
      { kim: 'sen', yazi: 'Gülizar Abla "dayının hesabına" dedi.' },
      { kim: 'dayi', yazi: 'Der tabii, hesap onun değil. Neyse. Kimi almaya gidiyorsun?' },
      { kim: 'sen', yazi: 'Cemil Amca\'yı. Bir saate otobüsü var.' },
      { kim: 'dayi', yazi: 'Yetiştir onu yeğenim. Kaçan otobüsün arkasından bakması uzun sürer.' },
      { kim: 'sen', yazi: 'Sen hiç kaçırdın mı?' },
      { kim: 'dayi', yazi: 'Ben taksiciyim, otobüsle ne işim olur? Hadi, yola bak.' },
    ],
    fidan: [
      { kim: 'cemil', yazi: 'Gülizar Hanım\'ın yolladığı sen misin? Gözüm saatte kaldı.' },
      { kim: 'sen', yazi: 'Benim amca. Kucağındakiler ne?' },
      { kim: 'cemil', yazi: 'İki zeytin fidanı. Uçakta birine cam kenarını verdim, öbürü küstü.' },
      { kim: 'cemil', yazi: 'Kızımın bahçesine gidiyorlar. Orada zeytin tutmaz diyorlar, fidanlara söylemedik.' },
      { kim: 'sen', yazi: 'Otobüste ikisi zor olur.' },
      { kim: 'cemil', yazi: 'Ben de onu düşünüyorum. Bir kucağım var.' },
      { sec: [{ yazi: 'Kardeşleri ayırma, ikisi de sığar.', bayrak: { merkezFidan: 'ikisi' }, git: 'a' }, { yazi: 'Biri Gülizar Abla\'nın rafında kalsın.', bayrak: { merkezFidan: 'raf' }, git: 'b' }] },
      { etiket: 'a', kim: 'cemil', yazi: 'Haklısın, ayrılmasınlar. Bir dizime o, bir dizime bu.', git: 'son' },
      { etiket: 'b', kim: 'cemil', yazi: 'Emanetçiye zeytin! Etiketine ne yazacak, en çok onu merak ettim.' },
    ],
    yetisti: [
      { kim: 'gulizar', yazi: 'Vaktinde geldiniz. Şoför daha çayını bitirmedi, bavulu da yükledim.' },
      { kim: 'cemil', yazi: 'Fidanlara yarım bilet keser misin Gülizar Hanım? İkisi bir koltuğa sığıyor.', bayrakVarsa: { merkezFidan: 'ikisi' } },
      { kim: 'gulizar', yazi: 'Şoföre söylerim. Onlar şimdi cam kenarı da ister.', bayrakVarsa: { merkezFidan: 'ikisi' } },
      { kim: 'cemil', yazi: 'Şu küçük fidan sana emanet Gülizar Hanım. Haftada bir su, her gün güneş.', bayrakVarsa: { merkezFidan: 'raf' } },
      { kim: 'gulizar', yazi: 'O rafa yirmi yılda her şey koydum, ağaç koymadım. Ver bakalım.', bayrakVarsa: { merkezFidan: 'raf' } },
      { kim: 'sen', yazi: 'Yetişeceğimize inanmış mıydın?' },
      { kim: 'gulizar', yazi: 'Bu otogarda yetişeni çok gördüm. Yetişemeyen biri var, o hâlâ aklımda.' },
      { kim: 'sen', yazi: 'Kim?' },
      { kim: 'gulizar', yazi: 'Şimdi değil. Bugün biri yetişti, bugün onu konuşalım.' },
    ],

    // ---- 2. Sessiz sürüş ----
    'en-kucuk-emanet': [
      { kim: 'gulizar', yazi: 'Cemil Amca aradı, fidanları yan yana dikmişler. "Üşürlerse sokulsunlar" dedi.', bayrakVarsa: { merkezFidan: 'ikisi' } },
      { kim: 'gulizar', yazi: 'Zeytin bir yaprak daha açtı. Rafta boy atan tek müşterim o.', bayrakVarsa: { merkezFidan: 'raf' } },
      { kim: 'gulizar', yazi: 'Şimdi sana en küçük emanetim. Üç kilo iki yüz gram, bileğinde etiketi var.' },
      { kim: 'sen', yazi: 'Kargo mu?' },
      { kim: 'gulizar', yazi: 'Bebek. Annesi Zelal bugün hastaneden çıkıyor, evleri Yolugüzel köyünde.' },
      { kim: 'gulizar', yazi: 'Ağır sür, sarsarsan uyanır. Uyanırsa sesini ben buradan duyarım.' },
    ],
    'yeni-uyudu': [
      { kim: 'zelal', yazi: 'Şşş. Yeni uyudu. Kapıyı da yavaş kapatalım.' },
      { kim: 'sen', yazi: 'Radyoyu kapattım. Kornanın yerini de unuttum.' },
      { kim: 'zelal', yazi: 'Üç gecedir ilk kez ikimiz birden susuyoruz. Ne olur bozulmasın.' },
      { kim: 'sen', yazi: 'Yumurta taşır gibi giderim.' },
      { kim: 'zelal', yazi: 'Yumurta ağlamaz. Sen daha da yavaş git.' },
    ],
    oylama: [
      { kim: 'halil', yazi: 'Geldiler! Yani… geldiler. Bağırmadım, değil mi?' },
      { kim: 'zelal', yazi: 'Uyuyor. Yol boyunca gözünü açmadı.', bayrakVarsa: { 'merkez-2-memnun': true } },
      { kim: 'zelal', yazi: 'Yolda bir uyandı, kim sürüyor diye baktı, yine uyudu.', bayrakVarsa: { 'merkez-2-memnun': false } },
      { kim: 'halil', yazi: 'Eline sağlık kardeşim. Bir derdimiz daha var. Dedesi "Umut" diyor, ninesi "Bahar".' },
      { kim: 'zelal', yazi: 'İki gündür evde oylama yapıyoruz, hep berabere.' },
      { kim: 'halil', yazi: 'Bize dışarıdan bir oy lazım. Sen ne dersin?' },
      { sec: [{ yazi: 'Umut olsun.', bayrak: { merkezBebek: 'umut' }, git: 'a' }, { yazi: 'Bahar olsun.', bayrak: { merkezBebek: 'bahar' }, git: 'b' }] },
      { etiket: 'a', kim: 'halil', yazi: 'Umut! Dedesi şimdi köyü kapı kapı dolaşır!', git: 'c' },
      { etiket: 'b', kim: 'halil', yazi: 'Bahar! Ninesi patiğe işlemiş bile, bizden saklıyordu!' },
      { etiket: 'c', kim: 'zelal', yazi: 'Şşş! Umut uyuyor.', bayrakVarsa: { merkezBebek: 'umut' } },
      { kim: 'zelal', yazi: 'Şşş! Bahar uyuyor.', bayrakVarsa: { merkezBebek: 'bahar' } },
    ],

    // ---- 3. Raftaki bavul ----
    'raftaki-bavul': [
      { kim: 'gulizar', yazi: 'Zelal aradı, adı Umut olmuş. Emanet defterine yazdım: "Teslim edildi, uyuyor."', bayrakVarsa: { merkezBebek: 'umut' } },
      { kim: 'gulizar', yazi: 'Zelal aradı, adı Bahar olmuş. Emanet defterine yazdım: "Teslim edildi, uyuyor."', bayrakVarsa: { merkezBebek: 'bahar' } },
      { kim: 'gulizar', yazi: 'Gel, şu üst rafa bak. Yirmi yıldır orada, her sabah tozunu alırım.' },
      { kim: 'sen', yazi: 'Kahverengi bavul. Etiketinde ad yok.' },
      { kim: 'gulizar', yazi: 'Ad silinmiş, altı duruyor: "Dönüşte alacak."' },
      { kim: 'sen', yazi: 'Kim bıraktı, hatırlamıyor musun?' },
      { kim: 'gulizar', yazi: 'Bana bavulu sor, yüzü sorma. Rıza "sahibini ben bulurum" dedi, deftere de yazdı.' },
      { kim: 'sen', yazi: 'Bulamamış mı?' },
      { kim: 'gulizar', yazi: 'Hep yanlış yerde aradı. Sen biletçi Nuri Bey\'den başla, Millet Bahçesi\'ndedir.' },
    ],
    biletci: [
      { kim: 'nuri', yazi: 'Tavla bilir misin? Kendimle oynuyorum, ikimiz de hile yapıyoruz.' },
      { kim: 'sen', yazi: 'Sonra oynarız Nuri Bey. Yirmi yıl önce otogarda kalan bir bavulu soruyorum.' },
      { kim: 'nuri', yazi: 'Kahverengi, kayışlı. Bileti ben kestim: tek gidiş, cam kenarı.' },
      { kim: 'sen', yazi: 'Kimdi yolcu?' },
      { kim: 'nuri', yazi: 'Adını sormadım. Telefonu çaldı, "hemen dönerim" deyip koştu.' },
      { kim: 'nuri', yazi: 'Otobüs kalktı, cam kenarı boş gitti. Otuz yıl bilet kestim, bir o koltuğu unutmadım.' },
      { kim: 'sen', yazi: 'Başka bir şey var mıydı?' },
      { kim: 'nuri', yazi: 'Kayışı tuhaftı. Cumhuriyet Caddesi\'nde valizci Perihan Usta var, bir de ona sor.' },
    ],
    kayis: [
      { kim: 'perihan', yazi: 'Fermuar mı, teker mi? Kilitse akşama kalır.' },
      { kim: 'sen', yazi: 'Eski bir bavul usta. Kahverengi, gri kalın kayışı var, tokası düğmeli.' },
      { kim: 'perihan', yazi: 'Ha, o! O kayış değil, emniyet kemeri. Kendi arabasından söktürdü, ben diktim.' },
      { kim: 'sen', yazi: 'Arabası neydi?' },
      { kim: 'perihan', yazi: 'Taksi. "Arkaya oturan kemersiz mi kalacak?" dedim. "Artık oturan olmayacak" dedi.' },
      { kim: 'perihan', yazi: 'Bir hafta sonra taksiyle geri geldi. "Müşteri var, yeni kemer tak" dedi.' },
      { kim: 'sen', yazi: 'Yani gidememiş.' },
      { kim: 'perihan', yazi: 'Gidememiş. O gün yolda birini almış, Nevin. Şimdi üniversitede kütüphaneci.' },
    ],
    sinav: [
      { kim: 'nevin', yazi: 'Buyur, kitap mı arıyorsun?' },
      { kim: 'sen', yazi: 'Bir bavulun sahibini arıyorum. Yirmi yıl önce yolda kalmışsın Nevin Hanım.' },
      { kim: 'nevin', yazi: 'Sınav günümdü. Babamın arabası bozuldu, sınava kırk dakika vardı. Bir taksici aradık.' },
      { kim: 'nevin', yazi: 'Hemen geldi, beni sınavın kapısına kadar götürdü. "Acelem yok" dedi.' },
      { kim: 'sen', yazi: 'Varmış. Otobüsünü kaçırmış.' },
      { kim: 'nevin', yazi: 'Yıllar sonra duydum. Torpidosunda bir defter vardı, kapağında "ROTA AĞRI" yazıyordu.' },
      { kim: 'sen', yazi: 'O defter şimdi benim arabamda.' },
      { kim: 'nevin', yazi: 'Aç bak o zaman. "Nevin kazanırsa çay ondan" yazmıştı. Kazandım, çayı hâlâ borçluyum.' },
    ],
    tunel: [
      { kim: 'dayi', yazi: 'Yeğenim, Perihan aradı. "Yeğenin kemer soruyor" dedi. Ne kemeri?' },
      { kim: 'sen', yazi: 'Dayı, Gülizar Abla\'nın rafında kahverengi bir bavul var.' },
      { kim: 'dayi', yazi: 'Bavul mu? Alo? Sesin kesiliyor yeğenim, tünele girdim.' },
      { kim: 'sen', yazi: 'Dayı, sen evdesin.' },
      { kim: 'dayi', yazi: 'Evin tüneli. Gülizar\'a selam söyle. Yok, söyleme. Neyse, söyle.' },
    ],
    sahibi: [
      { kim: 'gulizar', yazi: 'Üçüne de uğramışsın. Eee, buldun mu sahibini?' },
      { sec: [{ yazi: 'Buldum. Rıza Dayım.', bayrak: { merkezBavul: 'soyledi' }, git: 'a' }, { yazi: 'Bulamadım Gülizar Abla.', bayrak: { merkezBavul: 'sustu' }, git: 'b' }] },
      { etiket: 'a', kim: 'gulizar', yazi: 'Buldun demek. Ben hiç kaybetmemiştim ki. O etiketi ben yazdım, adını da ben sildim.' },
      { kim: 'sen', yazi: 'Neden sildin?' },
      { kim: 'gulizar', yazi: 'Gören "Rıza gidemedi mi?" diye soruyordu. Sormasınlar istedim.', git: 'c' },
      { etiket: 'b', kim: 'gulizar', yazi: 'Yalanı Rıza gibi söylüyorsun, kulağın kızarıyor. Bavul onun, baştan beri biliyorum.' },
      { kim: 'sen', yazi: 'Etikette ad yoktu ama.' },
      { kim: 'gulizar', yazi: 'Ben sildim. Gelen geçen sorup canını sıkmasın diye.' },
      { etiket: 'c', kim: 'sen', yazi: 'Bavulu ona götüreyim mi?' },
      { kim: 'gulizar', yazi: 'Olmaz. Emanet sahibinin eline verilir. Rafta kalsın, sahibi kendi gelsin.' },
      { kim: 'gulizar', yazi: 'Adını etikete geri yazarım, bu sefer kalın kalemle. Ver defteri, imzamı atayım.', bayrakVarsa: { merkezBavul: 'soyledi' } },
      { kim: 'gulizar', yazi: 'Etiket boş kalsın, artık ikimizin sırrı. Ver defteri, imzamı atayım.', bayrakVarsa: { merkezBavul: 'sustu' } },
    ],
  },

  // ---- önsöz: ilk üç görev (kimlikler, bayraklar ve 770 ₺ her ilçede aynı; sözler ve kişiler Merkez'in) ----
  onsoz: {
    kisiler: {
      gulizar: { ad: 'Gülizar Abla', is: 'Otogar emanetçisi', govde: 6, boya: ['#5d4468', '#3c3a40', '#d8cfe0'], renk: '#c79bdc', yer: Y.kisi }, // arabanın yanı
      faruk: { ad: 'Faruk Hoca', is: 'Çocuk takımının antrenörü', govde: 3, boya: ['#b2452f', '#26364f', null], renk: '#f2a05f', yer: Y.kalanKisi },
      fadime: { ad: 'Fadime Hala', is: 'Kazların sahibi', govde: 6, boya: ['#4f6f74', '#443c36', '#f0e6d2'], renk: '#e8b7c0', yer: { x: 1473.8, z: -5573.2, yon: -2.88 } },
    },
    yerler: {
      'araba-yeri': { x: -1120, z: 123.4, ad: 'Dayının arabası' }, // oyunun başladığı yer
      postane: { x: 59, z: -271.8, ad: 'Postane', r: 15 },
      'postane-onu': { x: 59, z: -268.3, yon: 3.14 },
      kalan: { ...Y.kalan, ad: 'Yolda kalan araba', r: 16 },
      'hoca-araba': { ...Y.araba, ad: 'Faruk Hoca\'nın arabası' },
      stat: { x: -826.4, z: -12, ad: 'Stadın güney kapısı', r: 15 }, // merkez-stadyum.js KAPI
      'stat-kisi': { x: -819.2, z: -13.3, yon: -1.57 },
      elektrikci: { x: 95, z: 100.5, ad: 'Elektrikçi', r: 14 },
      ozanlar: { x: 1473, z: -5576.1, ad: 'Ozanlar köyü', r: 18 }, // çarşıdan 6 km, yolun çoğu asfalt, en dik yeri %4
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Rafa sığmayan emanet', veren: 'gulizar', ozet: 'Arabayı Gülizar Abla\'dan teslim al, sahibi bulunan kutuyu postaneye bırak.', odul: 120, arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'gulizar', konusma: 'tanis', yazi: 'Arabanın yanındaki Gülizar Abla ile konuş', esya: [{ tur: 'kutu', x: -1118.3, z: 127.8, yon: 2.7 }] },
          { tur: 'yukle', yer: 'araba-yeri', yuk: { tur: 'koli', adet: 1, ad: 'emanet kutusu' }, eylem: 'Emanet kutusunu arabaya koy', sn: 2, yazi: 'Emanet kutusunu arabaya koy' },
          {
            tur: 'yolcu', kisi: 'gulizar', yer: 'postane', inis: 'postane-onu', esya: null, yazi: 'Gülizar Abla\'yı postaneye götür',
            sohbet: [
              { kim: 'sen', yazi: 'Kutudan tıkırtı geliyor. Ne var içinde?' },
              { kim: 'gulizar', yazi: 'Takma diş. Sahibi İzmir\'de çıktı, üç yıldır çorba içiyormuş.' },
              { kim: 'sen', yazi: 'İnsan dişini otogarda nasıl unutur?' },
              { kim: 'gulizar', yazi: 'Otobüs kalkıyordu. Acele eden, ağzındakini bile unutur.' },
              { ara: 14, kim: 'gulizar', yazi: 'Bu koltuğa az mı oturdum. Yayı hep aynı yerden batar.' },
              { kim: 'sen', yazi: 'Yaptırmamış mı?' },
              { kim: 'gulizar', yazi: 'Söyledim. "Müşteri uyumasın, yolu görsün" dedi.' },
            ],
          },
          { tur: 'bosalt', yer: 'postane', eylem: 'Kutuyu postaneye ver', sn: 2, yazi: 'Kutuyu postaneye ver', bitince: { soz: { kim: 'gulizar', yazi: 'Adam haftaya elma yer. Sağ ol yeğenim. Ben hep otogardayım, bavulsuz da gelebilirsin.' } } },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Topsuz takım', veren: 'gulizar', ozet: 'Faruk Hoca yolda kaldı, takımı statta topsuz bekliyor. Hocayı ve topları yetiştir.', odul: 200, arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Faruk Hoca bunu unutmaz.' }],
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: 'hoca-araba', kisiler: { gulizar: 'postane-onu' } }, // Gülizar indiği yerde kalır
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Faruk Hoca\'ya git' },
          { tur: 'konus', kisi: 'faruk', konusma: 'toplar' },
          { tur: 'yukle', yer: 'kalan', yuk: { tur: 'koli', adet: 1, ad: 'top filesi' }, eylem: 'Top filesini al', sn: 2, yazi: 'Hocanın bagajından top filesini al' },
          {
            tur: 'yolcu', kisi: 'faruk', yer: 'stat', inis: 'stat-kisi', yazi: 'Faruk Hoca\'yı stada götür',
            sohbet: [
              { kim: 'faruk', yazi: 'Kaptanımız dokuz yaşında ama çok sıkı. Geç kalana tur koşturur.' },
              { kim: 'sen', yazi: 'Hocasına da mı?' },
              { kim: 'faruk', yazi: 'Kural herkese. Geçen hafta dört tur koştum, bitirince alkışladılar.' },
            ],
          },
          { tur: 'bosalt', yer: 'stat', eylem: 'Top filesini indir', sn: 2, yazi: 'Top filesini indir', bitince: { soz: { kim: 'faruk', yazi: 'Eyvah, filenin ağzı açıkmış! Toplar kaçıyor!' } } },
          {
            tur: 'topla', ad: 'top', nesne: 'top', eylem: 'Topu yakala', yazi: 'Kaçan topları yakala',
            yerler: [
              { x: -809.4, z: 8.4 }, { x: -808.5, z: 19, soz: { kim: 'faruk', yazi: 'Elle tutma! Dur, tamam, antrenmanda olur.' } }, { x: -839.7, z: 16.2 },
              { x: -839.8, z: 0.7, soz: { kim: 'faruk', yazi: 'Güzel hareket! Kaptan görse seni kadroya yazar.' } }, { x: -842, z: -18.3 },
            ],
          },
          { tur: 'konus', kisi: 'faruk', konusma: 'borc' },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Kırk yumurta, bir ampul', veren: 'gulizar', ozet: 'Fadime Hala\'nın kuluçka lambası söndü. Ampulleri al, Ozanlar\'a yetiştir.', odul: 450, arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'ampul', bozukAraba: 'hoca-araba', kisiler: { gulizar: null } },
          { tur: 'yukle', yer: 'elektrikci', yuk: { tur: 'koli', adet: 1, ad: 'iki ampul' }, eylem: 'Ampulleri al', sn: 2, yazi: 'Çarşıdaki elektrikçiden iki ampul al' },
          { tur: 'git', yer: 'ozanlar', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, memnuniyet: true, sarsinti: 5, yazi: 'Ampulleri kırmadan yetiştir: Ozanlar köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: '"Kazlardan korkma, koşma yeter." Sağ ol dayı, çok rahatladım.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'fadime', konusma: 'ampul-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'gulizar', yazi: 'Dur, söyleme. Çantanın sapı bantlı, fermuarı yarım. Sen Rıza\'nın yeğenisin.', bayrak: { merkezTanis: true } },
        { kim: 'sen', yazi: 'Çantadan mı anladın?' },
        { kim: 'gulizar', yazi: 'Otogarda emanetçiyim ben, Gülizar. Yüzü unuturum, bavulu unutmam.' },
        { kim: 'gulizar', yazi: 'Dayın dizinden ameliyat oldu. Arabayı bana emanet etti; rafa sığmadı, buraya koydum.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'a' }, { yazi: 'Dayım nasıl, iyi mi?', bayrak: { arabaSozu: 'dayim' }, git: 'b' }] },
        { etiket: 'a', kim: 'gulizar', yazi: 'Bakmak yetmez, hâlini de sor. Dayın her sabah sorardı, araba da çalışırdı.', git: 'c' },
        { etiket: 'b', kim: 'gulizar', yazi: 'Dizi iyi, çenesi daha iyi. Kızının evinde oturduğu yerden yol tarif ediyor.' },
        { etiket: 'c', kim: 'sen', yazi: 'Önce ona uğrayayım.' },
        { kim: 'gulizar', yazi: 'Uğrama dedi: "Önce defter, sonra çay." Defter torpidoda, al anahtarı.' },
        { kim: 'gulizar', yazi: 'Beni de postaneye bırak. Şu kutunun sahibi çıktı, üç yıl sonra.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Alo, taksi durağı mı? Bir araba istiyorum, şoförü yeğenim olsun.' },
        { kim: 'sen', yazi: 'Dayı! Nasılsın?' },
        { kim: 'dayi', yazi: 'Telefonda koşuyorum, öyle iyiyim. Beni bırak, Faruk Hoca\'nın arabası yolda kalmış.' },
        { kim: 'dayi', yazi: 'Çocuklara futbol öğretir. Takım statta ısınıyor, topların hepsi onun bagajında.' },
        { kim: 'sen', yazi: 'Arabayı mı iteyim dayı?' },
        { kim: 'dayi', yazi: 'Arabayı tamirci iter, sen hocayla topları taşı. Çocuk bekletilmez yeğenim, büyür gider.' },
      ],
      toplar: [
        { kim: 'faruk', yazi: 'Durdun! On beş araba geçti, hepsi korna çalıp moral verdi.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı hocam. Toplar nerede?' },
        { kim: 'faruk', yazi: 'Bagajda. Kısa pas oynuyoruz: sen fileyi al, ben yanına oturayım.' },
      ],
      borc: [
        { kim: 'faruk', yazi: 'Beşi de tamam! Çocuklar içeride yarım saattir topsuz ısınıyor. Söyle, borcum ne?' },
        { sec: [{ yazi: 'İki yüz lira yeter hocam.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Olmaz hocam, çocukların topundan para almam.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'faruk', yazi: 'Al, hakkındır. Bir gün maça da gel, kaptan seni kenarda ısıtır.', git: 'son' },
        { etiket: 'yoldas', kim: 'faruk', yazi: 'Bir sıfır öne geçtin yani. Maç daha bitmedi, ben bunu eşitlerim.' },
      ],
      ampul: [
        { kim: 'dayi', yazi: 'Yolda birine el atmışsın, aferin. Duydum, sevindim, belli etmiyorum.' },
        { kim: 'dayi', yazi: 'Şimdi acele bir iş. Fadime Hala\'nın kırk kaz yumurtası kuluçkada, lambası sönmüş.' },
        { kim: 'sen', yazi: 'Bir ampul için mi acele?' },
        { kim: 'dayi', yazi: 'Yumurta üşürse yavru çıkmaz. Yavru çıkmazsa Fadime bana küser, kazlar da küser.' },
        { kim: 'sen', yazi: 'Hangi köy dayı?' },
        { kim: 'dayi', yazi: 'Ozanlar. Ampulü çarşıdan al, yolda kırma. Kazlardan da korkma, koşma yeter.' },
      ],
      'ampul-teslim': [
        { kim: 'fadime', yazi: 'Bak, kovalamadılar seni. Rıza\'nın arabasını tanıdılar, bir ona saygıları var.' },
        { kim: 'sen', yazi: 'Ampulleri getirdim Fadime Hala.' },
        { kim: 'fadime', yazi: 'İkisi de sağlam! Biri lambaya, biri yedeğe. Kırk yumurta artık üşümez.', bayrakVarsa: { 'onsoz-3-memnun': true } },
        { kim: 'fadime', yazi: 'Biri kırılmış. Olsun, Rıza\'nın arabasını bilirim, ondan iki tane istedim.', bayrakVarsa: { 'onsoz-3-memnun': false } },
        { kim: 'sen', yazi: 'Dayım hiç geç kaldı mı?' },
        { kim: 'fadime', yazi: 'Bir kere. Kazlar kovaladı, arabanın üstüne çıktı, ampulü oradan uzattı.' },
        { kim: 'fadime', yazi: 'Yolda yardım ettiğin biri aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true } },
        { kim: 'sen', yazi: 'Sağ ol hala. Ben üstüne çıkmadan gideyim.' },
        { kim: 'fadime', yazi: 'Spas, evlat. Giderken de koşma, oyun sanıyorlar.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Fadime aradı, "bu koşmadı" dedi. Benden iyi çıktın yeğenim.' },
        { kim: 'sen', yazi: 'Dayı, defteri karıştırdım. Sekiz ilçe, sekiz söz. Hepsinin altı boş.' },
        { kim: 'dayi', yazi: 'Boş ya. Herkese "bu hafta gelirim" dedim, sonra diz gitti, ben kaldım.' },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın. Sözlere de bak, onlar arabadan eski.', bayrakVarsa: { arabaSozu: 'bakarim' } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun, duydum. İlaçtan iyi geldi, kızıma söyleme.', bayrakVarsa: { arabaSozu: 'dayim' } },
        { kim: 'sen', yazi: 'Nereden başlayayım?' },
        { kim: 'dayi', yazi: 'Kim yakınsa ondan. Gülizar otogardadır, rafının başında.' },
        { kim: 'dayi', yazi: 'Tuttuğun sözün altını imzalat. Sekizi dolunca gel, çayı ben koyarım.' },
      ],
    },
  },
};
