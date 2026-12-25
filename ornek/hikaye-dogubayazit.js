// Hikâye içeriği: Doğubayazıt. Biçimin açıklaması hikaye-motor.js'in başında; denetim: node araclar/hikaye-denetle.mjs dogubayazit
// Önsöz (ilk üç görev) öbür ilçelere de örnektir: yazılmayan ilçede aynı üç görev hazır metinle oynanır (hikaye-onsoz.js). Görev kimlikleri
// (onsoz-1, onsoz-2, onsoz-3) ve şu bayraklar her ilçede aynı kalmalı: arabaSozu ('bakarim' | 'dayim'), hocaPara, hocaYoldas; toplam ödül iki kolda da 770 ₺.
// İlçenin kendi görevleri `gorevler` dizisine yazılır; o zaman `kisi: 'apo'` ve kisiler.apo eklenir (Apo'nun gövdesi oyunda var: govde: null).

import { KOY_YOLU } from './hikaye-onsoz.js';

// Son görev kamyonla: her adımda yazılır (kamyon Şerif Usta'nın yanında verilir, Karakent'te bırakılır). Deposu otomobilin üç katı.
const KAMYON = { arac: ['kamyon', 'kamyonet'], aracYazi: 'Emanet kamyona geç' };
// Rıfat'a yolda balya bırakma seçimi: ikisinde de saman ona ulaşır, yolu değişir
const VERDI = { dogubayazitRifat: 'verdi' }, SORDU = { dogubayazitRifat: 'sordu' };

