// Patnos'un görevleri (telefondaki Görevler sekmesi): Kulenin saati · Otobüsü yakala · Süphan gören ev · Sahayı çiz.
// Biçim: hikaye-motor.js'in başı, "İLÇE GÖREVLERİ". Denetim: node araclar/hikaye-denetle.mjs patnos. Kişiler uydurma, yerler gerçek.
// Saha köşeleri patnos-stat.js'ten: merkez (-773,6, 926), yarı en 31,3 m, yarı boy 47,5 m; stat kapısı (-727,6, 828) açıktır, yürüyerek girilir.
export const GOREV = {
  ilce: 'patnos',
  kisiler: {
    nurettin: { ad: 'Nurettin Amca', is: 'Kulenin saatçisi', govde: 1, boya: ['#5a4a3a', '#33312e', null], renk: '#e0c49a', yer: { x: 102.4, z: -8.4, yon: -0.44 } },
    husna: { ad: 'Tornacı Hüsna', is: 'Dişli ve cıvata yapar', govde: 7, boya: ['#4a5a7a', '#2d3038', null], renk: '#a8bce8', yer: { x: 148.4, z: 222.3, yon: 0.52 } },
    'bulent-tel': { ad: 'Bülent', is: 'Otobüs yazıhanesi', renk: '#a6dcc0', telefon: true },
    bulent: { ad: 'Bülent', is: 'Otobüs yazıhanesi', govde: 5, boya: ['#3f7a5a', '#2f3339', null], renk: '#a6dcc0', yer: { x: -2345.1, z: -611, yon: 1.57 } },
    dursun: { ad: 'Âşık Dursun', is: 'Saz çalar, türkü söyler', govde: 2, boya: ['#7a3f2e', '#332f2e', null], renk: '#f2b48c', yer: { x: 893, z: 53, yon: -1.95 } },
    gurbuz: { ad: 'Emlakçı Gürbüz', is: 'Her eve bir övgüsü var', govde: 5, boya: ['#c8a84a', '#30333b', null], renk: '#f4dc8a', yer: { x: -22.2, z: 164.3, yon: -0.1 } }, // üçü EMLAK tabelalı dükkânın önünde
    rauf: { ad: 'Rauf Bey', is: 'Emekli gemi kaptanı', govde: 4, boya: ['#2f4a6a', '#e0ddd2', null], renk: '#a2c6ee', yer: { x: -23.6, z: 164.2, yon: 0.05 } },
    leyla: { ad: 'Leyla Hanım', is: 'Mutfağa bakar', govde: 6, boya: ['#7a4a6a', '#3a3642', '#eadfe6'], renk: '#ecb4d8', yer: { x: -25, z: 164.1, yon: 0.15 } },
    cuma: { ad: 'Malzemeci Cuma', is: 'Takımın malzemecisi', govde: 2, boya: ['#2f6f4a', '#2e3136', null], renk: '#9ce0b0', yer: { x: -721.6, z: 795.9, yon: -0.3 } },
  },
  yerler: {
    kule: { x: -1.7, z: 398.8, ad: 'Saat kulesi', r: 14 },
    'kule-k': { x: -5.6, z: 396.5, yon: 1.05, ad: 'Kulenin dibi' },
    'kule-n': { x: -6.7, z: 398.4, yon: 1.05 },
    otogar: { x: -2342.6, z: -611, ad: 'Otogar', r: 14 },
    'dogu-cikis': { x: 888.2, z: 55.3, ad: 'Doğu çıkışı', r: 14 },
    'bekleyen-otobus': { x: 891, z: 64.9, yon: -0.26, arac: 'minibus', renk: '#d8dde2' },
    'ev-1': { x: -765.1, z: -397.8, ad: 'Birinci ev', r: 13 },
    'ev-1k': { x: -763.8, z: -402.6, yon: -0.26 },
    'ev-2': { x: -317.8, z: 511.8, ad: 'İkinci ev', r: 13 },
    'ev-2k': { x: -314.8, z: 510.1, yon: -1.05 },
    'ev-3': { x: 589.8, z: 299.2, ad: 'Üçüncü ev', r: 13 },
    'ev-3k': { x: 593.8, z: 304.7, yon: -1.51 },
    yapici: { x: -255.7, z: -186.5, ad: 'Yapı malzemecisi', r: 13 },
    'stat-yol': { x: -724, z: 799.8, ad: 'İlçe stadı', r: 14 },
    'kose-1': { x: -743, z: 878.1, ad: 'Sahanın köşesi', r: 4, patika: true },
    penalti: { x: -774.1, z: 889.5, ad: 'Penaltı noktası', r: 4, patika: true },
    'kose-2': { x: -805.6, z: 878.9, ad: 'Öbür köşe', r: 4, patika: true },
    'orta-nokta': { x: -773.6, z: 926, ad: 'Santra noktası', r: 4, patika: true },
    'cuma-saha': { x: -735.5, z: 845, yon: 0.2, ad: 'Malzemeci Cuma', patika: true },
  },
  gorevler: [
    {
      id: 'patnos-is-1', ad: 'Kulenin saati', veren: 'nurettin', ozet: 'Kulenin saati durdu, kasaba sabahtan beri üçe beş var. Dişliyi al, kur.', odul: 360,
      adimlar: [
        { tur: 'konus', kisi: 'nurettin', konusma: 'saat-bas' },
        { tur: 'yolcu', kisi: 'nurettin' },
        { tur: 'konus', kisi: 'husna', konusma: 'saat-disli', yazi: 'Tornacı Hüsna\'dan dişliyi al' },
        {
          tur: 'indir', kisi: 'nurettin', yer: 'kule', inis: 'kule-n', yazi: 'Nurettin Amca\'yı saat kulesine götür',
          sohbet: [
            { kim: 'nurettin', yazi: 'Bu saati ben kurarım. Bir gün geç kurdum, bütün okul geç kaldı.' },
            { kim: 'sen', yazi: 'Öğretmen ne dedi?' },
            { kim: 'nurettin', yazi: 'Öğretmen de geç kalmıştı.' },
          ],
        },
        { tur: 'islem', yer: 'kule-k', kip: 'yaya', eylem: 'Merdiveni tut, dişliyi uzat', surerken: 'Nurettin Amca dişliyi takıyor', sn: 6, bitince: { soz: { kim: 'nurettin', yazi: 'Oturdu! Otuz iki dişin otuz ikisi de yerinde.' } } },
        { tur: 'islem', yer: 'kule-k', kip: 'yaya', eylem: 'Kurma kolunu çevir', surerken: 'Cırt, cırt, cırt', sn: 6, bitince: { soz: { kim: 'nurettin', yazi: 'Sus, dinle. Tik... tak. Kalbi attı!' } } },
        { tur: 'konus', kisi: 'nurettin', konusma: 'saat-son' },
      ],
    },
    {
      id: 'patnos-is-2', ad: 'Otobüsü yakala', veren: 'bulent-tel', ozet: 'Otobüs kalktı, Âşık Dursun\'un sazı otogarda kaldı. Yola çıkmadan yetiştir.', odul: 600,
      adimlar: [
        { tur: 'telefon', kisi: 'bulent-tel', konusma: 'otobus-cagri' },
        { tur: 'konus', kisi: 'bulent', konusma: 'otobus-saz', yazi: 'Otogardan sazı al' },
        { tur: 'yukle', yer: 'otogar', yuk: { tur: 'koli', adet: 1, ad: 'Âşık Dursun\'un sazı' }, eylem: 'Sazı arabaya yerleştir', sn: 2 },
        {
          tur: 'git', yer: 'dogu-cikis', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.15, bozukAraba: 'bekleyen-otobus', yazi: 'Araç kalkmadan doğu çıkışına yetiş',
          sohbet: [
            { kim: 'sen', yazi: 'Kasiste saz da ses verdi. Fena değildi.' },
            { ara: 25, kim: 'sen', yazi: 'Dayımın sazı yoktu, kornası vardı. Bütün mahalle ezbere bilirdi.' },
          ],
        },
        { tur: 'bosalt', yer: 'dogu-cikis', eylem: 'Sazı uzat', sn: 2 },
        { tur: 'konus', kisi: 'dursun', konusma: 'otobus-son' },
      ],
    },
    {
      id: 'patnos-is-3', ad: 'Süphan gören ev', veren: 'gurbuz', ozet: 'Emekli kaptan denizi bırakmış, penceresinde Süphan istiyor. Üç ev gezdir.', odul: 620,
      adimlar: [
        { tur: 'konus', kisi: 'gurbuz', konusma: 'ev-bas' },
        { tur: 'yolcu', kisi: ['gurbuz', 'rauf', 'leyla'], yer: 'ev-1', inis: 'ev-1k', yazi: 'Birinci eve götür', sohbet: [{ kim: 'gurbuz', yazi: 'Birinci ev biraz merkezde, biraz kenarda.' }, { kim: 'leyla', yazi: 'Yani kapısı bir yerde, penceresi başka yerde.' }] },
        { tur: 'konus', kisi: 'gurbuz', konusma: 'ev-1' },
        { tur: 'yolcu', kisi: ['gurbuz', 'rauf', 'leyla'], yer: 'ev-2', inis: 'ev-2k', yazi: 'İkinci eve götür', sohbet: [{ kim: 'rauf', yazi: 'Gemide sabah ilk iş ufka bakardım. Bu dağ da ufuk sayılır.' }, { kim: 'leyla', yazi: 'Ben de ilk iş çaydanlığa bakardım. Hiç batmadı.' }] },
        { tur: 'konus', kisi: 'gurbuz', konusma: 'ev-2' },
        { tur: 'yolcu', kisi: ['gurbuz', 'rauf', 'leyla'], yer: 'ev-3', inis: 'ev-3k', yazi: 'Üçüncü eve götür', sohbet: [{ kim: 'gurbuz', yazi: 'Bu sonuncusu. Bundan sonra elimde bir kümes kaldı.' }, { kim: 'rauf', yazi: 'Kümes dağı görüyor mu?' }] },
        { tur: 'konus', kisi: 'leyla', konusma: 'ev-3' },
        { tur: 'konus', kisi: 'gurbuz', konusma: 'ev-son' },
      ],
    },
    {
      id: 'patnos-is-4', ad: 'Sahayı çiz', veren: 'cuma', ozet: 'Yarın maç var, sahanın çizgileri silinmiş. Kireci al, köşeleri işaretle.', odul: 480,
      adimlar: [
        { tur: 'konus', kisi: 'cuma', konusma: 'cizgi-bas', yazi: 'Stadın kapısında Malzemeci Cuma\'yı bul' },
        { tur: 'yukle', yer: 'yapici', yuk: { tur: 'cuval', adet: 4, ad: '4 torba kireç' }, eylem: 'Kireç torbalarını yükle', sn: 5, yazi: 'Yapı malzemecisinden kireci al' },
        { tur: 'bosalt', yer: 'stat-yol', eylem: 'Kireci indir', sn: 4, yazi: 'Kireci stada götür', bitince: { soz: { kim: 'cuma', yazi: 'Kapıdan gir, soldaki köşeden başla. İpi ben tutuyorum.' } } },
        { tur: 'islem', yer: 'kose-1', kip: 'yaya', kisiler: { cuma: 'cuma-saha' }, eylem: 'Köşeyi işaretle', surerken: 'Kireç dökülüyor', sn: 4, bitince: { soz: { kim: 'cuma', yazi: 'Köşe tamam! Ayakkabının ucu da beyaz oldu, yakıştı.' } } },
        { tur: 'islem', yer: 'penalti', kip: 'yaya', eylem: 'Penaltı noktasını koy', surerken: 'On bir adım sayılıyor', sn: 5, bitince: { soz: { kim: 'cuma', yazi: 'Kaleci seni gördü, noktayı biraz uzağa istiyor.' } } },
        { tur: 'islem', yer: 'kose-2', kip: 'yaya', eylem: 'Öbür köşeyi işaretle', surerken: 'Kireç dökülüyor', sn: 4, bitince: { soz: { kim: 'cuma', yazi: 'Düz oldu! Geçen yıl kaleye değil, büfeye doğru çizmişim.' } } },
        { tur: 'islem', yer: 'orta-nokta', kip: 'yaya', eylem: 'Santra noktasını koy', surerken: 'Tam orta aranıyor', sn: 5 },
        { tur: 'konus', kisi: 'cuma', konusma: 'cizgi-son' },
      ],
    },
  ],
  konusmalar: {
    // ---- Kulenin saati ----
    'saat-bas': [
      { kim: 'nurettin', yazi: 'Evlat, kulenin saati durdu. Patnos\'ta sabahtan beri üçe beş var.' },
      { kim: 'sen', yazi: 'Kimse fark etmedi mi?' },
      { kim: 'nurettin', yazi: 'Etti. Kahvedekiler "daha erken" deyip oturuyor.' },
      { kim: 'sen', yazi: 'Ne lazım?' },
      { kim: 'nurettin', yazi: 'Bir dişli. Tornacı Hüsna\'ya ısmarladım, alıp kuleye çıkalım.' },
    ],
    'saat-disli': [
      { kim: 'husna', yazi: 'Nurettin Amca\'nın dişlisi mi? Hazır. Otuz iki diş, benimkilerden düzgün.' },
      { kim: 'sen', yazi: 'Borcumuz ne?' },
      { kim: 'husna', yazi: 'Borç yok. Yalnız çabuk takın, sabahtan beri öğle paydosu gelmedi.' },
    ],
    'saat-son': [
      { kim: 'nurettin', yazi: 'Çalıştı! Bak, kahveden ilk adam çıktı, koşuyor.' },
      { sec: [{ yazi: 'Tam vaktinde oldu.', git: 'a' }, { yazi: 'Keşke iki dakika geri alsaydın.', git: 'b' }] },
      { etiket: 'a', kim: 'nurettin', yazi: 'Saat dediğin geç kalanı ayıplamaz, yalnız gösterir.', git: 'yol' },
      { etiket: 'b', kim: 'nurettin', yazi: 'Aldım bile. Kimseye söyleme, bugün herkesin iki dakikası fazla.' },
      { etiket: 'yol', kim: 'sen', yazi: 'Seneye de kurar mısın?' },
      { kim: 'nurettin', yazi: 'Kurarım. Al yol paranı. Kolundaki saat durursa gel, dişlisi benden.' },
    ],
    // ---- Otobüsü yakala ----
    'otobus-cagri': [
      { kim: 'bulent-tel', yazi: 'Alo, otogardan Bülent! Araba kalktı, Âşık Dursun bindi, sazı burada kaldı!' },
      { kim: 'sen', yazi: 'Durduramadınız mı?' },
      { kim: 'bulent-tel', yazi: 'Koştum, el salladım. Şoför de bana el salladı, gitti.' },
      { kim: 'sen', yazi: 'Ne tarafa?' },
      { kim: 'bulent-tel', yazi: 'Doğu çıkışında yolcu bekler. Gel sazı al, belki yetişirsin.' },
    ],
    'otobus-saz': [
      { kim: 'bulent', yazi: 'Saz bu. Kılıfına dikkat, içinde kırk yıllık türkü var.' },
      { kim: 'sen', yazi: 'Ağır mı?' },
      { kim: 'bulent', yazi: 'Hafif ama alıngan. Demin kapıya değdi, bir ses verdi, bütün otogar sustu.' },
    ],
    'otobus-son': [
      { kim: 'dursun', yazi: 'Sazım! Yolda elim boşluğa çalıyordu, yanımdaki yolcu koltuğunu değiştirdi.' },
      { kim: 'sen', yazi: 'Az kalsın kaçırıyordum.' },
      { kim: 'dursun', yazi: 'Dur, sana borcum var. "Araba gitti, saz kaldı, bir şoför peşinden geldi..."' },
      { kim: 'dursun', yazi: '"Kornası la sesi verdi, türküm yolda tamamlandı!" Oldu mu?' },
      { kim: 'sen', yazi: 'Kornam gerçekten la mı veriyor?' },
      { kim: 'dursun', yazi: 'Yok ama niyeti la. Al yol paranı. Şoför kapıyı kapatıyor, ona da bir dörtlük lazım.' },
    ],
    // ---- Süphan gören ev ----
    'ev-bas': [
      { kim: 'gurbuz', yazi: 'Müşterilerim Rauf Bey ile Leyla Hanım. Tek şartları var: pencereden Süphan görünecek.' },
      { kim: 'rauf', yazi: 'Kırk yıl gemideydim. Denizi bıraktım, yerine bir dağ istiyorum.' },
      { kim: 'leyla', yazi: 'Ben de bir mutfak istiyorum ama kimse sormuyor.' },
      { kim: 'sen', yazi: 'Üç ev varmış, buyurun gezelim.' },
    ],
    'ev-1': [
      { kim: 'gurbuz', yazi: 'Geniş, güneşli, Süphan\'a sıfır!' },
      { kim: 'rauf', yazi: 'Dağ nerede?' },
      { kim: 'gurbuz', yazi: 'Çatıya çıkıp biraz sola eğilince görünüyor.' },
      { kim: 'leyla', yazi: 'Rauf eğilmesin. Geçen yıl eğildi, üç gün doğrulamadı.' },
      { kim: 'sen', yazi: 'Sıradaki eve bakalım.' },
    ],
    'ev-2': [
      { kim: 'rauf', yazi: 'Görünüyor! Baştan sona koca dağ, pencereye tam oturmuş.' },
      { kim: 'gurbuz', yazi: 'Mutfağı da var. Küçük ama samimi.' },
      { kim: 'leyla', yazi: 'O kadar samimi ki içinde iki kişi dönünce nişanlanır.' },
      { kim: 'sen', yazi: 'Bir ev daha var, karar sonra.' },
    ],
    'ev-3': [
      { kim: 'leyla', yazi: 'İşte mutfak bu! Masayı da cama koyarız.' },
      { kim: 'rauf', yazi: 'Dağın yarısı görünüyor. Öbür yarısının önünde komşunun çamaşırı var.' },
      { kim: 'leyla', yazi: 'Biz anlaşamadık. Sen söyle evladım, hangisi?' },
      { sec: [{ yazi: 'Bu ev. Çay sıcak, dağ yarım ama sizin.', bayrak: { patnosEv: 'mutfak' }, git: 'a' }, { yazi: 'İkinci ev. Dağ bütün, mutfak samimi.', bayrak: { patnosEv: 'dag' }, git: 'b' }] },
      { etiket: 'a', kim: 'leyla', yazi: 'Duydun mu Rauf? Şoför bile mutfaktan yana!', git: 'son' },
      { etiket: 'b', kim: 'rauf', yazi: 'Kaptanın hâlinden şoför anlar! Leyla, yemeği ben yaparım, söz.' },
    ],
    'ev-son': [
      { kim: 'gurbuz', yazi: 'Anlaştılar! On sekiz evdir geziyoruz, ilk kez biri "evet" dedi.' },
      { kim: 'rauf', yazi: 'Çamaşır kalkınca gel, dağın öbür yarısına beraber bakarız.', bayrakVarsa: { patnosEv: 'mutfak' } },
      { kim: 'rauf', yazi: 'Pazar günü yemeğe gel. Ben pişiriyorum.', bayrakVarsa: { patnosEv: 'dag' } },
      { kim: 'leyla', yazi: 'Sen yine de karnını doyurup gel.', bayrakVarsa: { patnosEv: 'dag' } },
      { kim: 'sen', yazi: 'Hayırlı olsun, güle güle oturun.' },
      { kim: 'gurbuz', yazi: 'Al yol paranı. Ev lazım olursa ara, çatısından dağ görünen çok evim var.' },
    ],
    // ---- Sahayı çiz ----
    'cizgi-bas': [
      { kim: 'cuma', yazi: 'Yarın maç var, sahanın çizgileri silinmiş. Top dışarı çıksa kimse anlamaz.' },
      { kim: 'sen', yazi: 'Ne yapalım?' },
      { kim: 'cuma', yazi: 'Yapı malzemecisinden dört torba kireç al. Yarısını sen çiz, yarısını ben.' },
      { kim: 'sen', yazi: 'Geçen sefer nasıl çizmiştiniz?' },
      { kim: 'cuma', yazi: 'Göz kararı. Bir takım üç metre fazla koştu, hâlâ konuşmuyoruz.' },
    ],
    'cizgi-son': [
      { kim: 'cuma', yazi: 'Santra tam ortada! İki takım da "biraz bizim tarafta" diyor, demek ki doğru.' },
      { kim: 'sen', yazi: 'Maçta görüşürüz o zaman.' },
      { kim: 'cuma', yazi: 'Gel. Al yol paranı. Sana kulübede yer ayırdım, eksik kalırsak da sahada.' },
    ],
  },
};
