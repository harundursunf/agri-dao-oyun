# GÖREV: ROTA AĞRI'da Keşif 4x4'ü ve kış arazisini Whitepass kalitesine çıkar

Sen bu depoda (C:\agridaoyun, ana dal `main`) çalışan bir kodlama ajanısın. Kullanıcıyla Türkçe konuş, sade ve kısa yaz. Kod yorumları ve commit mesajları da Türkçe.

## 0. Bağlam (önce oku, sonra başla)

- Oyun: **ROTA AĞRI**. Ağrı/Doğubayazıt'ın gerçek haritası (OSM yolları, gerçek yükselti), tarayıcıda three.js r187, derleme yok: `ornek/` klasörü olduğu gibi sunulur. Web → Android → iOS (Capacitor) sırasıyla yayınlanacak; telefonda da akıcı olmalı.
- Kalite ölçütü: https://whitepass-offroadgame.m-ezin1.chatgpt.site/ (three.js arazi oyunu: fotoğraf dokular, karlı yollar, çamur, ezilen kar, iri lastikli arazi aracı). **Aynı kaliteyi hedefle ama o oyunun aracını, adını, logosunu ya da çizimlerini birebir kopyalama.** O araç ayrıca gerçek bir markanın modeline benziyor. Aynı türde (kutu gövde, iri lastik, siyah kemerler, yuvarlak farlar, tavan bagajı), bize özgü tasarım yap. Kullanıcı "kopyala" derse bunu bir kez kibarca söyle ve özgün olanı yap.
- Kullanıcı gerçekçiliğe çok önem veriyor. **Büyük görsel değişiklikten önce ve sonra görüntü göster** (stüdyo ve oyun içi). Her adımı ayrı commit'le, bir şey bozma.
- Gemini'ye iş devretme; bu işi sen yapıyorsun.

### Şu anki durum (son commit 1c49edc)
- **Araç modeli:** `ornek/arac-kesif2.js`, yeni gövdenin ilk sürümü. Oyunda varsayılan; `?kesif=eski` ile eski gövde (`ornek/arac-kesif.js`) açılır, yeni gövde hata verirse eskisine düşer (`ornek/araclar-modeller.js`, `KURUCULAR.kesif`).
  - Ortak parçalar `arac-kesif.js`'ten gelir: `boyaMalzemeBagla` (boya + çamur/toz/kar gölgelendiricisi), `kesifAyrintiMalzemesi` (köşe renkli ayrıntı, lamba kanalları, `disMi` niteliği), `kesifTekerMalzemesi` ve `kesifTekerYigini` (34 bloklu çamur lastiği, R 0,40 için kurulu, yeni gövdede ×1,175 ölçekli), `silecekGeometrisi`.
  - Geometri yardımcıları: `arac-ortak.js` (`Yigin`: `ayar`, `kutu`, `yKutu`, `boru`, `geo`, `ekle`, `geometri`; `M` malzeme çiftleri; `K` lamba kanalları). İç mekân: `arac-kokpit.js` + `arac-ic.js`.
  - **Sözleşme:** `grup, govde, R, farNoktalari, stopNoktalari` (noktalar hem `[x,y,z]` hem `{x,y,z}` okunur), `tekerlerAyarla, kirAyarla, karAyarla, karSurusAyarla, silecekAyarla, farlar, lambalar, icGorunum, kabinGoz, kabinBak, tekerDunya, renkAyarla, onCam, direksiyon, ibreler, kollariGuncelle`. Bunu bozma.
- **Fizik:** `ornek/surus.js` `AraziSurus`: 4 teker ayrı yaylı süspansiyon, 4H/4L, çamurda patinaj/batma, `camurDerinlik`, `KAR_KATMAN`. Teker yarıçapı modelden alınır (`kipler/arazi.js`: `s.oz.R = model.R`). Kasaba arabaları `Surus` sınıfıyla, onlara dokunma.
- **4x4 kipi:** `ornek/kipler/arazi.js`: kamera (Yakın/Geniş/Yüksek/Kabin), parçacıklar, teker izleri, ezilen zemin bağlantısı, `kirGuncelle` (kir, toz, üst yüzey karı, karda sürüş).
- **Kış zemini:**
  - `ornek/kis-zemin.js`: fotoğraf kar (`KAR_FOTO`), karda köy yolu (çamurlu teker izleri, sulu kar birikintisi) `kisYolBagla`, yol kenarı kar yığınları `karSetiKur`.
  - `ornek/ezilen-zemin.js`: 4x4'ün çevresinde 32 m'lik ezilen kar/çamur katmanı. Teker gömülür, oluk açar, yanlara kabarma iter. Kaba ızgara 0,5 m, ince ızgara 12,5 cm (RGBA8, satır satır güncelleme).
  - `ornek/stiller/ortak.js` `dokuEkle`: arazi gölgelendiricisi, kar, ıslaklık, yükseklik sisi. `ornek/hava.js`: hava, pozlama, sis.
