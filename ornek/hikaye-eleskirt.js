// Hikâye içeriği: Eleşkirt (ilçenin kişisi: Karcı Yusuf, kar küreyici). Biçim hikaye-motor.js'in başında, denetim: node araclar/hikaye-denetle.mjs eleskirt
// Kişiler ve olaylar kurgudur. Gerçek olan yalnız yerler: kasabanın yolları, çevre yolu, Dolutaş ve Uzunyazı köyleri (adlar resmî listeden: veri/eleskirt/koyler.json).
// Sır: Yusuf'un hava tahmini hep şaşar, yolu hiç şaşmaz; çünkü "açık" derken havayı değil yolu söyler: gidip kendisi açar. Son görevde ilk kez göğe bakar ve bilir.
// Üç görevde de mevsim kış, hava kar (bitince eskisi döner); araç emanet 4x4. Birinci görevin ilk konuşmasında hava açıktır, Yusuf "bugün açık" der demez kar başlar;
// üçüncü görevin sonunda hava gerçekten açar. Motorda günün saati seçilemiyor: sözlerde gece ya da sabah denmez.
// Bayraklar: eleskirtTanis (Yusuf'la önsözde tanışıldı) · eleskirtNurten (veterinerle önsözde tanışıldı) · eleskirtRapor 'soyledi' | 'sakladi' · eleskirtYuk 'kizak' | 'boru' · eleskirtKurek 'ben' | 'beraber'.
import { YER, KOY_YOLU } from './hikaye-onsoz.js';

const Y = YER.eleskirt;
const CIP = { arac: 'kesif', aracYazi: 'Emanet 4x4\'e geç', hava: 'kar', mevsim: 'kis' };
const YUSUF = { ad: 'Karcı Yusuf', is: 'Kar küreyici', govde: 2, boya: ['#a8562c', '#3b3f4a', null], renk: '#e39a63' };
const NURTEN = { ad: 'Nurten Hanım', is: 'Veteriner', govde: 7, boya: ['#3f7a6a', '#3a3f46', null], renk: '#86d3b8' };

