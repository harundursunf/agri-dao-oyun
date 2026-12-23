# Köyleri uydudan düzeltme

Köy verisi (`ornek/veri/<ilçe>/koyler.json`) `ilce-koy.mjs` ile üretilir ve **elle değiştirilmez**. Her köyün düzeltmesi
`araclar/ilce/<ilçe>/koy/<köy kimliği>.txt` dosyasında durur; üretim betiği hepsini kendiliğinden işler.

## Sayfalar

`ciktilar/ilce-koy/<ilçe>/<köy kimliği>/<n>.jpg` (çizimli) ve `<n>h.jpg` (yalnız uydu). 1000 × 1000 piksel, **5 piksel = 1 m**, yukarı kuzey.
Izgara çizgileri 100 pikselde bir, üstünde piksel sayısı yazar. Sayfaların köşesi `ciktilar/ilce-koy/<ilçe>/sayfa.json` içinde (`x`, `z`; `n` ev sayısı).

- beyaz çerçeve ev, turuncu cami, mor okul, açık mavi ahır, gri başka köyün evi; kırmızı sayı evin numarası
- kesik çizgi yol: sarı asfalt, pembe stabilize, açık mavi toprak; `Y123` yolun numarası; açık yeşil nokta çizgi mezarlık

## Ne aranır (önem sırasıyla)

1. **Eksik evler.** Otomatik veri saç çatıları bulur, toprak damlıların çoğunu kaçırır. Uyduda görünen her ev, ahır ve samanlık çizilir (≥ 20 m²).
2. **Cami.** Neredeyse her köyde vardır ama veride yoktur. Minarenin ince uzun gölgesi, kareye yakın taban, kubbe ya da kırma çatı aranır. Emin değilsen yazma; raporda söyle.
3. **Okul.** Geniş, düzgün bahçe içinde uzun yapı. Emin değilsen yazma.
4. **Yanlış evler.** Uyduda karşılığı olmayan çerçeve (kaya, saman yığını, çayır lekesi, tekne, göl kıyısı) silinir. Birkaç evi tek çerçevede toplayan taban silinip ayrı ayrı çizilir.
5. **Yollar.** Çizgi uydudaki yoldan 4 m'den çok kayıksa ya da evin içinden geçiyorsa yeniden çizilir. Köyün içindeki belirgin sokak yoksa eklenir (tarla izi, patika değil).
6. **Kaymış evler.** Çerçeve çatıdan 2 m'den çok kayıksa taşınır; bütün köy aynı yönde kayıksa `hepsinitasi`.
7. Çatı rengi ve biçimi kendiliğinden okunur; yalnız gözle belli bir yanlış varsa `cati` yaz.

Uydurma yok: görünmeyen ev, cami, yol yazılmaz. Boş arazide duvar çizilmez. Ağaç eklenmez. Askerî tesis ya da karakol gibi görünen, çitle çevrili
yerleşkelerin ayrıntısı çizilmez, düzeltilmez; olduğu gibi bırakılır.

## Komutlar

Her satır bir komut, `//` açıklama. Köşeler sayfadaki piksel olarak `sağ,aşağı` yazılır (ör. `412,388`); önce sayfanın köşesi verilir.

```
@ -11600 -23700               bundan sonraki pikseller bu sayfada (x ve z sayfa.json'dan)
ev 412,388 470,392 468,430    dikdörtgen: ilk iki nokta bir uzun kenar, üçüncü nokta karşı kenarda herhangi bir yer
ev 10,10 60,10 60,40 35,40 35,70 10,70     L biçimli ev: bütün köşeler sırayla (4 ve üstü nokta)
ahir A B C        cami A B C        okul A B C
ev A B C kirma kirmizi        çatı: kirma besik dam tek · renk: kirmizi bordo kiremit mavi yesil galvaniz gri toprak pasli beyaz ya da #rrggbb · kat1 kat2 kat3
sil 12 40 41                  evleri siler (kırmızı numaralar)
tur 17 cami                   evin türünü değiştirir (ev, ahir, cami, okul)
cati 17 besik mavi            çatısını değiştirir
tasi 17 1.5 -2                metre: doğuya 1,5, kuzeye 2
hepsinitasi 3 0               köyün veriden gelen bütün evleri
yolciz 123 A B C D            123 numaralı yolun ilk ve son nokta arasını yeniden çizer (uçları kendisi bağlar)
yolekle toprak A B C          yeni sokak (toprak, stabilize, asfalt); uç, var olan bir yola 9 m'den yakınsa kendiliğinden bağlanır
yolsil 123                    yalnız toprak yol ve sokak
yuzey 123 asfalt              yolun yüzeyi
mezarlik A B C D              mezarlık sınırı
temiz                         köye bakıldı, düzeltme gerekmedi
```

