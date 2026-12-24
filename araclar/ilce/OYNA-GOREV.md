# Oyunu oynayarak deneme: dört ilçe, ilçe başına iki ajan (araba, yaya)

Amaç: ilçeyi oyuncu gibi gezmek, takılınan, çarpılan, yanlış görünen yeri bulmak, düzeltmek ve düzeldiğini yeniden oynayarak göstermek.

## Nasıl oynanır (yalnız GitHub'da; bu bilgisayarda tarayıcı AÇMA)

    node araclar/diyadin-uzak.mjs "node araclar/ilce-oyna.mjs <ilçe> <araba|yaya> <etiket> <güzergâh> <güzergâh> …"

- İlçe: `dogubayazit`, `merkez`, `taslicay`, `diyadin`. Etiket senin adınla başlasın (ör. `ty-1`); öbür ajanınkinin üstüne yazma.
- Güzergâh: `x,z~x,z~…`; durakların arası oyunun yol ağından bulunur. `d` ile başlayan durağa dümdüz yürünür (`0,0~d30,40`: yaya sokağı, meydan, park, iç avlu). Köy: `koy:Aşağı_Dalören`.
- Ortam değişkenleri tırnağın içinde, `node`'dan önce: `HIZ=70` (km/sa tavanı, varsayılan 45), `SERIT=1.4`, `GEZI=6` (ara görüntü), `SURE=18` (dakika), `KOS=1` (yaya koşar; uzun güzergâhta kullan, yürüyüş 6 km/sa), `SAAT=21`, `MEVSIM=kis`, `EK=mobil`.
- Komutu `run_in_background` ile başlat, bitince haber gelir. Ajan başına AYNI ANDA EN ÇOK BİR koşu (toplam sınır 6; "sıra bekliyor" yazarsa bekle, öldürme). Bir koşuya 4–8 güzergâh koy; açılış uzun, güzergâh ucuz.
- Çıktı: `ciktilar/ilce-oyun/<ilçe>/<etiket>-hepsi.jpg` (bütün görüntüler tek karede, önce bunu aç), `<etiket>.json` (bütün kusurlar), `<etiket>-<no>.jpg`.
- Uzaktaki dal çalışma ağacından yalnız ilçe dosyalarını alır (`araclar/ilce*`, `ornek/ilce*.js`, `ornek/merkez-*`, `ornek/taslicay-*`, `ornek/diyadin-*`, `ornek/veri/merkez|taslicay|diyadin`) ve `araclar/ilce/oyna-ekle.txt` içinde yazanları. Başka dosya düzelttiysen (ör. `ornek/veri/mahalle/x.json`) yolunu o dosyanın sonuna bir satır ekle, yoksa eski hâli denenir. Oraya yalnız kendi düzelttiğin dosyayı yaz (dal herkese açık).
- Denemede kapsam: kasabanın bütün mahalleleri, ana yollar, bilinen yerler, en az altı köy, ilçe kapıları. En az bir koşu gece ya da kışın, bir koşu `EK=mobil`.

Bulguyu nasıl okuyacaksın:
- `çarptı … araç ya da görünmeyen`: çoğu zaman karşıdan gelen trafik; aynı yerde yineleniyorsa kusurdur.
- `çarptı/takıldı … bina|engel (x,z)`: yolun üstünde ya da çok yakınında bir şey var. Bot yolun ortasından 1,4 m sağdan gider; dar sokakta duvara sürtmesi kusur olmayabilir, `SERIT=0` ile dene.
- `basamak`: yüzey bir karede 30 cm'den çok oynuyor. `dik`: önündeki 8 m'de eğim %20'den çok. Gerçekte de dik olan dağ yolu kusur değildir.
- `yol ağı`: yol bulunamadı ya da çok dolanıyor (kopuk yol).
- Ara görüntülerde gözle bak: havada duran, yere gömülü, yolu kapatan, üst üste binen, dokusuz, simsiyah ya da bembeyaz şey; boşluğa açılan yer; yanlış yazı.

## Başa gelenler (kip: `olay`)

    node araclar/diyadin-uzak.mjs "node araclar/ilce-oyna.mjs <ilçe> olay <etiket> <olay> <olay> …"

| Olay | Ne yapar | Kim koşar |
|---|---|---|
| `kaldirim:x,z,6` | yakın yollardan arabayla iki yana, kaldırımın, bahçenin, boş arazinin üstüne çıkar | araba |
| `duvar:x,z,4` | 40 km/sa ile binaya vurur, geri çıkmayı dener | araba |
| `trafik:x,z` | giden arabaya arkadan, karşıdan vurur; yürüyerek önüne çıkar, yandan girer | araba |
| `insan:x,z` | arabayla ve yürüyerek insana gider | araba |
| `hayvan:x,z` | köyün içinden: sürüye, ineğe, köpeğe, eşeğe arabayla gider | araba |
| `bin:x,z` | arabadan iner, arabanın içinden yürümeyi dener, yeniden biner | yaya |
| `etkilesim:x,z,yarıçap` | çevredeki bütün "F" etkileşimlerine gider, basar; içeri girdiyse gezer, çıkar | yaya |

Araba ajanı ayrıca `d` duraklarıyla arabayı yol dışına sürer: tarla, dere, göl kıyısı, yamaç, park, meydan, yaya sokağı, köprü altı. Yaya ajanı kapılara, dükkân önlerine, merdivenlere, köprülere, çitli bahçelere, su kenarına, uçurum kenarına yürür. Beklenen: katı görünen hiçbir şeyin içinden geçilmez, girilebilir görünen yere girilir, hiçbir yerde sıkışıp kalınmaz, su ve uçurumda saçma bir şey olmaz.

