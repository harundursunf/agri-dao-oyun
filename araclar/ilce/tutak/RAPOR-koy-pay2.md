# Tutak köyleri, 2 numaralı pay (17 köy) — ara rapor, 2026-12-24 18.16

Bilgisayar 18.29'da kapanacağı için durduruldu. 12 köy bitti, 5 köye başlanmadı, yarım köy yok.
Bitenlerin hepsinde `ilce-koy-el.mjs tutak denetle` TEMİZ, `tutak-yolev.mjs` 0 (18.15'te topluca koşuldu).
Uydu karosu indirilmedi (`bak` kullanılmadı), sunucu reddi olmadı. Commit yok.

## Durum

| Köy | No | Durum | Ev | Not |
|---|---|---|---|---|
| Kılıçgediği | k2292198369 | bitti | 63 → 61 | +19 −21; 898, 899, 263 yeniden, 6 sokak |
| Kaşönü | k2292198368 | bitti | 96 → 85 | +5 −16; 143 yeniden, 5 sokak |
| Sincan | k2292198374 | bitti | 112 → 103 | +5 −14; okul; 237, 819, 820–823 yeniden, 10 sokak |
| Ekincek | k2292198355 | bitti | 145 → 138 | +10 −17; mezarlık eklendi; 895, 896, 897 yeniden, 6 sokak |
| Aşağı Özdek | k2292198337 | bitti | 43 → 38 | +1 −6; 241, 830, 831 yeniden, 1 sokak |
| Yayıklı | k2292198381 | bitti | 117 → 113 | +8 −12; okul; 859, 253 yeniden, 7 sokak |
| Yukarı Özdek | k2292198386 | bitti | 47 → 42 | +1 −6; 227, 795, 796, 801 yeniden, 1 sokak |
| Yukarı Köşk | k2292198385 | bitti | 188 → 162 | +9 −35; cami yerine oturtuldu; 254 yeniden, 9 sokak |
| Çobanoba | k2292200439 | bitti | 77 → 76 | +9 −10; 244, 846 yeniden, 3 sokak |
| Batmış | k2292198339 | bitti | 143 → 122 | +5 −26; okul; köy içinde hiç yol yoktu, 7 sokak eklendi |
| Taşbudak | k2292198379 | bitti | 144 → 127 | +12 −30; okul; 243, 840, 841, 842 yeniden, 10 sokak |
| Otluca | k1458820435 | bitti | 156 → 134 | +6 −28; 261, 865, 866, 869, 879, 880, 881, 886, 889 yeniden, 884 ve 885 silinip tek yol yapıldı, 2 sokak daha |
| Sorguçlu | k2292198375 | başlanmadı | 249 | @ 8885 1280; en kalabalık sayfa 14, sonra 11, 10, 6, 13, 18 |
| Dereköy | k2292400060 | başlanmadı | 58 | @ 11431 -5497; sayfa 2, 1, 3 |
| Murat | k3655429873 | başlanmadı | 16 | @ 11584 4960 |
| Palandöken | k961604409 | başlanmadı | 213 | @ 11308 -1051; sayfa 8, 3, 7, 4, 9, 13, 15 |
| Dağlıca | k1458820433 | başlanmadı | 95 | @ 11308 2844; sayfa 1, 5, 9, 4, 6, 2 |

## Sıradaki adım

En küçükten başla: Murat, Dereköy, Dağlıca, Palandöken, Sorguçlu. Her köyde:

1. Sayfalara bak: `ciktilar/ilce-koy/tutak/` (pay.json'un 2 numaralı ögesi).
2. `araclar/ilce/tutak/koy/<no>.txt` yaz (ilk satır `// Köy adı`, ikinci satır `@` köşesi tablodaki gibi).
3. `node araclar/ilce-koy-el.mjs tutak denetle k3655429873`
4. `node araclar/tutak-yolev.mjs k3655429873`
5. Hepsi bitince `node araclar/tutak-koy-uygula.mjs`

## Cami ve okul

- Cami: yalnız Yukarı Köşk'te (haritada vardı; ~6877,-3234). Kuzeydoğu köşesinde ince açık bir cisim var, minare gölgesi seçilmiyor. Öbür köylerde cami bulunamadı.
- Okul yazılanlar: Sincan ~2368,3423; Yayıklı ~4525,-1568; Batmış ~8116,-792 (ağaçlı avlu içinde); Taşbudak ~8169,3135 (dört yanı duvarlı avlu). Hepsi avlusuna bakılarak yazıldı, tabela görülmedi.

## Emin olunmayanlar (dünya x,z)

- Kılıçgediği ~1710,-11925: ayrı duran büyük düz dam, okul olabilir.
- Kaşönü ~2095,-5686 yüksek düz çatı okul, ~2108,-5918 kare kırma çatı cami olabilir.
- Yukarı Özdek ~5217,5142 ve ~5193,5090: iki büyük yapı, okul ya da cami olabilir.
- Yayıklı ~4778,-1428: mavi leke branda sayılıp silindi.
- Batmış ~8351,-647: tek başına, yeşil kırma çatılı kare yapı, cami olabilir. ~8118,-766: okulun güneyindeki uzun yapı da okula ait olabilir.
- Otluca ~9133,-5926: beton avlulu kırma çatı okul ya da cami olabilir. ~9222,-6077: 36 m'lik uzun yapı, ahır da olabilir okul da. İkisi de ev olarak bırakıldı.
- Çobanoba ~6588,829: büyük toprak dam; bir bölümü avlu olabilir.
- Taşbudak ~7865,2976: duvarlı tarlada gölgesiz temel izi, silindi.
- Batmış, Taşbudak ve Otluca'da silinen beyaz, mavi, sarı uzun lekeler branda, naylon ya da saman sayıldı; birkaçı gerçek çatı olabilir.

## Bakılmayan sayfalar

- Yayıklı: sayfa 9 (4 ev) ve tek evli 0, 1, 10.
- Otluca: tek evli sayfa 8 (ev 129) yalnız uzaktan görüldü.
- Çobanoba, Batmış, Taşbudak, Otluca: evlerin olduğu yerlere bakıldı; evsiz kenarlara tek tek bakılmadı.
- Başlanmayan 5 köyün bütün sayfaları.

## Yolu kayık kalan yerler

- Taşbudak: 241'in 842 ve 243 ile birleştiği nokta (~8217,3122) yaklaşık 4–5 m güneyde.
- Çobanoba: 844 numaralı yolun izi uyduda seçilmedi, dokunulmadı.
- Otluca: 870 numaralı yolun izi yer yer seçilmedi, dokunulmadı.
- Yukarı Köşk: 862, 863 ile yanındaki çift yol uyduda yok, dokunulmadı.
- Batmış: ana yol 239 yaklaşık 2–3 m kayık, 4 m sınırının altında.

## Tarihî iz, çitli alan, araç kusuru

- Höyük, siper, eski mezarlık izi görülmedi. Kaşönü'de kaynaklarda geçen siperler bakılan sayfalarda seçilmedi.
- Ekincek girişindeki duvarlı mezarlık ~3638–3689, -9578…-9491 (eskiliği bilinmiyor).
- Çitli alan görülmedi.
- `denetle` yolun evin içinden geçmesini yakalamıyor (bilinen); `tutak-yolev.mjs` yakalıyor.

## Uygulama

`node araclar/tutak-koy-uygula.mjs` 18.16'da koşuldu, çıkış kodu 0: ilce-koy, tutak-arazi ve ilce-denetle tamam. Bitmiş 12 köyün düzeltmesi veriye işlendi. Oyun içinde bakılmadı.