- **Garaj:** 4x4 garajdan seçilebilir (`ornek/ornek.js` `araziYanaGetir`, `KESIF_ANAHTAR`).
- **Varlıklar:** CC0 fotoğraf dokuları ve sesler `ornek/varlik/doku`, `ornek/varlik/ses` (kaynaklar `ornek/varlik/KAYNAKLAR.md`). Yüklemek için `varlik.js` `doku(ad)` ve `ses(ac, ad)` kullanılır. Yeni varlık yalnız CC0 olur ve KAYNAKLAR.md'ye yazılır.

## 1. Yapılacaklar (bu sırayla; her madde ayrı commit)

### A. Keşif 4x4 gövdesi: gerçekçilik (arac-kesif2.js)
1. **Lastik dişindeki kar pikselli görünüyor** (`kesifTekerMalzemesi`, `uKarTeker` bloğu: `floor(vLP*40)` karo karo). Pürüzsüz değer gürültüsü kullan. Kar önce diş oluklarına dolsun, sırtta topak topak dursun, yanakta düzensiz lekeler olsun. Uzaktan da yakından da doğal görünsün.
2. **Kaput kabartısı yama gibi duruyor.** Ya kaldır ya da kaputla yumuşak geçişli tek parça yap (eğime oturmuş, kenarı pahlı).
3. **Stepne:** Kılıflı silindir yerine açık jantlı gerçek lastik olsun (`kesifTekerYigini` geometrisi dönmeyen kopya). Taşıyıcı braket ve somunlar ekle.
4. **Boya:** Metalik pul, vernik ve güçlü ortam yansıması (gök, kar, ağaç). Stüdyoda iyi olup oyunda soluk kalmasın; `ortamBagla` güçlerini oyun içi ışıkta ayarla. Kirli/karlı hâlde vernik sönsün.
5. **Gövde ayrıntıları (gerçek araç hissi):**
   - Yan panelde hafif karakter çizgisi.
   - Kapı menteşeleri, yakıt kapağı, cam çıtaları ve kauçuk fitiller.
   - A direğinde tutamak, ön tamponda sis farları, ızgara arkasında radyatör.
   - Görünür alt takım: amortisörler, salıncaklar.
   - Arka kapı menteşeleri ve kolu, ön çamurluk havalandırması.
   - Tavan bagajına çeşitli yük (çanta, kürek, kriko).
   
   Hepsi özgün ve markasız olsun.
6. **Kar ve çamur birikimi:**
   - Kemer içlerine, tampon üstlerine, marşpiyele, stepneye ve tavan bagajına kar yapışsın; karda sürdükçe artsın.
   - Çamurda alt gövde ve lastikler çamurlansın (`uKir`, `uKarSicrama`, `uKarTeker` mevcut).
   - Üst yüzey karı (`uKar`) krema gibi düz beyaz değil, kenarı düzensiz ve kalınlıklı dursun.
7. **Kabin:** Yeni gövdeyle iç mekân uyumunu kabin kamerasından kontrol et (C tuşu). Torpido ön cama girmesin, kapı içleri ve tavan döşemesi doğru yerde dursun, aynalarda yansıma görünsün.
8. **Bütçe:** Masaüstünde araç ≤ 12 çizim çağrısı. Telefonda (`mobil`) ≤ 40 bin üçgen, en çok 12 çizim. Gerekirse telefonda ayrıntıyı azalt (LOD).

