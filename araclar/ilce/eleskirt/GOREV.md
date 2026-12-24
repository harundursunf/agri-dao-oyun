# Eleşkirt iş bölümü (2026-12-24)

Uydu görünümü: `ciktilar/ilce-video/eleskirt/genel.jpg` (sol üst −2800,−2500; 0,33 piksel/m), yollarla `genel-yol.jpg` (−1100,−1700; 0,62), parçalar `parca.jpg`, sınırlar `araclar/eleskirt-parca.mjs`. Videolar: `ciktilar/ilce-video/eleskirt/VIDEO-NOTLARI.md`.
Dünya: x doğu, z güney (kuzey −z), metre. Çevre yolu (D100) güneyden geçer; eski ana cadde doğu-batı (z ≈ 150–300); dere kuzeyden gelir, kasabanın ortasından taş duvarlı kanalda akar.

## Herkes için

- Yalnız kendi işinin dosyaları: kasaba parçası için `araclar/ilce/eleskirt/<parça>.mjs|.py`, `araclar/ilce/eleskirt/komut/<parça>-*.txt` (`ornek/veri/eleskirt/mahalle/<parça>.json` betikle üretilir); köy için `araclar/ilce/eleskirt/koy/<id>.txt`; yapı modülü için sana adıyla verilen dosya. Başka dosyada, ortak araçta hata görürsen düzeltme, raporda yaz.
- git komutu, tarayıcı, oyun sunucusu yok; başka ajan açma. Bellek az: komutları tek tek koş, "bekliyor" görünen işi öldürme. Uydu sunucusu reddederse dur, bildir.
- Uydu karesi ve video karesi oyuna konmaz, GitHub'a gitmez. Gerçek işletme, parti, kişi adı yazılmaz. Görünmeyen şey uydurulmaz; tahmin "tahmin" diye yazılır. Boş arazide duvar yok, rastgele ağaç yok.
- Çitle çevrili askerî ya da güvenlik alanı gibi görünen yerlerin ayrıntısına girme; otomatik hâliyle bırak, ne olduğunu yazma.

## Bu uyduda farklı olanlar

- **Dam kayması:** dam, tabanından batıya kaymış görünür: kat başına 1,4 m batı. Doğu duvarı (pencereleriyle) görünür: **doğu duvarındaki pencere sırası sayısı = kat**, en güvenilir ölçü budur. Turuncu çizgi damla, yeşil taban onun doğusunda, görünen duvarın dibiyle çakışmalı.
- **Kat, gölgeden:** damın kuzeyindeki koyu şerit / 2,1 m. Kuzeyde bitişik yüksek yapı ya da ağaç varsa yanıltır.
- **Hazır tabanlar** (no < 1000) damın kendisine kesildi (`araclar/eleskirt-dam.py`), çoğu doğrudur. 1000–1999 numaralılar renkten bulundu: araba, branda, avlu olabilir; karede bak.
- **Çarşıda bitişik dükkânlar** tek tabanda toplanmıştır: dam rengi, sırt ve yükseklik değişen yerden ayrı binalara böl (`sil` + `e`, ya da `temiz`). `e` satırındaki köşeler **damın** köşeleridir.
- Kurulumdan sonra katlar `komut/<parça>-eksik.txt` ile gölgeden yeniden okundu (`araclar/eleskirt-eksik.py`); 5 kat ve üstünü doğu duvarındaki pencere sıralarından doğrula.

## Kasaba parçasında sıra (`araclar/ilce/KILAVUZ.md` 2. bölüm)

0. Her parçada bir kez: `python araclar/eleskirt-eksik.py <parça>`, `node araclar/ilce-kipi.mjs eleskirt mahalle-duzelt <parça> < araclar/ilce/eleskirt/komut/<parça>-eksik.txt`, `node araclar/ilce-kipi.mjs eleskirt hepsi <parça>`. `ciktilar/mahalle/eleskirt/<parça>/t1.jpg` yoksa parça arka planda daha kuruluyor: öbür parçandan başla, `baslat` koşma.
1. Kareleri gez: `sh araclar/ilce-bak.sh eleskirt <parça> 4 a=x0,z0,x1,z1 …` (kare en çok 230 × 230 m; bir komutta 3–4 kare) → `ciktilar/mahalle/eleskirt/<parça>/v-a.jpg`.
2. Düzeltmeleri `komut/<parça>-1.txt`'ye topla, tek seferde uygula (`node araclar/ilce-kipi.mjs eleskirt mahalle-duzelt <parça> < dosya`), sonra `hepsi`, `ayikla`, `denetle`. En çok iki düzeltme turu. Komut dosyası bir kez uygulanır.
3. Aranacaklar: eksik bina, birleşik çizilmiş ayrı evler, yola giren bina, yanlış kat, sahte bina, yoldan kayık çizgi, uyduda olan ama listede olmayan sokak. Her evi baştan çizme.

Bitti sayılması: kopan 0, yolu kesen duvar 0 ve ağaç 0, asfalta giren 0, çakışma 20 m² altında.
Rapor kısa: bina sayısı, düzelttiklerin; camiler ve büyük kamu yapıları (dam köşeleri, kat, renk, minarenin **taban** yeri ve gölge boyu; minare boyu = gölge / 0,83); emin olamadıkların; denetim sonucu.