Yeni eklendi (24 Aralık), siz de sınayın:
- Ağaç gövdesi, direk, konteyner ve park etmiş araba artık katı (`ornek/ince-engel.js`; hepsi `zemin.engelMi` zincirinde). Bot park edenlerin yanından dolaşır. İçinden geçilen ağaç, direk ya da araba kaldıysa o modül listeye girmemiştir: modülde `inceEngelEkle(zemin, { daire: [[x, z]], kutu: [[x, z, yön, yarıEn, yarıBoy]] })` çağrısı yeter.
- Yaya da duvarda, çitte, direkte durur. Kapı, merdiven, köprü, geçit kapanmışsa kusurdur, yaz.
- 24 Aralık 08:35'ten önceki koşularda `içinden geçti … sehir_agac | kir_agac | kavak` YANLIŞ olabilir: ışın uzaktaki ağacın resim kartına çarpıyordu. Artık ağaç ışınla değil engel haritasıyla denetleniyor. Eski `yoldan çıkamıyor, görünmeyen engel` de çoğunlukla görünen duvardı; yeni ad `görünmeyen engel` gerçekten görünmeyeni söyler.
- `çarptı/takıldı` satırı artık neye çarptığını yazar: park eden araç, ağaç ya da direk, konteyner, duvar ya da çit, bina.
- Yol taraması (tarayıcısız, yarım dakika): `node --import ./araclar/ilce-uc.mjs araclar/ince-engel-dene.mjs <ilçe>`; son hâli `ciktilar/ilce-oyun/notlar/yol-kapali-<ilçe>.txt`. Bu bilgisayarda aynı anda en çok bir tane.
- `kir-trafik-dene.mjs` bu bilgisayarda tarayıcı açar, koşma. Başka betiği koşmadan önce içinde `launch(` var mı bak.
- Yeni dosya açmadan önce adın boş olduğuna bak (`ls`, `git ls-files`); var olan dosyanın üstüne yazma.

Önceden eklenen: insan ve hayvan arabanın önünden kaçar, kaçamazsa araba durur (`ornek/canli-engel.js`). `içinden geçti` kusuru, görünen katı bir ağın içinden geçildiğini söyler; `neye` satırındaki ağ adını modülde ara. İnce ot, çalı ve küçük taş kusur sayılmaz; ağaç gövdesi, direk, çit, duvar, bank, araba, tabela ayağı, kaya kusurdur.

## Düzeltme

- Önce kusurun oyunun kusuru olduğundan emin ol (sayıyla: `node --import ./araclar/ilce-uc.mjs …`, `araclar/ilce-kipi.mjs <ilçe> … denetle`; ya da görüntüyle). Botun kusuruysa bildir, `ilce-oyna.mjs`'e dokunma.
- **Araba ajanı** yolları ve yerleşim verisini düzeltir (mahalle el dosyaları, köy metinleri, ilçenin veri dosyaları) ve veri zincirini yalnız o koşar.
- **Yaya ajanı** yapı modüllerini düzeltir (`ornek/<ilçe>-*.js` ya da Doğubayazıt'ta o yerin kendi dosyası). Yerleşim verisinde kusur bulursa raporuna yazar.
- JSON elle değiştirilmez; onu üreten metin/betik düzeltilir. İşin yolu: Doğubayazıt `araclar/MAHALLE-KILAVUZ.md`, öbürleri `araclar/ilce/` ve `araclar/ilce/diyadin/GOREV.md`. Diyadin veri zinciri sırası: `ilce-hazirla.mjs diyadin` → `ilce-koy.mjs diyadin` → `diyadin-arazi.mjs` → `node --import ./araclar/ilce-uc.mjs araclar/diyadin-koyveri.mjs`. Zincir koşarken deneme gönderme (yarım veri gider).
- Bütün ilçelerin kullandığı dosyalara (`ornek/ornek.js`, `surus.js`, `kipler/`, `koyler.js`, `yol-agi.js`, `sahne.js`, `sokak.js`, `mahalle.js`, `ilce.js`, trafik, yaya, zemin …) DOKUNMA; dosya:satır ve önerilen değişiklikle raporuna yaz, tek elden düzeltilecek.
- Her düzenlemeden sonra `node --check`; çalışma ağacında yarım dosya bırakma (öbür ajanların denemesine de gider).
- Uydu karesine bakman gerekirse yalnız bu bilgisayarda, tek tek; kare GitHub'a gitmez. Uydu sunucusu reddederse dur, yaz.
- Bilmediğini uydurma. Askerî görünen çitli alanı ve gerçek işletme adını yazma.

## Yasaklar

`git checkout/restore/stash/reset/clean/add/commit/push` yok. Başkasının commit'siz değişikliğini geri alma. `.claude/`, `iletisim/`, `tanitim` dalı, `C:\agridaoyun-tanitim`, `C:\agrioyun` dokunulmaz. Yeni ışık, yeni paket, yeni ajan yok. Yalnız kendi başlattığın süreci durdur. Geçici dosyan geçici klasörde kalsın.

## Rapor (en çok 40 satır, Türkçe)

1. Kaç koşu, kaç güzergâh, toplam kaç km; hangi koşullar (gece, kış, telefon) denendi.
2. Bulunan kusurlar: yer (x,z ve adı), ne oluyor, düzeldi mi, hangi dosyada; düzeldiğini hangi koşu gösterdi.
3. Düzeltilmeyenler ve ortak dosyada düzeltilmesi gerekenler: dosya:satır, sorun, öneri, emin misin.
4. Değiştirdiğin dosyaların listesi.
5. Görülmeye değer en iyi iki, en kötü iki görüntünün yolu.
