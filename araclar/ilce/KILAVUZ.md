# Yeni ilçe yapma kılavuzu

Doğubayazıt dışındaki ilçeler bu araçlarla kurulur. Örnek: Ağrı Merkez (`araclar/ilce/merkez.mjs`). Mahalle işinin ayrıntısı: `araclar/MAHALLE-KILAVUZ.md`. Komutları depo kökünde, Git Bash ile koş.

## Dokunma

- Yalnız kendi ilçenin / kendi mahallenin dosyalarına yaz:
  `araclar/ilce/<ilçe>.mjs`, `araclar/ilce/<ilçe>/`, `ornek/veri/<ilçe>/`, `ciktilar/mahalle/<ilçe>/`, `ciktilar/onbellek/<ilçe>/`.
- `ornek/*.js`, `ornek/veri/` kökü, `araclar/mahalle-*`, `araclar/ilce-*` ortaktır, değiştirme. Araçta hata bulursan `iletisim/kanal.md` sonuna yaz.
- İlçeyi oyuna bağlama (ilçe seçme, yükleme) Ağrı Merkez'i yapan sohbetin işi.
- `git checkout/restore/stash/reset/clean` yok. Commit ve push yalnız kullanıcı isteyince.
- Uydu ya da harita sunucusu isteği reddederse dur, bildir; dolanma.
- Çitle çevrili askerî ya da güvenlik alanı gibi görünen yerlerin ayrıntısını çıkarma, atla. Gerçek işletme adı yazma. Uydu görüntüsü oyuna konmaz.
- Ağır adımlar kendiliğinden sıraya girer (`ilce-kipi` aynı anda en çok 2 iş koşar, öbür sohbetler dahil). "Bekliyor" gibi durursa öldürme. Tarayıcı açma.

## Bilgisayarı yormamak

Bilgisayarda 7,4 GB bellek var; dolunca Claude Code kapanıyor ve işler yarıda kalıyor (2026-12-23).

- Bu bilgisayarda tarayıcı ve oyun açma. Oyunu açan her deneme GitHub'da: `node araclar/ilce-uzak.mjs denetle`, `gonder`, `kos "<komut>" "<komut>" …` (her tırnak ayrı sunucuda, yan yana). Orada ekran kartı yok; FPS ölçülmez, süreye bağlı sürüş denemeleri şaşabilir.
- `gonder` yalnız ilçe dosyalarını geçici `deneme-ilce` dalına koyar. `main`'e gönderme değildir; `main`'e commit ve push yine kullanıcı isteyince.
- Depo herkese açık: uydu karosu, uydu karesi ve video GitHub'a gitmez (`ciktilar/` git'te yok sayılır; `git add -f` yapma, `kos` içinde uydu indirme ya da kesme). Bu yüzden uydudan mahalle çizimi (2. bölüm) bu bilgisayarda kalır; tarayıcısızdır, işleri tek tek koş.

## 1. İlçenin haritası (bir kez)

1. `araclar/ilce/<ilçe>.mjs`: `merkez.mjs`'i örnek al. Merkez noktası, `mlat/mlon` (o enlemde 1° kaç metre), yakın ve uzak arazi kutusu, veri dosyaları, nehirler, caddeler.
2. Ham veri `ciktilar/onbellek/<ilçe>/` içine: OSM sorguları `ciktilar/onbellek/merkez/*.overpassql` örneğinden (kutuyu değiştir). `C:/agrioyun/araclar/onbellek/` salt okunurdur; oradaki yükselti (`dem/glo30`, N39 E043), arazi örtüsü ve bina dosyaları ilçeni kapsıyorsa yolu ayara yaz, kopyalama.
3. `node araclar/ilce-hazirla.mjs <ilçe>`, `node araclar/ilce-koy.mjs <ilçe>`, `node araclar/ilce-denetle.mjs <ilçe>` (suyun içinden geçen yol 0, nehirdeki bina 0, ana yol ağı en az %98 bağlı olmalı).
   Köylerin uydudan elle düzeltilmesi (eksik ev, cami, okul, kayık yol) ayrı adımdır: `araclar/ilce/KOY-KILAVUZ.md`. Bina parçası eksikse (`msBina`) köyler evsiz kalır; önce ona bak.
4. Uydunun eğikliğini ölç: `egiklik` (aci, k) ve `golge`. Yüksek bir binanın damının tabanına göre ne kadar, hangi yöne kaydığından çıkar. Merkez'in değeri başka ilçeye uymaz; yanlışsa binalar yolun üstüne düşer.

