// Hikâye içeriği: ilçeler arası (Dayı'nın telefonları, emanet zinciri, son bölüm). Biçim hikaye-motor.js'in başında.
// Kişiler ve olaylar kurgudur. Sıra önemli: motor dizide önce geleni başlatır; zincir en sonda durur ki yarım kalırsa son bölümü bekletmesin.
// Ödül sınırı görev başına 1.500 ₺ olduğu için son bölüm iki görev: Sekiz Sandalye ile Arka kapak.
// Bayraklar: anaBilmece 'davul' | 'dayi' · anaSonSoz 'sordu' | 'bakariz' · anaOnuncu 'getir' | 'araba' · anaYeniSoz 'seneye' | 'tabure'.
//   merkezBavul, dogubayazitFoto ve taslicayBalik öbür dosyalardan gelir; kurulmamışsa da konuşmalar tamdır.
// Son bölümde Apo'nun önünde altı kişi görünür (motorun sınırı); Hıdır, Sülo ve Yusuf içeriden seslenir, bu yüzden yerleri yoktur.
// Sekiz sandalye Apo'nun masasının çevresinde yay biçiminde, dağa dönük dizili (SEKIZ); kimse oturmaz: herkes ayakta durur, sözler de öyle
// yazıldı ("Şoför ayakta", sonra "Oturmadan bir fotoğraf"). Dokuzuncu Apo'nun sözünden, tabure bavul açıldıktan sonra belirir.
import { YER } from './hikaye-onsoz.js';

const HAMUR = { ilce: 'hamur' }, TUTAK = { ilce: 'tutak' }, MERKEZ = { ilce: 'merkez' }, DOGU = { ilce: 'dogubayazit', hava: 'acik' };
const YOLDA = { ...DOGU, r: 30, yazi: 'Apo\'nun çay ocağına sür' }; // ara nokta: durmadan geçilir, yol sohbeti yenilenir
const HOCA_ARABA = { x: -7505.9, z: -12850.7, yon: -2.91, ad: 'Hocanın arabası', arac: 'sedan' }; // yolun sağı, asfaltın dışı

// Yayın ortası masa, yarıçapı 2,7 m; kişilerin durduğu yerler ve kapıdan yola giden beton boş kalır, ortadaki aralık dokuzuncu ile taburenin
const SEKIZ = [[-62.93, -21524.21, 0.95], [-63.58, -21524.15, 1.03], [-64.66, -21523.63, 1.19], [-65.07, -21523.23, 1.27], [-65.67, -21521.58, 1.51], [-65.59, -21520.89, 1.6], [-64.91, -21519.69, 1.78], [-64.41, -21519.28, 1.87]].map(([x, z, yon]) => ({ tur: 'sandalye', x, z, yon }));
const DOKUZ = [...SEKIZ, { tur: 'sandalye', x: -65.39, z: -21522.74, yon: 1.35 }], TABURE = { tur: 'tabure', x: -65.6, z: -21522.17, yon: 1.43 };

