# Haritadaki yolların uyduya göre kusurları (sokak ajanlarından)

Düzeltme yeri `araclar/patnos-osm.mjs` (haritayı oyuna hazırlayan betik); hepsi toplanınca bir kerede.

## Merkez, doğu, güney (124 sokak, 14,2 km okundu)
Binanın üstünden geçen / yanlış yol:
- merkez-2: (-131..-90, z≈-340) kırmızı apartmanın, (-292..-245, z≈-319) kırmızı çatıların üstünden; (-100..-66, z≈-530) gerçek yol ~10 m kuzeyde
- merkez-3: (-873,115)→(-895,170) binanın üstünden · dogu-8: (2417,0)→(2402,85) evlerin üstünden
- guneydogu-6: (1108..1200, z≈2845) gerçek yol ~8 m kuzeyde · guney-8: (540..620, z 3030..3050) gerçek yol 8–10 m kuzeyde
- guneydogu-5: (1413,1217)→(1348,1430) z≈1320'nin güneyinde yol yok · guney-10: (-527,3307)→(-481,3334) şüpheli, gerçek giriş (-498,3388)
Kurulumdan sonra bakılacak (sokak binaya değiyor): (2340,966), (2271,923), (114,446), (1065,1425), (2408,115), (-740,636), (692,2817).
Bağlantı: dogu-4 (3200,-430) ve (3200,-543) doğuya sürüyor (kuzeydoğu parçasıyla birleşmeli); dogu-10 yolu (3797,-46), anayol x≈3770'te bitiyor.
Emin olunmayan çizilenler: guney-5 (-581,1672), guney-1 (-727,797) (-829,1119) (-808,1264), guneydogu-4 (1048,842), dogu-10 (3518,0).
Ev var, sokak net değil (çizilmedi): guney-2 (-300..-190, 1000..1070), (-522..-413, 1026..1230), (-673..-575, 1139..1264), (-735..-641, 1267..1362); guney-1 (-584..-450, 769..913), (-720..-608, 991..1051), (-885..-824, 933..1040); guney-3 (193..290, 1250..1333); merkez-2 (61..93, -594..-477); merkez-3 (-753..-672, 340..499); merkez-4 (-4..112, 455..508); guneydogu-1 (857..921, 376..515); guneydogu-4 (495..574, 767..881); dogu-3 (1403..1490, -172..-60); dogu-7 (1816..1905, 288..354), (1986..2103, 113..373).

## Batı (249 sokak, 38,1 km okundu)
İz yok, bahçeden/evden geçiyor: guneybati-14 (-1570,2623→-1520,2710) (gerçeği çizildi) · bati-10 (-1067,396→-1046,414) · guneybati-2 (-1772,982→-1710,952) · guneybati-6 (-1765,1217→-1747,1342), (-1400,1685→-1386,1746) kuşkulu · bati-6 (-2655,465→-2555,462), gerçeği z≈476 olabilir
Kaymış: bati-9 (-2383,707→-2400,815) 20–40 m batıda (gerçeği çizildi) · guneybati-2 (-1752,828→-1738,897) 5–10 m batıda · guneybati-1 z≈517 (x -1830…-1510) gerçekte 5–7 m kuzeyde · bati-5 (-1229,47→-1090,40) 5 m güneyde · guneybati-10 (-1379,1976→-1215,1970) 4 m güneyde · bati-10 (-1400,425→-1265,509) dam üstünde
Silik tarla izi: guneybati-3 (-2880,1270→-2803,1555), (-2833,1275→-2753,1525)
Emin olunmayan çizilenler: guneybati-1 (-1754,752→675), (-1632,681→-1677,620), (-1630,268→-1636,345); guneybati-6 (-1223,1177→-1287,1217), (-1199,1055→-1270,1021); guneybati-11 (-856,1812→-842,1885); guneybati-12 (-997,2389→-980,2480), (-1036,2580→-990,2530), (-1029,2409→-638,2253); guneybati-14 (-1507,2782→-1476,2858); guneybati-15 (-2902,3062→-2870,2930); bati-2 (-2970,-140→-3070,67); bati-9 (-2312,983→-2340,905); bati-10 (-1147,578→-1204,561); guneybati-2 (-1546,957→-1524,937) çok dar.
Yolu görünmeyen evler: guneybati-9 x -1394…-1314 z 2211–2601; guneybati-2 x -1929…-1785 z 978–1203; bati-10 x -1139…-1000 z 674–838; guneybati-6 x -1073…-998 z 1399–1547.
Uç denetimi: `node ciktilar/ilce-video/patnos/sokak-b/uclar.mjs <parçalar>`.

## Kuzey ve kuzeydoğu (24 Aralık 23.00)

Silindi (patnos-osm.mjs SIL; bahçenin ya da evin içinden geçiyordu): kuzey-1 dört parça, kuzey-4 (195,-1498), kuzey-5 iki parça, kuzey-8 (345,-998) ve (411,-1128), kuzeydogu-5 (1830,-1975), kuzeydogu-9 iki parça, kuzeydogu-10 iki parça, kuzeydogu-13 (1613,-790).
Ötelendi (OTELE): kuzey-3 z≈-1772 caddesi (10 m kuzeye), kuzey-8 (265,-1190) (8 m kuzeye), kuzeydogu-8 (875,-1212) (6 m kuzeye), kuzeydogu-11 (2487,-1500) (7 m doğuya).
Şüpheli, dokunulmadı: kuzey-1 (-20,-2372)→(118,-2365) · kuzey-3 (-70,-2150)→(33,-2037) · kuzey-4 (143,-1135)→(135,-1217) eve değiyor · kuzey-6 (-735,-1485)→(-615,-1200) iki paralelin batıdaki · kuzeydogu-1 (1180,-2427)→(1096,-2371) ve →(1280,-2407) · kuzeydogu-6 (2120,-2002)→(2080,-1897) · kuzeydogu-10 (2080,-1258)→(2158,-1258).
Dar geçit (3 m): kuzeydogu-3 iki, kuzeydogu-6 (1997,-1676)→(1943,-1589), kuzey-8 iki.

## Çerçeve (24 Aralık 23.05)

Oyunun kasabadaki çerçevesi Esri 2025 karesidir. Haritanın yolları ondan ortanca 3 m güneydeydi: patnos-osm.mjs KAY [0, -3]. Hazır evler (Bing zemini) 2,75 m batıda, 3,2 m kuzeydeydi: tabanKay ve bina-esri.json'daki g. Düzelince yola değen ev 2223'ten 1332'ye indi (araclar/patnos-cerceve.mjs), en az nokta (0,0)'da. Mahalle sınırları (parca.json) yollarla birlikte 3 m kuzeye alındı. Yukarıdaki listelerde okunan koordinatlar kaymadan öncedir.
