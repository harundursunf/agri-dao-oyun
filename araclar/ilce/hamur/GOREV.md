# Hamur iş bölümü (2026-12-24)

Uydu görünümü: `ciktilar/ilce-video/hamur/genel.jpg`, yollarla `genel-yol.jpg` (sol üst −1700,−700; 0,55 piksel/m), parçalar `parca.jpg`, sınırlar `araclar/hamur-parca.mjs`. Yakın: `y-carsi.jpg`, `y-kuzeydogu.jpg`. Videolar: `ciktilar/ilce-video/hamur/VIDEO-NOTLARI.md`. Yer bilgisi: `araclar/ilce/hamur/KAYNAKLAR.md`.
Dünya: x doğu, z güney (kuzey −z), metre. Kasaba ağı −2600…2600 × −2200…2200 (16 m); köy karosu 20 m.
D965 (Ağrı ↔ Tutak) kasabayı güneyden dolanan bölünmüş yoldur: kuzeydoğudan (1290,−2170) gelir, (1000,−870) köprüsünden geçer, (−300,695) yöresinden döner, (−1200,150) kavşağından Tutak yönüne döner. Videodaki ışıklı kavşak kuzeydoğudaki sırtın üstündedir (1120,−1265). Eski ana cadde (956,−835) → (−60,0) → (−1028,70) kasabanın içinden geçer. Mandalık Çayı kasabanın kuzeyini sütunlu bazalt kanyonda dolanır.

## Herkes için

- Yalnız kendi işinin dosyaları. Kasaba parçası: `araclar/ilce/hamur/<parça>.mjs|.py`, `araclar/ilce/hamur/komut/<parça>-*.txt` (`ornek/veri/hamur/mahalle/<parça>.json` betikle üretilir). Köy: `araclar/ilce/hamur/koy/<id>.txt`. Yapı modülü: sana adıyla verilen dosyalar. Başka dosyada, ortak araçta hata görürsen düzeltme, raporda yaz.
- git komutu, tarayıcı, oyun sunucusu yok; başka ajan açma. Bellek az: komutları tek tek koş, "bekliyor" görünen işi öldürme, kendi başlatmadığın sürece dokunma. Uydu ya da harita sunucusu reddederse dur, bildir; başka yoldan dolanma.
- Uydu karesi ve video karesi oyuna konmaz, GitHub'a gitmez. Gerçek işletme, parti, kişi adı, kurum arması yazılmaz. Görünmeyen şey uydurulmaz; tahmin "tahmin" diye yazılır. Boş arazide duvar yok, rastgele ağaç yok.
- Çitle çevrili askerî ya da güvenlik alanı gibi görünen yerlerin ayrıntısına girme; otomatik hâliyle bırak, ne olduğunu yazma.

## Bu uyduda farklı olanlar

- En yakın geçerli yakınlık 19 (20 boş karo döner).
- **Dam kayması** Ağrı Merkez'le aynı: kat başına ~1,15 m batı, ~1,47 m güney; kuzey ve doğu duvarları görünür. Kat = damın kuzeyine uzanan koyu boy / 3,2 (kuzeyde bitişik yapı ya da ağaç varsa yanıltır).
- Uydu, `ilce` videosundan (2024-06) ESKİ: ana caddenin kuzeyindeki apartman sırası, (150,−350) yöresindeki kırmızı çatılı iki blok ve bitmiş çevre yolu uyduda yoktur. Çelişkide video esastır.

## Kasaba parçasında sıra (`araclar/ilce/KILAVUZ.md` 2. bölüm)

0. `ciktilar/mahalle/hamur/<parça>/t1.jpg` yoksa parça arka planda daha kuruluyor: öbür parçandan başla, `baslat` koşma.
1. Kareleri gez: `sh araclar/ilce-bak.sh hamur <parça> 4 a=x0,z0,x1,z1 …` (kare en çok 230 × 230 m; bir komutta 3–4 kare) → `ciktilar/mahalle/hamur/<parça>/v-a.jpg`.
2. Düzeltmeleri `komut/<parça>-1.txt`'ye topla, tek seferde uygula (`node araclar/ilce-kipi.mjs hamur mahalle-duzelt <parça> < dosya`), sonra `hepsi`, `ayikla`, `denetle`. En çok iki düzeltme turu. Komut dosyası bir kez uygulanır.
3. Aranacaklar: eksik bina, birleşik çizilmiş ayrı evler, yola giren bina, yanlış kat, sahte bina, yoldan kayık çizgi, uyduda olan ama listede olmayan sokak. Her evi baştan çizme.

