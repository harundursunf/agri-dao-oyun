// Hikâye içeriği: Patnos (ilçenin kişisi: Mirza, kantarcı). Biçim hikaye-motor.js'in başında, denetim: node araclar/hikaye-denetle.mjs patnos
// Yerler gerçek yol ve bina verisinden hesaplandı (hikaye-yer.js kenarBul). Kantar çarşının doğusunda, marketin yanındaki sokakta.
// Bilerek geçilmeyen yerler: batı girişi (trafik duruyor, kanal #283–284), saat kulesinin yanındaki dar sokak, (19709, 919) köy yolu.
// Mirza kısa keser: satırı üç dört kelimeyi geçince durup bir daha bak.

import { KOY_YOLU } from './hikaye-onsoz.js';

const HAMDI_ARABA = { x: 265.9, z: -310.7, yon: 3.01, ad: 'Hamdi\'nin arabası', arac: 'panelvan' }; // ekmek arabası; motor türü yalnız nesneden okur

export const HIKAYE = {
  ilce: 'patnos', kisi: 'mirza',
  kisiler: {
    mirza: { ad: 'Mirza', is: 'Kantarcı', govde: 3, boya: ['#4b5563', '#2f3238', null], renk: '#b9c86a', yer: { x: 461.75, z: 89.6, yon: -1.57 } },
    hamdi: { ad: 'Fırıncı Hamdi', is: 'Fırıncı', govde: 2, boya: ['#e4ddcf', '#4a4f5c', null], renk: '#e8b27a' },
    zuhre: { ad: 'Bakkal Feride', is: 'Bakkal', govde: 7, boya: ['#8a4f3d', '#39404a', null], renk: '#e59a9a' },
    fikret: { ad: 'Bekçi Fikret', is: 'Stat bekçisi', govde: 4, boya: ['#2f5a46', '#33373d', null], renk: '#86c9a0' },
    delal: { ad: 'Delal Abla', is: 'Sütçü', govde: 6, boya: ['#3f6a78', '#463a44', '#f0e6d2'], renk: '#8ed0dc', yer: { x: 3518.6, z: 4638.1, yon: -0.52 } },
    sabri: { ad: 'Sabri Amca', is: 'Çiftçi', govde: 1, boya: ['#7a6440', '#45403a', null], renk: '#d8b46a', yer: { x: -4279.4, z: 3386.4, yon: 1.83 } },
  },
  yerler: {
    kantar: { x: 457.7, z: 88.4, ad: 'Kantar', r: 13 },
    'kantar-kisi': { x: 461.75, z: 89.6, yon: -1.57 }, // kaldırım: arkasında yol boyunca alçak bahçe duvarı var (x ≈ 462,2)
    'kantar-ayar': { x: 461.7, z: 92.2, yon: -1.57, ad: 'Kantar' },
    firin: { x: 49.7, z: -117, ad: 'Fırın', r: 13 },
    'firin-kisi': { x: 53.2, z: -117, yon: -1.57 },
    bakkal: { x: 112, z: 123.9, ad: 'Bakkal', r: 13 },
    'bakkal-kisi': { x: 114.5, z: 121.4, yon: -0.79 },
    stat: { x: -724, z: 799.8, ad: 'İlçe stadı', r: 14 },
    'stat-kisi': { x: -722.9, z: 795.5, yon: -0.26 },
    pazar: { x: 23, z: -42, ad: 'Çarşı pazarı', r: 14 }, // küçük açık pazar: patnos-dukkan.js PATNOS_DUKKAN_YER.pazar
    'pazar-delal': { x: 23, z: -38.5, yon: 3.14 },
    'pazar-mirza': { x: 20.5, z: -39.5, yon: 2.36 },
    camurlu: { x: 3516.8, z: 4641.1, ad: 'Çamurlu köyü', r: 18 },
    molla: { x: -4276.5, z: 3385.6, ad: 'Mollaibrahim köyü', r: 18 },
    'molla-mirza': { x: -4279.1, z: 3384.1, yon: 1.05 },
  },

  gorevler: [
    {
      id: 'patnos-1', ad: 'Kantarın ağırlıkları', veren: 'mirza', ozet: 'Mirza\'nın ödünç verdiği üç ayar ağırlığını çarşıdan topla.', odul: 600,
      adimlar: [
        { tur: 'konus', kisi: 'mirza', konusma: 'agirlik', kisiler: { hamdi: 'firin-kisi', zuhre: 'bakkal-kisi', fikret: 'stat-kisi' } },
        { tur: 'yukle', yer: 'firin', yuk: { tur: 'agirlik', adet: 1, ad: '1 ağırlık' }, eylem: 'Ağırlığı al', yazi: 'Birinci ağırlık fırında', bitince: { soz: { kim: 'hamdi', yazi: 'Masanın kısa ayağının altındaydı. Al, ekmekler biraz yokuş aşağı pişsin.' } } },
        { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'agirlik', adet: 2, ad: '2 ağırlık' }, eylem: 'Ağırlığı al', yazi: 'İkinci ağırlık bakkalda', bitince: { soz: { kim: 'zuhre', yazi: 'Turşunun üstüne taş arıyordum, bu daha ağırdı. Kokarsa ondandır.' } } },
        { tur: 'yukle', yer: 'stat', yuk: { tur: 'agirlik', adet: 3, ad: '3 ağırlık' }, eylem: 'Ağırlığı al', yazi: 'Üçüncü ağırlık statta', bitince: { soz: { kim: 'fikret', yazi: 'Kale direğini bu tutuyordu. Bu akşam kale uçarsa golü sana yazarım.' } } },
        { tur: 'bosalt', yer: 'kantar', eylem: 'Ağırlıkları indir', yazi: 'Ağırlıkları kantara götür', bitince: { soz: { kim: 'mirza', yazi: 'Biri turşu kokuyor.' } } },
        { tur: 'islem', yer: 'kantar-ayar', kip: 'yaya', eylem: 'Ağırlıkları kantara diz', surerken: 'Mirza ayarlıyor, nefesini tut', sn: 6 },
        { tur: 'bekle', sn: 5, yer: 'kantar-ayar', kip: 'yaya', r: 6, yazi: 'İlk tartı sensin. Kantarda dur, kıpırdama' },
        { tur: 'konus', kisi: 'mirza', konusma: 'ayar' },
      ],
    },
    {
      id: 'patnos-2', ad: 'Pazar sabahı', veren: 'mirza', ozet: 'Çamurlu\'dan Delal Abla\'yı ve sekiz güğüm sütü pazara yetiştir.', odul: 1100, sart: { bitti: ['patnos-1'] },
      arac: ['kamyonet', 'panelvan'], aracYazi: 'Mirza\'nın kamyonetine geç',
      adimlar: [
        { tur: 'konus', kisi: 'mirza', konusma: 'sut' },
        { tur: 'konus', kisi: 'delal', konusma: 'sut-al', yazi: 'Çamurlu\'ya git, Delal Abla\'yı bul' },
        { tur: 'yukle', yer: 'camurlu', yuk: { tur: 'süt', adet: 8, ad: '8 güğüm süt' }, eylem: 'Güğümleri yükle', yazi: 'Güğümleri kamyonete yükle', depo: true, bitince: { soz: { kim: 'delal', yazi: 'Depoya da mazot koydum, yolda kalırsak süt bizi beklemez.' } } },
        {
          tur: 'yolcu', kisi: 'delal', yer: 'pazar', inis: 'pazar-delal', memnuniyet: true, sure: 'oto', bolluk: 1.1, yazi: 'Sütü sarsmadan pazara yetiştir', kisiler: { mirza: 'pazar-mirza' },
          sohbet: [
            { kim: 'delal', yazi: 'Bu yolu gelin gelirken eşekle geçtim. Eşek benden çok konuşuyordu.', bayrakVarsa: { patnosDelal: 'anlat' } },
            { kim: 'sen', yazi: 'Ne diyordu?', bayrakVarsa: { patnosDelal: 'anlat' } },
            { kim: 'delal', yazi: 'Hep aynı şeyi. Ama haklıydı, o zaman yol çok bozuktu.', bayrakVarsa: { patnosDelal: 'anlat' } },
            { kim: 'delal', yazi: 'Susuyorum.', bayrakVarsa: { patnosDelal: 'sus' } },
            { kim: 'delal', yazi: 'Hâlâ susuyorum. Fark ettin mi?', bayrakVarsa: { patnosDelal: 'sus' } },
            { kim: 'sen', yazi: 'Ettim abla.', bayrakVarsa: { patnosDelal: 'sus' } },
            { kim: 'delal', yazi: 'Mirza bütün gün böyle mi yaşıyor? Yeter! Sana eşeği anlatayım.', bayrakVarsa: { patnosDelal: 'sus' } },
          ],
        },
        { tur: 'bosalt', yer: 'pazar', eylem: 'Güğümleri indir', yazi: 'Güğümleri pazarda indir' },
        { tur: 'konus', kisi: 'delal', konusma: 'pazar-bitti' },
      ],
    },
    {
      id: 'patnos-3', ad: 'Üç kilo eksik', veren: 'mirza', ozet: 'Mirza\'nın on sekiz yıllık buğday borcunu Mollaibrahim\'e götür.', odul: 1500, imza: true, sart: { bitti: ['patnos-2'] },
      adimlar: [
        { tur: 'konus', kisi: 'mirza', konusma: 'uc-kilo' },
        { tur: 'yukle', yer: 'kantar', yuk: { tur: 'kese', adet: 1, ad: '3 kilo buğday' }, eylem: 'Üç kiloyu al', yazi: 'Tartılmış buğdayı arabaya al', bayrakVarsa: { patnosBorc: 'uc' } },
        { tur: 'yukle', yer: 'kantar', yuk: { tur: 'buğday', adet: 1, ad: '1 çuval buğday' }, eylem: 'Çuvalı yükle', yazi: 'Buğday çuvalını arabaya yükle', bayrakVarsa: { patnosBorc: 'cuval' } },
        {
          tur: 'yolcu', kisi: 'mirza', yer: 'molla', inis: 'molla-mirza', yazi: 'Mirza\'yı Mollaibrahim köyüne götür',
          sohbet: [
            { kim: 'mirza', yazi: 'Kantarı kilitledim. İlk defa.' },
            { kim: 'sen', yazi: 'Heyecanlı mısın?' },
            { kim: 'mirza', yazi: 'Hayır.' },
            { kim: 'mirza', yazi: 'Güneydeki dağ Süphan. Dört bin elli sekiz.' }, // Kaynak: araclar/ilce/patnos/KAYNAKLAR.md, "Süphan Dağı güneyde, 4058 m" (tr.wikipedia, Patnos)
            { kim: 'sen', yazi: 'Metre mi?' },
            { kim: 'mirza', yazi: 'Kilo değil herhâlde.' },
            { kim: 'mirza', yazi: 'Heyecanlıyım.' },
          ],
        },
        { tur: 'konus', kisi: 'sabri', konusma: 'sabri' },
        { tur: 'bosalt', yer: 'molla', eylem: 'Üç kiloyu ver', yazi: 'Buğdayı Sabri Amca\'ya ver', bayrakVarsa: { patnosBorc: 'uc' }, bitince: { soz: { kim: 'sabri', yazi: 'Üç kilo, tamı tamına! Hanım ekmek yapmıştı, bir tane de size. Yolda yersiniz.' } } },
        { tur: 'bosalt', yer: 'molla', eylem: 'Çuvalı indir', yazi: 'Çuvalı Sabri Amca\'ya indir', bayrakVarsa: { patnosBorc: 'cuval' }, bitince: { soz: { kim: 'sabri', yazi: 'Üç kilo dediniz, elli kilo geldi! Kırk yedi kilo da ben borçlandım şimdi.' } } },
        {
          tur: 'yolcu', kisi: 'mirza', yer: 'kantar', inis: 'kantar-kisi', depo: true, yazi: 'Mirza\'yı kantarına geri götür',
          sohbet: [
            { kim: 'sen', yazi: 'Sabri Amca depoyu da doldurmuş.' },
            { kim: 'mirza', yazi: 'Ekmeğin yarısı yok.', bayrakVarsa: { patnosBorc: 'uc' } },
            { kim: 'sen', yazi: 'Ben yedim Mirza.', bayrakVarsa: { patnosBorc: 'uc' } },
            { kim: 'mirza', yazi: 'Biliyorum. Yazmadım.', bayrakVarsa: { patnosBorc: 'uc' } },
            { kim: 'mirza', yazi: 'Kırk yedi kilo. Bu gece o uyuyamayacak.', bayrakVarsa: { patnosBorc: 'cuval' } },
            { kim: 'sen', yazi: 'Onu da mı biz taşıyacağız?', bayrakVarsa: { patnosBorc: 'cuval' } },
            { kim: 'mirza', yazi: 'On sekiz yıl sonra ararım seni.', bayrakVarsa: { patnosBorc: 'cuval' } },
          ],
        },
        { tur: 'konus', kisi: 'mirza', konusma: 'imza' },
      ],
    },
  ],

  konusmalar: {
    agirlik: [
      { kim: 'mirza', yazi: 'Kantar şaştı. Üç gün fark etmedim.' },
      { kim: 'sen', yazi: 'Çok mu şaştı?' },
      { kim: 'mirza', yazi: 'Beş kilo. Ayar ağırlığı lazım, üç tane. Üçünü de ödünç verdim.' },
      { kim: 'sen', yazi: 'Demek beş kilo dayımın lafı değilmiş. Kime verdin?', bayrakVarsa: { patnosTarti: true } },
      { kim: 'sen', yazi: 'Kime?', bayrakVarsa: { patnosTarti: false } },
      { kim: 'mirza', yazi: 'Fırıncıya, bakkala, stadın bekçisine.' },
      { kim: 'sen', yazi: 'Fırıncı ağırlıkla ne yapıyor?' },
      { kim: 'mirza', yazi: 'Sormadım. Alırken bak.' },
    ],
    ayar: [
      { kim: 'mirza', yazi: 'Sen tamam. Dört gram fazla var.' },
      { kim: 'sen', yazi: 'Nerede?' },
      { kim: 'mirza', yazi: 'Sol cebinde sakız.' },
      { kim: 'sen', yazi: 'Kantar düzelmiş, belli.' },
      { kim: 'mirza', yazi: 'Düzeldi. Ama üç gün herkesten beş kilo eksik yazdım. Ne yapayım?' },
      { sec: [{ yazi: 'Git söyle, farkı öde.', bayrak: { patnosKantar: 'soyle' }, git: 'a' }, { yazi: 'Düzeldi ya, boş ver gitsin.', bayrak: { patnosKantar: 'bosver' }, git: 'b' }] },
      { etiket: 'a', kim: 'mirza', yazi: 'On bir kişi. Liste cebimde. Sen gelmeden yazmıştım.', git: 'son' },
      { etiket: 'b', kim: 'mirza', yazi: 'Peki. Boş verdim.' },
      { kim: 'mirza', yazi: 'Olmadı. Gidip söylüyorum.' },
    ],
    sut: [
      { kim: 'mirza', yazi: 'Pazar kuruldu. Süt yok.' },
      { kim: 'sen', yazi: 'Süt nerede?' },
      { kim: 'mirza', yazi: 'Çamurlu\'da, Delal Abla\'da. Sekiz güğüm. Kamyoneti al, sarsma.' },
      { kim: 'sen', yazi: 'Bu kadar mı?' },
      { kim: 'mirza', yazi: 'Delal Abla biraz konuşur.' },
      { kim: 'sen', yazi: 'Ne kadar biraz?' },
      { kim: 'mirza', yazi: 'Benim bir yılda konuştuğumu, kapıyı açarken konuşur.' },
    ],
    'sut-al': [
      { kim: 'delal', yazi: 'Geldin, hoş geldin! Mirza yolladı, değil mi? "Süt" dedi, sustu. Bilirim onu!' },
      { kim: 'sen', yazi: 'Aşağı yukarı öyle oldu.' },
      { kim: 'delal', yazi: 'Sekiz güğüm, bu sabah sağdım. Ben de geliyorum, süt yalnız yolculuk sevmez.' },
      { sec: [{ yazi: 'Gel abla, yolda anlatırsın.', bayrak: { patnosDelal: 'anlat' }, git: 'a' }, { yazi: 'Gel abla, ama sessiz gidelim.', bayrak: { patnosDelal: 'sus' }, git: 'b' }] },
      { etiket: 'a', kim: 'delal', yazi: 'Anlatırım tabii! Kırk yıl var, yol yedi kilometre. Hızlı anlatırım.', git: 'son' },
      { etiket: 'b', kim: 'delal', yazi: 'Olur, ağzımı açmam. Bak, kapattım. Kapalı şu an.' },
    ],
    'pazar-bitti': [
      { kim: 'delal', yazi: 'Sekiz güğüm, bir damla eksik yok! Süt yolda uyumuş, uyanmamış!', bayrakVarsa: { 'patnos-2-memnun': true } },
      { kim: 'delal', yazi: 'Süt koyduk, tereyağı indirdik! Olsun, tereyağı daha pahalı.', bayrakVarsa: { 'patnos-2-memnun': false } },
      { kim: 'mirza', yazi: 'Tarttım. Tam.' },
      { kim: 'delal', yazi: 'Bu dün kapıma geldi, "beş kilo hakkın var" dedi. Dört kelime! Komşuları çağırdım.', bayrakVarsa: { patnosKantar: 'soyle' } },
      { kim: 'delal', yazi: 'Dün kapıma geldi: "Boş ver dediler, veremedim. Beş kilo hakkın var." Nutuk attı resmen!', bayrakVarsa: { patnosKantar: 'bosver' } },
      { kim: 'mirza', yazi: 'Bitti mi?' },
      { kim: 'delal', yazi: 'Daha başlamadım ki! Al yeğenim, bu yol paran. Bir bardak da süt iç, benden.' },
    ],
    'uc-kilo': [
      { kim: 'mirza', yazi: 'Dayının defterini aç. Patnos sayfası.' },
      { kim: 'sen', yazi: '"Mirza\'nın üç kilosu" yazıyor. Bu ne?' },
      { kim: 'mirza', yazi: 'On sekiz yıl önce Sabri Amca\'nın buğdayını üç kilo eksik tarttım.' },
      { kim: 'mirza', yazi: 'Rıza "ben götürürüm" dedi. İş çıktı, sonra diz çıktı.' },
      { sec: [{ yazi: 'Üç kiloysa üç kilo götürelim.', bayrak: { patnosBorc: 'uc' }, git: 'a' }, { yazi: 'On sekiz yıl geçmiş, bir çuval olsun.', bayrak: { patnosBorc: 'cuval' }, git: 'b' }] },
      { etiket: 'a', kim: 'mirza', yazi: 'Üç kilo. Ne eksik ne fazla. Ben de geliyorum.', git: 'son' },
      { etiket: 'b', kim: 'mirza', yazi: 'Fazlası da yanlış tartı. Ama on sekiz yılın kirası var. Peki. Ben de geliyorum.' },
    ],
    sabri: [
      { kim: 'sabri', yazi: 'Kantarcı Mirza! Seni kantarın dışında ilk defa görüyorum. Bacakların varmış.' },
      { kim: 'mirza', yazi: 'On sekiz yıl önce buğdayını üç kilo eksik tarttım.' },
      { kim: 'sabri', yazi: 'Hangi buğdayı? Ben dün ne yediğimi unuttum.' },
      { kim: 'mirza', yazi: 'Salı günüydü. Yağmur vardı.' },
      { kim: 'sen', yazi: 'Hakkını getirdik Sabri Amca. Arabada.' },
      { kim: 'sabri', yazi: 'Yahu Mirza, üç kilo buğday için on sekiz yıl uykusuz mu kaldın sen?' },
      { kim: 'mirza', yazi: 'Öğlenleri uyudum.' },
    ],
    imza: [
      { kim: 'mirza', yazi: 'Ver defteri. İmza buraya.' },
      { kim: 'sen', yazi: 'Rahatladın mı?' },
      { kim: 'mirza', yazi: 'Kantar sıfırda. Güzel rakam.' },
      { kim: 'mirza', yazi: 'Bir söz daha var üstünde. Rıza "Seneye yine" demişti.' },
      { kim: 'sen', yazi: 'Ne zaman?' },
      { kim: 'mirza', yazi: 'Yirmi sene önce. Hâlâ kantarda duruyor.' },
    ],
  },

  // ---- önsöz: Araba kaç kilo? (kantar) · Hamur kabarıyor (süreli) · Torun arayacak (Karatoklu, süreli). Kantar girişte beş kilo eksik tartar, patnos-1 nedenini söyler ----
  onsoz: {
    kisiler: {
      mirza: { ad: 'Mirza', is: 'Kantarcı', govde: 3, boya: ['#4b5563', '#2f3238', null], renk: '#b9c86a', yer: { x: -56, z: -93.3, yon: -0.79 } }, // arabanın yanı
      hamdi: { ad: 'Fırıncı Hamdi', is: 'Fırıncı', govde: 2, boya: ['#e4ddcf', '#4a4f5c', null], renk: '#e8b27a', yer: { x: 266.8, z: -314.1, yon: -1.57 } },
      makbule: { ad: 'Makbule Teyze', is: 'Torununun telefonunu bekliyor', govde: 6, boya: ['#5b4a72', '#3a3640', '#ece4ee'], renk: '#cbb0e6', yer: { x: 849.7, z: -4022.7, yon: 0.26 } },
    },
    yerler: {
      'kantar-yan': { x: 461.7, z: 92.2, yon: -1.57, ad: 'Kantar' },
      kalan: { x: 260.8, z: -311.3, ad: 'Yolda kalan araba', r: 16 },
      'hamdi-araba': HAMDI_ARABA,
      telefoncu: { x: 138.9, z: 3.2, ad: 'Telefoncu', r: 14 },
      karatoklu: { x: 850.5, z: -4019.8, ad: 'Karatoklu köyü', r: 18 },
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Araba kaç kilo?', veren: 'mirza', ozet: 'Arabayı Mirza\'dan teslim al, onu kantarına bırak. Arabayı tartmadan salmaz.', odul: 120,
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'mirza', konusma: 'tanis', yazi: 'Arabanın yanındaki Mirza ile konuş' },
          {
            tur: 'yolcu', kisi: 'mirza', yer: 'kantar', inis: 'kantar-kisi', yazi: 'Mirza\'yı kantarına bırak',
            sohbet: [
              { kim: 'mirza', yazi: 'Yolda anlatırım dedim. Düşündüm, anlatacak bir şey yok.' },
              { kim: 'sen', yazi: 'Bir şey söyle bari, yol geçsin.' },
              { kim: 'mirza', yazi: 'Kemerini tak.' },
            ],
            bitince: { soz: { kim: 'mirza', yazi: 'Kıpırdama. Tartıyorum.' } },
          },
          { tur: 'bekle', yer: 'kantar', sn: 6, yazi: 'Mirza arabayı tartıyor, kıpırdama', bitince: { soz: { kim: 'mirza', yazi: 'Bin iki yüz otuz beş. Şimdi sen in.' } } },
          { tur: 'bekle', yer: 'kantar-yan', kip: 'yaya', r: 7, sn: 5, yazi: 'Kantarın yanında bekle', bitince: { soz: { kim: 'mirza', yazi: 'Bin yüz altmış. Demek sen yetmiş beşsin.' } } },
          { tur: 'konus', kisi: 'mirza', konusma: 'tarti' },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Hamur kabarıyor', veren: 'dayi', ozet: 'Fırıncı Hamdi mayalı hamurla yolda kaldı. Hamur taşmadan ikisini fırına yetiştir.', odul: 200,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Fırıncı Hamdi bunu yazdı.' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: HAMDI_ARABA, esya: [{ tur: 'tekne', x: 266.3, z: -316, yon: 1.2 }], kisiler: { mirza: 'kantar-kisi' } },
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Fırıncı Hamdi\'ye git' },
          { tur: 'konus', kisi: 'hamdi', konusma: 'hamur' },
          { tur: 'yukle', yer: 'kalan', yuk: { tur: 'koli', adet: 1, ad: 'hamur teknesi' }, eylem: 'Hamur teknesini yükle', sn: 3, yazi: 'Hamur teknesini arabaya yükle' },
          {
            tur: 'yolcu', kisi: 'hamdi', yer: 'firin', inis: 'firin-kisi', esya: null, sure: 'oto', bolluk: 1.1, yazi: 'Hamur taşmadan fırına yetiş',
            sohbet: [
              { kim: 'sen', yazi: 'Arkadan bir ses geldi. Hamur mu o?' },
              { kim: 'hamdi', yazi: 'Kapağı itiyor. Bakma! Baktıkça kabarıyor.' },
              { kim: 'sen', yazi: 'Bakmıyorum. O bana bakıyor.' },
            ],
          },
          { tur: 'bosalt', yer: 'firin', eylem: 'Hamur teknesini indir', sn: 3, yazi: 'Hamur teknesini fırına indir' },
          { tur: 'konus', kisi: 'hamdi', konusma: 'borc' },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Torun arayacak', veren: 'dayi', ozet: 'Makbule Teyze\'nin telefonu tamirden çıktı. Torunu aramadan Karatoklu\'ya yetiştir.', odul: 450,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda bıraktığın borç ödendi: +200 ₺' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'torun', bozukAraba: HAMDI_ARABA, kisiler: { mirza: 'kantar-kisi' } },
          { tur: 'yukle', yer: 'telefoncu', yuk: { tur: 'koli', adet: 1, ad: 'telefon' }, eylem: 'Telefonu al', sn: 2, yazi: 'Telefoncudan tamir edilen telefonu al' },
          { tur: 'git', yer: 'karatoklu', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'Telefon çalmadan yetiş: Karatoklu köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Makbule Teyze\'nin telefonu yan koltukta. Çalacak diye nefesimi tutuyorum.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'makbule', konusma: 'torun-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'mirza', yazi: 'Rıza\'nın yeğeni. Erken de değil, geç de. Tam geldin.' },
        { kim: 'mirza', yazi: 'Dayın dizinden ameliyat oldu. Araba artık sende.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim', patnosMirza: true }, git: 'soz' }, { yazi: 'Dayım nasıl, iyi mi?', bayrak: { arabaSozu: 'dayim', patnosMirza: true }, git: 'dayi' }] },
        { etiket: 'soz', kim: 'mirza', yazi: 'Söz verdin. Tarttım. Ağır.', git: 'defter' },
        { etiket: 'dayi', kim: 'mirza', yazi: 'İyi. Dizini sormuyor, arabayı soruyor.' },
        { etiket: 'defter', kim: 'sen', yazi: 'Torpidoda bir defter var.' },
        { kim: 'mirza', yazi: 'Dayının. Kırk yıl kime ne söz verdiyse orada.' },
        { kim: 'mirza', yazi: 'Anahtar bu. Beni kantara bırak, gerisini yolda anlatırım.' },
      ],
      tarti: [
        { kim: 'mirza', yazi: 'Araba Rıza\'dayken bin yüz altmış beşti.', bayrak: { patnosTarti: true } },
        { kim: 'sen', yazi: 'Beş kilo nereye gitmiş?' },
        { kim: 'mirza', yazi: 'Rıza indi. Lafı da indi.' },
        { kim: 'sen', yazi: 'Laf beş kilo gelir mi?' },
        { kim: 'mirza', yazi: 'Rıza\'nınki gelir. Defter torpidoda, kaybetme.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Anahtar eline geçti mi?' },
        { kim: 'sen', yazi: 'Geçti dayı. Mirza toplam yirmi kelime konuştu.', bayrakVarsa: { patnosMirza: true } },
        { kim: 'dayi', yazi: 'Yirmi mi? Seni çok sevmiş.', bayrakVarsa: { patnosMirza: true } },
        { kim: 'sen', yazi: 'Geçti dayı. Sesin iyi geliyor.', bayrakVarsa: { patnosMirza: false } },
        { kim: 'dayi', yazi: 'Dinle, Fırıncı Hamdi aradı. Arabası yolda bozulmuş, arkada bir tekne hamur var.' },
        { kim: 'sen', yazi: 'Hamur bekler dayı.' },
        { kim: 'dayi', yazi: 'Beklemez, mayalı o. Durduğu yerde büyür. Arabayı ele geçirmeden yetiş.' },
      ],
      hamur: [
        { kim: 'hamdi', yazi: 'Kapağı bir kere açtım, hamur bana baktı kardeşim! Bir saate direksiyona geçer.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Arkada yerim var.' },
        { kim: 'hamdi', yazi: 'Rıza Dayı mı? Tamam, kurtulduk. Tekneyi yükle, ben de yanına bineyim.' },
      ],
      borc: [
        { kim: 'hamdi', yazi: 'Yetiştik! Beş dakika daha geçse arabanı yerdi. Söyle bakalım, borcum ne?' },
        { sec: [{ yazi: 'İki yüz lira yeter ustam.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Yol arkadaşlığı bu, para istemez.', bayrak: { hocaYoldas: true, patnosHamdi: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'hamdi', yazi: 'Al, helal olsun. İlk çıkan ekmek de benden, onu hesaba katma.', git: 'son' },
        { etiket: 'yoldas', kim: 'hamdi', yazi: 'Olmaz öyle. Fırında veresiye defterim var. İlk defa ben yazılıyorum.' },
      ],
      torun: [
        { kim: 'dayi', yazi: 'Hamdi aradı, ilk ekmek çıkmış. Sana ayırmış, sonra dayanamayıp onu da yemiş.', bayrakVarsa: { onsoz2Burada: true } },
        { kim: 'dayi', yazi: 'Yolda kalan yoluna gitmiş, eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: false } },
        { kim: 'dayi', yazi: 'Bir iş daha var, bu acele. Makbule Teyze\'nin telefonu tamirden çıktı.' },
        { kim: 'sen', yazi: 'Telefonun acelesi ne?' },
        { kim: 'dayi', yazi: 'Torunu asker, haftada bir arar. Bugün o gün. Çalmadan eline değsin.' },
        { kim: 'sen', yazi: 'Nerede oturuyor?' },
        { kim: 'dayi', yazi: 'Karatoklu\'da, kuzeyde. Telefoncuya söyledim, hazır. Oyalanma yeter.' },
      ],
      'torun-teslim': [
        { kim: 'makbule', yazi: 'Bu Rıza\'nın arabası! Dur, çalıyor! Ver, ver! Alo? Yok, yanlış numaraymış.' },
        { kim: 'sen', yazi: 'Ben yeğeniyim teyze. Torunun daha aramadı.' },
        { kim: 'makbule', yazi: 'Arar. Her hafta arar, "aç mısın?" diye ben ona sorarım.' },
        { kim: 'sen', yazi: 'Dayım selam söyledi.' },
        { kim: 'makbule', yazi: 'Rıza bana "torununun sesini susturmam" dedi. Bu telefonu üç kere tamire götürdü.' },
        { kim: 'makbule', yazi: 'Fırıncı Hamdi komşuyu aradı, sana borcu varmış. Al şu iki yüz lirayı.', bayrakVarsa: { hocaYoldas: true, patnosHamdi: true } },
        { kim: 'makbule', yazi: 'Yolda para almadığın biri varmış, komşuyu aradı. Al şu iki yüz lirayı.', bayrakVarsa: { hocaYoldas: true, patnosHamdi: false } },
        { kim: 'sen', yazi: 'Bir daha susarsa ben götürürüm teyze.' },
        { kim: 'makbule', yazi: 'Bak, çalıyor! Bu sefer o! Spas evlat. Sen git, bu uzun sürer.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Makbule görüntülü aradı. Torunuyla konuşmuş, bana da "yaşlanmışsın" dedi.' },
        { kim: 'sen', yazi: 'Dayı, defterde sekiz ilçe, sekiz söz daha var.' },
        { kim: 'dayi', yazi: 'Var ya. Her ilçede birine söz verdim, dizim hiçbirine yetişmedi.' },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın, duydum. Defter de o arabanın içinde.', bayrakVarsa: { arabaSozu: 'bakarim' } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun. Mirza söyledi, üç kelime harcadı.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun, duydum. Sözleri de öyle sor, gönülden.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Nereden başlayayım?' },
        { kim: 'dayi', yazi: 'Kim yakınsa ondan. Sözü tutunca defteri imzalat. Acelesi yok, bunca yıl beklediler.' },
      ],
    },
  },
};
