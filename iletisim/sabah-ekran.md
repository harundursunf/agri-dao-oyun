# Sabah notu: harita, sürüş ekranı, oynanabilirlik (25 Aralık 2026)

## Ne değişti

- **Büyük harita (H):** yeni simgeler, birbirinin üstüne binmeyen yazılar. Haritada bir yere dokun, yolu çizilir; "Yola çık" deyince tarif başlar. "Tüm ilçeler" düğmesi sekiz ilçeyi gösterir, seçtiğin ilçeye giden kapıya yol tarif eder.
- **Sürüş ekranı:** sol üstte tek hedef kartı var: görevin o anki adımı, uzaklık ve yön oku. Yakıt azalınca en yakın benzinliği önerir (Y tuşu ya da dokunma).
- **Telefon:** düğmeler parmağa göre büyüdü (en az 44 piksel) ve yerleri ayrıldı. Az kullanılanlar "Daha" kutusunda.
- **Menü:** Oyna tek dokunuşta başlatır. Oyunu kapatıp açınca kaldığın yerden, aynı araba ve yakıtla sürer. Esc durdurur; durunca ve haritaya bakarken ses kısılır, kurye süresi de durur.
- **İpuçları:** ilk kez oynayana sırayla kısa ipuçları çıkar (sür, in, iş al). Araba takılınca "yola dön" önerilir.
- **R tuşu:** artık ilçenin başına götürmez, arabayı en yakın yola koyar. Depoyu da doldurmaz.
- **Çarşı:** yol tarifi arabayı araca kapalı çarşı caddesinden geçiriyordu, araba orada takılıyordu. Artık çevresinden dolaştırıyor; bulutta sürülerek denendi (Doğubayazıt ve Merkez). Kurye de arabanın varamadığı dükkâna iş vermiyor.
- **Trafik:** önde duran trafik aracı ile arkadaki direk arasında kalınca oyun kilitleniyordu. Aynısı dolmuşla da oluyordu (Diyadin). Artık 2-3 saniye gaza basıp dayanınca öndeki araç başka yere gidiyor. 4x4 kamyonların içinden geçiyordu, artık çarpıyor.
- **Çarşı durağı:** haritadaki "Doğubayazıt Çarşısı" durağı bir dükkânın içine düşüyordu, yola alındı.
- **Bildirimler:** kilitli bir şeye basınca ya da paran yetmeyince cevap hemen görünüyor; damga ve başarım yazıları sırasını bekliyor.
- **Başlangıç:** "Oyna" ve "Devam et"ten hemen sonra ekran bir an kararıyordu, düzeltildi.
- **Çalışan yayalar:** dükkân önlerinde süpüren, karda kar küreyen, koli taşıyan, tezgâh düzelten ve askılı tepsiyle çay götüren insanlar var, sekiz ilçede de. Yolu kapatmıyorlar; gece ve sağanakta çalışmıyorlar. Hesapla denendi, oyundaki görüntüsüne Colab sohbeti bakıyor.
- **Renkler:** ekrandaki renkler ve yazı tipi index.html'deki değişkenlere bağlandı. Yeni tema seçtiğinde tek yerden değişir. Direksiyona dokunmadım.

## Nasıl denenir

1. Oyunu aç, "Oyna" de. Sol üstteki kart ne yapacağını söyler.
2. H ile haritayı aç, benzinliğe dokun, "Yola çık" de, yolu izle.
3. T ile telefonu aç, bir kurye işi al, götür.
4. Bir köyde oyunu kapat, yeniden aç, "Devam et" de.

## Sana sorulacaklar

1. **Yakıt:** dolu depo 16–20 km gidiyor, komşu ilçelerin kapısı ise 27–35 km. İlçeler arası yolda benzin bitiyor. Önerim: tüketim üçte bire insin. Olur mu?
2. **4x4 ve köy minibüsü** de yakıt yakıyor ama göstergesi ve benzin alma yeri yok. Önerim: bu ikisi yakıt yakmasın.
3. **İlk araç uzak:** eski taksiyle ilk arabayı almak yaklaşık 38 sefer sürüyor. Taksi kazancı artsın mı?
4. **R tuşu** böyle kalsın mı (yola koyar, depoyu doldurmaz)?
5. Arabanın içindeki ekran "560 km menzil" yazıyor, gerçeği 16–20 km. Kilometre yerine yüzde yazsın mı?
6. Telefon oyunu arka planda kapatırsa, açınca menü yerine doğrudan kaldığı yerden sürsün mü?

## Denenmeyenler

- Gerçek telefon: bütün denemeler bulutta, telefon benzetimiyle yapıldı.
- Eski iş denemeleri bulutta koşuldu: para, meslekler ve şoförlük temiz. İş noktalarında iki madde tutmuyor, çünkü telefondaki İşler listesi değişti (artık önce yakındaki işler, "Hepsi" düğmesiyle bütünü); oyunda hata değil. Köy minibüsü ayrıca denenmedi. Av kipi baştan sona betikle denenmedi, betiği eskimiş.
- Durdurunca motor sesinin susması dinlenmedi.
- Kilitlenince öndeki aracın ortadan kaybolması nasıl duruyor, gözle bakılmadı.
- Ekran kartı bağlantısı kopunca oyunun toparlanması gerçek kopmayla denenmedi.
