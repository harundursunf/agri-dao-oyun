# Hikâye: ilçelerdeki hazır yerler

Yer seçerken buradan başla; sayıyı kopyalama, sabiti `import` et (ağır three modülünü içe aktarmak gerekiyorsa yalnız sayıyı, yanında dosya adıyla yaz). Koordinatlar yapının ortasıdır: hedef, yanındaki yolun kenarı olmalı.

- **Doğubayazıt**: AVM önü başlangıç (avm.js `AVM.baslangic`), Apo'nun çay ocağı x≈-113 z≈-21540 (cay-ocagi.js `CAY_OCAGI`, `CAY_ISTAHTASI`; kasabadan ~18 km), İshak Paşa Sarayı (saray-cevre-veri.js `SARAY_CEVRE`, `PARK_YERLERI`), Hani Baba türbesi (saray-yer.js `TURBE`), Tendürek (tendurek-yer.js `YOL_UCU`, `NOKTALAR`, `GOL`, `KRATER`; yalnız bu ilçede kurulur). Yakın köyler: Sağdıç 3,0 km, Yanoba 4,6, Karaca 6,4, Akçukur 7,3, Demirtepe 7,6, Yeniharman 7,7, Yılanlı 7,9.
- **Merkez**: otogar (merkez-bati.js `OTOGAR` -4005,712), hastane (`HASTANE` -4010,460), üniversite (`KAMPUS_YER`), Cumhuriyet Caddesi (merkez-carsi.js `CARSI`; ortası yaya, araba girmez), Millet Bahçesi (`MILLET`, `MILLET_YER.OTOPARK`), stadyum, havalimanı (`HAVALIMANI`, `OTOPARK` -2590,7240). Köyler: Suçatağı 2,2, Baloluk 3,8, Çukurçayır 4,5, Kumlugeçit 5,1, Yolugüzel 5,2, Yolluyazı 5,6.
- **Taşlıçay**: çarşı (taslicay-carsi.js), istasyon (taslicay-dogu.js `ISTASYON_YER` 275,62), Murat kıyısı mesire alanı (taslicay-kiyi.js `KIYI`, `KIYI_YER.OTOPARK`), Balık Gölü güney kıyısı (balikgolu.js `BALIK_DURAK` 16476,-11326). Köyler: Yassıkaya 1,7, Yukarı Taşlıçay 3,0, Geçitveren 4,1, Yardımcılar 4,4, Liç 4,4.
- **Diyadin**: çarşı (diyadin-carsi.js `CARSI_YER`), Murat Kanyonu (diyadin-kanyon.js `KANYON_YER`), Köprüçermik kaplıcası ve tesisler (diyadin-kaplica.js `KAPLICA_YER` -1890,5190 / -1660,5530), Kudret Köprüsü ve Köprüçermik Köprüsü (diyadin-kopru.js), Meya (diyadin-meya.js `MEYA_YER`), Toklucak (diyadin-toklucak.js). Köyler: İsaağa 4,4, Boyalan 5,8, Göğebakan 6,0, Beyaztaş 6,3, Davutköy 7,9.
- **Eleşkirt**: giriş (eleskirt-giris.js), kanal boyu (eleskirt-kanal.js), cami, stat, çarşı (eleskirt-carsi.js), kamu yapıları. Köyler: Yığıntaş 3,0, Süzgeçli 4,4, Mollasüleyman 5,1, Dolutaş 5,7, İkizgöl 6,0, Uzunyazı 6,1.
- **Hamur**: Hamur Kümbeti (hamur-kumbet.js `KUMBET_YER` 430,-178), Mandalık Çayı kanyonu (hamur-kanyon.js), Şoşik Kalesi (hamur-sosik.js `SOSIK_YER` 16460,8690; `PATIKA`), kavşak ve tak (hamur-giris.js). Köyler: Yoğunhisar 3,5, Buzhane 3,7, Sarıbuğday 3,9, Kamışlı 4,0, Kılıç 4,8, Ceylanlı 5,1.
- **Tutak**: meydan (tutak-meydan.js), Murat köprüsü (tutak-kopru.js 42,182), park (tutak-park.js), viyadük (tutak-viyaduk.js), çarşı. Köyler: Gültepe 3,6, Sincan 4,1, Aşağı Özdek 4,8, Daldalık 4,8, Yayıklı 5,0, Aşağı Külecik 5,1. Dik kaldığı bilinen 9 köy yolu var (araclar/ilce/tutak/DEVAM.md).
- **Patnos**: büyük cami ve meydan (patnos-cami-veri.js), otogar (patnos-otogar.js -2348,-622), dönel kavşak ve tak (patnos-giris.js), park, stat, yerleşke. Köyler: Eskikonak 3,0, Ziyaret 3,9, Karatoklu 4,0, Geliyebizin 4,8, Gökoğlu 5,0, Mollaibrahim 5,5. Bilinen kusurlar kanal #283–284: girişte trafik 200 m boyunca duruyor, (19709,919) köy yolu kötü; bunlardan kaçın.

Köy sırası kuş uçuşudur; yol uzunluğunu denetim betiği verir. Köy adları resmî listedendir (veri/<ilçe>/koyler.json).

## Saman görevi için ölçülen (Doğubayazıt)

- Kasabadan Tendürek yolunun ucuna 24 km kuş uçuşu: otomobilin dolu deposu (16–20 km) yetmez. Kamyonun deposu üç kat büyüktür (`arac-surus.js` `kamyon.depo: 3`), görev kamyonla (tür `kamyon`) yapılır.
- Uygun köyler (yolun ucuna / kasabaya km): Somkaya (-11564,13574) 7,1 / 18,2 · Gökçebulak (-12902,9696) 8,9 / 15,5 · Çetenli (-9217,8967) 11,8 / 13,0 · Karakent (-10773,6571) 12,7 / 11,7 · İncesu (-5006,8451) 15,4 / 11,5.
- Göle çıkan toprak yol asfalttan (-12407,14054) ayrılır, ucu `YOL_UCU`. Tendürek'in adı "şişme, duman" gibi anlamlarla anlatılır; kaynaksız yazma.
- Öneri: samanı Karakent ya da Çetenli'den al, Somkaya'nın üstündeki yayla yoluna götür. Kasadaki yük `adet` toplam sayıdır, en çok 94 balya.
