# Diyadin iş bölümü (2026-12-23)

Kasabanın uydu görünümü: `ciktilar/ilce-video/diyadin/genel.jpg` (sol üst köşe −2700,−3100; 0,3 piksel/m), parçalar `parca.jpg`, sınırlar `araclar/diyadin-parca.mjs`.
Yön: Ağrı yolu kuzeybatıdan girer, çarşı (−80…350, −200…150) ortadadır. Murat Nehri batıda, bazalt yarın dibinde akar; yarın üstü evlerle doludur.

## Herkes için

- Yalnız kendi parçalarının dosyaları (`araclar/ilce/diyadin/<parça>.mjs|.py`, `araclar/ilce/diyadin/komut/<parça>-*.txt`; `ornek/veri/diyadin/mahalle/<parça>.json` betikle üretilir). Başka dosyada hata görürsen düzeltme, raporda yaz. git, GitHub, tarayıcı, oyun sunucusu yok; başka ajan açma.
- Bilgisayarın belleği az: komutları tek tek koş, "bekliyor" görünen işi öldürme.
- Uydu karesi oyuna konmaz, gerçek işletme, parti, kişi adı yazılmaz. Görünmeyen şey uydurulmaz; tahmin olan yer dosyada ve raporda "tahmin" diye belirtilir. Boş arazide duvar yok, rastgele ağaç yok.
- Emniyet, jandarma, askerî ya da çitle çevrili güvenlik alanı gibi görünen yerlerin ayrıntısına girme; otomatik çıkan hâliyle bırak, ne olduğunu yazma.

## Bu uyduda farklı olanlar

- **Dam kayması:** dam, tabanından doğuya (biraz kuzeye) kaymış görünür: kat başına 0,8 m doğu, 0,2 m kuzey. Batı duvarı görünür. Turuncu dam çizgisi çatıyla, yeşil taban onun biraz batısıyla çakışmalı.
- **Kat okuma:** koyu şerit (batı duvarı + gölge) damın **batı-kuzeybatısında**; kat = şerit / 1,55 m. Kuzeydeki koyuluğa bakma. Katlar `araclar/diyadin-kat.py` ile okundu; yalnız gözle belli yanlışı düzelt (ağaç gölgesi, bitişik yüksek komşu katı fazla gösterir).
- **Hazır (Microsoft) tabanlar** aynı görüntüden çıkmıştır, dam çizgisine oturur. 1000–1999 numaralılar renkten bulunmuştur: bir kısmı araba, branda, avlu; karede bak.
- **Çarşıda bitişik dükkânlar** tek tabanda toplanmıştır: dam rengi, çatı sırtı ve yükseklik değişen yerden ayrı binalara böl (`sil` + `e`, ya da `temiz`).

## İş

`araclar/ilce/KILAVUZ.md` 2. bölüm geçerli. Otomatik sonuç iyidir: her evi baştan çizme; kareleri gez, yanlışları düzelt.
Aranacaklar: eksik bina, birleşik çizilmiş ayrı evler, yola giren bina, yanlış kat, sahte bina, yoldan kayık çizgi, uyduda görünen ama listede olmayan sokak.
Camiler: minare (doğuya uzanan ince açık çizgi) ve kuzeybatıya düşen ince gölge birlikte aranır. Cami listesi yöneticinindir; bulduklarını raporda köşe koordinatı, kubbe ya da kırma çatı, minarenin **taban** yeri ve gölge boyuyla ver (minare boyu = gölge / 0,365).
Bitti sayılması: `denetle` çıktısında kopan 0, yolu kesen duvar 0 ve ağaç 0, asfalta giren 0, çakışma 20 m² altında.
Rapor kısa: bina sayısı, düzelttiklerin, camiler ve büyük yapılar (köşeler, kat, renk), emin olamadıkların, denetim sonucu.

## Her parçada sıra

1. `ls ornek/veri/diyadin/mahalle/<parça>.json` yoksa parça henüz arka planda kuruluyor: öbür parçandan başla (kurulum sırası bitene kadar `baslat` koşma).
2. `python araclar/diyadin-kat.py <parça> --yaz`, çıktısına bak; `node araclar/ilce-kipi.mjs diyadin mahalle-duzelt <parça> < araclar/ilce/diyadin/komut/<parça>-kat.txt`, sonra `node araclar/ilce-kipi.mjs diyadin hepsi <parça>`.
3. Kareleri gez (`sh araclar/ilce-bak.sh diyadin <parça> 4 a=x0,z0,x1,z1 …`, kare en çok 230 × 230 m; bir komutta 3–4 kare), düzeltmeleri `komut/<parça>-1.txt`'ye topla, tek seferde uygula, `hepsi`, `ayikla`, `denetle`. En çok iki düzeltme turu; ufak kusur için üçüncü tur dönme.
4. Komut dosyası bir kez uygulanır; ikinci düzeltme yeni dosyaya (`-2.txt`).
5. Parça parça ilerle; bittikçe sonraki parçaya geç. Bellek az: bir anda tek komut.
