// "Berfin: B Yüzü" yol hikâyesinin bütün metni (saf veri; three ve DOM yok). Plan: iletisim/berfin-plan.md. Kişiler ve olay kurgudur.
//
// Yüz yüze konuşmalar (KARSILAMA, ARABASIZ, SON) konusma.js biçimindedir, yazılı oynar:
//   konusmaSistemi(ctx).baslat({ ad: 'berfin', sessiz: true, veri: { KISILER, ...KARSILAMA }, durum: {}, sahne, eylemler, bitince })
//   ku: ekrandaki satır (Türkçe) · tr: hep '' (konusma.js uzunluğunu okur, silinmez) · oyuncunun kimliği burada 'oyuncu', YOL içinde 'sen'
//   durum bir nesne olmalı. KARSILAMA: { arabasiz: true } önce yaya geldi, { tekrar: true } hikâye bir kez durup yeniden başlıyor. ARABASIZ: { yine: true } ikinci yaya gelişi
//   kamera çekimleri: 'berfin', 'oyuncu', 'genis' (kasetten gelen çocuk sesi de 'genis' ile gösterilir)
//   SON'da 'cal-son' eylemi (kasetin en sonundaki kayıt) çocuğun satırından hemen önce gelir
//
// YOL: an = güzergâhın oranı (0–1). Yolun ilk yarısı düz, virajlar 0,49'dan sonra başlar; sözler gerçek virajlara göre yerleşti
//   (0,34 hafif kıvrım · 0,49 ilk viraj · 0,52–0,55 iki sert viraj · 0,73 ve 0,89 U dönüşleri · 0,96 son viraj). 'an' değişirse söz yolu tutmaz.
//   secenek: duraktaki satırlardan sonra sorulur; seçilen yazı oyuncunun sözüdür, ardından cevap gelir.
//   eylem satırla birlikte çalışır. 'dur' iki yerde: A'nın sonunda çıt diye; B'nin sonunda sonme (sn) ile yavaşça (kaset dönmeye devam eder).
// Hava, mevsim, saat anılmaz: her zaman doğru kalır.

export const KISILER = {
  berfin: { ad: 'Berfin', renk: '#f3b79c', portre: 'genc' },
  oyuncu: { ad: 'Sen', renk: '#e9e4d8', portre: 'genc' }, // konusma.js'in oyuncu kimliği
  sen: { ad: 'Sen', renk: '#e9e4d8', portre: 'genc' },    // YOL satırlarında
  baba: { ad: 'Cafer', renk: '#f0b64a', portre: 'kasketli' },
  cocuk: { ad: 'Bir çocuk', renk: '#ffdf8f', portre: 'genc' }, // kim olduğunu Berfin söyler
};

