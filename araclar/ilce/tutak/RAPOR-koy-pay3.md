# Tutak köyleri, 3 numaralı pay (güneybatı, 16 köy): 2026-12-24 akşamı durum

9 köy bitti, 7 köy başlanmadı, yarım köy yok. Biten her köyde `ilce-koy-el.mjs tutak denetle` TEMİZ, `tutak-yolev.mjs` 0.
Dosyalar: `araclar/ilce/tutak/koy/<no>.txt`. Köşe: dosyadaki `@ X Z`; x = X + u/5, z = Z + v/5.

## Bitenler

| Köy | no | ev | eklenen / silinen | cami, okul | yol |
|---|---|---|---|---|---|
| Kesik | k2283852354 | 38 → 34 | 0 / 4 | yok | anayol 4-6 m kayıktı, düzeltildi; 5 sokak |
| Adakent | k2283852290 | 110 → 107 | 2 / 5 | okul 1 | batı yolu ~4 m düzeltildi; 5 sokak |
| Dayıpınarı | k2284266517 | 111 → 100 | 6 / 17 | yok | 9 yol |
| Hürriyet | k9730218300 | 100 → 94 | 7 / 13 | yok | iki yol 4-5 m düzeltildi; 7 sokak |
| Alacahan | k2283852294 | 22 → 22 | 2 / 2 | yok | dokunulmadı |
| Soğukpınar | k2292198377 | 203 → 203 | 22 / 22 | cami 1 (haritadan) | iki yol 6-10 m düzeltildi; 26 yol |
| Ergeçidi | k2283852326 | 29 → 19 | 0 / 10 | yok | anayolun ucu 4 m; 6 yol |
| Karaağaç | k2283852342 | 120 → 116 | 7 / 11 | cami 1 (uydudan bulundu) | beş yol düzeltildi; 4 yol |
| Dikbıyık | k2283852319 | 261 → 239 | 1 / 23 | okul 1 | anayol girişte 7 m, köyde 3-4 m kayıktı, düzeltildi; 14 sokak |

Silinenler: naylon örtü, saman, tezek yığını, kaya, araç, çadır.

## Başlanmadı

Atabindi k2292198330 (99 ev), Bozkaş k2283852311 (58), Bahçeköy k2292198338 (22), Hacıyusuf k2283852331 (149), Aşağı Kargalık k2292400027 (55), Yukarı Kargalık k2283852388 (26), Azizler k2283852300 (8). Dosyaları yok.

Sıradaki adım: Atabindi. Sayfaları `ciktilar/ilce-koy/tutak/` altında; `araclar/ilce/tutak/koy/k2292198330.txt` yazılır, sonra:

    node araclar/ilce-koy-el.mjs tutak denetle k2292198330
    node araclar/tutak-yolev.mjs k2292198330

Aynı iki komut öbür altı köy için de geçerli. Hepsi bitince toplu bakış:

    node araclar/tutak-yolev.mjs k2292198330 k2283852311 k2292198338 k2283852331 k2292400027 k2283852388 k2283852300

## Camiler ve minare gölgesi

- Karaağaç: x≈-16514, z≈13828. Kubbe görünüyor, kuzeybatıya uzanan ince minare gölgesi SEÇİLİYOR. Güven yüksek.
- Soğukpınar: haritadaki cami; yapı ~8° dönük, minare gölgesi SEÇİLMİYOR (ağaç var).
- Dikbıyık: cami işaretlenmedi. Aday 225 numara, x≈-15151, z≈21210: duvarlı ağaçlı bahçede, damın üstünde kısa ince koyu çizgi var ama minare gölgesi diye kesin denemez.
- Adakent, Dayıpınarı, Hürriyet: cami bulunamadı. Adakent'te 56 numara kareye yakın kırma çatı, minare gölgesi yok.

## Okullar

- Adakent: 17 numara, taş duvarlı geniş bahçede üç saç çatılı yapı.
- Dikbıyık: 138 numara, x≈-15073, z≈21165; duvarlı beton avluda dört yapı, ortadaki büyüğü okul yazıldı. Yanındaki 80, 64, 25 ev olarak duruyor.
- İşaretlenmeyen adaylar: Dayıpınarı 84 (uzun yapı ve küçük ek), Hürriyet 78 (uzun yapı ve küçük ek), Soğukpınar 111 ile 50/194/144/116 duvarlı yerleşke.

## Emin olunmayanlar

- Dayıpınarı 64 (duvarlı bahçe, yol ağzı), Hürriyet 42 (duvarlı bahçe, kavşak): kamu yapısı olabilir.
- Alacahan 2: 13 × 20 m saç yapı, ne olduğu belirsiz.
- Soğukpınar 17: inşaat hâlinde görünüyor.
- Dikbıyık: u 565-672, v 1553-1587 (x≈-15156, z≈21313) dört duvar, damı yok gibi; çizilmedi. 183 ve 213 koyu renkli, tezek olabilir; bırakıldı. 22 (mavi) örtü sayılıp silindi, saç dam olma ihtimali az da olsa var.
- Ergeçidi: u 1520-1770, v -1100…-840 sıra sıra beyazlar arı kovanı, mezarlık değil.

## Bakılmayan yerler (tek evli ya da uzak sayfalar)

- Kesik 6, 7; Adakent 8 (0, 1, 2 kısmen); Dayıpınarı 0, 8, 9, 10; Hürriyet 2, 12; Alacahan 0; Soğukpınar 25 (0, 2 yalnız genel); Karaağaç 4, 8, 12.
- Dikbıyık: 0, 1, 3, 9, 14, 15, 16 ayrıntılı bakılmadı; 17 ve 18'in batısı (187, 40, 226, 34, 241 numaralar) ile 6. sayfa yalnız genel mozaikte. Kuzeydoğu kümesi (4, 7, 8. sayfaların yol kenarı) yakından bakıldı, düzeltme gerekmedi.

## Özgün yer izleri

- Atabindi yıkık köprüsü: aranmadı (köye başlanmadı).
- Atabindi-Dayıpınarı arası kaya mezarları ve yerleşimi: aranmadı.
- Karagöz Kilisesi: bulunamadı. Dayıpınarı sayfalarında oyma ağız seçilmedi; yalnız iki kayalık yer görüldü, yakından bakılmadı: x≈-21130, z≈10745 (batı yamacı) ve x≈-20860, z≈10885 (tek tek iri kayalar). Bunlar iz değil, bakılacak yer.
- Çitli alan: bakılan sayfalarda görülmedi.

## Araç

Bozukluk yok. `denetle`, yeni yolun evin içinden geçtiğini uyarmıyor; onu yalnız `tutak-yolev.mjs` gösteriyor, ikisi birlikte koşulmalı.

## Uygulama

18.16'da `node araclar/tutak-koy-uygula.mjs` koştu, üç adımı da "tamam" dedi; `ornek/veri/tutak/koyler.json` açılıyor, `.bin` dosyaları 18.16.43'te yazıldı. Ardından dokuz köy toplu denetlendi: dokuzu TEMİZ, evin içinden geçen yol 0. Oyunda bakılmadı. Yeni köyler yazılınca aynı komut bir kez daha koşulur.

Geçici bakış betikleri (önbellekteki karolardan mozaik ve yakın kare; karo indirmez): `C:/Users/harun/AppData/Local/Temp/claude/s/833958536934/scratchpad/gb-pay3/` içinde `moz.mjs`, `zum.mjs`, `yol.mjs`. Geçici klasördür, silinmiş olabilir.
