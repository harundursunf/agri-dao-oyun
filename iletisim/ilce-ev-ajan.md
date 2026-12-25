# "İlçe evleri" ajanlarının ortak kuralları (25 Aralık 2026)

Amaç (Harun'un sözü): "yeni yaptığın o ilçeler çok daha kaliteli gözüksün, Doğubayazıt evleri ve köy evleri gibi canlı, gerçekçi." İlçeler: Merkez, Taşlıçay, Diyadin, Eleşkirt, Hamur, Tutak, Patnos. Doğubayazıt'ın kendisi kötüleşmeyecek.

Sırayla oku: `AGENTS.md`, `.claude/skills/rota-agri/SKILL.md`, `iletisim/ilce-ev-istem.md` (işin tamamı ve karelerde görülen fark). Kıyas karesi: `ciktilar/gece/ilce-kiyas.jpg`. İlçe başına eski kareler: `ciktilar/ilce-oyun/<ilçe>/`.

## Kim neye yazar

| No | Konu | Yazdığı dosyalar |
|---|---|---|
| 1 | Cephe | ornek/bina-cephe.js |
| 2 | Bina biçimi | ornek/bina.js, ornek/bina-kalip.js |
| 3 | Kasabada evin çevresi | ornek/ilce-hayat.js (yeni); ornek/ornek.js'te yalnız kendi içe aktarma ve çağrı satırı |
| 4 | Köy evleri | ornek/koy-yapilari.js, ornek/koy-cephe.js |
| 5 | Köy çevresi | ornek/koy-hayati.js, ornek/koy-zemin.js, ornek/koy-gercek.js |
| 6 | Dükkân ve çarşı | ornek/merkez-cephe.js, tutak-cephe.js, patnos-dukkan.js, tutak-dukkan.js, carsi.js, *-carsi.js |
| 7 | Denetim ve kaynak | yalnız iletisim/ilce-ev-kaynak.md ve iletisim/ilce-ev-denetim.md; oyun dosyası değiştirmez |

Herkes ayrıca kendi yeni deneme betiğini `araclar/ilce-ev-<konu>.mjs` adıyla açabilir. Başka hiçbir dosyaya yazılmaz.

## Değişmez kurallar

- Başkasının dosyasında bir şeye ihtiyacın varsa düzeltme: `iletisim/ilce-ev-not.md` SONUNA `## <no> → <no>` başlığıyla kısa yaz (dosya, işlev, ne lazım). Kendi işine başlarken ve bitirmeden önce bu dosyada sana yazılana bak.
- Dışa açılan işlevlerin (export) adını, imzasını ve davranışını bozma: aynı modülü başka dosyalar da kullanıyor (`grep` ile kullananları bul). Yeni alan eklerken eski çağrı aynı sonucu versin.
- `git checkout`, `restore`, `stash`, `reset`, `clean`, `commit`, `push` yok. Commit'i ana sohbet yapar. Eski hâli görmek için `git show HEAD:<dosya>`.
- Dokunma: ornek/sahne.js, sokak.js, yaya*.js, hikaye*, arac*.js, harita*, ekran*, otobus*, sefer, boks*, navigasyon.js, oyun-ui.js, giris.js, index.html, garaj.js. `ornek/veri/**` elle değiştirilmez (Patnos verisi şu an başka ajanın elinde).
- Dosyayı baştan yazma, biçimlendirme, satır sonunu değiştirme: değiştirmeden önce CRLF mi LF mi bak (`node -e "const t=require('fs').readFileSync('X','utf8');console.log((t.match(/\r\n/g)||[]).length,(t.match(/\n/g)||[]).length)"`), sonra yine denetle.
- **Bu bilgisayarda oyun, tarayıcı, sunucu açma.** Playwright kullanan betikler (koy-studyo, kalip-studyo, koy-dene …) burada koşulmaz. Oyun içi kareyi ana sohbet Colab'dan ister; sana gereken yeri raporuna yaz.
- Tarayıcısız node betikleri olur, ama bilgisayarda 7,4 GB bellek var ve on ajan daha çalışıyor. Bir dakikayı ya da 300 MB'ı bulabilecek her betiği sıraya koyarak koş: `sh "C:/Users/harun/AppData/Local/Temp/claude/s/082136277002/scratchpad/sira.sh" node araclar/<betik>.mjs …` Kısa `node --check` ve küçük hesaplar sırasız olur.
- `onBeforeCompile` değişince `customProgramCacheKey` da değişir. Gölgelendirici burada derlenip denenemiyor: GLSL ES 3.00 kurallarına (tür dönüşümü, tanımsız değişken, `sqrt/pow/log` girdisi, sıfıra bölme, `smoothstep` kenarlarının eşitliği, `dFdx` dalda) satır satır dikkat et; JS sayısını `${}` ile gömerken ondalık nokta kalsın.
- Yeni ışık yok, yeni paket yok, üçüncü taraf doku yok (gerekirse yalnız CC0/MIT ve ana sohbete sorarak).
- Yük: toplam bütçe kasabada en çok 6 yeni çizim (draw call), köyde en çok 4; bu bütçeyi yalnız 3 numara (kasaba) ve 5 numara (köy) harcar, ötekiler var olan birleşik geometriye ekler. Telefonda (`mobil`) sade hâli. Üçgen artışını ölç ve raporla (önce/sonra).
- Rastgelelik tohumlu olsun (bina kimliği ya da konumdan): aynı ev her açılışta aynı görünür.
- Hiçbir şey yola, kaldırıma, kapı önüne, başka binanın içine girmez. Dağ başında, evsiz yerde taş duvar yok. Otomatik ağaç yok (Harun istemiyor).
- Gerçek işletme adı, araç markası, çitli (askerî görünen) alan yok. Uydurma bilgi yok. Yorumlar ve çıktılar Türkçe, kısa.
- Dürüst üslup: abartma. Ağrı'daki sıradan, yaşanmış mahalle: sade, düzenli, bakımlı evler de var, eskiler de. Hepsini harabe yapma.

## İş akışı

1. En çok 10 dakika oku, sonra yaz. Küçük, her an çalışır adımlarla ilerle: dosyan her kaydedişte oyunu açar hâlde kalsın (başkaları aynı ağacı kullanıyor).
2. Her adımda `node --check` ve kendi tarayıcısız denemen.
3. Bitince rapor (en çok 30 satır): ne değişti, dosyalar, hangi betikle hangi sayılar (önce/sonra üçgen ve çizim), oyunda bakılacak yerler (`<ilçe>: x, z, neye bakılacak`), denenemeyen, bıraktığın.
