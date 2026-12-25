# İlçe evleri: "önce" karelerinin denetimi (7)

25 Aralık 2026. Bakılan kareler bu sabahın "önce" kareleri: `ciktilar/gece/31/e1-<ilçe>/yer-goruntu/once-<ilçe>-{ev1,ev2,carsi,koy1,koy2}.jpg`. "Sonra" kareleri aynı yerlerden gelecek.
Yan yana sayfalar: `ciktilar/ilce-ev-kaynak/` içinde `o1-ev.jpg`, `o2-ev.jpg`, `o3-carsi.jpg`, `o4-koy1.jpg`, `o5-koy2.jpg`; kusurların büyütülmüşü `_q1.jpg` … `_q4.jpg`.
Kusurun sonundaki `→ n` işin düştüğü ajan. Sayılar `ornek/veri/**/mahalle/*.json` dosyalarından sayıldı.

## Genel hüküm
- En zayıf yer kasabada ev sokağı (ev1, ev2): duvar, kaldırım ve asfalttan başka bir şey yok. Kasabanın on altı ev karesinde kapı önünde odun, çamaşır, bank ya da saksı görünmüyor.
- Köyler sanılandan iyi: taş doku, baca, eşik, kuru taş duvar var; yedi ilçenin köyü Esnemez karesinden geri değil. Eksik olan avlu hayatı ve çeşit.
- Doğubayazıt'ın kendi karelerinde de aynı kusurlar var (siyah noktalar en kötü orada). Yani 1 ve 2'nin işi Doğubayazıt'ı da düzeltir; "kötüleşmedi" denetimi ona göre yapılacak.
- `once-dogubayazit-koy1` ölçüt olmaya uygun değil: kamera köyün boş kenarına bakıyor. "Sonra" çekiminde Esnemez'in içinden (merkez dolayı -19142, 6065) bir kare daha istenmeli → ana sohbet.

## Bütün ilçelerde (en çok kazanç burada)
1. **Siyah noktalar.** Üç ayrı yerde çıkıyor: sıva çatlağı boyunca zincir gibi (`merkez-ev1`, `merkez-ev2`, `tutak-ev2`, `eleskirt-carsi`), pencere sövesinin kenarında kesik çizgi (`taslicay-ev1`, `hamur-carsi`, `diyadin-ev2` kapısı), bulut gibi serpme (`dogubayazit-ev2`, ayakkabıcının üstü). Yalnız çatlak kodunu düzeltmek yetmez, söve kenarı ve serpme de denenmeli → 1
2. **Her evde aynı pencere ve subasman.** Kalın beyaz söve, çıkıntılı denizlik, eşit aralık; altta aynı koyu taş sıra → 2 (söve çeşidi: üçte biri sövesiz), 1 (subasman: düz çimento, taş ve boyalı karışık)
3. **Bahçe duvarı kapıyı ve pencereyi kapatıyor.** Duvar evin cephesine yapışık geçiyor: kapı saçağının direkleri duvarın içinden çıkıyor, basamak duvarın dışında kalıyor (`diyadin-ev2`); duvar kapının ve pencerenin önünde (`taslicay-ev2`); pencereyi yarıdan kesiyor (`diyadin-ev1`) → ana sohbet (duvarı çizen `ornek/bahce-duvar.js` kimsede değil; cepheye 1,5 m'den yakın ve koşut giden parça atlanabilir), 2 (saçak ve basamak duvar varsa çizilmesin)
4. **Bahçe duvarının bir bölümü dokusuz.** Hardal ve kahverengi düz kutu, üstü keskin (`merkez-ev1`, `diyadin-ev1`, `hamur-ev2`); briket dokulu olanlar iyi → ana sohbet (aynı dosya)
5. **Yarım kalmış kat yok.** Veride `yarim` hep `false` yazılı (`araclar/mahalle-kur.mjs:69`), `bina.js`teki %18'lik kural bu yüzden çalışmıyor; yedi ilçede 0 bina → 2 (2–3 katlının %6–8'inde tohumla açılabilir; dükkânlı ve kamu binası hariç)
6. **Dükkân boyu tek.** `dYuk` yazılı dükkânlarda Merkez 600'de 600, Patnos 456'da 456, Tutak 96'da 96 hep 3,7 m; Diyadin, Eleşkirt ve Hamur'da 3,7 ile 4,2 karışık. Doğubayazıt'ta 2,9–5,2 m arası 17 ayrı değer → 6
7. **Bahçe duvarı az.** Bina başına Doğubayazıt'ta 16,9 m, yedi ilçede 9,5–13,0 m: evler yola açık, arsa çıplak görünüyor → 3