## 2. Her mahalle

`<ad>` küçük harf; sınır köşeleri yolların üstünden geçer, komşu mahalleyle aynı çizgiyi kullanır.

1. `node araclar/ilce-kipi.mjs <ilçe> baslat <ad> "<Mahalle>" x,z x,z …` (uydu, yol, bina, ilk kurulum).
2. Bak: `sh araclar/ilce-bak.sh <ilçe> <ad> 4 a=x0,z0,x1,z1 b=…` → `ciktilar/mahalle/<ilçe>/<ad>/v-a.jpg`. Yeşil taban, turuncu dam, `no.kat`, pembe yol ekseni, mavi yol kenarı. Kare en çok 230×230 m.
   Sık blokta çizgisiz yakın kare: `node araclar/ilce-kipi.mjs <ilçe> mahalle-yakin ciktilar/mahalle/<ad> ciktilar/mahalle/<ad>/y1.jpg 7 a=x0,z0,x1,z1 …` (dosya `ciktilar/mahalle/<ilçe>/<ad>/` altına düşer).
3. Düzeltmeleri `araclar/ilce/<ilçe>/komut/<ad>-1.txt` dosyasına yaz, uygula: `node araclar/ilce-kipi.mjs <ilçe> mahalle-duzelt <ad> < dosya`. Komut dosyası bir kez uygulanır (aynı dosyayı ikinci kez koşarsan `e` satırları iki kez eklenir); sonraki düzeltme yeni dosyaya (`-2.txt`).
4. `node araclar/ilce-kipi.mjs <ilçe> ayikla <ad>` (fazlalıkları siler; bir şey silerse sonra `hepsi`yi koşar). Komut dosyası uyguladıysan önce `hepsi <ad>` koş, `ayikla` her zaman koşmuyor.
5. `node araclar/ilce-kipi.mjs <ilçe> denetle <ad>`.

Bitti sayılması için: kopan 0, `mahalle-yol-acik` duvar 0 ve ağaç 0, `ilce-yolda` asfalta giren 0, `bina-cakisma` 20 m² altında, kareye bakınca büyük binaların hepsi yerinde ve katları doğru. Dış mahallede otomatik sonuç çoğunlukla iyidir: kat, leke ve asfalta girenler düzeltilir, her ev elle çizilmez.

### Komutlar (`mahalle-duzelt`; tamamı betiğin başında)

