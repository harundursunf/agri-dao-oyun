// Ağrı Merkez'in görevleri (telefondaki Görevler sekmesi): Duruşmaya yetiş · Kan kutusu · Dede nerede? · Uçak kaçmasın.
// Biçim: hikaye-motor.js'in başı, "İLÇE GÖREVLERİ". Denetim: node araclar/hikaye-denetle.mjs merkez. Kişiler uydurma, yerler gerçek.
export const GOREV = {
  ilce: 'merkez',
  kisiler: {
    'jiyan-tel': { ad: 'Avukat Jiyan', is: 'Avukat', renk: '#b9c4e6', telefon: true },
    jiyan: { ad: 'Avukat Jiyan', is: 'Avukat', govde: 7, boya: ['#2f3442', '#23252c', null], renk: '#b9c4e6', yer: { x: -19, z: 98.8, yon: 0 } }, // adliyenin kapısı
    omer: { ad: 'Kargocu Ömer', is: 'Otogarda kargocu', govde: 5, boya: ['#b5722e', '#33373f', null], renk: '#f0b878', yer: { x: -4001, z: 670.1, yon: 3.14 } },
    'melike-tel': { ad: 'Doktor Melike', is: 'Doktor', renk: '#a9dcd2', telefon: true },
    melike: { ad: 'Doktor Melike', is: 'Doktor', govde: 7, boya: ['#e9eef0', '#3d5a63', null], renk: '#a9dcd2', yer: { x: -10, z: -268.6, yon: 3.14 } },
    berivan: { ad: 'Hemşire Berivan', is: 'Kan merkezinde hemşire', govde: 6, boya: ['#5f8f9c', '#3a4650', '#e6eceb'], renk: '#9cc9e0', yer: { x: -4161.2, z: 367.2, yon: -2.88 } },
    pinar: { ad: 'Pınar', is: 'Haydar Dede\'nin torunu', renk: '#f0a8b8', telefon: true },
    muslum: { ad: 'Pazarcı Müslüm', is: 'Sebzeci', govde: 2, boya: ['#7d5a3a', '#3b3a38', null], renk: '#d9c07a', yer: { x: 305, z: 421.5, yon: 0 } },
    umut: { ad: 'Umut', is: 'Lise öğrencisi', govde: 3, boya: ['#4a6fa5', '#2e3138', null], renk: '#8fc1f0', yer: { x: -1285.3, z: 176, yon: -1.31 } },
    haydar: { ad: 'Haydar Dede', is: 'Satrançta yenilmez', govde: 1, boya: ['#6b6152', '#3a3632', null], renk: '#e3cf9c', yer: { x: -4840.9, z: -311.9, yon: -0.52 } },
    rojda: { ad: 'Rojda', is: 'Robot yarışmacısı', govde: 7, boya: ['#8a3f5c', '#30343d', null], renk: '#f29cc0', yer: { x: 140, z: 109.8, yon: 3.14 } },
    sami: { ad: 'Tamirci Sami', is: 'Telefon tamircisi', govde: 5, boya: ['#4f7a52', '#2f333b', null], renk: '#b4dd8f', yer: { x: 224.4, z: 208.2, yon: -2.62 } },
  },
  yerler: {
    adliye: { x: -20, z: 103.8, ad: 'Adalet Sarayı', r: 15 },
    egitim: { x: -4162.1, z: 363.8, ad: 'Eğitim ve Araştırma Hastanesi', r: 14 },
    kadin: { x: -10, z: -272.1, ad: 'Kadın ve Çocuk Hastanesi', r: 14 },
    tahta: { x: -4839.6, z: -314, ad: 'Satranç tahtası' },
    'dede-ev': { x: -709, z: -292.6, ad: 'Haydar Dede\'nin evi', r: 14 },
    carsi: { x: 140, z: 105.8, ad: 'Cumhuriyet Caddesi', r: 13 },
    havaalani: { x: -2500.2, z: 7245.1, ad: 'Havalimanı', r: 16 },
    'havaalani-kisi': { x: -2497.8, z: 7244.4, yon: -1.31 },
  },
  gorevler: [
    {
      id: 'merkez-is-1', ad: 'Duruşmaya yetiş', veren: 'jiyan-tel', ozet: 'Kaz davasının dosyası otogarda kaldı. Duruşma başlamadan adliyeye getir.', odul: 750,
      adimlar: [
        { tur: 'telefon', kisi: 'jiyan-tel', konusma: 'durusma-cagri' },
        { tur: 'konus', kisi: 'omer', konusma: 'durusma-kargo', yazi: 'Otogarda Kargocu Ömer\'i bul' },
        {
          tur: 'git', yer: 'adliye', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.15, yazi: 'Dosyayı Adalet Sarayı\'na yetiştir',
          sohbet: [
            { kim: 'sen', yazi: 'Bir kaz için bu kadar acele ettiğimi dayım görse...' },
            { ara: 20, kim: 'sen', yazi: 'Görse, "kaz gelecek yerden tavuk esirgenmez" derdi.' },
          ],
        },
        { tur: 'konus', kisi: 'jiyan', konusma: 'durusma-son' },
      ],
    },
    {
      id: 'merkez-is-2', ad: 'Kan kutusu', veren: 'melike-tel', ozet: 'İki hastane arasında bir kutu kan var. Hem zamanında hem sarsmadan götür.', odul: 800,
      odulSec: [{ bayrakVarsa: { 'merkez-is-2-memnun': true }, odul: 950, neden: 'Kutu hiç sarsılmadı: +150 ₺' }],
      adimlar: [
        { tur: 'telefon', kisi: 'melike-tel', konusma: 'kan-cagri' },
        { tur: 'konus', kisi: 'berivan', konusma: 'kan-teslim', yazi: 'Eğitim ve Araştırma Hastanesi\'nde Berivan\'ı bul' },
        { tur: 'yukle', yer: 'egitim', yuk: { tur: 'koli', adet: 1, ad: 'kan kutusu' }, eylem: 'Kan kutusunu bagaja koy', sn: 3 },
        {
          tur: 'git', yer: 'kadin', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.25, memnuniyet: true, sarsinti: 3, yazi: 'Kan kutusunu sarsmadan yetiştir',
          sohbet: [{ kim: 'sen', yazi: 'Hızlı giden değil, düzgün giden yetişir. Dayım bunu kornaya yazdıracaktı.' }],
        },
        { tur: 'bosalt', yer: 'kadin', eylem: 'Kutuyu uzat', sn: 2 },
        { tur: 'konus', kisi: 'melike', konusma: 'kan-son' },
      ],
    },
    {
      id: 'merkez-is-3', ad: 'Dede nerede?', veren: 'pinar', ozet: 'Haydar Dede "iki dakikaya dönerim" deyip çıktı. Sora sora bul, evine götür.', odul: 1100,
      adimlar: [
        { tur: 'telefon', kisi: 'pinar', konusma: 'dede-cagri' },
        { tur: 'konus', kisi: 'muslum', konusma: 'dede-pazar', yazi: 'Kapalı Sebze Pazarı\'nda sor' },
        { tur: 'konus', kisi: 'umut', konusma: 'dede-bahce', yazi: 'Millet Bahçesi\'nde sor' },
        { tur: 'konus', kisi: 'haydar', konusma: 'dede-bulundu', yazi: 'Üniversiteye git, Haydar Dede\'yi ara' },
        { tur: 'bekle', yer: 'tahta', kip: 'yaya', r: 7, sn: 8, yazi: 'Son hamle: sessizce bekle', bitince: { soz: { kim: 'haydar', yazi: 'Şah ve mat! Hocam, bunu sınavda sorarsın.' } } },
        {
          tur: 'yolcu', kisi: 'haydar', yer: 'dede-ev', yazi: 'Haydar Dede\'yi evine götür',
          sohbet: [
            { kim: 'haydar', yazi: 'Hocanın atı güzeldi. Ama at güzel diye oyun kazanılmaz.' },
            { ara: 25, kim: 'sen', yazi: 'Torunun seninle oynamıyor mu?' },
            { kim: 'haydar', yazi: 'Oynuyor. Yenilince bulaşığı bana yıkatıyor, yenince de.' },
            { ara: 40, kim: 'haydar', yazi: 'Sen oynar mısın?' },
            { kim: 'sen', yazi: 'Ben yol oynarım.' },
            { kim: 'haydar', yazi: 'Aynı oyun. Karşındakini düşünmeden hamle yapılmaz.' },
          ],
        },
        { tur: 'telefon', kisi: 'pinar', konusma: 'dede-son' },
      ],
    },
    {
      id: 'merkez-is-4', ad: 'Uçak kaçmasın', veren: 'rojda', ozet: 'Rojda ile robotu Paytak\'ı havalimanına götür. Önce Paytak\'ın pilini al.', odul: 850,
      adimlar: [
        { tur: 'konus', kisi: 'rojda', konusma: 'ucak-yola' },
        { tur: 'yukle', yer: 'carsi', yuk: { tur: 'koli', adet: 1, ad: 'robot kutusu' }, eylem: 'Paytak\'ı bagaja koy', sn: 3 },
        { tur: 'yolcu', kisi: 'rojda', bitince: { soz: { kim: 'rojda', yazi: 'Dur, pil! Paytak\'ın pili tamircide şarjda kaldı!' } } },
        { tur: 'konus', kisi: 'sami', konusma: 'ucak-pil', yazi: 'Tamirci Sami\'den pili al' },
        {
          tur: 'indir', kisi: 'rojda', yer: 'havaalani', inis: 'havaalani-kisi', sure: 'oto', bolluk: 1.15, yazi: 'Rojda\'yı uçağa yetiştir',
          sohbet: [
            { kim: 'rojda', yazi: 'Geçen yıl sondan üçüncü olduk. Paytak pistin ortasında durup seyirciyi seyretti.' },
            { kim: 'sen', yazi: 'Bu yıl?' },
            { kim: 'rojda', yazi: 'Bu yıl onu çarşıda gezdirdim, kalabalığa alıştı. Bir de simitçiye.' },
            { ara: 40, kim: 'rojda', yazi: 'Babam "robot yapacağına sandalye yap" diyordu.' },
            { kim: 'rojda', yazi: 'Şimdi komşulara robotu o anlatıyor. "Yakında çayı da getirecek" diyor.' },
          ],
        },
        { tur: 'bosalt', yer: 'havaalani', eylem: 'Paytak\'ı indir', sn: 3 },
        { tur: 'konus', kisi: 'rojda', konusma: 'ucak-son' },
      ],
    },
  ],
  konusmalar: {
    // ---- Duruşmaya yetiş ----
    'durusma-cagri': [
      { kim: 'jiyan-tel', yazi: 'Alo, ben Avukat Jiyan. Duruşmam var, dosyam Erzurum\'dan otobüsle geldi.' },
      { kim: 'sen', yazi: 'Dosya şimdi nerede?' },
      { kim: 'jiyan-tel', yazi: 'Otogarda, Kargocu Ömer\'de. Ben adliyenin kapısında boş elle duruyorum.' },
      { kim: 'sen', yazi: 'Ne davası bu?' },
      { kim: 'jiyan-tel', yazi: 'Kaz davası. İki komşu bir kazı paylaşamıyor. Kaz da arabada bekliyor.' },
    ],
    'durusma-kargo': [
      { kim: 'omer', yazi: 'Kaz dosyası senin mi? Sabahtan beri içinden ses gelecek diye bekliyorum.' },
      { kim: 'sen', yazi: 'İçinde kâğıt var, kaz yok.' },
      { kim: 'omer', yazi: 'Olsun, ben yine de zarfın ağzını araladım. Nefes alsın diye.' },
      { sec: [{ yazi: 'Kapatalım, açmadan götüreyim.', bayrak: { merkezDosya: 'kapali' }, git: 'a' }, { yazi: 'Resmi var mı, bir bakayım.', bayrak: { merkezDosya: 'bakti' }, git: 'b' }] },
      { etiket: 'a', kim: 'omer', yazi: 'Doğrusu o. Koş, adliyede saat ileri gider.', git: 'son' },
      { etiket: 'b', kim: 'omer', yazi: 'Var, bak. Gözlerinin içine bakıyor. Bu kaz suçsuz.' },
    ],
    'durusma-son': [
      { kim: 'jiyan', yazi: 'Yetiştin! Bir dakika daha geçse savunmayı ezberden yapacaktım.' },
      { kim: 'sen', yazi: 'Ezberinde ne var?' },
      { kim: 'jiyan', yazi: '"Sayın hâkim, kaz masumdur." Gerisi dosyada.' },
      { kim: 'jiyan', yazi: 'Zarfı kapatmışsın bile. Senden iyi kâtip olur.', bayrakVarsa: { merkezDosya: 'kapali' } },
      { kim: 'jiyan', yazi: 'Resmine baktın, değil mi? Herkes bakıyor. Sonunda kazı ben alacağım.', bayrakVarsa: { merkezDosya: 'bakti' } },
      { kim: 'sen', yazi: 'Kaz ne durumda?' },
      { kim: 'jiyan', yazi: 'Haber geldi: komşular kapıda barışmış. Kaz bir hafta onda, bir hafta bunda.' },
      { kim: 'jiyan', yazi: 'Barış kâğıdı da bu dosyaya girecek. İyi ki getirdin, al yol paranı.' },
    ],
    // ---- Kan kutusu ----
    'kan-cagri': [
      { kim: 'melike-tel', yazi: 'Alo, Kadın ve Çocuk Hastanesi\'nden Doktor Melike. Bize iki torba kan gerekiyor.' },
      { kim: 'sen', yazi: 'Kan nerede?' },
      { kim: 'melike-tel', yazi: 'Eğitim ve Araştırma Hastanesi\'nde hazır. Bizim araç başka hastaya çıktı.' },
      { kim: 'sen', yazi: 'Ben getiririm.' },
      { kim: 'melike-tel', yazi: 'Çabuk ama sakin. Kan sarsılmayı sevmez, sert fren yapma.' },
    ],
    'kan-teslim': [
      { kim: 'berivan', yazi: 'Kutu hazır, içi soğuk. Kapağını açma, soğuğunu kendi saklar.' },
      { kim: 'sen', yazi: 'Bagaja mı koyayım?' },
      { kim: 'berivan', yazi: 'Bagajın köşesine. Yanına ağır bir şey koyma, yolda tek yolcun bu.' },
      { kim: 'berivan', yazi: 'Kutuyu aldığın an saat başlıyor. Haydi, yolun açık olsun.' },
    ],
    'kan-son': [
      { kim: 'melike', yazi: 'Zamanında geldin, kutu da hiç sarsılmamış. Eline sağlık.', bayrakVarsa: { 'merkez-is-2-memnun': true } },
      { kim: 'melike', yazi: 'Zamanında geldin. Kutu biraz sarsılmış ama torbalar sağlam, kullanırız.', bayrakVarsa: { 'merkez-is-2-memnun': false } },
      { kim: 'sen', yazi: 'Hasta nasıl?' },
      { kim: 'melike', yazi: 'Anne iyi olacak. Bebek de az önce bağırdı, bütün kat duydu.' },
      { kim: 'melike', yazi: 'Aile sordu: "Kanı getiren kimdi?"' },
      { sec: [{ yazi: 'Selamımı söyle, yeter.', git: 'a' }, { yazi: 'Adımı söyle, belki bebeğe koyarlar.', git: 'b' }] },
      { etiket: 'a', kim: 'melike', yazi: 'Söylerim. Kapıdan içeri giren ilk selam seninki olacak.', git: 'son' },
      { etiket: 'b', kim: 'melike', yazi: 'Söyledim bile. "Bir düşünelim" dediler, kibar insanlar.' },
    ],
    // ---- Dede nerede? ----
    'dede-cagri': [
      { kim: 'pinar', yazi: 'Alo, kolay gelsin. Dedem "iki dakikaya dönerim" dedi, üç saat oldu.' },
      { kim: 'sen', yazi: 'Telefonu yok mu?' },
      { kim: 'pinar', yazi: 'Var. Mutfakta şarjda, şu an ona bakıyorum.' },
      { kim: 'sen', yazi: 'Nereye gitmiş olabilir?' },
      { kim: 'pinar', yazi: 'Kapalı Sebze Pazarı\'ndan başla. Domates beğenmemeye oraya gider.' },
    ],
    'dede-pazar': [
      { kim: 'sen', yazi: 'Haydar Dede\'yi gördün mü?' },
      { kim: 'muslum', yazi: 'Görmez miyim! Yarım saat domates seçti, bir tane aldı.' },
      { kim: 'muslum', yazi: 'Sonra "satranç oynayan var mı?" dedi. Burada yalnız okey var, küstü gitti.' },
      { kim: 'sen', yazi: 'Nereye?' },
      { kim: 'muslum', yazi: 'Millet Bahçesi\'ne. Bankta boş tahta görünce dayanamaz.' },
    ],
    'dede-bahce': [
      { kim: 'sen', yazi: 'Burada satranç oynayan bir dede gördün mü?' },
      { kim: 'umut', yazi: 'Gördüm. Beni dört hamlede yendi, sonra "üzülme, gençsin" dedi.' },
      { kim: 'umut', yazi: 'Arkadaşımı da yendi. Sırada bekleyen iki kişi kaçtı.' },
      { kim: 'sen', yazi: 'Şimdi nerede?' },
      { kim: 'umut', yazi: '"Bana hoca lazım" deyip üniversiteye gitti. Dolmuşta şoförü de yenmiştir.' },
    ],
    'dede-bulundu': [
      { kim: 'sen', yazi: 'Haydar Dede! Torunun seni arıyor.' },
      { kim: 'haydar', yazi: 'Şşş. Karşımdaki profesör. Yirmi dakikadır aynı ata bakıyor.' },
      { kim: 'sen', yazi: 'Torunun üç saattir bekliyor.' },
      { kim: 'haydar', yazi: 'İki dakika demiştim, daha dolmadı. Bir hamlem kaldı, sessiz ol.' },
    ],
    'dede-son': [
      { kim: 'pinar', yazi: 'Geldi! Elinde bir domates, "pazardan geliyorum" diyor.' },
      { kim: 'sen', yazi: 'Üniversiteden geliyor. Profesörü mat etti.' },
      { kim: 'pinar', yazi: 'Ben de diyorum niye "sayın hocam" diye geziyor evde.' },
      { kim: 'pinar', yazi: 'Yol paranı yolladım. Yarın kapıya satranç tahtası koyuyorum, uzağa gidemesin.' },
    ],
    // ---- Uçak kaçmasın ----
    'ucak-yola': [
      { kim: 'rojda', yazi: 'Merhaba! Ankara\'da robot yarışması var, uçağım az sonra. Kutudaki de Paytak.' },
      { kim: 'sen', yazi: 'Paytak kim?' },
      { kim: 'rojda', yazi: 'Robotum. Çizgiyi izliyor, engel görünce duruyor. Bazen de küsüyor.' },
      { kim: 'sen', yazi: 'Bagaja koyalım, bin.' },
      { kim: 'rojda', yazi: 'Yan yatırma ama, başı dönüyor.' },
    ],
    'ucak-pil': [
      { kim: 'sami', yazi: 'Paytak\'ın pili mi? Doldu, geceden beri dükkânı aydınlatıyor.' },
      { kim: 'sen', yazi: 'Uçağa yetişeceğiz.' },
      { kim: 'sami', yazi: 'Al, koş. Paytak\'a da söyle: geçen gün çorabımı kovaladı, kırgın değilim.' },
    ],
    'ucak-son': [
      { kim: 'rojda', yazi: 'Yetiştik! Uçak orada duruyor, beni bekler gibi.' },
      { kim: 'sen', yazi: 'Paytak uçaktan korkar mı?' },
      { kim: 'rojda', yazi: 'Sordum, ışığı yeşil yandı. Yeşil "hazırım" demek.' },
      { sec: [{ yazi: 'Kazanın da gelin.', git: 'a' }, { yazi: 'Paytak\'a iyi bak.', git: 'b' }] },
      { etiket: 'a', kim: 'rojda', yazi: 'Kazanırsak ilk turu senin arabanın etrafında atacak.', git: 'yol' },
      { etiket: 'b', kim: 'rojda', yazi: 'O bana bakıyor zaten. Geçen gece üstümü örttü. Yani çarptı ama niyeti iyiydi.', git: 'yol' },
      { etiket: 'yol', kim: 'rojda', yazi: 'Yol paran burada. Arkamızdan su dökersin, âdettir. Yalnız Paytak\'a değmesin!' },
    ],
  },
};
