# Patnos iş bölümü (2026-12-24)

Dünya: x doğu, z güney (kuzey −z), metre. Kasaba ağı −3800…3800 × −2900…4300 (16 m); köy karosu 20 m.
Uydu görünümü `ciktilar/ilce-video/patnos/genel.jpg`, parçalar `parca.jpg`, videolar `VIDEO-NOTLARI.md` (aynı klasör). Yer bilgisi: `araclar/ilce/patnos/KAYNAKLAR.md`. Kalınan yer: `DEVAM.md`.

## Herkes için

- Yalnız kendi işinin dosyaları. Kasaba parçası: `araclar/ilce/patnos/<parça>.mjs|.py`, `araclar/ilce/patnos/komut/<parça>-*.txt` (`ornek/veri/patnos/mahalle/<parça>.json` betikle üretilir). Yapı modülü: sana adıyla verilen dosyalar. Başka dosyada, ortak araçta hata görürsen düzeltme, raporda yaz.
- git komutu, tarayıcı, oyun sunucusu yok; başka ajan açma. Bellek az: komutları tek tek koş, "bekliyor" görünen işi öldürme, kendi başlatmadığın sürece dokunma. Bir komut 2 dakikadan uzun sürecekse arka planda koş. Uydu ya da harita sunucusu reddederse dur, bildir; başka yoldan dolanma. Karolar inik: yeniden indirme yok.
- Uydu karesi ve video karesi oyuna konmaz, GitHub'a gitmez (GitHub herkese açık). Gerçek işletme, parti, kişi adı, kurum arması yazılmaz. Görünmeyen şey uydurulmaz; tahmin "tahmin" diye yazılır. Boş arazide duvar yok, rastgele ağaç yok.
- Çitle çevrili askerî ya da güvenlik alanı gibi görünen yerlere girme, ayrıntısını ve ne olduğunu yazma.

## Bakmak

