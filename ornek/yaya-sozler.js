// Sokaktaki yayaların kendi aralarındaki kısa sohbetleri (yaya-sohbet.js okur). Kişiler ve olaylar kurgu; gerçek kişi, işletme, siyaset, kavga yok.
// Satırlar sırayla konuşulur: ilk satır A, ikinci B, üçüncü (n: 3 ise C, değilse yine A) … Yazı kısa: en çok 58 harf.
//   m: mevsim ('kis yaz ilkbahar sonbahar') · h: hava ('acik bulutlu yagmur kar sis') · s: [başlangıç saati, bitiş); 24'ü aşan bitiş geceyi geçer (28: sabah 4) · i: ilçe kodları · n: kişi sayısı (yoksa 2; üç kişilikler yalnız üçlüde)
//   is: çalışanın işi (yalnız KOLAY)
//   {h}: karşıdakine seslenme (abi, abla, dayı, yeğenim, komşu); seslenmesi gerekmeyen satıra yazılmaz.

// Karşılaşınca: iki ya da üç satır. Kürtçe yalnız yaygın selamlar (Kurmancî).
export const SELAM = [
  { t: ['Selam {h}, nasılsın?', 'İyiyim, sağ ol. Sen nasılsın?', 'Şükür, koşturuyoruz.'] },
  { t: ['Ooo {h}, nerelerdesin?', 'Buralardayım, iş güç işte.'] },
  { t: ['Kolay gelsin {h}.', 'Sağ ol, sana da kolay gelsin.'] },
  { t: ['{h}, az daha görmeden geçiyordum!', 'Dalgınsın bugün, hayırdır?'] },
  { t: ['Merhaba {h}, evdekiler nasıl?', 'İyiler, selamları var.'] },
  { t: ['Günaydın {h}.', 'Günaydın, hayırlı sabahlar.'], s: [5, 11] },
  { t: ['Hayırlı sabahlar {h}, erkencisin.', 'Erken kalkan yol alır.'], s: [5, 9] },
  { t: ['İyi akşamlar {h}.', 'İyi akşamlar, eve mi böyle?'], s: [17, 24] },
  { t: ['Hayırlı akşamlar {h}.', 'Hayırlı akşamlar.'], s: [17, 24] },
  { t: ['Rojbaş!', 'Rojbaş, çawa yî?', 'Baş im, spas.'], s: [6, 17] },
  { t: ['Silav, çawa yî?', 'Baş im, spas.'] },
  { t: ['Êvarbaş!', 'Êvarbaş, çawa yî?', 'Baş im, spas.'], s: [17, 24] },
];

// Tenha sokakta biri durup ötekini beklemişse: ilk söz gelenin
export const BULUSMA = [
  { t: ['Beklettim mi {h}?', 'Yok, seni görünce durdum.'] },
  { t: ['Uzaktan tanıdım seni {h}.', 'Ben de. Yürüyüşün değişmemiş.'] },
  { t: ['Hayırdır {h}, kimi bekliyorsun?', 'Seni. Selamsız geçmeyeyim dedim.'] },
  { t: ['Nefes nefese kaldım.', 'Acele etme, buradayım.'] },
  { t: ['İyi ki gördüm seni {h}.', 'Ben de sana gelecektim.'] },
];

// Ayrılırken: bir ya da iki satır
export const VEDA = [
  { t: ['Hadi görüşürüz.', 'Görüşürüz, selam söyle.'] },
  { t: ['Bana müsaade.', 'Müsaade senin.'] },
  { t: ['Geç kaldım, kaçtım ben.', 'Kolay gelsin.'] },
  { t: ['Evdekilere selam.', 'Aleykümselam, söylerim.'] },
  { t: ['Bir çaya beklerim.', 'Gelirim, söz.'] },
  { t: ['Kendine iyi bak {h}.', 'Sen de.'] },
  { t: ['Hadi hayırlı işler.', 'Sana da.'] },
  { t: ['İyi geceler {h}.', 'İyi geceler.'], s: [20, 28] },
  { t: ['Bi xatirê te.', 'Oxir be.'] },
];