Bitti sayılması: kopan 0, yolu kesen duvar 0 ve ağaç 0, asfalta giren 0, çakışma 20 m² altında.
Rapor kısa: bina sayısı, düzelttiklerin; camiler ve büyük kamu yapıları (dam köşeleri, kat, renk, minarenin taban yeri ve gölge boyu); emin olamadıkların; denetim sonucu.

## Yapı modülü

Kurallar ve bitti ölçütü `araclar/ilce/diyadin/GOREV-MODUL.md` ile aynı ("diyadin" yerine "hamur" oku), kısaca: `araclar/ilce/KILAVUZ.md` 3c biçimi (`YER`, `veri(sehir)`, `bos(x, z)`, `kur(zemin, { mobil })`); masaüstü ≤ 8 çizim, ≤ 40 bin üçgen; telefon ≤ 6 çizim, ≤ 12 bin üçgen; yeni ışık yok (gece `emissive`); `onBeforeCompile` varsa `customProgramCacheKey`; `ornek/ilce.js`, `giris.js`, `isik-havuzu.js` dokunulmaz (en son yönetici bağlar).
Görüntü yalnız GitHub'da: `node araclar/hamur-uzak.mjs "node araclar/hamur-studyo.mjs <modül> <kurİşlevi> <etiket> x,z,y,hx,hz,hy …"` (`MOBIL=1`, `GECE=1`, `KIS=1`, `VERI=<işlev>`); aynı anda en çok 3 koşu, sıra kendiliğinden beklenir.
Arazi: yalnız kendi `araclar/ilce/hamur/duz-<ad>.mjs` dosyan, sonra `node araclar/hamur-arazi.mjs`; yükseklik `node araclar/hamur-arazi.mjs y x,z …`. Araba yolunun eğimi en çok %12.

- **Ağaç:** `hepsi` ağaçları ortak betikle ölçer; bu uyduda biçilmiş sarı tarlayı ağaç sanar. `hepsi`den sonra her seferinde `python araclar/hamur-agac.py <parça>` ve `node araclar/ilce-kipi.mjs hamur mahalle-kur <parça>` koş.

## Kaldığımız yer (2026-12-24 18:15)

