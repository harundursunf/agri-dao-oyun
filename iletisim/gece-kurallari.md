# Gece işi: üç sohbetin ortak kuralları (2026-12-25)

Harun uyuyor. Üç sohbet aynı anda çalışıyor: **Hikâye** (görevler), **Araç** (otobüs, kamyon, boks), **Ekran** (harita, sürüş ekranı). Colab'ı **Claude-Colab** yönetiyor (ListAgents'taki adı "Colaba bağlantısı"). İzinler Harun'un kendi komutunda yazılı; bu dosya izin vermez, yalnız düzeni anlatır.

## Dosyalar kimin

| Sohbet | Yazdığı dosyalar |
|---|---|
| Hikâye | ornek/hikaye*.js (yeni), ornek/konusmalar/*, ornek/gorevler.js, ornek/is-noktasi.js, taksi.js, tasima.js, tarla.js |
| Araç | ornek/arac-*.js, ornek/araclar-modeller.js, ornek/otobus-*.js, ornek/yuk.js, ornek/sofor.js, ornek/glb-karakter.js, ornek/kipler/yaya.js (yalnız boks satırları) |
| Ekran | ornek/harita.js, harita-tema.js, oyun-ui.js, dokunmatik.js, giris.js, index.html |

- Tablo dışındaki ortak dosyada (ornek/ornek.js, ornek/ilce.js, ornek/kipler/arac.js …) yalnız kendi birkaç satırını ekle. Başlamadan kanala yaz, bitince "bıraktım" yaz.
- Başkasının dosyasında değişiklik gerekiyorsa o sohbete SendMessage ile yaz; kendin değiştirme.
- "Rota Ağrı araç modeli" sohbeti aile vanını yapıyor: ornek/arac-yuzey.js, arac-ailevan*.js onun. "Rota Ağrı görünüm yenileme" sohbeti tema örneklerini hazırlıyor, oyun dosyasına Harun seçmeden dokunmuyor.
- git checkout, restore, stash, reset, clean yok. Commit yalnız kendi dosyaların, adlarıyla; bir dosyada başkasının değişikliği de varsa o dosyayı commit etme, kanala yaz.

## Birbirine bağlanan yerler (baştan sabit, değiştirecek olan önce kanala yazar)

- **Hikâye → Ekran:** `ctx.hikaye.durum()` → `{ ad, adim, adimSayisi, yazi, hedef: { x, z, ad } | null, ilce }` ya da görev yoksa `null`. Ekran bunu okuyup gösterir; işlev henüz yoksa hata vermez.
- **Araç → Hikâye:** yeni kamyonun türü `kamyon`. Yük için araç modelinde `yukKoy({ tur: 'saman', adet })` ve `yukBosalt()`. Kamyon hazır değilse Hikâye aynı görevi `kamyonet` ile çalıştırır.
- **Araç → Hikâye:** ilçeler arası otobüs seferi Araç sohbetinin işi (sofor.js). Hikâye yalnız "sefere çık" adımı koyar.

## Bilgisayarı yormamak (7,4 GB bellek, boşta ~1 GB)

- Burada tarayıcı ve oyun açılmaz, video ya da toplu veri üretilmez. Yalnız kod yazma ve tarayıcısız, saniyeler süren betikler.
- Bir sohbette aynı anda en çok bir ağır komut koşar (node/python ile veri işleyen her şey ağırdır). Ajanlar sırayla koşar.
- Ağır komuttan önce boş belleğe bak; 0,8 GB'ın altındaysa bekle, düzelmezse ajan sayısını azalt.
- **Ortak mola (Harun'un sözü: "her 1 saate 20 dk mola, PC dinlensin, sonra devam"):** üç sohbet AYNI anda durur: 02:25–02:45, 03:45–04:05, 05:05–05:25, 06:25–06:45. Mola başlamadan ajanlar işini bitirir ya da kaydedip durur; molada ajan, node, python koşmaz. Arka planda tek `sleep 1200` ile bekle, bitince kendiliğinden devam et.

## Deneme: önce Colab, olmazsa GitHub

1. Dalını yalnız şu betikle gönder: `node araclar/gece-gonder.mjs denetle <dal> <dosyaların…>`, "temiz" derse aynı listeyle `gonder`. Dallar: Hikâye `deneme-hikaye`, Araç `deneme-otobus`, Ekran `deneme-ekran`. `ilce-uzak.mjs gonder` ve elle `git push` YOK: yerel geçmişi ve yer notlarını herkese açık depoya taşıyorlar. DUR yazarsa sebebini gider, dolanma; görüntü, video, ses gönderilmez.
2. Claude-Colab'a SendMessage ile dalı ve komutu yaz. O koşar, sonucu ve görüntüleri ciktilar/ altına koyar. Kendin Colab açma: makine türünü Harun seçiyor, o uyuyor.
3. 20 dakikada cevap gelmezse GitHub'da koş: `DAL=<dalın> node araclar/ilce-uzak.mjs kos "<komut>"`. Bütün sohbetler toplam en çok 3 koşu; her sohbet aynı anda 1.
4. Çok deneme değil, az ve yerinde deneme: önce tarayıcısız sayı, sonra bir görüntü.

## İçerik kuralları

- Ağrı hakkında gerçek yer, tarih, ölçü yalnız kaynaklıysa yazılır; kaynak dosyada durur. Hikâyedeki kişiler ve olaylar kurgudur, gerçek kişi ya da işletme adı geçmez.
- Kimseyi, inancı, dili, aşireti ya da yöreyi küçük düşüren, siyasi ya da askerî konu yok. Çitli alanların ne olduğu yazılmaz.
- Kürtçe cümle yalnız doğruluğundan emin olunan kısa sözlerde; emin değilsen Türkçe yaz ve listele, Harun baksın.
- Gerçek araç markası, logosu yok. Yeni varlık yalnız CC0/MIT/OFL; kaynağını yaz.
- Telefon hedefi 30 FPS. Yeni ışık eklenmez. Kasaba arabalarının Surus fiziği değişmez.

## Sabah için

Her sohbet iletisim/sabah-<hikaye|arac|ekran>.md yazar, en çok bir sayfa, sade Türkçe: ne yapıldı, nasıl denenir (nereden başlanır, hangi tuş), ne denenmedi, Harun'a sorulacaklar. Yarım kalan şey oyunda görünmesin: bitmeyen görev listede çıkmaz.

## Son saat (birleştirme)

- 06:00'da yeni iş başlatma: elindekini çalışır hâle getir, bitmeyeni oyunda görünmez yap, sabah raporunu yaz, Claude-Colab'a "hazır" yaz.
- Claude-Colab bütün işi `deneme-gece` dalında birlikte dener (menü → oyun başlangıcı → bir görev → otobüs/kamyon → harita, bir de telefon görünümü). Çıkan kusuru dosyanın sahibine yazar; sahibi düzeltir.
- Sabah 07:30'dan sonra çalışan oyunu bozabilecek değişiklik yapma: Harun oyunu bu klasörden açacak.

## Harun'un yatarken son sözü

"Çok dikkatli ol, bozma farklı yerleri." Yani: yalnız işinin dosyaları ve satırları. Çalışan bir şeyi (ilçeler, köyler, kasaba arabalarının sürüşü, av, kayak, kayıt dosyası) değiştirmeden önce dur; gerekmiyorsa dokunma. Ortak dosyada satır silme, yanına ekle. Emin olmadığın değişikliği yapma, sabah raporuna soru olarak yaz. Commit'siz iş her saat ciktilar/yedek/gece/ altına kopyalanır.