- **Esri 2025-04-26 (asıl kaynak):** `python araclar/patnos-bak.py <çıktı.jpg> <piksel/m> x0 z0 x1 z1 [ms] [bina] [yol] [no]`. Okunan koordinat doğrudan oyun koordinatıdır. 200 × 200 m'lik kare 5 piksel/m uygun; daha yakında ayrıntı yok. **Bing yaz karesi** (eski ama yapraklı, daha keskin): sona `Z=19 kaynak=bing` ekle. Bugün olmayan yapı Bing'de durabilir: bina için hep Esri esas.
- Çıktıyı `ciktilar/ilce-video/patnos/<işinin adı>/` içine yaz.
- **Dam kayması (Esri):** dam, tabandan yükseklik başına 0,14 m batı ve 0,36 m güney kayık görünür (10 m'lik yapıda 1,4 m batı, 3,6 m güney). Kuzeydeki koyu boy (kuzey cephe + gölge) = 0,83 × yükseklik; yani yükseklik ≈ koyu boy × 1,2.
- **Video karesi:** `ffmpeg -v error -ss <saniye> -i ciktilar/ilce-video/patnos/v2.mp4 -frames:v 1 ciktilar/ilce-video/patnos/<işinin adı>/a.jpg`. Kareyi gözle oku: biçim, renk, oran.

## Kasaba parçası

`ilce-kipi` DEĞİL `patnos-kipi` kullan. `node araclar/patnos-kipi.mjs mahalle-duzelt <parça> < araclar/ilce/patnos/komut/<parça>-1.txt`, sonra `hepsi <parça>`, `ayikla <parça>`, `denetle <parça>` (ağaç adımı içindedir). Bakmak: `sh araclar/ilce-bak.sh patnos <parça> 5 a=x0,z0,x1,z1` → `ciktilar/mahalle/patnos/<parça>/v-a.jpg`; bütün katlar: `python araclar/patnos-kat-bak.py <parça> <çıktı.jpg> 150 48`.
Aranacaklar: tek tabanda toplanmış bitişik dükkânlar (dam rengi, sırt, yükseklik değişen yerden böl), yola giren bina, 4 ve üstü katlar, sahte bina (avlu, branda, araba), uyduda olup listede olmayan sokak. Her evi baştan çizme; en çok iki düzeltme turu. Komut dosyası bir kez uygulanır.
Bitti sayılması: kopan 0, yolu kesen duvar ve ağaç 0, asfalta giren 0, `node araclar/patnos-yol-bina.mjs <parça>` boş, çakışma 20 m² altında.

## Yapı modülü

- Biçim: `araclar/ilce/KILAVUZ.md` 3c (`YER`, `…Veri(sehir)`, `…Bos(x, z)`, `…Kur(zemin, { mobil })` → `{ grup, sayi: { cizim, ucgen } }`). İşlev adları modüle özgü ve eşsiz. Örnekler: `ornek/tutak-kamu.js`, `ornek/tutak-park.js`, `ornek/tutak-cami.js`, `ornek/hamur-cami.js`; ortak yardımcılar `ornek/tutak-ortak.js` (içe aktarma: başka ilçenin dosyası değişebilir, gerekeni kendi dosyana al ya da `ornek/patnos-ortak.js` varsa onu kullan).
- Bütçe, modül başına: masaüstü ≤ 8 çizim, ≤ 40 bin üçgen; telefon ≤ 6 çizim, ≤ 12 bin üçgen. Malzemeyi paylaş, geometriyi birleştir. Yeni ışık yok (gece `emissive` + `grup.userData.lambalar = [[x, y, z], …]`). `onBeforeCompile` varsa `customProgramCacheKey`. Doku kodla (canvas) ya da depodaki serbest dokular; yeni dosya indirme.
- Haritadaki taban: `…Veri(sehir)` modülün çizdiği yapının altındaki binaları kaldırır ya da `ozel: true` yapar. Kimliğe değil yere bak (parçalar yeniden kurulunca numara değişir). İkinci çağrıda ve boş veride hata vermez.
- Yürünen ya da sürülen yüzey `zemin.yuzeyY`, engel `zemin.engelMi` sarılarak. Haritadaki yolun üstüne engel koyma (yollar `ornek/veri/patnos/sehir.json` `yollar`).
- Arazi: yalnız kendi `araclar/ilce/patnos/duz-<ad>.mjs` dosyan (biçimi `duz.mjs` başında), sonra `node araclar/patnos-arazi.mjs` (~10 sn, hep ham hâlden başlar); yükseklik `node araclar/patnos-arazi.mjs y x,z …`. Araba yolunun eğimi en çok %12.
- `ornek/ilce.js`, `giris.js`, `isik-havuzu.js` ve öbür ortak dosyalara dokunma; en son yönetici bağlar.
- Tarayıcısız denetim: `node --import ./araclar/ilce-uc.mjs araclar/patnos-yapi-dene.mjs <modül> <kurIslevi>`.
- Görüntü yalnız GitHub'da: `node araclar/patnos-uzak.mjs "node araclar/patnos-studyo.mjs <modül> <kurIslevi> <etiket> x,z,y,hx,hz,hy …"` (`MOBIL=1`, `GECE=1`, `KIS=1`, `VERI=<işlev>`); bir koşuya 4 kamera, aynı anda en çok 3 koşu, sıra kendiliğinden beklenir. Gereksiz koşma.

Bitti ölçütü: `node --check`; yapı denetimi bütçe içinde ve sorunsuz; stüdyo görüntüsü video/uydu ile kıyaslandı, bariz fark düzeltildi; en az bir telefon ve bir gece görüntüsü. Rapor kısa: ne yapıldı, dosyalar, dışa verilen adlar, sayılar, iyi özet görüntünün yolu, neler tahmin, neler eksik.

## Eksik sokaklar (haritada olmayanlar)

Kasabadaki evlerin üçte biri haritadaki hiçbir yola yakın değil; o sokaklar uydudan elle okunur.
1. Bak: `python araclar/patnos-sokak-bak.py <çıktı.jpg> 2 x0 z0 x1 z1` (en çok 700 × 700 m; üstte ve solda dünya metresi). Pembe: haritada olan yol. Sarı: kendiliğinden bulunan öneri (yanılabilir). Yeşil: senin çizdiğin. Beyaz: parça sınırı, mavi yazı parçanın adı.
2. Yaz: `araclar/ilce/patnos/sokak/<parça>.txt`. İlk satır `kapat` (otomatik öneri kapanır, dosya tek doğru olur), sonra her sokak bir satır:
   `e x,z x,z x,z …` kabaca noktalar yeter (köşelerde ve 60–100 m'de bir): betik çizgiyi en çok 7 m içinde gerçek sokağa oturtur. İsteğe bağlı genişlik `g5` (`e g5 x,z …`; varsayılan 4). `d x,z …` oturtmadan olduğu gibi. `#` açıklama. Örnek: `sokak/kuzeydogu-4.txt`.
   Bir ucu haritadaki yola ya da daha önce yazdığın bir sokağa değmeli (9 m içindeyse kendisi oturur); önce ana sokak, sonra ona bağlananlar.
3. Oturt ve gör: `node araclar/patnos-sokak.mjs <parça>`, sonra yeniden bak. "ızgarası yok" derse arka planda üretiliyordur: öbür parçaya geç, sonra dön (kendin üretme).
- Çizilecek: arabanın geçtiği toprak, parke ya da beton sokak (iki yanı duvarlı/evli koyu kahve ya da açık gri şerit), evlere giden ortak çıkmazlar, mahalleyi bağlayan patika görünümlü araba yolu. Çizilmeyecek: tek evin avlu girişi, 25 m'den kısa çıkmaz, tarla kenarı, yaya patikası, bahçe içi, binanın içinden geçen hat, askerî görünen çitli alan.
- Sokak hangi parçada ise onun dosyasına; iki parçanın sınırında giden sokak yalnız birine.
- Haritada (pembe) olup uyduda gerçekte olmayan ya da evin içinden geçen yolu düzeltme, raporda yerini yaz.
- Eldeki öbekler (yola uzak evler): `node araclar/patnos-yolsuz.mjs 32 4` sana nereye bakacağını söyler.
