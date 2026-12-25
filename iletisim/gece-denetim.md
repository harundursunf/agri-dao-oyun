# Claude-Colab'ın gece denetimi (her moladan sonra)

Harun uyuyor. Sözleri: "çok dikkatli ol, bozma farklı yerleri", "her 1 saate 20 dk mola, sonra devam". Bilgisayarı yorma, kısa tut. Commit ve main'e push yok.

1. `node araclar/gece-yedek.mjs`: yedek alır. ORTAK dosyada beklenmedik değişiklik, silinmiş dosya ya da çok satır silinmişse diff'e bak, sahibine sor.
2. ListAgents: üç gece sohbeti moladan sonra yeniden çalışıyor mu? "idle" ise SendMessage ile "mola bitti, devam" yaz.
3. Bekleyen deneme isteği varsa Colab'da koş (olmazsa GitHub), sonucu sahibine yaz, bitince Colab'da kapat().
4. Boş bellek 0,5 GB'ın altındaysa sohbetlere ajan azaltmalarını yaz.
5. 06:47 denetiminde: bütün işi `deneme-gece` dalına gece-gonder.mjs ile gönder (HEPSI), birleşik denemeyi yap: menü → oyunun başladığı yer → bir görev → otobüs ve kamyon → harita, telefon görünümü, eski ilçelerden en az ikisi. Kusuru sahibine yaz, düzelince yeniden dene.
6. 07:47 denetiminde: `iletisim/sabah-ozet.md` yaz (Harun için, en çok yarım sayfa, sade Türkçe: ne hazır, nasıl açılır, ne denenmedi, ne sorulacak). Sorulacaklar arasında: eski deneme dallarında yerel geçmiş ve çitli alan notları görünüyor, dallar silinsin mi? Kalan zamanlı işleri CronList ile bakıp sil.

## Birleşik denemede (06:47) koşulacak komutlar, dal deneme-gece

- `GERCEK=1 FOTO=1 node araclar/hikaye-dene.mjs dogubayazit` ve `GERCEK=1 MOBIL=1 FOTO=1 node araclar/hikaye-dene.mjs hamur`
- `GOREV=1 KISALT=1 FOTO=1 node araclar/hikaye-dene.mjs dogubayazit`, `GOREV=son FOTO=1 … merkez`
- `node araclar/agir-oyun-dene.mjs kusur,sefer,boks son3`, `node araclar/agir-oyun-dene.mjs mobil,otobus son3m --mobil`
- Ekran'ın harita ve sürüş ekranı betiği (ekran-dene, uzak=True, UZAK=1)
- Gönderme: `node araclar/gece-gonder.mjs denetle|gonder deneme-gece ornek/ornek.js` (commit'li hâl gider; aile vanı gitmez). Hikâye'nin bekleyen işi yok (04:58).
- 04:54'e kadar geçenler: sekiz ilçenin görevleri, emanet, final; tuşla sürüş Doğubayazıt, Merkez, Diyadin; gerçek oyuncu yolu; sefer, boks, kusur. Kareler ciktilar/gece/_bak-*.jpg.

## Sabah özetine

- Arabada R artık en yakın yola koyuyor; trafikte ve dolmuşta sıkışınca araç kendiliğinden çekiliyor.
- Köy yolunda geven yığınları yolun üstüne düşüyor (bitki.js); kimse dokunmadı.
- Gerçek telefon denenmedi. Aile vanı oyuna bağlı değil, onay bekliyor.

## Durum (06:22)
- Birleşik deneme 3e6e9b8'e kadar, para/giriş/bildirim 29f86c4'e kadar koşuldu. 06:47'de yalnız `git log 29f86c4..HEAD -- ornek` doluysa yeniden koş; boşsa Colab'ı açma.
- Üç sohbet kapandı, commit'siz oyun dosyası yok (aile vanı dosyaları hariç). Colab kapalı.
- 06:20'de ba056fe geldi (index.html'e hikaye.css bağlantısı, tek satır). 06:47'de kısa deneme: GERCEK=1 ile Doğubayazıt masaüstü ve telefon görünümünde Hamur, kareye bak (kart, defter, hedef kartı biçimi).
- 06:55: ba056fe Colab'da dört ilçede geçti. Açık: Patnos/Eleşkirt sarı sütun (hikaye.js:154), Hikâye'ye yazıldı. Commit gelince deneme-gece'ye gönder, GERCEK=1 FOTO=1 patnos ve eleskirt koş, 01-acilis karesine bak. 07:30'dan sonra gelirse alma.
- 07:05: 21b5c58 denendi, geçti; oyun donduruldu. sabah-ozet.md yazıldı. 07:47'de yalnız `git log 21b5c58..HEAD -- ornek` boş mu bak; Colab'ı açma.

## Sabah işi (07:15'ten sonra)
- Harun duşta, "npc'ler yumruk yiyince düşüp kaçsın, birbirleriyle konuşsun, iş yapsın, kesinlikle yap". Tarif iletisim/yaya-gorev.md, altyapı 7886a0b. Yumruk Araç, sohbet Hikâye, iş Ekran; ilk sürüm 08:45, mola 07:45–08:05.
- Üçü commit edince: gece-gonder ile deneme-gece'ye gönder, Colab'da yaya-devral, yaya-dene, üçünün kendi betikleri, menüden gerçek oyuncu yolu (GERCEK=1 dogubayazit), telefon görünümü, çizim sayısı. Karelere bak. Sonra sabah-ozet.md'ye ekle.
- Dal silme, main'e push, yakıt ve fiyat: Harun'un kararı.