// ---- bekleme yeri: arabayla gelince ----
export const KARSILAMA = {
  CUMLELER: {
    k1: { kim: 'berfin', ku: 'Merhaba. Bir şey soracağım, tuhaf kaçacak: arabada radyo açık mı?', tr: '' },
    k1b: { kim: 'berfin', ku: 'Arabayı getirmişsin. İlk soru: radyo açık mı?', tr: '' },
    o1: { kim: 'oyuncu', ku: 'Kapatırım. Ne oldu?', tr: '' },
    o2: { kim: 'oyuncu', ku: 'Açık ama dinlediğim yok.', tr: '' },
    k2: { kim: 'berfin', ku: 'Demin biri durdu, maç dinliyordu. "Kısar mısın" diyemedim, "yanlış oldu" dedim.', tr: '' },
    k3: { kim: 'berfin', ku: 'İyi. Demin birinde maç vardı. Kıs diyemedim, "ben birini bekliyorum" dedim.', tr: '' },
    k4: { kim: 'berfin', ku: 'Kaset dinleyeceğim de. Teyp benden, pilini yeni taktım.', tr: '' },
    k5: { kim: 'berfin', ku: 'Kaset babamın. Minibüsçü Cafer derlerdi, hep bu yolda çalıştı. Geçen kış öldü.', tr: '' },
    o3: { kim: 'oyuncu', ku: 'Başın sağ olsun.', tr: '' },
    k6: { kim: 'berfin', ku: 'Sağ ol. Bak, üstüne ne yazmış: "Saray yolu. Berfin\'le dinlenecek."', tr: '' },
    k7: { kim: 'berfin', ku: 'İstanbul\'da iki kere tuşa bastım, ikisinde de durdurdum. Orası saray yolu değil.', tr: '' },
    o4: { kim: 'oyuncu', ku: 'Niye kendin çıkmıyorsun?', tr: '' },
    k8: { kim: 'berfin', ku: 'Ehliyetim yok. Üç kere girdim, üçüncüde sınavı yapan inip yürüdü.', tr: '' },
    o5: { kim: 'oyuncu', ku: 'Atla, saraya çıkalım.', tr: '' },
    k9: { kim: 'berfin', ku: 'Beni araba tutar, baştan söyleyeyim. Susarsam ondandır, küstüm sanma.', tr: '' },
    // hikâye yarıda durduysa
    t1: { kim: 'berfin', ku: 'Yine sen. Ben de kaseti başa sarıyordum, kalemle. Pil gitmesin.', tr: '' },
    t2: { kim: 'oyuncu', ku: 'Atla, baştan alalım.', tr: '' },
    t3: { kim: 'berfin', ku: 'Bu sefer sonuna kadar gidelim. Parmağım yoruldu.', tr: '' },
  },
  AKIS: {
    giris: (d) => (d.tekrar ? 'tekrar' : 'selam'),
    selam: { soyle: (d) => [d.arabasiz ? 'k1b' : 'k1'], kamera: { k1: 'genis', k1b: 'genis' }, sec: [{ c: 'o1', git: 'kapat' }, { c: 'o2', git: 'acik' }] },
    kapat: { soyle: ['k2'], git: 'kaset' },
    acik: { soyle: ['k3'], git: 'kaset' },
    kaset: { soyle: ['k4', 'k5', 'o3', 'k6', 'k7', 'o4', 'k8', 'o5', 'k9'], kamera: { k9: 'genis' }, son: true },
    tekrar: { soyle: ['t1', 't2', 't3'], kamera: { t1: 'genis' }, son: true },
  },
};

// ---- bekleme yeri: yaya gelince ----
export const ARABASIZ = {
  CUMLELER: {
    a1: { kim: 'berfin', ku: 'Merhaba. Araban var mı? Böyle pat diye sorunca da tuhaf oldu.', tr: '' },
    o1: { kim: 'oyuncu', ku: 'Var, getiririm. Hayırdır?', tr: '' },
    a2: { kim: 'berfin', ku: 'Bir kaset var, yolda dinlenmesi lazım. Ayakta olacak iş değil.', tr: '' },
    a3: { kim: 'berfin', ku: 'Sağ koltuğu boş bir arabayla gel, gerisini anlatırım. Buradayım.', tr: '' },
    a4: { kim: 'berfin', ku: 'Yine yürüyerek gelmişsin. Kaset hâlâ araba istiyor.', tr: '' },
  },
  AKIS: {
    giris: (d) => (d.yine ? 'yine' : 'ilk'),
    ilk: { soyle: ['a1', 'o1', 'a2', 'a3'], kamera: { a1: 'genis' }, son: true },
    yine: { soyle: ['a4'], son: true },
  },
};

