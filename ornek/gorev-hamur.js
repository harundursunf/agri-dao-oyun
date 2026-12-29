// Hamur'un görevleri (telefondaki Görevler sekmesi): Kalenin patikası · Öğretmen servisi · Kırılmaz yumurta · Karanlık mahalle.
// Biçim: hikaye-motor.js'in başı, "İLÇE GÖREVLERİ". Denetim: node araclar/hikaye-denetle.mjs hamur. Kişiler uydurma, yerler gerçek.
// Şoşik Kalesi sözleri KAYNAKLAR.md [Ç] kaydından: kayanın başında, üç yanı uçurum, bir duvarı ayakta. Patika: hamur-sosik.js PATIKA (Karlıca köyünden çıkar).
export const GOREV = {
  ilce: 'hamur',
  kisiler: {
    aras: { ad: 'Gezgin Aras', is: 'Sırt çantasıyla gezer', govde: 5, boya: ['#3f6b5c', '#3a3d46', null], renk: '#8fd6b4', yer: { x: 152.6, z: -151.6, yon: 0.52 } },
    mudur: { ad: 'Müdür Salih Bey', is: 'Okul müdürü', renk: '#9fc3e8', telefon: true },
    sevda: { ad: 'Sevda Öğretmen', is: 'Coğrafya öğretmeni', govde: 7, boya: ['#7a4a5e', '#33363d', null], renk: '#e7a3b8', yer: { x: 64.3, z: -89.7, yon: 0.52 } },
    ilhan: { ad: 'İlhan Öğretmen', is: 'Matematik öğretmeni', govde: 3, boya: ['#55637a', '#2f3136', null], renk: '#a9bfe0', yer: { x: 279.5, z: -245.6, yon: 0.65 } },
    nermin: { ad: 'Nermin Öğretmen', is: 'Türkçe öğretmeni', govde: 6, boya: ['#4f6a4a', '#3a3440', '#e3d3b4'], renk: '#b9d69a', yer: { x: -253.4, z: 225.1, yon: -2.36 } },
    nuri: { ad: 'Bakkal Nuri', is: 'Bakkal', govde: 4, boya: ['#c9b48a', '#3d3a36', null], renk: '#e8c98a', yer: { x: 99.4, z: -117.9, yon: 0.61 } }, // MARKET tabelalı dükkânın önü
    zeliha: { ad: 'Zeliha Abla', is: 'Tavukçu', govde: 6, boya: ['#8a4a35', '#3a3440', '#f0e6d2'], renk: '#f0a884', yer: { x: -3218.1, z: -2435.4, yon: -1.83 } },
    zara: { ad: 'Elektrikçi Zara', is: 'Elektrikçi', govde: 7, boya: ['#c9772e', '#2f3a4c', null], renk: '#f2b35e', yer: { x: -11.4, z: -36.3, yon: 0.61 } },
  },
  yerler: {
    'patika-basi': { x: 16448.7, z: 8928.9, ad: 'Kale patikası', r: 15 },
    'patika-kisi': { x: 16451.3, z: 8927.4, yon: -1.05 },
    'patika-orta': { x: 16437, z: 8784, ad: 'Patikanın ortası', r: 9, patika: true },
    'kale-ust': { x: 16468, z: 8692, ad: 'Şoşik Kalesi', r: 8, patika: true },
    okul: { x: -447.9, z: 890, ad: 'Okullar', r: 16 },
    kamisli: { x: -3221, z: -2436.2, ad: 'Kamışlı köyü', r: 16 },
    'bakkal-yol': { x: 104.2, z: -111.1, ad: 'Bakkal', r: 14 },
    'direk-1': { x: 286.9, z: -244.2, ad: 'Kale Mahallesi', r: 14 },
    'direk-1k': { x: 282.1, z: -247.5, yon: 2.25, ad: 'Kale Mahallesi\'ndeki direk' },
    'direk-2': { x: 605.6, z: -471.3, ad: 'Kasabanın kuzey girişi', r: 14 },
    'direk-2k': { x: 608.2, z: -466.3, yon: 2.25, ad: 'Kuzey girişindeki direk' },
    'direk-3': { x: 408.6, z: -80.9, ad: 'Kümbet Mahallesi', r: 14 },
    'direk-3k': { x: 408.6, z: -84.2, yon: 2.18, ad: 'Kümbet Mahallesi\'ndeki direk' },
  },
  gorevler: [
    {
      id: 'hamur-is-1', ad: 'Kalenin patikası', veren: 'aras', ozet: 'Gezgin Aras\'ı Şoşik Kalesi\'nin dibine götür. Yukarı çıkacak olan sensin.', odul: 950,
      adimlar: [
        { tur: 'konus', kisi: 'aras', konusma: 'kale-yola' },
        {
          tur: 'yolcu', kisi: 'aras', yer: 'patika-basi', inis: 'patika-kisi', depo: true, yazi: 'Aras\'ı Karlıca\'ya, patikanın başına götür',
          sohbet: [
            { kim: 'aras', yazi: 'Depoyu doldurttum. Otostopçunun da bir onuru var.' },
            { ara: 20, kim: 'aras', yazi: 'Köy köy geziyorum. Her yerden defterime bir söz yazıyorum.' },
            { kim: 'sen', yazi: 'Hamur\'dan ne yazdın?' },
            { kim: 'aras', yazi: 'Berber "otur" dedi, onu yazdım. Üç saat oturmuşum.' },
            { ara: 40, kim: 'aras', yazi: 'Kale kayanın başındaymış, üç yanı uçurum. Bunu okuyunca çok sevindim.' },
            { kim: 'aras', yazi: 'Sonra yüksekten korktuğum aklıma geldi.' },
          ],
        },
        { tur: 'konus', kisi: 'aras', konusma: 'kale-dip' },
        { tur: 'git', yer: 'patika-orta', kip: 'yaya', yazi: 'Patikadan yukarı yürü' },
        { tur: 'git', yer: 'kale-ust', kip: 'yaya', yazi: 'Ayakta kalan duvarın yanına çık' },
        { tur: 'bekle', yer: 'kale-ust', kip: 'yaya', sn: 6, yazi: 'Fotoğraf çekiyorsun, kıpırdama' },
        { tur: 'konus', kisi: 'aras', konusma: 'kale-son', yazi: 'Patikadan in, telefonu Aras\'a ver' },
      ],
    },
    {
      id: 'hamur-is-2', ad: 'Öğretmen servisi', veren: 'mudur', ozet: 'Okulun servisi bozuldu. Üç öğretmeni zil çalmadan topla.', odul: 380,
      arac: 'minibus', aracYazi: 'Okulun minibüsüne geç',
      adimlar: [
        { tur: 'telefon', kisi: 'mudur', konusma: 'servis-cagri' },
        { tur: 'yolcu', kisi: 'sevda' },
        { tur: 'yolcu', kisi: 'ilhan' },
        { tur: 'yolcu', kisi: 'nermin' },
        {
          tur: 'indir', kisi: ['sevda', 'ilhan', 'nermin'], yer: 'okul', sure: 'oto', bolluk: 1.2, yazi: 'Zil çalmadan okula yetiş',
          sohbet: [
            { kim: 'nermin', yazi: 'İlhan Hocam, sınav kâğıtlarını okudun mu?' },
            { kim: 'ilhan', yazi: 'Okudum. Birinde "bilmiyorum ama saygılar" yazıyordu. Beş puan verdim.' },
            { kim: 'sevda', yazi: 'Bende de dünyanın en uzun nehrine "bizim dere" yazan var.' },
            { kim: 'sen', yazi: 'Ona kaç verdin?' },
            { kim: 'sevda', yazi: 'Not vermedim, dereyi görmeye götürdüm.' },
          ],
          bitince: { soz: { kim: 'sevda', yazi: 'Zile iki dakika var! Müdür Bey bugün bizi koridorda alkışlar.' } },
        },
      ],
    },
    {
      id: 'hamur-is-3', ad: 'Kırılmaz yumurta', veren: 'nuri', ozet: 'Kamışlı\'dan altı koli yumurta getir. Sarsarsan bakkalda omlet günü olur.', odul: 500,
      odulSec: [{ bayrakVarsa: { 'hamur-is-3-memnun': true }, odul: 620, neden: 'Bir tanesi bile kırılmadı: +120 ₺' }],
      adimlar: [
        { tur: 'konus', kisi: 'nuri', konusma: 'yumurta-siparis' },
        { tur: 'konus', kisi: 'zeliha', konusma: 'yumurta-koy', yazi: 'Kamışlı\'da Zeliha Abla\'yı bul' },
        { tur: 'yukle', yer: 'kamisli', yuk: { tur: 'koli', adet: 6, ad: '6 koli yumurta' }, eylem: 'Yumurta kolilerini al', sn: 4 },
        {
          tur: 'git', yer: 'bakkal-yol', dur: true, kip: 'arac', memnuniyet: true, sarsinti: 2, yazi: 'Yumurtaları sarsmadan bakkala götür',
          sohbet: [
            { kim: 'sen', yazi: 'Arkadan ses gelmiyor. Yumurtada sessizlik iyi haberdir.' },
            { ara: 40, kim: 'sen', yazi: 'Dayım bu yoldaki çukurları adıyla bilirdi. "Selam ver, geç" derdi.' },
          ],
        },
        { tur: 'bosalt', yer: 'bakkal-yol', eylem: 'Kolileri tek tek indir', sn: 4 },
        { tur: 'konus', kisi: 'nuri', konusma: 'yumurta-son' },
      ],
    },
    {
      id: 'hamur-is-4', ad: 'Karanlık mahalle', veren: 'zara', ozet: 'Elektrikçi Zara\'yı üç direğe götür, merdiveni tut. Lambalar yansın.', odul: 360,
      adimlar: [
        { tur: 'konus', kisi: 'zara', konusma: 'lamba-bas' },
        { tur: 'yolcu', kisi: 'zara', yer: 'direk-1', inis: 'direk-1k', yazi: 'Zara\'yı Kale Mahallesi\'ne götür' },
        { tur: 'islem', yer: 'direk-1k', kip: 'yaya', eylem: 'Merdiveni sıkı tut', surerken: 'Zara yukarıda, kıpırdama', sn: 6, bitince: { soz: { kim: 'zara', yazi: 'Yandı! Yukarıda kuş yuvası var, onlara da iyi akşamlar dedim.' } } },
        { tur: 'yolcu', kisi: 'zara', yer: 'direk-2', inis: 'direk-2k', yazi: 'Sıradaki direk: kasabanın kuzey girişi', sohbet: [{ kim: 'zara', yazi: 'Lamba yanınca herkes perdeyi çeker. Yanmayınca herkes beni arar.' }] },
        { tur: 'islem', yer: 'direk-2k', kip: 'yaya', eylem: 'Sigortayı uzat', surerken: 'Zara sigortayı takıyor', sn: 5, bitince: { soz: { kim: 'zara', yazi: 'Bu da yandı. Karşı evden biri alkışladı, duydun mu?' } } },
        { tur: 'yolcu', kisi: 'zara', yer: 'direk-3', inis: 'direk-3k', yazi: 'Son direk: Kümbet Mahallesi', sohbet: [{ kim: 'sen', yazi: 'Sen karanlıktan korkar mısın?' }, { kim: 'zara', yazi: 'Karanlıktan değil, "ben hallettim" diyen komşudan korkarım.' }] },
        { tur: 'islem', yer: 'direk-3k', kip: 'yaya', eylem: 'Şalteri kaldır', surerken: 'Şalter kalkıyor', sn: 4 },
        { tur: 'konus', kisi: 'zara', konusma: 'lamba-son' },
      ],
    },
  ],
  konusmalar: {
    // ---- Kalenin patikası ----
    'kale-yola': [
      { kim: 'aras', yazi: 'Merhaba! Şoşik Kalesi\'ni görmeye geldim. Buraya kadar otostopla, gerisi sana kaldı.' },
      { kim: 'sen', yazi: 'Kale Karlıca köyünde. Yol uzun, yirmi sekiz kilometre.' },
      { kim: 'aras', yazi: 'Olsun. Çantamda üç harita var, üçünde de yol başka yerden gidiyor.' },
      { kim: 'sen', yazi: 'Dördüncüsüne gerek yok, bin.' },
    ],
    'kale-dip': [
      { kim: 'aras', yazi: 'İşte orada! Ne güzel. Buradan da gayet iyi görünüyor.' },
      { kim: 'sen', yazi: 'Çıkmıyor musun?' },
      { kim: 'aras', yazi: 'Dizlerim "sen git" diyor. Al telefonumu, ayakta kalan duvarı çek.' },
      { kim: 'sen', yazi: 'Patikadan çıkar, çeker gelirim.' },
      { kim: 'aras', yazi: 'Kenara yaklaşma. Ben burada senin yerine de korkarım.' },
    ],
    'kale-son': [
      { kim: 'sen', yazi: 'Al bakalım. Üç kare çektim, birinde parmağım çıkmış.' },
      { kim: 'aras', yazi: 'Parmaklı olanı çerçeveletirim! Duvar da dimdik duruyormuş.' },
      { kim: 'sen', yazi: 'Üç yanı da uçurum. Okuduğun doğruymuş.' },
      { kim: 'aras', yazi: 'Defterime yazıyorum: "Hamur\'da biri benim yerime çıktı." Bu da yol paran.' },
      { kim: 'aras', yazi: 'Ben bu gece köydeyim. Muhtar sormadan çayı koymuş bile.' },
    ],
    // ---- Öğretmen servisi ----
    'servis-cagri': [
      { kim: 'mudur', yazi: 'Alo, ben okul müdürü. Bizim servis sabah iki kere horladı, sonra sustu.' },
      { kim: 'sen', yazi: 'Yolda kaç öğretmen var?' },
      { kim: 'mudur', yazi: 'Üç. Çarşıda Sevda, Kale Mahallesi\'nde İlhan, Yeni Mahalle\'de Nermin Öğretmen.' },
      { kim: 'sen', yazi: 'Zile yetiştiririm.' },
      { kim: 'mudur', yazi: 'Yedek minibüs sende. Kapısını yavaş kapat, kolu insanın elinde kalıyor.' },
    ],
    // ---- Kırılmaz yumurta ----
    'yumurta-siparis': [
      { kim: 'nuri', yazi: 'Kardeşim, yumurta bitti. Kasabanın yarısı kahvaltıda bana bakıyor.' },
      { kim: 'sen', yazi: 'Nereden alıyorsun?' },
      { kim: 'nuri', yazi: 'Kamışlı\'dan, Zeliha Abla\'dan. Altı koli ayırdı ama yol taşlı, yumurta nazlı.' },
      { kim: 'sen', yazi: 'Ağır ağır getiririm.' },
      { kim: 'nuri', yazi: 'Geçen seferki de öyle dedi. Üç gün omlet sattım.' },
    ],
    'yumurta-koy': [
      { kim: 'zeliha', yazi: 'Nuri mi yolladı? Altı koli hazır, tavuklar gece gündüz çalıştı.' },
      { kim: 'sen', yazi: 'Söyle onlara, dikkatli süreceğim.' },
      { kim: 'zeliha', yazi: 'Sen söyle, seni dinliyorlar. Bak şu kahverengi, arabanın lastiğini inceliyor.' },
      { kim: 'zeliha', yazi: 'Çukuru görünce yavaşla. Yumurta kornadan değil, frenden korkar.' },
    ],
    'yumurta-son': [
      { kim: 'nuri', yazi: 'Dur, sayayım. Yüz seksen, hepsi sapasağlam! Bunları kucağında mı getirdin?', bayrakVarsa: { 'hamur-is-3-memnun': true } },
      { kim: 'nuri', yazi: 'Dur, sayayım. Bir koli sulanmış. Olsun, bu akşam bakkalda omlet var.', bayrakVarsa: { 'hamur-is-3-memnun': false } },
      { kim: 'sen', yazi: 'Zeliha Abla\'nın tavukları selam söyledi.' },
      { kim: 'nuri', yazi: 'Aleykümselam. Al paranı, üstüne sağlam yumurta farkını da koydum.', bayrakVarsa: { 'hamur-is-3-memnun': true } },
      { kim: 'nuri', yazi: 'Aleykümselam. Al paranı, omlete de kal. Ekmek benden.', bayrakVarsa: { 'hamur-is-3-memnun': false } },
    ],
    // ---- Karanlık mahalle ----
    'lamba-bas': [
      { kim: 'zara', yazi: 'Arabam tamirde, merdivenim burada, üç sokak karanlıkta. Nereden başlayalım?' },
      { kim: 'sen', yazi: 'Arabadan. Merdiveni üste bağlarız.' },
      { kim: 'zara', yazi: 'İyi. Yalnız takım çantama dokunma, her şeyin yeri belli.' },
      { sec: [{ yazi: 'Elimi sürmem.', bayrak: { hamurCanta: 'uslu' }, git: 'a' }, { yazi: 'Ne var içinde?', bayrak: { hamurCanta: 'merak' }, git: 'b' }] },
      { etiket: 'a', kim: 'zara', yazi: 'Güzel. Geçen çırak sürdü, saçı hâlâ inmedi.', git: 'son' },
      { etiket: 'b', kim: 'zara', yazi: 'Bir pense, iki kablo, yarım simit. Simidin yeri de belli.' },
    ],
    'lamba-son': [
      { kim: 'zara', yazi: 'Üç sokak da aydınlık. Bak, çocuklar topu yeniden çıkardı.' },
      { kim: 'sen', yazi: 'Merdiveni toplayayım mı?' },
      { kim: 'zara', yazi: 'Topla. Çantaya el sürmedin, çırağım olsan alnından öperdim.', bayrakVarsa: { hamurCanta: 'uslu' } },
      { kim: 'zara', yazi: 'Topla. Çantayı merak etmiştin, simidin yarısı senin olsun.', bayrakVarsa: { hamurCanta: 'merak' } },
      { kim: 'zara', yazi: 'Bu da yol paran. Karanlıkta kalan olursa beni ara.' },
    ],
  },
};