// Yoldan geçen → çalışan (yaya-is.js). is: 'supur kurek koli tezgah cay'; yoksa hepsine uyar
export const KOLAY = [
  { t: ['Kolay gelsin {h}.', 'Sağ ol {h}.'] },
  { t: ['Kolay gelsin.', 'Eyvallah, sağ ol.'] },
  { t: ['Kolay gelsin, çok mu kaldı?', 'Az kaldı, bitiyor.'], is: 'supur kurek koli' },
  { t: ['Hayırlı işler {h}.', 'Sana da hayırlı günler.'], is: 'tezgah cay' },
  { t: ['Eline sağlık, tertemiz olmuş.', 'Kapının önü evin yüzüdür.'], is: 'supur' },
  { t: ['Süpürge iyi süpürüyor.', 'Süpürge değil, kol süpürüyor.'], is: 'supur' },
  { t: ['Kar bitmiyor {h}.', 'Ben kürüyorum, o yağıyor.'], is: 'kurek', h: 'kar' },
  { t: ['Bizim kapıyı da küre bari.', 'Çayı koy, geliyorum.'], is: 'kurek' },
  { t: ['Ağır mı {h}?', 'Alıştık, sağ ol.'], is: 'koli' },
  { t: ['Taze mi bunlar?', 'Sabah geldi, seç beğen al.'], is: 'tezgah' },
  { t: ['Bir çay da bana {h}.', 'Dönüşte getiririm.'], is: 'cay' },
];