### B. Kış çevresi (Whitepass görünümü)
1. **Gökyüzü:** Kapalı ve karlı havada düz gri arka plan yerine bulutlu bir gök: CC0 gök fotoğrafı ya da gölgelendiricide hacimsiz bulut katmanı. Ağrı Dağı sisin üstünde görünmeye devam etsin (`stiller/ortak.js`'teki yükseklik sisi bozulmasın).
2. **Ağaçlar:** Köylerin çevresinde ve dere boylarında karlı kavak ve söğüt (Ağrı'ya uygun; çam ormanı yok). Alfa kartlı, örnekli çizim. Telefonda az sayıda.
3. **Yol kenarı kar yığınları** (`karSetiKur`) daha düzensiz olsun: topak topak, yer yer kesik, sürülmüş kar izi.
4. **Asfalt köy yolları karda bembeyaz.** Sürülmüş ya da tuzlanmış görünsün: tekerlek izlerinde ıslak koyu asfalt, kenarlarda kar.
5. Karda kasaba da kontrol et: binalar, kaldırımlar, damlar. Hiçbir yer aşırı parlak olmasın (pozlama `hava.js`'te yerdeki kara göre kısılıyor).

### C. Sürüş hissi
1. 4x4 ~80 km/sa'te küçük tümsekte havalanıp yan yatıyor. Süspansiyon ve sönüm ayarıyla gerçekçi yap: yüksek hızda tümsekte sekme olsun ama araç kolay devrilmesin.
2. Takip kamerası daha alçak ve sinematik olsun. Fare tekeriyle mesafe ayarı ekle. Kamera aracın ve zeminin içine girmesin, hızlanınca hafif geri çekilsin.
3. Karda, çamurda ve buzda tutunma farkı hissedilsin; 4L'de yokuş tırmanma ve kontrollü iniş çalışsın.

### D. Efekt ve ses
1. Karda tekerden yükselen kar tozu bulutu (yumuşak, ışık alan, hız ve patinajla artan).
2. Ses: karda gıcırtı (`adim_kar_*` var, tekere uyarla), fren ve ABS sesi, egzoz patlaması. Kayıtlı dizel sesi var (`arazi-ses.js`).
3. Gece: farların ve LED barın ışığı karda ve yolda doğru yansısın, LED bar ayrı tuşla açılıp kapansın.

### E. Telefon
Bütün yeni efektler telefonda hafif sürümle çalışsın. Telefon benzetimiyle orta seviye bir cihazda ≥ 30 FPS hedefle; ölçüp sonucu yaz.

## 2. Nasıl test edilir

- Sunucu: `PORT=8123 node ornek/sunucu.mjs`, sonra `http://localhost:8123/?mevsim=kis&saat=13` (`?mevsim=yaz` ile yazı da kontrol et; yazın görünüm bozulmamalı).
- Köye git (sayfada): `await __oyun.koyYukle(); __oyun.koyGit('Karabulak')`. Karabulak'ın içi toprak yollu; Dostali'nin durağı asfalt erişim yolunda. Deneme alanı: `__arazi.konumla(-5876, -16974, 0)`. Çamur: x ≈ -6931, z ≈ -16871.
- Deneme kancaları:
  - `__arazi` (surus, model, ezilen, karSurus).
  - Kamerayı yandan çekmek için `__arazi.kamera = (c) => { c.kamera.position.set(...); c.kamera.lookAt(...) }`.
- Stüdyo görüntüleri: `SURUM=2 node araclar/kesif-dene.mjs` → `ciktilar/kesif/v2-*.png` (çizim sayısı ve sözleşme denetimi de yapar).
- 4x4 sürüş denemesi: `node araclar/arazi-dene.mjs`, sonunda `TOPLAM: hata yok` olmalı. FPS'i bu betik ölçer.
- **Tuzak:** chrome-devtools tarayıcısında başka bir sekmede oyun açıksa FPS 1–15'e düşer. FPS'i Edge betikleriyle ölç.

## 3. Bilinen tuzaklar

- Bazı dosyalar CRLF satır sonlu. Düzenlerken satır sonunu koru (`.gitattributes` eol=lf, git normalize eder).
- Saydam çizim sırası: köy yolu dokusu (renderOrder 0), çamur örtüsü (0,5, saydam), ezilen katman (0,6, saydam ama derinlik yazar), teker izleri (1). Aynı yükseklikteki saydam ağlar birbirini örter.
- `onBeforeCompile` şablonunda JS değişkenini GLSL'e düz yazma, `${}` ile göm. Malzemenin `customProgramCacheKey` değerini değiştirmeyi unutma.
- Görsel yayları adım adım tümleme (`v += a·dt`) ile yazma, düşük FPS'te salınır; kapalı çözüm kullan.
- Kar/çamur gölgelendiricisindeki konum sınırları (bel çizgisi ~1,30 m, dingil ±1,55, gövde yarı genişliği 0,90) yeni gövdeye göre. Gövdeyi değiştirirsen bunları da güncelle.
- `ezilen-zemin.js`: kaba pencere ince pencereyi her an kaplamalı. Kaplamazsa ağ deniz seviyesine inen dev kara üçgenler çizer.

## 4. Bitirince

Her maddeden sonra önce/sonra görüntüsü (stüdyo ve oyun içi, kış ve yaz), kısa bir açıklama ve test sonucunu kullanıcıya göster. Commit et; kullanıcı isterse `git push origin main`. `tanitim` dalına ve `C:\agridaoyun-tanitim` çalışma ağacına dokunma.