// ---- yolda ----
export const YOL = [
  // A yüzü: düz yol, ezgi, Berfin anlatır
  { an: 0.02, yuz: 'a', satirlar: [
    { kim: 'berfin', yazi: 'Teyp kucağımda dursun. Bazen nazlanır, iki kere vuracaksın.', eylem: 'teyp' },
    { kim: 'berfin', yazi: 'Bir, iki. Hah.', duygu: 'mutlu', eylem: 'cal-a' },
  ] },
  { an: 0.07, yuz: 'a', satirlar: [
    { kim: 'berfin', yazi: 'Minibüste hep bu çalardı. Adını sorana "yol havası" derdi.' },
    { kim: 'berfin', yazi: 'Bilmiyorum diyemezdi, hemen bir ad takardı.', duygu: 'mutlu' },
    { kim: 'sen', yazi: 'Berfin\'i de o mu taktı?' },
    { kim: 'berfin', yazi: 'O taktı. Berf, Kurmancîde kar. Minibüsçünün yolunu kapatan şey.' },
  ] },
  { an: 0.14, yuz: 'a', satirlar: [
    { kim: 'berfin', yazi: 'Virajları sesli sayacağım, haberin olsun. Daha var, burası düz.' },
    { kim: 'sen', yazi: 'Niye sayıyorsun?' },
    { kim: 'berfin', yazi: 'Babam sorardı: "Bu yolda kaç viraj var Berfin?"' },
    { kim: 'berfin', yazi: 'Dokuz derdim, "on bir" derdi. On bir derdim, "yedi" derdi.', duygu: 'mutlu' },
  ] },
  { an: 0.215, yuz: 'a', satirlar: [
    { kim: 'sen', yazi: 'Hangisi viraj, hangisi değil, kim karar veriyor?' },
    { kim: 'berfin', yazi: 'Çay bardağı. Ön panele koyardı, kayarsa virajdı.' },
    { kim: 'berfin', yazi: 'Kaymazsa "o viraj değil, yolun canı sıkılmış" derdi.', duygu: 'mutlu' },
  ] },
  { an: 0.285, yuz: 'a', satirlar: [
    { kim: 'berfin', yazi: 'Telefonda "sana kaset yaptım" dedi. "Baba, kaset mi kaldı" dedim.' },
    { kim: 'berfin', yazi: '"Telefondan at" dedim. "Olmaz" dedi, "bu yola göre ölçtüm."' },
    { kim: 'sen', yazi: 'Kaset yola göre ölçülür mü?' },
    { kim: 'berfin', yazi: 'Elinde saatle gidip gelmiştir. Yolcular ne çekti kim bilir.', duygu: 'mutlu' },
  ] },
  { an: 0.35, yuz: 'a', satirlar: [ // 0,34'teki hafif kıvrımın hemen sonrası
    { kim: 'berfin', yazi: 'Az önce azıcık kıvrıldık. Viraj mıydı sence?' },
  ], secenek: [
    { yazi: 'Virajdı.', cevap: [{ kim: 'berfin', yazi: 'Bardak kaymazdı. Ama hatırın kalmasın, yarım yazıyorum.', duygu: 'mutlu' }] },
    { yazi: 'Yolun canı sıkılmış.', cevap: [{ kim: 'berfin', yazi: 'Çabuk kaptın. Ben o farkı öğrenene kadar ilkokul bitti.', duygu: 'mutlu' }] },
  ] },
  { an: 0.42, yuz: 'a', satirlar: [
    { kim: 'berfin', yazi: 'Her yaz "bu sefer gelirim" dedim. Valizi bile çıkarırdım.' },
    { kim: 'berfin', yazi: 'Sonra iş çıkardı. Bazen çıkmazdı, ben çıktı derdim.', duygu: 'uzgun' },
  ], secenek: [
    { yazi: 'Kızar mıydı?', cevap: [{ kim: 'berfin', yazi: 'Keşke kızsaydı. "Olsun, yol bir yere kaçmıyor" derdi.', duygu: 'uzgun' }] },
    { yazi: 'Onu ben de yapıyorum.', cevap: [{ kim: 'berfin', yazi: 'Sana kızmıyorlar mı? Babam "olsun, yol bir yere kaçmıyor" derdi.', duygu: 'uzgun' }] },
  ] },
  { an: 0.503, yuz: 'a', satirlar: [ // ilk gerçek virajın çıkışı
    { kim: 'berfin', yazi: 'Bir. Bu viraj, itiraz istemem.' },
    { kim: 'berfin', yazi: 'Küçükken bu yolda kustum. Bir amcanın şapkasına.' },
    { kim: 'berfin', yazi: 'Babam şapkayı yıkattı, amcadan bir daha yol parası almadı.', duygu: 'mutlu' },
  ] },
  { an: 0.545, yuz: 'a', satirlar: [ // çıt: iki sert virajın içinde
    { kim: 'berfin', yazi: 'Bitti. Düz yol da bitti. Ölçmüş gerçekten.', duygu: 'saskin', eylem: 'dur' },
    { kim: 'berfin', yazi: 'B yüzünde ne var bilmiyorum. Boş da olabilir, ondan beklenir.' },
    { kim: 'sen', yazi: 'Çevir bakalım. Ben çeviremem, virajdayım.' },
    { kim: 'berfin', yazi: 'Çeviriyorum. Elim titriyorsa yoldandır.', eylem: 'cevir' },
  ] },

  // B yüzü: virajlar, babanın sesi
  { an: 0.6, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Bir, iki. Çalışıyor mu bu? Işığı yanmıyor.', eylem: 'cal-b' },
    { kim: 'baba', yazi: 'Neyse, konuşayım. Olmadıysa bir daha konuşurum.' },
    { kim: 'berfin', yazi: 'Babam bu.', duygu: 'saskin' },
  ] },
  { an: 0.648, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Berfin. A yüzünü dinledin mi, yoksa konuştun mu?' },
    { kim: 'baba', yazi: 'Konuşmuşsundur. Düz yolu müziğe ayırmıştım, yazık oldu.' },
    { kim: 'berfin', yazi: 'Arada sustum ama.', duygu: 'mutlu' },
  ] },
  { an: 0.697, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Direksiyonda ben varsam kapat şunu, ağzımdan dinle.' },
    { kim: 'baba', yazi: 'Ben yoksam sürene selam söyle. Sen sürmüyorsundur, biliyorum.' },
    { kim: 'sen', yazi: 'Aleykümselam, Cafer Amca.' },
  ] },
  { an: 0.75, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Adını niye kar koydum, çok sordun. "Sonra" dedim. Sonra, bu işte.' },
    { kim: 'baba', yazi: 'Sen doğdun, üç gün yola çıkmadım. Yolumu kapattın yani.' },
    { kim: 'baba', yazi: 'Dördüncü gün her binene seni anlattım. Erken inen çok oldu.' },
  ] },
  { an: 0.803, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Gelelim virajlara. Kaç tane diye sorup durdum. Bilmiyorum kızım.' },
    { kim: 'baba', yazi: 'Hiç saymadım. O şapkadan sonra uydurdum ben bu işi.' },
    { kim: 'baba', yazi: 'Yola bakan çocuğu araba tutmuyor. Bakasın diye hep "yanlış" dedim.' },
    { kim: 'berfin', yazi: 'Ben bunun için defter tuttum. Defter!', duygu: 'saskin' },
  ] },
  { an: 0.863, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Her yaz gelirim dedin. Ben de her yaz sağ koltuğu sildim.' },
    { kim: 'baba', yazi: 'Sen gelmedin, millet temiz koltukta oturdu. Boşa gitmedi.' },
  ] },
  { an: 0.898, yuz: 'b', satirlar: [
    { kim: 'baba', yazi: 'Yukarı varınca in. Sırtını saraya ver, ovaya dön.' },
    { kim: 'baba', yazi: 'Yolcu beklerken hep oraya bakardım. Evi arama, küçük kalıyor.' },
    { kim: 'baba', yazi: 'Ben burada susuyorum. Sen de bir dene.', eylem: 'dur', sonme: 5 },
  ] },
  { an: 0.97, yuz: 'b', satirlar: [ // son virajın çıkışı; arada yalnız kasetin hışırtısı
    { kim: 'sen', yazi: 'Bence bu sonuncu kesin virajdı.' },
    { kim: 'berfin', yazi: 'Şşt. Adam sus dedi.', duygu: 'mutlu' },
  ] },
];

