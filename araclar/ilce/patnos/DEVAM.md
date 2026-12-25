# Patnos: kaldığımız yer

Önce bu dosya, sonra GOREV.md ve KAYNAKLAR.md. Hiçbiri commit'li değil; oyuna bağlı değil.

## İş sırası (Harun, 2026-12-24 akşamı; Colab sohbeti iletti)
1. Harita, kasabanın bütün mahalleleri, çarşı, camiler, kamu yapıları, stat, ilçe girişi.
2. Köyler yalnız otomatik: ilce-koy, yol eğimi ve yana yatma, ilce-koy-yol-dene, ilce-denetle. Köy köy uydu sayfası gezme ve koy/<id>.txt yazma YOK.
3. Oyuna bağlama (Tutak bağlandıktan sonra, önce Harun'a sor, kanala yaz) ve oyunda deneme.
4. Köylerin uydudan elle düzeltilmesi, büyük köylerden başlayarak.
Özgün yerler: kaynaklı liste çıkar, seçimi Harun yapar. Commit yalnız Harun söyleyince.

## Bilgisayar
Boş bellek az (21.34'te 0,7 GB). Tutak sürerken en çok 2 ajan. Tarayıcı yok. `du` gibi karo klasörünü gezen komut koşma (dakikalar sürüyor).

## Biten
- Ham veri ciktilar/onbellek/patnos/: OSM (*-ham.json), yükselti N38 E042/E043, arazi örtüsü ortu/patnos-ortu.tif (araclar/patnos-ortu.mjs), bina parçaları ayar dosyasında (dördü ilçenin tamamını örtüyor).

- Karolar: Esri 18 (kasabanın tamamı) ve Bing 19 (evlerin çevresi), 2026-12-24 21.50. Yeniden indirme YOK.
- Harun'un 8 videosu: `ciktilar/ilce-video/patnos/VIDEO-NOTLARI.md`.
- `ilce-hazirla patnos` ve `ilce-koy patnos` koştu; ilce-denetle, ilce-koy-yol-dene ve yol eğimi HENÜZ koşulmadı.

## Uydu (ölçüldü)
- Bina, sokak, duvar: **Esri 2025-04-26** (x < -2050 batı ucu 2023-05-05). Ağaç ve bahçe: **Bing yaz karesi** (eski ama yapraklı; Esri nisan sonu, ağaçlar çıplak).
- Hazır (Microsoft) tabanlar Bing'deki dam çizgisi. Her dam Bing'den alınıp Esri'de arandı (`patnos-damolc.py hepsi 0..2 3`), kayma = zemin (2,75; 3,2) + yükseklik × (0,27; 0,12): buradan bugünkü dam çizgisi, yükseklik ve "yıkılmış" çıktı (`patnos-damson.py olc 0..2 3`, `yaz` → `ciktilar/onbellek/patnos/bina-esri.json`). 17.663 tabandan 865'i bugün yok, 4101'i yalnız kenardan bulundu.
- Dam, tabandan metre yükseklik başına 0,14 m batı, 0,36 m güney kayık; kuzeydeki koyu boy (cephe + gölge) yüksekliğin 0,83 katı → kat = koyu boy / 2,5 m.

## Kasaba parçaları
- Sınırlar `araclar/ilce/patnos/parca.json` (87 parça, `patnos-parca.mjs` yol ağının adalarından kurdu; YENİDEN KOŞMA, adlar kayar). Haritadaki çitli askerî alan bilerek dışarıda, dokunma, yazma. Harita: `ciktilar/ilce-video/patnos/parca.jpg`.
- Kurmak: `node araclar/patnos-kipi.mjs toplu` (parça başına ~30 sn; günlük `ciktilar/onbellek/patnos/toplu.log`). Yarıda kaldıysa `toplu kalan`.
- `ilce-kipi` DEĞİL `patnos-kipi` kullan (hepsi, ayikla, denetle, mahalle-duzelt …). Bakmak: `sh araclar/ilce-bak.sh patnos <parça> 5 a=x0,z0,x1,z1`. Katlara toplu bakış: `python araclar/patnos-kat-bak.py <parça> <çıktı.jpg> 150 48`.
- Kat ve taban kuralları 22.00'de düzeldi (patnos-kanca.py): kuzey gölgesi koyu piksel maskesiyle ölçülüyor, dam kayması ile birlikte kat veriyor; kırmızı çatıyla yenilenmiş ev lekeden alınıyor; gölgesiz beyaz avlu bina sayılmıyor.
- 23.22'de bütün parçalar yeni çerçevede baştan kuruluyor (`toplu kalan`; günlük `ciktilar/onbellek/patnos/toplu-ekran.log`). Yarıda kaldıysa yine `node araclar/patnos-kipi.mjs toplu kalan`.
- SONRA: çarşı komutları `araclar/ilce/patnos/komut/*.txt` (merkez-1…5, dogu-1; koordinat Esri, bir daha kaydırma YOK) → `node araclar/patnos-kipi.mjs mahalle-duzelt <parça> < komut dosyası`, `hepsi <parça>`, `denetle <parça>`; merkez-1 en son bir kez daha `hepsi`.
- Uydu üstünde bakmak: `sh araclar/patnos-bak.sh patnos <parça> 5 a=x0,z0,x1,z1`.
- Kalan kusur: çarşıda bitişik dükkânlar tek taban (çarşı ajanı bakıyor).

## Eksik sokaklar (bitti, 23.20)
619 sokak (77 km) uydudan okunup haritaya katıldı, açıkta kalan yok. Okuma dosyaları `araclar/ilce/patnos/sokak/<parça>.txt`; ızgara `patnos-sokak-ham.py` (3 dk, iki pay), oturtma `patnos-sokak.mjs`, katma `patnos-sokak-ekle.mjs`.

## Harita zinciri (tek komut)
`sh araclar/patnos-zincir.sh` (~50 sn: OSM düzeltme, sokaklar, kasaba, çarşı yolları, refüjlü caddeler, köyler, köy yolu karoları, arazi), sonra `sh araclar/patnos-denetle.sh` (~40 sn). Zincir koşunca yol numaraları değişebilir → parçalar yeniden kurulmalı.
23.20 sonucu: suyun içinden geçen yol 0, nehirdeki bina 0, ana ağ %99,7, köy yolu çıkıntısı 0, %25'ten dik 6 yer (en kötüsü yol 259 (19709,919) %47).

## Çerçeve (23.05): oyunun kasabası = Esri 2025 karesi
Evler Bing zeminindeydi (2,75 m batı, 3,2 m kuzey), harita yolları 3 m güneydeydi. Hepsi Esri'ye alındı: `patnos-osm.mjs` KAY [0,-3] (binalar hariç), `patnos.mjs` tabanKay [3.9, 2.5], `patnos-mozaik.py` (Esri kaymasız, Bing yaz karesi Esri'ye oturtulur), `patnos-kipi.mjs` damYaz (e.p + e.g), sokak ızgarası ve bulucusu, `parca.json` sınırları (−3 z). Denetim `patnos-cerceve.mjs` (en az nokta (0,0) civarı olmalı), `patnos-yol-uydu.mjs` (dx, dz 0). Uydudan okunan koordinat (patnos-bak.py) doğrudan oyun koordinatıdır.
Eski çerçevede kurulmuş parçalar `node ciktilar/onbellek/patnos/sifirla.mjs` ile kenara alınır (`toplu`dan hemen önce, BİR KEZ), sonra `toplu`.

## Akarsular (22.50, bitti)
Badişan Çayı (su 15, yatak 36) ve Gevi Çayı (su 7, yatak 18) nehir olarak çiziliyor (`patnos.mjs` nehir; Gevi'nin adsız devamı ve eksik dört köprü `patnos-osm.mjs` içinde). ilce-denetle: suyun içinden geçen yol 0, nehirdeki bina 0. Yol numaraları değişti: eski kurulmuş parçalar yeniden kurulmalı.

## Ajanlar
23.17'de dokuzu da bitti; süren ajan yok.

## Biten yapı modülleri (oyuna bağlı değil)
- `ornek/patnos-park.js` (iki saat kulesi parkı; ortak çizim araçları da burada: patnosMi, yolOturt, yolIt) ve `ornek/patnos-kamu.js`: denetim temiz, görüntüler gözle bakıldı (`ciktilar/ilce-oyun/patnos/park-*.jpg`, `kamu-*.jpg`). Işık havuzu adları `patnos_park`, `patnos_kamu`. İkisi de dar sokakları veri işlevinde oynatıyor: **parçalar yeniden kurulunca `patnos-yapi-dene` ikisi için tekrar.** Kontrol: merkez-4'te (-46,523) ve (-55,548) binalarının köşesi sokağa taşıyor olabilir. Çizilmedi: vişne çatılı L bina (-311..-256, -177..-122).
- `ornek/patnos-cami.js` + `patnos-cami-veri.js` (büyük cami, taş cami, (355,-91) camisi, 26 küçük cami): görüntülere bakıldı, iyi; büyük caminin kasnak altı düzeltiliyor.
- `ornek/patnos-otogar.js`, `ornek/patnos-yerleske.js` (sekiz bina; cephe yardımcıları otogar dosyasında): görüntülere bakıldı, iyi. Harun'a sorulacak iki bina KAYNAKLAR.md'de.
- `ornek/patnos-stat.js` + `duz-stat.mjs`: stat, spor tesisi, küçük sahalar; görüntülere bakıldı, iyi. (-880,-590) ve (-825,-687) çitli alan olduğu için bilerek çizilmedi.
- `ornek/patnos-dukkan.js`: çarşı cepheleri, 317 dükkân; bina silen öbür Veri işlevlerinden SONRA çağrılmalı. `araclar/patnos-carsi-yol.mjs` çarşı yollarını yerine oturtur (zincirde).
- `ornek/patnos-giris.js` + `araclar/patnos-cadde.mjs` → `cadde.json`: ilçe takı, ışıklı kavşak, dönel kavşak, dört refüjlü cadde. Dışa verilen adlar GIRIS_YER, girisVeri, girisBos, girisKur; caddeVeri'den hemen sonra koşar. Işık havuzuna ve grup listesine 'bulvar' ve 'patnos_giris'.
- Haritadaki yanlış yollar: `YOL-KUSUR.md`; silme ve öteleme `patnos-osm.mjs` içinde (SIL, OTELE).

## Betikler (Tutak'tan uyarlandı, 22.20)
- `patnos-arazi.mjs` (köy yolu eğimi, yol yatağı, ev düzlüğü, sınır kuşağı, kasaba yolu eğimi; ~10 sn; ilce-hazirla ya da ilce-koy'dan sonra HER SEFERİNDE koş), `patnos-yolkaro`, `patnos-yan-egim`, `patnos-yuzey`, `patnos-dik-yer`, `patnos-yol-bina`, `patnos-yolkay`, `patnos-yer-dene`, `patnos-koy-uygula`; görüntü `patnos-uzak` + `patnos-studyo`; yapı denetimi `patnos-yapi-dene`. İş kuralları GOREV.md.

## Köyler (otomatik kısım bitti, 22.15)
92 köy, 158 mezra. Yol eğimi: 150 karo eklendi (`duz-yol.mjs`), sonra %25'ten dik 7 kısa yer, yana %20'yi geçen yol kaba arazide yok. ilce-koy-yol-dene çıkıntı 0, ilce-denetle temiz (yolun en diki %18). Sokaklar eklenince aynı denetimler yeniden.

## Otomatik köylerde göze çarpan kusurlar (4. adımda bakılır)

## Oyuna bağlama (hazırlık; ORTAK DOSYAYA DOKUNULMADI)
Tutak bağlandı (2026-12-24). Kapı: Patnos - Tutak yolu (D965) ilçe sınırını Patnos ekseninde (-8430,-8480) dolayında kesiyor; Tutak verisindeki eksen aynı. Kayıt `araclar/ilce/patnos/ilce-kaydi.mjs` olacak (Tutak'ınki örnek), denetim `patnos-yer-dene.mjs`. Harun 23.27'de onayladı: denetim temiz çıkınca bağlanacak (kanal #274).

## Oyuna bağlama izni (23.40, Harun)
"Kurulum ve denetim temiz çıkınca Patnos'u oyuna bağla, bana sorma." Bir daha sorma; koşul: kurulum ve denetim temiz. Commit ve main'e push bu izne girmez.
Bağlama betiği `araclar/patnos-bagla.mjs` (BAK=1 yazmadan sınar), kaydı `araclar/ilce/patnos/ilce-kaydi.mjs`. Önce ve sonra kanala yaz.

## Kasaba kuruldu (2026-12-25 00.04)
86 parça + çarşı komutları kurulu; iki kez düzeltilen yol 0 (`ilce-cift-yol.mjs patnos`). Zemin sınıfı üretildi (`patnos-zemin.py`).
- **Tek parçayı yenilemek:** `node araclar/patnos-kipi.mjs tazele <ad …>` (yol da yeniden ölçülsün istenirse), yalnız bina/komut değiştiyse `ADIM=hepsi … tazele`. Komşular aynı anda kurulmaz. Çarşı komutları `mahalle-duzelt`le işlendi, yeniden işleme.
- **Her yenilemeden sonra SON ADIM:** `node --import ./araclar/ilce-uc.mjs araclar/patnos-kirp.mjs --yaz` (yola giren binayı geri çeker/keser, `bina-degil.json`daki sahte binaları siler; ikinci koşu 0 demeli). Yeni 1000'li binalar için önce `python araclar/patnos-toprak.py <kırpılmamış mahalle klasörü>` (yedek: ciktilar/onbellek/patnos/mahalle-kirpmadan).
- Neden: 154 bina yola giriyordu (yüksek binanın damı güneye yatık görünür), 706 "bina" sürülmüş tarla ya da çimdi.
- Denetim: `patnos-yolda.mjs` (yolda bina 0), `patnos-hepsi-dene.mjs` (yapılar birlikte: sorun yok), `patnos-yer-dene.mjs` (oyun yerleri), `sh araclar/patnos-denetle.sh`. Oyun yeri bulmak: `patnos-serit.mjs`.

## Oyuna bağlandı (25 Aralık 2026 gecesi)

- `node araclar/patnos-bagla.mjs` koşuldu: ornek/ilce.js, ornek/giris.js, ornek/isik-havuzu.js'e Patnos satırları eklendi (YENİDEN KOŞMA). Commit YOK; Harun söyleyince.
- Kasabanın son iki adımı, bir parça yeniden kurulursa sırayla yine: `node --import ./araclar/ilce-uc.mjs araclar/patnos-kirp.mjs --yaz`, sonra `node araclar/patnos-agac-seyrelt.mjs --yaz` (69.937 → 38.747 ağaç; tam hâli ciktilar/onbellek/patnos/mahalle-agac-tam/).
- Dala gönderme: `sh araclar/patnos-gonder.sh gonder` (ilce-uzak.mjs'i DOĞRUDAN `gonder` ile çağırma: bu notlar da herkese açık dala gider; 24 Aralık'ta bir kez gitti, 25'inde notsuz hâliyle değiştirildi). `kos` doğrudan: `DAL=deneme-patnos node araclar/ilce-uzak.mjs kos "…"`.
- Commit'e alınmayacak: bu klasördeki GOREV.md, DEVAM.md, YOL-KUSUR.md ve araclar/patnos-parca.mjs (çitli alanın yerini anıyor).

## Kalan küçük kusurlar kapatıldı (25 Aralık 2026 sabahı)

- Sayım: `node --import ./araclar/ilce-uc.mjs araclar/patnos-kusur.mjs <etiket>` (oyuna giren son hâl, kasaba + köyler, ~20 sn; `VERI=<klasör>` ile eski hâl).
- **Son adımların yeni sırası** (parça ya da köy yeniden kurulursa): kurulumdan ÖNCE `patnos-yol-son.mjs --sil`; kurulumdan sonra sırayla `patnos-yol-son --yaz`, `patnos-kirp --yaz`, `patnos-cakisma-son --yaz` (üçü de `node --import ./araclar/ilce-uc.mjs araclar/…`), `patnos-agac-seyrelt --yaz`. Hepsinin ikinci koşusu 0 demeli.
- `patnos-yol-son` sonucu `mahalle/yollar.json` "sokaklar" içine tam çizgi olarak yazar (oyunda en son işlenir); parça dosyaları ve sehir.json değişmez. Uydudan elle bağlananlar betiğin başındaki ELLE'de.
- YOL-KUSUR.md'deki 36 yer uydu üstünde yeniden bakıldı: yolu açıkça yanlış olan kalmadı.
- `patnos-arazi.mjs` yeniden koşulursa kasaba arazisinde 1120 düğüm oynar (parçalar son arazi koşusundan sonra kurulmuştu); eğimler iyileşmediği için eski arazi duruyor.
- Açık: dağdaki keskin virajlar (19709,919), (5643,-7106), (2214,28825) 20 m'lik karoda düzelmiyor; (-2862,3037) dönüşü tarla köşesinde 120°.
