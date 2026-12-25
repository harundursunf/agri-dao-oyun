# Oynayarak denetim: bulgular (7 numaralı ajan, 2026-12-25, saat 01:40)

Koddan yürüdüm, oyunu açmadım. "Nerede" sütunundaki satırlar işin başındaki hâle göre (HEAD); öbür ajanlar aynı anda çalıştığı için son sütunda 01:47'deki çalışma ağacına göre durum yazıyor. O saatte yola-don.js ve harita-il.js daha yoktu, yeni parçalar ornek.js'e bağlanmamıştı. "Kim" sütunu: 1–5 plandaki ajanlar, A = ana sohbet (index.html, ornek.js), H = Hikâye sohbeti, R = Araç sohbeti, HARUN = karar gerekir.

Sayılar tarayıcısız hesaplandı: yakıt gerçek surus.js ile düz asfaltta sabit hızda sürülerek, uzaklıklar veri dosyalarından kuş uçuşu.

## Yüksek

| No | Ne oluyor | Nerede | Öneri | Kim | Durum 01:47 |
|---|---|---|---|---|---|
| 1 | İlk iş yolu yarıda kopuyor. Oyuncu yol tarifiyle arabada taksi durağına varıyor, "vardın" yazıyor, tarif siliniyor, sonra hiçbir şey yok. İş tahtası yalnız yayayken ve 6,5 m içinde açılıyor; "arabadan in, tahtaya yürü" diyen yok. | ornek/ornek.js:582, ornek/is-noktasi.js:306, ornek/navigasyon.js:151 | Varınca kart kalsın: "Arabadan in, tahtaya git, işi başlat". ipucu.js'e 'tahta' ipucu; hikâye 1. adımı da bunu kapsayabilir. | 5, H | Yarı: ipucu.js "in, tahtaya yürü" diyor (tahtaya 60 m kala; hikâye görevi varken susar). "Vardın"dan sonra kart yine boş. |
| 2 | "Çay ocağı · Çarşıdaki dükkânlara çay taşı" ilk iş diye yazıyor ama Doğubayazıt'taki tahtası Iğdır yolunda, başlangıçtan 18,9 km uzakta. Dolu depo ancak yetiyor. İş telefondan başlatılınca da oyuncu oraya ışınlanıyor, arabası kasabada kalıyor. | ornek/giris.js:39, ornek/ornek.js:1120, ornek/gorevler.js:156 | Doğubayazıt'ta da çarşıda bir çay tahtası olsun; olmazsa giriş metninden çıksın. | H, 5 | Açık |
| 3 | Dolu depo asfaltta 16–20 km gidiyor (43 km/sa 20,0; 60 km/sa 19,6; 79 km/sa 15,8 km). Komşu ilçe kapısı çoğu ilçede bundan uzak: Doğubayazıt → Diyadin kapısı 27,5 km, Merkez → Eleşkirt kapısı 34,6, Tutak → Patnos kapısı 35,3 (kuş uçuşu, yol daha uzun). İlçeler arası yolda benzin kesin bitiyor; yol yardımı 100 ₺. | ornek/surus.js:175, ornek/hayat.js:435 | Yakıt gideri üçte bire insin ya da kapı yakınına istasyon konsun. surus.js'e izinsiz dokunulmaz. | HARUN | Açık |
| 4 | Araç içi ekran dolu depoda "560 km menzil" yazıyor; gerçek menzil 16–20 km. | ornek/arac-ekran.js:211 | Gerçek değeri yaz ya da yalnız yüzde göster. | R | Açık |
| 5 | 4x4 ve köy minibüsü de yakıt yakıyor ama göstergesi, "azalıyor" uyarısı ve doldurma yeri yok (istasyon ve yol yardımı yalnız 'arac' kipinde). Biterse araç sessizce gaz almıyor. 4x4'te R kurtarıyor (depoyu da dolduruyor); minibüste çıkış yok. | ornek/hayat.js:424, 441; ornek/sofor.js:41; ornek/ornek.js:1704 | En kolayı: bu iki araçta yakıt düşmesin. Ya da gösterge, uyarı ve dolum üç kipte de çalışsın. | R, HARUN | Açık |
| 6 | Arabada R, sormadan oyunun başlangıç yerine ışınlıyor ve depoyu dolduruyor. İlçenin öbür ucunda yanlışlıkla basan bütün yolu kaybediyor. 4x4'te aynı tuş "son sağlam yere al" demek. | ornek/kipler/arac.js:83, ornek/surus.js:85 | R → yola-don.don(). Baş yere dönmek istenirse haritadan yapılır. | 2, A | Açık (Kontroller'de "R: Başa dön" diye yazıldı) |
| 7 | Telefonda araba takılınca ya da devrilince çıkış düğmesi yok (R yalnız klavyede). Tek yol haritadan ışınlanmak, onu da söyleyen yok. | ornek/dokunmatik.js (dok-arac düzeninde düğme yok) | yola-don önerisi çıkınca eylem düğmesi "Yola dön" olsun. | 2, 4, A | Düğme hazır (dokunmatik.js:165), yola-don.js bağlanınca kapanır |
| 8 | Telefonda tarihî yer bilgi kartı kapanmıyor sanılıyor: "F / Esc kapat" yazısındaki tuşlar gizli, geriye "/ kapat" kalıyor, karta dokunmak bir şey yapmıyor. Kart yalnız eylem düğmesiyle kapanıyor; oyuncu uzaklaşınca o düğme de gizleniyor, kart ekranın ortasında kalıyor. | ornek/index.html:206, 435; ornek/ornek.js:1146, 1604 | Karta 44 px "Kapat" düğmesi; yerden 15 m uzaklaşınca kendiliğinden kapansın. | A | Yarı: "Kapat" satırı eklendi (dokunmatik.js:220, mobil.css:192). Uzaklaşınca kendiliğinden kapanmıyor |
| 9 | Menüdeyken Enter her adımda oyunu başlatıyor: ilçe seçimi, başlangıç ayarı, giriş kartları ve ilk iş tarifi atlanıyor; seçilen ilçe yerine açık olan ilçede başlıyor. | ornek/oyun-ui.js:627–629 | Enter o adımın ana düğmesine (Oyna / Devam / Başla) bassın. | 5 | Kapandı (Oyna doğrudan başlatıyor) |
| 10 | "Ava çık": tüfeği olmayan yeni oyuncu mevsim ve saat seçip basıyor, kendini kasabada buluyor; tek açıklama birkaç saniyelik yazı. Başka ilçedeyse sayfa önce Doğubayazıt'a yeniden yükleniyor, kilit ondan sonra çıkıyor. Tüfek 8.000 ₺. | ornek/oyun-ui.js:716–719, ornek/ornek.js:825 | Kilit menüde görünsün: "Av tüfeği gerekir · 8.000 ₺ · Av Bayii". Düğme basılamasın. | 5 | Açık (oyun-ui.js:804) |

