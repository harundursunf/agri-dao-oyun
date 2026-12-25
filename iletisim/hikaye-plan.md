# Hikâye planı: Dayının Defteri

Bu dosya Hikâye sohbetinin yedi ajanı içindir. Karar burada yazılıysa yeniden tartışma, uygula. Yazmayan yerde kendin karar ver, kullanıcıya soru sorma (uyuyor). Git'e girmez.

Önce oku: `iletisim/gece-kurallari.md`, `AGENTS.md`, `.claude/skills/rota-agri/SKILL.md`, bu dosya. 2–7 numaralı ajanlar ayrıca `ornek/hikaye-motor.js` dosyasının başındaki kılavuzu okur (1 numara yazar).

## 1. Kullanıcının istediği

- Anlamlı bir hikâye: oyuncu bir nedenle yola çıkar, insanlarla tanışır, işini büyütür; görevler birbirine bağlanır.
- **En önemlisi başlangıç.** Sabah oyunu açtığında, hangi ilçede başlarsa başlasın, ilk dakikada anlamlı bir işi olacak. İlk üç görev kusursuz çalışacak; gerisi sonra gelir.
- Her ilçede, Doğubayazıt'taki çaycı Apo gibi tanınan, kendi derdi ve huyu olan bir kişi.
- Her ilçede en az iki yöresel görev, oyunda çizili gerçek yerlerde. Örnekleri: Diyadin'de kaplıcaya yolcu, Tendürek tarafına kamyonla saman balyası.
- Hepsi "al, götür" olmayacak: yolda kalana yardım, süreli iş, seçimli konuşma, karda ulaşım, misafir gezdirme.
- Kişiler yazıyla konuşur. Yeni ses üretilmez.
- Para, ödül, kayıt var olan ekonomiye uyar; yarım görev oyun kapanıp açılınca sürer. Taksi, taşıma, dolmuş bozulmaz.

## 2. Hikâye

Oyuncu gurbetten Ağrı'ya döner. Rıza Dayı kırk yıl sekiz ilçenin yolunda taksicilik yapmıştır; dizinden ameliyat olmuş, artık direksiyona geçemiyor, Ağrı Merkez'de kızının yanında kalıyor. Yeğenine eski taksisini ve kapağında "ROTA AĞRI" yazan bir defter bırakır. Defterde sekiz ilçede sekiz kişiye verilmiş, yarım kalmış sekiz söz vardır: "Bunları ben tutamadım, yeğenim. Yol bilir, sen tut."

Her ilçede sözün sahibi oyuncuyu tanır, işini söyler; söz tutulunca deftere **imza** atar. Sekiz imza tamamlanınca **Sekiz Sandalye**: Dayı arabaya yolcu olarak biner, Doğubayazıt'ta Apo'nun çay ocağında, Ağrı Dağı'nın karşısında sekiz kişi buluşur. Oyunun adı da böyle anlam kazanır.

Kurallar:
- Dayının arabası oyunun başladığı ilçede kalmıştır; o ilçede biri arabanın yanında bekler. Böylece her ilçede aynı mantıkla başlanır.
- Önsöz (ilk üç görev) **bulunduğun ilçede** oynanır. Önsöz bitmeden ilçe değiştirilirse kaldığı görevden, yeni ilçenin sürümüyle sürer.
- İlçe sırası serbesttir. Bir ilçenin görevleri başka ilçenin bitmesini istemez; yalnız `hikaye-ana.js`'teki zincir ister.
- Oyuncuya "yeğenim", "evlat", "kardeşim" denir; adı ve cinsiyeti söylenmez ("abi", "oğlum", "kızım" yok).
- Tema: söz tutmak, emaneti teslim etmek, yolun insanları birbirine bağlaması. Ders verir gibi konuşan kimse yok.

## 3. Kişiler (hepsi kurgu)