- `kare x0 z0 k`: sonraki u,v değerleri bu karenin pikseli; `kare 0 0 1` = doğrudan dünya metresi.
- `sil no …`, `kat no:k …`: yalnız ölçülmüş binalar (no 2000'den küçük). Elle eklenen için `esil x,z` ve yeniden `e`.
- `e kat d|k|b x,z x,z … | #renk`: dam köşeleri. d düz dam, k kiremit (kırma), b metal/beşik.
- `temiz u,v … | no no`: o alandaki ölçülmüş binaların hepsini siler (çizgiden sonrakiler kalır); sık blok baştan çizilirken.
- `oynat no : x,z>x2,z2 …` yol köşesi taşır; `gen no:g` genişlik; `kaldir no` gerçekte olmayan yol; `yeni sokak g : x,z …`; `carsi N`.
- Kavşak düğümü birçok yolun ortağıdır: `node araclar/ilce-dugum.mjs <ilçe> <ad> x,z>x2,z2 …` hepsinde birden taşır.
- Bir yol onu ölçen mahallenin dosyasında düzeltilir. "bu dosyada ölçülmüyor" uyarısı çıkarsa yanlış dosyadasın.

### Kat okuma (Ağrı Merkez'in uydusu)

Dam, tabanından güneybatıya kaymış görünür: kat başına 1,15 m batı, 1,47 m güney. Dam kenarından kuzeye uzanan koyu boy (kuzey duvarı + gölge) yüksekliğin 1,08 katı; kat = koyu boy / 3,2. Yüksek binanın damı arkasındaki yolun üstüne düşebilir; yol oradan geçmiyor sanma, tabana bak. Ağaç gölgesi küçük evde katı fazla gösterir.

**Taşlıçay'ın uydusu:** dam, tabandan kuzeybatıya kaymış: kat başına 0,6 m batı, 0,55 m kuzey (güney ve doğu duvarı görünür). Dam kenarından kuzeye uzanan koyu boy, yüksekliğin 0,95 katı; kat = koyu boy / 2,9. Hazır (Microsoft) tabanlar aynı görüntüden çıkmıştır, dam çizgisine oturur: 1000–1999 numaralılar burada çoğunlukla doğrudur, körlemesine silme.

**Taşlıçay'da veri yeniden üretilirse sıra:** `ilce-hazirla` → `ilce-koy` → `balikgolu-veri` → `balikgolu-arazi --uygula` (gölün tabanı ve kıyı karoları; atlanırsa göl arazinin altında kalır). `ilce-koy` tek başına koşulursa da son ikisi yeniden koşulur. `mezarlik` alanı `karsi-bati/duzelt.json` içinde elle yazılıdır.

**Refüjlü cadde, haritada 'ana' olmayan ya da tek çizgi yolda:** `cadde/<etiket>.json` içine `"bol": 1` (yol, eksenin başladığı yerde ayrılır), tek çizgide ayrıca `"tek": 1`; direkler refüjdeyse `"orta": { "ara", "yuk", "parmaklik" }`. Böylece ayar dosyasındaki `cadde` alanına yazmak ve yol numaralarını kaydırmak gerekmez.

**Tarayıcısız denemede "Cannot find package 'three'":** `node --import ./araclar/ilce-uc.mjs <betik>`.

### Tuzaklar (Ağrı Merkez'den)

- 1000–1999 numaralı binalar dış veriden (Microsoft) gelir ve çoğu sahteydi (ağaç, gölge, avlu); `ayikla` sonrası kalanlara karede bak.
- İki mahallenin sınırında aynı bina iki kez çizilebilir: `node araclar/ilce-cift.mjs <ilçe>` bulur, `--uygula` küçük olanı siler. Bütün mahalleler bitince koş.
- Uydu karesi parçanın `kutu.json` alanının içinde olmalı; dışına taşan yer siyah çıkar (komşu parçadan bak).
- Yan yana iki `hepsi` birbirinin yol uçlarını eski hâliyle okuyabilir ("kopan" çıkarsa önce tek başına yeniden koş).

## 3. Camiler

Oyun mahalle binasının türünü değiştirmez: OSM'de cami olan yer ev olarak çizildiyse minaresiz kalır. `python araclar/ilce-cami.py <ilçe> <resim>` ile bak, `araclar/ilce/<ilçe>/camiler.mjs` listesini yaz, `node araclar/ilce-cami.mjs <ilçe>` komut dosyalarını (`komut/<ad>-cami.txt`) üretir; minarenin köşesini yola ve komşuya göre kendisi seçer. Büyük, tanınan yapı ayrı modülle çizilir.

## 3b. Refüjlü bulvar, büyük yapılar, zemin

- **Bulvar:** haritadaki iki kol gerçeğinden 3–5 m kayık olabilir. `node araclar/ilce-serit.mjs <ilçe> <etiket> "x,z x,z …"` caddeyi düzleştirilmiş uydu şeridi olarak çıkarır (yatay: metre, dikey: eksenden sağa metre). Refüjün yerini gözle okuyup `s v` satırlarıyla `araclar/ilce/<ilçe>/cadde/<etiket>-kaba.txt`'ye yaz; `python araclar/ilce-refuj-olc.py <ilçe> <etiket> < …kaba.txt` inceltir ve denetim resmi verir. Açıklıkları (kavşak) `cadde/<etiket>.json`'a yaz, `node araclar/ilce-cadde-yaz.mjs <ilçe>` → `veri/<ilçe>/cadde.json`, `node araclar/ilce-cadde-dene.mjs <ilçe>` denetler. Kolları oyun açılırken `ornek/ilce-cadde.js` yerine taşır; mahalle dosyaları değişmez.
- **Büyük yapı (cami, park):** ayrı modül; `ornek/ilce.js` → `YAPILAR`'a eklenir (`veri(sehir)`, `bos(x, z)`, `kur(zemin, { mobil })`). Modül yalnız o ilçede indirilir, yaklaşınca kurulur.
- **Zemin:** `python araclar/ilce-zemin-sinif.py <ilçe>` → `zemin.bin`: beton/taş ve yeşil payı (4 m). `YAPILAR[ilçe].zemin: true` ile açılır; bu olmadan evlerin arası kum rengi kalır.
- **Yürüme çarşısı:** öbür ilçelerde gri taş döşeme (`ornek/tas-doseme.js`); Doğubayazıt'ın deseni yalnız orada.

## 3c. Büyük yapı modülü (ornek/<ad>.js)

Tanınan bir yapı (terminal, stadyum, alt geçit, kamu binası …) kendi dosyasında kodla çizilir. Örnekler: `ornek/havalimani.js` (en sade), `ornek/millet-bahcesi.js`, `ornek/merkez-camiler.js`.

- **Dışa verilen:** `YER = [{ x, z, r }]`, `veri(sehir)` (dunyaKur'dan önce: taban, silinecek bina, zemin, araba; ikinci çağrıda ya da boş veride hata vermez), `bos(x, z)` (ot, kaya, ağaç konmaz), `kur(zemin, { mobil })` → `{ grup, geceAyarla?, hazir?, sayi: { cizim, ucgen } }`. İşlev adları modüle özgü olur (`havaVeri`, `havaKur` …). Grubun adı eşsizdir.
- **Bina:** haritadaki/mahalledeki taban çıkarılır ya da `ozel: true` yapılır (çarpışma kalır, çizim modüle geçer). Mahalle binaları `g-<parça>-<no>`, harita binaları `o…`, `w…` kimliklidir. Yol yerleri `caddeVeri`'den sonra okunur (ilce-cadde.js kolları taşır).
- **Gece:** yeni ışık yok; `emissive` ve `grup.userData.lambalar = [[x, y, z], …]`.
- **Yüzey ve çarpışma:** üstünde yürünen ya da sürülen yer `zemin.yuzeyY`, engel `zemin.engelMi` sarılarak verilir; arazi düzlenecekse `araclar/ilce/<ilçe>/duz.mjs`.
- **Bütçe (modül başına):** masaüstü en çok 8 çizim / 40 bin üçgen, telefon en çok 6 çizim / 12 bin üçgen.
- **Bakmak:** `node araclar/ilce-yapi-studyo.mjs <ilçe> <modül> <kurIslevi> <etiket> x,z,y,hx,hz,hy …` (4–5 sn, az bellek; `MOBIL=1`, `GECE=1`). Oyunun tamamını açma: onu bağlayan oturum GitHub'da koşturur (`araclar/ilce-uzak.mjs`).
- **Kural:** görünüş videodan ve uydudan; bilinmeyen yüz sade geçilir ve dosya başında "tahmin" diye yazılır. Gerçek şirket, parti, marka adı ve logosu, kurum arması, kişi adı yazılmaz. Video karesi ve uydu görüntüsü oyuna konmaz.

## 4. Oyuna bağlama

1. `ornek/ilce.js` → `ILCELER`'e kayıt: `ad`, `veri`, `merkez`, `kapilar` (ana yolun harita kenarındaki iki ucu; komşu ilçedeki kapı da bu ilçeye çevrilir), `yer` tablosu. Yerler `node araclar/ilce-yer.mjs <ilçe> ad=x,z,en,boy,pay` ile (boş, yola bakan nokta), dolmuş hattı `… yol x,z>x2,z2` ile bulunur.
2. `ornek/giris.js` → ilçenin `acik: true` alanı ve yalnız emin olunan kısa `not`. Giriş metnini kullanıcı yazar.
3. Dene: `node araclar/ilce-goruntu.mjs <ilçe> <etiket> x,z,y,hx,hz …`, `node araclar/ilce-gecis-dene.mjs menu|gidis|donus|harita|av`. İşler (taksi, taşıma, dolmuş, tahtalar): `node araclar/ilce-is-dene.mjs <ilçe> [tahta taksi tasima dolmus]`.
   Gece `SAAT=21`, kış `MEVSIM=kis` (ortam değişkeni; `EK` içindeki saat işlemez).
   İşletme adları (`yerler.json`): `ilce-hazirla.mjs` market, banka, eczane gibi gerçek adları kendiliğinden genel ada çevirir (`ilce-isletme.mjs`); ilçe yapısının gece yanan lambaları için grubun `userData.lambalar` listesi (`[x, y, z]`) yeter, adını `ornek/isik-havuzu.js`'teki `ilceY` listesine ekle.

İlçe seçimi 2026-12-23'te ortak dosyalara (ornek.js, sahne.js, …) işlendi. Yalnız Doğubayazıt'ta olan bir yer (dağ, saray, AVM gibi) eklerken `ornek/ilce.js`'teki `DOGU` ile koru: koordinatı öbür ilçelerde başka bir yere düşer.
