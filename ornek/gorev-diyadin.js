// Diyadin'in görevleri (telefondaki Görevler sekmesi): Diyadin'in sesi · Sıcak su numunesi · Yoklama · Toklucak'ın tüpleri.
// Biçim: hikaye-motor.js'in başı, "İLÇE GÖREVLERİ". Denetim: node araclar/hikaye-denetle.mjs diyadin. Kişiler uydurma, yerler gerçek.
// Toklucak'ın kayaya oyulmuş merdiveni (ilk kolu otuz dokuz basamak): Koçhan ve Başaran 1986, bkz. diyadin-toklucak.js.
export const GOREV = {
  ilce: 'diyadin',
  kisiler: {
    mahir: { ad: 'Sesçi Mahir', is: 'Suların sesini toplar', govde: 5, boya: ['#46627a', '#2f3238', null], renk: '#9fd0ea', yer: { x: 142.5, z: 29.8, yon: -1.05 } },
    elif: { ad: 'Kimyager Elif', is: 'Kaplıca suyunu inceler', govde: 7, boya: ['#dfe6e4', '#3b4a57', null], renk: '#a8e0c8', yer: { x: 289.3, z: -6.8, yon: 3.14 } },
    nebahat: { ad: 'Nebahat Öğretmen', is: 'Emekli öğretmen', govde: 6, boya: ['#6d4a63', '#38343c', '#ddd0dc'], renk: '#e0b0d8', yer: { x: -106.8, z: -1943.8, yon: 2.62 } },
    kadir: { ad: 'Kadir', is: '4-B\'den, hep geç kalan', govde: 4, boya: ['#7a6a4a', '#35363a', null], renk: '#e2cd90', yer: { x: -115.4, z: -253.9, yon: -0.79 } },
    mehmet: { ad: 'Mehmet', is: '4-B\'den, sırrı olan', govde: 2, boya: ['#5b6b52', '#33363a', null], renk: '#b8d8a0', yer: { x: -10614, z: 5812, yon: 0.75 } },
    hamit: { ad: 'Tüpçü Hamit', is: 'Tüpçü', govde: 2, boya: ['#a8562f', '#33363d', null], renk: '#f4a77c', yer: { x: 353, z: 865.8, yon: -1.31 } },
    gazal: { ad: 'Gazal Teyze', is: 'Toklucaklı', govde: 6, boya: ['#7c3f3f', '#3a343a', '#efe4cf'], renk: '#f0b0a0', yer: { x: -12341.4, z: 2681.7, yon: 2.55 } },
    cafer: { ad: 'Muhtar Cafer', is: 'Toklucak muhtarı', govde: 4, boya: ['#4d5866', '#2f3136', null], renk: '#b0c4d8', yer: { x: -12313.7, z: 2649.4, yon: 2.36 } },
    nergis: { ad: 'Nergis Abla', is: 'Toklucaklı', govde: 7, boya: ['#8a6a2e', '#38343a', null], renk: '#f2d28a', yer: { x: -12364.4, z: 2560.1, yon: 2.65 } },
  },
  yerler: {
    kaynar: { x: -1569.5, z: 5577.8, ad: 'Kaplıca tesisleri', r: 14 },
    'kaynar-kisi': { x: -1566.4, z: 5579.5, yon: -2.09, ad: 'Kaynar göl' },
    selale: { x: -10913.9, z: 8069.4, ad: 'Meya Şelalesi', r: 15 },
    'selale-kisi': { x: -10914.8, z: 8066, yon: 0.26, ad: 'Şelalenin önü' },
    'numune-1k': { x: -1904, z: 5187, yon: 0.7, ad: 'Birinci numune' },
    'numune-2k': { x: -1968.4, z: 5044.3, yon: -1.31, ad: 'İkinci numune' },
    'numune-3k': { x: -2070.1, z: 4768.3, yon: -1.05, ad: 'Üçüncü numune' },
    hastane: { x: -763.2, z: -1468.3, ad: 'Devlet Hastanesi', r: 15 },
    'hastane-kisi': { x: -760.1, z: -1465.1, yon: -2.36 },
    magara: { x: -10606.8, z: 5819.8, ad: 'Meya Mağaraları', r: 15 },
    'magara-kisi': { x: -10609.4, z: 5818.3, yon: 1.05 },
    hal: { x: 349.1, z: 866.8, ad: 'Hal', r: 14 },
    toklucak: { x: -12339.3, z: 2678.1, ad: 'Toklucak köyü', r: 16 },
  },
  gorevler: [
    {
      id: 'diyadin-is-1', ad: 'Diyadin\'in sesi', veren: 'mahir', ozet: 'Sesçi Mahir nehrin, kaplıcanın ve şelalenin sesini istiyor. Mikrofonu sen tut.', odul: 1200,
      adimlar: [
        { tur: 'konus', kisi: 'mahir', konusma: 'ses-yola' },
        {
          tur: 'yolcu', kisi: 'mahir', yer: 'kanyon', inis: 'kanyon-inis', yazi: 'Mahir\'i Murat Kanyonu\'na götür',
          sohbet: [
            { kim: 'mahir', yazi: 'Geçen hafta bir köprünün sesini kaydettim. Altı dakika sessizlik, harikaydı.' },
            { kim: 'sen', yazi: 'Kim dinliyor bunları?' },
            { kim: 'mahir', yazi: 'Annem. Bir de uykusu kaçanlar.' },
          ],
        },
        { tur: 'bekle', yer: 'kanyon-inis', kip: 'yaya', r: 7, sn: 8, yazi: 'Mikrofonu tut, hiç ses çıkarma', bitince: { soz: { kim: 'mahir', yazi: 'Nehir tamam. Arada bir keçi hapşırdı, onu da bırakıyorum.' } } },
        {
          tur: 'yolcu', kisi: 'mahir', yer: 'kaynar', inis: 'kaynar-kisi', yazi: 'Sıradaki ses: kaplıcadaki kaynar göl',
          sohbet: [
            { kim: 'mahir', yazi: 'Radyoyu açma, kulağım dinlensin.' },
            { ara: 30, kim: 'sen', yazi: 'Bu arabanın sesini de kaydetsene.' },
            { kim: 'mahir', yazi: 'Kaydettim bile. Adını "Öksüren Kahraman" koydum.' },
          ],
        },
        { tur: 'bekle', yer: 'kaynar-kisi', kip: 'yaya', r: 7, sn: 8, yazi: 'Mikrofonu sıcak suya uzat, kıpırdama', bitince: { soz: { kim: 'mahir', yazi: 'Fokur fokur! Kulağım bile ısındı.' } } },
        {
          tur: 'yolcu', kisi: 'mahir', yer: 'selale', inis: 'selale-kisi', yazi: 'Son ses: Meya Şelalesi',
          sohbet: [
            { kim: 'sen', yazi: 'Meya\'ya on beş kilometre var.' },
            { kim: 'mahir', yazi: 'Olsun. Yakındaki sesi herkes duyuyor zaten.' },
            { ara: 40, kim: 'mahir', yazi: 'Çocukken evdeki radyonun içini açtım. Kimse yoktu, çok üzüldüm.' },
            { kim: 'sen', yazi: 'Sonra?' },
            { kim: 'mahir', yazi: 'Sonra sesleri kendim aramaya çıktım.' },
          ],
        },
        { tur: 'bekle', yer: 'selale-kisi', kip: 'yaya', r: 7, sn: 8, yazi: 'Şelaleye karşı mikrofonu kaldır', bitince: { soz: { kim: 'mahir', yazi: 'Bu bağırmıyor, şarkı söylüyor!' } } },
        { tur: 'konus', kisi: 'mahir', konusma: 'ses-son' },
      ],
    },
    {
      id: 'diyadin-is-2', ad: 'Sıcak su numunesi', veren: 'elif', ozet: 'Kimyager Elif üç yerden sıcak su alacak. Su soğumadan hastaneye yetişmeli.', odul: 950,
      adimlar: [
        { tur: 'konus', kisi: 'elif', konusma: 'numune-bas' },
        { tur: 'yolcu', kisi: 'elif', yer: 'kaplica', inis: 'numune-1k', yazi: 'Elif\'i Köprüçermik kaplıcasına götür', sohbet: [{ kim: 'elif', yazi: 'Şişelere "içmeyin" yazdım. Geçen sefer birini çay demlemişler.' }, { kim: 'sen', yazi: 'Güzel olmuş mu?' }, { kim: 'elif', yazi: 'Sorma. Demleyen on yaş gençleştim diye geziyor.' }] },
        { tur: 'islem', yer: 'numune-1k', kip: 'yaya', eylem: 'Birinci şişeyi doldur', surerken: 'Şişe doluyor, parmağını çek', sn: 5, bitince: { soz: { kim: 'elif', yazi: 'Bir tamam. Gözlüğüm buğulandı, bu iyi işaret.' } } },
        { tur: 'yolcu', kisi: 'elif', yer: 'koprucermik', inis: 'numune-2k', yazi: 'Köprüçermik Köprüsü\'nün başına geç' },
        { tur: 'islem', yer: 'numune-2k', kip: 'yaya', eylem: 'İkinci şişeyi tut', surerken: 'Elif suyun sıcaklığını ölçüyor', sn: 5, bitince: { soz: { kim: 'elif', yazi: 'İki tamam. Bu köprüyü su kendi taşıyla yapmış, usta falan yok.' } } },
        { tur: 'yolcu', kisi: 'elif', yer: 'kudret', inis: 'numune-3k', yazi: 'Son numune: Kudret Köprüsü' },
        { tur: 'islem', yer: 'numune-3k', kip: 'yaya', eylem: 'Son şişenin kapağını kapat', surerken: 'Kapak sıkışıyor', sn: 4, bitince: { soz: { kim: 'elif', yazi: 'Üç tamam. Şimdi koş, su soğumadan laboratuvarda olmalı!' } } },
        {
          tur: 'yolcu', kisi: 'elif', yer: 'hastane', inis: 'hastane-kisi', sure: 'oto', bolluk: 1.15, yazi: 'Su soğumadan hastaneye yetiş',
          sohbet: [
            { kim: 'elif', yazi: 'Şişeler kucağımda. Su sıcak kalsın diye ben pişiyorum.' },
            { kim: 'sen', yazi: 'Camı açayım mı?' },
            { kim: 'elif', yazi: 'Açma! Su üşür.' },
          ],
        },
        { tur: 'konus', kisi: 'elif', konusma: 'numune-son' },
      ],
    },
    {
      id: 'diyadin-is-3', ad: 'Yoklama', veren: 'nebahat', ozet: 'Nebahat Öğretmen kırk yıl sonra sınıfıyla Meya\'da buluşuyor. 4-B\'yi topla.', odul: 1250,
      adimlar: [
        { tur: 'konus', kisi: 'nebahat', konusma: 'yoklama-bas' },
        { tur: 'yolcu', kisi: 'nebahat' },
        { tur: 'yolcu', kisi: 'kadir', bitince: { soz: { kim: 'kadir', yazi: 'Öğretmenim, bu sefer beş dakika erken geldim!' } } },
        {
          tur: 'indir', kisi: ['nebahat', 'kadir'], yer: 'magara', inis: 'magara-kisi', yazi: 'İkisini de Meya Mağaraları\'na götür',
          sohbet: [
            { kim: 'nebahat', yazi: 'Yoklama yapıyorum. Kadir!' },
            { kim: 'kadir', yazi: 'Buradayım öğretmenim.' },
            { ara: 12, kim: 'nebahat', yazi: 'Şoför!' },
            { kim: 'sen', yazi: 'Burada!' },
            { kim: 'nebahat', yazi: 'Güzel. Eller direksiyonda, sırt dik.' },
            { ara: 45, kim: 'kadir', yazi: 'Öğretmenim, o gün camı kıran ben değildim.' },
            { kim: 'nebahat', yazi: 'Biliyorum. Top senindi, ayak başkasınındı.' },
            { kim: 'kadir', yazi: 'Biliyordunuz da niye söylemediniz?' },
            { kim: 'nebahat', yazi: 'Kendisi söylesin diye bekledim.' },
            { ara: 60, kim: 'nebahat', yazi: 'Varınca koşmak yok, kayalar dik.' },
            { kim: 'kadir', yazi: 'Öğretmenim, dizim var benim.' },
            { kim: 'nebahat', yazi: 'Dizin olduğu için söylüyorum.' },
          ],
        },
        { tur: 'konus', kisi: 'mehmet', konusma: 'yoklama-son' },
      ],
    },
    {
      id: 'diyadin-is-4', ad: 'Toklucak\'ın tüpleri', veren: 'hamit', ozet: 'Toklucak\'ta üç evin ocağı sönmüş. Tüpleri 4x4\'le çıkar, kapı kapı bırak.', odul: 1350,
      arac: 'kesif', aracYazi: 'Hamit\'in 4x4\'üne geç',
      adimlar: [
        { tur: 'konus', kisi: 'hamit', konusma: 'tup-bas' },
        { tur: 'yukle', yer: 'hal', yuk: { tur: 'koli', adet: 3, ad: '3 tüp' }, eylem: 'Tüpleri yükle', sn: 5 },
        {
          tur: 'git', yer: 'toklucak', dur: true, kip: 'arac', yazi: 'Tüpleri Toklucak\'a çıkar',
          sohbet: [
            { kim: 'sen', yazi: 'Arkada üç tüp tıngırdıyor. Fena değil, bir ritmi var.' },
            { ara: 60, kim: 'sen', yazi: 'Köyün tepesinde kayaya oyulmuş merdiven varmış. İlk kolu otuz dokuz basamak.' },
            { kim: 'sen', yazi: 'Tüpleri oraya istemedikleri için şükrediyorum.' },
          ],
        },
        { tur: 'bosalt', yer: 'toklucak', eylem: 'Tüpleri indir', sn: 4 },
        { tur: 'konus', kisi: 'gazal', konusma: 'tup-1', yazi: 'İlk tüp Gazal Teyze\'nin kapısına' },
        { tur: 'konus', kisi: 'cafer', konusma: 'tup-2', yazi: 'İkinci tüp Muhtar Cafer\'e' },
        { tur: 'konus', kisi: 'nergis', konusma: 'tup-3', yazi: 'Son tüp Nergis Abla\'nın kapısına' },
      ],
    },
  ],
  konusmalar: {
    // ---- Diyadin'in sesi ----
    'ses-yola': [
      { kim: 'mahir', yazi: 'Merhaba. Ben ses toplarım. Ama şehrin değil, suyun sesini.' },
      { kim: 'sen', yazi: 'Su her yerde aynı ses çıkarmaz mı?' },
      { kim: 'mahir', yazi: 'Çıkarmaz! Nehir konuşur, kaplıca fokurdar, şelale bağırır. Üçünü de istiyorum.' },
      { kim: 'sen', yazi: 'Kanyon, kaplıca, Meya. Bin.' },
      { kim: 'mahir', yazi: 'Mikrofonu sen tutacaksın. Benim elim heyecandan titriyor.' },
    ],
    'ses-son': [
      { kim: 'mahir', yazi: 'Üçü de oldu. Al kulaklığı, bir dinle.' },
      { kim: 'sen', yazi: 'Nehir, fokurtu, şelale... Başında da "bin" diyen biri var.' },
      { kim: 'mahir', yazi: 'O sensin. Silmeyeceğim, en güzel yeri orası.' },
      { sec: [{ yazi: 'Adımı da yaz o zaman.', git: 'a' }, { yazi: 'Ad yazma, ses yeter.', git: 'b' }] },
      { etiket: 'a', kim: 'mahir', yazi: 'Yazarım: "Şoför ve Üç Su". Konser adı gibi oldu.', git: 'yol' },
      { etiket: 'b', kim: 'mahir', yazi: 'Güzel. "Tanıdık biri" yazarım, dinleyen herkes kendi tanıdığını sansın.' },
      { etiket: 'yol', kim: 'mahir', yazi: 'Ben biraz daha dinleyeceğim. Yol paran bu. Hışırtısına bak, o da güzel ses.' },
    ],
    // ---- Sıcak su numunesi ----
    'numune-bas': [
      { kim: 'elif', yazi: 'Kolay gelsin. Üç yerden sıcak su alacağım, hastanenin laboratuvarında bakacağız.' },
      { kim: 'sen', yazi: 'Neye bakacaksınız?' },
      { kim: 'elif', yazi: 'İçinde ne var, ne kadar sıcak. Bir de yaşlıların dediği kadar iyi mi.' },
      { kim: 'sen', yazi: 'Yaşlılara sorsan daha çabuk olurdu.' },
      { kim: 'elif', yazi: 'Sordum. Herkes ayrı bir derdine iyi geldiğini söyledi, defter bitti.' },
    ],
    'numune-son': [
      { kim: 'elif', yazi: 'Yetiştik, su hâlâ sıcak. Ben de.' },
      { kim: 'sen', yazi: 'Sonuç ne zaman çıkar?' },
      { kim: 'elif', yazi: 'Birkaç güne. Ama ilk sonuç belli: üç şişe, sıfır kırık.' },
      { sec: [{ yazi: 'Sonucu yaşlılara da söyle.', git: 'a' }, { yazi: 'Bana da bir şişe ayır.', git: 'b' }] },
      { etiket: 'a', kim: 'elif', yazi: 'Söylerim. "Biz demiştik" diyecekler, hazırım.', git: 'yol' },
      { etiket: 'b', kim: 'elif', yazi: 'Ayırmam, çay demlersin.' },
      { etiket: 'yol', kim: 'elif', yazi: 'Al, yol paran. Camı açtırmadığım için terleme farkını da ekledim.' },
    ],
    // ---- Yoklama ----
    'yoklama-bas': [
      { kim: 'nebahat', yazi: 'Merhaba evladım. Ben emekli öğretmen Nebahat. Bugün sınıfım Meya\'da toplanıyor.' },
      { kim: 'sen', yazi: 'Hangi sınıf?' },
      { kim: 'nebahat', yazi: '4-B. Hepsi ellisini geçti ama defterimde hâlâ 4-B.' },
      { kim: 'sen', yazi: 'Buyurun, bekletmeyelim.' },
      { kim: 'nebahat', yazi: 'Önce bakkalın önünden Kadir\'i alalım. O hep geç kalırdı, gidip almak daha kolay.' },
    ],
    'yoklama-son': [
      { kim: 'mehmet', yazi: 'Öğretmenim! Bütün sınıf yukarıda, sofra kuruldu.' },
      { kim: 'nebahat', yazi: 'Mehmet. Saçını taramışsın, kutlarım.' },
      { kim: 'mehmet', yazi: 'Öğretmenim, bir şey diyeceğim. O camı ben kırmıştım.' },
      { kim: 'nebahat', yazi: 'Kırk yıl sürdü ama cevap doğru. Otur, pekiyi.' },
      { kim: 'kadir', yazi: 'Ben kırk yıl boşuna mı tahta sildim?' },
      { kim: 'nebahat', yazi: 'Boşuna değil Kadir. Kasabada tahtayı senden iyi silen yok.' },
      { kim: 'mehmet', yazi: 'Yol paranı sınıfça topladık. Sen de kal, 4-B\'de bir sıra boş.' },
    ],
    // ---- Toklucak'ın tüpleri ----
    'tup-bas': [
      { kim: 'hamit', yazi: 'Toklucak\'ta üç evin tüpü bitmiş. Benim de belim bitti, çıkamıyorum.' },
      { kim: 'sen', yazi: 'Ben çıkarırım.' },
      { kim: 'hamit', yazi: 'Kapıya kadar ama. Yolun başına bırakırsan Gazal Teyze seni de tüpü de geri yollar.' },
      { kim: 'sen', yazi: 'Yol nasıl?' },
      { kim: 'hamit', yazi: 'Yirmi iki kilometre. Benim 4x4\'ü al, o her taşı adıyla tanıyor.' },
    ],
    'tup-1': [
      { kim: 'gazal', yazi: 'Geldi mi? Çorba yarım kaldı, kaşık içinde dimdik duruyor.' },
      { kim: 'sen', yazi: 'Taktım teyzem, yak bakalım.' },
      { kim: 'gazal', yazi: 'Yandı! Dur, boş dönme. Cebine ceviz koydum.' },
    ],
    'tup-2': [
      { kim: 'cafer', yazi: 'Bizim tüp mü? Üç gündür misafire soğuk çay veriyorum.' },
      { kim: 'sen', yazi: 'Kimse bir şey demedi mi?' },
      { kim: 'cafer', yazi: '"Şehirde moda" dedim, ikinciyi istediler. Sen yine de tak, aramızda kalsın.' },
    ],
    'tup-3': [
      { kim: 'nergis', yazi: 'Sonuncusu bizim mi? Hamur kabardı, neredeyse kapıdan çıkıyordu.' },
      { kim: 'sen', yazi: 'Tam zamanında gelmişim.' },
      { kim: 'nergis', yazi: 'Üç evin parasını topladık, al. Şu da ilk ekmek, yolda bitir.' },
      { kim: 'sen', yazi: 'Kasabaya varmaz bu.' },
      { kim: 'nergis', yazi: 'Varmasın zaten. Hamit\'e yalnız kokusunu anlat.' },
    ],
  },
};