## Merkez
1. `ev1`: krem evin duvarında iki kat boyu siyah nokta zinciri → 1
2. `ev2`: yolla evler arası bomboş açık bej; ev yere çizgi gibi oturuyor, dibinde ot, toprak, patika yok → 3
3. `carsi`: çarşı sokağında tek katlı uzun ev, 4 pencere, kapı yok; önünde ne mal ne eşya → 2 (uzun cepheye kapı), 6
4. `koy2` Çukuralan: yolda asfalt ile toprak keskin kenarlı yamalar hâlinde iç içe → ana sohbet (yol örtüsü, bizim yedi işin dışında)
5. `koy1` Ballıbostan: iki katlı evin sokağa bakan yüzü tek pencereli çıplak sıva; sağır duvarın dibinde hiçbir şey yok → 4, 5 (odun, tezek, bidon)

## Taşlıçay
1. `ev2`: beyaz duvar evin kapısını ve penceresini kapatıyor → ana sohbet, 2
2. `ev1`: beyaz çatının sac oluğu uzaklaştıkça titrek çizgiye dönüyor → 2 (oluk uzakta sönsün)
3. `carsi`: yokuşta subasman yanından geçen adamın başına varan koyu taş duvar olmuş; pencereler yukarıda, sokak kör → 1 (0,6 m üstünü düz sıva yap), 2 (basamak)
4. `koy1` Kumluca: iki katlı düz sıvalı evin duvarındaki koyu lekeler kurşun deliği gibi okunuyor; `eleskirt-koy2`, `diyadin-koy1`de de var → 4 (leke yerine geniş, soluk nem izi)
5. `koy2` Geçitveren: taş evin damı turkuaz bir bant gibi → 4 (bu sabah `koy-yapilari.js`te toprak rengine yaklaştırılmış görünüyor; "sonra" karesinde bakılacak)

## Diyadin
1. `ev2`: kapı saçağının direkleri bahçe duvarının içinden geçiyor, basamak dışarıda; karenin en göze batan kusuru → 2, ana sohbet
2. `ev2` sağ: geniş boş arsa, seyrek tek tük ot; evler uzakta dizili → 3
3. `ev1`: iki katlı evin alt penceresi duvarla yarıdan kesiliyor → ana sohbet
4. `carsi`: eğimde pencere denizliği kaldırıma değiyor → 2 (pencere altı, evin önündeki en yüksek zeminden en az 0,9 m)
5. `koy1` İsaağa: yol başında penceresiz, kapısız beyaz kutu; mahyasına köşeli beyaz çanak oturmuş; arkadaki iki çatı mor → 4 (çanak: 16+ kenar ve direk; mor sac griye ya da vişneye çekilsin)

## Eleşkirt
1. `koy1` Dalkılıç: yola bakan duvarda ince yatay-dikey çizgi titremesi, bütün yan yüzde pencere yok → 4 (doku uzakta sönsün)
2. `ev2`: sokağın sonundaki 5 katlı bloğun yüzü tamamen kör ve tek renk; kör olması gerçek, lekesiz olması değil → 1 (yağmur izi, kat çizgisi, sıva yaması)
3. `ev1`: duvar köşede havada bitiyor, kaldırımda sarı-yeşil üçgen kalmış → ana sohbet (veri)
4. `carsi`: karşıda dükkânlar güzel, iki yandaki evler dümdüz; pembe evin sıvası yakından alçı kabartması gibi → 1 (pürüz yarıya insin)
5. `koy2`: iki katlı evde kapı, pencere, parmaklık hep aynı parlak mavi → 4