export const SOHBET = [
  // ---- hava, mevsim ----
  { t: ['Bu kar daha durmaz.', 'Durmasın, tarlaya bereket.', 'Doğru da, damı kim küreyecek?', 'Sen kürersin, ben çay koyarım.'], h: 'kar' },
  { t: ['Yollar buz, dikkat et.', 'Sabah bir kaydım, zor tutundum.', 'Küçük adım at, penguen gibi.'], m: 'kis' },
  { t: ['Musluk yine donmuş.', 'Akşamdan ince ince akıtacaksın.', 'Akıttım. O da dondu.'], m: 'kis' },
  { t: ['Soba yandı mı?', 'Yandı da ev daha ısınmadı.', 'Bize gelin, bizimki fırın gibi.'], m: 'kis', s: [6, 12] },
  { t: ['Tezek yetecek mi bahara?', 'Yeter. Yetmezse komşu var.', 'Komşu dediğin ben miyim?', 'Başka kim olacak?'], m: 'kis' },
  { t: ['Eldivenin teki kayıp.', 'Bende de bir tek var, sağ mı sol mu?', 'Sol.', 'Bendeki de sol.'], m: 'kis' },
  { t: ['Karlar eriyor, her yer çamur.', 'Çamur iyidir, bahar geldi demek.'], m: 'ilkbahar' },
  { t: ['Kuzular başladı mı?', 'Başladı. Dün gece iki tane.', 'Hayırlı olsun, uyku yok artık.'], m: 'ilkbahar' },
  { t: ['Yaylaya ne zaman çıkıyorsunuz?', 'Otlar bir boy atsın, sonra.'], m: 'ilkbahar' },
  { t: ['Bahçeyi belledin mi?', 'Belledim, belim de gitti.', 'Bel gider, domates kalır.'], m: 'ilkbahar' },
  { t: ['Gündüz yanıyoruz, gece yorgan arıyoruz.', 'Yayla havası bu, hırkasız çıkma.'], m: 'yaz' },
  { t: ['Ot biçildi mi?', 'Biçildi, balyası kaldı.', 'Cumartesi gelirim, el veririm.', 'Gel, ayranı benden.'], m: 'yaz' },
  { t: ['Bu yaz gurbetçi çok.', 'Fırında sıra var, oradan belli.'], m: 'yaz' },
  { t: ['Karpuz aldım, taşı taşı bitmiyor.', 'Kes şurada, hafiflesin.'], m: 'yaz' },
  { t: ['Peynir bastınız mı?', 'İki bidon. Otlusu da var.', 'Yolum düşer artık size.'], m: 'yaz sonbahar' },
  { t: ['Kışlığı hazırladın mı?', 'Un tamam, patates tamam, odun yarım.', 'Yarım odunla kış geçmez.'], m: 'sonbahar' },
  { t: ['Tepeye ilk kar düşmüş.', 'Gördüm. Mont dolaptan çıktı.'], m: 'sonbahar' },
  { t: ['Patates bu sene nasıl?', 'İri, maşallah. Biri bir tencere.'], m: 'sonbahar' },
  { t: ['Şemsiyeyi evde unuttum.', 'Şemsiye zaten hep evde durur.', 'Yağmur da hep dışarıda.'], h: 'yagmur' },
  { t: ['Yağmur tam zamanında geldi.', 'Çamaşırı astığım gün gelir hep.'], h: 'yagmur' },
  { t: ['Sis var, karşıyı göremiyorum.', 'Ben de seni sesinden tanıdım.'], h: 'sis' },
  { t: ['Güneş çıktı, içim açıldı.', 'Çık çık, yüzün renk görsün.'], h: 'acik', s: [8, 17] },
  { t: ['Bulut toplanıyor, yağar mı?', 'Dizim ağrıyor, yağar.', 'Senin diz hava durumundan iyi.'], h: 'bulutlu' },

  // ---- çay, sofra, pazar ----
  { t: ['Çay içtin mi?', 'İçtim ama yine içerim.', 'Hadi o zaman, benden.', 'Şeker senden, sohbet benden.'] },
  { t: ['Kıtlama mı içiyorsun hâlâ?', 'Şekeri atarsam çayın tadı kaçar.', 'Dişin de kaçar öyle.'] },
  { t: ['Pazardan mı böyle?', 'Pazardan. Bir şey almayacaktım.', 'Torba öyle demiyor.'], s: [8, 19] },
  { t: ['Domates kaça olmuş?', 'Sorma, ben biberle anlaştım.'], s: [8, 19] },
  { t: ['Ekmek sıcak mı?', 'Sıcak. Yarısını yolda yedim.', 'Öbür yarısı eve varmaz.'], s: [6, 20] },
  { t: ['Akşama ne pişiyor?', 'Ayran aşı. Fazlası var, gel.', 'Tabağımı alıp geliyorum.'], s: [14, 20] },
  { t: ['Bal aldın mı bu sene?', 'Aldım, petekli. Çocuklar saklıyor.', 'Çocuklar mı, sen mi?'] },
  { t: ['Borcumu unuttum sanma.', 'Unutmadım ki, deftere yazdım.', 'Defteri kaybetsen?', 'İki defter tutuyorum.'] },
  { t: ['Kahvaltıya kim çağırdı seni?', 'Kimse. Kokuyu takip ettim.'], s: [6, 11] },

  // ---- yol, araba ----
  { t: ['Araba çalışmadı bu sabah.', 'Akü mü?', 'Akü. İttik, üç kişi yetmedi.', 'Beni çağırsaydın dört olurdu.'], m: 'kis sonbahar' },
  { t: ['Köy minibüsü geçti mi?', 'Daha geçmedi. Geçse duyardık.', 'Doğru, kornası köyden gelir.'], s: [6, 19] },
  { t: ['Zinciri taktın mı?', 'Taktım. Sonra yol açılmış.', 'Hep öyle olur.'], m: 'kis' },
  { t: ['Ehliyet işi ne oldu?', 'Yazılı tamam, direksiyon kaldı.', 'Asıl araba orada başlıyor.'] },
  { t: ['Yeni araba hayırlı olsun.', 'Yeni değil, yıkadım.'] },
  { t: ['Nereye bıraktın arabayı?', 'Şu sokağa. Hangi sokaktı o?', 'Hadi beraber arayalım.'] },

  // ---- hayvan ----
  { t: ['İnek doğurdu mu?', 'Doğurdu, dişi. Alnı akıtmalı.', 'Gözün aydın!'] },
  { t: ['Horoz gece üçte ötüyor.', 'Saati bozulmuştur.', 'Benim uykum bozuldu.'] },
  { t: ['Kedi yine kapıda.', 'Bir kere süt vermişsindir.', 'Bir kere. O da geçen kış.'] },
  { t: ['Köpek tavuklara alıştı mı?', 'Alıştı. Tavuklar ona alışamadı.'] },
  { t: ['Kaz kaç tane kaldı?', 'Beş. Biri bizi eve sokmuyor.', 'Kaz değil bekçi o.'] },

  // ---- düğün, komşu, ev ----
  { t: ['Mahalleye yeni komşu gelmiş.', 'Hoş geldine gittiniz mi?', 'Tabak hazır, ekmek fırında.'] },
  { t: ['Tabağınız hâlâ bizde.', 'Boş gönderme sakın.', 'Boş gönderir miyim hiç!'] },
  { t: ['Kapının önünü süpürdün mü?', 'Süpürdüm, rüzgâr geri getirdi.', 'Yarın rüzgâr süpürsün.'], m: 'ilkbahar yaz sonbahar' },
  { t: ['Damı küredin mi?', 'Yarısını. Gerisi kendi indi.', 'Altında kalma da.'], m: 'kis', h: 'kar acik bulutlu' },
  { t: ['Kömür geldi mi size?', 'Geldi, taşıması bana kaldı.', 'Çağır, iki kova da ben taşırım.'], m: 'sonbahar kis' },
  { t: ['Serçeler pencereye dizilmiş.', 'Ekmek kırığı koydum, ondan.', 'Yarın bütün akrabalar gelir.'], m: 'kis', s: [7, 17] },
  { t: ['Elin buz gibi, eldiven nerede?', 'Cebimde, kirlenmesin diye.'], m: 'kis' },
  { t: ['Sokak bugün pek sessiz.', 'Çocuklar okulda da ondan.', 'Akşamüstü görürüz.'], m: 'sonbahar kis ilkbahar', s: [9, 14] },
  { t: ['Düğün cumartesiydi, değil mi?', 'Cumartesi. Halaya hazır ol.', 'Ayakkabıyı ona göre aldım.'] },
  { t: ['Dün düğünde ne oynadın öyle!', 'Bugün yürüyemiyorum.', 'Halay başı olmak kolay mı?'] },
  { t: ['Kız isteme nasıl geçti?', 'Kahve tuzluydu, içti bitirdi.', 'Demek ki gönlü var.'] },
  { t: ['Bebek nasıl, uyuyor mu?', 'O uyuyor. Biz uyumuyoruz.'] },
  { t: ['Taşınma bitti mi?', 'Bitti. Kutular duruyor.', 'Bizimkiler üç yıldır duruyor.'] },
  { t: ['Merdiveni geri getireyim mi?', 'Hangi merdiveni?', 'Unutmuşsan bende kalsın.'] },
  { t: ['Halıyı yıkadım, taş gibi ağır.', 'Haber verseydin tutardım ucundan.', 'Haftaya kilim var.'], m: 'yaz' },
  { t: ['Televizyon yine karlı.', 'Çatıya çıkıp anteni çevir.', 'Çevirdim. Şimdi tam göremiyorum.'] },

  // ---- okul, maç, sağlık, iş ----
  { t: ['Karneler nasıl?', 'Beden beş, gerisi nasip.', 'Koşarak kaçar demek ki.'], m: 'kis yaz' },
  { t: ['Çocuk okula alıştı mı?', 'Alıştı. Şimdi eve gelmiyor.'], m: 'sonbahar kis ilkbahar', s: [7, 18] },
  { t: ['Sınav ne zaman?', 'Haftaya. Dualar bizden.', 'Dua tamam da biraz da çalışsın.'], m: 'sonbahar kis ilkbahar' },
  { t: ['Maçı izledin mi?', 'İlk yarıyı. Sonra uyumuşum.', 'İyi etmişsin, gol olmadı.'] },
  { t: ['Pazar halı saha var, gelsene.', 'Kaleye geçerim, koşamam.', 'Zaten kaleci eksik.'] },
  { t: ['Dizin nasıl oldu?', 'Merdiven inerken konuşuyor.', 'Çıkarken?', 'Çıkarken bağırıyor.'] },
  { t: ['Gözlüğümü gördün mü?', 'Başında.', 'E ben neye bakıyorum o zaman?'] },
  { t: ['İşler nasıl?', 'Dün iyiydi, bugün dünü anlatıyoruz.'], s: [9, 20] },
  { t: ['Usta geldi mi?', 'Geliyorum dedi.', 'Ne zaman dedi?', 'Geçen hafta.'] },
  { t: ['Telefonu çektiremedim.', 'Şu köşede çekiyor, ama eğil.', 'Eğildim. Oldu galiba.'] },

  // ---- saat ----
  { t: ['Gece gece nereye?', 'Uyku tutmadı, iki adım atıyorum.', 'Bana da uğradı o uykusuzluk.'], s: [21, 28] },
  { t: ['Karanlıkta tanıyamadım seni.', 'Sesimden tanısaydın.', 'Konuşmadın ki.'], s: [21, 28] },
  { t: ['Işığınız geç saate kadar yandı.', 'Çocuğun ödevi vardı.', 'Ödevi o yapıyor, uykusuz biz kalıyoruz.'], m: 'sonbahar kis ilkbahar' },
  { t: ['Akşam serini çıktı, oh.', 'Kapının önüne sandalye atalım.', 'Sandalye senden, çekirdek benden.'], m: 'yaz', s: [18, 23] },
  { t: ['Fırın açılmış, koku geldi.', 'Burnun saat gibi.', 'Saatten iyi, kurulmuyor.'], s: [5, 9] },
  { t: ['Karanlık erken çöküyor.', 'Beşte akşam, altıda uyku.'], m: 'kis', s: [16, 20] },

  // ---- ilçeler ----
  { t: ['Dağ bugün tepesine kadar açık.', 'Fotoğrafını çek, yarın saklanır.'], i: ['dogubayazit'], h: 'acik', s: [7, 17] },
  { t: ['Dağın başı dumanlı bugün.', 'Şapkasını giymiş, hava döner.'], i: ['dogubayazit'], h: 'bulutlu', s: [7, 17] },
  { t: ['Misafirleri saraya götürdüm.', 'Beğendiler mi?', 'Dönmek istemediler, zor indirdik.'], i: ['dogubayazit'] },
  { t: ['Abdigör köftesi yaptın mı hiç?', 'Eti dövmekten kolum çıktı.', 'Yerken kolun iyiydi ama.'], i: ['dogubayazit'] },
  { t: ['Millet Bahçesi\'nde yürüyelim mi?', 'Yürüyelim. Yarısında otururuz.'], i: ['merkez'] },
  { t: ['Cumhuriyet Caddesi bugün kalabalık.', 'Ben de seni zor buldum zaten.'], i: ['merkez'], s: [9, 20] },
  { t: ['Hastanede randevun kaçta?', 'Onda. Dokuzda oradayım.', 'Ben olsam sekizde giderdim.'], i: ['merkez'], s: [6, 10] },
  { t: ['Kaplıcaya gelen var mı bugün?', 'Kardeşimle ben. Havluyu unutma.', 'Geçen sefer sen unuttun.'], i: ['diyadin'] },
  { t: ['Kanyona inen oldu mu?', 'Yukarıdan baktık, bize yetti.'], i: ['diyadin'] },
  { t: ['Balık Gölü\'ne çıkalım mı?', 'Yol uzun, sabahtan çıkmak lazım.', 'Çayı sen, ekmeği ben alırım.'], i: ['taslicay'], m: 'yaz' },
  { t: ['Mesire yerinde semaver yaktık.', 'Dumanından tanıdım sizi.'], i: ['taslicay'], m: 'yaz ilkbahar sonbahar' },
  { t: ['Tren sesi duyuyor musun?', 'Yok, senin karnın o.'], i: ['taslicay'] },
  { t: ['Kanal boyunda yürüyordum.', 'Sen mi yürüyordun, köpek mi?', 'O önde, ben arkada.'], i: ['eleskirt'] },
  { t: ['Bu kışa kış mı diyorsun?', 'Babam olsa ceketsiz çıkardı.', 'Baban da hep üşütürdü ama.'], i: ['eleskirt'], m: 'kis' },
  { t: ['Kümbete misafir götürdüm.', 'Ne dediler?', 'Taşına bakıp sustular.'], i: ['hamur'] },
  { t: ['Köprüden geçerken suya baktın mı?', 'Murat bu bahar coşmuş.', 'Kıyıya yanaşma sen de.'], i: ['tutak'], m: 'ilkbahar' },
  { t: ['Köprünün başında buluşalım.', 'Hangi başında?', 'Senin geldiğin başında.'], i: ['tutak'] },
  { t: ['Süphan\'ın başı bembeyaz.', 'O beyazladı mı biz sobayı kurarız.'], i: ['patnos'], m: 'kis sonbahar', h: 'acik bulutlu', s: [7, 17] },
  { t: ['Otogara nasıl giderim?', 'Dümdüz git, bavulluyu görünce dur.'], i: ['patnos'], s: [6, 21] },

  // ---- üç kişi ----
  { n: 3, t: ['Üç kişi olduk, çay şart.', 'Kim ısmarlıyor?', 'Teklif eden.', 'Ben sadece saydım.'] },
  { n: 3, t: ['Siz ne konuşuyorsunuz?', 'Seni.', 'İyi şeyler ama.', 'O zaman bölmeyeyim.'] },
  { n: 3, t: ['Fotoğrafımızı kim çekecek?', 'Üçümüz de çıkalım.', 'Kolu uzun olan çeksin.'] },
  { n: 3, t: ['Bir halaya yeteriz.', 'Davul yok.', 'Ben ağzımla çalarım.', 'Çalma, dağılalım.'] },
  { n: 3, t: ['Bu karda nereye üçünüz?', 'Kar küremeye.', 'Kürek nerede?', 'Biri getirir demiştik.'], h: 'kar' },
  { n: 3, t: ['Yağmurda ne duruyorsunuz?', 'Dinsin diye bekliyoruz.', 'Dinmezse?', 'Çay demleriz.'], h: 'yagmur' },
  { n: 3, t: ['Bu soğukta ayaküstü olmaz.', 'Bizim soba yanıyor.', 'O zaman sen önden yürü.'], m: 'kis' },
  { n: 3, t: ['Selamsız geçiyordun!', 'Dalmışım, kusura bakmayın.', 'Çaya gel, affedelim.'] },
  { n: 3, t: ['Pazara mı, eve mi?', 'Eve.', 'Pazara.', 'Tamam, çaya.'], s: [8, 19] },
  { n: 3, t: ['Taşınacak bir dolap var.', 'Belim ağrıyor.', 'Benimki de başladı şimdi.', 'İyi, dolap da dinlensin.'] },
  { n: 3, t: ['Okey için bir kişi eksik.', 'Dün de eksikti.', 'Dördüncü hep evde kalıyor.'], s: [14, 24] },
];