// ---- varış: seyir yerinde, yüzler ovaya ----
export const SON = {
  CUMLELER: {
    s1: { kim: 'berfin', ku: 'Kaç kere çıktım buraya, hep saraya baktım. Ova arkamdaymış.', tr: '' },
    s2: { kim: 'berfin', ku: 'Evi arama dedi ya, aradım. Üç tane buldum, üçü de bizimki olabilir.', tr: '' },
    o1: { kim: 'oyuncu', ku: 'Teyp hâlâ dönüyor.', tr: '' },
    c1: { kim: 'cocuk', ku: 'Hahaha! Baba, yine şaşırdım! Baştan gidelim, baştan!', tr: '' },
    s3: { kim: 'berfin', ku: 'Bu benim. Altı yaşındayım.', tr: '' },
    s4: { kim: 'berfin', ku: 'Eski kasetin üstüne kaydetmiş, sonunu silmeyi unutmuş.', tr: '' },
    o2: { kim: 'oyuncu', ku: 'Belki unutmamıştır.', tr: '' },
    s5: { kim: 'berfin', ku: 'Unutmuştur. Gözlüğünü gözündeyken arardı o.', tr: '' },
    s6: { kim: 'berfin', ku: 'Al, kaset de teyp de sende kalsın. Bende ezberi var.', tr: '' },
    s7: { kim: 'berfin', ku: 'Bu yoldan geçtikçe çal. Nazlanırsa iki kere vur.', tr: '' },
    o3: { kim: 'oyuncu', ku: 'Sen nasıl döneceksin?', tr: '' },
    s8: { kim: 'berfin', ku: 'Yürüyerek. Virajları sayacağım. Kaç çıktı diye sorma, bana da söyleyen olmadı.', tr: '' },
  },
  AKIS: {
    giris: 'ova',
    ova: { soyle: ['s1', 's2', 'o1'], kamera: { s1: 'genis', o1: 'genis' }, git: 'kayit' },
    kayit: { eylem: 'cal-son', soyle: ['c1', 's3', 's4', 'o2', 's5'], kamera: { c1: 'genis' }, git: 'veda' },
    veda: { soyle: ['s6', 's7', 'o3', 's8'], kamera: { s8: 'genis' }, son: true },
  },
};

