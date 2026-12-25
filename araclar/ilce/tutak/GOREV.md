# Tutak iş bölümü (2026-12-24)

Uydu görünümü: `ciktilar/ilce-video/tutak/genel.jpg` (sol üst −3600,−2600; 0,3 piksel/m), numaralı yollar `p-kb.jpg`, `p-kd.jpg`, `p-gb.jpg`, `p-gd.jpg`, parçalar `parca.jpg`, sınırlar `araclar/tutak-parca.mjs`. Yer bilgisi: `araclar/ilce/tutak/KAYNAKLAR.md`.
Dünya: x doğu, z güney (kuzey −z), metre. Kasaba ağı −2400…2400 × −2096…2000 (16 m); köy karosu 20 m.
Murat Nehri kasabanın güneyinden doğudan batıya akar (z ≈ 150–270), tek köprü (20,108) → (70,303). Çarşı caddesi köprüden (−12,−58)'e, oradan kuzeybatıya (−438,−305)'e çıkar. Kuzeyde iki yeşil dere vadisi. Eski D965 güney kıyıda (z ≈ 300); yeni D965 kasabayı batıdan ve kuzeyden dolanır, uyduda YOKTUR (görüntü eski), silinmez.

## Herkes için

- Yalnız kendi işinin dosyaları. Kasaba parçası: `araclar/ilce/tutak/<parça>.mjs|.py`, `araclar/ilce/tutak/komut/<parça>-*.txt` (`ornek/veri/tutak/mahalle/<parça>.json` betikle üretilir). Köy: `araclar/ilce/tutak/koy/<id>.txt`. Yapı modülü: sana adıyla verilen dosyalar. Başka dosyada, ortak araçta hata görürsen düzeltme, raporda yaz.
- git komutu, tarayıcı, oyun sunucusu yok; başka ajan açma. Bellek az: komutları tek tek koş, "bekliyor" görünen işi öldürme, kendi başlatmadığın sürece dokunma. Bir komut 2 dakikadan uzun sürecekse arka planda koş. Uydu ya da harita sunucusu reddederse dur, bildir; başka yoldan dolanma.
- Uydu karesi ve video karesi oyuna konmaz, GitHub'a gitmez. Gerçek işletme, parti, kişi adı, kurum arması yazılmaz. Görünmeyen şey uydurulmaz; tahmin "tahmin" diye yazılır. Boş arazide duvar yok, rastgele ağaç yok.
- Çitle çevrili askerî ya da güvenlik alanı gibi görünen yerlerin ayrıntısına girme; otomatik hâliyle bırak, ne olduğunu yazma. Batıdaki çitli yerleşkeye (x −1210…−990, z −510…−300) parça açılmadı, dokunma.

## Bu uyduda farklı olanlar

- En yakın geçerli yakınlık 19.
- **Dam kayması yalnız güneye:** kat başına 1,4 m güney, doğu-batı kayması yok. Yalnız kuzey duvarı görünür (pencere sıraları gölgenin içinde koyu şeritler). Turuncu dam çizgisi damla çakışmalı, yeşil taban onun kuzeyinde kalmalı.
- **Kat** = damın kuzeyine uzanan koyu boy (kuzey duvarı + gölge) / 3,0 m. Batıdaki ince koyu şerit gölgedir: kat başına 1,2 m. Kuzeyde bitişik yapı ya da ağaç varsa yanıltır; o zaman batı gölgesine bak.
- Hazır (Microsoft) tabanlar bu görüntüden çıkmış, dam çizgisine 1 m içinde oturuyor: çoğu doğrudur, körlemesine silme.
- **Çarşıda** (carsi, carsi-bati, kuzey-carsi) bitişik dükkânlar tek tabanda toplanmış olabilir: dam rengi, sırt ve yükseklik değişen yerden böl (`sil` + `e`). `e` satırındaki köşeler damın köşeleridir.

## Kasaba parçasında sıra (`araclar/ilce/KILAVUZ.md` 2. bölüm)

0. `ciktilar/mahalle/tutak/<parça>/t1.jpg` yoksa parça arka planda daha kuruluyor: öbür parçandan başla, `baslat` koşma.
1. Kareleri gez: `sh araclar/ilce-bak.sh tutak <parça> 4 a=x0,z0,x1,z1 …` (kare en çok 230 × 230 m; bir komutta 3–4 kare) → `ciktilar/mahalle/tutak/<parça>/v-a.jpg`.
2. Düzeltmeleri `komut/<parça>-1.txt`'ye topla, tek seferde uygula (`node araclar/ilce-kipi.mjs tutak mahalle-duzelt <parça> < dosya`), sonra `hepsi`, `ayikla`, ağaç adımı, `denetle`. En çok iki düzeltme turu. Komut dosyası bir kez uygulanır.
3. **Ağaç:** `hepsi`den (ve silme yapan `ayikla`dan) sonra her seferinde `python araclar/tutak-agac.py <parça>` ve `node araclar/ilce-kipi.mjs tutak mahalle-kur <parça>`; yoksa biçilmiş sarı tarla ağaç sayılır.
4. Aranacaklar: eksik bina, birleşik çizilmiş ayrı evler, yola giren bina, yanlış kat, sahte bina (araba, branda, avlu), yoldan kayık çizgi, uyduda olan ama listede olmayan sokak. Her evi baştan çizme.

