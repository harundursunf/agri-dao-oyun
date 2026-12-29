// Tutak'ın görevleri (telefondaki Görevler sekmesi): Ustanın deneme turu · Görüntü geldi mi? · Kıyıya söğüt · Gezici kitaplık.
// Biçim: hikaye-motor.js'in başı, "İLÇE GÖREVLERİ". Denetim: node araclar/hikaye-denetle.mjs tutak. Kişiler uydurma, yerler gerçek.
export const GOREV = {
  ilce: 'tutak',
  kisiler: {
    zulkuf: { ad: 'Zülküf Usta', is: 'Motor ustası', govde: 4, boya: ['#3f5a7a', '#2c2f36', null], renk: '#9fc0ea', yer: { x: -9.9, z: 308.1, yon: 0 } },
    bedo: { ad: 'Antenci Bedo', is: 'Anten kurar, yayın düzeltir', govde: 5, boya: ['#7a6a2e', '#30343c', null], renk: '#eadb86', yer: { x: -20.5, z: -39.6, yon: 0 } },
    meliha: { ad: 'Meliha Hala', is: 'Dizinin son bölümünü bekliyor', renk: '#f2a6c4', telefon: true },
    seyhmus: { ad: 'Şeyhmus Amca', is: 'Fidancı', govde: 1, boya: ['#5a7a4a', '#3a382f', null], renk: '#b4e09a', yer: { x: -172.5, z: -142.7, yon: 2.62 } },
    aynur: { ad: 'Kütüphaneci Aynur', is: 'Gezici kitaplığın görevlisi', govde: 7, boya: ['#2f5f7f', '#33363d', null], renk: '#8fd0f2', yer: { x: -57.4, z: -92.8, yon: -0.52 } },
    vedat: { ad: 'Çoban Vedat', is: 'Aşağı Külecikli', govde: 3, boya: ['#7a5a3a', '#35352f', null], renk: '#e4c08a', yer: { x: -4994.6, z: -1146.9, yon: 1.57 } },
    telli: { ad: 'Telli Nine', is: 'Gültepeli', govde: 6, boya: ['#7f3f5a', '#3a3440', '#f2e6da'], renk: '#f4b0c0', yer: { x: -2840.4, z: 2196.3, yon: 1.57 } },
  },
  yerler: {
    tamirhane: { x: -9.9, z: 312.6, ad: 'Tamirhane', r: 13 },
    'tamirhane-k': { x: -12.4, z: 308.4, yon: 0.1, ad: 'Arabanın kapısı' },
    gobekli: { x: -1652.5, z: 791.1, ad: 'Göbekli kavşak', r: 20 },
    'viyaduk-tur': { x: -1005.6, z: -953.1, ad: 'Çevre yolu viyadüğü', r: 20 },
    'bedo-yol': { x: -20.5, z: -36.1, ad: 'Bedo\'nun dükkânı', r: 13 },
    tepe: { x: 104.9, z: -403.5, ad: 'Tepe parkı', r: 14 },
    'bedo-tepe': { x: 108, z: -399.9, yon: -1.4 },
    'tepe-k': { x: 105.9, z: -399.7, yon: -2.88, ad: 'Anten direği' },
    fidanlik: { x: -170, z: -147, ad: 'Fidanlık', r: 13 },
    'kopru-yol': { x: 58.2, z: 249.5, ad: 'Murat köprüsü', r: 14 }, // köprünün güney başı
    'kopru-s': { x: 64.2, z: 247.6, yon: -1.26, ad: 'Köprü başı' }, kiyi: { x: 80.5, z: 221.5, yon: 3.0, ad: 'Murat kıyısı' }, 'kiyi-su': { x: 91, z: 208.5, ad: 'Su kenarı' },
    kitaplik: { x: -59.9, z: -88.4, ad: 'Çarşı', r: 13 },
    kulecik: { x: -4991.6, z: -1146.9, ad: 'Aşağı Külecik köyü', r: 15 },
    'kulecik-a': { x: -4994.8, z: -1144.6, yon: 1.7 },
    'gultepe-yol': { x: -2837.4, z: 2196.3, ad: 'Gültepe köyü', r: 15 },
    'gultepe-a': { x: -2840.8, z: 2198.7, yon: 1.8 },
  },
  gorevler: [
    {
      id: 'tutak-is-1', ad: 'Ustanın deneme turu', veren: 'zulkuf', ozet: 'Bu arabadan "tık" diye bir ses geliyor. Sen sür, Zülküf Usta dinlesin.', odul: 560,
      arac: 'sportif', aracYazi: 'Tamirdeki arabaya geç',
      adimlar: [
        { tur: 'konus', kisi: 'zulkuf', konusma: 'tur-bas' },
        { tur: 'yolcu', kisi: 'zulkuf' },
        {
          tur: 'git', yer: 'gobekli', kip: 'arac', sure: 'oto', bolluk: 1.15, yazi: 'Göbekli kavşağa kadar çek',
          sohbet: [
            { kim: 'zulkuf', yazi: 'Şşş. Motor konuşuyor.' },
            { kim: 'sen', yazi: 'Ne diyor?' },
            { kim: 'zulkuf', yazi: '"Tık" diyor. Şimdilik bir şey anlamadım.' },
          ],
        },
        {
          tur: 'git', yer: 'viyaduk-tur', kip: 'arac', sure: 'oto', bolluk: 1.15, yazi: 'Viyadüğe geç, Usta dinliyor',
          sohbet: [
            { kim: 'sen', yazi: 'Radyoyu kapatayım mı?' },
            { kim: 'zulkuf', yazi: 'Radyosu yok. O da tıklıyor diye söktüm.' },
          ],
        },
        {
          tur: 'indir', kisi: 'zulkuf', yer: 'tamirhane', inis: 'zulkuf', sure: 'oto', bolluk: 1.15, yazi: 'Sahibi bekliyor, tamirhaneye dön',
          sohbet: [
            { kim: 'zulkuf', yazi: 'Dur! Buldum! Ses motordan değil, kapıdan geliyor!' },
            { kim: 'sen', yazi: 'Kapıda ne olabilir?' },
            { kim: 'zulkuf', yazi: 'Varınca sökeriz. Ben sökmeden anlamam.' },
          ],
        },
        { tur: 'islem', yer: 'tamirhane-k', kip: 'yaya', eylem: 'Kapının kaplamasını sök', surerken: 'Vidalar çıkıyor', sn: 5, bitince: { soz: { kim: 'zulkuf', yazi: 'Ceviz! Kapının içinden üç tane ceviz çıktı!' } } },
        { tur: 'konus', kisi: 'zulkuf', konusma: 'tur-son' },
      ],
    },
    {
      id: 'tutak-is-2', ad: 'Görüntü geldi mi?', veren: 'bedo', ozet: 'Dizinin son bölümü başlıyor, yayın yok. Bedo\'yla anteni çevir.', odul: 340,
      adimlar: [
        { tur: 'konus', kisi: 'bedo', konusma: 'anten-bas' },
        { tur: 'yukle', yer: 'bedo-yol', yuk: { tur: 'koli', adet: 2, ad: 'anten ve merdiven' }, eylem: 'Anteni yükle', sn: 3 },
        {
          tur: 'yolcu', kisi: 'bedo', yer: 'tepe', inis: 'bedo-tepe', yazi: 'Bedo\'yu Tepe parkına çıkar',
          sohbet: [
            { kim: 'bedo', yazi: 'Geçen sefer anteni çevirdim, Meliha Hala\'nın televizyonunda maç çıktı.' },
            { kim: 'sen', yazi: 'Kızdı mı?' },
            { kim: 'bedo', yazi: 'Yalnız hakeme. Şimdi koyu taraftar.' },
          ],
        },
        { tur: 'bosalt', yer: 'tepe', eylem: 'Anteni indir', sn: 3 },
        { tur: 'islem', yer: 'tepe-k', kip: 'yaya', eylem: 'Anteni sola çevir', surerken: 'Az daha... az daha...', sn: 5 },
        { tur: 'telefon', kisi: 'meliha', konusma: 'anten-tel1' },
        { tur: 'islem', yer: 'tepe-k', kip: 'yaya', eylem: 'Anteni sağa çevir', surerken: 'Yavaş, çok yavaş', sn: 6 },
        { tur: 'telefon', kisi: 'meliha', konusma: 'anten-tel2' },
        { tur: 'konus', kisi: 'bedo', konusma: 'anten-son' },
      ],
    },
    {
      id: 'tutak-is-3', ad: 'Kıyıya söğüt', veren: 'seyhmus', ozet: 'Şeyhmus Amca\'nın altı söğüt fidanı var. Köprünün yanına, Murat\'ın kıyısına sen dik.', odul: 420,
      adimlar: [
        { tur: 'konus', kisi: 'seyhmus', konusma: 'sogut-bas' },
        { tur: 'yukle', yer: 'fidanlik', yuk: { tur: 'koli', adet: 6, ad: '6 söğüt fidanı' }, eylem: 'Fidanları yükle', sn: 4 },
        {
          tur: 'yolcu', kisi: 'seyhmus', yer: 'kopru-yol', inis: 'kopru-s', yazi: 'Fidanları Murat köprüsüne götür',
          sohbet: [
            { kim: 'seyhmus', yazi: 'Söğüt suyu sever. Suya baka baka büyür, saçı ondan uzundur.' },
            { kim: 'sen', yazi: 'Kaç yılda gölge yapar?' },
            { kim: 'seyhmus', yazi: 'On yılda. Acelem yok, gölgesi bana değil zaten.' },
          ],
        },
        { tur: 'bosalt', yer: 'kopru-yol', eylem: 'Fidanları indir', sn: 4, kisiler: { seyhmus: 'kiyi' } },
        {
          tur: 'topla', ad: 'fidan', nesne: 'cukur', sonra: 'fidan', eylem: 'Fidanı dik', yazi: 'Altı fidanı işaretli yerlere dik',
          yerler: [
            { x: 74.5, z: 215.5, soz: { kim: 'seyhmus', yazi: 'Dik dursun. Asker gibi değil, söğüt gibi.' } }, { x: 82, z: 211.5 }, { x: 89.5, z: 215, soz: { kim: 'seyhmus', yazi: 'Toprağını bastır ama incitme.' } },
            { x: 97, z: 210.5 }, { x: 104.5, z: 214.5, soz: { kim: 'seyhmus', yazi: 'Bu biraz eğri. Olsun, eğri söğüt çok yaşar.' } }, { x: 112, z: 210 },
          ],
          bitince: { soz: { kim: 'seyhmus', yazi: 'Altısı da tamam! Şimdi birer yudum su, yoksa küserler.' } },
        },
        { tur: 'islem', yer: 'kiyi-su', kip: 'yaya', eylem: 'Kovayı doldur, can suyu ver', surerken: 'Fidanlar su içiyor', sn: 6 },
        { tur: 'konus', kisi: 'seyhmus', konusma: 'sogut-son' },
      ],
    },
    {
      id: 'tutak-is-4', ad: 'Gezici kitaplık', veren: 'aynur', ozet: 'İki yüz kitapla iki köye git. Bir çoban romanın sonunu merak ediyor.', odul: 1150,
      arac: 'panelvan', aracYazi: 'Kitaplığın panelvanına geç',
      adimlar: [
        { tur: 'konus', kisi: 'aynur', konusma: 'kitap-bas' },
        { tur: 'yukle', yer: 'kitaplik', yuk: { tur: 'koli', adet: 8, ad: '200 kitap' }, eylem: 'Kitap kolilerini yükle', sn: 5 },
        {
          tur: 'yolcu', kisi: 'aynur', yer: 'kulecik', inis: 'kulecik-a', yazi: 'İlk durak: Aşağı Külecik',
          sohbet: [
            { kim: 'aynur', yazi: 'Yolda kitaplar karışıyor. Geçen gün şiirin içinden yemek tarifi çıktı.' },
            { kim: 'sen', yazi: 'Nasıldı?' },
            { kim: 'aynur', yazi: 'Kafiyeli mercimek çorbası. İki kere okudum, acıktım.' },
          ],
        },
        { tur: 'konus', kisi: 'vedat', konusma: 'kitap-1' },
        {
          tur: 'yolcu', kisi: 'aynur', yer: 'gultepe-yol', inis: 'gultepe-a', yazi: 'İkinci durak: Gültepe',
          sohbet: [
            { kim: 'sen', yazi: 'Peki katil kimdi?' },
            { kim: 'aynur', yazi: 'Söylemem. Söylersem kimse ikinci kitabı beklemez.' },
            { ara: 45, kim: 'aynur', yazi: 'Çocukken köye kitap yılda bir gelirdi. Bir kitabı on iki kere okudum.' },
            { kim: 'sen', yazi: 'Hangisini?' },
            { kim: 'aynur', yazi: 'Telefon rehberini. Çok kalabalıktı, sonu da hep aynı bitiyordu.' },
          ],
        },
        { tur: 'bosalt', yer: 'gultepe-yol', eylem: 'Kitap kolilerini indir', sn: 5 },
        { tur: 'konus', kisi: 'telli', konusma: 'kitap-2' },
        { tur: 'konus', kisi: 'aynur', konusma: 'kitap-son' },
      ],
    },
  ],
  konusmalar: {
    // ---- Ustanın deneme turu ----
    'tur-bas': [
      { kim: 'zulkuf', yazi: 'Gel kardeşim. Şu arabanın motorunu üç kere söktüm, hâlâ "tık" diyor.' },
      { kim: 'sen', yazi: 'Ben ne yapacağım?' },
      { kim: 'zulkuf', yazi: 'Süreceksin, ben dinleyeceğim. Giderken mi tıklıyor, dönerken mi, anlayalım.' },
      { kim: 'sen', yazi: 'Sahibi ne zaman gelecek?' },
      { kim: 'zulkuf', yazi: 'Geldi bile, içeride çay içiyor. Üçüncü bardakta, elimizi çabuk tutalım.' },
    ],
    'tur-son': [
      { kim: 'zulkuf', yazi: 'Motoru boşuna üç kere sökmüşüm. Arabanın derdi cevizmiş.' },
      { kim: 'sen', yazi: 'Sahibine ne diyeceksin?' },
      { kim: 'zulkuf', yazi: '"Motor sapasağlam" diyeceğim. O kısmı doğru.' },
      { sec: [{ yazi: 'Cevizleri de sahibine ver.', git: 'a' }, { yazi: 'Bir tanesi benim.', git: 'b' }] },
      { etiket: 'a', kim: 'zulkuf', yazi: 'Doğru, emanettir. Üçünü de avucuna sayarım, faturaya da yazmam.', git: 'yol' },
      { etiket: 'b', kim: 'zulkuf', yazi: 'Al, en çok tıklayanı bu. İkisini de sahibine veririz.' },
      { etiket: 'yol', kim: 'zulkuf', yazi: 'Bu da deneme sürüşü paran. Senin araban tıklarsa önce kapısına bak.' },
    ],
    // ---- Görüntü geldi mi? ----
    'anten-bas': [
      { kim: 'bedo', yazi: 'Dizinin son bölümü başlıyor, yayın yok! Bütün mahalle bana küs.' },
      { kim: 'sen', yazi: 'Nereden düzeliyor?' },
      { kim: 'bedo', yazi: 'Tepe parkından. Ben direğe çıkacağım, sen anteni çevireceksin.' },
      { kim: 'sen', yazi: 'Düzeldiğini nasıl anlayacağız?' },
      { kim: 'bedo', yazi: 'Meliha Hala telefonla haber verecek. Telefonsuz da duyarız aslında.' },
    ],
    'anten-tel1': [
      { kim: 'meliha', yazi: 'Geldi! Geldi! Dur... gitti!' },
      { kim: 'sen', yazi: 'Ne gördün?' },
      { kim: 'meliha', yazi: 'Yarım adam gördüm. Öbür yarısı kimin evindeyse yollasın.' },
    ],
    'anten-tel2': [
      { kim: 'meliha', yazi: 'Geldi! Adam tamam, kız da geldi! "Evet" dedi!' },
      { kim: 'sen', yazi: 'Neye "evet" dedi?' },
      { kim: 'meliha', yazi: 'Evlenmeye! Üç yıldır bekliyorum. Hadi kapat, düğünü kaçırtma bana!' },
    ],
    'anten-son': [
      { kim: 'bedo', yazi: 'Bak aşağıya, bütün pencereler ışıdı. Duyuyor musun? Herkes aynı anda ağlıyor.' },
      { kim: 'sen', yazi: 'Bu iyi bir şey mi?' },
      { kim: 'bedo', yazi: 'En iyisi. Yayın gidince ağlamıyorlar, beni arıyorlar.' },
      { kim: 'sen', yazi: 'Rüzgâr yine çevirirse?' },
      { kim: 'bedo', yazi: 'Sıkı bağladım. Al yol paranı. Yarın maç var, telefonunu kapatma.' },
    ],
    // ---- Kıyıya söğüt ----
    'sogut-bas': [
      { kim: 'seyhmus', yazi: 'Kardeşim, şu söğütleri köprünün yanına dikeceğim. Ama eğilince kalkamıyorum.' },
      { kim: 'sen', yazi: 'Sen göster, ben dikerim.' },
      { kim: 'seyhmus', yazi: 'Dikerken birine ad ver. Adını duyan ağaç daha çabuk tutar.' },
      { kim: 'sen', yazi: 'Sen ne ad veriyorsun?' },
      { kim: 'seyhmus', yazi: 'Hep hanımın adını. Bizim bahçede on yedi Zeynep var.' },
    ],
    'sogut-son': [
      { kim: 'seyhmus', yazi: 'Oldu bu iş. On yıl sonra gel, altında otur.' },
      { sec: [{ yazi: 'Birine dayımın adını verdim: Rıza.', git: 'a' }, { yazi: 'Birine kendi adımı verdim.', git: 'b' }] },
      { etiket: 'a', kim: 'seyhmus', yazi: 'İyi etmişsin. O çok konuşur, kuşlar sever.', git: 'yol' },
      { etiket: 'b', kim: 'seyhmus', yazi: 'Güzel. Sulamaya gelmezsen dallarını sallar, seni şikâyet eder.' },
      { etiket: 'yol', kim: 'sen', yazi: 'On yıl sonra sen de gelir misin?' },
      { kim: 'seyhmus', yazi: 'Gelirim. Gelemezsem ortadaki benim, ona selam ver.' },
      { kim: 'seyhmus', yazi: 'Al yol paranı. Elin toprak oldu, çay da benden.' },
    ],
    // ---- Gezici kitaplık ----
    'kitap-bas': [
      { kim: 'aynur', yazi: 'Hoş geldin! Gezici kitaplığın şoförü düğüne gitti. Bugün direksiyon senin.' },
      { kim: 'sen', yazi: 'Kaç kitap var?' },
      { kim: 'aynur', yazi: 'İki yüz. Dönüşte iki yüz üç olur, herkes bir tane de kendinden koyuyor.' },
      { kim: 'sen', yazi: 'İlk durak neresi?' },
      { kim: 'aynur', yazi: 'Aşağı Külecik. Çoban Vedat polisiye aldı, koyunlar bile sonunu merak ediyor.' },
    ],
    'kitap-1': [
      { kim: 'vedat', yazi: 'Aynur Hoca! Kitabın sonu yok. Katil kim?' },
      { kim: 'aynur', yazi: 'Sonu nerede Vedat?' },
      { kim: 'vedat', yazi: 'Keçi yedi. Katili bir o biliyor.' },
      { kim: 'sen', yazi: 'Arabada aynısından yok mu?' },
      { kim: 'aynur', yazi: 'Var. Al Vedat, bunu ağaca çıkıp oku.' },
      { kim: 'vedat', yazi: 'Keçi ağaca da çıkıyor hocam.' },
    ],
    'kitap-2': [
      { kim: 'telli', yazi: 'Bana resimli olsun. Okumam yok, torunum resme bakıp anlatıyor.' },
      { kim: 'aynur', yazi: 'Kitapta öyle yazmıyor ama Telli Nine.' },
      { kim: 'telli', yazi: 'Biliyorum. Geçen gün kurtla kuzuyu evlendirdi. Kitaptan güzel oldu.' },
      { kim: 'sen', yazi: 'Düğünde davul da çalmış mı?' },
      { kim: 'telli', yazi: 'Çalmaz mı! Davulcu geç gelmiş, kurt sabırla beklemiş.' },
    ],
    'kitap-son': [
      { kim: 'aynur', yazi: 'Saydım: iki yüz kitapla çıktık, iki yüz bir olduk. Fazlası bir defter.' },
      { kim: 'sen', yazi: 'Kimin defteri?' },
      { kim: 'aynur', yazi: 'Vedat\'ın. Kapağında "Katil Keçi" yazıyor. İlk romanı.' },
      { kim: 'sen', yazi: 'Sonu var mı?' },
      { kim: 'aynur', yazi: 'Var. Bu sefer keçiden saklamış. Al, şoför ücretin.' },
      { kim: 'aynur', yazi: 'Kitap istersen sana da veririm. Geç getirmenin cezası yok, keçiye yedirmenin var.' },
    ],
  },
};
