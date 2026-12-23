# Görev: Balık Gölü (Taşlıçay'ın simgesi)

Amaç: oyuncu arabayla ya da hızlı yolculukla göle varınca gerçek gölü görsün: geniş, sakin, dağların ortasında bir su; gerçek kıyı çizgisi, adası, taşlı ve çayırlı kıyısı. Uzaktan (dağdan, 10 km'den) da göl olarak görünsün. Kışın donmuş ve karlı.

## Elde olan
- Göl sınırı: `ciktilar/onbellek/taslicay/gol.json`, relation 2861302 (dört dış parça uç uca eklenir, bir ada). Kutu x 13093…19565, z −21622…−11245 (oyun koordinatı: x = (boylam − 43.377) × 85850, z = −(enlem − 39.633) × 111028). Yakındaki yerleşmeler, dereler, yollar ve tepeler aynı dosyada. Atıf zaten oyunda (© OpenStreetMap).
- Su yüzü yükselti verisinde yaklaşık 2.241 m (kaynak: Copernicus GLO-30; gölün üstünde düz). Kendin ölç.
- Arazi: `ornek/veri/taslicay/uzak.bin` (200 m'lik ağ) ve köy/yol çevresinde `koyler.bin` (20 m'lik karolar). Biçim ve örnekleme `ornek/koyler.js`, `araclar/ilce-koy.mjs`, `araclar/ilce-hazirla.mjs`.
- Uydu: `node araclar/ilce-uydu.mjs taslicay <Z> x0 z0 x1 z1` ve `python araclar/ilce-mozaik.py taslicay <Z> x0 z0 x1 z1 <piksel/m> <çıktı.jpg>` (Z 14 bütün göl, Z 17 kıyı ayrıntısı). Yalnız bakmak için; oyuna konmaz.
- Örnek göl: `ornek/tendurek-gol.js` (başkasının; yalnız oku). Örnek ilçe yapısı ve kanca biçimi `{ yer, veri, bos, kur }`: `ornek/merkez-nehir.js`, `ornek/ilce.js` (YAPILAR, ilceYapiKur).

## Yapılacak
1. `araclar/balikgolu-veri.mjs`: gol.json'dan sadeleştirilmiş kıyı çizgisini (gözle fark edilmeyecek kadar; masaüstü ve telefon için ayrı adım olabilir) `ornek/veri/taslicay/balikgolu.json` dosyasına yazar.
2. `ornek/balikgolu.js`: grup adı `balikgolu`. Su yüzü, sığ kıyı geçişi, kıyı bandı (çakıl, taş, çayır), ada; uydudan görünen kıyı özellikleri. Mevsim ve gece `ornek/tendurek-gol.js` gibi. Uzaktan görünmesi için kurulma uzaklığına bak: `ilceYapiKur` yapıyı `r + 900/1800 m`'de kuruyor; gölün `yer` yarıçapını buna göre seç, yükü küçük tut (telefonda en çok 6 çizim, 25 bin üçgen; yakın ayrıntı yalnız yakında).
3. Arazi suyun üstüne çıkmasın, su da havada durmasın: 200 m'lik ağ kıyıyı kabaca geçer. Çözümü sen seç (veri aşamasında göl tabanını alçaltmak, kıyıda ayrıntılı arazi şeridi…), ama ortak dosya değiştirme; `araclar/ilce-koy.mjs` ya da `ilce-hazirla.mjs` içine bir satır gerekiyorsa satırı raporda ver, ben eklerim. Ayrı betikte yapılabiliyorsa öyle yap (`ilce-duzle.mjs` örnek).
4. Göle varış: en yakın gerçek yolu bul (gol.json `highway`, `koyler.json` yolları); kıyıda durulacak bir nokta öner {x, z, yon}. Yol verisi göle ulaşmıyorsa söyle.
5. Araba suya girince ne olur: `ornek/koyler.js`'te göletler için ne varsa aynısı bu gölde de çalışmalı; değilse gereken satırı raporda ver.
6. Balık Gölü hakkında bilgi gerekiyorsa yalnız kaynaklı (Vikipedi, DSİ, Doğa Derneği …); kaynak adresini raporda yaz. Tesis, iskele, tekne yalnız uyduda ya da kaynakta görünüyorsa.

## Kurallar
Yalnız şu dosyalar: `ornek/balikgolu.js`, `araclar/balikgolu-*.mjs`, `ornek/veri/taslicay/balikgolu.json`. Gerekirse `ornek/veri/taslicay/uzak.bin` / `koyler.bin` yerine değişikliği yapan betiği yaz ve bana bırak: o iki dosyayı şimdi değiştirme (başka ajanlar okuyor).
git, GitHub, oyun sunucusu yok; başka ajan açma; bilgisayarın belleği az. Denemeyi tarayıcısız yap (node ile modülü kur, üçgen/çizim say, kıyı boyunca su-arazi farkını ölç). Görüntüyü ben GitHub'da çekerim: raporda bana 3–4 kamera noktası ver (x, z, yükseklik, bakılan x, z).
Yeni ışık yok; `onBeforeCompile` kullanırsan `customProgramCacheKey` ver. Yeni doku gerekiyorsa `ornek/varlik/` içindekilerden. Kod yorumları Türkçe, kısa.
Rapor kısa: dosyalar, sayılar (çizim, üçgen, su-arazi farkı), ilce.js'e girecek satır, kamera noktaları, emin olamadıkların.