export const HIKAYE = {
  ilce: 'eleskirt',
  kisi: 'yusuf',
  kisiler: {
    yusuf: { ...YUSUF, yer: { x: 250.9, z: 501.6, yon: -1.57 } }, // göbekli kavşağın kuzeyi, bulvarın başı (eleskirt-giris.js)
    serhat: { ad: 'Serhat', is: 'Nişana gidiyor', govde: 3, boya: ['#33507a', '#2c2f36', null], renk: '#8fb4ea', yer: { x: 1820.8, z: 485.9, yon: -2.6 } }, // çevre yolunun doğusu
    songul: { ad: 'Meryem Öğretmen', is: 'Yolda kalan öğretmen', govde: 7, boya: ['#8a3f5e', '#3a3440', null], renk: '#eaa0c0', yer: { x: 273.7, z: 1797.3, yon: 1.99 } }, // güney köy yolu
    muhtar: { ad: 'Muhtar Zöhre', is: 'Dolutaş muhtarı', govde: 6, boya: ['#5a4a7a', '#3f3a44', '#e6dcc8'], renk: '#c3b0ee', yer: { x: -43, z: 5869, yon: -2.62 } },
    nurten: { ...NURTEN, yer: { x: 258.1, z: 312.3, yon: 3.14 } }, // evinin önü
  },
  yerler: {
    'serhat-araba': { x: 1817.2, z: 485.5, yon: 1.54, arac: 'hatchback', renk: '#8a2f2b', ad: 'Kayan araba' },
    'serhat-yol': { x: 1817.3, z: 480.1, ad: 'Kayan araba', r: 16 },
    'songul-araba': { x: 274.6, z: 1793.9, yon: -0.19, ad: 'Kayan araba' },
    'songul-yol': { x: 279.5, z: 1794.8, ad: 'Kayan araba' },
    depo: { x: 321.1, z: 428.8, ad: 'Kış deposu', r: 14 },
    // Dolutaş yolunda karın kapattığı üç yer: yolun üstü ve kenarı
    'kar-1': { x: 159.4, z: 2878.6, ad: 'Kapanan yol', r: 14 }, 'kar-1-kenar': { x: 154.9, z: 2882.1, ad: 'Kar yığını' },
    'kar-2': { x: -124.7, z: 4743.8, ad: 'Kapanan yol', r: 14 }, 'kar-2-kenar': { x: -129.6, z: 4746.8, ad: 'Kar yığını' },
    'kar-3': { x: 87.8, z: 3774.4, ad: 'Kapanan yol', r: 14 }, 'kar-3-kenar': { x: 83, z: 3777.5, yon: 2.14, ad: 'Kar yığını' },
    dolutas: { x: -44.7, z: 5866, ad: 'Dolutaş köyü', r: 16 },
    'dolutas-inis': { x: -40, z: 5867, yon: -1.8 },
  },

  gorevler: [
    {
      id: 'eleskirt-1', ad: 'Yusuf\'un hava raporu', veren: 'yusuf', ozet: 'Karda kayan iki arabaya git, zincirlerini tak.', odul: 800, ...CIP,
      adimlar: [
        { tur: 'konus', kisi: 'yusuf', konusma: 'rapor', hava: 'acik', arac: [] }, // hava daha açık; 4x4 ikinci konuşmada verilir
        { tur: 'konus', kisi: 'yusuf', konusma: 'kar-basladi', yazi: 'Kar başladı! Karcı Yusuf\'a sor', arac: [] },
        { tur: 'git', yer: 'serhat-yol', dur: true, kip: 'arac', yazi: 'Çevre yolunda kayan Serhat\'a git', bozukAraba: 'serhat-araba', sohbet: [{ kim: 'sen', yazi: '"Bugün açık." Bacanın dumanına bakmış, dümdüzmüş.' }] }, // araçla gidilir: kart 4x4'e geçmeyi baştan söyler
        { tur: 'konus', kisi: 'serhat', konusma: 'pasta' },
        { tur: 'islem', yer: 'serhat-araba', kip: 'yaya', eylem: 'Zincirleri tak', surerken: 'Zincir geriliyor, az kaldı', sn: 7, bitince: { soz: { kim: 'serhat', yazi: 'Tuttu! Nişanda beni değil pastayı bekliyorlar. Eyvallah!' } } },
        { tur: 'git', yer: 'songul-yol', r: 300, kip: 'arac', yazi: 'İkinci arabaya git', sohbet: [{ kim: 'sen', yazi: 'Pastanın kemeri var, adamın zinciri yok.' }] }, // 300 m kala biter: ikinci araba uzaktayken belirir
        { tur: 'konus', kisi: 'songul', konusma: 'tatil', yazi: 'Yolda kalan Meryem Öğretmen\'e git', bozukAraba: 'songul-araba', kisiler: { serhat: null } },
        { tur: 'islem', yer: 'songul-araba', kip: 'yaya', eylem: 'Zincirleri tak', surerken: 'Zincir geriliyor, az kaldı', sn: 7, bitince: { soz: { kim: 'songul', yazi: 'Oldu! Yazılıları evde okuyacağım. Onlara tatil yok.' } } },
        { tur: 'konus', kisi: 'yusuf', konusma: 'rapor-sonu', yazi: 'Kavşağa dön, Karcı Yusuf ile konuş' },
      ],
    },
    {
      id: 'eleskirt-2', ad: 'Yolu kapanan köy', veren: 'yusuf', ozet: 'Dolutaş\'ın yolu karla kapandı. Yusuf\'la yolu aç, erzağı götür.', odul: 1100, ...CIP, sart: { bitti: ['eleskirt-1'] },
      adimlar: [
        { tur: 'konus', kisi: 'yusuf', konusma: 'yol-kapandi' },
        { tur: 'yolcu', kisi: 'yusuf' },
        { tur: 'yukle', yer: 'depo', yuk: { tur: 'erzak', adet: 8, ad: 'köyün erzağı' }, yazi: 'Kış deposundan erzağı al', bitince: { soz: { kim: 'yusuf', yazi: 'Küreğim kucağımda, kemerimi de taktım. Sür.' } } },
        {
          tur: 'git', yer: 'kar-1', dur: true, kip: 'arac', yazi: 'Dolutaş yolunda karın kapattığı yere git',
          sohbet: [
            { kim: 'yusuf', yazi: 'Kar üç çeşittir: kürekle atılan, kürekle kesilen, bir de kürekle konuşulan.' },
            { kim: 'sen', yazi: 'Konuşulan hangisi?' },
            { kim: 'yusuf', yazi: 'Buz. "Hadi be" dersin, yine kımıldamaz.' },
            { kim: 'sen', yazi: 'Haritada yol tam buradan geçiyor.' },
            { kim: 'yusuf', yazi: 'Harita yazın çizilmiş.' },
          ],
        },
        { tur: 'islem', yer: 'kar-1-kenar', kip: 'yaya', yigin: { tur: 'kar', yer: { x: 159.4, z: 2888.1 }, r: 3.4 }, eylem: 'Karı kürü', surerken: 'Yol açılıyor', sn: 7, bitince: { soz: { kim: 'yusuf', yazi: 'Yumuşakmış bu, kardan saymam. Asıl yığın ileride.' } } },
        {
          tur: 'git', yer: 'kar-2', dur: true, kip: 'arac', yazi: 'İkinci yığına git',
          sohbet: [
            { kim: 'sen', yazi: 'Otuz yıldır hep bu kürek mi Yusuf Amca?' },
            { kim: 'yusuf', yazi: 'Hep bu. On bir sap eskittim, küreğin ağzı hâlâ aynı.' },
          ],
        },
        { tur: 'islem', yer: 'kar-2-kenar', kip: 'yaya', yigin: { tur: 'kar', yer: { x: -125.9, z: 4753.2 }, r: 3.4 }, eylem: 'Karı kürü', surerken: 'Yol açılıyor', sn: 8, bitince: { soz: { kim: 'yusuf', yazi: 'Bak, köyün bacaları göründü. Açık demiştim.' } } },
        { tur: 'bosalt', yer: 'dolutas', yazi: 'Erzağı Dolutaş\'a götür' },
        { tur: 'indir', kisi: 'yusuf', yer: 'dolutas', inis: 'dolutas-inis', yazi: 'Yusuf Dolutaş\'ta inecek' },
        { tur: 'konus', kisi: 'muhtar', konusma: 'erzak-geldi' },
      ],
    },
    {
      id: 'eleskirt-3', ad: 'Son kürek', veren: 'yusuf', ozet: 'Veteriner Nurten\'i kar altında Dolutaş\'a, doğuracak ineğe yetiştir.', odul: 1400, imza: true, ...CIP, sart: { bitti: ['eleskirt-2'] },
      adimlar: [
        { tur: 'konus', kisi: 'yusuf', konusma: 'sarikiz' },
        { tur: 'yolcu', kisi: 'yusuf' },
        { tur: 'konus', kisi: 'nurten', konusma: 'nurten-hazir', yazi: 'Veteriner Nurten\'i evinin önünden al' },
        { tur: 'yolcu', kisi: 'nurten' },
        {
          tur: 'indir', kisi: 'yusuf', yer: 'kar-3', inis: 'kar-3-kenar', sure: 'oto', yazi: 'Nurten\'i yetiştir: Dolutaş yolu',
          sohbet: [
            { kim: 'nurten', yazi: 'Yusuf Amca, yine mi "açık" diyorsun?' },
            { kim: 'yusuf', yazi: 'Bu sefer demiyorum. Siz köye varınca açacak.' },
            { kim: 'nurten', yazi: 'Not ettim. Tutmazsa ineğe seni anlatırım.' },
          ],
          bitince: { soz: { kim: 'yusuf', yazi: 'Dur dur, yol bitti. Bundan sonrası kar.' } },
        },
        { tur: 'konus', kisi: 'yusuf', konusma: 'son-kurek' },
        { tur: 'islem', yer: 'kar-3-kenar', kip: 'yaya', yigin: { tur: 'kar', yer: { x: 86.7, z: 3783.8 }, r: 3.4 }, eylem: 'Yusuf\'un küreğiyle yolu aç', surerken: 'Tek başına kürüyorsun', sn: 10, bayrakVarsa: { eleskirtKurek: 'ben' }, bitince: { soz: { kim: 'yusuf', yazi: 'Bir kürek daha. Hah, işte o. Yol açıldı.' } } },
        { tur: 'islem', yer: 'kar-3-kenar', kip: 'yaya', yigin: { tur: 'kar', yer: { x: 86.7, z: 3783.8 }, r: 3.4 }, eylem: 'Yusuf\'la yolu aç', surerken: 'Sen sağdan, Yusuf soldan', sn: 5, bayrakVarsa: { eleskirtKurek: 'beraber' }, bitince: { soz: { kim: 'yusuf', yazi: 'Bitti mi? Ben daha ısınmamıştım.' } } },
        { tur: 'yolcu', kisi: 'yusuf' },
        {
          tur: 'indir', kisi: ['nurten', 'yusuf'], yer: 'dolutas', inis: 'dolutas-inis', sure: 'oto', yazi: 'Nurten\'i yetiştir: Dolutaş',
          sohbet: [
            { kim: 'yusuf', yazi: 'Kürek sana yakıştı. Alışma, geri alacağım.', bayrakVarsa: { eleskirtKurek: 'ben' } },
            { kim: 'yusuf', yazi: 'İki kürek iyiymiş. Tek başına insan karla konuşmaya başlıyor.', bayrakVarsa: { eleskirtKurek: 'beraber' } },
            { kim: 'nurten', yazi: 'Bacalar göründü. Dayan Sarıkız, geldik.' },
          ],
          bitince: { soz: { kim: 'nurten', yazi: 'Siz burada durun. Ahır küçük, inek büyük.' } },
        },
        { tur: 'bekle', yer: 'dolutas', sn: 9, yazi: 'Nurten Hanım ahırda, bekle', kisiler: { nurten: null }, bitince: { soz: { kim: 'muhtar', yazi: 'Doğdu! Doğdu! Gelin!' } } },
        { tur: 'konus', kisi: 'muhtar', konusma: 'buzagi', hava: 'acik' }, // Yusuf'un tahmini tutar: kar diner
        { tur: 'konus', kisi: 'yusuf', konusma: 'imza', hava: 'acik' },
      ],
    },
  ],

  konusmalar: {
    // ---- 1. Yusuf'un hava raporu ----
    rapor: [
      { kim: 'yusuf', yazi: 'Geldin mi yeğenim? O gün dolu yağmadı ama yağabilirdi.', bayrakVarsa: { eleskirtTanis: true } },
      { kim: 'yusuf', yazi: 'Rıza\'nın arabası bu! Demek yeğeni sensin. Ben Yusuf, bu yolların karcısı.', bayrakVarsa: { eleskirtTanis: false } },
      { kim: 'sen', yazi: 'Defterde adın var Yusuf Amca: "Yol kapanınca köye erzak."' },
      { kim: 'yusuf', yazi: 'O iş yol kapanınca. Bugün kapanmaz, bugün açık. Bacanın dumanına baktım, dümdüz.' },
      { kim: 'sen', yazi: 'Kesin mi?' },
      { kim: 'yusuf', yazi: 'Kesin. Otuz yıldır bakarım ben o bacaya.' },
    ],
    'kar-basladi': [
      { kim: 'sen', yazi: 'Yusuf Amca, kar yağıyor.' },
      { kim: 'yusuf', yazi: 'Kar değil o, toz. Rüzgâr damdan kaldırıyor.' },
      { kim: 'sen', yazi: 'Burnuma kondu, eridi.' },
      { kim: 'yusuf', yazi: 'Eridi mi? O zaman kar.' },
      { kim: 'yusuf', yazi: 'Neyse. İki araba aradı, yolda kaymışlar. Al şu zincirleri, şu 4x4\'ü de al.' },
      { kim: 'sen', yazi: 'Sen gelmiyor musun?' },
      { kim: 'yusuf', yazi: 'Ben kavşağı kürüyeceğim. Sen zinciri tak, yolu bana bırak.' },
    ],
    pasta: [
      { kim: 'serhat', yazi: 'Nişana gidiyorum. Pasta ön koltukta, kemeri bağlı. Ben kaydım, o kımıldamadı.' },
      { kim: 'sen', yazi: 'Zincirin yok mu?' },
      { kim: 'serhat', yazi: 'Vardı. Kuzenimin düğününde konvoya verdim, zincir de kuzen de dönmedi.' },
      { kim: 'sen', yazi: 'Ben takarım. Sen pastayı tut.' },
    ],
    tatil: [
      { kim: 'songul', yazi: 'Okula yetişecektim. Yarı yolda mesaj geldi: kar tatili olmuş.' },
      { kim: 'sen', yazi: 'İyi ya, eve dönersin.' },
      { kim: 'songul', yazi: 'Dönemiyorum, kaydım. Tatildeyim ama yoldayım.' },
      { kim: 'songul', yazi: 'Çıkarken Yusuf Amca\'ya sordum, "açık" dedi. Sana ne dedi?' },
      { sec: [{ yazi: 'Bana da "açık" dedi.', bayrak: { eleskirtRapor: 'soyledi' }, git: 'a' }, { yazi: '"Kar gelir" dedi, zinciri o verdi.', bayrak: { eleskirtRapor: 'sakladi' }, git: 'b' }] },
      { etiket: 'a', kim: 'songul', yazi: 'Biliyordum! Kızamıyorum da. Havası tutmuyor ama yolu hep açık çıkıyor.', git: 'son' },
      { etiket: 'b', kim: 'songul', yazi: 'Yusuf Amca bilmiş mi? Bunu öğretmenler odasının panosuna asarım!' },
    ],
    'rapor-sonu': [
      { kim: 'yusuf', yazi: 'Meryem Öğretmen aradı, güldü bana. Beni ele vermişsin.', bayrakVarsa: { eleskirtRapor: 'soyledi' } },
      { kim: 'yusuf', yazi: 'Meryem Öğretmen aradı, tebrik etti. Neyi bildiğimi sormadım, teşekkür ettim.', bayrakVarsa: { eleskirtRapor: 'sakladi' } },
      { kim: 'sen', yazi: 'Doğruyu söyledim Yusuf Amca.', bayrakVarsa: { eleskirtRapor: 'soyledi' } },
      { kim: 'sen', yazi: 'Kar geleceğini bilmişsin işte.', bayrakVarsa: { eleskirtRapor: 'sakladi' } },
      { kim: 'yusuf', yazi: 'Olsun, gülsün. Gülerek vardı ya evine.', bayrakVarsa: { eleskirtRapor: 'soyledi' } },
      { kim: 'yusuf', yazi: 'Bilmişim ya. Demek duman değil, sen uğurlu geldin.', bayrakVarsa: { eleskirtRapor: 'sakladi' } },
      { kim: 'yusuf', yazi: 'Zincirleri geri istemedin, değil mi?' },
      { kim: 'sen', yazi: 'İstemedim.' },
      { kim: 'yusuf', yazi: 'İyi. Ben otuz yıldır veririm, bir tanesi dönmedi. Ama insanlar döndü.' },
    ],

    // ---- 2. Yolu kapanan köy ----
    'yol-kapandi': [
      { kim: 'yusuf', yazi: 'İşte Rıza\'nın sözü bugün. Dolutaş\'ın yolu kapandı; un, şeker, çay gidecek.' },
      { kim: 'sen', yazi: 'Kaç kilometre?' },
      { kim: 'yusuf', yazi: 'Kilometreyi bilmem. Beş bin kürek.' },
      { kim: 'yusuf', yazi: 'Bagajda bir yer kaldı. Okulun sobasına boru mu koyalım, çocuklara kızak mı?' },
      { sec: [{ yazi: 'Kızağı koy, çocuklar kaysın.', bayrak: { eleskirtYuk: 'kizak' }, git: 'a' }, { yazi: 'Boruyu koy, okul ısınsın.', bayrak: { eleskirtYuk: 'boru' }, git: 'b' }] },
      { etiket: 'a', kim: 'yusuf', yazi: 'İyi dedin. Yol açılınca okul da açılır, çocuklar üzülmesin.', git: 'c' },
      { etiket: 'b', kim: 'yusuf', yazi: 'İyi dedin. Geçen ders duman çökmüş, öğretmeni sesinden bulmuşlar.' },
      { etiket: 'c', kim: 'sen', yazi: 'Hava nasıl olacak?' },
      { kim: 'yusuf', yazi: 'Açık. Keçinin kulağına baktım. Hadi, küreğimi alıp geliyorum.' },
    ],
    'erzak-geldi': [
      { kim: 'muhtar', yazi: 'Tu bi xêr hatî! Kaç gündür yola bakıyoruz, bugün yol bize baktı.' },
      { kim: 'sen', yazi: 'Un, şeker, çay tamam muhtarım.' },
      { kim: 'muhtar', yazi: 'Kızağı çocuklar gördü bile. Sıra listesi yaptım, mühürledim, yine kavga ettiler.', bayrakVarsa: { eleskirtYuk: 'kizak' } },
      { kim: 'muhtar', yazi: 'Boruyu öğretmen kaptı, takıyor. Yarın çocuklar tahtayı görecek, pek sevinmediler.', bayrakVarsa: { eleskirtYuk: 'boru' } },
      { kim: 'yusuf', yazi: 'Hava açık demiştim.' },
      { kim: 'muhtar', yazi: 'Yusuf, omzunda iki parmak kar var.' },
      { kim: 'yusuf', yazi: 'O dünden.' },
      { kim: 'muhtar', yazi: 'Rıza "yol kapanırsa erzak benden" demişti. Yeğeni getirdi, mühür basar kabul ederim.' },
    ],

    // ---- 3. Son kürek ----
    sarikiz: [
      { kim: 'yusuf', yazi: 'Muhtar aradı. Sarıkız doğuracak, veteriner burada, yol yine kapandı.' },
      { kim: 'sen', yazi: 'Sarıkız kim?' },
      { kim: 'yusuf', yazi: 'İnek. Köyün yarısı onun sütüyle büyüdü, ona göre acele et.' },
      { kim: 'sen', yazi: 'Kar bastırdı. Açar mı bu hava?' },
      { kim: 'yusuf', yazi: 'Siz köye varınca açar.' },
      { kim: 'sen', yazi: 'Yine keçinin kulağına mı baktın?' },
      { kim: 'yusuf', yazi: 'Yok. Bu sefer göğe baktım.' },
    ],
    'nurten-hazir': [
      { kim: 'nurten', yazi: 'Yine sen! O çukuru hâlâ kapatmadılar, bu sefer arabayı evde bırakıyorum.', bayrakVarsa: { eleskirtNurten: true } },
      { kim: 'nurten', yazi: 'Yusuf Amca\'nın anlattığı sensin demek. Ben Nurten, veteriner. Çantam hazır.', bayrakVarsa: { eleskirtNurten: false } },
      { kim: 'sen', yazi: 'Sarıkız bekliyormuş.' },
      { kim: 'nurten', yazi: 'Sarıkız bekler de buzağı beklemez. Hadi.' },
    ],
    'son-kurek': [
      { kim: 'yusuf', yazi: 'Rüzgâr yine doldurmuş. Buradan ötesi yüz elli kürek.' },
      { kim: 'sen', yazi: 'Vaktimiz az Yusuf Amca.' },
      { kim: 'yusuf', yazi: 'İlk küreği herkes vurur. Yolu son kürek açar, onu da beklemek lazım.' },
      { sec: [{ yazi: 'Küreği bana ver, sen soluklan.', bayrak: { eleskirtKurek: 'ben' }, git: 'a' }, { yazi: 'Beraber kürüyelim, çabuk biter.', bayrak: { eleskirtKurek: 'beraber' }, git: 'b' }] },
      { etiket: 'a', kim: 'yusuf', yazi: 'Otuz yıldır kimseye vermedim bu küreği. Al. Belinle değil, dizinle kaldır.', git: 'son' },
      { etiket: 'b', kim: 'yusuf', yazi: 'Bagajda bir kürek daha var, hep durur, hiç soran olmadı. Sen sağdan başla.' },
    ],
    buzagi: [
      { kim: 'muhtar', yazi: 'Buzağı ayakta, Sarıkız iyi, veteriner çay istiyor. Demek her şey yolunda.' },
      { kim: 'sen', yazi: 'Yetiştik yani.' },
      { kim: 'muhtar', yazi: 'Çocuklar çantayı kızakla taşıdı, ahıra Nurten\'den önce vardılar.', bayrakVarsa: { eleskirtYuk: 'kizak' } },
      { kim: 'muhtar', yazi: 'Nurten elini okulun sobasında ısıttı da girdi. Borun iyi çekiyor.', bayrakVarsa: { eleskirtYuk: 'boru' } },
      { kim: 'muhtar', yazi: 'Buzağıya "Kar" diyecektik, bak güneş açtı. Adını "Güneş" koyduk.' },
      { kim: 'sen', yazi: 'Yusuf Amca bildi. "Varınca açar" demişti.' },
      { kim: 'muhtar', yazi: 'Yusuf mu bildi? Dur, bunu karar defterine yazayım.' },
    ],
    imza: [
      { kim: 'sen', yazi: 'Yusuf Amca, tutturdun! Kar durdu.' },
      { kim: 'yusuf', yazi: 'Göğe bakınca belli oluyormuş.' },
      { kim: 'sen', yazi: 'Peki öbür günler neden hep "açık" diyorsun?' },
      { kim: 'yusuf', yazi: 'Ben havaya demiyorum ki, yola diyorum. "Açık" dediysem gidip açıyorum.' },
      { kim: 'sen', yazi: 'Otuz yıldır herkes hava raporu sanıyor.' },
      { kim: 'yusuf', yazi: 'Havaya yirmi yıl önce karıştım: Rıza\'nın masasında "kar yağar" dedim, güneş açtı.' }, // ipucu (hikaye-olay.md): fazlası söylenmez
      { kim: 'yusuf', yazi: 'Elin su toplamış, karcı eli olmuş. Ver defteri, imzam bir kürek resmidir.', bayrakVarsa: { eleskirtKurek: 'ben' } },
      { kim: 'yusuf', yazi: 'İkinci kürek artık senin. Ver defteri, imzam bir kürek resmidir.', bayrakVarsa: { eleskirtKurek: 'beraber' } },
    ],
  },

  // ---- önsöz: ilk üç görev (kimlikler, bayraklar ve 770 ₺ her ilçede aynı; sözler ve kişiler Eleşkirt'in). Mevsime dokunmaz, sözler her mevsime uyar ----
  onsoz: {
    kisiler: {
      yusuf: { ...YUSUF, yer: Y.kisi }, // arabanın yanı
      nurten: { ...NURTEN, yer: Y.kalanKisi },
      bahri: { ad: 'Bahri Emmi', is: 'Radyo dinliyor', govde: 4, boya: ['#5b5140', '#3c3a36', null], renk: '#d8c08a', yer: { x: 6120.8, z: 1318.2, yon: -2.36 } },
    },
    yerler: {
      bakkal: { x: -136.5, z: 192.2, ad: 'Bakkal', r: 14 },
      'kurek-depo': { x: 320.9, z: 428.7, ad: 'Kış deposu', r: 14 },
      durak: { ...Y.inis, r: 15 }, // Hastane Durağı
      'durak-kaldirim': Y.inisKisi,
      kalan: { ...Y.kalan, ad: 'Yolda kalan araba', r: 16 },
      'nurten-araba': { ...Y.araba, ad: 'Nurten Hanım\'ın arabası' }, // yatik: görevin çukuru, iki tekeri kaldırımdan düşük
      elektrikci: { x: 138.6, z: 151.3, ad: 'Elektrikçi', r: 14 },
      uzunyazi: { x: 6118.3, z: 1315.7, ad: 'Uzunyazı köyü', r: 18 }, // çarşıdan 5,5 km, asfalt, en dik yeri %5
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Yusuf\'un kürekleri', veren: 'yusuf', ozet: 'Arabayı Karcı Yusuf\'tan teslim al, sağda solda kalan küreklerini topla.', odul: 120, arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'yusuf', konusma: 'tanis', yazi: 'Arabanın yanındaki Karcı Yusuf ile konuş' },
          { tur: 'yolcu', kisi: 'yusuf' },
          { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'koli', adet: 1, ad: '1 kürek' }, eylem: 'Küreği al', sn: 2, yazi: 'Birinci kürek bakkalda', bitince: { soz: { kim: 'yusuf', yazi: 'Bakkala "fırtına geliyor" deyip bırakmıştım. Fırtına gelmedi, kürek kaldı.' } } },
          { tur: 'yukle', yer: 'kurek-depo', yuk: { tur: 'koli', adet: 3, ad: '3 kürek' }, eylem: 'Kürekleri al', sn: 3, yazi: 'İki kürek de kış deposunda', bitince: { soz: { kim: 'yusuf', yazi: 'Depoya da "bu sefer kesin" demiştim. Kesin değilmiş.' } } },
          {
            tur: 'indir', kisi: 'yusuf', yer: 'durak', inis: 'durak-kaldirim', yazi: 'Kürekler tamam, Yusuf\'u durağa bırak',
            sohbet: [
              { kim: 'yusuf', yazi: 'Bugün dolu yağar. Çay bardağının buğusundan belli.' },
              { kim: 'sen', yazi: 'Buğudan bilmek oluyor mu?' },
              { kim: 'yusuf', yazi: 'Geçen sefer olmadı. Ama bardak güzeldi.' },
            ],
          },
          { tur: 'bosalt', yer: 'durak', eylem: 'Kürekleri indir', sn: 3, yazi: 'Kürekleri durağa indir', bitince: { soz: { kim: 'yusuf', yazi: 'Eyvallah yeğenim. Defteri ıslatma, içinde benim de sözüm var.' } } },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Çukurdaki teker', veren: 'yusuf', ozet: 'Veteriner Nurten\'in tekeri çukura düşmüş. Altına tahta koy, arabayı it.', odul: 200, arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Nurten Hanım bunu unutmaz.' }],
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: 'nurten-araba', kisiler: { yusuf: 'durak-kaldirim' } }, // Yusuf indiği yerde kalır
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Nurten Hanım\'a git' },
          { tur: 'konus', kisi: 'nurten', konusma: 'cukur' },
          { tur: 'islem', yer: 'nurten-araba', kip: 'yaya', eylem: 'Arkaya geç, arabayı it', surerken: 'Teker dönüyor, araba yerinde sayıyor', sn: 4, bitince: { soz: { kim: 'nurten', yazi: 'Olmuyor! Şu çevrede tahta parçaları olacak, birkaçını tekerin altına koyalım.' } } },
          { tur: 'topla', ad: 'tahta', nesne: 'tahta', eylem: 'Tahtayı al', yazi: 'Çevreden üç tahta bul', yerler: [{ x: 215.5, z: 555 }, { x: 213.3, z: 562.1, soz: { kim: 'nurten', yazi: 'Çivili olmasın, lastiğe pansuman yapamam!' } }, { x: 236.1, z: 550.3 }] },
          { tur: 'islem', yer: 'nurten-araba', kip: 'yaya', eylem: 'Tahtaları koy, bir daha it', surerken: 'Bir, iki, üç… kımıldadı!', sn: 7 },
          { tur: 'konus', kisi: 'nurten', konusma: 'borc' },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Radyo susmasın', veren: 'yusuf', ozet: 'Bahri Emmi\'nin radyosunun pili bitiyor. Dört pil al, Uzunyazı\'ya yetiştir.', odul: 450, arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'pil', bozukAraba: 'nurten-araba', kisiler: { yusuf: null } },
          { tur: 'yukle', yer: 'elektrikci', yuk: { tur: 'koli', adet: 1, ad: 'dört pil' }, eylem: 'Pilleri al', sn: 2, yazi: 'Elektrikçiden radyonun pillerini al' },
          { tur: 'git', yer: 'uzunyazi', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'Pilleri yetiştir: Uzunyazı köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Dört kalem pile yetişmeye çalışan tek taksi benimdir herhâlde.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'bahri', konusma: 'pil-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'yusuf', yazi: 'Hoş geldin yeğenim! Rıza "bugün gelir" dedi, ben "gelmez" dedim. Yine o bildi.', bayrak: { eleskirtTanis: true } },
        { kim: 'sen', yazi: 'Sen kimsin amca?' },
        { kim: 'yusuf', yazi: 'Karcı Yusuf. Kışın yol açarım, her gün hava söylerim. Yol tutar, hava tutmaz.' },
        { kim: 'yusuf', yazi: 'Rıza dizinden ameliyat oldu, direksiyona geçemiyor. Araba artık sende.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'a' }, { yazi: 'Dayım nasıl, iyi mi?', bayrak: { arabaSozu: 'dayim' }, git: 'b' }] },
        { etiket: 'a', kim: 'yusuf', yazi: 'Kışın silecekleri kaldır, yeter. Dayın üç takım silecek yedi.', git: 'c' },
        { etiket: 'b', kim: 'yusuf', yazi: 'İyi. "Dizim havayı senden iyi biliyor" deyip benimle eğleniyor.' },
        { etiket: 'c', kim: 'sen', yazi: 'Torpidodaki defter ne?' },
        { kim: 'yusuf', yazi: 'Rıza\'nın sözleri. Kime ne dediyse yazmış, benimki de içinde, kışı bekliyor.' },
        { kim: 'yusuf', yazi: 'Al anahtarı. Küreklerim sağda solda kaldı, toplayalım, sonra beni durağa bırak.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabanın sesi iyi geliyor, seninki nasıl?' },
        { kim: 'sen', yazi: 'İyi dayı. Yusuf Amca "dolu yağacak" dedi.', bayrakVarsa: { eleskirtTanis: true } },
        { kim: 'dayi', yazi: 'Oh, demek hava güzel geçecek.', bayrakVarsa: { eleskirtTanis: true } },
        { kim: 'sen', yazi: 'İyiyim dayı. Senin dizin nasıl?', bayrakVarsa: { eleskirtTanis: false } },
        { kim: 'dayi', yazi: 'Diz oturuyor, ben oturamıyorum.', bayrakVarsa: { eleskirtTanis: false } },
        { kim: 'dayi', yazi: 'Şimdi dinle: veteriner Nurten\'in tekeri çukura düşmüş. Eldiven bagajda, kazağımın altında.' },
        { kim: 'sen', yazi: 'Kazağı sana getireyim mi?' },
        { kim: 'dayi', yazi: 'Kalsın, yolda üşüyen olur. Hadi, yolda kalanı bırakmayız biz.' },
      ],
      cukur: [
        { kim: 'nurten', yazi: 'Bir ineğe koştum, çukuru görmedim. İnek iyi, araba topallıyor.', bayrak: { eleskirtNurten: true } },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Arkadan bir iteyim.' },
        { kim: 'nurten', yazi: 'Ben hastayı kulağından tutarım, bunun kulağı yok. Sen it, ben gaza basayım.' },
      ],
      borc: [
        { kim: 'nurten', yazi: 'Çıktı! Keçiler de böyle inat eder, sonra bir zıplar. Borcum ne?' },
        { sec: [{ yazi: 'İki yüz lira yeter.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Borç yok, yolda kalandan para almam.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'nurten', yazi: 'Al, helal olsun. Ben muayeneye geleydim daha çok alırdım.', git: 'son' },
        { etiket: 'yoldas', kim: 'nurten', yazi: 'Bana da köylüler böyle yapar, sonra kapımda bir tepsi yumurta bulurum. Görürsün.' },
      ],
      pil: [
        { kim: 'dayi', yazi: 'Yolda birine el uzatmışsın, eline sağlık yeğenim. Şimdi doğru çarşıya.' },
        { kim: 'dayi', yazi: 'Bahri Emmi\'nin radyosu kısılmış, pili bitiyor. Köyden inip alamıyor.' },
        { kim: 'sen', yazi: 'Neden inemiyor?' },
        { kim: 'dayi', yazi: 'Radyosunu yalnız bırakmaz. "Ben yokken haber çıkarsa kim dinleyecek?" diyor.' },
        { kim: 'sen', yazi: 'Hangi köy?' },
        { kim: 'dayi', yazi: 'Uzunyazı. Ajans başlamadan varırsan, bana da haberleri anlatır.' },
      ],
      'pil-teslim': [
        { kim: 'bahri', yazi: 'Şşt, yavaş. Radyonun pili bitiyor, spiker fısıldamaya başladı.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Pillerin burada Bahri Emmi.' },
        { kim: 'bahri', yazi: 'Ver, ver! Bak, kendine geldi. Adam yarım saattir bana sır veriyordu.' },
        { kim: 'sen', yazi: 'Ne diyormuş?' },
        { kim: 'bahri', yazi: 'Hava durumunu. Rıza bana söz vermişti: "Radyon susmadan gelirim." Bir kere susmadı.' },
        { kim: 'bahri', yazi: 'Yolda yardım ettiğin biri aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true } },
        { kim: 'sen', yazi: 'Ben de susturmam.' },
        { kim: 'bahri', yazi: 'Yolun açık olsun evlat. Havayı radyodan dinle, Yusuf\'tan değil.', bayrakVarsa: { eleskirtTanis: true } },
        { kim: 'bahri', yazi: 'Yolun açık olsun evlat. Havayı radyodan dinle.', bayrakVarsa: { eleskirtTanis: false } },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Bahri aradı, arkada radyo bağırıyordu. Demek piller yerini buldu.' },
        { kim: 'sen', yazi: 'Dayı, defterde sekiz ilçe, sekiz söz var. Hepsi yarım.' },
        { kim: 'dayi', yazi: 'Hepsine "bugün yarın" dedim yeğenim. Bugün gitti, yarın gitti, diz de gitti.' },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın. Sözlere de öyle bak, onların yedek parçası yok.', bayrakVarsa: { arabaSozu: 'bakarim' } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun, duydum. Hoşuma gitti, kimseye söyleme.', bayrakVarsa: { arabaSozu: 'dayim' } },
        { kim: 'sen', yazi: 'Hangisinden başlayayım?' },
        { kim: 'dayi', yazi: 'Yakınından. Karcı Yusuf kavşakta bekler. Ona hava sorma, yol sor.' },
        { kim: 'dayi', yazi: 'Tuttuğun sözün altını imzalat. Acelesi yok, yolun açık olsun.' },
      ],
    },
  },
};