- Hamur oyuna bağlı (ornek/ilce.js, giris.js, isik-havuzu.js; kaynağı `ilce-kaydi.mjs`, kayıt değişirse ilce.js'teki satır da elle değişir). Commit ve push yok; commit Harun söyleyince, yalnız Hamur dosyaları ile bu üç dosyadaki Hamur satırları.
- Geçiş: menüden Hamur, Hamur → Merkez ve Merkez → Hamur (`hamur-gecis-dene.mjs`) GitHub'da çalıştı.
- Yapılmadı: D965 altındaki iki alt geçit ((400,505), (−283,690); 16 m'lik ağda çukur ister), gerçek telefonda deneme.

### Batı ve ana yollar, sürüşten kalanlar (18:17)

Düzeldi: Tutak yolunun x −8600…−6500 dalgası (`araclar/hamur-yol-egim.mjs`: yan yana iki ana şerit birlikte düzelir); 18:22 yeniden sürüşte (yolson, 2,9 km) sıçrama 0, dik yer 0, darbe 0; (−7061,19) dolayında bir kez yoldan 9 m çıktı, bakılmadı. Karadere'deki yol ucu asfalta bağlandı.
1. Ceylanlı yolundaki Murat köprüsü (−2737,−3017): yol araziyle çöküyor (1602,1 → 1597,5 → 1602,7), su yol hizasında; köprü altı ve yaklaşımı için düz alan (duz-<ad>.mjs) ister. (−2806,−3055)'te asfaltta kama biçiminde açıklık.
2. Kasabanın batı kenarı (−2733,−1469) → (−2756,−1474) 3 m iniyordu; yeni eğimle ölç, yeniden sür.
3. Kavşaklarda üst üste elektrik direği (ornek/koyler.js `koyElektrigi`, ORTAK dosya: önce kanala yaz): (−3908,−3043), (−1698,11973), (−2047,2913), (−3462,5011), (−3685,−3955).
4. (−4160,−1487): toprak yol bölünmüş yolun üstüne çiziliyor, bariyer geçitte kesilmiyor. (−1504,−136): Murat köprüsü ucunda 0,32 m basamak.
5. Dik köy yerleri: (−4185,−3134) tümsek, (1834,14575), (1766,14706), (−3514,5098), (1545,25113). Yokuşta su birikintisi: (−1629,7621), (−3452,4939).
6. Sürülmedi: Tutak yolu x < −10260; Yoğunhisar, Tazeköy içi, Kamışlı, Şehit, Akören, Göze'ler, Küncük, Karadere; kış ve telefon.

### Kasaba, sürüşten kalanlar (18:19)

Düzeldi: yol 36'nın çevre yolu geçişi (−437,674), çarşı başlangıcında yanlış yola sapan yol tarifi. Araba, yaya ve olay denemelerinde yolu kapatan, havada ya da gömük duran şey yok; `ince-engel-dene` kapalı 0, dar 0.
1. Yana yatan yollar: toprak (−803,551) → (−454,690) %18–40; (907,−726) ana %20; (613,−455) %22. Boyuna: (306,−374) %17, (974,−888) köprü ucu %16.
2. Tabanı 2,5 m'den çok farklı 55 bina, en çok (359,−315) 7 m, (187,−360), (262,−398), (−519,1108).
3. ORTAK dosya önerisi: ornek/yol-agi.js `kur()` kasaba yollarını sıklaştırmıyor; uzun düz yolda tarif yanlış yoldan başlayabilir.
4. Denenmedi: kanyona iniş (taş duvarın çevresinden ~125 m), kümbete güneyden giriş, doğu köyü, kış ve gece sürüşü, gerçek telefon.

### Doğu köyleri, sürüşten kalanlar (18:20)

Düzeldi (13 köy dosyası; sayı ve önbellekteki uyduyla doğrulandı, buralardan arabayla GEÇİLMEDİ): Seyithanbey, Karadoğu, Danakıran, Yukarı Tepecik, Yukarı Ekincik, Abdiçıkmaz, Aşağıgözlüce, Köşkköy, Karlıca, Yapılı, Yukarı Gözlüce, Kılıç, Soğanlıtepe. Y181, Y188, Y198 ek yerleri temiz.
1. DÜZELDİ (24 Aralık, onaylı tek satır): ornek/koyler.js `koyElektrigi` artık başka yolun kenarına yapışan direği dikmiyor (0 → 0.9). Hamur'da 208, öbür ilçelerde 215–527 direk kalktı.
2. Karlıca dere geçişi (16366,8308): araba menfez baş duvarına değdi, kusur değil. Yokuştaki 457 çamur gölü kalktı (araclar/hamur-camur.mjs; Karadoğu'da araba takılıyordu).
3. Ani eğim: (13255,10005) %61, (11696,12606) %57, (15644,8275) %53, (13744,23176) %53; köy içinde (6088,12370), (6159,12421), (16447,8351).
4. Irmakta kesilen yol (haritada da geçit yok): Köşkköy (8822,1045)–(8862,1036), Aşağı Karabal (6785,−721)–(6918,−760).
5. Yol 138'in doğusu (x > 3900), yol 155'in kuzeyi ve Yapılı içi uyduda asfalt, veride toprak.
6. Sürülen: Yukarı Gözlüce, Yenigün'ler, Aladağ'lar, Soğanlıtepe, Karlıca. Gerisine yalnız sayıyla bakıldı. Deneme çağrısını tek tırnakla ver; tırnak başına 1–2 köy.
7. Karadoğu içi (7460–7485, 18580): toprak yol 20 m boyunca %21–26, araba çıkıyor ama yavaşlıyor. Çözüm: hamur-yol-egim.mjs SINIR.toprak 0.18 → 0.15; bütün köyleri değiştirir, sonra denetimler ve sürüşler yeniden koşulmalı.
8. 24 Aralık akşamı sürülen: Tutak yolu 11,2 km temiz (80 km/sa); Seyithanbey, Köşkköy, Karadoğu bitti; kışın kasaba turu ve Karlıca bitti (karda kayıp bordüre çıkıyor). Gece sürüşü denenmedi: `mevsim=kis` saati durdurur, `hava=kar&saat=22` gerekir.