export const HIKAYE = {
  ilce: null,
  kisiler: {
    // yüz yüze Dayı ayrı kişidir: telefondaki 'dayi' yanına gidilemeyen kişi sayılır
    riza: { ad: 'Rıza Dayı', is: 'Eski taksici', govde: 4, boya: ['#6b4a33', '#3a3f4a', null], renk: '#f2c14e', ilce: 'merkez', yer: { ...YER.merkez.inisKisi } }, // Çarşı Durağı
    gulizar: { ad: 'Gülizar Abla', is: 'Otogar emanetçisi', govde: 6, boya: ['#5d4468', '#3c3a40', '#d8cfe0'], renk: '#c79bdc', ilce: 'merkez', yer: { x: -4006, z: 672.6, yon: 3.14 } },
    bese: { ad: 'Bese Nine', is: 'Kilimci', govde: 6, boya: ['#7a2f3a', '#40343a', '#e8dfcf'], renk: '#e2a24a', ilce: 'hamur', yer: { ...YER.hamur.inisKisi } },
    sait: { ad: 'Sait Usta', is: 'Davulcu', govde: 1, boya: ['#7c3b2e', '#33363d', null], renk: '#e07f5f', ilce: 'tutak', yer: { ...YER.tutak.inisKisi } },
    apo: { ad: 'Apo', is: 'Çaycı', govde: null, renk: '#f0b64a', ilce: 'dogubayazit', yer: { x: -63.5, z: -21522.5, yon: -2.06 } }, // gövdesini cay-ocagi.js çizer
    mirza: { ad: 'Mirza', is: 'Kantarcı', govde: 3, boya: ['#4b5563', '#2f3238', null], renk: '#b9c86a' },
    kenan: { ad: 'Kenan Hoca', is: 'Köy öğretmeni', govde: 0, boya: ['#6d6a5a', '#3a3f4a', null], renk: '#a9c98f' },
    hidir: { ad: 'Hıdır Emmi', is: 'Kaplıca bekçisi', govde: 1, boya: ['#5f6b4a', '#4a4036', null], renk: '#8fd0c4' },
    sulo: { ad: 'Sülo', is: 'Balıkçı', govde: 2, boya: ['#2f5d5a', '#37414d', null], renk: '#79c8e6' },
    yusuf: { ad: 'Karcı Yusuf', is: 'Kar küreyici', govde: 2, boya: ['#a8562c', '#3b3f4a', null], renk: '#e39a63' },
  },
  yerler: {
    otogar: { x: -4003, z: 667.5, ad: 'Otogar', r: 15 },
    'otogar-riza': { x: -4004.4, z: 672.4, yon: 3.14 },
    // Doğubayazıt'tan Apo'nun ocağına sürerek 24 km: Sait Usta 11. kilometrede, depo iki kez dolar. yol-1 → yol-sait ve yol-3 → yol-4
    // ayakları bilerek 6 km'den uzun: orada "Yolu kısalt" çıkar
    'yol-1': { x: -5664.6, z: -4876.5, ad: 'Apo\'nun yolu' },
    'yol-sait': { x: -7511.6, z: -12849.3, ad: 'Yolda kalan araba', r: 16 },
    'hoca-araba': HOCA_ARABA,
    'sait-kenar': { x: -7505.3, z: -12846.2, yon: -0.3 },
    'kenan-kenar': { x: -7504.2, z: -12845.6, yon: -0.6 },
    'yol-2': { x: -7681.6, z: -13602.6, ad: 'Apo\'nun yolu' },
    'yol-3': { x: -6673.3, z: -16198.2, ad: 'Apo\'nun yolu' },
    'yol-4': { x: -246.8, z: -20956.7, ad: 'Apo\'nun yolu' },
    ocak: { x: -73.1, z: -21526.9, ad: 'Apo\'nun çay ocağı', r: 15 },
    'ocak-riza': { x: -65.18, z: -21524.74, yon: -0.6 }, // ikinci inen (Gülizar) bunun bir metre yanında durur
    'ocak-bese': { x: -65.25, z: -21520.23, yon: 2.6 },
    'ocak-mirza': { x: -66.99, z: -21519.83, yon: 2.4 },
    'ocak-sait': { x: -67.84, z: -21523.95, yon: 1.2 },
    tabure: { x: -65.6, z: -21522.17, ad: 'Masanın başı' },
    masa: { x: -64.8, z: -21522.4, ad: 'Masa' },
    cikis: { x: -178.8, z: -21122.4, ad: 'Yolun ilerisi', r: 18 },
  },

  gorevler: [
    // ---- ilk imza: tek telefon ----
    {
      id: 'ana-ilk-imza', ad: 'İlk imza', veren: 'dayi', otomatik: true, ozet: 'Dayı ilk imzayı duymuş, arıyor.', odul: 100, sart: { imza: 1 },
      adimlar: [{ tur: 'telefon', kisi: 'dayi', konusma: 'ilk-imza' }],
    },
    // ---- altı imza: defterin sonu ----
    {
      id: 'ana-son-sayfa', ad: 'Defterin son sayfası', veren: 'dayi', otomatik: true, ozet: 'Defterin sonunda bir söz daha var. Dayı "orası boş" diyor.', odul: 200, sart: { imza: 6 },
      adimlar: [{ tur: 'telefon', kisi: 'dayi', konusma: 'son-sayfa' }],
    },
    // ---- sekiz imza: son bölüm ----
    {
      id: 'ana-sekiz-sandalye', ad: 'Sekiz Sandalye', veren: 'dayi', otomatik: true, ozet: 'Dayı Merkez\'de taksi bekliyor. Yolcu da o, bavul da onun; yol Apo\'nun çay ocağına.', odul: 1500,
      sart: { imza: 8, bitti: ['ana-son-sayfa'], ilce: ['merkez', 'dogubayazit'] },
      adimlar: [
        { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-oldu' },
        { ...MERKEZ, tur: 'konus', kisi: 'riza', konusma: 'taksi', yazi: 'Dayı Çarşı Durağı\'nda taksi bekliyor' },
        { ...MERKEZ, tur: 'yolcu', kisi: 'riza', depo: true },
        {
          ...MERKEZ, tur: 'indir', kisi: 'riza', yer: 'otogar', inis: 'otogar-riza', yazi: 'Dayıyı otogara götür',
          sohbet: [
            { kim: 'riza', yazi: 'Ömrümde ilk kez bu tarafa oturuyorum. Bu camdan da dünya görünüyormuş.' },
            { kim: 'riza', yazi: 'Şuradan girersen kestirme var. Yirmi yıl önce vardı.' },
            { kim: 'sen', yazi: 'Dayı, şoförle konuşmak yasak. Orada yazıyor.' },
            { kim: 'riza', yazi: 'O yazıyı ben astım. Bana işlemez.' },
            { kim: 'sen', yazi: 'Ayağın niye basıp duruyor?' },
            { kim: 'riza', yazi: 'Fren yapıyorum. Sen basmayınca ben basıyorum.' },
          ],
        },
        { ...MERKEZ, tur: 'konus', kisi: 'gulizar', konusma: 'bavul-al' },
        {
          ...MERKEZ, tur: 'yukle', yer: 'otogar', yuk: { tur: 'bavul', adet: 1, ad: 'kahverengi bavul' }, eylem: 'Bavulu yükle', yazi: 'Kahverengi bavulu arabaya koy',
          bitince: { soz: { kim: 'gulizar', yazi: 'Yavaş koy yeğenim. Bak, tıkırdadı.' } },
        },
        {
          ...MERKEZ, tur: 'yolcu', kisi: ['riza', 'gulizar'],
          bitince: { soz: { kim: 'riza', yazi: 'Kemerini bağla Gülizar, bavulunki bağlı. Yeğenim, haritadan Doğubayazıt\'ı seç.' } },
        },
        { ...DOGU, tur: 'telefon', kisi: 'sait', konusma: 'sait-yolda', kisiler: { sait: 'sait-kenar', kenan: 'kenan-kenar' }, bozukAraba: HOCA_ARABA },
        {
          ...YOLDA, tur: 'git', yer: 'yol-1', depo: true,
          sohbet: [
            { kim: 'gulizar', yazi: 'Arka koltuk rahatmış Rıza. Sen hiç oturdun mu buraya?' },
            { kim: 'riza', yazi: 'Bir kere. Arabayı yıkıyordum.' },
            { kim: 'gulizar', yazi: 'Bavul yine tıkırdadı. Cam mı var içinde?' },
            { kim: 'riza', yazi: 'Yok.' },
            { kim: 'gulizar', yazi: 'Demir mi?' },
            { kim: 'riza', yazi: 'Yolda söylemem dedim ya.' },
          ],
        },
        {
          ...DOGU, tur: 'git', yer: 'yol-sait', dur: true, yazi: 'Yola devam et, Sait Usta öndeymiş',
          sohbet: [
            { kim: 'riza', yazi: '"Olmadı mı dayı?" diye sormuştun ya. Oluyor galiba.', bayrakVarsa: { anaSonSoz: 'sordu' } },
            { kim: 'riza', yazi: '"Bakarız" demiştin, baktın yeğenim. Benim bildiğim bakarız, olmaz demekti.', bayrakVarsa: { anaSonSoz: 'bakariz' } },
            { kim: 'sen', yazi: 'Daha varmadık dayı.' },
            { kim: 'riza', yazi: 'Varırız. Sait bile yola çıktıysa varırız.' },
            { kim: 'gulizar', yazi: 'Yola çıkmak başka, varmak başka. Gözünüz kenarda olsun.' },
          ],
        },
        { ...DOGU, tur: 'konus', kisi: 'sait', konusma: 'hocanin-akusu' },
        {
          ...DOGU, tur: 'islem', yer: 'hoca-araba', kip: 'yaya', eylem: 'Takviye kablosunu bağla', surerken: 'Dayı koltuktan karışıyor: "Kırmızı kırmızıya!"', sn: 7,
          bitince: { soz: { kim: 'sait', yazi: 'Çalıştı! Siz gidin, ben hocayla hemen arkanızdayım.' } },
        },
        {
          ...YOLDA, tur: 'git', yer: 'yol-2', depo: true,
          sohbet: [
            { kim: 'gulizar', yazi: '"Hemen arkanızdayım" dedi.' },
            { kim: 'riza', yazi: 'Dedi. Çayını soğumuş say.' },
          ],
        },
        {
          ...YOLDA, tur: 'git', yer: 'yol-3', kisiler: { sait: null, kenan: null, bese: 'ocak-bese', mirza: 'ocak-mirza' }, bozukAraba: null, esya: SEKIZ,
          sohbet: [
            { kim: 'riza', yazi: 'Bak, dağ da sağdan bizimle geliyor. O da davetli.' }, // zirve buradan sağ önde kalır (dag.js YER.zirve)
            { kim: 'gulizar', yazi: 'Rıza, söyle artık. Yirmi yıl tozunu aldım ben bu bavulun.' },
            { kim: 'riza', yazi: 'Sabret, şurada on iki kilometre kaldı.' },
            { kim: 'gulizar', yazi: 'Yirmi yıl sabrettim, on iki kilometre uzun geldi.' },
          ],
        },
        {
          ...YOLDA, tur: 'git', yer: 'yol-4',
          sohbet: [
            { kim: 'riza', yazi: 'Sustum, araba yine gidiyor. Demek boşuna tarif ediyormuşum.' },
            { kim: 'sen', yazi: 'Sen tarif et dayı, alıştım.' },
            { kim: 'riza', yazi: 'Düz git öyleyse. Zaten başka yol yok.' },
            { kim: 'riza', yazi: 'Yavaşladın.' },
            { kim: 'sen', yazi: 'Manzaraya bakıyorum.' },
            { kim: 'riza', yazi: 'Bak, bak. Ben kırk yıl yola baktım, manzarayı bugün görüyorum.' },
          ],
        },
        {
          ...DOGU, tur: 'indir', kisi: ['riza', 'gulizar'], yer: 'ocak', inis: 'ocak-riza', yazi: 'Ocağın önünde dur',
          sohbet: [
            { kim: 'gulizar', yazi: 'Sesleri geliyor. Hepsi aynı anda konuşuyor.' },
            { kim: 'riza', yazi: 'Dinleyen yok. Demek herkes gelmiş.' },
          ],
        },
        { ...DOGU, tur: 'konus', kisi: 'apo', konusma: 'dokuzuncu' },
        { ...DOGU, tur: 'bosalt', yer: 'ocak', eylem: 'Bavulu indir', yazi: 'Bavulu masanın yanına indir', esya: DOKUZ, bitince: { soz: { kim: 'gulizar', yazi: 'Yine tıkırdadı! Bu sefer hepiniz duydunuz.' } } },
        { ...DOGU, tur: 'konus', kisi: 'riza', konusma: 'onuncu' },
        { ...DOGU, tur: 'islem', yer: 'tabure', kip: 'yaya', eylem: 'Taburenin ayaklarını aç', surerken: 'Yirmi yıl sonra ilk kez açılıyor', sn: 5, esya: [...DOKUZ, { ...TABURE, kapali: true }] },
        { ...DOGU, tur: 'konus', kisi: 'apo', konusma: 'fotograf', esya: [...DOKUZ, TABURE] },
        {
          ...DOGU, tur: 'islem', yer: 'masa', kip: 'yaya', eylem: 'Telefonu şekerliğe daya', surerken: 'On saniye! Kimse gözünü kırpmasın', sn: 9, kisiler: { sait: 'ocak-sait' },
          bitince: { soz: { kim: 'sulo', yazi: 'Kırptım! Bir daha!' } },
        },
        { ...DOGU, tur: 'konus', kisi: 'sait', konusma: 'eksik-yok', bitince: { soz: { kim: 'mirza', yazi: 'Bu sefer tarih ver.' } } },
        {
          ...DOGU, tur: 'git', yer: 'cikis', yazi: 'Dönüş minibüsü geldi: arabanı yoldan çek',
          sohbet: [
            { kim: 'gulizar', yazi: 'Rıza, cam kenarı senin. Biletinde öyle yazıyordu.' },
            { kim: 'riza', yazi: 'Bilet eskidi Gülizar.' },
            { kim: 'gulizar', yazi: 'Koltuk duruyor.' },
          ],
        },
      ],
    },
    // ---- son telefon ----
    {
      id: 'ana-arka-kapak', ad: 'Arka kapak', veren: 'dayi', otomatik: true, ozet: 'Defter doldu, arka kapağı kaldı. Oraya sen yazacaksın.', odul: 1500, sart: { bitti: ['ana-sekiz-sandalye'] },
      adimlar: [{ tur: 'telefon', kisi: 'dayi', konusma: 'arka-kapak' }],
    },
    // ---- üç imza: Hamur'dan Tutak'a bir emanet ----
    {
      id: 'ana-emanet', ad: 'Bese Nine\'nin emaneti', veren: 'dayi', otomatik: true, ozet: 'Hamur\'da Bese Nine\'den emaneti al, Tutak\'ta Sait Usta\'ya götür. Bilmecesiyle beraber.', odul: 600, sart: { imza: 3, ilce: ['hamur', 'tutak'] }, // iki ilçe de açılmadan telefon gelmez
      adimlar: [
        { tur: 'telefon', kisi: 'dayi', konusma: 'emanet-var' },
        { ...HAMUR, tur: 'konus', kisi: 'bese', konusma: 'kayis' },
        { ...TUTAK, tur: 'telefon', kisi: 'sait', konusma: 'sait-bekliyor' },
        { ...TUTAK, tur: 'konus', kisi: 'sait', konusma: 'kayis-teslim' },
      ],
    },
  ],

  konusmalar: {
    'ilk-imza': [
      { kim: 'dayi', yazi: 'Yeğenim! Defterde imza varmış. Haberi bana çaydan önce geldi.' },
      { kim: 'sen', yazi: 'Kim söyledi dayı?' },
      { kim: 'dayi', yazi: 'Ağrı\'da haber arabadan hızlı gider. Kırk yıl denedim, sollayamadım.' },
      { kim: 'sen', yazi: 'Öbür ilçeler duruyor daha.' },
      { kim: 'dayi', yazi: 'Dursun, ilki zordur. Gerisi de zordur ama ilki zordur. Haritadan birini seç, görürsün.' },
      { kim: 'dayi', yazi: 'Güneşliğin arkasına bak, acil durum parası koymuştum.' },
      { kim: 'sen', yazi: 'Yüz lira var dayı.' },
      { kim: 'dayi', yazi: 'Yüz mü? Ben koyduğumda onunla depo doluyordu. Neyse, çay içersin.' },
    ],

    // ---- emanet ----
    'emanet-var': [
      { kim: 'dayi', yazi: 'Yeğenim, Bese Nine aradı. Sait Usta\'ya bir emaneti varmış.' },
      { kim: 'sen', yazi: 'Kendisi veremiyor mu?' },
      { kim: 'dayi', yazi: 'Nine tezgâhın başından kalkmaz, Sait vaktinde gelmez. Arada sen varsın.' },
      { kim: 'sen', yazi: 'Ne emanetiymiş?' },
      { kim: 'dayi', yazi: 'Sordum, bilmece söyledi. "Anladım" dedim, kapattım.' },
      { kim: 'dayi', yazi: 'Acelesi yok. Uzaksan haritadan Hamur\'u seç, benzini boşuna yakma.' },
    ],
    kayis: [
      { kim: 'bese', yazi: 'Rıza yolladı, değil mi? "Anladım" dedi ama anlamadı.' },
      { kim: 'sen', yazi: 'Emanet neymiş nine?' },
      { kim: 'bese', yazi: 'Şu kayış. Bir ay dokudum. Neyi taşıyacak, onu sen bileceksin.' },
      { kim: 'bese', yazi: 'Karnı boş, sesi dolu. Vurursun küsmez; o bağırır, herkes oynar.' },
      { sec: [{ yazi: 'Davul bu nine!', bayrak: { anaBilmece: 'davul' }, git: 'a' }, { yazi: 'Rıza Dayım mı?', bayrak: { anaBilmece: 'dayi' }, git: 'b' }] },
      { etiket: 'a', kim: 'bese', yazi: 'Bildin. Sait davulunu iple taşıyor. İp kopmadan benim içim koptu.', git: 'c' },
      { etiket: 'b', kim: 'bese', yazi: 'Rıza\'nın karnı boş olmaz evlat! Davul bu. Sait onu iple taşıyor.' },
      { etiket: 'c', kim: 'bese', yazi: 'Bilmeceyi ona da sor. Bilemezse kayışı verme.' },
      { kim: 'sen', yazi: 'Bilemezse geri mi getireyim?' },
      { kim: 'bese', yazi: 'Yok, yine ver. Ama biraz beklet.' },
    ],
    'sait-bekliyor': [
      { kim: 'sait', yazi: 'Yeğenim, nerede kaldın? Köprü başında seni bekliyorum.' },
      { kim: 'sen', yazi: 'Geç mi kaldım usta?' },
      { kim: 'sait', yazi: 'Kaldın tabii! İlk defa bekleyen benim. Ne güzelmiş, sadece duruyorsun.' },
    ],
    'kayis-teslim': [
      { kim: 'sait', yazi: 'Emanetin bir de bilmecesi varmış. Sor bakalım.' },
      { kim: 'sen', yazi: '"Karnı boş, sesi dolu. Vurursun küsmez; o bağırır, herkes oynar."' },
      { kim: 'sait', yazi: 'Kayınçom bu!' },
      { kim: 'sen', yazi: 'Davul usta.', bayrakVarsa: { anaBilmece: 'davul' } },
      { kim: 'sen', yazi: 'Davul usta. Ben de Rıza Dayım sanmıştım.', bayrakVarsa: { anaBilmece: 'dayi' } },
      { kim: 'sait', yazi: 'Davul mu? Kayınçoma da uyuyor ama. Ona da bir kayış dokusun.', bayrakVarsa: { anaBilmece: 'davul' } },
      { kim: 'sait', yazi: 'Rıza mı? Bunu ona söylemem. Düğünde mikrofona söylerim.', bayrakVarsa: { anaBilmece: 'dayi' } },
      { kim: 'sait', yazi: 'Eski kayış nasıl koptu diye sorma. Rüzgâr kopardı.' },
      { kim: 'sen', yazi: 'Üstünde traktör yağı var.' },
      { kim: 'sait', yazi: 'Kuvvetli rüzgârdı. Al şu yol paranı, onu da geç verdim say.' },
    ],

    // ---- son sayfa ----
    'son-sayfa': [
      { kim: 'dayi', yazi: 'Yeğenim, imzalar çoğalmış. Defterin sonuna bakma sen, orası boş.' },
      { kim: 'sen', yazi: 'Boş değil dayı. Dokuzuncu söz yazıyor.' },
      { kim: 'dayi', yazi: 'Bakkal listesidir o. Un, şeker, iki ekmek.' },
      { kim: 'sen', yazi: '"Sekizini bir daha aynı masaya oturtacağım." Ekmek yazmıyor.' },
      { kim: 'dayi', yazi: 'Yazım kötüdür benim.' },
      { kim: 'dayi', yazi: 'Yirmi yıl önce sekizini evinden aldım, Apo\'da çay içtik. "Seneye yine" dedim.' },
      { sec: [{ yazi: 'Olmadı mı dayı?', bayrak: { anaSonSoz: 'sordu' }, git: 'a' }, { yazi: 'Kalan imzaları alayım, gerisine bakarız.', bayrak: { anaSonSoz: 'bakariz' }, git: 'b' }] },
      { etiket: 'a', kim: 'dayi', yazi: 'Araya yirmi sene girdi. Çay soğudu tabii.', git: 'c' },
      { etiket: 'b', kim: 'dayi', yazi: 'Bakarız ha? Ben de öyle demiştim, yirmi sene baktım.' },
      { etiket: 'c', kim: 'dayi', yazi: 'Sen hele imzaları topla. Torpidonun dibinde iki yüz var, depoya koy.' },
    ],

    // ---- Sekiz Sandalye ----
    'sekiz-oldu': [
      { kim: 'dayi', yazi: 'Duydum, sekiz olmuş! Bizim kız bastonumu sakladı, kaçarım diye.' },
      { kim: 'sen', yazi: 'Eee, ne yaptın?' },
      { kim: 'dayi', yazi: 'Kaçtım. Merkez\'de Çarşı Durağı\'ndayım, taksi bekliyorum.' },
      { kim: 'sen', yazi: 'Hangi taksiyi?' },
      { kim: 'dayi', yazi: 'Kendiminkini. Şoförü yeniymiş ama iyi diyorlar.' },
      { kim: 'dayi', yazi: 'Uzaksan haritadan Merkez\'i seç. Ben buradayım, durakta beklemeyi bilirim.' },
    ],
    taksi: [
      { kim: 'riza', yazi: 'Taksi! Boş musun yeğenim?' },
      { kim: 'sen', yazi: 'Sana hep boşum dayı.' },
      { kim: 'riza', yazi: 'Telefonda daha uzun boyluydun.' },
      { kim: 'sen', yazi: 'Sen de telefonda bastonsuzdun.' },
      { kim: 'riza', yazi: 'Baston değil bu, eski vites kolu. Sağ elim boş durmasın diye.' },
      { kim: 'riza', yazi: 'Arabaya baktım, üç çizik var. İkisi benim.' },
      { kim: 'sen', yazi: 'Nereye gidiyoruz?' },
      { kim: 'riza', yazi: 'Önce otogara. Gülizar\'da bir emanetim duruyor.' },
    ],
    'bavul-al': [
      { kim: 'gulizar', yazi: 'Rıza! Otobüsün yirmi yıl önce kalktı.' },
      { kim: 'riza', yazi: 'Biraz geç kaldım.' },
      { kim: 'gulizar', yazi: 'Emanet ücreti birikti. Günü iki çaydan, on dört bin altı yüz çay.' },
      { kim: 'riza', yazi: 'Apo\'ya yazdır, oraya gidiyoruz.', bayrakVarsa: { merkezBavul: false } },
      { kim: 'gulizar', yazi: 'Adını etikete geri yazdım, kalın kalemle. Karşı perondan okunuyor.', bayrakVarsa: { merkezBavul: 'soyledi' } },
      { kim: 'riza', yazi: 'Kaçacak yerim kalmadı desene.', bayrakVarsa: { merkezBavul: 'soyledi' } },
      { kim: 'gulizar', yazi: 'Etiketi boş. Kimin olduğunu ne ben biliyorum ne yeğenin, değil mi?', bayrakVarsa: { merkezBavul: 'sustu' } },
      { kim: 'riza', yazi: 'Vallahi ben de bilmiyorum.', bayrakVarsa: { merkezBavul: 'sustu' } },
      { kim: 'gulizar', yazi: 'Bavul tek başına gitmez, ben de geliyorum.' },
      { kim: 'gulizar', yazi: 'İçinde bir şey tıkırdıyor. Yirmi yıldır tozunu alırım, bir kere açıp bakmadım.' },
      { kim: 'riza', yazi: 'Yolda söylemem.' },
    ],
    'sait-yolda': [
      { kim: 'sait', yazi: 'Yeğenim, Rıza yanında mı? Söyle ona, bu sefer vaktinde çıktım!' },
      { kim: 'riza', yazi: 'Duyuyorum Sait. Neredesin?' },
      { kim: 'sait', yazi: 'Önünüzdeyim. Apo\'nun yolundan gelin, beni görürsünüz.' },
      { kim: 'gulizar', yazi: 'Sait önümüzdeyse biri yolda kalmıştır.' },
      { kim: 'sait', yazi: 'Duydum onu!' },
    ],
    'hocanin-akusu': [
      { kim: 'sait', yazi: 'Rıza! Vallahi vaktinde çıkmıştım.' },
      { kim: 'riza', yazi: 'Biliyorum Sait. Ben de bir keresinde vaktinde çıkmıştım.' },
      { kim: 'sait', yazi: 'Hocanın aküsü bitmiş. Davul çaldım, yine çalışmadı.' },
      { kim: 'kenan', yazi: 'Oysa aküyü dün değiştirdim. Evde daha eskisi vardı, onu taktım.' },
      { kim: 'riza', yazi: 'Kablo bagajda. Sen bağla yeğenim, ben koltuktan karışırım.' },
    ],
    dokuzuncu: [
      { kim: 'apo', yazi: 'Geldin ha Rıza! Sekiz sandalye dizdim, sekizi de boş. Kimse oturmuyor.' },
      { kim: 'riza', yazi: 'Niye oturmuyorsunuz?' },
      { kim: 'mirza', yazi: 'Şoför ayakta.' },
      { kim: 'bese', yazi: 'Geçen sefer biz oturduk, sen ayakta bekledin. Bu sefer sıra bizde.' },
      { kim: 'yusuf', yazi: 'Biz içeride bardak diziyoruz! Bugün açık. Bu sefer yola değil, havaya diyorum!' },
      { kim: 'hidir', yazi: 'Su da kaynadı Rıza! Su iyi gelir, kendim denedim!' },
      { kim: 'apo', yazi: 'Bu da dokuzuncu sandalye. Şoför bu sefer oturacak.' },
      { kim: 'riza', yazi: 'Dizim "otur" diyor, ben karışmam.' },
    ],
    onuncu: [
      { kim: 'riza', yazi: 'Dokuz sandalye, dokuz çay. Peki sen nereye oturacaksın yeğenim?' },
      { sec: [{ yazi: 'Onuncuyu ben getireyim.', bayrak: { anaOnuncu: 'getir' }, git: 'a' }, { yazi: 'Ben arabada beklerim.', bayrak: { anaOnuncu: 'araba' }, git: 'b' }] },
      { etiket: 'a', kim: 'riza', yazi: 'Getirme, yirmi yıldır hazır. Gülizar, aç şu bavulu.', git: 'c' },
      { etiket: 'b', kim: 'riza', yazi: 'Olmaz. Onu ben denedim, çay soğuyor. Gülizar, aç şu bavulu.' },
      { etiket: 'c', kim: 'gulizar', yazi: 'Katlanır tabure! Ben yirmi yıl bunu mu merak ettim?' },
      { kim: 'riza', yazi: 'Gittiğim yerde oturacak yer bulamam diye koymuştum.' },
      { kim: 'bese', yazi: 'Burada yer var Rıza.' },
      { kim: 'riza', yazi: 'Benimki var. Al yeğenim, bu da senin yerin.' },
      { kim: 'sen', yazi: 'Gıcırdıyor dayı.' },
      { kim: 'riza', yazi: 'Gıcırdamaz o. Yenidir, hiç oturulmadı.' },
    ],
    fotograf: [
      { kim: 'apo', yazi: 'Oturmadan bir fotoğraf! Eskisinde sekiz sırt var, hepiniz dağa bakmışsınız.' },
      { kim: 'sen', yazi: 'Eskisi bende. Yenisini Ceyda\'ya yollarım, babası sandalyeleri saysın.', bayrakVarsa: { dogubayazitFoto: 'bende' } },
      { kim: 'sen', yazi: 'Onu Ceyda\'nın babası çekmiş, yoldan geçerken.', bayrakVarsa: { dogubayazitFoto: ['baba', undefined] } },
      { kim: 'mirza', yazi: 'Rıza yok onda.' },
      { kim: 'riza', yazi: 'Varım. Köşedeki araba burnu benim.' },
      { kim: 'sen', yazi: 'Siz dizilin, ben çekerim.' },
      { kim: 'mirza', yazi: 'Olmaz. Bir eksik çıkar.' },
      { kim: 'sulo', yazi: 'Telefonu şekerliğe daya kardeşim! Biz üç kişi camdan bakarız. Beş de olabiliriz.' },
    ],
    'eksik-yok': [
      { kim: 'sait', yazi: 'Geç mi kaldım?' },
      { kim: 'gulizar', yazi: 'Fotoğrafa yetiştin Sait. Koşarken çıkmışsın, davul senden önde.' },
      { kim: 'apo', yazi: 'Çayın da sıcak.' },
      { kim: 'sait', yazi: 'Sıcak mı? Ben yanlış yere geldim o zaman.' },
      { kim: 'sulo', yazi: 'Şu masaya o gün kolum kadar balık koydum! Bir parmak fazlası yok, vallahi.', bayrakVarsa: { taslicayBalik: 'kol' } },
      { kim: 'sulo', yazi: 'Şu masaya o gün öyle bir balık koydum ki, masa hâlâ yamuk!', bayrakVarsa: { taslicayBalik: ['anlattigin', undefined] } },
      { kim: 'bese', yazi: 'Dokuzuncu düğümü attım Rıza. Onuncu için kilimi uzatacağım.' },
      { kim: 'mirza', yazi: 'Saydım. Eksik yok.' },
      { kim: 'riza', yazi: 'O zaman… seneye yine.' },
    ],
    'arka-kapak': [
      { kim: 'dayi', yazi: 'Minibüsteyim yeğenim, cam kenarındayım. Kalkamıyoruz, Sait davulu unutmuş.' },
      { kim: 'sen', yazi: 'Yolda kalırsanız ara.' },
      { kim: 'dayi', yazi: 'Bak sen! O lafı ben söylerdim.' },
      { kim: 'dayi', yazi: 'Torpidoya bak, aralarında topladılar. Mirza saydı, tamdır. Araba da artık senin.' },
      { kim: 'sen', yazi: 'Defter doldu dayı.' },
      { kim: 'dayi', yazi: 'Arka kapağı var. Apo bardağını koymuş, sen halkanın içine yaz.' },
      { sec: [{ yazi: '"Seneye yine." Yanına da tarih.', bayrak: { anaYeniSoz: 'seneye' }, git: 'a' }, { yazi: '"Onuncu tabure benim."', bayrak: { anaYeniSoz: 'tabure' }, git: 'b' }] },
      { etiket: 'a', kim: 'dayi', yazi: 'Tarihi Mirza versin. O unutmaz, bize de unutturmaz.', git: 'c' },
      { etiket: 'b', kim: 'dayi', yazi: 'Altını çiz. Hıdır göz koydu, havuz başına götürecekmiş.' },
      { etiket: 'c', kim: 'dayi', yazi: 'Tabure Apo\'da duruyor. Gülizar etiketini yazdı: "Dönüşte alacak."' },
    ],
  },
};