export const HIKAYE = {
  ilce: 'dogubayazit',
  kisi: 'apo',
  kisiler: {
    apo: { ad: 'Apo', is: 'Çaycı', govde: null, renk: '#f0b64a', yer: { x: -63.5, z: -21522.5, yon: -2.06 } }, // gövdesi ve sandalyesi cay-ocagi.js'te (s1); F'deki Kürtçe sohbeti orada, görev yokken o açılır
    'apo-tel': { ad: 'Apo', is: 'Çaycı', renk: '#f0b64a', telefon: true }, // son görev telefonla başlar ve biter: ocak 21 km kuzeyde, yayla 28 km güneyde
    gulsum: { ad: 'Gülsüm Teyze', is: 'Suyun başında', govde: 6, boya: ['#5b4a7a', '#37323c', '#f0e3c4'], renk: '#c9a7e8', yer: { x: -6670, z: -16200, kenar: true } },
    ceyda: { ad: 'Ceyda', is: 'Misafir', govde: 7, boya: ['#b5563f', '#2f3c4f', null], renk: '#f29a7e', yer: 'otel-kisi' },
    serif: { ad: 'Şerif Usta', is: 'Tamirci', govde: 4, boya: ['#3f5872', '#3a3a3c', null], renk: '#7fb4e0', yer: { x: -4050, z: -3039.5, yon: 2.29 } }, // önsözdeki yeri ve giysisi
    rifat: { ad: 'Rıfat', is: 'Çoban', govde: 5, boya: ['#6a5a3c', '#3d3a34', null], renk: '#d9c07a', yer: { x: -13313, z: 9160.6, kenar: true } },
    cemal: { ad: 'Cemal', is: 'Sürü sahibi', govde: 2, boya: ['#4a5a48', '#39352f', null], renk: '#9fc8a0', yer: { x: -14306.7, z: 14877.4, kenar: true } },
  },
  yerler: {
    bakkal: { x: -3913.1, z: -3133, ad: 'Bakkal', r: 14 },                       // cay-ocagi.js BAKKAL'ın önündeki yol
    cesme: { x: -6673.3, z: -16198.2, ad: 'Karabulak köyü', r: 12 },             // Iğdır yolunun köyden geçen yeri: bakkala 12,7, çay ocağına 8,3 km
    ocak: { x: -73.1, z: -21526.9, ad: 'Apo\'nun çay ocağı', r: 15 },            // cay-ocagi.js CAY_OCAGI.durak
    'ocak-misafir': { x: -66.2, z: -21530.4, yon: -1.8 },                        // cephenin önü; Apo'nun F alanının (4,5 m) dışında
    otel: { x: -4126.5, z: -2840.5, ad: 'Otel', r: 14 },
    'otel-kisi': { x: -4124.5, z: -2844, kenar: true },
    saray: { x: 57.9, z: 63, ad: 'İshak Paşa Sarayı', r: 15 },
    'saray-kapi': { x: 50, z: 45, kenar: true },                                 // taçkapının önü
    'cay-bahcesi': { x: 519.7, z: -26.8, ad: 'Türbenin çay bahçesi', r: 14 },
    'bahce-kisi': { x: 519.7, z: -29.3, kenar: true },
    benzinlik: { x: -4099.8, z: -3085.7, ad: 'Benzinlik', r: 24 },               // hayat.js AKARYAKIT_YER'in yolu
    seyir: { x: -3012.9, z: 1517.6, ad: 'Seyir yeri', r: 18 },                   // yerler.json n14130438501'in yolu
    'seyir-kisi': { x: -2992, z: 1508.7, yon: 0.7 },
    karakent: { koy: 'Karakent', ad: 'Karakent köyü' },
    'rifat-yol': { x: -13308.8, z: 9163.1, ad: 'Yayla yolu', r: 12 },
    yayla: { x: -14308, z: 14874.1, ad: 'Yayla', r: 14 },                        // göle çıkan toprak yolun 2,5. km'si: buraya dek eğim en çok %8, en dar dönüş 40 m; sonrası kamyona dik
    'yayla-rifat': { x: -14299, z: 14877, kenar: true },
  },
  gorevler: [
    {
      id: 'dogubayazit-1', ad: 'Apo\'nun şekeri', veren: 'dayi', ozet: 'Iğdır yolundaki çaycı Apo\'ya şeker, çay ve su götür. Taksi boş dönmez, dönüşte yolcun var.', odul: 1100,
      adimlar: [
        { tur: 'telefon', kisi: 'dayi', konusma: 'seker-ara', kisiler: { ceyda: 'ocak-misafir' } },
        { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'koli', adet: 2, ad: 'şeker ve çay kolisi' }, eylem: 'Koliyi al', sn: 3, yazi: 'Çarşıdaki bakkaldan şekeri al', bitince: { bildir: 'Bakkal depoyu da doldurttu, hesabı dayın kapatmış' } },
        {
          tur: 'git', yer: 'cesme', dur: true, kip: 'arac', depo: true, yazi: 'Iğdır yoluna çık, Karabulak\'tan su al',
          sohbet: [
            { kim: 'sen', yazi: 'Şeker, altı çizili. Dayım defterdeki en ciddi notu buna düşmüş.' },
            { kim: 'sen', yazi: 'Dağ da yaklaştıkça büyüyor. Yola bakayım diyorum, o bana bakıyor.' },
          ],
        },
        { tur: 'konus', kisi: 'gulsum', konusma: 'su' },
        { tur: 'yukle', yer: 'cesme', yuk: { tur: 'koli', adet: 4, ad: 'şeker, çay ve iki bidon su' }, eylem: 'İki bidon suyu yükle', sn: 4, r: 18 },
        { tur: 'git', yer: 'ocak', dur: true, kip: 'arac', depo: true, yazi: 'Apo\'nun çay ocağına git', sohbet: [{ kim: 'sen', yazi: 'Bidonlar her virajda bir şey anlatıyor. Apo\'ya şimdiden alışayım.' }] },
        { tur: 'bosalt', yer: 'ocak', eylem: 'Kolileri ve suyu indir', sn: 4, r: 18 },
        { tur: 'konus', kisi: 'apo', konusma: 'apo-tanis', bitince: { soz: { kim: 'apo', yazi: 'Depona benzin de koydurdum. Çayla gitmiyor, denedik.' } } },
        { tur: 'yolcu', kisi: 'ceyda', depo: true },
        {
          tur: 'git', yer: 'cesme', dur: true, kip: 'arac', yazi: 'Boş bidonları Gülsüm Teyze\'ye götür',
          sohbet: [
            { kim: 'ceyda', yazi: 'Çok sağ olun. Üç minibüs geçti, üçünde de elimde çay vardı.' },
            { kim: 'sen', yazi: 'Apo bırakmaz. Yolculuk nereden?' },
            { kim: 'ceyda', yazi: 'İzmir\'den. Bir fotoğrafın yerini arıyorum. Apo\'ya soracaktım, laf arasına giremedim.' },
            { kim: 'sen', yazi: 'Fotoğraf yanında mı?' },
            { kim: 'ceyda', yazi: 'Çantada. Masaya çıkarmadım, üstünde çay halkası olmasın diye.' },
          ],
        },
        { tur: 'konus', kisi: 'gulsum', konusma: 'bidon' },
        {
          tur: 'indir', kisi: 'ceyda', yer: 'otel', inis: 'otel-kisi', depo: true, memnuniyet: true, yazi: 'Ceyda\'yı sarsmadan oteline bırak',
          sohbet: [
            { kim: 'ceyda', yazi: 'Not alıyorum: iki bidon, altı şeker, bir teyze. Gezi yazısından çok bilmece oldu.' },
            { kim: 'sen', yazi: 'Fotoğrafı kim çekmiş?' },
            { kim: 'ceyda', yazi: 'Babam, yirmi yıl önce buradan geçerken. Evde duvarda asılı, her akşam ona bakıp çay içer.' },
            { kim: 'sen', yazi: 'Yerini hatırlamıyor mu?' },
            { kim: 'ceyda', yazi: '"Bir dağ vardı, bir de çay" diyor. Burada bu tarif pek işe yaramıyor.' },
          ],
          bitince: { soz: { kim: 'ceyda', yazi: 'Geldik. Vaktiniz varsa size o fotoğrafı göstereyim.' } },
        },
      ],
    },
    {
      id: 'dogubayazit-2', ad: 'Fotoğraftaki yer', veren: 'ceyda', ozet: 'Ceyda\'nın eski fotoğrafındaki yeri ara: sekiz sandalye, beyaz bir duvar, üstünde dağ.', odul: 900, sart: { bitti: ['dogubayazit-1'] },
      adimlar: [
        { tur: 'konus', kisi: 'ceyda', konusma: 'foto' },
        {
          tur: 'yolcu', kisi: 'ceyda', yer: 'saray', inis: 'saray-kapi', yazi: 'Ceyda\'yı İshak Paşa Sarayı\'na çıkar',
          sohbet: [
            { kim: 'sen', yazi: 'Saray yukarıda. Yolu da kendi gibi, acele ettirmez.' },
            { kim: 'ceyda', yazi: 'Güzel söz. Yazıyorum, altına adınızı koyacağım.' },
            { kim: 'sen', yazi: 'Adımı koyma. Dayım duyarsa "o söz benim" der.' },
          ],
        },
        { tur: 'konus', kisi: 'ceyda', konusma: 'saray', yazi: 'Kapının önünde Ceyda ile konuş' },
        {
          tur: 'yolcu', kisi: 'ceyda', yer: 'cay-bahcesi', inis: 'bahce-kisi', yazi: 'Türbenin yanındaki çay bahçesine çık',
          sohbet: [
            { kim: 'ceyda', yazi: 'Ahmed-i Hani Türbesi, değil mi? Mem û Zîn\'i yazan.' }, // Kaynak: veri/bilgiler.json w361317175 (T.C. Ağrı Valiliği)
            { kim: 'sen', yazi: 'O. Dayım da dağdan önce buraya çıkarırmış yolcusunu.' },
          ],
        },
        {
          tur: 'topla', sirali: true, ad: 'masa', eylem: 'Fotoğrafla karşılaştır', yazi: 'Masaları fotoğrafla karşılaştır',
          yerler: [ // saray-kale.js'teki şemsiyeli masaların yanı
            { x: 532.5, z: -39.3, soz: { kim: 'ceyda', yazi: 'Burada masa var. Fotoğrafta masa yok, sandalyeler yan yana.' } },
            { x: 520.5, z: -40.6, soz: { kim: 'ceyda', yazi: 'Şemsiye de yoktu. Üstlerinde gök, karşılarında dağ.' } },
            { x: 490.5, z: -53.2, soz: { kim: 'sen', yazi: 'Dağ fotoğraftaki gibi durmuyor. Burası da değil.' } },
          ],
        },
        { tur: 'yolcu', kisi: 'ceyda' },
        {
          tur: 'git', yer: 'benzinlik', dur: true, kip: 'arac', yazi: 'Yol üstünde benzinlikte dur',
          sohbet: [
            { kim: 'ceyda', yazi: 'Sandalyesi tamam, dağı tutmuyor. Yazdım.' },
            { kim: 'sen', yazi: 'Tersinden gidelim. Önce dağı bulalım.' },
            { kim: 'ceyda', yazi: 'Mantıklı. Sandalye taşınır, dağ taşınmaz.' },
            { kim: 'sen', yazi: 'Ovanın güneyinde bir seyir yeri var. Akşamüstü dağa oradan bakarlar.' }, // Kaynak: OSM n14130438501, "Ağrı Dağı manzaralı günbatımı" seyir noktası (veri/yerler.json)
          ],
          bitince: { soz: { kim: 'ceyda', yazi: 'Benzin benden. İtiraz etmeyin, yazdım bile.' } },
        },
        {
          tur: 'indir', kisi: 'ceyda', yer: 'seyir', inis: 'seyir-kisi', depo: true, yazi: 'Ovadaki seyir yerine git',
          sohbet: [
            { kim: 'ceyda', yazi: 'Taksimetreniz neden kapalı?' },
            { kim: 'sen', yazi: 'Dayım hiç açmamış. "Sohbet edene para yazılmaz" dermiş.' },
            { kim: 'ceyda', yazi: 'Böyle taksici kaldı mı?' },
            { kim: 'sen', yazi: 'Kaldı da dizi ağrıyor. Direksiyonu bana verdi.' },
          ],
        },
        { tur: 'konus', kisi: 'ceyda', konusma: 'seyir' },
      ],
    },
    {
      id: 'dogubayazit-3', ad: 'Kışlık saman', veren: 'apo-tel', ozet: 'Kamyonla Karakent\'ten saman al, Tendürek tarafındaki yaylaya, Cemal\'in sürüsüne çıkar.', odul: 1400, imza: true, sart: { bitti: ['dogubayazit-2'] },
      adimlar: [
        { tur: 'telefon', kisi: 'apo-tel', konusma: 'saman-ara' },
        { tur: 'konus', kisi: 'serif', konusma: 'kamyon-al', yazi: 'AVM\'nin önündeki Şerif Usta\'dan kamyonu al' },
        {
          tur: 'git', yer: 'karakent', dur: true, kip: 'arac', ...KAMYON, yazi: 'Karakent\'e git, saman orada',
          sohbet: [
            { kim: 'sen', yazi: 'Tak. Tamam, bu tak.' },
            { kim: 'sen', yazi: 'Şu tuk muydu? Yok, çukurdu. Umarım çukurdu.' },
          ],
        },
        { tur: 'yukle', yer: 'karakent', yuk: { tur: 'saman', adet: 60, ad: '60 balya saman' }, eylem: 'Balyaları yükle', sn: 8, r: 20, ...KAMYON, bitince: { bildir: 'Köylüler kamyonun deposunu da doldurdu' } },
        { tur: 'git', yer: 'rifat-yol', dur: true, kip: 'arac', depo: true, ...KAMYON, yazi: 'Samanı yaylaya çıkar', sohbet: [{ kim: 'sen', yazi: 'Altmış balya. Arkamda bir ahır taşıyorum sanki.' }] },
        { tur: 'konus', kisi: 'rifat', konusma: 'rifat', yazi: 'Yol kenarındaki çobanla konuş', ...KAMYON },
        // 1. kol: on iki balya burada iner, Rıfat yükü indirmeye gelir
        { tur: 'islem', yer: 'rifat', eylem: '12 balya indir', surerken: 'Balyalar iniyor', sn: 6, r: 15, bayrakVarsa: VERDI, ...KAMYON },
        { tur: 'yukle', yer: 'rifat-yol', yuk: { tur: 'saman', adet: 48, ad: 'kalan 48 balya' }, eylem: 'Kalan balyaları bağla', sn: 3, r: 20, bayrakVarsa: VERDI, ...KAMYON },
        {
          tur: 'yolcu', kisi: 'rifat', yer: 'yayla', inis: 'yayla-rifat', yazi: 'Rıfat ile yaylaya çık', bayrakVarsa: VERDI, ...KAMYON,
          sohbet: [
            { kim: 'rifat', yazi: 'Cemal\'in yanında yavaş konuş. Sürüyü hep uyuyor sanır.' },
            { kim: 'sen', yazi: 'Uyumuyor mu?' },
            { kim: 'rifat', yazi: 'Koyun o, geviş getiriyor. Cemal duymasın, üzülür.' },
          ],
        },
        // 2. kol: yük tam gider
        {
          tur: 'git', yer: 'yayla', dur: true, kip: 'arac', yazi: 'Samanı yaylaya çıkar', bayrakVarsa: SORDU, ...KAMYON,
          sohbet: [
            { kim: 'sen', yazi: '"İstemiyorum" dedi, kamyonun arkasından üç kere baktı.' },
            { kim: 'sen', yazi: 'Yokuş başladı. Bu tak mıydı, tuk muydu?' },
          ],
        },
        { tur: 'bosalt', yer: 'yayla', eylem: 'Balyaları indir', sn: 7, r: 18, ...KAMYON },
        { tur: 'konus', kisi: 'cemal', konusma: 'cemal', ...KAMYON },
        {
          tur: 'yolcu', kisi: 'rifat', yer: 'rifat-yol', depo: true, yazi: 'Rıfat\'ı aldığın yere bırak', bayrakVarsa: VERDI, ...KAMYON,
          sohbet: [
            { kim: 'rifat', yazi: 'İki gündür düşünüyormuş. Ben de iki gündür yola çıkıp kamyon bekliyorum.' },
            { kim: 'sen', yazi: 'Telefon diye bir şey var Rıfat.' },
            { kim: 'rifat', yazi: 'Var da ne diyeyim? "Kamyona bakıyordum" mu?' },
          ],
          bitince: { soz: { kim: 'rifat', yazi: 'Eline sağlık kardeşim. Bir dahakine doğrudan isterim.' } },
        },
        { tur: 'yukle', yer: 'yayla', depo: true, yuk: { tur: 'saman', adet: 12, ad: '12 balya saman' }, eylem: '12 balyayı geri yükle', sn: 5, r: 18, bayrakVarsa: SORDU, ...KAMYON },
        { tur: 'bosalt', yer: 'rifat-yol', depo: true, eylem: '12 balyayı indir', sn: 5, r: 15, yazi: 'On iki balyayı Rıfat\'a götür', bayrakVarsa: SORDU, ...KAMYON },
        { tur: 'konus', kisi: 'rifat', konusma: 'rifat-teslim', bayrakVarsa: SORDU, ...KAMYON },
        { tur: 'git', yer: 'karakent', dur: true, kip: 'arac', depo: true, yazi: 'Kamyonu Karakent\'e bırak', ...KAMYON, sohbet: [{ kim: 'sen', yazi: 'Bir kere bile tuk demedi. Şerif Usta sevinir mi, üzülür mü?' }] },
        { tur: 'telefon', kisi: 'apo-tel', konusma: 'imza', depo: true, ...KAMYON, bitince: { soz: { kim: 'sen', yazi: 'Ceyda\'yı arayayım. Aradığı yerde üç bardak çay içmiş, haberi yok.' } } },
      ],
    },
  ],
  konusmalar: {
    'seker-ara': [
      { kim: 'dayi', yazi: 'Yeğenim, defterin Doğubayazıt sayfasını aç. En üstte Apo yazar, Iğdır yolundaki çaycı.' },
      { kim: 'sen', yazi: 'Karşısında "şeker" yazıyor. Altı iki kere çizili.' },
      { kim: 'dayi', yazi: 'Şekeri bitmiş. Şekersiz çaycı ne yapar bilir misin? Daha çok konuşur.' },
      { kim: 'sen', yazi: 'Nereden alayım?' },
      { kim: 'dayi', yazi: 'Çarşıdaki bakkala söyledim, koli hazır. Yol uzun, depoyu da çırağına doldurtacak.' },
      { kim: 'dayi', yazi: 'Bir de aklında olsun: taksi boş dönmez. Dönüşte yolcun olur.' },
    ],
    su: [
      { kim: 'gulsum', yazi: 'Dur orada. Motoru kapat, duman suya karışmasın.' },
      { kim: 'sen', yazi: 'Gülsüm Teyze sensin herhâlde. Apo\'ya su alacaktım.' },
      { kim: 'gulsum', yazi: 'Al. Onun çayında iyi olan tek şey benim suyum.' },
      { kim: 'gulsum', yazi: 'Haberin senden önce geldi, yolda kalandan para almamışsın. Bunu bir kenara yazdım.', bayrakVarsa: { hocaYoldas: true } },
      { kim: 'gulsum', yazi: 'Haberin senden önce geldi, takviyeye iki yüz lira almışsın. Al tabii. Bedava işin kıymeti bilinmez.', bayrakVarsa: { hocaPara: true, hocaYoldas: false } },
      { kim: 'sen', yazi: 'Araba yolda kalmıştı, haberi hiç kalmamış.' },
      { kim: 'gulsum', yazi: 'İki bidonu yükle. Depona da benzin koyarım, kapağını sıkı kapa.' },
      { kim: 'gulsum', yazi: 'Bak bakalım, çaya kaç şeker atıyor. Dönüşte bana diyeceksin.' },
    ],
    'apo-tanis': [
      { kim: 'apo', yazi: 'Tu bi xêr hatî! Otur hele. Adını sonra söylersin, çay beklemez.' },
      { kim: 'sen', yazi: 'Rıza Dayım yolladı. Şekerin, çayın, bir de Gülsüm Teyze\'nin suyu.' },
      { kim: 'apo', yazi: 'Rıza anlattı, arabaya gözün gibi bakacakmışsın. Kapıyı yavaş kapattın, inandım.', bayrakVarsa: { arabaSozu: 'bakarim' } },
      { kim: 'apo', yazi: 'Rıza anlattı, arabadan önce onu sormuşsun. Bana bunu üç kere anlattı.', bayrakVarsa: { arabaSozu: 'dayim' } },
      { kim: 'sen', yazi: 'Apo, bu attığın kaçıncı şeker?' },
      { kim: 'apo', yazi: 'Beş. Altıncısı dibe çöktü, onu saymam.' },
      { kim: 'apo', yazi: 'Şu defteri ver bakayım. Hay Allah, bardağı üstüne koydum! Halkası çıktı.' },
      { kim: 'sen', yazi: 'Zararı yok, kurur.' },
      { kim: 'apo', yazi: 'Şu misafir sabahtan beri minibüs bekliyor. Kasabaya iniyorsun, alıver.' },
    ],
    bidon: [
      { kim: 'gulsum', yazi: 'Bidonları ver bakayım. Bir, iki. Aferin, eksik yok.' },
      { kim: 'gulsum', yazi: 'Şimdi söyle. Kaç şeker attı?' },
      { sec: [{ yazi: 'Beş. Altıncısını saymıyor.', bayrak: { dogubayazitSeker: 'bes' }, git: 'bes' }, { yazi: 'Sayamadım, sohbet çaydan koyuydu.', bayrak: { dogubayazitSeker: 'sayamadi' }, git: 'sayamadi' }] },
      { etiket: 'bes', kim: 'gulsum', yazi: 'Beş ha! Bundan sonra bidona yazacağım: iki şeker, fazlası yok.', git: 'misafir' },
      { etiket: 'sayamadi', kim: 'gulsum', yazi: 'Sayamamış! Herkese öyle yapar o. Lafa tutar, şekeri saydırmaz.' },
      { etiket: 'misafir', kim: 'ceyda', yazi: 'Altıydı teyzeciğim. Dibe çökeni de yazdım.' },
      { kim: 'gulsum', yazi: 'Bak, misafir dediğin böyle olur. Depon doldu, hadi yola.' },
    ],
    foto: [
      { kim: 'ceyda', yazi: 'Yolda aldığım notlara baktım, yazım hiç kaymamış. Rahat sürüyorsunuz.', bayrakVarsa: { 'dogubayazit-1-memnun': true } },
      { kim: 'ceyda', yazi: 'Yolda aldığım notlara baktım. Bir satır dağa çıkmış, öbürü dereye inmiş.', bayrakVarsa: { 'dogubayazit-1-memnun': false } },
      { kim: 'ceyda', yazi: 'İşte fotoğraf. Yan yana sekiz sandalye, sekiz kişi. Hepsinin sırtı dönük.' },
      { kim: 'sen', yazi: 'Neye bakıyorlar?' },
      { kim: 'ceyda', yazi: 'Dağa. Dağın altında beyaz bir duvar var. Köşeden de bir arabanın burnu çıkmış.' },
      { kim: 'sen', yazi: 'Yüzleri görünse belki tanırdım. Nereden başlayalım?' },
      { kim: 'ceyda', yazi: 'Herkesin ilk gittiği yerden: İshak Paşa Sarayı. Babam da gitmiştir mutlaka.' },
    ],
    saray: [
      { kim: 'ceyda', yazi: 'Gelmeden okudum: Çolak Abdi Paşa döneminde başlanmış, 1780\'lerde İshak Paşa bitirmiş.' }, // Kaynak: veri/bilgiler.json r1382693 (Kültür Portalı; TDV İslâm Ansiklopedisi c. 22): kitabede Hicri 1199 (1784–1785)
      { kim: 'sen', yazi: 'Başlayan başka, bitiren başka. Bizim defter gibi.' },
      { kim: 'ceyda', yazi: 'Ama burası değil. Fotoğrafta yer toprak, burada her yer taş.' },
      { kim: 'sen', yazi: 'Dağ da fotoğraftaki yerinde değil.' }, // dağın saraydan görünüp görünmediği kaynakla doğrulanmadı: kesin söz yok
      { kim: 'ceyda', yazi: 'Düşünelim. Sandalye en çok nerede olur?' },
      { kim: 'sen', yazi: 'Çay olan yerde. Yukarıda, türbenin yanında çay bahçesi var.' }, // Kaynak: OSM n14109840701 (veri/yerler.json)
    ],
    seyir: [
      { kim: 'ceyda', yazi: 'İşte dağ! Tıpkısı. Yalnız babam ona biraz daha yakınmış.' }, // dağ buradan 28, çay ocağından 15 km
      { kim: 'sen', yazi: 'Sandalye yok ama.' },
      { kim: 'ceyda', yazi: 'Sandalye olan yerde dağ tutmuyor, dağın tuttuğu yerde sandalye yok. Bunu kızarak yazıyorum.' },
      { sec: [{ yazi: 'Fotoğraf bende kalsın. Yollar benim işim.', bayrak: { dogubayazitFoto: 'bende' }, git: 'bende' }, { yazi: 'Babanı arasana, başka ne hatırlıyor?', bayrak: { dogubayazitFoto: 'baba' }, git: 'baba' }] },
      { etiket: 'bende', kim: 'ceyda', yazi: 'Alın. Arkasına numaramı yazdım. Bulursanız gece yarısı bile arayın.', git: 'kal' },
      { etiket: 'baba', kim: 'ceyda', yazi: 'Sordum. "Çay çok şekerliydi, çaycı da hiç susmadı" diyor. Adres bu kadar.' },
      { kim: 'sen', yazi: 'Şekerli çay, susmayan çaycı… Ben bunu bir yerden tanıyorum.' },
      { etiket: 'kal', kim: 'ceyda', yazi: 'Ben biraz daha dağa bakacağım. Otelin arabası beni buradan alır.' },
    ],
    'saman-ara': [
      { kim: 'apo-tel', yazi: 'Alo, duyuyor musun? Burada dağ iyi çekiyor, telefon hiç çekmiyor.' },
      { kim: 'apo-tel', yazi: 'Gülsüm bidona "iki şeker" yazmış. Gözlüğüm yoktu, okuyamadım.', bayrakVarsa: { dogubayazitSeker: 'bes' } },
      { kim: 'apo-tel', yazi: 'Şekerimi ele vermemişsin. Misafir vermiş, olsun. Seninki yeter.', bayrakVarsa: { dogubayazitSeker: 'sayamadi' } },
      { kim: 'sen', yazi: 'Buyur Apo. Yine mi şeker?' },
      { kim: 'apo-tel', yazi: 'Yok, bu defa söz. Yayladaki Cemal\'e kışlık saman. Rıza şofördü, ben kefil.' },
      { kim: 'sen', yazi: 'Defterde altmış balya yazıyor.' },
      { kim: 'apo-tel', yazi: 'Hah, o. Saman Karakent\'te hazır. Kamyon da AVM\'nin önünde, tamirci Şerif\'te.' },
      { kim: 'apo-tel', yazi: 'Yaylaya kar erken iner. Çay içmeden git. Bunu ömrümde ilk defa söylüyorum.' },
    ],
    'kamyon-al': [
      { kim: 'serif', yazi: 'Rıza\'nın yeğeni! Kamyon hazır. Sesini dinle: tak derse yürü, tuk derse dur.' },
      { kim: 'sen', yazi: 'İkisi aynı ses değil mi usta?' },
      { kim: 'serif', yazi: 'Değil. Tak vidadır, tuk paradır.' },
      { kim: 'sen', yazi: 'Tuk olmasın o zaman. Dönüşte sana mı getireyim?' },
      { kim: 'serif', yazi: 'Karakent\'te bırak, yarın ben alırım. Senin arabayı oraya çektiririm, deposu dolu.' },
    ],
    rifat: [
      { kim: 'rifat', yazi: 'Yok, bir şey istemiyorum. Kamyona bakıyordum.' },
      { kim: 'sen', yazi: 'Kamyona değil de samana bakıyorsun gibi.' },
      { kim: 'rifat', yazi: 'Ben istemiyorum kardeşim. Koyun istiyor.' },
      { kim: 'rifat', yazi: 'Benim saman haftaya kaldı. On iki balya idare ederdi. Ama bunlar Cemal\'in, bilirim.' },
      { sec: [{ yazi: 'On ikisini al, Cemal\'e ben söylerim.', bayrak: { dogubayazitRifat: 'verdi' }, git: 'verdi' }, { yazi: 'Bunun sözü verilmiş. Önce Cemal\'e sorayım.', bayrak: { dogubayazitRifat: 'sordu' }, git: 'sordu' }] },
      { etiket: 'verdi', kim: 'rifat', yazi: 'Spas. O zaman ben de geleyim, yükü beraber indiririz. Boş elle duramam.', git: 'son' },
      { etiket: 'sordu', kim: 'rifat', yazi: 'Doğrusu bu. Sor, darılmam. Ben zaten kamyona bakıyordum.' },
    ],
    cemal: [
      { kim: 'cemal', yazi: 'Yavaş konuş. Sürü sırtın arkasında, yeni yattı.' },
      { kim: 'sen', yazi: 'Kamyonla geldim Cemal. Onu duymadılarsa beni hiç duymazlar.' },
      { kim: 'cemal', yazi: 'Kırk sekiz saydım. On ikisi nerede?', bayrakVarsa: VERDI },
      { kim: 'rifat', yazi: 'Bende. Darılma.', bayrakVarsa: VERDI },
      { kim: 'cemal', yazi: 'Darılmadım. Samanın bitti, biliyordum. İki gündür nasıl sorsam diye düşünüyorum.', bayrakVarsa: VERDI },
      { kim: 'cemal', yazi: 'Altmış, tamam. Yolda Rıfat\'ı gördün mü?', bayrakVarsa: SORDU },
      { kim: 'sen', yazi: 'Gördüm. Kamyona bakıyordu.', bayrakVarsa: SORDU },
      { kim: 'cemal', yazi: 'Bakar, istemez. On ikisini geri yükle, ona bırak. Benden olduğunu söyleme.', bayrakVarsa: SORDU },
      { kim: 'cemal', yazi: 'Rıza\'ya selam söyle. Kar artık ne zaman isterse yağsın.' },
    ],
    'rifat-teslim': [
      { kim: 'rifat', yazi: 'Ben istememiştim.' },
      { kim: 'sen', yazi: 'Koyun istemişti.' },
      { kim: 'rifat', yazi: 'Cemal yolladı, değil mi?' },
      { kim: 'sen', yazi: '"Söyleme" dedi.' },
      { kim: 'rifat', yazi: 'Söylemedin zaten. Eline sağlık kardeşim.' },
    ],
    imza: [
      { kim: 'apo-tel', yazi: 'Cemal aradı. Fısıldadı, yarısını anladım. Saman yerini bulmuş.' },
      { kim: 'sen', yazi: 'Buldu Apo. Defteri getireyim de imzala.' },
      { kim: 'apo-tel', yazi: 'İmzaladım ya! Bardağı üstüne koydum, halkası çıktı. Benim imzam odur.' },
      { kim: 'sen', yazi: 'O gün ortada saman yoktu daha.' },
      { kim: 'apo-tel', yazi: 'Sen vardın. Yeter.' },
      { kim: 'sen', yazi: 'Torpidoda bir fotoğraf var Apo. Sekiz sandalye, beyaz duvar, üstünde dağ.', bayrakVarsa: { dogubayazitFoto: 'bende' } },
      { kim: 'sen', yazi: 'Apo, yirmi yıl önce biri senin orada fotoğraf çekmiş olmasın? Sekiz sandalyeli.', bayrakVarsa: { dogubayazitFoto: ['baba', undefined] } },
      { kim: 'apo-tel', yazi: 'O sandalyeler benim. Sekizi de duruyor. Yirmi yıldır hepsi birden hiç dolmadı.' },
      { kim: 'apo-tel', yazi: 'Neyse, çayım taştı. Gelince konuşuruz.' },
    ],
  },

  onsoz: {
    kisiler: {
      serif: { ad: 'Şerif Usta', is: 'Tamirci', govde: 4, boya: ['#3f5872', '#3a3a3c', null], renk: '#7fb4e0', yer: { x: -4050, z: -3039.5, yon: 2.29 } }, // AVM'nin önü, arabanın yanı
      kenan: { ad: 'Kenan Hoca', is: 'Köy öğretmeni', govde: 0, boya: ['#6d6a5a', '#3a3f4a', null], renk: '#a9c98f', yer: { x: -4477.2, z: -3205.1, yon: 2.36 } },
      zeyno: { ad: 'Zeyno Ana', is: 'İlacını bekliyor', govde: 6, boya: ['#46603f', '#3f3a44', '#efe8da'], renk: '#e7a7a0', yer: { x: -8453.7, z: -4384.3, yon: 2.62 } },
    },
    yerler: {
      durak: { x: -3916.4, z: -2787.7, ad: 'Taksi durağı', r: 15 },
      'durak-kaldirim': { x: -3914.3, z: -2786.5, yon: -2.09 }, // Şerif Usta inince burada durur
      kalan: { x: -4470.8, z: -3208, ad: 'Yolda kalan araba', r: 16 },
      'hoca-araba': { x: -4474.1, z: -3203.5, yon: 0.94, ad: 'Hocanın arabası' },
      eczane: { x: -4367.7, z: -3096.5, ad: 'Eczane', r: 14 },
      yanoba: { x: -8452.2, z: -4386.9, ad: 'Yanoba köyü', r: 18 },
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Dayının arabası', veren: 'serif', ozet: 'Arabayı Şerif Usta\'dan teslim al, onu durağa bırak.', odul: 120,
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'serif', konusma: 'tanis', yazi: 'Arabanın yanındaki Şerif Usta ile konuş' },
          {
            tur: 'yolcu', kisi: 'serif', yer: 'durak', inis: 'durak-kaldirim', yazi: 'Şerif Usta\'yı taksi durağına bırak',
            sohbet: [
              { kim: 'serif', yazi: 'Bir ses duyuyor musun? Duymuyorsun. Çünkü o sesi dün ben kestim.' },
              { kim: 'sen', yazi: 'Neydi o ses?' },
              { kim: 'serif', yazi: 'Sol ön teker. Dayın onu radyo sanıp sesini kısmaya çalışmış.' },
            ],
            bitince: { soz: { kim: 'serif', yazi: 'Eyvallah yeğenim. Defter torpidoda, kaybetme.' } },
          },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Yolda kalan', veren: 'serif', ozet: 'Aküsü biten Kenan Hoca yolun kenarında bekliyor.', odul: 200,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Kenan Hoca bunu unutmaz.' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: 'hoca-araba' },
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Kenan Hoca\'ya git' },
          { tur: 'konus', kisi: 'kenan', konusma: 'aku' },
          { tur: 'islem', yer: 'hoca-araba', kip: 'yaya', eylem: 'Takviye kablosunu bağla', surerken: 'Kablo bağlanıyor, motor dönüyor', sn: 7 },
          { tur: 'konus', kisi: 'kenan', konusma: 'borc' },
        ],
      },
      {
        id: 'onsoz-3', ad: 'İlk söz', veren: 'serif', ozet: 'Zeyno Ana\'nın ilacını eczaneden al, Yanoba\'ya yetiştir.', odul: 450,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true }, odul: 650, neden: 'Kenan Hoca borcunu ödedi: +200 ₺' }, { bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'ilac', bozukAraba: 'hoca-araba' },
          { tur: 'yukle', yer: 'eczane', yuk: { tur: 'ilac', adet: 1, ad: 'ilaç paketi' }, eylem: 'İlaç paketini al', sn: 2, yazi: 'Eczaneden ilaç paketini al' },
          { tur: 'git', yer: 'yanoba', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'İlacı yetiştir: Yanoba köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Dayım bu yolu gözü kapalı giderdi.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'zeyno', konusma: 'ilac-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'serif', yazi: 'Hoş geldin yeğenim! Arabayı çalıştırdım, sesi temiz. Seni bekliyordu.' },
        { kim: 'serif', yazi: 'Rıza Dayı\'n dizinden ameliyat oldu. Artık direksiyon sende.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'soz' }, { yazi: 'Dayım nasıl, iyi mi?', bayrak: { arabaSozu: 'dayim' }, git: 'dayi' }] },
        { etiket: 'soz', kim: 'serif', yazi: 'Bakarsın, bilirim. Dayın ona hep "yol arkadaşım" derdi.', git: 'defter' },
        { etiket: 'dayi', kim: 'serif', yazi: 'İyi, iyi. Dizinden çok, direksiyondan uzak kaldığına yanıyor.' },
        { etiket: 'defter', kim: 'sen', yazi: 'Torpidodaki şu defter ne?' },
        { kim: 'serif', yazi: 'Dayının defteri. Kırk yıl kime ne söz verdiyse yazmış. Sonra bakarsın.' },
        { kim: 'serif', yazi: 'Al anahtarı. Hadi, beni de durağa bırakıver.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Şerif arabayı teslim etti mi?', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabaya bindin mi, ısındınız mı birbirinize?', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Etti dayı. Sesin iyi geliyor.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'sen', yazi: 'Bindim dayı. Sesin iyi geliyor.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Ses iyi, diz kötü. Dinle: Kenan Hoca aradı, aküsü bitmiş, yolda kalmış.' },
        { kim: 'dayi', yazi: 'Bagajda takviye kablosu var. Yolda kalanı bırakmayız biz, bir el atıver.' },
      ],
      aku: [
        { kim: 'kenan', yazi: 'Yarım saattir el ediyorum. Herkes korna çaldı, bir sen durdun.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı hocam. Kablo bagajda.' },
        { kim: 'kenan', yazi: 'Demek yeğeni sensin. Sen kabloyu bağla, ben kontağı çevireyim.' },
      ],
      borc: [
        { kim: 'kenan', yazi: 'Çalıştı! Derse yetişiyorum. Söyle bakalım, borcum ne?' },
        { sec: [{ yazi: 'İki yüz lira yeter hocam.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Yol arkadaşlığı bu, para istemez.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'kenan', yazi: 'Helal olsun. Yolda kalana duran azaldı, sen durdun.', git: 'son' },
        { etiket: 'yoldas', kim: 'kenan', yazi: 'Olur mu öyle şey? Peki. Ama ben borcu unutan adam değilim.' },
      ],
      ilac: [
        { kim: 'dayi', yazi: 'Hoca aradı, araba çalışmış. Eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: true } },
        { kim: 'dayi', yazi: 'Yolda kalan yoluna gitmiş, eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: false } },
        { kim: 'dayi', yazi: 'Bir iş daha var, bu acele. Zeyno Ana\'nın ilacı eczanede kaldı, köyden inemiyor.' },
        { kim: 'sen', yazi: 'Alır götürürüm. Hangi köy?' },
        { kim: 'dayi', yazi: 'Yanoba. Eczaneye söyledim, paket hazır. Oyalanmadan eline değsin.' },
      ],
      'ilac-teslim': [
        { kim: 'zeyno', yazi: 'Bu arabanın sesini tanırım. Rıza gelmedi ama yeğenini yollamış.' },
        { kim: 'sen', yazi: 'İlacın burada Zeyno Ana.' },
        { kim: 'zeyno', yazi: 'Dayın bana yıllar önce "ilacın bende" dedi. Bir kere aksatmadı.' },
        { kim: 'sen', yazi: 'Ben de aksatmam.' },
        { kim: 'zeyno', yazi: 'Kenan Hoca haber etti, "borcum var" dedi. Şu iki yüz lira senin.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } },
        { kim: 'zeyno', yazi: 'Yolda çalıştırdığın arabanın sahibi aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: false } },
        { kim: 'zeyno', yazi: 'Spas, evlat. Yolun açık olsun.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Zeyno aradı, sesi gülüyordu. Defterdeki ilk sözü sen tuttun yeğenim.' },
        { kim: 'sen', yazi: 'Dayı, defterde sekiz ilçe, sekiz söz daha var.' },
        { kim: 'dayi', yazi: 'Var ya. Dizim el vermedi, hepsi yarım kaldı.' },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacağını söylemişsin. Sözlere de öyle bak.', bayrakVarsa: { arabaSozu: 'bakarim' } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun, duydum. Sözleri de öyle sor, gönülden.', bayrakVarsa: { arabaSozu: 'dayim' } },
        { kim: 'sen', yazi: 'Nereden başlayayım?' },
        { kim: 'dayi', yazi: 'Kim yakınsa ondan. Söz tutuldukça defteri imzalasınlar. Acelesi yok, yolun açık olsun.' },
      ],
    },
  },
};