Bitti sayılması: kopan 0, yolu kesen duvar 0 ve ağaç 0, asfalta giren 0, `node araclar/tutak-yol-bina.mjs <parça>` boş, çakışma 20 m² altında.
Rapor kısa: bina sayısı, düzelttiklerin; camiler ve büyük kamu yapıları (dam köşeleri, kat, renk, minarenin taban yeri ve gölge boyu); emin olamadıkların; denetim sonucu.

## Yapı modülü

Kurallar ve bitti ölçütü `araclar/ilce/diyadin/GOREV-MODUL.md` ile aynı ("diyadin" yerine "tutak" oku), kısaca: `araclar/ilce/KILAVUZ.md` 3c biçimi (`YER`, `veri(sehir)`, `bos(x, z)`, `kur(zemin, { mobil })`); masaüstü ≤ 8 çizim, ≤ 40 bin üçgen; telefon ≤ 6 çizim, ≤ 12 bin üçgen; yeni ışık yok (gece `emissive`); `onBeforeCompile` varsa `customProgramCacheKey`; `ornek/ilce.js`, `giris.js`, `isik-havuzu.js` dokunulmaz (en son yönetici bağlar).
Görüntü yalnız GitHub'da: `node araclar/tutak-uzak.mjs "node araclar/tutak-studyo.mjs <modül> <kurİşlevi> <etiket> x,z,y,hx,hz,hy …"` (`MOBIL=1`, `GECE=1`, `KIS=1`, `VERI=<işlev>`); aynı anda en çok 3 koşu, sıra kendiliğinden beklenir.
Arazi: yalnız kendi `araclar/ilce/tutak/duz-<ad>.mjs` dosyan, sonra `node araclar/tutak-arazi.mjs`; yükseklik `node araclar/tutak-arazi.mjs y x,z …`. Araba yolunun eğimi en çok %12.

## YENİ UYDU VE VİDEOLAR (2026-12-24; kasaba parçalarında bundan sonra asıl kaynak bu)

Bing karesi çok eski (videolarda olan park, siteler, stat, birçok ev onda yok). Esri karesi 2023-04-19 tarihli ve indirildi; ayrıca Harun'un 6 videosu var: `ciktilar/ilce-video/tutak/VIDEO-NOTLARI.md` (kareler aynı klasörde `kare/`, özetler `v*-ozet-*.jpg`).

- Bakmak: `python araclar/tutak-yeni-bak.py bak <çıktı.jpg> <piksel/m> x0 z0 x1 z1` → yeni görüntü üstünde yeşil TABAN, sarı kat (3 piksel/m ve üstünde yanında no), pembe yol. `bos` eklersen çizgisiz. Kayması düzeltilmiştir: okunan koordinat doğrudan oyun koordinatıdır. Kare 200 × 200 m, 5–6 piksel/m uygun. Çizim `ornek/veri/tutak/mahalle/*.json`'dan: `hepsi`den sonra günceldir.
- Bu görüntüde dam tabana göre kat başına yalnız 0,5 m batı, 0,4 m kuzey kayar: 1–2 katlıda dam = taban sayılır. Kat ≈ damın kuzeyindeki koyu boy / 1,2 m (kaba); video varsa video esas.
- **Yeni bina eklemek:** `kare 0 0 1` altında dünya metresiyle `e kat d|k|b x,z x,z … | #renk | {"zeminde":1}`. `zeminde` şart: köşe tabandır, Bing eğikliğiyle kaydırılmaz. (Bing'den okunan eski `e` satırları olduğu gibi kalır.)
- **Yıkılmış / olmayan bina:** `sil no` (ölçülmüş) ya da `esil x,z`. Yeni görüntüde yerinde bina yoksa silinir. Yeşil taban yeni damla ±1,5 m tutuyorsa dokunma.
- Yeni yol: haritada varsa zaten çizilir (harita Bing'den yeni); eksikse `yeni sokak|toprak`.
- Otomatik "4, 5, 6 kat"ların bir bölümü yanlış (örnek: (375,47), (−462,−24) 6 değil): 4 ve üstü bütün binaları yeni kareden ve videodan denetle.
- Çatı rengi: yeni kareden. Çarşıda vişne/kırmızı saç ağır basar, düz dam azdır (v5).
- Tepe parkı (100…250, −520…−290), siteler (150…330, −730…−570) ve stat (−800…−720, −130…0) ayrı modülle çizilecek: oraya bina koyma; içindeki sahte binayı sil.
