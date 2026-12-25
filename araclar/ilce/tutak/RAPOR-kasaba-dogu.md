# Tutak kasabası: 10 parça bitti (2026-12-24, 18.10)

Ölçü Esri 2023 karesi ve videolardan. Kat sayıları ±1 tahmin. Oyunda denenmedi, commit yok.
Biten parçalar: karsi-dogu, karsi, karsi-bati, dogu-kuzey, dere-dogu, kuzey-orta, kuzey-bati, dere-bati, bati-yol, dogu-mezra.
Denetim temiz; kalan uyarı: kuzey-orta 27↔91 (~1 m²), 0,8 m altı kaldırım payları.

## Yapılacak
- Komşu ajan yolu taşıyınca denetim bozulabiliyor: en sonda 10 parçada `denetle` yeniden.
- D965 altında kalan, 2023'te olmayan evler: bati-yol no 19 (−1708,720; kaplamaya 4,2 m giriyor), dere-bati no 27 (−803,−1058; viyadük altında). Silinecek mi karar ver.
- kuzey-orta no 97 = Kuzey camisi (tutak-cami.js çiziyor; camiVeri kaldırıyor mu bak, yoksa sil).
- dere-bati'de haritada olmayan BEŞİNCİ cami: kırmızı kırma çatı, kubbe yok. Dam (−881.2,−822)(−862,−825)(−860,−811.5)(−877.8,−809.2); taş döşeli duvarlı avlu (−882.5..−852,−829..−803); beyaz minare tabanı (−862.5,−807.5), gölge ucu (−869.5,−816.7), ~21 m. Bina olarak çizilmedi, tutak-cami.js'e eklenecek.
- Köprü başındaki küçük cami: beyaz dam (72.5–81,348–358), kırmızı bölüm (79–90,357–366), minare tabanı (82.5,355.5), ~12 m; saçak (70–88,330–347) 5–6 m. karsi'den çıkarıldı; tutak-karsi.js ile karşılaştır.
- karsi'de yalnız videoda görülen cami adayı (v1 93 sn, v6 17 sn): ≈(−304..−280,589..615), 3 katlı bina olarak çizili; yeri ±15 m, belirsiz.
- Duvarlı yerleşke (238–430,320–500) otomatik bırakıldı; 1018 1020 1021 1029 1030 1032 1033 sahte görünüyor (çitli alan: adını yazma).
- siteler'de eksik kırmızı çatılılar: (−1460,−28), (−1472,15), (−1461,8).
- Yol 65 (okul) (−1303.6,275.9)–(−1245,211.4) arası gerçek eksenden ~5 m KB'da.
- Yol 208 (carsi) ~5 m GD'ya: (40,−440.7)(54.3,−458.6)(74.3,−475)(92.9,−492.9)(111.4,−511.4)(128.6,−524.3)(145,−538.6).
- Yol 113 (okul) 3–5 m batıya: (−885,−475)(−873.8,−420)(−858.8,−335)(−847.5,−280)(−840.5,−250).
- 224 ve 236'nın kuzey-carsi / carsi-bati uçlarında 3–6 m kayma.

## Büyük yapılar
- Hastane (OSM adı): kırmızı çatı (444–497,344–373) ~4 kat; doğu ek (515–538,342–359) ~3 kat; otopark (478–520,316–335).
- Okula benzeyen, ne olduğu kaynaksız: (255,−223.2)(270.6,−211.4)(250,−182)(235,−195.7), sarı cephe, vişne çatı, 3 kat.
- 5 katlı (58.5,−247.1)(78.1,−243.7)(74.4,−223.5)(54.4,−228.1); kuzey-bati dört 5 katlı blok (−1075..−972,−288..−231), 6 katlı (−922..−901,−216..−190), 4 katlı (−503..−469,−256..−222).
- karsi köprü doğusunda bitmemiş 6 katlı blok (84–110,253–273), halı saha (237–264,244–287).

## Emin olunmayanlar
- Kat: kuzey-bati 14, 69, 72, 105, 107; dogu-kuzey 25 (3), 51 (1); karsi-bati 45 (3); bati-yol'daki 2 katlılar. bati-yol (−1521,486) 1 kat tahmin.
- Yalnız videoda, çizilmedi: 4 katlı mavi-beyaz ≈(−237..−210,585–612); inşaat hâlinde evler ≈(−950..−920,−340..−300).

## Araç kusurları
- mahalle-bina-olc.py: `e` binası mozaik dışındaysa TypeError.
- `tam no` parçanın ölçmediği yolda sessizce etkisiz; `ek no bas <köşe sayısı> - : …` çalışıyor.
- 1000+ aday silinince altındaki başka aday çıkıyor; topluca sil.
- ilce-dugum 'yeni' sokakta KeyError; mahalle-kur TAM ucunu 1,2 m içindeki ölçüme oturtup kavşağı koparabiliyor.
