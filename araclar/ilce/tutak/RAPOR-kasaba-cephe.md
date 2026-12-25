# Tutak kasabası: kusurlar ve cepheler (2026-12-24)

Durum: 1. ve 2. bölüm BİTTİ.

## 1. bölüm, kusurlar (bitti; 21 parça kuruldu ve denetlendi)
- Yol kayıkları: 90'a yakın yolun ekseni 2023 karesinden yeniden okundu (65, 113, 208, 224, 236, 181, 191 dahil). Komut dosyaları: carsi-8, kuzey-bati-4, dogu-nehir-3/4, dogu-kuzey-7/8, karsi-6, bati-yol-6, okul-6, nehir-bati-3, karsi-bati-5, carsi-bati-5, dere-bati-4, kuzey-carsi-4, kuzey-orta-5, bati-4, dere-dogu-4/5, kuzey-ucgen-3. Hepsi bir kez uygulandı; BİR DAHA VERME (`e` satırları iki kez eklenir).
- Silinen: bati-yol 19, dere-bati 27 (yeni çevre yolunun altında), karsi-dogu 1018 1020 1021 1029 1030 1032 1033.
- siteler'deki kırmızı çatılılar siteler-2 ile zaten eklenmiş; kareyle karşılaştırıldı, yerinde.
- Kerpiç kuralı (mahalle-bina-olc.py 140. satır) kat 1 + koyu damlı elle eklenmiş evlerin `zeminde` ve `catiRenk` alanlarını siliyordu: doğu parçalarında 210 ev düzeltildi (e katı 2 + `ozel` {"kat":1}; komut dosyasında değil, duzelt.json'da ve .py'de).
- Yerinde düzeltilen tabanlar: dogu-nehir e72 ve e24, dogu-kuzey e15 ve e18, dere-dogu 171 → yeni e, dogu-kuzey 70 → yeni e.
- Ağaçlar: tutak-agac.py + tutak-agac-yeni.py doğu 10 parçasında ve dogu-nehir'de koşuldu.
- Denetim: kopan 0, asfalta giren 0, yolda duvar 0, yolda ağaç 0, çakışma en çok 7 m² (carsi-bati 52 × 53), yol ekseni içinden geçen bina 0 / 2203.

## 2. bölüm, cepheler (bitti; araclar/tutak-cephe.mjs)
| | Önce | Sonra |
|---|---|---|
| Cephe rengi | 19 | 1.708 |
| Dükkân bandı rengi | 1 | 12 |
| Tenteli dükkân (veride) | 0 | 28 |
| Balkonlu bina | 91 | 152 |
| Kat bandı olan bina | 91 | 167 |
| Yazılı dükkân tabelası | 0 | 234 (genel iş kolu, işletme adı yok) |
| Pencere ön ayarı (sınır 399) | 57 | 180 |
| Ayrıntılı üçgen, bütün binalar | 1.095.730 | 1.091.162 (telefon 243.384 → 253.044) |

- 56 evin rengi videodan okundu (kamera çözüldü, evler kareye izdüşürüldü; tablo betiğin başında). Öbür evler TAHMİN: aynı karelerin renk dağılımı, konuma bağlı; komşu evler ayrı renkte.
- Kerpiç, briket ve elle verilen evler korunur. Merkezde sıvasız evlerin yarısından çoğu boyandı (videoda az görünüyorlar).
- Tente yalnız önünde yola 1,75 m'den çok yer varsa, dükkânlı binada balkon yalnız 1,4 m'den çok yer varsa.
- Tabelalar ve kaldırımdaki mal: ornek/tutak-dukkan.js (tutak-carsi.js çağırır).
- mahalle-kur her koştuktan sonra: `node --import ./araclar/ilce-uc.mjs araclar/tutak-cephe.mjs` (ikinci koşuda sonuç değişmez).