| İlçe | Kişi | Huyu | Defterdeki söz |
|---|---|---|---|
| Doğubayazıt | Şerif Usta (AVM önünde bekler, tamirci); ilçenin kişisi **Apo** (çay ocağı) | Şerif Usta: her arızayı sesinden bilir. Apo: çayı bahane, muhabbeti asıl | Yayladaki sürüye kışlık saman (Tendürek tarafı) |
| Merkez | **Gülizar Abla**, otogar emanetçisi | Hiçbir bavulu unutmaz, insanı bavulundan tanır | Yirmi yıldır sahibi gelmeyen bavul |
| Diyadin | **Hıdır Emmi**, kaplıca bekçisi | Her derde "su iyi gelir" der, kendisi yüzme bilmez | Dizi ağrıyan eski arkadaşları kaplıcaya götürmek |
| Taşlıçay | **Sülo**, Balık Gölü balıkçısı | Anlattıkça balığın boyu uzar | Balığı bozulmadan çarşıya yetiştirmek |
| Eleşkirt | **Karcı Yusuf**, kar küreyici | Hava tahmini hep şaşar, yolu hiç şaşmaz | Kış gelince yolu kapanan köye erzak |
| Hamur | **Bese Nine**, kilim dokur | Yarım bilmece söyler, cevabını yolun sonunda verir | Kilimdeki yerleri bir misafire göstermek |
| Tutak | **Sait Usta**, davulcu | Hep geç kalır, hep bir bahanesi vardır | Bir düğüne vaktinde varmak |
| Patnos | **Mirza**, kantarcı | Sözü de tartar; az konuşur, tam konuşur | Eksik tartılmış bir borcu kapatmak |
| Telefonda | **Rıza Dayı** (Merkez'de) | Şakacı, yolu ezbere bilir, özlediğini söylemez | |

Kişi başına bir merak: oyuncunun sonradan öğreneceği küçük bir şey (bavul kimin, Sait Usta neden hep geç kalır). Bu merak ilçenin son görevinde çözülür.

## 4. İlk üç görev (bütün ilçelerde aynı şablon, metin ve yer ilçenin)

**1. Dayının arabası** (yaklaşık 2 dk, 120 ₺)
Oyuncu yaya başlar, arabaya 6–8 m. Arabanın yanındaki kişi el sallar, kartta "Arabanın yanındaki Şerif Usta ile konuş (F)" yazar. Kısa konuşma, bir seçim (cevabı sonra anılır). Anahtar ve defter alınır. Kişi "beni durağa bırakıver" der, biner; yolda iki üç cümle anlatır; taksi durağına varınca iner. Hedef hep ekranda, yol çizgisi açık.

**2. Yolda kalan** (yaklaşık 3 dk, 200 ₺)
Durakta telefon çalar: biri 500–1200 m ötede kalmış. Varınca F ile takviye yapılır (basılı tutma değil, bir çubuk dolar, 6–8 sn). Araba çalışır. Seçim: parayı al ya da "yol arkadaşlığından" say. Almayana 3. görevde karşılığı döner.

**3. İlk söz** (yaklaşık 5 dk, 450 ₺)
Defterdeki ilk küçük söz: eczaneden ya da çarşıdan alınan ilaç en yakın uygun köye. Süreli, ama süre boldur (yolun normal süresinin en az iki katı; motor yol uzunluğundan hesaplar). Süre dolarsa azar yok: "Yeniden dene", son noktadan sürer. Teslimde Dayı arar, defteri anlatır, sekiz söz açılır.

Kusursuzluk ölçütleri: hedefsiz an yok; her adımda ne yapılacağı tek cümle; oyuncu araçtan iner, başka araca biner, uzağa gider, menüye çıkar, sayfayı kapatırsa görev yine toparlanır; konuşma atlanabilir; hiçbir adım oyuncunun parasına bağlı değildir; eski kaydı olan oyuncuda da başlar.

## 5. Dosyalar ve sahipleri

| Ajan | Dosya |
|---|---|
| 1 | `ornek/hikaye-motor.js` (saf durum makinesi: DOM ve three yok), `ornek/hikaye.js` (sahneye bağlayan), `ornek/hikaye-kisi.js` (kişilerin gövdesi), `ornek/hikaye-defter.js` ve `ornek/hikaye.css` (defter paneli, yedek kart, telefon konuşması), `ornek/hikaye-giris.js` (sekiz ilçenin giriş kartı), `ornek/hikaye-dogubayazit.js` içindeki önsöz (örnek olsun diye), `araclar/hikaye-denetle.mjs`, `araclar/hikaye-dene.mjs`, `araclar/hikaye-gonder.sh`; `ornek/ornek.js` ve `ornek/konusma.js`'te birkaç satır |
| 2 | `ornek/hikaye-dogubayazit.js` |
| 3 | `ornek/hikaye-diyadin.js`, `ornek/hikaye-taslicay.js` |
| 4 | `ornek/hikaye-merkez.js`, `ornek/hikaye-eleskirt.js` |
| 5 | `ornek/hikaye-hamur.js`, `ornek/hikaye-tutak.js` |
| 6 | `ornek/hikaye-patnos.js`, `ornek/hikaye-ana.js` (Dayının telefonları, ilçeler arası zincir, Sekiz Sandalye) |
| 7 | Hepsinin metni ve denetimi; motor düzeltmesi 1 numarayla değil, doğrudan |

Motor eksiği bulan 2–6 numaralı ajan motoru değiştirmez; raporuna yazar, elindekiyle çözer. Önsözün ilçe sürümünü de o ilçenin ajanı yazar.

## 6. Motorun içerik biçimi (1 numara ayrıntıyı kesinleştirir ve motorun başına yazar)

```js
export const HIKAYE = {
  ilce: 'hamur',
  kisi: 'bese',                       // imzayı atan
  kisiler: { bese: { ad: 'Bese Nine', is: 'Kilimci', yer: { x, z, yon }, gorunum: { ... }, renk } },
  yerler: { kumbet: { x, z, ad: 'Hamur Kümbeti', r: 25 } },
  onsoz: { ... },                     // 4. bölümdeki şablonun yerleri ve metinleri
  konusmalar: { 'bese-tanis': [ { kim: 'bese', yazi: '…' }, { sec: [ { yazi: '…', bayrak: { kilim: 'kirmizi' }, git: 'a' } ] }, { etiket: 'a', kim: 'bese', yazi: '…' } ] },
  gorevler: [ { id: 'hamur-1', ad: 'Kilimdeki yol', veren: 'bese', ozet: '…', odul: 600, sart: { bitti: ['…'] }, adimlar: [ ... ], imza: false } ],
};
```

Adım türleri: `konus` (kişiye git, F, konuş), `git` (yere var; `dur`, `kip`, `r`), `yolcu` (bindir, yolda konuştur, indir; istenirse sarsıntıya duyarlı memnuniyet), `yukle` / `bosalt` (F ile eşya; kasada görünür), `topla` (birkaç noktadan sırayla ya da serbest), `islem` (F, çubuk dolar: takviye, zincir takma, kar küreme), `bekle`, `gez` (misafire yerleri gösterme: noktada dur, anlatsın), `telefon`, `sefer` (Araç sohbetinin otobüs seferine çık; o yoksa adım atlanır), `sart` (bir şeyi edin). Ekler: `sure`, `mevsim: 'kis'` / `hava: 'kar'` (adım başlarken havayı kurar, bitince geri verir), `arac: 'kamyon'` (yoksa `kamyonet`; oyuncuda yoksa **emanet** verilir, sahiplik kaydı değişmez, görev bitince kendi aracı geri gelir), `ilce` (adım başka ilçede), `bayrakVarsa` (seçime göre adım ya da satır).

Kayıt `agrida_hikaye_v1`. Ödül görev başına bir kez. Etkin görev tektir; bırakılabilir, sonra baştan alınır. Taksi, taşıma, dolmuş vardiyası açıkken yolculu ya da yüklü adım başlarsa vardiya düzgünce kapatılır ve oyuncuya söylenir.

Sözleşme (Ekran sohbeti okur, saniyede 2–5 kez, ucuz olsun):
`ctx.hikaye.durum()` → `{ ad, adim, adimSayisi, yazi, hedef: { x, z, ad } | null, ilce, kalanSure }` ya da `null`. `yazi` en çok 60 harf. `ctx.ekranHikaye === true` ise yedek kart ve yol çizgisi bizden değil Ekran'dan.

## 7. Metin kuralları

- Sade, konuşur gibi Türkçe. Satır en çok 110 harf, bir konuşma en çok 8 satır + 1 seçim. Üst üste üç satırı aynı kişi söylemesin.
- Her kişinin sesi ayrı: Mirza kısa keser, Sülo uzatır, Bese Nine bilmece sorar. Satırı kimin söylediği adı kapatınca da belli olmalı.
- Tekerleme, klişe, kitap cümlesi yok; kişi kendi derdinden konuşur. Şaka serbest, kimseyle alay yok.
- Kimseyi, inancı, dili, aşireti ya da yöreyi küçük düşüren, siyasi ya da askerî konu yok. Çitli alanların adı, ne olduğu ve yanı hedef olarak kullanılmaz.
- Kürtçe yalnız emin olunan kısa sözler ("Tu bi xêr hatî", "Spas"); her biri raporda listelenir, Harun bakar.
- Gerçek yer, tarih, ölçü yalnız kaynaklıysa yazılır; kaynağı o satırın yanında `// Kaynak:` yorumuyla durur. `ornek/varlik/KAYNAKLAR.md`'ye dokunma (başkasının değişikliği var). Oyundaki kaynaklı bilgiler: `ornek/veri/bilgiler.json`, ilçe modüllerinin baş yorumları, `araclar/ilce/<ad>/KAYNAKLAR.md`.
- Gerçek kişi, işletme, araç markası adı yok ("eczane", "otel", "lokanta" yeter).

## 8. Yer seçimi

- Koordinatı uydurma. `ilce.js` (`ilceYer`, `ilceListe`), `veri/<ilçe>/yerler.json`, `koyler.json` ve ilçe modüllerinin yer sabitlerinden al; `import` edilebilen sabiti sayı olarak kopyalama.
- Hedef noktası arabanın girebildiği yolun kenarında olur; bina, su, duvar içinde olmaz. `araclar/hikaye-denetle.mjs` bunu ve yol ağıyla erişimi sınar; denetimden geçmeyen görev listede görünmez, teslim edilmez.
- Köyde `durak()` noktasını kullan. Dik ya da kusurlu olduğu bilinen köy yollarını seçme.

## 9. Çalışma kuralları

- Bilgisayar zayıf: tarayıcı, oyun, sunucu açma. Yalnız kod ve saniyeler süren tarayıcısız `node` betikleri; `hikaye-denetle.mjs` aynı anda bir kez koşar (kilidi kendi içinde). Boş bellek 0,8 GB'ın altındaysa bekle.
- Commit, push, dal işi yapma; onları ana sohbet yapar. `git checkout/restore/stash/reset/clean/add` yok. Dizinde başka sohbetin hazırladığı (staged) dosyalar var, dokunma.
- Yalnız kendi dosyalarına yaz. `.claude/`, `tanitim`, `C:\agrioyun` yasak.
- Kod yorumları Türkçe, kısa, nedeni anlatan. Var olan parçaları kullan (`meslek-ortak.js`, `yuk.js`, `is-noktasi.js`, `konusma.js`), kopyasını yazma.
- Yeni ışık yok, yeni model ve ses dosyası yok. Telefonda hikâyenin eklediği yük: görünür kişi başına en çok 5 bin üçgen, toplam en çok 6 ek çizim.
- Rapor (son mesajın): değişen dosyalar, denetimin çıktısındaki sayılar, denenmeyen şeyler, motor eksikleri, Kürtçe cümleler, Harun'a sorulacaklar. Çalışmayan şeyi çalışıyor gibi yazma.