## Hamur
1. `koy1` Aşağıgözlüce: dört elektrik direği evlerin tam önünde, biri kapının yanında → ana sohbet (direk yeri)
2. `koy1`: iki ev de aynı briket; kapı iki kanat arasında mavi yarıkla duruyor; çanaklar köşeli → 4
3. `carsi`: kaldırım yokuşta subasmanı kesiyor, taş sıra bir uçta kayboluyor; söve kenarı kesik siyah çizgi → 2, 1
4. `ev2`: iki yanda üç ayrı renkte dokusuz duvar parçası → ana sohbet
5. `ev1`, `ev2`: kasabanın damları gerçekte yer yer pas kahvesi (bkz. kaynak), oyunda hepsi temiz → 2

## Tutak
1. `ev2`: doymuş mavi binanın ortasından koyu yeşil kat bandı geçiyor; renk çifti yapay → 1 ya da 2 (bant, duvarın açık ya da koyu tonu olsun)
2. `ev1` sol: ev önü açık bej ve sarı-yeşil halı; geçiş yumuşak ama üstünde hiçbir şey yok → 3
3. `ev1` sağ: briket evin yola bakan yüzünde tek kapı, gerisi kör duvar; önü boş → 3 (odun istifi, bank), 2
4. `koy1` Ozanpınar: 2–3 m'lik taş duvar parçaları kapı önünde tek başına duruyor, avlu çevirmiyor → 5 ya da 4 (kısa parçayı at ya da köşeyi tamamla)
5. `koy2` Kaşönü: iki evin yol yüzünde birer küçük pencere, damda çimen yeşili bant → 4

## Patnos
1. `ev1`: sol baştaki büyük duvar bembeyaz, dokusuz, lekesiz; kare bununla açılıyor → 1 (kör duvara sıva izi, kir), 2
2. `ev1`: dükkânla kaldırım arasında çıplak bej şerit → 3, 6
3. `ev2`: koyu gri evin önündeki bahçe duvarı dokusuz açık gri düzlem → ana sohbet
4. `koy1` Alatay: evin köşesinden yola doğru uzanan taş duvar ucu açık bitiyor → 5 ya da 4
5. `koy2` Yukarı Göçmez: köyün ortası boş toprak; 92 köy ve 158 mezranın çatı verisi boş (25.653 yapının 17'si dışında), hepsi aynı kalıptan → 4, 5
İyi olan: `carsi` (kapalı kepenk, tabela, sarkan mal) yedi ilçenin en canlı çarşısı.

## Eski karelerde görülüp bunlarda çıkmayan (unutulmasın)
- Simsiyah dolu balkon korkuluğu, 5 katta 10 leke (`eleskirt/sur1-17`, `patnos/surus-sehir-12`) → 2
- Penceresiz, kapısız gri kutu yapı tarlada tek başına (`diyadin/dy-a3-21`) → 2
- Mavi ve beyaz bloğun dört yüzü de aynı pencereli; gerçekte yan duvar kör, gri (`merkez/mr-a1-12`) → 2, 1
- Tek katlı 3.326 yapı (yedi ilçe) 20 m'den uzun; tek ev gibi çiziliyor (`hamur/kasaba1-3`) → 2 (iki-üç eve böl: renk, kapı, saçak kotu)

## "Sonra" kareleri gelince denetim sırası
1. Siyah nokta kaldı mı (8 ilçe, ev1, ev2, carsi). 2. Duvar-kapı çakışması. 3. Yeni eşya yola, kaldırıma, kapı önüne girdi mi. 4. Aynı eşya yan yana tekrar ediyor mu. 5. Doğubayazıt dört karesi kötüleşti mi. 6. `gunluk.txt`: çizim ve üçgen artışı (önce: Merkez carsi 952 çizim, 4,28 M üçgen; Patnos ev1 482, 3,90 M).