// ---- duruma göre tek cümleler (Berfin söyler; dizi içinden biri seçilir) ----
export const LAF = {
  uygunsuz: { // berfin-koltuk.js uygun().neden: LAF.uygunsuz[neden] ?? LAF.uygunsuz.genel (koltuk: yolcu koltuğu yok, arac: arabada değil)
    motor: ['Motorda teybi kim tutacak? Arabayla gelsen olur mu?', 'Ben arkaya otururum da teyp oturmaz. Araba lazım.'],
    traktor: ['Traktörü severim ama kaseti duyamayız. Araban yok mu?', 'Bununla çıkarsak kaset üç kere biter. Arabayla gelsen?'],
    kamyon: ['Buna merdivenle mi biniliyor? Araban varsa onunla gel.', 'Kamyonun sesinden kaseti duyamam. Arabayla gelir misin?'],
    otobus: ['Bir kaset için koca otobüs fazla. Arabayla gelsen?', 'Otobüsten yeni indim, yine mi? Araba yok mu araba?'],
    makine: ['Bununla yol yapılır, yolculuk yapılmaz. Araba lazım.', 'Teyp buna binse ben binemem. Arabayla gel, olur mu?'],
    yuksek: ['Oraya kadar tırmanamam. Daha alçak bir araban yok mu?', 'Buna binene kadar kaset biter. Araba lazım bana, bildiğin araba.'],
    koltuk: ['Tek koltuklu bu. Teyp biner, ben binemem.', 'Bana yer yok burada. Sağ koltuğu olan bir araba lazım.'],
    dolu: ['Sağ koltuk dolu galiba. Boşalınca gel, bana orası lazım.', 'Yanın dolu. İşini bitir, ben buradayım.'],
    arac: ['Araban nerede? Sağ koltuğu boş bir araba lazım.', 'Arabayla gel, gerisi kolay.'],
    genel: ['Bu olmaz gibi. Sağ koltuğu boş bir araba lazım.', 'Başka araban varsa onunla gel. Ben beklerim.'],
  },
  mesgul: ['Elinde iş var galiba. Bitir gel, ben buradayım.', 'İşini gör önce. Kaset bunca zaman bekledi, bekler.'], // başka görev ya da iş sürüyor
  bekliyor: ['Ben buradayım, acelem yok.', 'Kaset de burada, ben de.', 'Biraz daha dolan istersen, beklerim.'],
  yavas: ['Babam da ağır giderdi ama bu kadar değil.', 'Bu hızla pil yetmez.', 'Yanımızdan yaya geçerse üzülürüm.'],
  hizli: ['Yavaş. Teyp kayıyor.', 'Beni araba tutar demiştim, hatırlatayım.', 'Acelemiz yok ki. Kaset kendi hızında dönüyor.'],
  hizliSonra: ['Şapkan var mı? Yok. O zaman yavaş.', 'Bardak olsa çoktan yere düşmüştü.'], // yalnız şapka anlatıldıktan sonra (oran > 0,54)
  carpma: ['Ben iyiyim. Teyp de iyi. Devam.', 'Ehliyetten kalan bendim, hatırlatırım.', 'Babam olsa inip özür dilerdi, duvardan bile.', 'Bunu viraj saymıyorum.'],
  saptin: ['Saray bu tarafta değildi sanki.', 'Gezelim, olur. Ama kaset öbür yola göre ölçülmüş.', 'Bu yolu bilmiyorum. Babam da bilmezdi, ad takardı.'],
  dondun: ['Hah, yol bu.', 'Döndük. Kaset de rahatladı.'],          // sapıp yeniden yola girince
  indin: ['Kaseti durdurdum. Buradayım.', 'Git gel, ben teybin başındayım.', 'Kaçtıysan söyle, darılmam. Darılırım da belli etmem.'],
  bindin: ['Geldin. Basıyorum tuşa.', 'Hadi, kaldığımız yerden.'], // inip yeniden binince
  bozuldu: ['Bugün olmadı. Kaseti başa sarar, yerimde beklerim.', 'Kalsın bugün. Ben aynı yerdeyim, kaset de.'],
};

