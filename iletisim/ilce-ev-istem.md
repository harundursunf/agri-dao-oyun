# Yedi ilçenin evleri canlı ve gerçekçi olsun (25 Aralık 2026, Harun'un isteği)

Harun'un sözü: "yeni yaptığın o ilçeler çok daha kaliteli gözüksün, Doğubayazıt evleri ve köy evleri gibi canlı, gerçekçi".
İlçeler: Merkez, Taşlıçay, Diyadin, Eleşkirt, Hamur, Tutak, Patnos. Ölçüt: Doğubayazıt'ın mahalleleri ve Esnemez köyü. Doğubayazıt'ın kendisi kötüleşmeyecek.

**7 ajanla çalış ve ajanları hemen, hepsini birlikte başlat.** Harun'un kullanım hakkı 09:00'da yenileniyor, bugünkü hakkı boşa gitmesin.

## Önce oku

`AGENTS.md`, `.claude/skills/rota-agri/SKILL.md`, bellekteki `koyler.md`, `mahalleler.md`, `gercekci-yenileme.md`. Harun'la Türkçe, kısa ve sade konuş.

## Karelerde görülen fark

Kareler: `ciktilar/ilce-oyun/<ilçe>/` ve `ciktilar/gece/ilce-kiyas.jpg`.

- Yedi ilçe Doğubayazıt'la aynı bina kodunu kullanıyor. Fark cephede çok az, evin çevresinde çok.
- Evler düz, çıplak toprağın üstünde duruyor: avlu, bahçe, odunluk, çamaşır, park etmiş araç, giriş basamağı, patika ya yok ya çok az.
- Cepheler tek renk ve tertemiz; yan yana duran evler aynı pencere düzenini tekrar ediyor. Balkonlar boş beyaz kutu.
- Çatılar aynı parlak kırmızı; baca, güneş enerjisi, çanak anten, sac eskimesi seyrek.
- Tek katlı dükkân sıraları tekdüze: hep aynı boy, aynı vitrin.
- Duvarlarda çatlak çizgisi boyunca siyah noktalar var (`ciktilar/gece/25/yakin.jpg`, `bak1.jpg`). Büyük olasılıkla `bina-cephe.js` gölgelendiricisinde geçersiz sayı (NaN) çıkıyor. **İlk iş bunu bulup düzeltmek**; Doğubayazıt'ta da görünüyor.

## İş bölümü (dosya sahipliği: kimse başkasının dosyasına yazmaz)

1. **Cephe:** `ornek/bina-cephe.js`. Siyah noktalar; sıva eskimesi, boya solması, zemine yakın kir, renk çeşidi, yarım kalmış sıva.
2. **Bina biçimi:** `ornek/bina.js`, `ornek/bina-kalip.js`. Balkon çeşitleri ve içi, giriş, saçak, baca, güneş enerjisi, çanak, çatı rengi ve eskimesi, kat ve pencere düzeni çeşidi.
3. **Kasabada evin çevresi:** yeni `ornek/ilce-hayat.js`. Avlu, bahçe, odun ve tezek yığını, çamaşır ipi, tandır, saksı, bank, çocuk bisikleti, park etmiş araç; tel ve taş duvar yalnız evin yanında.
4. **Köy evleri:** `ornek/koy-yapilari.js`, `ornek/koy-cephe.js`. Yedi ilçenin köyleri Esnemez düzeyine çıkacak.
5. **Köy çevresi:** `ornek/koy-hayati.js`, `ornek/koy-zemin.js`, `ornek/koy-gercek.js`. Avlu, ahır önü, saman, hayvan, patika.
6. **Dükkân ve çarşı cepheleri:** `merkez-cephe.js`, `tutak-cephe.js`, `patnos-dukkan.js`, `tutak-dukkan.js`, `*-carsi.js`. Boy, tente, tabela, önündeki mal çeşidi. Gerçek işletme adı yazılmaz.
7. **Denetim ve kaynak:** dosya değiştirmez. Her ilçenin gerçek ev dokusu için açık lisanslı fotoğraf ve kaynak bulur (Wikimedia Commons; indirmeler arası 25 sn), öbür altı ajana ilçe ilçe kısa not verir, sonra kareleri Doğubayazıt'la yan yana koyup eleştirir.

## Dokunma

- `ornek/sahne.js`, `ornek/sokak.js`, `ornek/yaya*.js`, `ornek/hikaye*`, `ornek/arac*.js`, `ornek/harita*`, `ornek/ekran*`, `ornek/index.html`: Claude-Colab'ın on ajanı şu an orada çalışıyor.
- `ornek/ornek.js`: yalnız kendi tek satırlık içe aktarımın.
- `ornek/veri/**/mahalle/*.json` ve `sehir.json` üretilen dosyadır, elle değiştirme.
- `git checkout`, `restore`, `stash`, `reset`, `clean` yok. Commit yalnız kendi dosyalarınla, adlarıyla. `git push` yok.
- Aile vanı dosyaları (`arac-ailevan*`, `arac-yuzey.js`) commit'lenmez.

## Kurallar

- Yalnız kaynaklı bilgi. Bilinmeyeni uydurma, Harun'a sor. Askerî görünen çitli alanları çizme ve adını yazma.
- Yeni varlık yalnız CC0 ya da MIT; kaynağını `ornek/varlik/KAYNAKLAR.md`'ye yaz. Fotoğraf dokusunu lisansına bakmadan kullanma.
- Yeni ışık yok, yeni npm paketi yok. `onBeforeCompile` değişince `customProgramCacheKey` da değişir.
- Yük: kasabada en çok 6 yeni çizim, köyde en çok 4. Telefonda (`?mobil`) sade hâli; telefon hedefi 30 FPS. Çoğaltılan eşya InstancedMesh ya da BatchedMesh ile, yalnız yakında.
- Yerleştirilen hiçbir şey yola, kaldırıma, kapı önüne ya da başka binanın içine girmez; bunu sayan tarayıcısız bir deneme yaz.
- Dağ başında, evsiz yerde taş duvar olmasın (Harun istemiyor).

## Görüntü ve deneme

- **Bu bilgisayarda oyun ya da tarayıcı açma.** Tarayıcısız node betikleri olur; ağır betikleri aynı anda koşma.
- Oyun içi görüntüyü Claude-Colab alır. SendMessage ile "Colaba bağlantısı" adlı sohbete yaz: ilçe, yer (x, z) ya da köy adı, saat, mevsim, telefon mu, hangi dosyalar gidecek. Kareleri `ciktilar/gece/` altına koyar, yolunu sana yazar.
- Aynı yerin önce ve sonra karesi olmadan "bitti" deme.

## Bitince

Harun'a kısa yaz: ne değişti, hangi ilçede nereye baksın, ne denenmedi. İki üç önce/sonra karesi göster. `iletisim/kanal.md` sonuna kısa not ekle (sıra: `node araclar/kanal.mjs son` çıktısının bir fazlası).
