# Sabah notu: otobüs, kamyon, boks

Üçü de bitti ve oyuna bağlandı. Hepsi bu bilgisayarda commit'li, main'e gönderilmedi.
Bulutta, oyunun içinde denendi; 06:00'daki birleşik deneme de sorunsuz geçti. Gerçek telefonda denenmedi.

## Ne var, nasıl denenir

- **Kasalı kamyon:** Garaj → Ticari, 22.000 ₺. Garajdaki "Saman yükle" düğmesi kasayı doldurur. En çok 94 balya alır; çuval ve süt güğümü de taşır. Köyden ürün taşıma işi kamyonla da yapılır.
- **Otobüs:** Garaj → Ticari, 48.000 ₺. 45 koltuk, açılan kapı ve bagaj, çalışan göstergeler, salonu gösteren dikiz aynası.
- **Otobüs seferi:** Otobüsle otogardaki perona yanaş ve dur, ilçeyi seç. Yolcular biner, öbür ilçede inince para gelir. Yoldayken seferi bırakmak için X'e iki kez basılır. Otobüsün yoksa perondaki firma otobüsüne F ile bin; kazancın yarısı senin olur.
- **Boks salonu:** Doğubayazıt çarşısında, Rıfkı Başkaya Caddesi'nden güneye inen ara sokakta "BOKS SALONU" tabelası. Kapıda F. Torbada antrenman, ringde sırayla üç rakip: Çırak, Kalfa, Usta.
- **Sokakta yumruk (sabah istediğin):** yürürken yayanın yanında Q, telefonda yalnız yaya yakındayken çıkan "Vur" düğmesi. Vurulan düşer, kalkar, koşarak kaçar; görenler irkilir. Kan ve ölüm yok. Commit 345f31b. Oyunun içinde daha görülmedi, yalnız tarayıcısız denendi.

## Bilinen sınırlar

- Otobüs 5,5 metrelik dar sokağa sığmıyor. Orada köşeyi dönerken binanın içinden geçebilir, ama takılı kalmaz.
- Salondaki ayna yansıtmıyor, boyalı.
- Boks sesleri ile kamyon ve otobüsün motor sesini kimse dinlemedi.
- Gece farları kamyon ve otobüste güçlendirdim. Öbür kasaba araçlarında far eskisi gibi: 12 metreden sonra zayıf. Onlara dokunmadım.
- Taşlıçay ve Diyadin'de inen yolculardan biri duvar köşesine değebiliyor.
- Garajdan araç değiştirdikçe eski aracın belleği geri verilmiyor (telefonda her değişimde yaklaşık 2–4 MB). Eski bir kusur; bütün araçlara dokunduğu için gece ellemedim, sıradaki işim olsun derim.

## Bu arada düzelen eski kusurlar

- Araç dururken garajdan değiştirilince eski aracın gölgesi yerde kalıyordu.
- Araç değişince yürürken çarptığın kutu eski araca göre kalıyordu; büyük araçtan küçüğe geçince çevrede görünmez duvar oluyordu.
- Çarşı içindeyken ya da zindandayken garajdan seçilen araç içeri geliyordu.

## Sana sorulacaklar

1. Fiyatlar uygun mu: kamyon 22.000 ₺, otobüs 48.000 ₺? Bir sefer yaklaşık 800–6.900 ₺ kazandırıyor.
2. Otobüsün üstünde "ROTA AĞRI TURİZM" yazıyor, renkleri krem, lacivert ve turuncu. Böyle kalsın mı?
3. Kamyon ile otobüsün deposu büyük (3 ve 5 kat), çünkü dolu depo normalde yalnız 16–20 km gidiyor. Ekrandaki "560 km menzil" yazısı buna uymuyor. Yazıyı mı, yakıt tüketimini mi değiştirelim?
