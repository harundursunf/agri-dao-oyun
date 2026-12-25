# Tutak merkez ve batı parçaları (24.12.2026, 18.15)

On bir parça yeni uyduya (Esri 2023-04-19) ve videolara göre baştan çizildi. Hiçbiri yarım değil. Koordinatlar dünya metresi (x doğu, z güney), yapı köşeleri TABAN, ±1 m.
Oyunda denenmedi, commit yok. Kat sayıları ±1.

## Parça parça

"Denetim temiz": kopan 0, yolda duvar 0, yolda ağaç 0, asfalta giren 0, yol-bina 0, bina-cakisma "çakışma yok". Bütün JSON'lar JSON.parse ile okundu.
Silinen/eklenen: her parça baştan çizildiği için eski kayıtların hepsi silindi, yenileri kondu.

| Parça | Bina | Silinen / eklenen | Durum | 4 ve 5 katlılar (yeni kareye göre) |
|---|---|---|---|---|
| carsi | 203 | 193 / 204 (sonra 1 eksildi) | bitti, temiz | 7 tane 4 katlı, 2 tane 5 katlı; (15,-80) uzun kırmızı dam 5 |
| carsi-bati | 68 | 60 / 68 | bitti, temiz | (-284,-272) 5 + bitişiği 4; (-463,-218) 4; (-475,-195) 4; (-388,-158) 4 |
| kuzey-carsi | 43 | 43 / 43 | bitti, temiz | yok; köşe sırası (-375…-355, -342…-290) 3 kat |
| kuzey-ucgen | 34 | 31 / 34 | bitti, temiz | (-55,-345) 5 |
| bahce | 53 | 50 / 53 | bitti, temiz | (-520,-184) 4; eski "6 kat" (-470,-30) gerçekte 1 |
| nehir-orta | 41 | 33 / 41 | bitti, temiz | (-108,93) yeşil damlı kule 5 (6 olabilir) |
| nehir-bati | 147 | 131 / 147 | bitti, temiz | (-326,-71) 4; (-249,-110) 4; (-260,62) 5; üçüncü 4: (-332,-48). Eski "6 kat" (-412,24) gerçekte 2 |
| bati | 97 | 83 / 97 | bitti, temiz (yol 92'nin ucu kısaltıldı) | (-613,-35) 5; (-618,-5), (-630,40), (-672,-180), (-672,-142) 4. Eski "6 kat" (-552,-42) gerçekte 2 |
| dogu-nehir | 199 | 175 / 199 | bitti; 1 kusur kaldı (aşağıda, yol 181) | (92,-92) 5 (yalnız videoda); (65,-56) 4 |
| okul | 53 | 65 / 53 | bitti, temiz; modülün yapıları bu parçadan silindi | yok; (-1157,-22) 3 |
| siteler | 69 | 59 / 69 | bitti, temiz | (-1085,-155) kırmızı damlı köşe bloğu 4 (iki kayıt); eski "4 kat" (-1236,-77) ve (-1332,-23) gerçekte 1 |

Küçük notlar: kaldırıma 0,8 m giren tek tük bina var (carsi 2, kuzey-carsi 1, nehir-bati 1, okul 1, dogu-nehir 2); asfalta giren yok.

## Kalan kusur ve sıradaki adım

1. **Yol 181** (dogu-kuzey parçası ölçüyor, dokunmadım): 3 katlı gri yapının (173,-97) içinden geçiyor. dogu-kuzey'in sıradaki komut dosyasına:
   `kare 0 0 1`
   `tam 181 : * 156,-108 162,-102 165.3,-95.5 171.3,-89.5 178,-84.2 184.3,-75.8 188,-65 189.3,-55 *`
   `gen 181:4`
   Sonra dogu-kuzey kurulur, `node araclar/tutak-yol-bina.mjs dogu-nehir` boş çıkmalı. Bu satırlar uygulanmadı, denenmedi.
2. **Yol 191** (o da dogu-kuzey'in): güney ucu (480,65) dolayında bitmeli. Engel olmasın diye bitişik yapıyı 3 m daralttım.
3. **Ağaç adımı değişti.** `tutak-agac.py` yıllarca eski Bing karesini okuyor; yıkılan yerleşkede, sahada, çimde ağaç kalıyordu. Yeni betik `araclar/tutak-agac-yeni.py` bunları Esri karesiyle eliyor (toplam 2.681 ölçümden 1.996'sı kaldı; okul'daki halka sınırından sonra oyuna giden 1.842).
   `hepsi`, `ayikla` ya da `tutak-agac.py` yeniden koşulursa sıra: `python araclar/tutak-agac.py P`, `python araclar/tutak-agac-yeni.py P`, `node araclar/ilce-kipi.mjs tutak mahalle-kur P`. Öbür kasaba parçalarında koşmadım; onlarda da gerekir.
   dogu-nehir JSON'unda çarşı modülünün kırmızı damlı salonunun altında 5, ek yapılarının altında 5 ağaç duruyor (avluda 0); modül kendi altını temizlemiyorsa silinmeli.
4. **Duvarlar:** okul dışındaki on parçada bahçe duvarları hâlâ eski Bing karesinden ölçülen duvarlar (siteler'de üç avlu elle eklendi). Yeni kareyle tek tek karşılaştırılmadı.
5. Yeni düzeltme için boş komut numaraları: carsi 8, carsi-bati 5, kuzey-carsi 4, kuzey-ucgen 3, bahce 4, nehir-orta 4, nehir-bati 3, bati 4, dogu-nehir 3, okul 6, siteler 3.
   Çizim kaynakları `ciktilar/mahalle/tutak/_dsl/` içinde (git'e girmez): `<parça>.dsl` düzeltilir, `sh ciktilar/mahalle/tutak/_dsl/uy.sh <parça> <sıra>` komutu üretir, uygular, kurar, denetler. `_dsl` klasöründeki kopya yeni yerinden koşulup denenmedi.

## Yolu düzeltilen yerler

- okul: 61, 65, 66, 70, 72, 73, 74, 75, 76, 124, 125; bati: 80, 92, 93; siteler: 26, 49, 50, 53, 55-59, 62, 71; carsi: 210, 213, 222; kuzey-ucgen: 237; bahce: 83.
- Yeni: siteler'de (-1221,-17)…(-1247,-61) sokağı, okul'da (-768,167)…(-806,105) toprak yol. Kaldırılan: 51 (yerinde yol görünmüyor).
- Batıda `sehir.json`'daki ham OSM eksenleri yeni kareye, Bing'den ölçülen eksenlerden çoğu yerde daha iyi oturuyor (ölçülenler 3-8 m kayık). bati-yol ve kuzey parçalarında da bakılmalı.

## Camiler (JSON'a cami eklemedim)

1. **(-1204,-82), kesin.** siteler parçasında; ev kaydı yok, yeri boş. Dam köşeleri: -1208.8,-92.1 · -1198.1,-91.4 · -1198.6,-72.5 · -1210.2,-73.9. Açık gri düz dam, beyaz duvar, 1-2 kat boyu. Kubbe gri, ortası (-1205.2,-80.9), çapı 6,4 m. Tek beyaz minare, dibi (-1210,-84.3); boyu yatmasından yaklaşık 26 m, gölgesi 15,6 m, ucu (-1217.4,-98). Önü taş kaplı meydan.
2. **(-174,-97), kesin** (carsi). Dam köşeleri: -182.1,-108.7 · -165.7,-108.3 · -166.2,-85 · -184,-85.8. Kırmızı kırma çatı, 2 kat boyu, kubbe yok; kuzeyinde 4 küçük açık renk kubbeli son cemaat yeri (z -110…-105). Tek ince minare kuzeybatı köşesinde, dibi (-182.9,-105.8), boyu yaklaşık 26 m (22-27); gölgesi kırmızı ek yapının damına düştüğü için ölçülemedi. Kuzeyde avlu, iki kırmızı ek yapı.
3. **(-92,20), cami değil.** Minare yok; damında güneş paneli, kuzeyinde yarım daire çıkma, 4 kat. İşlevi bilinmiyor.
4. Yeri bulunamayanlar: videoda (1. video 3-9. sn) köprünün doğusunda, kuzey kıyıda ince açık renk bir minare; 70-74. sn'de kuzey mahallelerde iki minare.

## Büyük ve kamuya benzeyen yapılar (işlevleri bilinmiyor, ad yazılmadı)

- (-1085,22) ve (-1027,125): tek katlı kırmızı kırma çatı, taş kaplı duvarlı avlu (okul parçası; avluları `zemin otopark`).
- (-865,-135): U biçimli, tek katlı, somon çatı. (-140,-100): koyu kahverengi damlı, 4 katlı, taş meydan kenarında.
- (-351,83): beyaz, 2 katlı küp. (-275,185): ırmak kıyısında büyük beyaz salon. (-98,-8): beyaz salon, 4 kat boyu.
- (-1270,25): pembe-kahve, köşe yapısı, 4-5 kat; bati-yol parçasında, çizmedim.

## Çarşı sokağı (videolar, 2025)

Asfalt, orta refüj yok, iki yanda park etmiş araba. Kaldırım kenarında sırayla budanmış küçük yuvarlak ağaçlar; batı kesiminde güney yanda tek kollu, eğri kollu direkler. Tek katlı bitişik dükkânlar kırmızı, kahve ve açık sac damlı; köşelerde 2-5 kat. Dükkân cepheleri kendiliğinden geliyor.

## Kuşkulu olanlar

- Yalnız videoda görülen, yeri tahmini: (92,-92) 5 katlı, (-436,-264) L biçimli 3 katlı, (-438,-146) 2 katlı kırmızı.
- 2023'ten sonra damı değişenler 2025 videosuna göre: (-427,-282), (-283,8). (-62,-275) 3 kat, 4 olabilir. (-1064,-175) 2 kat, 3 olabilir.
- Temel, yıkıntı, saman yığını, branda ve damsız havuzlu yapı (-962,95) çizilmedi. Ağaç altında kalan ekler kaçmış olabilir.
- nehir-orta'nın son küçük düzeltmesinden sonra resme yeniden bakılmadı, yalnız denetlendi.

## Ortak betiklerdeki kusurlar (dokunmadım)

- `mahalle-bina-olc.py`: tek katlı ve toprak/koyu damlı binada verilen özelliklerin üstüne `kerpic` yazıyor; `e … {"kat":1}` ya da `cati` verilince çöküyor. Çare: `e 2 …` ve ardından `ozel 2000+k {"kat":1}`.
- Aynı betik: silinen binanın altında kalan eski ölçüm yeniden ortaya çıkıyor; hepsi ayrıca silinmeli.
- `mahalle-kur.mjs`: `tam` uçlarını 1,2 m içinde yapıştırıyor, ara köşeleri yapıştırmıyor; ortak düğüm iki yolda aynı sayı olmalı, yoksa "kopan" çıkıyor.
