# 6. Reels "Hepsini yaptık!": ortak plan (25 Aralık 2026)

Dikey (9:16) Instagram Reels, yaklaşık 30 sn. Harun metni seçti; ses seçimi sürüyor. Sıra: ses → kareler → Harun'un onayı → video. **Onaydan önce video çekilmez.**
Üslup: ince reklam; hiçbir çekim boş durmaz, kamera hep akar, her çekimde tek güzel şey. Oyunda olmayan şey gösterilmez.

## Çekimler

| Ad | Söz | Süre | Görüntü | Ajan |
|---|---|---|---|---|
| r01a | Senin ilçen hangisi demiştik? | 2,2 | Doğubayazıt: gümüş araba kameraya gelir, arkada Ağrı Dağı | 1 |
| r01b | Hepsini yaptık! | 1,6 | Kamera arabanın üstünden hızla yükselir, dağ ve ova açılır | 1 |
| r02 | Doğubayazıt'ta sarayın önünden kalk, | 2,6 | İshak Paşa Sarayı, gün doğumu, araba kalkar | 1 |
| r03 | Diyadin'de kanyonun içine dal! | 2,4 | Murat Kanyonu'nun dibindeki yol, tepeden dalan kamera, araba yolda | 2 |
| r04 | Taşlıçay'da Balık Gölü'nün kıyısından geç, | 2,8 | Balık Gölü, alçak güneş, suda parıltı, araba kıyıda | 2 |
| r05a, r05b | Merkez'de Murat'ı aş, / şehre gir! | 1,5 + 1,5 | Murat köprüsünden geçiş; kalabalık cadde | 3 |
| r06a, r06b | Eleşkirt'te kar bastırsın, / sen durma! | 1,6 + 1,6 | Karda 4x4: kameraya doğru, sonra yandan savrulan kar | 3 |
| r07h | Hamur'da kümbeti gör, | 1,6 | Hamur Kümbeti, dönen kamera | 4 |
| r07t | Tutak'ta köprüyü geç, | 1,6 | Murat köprüsü, araba geçer | 4 |
| r07p | Patnos'ta meydana in! | 1,8 | Büyük cami ve meydan, yukarıdan iner | 4 |
| r08 | Üstelik artık bir hikâyesi var! | 2,2 | Dayının eski arabası (sedan), yanında bekleyen kişi | 5 |
| r09 | Dayından sana sekiz ilçe, sekiz söz kaldı. Tutabilir misin? | 3,8 | Oyundaki defter: sekiz söz, sekiz imza | 5 |
| r10-<ilçe> | Önce hangi ilçeye gidersin? Yorumlara yaz! | 0,6'şar | Her ilçeden bir ek açı, hızlı kesme | ilçenin ajanı |
| logo | Rota Ağrı. Çok yakında. | 2,5 | Logo (önceki Reels'teki) | 5 |

Araba her sahnede gümüş Lüks GT (`luks`, GUMUS). Yalnız r06 4x4, r08 dayının sedanı.

## Kod

- Sahneler `araclar/reels6-sahne-<ajan no>.mjs`: `export const SAHNELER = { diyadin: { r03: async (c) => { …; return c.kayit('r03', 2.4, her); } } }`. Yalnız kendi dosyana yaz.
- Yardımcılar `araclar/reels6-ortak.mjs`, çalıştırıcı `araclar/reels6-cek.mjs` (ikisini değiştirme; eksik varsa raporuna yaz). Kamera kancası `araclar/reels5-sayfa.js`. Hazır örnekler `araclar/reels5-sahne.mjs` (saray r02 için k01, dağ için k05/k13, cadde k03a, kar k06).
- Çekimden birkaç kare önce araba hızlanmış olsun (onSur); araba şerit ortasında, yolun yönünde.

## Kamera yeri arama: GitHub'da

Bu bilgisayarda boş bellek 0,8 GB: **hiç kimse burada oyun ya da tarayıcı açmaz, reels6-cek.mjs çalıştırmaz.** Kareleri sonra ana sohbet tek sırada çeker.

- `DAL=deneme-gece node araclar/ilce-uzak.mjs kos "SAAT=17.5 node araclar/ilce-goruntu.mjs diyadin r6-2a <x,z,y,hx,hz,hy> <…>"`. Nokta: durulan x,z, zeminden yükseklik y, bakılan hx,hz, bakılan yerin yüksekliği hy. Görüntüler `ciktilar/ilce-oyun/<ilçe>/<etiket>-<n>.jpg` olarak iner. Etiket `r6-<ajan no><harf>` olsun ki eskilerin üstüne yazılmasın.
- **`gonder` yasak**, hiçbir dala bir şey gönderilmez. Dalda yalnız commit'lenmiş betikler var, reels6 dosyaları yok.
- Ajan başına aynı anda en çok 1 koşu, koşu başına 6-10 açı (açı başına ~10 sn, açılış birkaç dakika). Toplam en çok 3 koşu. Komutu arka planda başlat, beklerken sahne kodunu yaz.
- Görüntü yatay, video dikey: konu görüntünün orta üçte birine sığmalı.
- Önce eldekine bak: `ciktilar/ilce-oyun/<ilçe>/*-hepsi.jpg` ve `ciktilar/ilce-video/<ilçe>/VIDEO-NOTLARI.md`. Yerlerin koordinatı `iletisim/hikaye-yerler.md`. Yol çizgisi `ornek/veri/<ilçe>/sehir.json` içinden (Doğubayazıt'ınki `ornek/veri/`): hazır koordinat uydurma, veriden hesapla.

## Kurallar

- Oyun dosyasına (`ornek/`) dokunma. git'te hiçbir şey değiştirme: commit, push, checkout, restore, stash, reset yok. `iletisim/kanal.md`'ye yazma.
- Bilinen tuzaklar: gece yandan çekim kapkara; yol kenarı çalıları (`dag_hatti_yol_kenari`) yakından simsiyah, gizle; ezilen kar kalıcı; kamera duvarın, ağacın, trafiğin içinden geçmemeli; Patnos girişinde trafik takılıyor; başlangıçtaki sarı ışık sütunu kadraja girmesin; yaşayan gerçek kişi, marka, askerî ya da çitli alan gösterilmez.
- Bitince en çok 15 satır rapor: hangi sahne hazır, koordinatlar, hangi görüntüye bakarak seçtin (dosya yolu), neyi doğrulayamadın.