// ---- ekrandaki yazılar ({tus}: kod tuşun adını koyar) ----
export const EKRAN = {
  ad: 'Berfin: B Yüzü',
  harita: 'Berfin',
  bolum: { // ekran.bolum(ust, ad)
    acilis: { ust: 'Yol hikâyesi', ad: 'B Yüzü' },
    a: { ust: 'A yüzü', ad: 'Yol havası' },
    b: { ust: 'B yüzü', ad: 'Berfin\'le dinlenecek' },
    son: { ust: 'Kasetin sonu', ad: 'Ova' },
  },
  hedefler: {
    git: 'Yol kenarında bekleyen Berfin\'e uğra',
    dur: 'Berfin\'in yanında dur',
    araba: 'Sağ koltuğu boş bir arabayla gel',
    biniyor: 'Berfin biniyor, bekle',
    yol: 'İshak Paşa Sarayı\'na çık',
    geri: 'Arabaya dön, Berfin bekliyor',
    sapti: 'Saray yoluna dön',
    park: 'Saray meydanının yanında dur',
    in: 'Arabadan in',
    seyir: 'Berfin\'in yanına yürü',
  },
  ipucu: {
    secim: '1 ya da 2 ile cevap ver', secimMobil: 'Cevabına dokun',
    cal: '{tus} · Kaseti çal', kapat: '{tus} · Kaseti kapat',
    calMobil: 'Kaseti çal', kapatMobil: 'Kaseti kapat',
  },
  kaset: { ad: 'Saray yolu', etiket: 'Saray yolu. Berfin\'le dinlenecek.', a: 'A yüzü', b: 'B yüzü', son: 'Kasetin sonu', cevir: 'Kaset çevriliyor', durdu: 'Kaset durdu' },
  odul: { ust: 'Kaset senin', ad: 'Saray yolu', yazi: 'Kaset ve pilli teyp artık arabanda. İstediğin zaman çal, istediğin zaman kapat.' },
  durum: {
    mesgul: 'Önce elindeki işi bitir, Berfin bekler',
    durdu: 'Hikâye durdu. Berfin yol kenarına döndü.',
    yeniden: 'Yeniden başlamak için Berfin\'in yanında dur',
    birak: 'Hikâyeyi bırak', birakSor: 'Hikâyeyi bırakmak için bir daha bas',
    acilamadi: 'Hikâye şimdi açılamadı, sonra yeniden uğra',
  },
};
