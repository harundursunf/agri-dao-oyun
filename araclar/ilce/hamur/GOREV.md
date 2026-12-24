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