Çatı yazılmazsa toprak damlı ev için `dam toprak`, saç çatı için renk yaz: yeni çizilen evin çatısı kendiliğinden okunmaz, **her yeni eve çatı ve renk ver**.

## Denetim

`node araclar/ilce-koy-el.mjs <ilçe> denetle <köy kimliği>` hataları ve çakışan evleri yazar; sonuna sayfa numarası eklenirse (`… denetle k2292400160 3 5`)
sonucu `3s.jpg`, `5s.jpg` olarak çizer (yeşil = yeni çizilen). Sayfalarda olmayan bir yer için: `node araclar/ilce-koy-el.mjs <ilçe> bak <köy kimliği> <x> <z>`.

## Ajan olarak çalışıyorsan

- Payın `ciktilar/ilce-koy/<ilçe>/pay.json` içinde (dizi sırası = pay numarası; `ad`, `id`, `n` ev, `s` sayfa sayısı).
- Yalnız kendi köylerinin `araclar/ilce/<ilçe>/koy/<id>.txt` dosyalarını yaz. Başka hiçbir dosyaya dokunma; araçta hata görürsen düzeltme, raporda yaz.
- **Bilgisayarı yorma:** tarayıcı, oyun sunucusu, `ilce-koy.mjs`, toplu resim üretimi yok; başka ajan açma; git ve GitHub yok. Oyun içi denemeyi yönetici GitHub'da yapar.
- Köy köy ilerle: çizimli sayfalara bak (`n` ≥ 2 olanlar hepsi, en kalabalık olanlar önce; tek evli sayfaya yalnız köyün kenarındaysa), eksik görünen yerde `h` resmine de bak,
  dosyayı yaz, `denetle` ile işle, yalnız çok ev çizdiğin sayfaların `s` resmine bakıp kaymayı düzelt. Sonra öbür köye geç.
- Sayfa henüz çizilmemişse `node araclar/ilce-koy-el.mjs <ilçe> sayfa <id>` (tek köy) ile çizdir.
- Köy merkezinde ev olduğu hâlde sayfası olmayan yer kaldıysa (sayfanın kenarında ev kümesi sürüyorsa) `bak` ile yan sayfayı aç.
- Dosyanın ilk satırı `// <Köy adı>` olsun. Düzeltme gerekmeyen köyde dosyada yalnız `temiz` yazar.
- Rapor kısa: köy başına tek satır (eklenen, silinen, cami/okul bulundu mu, yol), sonra emin olamadıkların ve araçta gördüğün sorunlar.

## Yönetici sırası (yeni ilçe)

1. `araclar/ilce/<ilçe>.mjs` içindeki `msBina` listesinde ilçeyi örten bütün Microsoft parçaları olsun. Evi 0–15 olan köy çoksa parça eksiktir.
2. `ilce-koy.mjs <ilçe>`, sonra `ilce-koy-el.mjs <ilçe> liste`, `karo`, `sayfa hepsi`. Çatı okuma (`cati i/n`, sonra `catiyaz`) GitHub'da koşar; oraya yalnız sayı gider gelir, uydu resmi gitmez.
3. Köyler `pay.json` ile yan yana köylerden paylara bölünür, ajanlar düzeltme dosyalarını yazar.
4. Cami taraması: camiler 65–330 m², kıbleye dönük (Ağrı'da yaklaşık 190°), kırma çatılı, minare çoğunlukla kuzeybatı köşede. `ilce-koy-kirp.mjs` adayları tek resimde dizer. Yalnız minare gölgesi, minarenin kendisi ya da kubbe görülürse yazılır.
5. `ilce-koy.mjs <ilçe>` yeniden: düzeltmeleri işler, L biçimli evleri dikdörtgenlere böler, çift evi atar, boşta kalan yol ucunu bağlar, yola taşan evi kenara alır. Ardından `ilce-koy-yol-dene.mjs <ilçe>`.
6. `ilce-uzak.mjs gonder` ve `kos` ile oyun içi görüntü, telefon yükü ve taşıma işi denemesi.
