# Tutak: kaldığımız yer (2026-12-24, 23.00)

Önce GOREV.md, KAYNAKLAR.md, sonra bu dosya ve RAPOR-*.md. Commit yok (Harun söyleyince).

## Biten
- Kasaba: 21 parça (RAPOR-kasaba-dogu.md, RAPOR-kasaba-bati.md, RAPOR-kasaba-cephe.md). Yollar 2023 karesine oturtuldu.
- Ev cepheleri: araclar/tutak-cephe.mjs. mahalle-kur HER koştuktan sonra: `node --import ./araclar/ilce-uc.mjs araclar/tutak-cephe.mjs`.
- Dükkân tabelaları ve kaldırımdaki mal: ornek/tutak-dukkan.js (tutak-carsi.js çağırır).
- Zemin türü: `python araclar/tutak-zemin.py` (2023 karesi). Ortak ilce-zemin-sinif.py'yi Tutak'ta KOŞMA: eski karede tarlayı beton sanıyor.
- Yapı modülleri (ornek/tutak-*.js), tutak-yapi-dene hepsinde "sorun yok". Viyadük ölçü adı ister: tutak-viyaduk viyadukKur VIYADUK_OLCU.
- Köyler: 89 yerin hepsi elle düzeltildi (RAPOR-koy-*.md). Çatı türleri koy-cati.json (`ilce-koy-el tutak catiyaz`).

- Oyuna bağlandı (2026-12-24): ornek/ilce.js, giris.js, isik-havuzu.js; kapı Hamur ↔ Tutak. Kaydın kaynağı ilce-kaydi.mjs; orada bir yer değişirse ornek/ilce.js'teki tutak satırı da değişmeli (tutak-bagla.mjs artık "zaten bağlı" der). Patnos kapısı Patnos bitince.
- Dik yerler: araclar/tutak-dik-duz.mjs (tutak-arazi.mjs en sonda çağırır; yalnız iyileştiren değişikliği kabul eder). Ana yolun eğimi hamur-yol-egim.mjs'ten.

- Bağlı hâl denendi (2026-12-24, deneme-tutak 9bdc876; GitHub ve Colab): menü, park durağı, viyadüğün üstü, köprü yolu ve köy yolları (Ozanpınar → Bişi, Bolaşlı → Dikme) kusursuz. Kalan: Burnubulak → Doğangün'ün son 1 km'si sürülmedi, gerçek telefonda denenmedi. Aşağı ve Yukarı Kargalık Murat'ın iki yakasında, haritada köprü yok (yolla 34,8 km).

## Zincir (köy ya da yol verisi değişince)
`node araclar/tutak-koy-uygula.mjs` → `tutak-yolkaro yaz` → `tutak-arazi` → tutak-yan-egim, tutak-dik-yer, tutak-yuzey, ilce-koy-yol-dene, ilce-denetle, tutak-kat-dene, tutak-yer-dene, on tutak-yapi-dene, ciktilar/ilce-video/tutak/esri/hep-dene.mjs.
Kasaba yolu değişince ayrıca: tutak-yapi-dene (10 modül) + tutak-yer-dene.

## Açık notlar
- %25'ten dik 9 yer kaldı, hepsi köy ve ara yolda: (6321,14433) %42, (8743,−13334) %31, (7342,8554) %30, (8800,−13487), (7368,8538), (−13429,5640), (−5258,−1307), (7433,11881), (−20876,10575). Neden: 20 m'lik köy ızgarasında yakındaki alçak yol düğümü aşağı çekiyor.
- ilce-yoltara'nın viyadük çevresinde bildirdiği basamak/dik/engel yanılma: tarama tabliyenin altındaki zemini okuyor; doğrusu tutak-kat-dene. Köy yolu kenarındaki 20 "bina" ortak kodun koyduğu avlu eşyası gibi görünüyor (yol ortasına 1,3–1,85 m); tek tek bakılmadı.
- Y82 asfaltı (−12864,943)…(−11387,1953) uyduya göre 4–7 m, Dönertaş köprüsü (Y96) ~3 m kayık; Dönertaş çay geçişi (−13110,314) ve Yeniköy dere geçişi bağlanmadı (uyduda köprü görünmüyor). Bahçeköy 638/639/92 numaralı yolların sayfa dışı bölümleri 3–8 m kayık olabilir.
- Cami: Bahçeköy (−13536,5487) kubbesi açık, minaresi görünmüyor; oyun yine de minare çizer. Karacan (−19301,294), Çelebaşı (−11402,2331), Karaağaç (−16514,13828) uydudan. Minaresi görülmeyen adaylar: Dikme (−20240,−9650), Sarıgöze (−23911,−3857), Ozanpınar (−18591,−3600), Batmış (8351,−647).
- Çitli alanlar çizilmedi, adları yazılmadı: Öndül güneyi, Bintosun (2), Doğangün doğusu, Suvar batısı, Akyele doğusu.
- Bulunamayanlar: Dorukdibi, Doğangün, Çırpılı ve Kan kaleleri, Atabindi kaya mezarları, Damlakaya şehitliği. Ocakbaşı mezarlığının yeri orta güvenle (−7900,18438); çizilmedi. Bintosun mezarlığı haritada var (x 330…510, z 22450…22690).
- İsaabat kilisesi için belirsiz iki aday: (−1993,−11226), (−1972,−11179). Ortayamaç höyüğü adayı (−5699,−5789).
- Kasabadaki üç minarenin yeri bulunamadı (v1).
- Camilere "değen" 3 bina (g-carsi-46, g-carsi-56, g-kuzey-orta-57) gerçekten bitişik, hata değil.

## Harun'a sorulan, cevap beklenen
Özgün yerlerden hangileri (Ocakbaşı mezarlığı, Bintosun mezarlığı, Atabindi köprüsü); meydandaki krem anıt ve üç katlı beyaz yapı ne; cami ve çarşı caddesi adları; mahalle sınırları; ilçe giriş yazısı.