## Orta

| No | Ne oluyor | Nerede | Öneri | Kim | Durum 01:47 |
|---|---|---|---|---|---|
| 11 | Konum, araç yeri, yakıt ve süren iş kaydedilmiyor; "Kaldığım yer" yalnız saati geri getiriyor. Oyuncu kapatıp açınca hep başlangıç yerinde ve dolu depoyla. | ornek/oyun-ui.js:73, 202–213 | Konum, kip ve yakıt kayda girsin. Girmeyecekse seçenek "Kaldığım saat" olsun. | 5, A | Açık |
| 12 | Sekme kapanırken kayıt yok; son 15 saniyedeki kazanç gidebilir. | ornek/oyun-ui.js (guncelle, kayitSayac) | pagehide ve visibilitychange'te kaydet(). | 5 | Açık |
| 13 | Oyundayken menüye, duraklatmaya, Kontroller'e, ilçe seçimine dönüş yok. Sürerken Esc hiçbir şey yapmıyor. Tuşları unutan oyuncunun bakacağı yer yok. | ornek/ornek.js:1482–1507 | Esc ve ayar düğmesi: Devam · Kontroller · İlçeler · Ana menü. | 5, A | Yapıldı: Esc, telefonda Telefon › Menü. Oyunda denenmedi |
| 14 | Harita, telefon ya da garaj açıkken F yine çalışıyor: haritaya bakarken F'ye basan arabadan iniyor. | ornek/ornek.js:1604–1614 | Bloğun başına "açık ekran varsa atla" koşulu. | A | Açık |
| 15 | Kepçede K hem bomu indiriyor hem garajı açıyor; M hem yük boşaltıyor hem sesi kapatıyor. | ornek/ornek.js:1478, 1501; ornek/kipler/santiye.js:653, 655 | Şantiye kipinde garaj ve ses kısayolu atlansın. | A | Açık |
| 16 | Kurye süresi harita ve telefon açıkken de akıyor. Yolu öğrenmek için haritaya bakan ceza yiyor. | ornek/oyun-ui.js (guncelle), ornek/is.js:76 | Büyük harita açıkken süre dursun. | 5, A | Açık (duraklatınca duruyor, haritada akıyor) |
| 17 | Telefonda "Kontroller" klavyeyi anlatıyor; tuşlar gizli olduğundan sol sütun boş. Bilgisayarda da "1–7 Görsel üslup" yanlış: doğrusu Alt+1…9. | ornek/oyun-ui.js:759–774, ornek/kip.js:49 | Telefonda dokunma anlatımı; satırı düzelt ya da çıkar. | 5 | Kapandı |
| 18 | Bildirimlerin çoğu telefonda da tuş adı söylüyor: "(F)", "Garaj'dan (K)", "1/2/3", "V ile indir". 14 yer saydım. | ornek/is-noktasi.js:222–231, ornek/tarla.js:862–1083, ornek/erzak.js:127, 257, ornek/kurtarma.js:344, 372, ornek/gorevler.js:269, 419, ornek/ekonomi.js:160 | Tek yerde çevir: bildir() telefonda "(F)", "(K)", "(1/2/3)" parçalarını silsin, "F ile" → "düğmeyle". | 5, A | Açık |
| 19 | Telefonda eylem düğmesinin yazısı 17 harfte kesiliyor: "Benzin bitti: yol…" ücreti saklıyor. | ornek/dokunmatik.js:210 | İki satıra sığdır ya da kısa ad ver ("Yol yardımı 100 ₺"). | 4 | Açık (dokunmatik.js:280) |
| 20 | Haritada parmak 4 pikselden çok kayınca dokunma sayılmıyor; telefonda hedef seçmek zor. | ornek/harita.js:554, 559 | Dokunmada eşik 10–12 px. | 1 | Kapandı (9 px) |
| 21 | Harita ikinci açılışta oyuncunun yerine değil, en son bakılan yere açılıyor. "Neredeyim" için ayrıca düğme bulmak gerekiyor. | ornek/harita.js:583–590 | Oyuncu görünümün dışındaysa ona ortala. | 1 | Kapandı |
| 22 | Üst ortadaki kartlar üst üste geliyor: meslek kartı (10 px), rotaBilgi (10; telefonda 40), navKart (58; telefonda 52), bildirim (60). Sefer sürerken yol tarifi açan görüyor. | ornek/meslek-ortak.js:15, ornek/index.html:67, 75, 236, ornek/navigasyon.js:30 | Tek kart işi zaten yapılıyor; taksi, taşıma ve şoför kartları da ona girsin ya da onun altına kaysın. | 3 | Yapıldı (#ustOrta sırası, bağlanınca) |
| 23 | İş panosu Esc ile kapanmıyor; "Başla" 32 px, meslek kartı düğmeleri 30 px. Telefonda parmakla zor. | ornek/is-noktasi.js:251–271 | 44 px, Esc kapatsın. | H, 4 | Yarı: Esc kapatıyor; düğmeler küçük |
| 24 | İlk araç uzak. Yeni oyuncu 0 ₺ ile başlıyor, eski taksiyle ortalama sefer 105–126 ₺ (90 yerin ortalaması, 2,9 km). 4.500 ₺'lik ilk araba ~38 sefer, 9.000 ₺'lik kamyonet ~75 sefer. Seferi 3 dakika saydım: 2 ve 4 saat. Yakıt düşülmedi. | ornek/taksi.js:12, ornek/ekonomi.js:16 | Eski taksi tarifesi artsın ya da hikâye ilk görevlerde toplu para versin. | HARUN, H | Açık |
| 25 | Giriş kartı "almak için yerine gitmen gerekir" diyor; kurye ve "Görev" işleri ise telefondan alınıyor. Taksi hem durakta hem Görev sekmesinde, iki ayrı düzen. | ornek/giris.js:35, ornek/gorevler.js:143 | Metni düzelt; Görev sekmesindeki taksi kalksın ya da adı değişsin. | 5, H | Açık |
| 26 | Yol bulunamayınca düz çizgi çiziliyor, "yol yok" denmiyor; oyuncu tarlaya sürüyor. Rotanın son 12 metresine girince "vardın" deniyor; hedef yoldan uzaktaysa erken söyleyebilir (ikinci kısımdan emin değilim). | ornek/navigasyon.js:151 ve hesapla | Kartta "yol yok, düz çizgi"; varışta hedefe olan uzaklık da yazılsın. | 2 | Yarı: haritada "yol bulunamadı" yazıyor; sürerken yazmıyor, varış koşulu aynı |

## Düşük

| No | Ne oluyor | Nerede | Öneri | Kim | Durum 01:47 |
|---|---|---|---|---|---|
| 27 | Taksi kartında ek yanlış: "doğude", "batıde"… Sekiz yönün altısı bozuk (yalnız kuzeyde ve güneyde doğru). | ornek/taksi.js:179 | Yön sözlüğüne hazır "doğuda, batıda" biçimi. | H | Açık |
| 28 | Yol tarifinde "Ağrı Caddesi'a sağa dön". | ornek/oyun-ui.js:165 | "Ağrı Caddesi: sağa dön" (ek gerekmez). | 5, 3 | Açık (oyun-ui.js:175) |
| 29 | Yayayken R arabanın yanına ışınlıyor; hiçbir yerde yazmıyor. Arabasını kaybeden için iyi bir ipucu. | ornek/kipler/yaya.js:112 | ipucu.js: arabadan 200 m uzaklaşınca bir kez. | 5 | Açık |
| 30 | Köy minibüsüyle ilçe kapısını geçince "arabana bin" yazıyor, geçiş olmuyor; oyuncu zaten araçta. | ornek/ilce.js:316–325 | "Köy minibüsü bu ilçede kalır" densin. | H | Açık |
| 31 | İlçe geçişinde sayfa yenileniyor ve açılış introsu yeniden oynuyor. | ornek/index.html:371 | sessionStorage'da agrida_gecis_v1 varsa kapalı say. | A | Açık |
| 32 | Menüden başka ilçe seçince perde yok; sayfa yenilenene kadar tıklama tepkisiz görünüyor. | ornek/oyun-ui.js:668 | Aynı geçiş perdesini göster. | 5 | Açık (oyun-ui.js:775) |
| 33 | Telefondaki kurye teklifleri bir kez üretiliyor; oyuncu 10 km gidince de eski yere göre duruyor. | ornek/oyun-ui.js:368 | Telefon açılınca 1 km'den çok gidildiyse yenile. | 5 | Açık (oyun-ui.js:415) |
| 34 | Doğubayazıt dışındaki ilçelerde ilk açılışta giriş kartı ve ilk iş tarifi yok. Hikâye kanalda (#286) dolduracağını yazdı. | ornek/giris.js:27 | Bağlanınca yeniden bak. | H | Hikâye yapıyor |
| 35 | Haritada arama kutusundayken Esc ve H haritayı kapatmıyor. | ornek/ornek.js:1483, ornek/harita.js:573 | Kutuda Esc önce odağı bıraksın. | 1 | Kapandı (Esc önce kutudan çıkıyor) |

## Yeni hâlde gördüklerim (01:47)

| No | Ne oluyor | Nerede | Öneri | Kim |
|---|---|---|---|---|
| 36 | Telefonda iki ayrı "Menü" var: sağ üstteki kutuyu açıyor (telefon, garaj, far, ses), Telefon'un içindeki oyunu duraklatıyor. Duraklatmayı arayan ilkini dener, bulamaz. | ornek/dokunmatik.js:210, ornek/oyun-ui.js:426 | Sağ üstteki kutuya "Duraklat" eklensin; telefondakinin adı da "Duraklat" olsun. | 4, 5 |
| 37 | Duraklatınca araba duruyor ama trafik, yayalar ve "Görev" süreleri işlemeye devam ediyor; yalnız kurye süresi duruyor. | ornek/ornek.js:1558–1583, ornek/oyun-ui.js:912 | oyunUi.duraklatAcik iken trafik, hayat ve gorevler.guncelle atlansın. | A |
| 38 | Kontroller listesinde "R: Başa dön" yazıyor; tuşun oyuncuyu ilçenin başına ışınladığı anlaşılmıyor (6. bulgu). | ornek/oyun-ui.js:849 | 6 yapılınca "Yola dön" olsun. | 5 |
| 39 | Haritada yer seçip "Yola çık" demeden H ile kapatmanın sonucu iki türlü: rota yoksa seçilen yer hedef oluyor, rota varsa seçim sessizce siliniyor, eski hedef dönüyor. | ornek/harita.js:726–728 | İkisinde de aynı davranış; ya da kapanınca "Hedef: …" diye kısa bildirim. | 1 |
