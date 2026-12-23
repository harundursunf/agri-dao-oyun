# Mahalle yapma kılavuzu

Doğubayazıt'ın mahalleleri oyunda gerçeğin aynısı olacak: yolun yeri, genişliği ve eğimi, binaların tabanı ve katı. Bu dosya, işi yeni bir oturumda (bu bilgisayarda ya da bulutta) aynı düzeyde sürdürmek içindir. Genel kurallar `AGENTS.md`'de; ikisi çelişirse orası geçerlidir.

## Durum

| Mahalle | Durum |
|---|---|
| Çiftepınar, Ağrı Caddesi, Uluyol, Koçkıran, Abdigör, İshakpaşa | bitti; İshakpaşa'nın kuzeydoğusu (dere boyu) `ishakpasa-kd`, Hürriyet ile arasındaki ana yolun (889) ekseni de orada |
| Vatan | bitti: `vatan` (x −6296'nın doğusu) ve `vatan-bati` |
| Ahmedi Hani | bitti, dört dosyada: `ahmedi-hani` (batısı), `ahmedi-hani-dogu`, z −3885'in kuzeyi `ahmedi-hani-kuzey` ve `ahmedi-hani-kd` (İshakpaşa'nın kuzey ucu da burada). `ahmedi-hani` yeniden kurulursa ardından `node araclar/mahalle-el/ahmedi-hani.mjs` (refüjlü caddeyi o yazar). Stat ve kortlar kodla: `ornek/stadyum.js`, denetimi `araclar/stadyum-dene.mjs` |
| Sarıgül (%95) | güneyi bitti (z −2700'ün güneyi, x −3385 ile −1620 arası). Kalan: kuzey kenarı (12 yolu Ahmedi Hani ile ortak) ve (−3875, −1485) çevresindeki evler. İshak Paşa yolunun kuzeydoğusundaki çitli alanın ayrıntısı çıkarılmaz |
| Barış | bitti: `baris` ve `baris-bati`; batısında, mahalle sınırının dışındaki ev sitesi `bati-kume` (x −8230 ile −7820 arası) |
| Sanayi | bitti: `sanayi`, `sanayi-orta`, `sanayi-bati` (doğudan batıya) |
| Büyük Ağrı | bitti: `buyuk-agri`, `buyuk-agri-orta`, `buyuk-agri-bati` (doğudan batıya), `buyuk-agri-kuzey`, `buyuk-agri-kb` (seyrek kuzey) |
| Hürriyet | bitti: `hurriyet`, `hurriyet-orta`, `hurriyet-kuzey` (güneyden kuzeye) |
| Yeni Mahalle | bitti: `yeni-mahalle`, `-orta`, `-kuzey`, `-kk` (güneyden kuzeye) |
| Hasankeyf | bitti: `hasankeyf`, `-kuzey`, `-dogu`, `-kd` (kuzeydoğudaki toplu evler), `-ky` (en kuzeydeki küme) |
| Batı girişi (Devlet Hastanesi, TOKİ evleri, Ağrı yolunun karşı yakası) | `toki`; mahalle sınırlarının dışında, x −10334 ile −8900 arası. Harita bunun için batıya uzatıldı (`harita-uzat.mjs`, ADIM=1 sonra ADIM=2). Hastanenin çevresi (çit, giriş takı, göbek, akaryakıt, pist, oyun parkı) kodla: `ornek/hastane-cevre.js` |

Mahalleler **sırayla** yapılır. `mahalle-kur.mjs` önceki mahallelerin sonucuna dayanır; iki oturum aynı anda komşu mahalle yaparsa sınır yolları ve `ornek/mahalle.js` çakışır.

## Koordinat

Dünya: x = (boylam − 44.1291) × 86011, z = −(enlem − 39.52038) × 111025. Kuzey −z, doğu +x, birim metre. İnce arazi ve yol verisi x −8797…2600, z −7102…2200 (`ornek/veri/meta.json` → `yakin`); en dıştaki 400 m kaba araziye karışır, orada mahalle yapılmaz. Sınırlar: `ornek/veri/mahalle/sinirlar.json`.

## Sıra

**Kısa yol (2026-12-23):** el dosyalarını elle yazma; `araclar/mahalle-duzelt.py <ad>` komutla üretir (`baslik`, `mahalle`, `sinir`, sonra karedeki piksel koordinatıyla `kare`, `sil`, `kat`, `e`, `tam`, `kaldir`, `yeni`…; komutların listesi dosyanın başında). Dökümde sınır için mahalle adı yerine `@<ad>` verilirse `SINIR` çokgeni kullanılır. Otomatik ölçülen yol ekseni ±1 m doğrudur, gözle okuma 1-2 m şaşar: yalnız 3 m'den büyük hatayı, kırığı ve iki kez kayıtlı yolu düzelt. En kısası: `python araclar/mahalle-baslat.py <ad> "<Mahalle>" x0 z0 x1 z1` (sınır, karolar, mozaik, `MAHALLELER` satırı), sonra yol ve bina dökümü (3 ve 4. adım), `mahalle-hepsi.sh`, ardından `python -B araclar/mahalle-kare.py <ad> 260 230 3`: bütün parçayı dörderli `t<no>.jpg` karelerine böler ve her karenin `mahalle-duzelt.py`'ye verilecek `kare` satırını yazar. Haritada olmayan sokağı var olan yola `bagla` ile bağla (ortak köşe açar); eğri ekseni `oynat` ile düzelt. Haritanın kenarındaki köylerin arazi karosu kasaba kutusunun içinde kasaba ağının altına iner (`koyler.js`).

Haritayı yeniden uzatırsan sıra: `harita-uzat.mjs`, `ana-yol-kaydir.py --yaz`, `kasaba-dere.mjs --yaz`. Yeni mahalle bitince `kasaba-dere.mjs --yaz` bir kez daha koşulur (yapılaşmış yerde dere çizilmez).

Eğim: `node araclar/yol-egim.mjs 9 x0,z0,x1,z1` yolların boyuna eğimini ve sahte tümsekleri listeler (2 sn). Düzlükte çıkıp inen yer çoğunlukla yükselti verisindeki bir çatıdır: `node araclar/zemin-duzelt.mjs --yaz` (sık evli yeri ve 500 m² üstü yapıların çevresini düzeltir; eski kutunun içi aynen kalır).

`U=ciktilar/mahalle/<ad>` (git'e girmez). Kutu, mahalle sınırından her yana ~80 m geniş olsun; ölçek 4 piksel/m.

1. `node araclar/mahalle-karo.mjs x0 z0 x1 z1`: uydu karoları (z19).
2. `python araclar/mahalle-mozaik.py $U/moz.npy x0 z0 x1 z1 4`: mozaik ve `kutu.json`.
3. `node araclar/mahalle-yol-dok.mjs "<sınırdaki ad>" $U/yollar.json` ve `node araclar/mahalle-bina-dok.mjs "<sınırdaki ad>" $U/ms.json`.
   Mahalle parça parça yapılacaksa burada `<ad>.mjs`'ye yalnız `SINIR`'ı yaz ve `node araclar/mahalle-kirp.mjs <ad>` koş: dışarıdaki bina ve sokaklar listeden çıkar. Bina numaraları değişir; `SIL` ve `KAT` yazıldıktan sonra sınırı değiştirme.
4. `python araclar/mahalle-yol-olc.py $U/moz.npy x0 z0 4 $U/yollar.json $U/olculen.json $U/ayar.json`. `ayar.json`: `{"asfalt":[yol no],"serbest":[no],"sinir":{"no":[-9,9]}}`; `sinir` değeri mutlaka [en az, en çok] dizisi.
5. Koyu asfalt caddeler için ayrıca `python araclar/mahalle-asfalt-olc.py $U <no no …> --yaz`. Bu, `yol-son.json`'ı okur: önce 4, sonra `node araclar/mahalle-kur.mjs <ad> --yol`, sonra 4 ve 5 yeniden.
6. `araclar/mahalle-el/<ad>.mjs` (sokak, sınır, zemin) ve `<ad>.py` (bina) düzeltme dosyalarını aç. Örnek: `ishakpasa.*`, mezarlıklı mahalle için `abdigor.*`.
7. `ornek/mahalle.js` → `MAHALLELER` dizisine adı ekle, `'yollar'`dan önce.
8. `sh araclar/mahalle-hepsi.sh <ad>`: zincirin tamamı (~20 sn). Elle düzeltme değiştikçe yalnız bunu koş.

`ornek/veri/mahalle/<ad>.json` üretilen dosyadır, elle değiştirme.

## Kaliteyi belirleyen adım: kare kare bakmak

Otomatik ölçüm tek başına yetmez. Mahalleyi 270 × 220 m'lik karelere böl ve **hepsine** tek tek bak:

- `python araclar/mahalle-yakin.py $U $U/k00.jpg 5 -n -y a=x0,z0,x1,z1` → ızgaralı kare; `-n` bina numarası ve katı, `-y` yol eksenleri. Piksel → dünya: x = x0 + px/k, z = z0 + py/k. Karışık yerde k = 9.
- `python araclar/mahalle-yol-kare.py $U <önek> k ad=x0,z0,x1,z1`: yalnız yollar.
- Kurduktan sonra `python araclar/mahalle-yol-bak.py $U $U/v1.jpg x0 z0 x1 z1 2.9 1`: sonuç uydunun üstünde. Eksenler asfaltın ortasında, tabanlar evlerin üstünde olmalı.

Bakarken: yolun üstünde, arabada, gölgede, boş toprakta sayılmış "bina"yı `SIL`'e yaz (1000+ numaralar renkten bulunur, çoğu yanlıştır); eksik binayı `e(kat, çatı, köşeler)` ile ekle; tek taban sayılmış bitişik blokları ayır.

### Kat sayısı
Kat ≈ kuzeye düşen gölgenin boyu / 4,26 m (±1). Otomatik ölçüm 4 katta keser. 90 m²'den büyük ve gölgesi 14 m'yi geçen her binaya ayrıca bak, `KAT={no:kat}` yaz. Koyu asfalt ve ağaç gölgeyi uzun gösterir.

### Eğik çekim
Uydu tam tepeden bakmaz: dam, tabanından kat başına ~0,8 m güneye kaymıştır (`egiklik {aci:0, k:0.26}`), yüksek yapının kuzey duvarı görünür. Kod damı kendisi geri kaydırır. Hazır taban kuzey duvarını da içine alıyorsa `EKLE={no:{'zeminde':1}}`. Yüksek blokların arasında yol damın altında kalır; ekseni görünen boşluğa göre değil bina tabanlarının ortasına göre koy. Dar sokakta yol evin üstünden geçiyorsa çoğu kez ev değil yol yanlıştır.

### Sokak düzeltme alanları (`<ad>.mjs`)
`SINIR` (zorunlu, işlenecek çokgen) · `GENIS {no:g}` · `YUZEY {no:'toprak'}` · `TAM {no:[x,z,…]}` ölçülen eksenin yerine · `SON {no:{sil,p}}` sondan köşe at, ekle · `UC {no:['bas'|'son',x,z]}` · `ARAYA {no:[x,z]}` · `SIRA`, `SONA`, `EK` (başka dosyada sabitlenmiş yol) · `YENI [{s,g,p}]` haritada olmayan sokak · `ZEMIN [['yamac'|'otopark'|'bahce',[…]]]` · `CARSI` (Ağrı Caddesi'ne bu kadar metreden yakın sokakta dükkân; yoksa 0) · `MEZARLIK`, `KORU`, `AGAC`, `CIPLAK`, `DUVAR_EV`.

Ortak köşe iki yolda **kuruşu kuruşuna aynı** yazılır; 0,04 m fark yol ağını koparır.

## Denetim (hepsi temiz olmadan bitti sayılmaz)

- `mahalle-kur` çıktısında "kopan 0".
- `node araclar/mahalle-yol-acik.mjs <ad>`: kaplamada duvar ve ağaç 0.
- `node araclar/mahalle-denetle.mjs <ad>`: 0,5–0,7 m'lik "YOLDA" satırları kabul (kaldırım payı); 1 m'den büyük olan düzeltilir, 3,8–5,8 m yolun binanın içinden geçtiğini gösterir.
- `node araclar/bina-cakisma.mjs`: çakışma yok.
- `cadde-dene`, `carsi-dene`, `yaya-dene` (tarayıcısız, yan yana koşulabilir): "sorun yok". `cadde-surus.mjs trafik`: refüj 0, ters 0.
- Oyun içi görüntü: `GIT=1 YAYA=1 MEVSIM=yaz SAAT=11 node araclar/cadde-goruntu.mjs <etiket> "u<x>,<z>,<yükseklik>,<bakılan x>,<bakılan z>"`; önceki hâl için `CIKAR=<ad>`. Bir kuşbakışı, iki üç sokak karesi yeter. Görüntüyü açıp bak.

## Windows dışında

- `PLAYWRIGHT=playwright-core TARAYICI=chromium` ortam değişkenleri tarayıcılı betikleri Edge'siz çalıştırır (`npm i --no-save playwright-core`, paket dosyasını değiştirme). Python'da numpy ve Pillow gerekir.
- Ekran kartı yoksa kare hızı ölçülmez; akıcılık için sayı verme.

## Kurallar

- Bulut oturumu yalnız kendi dalında çalışır; `main`'e göndermez, birleştirmez. Her mahalle ayrı commit, ileti Türkçe. Yalnız o mahallenin dosyalarını adlarıyla ekle.
- Uydu görüntüsü ve videolar yalnız bakmak ve ölçmek içindir: oyuna konmaz, commit edilmez.
- Uydu karosu ya da başka bir servis erişimi reddederse (403, ağ kuralı) engeli dolanma; dur ve bildir. Tapu servisi bunu yapıyor, kullanılmaz.
- Gerçek işletme ve marka adı yazılmaz. Bilinmeyen (minare, renk, yapının türü) tahminse raporda açıkça söylenir.
- Yürüyüş çarşısı (`ornek/carsi.js`) çizgisine dokunulmaz, orada araba olmaz.

## Vatan'dan öğrenilenler

- Refüjlü çevre yolu ve caddede eksen, yeşil orta şeridin kenarından ölçülür (şerit kenarı + kol genişliğinin yarısı + 0,3 m); otomatik ölçüm bunlara dokunmaz, eski eksen 5–6 m kaymış olabilir. Yeni eksen `EK` ile yazılır, bağlanan bütün yolların ortak köşesi de birlikte taşınır.
- Başka mahallede ölçülüp sabitlenmiş yol (447–451 gibi) yine `EK` ile değiştirilir: `{eski, uc:'bas', sil: bütün köşe sayısı, p, sabit:1}`.
- Harita kenarındaki (x < −6297) tabanlar `SIL`'e yazılır; her silmeden sonra altından yenisi çıkabilir, liste boşalana dek yinele.

## Sarıgül'den öğrenilenler

- Seyrek, toprak yollu kenar mahallede haritadaki eksen 5-10 m kayık olabiliyor ve otomatik ölçüm bunu düzeltemiyor (yol ile tarla aynı renk). Kurduktan sonra `mahalle-yol-bak.py` ile bak, kayanı `TAM` ile köşe köşe yaz. Çizgi yolun üstünü kapatıyorsa aynı yere çizgisiz de bak.
- Yeni yolun orta köşesi başka bir yolu kesiyorsa o yola `ARAYA` ile aynı köşeyi ekle; yoksa kavşak kurulmaz.
- Hazır tabanın aynısı iki kez gelebilir (biri 2-3 m kayık): dama oturanı bırak, öbürünü `SIL`.
- Penceresiz hangar: `e(1,'b',…,tur='depo',katYuk=5)`. Çok köşeli yapının damı düz çıkarsa `EKLE={no:{'cati':'kirma'}}`.
- `cadde-surus trafik` rastgeledir; park sayısı birkaç çıkabilir (sınır örneklerin binde biri), refüj ve ters 0 olmalı.

## Ahmedi Hani'den öğrenilenler

- Hiçbir yola bağlı olmayan yeni sokak `cadde-dene`de "yol ağı koptu" verir: ucunu var olan bir köşeye oturt ya da sokağı çıkar.
- `EK` bütün köşeleri silerse yolun tamamının genişliği değişir ve öbür mahalledeki evler kaldırıma girer; yalnız bu yandaki köşeleri sil (`uc`, `sil`), kalan parça eski genişliğinde kalır.
- Kuzeydeki mahallelerde sarımsı toprak sararmış ağaç sanılır (oyunda çıplak arazide ağaç görünür): `mahalle-duzelt.py` komutu `sari 0`.
- Yapay çim uyduda ağaç sanılır, avludaki araç ve gölge duvar sanılır: böyle alan için `stadyum.js`teki `stadyumBos` gibi bir boş alan ver.

## Hastane ve TOKİ'den öğrenilenler

- Biçimi kutuya uymayan yapı (hastane, TOKİ bloğu, lojman, okul, belediye) `ornek/bina-kalip.js`'te bir **kalıptır**; mahalle verisinde binaya `"kalip":"ad"` yazılır. `yon:[x,z]` ön yüzün baktığı taraf, `zeminde:1` uydu eğikliği payını kapatır, `levhali:1` tabelayı açılışta toplatır, `kRenk`/`kDam`/`kBant` duvar, çatı ve tabela bandı rengi.
- Kalıba oyunu açmadan bak: `node araclar/kalip-studyo.mjs [ad ...] [--mobil] [--sade]` (10–15 sn, `ciktilar/kalip/`). Üçgen sayısını da yazar. Stüdyonun ışığı oyununkinden sıcaktır; açık renk duvar oyunda yeşile çalar, son bakış oyunda.
- Tek boy toplu konutta otomatik ağaç ve duvar ölçümü gölgeyi, kaldırımı ağaç sanar: `oto : halka` ölçümü yalnız o halkalarda kullanır, `duvarsiz 1` ölçülen duvarları atar, `duvar : u,v …` elle duvar koyar.
- Cam cephede camla çerçevenin rengi çok ayrıysa uzaktan dama tahtası gibi görünür; ikisini yakın tut.
