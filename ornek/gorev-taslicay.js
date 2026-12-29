// Taşlıçay'ın görevleri (telefondaki Görevler sekmesi): Kuş sayımı · Kıyı temizliği · Postacının çantası · Kaleye perde.
// Biçim: hikaye-motor.js'in başı, "İLÇE GÖREVLERİ". Denetim: node araclar/hikaye-denetle.mjs taslicay. Kişiler uydurma, yerler gerçek.
// Kuşların türü yazılmaz (doğrulanmadı); göl durakları kıyıya 20–30 m'deki yol noktalarıdır (veri/taslicay/balikgolu.json ile ölçüldü).
export const GOREV = {
  ilce: 'taslicay',
  kisiler: {
    asya: { ad: 'Kuşçu Asya', is: 'Göldeki kuşları sayar', govde: 7, boya: ['#5a6b4a', '#3a3f36', null], renk: '#c2dc9a', yer: { x: 58, z: -42.9, yon: 2.36 } },
    zerda: { ad: 'Zerda', is: 'Nehri temiz tutar', govde: 7, boya: ['#2f7f86', '#2e343b', null], renk: '#8fe0dc', yer: { x: -427, z: 1027, yon: -0.4 } },
    'zerda-tel': { ad: 'Zerda', is: 'Nehri temiz tutar', renk: '#8fe0dc', telefon: true },
    kemal: { ad: 'Postacı Kemal', is: 'Postacı', govde: 4, boya: ['#c79a2e', '#2f3a52', null], renk: '#f4d06a', yer: { x: 58, z: -42.9, yon: 2.36 } },
    nihat: { ad: 'Bekçi Nihat', is: 'Stadın bekçisi', govde: 1, boya: ['#4a5560', '#2f3238', null], renk: '#b6c6d6', yer: { x: -330.4, z: -479.3, yon: 2.36 } },
    asiye: { ad: 'Asiye Nine', is: 'Torunu askerde', govde: 6, boya: ['#6b4a7a', '#3a3440', '#f0e8da'], renk: '#d8b4ec', yer: { x: 1039, z: -1377.1, yon: -1.57 } },
    kamber: { ad: 'Kamber Emmi', is: 'Fatura sevmez', govde: 1, boya: ['#7a5c40', '#38352f', null], renk: '#dcb890', yer: { x: 2454.8, z: -1683.9, yon: -2.09 } },
    ferit: { ad: 'Ferit Öğretmen', is: 'Sınıf öğretmeni', govde: 3, boya: ['#3f6a8c', '#2f3238', null], renk: '#9ccbf0', yer: { x: 862.8, z: 72.2, yon: 0.52 } },
    rustem: { ad: 'Sinemacı Rüstem', is: 'Çarşafla sinema kurar', govde: 2, boya: ['#7d2f3a', '#2c2d33', null], renk: '#f09aa6', yer: { x: 19, z: -88.8, yon: 2.36 } },
  },
  yerler: {
    'gol-1': { x: 16480.8, z: -11319.5, ad: 'Balık Gölü', r: 15 },
    'gol-1k': { x: 16479.3, z: -11322.1, yon: -2.9, ad: 'Gölün güney kıyısı' },
    'gol-2': { x: 16923, z: -11494.7, ad: 'Balık Gölü', r: 15 },
    'gol-2k': { x: 16923, z: -11494.7, yon: -2.6, ad: 'Gölün kıyısı', kenar: true },
    'gol-3': { x: 14319.5, z: -13596.4, ad: 'Balık Gölü, batı kıyısı', r: 15 },
    'gol-3k': { x: 14322.9, z: -13595.5, yon: 1.42, ad: 'Gölün batı kıyısı' },
    kiyi: { x: -430, z: 1043, ad: 'Murat kıyısı mesire alanı', r: 16 },
    konteyner: { x: 8.4, z: 127.5, ad: 'Hal', r: 13 },
    'konteyner-k': { x: 2.1, z: 125.8, yon: 1.31, ad: 'Geri dönüşüm kutusu' },
    'afis-1': { x: -58.8, z: -184, ad: 'Birinci afiş', r: 12 },
    'afis-2': { x: 150.1, z: 30.8, ad: 'İkinci afiş', r: 12 },
    'afis-3': { x: 8.4, z: 127.5, ad: 'Üçüncü afiş', r: 12 },
    rustemde: { x: 21.8, z: -91.6, ad: 'Rüstem\'in dükkânı', r: 13 },
    stat: { x: -327.6, z: -482.1, ad: 'İlçe stadı', r: 14 },
    'stat-r': { x: -332, z: -481.5, yon: 2.2, ad: 'Stat kapısı' },
  },
  gorevler: [
    {
      id: 'taslicay-is-1', ad: 'Kuş sayımı', veren: 'asya', ozet: 'Kuşçu Asya\'yı Balık Gölü\'ne götür. Üç durakta dürbünü tut, hapşırma.', odul: 1450,
      adimlar: [
        { tur: 'konus', kisi: 'asya', konusma: 'kus-yola' },
        {
          tur: 'yolcu', kisi: 'asya', yer: 'gol-1', inis: 'gol-1k', depo: true, yazi: 'Asya\'yı Balık Gölü\'ne götür',
          sohbet: [
            { kim: 'asya', yazi: 'Depoyu ben doldurttum. Kuşlar bekler de benzin beklemez.' },
            { ara: 20, kim: 'asya', yazi: 'Geçen yıl yüz on ikiye kadar saydım. Sonra bir köpek geldi.' },
            { kim: 'sen', yazi: 'Kuşlar uçtu mu?' },
            { kim: 'asya', yazi: 'Kuşlar durdu, ben uçtum.' },
            { ara: 40, kim: 'sen', yazi: 'Dayım koyun sayarken uyurdu.' },
            { kim: 'asya', yazi: 'Koyun durur da ondan. Kuş sayan uyuyamaz.' },
          ],
        },
        { tur: 'bekle', yer: 'gol-1k', kip: 'yaya', r: 7, sn: 8, yazi: 'Dürbünü tut, sessizce say', bitince: { soz: { kim: 'asya', yazi: 'Kırk yedi! Biri iki kere geçti, onu bir saydım.' } } },
        { tur: 'yolcu', kisi: 'asya', yer: 'gol-2', inis: 'gol-2k', yazi: 'İkinci durak: kıyı boyunca ilerle' },
        { tur: 'bekle', yer: 'gol-2k', kip: 'yaya', r: 7, sn: 8, yazi: 'Kıpırdama, sürü kıyıya geliyor', bitince: { soz: { kim: 'asya', yazi: 'Seksen üç! Hapşıracaktın, tuttun. Gördüm, deftere yazdım.' } } },
        {
          tur: 'yolcu', kisi: 'asya', yer: 'gol-3', inis: 'gol-3k', yazi: 'Son durak: gölün batı kıyısı',
          sohbet: [
            { kim: 'sen', yazi: 'Toplam kaç etti?' },
            { kim: 'asya', yazi: 'Yüz otuz. Bir de arabanın damında oturan var ama o yolcu.' },
          ],
        },
        { tur: 'bekle', yer: 'gol-3k', kip: 'yaya', r: 7, sn: 9, yazi: 'Son sayım: nefesini tut', bitince: { soz: { kim: 'asya', yazi: 'Bir, iki, üç... Hepsi uçtu! Neyse, üçü kesin.' } } },
        { tur: 'konus', kisi: 'asya', konusma: 'kus-son' },
      ],
    },
    {
      id: 'taslicay-is-2', ad: 'Kıyı temizliği', veren: 'zerda', ozet: 'Piknikçiler gitmiş, çöpleri kalmış. Zerda\'yla Murat kıyısını temizle.', odul: 480,
      adimlar: [
        { tur: 'konus', kisi: 'zerda', konusma: 'kiyi-bas', yazi: 'Murat kıyısında Zerda\'yı bul' },
        {
          tur: 'topla', ad: 'çöp', nesne: 'cop', eylem: 'Çöpü torbaya at', yazi: 'Kıyıdaki çöpleri topla',
          yerler: [
            { x: -436.7, z: 1061.7 }, { x: -454.1, z: 1060, soz: { kim: 'zerda', yazi: 'Terlik mi o? Tek mi? Hep tek olur zaten.' } },
            { x: -434.5, z: 1021.8 }, { x: -458.2, z: 999.2 }, { x: -435.7, z: 991.6, soz: { kim: 'zerda', yazi: 'Şişeyi ayrı koy, o yeniden şişe olacak.' } },
            { x: -418, z: 1008 }, { x: -394.9, z: 1021, soz: { kim: 'zerda', yazi: 'Mangal bile bırakmışlar. Yanında özür notu yok.' } }, { x: -382.4, z: 1009.7 },
          ],
          bitince: { soz: { kim: 'zerda', yazi: 'Bak, çimen yeşilmiş! Ben gri sanıyordum.' } },
        },
        { tur: 'yukle', yer: 'kiyi', yuk: { tur: 'cuval', adet: 6, ad: '6 çöp torbası' }, eylem: 'Torbaları arabaya koy', sn: 4 },
        { tur: 'git', yer: 'konteyner', dur: true, kip: 'arac', yazi: 'Torbaları halin yanındaki kutulara götür', sohbet: [{ kim: 'sen', yazi: 'Camları açtım. Dayımın arabası bile bu kokuya hapşırdı.' }] },
        { tur: 'bosalt', yer: 'konteyner', eylem: 'Torbaları indir', sn: 4 },
        { tur: 'islem', yer: 'konteyner-k', kip: 'yaya', eylem: 'Şişeleri ayrı kutuya at', surerken: 'Şişeler ayrılıyor', sn: 5 },
        { tur: 'telefon', kisi: 'zerda-tel', konusma: 'kiyi-son' },
      ],
    },
    {
      id: 'taslicay-is-3', ad: 'Postacının çantası', veren: 'kemal', ozet: 'Postacı Kemal\'in bisiklet zinciri koptu. Dört mektup sahibini bekliyor.', odul: 850,
      adimlar: [
        { tur: 'konus', kisi: 'kemal', konusma: 'posta-bas' },
        { tur: 'konus', kisi: 'nihat', konusma: 'posta-1', yazi: 'İlk mektup: stadın bekçisi Nihat' },
        { tur: 'konus', kisi: 'asiye', konusma: 'posta-2', yazi: 'İkinci mektup: Yassıkaya, Asiye Nine' },
        { tur: 'konus', kisi: 'kamber', konusma: 'posta-3', yazi: 'Üçüncü zarf: Yukarı Taşlıçay, Kamber Emmi' },
        { tur: 'konus', kisi: 'ferit', konusma: 'posta-4', yazi: 'Son mektup: okulda Ferit Öğretmen' },
        { tur: 'konus', kisi: 'kemal', konusma: 'posta-son', yazi: 'Çantayı Postacı Kemal\'e geri götür' },
      ],
    },
    {
      id: 'taslicay-is-4', ad: 'Kaleye perde', veren: 'rustem', ozet: 'Taşlıçay\'da sinema gecesi: perde bir çarşaf, yeri stadın kalesi.', odul: 540,
      adimlar: [
        { tur: 'konus', kisi: 'rustem', konusma: 'perde-bas' },
        {
          tur: 'gez', dur: true, yazi: 'Üç köşeye afiş as',
          yerler: [
            { yer: 'afis-1', soz: { kim: 'sen', yazi: 'Afişte "Yer: stadın kalesi" yazıyor. Kaleci görse forması ıslanır.' } },
            { yer: 'afis-2', soz: { kim: 'sen', yazi: '"Çekirdek serbest, filmin sonunu söylemek yasak." İyi kural.' } },
            { yer: 'afis-3', soz: { kim: 'sen', yazi: '"Minderini getir, komşuna da getir." Bunu dayım yazmış gibi.' } },
          ],
        },
        { tur: 'yukle', yer: 'rustemde', yuk: { tur: 'koli', adet: 3, ad: 'film makinesi ve çarşaf' }, eylem: 'Makineyi ve çarşafı yükle', sn: 4 },
        {
          tur: 'yolcu', kisi: 'rustem', yer: 'stat', inis: 'stat-r', yazi: 'Rüstem\'i ve makineyi stada götür',
          sohbet: [
            { kim: 'rustem', yazi: 'Çarşafı hanımdan izinsiz aldım. Film uzarsa eve gidemem.' },
            { kim: 'sen', yazi: 'Çiçekli mi?' },
            { kim: 'rustem', yazi: 'Kenarı çiçekli. Bütün filmler bahçede geçiyor gibi oluyor.' },
          ],
        },
        { tur: 'bosalt', yer: 'stat', eylem: 'Makineyi indir', sn: 4 },
        { tur: 'islem', yer: 'stat-r', kip: 'yaya', eylem: 'Çarşafın ucunu tut, ger', surerken: 'Çarşaf geriliyor', sn: 5, bitince: { soz: { kim: 'nihat', yazi: 'Biraz sola! Orası penaltı köşesi, oradan hep gol yeriz.' } } },
        { tur: 'islem', yer: 'stat-r', kip: 'yaya', eylem: 'Makineyi çalıştır', surerken: 'Makine ısınıyor', sn: 5, bitince: { soz: { kim: 'rustem', yazi: 'Döndü! Ama film ters takılmış, adam evden geri geri çıkıyor.' } } },
        { tur: 'konus', kisi: 'rustem', konusma: 'perde-son' },
      ],
    },
  ],
  konusmalar: {
    // ---- Kuş sayımı ----
    'kus-yola': [
      { kim: 'asya', yazi: 'Merhaba! Balık Gölü\'nde kuş sayacağım. Dürbün var, defter var, araba yok.' },
      { kim: 'sen', yazi: 'Kaç kuş sayacaksın?' },
      { kim: 'asya', yazi: 'Kaç tane varsa. Tek sorun, hiçbiri yerinde durmuyor.' },
      { kim: 'sen', yazi: 'Yol uzun, hemen çıkalım.' },
      { kim: 'asya', yazi: 'Bir şartım var: kıyıda korna yok, kahkaha yok, hapşırık hiç yok.' },
    ],
    'kus-son': [
      { kim: 'asya', yazi: 'Yüz otuz üç kuş, sıfır hapşırık. Bu defterin en temiz sayfası.' },
      { kim: 'sen', yazi: 'Uçup gidenler ne olacak?' },
      { kim: 'asya', yazi: 'Kenara yazdım: "Çok vardı, acele işleri çıktı."' },
      { sec: [{ yazi: 'Seneye de getiririm.', git: 'a' }, { yazi: 'Bana da bir kuş ayır.', git: 'b' }] },
      { etiket: 'a', kim: 'asya', yazi: 'Söz mü? Seni de deftere yazıyorum: "Bir şoför, yerinde duruyor."', git: 'yol' },
      { etiket: 'b', kim: 'asya', yazi: 'Ayıramam, hepsi kendi işinin sahibi. Ama şu tüyü al, torpidona koy.' },
      { etiket: 'yol', kim: 'asya', yazi: 'Yol paran burada. Ben çadırda kalıyorum, gün doğunca baştan sayacağım.' },
    ],
    // ---- Kıyı temizliği ----
    'kiyi-bas': [
      { kim: 'zerda', yazi: 'Hoş geldin. Pikniğe gelen çok, çöpünü götüren az. Bak şu kıyıya.' },
      { kim: 'sen', yazi: 'Ne yapıyoruz?' },
      { kim: 'zerda', yazi: 'Sen topluyorsun, ben torbayı tutuyorum. Dün yalnızdım, ikisini de ben yaptım, belim küstü.' },
      { kim: 'sen', yazi: 'Bitince torbaları da götürürüm.' },
      { kim: 'zerda', yazi: 'Nehir konuşabilse sana "sağ ol" derdi. Ya da "ayakkabını çıkar" derdi.' },
    ],
    'kiyi-son': [
      { kim: 'zerda-tel', yazi: 'Alo! Demin bir aile geldi, kıyıya bakıp utandı. Çöpünü yanında götürdü!' },
      { kim: 'sen', yazi: 'Demek temiz yer kirletilmiyormuş.' },
      { kim: 'zerda-tel', yazi: 'Mahalleli aramızda para topladık, yolladım. Tek terliği de duvara astım.' },
      { kim: 'sen', yazi: 'Sahibi gelir mi?' },
      { kim: 'zerda-tel', yazi: 'Gelir. Öbür teki ayağında dolaşıyordur.' },
    ],
    // ---- Postacının çantası ----
    'posta-bas': [
      { kim: 'kemal', yazi: 'Kardeşim, bisikletin zinciri koptu. Çantada dört zarf var, dördü de bekleniyor.' },
      { kim: 'sen', yazi: 'Ver çantayı, dağıtırım.' },
      { kim: 'kemal', yazi: 'Zarfı uzatıp kaçma ama. Bizim işin yarısı mektup, yarısı "nasılsın".' },
      { kim: 'sen', yazi: 'En zoru hangisi?' },
      { kim: 'kemal', yazi: 'Kamber Emmi. Fatura görünce adını değiştirir.' },
    ],
    'posta-1': [
      { kim: 'nihat', yazi: 'Mektup mu? Kimden gelmiş?' },
      { kim: 'sen', yazi: 'Senden. Gönderen de sensin, alan da.' },
      { kim: 'nihat', yazi: 'Kendime yazıyorum. Yoksa maç olmayınca buraya kimse uğramıyor.' },
      { kim: 'sen', yazi: 'Ne yazmıştın?' },
      { kim: 'nihat', yazi: '"Nasılsın Nihat?" İyiyim, sağ ol. Kemal\'e söyle, cevabı yarın postaya veriyorum.' },
    ],
    'posta-2': [
      { kim: 'asiye', yazi: 'Torunum askerden yazmış! Gözlüğüm evde kaldı, sen oku evladım.' },
      { kim: 'sen', yazi: '"Nineciğim, burada yemekler çok güzel."' },
      { kim: 'asiye', yazi: 'Yalan. Üzülmeyeyim diye yazmış. Devam et.' },
      { kim: 'sen', yazi: '"Ama senin keten gibisi yok."' },
      { kim: 'asiye', yazi: 'İşte bu doğru! Dur, sana da kete vereyim. Mektup okuyan acıkır.' },
    ],
    'posta-3': [
      { kim: 'sen', yazi: 'Kamber Emmi, elektrik faturan geldi.' },
      { kim: 'kamber', yazi: 'Kamber ben değilim.' },
      { kim: 'sen', yazi: 'Kapıda Kamber yazıyor.' },
      { kim: 'kamber', yazi: 'O köpeğin adı.' },
      { kim: 'sen', yazi: 'Elektriği de köpek mi yaktı?' },
      { kim: 'kamber', yazi: 'Bütün gece televizyona bakıyor. Ver şunu, konuşacağım onunla.' },
    ],
    'posta-4': [
      { kim: 'ferit', yazi: 'İzmir\'den mi? Mektup arkadaşı sınıfımız! Bizimkiler bir aydır zil yerine seni bekliyor.' },
      { kim: 'sen', yazi: 'Ne yazmışlar?' },
      { kim: 'ferit', yazi: '"Sizde kar kaç santim?" Geçen sefer "cetvel yetmedi" yazmıştık, inanmamışlar.' },
      { kim: 'sen', yazi: 'Bu sefer ne yazacaksınız?' },
      { kim: 'ferit', yazi: 'Zarfa kar koymak istiyorlar. Yolda ne olacağını yarın derste anlatacağım.' },
    ],
    'posta-son': [
      { kim: 'kemal', yazi: 'Çanta boş dönmüş! Kamber Emmi bile aldı mı?' },
      { kim: 'sen', yazi: 'Köpeğinin adına aldı.' },
      { kim: 'kemal', yazi: 'Otuz yıldır aynı köpek. Bekçi Nihat nasıl?' },
      { kim: 'sen', yazi: 'İyiymiş. Kendine cevap yazıyor.' },
      { kim: 'kemal', yazi: 'Yarın ilk ona uğrarım. Çayımı da içerim, mektup bahane.' },
      { kim: 'sen', yazi: 'Asiye Nine de kete yolladı.' },
      { kim: 'kemal', yazi: 'Ver, ispat lazım olur. Al yol paranı, zinciri de taktım bu arada.' },
    ],
    // ---- Kaleye perde ----
    'perde-bas': [
      { kim: 'rustem', yazi: 'Kardeşim, bu akşam sinema var! Yalnız salon yok, perde yok, koltuk yok.' },
      { kim: 'sen', yazi: 'Peki ne var?' },
      { kim: 'rustem', yazi: 'Film var, makine var, bir de stadın kalesi var.' },
      { kim: 'sen', yazi: 'Kale ne işe yarayacak?' },
      { kim: 'rustem', yazi: 'Çarşafı ona gereceğiz! Önce şu afişleri as. Kimse gelmezse filmi kaleciye oynatırım.' },
    ],
    'perde-son': [
      { kim: 'nihat', yazi: 'Yüz kişi geldi! Maça bu kadar gelen olmadı.' },
      { kim: 'rustem', yazi: 'Filmin başını ters oynattım. "Sanat filmi bu" deyip alkışladılar.' },
      { kim: 'sen', yazi: 'Sonra düzelttin mi?' },
      { kim: 'rustem', yazi: 'Düzelttim. "Öbürü daha güzeldi" dediler.' },
      { kim: 'nihat', yazi: 'Rüzgâr esti, perde şişti. Gol sandım, düdüğü çaldım.' },
      { kim: 'rustem', yazi: 'Bütün film boyunca üç gol yedik. Al yol paranı, sana da ceza sahasından yer ayırdım.' },
    ],
  },
};
